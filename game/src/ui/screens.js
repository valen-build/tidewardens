// The screens around the battles: the title, the battle select with a miniature of each map,
// the help card, and the victory or defeat report that ends every map.

import { FONT, PALETTE, VIEW } from '../config.js';
import { Grid } from '../core/grid.js';
import { MAPS } from '../data/maps.js';
import { UNIT_CLASSES } from '../data/unitClasses.js';
import { drawBackdrop } from '../render/boardRenderer.js';
import { shade } from '../render/iso.js';
import { TERRAIN } from '../core/terrain.js';
import { drawFigure } from '../render/unitSprites.js';
import { button, panel, text } from './widgets.js';

export function drawTitle(ctx, buttons, mouse, time, handlers) {
  drawBackdrop(ctx, time, 1);
  const g = ctx.createRadialGradient(640, 250, 10, 640, 250, 420);
  g.addColorStop(0, 'rgba(255, 210, 120, 0.25)');
  g.addColorStop(1, 'rgba(255, 210, 120, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // The lighthouse beam sweeping behind the title.
  ctx.save();
  ctx.translate(640, 210);
  ctx.rotate(Math.sin(time * 0.4) * 0.6);
  const beam = ctx.createLinearGradient(0, 0, 600, 0);
  beam.addColorStop(0, 'rgba(255, 230, 160, 0.35)');
  beam.addColorStop(1, 'rgba(255, 230, 160, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(640, -70);
  ctx.lineTo(640, 70);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  text(ctx, 'TIDEWARDENS', 640, 196, { font: '700 86px Georgia, serif', color: '#f6e7c1', align: 'center', shadow: true });
  text(ctx, 'A tactics game of tide and lantern', 640, 236, { font: 'italic 22px Georgia, serif', color: PALETTE.warden, align: 'center' });
  const crew = ['bulwark', 'harpooner', 'lamplighter', 'reefrunner'];
  crew.forEach((c, i) => {
    const x = 470 + i * 113;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x, 404, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFigure(ctx, c, x, 402, { scale: 1.5, time, faceLeft: i >= 2 });
    text(ctx, UNIT_CLASSES[c].name, x, 432, { font: FONT.small, color: PALETTE.dim, align: 'center' });
  });
  const items = [
    { label: 'Begin Campaign', onClick: handlers.campaign },
    { label: 'Choose Battle', onClick: handlers.select },
    { label: 'How to Play', onClick: handlers.help },
  ];
  items.forEach((it, i) => button(ctx, buttons, { x: 520, y: 480 + i * 58, w: 240, h: 46, label: it.label, onClick: it.onClick, font: FONT.heading }, mouse));
  text(ctx, 'The sea rises every round. Hold the high ground, push the Host into the surf.', 640, 680, { font: FONT.body, color: PALETTE.dim, align: 'center' });
  text(ctx, 'Mouse to move and target  -  1-3 abilities  -  Space end turn  -  H help', 640, 706, { font: FONT.small, color: 'rgba(200,220,220,0.6)', align: 'center' });
}

/** A small isometric miniature of a map's heights for its card. */
function drawMiniMap(ctx, mapDef, cx, cy) {
  const grid = Grid.fromLayout(mapDef.heights, mapDef.terrain);
  const tw = 16;
  const th = 8;
  for (const tile of grid.drawOrder()) {
    const x = cx + (tile.x - tile.y) * (tw / 2);
    const z = Math.max(tile.h, 0.6);
    const y = cy + (tile.x + tile.y) * (th / 2) - z * 4;
    const color = tile.h < 1 ? (tile.h <= -2 ? '#1d5f86' : tile.h === -1 ? '#3f9fb8' : TERRAIN.sand.top) : TERRAIN[tile.type].top;
    ctx.fillStyle = shade(color.startsWith('#') ? color : '#888888', -0.25);
    ctx.fillRect(x - tw / 2, y, tw, th / 2 + z * 4);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - th / 2);
    ctx.lineTo(x + tw / 2, y);
    ctx.lineTo(x, y + th / 2);
    ctx.lineTo(x - tw / 2, y);
    ctx.closePath();
    ctx.fill();
  }
  for (const s of mapDef.wardens) {
    ctx.fillStyle = PALETTE.warden;
    ctx.beginPath();
    ctx.arc(cx + (s.x - s.y) * (tw / 2), cy + (s.x + s.y) * (th / 2) - 14, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of mapDef.host) {
    ctx.fillStyle = PALETTE.host;
    ctx.beginPath();
    ctx.arc(cx + (s.x - s.y) * (tw / 2), cy + (s.x + s.y) * (th / 2) - 14, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawSelect(ctx, buttons, mouse, time, progress, handlers) {
  drawBackdrop(ctx, time, 0);
  text(ctx, 'Choose a Battle', 640, 70, { font: '700 40px Georgia, serif', color: '#f6e7c1', align: 'center', shadow: true });
  MAPS.forEach((m, i) => {
    const x = 60 + i * 400;
    const y = 110;
    panel(ctx, x, y, 360, 560, { edge: progress.won.includes(m.id) ? PALETTE.gold : PALETTE.panelEdge });
    text(ctx, m.subtitle.toUpperCase(), x + 20, y + 32, { font: '800 12px "Trebuchet MS", sans-serif', color: PALETTE.dim });
    text(ctx, m.name, x + 20, y + 60, { font: FONT.heading });
    if (progress.won.includes(m.id)) text(ctx, 'WON', x + 340, y + 32, { font: '800 12px "Trebuchet MS", sans-serif', color: PALETTE.gold, align: 'right' });
    drawMiniMap(ctx, m, x + 180, y + 110);
    m.briefing.forEach((l, j) => text(ctx, l, x + 20, y + 330 + j * 20, { font: FONT.small, color: PALETTE.text }));
    text(ctx, m.objectiveLine, x + 20, y + 410, { font: FONT.small, color: PALETTE.gold });
    const counts = {};
    for (const h of m.host) counts[h.cls] = (counts[h.cls] ?? 0) + 1;
    text(ctx, `Host: ${Object.entries(counts).map(([c, n]) => `${n} ${UNIT_CLASSES[c].name}`).join(', ')}`, x + 20, y + 436, { font: FONT.small, color: '#ffb3bd' });
    button(ctx, buttons, { x: x + 90, y: y + 486, w: 180, h: 46, label: 'Deploy', onClick: () => handlers.start(m.id), font: FONT.heading }, mouse);
  });
  button(ctx, buttons, { x: 40, y: 724, w: 140, h: 42, label: 'Back', onClick: handlers.back }, mouse);
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(5, 12, 16, 0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 190, 70, 900, 660);
  text(ctx, 'How to Play', 640, 118, { font: '700 34px Georgia, serif', color: '#f6e7c1', align: 'center' });
  const left = [
    ['Turns', 'Every unit acts once a round, fastest first: the bar at the top shows who is next.'],
    ['Move', 'Click a blue tile. Units climb 1 level a step (the Reefrunner 2).'],
    ['Act', 'Click a ringed foe to attack, or pick an ability with 1-3 first.'],
    ['Forecast', 'Hover a target: hit chance, damage, crit and every modifier.'],
    ['Undo', 'Z takes back a move until you act. Space ends the turn.'],
    ['Danger', 'T shows every tile the Host can strike next turn.'],
  ];
  const right = [
    ['Tide', 'Low, Mid, High, Mid... one step a round. Dashed tiles flood next round.'],
    ['Water', 'Shallows slow you and make you easy to hit. Deep water sweeps you ashore for 3.'],
    ['Height', 'Striking down: +10 hit, +1 damage. Striking up: -10 hit.'],
    ['Facing', 'Flank +10 hit. Rear +20 hit and more damage. Shellbacks are armoured in front.'],
    ['Cover', 'Salt reeds cost 20 hit to shots, 10 to blows.'],
    ['Combos', 'Flare a foe (+25 hit, +2 damage), tether it off a ledge, shove it into the surf.'],
  ];
  const col = (rows, x) =>
    rows.forEach(([k, v], i) => {
      text(ctx, k, x, 178 + i * 82, { font: FONT.heading, color: PALETTE.gold });
      const words = v.split(' ');
      let line = '';
      let ly = 202 + i * 82;
      ctx.font = FONT.body;
      for (const w of words) {
        if (ctx.measureText(`${line} ${w}`).width > 380 && line) {
          text(ctx, line, x, ly, { font: FONT.body });
          line = w;
          ly += 20;
        } else line = line ? `${line} ${w}` : w;
      }
      text(ctx, line, x, ly, { font: FONT.body });
    });
  col(left, 230);
  col(right, 660);
  text(ctx, 'Press H or click to close', 640, 712, { font: FONT.small, color: PALETTE.dim, align: 'center' });
}

export function drawResult(ctx, buttons, mouse, screen, outcome, handlers) {
  const b = screen.battle;
  const win = outcome === 'victory';
  ctx.fillStyle = 'rgba(5, 12, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 340, 150, 600, 470, { edge: win ? PALETTE.gold : PALETTE.host, edgeWidth: 3 });
  text(ctx, win ? 'VICTORY' : 'DEFEAT', 640, 220, { font: '700 58px Georgia, serif', color: win ? PALETTE.gold : '#ff8f7f', align: 'center', shadow: true });
  text(ctx, win ? `${b.map.name} is held. The lamps burn on.` : `${b.map.name} is lost to the sea.`, 640, 254, { font: FONT.body, color: PALETTE.text, align: 'center' });
  const wardens = b.units.filter((u) => u.faction === 'wardens');
  const mvp = [...wardens].sort((x, y) => y.damageDealt - x.damageDealt)[0];
  const rows = [
    ['Rounds fought', b.stats.rounds],
    ['Damage dealt / taken', `${b.stats.wardenDamage} / ${b.stats.hostDamage}`],
    ['Hits / misses', `${b.stats.hits} / ${b.stats.misses}`],
    ['Foes dunked in the surf', b.stats.dunks],
    ['Wardens standing', `${wardens.filter((u) => u.alive).length} of ${wardens.length}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 400, 302 + i * 30, { font: FONT.body, color: PALETTE.dim });
    text(ctx, String(v), 880, 302 + i * 30, { font: '800 16px "Trebuchet MS", sans-serif', align: 'right' });
  });
  if (mvp) {
    text(ctx, 'LANTERN OF THE BATTLE', 400, 470, { font: '800 12px "Trebuchet MS", sans-serif', color: PALETTE.gold });
    drawFigure(ctx, mvp.classId, 430, 540, { scale: 0.9 });
    text(ctx, `${mvp.name} the ${mvp.cls.name}`, 470, 505, { font: FONT.heading });
    text(ctx, `${mvp.damageDealt} damage, ${mvp.kills} routed`, 470, 528, { font: FONT.body, color: PALETTE.dim });
  }
  const actions = win && handlers.next ? [['Next Battle', handlers.next], ['Battle Select', handlers.select]] : [['Retry', handlers.retry], ['Battle Select', handlers.select]];
  actions.forEach(([label, onClick], i) => button(ctx, buttons, { x: 420 + i * 230, y: 560, w: 210, h: 44, label, onClick, font: FONT.heading }, mouse));
}
