export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// smooth-ish 3D noise from a few random sine waves (cheap, good enough for lumps)
export function makeLumps(rng, count = 7, freq = 3) {
  const w = Array.from({ length: count }, () => {
    const v = [rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1]; const l = Math.hypot(...v) || 1;
    return { d: v.map((x) => (x / l) * freq * (0.6 + rng() * 0.9)), ph: rng() * 6.28 };
  });
  return (x, y, z) => w.reduce((s, k) => s + Math.sin(k.d[0] * x + k.d[1] * y + k.d[2] * z + k.ph), 0) / Math.sqrt(count);
}
