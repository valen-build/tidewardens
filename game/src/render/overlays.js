// Range overlays that never hide the board: a faint wash on each tile in range and a crisp line
// only around the region's outside edge. Plus the hover cursor, target rings, the planned path
// and the arrow that previews where a shove or a tether will send a unit.

import { tileKey } from '../core/grid.js';
import { diamond, pathPoly, project, visibleTop } from './iso.js';

const EDGES = [
  [{ x: 1, y: 0 }, 1, 2],
  [{ x: 0, y: 1 }, 2, 3],
  [{ x: -1, y: 0 }, 3, 0],
  [{ x: 0, y: -1 }, 0, 1],
];

function withAlpha(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

export function drawTileMarks(ctx, scene, tile, marks) {
  const { battle, cam, time } = scene;
  const grid = battle.grid;
  const z = visibleTop(tile, battle.tide);
  const key = tileKey(tile.x, tile.y);
  for (const region of marks.regions ?? []) {
    if (!region.keys.has(key)) continue;
    const d = diamond(grid, cam, tile.x, tile.y, z, 1);
    ctx.fillStyle = withAlpha(region.color, region.alpha ?? 0.2);
    pathPoly(ctx, d);
    ctx.fill();
    ctx.strokeStyle = withAlpha(region.color, 0.95);
    ctx.lineWidth = region.width ?? 2.5;
    if (region.dashed) ctx.setLineDash([6, 4]);
    for (const [dir, a, b] of EDGES) {
      if (region.keys.has(tileKey(tile.x + dir.x, tile.y + dir.y))) continue;
      ctx.beginPath();
      ctx.moveTo(d[a].x, d[a].y);
      ctx.lineTo(d[b].x, d[b].y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  for (const t of marks.targets ?? []) {
    if (t.x !== tile.x || t.y !== tile.y) continue;
    const pulse = 0.55 + 0.45 * Math.sin(time * 5);
    const d = diamond(grid, cam, tile.x, tile.y, z, 7);
    ctx.strokeStyle = withAlpha(t.color, 0.5 + pulse * 0.5);
    ctx.lineWidth = 3;
    pathPoly(ctx, d);
    ctx.stroke();
  }
  const hover = marks.hover;
  if (hover && hover.x === tile.x && hover.y === tile.y) {
    const d = diamond(grid, cam, tile.x, tile.y, z, 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = 2.5;
    pathPoly(ctx, d);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fill();
  }
}

function centreOf(scene, p) {
  const tile = scene.battle.grid.get(p.x, p.y);
  return project(scene.battle.grid, scene.cam, p.x, p.y, visibleTop(tile, scene.battle.tide));
}

function arrowHead(ctx, from, to, size) {
  const a = Math.atan2(to.y - from.y, to.x - from.x);
  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(to.x - Math.cos(a - 0.5) * size, to.y - Math.sin(a - 0.5) * size);
  ctx.lineTo(to.x - Math.cos(a + 0.5) * size, to.y - Math.sin(a + 0.5) * size);
  ctx.closePath();
  ctx.fill();
}

/** Lines drawn over the board: the move path and forced-movement arrows. */
export function drawGuides(ctx, scene, marks) {
  if (marks.path && marks.path.length > 1) {
    const pts = marks.path.map((p) => centreOf(scene, p));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(10, 25, 35, 0.6)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.strokeStyle = '#f4fbff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#f4fbff';
    arrowHead(ctx, pts[pts.length - 2], pts[pts.length - 1], 11);
  }
  for (const push of marks.pushes ?? []) {
    if (push.path.length === 0) continue;
    const pts = [push.from, ...push.path].map((p) => centreOf(scene, p));
    ctx.strokeStyle = push.danger ? '#ff9f43' : '#ffd98a';
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 5]);
    ctx.lineDashOffset = -scene.time * 20;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y - 8) : ctx.lineTo(p.x, p.y - 8)));
    ctx.stroke();
    ctx.setLineDash([]);
    const end = pts[pts.length - 1];
    arrowHead(ctx, { x: pts[pts.length - 2].x, y: pts[pts.length - 2].y - 8 }, { x: end.x, y: end.y - 8 }, 13);
    const d = diamond(scene.battle.grid, scene.cam, push.path[push.path.length - 1].x, push.path[push.path.length - 1].y, visibleTop(scene.battle.grid.get(push.path[push.path.length - 1].x, push.path[push.path.length - 1].y), scene.battle.tide), 3);
    ctx.lineWidth = 2;
    pathPoly(ctx, d);
    ctx.stroke();
  }
}
