use std::time::Instant;

use laravel::container::Inject;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::queue::{self, Queueable, job};
use laravel::stream::TryStreamExt;

use crate::events::MonitorStatusChanged;
use crate::models::{Check, Incident, Monitor};
use crate::services::UptimeClient;

#[derive(Queueable)]
pub struct CheckMonitor {
    pub monitor: Monitor,
}

#[job(timeout = 30.seconds())]
impl CheckMonitor {
    pub async fn handle(self, uptime: Inject<UptimeClient>) -> laravel::Result<()> {
        // The queued copy can be stale: the monitor may since have been paused, deleted, or checked.
        let Some(mut monitor) = Monitor::find(self.monitor.id).await? else {
            return Ok(());
        };
        if monitor.paused {
            return Ok(());
        }
        let was_up = monitor.is_up;
        let previous_failure = monitor
            .checks()
            .filter(Check::checked_at.ge(laravel::now().minus(5.minutes())))
            .order_by(Check::checked_at.desc())
            .first()
            .await?
            .filter(|check| !check.ok);

        let started = Instant::now();
        let (status_code, error) = match uptime.status(&monitor.url).await {
            Ok(code) => (Some(i32::from(code)), None),
            Err(reason) => (None, Some(reason)),
        };
        let latency_ms = i32::try_from(started.elapsed().as_millis()).unwrap_or(i32::MAX);
        let ok = status_code == Some(monitor.expected_status);

        create!(monitor.checks() {
            status_code,
            latency_ms,
            ok,
            error: error.clone(),
            checked_at: laravel::now(),
        })
        .await?;

        // A single failed check is often a network blip, so a monitor only goes down on the second in a row.
        let is_up = if ok {
            Some(true)
        } else if previous_failure.is_some() {
            Some(false)
        } else {
            was_up
        };

        update!(monitor {
            is_up,
            last_checked_at: laravel::now()
        })
        .await?;

        let cause = match (was_up, is_up) {
            (Some(true) | None, Some(false)) => {
                let cause = error.unwrap_or_else(|| {
                    let code = status_code.map_or("no status".into(), |code| code.to_string());
                    format!("Returned {code}, expected {}", monitor.expected_status)
                });
                let started_at = previous_failure.map_or_else(|| laravel::now().timestamp(), |check| check.checked_at);
                create!(monitor.incidents() { started_at, cause: cause.clone() }).await?;
                Some(cause)
            }
            (Some(false), Some(true)) => {
                update!(monitor.incidents().filter(Incident::resolved_at.is_null()) {
                    resolved_at: laravel::now(),
                })
                .await?;
                None
            }
            _ => return Ok(()),
        };

        MonitorStatusChanged {
            monitor_id: monitor.id,
            is_up: ok,
            cause,
        }
        .dispatch()
        .await
    }
}

/// Queue a check for every monitor.
pub async fn check_all_monitors() -> laravel::Result<()> {
    let mut pages = Monitor::query().filter(Monitor::paused.eq(false)).chunk_by_id(500);

    while let Some(monitors) = pages.try_next().await? {
        queue::bulk(monitors.into_iter().map(|monitor| CheckMonitor { monitor })).await?;
    }

    Ok(())
}
