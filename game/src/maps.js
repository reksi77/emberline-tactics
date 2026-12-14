// The three maps of the Ashen Ford campaign and what each terrain tile does.
// Terrain is the plan: forest hides you but slows you, the hill extends an
// archer's reach, the river only opens at the ford, a fort mends its holder,
// and an ember vent punishes anyone shoved onto it.

export const TERRAIN = {
  '.': { name: 'Ashen grass', cost: 1, cover: 0, def: 0 },
  'r': { name: 'Old road', cost: 1, cover: 0, def: 0 },
  'F': { name: 'Pine forest', cost: 2, cover: 20, def: 1 },
  'H': { name: 'High ground', cost: 2, cover: 0, def: 1, high: true },
  '~': { name: 'River', cost: Infinity, cover: 0, def: 0, blocked: true },
  '=': { name: 'The ford', cost: 2, cover: -10, def: -1 },
  'T': { name: 'Watch fort', cost: 1, cover: 15, def: 2, heals: 4 },
  'V': { name: 'Ember vent', cost: 1, cover: 0, def: 0, hazard: 5 },
  'B': { name: 'Banner stone', cost: 1, cover: 15, def: 2, banner: true },
};

export const MAPS = [
  {
    id: 'ford',
    name: 'Map 1 · The Ashen Ford',
    objective: 'Defeat the Ashen host — or seize the ford banner (gold B)',
    intro: 'The host holds the far bank. Cross at the ford, or shoot them off it.',
    rows: [
      '..FF...~..F.',
      '.F.HH..~.FT.',
      '....F..~..F.',
      '.rr....=..H.',
      '...FF.r=..B.',
      '..H...r~.FF.',
      '.F..FF.~..T.',
      '....H..~....',
    ],
    heroes: [[1, 3], [0, 4], [1, 5], [0, 3], [2, 4]],
    enemies: [
      { id: 'e1', name: 'Ashblade', cls: 'ashblade', x: 8, y: 3 },
      { id: 'e2', name: 'Ashblade', cls: 'ashblade', x: 8, y: 4 },
      { id: 'e3', name: 'Ashbow', cls: 'ashbow', x: 10, y: 2 },
      { id: 'e4', name: 'Ashbow', cls: 'ashbow', x: 9, y: 6 },
      { id: 'e5', name: 'Cinder Brute', cls: 'brute', x: 9, y: 4 },
      { id: 'e6', name: 'Smoke Hexer', cls: 'hexer', x: 10, y: 5 },
      { id: 'e7', name: 'Warg-Rider', cls: 'warg', x: 11, y: 1 },
    ],
    seize: true,
  },
  {
    id: 'vents',
    name: 'Map 2 · The Ember Vents',
    objective: 'Rout the Ashen host among the vents — shoves burn here',
    intro: 'The ground breathes fire. Sella\'s shove is a weapon on this field.',
    rows: [
      '.FF..V...FF.',
      '..H....V..H.',
      '.F..VV....F.',
      '....F..T....',
      '..V....F..V.',
      '.H...VV...H.',
      '..FF....FF..',
      '....V..V....',
    ],
    heroes: [[1, 3], [0, 4], [1, 5], [0, 3], [2, 4]],
    enemies: [
      { id: 'e1', name: 'Ashblade', cls: 'ashblade', x: 8, y: 3 },
      { id: 'e2', name: 'Warg-Rider', cls: 'warg', x: 9, y: 2 },
      { id: 'e3', name: 'Ashbow', cls: 'ashbow', x: 10, y: 4 },
      { id: 'e4', name: 'Cinder Brute', cls: 'brute', x: 8, y: 5 },
      { id: 'e5', name: 'Smoke Hexer', cls: 'hexer', x: 10, y: 6 },
      { id: 'e6', name: 'Ashblade', cls: 'ashblade', x: 9, y: 6 },
      { id: 'e7', name: 'Warg-Rider', cls: 'warg', x: 11, y: 5 },
    ],
    seize: false,
  },
  {
    id: 'keep',
    name: 'Map 3 · Bannerkeep',
    objective: 'Fell Bannerlord Vex — or take his banner stone (gold B)',
    intro: 'Vex waits on the banner stone. Mark him, then bring every bow to bear.',
    rows: [
      '..F..TT..F..',
      '.H...BB...H.',
      '..FF.TT.FF..',
      '....F..F....',
      '.rr......rr.',
      '..F..HH..F..',
      '.H...FF...H.',
      '....F..F....',
    ],
    heroes: [[4, 6], [3, 7], [5, 7], [6, 7], [7, 6]],
    enemies: [
      { id: 'vex', name: 'Vex', cls: 'bannerlord', x: 6, y: 1 },
      { id: 'e1', name: 'Ashblade', cls: 'ashblade', x: 5, y: 1 },
      { id: 'e2', name: 'Ashblade', cls: 'ashblade', x: 7, y: 2 },
      { id: 'e3', name: 'Ashbow', cls: 'ashbow', x: 4, y: 1 },
      { id: 'e4', name: 'Ashbow', cls: 'ashbow', x: 8, y: 1 },
      { id: 'e5', name: 'Cinder Brute', cls: 'brute', x: 6, y: 3 },
      { id: 'e6', name: 'Smoke Hexer', cls: 'hexer', x: 9, y: 3 },
      { id: 'e7', name: 'Warg-Rider', cls: 'warg', x: 2, y: 3 },
    ],
    seize: true,
    enemyLevel: 2,
  },
];

export function terrainAt(map, x, y) {
  if (y < 0 || y >= map.rows.length || x < 0 || x >= map.rows[0].length) return null;
  return TERRAIN[map.rows[y][x]];
}

export function tileChar(map, x, y) { return map.rows[y][x]; }

export function mapWidth(map) { return map.rows[0].length; }
export function mapHeight(map) { return map.rows.length; }
