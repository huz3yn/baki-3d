import * as THREE from 'three';
import { PAINT, PART } from './style.js';
import { LED } from './day.js';
import { PAVED, NIZ, strip } from './zone.js';
import { walkLine } from './buildings.js';
import { ALLEY, SEFERLI, TOWN } from './zone.js';
const corridor = (w, ALLEY) => { const s = e => ALLEY.map((p, i) => { const a = ALLEY[Math.max(0, i - 1)], b = ALLEY[Math.min(ALLEY.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * w * e, p[1] + (b[0] - a[0]) / L * w * e]; }); return [...s(-1), ...s(1).reverse()]; };

const HALF = PART ? 350 : 1080, RES = PART ? 1536 : 4096, MID = PART ? 0 : 90, FAR = 2000; // MID: the detailed map is centred this far north
const inPoly = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

export function heightSampler(t) {
  const z = t.z, n = t.n;
  return (x, y) => { // y is north; same triangles as the mesh
    const fx = Math.min(n - 1.001, Math.max(0, (x - t.x) / t.cell)), fy = Math.min(n - 1.001, Math.max(0, (y - t.y) / t.cell));
    const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, a = z[j * n + i], b = z[j * n + i + 1], c = z[(j + 1) * n + i], d = z[(j + 1) * n + i + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  };
}

// 10 m satellite cells: colour as seen from above, and how green each one is
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
function satCanvas(sat) { const c = document.createElement('canvas'), n = sat.n; c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), v = bytes(sat.v); for (let i = 0; i < n * n; i++) { const e = Math.max(0, Math.min(255, (v[i] / 255 - .3) * 850 + 128)); im.data.set([e, e, e, 255], i * 4); } g.putImageData(im, 0, 0); return c; }
function satTexture(sat) { const n = sat.n, [r, g, b] = [sat.r, sat.g, sat.b].map(bytes), d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) d.set([r[i], g[i], b[i], 255], i * 4); const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }

// Streets become a signed distance field (metres to the kerb, + on the carriageway),
// so kerbs, gutters and setts edges stay smooth and parallel at any zoom.
// near: R street, G path, B grass, A occlusion · far: R street, G old town, B grass, A occlusion
function paint(city, HALF, RES, near, MID = 0) {
  const K = RES / (2 * HALF), N = RES * RES, px = p => [(p[0] + HALF) * K, (HALF + MID - p[1]) * K];
  const canvas = size => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const field = pick => { const F = new Float32Array(N).fill(8), F2 = new Float32Array(N).fill(8), D = new Float32Array(N).fill(9);
    for (const r of city.roads) { if (!pick(r)) continue; const hw = r.w / 2, R = (hw + 8) * K, small = !r.c || r.o;
      for (let i = 1; i < r.p.length; i++) { const [ax, ay] = px(r.p[i - 1]), [bx, by] = px(r.p[i]), dx = bx - ax, dy = by - ay, ll = dx * dx + dy * dy || 1e-6, dir = ((Math.atan2(dy, dx) % Math.PI) + Math.PI) % Math.PI;
        const x0 = Math.max(0, Math.min(ax, bx) - R | 0), x1 = Math.min(RES - 1, Math.max(ax, bx) + R | 0), y0 = Math.max(0, Math.min(ay, by) - R | 0), y1 = Math.min(RES - 1, Math.max(ay, by) + R | 0);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const qx = x + .5 - ax, qy = y + .5 - ay, t0 = (qx * dx + qy * dy) / ll, t = Math.max(0, Math.min(1, t0)), ex = qx - t * dx, ey = qy - t * dy, d = Math.sqrt(ex * ex + ey * ey) / K - hw, k = y * RES + x; const on = t0 > 0 && t0 < 1, turn = (a, b) => { const q = Math.abs(a - b) % Math.PI; return Math.min(q, Math.PI - q) > .6; };
          if (d < F[k]) { if (D[k] < 9 && turn(D[k], dir)) F2[k] = F[k]; F[k] = d; D[k] = on ? dir : 9; } else if (on && d < F2[k] && D[k] < 9 && turn(D[k], dir)) F2[k] = d; } } }
    // kerbs sweep round a corner instead of meeting at a point
    const q = near ? 7 : 0; if (q) { D.fill(0); for (let k = 0; k < N; k++) { const h = q - Math.abs(F[k] - F2[k]); if (h > 0 && F[k] > -3 && F[k] < 5) D[k] = h * h / q / 4; }
      // the fillet jumps where a segment ends: average it over about two metres so the kerb stays smooth
      const W = Math.round(Math.sqrt(N)), n = 4, line = new Float32Array(W); for (let pass = 0; pass < 2; pass++) for (const [a, b] of [[1, W], [W, 1]]) for (let r = 0; r < W; r++) { let s = 0; for (let c = 0; c < W; c++) line[c] = D[r * b + c * a]; for (let c = -n; c < W; c++) { if (c + n < W) s += line[c + n]; if (c - n - 1 >= 0) s -= line[c - n - 1]; if (c >= 0) D[r * b + c * a] = s / (2 * n + 1); } }
      for (let k = 0; k < N; k++) F[k] -= D[k]; }
    return F; };
  const poly = (g, r) => { r.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...px(p))); g.closePath(); };
  const layer = (blur, draw) => { const c = canvas(RES), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, RES, RES); g.fillStyle = '#fff'; draw(g); if (!blur) return [c, g];
    const d = canvas(RES), e = d.getContext('2d', { willReadFrequently: true }); e.filter = 'blur(' + blur + 'px)'; e.drawImage(c, 0, 0); e.filter = 'none'; c.width = 1; return [d, e]; }; // blur once, never per shape
  const road = field(r => r.c), path = near ? field(r => !r.c) : null;
  const [gc, gg] = layer(near ? 1.3 : .6, g => { for (const a of city.areas) if (a.k === 'park' || a.k === 'bed') { g.beginPath(); poly(g, a.p); g.fill(); } g.fillStyle = '#000'; for (const a of city.areas) if (a.k === 'square') { g.beginPath(); poly(g, a.p); g.fill(); } });
  // gardens whose lawns are mapped one by one are paved everywhere else, whatever their tree tops look like from above
  const mid = p => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length], lawns = city.areas.filter(a => a.k === 'park').map(a => mid(a.p)), laid = city.areas.filter(a => a.k === 'parkland' && lawns.filter(p => inPoly(...p, a.p)).length > 3).map(a => a.p);
  const walk = city.slope ? walkLine(city).map(l => [...l, ...l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * 25, p[1] + (b[0] - a[0]) / L * 25]; }).reverse()]).concat(near && !city.crop ? [corridor(5.9, ALLEY), corridor(6.4, SEFERLI)] : []) : []; // the walk along the sea, 25 m deep, and the upper alley of the park
  const [vc, vg] = city.sat ? layer(0, g => { g.imageSmoothingQuality = 'high'; const H = city.sat.half, a = px([-H, H]), b = px([H, -H]); g.drawImage(satCanvas(city.sat), a[0], a[1], b[0] - a[0], b[1] - a[1]); g.fillStyle = '#000'; for (const r of [city.old, ...laid, ...(near ? [PLAZA, PAVED, TOWN, ...walk] : []), ...city.areas.filter(a => a.k === 'square').map(a => a.p)]) { g.beginPath(); poly(g, r); g.fill(); } }) : [];
  const [sc, sg] = near ? layer(0, g => { g.fillStyle = '#fff'; g.beginPath(); poly(g, PLAZA); g.fill(); g.fillStyle = '#707070'; for (const a of city.areas) if (a.k === 'square') { g.beginPath(); poly(g, a.p); g.fill(); } g.fillStyle = '#fff'; if (city.slope) { for (const l of walk) { g.beginPath(); poly(g, l); g.fill(); } g.fillStyle = '#000'; for (const a of city.areas) if (a.k === 'park' || a.k === 'bed') { g.beginPath(); poly(g, a.p); g.fill(); } g.fillStyle = '#fff'; } g.beginPath(); poly(g, PAVED); g.fill(); }) : [];
  const [oc, og] = near ? [] : layer(0, g => { // white: old town, grey: other streets mapped as setts
    g.lineCap = 'butt'; for (const [s, c] of [[1, '#808080'], [0, '#000']]) { g.strokeStyle = c; for (const r of city.roads) if (r.c && !!r.s === !!s) { g.lineWidth = (r.w + (s ? 3 : 0)) * K; g.beginPath(); r.p.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...px(p))); g.stroke(); } }
    g.fillStyle = '#fff'; g.beginPath(); poly(g, city.old); g.fill(); });
  const S = near && !PART ? 1440 : 1024, o = canvas(S), q = o.getContext('2d'), k2 = S / (2 * HALF); q.fillStyle = '#000'; q.fillRect(0, 0, S, S); q.fillStyle = '#fff';
  for (const b of city.buildings) { if (Math.abs(b.r[0][0]) > HALF + 40 || Math.abs(b.r[0][1] - MID) > HALF + 40) continue; q.beginPath(); b.r.forEach((p, i) => q[i ? 'lineTo' : 'moveTo']((p[0] + HALF) * k2, (HALF + MID - p[1]) * k2)); q.closePath(); q.globalAlpha = Math.min(1, b.h / 11); q.fill(); }
  const [ac, ag] = layer(0, g => { g.imageSmoothingQuality = 'high'; const s = canvas(S), e = s.getContext('2d'); e.filter = 'blur(' + (2.1 * k2).toFixed(1) + 'px)'; e.drawImage(o, 0, 0); g.drawImage(s, 0, 0, RES, RES); });
  const data = new Uint8Array(N * 4), enc = v => Math.max(0, Math.min(255, Math.round((-v / 16 + .5) * 255)));
  for (let y = 0; y < RES; y += 256) { const G = gg.getImageData(0, y, RES, 256).data, A = ag.getImageData(0, y, RES, 256).data, O = (og || sg).getImageData(0, y, RES, 256).data, V = vg?.getImageData(0, y, RES, 256).data;
    for (let i = 0, k = y * RES; i < G.length; i += 4, k++) { data[k * 4] = enc(road[k]); data[k * 4 + 1] = near ? (O[i] > 200 ? 255 : O[i] > 60 ? 143 : enc(path[k])) : O[i]; data[k * 4 + 2] = V ? Math.max(G[i], V[i] * Math.max(0, Math.min(1, (road[k] - 4) / 3))) : G[i]; /* outside mapped lawns the pavement beside a street stays paved, whatever its trees look like from above */ data[k * 4 + 3] = A[i]; } }
  for (const c of [gc, oc, sc, ac, o, vc]) if (c) c.width = 1;
  const t = new THREE.DataTexture(data, RES, RES, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; };
  return { t, road };
}

// Fountains Square: paved from wall to wall with the wave pattern seen in photographs
const PLAZA = [[31, 546.6], [68.3, 434.8], [124.7, 454.1], [194.5, 477.1], [212, 492], [236, 540], [252, 592], [241.6, 620.3], [214, 632], [160, 606], [131, 595], [92, 582], [36.6, 552.5]]; // the mapped outline of the square, widened to the houses

export const inCourt = (x, y, m = 0) => Math.abs((x - 119) * .796 + (y - 16.5) * .605) < 16.2 + m && Math.abs((y - 16.5) * .796 - (x - 119) * .605) < 9.7 + m;

export function paintMask(city) {
  const a = paint(city, HALF, RES, true, MID), b = paint(city, FAR, PART ? 1024 : 2048, false), K = RES / (2 * HALF);
  const roadAt = (x, y) => { const i = Math.round((x + HALF) * K - .5), j = Math.round((HALF + MID - y) * K - .5); return i < 0 || j < 0 || i >= RES || j >= RES ? -8 : -a.road[j * RES + i]; };
  return { uniforms: { uMask: { value: a.t }, uMapHalf: { value: HALF }, uMapMid: { value: MID }, uFar: { value: b.t }, uFarHalf: { value: FAR }, uSat: { value: satTexture(city.sat) } }, roadAt, kerbs: contour(a.road, K) };
}
function contour(F, K) { // marching squares at the kerb line; returns [x0,y0,x1,y1] with the street on the left
  const out = [], st = 2, P = (i, j) => [(i + .5) / K - HALF, HALF + MID - (j + .5) / K];
  for (let j = st; j < RES - 2 * st; j += st) for (let i = st; i < RES - 2 * st; i += st) { const wx = (i + .5) / K - HALF, wy = HALF + MID - (j + .5) / K; if (!(Math.abs(wx) < 470 && Math.abs(wy) < 470) && !strip(wx, wy, 25)) continue;
    const a = F[j * RES + i], b = F[j * RES + i + st], c = F[(j + st) * RES + i + st], d = F[(j + st) * RES + i], m = (a < 0) | (b < 0) << 1 | (c < 0) << 2 | (d < 0) << 3; if (!m || m === 15) continue;
    const T = () => P(i + st * a / (a - b), j), R = () => P(i + st, j + st * b / (b - c)), B = () => P(i + st * d / (d - c), j + st), L = () => P(i, j + st * a / (a - d));
    const e = { 1: [[T, L]], 2: [[R, T]], 3: [[R, L]], 4: [[B, R]], 5: [[T, L], [B, R]], 6: [[B, T]], 7: [[B, L]], 8: [[L, B]], 9: [[T, B]], 10: [[R, T], [L, B]], 11: [[R, B]], 12: [[L, R]], 13: [[T, R]], 14: [[L, T]] }[m];
    for (const [p, q] of e) out.push([...p(), ...q()]); }
  return out;
}

export function makeGround(city, shared) {
  const t = city.terrain, n = t.n, drop = new Set(city.shore.gone), g = new THREE.BufferGeometry(), pos = new Float32Array(n * n * 3), idx = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; pos[k * 3] = t.x + i * t.cell; pos[k * 3 + 1] = t.z[k]; pos[k * 3 + 2] = -(t.y + j * t.cell); if (i < n - 1 && j < n - 1) if (!drop.has(k) && !city.shore.cut[k]) idx.push(k, k + 1, k + n, k + 1, k + n + 1, k + n); }
  const P = [], z = heightSampler(t); for (const f of Object.values(city.shore.cut)) for (let q = 0; q < f.length; q += 2) { idx.push(n * n + P.length / 3); P.push(f[q], z(f[q], f[q + 1]), -f[q + 1]); } // triangles trimmed to the shore
  { const all = new Float32Array(pos.length + P.length); all.set(pos); all.set(P, pos.length); g.setAttribute('position', new THREE.BufferAttribute(all, 3)); } g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uAlb, uNrm; uniform sampler2D uMask, uFar, uSat; uniform float uMapHalf, uMapMid, uFarHalf; varying vec3 vP;
      vec4 gA, gN; float pave = 0., pale = 0., walkSide = 0.; vec2 walkUV; const vec2 AL[${ALLEY.length}] = vec2[](${ALLEY.map(p => `vec2(${p[0].toFixed(1)}, ${(-p[1]).toFixed(1)})`).join(',')});
      float walkway(vec2 w) { float m = 1e9; if (w.x < 130. || w.x > 700.) return m; for (int i = 1; i < ${ALLEY.length}; i++) { vec2 a = AL[i - 1], d = AL[i] - a; float L = length(d); d /= L; vec2 r = w - a; float t = clamp(dot(r, d), 0., L), l = length(r - d * t); if (l < m) { m = l; walkSide = dot(r, vec2(d.y, -d.x)); walkUV = vec2(dot(r, d), walkSide); } } return m; }
      const vec2 SF[${SEFERLI.length}] = vec2[](${SEFERLI.map(p => `vec2(${p[0].toFixed(1)}, ${(-p[1]).toFixed(1)})`).join(',')});
      float seferli(vec2 w) { float m = 1e9, run = 0.; if (w.x < -115. || w.x > 95. || w.y > -380.) return m; for (int i = 1; i < ${SEFERLI.length}; i++) { vec2 a = SF[i - 1], d = SF[i] - a; float L = length(d); d /= L; vec2 r = w - a; float t = clamp(dot(r, d), 0., L), l = length(r - d * t); if (l < m) { m = l; walkUV = vec2(run + dot(r, d), dot(r, vec2(d.y, -d.x))); } run += L; } return m; }
       void lay(float w, float layer, vec2 uv, vec2 dx, vec2 dy){ if (w < .004) return; vec4 a = textureGrad(uAlb, vec3(uv, layer), dx, dy); a.rgb *= a.rgb; gA += a * w; gN += textureGrad(uNrm, vec3(uv, layer), dx, dy) * w; }`)
    .replace('#include <color_fragment>', /* glsl */`
      { vec2 c = vec2(vP.x - 119., -vP.z - 16.5); if (abs(dot(c, vec2(.796, .605)) + .1) < 15.85 && abs(dot(c, vec2(-.605, .796))) < 9.4) discard; } // the sunken market court
      vec2 w = vP.xz, dx = dFdx(w), dy = dFdy(w); vec2 mu = (w + vec2(0., uMapMid)) / (2. * uMapHalf) + .5; bool inMap = all(lessThan(abs(mu - .5), vec2(.499)));
      vec4 f4 = texture(uFar, clamp(w / (2. * uFarHalf) + .5, .001, .999)), k = inMap ? texture(uMask, mu) : vec4(f4.r, 0., f4.ba);
      float mac = texture(uAlb, vec3(w * .017, 1.)).a, det = texture(uAlb, vec3(w * .13, 1.)).a, fp = max(length(dx), length(dy));
      float rd = (k.r - .5) * 16., pd = (k.g - .5) * 16., aa = max(fp * .7, .02), old = smoothstep(.7, .8, f4.g), sett = smoothstep(.2, .3, f4.g) * (1. - old);
      float street = smoothstep(-aa, aa, rd), pathw = smoothstep(-aa, aa, pd + (det - .5) * .1) * float(inMap);
      float eg = max(fwidth(k.b), .04), grass = smoothstep(.5 - eg, .5 + eg, k.b + (det - .5) * .03) * (1. - street) * (1. - pathw) * (1. - smoothstep(-1.5 - aa, -1.5 + aa, rd));
      float side = old * smoothstep(-1.35 - aa, -1.35 + aa, rd) * (1. - street);                       // flagged strip beside old-town streets
      float setts = old * (1. - grass) * (1. - side) + street * sett, yard = float(inMap) * (1. - old) * (1. - grass) * (1. - street) * (1. - pathw) * smoothstep(-6.2, -7.2, rd) * smoothstep(-5., -6., pd), asph = street * (1. - old - sett) + yard, rest = max(0., 1. - setts - asph - grass); gA = gN = vec4(0.);
      lay(asph, 3., w / 3.5, dx / 3.5, dy / 3.5); lay(setts, 2., w / 1.9, dx / 1.9, dy / 1.9); lay(grass, 4., w / 3., dx / 3., dy / 3.); lay(rest, 5., w / 2., dx / 2., dy / 2.);
      float tot = asph + setts + grass + rest; gA /= tot; gN /= tot;
      float plaza = smoothstep(4., 5.5, pd) * rest; pave = 0.; vec2 nz = vec2(w.x - 219., -w.y - 675.); nz = vec2(dot(nz, vec2(.9336, .3584)), dot(nz, vec2(-.3584, .9336)));
      if (plaza > .01 && nz.x > -5. && nz.y > -60.) { // Nizami street: dark setts laid in fans, each fan edged with a pale band
        const float R = 2.7; float ro = floor(nz.x / R), d = 9., own = 0.; vec2 cc = vec2(0.); for (int i = 1; i >= -1; i--) { float r0 = ro - float(i), sh = mod(r0, 2.) * R; vec2 c = vec2(r0 * R, floor((nz.y - sh) / (2. * R) + .5) * 2. * R + sh); float l = length(nz - c); if (l < R && nz.x > c.x - .001) { d = l; cc = nz - c; } }
        float pf = fp, band = d < 8. ? 1. - smoothstep(.085 - pf, .085 + pf, abs(d - R + .11)) : 0., ringn = floor(d / .115), joint = smoothstep(.0, .22, abs(fract(d / .115) - .5) * 2.) * smoothstep(.0, .16, abs(fract(atan(cc.y, cc.x) * max(ringn, 1.) * 1.05 + ringn * .37) - .5) * 2.), near1 = 1. - smoothstep(.02, .07, fp), tn = texture(uAlb, vec3(nz * .43, 2.)).a;
        vec3 dark = vec3(.19,.166,.142) * (.72 + .6 * tn) * mix(1., .55 + .5 * joint, near1), lt = vec3(.46,.42,.36) * (.8 + .35 * det); float vis = 1. - smoothstep(.35, 1.2, pf); gA.rgb = mix(gA.rgb, mix(mix(dark, lt, .11), mix(dark, lt, band), vis), plaza); gN.xy = mix(gN.xy, vec2(.5), plaza * .6); gN.z = mix(gN.z, .62, plaza); pave = plaza; }
      else if (plaza > .01 && nz.x < 60. && nz.y < -40. && nz.x > -170. && nz.y > -260.) { // Fountains Square: grey slate in fish scales edged with white, about 3.4 m wide (photographs)
        const float R = 1.7; vec2 m = vec2(nz.y, -nz.x); float ro = floor(m.y / R), d = 9.; for (int i = 1; i >= -1; i--) { float r0 = ro - float(i), sh = mod(r0, 2.) * R; vec2 c = vec2(floor((m.x - sh) / (2. * R) + .5) * 2. * R + sh, r0 * R); float l = length(m - c); if (l < R && m.y > c.y - .001) d = l; }
        float pf = fp, band = d < 8. ? 1. - smoothstep(.1 - pf, .1 + pf, abs(d - R + .13)) : 0., vis = 1. - smoothstep(.35, 1.2, pf); vec3 dark = vec3(.205,.22,.235) * (.78 + .45 * texture(uAlb, vec3(m * .5, 2.)).a), lt = vec3(.62,.62,.6) * (.85 + .25 * det); gA.rgb = mix(gA.rgb, mix(mix(dark, lt, .16), mix(dark, lt, band), vis), plaza); gN.z = mix(gN.z, .6, plaza); }
      else if (plaza > .01 && walkway(w) < 6.6) { // upper alley: grey brick with a pair of pale lines (street photographs)
        float e = walkSide; vec2 q = walkUV; float pf = fp, near1 = 1. - smoothstep(.02, .08, fp), row = floor(q.y / .11), jt = max(1. - smoothstep(.004, .009 + pf, abs(fract(q.y / .11) - .5) * -.11 + .055), 1. - smoothstep(.004, .009 + pf, abs(fract(q.x / .22 + mod(row, 2.) * .5) - .5) * -.22 + .11)), ln = max(1. - smoothstep(.2 - pf, .2 + pf, abs(e - 1.1)), 1. - smoothstep(.2 - pf, .2 + pf, abs(e - 2.1)));
        vec3 br = vec3(.225,.21,.192) * (.8 + .4 * det) * (1. + .16 * near1 * (fract(sin(dot(vec2(row, floor(q.x / .22 + mod(row, 2.) * .5)), vec2(12.99, 78.23))) * 43758.5) - .5)), pl = vec3(.44,.41,.355) * (.86 + .24 * det); gA.rgb = mix(gA.rgb, mix(br, pl, ln * (1. - .6 * smoothstep(.4, 1.6, pf))) * (1. - .4 * jt * near1), plaza); gN.xy = mix(gN.xy, vec2(.5), plaza * .7); gN.z = mix(gN.z, .7, plaza); }
      else if (plaza > .01 && seferli(w) < 7.) { // İslam Səfərli street: pale and grey granite strips with a dark ribbon winding down the middle (opening photographs, May 2026)
        vec2 q = walkUV; float pf = fp, near1 = 1. - smoothstep(.02, .08, fp), row = floor(q.x / .2), col = floor(q.y / .6 + mod(row, 3.) / 3.), h = fract(sin(dot(vec2(row, col), vec2(12.99, 78.23))) * 43758.5), jt = max(1. - smoothstep(.004, .009 + pf, .1 - abs(fract(q.x / .2) - .5) * .2), 1. - smoothstep(.004, .009 + pf, .3 - abs(fract(q.y / .6 + mod(row, 3.) / 3.) - .5) * .6)), rb = 1. - smoothstep(.42 - pf, .5 + pf, abs(q.y - 1.05 * sin(q.x * .62)));
        vec3 st = mix(vec3(.46,.455,.44), vec3(.3,.3,.3), step(.68, h) * (1. - smoothstep(.15, .6, fp)) + .3 * smoothstep(.15, .6, fp)), rc = vec3(.15,.155,.165); gA.rgb = mix(gA.rgb, mix(st, rc, rb * (1. - .5 * smoothstep(.5, 1.6, pf))) * (.86 + .24 * det) * (1. - .3 * jt * near1), plaza); gN.xy = mix(gN.xy, vec2(.5), plaza * .7); gN.z = mix(gN.z, .62, plaza); }
      else if (plaza > .01) { // the walk by the sea: pale slabs crossed by grey bands (photographs)
        vec2 q = mat2(.996, .087, -.087, .996) * w, c = abs(fract(q / 5.6) - .5) * 5.6, s = abs(fract(q / .8) - .5) * .8; float pf = fp, bd = max(1. - smoothstep(.34 - pf, .34 + pf, c.x), 1. - smoothstep(.34 - pf, .34 + pf, c.y)), jt = (1. - smoothstep(.006, .012 + pf, min(s.x, s.y))) * (1. - smoothstep(.03, .09, fp)); vec3 lt = vec3(.5,.465,.4) * (.86 + .24 * det), gr = vec3(.285,.28,.272) * (.86 + .24 * det); gA.rgb = mix(gA.rgb, mix(lt, gr, mix(bd, .22, smoothstep(.6, 2., pf))) * (1. - .35 * jt), plaza); gN.xy = mix(gN.xy, vec2(.5), plaza * .7); gN.z = mix(gN.z, .55, plaza); }
      { vec2 mk = vec2(w.x - 430., -w.y - 598.); mk = vec2(dot(mk, vec2(.945, .327)), dot(mk, vec2(-.327, .945))); float in2 = rest * step(abs(mk.x), 66.) * step(abs(mk.y), 60.); if (in2 > .01) { float row = floor(mk.y / .14), of = fract(row * .37), h = fract(sin(dot(vec2(row, floor(mk.x / 1.1 + of)), vec2(12.99, 78.23))) * 43758.5), v = 1. - smoothstep(.12, .5, fp), jt = max(1. - smoothstep(.003, .008 + fp, .07 - abs(fract(mk.y / .14) - .5) * .14), 1. - smoothstep(.003, .008 + fp, .55 - abs(fract(mk.x / 1.1 + of) - .5) * 1.1)) * (1. - smoothstep(.02, .07, fp)); gA.rgb = mix(gA.rgb, mix(vec3(.46,.455,.44), vec3(.29,.29,.295), mix(.22, step(.78, h), v)) * (.86 + .24 * det) * (1. - .3 * jt), in2); gN.xy = mix(gN.xy, vec2(.5), in2 * .7); gN.z = mix(gN.z, .62, in2); pale = max(pale, in2); } } // long grey granite strips round the Khagani garden (photographs of September 2024)
      { // Məhəmməd Əmin Rəsulzadə street: blue-grey bricks with darker bands (photograph at No. 4; the exact figure of the bands is simplified)
        vec2 a = w.y > -205. ? vec2(323., -156.) : vec2(286., -205.), d = w.y > -205. ? vec2(-.603, -.798) : vec2(-.603, -.798), r = w - a; vec2 q = vec2(dot(r, d), dot(r, vec2(d.y, -d.x))); float in3 = rest * step(abs(q.y), 9.) * step(-6., q.x) * step(q.x, w.y > -205. ? 70. : 152.); if (in3 > .01) { float row = floor(q.y / .11), of = mod(row, 2.) * .5, h = fract(sin(dot(vec2(row, floor(q.x / .22 + of)), vec2(12.99, 78.23))) * 43758.5), pf = fp, near1 = 1. - smoothstep(.02, .08, fp), zig = abs(abs(fract(q.x / 7.) - .5) * 2. * 4.4 - 2.2 - q.y * .999), bd = max(max(1. - smoothstep(.16 - pf, .16 + pf, abs(abs(q.y) - 2.9)), 1. - smoothstep(.16 - pf, .16 + pf, abs(abs(q.y) - 3.6))), (1. - smoothstep(.2 - pf, .2 + pf, zig * .62)) * step(abs(q.y), 2.7)), jt = max(1. - smoothstep(.004, .009 + pf, .055 - abs(fract(q.y / .11) - .5) * .11), 1. - smoothstep(.004, .009 + pf, .11 - abs(fract(q.x / .22 + of) - .5) * .22));
          vec3 br = vec3(.29,.295,.305) * (.8 + .4 * det) * (1. + .22 * near1 * (h - .5)); gA.rgb = mix(gA.rgb, mix(br * .9, br * .42, bd * (1. - .6 * smoothstep(.4, 1.6, pf))) * (1. - .35 * jt * near1), in3); gN.xy = mix(gN.xy, vec2(.5), in3 * .7); gN.z = mix(gN.z, .6, in3); pale = max(pale, in3); } }
      { vec2 mk = vec2(w.x - 92., -w.y - -848.); mk = vec2(dot(mk, vec2(.988, -.155)), dot(mk, vec2(.155, .988))); float sq = (rest + yard) * smoothstep(33., 32., abs(mk.x)) * smoothstep(54., 53., abs(mk.y)); vec2 s = abs(fract(mk / 1.2) - .5) * 1.2; float jt = (1. - smoothstep(.008, .016 + fp, min(s.x, s.y))) * (1. - smoothstep(.04, .12, fp)); gA.rgb = mix(gA.rgb, vec3(.6,.585,.55) * (.86 + .24 * det) * (1. - .3 * jt), sq); pale = sq; } // white slabs before Dəniz Mall (aerial photographs)
      { // lower fair ground of the park: dark setts with pale rings (street photographs, January 2015; ring size estimated)
        vec2 m = vec2(w.x - 349., -w.y + 32.); vec2 q = vec2(dot(m, vec2(.663, .748)), dot(m, vec2(-.748, .663))); float in1 = (rest + yard) * smoothstep(61., 60., abs(q.x)) * smoothstep(23., 22., abs(q.y)); if (in1 > .01) { vec2 c = (fract(q / 15. + .5) - .5) * 15.; float l = length(c), pf = fp, rg = max(1. - smoothstep(.22 - pf, .22 + pf, abs(l - 5.6)), 1. - smoothstep(.15 - pf, .15 + pf, abs(l - 2.6))), jt = (1. - smoothstep(.0, .3, abs(fract(l / .12) - .5) * 2.)) * (1. - smoothstep(.02, .07, fp)); gA.rgb = mix(gA.rgb, mix(vec3(.21,.2,.185) * (.8 + .4 * det), vec3(.43,.4,.35) * (.86 + .24 * det), rg * (1. - .5 * smoothstep(.4, 1.6, pf))) * (1. - .35 * jt), in1); gN.z = mix(gN.z, .7, in1); pale = max(pale, in1); } }
      float lod = 1. - smoothstep(.15, .6, fp);
      float kerb = smoothstep(-.24 - aa, -.24 + aa, rd) * (1. - street), gut = street * (1. - smoothstep(.0, .55, rd));
      gA.rgb = mix(gA.rgb, vec3(.44,.425,.39) * (.8 + .4 * det), kerb * (.4 + .6 * lod)); gA.rgb *= 1. - .38 * gut;
      gA.rgb = mix(gA.rgb, gA.rgb * vec3(1.9,1.8,1.62), yard * (.6 + .5 * mac)); float wheel = asph * street * smoothstep(.9, 1.6, rd) * (1. - smoothstep(2.1, 2.9, rd)); gA.rgb *= 1. + .16 * wheel;
      float edging = (1. - smoothstep(.06, .16, abs(k.b - .5))) * float(inMap) * (1. - street) * step(.02, k.b) * step(rd, -.5); gA.rgb = mix(gA.rgb, vec3(.4,.385,.35), edging * .55 * (1. - grass * .4));
      diffuseColor.rgb = gA.rgb * (.68 + .62 * mac) * (.86 + .28 * det); vec2 nt = gN.xy * 2. - 1.;${PAINT ? ` { vec3 fl = asph * textureLod(uAlb, vec3(w, 3.), 7.).rgb + setts * textureLod(uAlb, vec3(w, 2.), 7.).rgb + grass * vec3(.44,.50,.22) + rest * textureLod(uAlb, vec3(w, 5.), 7.).rgb; fl = fl * fl / (tot * tot); fl = mix(fl, vec3(.36,.315,.255), .75 * setts / tot * (1. - old)); fl = mix(fl, vec3(.105,.1,.1), .82 * setts / tot * old); diffuseColor.rgb *= mix(vec3(1.), vec3(.5,.52,.57), old * setts / tot); diffuseColor.rgb = mix(diffuseColor.rgb, fl * (.8 + .4 * mac) * (1. - .25 * gut), max(plaza, pale) > .01 ? 0. : (1. - kerb) * mix(.3, .68, smoothstep(.006, .05, fp))); nt *= mix(.75, .4, smoothstep(.006, .05, fp)); /* close by the slabs and setts show, further off they melt into a flat wash */ }` : ''}
      { vec3 sc = texture(uSat, vec2(w.x, w.y) / 4000. + .5).rgb; sc *= sc; float sl = dot(sc, vec3(.35, .5, .15)); sc = mix(vec3(sl), sc, 1.35) * (.72 + .3 * mac + .26 * det); // what the satellite sees: bare hillside, dry grass, red earth, pale concrete
        float open = 1. - smoothstep(.12, .5, k.a); diffuseColor.rgb = mix(diffuseColor.rgb, sc, max(plaza, pale) > .01 ? 0. : (1. - street) * (1. - kerb) * (.42 * grass + (rest + yard) * (1. - .85 * pathw) * (.2 + .5 * open) * (1. - .8 * old))); }`)
    .replace('#include <emissivemap_fragment>', PAINT ? 'totalEmissiveRadiance += diffuseColor.rgb * uLampC * float(inMap) * (1. - grass * .7) * (.07 + .34 * k.a) * uLampOn; // light spilling from windows and fronts into the streets' : '')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gN.z - .1 * wheel, .3, 1.);')
    .replace('#include <normal_fragment_maps>', `{ vec3 gn = normalize(inverseTransformDirection(normal, viewMatrix)); gn = normalize(gn + vec3(nt.x, 0., nt.y)); normal = normalize((viewMatrix * vec4(gn, 0.)).xyz); }`)
    .replace('#include <aomap_fragment>', 'float ao = gN.w * (1. - .6 * k.a); reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, dot(reflectedLight.indirectDiffuse, vec3(.35, .5, .15)) * vec3(1.05, 1.03, 1.12), .72 * pave); // dark basalt stays grey in the shade');
  };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; return mesh;
}

const TOWERS = [[-700, 760, 288], [-720, 600, 266], [-812, 690, 271]]; // Flame Towers: x, -north, height of the tip above the water
const SHINE = PAINT ? /* glsl */`if (uLampOn > .01) { vec2 v = vP.xz - cameraPosition.xz; float D = max(length(v), 1.), ch = max(cameraPosition.y - vP.y, 1.); vec2 d = v / D, sd = vec2(-d.y, d.x), wv = texture(uNrm, vec3(vP.xz / 6. + uT * vec2(.06, .04), 8.)).xy - .5 + texture(uNrm, vec3(vP.zx / 19. - uT * vec2(.03, .02), 8.)).xy - .5; float far = 1. - smoothstep(900., 2600., D), acc = 0., h = 2.;
  for (int i = 0; i < 12; i++) { float t = h * D / ch * (1. + wv.x * .9); vec2 p = vP.xz + d * t + sd * wv.y * (1.5 + t * .05); vec4 lp = textureLod(uLamp, (p - uLampBox.xy) / uLampBox.zw + .5, clamp(log2(t * .09), 0., 5.)); acc += (lp.r * exp(-h / 26.) + lp.b * .7 * exp(-h / 60.)) * smoothstep(1500., 200., t); h *= 1.42; }
  float glint = .35 + 1.3 * smoothstep(-.12, .3, wv.x + wv.y); totalEmissiveRadiance += uLampC * acc * 1.05 * glint * uLampOn * far;
  ${TOWERS.map(t => `{ vec2 q = vec2(${t[0]}., ${t[1]}.) - vP.xz; float L = dot(q, d), lat = dot(q, sd) + wv.y * 34., top = ch * L / D; totalEmissiveRadiance += L > 0. ? ledCol(clamp((top - 100.) / 165., 0., 1.), .3, uSkyT) * exp(-lat * lat / 260.) * smoothstep(80., 120., top) * smoothstep(${t[2] + 30}., ${t[2]}., top) * .42 * glint * uLampOn : vec3(0.); }`).join(' ')} }` : '';

export function makeSea(city, shared) {
  const m = new THREE.MeshStandardMaterial({ color: 0x0d2f35, roughness: .12 }), uT = { value: 0 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, { uT });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uNrm; uniform float uT; varying vec3 vP;' + (PAINT ? '\nuniform float uSkyT;\n' + LED : ''))
      .replace('#include <normal_fragment_maps>', `{ vec2 w = vP.xz; float far = length(vViewPosition);
        vec2 a = texture(uNrm, vec3(w / 9. + uT * vec2(.05, .03), 8.)).xy + texture(uNrm, vec3(w.yx / 23. - uT * vec2(.021, .027), 8.)).xy + texture(uNrm, vec3(w / 71. + uT * vec2(.008, -.006), 8.)).xy - 1.5;
        vec3 nw = normalize(vec3(a.x * 1.1, 1., a.y * 1.1)); nw = normalize(mix(nw, vec3(0.,1.,0.), smoothstep(200., 2500., far) * .6)); normal = normalize((viewMatrix * vec4(nw, 0.)).xyz); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.1, .34, smoothstep(60., 1200., length(vViewPosition)));')
      .replace('#include <emissivemap_fragment>', PAINT ? SHINE : '');
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), m); mesh.position.set(3000, city.sea, 0); mesh.receiveShadow = true;
  mesh.userData.uT = uT; return mesh;
}
export { inPoly };
