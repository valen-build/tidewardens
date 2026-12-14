// Unit figures, drawn as vector silhouettes so each class reads at a glance even when small:
// the Bulwark's tower shield, the Harpooner's hat and long harpoon, the Lamplighter's lantern
// staff, the crouched Reefrunner; the Host's domed Shellback, sac-bellied Spitter, eel-like
// Stalker and coral-crowned Tidecaller. Each stands on a team ring with a facing notch.

import { ISO, PALETTE } from '../config.js';
import { standingHeight } from '../core/pathfinding.js';
import { waterDepth } from '../core/tide.js';
import { project } from './iso.js';

const OUTLINE = '#101c22';
const UNIT_SCALE = 1.18;

const FACING_VECTORS = [
  { x: ISO.tileW / 2, y: ISO.tileH / 2 },
  { x: -ISO.tileW / 2, y: ISO.tileH / 2 },
  { x: -ISO.tileW / 2, y: -ISO.tileH / 2 },
  { x: ISO.tileW / 2, y: -ISO.tileH / 2 },
];

function shape(ctx, fill, build) {
  ctx.beginPath();
  build();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();
}

function bulwark(ctx, back) {
  shape(ctx, '#2b4a55', () => {
    ctx.rect(-9, -14, 7, 14);
    ctx.rect(2, -14, 7, 14);
  });
  shape(ctx, '#2f8f8c', () => {
    ctx.moveTo(-14, -14);
    ctx.lineTo(14, -14);
    ctx.lineTo(11, -36);
    ctx.lineTo(-11, -36);
    ctx.closePath();
  });
  shape(ctx, '#b8c4c8', () => ctx.arc(0, -42, 9, Math.PI, 0));
  shape(ctx, '#b8c4c8', () => ctx.rect(-9, -42, 18, 6));
  shape(ctx, '#e06a3b', () => {
    ctx.moveTo(-2, -51);
    ctx.lineTo(2, -51);
    ctx.lineTo(1, -58);
    ctx.lineTo(-3, -57);
    ctx.closePath();
  });
  if (!back) {
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(-5, -40, 10, 2);
  }
  // Tower shield with the lighthouse sign.
  shape(ctx, '#c9b98d', () => ctx.roundRect(5, -40, 16, 34, 3));
  ctx.strokeStyle = '#7d6a3e';
  ctx.strokeRect(8, -37, 10, 28);
  ctx.fillStyle = '#e06a3b';
  ctx.fillRect(11.5, -31, 3, 16);
  ctx.fillStyle = '#ffd36b';
  ctx.fillRect(10.5, -34, 5, 4);
  ctx.strokeStyle = OUTLINE;
  shape(ctx, '#8a9296', () => {
    ctx.rect(-20, -30, 4, 14);
    ctx.rect(-22, -34, 8, 6);
  });
}

function harpooner(ctx, back) {
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#5a3d22';
  ctx.beginPath();
  ctx.moveTo(-16, -6);
  ctx.lineTo(20, -60);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
  shape(ctx, '#d8dde0', () => {
    ctx.moveTo(20, -60);
    ctx.lineTo(27, -71);
    ctx.lineTo(16, -63);
    ctx.lineTo(24, -59);
    ctx.closePath();
  });
  shape(ctx, '#3a4752', () => {
    ctx.rect(-6, -14, 5, 14);
    ctx.rect(2, -14, 5, 14);
  });
  shape(ctx, '#3f7f9a', () => {
    ctx.moveTo(-9, -12);
    ctx.lineTo(9, -12);
    ctx.lineTo(7, -36);
    ctx.lineTo(-7, -36);
    ctx.closePath();
  });
  shape(ctx, '#b98a57', () => ctx.arc(-7, -26, 6, 0, Math.PI * 2));
  shape(ctx, back ? '#3a2a1c' : '#e0b48a', () => ctx.arc(0, -42, 6, 0, Math.PI * 2));
  shape(ctx, '#4a3424', () => ctx.ellipse(0, -46, 15, 4, 0, 0, Math.PI * 2));
  shape(ctx, '#4a3424', () => ctx.rect(-6, -55, 12, 9));
}

function lamplighter(ctx, back, time) {
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#6b4a2b';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(14, -58);
  ctx.lineTo(22, -58);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
  shape(ctx, '#e9dfc3', () => {
    ctx.moveTo(-13, 0);
    ctx.lineTo(10, 0);
    ctx.lineTo(4, -38);
    ctx.lineTo(-5, -38);
    ctx.closePath();
  });
  shape(ctx, '#c2524a', () => ctx.rect(-8, -20, 16, 4));
  shape(ctx, '#c2524a', () => {
    ctx.moveTo(-8, -36);
    ctx.quadraticCurveTo(0, -58, 8, -36);
    ctx.closePath();
  });
  if (!back) shape(ctx, '#e0b48a', () => ctx.arc(0, -40, 4, 0, Math.PI * 2));
  const glow = 0.75 + 0.25 * Math.sin(time * 4);
  const g = ctx.createRadialGradient(22, -50, 1, 22, -50, 18);
  g.addColorStop(0, `rgba(255, 220, 120, ${0.85 * glow})`);
  g.addColorStop(1, 'rgba(255, 200, 90, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(22, -50, 18, 0, Math.PI * 2);
  ctx.fill();
  shape(ctx, '#ffd36b', () => ctx.rect(18.5, -55, 7, 9));
}

function reefrunner(ctx, back, time) {
  ctx.strokeStyle = '#e0a83b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-4, -32);
  ctx.quadraticCurveTo(-16, -30 + Math.sin(time * 6) * 2, -24, -26 + Math.sin(time * 6 + 1) * 3);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
  shape(ctx, '#2b4a55', () => {
    ctx.moveTo(-10, 0);
    ctx.lineTo(-6, -14);
    ctx.lineTo(-1, -14);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.moveTo(4, 0);
    ctx.lineTo(4, -14);
    ctx.lineTo(9, -14);
    ctx.lineTo(10, 0);
    ctx.closePath();
  });
  shape(ctx, '#2f8f8c', () => {
    ctx.moveTo(-9, -13);
    ctx.lineTo(10, -13);
    ctx.lineTo(8, -30);
    ctx.lineTo(-5, -32);
    ctx.closePath();
  });
  shape(ctx, back ? '#2b2b2b' : '#e0b48a', () => ctx.arc(3, -37, 6, 0, Math.PI * 2));
  shape(ctx, '#e0a83b', () => ctx.rect(-3, -42, 12, 4));
  for (const [x, y, s] of [
    [12, -20, 1],
    [-12, -18, -1],
  ]) {
    shape(ctx, '#d8dde0', () => {
      ctx.moveTo(x, y);
      ctx.lineTo(x + 10 * s, y - 10);
      ctx.quadraticCurveTo(x + 15 * s, y - 2, x + 9 * s, y + 2);
      ctx.lineTo(x + 8 * s, y - 4);
      ctx.closePath();
    });
  }
}

function shellback(ctx, back, time) {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(s * (8 + i * 4), -8);
      ctx.lineTo(s * (16 + i * 4), -2);
      ctx.lineTo(s * (18 + i * 4), 2);
      ctx.stroke();
    }
  }
  shape(ctx, '#6e3c5a', () => {
    ctx.moveTo(-22, -8);
    ctx.quadraticCurveTo(-22, -40, 0, -42);
    ctx.quadraticCurveTo(22, -40, 22, -8);
    ctx.closePath();
  });
  ctx.fillStyle = '#9a5a74';
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 8 - 3, -38 + Math.abs(i) * 4);
    ctx.lineTo(i * 8, -47 + Math.abs(i) * 5);
    ctx.lineTo(i * 8 + 3, -38 + Math.abs(i) * 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(16, 28, 34, 0.5)';
  ctx.beginPath();
  ctx.moveTo(-16, -20);
  ctx.quadraticCurveTo(0, -28, 16, -20);
  ctx.stroke();
  ctx.strokeStyle = OUTLINE;
  if (!back) {
    const blink = Math.sin(time * 3) > 0.95 ? 0.2 : 1;
    ctx.fillStyle = `rgba(125, 255, 176, ${blink})`;
    ctx.beginPath();
    ctx.arc(-5, -14, 2.5, 0, Math.PI * 2);
    ctx.arc(5, -14, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  shape(ctx, '#b0526a', () => {
    ctx.moveTo(18, -14);
    ctx.quadraticCurveTo(34, -24, 30, -36);
    ctx.lineTo(24, -28);
    ctx.lineTo(28, -24);
    ctx.quadraticCurveTo(22, -18, 16, -18);
    ctx.closePath();
  });
}

function spitter(ctx, back, time) {
  shape(ctx, '#4f6b3a', () => {
    ctx.rect(-8, -10, 5, 10);
    ctx.rect(3, -10, 5, 10);
  });
  shape(ctx, '#6aa84f', () => ctx.ellipse(-2, -20, 13, 12, 0, 0, Math.PI * 2));
  ctx.fillStyle = 'rgba(200, 255, 140, 0.5)';
  ctx.beginPath();
  ctx.ellipse(-5, -23, 5, 4, -0.4, 0, Math.PI * 2);
  ctx.fill();
  shape(ctx, '#4e7a3c', () => {
    ctx.moveTo(4, -28);
    ctx.quadraticCurveTo(10, -48, 18, -50);
    ctx.lineTo(22, -44);
    ctx.quadraticCurveTo(14, -40, 11, -26);
    ctx.closePath();
  });
  shape(ctx, '#7cc35b', () => {
    ctx.moveTo(14, -54);
    ctx.lineTo(28, -50);
    ctx.lineTo(18, -44);
    ctx.closePath();
  });
  shape(ctx, '#2f4a24', () => {
    ctx.moveTo(-10, -30);
    ctx.lineTo(-16, -42);
    ctx.lineTo(-4, -32);
    ctx.closePath();
  });
  if (!back) {
    ctx.fillStyle = '#ff6b5e';
    ctx.beginPath();
    ctx.arc(19, -51, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  const drip = (time * 20) % 12;
  ctx.fillStyle = '#b6f06a';
  ctx.beginPath();
  ctx.arc(26, -46 + drip, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function stalker(ctx, back, time) {
  const w = Math.sin(time * 5) * 2;
  shape(ctx, '#3c5560', () => {
    ctx.moveTo(-24, -4);
    ctx.quadraticCurveTo(-14, -18 + w, -2, -12);
    ctx.quadraticCurveTo(10, -6 - w, 14, -24);
    ctx.quadraticCurveTo(18, -34, 26, -30);
    ctx.lineTo(28, -22);
    ctx.quadraticCurveTo(20, -24, 18, -14);
    ctx.quadraticCurveTo(12, 2 + w, -2, -2);
    ctx.quadraticCurveTo(-14, -6, -24, -4);
    ctx.closePath();
  });
  shape(ctx, '#2a3b44', () => {
    ctx.moveTo(-14, -12 + w);
    ctx.lineTo(-8, -24 + w);
    ctx.lineTo(0, -12);
    ctx.closePath();
    ctx.moveTo(6, -10);
    ctx.lineTo(12, -22);
    ctx.lineTo(14, -14);
    ctx.closePath();
  });
  if (!back) {
    ctx.fillStyle = '#7dffb0';
    ctx.beginPath();
    ctx.arc(22, -28, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#d8e8e0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(24, -23);
  ctx.lineTo(26, -21);
  ctx.lineTo(27, -24);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
}

function tidecaller(ctx, back, time) {
  shape(ctx, '#3b2448', () => {
    ctx.moveTo(-16, 0);
    for (let i = 0; i <= 4; i += 1) ctx.quadraticCurveTo(-16 + i * 8 - 4, 6 + Math.sin(time * 3 + i) * 2, -16 + i * 8, 0);
    ctx.lineTo(9, -40);
    ctx.lineTo(-9, -40);
    ctx.closePath();
  });
  shape(ctx, '#5c3a6e', () => {
    ctx.moveTo(-10, -40);
    ctx.lineTo(10, -40);
    ctx.lineTo(6, -24);
    ctx.lineTo(-6, -24);
    ctx.closePath();
  });
  shape(ctx, back ? '#2a1a33' : '#7f9fa8', () => ctx.arc(0, -46, 7, 0, Math.PI * 2));
  ctx.strokeStyle = '#ff7f6e';
  ctx.lineWidth = 2.5;
  for (const [a, b, c] of [
    [-6, -52, -12],
    [0, -53, 0],
    [6, -52, 12],
  ]) {
    ctx.beginPath();
    ctx.moveTo(a, b);
    ctx.lineTo(c, -64);
    ctx.moveTo((a + c) / 2, (b - 64) / 2 + 2);
    ctx.lineTo((a + c) / 2 + 4, (b - 64) / 2 - 4);
    ctx.stroke();
  }
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#c9b98d';
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-18, -60);
  ctx.stroke();
  const g = ctx.createRadialGradient(-18, -64, 1, -18, -64, 14);
  g.addColorStop(0, 'rgba(125, 255, 210, 0.95)');
  g.addColorStop(1, 'rgba(125, 255, 210, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(-18, -64, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
  if (!back) {
    ctx.fillStyle = '#7dffb0';
    ctx.fillRect(-4, -48, 3, 2);
    ctx.fillRect(2, -48, 3, 2);
  }
}

const FIGURES = { bulwark, harpooner, lamplighter, reefrunner, shellback, spitter, stalker, tidecaller };

/** Draw one class figure with its feet at (x, y). Used by the board and by HUD portraits. */
export function drawFigure(ctx, classId, x, y, opts = {}) {
  const scale = opts.scale ?? 1;
  const faceLeft = opts.faceLeft ?? false;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(faceLeft ? -scale : scale, scale);
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUTLINE;
  FIGURES[classId](ctx, Boolean(opts.back), opts.time ?? 0);
  ctx.restore();
}

function drawHpPips(ctx, x, y, unit) {
  const w = 36;
  const frac = Math.max(0, unit.vis.hp) / unit.maxHp;
  ctx.fillStyle = 'rgba(8, 16, 20, 0.85)';
  ctx.fillRect(x - w / 2 - 2, y - 2, w + 4, 8);
  ctx.fillStyle = frac > 0.5 ? '#6fd37a' : frac > 0.25 ? '#f2c14e' : '#ff5e5e';
  ctx.fillRect(x - w / 2, y, w * frac, 4);
  ctx.fillStyle = 'rgba(8, 16, 20, 0.85)';
  for (let i = 1; i < unit.maxHp; i += 1) {
    if (i % 2 === 0) ctx.fillRect(x - w / 2 + (w * i) / unit.maxHp, y, 1, 4);
  }
}

function drawStatusBadges(ctx, x, y, unit) {
  const badges = [];
  if (unit.statuses.marked > 0) badges.push(['#ff9f43', 'M']);
  if (unit.statuses.slowed > 0) badges.push(['#c08bff', 'H']);
  if (unit.statuses.soaked > 0) badges.push(['#6fd0ff', 'S']);
  if (unit.statuses.braced > 0) badges.push(['#f2c14e', 'B']);
  badges.forEach(([color, letter], i) => {
    const bx = x + 24 + i * 13;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(bx, y + 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10161a';
    ctx.font = '800 9px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(letter, bx, y + 5);
  });
}

export function drawUnit(ctx, scene, unit) {
  const { battle, cam, time } = scene;
  const vis = unit.vis;
  const tile = battle.grid.get(Math.round(vis.x), Math.round(vis.y));
  if (vis.h === undefined) vis.h = standingHeight(tile, battle.tide);
  const foot = project(battle.grid, cam, vis.x, vis.y, vis.h + vis.z);
  const lungeVec = FACING_VECTORS[vis.lungeDir ?? 0];
  const fx = foot.x + (lungeVec.x / 3) * vis.lunge;
  const fy = foot.y + (lungeVec.y / 3) * vis.lunge;
  const team = unit.faction === 'wardens' ? PALETTE.warden : PALETTE.host;
  const isActive = scene.activeId === unit.id;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, vis.fade));

  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(fx, fy + 2, 23, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isActive ? PALETTE.gold : team;
  ctx.lineWidth = isActive ? 3.5 : 2.5;
  ctx.beginPath();
  ctx.ellipse(fx, fy, 22, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  const fv = FACING_VECTORS[unit.facing];
  const len = Math.hypot(fv.x, fv.y);
  const nx = fv.x / len;
  const ny = fv.y / len;
  ctx.fillStyle = isActive ? PALETTE.gold : team;
  ctx.beginPath();
  ctx.moveTo(fx + nx * 27, fy + ny * 13.5);
  ctx.lineTo(fx + nx * 17 - ny * 6, fy + ny * 8.5 + nx * 3);
  ctx.lineTo(fx + nx * 17 + ny * 6, fy + ny * 8.5 - nx * 3);
  ctx.closePath();
  ctx.fill();

  const depth = tile ? waterDepth(tile, battle.tide) : 0;
  const swimming = depth > 0 && unit.cls.swimmer;
  ctx.save();
  if (swimming) {
    ctx.beginPath();
    ctx.rect(fx - 60, fy - 120, 120, 112);
    ctx.clip();
  }
  if (vis.flash > 0) ctx.filter = `brightness(${1 + vis.flash * 2.5})`;
  const faceLeft = unit.facing === 1 || unit.facing === 2;
  const back = unit.facing === 2 || unit.facing === 3;
  drawFigure(ctx, unit.classId, fx, fy, { faceLeft, back, time: time + unit.id, scale: UNIT_SCALE });
  ctx.restore();

  if (depth > 0) {
    const wy = swimming ? fy - 8 : fy - 6;
    ctx.fillStyle = 'rgba(80, 170, 200, 0.55)';
    ctx.beginPath();
    ctx.ellipse(fx, wy, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(230, 250, 255, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(fx, wy, 22 + Math.sin(time * 3) * 2, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const top = fy - (unit.classId === 'stalker' ? 46 : unit.classId === 'tidecaller' ? 80 : 70) * UNIT_SCALE;
  drawHpPips(ctx, fx, top, unit);
  drawStatusBadges(ctx, fx, top, unit);
  if (isActive) {
    const bob = Math.sin(time * 5) * 3;
    ctx.fillStyle = PALETTE.gold;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fx - 7, top - 16 + bob);
    ctx.lineTo(fx + 7, top - 16 + bob);
    ctx.lineTo(fx, top - 7 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
