// Deep Drift — The Kestrel Survey: entry point and game loop.
// Fly the Reach, hold orbit to scan, mind the fuel, the hull and the clock.

import {
  VIEW_WIDTH, VIEW_HEIGHT, FUEL_START, HULL_START, MISSION_SECONDS,
  FUEL_BURN_PER_SECOND, BELT_DAMAGE_PER_SECOND, SCAN_SECONDS, THRUST_ACCEL, INTRO_LOG_LINES,
} from './config.js';
import { createRandom } from './random.js';
import { createWorld, planetAt, beltAt, surveyedCount } from './world.js';
import { createShip, stepShip, shipSpeed } from './ship.js';
import { createParticles, spawnExhaust, spawnScanSparkles, spawnDiscoveryBurst, updateParticles } from './particles.js';
import { createLog, logEvent } from './log.js';
import { createInput } from './input.js';
import { createSoundBank } from './audio.js';
import { drawScene } from './render.js';
import { arrangeShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotMode = params.get('shot');
const testMode = params.get('test') === '1';
const nextRandom = createRandom(seed * 7919 + 13);
const sounds = createSoundBank();

function applySurvey(state, planet, { silent = false } = {}) {
  planet.surveyed = true;
  planet.scanProgress = 1;
  state.data += planet.data;
  state.surveyed = surveyedCount(state.world);
  if (!silent) {
    logEvent(state.log, planet.discovery, 'discovery');
    if (planet.cache > 0) {
      state.fuel = Math.min(100, state.fuel + planet.cache);
      logEvent(state.log, `Fuel cache recovered: +${planet.cache} fuel.`, 'cache');
      sounds.cacheFound();
    }
    spawnDiscoveryBurst(state.particles, planet, nextRandom);
    sounds.discovery();
    statusEl.textContent = planet.discovery;
  } else {
    logEvent(state.log, planet.discovery, 'discovery');
    if (planet.cache > 0) logEvent(state.log, `Fuel cache recovered: +${planet.cache} fuel.`, 'cache');
  }
}

function createState() {
  const state = {
    phase: 'title',
    fade: 0,
    time: 0,
    world: createWorld(seed),
    ship: createShip(),
    particles: createParticles(),
    log: createLog(),
    fuel: FUEL_START,
    hull: HULL_START,
    data: 0,
    surveyed: 0,
    clock: MISSION_SECONDS,
    scanning: null,
    courseMarker: null,
    won: false,
    endTitle: '',
    endLine: '',
    beltWarnCooldown: 0,
    scanTickTimer: 0,
  };
  for (const line of INTRO_LOG_LINES) logEvent(state.log, line);
  return state;
}

let state = createState();

function startGame() {
  if (state.phase === 'play') return;
  state = createState();
  state.phase = 'play';
  state.fade = 1;
  sounds.unlock();
  sounds.uiStart();
}

function endGame(won, title, line) {
  state.phase = 'end';
  state.won = won;
  state.fade = 0;
  state.endTitle = title;
  state.endLine = line;
  state.scanning = null;
  logEvent(state.log, title + ' — ' + line, won ? 'discovery' : 'warning');
  sounds.gameOver(won);
}

const input = createInput(
  canvas,
  (x, y) => {
    if (shotMode) return;
    if (state.phase === 'title') { startGame(); return; }
    if (state.phase !== 'play') return;
    state.courseMarker = { x, y };
    sounds.unlock();
  },
  () => sounds.unlock(),
);

window.addEventListener('keydown', (event) => {
  if (shotMode) return;
  if (event.code === 'Enter' || event.code === 'Space') {
    if (state.phase === 'title' || state.phase === 'end') startGame();
  }
});

function update(dt) {
  state.time += dt;
  if (state.fade < 1 && state.phase !== 'play') state.fade = Math.min(1, state.fade + dt / 0.7);
  updateParticles(state.particles, dt);
  if (state.phase !== 'play') return;

  state.clock -= dt;
  state.beltWarnCooldown = Math.max(0, state.beltWarnCooldown - dt);

  // Thrust: keys first; otherwise the autopilot flies to the course marker.
  const manual = input.thrustVector();
  let accelX = manual.x * THRUST_ACCEL;
  let accelY = manual.y * THRUST_ACCEL;
  if (manual.x !== 0 || manual.y !== 0) {
    state.courseMarker = null;
  } else if (state.courseMarker) {
    const dx = state.courseMarker.x - state.ship.x;
    const dy = state.courseMarker.y - state.ship.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 16) {
      state.courseMarker = null;
    } else {
      // Arrive gently: thrust toward the marker, easing off on approach.
      const desired = Math.min(150, distance * 1.4);
      const currentAlong = (state.ship.vx * dx + state.ship.vy * dy) / distance;
      const push = Math.max(0, desired - currentAlong);
      if (push > 4) {
        accelX = (dx / distance) * THRUST_ACCEL * Math.min(1, push / 60);
        accelY = (dy / distance) * THRUST_ACCEL * Math.min(1, push / 60);
      }
    }
  }
  if (state.fuel <= 0) { accelX = 0; accelY = 0; }
  const burning = stepShip(state.ship, accelX, accelY, dt);
  if (burning) {
    state.fuel = Math.max(0, state.fuel - FUEL_BURN_PER_SECOND * dt);
    spawnExhaust(state.particles, state.ship, nextRandom);
    sounds.thrustTick(dt);
  }

  // Asteroid belts.
  const belt = beltAt(state.world, state.ship.x, state.ship.y);
  if (belt) {
    state.hull = Math.max(0, state.hull - BELT_DAMAGE_PER_SECOND * dt);
    if (state.beltWarnCooldown <= 0) {
      logEvent(state.log, `Asteroid belt at ${belt.name} — hull taking hits.`, 'warning');
      sounds.hullWarning();
      state.beltWarnCooldown = 4;
    }
  }

  // Scanning: hold inside an unsurveyed orbit ring.
  const site = planetAt(state.world, state.ship.x, state.ship.y);
  if (site && !site.surveyed) {
    state.scanning = site;
    site.scanProgress += dt / SCAN_SECONDS;
    state.scanTickTimer -= dt;
    if (state.scanTickTimer <= 0) {
      state.scanTickTimer = 0.22;
      sounds.scanTick(site.scanProgress);
    }
    spawnScanSparkles(state.particles, site, nextRandom);
    if (site.scanProgress >= 1) {
      applySurvey(state, site);
      state.scanning = null;
      if (state.surveyed >= 7) {
        endGame(true, 'THE REACH, CHARTED', 'All seven sites surveyed. The Kestrel turns for home with a full log and a strange story.');
        return;
      }
    }
  } else {
    state.scanning = null;
    for (const planet of state.world.planets) {
      if (!planet.surveyed && planet !== site) planet.scanProgress = Math.max(0, planet.scanProgress - dt * 0.5);
    }
  }

  // Endings.
  if (state.hull <= 0) {
    endGame(false, 'THE KESTREL BREAKS UP', 'The belts took her apart at the edge of the Reach. The log pod drifts on alone.');
  } else if (state.clock <= 0) {
    endGame(false, 'THE WINDOW CLOSES', 'The Reach rotates out of alignment. The Kestrel limps home with what she has.');
  } else if (state.fuel <= 0 && shipSpeed(state.ship) < 3) {
    endGame(false, 'ADRIFT ON EMPTY', 'Tanks dry, the Kestrel coasts to a stop between the stars, log unfinished.');
  }
}

// Screenshot mode: arrange the scene once, then hold it with a fixed clock
// step so particles and scan effects sit exactly as arranged.
if (shotMode) {
  state = createState();
  arrangeShot(state, shotMode, applySurvey, nextRandom);
  let frames = 0;
  const renderShotFrame = () => {
    if (frames < 90) {
      state.time += 1 / 60;
      updateParticles(state.particles, 1 / 60);
      frames++;
    }
    drawScene(ctx, state, state.time);
    requestAnimationFrame(renderShotFrame);
  };
  requestAnimationFrame(renderShotFrame);
} else {
  let lastTimestamp = performance.now();
  const frame = (timestamp) => {
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;
    update(dt);
    drawScene(ctx, state, state.time);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Hooks for the automated headless play test (and for curious captains).
window.__deepDrift = { getState: () => state, startGame };

if (testMode) runHeadlessTest();

function runHeadlessTest() {
  const errors = [];
  window.addEventListener('error', (event) => errors.push(String(event.message || event.error)));
  const frameTimes = [];
  const startedAt = performance.now();
  const probe = (timestamp) => {
    frameTimes.push(timestamp);
    if (performance.now() - startedAt < 9000) requestAnimationFrame(probe);
  };
  requestAnimationFrame(probe);

  const key = (code, type) => window.dispatchEvent(new KeyboardEvent(type, { code }));
  const waitFor = (predicate, timeoutMs) =>
    new Promise((resolve) => {
      const check = () => {
        if (predicate()) resolve(true);
        else if (performance.now() - startedAt > timeoutMs) resolve(false);
        else setTimeout(check, 100);
      };
      check();
    });

  (async () => {
    await waitFor(() => state.phase === 'title', 2000);
    key('Enter', 'keydown');
    await waitFor(() => state.phase === 'play', 2000);
    // Burn diagonally for a while — real input path, real physics.
    key('KeyD', 'keydown');
    key('KeyW', 'keydown');
    await new Promise((r) => setTimeout(r, 1200));
    key('KeyD', 'keyup');
    key('KeyW', 'keyup');
    const moved = Math.hypot(state.ship.x - 120, state.ship.y - 640);
    // Coast into Threnody's ring and hold for a full scan.
    const target = state.world.planets.find((p) => p.id === 'threnody');
    state.ship.x = target.x - 30;
    state.ship.y = target.y + 18;
    state.ship.vx = 0;
    state.ship.vy = 0;
    const scanned = await waitFor(() => target.surveyed, 12000);
    // FPS over the middle window of the run.
    const windowFrames = frameTimes.filter((t) => t - frameTimes[0] > 1500 && t - frameTimes[0] < 4500);
    const span = (windowFrames[windowFrames.length - 1] - windowFrames[0]) / 1000;
    const fps = span > 0 ? ((windowFrames.length - 1) / span).toFixed(1) : '0';
    const result = {
      phase: state.phase,
      movedPx: Math.round(moved),
      fuelAfterBurn: Math.round(state.fuel),
      scanned,
      data: state.data,
      logEntries: state.log.entries.length,
      fps,
      framesCounted: windowFrames.length,
      errors,
    };
    document.title = 'TEST_RESULT ' + JSON.stringify(result);
    statusEl.textContent = document.title;
    console.log(document.title);
  })();
}
