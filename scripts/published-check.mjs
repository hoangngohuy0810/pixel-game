import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
const url = process.argv[2] || 'https://hoangngohuy0810.github.io/pixel-game/';
let browser;
try {
  browser = await chromium.launch({ headless: true, channel: 'msedge' });
} catch {
  browser = await chromium.launch({ headless: true });
}
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const errors = [],
    assets = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.url().includes('/assets/')) assets.push({ url: r.url(), status: r.status() });
  });
  const response = await page.goto(url, { waitUntil: 'networkidle' });
  assert.equal(response.status(), 200);
  assert.equal(await page.title(), 'Crust & Core — Dust Asteroid');
  assert(assets.length >= 2 && assets.every((r) => r.status === 200));
  assert(await page.evaluate(() => !('__core' in window)), 'Release build must omit dev hook');
  await page.click('#world', { position: { x: 800, y: 450 }, button: 'right' });
  await page.keyboard.press('Space');
  assert(await page.locator('#chamber').isVisible());
  assert(!(await page.locator('#world').isVisible()));
  assert(!(await page.locator('#app>header').isVisible()));
  const visibleButtons = await page.evaluate(() =>
    [...document.querySelectorAll('button')]
      .filter(
        (b) =>
          b.getBoundingClientRect().width &&
          b.getBoundingClientRect().height &&
          getComputedStyle(b).visibility !== 'hidden',
      )
      .map((b) => b.id),
  );
  assert.deepEqual(visibleButtons, ['close-chamber']);
  await page.click('#close-chamber');
  assert(!(await page.locator('#chamber').isVisible()));
  await page.click('#sound');
  assert.equal(await page.locator('#sound').textContent(), 'ÂM TẮT');
  await page.click('#open-tech');
  assert(await page.locator('#tech-lab').isVisible());
  assert.equal(await page.locator('[data-tech]').count(), 2);
  await page.click('#close-tech');
  await mkdir('artifacts', { recursive: true });
  await page.screenshot({ path: 'artifacts/published.png' });
  const report = {
    url,
    status: response.status(),
    assets,
    errors,
    checks: [
      'release has no dev hook',
      'beacon click',
      'Space/refinery',
      'sound toggle',
      'Tech Lab',
    ],
    checkedAt: new Date().toISOString(),
  };
  await writeFile('artifacts/published.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  assert.equal(errors.length, 0, JSON.stringify(errors));
} finally {
  await browser.close();
}
