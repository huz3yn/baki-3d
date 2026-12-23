import * as THREE from 'three';
import { S } from './facade.js';
import { inPoly } from './ground.js';
import { near as inZone } from './zone.js';
import { arcade } from './fronts.js';
import { solo } from './icons.js';

const TILE = 180;
export class Bag { // growing vertex store for one tile
  constructor() { this.p = []; this.n = []; this.u = []; this.a = []; this.l = []; this.i = []; this.t = []; }
  at(A, n) { if (this.tint && !A[4] && A[2] === S.TRIM) A = [A[0], A[1], A[2], A[3], ...this.tint]; for (let i = 0; i < n; i++) { this.a.push(A[0], A[1], A[2], A[3]); this.t.push(A[4] || 0, A[5] || 0, A[6] || 0, A[7] || 0); } }
  quad(a, b, c, d, n, u0, v0, u1, v1, A, L, g0 = 0, g1 = 0) { // a,b bottom; c,d top (counter-clockwise)
    const k = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d);
    for (let i = 0; i < 4; i++) { this.n.push(...n); this.at(A, 1); this.l.push(L, g0, g1); }
    this.u.push(u0, v0, u1, v0, u1, v1, u0, v1); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  flat(verts, tris, y, A) { const k = this.p.length / 3; for (const q of verts) { this.p.push(q[0], typeof y === 'function' ? y(q) : y, -q[1]); this.n.push(0, 1, 0); this.u.push(q[0], q[1]); this.at(A, 1); this.l.push(0, 0, 0); } for (const t of tris) this.i.push(k + t[0], k + t[1], k + t[2]); }
  solid(geo, m4, A, base = 0) { // any three.js geometry, flat shaded, UVs in metres to match the wall shader
    const g = (geo.index ? geo.toNonIndexed() : geo).clone().applyMatrix4(m4), p = g.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); n.crossVectors(t.subVectors(b, a), c.clone().sub(a)).normalize(); if (!n.lengthSq()) continue;
      const T = Math.abs(n.y) > .9 ? [1, 0, 0] : (() => { const l = Math.hypot(n.x, n.z); return [n.z / l, 0, -n.x / l]; })(), k = this.p.length / 3;
      for (const v of [a, b, c]) { this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.u.push(Math.abs(n.y) > .9 ? v.x : v.x * T[0] + v.z * T[2], Math.abs(n.y) > .9 ? -v.z : v.y - base); this.at(A, 1); this.l.push(0, 0, 0); } this.i.push(k, k + 1, k + 2); }
  }
  mesh(m) {
    const g = new THREE.BufferGeometry(), f = (n, d, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(d), s));
    f('position', this.p, 3); f('normal', this.n, 3); f('aU', this.u, 2); f('aA', this.a, 4); f('aL', this.l, 3); g.setAttribute('aT', new THREE.BufferAttribute(new Uint8Array(this.t), 4, true)); g.setIndex(this.i);
    const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; return o;
  }
}
export const P = (q, y) => [q[0], y, -q[1]];
export function offset(r, d) { // mitred ring offset, positive = outwards for CCW
  return r.map((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length];
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
    const n1 = [(p[1] - a[1]) / l1, -(p[0] - a[0]) / l1], n2 = [(b[1] - p[1]) / l2, -(b[0] - p[0]) / l2];
    const k = Math.min(2, 1 / Math.max(.3, (1 + n1[0] * n2[0] + n1[1] * n2[1]) / 2)) / 2; return [p[0] + (n1[0] + n2[0]) * d * k, p[1] + (n1[1] + n2[1]) * d * k]; });
}
export function band(bag, r0, y0, r1, y1, A, from = 0) { // strip between two rings
  for (let i = 0; i < r0.length; i++) { const j = (i + 1) % r0.length, a = r0[i], b = r0[j], c = r1[j], d = r1[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) continue;
    const e1 = new THREE.Vector3(b[0] - a[0], 0, a[1] - b[1]), e2 = new THREE.Vector3(d[0] - a[0], y1 - y0, a[1] - d[1]), n = e1.cross(e2).normalize(); bag.quad(P(a, y0), P(b, y0), P(c, y1), P(d, y1), n.toArray(), 0, from, L, from + Math.hypot(y1 - y0, c[0] - b[0], c[1] - b[1]), A, L); }
}
export function box(bag, c, u, w, d, y0, y1, A) { // u: unit direction of the width, box grows d to its right-hand side
  const n = [u[1], -u[0]], q = (s, t) => [c[0] + u[0] * w * s + n[0] * d * t, c[1] + u[1] * w * s + n[1] * d * t];
  const r = [q(-.5, 0), q(-.5, 1), q(.5, 1), q(.5, 0)]; if (area(r) < 0) r.reverse();
  band(bag, r, y0, r, y1, A); bag.flat(r, [[0, 1, 2], [0, 2, 3]], y1, [S.TRIM, S.WHITE, S.DOME, S.IRON, S.WOOD].includes(A[2]) ? A : [...A.slice(0, 2), S.ROOF, A[3]]);
  const k = bag.p.length / 3; for (const p of r) { bag.p.push(...P(p, y0)); bag.n.push(0, -1, 0); bag.u.push(...p); bag.at([1, 1, S.TRIM, A[3]], 1); bag.l.push(0, 0, 0); } bag.i.push(k, k + 2, k + 1, k, k + 3, k + 2);
}
export const area = r => { let s = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };
const rnd = s => { let x = Math.floor(s * 1e6) + 1; return () => { x = Math.imul(x ^ (x >>> 15), 2246822519) + 1013904223 | 0; return ((x ^ (x >>> 13)) >>> 0) / 4294967296; }; };

export const tintOf = f => { if (!f?.c) return []; const n = parseInt(f.c, 16); return [n >> 16, n >> 8 & 255, n & 255, ({ rust: 1, shop: 2, arch: 2 }[f.gf] || 0) | ({ mix: 4, arch: 8, top: 12, rect: 16, lunette: 20 }[f.win] || 0) | (f.pil ? 32 : 0) | (f.red ? 64 : 0) | (f.plaster ? 128 : 0)]; };
export const timber = [], balconies = []; // [x, y, rotation, height] collected for streets.js to instance
export function makeBuildings(city, mat, ground, extra) {
  const tiles = new Map(), bagAt = (x, y, far, fine) => { const k = (fine ? 'd' : far ? 'f' : '') + Math.floor(x / (far ? 600 : TILE)) + '_' + Math.floor(y / (far ? 600 : TILE)); if (!tiles.has(k)) tiles.set(k, new Bag()); return tiles.get(k); };
  const cells = new Map(), key = (x, y) => (x >> 5) + ',' + (y >> 5);
  for (const b of city.buildings) { let a = 1e9, c = 1e9, d = -1e9, e = -1e9; for (const p of b.r) { a = Math.min(a, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[0]); e = Math.max(e, p[1]); }
    for (let x = a >> 5; x <= d >> 5; x++) for (let y = c >> 5; y <= e >> 5; y++) { const k = x + ',' + y; (cells.get(k) || cells.set(k, []).get(k)).push(b); } }
  const occupied = (x, y, self) => (cells.get(key(x, y)) || []).some(b => b !== self && inPoly(x, y, b.r));

  for (const b of city.buildings) {
    const near = inZone(...b.r[0]), bag = bagAt(b.r[0][0], b.r[0][1], !near), base = b.t, top = base + b.h, A = [b.h, b.l, b.b === 'phil' ? S.YELLOW : b.s, b.k, ...tintOf(b.f)], R = rnd(b.k), rc = b.rc && b.s !== S.MAIDEN ? [0, 2, 4].map(i => parseInt(b.rc.slice(i, i + 2), 16)).concat(0) : [], size = area(b.r); { const t = tintOf(b.f); bag.tint = t.length ? [...t.slice(0, 3).map(v => Math.min(255, v * 1.05 + 4)), t[3] & 128] : null; }
    if (solo(b)) continue;
    if (b.s === S.GLASS) { // Flame Towers: tapering silhouette until the detailed models of part 4
      const c = b.r.reduce((q, p) => [q[0] + p[0] / b.r.length, q[1] + p[1] / b.r.length], [0, 0]); let prev = b.r, py = b.g - 1;
      for (let i = 1; i <= 10; i++) { const f = i / 10, k = Math.cos(f * 1.42) ** .7, r = b.r.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]), y = base + b.h * f; band(bag, prev, py, r, y, A, py - base); prev = r; py = y; }
      continue;
    }
    const para = near && b.s !== S.MAIDEN ? (b.s === S.BOOM ? .9 : .55) : 0, mans = near && b.f?.roof === 'mansard', hip = mans || near && b.rk !== 'w' && !b.f?.pav && !b.f?.flatr && !b.f?.gothic && !b.f?.red && b.s === S.BOOM && !b.old && !b.o.length && size > 160 && b.k > .22, yTop = hip ? top + .2 : top + para;
    const wall = (r, flip) => { for (let i = 0; i < r.length; i++) { let p = r[i], q = r[(i + 1) % r.length]; if (flip) [p, q] = [q, p]; const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .05) continue;
      if (!flip && b.f?.arc?.includes(i)) { arcade(bag, b, i, A, ground, yTop); continue; }
      const n = [(q[1] - p[1]) / L, 0, (q[0] - p[0]) / L]; bag.quad(P(p, b.g - 1), P(q, b.g - 1), P(q, yTop), P(p, yTop), n, 0, b.g - 1 - base, L, yTop - base, A, L, ground(...p) - base, ground(...q) - base); } };
    wall(b.r); b.o.forEach(h => wall(h, true));
    const V = q => new THREE.Vector2(q[0], q[1]); let roofed = false;
    if (hip) {
      const eave = offset(b.r, .35); let run = mans ? 2.6 : 6.5, top2 = null; for (; run > 1.6; run *= .72) { const r = offset(b.r, -run); if (area(r) > size * .12 && r.every((p, i) => { const q = r[(i + 1) % r.length], a = b.r[i], c = b.r[(i + 1) % b.r.length]; return (q[0] - p[0]) * (c[0] - a[0]) + (q[1] - p[1]) * (c[1] - a[1]) > 0 && inPoly(p[0], p[1], b.r); })) { top2 = r; break; } }
      if (top2) { const y = top + .2, yy = y + run * (mans ? 1.35 : .42), M = [1, 1, S.SEAM, mans ? .5 : b.k, ...rc]; band(bag, eave, y, top2, yy, M); const yard = b.o.filter(h => h.every(p => inPoly(p[0], p[1], top2))); for (const h of yard) band(bag, h, top, h, yy, M); /* courtyards stay open */ bag.flat([...top2, ...yard.flat()], THREE.ShapeUtils.triangulateShape(top2.map(V), yard.map(h => h.map(V))), yy, M); roofed = true; }
    }
    let inner = b.r; const roofA = [1, 1, b.s === S.MAIDEN ? S.TRIM : S.ROOF, b.k, ...rc];
    if (!hip && para && size > 40) { inner = offset(b.r, -.28); if (area(inner) < size * .5) inner = b.r; else { const rim = [1, 1, S.TRIM, b.k]; band(bag, b.r, yTop, inner, yTop + .001, rim); const rev = [...inner].reverse(); band(bag, rev, top, rev, yTop, rim); } }
    try { bag.flat([...inner, ...b.o.flat()], THREE.ShapeUtils.triangulateShape(inner.map(V), b.o.map(h => h.map(V))), inner === b.r ? yTop : top, roofA); } catch { /* degenerate ring */ }
    if (!near) continue;
    const fine = bagAt(b.r[0][0], b.r[0][1], false, true); fine.tint = bag.tint;
    if (b.s <= S.BOOM && size > 25) { // moulded cornice
      const d = b.s === S.BOOM ? .5 : .26, y = top - .1, t = [1, 1, b.b === 'phil' ? S.WHITE : S.TRIM, b.k], o1 = offset(b.r, d * .45), o2 = offset(b.r, d);
      band(fine, b.r, y - d * .9, o1, y - d * .45, t); band(fine, o1, y - d * .45, o2, y - d * .1, t); band(fine, o2, y - d * .1, o2, y + .16, t); band(fine, o2, y + .16, b.r, y + .22, t);
    }
    const sh = (b.h - .7) / b.l;
    const shw = (b.h - .7) / b.l;
    if ((b.s === S.BOOM || b.s === S.OLD && b.f) && !b.b && b.l > 1) b.r.forEach((p, i) => { // iron balconies, centred on window bays and mirrored about the middle of the front
      const q = b.r[(i + 1) % b.r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 7) return; const u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if ([2, 4.5].some(d => occupied(m[0] + u[1] * d, m[1] - u[0] * d, b))) return;
      const s2 = b.k * 17.31 % 1, n = Math.max(1, Math.floor(L / (2.9 + s2 * .7))), cw = L / n, dens = b.f?.bal ?? (b.f ? 0 : b.k * 7.7 % 1 * .5), step = dens > .55 ? 2 : dens > .3 ? 3 : 4, half = Math.floor((n - 1) / 2), ph = Math.floor(R() * step); if (dens < .12) return;
      for (let f = 1; f < b.l; f++) for (let e = 0; e < n; e++) { const k = Math.abs(e - (n - 1) / 2); if ((Math.floor(k) + ph + (step > 3 ? f : 0)) % step) continue; const s = cw * (e + .5), c = [p[0] + u[0] * s, p[1] + u[1] * s], y = base + shw * f + .1; if (y - ground(...c) < 2.8) continue; balconies.push([c[0], c[1], Math.atan2(u[1], u[0]), y]); } });
    if (b.s <= S.PLAIN && !b.b && (!b.f || b.f.est)) for (let i = 0; i < b.r.length; i++) { // split air conditioners between the windows
      const p = b.r[i], q = b.r[(i + 1) % b.r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 4) continue; const u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], m = [(p[0] + q[0]) / 2 + u[1] * 1.2, (p[1] + q[1]) / 2 - u[0] * 1.2]; if (occupied(...m, b)) continue;
      const bay = b.s === S.OLD ? 2.7 + (b.k * 17.31 % 1) * .9 : b.s === S.BOOM ? 2.9 + (b.k * 17.31 % 1) * .7 : 2.7 + (b.k * 17.31 % 1), n = Math.max(1, Math.floor(L / bay)), cw = L / n;
      for (let f = 1; f < b.l; f++) for (let e = 1; e < n; e++) if (R() < .075) { const c = [p[0] + u[0] * cw * e, p[1] + u[1] * cw * e], y = base + sh * f + .35 + R() * .3; box(fine, c, u, .82, .3, y, y + .56, [1, 1, S.WHITE, R()]); } }
    if ((b.old && b.s === S.OLD || b.f?.box) && b.l > 1) for (let i = 0; i < b.r.length; i++) { // enclosed timber balconies
      const p = b.r[i], q = b.r[(i + 1) % b.r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 3.6 || R() > (b.f?.box ?? .42)) continue;
      const u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], w = Math.min(L - .5, 2.4 + R() * 4), s = .5 * w / L + .02 + R() * Math.max(0, .96 - w / L), c = [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s], n = [u[1], -u[0]];
      if (occupied(c[0] + n[0] * 1.9, c[1] + n[1] * 1.9, b) || occupied(c[0] + n[0] * .6 + u[0] * w * .5, c[1] + n[1] * .6 + u[1] * w * .5, b)) continue;
      const y0 = base + sh * (b.l > 2 && R() < .4 ? 2 : 1), hh = Math.min(sh - .15, 2.85); if (y0 - ground(...c) < 2.4) continue;
      box(fine, c, u, w, .95, y0, y0 + hh, [hh, 1, S.WOOD, R()]); box(fine, c, u, w + .3, 1.12, y0 + hh, y0 + hh + .09, [1, 1, S.TRIM, b.k]);
      for (const e of [-.42, 0, .42]) box(fine, [c[0] + u[0] * w * e, c[1] + u[1] * w * e], u, .13, .7, y0 - .42, y0, [.4, 1, S.WOOD, .2]);
    }
    if (b.f?.pier || !hip && b.s === S.BOOM && !b.old && b.l > 1 && !b.f?.pav && !b.f?.flatr) b.r.forEach((p, i) => { const q = b.r[(i + 1) % b.r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 6) return; const u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = Math.round(L / 4.6); for (let e = 0; e <= n; e++) { const s = Math.min(L - .4, Math.max(.4, e * L / n)); box(fine, [p[0] + u[0] * s - u[1] * .55, p[1] + u[1] * s + u[0] * .55], u, .62, .62, yTop - .1, yTop + .55 + (e % 2 ? 0 : .35), [1, 1, S.TRIM, b.k]); } });
    if (!roofed && !b.f?.pav && !b.f?.flatr && size > 45 && b.s !== S.STONE && b.s !== S.MAIDEN) { // stair heads, chimneys, tanks
      const n = Math.min(7, 1 + Math.floor(size / 90)); let bx = [1e9, 1e9, -1e9, -1e9]; for (const p of b.r) bx = [Math.min(bx[0], p[0]), Math.min(bx[1], p[1]), Math.max(bx[2], p[0]), Math.max(bx[3], p[1])];
      const e = b.r[0], f = b.r[1], L = Math.hypot(f[0] - e[0], f[1] - e[1]), u = [(f[0] - e[0]) / L, (f[1] - e[1]) / L];
      for (let i = 0, k = 0; i < n && k < 30; k++) { const c = [bx[0] + R() * (bx[2] - bx[0]), bx[1] + R() * (bx[3] - bx[1])]; const kind = R(), w = kind < .3 ? 2.6 : kind < .7 ? .6 : 1.2, d = kind < .3 ? 2 : .55, hh = kind < .3 ? 2.2 : kind < .7 ? 1.5 : .8;
        if (![[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([s, t]) => { const x = c[0] + s * 2, y = c[1] + t * 2; return inPoly(x, y, b.r) && !b.o.some(h => inPoly(x, y, h)); })) continue;
        box(fine, c, u, w, d, top - .05, top + hh, [hh, 1, kind < .7 ? S.TRIM : S.ROOF, R()]); i++; }
    }
    if (b.dome && !/Şah/.test(b.n)) { const c = b.r.reduce((q, p) => [q[0] + p[0] / b.r.length, q[1] + p[1] / b.r.length], [0, 0]); let rad = 1e9; b.r.forEach((p, i) => { const q = b.r[(i + 1) % b.r.length], dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((c[0] - p[0]) * dx + (c[1] - p[1]) * dy) / (dx * dx + dy * dy || 1))); rad = Math.min(rad, Math.hypot(c[0] - p[0] - t * dx, c[1] - p[1] - t * dy)); }); rad = Math.min(4.5, Math.max(1.6, rad * .78));
      const ring = k => Array.from({ length: 20 }, (_, i) => [c[0] + Math.cos(i / 10 * Math.PI) * k, c[1] + Math.sin(i / 10 * Math.PI) * k]), t = [1, 1, S.TRIM, b.k]; band(bag, ring(rad), top, ring(rad), top + 1.1, t); let pr = rad * 1.04, py = top + 1.1;
      for (let i = 1; i <= 9; i++) { const f = i / 9, k = rad * 1.04 * Math.pow(Math.cos(f * Math.PI / 2), .82) + .01, y = top + 1.1 + rad * 1.25 * Math.sin(f * Math.PI / 2) ** 1.08; band(bag, ring(pr), py, ring(k), y, t); pr = k; py = y; } }
  }
  for (const t of tiles.values()) t.tint = null;
  fortress(city, bagAt, ground, occupied); extra?.(bagAt);
  const g = new THREE.Group(); for (const [k, b] of tiles) if (b.i.length) { const m = b.mesh(mat); if (k[0] === 'd') { m.geometry.computeBoundingSphere(); m.userData.far = 420; } g.add(m); }
  g.userData.cull = c => { for (const m of g.children) if (m.userData.far) { const s = m.geometry.boundingSphere; m.visible = s.center.distanceTo(c.position) - s.radius < m.userData.far; } }; return g;
}

export const GATES = [86.6, 98];
// round-headed merlon as in photographs of the walls: rectangle with a curved top; c middle of its outer face, d deep to the right of u
const MERLON = [[-.5, .52], [-.36, .82], [-.13, 1], [.13, 1], [.36, .82], [.5, .52]];
export function merlon(bag, c, u, w, d, y0, h, A) {
  const n = [u[1], -u[0]], q = (s, t) => [c[0] + u[0] * w * s + n[0] * d * t, c[1] + u[1] * w * s + n[1] * d * t], bk = [-n[0], 0, n[1]], fr = [n[0], 0, -n[1]];
  for (let i = 1; i < MERLON.length; i++) { const [s0, a] = MERLON[i - 1], [s1, b] = MERLON[i], ya = y0 + a * h, yb = y0 + b * h, l = Math.hypot((s1 - s0) * w, (b - a) * h), nn = [-u[0] * (b - a) * h / l, (s1 - s0) * w / l, u[1] * (b - a) * h / l];
    bag.quad(P(q(s0, 1), y0), P(q(s1, 1), y0), P(q(s1, 1), yb), P(q(s0, 1), ya), fr, s0 * w, 0, s1 * w, b * h, A, w); bag.quad(P(q(s1, 0), y0), P(q(s0, 0), y0), P(q(s0, 0), ya), P(q(s1, 0), yb), bk, s0 * w, 0, s1 * w, b * h, A, w);
    bag.quad(P(q(s0, 1), ya), P(q(s1, 1), yb), P(q(s1, 0), yb), P(q(s0, 0), ya), nn, s0 * w, 0, s1 * w, d, A, w); }
  for (const [s, k] of [[-.5, 1], [.5, 0]]) bag.quad(P(q(s, 1 - k), y0), P(q(s, k), y0), P(q(s, k), y0 + MERLON[0][1] * h), P(q(s, 1 - k), y0 + MERLON[0][1] * h), [Math.sign(s) * u[0], 0, -Math.sign(s) * u[1]], 0, 0, d, .5 * h, A, d);
}
// round towers of the north wall where OpenStreetMap maps their curve: middle, radius, height above the wall (heights read off photographs by eye)
export const TOWERS = [[-55.3, 242.5, 2, 1.6], [-29.4, 253.4, 2.2, 1.6], [-4.8, 266.5, 2.3, 1.6], [19.4, 279.8, 2.2, 1.6], [48.4, 287.6, 3, 1.9], [77.5, 286.4, 2.9, 2.9], [106.9, 286.4, 2.9, 2.9], [137.2, 286.6, 2.6, 1.9]];
function fortress(city, bagAt, ground, occupied) {
  const A = k => [9, 0, S.STONE, k]; let HT = 8.2; const HT0 = () => HT;
  const run = (a, b, o = 0) => { // merlons along an edge
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 1.5); if (!n) return; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    for (let i = 0; i < n; i++) { const s = (i + .5) * L / n, c = [a[0] + u[0] * s - u[1] * o, a[1] + u[1] * s + u[0] * o], y = ground(...c) + HT; if (TOWERS.some(t => Math.hypot(c[0] - t[0], c[1] - t[1]) < t[2] + .2)) continue; merlon(bagAt(...c), [c[0] - u[1] * .55, c[1] + u[0] * .55], u, 1, .55, y - .1, 1.15, A(.31)); } };
  const strip = (a, b, bag, u0) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, 0, (b[0] - a[0]) / L], ga = ground(...a), gb = ground(...b); // top follows the ground
    if ([a, b].every(p => p[0] > 80 && p[0] < 106 && p[1] > 284 && p[1] < 288)) { // Qoşa Qala: leave the two gateways open
      const n0 = Math.ceil(L / .25), at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let i = 0; i < n0; i++) { const p = at(i / n0), q = at((i + 1) / n0), x = (p[0] + q[0]) / 2, gp = ground(...p), gq = ground(...q), lo = GATES.some(c => Math.abs(x - c) < 2.45) ? 6.1 : -1.5; bag.quad(P(p, gp + lo), P(q, gq + lo), P(q, gq + HT), P(p, gp + HT), n, u0 + L * i / n0, lo, u0 + L * (i + 1) / n0, HT, A(.31), L / n0); } return; }
    bag.quad(P(a, ga - 1.5), P(b, gb - 1.5), P(b, gb + HT), P(a, ga + HT), n, u0, -1.5, u0 + L, HT, A(.31), L); };
  const dense = (r, close) => { const o = []; for (let i = 0; i < r.length - (close ? 0 : 1); i++) { const a = r[i], b = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } if (!close) o.push(r.at(-1)); return o; };
  const tower = (c, r = 3.4, up = 1) => { const n = 20, HT = HT0() + up - 1, g = ground(...c), ring = Array.from({ length: n }, (_, i) => [c[0] + Math.cos(i / n * 2 * Math.PI) * r, c[1] + Math.sin(i / n * 2 * Math.PI) * r]), bag = bagAt(...c); let u = 0;
    for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = (i + .5) / n * 2 * Math.PI; bag.quad(P(a, g - 2), P(b, g - 2), P(b, g + HT + 1), P(a, g + HT + 1), [Math.cos(m), 0, -Math.sin(m)], u, -2, u += L, HT + 1, A(.31), L); }
    const nm = Math.max(8, Math.round((r + .3) * 2 * Math.PI / 1.45)), R1 = r + .32, out = Array.from({ length: n }, (_, i) => [c[0] + Math.cos(i / n * 2 * Math.PI) * R1, c[1] + Math.sin(i / n * 2 * Math.PI) * R1]); band(bag, ring, g + HT + .15, out, g + HT + .4, A(.31)); band(bag, out, g + HT + .4, out, g + HT + 1, A(.31)); // the head stands out on corbels
    for (let i = 0; i < nm; i++) { const m = i / nm * 2 * Math.PI, o = [Math.cos(m), Math.sin(m)]; merlon(bag, [c[0] + o[0] * (R1 - .5), c[1] + o[1] * (R1 - .5)], [-o[1], o[0]], 1, .5, g + HT + .9, 1.2, A(.31)); }
    for (let i = 0; i < nm * 2; i++) { const m = (i + .5) / nm / 2 * 2 * Math.PI, o = [Math.cos(m), Math.sin(m)]; box(bag, [c[0] + o[0] * (r - .05), c[1] + o[1] * (r - .05)], [-o[1], o[0]], .24, .34, g + HT - .35, g + HT + .3, A(.31)); }
    bag.flat(out, out.slice(2).map((_, i) => [0, i + 1, i + 2]), g + HT + .9, [1, 1, S.ROOF, .4]); };
  for (const [x, y, r, up] of TOWERS) tower([x, y], r, up);
  for (const w of city.walls) {
    HT = w.h || 8.2;
    if (w.ring) { const r = dense(w.ring, true); let u = 0; r.forEach((a, i) => { const b = r[(i + 1) % r.length]; strip(a, b, bagAt(...a), u); u += Math.hypot(b[0] - a[0], b[1] - a[1]); });
      bagAt(...r[0]).flat(r, THREE.ShapeUtils.triangulateShape(r.map(q => new THREE.Vector2(...q)), []), q => ground(...q) + HT, [1, 1, S.ROOF, .4]);
      w.ring.forEach((a, i) => { const b = w.ring[(i + 1) % w.ring.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 1.7 && (b[0] - a[0]) < 0 || L > 1.7 && m[1] > 1e9) run(a, b); });
    } else { const c = dense(w.line, false), T = w.plain ? .5 : 1.3; let u = 0, since = 20;
      for (let i = 0; i < c.length - 1; i++) { const a = c[i], b = c[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], q = (p, s) => [p[0] + n[0] * s * T, p[1] + n[1] * s * T], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (!w.plain && [a, m, b].some(p => occupied(...p) || occupied(...q(p, 1.3)) || occupied(...q(p, -1.3)))) { since = 30; u += L; continue; }
        const nb = c[i + 2] || b, nl = Math.hypot(nb[0] - b[0], nb[1] - b[1]) || 1, n2 = nb === b ? n : [(nb[1] - b[1]) / nl, -(nb[0] - b[0]) / nl], q2 = s => [b[0] + n2[0] * s * T, b[1] + n2[1] * s * T], bag = bagAt(...a);
        const r = [q(a, 1), q2(1), q2(-1), q(a, -1)]; strip(r[0], r[1], bag, u); strip(r[2], r[3], bag, u); strip(r[1], r[2], bag, u); strip(r[3], r[0], bag, u);
        bag.flat(r, [[0, 1, 2], [0, 2, 3]], p => ground(...p) + HT, [1, 1, S.ROOF, .4]); u += L; if (w.plain) continue; run(r[0], r[1]); since += L; if (since > 36) { tower(q(a, .8)); since = 0; } }
    }
  }
}

export function makeQuay(city, mat) { // sea wall along the boulevard
  const bag = new Bag(), top = -25.6; let u = 0;
  for (const r0 of city.piers || []) { const r = area(r0) < 0 ? [...r0].reverse() : r0, y = -25.9, o = offset(r, .12), A = [1, 1, S.TRIM, .3]; band(bag, r, -34, r, y - .35, A); band(bag, o, y - .35, o, y, A); bag.flat(o, THREE.ShapeUtils.triangulateShape(o.map(q => new THREE.Vector2(...q)), []), y, [1, 1, S.ROOF, .62, 168, 158, 142, 0]); }
  for (const c of [city.coast]) 
  for (let i = 1; i < c.length; i++) { const a = c[i - 1], b = c[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], q = p => [p[0] - n[0] * .7, p[1] - n[1] * .7], A = [1, 1, S.TRIM, .3];
    bag.quad(P(a, -34), P(b, -34), P(b, top), P(a, top), [n[0], 0, -n[1]], u, 0, u + L, 8, A, L); bag.quad(P(a, top), P(b, top), P(q(b), top), P(q(a), top), [0, 1, 0], u, 0, u + L, .7, A, L); bag.quad(P(q(b), -27), P(q(a), -27), P(q(a), top), P(q(b), top), [-n[0], 0, n[1]], u, 0, u + L, 1.4, A, L); u += L; }
  if (city.slope) boulevardEdge(bag, city);
  const m = bag.mesh(mat); m.castShadow = false; return m;
}
// where photographs show the parapet: along the walk from the yacht harbour to the old pier
export const walkLine = city => { const near = (p, x, y) => Math.hypot(p[0] - x, p[1] - y) < 1.5, c = city.coast, a = c.findIndex(p => near(p, 200.6, -376.9)), b = c.findIndex(p => near(p, 330.9, -170.3)), w = city.slope.map(p => p.slice(0, 2)), e = c.findIndex(p => near(p, 750.1, 184.4)), f = c.findIndex(p => near(p, 1149.6, 361.4)); return a < 0 || e < 0 ? [] : [[...c.slice(a, b), ...w], c.slice(e, f + 1)]; };


// Parapet: a low stone wall with piers every 5.6 m and three steel rails between them; below it two shallow steps and a rough stone slope.
function boulevardEdge(bag, city) {
  const C = (hex, p = 128) => { const n = parseInt(hex, 16); return [1, 1, S.DOME, .4, n >> 16, n >> 8 & 255, n & 255, p]; }, W = C('d9cfbd'), cap = C('e6dfd0'), steel = C('a9aeb0'), rough = C('b3a792', 0), edge = C('9c917d'), top = -25.62;
  const rail = (p, q, y) => { const a = new THREE.Vector3(p[0], y, -p[1]), b = new THREE.Vector3(q[0], y, -q[1]), d = b.clone().sub(a), L = d.length(); bag.solid(new THREE.CylinderGeometry(.032, .032, L, 5, 1, true), new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), steel); };
  for (const l of walkLine(city)) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = Math.max(1, Math.round(L / 5.6)), at = s => [a[0] + u[0] * s - u[1] * .55, a[1] + u[1] * s + u[0] * .55];
    box(bag, at(L / 2), u, L, .36, top - .5, top + .42, W); for (let k = 0; k < n; k++) { const s = L * (k + .5) / n, c = at(s), o = [c[0] - u[1] * .12, c[1] + u[0] * .12]; box(bag, o, u, .62, .6, top - .5, top + 1.02, W); box(bag, [o[0] - u[1] * .05, o[1] + u[0] * .05], u, .72, .7, top + 1.02, top + 1.14, cap); }
    for (const h of [.58, .76, .94]) rail([at(0)[0] + u[1] * .18, at(0)[1] - u[0] * .18], [at(L)[0] + u[1] * .18, at(L)[1] - u[0] * .18], top + h); }
  const G = city.slope, prof = [[0, -26.55], [.12, -26.55], [.121, -26.75], [.24, -26.78], [.241, -26.98], [1, -27.75]], q = (g, t) => [g[0] + (g[2] - g[0]) * t, g[1] + (g[3] - g[1]) * t];
  for (let i = 1; i < G.length; i++) for (let k = 1; k < prof.length; k++) { const [t0, y0] = prof[k - 1], [t1, y1] = prof[k], a = q(G[i - 1], t0), b = q(G[i], t0), c = q(G[i], t1), d = q(G[i - 1], t1), e1 = new THREE.Vector3(c[0] - d[0], 0, d[1] - c[1]), e2 = new THREE.Vector3(a[0] - d[0], y0 - y1, d[1] - a[1]), nn = e1.cross(e2).normalize(), L = Math.hypot(b[0] - a[0], b[1] - a[1]); bag.quad(P(d, y1), P(c, y1), P(b, y0), P(a, y0), nn.toArray(), 0, 0, L, 9 * (t1 - t0), t1 - t0 < .01 ? edge : rough, L); }
}
