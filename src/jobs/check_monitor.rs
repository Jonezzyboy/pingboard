use std::time::Instant;

use laravel::http::client;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::queue::{self, Queueable, job};
use laravel::stream::TryStreamExt;

use crate::events::MonitorStatusChanged;
use crate::models::{Incident, Monitor};

#[derive(Queueable)]
pub struct CheckMonitor {
    pub monitor: Monitor,
}

#[job(timeout = 30.seconds())]
impl CheckMonitor {
    pub async fn handle(self) -> laravel::Result<()> {
        let mut monitor = self.monitor;
        let was_up = monitor.is_up;

        let started = Instant::now();
        let status_code = client::get(&monitor.url)
            .timeout(10.seconds())
            .await
            .ok()
            .map(|response| i32::from(response.status().as_u16()));
        let latency_ms = i32::try_from(started.elapsed().as_millis()).unwrap_or(i32::MAX);
        let ok = status_code == Some(monitor.expected_status);

        create!(monitor.checks() {
            status_code,
            latency_ms,
            ok,
            checked_at: laravel::now(),
        })
        .await?;

        update!(monitor {
            is_up: ok,
            last_checked_at: laravel::now()
        })
        .await?;

        match (was_up, ok) {
            (Some(true) | None, false) => {
                create!(monitor.incidents() { started_at: laravel::now() }).await?;
            }
            (Some(false), true) => {
                update!(monitor.incidents().filter(Incident::resolved_at.is_null()) {
                    resolved_at: laravel::now(),
                })
                .await?;
            }
            _ => return Ok(()),
        }

        MonitorStatusChanged {
            monitor_id: monitor.id,
            is_up: ok,
        }
        .dispatch()
        .await
    }
}

/// Queue a check for every monitor.
pub async fn check_all_monitors() -> laravel::Result<()> {
    let mut pages = Monitor::query().chunk_by_id(500);

    while let Some(monitors) = pages.try_next().await? {
        queue::bulk(monitors.into_iter().map(|monitor| CheckMonitor { monitor })).await?;
    }

    Ok(())
}
