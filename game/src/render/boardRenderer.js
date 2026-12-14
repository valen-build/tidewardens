// Paints the board back to front: the sea backdrop, each tile's cliff block and top, the water
// standing over it, the range overlays, terrain props, and the units, all in one depth order.

import { ISO, PALETTE, VIEW } from '../config.js';
import { waterDepth } from '../core/tide.js';
import { TERRAIN } from '../core/terrain.js';
import { tileKey } from '../core/grid.js';
import { BASE_LEVEL, WATER_DROP, diamond, pathPoly, project, shade, visibleTop } from './iso.js';
import { drawGuides, drawTileMarks } from './overlays.js';
import { drawProp } from './props.js';
import { drawUnit } from './unitSprites.js';

function hash(x, y, k = 0) {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h & 0xffff) / 0xffff;
}

export function drawBackdrop(ctx, time, tide) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#0b2230');
  g.addColorStop(0.55, '#123a4c');
  g.addColorStop(1, '#0a1d29');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.strokeStyle = `rgba(160, 220, 230, ${0.05 + tide * 0.02})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const y = 40 + i * 30 + Math.sin(time * 0.6 + i) * 4;
    const x = ((i * 173 + time * 18) % (VIEW.width + 200)) - 100;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 30, y - 6, x + 60, y);
    ctx.stroke();
  }
}

function drawBlock(ctx, grid, cam, tile) {
  const t = TERRAIN[tile.type];
  const top = diamond(grid, cam, tile.x, tile.y, tile.h);
  const base = diamond(grid, cam, tile.x, tile.y, BASE_LEVEL);
  const left = [top[3], top[2], base[2], base[3]];
  const right = [top[2], top[1], base[1], base[2]];
  ctx.fillStyle = shade(t.side, -0.18);
  pathPoly(ctx, left);
  ctx.fill();
  ctx.fillStyle = shade(t.side, 0.02);
  pathPoly(ctx, right);
  ctx.fill();
  // Strata: one dark line a level down each cliff face.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.lineWidth = 1;
  for (let z = tile.h - 1; z > BASE_LEVEL; z -= 1) {
    const d = diamond(grid, cam, tile.x, tile.y, z);
    ctx.beginPath();
    ctx.moveTo(d[3].x, d[3].y);
    ctx.lineTo(d[2].x, d[2].y);
    ctx.lineTo(d[1].x, d[1].y);
    ctx.stroke();
  }
  const checker = (tile.x + tile.y) % 2 === 0 ? 0.05 : -0.03;
  ctx.fillStyle = shade(t.top, checker);
  pathPoly(ctx, top);
  ctx.fill();
  drawTopTexture(ctx, grid, cam, tile, top);
  ctx.strokeStyle = 'rgba(20, 30, 30, 0.28)';
  ctx.lineWidth = 1;
  pathPoly(ctx, top);
  ctx.stroke();
}

function drawTopTexture(ctx, grid, cam, tile, top) {
  const c = project(grid, cam, tile.x, tile.y, tile.h);
  if (tile.type === 'planks') {
    ctx.strokeStyle = 'rgba(60, 35, 15, 0.55)';
    ctx.lineWidth = 1.2;
    for (let i = -2; i <= 2; i += 1) {
      const ox = i * (ISO.tileW / 8);
      const oy = i * (ISO.tileH / 8);
      ctx.beginPath();
      ctx.moveTo(c.x + ox - ISO.tileW / 4 + 2, c.y - oy - ISO.tileH / 4 + 1);
      ctx.lineTo(c.x + ox + ISO.tileW / 4 - 2, c.y - oy + ISO.tileH / 4 - 1);
      ctx.stroke();
    }
    return;
  }
  const dots = tile.type === 'sand' ? 5 : tile.type === 'turf' ? 4 : tile.type === 'stone' ? 2 : 0;
  for (let i = 0; i < dots; i += 1) {
    const u = hash(tile.x, tile.y, i) - 0.5;
    const v = hash(tile.y, tile.x, i + 7) - 0.5;
    const px = c.x + (u - v) * ISO.tileW * 0.55;
    const py = c.y + (u + v) * ISO.tileH * 0.55;
    if (tile.type === 'turf') {
      ctx.strokeStyle = 'rgba(40, 70, 25, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px - 2, py);
      ctx.lineTo(px, py - 4);
      ctx.lineTo(px + 2, py);
      ctx.stroke();
    } else if (tile.type === 'stone') {
      ctx.strokeStyle = 'rgba(50, 50, 45, 0.35)';
      ctx.beginPath();
      ctx.moveTo(px - 5, py);
      ctx.lineTo(px + 1, py + 2);
      ctx.lineTo(px + 6, py - 1);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(120, 95, 55, 0.35)';
      ctx.fillRect(px, py, 2, 1.5);
    }
  }
}

function drawWater(ctx, grid, cam, tile, tide, time) {
  const depth = waterDepth(tile, tide);
  if (depth <= 0) return;
  const z = tide - WATER_DROP;
  const top = diamond(grid, cam, tile.x, tile.y, z);
  const deep = depth >= 2;
  // Front faces of the water where the board ends, so the sea reads as a volume.
  const floor = diamond(grid, cam, tile.x, tile.y, Math.max(tile.h, BASE_LEVEL));
  ctx.fillStyle = deep ? 'rgba(18, 70, 105, 0.78)' : 'rgba(50, 140, 165, 0.5)';
  if (tile.y === grid.height - 1) {
    pathPoly(ctx, [top[3], top[2], floor[2], floor[3]]);
    ctx.fill();
  }
  if (tile.x === grid.width - 1) {
    pathPoly(ctx, [top[2], top[1], floor[1], floor[2]]);
    ctx.fill();
  }
  ctx.fillStyle = deep ? 'rgba(24, 86, 128, 0.86)' : 'rgba(70, 165, 190, 0.6)';
  pathPoly(ctx, top);
  ctx.fill();
  const c = project(grid, cam, tile.x, tile.y, z);
  const phase = time * 1.4 + tile.x * 0.9 + tile.y * 0.6;
  ctx.strokeStyle = `rgba(220, 245, 250, ${0.18 + 0.12 * Math.sin(phase)})`;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  const off = Math.sin(phase) * 4;
  ctx.moveTo(c.x - 12 + off, c.y - 2);
  ctx.quadraticCurveTo(c.x - 4 + off, c.y - 6, c.x + 4 + off, c.y - 2);
  ctx.stroke();
  // Foam where the water meets dry ground.
  ctx.strokeStyle = 'rgba(235, 250, 250, 0.7)';
  ctx.lineWidth = 2;
  const edges = [
    [{ x: 1, y: 0 }, 1, 2],
    [{ x: 0, y: 1 }, 2, 3],
    [{ x: -1, y: 0 }, 3, 0],
    [{ x: 0, y: -1 }, 0, 1],
  ];
  for (const [d, a, b] of edges) {
    const n = grid.get(tile.x + d.x, tile.y + d.y);
    if (n && waterDepth(n, tide) === 0) {
      ctx.beginPath();
      ctx.moveTo(top[a].x, top[a].y);
      ctx.lineTo(top[b].x, top[b].y);
      ctx.stroke();
    }
  }
}

function drawFloodWarning(ctx, grid, cam, tile, time) {
  const top = diamond(grid, cam, tile.x, tile.y, tile.h, 5);
  ctx.save();
  ctx.setLineDash([5, 4]);
  ctx.lineDashOffset = -time * 12;
  ctx.strokeStyle = 'rgba(255, 170, 80, 0.8)';
  ctx.lineWidth = 1.6;
  pathPoly(ctx, top);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw the whole board. `scene` carries the battle, camera, time, the overlays to show
 * (move, reach, allies, threat, path, hover) and the set of tiles that flood next round.
 */
export function drawBoard(ctx, scene) {
  const { battle, cam, time } = scene;
  const grid = battle.grid;
  const items = [];
  for (const tile of grid.tiles) items.push({ depth: tile.x + tile.y, sub: tile.x * 0.001, tile });
  for (const unit of battle.units) {
    if (unit.vis.fade <= 0) continue;
    items.push({ depth: unit.vis.x + unit.vis.y + 0.5, sub: unit.vis.x * 0.001, unit });
  }
  items.sort((a, b) => a.depth + a.sub - (b.depth + b.sub));
  const marks = scene.overlays ?? {};
  for (const item of items) {
    if (item.tile) {
      const tile = item.tile;
      drawBlock(ctx, grid, cam, tile);
      drawWater(ctx, grid, cam, tile, battle.tide, time);
      if (scene.flooding && scene.flooding.has(tileKey(tile.x, tile.y))) drawFloodWarning(ctx, grid, cam, tile, time);
      drawTileMarks(ctx, scene, tile, marks);
      drawProp(ctx, grid, cam, tile, battle.tide, time);
    } else {
      drawUnit(ctx, scene, item.unit);
    }
  }
  drawGuides(ctx, scene, marks);
}

export { PALETTE, visibleTop };
