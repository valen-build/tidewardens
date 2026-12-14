// Combat maths: the forecast every attack shows before it is made (hit chance, damage, crit and
// each modifier that went into them), and the roll that settles it, with the reason a miss missed.

import { standingHeight } from './pathfinding.js';
import { waterDepth } from './tide.js';
import { TERRAIN } from './terrain.js';
import { defenseOf, facingToward } from './units.js';

export function attackSide(attacker, target) {
  const dir = facingToward(target, attacker);
  if (dir === target.facing) return 'front';
  if ((dir + 2) % 4 === target.facing) return 'rear';
  return 'flank';
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/** Is a braced ally Bulwark standing next to this unit? */
function shieldWallFor(battle, target) {
  return battle.units.some(
    (u) => u.alive && u !== target && u.faction === target.faction && u.statuses.braced > 0 && Math.abs(u.x - target.x) + Math.abs(u.y - target.y) === 1,
  );
}

function chantFor(battle, attacker) {
  return battle.units.some(
    (u) => u.alive && u !== attacker && u.faction === attacker.faction && u.cls.commander && Math.abs(u.x - attacker.x) + Math.abs(u.y - attacker.y) <= 2,
  );
}

/**
 * Everything the player sees before committing: hit %, damage, crit % and the list of modifiers.
 * `opts.from` scores the attack from another tile (the AI and the move preview use it).
 */
export function forecastAttack(battle, attacker, target, opts = {}) {
  const grid = battle.grid;
  const tide = battle.tide;
  const from = opts.from ?? attacker;
  const ranged = opts.ranged ?? Boolean(attacker.cls.ranged);
  const fromTile = grid.get(from.x, from.y);
  const targetTile = grid.get(target.x, target.y);
  const mods = [];
  let acc = attacker.cls.acc - target.cls.eva + (opts.accBonus ?? 0);
  let dmg = attacker.cls.atk + (opts.power ?? 0) - defenseOf(target);

  const hA = standingHeight(fromTile, tide);
  const hT = standingHeight(targetTile, tide);
  if (hA > hT) {
    acc += 10;
    dmg += 1;
    mods.push({ label: 'High ground', acc: 10, dmg: 1 });
  } else if (hA < hT) {
    acc -= 10;
    mods.push({ label: ranged ? 'Shooting uphill' : 'Striking uphill', acc: -10 });
  }

  const side = attackSide({ ...attacker, x: from.x, y: from.y }, target);
  if (side === 'flank') {
    acc += 10;
    mods.push({ label: 'Flank', acc: 10 });
  } else if (side === 'rear') {
    acc += 20;
    if (attacker.cls.flanker) {
      dmg += 3;
      mods.push({ label: 'Backstab', acc: 20, dmg: 3 });
    } else {
      dmg += 1;
      mods.push({ label: 'Rear strike', acc: 20, dmg: 1 });
    }
  }

  const cover = TERRAIN[targetTile.type].cover;
  if (cover > 0 && !attacker.cls.ignoresCover && !opts.ignoresCover) {
    const loss = ranged ? cover : cover / 2;
    acc -= loss;
    mods.push({ label: 'Reed cover', acc: -loss });
  }

  if (waterDepth(targetTile, tide) > 0) {
    if (target.cls.swimmer) {
      acc -= 15;
      mods.push({ label: 'Target submerged', acc: -15 });
    } else {
      acc += 10;
      mods.push({ label: 'Target wading', acc: 10 });
    }
  }
  if (ranged && !attacker.cls.swimmer && waterDepth(fromTile, tide) > 0) {
    acc -= 15;
    mods.push({ label: 'Unsteady footing', acc: -15 });
  }
  if (attacker.statuses.soaked > 0) {
    acc -= 10;
    mods.push({ label: 'Soaked', acc: -10 });
  }
  if (target.statuses.marked > 0) {
    acc += 25;
    dmg += 2;
    mods.push({ label: 'Flare mark', acc: 25, dmg: 2 });
  }
  if (chantFor(battle, attacker)) {
    acc += 10;
    mods.push({ label: "Tidecaller's chant", acc: 10 });
  }
  if (target.cls.carapace && side === 'front') {
    dmg -= 2;
    mods.push({ label: 'Carapace', dmg: -2 });
  }
  if (shieldWallFor(battle, target)) {
    dmg -= 1;
    mods.push({ label: 'Shield wall', dmg: -1 });
  }
  if (target.statuses.braced > 0) mods.push({ label: 'Braced', dmg: -3 });

  const hit = clamp(Math.round(acc), 5, 99);
  const damage = Math.max(1, dmg);
  const crit = clamp(5 + (side === 'rear' ? 10 : 0) + (attacker.cls.flanker && side !== 'front' ? 10 : 0), 0, 50);
  const critDamage = Math.ceil(damage * 1.5);
  return {
    attackerId: attacker.id,
    targetId: target.id,
    hit,
    damage,
    crit,
    critDamage,
    side,
    mods,
    base: { acc: attacker.cls.acc, eva: target.cls.eva },
    kills: damage >= target.hp,
    targetHpAfter: Math.max(0, target.hp - damage),
  };
}

/** Why a miss missed: the modifiers that cost the most aim, or the dice when nothing did. */
export function missReason(forecast) {
  const costs = forecast.mods.filter((m) => (m.acc ?? 0) < 0).sort((a, b) => a.acc - b.acc);
  if (costs.length === 0) return 'no penalty, an unlucky roll';
  return costs
    .slice(0, 2)
    .map((m) => `${m.label} ${m.acc}`)
    .join(', ');
}

/** Roll the forecast: hit, crit and the damage dealt. */
export function rollAttack(forecast, rng) {
  const roll = rng.percent();
  const hit = roll <= forecast.hit;
  if (!hit) return { hit: false, crit: false, damage: 0, roll, reason: missReason(forecast) };
  const crit = rng.percent() <= forecast.crit;
  return { hit: true, crit, damage: crit ? forecast.critDamage : forecast.damage, roll, reason: null };
}
