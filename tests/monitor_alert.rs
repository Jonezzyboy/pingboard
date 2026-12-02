use app::events::MonitorStatusChanged;
use app::listeners::send_monitor_alert;
use app::mail::MonitorAlert;
use app::models::{Monitor, User};
use laravel::mail;
use laravel::testing::prelude::*;

#[laravel::test]
async fn the_owner_is_emailed_when_a_monitor_goes_down(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let monitor = Monitor::factory().for_(Monitor::user, &user).create().await?;
    let mail = mail::fake();

    app.listener(
        send_monitor_alert,
        MonitorStatusChanged {
            monitor_id: monitor.id,
            is_up: false,
            cause: Some("Timed out after 10 seconds".into()),
        },
    )
    .await?;

    mail.assert_queued_where::<MonitorAlert>(|queued| {
        queued.has_to(&user.email) && queued.subject() == format!("{} is down", monitor.name)
    });

    Ok(())
}
