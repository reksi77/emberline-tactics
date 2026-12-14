// Movement: Dijkstra over terrain costs. Rivers block, forests and fords
// cost 2, allies can be passed through but not stopped on, enemies block
// the way entirely. The same search feeds the blue move tiles, the drawn
// path, and the enemy AI, so what you preview is where units can go.

import { terrainAt, mapWidth, mapHeight } from './maps.js';

export function key(x, y) { return x + ',' + y; }
export function manhattan(ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); }

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

// Returns a Map of "x,y" -> {x, y, cost, parent} for every tile the unit can
// end its move on, including its own tile at cost 0.
export function reachableTiles(map, units, unit) {
  const width = mapWidth(map), height = mapHeight(map);
  const best = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, parent: null };
  best.set(key(unit.x, unit.y), start);
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const node = queue.shift();
    if (node.cost > best.get(key(node.x, node.y)).cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = node.x + dx, y = node.y + dy;
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const terrain = terrainAt(map, x, y);
      if (!terrain || terrain.blocked) continue;
      const occupant = unitAt(units, x, y);
      if (occupant && occupant.side !== unit.side) continue; // enemies block
      const cost = node.cost + terrain.cost;
      if (cost > unit.move) continue;
      const known = best.get(key(x, y));
      if (!known || cost < known.cost) {
        const next = { x, y, cost, parent: node };
        best.set(key(x, y), next);
        queue.push(next);
      }
    }
  }
  // Cannot stop on an ally's tile (own start tile is fine).
  for (const [k, node] of best) {
    const occupant = unitAt(units, node.x, node.y);
    if (occupant && occupant !== unit) best.delete(k);
  }
  return best;
}

export function pathTo(reachable, x, y) {
  const path = [];
  let node = reachable.get(key(x, y));
  while (node) { path.unshift({ x: node.x, y: node.y }); node = node.parent; }
  return path;
}

// Tiles a unit could strike from a given position, honouring minimum range
// (an archer cannot shoot the tile beside her) and the hill bonus.
export function attackTiles(map, unit, fromX = unit.x, fromY = unit.y, extraRange = 0) {
  const tiles = [];
  const hill = terrainAt(map, fromX, fromY)?.high ? 1 : 0;
  const max = unit.rangeMax + extraRange + (unit.rangeMax > 1 ? hill : 0);
  for (let y = 0; y < mapHeight(map); y++) {
    for (let x = 0; x < mapWidth(map); x++) {
      const d = manhattan(fromX, fromY, x, y);
      if (d >= unit.rangeMin && d <= max) tiles.push({ x, y });
    }
  }
  return tiles;
}

export function inRange(map, attacker, defender, extraRange = 0) {
  const hill = terrainAt(map, attacker.x, attacker.y)?.high ? 1 : 0;
  const max = attacker.rangeMax + extraRange + (attacker.rangeMax > 1 ? hill : 0);
  const d = manhattan(attacker.x, attacker.y, defender.x, defender.y);
  return d >= attacker.rangeMin && d <= max;
}
