// A small seeded random number generator (mulberry32), so a given seed
// always builds the same starfield, the same belts, the same Reach.

export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(nextRandom, min, max) {
  return min + nextRandom() * (max - min);
}

export function randomInt(nextRandom, min, max) {
  return Math.floor(randomRange(nextRandom, min, max + 1));
}
