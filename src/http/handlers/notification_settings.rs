use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::models::User;
use crate::services::{is_public_url, is_slack_webhook};

#[laravel::input]
#[validate(authenticated)]
pub struct WebhookForm {
    #[validate(required, url, max_length(2048))]
    webhook_url: String,
}

pub async fn edit(Authenticated(user): Authenticated<User>) -> Page {
    let is_slack = user.webhook_url.as_deref().is_some_and(is_slack_webhook);

    inertia::render(
        "Settings/Notifications",
        props! {
            webhookUrl => user.webhook_url,
            webhookSecret => user.webhook_secret,
            isSlack => is_slack,
            lastSentAt => user.webhook_last_sent_at,
            lastError => user.webhook_last_error,
        },
    )
}

pub async fn update(
    Authenticated(mut user): Authenticated<User>,
    Valid(form): Valid<WebhookForm>,
) -> laravel::Result<Redirect> {
    if !form.webhook_url.starts_with("https://") || !is_public_url(&form.webhook_url) {
        invalid!(webhook_url => "The webhook must be a public https address.");
    }

    update!(user {
        webhook_url: Some(form.webhook_url),
        webhook_last_sent_at: None::<laravel::time::Timestamp>,
        webhook_last_error: None::<String>,
    })
    .await?;

    inertia::flash("toast", "Webhook saved. Send a test to check it works.")?;

    Ok(redirect!(edit))
}

pub async fn destroy(Authenticated(mut user): Authenticated<User>) -> laravel::Result<Redirect> {
    update!(user {
        webhook_url: None::<String>,
        webhook_last_sent_at: None::<laravel::time::Timestamp>,
        webhook_last_error: None::<String>,
    })
    .await?;

    inertia::flash("toast", "Webhook removed.")?;

    Ok(redirect!(edit))
}
