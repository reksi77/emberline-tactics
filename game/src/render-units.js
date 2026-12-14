// Unit figures: every class is drawn from its silhouette first — kite
// shield, horse, bow arc, staff-and-droplet, crouched hood, horned helm,
// huge brute torso, tall hexer hat, wolf, banner pole — so the board reads
// at a glance even shrunk. Heroes face right, the Ashen host faces left.

import { classOf } from './units.js';
import { tileCenter } from './render-board.js';

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function head(ctx, x, y, r, skin = '#e8b98d') {
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}

// Draw one figure centred at (cx, cyFeet). s scales the ~64px-tall figure.
export function drawFigure(ctx, unit, cx, cyFeet, s = 1) {
  const cls = classOf(unit);
  const dir = unit.side === 'hero' ? 1 : -1;
  ctx.save();
  ctx.translate(cx, cyFeet);
  ctx.scale(dir * s, s);
  if (unit.flash > 0) ctx.globalAlpha = 0.55 + unit.flash * 0.45;
  const C = cls.color, T = cls.trim, dark = 'rgba(0,0,0,0.35)';

  // shadow
  ctx.fillStyle = 'rgba(20,30,15,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 2, 24, 7, 0, 0, 7); ctx.fill();

  const legs = (spread = 8, color = '#3c3630') => {
    limb(ctx, -3, -22, -spread, 0, 7, color);
    limb(ctx, 4, -22, spread + 2, 0, 7, color);
  };
  const torso = (w = 13, top = -46, color = C) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-w, -20); ctx.lineTo(-w + 2, top); ctx.lineTo(w - 2, top); ctx.lineTo(w, -20);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = T; ctx.fillRect(-w + 2, -27, (w - 2) * 2, 4); // belt/sash
  };

  switch (unit.cls) {
    case 'shield': case 'ashblade': {
      legs(9); torso(12);
      head(ctx, -2, -54, 8);
      // helmet with plume (hero) or horns (ashblade)
      ctx.fillStyle = unit.cls === 'shield' ? '#9fb6c4' : '#4c423e';
      ctx.beginPath(); ctx.arc(-2, -56, 9, Math.PI, 0); ctx.fill();
      ctx.fillRect(-11, -57, 18, 3);
      if (unit.cls === 'shield') {
        ctx.fillStyle = T;
        ctx.beginPath(); ctx.ellipse(-4, -68, 10, 4, -0.4, 0, 7); ctx.fill();
      } else {
        ctx.strokeStyle = '#d8cbb8'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(-10, -58); ctx.quadraticCurveTo(-18, -66, -15, -72); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(6, -58); ctx.quadraticCurveTo(13, -66, 11, -72); ctx.stroke();
      }
      // the great kite shield, front and centre
      ctx.fillStyle = C;
      ctx.beginPath();
      ctx.moveTo(4, -52); ctx.lineTo(24, -48); ctx.lineTo(23, -22); ctx.lineTo(13, -6); ctx.lineTo(4, -20);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = T; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = T;
      ctx.beginPath(); ctx.arc(14, -34, 5, 0, 7); ctx.fill();
      // sword arm behind
      limb(ctx, -8, -42, -18, -30, 6, C);
      limb(ctx, -18, -30, -27, -44, 3.5, '#cfd8dc');
      break;
    }
    case 'rider': case 'warg': {
      const beast = unit.cls === 'rider' ? '#8a6a4a' : '#5d564e';
      // mount body, neck, head, tail, legs
      ctx.fillStyle = beast;
      ctx.beginPath(); ctx.ellipse(0, -26, 27, 13, 0, 0, 7); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(16, -34); ctx.lineTo(30, -50); ctx.lineTo(38, -46); ctx.lineTo(28, -28);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(36, -47, 9, 5.5, 0.5, 0, 7); ctx.fill(); // head
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(39, -49, 1.8, 0, 7); ctx.fill(); // eye
      if (unit.cls === 'warg') { // fangs + ears
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.moveTo(42, -43); ctx.lineTo(44, -38); ctx.lineTo(40, -42); ctx.closePath(); ctx.fill();
        ctx.fillStyle = beast;
        ctx.beginPath(); ctx.moveTo(28, -54); ctx.lineTo(31, -62); ctx.lineTo(34, -54); ctx.closePath(); ctx.fill();
      } else { // mane
        ctx.strokeStyle = '#4c3826'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(18, -36); ctx.quadraticCurveTo(24, -50, 31, -54); ctx.stroke();
      }
      ctx.strokeStyle = beast; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-25, -30); ctx.quadraticCurveTo(-36, -20, -33, -6); ctx.stroke();
      for (const lx of [-18, -10, 12, 20]) limb(ctx, lx, -16, lx + (lx > 0 ? 3 : -3), 0, 6, beast);
      // saddle + rider
      ctx.fillStyle = T; ctx.fillRect(-11, -42, 22, 7);
      limb(ctx, -2, -40, 6, -26, 7, '#3c3630');
      torso(10, -64); // rider torso sits higher (drawn over mount)
      head(ctx, 0, -71, 7.5);
      ctx.fillStyle = C;
      ctx.beginPath(); ctx.arc(0, -73, 8.5, Math.PI, 0); ctx.fill(); // helm/hood
      // couched spear
      limb(ctx, 4, -56, 40, -48, 3.5, '#7a5a38');
      ctx.fillStyle = '#cfd8dc';
      ctx.beginPath(); ctx.moveTo(40, -51); ctx.lineTo(50, -47); ctx.lineTo(40, -44); ctx.closePath(); ctx.fill();
      break;
    }
    case 'archer': case 'ashbow': {
      legs(10); torso(11);
      head(ctx, -1, -54, 8);
      ctx.fillStyle = C; // hood
      ctx.beginPath(); ctx.arc(-2, -55, 10, Math.PI * 0.85, Math.PI * 2.05); ctx.lineTo(4, -46); ctx.lineTo(-10, -46);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = T; ctx.fillRect(-12, -50, 5, 16); // quiver
      // great bow arc, drawn and ready
      ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(14, -38, 24, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.6;
      const bx = 14 + Math.cos(1.25) * 24, by = Math.sin(1.25) * 24;
      ctx.beginPath(); ctx.moveTo(bx, -38 - by); ctx.lineTo(2, -38); ctx.lineTo(bx, -38 + by); ctx.stroke();
      limb(ctx, 0, -38, 30, -38, 2.5, '#e8dcc0'); // arrow
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath(); ctx.arc(31, -38, 3.6, 0, 7); ctx.fill(); // ember tip
      limb(ctx, 2, -44, 16, -38, 6, C);
      break;
    }
    case 'mender': {
      // long robe, staff with a tide droplet
      ctx.fillStyle = C;
      ctx.beginPath();
      ctx.moveTo(-15, 0); ctx.lineTo(-8, -46); ctx.lineTo(8, -46); ctx.lineTo(15, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = T; ctx.fillRect(-9, -30, 18, 4);
      head(ctx, 0, -54, 8);
      ctx.fillStyle = '#5a4632';
      ctx.beginPath(); ctx.arc(0, -57, 8.5, Math.PI, 0); ctx.fill(); // hair
      limb(ctx, 12, 0, 15, -62, 4, '#7a5a38'); // staff
      ctx.fillStyle = '#7fd4ff';
      ctx.beginPath();
      ctx.moveTo(15, -76); ctx.quadraticCurveTo(23, -63, 15, -58); ctx.quadraticCurveTo(7, -63, 15, -76);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.arc(12.5, -65, 2.2, 0, 7); ctx.fill();
      limb(ctx, 4, -42, 13, -48, 6, C);
      break;
    }
    case 'scout': {
      // crouched low, hood, cloak, twin daggers
      ctx.fillStyle = 'rgba(40,55,30,0.85)';
      ctx.beginPath();
      ctx.moveTo(-6, -44); ctx.quadraticCurveTo(-26, -30, -22, -2); ctx.lineTo(-6, -6);
      ctx.closePath(); ctx.fill(); // cloak
      limb(ctx, -2, -18, -12, 0, 7, '#3c3630');
      limb(ctx, 4, -18, 13, -2, 7, '#3c3630');
      torso(11, -42);
      head(ctx, 3, -50, 7.5);
      ctx.fillStyle = C;
      ctx.beginPath(); ctx.arc(2, -51, 9.5, Math.PI * 0.8, Math.PI * 2.1); ctx.lineTo(9, -42); ctx.lineTo(-6, -42);
      ctx.closePath(); ctx.fill();
      limb(ctx, 8, -36, 19, -28, 6, C);
      limb(ctx, 19, -28, 28, -34, 3, '#cfd8dc'); // dagger
      limb(ctx, -6, -34, -15, -24, 6, C);
      limb(ctx, -15, -24, -22, -30, 3, '#cfd8dc');
      break;
    }
    case 'brute': {
      legs(13, '#33291f');
      // huge torso, tiny head, tree-trunk club
      ctx.fillStyle = C;
      ctx.beginPath();
      ctx.moveTo(-20, -16); ctx.lineTo(-17, -52); ctx.lineTo(17, -52); ctx.lineTo(20, -16);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = T; ctx.fillRect(-17, -30, 34, 6);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.ellipse(0, -42, 11, 8, 0, 0, 7); ctx.fill(); // chest plate shadow
      head(ctx, 0, -59, 7);
      ctx.fillStyle = '#2e2a26';
      ctx.fillRect(-8, -66, 16, 5); // brow helm
      limb(ctx, -16, -48, -27, -30, 10, C);
      limb(ctx, 16, -48, 26, -34, 10, C);
      limb(ctx, 26, -34, 36, -58, 7, '#6b4a2c'); // club
      ctx.fillStyle = '#7d5836';
      ctx.beginPath(); ctx.ellipse(38, -62, 8, 11, 0.5, 0, 7); ctx.fill();
      break;
    }
    case 'hexer': {
      ctx.fillStyle = C;
      ctx.beginPath();
      ctx.moveTo(-14, 0); ctx.lineTo(-7, -44); ctx.lineTo(7, -44); ctx.lineTo(14, 0);
      ctx.closePath(); ctx.fill();
      head(ctx, 0, -50, 7.5, '#d9c8b8');
      // tall crooked hat
      ctx.fillStyle = '#372a55';
      ctx.beginPath();
      ctx.moveTo(-11, -54); ctx.lineTo(2, -84); ctx.lineTo(8, -70); ctx.lineTo(12, -54);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(-14, -56, 28, 4);
      limb(ctx, 11, -2, 14, -58, 4, '#4c3a2c');
      ctx.fillStyle = '#c39bff';
      ctx.beginPath(); ctx.arc(14, -64, 7, 0, 7); ctx.fill(); // smoke orb
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(11.5, -67, 2.4, 0, 7); ctx.fill();
      break;
    }
    case 'bannerlord': {
      // cape, crowned helm, and the banner itself on his back
      ctx.fillStyle = '#3d1420';
      ctx.beginPath();
      ctx.moveTo(-4, -50); ctx.quadraticCurveTo(-26, -34, -20, 0); ctx.lineTo(-4, -4);
      ctx.closePath(); ctx.fill();
      limb(ctx, -10, -2, -10, -78, 4, '#3d3125'); // banner pole
      const wave = Math.sin(performance.now() / 350) * 2;
      ctx.fillStyle = '#8c2434';
      ctx.beginPath();
      ctx.moveTo(-10, -78); ctx.lineTo(-38, -71 + wave); ctx.lineTo(-10, -60);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = T;
      ctx.beginPath(); ctx.arc(-19, -69 + wave / 2, 4, 0, 7); ctx.fill();
      legs(10); torso(13, -48);
      head(ctx, 0, -56, 8);
      ctx.fillStyle = '#6e6258';
      ctx.beginPath(); ctx.arc(0, -58, 9, Math.PI, 0); ctx.fill();
      ctx.fillStyle = T; // crown spikes
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 6 - 2.5, -65); ctx.lineTo(i * 6, -74); ctx.lineTo(i * 6 + 2.5, -65);
        ctx.closePath(); ctx.fill();
      }
      limb(ctx, 8, -44, 20, -32, 7, C);
      limb(ctx, 20, -32, 31, -50, 4, '#cfd8dc'); // greatsword
      break;
    }
    default: {
      legs(); torso(); head(ctx, 0, -54, 8);
    }
  }
  if (unit.flash > 0) {
    ctx.globalAlpha = unit.flash * 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -34, 22, 36, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}

export function drawUnits(ctx, state, time) {
  const sorted = [...state.units].sort((a, b) => a.y - b.y);
  for (const unit of sorted) {
    if (!unit.alive && unit.fade <= 0) continue;
    const { cx, cy } = tileCenter(unit.x, unit.y);
    const bob = unit.alive && unit.uid === state.currentUid ? Math.sin(time / 280) * 2 : 0;
    ctx.save();
    if (!unit.alive) ctx.globalAlpha = Math.max(0, unit.fade);
    if (unit.acted && unit.alive && state.phase === 'battle') ctx.globalAlpha = 0.72;
    drawFigure(ctx, unit, cx, cy + 30 + bob, unit.cls === 'brute' || unit.cls === 'bannerlord' ? 1.08 : 0.98);
    ctx.restore();
    if (!unit.alive) continue;

    // HP bar with shield segment
    const w = 52, px = cx - w / 2, py = cy - 44;
    ctx.fillStyle = 'rgba(15,20,15,0.78)';
    ctx.fillRect(px - 1.5, py - 1.5, w + 3, 9);
    const frac = unit.hp / unit.maxHp;
    ctx.fillStyle = unit.side === 'hero' ? (frac > 0.35 ? '#57c84c' : '#e8b13c') : (frac > 0.35 ? '#e0533a' : '#f08a3c');
    ctx.fillRect(px, py, w * frac, 6);
    if (unit.shield > 0) {
      ctx.fillStyle = '#7fd4ff';
      ctx.fillRect(px + w * frac, py, Math.min(w * (unit.shield / unit.maxHp), w * (1 - frac)), 6);
    }
    // name plate
    ctx.font = 'bold 12.5px Verdana, sans-serif';
    ctx.textAlign = 'center';
    const label = unit.level > 1 && unit.side === 'hero' ? `${unit.name} Lv${unit.level}` : unit.name;
    const tw = ctx.measureText(label).width + 12;
    ctx.fillStyle = unit.side === 'hero' ? 'rgba(24,52,74,0.88)' : 'rgba(74,26,22,0.88)';
    ctx.beginPath(); ctx.roundRect(cx - tw / 2, cy + 31, tw, 16, 5); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(label, cx, cy + 43);
    // marked crosshair
    if (unit.marked > 0) {
      ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(cx + 26, cy - 34, 8, 0, 7); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 26, cy - 46); ctx.lineTo(cx + 26, cy - 40);
      ctx.moveTo(cx + 26, cy - 28); ctx.lineTo(cx + 26, cy - 22);
      ctx.moveTo(cx + 14, cy - 34); ctx.lineTo(cx + 20, cy - 34);
      ctx.moveTo(cx + 32, cy - 34); ctx.lineTo(cx + 38, cy - 34);
      ctx.stroke();
    }
    if (unit.braced) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 13px Verdana, sans-serif';
      ctx.fillText('⛨', cx - 27, cy - 28);
    }
  }
  // floating combat text: damage, heals, and why a shot missed
  for (const f of state.floaters) {
    const { cx, cy } = tileCenter(f.x, f.y);
    const rise = (1 - f.life) * 42;
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    ctx.font = `bold ${f.big ? 25 : 17}px Verdana, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,15,10,0.85)';
    ctx.strokeText(f.text, cx, cy - 52 - rise);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, cx, cy - 52 - rise);
    ctx.restore();
  }
}
