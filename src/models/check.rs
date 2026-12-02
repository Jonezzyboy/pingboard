use std::collections::HashMap;

use laravel::db;
use laravel::model::{BelongsTo, model};
use laravel::prelude::*;
use laravel::time::{Span, Timestamp};
use serde::{Deserialize, Serialize};

use crate::models::Monitor;

#[model]
pub struct Check {
    pub id: i64,
    pub monitor_id: i64,
    pub status_code: Option<i32>,
    pub latency_ms: i32,
    pub ok: bool,
    pub error: Option<String>,
    pub checked_at: Timestamp,

    #[belongs_to]
    pub monitor: BelongsTo<Monitor>,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, Deserialize, Enum)]
pub enum HistoryRange {
    #[default]
    #[serde(rename = "24h")]
    Day,
    #[serde(rename = "7d")]
    Week,
    #[serde(rename = "30d")]
    Month,
}

impl HistoryRange {
    fn bucket_seconds(self) -> i64 {
        match self {
            Self::Day => 3_600,
            Self::Week => 6 * 3_600,
            Self::Month => 24 * 3_600,
        }
    }

    fn bucket_count(self) -> i64 {
        match self {
            Self::Day => 24,
            Self::Week => 28,
            Self::Month => 30,
        }
    }

    /// Epoch second of the oldest bucket; the newest bucket is the one holding now.
    fn first_bucket(self) -> i64 {
        let size = self.bucket_seconds();
        let current = laravel::now().timestamp().as_second().div_euclid(size) * size;

        current - (self.bucket_count() - 1) * size
    }

    pub fn since(self) -> laravel::Result<Timestamp> {
        Ok(Timestamp::from_second(self.first_bucket())?)
    }
}

/// One bucket of a monitor's history; `None` means no checks ran in it.
#[derive(Debug, Serialize)]
pub struct HistoryPoint {
    pub at: i64,
    pub avg_latency_ms: Option<f64>,
    pub uptime: Option<f64>,
}

#[derive(db::FromRow)]
struct Bucket {
    at: i64,
    avg_latency_ms: f64,
    checks: i64,
    ok_checks: i64,
}

impl Check {
    /// Delete checks older than the given age.
    pub async fn prune(age: Span) -> laravel::Result<u64> {
        let cutoff = laravel::now().minus(age).timestamp();

        Check::query().filter(Check::checked_at.lt(cutoff)).delete().await
    }

    /// Average latency and uptime per bucket across the range, oldest first, with empty buckets kept.
    pub async fn history(monitor_id: i64, range: HistoryRange) -> laravel::Result<Vec<HistoryPoint>> {
        let size = range.bucket_seconds();
        let since = range.since()?;

        let buckets: HashMap<i64, Bucket> = db::query!(
            "SELECT (floor(extract(epoch FROM checked_at) / {size}) * {size})::bigint AS at,
                    avg(latency_ms)::float8 AS avg_latency_ms,
                    count(*) AS checks,
                    count(*) FILTER (WHERE ok) AS ok_checks
             FROM checks
             WHERE monitor_id = {monitor_id} AND checked_at >= {since}
             GROUP BY 1"
        )
        .select_as::<Bucket>()
        .await?
        .into_iter()
        .map(|bucket| (bucket.at, bucket))
        .collect();

        let first = range.first_bucket();

        Ok((0..range.bucket_count())
            .map(|index| {
                let at = first + index * size;
                let bucket = buckets.get(&at);

                HistoryPoint {
                    at,
                    avg_latency_ms: bucket.map(|bucket| bucket.avg_latency_ms),
                    uptime: bucket.map(|bucket| bucket.ok_checks as f64 * 100.0 / bucket.checks as f64),
                }
            })
            .collect())
    }
}
