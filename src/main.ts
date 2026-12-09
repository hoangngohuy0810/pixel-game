import { DefensePanel } from './ui/DefensePanel.ts';
import { OnboardingModal } from './ui/OnboardingModal.ts';
import './style.css';
import './station/station-screen.css';
import './ui/dashboard.css';
import { Simulation } from './core/Simulation.ts';
import { cellAt } from './world/PlanetGrid.ts';
import type { Harvester } from './entities/Harvester.ts';
import { loadGame, saveGame } from './core/SaveManager.ts';
import { MainCanvasRenderer } from './render/MainCanvasRenderer.ts';
import { RefineryView } from './station/RefineryView.ts';
import { Synth } from './audio/Synth.ts';
import { UpgradeDrawer } from './ui/UpgradeDrawer.ts';
import { SupplyPanel } from './ui/SupplyPanel.ts';
import { FleetPanel } from './ui/FleetPanel.ts';
import { TechLabModal } from './ui/TechLabModal.ts';
import { CompletionModal, formatTime } from './ui/CompletionModal.ts';
const sim = loadGame() ?? new Simulation(crypto.getRandomValues(new Uint32Array(1))[0]);
const renderer = new MainCanvasRenderer(document.querySelector<HTMLCanvasElement>('#world')!),
  audio = new Synth();
document.querySelector('#app')!.innerHTML = `
<header><div class="planet-info"><span>LỤC ĐỊA KHOÁNG</span><small>SECTOR 01 · 64×64</small></div><div class="progress-area"><label>ĐÃ KHAI THÁC <output id="progress">0.0%</output></label><div class="progress-track"><div id="progress-fill"></div><i class="track-tick" style="left:25%"></i><i class="track-tick" style="left:50%"></i><i class="track-tick" style="left:75%"></i></div><div class="milestones" aria-label="Cột mốc hành tinh"><span data-milestone="0"><b>25%</b> +1 máy</span><span data-milestone="1"><b>50%</b> ×1,5 bay về</span><span data-milestone="2"><b>75%</b> Siêu cộng hưởng</span></div></div><div class="header-stats"><div class="currency"><small>BỤI NĂNG LƯỢNG</small><b id="dust">0</b></div><div class="currency"><small>LÕI TINH KHIẾT</small><b id="cores">0</b></div><button id="sound" aria-label="Bật tắt âm thanh">ÂM BẬT</button></div></header>
<div class="sector-tag"><span class="live-dot"></span> RADAR <span> / </span> LỤC ĐỊA CHƯA KHẢO SÁT <span> / </span> <time id="clock">00:00</time></div>
<div id="guide" class="guide"><b>ĐIỀU KHIỂN</b><span>Chuột phải: cờ · Chuột trái: kéo</span></div>
<section id="chamber" class="chamber" aria-label="Khoang trạm góc nhìn thứ nhất" hidden><div class="chamber-surface"><canvas id="refinery" width="1280" height="960" aria-label="Chạm khay thô bên trái hoặc nhấn E để lấy đá; chạm đá hoặc giữ và vuốt búa để đập"></canvas></div><div class="station-hud"><div class="station-title"><small>TRẠM 01 / GÓC NHÌN THỨ NHẤT</small><h2>Bàn tách khoáng</h2></div><div class="station-counter"><small>KHO THÔ</small><b id="station-stock">0 / 5</b></div><div class="station-counter"><small>BỤI NĂNG LƯỢNG</small><b id="station-dust">0</b></div><div class="station-counter"><small>LÕI TINH KHIẾT</small><b id="station-cores">0</b></div><button id="close-chamber">← BẢN ĐỒ</button></div><div class="station-bottom"><p id="bench-help">Chạm khay thô bên trái để lấy đá. Chạm đá hoặc giữ và vuốt búa để đập vỏ.</p><div class="bench-readouts"><span id="bench-combo">COMBO 0 / 10</span><div class="chamber-status"><span id="work-mode">THAO TÁC THỦ CÔNG</span><span id="on-table">0 / 6 GEODE</span></div></div></div></section>
<div class="mineral-legend"><span class="radar-station">TRẠM</span><span class="radar-machine">MÁY</span><span class="dust-dot">BỤI</span><span class="stone-dot">ĐÁ</span><span class="heavy-dot">HEAVY CORE</span><span class="zero-dot">ZERO-G</span><span class="node-dot">CỘNG HƯỞNG</span></div>
<div id="toast" role="status"></div>
<footer><button id="enter-chamber" class="primary">Khoang tinh luyện <kbd>SPACE</kbd></button><div class="hopper"><label>KHO THÔ <b id="raw">0 / 5</b></label><div class="hopper-track"><div id="raw-fill"></div></div></div><button id="fleet">Đội máy · 1</button><div class="controls">Chuột phải đặt cờ · Cuộn để zoom<br>Giữ chuột trái để kéo bản đồ</div><button id="recenter" title="Đưa camera về trạm" aria-label="Đưa camera về trạm">⌖</button><button id="zoom-out" class="touch-zoom" aria-label="Thu nhỏ">−</button><button id="zoom-in" class="touch-zoom" aria-label="Phóng to">+</button><span id="zoom">1.20×</span><output id="fps">60 FPS</output></footer>
<div class="save-status"><span id="save-state">TỰ ĐỘNG LƯU</span> <button class="restart">CHƠI LẠI</button></div>`;
const drawer = new UpgradeDrawer(sim);
const fleet = new FleetPanel(sim);
const view = new RefineryView(
  document.querySelector<HTMLCanvasElement>('#refinery')!,
  sim,
  renderer.buffer.canvas,
);
const lab = new TechLabModal(sim),
  completion = new CompletionModal(sim);
const onboarding = new OnboardingModal(sim, persist, () => {
  supply.cancel();
  view.pointer = false;
  view.lastX = -1;
  pointerInside = false;
  cancelMapGesture();
});
// The persistent 100% card replaces the old automatic completion popup.
completion.shown = true;
const defense = new DefensePanel(sim, () => view.open, persist);
let restarting = false;
completion.onRestart = () => {
  restarting = true;
};
if (import.meta.env.DEV)
  Object.assign(window, {
    __core: {
      sim,
      renderer,
      view,
      audio,
      drawer,
      lab,
      completion,
      defense,
      save: () => saveGame(sim),
    },
  });
let toastUntil = 0;
sim.onEvent = (name, value) => {
  onboarding.event(name, value);
  view.onFeedback(name, value);
  if (name === 'deposit') {
    // Wallet was already credited by the simulation: update on the same frame as tray feedback.
    document.getElementById('station-dust')!.textContent = Math.floor(sim.dust).toLocaleString(
      'vi',
    );
    document.getElementById('dust')!.textContent = Math.floor(sim.dust).toLocaleString('vi');
  }
  audio.play(name, value);
  if (name === 'overload') {
    document.querySelector('#toast')!.textContent = 'QUÁ TẢI · +50% TỐC ĐỘ ĐÀO TRONG 15 GIÂY';
    toastUntil = sim.time + 4;
  }
};
const supply = new SupplyPanel(sim, {
  station: () => view.open,
  openBench: () => setScreen(true),
  locate: (machine) => {
    setScreen(false);
    drawer.open = false;
    drawer.layout();
    fleet.setOpen(false);
    layout();
    locateMachine(machine);
  },
  canAssist: (id) => sim.canAssistHarvester(id),
  assist: (id) => {
    sim.assistHarvester(id);
  },
  stop: () => {
    sim.assistHarvester(null);
  },
  canDispatch: (id) => sim.canDispatchEarly(id),
  dispatch: (id) => {
    sim.dispatchEarly(id);
  },
});
let drawerBeforeChamber = drawer.open;
function layout(): void {
  document.body.classList.toggle('chamber-open', view.open);
  document.body.classList.toggle('station-screen', view.open);
  view.fit();
  // Map panels must be visible before measuring the camera viewport.
  if (view.open) return;
  const camera = renderer.camera;
  const left = fleet.open && innerWidth > 1100 ? fleet.root.getBoundingClientRect().right + 20 : 24;
  const right =
    drawer.open && innerWidth > 850
      ? drawer.root.getBoundingClientRect().left - 20
      : innerWidth - 24;
  camera.left = innerWidth <= 700 ? 14 : left;
  camera.top = innerWidth <= 700 ? 174 : innerHeight <= 650 ? 124 : 134;
  camera.width = Math.max(160, right - camera.left);
  camera.height = Math.max(
    120,
    innerHeight - (innerWidth <= 700 ? 216 : innerHeight < 760 ? 128 : 164) - camera.top,
  );
  camera.constrain();
  document.querySelector('#guide span')!.textContent = matchMedia('(pointer: coarse)').matches
    ? 'Chạm đặt cờ · Giữ và kéo map'
    : 'Chuột phải: cờ · Chuột trái: kéo';
}
drawer.onLayout = () => {
  if (drawer.open && innerWidth <= 1100) fleet.setOpen(false);
  layout();
  renderer.fitMap(sim.grid);
};
fleet.onLayout = layout;
fleet.onOpen = () => {
  if (innerWidth <= 1100) {
    drawer.open = false;
    drawer.layout();
    layout();
  }
};
fleet.onRefine = () => setScreen(true);
function locateMachine(machine: Harvester): void {
  if (innerWidth <= 1100) fleet.setOpen(false);
  renderer.camera.reset();
  renderer.camera.x = machine.x;
  renderer.camera.y = machine.y;
  renderer.camera.zoom = renderer.camera.targetZoom = 1;
  renderer.camera.constrain();
}
fleet.onLocate = locateMachine;
layout();
renderer.fitMap(sim.grid);
function setScreen(station: boolean): void {
  supply.cancel();
  if (view.open === station) return;
  if (station) {
    drawerBeforeChamber = drawer.open;
    drawer.open = false;
  } else drawer.open = drawerBeforeChamber && innerWidth > 850;
  drawer.layout();
  view.open = station;
  view.pointer = false;
  view.lastX = -1;
  document.querySelector<HTMLElement>('#chamber')!.hidden = !station;
  renderer.canvas.hidden = station;
  renderer.camera.dragging = false;
  pointerInside = false;
  cancelMapGesture();
  layout();
}
function toggleChamber(): void {
  setScreen(!view.open);
}
document.querySelector('#enter-chamber')!.addEventListener('click', toggleChamber);
document.querySelector('#close-chamber')!.addEventListener('click', toggleChamber);
document.querySelector('#sound')!.addEventListener('click', (e) => {
  (e.currentTarget as HTMLElement).textContent = audio.toggle() ? 'ÂM BẬT' : 'ÂM TẮT';
});
document.querySelector('#recenter')!.addEventListener('click', () => {
  layout();
  renderer.fitMap(sim.grid);
});
for (const [id, delta] of [
  ['zoom-in', -200],
  ['zoom-out', 200],
] as const)
  document
    .getElementById(id)!
    .addEventListener('click', () =>
      renderer.camera.zoomAt(renderer.camera.centerX, renderer.camera.centerY, delta),
    );
document.addEventListener('pointerdown', () => audio.unlock(), { once: true });
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (view.open && e.code === 'KeyE' && !e.repeat) {
    e.preventDefault();
    sim.refinery.loadBatch(sim);
  }
  const interactive =
    e.target instanceof HTMLElement &&
    e.target.closest('button, input, textarea, select, a, summary, [contenteditable="true"]');
  if (e.code === 'Space' && !e.repeat && !interactive) {
    e.preventDefault();
    audio.unlock();
    toggleChamber();
  }
  if (e.code === 'Escape' && view.open) toggleChamber();
});
let panPending = false,
  panPointer = -1;
let pressX = 0,
  pressY = 0;
let dragX = 0,
  dragY = 0,
  pointerX = 0,
  pointerY = 0,
  pointerInside = false;
function cancelMapGesture(): void {
  panPending = false;
  panPointer = -1;
  renderer.camera.dragging = false;
  renderer.canvas.classList.remove('panning');
}
function placeFlag(x: number, y: number): void {
  const p = renderer.camera.screenToWorld(x, y),
    i = cellAt(p.x, p.y);
  if (i >= 0 && sim.grid.original[i]) sim.beacon.set(p.x, p.y);
}
function tapMap(x: number, y: number, touch: boolean): void {
  if (renderer.radar.hitStation(x, y)) {
    toggleChamber();
    return;
  }
  const contact = renderer.radar.hitHarvester(x, y);
  if (contact) {
    locateMachine(contact);
    return;
  }
  const p = renderer.camera.screenToWorld(x, y);
  sim.cursor(p.x, p.y, 0);
  if (touch) placeFlag(x, y);
}
renderer.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
renderer.canvas.addEventListener(
  'wheel',
  (e) => {
    if (!renderer.camera.containsScreenPoint(e.clientX, e.clientY)) return;
    e.preventDefault();
    renderer.camera.zoomAt(e.clientX, e.clientY, e.deltaY);
  },
  { passive: false },
);
renderer.canvas.addEventListener('pointerdown', (e) => {
  if (!renderer.camera.containsScreenPoint(e.clientX, e.clientY)) return;
  if (e.pointerType !== 'touch' && e.button === 2) {
    e.preventDefault();
    placeFlag(e.clientX, e.clientY);
    return;
  }
  if (e.button !== 0 || panPending) return;
  e.preventDefault();
  panPending = true;
  panPointer = e.pointerId;
  dragX = pressX = e.clientX;
  dragY = pressY = e.clientY;
  renderer.camera.vx = renderer.camera.vy = 0;
  renderer.camera.zooming = false;
  renderer.camera.targetZoom = renderer.camera.zoom;
  renderer.canvas.setPointerCapture(e.pointerId);
});
renderer.canvas.addEventListener('pointermove', (e) => {
  pointerX = e.clientX;
  pointerY = e.clientY;
  pointerInside = renderer.camera.containsScreenPoint(e.clientX, e.clientY);
  if (
    panPending &&
    e.pointerId === panPointer &&
    Math.hypot(e.clientX - pressX, e.clientY - pressY) > 6
  ) {
    renderer.camera.dragging = true;
    renderer.canvas.classList.add('panning');
  }
  if (renderer.camera.dragging && e.pointerId === panPointer) {
    renderer.camera.pan(e.clientX - dragX, e.clientY - dragY);
    dragX = e.clientX;
    dragY = e.clientY;
  }
});
renderer.canvas.addEventListener('pointerleave', () => {
  pointerInside = false;
});
renderer.canvas.addEventListener('pointerup', (e) => {
  if (!panPending || e.pointerId !== panPointer || e.button !== 0) return;
  const tapped =
    !renderer.camera.dragging && renderer.camera.containsScreenPoint(e.clientX, e.clientY);
  cancelMapGesture();
  if (tapped) tapMap(e.clientX, e.clientY, e.pointerType === 'touch');
});
renderer.canvas.addEventListener('pointercancel', () => {
  cancelMapGesture();
  pointerInside = false;
});
renderer.canvas.addEventListener('lostpointercapture', (e) => {
  if (e.pointerId === panPointer) cancelMapGesture();
});
addEventListener('resize', () => {
  renderer.resize();
  if (innerWidth <= 1100 && fleet.open && drawer.open) fleet.setOpen(false);
  layout();
  renderer.fitMap(sim.grid);
});
function persist(): void {
  if (restarting) return;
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
  defense.update();
  if (!sim.pirates.active) onboarding.update();
  if (onboarding.blocking && !sim.pirates.active) {
    acc = 0;
    requestAnimationFrame(frame);
    return;
  }
  acc += dt;
  frames++;
  elapsed += dt;
  hudTime += dt;
  saveTime += dt;
  while (acc >= 1 / 60) {
    if (!view.open && pointerInside && !panPending && !renderer.camera.dragging) {
      const p = renderer.camera.screenToWorld(pointerX, pointerY);
      sim.cursor(p.x, p.y, 1 / 60);
    }
    supply.tick(1 / 60);
    sim.update(1 / 60);
    for (const event of sim.pirates.drainEvents()) {
      renderer.defense.handleEvent(event, sim);
      audio.play(event.type, event.amount ?? 0);
    }
    acc -= 1 / 60;
    if (onboarding.blocking && !sim.pirates.active) {
      acc = 0;
      break;
    }
  }
  renderer.camera.update(dt);
  sim.zoom = renderer.camera.zoom;
  if (view.open) {
    renderer.flushTerrain(sim);
    view.draw();
  } else renderer.draw(sim);
  if (hudTime > 0.1) {
    hudTime = 0;
    drawer.update();
    fleet.update();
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
    el('station-stock').textContent = sim.hopper.count + ' / ' + sim.hopper.capacity;
    el('station-dust').textContent = Math.floor(sim.dust).toLocaleString('vi');
    el('station-cores').textContent = String(sim.cores);
    el('bench-combo').textContent =
      'COMBO ' +
      sim.refinery.combo +
      ' / 10' +
      (sim.overload > 0 ? ' · +50% ' + Math.ceil(sim.overload) + 's' : '');
    el('work-mode').textContent =
      sim.refinery.autoRate > 0 ? 'CẤP LIỆU VÀ ĐẬP TỰ ĐỘNG' : 'THỦ CÔNG · CHƯA LẮP MÁY NGHIỀN';
    supply.update();
    defense.update();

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
