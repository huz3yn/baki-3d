// How wide each carriageway really is, side by side. OpenStreetMap here gives lanes for some streets and metres for none,
// so the kerb is looked for on both sides of the mapped line: a mapped pavement, a lawn or park edge, the other carriageway,
// or the house fronts. Lanes set the upper limit (3.4 m a lane and two rows of parked cars).
export function measureWidths({ W, XY, buildings, CAR, skip }) {
  const cell = new Map(), key = (x, y) => (x >> 5) + ',' + (y >> 5), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const put = (a, b, o) => { const s = { a, b, ...o }, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 14) || 1, seen = new Set(); for (let i = 0; i <= n; i++) { const k = key(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); if (!seen.has(k)) { seen.add(k); (cell.get(k) || cell.set(k, []).get(k)).push(s); } } };
  const pt = i => { const n = W.get('n' + i); return n?.lat ? XY(n) : null; }, ways = [];
  for (const w of W.values()) { if (w.type !== 'way' || !w.tags || w.tags.tunnel || +w.tags.layer < 0) continue; const t = w.tags, h = t.highway, green = /^(park|garden)$/.test(t.leisure) || /^(grass|forest)$/.test(t.landuse); let kind = null;
    if (h) { if (CAR[h] && h !== 'raceway') { ways.push(w); kind = h === 'service' ? 'service' : 'car'; } else if (/^(footway|pedestrian|cycleway|path)$/.test(h) && t.footway !== 'crossing' && t.area !== 'yes') kind = 'foot'; } else if (green) kind = 'green';
    if (kind) for (let i = 1; i < w.nodes.length; i++) { const a = pt(w.nodes[i - 1]), b = pt(w.nodes[i]); if (a && b) put(a, b, { kind, w }); } }
  for (const b of buildings) if (b.h > 2.6) b.r.forEach((p, i) => put(p, b.r[(i + 1) % b.r.length], { kind: 'wall' }));
  const look = (x, y, dx, dy, max) => { const hit = {}, seen = new Set(); for (let s = 0; s <= max; s += 10) for (const [ox, oy] of [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]]) { const k = key(x + dx * s + ox, y + dy * s + oy); if (seen.has(k)) continue; seen.add(k); for (const g of cell.get(k) || []) { const ex = g.b[0] - g.a[0], ey = g.b[1] - g.a[1], L = Math.hypot(ex, ey) || 1, D = dx * ey - dy * ex; if (Math.abs(D) < 1e-6 || Math.abs(ex * dx + ey * dy) / L > .4) continue; const fx = g.a[0] - x, fy = g.a[1] - y, t = (fx * ey - fy * ex) / D, u = (fx * dy - fy * dx) / D; if (t > .3 && t < max && u >= 0 && u <= 1 && !(hit[g.kind] < t)) hit[g.kind] = t; } } return hit; };
  const med = a => { const s = [...a].sort((p, q) => p - q); return s[s.length >> 1]; }, res = new Map();
  for (const w of ways) { const h = w.tags.highway; if (h === 'service' || skip(w)) continue; const lanes = +w.tags.lanes || 0, base = CAR[h], cap = lanes ? lanes * 3.4 + 4.6 : { trunk: 15, primary: 15, secondary: 13, tertiary: 11.5, residential: 9.6, unclassified: 8.5, living_street: 6 }[h] || 8, low = Math.max(lanes * 3.15 + .8, base * .8), side = [[], []];
    const P = w.nodes.map(pt); let len = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (!a || !b) continue; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); len += L; if (L < 5) continue; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], N = Math.max(1, Math.round(L / 9)); for (let k = 0; k < N; k++) { const s = L * (k + .5) / N, x = a[0] + u[0] * s, y = a[1] + u[1] * s; [1, -1].forEach((e, j) => {
      const t = look(x, y, -u[1] * e, u[0] * e, 30), c = []; if (t.foot) c.push(t.foot - Math.min(1.8, t.wall > t.foot ? t.wall - t.foot : 1.8)); if (t.green > 2) c.push(t.green - .15); if (t.car) c.push(t.car / 2 + .05); if (t.service) c.push(t.service - 2); if (t.wall) c.push(t.wall - clamp(t.wall * .28, 1.1, 5)); if (c.length) side[j].push(Math.max(1.6, Math.min(...c))); }); } }
    let [l, r] = side.map(s => s.length ? med(s) : 0); const known = !!(l && r); if (!l) l = Math.max(low / 2, 0); if (!r) r = Math.max(low / 2, 0); if (l + r > cap) { const m = cap / 2; if (l > m && r > m) l = r = m; else if (l > r) l = cap - r; else r = cap - l; } if (l + r < 3.6) { const d = (3.6 - l - r) / 2; l += d; r += d; }
    res.set(w, { l, r, len, known }); }
  // a street does not jump in width from one mapped piece to the next
  const byNode = new Map(); for (const w of res.keys()) for (const n of [w.nodes[0], w.nodes.at(-1)]) (byNode.get(n) || byNode.set(n, []).get(n)).push(w);
  const dir = (w, n) => { const f = w.nodes[0] === n, a = pt(w.nodes[f ? 0 : w.nodes.length - 1]), b = pt(w.nodes[f ? 1 : w.nodes.length - 2]); if (!a || !b) return null; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  const next = (w, n) => { const d = dir(w, n); return d && (byNode.get(n) || []).find(o => { if (o === w || o.tags.highway !== w.tags.highway) return false; const e = dir(o, n); return e && d[0] * e[0] + d[1] * e[1] < -.8 && (o.nodes[0] === n) !== (w.nodes[0] === n); }); };
  for (let k = 0; k < 3; k++) { const old = new Map([...res].map(([w, v]) => [w, { ...v }])); for (const [w, v] of res) { let W0 = Math.min(v.len, 60) * (v.known ? 2 : .4) + 1, l = v.l * W0, r = v.r * W0; for (const n of [w.nodes[0], w.nodes.at(-1)]) { const o = next(w, n); if (!o) continue; const q = old.get(o), g = Math.min(q.len, 60) * (q.known ? .8 : .2); l += q.l * g; r += q.r * g; W0 += g; } v.l = l / W0; v.r = r / W0; } }
  const off = new Map(); // sideways shift at each node, shared by the pieces that meet there
  for (const [w, v] of res) { v.w = v.l + v.r; v.d = (v.l - v.r) / 2; }
  for (const [w, v] of res) v.ends = [w.nodes[0], w.nodes.at(-1)].map(n => { const o = next(w, n); return o ? (v.d + res.get(o).d) / 2 : v.d; });
  // a street that ends on another one keeps its end on that street's middle
  return res;
}
export function shiftLine(p, v) { // metres to the left of the drawing direction
  const D = [0]; for (let i = 1; i < p.length; i++) D.push(D[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const T = D.at(-1) || 1, ramp = Math.min(12, T / 2);
  return p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = D[i], e = T - s, d = s < ramp ? v.ends[0] + (v.d - v.ends[0]) * s / ramp : e < ramp ? v.ends[1] + (v.d - v.ends[1]) * e / ramp : v.d; return [Math.round((q[0] - (b[1] - a[1]) / L * d) * 100) / 100, Math.round((q[1] + (b[0] - a[0]) / L * d) * 100) / 100]; });
}
