// Deterministic screenshot states (?shot=cover|ability|campaign|victory).
// Each one stages a real mid-battle moment with the game's own units so the
// cover shows, in one frame: the grid, blue move tiles, red attack range,
// a path, the damage preview, the turn-order strip, both forces with HP
// bars, and the river/ford/forest/hill/fort terrain. Nothing is faked —
// these are positions the battle can genuinely reach.

export const SHOTS = {
  // Ivo the ember-archer on high ground, Tamsin's mark on the brute in the
  // ford, preview open: the whole tactics loop in one frame.
  cover: {
    mapIndex: 0, round: 3,
    heroPos: { brann: [5, 4], sella: [2, 3], ivo: [2, 5], mira: [3, 5], tamsin: [5, 3] },
    heroHp: { brann: 29, sella: 24, ivo: 23, mira: 21, tamsin: 19 },
    enemyPos: { e1: [7, 3], e2: [7, 4], e3: [10, 2], e4: [9, 6], e5: [4, 4], e6: [10, 5], e7: [9, 1] },
    enemyHp: { e1: 19, e2: 22, e3: 15, e4: 21, e5: 31, e6: 22, e7: 20 },
    marked: ['e5'], current: 'ivo', hover: [4, 4], mode: 'attack', path: [[1, 5], [2, 5]],
    log: ['Tamsin marks the Cinder Brute in the pines.', 'Brann guards the crossing.', 'Ivo, on high ground, draws an ember arrow…'],
  },
  // The combo turn: mark is on, volley preview ignores the forest cover,
  // Mira's shield is up on Brann.
  ability: {
    mapIndex: 0, round: 4,
    heroPos: { brann: [7, 4], sella: [5, 3], ivo: [6, 5], mira: [5, 5], tamsin: [6, 3] },
    heroHp: { brann: 24, sella: 29, ivo: 18, mira: 25, tamsin: 24 },
    heroShield: { brann: 6 },
    enemyPos: { e1: [8, 3], e2: [8, 4], e3: [10, 2], e4: [9, 5], e5: [8, 5], e6: [10, 5], e7: [9, 1] },
    enemyHp: { e1: 12, e2: 20, e3: 21, e4: 14, e5: 22, e6: 22, e7: 26 },
    marked: ['e4'], current: 'ivo', hover: [9, 5], mode: 'ability', path: [[5, 5], [6, 5]],
    log: ['Mira mends Brann (+11, shield 6).', 'Tamsin marks the Ashbow in the pines.', 'Ivo readies a volley over the cover…'],
  },
  // Between maps: the company levels up and the vents await.
  campaign: {
    mapIndex: 0, round: 6, phase: 'campaign',
    heroPos: { brann: [8, 4], sella: [7, 3], ivo: [6, 5], mira: [6, 4], tamsin: [9, 4] },
    heroHp: { brann: 31, sella: 26, ivo: 20, mira: 23, tamsin: 21 },
    enemyPos: {}, enemyHp: {},
    marked: [], current: 'brann',
    log: ['Brann seizes the ford banner!', 'The Ashen host breaks.'],
  },
  // Resolution: banner seized, host routed, stats on the table.
  victory: {
    mapIndex: 0, round: 6, phase: 'victory',
    heroPos: { brann: [10, 4], sella: [8, 3], ivo: [7, 5], mira: [7, 4], tamsin: [9, 3] },
    heroHp: { brann: 27, sella: 22, ivo: 18, mira: 25, tamsin: 16 },
    enemyPos: { e3: [10, 2] }, enemyHp: { e3: 6 },
    marked: [], current: 'brann',
    log: ['Brann plants the Emberline banner.', 'Victory at the Ashen Ford!'],
  },
};
