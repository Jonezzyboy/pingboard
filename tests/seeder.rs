use app::seeders;
use laravel::testing::prelude::*;

#[laravel::test]
async fn the_seeder_builds_a_month_of_demo_history(app: Application) {
    app.seed(seeders::database).await;

    app.assert_database_count("monitors", 3).await;
    app.assert_database_count("checks", 2 * 30 * 24 * 4).await;
    app.assert_database_count("incidents", 1).await;
}
