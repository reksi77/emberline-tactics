// Combat maths, in one place. The preview panel and the actual resolution
// both call forecast(), so the numbers you are shown before confirming are
// exactly the numbers the dice roll against. Every modifier carries a
// human reason, which is also what the miss floater prints.

import { terrainAt } from './maps.js';
import { manhattan, unitAt } from './pathing.js';

// Is an ally of the attacker standing on the far side of the defender?
// That is a flank: +15% hit, +2 damage.
export function isFlanking(units, attacker, defender) {
  const dx = Math.sign(defender.x - attacker.x);
  const dy = Math.sign(defender.y - attacker.y);
  if (dx === 0 && dy === 0) return false;
  const beyond = unitAt(units, defender.x + dx, defender.y + dy);
  return Boolean(beyond && beyond.side === attacker.side && beyond !== attacker);
}

// A braced shield-bearer (or bannerlord) beside the defender soaks 4 damage.
export function guardReduction(units, defender) {
  for (const u of units) {
    if (!u.alive || u === defender || u.side !== defender.side) continue;
    if ((u.cls === 'shield' || u.cls === 'bannerlord') && manhattan(u.x, u.y, defender.x, defender.y) === 1) {
      return { amount: 4, by: u.name };
    }
  }
  return null;
}

export function forecast(map, units, attacker, defender, options = {}) {
  const reasons = [];
  let hit = 85;
  const atkTerrain = terrainAt(map, attacker.x, attacker.y);
  const defTerrain = terrainAt(map, defender.x, defender.y);

  if (atkTerrain?.high) { hit += 10; reasons.push('high ground +10% hit'); }
  if (defTerrain && defTerrain.cover !== 0 && !options.ignoreCover) {
    hit -= defTerrain.cover;
    if (defTerrain.cover > 0) reasons.push(`${defTerrain.name.toLowerCase()} cover -${defTerrain.cover}% hit${defTerrain.def ? `, -${defTerrain.def} dmg taken` : ''}`);
    else reasons.push(`exposed in the ford +${-defTerrain.cover}% hit`);
  }
  if (options.ignoreCover && defTerrain?.cover > 0) reasons.push('volley arcs over cover');
  if (defender.marked > 0) { hit += 20; reasons.push('marked +20% hit, +2 dmg'); }
  const flank = isFlanking(units, attacker, defender);
  if (flank) { hit += 15; reasons.push('flanking +15% hit, +2 dmg'); }
  hit = Math.max(15, Math.min(100, hit));

  let damage = attacker.atk - defender.def - (defTerrain?.def || 0);
  if (defender.marked > 0) damage += 2;
  if (flank) damage += 2;
  if (options.damageDelta) damage += options.damageDelta;
  const guard = guardReduction(units, defender);
  if (guard) { damage -= guard.amount; reasons.push(`${guard.by} guards -${guard.amount} dmg`); }
  if (defender.braced) { damage -= 4; reasons.push('braced -4 dmg'); }
  if (defTerrain?.def && !(defTerrain.cover > 0 && !options.ignoreCover)) {
    reasons.push(`${defTerrain.name.toLowerCase()} ${defTerrain.def > 0 ? '-' : '+'}${Math.abs(defTerrain.def)} dmg taken`);
  }
  damage = Math.max(1, damage);

  return {
    hit,
    damageMin: Math.max(1, damage - 2),
    damageMax: damage + 2,
    damage,
    flank,
    reasons,
    coverName: defTerrain && defTerrain.cover > 0 ? defTerrain.name : null,
  };
}

// Resolve one strike. Returns a report the UI turns into floaters and log
// lines; a miss always says why it missed.
export function resolveStrike(map, units, attacker, defender, rng, options = {}) {
  const f = forecast(map, units, attacker, defender, options);
  const roll = rng.next() * 100;
  if (roll >= f.hit) {
    const why = f.coverName ? `Missed — ${f.coverName.toLowerCase()} cover`
      : defender.marked > 0 ? 'Missed — even marked, he slipped it'
      : 'Missed — the blow went wide';
    return { hit: false, damage: 0, forecast: f, why };
  }
  let damage = rng.int(f.damageMin, f.damageMax);
  let shieldAbsorbed = 0;
  if (defender.shield > 0) {
    shieldAbsorbed = Math.min(defender.shield, damage);
    defender.shield -= shieldAbsorbed;
    damage -= shieldAbsorbed;
  }
  defender.hp -= damage;
  defender.flash = 1;
  const killed = defender.hp <= 0;
  if (killed) { defender.hp = 0; defender.alive = false; defender.fade = 1; }
  return { hit: true, damage, shieldAbsorbed, killed, forecast: f, why: '' };
}

export function applyHeal(target, amount) {
  const healed = Math.min(amount, target.maxHp - target.hp);
  target.hp += healed;
  return healed;
}
