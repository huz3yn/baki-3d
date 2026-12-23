// Landmarks of the wider map. Footprints, position and orientation come from OpenStreetMap; which side is the front
// was read off open photographs with a known camera position (data/photo-notes.md). Heights of details are estimates.
import { sport, office, longhouse } from './west.js';
import * as THREE from 'three';
import { band, box, offset, area } from './buildings.js';
import { S } from './facade.js';
import { M, at, ring, flat, basis, arch, dome, windowed } from './landmarks.js';
import { hokumet, mdram, saray, tyuz, kino } from './civic.js';
import { skin } from './places.js';

const C = (hex, plain = 128) => { const n = parseInt(hex, 16); return [1, 1, S.DOME, .4, n >> 16, n >> 8 & 255, n & 255, plain]; }; // smooth coloured surface
const W = (b, hex, l = b.l, h = b.h, bits = 16) => [h, l, S.BOOM, b.k, ...C(hex).slice(4, 7), bits]; // wall with windows
const mid = r => { let x = 0, y = 0, A = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length], k = p[0] * q[1] - q[0] * p[1]; A += k; x += (p[0] + q[0]) * k; y += (p[1] + q[1]) * k; }); return [x / 3 / A, y / 3 / A]; };
const edge = (r, i) => { const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { a, b, L, u, n: [u[1], -u[0]] }; };
const on = (e, s, d = 0) => [e.a[0] + e.u[0] * s + e.n[0] * d, e.a[1] + e.u[1] * s + e.n[1] * d];
const loft = (bag, levels, A) => { for (let i = 1; i < levels.length; i++) band(bag, levels[i - 1][0], levels[i - 1][1], levels[i][0], levels[i][1], A, levels[i - 1][1] - levels[0][1]); };
const scale = (r, c, k) => r.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]);
const post = (bag, c, y0, y1, r0, r1, A, n = 14) => bag.solid(new THREE.CylinderGeometry(r1, r0, y1 - y0, n), at(c[0], (y0 + y1) / 2, c[1]), A);

// Each tower rises almost straight at its pointed corner, on the outer side of the group, and curves in from the other side.
const TIP = { 182: [-692, -816], 165: [-731, -585.5], 161: [-833.5, -700.5] };
function flame(bag, b) {
  const tip = TIP[b.h], k = b.r.reduce((m, p, i) => Math.hypot(p[0] - tip[0], p[1] - tip[1]) < Math.hypot(b.r[m][0] - tip[0], b.r[m][1] - tip[1]) ? i : m, 0), r = [];
  b.r.forEach((p, i) => { const q = b.r[(i + 1) % b.r.length], P = i === k ? [p] : [], f = i === k ? 0 : .25, t = (i + 1) % b.r.length === k ? 1 : .75; r.push(...P, [p[0] + (q[0] - p[0]) * (f || .12), p[1] + (q[1] - p[1]) * (f || .12)], [p[0] + (q[0] - p[0]) * Math.min(t, .88), p[1] + (q[1] - p[1]) * Math.min(t, .88)]); });
  const c = mid(b.r), V = b.r[k], away = [(V[0] - c[0]) * .06, (V[1] - c[1]) * .06], N = 30, A = [b.h, b.l, S.GLASS, b.k], levels = [[r, b.g - 1]];
  for (let i = 1; i <= N; i++) { const f = i / N, s = Math.max(.02, (1 + .16 * Math.sin(Math.min(1, f / .62) * Math.PI)) * Math.pow(Math.max(0, 1 - Math.pow(f, 2.5)), .72)), o = Math.sin(Math.min(1, f * 1.5) * Math.PI) - .9 * f * f; // belly, then the lean of the tip
    levels.push([r.map(p => [V[0] + away[0] * o + (p[0] - V[0]) * s, V[1] + away[1] * o + (p[1] - V[1]) * s]), b.t + b.h * f]); }
  loft(bag, levels, A);
}

// A carpet half unrolled: the shell lies along the building and narrows to the east; its open, glazed end looks west to the avenue.
function carpet(bag, b, ground) {
  const u = [.987, -.161], n = [.161, .987], o = [-34.3, -717.1], q = (s, t) => [o[0] + u[0] * s + n[0] * t, o[1] + u[1] * s + n[1] * t], y = b.t, glass = [6, 2, S.GLASS, .3], bronze = C('8d6d43'), deck = C('6e5637');
  const base = offset(b.r, -2.4); band(bag, base, b.g - 1, base, y + 5, glass, 0); band(bag, base, y + 5, b.r, y + 5.8, deck); band(bag, b.r, y + 5.8, b.r, y + 6.6, deck); flat(bag, b.r, y + 6.6, C('4c4338'));
  const N = 22, K = 34, L = 124, sec = s => { const k = s / L, w = 11.6 - 4.6 * k, h = 10.6 - 5.4 * k; return Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * (1.12 - 1.24 * i / N); return [Math.cos(a) * w, 6.4 + 1.1 * k + h * .34 + Math.sin(a) * h * .82]; }); };
  const P3 = (s, [t, z]) => { const p = q(s, 11.2 + t); return new THREE.Vector3(p[0], y + z, -p[1]); }, tone = ['c9b48b', 'b79a66', '9a7a48', '7d5f36'].map(c => C(c));
  for (let j = 0; j < K; j++) { const s0 = -4 + (L + 4) * j / K, s1 = -4 + (L + 4) * (j + 1) / K, r0 = sec(s0), r1 = sec(s1);
    for (let i = 0; i < N; i++) { const a = P3(s0, r0[i]), c = P3(s1, r0[i] && r1[i]), d = P3(s1, r1[i + 1]), e = P3(s0, r0[i + 1]), nn = c.clone().sub(a).cross(e.clone().sub(a)).normalize(), v = (i + 1) % 6, h = j % 5; // rows of medallions
      let A = tone[0]; if (i < 1 || i > N - 2) A = tone[3]; else if (v === 0) A = tone[1]; else if ((h === 2 && v > 1 && v < 5) || (h > 0 && h < 4 && v === 3)) A = tone[2]; else if (h > 0 && h < 4 && v > 1 && v < 5) A = tone[1];
      const out = new THREE.Vector3(0, y + 9, 0).setX(a.x).setZ(a.z), up = a.y > y + 8.5 ? 1 : 0; void out; if (up && nn.y < 0) { nn.negate(); bag.quad(a.toArray(), e.toArray(), d.toArray(), c.toArray(), nn.toArray(), 0, 0, 3.6, 1.6, A, 3.6); } else bag.quad(a.toArray(), c.toArray(), d.toArray(), e.toArray(), nn.toArray(), 0, 0, 3.6, 1.6, A, 3.6); } }
  for (const [s, back] of [[-2.6, 0], [L - .5, 1]]) { const r = sec(s), c = [0, r[0][1]], pts = r.map(p => P3(s, p)), m = P3(s, c), nn = back ? [u[0], 0, -u[1]] : [-u[0], 0, u[1]], A = back ? tone[2] : glass; // the two ends
    for (let i = 0; i < N; i++) { const k = bag.p.length / 3, tri = back ? [m, pts[i + 1], pts[i]] : [m, pts[i], pts[i + 1]]; for (const v of tri) { bag.p.push(v.x, v.y, v.z); bag.n.push(...nn); bag.u.push(v.x * n[0] - v.z * n[1], v.y - y); bag.at(A, 1); bag.l.push(20, 0, 0); } bag.i.push(k, k + 1, k + 2, k, k + 2, k + 1); } }
  const r = sec(-4), rod = (a, c, w) => { const v = c.clone().sub(a), l = v.length(); bag.solid(new THREE.CylinderGeometry(w, w, l, 6), new THREE.Matrix4().compose(a.clone().addScaledVector(v, .5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()), new THREE.Vector3(1, 1, 1)), bronze); };
  for (let i = 0; i < N; i++) rod(P3(-4, r[i]), P3(-4, r[i + 1]), .42); const top = t => { let z = 0; for (let i = 0; i < N; i++) { const [a, c] = [r[i], r[i + 1]]; if ((a[0] - t) * (c[0] - t) <= 0) z = Math.max(z, a[1] + (c[1] - a[1]) * (t - a[0]) / (c[0] - a[0] || 1)); } return z; };
  for (let t = -9; t <= 9; t += 3) rod(P3(-2.8, [t + (t < 0 ? .8 : -.8), r[0][1]]), P3(-2.8, [t * .94 + 1.4, Math.max(top(t * .94 + 1.4) - .2, r[0][1])]), .11); rod(P3(-2.8, r[0]), P3(-2.8, r[N]), .34);
  { const e = q(-4, 11.2); for (let k = 0; k < 6; k++) box(bag, [e[0] - u[0] * k * .4, e[1] - u[1] * k * .4], [-n[0], -n[1]], 13, .42, ground(...e) - .6, Math.max(ground(...e) + .9 - k * .15, ground(...e)), M(S.TRIM)); }
}

function mugham(bag, b, ground) { // red rounded shell to the south, glass hall to the north, free white columns north-west
  const R = b.r, y = b.t, red = C('9a5440'), shell = [[-44.22, -589.13], ...R.slice(13, 29), [-31.49, -582.24]], c = mid(shell), hall = [...R.slice(0, 8), R[29], R[30], R[31], R[32]].filter(Boolean), h2 = [R[8], R[9], R[10], R[11], R[12], [-30, -596], [-25, -580], [-30, -574]];
  const lv = [[shell, b.g - 1]]; for (const [z, k] of [[2, 1.0], [5.5, 1.025], [8.5, 1.0], [11, .93], [12.8, .82], [14, .64], [14.4, .5]]) lv.push([scale(shell, c, k), y + z]); { const tone = ['b8694a', 'a95e42', 'c67b58', 'b06347'].map(h => C(h)), pr = (a, b, c) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); }; for (let j = 1; j < lv.length; j++) shell.forEach((_, i) => { const p = edge(lv[j - 1][0], i), q = edge(lv[j][0], i), n = Math.max(1, Math.round(p.L / 2.6)); for (let k = 0; k < n; k++) { const v = pr(i, j, k), pane = j > 1 && j < 5 && v > .74; skin(bag, (s, t) => { const a = on(p, (k + s) * p.L / n), c = on(q, (k + s) * q.L / n), h0 = lv[j - 1][1], h1 = lv[j][1]; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, h0 + (h1 - h0) * t]; }, 1, 1, pane ? [4, 1, S.GLASS, .3] : tone[Math.floor(v * 97) % 4], { two: true }); } }); } flat(bag, lv.at(-1)[0], y + 14.4, red);
  const glass = [10, 3, S.GLASS, .3]; for (const [r0, h] of [[R.slice(0, 8), 10.5], [h2, 8.5]]) { const r = area(r0) < 0 ? [...r0].reverse() : r0; band(bag, r, b.g - 1, r, y + h, glass, 0); const e = offset(r, .5); band(bag, r, y + h - .1, e, y + h, M(S.WHITE)); band(bag, e, y + h, e, y + h + .5, M(S.WHITE)); flat(bag, e, y + h + .5, M(S.TRIM)); } void hall;
  for (const p of [[-56, -584], [-52.5, -580], [-55.5, -577], [-51, -573.5], [-54, -569.5], [-49, -567], [-51.5, -562.5]]) { const g = ground(...p); post(bag, p, g - .4, g + .7, .95, .95, M(S.WHITE)); post(bag, p, g + .7, g + 13, .52, .44, M(S.WHITE)); post(bag, p, g + 13, g + 13.7, .5, .8, M(S.WHITE)); post(bag, p, g + 13.7, g + 14, .85, .85, M(S.WHITE)); }
}

const merlons = (bag, r, y, A, step = 1.15, h = .8) => r.forEach((_, i) => { const e = edge(r, i), n = Math.round(e.L / step); for (let k = 0; k < n; k++) box(bag, on(e, (k + .5) * e.L / n, -.42), e.u, step * .62, .36, y, y + h, A); });
function tezepir(bag, b, ground) { // two minarets stand at the ends of the east front with its three gateways
  const y = b.t, A = C('d9c295', 0), gold = C('caa04a'), H = 14.5, r = b.r, c = mid(r); band(bag, r, b.g - 1, r, y + H, A); flat(bag, r, y + H, M(S.TRIM)); const o = offset(r, .4);
  band(bag, r, y + H - 1.7, o, y + H - 1.2, A); band(bag, o, y + H - 1.2, o, y + H - .6, A); band(bag, o, y + H - .6, r, y + H - .4, A); merlons(bag, r, y + H, A);
  r.forEach((_, i) => { const e = edge(r, i), front = i === 1, list = front ? [[.5, 5.4, 9.6], [.24, 3.2, 7], [.76, 3.2, 7]] : [.14, .38, .62, .86].map(s => [s, 2.3, 7.4]); for (const [s, w, h] of list) { const p = on(e, s * e.L), g = front ? Math.max(ground(...on(e, s * e.L, 1.5)), y - .4) : y + 2.4; arch(bag, p, e.u, w, h, g, { frame: .55, out: .5, trim: S.TRIM, fill: front ? S.WOOD : S.IRON }); arch(bag, on(e, s * e.L, .05), e.u, w - .9, h - .8, g, { frame: .12, out: .3, trim: S.GOLD, fill: front ? S.WOOD : S.IRON }); } });
  band(bag, ring(c, 9.4, 32), y + H, ring(c, 9.4, 32), y + H + 1.2, A); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, u = [-Math.sin(a), Math.cos(a)]; arch(bag, [c[0] + Math.cos(a) * 9, c[1] + Math.sin(a) * 9], u, 1.5, 2.3, y + H + .5, { frame: .3, out: .3, trim: S.GOLD, fill: S.IRON }); }
  dome(bag, c, y + H, 8.9, 8.2, C('dcc58e', 0), { drum: 2.7, n: 40, point: .3 }); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, v = []; for (let k = 0; k <= 10; k++) { const f = k / 12 * Math.PI / 2, R = 8.95 * (Math.cos(f) * .7 + (1 - k / 12) * .3) + .02; v.push(new THREE.Vector3(c[0] + Math.cos(a) * R, y + H + 2.75 + 8.2 * (Math.sin(f) * .88 + k / 12 * .12), -(c[1] + Math.sin(a) * R))); } bag.solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v), 10, .13, 4), new THREE.Matrix4(), gold); }
  post(bag, c, y + H + 10.8, y + H + 13.4, .3, .05, gold, 8);
  for (const p of [r[1], r[2]]) { const q = [p[0] + (c[0] - p[0]) * .1, p[1] + (c[1] - p[1]) * .1], n = 18; band(bag, ring(q, 2.1, n), b.g - 1, ring(q, 2, n), y + 20, A); for (let i = 0; i < 4; i++) band(bag, ring(q, 2 + i * .2, n), y + 20 + i * .3, ring(q, 2.2 + i * .2, n), y + 20.3 + i * .3, A); const d = ring(q, 2.85, n); flat(bag, d, y + 21.2, A); band(bag, d, y + 21.2, d, y + 22.3, A);
    band(bag, ring(q, 1.55, n), y + 21.2, ring(q, 1.5, n), y + 25, A); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; arch(bag, [q[0] + Math.cos(a) * 1.4, q[1] + Math.sin(a) * 1.4], [-Math.sin(a), Math.cos(a)], .7, 1.9, y + 22.4, { frame: .12, out: .2 }); } band(bag, ring(q, 1.5, n), y + 25, ring(q, 1.85, n), y + 25.4, gold); dome(bag, q, y + 25.4, 1.7, 2.6, gold, { n, ribs: .07, point: .35 }); }
}

function shehid(bag, b, ground) { // Ottoman type: cube, grey dome, two slender minarets beside the entrance on the north-east side
  const y = b.t, A = C('c3ad86', 0), lead = C('8f979b'), e = edge(b.r, 11), m = on(e, e.L / 2), w = 14, r = [on(e, e.L / 2 - w / 2, -.6), on(e, e.L / 2 + w / 2, -.6), on(e, e.L / 2 + w / 2, -.6 - w), on(e, e.L / 2 - w / 2, -.6 - w)]; if (area(r) < 0) r.reverse(); const c = mid(r), pad = offset(r, 2.6); void m;
  band(bag, pad, b.g - 1, pad, y + .5, M(S.TRIM)); flat(bag, pad, y + .5, M(S.TRIM)); band(bag, r, y, r, y + 8.4, A); const o = offset(r, .35); band(bag, r, y + 8, o, y + 8.4, A); band(bag, o, y + 8.4, o, y + 8.8, A); flat(bag, o, y + 8.8, lead);
  band(bag, ring(c, 6.6, 8), y + 8.8, ring(c, 6.4, 8), y + 11, A); flat(bag, ring(c, 6.6, 8), y + 11, lead); dome(bag, c, y + 11, 5.9, 5, lead, { drum: .8, n: 28, ribs: .03 }); post(bag, c, y + 16.6, y + 18.6, .12, .03, C('caa04a'), 6);
  r.forEach((_, i) => { const q = edge(r, i), front = q.n[0] * e.n[0] + q.n[1] * e.n[1] > .9; for (const s of [.22, .5, .78]) if (!(front && s === .5)) arch(bag, on(q, q.L * s), q.u, 1.2, 2.6, y + 3.8, { frame: .25, pointed: 0 }); if (front) { arch(bag, on(q, q.L / 2), q.u, 2.6, 4.6, y + .5, { frame: .6, out: .5, fill: S.WOOD }); } else for (const s of [.22, .78]) arch(bag, on(q, q.L * s), q.u, 1, 1.5, y + 1.2, { frame: .2, pointed: 0 }); });
  for (const s of [-w / 2 - .9, w / 2 + .9]) { const q = on(e, e.L / 2 + s, -1.6), n = 14; band(bag, ring(q, 1.35, 8), b.g - 1, ring(q, 1.3, 8), y + 9, A); band(bag, ring(q, 1.3, 8), y + 9, ring(q, .95, n).slice(0, 8), y + 9.01, A); post(bag, q, y + 8.9, y + 19, 1.02, .92, A, n); post(bag, q, y + 19, y + 20.2, .95, 1.55, A, n); post(bag, q, y + 20.2, y + 21.1, 1.6, 1.6, A, n); post(bag, q, y + 21, y + 25.2, .8, .74, A, n); post(bag, q, y + 25.2, y + 25.5, 1, 1, A, n); post(bag, q, y + 25.5, y + 31.5, .92, .03, lead, n); }
}

function drama(bag, b, ground) { // cream stone panels, tall blind niches, brown plinth
  const y = b.t, top = y + b.h, cream = C('ebe3cd', 0), brown = C('b39a72', 0), r = b.r, o = offset(r, .18); band(bag, r, b.g - 1, r, top, cream); band(bag, o, b.g - 1, o, y + 1.2, brown); band(bag, o, y + 1.2, r, y + 1.25, brown); const k = offset(r, .45); band(bag, r, top - .9, k, top - .5, M(S.TRIM)); band(bag, k, top - .5, k, top, M(S.TRIM)); flat(bag, k, top, [1, 1, S.ROOF, b.k]);
  r.forEach((_, i) => { const e = edge(r, i); if (e.L < 14) return; const n = Math.floor(e.L / 4.6), front = i === 7; for (let j = 0; j < n; j++) { const s = (j + .5) * e.L / n, p = on(e, s), g = Math.max(y + 1.5, ground(...on(e, s, 1.5)) + (front ? .1 : 1.3)); arch(bag, p, e.u, 2.9, b.h - 5.2, front ? g : y + 1.9, { frame: .38, pointed: 0, out: .35, fill: S.TRIM }); if (front) arch(bag, on(e, s, .06), e.u, 2.1, 3.6, g, { frame: .12, pointed: 0, out: .12, fill: j > 1 && j < n - 2 ? S.WOOD : S.IRON }); else if (j % 3 === 1) box(bag, on(e, s, 0), e.u, 1.3, .12, y + 6, y + 7.8, [1, 1, S.IRON, .5]); } });
}

function muzey(bag, b, ground) { // former Lenin museum: twelve columns across the whole front, engaged columns down both sides, one deep entablature
  const y = b.t, top = y + b.h - .6, cap = top - 6, r = b.r, e = edge(r, 1), T = C('e2d5b4', 0), wide = offset(r, .6), back = r.map((p, i) => i === 1 ? on(e, 0, -4.6) : i === 2 ? on(e, e.L, -4.6) : p), g = Math.min(ground(...on(e, e.L / 2, 6)), y);
  windowed(bag, back, y, b.g - 1, cap, [cap - y, 3, S.BOOM, .3125, ...T.slice(4, 7), 12], ground); { const c = mid(r); dome(bag, c, top, 7.2, 2.6, [4, 1, S.GLASS, .3], { drum: 1.4, n: 24 }); }
  flat(bag, [...wide].reverse(), cap, T); band(bag, wide, cap, wide, top, T); flat(bag, wide, top, [1, 1, S.ROOF, b.k]); for (const [z, d, h] of [[1.7, .18, .25], [3.9, 1, .5], [5.7, .35, .3]]) { const o = offset(wide, d); flat(bag, [...o].reverse(), cap + z, T); band(bag, o, cap + z, o, cap + z + h, T); flat(bag, o, cap + z + h, T); }
  wide.forEach((_, i) => { const q = edge(wide, i), n = Math.round(q.L / 1.1); for (let k = 0; k < n; k++) box(bag, on(q, (k + .5) * q.L / n), q.u, .5, .7, cap + 3.45, cap + 3.9, T); });
  const col = (c, u, R) => { box(bag, [c[0] + u[1] * -.95, c[1] + u[0] * .95], u, 1.9, 1.9, y + .3, y + .8, T); post(bag, c, y + .8, y + 1.2, R * 1.2, R * 1.1, T, 18); post(bag, c, y + 1.2, cap - 1.5, R, R * .86, T, 18); post(bag, c, cap - 1.5, cap - .4, R * .84, R * 1.25, T, 14); box(bag, [c[0] + u[1] * -.9, c[1] + u[0] * .9], u, 1.8, 1.8, cap - .4, cap, T); };
  for (let i = 0; i < 12; i++) col(on(e, 1.4 + i * (e.L - 2.8) / 11, -.75), e.u, .78); for (const k of [0, 2]) { const q = edge(r, k); for (let i = 0; i < 9; i++) col(on(q, 1.6 + i * (q.L - 3.2) / 8, -.35), q.u, .74); }
  const m = e.L / 2; box(bag, on(e, m, -4.7), e.u, e.L, 5.3, b.g - 1, y + .3, T); for (let k = 0; k < 7; k++) box(bag, on(e, m, .5), e.u, 44, .4 + k * .42, g - 1, Math.max(g + .02, y + .15 - k * .17), T); for (const s of [-1, 1]) box(bag, on(e, m + s * 25.4, .4), e.u, 6.6, 3.4, g - 1, y + .3, T);
}

function fins(bag, b) { // Presidential Administration: white, dense upright fins, tall attic with narrow slots
  const top = b.t + b.h, A = M(S.WHITE); b.r.forEach((_, i) => { const e = edge(b.r, i); if (e.L < 15) return; const n = Math.round(e.L / 2.1); for (let k = 0; k <= n; k++) box(bag, on(e, Math.min(e.L - .2, Math.max(.2, k * e.L / n)), 0), e.u, .42, .8, b.t + 5, top - 5.6, A);
    box(bag, on(e, e.L / 2, 0), e.u, e.L, 1.1, top - 5.6, top + .6, A); const m = Math.round(e.L / 5.2); for (let k = 0; k < m; k++) for (const s of [-1, 1]) for (const z of [top - 4.7, top - 3.2, top - 1.7]) box(bag, on(e, (k + .5) * e.L / m + s * .75, 1.08), e.u, .8, .06, z, z + 1, [1, 1, S.IRON, .5]); });
}

const LIST = { flame, carpet, mugham, tezepir, shehid, drama, muzey, hokumet, mdram, saray, tyuz, kino, sport, office, longhouse };
export const solo = b => !!LIST[b.f?.icon] || ['mirvari', 'karusel', 'mall', 'park', 'sedef', 'venesiya'].includes(b.f?.icon); // drawn here in place of the plain block
export function icon(bag, b, ground) { bag.tint = null; if (LIST[b.f.icon]) LIST[b.f.icon](bag, b, ground); else if (b.f.icon === 'fins') fins(bag, b); }
