use laravel::model::{BelongsTo, model};
use laravel::prelude::*;
use laravel::time::{Span, Timestamp};

use crate::models::Monitor;

#[model]
pub struct Check {
    pub id: i64,
    pub monitor_id: i64,
    pub status_code: Option<i32>,
    pub latency_ms: i32,
    pub ok: bool,
    pub checked_at: Timestamp,

    #[belongs_to]
    pub monitor: BelongsTo<Monitor>,
}

impl Check {
    /// Delete checks older than the given age.
    pub async fn prune(age: Span) -> laravel::Result<u64> {
        let cutoff = laravel::now().minus(age).timestamp();

        Check::query().filter(Check::checked_at.lt(cutoff)).delete().await
    }
}
