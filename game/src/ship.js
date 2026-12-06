// The Kestrel: position, velocity, heading and the physics of drift.
// Thrust accelerates, space barely slows her — coasting is how you save fuel.

import { SHIP_START, MAX_SPEED, DRAG_PER_SECOND, VIEW_WIDTH, VIEW_HEIGHT, HUD_HEIGHT } from './config.js';

export function createShip() {
  return {
    x: SHIP_START.x,
    y: SHIP_START.y,
    vx: 0,
    vy: 0,
    heading: -Math.PI / 4,
    thrusting: false,
    thrustX: 0,
    thrustY: 0,
  };
}

// accelX/accelY is the thrust vector main.js decided on (keys or autopilot).
// Returns true while the engines burn.
export function stepShip(ship, accelX, accelY, dt) {
  ship.thrustX = accelX;
  ship.thrustY = accelY;
  ship.thrusting = accelX !== 0 || accelY !== 0;
  if (ship.thrusting) {
    ship.vx += accelX * dt;
    ship.vy += accelY * dt;
    ship.heading = Math.atan2(accelY, accelX);
  }
  const drag = Math.max(0, 1 - DRAG_PER_SECOND * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The Reach is charted space: the chart edge turns her around softly.
  if (ship.x < 16) { ship.x = 16; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > VIEW_WIDTH - 16) { ship.x = VIEW_WIDTH - 16; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < HUD_HEIGHT + 16) { ship.y = HUD_HEIGHT + 16; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > VIEW_HEIGHT - 16) { ship.y = VIEW_HEIGHT - 16; ship.vy = -Math.abs(ship.vy) * 0.5; }
  if (speed > 4 && !ship.thrusting) ship.heading = Math.atan2(ship.vy, ship.vx);
  return ship.thrusting;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
