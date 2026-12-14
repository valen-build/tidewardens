// Short-lived visual effects anchored to grid positions: floating damage and miss text,
// projectiles (harpoons, brine, sparks, flares), splashes, heal motes and screen shake.

import { project } from './iso.js';

export class Effects {
  constructor() {
    this.items = [];
  }

  clear() {
    this.items = [];
  }

  floatText(at, text, color, opts = {}) {
    // Texts that land on the same tile at nearly the same moment (a crit and the status it
    // applies, a hit and a dunk) stack upward instead of printing over each other.
    const below = this.items.filter((it) => it.kind === 'text' && it.age < 0.5 && it.at.x === at.x && it.at.y === at.y);
    const stack = below.reduce((sum, it) => sum + it.size + 6, 0);
    this.items.push({ kind: 'text', at, text, color, age: 0, life: opts.life ?? 1.2, size: opts.size ?? 20, sub: opts.sub ?? null, stack });
  }

  projectile(from, to, style, duration) {
    return new Promise((resolve) => {
      this.items.push({ kind: 'shot', from, to, style, age: 0, life: duration, done: resolve });
    });
  }

  splash(at, big) {
    for (let i = 0; i < (big ? 26 : 12); i += 1) {
      const a = Math.random() * Math.PI * 2;
      const s = 30 + Math.random() * (big ? 80 : 40);
      this.items.push({ kind: 'drop', at, vx: Math.cos(a) * s, vy: -60 - Math.random() * (big ? 120 : 60), ox: 0, oy: 0, age: 0, life: 0.7 + Math.random() * 0.3, color: '#d9f3f7' });
    }
  }

  sparks(at, color) {
    for (let i = 0; i < 14; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const s = 40 + Math.random() * 90;
      this.items.push({ kind: 'drop', at, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 50, ox: 0, oy: -24, age: 0, life: 0.45 + Math.random() * 0.25, color });
    }
  }

  motes(at) {
    for (let i = 0; i < 12; i += 1) {
      this.items.push({ kind: 'mote', at, ox: (Math.random() - 0.5) * 30, oy: -10 - Math.random() * 30, age: 0, life: 0.9 + Math.random() * 0.4 });
    }
  }

  update(dt) {
    for (const it of this.items) {
      it.age += dt;
      if (it.kind === 'drop') {
        it.vy += 320 * dt;
        it.ox += it.vx * dt;
        it.oy += it.vy * dt;
      }
      if (it.kind === 'shot' && it.age >= it.life && it.done) {
        it.done();
        it.done = null;
      }
    }
    this.items = this.items.filter((it) => it.age < it.life);
  }

  draw(ctx, scene) {
    const { battle, cam } = scene;
    const at = (p, lift = 0) => project(battle.grid, cam, p.x, p.y, (p.z ?? 0) + lift);
    for (const it of this.items) {
      const k = it.age / it.life;
      if (it.kind === 'text') {
        const p = at(it.at);
        const rise = 40 + k * 34 + it.stack;
        ctx.globalAlpha = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25;
        ctx.textAlign = 'center';
        ctx.font = `900 ${it.size}px "Trebuchet MS", sans-serif`;
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(8, 14, 18, 0.9)';
        ctx.strokeText(it.text, p.x, p.y - rise);
        ctx.fillStyle = it.color;
        ctx.fillText(it.text, p.x, p.y - rise);
        if (it.sub) {
          ctx.font = '700 13px "Trebuchet MS", sans-serif';
          ctx.lineWidth = 3;
          ctx.strokeText(it.sub, p.x, p.y - rise + 16);
          ctx.fillStyle = '#f4e9d0';
          ctx.fillText(it.sub, p.x, p.y - rise + 16);
        }
        ctx.globalAlpha = 1;
      } else if (it.kind === 'shot') {
        const a = at(it.from);
        const b = at(it.to);
        const t = Math.min(1, k);
        const arc = it.style === 'spitter' || it.style === 'flare' ? Math.sin(t * Math.PI) * 60 : Math.sin(t * Math.PI) * 14;
        const x = a.x + (b.x - a.x) * t;
        const y = a.y + (b.y - a.y) * t - 30 - arc;
        if (it.style === 'harpoon' || it.style === 'harpooner') {
          ctx.strokeStyle = 'rgba(220, 210, 180, 0.8)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y - 40);
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.strokeStyle = '#e8eef0';
          ctx.lineWidth = 3;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const n = Math.hypot(dx, dy) || 1;
          ctx.beginPath();
          ctx.moveTo(x - (dx / n) * 16, y - (dy / n) * 16);
          ctx.lineTo(x, y);
          ctx.stroke();
        } else {
          const color = it.style === 'spitter' ? '#b6f06a' : it.style === 'flare' ? '#ff9f43' : it.style === 'tidecaller' ? '#7dffd2' : '#ffd36b';
          ctx.fillStyle = color;
          ctx.shadowColor = color;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(x, y, it.style === 'spitter' ? 6 : 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      } else if (it.kind === 'drop') {
        const p = at(it.at);
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = it.color;
        ctx.fillRect(p.x + it.ox - 1.5, p.y + it.oy - 1.5, 3, 3);
        ctx.globalAlpha = 1;
      } else if (it.kind === 'mote') {
        const p = at(it.at);
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = '#ffe08a';
        ctx.beginPath();
        ctx.arc(p.x + it.ox, p.y + it.oy - k * 40, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }
}
