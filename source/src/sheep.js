// A cute sheep made of paint dabs, plus its little hop-and-leap animation.
// Object space: faces +x, feet at y = 0. Parts: 0 body, 1 head, 2-5 legs (FL, FR, BL, BR), 6 tail.
import * as THREE from 'three';
import { mulberry32, makeLumps } from './rng.js';

const BODY_C = [0, 0.7, 0], BODY_R = [0.55, 0.38, 0.39];
const HEAD_C = [0.64, 0.86, 0], HEAD_R = [0.21, 0.2, 0.18];
const NECK = [0.44, 0.8, 0], TAIL = [-0.54, 0.8, 0];
const HIPS = [[0.28, 0.42, 0.17], [0.28, 0.42, -0.17], [-0.28, 0.42, 0.17], [-0.28, 0.42, -0.17]];

const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function buildSheepDabs(seed = 7) {
  const rng = mulberry32(seed);
  const lumps = makeLumps(rng, 9, 4.2);
  const gaps = makeLumps(rng, 5, 2.2);
  const dabs = [];
  const push = (d) => dabs.push({ seed: rng() * 1000, vj: rng() * 2 - 1, keep: rng(), ...d });
  const randTan = (n) => { const r = norm([rng() - 0.5, rng() - 0.5, rng() - 0.5]); return norm(cross(n, r)); };
  const sphereDir = () => { const u = rng() * 2 - 1, a = rng() * Math.PI * 2, s = Math.sqrt(1 - u * u); return [s * Math.cos(a), u, s * Math.sin(a)]; };

  // wool body: lumpy cloud of round dabs, outer layer + inner fill, a few strays drifting off the edge
  for (let i = 0; i < 760; i++) {
    const dir = sphereDir();
    const inner = i > 580;
    const bump = 1 + 0.13 * lumps(dir[0] * 1.3, dir[1] * 1.3, dir[2] * 1.3) + (inner ? -0.12 : 0);
    const p = BODY_C.map((c, k) => c + dir[k] * BODY_R[k] * bump);
    const n = norm(dir.map((x, k) => x / BODY_R[k]));
    const stray = rng() < 0.07 ? [...n, 0.05 + rng() * 0.16] : [0, 0, 0, 0];
    const big = 0.13 + rng() * 0.08;
    const keep = 0.25 + 0.75 * rng() * (0.6 + 0.4 * gaps(p[0] * 2, p[1] * 2, p[2] * 2)); // patchy, unfinished gaps
    push({ p, n, t: randTan(n), w: big * (0.85 + rng() * 0.3), l: big, part: 0, pal: rng() < 0.3 ? 1 : 0, stray, keep: stray[3] ? rng() : keep });
  }
  // head
  const headTilt = -0.25;
  for (let i = 0; i < 150; i++) {
    let dir = sphereDir();
    const p0 = dir.map((x, k) => x * HEAD_R[k]);
    // stretch the nose forward a little, tilt down
    p0[0] *= 1 + 0.25 * Math.max(0, dir[0]);
    const c = Math.cos(headTilt), s = Math.sin(headTilt);
    const p = [HEAD_C[0] + p0[0] * c - p0[1] * s, HEAD_C[1] + p0[0] * s + p0[1] * c, HEAD_C[2] + p0[2]];
    const n = norm([dir[0] * c - dir[1] * s, dir[0] * s + dir[1] * c, dir[2]]);
    push({ p, n, t: norm([1, -0.3, 0]), w: 0.065 + rng() * 0.03, l: 0.085 + rng() * 0.03, part: 1, pal: 2 });
  }
  // wool fringe on top of the head
  for (let i = 0; i < 45; i++) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 0.13;
    const p = [HEAD_C[0] - 0.06 + Math.cos(a) * r * 0.8, HEAD_C[1] + 0.13 + rng() * 0.05, Math.sin(a) * r];
    const n = norm([-0.3, 1, p[2] * 3]);
    push({ p, n, t: randTan(n), w: 0.075, l: 0.08, part: 1, pal: 0 });
  }
  // ears: little leaves sticking out sideways
  for (const side of [1, -1]) {
    for (let i = 0; i < 14; i++) {
      const u = i / 13;
      const p = [HEAD_C[0] - 0.05 + u * 0.02, HEAD_C[1] + 0.07 - u * 0.05, side * (0.15 + u * 0.16)];
      push({ p, n: norm([0.2, 0.6, side]), t: norm([0, -0.3, side]), w: 0.07 - u * 0.03, l: 0.09, part: 1, pal: 2 });
    }
  }
  // eyes and cheeks (both sides; flat colour, nudged toward camera)
  for (const side of [1, -1]) {
    push({ p: [HEAD_C[0] + 0.1, HEAD_C[1] + 0.03, side * 0.135], n: [0.3, 0, side], t: [1, 0, 0], w: 0.042, l: 0.042, part: 1, pal: 7, flat: true, lift: 0.04, keep: 1 });
    push({ p: [HEAD_C[0] + 0.13, HEAD_C[1] - 0.06, side * 0.12], n: [0.3, 0, side], t: [1, 0, 0], w: 0.045, l: 0.05, part: 1, pal: 8, flat: true, lift: 0.03, keep: 1 });
  }
  // legs: short dark strokes
  HIPS.forEach((hip, li) => {
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      const p = [hip[0] + (rng() - 0.5) * 0.03, hip[1] - u * 0.4, hip[2] + (rng() - 0.5) * 0.03];
      const n = norm([0, 0, Math.sign(hip[2])]);
      push({ p, n, t: [0, 1, 0], w: 0.09, l: 0.13, part: 2 + li, pal: 3, keep: 1 });
    }
  });
  // tail tuft
  for (let i = 0; i < 26; i++) {
    const dir = sphereDir();
    const p = [TAIL[0] + dir[0] * 0.08 - 0.03, TAIL[1] + dir[1] * 0.07, dir[2] * 0.07];
    push({ p, n: norm(dir), t: randTan(norm(dir)), w: 0.08, l: 0.08, part: 6, pal: 0 });
  }
  return dabs;
}

// ---- animation ----
const tmp = { m: new THREE.Matrix4(), t: new THREE.Matrix4(), r: new THREE.Matrix4(), s: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler() };
function about(pivot, rx, ry, rz, out) {
  tmp.e.set(rx, ry, rz); tmp.q.setFromEuler(tmp.e);
  out.makeTranslation(pivot[0], pivot[1], pivot[2]);
  out.multiply(tmp.r.makeRotationFromQuaternion(tmp.q));
  out.multiply(tmp.t.makeTranslation(-pivot[0], -pivot[1], -pivot[2]));
  return out;
}
const ease = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sstep = (a, b, x) => ease(clamp01((x - a) / (b - a)));
const lerp = (a, b, t) => a + (b - a) * t;

// path constants (world): trot in from the left cliff, leap the gorge, trot off the right cliff
export const PATH = { z: 0.92, startX: -6.8, leapX0: -2.1, leapX1: 2.7, endX: 6.8, walk: 1.45, crouch: 0.4, leap: 1.55, land: 0.36, hopHz: 2.5, leapH: 2.3 };
// motion feel: slow down over the last bit before the edge, trot cycle, soak up the landing, speed back up
const M = { decel: 0.4, cycleHz: 2.3, stance: 0.56, legL: 0.4, absorb: 0.16, recover: 0.5 };

// The tap reaction (react.tau = seconds since the tap, react.dx/dy = push direction): a slight push and one soft squash.
export const REACT_LEN = 1.2;
export function hangSpeed() { return 1; } // no hang: the leap keeps its rhythm

// legs in the air: [front angle, front length, back angle, back length] at points through the leap.
// positive angle swings a foot forward. Push-off: back legs kick back, front legs fold up; then a tuck;
// then the front legs reach down for the landing.
const AIR = [
  [0.0, [0.55, 0.8, -0.75, 1.0]],
  [0.22, [0.35, 0.72, -0.45, 0.8]],
  [0.62, [0.3, 0.72, -0.3, 0.8]],
  [0.86, [0.55, 1.0, 0.1, 0.9]],
  [1.0, [0.3, 1.0, 0.0, 1.0]],
];
function airLegs(u) {
  for (let k = 1; k < AIR.length; k++) if (u <= AIR[k][0]) {
    const [u0, a] = AIR[k - 1], [u1, b] = AIR[k], t = ease((u - u0) / (u1 - u0));
    return a.map((v, j) => lerp(v, b[j], t));
  }
  return AIR[AIR.length - 1][1];
}

// one leg in the trot: feet stay planted on the ground for the stance part of the cycle, then lift and swing forward
function gaitLeg(p, strideObj) {
  if (p < M.stance) { const u = p / M.stance; const fx = (0.5 - u) * strideObj; return [Math.asin(Math.max(-0.95, Math.min(0.95, fx / M.legL))), 1, true]; }
  const u = (p - M.stance) / (1 - M.stance);
  const fx = (-0.5 + ease(u)) * strideObj;
  return [Math.asin(Math.max(-0.95, Math.min(0.95, fx / M.legL))), 1 - 0.24 * Math.sin(Math.PI * u), false];
}
const frac = (x) => x - Math.floor(x);
const GAIT_OFF = [0, 0.5, 0.5, 0]; // FL, FR, BL, BR: diagonal pairs move together

// returns {x, y, z, ground, phase, done} and fills bones (array of 8 Matrix4)
export function poseSheep(age, groundY, bones, wobble = 0, size = 1, react = null) {
  const P = PATH, v = P.walk;
  const xA = P.leapX0 - M.decel, walkDur = (xA - P.startX) / v, decelT = (2 * M.decel) / v;
  const v0 = (P.leapX1 - P.leapX0) / P.leap; // speed across the gorge
  const slide = (v0 * M.absorb) / 2;
  const strideW = v / M.cycleHz, strideObj = (M.stance * strideW) / size;
  let x, phase = 'walk', done = false;
  let squash = 1, pitch = 0, head = 0, tail = 0, bodyJig = 0, liftY = 0;
  let legs = null; // [a, len] per leg when posed by hand; null = use the trot
  let gaitW = 1; // how much of the trot shows (0 = legs neutral)
  let t = age;
  if (t < walkDur) { x = P.startX + v * t; }
  else if ((t -= walkDur) < decelT) { // slow down toward the edge
    phase = 'walk'; x = xA + v * t - (0.5 * v / decelT) * t * t; head = -0.1 * sstep(0, decelT, t); // looks down at the gap
  } else if ((t -= decelT) < P.crouch) { // gather, then push off
    phase = 'crouch'; x = P.leapX0; const u = t / P.crouch;
    gaitW = 1 - sstep(0, 0.35, u);
    const load = Math.sin(Math.PI * Math.min(1, u / 0.75)); // squat down, then rise
    const push = sstep(0.62, 1, u);
    squash = lerp(1 - 0.18 * load, 1.14, push);
    pitch = lerp(-0.07 * load, 0.3, push);
    head = lerp(-0.1 - 0.06 * load + wobble * Math.sin(u * 26) * 0.04 * (1 - push), 0.16, push);
    tail = 0.9 * push;
    const air = airLegs(0);
    if (push > 0) legs = [[air[0] * push, lerp(1, air[1], push)], [air[0] * push, lerp(1, air[1], push)], [air[2] * push, lerp(1, air[3], push)], [air[2] * push, lerp(1, air[3], push)]];
  } else if ((t -= P.crouch) < P.leap) {
    phase = 'leap'; const u = t / P.leap;
    x = P.leapX0 + (P.leapX1 - P.leapX0) * u;
    liftY = P.leapH * 4 * u * (1 - u);
    squash = 1 + 0.14 * Math.exp(-u * 8) - 0.04 * Math.sin(Math.PI * u);
    pitch = 0.3 * (1 - 2 * u);
    head = 0.16 * Math.exp(-u * 5) + (0.5 - u) * 0.18 * sstep(0, 0.18, u) * (1 - sstep(0.85, 1, u)); // head trails the push, then looks at the landing
    tail = 0.9 * Math.exp(-u * 4) + 0.15 * Math.sin(u * 9);
    const a = airLegs(u); legs = [[a[0], a[1]], [a[0], a[1]], [a[2], a[3]], [a[2], a[3]]];
    gaitW = 0;
  } else if ((t -= P.leap) < P.land) { // touch down, soak it up, slide a little onto the grass
    phase = 'land'; const tau = t;
    x = P.leapX1 + (tau < M.absorb ? v0 * (tau - (tau * tau) / (2 * M.absorb)) : slide);
    const tt = Math.max(0, tau - 0.05);
    const impact = 0.2 * sstep(0, 0.05, tau) * Math.exp(-tt * 7) * Math.cos(tt * 13);
    squash = 1 - impact;
    pitch = -0.3 * Math.exp(-tau * 14);
    head = -0.22 * Math.sin(Math.min(Math.PI, tau * 14)) * Math.exp(-tau * 5); // head nods with the landing, a beat late
    tail = 0.6 * Math.exp(-tau * 7) * Math.cos(tau * 16);
    bodyJig = 0.06 * sstep(0, 0.04, tau) * Math.exp(-tau * 7) * Math.sin(tau * 24); // the wool settles after the body
    const k = sstep(0, M.absorb, tau), fa = 0.3 * (1 - k), fl = 1 - 0.16 * (impact / 0.2);
    legs = [[fa, fl], [fa, fl], [0, 1 - 0.1 * (impact / 0.2)], [0, 1 - 0.1 * (impact / 0.2)]];
    gaitW = 0;
  } else if ((t -= P.land) < M.recover) { // pick the pace back up
    const xr = P.leapX1 + slide;
    x = xr + 0.5 * (v / M.recover) * t * t;
    gaitW = sstep(0, 0.25, t);
  } else {
    t -= M.recover;
    x = P.leapX1 + slide + 0.5 * v * M.recover + v * t;
    if (x > P.endX) done = true;
  }
  // trot: leg phases follow the distance walked, so feet stay planted whatever the speed
  const dist = x - P.startX;
  const ph = GAIT_OFF.map((o) => frac(dist / strideW + o));
  const gait = ph.map((p) => gaitLeg(p, strideObj));
  // the body rides on whichever diagonal pair is on the ground
  const stanceA = gait[0][2] ? gait[0][0] : gait[1][0];
  const bob = gaitW * (M.legL * (Math.cos(stanceA) - 1) + 0.015 * Math.sin(Math.PI * 2 * frac(dist / strideW * 2))) ;
  if (phase === 'walk' || phase === 'crouch' || (phase !== 'leap' && phase !== 'land')) {
    pitch += gaitW * 0.035 * Math.sin(Math.PI * 2 * ph[0]);
    head += gaitW * 0.05 * Math.sin(Math.PI * 2 * ph[0] * 2 + 1);
    tail += gaitW * 0.22 * Math.sin(Math.PI * 2 * ph[0]);
  }
  const g = groundY(x, P.z);
  const k = phase === 'leap' ? (x - P.leapX0) / (P.leapX1 - P.leapX0) : 0;
  let y = (phase === 'leap' ? groundY(P.leapX0, P.z) * (1 - k) + groundY(P.leapX1, P.z) * k : g) + liftY + bob * size;
  let squashX = 1;

  if (react && react.tau < REACT_LEN) {
    // just a slight push: a small nudge away from the cursor and a gentle squash, nothing else
    const tau = react.tau;
    const nudge = ease(Math.min(1, tau / 0.12)) * Math.exp(-Math.max(0, tau - 0.12) * 3.0);
    if (phase === 'leap') { x += react.dx * 0.14 * nudge; y += react.dy * 0.14 * nudge; }
    const pulse = 0.12 * Math.sin(Math.PI * Math.min(1, tau / 0.3));
    squash *= 1 - pulse * (0.4 + 0.6 * Math.abs(react.dy)); squashX = 1 - pulse * 0.6 * Math.abs(react.dx);
  }
  // root: translate, pitch about the body centre, squash keeping volume, then sheep size
  const sx = 1 / Math.sqrt(squash * squashX);
  const root = new THREE.Matrix4().makeTranslation(x, y, P.z);
  root.multiply(new THREE.Matrix4().makeScale(size, size, size));
  root.multiply(about([0, 0.4, 0], 0, 0, pitch, tmp.m.clone()));
  root.multiply(new THREE.Matrix4().makeScale(sx * squashX, squash, sx));
  // body: the wool jiggles a touch after landing, on top of the root
  bones[0].copy(root);
  if (bodyJig) bones[0].multiply(scaleAbout([0, 0.62, 0], 1 / Math.sqrt(1 + bodyJig), 1 + bodyJig, 1 / Math.sqrt(1 + bodyJig)));
  bones[1].copy(root).multiply(about(NECK, 0, 0, head, new THREE.Matrix4()));
  HIPS.forEach((hip, i) => {
    const [ga, gl] = gait[i];
    let a = ga * gaitW, len = lerp(1, gl, gaitW);
    if (legs) { a = legs[i][0] + a; len = legs[i][1] * len; }
    bones[2 + i].copy(root).multiply(about(hip, 0, 0, a, new THREE.Matrix4())).multiply(scaleAbout(hip, 1, len, 1));
  });
  bones[6].copy(root).multiply(about(TAIL, 0, 0, tail, new THREE.Matrix4()));
  bones[7].copy(root);
  return { x, y, z: P.z, ground: phase === 'leap' ? 0 : g, phase, done, size };
}
function scaleAbout(p, sx, sy, sz) {
  return new THREE.Matrix4().makeTranslation(p[0], p[1], p[2]).multiply(new THREE.Matrix4().makeScale(sx, sy, sz)).multiply(new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
}
export { ease };
