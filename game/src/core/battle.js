// The battle: the grid, both forces, the round and tide, whose turn it is, and the rules that
// change them. Every change is synchronous and returns a list of events the animator plays back.

import { ABILITIES, targetsFor } from './abilities.js';
import { Grid, tileKey } from './grid.js';
import { nearestDryTile } from './forcedMovement.js';
import { pathTo, reachableTiles } from './pathfinding.js';
import { createRng } from './rng.js';
import { isDeep, isShallow, tideForRound, tideName } from './tide.js';
import { TERRAIN } from './terrain.js';
import { roundOrder } from './turnOrder.js';
import { createUnit, facingToward } from './units.js';

export class Battle {
  constructor(mapDef, seed = 1) {
    this.map = mapDef;
    this.grid = Grid.fromLayout(mapDef.heights, mapDef.terrain);
    this.rng = createRng(seed);
    this.tidePhase = mapDef.tidePhase ?? 0;
    this.round = 0;
    this.tide = tideForRound(1, this.tidePhase);
    this.units = [];
    this.queue = [];
    this.active = null;
    this.outcome = null;
    this.lines = [];
    this.moveOrigin = null;
    this.stats = { rounds: 0, wardenDamage: 0, hostDamage: 0, misses: 0, hits: 0, dunks: 0 };
    let id = 1;
    for (const s of mapDef.wardens) this.units.push(createUnit(id++, s.cls, s.x, s.y, s));
    for (const s of mapDef.host) this.units.push(createUnit(id++, s.cls, s.x, s.y, s));
  }

  // ---- reads ----

  unitAt(x, y) {
    for (const u of this.units) if (u.alive && u.x === x && u.y === y) return u;
    return null;
  }

  living(faction) {
    return this.units.filter((u) => u.alive && (!faction || u.faction === faction));
  }

  unitById(id) {
    return this.units.find((u) => u.id === id) ?? null;
  }

  reachable(unit) {
    if (unit.moved) return new Map([[tileKey(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, prev: null }]]);
    return reachableTiles(this, unit);
  }

  log(text, tone = 'info') {
    this.lines.push({ text, tone, round: this.round });
    if (this.lines.length > 60) this.lines.shift();
  }

  objectiveText() {
    const left = this.living('host').length;
    if (this.map.objective === 'commander') {
      const boss = this.units.find((u) => u.cls.commander);
      return `Fell ${boss ? boss.name : 'the commander'} or rout the Host (${left} left)`;
    }
    return `Rout the Brackish Host (${left} left)`;
  }

  // ---- flow ----

  start() {
    const events = [];
    this.log(`${this.map.name}: ${this.map.objectiveLine}`, 'round');
    this.startRound(events);
    this.nextTurn(events);
    return events;
  }

  startRound(events) {
    this.round += 1;
    this.stats.rounds = this.round;
    const before = this.tide;
    this.tide = tideForRound(this.round, this.tidePhase);
    events.push({ type: 'round', round: this.round, tide: this.tide });
    this.log(`Round ${this.round}: the tide stands ${tideName(this.tide)}.`, 'round');
    if (this.tide !== before) {
      events.push({ type: 'tide', from: before, to: this.tide });
      if (this.tide > before) this.sweepFloodedUnits(events);
    }
    this.queue = roundOrder(this.units);
  }

  /** Non-swimmers caught on ground the tide just drowned are swept to the nearest dry tile. */
  sweepFloodedUnits(events) {
    for (const u of this.living()) {
      if (u.cls.swimmer) continue;
      const tile = this.grid.get(u.x, u.y);
      if (!isDeep(tile, this.tide)) continue;
      const land = nearestDryTile(this, u.x, u.y, u);
      const from = { x: u.x, y: u.y };
      u.x = land.x;
      u.y = land.y;
      u.statuses.soaked = Math.max(u.statuses.soaked, 1);
      events.push({ type: 'swept', unitId: u.id, from, to: { x: land.x, y: land.y } });
      this.log(`The tide sweeps ${u.name} away!`, 'bad');
      this.applyDamage(u, 3, 'Swept by the tide', events, null);
    }
  }

  nextTurn(events) {
    while (!this.outcome) {
      if (this.queue.length === 0) {
        this.startRound(events);
        this.checkOutcome(events);
        continue;
      }
      const u = this.queue.shift();
      if (!u || !u.alive) continue;
      this.active = u;
      u.moved = false;
      u.acted = false;
      u.startX = u.x;
      u.startY = u.y;
      u.statuses.braced = 0;
      this.moveOrigin = null;
      events.push({ type: 'turn', unitId: u.id });
      return;
    }
  }

  // ---- player and AI commands ----

  moveActive(x, y) {
    const unit = this.active;
    const events = [];
    if (!unit || unit.moved || this.outcome) return events;
    const reach = this.reachable(unit);
    if (!reach.has(tileKey(x, y)) || (x === unit.x && y === unit.y)) return events;
    const path = pathTo(reach, x, y);
    this.moveOrigin = { x: unit.x, y: unit.y, facing: unit.facing };
    const last = path.length > 1 ? path[path.length - 2] : { x: unit.x, y: unit.y };
    unit.facing = facingToward(last, { x, y });
    unit.x = x;
    unit.y = y;
    unit.moved = true;
    events.push({ type: 'move', unitId: unit.id, from: this.moveOrigin, path });
    const tile = this.grid.get(x, y);
    if (isShallow(tile, this.tide) && !unit.cls.swimmer) this.log(`${unit.name} wades into the shallows.`, 'info');
    return events;
  }

  canUndoMove() {
    const u = this.active;
    return Boolean(u && u.moved && !u.acted && this.moveOrigin && u.faction === 'wardens');
  }

  undoMove() {
    const u = this.active;
    if (!this.canUndoMove()) return [];
    const events = [{ type: 'teleport', unitId: u.id, to: { x: this.moveOrigin.x, y: this.moveOrigin.y } }];
    u.x = this.moveOrigin.x;
    u.y = this.moveOrigin.y;
    u.facing = this.moveOrigin.facing;
    u.moved = false;
    this.moveOrigin = null;
    return events;
  }

  useAbility(abilityId, target) {
    const user = this.active;
    const events = [];
    if (!user || user.acted || this.outcome) return events;
    if (!targetsFor(this, user, abilityId).includes(target)) return events;
    if (target !== user) this.face(user, target);
    ABILITIES[abilityId].execute(this, user, target, events);
    user.acted = true;
    this.checkOutcome(events);
    return events;
  }

  endTurn() {
    const u = this.active;
    const events = [];
    if (!u || this.outcome) return events;
    const tile = this.grid.get(u.x, u.y);
    const hazard = TERRAIN[tile.type].hazard;
    if (hazard && u.alive) {
      this.log(`${u.name} is cut on the urchins.`, 'bad');
      this.applyDamage(u, hazard, 'Urchin spines', events, null);
    }
    for (const key of ['marked', 'slowed', 'soaked']) if (u.statuses[key] > 0) u.statuses[key] -= 1;
    events.push({ type: 'endTurn', unitId: u.id });
    this.active = null;
    this.checkOutcome(events);
    this.nextTurn(events);
    return events;
  }

  // ---- rule helpers the abilities call ----

  face(user, target) {
    if (user.x !== target.x || user.y !== target.y) user.facing = facingToward(user, target);
  }

  resolveHit(user, target, forecast, result, abilityId, events) {
    const ranged = Boolean(user.cls.ranged) && Math.abs(user.x - target.x) + Math.abs(user.y - target.y) > 1;
    if (ranged) events.push({ type: 'projectile', fromId: user.id, toId: target.id, style: abilityId === 'tether' ? 'harpoon' : user.classId });
    else events.push({ type: 'lunge', unitId: user.id, toward: { x: target.x, y: target.y } });
    const label = ABILITIES[abilityId].label(user);
    if (!result.hit) {
      this.stats.misses += 1;
      events.push({ type: 'miss', unitId: target.id, chance: forecast.hit, reason: result.reason });
      this.log(`${user.name}'s ${label} misses ${target.name} (${forecast.hit}% to hit; ${result.reason}).`, 'miss');
      return;
    }
    this.stats.hits += 1;
    this.log(`${user.name}'s ${label} ${result.crit ? 'CRITS' : 'hits'} ${target.name} for ${result.damage}.`, user.faction === 'wardens' ? 'good' : 'bad');
    this.applyDamage(target, result.damage, label, events, user, result.crit);
  }

  applyDamage(unit, amount, cause, events, source, crit = false) {
    if (!unit.alive || amount <= 0) return;
    const dealt = Math.min(unit.hp, amount);
    unit.hp -= dealt;
    if (source) {
      source.damageDealt += dealt;
      if (source.faction === 'wardens') this.stats.wardenDamage += dealt;
      else this.stats.hostDamage += dealt;
    }
    events.push({ type: 'damage', unitId: unit.id, amount: dealt, cause, crit });
    if (unit.hp <= 0) {
      unit.alive = false;
      if (source) source.kills += 1;
      events.push({ type: 'defeat', unitId: unit.id });
      this.log(`${unit.name} ${unit.faction === 'wardens' ? 'falls' : 'is routed'}.`, unit.faction === 'wardens' ? 'bad' : 'good');
    }
  }

  applyForcedMove(plan, events, source) {
    const unit = plan.unit;
    if (plan.path.length > 0) {
      const from = { x: unit.x, y: unit.y };
      const end = plan.path[plan.path.length - 1];
      unit.x = end.x;
      unit.y = end.y;
      events.push({ type: 'push', unitId: unit.id, from, path: plan.path });
    }
    for (const e of plan.effects) {
      if (e.kind === 'slam') this.applyDamage(unit, e.damage, 'Slam', events, source);
      else if (e.kind === 'slam-other') this.applyDamage(e.unit, e.damage, 'Jolt', events, source);
      else if (e.kind === 'fall') this.applyDamage(unit, e.damage, 'Fall', events, source);
      else if (e.kind === 'dunk') {
        this.stats.dunks += 1;
        events.push({ type: 'splash', x: unit.x, y: unit.y, big: true });
        this.log(`${unit.name} is dunked in deep water!`, unit.faction === 'wardens' ? 'bad' : 'good');
        this.applyDamage(unit, e.damage, 'Dunked', events, source);
        unit.statuses.soaked = Math.max(unit.statuses.soaked, 2);
        if (unit.alive) {
          const land = nearestDryTile(this, unit.x, unit.y, unit);
          const from = { x: unit.x, y: unit.y };
          unit.x = land.x;
          unit.y = land.y;
          events.push({ type: 'swept', unitId: unit.id, from, to: { x: land.x, y: land.y } });
        }
      } else if (e.kind === 'soak') {
        unit.statuses.soaked = Math.max(unit.statuses.soaked, 1);
        events.push({ type: 'splash', x: unit.x, y: unit.y, big: false });
        events.push({ type: 'status', unitId: unit.id, status: 'Soaked', tone: 'bad' });
      }
    }
  }

  checkOutcome(events) {
    if (this.outcome) return;
    const wardens = this.living('wardens').length;
    const host = this.living('host');
    const commanderDown = this.map.objective === 'commander' && !this.units.some((u) => u.cls.commander && u.alive);
    if (wardens === 0) this.outcome = 'defeat';
    else if (host.length === 0 || commanderDown) this.outcome = 'victory';
    if (!this.outcome) return;
    if (this.outcome === 'victory' && commanderDown && host.length > 0) {
      for (const u of host) {
        u.alive = false;
        events.push({ type: 'flee', unitId: u.id });
      }
      this.log('With their Tidecaller fallen, the Host flees into the surf.', 'good');
    }
    this.active = null;
    this.queue = [];
    events.push({ type: 'outcome', outcome: this.outcome });
    this.log(this.outcome === 'victory' ? 'Victory! The lamps of the Shoals burn on.' : 'Defeat. The Shoals go dark.', this.outcome === 'victory' ? 'good' : 'bad');
  }
}
