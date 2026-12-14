# Cloud MVP preflight

Scope: delivery PR #3 at e21fb0a plus this branch's device corrections.
PR #2 documents the roadmap against main. Its status snapshot predates the delivery fixes.
Neither PR establishes the installed revision. Check the Compose checkout and running
image IDs before attributing results to a release.

## Findings and checks

- **Startup blocker fixed here.** POST /stations required X-Device-Key but the client
  omitted it. The local registration test failed with 401 before this change.
  Use the same device key as heartbeat and upload. A viewer Basic Auth challenge
  at the reverse proxy is a separate concern. Verify device routing before field use.
- **Offline recovery fixed here.** Previously only the first 20 eligible records
  at startup were attempted. A single worker now polls independently of triggers,
  up to five due items per pass, with 15 seconds between passes. Stop scheduling
  on runtime exit. For a continuous station verify MAX_CAPTURE_CYCLES=0 (default 3).
  Failed acknowledgements retain the queued files. Queue metadata uses atomic rename.
- **Remaining reliability risks.** A power cut between capture and durable enqueue
  can still lose a visit. Corrupt metadata is logged and skipped. Permanent errors
  can accumulate indefinitely. Monitor free space, failed retries and oldest pending
  age. Add a bounded retention policy and error quarantine before unattended operation.
- **Storage and web.** Single-writer JSON serializes full reads and writes. The web
  client returns an empty list on request failure, so outages can look like no visits.
  Add an explicit unavailable state, pagination and indexed persistence. Compose
  volumes survive ordinary recreation but do not establish a recoverable backup.
- **Deployment.** The repository Caddyfile does not show the observed Basic Auth
  challenge. Keep viewer protection in place. Verify deployed configuration privately.
  Heartbeats in the runtime depend on capture progress after startup. A quiet garden
  can appear offline. Test a separate heartbeat schedule before alerting on silence.

## Reproduction

Install both packages as in DEPLOY.md. Use a disposable checkout without live .env files.

```sh
OBSERVY_DEVICE_KEY=offline-test node --test observy-device/tests/*.test.js tests/*.test.cjs
node tests/cloud-benchmark.cjs
```

Local Node 24.22.3, median of three runs per size. Four concurrent clients,
24 timed uploads and one warmup per isolated instance. Each 500,000-byte
fixture has a JPEG signature only. Archive rows reuse one photo. Timing
includes local HTTP. One feed read per run. All 216 timed uploads were
accounted for. Small samples are sensitive to warmup and host scheduling.

| Seed events | Median of upload p95 (ms) | Feed (ms) | Feed bytes |
| ---: | ---: | ---: | ---: |
| 0 | 58.1 | 2.1 | 6817 |
| 1000 | 36.3 | 4.6 | 290817 |
| 10000 | 184.7 | 25.9 | 2846817 |

These are burst measurements under the 30 uploads/minute process-wide limit.
Five retries every 15 seconds can consume up to 20 slots/minute on one busy
station. Clients share the remaining capacity. Repeat with actual traffic logs
before sizing a fleet.

## Outstanding field checks

1. On the VPS record running image IDs, revision evidence, disk space and container
   restarts. Time ten spaced internal GET /health and /feed requests. Record response
   codes, bytes and median/max latency. Stop on errors. Compare with authenticated
   HTTPS if available. Avoid live event writes.
2. Check provider backup timestamps, last successful application backup and coverage
   of both named volumes. Restore an existing copy to isolated storage with the same
   API revision, compare event counts, references and sample hashes. Record backup age
   and restore duration. Never overwrite live volumes. A fixture restore alone is insufficient.
3. At the physical Pi verify a local console or independent recovery channel before
   interrupting Wi-Fi. Record the initial backlog. During a supervised outage trigger
   one test capture. Record the queued ID and UTC timestamp. Reconnect, then wait for
   idle replay without another trigger or reboot. Confirm one server record with the
   same ID and time, readable media and a return to the initial backlog. If the link
   fails to recover, restore it locally and retain diagnostic logs without credentials.
