# Pingboard

An uptime monitor built with [Laravel for Rust](https://laravel.com/rust/docs), Inertia, React and Tailwind.

Add URLs to watch and Pingboard checks each one every minute, records the status code and response time, opens an incident and emails you when a site goes down, and emails you again when it recovers. Each monitor has response-time and uptime graphs over 24 hours, 7 days or 30 days, and every account gets a public status page.

## Running locally

Requirements: Rust, Node 22+, and Docker.

```shell
docker compose up -d          # Postgres on 127.0.0.1:5432
cp .env.example .env
npm install
cargo run -- key:generate
cargo run -- migrate
cargo run -- db:seed          # test@example.com / password, with a month of demo history
```

Then run these in two terminals:

```shell
npm run dev                   # web server, queue worker and Vite
cargo run -- schedule:work    # queues a check for every monitor each minute
```

Open http://localhost:8000. Alert emails are written to the log while `MAIL_MAILER=log`.

## Tests

```shell
cargo test
npm run types:check && npm run check
```
