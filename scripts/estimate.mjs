import { project } from './budget.mjs';
const args = process.argv.slice(2);
if (args.length > 3) throw new Error('Expected visits/day, usable Wh, average W');
const [visits, usableWh, watts] = args.map(Number);
const scenarios = { visits, usableWh, watts };
console.table({
  pilot: project({ ...scenarios, fraction: 0 }),
  filtered: project(scenarios),
  allUncapped: project({ ...scenarios, fraction: 1, dailyLimit: visits ?? 200,
    usdLimit: Number.MAX_SAFE_INTEGER })
});
