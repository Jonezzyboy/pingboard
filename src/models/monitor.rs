use laravel::auth::{Access, policy};
use laravel::model::{BelongsTo, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{Check, Incident, User};

#[model]
pub struct Monitor {
    pub id: i64,
    pub user_id: i64,
    pub name: String,
    pub url: String,
    #[default]
    pub expected_status: i32,
    pub is_up: Option<bool>,
    #[default]
    pub paused: bool,
    pub last_checked_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<User>,
    #[has_many]
    pub checks: HasMany<Check>,
    #[has_many(filter = Check::ok.eq(true))]
    pub ok_checks: HasMany<Check>,
    #[has_many]
    pub incidents: HasMany<Incident>,
}

pub struct MonitorPolicy;

#[policy]
impl MonitorPolicy {
    pub fn manage(user: &User, monitor: &Monitor) -> Access {
        if user.id == monitor.user_id {
            Access::allow()
        } else {
            Access::deny_as_not_found()
        }
    }
}

#[factory(Monitor)]
pub struct MonitorFactory;

impl MonitorFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Monitor> {
        create!(Monitor {
            user: User::factory(),
            name: fake.company(),
            url: "https://example.com",
        })
    }
}
