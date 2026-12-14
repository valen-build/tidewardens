// Plays the rule events back one after another: walks, lunges, projectiles, damage numbers,
// splashes and fades. The rules have already happened; this only eases what is drawn toward them.
// In instant mode (screenshots, tests) every event lands at once.

import { TIMING } from '../config.js';
import { standingHeight } from '../core/pathfinding.js';
import { facingToward } from '../core/units.js';

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export class Animator {
  constructor(effects, sfx, hooks = {}) {
    this.effects = effects;
    this.sfx = sfx;
    this.hooks = hooks;
    this.tweens = [];
    this.queue = Promise.resolve();
    this.pending = 0;
    this.instant = false;
    this.battle = null;
  }

  get busy() {
    return this.pending > 0;
  }

  bind(battle) {
    this.battle = battle;
    this.tweens = [];
    this.syncAll();
  }

  /** Snap every unit's drawn state to its logical state. */
  syncAll() {
    for (const u of this.battle.units) {
      u.vis.x = u.x;
      u.vis.y = u.y;
      u.vis.h = standingHeight(this.battle.grid.get(u.x, u.y), this.battle.tide);
      u.vis.z = 0;
      u.vis.hp = u.hp;
      u.vis.fade = u.alive ? 1 : 0;
      u.vis.lunge = 0;
      u.vis.flash = 0;
    }
  }

  update(dt) {
    for (const tw of this.tweens) {
      tw.age += dt;
      const t = Math.min(1, tw.age / tw.duration);
      tw.step(tw.easing ? ease(t) : t);
      if (t >= 1) tw.done();
    }
    this.tweens = this.tweens.filter((tw) => tw.age < tw.duration);
  }

  tween(duration, step, easing = true) {
    if (this.instant || duration <= 0) {
      step(1);
      return Promise.resolve();
    }
    return new Promise((done) => this.tweens.push({ age: 0, duration, step, easing, done }));
  }

  wait(seconds) {
    return this.tween(seconds, () => {}, false);
  }

  /** Queue a list of events; resolves once they have all played. */
  play(events) {
    this.pending += 1;
    this.queue = this.queue.then(async () => {
      try {
        for (const e of events) await this.playEvent(e);
      } finally {
        this.pending -= 1;
      }
    });
    return this.queue;
  }

  standing(u, x = u.x, y = u.y) {
    return standingHeight(this.battle.grid.get(x, y), this.battle.tide);
  }

  async walk(u, path, perStep, hop) {
    for (const step of path) {
      const sx = u.vis.x;
      const sy = u.vis.y;
      const sh = u.vis.h;
      const th = this.standing(u, step.x, step.y);
      this.sfx.play(hop ? 'shove' : 'step');
      await this.tween(perStep, (t) => {
        u.vis.x = sx + (step.x - sx) * t;
        u.vis.y = sy + (step.y - sy) * t;
        u.vis.h = sh + (th - sh) * t;
        u.vis.z = Math.sin(t * Math.PI) * (hop ? 0.6 : 0.25 + Math.max(0, th - sh) * 0.5);
      });
    }
    u.vis.z = 0;
  }

  async playEvent(e) {
    const b = this.battle;
    const u = e.unitId ? b.unitById(e.unitId) : null;
    const at = (unit) => ({ x: unit.x, y: unit.y, z: this.standing(unit) });
    switch (e.type) {
      case 'round':
        this.hooks.onRound?.(e);
        this.sfx.play('bell');
        await this.wait(0.7);
        break;
      case 'tide':
        this.hooks.onTide?.(e);
        for (const unit of b.units) unit.vis.h = this.standing(unit);
        this.sfx.play('wave');
        await this.wait(0.5);
        break;
      case 'turn':
        this.hooks.onTurn?.(u);
        await this.wait(0.12);
        break;
      case 'move':
        await this.walk(u, e.path, TIMING.step, false);
        break;
      case 'teleport':
        u.vis.x = e.to.x;
        u.vis.y = e.to.y;
        u.vis.h = this.standing(u);
        break;
      case 'lunge': {
        u.vis.lungeDir = facingToward(u, e.toward);
        this.sfx.play('swing');
        await this.tween(TIMING.attack, (t) => {
          u.vis.lunge = Math.sin(t * Math.PI);
        });
        break;
      }
      case 'projectile': {
        const from = b.unitById(e.fromId);
        const to = b.unitById(e.toId);
        this.sfx.play(e.style === 'harpoon' || e.style === 'harpooner' ? 'harpoon' : e.style === 'spitter' ? 'spit' : 'spark');
        if (!this.instant) await this.effects.projectile(at(from), at(to), e.style, TIMING.projectile);
        break;
      }
      case 'miss':
        this.sfx.play('miss');
        this.effects.floatText(at(u), 'MISS', '#cfe3ea', { size: 22, sub: e.reason, life: 1.6 });
        await this.tween(0.25, (t) => {
          u.vis.lunge = -Math.sin(t * Math.PI) * 0.6;
        });
        await this.wait(0.35);
        break;
      case 'damage': {
        this.sfx.play(e.crit ? 'crit' : 'hit');
        const label = e.crit ? `CRIT -${e.amount}` : `-${e.amount}`;
        const sub = ['Slam', 'Fall', 'Dunked', 'Swept by the tide', 'Urchin spines', 'Jolt', 'Shove'].includes(e.cause) ? e.cause : null;
        this.effects.floatText(at(u), label, e.crit ? '#ffcf4a' : '#ff6b5e', { size: e.crit ? 28 : 24, sub });
        this.effects.sparks(at(u), e.crit ? '#ffcf4a' : '#ffb199');
        if (e.crit && this.hooks.shake) this.hooks.shake(8);
        const from = u.vis.hp;
        await this.tween(0.3, (t) => {
          u.vis.flash = 1 - t;
          u.vis.hp = from + (u.hp - from) * t;
        });
        break;
      }
      case 'heal': {
        this.sfx.play('heal');
        this.effects.floatText(at(u), `+${e.amount}`, '#8be37a', { size: 24 });
        this.effects.motes(at(u));
        const from = u.vis.hp;
        await this.tween(0.45, (t) => {
          u.vis.hp = from + (u.hp - from) * t;
        });
        break;
      }
      case 'status':
        this.effects.floatText(at(u), e.status, e.tone === 'good' ? '#f2c14e' : '#ffb27a', { size: 17, life: 1.1 });
        await this.wait(0.25);
        break;
      case 'push':
        await this.walk(u, e.path, 0.14, true);
        break;
      case 'swept': {
        this.effects.splash(at(u), true);
        this.sfx.play('splash');
        const sx = u.vis.x;
        const sy = u.vis.y;
        const sh = u.vis.h;
        const th = this.standing(u);
        await this.tween(0.5, (t) => {
          u.vis.x = sx + (e.to.x - sx) * t;
          u.vis.y = sy + (e.to.y - sy) * t;
          u.vis.h = sh + (th - sh) * t;
          u.vis.z = Math.sin(t * Math.PI) * 0.8;
        });
        u.vis.z = 0;
        break;
      }
      case 'splash':
        this.effects.splash({ x: e.x, y: e.y, z: this.standing({ x: e.x, y: e.y }) }, e.big);
        this.sfx.play('splash');
        await this.wait(0.2);
        break;
      case 'defeat':
      case 'flee':
        this.sfx.play(e.type === 'flee' ? 'wave' : 'defeat');
        await this.tween(e.type === 'flee' ? 0.35 : 0.6, (t) => {
          u.vis.fade = 1 - t;
          u.vis.z = e.type === 'flee' ? -t * 0.8 : 0;
        });
        break;
      case 'outcome':
        await this.wait(0.6);
        this.hooks.onOutcome?.(e.outcome);
        break;
      default:
        break;
    }
  }
}
