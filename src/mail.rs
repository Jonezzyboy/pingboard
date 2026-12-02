use laravel::mail::{Mailable, Message};
use laravel::prelude::*;
use laravel::view::{data, view};

use crate::http::handlers::monitors;
use crate::models::Monitor;

pub struct MonitorAlert {
    pub monitor: Monitor,
    pub is_up: bool,
    pub cause: Option<String>,
    pub url: String,
}

impl MonitorAlert {
    pub fn new(monitor: Monitor, is_up: bool, cause: Option<String>) -> laravel::Result<Self> {
        let url = route!(monitors::show, &monitor)?;

        Ok(Self {
            monitor,
            is_up,
            cause,
            url,
        })
    }
}

impl Mailable for MonitorAlert {
    fn build(&self) -> laravel::Result<Message> {
        let state = if self.is_up { "is back up" } else { "is down" };

        Ok(Message::new()
            .subject(format!("{} {state}", self.monitor.name))
            .view(view(
                "mail.monitor-alert",
                data! { monitor => self.monitor, is_up => self.is_up, cause => self.cause, url => self.url },
            )))
    }
}
