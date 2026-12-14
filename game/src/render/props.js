// Terrain props painted on top of their tiles: swaying salt reeds, boulders, ruined walls and
// urchin beds. Each is a few canvas paths, so the board needs no image files.

import { ISO } from '../config.js';
import { diamond, pathPoly, project, shade } from './iso.js';

function drawReeds(ctx, c, time, seed) {
  for (let i = 0; i < 9; i += 1) {
    const ox = ((i * 37 + seed * 13) % 34) - 17;
    const oy = ((i * 23 + seed * 7) % 14) - 7;
    const h = 16 + ((i * 11 + seed) % 9);
    const sway = Math.sin(time * 1.8 + i + seed) * 2.5;
    ctx.strokeStyle = i % 2 ? '#5d7f35' : '#8aa848';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(c.x + ox, c.y + oy);
    ctx.quadraticCurveTo(c.x + ox + sway * 0.4, c.y + oy - h * 0.6, c.x + ox + sway, c.y + oy - h);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#7a5a33';
      ctx.beginPath();
      ctx.ellipse(c.x + ox + sway, c.y + oy - h, 1.8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBoulder(ctx, c) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + 3, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7c7a72';
  ctx.beginPath();
  ctx.moveTo(c.x - 22, c.y + 2);
  ctx.quadraticCurveTo(c.x - 24, c.y - 22, c.x - 4, c.y - 30);
  ctx.quadraticCurveTo(c.x + 18, c.y - 30, c.x + 22, c.y - 6);
  ctx.quadraticCurveTo(c.x + 20, c.y + 6, c.x, c.y + 8);
  ctx.quadraticCurveTo(c.x - 16, c.y + 8, c.x - 22, c.y + 2);
  ctx.fill();
  ctx.fillStyle = '#a19e93';
  ctx.beginPath();
  ctx.moveTo(c.x - 14, c.y - 14);
  ctx.quadraticCurveTo(c.x - 12, c.y - 27, c.x + 2, c.y - 27);
  ctx.quadraticCurveTo(c.x - 4, c.y - 18, c.x - 14, c.y - 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 30, 30, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(c.x + 4, c.y - 18);
  ctx.lineTo(c.x + 10, c.y - 8);
  ctx.lineTo(c.x + 8, c.y);
  ctx.stroke();
}

function drawWall(ctx, grid, cam, tile) {
  const h = 1.7;
  const lo = diamond(grid, cam, tile.x, tile.y, tile.h, 8);
  const hi = diamond(grid, cam, tile.x, tile.y, tile.h + h, 8);
  ctx.fillStyle = '#7b7365';
  pathPoly(ctx, [hi[3], hi[2], lo[2], lo[3]]);
  ctx.fill();
  ctx.fillStyle = '#958c7c';
  pathPoly(ctx, [hi[2], hi[1], lo[1], lo[2]]);
  ctx.fill();
  ctx.fillStyle = '#b3aa98';
  pathPoly(ctx, hi);
  ctx.fill();
  // Broken crenellations and mortar lines.
  ctx.strokeStyle = 'rgba(40, 35, 30, 0.45)';
  ctx.lineWidth = 1;
  for (let k = 1; k < 4; k += 1) {
    const y = lo[2].y - (lo[2].y - hi[2].y) * (k / 4);
    ctx.beginPath();
    ctx.moveTo(lo[3].x, y - (lo[2].y - lo[3].y));
    ctx.lineTo(lo[2].x, y);
    ctx.lineTo(lo[1].x, y - (lo[2].y - lo[1].y));
    ctx.stroke();
  }
  ctx.fillStyle = '#b3aa98';
  ctx.fillRect(hi[0].x - 6, hi[0].y - 9, 9, 9);
  ctx.fillRect(hi[1].x - 12, hi[1].y - 7, 8, 7);
}

function drawUrchins(ctx, c, seed) {
  for (let i = 0; i < 5; i += 1) {
    const ox = ((i * 29 + seed * 5) % 36) - 18;
    const oy = ((i * 17 + seed * 3) % 14) - 7;
    const r = 3.5 + (i % 2);
    ctx.strokeStyle = '#2b1730';
    ctx.lineWidth = 1;
    for (let s = 0; s < 8; s += 1) {
      const a = (s / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(c.x + ox, c.y + oy);
      ctx.lineTo(c.x + ox + Math.cos(a) * (r + 3.5), c.y + oy + Math.sin(a) * (r + 3.5) * 0.7);
      ctx.stroke();
    }
    ctx.fillStyle = '#4b2a52';
    ctx.beginPath();
    ctx.ellipse(c.x + ox, c.y + oy, r, r * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawProp(ctx, grid, cam, tile, tide, time) {
  const z = Math.max(tile.h, tide - 0.4);
  const c = project(grid, cam, tile.x, tile.y, z);
  const seed = tile.x * 7 + tile.y * 3;
  if (tile.type === 'reeds') drawReeds(ctx, c, time, seed);
  else if (tile.type === 'rock') drawBoulder(ctx, project(grid, cam, tile.x, tile.y, tile.h));
  else if (tile.type === 'wall') drawWall(ctx, grid, cam, tile);
  else if (tile.type === 'urchins' && tile.h >= tide) drawUrchins(ctx, c, seed);
  else if (tile.type === 'urchins') {
    ctx.fillStyle = shade('#4b2a52', 0.2);
    ctx.globalAlpha = 0.5;
    drawUrchins(ctx, c, seed);
    ctx.globalAlpha = 1;
  }
  return ISO;
}
