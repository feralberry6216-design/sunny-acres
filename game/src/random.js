// Sunny Acres — a tiny seeded random generator, so the garden's decoration
// (pebbles, grass tufts, butterflies) is stable from run to run.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fixed scatter of decorative dots inside a rectangle, from a seed. */
export function scatter(seed, count, x, y, w, h) {
  const rand = mulberry32(seed);
  const dots = [];
  for (let i = 0; i < count; i++) {
    dots.push({ x: x + rand() * w, y: y + rand() * h, r: 1 + rand() * 2.2, a: 0.25 + rand() * 0.4 });
  }
  return dots;
}
