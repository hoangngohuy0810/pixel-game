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
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: name === 'mobile',
    });
    const page = await context.newPage();
    await seedGame(page);
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      window.__core.sim.update = () => {};
    });
    const visibleTile = () =>
      page.evaluate(() => {
        const { sim, renderer } = window.__core,
          c = renderer.camera;
        c.vx = c.vy = 0;
        c.zooming = false;
        c.targetZoom = c.zoom;
        renderer.draw(sim);
        for (let i = 0; i < 4096; i++)
          if (sim.grid.original[i]) {
            const p = c.worldToScreen(((i % 64) - 32) * 8 + 4, (Math.floor(i / 64) - 32) * 8 + 4);
            if (
              p.x > c.left + 50 &&
              p.x < c.left + c.width - 50 &&
              p.y > c.top + 50 &&
              p.y < c.top + c.height - 50 &&
              !renderer.radar.hitStation(p.x, p.y) &&
              !renderer.radar.hitHarvester(p.x, p.y)
            )
              return p;
          }
        throw new Error('No visible terrain for controls test');
      });
    let p = await visibleTile();
    const initial = await page.evaluate(() => ({
      x: window.__core.renderer.camera.x,
      y: window.__core.renderer.camera.y,
      revision: window.__core.sim.beacon.revision,
    }));
    if (name === 'desktop') {
      await page.mouse.click(p.x, p.y);
      assert.equal(
        await page.evaluate(() => window.__core.sim.beacon.revision),
        initial.revision,
        'Left click does not plant a flag',
      );
      await page.mouse.move(p.x, p.y);
      await page.mouse.down();
      await page.mouse.move(p.x + 65, p.y + 40, { steps: 8 });
      await page.mouse.up();
    } else {
      const cdp = await context.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: p.x, y: p.y }],
      });
      for (let n = 1; n <= 8; n++)
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: p.x + n * 8, y: p.y + n * 4 }],
        });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    assert.equal(
      await page.evaluate(() => window.__core.sim.beacon.revision),
      initial.revision,
      'Dragging never plants a flag',
    );
    const dragged = await page.evaluate(() => ({
      x: window.__core.renderer.camera.x,
      y: window.__core.renderer.camera.y,
    }));
    assert(Math.hypot(dragged.x - initial.x, dragged.y - initial.y) > 1);
    p = await visibleTile();
    const before = await page.evaluate(() => ({
      x: window.__core.renderer.camera.x,
      y: window.__core.renderer.camera.y,
    }));
    if (name === 'desktop') await page.mouse.click(p.x, p.y, { button: 'right' });
    else await page.touchscreen.tap(p.x, p.y);
    assert.equal(
      await page.evaluate(() => window.__core.sim.beacon.revision),
      initial.revision + 1,
    );
    assert.deepEqual(
      await page.evaluate(() => ({
        x: window.__core.renderer.camera.x,
        y: window.__core.renderer.camera.y,
      })),
      before,
      'Flag placement does not pan',
    );
    assert(!(await page.locator('#chamber').isVisible()));
    if (name === 'desktop') {
      const station = await page.evaluate(() => window.__core.renderer.radar.station);
      await page.mouse.move(station.x, station.y);
      await page.mouse.down();
      await page.mouse.move(station.x + 60, station.y - 50, { steps: 8 });
      await page.mouse.up();
      assert(
        !(await page.locator('#chamber').isVisible()),
        'Dragging from the station is not a click',
      );
    }
    const limited = await page.evaluate(() => {
      const { renderer } = window.__core,
        c = renderer.camera,
        b = c.bounds;
      for (const [dx, dy] of [
        [1e6, 1e6],
        [-1e6, -1e6],
        [1e6, -1e6],
        [-1e6, 1e6],
      ]) {
        c.pan(dx, dy);
        c.update(1);
        const hw = c.width / (2 * c.zoom * c.worldScale),
          hh = c.height / (2 * c.zoom * c.worldScale);
        if (
          c.x - hw < b.left - 1e-6 ||
          c.x + hw > b.right + 1e-6 ||
          c.y - hh < b.top - 1e-6 ||
          c.y + hh > b.bottom + 1e-6
        )
          throw new Error('Viewport escaped world limits');
      }
      c.zoomAt(c.centerX, c.centerY, 1e6);
      for (let i = 0; i < 180; i++) c.update(1 / 60);
      const x = c.x,
        y = c.y;
      c.pan(1e6, -1e6);
      c.update(1);
      renderer.draw(window.__core.sim);
      return {
        zoom: c.zoom,
        minZoom: c.minZoom,
        centered: c.x === x && c.y === y,
        allVisible: [c.worldToScreen(b.left, b.top), c.worldToScreen(b.right, b.bottom)].every(
          (p) =>
            p.x >= c.left - 1e-5 &&
            p.x <= c.left + c.width + 1e-5 &&
            p.y >= c.top - 1e-5 &&
            p.y <= c.top + c.height + 1e-5,
        ),
      };
    });
    assert.equal(limited.zoom, limited.minZoom);
    assert(limited.centered && limited.allVisible);
    await page.waitForTimeout(150);
    await page.screenshot({ path: `artifacts/map-limits-${name}.png` });
    await page.click('#recenter');
    await page.waitForFunction(() => {
      const { renderer, sim } = window.__core,
        p = renderer.camera.worldToScreen(sim.grid.stationX, sim.grid.stationY);
      return (
        Math.abs(p.x - renderer.radar.station.actualX) < 0.01 &&
        Math.abs(p.y - renderer.radar.station.actualY) < 0.01
      );
    });
    const station = await page.evaluate(() => window.__core.renderer.radar.station);
    if (name === 'desktop') await page.mouse.click(station.x, station.y);
    else await page.touchscreen.tap(station.x, station.y);
    assert(await page.locator('#chamber').isVisible());
    await page.click('#close-chamber');
    reports.push({
      viewport: name,
      dragDoesNotPlant: true,
      flagDoesNotPan: true,
      finiteLimits: true,
      wholeMapZoom: true,
      stationClick: true,
    });
    await context.close();
  }
  assert.deepEqual(errors, []);
  await writeFile('artifacts/controls-browser.json', JSON.stringify({ reports, errors }, null, 2));
  console.log(JSON.stringify({ reports, errors }, null, 2));
} finally {
  await browser.close();
}
