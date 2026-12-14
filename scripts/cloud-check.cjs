// Run inside the API container as node. No external dependencies or writes.
const fs = require('node:fs');
const crypto = require('node:crypto');
const { setTimeout: sleep } = require('node:timers/promises');
const limit = 8 * 1024 * 1024;

async function measure(route) {
  const samples = [];
  let last, bytes;
  for (let i = 0; i < 10; i++) {
    const start = performance.now();
    const response = await fetch('http://127.0.0.1:4000/' + route, {
      redirect: 'error', signal: AbortSignal.timeout(5000)
    });
    if (response.status !== 200) throw Error(route + ' HTTP ' + response.status);
    const parts = [];
    bytes = 0;
    for await (const chunk of response.body) {
      bytes += chunk.length;
      if (bytes > limit) throw Error('response exceeds limit');
      parts.push(chunk);
    }
    samples.push(performance.now() - start);
    last = JSON.parse(Buffer.concat(parts).toString());
    if (route === 'feed' ? !Array.isArray(last) : last?.status !== 'ok') {
      throw Error('unexpected response');
    }
    await sleep(1000);
  }
  samples.sort((a,b) => a-b);
  console.log({route, requests: samples.length, lastBytes: bytes,
    medianMs: +((samples[4] + samples[5])/2).toFixed(2),
    maxMs: +samples[9].toFixed(2)});
  return last;
}

async function main() {
  const digest = crypto.createHash('sha256').update(fs.readFileSync('src/server.js')).digest('hex');
  console.log({node:process.version, serverSha256:digest});
  const db = 'data/events.json';
  const size = fs.existsSync(db) ? fs.statSync(db).size : 0;
  console.log({eventFileBytes:size});
  await measure('health');
  if (size > limit) throw Error('archive exceeds limit');
  const feed = await measure('feed');
  const ids = new Set();
  let missing = 0, invalid = 0, checked = 0;
  for (const row of feed) {
    if (!row?.id) invalid++;
    else ids.add(row.id);
    for (const url of [row?.photo, row?.audio]) {
      if (!url || checked >= 500) continue;
      checked++;
      if (typeof url !== 'string' ||
          !/^\/uploads\/(photos|audio)\/[^/]+\.(jpe?g|wav)$/i.test(url)) {
        invalid++;
        continue;
      }
      const stat = fs.lstatSync('.' + url, {throwIfNoEntry:false});
      if (!stat?.isFile() || !stat.size) missing++;
    }
  }
  console.log({rows:feed.length, distinctServerIds:ids.size, mediaChecked:checked,
    missingOrEmpty:missing, invalidFields:invalid});
  if (missing || invalid || ids.size !== feed.length) process.exitCode = 1;
}
main().catch(error => {
  console.error('Check stopped:', error.name, error.code ||
    (/^(health HTTP|feed HTTP|archive exceeds|response exceeds|unexpected response)/.test(error.message)
      ? error.message : 'check local API and file access'));
  process.exitCode = 1;
});
