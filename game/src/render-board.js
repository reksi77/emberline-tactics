// Board rendering: terrain tiles with their own little landscapes (pine
// stands, a waved river, battlement forts, glowing vents), then the
// tactical overlays. Move tiles are translucent blue, attack tiles are red
// corner brackets only — the overlay must never hide the board under it.

import { tileChar } from './maps.js';

export const LAYOUT = {
  width: 1280, height: 720,
  boardX: 12, boardY: 62, tile: 81,
  panelX: 992, panelW: 276,
  topH: 56,
};

export function tileCenter(x, y) {
  return {
    cx: LAYOUT.boardX + x * LAYOUT.tile + LAYOUT.tile / 2,
    cy: LAYOUT.boardY + y * LAYOUT.tile + LAYOUT.tile / 2,
  };
}

export function tileAtPixel(px, py) {
  const x = Math.floor((px - LAYOUT.boardX) / LAYOUT.tile);
  const y = Math.floor((py - LAYOUT.boardY) / LAYOUT.tile);
  return { x, y };
}

// Deterministic speckle so a tile looks the same every frame.
function hash(x, y, n) {
  let h = (x * 374761393 + y * 668265263 + n * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return ((h * 1274126177) >>> 0) / 4294967296;
}

const TILE_FILL = {
  '.': ['#9db56a', '#93a95f'], 'r': ['#c9b083', '#bda678'],
  'F': ['#6f9455', '#648a4c'], 'H': ['#b3a06b', '#a8945f'],
  '~': ['#3f7fae', '#38749f'], '=': ['#7fa8b8', '#739cab'],
  'T': ['#a89a7d', '#9c8e71'], 'V': ['#5a4a44', '#51423d'],
  'B': ['#b8a06a', '#ab945e'],
};

function drawTerrain(ctx, ch, px, py, x, y, time) {
  const t = LAYOUT.tile;
  const [a, b] = TILE_FILL[ch] || TILE_FILL['.'];
  ctx.fillStyle = (x + y) % 2 ? a : b;
  ctx.fillRect(px, py, t, t);
  // speckle
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(px + 6 + hash(x, y, i) * (t - 12), py + 6 + hash(y, x, i + 9) * (t - 12), 3, 3);
  }
  ctx.save();
  ctx.translate(px, py);
  if (ch === 'F') {
    for (const [ox, oy, s] of [[20, 52, 1], [44, 40, 1.25], [62, 58, 0.9], [34, 66, 0.8]]) {
      ctx.fillStyle = '#5a3d24';
      ctx.fillRect(ox - 2, oy, 4, 9);
      ctx.fillStyle = '#2e5d3a';
      for (let i = 0; i < 3; i++) {
        const w = (22 - i * 5) * s, top = oy - 26 * s + i * 9 * s;
        ctx.beginPath();
        ctx.moveTo(ox - w / 2, top + 14 * s); ctx.lineTo(ox, top); ctx.lineTo(ox + w / 2, top + 14 * s);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(ox - 3, oy - 18 * s, 3, 0, 7); ctx.fill();
    }
  } else if (ch === '~' || ch === '=') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2.5;
    for (let row = 0; row < 3; row++) {
      ctx.beginPath();
      const yy = 18 + row * 24 + Math.sin(time / 700 + x + row) * 2;
      for (let i = 0; i <= 4; i++) {
        const xx = 6 + i * 17;
        const wave = Math.sin(i * 1.6 + time / 500 + y) * 3;
        i === 0 ? ctx.moveTo(xx, yy + wave) : ctx.lineTo(xx, yy + wave);
      }
      ctx.stroke();
    }
    if (ch === '=') { // stepping stones of the ford
      ctx.fillStyle = '#8d8577';
      for (const [ox, oy, r] of [[18, 24, 10], [42, 42, 12], [64, 26, 9], [30, 64, 9], [60, 62, 10]]) {
        ctx.beginPath(); ctx.ellipse(ox, oy, r, r * 0.62, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#a39a89';
        ctx.beginPath(); ctx.ellipse(ox - 2, oy - 2, r * 0.6, r * 0.36, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#8d8577';
      }
    }
  } else if (ch === 'H') {
    ctx.strokeStyle = 'rgba(90,70,35,0.55)';
    ctx.lineWidth = 3;
    for (const r of [30, 20, 10]) {
      ctx.beginPath(); ctx.ellipse(40, 48, r, r * 0.55, 0, Math.PI, 0); ctx.stroke();
    }
    ctx.fillStyle = '#8a7a52';
    ctx.beginPath(); ctx.moveTo(18, 58); ctx.lineTo(40, 22); ctx.lineTo(64, 58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath(); ctx.moveTo(33, 34); ctx.lineTo(40, 22); ctx.lineTo(48, 34); ctx.lineTo(42, 38); ctx.lineTo(38, 35);
    ctx.closePath(); ctx.fill();
  } else if (ch === 'T' || ch === 'B') {
    ctx.fillStyle = '#7d7264';
    ctx.fillRect(12, 30, 57, 38);
    ctx.fillStyle = '#948a78';
    ctx.fillRect(12, 30, 57, 8);
    for (let i = 0; i < 4; i++) ctx.fillRect(13 + i * 15, 20, 9, 12);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 3; i++) ctx.fillRect(16, 44 + i * 8, 49, 2);
    ctx.fillStyle = '#4c4438';
    ctx.fillRect(34, 48, 13, 20);
    if (ch === 'B') {
      const wave = Math.sin(time / 350) * 3;
      ctx.strokeStyle = '#3d3125'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(40, 66); ctx.lineTo(40, 4); ctx.stroke();
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.moveTo(40, 5); ctx.lineTo(72, 12 + wave); ctx.lineTo(40, 24);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7a4d12';
      ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('B', 50, 19 + wave / 2);
    } else {
      ctx.fillStyle = '#31556e';
      ctx.beginPath(); ctx.moveTo(40, 20); ctx.lineTo(58, 25); ctx.lineTo(40, 32); ctx.closePath(); ctx.fill();
    }
  } else if (ch === 'V') {
    const glow = 0.65 + Math.sin(time / 300 + x * 2 + y) * 0.25;
    ctx.strokeStyle = `rgba(255,${Math.floor(110 * glow)},40,${glow})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(8, 62); ctx.lineTo(28, 44); ctx.lineTo(40, 52); ctx.lineTo(58, 30); ctx.lineTo(74, 36);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(24, 74); ctx.lineTo(42, 54); ctx.lineTo(62, 62);
    ctx.stroke();
    ctx.fillStyle = `rgba(255,160,60,${glow})`;
    ctx.beginPath(); ctx.ellipse(41, 50, 9, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(60,50,48,0.9)';
    for (const [ox, oy, r] of [[16, 20, 8], [64, 16, 7], [70, 66, 8]]) {
      ctx.beginPath(); ctx.ellipse(ox, oy, r, r * 0.7, 0, 0, 7); ctx.fill();
    }
  } else if (ch === 'r') {
    ctx.fillStyle = 'rgba(120,95,60,0.5)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(12 + hash(x, y, i + 20) * 56, 12 + hash(y, x, i + 30) * 56, 6, 4, 0, 0, 7);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawBoard(ctx, state, time) {
  const { map } = state;
  const t = LAYOUT.tile;
  // frame
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(LAYOUT.boardX - 5, LAYOUT.boardY - 5, map.rows[0].length * t + 10, map.rows.length * t + 10);
  for (let y = 0; y < map.rows.length; y++) {
    for (let x = 0; x < map.rows[0].length; x++) {
      drawTerrain(ctx, tileChar(map, x, y), LAYOUT.boardX + x * t, LAYOUT.boardY + y * t, x, y, time);
    }
  }
  // grid
  ctx.strokeStyle = 'rgba(30,40,25,0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= map.rows[0].length; x++) {
    ctx.moveTo(LAYOUT.boardX + x * t, LAYOUT.boardY);
    ctx.lineTo(LAYOUT.boardX + x * t, LAYOUT.boardY + map.rows.length * t);
  }
  for (let y = 0; y <= map.rows.length; y++) {
    ctx.moveTo(LAYOUT.boardX, LAYOUT.boardY + y * t);
    ctx.lineTo(LAYOUT.boardX + map.rows[0].length * t, LAYOUT.boardY + y * t);
  }
  ctx.stroke();

  // blue move range
  if (state.reachable && state.phase === 'battle') {
    for (const node of state.reachable.values()) {
      const px = LAYOUT.boardX + node.x * t, py = LAYOUT.boardY + node.y * t;
      ctx.fillStyle = 'rgba(64,140,255,0.17)';
      ctx.fillRect(px + 2, py + 2, t - 4, t - 4);
      ctx.strokeStyle = 'rgba(140,200,255,0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2, py + 2, t - 4, t - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(px + t / 2, py + t / 2, 3.5, 0, 7); ctx.fill();
    }
  }
  // red attack brackets / purple ability brackets: corners only, board stays visible
  const bracket = (tiles, color) => {
    ctx.strokeStyle = color; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (const tile of tiles) {
      const px = LAYOUT.boardX + tile.x * t + 4, py = LAYOUT.boardY + tile.y * t + 4, s = t - 8, c = 12;
      ctx.beginPath();
      ctx.moveTo(px, py + c); ctx.lineTo(px, py); ctx.lineTo(px + c, py);
      ctx.moveTo(px + s - c, py); ctx.lineTo(px + s, py); ctx.lineTo(px + s, py + c);
      ctx.moveTo(px + s, py + s - c); ctx.lineTo(px + s, py + s); ctx.lineTo(px + s - c, py + s);
      ctx.moveTo(px + c, py + s); ctx.lineTo(px, py + s); ctx.lineTo(px, py + s - c);
      ctx.stroke();
    }
  };
  if (state.phase === 'battle' && state.attackTiles?.length) bracket(state.attackTiles, 'rgba(235,60,50,0.95)');
  if (state.phase === 'battle' && state.abilityTiles?.length) bracket(state.abilityTiles, 'rgba(190,110,255,0.95)');

  // hover tile
  if (state.hover && state.phase === 'battle') {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3;
    ctx.strokeRect(LAYOUT.boardX + state.hover.x * t + 1.5, LAYOUT.boardY + state.hover.y * t + 1.5, t - 3, t - 3);
  }
  // path preview: dotted route with an arrowhead at the destination
  if (state.pathPreview?.length > 1) {
    ctx.strokeStyle = '#ffe27a'; ctx.fillStyle = '#ffe27a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.setLineDash([2, 9]);
    ctx.beginPath();
    state.pathPreview.forEach((p, i) => {
      const { cx, cy } = tileCenter(p.x, p.y);
      i === 0 ? ctx.moveTo(cx, cy) : ctx.lineTo(cx, cy);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    const last = state.pathPreview[state.pathPreview.length - 1];
    const prev = state.pathPreview[state.pathPreview.length - 2];
    const a = tileCenter(prev.x, prev.y), b = tileCenter(last.x, last.y);
    const ang = Math.atan2(b.cy - a.cy, b.cx - a.cx);
    ctx.beginPath();
    ctx.moveTo(b.cx + Math.cos(ang) * 12, b.cy + Math.sin(ang) * 12);
    ctx.lineTo(b.cx + Math.cos(ang + 2.5) * 11, b.cy + Math.sin(ang + 2.5) * 11);
    ctx.lineTo(b.cx + Math.cos(ang - 2.5) * 11, b.cy + Math.sin(ang - 2.5) * 11);
    ctx.closePath(); ctx.fill();
  }
  // selected ring
  if (state.selected?.alive) {
    const { cx, cy } = tileCenter(state.selected.x, state.selected.y);
    const pulse = 30 + Math.sin(time / 220) * 2.5;
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(cx, cy + 24, pulse, pulse * 0.42, 0, 0, 7); ctx.stroke();
  }
  // current-turn marker chevron
  const current = state.units.find((u) => u.uid === state.currentUid && u.alive);
  if (current && state.phase === 'battle') {
    const { cx, cy } = tileCenter(current.x, current.y);
    const bob = Math.sin(time / 260) * 3;
    ctx.fillStyle = current.side === 'hero' ? '#ffd166' : '#ff7a5c';
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 46 + bob); ctx.lineTo(cx + 9, cy - 46 + bob); ctx.lineTo(cx, cy - 34 + bob);
    ctx.closePath(); ctx.fill();
  }
}
