# 🔥 Ember Isle — a survival game

![bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)
![rank](https://make.fun/badge/best-survival-game-20261130-2200/jinan86/best-survival-game-20261130-2200/rank.svg)
![reward](https://make.fun/badge/best-survival-game-20261130-2200/jinan86/best-survival-game-20261130-2200/reward.svg)

An entry for [Make the best survival game](https://make.fun/c/best-survival-game-20261130-2200) on make.fun.

A lone forager washes up on Ember Isle. Gather wood, stone and berries by day, build a campfire, palisades and torches before dusk — because when night falls, shadow wolves hunt, and only firelight holds them back. Eat berries or hunger will eat you. How many days can you last?

## Play

Open `game/index.html` through any static server, or run `node serve.ts` and visit http://localhost:8080.

| Input | Action |
|---|---|
| WASD / Arrows | Move |
| E or Click | Gather (chop wood, mine stone, pick berries) |
| Q | Eat a berry (+hunger, +health) |
| 1 / 2 / 3 | Build campfire / palisade / torch |
| P | Pause |
| M | Mute |
| R | Restart after game over |

## The game

- **Day & night cycle** — 150-second days; the light, the sky and the danger all change with the clock. Wolves spawn at dusk and melt away at dawn.
- **Health & hunger** — hunger drains over time; starving drains health. Daylight and campfires heal you.
- **Inventory** — wood, stone and berries, plus everything you have built.
- **Gather & build** — trees give wood, rocks give stone, bushes give berries (and regrow). Spend them on campfires (light + healing + wolf repellent), palisades (walls) and torches.
- **Threat** — shadow wolves chase you at night but will not step into firelight. They circle the glow, waiting for you to wander out.
- **Feel** — synthesized WebAudio sounds (no audio files), particles, floating pickup text, drifting clouds, stars and fireflies at night.

## Layout

- `main.ts` — the make.fun entrypoint: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/` — the game itself, plain static files, no network requests, no libraries:
  - `game/src/config.js` — every tuning number
  - `game/src/random.js` — seeded RNG
  - `game/src/input.js` — keyboard + mouse
  - `game/src/world.js` — the island, its resources and collision
  - `game/src/player.js` — movement, gathering, eating, vitals
  - `game/src/creatures.js` — the shadow wolves
  - `game/src/craft.js` — buildings and their costs
  - `game/src/render.js` — canvas drawing, night lighting, HUD
  - `game/src/shots.js` — deterministic screenshot scenes
  - `game/src/audio.js` — synthesized WebAudio sounds
  - `game/src/main.js` — the loop that wires it all together
- `screenshots/` — real renders of the game in a browser.

## License

MIT — see [LICENSE](LICENSE).
