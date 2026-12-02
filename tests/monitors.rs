use app::http::handlers::monitors;
use app::jobs::CheckMonitor;
use app::models::{Monitor, User};
use laravel::queue;
use laravel::testing::prelude::*;

#[laravel::test]
async fn the_dashboard_lists_only_the_users_monitors(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    Monitor::factory().count(2).for_(Monitor::user, &user).create().await?;
    Monitor::factory().create().await?;

    app.get("/monitors")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Monitors/Index")
        .has_count("monitors", 2)
        .has("statusPageUrl");

    Ok(())
}

#[laravel::test]
async fn creating_a_monitor_queues_its_first_check(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let queue = queue::fake();

    app.post("/monitors")
        .acting_as(&user)
        .form([
            ("name", "Homepage"),
            ("url", "https://example.com"),
            ("expected_status", "200"),
        ])
        .await
        .assert_redirect();

    let monitor = user.monitors().first_or_fail().await?;
    assert_eq!(monitor.name, "Homepage");
    queue.assert_pushed_where::<CheckMonitor>(|job| job.monitor.id == monitor.id);

    Ok(())
}

#[laravel::test]
async fn monitors_need_a_valid_url_and_status(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/monitors")
        .acting_as(&user)
        .form([("name", "Bad"), ("url", "not a url"), ("expected_status", "42")])
        .await
        .assert_invalid(&["url", "expected_status"]);

    app.assert_database_empty("monitors").await;

    Ok(())
}

#[laravel::test]
async fn owners_can_view_update_and_delete_a_monitor(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let monitor = Monitor::factory().for_(Monitor::user, &user).create().await?;

    app.get(route!(monitors::show, &monitor)?)
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Monitors/Show")
        .equals("monitor.id", monitor.id);

    app.put(route!(monitors::update, &monitor)?)
        .acting_as(&user)
        .form([
            ("name", "Renamed"),
            ("url", "https://example.org"),
            ("expected_status", "204"),
        ])
        .await
        .assert_redirect_to(route!(monitors::show, &monitor)?);

    let updated = Monitor::find_or_fail(monitor.id).await?;
    assert_eq!(updated.name, "Renamed");
    assert_eq!(updated.expected_status, 204);

    app.delete(route!(monitors::destroy, &monitor)?)
        .acting_as(&user)
        .await
        .assert_redirect_to(route!(monitors::index)?);

    app.assert_model_missing(&monitor).await;

    Ok(())
}

#[laravel::test]
async fn other_users_monitors_are_not_found(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let monitor = Monitor::factory().create().await?;

    app.get(route!(monitors::show, &monitor)?)
        .acting_as(&user)
        .await
        .assert_not_found();

    app.delete(route!(monitors::destroy, &monitor)?)
        .acting_as(&user)
        .await
        .assert_not_found();

    app.assert_model_exists(&monitor).await;

    Ok(())
}

#[laravel::test]
async fn monitors_cant_target_internal_addresses(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/monitors")
        .acting_as(&user)
        .form([
            ("name", "Metadata"),
            ("url", "http://169.254.169.254/latest/meta-data"),
            ("expected_status", "200"),
        ])
        .await
        .assert_invalid(&["url"]);

    app.assert_database_empty("monitors").await;

    Ok(())
}

#[laravel::test]
async fn users_can_only_have_twenty_monitors(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    Monitor::factory().count(20).for_(Monitor::user, &user).create().await?;

    app.post("/monitors")
        .acting_as(&user)
        .form([
            ("name", "One too many"),
            ("url", "https://example.com"),
            ("expected_status", "200"),
        ])
        .await
        .assert_invalid(&["url"]);

    assert_eq!(user.monitors().count().await?, 20);

    Ok(())
}

#[laravel::test]
async fn monitors_can_be_paused_and_resumed(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let monitor = Monitor::factory().for_(Monitor::user, &user).create().await?;
    let queue = queue::fake();

    app.post(format!("/monitors/{}/pause", monitor.id))
        .acting_as(&user)
        .await
        .assert_redirect();
    assert!(Monitor::find_or_fail(monitor.id).await?.paused);

    app.delete(format!("/monitors/{}/pause", monitor.id))
        .acting_as(&user)
        .await
        .assert_redirect();
    assert!(!Monitor::find_or_fail(monitor.id).await?.paused);
    queue.assert_pushed::<CheckMonitor>();

    Ok(())
}

#[laravel::test]
async fn users_cant_pause_someone_elses_monitor(app: Application) -> laravel::Result<()> {
    let monitor = Monitor::factory().create().await?;

    app.post(format!("/monitors/{}/pause", monitor.id))
        .acting_as(&User::factory().create().await?)
        .await
        .assert_not_found();

    assert!(!Monitor::find_or_fail(monitor.id).await?.paused);

    Ok(())
}
