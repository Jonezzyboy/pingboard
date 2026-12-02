use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::Monitor;

#[model]
pub struct Incident {
    pub id: i64,
    pub monitor_id: i64,
    pub started_at: Timestamp,
    pub resolved_at: Option<Timestamp>,
    pub cause: Option<String>,

    #[belongs_to]
    pub monitor: BelongsTo<Monitor>,
}
