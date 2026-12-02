use laravel::event::Event;

#[derive(Event)]
pub struct ExampleEvent {
    pub id: u64,
}

#[derive(Event)]
pub struct MonitorStatusChanged {
    pub monitor_id: i64,
    pub is_up: bool,
    pub cause: Option<String>,
}
