// Tidewardens: boots the canvas, owns the screens (title, battle select, battle, result),
// the campaign progress and the frame loop. ?shot=<scene> stages a screenshot scene instead.

import { VIEW } from './config.js';
import { MAPS } from './data/maps.js';
import { Music } from './audio/music.js';
import { Sfx } from './audio/sfx.js';
import { attachInput } from './input.js';
import { BattleScreen } from './ui/battleScreen.js';
import { drawHelp, drawResult, drawSelect, drawTitle } from './ui/screens.js';
import { Buttons } from './ui/widgets.js';
import { stageShot } from './shots.js';

const SAVE_KEY = 'tidewardens.progress.v1';

function loadProgress() {
  try {
    const raw = globalThis.localStorage?.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Storage may be unavailable; progress then lasts for this visit only.
  }
  return { won: [] };
}

class App {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.view = VIEW;
    this.sfx = new Sfx();
    this.music = new Music(this.sfx);
    this.buttons = new Buttons();
    this.mouse = { x: -1, y: -1 };
    this.screen = 'title';
    this.battleScreen = null;
    this.result = null;
    this.help = false;
    this.progress = loadProgress();
    this.time = 0;
    this.status = document.getElementById('status');
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    const w = Math.floor(VIEW.width * scale);
    const h = Math.floor(VIEW.height * scale);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.canvas.style.left = `${Math.floor((window.innerWidth - w) / 2)}px`;
    this.canvas.style.top = `${Math.floor((window.innerHeight - h) / 2)}px`;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.pixelScale = (w * dpr) / VIEW.width;
  }

  saveProgress() {
    try {
      globalThis.localStorage?.setItem(SAVE_KEY, JSON.stringify(this.progress));
    } catch {
      // Ignored: see loadProgress.
    }
  }

  announce(message) {
    if (this.status) this.status.textContent = message;
  }

  startBattle(mapId, seed = Date.now() % 100000) {
    const mapDef = MAPS.find((m) => m.id === mapId) ?? MAPS[0];
    this.battleScreen = new BattleScreen(this, mapDef, seed);
    this.result = null;
    this.screen = 'battle';
    this.announce(`${mapDef.name}. ${mapDef.objectiveLine}`);
    this.battleScreen.start();
    return this.battleScreen;
  }

  showResult(screen, outcome) {
    this.result = { outcome };
    if (outcome === 'victory' && !this.progress.won.includes(screen.battle.map.id)) {
      this.progress.won.push(screen.battle.map.id);
      this.saveProgress();
    }
    this.announce(outcome === 'victory' ? 'Victory.' : 'Defeat.');
  }

  onMouseMove(x, y) {
    this.mouse = { x, y };
    if (this.screen === 'battle' && !this.result) this.battleScreen.onMouseMove(x, y);
  }

  onClick(x, y, buttonIndex) {
    this.sfx.unlock();
    this.music.start();
    if (this.help) {
      this.help = false;
      return;
    }
    const btn = this.buttons.at(x, y);
    if (this.screen !== 'battle' || this.result) {
      if (btn) {
        this.sfx.play('select');
        btn.onClick();
      }
      return;
    }
    this.battleScreen.onClick(x, y, buttonIndex);
  }

  onKey(key) {
    this.sfx.unlock();
    this.music.start();
    if (key === 'm' || key === 'M') {
      this.sfx.setMuted(!this.sfx.muted);
      return;
    }
    if (this.help) {
      this.help = false;
      return;
    }
    if (this.screen === 'title') {
      if (key === 'Enter' || key === ' ') this.startBattle(MAPS[0].id);
      else if (key === 'h' || key === 'H') this.help = true;
      return;
    }
    if (this.screen === 'select') {
      if (key === 'Escape') this.screen = 'title';
      else if (/^[1-3]$/.test(key)) this.startBattle(MAPS[Number(key) - 1].id);
      return;
    }
    if (this.screen === 'battle') {
      if (this.result) {
        if (key === 'Enter') this.afterResult();
        return;
      }
      this.battleScreen.onKey(key);
    }
  }

  afterResult() {
    const id = this.battleScreen.battle.map.id;
    const i = MAPS.findIndex((m) => m.id === id);
    if (this.result.outcome === 'victory' && i < MAPS.length - 1) this.startBattle(MAPS[i + 1].id);
    else this.startBattle(id);
  }

  frame(dt) {
    this.time += dt;
    if (this.screen === 'battle') this.battleScreen.update(dt);
    this.draw();
  }

  draw() {
    const ctx = this.ctx;
    ctx.setTransform(this.pixelScale, 0, 0, this.pixelScale, 0, 0);
    this.buttons.reset();
    if (this.screen === 'title') {
      drawTitle(ctx, this.buttons, this.mouse, this.time, {
        campaign: () => this.startBattle(MAPS[0].id),
        select: () => {
          this.screen = 'select';
        },
        help: () => {
          this.help = true;
        },
      });
    } else if (this.screen === 'select') {
      drawSelect(ctx, this.buttons, this.mouse, this.time, this.progress, {
        start: (id) => this.startBattle(id),
        back: () => {
          this.screen = 'title';
        },
      });
    } else {
      this.battleScreen.draw(ctx, this.time);
      if (this.result) {
        const id = this.battleScreen.battle.map.id;
        const i = MAPS.findIndex((m) => m.id === id);
        drawResult(ctx, this.buttons, this.mouse, this.battleScreen, this.result.outcome, {
          next: i < MAPS.length - 1 ? () => this.startBattle(MAPS[i + 1].id) : null,
          retry: () => this.startBattle(id),
          select: () => {
            this.screen = 'select';
            this.result = null;
          },
        });
      }
    }
    if (this.help) drawHelp(ctx);
  }
}

const canvas = document.getElementById('game');
const app = new App(canvas);
attachInput(canvas, app);
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  stageShot(app, shot).then(() => {
    app.draw();
    requestAnimationFrame(() => {
      app.draw();
      globalThis.__shotReady = true;
    });
  });
} else {
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    app.frame(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
