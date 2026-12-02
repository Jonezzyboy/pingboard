use laravel::event::{Event, listener};
use laravel::mail;

use crate::events::{ExampleEvent, MonitorStatusChanged};
use crate::mail::MonitorAlert;
use crate::models::Monitor;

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
