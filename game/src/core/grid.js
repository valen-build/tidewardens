// The battle grid: a rectangle of tiles, each with a height level and a terrain kind.
// Height characters: '~' open sea (-2), '-' tidal flat (-1), '0'..'4' land.

import { TERRAIN, TERRAIN_CHARS, defaultTerrainForHeight } from './terrain.js';

export const DIRS = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];

export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function tileKey(x, y) {
  return y * 64 + x;
}

function heightFromChar(ch) {
  if (ch === '~') return -2;
  if (ch === '-') return -1;
  return Number(ch);
}

export class Grid {
  constructor(width, height, tiles) {
    this.width = width;
    this.height = height;
    this.tiles = tiles;
  }

  /** Build a grid from two equal string layouts: heights, and terrain ('.' takes the height's default). */
  static fromLayout(heights, terrain) {
    const height = heights.length;
    const width = heights[0].length;
    const tiles = [];
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const h = heightFromChar(heights[y][x]);
        const ch = terrain ? terrain[y][x] : '.';
        const type = TERRAIN_CHARS[ch] ?? defaultTerrainForHeight(h);
        tiles.push({ x, y, h, type });
      }
    }
    return new Grid(width, height, tiles);
  }

  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  get(x, y) {
    return this.inBounds(x, y) ? this.tiles[y * this.width + x] : null;
  }

  neighbors(x, y) {
    const out = [];
    for (const d of DIRS) {
      const t = this.get(x + d.x, y + d.y);
      if (t) out.push(t);
    }
    return out;
  }

  blocksMove(tile) {
    return Boolean(TERRAIN[tile.type].blocksMove);
  }

  blocksSight(tile) {
    return Boolean(TERRAIN[tile.type].blocksSight);
  }

  /** Tiles in back-to-front order for the isometric painter. */
  drawOrder() {
    return [...this.tiles].sort((a, b) => a.x + a.y - (b.x + b.y) || a.x - b.x);
  }
}
