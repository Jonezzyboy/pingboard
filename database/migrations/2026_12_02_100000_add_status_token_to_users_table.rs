use laravel::db::{self, AnyTransaction};

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table
                .uuid("status_token")
                .default(db::raw!("gen_random_uuid()"))
                .unique();
        })
        .await
}
