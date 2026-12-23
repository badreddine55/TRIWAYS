import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const port = process.env.TEST_PORT || '4317';
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['.next/standalone/server.js'], {
  env: { ...process.env, HOSTNAME: '127.0.0.1', PORT: port }, stdio: 'inherit',
});
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null) throw new Error('Production server exited');
    try { ready = (await fetch(base)).ok; } catch { /* Starting. */ }
    if (ready) break;
    await delay(500);
  }
  assert(ready, 'Production server starts');
  const assets = new Set();
  for (const route of ['/', '/services', '/qui-sommes-nous', '/contact']) {
    const response = await fetch(base + route);
    assert.equal(response.status, 200, route);
    const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    assert.match(html, /<html[^>]*lang="fr"/);
    assert.match(html, /<main>[\s\S]+<\/main>/);
    assert.match(html, /<title>[^<]+<\/title>/);
    assert.match(html, /<button[^>]*disabled=""[^>]*aria-label="English/);
    if (route === '/') {
      assert.equal((html.match(/<h1\b/g) || []).length, 1, 'Stable single home H1');
      for (const id of ['01', '02', '03']) assert(html.includes(`/services#service-${id}`));
      assert.match(html, /<video[^>]*preload="metadata"/);
      assert.match(html, /<video[^>]*poster="[^"]+"/);
    }
    if (route === '/services') {
      for (const id of ['01', '02', '03']) {
        assert(html.includes(`id="service-${id}"`));
        assert(html.includes(`id="panel-${id}"`));
      }
      assert.match(html, /id="service-01"[^>]*aria-expanded="true"/);
      assert.match(html, /id="service-02"[^>]*aria-expanded="false"/);
      // Check real panel text in HTML, excluding React's serialized scripts.
      for (const text of ['Gestion Douanière', 'Consultation', 'Transport']) assert(html.includes(text));
    }
    for (const match of html.matchAll(/(?:src|href)="(\/(?:_next\/|media\/)[^"]+)"/g)) {
      assets.add(match[1].replaceAll('&amp;', '&'));
    }
    console.log(`PASS ${route}: French server-rendered content`);
  }
  for (const path of ['/migration-missing-page', '/services/migration-missing-page']) {
    const response = await fetch(base + path);
    assert.equal(response.status, 404, path);
    assert.match(await response.text(), /name="robots" content="noindex"/);
  }
  for (const asset of assets) {
    const response = await fetch(base + asset);
    assert.equal(response.status, 200, asset);
    await response.arrayBuffer();
  }
  for (const extension of ['mp4', 'webm']) {
    const response = await fetch(`${base}/media/company-video.${extension}`, { headers: { Range: 'bytes=0-1023' } });
    assert.equal(response.status, 206, `Video ${extension} seeking`);
    assert.equal((await response.arrayBuffer()).byteLength, 1024);
  }
  console.log(`PASS real 404s, ${assets.size} assets, both video formats and range requests`);
} finally {
  server.kill('SIGTERM');
}
