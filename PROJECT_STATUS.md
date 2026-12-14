# Field alpha status

**Next task** — preserve capture time across offline delivery. Start with a failing test in observy-device/tests using a fixed past timestamp. Inspect the multipart payload after queue replay. Then fix [upload.service.js](observy-device/src/services/upload.service.js) and keep a fallback for callers without a timestamp.

## Evidence by revision

| Baseline | Evidence | Remaining uncertainty |
| --- | --- | --- |
| main at e1360dd | Device, Express and Next.js in one tree. Mock tests cover microphone loss, photo-only uploads and rejection of missing media by the device. | Real garden endurance, real video and physical actuation remain unverified. |
| [Cloud MVP at 1032124](https://github.com/romanklymchuk/observy/tree/1032124ebab2e5d74345864bfb09436fc7ab6d73) | Compose, Caddy, relative media URLs, staged uploads, request limits and unknown species fallback. | Which revision and proxy configuration the VPS runs remains unconfirmed. |

The [hardware log](observy-device/HARDWARE_STATUS.md) records prior camera and LAN checks. Treat its pending items as historical until retested. The local main API accepted a repeated submission under a new ID. Its upload rate fell as the JSON archive grew. Repeat on the chosen cloud revision before capacity planning.

## Pilot record

For each supervised run record revision, hours, usable Wh, mean W, visits, missing or duplicate events, maximum queue depth, disk growth and reset count. Keep raw clips and location data private. No field measurements are recorded here yet.

See [product direction](VISION.md) and [pilot decisions](docs/decisions/001-field-pilot.md). These describe intended features. The next engineering task remains timestamp preservation.
