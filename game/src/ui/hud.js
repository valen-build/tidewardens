// The battle HUD: the initiative timeline across the top, the tide gauge and objective at the
// top right, the selected unit's card at the top left, the combat log, the action bar and the
// round banner. Every panel sits in a corner the isometric board leaves empty.

import { FONT, PALETTE, TIDE_NAMES } from '../config.js';
import { ABILITIES } from '../core/abilities.js';
import { tideForRound, tideTrend } from '../core/tide.js';
import { timeline } from '../core/turnOrder.js';
import { moveRange, statusList } from '../core/units.js';
import { drawFigure } from '../render/unitSprites.js';
import { bar, button, hpColor, panel, text, wrap } from './widgets.js';

const TIDE_COLORS = ['#7fd1c7', '#3f9fc4', '#2a5fa8'];

function portrait(ctx, unit, x, y, w, h, opts = {}) {
  const team = unit.faction === 'wardens' ? PALETTE.wardenDark : PALETTE.hostDark;
  ctx.fillStyle = team;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(255,255,255,0.12)');
  g.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  const scale = opts.scale ?? 0.62;
  const lift = unit.classId === 'stalker' ? 0.62 : 0.88;
  drawFigure(ctx, unit.classId, x + w / 2, y + h * lift + (unit.classId === 'stalker' ? 0 : 2), { scale, time: opts.time ?? 0 });
  ctx.restore();
  ctx.strokeStyle = opts.now ? PALETTE.gold : unit.faction === 'wardens' ? PALETTE.warden : PALETTE.host;
  ctx.lineWidth = opts.now ? 3 : 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.stroke();
  const frac = unit.hp / unit.maxHp;
  bar(ctx, x + 3, y + h - 6, w - 6, 3, frac, hpColor(frac));
}

export function drawTimeline(ctx, battle, time) {
  const items = timeline(battle, 13);
  const x0 = 332;
  panel(ctx, x0 - 10, 10, 628, 84, { radius: 12 });
  text(ctx, 'TURN ORDER', x0, 27, { font: '800 11px "Trebuchet MS", sans-serif', color: PALETTE.dim });
  text(ctx, `ROUND ${battle.round}`, x0 + 608, 27, { font: '800 11px "Trebuchet MS", sans-serif', color: PALETTE.gold, align: 'right' });
  let x = x0;
  for (const it of items) {
    if (it.kind === 'round') {
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 4, 34);
      ctx.lineTo(x + 4, 86);
      ctx.stroke();
      ctx.fillStyle = TIDE_COLORS[it.tide];
      ctx.beginPath();
      ctx.roundRect(x + 9, 40, 30, 40, 5);
      ctx.fill();
      text(ctx, `R${it.round}`, x + 24, 56, { font: '800 12px "Trebuchet MS", sans-serif', color: '#0e1a22', align: 'center' });
      text(ctx, TIDE_NAMES[it.tide][0], x + 24, 74, { font: '900 15px "Trebuchet MS", sans-serif', color: '#0e1a22', align: 'center' });
      x += 46;
      continue;
    }
    const w = it.now ? 52 : 40;
    const h = it.now ? 56 : 46;
    const y = it.now ? 32 : 37;
    ctx.globalAlpha = it.nextRound ? 0.6 : 1;
    portrait(ctx, it.unit, x, y, w, h, { now: it.now, scale: it.now ? 0.6 : 0.48, time });
    ctx.globalAlpha = 1;
    x += w + 5;
    if (x > x0 + 590) break;
  }
}

export function drawTidePanel(ctx, battle, time) {
  const x = 964;
  const y = 16;
  panel(ctx, x, y, 300, 158);
  const tide = battle.tide;
  const next = tideForRound(battle.round + 1, battle.tidePhase);
  const trend = tideTrend(battle.round, battle.tidePhase);
  // Gauge: three bands, the water standing at this round's level.
  const gx = x + 16;
  const gy = y + 16;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(gx, gy, 34, 92);
  const level = (tide + 1) / 3;
  const wave = Math.sin(time * 2) * 2;
  ctx.fillStyle = TIDE_COLORS[tide];
  ctx.fillRect(gx, gy + 92 - level * 92 + wave, 34, level * 92 - wave);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  for (let i = 1; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(gx, gy + 92 - (i / 3) * 92);
    ctx.lineTo(gx + 34, gy + 92 - (i / 3) * 92);
    ctx.stroke();
  }
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(gx, gy, 34, 92);
  text(ctx, 'TIDE', x + 64, y + 30, { font: '800 12px "Trebuchet MS", sans-serif', color: PALETTE.dim });
  text(ctx, `${TIDE_NAMES[tide].toUpperCase()} WATER`, x + 64, y + 56, { font: FONT.big, color: TIDE_COLORS[tide] === '#2a5fa8' ? '#7fb6ff' : TIDE_COLORS[tide] });
  const arrow = trend === 'rising' ? 'rising' : trend === 'falling' ? 'ebbing' : 'turning';
  text(ctx, `Next round: ${TIDE_NAMES[next]} (${arrow})`, x + 64, y + 78, { font: FONT.small, color: PALETTE.text });
  for (let i = 1; i <= 4; i += 1) {
    const lv = tideForRound(battle.round + i, battle.tidePhase);
    ctx.fillStyle = TIDE_COLORS[lv];
    ctx.beginPath();
    ctx.roundRect(x + 64 + (i - 1) * 50, y + 88, 44, 22, 4);
    ctx.fill();
    text(ctx, `R${battle.round + i} ${TIDE_NAMES[lv][0]}`, x + 86 + (i - 1) * 50, y + 104, { font: '800 11px "Trebuchet MS", sans-serif', color: '#0e1a22', align: 'center' });
  }
  if (trend === 'rising') text(ctx, 'Dashed tiles flood next round', x + 16, y + 132, { font: FONT.small, color: PALETTE.danger });
  else text(ctx, 'Falling water bares the flats', x + 16, y + 132, { font: FONT.small, color: PALETTE.dim });
  const objective = wrap(ctx, battle.objectiveText(), 270, FONT.small)[0];
  text(ctx, objective, x + 16, y + 150, { font: FONT.small, color: PALETTE.gold });
}

export function drawUnitCard(ctx, unit, battle, time, opts = {}) {
  const x = 16;
  const y = 16;
  const h = 206;
  panel(ctx, x, y, 300, h);
  portrait(ctx, unit, x + 12, y + 12, 64, 76, { now: battle.active === unit, scale: 0.85, time });
  text(ctx, unit.name, x + 88, y + 34, { font: FONT.heading });
  text(ctx, `${unit.cls.name} - ${unit.faction === 'wardens' ? 'Tidewardens' : 'Brackish Host'}`, x + 88, y + 54, { font: FONT.small, color: unit.faction === 'wardens' ? PALETTE.warden : PALETTE.host });
  const frac = unit.hp / unit.maxHp;
  bar(ctx, x + 88, y + 64, 128, 12, frac, hpColor(frac));
  text(ctx, `${unit.hp}/${unit.maxHp} HP`, x + 288, y + 75, { font: FONT.small, align: 'right' });
  const stats = [
    ['ATK', unit.cls.atk],
    ['DEF', unit.cls.def + (unit.statuses.braced ? 3 : 0)],
    ['MOV', moveRange(unit)],
    ['SPD', unit.cls.spd],
    ['ACC', unit.cls.acc],
    ['EVA', unit.cls.eva],
    ['RNG', `${unit.cls.range[0]}-${unit.cls.range[1]}`],
    ['JMP', unit.cls.jump],
  ];
  stats.forEach(([k, v], i) => {
    const sx = x + 88 + (i % 4) * 52;
    const sy = y + 98 + Math.floor(i / 4) * 20;
    text(ctx, k, sx, sy, { font: '800 10px "Trebuchet MS", sans-serif', color: PALETTE.dim });
    text(ctx, String(v), sx + 26, sy, { font: '800 13px "Trebuchet MS", sans-serif' });
  });
  const statuses = statusList(unit);
  let sx = x + 14;
  for (const s of statuses) {
    ctx.font = '700 12px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(s.label).width + 14;
    ctx.fillStyle = s.tone === 'good' ? 'rgba(242, 193, 78, 0.25)' : 'rgba(255, 120, 90, 0.25)';
    ctx.beginPath();
    ctx.roundRect(sx, y + 128, w, 18, 9);
    ctx.fill();
    text(ctx, s.label, sx + 7, y + 141, { font: '700 12px "Trebuchet MS", sans-serif', color: s.tone === 'good' ? PALETTE.gold : '#ffb27a' });
    sx += w + 6;
  }
  const lines = wrap(ctx, unit.cls.pitch, 272, FONT.small);
  lines.slice(0, 2).forEach((l, i) => text(ctx, l, x + 14, y + (statuses.length ? 166 : 150) + i * 17, { font: FONT.small, color: PALETTE.dim }));
  if (opts.turnState && battle.active === unit && unit.faction === 'wardens') {
    const ty = y + h - 12;
    text(ctx, unit.moved ? 'MOVED' : 'MOVE READY', x + 14, ty, { font: '800 11px "Trebuchet MS", sans-serif', color: unit.moved ? '#62757a' : PALETTE.move });
    text(ctx, unit.acted ? 'ACTED' : 'ACTION READY', x + 120, ty, { font: '800 11px "Trebuchet MS", sans-serif', color: unit.acted ? '#62757a' : PALETTE.attack });
  }
}

const TONES = { good: '#9be38f', bad: '#ff8f7f', miss: '#b8c9d0', round: PALETTE.gold, act: '#cfe3ea', info: PALETTE.dim };

export function drawLog(ctx, battle) {
  const x = 16;
  const y = 598;
  const w = 340;
  panel(ctx, x, y, w, 126);
  text(ctx, 'BATTLE LOG', x + 12, y + 18, { font: '800 11px "Trebuchet MS", sans-serif', color: PALETTE.dim });
  const out = [];
  for (let i = battle.lines.length - 1; i >= 0 && out.length < 6; i -= 1) {
    const l = battle.lines[i];
    const wrapped = wrap(ctx, l.text, w - 24, '600 12px "Trebuchet MS", sans-serif');
    for (let j = wrapped.length - 1; j >= 0 && out.length < 6; j -= 1) out.unshift({ text: wrapped[j], tone: l.tone });
  }
  out.forEach((l, i) => text(ctx, l.text, x + 12, y + 36 + i * 15.5, { font: '600 12px "Trebuchet MS", sans-serif', color: TONES[l.tone] ?? PALETTE.text }));
}

/** The action buttons for the active Warden: its attack and abilities, undo and end turn. */
export function drawActionBar(ctx, buttons, unit, battle, mode, mouse, handlers) {
  const abilities = unit.cls.abilities;
  const widths = abilities.map(() => 168);
  const total = widths.reduce((a, b) => a + b, 0) + 2 * 128 + (abilities.length + 1) * 8;
  let x = 640 - total / 2;
  const y = 742;
  abilities.forEach((id, i) => {
    const ability = ABILITIES[id];
    button(ctx, buttons, { x, y, w: widths[i], h: 44, key: String(i + 1), label: ability.label(unit), disabled: unit.acted, selected: mode === id, onClick: () => handlers.select(id), tip: ability.summary(unit) }, mouse);
    x += widths[i] + 8;
  });
  button(ctx, buttons, { x, y, w: 128, h: 44, key: 'Z', label: 'Undo', disabled: !battle.canUndoMove(), onClick: handlers.undo }, mouse);
  x += 136;
  button(ctx, buttons, { x, y, w: 128, h: 44, key: 'SPC', label: 'End', onClick: handlers.end }, mouse);
}

export function drawEnemyBar(ctx, unit) {
  panel(ctx, 470, 742, 340, 44, { edge: PALETTE.host });
  text(ctx, `Host turn: ${unit.name} the ${unit.cls.name}`, 640, 770, { font: FONT.body, color: '#ffb3bd', align: 'center' });
}

export function drawBanner(ctx, banner) {
  if (!banner) return;
  const k = banner.age / banner.life;
  const alpha = k < 0.15 ? k / 0.15 : k > 0.8 ? (1 - k) / 0.2 : 1;
  ctx.globalAlpha = Math.max(0, alpha);
  const g = ctx.createLinearGradient(0, 330, 0, 410);
  g.addColorStop(0, 'rgba(8, 20, 28, 0)');
  g.addColorStop(0.5, 'rgba(8, 20, 28, 0.85)');
  g.addColorStop(1, 'rgba(8, 20, 28, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 330, 1280, 80);
  text(ctx, banner.title, 640, 378, { font: '800 34px Georgia, serif', color: banner.color ?? PALETTE.gold, align: 'center', shadow: true });
  if (banner.sub) text(ctx, banner.sub, 640, 402, { font: FONT.body, color: PALETTE.text, align: 'center' });
  ctx.globalAlpha = 1;
}
