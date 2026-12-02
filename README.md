# Pingboard

An uptime monitor built with [Laravel for Rust](https://laravel.com/rust/docs), Inertia, React and Tailwind.

Add URLs to watch and Pingboard checks each one every minute, records the status code and response time, opens an incident and emails you when a site goes down, and emails you again when it recovers. Each monitor has response-time and uptime graphs over 24 hours, 7 days or 30 days, and every account gets a public status page.

## Running locally

Requirements: Rust, Node 22+, and Docker.

```shell
docker compose up -d          # Postgres on 127.0.0.1:5432, Mailpit on 127.0.0.1:8025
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

Open http://localhost:8000. Verification and alert emails land in Mailpit at http://localhost:8025.

## Webhook alerts

Under **Settings**, each account can add one webhook that fires whenever a monitor goes down or recovers, alongside the email alert.

- A `hooks.slack.com` incoming webhook gets a Slack message.
- Any other HTTPS endpoint gets JSON with `X-Pingboard-Event` and `X-Pingboard-Signature: sha256=<hex>`, the HMAC-SHA256 of the raw body keyed with the signing secret shown on the settings page:

```json
{
    "event": "monitor.down",
    "monitor": { "id": 3, "name": "Shop", "url": "https://shop.example.com" },
    "cause": "Timed out after 10 seconds",
    "occurred_at": "2026-12-02T12:03:00Z",
    "dashboard_url": "https://pingboard.example.com/monitors/3"
}
```

`event` is `monitor.down`, `monitor.up` or `test`, and `monitor` is `null` for a test. Failed deliveries retry three times over about six minutes, except 4xx rejections other than 408, 409 and 429. Webhooks must be public HTTPS addresses and never follow redirects.

## Tests

```shell
cargo test
npm run types:check && npm run check
```

## Deploying

Pingboard needs a host that runs a long-lived process, plus Postgres. Run three processes from the release binary:

```shell
pingboard serve
pingboard queue:work --concurrency=20   # concurrent checks; size to monitor count
pingboard schedule:run                   # from cron, every minute
```

Production `.env`:

- `APP_ENV=production` and `APP_DEBUG=false`
- `APP_KEY` set to a fresh key from `pingboard key:generate --show`, never the local one
- `APP_URL` set to the public `https://` address, which signs verification links and marks cookies secure
- `MAIL_MAILER` set to a real mailer, because verification and alert emails need to arrive

Checks only reach public addresses. Private, loopback, link-local and metadata IPs are refused at validation time and again when DNS resolves.
