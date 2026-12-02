use laravel::event::{Event, listener};
use laravel::mail;

use crate::events::{ExampleEvent, MonitorStatusChanged};
use crate::jobs::SendWebhook;
use crate::mail::MonitorAlert;
use crate::models::Monitor;
use crate::services::WebhookAlert;

#[listener]
pub async fn handle_example(event: Event<ExampleEvent>) {
    tracing::info!(id = event.id, "Example event received");
}

#[listener]
pub async fn send_monitor_alert(event: Event<MonitorStatusChanged>) -> laravel::Result<()> {
    let monitor = Monitor::query()
        .with(Monitor::user)
        .find_or_fail(event.monitor_id)
        .await?;

    mail::to(&*monitor.user)
        .queue(MonitorAlert::new(monitor, event.is_up, event.cause.clone())?)
        .await?;

    Ok(())
}

#[listener]
pub async fn send_monitor_webhook(event: Event<MonitorStatusChanged>) -> laravel::Result<()> {
    let monitor = Monitor::query()
        .with(Monitor::user)
        .find_or_fail(event.monitor_id)
        .await?;
    if monitor.user.webhook_url.is_none() {
        return Ok(());
    }

    SendWebhook {
        user_id: monitor.user_id,
        alert: WebhookAlert::for_monitor(&monitor, event.is_up, event.cause.clone())?,
    }
    .dispatch()
    .await?;

    Ok(())
}
