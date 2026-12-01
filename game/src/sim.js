// Starlight Salvage — the rules, with no drawing and no browser in it.
// step() advances one fixed tick and returns a list of event names, so the
// shell can play sounds and change screens without the rules knowing about
// either. Entities live in plain arrays; a dead one is filtered out at the
// end of its update, which keeps every list short and the code easy to read.
import {
  ALERT, ARENA, BELT, CORES_NEEDED, COMBO_WINDOW, CREW, EXTRACT_SECONDS,
  FLARE, GATE_R, HULLS, HUD_TOP, LAMP, MAX_MULT, MINE, NOISE, POINTS,
  ROCK, SALVAGE, SECTORS, SKIFF, WALL,
} from './tuning.js';
import { between, clamp, distSq } from './rng.js';

// Drone alert states, as small strings the WATCH panel prints directly.
export const MOOD = { PATROL: 'patrol', HUNT: 'hunt', CHASE: 'chase', SEARCH: 'search', DAZED: 'dazed' };
export const MOOD_LABEL = {
  patrol: 'PATROL', hunt: 'INVESTIGATING', chase: 'CHASING', search: 'SEARCHING', dazed: 'STUNNED',
};

function touching(ax, ay, ar, bx, by, br) {
  const dx = ax - bx, dy = ay - by, r = ar + br;
  return dx * dx + dy * dy < r * r;
}

export function createSim(rnd) {
  const state = {
    player: {
      x: ARENA.width / 2, y: ARENA.height - 120, vx: 0, vy: 0,
      angle: -Math.PI / 2, grace: 0, shotTimer: 0, shield: 0, magnet: 0,
    },
    drones: [], bolts: [], cores: [], rocks: [], mines: [],
    sparks: [], floats: [],
    sector: 1, score: 0, credits: 0, spent: 0, earned: 0,
    hulls: HULLS, coresGot: 0, gateOpen: false,
    gateX: 1180, gateY: 590, won: false,
    combo: 0, mult: 1, comboT: 0, kills: 0, shots: 0, hits: 0,
    elapsed: 0, sectorT: 0, wave: 1, spawnT: 2, flareT: 0,
    flare: 0, flareBand: 0, flareWarned: false,
    decoy: null, decoyT: 0, novaT: 0, shake: 0,
    ticker: '', tickerT: 0, best: 0,
    belt: { shield: 0, magnet: 0, nova: 0, decoy: 0 },
    sectorStartScore: 0,
  };

  let nameCounter = 0;
  function crewName(kind) {
    nameCounter += 1;
    const letter = String.fromCharCode(65 + ((nameCounter - 1) % 26));
    const prefix = kind === 'drifter' ? 'D' : kind === 'stinger' ? 'K' : 'S';
    return `${prefix}-${nameCounter}${letter}`;
  }

  function spark(x, y, colour, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = rnd() * Math.PI * 2;
      const s = between(rnd, speed * 0.3, speed);
      state.sparks.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: between(rnd, 0.4, 0.9), colour, size: between(rnd, 2, 4),
      });
    }
  }
  function floatText(x, y, text, colour) {
    state.floats.push({ x, y, life: 1.1, text, colour });
  }
  function say(text, seconds = 3) {
    state.ticker = text;
    state.tickerT = seconds;
  }

  // A noise at (x, y) pulls every patrolling or hunting drone over to look.
  function broadcastNoise(x, y, radius) {
    for (const d of state.drones) {
      if (d.mood === MOOD.CHASE || d.mood === MOOD.DAZED) continue;
      if (distSq(d.x, d.y, x, y) < radius * radius) {
        d.mood = MOOD.HUNT;
        d.moodT = 0;
        d.tx = x; d.ty = y;
      }
    }
  }

  function award(base, x, y) {
    const gained = base * state.mult;
    state.score += gained;
    state.combo += 1;
    state.comboT = COMBO_WINDOW;
    state.mult = Math.min(1 + Math.floor(state.combo / 4), MAX_MULT);
    floatText(x, y, `+${gained}`, '#f2c94c');
    return gained;
  }

  function addDrone(kind, x, y) {
    const spec = CREW[kind];
    state.drones.push({
      kind, x, y, vx: 0, vy: 0, hp: spec.hp, mood: MOOD.PATROL, moodT: 0,
      tx: x, ty: y, lx: x, ly: y, shotT: between(rnd, 1, 2),
      seed: rnd() * Math.PI * 2, name: crewName(kind),
    });
  }
  function addRock() {
    const r = between(rnd, ROCK.minR, ROCK.maxR);
    const ang = rnd() * Math.PI * 2;
    state.rocks.push({
      x: between(rnd, WALL + r, ARENA.width - WALL - r),
      y: between(rnd, HUD_TOP + r, ARENA.height - WALL - r),
      vx: Math.cos(ang) * ROCK.speed, vy: Math.sin(ang) * ROCK.speed,
      r, spin: between(rnd, -1, 1), angle: rnd() * Math.PI * 2,
    });
  }
  function addMine() {
    state.mines.push({
      x: between(rnd, 120, ARENA.width - 120),
      y: between(rnd, HUD_TOP + 60, ARENA.height - 120),
      fuse: 0, blink: rnd() * Math.PI * 2,
    });
  }
  function addCore(x, y) {
    state.cores.push({ x, y, bob: rnd() * Math.PI * 2, charge: 0 });
  }
  function shootBolt(x, y, angle, friendly) {
    state.bolts.push({
      x, y,
      vx: Math.cos(angle) * SKIFF.boltSpeed, vy: Math.sin(angle) * SKIFF.boltSpeed,
      friendly, life: 1.4,
    });
  }

  function sectorDef() { return SECTORS[state.sector - 1]; }

  function setupSector() {
    const def = sectorDef();
    state.drones = [];
    state.bolts = [];
    state.cores = [];
    state.rocks = [];
    state.mines = [];
    state.sparks = [];
    const p = state.player;
    p.x = ARENA.width / 2; p.y = ARENA.height - 120;
    p.vx = 0; p.vy = 0; p.grace = 2; p.shotTimer = 0;
    state.coresGot = 0;
    state.gateOpen = false;
    state.sectorT = 0;
    state.wave = 1;
    state.spawnT = 2.5;
    state.flare = 0;
    state.flareWarned = false;
    state.flareT = def.flareGap > 0 ? def.flareGap : 9999;
    state.flareBand = ARENA.height / 2;
    state.decoy = null;
    state.decoyT = 0;
    state.novaT = 0;
    state.sectorStartScore = state.score;
    // Five cores across the room centres: three to open the gate, two bonus.
    def.rooms.forEach((room, i) => {
      addCore(
        clamp(room.x + room.w / 2 + between(rnd, -70, 70), 80, ARENA.width - 80),
        clamp(room.y + room.h / 2 + between(rnd, -50, 50), HUD_TOP + 40, ARENA.height - 80),
      );
      void i;
    });
    for (const [kind, n] of Object.entries(def.crew)) {
      for (let i = 0; i < n; i += 1) {
        addDrone(kind, between(rnd, 120, ARENA.width - 120), between(rnd, HUD_TOP + 60, ARENA.height * 0.55));
      }
    }
    for (let i = 0; i < def.rocks; i += 1) addRock();
    for (let i = 0; i < def.mines; i += 1) addMine();
    state.gateX = 1180;
    state.gateY = 590;
    say(`${def.name} — collect ${CORES_NEEDED} cores to open the warp gate`, 4);
  }

  function reset() {
    state.sector = 1;
    state.score = 0;
    state.credits = 60;
    state.spent = 0;
    state.earned = 0;
    state.hulls = HULLS;
    state.combo = 0;
    state.mult = 1;
    state.comboT = 0;
    state.kills = 0;
    state.shots = 0;
    state.hits = 0;
    state.elapsed = 0;
    state.won = false;
    state.belt = { shield: 0, magnet: 0, nova: 0, decoy: 0 };
    state.shake = 0;
    state.novaT = 0;
    nameCounter = 0;
    setupSector();
  }

  function nextSector() {
    state.sector += 1;
    if (state.sector > SECTORS.length) return false;
    setupSector();
    return true;
  }

  // One hit on the skiff: a shield eats it, otherwise a hull is lost.
  // Returns the events the hit caused (possibly including 'over').
  function damageSkiff(events) {
    const p = state.player;
    if (p.grace > 0) return events;
    if (p.shield > 0) {
      p.shield -= 1;
      p.grace = 1.2;
      spark(p.x, p.y, '#4fc3f7', 14, 200);
      say('SHIELD absorbed the hit!', 2);
      return [...events, 'hit'];
    }
    state.hulls -= 1;
    state.combo = 0;
    state.mult = 1;
    p.grace = SKIFF.grace;
    state.shake = 0.5;
    spark(p.x, p.y, '#e5534b', 22, 260);
    broadcastNoise(p.x, p.y, NOISE.blast);
    say(state.hulls > 0 ? `HULL BREACH — ${state.hulls} ${state.hulls === 1 ? 'hull' : 'hulls'} left` : 'SKIFF DESTROYED', 3);
    if (state.hulls <= 0) return [...events, 'hit', 'over'];
    return [...events, 'hit'];
  }

  function downDrone(d, events, byNova) {
    const spec = CREW[d.kind];
    state.kills += 1;
    const gained = award(spec.points, d.x, d.y);
    state.credits += SALVAGE.drone;
    state.earned += SALVAGE.drone;
    spark(d.x, d.y, spec.colour, 18, 240);
    if (!byNova) say(`${d.name} down — +${gained} pts`, 1.5);
    return [...events, 'drone-down'];
  }

  // Can this drone see the skiff right now? Close is always seen; further out
  // it needs the lamp pool — dark corners really do hide you.
  function droneSees(d) {
    const p = state.player;
    const dd = Math.sqrt(distSq(d.x, d.y, p.x, p.y));
    const spec = CREW[d.kind];
    if (dd < LAMP.close) return true;
    if (dd > spec.sight) return false;
    return dd < LAMP.pool;
  }

  function steer(d, tx, ty, speed, dt) {
    const dx = tx - d.x, dy = ty - d.y;
    const dd = Math.sqrt(dx * dx + dy * dy) || 1;
    d.vx = (dx / dd) * speed;
    d.vy = (dy / dd) * speed;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
  }

  function stepDrone(d, dt, events) {
    const p = state.player;
    const spec = CREW[d.kind];
    d.moodT += dt;
    if (d.mood === MOOD.DAZED) {
      if (d.moodT > 1.6) { d.mood = MOOD.SEARCH; d.moodT = 0; }
      return events;
    }
    if (d.mood === MOOD.PATROL) {
      if (droneSees(d)) {
        d.mood = MOOD.CHASE; d.moodT = 0;
        say(`${d.name} spotted the skiff!`, 2);
      } else if (distSq(d.x, d.y, d.tx, d.ty) < 900 || d.moodT > 6) {
        d.tx = between(rnd, 100, ARENA.width - 100);
        d.ty = between(rnd, HUD_TOP + 50, ARENA.height - 100);
        d.moodT = 0;
      } else {
        steer(d, d.tx, d.ty, spec.speed * 0.55, dt);
      }
    } else if (d.mood === MOOD.HUNT) {
      if (droneSees(d)) { d.mood = MOOD.CHASE; d.moodT = 0; }
      else if (distSq(d.x, d.y, d.tx, d.ty) < 676 || d.moodT > 5) {
        d.mood = MOOD.SEARCH; d.moodT = 0;
        d.lx = d.tx; d.ly = d.ty;
      } else {
        steer(d, d.tx, d.ty, spec.speed * 0.9, dt);
      }
    } else if (d.mood === MOOD.CHASE) {
      if (!droneSees(d) && d.moodT > 1.2) {
        d.mood = MOOD.SEARCH; d.moodT = 0;
        d.lx = p.x; d.ly = p.y;
      } else {
        steer(d, p.x, p.y, spec.speed, dt);
        if (d.kind === 'spitter') {
          d.shotT -= dt;
          if (d.shotT <= 0 && distSq(d.x, d.y, p.x, p.y) < 420 * 420) {
            d.shotT = 1.2;
            shootBolt(d.x, d.y, Math.atan2(p.y - d.y, p.x - d.x), false);
          }
        }
      }
    } else if (d.mood === MOOD.SEARCH) {
      if (droneSees(d)) { d.mood = MOOD.CHASE; d.moodT = 0; }
      else {
        const a = d.seed + d.moodT * 1.4;
        steer(d, d.lx + Math.cos(a) * 90, d.ly + Math.sin(a) * 90, spec.speed * 0.7, dt);
        if (d.moodT > 5) { d.mood = MOOD.PATROL; d.moodT = 0; }
      }
    }
    d.x = clamp(d.x, WALL, ARENA.width - WALL);
    d.y = clamp(d.y, HUD_TOP, ARENA.height - WALL);
    if (touching(d.x, d.y, spec.r, p.x, p.y, SKIFF.radius)) {
      events = damageSkiff(events);
    }
    return events;
  }

  function buy(toolId) {
    const tool = BELT.find((t) => t.id === toolId);
    if (!tool) return ['denied'];
    if (state.credits < tool.cost) {
      say(`Need ${tool.cost}cr for ${tool.name} — you have ${state.credits}cr`, 2);
      return ['denied'];
    }
    state.credits -= tool.cost;
    state.spent += tool.cost;
    const p = state.player;
    if (toolId === 'shield') p.shield += 1;
    else if (toolId === 'magnet') p.magnet = 12;
    else if (toolId === 'nova') state.belt.nova += 1;
    else if (toolId === 'decoy') state.belt.decoy += 1;
    say(`${tool.name} bought for ${tool.cost}cr`, 2);
    return ['buy'];
  }

  function useNova() {
    if (state.belt.nova <= 0) return ['denied'];
    state.belt.nova -= 1;
    state.novaT = 0.45;
    state.shake = 0.4;
    const p = state.player;
    spark(p.x, p.y, '#ffb199', 30, 420);
    broadcastNoise(p.x, p.y, NOISE.blast);
    let events = ['nova'];
    for (const d of [...state.drones]) {
      if (distSq(d.x, d.y, p.x, p.y) < 420 * 420) {
        state.drones = state.drones.filter((x) => x !== d);
        events = downDrone(d, events, true);
      }
    }
    return events;
  }

  function dropDecoy() {
    if (state.belt.decoy <= 0) return ['denied'];
    state.belt.decoy -= 1;
    const p = state.player;
    state.decoy = { x: p.x, y: p.y };
    state.decoyT = 8;
    for (const d of state.drones) {
      d.mood = MOOD.HUNT;
      d.moodT = 0;
      d.tx = state.decoy.x;
      d.ty = state.decoy.y;
    }
    say('FLARE DECOY burning — drones are leaving their posts!', 3);
    return ['decoy'];
  }

  function step(dt, move, firing, aimX, aimY) {
    let events = [];
    const p = state.player;
    state.elapsed += dt;
    state.sectorT += dt;
    if (state.tickerT > 0) state.tickerT -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.novaT > 0) state.novaT -= dt;
    if (state.comboT > 0) {
      state.comboT -= dt;
      if (state.comboT <= 0) { state.combo = 0; state.mult = 1; }
    }
    if (p.grace > 0) p.grace -= dt;
    if (p.shotTimer > 0) p.shotTimer -= dt;
    if (p.magnet > 0) p.magnet -= dt;
    if (state.decoyT > 0) {
      state.decoyT -= dt;
      if (state.decoyT <= 0) state.decoy = null;
    }

    // --- the skiff: thrust, drag, walls ---
    p.vx += move.x * SKIFF.thrust * dt;
    p.vy += move.y * SKIFF.thrust * dt;
    const drag = Math.exp(-SKIFF.drag * dt);
    p.vx *= drag;
    p.vy *= drag;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > SKIFF.topSpeed) {
      p.vx = (p.vx / speed) * SKIFF.topSpeed;
      p.vy = (p.vy / speed) * SKIFF.topSpeed;
    }
    p.x = clamp(p.x + p.vx * dt, WALL + SKIFF.radius, ARENA.width - WALL - SKIFF.radius);
    p.y = clamp(p.y + p.vy * dt, HUD_TOP + SKIFF.radius, ARENA.height - WALL - SKIFF.radius);
    if (move.x !== 0 || move.y !== 0) {
      p.angle = Math.atan2(p.vy, p.vx);
      if (rnd() < 0.35) broadcastNoise(p.x, p.y, NOISE.thrust);
    }
    if (aimX !== null && aimY !== null) {
      p.angle = Math.atan2(aimY - p.y, aimX - p.x);
    }

    // --- firing ---
    if (firing && p.shotTimer <= 0) {
      p.shotTimer = SKIFF.shotGap;
      state.shots += 1;
      shootBolt(p.x + Math.cos(p.angle) * 24, p.y + Math.sin(p.angle) * 24, p.angle, true);
      broadcastNoise(p.x, p.y, NOISE.shot);
      events.push('shoot');
    }

    // --- solar flares: warning, then a hot band sweeps the deck ---
    const def = sectorDef();
    if (def.flareGap > 0) {
      state.flareT -= dt;
      if (state.flareT <= 0 && state.flare === 0 && !state.flareWarned) {
        state.flareWarned = true;
        state.flareT = FLARE.warn;
        state.flareBand = between(rnd, 200, ARENA.height - 200);
        say('SOLAR FLARE INCOMING — clear the lit band!', 2.5);
        events.push('flare-warn');
      } else if (state.flareWarned && state.flareT <= 0) {
        state.flareWarned = false;
        state.flare = FLARE.sweep;
        state.flareT = def.flareGap;
      }
    }
    if (state.flare > 0) {
      state.flare -= dt;
      if (Math.abs(p.y - state.flareBand) < 70 && p.grace <= 0) {
        events.push('flare-hit');
        events = damageSkiff(events);
        state.flare = 0;
      }
      if (state.flare <= 0 && !events.includes('over')) {
        award(POINTS.flareDodge, p.x, p.y - 30);
        say('Flare passed — deck is cool again', 2);
      }
    }

    // --- waves: fresh drones trickle in while a sector drags on ---
    state.spawnT -= dt;
    if (state.spawnT <= 0) {
      state.spawnT = 7;
      state.wave += 1;
      if (state.drones.length < 12) {
        const kind = state.wave % 3 === 0 ? 'spitter' : state.wave % 2 === 0 ? 'stinger' : 'drifter';
        addDrone(kind, between(rnd, 120, ARENA.width - 120), HUD_TOP + 40);
        say(`WAVE ${state.wave} — fresh ${kind.toUpperCase()} on the deck`, 2.5);
      }
    }

    // --- drones ---
    for (const d of state.drones) {
      events = stepDrone(d, dt, events);
      if (events.includes('over')) return events;
    }

    // --- rocks drift, bounce, and hurt on contact ---
    for (const a of state.rocks) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.angle += a.spin * dt;
      if (a.x < WALL + a.r || a.x > ARENA.width - WALL - a.r) a.vx *= -1;
      if (a.y < HUD_TOP + a.r || a.y > ARENA.height - WALL - a.r) a.vy *= -1;
      a.x = clamp(a.x, WALL + a.r, ARENA.width - WALL - a.r);
      a.y = clamp(a.y, HUD_TOP + a.r, ARENA.height - WALL - a.r);
      if (touching(a.x, a.y, a.r, p.x, p.y, SKIFF.radius)) {
        events = damageSkiff(events);
        const ang = Math.atan2(p.y - a.y, p.x - a.x);
        p.vx += Math.cos(ang) * 320;
        p.vy += Math.sin(ang) * 320;
        if (events.includes('over')) return events;
      }
    }

    // --- mines: blink, arm on approach, blow after a short fuse ---
    for (const m of [...state.mines]) {
      m.blink += dt * 6;
      const near = distSq(m.x, m.y, p.x, p.y) < MINE.trip * MINE.trip;
      if (near && m.fuse <= 0) {
        m.fuse = MINE.fuse;
        say('MINE ARMED — get clear!', 1.5);
      }
      if (m.fuse > 0) {
        m.fuse -= dt;
        if (m.fuse <= 0) {
          state.mines = state.mines.filter((x) => x !== m);
          spark(m.x, m.y, '#ff8a3d', 26, 380);
          state.shake = Math.max(state.shake, 0.35);
          broadcastNoise(m.x, m.y, NOISE.blast);
          if (distSq(m.x, m.y, p.x, p.y) < MINE.blast * MINE.blast) {
            events = damageSkiff(events);
            if (events.includes('over')) return events;
          }
          for (const d of [...state.drones]) {
            if (distSq(m.x, m.y, d.x, d.y) < MINE.blast * MINE.blast) {
              d.hp -= 1;
              if (d.hp <= 0) {
                state.drones = state.drones.filter((x) => x !== d);
                events = downDrone(d, events, false);
              } else {
                d.mood = MOOD.DAZED;
                d.moodT = 0;
              }
            }
          }
        }
      }
    }

    // --- cores: bob, drift to a live magnet, extract on a 1.5s hold ---
    for (const c of [...state.cores]) {
      c.bob += dt * 3;
      if (p.magnet > 0) {
        const dd = Math.sqrt(distSq(c.x, c.y, p.x, p.y));
        if (dd < 260 && dd > 1) {
          c.x += ((p.x - c.x) / dd) * 260 * dt;
          c.y += ((p.y - c.y) / dd) * 260 * dt;
        }
      }
      const near = distSq(c.x, c.y, p.x, p.y) < 46 * 46;
      if (near) {
        c.charge += dt / EXTRACT_SECONDS;
        if (c.charge >= 1) {
          state.cores = state.cores.filter((x) => x !== c);
          state.coresGot += 1;
          const gained = award(POINTS.core, c.x, c.y);
          state.credits += SALVAGE.core;
          state.earned += SALVAGE.core;
          spark(c.x, c.y, '#f2c94c', 12, 160);
          broadcastNoise(c.x, c.y, NOISE.pickup);
          events.push('core');
          if (state.coresGot >= CORES_NEEDED && !state.gateOpen) {
            state.gateOpen = true;
            say('WARP GATE OPEN — fly through the ring to jump!', 4);
            events.push('gate-open');
          } else {
            say(`Core secured (${state.coresGot}/${CORES_NEEDED}) — +${gained} pts`, 2);
          }
        }
      } else if (c.charge > 0) {
        c.charge = Math.max(0, c.charge - dt / EXTRACT_SECONDS);
      }
    }

    // --- warp gate: fly through once it is open ---
    if (state.gateOpen && touching(state.gateX, state.gateY, GATE_R, p.x, p.y, SKIFF.radius)) {
      const timeBonus = Math.max(0, Math.round(def.par - state.sectorT)) * POINTS.secondBonus;
      state.score += POINTS.sector + timeBonus;
      state.credits += SALVAGE.sector;
      state.earned += SALVAGE.sector;
      spark(state.gateX, state.gateY, '#7fe3ff', 30, 300);
      if (state.sector >= SECTORS.length) {
        state.score += POINTS.winBonus;
        state.won = true;
        say('ALL SECTORS CLEAR — the ring is yours!', 4);
        return [...events, 'sector-clear', 'over'];
      }
      nextSector();
      return [...events, 'sector-clear'];
    }

    // --- bolts: fly, expire, hit drones (friendly) or the skiff (hostile) ---
    for (const b of [...state.bolts]) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < WALL || b.x > ARENA.width - WALL || b.y < HUD_TOP || b.y > ARENA.height - WALL) {
        state.bolts = state.bolts.filter((x) => x !== b);
        continue;
      }
      if (b.friendly) {
        let spent = false;
        for (const d of [...state.drones]) {
          const spec = CREW[d.kind];
          if (touching(b.x, b.y, 4, d.x, d.y, spec.r)) {
            state.bolts = state.bolts.filter((x) => x !== b);
            state.hits += 1;
            spent = true;
            d.hp -= 1;
            spark(b.x, b.y, '#ffffff', 6, 120);
            if (d.hp <= 0) {
              state.drones = state.drones.filter((x) => x !== d);
              events = downDrone(d, events, false);
            } else {
              d.mood = MOOD.CHASE;
              d.moodT = 0;
            }
            break;
          }
        }
        if (spent) continue;
        for (const m of state.mines) {
          if (touching(b.x, b.y, 4, m.x, m.y, MINE.r)) {
            state.bolts = state.bolts.filter((x) => x !== b);
            m.fuse = m.fuse > 0 ? Math.min(m.fuse, 0.3) : 0.3;
            break;
          }
        }
      } else if (touching(b.x, b.y, 4, p.x, p.y, SKIFF.radius)) {
        state.bolts = state.bolts.filter((x) => x !== b);
        events = damageSkiff(events);
        if (events.includes('over')) return events;
      }
    }

    // --- sparks and floating score text fade out ---
    state.sparks = state.sparks.filter((s) => {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.98;
      s.vy *= 0.98;
      s.life -= dt;
      return s.life > 0;
    });
    state.floats = state.floats.filter((f) => {
      f.y -= 34 * dt;
      f.life -= dt;
      return f.life > 0;
    });
    return events;
  }

  return {
    state,
    reset,
    step,
    buy,
    useNova,
    dropDecoy,
    setupSector,
    sectorDef,
    loadBest(saved) { state.best = saved || 0; },
    /** One-line economy summary for the game-over screen. */
    economy() {
      return {
        gross: state.earned,
        spent: state.spent,
        net: state.earned - state.spent,
        accuracy: state.shots > 0 ? Math.round((100 * state.hits) / state.shots) : 0,
      };
    },
  };
}
