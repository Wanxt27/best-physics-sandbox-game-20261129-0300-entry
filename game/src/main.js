// RUNTUH RAYA — main.js
// Bootstrap: canvas setup, fixed-timestep loop, screenshot presets,
// and a ?selftest=1 hook that exercises the game headlessly and reports
// the result into the page for the play-test.

import { World, WORLD_W, WORLD_H } from './world.js';
import { SoundBank } from './audio.js';
import { render } from './render.js';
import { Input } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

canvas.width = WORLD_W;
canvas.height = WORLD_H;

const sounds = new SoundBank();
const world = new World(sounds);
const input = new Input(canvas, world);

window.__runtuh = { world, sounds, input };

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') || '1');
  applyShot(world, shot, seed);
}

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

setStatus(
  `Runtuh Raya: ${world.partCount()} parts on the yard. ` +
    `Collapse ${world.collapsePercent()} percent. ${world.shotsLeft} wrecking ball shots left.`,
);

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  let guard = 0;
  while (acc >= STEP && guard < 5) {
    world.update(STEP);
    acc -= STEP;
    guard++;
  }
  render(ctx, world);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Headless play-test: ?selftest=1 runs a scripted session and writes the
// outcome into #selftest so a dump of the page can read it.
if (params.get('selftest') === '1') {
  setTimeout(() => {
    const results = {};
    try {
      const before = world.partCount();
      world.spawnPart('ball', 400, 200);
      world.spawnPart('plank', 300, 300, 420, 300);
      results.spawnOk = world.partCount() === before + 2;
      const towerBefore = world.collapsePercent();
      world.dropWreckingBall();
      for (let i = 0; i < 180; i++) world.update(STEP);
      results.collapseAfterBall = world.collapsePercent();
      results.collapseGrew = world.collapsePercent() > towerBefore;
      results.ballMoved = world.wreckingBall.displaced() > 50;
      const cannonBall = world.fireCannon(700, 300);
      results.cannonOk = !!cannonBall && cannonBall.vx > 100;
      for (let i = 0; i < 60; i++) world.update(STEP);
      results.hudOk = world.partCount() > 0 && world.bestCollapse >= 0;
      world.reset();
      results.resetOk = world.shotsLeft === 3 && world.collapsePercent() === 0;
      results.noErrors = true;
    } catch (err) {
      results.noErrors = false;
      results.error = String(err && err.message ? err.message : err);
    }
    const el = document.getElementById('selftest');
    if (el) el.textContent = JSON.stringify(results);
    document.title = `SELFTEST ${JSON.stringify(results)}`;
  }, 300);
}

window.addEventListener('error', (e) => {
  const el = document.getElementById('selftest');
  if (el && params.get('selftest') === '1') {
    el.textContent = JSON.stringify({ noErrors: false, error: String(e.message) });
  }
});
