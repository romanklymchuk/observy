// Node 22+ on Linux. Only a disposable local API can be addressed.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const api = path.resolve(__dirname, '../observy-api');
const key = process.env.OBSERVY_DEVICE_KEY = randomUUID();
const bytes = Buffer.alloc(500000);
bytes.set([255, 216, 255]);
bytes.set([255, 217], bytes.length - 2);
const photo = new Blob([bytes], { type: 'image/jpeg' });

async function run(size) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'observy-perf-'));
  let server;
  try {
    fs.cpSync(path.join(api, 'src'), path.join(dir, 'src'), { recursive: true });
    fs.symlinkSync(path.join(api, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
    server = require(path.join(dir, 'src/server')).listen(0, '127.0.0.1');
    await once(server, 'listening');
    const url = 'http://127.0.0.1:' + server.address().port;
    const upload = async () => {
      const body = new FormData();
      body.append('observation_id', randomUUID());
      body.append('photo', photo, 'image.jpeg');
      const res = await fetch(url + '/events', {method:'POST', body,
        headers:{'X-Device-Key':key}, signal:AbortSignal.timeout(15000)});
      assert.equal(res.status, 201);
      return res.json();
    };
    const template = await upload();
    const seed = Array.from({length:size}, () => ({
      ...template, id:randomUUID(), observation_id:randomUUID()
    }));
    fs.writeFileSync(path.join(dir, 'data/events.json'), JSON.stringify(seed));
    const times = [];
    const ids = new Set();
    const start = performance.now();
    await Promise.all(Array.from({length:4}, async () => {
      for (let i = 0; i < 6; i++) {
        const before = performance.now();
        ids.add((await upload()).id);
        times.push(performance.now() - before);
      }
    }));
    const elapsed = performance.now() - start;
    const before = performance.now();
    const feed = await (await fetch(url + '/feed')).text();
    const readMs = performance.now() - before;
    const rows = JSON.parse(feed);
    assert.equal(rows.length, size + 24);
    assert.equal(ids.size, 24);
    assert.equal(rows.filter(row => ids.has(row.id)).length, 24);
    console.log(JSON.stringify({size, uploads:24, burstPerSec:+(24000/elapsed).toFixed(1),
      p95ms:+times.sort((a,b) => a-b)[22].toFixed(1),
      feedMs:+readMs.toFixed(1), feedBytes:Buffer.byteLength(feed)}));
  } finally {
    server?.close();
    fs.rmSync(dir, { recursive:true, force:true });
  }
}

(async () => {
  for (const size of [0, 1000, 10000]) await run(size);
})();
