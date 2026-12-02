use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde::Serialize;

use crate::http::handlers::status_pages;
use crate::jobs::CheckMonitor;
use crate::models::{Check, HistoryRange, Incident, Monitor, MonitorPolicy, User};
use crate::services::is_public_url;

const MAX_MONITORS_PER_USER: u64 = 20;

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

impl MonitorForm {
    fn ensure_public_url(&self) -> laravel::Result<()> {
        if !is_public_url(&self.url) {
            invalid!(url => "The URL must point to a public address.");
        }

        Ok(())
    }
}

#[laravel::query]
#[derive(Serialize)]
pub struct HistoryFilters {
    #[default]
    pub range: HistoryRange,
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
    input.ensure_public_url()?;

    if user.monitors().count().await? >= MAX_MONITORS_PER_USER {
        invalid!(url => format!("You can monitor up to {MAX_MONITORS_PER_USER} sites."));
    }

    let monitor = create!(Monitor { user: &user, ..input }).await?;

    CheckMonitor {
        monitor: monitor.clone(),
    }
    .dispatch()
    .await?;

    inertia::flash("toast", "Monitor created.")?;

    Ok(redirect!(show, &monitor))
}

pub async fn show(
    user: Authenticated<User>,
    monitor: Monitor,
    Query(filters): Query<HistoryFilters>,
) -> laravel::Result<Page> {
    user.authorize(MonitorPolicy::manage, &monitor).await?;

    let history = Check::history(monitor.id, filters.range).await?;
    let incidents = monitor
        .incidents()
        .filter(Incident::started_at.ge(filters.range.since()?) | Incident::resolved_at.is_null())
        .order_by(Incident::started_at.desc())
        .limit(20)
        .get()
        .await?;

    Ok(inertia::render(
        "Monitors/Show",
        props! { monitor, history, incidents, filters },
    ))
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
    input.ensure_public_url()?;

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
