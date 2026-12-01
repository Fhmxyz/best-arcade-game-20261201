// Seeded randomness for Starlight Salvage. The whole game runs off one
// mulberry32 stream, so a seed replays the same ring every time — the
// screenshots depend on it, and a player can share a seed to share a run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random number between lo and hi, from the given stream. */
export function between(rnd, lo, hi) {
  return lo + rnd() * (hi - lo);
}

/** Clamp v into [lo, hi]. */
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Squared distance — the cheap test the simulation uses everywhere. */
export function distSq(ax, ay, bx, by) {
  const dx = ax - bx, dy = ay - by;
  return dx * dx + dy * dy;
}

/** Pick one item from an array, using the stream. */
export function pick(rnd, list) {
  return list[Math.floor(rnd() * list.length)];
}
