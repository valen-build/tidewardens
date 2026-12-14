// Initiative: each round every living unit acts once, fastest first (Wardens win ties).
// The HUD's timeline shows the rest of this round and the whole of the next.

import { tideForRound } from './tide.js';

export function roundOrder(units) {
  return units
    .filter((u) => u.alive)
    .sort((a, b) => b.cls.spd - a.cls.spd || (a.faction === 'wardens' ? -1 : 1) - (b.faction === 'wardens' ? -1 : 1) || a.id - b.id);
}

/**
 * The coming turns as the timeline shows them: the active unit, the rest of this round,
 * a divider carrying the next round's tide, then the next round's order.
 */
export function timeline(battle, limit = 14) {
  const items = [];
  if (battle.active) items.push({ kind: 'unit', unit: battle.active, now: true });
  for (const u of battle.queue) if (u.alive) items.push({ kind: 'unit', unit: u });
  const nextRound = battle.round + 1;
  items.push({ kind: 'round', round: nextRound, tide: tideForRound(nextRound, battle.tidePhase) });
  for (const u of roundOrder(battle.units)) items.push({ kind: 'unit', unit: u, nextRound: true });
  return items.slice(0, limit);
}
