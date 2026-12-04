# Starfall Survey

A complete, original space exploration game for the make.fun bounty
**best-space-exploration-game-20261204-1200**. It runs offline in a desktop
browser from static files — no build step, no network request at runtime.

## The game

You fly the survey skiff **Kestrel** across the Veridia Reach, a star system
of eight worlds dealt from one fixed seed. Every world hides a resource worth
finding: water ice, ferro-metal ores, organic soup, noble gases, resonant
crystal — and, on one world, a precursor relic.

- **Thrust** with WASD or arrow keys. Thrust burns fuel; coasting is free, so
  every route is a decision: burn, then drift.
- **Scan** a world with E (or click it) when you are in range. Hold the beam
  for 2.5 seconds and the world gives up what it holds — credits, a log entry,
  and a score bonus for doing it on little fuel and early in the mission.
- **Dock** at Derelict K-7 once for +50 fuel.
- The mission ends when all eight worlds are charted — or when the tanks run
  dry and the Kestrel drifts. The report screen lists every world, what was
  found, and the final score.

The ship has real inertia: thrust adds velocity and nothing takes it away
except a counter-burn, so flying is about planning the burn, not holding a
key. Fuel and the mission clock make the route a decision; the far, rich
worlds pay for the fuel they cost.

## How to run

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

## How to play

| Key | Action |
| --- | --- |
| WASD / arrows | Thrust |
| E or click a world | Scan it in range |
| Click empty space | Set a nav beacon; the ship flies there |
| P | Pause |
| M | Mute |
| R | New survey (on the report screen) |

## Determinism

The whole Reach is built from one fixed seed (20261204) with a seeded
generator — no `Math.random`, no clock, no network anywhere in the game. The
simulation advances in fixed 1/60-second steps, so the same inputs on the
same seed always fly the same mission. `?demo=1` flies the ship with the
built-in autopilot; `?shot=start|play|scan|end` stages the four screenshots
by fast-forwarding the same simulation.

## Layout

- `game/index.html` — page, HUD and overlays
- `game/styles.css` — bridge styling
- `game/src/main.js` — game loop, mission state machine, HUD
- `game/src/world.js` — the Veridia Reach, built from one seed
- `game/src/random.js` — the seeded generator
- `game/src/ship.js` — the Kestrel: thrust, drift, fuel
- `game/src/scan.js` — surveying a world and scoring it
- `game/src/log.js` — the mission log
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — everything drawn on the star map
- `game/src/audio.js` — synthesized sounds (WebAudio, no files)
- `game/src/demo.js` — the autopilot
- `game/src/shots.js` — staged screenshots via fast-forward
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
