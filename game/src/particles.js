// Particles: engine exhaust, scan sparkles and discovery bursts.
// One pooled list, updated and drawn by main/render — no allocation storms.

export function createParticles() {
  return { list: [] };
}

function spawn(particles, particle) {
  if (particles.list.length < 420) particles.list.push(particle);
}

export function spawnExhaust(particles, ship, nextRandom) {
  const backX = ship.x - Math.cos(ship.heading) * 13;
  const backY = ship.y - Math.sin(ship.heading) * 13;
  for (let i = 0; i < 2; i++) {
    const spread = (nextRandom() - 0.5) * 0.7;
    const angle = ship.heading + Math.PI + spread;
    const speed = 60 + nextRandom() * 70;
    spawn(particles, {
      x: backX, y: backY,
      vx: Math.cos(angle) * speed + ship.vx * 0.35,
      vy: Math.sin(angle) * speed + ship.vy * 0.35,
      life: 0, ttl: 0.45 + nextRandom() * 0.4,
      size: 2.4 + nextRandom() * 2.6,
      color: nextRandom() < 0.5 ? '#ffb35c' : '#7fd4ff',
      drag: 2.2, shrink: true,
    });
  }
}

export function spawnScanSparkles(particles, planet, nextRandom) {
  const angle = nextRandom() * Math.PI * 2;
  const distance = planet.orbitRadius * (0.82 + nextRandom() * 0.3);
  spawn(particles, {
    x: planet.x + Math.cos(angle) * distance,
    y: planet.y + Math.sin(angle) * distance,
    vx: Math.cos(angle + Math.PI / 2) * 26,
    vy: Math.sin(angle + Math.PI / 2) * 26,
    life: 0, ttl: 0.7 + nextRandom() * 0.5,
    size: 1.6 + nextRandom() * 1.8,
    color: '#aef3ff', drag: 0.4, shrink: true,
  });
}

export function spawnDiscoveryBurst(particles, planet, nextRandom) {
  for (let i = 0; i < 42; i++) {
    const angle = (i / 42) * Math.PI * 2 + nextRandom() * 0.3;
    const speed = 50 + nextRandom() * 130;
    spawn(particles, {
      x: planet.x, y: planet.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0, ttl: 0.8 + nextRandom() * 0.7,
      size: 2 + nextRandom() * 3,
      color: i % 3 === 0 ? '#ffe9a8' : planet.color,
      drag: 1.6, shrink: true,
    });
  }
}

export function updateParticles(particles, dt) {
  const list = particles.list;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life += dt;
    if (p.life >= p.ttl) {
      list.splice(i, 1);
      continue;
    }
    const drag = Math.max(0, 1 - p.drag * dt);
    p.vx *= drag;
    p.vy *= drag;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles.list) {
    const fade = 1 - p.life / p.ttl;
    ctx.globalAlpha = Math.max(0, fade);
    ctx.fillStyle = p.color;
    const size = p.shrink ? p.size * (0.4 + 0.6 * fade) : p.size;
    ctx.beginPath();
    ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
