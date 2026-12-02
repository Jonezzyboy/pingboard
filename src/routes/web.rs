use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;
use laravel::routing::resource;

use crate::http::handlers::{monitors, registrations, sessions, status_pages, welcome};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);
    route.get("/status/{user:status_token}", status_pages::show);

    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", sessions::create);
        route.post("/login", sessions::store);
        route.get("/register", registrations::create);
        route.post("/register", registrations::store);
    });

    route.middleware(Authenticate).group(|route| {
        route.delete("/logout", sessions::destroy);
        resource!(monitors);
    });

    route.fallback(async || laravel::abort(404));
}
