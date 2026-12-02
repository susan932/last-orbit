// LAST ORBIT — entities.js
// Enemies (polar motion around the core), bullets, explosion particles and
// floating score text. Everything simulates in base units around the origin
// (the core); render.js turns polar coordinates into screen pixels.

import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

export function polarToXY(angle, radius) {
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
}

export function angleDelta(from, to) {
  // Shortest signed turn from one angle to another, in (-PI, PI].
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d <= -Math.PI) d += TAU;
  return d;
}

// ---- enemies ----

let enemyId = 0;

export function createEnemy(type, angle, wave) {
  const def = CONFIG.enemies[type];
  const speed = def.speed * Math.pow(CONFIG.waveSpeedGrowth, wave - 1);
  return {
    id: ++enemyId,
    type,
    angle,
    r: CONFIG.spawnRadius + Math.random() * 30, // stagger the deep-space entry
    hp: def.hp,
    maxHp: def.hp,
    speed,
    radius: def.radius,
    points: def.points,
    color: def.color,
    phase: Math.random() * TAU, // weaver's sine phase
    fireTimer: 1.2 + Math.random() * 1.2, // stinger's first shot
    holding: false, // a stinger that reached its hold radius
    wobble: (Math.random() - 0.5) * 0.12, // drifter's slow angular drift
  };
}

export function updateEnemy(enemy, dt, time) {
  const def = CONFIG.enemies[enemy.type];
  if (enemy.type === 'stinger' && enemy.r <= CONFIG.stingerHoldRadius) {
    // A stinger parks at range and shoots: it stops closing in.
    enemy.holding = true;
    enemy.r = CONFIG.stingerHoldRadius;
    return;
  }
  enemy.r -= enemy.speed * dt;
  if (enemy.type === 'weaver') {
    // Sine-weave: the angle swings as the weaver closes in.
    enemy.angle += Math.sin(time * 2.2 + enemy.phase) * 0.9 * dt;
  } else if (enemy.type === 'drifter') {
    enemy.angle += enemy.wobble * dt;
  } else if (enemy.type === 'bulker') {
    enemy.angle += Math.sin(time * 0.8 + enemy.phase) * 0.12 * dt;
  }
  void def;
}

// ---- bullets ----

export function createPodBullet(angle, orbitRadius) {
  return { angle, r: orbitRadius + 14, speed: CONFIG.bulletSpeed, dead: false };
}

export function updatePodBullet(bullet, dt) {
  bullet.r += bullet.speed * dt;
  if (bullet.r > CONFIG.despawnRadius) bullet.dead = true;
}

export function createEnemyBullet(fromX, fromY, toX, toY) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  const speed = CONFIG.enemyBulletSpeed;
  return {
    x: fromX, y: fromY,
    vx: (dx / len) * speed, vy: (dy / len) * speed,
    radius: CONFIG.enemyBulletRadius,
    life: 4, dead: false,
  };
}

export function updateEnemyBullet(bullet, dt) {
  bullet.x += bullet.vx * dt;
  bullet.y += bullet.vy * dt;
  bullet.life -= dt;
  if (bullet.life <= 0 || Math.hypot(bullet.x, bullet.y) > CONFIG.worldEdge) bullet.dead = true;
}

// ---- particles & floating text ----

export function burst(particles, x, y, color, count = 18, power = 130) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * TAU;
    const v = (0.3 + Math.random() * 0.7) * power;
    particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.5 + Math.random() * 0.5, maxLife: 1,
      color, size: 1.5 + Math.random() * 2.5,
    });
  }
  // Normalise maxLife to the actual life so the fade is honest.
  for (let i = particles.length - count; i < particles.length; i++) {
    particles[i].maxLife = particles[i].life;
  }
}

export function updateParticles(particles, dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.985;
    p.vy *= 0.985;
    p.life -= dt;
  }
  return particles.filter((p) => p.life > 0);
}

export function addFloatText(texts, x, y, text, color = '#ffd34d', size = 22) {
  texts.push({ x, y, text, color, size, life: 1.3, maxLife: 1.3 });
}

export function updateFloatTexts(texts, dt) {
  for (const t of texts) {
    t.y -= 26 * dt; // drift upward as it fades
    t.life -= dt;
  }
  return texts.filter((t) => t.life > 0);
}

// ---- scoring band ----

export function bandMultiplier(r) {
  if (r < CONFIG.dangerRadius) return CONFIG.bandMultipliers.danger;
  if (r < CONFIG.bandEdges.near) return CONFIG.bandMultipliers.near;
  if (r < CONFIG.bandEdges.mid) return CONFIG.bandMultipliers.mid;
  return CONFIG.bandMultipliers.deep;
}

export function bandName(r) {
  if (r < CONFIG.dangerRadius) return 'DANGER x5';
  if (r < CONFIG.bandEdges.near) return 'NEAR x3';
  if (r < CONFIG.bandEdges.mid) return 'MID x2';
  return 'DEEP x1';
}
