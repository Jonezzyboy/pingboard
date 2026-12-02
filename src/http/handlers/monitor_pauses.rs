use laravel::inertia;
use laravel::model::update;
use laravel::prelude::*;

use crate::http::handlers::monitors;
use crate::jobs::CheckMonitor;
use crate::models::{Monitor, MonitorPolicy, User};

pub async fn store(user: Authenticated<User>, mut monitor: Monitor) -> laravel::Result<Redirect> {
    user.authorize(MonitorPolicy::manage, &monitor).await?;

    update!(monitor { paused: true }).await?;

    inertia::flash(
        "toast",
        "Monitor paused. Checks and alerts are off until you resume it.",
    )?;

    Ok(redirect!(monitors::show, &monitor))
}

pub async fn destroy(user: Authenticated<User>, mut monitor: Monitor) -> laravel::Result<Redirect> {
    user.authorize(MonitorPolicy::manage, &monitor).await?;

    update!(monitor { paused: false }).await?;

    CheckMonitor {
        monitor: monitor.clone(),
    }
    .dispatch()
    .await?;

    inertia::flash("toast", "Monitor resumed.")?;

    Ok(redirect!(monitors::show, &monitor))
}
