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
      deviceScaleFactor: 1,
      hasTouch: name === 'mobile',
    });
    const page = await context.newPage();
    await seedGame(page);
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle' });
    const fixture = await page.evaluate(() => {
      const { sim, renderer } = window.__core;
      sim.update = () => {};
      sim.economy.levels[3] = 2;
      sim.economy.apply(sim);
      for (const h of sim.harvesters) h.state = 'IDLE';
      const target = sim.findTarget(sim.harvesters[2]);
      if (target < 0) throw new Error('No mining target in radar fixture');
      const old = [...sim.grid.type.keys()]
        .filter((i) => sim.grid.type[i] === 1 && i !== target)
        .slice(0, 3);
      for (const i of old) sim.grid.damage(i, 1);
      const [dock, moving, mining] = sim.harvesters;
      dock.x = sim.grid.stationX;
      dock.y = sim.grid.stationY;
      dock.state = 'WAITING';
      const free = sim.navigation.accessPoint(
        sim.grid,
        sim.grid.stationX + 35,
        sim.grid.stationY - 24,
      );
      moving.x = free.x;
      moving.y = free.y;
      moving.state = 'MOVING_TO_TILE';
      mining.target = target;
      mining.state = 'MINING';
      const stand = sim.navigation.miningPoint(sim.grid, target);
      mining.x = stand.x;
      mining.y = stand.y;
      sim.grid.reveal(target);
      renderer.fitMap(sim.grid);
      return { old, target };
    });
    const echoes = await page.evaluate(({ old, target }) => {
      const { sim, renderer } = window.__core;
      const color = (i) =>
        [
          ...renderer.buffer.ctx.getImageData((i % 64) * 16 + 8, Math.floor(i / 64) * 16 + 8, 1, 1)
            .data,
        ].join(',');
      const frames = [0, 0.25, 0.5, 0.75].map((time) => {
        sim.time = time;
        renderer.draw(sim);
        return { old: old.map(color), active: color(target) };
      });
      sim.harvesters[2].state = 'MOVING_TO_TILE';
      const stopped = [1, 1.25].map((time) => {
        sim.time = time;
        renderer.draw(sim);
        return color(target);
      });
      sim.harvesters[2].state = 'MINING';
      sim.harvesters[2].target = old[0];
      sim.time = 1.5;
      renderer.draw(sim);
      return { frames, stopped, retargeted: color(old[0]), previous: color(target) };
    }, fixture);
    assert(
      echoes.frames.every((frame) => frame.old.every((color) => color === '0,0,0,0')),
      'Old three hotspots must never keep blinking',
    );
    assert.equal(echoes.frames[0].active, '255,255,255,255');
    assert.equal(echoes.frames[1].active, '0,0,0,0');
    assert(echoes.stopped.every((color) => color === '0,0,0,0'));
    assert.equal(echoes.retargeted, '255,255,255,255');
    assert.equal(echoes.previous, '0,0,0,0');

    const zooms = await page.evaluate(() => {
      const { sim, renderer } = window.__core;
      return [0.15, 0.35, 1, 3].map((zoom) => {
        renderer.camera.zoom = renderer.camera.targetZoom = zoom;
        renderer.camera.x = sim.grid.stationX + 20;
        renderer.camera.y = sim.grid.stationY - 16;
        renderer.draw(sim);
        return {
          zoom,
          contacts: renderer.radar.contacts.map((p) => {
            const pixels = renderer.ctx.getImageData(
              Math.round(p.x) - 16,
              Math.round(p.y) - 16,
              32,
              32,
            ).data;
            const amber = p.machine.state === 'WAITING' || p.offscreen;
            let colored = 0;
            for (let i = 0; i < pixels.length; i += 4)
              if (
                amber
                  ? pixels[i] > 100 &&
                    pixels[i] > pixels[i + 1] * 1.03 &&
                    pixels[i + 1] > pixels[i + 2] * 1.1
                  : pixels[i + 1] > 70 &&
                    pixels[i + 1] > pixels[i] * 1.2 &&
                    pixels[i + 1] > pixels[i + 2] * 1.05
              )
                colored++;
            return { id: p.machine.id, colored, offscreen: p.offscreen };
          }),
        };
      });
    });
    for (const sample of zooms)
      for (const contact of sample.contacts)
        assert(
          contact.colored >= 1,
          `${name} machine ${contact.id} invisible at zoom ${sample.zoom}`,
        );
    const endpoint = await page.evaluate(() => {
      const { sim, renderer } = window.__core;
      renderer.fitMap(sim.grid);
      const h = sim.harvesters[2];
      h.state = 'MOVING_TO_TILE';
      const free = sim.navigation.accessPoint(sim.grid, 230, -200);
      h.x = free.x;
      h.y = free.y;
      renderer.draw(sim);
      const marker = renderer.radar.contacts.find((p) => p.machine.id === 2);
      return {
        x: marker.x,
        y: marker.y,
        offscreen: marker.offscreen,
        beacon: sim.beacon.revision,
        goalX: h.x,
        goalY: h.y,
      };
    });
    assert(endpoint.offscreen);
    if (name === 'mobile') await page.touchscreen.tap(endpoint.x, endpoint.y);
    else await page.mouse.click(endpoint.x, endpoint.y);
    assert(
      await page.evaluate((goal) => {
        const c = window.__core.renderer.camera,
          p = c.worldToScreen(goal.goalX, goal.goalY);
        return c.containsScreenPoint(p.x, p.y);
      }, endpoint),
    );
    assert.equal(await page.evaluate(() => window.__core.sim.beacon.revision), endpoint.beacon);
    await page.waitForFunction(() => {
      const { renderer, sim } = window.__core;
      const point = renderer.camera.worldToScreen(sim.grid.stationX, sim.grid.stationY);
      return (
        Math.abs(renderer.radar.station.actualX - point.x) < 0.01 &&
        Math.abs(renderer.radar.station.actualY - point.y) < 0.01
      );
    });
    const station = await page.evaluate(() => window.__core.renderer.radar.station);
    if (name === 'mobile') await page.touchscreen.tap(station.x, station.y);
    else await page.mouse.click(station.x, station.y);
    assert(await page.locator('#chamber').isVisible(), name + ': flat station opens the refinery');
    await page.click('#close-chamber');
    await page.click('#recenter');
    await page.screenshot({ path: `artifacts/radar-${name}-verified.png` });
    reports.push({
      viewport: name,
      machinesVisibleAtAllZooms: true,
      noStaleBlinking: true,
      offscreenLocator: true,
      stationClick: true,
    });
    await context.close();
  }
  assert.deepEqual(errors, []);
  await writeFile('artifacts/radar-browser.json', JSON.stringify({ reports, errors }, null, 2));
  console.log(JSON.stringify({ reports, errors }, null, 2));
} finally {
  await browser.close();
}
