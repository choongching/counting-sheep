// The two cliffs either side of a V-shaped gorge, built as painted 2.5D masses facing the camera.
// Each cliff has a top (where sheep walk), a front face (grassy band, then rock) and a gorge wall.
import { mulberry32, makeLumps } from './rng.js';

const ZB = -1.3, ZF = 1.1; // back and front of each cliff (shallow, so the gorge lip reads where the sheep stand)
const L = { edge: -1.68, top: 0.33, lip: 0.3 };
const R = { edge: 2.25, top: 0.05, rise: 0.26, lip: 0.3 };
const wob = (x, a, f, p) => a * Math.sin(x * f + p) + a * 0.5 * Math.sin(x * f * 2.3 + p * 1.7);

// tops (y at a given x), with a rounded lip at the gorge edge
function topL(x) {
  const base = L.top + wob(x, 0.05, 0.9, 1.0);
  const d = x - (L.edge - L.lip);
  return d <= 0 ? base : base - (L.lip - Math.sqrt(Math.max(0, L.lip * L.lip - d * d)));
}
function topR(x) {
  const base = R.top + (x - R.edge) * R.rise + wob(x, 0.05, 1.1, 2.0);
  const d = (R.edge + R.lip) - x;
  return d <= 0 ? base : base - (R.lip - Math.sqrt(Math.max(0, R.lip * R.lip - d * d)));
}
// gorge walls: x of the wall at height y (lean inward going down, rounded nose on the left)
const wallL = (y) => L.edge - 0.25 + Math.max(0, -y - 0.9) * 0.3 + 0.25 * Math.exp(-(((y + 0.35) / 0.4) ** 2)) + wob(y, 0.06, 2.3, 0.4);
const wallR = (y) => R.edge - Math.max(0, -y) * 0.31 + wob(y, 0.07, 2.0, 1.3);
// where the grass on the front face gives way to rock
const grassL = (x) => -0.7 - 0.6 * Math.abs(((x * 0.95 + 0.3) % 1 + 1) % 1 - 0.5) * 2 + wob(x, 0.12, 2.6, 0.2); // jagged, like the right side
const grassR = (x) => -0.45 - 0.55 * Math.abs(((x * 1.15) % 1) - 0.5) * 2 + wob(x, 0.1, 3.1, 0.9);

export const LAND_X = R.edge - 0.25; // land right at the painted lip (strokes and the receding wall reach past the geometry)
export function edgeX() { return L.edge - 0.05; }
// sheep stand on the un-rounded top, so they can stand right at the lip
const baseL = (x) => L.top + wob(x, 0.05, 0.9, 1.0);
const baseR = (x) => R.top + (x - R.edge) * R.rise + wob(x, 0.05, 1.1, 2.0);
export function groundY(x) {
  if (x <= L.edge + 0.15) return baseL(x);
  if (x >= R.edge - 0.4) return baseR(x);
  return -6;
}

export function buildHillDabs() {
  const rng = mulberry32(5150);
  const lumps = makeLumps(rng, 7, 0.9), lumps2 = makeLumps(rng, 7, 2.0);
  const dabs = [];
  const push = (d) => dabs.push({ seed: rng() * 1000, vj: rng() * 2 - 1, keep: rng(), part: 0, ...d });
  const stray = (n) => (rng() < 0.05 ? [...n, 0.06 + rng() * 0.25] : [0, 0, 0, 0]);
  const grassPal = (lb) => (lb > 0.3 ? 11 : lb > -0.3 ? 10 : 9);
  const rockPal = (lb, y) => (lb > -0.1 - y * 0.03 ? 16 : 17);
  const sides = [
    { top: topL, wall: wallL, grass: grassL, x0: -6.5, sign: -1 },
    { top: topR, wall: wallR, grass: grassR, x0: 6.8, sign: 1 },
  ];
  for (const S of sides) {
    const inside = (x, y) => (S.sign < 0 ? x < S.wall(y) : x > S.wall(y)) && y < S.top(x);
    // the front face stops a little under the top, so its strokes don't hide the sheep's legs
    const insideFace = (x, y) => inside(x, y) && y < S.top(x) - 0.2;
    // front face: a jittered grid of dabs facing the camera
    for (let y = -6; y < 1.6; y += 0.11) {
      for (let x = Math.min(S.x0, S.wall(y)) - 0.5; x < Math.max(S.x0, S.wall(y)) + 0.5; x += 0.12) {
        const px = x + (rng() - 0.5) * 0.1, py = y + (rng() - 0.5) * 0.09;
        if (!insideFace(px, py)) continue;
        const zf = ZF + 0.25 * lumps(px, py, 0) + 0.1 * lumps2(px, py, 1);
        const lb = lumps(px * 1.3, py * 1.3, 2), lb2 = lumps2(px, py, 3);
        const topGap = S.top(px) - py;
        const isGrass = py > S.grass(px) + lb2 * 0.15 || (rng() < 0.12 + lb2 * 0.2 && py > -3);
        // the face leans back a little near the top so the light catches it
        // both front faces turn a little toward the light (from the left), so neither cliff sits in flat shade
        const n = [-0.2 + 0.15 * lb2, topGap < 0.5 ? 0.6 : 0.2 + 0.25 * lb, 1];
        const nearWall = Math.abs(px - S.wall(py)) < 0.6;
        // by the gorge edge, grass drapes over the lip in slanting strokes instead of a straight column
        const drape = [-S.sign * (0.45 + 0.3 * lb2), -1, 0];
        const t = isGrass ? (nearWall ? drape : [1, 0.25 * lb2, 0]) : [0.3 * lb2 + (nearWall ? -S.sign * 0.25 : 0), 1, 0];
        push({ p: [px, py, zf], n, t, w: 0.16 + rng() * 0.08, l: 0.28 + rng() * 0.2,
          pal: isGrass ? grassPal(lb) : (lb > (S.sign < 0 ? -0.6 : -0.35) + 0.1 * lb2 ? 16 : 17), stray: stray([0, 0, 1]) });
      }
    }
    // gorge wall: strips running back from the front face
    for (let y = -6; y < 0.6; y += 0.13) {
      for (let z = ZB; z < ZF + 0.2; z += 0.18) {
        const py = y + (rng() - 0.5) * 0.1, pz = z + (rng() - 0.5) * 0.12;
        const wx = S.wall(py);
        if (py > S.top(wx)) continue;
        const lb = lumps(wx, py * 1.2, pz), lb2 = lumps2(wx, py, pz);
        const lean = S.sign < 0 ? 0.27 : 0.31;
        const n = [-S.sign * 0.6, lean + 0.45, 0.35 + 0.25 * lb2]; // the walls catch some sky light too
        const isGrass = py > S.grass(wx) + 0.2 + lb2 * 0.2;
        push({ p: [wx + (rng() - 0.5) * 0.05 - S.sign * 0.06 * lb, py, pz], n, t: [0, 1, 0.2 * lb2], w: 0.17 + rng() * 0.08, l: 0.3 + rng() * 0.2,
          pal: isGrass ? grassPal(lb) : rockPal(lb2, py), stray: stray(n) });
      }
    }
    // top surface: the meadow the sheep walk on
    for (let x = Math.min(S.x0, S.wall(0)) - 0.4; x < Math.max(S.x0, S.wall(0)) + 0.4; x += 0.12) {
      for (let z = ZB; z < ZF + 0.15; z += 0.16) {
        const px = x + (rng() - 0.5) * 0.1, pz = z + (rng() - 0.5) * 0.1;
        if (S.sign < 0 ? px > L.edge + 0.02 : px < R.edge - 0.02) continue;
        if (pz > 0.78) continue; // keep the strip in front of the sheep clear
        const py = S.top(px);
        const lb = lumps(px * 1.2, 5, pz * 1.2);
        // near the lip, strokes run back into the hill so they don't hang out over the gorge
        const lip = Math.abs(px - (S.sign < 0 ? L.edge : R.edge)) < 0.75;
        push({ p: [px, py, pz], n: [0, 1, 0.2], t: lip ? [-S.sign * 0.5, -0.35, 1] : [1, 0, 0.2 * (rng() - 0.5)], w: 0.2 + rng() * 0.1, l: 0.34 + rng() * 0.2, pal: grassPal(lb), stray: lip ? [0, 0, 0, 0] : stray([0, 1, 0]) });
        // tufts and flowers along the top
        // no tall tufts in front of the sheep path, so their legs stay visible
        // tufts grow unevenly: thick tall stands in some stretches, short and sparse in others
        const tv = 0.5 + 0.5 * lumps2(px * 2.3, 9, pz * 1.7), tr = rng(), tw = rng(), tl = rng(), tpx = rng(), tlean = rng(), tpal = rng();
        if (tr < 0.35 + 0.55 * tv && pz < 0.65) push({ p: [px + (tpx - 0.5) * 0.1, py + 0.07, pz], n: [rng() - 0.5, 0.6, 0.6], t: [0.35 * (tlean - 0.5), 1, 0],
          w: 0.04 + tw * 0.05, l: (0.1 + tl * 0.16) * (0.5 + 1.0 * tv), pal: lb + (tpal - 0.5) * 0.6 > 0 ? 11 : 10, sway: 1 });
      }
    }
    // ---- bushes and grass tufts: hand-placed-looking detail on the tops and down the slopes ----
    // parts 4 (leafy dabs) and 5 (grass blades) keep their painted size (no long stretch), and
    // keep holds each clump's rank so the "bushes and tufts" slider adds whole clumps.
    const rb = mulberry32(S.sign < 0 ? 4242 : 9191);
    const patch = makeLumps(rb, 6, 1.7), tone = makeLumps(rb, 5, 3.1);
    const lipX = S.sign < 0 ? L.edge : R.edge;
    const onLand = (x) => (S.sign < 0 ? x < lipX : x > lipX);
    // a leafy bush: a dome of small round dabs, lit on top, shaded underneath, sometimes with gold tips
    const bush = (cx, cy, cz, r, hgt, rank, o = {}) => {
      const n = Math.round(10 + 140 * r * (hgt / r + 0.4) * (o.dense ?? 1));
      const shift = tone(cx * 1.3, cy, cz) * 0.35 + (o.shift ?? 0);
      const gold = o.gold ?? rb() < 0.1;
      for (let i = 0; i < n; i++) {
        const a = rb() * 2 - 1, b = Math.pow(rb(), 0.8);
        if (a * a + (b - 0.15) * (b - 0.15) * 0.8 > 1) continue;
        const dx = a * r * (1 - b * 0.35), dy = b * hgt;
        const up = dy / hgt + shift + (rb() - 0.5) * 0.3 - (S.sign * dx / r) * 0.15;
        const pal = gold && up > 0.85 && rb() < 0.35 ? 12 : up > 0.78 ? 11 : up > 0.35 ? 10 : 9;
        const w = (0.05 + rb() * 0.045) * (o.leaf ?? 1);
        push({ p: [cx + dx, cy + dy, cz + (rb() - 0.5) * 0.08 + b * 0.05], n: [a * 0.7, -0.2 + b * 1.2, 0.75],
          t: [rb() - 0.5, 1, 0], w, l: w * (1.1 + rb() * 0.4), part: 4, pal, sway: 0.25 + b * 0.5, lift: 0.02, keep: rank });
      }
      // a soft shadow under the clump, so it sits on the slope instead of floating
      if (!o.noShadow) for (let i = 0; i < 1 + r * 9; i++) {
        const w = 0.04 + rb() * 0.035;
        push({ p: [cx + (rb() - 0.5) * r * 1.5, cy - 0.03 - rb() * 0.04, cz - 0.06], n: [0.1, 0.1, 1], t: [1, 0.1, 0], w, l: w * 1.8, part: 4, pal: 9, lift: 0.01, keep: rank });
      }
      // a few grass blades poking out of the top
      const tips = Math.round(rb() * 4 * (o.tips ?? 1));
      for (let i = 0; i < tips; i++) blade(cx + (rb() - 0.5) * r, cy + hgt * 0.6, cz + 0.04, (rb() - 0.5) * 0.7, hgt * (0.7 + rb() * 0.8), rank, 0.026);
    };
    // one curved grass blade from a root, made of a few short slim dabs; long ones droop at the tip
    const blade = (x, y, z, ang, len, rank, w0 = 0.03, droop = 0.4) => {
      const segs = Math.max(2, Math.ceil(len / 0.075));
      let px = x, py = y, a = ang;
      const pal = rb() < 0.15 ? 14 : rb() < 0.55 ? 11 : 10;
      for (let k = 0; k < segs; k++) {
        const u = (k + 0.5) / segs, step = len / segs;
        const dx = Math.sin(a) * step, dy = Math.cos(a) * step;
        push({ p: [px + dx * 0.5, py + dy * 0.5, z], n: [Math.sin(a) * 0.5, 0.5, 0.8], t: [dx, dy, 0], w: w0 * (1 - u * 0.45), l: step * 1.5,
          part: 5, pal: u > 0.7 ? pal : k === 0 ? 9 : 10, sway: 0.4 + u * 1.6, lift: 0.025, keep: rank });
        px += dx; py += dy; a += Math.sign(ang || 1) * droop * (len / 0.4) / segs; // bend outward as it grows
      }
    };
    // a fan of blades from one root, like the V marks on the slopes
    const tuft = (x, y, z, size, rank, o = {}) => {
      const k = 4 + Math.floor(rb() * 6), spread = 0.6 + rb() * 0.8, lean = (o.lean ?? 0) + (rb() - 0.5) * 0.5;
      for (let j = 0; j < k; j++) {
        const f = k > 1 ? j / (k - 1) - 0.5 : 0;
        blade(x + f * 0.04, y, z + (rb() - 0.5) * 0.03, lean + f * spread, size * (0.6 + rb() * 0.6) * (1 - Math.abs(f) * 0.5), rank, o.w ?? 0.032, o.droop ?? 0.4);
      }
      if (rb() < 0.5) bush(x, y - 0.02, z - 0.02, size * 0.35, size * 0.22, rank, { tips: 0, leaf: 0.8 }); // a little leafy base
    };
    const bx0 = S.sign < 0 ? -4.6 : R.edge - 0.05, bx1 = S.sign < 0 ? L.edge + 0.05 : 4.7;
    const frontZ = ZF + 0.42;
    // 1. bushes along the grassy band of the front face: patchy, every one a different size and shape
    for (let i = 0; i < 70; i++) {
      const x = bx0 + rb() * (bx1 - bx0);
      const pa = patch(x, 1, 0);
      if (rb() > 0.35 + pa * 0.5) continue; // grow in patches
      const top = S.top(x) - 0.2, g = S.grass(x);
      const y = g + Math.pow(rb(), 0.7) * (top - g) - 0.05;
      if (!inside(x, y)) continue;
      const kind = rb(), big = 0.7 + Math.max(0, pa) * 0.6;
      // wide low mounds, round balls, or slim tall clumps with grass stalks
      const [r, hgt, tips] = kind < 0.4 ? [(0.17 + rb() * 0.14) * big, 0.3 + rb() * 0.15, 0.5] : kind < 0.8 ? [(0.08 + rb() * 0.08) * big, 0.85 + rb() * 0.3, 1] : [0.06 + rb() * 0.04, 1.6 + rb() * 0.8, 3];
      if (y + r * hgt > top + 0.12) continue;
      bush(x, y, frontZ + rb() * 0.08, r, r * hgt, rb() * 0.9, { tips });
    }
    // 2. low bushes on the top behind the path, so the skyline is lumpy and soft
    for (let i = 0; i < 24; i++) {
      const x = bx0 + rb() * (bx1 - bx0);
      if (!onLand(x - S.sign * 0.25)) continue;
      const pa = patch(x, 3, 1);
      if (rb() > 0.4 + pa * 0.5) continue;
      const r = 0.1 + rb() * 0.16, hgt = r * (0.4 + rb() * 0.6);
      bush(x, S.top(x) - 0.03, -1.0 + rb() * 1.3, r, hgt, rb() * 0.9, { tips: 1.5 });
    }
    // 3. the lip: a big soft clump with tall stalks, spilling a little over the edge
    {
      const x = lipX - S.sign * 0.12, y = S.top(x) - 0.12;
      bush(x, y, frontZ, 0.26, 0.24, 0.05, { tips: 0, dense: 1.2 });
      bush(lipX + S.sign * 0.02, S.top(lipX) - 0.32, frontZ + 0.05, 0.16, 0.2, 0.1, { tips: 0, shift: -0.25 });
      for (let j = 0; j < 5; j++) blade(x + (rb() - 0.5) * 0.18, y + 0.15, frontZ + 0.1, (rb() - 0.5) * 0.35 + S.sign * 0.1, 0.32 + rb() * 0.26, 0.08, 0.03, 0.25);
    }
    // 4. grass tufts down the slopes: bigger and more on the grass band, small and sparse on the rock
    for (let i = 0; i < 46; i++) {
      const x = bx0 - S.sign * 0.4 + rb() * (bx1 - bx0 + 0.4);
      const g = S.grass(x), top = S.top(x) - 0.3;
      const y = rb() < 0.45 ? g + rb() * (top - g) : g - Math.pow(rb(), 1.4) * 3.4;
      if (!insideFace(x, y) || y > top) continue;
      const onRock = y < g;
      const size = onRock ? 0.12 + rb() * 0.18 : 0.16 + rb() * 0.26;
      tuft(x, y, frontZ + 0.02, size, 0.1 + rb() * 0.85, { lean: S.sign * 0.15, droop: onRock ? 0.5 : 0.35 });
    }
    // 5. grass hanging down the gorge edge, like long wisps over the rock
    for (let i = 0; i < 9; i++) {
      const y0 = S.top(lipX) - 0.25 - rb() * 1.3;
      const x0 = S.wall(y0) + S.sign * (0.05 + rb() * 0.25);
      if (!inside(x0, y0)) continue;
      const len = 0.35 + rb() * 0.6, rank = 0.15 + rb() * 0.8;
      for (let j = 0; j < 3 + Math.floor(rb() * 3); j++)
        blade(x0 + (rb() - 0.5) * 0.08, y0, frontZ - 0.05, Math.PI * (0.88 + rb() * 0.12) * -S.sign, len * (0.6 + rb() * 0.5), rank, 0.028, 0.12 * S.sign);
      if (rb() < 0.6) bush(x0, y0 - 0.06, frontZ, 0.07 + rb() * 0.05, 0.08, rank, { tips: 0 });
    }
    // a low fringe of grass and bushes in front of the sheep path, so their legs wade through it.
    // part 3 marks it: its height follows the "grass in front of sheep" slider and ignores stroke stretch.
    const xs0 = S.sign < 0 ? [-4.8, L.edge + 0.05] : [R.edge - 0.05, 5.0];
    const rf = mulberry32(S.sign < 0 ? 3131 : 7373);
    const fTop = (px) => (S.sign < 0 ? Math.min(S.top(px), L.top + 0.1) : S.top(Math.max(px, R.edge)));
    // grows in clumps: each clump has its own height, width and lean, with small gaps between some of them
    for (let x = xs0[0]; x < xs0[1];) {
      const kind = rf();
      const hv = (0.65 + 0.7 * (0.5 + 0.5 * patch(x * 1.4, 2, 2))) * (kind < 0.18 ? 0.45 : kind < 0.3 ? 1.3 + rf() * 0.3 : 0.65 + rf() * 0.55);
      const width = 0.06 + rf() * 0.22;
      const lean = (rf() - 0.5) * 0.7;
      if (rf() < 0.14) { x += 0.04 + rf() * 0.08; continue; } // a little gap
      const lb = lumps(x * 2.0, 7, 0);
      if (rf() < 0.3) { // a soft round bush of its own size
        const b = (0.08 + rf() * 0.16) * (0.7 + 0.4 * hv);
        for (let k = 0; k < 2 + Math.floor(b * 14); k++) {
          const px = x + rf() * width, w = b * (0.5 + rf() * 0.5);
          push({ p: [px, fTop(px) + w * 0.35 + rf() * b * 0.3, 1.0 + rf() * 0.14], n: [-0.3, 0.8, 0.6], t: [1, 0.2 * (rf() - 0.5), 0], w, l: w * (0.9 + rf() * 0.4),
            part: 3, pal: lb + (rf() - 0.5) * 0.6 > 0 ? 10 : 9, sway: 0.3, keep: 1 });
        }
      } else { // a clump of blades, the middle ones tallest
        const n = 3 + Math.floor(rf() * 8 * width / 0.2);
        for (let k = 0; k < n; k++) {
          const f = n > 1 ? k / (n - 1) : 0.5, mid = 1 - Math.abs(f - 0.5) * 1.1;
          const px = x + f * width + (rf() - 0.5) * 0.02;
          const l = (0.12 + rf() * 0.14) * hv * (0.55 + 0.6 * mid);
          push({ p: [px, fTop(px) + l * 0.36, 1.0 + rf() * 0.14], n: [rf() - 0.5, 0.6, 0.7], t: [lean + (f - 0.5) * 0.6 + 0.2 * (rf() - 0.5), 1, 0],
            w: 0.025 + rf() * 0.035, l, part: 3, pal: lb + (rf() - 0.5) * 0.8 > 0.2 ? 11 : rf() < 0.25 ? 9 : 10, sway: 1, keep: 1 });
        }
      }
      x += width * (0.6 + rf() * 0.5);
    }
    // drifts of tiny flowers: thick on the grassy band and the tops, thinning into patches down the rock.
    // part 7 marks them as flowers; keep holds each flower's rank, so the density slider shows the
    // flowers inside drifts first and the stragglers last.
    const drift = makeLumps(rng, 8, 2.4);
    const flowerPal = () => { const r = rng(); return r < 0.4 ? 12 : r < 0.75 ? 13 : 14; };
    const xs = S.sign < 0 ? [-4.6, L.edge] : [R.edge, 4.8];
    for (let i = 0; i < 5200; i++) {
      const px = xs[0] + rng() * (xs[1] - xs[0]);
      const where = rng();
      let py, pz, n, onTop = false;
      if (where < 0.3) { // on the top, behind the sheep path
        py = S.top(px); pz = ZB + rng() * (0.6 - ZB); n = [0, 1, 0.2]; onTop = true;
        if (S.sign < 0 ? px > L.edge : px < R.edge) continue;
      } else { // down the face: mostly the grass band, some spilling onto rock
        const g = S.grass(px), t = S.top(px) - 0.18;
        py = where < 0.85 ? g + rng() * (t - g) : g - rng() * 1.4;
        if (!inside(px, py) || py > t) continue;
        pz = ZF + 0.32; n = [-0.2, 0.6, 1];
      }
      const c = drift(px * 1.1, py * 1.6, pz);           // clumps
      const rank = rng() * (1 - 0.55 * Math.max(0, c)) + (where >= 0.85 ? 0.25 : 0);
      if (rank > 1) continue;
      const sz = 0.034 + rng() * 0.026;
      push({ p: [px + (rng() - 0.5) * 0.04, py + (onTop ? 0.08 + rng() * 0.08 : (rng() - 0.5) * 0.04), pz], n, t: [1, rng() - 0.5, 0], w: sz, l: sz * 1.05,
        part: 7, pal: flowerPal(), flat: true, sway: onTop ? 0.5 : 0.2, lift: 0.02, keep: rank });
    }
  }
  return dabs;
}

// Soft, out-of-focus pampas plumes close to the camera in the lower right corner.
export function buildForegroundDabs() {
  const rng = mulberry32(977);
  const dabs = [];
  for (let s = 0; s < 9; s++) {
    const bx = 1.25 + rng() * 0.8, bz = 8.0 + rng() * 0.6, by = -2.0 + rng() * 0.15;
    const h = 0.55 + rng() * 0.45, lean = -0.25 - rng() * 0.35, bend = 0.15 + rng() * 0.2;
    // stem
    for (let i = 0; i < 6; i++) {
      const u = i / 6;
      dabs.push({ p: [bx + lean * u * h * 0.6, by + u * h * 0.55, bz], n: [0.3, 0.5, 1], t: [lean * 0.6, 1, 0], w: 0.025, l: 0.09,
        part: 0, pal: 10, seed: rng() * 1000, vj: rng() * 2 - 1, keep: 1, sway: 2.2 * u });
    }
    // plume: feathery dabs along a bending curve
    for (let i = 0; i < 34; i++) {
      const u = rng();
      const px = bx + lean * h * (0.6 + u * 0.5) + bend * u * u, py = by + h * (0.55 + u * 0.45);
      dabs.push({ p: [px + (rng() - 0.5) * 0.06, py + (rng() - 0.5) * 0.05, bz + (rng() - 0.5) * 0.1], n: [0.2, 0.6, 1],
        t: [lean + bend * u, 1, 0], w: 0.05 + rng() * 0.03, l: 0.12 + rng() * 0.07,
        part: 0, pal: 14, seed: rng() * 1000, vj: rng() * 2 - 1, keep: 1, sway: 2.6 });
    }
  }
  return dabs;
}
