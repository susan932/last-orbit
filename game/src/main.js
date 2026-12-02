// LAST ORBIT — main.js
// The state machine (title / playing / paused / gameover), collision, the
// scoring rule, wave flow and the window.__orbit hooks the smoke test and
// the staged screenshots use: state() snapshots the game, stage(name) poses
// a frozen scene for a screenshot.

import { CONFIG } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  polarToXY, angleDelta,
  createEnemy, updateEnemy,
  createPodBullet, updatePodBullet,
  createEnemyBullet, updateEnemyBullet,
  burst, updateParticles,
  addFloatText, updateFloatTexts,
  bandMultiplier,
} from './entities.js';
import { createDirector, directorUpdate, directorDone } from './waves.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

const HI_KEY = 'last-orbit-hi';

function loadHi() {
  try {
    const v = Number(window.localStorage.getItem(HI_KEY));
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  } catch {
    return 0; // localStorage may be unavailable; the game plays on regardless.
  }
}
function saveHi(v) {
  try {
    window.localStorage.setItem(HI_KEY, String(v));
  } catch {
    // See loadHi(): never let storage break the game.
  }
}

const game = {
  screen: 'title', // title | playing | paused | gameover
  time: 0, // the animation clock; frozen while a staged scene is posed
  frozen: false, // a staged scene stops the simulation but keeps rendering
  score: 0,
  hi: loadHi(),
  lives: CONFIG.startLives,
  wave: 1,
  chain: 0,
  lastKillTime: -99,
  nextExtraAt: CONFIG.extraLifeEvery,
  pod: { angle: -Math.PI / 2, orbit: 1, alive: true, invulnUntil: 0, respawnTimer: 0 },
  enemies: [],
  bullets: [],
  enemyBullets: [],
  particles: [],
  texts: [],
  banner: null,
  flash: 0,
  shake: 0,
  director: null,
  intermission: 0,
  fireTimer: 0,
  muted: false,
  newBest: false,
  stats: { kills: 0, shots: 0 },
};

function showBanner(text, sub, dur, color) {
  game.banner = { text, sub: sub || '', dur, color: color || '#ffd34d', at: game.time };
}

function view() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h, cx: w / 2, cy: h / 2, s: Math.min(w, h) / 720 };
}

function resetRun() {
  game.score = 0;
  game.lives = CONFIG.startLives;
  game.wave = 1;
  game.chain = 0;
  game.lastKillTime = -99;
  game.nextExtraAt = CONFIG.extraLifeEvery;
  game.pod = { angle: -Math.PI / 2, orbit: 1, alive: true, invulnUntil: 0, respawnTimer: 0 };
  game.enemies = [];
  game.bullets = [];
  game.enemyBullets = [];
  game.particles = [];
  game.texts = [];
  game.banner = null;
  game.flash = 0;
  game.shake = 0;
  game.director = null;
  game.intermission = 0;
  game.fireTimer = 0;
  game.newBest = false;
  game.stats = { kills: 0, shots: 0 };
}

function startGame() {
  resetRun();
  game.screen = 'playing';
  startWave(1);
}

function startWave(n) {
  game.wave = n;
  game.director = createDirector(n);
  game.intermission = 0;
  showBanner(`WAVE ${n}`, n === 1 ? 'DEFEND THE CORE' : '', 2.2, '#9fe8ff');
  audio.horn();
}

function addScore(total, x, y, mult) {
  game.score += total;
  addFloatText(game.texts, x, y, mult > 1 ? `+${total} x${mult}` : `+${total}`);
  while (game.score >= game.nextExtraAt) {
    game.nextExtraAt += CONFIG.extraLifeEvery;
    if (game.lives < CONFIG.maxLives) {
      game.lives++;
      showBanner('EXTRA POD', '+1 POD', 1.8, '#7dff9e');
      audio.extraLife();
    }
  }
}

function killEnemy(enemy, index) {
  const pos = polarToXY(enemy.angle, enemy.r);
  const mult = bandMultiplier(enemy.r);
  if (game.time - game.lastKillTime <= CONFIG.chainWindow) game.chain++;
  else game.chain = 1;
  game.lastKillTime = game.time;
  const total = enemy.points * mult + CONFIG.chainBonus * game.chain;
  addScore(total, pos.x, pos.y - 24, mult);
  burst(game.particles, pos.x, pos.y, enemy.color, enemy.type === 'bulker' ? 30 : 18, 150);
  audio.kill();
  game.stats.kills++;
  game.enemies.splice(index, 1);
}

function losePod(cause) {
  if (!game.pod.alive || game.time < game.pod.invulnUntil) return;
  const pos = polarToXY(game.pod.angle, CONFIG.orbits[game.pod.orbit]);
  burst(game.particles, pos.x, pos.y, '#5eeaff', 26, 170);
  audio.podDown();
  game.lives--;
  game.shake = 14;
  game.chain = 0;
  game.pod.alive = false;
  game.pod.respawnTimer = 1.0;
  if (game.lives <= 0) {
    gameOver();
    return;
  }
  if (cause === 'stinger') {
    showBanner('POD DOWN', 'STINGER FIRE', 2.0, '#ff5f5f');
  } else if (cause === 'ram') {
    showBanner('POD DOWN', 'RAMMED BY HOSTILE', 2.0, '#ff5f5f');
  }
}

function coreBreach(enemy, index) {
  const pos = polarToXY(enemy.angle, enemy.r);
  burst(game.particles, pos.x, pos.y, '#ff7a2f', 34, 200);
  burst(game.particles, 0, 0, '#ffd34d', 24, 160);
  audio.breach();
  game.flash = 1;
  game.shake = 18;
  game.enemies.splice(index, 1);
  showBanner('CORE BREACH', 'POD LOST', 2.2, '#ff5f5f');
  losePod('breach');
}

function gameOver() {
  game.screen = 'gameover';
  game.newBest = game.score > game.hi;
  if (game.newBest) {
    game.hi = game.score;
    saveHi(game.hi);
  }
  game.pod.alive = false;
}

// ---- per-frame update while playing ----

function updatePlaying(dt) {
  const v = view();
  const pod = game.pod;

  // --- steering: keys answer in the same frame ---
  if (pod.alive) {
    if (input.left()) pod.angle -= CONFIG.podAngularSpeed * dt;
    if (input.right()) pod.angle += CONFIG.podAngularSpeed * dt;
    if (input.pressed('up')) pod.orbit = Math.max(0, pod.orbit - 1);
    if (input.pressed('down')) pod.orbit = Math.min(CONFIG.orbits.length - 1, pod.orbit + 1);
    // Mouse aim: the pod chases the cursor's angle and nearest orbit, but a
    // key press in this frame takes over until the mouse moves again.
    const m = input.mouse();
    if (m.inside && performance.now() - m.movedAt < 1500 && !input.left() && !input.right()) {
      const dx = m.x - v.cx, dy = m.y - v.cy;
      const targetAngle = Math.atan2(dy, dx);
      const dist = Math.hypot(dx, dy) / v.s;
      let nearest = 0;
      for (let i = 1; i < CONFIG.orbits.length; i++) {
        if (Math.abs(CONFIG.orbits[i] - dist) < Math.abs(CONFIG.orbits[nearest] - dist)) nearest = i;
      }
      pod.orbit = nearest;
      const d = angleDelta(pod.angle, targetAngle);
      const step = CONFIG.mouseAngularSpeed * dt;
      pod.angle += Math.abs(d) <= step ? d : Math.sign(d) * step;
    }
    // --- firing ---
    game.fireTimer -= dt;
    if (input.firing() && game.fireTimer <= 0) {
      game.bullets.push(createPodBullet(pod.angle, CONFIG.orbits[pod.orbit]));
      game.fireTimer = CONFIG.fireCooldown;
      audio.shoot();
      game.stats.shots++;
    }
  } else {
    pod.respawnTimer -= dt;
    if (pod.respawnTimer <= 0 && game.lives > 0) {
      pod.alive = true;
      pod.orbit = 1;
      pod.invulnUntil = game.time + 2;
    }
  }

  // --- the wave director feeds enemies in ---
  if (game.director && !directorDone(game.director)) {
    for (const type of directorUpdate(game.director, dt)) {
      const angle = Math.random() * Math.PI * 2;
      game.enemies.push(createEnemy(type, angle, game.wave));
    }
  } else if (game.director && game.enemies.length === 0) {
    // Wave cleared: a bonus, a breath, then the next wave.
    if (game.intermission <= 0) {
      const bonus = CONFIG.waveClearBonus(game.wave);
      game.score += bonus;
      showBanner('WAVE CLEAR', `+${bonus} BONUS`, 2.0, '#7dff9e');
      audio.waveClear();
      game.intermission = CONFIG.intermission;
    }
  }
  if (game.intermission > 0) {
    game.intermission -= dt;
    if (game.intermission <= 0 && game.screen === 'playing') startWave(game.wave + 1);
  }

  // --- enemies: move, stingers shoot, breaches ---
  const podPos = polarToXY(pod.angle, CONFIG.orbits[pod.orbit]);
  for (let i = game.enemies.length - 1; i >= 0; i--) {
    const e = game.enemies[i];
    updateEnemy(e, dt, game.time);
    if (e.type === 'stinger' && e.holding && pod.alive) {
      e.fireTimer -= dt;
      if (e.fireTimer <= 0) {
        const p = polarToXY(e.angle, e.r);
        game.enemyBullets.push(createEnemyBullet(p.x, p.y, podPos.x, podPos.y));
        audio.enemyShoot();
        e.fireTimer = CONFIG.stingerFireInterval * (0.9 + Math.random() * 0.2);
      }
    }
    if (e.r <= CONFIG.coreRadius + e.radius * 0.6) {
      coreBreach(e, i);
      if (game.screen !== 'playing') return; // game over ends the update
      continue;
    }
    // A hostile ramming the pod destroys them both; the pod pays a life.
    if (pod.alive && game.time >= pod.invulnUntil) {
      const p = polarToXY(e.angle, e.r);
      const d = Math.hypot(p.x - podPos.x, p.y - podPos.y);
      if (d < CONFIG.podRadius + e.radius - 2) {
        burst(game.particles, p.x, p.y, e.color, 16, 140);
        game.enemies.splice(i, 1);
        losePod('ram');
        if (game.screen !== 'playing') return;
      }
    }
  }

  // --- pod bullets vs enemies ---
  for (let bi = game.bullets.length - 1; bi >= 0; bi--) {
    const b = game.bullets[bi];
    updatePodBullet(b, dt);
    if (b.dead) {
      game.bullets.splice(bi, 1);
      continue;
    }
    const bp = polarToXY(b.angle, b.r);
    for (let ei = game.enemies.length - 1; ei >= 0; ei--) {
      const e = game.enemies[ei];
      const ep = polarToXY(e.angle, e.r);
      if (Math.hypot(bp.x - ep.x, bp.y - ep.y) < e.radius + CONFIG.bulletRadius + 2) {
        game.bullets.splice(bi, 1);
        e.hp--;
        burst(game.particles, ep.x, ep.y, e.color, 6, 80);
        if (e.hp <= 0) killEnemy(e, ei);
        break;
      }
    }
  }

  // --- stinger bullets vs the pod ---
  for (let i = game.enemyBullets.length - 1; i >= 0; i--) {
    const b = game.enemyBullets[i];
    updateEnemyBullet(b, dt);
    if (b.dead) {
      game.enemyBullets.splice(i, 1);
      continue;
    }
    if (pod.alive && game.time >= pod.invulnUntil) {
      if (Math.hypot(b.x - podPos.x, b.y - podPos.y) < CONFIG.podRadius + b.radius) {
        game.enemyBullets.splice(i, 1);
        losePod('stinger');
        if (game.screen !== 'playing') return;
      }
    }
  }

  // --- decay: chain, flash, shake, banner, fx ---
  if (game.chain > 0 && game.time - game.lastKillTime > CONFIG.chainWindow) game.chain = 0;
  game.flash = Math.max(0, game.flash - dt * 1.4);
  game.shake = Math.max(0, game.shake - dt * 26);
  if (game.banner && game.time - game.banner.at > game.banner.dur) game.banner = null;
  game.particles = updateParticles(game.particles, dt);
  game.texts = updateFloatTexts(game.texts, dt);
}

function update(dt) {
  // Global keys, on every screen.
  if (input.pressed('mute')) {
    game.muted = audio.toggleMute();
  }
  if (input.pressed('restart')) {
    audio.unlock();
    audio.click();
    startGame();
    return;
  }
  if (game.screen === 'title') {
    if (input.pressed('start') || input.clicked()) {
      audio.unlock();
      audio.click();
      startGame();
    }
  } else if (game.screen === 'playing') {
    if (input.pressed('pause')) {
      game.screen = 'paused';
      return;
    }
    updatePlaying(dt);
  } else if (game.screen === 'paused') {
    if (input.pressed('pause')) game.screen = 'playing';
  } else if (game.screen === 'gameover') {
    if (input.pressed('start') || input.clicked()) {
      audio.unlock();
      audio.click();
      startGame();
    }
  }
}

// ---- the frame loop ----

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (!game.frozen) {
    game.time += dt;
    update(dt);
  }
  render(ctx, game, view());
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- hooks for the smoke test and the staged screenshots ----

function snapshot() {
  return {
    screen: game.screen,
    score: game.score,
    hi: game.hi,
    lives: game.lives,
    wave: game.wave,
    chain: game.chain,
    enemies: game.enemies.map((e) => ({ type: e.type, angle: e.angle, r: e.r, hp: e.hp })),
    enemyCount: game.enemies.length,
    podAlive: game.pod.alive,
    podAngle: game.pod.angle,
    podOrbit: game.pod.orbit,
    bullets: game.bullets.length,
    frozen: game.frozen,
    time: game.time,
  };
}

function stageScene(name) {
  game.frozen = true;
  game.time = 12.0; // a fixed clock: pulses sit mid-cycle, prompts stay lit
  game.particles = [];
  game.enemyBullets = [];
  game.bullets = [];
  game.texts = [];
  game.banner = null;
  game.flash = 0;
  game.shake = 0;
  game.chain = 0;
  game.lastKillTime = -99;
  game.newBest = false;
  game.director = { wave: 1, queue: [], total: 0, spawned: 0, timer: 0, interval: 1 };

  const put = (type, angle, r, hp) => {
    const e = createEnemy(type, angle, 1);
    e.r = r;
    if (hp !== undefined) e.hp = hp;
    if (type === 'stinger' && r <= CONFIG.stingerHoldRadius) e.holding = true;
    game.enemies.push(e);
    return e;
  };

  if (name === 'title') {
    game.screen = 'title';
    game.score = 0;
    game.hi = Math.max(game.hi, 24680);
    game.lives = 3;
    game.wave = 1;
    game.enemies = [];
    game.pod.alive = true;
    game.pod.angle = -Math.PI / 2;
    game.pod.orbit = 1;
  } else if (name === 'cover') {
    // Wave 3, mid-fight: a stinger just died in the danger ring for +750 x5.
    game.screen = 'playing';
    game.score = 12450;
    game.hi = Math.max(game.hi, 24680);
    game.lives = 3;
    game.wave = 3;
    game.chain = 6;
    game.lastKillTime = game.time;
    game.pod = { angle: -0.6, orbit: 2, alive: true, invulnUntil: 0, respawnTimer: 0 };
    game.enemies = [];
    const d = put('drifter', -2.2, 150); // inside the danger ring, halo on
    put('weaver', 0.9, 300);
    put('stinger', 2.4, 238);
    put('bulker', 3.6, 330, 4);
    put('drifter', 1.8, 380);
    const dp = polarToXY(d.angle, d.r);
    addFloatText(game.texts, dp.x, dp.y - 28, '+750 x5', '#ffd34d', 26);
    game.bullets.push(createPodBullet(-0.6, CONFIG.orbits[2]));
    game.bullets[0].r = 300;
  } else if (name === 'siege') {
    // Wave 6, last pod, the swarm closing in from every side.
    game.screen = 'playing';
    game.score = 8920;
    game.hi = Math.max(game.hi, 24680);
    game.lives = 1;
    game.wave = 6;
    game.pod = { angle: 0.4, orbit: 1, alive: true, invulnUntil: 0, respawnTimer: 0 };
    game.enemies = [];
    put('drifter', -2.6, 170);
    put('weaver', -1.9, 240);
    put('stinger', -0.9, 238);
    put('drifter', -0.2, 300);
    put('bulker', 0.6, 290, 3);
    put('weaver', 1.1, 350);
    put('drifter', 1.7, 210);
    put('stinger', 2.2, 300);
    put('bulker', 2.8, 360, 4);
    put('drifter', 3.4, 160);
  } else if (name === 'gameover') {
    game.screen = 'gameover';
    game.score = 41780;
    game.hi = 41780;
    game.lives = 0;
    game.wave = 7;
    game.newBest = true;
    game.pod.alive = false;
    game.enemies = [];
    put('drifter', 0.5, 300);
    put('weaver', 2.2, 280);
    put('bulker', -2.0, 340, 4);
  } else if (name === 'reset') {
    // Back to a live title screen (unfrozen, hi kept).
    game.frozen = false;
    resetRun();
    game.screen = 'title';
  } else {
    throw new Error(`unknown stage: ${name}`);
  }
  return snapshot();
}

window.__orbit = { state: snapshot, stage: stageScene };
