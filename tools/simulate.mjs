// Headless balance check: both sides play every map by the AI planner, many seeds each, and the
// script prints win rates, battle length and any rule that throws. Run: node tools/simulate.mjs [games]
import { Battle } from '../game/src/core/battle.js';
import { planTurn } from '../game/src/core/ai.js';
import { MAPS } from '../game/src/data/maps.js';

const games = Number(process.argv[2] ?? 20);

function playOut(map, seed) {
  const battle = new Battle(map, seed);
  battle.start();
  let turns = 0;
  while (!battle.outcome && turns < 400) {
    const unit = battle.active;
    const plan = planTurn(battle, unit);
    if (plan.move) battle.moveActive(plan.move.x, plan.move.y);
    if (plan.ability) {
      const target = battle.unitById(plan.targetId);
      battle.useAbility(plan.ability, target);
    }
    if (!battle.outcome) battle.endTurn();
    turns += 1;
  }
  return { outcome: battle.outcome ?? 'stalemate', rounds: battle.round, turns, stats: battle.stats, alive: battle.living('wardens').length };
}

for (const map of MAPS) {
  const tally = { victory: 0, defeat: 0, stalemate: 0 };
  let rounds = 0;
  let dunks = 0;
  let survivors = 0;
  for (let seed = 1; seed <= games; seed += 1) {
    const r = playOut(map, seed);
    tally[r.outcome] += 1;
    rounds += r.rounds;
    dunks += r.stats.dunks;
    survivors += r.alive;
  }
  console.log(
    `${map.name.padEnd(22)} wardens win ${tally.victory}/${games}, lose ${tally.defeat}, stalled ${tally.stalemate}; ` +
      `avg rounds ${(rounds / games).toFixed(1)}, avg dunks ${(dunks / games).toFixed(1)}, avg survivors ${(survivors / games).toFixed(1)}`,
  );
}
