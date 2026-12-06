import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile, stat, writeFile, mkdir } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
const root = resolve('dist'),
  prefix = '/pixel-game/';
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (!url.pathname.startsWith(prefix)) {
      res.writeHead(404);
      res.end();
      return;
    }
    const part = decodeURIComponent(url.pathname.slice(prefix.length)) || 'index.html',
      path = resolve(root, part);
    if (path !== root && !path.startsWith(root + sep)) {
      res.writeHead(403);
      res.end();
      return;
    }
    const type =
      {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.svg': 'image/svg+xml',
      }[extname(path)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type });
    res.end(await readFile(path));
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
let browser;
const errors = [],
  assets = [];
try {
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
  } catch {
    browser = await chromium.launch({ headless: true });
  }
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.url().includes('/assets/')) assets.push({ url: r.url(), status: r.status() });
  });
  await page.goto('http://127.0.0.1:' + port + prefix, { waitUntil: 'networkidle' });
  assert(await page.evaluate(() => !('__core' in window)), 'No debug hook in release');
  assert(
    assets.length >= 2 && assets.every((a) => a.status === 200),
    'All nested-path assets load',
  );
  await page.click('#enter-chamber');
  assert(await page.locator('#chamber').isVisible());
  assert(!(await page.locator('#world').isVisible()));
  assert(!(await page.locator('#app>header').isVisible()));
  await page.click('#close-chamber');
  await page.waitForTimeout(1000);
  const fps = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let first = performance.now(),
          n = 0;
        const tick = (t) => {
          n++;
          if (t - first < 3000) requestAnimationFrame(tick);
          else resolve(n / ((t - first) / 1000));
        };
        requestAnimationFrame(tick);
      }),
  );
  assert(fps >= 60);
  assert.equal(errors.length, 0, JSON.stringify(errors));
  assert.equal(
    await page.evaluate(
      () => document.querySelector('canvas').getContext('2d').imageSmoothingEnabled,
    ),
    false,
  );
  await mkdir('artifacts', { recursive: true });
  await page.screenshot({ path: 'artifacts/production.png' });
  const htmlBytes = (await stat(resolve(root, 'index.html'))).size;
  const report = { nestedPath: prefix, assets, errors, fps, htmlBytes, debugHookInRelease: false };
  await writeFile('artifacts/production-browser.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  if (browser) await browser.close();
  await new Promise((r) => server.close(r));
}
