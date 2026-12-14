# Working on Observy

- Start with PROJECT_STATUS.md and the relevant ROADMAP.md item. Follow the affected path in ARCHITECTURE.md and inspect the actual source on the target branch. Avoid scanning unrelated packages or media.
- Keep deployment and main branch evidence separate. Check nested guidance, especially observy-web/AGENTS.md for Next.js work.
- For device or budget changes run sh scripts/check.sh from the root after the README install step. Add a focused regression test for changed behaviour. For web changes run npm run lint and ./node_modules/.bin/tsc --noEmit inside observy-web after npm ci.
- The API syntax check covers parsing only. Exercise changed endpoints with temporary data and local fixtures. Keep stress tests off the live station. Use synthetic keys and mocked hardware. Keep secrets, precise locations and private clips out of commits and logs.
- Default to offline tests and zero paid inference. Keep motion decisions local and fail safe when occupancy is unknown.
- Update status when evidence changes, architecture when interfaces change and roadmap when acceptance checks pass. Report the revision, checks run and remaining gaps briefly.

## Collaboration

Write repository documentation in English. Discuss work and report in Ukrainian. Implement, test and open pull requests independently within the agreed milestone. The owner approves merges. At each milestone summarize evidence, gaps and the recommended next direction. Ask for a decision if the direction or scope changes materially. Record alternatives, reasons and review triggers in docs/decisions.

Keep evidence easy to find for the 23:30 Europe/Kyiv daily report. Distinguish proposed, tested, merged and deployed work. The scheduled report runs separately.
