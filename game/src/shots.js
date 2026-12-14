// Screenshot scenes behind ?shot=<name>. Each starts a real battle from a fixed seed, plays it
// forward with the game's own AI standing in for the player (plus a few scripted orders), then
// points the cursor where a player would, so the frame is the game's own render of a real turn.

import { ABILITIES, targetsFor } from './core/abilities.js';
import { planTurn } from './core/ai.js';
import { MAPS } from './data/maps.js';

/** Play turns (both sides by the AI planner) until `stop` says so at the start of a Warden turn. */
async function playUntil(screen, stop, maxTurns = 200) {
  const b = screen.battle;
  for (let i = 0; i < maxTurns && !b.outcome; i += 1) {
    if (b.active.faction === 'host') {
      screen.effects.clear();
      await screen.runHostTurn();
      continue;
    }
    if (stop(b)) return true;
    // Keep only the floating feedback of the latest turn, as a player would see it.
    screen.effects.clear();
    const plan = planTurn(b, b.active);
    if (plan.move) await screen.play(b.moveActive(plan.move.x, plan.move.y));
    if (plan.ability && !b.outcome) await screen.play(b.useAbility(plan.ability, b.unitById(plan.targetId)));
    if (!b.outcome) await screen.play(b.endTurn());
  }
  return false;
}

async function begin(app, mapId, seed) {
  const screen = app.startBattle(mapId, seed);
  screen.animator.instant = true;
  await screen.animator.queue;
  return screen;
}

function hoverAt(screen, unitOrTile) {
  screen.hover = screen.battle.grid.get(unitOrTile.x, unitOrTile.y);
}

/** The foe a Warden would most like to hit with this ability: the most modifiers, then the best odds. */
function bestTarget(screen, abilityId, filter = () => true) {
  const b = screen.battle;
  const a = b.active;
  const scored = targetsFor(b, a, abilityId)
    .filter(filter)
    .map((t) => ({ t, p: ABILITIES[abilityId].preview(b, a, t) }))
    .sort((x, y) => (y.p.plan?.deep ? 1 : 0) - (x.p.plan?.deep ? 1 : 0) || (y.p.forecast?.mods.length ?? 0) - (x.p.forecast?.mods.length ?? 0) || (y.p.forecast?.hit ?? 0) - (x.p.forecast?.hit ?? 0));
  return scored.length ? scored[0].t : null;
}

const SCENES = {
  /** Mid-battle on the strand at high water: a Warden's move range, its targets, and the forecast on one. */
  async cover(app) {
    const screen = await begin(app, 'strand', 1);
    await playUntil(screen, (b) => b.round >= 2 && !b.active.moved && b.active.cls.ranged && targetsFor(b, b.active, 'strike').some((t) => ABILITIES.strike.preview(b, b.active, t).forecast.mods.length >= 2));
    const target = bestTarget(screen, 'strike');
    if (target) hoverAt(screen, target);
    app.time = 2.2;
  },

  /** The causeway: a Warden lines up a shove or tether that will dunk a foe in deep water. */
  async combo(app) {
    const screen = await begin(app, 'causeway', 1);
    const deepCombo = (b) => ['shove', 'tether'].find((id) => b.active.cls.abilities.includes(id) && targetsFor(b, b.active, id).some((t) => t.faction === 'host' && ABILITIES[id].preview(b, b.active, t).plan?.deep));
    await playUntil(screen, (b) => Boolean(deepCombo(b)));
    const id = deepCombo(screen.battle);
    if (id) {
      screen.mode = id;
      const target = bestTarget(screen, id, (t) => t.faction === 'host');
      if (target) hoverAt(screen, target);
    }
    app.time = 3.1;
  },

  /** Lantern Reef at high water, the Host's danger zone shown while the Lamplighter picks a flare target. */
  async tide(app) {
    const screen = await begin(app, 'reef', 1);
    await playUntil(screen, (b) => b.tide === 2 && b.active.classId === 'lamplighter' && targetsFor(b, b.active, 'flare').length > 0);
    screen.showDanger = true;
    screen.mode = 'flare';
    const target = bestTarget(screen, 'flare');
    if (target) hoverAt(screen, target);
    app.time = 4.4;
  },

  /** The end of a battle: the victory report over the field. */
  async victory(app) {
    const screen = await begin(app, 'causeway', 1);
    await playUntil(screen, () => false, 400);
    app.time = 5.0;
  },
};

export async function stageShot(app, name) {
  const scene = SCENES[name] ?? SCENES.cover;
  await scene(app);
  if (name === 'victory') app.battleScreen.effects.clear();
  app.battleScreen.banner = null;
  return MAPS;
}
