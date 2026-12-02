use hmac::{Hmac, KeyInit, Mac};
use laravel::http::client::reqwest::redirect::Policy;
use laravel::http::client::{Client, reqwest};
use laravel::model::update;
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};
use serde_json::json;
use sha2::Sha256;

use crate::http::handlers::monitors;
use crate::models::{Monitor, User};
use crate::services::public_http::{is_public_url, public_client};
use crate::services::uptime_client::failure_reason;

/// Slack incoming webhooks get Slack's message format; every other endpoint gets signed JSON.
pub fn is_slack_webhook(url: &str) -> bool {
    reqwest::Url::parse(url).is_ok_and(|url| url.host_str() == Some("hooks.slack.com"))
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct WebhookMonitor {
    pub id: i64,
    pub name: String,
    pub url: String,
}

/// The JSON body sent to non-Slack webhooks.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct WebhookAlert {
    pub event: String,
    pub monitor: Option<WebhookMonitor>,
    pub cause: Option<String>,
    pub occurred_at: Timestamp,
    pub dashboard_url: String,
}

impl WebhookAlert {
    pub fn for_monitor(monitor: &Monitor, is_up: bool, cause: Option<String>) -> laravel::Result<Self> {
        Ok(Self {
            event: if is_up { "monitor.up" } else { "monitor.down" }.into(),
            monitor: Some(WebhookMonitor {
                id: monitor.id,
                name: monitor.name.clone(),
                url: monitor.url.clone(),
            }),
            cause,
            occurred_at: laravel::now().timestamp(),
            dashboard_url: route!(monitors::show, monitor)?,
        })
    }

    pub fn test() -> laravel::Result<Self> {
        Ok(Self {
            event: "test".into(),
            monitor: None,
            cause: None,
            occurred_at: laravel::now().timestamp(),
            dashboard_url: route!(monitors::index)?,
        })
    }

    fn slack_text(&self) -> String {
        let link = |label: &str| format!("<{}|{label}>", self.dashboard_url);
        match &self.monitor {
            None => format!("✅ Pingboard webhooks are working. {}", link("Open Pingboard")),
            Some(monitor) if self.event == "monitor.up" => {
                format!(
                    "🟢 *{}* is back up. {}",
                    slack_escape(&monitor.name),
                    link("View monitor")
                )
            }
            Some(monitor) => format!(
                "🔴 *{}* is down: {}. {}",
                slack_escape(&monitor.name),
                slack_escape(self.cause.as_deref().unwrap_or("no response")),
                link("View monitor"),
            ),
        }
    }
}

fn slack_escape(text: &str) -> String {
    text.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;")
}

pub fn sign(secret: &str, body: &str) -> String {
    let mut mac = Hmac::<Sha256>::new_from_slice(secret.as_bytes()).expect("HMAC accepts keys of any length");
    mac.update(body.as_bytes());
    hex::encode(mac.finalize().into_bytes())
}

/// A 4xx the receiver would repeat on retry; timeouts, conflicts and rate limits are worth retrying.
pub fn is_permanent_rejection(status: u16) -> bool {
    (400..500).contains(&status) && !matches!(status, 408 | 409 | 429)
}

pub struct DeliveryFailure {
    pub reason: String,
    /// A rejection the receiver would repeat, so retrying is pointless.
    pub permanent: bool,
}

/// Posts alerts to user webhooks, never following redirects or reaching non-public addresses.
pub struct WebhookClient {
    http: Client,
}

impl WebhookClient {
    pub fn new() -> Self {
        Self {
            http: public_client(Policy::none),
        }
    }

    /// Delivers the alert to the user's webhook and records the outcome on the user.
    pub async fn deliver(&self, user: &mut User, alert: &WebhookAlert) -> laravel::Result<Result<(), DeliveryFailure>> {
        let Some(url) = user.webhook_url.clone() else {
            return Ok(Ok(()));
        };
        let outcome = self.send(&url, &user.webhook_secret, alert).await?;

        match &outcome {
            Ok(()) => {
                update!(user {
                    webhook_last_sent_at: laravel::now(),
                    webhook_last_error: None::<String>,
                })
                .await?
            }
            Err(failure) => {
                update!(user {
                    webhook_last_error: Some(failure.reason.clone())
                })
                .await?
            }
        }

        Ok(outcome)
    }

    async fn send(
        &self,
        url: &str,
        secret: &str,
        alert: &WebhookAlert,
    ) -> laravel::Result<Result<(), DeliveryFailure>> {
        if !is_public_url(url) {
            return Ok(Err(DeliveryFailure {
                reason: "Not a public address".into(),
                permanent: true,
            }));
        }

        let request = if is_slack_webhook(url) {
            self.http.post(url).json(json!({ "text": alert.slack_text() }))
        } else {
            let body = serde_json::to_string(alert)?;
            self.http
                .post(url)
                .header("x-pingboard-event", &alert.event)
                .header("x-pingboard-signature", format!("sha256={}", sign(secret, &body)))
                .body(body, "application/json")
        };

        Ok(match request.stream().await {
            Ok(response) if response.status().is_success() => Ok(()),
            Ok(response) => {
                let code = response.status().as_u16();
                Err(DeliveryFailure {
                    reason: format!("Returned {code}"),
                    permanent: is_permanent_rejection(code),
                })
            }
            Err(error) => Err(DeliveryFailure {
                reason: failure_reason(&error),
                permanent: false,
            }),
        })
    }
}

impl Default for WebhookClient {
    fn default() -> Self {
        Self::new()
    }
}
