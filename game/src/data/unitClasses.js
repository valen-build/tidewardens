// Every unit class of both sides: stats, attack range, abilities and the one-line pitch the HUD shows.
// The Wardens keep the lamps of the Shoals; the Brackish Host crawls up out of the drowned reef.

export const FACTIONS = {
  wardens: { name: 'Tidewardens', short: 'Wardens' },
  host: { name: 'Brackish Host', short: 'Host' },
};

export const UNIT_CLASSES = {
  bulwark: {
    name: 'Bulwark',
    faction: 'wardens',
    hp: 17, atk: 5, def: 3, mov: 3, spd: 4, acc: 90, eva: 5,
    range: [1, 1], jump: 1,
    attackName: 'Shield Bash',
    abilities: ['strike', 'shove', 'brace'],
    pitch: 'Holds the line. Shoves foes off ledges and into the surf.',
  },
  harpooner: {
    name: 'Harpooner',
    faction: 'wardens',
    hp: 12, atk: 5, def: 1, mov: 4, spd: 6, acc: 86, eva: 10,
    range: [2, 4], jump: 1, ranged: true, highGroundReach: true,
    attackName: 'Harpoon',
    abilities: ['strike', 'tether'],
    pitch: 'Long reach, longer from high ground. Reels foes in on a line.',
  },
  lamplighter: {
    name: 'Lamplighter',
    faction: 'wardens',
    hp: 11, atk: 4, def: 1, mov: 4, spd: 5, acc: 95, eva: 10,
    range: [1, 3], jump: 1, ranged: true, ignoresCover: true,
    attackName: 'Lantern Spark',
    abilities: ['strike', 'kindle', 'flare'],
    pitch: 'Heals with lamp-fire. A flare marks prey for the whole crew.',
  },
  reefrunner: {
    name: 'Reefrunner',
    faction: 'wardens',
    hp: 12, atk: 6, def: 2, mov: 5, spd: 7, acc: 90, eva: 20,
    range: [1, 1], jump: 2, flanker: true,
    attackName: 'Twin Hooks',
    abilities: ['strike', 'hamstring'],
    pitch: 'Fast, leaps two levels, and strikes hardest from behind.',
  },
  shellback: {
    name: 'Shellback',
    faction: 'host',
    hp: 15, atk: 5, def: 3, mov: 3, spd: 3, acc: 85, eva: 0,
    range: [1, 1], jump: 1, carapace: true,
    attackName: 'Crushing Claw',
    abilities: ['strike'],
    pitch: 'Armoured from the front: hit it from the side or behind.',
  },
  spitter: {
    name: 'Brine Spitter',
    faction: 'host',
    hp: 9, atk: 4, def: 1, mov: 3, spd: 5, acc: 82, eva: 10,
    range: [2, 4], jump: 1, ranged: true,
    attackName: 'Brine Spit',
    abilities: ['strike'],
    pitch: 'Lobs caustic brine from range. Fragile up close.',
  },
  stalker: {
    name: 'Silt Stalker',
    faction: 'host',
    hp: 10, atk: 5, def: 1, mov: 4, spd: 8, acc: 90, eva: 15,
    range: [1, 1], jump: 1, swimmer: true,
    attackName: 'Lamprey Bite',
    abilities: ['strike'],
    pitch: 'Swims through deep water and is hard to hit while submerged.',
  },
  tidecaller: {
    name: 'Tidecaller',
    faction: 'host',
    hp: 20, atk: 5, def: 2, mov: 3, spd: 4, acc: 88, eva: 5,
    range: [1, 3], jump: 1, ranged: true, commander: true, swimmer: true,
    attackName: 'Coral Lash',
    abilities: ['strike', 'undertow'],
    pitch: 'Commands the Host: allies near it aim truer. Fell it to break them.',
  },
};

export function classOf(id) {
  return UNIT_CLASSES[id];
}
