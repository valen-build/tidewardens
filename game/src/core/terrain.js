// Terrain kinds: what each tile costs to cross, the cover it gives, what it blocks, and its colours.

export const TERRAIN = {
  sand: { name: 'Wet Sand', moveCost: 1, cover: 0, top: '#dcc48c', side: '#a88a55', note: 'Floods when the tide rises.' },
  turf: { name: 'Dune Grass', moveCost: 1, cover: 0, top: '#86a85c', side: '#6b5a3c', note: 'Firm footing.' },
  stone: { name: 'Old Stone', moveCost: 1, cover: 0, top: '#a7a497', side: '#6e6b63', note: 'Firm footing.' },
  planks: { name: 'Causeway', moveCost: 1, cover: 0, top: '#b98a57', side: '#6d4c2e', note: 'An old raised road.' },
  reeds: { name: 'Salt Reeds', moveCost: 2, cover: 20, top: '#7d9b4e', side: '#5f5a3a', note: 'Cover: shots at a unit here lose 20 to hit, blows lose 10.' },
  urchins: { name: 'Urchin Bed', moveCost: 1, cover: 0, hazard: 2, top: '#8c6a8f', side: '#5c4a5e', note: 'Hazard: ending a turn here deals 2 damage.' },
  rock: { name: 'Boulder', moveCost: 1, cover: 0, blocksMove: true, blocksSight: true, top: '#8f8c82', side: '#5f5c55', note: 'Blocks movement and line of sight.' },
  wall: { name: 'Ruined Wall', moveCost: 1, cover: 0, blocksMove: true, blocksSight: true, top: '#9b9384', side: '#665f53', note: 'Blocks movement and line of sight.' },
  sea: { name: 'Open Sea', moveCost: 1, cover: 0, top: '#2c5f7a', side: '#1d4258', note: 'Always deep water.' },
};

/** Map layout characters for the terrain layer; '.' means "pick from the height". */
export const TERRAIN_CHARS = { s: 'sand', g: 'turf', k: 'stone', p: 'planks', r: 'reeds', u: 'urchins', B: 'rock', W: 'wall' };

/** The terrain a '.' tile takes from its height: sea, flats and beach are sand, the rest grass or stone. */
export function defaultTerrainForHeight(h) {
  if (h <= -2) return 'sea';
  if (h <= 0) return 'sand';
  if (h <= 3) return 'turf';
  return 'stone';
}

export function terrainOf(tile) {
  return TERRAIN[tile.type];
}
