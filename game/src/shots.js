// RUNTUH RAYA — shots.js
// Deterministic screenshot scenes (?shot=start|play|end&seed=N).
// Each preset builds a fixed yard, then advances the physics a fixed
// number of steps so the render shows parts in motion, mid-collapse,
// or the finished construction — the same scene every run.

import { makeRng } from './physics.js';
import { GROUND_Y } from './world.js';

const STEP = 1 / 60;

function stepWorld(world, seconds) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) world.engine.step(STEP);
  world.update(0);
}

// A little player-built vehicle: two wheels, a plank chassis, a beam mast
// and a ball on top — the visible result of construction.
function buildVehicle(world, x, baseY) {
  const wheelL = world.spawnPart('wheel', x - 46, baseY - 26);
  const wheelR = world.spawnPart('wheel', x + 46, baseY - 26);
  const chassis = world.spawnPart('plank', x - 70, baseY - 62, x + 70, baseY - 62);
  const mast = world.spawnPart('beam', x + 10, baseY - 150, x + 10, baseY - 60);
  const topBall = world.spawnPart('ball', x + 10, baseY - 170);
  return { wheelL, wheelR, chassis, mast, topBall };
}

function scatterBalls(world, rng, count) {
  for (let i = 0; i < count; i++) {
    const tool = rng() > 0.5 ? 'ball' : 'wheel';
    const b = world.spawnPart(tool, 180 + rng() * 500, 180 + rng() * 260);
    b.vx = (rng() - 0.5) * 220;
    b.vy = rng() * 120;
    b.angVel = (rng() - 0.5) * 4;
  }
}

export function applyShot(world, shot, seed) {
  const rng = makeRng(seed || 1);
  world.rng = rng;
  if (shot === 'start') {
    // A fresh yard: tower standing, vehicle built beside it, balls mid-air.
    buildVehicle(world, 300, GROUND_Y);
    world.spawnPart('plank', 880, GROUND_Y - 120, 980, GROUND_Y - 160);
    world.spawnPart('beam', 900, GROUND_Y - 60, 1000, GROUND_Y - 60);
    scatterBalls(world, rng, 4);
    stepWorld(world, 0.45);
    world.say('Build a tower — then drop the wrecking ball!');
  } else if (shot === 'play') {
    // Mid-collapse: the wrecking ball swinging into the tower.
    buildVehicle(world, 300, GROUND_Y);
    scatterBalls(world, rng, 3);
    world.dropWreckingBall();
    stepWorld(world, 1.15);
    world.say('Wrecking ball away! 2 shots left.');
  } else if (shot === 'end') {
    // After the smash: tower down, balls rolling, vehicle standing.
    buildVehicle(world, 300, GROUND_Y);
    scatterBalls(world, rng, 5);
    world.dropWreckingBall();
    stepWorld(world, 1.3);
    world.dropWreckingBall();
    stepWorld(world, 2.6);
    world.spawnDust(640, GROUND_Y - 60, 24, '#cbb28a');
    const fell = world.collapsePercent();
    world.say(
      fell >= 90
        ? `Total collapse — ${fell}% destroyed! Rebuild and try again!`
        : `The tower fell ${fell}% — rebuild and try again!`,
    );
  }
  world.update(0);
}
