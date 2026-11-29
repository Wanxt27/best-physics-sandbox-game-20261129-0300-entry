// RUNTUH RAYA — world.js
// The sandbox state: what the player builds, the wrecking-ball crane,
// the cannon, the tower challenge and the collapse meter.

import { Body, Joint, Engine, makeRng, clamp } from './physics.js';

export const WORLD_W = 1280;
export const WORLD_H = 800;
export const GROUND_Y = 712;

export const TOOLS = [
  { id: 'plank', label: 'Plank', key: '1', hint: 'drag to draw a plank' },
  { id: 'beam', label: 'Beam', key: '2', hint: 'drag to draw a steel beam' },
  { id: 'ball', label: 'Ball', key: '3', hint: 'click to drop a rubber ball' },
  { id: 'wheel', label: 'Wheel', key: '4', hint: 'click to drop a wheel' },
  { id: 'rope', label: 'Rope', key: '5', hint: 'click two parts to tie them' },
  { id: 'wrecking', label: 'Wrecking', key: '6', hint: 'Space: drop the ball' },
  { id: 'cannon', label: 'Cannon', key: '7', hint: 'click to fire a cannonball' },
  { id: 'eraser', label: 'Eraser', key: '8', hint: 'click a part to remove it' },
];

const PALETTE = {
  plank: '#d9a05b',
  plankDark: '#b57e3a',
  beam: '#8d99ae',
  beamDark: '#5c6675',
  ball: '#ef476f',
  wheel: '#3a506b',
  wrecking: '#2b2d42',
  cannonball: '#1d3557',
};

export class World {
  constructor(sounds) {
    this.sounds = sounds;
    this.engine = new Engine({ gravity: 900 });
    this.engine.onImpact = (a, b, speed, x, y) => this.onImpact(a, b, speed, x, y);
    this.particles = []; // dust puffs: {x,y,vx,vy,life,maxLife,size,color}
    this.clouds = [];
    this.tool = 'plank';
    this.paused = false;
    this.gravityOn = true;
    this.windOn = false;
    this.windDir = 1;
    this.shotsLeft = 3;
    this.shotsFired = 0;
    this.bestCollapse = 0;
    this.challengeDone = false;
    this.message = '';
    this.messageUntil = 0;
    this.time = 0;
    this.dragStart = null;
    this.grabbed = null;
    this.grabOffset = { x: 0, y: 0 };
    this.ropeFirst = null;
    this.wreckingBall = null;
    this.wreckingJoint = null;
    this.cranePivot = { x: 1080, y: 96 };
    this.cannonPos = { x: 96, y: GROUND_Y - 34 };
    this.cannonAngle = -0.5;
    this.towerParts = [];
    this.towerHome = [];
    this.rng = makeRng(20261129);
    this.buildStatic();
    this.buildTower();
    this.buildWreckingBall();
    this.seedClouds();
  }

  buildStatic() {
    const ground = new Body({
      kind: 'ground', shape: 'rect', x: WORLD_W / 2, y: GROUND_Y + 44,
      w: WORLD_W + 400, h: 88, isStatic: true, color: '#7a5230',
      restitution: 0.1, friction: 0.9,
    });
    this.engine.add(ground);
    const leftWall = new Body({
      kind: 'wall', shape: 'rect', x: -30, y: WORLD_H / 2,
      w: 60, h: WORLD_H * 2, isStatic: true, color: '#00000000', restitution: 0.2,
    });
    const rightWall = new Body({
      kind: 'wall', shape: 'rect', x: WORLD_W + 30, y: WORLD_H / 2,
      w: 60, h: WORLD_H * 2, isStatic: true, color: '#00000000', restitution: 0.2,
    });
    this.engine.add(leftWall);
    this.engine.add(rightWall);
    // A low platform on the right for the crane yard.
    const platform = new Body({
      kind: 'platform', shape: 'rect', x: 1120, y: GROUND_Y - 90,
      w: 220, h: 18, isStatic: true, color: '#5c6675', restitution: 0.2,
    });
    this.engine.add(platform);
  }

  seedClouds() {
    const rng = makeRng(77);
    for (let i = 0; i < 5; i++) {
      this.clouds.push({
        x: rng() * WORLD_W,
        y: 60 + rng() * 130,
        s: 0.7 + rng() * 0.9,
        v: 6 + rng() * 10,
      });
    }
  }

  // The starter tower the challenge is about: a little wooden keep
  // with a steel lintel and a flag ball on top.
  buildTower() {
    const cx = 640;
    const baseY = GROUND_Y;
    const plank = (x, y, w, h, angle, color) => {
      const b = new Body({
        kind: 'plank', shape: 'rect', x, y, w, h, angle,
        color: color || PALETTE.plank, restitution: 0.15, friction: 0.6,
        density: 0.9,
      });
      this.engine.add(b);
      this.towerParts.push(b);
      return b;
    };
    // Ground floor: two posts and a lintel.
    plank(cx - 70, baseY - 45, 18, 90, 0);
    plank(cx + 70, baseY - 45, 18, 90, 0);
    plank(cx, baseY - 98, 180, 16, 0);
    // Second floor, slightly narrower.
    plank(cx - 52, baseY - 150, 16, 88, 0);
    plank(cx + 52, baseY - 150, 16, 88, 0);
    plank(cx, baseY - 200, 140, 14, 0);
    // Roof: two slanted planks.
    plank(cx - 34, baseY - 228, 90, 12, 0.5);
    plank(cx + 34, baseY - 228, 90, 12, -0.5);
    // Steel beam across the middle for weight.
    const beam = new Body({
      kind: 'beam', shape: 'rect', x: cx, y: baseY - 122,
      w: 150, h: 12, angle: 0, color: PALETTE.beam,
      restitution: 0.1, friction: 0.5, density: 1.6,
    });
    this.engine.add(beam);
    this.towerParts.push(beam);
    // Flag ball on the roof peak.
    const flag = new Body({
      kind: 'ball', shape: 'circle', x: cx, y: baseY - 262,
      r: 16, color: '#ffd166', restitution: 0.55, friction: 0.4,
    });
    this.engine.add(flag);
    this.towerParts.push(flag);
    this.towerHome = this.towerParts.map((b) => ({
      x: b.homeX, y: b.homeY, angle: b.homeAngle,
    }));
  }

  buildWreckingBall() {
    const ball = new Body({
      kind: 'wrecking', shape: 'circle',
      x: this.cranePivot.x - 190, y: this.cranePivot.y + 260,
      r: 34, color: PALETTE.wrecking, restitution: 0.2, friction: 0.5,
      density: 2.2,
    });
    this.engine.add(ball);
    this.wreckingBall = ball;
    // The cable is a stiff joint from the crane pivot to the ball.
    const pivot = new Body({
      kind: 'pivot', shape: 'circle', x: this.cranePivot.x, y: this.cranePivot.y,
      r: 4, isStatic: true, color: '#00000000',
    });
    this.engine.add(pivot);
    const len = Math.hypot(ball.x - pivot.x, ball.y - pivot.y);
    this.wreckingJoint = new Joint(pivot, ball, 0, 0, 0, 0, len, 1.0);
    this.engine.addJoint(this.wreckingJoint);
    // Park the ball up high, held by the cable, ready to drop.
    ball.vx = 0;
    ball.vy = 0;
  }

  reset() {
    // Remove every dynamic body except the wrecking ball and statics,
    // then rebuild the tower and re-park the ball.
    for (const b of [...this.engine.bodies]) {
      if (!b.isStatic && b !== this.wreckingBall) this.engine.remove(b);
    }
    this.towerParts = [];
    this.particles = [];
    this.shotsLeft = 3;
    this.shotsFired = 0;
    this.challengeDone = false;
    this.ropeFirst = null;
    this.buildTower();
    this.parkWreckingBall();
    this.say('Yard reset — build a tower, then drop the ball!');
  }

  parkWreckingBall() {
    const b = this.wreckingBall;
    b.x = this.cranePivot.x - 190;
    b.y = this.cranePivot.y + 260;
    b.vx = 0;
    b.vy = 0;
    b.angVel = 0;
    // Re-tension the cable to the parked length.
    this.wreckingJoint.rest = Math.hypot(b.x - this.cranePivot.x, b.y - this.cranePivot.y);
  }

  dropWreckingBall() {
    if (this.shotsLeft <= 0) {
      this.say('No shots left — press R to rebuild the yard!');
      return false;
    }
    this.shotsLeft--;
    this.shotsFired++;
    const b = this.wreckingBall;
    // Haul the ball up and to the left, then let the cable swing it in.
    b.x = this.cranePivot.x - 330;
    b.y = this.cranePivot.y + 60;
    b.vx = 60;
    b.vy = 0;
    this.wreckingJoint.rest = Math.hypot(b.x - this.cranePivot.x, b.y - this.cranePivot.y);
    this.sounds.boing();
    this.say(`Wrecking ball away! ${this.shotsLeft} shot${this.shotsLeft === 1 ? '' : 's'} left.`);
    return true;
  }

  fireCannon(mx, my) {
    const dx = mx - this.cannonPos.x;
    const dy = my - this.cannonPos.y;
    const angle = Math.atan2(dy, dx);
    this.cannonAngle = clamp(angle, -1.5, -0.05);
    const speed = 780;
    const ball = new Body({
      kind: 'cannonball', shape: 'circle',
      x: this.cannonPos.x + Math.cos(this.cannonAngle) * 46,
      y: this.cannonPos.y + Math.sin(this.cannonAngle) * 46,
      r: 14, color: PALETTE.cannonball, restitution: 0.4, friction: 0.3,
      density: 1.4,
      vx: Math.cos(this.cannonAngle) * speed,
      vy: Math.sin(this.cannonAngle) * speed,
    });
    this.engine.add(ball);
    this.sounds.pop();
    this.spawnDust(this.cannonPos.x, this.cannonPos.y, 8, '#d8d8d8');
    return ball;
  }

  spawnPart(tool, x, y, x2, y2) {
    if (tool === 'ball' || tool === 'wheel') {
      const isWheel = tool === 'wheel';
      const b = new Body({
        kind: tool, shape: 'circle', x, y,
        r: isWheel ? 26 : 18 + this.rng() * 8,
        color: isWheel ? PALETTE.wheel : PALETTE.ball,
        restitution: isWheel ? 0.35 : 0.6, friction: isWheel ? 0.7 : 0.35,
        density: isWheel ? 1.3 : 0.8,
      });
      this.engine.add(b);
      this.sounds.pop();
      return b;
    }
    // Plank / beam: drag defines length and angle.
    const dx = (x2 ?? x + 90) - x;
    const dy = (y2 ?? y) - y;
    const len = clamp(Math.hypot(dx, dy), 40, 320);
    const angle = Math.atan2(dy, dx);
    const isBeam = tool === 'beam';
    const b = new Body({
      kind: tool, shape: 'rect',
      x: x + dx / 2, y: y + dy / 2, w: len, h: isBeam ? 12 : 16,
      angle, color: isBeam ? PALETTE.beam : PALETTE.plank,
      restitution: 0.12, friction: 0.6, density: isBeam ? 1.6 : 0.9,
    });
    this.engine.add(b);
    this.sounds.clank();
    return b;
  }

  eraseAt(x, y) {
    const b = this.bodyAt(x, y);
    if (b && !b.isStatic && b !== this.wreckingBall) {
      this.engine.remove(b);
      this.towerParts = this.towerParts.filter((t) => t !== b);
      this.spawnDust(x, y, 10, '#c9c9c9');
      this.sounds.pop();
      return true;
    }
    return false;
  }

  bodyAt(x, y) {
    // Topmost dynamic body under the point, wrecking ball last.
    const list = [...this.engine.bodies].reverse();
    for (const b of list) {
      if (b.isStatic) continue;
      if (b.shape === 'circle') {
        if (Math.hypot(x - b.x, y - b.y) <= b.r + 4) return b;
      } else {
        const c = Math.cos(-b.angle);
        const s = Math.sin(-b.angle);
        const dx = x - b.x;
        const dy = y - b.y;
        const lx = dx * c - dy * s;
        const ly = dx * s + dy * c;
        if (Math.abs(lx) <= b.w / 2 + 4 && Math.abs(ly) <= b.h / 2 + 4) return b;
      }
    }
    return null;
  }

  tieRope(x, y) {
    const b = this.bodyAt(x, y);
    if (!b) {
      this.ropeFirst = null;
      return;
    }
    if (!this.ropeFirst) {
      this.ropeFirst = b;
      this.say('Rope: now click a second part to tie it.');
      return;
    }
    const first = this.ropeFirst;
    this.ropeFirst = null;
    if (first === b) return;
    const len = Math.hypot(b.x - first.x, b.y - first.y);
    const joint = new Joint(first, b, 0, 0, 0, 0, clamp(len, 30, 400), 0.85);
    joint.kind = 'rope';
    this.engine.addJoint(joint);
    this.sounds.clank();
    this.say('Tied! The two parts now swing together.');
  }

  grab(x, y) {
    const b = this.bodyAt(x, y);
    if (!b || b === this.wreckingBall) return null;
    this.grabbed = b;
    this.grabOffset = { x: b.x - x, y: b.y - y };
    return b;
  }

  dragGrabbed(x, y) {
    if (!this.grabbed) return;
    const b = this.grabbed;
    const tx = x + this.grabOffset.x;
    const ty = y + this.grabOffset.y;
    // Spring the body toward the cursor.
    b.vx += (tx - b.x) * 14 * 0.016;
    b.vy += (ty - b.y) * 14 * 0.016;
    b.vx *= 0.82;
    b.vy *= 0.82;
  }

  onImpact(a, b, speed, x, y) {
    const s = clamp((speed - 90) / 700, 0, 1);
    if (s <= 0.02) return;
    this.sounds.thud(s);
    this.spawnDust(x, y, Math.floor(2 + s * 8), '#cbb28a');
    if (s > 0.55) {
      this.sounds.creak();
      this.shake = Math.min(10, (this.shake || 0) + s * 6);
    }
    if (s > 0.85) this.sounds.crash();
  }

  spawnDust(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const sp = 20 + this.rng() * 90;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 30,
        life: 0,
        maxLife: 0.5 + this.rng() * 0.5,
        size: 3 + this.rng() * 7,
        color,
      });
    }
    if (this.particles.length > 240) {
      this.particles.splice(0, this.particles.length - 240);
    }
  }

  // How much of the tower has been knocked out of place, 0..100.
  collapsePercent() {
    if (this.towerParts.length === 0) return 100;
    let moved = 0;
    for (let i = 0; i < this.towerParts.length; i++) {
      const b = this.towerParts[i];
      const home = this.towerHome[i];
      if (!home) continue;
      const d = Math.hypot(b.x - home.x, b.y - home.y);
      const tilt = Math.abs(b.angle - home.angle);
      if (d > 55 || tilt > 0.6 || b.y > GROUND_Y - 8) moved++;
    }
    return Math.round((moved / this.towerParts.length) * 100);
  }

  partCount() {
    return this.engine.bodies.filter((b) => !b.isStatic && b.kind !== 'pivot').length;
  }

  say(text) {
    this.message = text;
    this.messageUntil = this.time + 4;
  }

  update(dt) {
    this.time += dt;
    if (!this.paused) {
      this.engine.gravity = this.gravityOn ? 900 : 0;
      this.engine.wind = this.windOn ? this.windDir : 0;
      this.engine.step(dt);
    }
    for (const c of this.clouds) {
      c.x += c.v * dt;
      if (c.x > WORLD_W + 120) c.x = -120;
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      if (p.life >= p.maxLife) this.particles.splice(i, 1);
    }
    if (this.shake) this.shake = Math.max(0, this.shake - dt * 30);
    const collapse = this.collapsePercent();
    if (collapse > this.bestCollapse) this.bestCollapse = collapse;
    // Challenge: after all 3 shots, a tower still under 40% collapse wins.
    if (
      this.shotsFired >= 3 &&
      !this.challengeDone &&
      this.engine.bodies.every((b) => b.sleepy > 30 || b.isStatic || b.speed() < 30)
    ) {
      this.challengeDone = true;
      if (collapse < 40) {
        this.say(`TOWER SURVIVED! Only ${collapse}% collapse — the yard cheers!`);
        this.sounds.fanfare();
      } else {
        this.say(`The tower fell ${collapse}% — rebuild and try again!`);
      }
    }
  }
}
