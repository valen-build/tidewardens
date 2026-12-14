// The tide: the sea level climbs and falls one step a round, flooding low ground.
// A tile is under water when its height is below the tide; one level under is shallows
// (slow, unsteady), two or more is deep water that only swimmers cross.

import { TIDE_CYCLE, TIDE_NAMES } from '../config.js';

export function tideForRound(round, phase = 0) {
  return TIDE_CYCLE[(round - 1 + phase) % TIDE_CYCLE.length];
}

export function tideName(level) {
  return TIDE_NAMES[level];
}

/** 'rising', 'falling' or 'turning' for the step from this round to the next. */
export function tideTrend(round, phase = 0) {
  const now = tideForRound(round, phase);
  const next = tideForRound(round + 1, phase);
  if (next > now) return 'rising';
  if (next < now) return 'falling';
  return 'turning';
}

export function waterDepth(tile, tide) {
  return Math.max(0, tide - tile.h);
}

export function isDeep(tile, tide) {
  return waterDepth(tile, tide) >= 2;
}

export function isShallow(tile, tide) {
  return waterDepth(tile, tide) === 1;
}

/** The height the surface stands at for drawing: the tide, or the tile itself when dry. */
export function surfaceHeight(tile, tide) {
  return Math.max(tile.h, tide);
}

/** How a tile reads to a player at a glance, for the tile tooltip. */
export function describeWater(tile, tide) {
  const depth = waterDepth(tile, tide);
  if (depth >= 2) return 'Deep water: only swimmers may enter';
  if (depth === 1) return 'Shallows: +1 move cost, wading units are easier to hit';
  return null;
}

/** Tiles that are dry now but will be deep next round: the board shows them as a warning. */
export function floodingNextRound(grid, round, phase = 0) {
  const now = tideForRound(round, phase);
  const next = tideForRound(round + 1, phase);
  if (next <= now) return [];
  return grid.tiles.filter((t) => !isDeep(t, now) && isDeep(t, next));
}
