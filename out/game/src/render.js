// All drawing: the Reach itself, the Kestrel, and the title / end overlays.
// Planets are drawn as shaded worlds with craters; the ringed one gets its
// braided ring; surveyed sites carry a gold survey mark.

import { VIEW_WIDTH, VIEW_HEIGHT } from './config.js';
import { drawParticles } from './particles.js';
import { drawHud, drawLogPanel } from './hud.js';

export function drawScene(ctx, state, time) {
  drawSpace(ctx, state, time);
  drawBelts(ctx, state);
  drawPlanets(ctx, state, time);
  drawCourseMarker(ctx, state, time);
  drawParticles(ctx, state.particles);
  drawShip(ctx, state, time);
  drawHud(ctx, state);
  drawLogPanel(ctx, state.log);
  if (state.phase === 'title') drawTitle(ctx, state, time);
  if (state.phase === 'end') drawEnd(ctx, state);
}

// The static sky (gradient, nebulae, starfield) is painted once per world
// onto an offscreen canvas and blitted each frame; only the brightest stars
// twinkle live on top. Same for each planet's body — sprites are cached.
let backgroundCache = { world: null, canvas: null };
const planetSprites = new Map();

function backgroundCanvas(world) {
  if (backgroundCache.world === world) return backgroundCache.canvas;
  const canvas = document.createElement('canvas');
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, '#060a1a');
  gradient.addColorStop(0.55, '#081026');
  gradient.addColorStop(1, '#04060f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  for (const nebula of world.nebulae) {
    const glow = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
    glow.addColorStop(0, nebula.color + '55');
    glow.addColorStop(1, nebula.color + '00');
    ctx.fillStyle = glow;
    ctx.fillRect(nebula.x - nebula.radius, nebula.y - nebula.radius, nebula.radius * 2, nebula.radius * 2);
  }
  for (const star of world.stars) {
    ctx.globalAlpha = 0.3 + star.layer * 0.22;
    ctx.fillStyle = star.layer === 2 ? '#ffffff' : '#bcd2ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  backgroundCache = { world, canvas };
  return canvas;
}

function planetSprite(planet) {
  if (planetSprites.has(planet)) return planetSprites.get(planet);
  const half = Math.ceil(planet.radius * (planet.id === 'aurora' ? 2.0 : 1.15));
  const canvas = document.createElement('canvas');
  canvas.width = half * 2;
  canvas.height = half * 2;
  const ctx = canvas.getContext('2d');
  ctx.translate(half, half);
  const body = ctx.createRadialGradient(
    -planet.radius * 0.4, -planet.radius * 0.4, planet.radius * 0.15,
    0, 0, planet.radius,
  );
  body.addColorStop(0, planet.color);
  body.addColorStop(1, planet.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, planet.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (const crater of planet.craters) {
    ctx.beginPath();
    ctx.arc(crater.x, crater.y, crater.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  if (planet.id === 'aurora') {
    ctx.save();
    ctx.rotate(-0.32);
    ctx.scale(1, 0.34);
    ctx.strokeStyle = 'rgba(255, 205, 225, 0.8)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, planet.radius * 1.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(190, 120, 160, 0.6)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, planet.radius * 1.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const sprite = { canvas, half };
  planetSprites.set(planet, sprite);
  return sprite;
}

function drawSpace(ctx, state, time) {
  ctx.drawImage(backgroundCanvas(state.world), 0, 0);
  // Live twinkle on the brightest layer only — cheap, and the sky breathes.
  for (const star of state.world.stars) {
    if (star.layer !== 2) continue;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.9 + star.twinklePhase));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawBelts(ctx, state) {
  for (const planet of state.world.planets) {
    if (!planet.belt) continue;
    ctx.strokeStyle = 'rgba(216, 160, 110, 0.10)';
    ctx.lineWidth = planet.beltOuter - planet.beltInner;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, (planet.beltInner + planet.beltOuter) / 2, 0, Math.PI * 2);
    ctx.stroke();
    for (const rock of planet.rocks) {
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.spin);
      ctx.fillStyle = `rgba(196, 164, 128, ${rock.shade})`;
      ctx.fillRect(-rock.size / 2, -rock.size / 3, rock.size, rock.size * 0.66);
      ctx.restore();
    }
  }
}

function drawPlanets(ctx, state, time) {
  for (const planet of state.world.planets) {
    const isTarget = state.scanning === planet;
    // Orbit ring: the scan zone.
    ctx.strokeStyle = planet.surveyed
      ? 'rgba(255, 233, 168, 0.55)'
      : isTarget
        ? 'rgba(174, 243, 255, 0.95)'
        : 'rgba(150, 180, 230, 0.35)';
    ctx.lineWidth = isTarget ? 2.5 : 1.5;
    ctx.setLineDash([7, 7]);
    ctx.lineDashOffset = -time * 12;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.orbitRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Scan progress arc.
    if (planet.scanProgress > 0 && !planet.surveyed) {
      ctx.strokeStyle = '#aef3ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, planet.orbitRadius, -Math.PI / 2, -Math.PI / 2 + planet.scanProgress * Math.PI * 2);
      ctx.stroke();
      // A sweeping scan beam from ship to world.
      if (state.ship) {
        const beam = ctx.createLinearGradient(state.ship.x, state.ship.y, planet.x, planet.y);
        beam.addColorStop(0, 'rgba(174,243,255,0.5)');
        beam.addColorStop(1, 'rgba(174,243,255,0.02)');
        ctx.strokeStyle = beam;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(state.ship.x, state.ship.y);
        ctx.lineTo(planet.x, planet.y);
        ctx.stroke();
      }
    }

    // The world itself, from its cached sprite.
    const sprite = planetSprite(planet);
    ctx.drawImage(sprite.canvas, planet.x - sprite.half, planet.y - sprite.half);

    // Survey mark.
    if (planet.surveyed) {
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillStyle = '#ffe9a8';
      ctx.textAlign = 'center';
      ctx.fillText('◆ SURVEYED', planet.x, planet.y - planet.radius - 24);
    }

    // Name and kind.
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = '#eaf3ff';
    ctx.textAlign = 'center';
    ctx.fillText(planet.name, planet.x, planet.y + planet.radius + 18);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#8fa8cc';
    const tags = [planet.kind];
    if (planet.cache && !planet.surveyed) tags.push('cache signature');
    if (planet.belt) tags.push('asteroid belt');
    ctx.fillText(tags.join(' · '), planet.x, planet.y + planet.radius + 33);
    ctx.textAlign = 'left';
  }
}

function drawCourseMarker(ctx, state, time) {
  const marker = state.courseMarker;
  if (!marker || state.phase !== 'play') return;
  const pulse = 6 + Math.sin(time * 5) * 2;
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(marker.x, marker.y, pulse + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(marker.x - 10, marker.y);
  ctx.lineTo(marker.x + 10, marker.y);
  ctx.moveTo(marker.x, marker.y - 10);
  ctx.lineTo(marker.x, marker.y + 10);
  ctx.stroke();
}

function drawShip(ctx, state, time) {
  const ship = state.ship;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading);
  // Engine flame.
  if (ship.thrusting) {
    const flicker = 12 + Math.sin(time * 42) * 4 + Math.random() * 3;
    const flame = ctx.createLinearGradient(-10, 0, -10 - flicker, 0);
    flame.addColorStop(0, 'rgba(255, 220, 150, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 150, 60, 0.7)');
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.lineTo(-10 - flicker, 0);
    ctx.lineTo(-9, 4);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a lean survey-ship silhouette — nose, swept wings, cockpit light.
  ctx.fillStyle = '#dfe9f5';
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.lineTo(-4, -5);
  ctx.lineTo(-11, -12);
  ctx.lineTo(-8, -3);
  ctx.lineTo(-8, 3);
  ctx.lineTo(-11, 12);
  ctx.lineTo(-4, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.arc(6, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb35c';
  ctx.fillRect(-9, -1.5, 4, 3);
  ctx.restore();

  // Name tag under the ship.
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(207, 226, 250, 0.85)';
  ctx.textAlign = 'center';
  ctx.fillText('KESTREL', ship.x, ship.y + 26);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state, time) {
  ctx.fillStyle = `rgba(3, 5, 12, ${0.55 * state.fade})`;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.globalAlpha = state.fade;
  ctx.textAlign = 'center';
  ctx.font = '700 64px system-ui, sans-serif';
  ctx.fillStyle = '#eaf3ff';
  ctx.fillText('DEEP DRIFT', VIEW_WIDTH / 2, 300);
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillStyle = '#7fd4ff';
  ctx.fillText('— THE KESTREL SURVEY —', VIEW_WIDTH / 2, 342);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#c4d4ee';
  ctx.fillText('Chart all seven sites of the Vesper Reach before the fuel, the hull,', VIEW_WIDTH / 2, 396);
  ctx.fillText('or the mission clock runs out. Drift is free. Thrust is not.', VIEW_WIDTH / 2, 420);
  const blink = 0.55 + 0.45 * Math.sin(time * 3);
  ctx.globalAlpha = state.fade * blink;
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW_WIDTH / 2, 486);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state) {
  ctx.fillStyle = `rgba(3, 5, 12, ${0.62 * state.fade})`;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // A panel behind the debrief text, so it never fights the chart beneath.
  ctx.fillStyle = `rgba(4, 7, 16, ${0.66 * state.fade})`;
  ctx.fillRect(168, 148, VIEW_WIDTH - 336, 528);
  ctx.strokeStyle = `rgba(127, 212, 255, ${0.25 * state.fade})`;
  ctx.strokeRect(168.5, 148.5, VIEW_WIDTH - 337, 527);
  ctx.globalAlpha = state.fade;
  ctx.textAlign = 'center';
  ctx.font = '700 46px system-ui, sans-serif';
  ctx.fillStyle = state.won ? '#ffe9a8' : '#ff9a7a';
  ctx.fillText(state.endTitle, VIEW_WIDTH / 2, 218);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#c4d4ee';
  ctx.fillText(state.endLine, VIEW_WIDTH / 2, 256);

  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillStyle = '#eaf3ff';
  ctx.fillText(`SURVEY DATA  ${state.data}      SITES  ${state.surveyed} / 7      FUEL LEFT  ${Math.ceil(state.fuel)}      HULL  ${Math.ceil(state.hull)}`, VIEW_WIDTH / 2, 312);

  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = '#7fd4ff';
  ctx.fillText('WHAT THE KESTREL FOUND', VIEW_WIDTH / 2, 356);
  ctx.font = '13.5px system-ui, sans-serif';
  let y = 384;
  for (const planet of state.world.planets) {
    if (!planet.surveyed) continue;
    ctx.fillStyle = '#ffe9a8';
    const text = planet.discovery.length > 118 ? planet.discovery.slice(0, 117) + '…' : planet.discovery;
    ctx.fillText(text, VIEW_WIDTH / 2, y);
    y += 24;
  }
  if (state.surveyed === 0) {
    ctx.fillStyle = '#8fa8cc';
    ctx.fillText('Nothing. The Reach keeps its secrets — this time.', VIEW_WIDTH / 2, y);
  }
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('PRESS ENTER TO FLY AGAIN', VIEW_WIDTH / 2, 640);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}
