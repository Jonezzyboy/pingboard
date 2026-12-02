use app::http::handlers::monitors;
use app::models::{Check, HistoryRange, Monitor};
use laravel::model::create;
use laravel::testing::prelude::*;
use laravel::time::Timestamp;

fn at(time: &str) -> Timestamp {
    time.parse().unwrap()
}

async fn record(monitor: &Monitor, time: &str, latency_ms: i32, ok: bool) -> laravel::Result<()> {
    create!(monitor.checks() { latency_ms, ok, checked_at: at(time) }).await?;

    Ok(())
}

#[laravel::test]
async fn history_averages_checks_into_hourly_buckets(app: Application) -> laravel::Result<()> {
    app.travel_to(at("2026-06-15T12:30:00Z"));
    let monitor = Monitor::factory().create().await?;
    let other = Monitor::factory().create().await?;

    record(&monitor, "2026-06-15T12:10:00Z", 100, true).await?;
    record(&monitor, "2026-06-15T12:20:00Z", 300, false).await?;
    record(&monitor, "2026-06-15T09:05:00Z", 50, true).await?;
    record(&monitor, "2026-06-14T12:59:00Z", 999, false).await?;
    record(&other, "2026-06-15T12:15:00Z", 999, false).await?;

    let history = Check::history(monitor.id, HistoryRange::Day).await?;

    assert_eq!(history.len(), 24);
    assert_eq!(history[0].at, at("2026-06-14T13:00:00Z").as_second());

    let current = &history[23];
    assert_eq!(current.at, at("2026-06-15T12:00:00Z").as_second());
    assert_eq!(current.avg_latency_ms, Some(200.0));
    assert_eq!(current.uptime, Some(50.0));

    assert_eq!(history[20].avg_latency_ms, Some(50.0));
    assert_eq!(history[20].uptime, Some(100.0));
    assert_eq!(history.iter().filter(|point| point.uptime.is_some()).count(), 2);

    Ok(())
}

#[laravel::test]
async fn longer_ranges_use_wider_buckets(app: Application) -> laravel::Result<()> {
    app.travel_to(at("2026-06-15T12:30:00Z"));
    let monitor = Monitor::factory().create().await?;
    record(&monitor, "2026-06-10T03:00:00Z", 80, true).await?;

    let week = Check::history(monitor.id, HistoryRange::Week).await?;
    let month = Check::history(monitor.id, HistoryRange::Month).await?;

    assert_eq!(week.len(), 28);
    assert_eq!(week[27].at, at("2026-06-15T12:00:00Z").as_second());
    assert_eq!(month.len(), 30);
    assert_eq!(month[29].at, at("2026-06-15T00:00:00Z").as_second());
    assert_eq!(month[24].avg_latency_ms, Some(80.0));

    Ok(())
}

#[laravel::test]
async fn the_monitor_page_follows_the_selected_range(app: Application) -> laravel::Result<()> {
    let monitor = Monitor::factory().create().await?;
    let user = monitor.user().first_or_fail().await?;
    let url = route!(monitors::show, &monitor)?;

    app.get(format!("{url}?range=7d"))
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("filters.range", "7d")
        .has_count("history", 28);

    app.get(format!("{url}?range=bogus"))
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("filters.range", "24h")
        .has_count("history", 24);

    Ok(())
}
