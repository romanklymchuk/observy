// Offline projection. Prices are examples in USD per million tokens.
export function project({
  visits = 200, days = 30, fraction = 0.05, dailyLimit = 20, usdLimit = 3,
  input = 5000, output = 200, inputRate = 0.4, outputRate = 1.6,
  usableWh = 94, watts = 1.5
} = {}) {
  const counts = [visits, days, dailyLimit, input, output];
  const numbers = [...counts, fraction, usdLimit, inputRate, outputRate, usableWh, watts];
  if (!counts.every(Number.isSafeInteger) || days < 1 ||
      !numbers.every(n => Number.isFinite(n) && n >= 0) ||
      fraction > 1 || watts === 0) throw new RangeError('Check units and ranges');
  const perCall = (input * inputRate + output * outputRate) / 1e6;
  const candidates = Math.ceil(visits * fraction) * days;
  const calls = Math.min(candidates, dailyLimit * days,
    perCall ? Math.floor(usdLimit / perCall) : Infinity);
  return {
    candidates, calls, skipped: candidates - calls,
    usd: Number((calls * perCall).toFixed(6)),
    hours: Number((usableWh / watts).toFixed(1)),
    requiredWh72h: watts * 72
  };
}
