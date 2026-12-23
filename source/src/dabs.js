// Paint-dab renderer: every visible mark is one camera-facing quad shaped like a brush dab.
// Dabs are opaque and alpha-tested (no sorting needed). Each dab follows a "bone" so sheep can move.
import * as THREE from 'three';
import { NOISE, noiseTexture } from './glsl.js';

export const MAX_SHEEP = 14;

export function buildDabGeometry(dabs) {
  const base = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  g.setAttribute('position', base.getAttribute('position'));
  const n = dabs.length;
  const A = (k, size) => new Float32Array(n * size);
  const pos = A(0, 3), nrm = A(0, 3), tan = A(0, 3), size = A(0, 2), info = A(0, 4), stray = A(0, 4), misc = A(0, 4);
  dabs.forEach((d, i) => {
    pos.set(d.p, i * 3); nrm.set(d.n, i * 3); tan.set(d.t, i * 3);
    size.set([d.w, d.l], i * 2);
    info.set([d.part, d.pal, d.seed, d.flat ? 1 : 0], i * 4);
    stray.set(d.stray || [0, 0, 0, 0], i * 4);
    misc.set([d.vj || 0, d.keep ?? 1, d.sway || 0, d.lift || 0], i * 4);
  });
  const I = (arr, s) => new THREE.InstancedBufferAttribute(arr, s);
  g.setAttribute('aPos', I(pos, 3)); g.setAttribute('aNrm', I(nrm, 3)); g.setAttribute('aTan', I(tan, 3));
  g.setAttribute('aSize', I(size, 2)); g.setAttribute('aInfo', I(info, 4)); g.setAttribute('aStray', I(stray, 4));
  g.setAttribute('aMisc', I(misc, 4));
  g.instanceCount = n;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  return g;
}

export function sharedUniforms() {
  return {
    uTime: { value: 0 }, uAspect: { value: 1 }, uNoiseTex: { value: noiseTexture() },
    uPal: { value: Array.from({ length: 18 }, () => new THREE.Color()) },
    uFog: { value: new THREE.Color() }, uFogAmt: { value: 0.8 },
    uShadowTint: { value: new THREE.Color() }, uLightTint: { value: new THREE.Color() },
    uLightDir: { value: new THREE.Vector3(-0.55, 0.75, 0.38).normalize() },
    uRough: { value: 0.6 }, uDry: { value: 0.3 }, uSoft: { value: 0.5 }, uScatter: { value: 0.5 }, uDropout: { value: 0.03 },
    uSquare: { value: 0 }, uJitter: { value: 0.1 }, uRotJit: { value: 0.6 }, uStretch: { value: 1 },
    uSheepDab: { value: 1 }, uBankDab: { value: 1 }, uFlowers: { value: 0.6 }, uFlowerSize: { value: 1 }, uFringe: { value: 1 }, uBushes: { value: 1 }, uTones: { value: 0 }, uShadowAmt: { value: 0.5 }, uDabScale: { value: 1 }, uBoilFps: { value: 8 }, uEdgeDark: { value: 0.4 },
    uSheep: { value: Array.from({ length: MAX_SHEEP }, () => new THREE.Vector4()) },
    uWaterDeep: { value: new THREE.Color() },
  };
}

export function makeDabMaterial(shared, { bones = false, variant = 0, reflect = 0, recvShadow = 0, softBoost = 0 } = {}) {
  const uniforms = {
    ...shared,
    uLocalScale: bones ? shared.uSheepDab : shared.uBankDab, uIsBank: { value: bones ? 0 : 1 },
    uBones: { value: Array.from({ length: 8 }, () => new THREE.Matrix4()) },
    uVariant: { value: variant }, uReflect: { value: reflect }, uSoftBoost: { value: softBoost }, uPuff: { value: 0 }, uEye: { value: 1 }, uRecv: { value: recvShadow }, uFade: { value: 1 },
  };
  return new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      ${NOISE}
      attribute vec3 aPos, aNrm, aTan; attribute vec2 aSize; attribute vec4 aInfo, aStray, aMisc;
      uniform mat4 uBones[8]; uniform vec3 uPal[18]; uniform vec3 uFog; uniform float uFogAmt, uSoftBoost, uPuff, uEye, uFlowers, uFlowerSize, uFringe, uBushes; uniform vec3 uShadowTint, uLightTint, uLightDir, uWaterDeep;
      uniform float uTime, uAspect, uScatter, uDropout, uJitter, uDabScale, uBoilFps, uVariant, uReflect, uRecv, uFade, uRotJit, uStretch, uLocalScale, uIsBank, uTones, uShadowAmt;
      uniform vec4 uSheep[${MAX_SHEEP}];
      varying vec2 vUv; varying vec3 vCol; varying float vSeed; varying float vStep; varying float vRef; varying float vSoft;
      int remap(int i){
        if (uVariant < 0.5) return i;
        if (i == 0) return 4; if (i == 1) return 5; if (i == 2) return 6; if (i == 7) return 3;
        return i;
      }
      void main(){
        // uBoilFps 0 = strokes hold still (dreamy); above 0 = they redraw that many times a second
        float stepN = uBoilFps > 0.0 ? floor(uTime * uBoilFps) : 0.0;
        float stT = uBoilFps > 0.0 ? stepN / uBoilFps : uTime;
        float seed = aInfo.z;
        vec3 h = hash31(seed * 13.17 + stepN * 7.31) - 0.5;
        vec3 p = aPos + aStray.xyz * aStray.w * uScatter;
        p += h * uJitter * aSize.y;
        // wind: dabs with sway lean along x, with stepped time so it shivers like redrawn frames
        p.x += aMisc.z * (sin(stT * 0.9 + aPos.x * 0.8 + aPos.z * 1.3) * 0.028 + sin(stT * 0.37 + aPos.z) * 0.012);
        p.z += aMisc.z * sin(stT * 0.6 + aPos.x * 0.5) * 0.012;
        int bi = int(aInfo.x + 0.5);
        // startled: the wool frizzes outward for a moment
        if (bi == 0 || bi == 6) p += aNrm * uPuff * (0.06 + 0.1 * (h.x + 0.5));
        mat4 B = uBones[bi];
        vec4 wp = modelMatrix * B * vec4(p, 1.0);
        mat3 R = mat3(modelMatrix) * mat3(B);
        vec3 n = normalize(R * aNrm);
        vec3 tw = R * aTan;
        vec4 vp = viewMatrix * wp;
        vec4 c0 = projectionMatrix * vp;
        vec4 c1 = projectionMatrix * (viewMatrix * vec4(wp.xyz + tw * 0.1, 1.0));
        vec2 d = c1.xy / c1.w - c0.xy / c0.w; d.x *= uAspect;
        float L = length(d);
        vec2 dir = L > 1e-6 ? d / L : vec2(1.0, 0.0);
        float ang = h.y * uRotJit;
        dir = vec2(dir.x * cos(ang) - dir.y * sin(ang), dir.x * sin(ang) + dir.y * cos(ang));
        vec2 perp = vec2(-dir.y, dir.x);
        // flowers (part 7) use their own density slider; everything else uses the unpainted-gaps setting
        float keep = bi == 7 ? step(aMisc.y, uFlowers) : step(uDropout, aMisc.y);
        if (uIsBank > 0.5 && (bi == 4 || bi == 5)) keep = step(aMisc.y, uBushes); // bushes and tufts come and go as whole clumps
        float stretch = (bi >= 2 && bi <= 5) ? min(uStretch, 1.15) : uStretch; // legs stay slim so you can see them walk
        vec2 sz = aSize * vec2(1.0, stretch) * uDabScale * uLocalScale * keep * (1.0 + h.z * 0.25);
        if (int(aInfo.y + 0.5) == 7) sz = aSize * uLocalScale * uDabScale * uEye; // eyes stay round
        if (bi == 7) sz = aSize * uFlowerSize * keep * (1.0 + h.z * 0.3); // tiny round flowers, not stretched
        if (uIsBank > 0.5 && (bi == 4 || bi == 5)) sz = aSize * uDabScale * uLocalScale * keep * (1.0 + h.z * 0.2); // leaves and blades keep their painted size
        if (uIsBank > 0.5 && bi == 3) sz = aSize * vec2(1.0, uFringe) * (1.0 + h.z * 0.2); // the grass fringe in front of the sheep
        vec2 corner = position.xy;
        vp.xy += dir * corner.x * sz.y + perp * corner.y * sz.x;
        vp.z += aMisc.w; // small push toward camera for eyes and flowers
        gl_Position = projectionMatrix * vp;
        vUv = corner * 2.0; vSeed = seed; vStep = stepN;
        // colour: palette + painted light in three flat tones
        int pi = remap(int(aInfo.y + 0.5));
        vec3 base = uPal[pi] * (1.0 + aMisc.x * 0.07);
        vec3 col = base;
        if (aInfo.w < 0.5) {
          float ndl = dot(n, uLightDir) + h.x * 0.25;
          vec3 shade = mix(base * (1.0 - 0.8 * uShadowAmt), uShadowTint * (0.45 + 0.55 * dot(base, vec3(0.33))), uShadowAmt);
          vec3 mid = mix(base * (1.0 - 0.24 * uShadowAmt), uShadowTint, 0.24 * uShadowAmt);
          vec3 lit = base * 1.03 + uLightTint * 0.04;
          // uTones 0 = three flat painted tones, 1 = smooth shading
          vec3 stepped = ndl > 0.25 ? lit : (ndl > -0.2 ? mid : shade);
          vec3 smoothC = ndl > 0.0 ? mix(mid, lit, smoothstep(-0.1, 0.6, ndl)) : mix(shade, mid, smoothstep(-0.6, 0.1, ndl));
          col = mix(stepped, smoothC, uTones);
        }
        // sheep shadows on the banks
        if (uRecv > 0.5) {
          float sh = 0.0;
          for (int k = 0; k < ${MAX_SHEEP}; k++) {
            vec4 s = uSheep[k];
            if (s.w < 50.0) continue;
            // only the grass right under the sheep's feet takes the shadow, never the cliff face below
            float near = 1.0 - smoothstep(0.08, 0.3, abs(wp.y - (s.w - 100.0)));
            vec2 q = (wp.xz - s.xy) / vec2(0.42, 0.26);
            sh = max(sh, smoothstep(1.0, 0.2, length(q)) * near / (1.0 + s.z * 1.5));
          }
          col = mix(col, uShadowTint * 0.6 * (0.6 + dot(col, vec3(0.4))), sh * 0.28);
        }
        if (uReflect > 0.5) col = mix(col, uWaterDeep, 0.62);
        // haze: everything below the hilltops sinks into soft fog, and so does the far distance
        float fogT = smoothstep(0.3, -6.5, wp.y) * uFogAmt + clamp((-vp.z - 26.0) / 30.0, 0.0, 1.0) * 0.6 * uFogAmt;
        col = mix(col, uFog, clamp(fogT, 0.0, 0.92));
        vCol = col; vRef = uReflect; vSoft = uSoftBoost;
      }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      uniform float uRough, uDry, uSoft, uSquare, uEdgeDark, uTime;
      varying vec2 vUv; varying vec3 vCol; varying float vSeed; varying float vStep; varying float vRef; varying float vSoft;
      void main(){
        vec2 uv = vUv; // x runs along the stroke, y across it
        vec2 so = vec2(vSeed * 3.1 + vStep * 0.37, vSeed * 1.7);
        float sd = mix(length(uv), max(abs(uv.x), abs(uv.y)), uSquare);
        float en = fbm(uv * 2.2 + so);
        float cov = 1.0 - sd + (en - 0.5) * uRough;
        float streak = fbm(vec2(uv.x * 0.9, uv.y * 6.5) + so * 1.3);
        float thr = mix(0.1, 0.02 + 0.5 * ign(gl_FragCoord.xy + vStep * 5.0), max(uSoft, vSoft));
        if (cov < thr) discard;
        if (streak < uDry * (0.75 - cov * 0.55)) discard; // dry-brush skips
        if (vRef > 0.5 && ign(gl_FragCoord.xy * 1.7) > 0.45) discard; // broken reflection
        vec3 col = vCol * (0.93 + 0.14 * streak);
        col *= 1.0 - uEdgeDark * 0.14 * smoothstep(0.35, 0.0, cov - thr);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}
