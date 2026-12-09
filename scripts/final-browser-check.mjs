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
const errors = [],
  base = process.env.TEST_URL || 'http://127.0.0.1:5173';
async function newPage(viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await seedGame(page);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto(base, { waitUntil: 'networkidle' });
  return { context, page };
}
async function fps(page, seconds = 4) {
  return page.evaluate(
    (seconds) =>
      new Promise((resolve) => {
        let count = 0,
          last = performance.now(),
          start = last,
          worst = 0;
        const tick = (t) => {
          count++;
          if (t - start > 500) worst = Math.max(worst, t - last);
          last = t;
          if (t - start < seconds * 1000) requestAnimationFrame(tick);
          else resolve({ fps: count / ((t - start) / 1000), worstFrameMs: worst });
        };
        requestAnimationFrame(tick);
      }),
    seconds,
  );
}
const { page, context } = await newPage();
const station = await page.evaluate(() => {
  const { sim, renderer } = window.__core;
  return renderer.camera.worldToScreen(sim.grid.stationX, sim.grid.stationY);
});
await page.mouse.click(station.x, station.y);
assert(await page.locator('#chamber').isVisible(), 'Station click opens refinery');
await page.click('#close-chamber');
await page.evaluate(() => {
  const sim = window.__core.sim;
  sim.cores = sim.techCost(0) + sim.techCost(1);
});
await page.click('#open-tech');
assert(await page.locator('#tech-lab').isVisible());
await page.click('[data-tech="0"]');
await page.click('[data-tech="1"]');
const tech = await page.evaluate(() => ({
  magnet: window.__core.sim.magnet,
  relay: window.__core.sim.relay,
  cores: window.__core.sim.cores,
}));
assert.deepEqual(tech, { magnet: true, relay: true, cores: 0 });
await page.screenshot({ path: 'artifacts/tech-lab.png' });
await page.click('#close-tech');
const pickup = await page.evaluate(() => {
  const { sim, renderer } = window.__core;
  let tile = -1;
  for (let i = 0; i < 4096; i++)
    if (sim.grid.type[i] === 4) {
      const x = ((i % 64) - 32) * 8 + 4,
        y = (Math.floor(i / 64) - 32) * 8 + 4;
      if (Math.abs(x) < 150 && Math.abs(y) < 180) {
        tile = i;
        break;
      }
    }
  if (tile < 0) throw new Error('No Zero-G fixture');
  renderer.camera.x = ((tile % 64) - 32) * 8 + 4;
  renderer.camera.y = (Math.floor(tile / 64) - 32) * 8 + 4;
  renderer.camera.vx = renderer.camera.vy = 0;
  renderer.camera.zooming = false;
  sim.hitTile(tile, 255);
  const i = (sim.orbs.cursor + 4095) % 4096,
    c = renderer.camera;
  return { i, ...c.worldToScreen(sim.orbs.x[i], sim.orbs.y[i]) };
});
await page.mouse.move(pickup.x, pickup.y);
await page.waitForFunction(
  (i) => window.__core.sim.orbs.owner[i] === -2 || !window.__core.sim.orbs.active[i],
  pickup.i,
);
const captured = await page.evaluate(
  (i) => window.__core.sim.orbs.owner[i] === -2 || !window.__core.sim.orbs.active[i],
  pickup.i,
);
assert(captured, 'Real pointer magnetic pickup');
await page.evaluate(() => {
  const s = window.__core.sim;
  for (let i = 0; i < 6000; i++) s.update(1 / 60);
  if (!window.__core.save()) throw new Error('Cannot save');
});
const saved = await page.evaluate(() => ({
  time: window.__core.sim.time,
  progress: window.__core.sim.grid.progress,
  refined: window.__core.sim.refined,
}));
await page.reload({ waitUntil: 'networkidle' });
const loaded = await page.evaluate(() => ({
  time: window.__core.sim.time,
  progress: window.__core.sim.grid.progress,
  refined: window.__core.sim.refined,
  magnet: window.__core.sim.magnet,
  relay: window.__core.sim.relay,
}));
assert(loaded.time >= saved.time && loaded.time < saved.time + 2);
// The live game can advance between taking the sample and pagehide saving it.
assert(loaded.progress >= saved.progress && loaded.progress - saved.progress < 0.01);
assert(loaded.refined >= saved.refined);
assert(loaded.magnet && loaded.relay);
console.log('Phase 6 UI: station, Tech Lab purchases, pointer magnet, save/reload passed');
await context.close();

const complete = await newPage();
const cp = complete.page;
const cdp = await complete.context.newCDPSession(cp);
await cdp.send('HeapProfiler.collectGarbage');
const heapBefore = await cdp.send('Runtime.getHeapUsage');
const run = await cp.evaluate(async () => {
  const { sim, audio } = window.__core;
  audio.enabled = false;
  const refs = [
    sim.grid.type,
    sim.grid.hp,
    sim.grid.maxHp,
    sim.orbs.x,
    sim.debris.x,
    sim.waves.life,
    sim.refinery.debris.x,
  ];
  const { playthrough } = await import('/scripts/playthrough.ts');
  const { report } = playthrough(sim.seed, false, sim);
  const current = [
    sim.grid.type,
    sim.grid.hp,
    sim.grid.maxHp,
    sim.orbs.x,
    sim.debris.x,
    sim.waves.life,
    sim.refinery.debris.x,
  ];
  return { report, stableBuffers: refs.every((v, i) => v === current[i]) };
});
assert(run.stableBuffers);
assert.equal(run.report.pending, 0);
assert.equal(run.report.refined, run.report.total);
assert(run.report.clearedSeconds >= 600 && run.report.clearedSeconds <= 1200);
await cp.waitForSelector('#completion[open]');
assert.equal(await cp.locator('#result-fleet').textContent(), '5');
await cp.screenshot({ path: 'artifacts/completion.png' });
await cp.click('#continue-refining');
await cdp.send('HeapProfiler.collectGarbage');
const heapAfter = await cdp.send('Runtime.getHeapUsage');
const heapGrowth = heapAfter.usedSize - heapBefore.usedSize;
assert(heapGrowth < 12 * 1024 * 1024, 'Unexpected retained heap growth: ' + heapGrowth);
console.log(
  'Phase 6 browser: real full playthrough, completion summary, bounded buffers and heap passed',
);
await complete.context.close();

const stress = await newPage();
const sp = stress.page;
await sp.evaluate(() => {
  const { sim, audio } = window.__core;
  audio.enabled = false;
  let removed = 0;
  for (let i = 0; i < 4096 && removed < 1500; i++)
    if (sim.grid.type[i] === 1 || sim.grid.type[i] === 2) {
      sim.hitTile(i, 255);
      removed++;
    }
  for (let i = 0; i < 16; i++) sim.waves.emit(((i % 4) - 2) * 60, (Math.floor(i / 4) - 2) * 60);
  for (let i = 0; i < 2000; i++) sim.debris.emit((i % 256) - 128, (i % 197) - 98, 1);
  while (sim.orbs.count < 1500)
    sim.orbs.spawn((sim.orbs.count % 450) - 225, (sim.orbs.count % 240) - 200, 1);
});
const stressMetrics = await fps(sp);
assert(stressMetrics.fps >= 60, 'Stress FPS below 60: ' + JSON.stringify(stressMetrics));
await sp.screenshot({ path: 'artifacts/stress.png' });
await stress.context.close();

const desktop = await newPage();
const dp = desktop.page;
await dp.screenshot({ path: 'artifacts/gameplay.png' });
const desktopMetrics = await fps(dp);
await dp.click('#enter-chamber');
await dp.evaluate(() => {
  const { sim } = window.__core;
  sim.refinery.autoRate = 0;
  for (let i = 0; i < 6; i++) {
    sim.refinery.active[i] = 1;
    sim.refinery.type[i] = i === 3 ? 3 : i === 4 ? 4 : i === 5 ? 5 : 2;
    sim.refinery.hp[i] = 3;
    sim.refinery.x[i] = [110, 240, 370, 100, 240, 380][i];
    sim.refinery.y[i] = [285, 290, 282, 385, 393, 382][i];
    sim.refinery.drop[i] = 0;
  }
});
await dp.screenshot({ path: 'artifacts/refinery-final.png' });
await desktop.context.close();

const mobile = await newPage({ width: 390, height: 844 });
const mp = mobile.page;
assert.equal(await mp.evaluate(() => document.documentElement.scrollWidth), 390);
await mp.waitForTimeout(250);
const initialZoom = await mp.evaluate(() => window.__core.renderer.camera.zoom);
assert(initialZoom >= 0.8 && initialZoom <= 1);
await mp.click('#zoom-in');
await mp.waitForTimeout(700);
assert((await mp.evaluate(() => window.__core.renderer.camera.zoom)) > initialZoom);
await mp.click('#zoom-out');
await mp.waitForTimeout(700);
const panBefore = await mp.evaluate(() => window.__core.renderer.camera.x);
await mp.dispatchEvent('#world', 'pointerdown', {
  pointerType: 'touch',
  pointerId: 1,
  clientX: 180,
  clientY: 420,
  button: 0,
});
await mp.dispatchEvent('#world', 'pointermove', {
  pointerType: 'touch',
  pointerId: 1,
  clientX: 220,
  clientY: 430,
  button: 0,
});
await mp.dispatchEvent('#world', 'pointerup', {
  pointerType: 'touch',
  pointerId: 1,
  clientX: 220,
  clientY: 430,
  button: 0,
});
assert(Math.abs((await mp.evaluate(() => window.__core.renderer.camera.x)) - panBefore) > 1);
await mp.click('#recenter');
await mp.screenshot({ path: 'artifacts/mobile.png' });
await mp.click('#enter-chamber');
assert(await mp.locator('#chamber').isVisible());
const bounds = await mp.locator('#refinery').boundingBox();
assert(bounds && bounds.width > 100 && bounds.height > 100);
await mp.screenshot({ path: 'artifacts/mobile-refinery.png' });
await mp.click('#close-chamber');
await mp.click('#toggle-upgrades');
assert(await mp.locator('#upgrades').isVisible());
await mp.screenshot({ path: 'artifacts/mobile-upgrades.png' });
await mobile.context.close();
const report = {
  errors,
  tech,
  saveReload: { saved, loaded },
  fullRun: run.report,
  stableBuffers: run.stableBuffers,
  retainedHeapGrowthBytes: heapGrowth,
  desktop: desktopMetrics,
  stress1500Orbs: stressMetrics,
  mobile: '390×844: no horizontal overflow; chamber and drawer usable',
};
await writeFile('artifacts/final-browser.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
assert.equal(errors.length, 0, JSON.stringify(errors));
