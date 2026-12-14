// Movement: which tiles a unit can reach this turn and the path it walks there.
// Climbing is limited by the unit's jump; deep water stops everyone but swimmers;
// a unit may pass through allies but never through foes, and may not stop on anyone.

import { DIRS, tileKey } from './grid.js';
import { isDeep, isShallow, waterDepth } from './tide.js';
import { TERRAIN } from './terrain.js';
import { moveRange } from './units.js';

const MAX_DROP = 3;

/** The height a unit stands at on a tile: on the ground, or wading on the seabed under the surface. */
export function standingHeight(tile, tide) {
  return Math.max(tile.h, tide - 1);
}

/** The cost to step from one tile onto a neighbour, or Infinity when the step is not allowed. */
export function stepCost(battle, unit, from, to) {
  if (battle.grid.blocksMove(to)) return Infinity;
  const tide = battle.tide;
  const swimmer = Boolean(unit.cls.swimmer);
  if (!swimmer && isDeep(to, tide)) return Infinity;
  const rise = standingHeight(to, tide) - standingHeight(from, tide);
  if (rise > unit.cls.jump) return Infinity;
  if (-rise > MAX_DROP) return Infinity;
  const occupant = battle.unitAt(to.x, to.y);
  if (occupant && occupant.faction !== unit.faction) return Infinity;
  if (swimmer && waterDepth(to, tide) > 0) return 1;
  let cost = TERRAIN[to.type].moveCost;
  if (isShallow(to, tide)) cost += 1;
  return cost;
}

/**
 * Every tile the unit can end its move on, keyed by tileKey, each with its cost and the key it
 * was reached from; the unit's own tile is included at cost 0.
 */
export function reachableTiles(battle, unit, budget = moveRange(unit)) {
  const grid = battle.grid;
  const start = grid.get(unit.x, unit.y);
  const best = new Map([[tileKey(start.x, start.y), { x: start.x, y: start.y, cost: 0, prev: null }]]);
  const open = [{ tile: start, cost: 0 }];
  while (open.length > 0) {
    open.sort((a, b) => a.cost - b.cost);
    const { tile, cost } = open.shift();
    if (cost > best.get(tileKey(tile.x, tile.y)).cost) continue;
    for (const d of DIRS) {
      const next = grid.get(tile.x + d.x, tile.y + d.y);
      if (!next) continue;
      const total = cost + stepCost(battle, unit, tile, next);
      if (total > budget) continue;
      const key = tileKey(next.x, next.y);
      const known = best.get(key);
      if (known && known.cost <= total) continue;
      best.set(key, { x: next.x, y: next.y, cost: total, prev: tileKey(tile.x, tile.y) });
      open.push({ tile: next, cost: total });
    }
  }
  // A unit may walk through allies but not stop on them.
  for (const [key, node] of best) {
    const occupant = battle.unitAt(node.x, node.y);
    if (occupant && occupant !== unit) best.delete(key);
  }
  return best;
}

/** The tiles walked from the start to (x, y), start excluded; empty when (x, y) was not reached. */
export function pathTo(reach, x, y) {
  const path = [];
  let node = reach.get(tileKey(x, y));
  while (node && node.prev !== null) {
    path.unshift({ x: node.x, y: node.y });
    node = reach.get(node.prev);
  }
  return path;
}

/** Steps on foot between two tiles ignoring units, for the AI's sense of distance. */
export function walkingDistances(battle, unit, from) {
  const grid = battle.grid;
  const dist = new Map([[tileKey(from.x, from.y), 0]]);
  const queue = [grid.get(from.x, from.y)];
  const ghost = { ...unit, faction: '__ghost__' };
  const savedUnitAt = battle.unitAt;
  battle.unitAt = () => null;
  try {
    while (queue.length > 0) {
      const tile = queue.shift();
      const base = dist.get(tileKey(tile.x, tile.y));
      for (const next of grid.neighbors(tile.x, tile.y)) {
        const key = tileKey(next.x, next.y);
        if (dist.has(key)) continue;
        if (stepCost(battle, ghost, tile, next) === Infinity) continue;
        dist.set(key, base + 1);
        queue.push(next);
      }
    }
  } finally {
    battle.unitAt = savedUnitAt;
  }
  return dist;
}
