// RUNTUH RAYA — render.js
// All drawing: the construction yard, the crane, the parts, the toolbar
// and the HUD. Flat bright 2D canvas art, no images.

import { WORLD_W, WORLD_H, GROUND_Y, TOOLS } from './world.js';

export const TOOLBAR_H = 64;
export const TOOL_BUTTON_W = 84;
export const TOOL_BUTTON_H = 44;

export function toolButtonRect(i) {
  return {
    x: 12 + i * (TOOL_BUTTON_W + 6),
    y: 10,
    w: TOOL_BUTTON_W,
    h: TOOL_BUTTON_H,
  };
}

export function toolbarHit(x, y) {
  if (y < 8 || y > 8 + TOOL_BUTTON_H) return null;
  for (let i = 0; i < TOOLS.length; i++) {
    const r = toolButtonRect(i);
    if (x >= r.x && x <= r.x + r.w) return { kind: 'tool', index: i, tool: TOOLS[i].id };
  }
  // Right-hand control buttons.
  const controls = controlRects();
  for (const c of controls) {
    if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) {
      return { kind: 'control', id: c.id };
    }
  }
  return null;
}

export function controlRects() {
  const labels = [
    { id: 'drop', label: '💥 DROP BALL' },
    { id: 'pause', label: '⏸ Pause' },
    { id: 'wind', label: '🌬 Wind' },
    { id: 'gravity', label: '🌍 Gravity' },
    { id: 'reset', label: '↺ Reset' },
  ];
  const widths = [128, 84, 84, 96, 84];
  const out = [];
  let x = WORLD_W - 12;
  for (let i = 0; i < labels.length; i++) {
    x -= widths[i];
    out.push({ ...labels[i], x, y: 10, w: widths[i], h: TOOL_BUTTON_H });
    x -= 8;
  }
  return out;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCloud(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.ellipse(x, y, 46 * s, 20 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 30 * s, y + 6 * s, 30 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 32 * s, y + 6 * s, 32 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function render(ctx, world) {
  const shakeX = world.shake ? (Math.random() - 0.5) * world.shake : 0;
  const shakeY = world.shake ? (Math.random() - 0.5) * world.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Sky gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  sky.addColorStop(0, '#7ec8f7');
  sky.addColorStop(0.55, '#aee3fb');
  sky.addColorStop(1, '#fdf3c9');
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, WORLD_W + 40, WORLD_H + 40);

  // Sun with rays.
  ctx.save();
  ctx.translate(1120, 120);
  ctx.fillStyle = '#ffd93b';
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,59,0.7)';
  ctx.lineWidth = 6;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 54, Math.sin(a) * 54);
    ctx.lineTo(Math.cos(a) * 70, Math.sin(a) * 70);
    ctx.stroke();
  }
  ctx.restore();

  for (const c of world.clouds) drawCloud(ctx, c.x, c.y, c.s);

  // Distant crane silhouette on the left.
  ctx.strokeStyle = '#6b7c93';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(150, GROUND_Y);
  ctx.lineTo(150, 240);
  ctx.moveTo(150, 240);
  ctx.lineTo(330, 300);
  ctx.moveTo(150, 260);
  ctx.lineTo(60, 300);
  ctx.stroke();
  ctx.fillStyle = '#6b7c93';
  ctx.fillRect(138, 232, 24, 18);
  ctx.strokeStyle = '#8d99ae';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(330, 300);
  ctx.lineTo(330, 372);
  ctx.stroke();
  ctx.fillStyle = '#ef476f';
  ctx.fillRect(322, 372, 16, 14);

  // Ground: dirt with a grass strip and yard markings.
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(-20, GROUND_Y, WORLD_W + 40, WORLD_H - GROUND_Y + 20);
  ctx.fillStyle = '#6fbf4a';
  ctx.fillRect(-20, GROUND_Y, WORLD_W + 40, 16);
  ctx.fillStyle = '#5da83e';
  for (let x = 0; x < WORLD_W; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 16);
    ctx.lineTo(x + 8, GROUND_Y + 4);
    ctx.lineTo(x + 16, GROUND_Y + 16);
    ctx.fill();
  }
  // Hazard stripes near the tower pad.
  ctx.save();
  ctx.beginPath();
  ctx.rect(520, GROUND_Y + 26, 240, 14);
  ctx.clip();
  for (let x = 500; x < 780; x += 24) {
    ctx.fillStyle = (x / 24) % 2 === 0 ? '#ffd166' : '#2b2d42';
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 40);
    ctx.lineTo(x + 14, GROUND_Y + 26);
    ctx.lineTo(x + 26, GROUND_Y + 26);
    ctx.lineTo(x + 12, GROUND_Y + 40);
    ctx.fill();
  }
  ctx.restore();

  // The wrecking crane on the right: mast, jib, cable, counterweight.
  const pivot = world.cranePivot;
  ctx.strokeStyle = '#e07a2f';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(1130, GROUND_Y);
  ctx.lineTo(1130, 110);
  ctx.moveTo(1130, 110);
  ctx.lineTo(900, 110);
  ctx.moveTo(1130, 110);
  ctx.lineTo(1210, 150);
  ctx.stroke();
  ctx.strokeStyle = '#c96a24';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(1130, 110);
  ctx.lineTo(1130, 190);
  ctx.lineTo(1210, 150);
  ctx.stroke();
  ctx.fillStyle = '#2b2d42';
  ctx.fillRect(1112, 84, 36, 26);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RUNTUH', 1130, 102);

  // Cable from the pivot to the wrecking ball.
  const ball = world.wreckingBall;
  if (ball) {
    ctx.strokeStyle = '#3a3a3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y);
    ctx.lineTo(ball.x, ball.y);
    ctx.stroke();
  }

  // Cannon on the left.
  const cp = world.cannonPos;
  ctx.save();
  ctx.translate(cp.x, cp.y);
  ctx.rotate(world.cannonAngle);
  ctx.fillStyle = '#1d3557';
  roundRect(ctx, 0, -14, 52, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#457b9d';
  ctx.beginPath();
  ctx.arc(52, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#5c3a1e';
  ctx.beginPath();
  ctx.arc(cp.x, cp.y + 22, 16, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(cp.x - 16, cp.y + 20, 32, 8);

  // Bodies.
  for (const b of world.engine.bodies) {
    if (b.kind === 'ground' || b.kind === 'wall' || b.kind === 'pivot') continue;
    if (b.kind === 'platform') {
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
      continue;
    }
    drawBody(ctx, b);
  }

  // Rope joints.
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 3;
  for (const j of world.engine.joints) {
    if (j.kind !== 'rope') continue;
    const pa = j.anchorWorld(j.a, j.ax, j.ay);
    const pb = j.anchorWorld(j.b, j.bx, j.by);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }

  // Dust particles.
  for (const p of world.particles) {
    const alpha = 1 - p.life / p.maxLife;
    ctx.globalAlpha = alpha * 0.8;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (1 + p.life), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Drag preview: the plank / beam being drawn.
  if (world.dragStart && (world.tool === 'plank' || world.tool === 'beam')) {
    const s = world.dragStart;
    const m = world.dragMouse || s;
    ctx.strokeStyle = world.tool === 'beam' ? '#8d99ae' : '#d9a05b';
    ctx.lineWidth = world.tool === 'beam' ? 12 : 16;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(m.x, m.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Rope-first-part highlight.
  if (world.ropeFirst) {
    const b = world.ropeFirst;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(b.x, b.y, (b.r || Math.max(b.w, b.h) / 2) + 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();

  drawToolbar(ctx, world);
  drawHud(ctx, world);
}

function drawBody(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  if (b.shape === 'circle') {
    if (b.kind === 'wrecking') {
      const grad = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.3, b.r * 0.2, 0, 0, b.r);
      grad.addColorStop(0, '#565a75');
      grad.addColorStop(1, '#23233a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, b.r - 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.font = `bold ${Math.round(b.r * 0.55)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('💥', 0, 1);
    } else if (b.kind === 'wheel') {
      ctx.fillStyle = '#3a506b';
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e0e5ec';
      ctx.beginPath();
      ctx.arc(0, 0, b.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e0e5ec';
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * b.r * 0.45, Math.sin(a) * b.r * 0.45);
        ctx.lineTo(Math.cos(a) * b.r * 0.9, Math.sin(a) * b.r * 0.9);
        ctx.stroke();
      }
    } else {
      const grad = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.35, b.r * 0.15, 0, 0, b.r);
      grad.addColorStop(0, '#ffffff88');
      grad.addColorStop(0.25, b.color);
      grad.addColorStop(1, '#00000033');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(-b.r * 0.35, -b.r * 0.4, b.r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = b.color;
    roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 4);
    ctx.fill();
    if (b.kind === 'plank') {
      ctx.strokeStyle = 'rgba(120,72,20,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-b.w / 2 + 6, 0);
      ctx.lineTo(b.w / 2 - 6, 0);
      ctx.stroke();
      ctx.fillStyle = 'rgba(120,72,20,0.5)';
      ctx.beginPath();
      ctx.arc(-b.w / 2 + 8, 0, 2.5, 0, Math.PI * 2);
      ctx.arc(b.w / 2 - 8, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'beam') {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(-b.w / 2 + 4, -b.h / 2 + 2, b.w - 8, 3);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.arc(-b.w / 2 + 8, 0, 2.5, 0, Math.PI * 2);
      ctx.arc(b.w / 2 - 8, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawToolbar(ctx, world) {
  // Toolbar panel.
  ctx.fillStyle = 'rgba(43,45,66,0.92)';
  roundRect(ctx, 0, 0, WORLD_W, TOOLBAR_H, 0);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  TOOLS.forEach((tool, i) => {
    const r = toolButtonRect(i);
    const active = world.tool === tool.id;
    ctx.fillStyle = active ? '#ffd166' : 'rgba(255,255,255,0.14)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.fillStyle = active ? '#2b2d42' : '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${tool.key} ${tool.label}`, r.x + r.w / 2, r.y + r.h / 2);
  });

  for (const c of controlRects()) {
    const active =
      (c.id === 'pause' && world.paused) ||
      (c.id === 'wind' && world.windOn) ||
      (c.id === 'gravity' && world.gravityOn);
    ctx.fillStyle = c.id === 'drop' ? '#ef476f' : active ? '#ffd166' : 'rgba(255,255,255,0.14)';
    roundRect(ctx, c.x, c.y, c.w, c.h, 8);
    ctx.fill();
    ctx.fillStyle = c.id === 'drop' ? '#ffffff' : active ? '#2b2d42' : '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.label, c.x + c.w / 2, c.y + c.h / 2);
  }

  // Title + hint line under the toolbar.
  ctx.fillStyle = '#2b2d42';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('🏗️ RUNTUH RAYA', 16, 100);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#2b2d42';
  const tool = TOOLS.find((t) => t.id === world.tool);
  ctx.fillText(
    `Build & Break Sandbox — ${tool.label}: ${tool.hint}  •  1-8 tools  •  Space drop ball  •  R reset  •  P pause  •  G gravity`,
    16,
    122,
  );
}

function drawHud(ctx, world) {
  const collapse = world.collapsePercent();
  const x = WORLD_W - 308;
  const y = 88;
  // Collapse-o-meter panel.
  ctx.fillStyle = 'rgba(43,45,66,0.9)';
  roundRect(ctx, x, y, 292, 118, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('💥 COLLAPSE-O-METER', x + 14, y + 24);
  // Bar.
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, x + 14, y + 36, 264, 20, 10);
  ctx.fill();
  const frac = collapse / 100;
  const grad = ctx.createLinearGradient(x + 14, 0, x + 278, 0);
  grad.addColorStop(0, '#6fbf4a');
  grad.addColorStop(0.5, '#ffd166');
  grad.addColorStop(1, '#ef476f');
  ctx.fillStyle = grad;
  if (frac > 0.01) {
    roundRect(ctx, x + 14, y + 36, 264 * frac, 20, 10);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`${collapse}% destroyed`, x + 14, y + 76);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(
    `Parts: ${world.partCount()}   Shots: ${world.shotsLeft}/3   Best: ${world.bestCollapse}%`,
    x + 14,
    y + 98,
  );

  // Challenge banner.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(ctx, 16, 132, 470, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#2b2d42';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    '🎯 CHALLENGE: build a tower that survives 3 wrecking-ball hits — or knock the stack down in fewest shots!',
    26,
    152,
  );

  // Transient message.
  if (world.message && world.time < world.messageUntil) {
    ctx.font = 'bold 17px sans-serif';
    const w = ctx.measureText(world.message).width + 28;
    ctx.fillStyle = 'rgba(43,45,66,0.92)';
    roundRect(ctx, (WORLD_W - w) / 2, WORLD_H - 84, w, 36, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, WORLD_W / 2, WORLD_H - 60);
  }

  // Wind indicator.
  if (world.windOn) {
    ctx.fillStyle = '#2b2d42';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(world.windDir > 0 ? '🌬️ Wind →' : '🌬️ Wind ←', 16, WORLD_H - 24);
  }
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(43,45,66,0.7)';
  ctx.textAlign = 'right';
  ctx.fillText('RUNTUH RAYA — an original physics sandbox', WORLD_W - 16, WORLD_H - 12);
}
