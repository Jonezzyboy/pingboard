use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;

use crate::http::handlers::status_pages;
use crate::jobs::CheckMonitor;
use crate::models::{Check, Incident, Monitor, MonitorPolicy, User};

#[laravel::input(fills = Monitor)]
#[validate(authenticated)]
pub struct MonitorForm {
    #[validate(required, max_length(255))]
    pub name: String,
    #[validate(required, url, max_length(2048))]
    pub url: String,
    #[validate(required, min_value(100), max_value(599))]
    pub expected_status: i32,
}

#[laravel::auth::page(home)]
pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let monitors = user
        .monitors()
        .with_count(Monitor::checks)
        .with_count(Monitor::ok_checks)
        .order_by(Monitor::name)
        .get()
        .await?;

    let status_page_url = route!(status_pages::show, &user)?;

    Ok(inertia::render(
        "Monitors/Index",
        props! { monitors, statusPageUrl => status_page_url },
    ))
}

pub async fn create() -> Page {
    inertia::render("Monitors/Create", props! {})
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<MonitorForm>,
) -> laravel::Result<Redirect> {
    let monitor = create!(Monitor { user: &user, ..input }).await?;

    CheckMonitor {
        monitor: monitor.clone(),
    }
    .dispatch()
    .await?;

    inertia::flash("toast", "Monitor created.")?;

    Ok(redirect!(show, &monitor))
}

pub async fn show(user: Authenticated<User>, monitor: Monitor) -> laravel::Result<Page> {
    user.authorize(MonitorPolicy::manage, &monitor).await?;

    let checks = monitor
        .checks()
        .order_by(Check::checked_at.desc())
        .limit(60)
        .get()
        .await?;
    let incidents = monitor
        .incidents()
        .order_by(Incident::started_at.desc())
        .limit(10)
        .get()
        .await?;

    Ok(inertia::render("Monitors/Show", props! { monitor, checks, incidents }))
}

pub async fn edit(user: Authenticated<User>, monitor: Monitor) -> laravel::Result<Page> {
    user.authorize(MonitorPolicy::manage, &monitor).await?;

    Ok(inertia::render("Monitors/Edit", props! { monitor }))
}

pub async fn update(
    user: Authenticated<User>,
    mut monitor: Monitor,
    Valid(input): Valid<MonitorForm>,
) -> laravel::Result<Redirect> {
    user.authorize(MonitorPolicy::manage, &monitor).await?;

    update!(monitor { ..input }).await?;

    inertia::flash("toast", "Monitor updated.")?;

    Ok(redirect!(show, &monitor))
}

pub async fn destroy(user: Authenticated<User>, monitor: Monitor) -> laravel::Result<Redirect> {
    user.authorize(MonitorPolicy::manage, &monitor).await?;

    monitor.delete().await?;

    inertia::flash("toast", "Monitor deleted.")?;

    Ok(redirect!(index))
}
