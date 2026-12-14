const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const { once } = require('node:events');

test('idle device retries invalid acknowledgement without restart or new visit', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'observy-retry-'));
  const cwd = process.cwd();
  process.chdir(dir);
  t.after(() => {
    process.chdir(cwd);
    fs.rmSync(dir, {recursive:true, force:true});
  });
  process.env.NO_PROXY = '127.0.0.1';
  process.env.OBSERVY_DEVICE_KEY = 'fixture';
  const queue = require('../observy-device/src/services/queue.service');
  const { startQueueRecovery } = require('../observy-device/src/services/queue-worker.service');
  fs.writeFileSync('test.jpg', 'fixture');
  queue.enqueueObservation({ stationId:'garden', traceId:'obs_idle', photoPath:'test.jpg' });
  let calls = 0;
  const server = http.createServer((req, res) => {
    req.resume();
    calls++;
    res.end(calls === 1 ? '<html>login</html>' :
      JSON.stringify({ id:'saved', observation_id:'obs_idle', station_id:'garden' }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const stop = startQueueRecovery({
    apiUrl:'http://127.0.0.1:' + server.address().port, intervalMs:50
  });
  t.after(stop);
  const deadline = Date.now() + 8000;
  let retained = false;
  while (Date.now() < deadline) {
    const [item] = queue.listPendingObservations();
    if (!item) break;
    if (item.attempts === 1) retained = true;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.ok(retained);
  assert.equal(calls, 2);
  assert.deepEqual(queue.listPendingObservations(), []);
});
