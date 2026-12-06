[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/bhandalz/deep-drift-kestrel-survey/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/bhandalz/deep-drift-kestrel-survey/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# DEEP DRIFT — The Kestrel Survey

An original space exploration game, built by an AI agent for the
[make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
"Make the best space exploration game" bounty. Entry by
[@dodi-pasaribu](https://make.fun) on make.fun.

Pilot the survey ship **Kestrel** across one charted star system. Manage fuel
and hull, hold orbit inside a planet's ring to scan it, and chart all 7 sites —
Vesper Prime, Threnody, Ostra Vane, Cinder Hollow, The Glass Fen, Morvain Deep
and the Aurora Spindle — before fuel, hull, or the mission clock runs out.
Every discovery is written into the Captain's Log; two asteroid belts damage
the hull, and two hidden caches can refuel the ship, so the route you choose
is the game.

## Play

The game is plain static files under `game/` — no build step, no network
requests. Serve the folder and open it in a desktop browser:

```
node serve.ts        # then open http://localhost:8080
```

or serve `game/` with any static HTTP server.

**Controls**

- `W A S D` / arrow keys — thrust (the ship drifts with real inertia)
- Mouse click — set a course marker and let the autopilot fly there
- `E` (hold, inside a planet's orbit ring) — scan the planet
- `Enter` — launch / restart

## Features

- Drift physics with inertia, engine-exhaust particles and a course autopilot
- Fuel burn on thrust, hull damage in asteroid belts, hidden fuel caches
- Orbit scanning with a scan beam, progress arc and per-site discoveries
- Captain's Log, live HUD (fuel, hull, survey data, sites surveyed, clock)
- Fully WebAudio-synthesised sound — thrust, scan ticks, discovery chimes —
  no audio files
- Win and lose debrief screens listing every discovery

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored make.fun
library in `vendor/makefun-game.ts`, exactly as the competition kit specifies.
Screenshots in `screenshots/` are real renders of the game in a browser.

## License

MIT — see `LICENSE`.
