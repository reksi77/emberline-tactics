// Unit classes and the named squads. Each class has one silhouette, one
// weapon reach, and one ability that is meant to combine with the others:
// the scout marks, the archer cashes the mark in, the shield-bearer guards
// whoever stands beside her, the rider shoves people into bad ground, and
// the mender keeps the line standing.

export const CLASSES = {
  shield: {
    title: 'Shield-Bearer', move: 4, hp: 36, atk: 9, def: 5, spd: 5,
    rangeMin: 1, rangeMax: 1, ability: 'Brace',
    abilityText: 'Brace: +4 DEF until her next turn; adjacent allies take 4 less damage.',
    color: '#3e7cb1', trim: '#ffd166',
  },
  rider: {
    title: 'Spear-Rider', move: 6, hp: 29, atk: 11, def: 2, spd: 8,
    rangeMin: 1, rangeMax: 1, ability: 'Shove',
    abilityText: 'Shove: push an adjacent enemy 1 tile and deal 5 damage (9 into a vent or river).',
    color: '#7b4fa6', trim: '#f2e6ff',
  },
  archer: {
    title: 'Ember-Archer', move: 4, hp: 23, atk: 11, def: 1, spd: 7,
    rangeMin: 2, rangeMax: 3, ability: 'Volley',
    abilityText: 'Volley: range 2-4, ignores forest/fort cover, -2 damage. 2-turn cooldown.',
    color: '#c2571b', trim: '#ffe3b3',
  },
  mender: {
    title: 'Tide-Mender', move: 4, hp: 25, atk: 7, def: 2, spd: 6,
    rangeMin: 1, rangeMax: 2, ability: 'Mend',
    abilityText: 'Mend: heal an ally 11 HP and give a 6-point shield, range 2.',
    color: '#1f8a70', trim: '#d8fff2',
  },
  scout: {
    title: 'Ash-Scout', move: 6, hp: 24, atk: 9, def: 1, spd: 10,
    rangeMin: 1, rangeMax: 2, ability: 'Mark',
    abilityText: 'Mark: range 3. Allies get +20% hit and +2 damage on the marked foe.',
    color: '#546e3a', trim: '#eef7d8',
  },
  ashblade: {
    title: 'Ashblade', move: 4, hp: 22, atk: 10, def: 3, spd: 6,
    rangeMin: 1, rangeMax: 1, ability: 'Brace',
    abilityText: 'Holds the ford line behind a blackened shield.',
    color: '#8c3b34', trim: '#ffb59d',
  },
  ashbow: {
    title: 'Ashbow', move: 4, hp: 20, atk: 9, def: 1, spd: 7,
    rangeMin: 2, rangeMax: 3, ability: 'Volley',
    abilityText: 'Looses ember arrows over the treeline.',
    color: '#a34a24', trim: '#ffd9a8',
  },
  brute: {
    title: 'Cinder Brute', move: 3, hp: 34, atk: 12, def: 4, spd: 3,
    rangeMin: 1, rangeMax: 1, ability: 'Shove',
    abilityText: 'Slow, huge, and very hard to move off a ford.',
    color: '#6e2b3a', trim: '#ffc2c2',
  },
  hexer: {
    title: 'Smoke Hexer', move: 4, hp: 21, atk: 9, def: 1, spd: 8,
    rangeMin: 1, rangeMax: 2, ability: 'Mark',
    abilityText: 'Marks prey for the rest of the Ashen host.',
    color: '#4a3a75', trim: '#d9c8ff',
  },
  warg: {
    title: 'Warg-Rider', move: 6, hp: 26, atk: 11, def: 2, spd: 9,
    rangeMin: 1, rangeMax: 1, ability: 'Shove',
    abilityText: 'Fast enough to reach the mender. Watch the flanks.',
    color: '#7a3b1e', trim: '#ffe0bd',
  },
  bannerlord: {
    title: 'Bannerlord Vex', move: 4, hp: 48, atk: 13, def: 5, spd: 6,
    rangeMin: 1, rangeMax: 1, ability: 'Brace',
    abilityText: 'The Ashen host breaks when his banner falls.',
    color: '#5c1f2e', trim: '#ffd166',
  },
};

// The five heroes of the Emberline company, in marching order.
export const HEROES = [
  { id: 'brann', name: 'Brann', cls: 'shield' },
  { id: 'sella', name: 'Sella', cls: 'rider' },
  { id: 'ivo', name: 'Ivo', cls: 'archer' },
  { id: 'mira', name: 'Mira', cls: 'mender' },
  { id: 'tamsin', name: 'Tamsin', cls: 'scout' },
];

let nextUid = 1;

export function makeUnit(spec, side, x, y, level = 1) {
  const base = CLASSES[spec.cls];
  const bonus = level - 1;
  return {
    uid: nextUid++,
    id: spec.id, name: spec.name, cls: spec.cls, side,
    x, y, level,
    maxHp: base.hp + bonus * 4,
    hp: base.hp + bonus * 4,
    atk: base.atk + bonus * 2,
    def: base.def + Math.floor(bonus / 1),
    move: base.move, spd: base.spd,
    rangeMin: base.rangeMin, rangeMax: base.rangeMax,
    shield: 0, marked: 0, braced: false, cooldown: 0,
    acted: false, alive: true, flash: 0, fade: 0,
  };
}

export function classOf(unit) { return CLASSES[unit.cls]; }

export function isHero(unit) { return unit.side === 'hero'; }
