use app::mail::MonitorAlert;
use app::models::Monitor;
use laravel::http::client;
use laravel::mail::{self, Address};
use laravel::testing::prelude::*;
use serde_json::json;

#[laravel::test]
async fn mailpit_receives_rendered_email(_app: Application) -> laravel::Result<()> {
    let http = client::fake().with("127.0.0.1:8025/api/v1/send", json!({ "ID": "abc" }));
    let monitor = Monitor::factory().create().await?;

    mail::mailer("mailpit")
        .to(Address::new("taylor@example.com").with_name("Taylor"))
        .send(MonitorAlert::new(
            monitor.clone(),
            false,
            Some("Connection refused".into()),
        )?)
        .await?;

    http.assert_sent(|request| {
        let body = request.data();
        request.url() == "http://127.0.0.1:8025/api/v1/send"
            && body["To"][0] == json!({ "Email": "taylor@example.com", "Name": "Taylor" })
            && body["HTML"]
                .as_str()
                .is_some_and(|html| html.contains(&monitor.name) && html.contains("Connection refused"))
    });

    Ok(())
}
