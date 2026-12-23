// Hand-built landmarks. Footprints come from OpenStreetMap; heights and details are read off reference photos (see sources.md).
import * as THREE from 'three';
import { band, box, offset, P, area, GATES, merlon, tintOf } from './buildings.js';
import { S } from './facade.js';
import { fronts } from './fronts.js';
import { ismailFront, PANE } from './civic.js';
import { icon } from './icons.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const at = (x, h, y, r = 0) => new THREE.Matrix4().makeRotationY(r).setPosition(x, h, -y);
export const ring = (c, r, n = 24, sx = 1) => Array.from({ length: n }, (_, i) => [c[0] + Math.cos(i / n * 2 * Math.PI) * r * sx, c[1] + Math.sin(i / n * 2 * Math.PI) * r]);
export const flat = (bag, r, y, A) => bag.flat(r, THREE.ShapeUtils.triangulateShape(r.map(p => new THREE.Vector2(...p)), []), y, A);
const square = (c, u, w) => { const n = [u[1], -u[0]]; return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([s, t]) => [c[0] + (u[0] * s + n[0] * t) * w / 2, c[1] + (u[1] * s + n[1] * t) * w / 2]); };
export const M = (s, k = .3, h = 1) => [h, 1, s, k];

// panel in the wall plane: u runs along the wall, the outward normal is to its right
export const basis = (c, u, y) => new THREE.Matrix4().makeBasis(V3(u[0], 0, -u[1]), V3(0, 1, 0), V3(u[1], 0, u[0])).setPosition(c[0], y, -c[1]);
export function archShape(w, h, pointed = 1) { const s = new THREE.Shape(), k = h - w * (pointed ? .78 : .5); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, k); if (pointed) { s.quadraticCurveTo(-w / 2, k + w * .5, 0, h); s.quadraticCurveTo(w / 2, k + w * .5, w / 2, k); } else s.absarc(0, k, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); s.closePath(); return s; }
export function arch(bag, c, u, w, h, y, { frame = .22, trim = S.TRIM, fill = S.IRON, pointed = 1, out = .16 } = {}) {
  const outer = archShape(w + 2 * frame, h + frame, pointed); outer.holes.push(archShape(w, h, pointed)); const o = { depth: out, bevelEnabled: false, curveSegments: 7 };
  bag.solid(new THREE.ExtrudeGeometry(outer, o), basis(c, u, y), Array.isArray(trim) ? trim : M(trim), y); bag.solid(new THREE.ExtrudeGeometry(archShape(w, h, pointed), { ...o, depth: .03 }), basis(c, u, y), Array.isArray(fill) ? fill : M(fill), y);
}
export function dome(bag, c, y, r, h, A, { drum = 0, ribs = 0, n = 28, point = 0 } = {}) {
  if (drum) { band(bag, ring(c, r, n), y, ring(c, r, n), y + drum, A); band(bag, ring(c, r * 1.05, n), y + drum - .18, ring(c, r * 1.05, n), y + drum, A); y += drum; }
  let pr = r, py = y; const K = 12;
  for (let i = 1; i <= K; i++) { const f = i / K * Math.PI / 2, k = r * (Math.cos(f) * (1 - point) + (1 - i / K) * point) + .01, z = y + h * (Math.sin(f) * (1 - point * .4) + i / K * point * .4), rr = (q) => ring(c, q, n).map((p, j) => ribs && j % 2 ? [c[0] + (p[0] - c[0]) * (1 - ribs), c[1] + (p[1] - c[1]) * (1 - ribs)] : p); band(bag, rr(pr), py, rr(k), z, A); pr = k; py = z; }
  bag.solid(new THREE.SphereGeometry(.16, 8, 6), at(c[0], py + .12, c[1]), M(S.TRIM));
}
function minaret(bag, c, g, h, r) { // shaft, stalactite collar, railing, lantern
  const A = M(S.DOME, .35), n = 20; band(bag, square(c, [1, 0], r * 2.5), g - 1, square(c, [1, 0], r * 2.4), g + 3, A); flat(bag, square(c, [1, 0], r * 2.4), g + 3, A);
  const y = g + h * .72; band(bag, ring(c, r, n), g + 2.8, ring(c, r * .9, n), y, A);
  for (let i = 0; i < 4; i++) { const a = r * (.92 + i * .13), b = r * (.92 + (i + 1) * .13); band(bag, ring(c, a, n), y + i * .3, ring(c, b, n), y + i * .3 + .12, A); band(bag, ring(c, b, n), y + i * .3 + .12, ring(c, b, n), y + i * .3 + .3, A); }
  const R = r * 1.44, d = y + 1.2; flat(bag, ring(c, R, n), d, A); for (const p of ring(c, R - .08, n)) box(bag, p, [1, 0], .05, .05, d, d + 1, M(S.IRON)); for (const z of [.5, .98]) band(bag, ring(c, R - .06, n), d + z, ring(c, R - .06, n), d + z + .05, M(S.IRON));
  band(bag, ring(c, r * .74, n), d, ring(c, r * .7, n), g + h - 1, A); dome(bag, c, g + h - 1, r * .74, 1.3, A, { n, ribs: .08 });
}
function hip(bag, q, y, rise, k = .5, A = M(S.SEAM, k)) { // q: four corners, long side first
  const e = offset(q, .4), L = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), l = L(q[0], q[1]), w = L(q[1], q[2]), t = Math.min(.48, w / l / 2), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m0 = mid(q[0], q[3]), m1 = mid(q[1], q[2]), r0 = [m0[0] + (m1[0] - m0[0]) * t, m0[1] + (m1[1] - m0[1]) * t], r1 = [m0[0] + (m1[0] - m0[0]) * (1 - t), m0[1] + (m1[1] - m0[1]) * (1 - t)];
  band(bag, e, y, [r0, r1, r1, r0], y + rise, A); band(bag, e, y - .25, e, y, M(S.WHITE));
}

// Maiden Tower and the fortress wall leaning on it. Plan and section: 'Jungfrauenbastei.png' (Wikimedia Commons, CC BY 3.0), checked
// against the mapped outline (south corner of the buttress within 15 cm). Plan points are metres east and north of the drum's centre.
export const TOWER = { c: [170.9, -5.65], r: 8.25, h: 29.5 };
const TP = (px, py) => [TOWER.c[0] + (px - 316.5) / 24.18, TOWER.c[1] + (397.5 - py) / 24.18]; // pixels of the plan
export const SPUR = [[330, 300], [330, 450], [497, 482], [655, 543], [763, 631], [833, 554], [410, 221]].map(p => TP(...p));
const arcAt = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });
export const BASTIONS = [[...arcAt(TP(745, 313), 2.6, -22, 128, 14), TP(647, 339), TP(745, 415)], [...arcAt(TP(1010, 549), 3.55, 20, 124, 12), TP(947, 525), TP(857, 572), TP(1052, 642)]];
export const FORT = [TP(308, 82), TP(296, 98), TP(341, 131), TP(410, 221), TP(833, 554), TP(857, 572), TP(947, 525), TP(937, 525), TP(835, 483), TP(745, 415), TP(647, 339)].reverse();
function maiden(bag, ground) {
  const { c: C, r: R0, h: H } = TOWER, base = ground(160, -5), top = base + H, A = [H, 1, S.MAIDEN, .4], TR = M(S.TRIM), brg = (deg, r) => { const a = (90 - deg) * Math.PI / 180; return [[C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r], [-Math.sin(a), Math.cos(a)]]; };
  const taper = z => -.4 * z / H, up = r => area(r) < 0 ? [...r].reverse() : r;
  const ribs = (out, z0, z1) => { let y = base + z0; while (y < base + z1 - .3) { const d = taper(y - base), a = offset(out, d + .15), b = offset(out, d - .02); band(bag, b, y, a, y + .015, A); band(bag, a, y + .015, a, y + .25, A, y - base); band(bag, a, y + .25, b, y + .3, A); band(bag, b, y + .3, b, y + .56, A, y - base); y += .56; } return y; };
  // drum: smooth courses to 12.8 m, ribbed above, a plain collar and the wider rim
  const drum = ring(C, R0, 60); band(bag, offset(drum, .5), base - 3, offset(drum, .1), base + .5, A); band(bag, offset(drum, .1), base + .5, offset(drum, taper(12.8) + .02), base + 12.8, A);
  const y1 = ribs(drum, 12.8, H - 2.6), t = taper(H), rim = offset(drum, t + .34), nk = offset(drum, t + .1), inn = offset(drum, t - .55);
  band(bag, offset(drum, t + .2), y1, offset(drum, t + .2), top - 2, A); band(bag, offset(drum, t + .2), top - 2, offset(drum, t + .34), top - 1.9, A); band(bag, offset(drum, t + .34), top - 1.9, offset(drum, t + .34), top - 1.65, A); band(bag, offset(drum, t + .34), top - 1.65, nk, top - 1.6, A); band(bag, nk, top - 1.6, nk, top - .85, A); band(bag, nk, top - .85, rim, top - .75, A); band(bag, rim, top - .75, rim, top, A);
  band(bag, rim, top, inn, top + .01, TR); band(bag, [...inn].reverse(), top - .9, [...inn].reverse(), top, A); flat(bag, inn, top - .9, TR);
  { const r = ring(C, R0 - 1.5, 40), g = top - .9, I = M(S.IRON); band(bag, r, g + 1.08, r, g + 1.13, I); band(bag, r, g + .12, r, g + .16, I); for (const p of r) box(bag, p, [1, 0], .05, .05, g, g + 1.1, I); box(bag, brg(62, 4.6)[0], brg(62, 1)[1], 2.6, 1.3, g, g + 1.5, TR); } // railing and the head of the stairs
  // buttress: square smooth foot, ribbed and rounded above, its top 1.5 m below the drum's
  const zs = 16.9, w = offset(SPUR, .02); band(bag, offset(SPUR, .35), base - 5, offset(SPUR, .15), base + 1, A); band(bag, offset(SPUR, .15), base + 1, w, base + zs, A); const d = [.78, -.625], m = [(SPUR[4][0] + SPUR[5][0]) / 2 - d[0] * 2.55, (SPUR[4][1] + SPUR[5][1]) / 2 - d[1] * 2.55], a0 = Math.atan2(d[1], d[0]) * 180 / Math.PI;
  const head = [...SPUR.slice(0, 4), ...arcAt(m, 2.12, a0 - 90, a0 + 90, 14), SPUR[6]]; flat(bag, w, base + zs, TR); const y2 = ribs(head, zs, H - 2.1), cap = offset(head, taper(H) + .25), ci = offset(cap, -.45), ct = top - 1.5; band(bag, cap, y2, cap, ct, A); band(bag, cap, ct, ci, ct + .01, TR); band(bag, [...ci].reverse(), ct - .35, [...ci].reverse(), ct, A); flat(bag, ci, ct - .35, TR);
  // stair slits south of the buttress (bearing from the centre, height), one wider arched window, the inscription near the entrance side
  for (const [b, z, q, h] of [[158, 26.2, .32, 1.2], [150, 23.3, .32, 1.2], [141, 20.6, .32, 1.1], [133, 17.7, .32, 1.1], [124, 14.8, .85, 1.7], [173, 16.4, .3, 1.1], [173, 14, .3, 1.1], [173, 11.6, .3, 1.1], [173, 8.6, .3, 1.2]]) { const [p, u] = brg(b, R0 + taper(z) + .02); arch(bag, p, u, q, h, base + z, { frame: .06, trim: S.MAIDEN, out: .2, pointed: 0 }); }
  { const [p, u] = brg(250, R0 + taper(15) + .1); box(bag, [p[0], p[1]], [-u[0], -u[1]], .95, -.16, base + 15, base + 16, TR); }
  // entrance: arched recess 2 m above the ground on the west side, steel landing and steps
  { const [p, u] = brg(270, R0 + .06), n = [-1, 0], y = base + 2, I = M(S.IRON), q = (s, o) => [p[0] + u[0] * s + n[0] * o, p[1] + u[1] * s + n[1] * o]; arch(bag, p, u, 1.3, 2.9, y, { fill: S.WOOD, trim: S.MAIDEN, frame: .3, out: .16, pointed: 0 });
    box(bag, q(0, 1.4), [0, 1], 1.5, 1.4, y - .12, y, I); const N = 11; for (let i = 0; i < N; i++) box(bag, q(0, 1.4 + (i + 1) * .3), [0, 1], 1.4, .3, y - (i + 1) * .18 - .05, y - (i + 1) * .18, I);
    for (const s of [-.72, .72]) { const P0 = V3(...P(q(s, .1), y + 1)), P1 = V3(...P(q(s, 1.4), y + 1)), P2 = V3(...P(q(s, 1.4 + N * .3), y + 1 - N * .18)); for (const [a, b] of [[P0, P1], [P1, P2], [P1.clone().setY(y - .15), P2.clone().setY(y - N * .18 - .1)]]) { const v = b.clone().sub(a); bag.solid(new THREE.CylinderGeometry(.035, .035, v.length(), 5), new THREE.Matrix4().compose(a.clone().addScaledVector(v, .5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), v.normalize()), V3(1, 1, 1)), I); }
      for (let i = 0; i <= N; i++) { const o = 1.4 + i * .3; box(bag, q(s, o), [0, 1], .025, .025, y - i * .18, y + 1 - i * .18, I); } } }
  // fortress wall with two half-round bastions on the north-east flank; it steps down north of the drum and ends in a low bastion
  const wt = base + 9.3; for (const r of [FORT.slice(0, 7).concat([TP(410, 221), TP(365, 126)]), ...BASTIONS]) { const q = up(r), e = offset(q, .3); band(bag, e, base - 6, q, wt, A); const i = offset(q, -.35); band(bag, q, wt, i, wt + .01, TR); band(bag, [...i].reverse(), wt - .3, [...i].reverse(), wt, A); flat(bag, i, wt - .3, TR); }
  for (const [r, h] of [[[TP(365, 126), TP(410, 221), TP(341, 131), TP(352, 117)], 7.4], [[TP(352, 117), TP(341, 131), TP(296, 98), TP(307, 82)], 5], [[TP(307, 82), TP(296, 98), TP(140, -20), TP(151, -36)], 4.6], [ring(TP(140, -34), 1.9, 18), 4.8]]) { const q = up(r); band(bag, q, base - 3, q, base + h, A); flat(bag, q, base + h, TR); }
}

export const METRO = { ring: [[-324.1, -3.6], [-295.2, -61.1], [-283.5, -15.5], [-304.6, -9]], apex: [-300, -30], h: 17 };
function metro(bag, ground) {
  const r = METRO.ring, g = Math.max(...r.map(p => ground(...p)), ground(-309.7, -32.3)) + .05, y0 = g + .75, top = y0 + METRO.h, ap = METRO.apex, k = 1.25, A = [METRO.h * k, 1, S.PYRAMID, .5];
  const pl = offset(r, .55); band(bag, pl, g - 4, pl, y0, M(S.DOME)); band(bag, pl, y0, r, y0 + .01, M(S.TRIM));
  r.forEach((a, i) => { const b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], s = (ap[0] - a[0]) * u[0] + (ap[1] - a[1]) * u[1], n = V3(b[0] - a[0], 0, a[1] - b[1]).cross(V3(ap[0] - a[0], METRO.h, a[1] - ap[1])).normalize(), q = bag.p.length / 3;
    bag.p.push(...P(a, y0), ...P(b, y0), ...P(ap, top)); for (const uv of [[-s, 0], [L - s, 0], [0, METRO.h * k]]) { bag.n.push(...n.toArray()); bag.u.push(...uv); bag.at(A, 1); bag.l.push(L, 0, 0); } bag.i.push(q, q + 1, q + 2);
    const v = V3(ap[0] - a[0], METRO.h, a[1] - ap[1]), l = v.length(), m = new THREE.Matrix4().compose(V3(a[0], y0, -a[1]).addScaledVector(v, .5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), v.clone().normalize()), V3(1, 1, 1)); bag.solid(new THREE.CylinderGeometry(.13, .13, l, 6), m, M(S.WHITE)); });
  // entrance portal in the middle of the long west face
  const a = r[0], b = r[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [u[1], -u[0]], f = .53, c = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], q = (s, d) => [c[0] + u[0] * s + n[0] * d, c[1] + u[1] * s + n[1] * d], G = Math.max(ground(...q(0, 1)), g - .6);
  box(bag, q(0, -6), u, 10.4, 7.2, G, G + 6.6, M(S.IRON)); box(bag, q(0, -6.2), u, 11.6, 10, G + 6.6, G + 7.1, M(S.WHITE)); for (const s of [-5.6, 5.6]) { box(bag, q(s, -5.5), u, .75, 8.2, G - .5, G + 6.7, M(S.DOME)); for (const d of [1.6, 3]) box(bag, q(s, d), u, .22, .22, G, G + 10.4, M(S.WHITE)); }
  for (const s of [-5.6, 5.6]) for (const [d0, z0] of [[-5, 7.1]]) { const p0 = q(s, 2.8), p1 = q(s, d0), x = V3(p1[0] - p0[0], z0 - 10.2, p0[1] - p1[1]), l = x.length(); bag.solid(new THREE.CylinderGeometry(.05, .05, l, 5), new THREE.Matrix4().compose(V3(p0[0], G + 10.2, -p0[1]).addScaledVector(x, .5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), x.clone().normalize()), V3(1, 1, 1)), M(S.WHITE)); }
  for (let i = -4; i <= 4; i++) { box(bag, q(i * 1.15, 1.2), u, .1, .12, G, G + 5.1, M(S.WHITE)); if (i < 4) box(bag, q(i * 1.15 + .575, 1.24), u, 1.05, .05, G + 2.5, G + 2.62, M(S.WHITE)); } box(bag, q(0, 1.2), u, 9.6, .16, G + 5, G + 5.2, M(S.WHITE));
  return { c: q(0, 1.45), u, y: G + 5.85 };
}

function philharmonic(bag, ground, bld) {
  const Y = M(S.YELLOW, .5), W = M(S.WHITE, .4), gold = M(S.GOLD), y0 = bld.t + bld.h, u = [.45, -.893];
  dome(bag, [-319.5, -228], y0, 12.2, 6.2, M(S.GOLD, .4), { drum: 1.6, n: 48 }); band(bag, ring([-319.5, -228], 12.6, 32), y0 + 1.2, ring([-319.5, -228], 12.6, 32), y0 + 1.7, W);
  band(bag, ring([-319.5, -228], 2.3, 8), y0 + 7.2, ring([-319.5, -228], 2.1, 8), y0 + 9, gold); dome(bag, [-319.5, -228], y0 + 9, 2.3, 1.3, gold, { n: 8 });
  for (const c of [[-306.7, -212.4], [-326, -249.6]]) { const g = ground(...c), t = g + 24, w = 4.7; let r = square(c, u, w); if (area(r) < 0) r.reverse(); band(bag, r, g + 12, r, t, Y);
    const led = (z, d, h) => { const o = offset(r, d); band(bag, offset(r, 0), z, o, z + h * .5, W); band(bag, o, z + h * .5, o, z + h, W); flat(bag, o, z + h, W); };
    led(t, .45, .6); const y = t + .6; for (const p of offset(r, -.45)) box(bag, p, u, .9, .9, y, y + 4.6, W); led(y + 4.6, .4, .7);
    r.forEach((a, i) => { const b = r[(i + 1) % 4], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v = [(b[0] - a[0]) / w, (b[1] - a[1]) / w]; for (let k = -3; k <= 3; k++) box(bag, [m[0] + v[0] * k * .42, m[1] + v[1] * k * .42], v, .14, .14, y, y + .95, W); box(bag, m, v, 3.4, .22, y + .95, y + 1.08, W); arch(bag, [m[0] - v[1] * -.02, m[1]], v, 2.4, 3.6, y + .6, { trim: S.WHITE, fill: S.IRON, pointed: 0, out: .1, frame: .3 }); });
    const z = y + 5.3; for (const p of ring(c, 1.35, 8)) bag.solid(new THREE.CylinderGeometry(.17, .2, 3.6, 8), at(p[0], z + 1.8, p[1]), W); for (const e of [[1.75, 0, .3], [1.75, 3.5, .5]]) { const o = ring(c, e[0], 16); band(bag, o, z + e[1], o, z + e[1] + e[2], W); flat(bag, o, z + e[1] + e[2], W); }
    dome(bag, c, z + 4, 1.45, .9, W, { n: 16 }); bag.solid(new THREE.SphereGeometry(.62, 10, 8).scale(1, 1.7, 1), at(c[0], z + 5.9, c[1]), gold); bag.solid(new THREE.ConeGeometry(.3, 1.4, 8), at(c[0], z + 7.3, c[1]), gold); }
  dome(bag, [-333.3, -193.3], ground(-333, -193) + 9.4, 5.6, 2.2, M(S.GOLD, .4), { n: 16 });
}

function ismailiyya(bag, bld) {
  ismailFront(bag, bld, 12); const r = bld.r, y = bld.t + bld.h, T = M(S.TRIM, .55), big = r.map((a, i) => { const b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, L, u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }; });
  for (const { a, b, L, u } of big) { if (Math.abs(L - 42.3) < .3) continue; /* the street front is drawn apart */ const n = Math.max(1, Math.round(L / 1.9)); for (let i = 0; i < n; i++) { const s = (i + .5) * L / n, c = [a[0] + u[0] * s - u[1] * .5, a[1] + u[1] * s + u[0] * .5]; box(bag, c, u, .85, .3, y + .8, y + (i % 2 ? 2.5 : 1.9), T); if (i % 2) bag.solid(new THREE.ConeGeometry(.3, .9, 4), at(c[0], y + 2.9, c[1]), T); }
    if (L < 17) continue; const m = Math.floor((L - 4) / 4.4); for (let i = 0; i < m; i++) { const s = L / 2 + (i - (m - 1) / 2) * 4.4, c = [a[0] + u[0] * s, a[1] + u[1] * s]; arch(bag, c, u, 2.5, 8, bld.t + 9, { frame: .4, out: .4, fill: PANE }); box(bag, c, u, .16, .16, bld.t + 9, bld.t + 14.8, T); bag.solid(new THREE.TorusGeometry(.62, .1, 6, 16), basis([c[0] + u[1] * .12, c[1] - u[0] * .12], u, bld.t + 15.4), T); const e = [c[0] + u[0] * 2.2, c[1] + u[1] * 2.2]; if (i < m - 1) box(bag, e, u, .5, .5, bld.t + .2, bld.t + 16.6, T); arch(bag, c, u, 2.1, i === m >> 1 ? 6 : 4.4, bld.t + (i === m >> 1 ? .1 : 1.6), { frame: .35, out: .3, fill: i === m >> 1 ? S.WOOD : PANE }); }
    for (const z of [7.6, 17.4]) { const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; box(bag, c, u, L, .35, bld.t + z, bld.t + z + .45, T); }
    for (const s of [2.4, L - 2.4]) { const c = [a[0] + u[0] * s, a[1] + u[1] * s], g = new THREE.Shape([[-2.4, 0], [-2.4, 2.6], [-1, 3.4], [0, 7.4], [1, 3.4], [2.4, 2.6], [2.4, 0]].map(q => new THREE.Vector2(...q))); bag.solid(new THREE.ExtrudeGeometry(g, { depth: .8, bevelEnabled: false }), basis([c[0] - u[1] * .3, c[1] + u[0] * .3], u, y), T); arch(bag, [c[0] + u[1] * .5, c[1] - u[0] * .5], u, 1.2, 2.6, y + .5, { frame: .15 });
      for (const e of [-2.4, 2.4]) { const p = [c[0] + u[0] * e + u[1] * .2, c[1] + u[1] * e - u[0] * .2]; bag.solid(new THREE.CylinderGeometry(.42, .42, bld.h + 3.4, 10), at(p[0], bld.t + (bld.h + 3.4) / 2, p[1]), T); bag.solid(new THREE.ConeGeometry(.5, 4.2, 8), at(p[0], y + 5.5, p[1]), M(S.SEAM, .5)); } } }
}
function cityHall(bag, bld) { // three wings under hipped metal roofs, clock tower over the street front
  let y = bld.t + bld.h + .4; const W = M(S.TRIM, .6), ccw = q => area(q) < 0 ? [q[1], q[0], q[3], q[2]] : q;
  hip(bag, ccw([[-323, 40], [-271, 26], [-265, 47], [-316.5, 61]]), y, 4.6, .6); hip(bag, ccw([[-308, 95], [-251, 80.5], [-245, 100], [-302, 116]]), y, 4.6, .6);
  const u = [-.26, -.966], c = [-309, 78.5]; { let q = square(c, u, 12.4); if (area(q) < 0) q.reverse(); band(bag, q, bld.g - 1, q, y + 6.4, W); for (const [z, d, h] of [[y - 1, .4, .6], [y + 5.6, .7, .8]]) { const o = offset(q, d); flat(bag, [...o].reverse(), z, W); band(bag, o, z, o, z + h, W); flat(bag, o, z + h, W); } flat(bag, q, y + 6.4, W); q.forEach((a, k) => { const b = q[(k + 1) % 4], v = [(b[0] - a[0]) / 12.4, (b[1] - a[1]) / 12.4]; for (const p of [.9, 11.5]) box(bag, [a[0] + v[0] * p, a[1] + v[1] * p], v, 1.3, .45, bld.t + 6, y + 5.6, W); }); }
  y += 6.4; let r = square(c, u, 8); if (area(r) < 0) r.reverse(); band(bag, r, y, r, y + 6, W); const o = offset(r, .5); band(bag, o, y + 5.6, o, y + 6.2, W); flat(bag, o, y + 6.2, W);
  r.forEach((a, i) => { const b = r[(i + 1) % 4], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v = [(b[0] - a[0]) / 8, (b[1] - a[1]) / 8]; bag.solid(new THREE.CylinderGeometry(1.25, 1.25, .16, 24).rotateX(Math.PI / 2), basis(m, v, y + 3.4), M(S.WHITE)); for (const [w, h] of [[.12, .95], [.6, .1]]) box(bag, [m[0] + v[1] * .06 + v[0] * (w > .2 ? .3 : 0), m[1] - v[0] * .06 + v[1] * (w > .2 ? .3 : 0)], v, w, .08, y + 3.4, y + 3.4 + h, M(S.IRON)); });
  for (const p of r) { box(bag, [p[0] - u[1] * .5, p[1] + u[0] * .5], u, 1, 1, y + 6.2, y + 7.3, W); bag.solid(new THREE.SphereGeometry(.42, 10, 8), at(p[0], y + 7.65, p[1]), W); }
  // open octagonal belfry, small ribbed dome, finial lantern
  const oct = k => ring(c, k, 8), y1 = y + 6.2, y2 = y1 + 5.6; band(bag, oct(3.3), y1, oct(3.3), y1 + .9, W); band(bag, oct(2.75), y1 + .9, oct(2.75), y2, W);
  oct(2.75).forEach((p, i) => { const q = oct(2.75)[(i + 1) % 8], L = Math.hypot(q[0] - p[0], q[1] - p[1]); arch(bag, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [(q[0] - p[0]) / L, (q[1] - p[1]) / L], 1.15, 3.5, y1 + 1.1, { pointed: 0, frame: .16 }); bag.solid(new THREE.CylinderGeometry(.2, .24, 4.4, 8), at(p[0], y1 + 3.1, p[1]), W); });
  band(bag, oct(2.75), y2 - .5, oct(3.3), y2 - .15, W); band(bag, oct(3.3), y2 - .15, oct(3.3), y2 + .25, W); flat(bag, oct(3.3), y2 + .25, W);
  dome(bag, c, y2 + .25, 2.6, 2.7, M(S.SEAM, .5), { ribs: .05, n: 24 }); band(bag, ring(c, .75, 8), y2 + 2.7, ring(c, .7, 8), y2 + 4.5, W); dome(bag, c, y2 + 4.5, .85, .9, M(S.SEAM, .5), { n: 12 }); bag.solid(new THREE.CylinderGeometry(.03, .08, 3.4, 6), at(c[0], y2 + 7, c[1]), M(S.IRON));
  // triumphal porch: street arch, balcony and the great arched window above it
  const e = nearestEdge(bld.r, -326, 80), n = [e.u[1], -e.u[0]], m = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2], g = bld.g + .2, f1 = bld.t + 6.4; const face = [-309 + n[0] * 6.2, 78.5 + n[1] * 6.2]; for (const s of [-9.6, 9.6]) arch(bag, [m[0] + e.u[0] * s, m[1] + e.u[1] * s], e.u, 3.6, 7.6, f1 + .9, { pointed: 0, frame: .7, out: .5, fill: PANE }); const push = Math.max(0, (face[0] - m[0]) * n[0] + (face[1] - m[1]) * n[1]); m[0] += n[0] * (push + .02); m[1] += n[1] * (push + .02); arch(bag, m, e.u, 4.2, 5.6, g, { pointed: 0, frame: .7, out: .5, fill: S.WOOD }); arch(bag, m, e.u, 5.2, 13.4, f1 + .5, { pointed: 0, frame: 1, out: .7, fill: [1, 1, S.DOME, .4, 92, 80, 64, 128] });
  box(bag, m, e.u, 6.4, 1.95, f1 - .1, f1 + .25, W); for (let k = -3; k <= 3.01; k += .43) box(bag, [m[0] + e.u[0] * k + n[0] * 1.65, m[1] + e.u[1] * k + n[1] * 1.65], e.u, .17, .17, f1 + .25, f1 + 1.15, W); box(bag, [m[0] + n[0] * 1.65, m[1] + n[1] * 1.65], e.u, 6.4, .28, f1 + 1.15, f1 + 1.35, W); for (const k of [-3.7, 3.7]) bag.solid(new THREE.CylinderGeometry(.42, .5, 8.6, 12), at(m[0] + e.u[0] * k + n[0] * .5, f1 + 4.5, m[1] + e.u[1] * k + n[1] * .5), W);
}
function shirvanshah(bag, city, ground) {
  const D = M(S.DOME, .35), f = n => city.buildings.find(b => b.n && b.n.includes(n)), top = b => b.t + b.h;
  const m = f('Şah məscidi'); if (m) { dome(bag, [-183.4, -10.8], top(m), 2.1, 2.2, D, { drum: .5, point: .25 }); dome(bag, [-184.7, -16], top(m), 3.3, 3.3, D, { drum: .6, point: .25 }); minaret(bag, [-189.2, -9.8], m.t, 22, 1.55); }
  const t = f('ailə türbəsi'); if (t) arch(bag, [-207.05, -1.4], [.197, -.98], 1.7, 3.6, t.t + .2, { frame: .8, out: .25 });
  const d = f('Divanxana'); if (d) { const u = [0, -1], c = [-167.9, 23.6]; box(bag, [-166.6, 23.6], u, 6, 2.2, d.t - .5, d.t + 9.6, D); arch(bag, [-168.8, 23.6], u, 2.6, 6.8, d.t + .2, { frame: .5, out: .2 }); d.r.forEach((a, i) => { const b = d.r[(i + 1) % d.r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 4.5) arch(bag, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [(b[0] - a[0]) / L, (b[1] - a[1]) / L], 2, 4.6, d.t + .6, { frame: .3 }); }); }
  // main portal of the palace towards the pool: 6.3 m wide, 10.3 m high, niche 2.9 m (measured against a visitor in a photograph)
  const w = f('yaşayış binası'); if (w && /irvan/.test(w.n)) { const c = [-156.86, 2.2], u = [0, -1]; portal(bag, [c[0] - .04, c[1]], u, 6.3, 10.3, 2.9, 7.6, 1.6, w.t); arch(bag, [c[0] - .08, c[1] + .65], u, 1, 2.1, w.t + 1.1, { frame: .08, out: .06 });
    for (let i = 0; i < 5; i++) box(bag, [c[0] - .05, c[1]], u, 2.85, 2.6 - i * .3, w.t - .3, w.t + .2 + i * .22, D); }
  // Murad gate, 1585/86: tall portal in the eastern courtyard wall, looking out to the street
  { const c = [-114.7, -16.8], u = [.09, .996], y = ground(c[0] + 1.5, c[1]); portal(bag, [c[0] + .75, c[1]], u, 4.2, 7.2, 2.3, 5.6, .9, y); arch(bag, [c[0] + .78, c[1]], u, 1.7, 2.7, y + .1, { frame: .1, fill: S.WOOD, out: .05 }); }
  // Dervish's tomb: eight-sided stone pyramid on the tower
  const v = f('Bakuvi'); if (v) { const c = v.r.reduce((q, p) => [q[0] + p[0] / v.r.length, q[1] + p[1] / v.r.length], [0, 0]), y = top(v), o = offset(v.r, .28); band(bag, v.r, y - .35, o, y - .1, D); band(bag, o, y - .1, o, y + .2, D); band(bag, o, y + .2, v.r.map(p => [c[0] + (p[0] - c[0]) * .01, c[1] + (p[1] - c[1]) * .01]), y + 4.4, D); }
  const j = f('Cümə Məscidi'); if (j) { minaret(bag, [47.3, -83], j.t, 19, 1.6); arch(bag, [27.9, -86.9], [-.245, -.97], 2.2, 4.6, j.t + .2, { frame: .9, out: .4 }); }
}
// tall stone portal with a pointed niche: c on its back plane, d how far it stands out to the right of u
function portal(bag, c, u, w, h, nw, nh, d, y) {
  const q = new THREE.Shape([[-w / 2, -1.5], [w / 2, -1.5], [w / 2, h], [-w / 2, h]].map(p => new THREE.Vector2(...p))); q.holes.push(new THREE.Path(archShape(nw, nh).getPoints(9).map(p => new THREE.Vector2(p.x, p.y < .01 ? -1.4 : p.y)))); const D = M(S.DOME, .35);
  bag.solid(new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: false }), basis(c, u, y), D, y); box(bag, [c[0] - u[1] * .3, c[1] + u[0] * .3], u, w, .35, y - 1.5, y + h, D);
  const e = .14, n = [u[1], -u[0]], f = [c[0] + n[0] * d, c[1] + n[1] * d]; // raised rectangular border round the arch
  for (const s of [-1, 1]) box(bag, [f[0] + u[0] * s * (nw / 2 + .45), f[1] + u[1] * s * (nw / 2 + .45)], u, e, .07, y, y + nh + .75, M(S.TRIM)); box(bag, f, u, nw + .9 + e, .07, y + nh + .62, y + nh + .75, M(S.TRIM)); box(bag, [c[0] - n[0] * .05, c[1] - n[1] * .05], u, w + .12, d + .12, y + h - .02, y + h + .2, M(S.TRIM));
}
function gates(bag, ground) { // Qoşa Qala: two pointed gateways between the towers
  for (const x of GATES) { const g = ground(x, 286), q = new THREE.Shape([[-2.6, -1.2], [2.6, -1.2], [2.6, 6.5], [-2.6, 6.5]].map(p => new THREE.Vector2(...p))); q.holes.push(archShape(3.9, 5.7)); q.holes[0] = new THREE.Path(archShape(3.9, 5.7).getPoints(9).map(p => new THREE.Vector2(p.x, p.y < .01 ? -1.1 : p.y)));
    bag.solid(new THREE.ExtrudeGeometry(q, { depth: 3.5, bevelEnabled: false }), basis([x, 284.2], [-1, 0], g), M(S.DOME, .3), g); }
  const A = [9, 0, S.STONE, .31], N = [-1, 0], g = ground(92.3, 287), top = g + 8.2, face = 287.4; // street side looks north
  for (const x of GATES) { box(bag, [x, face], N, 5, .62, top - 1.75, top + .1, A); for (let i = 0; i < 8; i++) { const c = x - 2.32 + i * 4.64 / 7; box(bag, [c, face], N, .3, .56, top - 2.35, top - 1.75, A); box(bag, [c, face], N, .3, .3, top - 2.9, top - 2.35, A); } // boxed balcony over each gateway on two-step corbels
    for (let i = 0; i < 4; i++) merlon(bag, [x - 1.87 + i * 1.25, face + .12], N, .95, .5, top + .05, 1.25, A); }
  for (let x = 81.3; x < 104; x += 1.42) if (!GATES.some(c => Math.abs(x - c) < 2.9)) merlon(bag, [x, face - .55], N, .95, .55, top - .1, 1.1, A);
  for (const x of [82.6, 90.6, 91.5, 94, 94.9, 101.6]) box(bag, [x, face], N, .42, .03, top - 1.05, top - .55, [0, 0, S.IRON, .2]);
}

// features read off photographs and listed per building in data/facts.json
const nearestEdge = (r, x, y) => { let m = 1e9, o; r.forEach((a, i) => { const b = r[(i + 1) % r.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (L * L || 1))), c = [a[0] + dx * t, a[1] + dy * t], d = Math.hypot(x - c[0], y - c[1]); if (d < m) { m = d; o = { c, u: [dx / L, dy / L], L, a, b }; } }); return o; };
export function windowed(bag, r, base, g, top, A, ground) { r.forEach((p, i) => { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); bag.quad(P(p, g), P(q, g), P(q, top), P(p, top), [(q[1] - p[1]) / L, 0, (q[0] - p[0]) / L], 0, g - base, L, top - base, A, L, ground(...p) - base, ground(...q) - base); }); }
function features(bag, b, ground) {
  const f = b.f, top = b.t + b.h, T = M(S.TRIM, b.k), tint = tintOf(f); bag.tint = tint.length ? [...tint.slice(0, 3), tint[3] & 128] : null;
  for (const [x, y, r, up] of f.tower || []) { const v = b.r.reduce((m, p) => Math.hypot(p[0] - x, p[1] - y) < Math.hypot(m[0] - x, m[1] - y) ? p : m), o = ring(v, r, r < 3.3 ? 8 : 10), sh = (b.h - .7) / b.l, H = b.h + sh; windowed(bag, o, b.t, b.g - 1, top + sh * .9, [H, b.l + 1, S.BOOM, b.k, ...tint], ground); const y1 = top + sh * .9;
    for (const [d, z, h] of [[.18, top - .5, .45], [.4, y1 - .1, .4]]) { const e = ring(v, r + d, 20); band(bag, ring(v, r, 20), z - .3, e, z, T); band(bag, e, z, e, z + h, T); flat(bag, e, z + h, T); }
    dome(bag, v, y1 + .3, r * .98, r * .95 + up * .35, M(S.SEAM, .5), { n: 20, point: .25 }); const z = y1 + .3 + r * .95 + up * .35; band(bag, ring(v, .5, 8), z - .3, ring(v, .45, 8), z + 1.1, T); bag.solid(new THREE.ConeGeometry(.6, 1.7, 8), at(v[0], z + 1.9, v[1]), M(S.SEAM, .5)); }
  if (f.fr) fronts(bag, b, ground);
  for (const [x, y, w, h] of f.gable || []) { const { c, u } = nearestEdge(b.r, x, y), s = new THREE.Shape([[-.5, 0], [-.5, .3], [-.4, .34], [-.36, .52], [-.2, .58], [-.13, .84], [0, 1], [.13, .84], [.2, .58], [.36, .52], [.4, .34], [.5, .3], [.5, 0]].map(p => new THREE.Vector2(p[0] * w, p[1] * h)));
    bag.solid(new THREE.ExtrudeGeometry(s, { depth: .7, bevelEnabled: false }), basis([c[0] - u[1] * .25, c[1] + u[0] * .25], u, top), [1, 1, S.DOME, b.k, ...tint.slice(0, 3), 0]); arch(bag, [c[0] + u[1] * .46, c[1] - u[0] * .46], u, w * .15, h * .42, top + .5, { pointed: 0, frame: .16 }); for (const e of [-.5, .5]) { const q = [c[0] + u[0] * w * e, c[1] + u[1] * w * e]; box(bag, [q[0] - u[1] * .3, q[1] + u[0] * .3], u, .7, .8, top - .2, top + h * .42, T); bag.solid(new THREE.SphereGeometry(.34, 8, 6), at(q[0], top + h * .42 + .3, q[1]), T); } }
  for (const [x, y] of f.portico || []) { const { c, u } = nearestEdge(b.r, x, y), n = [u[1], -u[0]], sh = (b.h - .7) / b.l, g = ground(c[0] + n[0] * 2, c[1] + n[1] * 2); for (const s of [-3.4, -2.5, 2.5, 3.4]) bag.solid(new THREE.CylinderGeometry(.33, .4, b.t + sh - g, 12), at(c[0] + u[0] * s + n[0] * 2.8, g + (b.t + sh - g) / 2, c[1] + u[1] * s + n[1] * 2.8), T); box(bag, c, u, 8.2, 3.4, b.t + sh, b.t + sh + .8, T); for (let s = -3.9; s < 4; s += .39) box(bag, [c[0] + u[0] * s + n[0] * 3.1, c[1] + u[1] * s + n[1] * 3.1], u, .16, .16, b.t + sh + .8, b.t + sh + 1.7, T); box(bag, [c[0] + n[0] * 3, c[1] + n[1] * 3], u, 8.1, .34, b.t + sh + 1.7, b.t + sh + 1.9, T); for (let k = 0; k < 4; k++) box(bag, [c[0] + n[0] * (2.6 + k * .4), c[1] + n[1] * (2.6 + k * .4)], u, 6, .42, g - .5, g + .6 - k * .15, T); }
  if (f.loggia) { const { c, u, L } = nearestEdge(b.r, 10, 409), n = 6, w = 5.2; for (let i = 0; i < n; i++) { const s = (i - (n - 1) / 2) * (w + 1.1), q = [c[0] + u[0] * s, c[1] + u[1] * s]; arch(bag, q, u, w, 8.6, b.t + 5.4, { frame: .5, out: .5, fill: S.TILEBLUE }); const p = [q[0] + u[1] * .1, q[1] - u[0] * .1], y = b.t + 5.4; box(bag, p, u, 1.1, .9, y - .6, y + .5, T); bag.solid(new THREE.CylinderGeometry(.34, .5, 2.2, 10), at(p[0] + u[1] * .4, y + 1.6, p[1] - u[0] * .4), M(S.DOME)); bag.solid(new THREE.SphereGeometry(.26, 10, 8), at(p[0] + u[1] * .4, y + 2.95, p[1] - u[0] * .4), M(S.DOME)); }
    // raised attic gallery over the loggia
    const q = [c[0] - u[1] * 2.8, c[1] + u[0] * 2.8]; box(bag, q, u, 37, 3.05, top - .1, top + 3.6, T); for (let k = -17; k <= 17; k += 1.7) arch(bag, [c[0] + u[0] * k + u[1] * .3, c[1] + u[1] * k - u[0] * .3], u, 1, 2.6, top + .5, { frame: .12 }); for (let k = -18; k <= 18; k += 3) bag.solid(new THREE.ConeGeometry(.22, 1.3, 6), at(q[0] + u[0] * k + u[1] * 2.8, top + 4.2, q[1] + u[1] * k - u[0] * 2.8), T); }
}

// The excavated market square beside the Maiden Tower: a court with a pointed arcade on three sides.
// Position is mapped; its size and orientation are estimated from photographs.
function bazaar(bag, ground) {
  const C = [119, 16.5], U = [.796, .605], V = [-.605, .796], W = 26, D = 13, bay = 2.6, A = M(S.DOME, .3), at2 = (a, b) => [C[0] + U[0] * a + V[0] * b, C[1] + U[1] * a + V[1] * b], G = ground(...C) + .08;
  const panel = new THREE.Shape(); panel.moveTo(-bay / 2, 0); panel.lineTo(bay / 2, 0); panel.lineTo(bay / 2, 3.7); panel.lineTo(-bay / 2, 3.7); panel.closePath(); panel.holes.push(archShape(1.95, 3)); const wall = new THREE.ExtrudeGeometry(panel, { depth: .5, bevelEnabled: false, curveSegments: 7 });
  const side = (a, b, u, L) => { const n = [u[1], -u[0]], c = at2(a, b), N = Math.round(L / bay), q = (s, d) => [c[0] + u[0] * s + n[0] * d, c[1] + u[1] * s + n[1] * d]; for (let i = 0; i < N; i++) { const p = q((i + .5 - N / 2) * bay, -.5); bag.solid(wall, basis(p, u, G), A, G); }
    for (let i = 0; i <= N; i++) box(bag, q((i - N / 2) * bay, -.55), u, .8, .62, G, G + .35, A); box(bag, q(0, -3), u, L + 5.6, .5, G - 2, G + 3.7, A); box(bag, q(0, -3.1), u, L + 5.8, 2.85, G + 3.7, G + 3.98, A); };
  side(0, D / 2, U, W); side(0, -D / 2, [-U[0], -U[1]], W); side(-W / 2, 0, V, D);
  const r = [at2(-W / 2 - 3, -D / 2 - 3), at2(W / 2 + 2.8, -D / 2 - 3), at2(W / 2 + 2.8, D / 2 + 3), at2(-W / 2 - 3, D / 2 + 3)]; band(bag, r, G - 3, r, G, A); flat(bag, r, G, M(S.TRIM));
  for (let i = 0; i < 5; i++) { const c = at2(-8 + i * 3.1, 1.5 - (i % 2) * .4); box(bag, c, V, 2.1, .95, G, G + .5, A); box(bag, [c[0] + .1, c[1]], V, 1.9, .7, G + .5, G + .86, A); }
  for (const s of [-1, 1]) { const c = at2(8.6, s * 3); band(bag, ring(c, 1.8, 20), G, ring(c, 1.7, 20), G + .16, A); flat(bag, ring(c, 1.7, 20), G + .16, A); for (let k = 0; k < 3; k++) { const a = k * 2.1, p = [c[0] + Math.cos(a) * .9, c[1] + Math.sin(a) * .9]; bag.solid(new THREE.SphereGeometry(.34, 10, 7).scale(1.55, .95, .8).rotateY(a + 1.2), at(p[0], G + .75, p[1]), A); bag.solid(new THREE.SphereGeometry(.2, 8, 6).scale(1.2, 1, .8), at(p[0] + Math.cos(a + 1.2) * .55, G + 1, p[1] + Math.sin(a + 1.2) * .55), A); box(bag, p, [Math.cos(a + 1.2), Math.sin(a + 1.2)], .75, .32, G + .16, G + .6, A); } }
}

export function addLandmarks(city, bagAt, ground) {
  if (city.crop) { maiden(bagAt(170, -5), ground); bazaar(bagAt(119, 7), ground); for (const b of city.buildings) if (b.f && !b.f.gothic) { const g = bagAt(...b.r[0]); features(g, b, ground); g.tint = null; } return null; }
  const by = k => city.buildings.find(b => b.b === k), phil = city.buildings.find(b => b.b === 'phil' && b.r.length > 20);
  maiden(bagAt(170, -5), ground); bazaar(bagAt(119, 7), ground); const sign = metro(bagAt(-300, -30), ground); if (phil) philharmonic(bagAt(-320, -228), ground, phil); if (by('ismail')) ismailiyya(bagAt(-110, 250), by('ismail')); if (by('hall')) cityHall(bagAt(-300, 70), by('hall')); shirvanshah(bagAt(-185, -10), city, ground); gates(bagAt(92, 286), ground); for (const b of city.buildings) if (b.f) { if (b.f.icon) icon(bagAt(...b.r[0]), b, ground); if (!b.f.gothic) { const g = bagAt(...b.r[0]); features(g, b, ground); g.tint = null; } } return sign;
}
export function metroSign({ c, u, y }) {
  const k = document.createElement('canvas'); k.width = 1024; k.height = 128; const g = k.getContext('2d'); g.fillStyle = '#17130f'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#f1ead8'; g.font = '600 74px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('İÇƏRİŞƏHƏR', 560, 68); g.fillStyle = '#c5161d'; g.font = '800 104px Arial'; g.fillText('M', 180, 70);
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 1.07), new THREE.MeshStandardMaterial({ map: t, roughness: .5 })); m.applyMatrix4(basis(c, u, y)); return m;
}
