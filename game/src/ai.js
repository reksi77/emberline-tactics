// Enemy AI (and the stand-in hero AI used by the balance simulator).
// For every tile it can reach, it prices every strike it could make from
// there with the same forecast() the player sees: expected damage, a kill
// bonus, extra weight on wounded and marked targets, a taste for cover,
// and a strong dislike of standing on an ember vent. Menders heal, scouts
// and hexers mark, archers volley through cover when it pays.

import { terrainAt } from './maps.js';
import { reachableTiles, manhattan, inRange } from './pathing.js';
import { forecast } from './combat.js';

export function chooseAction(map, units, unit) {
  const foes = units.filter((u) => u.alive && u.side !== unit.side);
  const allies = units.filter((u) => u.alive && u.side === unit.side);
  if (!foes.length) return { kind: 'wait' };

  // Mend the most wounded ally in reach instead of poking for 5 damage —
  // but only when the heal is worth a full turn, or she would top herself
  // up forever while an archer plinks at her.
  if (unit.cls === 'mender') {
    const hurt = allies.filter((a) => a === unit
      ? a.hp / a.maxHp < 0.35
      : a.hp <= a.maxHp - 10 || a.hp / a.maxHp < 0.35)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (hurt) {
      const spot = bestTileToward(map, units, unit, hurt, 2);
      if (spot) return { kind: 'ability', moveTo: spot, targetUid: hurt.uid };
    }
  }

  const reachable = [...reachableTiles(map, units, unit).values()];
  let best = null;
  const homeX = unit.x, homeY = unit.y;
  for (const tile of reachable) {
    unit.x = tile.x; unit.y = tile.y;
    const ground = terrainAt(map, tile.x, tile.y);
    let groundScore = (ground?.cover || 0) * 0.08 + (ground?.def || 0) * 0.7;
    if (ground?.hazard) groundScore -= 9;
    if (ground?.banner && unit.side === 'hero') groundScore += 12;
    for (const foe of foes) {
      const volley = unit.cls === 'archer' || unit.cls === 'ashbow';
      const canVolley = volley && unit.cooldown === 0 &&
        manhattan(tile.x, tile.y, foe.x, foe.y) >= 2 && manhattan(tile.x, tile.y, foe.x, foe.y) <= 4;
      if (!inRange(map, unit, foe) && !canVolley) continue;
      const useVolley = canVolley && (terrainAt(map, foe.x, foe.y)?.cover > 0 || !inRange(map, unit, foe));
      const f = forecast(map, units, unit, foe,
        useVolley ? { ignoreCover: true, damageDelta: -2 } : {});
      let score = (f.hit / 100) * f.damage + groundScore;
      if (f.damage >= foe.hp) score += 14;                    // finish them
      score += (1 - foe.hp / foe.maxHp) * 5;                  // focus the wounded
      if (foe.marked > 0) score += 3;                         // cash in the mark
      if (foe.cls === 'mender') score += 4;                   // kill the healer
      if (foe.cls === 'bannerlord') score += 3;
      if (!best || score > best.score) {
        best = { kind: useVolley ? 'ability' : 'attack', moveTo: { x: tile.x, y: tile.y }, targetUid: foe.uid, score };
      }
    }
    // Marking: scouts and hexers paint the toughest unmarked foe in range 3.
    if (unit.cls === 'scout' || unit.cls === 'hexer') {
      for (const foe of foes) {
        if (foe.marked > 0) continue;
        if (manhattan(tile.x, tile.y, foe.x, foe.y) > 3) continue;
        const score = 7 + foe.maxHp * 0.08 + groundScore;
        if (!best || score > best.score) {
          best = { kind: 'ability', moveTo: { x: tile.x, y: tile.y }, targetUid: foe.uid, score };
        }
      }
    }
  }
  unit.x = homeX; unit.y = homeY;
  if (best) return best;

  // Nobody in reach: advance on the nearest foe, preferring cover, and
  // never end the turn cooking on a vent if there is any choice.
  const target = foes.sort((a, b) =>
    manhattan(unit.x, unit.y, a.x, a.y) - manhattan(unit.x, unit.y, b.x, b.y))[0];
  let bestTile = { x: unit.x, y: unit.y }, bestScore = -Infinity;
  for (const tile of reachable) {
    const ground = terrainAt(map, tile.x, tile.y);
    let score = -manhattan(tile.x, tile.y, target.x, target.y) * 2
      + (ground?.cover || 0) * 0.06 + (ground?.def || 0) * 0.5;
    if (ground?.hazard) score -= 12;
    if (ground?.banner && unit.side === 'hero') score += 12;
    if (score > bestScore) { bestScore = score; bestTile = { x: tile.x, y: tile.y }; }
  }
  return { kind: 'wait', moveTo: bestTile };
}

function bestTileToward(map, units, unit, target, range) {
  let best = null, bestScore = -Infinity;
  for (const tile of reachableTiles(map, units, unit).values()) {
    if (manhattan(tile.x, tile.y, target.x, target.y) > range) continue;
    const ground = terrainAt(map, tile.x, tile.y);
    const score = (ground?.cover || 0) * 0.05 - (ground?.hazard ? 10 : 0);
    if (score > bestScore) { bestScore = score; best = { x: tile.x, y: tile.y }; }
  }
  return best;
}
