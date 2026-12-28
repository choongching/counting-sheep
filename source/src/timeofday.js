// Time of day: the real sun height at the player's time and place drives the whole painting.
// Day is the locked Sunlit hills look, untouched. Night, dusk and dawn are painted colour sets
// keyed by sun height (degrees above the horizon), blended in OKLab with smooth, overshoot-free curves,
// so dusk runs gold -> coral -> rose -> violet -> indigo and never passes through grey mud.
import { LOOKS } from './looks.js';

// ---------- where the player is (no permission prompt: the browser's time zone is enough) ----------
// rough coordinates for common zones; anything else falls back to the UTC offset
const ZONES = {
  'Asia/Kuala_Lumpur': [3.1, 101.7], 'Asia/Kuching': [1.6, 110.3], 'Asia/Singapore': [1.35, 103.8], 'Asia/Jakarta': [-6.2, 106.8],
  'Asia/Bangkok': [13.75, 100.5], 'Asia/Ho_Chi_Minh': [10.8, 106.7], 'Asia/Manila': [14.6, 121.0], 'Asia/Hong_Kong': [22.3, 114.2],
  'Asia/Shanghai': [31.2, 121.5], 'Asia/Taipei': [25.0, 121.5], 'Asia/Tokyo': [35.7, 139.7], 'Asia/Seoul': [37.6, 127.0],
  'Asia/Kolkata': [22.6, 88.4], 'Asia/Calcutta': [22.6, 88.4], 'Asia/Dubai': [25.2, 55.3], 'Asia/Karachi': [24.9, 67.0], 'Asia/Dhaka': [23.8, 90.4],
  'Asia/Jerusalem': [31.8, 35.2], 'Asia/Riyadh': [24.7, 46.7], 'Asia/Tehran': [35.7, 51.4], 'Asia/Brunei': [4.9, 114.9],
  'Australia/Sydney': [-33.9, 151.2], 'Australia/Melbourne': [-37.8, 145.0], 'Australia/Brisbane': [-27.5, 153.0], 'Australia/Perth': [-31.95, 115.9],
  'Australia/Adelaide': [-34.9, 138.6], 'Pacific/Auckland': [-36.85, 174.8],
  'Europe/London': [51.5, -0.1], 'Europe/Dublin': [53.3, -6.3], 'Europe/Lisbon': [38.7, -9.1], 'Europe/Paris': [48.85, 2.35], 'Europe/Berlin': [52.5, 13.4],
  'Europe/Madrid': [40.4, -3.7], 'Europe/Rome': [41.9, 12.5], 'Europe/Amsterdam': [52.4, 4.9], 'Europe/Brussels': [50.85, 4.35], 'Europe/Zurich': [47.4, 8.5],
  'Europe/Stockholm': [59.3, 18.1], 'Europe/Oslo': [59.9, 10.75], 'Europe/Copenhagen': [55.7, 12.6], 'Europe/Helsinki': [60.2, 24.9],
  'Europe/Warsaw': [52.2, 21.0], 'Europe/Vienna': [48.2, 16.4], 'Europe/Prague': [50.1, 14.4], 'Europe/Athens': [37.98, 23.7], 'Europe/Istanbul': [41.0, 29.0], 'Europe/Moscow': [55.75, 37.6],
  'America/New_York': [40.7, -74.0], 'America/Toronto': [43.7, -79.4], 'America/Chicago': [41.9, -87.6], 'America/Denver': [39.7, -105.0],
  'America/Phoenix': [33.45, -112.1], 'America/Los_Angeles': [34.05, -118.25], 'America/Vancouver': [49.3, -123.1], 'America/Anchorage': [61.2, -149.9],
  'America/Mexico_City': [19.4, -99.1], 'America/Sao_Paulo': [-23.55, -46.6], 'America/Buenos_Aires': [-34.6, -58.4], 'America/Argentina/Buenos_Aires': [-34.6, -58.4],
  'America/Bogota': [4.7, -74.1], 'America/Lima': [-12.05, -77.05], 'America/Santiago': [-33.45, -70.65], 'Pacific/Honolulu': [21.3, -157.85],
  'Africa/Cairo': [30.05, 31.25], 'Africa/Lagos': [6.5, 3.4], 'Africa/Nairobi': [-1.3, 36.8], 'Africa/Johannesburg': [-26.2, 28.05],
};
export function guessPlace() {
  let zone = '';
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* old browser */ }
  if (ZONES[zone]) return { lat: ZONES[zone][0], lon: ZONES[zone][1], zone };
  const off = -new Date().getTimezoneOffset() / 60; // hours east of UTC
  return { lat: 25, lon: off * 15, zone: zone || 'unknown' };
}

// ---------- the sun (NOAA's short formula, good to well under a degree) ----------
export function sunAt(date, lat, lon) {
  const rad = Math.PI / 180;
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const doy = Math.floor((date.getTime() - start) / 86400000);
  const hUTC = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const g = (2 * Math.PI / 365) * (doy + (hUTC - 12) / 24);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  let tst = hUTC * 60 + eqt + 4 * lon; tst = ((tst % 1440) + 1440) % 1440;
  const ha = tst / 4 - 180; // hour angle in degrees: negative before noon
  const cz = Math.sin(lat * rad) * Math.sin(decl) + Math.cos(lat * rad) * Math.cos(decl) * Math.cos(ha * rad);
  return { elev: 90 - Math.acos(Math.max(-1, Math.min(1, cz))) / rad, ha };
}
// moon phase 0..1 (0 new, 0.5 full) from a known new moon
export function moonPhase(date) {
  const days = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
  return (((days / 29.530588853) % 1) + 1) % 1;
}

// ---------- colour maths ----------
const hex2rgb = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.max(0, c) ** (1 / 2.4) - 0.055);
function rgb2lab([r, g, b]) {
  r = toLin(r); g = toLin(g); b = toLin(b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function lab2rgb([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const c = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return c.map((v) => Math.min(1, Math.max(0, toSrgb(v))));
}
const labOf = (h) => rgb2lab(hex2rgb(h));
const mixHex = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return '#' + A.map((v, i) => Math.round((v + (B[i] - v) * t) * 255).toString(16).padStart(2, '0')).join(''); };
// a painter's grade: pull toward a light colour (glaze), set value and saturation, all in OKLab
function grade(hex, { glaze = '#ffffff', amt = 0, val = 1, sat = 1, cool = 0 }) {
  let [L, a, b] = rgb2lab(hex2rgb(hex));
  const [gL, ga, gb] = labOf(glaze);
  L = L * val; a *= sat; b *= sat;
  a += (ga - a) * amt; b += (gb - b) * amt; L += (gL * val - L) * amt * 0.35;
  b -= cool * 0.03; a += cool * 0.004;
  return lab2rgb([L, a, b]);
}

// ---------- the painted keys ----------
const A = LOOKS.A;
const dayPal = A.pal;
// palette for a key = graded day palette, with hand-picked overrides where the grade isn't enough
function pal(g, over = {}) { return dayPal.map((h, i) => (over[i] ? hex2rgb(over[i]) : grade(h, g))); }

// every key: sun height e (degrees), colours, and film/scene numbers relative to CC's day tuning
const DAY = {
  e: 22, pal: dayPal.map(hex2rgb), fog: A.fog, shadowTint: A.shadowTint, lightTint: A.lightTint,
  sky: { top: A.sky.top, bot: A.sky.bot, cloud: A.sky.cloud, cloudShade: A.sky.cloudShade, glow: '#fff2cf' },
  hills: { ...A.hills }, leakCol: A.post.leakCol, lift: A.post.lift, page: '#eee8dc',
  n: { glow: 0, glowThr: 0, leak: 0, vignette: 0, desat: 0, shadowAmt: 0, mist: 0, fog: 0, grain: 0, liftAmt: 0, horizon: 0, sun: 0, stars: 0, flies: 0, moon: 0, cloudRim: 0, lightAng: 10, lightY: 0.75 },
};
const NIGHT = {
  e: -16,
  pal: pal({ glaze: '#8f97d6', amt: 0.55, val: 0.6, sat: 0.55 }, {
    0: '#dfe2f0', 1: '#cfd3e6', 2: '#1e1d2a', 3: '#1c1b26', 4: '#2c2838', 5: '#24212f', 6: '#c8c9de', 7: '#c2c4da', 8: '#a06a86',
    9: '#22344a', 10: '#2f4b57', 11: '#47686c', 12: '#6f74a8', 13: '#7a6a96', 14: '#646a92', 15: '#fff3a6', 16: '#535a8c', 17: '#2c3058',
  }),
  fog: '#2d3462', shadowTint: '#232a5c', lightTint: '#c9d4ff',
  sky: { top: '#141a44', bot: '#3c4483', cloud: '#56608f', cloudShade: '#2a3062', glow: '#6a74b8' },
  hills: { far: '#323a70', midLit: '#3a4a6e', midShade: '#2a3158', nearLit: '#2d3d55', nearShade: '#222a48', tree: '#1a2038', treeLit: '#34466a', haze: 0.3 },
  leakCol: '#7d8cff', lift: '#1c2246', page: '#1b1f36',
  n: { glow: 0.22, glowThr: -0.08, leak: -0.28, vignette: 0.16, desat: 0.04, shadowAmt: -0.06, mist: -0.18, fog: 0.06, grain: 0.03, liftAmt: 0.02, horizon: 0.15, sun: 0, stars: 1, flies: 1, moon: 1, cloudRim: 0.55, lightAng: 150, lightY: 0.62 },
};
// dusk: the sun sets behind the right-hand hills
const DUSK = [
  NIGHT,
  { e: -10, pal: pal({ glaze: '#8a86d0', amt: 0.5, val: 0.68, sat: 0.62 }, { 0: '#e4e0f0', 1: '#d6d1e6', 6: '#d2cde0', 7: '#cac6dc', 15: '#fff3a6' }),
    fog: '#3e4278', shadowTint: '#2c2f6c', lightTint: '#c7c2ff',
    sky: { top: '#1d2458', bot: '#6c6aa8', cloud: '#6f6aa0', cloudShade: '#383c74', glow: '#a88cc8' },
    hills: { far: '#3f4482', midLit: '#4a5580', midShade: '#343a68', nearLit: '#36456a', nearShade: '#2a3156', tree: '#1f2540', treeLit: '#3f5079', haze: 0.3 },
    leakCol: '#9b8cff', lift: '#252858', page: '#25284a',
    n: { ...NIGHT.n, stars: 0.55, flies: 0.75, moon: 0.85, horizon: 0.45, glow: 0.16, leak: -0.25, vignette: 0.13, cloudRim: 0.4, lightAng: -20, lightY: 0.5 } },
  { e: -7.2, pal: pal({ glaze: '#b49ad6', amt: 0.46, val: 0.74, sat: 0.7 }, { 0: '#ebe0ee', 1: '#ddd2e4', 6: '#dacfe0', 7: '#d2c8da', 15: '#fff3a6' }),
    fog: '#5a5590', shadowTint: '#383674', lightTint: '#e8b8e0',
    sky: { top: '#2a3478', bot: '#a98ac0', cloud: '#a690c0', cloudShade: '#4a4a88', glow: '#d79ab8' },
    hills: { far: '#5a5a94', midLit: '#66698e', midShade: '#48497a', nearLit: '#525a7e', nearShade: '#3c4066', tree: '#2c3050', treeLit: '#5a6488', haze: 0.31 },
    leakCol: '#d0a0f0', lift: '#2e2c5e', page: '#463f68',
    n: { ...DAY.n, stars: 0.3, flies: 0.5, moon: 0.65, horizon: 0.7, glow: 0.14, glowThr: -0.06, leak: -0.18, vignette: 0.1, shadowAmt: -0.02, mist: -0.12, fog: 0.03, cloudRim: 0.7, lightAng: -22, lightY: 0.4 } },
  { e: -4.5, pal: pal({ glaze: '#e8a2c0', amt: 0.4, val: 0.8, sat: 0.8 }, { 0: '#f3e1e6', 1: '#e6d2dc', 6: '#e4d0d8', 7: '#dccad3', 15: '#fff1b0' }),
    fog: '#7a6aa6', shadowTint: '#463f86', lightTint: '#ffb0b8',
    sky: { top: '#3a4890', bot: '#e79fb0', cloud: '#e6a6bc', cloudShade: '#6c6299', glow: '#ffb0a0' },
    hills: { far: '#7a6ea8', midLit: '#8a7ea4', midShade: '#5c5888', nearLit: '#6f6d8e', nearShade: '#4e4f78', tree: '#3a3d62', treeLit: '#7b7ea0', haze: 0.32 },
    leakCol: '#ff9fb0', lift: '#3a3466', page: '#6e5f86',
    n: { ...DAY.n, stars: 0.12, flies: 0.3, moon: 0.45, horizon: 1, glow: 0.12, glowThr: -0.04, leak: -0.05, vignette: 0.08, shadowAmt: 0.02, desat: 0, mist: -0.06, cloudRim: 1, lightAng: -25, lightY: 0.3 } },
  { e: 0.5, pal: pal({ glaze: '#ffb07a', amt: 0.42, val: 0.94, sat: 0.95 }, { 0: '#fbe6d4', 1: '#f0d8c4', 6: '#f2dcc8', 7: '#e9d1bd', 11: '#f2b85a', 16: '#efb48a', 17: '#8a72a6' }),
    fog: '#c99aae', shadowTint: '#6a5aa6', lightTint: '#ffa070',
    sky: { top: '#6f86c4', bot: '#ffab86', cloud: '#ffc6a6', cloudShade: '#a888b4', glow: '#ff9a62' },
    hills: { far: '#a88fb6', midLit: '#c8a49a', midShade: '#8a80aa', nearLit: '#b49a8c', nearShade: '#7c7aa0', tree: '#6a6a90', treeLit: '#c0a48a', haze: 0.35 },
    leakCol: '#ff9a6a', lift: '#4a3a5a', page: '#e9c9b6',
    n: { ...DAY.n, sun: 1, horizon: 1, glow: 0.1, leak: 0.2, shadowAmt: 0.1, vignette: 0.05, moon: 0.15, cloudRim: 1, lightAng: -15, lightY: 0.22 } },
  { e: 7, pal: pal({ glaze: '#ffd08a', amt: 0.3, val: 1.0, sat: 1.04 }, { 11: '#f4cf52', 16: '#e9c79a' }),
    fog: '#d7c0c4', shadowTint: '#7a70bc', lightTint: '#ffc57a',
    sky: { top: '#86aade', bot: '#ffd7a2', cloud: '#fff0d8', cloudShade: '#c6bad0', glow: '#ffcf8a' },
    hills: { far: '#b2aed0', midLit: '#cdd09a', midShade: '#99a0c4', nearLit: '#b7c07a', nearShade: '#8e9ec0', tree: '#8090b4', treeLit: '#c6ca8a', haze: 0.35 },
    leakCol: '#ffc070', lift: '#40405e', page: '#f1e2cc',
    n: { ...DAY.n, sun: 1, horizon: 0.5, leak: 0.12, shadowAmt: 0.08, glow: 0.05, cloudRim: 0.45, lightAng: -5, lightY: 0.45 } },
  DAY,
];
// dawn: cooler, pearly and mistier; the sun comes up behind the left-hand hills
const DAWN = [
  NIGHT,
  { e: -10, pal: pal({ glaze: '#8a9ad6', amt: 0.5, val: 0.68, sat: 0.6 }, { 0: '#e2e4f2', 1: '#d4d7e8', 6: '#d0d2e2', 7: '#c8cade', 15: '#fff3a6' }),
    fog: '#3e4a80', shadowTint: '#2a3270', lightTint: '#c2cdff',
    sky: { top: '#1c2860', bot: '#6a76b2', cloud: '#6a74a6', cloudShade: '#363f78', glow: '#9a9ed2' },
    hills: { far: '#3d4886', midLit: '#465a84', midShade: '#323c6c', nearLit: '#34486c', nearShade: '#28325a', tree: '#1e2642', treeLit: '#3c527c', haze: 0.3 },
    leakCol: '#8fa0ff', lift: '#22285a', page: '#262c4e',
    n: { ...NIGHT.n, stars: 0.5, flies: 0.4, moon: 0.7, horizon: 0.4, glow: 0.15, leak: -0.25, vignette: 0.12, mist: 0.0, cloudRim: 0.35, lightAng: 170, lightY: 0.5 } },
  { e: -4, pal: pal({ glaze: '#c6a8e0', amt: 0.42, val: 0.82, sat: 0.75 }, { 0: '#eee6f2', 1: '#e0d8ea', 6: '#dfd6e6', 7: '#d7cfe0' }),
    fog: '#8a86ba', shadowTint: '#4a4c90', lightTint: '#ffc6d0',
    sky: { top: '#4a5ca2', bot: '#e8b6c6', cloud: '#e2bed4', cloudShade: '#7a76aa', glow: '#ffc2b4' },
    hills: { far: '#8a88bc', midLit: '#9a96b8', midShade: '#6a6c9c', nearLit: '#7c80a0', nearShade: '#5a6088', tree: '#454a70', treeLit: '#8a90ae', haze: 0.34 },
    leakCol: '#ffb4c6', lift: '#3a3a6a', page: '#8a7ea0',
    n: { ...DAY.n, stars: 0.1, flies: 0.05, moon: 0.4, horizon: 0.9, glow: 0.1, leak: -0.08, vignette: 0.07, mist: 0.18, cloudRim: 0.9, lightAng: 175, lightY: 0.3 } },
  { e: 1, pal: pal({ glaze: '#ffc2a0', amt: 0.36, val: 0.96, sat: 0.92 }, { 0: '#fbeadc', 1: '#f0dece', 6: '#f2e0d0', 7: '#e9d6c4', 16: '#efc4a4', 17: '#8c80b0' }),
    fog: '#cfb2c4', shadowTint: '#6e66ae', lightTint: '#ffbe90',
    sky: { top: '#86a2d6', bot: '#ffc7a6', cloud: '#ffdcc6', cloudShade: '#b4a6c8', glow: '#ffb486' },
    hills: { far: '#b4a8cc', midLit: '#cbbfa8', midShade: '#9692b8', nearLit: '#bcb4a0', nearShade: '#8a8eb2', tree: '#767ea4', treeLit: '#c8b89a', haze: 0.36 },
    leakCol: '#ffb488', lift: '#45405e', page: '#ecd4c6',
    n: { ...DAY.n, sun: 1, horizon: 0.9, glow: 0.08, leak: 0.12, shadowAmt: 0.06, mist: 0.15, moon: 0.12, cloudRim: 0.8, lightAng: 165, lightY: 0.22 } },
  { e: 8, pal: pal({ glaze: '#ffe2b0', amt: 0.22, val: 1.0, sat: 1.0 }),
    fog: '#ccc6dc', shadowTint: '#7c80c4', lightTint: '#ffe0a8',
    sky: { top: '#8eb6e4', bot: '#fbe4c0', cloud: '#fff6e6', cloudShade: '#ccccdc', glow: '#ffe0a8' },
    hills: { far: '#a8b0d2', midLit: '#c8d4a2', midShade: '#96a2c6', nearLit: '#adc27c', nearShade: '#8c9ec0', tree: '#8092b6', treeLit: '#bccd8e', haze: 0.36 },
    leakCol: '#ffd49a', lift: '#3c4668', page: '#f0e6d6',
    n: { ...DAY.n, sun: 1, horizon: 0.35, leak: 0.05, mist: 0.08, cloudRim: 0.3, lightAng: 120, lightY: 0.5 } },
  DAY,
];

// flatten a key into one long vector of numbers (OKLab for colours), so curves run per channel
const COLS = ['fog', 'shadowTint', 'lightTint', 'leakCol', 'lift', 'page', 'sky.top', 'sky.bot', 'sky.cloud', 'sky.cloudShade', 'sky.glow',
  'hills.far', 'hills.midLit', 'hills.midShade', 'hills.nearLit', 'hills.nearShade', 'hills.tree', 'hills.treeLit'];
const NUMS = Object.keys(DAY.n);
const get = (k, path) => path.split('.').reduce((o, p) => o[p], k);
function flatten(k) {
  const v = [];
  k.pal.forEach((c) => v.push(...rgb2lab(c)));
  COLS.forEach((p) => v.push(...labOf(get(k, p))));
  v.push(k.hills.haze);
  NUMS.forEach((p) => v.push(k.n[p]));
  return v;
}
// monotone cubic (Fritsch-Carlson): smooth through every key, never overshoots between them
function makeCurve(keys) {
  const xs = keys.map((k) => k.e), ys = keys.map(flatten), n = xs.length, D = ys[0].length;
  const m = Array.from({ length: n }, () => new Float64Array(D));
  for (let d = 0; d < D; d++) {
    const del = []; for (let i = 0; i < n - 1; i++) del.push((ys[i + 1][d] - ys[i][d]) / (xs[i + 1] - xs[i]));
    m[0][d] = 0; m[n - 1][d] = 0; // ease into the full night and full day
    for (let i = 1; i < n - 1; i++) m[i][d] = del[i - 1] * del[i] <= 0 ? 0 : (del[i - 1] + del[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (del[i] === 0) { m[i][d] = m[i + 1][d] = 0; continue; }
      const a = m[i][d] / del[i], b = m[i + 1][d] / del[i], s = a * a + b * b;
      if (s > 9) { const t = 3 / Math.sqrt(s); m[i][d] = t * a * del[i]; m[i + 1][d] = t * b * del[i]; }
    }
  }
  return (e) => {
    const out = new Float64Array(D);
    if (e <= xs[0]) return Float64Array.from(ys[0]);
    if (e >= xs[n - 1]) return Float64Array.from(ys[n - 1]);
    let i = 0; while (e > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (e - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
    for (let d = 0; d < D; d++) out[d] = h00 * ys[i][d] + h10 * h * m[i][d] + h01 * ys[i + 1][d] + h11 * h * m[i + 1][d];
    return out;
  };
}
const duskCurve = makeCurve(DUSK), dawnCurve = makeCurve(DAWN);

// one painted moment: sun height e and how "morning" it is (0 evening, 1 morning) -> every colour and number
export function paletteAt(e, morning) {
  const a = duskCurve(e), b = dawnCurve(e), v = a.map((x, i) => x + (b[i] - x) * morning);
  let o = 0; const rgb = () => { const c = lab2rgb([v[o], v[o + 1], v[o + 2]]); o += 3; return c; };
  const pal = dayPal.map(() => rgb());
  const out = { pal };
  COLS.forEach((p) => { const parts = p.split('.'); const c = rgb(); if (parts.length === 1) out[p] = c; else (out[parts[0]] ||= {})[parts[1]] = c; });
  out.hills.haze = v[o++];
  out.n = {}; NUMS.forEach((p) => { out.n[p] = v[o++]; });
  return out;
}

// ---------- the clock: real time, or a preview time you can scrub ----------
export function makeClock(params) {
  const place = guessPlace();
  if (params.has('lat')) place.lat = +params.get('lat');
  if (params.has('lon')) place.lon = +params.get('lon');
  let offsetMs = 0, speed = params.has('speed') ? +params.get('speed') : 1, base = Date.now(), perfBase = performance.now();
  const clock = {
    place,
    now() { return new Date(base + (performance.now() - perfBase) * speed + offsetMs); },
    setTimeOfDay(hours) { // jump to this local time today, keeping speed
      const d = clock.now(); const t = new Date(d); t.setHours(0, 0, 0, 0);
      offsetMs += t.getTime() + hours * 3600000 - d.getTime();
    },
    setSpeed(s) { const d = clock.now(); speed = s; base = d.getTime(); perfBase = performance.now(); offsetMs = 0; },
    live() { offsetMs = 0; speed = 1; base = Date.now(); perfBase = performance.now(); },
    get speed() { return speed; },
  };
  if (params.has('time')) { const [h, m = 0] = params.get('time').split(':').map(Number); clock.setTimeOfDay(h + m / 60); }
  return clock;
}

// everything the scene needs for one frame
export function sceneAt(date, place) {
  const { elev, ha } = sunAt(date, place.lat, place.lon);
  // morning weight: 1 before noon, 0 after, eased across noon and midnight so the two curves never jump
  const s = Math.sin(ha * Math.PI / 180); // -1 at 6 am, +1 at 6 pm
  const morning = 0.5 - 0.5 * Math.max(-1, Math.min(1, s * 2.2));
  const p = paletteAt(elev, morning);
  return { ...p, elev, ha, morning, phase: moonPhase(date), hours: date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600 };
}
export { mixHex };
