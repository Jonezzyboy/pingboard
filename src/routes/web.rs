use laravel::auth::{Authenticate, RedirectIfAuthenticated, RequireVerifiedEmail};
use laravel::http::middleware::Throttle;
use laravel::prelude::*;
use laravel::routing::resource;

use crate::http::handlers::{
    email_verifications, monitor_pauses, monitors, notification_settings, registrations, sessions, status_pages,
    webhook_tests, welcome,
};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);
    route.get("/status/{user:status_token}", status_pages::show);

    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", sessions::create);
        route.post("/login", sessions::store);
        route.get("/register", registrations::create);
        route
            .post("/register", registrations::store)
            .middleware(Throttle::per_hour(10).bucket("register"));
    });

    route.middleware(Authenticate).group(|route| {
        route.delete("/logout", sessions::destroy);

        route.get("/verify-email", email_verifications::create);
        route
            .post("/verify-email", email_verifications::store)
            .middleware(Throttle::per_minute(6).bucket("verification-resend"));
        route
            .get("/verify-email/{id}/{hash}", email_verifications::show)
            .middleware(Throttle::per_minute(6).bucket("verification-verify"));

        route.middleware(RequireVerifiedEmail).group(|route| {
            resource!(monitors);
            route.post("/monitors/{monitor}/pause", monitor_pauses::store);
            route.delete("/monitors/{monitor}/pause", monitor_pauses::destroy);

            route.get("/settings/notifications", notification_settings::edit);
            route.put("/settings/notifications", notification_settings::update);
            route.delete("/settings/notifications", notification_settings::destroy);
            route
                .post("/settings/notifications/test", webhook_tests::store)
                .middleware(Throttle::per_minute(3).bucket("webhook-test"));
        });
    });

    route.fallback(async || laravel::abort(404));
}
