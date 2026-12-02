use app::models::User;
use laravel::http::client;
use laravel::model::update;
use laravel::testing::prelude::*;

const SLACK: &str = "https://hooks.slack.com/services/T000/B000/XXXX";

#[laravel::test]
async fn users_can_save_a_webhook(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.put("/settings/notifications")
        .acting_as(&user)
        .form([("webhook_url", SLACK)])
        .await
        .assert_redirect_to("/settings/notifications");

    let user = User::find_or_fail(user.id).await?;
    assert_eq!(user.webhook_url.as_deref(), Some(SLACK));
    assert_eq!(user.webhook_secret.len(), 64);

    app.get("/settings/notifications")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Settings/Notifications")
        .equals("webhookUrl", SLACK)
        .equals("isSlack", true);

    Ok(())
}

#[laravel::test]
async fn webhooks_must_be_public_https_addresses(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    for url in [
        "http://hooks.example.com/alerts",
        "https://169.254.169.254/latest",
        "https://localhost/hook",
    ] {
        app.put("/settings/notifications")
            .acting_as(&user)
            .form([("webhook_url", url)])
            .await
            .assert_invalid(&["webhook_url"]);
    }

    assert_eq!(User::find_or_fail(user.id).await?.webhook_url, None);

    Ok(())
}

#[laravel::test]
async fn users_can_remove_their_webhook(app: Application) -> laravel::Result<()> {
    let mut user = User::factory().create().await?;
    update!(user {
        webhook_url: Some(SLACK.to_owned())
    })
    .await?;

    app.delete("/settings/notifications")
        .acting_as(&user)
        .await
        .assert_redirect_to("/settings/notifications");

    assert_eq!(User::find_or_fail(user.id).await?.webhook_url, None);

    Ok(())
}

#[laravel::test]
async fn a_test_alert_is_sent_to_the_webhook(app: Application) -> laravel::Result<()> {
    let mut user = User::factory().create().await?;
    update!(user {
        webhook_url: Some(SLACK.to_owned())
    })
    .await?;
    let http = client::fake().with("hooks.slack.com/*", 200);

    app.post("/settings/notifications/test")
        .acting_as(&user)
        .await
        .assert_redirect_to("/settings/notifications");

    http.assert_sent_count(1);
    http.assert_sent(|request| {
        request.data()["text"]
            .as_str()
            .is_some_and(|text| text.contains("webhooks are working"))
    });
    assert!(User::find_or_fail(user.id).await?.webhook_last_sent_at.is_some());

    Ok(())
}

#[laravel::test]
async fn a_failed_test_explains_why(app: Application) -> laravel::Result<()> {
    let mut user = User::factory().create().await?;
    update!(user {
        webhook_url: Some(SLACK.to_owned())
    })
    .await?;
    let _http = client::fake().with("hooks.slack.com/*", 404);

    app.post("/settings/notifications/test")
        .acting_as(&user)
        .await
        .assert_invalid(&["test"]);

    assert_eq!(
        User::find_or_fail(user.id).await?.webhook_last_error.as_deref(),
        Some("Returned 404")
    );

    Ok(())
}

#[laravel::test]
async fn test_alerts_are_rate_limited(app: Application) -> laravel::Result<()> {
    let mut user = User::factory().create().await?;
    update!(user {
        webhook_url: Some(SLACK.to_owned())
    })
    .await?;
    let _http = client::fake().with("hooks.slack.com/*", 200);

    for _ in 0..3 {
        app.post("/settings/notifications/test")
            .acting_as(&user)
            .await
            .assert_redirect();
    }

    app.post("/settings/notifications/test")
        .acting_as(&user)
        .await
        .assert_status(429);

    Ok(())
}
