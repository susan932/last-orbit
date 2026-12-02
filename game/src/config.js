// LAST ORBIT — config.js
// The single source of truth for tuning: arena geometry, the enemy table,
// the wave curve and the scoring bands. Every distance and speed here is in
// base units; the game scales them by min(viewportWidth, viewportHeight)/720
// at run time, so the arena keeps its proportions on any desktop window.

export const CONFIG = {
  // ---- arena geometry (base units) ----
  coreRadius: 44, // the reactor core at the centre; an enemy that reaches it breaches
  orbits: [108, 168, 228], // the three defence rings the pod rides on
  dangerRadius: 196, // inside this pulsing red ring kills pay x5
  spawnRadius: 400, // enemies spiral in from deep space at this radius
  despawnRadius: 470, // pod bullets die past this radius
  worldEdge: 480, // enemy bullets die past this radius

  // ---- scoring bands by distance from the core ----
  // r < dangerRadius -> x5, r < nearEdge -> x3, r < midEdge -> x2, else x1
  bandEdges: { near: 260, mid: 320 },
  bandMultipliers: { deep: 1, mid: 2, near: 3, danger: 5 },

  // ---- the pod ----
  podRadius: 12,
  podAngularSpeed: 2.8, // radians per second along its orbit
  mouseAngularSpeed: 4.2, // pod chases the mouse angle faster than keys move it
  fireCooldown: 0.16, // seconds between shots while firing
  bulletSpeed: 540, // pod bullets fly radially outward
  bulletRadius: 4,

  // ---- chain kills ----
  chainWindow: 2.2, // seconds between kills to keep the chain alive
  chainBonus: 25, // +25 x chain number on every kill in the chain

  // ---- lives ----
  startLives: 3,
  maxLives: 5,
  extraLifeEvery: 15000, // score a bonus pod every 15,000 points

  // ---- stingers ----
  stingerHoldRadius: 238, // a stinger stops its approach here and opens fire
  stingerFireInterval: 2.4, // seconds between stinger shots
  enemyBulletSpeed: 175,
  enemyBulletRadius: 4,

  // ---- difficulty curve ----
  waveSpeedGrowth: 1.06, // enemy speed multiplier per wave: x1.06^(wave-1)
  waveCount: (wave) => 6 + 2 * wave, // enemies in wave N
  spawnInterval: (wave) => Math.max(0.55, 1.5 - 0.08 * wave), // seconds between spawns
  waveClearBonus: (wave) => 100 * wave,
  intermission: 2.5, // seconds of calm between waves

  // ---- the enemy table: one glance tells each type apart ----
  enemies: {
    drifter: {
      points: 50, hp: 1, speed: 24, radius: 13,
      color: '#f5a623', // amber diamond, slow and steady
      label: 'DRIFTER', blurb: 'slow amber diamond',
    },
    weaver: {
      points: 80, hp: 1, speed: 30, radius: 13,
      color: '#ff5fa2', // pink triple orb, sine-weaves as it closes in
      label: 'WEAVER', blurb: 'pink triple, weaves',
    },
    stinger: {
      points: 120, hp: 1, speed: 38, radius: 12,
      color: '#4ade80', // green dart: holds at range and shoots back
      label: 'STINGER', blurb: 'green dart, shoots back',
    },
    bulker: {
      points: 200, hp: 4, speed: 20, radius: 22,
      color: '#c2703d', // rust hexagon with HP pips, big but not slow
      label: 'BULKER', blurb: 'rust hexagon, 4 HP',
    },
  },

  // Which types may appear in a wave. Weaver joins from wave 2, stinger from
  // wave 3, bulker from wave 4; from wave 6 the director sometimes spawns a pair.
  waveRoster: (wave) => {
    const roster = ['drifter', 'drifter', 'drifter'];
    if (wave >= 2) roster.push('weaver', 'weaver');
    if (wave >= 3) roster.push('stinger', 'stinger');
    if (wave >= 4) roster.push('bulker');
    if (wave >= 6) roster.push('weaver', 'stinger');
    return roster;
  },
  pairChance: (wave) => (wave >= 6 ? 0.25 : 0),
};
