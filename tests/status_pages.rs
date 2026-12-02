use app::http::handlers::status_pages;
use app::models::{Monitor, User};
use laravel::testing::prelude::*;

#[laravel::test]
async fn anyone_can_view_a_status_page_without_monitor_urls(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    Monitor::factory().for_(Monitor::user, &user).create().await?;

    app.get(route!(status_pages::show, &user)?)
        .await
        .assert_inertia()
        .component("StatusPages/Show")
        .equals("owner", user.name.as_str())
        .has_count("monitors", 1)
        .missing("monitors.0.url");

    Ok(())
}

#[laravel::test]
async fn status_pages_cant_be_guessed_from_user_ids(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get(format!("/status/{}", user.id)).await.assert_not_found();

    Ok(())
}
