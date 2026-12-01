// Starlight Salvage — all canvas drawing. It reads state only and never
// changes it: the furnished sector floor with its named rooms, the skiff,
// the drone crew, cores, rocks, mines and the warp gate, the lamp pool that
// lights the dark deck, the solar-flare band, and the HUD — score on top,
// hulls in a corner, sector and wave, the tool belt, the WATCH panel, the
// minimap — plus the title, shop, pause and game-over screens.
import { ALERT, ARENA, BELT, CORES_NEEDED, CREW, FLARE, GATE_R, INK, LAMP, MINE, SECTORS, TYPEFACE } from './tuning.js';
import { MOOD_LABEL } from './sim.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_SHOP = 2;
export const SCREEN_OVER = 3;
export const SCREEN_PAUSED = 4;

const MINIMAP = { x: 28, y: 596, w: 190, h: 104 };
const WATCH = { x: 1072, y: 96, w: 180, h: 150 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = INK.panel;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = INK.edge;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = '600') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${TYPEFACE}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

// ---- the deck ----

function drawRooms(ctx, def) {
  for (const room of def.rooms) {
    ctx.fillStyle = def.deck2;
    roundRect(ctx, room.x, room.y, room.w, room.h, 10);
    ctx.fill();
    ctx.strokeStyle = def.edge;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Rivet dots so the floor reads as a place, not a diagram.
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let gx = room.x + 18; gx < room.x + room.w - 10; gx += 34) {
      for (let gy = room.y + 18; gy < room.y + room.h - 10; gy += 34) {
        ctx.fillRect(gx, gy, 3, 3);
      }
    }
    // A pipe run along the top edge, a crate and a tank for depth.
    ctx.strokeStyle = def.edge;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(room.x + 14, room.y + 34);
    ctx.lineTo(room.x + room.w - 14, room.y + 34);
    ctx.stroke();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = def.accent;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(room.x + room.w - 46, room.y + room.h - 46, 30, 30);
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(room.x + room.w - 46, room.y + room.h - 46, 30, 30);
    ctx.fillStyle = def.accent;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(room.x + 16, room.y + 44, 20, 20);
    ctx.globalAlpha = 0.9;
    ctx.strokeRect(room.x + 16, room.y + 44, 20, 20);
    ctx.beginPath();
    ctx.arc(room.x + 34, room.y + room.h - 30, 16, 0, Math.PI * 2);
    ctx.fillStyle = def.glow;
    ctx.globalAlpha = 0.3;
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.stroke();
  }
}

function drawRoomLabels(ctx, def) {
  ctx.fillStyle = 'rgba(238,241,245,0.42)';
  ctx.font = `700 13px ${TYPEFACE}`;
  ctx.textAlign = 'left';
  for (const room of def.rooms) {
    ctx.fillText(room.label, room.x + 12, room.y + 22);
  }
}

function drawGate(ctx, state) {
  const { gateX, gateY, gateOpen } = state;
  const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 400);
  ctx.save();
  ctx.translate(gateX, gateY);
  ctx.strokeStyle = gateOpen ? '#7fe3ff' : '#5a6478';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, GATE_R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = gateOpen ? 'rgba(127,227,255,0.55)' : 'rgba(90,100,120,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, GATE_R - 9, 0, Math.PI * 2);
  ctx.stroke();
  if (gateOpen) {
    ctx.fillStyle = `rgba(127,227,255,${0.18 + 0.12 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, 0, GATE_R - 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7fe3ff';
    ctx.font = `700 11px ${TYPEFACE}`;
    ctx.textAlign = 'center';
    ctx.fillText('WARP', 0, -2);
    ctx.fillText('GATE', 0, 12);
  } else {
    ctx.fillStyle = '#5a6478';
    ctx.font = `700 12px ${TYPEFACE}`;
    ctx.textAlign = 'center';
    ctx.fillText('LOCKED', 0, 4);
    text(ctx, `${state.coresGot}/${CORES_NEEDED}`, 0, 22, 11, '#9aa3b5', 'center');
  }
  ctx.restore();
}

function drawCores(ctx, state) {
  for (const c of state.cores) {
    const bob = Math.sin(c.bob) * 3;
    const y = c.y + bob;
    ctx.save();
    ctx.translate(c.x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#f2c94c';
    ctx.fillRect(-9, -9, 18, 18);
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.restore();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(c.x, y, 3, 0, Math.PI * 2);
    ctx.fill();
    if (c.charge > 0) {
      ctx.strokeStyle = '#f2c94c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(c.x, y, 22, -Math.PI / 2, -Math.PI / 2 + c.charge * Math.PI * 2);
      ctx.stroke();
      text(ctx, 'EXTRACTING…', c.x, y - 32, 11, '#f2c94c', 'center', '700');
    }
  }
}

function drawDrones(ctx, state) {
  for (const d of state.drones) {
    const spec = CREW[d.kind];
    const mood = ALERT[d.mood.toUpperCase()] || ALERT.PATROL;
    // Vision cone: a faint wedge showing where the drone is looking.
    ctx.save();
    ctx.translate(d.x, d.y);
    const face = Math.atan2(d.vy, d.vx);
    ctx.fillStyle = d.mood === 'chase' ? 'rgba(229,83,75,0.10)' : 'rgba(139,147,163,0.06)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, spec.sight * 0.7, face - 0.5, face + 0.5);
    ctx.closePath();
    ctx.fill();
    // Body: a spiked disc, colour by kind.
    ctx.fillStyle = spec.colour;
    ctx.beginPath();
    ctx.arc(0, 0, spec.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0b0e18';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Eye.
    ctx.fillStyle = '#0b0e18';
    ctx.beginPath();
    ctx.arc(Math.cos(face) * 5, Math.sin(face) * 5, 4, 0, Math.PI * 2);
    ctx.fill();
    // Alert ring, coloured by mood.
    ctx.strokeStyle = mood.colour;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, spec.r + 5, 0, Math.PI * 2);
    ctx.stroke();
    // Name tag.
    ctx.fillStyle = mood.colour;
    ctx.font = `700 10px ${TYPEFACE}`;
    ctx.textAlign = 'center';
    ctx.fillText(d.name, 0, -spec.r - 10);
    ctx.restore();
    // Health pips for hurt drones.
    if (d.hp < spec.hp) {
      for (let i = 0; i < spec.hp; i += 1) {
        ctx.fillStyle = i < d.hp ? '#7ee787' : '#39436b';
        ctx.fillRect(d.x - 10 + i * 11, d.y + spec.r + 8, 9, 3);
      }
    }
  }
}

function drawRocks(ctx, state) {
  for (const a of state.rocks) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.angle);
    ctx.fillStyle = '#6b7280';
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const ang = (i / 8) * Math.PI * 2;
      const rr = a.r * (0.8 + 0.2 * Math.sin(i * 2.7));
      const px = Math.cos(ang) * rr, py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9aa3b5';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.arc(-a.r * 0.3, -a.r * 0.3, a.r * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawMines(ctx, state) {
  for (const m of state.mines) {
    const blink = m.fuse > 0 ? (Math.sin(m.blink * 3) > 0 ? 1 : 0.35) : 0.55 + 0.45 * Math.sin(m.blink);
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.fillStyle = '#2a2f42';
    ctx.beginPath();
    ctx.arc(0, 0, MINE.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = m.fuse > 0 ? '#e5534b' : '#ff8a3d';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * MINE.r, Math.sin(ang) * MINE.r);
      ctx.lineTo(Math.cos(ang) * (MINE.r + 5), Math.sin(ang) * (MINE.r + 5));
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(229,83,75,${blink})`;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawSkiff(ctx, state) {
  const p = state.player;
  const blink = p.grace > 0 && Math.floor(Date.now() / 120) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (blink) ctx.globalAlpha = 0.35;
  ctx.rotate(p.angle);
  // Hull: a dart with a cyan canopy and a gold stripe.
  ctx.fillStyle = '#eef1f5';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4fc3f7';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#4fc3f7';
  ctx.beginPath();
  ctx.arc(4, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c94c';
  ctx.fillRect(-12, -2, 6, 4);
  // Thruster flame.
  const thrust = Math.hypot(p.vx, p.vy) > 40;
  if (thrust) {
    ctx.fillStyle = 'rgba(255,138,61,0.85)';
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-24 - Math.random() * 8, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Shield ring.
  if (p.shield > 0) {
    ctx.strokeStyle = 'rgba(79,195,247,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, `SHIELD ×${p.shield}`, p.x, p.y - 32, 10, '#4fc3f7', 'center', '700');
  }
  if (p.magnet > 0) {
    text(ctx, `MAGNET ${Math.ceil(p.magnet)}s`, p.x, p.y + 34, 10, '#c792ea', 'center', '700');
  }
  // Decoy flame.
  if (state.decoy) {
    const flick = 0.6 + 0.4 * Math.sin(Date.now() / 90);
    ctx.fillStyle = `rgba(255,180,80,${flick})`;
    ctx.beginPath();
    ctx.arc(state.decoy.x, state.decoy.y, 10, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'DECOY', state.decoy.x, state.decoy.y - 16, 10, '#ffb450', 'center', '700');
  }
}

function drawBolts(ctx, state) {
  for (const b of state.bolts) {
    ctx.fillStyle = b.friendly ? '#ffe27a' : '#ff8a3d';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSparks(ctx, state) {
  for (const s of state.sparks) {
    ctx.globalAlpha = Math.max(0, s.life);
    ctx.fillStyle = s.colour;
    ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
  }
  ctx.globalAlpha = 1;
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life);
    text(ctx, f.text, f.x, f.y, 14, f.colour, 'center', '700');
  }
  ctx.globalAlpha = 1;
}

// The lamp: darkness over the deck, cut by a pool of light around the skiff.
function drawLamp(ctx, state) {
  const p = state.player;
  const g = ctx.createRadialGradient(p.x, p.y, 40, p.x, p.y, LAMP.pool + 90);
  g.addColorStop(0, 'rgba(5,7,14,0)');
  g.addColorStop(0.65, 'rgba(5,7,14,0.18)');
  g.addColorStop(1, 'rgba(5,7,14,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 84, ARENA.width, ARENA.height - 84);
}

function drawFlare(ctx, state) {
  if (state.flareWarned) {
    const pulse = 0.25 + 0.2 * Math.sin(Date.now() / 120);
    ctx.fillStyle = `rgba(255,122,89,${pulse})`;
    ctx.fillRect(0, state.flareBand - 70, ARENA.width, 140);
    ctx.strokeStyle = '#ff7a59';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, state.flareBand - 70, ARENA.width, 140);
    text(ctx, '⚠ SOLAR FLARE — CLEAR THE BAND ⚠', ARENA.width / 2, state.flareBand - 80, 16, '#ffb199', 'center', '800');
  } else if (state.flare > 0) {
    ctx.fillStyle = 'rgba(255,122,89,0.45)';
    ctx.fillRect(0, state.flareBand - 70, ARENA.width, 140);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(0, state.flareBand - 70, ARENA.width, 8);
  }
  if (state.novaT > 0) {
    ctx.fillStyle = `rgba(255,177,153,${state.novaT * 0.7})`;
    ctx.fillRect(0, 84, ARENA.width, ARENA.height - 84);
  }
}

// ---- HUD ----

function drawHud(ctx, state, def) {
  // Top band.
  ctx.fillStyle = '#0b0e18';
  ctx.fillRect(0, 0, ARENA.width, 84);
  ctx.fillStyle = def.accent;
  ctx.fillRect(0, 82, ARENA.width, 2);
  // Hulls, top-left.
  text(ctx, 'HULL', 28, 30, 12, INK.dim, 'left', '700');
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < state.hulls ? '#e5534b' : '#39436b';
    ctx.beginPath();
    ctx.moveTo(44 + i * 26, 40);
    ctx.lineTo(38 + i * 26, 52);
    ctx.lineTo(50 + i * 26, 52);
    ctx.closePath();
    ctx.fill();
  }
  text(ctx, `BEST ${Math.max(state.best, state.score)}`, 28, 70, 12, INK.dim);
  // Score, top centre.
  text(ctx, 'SCORE', ARENA.width / 2, 26, 12, INK.dim, 'center', '700');
  text(ctx, String(state.score), ARENA.width / 2, 56, 30, INK.text, 'center', '800');
  if (state.mult > 1) {
    text(ctx, `×${state.mult} COMBO ${state.combo}`, ARENA.width / 2, 74, 12, INK.gold, 'center', '700');
  }
  // Credits, sector, wave, top-right.
  text(ctx, `SALVAGE ${state.credits}cr`, ARENA.width - 28, 30, 14, INK.gold, 'right', '700');
  text(ctx, `SECTOR ${state.sector}/7 · ${def.name}`, ARENA.width - 28, 50, 12, INK.text, 'right', '700');
  text(ctx, `WAVE ${state.wave} · CORES ${state.coresGot}/${CORES_NEEDED}`, ARENA.width - 28, 68, 12, INK.dim, 'right');
  // Ticker under the band.
  if (state.tickerT > 0 && state.ticker) {
    text(ctx, state.ticker, ARENA.width / 2, 108, 14, INK.gold, 'center', '700');
  }
}

function drawWatch(ctx, state) {
  panel(ctx, WATCH.x, WATCH.y, WATCH.w, WATCH.h);
  text(ctx, 'WATCH — DRONE CREW', WATCH.x + 12, WATCH.y + 20, 11, INK.dim, 'left', '700');
  const crew = state.drones.slice(0, 6);
  crew.forEach((d, i) => {
    const y = WATCH.y + 42 + i * 18;
    const mood = ALERT[d.mood.toUpperCase()] || ALERT.PATROL;
    ctx.fillStyle = mood.colour;
    ctx.beginPath();
    ctx.arc(WATCH.x + 18, y - 4, 4, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, d.name, WATCH.x + 28, y, 11, INK.text, 'left', '700');
    text(ctx, MOOD_LABEL[d.mood], WATCH.x + WATCH.w - 12, y, 11, mood.colour, 'right');
  });
  if (state.drones.length === 0) {
    text(ctx, 'Deck clear.', WATCH.x + 12, WATCH.y + 44, 11, INK.dim);
  }
}

function drawMinimap(ctx, state, def) {
  panel(ctx, MINIMAP.x, MINIMAP.y, MINIMAP.w, MINIMAP.h);
  text(ctx, 'RING MAP', MINIMAP.x + 10, MINIMAP.y + 16, 10, INK.dim, 'left', '700');
  const sx = MINIMAP.w / ARENA.width;
  const sy = (MINIMAP.h - 22) / ARENA.height;
  const ox = MINIMAP.x, oy = MINIMAP.y + 20;
  ctx.fillStyle = def.deck2;
  ctx.fillRect(ox + 4, oy + 2, MINIMAP.w - 8, MINIMAP.h - 26);
  for (const c of state.cores) {
    ctx.fillStyle = '#f2c94c';
    ctx.fillRect(ox + c.x * sx - 2, oy + c.y * sy - 2, 4, 4);
  }
  for (const d of state.drones) {
    ctx.fillStyle = CREW[d.kind].colour;
    ctx.fillRect(ox + d.x * sx - 2, oy + d.y * sy - 2, 4, 4);
  }
  ctx.strokeStyle = state.gateOpen ? '#7fe3ff' : '#5a6478';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ox + state.gateX * sx, oy + state.gateY * sy, 5, 0, Math.PI * 2);
  ctx.stroke();
  const p = state.player;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ox + p.x * sx, oy + p.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawBelt(ctx, state) {
  const w = 560, x = (ARENA.width - w) / 2, y = ARENA.height - 40;
  panel(ctx, x, y, w, 32);
  BELT.forEach((tool, i) => {
    const tx = x + 14 + i * 140;
    const owned = tool.id === 'nova' || tool.id === 'decoy'
      ? state.belt[tool.id] > 0
      : tool.id === 'shield' ? state.player.shield > 0 : state.player.magnet > 0;
    const afford = state.credits >= tool.cost;
    const colour = owned ? INK.cyan : afford ? INK.text : INK.dim;
    text(ctx, `[${tool.key}] ${tool.name}`, tx, y + 14, 11, colour, 'left', '700');
    text(ctx, `${tool.cost}cr${owned ? ` ×${tool.id === 'shield' ? state.player.shield : state.belt[tool.id] || ''}` : ''}`, tx, y + 27, 10, afford ? INK.gold : INK.dim, 'left');
  });
}

// ---- screens ----

function dim(ctx) {
  ctx.fillStyle = 'rgba(5,7,14,0.72)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
}

function drawTitle(ctx, state) {
  dim(ctx);
  text(ctx, 'STARLIGHT', ARENA.width / 2, 210, 64, '#7fe3ff', 'center', '800');
  text(ctx, 'SALVAGE', ARENA.width / 2, 280, 64, '#f2c94c', 'center', '800');
  text(ctx, 'A salvage run through a derelict orbital ring', ARENA.width / 2, 318, 16, INK.dim, 'center');
  text(ctx, '7 sectors · 3 cores open the warp gate · drones hunt by sight and sound', ARENA.width / 2, 344, 14, INK.text, 'center');
  text(ctx, 'WASD / arrows fly · mouse aims · click / Space fires · 1–4 buy tools', ARENA.width / 2, 392, 14, INK.text, 'center');
  text(ctx, 'P pause · M mute · hold over a core 1.5s to extract it', ARENA.width / 2, 416, 14, INK.text, 'center');
  const pulse = 0.6 + 0.4 * Math.sin(Date.now() / 300);
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER OR CLICK TO FLY', ARENA.width / 2, 480, 18, INK.gold, 'center', '800');
  ctx.globalAlpha = 1;
  if (state.best > 0) text(ctx, `BEST SCORE ${state.best}`, ARENA.width / 2, 520, 14, INK.dim, 'center', '700');
}

function drawShop(ctx, state) {
  dim(ctx);
  const def = SECTORS[state.sector - 1];
  text(ctx, 'SECTOR CLEAR', ARENA.width / 2, 150, 40, INK.gold, 'center', '800');
  text(ctx, `Next: ${def.name} — ${def.tag}`, ARENA.width / 2, 190, 16, INK.text, 'center');
  text(ctx, `SALVAGE ${state.credits}cr — spend it before the next deck`, ARENA.width / 2, 224, 16, INK.gold, 'center', '700');
  BELT.forEach((tool, i) => {
    const y = 280 + i * 62;
    const afford = state.credits >= tool.cost;
    panel(ctx, ARENA.width / 2 - 260, y, 520, 50);
    text(ctx, `[${tool.key}] ${tool.name}`, ARENA.width / 2 - 244, y + 21, 16, afford ? INK.text : INK.dim, 'left', '700');
    text(ctx, tool.blurb, ARENA.width / 2 - 244, y + 40, 12, INK.dim);
    text(ctx, `${tool.cost}cr`, ARENA.width / 2 + 244, y + 30, 16, afford ? INK.gold : '#e5534b', 'right', '700');
  });
  text(ctx, 'PRESS ENTER OR CLICK TO FLY ON', ARENA.width / 2, 560, 16, INK.gold, 'center', '800');
}

function drawOver(ctx, state, economy) {
  dim(ctx);
  text(ctx, state.won ? 'THE RING IS YOURS' : 'SKIFF DESTROYED', ARENA.width / 2, 180, 44, state.won ? INK.gold : '#e5534b', 'center', '800');
  text(ctx, 'FINAL SCORE', ARENA.width / 2, 240, 13, INK.dim, 'center', '700');
  text(ctx, String(state.score), ARENA.width / 2, 292, 56, INK.text, 'center', '800');
  text(ctx, `Sector ${state.sector} · ${state.kills} drones down · accuracy ${economy.accuracy}%`, ARENA.width / 2, 330, 14, INK.text, 'center');
  text(ctx, `Salvage: gross ${economy.gross}cr − spent ${economy.spent}cr = net ${economy.net}cr`, ARENA.width / 2, 360, 14, INK.gold, 'center', '700');
  if (state.best > 0) text(ctx, `BEST ${state.best}`, ARENA.width / 2, 392, 14, INK.dim, 'center', '700');
  text(ctx, 'PRESS R TO FLY AGAIN', ARENA.width / 2, 460, 18, INK.gold, 'center', '800');
}

function drawPaused(ctx) {
  dim(ctx);
  text(ctx, 'PAUSED', ARENA.width / 2, 330, 44, INK.text, 'center', '800');
  text(ctx, 'P to resume · R to restart the run', ARENA.width / 2, 372, 16, INK.dim, 'center');
}

export function draw(ctx, screen, state, economy) {
  const def = SECTORS[state.sector - 1];
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 18, (Math.random() - 0.5) * state.shake * 18);
  }
  ctx.fillStyle = def.sky;
  ctx.fillRect(-20, -20, ARENA.width + 40, ARENA.height + 40);
  // Starfield outside the deck.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 60; i += 1) {
    const sx = (i * 197) % ARENA.width;
    const sy = 84 + ((i * 331) % (ARENA.height - 84));
    ctx.fillRect(sx, sy, 2, 2);
  }
  drawRooms(ctx, def);
  drawGate(ctx, state);
  drawCores(ctx, state);
  drawMines(ctx, state);
  drawRocks(ctx, state);
  drawDrones(ctx, state);
  drawBolts(ctx, state);
  drawSkiff(ctx, state);
  drawSparks(ctx, state);
  drawLamp(ctx, state);
  drawFlare(ctx, state);
  drawRoomLabels(ctx, def);
  ctx.restore();
  drawHud(ctx, state, def);
  drawWatch(ctx, state);
  drawMinimap(ctx, state, def);
  if (screen !== SCREEN_TITLE) drawBelt(ctx, state);
  if (screen === SCREEN_TITLE) drawTitle(ctx, state);
  else if (screen === SCREEN_SHOP) drawShop(ctx, state);
  else if (screen === SCREEN_OVER) drawOver(ctx, state, economy);
  else if (screen === SCREEN_PAUSED) drawPaused(ctx);
}
