# RUNTUH RAYA — Build & Break Sandbox

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Wanxt27/best-physics-sandbox-game-20261129-0300-entry/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Wanxt27/best-physics-sandbox-game-20261129-0300-entry/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

An original 2D physics sandbox game for the make.fun bounty
**"Make the best physics sandbox game"** (`best-physics-sandbox-game-20261129-0300`,
$100 pot, top 50 share it). Built as @iniwanz / Wanxt27.

## The game

A bright Indonesian construction yard. Build structures from planks, steel
beams, rubber balls and wheels, then smash them: drop the wrecking ball from
the crane, fire the cannon, toggle gravity and wind, and watch everything
tumble, collapse and bounce — with a **Collapse-o-meter** tracking the
destruction in real time.

**Challenge:** build a tower that survives 3 wrecking-ball hits — or knock
the target stack down with as few shots as possible.

## How to play

- **Mouse:** click a toolbar tool, then drag on the yard to draw planks and
  beams, click to drop balls and wheels, click two parts to tie them with a
  rope, click a part to erase it, or grab a part and throw it around.
- **Keyboard:** `1–8` select tools · `Space` drop the wrecking ball ·
  `R` reset the yard · `P` pause · `G` toggle gravity · `M` mute · `C` fire cannon.
- **Toolbar:** Plank, Beam, Ball, Wheel, Rope, Wrecking, Cannon, Eraser,
  plus Drop Ball, Pause, Wind, Gravity and Reset controls.

## Physics

A small original 2D rigid-body engine written from scratch in
`game/src/physics.js` — circle and rectangle bodies, gravity, wind,
friction, restitution, impulse collisions with angular response, and
pin/rope distance constraints. No physics library, no network requests.
All sound is synthesized with WebAudio (`game/src/audio.js`): thuds,
creaks, boings and crashes — no audio files.

## Play it

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in a desktop browser. `?shot=start|play|end`
loads a deterministic scene for screenshots; `?selftest=1` runs a scripted
play-test and reports the result into the page.

## Layout

- `game/index.html` + `game/src/*.js` — the game (plain ES modules)
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `/output/dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — 3 real renders of the game in a browser
- `shots.json` — the three screenshot scenes
- `serve.ts` — tiny static server for local play-testing

## License

MIT — see `LICENSE`.
