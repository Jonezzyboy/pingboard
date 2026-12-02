use app::models::User;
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
