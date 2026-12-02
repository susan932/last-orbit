// LAST ORBIT — render.js
// Every pixel the game draws: starfield, orbit rings, the pulsing danger
// ring, the reactor core, the pod, the four enemy sprites, bullets,
// particles, floating score text, the HUD (score top-centre, lives top-left,
// wave top-right), banners, and the title / pause / game-over screens.
// All simulation coordinates are base units around the core; this file turns
// them into screen pixels with the view's scale.

import { CONFIG } from './config.js';
import { polarToXY } from './entities.js';

const TAU = Math.PI * 2;

// A fixed starfield, generated once: 150 stars with a twinkle phase each.
const STARS = Array.from({ length: 150 }, () => ({
  x: Math.random(), y: Math.random(),
  r: 0.4 + Math.random() * 1.4,
  phase: Math.random() * TAU,
  speed: 0.6 + Math.random() * 1.8,
}));

function pad6(n) {
  return String(Math.max(0, Math.floor(n))).padStart(6, '0');
}

function font(weight, px, mono = false) {
  const family = mono ? '"Courier New", monospace' : '"Segoe UI", Arial, sans-serif';
  return `${weight} ${px}px ${family}`;
}

// Draw one enemy sprite at screen position (x, y), size in pixels. Used both
// in play and on the title screen's bestiary, so the two always match.
export function drawEnemyShape(ctx, type, x, y, size, time, hp = 1, aimAngle = null) {
  const def = CONFIG.enemies[type];
  ctx.save();
  ctx.translate(x, y);
  if (type === 'drifter') {
    ctx.rotate(time * 0.6);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(0, -size); ctx.lineTo(size * 0.7, 0);
    ctx.lineTo(0, size); ctx.lineTo(-size * 0.7, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.45); ctx.lineTo(size * 0.32, 0);
    ctx.lineTo(0, size * 0.45); ctx.lineTo(-size * 0.32, 0);
    ctx.closePath(); ctx.fill();
  } else if (type === 'weaver') {
    ctx.rotate(time * 1.1);
    ctx.fillStyle = def.color;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * size * 0.55, Math.sin(a) * size * 0.55, size * 0.42, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd7ea';
    ctx.beginPath(); ctx.arc(0, 0, size * 0.3, 0, TAU); ctx.fill();
  } else if (type === 'stinger') {
    // A green dart, nose toward its aim (the pod when holding, else the core).
    ctx.rotate(aimAngle !== null ? aimAngle : Math.PI / 2);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.3); ctx.lineTo(size * 0.55, size * 0.8);
    ctx.lineTo(0, size * 0.35); ctx.lineTo(-size * 0.55, size * 0.8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9ffe6';
    ctx.beginPath(); ctx.arc(0, -size * 0.4, size * 0.22, 0, TAU); ctx.fill();
  } else if (type === 'bulker') {
    ctx.rotate(time * 0.25);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + Math.PI / 6;
      const px = Math.cos(a) * size, py = Math.sin(a) * size;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffb37a';
    ctx.lineWidth = 2;
    ctx.stroke();
    // HP pips: one dot per hit point left, in a row above the hull.
    ctx.fillStyle = '#ffe1c2';
    const total = CONFIG.enemies.bulker.hp;
    for (let i = 0; i < total; i++) {
      ctx.beginPath();
      ctx.arc((i - (total - 1) / 2) * size * 0.42, -size * 1.35, i < hp ? 3 : 2, 0, TAU);
      if (i < hp) ctx.fill(); else ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPod(ctx, x, y, angle, size, invulnerable, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2); // the nose points radially outward
  if (invulnerable && Math.floor(time * 10) % 2 === 0) ctx.globalAlpha = 0.35;
  // Engine glow toward the core.
  const glow = ctx.createRadialGradient(0, size * 0.7, 0, 0, size * 0.7, size * 1.1);
  glow.addColorStop(0, 'rgba(94, 234, 255, 0.9)');
  glow.addColorStop(1, 'rgba(94, 234, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, size * 0.7, size * 1.1, 0, TAU); ctx.fill();
  // Hull: a cyan dart.
  ctx.fillStyle = '#5eeaff';
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.3); ctx.lineTo(size * 0.75, size * 0.9);
  ctx.lineTo(0, size * 0.4); ctx.lineTo(-size * 0.75, size * 0.9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8fbff';
  ctx.beginPath(); ctx.arc(0, -size * 0.25, size * 0.28, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, game, view) {
  const { w, h, cx, cy, s } = view;
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#070b1d');
  bg.addColorStop(0.55, '#05070f');
  bg.addColorStop(1, '#03040a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Two faint nebulae, fixed in the sky.
  for (const [nx, ny, nr, color] of [
    [0.2, 0.25, 0.42, 'rgba(88, 60, 180, 0.10)'],
    [0.82, 0.72, 0.5, 'rgba(16, 120, 130, 0.09)'],
  ]) {
    const g = ctx.createRadialGradient(w * nx, h * ny, 0, w * nx, h * ny, Math.min(w, h) * nr);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  // Stars, twinkling on the frozen-or-running clock.
  for (const star of STARS) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(game.time * star.speed + star.phase));
    ctx.globalAlpha = tw * 0.9;
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(star.x * w, star.y * h, star.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  void cx; void cy; void s;
}

function drawArena(ctx, game, view) {
  const { cx, cy, s } = view;
  // Orbit rings; the pod's current ring glows a touch brighter.
  CONFIG.orbits.forEach((orbit, i) => {
    ctx.beginPath();
    ctx.arc(cx, cy, orbit * s, 0, TAU);
    ctx.strokeStyle = i === game.pod.orbit ? 'rgba(94, 234, 255, 0.45)' : 'rgba(120, 170, 255, 0.16)';
    ctx.lineWidth = i === game.pod.orbit ? 2 : 1;
    ctx.stroke();
  });
  // The danger ring: a pulsing red circle. Inside it, kills pay x5.
  const pulse = 0.3 + 0.18 * Math.sin(game.time * 3.2);
  ctx.beginPath();
  ctx.arc(cx, cy, CONFIG.dangerRadius * s, 0, TAU);
  ctx.strokeStyle = `rgba(255, 64, 64, ${pulse + 0.25})`;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, CONFIG.dangerRadius * s, 0, TAU);
  ctx.fillStyle = 'rgba(255, 64, 64, 0.035)';
  ctx.fill();
  // The ring's label stays off the game-over screen, where it would ghost
  // through the big GAME OVER heading.
  if (game.screen !== 'gameover') {
    ctx.fillStyle = `rgba(255, 110, 110, ${0.55 + 0.3 * Math.sin(game.time * 3.2)})`;
    ctx.font = font('bold', 13);
    ctx.textAlign = 'center';
    ctx.fillText('DANGER x5', cx, cy - CONFIG.dangerRadius * s - 8);
  }
  // The reactor core: glow, rotating dashed guard ring, bright heart.
  const coreR = CONFIG.coreRadius * s;
  const breathe = 1 + 0.06 * Math.sin(game.time * 2.4);
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 3.2);
  glow.addColorStop(0, 'rgba(255, 190, 80, 0.5)');
  glow.addColorStop(0.4, 'rgba(255, 120, 60, 0.16)');
  glow.addColorStop(1, 'rgba(255, 120, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy, coreR * 3.2, 0, TAU); ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(game.time * 0.5);
  ctx.setLineDash([14, 10]);
  ctx.strokeStyle = 'rgba(255, 200, 110, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, coreR * 1.35, 0, TAU); ctx.stroke();
  ctx.restore();
  const heart = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * breathe);
  heart.addColorStop(0, '#fff6d8');
  heart.addColorStop(0.55, '#ffc46b');
  heart.addColorStop(1, '#ff7a2f');
  ctx.fillStyle = heart;
  ctx.beginPath(); ctx.arc(cx, cy, coreR * breathe, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(60, 20, 0, 0.85)';
  ctx.font = font('bold', Math.max(11, 13 * s));
  ctx.textAlign = 'center';
  ctx.fillText('CORE', cx, cy + 4 * s);
}

function drawEntities(ctx, game, view) {
  const { cx, cy, s } = view;
  // Pod bullets: bright cyan streaks flying radially outward.
  for (const b of game.bullets) {
    const p = polarToXY(b.angle, b.r);
    const x = cx + p.x * s, y = cy + p.y * s;
    ctx.strokeStyle = '#8ef4ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(b.angle) * (b.r - 12) * s, cy + Math.sin(b.angle) * (b.r - 12) * s);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = '#e8fbff';
    ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill();
  }
  // Stinger bullets: hot green-red orbs.
  for (const b of game.enemyBullets) {
    const x = cx + b.x * s, y = cy + b.y * s;
    const g = ctx.createRadialGradient(x, y, 0, x, y, b.radius * 2.4 * s);
    g.addColorStop(0, '#ffb3b3');
    g.addColorStop(0.5, '#ff5f5f');
    g.addColorStop(1, 'rgba(255, 95, 95, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, b.radius * 2.4 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffe1e1';
    ctx.beginPath(); ctx.arc(x, y, b.radius * 0.7 * s, 0, TAU); ctx.fill();
  }
  // Enemies, with a red warning halo on any already inside the danger ring.
  const podPos = polarToXY(game.pod.angle, CONFIG.orbits[game.pod.orbit]);
  for (const e of game.enemies) {
    const p = polarToXY(e.angle, e.r);
    const x = cx + p.x * s, y = cy + p.y * s;
    if (e.r < CONFIG.dangerRadius) {
      const halo = 0.35 + 0.25 * Math.sin(game.time * 6);
      ctx.strokeStyle = `rgba(255, 60, 60, ${halo})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y, (e.radius + 9) * s, 0, TAU); ctx.stroke();
    }
    let aim = null;
    if (e.type === 'stinger' && e.holding) {
      // A parked stinger aims at the pod.
      aim = Math.atan2(podPos.y - p.y, podPos.x - p.x) + Math.PI / 2;
    }
    drawEnemyShape(ctx, e.type, x, y, e.radius * s, game.time, e.hp, aim);
  }
  // The pod, unless it is waiting to respawn.
  if (game.pod.alive) {
    const p = polarToXY(game.pod.angle, CONFIG.orbits[game.pod.orbit]);
    drawPod(ctx, cx + p.x * s, cy + p.y * s, game.pod.angle, CONFIG.podRadius * s, game.pod.invulnUntil > game.time, game.time);
  }
  // Explosion particles.
  for (const p of game.particles) {
    const x = cx + p.x * s, y = cy + p.y * s;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(x, y, p.size * s, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Floating score text.
  for (const t of game.texts) {
    const x = cx + t.x * s, y = cy + t.y * s;
    ctx.globalAlpha = Math.min(1, (t.life / t.maxLife) * 1.6);
    ctx.font = font('bold', t.size * s);
    ctx.textAlign = 'center';
    ctx.fillStyle = t.color;
    ctx.shadowColor = t.color;
    ctx.shadowBlur = 12;
    ctx.fillText(t.text, x, y);
    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;
}

function drawHUD(ctx, game, view) {
  const { w, s } = view;
  const showBlink = game.frozen || Math.floor(game.time * 1.4) % 2 === 0;
  // Score, top centre, zero-padded to six digits.
  ctx.textAlign = 'center';
  ctx.font = font('bold', 34 * s, true);
  ctx.fillStyle = '#f2f6ff';
  ctx.shadowColor = 'rgba(94, 234, 255, 0.8)';
  ctx.shadowBlur = 14;
  ctx.fillText(pad6(game.score), w / 2, 40 * s);
  ctx.shadowBlur = 0;
  ctx.font = font('bold', 13 * s, true);
  ctx.fillStyle = '#8fa3c8';
  ctx.fillText(`HI ${pad6(game.hi)}`, w / 2, 62 * s);
  // Chain: only while a chain is alive.
  if (game.chain >= 2) {
    ctx.font = font('bold', 17 * s);
    ctx.fillStyle = '#ffb13d';
    ctx.fillText(`CHAIN x${game.chain}`, w / 2, 86 * s);
  }
  // Lives, top left, as little pod darts.
  ctx.textAlign = 'left';
  ctx.font = font('bold', 13 * s);
  ctx.fillStyle = '#8fa3c8';
  ctx.fillText('PODS', 18, 30 * s);
  for (let i = 0; i < game.lives; i++) {
    const x = 24 + i * 26;
    const y = 48 * s;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#5eeaff';
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.font = font('bold', 20 * s);
  ctx.fillStyle = '#f2f6ff';
  ctx.fillText(`WAVE ${game.wave}`, w - 18, 36 * s);
  ctx.font = font('bold', 12 * s);
  ctx.fillStyle = '#8fa3c8';
  const remaining = game.director ? game.director.queue.length + game.enemies.length : 0;
  ctx.fillText(game.screen === 'playing' ? `${remaining} HOSTILE${remaining === 1 ? '' : 'S'}` : '', w - 18, 56 * s);
  // Mute state, bottom right, small.
  if (game.muted) {
    ctx.textAlign = 'right';
    ctx.font = font('bold', 12 * s);
    ctx.fillStyle = '#5c6b8a';
    ctx.fillText('MUTED (M)', w - 14, view.h - 14);
  }
  void showBlink;
}

function drawBanner(ctx, game, view) {
  if (!game.banner) return;
  const { w, h } = view;
  const b = game.banner;
  const age = game.time - b.at;
  const inT = Math.min(1, age / 0.18);
  const outT = Math.max(0, Math.min(1, (b.dur - age) / 0.35));
  const alpha = Math.min(inT, outT);
  if (alpha <= 0) return;
  const scale = 0.85 + 0.15 * inT;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(w / 2, h * 0.38);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = font('bold', 52);
  ctx.fillStyle = b.color || '#ffd34d';
  ctx.shadowColor = b.color || '#ffd34d';
  ctx.shadowBlur = 24;
  ctx.fillText(b.text, 0, 0);
  ctx.shadowBlur = 0;
  if (b.sub) {
    ctx.font = font('bold', 18);
    ctx.fillStyle = '#dfe9ff';
    ctx.fillText(b.sub, 0, 34);
  }
  ctx.restore();
}

function drawTitle(ctx, game, view) {
  const { w, h, s } = view;
  ctx.fillStyle = 'rgba(3, 5, 12, 0.66)';
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2;
  let y = h * 0.13;
  ctx.textAlign = 'center';
  ctx.font = font('bold', Math.round(76 * s));
  ctx.fillStyle = '#ffd34d';
  ctx.shadowColor = 'rgba(255, 180, 60, 0.9)';
  ctx.shadowBlur = 30;
  ctx.fillText('LAST ORBIT', cx, y);
  ctx.shadowBlur = 0;
  y += 34 * s;
  ctx.font = font('bold', Math.round(19 * s));
  ctx.fillStyle = '#9fe8ff';
  ctx.fillText('DEFEND THE CORE  —  RISK IS THE SCORE', cx, y);
  // Bestiary: every enemy, its points and its tell.
  y += 52 * s;
  ctx.font = font('bold', Math.round(15 * s));
  ctx.fillStyle = '#8fa3c8';
  ctx.fillText('— KNOW THE SWARM —', cx, y);
  const rows = [
    ['drifter', 'DRIFTER', '50 PTS', 'slow amber diamond'],
    ['weaver', 'WEAVER', '80 PTS', 'pink triple, weaves'],
    ['stinger', 'STINGER', '120 PTS', 'green dart — shoots back!'],
    ['bulker', 'BULKER', '200 PTS', 'rust hexagon, 4 HP'],
  ];
  y += 18 * s;
  const rowH = 34 * s;
  const panelW = Math.min(560, w * 0.62);
  const x0 = cx - panelW / 2;
  rows.forEach(([type, name, pts, blurb], i) => {
    const ry = y + i * rowH;
    drawEnemyShape(ctx, type, x0 + 26, ry - 6, 12 * s, game.time, type === 'bulker' ? 4 : 1);
    ctx.textAlign = 'left';
    ctx.font = font('bold', Math.round(16 * s));
    ctx.fillStyle = '#f2f6ff';
    ctx.fillText(name, x0 + 52, ry);
    ctx.font = font('bold', Math.round(15 * s), true);
    ctx.fillStyle = '#ffd34d';
    ctx.fillText(pts, x0 + 168, ry);
    ctx.font = font('normal', Math.round(14 * s));
    ctx.fillStyle = '#8fa3c8';
    ctx.fillText(blurb, x0 + 258, ry);
  });
  y += rows.length * rowH + 8 * s;
  // Scoring rule + controls.
  ctx.textAlign = 'center';
  ctx.font = font('bold', Math.round(16 * s));
  ctx.fillStyle = '#ffd34d';
  ctx.fillText('KILLS PAY BY RANGE:  DEEP x1  ·  MID x2  ·  NEAR x3  ·  DANGER RING x5', cx, y);
  y += 28 * s;
  ctx.font = font('normal', Math.round(15 * s));
  ctx.fillStyle = '#dfe9ff';
  ctx.fillText('CHAIN KILLS WITHIN 2.2s FOR +25 x CHAIN  ·  EXTRA POD EVERY 15,000 PTS', cx, y);
  y += 30 * s;
  ctx.fillText('MOVE  ← → / A D      ·      SWITCH ORBIT  ↑ ↓ / W S      ·      FIRE  SPACE / CLICK', cx, y);
  y += 24 * s;
  ctx.fillStyle = '#8fa3c8';
  ctx.fillText('MOUSE AIMS THE POD  ·  P PAUSE  ·  M SOUND  ·  R INSTANT RESTART', cx, y);
  y += 46 * s;
  if (game.frozen || Math.floor(game.time * 1.4) % 2 === 0) {
    ctx.font = font('bold', Math.round(22 * s));
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(94, 234, 255, 0.9)';
    ctx.shadowBlur = 16;
    ctx.fillText('PRESS ENTER OR CLICK TO START', cx, y);
    ctx.shadowBlur = 0;
  }
  if (game.hi > 0) {
    ctx.font = font('bold', Math.round(14 * s), true);
    ctx.fillStyle = '#8fa3c8';
    ctx.fillText(`BEST  ${pad6(game.hi)}`, cx, y + 34 * s);
  }
}

function drawGameOver(ctx, game, view) {
  const { w, h, s } = view;
  ctx.fillStyle = 'rgba(8, 2, 4, 0.72)';
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2;
  let y = h * 0.24;
  ctx.textAlign = 'center';
  ctx.font = font('bold', Math.round(64 * s));
  ctx.fillStyle = '#ff5f5f';
  ctx.shadowColor = 'rgba(255, 60, 60, 0.9)';
  ctx.shadowBlur = 28;
  ctx.fillText('GAME OVER', cx, y);
  ctx.shadowBlur = 0;
  y += 56 * s;
  ctx.font = font('bold', Math.round(26 * s), true);
  ctx.fillStyle = '#f2f6ff';
  ctx.fillText(`FINAL SCORE  ${pad6(game.score)}`, cx, y);
  y += 40 * s;
  ctx.font = font('bold', Math.round(18 * s));
  ctx.fillStyle = '#9fe8ff';
  ctx.fillText(`WAVE REACHED  ${game.wave}`, cx, y);
  if (game.newBest && game.score > 0) {
    y += 44 * s;
    ctx.font = font('bold', Math.round(22 * s));
    ctx.fillStyle = '#ffd34d';
    ctx.shadowColor = 'rgba(255, 211, 77, 0.9)';
    ctx.shadowBlur = 18;
    ctx.fillText('★ NEW BEST ★', cx, y);
    ctx.shadowBlur = 0;
  }
  y += 64 * s;
  if (game.frozen || Math.floor(game.time * 1.4) % 2 === 0) {
    ctx.font = font('bold', Math.round(20 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', cx, y);
  }
}

function drawPaused(ctx, game, view) {
  const { w, h } = view;
  ctx.fillStyle = 'rgba(3, 5, 12, 0.6)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.font = font('bold', 54);
  ctx.fillStyle = '#f2f6ff';
  ctx.fillText('PAUSED', w / 2, h * 0.42);
  ctx.font = font('bold', 18);
  ctx.fillStyle = '#9fe8ff';
  ctx.fillText('PRESS P TO RESUME', w / 2, h * 0.42 + 40);
}

// ---- main entry point ----

export function render(ctx, game, view) {
  ctx.clearRect(0, 0, view.w, view.h);
  ctx.save();
  // Screen shake on breach / pod loss.
  if (game.shake > 0.2) {
    const m = game.shake;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  drawBackground(ctx, game, view);
  drawArena(ctx, game, view);
  drawEntities(ctx, game, view);
  // A red flash washes the screen on a core breach.
  if (game.flash > 0.01) {
    ctx.fillStyle = `rgba(255, 40, 40, ${game.flash * 0.32})`;
    ctx.fillRect(-20, -20, view.w + 40, view.h + 40);
  }
  ctx.restore();
  // The HUD belongs to the action: the title and game-over screens carry
  // their own score lines, so the HUD stays off them (it would show through
  // the dim overlay and collide with the big headings).
  if (game.screen !== 'title' && game.screen !== 'gameover') drawHUD(ctx, game, view);
  drawBanner(ctx, game, view);
  if (game.screen === 'title') drawTitle(ctx, game, view);
  if (game.screen === 'gameover') drawGameOver(ctx, game, view);
  if (game.screen === 'paused') drawPaused(ctx, game, view);
}
