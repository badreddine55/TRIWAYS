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
    assert.equal((html.match(/<main\b/g) || []).length, 1, `${route}: single main landmark`);
    assert.match(html, /<title>[^<]+<\/title>/);
    assert.match(html, /<button[^>]*disabled=""[^>]*aria-label="English/);
    if (route === '/') {
      assert.equal((html.match(/<h1\b/g) || []).length, 1, 'Stable single home H1');
      for (const id of ['01', '02', '03']) assert(html.includes(`/services#service-${id}`));
      assert.match(html, /<video[^>]*preload="metadata"/);
      assert.match(html, /<video[^>]*poster="[^"]+"/);
    }
    if (route === '/services') {
      const descriptions = {
        '01': [
          'Profitez de notre réseau mondial de partenaires pour des solutions de transport sur mesure, offrant des délais compétitifs et une fiabilité inégalée.',
          "Nous proposons des solutions de transport maritime fiables et compétitives vers toutes les destinations internationales. Grâce à notre réseau de partenaires et de compagnies maritimes, nous assurons l'acheminement sécurisé de vos marchandises, quel que soit leur volume.",
          'Nous proposons des solutions de transport aérien rapides et efficaces vers toutes les destinations internationales, avec des offres compétitives adaptées à vos besoins.',
          'Nous proposons des solutions de transport routier fiables et flexibles, adaptées à vos besoins au niveau national et international.',
        ],
        '02': ["Nous assurons une gestion complète et rigoureuse de vos formalités douanières, en garantissant un suivi précis et conforme à la réglementation en vigueur. Grâce à l'expertise de nos partenaires spécialisés dans le domaine du transit, nous facilitons toutes vos opérations d'import et d'export, en réduisant les délais et en optimisant les coûts."],
        '03': ["Nous accompagnons les entreprises à travers des services de consultation et de formation stratégique dans les domaines du transport et de la logistique internationale. Grâce à notre expertise et à celle de nos partenaires, nous aidons nos clients à optimiser leurs opérations, renforcer leurs compétences et assurer la conformité de leurs activités."],
      };
      for (const [id, expected] of Object.entries(descriptions)) {
        assert.match(html, new RegExp(`id="service-${id}"[^>]*aria-expanded="true"[^>]*disabled=""`));
        const openingTag = html.match(new RegExp(`<div[^>]*id="panel-${id}"[^>]*>`))?.[0];
        assert(openingTag, `Panel ${id} exists in server HTML`);
        assert.doesNotMatch(openingTag, /\b(?:aria-hidden="true"|inert="")/, `Panel ${id} is accessible without JavaScript`);
        const panelStart = html.indexOf(openingTag);
        const nextHeader = html.indexOf(`id="service-0${Number(id) + 1}"`, panelStart);
        const panelText = html.slice(panelStart, nextHeader === -1 ? undefined : nextHeader).replaceAll('&#x27;', "'");
        for (const description of expected) {
          assert(panelText.includes(description), `Complete service ${id} description is in server HTML`);
        }
      }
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
