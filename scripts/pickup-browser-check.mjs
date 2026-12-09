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
const errors = [],
  reports = [];
try {
  for (const [name, width, height] of [
    ['desktop', 1440, 900],
    ['mobile', 390, 844],
  ]) {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    await seedGame(page);
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      window.__core.sim.update = () => {};
    });
    for (const type of [3, 4, 5]) {
      const held = await page.evaluate(async (type) => {
        const { sim, renderer } = window.__core,
          h = sim.harvesters[0];
        const { PlanetGrid, cellAt } = await import('/src/world/PlanetGrid.ts');
        sim.grid = new PlanetGrid('asteroid');
        renderer.buffer.ctx.clearRect(
          0,
          0,
          renderer.buffer.canvas.width,
          renderer.buffer.canvas.height,
        );
        const target = cellAt(20, 4);
        sim.grid.set(target, type);
        renderer.fitMap(sim.grid);
        h.count = 0;
        h.load = 0;
        h.heavy = false;
        const stand = sim.navigation.miningPoint(sim.grid, target);
        h.x = stand.x;
        h.y = stand.y;
        h.capacity = 20;
        renderer.camera.x = ((target % 64) - 32) * 8 + 4;
        renderer.camera.y = (Math.floor(target / 64) - 32) * 8 + 4;
        renderer.camera.zoom = renderer.camera.targetZoom = 1;
        sim.hitTile(target, 255, h.id);
        const orb = h.orb,
          x = sim.orbs.x[orb],
          y = sim.orbs.y[orb],
          count = h.count;
        h.update(sim, 0.49);
        sim.updateOrbs(0.49);
        let fragments = 0;
        const fill = renderer.ctx.fillRect.bind(renderer.ctx);
        renderer.ctx.fillRect = (...args) => {
          if (args[2] === 2 && args[3] === 2) fragments++;
          fill(...args);
        };
        renderer.draw(sim);
        renderer.ctx.fillRect = fill;
        window.__pickup = { orb, x, y, machineX: h.x, machineY: h.y, count };
        return {
          fragments,
          stayed: sim.orbs.x[orb] === x && sim.orbs.y[orb] === y,
          owned: sim.orbs.owner[orb] === h.id,
        };
      }, type);
      assert.equal(held.fragments, 3);
      assert(held.stayed && held.owned);
      await page.screenshot({ path: `artifacts/pickup-${name}-${type}.png` });
      const flight = await page.evaluate(() => {
        const { sim } = window.__core,
          h = sim.harvesters[0],
          p = window.__pickup;
        h.update(sim, 0.02);
        sim.updateOrbs(0.02);
        const moved = sim.orbs.x[p.orb] !== p.x || sim.orbs.y[p.orb] !== p.y;
        for (let i = 0; i < 120 && sim.orbs.active[p.orb]; i++) {
          h.update(sim, 1 / 60);
          sim.updateOrbs(1 / 60);
        }
        return {
          moved,
          stationary: h.x === p.machineX && h.y === p.machineY,
          received: h.count - p.count,
          active: sim.orbs.active[p.orb],
        };
      });
      assert(flight.moved && flight.stationary);
      assert.equal(flight.received, 1);
      assert.equal(flight.active, 0);
      reports.push({
        viewport: name,
        type,
        threeFragments: true,
        delay: 0.5,
        stationaryPickup: true,
        oneResource: true,
      });
    }
    await context.close();
  }
  assert.deepEqual(errors, []);
  await writeFile('artifacts/pickup-browser.json', JSON.stringify({ reports, errors }, null, 2));
  console.log(JSON.stringify({ reports, errors }, null, 2));
} finally {
  await browser.close();
}
