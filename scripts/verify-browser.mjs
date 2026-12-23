import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const port = process.env.BROWSER_TEST_PORT || '4318';
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['.next/standalone/server.js'], {
  env: { ...process.env, HOSTNAME: '127.0.0.1', PORT: port }, stdio: 'inherit',
});
const paths = ['/', '/services', '/qui-sommes-nous', '/contact'];
const serviceIds = ['01', '02', '03'];
let browser;

async function assertService(page, id, hash) {
  await page.waitForFunction(({ id, hash }) => {
    if (location.pathname !== '/services' || location.hash !== hash) return false;
    const buttons = [...document.querySelectorAll('button[id^="service-"]')];
    const selected = buttons.find((button) => button.id === `service-${id}`);
    if (!selected || selected.disabled || selected.getAttribute('aria-expanded') !== 'true') return false;
    if (buttons.some((button) => button !== selected && button.getAttribute('aria-expanded') !== 'false')) return false;
    return hash ? Math.abs(selected.getBoundingClientRect().top - 112) < 4 : scrollY < 4;
  }, { id, hash }, { timeout: 10000 });
  // Also verify the final scroll coordinate after any transition or scroll restoration.
  await delay(500);
  const target = await page.locator(`#service-${id}`).evaluate((button) => ({
    top: button.getBoundingClientRect().top, scrollY, expanded: button.getAttribute('aria-expanded'),
  }));
  assert.equal(target.expanded, 'true', `Service ${id} remains selected`);
  assert(hash ? Math.abs(target.top - 112) < 4 : target.scrollY < 4,
    `Service ${id} ${hash ? 'header' : 'page'} remains aligned: ${JSON.stringify(target)}`);
}

async function assertImages(page) {
  await page.locator('img').evaluateAll((images) => images.forEach((image) => { image.loading = 'eager'; }));
  await page.waitForFunction(() => [...document.images].every((image) => image.complete && image.naturalWidth > 0), null, { timeout: 20000 });
}

async function openPageLink(page, path, mobile) {
  if (mobile) {
    await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
    await page.locator(`#mobile-navigation a[href="${path}"]`).first().click();
    await page.locator('#mobile-navigation').waitFor({ state: 'detached' });
  } else {
    await page.locator(`nav a[href="${path}"]`).first().click();
  }
}

try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null) throw new Error('Production server exited');
    try { ready = (await fetch(base)).ok; } catch { /* Starting. */ }
    if (ready) break;
    await delay(500);
  }
  assert(ready, 'Production server starts');
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined });

  for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const mobile = viewport.width < 1024;
    const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));

    for (const path of paths) {
      const response = await page.goto(base + path);
      assert.equal(response.status(), 200, path);
      await assertImages(page);
      assert.equal(await page.locator('main').count(), 1, `${path} main landmark`);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${path} fits ${viewport.width}px`);
    }

    for (const id of serviceIds) {
      const hash = `#service-${id}`;
      await page.goto(base);
      await page.locator(`a[href="/services${hash}"]`).click();
      await assertService(page, id, hash);
      if (id === '02') {
        await page.goBack();
        await page.waitForURL(base + '/');
        await page.goForward();
        await assertService(page, id, hash);
      }
      await page.reload();
      await assertService(page, id, hash);
      await openPageLink(page, '/services', mobile);
      await assertService(page, '01', '');
      await page.goBack();
      await assertService(page, id, hash);
      await page.goForward();
      await assertService(page, '01', '');
    }

    // Clicking accordion controls preserves the animation and single selection.
    await page.locator('#service-02').click();
    await page.waitForFunction(() => {
      const panel = document.getElementById('panel-02');
      return !panel.inert && panel.getBoundingClientRect().height > 200;
    });
    assert.equal(await page.locator('#service-01').getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('#panel-01').getAttribute('aria-hidden'), 'true');
    await page.locator('#service-02').click();
    await page.waitForFunction(() => document.getElementById('panel-02').getBoundingClientRect().height < 1);
    await page.locator('#service-01').click();
    await page.locator('#maritime').click();
    await assertService(page, '01', '#service-01');

    await page.goto(base);
    if (!mobile) {
      await page.waitForFunction(() => document.querySelector('[aria-label="Diapositive 2"]').getAttribute('aria-pressed') === 'true', null, { timeout: 10000 });
      await page.getByRole('button', { name: 'Diapositive précédente' }).click();
    }
    await page.getByRole('button', { name: 'Diapositive suivante' }).click();
    await page.waitForFunction(() => document.querySelector('[aria-label="Diapositive 2"]').getAttribute('aria-pressed') === 'true');
    await page.getByRole('button', { name: 'Diapositive précédente' }).click();
    await page.waitForFunction(() => document.querySelector('[aria-label="Diapositive 1"]').getAttribute('aria-pressed') === 'true');
    assert.equal(await page.locator('h1').count(), 1);

    const video = page.locator('video');
    await video.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForFunction(() => document.querySelector('video').readyState >= 1);
    await page.waitForFunction(() => {
      const video = document.querySelector('video');
      const slider = document.querySelector('input[aria-label="Position de lecture"]');
      return Number.isFinite(video.duration) && video.duration > 0 && Math.abs(Number(slider?.max) - video.duration) < 0.01;
    }, null, { timeout: 10000 });
    const volume = page.getByRole('button', { name: 'Activer le son' });
    const volumeBox = await volume.boundingBox();
    assert(volumeBox && volumeBox.x + volumeBox.width <= viewport.width + 1, 'Video controls fit the viewport');
    await page.getByRole('button', { name: 'Lire la vidéo' }).click();
    await page.waitForFunction(() => !document.querySelector('video').paused);
    if (mobile) await delay(3200);
    await page.getByRole('button', { name: 'Mettre en pause' }).click();
    await page.waitForFunction(() => document.querySelector('video').paused);
    const paused = await video.evaluate((element) => ({ time: element.currentTime, duration: element.duration }));
    const forwardTime = Math.min(paused.duration, paused.time + 10);
    await page.getByRole('button', { name: 'Avancer de 10 secondes' }).click();
    await page.waitForFunction((target) => Math.abs(document.querySelector('video').currentTime - target) < 0.2, forwardTime);
    await page.getByRole('button', { name: 'Reculer de 10 secondes' }).click();
    await page.waitForFunction((target) => Math.abs(document.querySelector('video').currentTime - target) < 0.2, Math.max(0, forwardTime - 10));
    await volume.click();
    await page.waitForFunction(() => !document.querySelector('video').muted);
    await page.getByRole('button', { name: 'Couper le son' }).click();
    await page.getByRole('button', { name: 'Relancer la vidéo' }).click();
    await page.waitForFunction(() => !document.querySelector('video').paused);
    await page.getByRole('button', { name: 'Arrêter la vidéo' }).click();
    await page.waitForFunction(() => { const v = document.querySelector('video'); return v.paused && v.currentTime === 0; });

    await page.locator('a[href="/qui-sommes-nous"]').filter({ hasText: 'Découvrir notre histoire' }).click();
    await page.waitForFunction(() => location.pathname === '/qui-sommes-nous' && scrollY < 4);
    await delay(500);
    assert(await page.evaluate(() => scrollY < 4), 'Home mid-page link resets scroll on the about page');
    if (mobile) {
      await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
      assert.equal(await page.locator('#mobile-navigation').isVisible(), true);
      await page.getByRole('button', { name: 'Fermer le menu' }).click();
      await page.locator('#mobile-navigation').waitFor({ state: 'detached' });
    }

    await openPageLink(page, '/contact', mobile);
    await page.waitForURL(base + '/contact');
    await page.getByRole('combobox').click();
    await page.getByRole('option', { name: 'Transport', exact: true }).click();
    await page.locator('label[for="maritime"]').click();
    assert.equal(await page.locator('#maritime').getAttribute('aria-checked'), 'true');
    await page.getByRole('combobox').click();
    await page.getByRole('option', { name: 'Demande générale' }).click();
    await page.locator('#maritime').waitFor({ state: 'detached' });
    assert.deepEqual(errors, [], `${viewport.width}px browser errors`);
    console.log(`PASS ${viewport.width}px: four pages, images, hash/history navigation, accordion, slideshow, video and contact interaction`);
    await context.close();
  }

  const noScript = await browser.newContext({ javaScriptEnabled: false });
  const page = await noScript.newPage();
  await page.goto(base + '/services');
  for (const id of serviceIds) {
    const panel = await page.locator(`#panel-${id}`).evaluate((element) => ({
      height: element.getBoundingClientRect().height,
      hidden: element.getAttribute('aria-hidden'), inert: element.inert,
    }));
    assert(panel.height > 0 && panel.hidden !== 'true' && !panel.inert, `No-JavaScript service ${id} is readable and accessible`);
    assert.equal(await page.locator(`#service-${id}`).getAttribute('aria-expanded'), 'true');
  }
  await noScript.close();
  console.log('PASS services accessibility without JavaScript');
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
