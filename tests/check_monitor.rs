use app::events::MonitorStatusChanged;
use app::jobs::{CheckMonitor, check_all_monitors};
use app::models::{Check, Incident, Monitor};
use laravel::http::client;
use laravel::model::{create, update};
use laravel::testing::prelude::*;
use laravel::{event, queue};

#[laravel::test]
async fn a_healthy_check_marks_the_monitor_up(app: Application) -> laravel::Result<()> {
    let monitor = Monitor::factory().create().await?;
    let _http = client::fake().with("example.com*", 200);
    let events = event::fake();

    app.job(CheckMonitor {
        monitor: monitor.clone(),
    })
    .await
    .assert_succeeded();

    let monitor = Monitor::find_or_fail(monitor.id).await?;
    assert_eq!(monitor.is_up, Some(true));
    assert!(monitor.last_checked_at.is_some());
    app.assert_database_has(
        "checks",
        json!({ "monitor_id": monitor.id, "status_code": 200, "ok": true }),
    )
    .await;
    events.assert_not_dispatched::<MonitorStatusChanged>();

    Ok(())
}

#[laravel::test]
async fn a_single_failure_does_not_alert(app: Application) -> laravel::Result<()> {
    let monitor = create!(Monitor::factory() { is_up: true }).await?;
    let _http = client::fake().with("example.com*", 503);
    let events = event::fake();

    app.job(CheckMonitor {
        monitor: monitor.clone(),
    })
    .await
    .assert_succeeded();

    assert_eq!(Monitor::find_or_fail(monitor.id).await?.is_up, Some(true));
    assert_eq!(monitor.incidents().count().await?, 0);
    app.assert_database_has("checks", json!({ "monitor_id": monitor.id, "ok": false }))
        .await;
    events.assert_not_dispatched::<MonitorStatusChanged>();

    Ok(())
}

#[laravel::test]
async fn a_second_failure_in_a_row_opens_an_incident_and_alerts(app: Application) -> laravel::Result<()> {
    let monitor = create!(Monitor::factory() { is_up: true }).await?;
    let first_failure = create!(monitor.checks() {
        status_code: 503,
        latency_ms: 40,
        ok: false,
        checked_at: laravel::now().minus(1.minutes()),
    })
    .await?;
    let _http = client::fake().with("example.com*", 503);
    let events = event::fake();

    app.job(CheckMonitor {
        monitor: monitor.clone(),
    })
    .await
    .assert_succeeded();

    assert_eq!(Monitor::find_or_fail(monitor.id).await?.is_up, Some(false));
    let incident = monitor
        .incidents()
        .filter(Incident::resolved_at.is_null())
        .first_or_fail()
        .await?;
    assert_eq!(incident.started_at, first_failure.checked_at);
    assert_eq!(incident.cause.as_deref(), Some("Returned 503, expected 200"));
    events.assert_dispatched_where::<MonitorStatusChanged>(|event| {
        event.monitor_id == monitor.id && !event.is_up && event.cause.as_deref() == Some("Returned 503, expected 200")
    });

    Ok(())
}

#[laravel::test]
async fn connection_failures_count_as_down(app: Application) -> laravel::Result<()> {
    let monitor = Monitor::factory().create().await?;
    let _http = client::fake().with("example.com*", client::failed_connection());
    let _events = event::fake();

    app.job(CheckMonitor {
        monitor: monitor.clone(),
    })
    .await
    .assert_succeeded();

    app.assert_database_has(
        "checks",
        json!({ "monitor_id": monitor.id, "status_code": null, "ok": false, "error": "Connection failed" }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn recovering_resolves_the_incident(app: Application) -> laravel::Result<()> {
    let monitor = create!(Monitor::factory() { is_up: false }).await?;
    create!(monitor.incidents() { started_at: laravel::now() }).await?;
    let _http = client::fake().with("example.com*", 200);
    let events = event::fake();

    app.job(CheckMonitor {
        monitor: monitor.clone(),
    })
    .await
    .assert_succeeded();

    assert_eq!(
        monitor
            .incidents()
            .filter(Incident::resolved_at.is_null())
            .count()
            .await?,
        0
    );
    events.assert_dispatched_where::<MonitorStatusChanged>(|event| event.is_up);

    Ok(())
}

#[laravel::test]
async fn staying_down_does_not_alert_again(app: Application) -> laravel::Result<()> {
    let mut monitor = Monitor::factory().create().await?;
    update!(monitor { is_up: false }).await?;
    let _http = client::fake().with("example.com*", 500);
    let events = event::fake();

    app.job(CheckMonitor { monitor }).await.assert_succeeded();

    events.assert_not_dispatched::<MonitorStatusChanged>();

    Ok(())
}

#[laravel::test]
async fn every_active_monitor_gets_a_check_queued(_app: Application) -> laravel::Result<()> {
    Monitor::factory().count(3).create().await?;
    create!(Monitor::factory() { paused: true }).await?;
    let queue = queue::fake();

    check_all_monitors().await?;

    queue.assert_pushed_times::<CheckMonitor>(3);

    Ok(())
}

#[laravel::test]
async fn old_checks_are_pruned(app: Application) -> laravel::Result<()> {
    let monitor = Monitor::factory().create().await?;
    create!(monitor.checks() { latency_ms: 10, ok: true, checked_at: laravel::now().minus(31.days()) }).await?;
    let recent = create!(monitor.checks() { latency_ms: 10, ok: true, checked_at: laravel::now() }).await?;

    assert_eq!(Check::prune(30.days()).await?, 1);
    app.assert_model_exists(&recent).await;

    Ok(())
}

#[laravel::test]
async fn paused_monitors_are_not_checked(app: Application) -> laravel::Result<()> {
    let monitor = create!(Monitor::factory() { paused: true }).await?;
    let http = client::fake();

    app.job(CheckMonitor { monitor }).await.assert_succeeded();

    http.assert_nothing_sent();
    app.assert_database_empty("checks").await;

    Ok(())
}
