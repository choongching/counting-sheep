import * as THREE from 'three';
THREE.ColorManagement.enabled = false; // palette hex values go to the shaders as-is
import { LOOKS } from './looks.js';
import { buildDabGeometry, makeDabMaterial, sharedUniforms, MAX_SHEEP } from './dabs.js';
import { buildSheepDabs, poseSheep, PATH, hangSpeed, REACT_LEN } from './sheep.js';
import { buildHillDabs, buildForegroundDabs, groundY, edgeX, LAND_X } from './hills.js';
import { makeBackdrop, makePost } from './surfaces.js';
import { mulberry32 } from './rng.js';
import { buildPanel, loadSettings, defaultSettings } from './controls.js';

const params = new URLSearchParams(location.search);
const TUNE = params.has('tune'); // ?tune shows the look buttons and the slider panel
const STAGE = 500, STAGE_H = 600, SKY_EXTRA = STAGE_H - STAGE; // taller stage: the extra height is all sky on top, the scene stays put
const canvas = document.querySelector('#stage');
// keeping the drawing buffer costs speed on phones; only the screenshot tests need it
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: params.has('manual'), powerPreference: 'high-performance' });
// phones start a little below full sharpness; the speed guard lowers it further if frames run slow
const TOUCH = matchMedia('(pointer: coarse)').matches;
let dpr = Math.min(window.devicePixelRatio || 1, TOUCH ? 1.5 : 2);
renderer.setPixelRatio(dpr);
renderer.setSize(STAGE, STAGE_H, false);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // colours are authored as plain sRGB values
const rt = new THREE.WebGLRenderTarget(Math.round(STAGE * dpr), Math.round(STAGE_H * dpr), { samples: TOUCH ? 0 : 4 }); // grain hides edges on phones; skip the extra smoothing there

const scene = new THREE.Scene();
// the old square view (30 degrees tall) is the bottom 500 px of a taller frame that grows equally up and down;
// we show its top 650 px, so the hills and sheep sit exactly where they did and only sky is added above
const FULL_H = STAGE + 2 * SKY_EXTRA;
const camera = new THREE.PerspectiveCamera(2 * Math.atan(Math.tan(15 * Math.PI / 180) * FULL_H / STAGE) * 180 / Math.PI, STAGE / FULL_H, 0.5, 200);
camera.setViewOffset(STAGE, FULL_H, 0, 0, STAGE, STAGE_H);
const CAM = new THREE.Vector3(0, 1.0, 16), TARGET = new THREE.Vector3(0, 0.0, 0);

const shared = sharedUniforms();
shared.uAspect.value = STAGE / STAGE_H;
// the sky is drawn on its own at half size, then laid in behind the cliffs and sheep:
// it is soft and slow, so this looks the same and saves most of its cost. The GPU also skips sky pixels the cliffs cover.
const backdrop = makeBackdrop(shared);
const backScene = new THREE.Scene(); backScene.add(backdrop.mesh);
const skySize = () => [Math.round(STAGE * dpr / 2), Math.round(STAGE_H * dpr / 2)];
const rtSky = new THREE.WebGLRenderTarget(...skySize());
const skyQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: { tSky: { value: rtSky.texture }, uRes: { value: new THREE.Vector2(Math.round(STAGE * dpr), Math.round(STAGE_H * dpr)) } },
  depthTest: true, depthWrite: false,
  vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.9999, 1.0); }',
  fragmentShader: 'uniform sampler2D tSky; uniform vec2 uRes; void main(){ gl_FragColor = vec4(texture2D(tSky, gl_FragCoord.xy / uRes).rgb, 1.0); }',
}));
skyQuad.frustumCulled = false; skyQuad.renderOrder = 10; scene.add(skyQuad);
const hills = new THREE.Mesh(buildDabGeometry(buildHillDabs()), makeDabMaterial(shared, { recvShadow: 1 }));
hills.frustumCulled = false; scene.add(hills);
const fore = new THREE.Mesh(buildDabGeometry(buildForegroundDabs()), makeDabMaterial(shared, { softBoost: 0.95 }));
fore.frustumCulled = false; scene.add(fore);
// leap from the left hill's shoulder to the right one's
PATH.leapX0 = edgeX(); PATH.leapX1 = LAND_X;

const sheepGeo = buildDabGeometry(buildSheepDabs(7));
const pool = Array.from({ length: MAX_SHEEP }, () => {
  const mesh = new THREE.Mesh(sheepGeo, makeDabMaterial(shared, { bones: true }));
  const refl = new THREE.Mesh(sheepGeo, makeDabMaterial(shared, { bones: true, reflect: 1 }));
  refl.material.uniforms.uBones.value = mesh.material.uniforms.uBones.value; // share bone matrices
  mesh.frustumCulled = refl.frustumCulled = false;
  mesh.visible = refl.visible = false;
  refl.scale.y = -1;
  scene.add(mesh); scene.add(refl);
  return { mesh, refl, active: false, born: 0, dark: false, size: 1, counted: false };
});

// loose tufts of wool that puff off a startled sheep and float down like down feathers
const FUR_N = 80; // tufts; each is two dabs, a lit top and a soft shadow underneath so it reads against the pale sky
const furGeo = buildDabGeometry(Array.from({ length: FUR_N * 2 }, (_, i) => ({ p: [0, -50, 0], n: [0, 0.4, 1], t: [1, 0.2, 0], w: 0, l: 0, part: 0, pal: 0, seed: i * 7.31, keep: 1, flat: true })));
const furMesh = new THREE.Mesh(furGeo, makeDabMaterial(shared, { softBoost: 0.55 }));
furMesh.frustumCulled = false; scene.add(furMesh);
const fur = [];
function puffFur(sheep, pos, sz, dir) {
  const n = 3 + Math.floor(rng() * 2); // 3 or 4 small pieces
  for (let i = 0; i < n; i++) {
    const a = Math.atan2(-dir.dy, -dir.dx) + (rng() - 0.5) * 3.2; // mostly from the side you poked
    const sp = 0.3 + rng() * 0.45;
    fur.push({
      x: pos.x + Math.cos(a) * 0.5 * sz, y: pos.y + 0.7 * sz + Math.sin(a) * 0.38 * sz, z: pos.z + 0.25,
      vx: Math.cos(a) * sp + 0.35, vy: Math.sin(a) * sp + 0.25, vz: (rng() - 0.5) * 0.3,
      age: 0, life: 1.6 + rng() * 0.8, size: 0.04 + rng() * 0.025, ph: rng() * 6.28, pal: sheep.dark ? 4 : 0, shade: sheep.dark ? 3 : 17,
    });
  }
  while (fur.length > FUR_N) fur.shift();
}
function stepFur(dt) {
  const P = furGeo.getAttribute('aPos'), Z = furGeo.getAttribute('aSize'), I = furGeo.getAttribute('aInfo');
  for (let i = fur.length - 1; i >= 0; i--) {
    const f = fur[i];
    f.age += dt;
    if (f.age > f.life) { fur.splice(i, 1); continue; }
    const drag = Math.exp(-dt * 2.6);
    f.vx *= drag; f.vy = f.vy * drag - 0.32 * dt; f.vz *= drag;
    f.x += (f.vx + Math.sin(f.age * 2.3 + f.ph) * 0.12) * dt; f.y += f.vy * dt; f.z += f.vz * dt;
  }
  for (let i = 0; i < FUR_N; i++) {
    const f = fur[i], a = i * 2, b = a + 1;
    if (!f) { Z.setXY(a, 0, 0); Z.setXY(b, 0, 0); continue; }
    const u = f.age / f.life;
    const s = f.size * Math.min(1, f.age / 0.06) * (u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1);
    P.setXYZ(b, f.x + s * 0.12, f.y - s * 0.3, f.z - 0.01); Z.setXY(b, s * 0.9, s); I.setY(b, f.shade);
    P.setXYZ(a, f.x, f.y, f.z); Z.setXY(a, s * 0.85, s * 0.95); I.setY(a, f.pal);
  }
  P.needsUpdate = Z.needsUpdate = I.needsUpdate = true;
}

const post = makePost(rt.texture);
post.u.uRes.value.set(Math.round(STAGE * dpr), Math.round(STAGE_H * dpr)); post.u.uScale.value = dpr;
const postScene = new THREE.Scene(); postScene.add(post.mesh);
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// ---- looks ----
const col = (c, hex) => c.set(hex);
let lookKey = 'A';
let S = null; // current tunable settings
function applyLook(key) {
  lookKey = key; const L = LOOKS[key];
  L.pal.forEach((h, i) => col(shared.uPal.value[i], h));
  col(shared.uShadowTint.value, L.shadowTint); col(shared.uLightTint.value, L.lightTint);
  col(shared.uWaterDeep.value, L.fog); col(shared.uFog.value, L.fog);
  const b = backdrop.u; col(b.uSkyTop.value, L.sky.top); col(b.uSkyBot.value, L.sky.bot); col(b.uCloud.value, L.sky.cloud);
  col(b.uCloudShade.value, L.sky.cloudShade); b.uMoon.value = L.sky.moon;
  col(b.uFar.value, L.hills.far); col(b.uMidLit.value, L.hills.midLit); col(b.uMidShade.value, L.hills.midShade);
  col(b.uNearLit.value, L.hills.nearLit); col(b.uNearShade.value, L.hills.nearShade); col(b.uTree.value, L.hills.tree);
  col(b.uTreeLit.value, L.hills.treeLit); b.uHaze.value = L.hills.haze;
  col(post.u.uLift.value, L.post.lift); post.u.uLiftAmt.value = L.post.liftAmt; col(post.u.uLeakCol.value, L.post.leakCol);
  applySettings(TUNE ? loadSettings(key) : defaultSettings(key)); // the game always plays the locked look; ?tune uses saved slider settings
  document.body.dataset.look = key;
  document.querySelectorAll('[data-look-btn]').forEach((el) => el.classList.toggle('on', el.dataset.lookBtn === key));
  panel?.sync();
}
function applySettings(v) {
  S = v || (TUNE ? loadSettings(lookKey) : defaultSettings(lookKey));
  const U = shared;
  U.uDabScale.value = S.dabScale; U.uSheepDab.value = S.sheepDab; U.uBankDab.value = S.bankDab; U.uStretch.value = S.stretch;
  U.uRough.value = S.rough; U.uDry.value = S.dry; U.uSoft.value = S.soft; U.uSquare.value = S.square; U.uEdgeDark.value = S.edgeDark;
  U.uRotJit.value = S.rotJit; U.uScatter.value = S.scatter; U.uDropout.value = S.dropout; U.uJitter.value = S.jitter;
  U.uBoilFps.value = S.boil; post.u.uBoilFps.value = S.boil; U.uTones.value = S.tones; U.uShadowAmt.value = S.shadowAmt;
  const a = (S.lightAngle * Math.PI) / 180; U.uLightDir.value.set(Math.cos(a) * 0.66, 0.75, Math.sin(a) * 0.66).normalize();
  PATH.leapH = S.leapH;
  U.uFogAmt.value = S.fog; U.uFlowers.value = S.flowers ?? 0.6; U.uFlowerSize.value = S.flowerSize ?? 1; U.uFringe.value = S.fringe ?? 1; U.uBushes.value = S.bushes ?? 1; backdrop.u.uMist.value = S.mist ?? 0.8; backdrop.u.uFarLift.value = S.farLift ?? 0.3; backdrop.u.uWind.value = S.wind ?? 1;
  const P = post.u; P.uGrain.value = S.grain; P.uGrainSize.value = S.grainSize; P.uPaper.value = S.paper; P.uFlecks.value = S.flecks;
  P.uDesat.value = S.desat; P.uVignette.value = S.vignette;
  P.uGlow.value = S.glow; P.uGlowSize.value = S.glowSize; P.uGlowThr.value = S.glowThr; P.uClump.value = S.clump; P.uChroma.value = S.chroma;
  P.uMottle.value = S.mottle; P.uLeak.value = S.leak; P.uBlur.value = S.blur; P.uEmboss.value = S.emboss;
}
let panel = null;

// ---- the line of sheep ----
const rng = mulberry32(params.has('seed') ? +params.get('seed') : (Date.now() % 100000));
let clock = 0, whiteCrossed = 0, tally = 0;
// ---- endless: sheep keep coming, the count keeps going ----
let mode = 'play', nextAt = 0.4, darkRun = 0;
// mostly white sheep, never three dark ones in a row
function nextDark() { const d = darkRun < 2 && rng() < S.darkRatio; darkRun = d ? darkRun + 1 : 0; return d; }
function spawn(at, dark) {
  const s = pool.find((p) => !p.active); if (!s) return;
  s.active = true; s.born = at; s.lag = 0; s.react = null; s.phase = 'walk'; s.pos = null; s.dark = dark; s.tapped = false; s.vary = 0.92 + rng() * 0.16; s.counted = false; s.wobble = rng();
  s.mesh.material.uniforms.uVariant.value = s.refl.material.uniforms.uVariant.value = s.dark ? 1 : 0;
  s.mesh.visible = true;
}
function step(dt) {
  clock += dt;
  while (clock >= nextAt) { spawn(nextAt, nextDark()); nextAt += S.gap * (0.7 + rng() * 0.6); }
  // 60 = fully smooth: the sheep move on every screen refresh (120 Hz phones included); lower values step the motion like hand-drawn frames
  const smooth = S.animFps >= 60;
  const ts = smooth ? clock : Math.floor(clock * S.animFps) / S.animFps;
  let k = 0;
  for (const s of pool) {
    if (!s.active) continue;
    const U = s.mesh.material.uniforms, bones = U.uBones.value;
    // a startled sheep hangs in the air: its leap clock slows for a moment
    if (s.react) { s.react.tau += dt; s.lag += dt * (1 - hangSpeed(s.react.tau)); }
    const sz = S.sheepSize * s.vary;
    const st = poseSheep(ts - s.born - s.lag, groundY, bones, s.wobble, sz, s.react && { ...s.react, tau: smooth ? s.react.tau : Math.floor(s.react.tau * S.animFps) / S.animFps });
    s.phase = st.phase; s.pos = st;
    if (s.react) {
      const tau = s.react.tau;
      U.uEye.value = 1; U.uPuff.value = 0; // no eye pop or wool frizz: kept calm
      if (tau > REACT_LEN) { s.react = null; U.uEye.value = 1; U.uPuff.value = 0; }
    }
    s.refl.visible = false; // mirrored sheep read as extra sheep under the water, so off for now
    if (st.phase === 'land' && !s.counted) { s.counted = true; if (!s.dark) whiteCrossed++; }
    if (st.done) { s.active = false; s.mesh.visible = s.refl.visible = false; continue; }
    // shadow data: x, z, height above the ground, ground y (+100 marks it active); none while over the gorge
    if (st.phase !== 'leap') shared.uSheep.value[k++].set(st.x, st.z, Math.max(0, st.y - st.ground), st.ground + 100);
  }
  for (; k < MAX_SHEEP; k++) shared.uSheep.value[k].set(0, 0, 0, 0);
  stepFur(dt);
}

function render() {
  shared.uTime.value = clock; post.u.uTime.value = clock;
  const t = clock * 0.08;
  camera.position.copy(CAM).add(new THREE.Vector3(Math.sin(t) * 0.12, Math.sin(t * 0.7) * 0.05, 0));
  camera.lookAt(TARGET);
  renderer.setRenderTarget(rtSky); renderer.render(backScene, camera);
  renderer.setRenderTarget(rt); renderer.render(scene, camera);
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}

// ---- counting UI ----
const tallyEl = document.querySelector('#tally');
const checkEl = document.querySelector('#check');
function bump() {
  tally++; tallyEl.textContent = tally;
  tallyEl.classList.remove('pop'); void tallyEl.offsetWidth; tallyEl.classList.add('pop');
  document.body.classList.add('started');
}
function check() { checkEl.textContent = `you counted ${tally}, and ${whiteCrossed} white sheep made it across`; checkEl.classList.add('show'); }
function reset() { tally = 0; whiteCrossed = 0; tallyEl.textContent = '0'; checkEl.classList.remove('show'); }
// tapping a sheep in mid-air startles it: find the leaping sheep under the cursor
const v3 = new THREE.Vector3();
function toScreen(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) * STAGE / 2, (1 - v3.y) * STAGE_H / 2]; }
function tapSheep(px, py) {
  let best = null, bestD = Infinity;
  for (const s of pool) {
    if (!s.active || s.phase !== 'leap' || s.tapped || !s.pos) continue; // each sheep counts once, and only in mid-air
    const sz = S.sheepSize * s.vary;
    const [cx, cy] = toScreen(s.pos.x, s.pos.y + 0.6 * sz, s.pos.z);
    const [ex] = toScreen(s.pos.x + 0.75 * sz, s.pos.y + 0.6 * sz, s.pos.z);
    const r = Math.max(24, Math.abs(ex - cx) * 1.35); // a forgiving target: the sheep are tiny
    const d = Math.hypot(px - cx, py - cy);
    if (d < r && d < bestD) { best = { s, dx: cx - px, dy: py - cy }; bestD = d; }
  }
  if (!best) return false;
  let { dx, dy } = best; const l = Math.hypot(dx, dy);
  if (l < 2) { dx = 0.5; dy = 1; } // tapped dead centre: pop it up and forward
  const n = Math.hypot(dx, dy);
  best.s.tapped = true;
  best.s.react = { tau: 0, dx: dx / n, dy: dy / n, spin: dx >= 0 ? -1 : 1 };
  puffFur(best.s, best.s.pos, S.sheepSize * best.s.vary, best.s.react);
  return best.s;
}
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const r = canvas.getBoundingClientRect();
  press((e.clientX - r.left) * STAGE / r.width, (e.clientY - r.top) * STAGE_H / r.height);
});
function press(px, py) {
  // a tap on a sheep in mid-air nudges it; only white sheep add to the count. Taps on the sky or the grass do nothing
  if (px === undefined) return;
  const s = tapSheep(px, py);
  if (s && !s.dark) bump();
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') e.preventDefault();
  if (!TUNE) return;
  if (e.key === '1') applyLook('A'); if (e.key === '2') applyLook('B'); if (e.key === '3') applyLook('C');
  if (e.key === 'c' || e.key === 'C') check(); if (e.key === 'r' || e.key === 'R') reset();
});
document.querySelectorAll('[data-look-btn]').forEach((el) => el.addEventListener('click', () => applyLook(el.dataset.lookBtn)));
document.querySelector('#checkBtn').addEventListener('click', check);
document.querySelector('#resetBtn').addEventListener('click', reset);
function setStageMode() { document.body.dataset.mode = mode; }

applyLook(params.get('look') || 'A');
setStageMode();
// open on a line already on its way, so the painting is alive from the first frame
for (let a = 11; a > 0; a -= S.gap * (0.85 + rng() * 0.35)) spawn(-a, nextDark());
panel = buildPanel(document.querySelector('#panel'), () => lookKey, () => S, (v) => applySettings(v));
panel.sync();
document.querySelector('#togglePanel').addEventListener('click', () => document.body.classList.toggle('nopanel'));
if (!TUNE) document.body.classList.add('nopanel', 'game');
let last = performance.now();
const manual = params.has('manual');
// smooth out small timing jitter between frames, so motion advances evenly
let dtS = 1 / 60;
// if the phone can't keep up, draw at a slightly lower resolution rather than drop frames
let perfN = 0, perfSum = 0, perfStart = 0;
// a small frame-rate readout for checking phones: tap the count three times quickly (or press F) to show or hide it
const fpsEl = document.createElement('div'); fpsEl.id = 'fps'; tallyEl.parentElement.appendChild(fpsEl);
let fpsOn = false, fpsAcc = 0, fpsN = 0, taps = [];
function fpsTick(raw) {
  if (!fpsOn) return; fpsAcc += raw; fpsN++;
  if (fpsAcc > 0.5) { fpsEl.textContent = `${Math.round(fpsN / fpsAcc)} fps · ${dpr.toFixed(2)}x`; fpsAcc = 0; fpsN = 0; }
}
function toggleFps() { fpsOn = !fpsOn; fpsEl.style.display = fpsOn ? 'block' : 'none'; fpsEl.textContent = '…'; }
tallyEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); const t = performance.now(); taps = taps.filter((x) => t - x < 900); taps.push(t); if (taps.length >= 3) { taps = []; toggleFps(); } });
window.addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') toggleFps(); });
function setScale(r) {
  dpr = r; renderer.setPixelRatio(r); renderer.setSize(STAGE, STAGE_H, false);
  rt.setSize(Math.round(STAGE * r), Math.round(STAGE_H * r));
  post.u.uRes.value.set(Math.round(STAGE * r), Math.round(STAGE_H * r)); post.u.uScale.value = r;
  rtSky.setSize(...skySize()); skyQuad.material.uniforms.uRes.value.set(Math.round(STAGE * r), Math.round(STAGE_H * r));
}
function watchSpeed(raw, now) {
  if (manual || dpr <= 1) return;
  if (!perfStart) perfStart = now;
  if (now - perfStart < 1000) return; // let the page settle first
  perfN++; perfSum += raw;
  if (perfN >= 40) {
    if (perfSum / perfN > 1 / 50) { setScale(Math.max(1, dpr - 0.25)); perfStart = now; } // slower than 50 fps: step down
    perfN = 0; perfSum = 0;
  }
}
function loop(now) {
  const raw = Math.min(0.25, (now - last) / 1000); last = now;
  fpsTick(raw);
  dtS = raw > 0.05 ? raw : dtS + (raw - dtS) * 0.3;
  watchSpeed(raw, now);
  if (!manual) step(dtS);
  render();
  requestAnimationFrame(loop);
}
// test hook for screenshots
window.__sheep = { fur: () => fur.slice(0, 3).map((f) => [f.x.toFixed(2), f.y.toFixed(2), f.z.toFixed(2), f.size.toFixed(3), f.age.toFixed(2)]).concat([fur.length]), dbg: () => pool.filter((p) => p.react).map((p) => ({ ph: p.phase, x: p.pos.x.toFixed(2), y: p.pos.y.toFixed(2), tau: p.react.tau.toFixed(2), lag: p.lag.toFixed(2), vis: p.mesh.visible, act: p.active, eye: p.mesh.material.uniforms.uEye.value, puff: p.mesh.material.uniforms.uPuff.value })), tapSheep, leapers: () => pool.filter((p) => p.active && p.phase === 'leap').map((p) => { const sz = S.sheepSize * p.vary; return [...toScreen(p.pos.x, p.pos.y + 0.6 * sz, p.pos.z), p.dark, p.tapped]; }), step: (s) => { for (let i = 0; i < s * 30; i++) step(1 / 30); render(); }, applyLook, render, state: () => ({ clock, whiteCrossed, tally, mode }), press };
step(0); render();
requestAnimationFrame(loop);
