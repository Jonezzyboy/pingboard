use laravel::http::client::reqwest;

/// Slack incoming webhooks get Slack's message format; every other endpoint gets signed JSON.
pub fn is_slack_webhook(url: &str) -> bool {
    reqwest::Url::parse(url).is_ok_and(|url| url.host_str() == Some("hooks.slack.com"))
}
