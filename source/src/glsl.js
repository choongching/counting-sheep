// Shared GLSL helpers: hashes, value noise, fbm, interleaved gradient noise.
import * as THREE from 'three';

// 4-octave value-noise fbm baked once into a 1024 px texture that tiles every 32 noise units.
let noiseTex = null;
export function noiseTexture() {
  if (noiseTex) return noiseTex;
  const N = 1024, U = 32, data = new Uint8Array(N * N * 4);
  let seed = 12345; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const field = new Float32Array(N * N);
  let amp = 0.5;
  for (let o = 0; o < 4; o++) {
    const P = U << o; const lat = new Float32Array(P * P); for (let i = 0; i < lat.length; i++) lat[i] = rnd();
    const k = P / N;
    for (let y = 0; y < N; y++) {
      const fy = y * k, iy = Math.floor(fy), ty = fy - iy, uy = ty * ty * (3 - 2 * ty), y0 = iy % P, y1 = (iy + 1) % P;
      for (let x = 0; x < N; x++) {
        const fx = x * k, ix = Math.floor(fx), tx = fx - ix, ux = tx * tx * (3 - 2 * tx), x0 = ix % P, x1 = (ix + 1) % P;
        const a = lat[y0 * P + x0], b = lat[y0 * P + x1], c = lat[y1 * P + x0], d = lat[y1 * P + x1];
        field[y * N + x] += amp * ((a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy);
      }
    }
    amp *= 0.5;
  }
  for (let i = 0; i < N * N; i++) { const v = Math.round(Math.min(1, field[i]) * 255); data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v; data[i * 4 + 3] = 255; }
  noiseTex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping; noiseTex.magFilter = noiseTex.minFilter = THREE.LinearFilter; noiseTex.generateMipmaps = false;
  noiseTex.needsUpdate = true;
  return noiseTex;
}
export const NOISE = /* glsl */ `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec3 hash31(float p){ vec3 p3 = fract(vec3(p) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xxy + p3.yzz) * p3.zyx); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i), b = hash12(i + vec2(1, 0)), c = hash12(i + vec2(0, 1)), d = hash12(i + vec2(1, 1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
// fbm is read from a pre-baked tiling texture (32 noise units across) instead of being computed per pixel: same look, far cheaper on phones
uniform sampler2D uNoiseTex;
float fbm(vec2 p){ return texture2D(uNoiseTex, p * (1.0 / 32.0)).r; }
float ign(vec2 fc){ return fract(52.9829189 * fract(dot(fc, vec2(0.06711056, 0.00583715)))); }
`;

// the sky keeps the original per-pixel noise (it is drawn at half size, so it stays cheap)
export const NOISE_PROC = /* glsl */ `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec3 hash31(float p){ vec3 p3 = fract(vec3(p) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xxy + p3.yzz) * p3.zyx); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i), b = hash12(i + vec2(1, 0)), c = hash12(i + vec2(0, 1)), d = hash12(i + vec2(1, 1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return v; }
float ign(vec2 fc){ return fract(52.9829189 * fract(dot(fc, vec2(0.06711056, 0.00583715)))); }
`;
