// A small seeded random source (mulberry32), so a battle replays the same way from the same seed.

export function createRng(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** A whole number from 0 to n - 1. */
    int: (n) => Math.floor(next() * n),
    /** A roll from 1 to 100, compared against a percentage. */
    percent: () => 1 + Math.floor(next() * 100),
    pick: (list) => list[Math.floor(next() * list.length)],
    get state() {
      return state;
    },
  };
}
