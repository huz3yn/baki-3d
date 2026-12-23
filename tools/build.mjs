// Merge city-3d output, the building atlas and terrain into public/city.json.
import { SEFERLI } from '../src/zone.js';
import fs from 'node:fs';
import pc from 'polygon-clipping';
import { dress } from './dress.mjs';
import { satellite } from './satellite.mjs';
import { shoreline } from './shore.mjs';
import { measureWidths, shiftLine } from './widths.mjs';
import { near as inZone, xy as fromStreet, st as toStreet, strip } from '../src/zone.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const city = J('city/city.json'), gba = J('gba.json'), T = J('terrain.json');
const r1 = v => Math.round(v * 100) / 100;

// --- terrain, interpolated on the same triangles the mesh uses
const tz = (x, y) => {
  const fx = Math.min(T.cols - 1.001, Math.max(0, (x - T.min_x) / T.cell_m)), fy = Math.min(T.rows - 1.001, Math.max(0, (y - T.min_y) / T.cell_m));
  const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, E = T.elevations;
  const a = E[j][i], b = E[j][i + 1], c = E[j + 1][i], d = E[j + 1][i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
};
const area = r => { let s = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };
const cen = r => { let x = 0, y = 0; for (const p of r) { x += p[0]; y += p[1]; } return [x / r.length, y / r.length]; };
const inside = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const box = r => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of r) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return [a, b, c, d]; };
const hit = (p, q, m = 0) => p[0] < q[2] + m && q[0] < p[2] + m && p[1] < q[3] + m && q[1] < p[3] + m;
const clean = r => { // drop near-duplicate and collinear corners, force CCW
  let o = r.filter((p, i) => { const q = r[(i + 1) % r.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.35; });
  o = o.filter((p, i) => { const a = o[(i + o.length - 1) % o.length], b = o[(i + 1) % o.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l > 0.12; });
  if (o.length < 3) return null; if (area(o) < 0) o.reverse(); return o.map(p => [r1(p[0]), r1(p[1])]);
};
const seed = n => { let h = 2166136261; for (const c of String(n)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 9973) / 9973; };

const OLD = [[-85, 235], [0, 265], [60, 290], [165, 285], [212, 200], [232, 50], [216, -55], [48, -206], [22, -230], [-30, -250], [-110, -270], [-150, -275], [-215, -235], [-245, -170], [-265, -60], [-270, 0], [-245, 100], [-185, 125], [-130, 185]];
const NORTH_WALL = [1502989778, 1502989779];
const FLAME = { 253081850: 182, 253081914: 165, 253082095: 161 };

const byId = new Map(gba.filter(b => b.src === 'osm').map(b => [b.id, b]));
const out = [], walls = [];
const ids = new Map();
const add = (id, ring, holes, h, o = {}) => {
  ring = clean(ring); if (!ring || area(ring) < 9) return;
  let lo = 1e9, hi = -1e9; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; for (let k = 0; k < 1; k += 0.25) { const z = tz(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k); lo = Math.min(lo, z); hi = Math.max(hi, z); } }
  const c = cen(ring), s = seed(id), old = inside(c, OLD);
  let style = o.style ?? (old ? (h > 15 ? 1 : 0) : h > 34 ? 2 : s < 0.72 ? 1 : 2);
  const sh = [3.25, 4.1, 3.15, 5, 3.6, 3.2][style] || 3.3;
  let lv = o.lv ? Math.max(1, o.lv) : Math.max(1, Math.round((h - 0.6) / sh));
  if (o.b) lv = o.lv || lv; else if (h / lv < 2.6) lv = Math.max(1, Math.floor(h / 2.9));
  // walls start at the lowest ground under the ring; floors are counted from the highest
  out.push({ r: ring, o: (holes || []).map(clean).filter(Boolean), g: r1(lo), t: r1(hi), h: r1(h), l: lv, s: style, k: r1(s), old: old ? 1 : 0, ...(o.n ? { n: o.n } : {}), ...(o.dome ? { dome: 1 } : {}), ...(o.b ? { b: o.b } : {}), ...(o.f ? { f: o.f } : {}) }); ids.set(out.at(-1), String(id));
};

// Satellite outlines merge whole blocks into one shape. Cut them into house-sized parcels.
const parcels = (ring, id, n = 0, lim = 210) => {
  const A = Math.abs(area(ring)); if (A < lim || n > 6) return [ring];
  let best = 0, ux = 1, uy = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > best) { best = l; ux = (q[0] - p[0]) / l; uy = (q[1] - p[1]) / l; } });
  const ext = (x, y) => { const v = ring.map(p => p[0] * x + p[1] * y); return [Math.min(...v), Math.max(...v)]; };
  let a = ext(ux, uy), b = ext(-uy, ux); if (b[1] - b[0] > a[1] - a[0]) { [ux, uy] = [-uy, ux]; a = b; }
  const m = a[0] + (a[1] - a[0]) * (.42 + .16 * seed(id + n + Math.round(ring[0][0]))), B = 400, half = s => [[ux * m - uy * B, uy * m + ux * B], [ux * m + uy * B, uy * m - ux * B], [ux * (m + s * B) + uy * B, uy * (m + s * B) - ux * B], [ux * (m + s * B) - uy * B, uy * (m + s * B) + ux * B]];
  try { return [1, -1].flatMap(s => pc.intersection([ring], [half(s)]).flatMap(p => parcels(p[0].slice(0, -1), id + s, n + 1, lim))); } catch { return [ring]; }
};
const osm = city.buildings.filter(b => !b.has_parts || b.id === 152190848 || b.id === 299418016);
for (const b of osm) {
  if (b.id === 153520484 || b.id === 299418016 || b.id === 418164347) continue; // metro pyramid and Maiden Tower are modelled in landmarks.js
  if (NORTH_WALL.includes(b.id)) { walls.push({ ring: clean(b.footprint) }); continue; }
  const g = byId.get(String(b.id));
  let h = b.height, lv = b.levels_known ? b.levels : 0;
  if (g) { const e = g.h; if (!b.levels_known) h = Math.max(3.4, e); else if (e / h > 0.8 && e / h < 1.7) h = e; }
  const n = b.name, o = { lv, n };
  if (/Qız Qalası/.test(n) || b.id === 418164347) { o.style = 8; h = b.id === 418164347 ? 29.5 : 28.6; }
  else if (/Şirvanşah|Divanxana|türbə|Multani|Caravanserai|Hamam|Bath|Xan/i.test(n) || b.type === 'mosque' || b.id === 1311487151) o.style = 3;
  if (/Divanxana|ailə türbəsi|Şah məscidi|Cümə Məscidi/.test(n)) o.dome = 1;
  if (b.id === 152190848 || [299176531, 299176530, 370817747].includes(b.id)) { o.b = 'phil'; o.style = 1; if (b.id === 152190848) { h = 13; o.lv = 3; } else if (h > 9) { h = 17; o.lv = 4; } else h = 9; }
  if (b.id === 153876715) { o.b = 'ismail'; o.style = 15; o.lv = 2; h = 19.6; o.f = { c: 'dcc994' }; } if (b.id === 153876698) { o.b = 'hall'; o.lv = 3; h = 21; o.f = { c: 'dec498', gf: 'rust', win: 'rect', red: 1, pil: 1, roof: 'mansard' }; }
  if (FLAME[b.id]) { h = FLAME[b.id]; o.style = 4; }
  add(b.id, b.footprint, b.holes, h, o);
}
const osmBox = [...city.buildings.map(b => b.footprint), ...gba.filter(g => g.src === 'osm' && Math.hypot(...cen(g.ring)) >= 640 && inZone(...cen(g.ring), 680)).map(g => g.ring)].map(r => ({ b: box(r), r }));
const lanes = [], wideWays = (() => { // streets past the reach of the first extract
  const e = J('wide.json').elements, N = new Map(e.filter(x => x.type === 'node' && x.lat).map(x => [x.id, [(x.lon - 49.8352) * 111320 * Math.cos(40.3662 * Math.PI / 180), (x.lat - 40.3662) * 111320]]));
  return e.filter(w => w.type === 'way' && w.tags?.highway && !w.tags.tunnel).map(w => ({ kind: w.tags.highway, width: /^(trunk|primary)/.test(w.tags.highway) ? 10 : /^(secondary|tertiary)/.test(w.tags.highway) ? 7.5 : 5.5, line: w.nodes.map(i => N.get(i)).filter(Boolean) })).filter(w => w.line.length > 1 && w.line.some(p => Math.hypot(...p) > 600)); })();
const tagOf = new Map(J('osm.json').elements.filter(x => x.type === 'way' && x.tags?.building).map(x => [String(x.id), x.tags]));
for (const r of [...city.roads, ...wideWays]) {
  const w = r.kind === 'footway' || r.kind === 'path' ? 1.35 : r.kind === 'steps' ? 1.4 : Math.min(r.width / 2, 3);
  for (let i = 1; i < r.line.length; i++) {
    const [a, b] = [r.line[i - 1], r.line[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.1) continue;
    const u = (b[0] - a[0]) / L, v = (b[1] - a[1]) / L, e = w * 0.6;
    const q = [[a[0] - u * e - v * w, a[1] - v * e + u * w], [a[0] - u * e + v * w, a[1] - v * e - u * w], [b[0] + u * e + v * w, b[1] + v * e - u * w], [b[0] + u * e - v * w, b[1] + v * e + u * w]];
    lanes.push({ b: box(q), r: q });
  }
}
const YARDS = J('courtyards.json'); let filled = 0;
const known = new Set(osm.filter(b => b.levels_known || byId.has(String(b.id))).map(b => b.id));
// The race paddock and a grandstand on Azadlıq Square stand only for a few weeks a year; photographs taken outside the race show an open square.
const SEASONAL = new Set(['822375068', 'Azerbaijan_123000112_161550']);
for (const g of gba) {
  if (SEASONAL.has(String(g.id))) continue;
  const c = cen(g.ring), d = Math.hypot(...c), near = inZone(...c), bb = box(g.ring), A = Math.abs(area(g.ring));
  if (g.src === 'osm') { const near = d < 640; if (!near || !city.buildings.some(b => String(b.id) === g.id)) { const t = tagOf.get(g.id) || {}; if (!near) add('g' + g.id, g.ring, YARDS[g.id] || [], FLAME[g.id] || Math.max(3.2, g.h), FLAME[g.id] ? { style: 4 } : { lv: Math.round(+t['building:levels']) || 0, n: t['name:az'] || t.name || '', ...(t.building === 'mosque' || t.amenity === 'place_of_worship' ? { style: 3 } : {}) }); } continue; }
  if (A < 14 || (!near && A < 60)) continue;
  if (!near) { add('m' + g.id, g.ring, [], Math.max(3.2, g.h)); continue; }
  if (!inside(c, OLD) && A < 45) continue; // kiosks, buses and awnings
  const cut = osmBox.filter(o => hit(o.b, bb)).concat(lanes.filter(l => hit(l.b, bb)));
  let res = [[g.ring]];
  try { if (cut.length) res = pc.difference([g.ring], ...cut.map(q => [q.r])); } catch { continue; }
  res.forEach((p, i) => {
    const a = Math.abs(area(p[0])); let per = 0; for (let k = 1; k < p[0].length; k++) per += Math.hypot(p[0][k][0] - p[0][k - 1][0], p[0][k][1] - p[0][k - 1][1]);
    if (a < 14 || a / per < 0.75 || a < A * 0.08) return;
    const isOld = inside(c, OLD), parts = p.length === 1 && (isOld || a > 900) ? parcels(p[0].slice(0, -1), g.id, 0, isOld ? 210 : 620) : null;
    if (parts && parts.length > 1) parts.forEach((q, k) => { if (Math.abs(area(q)) > 16) { add('m' + g.id + i + '_' + k, q, [], Math.max(3.4, g.h * (isOld ? .78 + .5 * seed(g.id + 'h' + k) : .86 + .28 * seed(g.id + 'h' + k)))); filled++; } });
    else { add('m' + g.id + i, p[0].slice(0, -1), p.slice(1), Math.max(3.2, g.h)); filled++; }
  });
}

const CENTRAL = () => { const e = J('wide.json').elements, N = new Map(e.filter(x => x.type === 'node' && x.lat).map(x => [x.id, x])), kx = 111320 * Math.cos(40.3662 * Math.PI / 180); return e.filter(w => w.type === 'way' && w.tags?.leisure === 'park').map(w => w.nodes.map(i => N.get(i)).filter(Boolean).map(q => [(q.lon - 49.8352) * kx, (q.lat - 40.3662) * 111320])).filter(p => p.length > 3 && cen(p)[0] < -450 && cen(p)[1] > 550); };
// Mapped buildings that both sources above left out.
const NZ = J('nizami.json');
{ const raw = J('osm.json').elements, wide = J('wide.json').elements, N = new Map([...raw, ...wide].filter(e => e.type === 'node' && e.lat).map(e => [e.id, e])), done = new Set(), kx = 111320 * Math.cos(40.3662 * Math.PI / 180), found = [];
  const own = new Set([153520484, 299418016, 418164347, 822375068 /* the race paddock on Azadlıq Square stands only for a few weeks a year */, ...NORTH_WALL]); // modelled elsewhere
  for (const e of [...raw, ...wide]) { if (e.type !== 'way' || !e.tags?.building || done.has(e.id) || own.has(e.id) || NZ.skip[e.id] || e.tags.location === 'underground') continue; done.add(e.id);
    const r = clean((e.geometry || e.nodes.map(i => N.get(i))).filter(Boolean).slice(0, -1).map(q => [(q.lon - 49.8352) * kx, (q.lat - 40.3662) * 111320])); if (!r || area(r) < 60) continue;
    const bb = box(r), by = out.filter(b => hit(box(b.r), bb)); let T = 0, H = 0; for (let a = .5; a < 9; a++) for (let b = .5; b < 9; b++) { const p = [bb[0] + (bb[2] - bb[0]) * a / 9, bb[1] + (bb[3] - bb[1]) * b / 9]; if (!inside(p, r)) continue; T++; if (by.some(q => inside(p, q.r))) H++; }
    if (!T || H / T > .12) continue; const lv = +e.tags['building:levels'] || 0; add('x' + e.id, r, [], +e.tags.height || (lv ? lv * 3.5 + 1 : 10), { lv }); found.push(e.id); }
  console.log('mapped buildings added', found.length); }

// Buildings mapped with neither floors nor a measured height take the median of their neighbours.
{ const uniq = new Map(); for (const b of out) { const k = cen(b.r).map(v => Math.round(v * 2)) + '|' + Math.round(area(b.r) / 2), /* neighbours can share their first corner */ q = uniq.get(k); if (!q || (q.h === 10 && b.h !== 10)) uniq.set(k, b); } out.splice(0, out.length, ...uniq.values());
  let guessed = 0; const ok = out.filter(b => b.h !== 10 && b.h > 4 && b.h < 40); for (const b of out) if (b.h === 10 && !b.b) { const c = b.r[0], v = ok.filter(o => o.old === b.old && Math.hypot(o.r[0][0] - c[0], o.r[0][1] - c[1]) < 90).map(o => o.h).sort((p, q) => p - q); if (v.length < 3) continue; b.h = r1(v[v.length >> 1] * (.88 + .24 * b.k)); b.s = b.old ? 0 : b.s; b.l = Math.max(1, Math.round((b.h - .6) / [3.25, 4.1, 3.15][b.s] || 1)); guessed++; }
  // what reference photographs show, building by building
  let hitN = 0; for (const f of [...J('facts.json'), ...J('facts-wikidata.json')]) { const b = out.find(o => o.r.some(p => Math.hypot(p[0] - f.at[0], p[1] - f.at[1]) < 1.6) && (Math.hypot(o.r[0][0] - f.at[0], o.r[0][1] - f.at[1]) < 1.6)); if (!b) { console.log('no footprint for', f.n); continue; } if (b.f || b.b) continue; hitN++;
    if (f.h) b.h = f.h; if (f.lv) b.l = f.lv; b.s = f.gothic ? 15 : f.style ?? (b.old && b.s === 0 ? 0 : 1); b.n = b.n || f.n; const { at, n, h, lv, style, ...rest } = f; b.f = rest; }
  console.log({ guessed, facts: hitN });
  for (const b of out) if (b.s === 4) b.f = { icon: 'flame' };
  // a one-storey house outside the old town is a kiosk, pavilion or shop: plain light walls under a flat roof, not a stone palace front
  { const SEA = [[-60, -760], [200, -760], [200, -420], [330, -200], [640, 170], [900, 330], [1300, 460], [1260, 720], [860, 480], [640, 330], [330, 150], [200, 30], [180, -120], [60, -340], [20, -420], [-60, -640]]; let n = 0; for (const b of out) if (b.l <= 1 && !b.b && !b.old && !b.n && (!b.f || b.f.est) && Math.hypot(...b.r[0]) < 1100 && (inside(b.r[0], SEA) || Math.abs(area(b.r)) < 220)) { b.s = 1; b.f = { c: ['e9e5da', 'ddd8cc', 'e4dcc8', 'cfcac0'][Math.floor(b.k * 97) % 4], gf: 'plain', win: 'rect', bal: 0, plaster: 1, flatr: 1, est: 2 }; n++; } console.log('plain one-storey houses', n); }
  for (const b of out) if (b.f?.icon && b.f.icon !== 'fins') b.b = 'icon'; // no shops, doors or pipes on modelled landmarks
  // Nizami street, front by front
  const edgeAt = (r, [x, y]) => { let m = 1e9, o = -1; r.forEach((a, i) => { const q = r[(i + 1) % r.length], dx = q[0] - a[0], dy = q[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); if (d < m) { m = d; o = i; } }); return [o, m]; };
  for (const f of NZ.buildings) { const c0 = fromStreet(...f.in), b = out.find(o => inside(c0, o.r)); if (!b) { console.log('no footprint at', f.in); continue; }
    if (f.cham) { const [s, t, d] = f.cham, v = fromStreet(s, t); let i = 0; b.r.forEach((p, k) => { if (Math.hypot(p[0] - v[0], p[1] - v[1]) < Math.hypot(b.r[i][0] - v[0], b.r[i][1] - v[1])) i = k; }); const p = b.r[i], cut = q => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [r1(p[0] + (q[0] - p[0]) * d * .71 / L), r1(p[1] + (q[1] - p[1]) * d * .71 / L)]; }; b.r.splice(i, 1, cut(b.r[(i + b.r.length - 1) % b.r.length]), cut(b.r[(i + 1) % b.r.length])); }
    b.h = f.h; b.l = f.lv; b.s = 1; b.n = b.n || f.n;
    { let best = 9; for (let k = 0; k < 1; k += .001) { const s2 = k * 17.31 % 1, s3 = k * 71.7 % 1, e = Math.abs(2.9 + s2 * .7 - f.bay) + (!!f.sarch === s3 > .5 ? 0 : 1) + (s2 < .32 ? .02 : 0); if (e < best) { best = e; b.k = +k.toFixed(3); } } }
    const { in: _, n, h, lv, bay, sarch, cham, ...rest } = f, pt = q => fromStreet(...q).map(r1), far = [], idx = q => { const [i, d] = edgeAt(b.r, fromStreet(...q)); if (d > 2) far.push([q, +d.toFixed(1)]); return i; };
    if (rest.arc) rest.arc = rest.arc.map(idx); if (rest.gable) rest.gable = rest.gable.map(([s, t, ...o]) => [...pt([s, t]), ...o]); if (rest.bow) rest.bow = [...pt(rest.bow.slice(0, 2)), ...rest.bow.slice(2)]; if (rest.clock) rest.clock = [...pt(rest.clock.slice(0, 2)), rest.clock[2]];
    rest.fr = rest.fr.map(q => ({ ...q, e: idx(q.e) })); if (far.length) console.log('front not found', f.in, JSON.stringify(far)); b.f = rest; } }

// Satellite outlines older than the Central Park still show the houses cleared for it.
{ let gone = 0; const parks = CENTRAL(), keep = out.filter(b => { const c = cen(b.r); if (!ids.get(b).startsWith('m') || b.n || b.f || !parks.some(p => inside(c, p)) && !(Math.abs(area(b.r)) < 160 && out.some(o => o.f?.icon && o.r.some(p => Math.hypot(p[0] - c[0], p[1] - c[1]) < 14)))) return true; gone++; return false; }); out.splice(0, out.length, ...keep); console.log('cleared for the park', gone); }
// Houses without a photograph of their own take the fabric of their quarter (est 1) or, outside the photographed quarters, of the nearest one (est 2).
{ const Q = J('quarters.json'), pick = (a, v) => a[Math.floor((v % 1) * a.length)], tier = { photo: 0, quarter: 0, nearest: 0, plain: 0 };
  for (const b of out) { const c = cen(b.r); if (!inZone(...b.r[0])) continue; if (b.f || b.b) { tier.photo++; continue; } if (b.old || b.s > 2 || b.l > 9 || b.h > 34) { tier.plain++; continue; }
    let q = null, m = 1e9; for (const p of Q) { const [x0, y0, x1, y1] = p.box, d = Math.hypot(Math.max(x0 - c[0], 0, c[0] - x1), Math.max(y0 - c[1], 0, c[1] - y1)); if (d < m) { m = d; q = p; } }
    const k = b.k; b.s = 1; b.f = { c: pick(q.c, k * 13.7), gf: pick(q.gf, k * 29.3), win: pick(q.win, k * 41.9), bal: b.l < 2 ? 0 : +(q.bal[0] + (q.bal[1] - q.bal[0]) * (k * 53.1 % 1)).toFixed(2), ...(b.l > 1 && b.l < 6 ? { box: q.glazed } : {}), ...(k * 67.7 % 1 < (q.pil || 0) ? { pil: 1 } : {}), est: m ? 2 : 1 }; tier[m ? 'nearest' : 'quarter']++; }
  console.log('detail tiers', tier); }

// West fortress wall is not mapped in OSM: follow the outer side of Kiçik Qala street.
const kq = city.roads.filter(r => /Kiçik Qala küçəsi/.test(r.name)).sort((a, b) => b.line.length - a.line.length)[0].line;
let west = kq.filter(p => p[0] < -78 && !(p[1] < -258 && p[0] > -128));
west = west.map((p, i) => { const a = west[Math.max(0, i - 1)], b = west[Math.min(west.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; return [r1(p[0] + nx * 8), r1(p[1] + ny * 8)]; });
walls.push({ line: west, approx: 1 });

// Three leaf-shaped lawns on the white square before Dəniz Mall, seen on aerial photographs (iStock 2169876696); placed by eye against the mapped road
const LEAVES = [[80, -812, 1.45], [82, -833, 1.5], [78, -868, 1.62]].map(([x, y, a]) => Array.from({ length: 14 }, (_, i) => { const t = i / 14 * 2 * Math.PI, s = Math.cos(t) * 8.5, d = Math.sin(t) * 3.4 * (1 - .25 * Math.cos(t)); return [r1(x + Math.cos(a) * s - Math.sin(a) * d), r1(y + Math.sin(a) * s + Math.cos(a) * d)]; }));
// --- streets, greens, water and street furniture from the wide extract
const W = new Map(); for (const x of J('wide.json').elements) { const k = x.type[0] + x.id; W.set(k, { ...W.get(k), ...x }); }
const RING = new Set(); for (const x of J('ring.json').elements) { const k = x.type[0] + x.id; if (W.has(k)) continue; W.set(k, x); if (x.type === 'way') RING.add(x); } // streets between the first extract and the edge of the map
const kx = 111320 * Math.cos(40.3662 * Math.PI / 180), XY = n => [r1((n.lon - 49.8352) * kx), r1((n.lat - 40.3662) * 111320)];
const pts = w => w.nodes.map(i => W.get('n' + i)).filter(n => n?.lat).map(XY);
const CAR = { motorway: 11, trunk: 11, primary: 10.5, secondary: 9, tertiary: 7.5, residential: 6.2, unclassified: 6, living_street: 5, service: 4, motorway_link: 6, trunk_link: 6, primary_link: 6, secondary_link: 6, raceway: 11 };
const FOOT = { footway: 2.4, path: 1.8, cycleway: 2.2, steps: 2.6, pedestrian: 5 };
const roads = [], areas = LEAVES.map(p => ({ k: 'park', p })), water = [], use = new Map();
const under = new Set(); for (const w of W.values()) if (w.type === 'way' && w.tags?.highway && (w.tags.tunnel || +w.tags.layer < 0)) w.nodes.forEach(n => under.add(n));
const KERB = measureWidths({ W, XY, buildings: out, CAR, skip: w => { const p = pts(w); return p.length < 2 || inside(p[p.length >> 1], OLD) && !/primary|trunk|secondary/.test(w.tags.highway); } });
for (const w of W.values()) {
  if (w.type !== 'way' || !w.tags || w.tags.highway === 'raceway') continue; const t = w.tags; let p = pts(w); /* the race track is the street itself */ if (RING.has(w)) { const k = p.findIndex(q => Math.hypot(...q) < 1990); if (k < 0) continue; let e = k; while (e < p.length && Math.hypot(...p[e]) < 1990) e++; p = p.slice(k, e); } if (p.length < 2) continue; const kerb = KERB.get(w); if (kerb) p = shiftLine(p, kerb); const closed = w.nodes[0] === w.nodes.at(-1) && p.length > 3;
  if (t.highway && !t.tunnel && !(+t.layer < 0)) {
    if (closed && t.area === 'yes') { areas.push({ k: 'square', p: p.slice(0, -1) }); continue; }
    if (w.id === 25405522 || w.id === 25405523) { roads.push({ k: 'pedestrian', w: 5, p }); continue; } // Natavan döngəsi: a dead end inside the paved square; photographs show no carriageway or kerb there
    const car = CAR[t.highway]; if (!car && !FOOT[t.highway]) continue;
    const old = inside(p[p.length >> 1], OLD) && !/primary|trunk|secondary/.test(t.highway), lanes = +t.lanes || 0;
    const wd = kerb ? kerb.w : car ? (lanes && t.highway !== 'service' ? Math.max(4.2, lanes * 3.15 + .8) : old ? Math.min(car, 4.4) : car) : FOOT[t.highway];
    const lot = t.service === 'parking_aisle' && Math.abs(p[0][0]) < 60 && p[0][1] < -900; // the open car park beside Dəniz Mall: asphalt from aisle to aisle, cars on both sides (alamy 2YEW219)
    roads.push({ ...(t.name && Math.hypot(...p[0]) < 1150 ? { name: t.name } : {}), k: t.highway, w: lot ? 14.8 : r1(wd), ...(lot ? { pk: 1 } : {}), p, ...(t.highway === 'steps' && (under.has(w.nodes[0]) || under.has(w.nodes.at(-1))) ? { u: 1 } : {}), ...(car ? { c: 1 } : {}), ...(kerb ? { kb: 1 } : {}), ...(old ? { o: 1 } : {}), ...(t.oneway === 'yes' ? { y: 1 } : {}), ...(lanes ? { l: lanes } : {}), ...(t.bridge ? { b: 1 } : {}), ...(/sett|cobble|paving/.test(t.surface || '') && car ? { s: 1 } : {}), ...(t['parking:both'] || t['parking:left'] || t['parking:right'] ? { q: ['both', 'left', 'right'].some(k => t['parking:' + k] && t['parking:' + k] !== 'no') ? 1 : 0 } : {}), ...(t['lane_markings'] === 'no' ? { m: 0 } : {}), ...(/track|lane/.test([t['cycleway:right'], t['cycleway:both'], t.cycleway].join()) ? { g: 1 } : {}) });
    if (car) w.nodes.forEach((n, i) => { const u = use.get(n) || { n: 0, w: 0 }; u.n += i && i < w.nodes.length - 1 ? 2 : 1; if (wd >= u.w) { u.w = wd; if (kerb && p.length === w.nodes.length) u.q = p[i]; const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; if (a && b) u.d = [b[0] - a[0], b[1] - a[1]]; u.k = t.highway; u.o = old; u.y = t.oneway === 'yes' ? 1 : 0; } use.set(n, u); });
  } else if (closed) {
    const g = /^(park|garden)$/.test(t.leisure) || /^(grass|forest)$/.test(t.landuse) || t.natural === 'wood';
    if (t.natural === 'water') water.push(p.slice(0, -1)); else if (g) areas.push({ k: t.leisure === 'park' ? 'parkland' : 'park', p: p.slice(0, -1) });
  }
}
// parks past the first detailed circle: lawn where nothing finer is mapped; the Central Park is young, with few trees
{ const greens = areas.filter(a => a.k === 'park'); for (const a of areas) { if (a.k !== 'parkland') continue; const c = cen(a.p), A = Math.abs(area(a.p)); if (Math.hypot(...c) < 640 || A > 3e5) continue; const central = c[0] < -450 && c[1] > 550; if (central || !greens.some(g => inside(cen(g.p), a.p))) { a.k = 'park'; a.d = central ? 420 : 110; } } }
{ const g = areas.find(a => a.k === 'parkland' && Math.hypot(cen(a.p)[0] - 441, cen(a.p)[1] - 600) < 6); if (g) { g.k = 'park'; g.d = 70; g.xaqani = 1; } else console.log('Xaqani garden not found'); } // planted between its paths since 2024
const crossings = [], junctions = [], furniture = { bench: [], lamp: [], signal: [], bus: [] }, treePts = [];
for (const [id, u] of use) { const n = W.get('n' + id); if (!n?.lat) continue; const q = u.q || XY(n); if (u.n > 2) junctions.push([...q, r1(u.w)]); if (n.tags?.highway === 'crossing' && n.tags['crossing:markings'] !== 'no' && n.tags.crossing !== 'unmarked' && !u.o && u.d && u.k !== 'service' && Math.hypot(...q) < 1100) { const L = Math.hypot(...u.d) || 1; crossings.push([...q, r1(u.d[0] / L), r1(u.d[1] / L), r1(u.w), /signals/.test(n.tags.crossing || '') ? 1 : 0, u.y]); } }
for (const n of W.values()) if (n.type === 'node' && n.tags && n.lat) { const q = XY(n), t = n.tags; if (Math.hypot(...q) > 1100) continue; if (t.amenity === 'bench') furniture.bench.push(q); if (t.highway === 'street_lamp') furniture.lamp.push(q); if (t.highway === 'bus_stop') furniture.bus.push([...q, t.shelter === 'no' ? 0 : 1]); if (t.highway === 'traffic_signals') furniture.signal.push(q); if (t.natural === 'tree') treePts.push(q); }
for (const w of W.values()) if (w.type === 'way' && w.tags?.natural === 'tree_row') { const p = pts(w); let rest = 0; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = rest; for (; s < L; s += 7) { const q = [r1(a[0] + (b[0] - a[0]) * s / L), r1(a[1] + (b[1] - a[1]) * s / L)]; if (Math.hypot(...q) < 900) treePts.push(q); } rest = s - L; } }
if (W.get('w299450006')) walls.push({ line: pts(W.get('w299450006')), h: 5, plain: 1 });
// twin carriageways are mapped as two lines: share the real gap instead of overlapping
{ const cars = roads.filter(r => r.c), W0 = cars.map(r => r.w);
  cars.forEach((r, n) => { if (r.o || r.kb || r.p.length < 2) return; const i = r.p.length >> 1, a = r.p[i - 1], b = r.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 4) return; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let best = 1e9, wb = 0;
    cars.forEach((s, k) => { if (s === r) return; for (let j = 1; j < s.p.length; j++) { const c = s.p[j - 1], d = s.p[j], M = Math.hypot(d[0] - c[0], d[1] - c[1]); if (M < 4 || Math.abs(c[0] - m[0]) > 200) continue; const v = [(d[0] - c[0]) / M, (d[1] - c[1]) / M]; if (Math.abs(u[0] * v[0] + u[1] * v[1]) < .97) continue; const t = (m[0] - c[0]) * v[0] + (m[1] - c[1]) * v[1]; if (t < 0 || t > M) continue; const g = Math.abs((m[0] - c[0]) * -v[1] + (m[1] - c[1]) * v[0]); if (g > 2.5 && g < best) { best = g; wb = W0[k]; } } });
    if (best < (W0[n] + wb) / 2) r.w = r1(Math.max(3.4, W0[n] * best / ((W0[n] + wb) / 2) - .1)); }); }
// street furniture mapped beside the old, narrower line steps back to the pavement
{ const cars = roads.filter(r => r.c), off = q => { for (let k = 0; k < 3; k++) for (const r of cars) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i]; if (Math.min(a[0], b[0]) - 12 > q[0] || Math.max(a[0], b[0]) + 12 < q[0] || Math.min(a[1], b[1]) - 12 > q[1] || Math.max(a[1], b[1]) + 12 < q[1]) continue; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], t = (q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1]; if (t < 0 || t > L) continue; const s = (q[1] - a[1]) * u[0] - (q[0] - a[0]) * u[1], m = r.w / 2 + .6 - Math.abs(s); if (m > 0) { const e = s < 0 ? -1 : 1; q[0] = r1(q[0] - u[1] * e * m); q[1] = r1(q[1] + u[0] * e * m); } } }; for (const l of [furniture.lamp, furniture.signal, furniture.bench]) l.forEach(off); }
const osmRaw = J('osm.json').elements; osmRaw.byId = new Map(osmRaw.filter(x => x.type === 'node').map(x => [x.id, x]));
const street = dress({ out, roads, junctions, crossings, W, poi: J('poi.json').elements, osm: osmRaw, XY: n => use.get(n.id)?.q || XY(n), pts, inside, r1, use });
// shops behind an arcade stand at the back of it; doors and pipes there would hang in the openings
{ const arcs = out.flatMap(b => (b.f?.arc || []).map(i => ({ b, p: b.r[i], q: b.r[(i + 1) % b.r.length] }))), on = (x, y) => arcs.find(({ p, q }) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], s = (x - p[0]) * u[0] + (y - p[1]) * u[1], d = Math.abs((x - p[0]) * u[1] - (y - p[1]) * u[0]); return s > -.5 && s < L + .5 && d < 1; });
  for (const s of street.shops) if (on(s[0], s[1])) { s[0] = r1(s[0] - s[3] * 3.4); s[1] = r1(s[1] + s[2] * 3.4); } for (const k of ['doors', 'pipes', 'atms']) street[k] = street[k].filter(s => !on(s[0], s[1])); }
// photographs show paving, not a carriageway, where the side drive is mapped across the pedestrian street; plane trees and a cypress stand in the raised bed
for (const r of roads) if (r.k === 'service') { const s = r.p.map(p => toStreet(...p)); if (s.some(q => q[0] > 300 && q[0] < 316 && q[1] < 7) && s.every(q => q[0] > 300 && q[0] < 316)) { const p = r.p.filter((_, i) => s[i][1] > 12); p.unshift(fromStreet(308.4, 13).map(r1)); r.p = p; } }
treePts.push(...[[317, 3.2], [325, 4.6], [333, 3]].map(p => fromStreet(...p).map(r1)), [...fromStreet(342, 2.6).map(r1), 1]);
console.log(Object.fromEntries(Object.entries(street).map(([k, v]) => [k, v.length ?? v])), street.signs.reduce((a, s) => (a[s[0]] = (a[s[0]] || 0) + 1, a), {})); delete street.lost; const LIT = [[/^Neftçilər pr/, 34], [/^İstiqlaliyyət/, 24], [/^Əziz Əliyev/, 14]], lit = roads.filter(r => r.name).flatMap(r => { const q = LIT.find(l => l[0].test(r.name)), d = q ? q[1] : r.k === 'pedestrian' && /^(Nizami|Rəsul Rza|Xaqani)/.test(r.name) ? 16 : 0; return d ? [{ d, p: r.p }] : []; }); // streets whose fronts are floodlit in night photographs
for (const r of roads) delete r.name;
const SHORE = shoreline(J('coast.json').coast);
const data = { lit, street, attribution: city.attribution, old: OLD, terrain: { cell: T.cell_m, x: T.min_x, y: T.min_y, n: T.cols, z: T.elevations.flat() }, coast: SHORE.wall, slope: SHORE.slope, sea: -27.6, buildings: out, walls, roads, areas, water, crossings, junctions, furniture, trees: treePts };
data.trees = data.trees.filter(t => { const c = [t[0] - 119, t[1] - 16.5]; return Math.abs(c[0] * .796 + c[1] * .605) > 17 || Math.abs(c[1] * .796 - c[0] * .605) > 11; }).filter(t => !street.monuments.some(m => Math.hypot(m[1] - t[0], m[2] - t[1]) < 4.5) && !street.signs.some(s => Math.hypot(s[1] - t[0], s[2] - t[1]) < .8));
// planting beds of İslam Səfərli street: 10 m long, between the walking strip and the measured house fronts
{ const walls = out.flatMap(b => b.r.map((a, i) => [a, b.r[(i + 1) % b.r.length]])).filter(([a]) => Math.abs(a[0]) < 220 && a[1] > 330), hit = (o, d) => { let m = 99; for (const [a, b] of walls) { const ex = b[0] - a[0], ey = b[1] - a[1], D = d[0] * ey - d[1] * ex; if (Math.abs(D) < 1e-9) continue; const t = ((a[0] - o[0]) * ey - (a[1] - o[1]) * ex) / D, q = ((a[0] - o[0]) * d[1] - (a[1] - o[1]) * d[0]) / D; if (t > 0 && t < m && q >= 0 && q <= 1) m = t; } return m; };
  const cars = data.roads.filter(r => r.c), clear = (x, y) => cars.every(r => r.p.every((b, i) => { if (!i) return true; const a = r.p[i - 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) > r.w / 2 + 3; }));
  data.beds = []; let k = 0; for (let i = 1; i < SEFERLI.length; i++) { const a = SEFERLI[i - 1], b = SEFERLI[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (let s = 6.5; s < L - 5.5; s += 12.2) { k++; for (const e of [1, -1]) { const n = [-u[1] * e, u[0] * e], d = Math.min(...[-5, -2.5, 0, 2.5, 5].map(t => hit([a[0] + u[0] * (s + t), a[1] + u[1] * (s + t)], n))); if (d > 14) continue; const in0 = Math.min(2.3, d * .52), in1 = Math.min(d - .9, in0 + 2.8), w = in1 - in0; if (w < .7) continue; const m = (in0 + in1) / 2, c = [a[0] + u[0] * s + n[0] * m, a[1] + u[1] * s + n[1] * m]; if (![-5, 5].every(t => clear(c[0] + u[0] * t, c[1] + u[1] * t))) continue;
        data.beds.push([r1(c[0]), r1(c[1]), +Math.atan2(u[1], u[0]).toFixed(4), 10, r1(w), e, k + (e > 0 ? 0 : 1)]); const q = (t, v) => [r1(c[0] + u[0] * t + n[0] * v), r1(c[1] + u[1] * t + n[1] * v)]; data.areas.push({ k: 'bed', p: [q(-5, -w / 2), q(5, -w / 2), q(5, w / 2), q(-5, w / 2)] }); } } }
  console.log('beds in İslam Səfərli street', data.beds.length); }
// houses the footprint survey still shows inside today's parks: gone where the satellite (August 2026) sees plants on the spot
{ const S = J('satellite.json'), v = Uint8Array.from(Buffer.from(S.ndvi, 'base64')), parks = data.areas.filter(a => /park/.test(a.k) && Math.abs(area(a.p)) > 2500), old = new Set(out.filter(b => { if (!String(ids.get(b)).startsWith('m') || b.n || b.b || b.f && !b.f.est && !b.f.flatr || Math.abs(area(b.r)) > 600) return false; const c = cen(b.r); if (!parks.some(a => inside(c, a.p))) return false; const i = Math.floor((c[0] - S.x0) / S.cell), j = Math.floor((S.y1 - c[1]) / S.cell); return v[j * S.n + i] > 88; }));
  // a whole quarter of them marks a cleared site; one or two are kiosks and service houses under tree crowns and stay
  { const per = new Map(); for (const b of old) { const c = cen(b.r), a = parks.find(a => inside(c, a.p)); (per.get(a) || per.set(a, []).get(a)).push(b); } for (const l of per.values()) if (l.length < 8) l.forEach(b => old.delete(b)); }
  // and houses standing in the middle of a street that is mapped and driven today
  let onRoad = 0; const cars = data.roads.filter(r => r.c && !r.b && r.k !== 'service'); for (const b of out) { if (old.has(b) || !String(ids.get(b)).startsWith('m') || b.n || b.b || b.f && !b.f.est && !b.f.flatr || inside(b.r[0], OLD)) continue; const A = Math.abs(area(b.r)), q = box(b.r); if (A > 1500) continue;
    let l = 0; for (const r of cars) for (let i = 1; i < r.p.length; i++) { const p = r.p[i - 1], e = r.p[i]; if (Math.max(p[0], e[0]) < q[0] || Math.min(p[0], e[0]) > q[2] || Math.max(p[1], e[1]) < q[1] || Math.min(p[1], e[1]) > q[3]) continue; const L = Math.hypot(e[0] - p[0], e[1] - p[1]), n = Math.ceil(L); for (let k = 0; k < n; k++) if (inside([p[0] + (e[0] - p[0]) * k / n, p[1] + (e[1] - p[1]) * k / n], b.r)) l += L / n; }
    if (l > 5 && l > Math.sqrt(A) * .35) { old.add(b); onRoad++; } }
  console.log('houses cleared from streets', onRoad);
  if (process.argv.includes('--removed')) fs.writeFileSync('removed.json', JSON.stringify([...old].map(b => ({ r: b.r, h: b.h, id: ids.get(b) }))));
  data.buildings = data.buildings.filter(b => !old.has(b)); console.log('houses cleared from parks', old.size); }
Object.assign(data, satellite(data, { J, inside, area, cen, box, r1, tz, inZone, ids }));
fs.writeFileSync(new URL('../public/city.json', import.meta.url), JSON.stringify(data));
console.log({ buildings: out.length, filled, near: out.filter(b => inZone(...b.r[0])).length, styles: out.reduce((a, b) => (a[b.s] = (a[b.s] || 0) + 1, a), {}), trees: data.trees.length, wallPts: west.length, kb: Math.round(fs.statSync(new URL('../public/city.json', import.meta.url)).size / 1024) });
const badWall = west.filter(p => out.some(b => inside(p, b.r))); console.log('west wall points inside buildings', badWall.length, JSON.stringify(badWall));
