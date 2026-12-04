# Deepfield Survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/wawanmol/space-entry/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/wawanmol/space-entry/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A space exploration game for the browser. You fly a lone survey ship across
one sector of deep space: eight sites worth reaching — ocean, terran, desert
and ice worlds, a volcanic world, a ringed gas giant, a derelict station and
one anomaly — and a survey window that will not wait.

Burn to a site, hold **E** to scan it, and read what the discovery log finds.
Chart **5 of the 8 sites** before the window closes. Fuel and hull are all
you have: farther sites pay more data, asteroids charge hull, the anomaly
pays best of all — and a gas giant's rings are free fuel for anyone willing
to skim them.

## Play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and
visit http://localhost:8080). No build step, no network, no dependencies.

- **↑ / W** thrust · **← → / A D** turn · **Shift** boost · **S / ↓** brake
- **Hold E** near a site to scan it · **hold the pointer** to steer and burn
- **P / Esc** pause · **Enter / click** launch and relaunch

Thrust and drift are real: the ship keeps the velocity you give it, so every
route is a fuel decision. A completed scan can patch the hull (the station),
bite it back (the anomaly), or simply fill the log with something no one has
ever seen.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` with the vendored library.
- `game/src/world.js` — the simulation: sector generation, flight, scanning,
  scooping, collisions, endings.
- `game/src/render.js` — the map, the ship, the instrument panels and screens.
- `game/src/input.js`, `sound.js`, `shots.js`, `config.js`, `random.js` —
  controls, synthesised bleeps, screenshot scenes, tuning, seeded chance.

MIT licensed.
