// The tuning panel: every slider maps to one setting; settings are saved per look in this browser.
import { LOOKS } from './looks.js';

export const CONTROLS = [
  { g: 'Brush dabs' },
  { k: 'dabScale', label: 'Dab size, everything', min: 0.3, max: 2.5, step: 0.01 },
  { k: 'sheepDab', label: 'Dab size, sheep', min: 0.3, max: 2.5, step: 0.01 },
  { k: 'bankDab', label: 'Dab size, grass and banks', min: 0.3, max: 2.5, step: 0.01 },
  { k: 'stretch', label: 'Stroke length', min: 0.4, max: 3, step: 0.01 },
  { k: 'rough', label: 'Ragged edges', min: 0, max: 1.5, step: 0.01 },
  { k: 'dry', label: 'Dry-brush gaps', min: 0, max: 1, step: 0.01 },
  { k: 'soft', label: 'Stippled edges', min: 0, max: 1, step: 0.01 },
  { k: 'square', label: 'Round to square', min: 0, max: 1, step: 0.01 },
  { k: 'edgeDark', label: 'Paint pooling at edges', min: 0, max: 2, step: 0.01 },
  { k: 'rotJit', label: 'Stroke angle wobble', min: 0, max: 3.14, step: 0.01 },
  { g: 'Loose, unfinished feel' },
  { k: 'scatter', label: 'Loose dabs drifting off', min: 0, max: 3, step: 0.01 },
  { k: 'dropout', label: 'Unpainted gaps', min: 0, max: 0.6, step: 0.01 },
  { k: 'jitter', label: 'Boil wobble', min: 0, max: 0.6, step: 0.01 },
  { k: 'boil', label: 'Redraws per second (0 = still)', min: 0, max: 24, step: 1 },
  { g: 'Light' },
  { k: 'tones', label: 'Flat tones to smooth', min: 0, max: 1, step: 0.01 },
  { k: 'shadowAmt', label: 'Shadow strength', min: 0, max: 1, step: 0.01 },
  { k: 'lightAngle', label: 'Light direction', min: -180, max: 180, step: 1 },
  { g: 'Sheep' },
  { k: 'animFps', label: 'Motion frames per second (60 = fully smooth)', min: 4, max: 60, step: 1 },
  { k: 'sheepSize', label: 'Sheep size', min: 0.4, max: 1.4, step: 0.01 },
  { k: 'gap', label: 'Seconds between sheep', min: 0.8, max: 4, step: 0.05 },
  { k: 'leapH', label: 'Leap height', min: 0.8, max: 4, step: 0.05 },
  { k: 'darkRatio', label: 'Share of dark sheep', min: 0, max: 0.8, step: 0.01 },
  { g: 'Scene' },
  { k: 'fog', label: 'Gorge haze', min: 0, max: 1.2, step: 0.01 },
  { k: 'flowers', label: 'Flowers, how many', min: 0, max: 1, step: 0.01 },
  { k: 'flowerSize', label: 'Flowers, size', min: 0.4, max: 2.5, step: 0.01 },
  { k: 'fringe', label: 'Grass in front of sheep', min: 0, max: 2.5, step: 0.01 },
  { k: 'bushes', label: 'Bushes and tufts', min: 0, max: 1, step: 0.01 },
  { k: 'mist', label: 'Mist over the far hills', min: 0, max: 1, step: 0.01 },
  { k: 'farLift', label: 'Far hills, height', min: -0.3, max: 1, step: 0.01 },
  { k: 'wind', label: 'Cloud drift', min: 0, max: 4, step: 0.05 },
  { g: 'Film and paper' },
  { k: 'glow', label: 'Glow around bright shapes', min: 0, max: 1.5, step: 0.01 },
  { k: 'glowSize', label: 'Glow spread', min: 2, max: 24, step: 0.5 },
  { k: 'glowThr', label: 'Glow starts at brightness', min: 0.3, max: 0.95, step: 0.01 },
  { k: 'grain', label: 'Grain', min: 0, max: 0.4, step: 0.005 },
  { k: 'grainSize', label: 'Grain size', min: 1, max: 4, step: 0.5 },
  { k: 'clump', label: 'Grain clumping', min: 0, max: 1, step: 0.01 },
  { k: 'chroma', label: 'Colour in the grain', min: 0, max: 1, step: 0.01 },
  { k: 'mottle', label: 'Mottled patches', min: 0, max: 0.6, step: 0.01 },
  { k: 'leak', label: 'Warm light leak', min: 0, max: 1, step: 0.01 },
  { k: 'blur', label: 'Softness', min: 0, max: 1, step: 0.01 },
  { k: 'emboss', label: 'Embossed paper', min: 0, max: 1.2, step: 0.01 },
  { k: 'paper', label: 'Paper blotches', min: 0, max: 0.4, step: 0.005 },
  { k: 'flecks', label: 'White flecks', min: 0, max: 2, step: 0.01 },
  { k: 'desat', label: 'Faded colour', min: 0, max: 0.6, step: 0.01 },
  { k: 'vignette', label: 'Dark corners', min: 0, max: 0.8, step: 0.01 },
];

// CC's own tuning of Sunlit hills (Dec 22, 10:22 PM), used as that look's starting point
const CC_TUNING = { A: {"dabScale": 0.78, "sheepDab": 0.7, "bankDab": 0.87, "stretch": 3, "rough": 0.85, "dry": 0.31, "soft": 0.71, "square": 0.98, "edgeDark": 1.2, "rotJit": 1.8, "scatter": 0.15, "dropout": 0, "jitter": 0, "boil": 0, "tones": 0.06, "shadowAmt": 0.34, "lightAngle": 10, "animFps": 60, "sheepSize": 0.84, "gap": 2.3, "leapH": 1.5, "darkRatio": 0.2, "fog": 0.71, "mist": 0.68, "wind": 1.85, "flowers": 0.43, "flowerSize": 1.03, "fringe": 0.22, "bushes": 0.84, "farLift": 0.81, "glow": 0.4, "glowSize": 6.5, "glowThr": 0.51, "grain": 0.08, "grainSize": 1.5, "clump": 0.58, "chroma": 0.72, "mottle": 0, "leak": 0.36, "blur": 0.47, "emboss": 0.05, "paper": 0, "flecks": 0, "desat": 0, "vignette": 0.07} };

export function defaults(key) {
  const L = LOOKS[key], d = L.dab, p = L.post;
  return { ...base(key, L, d, p), ...(CC_TUNING[key] || {}) };
}
function base(key, L, d, p) {
  return {
    dabScale: d.scale, sheepDab: 1, bankDab: 1, stretch: 1, rough: d.rough, dry: d.dry, soft: d.soft, square: d.square,
    edgeDark: d.edgeDark, rotJit: 0.6, scatter: d.scatter, dropout: d.dropout, jitter: d.jitter, boil: d.boil,
    tones: 0, shadowAmt: 0.5, lightAngle: 145, animFps: 12, sheepSize: 0.5, gap: 1.9, leapH: 2.3, darkRatio: 0.36,
    fog: 0.8, mist: 0.8, wind: 1, flowers: 0.6, flowerSize: 1, fringe: 1, bushes: 1, farLift: 0.3,
    glow: p.glow, glowSize: p.glowSize, glowThr: p.glowThr, grain: p.grain, grainSize: p.grainSize, clump: p.clump, chroma: p.chroma,
    mottle: p.mottle, leak: p.leak, blur: p.blur, emboss: p.emboss, paper: p.paper, flecks: p.flecks, desat: p.desat, vignette: p.vignette,
  };
}
const store = {
  get(key) { try { return JSON.parse(localStorage.getItem('sheep-tune3-' + key) || 'null'); } catch { return null; } },
  set(key, v) { try { localStorage.setItem('sheep-tune3-' + key, JSON.stringify(v)); } catch { /* storage off */ } },
  clear(key) { try { localStorage.removeItem('sheep-tune3-' + key); } catch { /* storage off */ } },
};
export function defaultSettings(key) { return defaults(key); }
export function loadSettings(key) { return { ...defaults(key), ...(store.get(key) || {}) }; }

const fmt = (c, v) => (c.step >= 1 ? String(Math.round(v)) : (+v).toFixed(c.step < 0.01 ? 3 : 2));

export function buildPanel(el, getKey, getSettings, onChange) {
  const rows = CONTROLS.map((c) => c.g ? `<h3>${c.g}</h3>` :
    `<label class="row"><span>${c.label}</span><output id="o-${c.k}"></output>
      <input type="range" id="c-${c.k}" min="${c.min}" max="${c.max}" step="${c.step}" /></label>`).join('');
  el.innerHTML = `<div class="ph"><b>Controls</b><span id="lookName"></span></div>${rows}
    <div class="pa"><button id="copyBtn" type="button">Copy settings</button><button id="resetLook" type="button">Reset this look</button></div>
    <p id="copyNote" class="note"></p>
    <details><summary>Settings as text</summary><textarea id="setText" readonly rows="8"></textarea></details>`;
  const text = () => JSON.stringify({ look: LOOKS[getKey()].name, ...getSettings() }, null, 1);
  const sync = () => {
    const s = getSettings();
    CONTROLS.forEach((c) => { if (c.g) return; el.querySelector('#c-' + c.k).value = s[c.k]; el.querySelector('#o-' + c.k).textContent = fmt(c, s[c.k]); });
    el.querySelector('#lookName').textContent = LOOKS[getKey()].name;
    el.querySelector('#setText').value = text();
  };
  CONTROLS.forEach((c) => {
    if (c.g) return;
    el.querySelector('#c-' + c.k).addEventListener('input', (e) => {
      const s = getSettings(); s[c.k] = +e.target.value;
      el.querySelector('#o-' + c.k).textContent = fmt(c, s[c.k]);
      store.set(getKey(), s); onChange(s);
      el.querySelector('#setText').value = text();
    });
  });
  el.querySelector('#resetLook').addEventListener('click', () => { store.clear(getKey()); onChange(null); sync(); });
  el.querySelector('#copyBtn').addEventListener('click', () => {
    const note = el.querySelector('#copyNote');
    navigator.clipboard.writeText(text()).then(() => { note.textContent = 'Copied. Paste it to me in the chat.'; })
      .catch(() => { note.textContent = 'Copy was blocked here. Open "Settings as text" below and copy from there.'; el.querySelector('details').open = true; });
  });
  return { sync };
}
