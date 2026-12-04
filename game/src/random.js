// A small seeded random generator (splitmix-style hash stepping): the same
// seed always builds the same sector, which is what makes the screenshot
// scenes and any given expedition repeatable.

export function createRandom(seed) {
  let state = (seed | 0) ^ 0x9e3779b9;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max) drawn from `random`. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** An integer in [min, max] drawn from `random`. */
export function rangeInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** One element of `list`, drawn from `random`. */
export function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}
