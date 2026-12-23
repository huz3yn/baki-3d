// Where the floodlights stand at night, read from night photographs of Baku: stone fronts along the avenue, İstiqlaliyyət and
// the pedestrian streets are lit from below, storey by storey, in warm white; walls of the Old City and the palace in amber.
import { area } from './buildings.js';

const seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return [a[0] + dx * t - p[0], a[1] + dy * t - p[1]]; };
const NAMED = /Filarmoni|İcra Hak|Muzey Mərkəzi|Akademik Opera|Akademik Musiqili|Hökumət|Səadət Sarayı|Rəyasət|Kukla|Mahnı/, PALACE = /Divanxana|Şirvanşah/;
export function floods(city) { // [x, y, radius, strength, flood 0..1, share of plain lamp light]
  const out = [], lines = city.lit || [], squares = city.areas.filter(a => a.k === 'square' && Math.abs(area(a.p)) > 2500 && Math.hypot(...a.p[0]) < 900).map(a => [...a.p, a.p[0]]);
  const near = (p, n) => { for (const l of lines) for (let i = 1; i < l.p.length; i++) { const d = seg(p, l.p[i - 1], l.p[i]), L = Math.hypot(...d); if (L < l.d && (d[0] * n[0] + d[1] * n[1]) / (L || 1) > .35) return true; } for (const l of squares) for (let i = 1; i < l.length; i++) { const d = seg(p, l[i - 1], l[i]), L = Math.hypot(...d); if (L < 14 && (L < 2 || (d[0] * n[0] + d[1] * n[1]) / L > .35)) return true; } return false; };
  const put = (a, b, n, A) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / 4.2)); for (let i = 0; i < k; i++) { const t = (i + .5) / k; out.push([a[0] + (b[0] - a[0]) * t + n[0] * 1.1, a[1] + (b[1] - a[1]) * t + n[1] * 1.1, ...A]); } };
  for (const b of city.buildings) { const all = NAMED.test(b.n || ''), palace = PALACE.test(b.n || ''); if ((all ? Math.max(Math.abs(b.r[0][0]), Math.abs(b.r[0][1] - 90)) : Math.hypot(...b.r[0])) > 1090 || !all && !palace && (b.s !== 1 && b.s !== 15 || b.h > 48)) continue; const s = Math.sign(area(b.r)) || 1;
    for (let i = 0; i < b.r.length; i++) { const a = b.r[i], c = b.r[(i + 1) % b.r.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 2.2) continue; const n = [(c[1] - a[1]) / L * s, -(c[0] - a[0]) / L * s]; if (palace) put(a, c, n, [6, .5, 1, .9]); else if (all || near([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], n)) put(a, c, n, [5, .62, 1, .3]); } }
  for (const w of city.walls) { const r = w.ring || w.line, m = w.ring ? r.length : r.length - 1, s = w.ring ? Math.sign(area(r)) : 1; for (let i = 0; i < m; i++) { const a = r[i], c = r[(i + 1) % r.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 3) continue; const n = [(c[1] - a[1]) / L * s, -(c[0] - a[0]) / L * s]; put(a, c, n, [6.5, .6, 1, 1]); if (!w.ring) put(a, c, n.map(v => -v), [6.5, .6, 1, 1]); } }
  for (const b of city.buildings) if (b.f?.icon === 'karusel') out.push([b.r[0][0] + 9, b.r[0][1] + 2, 20, .55]);
  return out;
}
// Lamps along the streets outside the detailed zone: only their light is drawn
export function farLamps(city, inZone) {
  const out = []; for (const r of city.roads) { if (!r.c || r.b || r.k === 'service') continue; let d = 10, e = 1; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .5) continue; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (let s = 0; s < L; s++) if (--d <= 0) { d = 32; e = -e; const x = a[0] + u[0] * s, y = a[1] + u[1] * s; if (inZone(x, y)) continue; const o = r.w / 2 + .8; out.push([x - u[1] * o * e, y + u[0] * o * e]); } } } return out;
}
