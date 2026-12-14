# Observation lifecycle

## Current main branch

```mermaid
flowchart LR
  T[Trigger] --> C[Camera burst and optional audio]
  C --> V[Frame selection]
  V --> U[Device upload]
  Q[Offline queue] --> W[Retry worker] --> U
  U -->|POST /events| A[Express]
  P[Telemetry] -->|Heartbeat| A
  A --> D[JSON files and uploads]
  D --> F[GET /feed and media]
  F --> N[Next.js]
```

- [Capture cycle](observy-device/src/runtime/capture-cycle.js) coordinates hardware and [vision](observy-device/vision). Frame selection and species identification are separate tasks.
- [Queue worker](observy-device/src/services/queue-worker.service.js) passes capturedAt to the uploader. The uploader currently generates a fresh captured_at. Each API insertion assigns a new UUID.
- [API](observy-api/src/server.js) checks X-Device-Key for uploads and heartbeat. The events path rewrites the JSON archive and returns the full feed. Prisma schema files do not establish a running database.
- Main uses localhost for web media and random placeholder species. Exclude those labels from research. [Cloud deployment notes](https://github.com/romanklymchuk/observy/blob/1032124ebab2e5d74345864bfb09436fc7ab6d73/docs/DEPLOY.md) describe Caddy forwarding /api and /uploads to Express and other requests to Next.js. Verify viewer access separately before publishing footage.

## Proposed field design

Generate one persistent observation ID and UTC capture time before enqueueing. Keep the same pair on retries. Store server receipt time separately. Enforce uniqueness per station and observation. Acknowledge after durable media and metadata storage. Remove queued data only after acknowledgement.

Start with local recording and manual review. Sample ordinary visits too, so missed events can be estimated. A future filter may flag unusual swallowing or regurgitation for review. A flag cannot establish disease. Keep paid inference disabled during the pilot.

Reserve independent feed and tray-cover actuators. A local controller owns motion. On an owner-approved pause inhibit dispensing, wait for independently verified clearance and allow closure only while clear. Unknown occupancy or a fault blocks motion. Stop on obstruction. Persist quarantine across reboot and require manual clearance after cleaning. Cloud predictions cannot directly drive either actuator.

## Planned interfaces

- Keep camera, microphone, temperature and humidity behind device adapters. The owner reports having the audio and environmental hardware. Validate each input independently. Add feed level, power metering and independent presence sensing. Represent missing readings as unavailable.
- Store visit ID, station pseudonym, UTC time, coverage, sensor availability and a private clip reference. Keep owner annotations separate from versioned model suggestions. Allow unknown identity and uncertain matches across visits.
- Start with manual review. A future recommendation shows the relevant clip and uncertainty. Publish numerical probabilities only after calibration. The owner decides whether to pause. Optional automation must retain local safety checks. During the pilot an alert alone never moves a servo.
- Separate private storage from research export. Check sharing permissions and remove precise locations before release. Track consent separately for model training.
