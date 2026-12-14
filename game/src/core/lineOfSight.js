// Line of sight for ranged attacks: a line between tile centres is blocked by boulders and walls,
// and by any tile that rises clearly above both the shooter and the target.

import { standingHeight } from './pathfinding.js';

/** The tiles a straight line crosses between two tiles, both ends excluded. */
export function tilesBetween(from, to) {
  const out = [];
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)) * 4;
  const seen = new Set();
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const x = Math.round(from.x + (to.x - from.x) * t);
    const y = Math.round(from.y + (to.y - from.y) * t);
    if ((x === from.x && y === from.y) || (x === to.x && y === to.y)) continue;
    const key = `${x},${y}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ x, y });
  }
  return out;
}

export function hasLineOfSight(battle, from, to) {
  const grid = battle.grid;
  const a = grid.get(from.x, from.y);
  const b = grid.get(to.x, to.y);
  const eye = Math.max(standingHeight(a, battle.tide), standingHeight(b, battle.tide)) + 1;
  for (const p of tilesBetween(from, to)) {
    const tile = grid.get(p.x, p.y);
    if (!tile) continue;
    if (grid.blocksSight(tile)) return false;
    if (tile.h > eye) return false;
  }
  return true;
}
