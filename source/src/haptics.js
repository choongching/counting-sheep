// Gentle phone haptics for taps on the sheep.
// Android browsers buzz through navigator.vibrate.
// iPhone Safari has no vibrate, but from iOS 18 a native switch control gives the system's own light tick
// when tapped, so we keep a hidden one and tap it from inside the player's tap. One tick per tap on iPhone.
const PATTERNS = {
  count: [14],                  // a white sheep counted: one soft tick
  dark: [6, 70, 6],             // a dark sheep nudged: two tiny taps, "that one doesn't count"
  milestone: [10, 70, 10, 70, 24], // every tenth sheep: a small happy flutter
};
const nav = typeof navigator !== 'undefined' ? navigator : {};
const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const isIOS = /iP(hone|ad|od)/.test(nav.userAgent || '') || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
let iosSwitch = null;
function iosTick() {
  if (!iosSwitch) {
    const label = document.createElement('label');
    label.setAttribute('aria-hidden', 'true');
    label.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    const input = document.createElement('input');
    input.type = 'checkbox'; input.setAttribute('switch', ''); input.tabIndex = -1;
    label.appendChild(input); document.body.appendChild(label);
    iosSwitch = label;
  }
  iosSwitch.click();
}
export const hapticsLog = []; // for the tests
export function haptic(kind) {
  const p = PATTERNS[kind]; if (!p) return;
  hapticsLog.push(kind);
  if (!touch) return; // nothing to feel on a desktop
  try {
    if (isIOS) iosTick();
    else if (typeof nav.vibrate === 'function') nav.vibrate(p);
  } catch { /* some browsers block it inside frames: stay quiet */ }
}
