use laravel::db::{self, AnyTransaction};

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.string("webhook_url").length(2048).nullable();
            table
                .string("webhook_secret")
                .default(db::raw!("replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')"));
            table.timestamp("webhook_last_sent_at").nullable();
            table.string("webhook_last_error").nullable();
        })
        .await
}
