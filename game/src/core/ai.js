// The Host's tactics (and the autopilot's): for every tile a unit can reach and every action it
// could take from there, score the expected damage, kills and combos, then weigh the tile itself:
// cover, height, the danger of standing there, and whether the tide will drown it next round.

import { ABILITIES, targetsFor } from './abilities.js';
import { tileKey } from './grid.js';
import { standingHeight, walkingDistances } from './pathfinding.js';
import { floodingNextRound } from './tide.js';
import { TERRAIN } from './terrain.js';

const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** Roughly how much harm the other side could do to a unit standing on each tile next turn. */
function threatMap(battle, unit) {
  const threat = new Map();
  const foes = battle.living().filter((u) => u.faction !== unit.faction);
  for (const tile of battle.grid.tiles) {
    let sum = 0;
    for (const f of foes) {
      const reach = f.cls.mov + f.cls.range[1];
      if (dist(f, tile) <= reach) sum += f.cls.atk;
    }
    threat.set(tileKey(tile.x, tile.y), sum);
  }
  return threat;
}

function tileValue(battle, unit, tile, ctx) {
  let score = 0;
  const terrain = TERRAIN[tile.type];
  if (terrain.cover) score += 1.5;
  if (terrain.hazard) score -= 3;
  score += standingHeight(tile, battle.tide) * 0.35;
  const caution = unit.cls.commander ? 0.22 : unit.hp / unit.maxHp < 0.4 ? 0.18 : 0.08;
  score -= (ctx.threat.get(tileKey(tile.x, tile.y)) ?? 0) * caution;
  if (!unit.cls.swimmer && ctx.flooding.has(tileKey(tile.x, tile.y))) score -= 7;
  return score;
}

function actionValue(battle, unit, abilityId, target, from) {
  const ability = ABILITIES[abilityId];
  const p = ability.preview(battle, unit, target, from);
  const foe = target.faction !== unit.faction;
  if (p.kind === 'attack') {
    const f = p.forecast;
    const chance = f.hit / 100;
    let v = chance * f.damage + (f.kills ? chance * 12 : 0);
    if (p.plan) v += chance * p.plan.totalDamage * 1.2 + (p.plan.deep ? chance * 3 : 0);
    if (abilityId === 'hamstring' && !f.kills) v += chance * 1.5;
    return v;
  }
  if (abilityId === 'shove') {
    if (!foe) return 0;
    const kills = p.damage >= target.hp;
    return p.damage * 1.1 + (p.plan.deep ? 3 : 0) + (kills ? 12 : 0) - 1.5;
  }
  if (abilityId === 'flare') {
    if (target.statuses.marked > 0) return 0;
    const helpers = battle.living().filter((u) => u.faction === unit.faction && u !== unit && dist(u, target) <= u.cls.mov + u.cls.range[1]).length;
    return helpers * 2.2;
  }
  if (abilityId === 'kindle') {
    const missing = target.maxHp - target.hp;
    return missing >= 4 ? Math.min(5, missing) * 1.3 + (target.hp / target.maxHp < 0.4 ? 4 : 0) : 0;
  }
  if (abilityId === 'brace') {
    const near = battle.living().filter((u) => u.faction !== unit.faction && dist(u, from) <= u.cls.mov + 1).length;
    return near * 1.2;
  }
  return 0;
}

/**
 * The plan for this unit's turn: where to move (or null to stay) and what to do from there
 * (an ability and its target, or null to only move).
 */
export function planTurn(battle, unit) {
  const reach = battle.reachable(unit);
  const ctx = {
    threat: threatMap(battle, unit),
    flooding: new Set(floodingNextRound(battle.grid, battle.round, battle.tidePhase).map((t) => tileKey(t.x, t.y))),
  };
  const foes = battle.living().filter((u) => u.faction !== unit.faction);
  const fields = foes.map((f) => walkingDistances(battle, unit, f));
  const approach = (tile) => {
    let best = 99;
    for (const field of fields) best = Math.min(best, field.get(tileKey(tile.x, tile.y)) ?? 99);
    return best;
  };
  const preferred = unit.cls.ranged ? unit.cls.range[1] : 1;

  let best = { score: -Infinity, move: null, ability: null, targetId: null };
  for (const node of reach.values()) {
    const tile = battle.grid.get(node.x, node.y);
    const base = tileValue(battle, unit, tile, ctx);
    const d = approach(tile);
    const closing = -Math.abs(d - preferred) * 0.9;
    const move = node.x === unit.x && node.y === unit.y ? null : { x: node.x, y: node.y };
    if (base + closing > best.score) best = { score: base + closing, move, ability: null, targetId: null };
    for (const abilityId of unit.cls.abilities) {
      for (const target of targetsFor(battle, unit, abilityId, node)) {
        const value = actionValue(battle, unit, abilityId, target, node);
        if (value <= 0) continue;
        const score = base + value * 1.6;
        if (score > best.score) best = { score, move, ability: abilityId, targetId: target.id };
      }
    }
  }
  return best;
}
