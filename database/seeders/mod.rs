use laravel::db::seeder;
use laravel::model::create;

use crate::models::User;

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    let user = create!(User::factory() {
        name: "Test User",
        email: "test@example.com",
    })
    .await?;

    create!([
        user.monitors() { name: "Laravel", url: "https://laravel.com" },
        user.monitors() { name: "Example", url: "https://example.com" },
        user.monitors() { name: "Always down", url: "https://pingboard-demo.invalid" },
    ])
    .await?;

    Ok(())
}
