// Shapes for buildings that a plain block cannot stand for, read off open photographs (Wikimedia Commons, 2010-2025);
// mosque domes and minarets, the opera towers, the pearl café shell, the wheel, the parachute tower and the television tower.
import * as THREE from 'three';
import { band, box } from './buildings.js';
import { S } from './facade.js';
import { at, ring, flat, arch, dome } from './landmarks.js';
import { mall, parkBulvar, pavilion, venice } from './places.js';
import { squares } from './squares.js';
import { garlands } from './garlands.js';
import { avenue, opera, puppet, palace, temple } from './civic.js';

const C = (hex, plain = 128) => { const n = parseInt(hex, 16); return [1, 1, S.DOME, .4, n >> 16, n >> 8 & 255, n & 255, plain]; };
const edge = (r, i) => { const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { a, b, L, u, n: [u[1], -u[0]] }; };
const on = (e, s, d = 0) => [e.a[0] + e.u[0] * s + e.n[0] * d, e.a[1] + e.u[1] * s + e.n[1] * d];
const nearest = (r, x, y) => { let m = 1e9, k = 0; r.forEach((_, i) => { const e = edge(r, i), c = on(e, e.L / 2), d = Math.hypot(c[0] - x, c[1] - y); if (d < m) { m = d; k = i; } }); return edge(r, k); };
const post = (bag, c, y0, y1, r0, r1, A, n = 14) => bag.solid(new THREE.CylinderGeometry(r1, r0, y1 - y0, n), at(c[0], (y0 + y1) / 2, c[1]), A);
const mid = r => { let x = 0, y = 0, k = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length], c = p[0] * q[1] - q[0] * p[1]; k += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; }); return [x / 3 / k, y / 3 / k]; };
const up = new THREE.Vector3(0, 1, 0), beam = (bag, p, q, w, A, n = 4) => { const a = new THREE.Vector3(p[0], p[2], -p[1]), b = new THREE.Vector3(q[0], q[2], -q[1]), d = b.clone().sub(a), L = d.length(); if (L < .01) return; bag.solid(new THREE.CylinderGeometry(w, w, L, n, 1, true), new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), new THREE.Vector3(1, 1, 1)), A); }; // points are [x, y, height]
const reach = (r, c) => r.reduce((m, _, i) => { const e = edge(r, i), s = Math.max(0, Math.min(e.L, (c[0] - e.a[0]) * e.u[0] + (c[1] - e.a[1]) * e.u[1])), p = on(e, s); return Math.min(m, Math.hypot(p[0] - c[0], p[1] - c[1])); }, 1e9);

function mosque(bag, b) { // drum with an arcade, painted dome, one tall minaret on the street corner, pointed portal
  const [hex, H, mx, my] = b.f.mosq, c = mid(b.r), R = Math.min(reach(b.r, c) * .72, 7.2), y = b.t + b.h, A = C(b.f.c, 0), D = C(hex), dr = R * .5;
  band(bag, ring(c, R * 1.06, 28), y - .2, ring(c, R * 1.06, 28), y + dr, A); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; arch(bag, [c[0] + Math.cos(a) * R * 1.03, c[1] + Math.sin(a) * R * 1.03], [-Math.sin(a), Math.cos(a)], R * .22, dr * .76, y + dr * .1, { frame: .14, out: .16 }); }
  band(bag, ring(c, R * 1.06, 28), y + dr, ring(c, R * 1.14, 28), y + dr + .25, A); flat(bag, ring(c, R * 1.14, 28), y + dr + .25, A); dome(bag, c, y + dr + .2, R, R * .92, D, { n: 32, ribs: .02, point: .3 }); post(bag, c, y + dr + R * .95, y + dr + R * .95 + 2.2, .1, .03, C('caa04a'), 6);
  const q = [mx + (c[0] - mx) * .13, my + (c[1] - my) * .13], r = 1.35, z = b.t, n = 16; band(bag, ring(q, r * 1.25, 8), b.g - 1, ring(q, r * 1.25, 8), z + b.h, A); post(bag, q, z + b.h - .2, z + H * .76, r, r * .86, A, n);
  for (let i = 0; i < 4; i++) band(bag, ring(q, r * (.86 + i * .16), n), z + H * .76 + i * .28, ring(q, r * (1.02 + i * .16), n), z + H * .76 + (i + 1) * .28, A); const k = z + H * .76 + 1.12; flat(bag, ring(q, r * 1.5, n), k, A); band(bag, ring(q, r * 1.5, n), k, ring(q, r * 1.5, n), k + .95, A);
  post(bag, q, k, z + H - 1.6, r * .74, r * .7, A, n); post(bag, q, z + H - 1.6, z + H - 1.2, r * .95, r * .95, A, n); dome(bag, q, z + H - 1.2, r * .8, r * 1.25, D, { n: 16, point: .4 });
  const e = nearest(b.r, mx, my); arch(bag, on(e, e.L / 2), e.u, 3.2, b.h * .72, b.t, { frame: .7, out: .7, fill: S.WOOD }); b.r.forEach((_, i) => { const w = edge(b.r, i); for (let s = 0; s < w.L; s += 1.3) box(bag, on(w, s + .65, -.4), w.u, .6, .4, y - .05, y + .75, A); });
}
function domed(bag, b) { // small bath or shrine: low stone domes in a row
  const c = mid(b.r), R = Math.min(reach(b.r, c) * .74, 4.6), y = b.t + b.h, A = C(b.f.c || 'c4ac84', 0); dome(bag, c, y - .1, R, R * .78, A, { drum: .5, n: 24, point: .12 }); post(bag, c, y + R * .8, y + R * .8 + .8, .35, .28, A, 8);
}
function church(bag, b) { // St Gregory: cross plan, faceted drum under a steep cone, belfry over the west arm
  const c = mid(b.r), y = b.t + b.h, A = C(b.f.c, 0), lead = C('8d8f8a'); band(bag, ring(c, 4.6, 12), y - .5, ring(c, 4.5, 12), y + 5.6, A); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * Math.PI * 2; arch(bag, [c[0] + Math.cos(a) * 4.3, c[1] + Math.sin(a) * 4.3], [-Math.sin(a), Math.cos(a)], .85, 3.4, y + 1, { frame: .16, pointed: 0 }); }
  band(bag, ring(c, 4.5, 12), y + 5.6, ring(c, 5, 12), y + 6, A); band(bag, ring(c, 5, 12), y + 6, ring(c, .1, 12), y + 11.4, lead); post(bag, c, y + 11, y + 13.2, .09, .09, C('caa04a'), 6); box(bag, [c[0], c[1]], [1, 0], 1.1, .12, y + 12.3, y + 12.5, C('caa04a'));
  const e = b.r.map((_, i) => edge(b.r, i)).sort((p, q) => on(p, p.L / 2)[0] - on(q, q.L / 2)[0])[0], q = on(e, e.L / 2, -2.2); for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) post(bag, [q[0] + s * 1.3, q[1] + t * 1.3], y - .3, y + 3.6, .3, .26, A, 8); band(bag, ring(q, 2.2, 8), y + 3.5, ring(q, 2.2, 8), y + 4.1, A); band(bag, ring(q, 2.2, 8), y + 4.1, ring(q, .06, 8), y + 7.6, lead);
}
function pearl(bag, b, ground) { // Mirvari café: eight white concrete petals springing from the ground between open arches
  const c = mid(b.r), g = ground(...c) + .1, A = C('e9e5da'), n = 96, m = 9, R0 = b.r.reduce((q, p, i) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); return d > q[0] ? [d, i] : q; }, [0, 0]), a0 = Math.atan2(b.r[R0[1]][1] - c[1], b.r[R0[1]][0] - c[0]), pos = [], idx = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, t = j / m, w = Math.abs(Math.cos((a - a0) * 4)), R = 7.4 + 2.9 * w, hi = 2.9 + 1.1 * t * t * 2.6 * w, y = hi * (1 - (1 - Math.min(1, w * 1.25)) * t * t * t); pos.push(c[0] + Math.cos(a) * R * t, g + y, -(c[1] + Math.sin(a) * R * t)); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = j * n + i, q = j * n + (i + 1) % n; idx.push(p, p + n, q + n, p, q + n, q, p, q + n, p + n, p, q, q + n); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(idx); bag.solid(G, new THREE.Matrix4(), A); flat(bag, ring(c, 7.6, 32), g + .12, C('b9b2a4')); band(bag, ring(c, 7.6, 32), g - 2, ring(c, 7.6, 32), g + .12, C('d8d3c8'));
}
function wheel(bag, c, g) { // 60 m wheel, 30 cabins; its plane follows the shore (read from photographs, approximate)
  const W = C('e8eaec', 130), D = C('2c3138'), u = [.18, .984], n = [u[1], -u[0]], R = 27.5, hub = g + 32, N = 60, p = (a, r, d) => [c[0] + u[0] * Math.cos(a) * r + n[0] * d, c[1] + u[1] * Math.cos(a) * r + n[1] * d, hub + Math.sin(a) * r];
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2; for (const d of [-1.1, 1.1]) { beam(bag, p(a, R, d), p(b, R, d), .2, W); beam(bag, p(a, R - 2.2, d), p(b, R - 2.2, d), .12, W); } if (i % 2) { beam(bag, p(a, R, -1.1), p(a, R, 1.1), .1, W); continue; } beam(bag, p(a, 1.6, -1.5), p(a, R, -1.1), .11, W, 3); beam(bag, p(a, 1.6, 1.5), p(a, R, 1.1), .11, W, 3);
    const q = p(a, R + 1, 0); box(bag, [q[0] - n[0] * .9, q[1] - n[1] * .9], [-u[0], -u[1]].map(v => -v), 1.9, 1.8, q[2] - 1.5, q[2] + .5, i % 4 ? D : W); }
  for (const d of [-1, 1]) { for (const s of [-13, 13]) beam(bag, [c[0] + u[0] * s + n[0] * d * 9, c[1] + u[1] * s + n[1] * d * 9, g], p(0, 0, d * 2.2), .85, W, 10); beam(bag, [c[0] + n[0] * d * 12, c[1] + n[1] * d * 12, g], p(0, 0, d * 2.2), .6, W, 10); } beam(bag, p(0, 0, -3.2), p(0, 0, 3.2), 2, W, 18); for (const d of [-3.2, 3.2]) beam(bag, p(0, 0, d), p(0, 0, d * 1.02), 2, W, 18);
  const deck = ring(c, 15, 28); band(bag, deck, g - 3, deck, g + 1.1, C('d6d2c8')); flat(bag, deck, g + 1.1, C('c9c3b6'));
}
function lattice(bag, c, g, H, w0, w1, A, n, w) { const q = (k, t) => { const s = w0 + (w1 - w0) * t, [a, b] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][k % 4]; return [c[0] + a * s, c[1] + b * s, g + H * t]; }; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i / n, b = (i + 1) / n; beam(bag, q(k, a), q(k, b), w, A); beam(bag, q(k, b), q(k + 1, b), w * .6, A, 3); beam(bag, q(k, a), q(k + 1, b), w * .5, A, 3); beam(bag, q(k + 1, a), q(k, b), w * .5, A, 3); } }
function clockTower(bag, c, g) { // the old parachute tower on the boulevard, 75 m
  const A = C('8c8579', 130), deck = C('6f675b'); band(bag, ring(c, 7.4, 4), g - 1, ring(c, 7.4, 4), g + 3.2, C('c9b48c', 0)); flat(bag, ring(c, 7.4, 4), g + 3.2, C('c9b48c', 0)); lattice(bag, c, g + 3, 46, 4.3, 2.1, A, 10, .2); lattice(bag, c, g + 53.5, 14.5, 1.9, 1, A, 5, .14); post(bag, c, g + 3, g + 60, .55, .55, A, 8);
  for (const [y, h, s] of [[47.6, 2.7, 6.2], [51, 2.7, 6.2], [30, .4, 4.2], [67.5, 1.4, 3]]) { const r = ring(c, s, 4); band(bag, r, g + y, r, g + y + h, deck); flat(bag, r, g + y + h, deck); flat(bag, [...r].reverse(), g + y, deck); } lattice(bag, c, g + 69, 5, .9, .1, A, 3, .08); post(bag, c, g + 73.5, g + 79, .08, .03, A, 5);
}
function tvTower(bag, c, g) { // OpenStreetMap gives every part with its height: 141 m shaft, pod to 192 m, mast to 310 m
  const con = C('cfcabd', 130), met = C('aab2b6', 130), W = C('ecebe6'), red = C('c4362b'), n = 28; const f = [[18, 0], [12.5, 10], [9.6, 26], [8, 52], [7.1, 141]]; for (let i = 1; i < f.length; i++) band(bag, ring(c, f[i - 1][0], n), g + f[i - 1][1] - (i > 1 ? 0 : 4), ring(c, f[i][0], n), g + f[i][1], con); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; beam(bag, [c[0] + Math.cos(a) * 24, c[1] + Math.sin(a) * 24, g - 3], [c[0] + Math.cos(a) * 7, c[1] + Math.sin(a) * 7, g + 40], 2, con, 8); }
  const pod = [[7.1, 141], [12.5, 144], [17, 149], [18.6, 156], [17, 163], [12.5, 168], [8.9, 171]]; for (let i = 1; i < pod.length; i++) band(bag, ring(c, pod[i - 1][0], n), g + pod[i - 1][1], ring(c, pod[i][0], n), g + pod[i][1], i === 3 || i === 4 ? C('3f5663') : met); band(bag, ring(c, 8.9, n), g + 171, ring(c, 8.9, n), g + 192, met); for (const y of [175, 180, 185, 190]) { const r = ring(c, 10.4, n); band(bag, r, g + y, r, g + y + 1, W); flat(bag, r, g + y + 1, W); } flat(bag, ring(c, 8.9, n), g + 192, met);
  for (const [a, b, r, A] of [[192, 200, 3.6, W], [200, 220.7, 1.9, W], [220.7, 243, 1.25, red], [243, 268, .8, W], [268, 310, .5, red]]) post(bag, c, g + a, g + b, r, r * .94, A, 12);
}

function carousel(bag, b, ground) { // round pavilion on the boulevard: sixteen arches, a scalloped cornice strung with bulbs, a cream tent roof (photographs 2009, 2010)
  const c = mid(b.r), g = ground(...c) + .3, N = 16, r = 8.6, W = C('eee6cf', 131), cream = C('d9cda6', 131), bulb = C('ffd690', 129), gold = C('d8a53e', 129), red = C('9c2c22'), brick = C('a5745a', 131), dark = C('4b3a2c'), pt = (a, R, h) => [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, g + h];
  const deck = ring(c, 14.5, 40), kerb = ring(c, 15, 40); band(bag, kerb, g - 1, kerb, g + .32, W); band(bag, kerb, g + .32, deck, g + .32, W); flat(bag, deck, g + .02, brick); const step = ring(c, 9.3, 32); band(bag, step, g, step, g + .35, W); flat(bag, step, g + .35, dark);
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, d = (i + 1) / N * Math.PI * 2; post(bag, pt(a, r, 0), g + .35, g + 3.2, .16, .13, W, 8);
    for (let k = 0; k < 6; k++) { const f = t => { const s = (t / 6) * 2 - 1; return pt(a + (d - a) * t / 6, r, 2.4 + .95 * Math.sqrt(Math.max(0, 1 - s * s))); }, p = f(k), q = f(k + 1), n = [(p[0] + q[0]) / 2 - c[0], (p[1] + q[1]) / 2 - c[1]], L = Math.hypot(...n); beam(bag, p, q, .07, bulb, 4); bag.quad([p[0], p[2], -p[1]], [q[0], q[2], -q[1]], [q[0], g + 3.75, -q[1]], [p[0], g + 3.75, -p[1]], [n[0] / L, 0, -n[1] / L], 0, 0, .6, 1, i % 2 ? W : cream, 1); }
    for (const [R1, h] of [[9.35, 3.72], [9.35, 4.5]]) for (let k = 0; k < 5; k++) { const p = pt(a + (d - a) * (k + .5) / 5, R1, h + (h > 4 ? .16 * Math.sin((k + .5) / 5 * Math.PI) : 0)); bag.solid(new THREE.IcosahedronGeometry(.085, 0), at(p[0], p[2], p[1]), bulb); }
    { const A = pt((a + d) / 2, 9.32, 0), t = [-Math.sin((a + d) / 2), Math.cos((a + d) / 2)]; box(bag, [A[0], A[1]], t, .9, .08, g + 3.8, g + 4.4, i % 4 ? cream : red); }
    if (i % 2 === 0) { const h = pt(a + .2, 6.4, 0), u = [-Math.sin(a + .2), Math.cos(a + .2)], up = .25 + .3 * (i % 4 ? 1 : 0), H = (s, y) => [h[0] + u[0] * s, h[1] + u[1] * s, g + .35 + up + y], w = C('f2ede2', 131); post(bag, h, g + .35, g + 3.7, .035, .035, gold, 5); beam(bag, H(-.55, .95), H(.5, .95), .24, w, 8); beam(bag, H(.45, 1.05), H(.85, 1.6), .13, w, 6); beam(bag, H(.8, 1.6), H(1.12, 1.42), .1, w, 6); for (const [s, e] of [[-.5, -.75], [-.42, -.2], [.42, .3], [.5, .85]]) beam(bag, H(s, .85), H(e, .25), .06, w, 5); beam(bag, H(-.05, 1.16), H(.18, 1.16), .19, red, 6); } }
  const e0 = ring(c, 9.3, 48), e1 = ring(c, 9.1, 48); band(bag, e0, g + 3.7, e0, g + 4.5, W); band(bag, [...e1].reverse(), g + 3.7, [...e1].reverse(), g + 4.5, W); flat(bag, [...e0].reverse(), g + 3.72, cream); band(bag, e0, g + 4.45, ring(c, 4.6, 48), g + 6.1, W); band(bag, ring(c, 4.6, 48), g + 6.1, ring(c, .35, 48), g + 7.9, W); post(bag, c, g + 7.8, g + 8.6, .1, .05, red, 6);
  post(bag, c, g + .35, g + 3.7, 2.1, 2.1, gold, 16); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; if (i % 10 === 0) continue; const p = pt(a, 12.6, 0); post(bag, p, g, g + 1, .03, .03, dark, 4); } for (let i = 0; i < 40; i++) if (i % 10 && (i + 1) % 10) for (const h of [.5, 1]) beam(bag, pt(i / 40 * Math.PI * 2, 12.6, h), pt((i + 1) / 40 * Math.PI * 2, 12.6, h), .03, dark, 4);
}

export function photoShapes(city, bagAt, ground) {
  if (city.buildings.length > 2000) { const g = bagAt(390, 740); g.tint = null; garlands(g, city, ground); }
  for (const b of city.buildings) { const f = b.f; if (!f) continue; const bag = bagAt(...b.r[0]); bag.tint = null; if (f.mosq) mosque(bag, b); if (f.dm) domed(bag, b); if (f.church) church(bag, b); if (f.twin) opera(bag, b); if (f.pav) puppet(bag, b); if (f.ave) avenue(bag, b); if (f.temple) temple(bag, b, ground); if (f.gothic) palace(bag, b); if (f.icon === 'mirvari') pearl(bag, b, ground); if (f.icon === 'mall') mall(bag, b); if (f.icon === 'karusel') carousel(bag, b, ground); if (f.icon === 'park') parkBulvar(bag, b); if (f.icon === 'sedef' || f.icon === 'venesiya') pavilion(bag, b, f.icon === 'sedef'); }
  venice(city, bagAt, ground); squares(city, bagAt, ground);
  if (city.crop) return; const put = (c, f) => { const bag = bagAt(c[0], c[1], true); bag.tint = null; f(bag, c, ground(...c)); }; put([202, -1278], wheel); put([746, 266], clockTower); put([-1004, -1630], tvTower);
}

