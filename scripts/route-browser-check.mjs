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
const reports = [],
  errors = [];
try {
  for (const [name, width, height] of [
    ['desktop', 1440, 900],
    ['mobile', 390, 844],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: name === 'mobile',
    });
    const page = await context.newPage();
    await seedGame(page);
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle' });
    const flag = await page.evaluate(() => {
      const { sim, renderer } = window.__core;
      window.__routeStep = sim.update.bind(sim);
      sim.update = () => {};
      sim.economy.levels.set([4, 8, 5, 3, 5, 12, 0, 0]);
      sim.economy.apply(sim);
      for (const h of sim.harvesters) {
        h.state = 'IDLE';
        h.target = -1;
        h.x = sim.grid.stationX;
        h.y = sim.grid.stationY;
      }
      const c = renderer.camera;
      c.x = -50;
      c.y = -100;
      c.zoom = c.targetZoom = innerWidth < 500 ? 0.1 : 0.25;
      let tile = -1,
        score = Infinity;
      for (let i = 0; i < 4096; i++)
        if (sim.grid.type[i]) {
          const x = ((i % 64) - 32) * 8 + 4,
            y = (Math.floor(i / 64) - 32) * 8 + 4,
            d = (x - 100) ** 2 + (y + 100) ** 2;
          if (d < score) {
            score = d;
            tile = i;
          }
        }
      renderer.draw(sim);
      return c.worldToScreen(((tile % 64) - 32) * 8 + 4, (Math.floor(tile / 64) - 32) * 8 + 4);
    });
    if (name === 'mobile') await page.touchscreen.tap(flag.x, flag.y);
    else await page.mouse.click(flag.x, flag.y, { button: 'right' });
    const route = await page.evaluate(() => {
      const { sim } = window.__core;
      if (!sim.beacon.active) throw new Error('Pointer did not place the flag');
      sim.route.ensure(sim.grid, sim.beacon);
      const cells = Array.from(sim.route.cells.slice(0, sim.route.count));
      window.__routeCells = cells;
      window.__routeRank = -1;
      window.__routeMined = 0;
      return {
        count: cells.filter((i) => sim.grid.type[i]).length,
        first: sim.findTarget(sim.harvesters[0]),
        expected: sim.route.target,
      };
    });
    assert.equal(route.first, route.expected);
    assert(route.count > 20);
    let result;
    for (let batch = 0; batch < 200; batch++) {
      result = await page.evaluate(() => {
        const { sim, renderer } = window.__core,
          cells = window.__routeCells;
        for (let frame = 0; frame < 120; frame++) {
          sim.route.ensure(sim.grid, sim.beacon);
          if (sim.route.target < 0) break;
          for (const h of sim.harvesters)
            if (h.state === 'MINING' && sim.grid.type[h.target]) {
              const rank = cells.indexOf(h.target);
              if (rank < window.__routeRank || h.target !== sim.route.target)
                throw new Error('Mining skipped ahead or branched toward the flag');
              window.__routeRank = rank;
              window.__routeMined++;
            }
          const before = sim.harvesters.map((h) => ({ x: h.x, y: h.y }));
          window.__routeStep(1 / 60);
          sim.harvesters.forEach((h, i) => {
            if (!sim.navigation.segmentClear(sim.grid, before[i].x, before[i].y, h.x, h.y))
              throw new Error('Machine crossed solid terrain');
          });
          if (sim.grid.total - sim.grid.remaining !== sim.pendingResources + sim.refined)
            throw new Error('Resource loss during route mining');
        }
        sim.route.ensure(sim.grid, sim.beacon);
        renderer.draw(sim);
        return {
          done: sim.route.target < 0,
          miningTicks: window.__routeMined,
          remaining: cells.filter((i) => sim.grid.type[i]).length,
        };
      });
      if (batch === 12) await page.screenshot({ path: `artifacts/route-${name}-tunnel.png` });
      if (result.done) break;
    }
    assert(result.done && result.miningTicks > 100);
    const reached = await page.evaluate(() => {
      const { sim } = window.__core;
      return {
        remaining: window.__routeCells.filter((i) => sim.grid.type[i]).length,
        around: sim.harvesters
          .filter((h) => h.target >= 0)
          .every((h) => sim.targetAllowed(h.target)),
      };
    });
    assert.equal(reached.remaining, 0);
    assert(reached.around);
    await page.screenshot({ path: `artifacts/route-${name}-reached.png` });
    reports.push({
      viewport: name,
      routeCells: route.count,
      orderedMining: true,
      noSolidCrossings: true,
      reachedFlag: true,
      resourceConservation: true,
    });
    await context.close();
  }
  assert.deepEqual(errors, []);
  await writeFile('artifacts/route-browser.json', JSON.stringify({ reports, errors }, null, 2));
  console.log(JSON.stringify({ reports, errors }, null, 2));
} finally {
  await browser.close();
}
