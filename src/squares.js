// Fountains and the Natavan square, drawn one by one from open photographs (Wikimedia Commons) over their mapped basins.
// Every entry names the picture it was checked against. Basins without a picture keep a plain rim and plain jets.
import * as THREE from 'three';
import { band, area, offset } from './buildings.js';
import { S } from './facade.js';
import { at, ring, flat } from './landmarks.js';
import { C, beam, post, skin } from './places.js';

const PI2 = Math.PI * 2;
// centre of the basin: rim height above the ground, width of the lip, side and lip colours
export const POOLS = [
  { k: 'bowl', c: [110, 511.7], r: 5.3, h: .62, lip: .6, side: 'a9a59c', top: 'c4c0b6' },                    // 10814523, 27112478, 69981621
  { k: 'steps', c: [137.5, 536], r: 2.7, h: .5, lip: .45, side: 'a98c60', top: 'c2a678' },                   // 10814531, 27112479, 162118653
  { k: 'balls', c: [203.8, 569.3], h: .45, lip: .6, side: 'a3977e', top: 'bfb49b' },                         // 27112474, 45343987, 64157908
  { k: 'sabir', c: [23.8, 308.1], r: 6.6, h: .62, lip: .5, side: '3a3c3e', top: 'cfc9bd' },                  // 79189743
  { k: 'phil', c: [-104.4, -320], r: 6.4, h: .8, lip: .4, side: '26282a', top: '34373a' },                   // 151527588
  { k: 'puffs', c: [438.1, 94.1], h: .72, lip: .5, side: '4a4c4c', top: 'cbc8c0' },                          // 19125120, 19125122
  { k: 'girls', c: [442.9, 599.1], h: .42, lip: .5, side: 'a99c84', top: 'c0b49c' },                         // 27112465, 46179420
];
export const poolOf = w => { const x = w.reduce((s, p) => s + p[0], 0) / w.length, y = w.reduce((s, p) => s + p[1], 0) / w.length; return POOLS.find(p => Math.hypot(p.c[0] - x, p.c[1] - y) < 4); };
export const rim = (w, p, ground) => Math.max(...w.map(q => ground(...q))) + (p ? p.h : .42);
const PUFFS = [[-7.6, .9, .62, 1.5], [-5.4, -1.1, .8, 1.9], [-3.3, 1.1, .8, 2], [-1.7, -1.2, .95, 2.3], [0, .9, 1.25, 2.9], [1.9, -1.1, .95, 2.3], [3.4, 1.2, .8, 2], [5.3, -1, .8, 1.9], [7.4, .8, .62, 1.5], [.4, -2.3, .55, 1.3]]; // along, across, radius, height of the middle
const FU = [.827, .563], pf = (c, s, t) => [c[0] + FU[0] * s - FU[1] * t, c[1] + FU[1] * s + FU[0] * t];

// Water as points thrown from o with speed v, falling with g, gone after T seconds: [x, y, h, vx, vy, vh, g, T, size]
export function jets(city, ground) {
  const J = [], rnd = (a, b) => a + Math.random() * (b - a), put = (o, v, g, T, s = 1) => J.push([...o, ...v, g, T, s]);
  const arc = (o, to, H, n, s = 1) => { const g = 9, vz = Math.sqrt(2 * g * Math.max(.05, H)), T = (vz + Math.sqrt(Math.max(0, vz * vz - 2 * g * (to[2] - o[2])))) / g; for (let i = 0; i < n; i++) put([o[0] + rnd(-.03, .03), o[1] + rnd(-.03, .03), o[2]], [(to[0] - o[0]) / T + rnd(-.06, .06), (to[1] - o[1]) / T + rnd(-.06, .06), vz], g, T, s); };
  const foam = (o, H, n, w = .12) => { const g = 9, vz = Math.sqrt(2 * g * H); for (let i = 0; i < n; i++) put([o[0] + rnd(-w, w), o[1] + rnd(-w, w), o[2]], [rnd(-.35, .35), rnd(-.35, .35), vz * rnd(.55, 1)], g, 2 * vz / g * .8, 1.5); };
  const drop = (c, r, h0, h1, n) => { const T = Math.sqrt(2 * (h0 - h1) / 9); for (let i = 0; i < n; i++) { const a = rnd(0, PI2); put([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, h0], [Math.cos(a) * .3, Math.sin(a) * .3, 0], 9, T, .8); } };
  const done = [];
  for (const w of city.water) { const p = poolOf(w); if (!p) continue; done.push(p.c); const c = p.c, z = rim(w, p, ground) - .16, on = (r, k, n) => { const a = k / n * PI2; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, z]; };
    if (p.k === 'bowl') { for (let k = 0; k < 40; k++) arc(on(p.r - .35, k, 40), on(p.r - 2.1, k, 40), .75, 9, .7); for (let k = 0; k < 26; k++) { const q = on(1.55, k, 26); arc([c[0], c[1], z + 3.2], [q[0], q[1], z + 3.15], 1.6, 11, .8); } drop(c, 2, z + 3, z, 420); }
    if (p.k === 'steps') { foam([c[0], c[1], z + 1.65], .55, 60, .1); for (let k = 0; k < 8; k++) foam(on(p.r - .4, k + .5, 8), .32, 18, .05); for (let k = 0; k < 7; k++) drop(c, 1.75 - k * .2, z + .4 + k * .18, z + .2 + k * .18, 40); }
    if (p.k === 'balls') { drop(c, 2.72, z + 1.95, z, 420); for (let k = 0; k < 8; k++) { const a = k / 8 * PI2 + .36, m = 3.5 / Math.max(Math.abs(Math.cos(a - .36)), Math.abs(Math.sin(a - .36))) * .98; foam([c[0] + Math.cos(a) * m, c[1] + Math.sin(a) * m, z], .75, 34); } }
    if (p.k === 'phil') { for (let k = 0; k < 44; k++) arc(on(p.r - .3, k, 44), on(p.r - 1.9, k, 44), .6, 8, .7); for (const [r, h, n] of [[.95, 1.35, 16], [.55, 2.3, 12]]) { drop(c, r, z + h, z + h - 1, 120); for (let k = 0; k < n; k++) { const q = on(r + .55, k, n); arc([c[0] + (q[0] - c[0]) * .4, c[1] + (q[1] - c[1]) * .4, z + h + .1], [q[0], q[1], z + .1], .35, 7, .6); } } foam([c[0], c[1], z + 3.1], .3, 20, .04); }
    if (p.k === 'sabir') { for (let k = 0; k < 28; k++) arc(on(p.r - .6, k, 28), on(2.2, k, 28), 1.5, 14, .9); drop(c, 1.6, z + 2.15, z, 150); foam([c[0], c[1], z + 3.4], .3, 20, .05); }
    if (p.k === 'puffs') { for (const [s, t, r, h] of PUFFS) { const q = pf(c, s, t); for (let i = 0; i < 230; i++) { const a = rnd(0, PI2), e = Math.asin(rnd(-1, 1)), v = r * 1.5; put([q[0], q[1], z + h], [Math.cos(a) * Math.cos(e) * v, Math.sin(a) * Math.cos(e) * v, Math.sin(e) * v], .9, .7, 1.1); } } for (let k = 0; k < 12; k++) for (const e of [-1, 1]) foam([...pf(c, (k - 5.5) * 2.05, e * 5), z], .55, 16); }
    if (p.k === 'girls') for (let k = 0; k < 9; k++) foam([...on(2.6 + (k % 2) * .8, k, 9)], 1.25, 44, .14); }
  const near = (x, y) => done.some(c => Math.hypot(c[0] - x, c[1] - y) < 8);
  for (const [x, y] of city.street.fountains) { if (near(x, y)) continue; const z = ground(x, y) + .35, big = .8; for (let k = 0; k < 7; k++) { const a = k / 7 * PI2; arc([x + Math.cos(a) * 1.3, y + Math.sin(a) * 1.3, z], [x + Math.cos(a) * .3, y + Math.sin(a) * .3, z], big, 18); } foam([x, y, z], 1.3, 40, .06); }
  return J;
}

const dish = (bag, c, y, pts, A, n = 36) => { for (let i = 1; i < pts.length; i++) { const [r0, h0] = pts[i - 1], [r1, h1] = pts[i]; if (Math.abs(h1 - h0) < .002) { const o = ring(c, Math.max(r0, r1), n); if (r1 < r0) band(bag, o, y + h0, ring(c, r1, n), y + h0 + .001, A); else band(bag, ring(c, r0, n), y + h0, o, y + h0 + .001, A); } else band(bag, ring(c, r0, n), y + h0, ring(c, r1, n), y + h1, A); } };

export function squares(city, bagAt, ground) {
  for (const w of city.water) { const p = poolOf(w); if (!p) continue; const c = p.c, bag = bagAt(...c), z = rim(w, p, ground) - .16; bag.tint = null;
    if (p.k === 'bowl') { const A = C('b9b6ae'), B = C('a5a29a'); dish(bag, c, z, [[1.35, -.4], [1.25, .3], [.72, 1.1], [.56, 2.2], [.72, 2.6], [1.9, 2.95], [2.05, 3.05], [2.05, 3.22], [1.86, 3.22], [1.8, 3.08], [0, 3.05]], A); for (let k = 0; k < 20; k++) { const a = k / 20 * PI2, q = r => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; beam(bag, [...q(1.27), z + .3], [...q(.74), z + 1.1], .05, B, 4); beam(bag, [...q(.74), z + 1.1], [...q(.58), z + 2.2], .05, B, 4); }
      // half ring of eight columns behind the bowl, open towards the stepped fountain
      const a0 = Math.atan2(-24.3, -27.5), R = 8.6, P = (a, r) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r], base = Math.max(...Array.from({ length: 8 }, (_, k) => ground(...P(a0 + (k / 7 - .5) * Math.PI, R)))); for (let k = 0; k < 8; k++) { const q = P(a0 + (k / 7 - .5) * Math.PI * .96, R); post(bag, q, base - 1, base + .22, .36, .36, B, 4); post(bag, q, base + .22, base + 2.75, .23, .18, A, 14); post(bag, q, base + 2.75, base + 2.95, .2, .34, A, 14); }
      const arcA = i => a0 + (i / 24 - .5) * Math.PI * 1.06; for (let i = 0; i < 24; i++) { const q = [P(arcA(i), R - .3), P(arcA(i), R + .3), P(arcA(i + 1), R + .3), P(arcA(i + 1), R - .3)]; if (area(q) < 0) q.reverse(); band(bag, q, base + 2.95, q, base + 3.35, A); flat(bag, q, base + 3.35, A); flat(bag, [...q].reverse(), base + 2.95, B); } }
    if (p.k === 'steps') { const A = C('b8965f'), B = C('9d7d4d'); for (let k = 0; k < 9; k++) { const r = 1.95 - k * .185, h = z - .1 + k * .19; dish(bag, c, 0, [[r, h - .3], [r, h + .12], [r - .05, h + .17], [r - .4, h + .171]], k % 2 ? A : B); } flat(bag, ring(c, .5, 24), z + 1.62, A);
      const pav = (r0, r1, a, b, col, n) => skin(bag, (u, v) => { const t = a + (b - a) * u, r = r0 + (r1 - r0) * v, q = [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]; return [...q, ground(...q) + .045]; }, n, 3, C(col, 0), { flip: true }); pav(2.9, 4.7, 0, PI2, 'c9a565', 44); ['c48f86', '8fb0c0', '93ad84', '8fb0c0', 'c48f86', '8fb0c0', '93ad84', '8fb0c0'].forEach((k, i) => pav(4.7, 6.4, .785 + (i - .5) * PI2 / 8, .785 + (i + .5) * PI2 / 8, k, 7)); // yellow ring with coloured sectors; their order is only partly visible in the pictures
      const G = C('70736f'); for (let k = 0; k < 7; k++) { const a = .785 + (k - 3) * .42, q = [c[0] + Math.cos(a) * 3.6, c[1] + Math.sin(a) * 3.6], y = ground(...q), m = new THREE.Matrix4().makeRotationY(a), f = [Math.cos(a), Math.sin(a)]; bag.solid(new THREE.SphereGeometry(.2, 10, 7).scale(1.45, .8, .9), m.clone().setPosition(q[0], y + .17, -q[1]), G); bag.solid(new THREE.SphereGeometry(.15, 9, 6).scale(1.1, .55, 1), m.clone().setPosition(q[0] - f[0] * .28, y + .2, -(q[1] - f[1] * .28)), G); bag.solid(new THREE.SphereGeometry(.15, 9, 6).scale(1.2, .5, .95).rotateZ(-.7), m.clone().setPosition(q[0] - f[0] * .27, y + .37, -(q[1] - f[1] * .27)), G); } }
    if (p.k === 'balls') { const K = C('55585a'), D = C('7d8284'), t = z + 1.95; dish(bag, c, 0, [[.78, z - .4], [.78, t - .35], [.95, t - .1]], D, 28); for (let k = 0; k < 16; k++) { const a = k / 16 * PI2, q = r => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; beam(bag, [...q(.8), t - .8], [...q(2.55), t - .1], .045, K, 4); beam(bag, [...q(1.6), t - .1], [...q(1.6), t - .48], .03, K, 3); } dish(bag, c, 0, [[.9, t - .1], [2.7, t - .1], [2.74, t + .06], [0, t + .06]], K, 40); }
    if (p.k === 'phil') { const A = C('45484a'), y = z; dish(bag, c, y, [[.75, -.4], [.7, .2], [.3, .35], [.24, .95], [.5, 1.12], [1, 1.3], [1.02, 1.38], [.9, 1.38], [.24, 1.3], [.2, 1.95], [.34, 2.08], [.58, 2.24], [.6, 2.31], [.5, 2.31], [.14, 2.24], [.12, 2.7], [.3, 2.86], [.32, 2.92], [.08, 2.92], [.12, 3.1], [0, 3.25]], A, 24); }
    if (p.k === 'sabir') { const A = C('8c8879'); dish(bag, c, z, [[1.1, -.4], [1, .3], [.45, .5], [.34, 1.5], [.7, 1.75], [1.6, 2.05], [1.66, 2.18], [1.5, 2.18], [.3, 2.05], [.22, 2.75], [.5, 2.95], [.72, 3.08], [.74, 3.15], [.1, 3.12], [.14, 3.5], [0, 3.7]], A, 28); }
    if (p.k === 'puffs') { const K = C('6d7375'); for (const [s, t, r, h] of PUFFS) { const q = pf(c, s, t); post(bag, q, z - .5, z + h, .05, .04, K, 6); for (let i = 0; i < 26; i++) { const e = Math.asin(1 - 2 * (i + .5) / 26), a = i * 2.39996; beam(bag, [...q, z + h], [q[0] + Math.cos(a) * Math.cos(e) * r * .92, q[1] + Math.sin(a) * Math.cos(e) * r * .92, z + h + Math.sin(e) * r * .92], .012, K, 3); } } }
    if (p.k === 'girls') { const R = C('6b5c49'), rock = (x, y, h, s) => bag.solid(new THREE.DodecahedronGeometry(s, 0).scale(1.2, .8, 1), at(c[0] + x, z + h, c[1] + y), R); rock(0, 0, .1, .95); rock(.7, .3, .05, .6); rock(-.6, .4, .1, .7); rock(.1, -.6, .15, .6); rock(0, .1, .6, .6); } }
  // Natavan: a clipped green ring inside a low granite kerb (photographs at both ends of the day)
  if (city.street.monuments.some(m => m[0] === 'natavan')) { const c = [175.05, 336.15], bag = bagAt(...c), y = Math.max(...ring(c, 4, 12).map(p => ground(...p))), K = C('a49f95'); bag.tint = null; dish(bag, c, y, [[4.05, -.6], [4.05, .14], [3.75, .14]], K, 44); const H = r => (r > 3.55 ? .3 : .52); for (const [r0, h0, r1, h1] of [[3.72, .05, 3.7, .38], [3.7, .38, 3.45, .56], [3.45, .56, 1.6, .6]]) skin(bag, (u, v) => { const a = u * PI2, r = r0 + (r1 - r0) * v, b = .06 * Math.sin(a * 23 + r * 9) + .05 * Math.sin(a * 41 - r * 13); return [c[0] + Math.cos(a) * (r + b * .5), c[1] + Math.sin(a) * (r + b * .5), y + h0 + (h1 - h0) * v + b]; }, 90, r1 < 2 ? 7 : 1, C(r1 < 2 ? '4f7a2a' : '3f6622')); }
}
