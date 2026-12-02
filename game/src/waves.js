// LAST ORBIT — waves.js
// The wave director: builds each wave's spawn list from the roster in
// config.js and feeds enemies into the game one at a time (or in pairs from
// wave 6), faster and denser as the waves climb.

import { CONFIG } from './config.js';

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function createDirector(wave) {
  const roster = CONFIG.waveRoster(wave);
  const count = CONFIG.waveCount(wave);
  const queue = [];
  for (let i = 0; i < count; i++) {
    queue.push(roster[Math.floor(Math.random() * roster.length)]);
  }
  shuffle(queue);
  return {
    wave,
    queue, // types still to spawn, in order
    total: count,
    spawned: 0,
    timer: 0.6, // a breath before the first enemy of the wave
    interval: CONFIG.spawnInterval(wave),
  };
}

// Returns the list of enemy types to spawn this frame (usually none or one,
// sometimes a pair from wave 6 on). The director only spawns; main.js places
// the enemies.
export function directorUpdate(director, dt) {
  const out = [];
  if (director.queue.length === 0) return out;
  director.timer -= dt;
  if (director.timer > 0) return out;
  director.timer = director.interval;
  out.push(director.queue.shift());
  director.spawned++;
  if (
    director.queue.length > 0 &&
    Math.random() < CONFIG.pairChance(director.wave)
  ) {
    out.push(director.queue.shift());
    director.spawned++;
  }
  return out;
}

export function directorDone(director) {
  return director.queue.length === 0;
}
