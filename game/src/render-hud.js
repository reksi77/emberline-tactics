// HUD: the turn-order strip across the top, the side panel (unit card,
// damage preview with its reasons, action buttons, battle log), and the
// title / campaign / victory overlays. The panel is 276px of 1280 — about
// a fifth of the frame — so the board stays the subject.

import { LAYOUT } from './render-board.js';
import { classOf } from './units.js';
import { drawFigure } from './render-units.js';

export function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function panelBox(ctx, x, y, w, h, fill = 'rgba(28,34,40,0.96)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
}

export function hudButtons(state) {
  const buttons = [];
  const px = LAYOUT.panelX;
  if (state.phase === 'title') {
    buttons.push({ id: 'start', label: '▶  Begin the campaign', x: 440, y: 556, w: 400, h: 52, hot: true });
    return buttons;
  }
  if (state.phase === 'victory' || state.phase === 'defeat') {
    const last = state.mapIndex >= 2;
    buttons.push({
      id: state.phase === 'victory' && !last ? 'next' : 'restart',
      label: state.phase === 'victory' ? (last ? '↻  Play the campaign again' : '▶  On to the next map') : '↻  Try this map again',
      x: 440, y: 548, w: 400, h: 52, hot: true,
    });
    return buttons;
  }
  if (state.phase === 'campaign') {
    buttons.push({ id: 'next', label: '▶  March to the next map', x: 440, y: 556, w: 400, h: 52, hot: true });
    return buttons;
  }
  const unit = state.selected;
  const mine = unit && unit.side === 'hero' && unit.uid === state.currentUid && !state.busy;
  const ability = unit ? classOf(unit).ability : 'Ability';
  buttons.push(
    { id: 'attack', label: '⚔ Attack  (A)', x: px, y: 414, w: 134, h: 40, enabled: mine && !state.movedOnly, hot: state.mode === 'attack' },
    { id: 'ability', label: `✦ ${ability}  (Q)`, x: px + 142, y: 414, w: 134, h: 40, enabled: mine && unit.cooldown === 0, hot: state.mode === 'ability' },
    { id: 'wait', label: '⏳ Wait  (Space)', x: px, y: 460, w: 134, h: 40, enabled: mine },
    { id: 'undo', label: '↩ Undo move  (U)', x: px + 142, y: 460, w: 134, h: 40, enabled: mine && Boolean(state.undo) },
    { id: 'help', label: '? Help (H)', x: px, y: 506, w: 86, h: 32, enabled: true },
    { id: 'mute', label: state.muted ? '🔇 Sound' : '🔊 Sound', x: px + 94, y: 506, w: 88, h: 32, enabled: true },
    { id: 'restart', label: '↻ Restart', x: px + 190, y: 506, w: 86, h: 32, enabled: true },
  );
  return buttons;
}

function drawButtons(ctx, state) {
  for (const b of hudButtons(state)) {
    const enabled = b.enabled !== false;
    ctx.fillStyle = b.hot ? '#b7791f' : enabled ? '#33506b' : 'rgba(60,66,72,0.85)';
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 9); ctx.fill();
    ctx.strokeStyle = b.hot ? '#ffd166' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = b.hot ? 2.5 : 1.5; ctx.stroke();
    ctx.fillStyle = enabled || b.hot ? '#ffffff' : 'rgba(255,255,255,0.45)';
    ctx.font = `bold ${b.h > 44 ? 19 : 15}px Verdana, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#1d2733';
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.topH);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 21px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('EMBERLINE', 14, 25);
  ctx.fillStyle = '#cfe0ee';
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillText(`${state.map.name} · Round ${state.round}`, 14, 45);

  // Turn-order strip: the whole initiative queue, current unit lit gold.
  const queue = state.queue.map((uid) => state.units.find((u) => u.uid === uid)).filter(Boolean);
  const chipW = Math.min(74, 880 / Math.max(1, queue.length));
  let x = LAYOUT.width - 10 - chipW * queue.length;
  ctx.font = 'bold 10.5px Verdana, sans-serif';
  ctx.fillStyle = '#8fa8bc'; ctx.textAlign = 'right';
  ctx.fillText('TURN ORDER', x - 8, 22);
  ctx.fillText('▶', x - 8, 42);
  for (const unit of queue) {
    const current = unit.uid === state.currentUid;
    ctx.fillStyle = !unit.alive ? 'rgba(70,70,70,0.6)'
      : current ? '#b7791f'
      : unit.side === 'hero' ? '#274b63' : '#5e2b26';
    ctx.beginPath(); ctx.roundRect(x + 1.5, current ? 4 : 8, chipW - 3, current ? 48 : 40, 7); ctx.fill();
    if (current) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.fillStyle = classOf(unit).color;
    ctx.beginPath(); ctx.arc(x + chipW / 2, current ? 19 : 21, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.font = 'bold 10px Verdana, sans-serif';
    ctx.fillText(unit.name[0], x + chipW / 2, (current ? 19 : 21) + 3.5);
    ctx.font = 'bold 10.5px Verdana, sans-serif';
    ctx.fillStyle = unit.alive ? '#ffffff' : 'rgba(255,255,255,0.4)';
    ctx.fillText(unit.name.split(/[\s-]/)[0].slice(0, 8), x + chipW / 2, current ? 40 : 39);
    if (unit.alive) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x + 6, (current ? 44 : 42), chipW - 12, 4);
      ctx.fillStyle = unit.side === 'hero' ? '#57c84c' : '#e0533a';
      ctx.fillRect(x + 6, (current ? 44 : 42), (chipW - 12) * (unit.hp / unit.maxHp), 4);
    }
    x += chipW;
  }
}

function drawPanel(ctx, state) {
  const px = LAYOUT.panelX, pw = LAYOUT.panelW;
  // objective
  panelBox(ctx, px, 62, pw, 52, 'rgba(52,40,20,0.97)');
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 11.5px Verdana, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('OBJECTIVE', px + 12, 78);
  ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 13px Verdana, sans-serif';
  wrapText(ctx, state.map.objective, pw - 24).slice(0, 2)
    .forEach((line, i) => ctx.fillText(line, px + 12, 95 + i * 15));

  // unit card
  const unit = state.selected || state.units.find((u) => u.uid === state.currentUid);
  panelBox(ctx, px, 122, pw, 128);
  if (unit) {
    const cls = classOf(unit);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(px + 8, 130, 62, 84, 8); ctx.clip();
    ctx.fillStyle = unit.side === 'hero' ? '#33506b' : '#5e2b26';
    ctx.fillRect(px + 8, 130, 62, 84);
    drawFigure(ctx, unit, px + 39, 208, 0.92);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 19px Verdana, sans-serif';
    ctx.fillText(unit.level > 1 ? `${unit.name} · Lv${unit.level}` : unit.name, px + 80, 146);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText(cls.title + (unit.side === 'hero' ? '' : ' · Ashen host'), px + 80, 165);
    // hp
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(px + 80, 174, 182, 13);
    ctx.fillStyle = unit.side === 'hero' ? '#57c84c' : '#e0533a';
    ctx.fillRect(px + 80, 174, 182 * Math.max(0, unit.hp / unit.maxHp), 13);
    if (unit.shield > 0) { ctx.fillStyle = '#7fd4ff'; ctx.fillRect(px + 80 + 182 * (unit.hp / unit.maxHp), 174, 182 * Math.min(unit.shield, unit.maxHp - unit.hp) / unit.maxHp, 13); }
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`HP ${unit.hp}/${unit.maxHp}${unit.shield ? `  +${unit.shield} shield` : ''}`, px + 171, 184.5);
    ctx.textAlign = 'left'; ctx.font = 'bold 13.5px Verdana, sans-serif'; ctx.fillStyle = '#d7e6f2';
    ctx.fillText(`MOV ${unit.move}   ATK ${unit.atk}   DEF ${unit.def}`, px + 80, 206);
    ctx.fillText(`RNG ${unit.rangeMin === unit.rangeMax ? unit.rangeMax : unit.rangeMin + '-' + unit.rangeMax}   SPD ${unit.spd}${unit.marked ? '   ◎ MARKED' : ''}`, px + 80, 225);
    ctx.fillStyle = '#b9cddd'; ctx.font = '12px Verdana, sans-serif';
    const abilityLine = wrapText(ctx, `✦ ${cls.ability}: ${cls.abilityText}`, pw - 24)[0] || '';
    ctx.fillText(abilityLine, px + 12, 243);
  }

  // preview / info box
  const info = state.previewInfo;
  panelBox(ctx, px, 258, pw, 148, info?.tone === 'attack' ? 'rgba(74,32,28,0.97)' : info?.tone === 'ability' ? 'rgba(52,36,78,0.97)' : 'rgba(28,34,40,0.96)');
  ctx.textAlign = 'left';
  if (info) {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 15px Verdana, sans-serif';
    wrapText(ctx, info.title, pw - 24).slice(0, 2).forEach((line, i) => ctx.fillText(line, px + 12, 280 + i * 18));
    let y = 280 + Math.min(2, wrapText(ctx, info.title, pw - 24).length) * 18 + 2;
    for (const line of info.lines.slice(0, 7)) {
      ctx.fillStyle = line.startsWith('—') || line.startsWith('·') ? '#c9d8e6' : '#ffffff';
      ctx.font = line.includes('%') || line.includes('dmg') ? 'bold 14px Verdana, sans-serif' : '13px Verdana, sans-serif';
      wrapText(ctx, line, pw - 24).slice(0, 2).forEach((part) => { ctx.fillText(part, px + 12, y); y += 15.5; });
      if (y > 402) break;
    }
  } else {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillText(state.banner || 'Your move', px + 12, 282);
    ctx.fillStyle = '#d7e6f2'; ctx.font = '13.5px Verdana, sans-serif';
    const hint = state.hint || 'Blue tiles: move. Red brackets: attack range. Hover a foe to preview the shot before you commit.';
    let y = 306;
    for (const line of wrapText(ctx, hint, pw - 24).slice(0, 5)) { ctx.fillText(line, px + 12, y); y += 18; }
  }

  drawButtons(ctx, state);

  // battle log
  panelBox(ctx, px, 544, pw, 122);
  ctx.fillStyle = '#8fa8bc'; ctx.font = 'bold 11.5px Verdana, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('BATTLE LOG', px + 12, 563);
  ctx.font = '12.5px Verdana, sans-serif';
  state.log.slice(-5).forEach((line, i) => {
    ctx.fillStyle = i === Math.min(4, state.log.length - 1) ? '#ffffff' : '#aebfd0';
    wrapText(ctx, line, pw - 24).slice(0, 1).forEach((part) => ctx.fillText(part, px + 12, 583 + i * 17));
  });
  ctx.fillStyle = '#7e93a8'; ctx.font = '11.5px Verdana, sans-serif';
  ctx.fillText('Click move → click foe · Arrows+Enter · H help', px, 684);
  ctx.fillText('Forest cover · hill +range · ford exposed', px, 702);
}

function overlay(ctx, title, subtitle, lines, state, accent = '#ffd166') {
  ctx.fillStyle = 'rgba(12,16,22,0.72)';
  ctx.fillRect(0, LAYOUT.topH, LAYOUT.width, LAYOUT.height - LAYOUT.topH);
  panelBox(ctx, 240, 96, 800, 528, 'rgba(24,32,42,0.98)');
  ctx.textAlign = 'center';
  ctx.fillStyle = accent; ctx.font = 'bold 44px Georgia, serif';
  wrapText(ctx, title, 620).forEach((line, i) => ctx.fillText(line, 640, 162 + i * 48));
  ctx.fillStyle = '#cfe0ee'; ctx.font = 'italic 17px Georgia, serif';
  wrapText(ctx, subtitle, 600).forEach((line, i) => ctx.fillText(line, 640, 206 + i * 22));
  ctx.textAlign = 'left'; ctx.font = '15.5px Verdana, sans-serif'; ctx.fillStyle = '#e6eef6';
  let y = 258;
  for (const line of lines) {
    for (const part of wrapText(ctx, line, 716)) { ctx.fillText(part, 282, y); y += 23; }
    y += 5;
  }
  // the company, drawn by the game's own figure renderer
  if (['campaign', 'victory', 'defeat'].includes(state.phase)) {
    const heroes = state.units.filter((u) => u.side === 'hero');
    heroes.forEach((hero, i) => {
      const hx = 440 + i * 100;
      drawFigure(ctx, hero, hx, 508, 1.05);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px Verdana, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(hero.name, hx, 526);
    });
  }
  drawButtons(ctx, state);
}

export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  if (state.phase === 'battle' || state.phase === 'help') drawPanel(ctx, state);
  if (state.phase === 'title') {
    overlay(ctx, 'Emberline', 'Banners of the Ashen Ford — a turn-based tactics campaign in three maps', [
      'Five named heroes — Brann, Sella, Ivo, Mira and Tamsin — against the Ashen host. Initiative order runs across the top; on your turn, move on the blue tiles, then strike inside the red brackets.',
      'Position is the weapon: forest gives cover, hills extend a bow, the ford leaves you exposed, forts mend their holder, and ember vents burn whoever Sella shoves onto them.',
      'Combine abilities: Tamsin marks (+20% hit), Ivo volleys over cover, Brann guards her neighbours, Mira heals and shields. Every shot shows its hit %, damage and counter before you commit — and every miss tells you why.',
      'Mouse or keyboard (arrows + Enter, A attack, Q ability, Space wait, U undo). Win by routing the host or seizing the gold banner.',
    ], state);
  } else if (state.phase === 'campaign') {
    const lines = state.campaignLines || [];
    overlay(ctx, 'The ford is ours', `Map ${state.mapIndex + 1} cleared — the company levels up and marches on`, lines, state, '#8fe388');
  } else if (state.phase === 'victory') {
    overlay(ctx, state.mapIndex >= 2 ? 'The banner falls!' : 'Victory!', state.victoryText || 'The Ashen host breaks and runs.', [
      `Rounds fought: ${state.round} · Foes felled: ${state.stats.kills} · Heroes standing: ${state.units.filter((u) => u.side === 'hero' && u.alive).length}/5`,
      state.mapIndex >= 2
        ? 'Vex\'s banner is ash on the wind. The Emberline company holds the ford, the vents and Bannerkeep — campaign complete.'
        : 'The company catches its breath, binds its wounds, and grows stronger for the next field.',
    ], state, '#8fe388');
  } else if (state.phase === 'defeat') {
    overlay(ctx, 'The line breaks…', 'The Ashen host holds the field this time.', [
      `You lasted ${state.round} rounds and felled ${state.stats.kills} foes.`,
      'Try again: mark before you shoot, keep Mira behind Brann, and never end a turn standing in the ford.',
    ], state, '#ff9a7a');
  } else if (state.phase === 'help') {
    overlay(ctx, 'How to play', 'Emberline — Banners of the Ashen Ford', [
      'Turn order: units act by SPD, shown across the top. On a hero\'s turn: click a blue tile to move (path previewed), then click a foe in the red brackets — or press Attack / Ability first.',
      'Preview: hovering a foe shows hit %, damage range, the counter you would take, and every modifier with its reason. Click to confirm; right-click or Esc to step back. Undo (U) takes back a move before you act.',
      'Terrain: forest −20% to be hit, costs 2 · hill +10% hit and +1 bow range · ford exposed (+10% to be hit) · fort cover, defence and healing · vent burns for 5 · gold B is the banner: end a hero\'s turn on it to seize the map.',
      'Abilities: Mark +20% hit · Volley ignores cover · Shove pushes into vents/rivers · Mend heals + shields · Brace guards neighbours. Flanking (ally on the far side) is +15% hit, +2 damage.',
      'Keys: arrows + Enter, A attack, Q ability, Space wait, U undo, M mute, H help, R restart.',
    ], { ...state, phase: 'battle' });
  }
}
