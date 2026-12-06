// Deterministic screenshot scenes: ?shot=start|flight|scan|end&seed=1
// Each arranges a real game state — the same world, ship and log the player
// sees — at a striking moment, so the maker's screenshots are honest renders.

import { logEvent } from './log.js';
import { spawnScanSparkles, spawnDiscoveryBurst, spawnExhaust } from './particles.js';

function surveySilently(state, planet, applySurvey) {
  applySurvey(state, planet, { silent: true });
}

export function arrangeShot(state, mode, applySurvey, nextRandom) {
  const byId = Object.fromEntries(state.world.planets.map((p) => [p.id, p]));

  if (mode === 'start') {
    state.phase = 'title';
    state.fade = 1;
    return;
  }

  if (mode === 'flight') {
    state.phase = 'play';
    surveySilently(state, byId.vesper, applySurvey);
    state.ship.x = 520;
    state.ship.y = 430;
    state.ship.vx = 120;
    state.ship.vy = -70;
    state.ship.heading = Math.atan2(-70, 120);
    state.ship.thrusting = true;
    state.courseMarker = { x: 772, y: 268 };
    state.fuel = 86;
    state.clock = 258;
    // A trail of exhaust behind her, laid down by hand for the still frame.
    for (let i = 0; i < 26; i++) {
      state.ship.x -= 4.4;
      state.ship.y += 2.6;
      spawnExhaust(state.particles, state.ship, nextRandom);
    }
    state.ship.x = 520;
    state.ship.y = 430;
    logEvent(state.log, 'Course set for Ostra Vane. Drift holding, engines warm.');
    return;
  }

  if (mode === 'scan') {
    state.phase = 'play';
    surveySilently(state, byId.vesper, applySurvey);
    surveySilently(state, byId.threnody, applySurvey);
    surveySilently(state, byId.ostra, applySurvey);
    surveySilently(state, byId.fen, applySurvey);
    state.fuel = 57;
    state.hull = 82;
    state.clock = 148;
    const target = byId.morvain;
    state.ship.x = target.x - 44;
    state.ship.y = target.y - 22;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.heading = Math.atan2(target.y - state.ship.y, target.x - state.ship.x);
    target.scanProgress = 0.62;
    state.scanning = target;
    for (let i = 0; i < 22; i++) spawnScanSparkles(state.particles, target, nextRandom);
    logEvent(state.log, 'Belt contact on approach — hull scored, nothing vital.', 'warning');
    logEvent(state.log, 'Scanning Morvain Deep… the abyss is answering in our own code.', 'info');
    return;
  }

  if (mode === 'end') {
    state.phase = 'end';
    state.won = true;
    state.fade = 1;
    for (const planet of state.world.planets) surveySilently(state, planet, applySurvey);
    state.fuel = 23;
    state.hull = 76;
    state.clock = 61;
    state.endTitle = 'THE REACH, CHARTED';
    state.endLine = 'All seven sites surveyed. The Kestrel turns for home with a full log and a strange story.';
    for (let i = 0; i < 30; i++) spawnDiscoveryBurst(state.particles, state.world.planets[i % 7], nextRandom);
    return;
  }

  state.phase = 'title';
  state.fade = 1;
}
