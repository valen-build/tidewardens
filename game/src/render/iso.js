// Isometric projection: grid (x, y, height) to screen and back, and the colour helpers the
// painters share. Height is measured in levels; water draws a little below the next level.

import { BOARD_CENTER, ISO } from '../config.js';
import { waterDepth } from '../core/tide.js';

export const WATER_DROP = 0.4;
export const BASE_LEVEL = -2.6;

export function createCamera() {
  return { x: 0, y: 0, shake: 0 };
}

/** Screen position of the centre of a tile's top at height level z. */
export function project(grid, cam, x, y, z) {
  const cx = (grid.width - 1) / 2;
  const cy = (grid.height - 1) / 2;
  const jitter = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake : 0;
  return {
    x: BOARD_CENTER.x + cam.x + jitter + ((x - cx) - (y - cy)) * (ISO.tileW / 2),
    y: BOARD_CENTER.y + cam.y + ((x - cx) + (y - cy)) * (ISO.tileH / 2) - z * ISO.stepH,
  };
}

/** The height the visible top of a tile is drawn at: its ground, or the water over it. */
export function visibleTop(tile, tide) {
  return waterDepth(tile, tide) > 0 ? tide - WATER_DROP : tile.h;
}

/** The tile under a screen point, testing the front-most tiles first so raised ground wins. */
export function pickTile(battle, cam, sx, sy) {
  const order = battle.grid.drawOrder();
  for (let i = order.length - 1; i >= 0; i -= 1) {
    const tile = order[i];
    const c = project(battle.grid, cam, tile.x, tile.y, visibleTop(tile, battle.tide));
    const dx = Math.abs(sx - c.x) / (ISO.tileW / 2);
    const dy = Math.abs(sy - c.y) / (ISO.tileH / 2);
    if (dx + dy <= 1) return tile;
  }
  return null;
}

/** The four corners of a tile's top diamond at height z: top, right, bottom, left. */
export function diamond(grid, cam, x, y, z, inset = 0) {
  const c = project(grid, cam, x, y, z);
  const hw = ISO.tileW / 2 - inset;
  const hh = ISO.tileH / 2 - inset / 2;
  return [
    { x: c.x, y: c.y - hh },
    { x: c.x + hw, y: c.y },
    { x: c.x, y: c.y + hh },
    { x: c.x - hw, y: c.y },
  ];
}

export function pathPoly(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
}

/** Lighten (amount > 0) or darken (amount < 0) a #rrggbb colour. */
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount))));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `rgb(${r}, ${g}, ${b})`;
}
