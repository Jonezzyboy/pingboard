use laravel::inertia::{self, Page, props};
use serde::Serialize;

use crate::models::{Monitor, User};

#[derive(Serialize)]
struct PublicMonitor {
    name: String,
    is_up: Option<bool>,
    paused: bool,
    checks_count: u64,
    ok_checks_count: u64,
}

pub async fn show(user: User) -> laravel::Result<Page> {
    let monitors: Vec<PublicMonitor> = user
        .monitors()
        .with_count(Monitor::checks)
        .with_count(Monitor::ok_checks)
        .order_by(Monitor::name)
        .get()
        .await?
        .into_iter()
        .map(|monitor| PublicMonitor {
            checks_count: monitor.checks.count(),
            ok_checks_count: monitor.ok_checks.count(),
            name: monitor.name,
            is_up: monitor.is_up,
            paused: monitor.paused,
        })
        .collect();

    Ok(inertia::render(
        "StatusPages/Show",
        props! { owner => user.name, monitors },
    ))
}
