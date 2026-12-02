use laravel::config::mail::MailerConfig;
use laravel::foundation::ApplicationBuilder;
use laravel::{Application, inertia, model};

use crate::http::middleware::{HandleInertiaRequests, example_middleware};
use crate::models::User;
use crate::routes;
use crate::services::{MailpitTransport, UptimeClient, WebhookClient};

pub struct MailpitConfig {
    pub url: String,
}

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_migrations(laravel::db::migrations!("database/migrations"))
        .with_schema(laravel::db::schema!("database/schema"))
        .with_config(|config, env| {
            config.set(MailpitConfig {
                url: env.get("MAILPIT_URL").unwrap_or("http://127.0.0.1:8025".into()),
            });
            config.mail.add_mailer("mailpit", MailerConfig::custom("mailpit"));
        })
        .with_services(|app| {
            app.instance(UptimeClient::new());
            app.instance(WebhookClient::new());
            app.mail().extend("mailpit", async |app, _mailer| {
                let url = app.config().section::<MailpitConfig>().url.clone();
                Ok(MailpitTransport { url })
            });
        })
        .with_auth(|auth, _| {
            auth.session::<model::Users<User>>();
        })
        .with_routing(|routing, _| {
            routing
                .web(routes::web::routes)
                .api(routes::api::routes)
                .channels(routes::channels::routes)
                .health("/up");
        })
        .with_middleware(|middleware, _| {
            middleware.web(|web| {
                web.append(inertia::middleware(HandleInertiaRequests))
                    .append(example_middleware);
            });
        })
}

pub fn create() -> Application {
    configure().create()
}
