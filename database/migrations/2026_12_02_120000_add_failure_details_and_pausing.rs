use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("checks", |table| {
            table.string("error").nullable();
        })
        .await?;

    tx.schema()
        .alter("incidents", |table| {
            table.string("cause").nullable();
        })
        .await?;

    tx.schema()
        .alter("monitors", |table| {
            table.boolean("paused").default(false);
        })
        .await
}
