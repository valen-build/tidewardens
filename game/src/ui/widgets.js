// Small drawing helpers shared by every screen: panels, text, bars and clickable buttons.

import { FONT, PALETTE } from '../config.js';

export function panel(ctx, x, y, w, h, opts = {}) {
  ctx.fillStyle = opts.fill ?? PALETTE.panel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, opts.radius ?? 10);
  ctx.fill();
  ctx.strokeStyle = opts.edge ?? PALETTE.panelEdge;
  ctx.lineWidth = opts.edgeWidth ?? 1.5;
  ctx.stroke();
}

export function text(ctx, str, x, y, opts = {}) {
  ctx.font = opts.font ?? FONT.body;
  ctx.fillStyle = opts.color ?? PALETTE.text;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  if (opts.shadow) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillText(str, x + 2, y + 2);
    ctx.restore();
  }
  ctx.fillText(str, x, y);
  ctx.textBaseline = 'alphabetic';
}

/** Wrap a string to a width; returns the lines. */
export function wrap(ctx, str, width, font) {
  ctx.font = font;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export function bar(ctx, x, y, w, h, frac, color, back = 'rgba(0,0,0,0.5)') {
  ctx.fillStyle = back;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
}

export function hpColor(frac) {
  return frac > 0.5 ? '#6fd37a' : frac > 0.25 ? '#f2c14e' : '#ff5e5e';
}

/** Clickable regions registered while drawing, tested on click. */
export class Buttons {
  constructor() {
    this.list = [];
  }

  reset() {
    this.list = [];
  }

  add(btn) {
    this.list.push(btn);
    return btn;
  }

  at(x, y) {
    for (let i = this.list.length - 1; i >= 0; i -= 1) {
      const b = this.list[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
    }
    return null;
  }
}

export function button(ctx, buttons, btn, mouse) {
  const hot = !btn.disabled && mouse && mouse.x >= btn.x && mouse.x <= btn.x + btn.w && mouse.y >= btn.y && mouse.y <= btn.y + btn.h;
  ctx.fillStyle = btn.disabled ? 'rgba(30, 40, 45, 0.85)' : btn.selected ? '#2c6f73' : hot ? '#24525a' : 'rgba(16, 36, 44, 0.95)';
  ctx.beginPath();
  ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 8);
  ctx.fill();
  ctx.strokeStyle = btn.selected ? PALETTE.gold : hot ? '#8fd6d6' : PALETTE.panelEdge;
  ctx.lineWidth = btn.selected ? 2.5 : 1.5;
  ctx.stroke();
  const textColor = btn.disabled ? '#62757a' : PALETTE.text;
  if (btn.key) {
    ctx.fillStyle = btn.disabled ? '#3a4a4f' : PALETTE.gold;
    ctx.beginPath();
    ctx.roundRect(btn.x + 8, btn.y + btn.h / 2 - 10, 24, 20, 4);
    ctx.fill();
    text(ctx, btn.key, btn.x + 20, btn.y + btn.h / 2 + 5, { font: '800 12px "Trebuchet MS", sans-serif', color: '#10161a', align: 'center' });
    text(ctx, btn.label, btn.x + 40, btn.y + btn.h / 2 + 5, { font: FONT.body, color: textColor });
  } else {
    text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 6, { font: btn.font ?? FONT.body, color: textColor, align: 'center' });
  }
  if (!btn.disabled) buttons.add(btn);
  return hot;
}
