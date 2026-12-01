# Starlight Salvage

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Fhmxyz/best-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Fhmxyz/best-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty on make.fun.

## The game

You fly a salvage skiff through a derelict orbital ring of **7 sectors** — Docking Bay,
Solar Farm, Hydroponics, Reactor Core, Cargo Maze, Observatory, Command Deck. Each sector
is a named place with its own rooms, palette, drone crew, mines, asteroids and solar-flare
rhythm. Collect **3 cores** to open the **warp gate**, then fly the ring to jump on.

## Systems

- **Costed tool belt + economy** — salvage credits buy SHIELD (150cr), MAGNET (100cr),
  NOVA BOMB (200cr) and FLARE DECOY (50cr). Game over shows gross − spent = net.
- **Drone alert states** — PATROL → INVESTIGATE (heard a noise) → CHASE → SEARCH, with a
  live WATCH panel naming every drone and its state.
- **Noise & light** — thrusters and gunfire are heard; your lamp lights a pool around the
  skiff and drones only spot you when you are lit or close. Dark corners hide you.
- **Decoys** — a burning flare decoy pulls the whole crew off its posts.
- **Locked exit + keys** — the warp gate stays locked until 3 cores are secured.
- **Extraction** — a core is not pocketed on contact: hold the skiff over it for 1.5s
  while the extractor charges, exposed, while the drones close in.
- **Minimap** — the ring map shows cores, drones, the gate and you, live.
- **Solar flares** — a warning, then a hot band sweeps the deck; clear it or burn.
- **Combos & waves** — chained pickups and kills raise a ×5 multiplier; fresh drone
  waves trickle in while a sector drags on.

## Controls

WASD / arrows fly · mouse aims · click / Space fires · 1–4 buy tools · P pause · M mute ·
R restarts after game over.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request, no assets: all art is canvas-drawn and all sound is
synthesised with WebAudio. Screenshots are staged deterministically from the game's own
code (`?shot=play|storm|dock|over&seed=1`, see `shots.json`).

## Layout

- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's vendored library, unchanged
- `game/index.html` + `game/src/` — the playable game (`tuning`, `rng`, `sound`,
  `controls`, `sim`, `paint`, `staging`, `boot`)
- `screenshots/` — 4 real renders of the game's own code (cover first: mid-gameplay)
- `shots.json` — the staged scenes behind each screenshot

MIT licensed.
