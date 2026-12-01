// The screenshot scenes behind ?shot=play|storm|dock|over. Each one plays
// the real rules forward from a fresh world for a fixed number of ticks,
// steered by a simple autopilot — chase the nearest core, keep clear of
// drones and rocks, shoot what is close, buy a tool when the salvage
// allows it — so the frame is what a real game looks like, and the same
// seed always gives the same frame. The play scene's pilot looks far ahead
// and keeps its hull; the over scene's looks only a moment ahead, so it is
// caught out once the drones close in, as a hurried player is.
import { ARENA, TICK } from './tuning.js';
import { MOOD } from './sim.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_SHOP } from './paint.js';

const DOCK_SECONDS = 8;
const OVER_LIMIT_SECONDS = 600;
const LOOKAHEAD_PLAY = 0.8;
const LOOKAHEAD_OVER = 0.25;
const SAMPLE = 1 / 30;

/** Seconds until steering in `angle` runs the skiff into a drone or a rock. */
function timeToHit(state, angle, horizon) {
  const p = state.player;
  const speed = 300;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(ARENA.width - 30, Math.max(30, p.x + Math.cos(angle) * speed * t));
    const y = Math.min(ARENA.height - 30, Math.max(100, p.y + Math.sin(angle) * speed * t));
    for (const d of state.drones) {
      if (Math.hypot(d.x - x, d.y - y) < 46) return t;
    }
    for (const a of state.rocks) {
      if (Math.hypot(a.x - x, a.y - y) < a.r + 30) return t;
    }
  }
  return Infinity;
}

function autopilot(sim, horizon, reckless = false) {
  const state = sim.state;
  const p = state.player;
  // Nearest live core, else the open gate, else the middle of the deck.
  let target = null;
  let bestD = Infinity;
  for (const c of state.cores) {
    const dd = Math.hypot(c.x - p.x, c.y - p.y);
    if (dd < bestD) { bestD = dd; target = c; }
  }
  const tx = target ? target.x : state.gateOpen ? state.gateX : ARENA.width / 2;
  const ty = target ? target.y : state.gateOpen ? state.gateY : ARENA.height / 2;
  const distToTarget = Math.hypot(tx - p.x, ty - p.y);
  const wanted = Math.atan2(ty - p.y, tx - p.x);
  if (reckless) {
    // A hurried player: straight at the prize, no looking, no shooting.
    return { move: { x: Math.cos(wanted), y: Math.sin(wanted) }, fire: false, aimX: null, aimY: null };
  }
  // Hover over a core while the extractor charges instead of circling past it.
  if (target && distToTarget < 26) {
    return {
      move: { x: 0, y: 0 }, fire: true,
      aimX: p.x + Math.cos(p.angle) * 100, aimY: p.y + Math.sin(p.angle) * 100,
    };
  }
  // Try the wanted heading, then nearby headings; take the one hit last.
  let bestAngle = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (let off = -0.9; off <= 0.9; off += 0.3) {
    const t = timeToHit(state, wanted + off, horizon);
    if (t > bestTime) { bestTime = t; bestAngle = wanted + off; }
  }
  const move = { x: Math.cos(bestAngle), y: Math.sin(bestAngle) };
  // Fire when a drone is close and roughly ahead.
  let fire = false;
  let aimX = null, aimY = null;
  for (const d of state.drones) {
    const dd = Math.hypot(d.x - p.x, d.y - p.y);
    if (dd < 260) {
      fire = true; aimX = d.x; aimY = d.y;
      break;
    }
  }
  // Buy a shield when the salvage allows and the hull is thin; a nova when swarmed.
  if (state.credits >= 150 && state.hulls <= 2 && state.player.shield === 0) sim.buy('shield');
  const near = state.drones.filter((d) => Math.hypot(d.x - p.x, d.y - p.y) < 240).length;
  if (near >= 3 && state.belt.nova > 0) sim.useNova();
  else if (state.credits >= 200 && near >= 3 && state.belt.nova === 0) sim.buy('nova');
  return { move, fire, aimX, aimY };
}

function runFor(sim, seconds, horizon, reckless = false) {
  for (let i = 0; i < seconds / TICK; i += 1) {
    const { move, fire, aimX, aimY } = autopilot(sim, horizon, reckless);
    const events = sim.step(TICK, move, fire, aimX, aimY);
    if (events.includes('over')) return true;
  }
  return false;
}

/**
 * Play until the skiff has spent `sectorSeconds` inside `sector` (or the run
 * ends), so the captured frame is genuinely mid-sector, never the end.
 */
function runUntilSector(sim, sector, sectorSeconds, horizon, capSeconds) {
  const cap = capSeconds / TICK;
  for (let i = 0; i < cap; i += 1) {
    const { move, fire, aimX, aimY } = autopilot(sim, horizon);
    const events = sim.step(TICK, move, fire, aimX, aimY);
    if (events.includes('over')) return true;
    if (sim.state.sector === sector && sim.state.sectorT >= sectorSeconds) return false;
  }
  return false;
}

/** Put the nearest drone into a live chase for the capture. */
function forceChase(sim) {
  const state = sim.state;
  let nearest = null;
  let bestD = Infinity;
  for (const d of state.drones) {
    const dd = Math.hypot(d.x - state.player.x, d.y - state.player.y);
    if (dd < bestD) { bestD = dd; nearest = d; }
  }
  if (nearest) {
    nearest.mood = MOOD.CHASE;
    nearest.moodT = 0;
  }
}

/**
 * Set `sim` to the named scene and return the screen to draw over it.
 * Scenes: play (sector 4, mid-flare, busy), storm (sector 6, flare + nova),
 * dock (sector 1 with the shop open), over (game over with a final score).
 */
export function stageShot(name, sim) {
  const state = sim.state;
  if (name === 'over') {
    // A hurried player who never shoots and never looks: the drones catch them.
    sim.reset();
    runFor(sim, OVER_LIMIT_SECONDS, LOOKAHEAD_OVER, true);
    return { screen: SCREEN_OVER };
  }
  if (name === 'dock') {
    sim.reset();
    // Eight seconds in sector 1 only: early-game salvage, then the shop as if
    // the sector had just been cleared, with the next sector on show.
    runFor(sim, DOCK_SECONDS, LOOKAHEAD_PLAY);
    state.sector = 2;
    sim.setupSector();
    return { screen: SCREEN_SHOP };
  }
  if (name === 'storm') {
    // Jump to sector 6 with a pocket full of salvage, play into the storm,
    // then hold the frame on a live flare warning right over the skiff.
    sim.reset();
    state.credits = 480;
    state.sector = 6;
    sim.setupSector();
    sim.buy('nova');
    runUntilSector(sim, 6, 6, LOOKAHEAD_PLAY, 150);
    forceChase(sim);
    state.flareWarned = true;
    state.flareBand = state.player.y;
    state.flareT = 1.5;
    return { screen: SCREEN_PLAY };
  }
  // play: sector 4, the reactor deck, played hard and caught mid-sector.
  sim.reset();
  state.credits = 320;
  state.sector = 4;
  sim.setupSector();
  sim.buy('shield');
  runUntilSector(sim, 4, 6, LOOKAHEAD_PLAY, 150);
  forceChase(sim);
  return { screen: SCREEN_PLAY };
}
