import test from 'node:test';
import assert from 'node:assert/strict';
import { project } from './budget.mjs';

test('30 day example and battery at the USB output', () => {
  assert.deepEqual(project(), { candidates: 300, calls: 300, skipped: 0,
    usd: 0.696, hours: 62.7, requiredWh72h: 108 });
});
test('daily and period limits each constrain calls', () => {
  assert.equal(project({ fraction: 1 }).calls, 600);
  assert.equal(project({ usdLimit: 0.01 }).calls, 4);
  assert.equal(project({ usdLimit: 0 }).calls, 0);
});
test('reject invalid inputs', () => {
  for (const watts of [0, -1, NaN, Infinity]) assert.throws(() => project({ watts }));
  assert.throws(() => project({ visits: 1.5 }));
});
