import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { seedGame } from './browser-fixture.mjs';
await mkdir('artifacts', { recursive: true });
let browser;
try {
  browser = await chromium.launch({ headless: true, channel: 'msedge' });
} catch {
  browser = await chromium.launch({ headless: true });
}
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
const errors = [];
await seedGame(page);
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
const phase = Number(process.argv[2] || 1);
await page.goto(process.env.TEST_URL || 'http://127.0.0.1:5173', { waitUntil: 'networkidle' });
if (phase >= 2) {
  const flag = await page.evaluate(() => {
    const { sim, renderer } = window.__core;
    const c = renderer.camera;
    for (let i = 0; i < 4096; i++) {
      if (!sim.grid.type[i]) continue;
      const p = c.worldToScreen(((i % 64) - 32) * 8 + 4, (Math.floor(i / 64) - 32) * 8 + 4);
      if (
        p.x > c.left + 30 &&
        p.x < c.left + c.width - 30 &&
        p.y > c.top + 30 &&
        p.y < c.top + c.height - 60
      )
        return p;
    }
    throw new Error('No visible terrain to place a beacon');
  });
  await page.mouse.click(flag.x, flag.y, { button: 'right' });
  await page.waitForFunction(() => {
    const { sim } = window.__core;
    const machine = sim.harvesters[0];
    return (
      sim.beacon.active &&
      machine.targetBeaconRevision === sim.beacon.revision &&
      machine.target >= 0
    );
  });
  const directed = await page.evaluate(() => {
    const { sim } = window.__core,
      i = sim.harvesters[0].target;
    return {
      target: i,
      connected: sim.targetAllowed(i),
      routeTarget: sim.route.target,
    };
  });
  if (!directed.connected || directed.target !== directed.routeTarget)
    throw new Error('Beacon skipped the landing-side frontier: ' + JSON.stringify(directed));
  const state = await page.evaluate(() => {
    const { sim } = window.__core;
    for (let n = 0; n < 7200 && sim.harvesters[0].state !== 'WAITING'; n++) {
      sim.harvesters[0].update(sim, 1 / 60);
      sim.updateOrbs(1 / 60);
    }
    return {
      beacon: sim.beacon.active,
      count: sim.hopper.count,
      state: sim.harvesters[0].state,
      progress: sim.grid.progress,
    };
  });
  if (!state.beacon || state.count !== 5 || state.state !== 'WAITING' || state.progress <= 0)
    throw new Error('Phase 2 failed: ' + JSON.stringify(state));
  console.log('Phase 2 browser: beacon, mining, pooling, return, FULL passed');
}
if (phase >= 3) {
  const before = await page.evaluate(() => window.__core.renderer.camera.screenToWorld(850, 500));
  await page.mouse.move(850, 500);
  await page.mouse.wheel(0, -800);
  await page.waitForTimeout(900);
  const after = await page.evaluate(() => ({
    p: window.__core.renderer.camera.screenToWorld(850, 500),
    z: window.__core.renderer.camera.zoom,
  }));
  if (after.z < 3 || Math.abs(after.p.x - before.x) > 0.01 || Math.abs(after.p.y - before.y) > 0.01)
    throw new Error('Cursor zoom failed');
  const old = await page.evaluate(() => window.__core.renderer.camera.x);
  await page.mouse.down({ button: 'left' });
  await page.mouse.move(950, 500, { steps: 8 });
  await page.mouse.up({ button: 'left' });
  await page.waitForTimeout(300);
  if ((await page.evaluate(() => window.__core.renderer.camera.x)) === old)
    throw new Error('Pan failed');
  await page.mouse.wheel(0, 1600);
  await page.waitForTimeout(900);
  const z = await page.evaluate(() => window.__core.renderer.camera.zoom);
  if (z < 0.1 || z > 1.5) throw new Error('Macro zoom range failed');
  console.log('Phase 3 browser: cursor zoom, left pan, macro zoom passed');
}
if (phase >= 4) {
  await page.keyboard.press('Space');
  await page.waitForTimeout(100);
  if (!(await page.locator('#chamber').isVisible()) || (await page.locator('#world').isVisible()))
    throw new Error('POV is not a separate screen');
  if (
    (await page.locator('#sound').isVisible()) ||
    (await page.locator('#toggle-upgrades').isVisible())
  )
    throw new Error('Map controls leaked into POV');
  for (let round = 0; round < 2; round++) {
    await page.evaluate(() => {
      const r = window.__core.sim.refinery;
      r.autoRate = 0;
      const xs = [110, 240, 370, 100, 240, 380],
        ys = [285, 290, 282, 385, 393, 382];
      for (let i = 0; i < 6; i++) {
        r.active[i] = 1;
        r.type[i] = 1;
        r.hp[i] = 2;
        r.x[i] = xs[i];
        r.y[i] = ys[i];
        r.drop[i] = 0;
        r.hitAt[i] = -100;
      }
    });
    for (let i = 0; i < 6; i++) {
      const point = await page.evaluate((i) => {
        const v = window.__core.view,
          p = v.pointFor(i),
          b = v.canvas.getBoundingClientRect();
        return { x: b.x + (p.x / v.width) * b.width, y: b.y + (p.y / v.height) * b.height };
      }, i);
      for (let hit = 0; hit < 2; hit++) {
        await page.evaluate(() => {
          window.__core.sim.time += 0.25;
        });
        await page.mouse.click(point.x, point.y);
      }
    }
    await page.waitForTimeout(350);
  }
  const result = await page.evaluate(() => ({
    combo: window.__core.sim.refinery.combo,
    overload: window.__core.sim.overload,
    dust: window.__core.sim.dust,
    audio: window.__core.audio.ctx?.state,
  }));
  if (result.combo < 10 || result.overload <= 0 || result.dust <= 0 || result.audio !== 'running')
    throw new Error('POV strikes/audio/buff failed ' + JSON.stringify(result));
  await page.screenshot({ path: 'artifacts/refinery.png' });
  await page.click('#close-chamber');
  if ((await page.locator('#chamber').isVisible()) || !(await page.locator('#world').isVisible()))
    throw new Error('Map return failed');
  await page.click('#sound');
  if (await page.evaluate(() => window.__core.audio.enabled)) throw new Error('Mute failed');
  console.log(
    'Phase 4 browser: separate POV, no map controls, manual hammer, combo, payout, AudioContext passed',
  );
}
if (phase >= 5) {
  await page.evaluate(() => {
    window.__core.sim.dust = 1000;
  });
  await page.waitForTimeout(200);
  await page.click('[data-upgrade="0"]');
  const level = await page.evaluate(() => window.__core.sim.economy.levels[0]);
  if (level !== 1) throw new Error('Upgrade purchase failed');
  await page.evaluate(() => {
    const s = window.__core.sim;
    s.grid.remaining = Math.floor(s.grid.total * 0.24);
    s.checkMilestones();
  });
  await page.waitForTimeout(200);
  const m = await page.evaluate(() => ({
    flags: [...window.__core.sim.milestones],
    fleet: window.__core.sim.harvesters.length,
    ret: window.__core.sim.returnMultiplier,
    super: window.__core.sim.superResonance,
  }));
  if (m.flags.join('') !== '111' || m.fleet !== 2 || m.ret !== 2 || !m.super)
    throw new Error('Milestones failed ' + JSON.stringify(m));
  if ((await page.locator('.milestones .earned').count()) !== 3)
    throw new Error('Milestone HUD failed');
  await page.click('#toggle-upgrades');
  if (await page.locator('#upgrades').isVisible()) throw new Error('Drawer collapse failed');
  await page.click('#toggle-upgrades');
  if (!(await page.locator('#upgrades').isVisible())) throw new Error('Drawer reopen failed');
  console.log('Phase 5 browser: purchase, milestones, reward HUD, drawer collapse passed');
  await page.reload({ waitUntil: 'networkidle' });
}
const performanceResult = await page.evaluate(
  () =>
    new Promise((resolve) => {
      let start = performance.now(),
        last = start,
        count = 0,
        worst = 0;
      const tick = (t) => {
        if (t - start > 500) worst = Math.max(worst, t - last);
        last = t;
        count++;
        if (t - start < 4000) requestAnimationFrame(tick);
        else resolve({ fps: count / ((t - start) / 1000), worstFrameMs: worst });
      };
      requestAnimationFrame(tick);
    }),
);
await page.screenshot({ path: `artifacts/phase${phase}.png` });
const canvas = await page.evaluate(() => ({
  width: document.querySelector('canvas').width,
  smoothing: document.querySelector('canvas').getContext('2d').imageSmoothingEnabled,
}));
const report = { phase, errors, performance: performanceResult, canvas };
await writeFile(`artifacts/phase${phase}-browser.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
if (errors.length || canvas.smoothing || performanceResult.fps < 55) process.exit(1);
