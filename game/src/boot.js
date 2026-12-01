// Starlight Salvage — the browser shell: fixed-step loop, screens, input
// wiring, sound cues and the ?shot= staging hook the screenshots are taken
// from. The simulation and the painter do the work; this file only drives them.
import { ARENA, BEST_KEY, TICK } from './tuning.js';
import { mulberry32 } from './rng.js';
import { createSound } from './sound.js';
import { createControls } from './controls.js';
import { createSim } from './sim.js';
import { draw, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SHOP, SCREEN_TITLE } from './paint.js';
import { stageShot } from './staging.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = ARENA.width;
canvas.height = ARENA.height;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1');
const shot = params.get('shot');
const rnd = mulberry32(seed * 2654435761);
const sound = createSound();
const controls = createControls(canvas);
const sim = createSim(rnd);
const state = sim.state;

let screen = SCREEN_TITLE;
let best = 0;
try { best = Number(localStorage.getItem(BEST_KEY) || '0'); } catch { best = 0; }
sim.loadBest(best);

function saveBest() {
  if (state.score > best) {
    best = state.score;
    try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* private mode */ }
    sim.loadBest(best);
  }
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function react(events) {
  if (events.includes('shoot')) sound.shoot();
  if (events.includes('core')) sound.pickup(state.combo);
  if (events.includes('drone-down')) sound.droneDown();
  if (events.includes('hit')) sound.hit();
  if (events.includes('gate-open')) sound.gate();
  if (events.includes('buy')) sound.buy();
  if (events.includes('denied')) sound.denied();
  if (events.includes('nova')) sound.droneDown();
  if (events.includes('flare-warn')) sound.flare();
  if (events.includes('flare-hit')) sound.hit();
  if (events.includes('sector-clear')) {
    sound.sectorClear();
    if (state.won || events.includes('over')) {
      screen = SCREEN_OVER;
      saveBest();
      announce(`Game over. Final score ${state.score}.`);
    } else {
      screen = SCREEN_SHOP;
      announce(`Sector clear. Score ${state.score}. Shop open.`);
    }
  }
  if (events.includes('over') && !events.includes('sector-clear')) {
    sound.over();
    screen = SCREEN_OVER;
    saveBest();
    announce(`Game over. Final score ${state.score}.`);
  }
}

function readMove() {
  const k = controls.keys;
  const x = (k.has('ArrowRight') || k.has('d') ? 1 : 0) - (k.has('ArrowLeft') || k.has('a') ? 1 : 0);
  const y = (k.has('ArrowDown') || k.has('s') ? 1 : 0) - (k.has('ArrowUp') || k.has('w') ? 1 : 0);
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len };
}

function buyKey(name) {
  const map = { 1: 'shield', 2: 'magnet', 3: 'nova', 4: 'decoy' };
  const id = map[name];
  if (!id) return;
  if (id === 'nova' && state.belt.nova > 0) react(sim.useNova());
  else if (id === 'decoy' && state.belt.decoy > 0) react(sim.dropDecoy());
  else react(sim.buy(id));
}

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  sound.unlock();

  if (screen === SCREEN_TITLE) {
    if (controls.tapped('Enter') || controls.mouseTapped) {
      sim.reset();
      screen = SCREEN_PLAY;
      announce('Sector 1: Docking Bay. Collect 3 cores to open the warp gate.');
    }
  } else if (screen === SCREEN_SHOP) {
    for (const n of ['1', '2', '3', '4']) if (controls.tapped(n)) buyKey(n);
    if (controls.tapped('Enter') || controls.mouseTapped) {
      screen = SCREEN_PLAY;
      announce(`Sector ${state.sector}. Collect 3 cores to open the warp gate.`);
    }
  } else if (screen === SCREEN_OVER) {
    if (controls.tapped('r') || controls.tapped('R') || controls.tapped('Enter')) {
      sim.reset();
      screen = SCREEN_PLAY;
    }
  } else if (screen === SCREEN_PAUSED) {
    if (controls.tapped('p') || controls.tapped('P') || controls.tapped('Escape')) {
      screen = SCREEN_PLAY;
    }
    if (controls.tapped('r') || controls.tapped('R')) {
      sim.reset();
      screen = SCREEN_PLAY;
    }
  } else {
    if (controls.tapped('p') || controls.tapped('P') || controls.tapped('Escape')) {
      screen = SCREEN_PAUSED;
      announce('Paused. Press P to resume.');
    }
    for (const n of ['1', '2', '3', '4']) if (controls.tapped(n)) buyKey(n);
    if (controls.tapped('m') || controls.tapped('M')) sound.toggleMute();
    acc += dt;
    while (acc >= TICK) {
      const move = readMove();
      const firing = controls.keys.has('Space') || controls.mouseDown;
      const aim = controls.aim.inside ? { x: controls.aim.x, y: controls.aim.y } : { x: null, y: null };
      const events = sim.step(TICK, move, firing, aim.x, aim.y);
      react(events);
      acc -= TICK;
      if (screen !== SCREEN_PLAY) break;
    }
  }

  draw(ctx, screen, state, sim.economy());
  controls.endFrame();
  requestAnimationFrame(frame);
}

// Staged screenshot mode: run the scene synchronously before the first paint,
// so a headless screenshot captures the finished frame with no waiting.
if (shot) {
  const staged = stageShot(shot, sim);
  screen = staged.screen;
  if (screen === SCREEN_OVER) saveBest();
  draw(ctx, screen, state, sim.economy());
} else {
  // Title screen over a live demo deck: idle drones drift behind the menu.
  sim.reset();
  requestAnimationFrame(frame);
}
