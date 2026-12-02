use app::events::MonitorStatusChanged;
use app::jobs::SendWebhook;
use app::listeners::send_monitor_webhook;
use app::models::{Monitor, User};
use app::services::{WebhookAlert, is_permanent_rejection, sign};
use laravel::http::client;
use laravel::model::update;
use laravel::queue;
use laravel::testing::prelude::*;

const SLACK: &str = "https://hooks.slack.com/services/T000/B000/XXXX";
const ENDPOINT: &str = "https://alerts.example.com/pingboard";

async fn user_with_webhook(url: &str) -> laravel::Result<User> {
    let mut user = User::factory().create().await?;
    update!(user {
        webhook_url: Some(url.to_owned())
    })
    .await?;
    User::find_or_fail(user.id).await
}

fn down_event(monitor: &Monitor) -> MonitorStatusChanged {
    MonitorStatusChanged {
        monitor_id: monitor.id,
        is_up: false,
        cause: Some("Timed out after 10 seconds".into()),
    }
}

#[laravel::test]
async fn status_changes_queue_a_webhook_only_when_one_is_set(app: Application) -> laravel::Result<()> {
    let queue = queue::fake();
    let without = Monitor::factory().create().await?;
    app.listener(send_monitor_webhook, down_event(&without)).await?;
    queue.assert_nothing_pushed();

    let user = user_with_webhook(SLACK).await?;
    let monitor = Monitor::factory().for_(Monitor::user, &user).create().await?;
    app.listener(send_monitor_webhook, down_event(&monitor)).await?;
    queue.assert_pushed_where::<SendWebhook>(|job| job.user_id == user.id && job.alert.event == "monitor.down");

    Ok(())
}

#[laravel::test]
async fn slack_webhooks_get_a_slack_message(app: Application) -> laravel::Result<()> {
    let user = user_with_webhook(SLACK).await?;
    let monitor = create_monitor(&user, "Shop <EU>").await?;
    let http = client::fake().with("hooks.slack.com/*", 200);

    app.job(SendWebhook {
        user_id: user.id,
        alert: WebhookAlert::for_monitor(&monitor, false, Some("Timed out after 10 seconds".into()))?,
    })
    .await
    .assert_succeeded();

    http.assert_sent(|request| {
        let text = request.data()["text"].as_str().unwrap_or_default().to_owned();
        text.contains("*Shop &lt;EU&gt;* is down: Timed out after 10 seconds")
            && text.contains(&format!("/monitors/{}|View monitor>", monitor.id))
    });
    let user = User::find_or_fail(user.id).await?;
    assert!(user.webhook_last_sent_at.is_some());
    assert_eq!(user.webhook_last_error, None);

    Ok(())
}

#[laravel::test]
async fn other_webhooks_get_signed_json(app: Application) -> laravel::Result<()> {
    let user = user_with_webhook(ENDPOINT).await?;
    let monitor = create_monitor(&user, "Shop").await?;
    let http = client::fake().with("alerts.example.com/*", 204);

    app.job(SendWebhook {
        user_id: user.id,
        alert: WebhookAlert::for_monitor(&monitor, true, None)?,
    })
    .await
    .assert_succeeded();

    http.assert_sent(|request| {
        let body = std::str::from_utf8(request.body()).unwrap();
        request.has_header("x-pingboard-event", "monitor.up")
            && request.has_header(
                "x-pingboard-signature",
                &format!("sha256={}", sign(&user.webhook_secret, body)),
            )
            && request.data()["monitor"]["name"] == "Shop"
            && request.data()["event"] == "monitor.up"
    });

    Ok(())
}

#[laravel::test]
async fn failed_deliveries_are_recorded(app: Application) -> laravel::Result<()> {
    let user = user_with_webhook(ENDPOINT).await?;
    let _http = client::fake().with("alerts.example.com/*", 500);

    app.job(SendWebhook {
        user_id: user.id,
        alert: WebhookAlert::test()?,
    })
    .await
    .assert_failed();

    let user = User::find_or_fail(user.id).await?;
    assert_eq!(user.webhook_last_error.as_deref(), Some("Returned 500"));
    assert_eq!(user.webhook_last_sent_at, None);

    Ok(())
}

#[laravel::test]
async fn stored_internal_addresses_are_never_requested(app: Application) -> laravel::Result<()> {
    let user = user_with_webhook("https://169.254.169.254/latest/meta-data").await?;
    let http = client::fake();

    app.job(SendWebhook {
        user_id: user.id,
        alert: WebhookAlert::test()?,
    })
    .await
    .assert_failed();

    http.assert_nothing_sent();
    assert_eq!(
        User::find_or_fail(user.id).await?.webhook_last_error.as_deref(),
        Some("Not a public address")
    );

    Ok(())
}

#[test]
fn only_repeatable_client_errors_stop_retries() {
    assert!(is_permanent_rejection(404));
    assert!(is_permanent_rejection(410));
    for status in [408, 409, 429, 500, 503] {
        assert!(!is_permanent_rejection(status), "{status} should be retried");
    }
}

async fn create_monitor(user: &User, name: &str) -> laravel::Result<Monitor> {
    laravel::model::create!(Monitor::factory() { name: name, user: user }).await
}
