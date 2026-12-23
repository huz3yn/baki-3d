// The seafront west of the Carpet Museum, rebuilt from photographs: Baku Sports Palace (eventoffice.info picture),
// the dark-glass office block and the long house under a green metal roof (alamy 2YEW219, seen from the Upland park).
// Footprints and heights are the measured ones; the sea sides of the last two are not on any photo and stay plain.
import * as THREE from 'three';
import { band, box, offset } from './buildings.js';
import { S } from './facade.js';
import { flat, basis, windowed } from './landmarks.js';
import { PANE, civicC as C, civicEdge as edge, civicOn as on, civicPost as post, civicSlab as slab } from './civic.js';

export function sport(bag, b, ground) { // two glazed floors behind upright fins, above them a deep overhanging band of folded, perforated panels
  const r = b.r, y = b.t, top = y + b.h, mid = y + 11.2, W = C('e6e2d8'), W2 = C('efece4'), hole = C('a9a8a2'), g = b.g - 1.5;
  band(bag, r, g, r, mid, W); const out = offset(r, 1.5), up = offset(r, .5); flat(bag, [...out].reverse(), mid, W); band(bag, out, mid, up, top, W2); flat(bag, up, top, C('f1efe9')); const pit = offset(r, -1.2); band(bag, [...pit].reverse(), top - .1, [...pit].reverse(), top + .02, W);
  r.forEach((_, i) => { const e = edge(r, i), n = Math.round((e.L - 13) / 4.1), s0 = (e.L - n * 4.1) / 2, y0 = Math.max(y + 3.2, b.g + 3.6);
    for (let k = 0; k <= n; k++) { const s = s0 + k * 4.1; box(bag, on(e, s, 0), e.u, .75, 1.45, y0 - (e.L < 70 ? 9 : .4), mid, W2); if (k === n) break; for (const [a, h] of [[y0, 2.9], [y0 + 3.9, 3]]) { box(bag, on(e, s + 2.05, 0), e.u, 2.5, .08, a, a + h, PANE); box(bag, on(e, s + 2.05, 0), e.u, .09, .16, a, a + h, W); } }
    // corner loggias: two rounded balconies over a glazed ground floor
    for (const s of [s0 / 2, e.L - s0 / 2]) { const w = s0 - 1.6; for (const a of [y0, y0 + 3.9]) { box(bag, on(e, s, 0), e.u, w, .1, a + 1.2, a + 3.3, PANE); box(bag, on(e, s, 0), e.u, w + 1, 1.5, a - .3, a + 1.1, W2); } }
    // folded panels: a row of peaks, the perforated faces read as grey
    const m = Math.max(3, Math.round(e.L / 13)), step = e.L / m, tilt = (h, d) => d + 1.5 - h / (top - mid); for (let k = 0; k < m; k++) for (const [pts, d, A] of [[[[0, .4], [step * .52, .4], [step * .3, 7.4]], .05, hole], [[[step * .45, .3], [step, .3], [step * .82, 4.8]], .08, C('c9c8c1')]]) { const q = pts.map(([s, h]) => { const p = on(e, k * step + s, tilt(h, d)); return [p[0], mid + h, -p[1]]; }), a = new THREE.Vector3(...q[1]).sub(new THREE.Vector3(...q[0])), c = new THREE.Vector3(...q[2]).sub(new THREE.Vector3(...q[0])), nn = a.cross(c).normalize(); bag.quad(q[0], q[1], q[2], q[2], nn.toArray(), 0, 0, step, 7, A, step); } });
  // ribs of the long flat roof
  { const e = edge(r, 0), f = edge(r, 1); for (let k = 1; k < 24; k++) { const c = on(e, k * e.L / 24, -f.L / 2); box(bag, c, f.u, f.L - 3, .9, top - .2, top + .55, C('dedbd3')); } }
}

export function office(bag, b, ground) { // ten storeys: pale stone frame round dark glass, eight white columns across the lower half, a shallow curved crown
  const r = b.r, y = Math.min(b.t, b.g) + .1, top = b.t + b.h, st = C('d9d3c5'), wh = C('ece8de'), dark = C('2a2d31'), fl = (top - y) / 10;
  band(bag, r, y - 2, r, top, st); flat(bag, r, top, C('b9b5aa')); slab(bag, r, .5, top - .7, top + .1, wh);
  r.forEach((_, i) => { const e = edge(r, i); if (e.L < 20) { for (let k = 0; k < 10; k++) for (let s = 1.6; s < e.L - 1; s += 2.8) box(bag, on(e, s, 0), e.u, 1.2, .08, y + k * fl + 1, y + k * fl + 2.7, PANE); return; }
    const m = e.L / 2, w = e.L - 6; box(bag, on(e, m, 0), e.u, w, .2, y, top - 1.6, dark); for (let k = 0; k < 10; k++) for (let j = 0; j < 14; j++) box(bag, on(e, 3 + (j + .5) * w / 14, .2), e.u, w / 14 - .25, .06, y + k * fl + .35, Math.min(top - 1.8, y + k * fl + fl - .15), PANE);
    for (let j = 0; j < 8; j++) { const c = on(e, 3 + (j + .5) * w / 8, .95); post(bag, c, y, y + fl * 5 - .5, .55, .5, wh, 14); box(bag, c, e.u, 1.5, .7, y + fl * 5 - .9, y + fl * 5 - .3, wh); } box(bag, on(e, m, 0), e.u, w + .4, 1.8, y + fl * 5 - .4, y + fl * 5 + .6, wh);
    for (const s of [3 + w / 4, m, 3 + w * 3 / 4]) box(bag, on(e, s, .2), e.u, .5, .35, y + fl * 5 + .6, top - 1.6, st); });
  const e = edge(r, 0), d = edge(r, 1).L, N = 14; for (let k = 0; k < N; k++) { const h = s => 3 * Math.cos((s - .5) * 2.7); box(bag, on(e, (k + .5) * e.L / N, -1), e.u, e.L / N + .02, -(d - 2), top, top + Math.max(.4, h((k + .5) / N)), k % 13 ? wh : st); }
}

export function longhouse(bag, b, ground) { // two tall floors, white walls, hipped roof of green standing-seam metal
  const r = b.r, y = b.t, top = y + b.h, eave = top - 4.2, wall = [eave - y, 2, S.BOOM, b.k, 226, 221, 208, 128 | 16], G = C('7fc4a8'), G2 = C('6fb296');
  windowed(bag, r, y, b.g - 2, eave, wall, ground); const o = offset(r, .9), k = offset(r, -7.6); flat(bag, [...o].reverse(), eave - .1, C('d9d5c9')); band(bag, o, eave - .1, o, eave + .3, C('d9d5c9')); band(bag, o, eave + .3, k, top, G); flat(bag, k, top, G2);
  o.forEach((_, i) => { const e = edge(o, i), n = Math.floor(e.L / 1.6), L = Math.hypot(8.5, 4); for (let j = 1; j < n; j++) { const s = j * e.L / n, t = Math.min(1, s / 8.5, (e.L - s) / 8.5), c = on(e, s, -4.25 * t), a = Math.atan2(top - eave - .3, 8.5); bag.solid(new THREE.BoxGeometry(.09, .12, L * t).rotateX(a), basis(c, e.u, eave + .36 + (top - eave - .3) / 2 * t), G2); } });
}
