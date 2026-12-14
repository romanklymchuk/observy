// Install both packages with npm ci --ignore-scripts, then node --test tests/delivery.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { once } = require('node:events');
const exec = require('node:util').promisify(require('node:child_process').execFile);
const services = path.resolve(__dirname, '../observy-device/src/services');
const api = path.resolve(__dirname, '../observy-api');
const { uploadEvent } = require(path.join(services, 'upload.service'));

test('offline delivery survives restart and lost acknowledgement', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'observy-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.cpSync(path.join(api, 'src'), path.join(dir, 'src'), { recursive: true });
  fs.symlinkSync(path.join(api, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
  process.env.OBSERVY_DEVICE_KEY = 'local-fixture';
  process.env.NO_PROXY = '127.0.0.1';
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const server = require(path.join(dir, 'src/server')).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const apiUrl = 'http://127.0.0.1:' + server.address().port;
  const { ensureStation } = require(path.join(services, 'station.service'));
  const registered = await ensureStation({ apiUrl, stationId: 'observy-alpha-01',
    stationName: 'Pilot', locationName: 'Fixture' });
  assert.equal(registered.locationName, 'Fixture');
  const photoPath = path.join(dir, 'bird.jpg');
  fs.writeFileSync(photoPath, Buffer.from([255,216,255,224,255,217]));
  const visit = { stationId: 'garden', traceId: 'obs_123', photoPath,
    capturedAt: '2025-03-01T10:30:45.123Z' };
  const send = extra => uploadEvent({ ...visit, apiUrl, ...extra });
  const worker = code => exec(process.execPath, ['-e', code], {
    cwd: dir, env: { ...process.env, services, apiUrl, visit: JSON.stringify(visit) }
  });
  // The server committed the first upload. Simulate losing its response.
  const first = await send();
  await worker("require(process.env.services+'/queue.service').enqueueObservation(JSON.parse(process.env.visit))");
  fs.unlinkSync(photoPath);
  const replay = () => worker(`
    require(process.env.services+'/queue-worker.service')
      .processQueue({ apiUrl: process.env.apiUrl })
      .then(result => console.log(JSON.stringify(result)));
  `);
  const retry = await replay();
  assert.match(retry.stdout, /"uploaded":1/);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'data/queue')), []);
  const read = async route => (await fetch(apiUrl + route)).json();
  const events = await read('/events');
  assert.equal(events.length, 1);
  assert.equal(events[0].captured_at, visit.capturedAt);
  assert.equal(events[0].id, first.id);
  assert.equal((await read('/feed')).length, 1);
  const files = () => fs.readdirSync(path.join(dir, 'uploads/photos'));
  assert.equal(files().length, 1);
  fs.writeFileSync(photoPath, fs.readFileSync(path.join(dir, 'uploads/photos', files()[0])));
  const pair = await Promise.all([send({traceId:'next'}), send({traceId:'next'})]);
  assert.equal(pair[0].id, pair[1].id);
  assert.notEqual((await send({stationId:'other'})).id, first.id);
  assert.notEqual((await send({traceId:null})).id, (await send({traceId:null})).id);
  assert.equal(files().length, 5);

  // Advance only the API clock, keeping queue timestamps on real time.
  t.mock.timers.tick(61000);
  const post = () => fetch(apiUrl + '/events', {
    method: 'POST', headers: { 'X-Device-Key': 'local-fixture' },
    body: new FormData()
  });
  for (let i = 0; i < 30; i++) {
    const response = await post();
    assert.equal(response.status, 400);
    await response.text();
  }
  const limited = await post();
  assert.equal(limited.status, 429);
  await limited.text();
  await worker(`require(process.env.services+'/queue.service')
    .enqueueObservation({...JSON.parse(process.env.visit), traceId:'offline'})`);
  assert.match((await replay()).stdout, /"failed":1/);
  assert.equal(fs.readdirSync(path.join(dir, 'data/queue')).length, 1);
  t.mock.timers.tick(61000);
  // Advance the new worker beyond its retry deadline without sleeping.
  const recovered = await worker(`
    const now = Date.now();
    Date.now = () => now + 120000;
    require(process.env.services+'/queue-worker.service')
      .processQueue({apiUrl:process.env.apiUrl})
      .then(result => console.log(JSON.stringify(result)));
  `);
  assert.match(recovered.stdout, /"uploaded":1/);
  const offline = (await read('/events')).find(e => e.observation_id === 'offline');
  assert.equal(offline.captured_at, visit.capturedAt);
  assert.equal(files().length, 6);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'data/queue')), []);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'data/upload-staging')), []);

  // Copy a quiescent snapshot into an empty second instance.
  const restored = path.join(dir, 'restore');
  for (const name of ['src', 'uploads', 'data/events.json']) {
    fs.cpSync(path.join(dir, name), path.join(restored, name), { recursive: true });
  }
  const second = require(path.join(restored, 'src/server')).listen(0, '127.0.0.1');
  t.after(() => second.close());
  await once(second, 'listening');
  const base = 'http://127.0.0.1:' + second.address().port;
  const restoredFeed = await (await fetch(base + '/feed')).json();
  assert.deepEqual(restoredFeed, await read('/feed'));
  const media = await fetch(base + restoredFeed.find(e => e.id === first.id).photo);
  assert.equal(media.status, 200);
  assert.deepEqual(Buffer.from(await media.arrayBuffer()), fs.readFileSync(photoPath));
  assert.equal((await send({ apiUrl: base })).id, first.id);
});
