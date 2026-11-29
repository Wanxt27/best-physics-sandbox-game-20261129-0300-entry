// RUNTUH RAYA — physics.js
// A small original 2D rigid-body engine: circles + rectangles, gravity,
// wind, friction, restitution, impulse collisions with angular response,
// and pin / rope distance constraints. No libraries, written from scratch.

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function makeRng(seed) {
  // Mulberry32 — tiny deterministic generator for repeatable scenes.
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let nextBodyId = 1;

export class Body {
  constructor(opts) {
    this.id = nextBodyId++;
    this.kind = opts.kind || 'plank'; // plank | beam | ball | wheel | wrecking | cannonball | debris
    this.shape = opts.shape || 'rect'; // 'rect' | 'circle'
    this.x = opts.x || 0;
    this.y = opts.y || 0;
    this.vx = opts.vx || 0;
    this.vy = opts.vy || 0;
    this.angle = opts.angle || 0;
    this.angVel = opts.angVel || 0;
    this.w = opts.w || 0; // rect width
    this.h = opts.h || 0; // rect height
    this.r = opts.r || 0; // circle radius
    this.restitution = opts.restitution ?? 0.25;
    this.friction = opts.friction ?? 0.45;
    this.density = opts.density ?? 1;
    this.isStatic = !!opts.isStatic;
    this.color = opts.color || '#c98f4e';
    this.detail = opts.detail || null; // free-form label for rendering / scoring
    this.sleepy = 0; // frames nearly at rest, for dust / scoring
    this.homeX = this.x; // spawn position, used by the collapse meter
    this.homeY = this.y;
    this.homeAngle = this.angle;
    this.broken = false;
    if (this.shape === 'circle') {
      this.mass = Math.PI * this.r * this.r * this.density;
      this.inertia = 0.5 * this.mass * this.r * this.r;
    } else {
      this.mass = this.w * this.h * this.density;
      this.inertia = (this.mass * (this.w * this.w + this.h * this.h)) / 12;
    }
    if (this.isStatic) {
      this.mass = Infinity;
      this.inertia = Infinity;
    }
    this.invMass = this.mass === Infinity ? 0 : 1 / this.mass;
    this.invInertia = this.inertia === Infinity ? 0 : 1 / this.inertia;
  }

  speed() {
    return Math.hypot(this.vx, this.vy);
  }

  displaced() {
    return Math.hypot(this.x - this.homeX, this.y - this.homeY);
  }

  // World-space corners of a rectangle body.
  corners() {
    const c = Math.cos(this.angle);
    const s = Math.sin(this.angle);
    const hw = this.w / 2;
    const hh = this.h / 2;
    const pts = [
      [-hw, -hh],
      [hw, -hh],
      [hw, hh],
      [-hw, hh],
    ];
    return pts.map(([px, py]) => ({
      x: this.x + px * c - py * s,
      y: this.y + px * s + py * c,
    }));
  }
}

export class Joint {
  // A distance constraint between two bodies at local anchor points
  // (a rope, a beam pin, or the wrecking-ball cable).
  constructor(a, b, ax, ay, bx, by, restLength, stiffness) {
    this.a = a;
    this.b = b;
    this.ax = ax; // anchor in body A's local space
    this.ay = ay;
    this.bx = bx;
    this.by = by;
    this.rest = restLength;
    this.stiffness = stiffness ?? 0.9;
    this.kind = 'rope';
  }

  anchorWorld(body, lx, ly) {
    const c = Math.cos(body.angle);
    const s = Math.sin(body.angle);
    return { x: body.x + lx * c - ly * s, y: body.y + lx * s + ly * c };
  }

  solve() {
    const pa = this.anchorWorld(this.a, this.ax, this.ay);
    const pb = this.anchorWorld(this.b, this.bx, this.by);
    let dx = pb.x - pa.x;
    let dy = pb.y - pa.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    dx /= dist;
    dy /= dist;
    const diff = (dist - this.rest) * this.stiffness;
    const totalInv = this.a.invMass + this.b.invMass;
    if (totalInv === 0) return;
    const corrA = (diff * this.a.invMass) / totalInv;
    const corrB = (diff * this.b.invMass) / totalInv;
    this.a.x += dx * corrA;
    this.a.y += dy * corrA;
    this.b.x -= dx * corrB;
    this.b.y -= dy * corrB;
  }
}

export class Engine {
  constructor(opts) {
    this.gravity = opts?.gravity ?? 900; // px / s^2
    this.wind = 0; // px / s^2 sideways push, -1..1 scaled
    this.bodies = [];
    this.joints = [];
    this.onImpact = null; // (a, b, speed) — for sound + dust
    this.iterations = 3;
  }

  add(body) {
    this.bodies.push(body);
    return body;
  }

  remove(body) {
    const i = this.bodies.indexOf(body);
    if (i >= 0) this.bodies.splice(i, 1);
    this.joints = this.joints.filter((j) => j.a !== body && j.b !== body);
  }

  addJoint(joint) {
    this.joints.push(joint);
    return joint;
  }

  step(dt) {
    const g = this.gravity;
    const w = this.wind * 260;
    for (const b of this.bodies) {
      if (b.isStatic) continue;
      b.vy += g * dt;
      b.vx += w * dt;
      b.vx *= 0.999;
      b.vy *= 0.999;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.angVel * dt;
      b.angVel *= 0.995;
      const sp = b.speed();
      b.sleepy = sp < 12 && Math.abs(b.angVel) < 0.15 ? b.sleepy + 1 : 0;
    }
    for (let it = 0; it < this.iterations; it++) {
      for (const j of this.joints) j.solve();
      this.collideAll();
    }
  }

  collideAll() {
    const list = this.bodies;
    for (let i = 0; i < list.length; i++) {
      for (let k = i + 1; k < list.length; k++) {
        const a = list[i];
        const b = list[k];
        if (a.invMass === 0 && b.invMass === 0) continue;
        if (a.shape === 'circle' && b.shape === 'circle') {
          this.circleCircle(a, b);
        } else if (a.shape === 'circle' && b.shape === 'rect') {
          this.circleRect(a, b);
        } else if (a.shape === 'rect' && b.shape === 'circle') {
          this.circleRect(b, a);
        } else {
          this.rectRect(a, b);
        }
      }
    }
  }

  // Impulse at a contact point, with friction and restitution.
  applyImpulse(a, b, nx, ny, px, py, penetration) {
    const rax = px - a.x;
    const ray = py - a.y;
    const rbx = px - b.x;
    const rby = py - b.y;
    const rvx = b.vx + -b.angVel * rby - (a.vx + -a.angVel * ray);
    const rvy = b.vy + b.angVel * rbx - (a.vy + a.angVel * rax);
    const velAlong = rvx * nx + rvy * ny;
    const totalInv = a.invMass + b.invMass;
    if (totalInv === 0) return;
    // Positional correction first (split by inverse mass).
    const percent = 0.8;
    const slop = 0.5;
    const corr = (Math.max(penetration - slop, 0) / totalInv) * percent;
    a.x -= nx * corr * a.invMass;
    a.y -= ny * corr * a.invMass;
    b.x += nx * corr * b.invMass;
    b.y += ny * corr * b.invMass;
    if (velAlong > 0) return; // separating
    const rest = Math.min(a.restitution, b.restitution);
    const raCross = rax * ny - ray * nx;
    const rbCross = rbx * ny - rby * nx;
    const denom =
      totalInv + raCross * raCross * a.invInertia + rbCross * rbCross * b.invInertia;
    let j = (-(1 + rest) * velAlong) / denom;
    const jx = j * nx;
    const jy = j * ny;
    a.vx -= jx * a.invMass;
    a.vy -= jy * a.invMass;
    a.angVel -= a.invInertia * (rax * jy - ray * jx);
    b.vx += jx * b.invMass;
    b.vy += jy * b.invMass;
    b.angVel += b.invInertia * (rbx * jy - rby * jx);
    // Friction along the tangent.
    const tx = -ny;
    const ty = nx;
    const rvt =
      (b.vx + -b.angVel * rby - (a.vx + -a.angVel * ray)) * tx +
      (b.vy + b.angVel * rbx - (a.vy + a.angVel * rax)) * ty;
    const mu = Math.sqrt(a.friction * b.friction);
    const jt = clamp((-rvt / denom) * 1, -mu * j, mu * j);
    a.vx -= jt * tx * a.invMass;
    a.vy -= jt * ty * a.invMass;
    a.angVel -= a.invInertia * (rax * jt * ty - ray * jt * tx);
    b.vx += jt * tx * b.invMass;
    b.vy += jt * ty * b.invMass;
    b.angVel += b.invInertia * (rbx * jt * ty - rby * jt * tx);
    if (this.onImpact) {
      const impact = -velAlong;
      if (impact > 90) this.onImpact(a, b, impact, px, py);
    }
  }

  circleCircle(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    const minDist = a.r + b.r;
    if (dist >= minDist || dist === 0) return;
    const nx = dx / dist;
    const ny = dy / dist;
    this.applyImpulse(a, b, nx, ny, a.x + nx * a.r, a.y + ny * a.r, minDist - dist);
  }

  circleRect(circle, rect) {
    // Closest point on the rectangle to the circle centre, in rect space.
    const c = Math.cos(-rect.angle);
    const s = Math.sin(-rect.angle);
    const dx = circle.x - rect.x;
    const dy = circle.y - rect.y;
    const lx = dx * c - dy * s;
    const ly = dx * s + dy * c;
    const cx = clamp(lx, -rect.w / 2, rect.w / 2);
    const cy = clamp(ly, -rect.h / 2, rect.h / 2);
    let px = cx;
    let py = cy;
    let inside = false;
    if (cx === lx && cy === ly) {
      // Centre inside the rectangle: push out along the shallowest axis.
      inside = true;
      const ex = rect.w / 2 - Math.abs(lx);
      const ey = rect.h / 2 - Math.abs(ly);
      if (ex < ey) {
        px = lx > 0 ? rect.w / 2 : -rect.w / 2;
      } else {
        py = ly > 0 ? rect.h / 2 : -rect.h / 2;
      }
    }
    // Back to world space.
    const wc = Math.cos(rect.angle);
    const ws = Math.sin(rect.angle);
    const wx = rect.x + px * wc - py * ws;
    const wy = rect.y + px * ws + py * wc;
    let nx = circle.x - wx;
    let ny = circle.y - wy;
    let dist = Math.hypot(nx, ny);
    if (inside) {
      dist = circle.r + 1;
      nx = wx - rect.x;
      ny = wy - rect.y;
      const n = Math.hypot(nx, ny) || 1;
      nx /= n;
      ny /= n;
    } else {
      if (dist >= circle.r || dist === 0) return;
      nx /= dist;
      ny /= dist;
    }
    this.applyImpulse(rect, circle, nx, ny, wx, wy, circle.r - dist + (inside ? 1 : 0));
  }

  rectRect(a, b) {
    // Separating-axis test on the two bodies' local axes.
    const axes = [];
    for (const body of [a, b]) {
      const c = Math.cos(body.angle);
      const s = Math.sin(body.angle);
      axes.push({ x: c, y: s });
      axes.push({ x: -s, y: c });
    }
    let minOverlap = Infinity;
    let bestAxis = null;
    for (const axis of axes) {
      const pa = this.projectRect(a, axis);
      const pb = this.projectRect(b, axis);
      const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
      if (overlap <= 0) return; // separating axis found
      if (overlap < minOverlap) {
        minOverlap = overlap;
        bestAxis = axis;
      }
    }
    // Normal should point from A toward B.
    let nx = bestAxis.x;
    let ny = bestAxis.y;
    if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) {
      nx = -nx;
      ny = -ny;
    }
    // Contact point: average of the deepest corners of each body.
    const contact = this.deepestContact(a, b, nx, ny);
    this.applyImpulse(a, b, nx, ny, contact.x, contact.y, minOverlap);
  }

  projectRect(body, axis) {
    let min = Infinity;
    let max = -Infinity;
    for (const p of body.corners()) {
      const d = p.x * axis.x + p.y * axis.y;
      if (d < min) min = d;
      if (d > max) max = d;
    }
    return { min, max };
  }

  deepestContact(a, b, nx, ny) {
    let ax = 0;
    let ay = 0;
    let an = 0;
    for (const p of a.corners()) {
      const d = p.x * nx + p.y * ny;
      if (d > -20) {
        ax += p.x;
        ay += p.y;
        an++;
      }
    }
    let bx = 0;
    let by = 0;
    let bn = 0;
    for (const p of b.corners()) {
      const d = p.x * nx + p.y * ny;
      if (d < 20) {
        bx += p.x;
        by += p.y;
        bn++;
      }
    }
    if (an === 0 || bn === 0) return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    return { x: (ax / an + bx / bn) / 2, y: (ay / an + by / bn) / 2 };
  }
}
