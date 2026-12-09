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

async function inspectMap(page) {
  return page.evaluate(() => {
    const { renderer, sim } = window.__core;
    const c = renderer.camera;
    renderer.draw(sim);
    const fleet = document.querySelector('#fleet-panel').getBoundingClientRect();
    const upgrades = document.querySelector('#upgrades').getBoundingClientRect();
    const left = innerWidth > 1100 && fleet.width ? fleet.right : 0;
    const right = innerWidth > 850 && upgrades.width ? upgrades.left : innerWidth;
    const canvas = renderer.canvas;
    const pixels = renderer.ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const dprX = canvas.width / innerWidth,
      dprY = canvas.height / innerHeight;
    let terrainPixels = 0;
    for (
      let y = Math.ceil(c.top * dprY);
      y < Math.min(canvas.height, (c.top + c.height) * dprY);
      y++
    )
      for (let x = Math.ceil(left * dprX); x < right * dprX; x++) {
        const i = (y * canvas.width + x) * 4;
        if (pixels[i] === 60 && pixels[i + 1] === 89 && pixels[i + 2] === 105) terrainPixels++;
      }
    const station = c.worldToScreen(sim.grid.stationX, sim.grid.stationY);
    return {
      camera: {
        x: c.x,
        y: c.y,
        zoom: c.zoom,
        left: c.left,
        top: c.top,
        width: c.width,
        height: c.height,
      },
      left,
      right,
      terrainPixels,
      stationClickable: document.elementFromPoint(station.x, station.y)?.id === 'world',
      resources: {
        dust: sim.dust,
        cores: sim.cores,
        remaining: sim.grid.remaining,
        raw: sim.hopper.count,
      },
    };
  });
}

function assertVisible(state, label) {
  assert(state.camera.left >= state.left, label + ': camera behind fleet panel');
  assert(
    state.camera.left + state.camera.width <= state.right,
    label + ': camera behind upgrade panel',
  );
  assert(state.terrainPixels > 100, label + ': map is black');
}

try {
  for (const [name, width, height] of [
    ['reported-desktop', 1858, 912],
    ['desktop', 1440, 900],
    ['tablet', 1024, 768],
    ['mobile', 390, 844],
  ]) {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    await seedGame(page);
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      window.__core.sim.update = () => {};
    });
    const configurations =
      width > 1100
        ? [
            [true, true],
            [false, true],
            [true, false],
            [false, false],
          ]
        : [[false, width > 850]];
    for (const [fleet, upgrades] of configurations) {
      if ((await page.locator('#fleet').getAttribute('aria-expanded')) === 'true' && !fleet)
        await page.click('#close-fleet');
      if (
        (await page.locator('#toggle-upgrades').getAttribute('aria-expanded')) !== String(upgrades)
      )
        await page.click('#toggle-upgrades');
      if ((await page.locator('#fleet').getAttribute('aria-expanded')) === 'false' && fleet)
        await page.click('#fleet');
      await page.click('#recenter');
      const before = await inspectMap(page);
      assertVisible(before, name + ' before');
      for (let cycle = 0; cycle < 3; cycle++) {
        await page.click('#enter-chamber');
        assert(await page.locator('#chamber').isVisible());
        await page.click('#close-chamber');
        const after = await inspectMap(page);
        assert.deepEqual(
          after.camera,
          before.camera,
          name + ': return must restore the full map viewport',
        );
        assert.deepEqual(after.resources, before.resources, 'Transition preserves progress');
        assertVisible(after, name + ' after');
        await page.click('#recenter');
        const centered = await inspectMap(page);
        assertVisible(centered, name + ' recentered');
        assert(centered.stationClickable, name + ': recenter must expose the station');
      }
      reports.push({
        viewport: name,
        fleet,
        upgrades,
        cycles: 3,
        mapVisible: true,
        recenter: true,
        progressPreserved: true,
      });
    }
    await page.screenshot({ path: `artifacts/screen-return-${name}.png` });
    await page.click('#enter-chamber');
    await page.setViewportSize({ width: width > 1100 ? 1024 : width, height: height - 40 });
    await page.click('#close-chamber');
    await page.click('#recenter');
    const resized = await inspectMap(page);
    assertVisible(resized, name + ' resized in station');
    assert(resized.stationClickable);
    await context.close();
  }
  assert.deepEqual(errors, []);
  await writeFile(
    'artifacts/screen-transitions.json',
    JSON.stringify({ reports, errors }, null, 2),
  );
  console.log(JSON.stringify({ reports, errors }, null, 2));
} finally {
  await browser.close();
}
