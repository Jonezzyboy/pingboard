use laravel::container::Inject;
use laravel::inertia;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::http::handlers::notification_settings;
use crate::models::User;
use crate::services::{WebhookAlert, WebhookClient};

pub async fn store(
    Authenticated(mut user): Authenticated<User>,
    webhooks: Inject<WebhookClient>,
) -> laravel::Result<Redirect> {
    if user.webhook_url.is_none() {
        invalid!(test => "Save a webhook before sending a test.");
    }

    if let Err(failure) = webhooks.deliver(&mut user, &WebhookAlert::test()?).await? {
        invalid!(test => format!("The test wasn't delivered: {}.", failure.reason));
    }

    inertia::flash("toast", "Test sent. Check that it arrived.")?;

    Ok(redirect!(notification_settings::edit))
}
