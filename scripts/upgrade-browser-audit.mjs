import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { seedGame } from './browser-fixture.mjs';

const out = 'artifacts/upgrade-audit-2026-12-09';
await mkdir(out, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ channel: 'msedge', headless: true });
} catch {
  browser = await chromium.launch({ headless: true });
}
const errors = [],
  purchases = [];
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await seedGame(page);
  await page.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    const { sim, audio } = window.__core;
    audio.enabled = false;
    window.__auditStep = sim.update.bind(sim);
    sim.update = () => {};
  });
  async function step(seconds) {
    await page.evaluate((seconds) => {
      for (let f = 0; f < seconds * 60; f++) window.__auditStep(1 / 60);
    }, seconds);
  }
  async function point(i) {
    return page.evaluate((i) => {
      const v = window.__core.view,
        b = v.canvas.getBoundingClientRect(),
        p = v.pointFor(i);
      return { x: b.x + (p.x / v.width) * b.width, y: b.y + (p.y / v.height) * b.height };
    }, i);
  }
  await step(25);
  await page.screenshot({ path: `${out}/01-map.png` });
  await page.click('#enter-chamber');
  // Actual keyboard load and pointer strikes, with only elapsed time accelerated.
  for (let batch = 0; batch < 10; batch++) {
    await page.keyboard.press('e');
    await step(0.6);
    for (let hit = 0; hit < 3; hit++) {
      const active = await page.evaluate(() => Array.from(window.__core.sim.refinery.active));
      for (let i = 0; i < 6; i++)
        if (active[i] === 1) {
          const p = await point(i);
          await page.mouse.click(p.x, p.y);
        }
      await step(0.25);
    }
    await step(0.4);
    if (batch === 0) await page.screenshot({ path: `${out}/02-refinery.png` });
    await step(5);
  }
  const earned = await page.evaluate(() => ({
    dust: window.__core.sim.dust,
    refined: window.__core.sim.refined,
    time: window.__core.sim.time,
  }));
  assert(earned.dust >= 20 && earned.refined > 0);
  await page.click('#close-chamber');
  for (const id of [5, 2]) {
    const before = await page.evaluate(() => window.__core.sim.economy.levels.slice());
    const button = page.locator(`[data-upgrade="${id}"]`);
    if (await button.isEnabled()) {
      await button.click();
      const level = await page.evaluate((id) => window.__core.sim.economy.levels[id], id);
      assert.equal(level, before[id] + 1);
      purchases.push(id);
    }
  }
  await step(120);
  const idle = await page.evaluate(() => {
    const s = window.__core.sim;
    return {
      dust: s.dust,
      refined: s.refined,
      autoRate: s.refinery.autoRate,
      hopper: s.hopper.count,
      capacity: s.hopper.capacity,
      states: s.harvesters.map((h) => h.state),
      levels: [...s.economy.levels],
    };
  });
  assert(idle.autoRate > 0 && idle.refined > earned.refined);
  await page.screenshot({ path: `${out}/03-auto-bottleneck.png` });
  // Hold and drag across each projected row using real pointer events.
  await page.click('#enter-chamber');
  await page.keyboard.press('e');
  await step(0.6);
  const beforeSwipe = await page.evaluate(() => window.__core.sim.refined);
  for (let pass = 0; pass < 3; pass++) {
    for (const [a, b] of [
      [0, 2],
      [3, 5],
    ]) {
      const p = await point(a),
        q = await point(b);
      await page.mouse.move(p.x, p.y);
      await page.mouse.down();
      await page.mouse.move(q.x, q.y, { steps: 15 });
      await page.mouse.up();
    }
    await step(0.25);
  }
  await step(0.4);
  const afterSwipe = await page.evaluate(() => window.__core.sim.refined);
  assert(afterSwipe > beforeSwipe);
  await page.screenshot({ path: `${out}/04-manual-swipe.png` });
  assert.deepEqual(errors, []);
  const report = {
    seed: 68142,
    viewport: '1440x900',
    method:
      'Fresh isolated save; real clicks, E key, pointer strikes and drags; 60 Hz simulation time accelerated between inputs; no dust grants or free upgrades.',
    earned,
    purchases,
    idle,
    beforeSwipe,
    afterSwipe,
    errors,
  };
  await writeFile(`${out}/browser.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await context.close();
} finally {
  await browser.close();
}
