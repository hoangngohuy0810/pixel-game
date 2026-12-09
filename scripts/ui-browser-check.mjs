import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { seedGame } from './browser-fixture.mjs';

await mkdir('artifacts', { recursive: true });
let browser;
try {
  browser = await chromium.launch({ channel: 'msedge', headless: true });
} catch {
  browser = await chromium.launch({ headless: true });
}
const errors = [];
const report = [];

async function checkReadable(page) {
  const issues = await page.evaluate(() => {
    const visible = (el) => el.getBoundingClientRect().width && el.getBoundingClientRect().height;
    const selectors = [
      '.currency small',
      '.progress-area label',
      '.upgrade-copy b',
      '.upgrade-copy > small',
      '.machine-state',
      '#bench-help',
      '.station-counter small',
    ];
    return selectors.flatMap((selector) =>
      [...document.querySelectorAll(selector)]
        .filter(visible)
        .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 12)
        .map((el) => selector + ': ' + getComputedStyle(el).fontSize),
    );
  });
  assert.deepEqual(issues, [], 'Readable text sizes');
}

try {
  for (const [name, width, height] of [
    ['desktop', 1440, 900],
    ['laptop', 1280, 720],
    ['tablet', 768, 1024],
    ['mobile', 390, 844],
    ['small-mobile', 320, 740],
    ['landscape', 844, 390],
  ]) {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    await seedGame(page);
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle' });
    await checkReadable(page);
    assert.equal(await page.locator('[data-upgrade="6"]').count(), 0);
    assert.match(
      await page.locator('[data-upgrade="1"] .upgrade-copy>small').textContent(),
      /Bụi 1 s → 0,77 s/,
    );
    assert.match(await page.locator('#price-0').textContent(), /^24/);
    assert.match(await page.locator('#price-4').textContent(), /^15/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await page.screenshot({ path: `artifacts/ui-${name}.png` });
    const fleetWasOpen = await page.locator('#fleet-panel').isVisible();
    await page.locator('#fleet').focus();
    await page.keyboard.press('Space');
    assert.equal(await page.locator('#fleet-panel').isVisible(), !fleetWasOpen);
    assert(!(await page.locator('#chamber').isVisible()), 'Space activates the focused button');
    if (!(await page.locator('#fleet-panel').isVisible())) await page.click('#fleet');
    await page.evaluate(() => {
      const sim = window.__core.sim;
      sim.update = () => {};
      sim.economy.levels[3] = 3;
      sim.economy.levels[2] = 2;
      sim.milestones[0] = 1;
      sim.economy.apply(sim);
      sim.overload = 10;
      const states = ['WAITING', 'MINING', 'RETURNING', 'PICKUP', 'MOVING_TO_TILE'];
      sim.harvesters.forEach((h, i) => {
        h.state = states[i];
        h.x = i * 32;
        h.load = i === 2 ? 3 : 1;
        h.count = 1;
        h.heavy = i === 2;
        h.returned = 12 + i;
      });
      while (sim.hopper.push(1)) {}
    });
    await page.waitForTimeout(200);
    assert.equal(await page.locator('.machine-card').count(), 5);
    assert.match(await page.locator('#fleet-advice').textContent(), /1 máy đang chờ/);
    assert.equal(await page.locator('#fleet-power').textContent(), '0,67 s/ô');
    assert.equal(await page.locator('#fleet-speed').textContent(), '8 ô/s');
    assert.equal(await page.locator('#fleet-capacity').textContent(), '4 chỗ');
    assert.equal(await page.locator('[data-machine="2"] progress').getAttribute('value'), '3');
    assert.equal(await page.locator('[data-machine="2"] progress').getAttribute('max'), '4');
    assert(await page.locator('[data-machine="2"] .machine-heavy').isVisible());
    assert.match(
      await page.locator('[data-machine="1"] .machine-delivery').textContent(),
      /13 khoáng/,
    );
    await checkReadable(page);
    await page.screenshot({ path: `artifacts/ui-${name}-fleet.png` });
    await page.locator('[data-locate="4"]').click();
    assert.equal(await page.evaluate(() => window.__core.renderer.camera.x), 128);
    if (!(await page.locator('#fleet-panel').isVisible())) await page.click('#fleet');
    await page.click('#fleet-refine');
    assert(await page.locator('#chamber').isVisible());
    assert(!(await page.locator('#fleet-panel').isVisible()));
    assert(!(await page.locator('#fleet').isVisible()));
    await checkReadable(page);
    await page.screenshot({ path: `artifacts/ui-${name}-station.png` });
    await page.click('#close-chamber');
    if (!(await page.locator('#upgrades').isVisible())) await page.click('#toggle-upgrades');
    if (width <= 1100) assert(!(await page.locator('#fleet-panel').isVisible()));
    await page.evaluate(() => {
      window.__core.sim.dust = 1000;
    });
    await page.waitForTimeout(200);
    await page.click('[data-upgrade="0"]');
    assert.equal(await page.evaluate(() => window.__core.sim.economy.levels[0]), 1);
    await page.screenshot({ path: `artifacts/ui-${name}-upgrades.png` });
    if (width <= 1100) {
      await page.click('#fleet');
      assert(!(await page.locator('#upgrades').isVisible()));
      await page.waitForTimeout(150);
      assert.equal(await page.locator('#fleet-speed').textContent(), '9 ô/s');
    }
    report.push({
      viewport: name,
      width,
      height,
      machines: 5,
      text: 'readable',
      fleetAndStation: 'passed',
    });
    await context.close();
  }
  assert.deepEqual(errors, []);
  await writeFile('artifacts/ui-browser.json', JSON.stringify({ report, errors }, null, 2));
  console.log(JSON.stringify({ report, errors }, null, 2));
} finally {
  await browser.close();
}
