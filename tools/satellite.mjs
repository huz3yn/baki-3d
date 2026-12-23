// What the aerial sources add to the map: roof colours, green cover, every tree crown with its height, the shoreline cut and the piers.
// Inputs: data/satellite.json (Sentinel-2, 10 m), data/canopy.json (tree tops from the Meta/WRI 1 m canopy height map), data/coast.json (OpenStreetMap).
import pc from 'polygon-clipping';
import * as THREE from 'three';
import { ALLEY, STAIRS, SEFERLI, alley } from '../src/zone.js';
const dec = s => new Uint8Array(Buffer.from(s, 'base64'));

export function satellite(data, { J, inside, area, cen, box, r1, inZone, ids }) {
  const S = J('satellite.json'), C = { ...J('coast.json'), coast: data.coast }, n = S.n, ch = { r: dec(S.r), g: dec(S.g), b: dec(S.b), v: dec(S.ndvi) };
  // the picture was taken with the race paddock still standing: give the square under it the colour of its paving
  { const Q = [[1402.34, 716.97], [1412.82, 693.04], [1662.58, 802.55], [1652.09, 826.47]], far = p => { if (inside(p, Q)) return 0; let m = 1e9; Q.forEach((a, i) => { const b = Q[(i + 1) % 4], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)); }); return m; }, hit = [], near = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = S.x0 + (i + .5) * S.cell, y = S.y1 - (j + .5) * S.cell; if (x < 1340 || x > 1720 || y < 640 || y > 880) continue; const d = far([x, y]), k = j * n + i, l = ch.r[k] * .35 + ch.g[k] * .5 + ch.b[k] * .15; if (d < 45 && l > 150 || d < 12) hit.push(k); else if (d < 60 && ch.v[k] / 255 < .2 && l < 140) near.push(k); }
    for (const c of 'rgb') { const v = near.map(k => ch[c][k]).sort((a, b) => a - b)[near.length >> 1]; hit.forEach((k, i) => { ch[c][k] = v + (i * 7 % 5) - 2; }); S[c] = Buffer.from(ch[c]).toString('base64'); } console.log('paddock pixels replaced', hit.length, 'from', near.length); }
  const px = (x, y) => { const i = Math.floor((x - S.x0) / S.cell), j = Math.floor((S.y1 - y) / S.cell); return i < 0 || j < 0 || i >= n || j >= n ? -1 : j * n + i; };
  const soft = (a, x, y) => { const fx = (x - S.x0) / S.cell - .5, fy = (S.y1 - y) / S.cell - .5, i = Math.max(0, Math.min(n - 2, Math.floor(fx))), j = Math.max(0, Math.min(n - 2, Math.floor(fy))), u = Math.max(0, Math.min(1, fx - i)), v = Math.max(0, Math.min(1, fy - j)), k = j * n + i; return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + n] * (1 - u) + a[k + n + 1] * u) * v; };
  const ndvi = (x, y) => soft(ch.v, x, y) / 255;

  // --- roofs: mean colour of the pixels under the footprint, purest pixels first
  const kinds = {}; let roofs = 0;
  for (const b of data.buildings) {
    const A = Math.abs(area(b.r)), bb = box(b.r), s = [0, 0, 0]; let w = 0, veg = 0; const step = Math.max(2, Math.min(5, Math.sqrt(A) / 5));
    for (let x = bb[0] + step / 2; x < bb[2]; x += step) for (let y = bb[1] + step / 2; y < bb[3]; y += step) { if (!inside([x, y], b.r) || b.o.some(h => inside([x, y], h))) continue; const k = px(x, y); if (k < 0) continue; const e = A > 700 ? 1 : 1 + .6 * (ch.g[k] / 255); s[0] += ch.r[k] * e; s[1] += ch.g[k] * e; s[2] += ch.b[k] * e; veg += ch.v[k] / 255 * e; w += e; }
    if (!w) continue; let c = s.map(v => v / w); veg /= w; if (veg > .3 && A < 900) continue; // a crown hangs over it
    const lum = c[0] * .35 + c[1] * .5 + c[2] * .15, red = c[0] / c[1], blue = c[2] / c[1], sat = red > 1.13 && red > blue + .35 ? 1.95 : A > 700 ? 1.35 : 1.7;
    c = c.map(v => lum + (v - lum) * sat); const j = 1 + (b.k * 37.7 % 1 - .5) * (A > 700 ? .08 : .26); c = c.map(v => Math.max(38, Math.min(238, Math.round(v * j * 1.04))));
    b.rc = c.map(v => v.toString(16).padStart(2, '0')).join(''); const kind = lum > 158 ? 'white' : red > 1.13 ? 'red' : blue > 1.04 && red < .98 ? 'metal' : lum < 88 ? 'dark' : 'plain'; if (kind !== 'plain') b.rk = kind[0]; kinds[kind] = (kinds[kind] || 0) + 1; roofs++;
  }

  // --- shoreline: ground triangles are cut along the mapped coast once, here, instead of in the shader
  const T = data.terrain, land = [[-9000, C.coast[0][1] - 3000], [C.coast[0][0], C.coast[0][1] - 3000], ...C.coast, [2600, 9000], [-9000, 9000]], bbC = C.coast.map((p, i) => i && [Math.min(p[0], C.coast[i - 1][0]), Math.min(p[1], C.coast[i - 1][1]), Math.max(p[0], C.coast[i - 1][0]), Math.max(p[1], C.coast[i - 1][1])]).filter(Boolean);
  const gone = [], cut = {}; for (let j = 0; j < T.n - 1; j++) for (let i = 0; i < T.n - 1; i++) { const x = T.x + i * T.cell, y = T.y + j * T.cell, e = T.cell; const k = j * T.n + i;
    if (!bbC.some(q => q[0] < x + e && q[2] > x && q[1] < y + e && q[3] > y)) { if (!inside([x + e / 2, y + e / 2], land)) gone.push(k); continue; }
    const tri = []; for (const t of [[[x, y], [x + e, y], [x, y + e]], [[x + e, y], [x + e, y + e], [x, y + e]]]) for (const p of pc.intersection([t], [land])) { const o = p[0].slice(0, -1), h = p.slice(1).map(q => q.slice(0, -1)), all = [...o, ...h.flat()]; if (area(o) < 0) o.reverse(); const V = q => new THREE.Vector2(...q); for (const f of THREE.ShapeUtils.triangulateShape(o.map(V), h.map(q => q.map(V)))) tri.push(f.map(m => (h.length ? all : o)[m].map(r1))); }
    cut[k] = tri.flat(2); }

  // satellite outlines out on the water that stand on no pier are boats
  { const near = (c, r) => inside(c, r) || r.some((_, i) => { const a = r[i], b = r[(i + 1) % r.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(c[0] - a[0] - dx * t, c[1] - a[1] - dy * t) < 3; }), n0 = data.buildings.length, shift = new Map(); let k = 0; const keep = data.buildings.filter((b, i) => { const c = cen(b.r), ok = b.n || b.f && !b.f.est || inside(c, land) || C.piers.some(p => near(c, p)); if (ok) shift.set(i, k++); return ok; }); data.buildings.splice(0, n0, ...keep); data.street.shops = data.street.shops.filter(s => shift.has(s[8])).map(s => { s[8] = shift.get(s[8]); return s; }); console.log('boats removed', n0 - keep.length); }

  for (const r of data.roads) if (r.c && r.k === 'service' && r.p.some(p => C.piers.some(q => inside(p, q)))) { delete r.c; r.k = 'footway'; } // the way out to the yacht club is for walking

  // --- trees: measured crowns first, then mapped single trees and rows, then young planting the height map is too old to show
  const cars = data.roads.filter(r => r.c), B = data.buildings.map(b => ({ b, bb: box(b.r) })), cell = new Map(), key = (x, y) => Math.floor(x / 40) + ',' + Math.floor(y / 40), put = (q, v) => { for (let x = Math.floor(q[0] / 40); x <= Math.floor(q[2] / 40); x++) for (let y = Math.floor(q[1] / 40); y <= Math.floor(q[3] / 40); y++) { const k = x + ',' + y; (cell.get(k) || cell.set(k, []).get(k)).push(v); } };
  for (const q of B) put(q.bb, { r: q.b.r, bb: q.bb }); for (const r of cars) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], m = r.w / 2 + 3; put([Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m, Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m], { a, b, w: r.w / 2 }); }
  const kept = [], grid = new Map(), gk = (x, y) => Math.floor(x / 6) + ',' + Math.floor(y / 6), close = (x, y, d) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const t of grid.get(gk(x + i * 6, y + j * 6)) || []) if (Math.hypot(t[0] - x, t[1] - y) < d) return true; return false; };
  const stat = { crowns: 0, groves: 0, mapped: 0, young: 0, gone: 0, roof: 0, moved: 0 }, court = (x, y) => Math.abs((x - 119) * .796 + (y - 16.5) * .605) < 17 && Math.abs((y - 16.5) * .796 - (x - 119) * .605) < 11;
  const plant = (x, y, h, d, kind, extra) => { for (let pass = 0; pass < 2; pass++) for (const q of cell.get(key(x, y)) || []) if (q.a) { const dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1], t = Math.max(0, Math.min(1, ((x - q.a[0]) * dx + (y - q.a[1]) * dy) / (dx * dx + dy * dy || 1))), ex = x - q.a[0] - dx * t, ey = y - q.a[1] - dy * t, L = Math.hypot(ex, ey), want = q.w + .95; if (L < want) { if (pass) { stat.gone++; return; } const u = L > .05 ? [ex / L, ey / L] : [-dy / (Math.hypot(dx, dy) || 1), dx / (Math.hypot(dx, dy) || 1)]; x += u[0] * (want + .05 - L); y += u[1] * (want + .05 - L); stat.moved++; } }
    if ((cell.get(key(x, y)) || []).some(q => q.r && x > q.bb[0] && x < q.bb[2] && y > q.bb[1] && y < q.bb[3] && inside([x, y], q.r))) { stat.roof++; return; }
    if (court(x, y) || !inside([x, y], land) || close(x, y, d) || data.street.monuments.some(m => Math.hypot(m[1] - x, m[2] - y) < 4.5) || data.street.signs.some(s => Math.hypot(s[1] - x, s[2] - y) < .8)) return;
    const t = [r1(x), r1(y), extra ?? r1(h)]; kept.push(t); const k = gk(x, y); (grid.get(k) || grid.set(k, []).get(k)).push(t); stat[kind]++; };
  for (const [x, y, h] of [...J('canopy.json')].sort((a, b) => b[2] - a[2])) { if (ndvi(x, y) < .12) { stat.gone++; continue; } plant(x, y, Math.min(24, Math.max(3.2, h)), 2.6 + Math.min(2.2, h * .12), 'crowns'); }
  for (const [x, y, h] of J('groves.json')) if (ndvi(x, y) >= .12) plant(x, y, Math.min(24, Math.max(3.4, h)), 3.1 + Math.min(1.6, h * .1), 'groves'); // fills the groves to their measured outline
  for (const t of [...data.trees, ...C.trees]) if (Math.hypot(t[0], t[1]) < 1500) plant(t[0], t[1], 6.5, 3.4, 'mapped', t[2]); // a trailing 1 marks a cypress
  let s = 4242; const R = () => (s = s * 16807 % 2147483647) / 2147483647, LAWN = [[-74, -714, -36, -640], [-40, -686, 112, -636]]; // open grass round the Carpet Museum, as photographed
  const E = J('evergreen.json'), ev = dec(E.v), winter = (x, y) => soft(ev, x, y) / 255, STRIP = [[-60, -760], [200, -760], [200, -420], [330, -200], [640, 170], [900, 330], [1300, 460], [1260, 720], [860, 560], [560, 330], [330, 190], [200, 60], [180, -120], [60, -340], [20, -420], [-60, -640]];
  // boulevard beds that are green in winter but newer than the canopy map: planted close, as the photographs show
  for (const a of data.areas) if (a.k === 'park' && inside(cen(a.p), STRIP)) { const b = box(a.p), N = (b[2] - b[0]) * (b[3] - b[1]) / 9; for (let i = 0; i < Math.min(N, 2500); i++) { const x = b[0] + R() * (b[2] - b[0]), y = b[1] + R() * (b[3] - b[1]), w = winter(x, y); if (w > .3 && inside([x, y], a.p) && !LAWN.some(q => x > q[0] && y > q[1] && x < q[2] && y < q[3])) plant(x, y, 4.6 + R() * 3.4, 4.3, 'young'); } }
  for (const a of data.areas) if (a.k === 'park') { const b = box(a.p), N = (b[2] - b[0]) * (b[3] - b[1]) / (a.d || 90); for (let i = 0; i < Math.min(N, 900); i++) { const x = b[0] + R() * (b[2] - b[0]), y = b[1] + R() * (b[3] - b[1]); if (Math.hypot(x, y) < 1500 && inside([x, y], a.p) && ndvi(x, y) > (a.d ? .2 : .3) && !LAWN.some(q => x > q[0] && y > q[1] && x < q[2] && y < q[3])) plant(x, y, 3.8 + R() * 2.6, a.d ? 6 : 7.5, 'young'); } }

  // the upper alley of the boulevard stays clear between two rows of plane trees; evergreens keep to the beds, paths are free
  { const beds = data.areas.filter(a => a.k === 'park' && inside(cen(a.p), STRIP)).map(a => a.p), ways = data.roads.filter(r => !r.c && r.p.some(p => inside(p, STRIP))), near = (t, r) => r.p.some((b, i) => { if (!i) return false; const a = r.p[i - 1], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((t[0] - a[0]) * dx + (t[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(t[0] - a[0] - dx * u, t[1] - a[1] - dy * u) < 1.9; }), n0 = kept.length;
    for (let i = kept.length - 1; i >= 0; i--) { const t = kept[i]; if (!inside(t, STRIP)) continue; const m = alley(t[0], t[1]), bed = beds.some(b => inside(t, b)); if (Math.abs(m) < 7.4 || !bed && ways.some(r => near(t, r)) || data.water.some(w => inside(t, w))) { kept.splice(i, 1); const q = grid.get(gk(t[0], t[1])); if (q) q.splice(q.indexOf(t), 1); } else if (!bed) t.leafy = 1; }
    const n1 = kept.length; let d = 0; for (let i = 1; i < ALLEY.length; i++) { const a = ALLEY[i - 1], b = ALLEY[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let k = 0; k < l; k++, d++) for (const [e, f] of [[-5.1, 0], [5.6, 5]]) if (d % 10 === f) { const x = a[0] + u[0] * k - u[1] * e, y = a[1] + u[1] * k + u[0] * e; if (STAIRS.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + 2) || data.water.some(w => inside([x, y], w))) continue; plant(x, y, 8 + R() * 4, 3, 'mapped'); kept.at(-1).leafy = 1; } } console.log('alley: cleared', n0 - n1, 'planes', kept.length - n1); }

  // İslam Səfərli street: the old trees went with the 2025 works; young evergreens stand in the new beds
  { const off = t => { let m = 99; for (let i = 1; i < SEFERLI.length; i++) { const a = SEFERLI[i - 1], b = SEFERLI[i], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((t[0] - a[0]) * dx + (t[1] - a[1]) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(t[0] - a[0] - dx * u, t[1] - a[1] - dy * u)); } return m; };
    for (let i = kept.length - 1; i >= 0; i--) if (off(kept[i]) < 6) { const t = kept[i]; kept.splice(i, 1); const q = grid.get(gk(t[0], t[1])); if (q) q.splice(q.indexOf(t), 1); }
    for (const [x, y, a] of data.beds || []) for (const t of [-2.6, 2.6]) { const n = kept.length; plant(x + Math.cos(a) * t, y + Math.sin(a) * t, 4.2 + R() * 1.2, 1, 'mapped'); if (kept.length > n) kept.at(-1).ever = 1; } }

  // --- species: crowns green on both winter dates are evergreen; neighbours in one patch are the same kind. 1 pine, 2 cypress, 3 round evergreen
  const tally = [0, 0, 0, 0], h2 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (const t of kept) { const w = winter(t[0], t[1]), p = Math.max(0, Math.min(.92, (w - .2) / .2)), q = h2(Math.floor(t[0] / 13), Math.floor(t[1] / 13)) * .7 + h2(t[0], t[1]) * .3, m = h2(Math.floor(t[0] / 17) + 9, Math.floor(t[1] / 17)); const k = t[2] === 1 ? 2 : t.leafy ? 0 : t.ever ? 3 : .15 + q * .7 < p ? m < .6 ? 1 : m < .82 ? 2 : 3 : 0; if (k) t.push(k); tally[k]++; }
  console.log('species: leafy, pine, cypress, round evergreen', tally.join(' '));

  // --- lawns drawn in OpenStreetMap that the first extract missed
  const have = data.areas.map(a => cen(a.p)), extra = C.grass.filter(p => { const c = cen(p); return Math.hypot(...c) < 1700 && Math.abs(area(p)) > 25 && !have.some(h => Math.hypot(h[0] - c[0], h[1] - c[1]) < 2); }).map(p => ({ k: 'park', p }));
  console.log({ roofs, kinds, trees: stat, total: kept.length, lawns: extra.length, coastCells: Object.keys(cut).length, sea: gone.length });
  return { trees: kept, areas: [...data.areas, ...extra], piers: C.piers, shore: { gone, cut }, sat: { n, half: 2000, r: S.r, g: S.g, b: S.b, v: S.ndvi } };
}
