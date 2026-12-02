use std::error::Error as StdError;

use laravel::http::client::{self, Client};

use crate::services::public_http::{is_public_url, public_client, public_redirects};

/// Sends monitor checks, refusing to reach private, loopback, or other non-public addresses.
pub struct UptimeClient {
    http: Client,
}

impl UptimeClient {
    pub fn new() -> Self {
        Self {
            http: public_client(public_redirects),
        }
    }

    /// The status code the URL answers with, or a short reason it couldn't be reached.
    pub async fn status(&self, url: &str) -> Result<u16, String> {
        if !is_public_url(url) {
            return Err("Not a public address".into());
        }

        // Status only: the body is never read, so a huge response can't exhaust memory.
        match self.http.get(url).stream().await {
            Ok(response) => Ok(response.status().as_u16()),
            Err(error) => Err(failure_reason(&error)),
        }
    }
}

pub(crate) fn failure_reason(error: &client::Error) -> String {
    let client::Error::Connection(connection) = error else {
        return "Invalid request".into();
    };
    if connection.is_timeout() {
        return "Timed out after 10 seconds".into();
    }

    let mut cause: Option<&(dyn StdError + 'static)> = Some(connection);
    while let Some(current) = cause {
        if current
            .downcast_ref::<std::io::Error>()
            .is_some_and(|io| io.kind() == std::io::ErrorKind::ConnectionRefused)
        {
            return "Connection refused".into();
        }
        let message = current.to_string();
        if message.contains("doesn't resolve to a public address") {
            return "Hostname doesn't resolve to a public address".into();
        }
        if message.starts_with("dns error") {
            return "DNS lookup failed".into();
        }
        if message.contains("certificate") {
            return "TLS certificate error".into();
        }
        if message.contains("redirect") {
            return "Redirected too many times or to a private address".into();
        }
        cause = current.source();
    }

    "Connection failed".into()
}

impl Default for UptimeClient {
    fn default() -> Self {
        Self::new()
    }
}
