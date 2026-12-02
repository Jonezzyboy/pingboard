use app::http::handlers::monitors;
use app::models::User;
use laravel::auth::VerificationEmail;
use laravel::mail;
use laravel::testing::prelude::*;

#[laravel::test]
async fn registering_sends_a_verification_link(app: Application) {
    let mail = mail::fake();

    app.post("/register")
        .form([
            ("name", "Taylor"),
            ("email", "taylor@example.com"),
            ("password", "correct-horse-battery"),
            ("password_confirmation", "correct-horse-battery"),
        ])
        .await
        .assert_redirect();

    mail.assert_queued_where::<VerificationEmail>(|email| email.has_to("taylor@example.com"));
}

#[laravel::test]
async fn unverified_users_cant_manage_monitors_until_they_verify(app: Application) -> laravel::Result<()> {
    let user = User::factory().unverified().create().await?;
    let mail = mail::fake();

    app.get("/monitors")
        .acting_as(&user)
        .await
        .assert_redirect_to("/verify-email");

    app.post("/verify-email").acting_as(&user).await.assert_redirect();
    let link = mail.queued::<VerificationEmail>()[0].mailable().url.clone();

    app.get(link)
        .acting_as(&user)
        .await
        .assert_redirect_to(route!(monitors::index)?);

    let user = User::find(user.id).await?.unwrap();
    assert!(user.email_verified_at.is_some());
    app.get("/monitors").acting_as(&user).await.assert_ok();

    Ok(())
}
