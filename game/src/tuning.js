// Starlight Salvage — tuning table: the playfield, the seven sectors of the
// derelict ring, the skiff, the drone crew, the tool belt and the scoring.
// Every number the simulation and the painter share lives here, so a balance
// change is one edit, not a hunt through the rules.
export const ARENA = { width: 1280, height: 720 };
export const TICK = 1 / 60;
export const HUD_TOP = 84;
export const WALL = 26;

// The ring, sector by sector. Each one is a place with its own rooms, light,
// crew mix, rocks, mines and flare rhythm; the later the sector, the busier.
export const SECTORS = [
  {
    name: 'DOCKING BAY', tag: 'Berth 7 · quiet shift',
    sky: '#12172a', deck: '#1c2340', deck2: '#212a4a', edge: '#3a4470',
    accent: '#4fc3f7', glow: '#8fe6ff',
    rooms: [
      { label: 'AIRLOCK', x: 40, y: 96, w: 300, h: 210 },
      { label: 'FUEL TANKS', x: 380, y: 96, w: 320, h: 210 },
      { label: 'CARGO PADS', x: 740, y: 96, w: 500, h: 210 },
      { label: 'CONTROL', x: 40, y: 346, w: 420, h: 240 },
      { label: 'BERTH 7', x: 500, y: 346, w: 740, h: 240 },
    ],
    crew: { drifter: 3, stinger: 1, spitter: 0 },
    rocks: 5, mines: 2, flareGap: 0, par: 75,
  },
  {
    name: 'SOLAR FARM', tag: 'Panel rows · glare warning',
    sky: '#191b25', deck: '#222737', deck2: '#262c42', edge: '#4a5170',
    accent: '#f2c94c', glow: '#ffe27a',
    rooms: [
      { label: 'PANEL ROW A', x: 40, y: 96, w: 380, h: 230 },
      { label: 'PANEL ROW B', x: 460, y: 96, w: 380, h: 230 },
      { label: 'ARRAY HUB', x: 880, y: 96, w: 360, h: 230 },
      { label: 'SERVICE TUNNEL', x: 40, y: 366, w: 560, h: 220 },
      { label: 'BATTERY VAULT', x: 640, y: 366, w: 600, h: 220 },
    ],
    crew: { drifter: 3, stinger: 2, spitter: 1 },
    rocks: 7, mines: 3, flareGap: 26, par: 80,
  },
  {
    name: 'HYDROPONICS', tag: 'Grow decks · damp floors',
    sky: '#11231b', deck: '#1a2e23', deck2: '#1e3428', edge: '#3d6b4e',
    accent: '#7ee787', glow: '#a5f2b0',
    rooms: [
      { label: 'FERN DECK', x: 40, y: 96, w: 400, h: 220 },
      { label: 'RICE PADDIES', x: 480, y: 96, w: 380, h: 220 },
      { label: 'SEED VAULT', x: 900, y: 96, w: 340, h: 220 },
      { label: 'PUMP ROOM', x: 40, y: 356, w: 480, h: 230 },
      { label: 'CANOPY WALK', x: 560, y: 356, w: 680, h: 230 },
    ],
    crew: { drifter: 4, stinger: 2, spitter: 1 },
    rocks: 6, mines: 4, flareGap: 30, par: 85,
  },
  {
    name: 'REACTOR CORE', tag: 'Hot deck · flare country',
    sky: '#251318', deck: '#321c23', deck2: '#392029', edge: '#7a3b46',
    accent: '#ff7a59', glow: '#ffb199',
    rooms: [
      { label: 'REACTOR PIT', x: 40, y: 96, w: 420, h: 250 },
      { label: 'COOLANT TANKS', x: 500, y: 96, w: 360, h: 250 },
      { label: 'CATWALK', x: 900, y: 96, w: 340, h: 250 },
      { label: 'STORAGE', x: 40, y: 386, w: 560, h: 200 },
      { label: 'AIRLOCK', x: 640, y: 386, w: 600, h: 200 },
    ],
    crew: { drifter: 4, stinger: 3, spitter: 2 },
    rocks: 8, mines: 5, flareGap: 20, par: 90,
  },
  {
    name: 'CARGO MAZE', tag: 'Stacked containers · blind corners',
    sky: '#1b1923', deck: '#272435', deck2: '#2c2840', edge: '#5a5178',
    accent: '#c792ea', glow: '#e0b3ff',
    rooms: [
      { label: 'STACK ALPHA', x: 40, y: 96, w: 360, h: 230 },
      { label: 'STACK BETA', x: 440, y: 96, w: 360, h: 230 },
      { label: 'CRANE BAY', x: 840, y: 96, w: 400, h: 230 },
      { label: 'CUSTOMS', x: 40, y: 366, w: 520, h: 220 },
      { label: 'DEEP STORAGE', x: 600, y: 366, w: 640, h: 220 },
    ],
    crew: { drifter: 4, stinger: 3, spitter: 2 },
    rocks: 9, mines: 6, flareGap: 24, par: 95,
  },
  {
    name: 'OBSERVATORY', tag: 'Glass dome · storm watch',
    sky: '#0f1929', deck: '#192337', deck2: '#1d2840', edge: '#3c5a80',
    accent: '#82aaff', glow: '#b3d0ff',
    rooms: [
      { label: 'DOME', x: 40, y: 96, w: 460, h: 240 },
      { label: 'LENS ARRAY', x: 540, y: 96, w: 360, h: 240 },
      { label: 'CHART ROOM', x: 940, y: 96, w: 300, h: 240 },
      { label: 'ARCHIVE', x: 40, y: 376, w: 560, h: 210 },
      { label: 'TELESCOPE PIT', x: 640, y: 376, w: 600, h: 210 },
    ],
    crew: { drifter: 5, stinger: 3, spitter: 3 },
    rocks: 10, mines: 6, flareGap: 18, par: 100,
  },
  {
    name: 'COMMAND DECK', tag: 'Last berth · everything awake',
    sky: '#211525', deck: '#2d1d2f', deck2: '#332237', edge: '#6e4468',
    accent: '#ff6b9d', glow: '#ff9ec2',
    rooms: [
      { label: 'BRIDGE', x: 40, y: 96, w: 480, h: 240 },
      { label: 'COMMS', x: 560, y: 96, w: 340, h: 240 },
      { label: 'NAV PIT', x: 940, y: 96, w: 300, h: 240 },
      { label: 'CREW QUARTERS', x: 40, y: 376, w: 560, h: 210 },
      { label: 'VAULT', x: 640, y: 376, w: 600, h: 210 },
    ],
    crew: { drifter: 5, stinger: 4, spitter: 3 },
    rocks: 11, mines: 7, flareGap: 16, par: 110,
  },
];

export const SKIFF = {
  radius: 16, thrust: 820, topSpeed: 305, drag: 1.6,
  shotGap: 0.3, grace: 1.6, boltSpeed: 640,
};

export const HULLS = 3;
export const CORES_NEEDED = 3;

// The tool belt: every tool costs salvage, and the game-over screen shows
// gross salvage earned minus what was spent, so shopping is a real decision.
export const BELT = [
  { key: '1', id: 'shield', name: 'SHIELD', cost: 150, blurb: 'Blocks one hit' },
  { key: '2', id: 'magnet', name: 'MAGNET', cost: 100, blurb: 'Pulls cores 12s' },
  { key: '3', id: 'nova', name: 'NOVA BOMB', cost: 200, blurb: 'Blasts all drones' },
  { key: '4', id: 'decoy', name: 'FLARE DECOY', cost: 50, blurb: 'Lures drones away' },
];

export const POINTS = {
  core: 50, drone: 100, mine: 25, rock: 15,
  sector: 500, secondBonus: 10, flareDodge: 40, winBonus: 1000,
};
export const SALVAGE = { core: 25, drone: 40, sector: 100 };

export const CREW = {
  drifter: { r: 15, speed: 95, hp: 2, points: 100, colour: '#e5534b', sight: 200 },
  stinger: { r: 14, speed: 215, hp: 2, points: 150, colour: '#ff8a3d', sight: 280 },
  spitter: { r: 16, speed: 82, hp: 3, points: 200, colour: '#c792ea', sight: 300 },
};

// Alert states, with the colour the WATCH panel and the drone ring use.
export const ALERT = {
  PATROL: { label: 'PATROL', colour: '#8b93a3' },
  HUNT: { label: 'INVESTIGATING', colour: '#f2c94c' },
  CHASE: { label: 'CHASING', colour: '#e5534b' },
  SEARCH: { label: 'SEARCHING', colour: '#ff8a3d' },
  DAZED: { label: 'STUNNED', colour: '#4fc3f7' },
};

export const ROCK = { minR: 14, maxR: 34, speed: 48 };
export const MINE = { r: 12, trip: 110, fuse: 0.7, blast: 130 };
export const FLARE = { warn: 2.2, sweep: 1.6 };

// Noise: thrusting and firing are heard. Drones inside the noise ring come to look.
// Light: the lamp lights a pool around the skiff; drones only spot it inside
// their sight when it is lit, or when it comes very close.
export const NOISE = { thrust: 130, shot: 190, pickup: 60, blast: 320 };
export const LAMP = { pool: 190, close: 70 };

export const COMBO_WINDOW = 3;
export const MAX_MULT = 5;
export const EXTRACT_SECONDS = 1.5;
export const GATE_R = 34;

export const INK = {
  panel: 'rgba(9, 13, 25, 0.84)', edge: '#39436b',
  text: '#eef1f5', dim: '#9aa3b5', gold: '#f2c94c',
  red: '#e5534b', green: '#7ee787', cyan: '#4fc3f7',
};
export const TYPEFACE = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'starlight-salvage.best';
