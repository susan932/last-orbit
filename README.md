[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/susan932/last-orbit/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/susan932/last-orbit/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# LAST ORBIT — defend the core

A radial core-defence arcade game for the make.fun competition
[best-arcade-game-20261201-2000](https://make.fun/c/best-arcade-game-20261201-2000).

You ride a defence pod on three orbit rings around the last reactor core.
Four kinds of hostiles spiral in from deep space: drifters, weavers,
stingers (they stop at range and shoot back) and bulkers. Kill them — but
**where** you kill them is the score: deep space pays x1, midfield x2, near
field x3, and inside the pulsing red danger ring x5. Chain kills within
2.2 seconds for +25 x chain. Every 15,000 points earns an extra pod.

## Controls

- **← → / A D** — move along the orbit
- **↑ ↓ / W S** — switch orbit ring
- **Space / click** — fire (mouse aims the pod)
- **P** — pause · **M** — sound on/off · **R** — instant restart

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no build step, no audio files — all sounds are
synthesised with WebAudio. Best score is kept in your browser.

## Files

- `game/index.html` — page + full-viewport canvas
- `game/src/config.js` — geometry, enemy table, wave curve, scoring bands
- `game/src/input.js` — keyboard + mouse, edge-triggered presses
- `game/src/audio.js` — WebAudio synth sound library
- `game/src/entities.js` — enemies, bullets, particles, floating score text
- `game/src/waves.js` — wave list + spawn director
- `game/src/render.js` — all drawing: arena, sprites, HUD, screens
- `game/src/main.js` — state machine, collisions, scoring, `window.__orbit` hooks
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
