// Builds the Vesper Reach for one run: starfield, nebulae, the seven sites
// and the asteroid belts that wrap two of them. Pure data — no drawing here.

import { SITES, ORBIT_RING_PAD, VIEW_WIDTH, VIEW_HEIGHT, HUD_HEIGHT } from './config.js';
import { createRandom, randomRange } from './random.js';

export function createWorld(seed) {
  const nextRandom = createRandom(seed);

  const stars = [];
  for (let i = 0; i < 260; i++) {
    stars.push({
      x: nextRandom() * VIEW_WIDTH,
      y: HUD_HEIGHT + nextRandom() * (VIEW_HEIGHT - HUD_HEIGHT),
      size: randomRange(nextRandom, 0.6, 2.1),
      layer: Math.floor(nextRandom() * 3),
      twinklePhase: nextRandom() * Math.PI * 2,
    });
  }

  const nebulae = [];
  const nebulaColors = ['#1b2a5e', '#3a1c54', '#0e3a4a', '#40204a'];
  for (let i = 0; i < 5; i++) {
    nebulae.push({
      x: nextRandom() * VIEW_WIDTH,
      y: HUD_HEIGHT + nextRandom() * (VIEW_HEIGHT - HUD_HEIGHT),
      radius: randomRange(nextRandom, 130, 260),
      color: nebulaColors[i % nebulaColors.length],
    });
  }

  const planets = SITES.map((site) => {
    const planet = {
      ...site,
      orbitRadius: site.radius + ORBIT_RING_PAD,
      surveyed: false,
      scanProgress: 0,
      beltInner: 0,
      beltOuter: 0,
      rocks: [],
      craters: [],
    };
    if (site.belt) {
      planet.beltInner = planet.orbitRadius + 16;
      planet.beltOuter = planet.beltInner + 52;
      const rockCount = 46;
      for (let i = 0; i < rockCount; i++) {
        const angle = (i / rockCount) * Math.PI * 2 + randomRange(nextRandom, -0.06, 0.06);
        const distance = randomRange(nextRandom, planet.beltInner, planet.beltOuter);
        planet.rocks.push({
          x: planet.x + Math.cos(angle) * distance,
          y: planet.y + Math.sin(angle) * distance,
          size: randomRange(nextRandom, 1.6, 4.6),
          shade: randomRange(nextRandom, 0.35, 0.8),
          spin: randomRange(nextRandom, 0, Math.PI),
        });
      }
    }
    const craterCount = 4;
    for (let i = 0; i < craterCount; i++) {
      const angle = nextRandom() * Math.PI * 2;
      const distance = nextRandom() * site.radius * 0.55;
      planet.craters.push({
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
        radius: randomRange(nextRandom, 3, site.radius * 0.22),
      });
    }
    return planet;
  });

  return { stars, nebulae, planets };
}

export function planetAt(world, x, y) {
  return world.planets.find((p) => Math.hypot(x - p.x, y - p.y) <= p.orbitRadius) || null;
}

export function beltAt(world, x, y) {
  return (
    world.planets.find((p) => {
      if (!p.belt) return false;
      const d = Math.hypot(x - p.x, y - p.y);
      return d > p.orbitRadius + 4 && d >= p.beltInner - 8 && d <= p.beltOuter + 8;
    }) || null
  );
}

export function surveyedCount(world) {
  return world.planets.filter((p) => p.surveyed).length;
}
