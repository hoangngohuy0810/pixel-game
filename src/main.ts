import './style.css';
import { Simulation } from './core/Simulation.ts';
import { loadGame, saveGame } from './core/SaveManager.ts';
import { MainCanvasRenderer } from './render/MainCanvasRenderer.ts';
import { RefineryView } from './station/RefineryView.ts';
import { Synth } from './audio/Synth.ts';
import { UpgradeDrawer } from './ui/UpgradeDrawer.ts';
import { TechLabModal } from './ui/TechLabModal.ts';
import { CompletionModal, formatTime } from './ui/CompletionModal.ts';
const sim = loadGame() ?? new Simulation();
const renderer = new MainCanvasRenderer(document.querySelector<HTMLCanvasElement>('#world')!),
  audio = new Synth();
document.querySelector('#app')!.innerHTML = `
<header><div class="brand"><strong>CRUST <i>&</i> CORE</strong><small>ORBITAL EXTRACTION PROGRAM</small></div><div class="planet-info"><span>DUST ASTEROID</span><small>SECTOR 01 / 64 × 64</small></div><div class="progress-area"><label>ĐÃ KHAI THÁC <output id="progress">0.0%</output></label><div class="progress-track"><div id="progress-fill"></div></div></div><div class="currency"><small>BỤI NĂNG LƯỢNG</small><b id="dust">0</b></div><div class="currency"><small>LÕI TINH KHIẾT</small><b id="cores">0</b></div><button id="sound" aria-label="Bật tắt âm thanh">ÂM BẬT</button></header>
<div class="sector-tag"><span class="live-dot"></span> LIVE FEED <span> / </span> TIỂU HÀNH TINH BỤI <span> / </span> <time id="clock">00:00</time></div>
<div id="guide" class="guide"><b>01 / ĐIỀU PHỐI</b><span>Đặt cờ trên bề mặt để dẫn đội máy.<br>Bấm trạm hoặc Space để tách vỏ Geode.</span></div>
<section id="chamber" class="chamber" hidden><div class="panel-heading"><div><small>STATION INTERIOR</small><h2>Khoang tinh luyện</h2></div><button id="close-chamber" aria-label="Đóng khoang">×</button></div><p>Vuốt qua lớp vỏ. Combo 10: +50% đào trong 15 giây.</p><div class="chamber-surface"><canvas id="refinery" width="960" height="1040" aria-label="Vuốt để đập Geode"></canvas></div><div class="chamber-status"><span>BÚA TỰ ĐỘNG ĐANG CHẠY</span><span id="on-table">0 / 6 GEODE</span></div></section>
<div class="mineral-legend"><span class="dust-dot">BỤI</span><span class="stone-dot">ĐÁ</span><span class="heavy-dot">HEAVY CORE</span><span class="zero-dot">ZERO-G</span><span class="node-dot">CỘNG HƯỞNG</span></div>
<div id="toast" role="status"></div>
<footer><button id="enter-chamber" class="primary">KHOANG TINH LUYỆN <kbd>SPACE</kbd></button><div class="hopper"><label>KHO THÔ <b id="raw">0 / 5</b></label><div class="hopper-track"><div id="raw-fill"></div></div></div><span id="fleet">1 MÁY</span><div class="controls">CLICK: CỜ · CUỘN: ZOOM · GIỮ CHUỘT PHẢI/GIỮA: PAN</div><button id="recenter" title="Đưa camera về trạm">⌖</button><button id="zoom-out" class="touch-zoom" aria-label="Thu nhỏ">−</button><button id="zoom-in" class="touch-zoom" aria-label="Phóng to">+</button><span id="zoom">1.20×</span><output id="fps">60 FPS</output></footer>
<div class="save-status"><span id="save-state">TỰ ĐỘNG LƯU</span> <button class="restart">CHƠI LẠI</button></div>`;
const drawer = new UpgradeDrawer(sim);
const view = new RefineryView(document.querySelector<HTMLCanvasElement>('#refinery')!, sim);
const lab = new TechLabModal(sim),
  completion = new CompletionModal(sim);
if (import.meta.env.DEV)
  Object.assign(window, {
    __core: { sim, renderer, view, audio, drawer, lab, completion, save: () => saveGame(sim) },
  });
let toastUntil = 0;
sim.onEvent = (name, value) => {
  audio.play(name, value);
  if (name === 'milestone') {
    document.querySelector('#toast')!.textContent =
      'CỘT MỐC ' +
      value +
      '% · ' +
      (value === 25 ? '+1 MÁY THU THẬP' : value === 50 ? '×2 TỐC ĐỘ BAY VỀ' : 'SIÊU CỘNG HƯỞNG');
    toastUntil = sim.time + 5;
  }
  if (name === 'overload') {
    document.querySelector('#toast')!.textContent = 'QUÁ TẢI · +50% TỐC ĐỘ ĐÀO TRONG 15 GIÂY';
    toastUntil = sim.time + 4;
  }
};
function layout(): void {
  renderer.camera.width = view.open
    ? innerWidth * 0.4
    : drawer.open && innerWidth > 850
      ? innerWidth - 350
      : innerWidth;
  document.body.classList.toggle('chamber-open', view.open);
  view.fit();
}
drawer.onLayout = layout;
layout();
function toggleChamber(): void {
  if (innerWidth <= 850 && drawer.open) {
    drawer.open = false;
    drawer.layout();
  }
  view.open = !view.open;
  document.querySelector<HTMLElement>('#chamber')!.hidden = !view.open;
  layout();
  view.fit();
}
document.querySelector('#enter-chamber')!.addEventListener('click', toggleChamber);
document.querySelector('#close-chamber')!.addEventListener('click', toggleChamber);
document.querySelector('#sound')!.addEventListener('click', (e) => {
  (e.currentTarget as HTMLElement).textContent = audio.toggle() ? 'ÂM BẬT' : 'ÂM TẮT';
});
document.querySelector('#recenter')!.addEventListener('click', () => {
  renderer.camera.reset();
  if (innerWidth < 700) renderer.camera.zoom = renderer.camera.targetZoom = 0.8;
});
for (const [id, delta] of [
  ['zoom-in', -200],
  ['zoom-out', 200],
] as const)
  document
    .getElementById(id)!
    .addEventListener('click', () =>
      renderer.camera.zoomAt(renderer.camera.width / 2, renderer.camera.height / 2, delta),
    );
document.addEventListener('pointerdown', () => audio.unlock(), { once: true });
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (
    e.code === 'Space' &&
    !e.repeat &&
    !(e.target instanceof HTMLInputElement) &&
    !(e.target instanceof HTMLButtonElement)
  ) {
    e.preventDefault();
    audio.unlock();
    toggleChamber();
  }
  if (e.code === 'Escape' && view.open) toggleChamber();
});
let touchPending = false;
let dragX = 0,
  dragY = 0,
  pointerX = 0,
  pointerY = 0,
  pointerInside = false;
renderer.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
renderer.canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    renderer.camera.zoomAt(e.clientX, e.clientY, e.deltaY);
  },
  { passive: false },
);
renderer.canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') {
    touchPending = true;
    dragX = e.clientX;
    dragY = e.clientY;
    renderer.canvas.setPointerCapture(e.pointerId);
    return;
  }
  if (e.button === 1 || e.button === 2) {
    e.preventDefault();
    renderer.camera.dragging = true;
    dragX = e.clientX;
    dragY = e.clientY;
    renderer.canvas.setPointerCapture(e.pointerId);
  } else if (e.button === 0) {
    const p = renderer.camera.screenToWorld(e.clientX, e.clientY);
    sim.cursor(p.x, p.y, 0);
    if (Math.abs(p.x) < 20 && Math.abs(p.y) < 20) toggleChamber();
    else if (Math.hypot(p.x, p.y) <= 256) sim.beacon.set(p.x, p.y);
  }
});
renderer.canvas.addEventListener('pointermove', (e) => {
  pointerX = e.clientX;
  pointerY = e.clientY;
  pointerInside = true;
  if (touchPending && Math.hypot(e.clientX - dragX, e.clientY - dragY) > 8)
    renderer.camera.dragging = true;
  if (renderer.camera.dragging) {
    renderer.camera.pan(e.clientX - dragX, e.clientY - dragY);
    dragX = e.clientX;
    dragY = e.clientY;
  }
});
renderer.canvas.addEventListener('pointerleave', () => {
  pointerInside = false;
});
renderer.canvas.addEventListener('pointerup', (e) => {
  if (touchPending && !renderer.camera.dragging) {
    const p = renderer.camera.screenToWorld(e.clientX, e.clientY);
    sim.cursor(p.x, p.y, 0);
    if (Math.abs(p.x) < 20 && Math.abs(p.y) < 20) toggleChamber();
    else if (Math.hypot(p.x, p.y) <= 256) sim.beacon.set(p.x, p.y);
  }
  touchPending = false;
  renderer.camera.dragging = false;
});
renderer.canvas.addEventListener('pointercancel', () => {
  touchPending = false;
  renderer.camera.dragging = false;
  pointerInside = false;
});
addEventListener('resize', () => {
  renderer.resize();
  layout();
});
function persist(): void {
  document.querySelector('#save-state')!.textContent = saveGame(sim)
    ? 'ĐÃ LƯU TRÊN MÁY'
    : 'KHÔNG THỂ LƯU';
}
addEventListener('pagehide', persist);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    persist();
    if (audio.ctx) void audio.ctx.suspend();
  } else if (audio.ctx && audio.enabled) audio.unlock();
});
const el = (id: string) => document.getElementById(id)!;
const progress = el('progress'),
  progressFill = el('progress-fill'),
  raw = el('raw'),
  rawFill = el('raw-fill'),
  dust = el('dust'),
  cores = el('cores'),
  zoom = el('zoom'),
  fps = el('fps'),
  table = el('on-table'),
  toast = el('toast'),
  clock = el('clock'),
  guide = el('guide');
let last = performance.now(),
  acc = 0,
  frames = 0,
  elapsed = 0,
  hudTime = 0,
  saveTime = 0;
function frame(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (document.hidden) {
    requestAnimationFrame(frame);
    return;
  }
  acc += dt;
  frames++;
  elapsed += dt;
  hudTime += dt;
  saveTime += dt;
  while (acc >= 1 / 60) {
    if (pointerInside && !renderer.camera.dragging) {
      const p = renderer.camera.screenToWorld(pointerX, pointerY);
      sim.cursor(p.x, p.y, 1 / 60);
    }
    sim.update(1 / 60);
    acc -= 1 / 60;
  }
  renderer.camera.update(dt);
  sim.zoom = renderer.camera.zoom;
  renderer.draw(sim);
  view.draw();
  if (hudTime > 0.1) {
    hudTime = 0;
    drawer.update();
    if (lab.dialog.open) lab.update();
    completion.update();
    progress.textContent = (sim.grid.progress * 100).toFixed(1) + '%';
    progressFill.style.width = sim.grid.progress * 100 + '%';
    raw.textContent = sim.hopper.count + ' / ' + sim.hopper.capacity;
    rawFill.style.width = (sim.hopper.count / sim.hopper.capacity) * 100 + '%';
    rawFill.parentElement!.classList.toggle('full', sim.hopper.count / sim.hopper.capacity >= 0.9);
    dust.textContent = Math.floor(sim.dust).toLocaleString('vi');
    cores.textContent = String(sim.cores);
    zoom.textContent = renderer.camera.zoom.toFixed(2) + '×';
    table.textContent = sim.refinery.count + ' / 6 GEODE';
    toast.classList.toggle('visible', sim.time < toastUntil);
    clock.textContent = formatTime(sim.time);
    guide.hidden = sim.time > 45 || view.open;
  }
  if (saveTime >= 5) {
    saveTime = 0;
    persist();
  }
  if (elapsed >= 1) {
    fps.textContent = Math.round(frames / elapsed) + ' FPS';
    frames = 0;
    elapsed = 0;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
