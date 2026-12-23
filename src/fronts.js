// Fronts described one by one in data/nizami.json: arcades, balconies, pediments, hoods, round corners, attics.
import * as THREE from 'three';
import { band, box, offset, P, balconies, timber } from './buildings.js';
import { S } from './facade.js';
import { M, at, ring, flat, basis, archShape, arch, dome, windowed } from './landmarks.js';
import { tintOf } from './buildings.js';

const edge = (r, i) => { const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { a, b, L, u, n: [u[1], -u[0]] }; };
const fr = v => v - Math.floor(v);
export const baysOf = (b, L) => { const n = Math.max(1, Math.floor(L / (2.9 + fr(b.k * 17.31) * .7))); return [n, L / n]; }; // the same division the wall shader makes
const on = (e, s, d = 0) => [e.a[0] + e.u[0] * s + e.n[0] * d, e.a[1] + e.u[1] * s + e.n[1] * d];

// ground floor open to the street, shop windows set back behind it
export function arcade(bag, b, i, A, ground, yTop) {
  const D = 3.4, e = edge(b.r, i), sh = (b.h - .7) / b.l, y1 = b.t + sh, inn = offset(b.r, -D), N = b.r.length, has = k => b.f.arc.includes((k + N) % N), [n, cw] = baysOf(b, e.L), T = M(S.TRIM, b.k), nn = [e.n[0], 0, -e.n[1]];
  bag.quad(P(e.a, y1), P(e.b, y1), P(e.b, yTop), P(e.a, yTop), nn, 0, sh, e.L, yTop - b.t, A, e.L, ground(...e.a) - b.t, ground(...e.b) - b.t);
  const p = has(i - 1) ? inn[i] : on(e, 0, -D), q = has(i + 1) ? inn[(i + 1) % N] : on(e, e.L, -D), L = Math.hypot(q[0] - p[0], q[1] - p[1]);
  bag.quad(P(p, b.g - 1), P(q, b.g - 1), P(q, y1), P(p, y1), nn, 0, b.g - 1 - b.t, L, sh, A, L, ground(...p) - b.t, ground(...q) - b.t);
  bag.quad(P(p, y1 - .02), P(q, y1 - .02), P(e.b, y1 - .02), P(e.a, y1 - .02), [0, -1, 0], 0, 0, L, D, T, L); // vault seen from below
  const w = Math.min(cw - .95, b.f.point ? 2.6 : 2.3);
  for (let k = 0; k < n; k++) { const c = on(e, cw * (k + .5), -.75), g = ground(...on(e, cw * (k + .5))), H = y1 - g, h = Math.min(H - .75, b.f.point ? 4.7 : 4.45), s = new THREE.Shape([[-cw / 2, -1], [cw / 2, -1], [cw / 2, H], [-cw / 2, H]].map(v => new THREE.Vector2(...v))), o = new THREE.Path();
    if (b.f.point) { const m = h - w * .72; o.moveTo(-w / 2, -.95); o.lineTo(w / 2, -.95); o.lineTo(w / 2, m); o.quadraticCurveTo(w / 2, m + w * .45, 0, h); o.quadraticCurveTo(-w / 2, m + w * .45, -w / 2, m); } else { o.moveTo(-w / 2, -.95); o.lineTo(w / 2, -.95); o.lineTo(w / 2, h - .5); o.quadraticCurveTo(w / 2, h, 0, h); o.quadraticCurveTo(-w / 2, h, -w / 2, h - .5); } o.closePath(); s.holes.push(o);
    bag.solid(new THREE.ExtrudeGeometry(s, { depth: .75, bevelEnabled: false, curveSegments: 5 }), basis(c, e.u, g), T, g);
    if (!b.f.point) { box(bag, on(e, cw * (k + .5)), e.u, .34, .2, g + h - .1, g + h + .5, T); box(bag, on(e, cw * k + .02), e.u, Math.min(.62, cw - w - .2), .12, g, y1 - .5, T); box(bag, on(e, cw * k + .02), e.u, .78, .2, g + h - .75, g + h - .5, T); }
    else { bag.solid(new THREE.CylinderGeometry(.42, .46, h - w * .72 - .5, 12), at(...((v) => [v[0], g + (h - w * .72 - .5) / 2 + .1, v[1]])(on(e, cw * k, -.1))), T); box(bag, on(e, cw * k, -.55), e.u, 1.1, 1.05, g + h - w * .72 - .45, g + h - w * .72 - .05, T); } }
  box(bag, on(e, e.L / 2), e.u, e.L, .22, y1 - .42, y1 - .12, T);
}

const tri = (w, h, d) => new THREE.ExtrudeGeometry(new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, h]].map(v => new THREE.Vector2(...v))), { depth: d, bevelEnabled: false });
export function fronts(bag, b, ground) {
  const f = b.f, sh = (b.h - .7) / b.l, top = b.t + b.h, T = M(S.TRIM, b.k), wh = Math.min(Math.max(sh - 1.6, 1.5), sh * .64), s3 = fr(b.k * 71.7), ww = (.6 + .1 * s3) * Math.min(1.7, Math.max(1, sh / 4.1));
  for (const q of f.fr) { const e = edge(b.r, q.e), [n, cw] = baysOf(b, e.L), rot = Math.atan2(e.u[1], e.u[0]), w = Math.min(ww, cw * .5 - .2), list = ([fl, a, step, m]) => { const o = []; for (let k = a, c = 0; k < n && !(m && c >= m); k += step, c++) o.push([cw * (k + .5), b.t + sh * fl]); return o; };
    for (const [fl, a, step, span, wood] of q.bal || []) for (const [s, y] of list([fl, a, step])) { const c = on(e, s); if (y - ground(...c) < 2.7) continue; const wd = Math.min(e.L - .3, Math.max(1.5, cw * span)); if (s - wd / 2 < -.2 || s + wd / 2 > e.L + .2) continue; (wood ? timber : balconies).push([c[0], c[1], rot, y + .1, wd / 2.5]); }
    for (const p of q.ped || []) for (const [s, y] of list(p)) { const z = y + .85 + wh + .2, c = on(e, s); box(bag, c, e.u, w * 2 + .7, .22, z, z + .13, T); bag.solid(tri(w * 2 + .8, .55, .2), basis(c, e.u, z + .13), T, z); for (const k of [-1, 1]) box(bag, on(e, s + k * (w + .22)), e.u, .16, .13, y + .85, z, T); }
    for (const p of q.hood || []) for (const [s, y] of list(p)) { const z = y + .85 + wh + .2; box(bag, on(e, s), e.u, w * 2 + .62, .26, z, z + .12, T); for (const k of [-1, 1]) box(bag, on(e, s + k * (w + .16)), e.u, .13, .16, z - .32, z, T); }
    if (q.portal !== undefined && q.portal < n) { const s = cw * (q.portal + .5), c = on(e, s), g = ground(...c); arch(bag, c, e.u, 1.9, Math.min(3.9, sh - .7), g, { pointed: 0, frame: .42, out: .3, fill: S.WOOD }); }
    if (f.mod) { const m = Math.round(e.L / .8); for (let k = 0; k < m; k++) box(bag, on(e, (k + .5) * e.L / m), e.u, .2, .42, top - .78, top - .42, T); }
    if (f.rail) { for (let k = 0, m = Math.round(e.L / .5); k <= m; k++) box(bag, on(e, k * e.L / m, -.3), e.u, .056, .056, top + .5, top + 1.35, M(S.IRON)); box(bag, on(e, e.L / 2, -.3), e.u, e.L, .06, top + 1.33, top + 1.4, M(S.IRON)); } }
  if (f.bow) { // round corner with its own ring of windows and curved balconies
    const [x, y, r, dm, a0, a1, ...fl] = f.bow, c = [x, y], tint = tintOf(f), n = 14, turn = .3665, H = b.h + (dm ? .9 : .7), o = ring(c, r, n); windowed(bag, o, b.t, b.g - 1, b.t + H, [b.h, b.l, S.BOOM, b.k, ...tint], ground);
    for (const [z, d, h] of [[top - .6, .25, .3], [top - .3, .5, .32], [b.t + H - .1, .22, .3]]) { const q = ring(c, r + d, 28); band(bag, ring(c, r, 28), z - .25, q, z, T); band(bag, q, z, q, z + h, T); flat(bag, q, z + h, T); }
    const K = 14, arc = (R, i) => { const a = (a0 + (a1 - a0) * i / K) * Math.PI / 180 + turn; return [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R]; };
    for (const k of fl) { const z = b.t + sh * k + .1, R = r + .95; for (let i = 0; i < K; i++) { const p = arc(R, i), q = arc(R, i + 1), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], L = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], inw = [m[0] - u[1] * 1.1, m[1] + u[0] * 1.1]; box(bag, inw, u, L + .16, 1.1, z - .24, z, T);
        for (const [h0, h1] of [[.06, .1], [.95, 1]]) box(bag, [m[0] - u[1] * .08, m[1] + u[0] * .08], u, L, .04, z + h0, z + h1, M(S.IRON)); for (let j = 0; j < 7; j++) { const t = j / 7; box(bag, [p[0] + (q[0] - p[0]) * t - u[1] * .08, p[1] + (q[1] - p[1]) * t + u[0] * .08], u, .056, .056, z, z + .97, M(S.IRON)); } }
      for (let i = 1; i < K; i += 3) { const p = arc(r, i), q = arc(r + .8, i), u = [-(q[1] - p[1]) / .8, (q[0] - p[0]) / .8]; box(bag, p, u.map(v => -v), .26, .7, z - .75, z - .24, T); } }
    if (dm) { const z = b.t + H + .2; band(bag, ring(c, r * .8, 24), z - .2, ring(c, r * .78, 24), z + 1.5, T); dome(bag, c, z + 1.5, r * .84, r * .92, M(S.SEAM, .5), { ribs: .035, n: 32, point: .22 }); const t = z + 1.5 + r * .92; band(bag, ring(c, .62, 10), t - .35, ring(c, .5, 10), t + .85, T); dome(bag, c, t + .85, .62, .7, M(S.SEAM, .5), { n: 12 }); bag.solid(new THREE.CylinderGeometry(.02, .09, 2.6, 6), at(c[0], t + 2.7, c[1]), M(S.IRON)); } }
  if (f.clock) { // corner tower: clock stage and red tiled octagonal dome
    const [x, y, w] = f.clock, c = [x, y], oct = k => ring(c, k, 8), R = w / 2, z = top + 4.6; band(bag, oct(R), top - .1, oct(R), z, T); for (const [h, d] of [[top + .3, .2], [z - .35, .45]]) { band(bag, oct(R), h - .2, oct(R + d), h, T); band(bag, oct(R + d), h, oct(R + d), h + .35, T); flat(bag, oct(R + d), h + .35, T); }
    const red = [1, 1, S.DOME, .4, 128, 62, 48, 128]; let pr = R * 1.02, py = z; for (const [k, h] of [[1.1, .7], [1.06, 1.5], [.92, 2.4], [.68, 3.2], [.4, 3.75], [.24, 4.1], [.2, 4.9], [.02, 6]]) { band(bag, oct(pr), py, oct(R * k), z + h, red); pr = R * k; py = z + h; } bag.solid(new THREE.CylinderGeometry(.02, .07, 1.8, 6), at(c[0], z + 6.8, c[1]), M(S.IRON));
    oct(R).forEach((p, i) => { const e = edge(oct(R), i), m = on(e, e.L / 2); bag.solid(new THREE.CylinderGeometry(.72, .72, .1, 20).rotateX(Math.PI / 2), basis([m[0] + e.n[0] * .06, m[1] + e.n[1] * .06], e.u, top + 2.45), M(S.WHITE), top); for (const [q, h] of [[.08, .55], [.4, .07]]) box(bag, on(e, e.L / 2 + (q > .1 ? .16 : 0), .1), e.u, q, .06, top + 2.42, top + 2.42 + h, M(S.IRON)); }); }
}
