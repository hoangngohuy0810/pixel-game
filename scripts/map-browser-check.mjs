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
  report = [];
try {
  for (const [name, width, height] of [
    ['desktop', 1440, 900],
    ['laptop', 1280, 720],
    ['mobile', 390, 844],
    ['small-mobile', 320, 740],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: 'no-preference',
    });
    const page = await context.newPage();
    await seedGame(page);
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle' });
    const initial = await page.evaluate(() => {
      const { sim, renderer } = window.__core;
      sim.update = () => {};
      sim.time = 0;
      sim.grid.revealed.fill(0);
      for (let i = 0; i < 4096; i++) if (sim.grid.type[i]) sim.grid.hp[i] = sim.grid.maxHp[i];
      const machine = sim.harvesters[0];
      machine.x = sim.grid.stationX;
      machine.y = sim.grid.stationY;
      machine.state = 'IDLE';
      machine.target = -1;
      machine.miningBank = 0;
      sim.grid.dirty.fill(1);
      renderer.draw(sim);
      const drawnText = [];
      const fillText = renderer.ctx.fillText.bind(renderer.ctx);
      renderer.ctx.fillText = (...args) => {
        drawnText.push(String(args[0]));
        fillText(...args);
      };
      renderer.draw(sim);
      renderer.ctx.fillText = fillText;
      const colors = new Set();
      const borders = new Set();
      const bufferSize = renderer.buffer.canvas.width;
      const pitch = bufferSize / 64;
      const pixels = renderer.buffer.ctx.getImageData(0, 0, bufferSize, bufferSize).data;
      for (let i = 0; i < 4096; i++)
        if (sim.grid.type[i]) {
          const at =
            ((Math.floor(i / 64) * pitch + pitch / 2) * bufferSize + (i % 64) * pitch + pitch / 2) *
            4;
          colors.add([...pixels.slice(at, at + 4)].join(','));
          const edge =
            ((Math.floor(i / 64) * pitch + pitch / 2) * bufferSize + (i % 64) * pitch + 1) * 4;
          borders.add([...pixels.slice(edge, edge + 4)].join(','));
        }
      const c = renderer.camera;
      const station = c.worldToScreen(sim.grid.stationX, sim.grid.stationY);
      const guide = document.querySelector('#guide');
      const guideBounds =
        getComputedStyle(guide).display === 'none' ? null : guide.getBoundingClientRect();
      let coveredTerrain = 0;
      let visibleTerrain = 0;
      for (let i = 0; i < 4096; i++)
        if (sim.grid.type[i]) {
          const p = c.worldToScreen(((i % 64) - 32) * 8 + 4, (Math.floor(i / 64) - 32) * 8 + 4);
          if (p.x < c.left || p.x > c.left + c.width || p.y < c.top || p.y > c.top + c.height)
            continue;
          visibleTerrain++;
          if (
            document.elementFromPoint(p.x, p.y)?.id !== 'world' ||
            (guideBounds &&
              p.x >= guideBounds.left &&
              p.x <= guideBounds.right &&
              p.y >= guideBounds.top &&
              p.y <= guideBounds.bottom)
          )
            coveredTerrain++;
        }
      return {
        colors: [...colors],
        borders: [...borders],
        station,
        center: { x: c.centerX, y: c.centerY },
        clickable: document.elementFromPoint(station.x, station.y)?.id,
        seed: sim.seed,
        coveredTerrain,
        visibleTerrain,
        cellPixels: 7 * c.worldScale * c.zoom,
        stationPixels: renderer.radar.stationSize,
        gapPixels: c.worldScale * c.zoom,
        drawnText,
        harvesterPixels: renderer.radar.harvesterSize,
      };
    });
    assert.deepEqual(initial.colors, ['0,0,0,0'], 'All untouched minerals are visually identical');
    assert(initial.station.x < initial.center.x && initial.station.y > initial.center.y);
    assert.equal(initial.clickable, 'world', 'Relocated station is not covered by panels');
    assert(initial.visibleTerrain > 0);
    assert(initial.cellPixels >= 40);
    assert(
      initial.cellPixels / initial.stationPixels >= 1.99 &&
        initial.cellPixels / initial.stationPixels <= 2.01,
    );
    assert(initial.gapPixels >= 5);
    assert.deepEqual(
      initial.borders,
      ['60,89,105,255'],
      'Empty cells retain a visible radar border',
    );
    assert(Math.abs(initial.harvesterPixels / initial.cellPixels - 0.2) < 0.001);
    assert.deepEqual(initial.drawnText, [], 'No number cards or text above harvesters');
    assert.equal(
      initial.coveredTerrain,
      0,
      'The initial map is visible clear of HUD and onboarding',
    );
    await page.screenshot({ path: `artifacts/map-${name}.png` });
    await page.mouse.click(initial.station.x, initial.station.y);
    assert(await page.locator('#chamber').isVisible());
    await page.click('#close-chamber');

    const contact = await page.evaluate(() => {
      const { sim, renderer } = window.__core;
      const h = sim.harvesters[0];
      for (let n = 0; n < 1200 && h.state !== 'MINING'; n++) {
        h.update(sim, 1 / 60);
        sim.time += 1 / 60;
      }
      const i = h.target;
      sim.time = Math.ceil(sim.time * 2) / 2;
      renderer.draw(sim);
      return {
        state: h.state,
        discovered: sim.grid.revealed[i],
        hp: sim.grid.hp[i],
        max: sim.grid.maxHp[i],
        count: sim.grid.revealed.reduce((a, b) => a + b, 0),
      };
    });
    assert.equal(contact.state, 'MINING');
    assert.equal(contact.discovered, 1);
    assert.equal(contact.hp, contact.max);
    assert.equal(contact.count, 1, 'Approach reveals no neighboring rare tiles');

    const palette = await page.evaluate(() => {
      const { sim, renderer } = window.__core;
      const ids = [1, 2, 3, 4, 5].map((type) => sim.grid.type.findIndex((t) => t === type));
      const color = (i) =>
        [
          ...renderer.buffer.ctx.getImageData((i % 64) * 16 + 8, Math.floor(i / 64) * 16 + 8, 1, 1)
            .data,
        ].join(',');
      ids.forEach((i) => sim.grid.reveal(i));
      sim.time = 10;
      renderer.buffer.flush(sim.grid, sim.time, false, ids);
      const on = ids.map(color);
      const gapAlphas = ids.map(
        (i) =>
          renderer.buffer.ctx.getImageData((i % 64) * 16, Math.floor(i / 64) * 16 + 8, 1, 1)
            .data[3],
      );
      sim.time = 10.25;
      renderer.buffer.flush(sim.grid, sim.time, false, ids);
      const off = ids.map(color);
      ids.forEach((i) => sim.hitTile(i, 1));
      sim.time = 10.5;
      renderer.buffer.flush(sim.grid, sim.time, false, ids);
      const later = ids.map(color);
      ids.forEach((i) => sim.hitTile(i, 255));
      renderer.draw(sim);
      const removed = ids.map(color);
      if (!window.__core.save()) throw new Error('Map save failed');
      return { on, off, later, removed, ids, gapAlphas };
    });
    assert.deepEqual(palette.on, [
      '255,255,255,255',
      '255,255,255,255',
      '189,145,255,255',
      '124,255,255,255',
      '255,209,102,255',
    ]);
    assert(palette.off.every((color) => color === '0,0,0,0'));
    assert(
      palette.gapAlphas.every((alpha) => alpha === 0),
      'Gutters stay empty even when cells flash',
    );
    assert.deepEqual(palette.later, palette.on, 'Damaged tiles keep flashing until destroyed');
    assert(
      palette.removed.every((color) => color === '0,0,0,0'),
      'Mined tiles disappear completely',
    );
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.evaluate(() => window.__core.sim.seed), initial.seed);
    assert(
      await page.evaluate(
        (ids) =>
          ids.every(
            (i) => window.__core.sim.grid.revealed[i] === 1 && !window.__core.sim.grid.type[i],
          ),
        palette.ids,
      ),
    );
    report.push({
      viewport: name,
      uniformSurface: true,
      colors: 'white/purple/cyan/gold',
      contact: true,
      disappears: true,
      stationClick: true,
      saveReload: true,
    });
    await context.close();
  }
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle' });
  const seed = await page.evaluate(() => window.__core.sim.seed);
  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('.restart').first().click();
  await page.waitForFunction(
    (previous) => window.__core?.sim && window.__core.sim.seed !== previous,
    seed,
  );
  assert.notEqual(
    await page.evaluate(() => window.__core.sim.seed),
    seed,
    'Restart creates a fresh random continent',
  );
  await page.close();
  assert.deepEqual(errors, []);
  await writeFile('artifacts/map-browser.json', JSON.stringify({ report, errors }, null, 2));
  console.log(JSON.stringify({ report, errors }, null, 2));
} finally {
  await browser.close();
}
