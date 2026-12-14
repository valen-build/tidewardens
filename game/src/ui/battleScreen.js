// The battle screen: turns mouse and keys into orders for the active Warden, runs the Host's
// turns through the AI planner, decides which overlays the board shows, and draws board and HUD.

import { FONT, PALETTE, TIDE_NAMES, TIMING } from '../config.js';
import { ABILITIES, abilityReach, targetsFor } from '../core/abilities.js';
import { planTurn } from '../core/ai.js';
import { Battle } from '../core/battle.js';
import { tileKey } from '../core/grid.js';
import { pathTo, reachableTiles } from '../core/pathfinding.js';
import { floodingNextRound, tideTrend } from '../core/tide.js';
import { Animator } from '../render/animator.js';
import { drawBackdrop, drawBoard } from '../render/boardRenderer.js';
import { Effects } from '../render/effects.js';
import { createCamera, pickTile } from '../render/iso.js';
import { drawForecast, drawTileInfo } from './forecast.js';
import { drawActionBar, drawBanner, drawEnemyBar, drawLog, drawTidePanel, drawTimeline, drawUnitCard } from './hud.js';
import { drawHelp } from './screens.js';
import { Buttons, text } from './widgets.js';

export class BattleScreen {
  constructor(app, mapDef, seed = 1) {
    this.app = app;
    this.battle = new Battle(mapDef, seed);
    this.cam = createCamera();
    this.effects = new Effects();
    this.buttons = new Buttons();
    this.mode = null;
    this.hover = null;
    this.mouse = { x: -1, y: -1 };
    this.banner = null;
    this.showDanger = false;
    this.showHelp = false;
    this.aiRunning = false;
    this.aiPreview = null;
    this.autoEndTimer = 0;
    this.version = 0;
    this.cache = { version: -1 };
    this.animator = new Animator(this.effects, app.sfx, {
      onRound: (e) => {
        const trend = tideTrend(e.round, this.battle.tidePhase);
        this.banner = { title: `Round ${e.round}: ${TIDE_NAMES[e.tide]} Water`, sub: trend === 'rising' ? 'The tide is rising. Dashed tiles flood next round.' : trend === 'falling' ? 'The tide is ebbing. The flats will bare.' : 'The tide turns.', age: 0, life: 1.6 };
      },
      onTurn: () => {
        this.mode = null;
        this.version += 1;
      },
      shake: (amount) => {
        this.cam.shake = amount;
      },
      onOutcome: (outcome) => {
        this.app.sfx.play(outcome === 'victory' ? 'victory' : 'loss');
        this.app.showResult(this, outcome);
      },
    });
    this.animator.bind(this.battle);
  }

  start(instant = false) {
    this.animator.instant = instant;
    return this.play(this.battle.start());
  }

  play(events) {
    this.version += 1;
    return this.animator.play(events).then(() => {
      this.version += 1;
    });
  }

  get active() {
    return this.battle.active;
  }

  playerTurn() {
    const a = this.battle.active;
    return Boolean(a && a.faction === 'wardens' && !this.battle.outcome);
  }

  ready() {
    return this.playerTurn() && !this.animator.busy && !this.aiRunning;
  }

  // ---- derived view state, cached per battle change ----

  derived() {
    if (this.cache.version === this.version && this.cache.mode === this.mode) return this.cache;
    const b = this.battle;
    const a = b.active;
    const out = { version: this.version, mode: this.mode, reach: null, targets: [], reachTiles: [], flooding: null, danger: null };
    out.flooding = new Set(floodingNextRound(b.grid, b.round, b.tidePhase).map((t) => tileKey(t.x, t.y)));
    if (a && a.faction === 'wardens') {
      out.reach = b.reachable(a);
      const abilityId = this.mode ?? 'strike';
      if (!a.acted) {
        out.targets = targetsFor(b, a, abilityId);
        out.reachTiles = abilityReach(b, a, abilityId);
      }
    }
    const danger = new Set();
    for (const foe of b.living('host')) {
      const reach = reachableTiles(b, foe);
      const [lo, hi] = foe.cls.range;
      for (const node of reach.values()) {
        for (let dx = -hi; dx <= hi; dx += 1) {
          for (let dy = -hi; dy <= hi; dy += 1) {
            const d = Math.abs(dx) + Math.abs(dy);
            if (d < lo || d > hi) continue;
            if (b.grid.inBounds(node.x + dx, node.y + dy)) danger.add(tileKey(node.x + dx, node.y + dy));
          }
        }
      }
    }
    out.danger = danger;
    this.cache = out;
    return out;
  }

  // ---- input ----

  onMouseMove(x, y) {
    this.mouse = { x, y };
    this.hover = pickTile(this.battle, this.cam, x, y);
  }

  onClick(x, y, buttonIndex) {
    this.app.sfx.unlock();
    if (this.showHelp) {
      this.showHelp = false;
      return;
    }
    const btn = this.buttons.at(x, y);
    if (btn) {
      btn.onClick();
      return;
    }
    if (!this.ready()) return;
    if (buttonIndex === 2) {
      this.mode = null;
      return;
    }
    const tile = pickTile(this.battle, this.cam, x, y);
    if (!tile) return;
    this.commandAt(tile);
  }

  /** What a click on a tile means right now: attack or use an ability on who stands there, or walk there. */
  commandAt(tile) {
    const b = this.battle;
    const a = b.active;
    const d = this.derived();
    const unit = b.unitAt(tile.x, tile.y);
    const abilityId = this.mode ?? 'strike';
    if (unit && d.targets.includes(unit)) {
      this.mode = null;
      this.play(b.useAbility(abilityId, unit));
      return;
    }
    if (this.mode && this.mode !== 'strike') {
      if (ABILITIES[this.mode].targets === 'self' && unit === a) {
        this.mode = null;
        this.play(b.useAbility('brace', a));
        return;
      }
      this.mode = null;
      return;
    }
    if (!a.moved && d.reach.has(tileKey(tile.x, tile.y)) && (tile.x !== a.x || tile.y !== a.y)) {
      this.app.sfx.play('select');
      this.play(b.moveActive(tile.x, tile.y));
      return;
    }
    if (unit && unit !== a) this.app.sfx.play('deny');
  }

  selectAbility(id) {
    if (!this.ready() || this.battle.active.acted) return;
    const a = this.battle.active;
    if (ABILITIES[id].targets === 'self') {
      if (this.mode === id) {
        this.mode = null;
        this.play(this.battle.useAbility(id, a));
        return;
      }
    }
    this.mode = this.mode === id ? null : id;
    this.app.sfx.play('select');
  }

  endTurn() {
    if (!this.ready()) return;
    this.mode = null;
    this.play(this.battle.endTurn());
  }

  undo() {
    if (!this.ready()) return;
    this.play(this.battle.undoMove());
  }

  onKey(key) {
    if (this.showHelp && (key === 'Escape' || key === 'h' || key === 'H' || key === '?')) {
      this.showHelp = false;
      return;
    }
    if (key === 'h' || key === 'H' || key === '?') {
      this.showHelp = true;
      return;
    }
    if (key === 't' || key === 'T') {
      this.showDanger = !this.showDanger;
      return;
    }
    const pan = { ArrowLeft: [40, 0], a: [40, 0], ArrowRight: [-40, 0], d: [-40, 0], ArrowUp: [0, 40], w: [0, 40], ArrowDown: [0, -40], s: [0, -40] }[key];
    if (pan) {
      this.cam.x = Math.max(-300, Math.min(300, this.cam.x + pan[0]));
      this.cam.y = Math.max(-240, Math.min(240, this.cam.y + pan[1]));
      return;
    }
    if (key === 'c' || key === 'C') {
      this.cam.x = 0;
      this.cam.y = 0;
      return;
    }
    if (!this.ready()) return;
    const a = this.battle.active;
    if (/^[1-4]$/.test(key)) {
      const id = a.cls.abilities[Number(key) - 1];
      if (id) this.selectAbility(id);
    } else if (key === 'Escape') this.mode = null;
    else if (key === ' ' || key === 'Enter' || key === 'e' || key === 'E') this.endTurn();
    else if (key === 'z' || key === 'Z' || key === 'Backspace') this.undo();
  }

  // ---- per frame ----

  update(dt) {
    this.animator.update(dt);
    this.effects.update(dt);
    if (this.cam.shake > 0) this.cam.shake = Math.max(0, this.cam.shake - dt * 30);
    if (this.banner) {
      this.banner.age += dt;
      if (this.banner.age >= this.banner.life) this.banner = null;
    }
    const b = this.battle;
    if (b.outcome || this.animator.busy || this.aiRunning || !b.active) return;
    if (b.active.faction === 'host') {
      this.runHostTurn();
      return;
    }
    if (b.active.moved && b.active.acted) {
      this.autoEndTimer += dt;
      if (this.autoEndTimer > 0.35) {
        this.autoEndTimer = 0;
        this.endTurn();
      }
    } else this.autoEndTimer = 0;
  }

  async runHostTurn() {
    this.aiRunning = true;
    const b = this.battle;
    try {
      const unit = b.active;
      await this.animator.wait(TIMING.enemyThink);
      const plan = planTurn(b, unit);
      if (plan.move) await this.play(b.moveActive(plan.move.x, plan.move.y));
      if (plan.ability && !b.outcome) {
        const target = b.unitById(plan.targetId);
        if (target && target.alive && targetsFor(b, unit, plan.ability).includes(target)) {
          this.aiPreview = { user: unit, target, abilityId: plan.ability, preview: ABILITIES[plan.ability].preview(b, unit, target) };
          await this.animator.wait(this.animator.instant ? 0 : 0.75);
          this.aiPreview = null;
          await this.play(b.useAbility(plan.ability, target));
        }
      }
      if (!b.outcome && b.active === unit) await this.play(b.endTurn());
    } finally {
      this.aiPreview = null;
      this.aiRunning = false;
      this.version += 1;
    }
  }

  // ---- drawing ----

  overlays() {
    const b = this.battle;
    const a = b.active;
    const d = this.derived();
    const marks = { regions: [], targets: [], hover: this.hover ? { x: this.hover.x, y: this.hover.y } : null, path: null, pushes: [] };
    if (this.showDanger) marks.regions.push({ keys: d.danger, color: '#ff9f43', alpha: 0.13, width: 2, dashed: true });
    const hoverUnit = this.hover ? b.unitAt(this.hover.x, this.hover.y) : null;
    if (this.ready()) {
      const abilityId = this.mode ?? 'strike';
      const ability = ABILITIES[abilityId];
      if (!a.moved && !this.mode) marks.regions.push({ keys: new Set(d.reach.keys()), color: PALETTE.move, alpha: 0.26 });
      if (!a.acted && (this.mode || a.moved)) {
        const color = ability.targets === 'ally' || ability.targets === 'self' ? PALETTE.ally : PALETTE.attack;
        marks.regions.push({ keys: new Set(d.reachTiles.map((t) => tileKey(t.x, t.y))), color, alpha: 0.16 });
      }
      for (const t of d.targets) marks.targets.push({ x: t.x, y: t.y, color: t.faction === a.faction ? PALETTE.ally : PALETTE.attack });
      if (this.hover && !a.moved && !this.mode && d.reach.has(tileKey(this.hover.x, this.hover.y)) && !hoverUnit) {
        marks.path = [{ x: a.x, y: a.y }, ...pathTo(d.reach, this.hover.x, this.hover.y)];
      }
      if (hoverUnit && d.targets.includes(hoverUnit)) {
        const preview = ability.preview(b, a, hoverUnit);
        if (preview.plan) marks.pushes.push({ from: { x: hoverUnit.x, y: hoverUnit.y }, path: preview.plan.path, danger: preview.plan.totalDamage > 0 });
      } else if (hoverUnit && hoverUnit.faction === 'host') {
        marks.regions.push({ keys: new Set(reachableTiles(b, hoverUnit).keys()), color: '#ff9f43', alpha: 0.12, dashed: true });
      }
    }
    if (this.aiPreview) {
      marks.targets.push({ x: this.aiPreview.target.x, y: this.aiPreview.target.y, color: PALETTE.attack });
      if (this.aiPreview.preview.plan) marks.pushes.push({ from: { x: this.aiPreview.target.x, y: this.aiPreview.target.y }, path: this.aiPreview.preview.plan.path, danger: true });
    }
    return marks;
  }

  draw(ctx, time) {
    const b = this.battle;
    this.buttons.reset();
    const d = this.derived();
    const scene = { battle: b, cam: this.cam, time, overlays: this.overlays(), flooding: d.flooding, activeId: b.active ? b.active.id : null };
    drawBackdrop(ctx, time, b.tide);
    drawBoard(ctx, scene);
    this.effects.draw(ctx, scene);

    drawTimeline(ctx, b, time);
    drawTidePanel(ctx, b, time);
    const hoverUnit = this.hover ? b.unitAt(this.hover.x, this.hover.y) : null;
    const cardUnit = hoverUnit ?? b.active ?? b.living('wardens')[0];
    if (cardUnit) drawUnitCard(ctx, cardUnit, b, time, { turnState: true });
    drawLog(ctx, b);

    const a = b.active;
    if (this.aiPreview) drawForecast(ctx, b, this.aiPreview.user, this.aiPreview.target, this.aiPreview.abilityId, this.aiPreview.preview);
    else if (this.ready() && hoverUnit && d.targets.includes(hoverUnit)) {
      const abilityId = this.mode ?? 'strike';
      drawForecast(ctx, b, a, hoverUnit, abilityId, ABILITIES[abilityId].preview(b, a, hoverUnit));
    } else if (this.hover) drawTileInfo(ctx, b, this.hover);

    if (a && a.faction === 'wardens' && !b.outcome) {
      drawActionBar(ctx, this.buttons, a, b, this.mode, this.mouse, {
        select: (id) => this.selectAbility(id),
        undo: () => this.undo(),
        end: () => this.endTurn(),
      });
      const tipBtn = this.buttons.list.find((bt) => bt.tip && this.mouse.x >= bt.x && this.mouse.x <= bt.x + bt.w && this.mouse.y >= bt.y && this.mouse.y <= bt.y + bt.h);
      const hint = tipBtn ? tipBtn.tip : this.mode ? ABILITIES[this.mode].summary(a) : a.moved ? 'Pick a target in red, or press Space to end the turn.' : 'Click a blue tile to move, a ringed foe to attack. 1-3 abilities, H help.';
      text(ctx, hint, 640, 732, { font: FONT.small, color: PALETTE.dim, align: 'center' });
    } else if (a && a.faction === 'host') drawEnemyBar(ctx, a);
    text(ctx, `T danger zone${this.showDanger ? ' (on)' : ''}   H help   M sound`, 1264, 794, { font: '600 11px "Trebuchet MS", sans-serif', color: 'rgba(200,220,220,0.55)', align: 'right' });
    drawBanner(ctx, this.banner);
    if (this.showHelp) drawHelp(ctx);
  }
}
