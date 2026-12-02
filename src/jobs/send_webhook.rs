use laravel::container::Inject;
use laravel::queue::{Attempt, Queueable, job};

use crate::models::User;
use crate::services::{WebhookAlert, WebhookClient};

#[derive(Queueable)]
pub struct SendWebhook {
    pub user_id: i64,
    pub alert: WebhookAlert,
}

#[job(tries = 4, backoff = [10.seconds(), 1.minutes(), 5.minutes()], timeout = 30.seconds())]
impl SendWebhook {
    pub async fn handle(self, webhooks: Inject<WebhookClient>, attempt: &Attempt) -> laravel::Result<()> {
        let Some(mut user) = User::find(self.user_id).await? else {
            return Ok(());
        };

        match webhooks.deliver(&mut user, &self.alert).await? {
            Ok(()) => Ok(()),
            Err(failure) if failure.permanent => {
                attempt.fail(laravel::Error::msg(failure.reason));
                Ok(())
            }
            Err(failure) => Err(laravel::Error::msg(failure.reason)),
        }
    }
}
