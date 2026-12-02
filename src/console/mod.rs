mod inspire;

use laravel::prelude::*;
use laravel::schedule::{self, Schedule};

use crate::jobs::check_all_monitors;
use crate::models::Check;

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule.command("inspire").hourly();

    schedule
        .call(check_all_monitors)
        .name("check-all-monitors")
        .every_minute()
        .without_overlapping_for(5.minutes());

    schedule.call(prune_checks).daily();
}

async fn prune_checks() -> laravel::Result<()> {
    Check::prune(30.days()).await?;

    Ok(())
}
