# Field roadmap

Work in order. Check a box when its evidence is recorded in [project status](PROJECT_STATUS.md).

## 1. Reliable delivery

- [ ] Replay an offline visit after restart. Verify that captured_at matches the original capture to the millisecond.
- [ ] Simulate a lost acknowledgement. Two submissions must yield one feed item and one media set.
- [ ] Test a disposable Cloud MVP instance with fixture media. Check upload, feed, media retrieval and recovery after throttling. Record revision and latency separately from main.
- [ ] Restore metadata and media into an empty test instance and verify a sample against the original.

## 2. Garden pilot

- [ ] Build a wooden enclosure with a removable tray, protected electronics and space for two servos. Check beak and neck visibility on sample footage.
- [ ] Measure usable Wh and average watts including Wi-Fi retries. Verify 72 hours on battery, then a supervised seven-day run with battery swaps logged.
- [ ] Record short clips locally. Test proposed expiry at 24 hours for ordinary clips and 30 days for flagged clips using synthetic timestamps. Verify disk headroom.

## 3. Behaviour review and mechanical safety

- [ ] Run a month with zero paid calls. Label ordinary and unusual clips manually. Measure missed events and false alerts on a separate sample before choosing a threshold.
- [ ] Bench-test both servos without animals. Verify obstruction stop, sensor failure, power loss and manual reset before enabling any field motion.
- [ ] If paid review adds value, implement persistent daily and monthly counters including retries. Test with a fake provider at both limits. Start with 20 calls per day and USD 3 per month. Continue local recording when exhausted.

## 4. Prototype demonstration and Kickstarter decision

- [ ] Compare 72 h and 168 h battery targets without charging or swaps under the same recorded duty cycle. Report extended-pack runtime separately. A week with swaps measures reliability only.
- [ ] Demonstrate clip review, owner decision and safe servicing. Record a [campaign storyboard](VISION.md) with evidence for each claim. Review measured costs and gaps with the owner before launch.

## 5. Long-term research

- [ ] Evaluate an Observy behaviour model against independent labels from held-out gardens. Report missed events, false alerts per observation hour and uncertainty. Keep owner review as default.
- [ ] Test individual recognition across days on independently confirmed examples. Report false matches and unknowns before displaying return histories.
- [ ] Pilot voluntary research export with documented permissions, coverage and a scientific review protocol. Review the design with prospective partners before international expansion.
