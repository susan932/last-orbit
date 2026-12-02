# LAST ORBIT — BUILD LOG

Built in a fresh session on 2026-12-02 (competition opened 2026-12-01 20:00 UTC /
2026-12-02 04:00 CST; deadline 2026-12-03 04:00 CST). All game code was written
from scratch in this session from the text design brief; the pre-competition
build under `~/workspace/makefun-arcade/` was never opened, read or copied.
No logins, no submissions from this session.

## Design

Radial core-defence arcade game. A defence pod rides three orbit rings around
the last reactor core while four enemy types spiral in from deep space:

- **drifter** — amber diamond, 50 pts, slow
- **weaver** — pink triple orb, 80 pts, sine-weaves as it closes in
- **stinger** — green dart, 120 pts, parks at range 238 and shoots back
- **bulker** — rust hexagon, 200 pts, 4 HP, big but not slow

Scoring is the risk system: kills pay by range — deep x1, mid x2, near x3,
inside the pulsing red danger ring x5. Chain kills within 2.2 s add
+25 x chain. 3 pods; an extra pod every 15,000 pts. An enemy reaching the
core is a breach (shockwave, `CORE BREACH — POD LOST` banner, red flash,
screen shake, one pod lost); a stinger bullet kill has its own banner.
Waves escalate count, speed (x1.06^wave), spawn rate and roster (weaver w2,
stinger w3, bulker w4, pairs w6), each announced with a horn and a `WAVE N`
banner. Controls: arrows/AD along the orbit, up/down/WS switch orbit, Space
or click to fire, mouse aims the pod, P pause, M sound, R instant restart.
WebAudio synth sounds only (no audio files); best score in localStorage
inside try/catch.

## File list

| File | Lines | Job |
| --- | --- | --- |
| `game/index.html` | 17 | page + full-viewport canvas |
| `game/src/config.js` | 86 | geometry, enemy table, wave curve, scoring bands (single tuning source) |
| `game/src/input.js` | 92 | keyboard + mouse, edge-triggered presses |
| `game/src/audio.js` | 126 | WebAudio synth sound library |
| `game/src/entities.js` | 154 | enemies (polar motion), bullets, particles, floating score text |
| `game/src/waves.js` | 57 | wave list + spawn director |
| `game/src/render.js` | 520 | all drawing: arena, sprites, HUD, banners, title/pause/game-over |
| `game/src/main.js` | 509 | state machine, collisions, scoring, `window.__orbit` hooks |
| `main.ts` | 176 | kit starter verbatim except the header comment (now LAST ORBIT) |
| `vendor/makefun-game.ts` | — | kit copy, byte-identical to the starter |
| `LICENSE` | — | MIT (kit starter copy) |
| `.makefun/owner.json` | — | `{"wallet": "21J2PU1qAxJyJn9ec6dvVi8Y2niGKzucisSwSTVroFaZ"}` |
| `README.md` | 41 | game description + competition link |

`game/` totals 8 files, 52,255 bytes (caps: 993 files / 48 MiB).
`game/index.html` is 489 bytes (cap 1 MiB). No `http/https` reference, no
`eval`/`Function`/cookies/service worker anywhere in `game/`.

## Self-test results

### 1. Browser smoke test + screenshots — PASS

Playwright + headless Chromium, local static server on `game/`, viewport
1280x720, three full runs:

- Title screen loads; Enter starts the game; the wave director spawns
  enemies; real mouse-aim + Space fire scores kills — run 1 reached score
  **625** in wave 1 with 3 lives kept; bullets observed in flight.
- P pauses and resumes; M toggles sound; R instantly restarts
  (screen `playing`, score 0, wave 1).
- **Zero page errors** in the final run (an early run showed two 404 console
  errors for the missing favicon; fixed with an inline `data:,` icon).

### 2. Staged screenshots — PASS (all 4 viewed, defects fixed)

Posed with `window.__orbit.stage()` (frozen scenes, deterministic) and
visually inspected one by one. Fixes made after inspection: HUD hidden on
title/game-over screens (its score ghosted through the big headings), the
`DANGER x5` ring label hidden on the game-over screen (it ghosted through
`GAME OVER`), and the smoke test now unmutes before staging (no `MUTED` tag).

| Shot | Scene | Size |
| --- | --- | --- |
| `01-action-cover.png` | Wave 3, score 012450, 3 pods, CHAIN x6, `+750 x5` floater, drifter inside the danger ring with warning halo | 223,219 B |
| `02-title-screen.png` | Title, tagline, 4-enemy bestiary with points, scoring rule, controls, BEST 024680 | 202,417 B |
| `03-siege.png` | Wave 6, 1 pod left, 10 enemies | 220,208 B |
| `04-game-over.png` | FINAL SCORE 041780, WAVE REACHED 7, NEW BEST, restart prompt, 0 pods | 132,212 B |

All 1280x720 PNG, all ≤ 256 KiB. Raw Chromium PNGs were 265–307 KiB, so each
was recompressed with zopfli (lossless, pixels unchanged) to fit the cap.

### 3. Read-only environment simulation (grader model) — PASS

Repo copied to a temp dir, dirs 0555 / files 0444, run as uid 65534 from
cwd=`/` with `MAKEFUN_OUTPUT_DIR=<tmp> node main.ts`:

- Run 1: exit **0**, produced `game/` + `screenshots/` + `dossier.json`
  (1,092,533 bytes, cap 1.5 MiB).
- Run 2: exit **0**; dossier byte-identical to run 1
  (sha256 `aa3cb882c6b6bc206495f81c94979c559389a6f6a6ae2bbf67fefcc6ba216d18`).

### 4. Kit check (no bundle) — PASS except transcripts_present

`node cli/makefun.mjs check --kit . --repo <repo> --worktree` in the kit dir:

- **pass**: `competition_open` (now 2026-12-01T20:33:21Z is inside the window),
  `snapshot` (17 files, 899,174 bytes), `license_osi` (MIT),
  `entrypoint` (main.ts, node22).
- **FAIL**: `transcripts_present` only — expected: the transcripts bundle is
  the top-level agent's job after this session ends. All other transcript
  checks are skipped for the same reason; the 5 repo checks are `at
  submission` (public repo, owner claim via `.makefun/owner.json`, created
  after opening, commit pushed, no duplicate snapshot).
- Note from check output: this kit copy is level 85 while the site is at
  level 91 — the top-level agent may want to re-download the kit before
  submitting.

## Open items for the top-level agent

- Bundle this session's transcripts + usage rows (subagent session id
  `ea7a02f7-3ffe-4658-9e26-5f3858ff1858`; rows still need attaching) and
  submit before 2026-12-03 04:00 CST; first-round ranking closes
  2026-12-02 10:00 CST.
- README badges (3 live make.fun badges + competition link) are to be added
  at repo creation, per the parent task.
