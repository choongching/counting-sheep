// The painted backdrop (sky, clouds, far hills, the misty gorge) and the final film/paper pass.
import * as THREE from 'three';
import { NOISE, NOISE_PROC, noiseTexture } from './glsl.js';

export function makeBackdrop(shared) {
  const C = () => ({ value: new THREE.Color() });
  const u = {
    uTime: shared.uTime, uBoilFps: shared.uBoilFps, uFog: shared.uFog,
    uSkyTop: C(), uSkyBot: C(), uCloud: C(), uCloudShade: C(), uMoon: { value: 0 }, uSkyGlow: C(), uHorizon: { value: 0 }, uSunAmt: { value: 0 }, uSunPos: { value: new THREE.Vector2(5, 3) }, uSunCol: C(), uMoonPos: { value: new THREE.Vector2(-5.2, 6.0) }, uMoonPhase: { value: 0.35 }, uStars: { value: 0 }, uCloudRim: { value: 0 }, uShoot: { value: new THREE.Vector4(0, 0, 0, -1) }, uMist: { value: 0.8 }, uNoiseTex: { value: noiseTexture() }, uWind: { value: 1 }, uFarLift: { value: 0.3 },
    uFar: C(), uMidLit: C(), uMidShade: C(), uNearLit: C(), uNearShade: C(), uTree: C(), uTreeLit: C(), uHaze: { value: 0.3 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      ${NOISE_PROC}
      uniform float uTime, uBoilFps, uMoon, uHaze, uMist, uWind, uFarLift, uHorizon, uSunAmt, uMoonPhase, uStars, uCloudRim;
      uniform vec2 uSunPos, uMoonPos; uniform vec4 uShoot;
      uniform vec3 uSkyGlow, uSunCol, uSkyTop, uSkyBot, uCloud, uCloudShade, uFar, uMidLit, uMidShade, uNearLit, uNearShade, uTree, uTreeLit, uFog;
      varying vec2 vP;
      float ridge(float x, float base, float amp, float f, float sd, float v){ return base + amp * (fbm(vec2(x * f + sd, sd)) - 0.3) + v * abs(x); }
      vec3 soft2(vec3 lit, vec3 shade, float x, float y, float top, float sd){
        float t = 0.5 + (fbm(vec2(x * 0.18, y * 0.9) + sd) - 0.5) * 0.9 - (top - y) * 0.12 - x * 0.02;
        return mix(shade, lit, smoothstep(0.35, 0.65, t)) * (0.95 + 0.1 * fbm(vec2(x * 1.6, y * 5.0) + sd));
      }
      void main(){
        float st = uBoilFps > 0.0 ? floor(uTime * uBoilFps) : 0.0;
        float stT = uBoilFps > 0.0 ? st / uBoilFps : uTime;
        float x = vP.x, y = vP.y;
        float rag = (fbm(vec2(x * 1.6, y * 1.6) + st * 0.05) - 0.5) * 0.3;
        // sky: blue above, warm haze low, a soft warm glow from the left
        vec3 col = mix(uSkyBot, uSkyTop, smoothstep(1.0, 9.5, y + x * 0.1));
        // the glow that hangs over the horizon around sunset and sunrise, strongest where the sun is
        float sunSide = exp(-pow(abs(x - uSunPos.x) / 6.5, 1.5));
        float band = smoothstep(8.8, 2.2, y + (fbm(vec2(x * 0.15, y * 0.4) + 3.0) - 0.5) * 1.2);
        col = mix(col, uSkyGlow, clamp(uHorizon * band * (0.3 + 0.6 * sunSide), 0.0, 1.0) * 0.85);
        // stars come out one by one as the sky darkens, each with its own slow twinkle
        if (uStars > 0.001) {
          vec2 sg = vec2(x, y) * 1.7; vec2 sc = floor(sg);
          float h1 = hash12(sc), h2 = hash12(sc + 7.3), h3 = hash12(sc + 19.1);
          vec2 sp = sc + 0.2 + 0.6 * vec2(h2, h3);
          float rank = h1; // lower rank = brighter star, appears first
          float on = smoothstep(rank * 1.05, rank * 1.05 + 0.18, uStars) * step(0.25, h3 + h1 * 0.2);
          float tw = 0.7 + 0.3 * sin(uTime * (0.6 + 1.6 * h2) + h1 * 40.0);
          float d = length((sg - sp) * vec2(1.0, 1.15));
          float r = 0.1 + 0.14 * (1.0 - rank) * (1.0 - rank);
          float dot_ = smoothstep(r, r * 0.25, d + (fbm(sg * 3.0 + h2 * 9.0) - 0.5) * 0.05);
          float up = smoothstep(2.6, 6.0, y);
          vec3 sCol = mix(vec3(1.0, 0.96, 0.84), vec3(0.86, 0.9, 1.0), h2);
          col = mix(col, sCol, dot_ * on * tw * up);
          col += sCol * smoothstep(r * 3.0, 0.0, d) * on * tw * up * 0.08 * (1.0 - rank);
        }
        // a shooting star now and then on clear nights
        if (uShoot.w >= 0.0 && uShoot.w <= 1.0) {
          vec2 a0 = uShoot.xy, dir = normalize(vec2(1.0, -0.42) * vec2(uShoot.z, 1.0));
          vec2 head = a0 + dir * uShoot.w * 5.0;
          vec2 q = vec2(x, y) - head;
          float along = dot(q, dir), across = abs(q.x * dir.y - q.y * dir.x);
          float tail = smoothstep(-1.6, 0.0, along) * step(along, 0.02);
          float fade = sin(uShoot.w * 3.14159);
          col = mix(col, vec3(1.0, 0.97, 0.9), tail * smoothstep(0.035, 0.0, across) * fade * uStars * 0.9 * (1.0 + along / 1.6));
        }
        // the sun: a soft painted disc low in the sky, sinking behind the hills
        if (uSunAmt > 0.001) {
          vec2 sq = vec2(x, y) - uSunPos;
          float sd = length(sq) + (fbm(sq * 2.4 + 5.0) - 0.5) * 0.12;
          col += uSunCol * (exp(-sd * 0.75) * 0.32 + exp(-sd * 2.5) * 0.35) * uSunAmt; // warm haze around it
          col = mix(col, mix(uSunCol, vec3(1.0, 0.98, 0.9), 0.45), smoothstep(0.8, 0.64, sd) * uSunAmt);
        }
        // the moon, in its real phase tonight, with a faint glow and the dark side just showing
        float moonA = max(uMoon, 0.0);
        if (moonA > 0.001) {
          vec2 mq = (vec2(x, y) - uMoonPos) / 0.6;
          float md = length(mq) + (fbm(mq * 3.0 + 2.0) - 0.5) * 0.06;
          col += vec3(0.75, 0.8, 1.0) * (exp(-md * 1.1) * 0.12 + exp(-md * 3.0) * 0.12) * moonA; // halo
          if (md < 1.0) {
            float yy = clamp(mq.y, -1.0, 1.0), w = sqrt(1.0 - yy * yy);
            float term = cos(6.28318 * uMoonPhase) * w;
            float lit = uMoonPhase < 0.5 ? smoothstep(term - 0.06, term + 0.06, mq.x) : smoothstep(-term + 0.06, -term - 0.06, mq.x);
            float edge = smoothstep(1.0, 0.9, md);
            float spots = fbm(mq * 2.2 + 11.0);
            vec3 face = vec3(0.97, 0.95, 0.84) * (0.9 + 0.12 * spots);
            col = mix(col, mix(col * 1.12 + 0.03, face, lit), edge * moonA);
          }
        }
        // clouds: soft, sprayed edges
        // clouds drift on a slow wind and gently change shape as they go
        float wt = uTime * uWind;
        vec2 cp = vec2(x * 0.06 - wt * 0.008, y * 0.2);
        vec2 warp = vec2(fbm(cp * 1.7 + vec2(wt * 0.004, 0.0)), fbm(cp * 1.7 + vec2(5.0, -wt * 0.003)));
        cp += (warp - 0.5) * 0.55;
        float cl = fbm(cp + 2.0) + (fbm(vec2(x * 0.5 - wt * 0.07, y * 1.6)) - 0.5) * 0.18;
        float cm = smoothstep(0.47, 0.6, cl + (min(y, 10.5) - 5.0) * 0.025); // the extra sky up top keeps the same cloud cover
        float ctop = fbm(vec2(cp.x * 1.5, cp.y * 1.5) + 9.0);
        col = mix(col, mix(uCloudShade, uCloud, smoothstep(0.38, 0.6, ctop + (y - 4.5) * 0.07)), cm * 0.9);
        // cloud edges catch the low sun (or the moon): a warm or silver rim on the side facing the light
        float rimEdge = cm * (1.0 - cm) * 4.0;
        col = mix(col, uSkyGlow * 1.08, clamp(rimEdge * uCloudRim * (0.25 + 0.75 * sunSide) * 0.45, 0.0, 1.0));
        // the two big rolling hills behind, drawn in "front plane" units (what you see at the gorge)
        float fx = x / 2.25, fy = 1.0 + (y - 1.0) / 2.25;
        float rg = rag / 2.25;
        // morning mist: warm white haze that swallows the far hills, thickest toward their feet
        vec3 mist = mix(uSkyBot, uCloud, 0.45);
        float drift = fbm(vec2(fx * 0.5 - wt * 0.004, fy * 3.2));
        float hl = 2.05 + uFarLift - (fx < -2.36 ? 0.25 : 0.09) * (fx + 2.36) * (fx + 2.36) + (fbm(vec2(fx * 0.8, 1.0)) - 0.5) * 0.12 + rg * 0.5;
        float al = smoothstep(hl + 0.06, hl - 0.1, fy); // soft top edge
        vec3 cl1 = soft2(uFar * 1.07, uFar * 0.9, fx * 3.0, fy * 3.0, hl * 3.0, 1.0);
        float m1 = clamp(uMist * (0.82 + 0.18 * smoothstep(hl - 0.15, hl - 0.9, fy)) + (drift - 0.5) * 0.2 * uMist, 0.0, 1.0);
        col = mix(col, mix(cl1, mist, m1), al);
        float hr = 1.66 + uFarLift * 0.9 - (fx < 2.7 ? 0.142 : 0.18) * (fx - 2.7) * (fx - 2.7) + (fbm(vec2(fx * 0.9, 4.0)) - 0.5) * 0.1 + rg * 0.5;
        float ar = smoothstep(hr + 0.06, hr - 0.1, fy);
        vec3 cl2 = soft2(uMidLit, uMidShade, fx * 3.0, fy * 3.0, hr * 3.0, 4.1);
        float m2 = clamp(uMist * (0.7 + 0.3 * smoothstep(hr - 0.1, hr - 0.8, fy)) + (drift - 0.5) * 0.2 * uMist, 0.0, 1.0);
        col = mix(col, mix(cl2, mist, m2), ar);
        // flat land at the horizon, sinking into the misty gorge below
        float hz = 0.54 + (fbm(vec2(fx * 2.0, 7.0)) - 0.5) * 0.05 + rg * 0.5;
        if (fy < hz) {
          col = soft2(uNearLit, uNearShade, fx * 3.0, fy * 3.0, hz * 3.0, 7.7);
          float th = hz - 0.05 - max(0.0, fbm(vec2(fx * 1.6, 2.0)) - 0.45) * 0.4;
          if (fy > th && fy < hz - 0.01 && fbm(vec2(fx * 6.0, fy * 6.0)) > 0.5) col = uTree;
          col = mix(col, mist, uMist * 0.75);
          col = mix(col, uFog, smoothstep(0.5, -0.8, fy) * 0.9);
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(160, 80), mat);
  mesh.position.set(0, 1, -20);
  mesh.renderOrder = -2;
  return { mesh, u };
}

export function makePost(tex) {
  const C = () => ({ value: new THREE.Color() });
  const u = {
    tScene: { value: tex }, uNoiseTex: { value: noiseTexture() }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uBoilFps: { value: 8 }, uScale: { value: 1 },
    uGrain: { value: 0.1 }, uGrainSize: { value: 1 }, uDesat: { value: 0.05 }, uLift: C(), uLiftAmt: { value: 0.04 },
    uPaper: { value: 0.06 }, uFlecks: { value: 0 }, uVignette: { value: 0.2 },
    uGlow: { value: 0.4 }, uGlowSize: { value: 9 }, uGlowThr: { value: 0.7 }, uClump: { value: 0.5 }, uChroma: { value: 0.3 },
    uMottle: { value: 0.1 }, uLeak: { value: 0.3 }, uLeakCol: C(), uBlur: { value: 0.3 }, uEmboss: { value: 0.3 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      uniform sampler2D tScene; uniform vec2 uRes;
      uniform float uTime, uBoilFps, uScale, uGrain, uGrainSize, uDesat, uLiftAmt, uPaper, uFlecks, uVignette;
      uniform float uGlow, uGlowSize, uGlowThr, uClump, uChroma, uMottle, uLeak, uBlur, uEmboss;
      uniform vec3 uLift, uLeakCol; varying vec2 vUv;
      vec3 tx(vec2 o){ return texture2D(tScene, vUv + o / uRes).rgb; }
      void main(){
        vec3 c = tx(vec2(0.0));
        float st = uBoilFps > 0.0 ? floor(uTime * uBoilFps) : 0.0;
        vec2 fc = vUv * uRes / uScale; // 500-px stage units
        // softness: a small blur blended in, like pigment spreading into the paper
        if (uBlur > 0.0) {
          vec3 a = vec3(0.0); float r = 1.6 * uScale;
          for (int i = 0; i < 8; i++) { float an = float(i) * 0.785398; a += tx(vec2(cos(an), sin(an)) * r); }
          c = mix(c, a / 8.0, clamp(uBlur, 0.0, 1.0));
        }
        // halation: bright shapes bleed soft light into their surroundings
        if (uGlow > 0.0) {
          vec3 g = vec3(0.0);
          for (int i = 0; i < 24; i++) {
            float fi = float(i) + 0.5; float an = fi * 2.399963; float r = sqrt(fi / 24.0) * uGlowSize * uScale;
            vec3 s = tx(vec2(cos(an), sin(an)) * r);
            float b = max(0.0, dot(s, vec3(0.299, 0.587, 0.114)) - uGlowThr) / max(1.0 - uGlowThr, 0.05);
            g += s * b;
          }
          g /= 24.0;
          c = 1.0 - (1.0 - c) * (1.0 - clamp(g * uGlow * 1.6 * vec3(1.0, 0.97, 0.92), 0.0, 1.0));
        }
        // faded print colour
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(c, vec3(l), uDesat);
        c = mix(c, uLift + c * (1.0 - uLift), uLiftAmt * 4.0);
        // warm light leak from the lower left
        float lk = smoothstep(1.05, 0.0, length((vUv - vec2(-0.05, 0.05)) * vec2(1.0, 1.15)));
        c = 1.0 - (1.0 - c) * (1.0 - uLeakCol * lk * uLeak);
        // mottled density, like uneven ink on film
        if (uMottle > 0.0) c *= 1.0 + (fbm(fc * 0.018 + 3.0) - 0.5) * uMottle * 1.6;
        // embossed paper tooth, lit from the upper left
        if (uEmboss > 0.0) {
          float h0 = vnoise(fc * 0.42) * 0.6 + vnoise(fc * 0.9) * 0.4, hx = vnoise((fc + vec2(1.0, 0.0)) * 0.42) * 0.6 + vnoise((fc + vec2(1.0, 0.0)) * 0.9) * 0.4, hy = vnoise((fc + vec2(0.0, 1.0)) * 0.42) * 0.6 + vnoise((fc + vec2(0.0, 1.0)) * 0.9) * 0.4;
          c *= 1.0 + ((hx - h0) * -0.7 + (hy - h0) * 0.7) * uEmboss * 3.0;
        }
        if (uPaper > 0.0) { float paper = fbm(fc * 0.32) * 0.7 + fbm(fc * vec2(0.08, 1.1)) * 0.3; c *= 1.0 - uPaper * (paper - 0.45); }
        // scratch flecks
        float f = step(0.996, hash12(floor(fc / vec2(2.0, 2.5)) + 0.37 * floor(st * 0.25)));
        c = mix(c, vec3(0.95, 0.93, 0.88), f * uFlecks * 0.55);
        // film grain: fine speckle mixed with clumps, a little colour, strongest in the mid-tones
        vec2 gp = fc * uScale / uGrainSize;
        float fine = hash12(floor(gp) + st * 13.1);
        float clump = vnoise(gp / 2.2 + st * 7.3);
        float g = mix(fine, clump, uClump) - 0.5;
        vec3 gc = vec3(g) + (vec3(hash12(floor(gp) + st * 3.1 + 1.0), hash12(floor(gp) + st * 3.1 + 2.0), hash12(floor(gp) + st * 3.1 + 3.0)) - 0.5) * uChroma;
        float lw = 0.45 + 2.2 * l * (1.0 - l);
        c += gc * uGrain * lw * (1.0 + uClump);
        vec2 vq = vUv - 0.5; c *= 1.0 - uVignette * dot(vq, vq) * 1.6;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  return { mesh, u };
}
