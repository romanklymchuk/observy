# Observy

A garden bird observation station built around a Raspberry Pi Zero 2 W and a standard Camera Module 3. The first field pilot aims to record visits reliably through intermittent Wi-Fi on battery power.

| Start here | Use it to |
| --- | --- |
| [Vision](VISION.md) | Understand the family experience, research goals and campaign concept |
| [Project status](PROJECT_STATUS.md) | Check the branch, evidence and next task |
| [Architecture](ARCHITECTURE.md) | Trace an observation from capture to the web feed |
| [Roadmap](ROADMAP.md) | Find acceptance checks for each milestone |
| [Agent guide](AGENTS.md) | Work on a small change with relevant checks |

## Local checks

From the repository root with Node 24, npm and a POSIX shell, install test dependencies once and run the checks.

```sh
npm ci --prefix observy-device --ignore-scripts
sh scripts/check.sh
```

The install skips native hardware builds. Use a separate checkout for real hardware. The checks run budget tests, check API entry-point syntax and exercise device mocks using a dummy key. A simulated microphone failure is expected. No VPS, camera or paid API is required.

## Estimate costs and battery life

```sh
node scripts/estimate.mjs 200 94 1.5
```

Arguments in order are daily visits, usable watt-hours measured at the output and average watts across all loads. Omit them to run the example. Measure both servo and Pi supply paths before sizing the battery.

The table compares a free pilot, 5% selection and all visits without caps. The filtered scenario rounds visits up daily and models 20 calls/day and $3 over 30 days. Each call assumes 5,000 input and 200 output tokens at illustrative rates of $0.40 and $1.60 per million. Change assumptions in [budget.mjs](scripts/budget.mjs). This offline estimate excludes retries, hosting, storage and development subscriptions. It enforces no live spending limits.
