// Every action a unit can take on its turn: who it may target, what the preview promises,
// and what it does. Previews and effects share the same planning code, so they never disagree.

import { forecastAttack, rollAttack } from './combat.js';
import { planForcedMove, stepToward } from './forcedMovement.js';
import { hasLineOfSight } from './lineOfSight.js';
import { standingHeight } from './pathfinding.js';
import { facingToward } from './units.js';

const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** The basic attack's reach, one tile longer for a Harpooner on height 2 or more. */
function strikeRange(battle, unit, from) {
  const [lo, hi] = unit.cls.range;
  const tile = battle.grid.get(from.x, from.y);
  const bonus = unit.cls.highGroundReach && standingHeight(tile, battle.tide) >= 2 ? 1 : 0;
  return [lo, hi + bonus];
}

export const ABILITIES = {
  strike: {
    id: 'strike',
    label: (u) => u.cls.attackName,
    targets: 'foe',
    range: strikeRange,
    los: (u) => Boolean(u.cls.ranged),
    summary: (u) => `Attack: ${u.cls.atk} power, range ${u.cls.range[0]}-${u.cls.range[1]}${u.cls.highGroundReach ? ' (+1 from height 2)' : ''}.`,
    preview(battle, user, target, from = user) {
      const forecast = forecastAttack(battle, user, target, { from });
      return { kind: 'attack', forecast, lines: [] };
    },
    execute(battle, user, target, events) {
      const forecast = forecastAttack(battle, user, target);
      const result = rollAttack(forecast, battle.rng);
      battle.resolveHit(user, target, forecast, result, 'strike', events);
    },
  },

  shove: {
    id: 'shove',
    label: () => 'Shove',
    targets: 'any',
    range: () => [1, 1],
    los: () => false,
    summary: () => 'Push an adjacent unit 1 tile: 1 dmg to foes, plus slams, falls and the surf. Never misses.',
    preview(battle, user, target, from = user) {
      const plan = planForcedMove(battle, target, stepToward(from, target), 1);
      const foe = target.faction !== user.faction;
      const damage = (foe ? 1 : 0) + plan.totalDamage;
      return { kind: 'effect', chance: 100, damage, plan, lines: [foe ? 'Shove: 1 dmg' : 'Shove an ally out of harm', ...plan.effects.map((e) => e.text)] };
    },
    execute(battle, user, target, events) {
      const plan = planForcedMove(battle, target, stepToward(user, target), 1);
      battle.face(user, target);
      events.push({ type: 'lunge', unitId: user.id, toward: { x: target.x, y: target.y } });
      battle.log(`${user.name} shoves ${target.name}.`, 'act');
      if (target.faction !== user.faction) battle.applyDamage(target, 1, 'Shove', events, user);
      if (target.alive) battle.applyForcedMove(plan, events, user);
    },
  },

  brace: {
    id: 'brace',
    label: () => 'Brace',
    targets: 'self',
    range: () => [0, 0],
    los: () => false,
    summary: () => 'Until your next turn: +3 defence, and allies beside you take 1 less damage.',
    preview() {
      return { kind: 'effect', chance: 100, damage: 0, lines: ['+3 defence until next turn', 'Neighbouring allies: Shield wall, -1 damage taken'] };
    },
    execute(battle, user, target, events) {
      user.statuses.braced = 1;
      events.push({ type: 'status', unitId: user.id, status: 'Braced', tone: 'good' });
      battle.log(`${user.name} braces behind the shield.`, 'act');
    },
  },

  tether: {
    id: 'tether',
    label: () => 'Tether Line',
    targets: 'foe',
    range: () => [2, 4],
    los: () => true,
    summary: () => 'Harpoon a foe 2-4 tiles away for 2 dmg and reel it 2 tiles toward you.',
    preview(battle, user, target, from = user) {
      const forecast = forecastAttack(battle, user, target, { from, accBonus: 5 });
      forecast.damage = 2;
      forecast.critDamage = 3;
      forecast.kills = target.hp <= 2;
      forecast.targetHpAfter = Math.max(0, target.hp - 2);
      const plan = planForcedMove(battle, target, stepToward(target, from), 2);
      return { kind: 'attack', forecast, plan, lines: ['On hit: reel 2 tiles toward you', ...plan.effects.map((e) => e.text)] };
    },
    execute(battle, user, target, events) {
      const { forecast } = this.preview(battle, user, target);
      const result = rollAttack(forecast, battle.rng);
      battle.resolveHit(user, target, forecast, result, 'tether', events);
      if (result.hit && target.alive) {
        const plan = planForcedMove(battle, target, stepToward(target, user), 2);
        battle.applyForcedMove(plan, events, user);
      }
    },
  },

  kindle: {
    id: 'kindle',
    label: () => 'Kindle',
    targets: 'ally',
    range: () => [0, 3],
    los: () => false,
    summary: () => 'Heal an ally within 3 tiles (or yourself) for 5 and dry them off.',
    preview(battle, user, target) {
      const amount = Math.min(5, target.maxHp - target.hp);
      return { kind: 'effect', chance: 100, damage: 0, heal: amount, lines: [`Heals ${amount} HP (${target.hp} -> ${target.hp + amount})`, 'Clears Hamstrung and Soaked'] };
    },
    execute(battle, user, target, events) {
      battle.face(user, target);
      const amount = Math.min(5, target.maxHp - target.hp);
      target.hp += amount;
      target.statuses.slowed = 0;
      target.statuses.soaked = 0;
      events.push({ type: 'heal', unitId: target.id, amount, fromId: user.id });
      battle.log(`${user.name} kindles ${target.name}: +${amount} HP.`, 'good');
    },
  },

  flare: {
    id: 'flare',
    label: () => 'Flare',
    targets: 'foe',
    range: () => [1, 4],
    los: () => true,
    summary: () => 'Mark a foe for 2 turns: everyone gets +25 to hit it and deals +2 damage. Never misses.',
    preview() {
      return { kind: 'effect', chance: 100, damage: 0, lines: ['Marked for 2 turns', 'Allies: +25 to hit, +2 damage'] };
    },
    execute(battle, user, target, events) {
      battle.face(user, target);
      target.statuses.marked = 2;
      events.push({ type: 'projectile', fromId: user.id, toId: target.id, style: 'flare' });
      events.push({ type: 'status', unitId: target.id, status: 'Marked', tone: 'bad' });
      battle.log(`${user.name} fires a flare: ${target.name} is marked.`, 'act');
    },
  },

  hamstring: {
    id: 'hamstring',
    label: () => 'Hamstring',
    targets: 'foe',
    range: () => [1, 1],
    los: () => false,
    summary: () => 'A low cut for 1 less damage that leaves the foe able to move only 1 tile next turn.',
    preview(battle, user, target, from = user) {
      const forecast = forecastAttack(battle, user, target, { from, power: -1 });
      return { kind: 'attack', forecast, lines: ['On hit: Hamstrung (moves 1 tile next turn)'] };
    },
    execute(battle, user, target, events) {
      const forecast = forecastAttack(battle, user, target, { power: -1 });
      const result = rollAttack(forecast, battle.rng);
      battle.resolveHit(user, target, forecast, result, 'hamstring', events);
      if (result.hit && target.alive) {
        target.statuses.slowed = 1;
        events.push({ type: 'status', unitId: target.id, status: 'Hamstrung', tone: 'bad' });
      }
    },
  },

  undertow: {
    id: 'undertow',
    label: () => 'Undertow',
    targets: 'foe',
    range: () => [1, 3],
    los: () => true,
    summary: () => 'A drowning pull: 1 less damage, ignores cover, drags the foe 1 tile toward the caller.',
    preview(battle, user, target, from = user) {
      const forecast = forecastAttack(battle, user, target, { from, power: -1, ignoresCover: true });
      const plan = planForcedMove(battle, target, stepToward(target, from), 1);
      return { kind: 'attack', forecast, plan, lines: ['On hit: dragged 1 tile', ...plan.effects.map((e) => e.text)] };
    },
    execute(battle, user, target, events) {
      const forecast = forecastAttack(battle, user, target, { power: -1, ignoresCover: true });
      const result = rollAttack(forecast, battle.rng);
      battle.resolveHit(user, target, forecast, result, 'undertow', events);
      if (result.hit && target.alive) {
        battle.applyForcedMove(planForcedMove(battle, target, stepToward(target, user), 1), events, user);
      }
    },
  },
};

/** Every unit this ability may target if used from `from` (the user's tile by default). */
export function targetsFor(battle, user, abilityId, from = user) {
  const ability = ABILITIES[abilityId];
  const [lo, hi] = ability.range(battle, user, from);
  const out = [];
  for (const u of battle.units) {
    if (!u.alive) continue;
    if (ability.targets === 'self' && u !== user) continue;
    if (ability.targets === 'foe' && u.faction === user.faction) continue;
    if (ability.targets === 'ally' && u.faction !== user.faction) continue;
    if (ability.targets === 'any' && u === user) continue;
    const d = u === user ? 0 : dist(from, u);
    if (d < lo || d > hi) continue;
    if (ability.los(user) && d > 1 && !hasLineOfSight(battle, from, u)) continue;
    out.push(u);
  }
  return out;
}

/** The tiles an ability reaches from `from`, line of sight included: the board's red overlay. */
export function abilityReach(battle, user, abilityId, from = user) {
  const ability = ABILITIES[abilityId];
  const [lo, hi] = ability.range(battle, user, from);
  const out = [];
  for (const tile of battle.grid.tiles) {
    const d = dist(from, tile);
    if (d < lo || d > hi) continue;
    if (ability.los(user) && d > 1 && !hasLineOfSight(battle, from, tile)) continue;
    out.push(tile);
  }
  return out;
}

export function facingAfter(user, target) {
  return facingToward(user, target);
}
