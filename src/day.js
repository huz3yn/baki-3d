// Painted look: one set of shared uniforms drives sky, haze, light and lamps for any hour.
// Every colour is a palette key below; the hours between keys are blended.
import * as THREE from 'three';

const C = h => new THREE.Color(h), v3 = () => ({ value: new THREE.Color() });
export const U = {
  uSun: { value: new THREE.Vector3(0, 1, 0) }, uZen: v3(), uHor: v3(), uGlow: v3(), uCloudA: v3(), uCloudB: v3(), uShade: v3(), uLampC: { value: C(0xffb566) },
  uDay: { value: 1 }, uWin: { value: 0 }, uLampOn: { value: 0 }, uStar: { value: 0 }, uNight: { value: 0 }, uSkyT: { value: 0 },
  uBrush: { value: null }, uClouds: { value: null }, uLamp: { value: null }, uLampBox: { value: new THREE.Vector4() }, uLampH: { value: new THREE.Vector2() }, uMist: { value: new THREE.Vector4() },
};
// hour: zenith, horizon, glow round the sun, direct light + power, light from above, light from below, their power, cloud light, cloud shade, lit windows, lamps, stars, sea
const KEYS = [
  [0, 0x0b1738, 0x2b4f84, 0x5f7fc0, 0xa9c0ff, 2, 0x4a69b4, 0x232a4c, 1.75, 0x4f6aa6, 0x18244c, .92, 1, 1, 0x0c2540],
  [4.8, 0x101d45, 0x35508a, 0x7f86c8, 0x9db8ff, .9, 0x5168b0, 0x2a2c50, 1.75, 0x5c6cae, 0x1d2856, .7, 1, .8, 0x10294a],
  [6, 0x4a62a6, 0xf0a7a4, 0xffa184, 0xffae90, .5, 0x8f94d6, 0x7d6484, 2.1, 0xffc0b0, 0x6f6aa6, .45, .6, .1, 0x3a5a7c],
  [7.6, 0x6f9fd8, 0xffd2bd, 0xffb795, 0xffcda2, 3.7, 0x9db6ea, 0xc79c90, 2, 0xfff0e2, 0xb3a4cc, .08, 0, 0, 0x2f6b7c],
  [12.8, 0x2a86d6, 0xbdeaf0, 0xfff0cc, 0xfff0d2, 4.3, 0x8fc6f2, 0xd9bd8c, 2, 0xffffff, 0xa6c4ea, .03, 0, 0, 0x1a5f6b],
  [16.2, 0x3f86c4, 0xe3e3cc, 0xffdf9c, 0xffdc9e, 4.3, 0x94b4ea, 0xd6ae7c, 1.9, 0xfff3d6, 0xa9b2d8, .06, 0, 0, 0x206674],
  [17.7, 0x3f86b4, 0xffd9a0, 0xffb04e, 0xffb566, 5.4, 0x92a0e0, 0xd8a070, 2.1, 0xffdca4, 0x9c86b4, .22, .15, 0, 0x3a7f90],
  [19, 0x355a9c, 0xffa884, 0xff7a4a, 0xff8a58, .5, 0x8c7ed2, 0x80567a, 1.95, 0xff9c8c, 0x5b4a90, .6, .8, .08, 0x3f5a88],
  [19.9, 0x1d3470, 0xc98799, 0xe88a7e, 0x9db8ff, .35, 0x6a78c8, 0x5a4868, 2.1, 0xb184c0, 0x33306e, .85, 1, .45, 0x283f74],
  [21.4, 0x0d1a40, 0x32528c, 0x6a86c8, 0xa9c0ff, 1.8, 0x4c6ab6, 0x252b50, 1.75, 0x5670b0, 0x1a2650, .95, 1, 1, 0x0e2848],
  [24]];
KEYS[KEYS.length - 1] = [24, ...KEYS[0].slice(1)];
const K = KEYS.map(k => k.map((v, i) => i && ![5, 8, 11, 12, 13].includes(i) ? C(v) : v)), mix = Array.from({ length: 15 }, () => new THREE.Color());

export const lightDir = new THREE.Vector3(), seaColor = new THREE.Color();
const polar = (el, az, out) => out.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - el), THREE.MathUtils.degToRad(az));
export function setHour(h, sun, hemi) {
  h = ((h % 24) + 24) % 24; let i = 0; while (K[i + 1][0] < h) i++; const a = K[i], b = K[i + 1]; let t = (h - a[0]) / (b[0] - a[0]); t = t * t * (3 - 2 * t);
  const c = k => mix[k].lerpColors(a[k], b[k], t), n = k => a[k] + (b[k] - a[k]) * t;
  // the same lamp is the sun by day and the moon by night; it changes sides while it is almost out
  const day = h > 5.6 && h < 19.4, p = day ? (h - 5.6) / 13.8 : ((h - 19.4 + 24) % 24) / 10.2, el = day ? 60 * Math.sin(Math.PI * p) : 14 + 34 * Math.sin(Math.PI * p);
  polar(Math.max(el, 3), day ? 92 - 184 * p : 70 - 110 * p, lightDir); U.uSun.value.copy(lightDir);
  const edge = THREE.MathUtils.smoothstep(day ? Math.min(p, 1 - p) : Math.min(p, 1 - p) * .7, 0, .05);
  U.uZen.value.copy(c(1)); U.uHor.value.copy(c(2)); U.uGlow.value.copy(c(3)); U.uCloudA.value.copy(c(9)); U.uCloudB.value.copy(c(10)); U.uShade.value.copy(c(6)); seaColor.copy(c(14));
  U.uWin.value = n(11); U.uLampOn.value = n(12); U.uStar.value = U.uNight.value = n(13); U.uDay.value = day ? edge : 0;
  sun.color.copy(c(4)); sun.intensity = n(5) * edge; hemi.color.copy(c(6)); hemi.groundColor.copy(c(7)); hemi.intensity = n(8);
}

const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export function brushTexture() { // tileable strokes: red tone, green warm or cool
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), R = rng(77); g.fillStyle = 'rgb(128,128,0)'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  for (let i = 0; i < 900; i++) { const x = R() * S, y = R() * S, a = .45 + Math.sin(x * .0123) * .5 + Math.cos(y * .0123) * .5 + (R() - .5) * .7, L = 22 + R() * 46, w = 5 + R() * 11, r = 62 + R() * 132, q = 70 + R() * 116, bend = (R() - .5) * 14;
    for (let k = 0; k < 4; k++) { const o = (k - 1.5) * w * .3, j = (R() - .5) * 26; g.strokeStyle = `rgba(${r + j | 0},${q | 0},0,.5)`; g.lineWidth = w * .42;
      for (const X of [x - S, x, x + S]) for (const Y of [y - S, y, y + S]) { if (X < -70 || X > S + 70 || Y < -70 || Y > S + 70) continue; const cx = Math.cos(a), sy = Math.sin(a), px = X - sy * o, py = Y + cx * o; g.beginPath(); g.moveTo(px - cx * L / 2, py - sy * L / 2); g.quadraticCurveTo(px - sy * bend, py + cx * bend, px + cx * L / 2, py + sy * L / 2); g.stroke(); } } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function cloudTexture() { // painted panorama, red cover, green light: puffs with flat bases
  const W = 2048, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = rng(4127); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  const puff = (x, y, r, l, a) => { for (const X of [x - W, x, x + W]) { if (X < -r || X > W + r) continue; const q = g.createRadialGradient(X, y, r * .35, X, y, r); q.addColorStop(0, `rgba(255,${l},0,${a})`); q.addColorStop(1, `rgba(255,${l},0,0)`); g.fillStyle = q; g.beginPath(); g.arc(X, y, r, 0, 6.3); g.fill(); } };
  for (let i = 0; i < 38; i++) { const x = R() * W, e = R() ** 1.7, base = H - 26 - e * 350, s = (.45 + .75 * (1 - Math.abs(e - .35))) * (.7 + R() * .7), n = 26 + R() * 26 | 0, wd = 120 * s;
    const P = Array.from({ length: n }, () => { const u = (R() + R() + R()) / 1.5 - 1, h = (1 - u * u) * R(); return [x + u * wd, base - h * 62 * s, (13 + 20 * (1 - Math.abs(u))) * s, h]; }).sort((a, b) => a[3] - b[3]);
    for (const [px, py, r, h] of P) { puff(px, py + r * .35, r * 1.05, 60 + h * 90 | 0, .8); puff(px - r * .15, py - r * .12, r * .8, 130 + h * 125 | 0, .75); } }
  for (let i = 0; i < 60; i++) { const x = R() * W, y = H * (.08 + R() * .5); g.save(); g.translate(x, y); g.scale(6 + R() * 6, 1); const r = 5 + R() * 9, q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, 'rgba(255,190,0,.28)'); q.addColorStop(1, 'rgba(255,190,0,0)'); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

const decl = /* glsl */`
uniform vec3 uSun, uZen, uHor, uGlow, uShade, uLampC; uniform float uDay, uWin, uLampOn, uNight; uniform sampler2D uBrush, uLamp; uniform vec4 uLampBox, uMist; uniform vec2 uLampH;
vec3 skyCol(vec3 d){ float s = max(dot(d, uSun), 0.), y = max(d.y, 0.); vec3 c = mix(uHor, uZen, 1. - exp(-y * 5.2)); return mix(c, uGlow, pow(s, 5.) * .5 * uDay * exp(-y * 1.6)); }
`;
// Works on every standard material: brushy shadow edges, sky mirrored without an environment map, lamp pools and mist
export function patchPaint(shadowWidth) {
  THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\nuniform vec3 fogColor; varying float vFogDepth; uniform float fogDensity;\n${decl}\n#endif`;
  THREE.ShaderChunk.fog_fragment = '';
  THREE.ShaderChunk.lights_fragment_begin = /* glsl */`
#ifdef USE_FOG
  float pD = length(vViewPosition); vec3 pV = -inverseTransformDirection(normalize(vViewPosition), viewMatrix), pW = cameraPosition + pV * pD, pN = inverseTransformDirection(normal, viewMatrix);
  vec2 pU = abs(pN.y) > .7 ? pW.xz : vec2(dot(pW.xz, normalize(vec2(-pN.z, pN.x) + 1e-4)), pW.y);
  vec2 pdx = vec2(length(dFdx(pW)), 0.), pdy = vec2(0., length(dFdy(pW))); vec3 pB = textureGrad(uBrush, pU / 7., pdx / 7., pdy / 7.).rgb, pB2 = textureGrad(uBrush, pU.yx / 31., pdx / 31., pdy / 31.).rgb;
  vec4 brushy = vec4((pB.rg - .5) * ${(1 / shadowWidth).toFixed(6)}, 0., 0.);
#else
  vec4 brushy = vec4(0.);
#endif
` + THREE.ShaderChunk.lights_fragment_begin.replace('directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )', 'directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] + brushy )');
  THREE.ShaderChunk.opaque_fragment += /* glsl */`
#if defined( USE_FOG ) && defined( STANDARD )
  { vec3 c = gl_FragColor.rgb; float gl = 1. - smoothstep(.08, .4, roughnessFactor);
    if (gl > 0.) { vec3 R = reflect(pV, pN); R.y = abs(R.y); c += skyCol(R) * gl * (.07 + .75 * pow(1. - max(dot(-pV, pN), 0.), 4.) + .3 * metalnessFactor); }
    float tone = (pB.r - .5) * .5 + (pB2.r - .5) * .55, warm = (pB.g - .5) * .55 + (pB2.g - .5) * .8; c *= 1. + tone; c *= 1. + warm * vec3(.30, .02, -.34);
    { vec3 e = min(totalEmissiveRadiance, c); c -= e; c = mix(c, dot(c, vec3(.25,.6,.15)) * vec3(.66,.88,1.45), .45 * uNight) + e; }
    vec2 q = (pW.xz - uLampBox.xy) / uLampBox.zw + .5; vec4 lp = texture2D(uLamp, q); float hh = pW.y - (uLampH.x + lp.g * uLampH.y);
    c += (diffuseColor.rgb * .9 + .012) * uLampC * lp.r * (1.15 + .5 * pN.y) * exp(-max(hh, 0.) * mix(.26, .035, lp.b)) * uLampOn * (1.9 + 1.5 * lp.b);
    float m = smoothstep(uMist.z, uMist.w, length(pW.xz - uMist.xy)), f = 1. - (1. - m) * exp(-pow(pD * fogDensity, 1.5));
    gl_FragColor.rgb = mix(max(c, 0.), skyCol(vec3(pV.x, max(pV.y, 0.), pV.z)), f); }
#endif`;
}
// Uniforms have to reach every material, also those without their own shader hook
export function bindPaint(scene) {
  const seen = new Set(); scene.traverse(o => { for (const m of [o.material ?? []].flat()) { if (!m.isMeshStandardMaterial || seen.has(m)) continue; seen.add(m); const hook = m.onBeforeCompile, key = 'paint' + m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { Object.assign(s.uniforms, U); hook.call(m, s, r); }; m.customProgramCacheKey = () => key; } });
}

// Light screens of the Flame Towers: rows of diodes, one per storey, that run through flames, the flag and blue (photographs)
export const LED = /* glsl */`vec3 ledCol(float f, float s, float t){ float c = mod(t / 14., 3.), k = fract(c), fade = smoothstep(0., .08, k) * smoothstep(1., .92, k);
  float n = sin(s * 5.1 + t * 1.7) * .5 + sin(s * 11.3 - t * 2.9) * .3 + sin(s * 23. + t * 4.3) * .2, h = .55 + .3 * n;
  vec3 fire = mix(vec3(1.,.42,.06), vec3(.9,.05,.02), smoothstep(h - .45, h, f)) * (.12 + .88 * smoothstep(h + .12, h - .16, f));
  vec3 flag = f > .62 ? vec3(.02,.36,1.) : f > .32 ? vec3(1.,.04,.06) : vec3(.03,.75,.2), blue = mix(vec3(.05,.2,1.), vec3(.55,.12,1.), .5 + .5 * sin(f * 6. - t * .7));
  return (c < 1. ? fire : c < 2. ? flag : blue) * fade; }`;

export function makeDome() {
  U.uClouds.value = cloudTexture();
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; ${decl} uniform sampler2D uClouds; uniform vec3 uCloudA, uCloudB; uniform float uStar, uSkyT;
    float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main(){ vec3 d = normalize(vD); float s = dot(d, uSun), y = max(d.y, 0.), az = atan(d.z, d.x) / 6.28318, el = asin(clamp(d.y, -1., 1.)); vec3 c = skyCol(d);
      vec2 du = vec2(length(dFdx(d)), length(dFdy(d))); vec3 b = textureGrad(uBrush, vec2(az * 5., el * 1.1), vec2(du.x * .9, 0.), vec2(0., du.y * .9)).rgb; c *= 1. + (b.r - .5) * .16; c *= 1. + (b.g - .5) * vec3(.16, .02, -.12);
      if (uStar > .01) { vec3 i = floor(d * 34.); float r = h(i.xy + i.z * 7.3); vec3 o = vec3(h(i.yz + 3.1), h(i.zx + 5.7), h(i.xy + 9.2 + i.z)) - .5; float sd = length(normalize(i + .5 + o * .5) - d) * 34.; c += vec3(.8,.88,1.) * step(.9, r) * (1. - smoothstep(.025, .08, sd)) * uStar * smoothstep(.05, .4, y) * (.35 + .65 * h(i.zy + 1.7)) * 1.3; }
      float disc = mix(smoothstep(.99935, .99955, s), smoothstep(.9990, .9992, s), uDay); vec3 orb = mix(vec3(.92,.95,1.) * (.86 + .2 * b.r) * 1.15, uGlow * 1.6 + .45, uDay); c = mix(c, orb, disc * step(0., d.y)); c += mix(vec3(.28,.36,.6) * .5, uGlow * .55, uDay) * pow(max(s, 0.), mix(90., 42., uDay));
      vec4 k = textureGrad(uClouds, vec2(az + uSkyT * .0011 + (b.g - .5) * .004, el / 1.15 + (b.r - .5) * .012), vec2(du.x * .16, 0.), vec2(0., du.y * .87)); float cv = smoothstep(.22, .62, k.r) * smoothstep(-.01, .06, d.y) * smoothstep(1.12, .8, el);
      vec3 cl = mix(uCloudB, uCloudA, smoothstep(.18, .85, k.g / max(k.r, .2) + (b.r - .5) * .35)); cl = mix(cl, uGlow * 1.15, pow(max(s, 0.), 7.) * .45 * uDay); c = mix(c, mix(cl, uHor, exp(-y * 7.) * .55), cv * .92);
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); o.frustumCulled = false; o.renderOrder = 5; return o;
}

// Lamp and shop light is drawn once into a small map of the ground, so hundreds of lamps cost one lookup
export function lampMap(spots, ground, cx, cy, size) {
  const S = size > 500 ? 1408 : 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), k = S / size; g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter';
  for (const [x, y, r, a, flood = 0, lamp = 1] of spots) { const X = (x - cx) * k + S / 2, Y = (cy - y) * k + S / 2, q = g.createRadialGradient(X, Y, 0, X, Y, r * k); for (const [p, v] of [[0, 1], [.18, .72], [.4, .32], [.7, .08], [1, 0]]) q.addColorStop(p, `rgba(${lamp * 255 | 0},0,${flood * 255},${v * a})`); g.fillStyle = q; g.fillRect(X - r * k, Y - r * k, 2 * r * k, 2 * r * k); }
  const src = g.getImageData(0, 0, S, S).data, z = new Float32Array(S * S); let lo = 1e9, hi = -1e9; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const v = z[j * S + i] = ground(cx + (i + .5 - S / 2) / k, cy - (j + .5 - S / 2) / k); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const d = new Uint8Array(S * S * 4); for (let i = 0; i < S * S; i++) { d[i * 4] = src[i * 4]; d[i * 4 + 1] = (z[i] - lo) / (hi - lo) * 255; d[i * 4 + 2] = src[i * 4 + 2]; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, S, S); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; U.uLamp.value = t; U.uLampBox.value.set(cx, -cy, size, size); U.uLampH.value.set(lo, hi - lo);
}
export function lampHalos(lamps, ground, posts = [], far = []) {
  const p = []; for (const [x, y, r, head] of lamps) if (head) p.push(x + Math.sin(r) * head[0], ground(x, y) + head[1], -y + Math.cos(r) * head[0]); /* single head: reach, height */ else for (const s of [-.78, .78]) p.push(x + Math.cos(r) * s, ground(x, y) + 4.76, -y - Math.sin(r) * s);
  for (const [x, y] of posts) p.push(x, ground(x, y) + 4.42, -y);
  for (const [x, y] of far) p.push(x, ground(x, y) + 7, -y);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLampOn: U.uLampOn, uLampC: U.uLampC, uPx: { value: 800 } },
    vertexShader: 'uniform float uPx, uLampOn; varying float vF; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); vF = mix(smoothstep(4200., 900., -v.z) * .85, 1., smoothstep(420., 120., -v.z)); v.xyz *= 1. - .5 / max(-v.z, 1.); gl_Position = projectionMatrix * v; gl_PointSize = uLampOn < .01 ? 0. : clamp(2.6 * uPx / -v.z, 3.2, 260.); }',
    fragmentShader: 'uniform float uLampOn; uniform vec3 uLampC; varying float vF; void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; float core = smoothstep(.34, .1, r); gl_FragColor = vec4((uLampC * pow(1. - r, 2.6) * .5 + vec3(1.,.86,.6) * core) * uLampOn * vF, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const o = new THREE.Points(g, m); o.renderOrder = 6; return o;
}
