// Shoves and pulls: where a moved unit ends up, what it slams into, how far it falls,
// and whether it lands in the surf. Planned first (for the preview), then applied.

import { standingHeight } from './pathfinding.js';
import { isDeep, isShallow } from './tide.js';
import { TERRAIN } from './terrain.js';

/**
 * Plan moving `unit` up to `steps` tiles along `dir`. Returns the tiles it passes, what stopped it,
 * and the damage each consequence deals, so the forecast and the effect always agree.
 */
export function planForcedMove(battle, unit, dir, steps) {
  const grid = battle.grid;
  const tide = battle.tide;
  const path = [];
  let cur = grid.get(unit.x, unit.y);
  let blockedBy = null;
  let blocker = null;
  let fall = 0;
  for (let i = 0; i < steps; i += 1) {
    const next = grid.get(cur.x + dir.x, cur.y + dir.y);
    if (!next) {
      blockedBy = 'the map edge';
      break;
    }
    if (grid.blocksMove(next)) {
      blockedBy = TERRAIN[next.type].name;
      break;
    }
    const occupant = battle.unitAt(next.x, next.y);
    if (occupant && occupant !== unit) {
      blockedBy = occupant.name;
      blocker = occupant;
      break;
    }
    const rise = standingHeight(next, tide) - standingHeight(cur, tide);
    if (rise > 1) {
      blockedBy = 'a rock ledge';
      break;
    }
    if (rise < -1) fall += -rise - 1;
    path.push({ x: next.x, y: next.y });
    cur = next;
  }
  const end = cur;
  const swimmer = Boolean(unit.cls.swimmer);
  const effects = [];
  if (blockedBy) effects.push({ kind: 'slam', damage: 2, text: `Slams into ${blockedBy}: 2 dmg` });
  if (blocker) effects.push({ kind: 'slam-other', damage: 1, unit: blocker, text: `${blocker.name} is jolted: 1 dmg` });
  if (fall > 0) effects.push({ kind: 'fall', damage: fall * 2, text: `Falls ${fall + 1} levels: ${fall * 2} dmg` });
  const deep = !swimmer && isDeep(end, tide);
  const shallow = !swimmer && isShallow(end, tide);
  if (deep) effects.push({ kind: 'dunk', damage: 3, text: 'Dunked in deep water: 3 dmg, Soaked' });
  else if (shallow && path.length > 0) effects.push({ kind: 'soak', damage: 0, text: 'Knocked into the shallows: Soaked' });
  const total = effects.filter((e) => e.kind !== 'slam-other').reduce((s, e) => s + e.damage, 0);
  return { unit, dir, path, end: { x: end.x, y: end.y }, blockedBy, blocker, effects, totalDamage: total, deep, shallow };
}

/** The nearest dry, free, walkable tile to (x, y): where the surf washes a dunked unit ashore. */
export function nearestDryTile(battle, x, y, unit) {
  const grid = battle.grid;
  const seen = new Set([`${x},${y}`]);
  const queue = [grid.get(x, y)];
  while (queue.length > 0) {
    const tile = queue.shift();
    const free = !battle.unitAt(tile.x, tile.y) || battle.unitAt(tile.x, tile.y) === unit;
    if (!isDeep(tile, battle.tide) && !grid.blocksMove(tile) && free) return tile;
    for (const n of grid.neighbors(tile.x, tile.y)) {
      const key = `${n.x},${n.y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push(n);
    }
  }
  return grid.get(x, y);
}

/** Direction one step from `from` toward `to`, along the longer axis. */
export function stepToward(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return { x: Math.sign(dx), y: 0 };
  return { x: 0, y: Math.sign(dy) };
}
