// RUNTUH RAYA — input.js
// Mouse + keyboard: toolbar clicks, drag-to-draw planks and beams,
// click-to-spawn balls and wheels, grab-and-throw parts, rope tying,
// cannon aiming, and the keyboard shortcuts.

import { TOOLS, WORLD_W, WORLD_H } from './world.js';
import { toolbarHit } from './render.js';

export class Input {
  constructor(canvas, world) {
    this.canvas = canvas;
    this.world = world;
    this.mouse = { x: 0, y: 0, down: false };
    this.drawing = false;
    this.draggingBody = false;
    canvas.addEventListener('mousedown', (e) => this.onDown(e));
    canvas.addEventListener('mousemove', (e) => this.onMove(e));
    window.addEventListener('mouseup', (e) => this.onUp(e));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  toWorld(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * WORLD_W,
      y: ((e.clientY - rect.top) / rect.height) * WORLD_H,
    };
  }

  onDown(e) {
    this.world.sounds.ensure();
    const p = this.toWorld(e);
    this.mouse = { ...p, down: true };
    // Toolbar first.
    const hit = toolbarHit(p.x, p.y);
    if (hit) {
      if (hit.kind === 'tool') this.selectTool(hit.tool);
      else this.control(hit.id);
      return;
    }
    if (p.y < 130) return; // title / banner strip: not the yard
    const tool = this.world.tool;
    if (tool === 'plank' || tool === 'beam') {
      this.world.dragStart = { ...p };
      this.world.dragMouse = { ...p };
      this.drawing = true;
    } else if (tool === 'ball' || tool === 'wheel') {
      this.world.spawnPart(tool, p.x, p.y);
    } else if (tool === 'rope') {
      this.world.tieRope(p.x, p.y);
    } else if (tool === 'eraser') {
      this.world.eraseAt(p.x, p.y);
    } else if (tool === 'cannon') {
      this.world.fireCannon(p.x, p.y);
    } else if (tool === 'wrecking') {
      this.world.dropWreckingBall();
    } else {
      // Grab a part and throw it around.
      const grabbed = this.world.grab(p.x, p.y);
      this.draggingBody = !!grabbed;
    }
  }

  onMove(e) {
    const p = this.toWorld(e);
    this.mouse = { ...p, down: this.mouse.down };
    this.world.dragMouse = { ...p };
    if (this.drawing) this.world.dragMouse = { ...p };
    if (this.draggingBody) this.world.dragGrabbed(p.x, p.y);
  }

  onUp(e) {
    const p = this.toWorld(e);
    this.mouse.down = false;
    if (this.drawing && this.world.dragStart) {
      const s = this.world.dragStart;
      const dist = Math.hypot(p.x - s.x, p.y - s.y);
      if (dist > 24) {
        this.world.spawnPart(this.world.tool, s.x, s.y, p.x, p.y);
      } else {
        this.world.spawnPart(this.world.tool, s.x, s.y, s.x + 90, s.y);
      }
      this.world.dragStart = null;
      this.drawing = false;
    }
    if (this.draggingBody) {
      this.world.grabbed = null;
      this.draggingBody = false;
    }
  }

  selectTool(id) {
    this.world.tool = id;
    this.world.ropeFirst = null;
    this.world.sounds.ensure();
    this.world.sounds.pop();
  }

  control(id) {
    const w = this.world;
    w.sounds.ensure();
    if (id === 'drop') w.dropWreckingBall();
    else if (id === 'pause') {
      w.paused = !w.paused;
      w.say(w.paused ? 'Paused — press P to play.' : 'Playing!');
    } else if (id === 'wind') {
      w.windOn = !w.windOn;
      if (w.windOn) w.windDir = -w.windDir;
      w.say(w.windOn ? `Wind on — blowing ${w.windDir > 0 ? 'right' : 'left'}!` : 'Wind off.');
    } else if (id === 'gravity') {
      w.gravityOn = !w.gravityOn;
      w.say(w.gravityOn ? 'Gravity on.' : 'Zero gravity! Parts float.');
    } else if (id === 'reset') {
      w.reset();
    }
    w.sounds.pop();
  }

  onKey(e) {
    const w = this.world;
    if (e.repeat) return;
    const tool = TOOLS.find((t) => t.key === e.key);
    if (tool) {
      this.selectTool(tool.id);
      return;
    }
    switch (e.key) {
      case ' ':
        e.preventDefault();
        w.sounds.ensure();
        w.dropWreckingBall();
        break;
      case 'r':
      case 'R':
        w.reset();
        break;
      case 'p':
      case 'P':
        w.paused = !w.paused;
        w.say(w.paused ? 'Paused — press P to play.' : 'Playing!');
        break;
      case 'g':
      case 'G':
        w.gravityOn = !w.gravityOn;
        w.say(w.gravityOn ? 'Gravity on.' : 'Zero gravity! Parts float.');
        break;
      case 'm':
      case 'M':
        w.sounds.toggleMute();
        w.say(w.sounds.muted ? 'Sound off.' : 'Sound on.');
        break;
      case 'c':
      case 'C':
        w.fireCannon(w.cannonPos.x + 400, w.cannonPos.y - 260);
        break;
      default:
        break;
    }
  }
}
