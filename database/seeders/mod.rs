use laravel::db::{self, seeder};
use laravel::model::create;
use laravel::prelude::*;

use crate::models::User;

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    let user = create!(User::factory() {
        name: "Test User",
        email: "test@example.com",
    })
    .await?;

    let [laravel, example, _] = create!([
        user.monitors() { name: "Laravel", url: "https://laravel.com" },
        user.monitors() { name: "Example", url: "https://example.com" },
        user.monitors() { name: "Always down", url: "https://pingboard-demo.invalid" },
    ])
    .await?
    .try_into()
    .expect("three monitors");

    // A month of 15-minute checks with a daily latency swing and one two-hour Laravel outage nine days ago...
    db::query!(
        "INSERT INTO checks (monitor_id, status_code, latency_ms, ok, checked_at)
         SELECT m.id,
                CASE WHEN outage THEN 503 ELSE 200 END,
                (m.base * (1 + 0.4 * sin(extract(epoch FROM t) / 86400 * 2 * pi()) + 0.3 * random()))::int,
                NOT outage,
                t
         FROM (VALUES ({laravel.id}, 300), ({example.id}, 80)) AS m(id, base),
              generate_series(
                  date_trunc('minute', now() AT TIME ZONE 'utc') - interval '30 days',
                  now() AT TIME ZONE 'utc' - interval '15 minutes',
                  interval '15 minutes'
              ) AS t,
              LATERAL (
                  SELECT m.id = {laravel.id}
                     AND t >= now() AT TIME ZONE 'utc' - interval '9 days'
                     AND t < now() AT TIME ZONE 'utc' - interval '9 days' + interval '2 hours' AS outage
              ) AS o"
    )
    .insert()
    .await?;

    let started_at = laravel::now().minus(9.days());
    create!(laravel.incidents() {
        started_at: &started_at,
        resolved_at: started_at.plus(2.hours()),
    })
    .await?;

    Ok(())
}
