use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("monitors", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("name");
            table.string("url").length(2048);
            table.integer("expected_status").default(200);
            table.boolean("is_up").nullable();
            table.timestamp("last_checked_at").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("checks", |table| {
            table.id();
            table.foreign_id("monitor_id").constrained().cascade_on_delete();
            table.integer("status_code").nullable();
            table.integer("latency_ms");
            table.boolean("ok");
            table.timestamp("checked_at");

            table.index(["monitor_id", "checked_at"]);
        })
        .await?;

    tx.schema()
        .create("incidents", |table| {
            table.id();
            table.foreign_id("monitor_id").constrained().cascade_on_delete();
            table.timestamp("started_at");
            table.timestamp("resolved_at").nullable();

            table.index(["monitor_id", "started_at"]);
        })
        .await
}
