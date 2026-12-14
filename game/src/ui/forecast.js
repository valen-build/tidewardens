// The forecast panel: before any attack or ability lands, the odds, the damage, what the target's
// HP will be, and every modifier behind them (height, flank, cover, water, marks), plus where a
// shove or tether will send the target. When nothing is targeted, it describes the hovered tile.

import { FONT, PALETTE } from '../config.js';
import { ABILITIES } from '../core/abilities.js';
import { describeWater } from '../core/tide.js';
import { TERRAIN } from '../core/terrain.js';
import { hpColor, panel, text, wrap } from './widgets.js';

const X = 964;
const W = 300;

function hpStrip(ctx, x, y, w, target, after) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x, y, w, 14);
  const now = target.hp / target.maxHp;
  const then = after / target.maxHp;
  ctx.fillStyle = hpColor(then);
  ctx.fillRect(x, y, w * then, 14);
  ctx.fillStyle = 'rgba(255, 90, 80, 0.9)';
  ctx.fillRect(x + w * then, y, w * (now - then), 14);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(x, y, w, 14);
}

export function drawForecast(ctx, battle, user, target, abilityId, preview) {
  const ability = ABILITIES[abilityId];
  const lines = preview.lines ?? [];
  const mods = preview.kind === 'attack' ? preview.forecast.mods : [];
  const effectOnly = preview.kind !== 'attack' && !(preview.damage > 0);
  const h = (effectOnly ? 110 : 150) + mods.length * 17 + lines.length * 17;
  const y = 744 - h - 12;
  panel(ctx, X, y, W, h, { edge: target.faction === user.faction ? PALETTE.ally : PALETTE.attack });
  text(ctx, `${ability.label(user)}  >  ${target.name}`, X + 14, y + 24, { font: FONT.heading });
  if (preview.kind === 'attack') {
    const f = preview.forecast;
    text(ctx, 'HIT', X + 14, y + 50, { font: '800 11px "Trebuchet MS", sans-serif', color: PALETTE.dim });
    text(ctx, `${f.hit}%`, X + 14, y + 80, { font: '900 32px "Trebuchet MS", sans-serif', color: f.hit >= 70 ? '#9be38f' : f.hit >= 45 ? PALETTE.gold : '#ff8f7f' });
    text(ctx, 'DAMAGE', X + 112, y + 50, { font: '800 11px "Trebuchet MS", sans-serif', color: PALETTE.dim });
    text(ctx, String(f.damage), X + 112, y + 80, { font: '900 32px "Trebuchet MS", sans-serif' });
    text(ctx, 'CRIT', X + 200, y + 50, { font: '800 11px "Trebuchet MS", sans-serif', color: PALETTE.dim });
    text(ctx, `${f.crit}% (${f.critDamage})`, X + 200, y + 78, { font: '800 18px "Trebuchet MS", sans-serif', color: PALETTE.gold });
    hpStrip(ctx, X + 14, y + 92, 200, target, f.targetHpAfter);
    text(ctx, `${target.hp} > ${f.targetHpAfter}`, X + 222, y + 104, { font: '800 13px "Trebuchet MS", sans-serif' });
    if (f.kills) {
      ctx.fillStyle = '#ff5e5e';
      ctx.beginPath();
      ctx.roundRect(X + 236, y + 12, 50, 20, 5);
      ctx.fill();
      text(ctx, 'KO', X + 261, y + 27, { font: '900 14px "Trebuchet MS", sans-serif', color: '#fff', align: 'center' });
    }
    text(ctx, `Aim ${f.base.acc} - dodge ${f.base.eva} = ${f.base.acc - f.base.eva}`, X + 14, y + 128, { font: FONT.small, color: PALETTE.dim });
    let my = y + 146;
    for (const m of mods) {
      const parts = [];
      if (m.acc) parts.push(`${m.acc > 0 ? '+' : ''}${m.acc} hit`);
      if (m.dmg) parts.push(`${m.dmg > 0 ? '+' : ''}${m.dmg} dmg`);
      const good = (m.acc ?? 0) + (m.dmg ?? 0) * 10 > 0;
      text(ctx, m.label, X + 14, my, { font: FONT.small });
      text(ctx, parts.join(', '), X + W - 14, my, { font: '800 13px "Trebuchet MS", sans-serif', color: good ? '#9be38f' : '#ff8f7f', align: 'right' });
      my += 17;
    }
    for (const l of lines) {
      text(ctx, l, X + 14, my, { font: FONT.small, color: PALETTE.danger });
      my += 17;
    }
  } else {
    text(ctx, 'SURE', X + 14, y + 50, { font: '800 11px "Trebuchet MS", sans-serif', color: PALETTE.dim });
    text(ctx, '100%', X + 14, y + 80, { font: '900 32px "Trebuchet MS", sans-serif', color: '#9be38f' });
    if (preview.damage > 0) {
      text(ctx, 'DAMAGE', X + 112, y + 50, { font: '800 11px "Trebuchet MS", sans-serif', color: PALETTE.dim });
      text(ctx, String(preview.damage), X + 112, y + 80, { font: '900 32px "Trebuchet MS", sans-serif' });
      hpStrip(ctx, X + 14, y + 92, 200, target, Math.max(0, target.hp - preview.damage));
      text(ctx, `${target.hp} > ${Math.max(0, target.hp - preview.damage)}`, X + 222, y + 104, { font: '800 13px "Trebuchet MS", sans-serif' });
    }
    let my = preview.damage > 0 ? y + 130 : y + 104;
    for (const l of lines) {
      text(ctx, l, X + 14, my, { font: FONT.small, color: l.includes('dmg') || l.includes('Dunked') ? PALETTE.danger : PALETTE.text });
      my += 17;
    }
  }
}

/** Terrain and water facts for the hovered tile, and who stands there. */
export function drawTileInfo(ctx, battle, tile) {
  const t = TERRAIN[tile.type];
  const water = describeWater(tile, battle.tide);
  const notes = wrap(ctx, t.note, W - 28, FONT.small);
  const waterLines = water ? wrap(ctx, water, W - 28, FONT.small) : [];
  const h = 64 + notes.length * 17 + waterLines.length * 17;
  const y = 744 - h - 12;
  panel(ctx, X, y, W, h);
  text(ctx, t.name, X + 14, y + 24, { font: FONT.heading });
  text(ctx, `Height ${tile.h}`, X + W - 14, y + 24, { font: '800 13px "Trebuchet MS", sans-serif', color: PALETTE.dim, align: 'right' });
  let ly = y + 46;
  for (const l of notes) {
    text(ctx, l, X + 14, ly, { font: FONT.small, color: PALETTE.text });
    ly += 17;
  }
  for (const l of waterLines) {
    text(ctx, l, X + 14, ly, { font: FONT.small, color: '#7fd1ff' });
    ly += 17;
  }
}
