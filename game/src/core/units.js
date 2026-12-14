// Unit state: position, facing, hit points and statuses, plus the stat reads that statuses change.

import { UNIT_CLASSES } from '../data/unitClasses.js';

/** Facing is one of the four grid directions, as an index into DIRS (0: +x, 1: +y, 2: -x, 3: -y). */
export function facingToward(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 0 : 2;
  return dy >= 0 ? 1 : 3;
}

export function createUnit(id, classId, x, y, opts = {}) {
  const cls = UNIT_CLASSES[classId];
  return {
    id,
    classId,
    cls,
    name: opts.name ?? cls.name,
    faction: cls.faction,
    x,
    y,
    facing: opts.facing ?? 0,
    hp: opts.hp ?? cls.hp,
    maxHp: cls.hp,
    alive: true,
    moved: false,
    acted: false,
    startX: x,
    startY: y,
    statuses: { marked: 0, slowed: 0, braced: 0, soaked: 0 },
    // What the renderer draws: eased toward the logical state by the animator.
    vis: { x, y, z: 0, hp: opts.hp ?? cls.hp, flash: 0, lunge: 0, lungeDir: 0, fade: 1 },
    kills: 0,
    damageDealt: 0,
  };
}

export function moveRange(unit) {
  return unit.statuses.slowed > 0 ? 1 : unit.cls.mov;
}

export function defenseOf(unit) {
  return unit.cls.def + (unit.statuses.braced > 0 ? 3 : 0);
}

export function isFoe(a, b) {
  return a.faction !== b.faction;
}

export function statusList(unit) {
  const out = [];
  if (unit.statuses.marked > 0) out.push({ id: 'marked', label: 'Marked', tone: 'bad', note: '+25 to be hit, +2 damage taken' });
  if (unit.statuses.slowed > 0) out.push({ id: 'slowed', label: 'Hamstrung', tone: 'bad', note: 'Moves only 1 tile' });
  if (unit.statuses.soaked > 0) out.push({ id: 'soaked', label: 'Soaked', tone: 'bad', note: '-10 accuracy' });
  if (unit.statuses.braced > 0) out.push({ id: 'braced', label: 'Braced', tone: 'good', note: '+3 defence, guards neighbours' });
  return out;
}
