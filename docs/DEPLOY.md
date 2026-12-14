# Observy Cloud MVP deployment

The production stack runs Express API, Next.js Web, and Caddy on one Linux VPS.
No Raspberry Pi or Mac connection is required for the test feed.

## Prerequisites

- Linux VPS with Docker Engine and Docker Compose plugin
- A domain with DNS A/AAAA pointed to the VPS
- TCP ports 80 and 443 allowed; optionally UDP 443
- Git and HTTPS egress to pull images

## Deploy

```bash
git clone https://github.com/romanklymchuk/observy.git
cd observy
cp .env.example .env
```

Edit `.env` on the server: set `OBSERVY_DOMAIN` to the DNS name
(without scheme) and `OBSERVY_DEVICE_KEY` to a securely generated
secret (e.g. `openssl rand -hex 32`). Never commit the file.

```bash
docker compose config --quiet
docker compose up -d --build
docker compose ps
curl -fsS https://YOUR_DOMAIN/api/health
```

The dashboard is at `https://YOUR_DOMAIN/`. Device API endpoint is
`https://YOUR_DOMAIN/api`; send `X-Device-Key` for `POST /events`
and `POST /stations/{id}/heartbeat`.

Docker named volumes `observy_data` and `observy_uploads` persist
events JSON, station status, photos and audio across ordinary restarts.
They do NOT survive deleting volumes or a VPS loss: configure backups.
Do not run `docker compose down -v` without a deliberate restore plan.

## Notes and limitations

- This MVP deliberately does not deploy the separate Vision Worker.
  Placeholder species detection returns `Unknown Visitor`.
- Public `/api/feed`, `/api/events`, `/api/stations/{id}/status`,
  and `/uploads` are not authenticated. Use a private test domain
  or add viewer access control before sharing private observations.
- Upload size is limited to 15 MiB per file; media signature validation,
  rate limits, monitoring, backup automation, and broader API hardening
  are not yet complete. Restrict who knows the device key.
- API uses JSON files, suitable for limited single-instance alpha only.
- Docker builds and HTTPS have not yet been verified on an actual VPS.

## Delivery contract and offline checks

Upgrade the API before devices. A capture cycle sends its stable trace ID as
`observation_id` and its UTC start time as `captured_at`. A retry within the
same station returns the original record (200 instead of 201). First write
wins, even if a later payload differs. Never recycle IDs. Legacy clients
without an ID still create one event per request. Existing records without
IDs cannot be matched retroactively. This relies on one API process and
retention of the JSON record. Use a database uniqueness constraint before
scaling to multiple writers.

From a separate test checkout with Node 24 on Linux:

```sh
npm ci --prefix observy-api --ignore-scripts
npm ci --prefix observy-device --ignore-scripts
OBSERVY_DEVICE_KEY=offline-test node --test observy-device/tests/*.test.js tests/delivery.test.cjs
```

The integration test uses temporary storage, loopback, a synthetic JPEG
signature fixture and simulated clock advances. It exercises queue replay,
rate limiting and a copy of idle API data restored into a second instance.
This does not verify live backups or power-loss recovery during a write.
