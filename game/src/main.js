// Emberline — Banners of the Ashen Ford.
// State machine and turn engine: initiative queue, hero input (move on blue
// tiles, preview, confirm), enemy AI turns, abilities that combine, three
// maps with levelling between them, and victory/defeat resolution.
// Rendering lives in render-*.js; maths in combat.js/pathing.js/ai.js.

import { MAPS, terrainAt } from './maps.js';
import { HEROES, CLASSES, makeUnit, classOf } from './units.js';
import { reachableTiles, pathTo, attackTiles, inRange, manhattan, unitAt, key } from './pathing.js';
import { forecast, resolveStrike, applyHeal } from './combat.js';
import { chooseAction } from './ai.js';
import { makeRandom, seedFromQuery } from './random.js';
import { LAYOUT, drawBoard } from './render-board.js';
import { drawUnits } from './render-units.js';
import { drawHud, hudButtons } from './render-hud.js';
import { attachInput } from './input.js';
import { sfx, toggleMute, isMuted } from './audio.js';
import { SHOTS } from './shots.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = LAYOUT.width;
canvas.height = LAYOUT.height;

let state = null;
let seedBase = seedFromQuery(params);

function fitCanvas() {
  const scale = Math.min(innerWidth / LAYOUT.width, innerHeight / LAYOUT.height);
  canvas.style.width = Math.floor(LAYOUT.width * scale) + 'px';
  canvas.style.height = Math.floor(LAYOUT.height * scale) + 'px';
}
addEventListener('resize', fitCanvas);
fitCanvas();

// ---------------------------------------------------------------- setup

function buildQueue(units) {
  return units.filter((u) => u.alive)
    .sort((a, b) => b.spd - a.spd || (a.side === b.side ? a.uid - b.uid : a.side === 'hero' ? -1 : 1))
    .map((u) => u.uid);
}

function createBattle(mapIndex, heroLevel, seed) {
  const map = MAPS[mapIndex];
  const units = [];
  HEROES.forEach((spec, i) => {
    const [x, y] = map.heroes[i];
    units.push(makeUnit(spec, 'hero', x, y, heroLevel));
  });
  for (const spec of map.enemies) units.push(makeUnit(spec, 'enemy', spec.x, spec.y, map.enemyLevel || 1));
  const s = {
    map, mapIndex, heroLevel, units,
    rng: makeRandom(seed + mapIndex * 101),
    round: 1, queue: buildQueue(units), turnIndex: 0,
    currentUid: null, selected: null, reachable: null,
    attackTiles: [], abilityTiles: [], pathPreview: [],
    hover: null, mode: 'move', previewInfo: null, previewTargetUid: null,
    log: [map.intro], floaters: [], phase: 'battle', busy: false,
    undo: null, moved: false, banner: '', hint: '', muted: isMuted(),
    stats: { kills: 0 }, victoryText: '', campaignLines: [],
  };
  s.currentUid = s.queue[0];
  return s;
}

function current() { return state.units.find((u) => u.uid === state.currentUid); }
function byUid(uid) { return state.units.find((u) => u.uid === uid); }
function log(line) { state.log.push(line); if (state.log.length > 30) state.log.shift(); }
function floater(x, y, text, color = '#ffffff', big = false) {
  state.floaters.push({ x, y, text, color, big, life: 1 });
}

// ------------------------------------------------------------- turn flow

function refreshRanges() {
  const unit = state.selected;
  state.attackTiles = [];
  state.abilityTiles = [];
  if (!unit || !unit.alive || state.phase !== 'battle') return;
  if (state.mode === 'attack') state.attackTiles = attackTiles(state.map, unit);
  if (state.mode === 'ability') state.abilityTiles = abilityTargetTiles(unit);
}

function abilityTargetTiles(unit) {
  const tiles = [];
  const push = (x, y) => tiles.push({ x, y });
  if (unit.cls === 'scout' || unit.cls === 'hexer') {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++)
      if (manhattan(unit.x, unit.y, x, y) <= 3 && manhattan(unit.x, unit.y, x, y) >= 1) push(x, y);
  } else if (unit.cls === 'archer' || unit.cls === 'ashbow') {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) {
      const d = manhattan(unit.x, unit.y, x, y);
      if (d >= 2 && d <= 4) push(x, y);
    }
  } else if (unit.cls === 'mender') {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++)
      if (manhattan(unit.x, unit.y, x, y) <= 2) push(x, y);
  } else if (unit.cls === 'rider' || unit.cls === 'warg' || unit.cls === 'brute') {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) push(unit.x + dx, unit.y + dy);
  }
  return tiles;
}

function beginTurn(unit) {
  state.currentUid = unit.uid;
  state.selected = unit;
  state.mode = 'move';
  state.moved = false;
  state.undo = null;
  state.previewInfo = null;
  state.previewTargetUid = null;
  state.pathPreview = [];
  unit.braced = false;
  if (unit.cooldown > 0) unit.cooldown--;
  if (unit.marked > 0) unit.marked--;
  const ground = terrainAt(state.map, unit.x, unit.y);
  if (ground?.heals && unit.hp < unit.maxHp) {
    const healed = applyHeal(unit, ground.heals);
    if (healed) { floater(unit.x, unit.y, `+${healed} fort`, '#8fe388'); log(`${unit.name} mends in the fort (+${healed}).`); }
  }
  state.reachable = unit.side === 'hero' ? reachableTiles(state.map, state.units, unit) : null;
  state.banner = unit.side === 'hero' ? `${unit.name}'s turn — move, then act` : `${unit.name} moves…`;
  state.hint = unit.side === 'hero'
    ? 'Blue tiles: move (path previewed). Then click a foe in range — hover first to see hit %, damage and counter. A = attack brackets, Q = ability, Space = wait.'
    : 'The Ashen host is moving. Watch who they mark and who they hunt.';
  refreshRanges();
  if (unit.side === 'enemy' && state.phase === 'battle') {
    state.busy = true;
    setTimeout(() => runAiTurn(unit), 620);
  } else {
    state.busy = false;
  }
}

function checkEnd() {
  const heroes = state.units.filter((u) => u.side === 'hero' && u.alive);
  const foes = state.units.filter((u) => u.side === 'enemy' && u.alive);
  if (!foes.length) { winBattle('The Ashen host is routed — not one banner left standing.'); return true; }
  if (!heroes.length) {
    state.phase = 'defeat';
    state.reachable = null; state.attackTiles = []; state.abilityTiles = [];
    sfx.defeat();
    return true;
  }
  return false;
}

function winBattle(text) {
  state.phase = 'victory';
  state.victoryText = text;
  state.reachable = null; state.attackTiles = []; state.abilityTiles = [];
  log('Victory!');
  sfx.victory();
}

function endTurn(unit) {
  unit.acted = true;
  const ground = terrainAt(state.map, unit.x, unit.y);
  if (unit.alive && ground?.hazard) {
    unit.hp -= ground.hazard;
    floater(unit.x, unit.y, `-${ground.hazard} vent`, '#ff9a3c', true);
    log(`${unit.name} ends the turn on an ember vent (-${ground.hazard}).`);
    if (unit.hp <= 0) { unit.hp = 0; unit.alive = false; unit.fade = 1; log(`${unit.name} falls to the vents.`); }
  }
  if (unit.alive && unit.side === 'hero' && state.map.seize && ground?.banner) {
    log(`${unit.name} seizes the banner!`);
    winBattle(`${unit.name} plants the Emberline banner on the stone — the field is yours.`);
    return;
  }
  if (checkEnd()) return;
  // advance the initiative queue, skipping the fallen
  let next = null;
  while (!next) {
    state.turnIndex++;
    if (state.turnIndex >= state.queue.length) {
      state.round++;
      state.queue = buildQueue(state.units);
      state.turnIndex = 0;
      for (const u of state.units) u.acted = false;
      log(`— Round ${state.round} —`);
    }
    const candidate = byUid(state.queue[state.turnIndex]);
    if (candidate?.alive) next = candidate;
  }
  beginTurn(next);
}

// -------------------------------------------------------------- actions

function moveUnitTo(unit, x, y, keepUndo = true) {
  if (keepUndo && unit.side === 'hero' && !state.moved) state.undo = { x: unit.x, y: unit.y };
  unit.x = x; unit.y = y;
  state.moved = true;
  state.reachable = null;
  state.pathPreview = [];
  sfx.step();
  refreshRanges();
}

function strikeReport(attacker, defender, result, verb = 'hits') {
  if (!result.hit) {
    floater(defender.x, defender.y, result.why, '#ffe27a');
    log(`${attacker.name} → ${defender.name}: ${result.why.toLowerCase()} (${result.forecast.hit}% to hit).`);
    sfx.miss();
    return;
  }
  floater(defender.x, defender.y, `-${result.damage}${result.shieldAbsorbed ? ` (${result.shieldAbsorbed} shielded)` : ''}`,
    defender.side === 'hero' ? '#ff8a7a' : '#ffd166', true);
  log(`${attacker.name} ${verb} ${defender.name} for ${result.damage}${result.killed ? ' — felled!' : ` (${defender.hp} HP left)`}.`);
  if (result.killed) {
    if (attacker.side === 'hero') state.stats.kills++;
    sfx.death();
  } else sfx.hit();
}

function executeAttack(attacker, defender, options = {}) {
  if (options.volley) { attacker.cooldown = 2; sfx.bow(); }
  else if (attacker.rangeMax > 1) sfx.bow();
  const result = resolveStrike(state.map, state.units, attacker, defender, state.rng, options);
  strikeReport(attacker, defender, result, options.volley ? 'volleys' : 'hits');
  // counterattack, if the defender stands and can reach back
  if (defender.alive && inRange(state.map, defender, attacker)) {
    const counter = resolveStrike(state.map, state.units, defender, attacker, state.rng);
    strikeReport(defender, attacker, counter, 'counters');
  }
  state.previewInfo = null; state.previewTargetUid = null;
  if (!checkEnd()) endTurn(attacker);
}

function executeAbility(unit, target) {
  const cls = unit.cls;
  if (cls === 'scout' || cls === 'hexer') {
    target.marked = 2;
    floater(target.x, target.y, '◎ MARKED', '#ff4d6d', true);
    log(`${unit.name} marks ${target.name}: allies +20% hit, +2 damage.`);
    sfx.mark();
  } else if (cls === 'mender') {
    const healed = applyHeal(target, 11);
    target.shield = Math.max(target.shield, 6);
    floater(target.x, target.y, `+${healed} ♥ shield 6`, '#8fe388', true);
    log(`Mira mends ${target.name} (+${healed} HP, shield 6).`);
    sfx.heal();
  } else if (cls === 'archer' || cls === 'ashbow') {
    executeAttack(unit, target, { ignoreCover: true, damageDelta: -2, volley: true });
    return;
  } else if (cls === 'rider' || cls === 'warg' || cls === 'brute') {
    const dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
    const nx = target.x + dx, ny = target.y + dy;
    const ground = terrainAt(state.map, nx, ny);
    const occupant = unitAt(state.units, nx, ny);
    let damage = 5;
    if (!ground || ground.blocked || occupant) {
      damage = 9;
      log(`${unit.name} slams ${target.name} into ${ground?.blocked ? 'the river bank' : 'a comrade'} (-${damage}).`);
    } else {
      target.x = nx; target.y = ny;
      if (ground.hazard) { damage = 9; log(`${unit.name} shoves ${target.name} onto an ember vent (-${damage})!`); }
      else log(`${unit.name} shoves ${target.name} back (-${damage}).`);
    }
    target.hp -= damage; target.flash = 1;
    floater(target.x, target.y, `-${damage} shove`, '#ffd166', true);
    sfx.shove();
    if (target.hp <= 0) {
      target.hp = 0; target.alive = false; target.fade = 1;
      if (unit.side === 'hero') state.stats.kills++;
      log(`${target.name} is felled by the shove!`);
      sfx.death();
    }
  } else { // shield / ashblade / bannerlord: Brace
    unit.braced = true;
    floater(unit.x, unit.y, '⛨ BRACED', '#ffd166', true);
    log(`${unit.name} braces: +4 DEF, neighbours guarded.`);
    sfx.select();
  }
  state.previewInfo = null; state.previewTargetUid = null;
  if (!checkEnd()) endTurn(unit);
}

function runAiTurn(unit) {
  if (state.phase !== 'battle' || !unit.alive) { state.busy = false; return; }
  const action = chooseAction(state.map, state.units, unit);
  if (action.moveTo && (action.moveTo.x !== unit.x || action.moveTo.y !== unit.y)) {
    moveUnitTo(unit, action.moveTo.x, action.moveTo.y, false);
  }
  const target = action.targetUid ? byUid(action.targetUid) : null;
  setTimeout(() => {
    if (state.phase !== 'battle') return;
    if (action.kind === 'attack' && target?.alive) executeAttack(unit, target);
    else if (action.kind === 'ability' && target?.alive) executeAbility(unit, target);
    else { log(`${unit.name} holds position.`); endTurn(unit); }
  }, 480);
}

// -------------------------------------------------------------- preview

function attackPreview(attacker, defender, options = {}) {
  const f = forecast(state.map, state.units, attacker, defender, options);
  const lines = [
    `Hit ${f.hit}% · Damage ${f.damageMin}-${f.damageMax}`,
  ];
  if (defender.hp <= f.damageMax) lines.push(`— a solid hit fells ${defender.name} (${defender.hp} HP)`);
  if (inRange(state.map, defender, attacker)) {
    const c = forecast(state.map, state.units, defender, attacker);
    lines.push(`Counter: ${c.hit}% for ${c.damageMin}-${c.damageMax} dmg`);
  } else {
    lines.push('Counter: none — out of their reach');
  }
  for (const reason of f.reasons) lines.push('· ' + reason);
  lines.push('Click the foe to confirm · Esc to step back');
  return {
    tone: options.volley ? 'ability' : 'attack',
    title: `${attacker.name} ${options.volley ? 'volleys' : '→'} ${defender.name} (${classOf(defender).title})`,
    lines,
  };
}

function abilityPreview(unit, target) {
  const name = classOf(unit).ability;
  if (unit.cls === 'archer' || unit.cls === 'ashbow') return attackPreview(unit, target, { ignoreCover: true, damageDelta: -2, volley: true });
  const lines = {
    scout: ['Marked for 2 rounds:', '· allies +20% hit, +2 damage', 'Click to mark · then shoot him'],
    hexer: ['Marked for 2 rounds:', '· allies +20% hit, +2 damage'],
    mender: [`Heal ${Math.min(11, target.maxHp - target.hp)} HP and shield 6`, `· ${target.name} at ${target.hp}/${target.maxHp} HP`, 'Click to mend'],
    rider: ['Push 1 tile, 5 damage', '· 9 if shoved into a vent, river or comrade', 'Click to shove'],
    warg: ['Push 1 tile, 5 damage'],
    brute: ['Push 1 tile, 5 damage'],
  }[unit.cls] || [classOf(unit).abilityText];
  return { tone: 'ability', title: `${unit.name}: ${name} → ${target.name}`, lines };
}

function terrainInfo(x, y) {
  const ground = terrainAt(state.map, x, y);
  if (!ground) return null;
  const occupant = unitAt(state.units, x, y);
  const lines = [];
  if (ground.blocked) lines.push('· impassable — cross at the ford (=)');
  else lines.push(`· move cost ${ground.cost}`);
  if (ground.cover > 0) lines.push(`· cover: attackers -${ground.cover}% hit`);
  if (ground.cover < 0) lines.push('· exposed: attackers +10% hit');
  if (ground.def) lines.push(`· ${ground.def > 0 ? '-' : '+'}${Math.abs(ground.def)} damage taken`);
  if (ground.high) lines.push('· +10% hit, +1 bow range');
  if (ground.heals) lines.push(`· heals holder ${ground.heals}/turn`);
  if (ground.hazard) lines.push(`· burns holder ${ground.hazard}/turn`);
  if (ground.banner) lines.push('· end a hero turn here to seize the map');
  if (occupant) lines.push(`· ${occupant.name}, ${classOf(occupant).title}, ${occupant.hp}/${occupant.maxHp} HP`);
  return { tone: 'info', title: ground.name, lines };
}

function updateHover(tile) {
  if (state.phase !== 'battle' || !tile || tile.x < 0 || tile.x > 11 || tile.y < 0 || tile.y > 7) {
    if (state.phase === 'battle') { state.hover = null; }
    return;
  }
  state.hover = tile;
  const unit = current();
  state.pathPreview = [];
  if (state.reachable?.has(key(tile.x, tile.y)) && unit?.side === 'hero') {
    state.pathPreview = pathTo(state.reachable, tile.x, tile.y);
  }
  if (!unit || unit.side !== 'hero' || state.busy) { state.previewInfo = terrainInfo(tile.x, tile.y); return; }
  const occupant = unitAt(state.units, tile.x, tile.y);
  if (state.mode === 'ability' && occupant && abilityTargetValid(unit, occupant)) {
    state.previewInfo = abilityPreview(unit, occupant);
    state.previewTargetUid = occupant.uid;
  } else if (occupant && occupant.side === 'enemy' && inRange(state.map, unit, occupant)) {
    state.previewInfo = attackPreview(unit, occupant);
    state.previewTargetUid = occupant.uid;
  } else if (occupant && occupant.side === 'enemy' && state.mode === 'ability' && abilityTargetValid(unit, occupant)) {
    state.previewInfo = abilityPreview(unit, occupant);
    state.previewTargetUid = occupant.uid;
  } else {
    state.previewInfo = terrainInfo(tile.x, tile.y);
    state.previewTargetUid = null;
  }
}

function abilityTargetValid(unit, target) {
  const d = manhattan(unit.x, unit.y, target.x, target.y);
  switch (unit.cls) {
    case 'scout': case 'hexer': return target.side !== unit.side && d >= 1 && d <= 3;
    case 'archer': case 'ashbow': return target.side !== unit.side && d >= 2 && d <= 4;
    case 'mender': return target.side === unit.side && d <= 2;
    case 'rider': case 'warg': case 'brute': return target.side !== unit.side && d === 1;
    default: return target === unit;
  }
}

// ---------------------------------------------------------------- input

function pressButton(id) {
  const unit = current();
  if (id === 'start') { state.phase = 'battle'; beginTurn(current()); return; }
  if (id === 'restart') {
    const keepPhase = state.phase;
    state = createBattle(state.phase === 'defeat' || keepPhase === 'battle' ? state.mapIndex : 0,
      state.phase === 'victory' && state.mapIndex >= 2 ? 1 : state.heroLevel, seedBase + state.round);
    state.phase = 'battle';
    beginTurn(current());
    return;
  }
  if (id === 'next') {
    if (state.phase === 'victory') {
      // level up and show the campaign interlude
      const nextMap = MAPS[state.mapIndex + 1];
      state.campaignLines = [
        ...state.units.filter((u) => u.side === 'hero').map((u) =>
          `${u.name} the ${classOf(u).title} → Lv${state.heroLevel + 1}  (+4 HP, +2 ATK, wounds bound)`),
        `Next: ${nextMap.name}. ${nextMap.intro}`,
        `Objective: ${nextMap.objective}.`,
      ];
      state.phase = 'campaign';
      return;
    }
    state = createBattle(state.mapIndex + 1, state.heroLevel + 1, seedBase);
    state.phase = 'battle';
    beginTurn(current());
    return;
  }
  if (id === 'help') { state.phase = state.phase === 'help' ? 'battle' : 'help'; return; }
  if (id === 'mute') { state.muted = toggleMute(); return; }
  if (!unit || unit.side !== 'hero' || state.busy || state.phase !== 'battle') return;
  if (id === 'attack') {
    state.mode = state.mode === 'attack' ? 'move' : 'attack';
    state.banner = state.mode === 'attack' ? `${unit.name}: choose a foe in the red brackets` : `${unit.name}'s turn`;
    refreshRanges(); sfx.select();
  } else if (id === 'ability') {
    if (unit.cls === 'shield') { executeAbility(unit, unit); return; }
    if (unit.cooldown > 0) { log(`${unit.name}'s ${classOf(unit).ability} is cooling down (${unit.cooldown}).`); return; }
    state.mode = state.mode === 'ability' ? 'move' : 'ability';
    state.banner = state.mode === 'ability'
      ? `${unit.name}: ${classOf(unit).ability} — choose a target in the purple brackets`
      : `${unit.name}'s turn`;
    refreshRanges(); sfx.select();
  } else if (id === 'wait') {
    log(`${unit.name} waits${terrainAt(state.map, unit.x, unit.y)?.banner ? ' on the banner stone' : ''}.`);
    endTurn(unit);
  } else if (id === 'undo' && state.undo) {
    unit.x = state.undo.x; unit.y = state.undo.y;
    state.undo = null; state.moved = false;
    state.reachable = reachableTiles(state.map, state.units, unit);
    state.mode = 'move';
    refreshRanges();
    log(`${unit.name} steps back.`);
  }
}

function clickTile(tile) {
  if (state.phase !== 'battle' || state.busy) return;
  const unit = current();
  if (!unit || unit.side !== 'hero') return;
  if (tile.x < 0 || tile.x > 11 || tile.y < 0 || tile.y > 7) return;
  const occupant = unitAt(state.units, tile.x, tile.y);

  if (state.mode === 'ability' && occupant && abilityTargetValid(unit, occupant)) {
    if (state.previewTargetUid === occupant.uid && state.previewInfo?.tone === 'ability') executeAbility(unit, occupant);
    else { state.previewInfo = abilityPreview(unit, occupant); state.previewTargetUid = occupant.uid; }
    return;
  }
  if (occupant && occupant.side === 'enemy' && inRange(state.map, unit, occupant)) {
    if (state.previewTargetUid === occupant.uid && state.previewInfo?.tone === 'attack') executeAttack(unit, occupant);
    else {
      state.mode = 'attack'; refreshRanges();
      state.previewInfo = attackPreview(unit, occupant);
      state.previewTargetUid = occupant.uid;
    }
    return;
  }
  if (occupant && occupant.side === 'hero' && occupant !== unit) {
    state.selected = occupant;
    state.previewInfo = {
      tone: 'info', title: `${occupant.name} — ${classOf(occupant).title}`,
      lines: [`HP ${occupant.hp}/${occupant.maxHp} · MOV ${occupant.move} · ATK ${occupant.atk} · DEF ${occupant.def}`,
        `✦ ${classOf(occupant).ability}: ${classOf(occupant).abilityText}`,
        occupant.uid === state.currentUid ? 'Acting now.' : 'Acts later this round — see the turn strip.'],
    };
    return;
  }
  if (state.reachable?.has(key(tile.x, tile.y)) && !state.moved) {
    moveUnitTo(unit, tile.x, tile.y);
    state.selected = unit;
    state.mode = 'attack';
    state.banner = `${unit.name} moved — strike, use ${classOf(unit).ability} (Q), or Wait`;
    state.hint = 'Red brackets: foes in reach. Hover one for hit %, damage and counter, then click to confirm. U undoes the move.';
    refreshRanges();
    updateHover(tile);
  }
}

attachInput(canvas, {
  onHover: (p, tile) => updateHover(tile),
  onClick: (p, tile) => {
    for (const b of hudButtons(state)) {
      if (b.enabled === false) continue;
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { pressButton(b.id); return; }
    }
    if (state.phase === 'help') { state.phase = 'battle'; return; }
    clickTile(tile);
  },
  onCancel: () => {
    if (state.phase === 'help') { state.phase = 'battle'; return; }
    state.mode = 'move'; state.previewInfo = null; state.previewTargetUid = null;
    refreshRanges();
  },
  onKey: (k) => {
    if (k === 'h') { pressButton('help'); return; }
    if (k === 'm') { pressButton('mute'); return; }
    if (k === 'r' && state.phase !== 'title') { pressButton('restart'); return; }
    if (k === 'escape') {
      if (state.phase === 'help') state.phase = 'battle';
      else { state.mode = 'move'; state.previewInfo = null; refreshRanges(); }
      return;
    }
    if (state.phase === 'title' && (k === 'enter' || k === ' ')) { pressButton('start'); return; }
    if ((state.phase === 'victory' || state.phase === 'defeat' || state.phase === 'campaign') && k === 'enter') {
      pressButton(hudButtons(state)[0].id); return;
    }
    if (state.phase !== 'battle') return;
    const hover = state.hover || { x: current()?.x || 0, y: current()?.y || 0 };
    if (k === 'arrowleft') updateHover({ x: Math.max(0, hover.x - 1), y: hover.y });
    else if (k === 'arrowright') updateHover({ x: Math.min(11, hover.x + 1), y: hover.y });
    else if (k === 'arrowup') updateHover({ x: hover.x, y: Math.max(0, hover.y - 1) });
    else if (k === 'arrowdown') updateHover({ x: hover.x, y: Math.min(7, hover.y + 1) });
    else if (k === 'enter') clickTile(hover);
    else if (k === 'a') pressButton('attack');
    else if (k === 'q') pressButton('ability');
    else if (k === ' ') pressButton('wait');
    else if (k === 'u') pressButton('undo');
  },
});

// --------------------------------------------------------- shot staging

function applyShot(name) {
  const shot = SHOTS[name];
  if (!shot) return false;
  state = createBattle(shot.mapIndex, 1, seedBase);
  state.round = shot.round;
  for (const unit of state.units) {
    const pos = unit.side === 'hero' ? shot.heroPos[unit.id] : shot.enemyPos[unit.id];
    if (!pos) { unit.alive = false; unit.hp = 0; continue; }
    [unit.x, unit.y] = pos;
    const hp = unit.side === 'hero' ? shot.heroHp[unit.id] : shot.enemyHp[unit.id];
    if (hp) unit.hp = hp;
    if (shot.heroShield?.[unit.id]) unit.shield = shot.heroShield[unit.id];
    if (shot.marked.includes(unit.id)) unit.marked = 2;
  }
  state.queue = buildQueue(state.units);
  const currentUnit = state.units.find((u) => u.id === shot.current);
  state.turnIndex = state.queue.indexOf(currentUnit.uid);
  state.queue.forEach((uid, i) => { byUid(uid).acted = i < state.turnIndex; });
  state.log = [...shot.log];
  state.stats.kills = name === 'victory' || name === 'campaign' ? 5 : 1;
  if (shot.phase === 'campaign') {
    const nextMap = MAPS[1];
    state.campaignLines = [
      ...state.units.filter((u) => u.side === 'hero').map((u) =>
        `${u.name} the ${classOf(u).title} → Lv2  (+4 HP, +2 ATK, wounds bound)`),
      `Next: ${nextMap.name}. ${nextMap.intro}`,
      `Objective: ${nextMap.objective}.`,
    ];
  }
  if (shot.phase === 'victory') state.victoryText = 'Brann plants the Emberline banner on the stone — the field is yours.';
  beginTurn(currentUnit);
  state.phase = shot.phase || 'battle';
  if (shot.mode) { state.mode = shot.mode; refreshRanges(); }
  if (shot.hover) updateHover({ x: shot.hover[0], y: shot.hover[1] });
  if (shot.path) state.pathPreview = shot.path.map(([x, y]) => ({ x, y }));
  state.busy = false;
  return true;
}

// ----------------------------------------------------------------- boot

const shotName = params.get('shot');
if (!applyShot(shotName)) {
  state = createBattle(0, 1, seedBase);
  state.phase = 'title';
  state.selected = state.units[0];
  state.currentUid = state.queue[0];
}
window.__emberline = () => state;

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(50, now - lastTime);
  lastTime = now;
  for (const unit of state.units) {
    if (unit.flash > 0) unit.flash = Math.max(0, unit.flash - dt / 320);
    if (!unit.alive && unit.fade > 0) unit.fade = Math.max(0, unit.fade - dt / 900);
  }
  for (const f of state.floaters) f.life -= dt / 1500;
  state.floaters = state.floaters.filter((f) => f.life > 0);
  ctx.fillStyle = '#141b24';
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
  drawBoard(ctx, state, now);
  drawUnits(ctx, state, now);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
