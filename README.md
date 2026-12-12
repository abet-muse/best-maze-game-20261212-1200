[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![Rank](https://make.fun/badge/best-maze-game-20261212-1200/abet-muse/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![Reward](https://make.fun/badge/best-maze-game-20261212-1200/abet-muse/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

# MOONVAULT — The Sunken Maze

A torch-lit maze game for make.fun's "Make the best maze game" bounty. A drowned
vault, one lantern, and a gate that wants a brass key: explore three seeded stone
labyrinths, gather ember shards to keep your lantern burning, mind the one-way
gates, and reach the glowing EXIT portal.

## How to play

- **Move** with the arrow keys or WASD, gliding smoothly from stone to stone.
- **Click** any lit, already-mapped tile and the explorer walks there by itself
  (breadth-first pathfinding that respects walls and one-way gates).
- **Find the brass key** — the golden EXIT gate stays barred without it.
- **Gather ember shards (◆)** — every step burns lantern fuel, and each shard
  pours +30 fuel back in. Let the lantern run dry and your circle of light
  shrinks to almost nothing: wrong turns visibly cost you light.
- **One-way gates (►)**, from the second depth onward, can only be crossed in
  the arrow's direction.
- The **minimap fills in as you explore**; the HUD always shows TIME, STEPS,
  LEVEL, SHARDS, the key state and the LANTERN FUEL bar.
- Three levels grow from 15×11 to 27×19 — The Drowned Threshold, The Sunken
  Galleries, and The Heart of the Moonvault — each ending with a time/steps
  summary, and a final "VAULT CLAIMED!" screen totals the whole run.
- Sound is a tiny WebAudio synth (step ticks, shard chimes, a key fanfare, a win
  arpeggio) — no audio files, silent until your first key press or click.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/index.html` + `game/style.css` — the static, offline game page.
- `game/src/maze-generator.js` — seeded mulberry32 RNG, recursive-backtracker
  carving with loop openings, BFS distances, treasure placement, one-way gates.
- `game/src/explorer-player.js` — smooth tile movement and BFS click-to-walk.
- `game/src/lantern-render.js` — bevelled stone walls, lantern glow and fuel
  light radius, the EXIT portal, HUD panel and overlay screens.
- `game/src/minimap-map.js` — the explored-map bookkeeping and minimap drawing.
- `game/src/input-controls.js` — keyboard and mouse wiring.
- `game/src/ember-audio.js` — the WebAudio synth cues.
- `game/src/game-main.js` — state machine, landing effects, screenshot scenes.
- `screenshots/` — four real renders of the game (`?shot=start|explore|gate|win&seed=7`).

## Run it locally

```sh
node serve.ts            # serves game/ at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in
```

Everything is original: the name, art, maze generation, sound design and code
were made for this entry. Licensed under the MIT License (see `LICENSE`).
