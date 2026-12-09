import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { seedGame } from './browser-fixture.mjs';
await mkdir('artifacts', { recursive: true });
let browser;
try {
  browser = await chromium.launch({ channel: 'msedge', headless: true });
} catch {
  browser = await chromium.launch({ headless: true });
}
const reports = [],
  errors = [];
async function point(page, ore) {
  return page.evaluate((i) => {
    const v = window.__core.view,
      b = v.canvas.getBoundingClientRect(),
      p = i < 0 ? { x: v.width * 0.085, y: v.projection.back + 23 } : v.pointFor(i);
    return { x: b.x + (p.x / v.width) * b.width, y: b.y + (p.y / v.height) * b.height };
  }, ore);
}
try {
  for (const [name, width, height] of [
    ['desktop', 1440, 900],
    ['mobile', 390, 844],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: name === 'mobile',
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    await seedGame(page);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle' });
    const initial = await page.evaluate(() => {
      const s = window.__core.sim;
      for (let n = 0; n < 7200; n++) s.update(1 / 60);
      return {
        raw: s.hopper.count,
        onTable: s.refinery.count,
        dust: s.dust,
        auto: s.refinery.autoRate,
      };
    });
    assert.deepEqual(initial, { raw: 5, onTable: 0, dust: 0, auto: 0 });
    const camera = await page.evaluate(() => {
      const c = window.__core.renderer.camera;
      return { x: c.x, y: c.y, zoom: c.zoom };
    });
    await page.click('#enter-chamber');
    assert(await page.locator('#chamber').isVisible());
    assert(!(await page.locator('#world').isVisible()));
    assert(!(await page.locator('#app>header').isVisible()));
    const buttons = await page.evaluate(() =>
      [...document.querySelectorAll('button')]
        .filter(
          (b) =>
            b.getBoundingClientRect().width &&
            b.getBoundingClientRect().height &&
            getComputedStyle(b).visibility !== 'hidden',
        )
        .map((b) => b.id),
    );
    assert.deepEqual(buttons, ['close-chamber']);
    const p = await point(page, -1);
    if (name === 'mobile') await page.touchscreen.tap(p.x, p.y);
    else await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(700);
    const loaded = await page.evaluate(() => ({
      count: window.__core.sim.refinery.count,
      hp: window.__core.sim.refinery.hp[0],
      refined: window.__core.sim.refined,
      value: window.__core.sim.refinery.type[0] === 1 ? 1 : 2,
    }));
    assert.equal(loaded.count, 5);
    assert.equal(loaded.hp, loaded.value === 1 ? 2 : 3);
    assert.equal(loaded.refined, 0);
    await page.waitForTimeout(400);
    assert.equal(
      await page.evaluate(() => window.__core.sim.refinery.hp[0]),
      loaded.hp,
      'No automatic damage before upgrade',
    );
    await page.screenshot({ path: 'artifacts/pov-' + name + '-manual.png' });
    const ore = await point(page, 0);
    for (let i = 0; i < loaded.hp; i++) {
      if (name === 'mobile') await page.touchscreen.tap(ore.x, ore.y);
      else await page.mouse.click(ore.x, ore.y);
      if (i === 0) {
        await page.waitForTimeout(45);
        await page.screenshot({ path: 'artifacts/pov-' + name + '-impact.png' });
      }
      await page.waitForTimeout(250);
      if (i < loaded.hp - 1) assert.equal(await page.evaluate(() => window.__core.sim.refined), 0);
    }
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => window.__core.sim.refined), 1);
    assert.equal(await page.evaluate(() => window.__core.sim.dust), loaded.value);
    await page.evaluate(() => {
      if (!window.__core.save()) throw new Error('Save failed');
    });
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.evaluate(() => window.__core.sim.refined), 1);
    assert.equal(await page.evaluate(() => window.__core.sim.refinery.autoRate), 0);
    await page.click('#enter-chamber');
    assert(await page.locator('#chamber').isVisible());
    assert.equal(await page.locator('#station-dust').textContent(), String(loaded.value));
    await page.click('#close-chamber');
    assert(await page.locator('#world').isVisible());
    assert(!(await page.locator('#chamber').isVisible()));
    const after = await page.evaluate(() => {
      const c = window.__core.renderer.camera;
      return { x: c.x, y: c.y, zoom: c.zoom };
    });
    assert.deepEqual(after, camera);
    if (name === 'desktop') {
      await page.evaluate(() => {
        window.__core.sim.dust = 20;
      });
      await page.waitForTimeout(150);
      await page.click('[data-upgrade="5"]');
      const automation = await page.evaluate(() => {
        const { sim, audio } = window.__core;
        audio.enabled = false;
        const before = sim.refined;
        for (let i = 0; i < 1800; i++) sim.update(1 / 60);
        return {
          rate: sim.refinery.autoRate,
          before,
          after: sim.refined,
          level: sim.economy.levels[5],
        };
      });
      assert.equal(automation.level, 1);
      assert.equal(automation.rate, 0.65);
      assert(automation.after > automation.before);
      await page.click('#enter-chamber');
      await page.screenshot({ path: 'artifacts/pov-automation.png' });
    }
    reports.push({
      viewport: name,
      onlyButton: buttons[0],
      manualLoad: true,
      manualHammer: true,
      automaticCoreTray: true,
      saveRestored: true,
      mapReturn: true,
      overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    });
    assert(!reports.at(-1).overflow);
    await context.close();
  }
  assert.equal(errors.length, 0, JSON.stringify(errors));
  const result = { reports, errors };
  await writeFile('artifacts/pov-browser.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser.close();
}
