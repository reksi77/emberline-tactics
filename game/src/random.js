// Seeded random: every battle can be replayed from its seed, and the
// screenshot states are deterministic because they fix the seed.

export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      // xorshift32: tiny, fast, good enough for hit rolls.
      state ^= state << 13; state >>>= 0;
      state ^= state >> 17;
      state ^= state << 5; state >>>= 0;
      return state / 4294967296;
    },
    int(low, high) { return low + Math.floor(this.next() * (high - low + 1)); },
    pick(list) { return list[Math.floor(this.next() * list.length)]; },
    chance(percent) { return this.next() * 100 < percent; },
  };
}

export function seedFromQuery(params) {
  const raw = Number(params.get('seed'));
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 7;
}
