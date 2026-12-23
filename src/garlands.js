// Chandeliers of light bulbs strung between the houses of pedestrian Nizami street, from night photographs.
// Read off in proportion to the street width: 3.2 m across, 5.6 m tall, 10 m above the paving, about 11 m apart.
// The spacing and the first and last one are estimates; a chandelier hangs only where houses stand on both sides.
import { S } from './facade.js';
import { beam } from './places.js';
import { xy } from './zone.js';

const bulb = [1, 1, S.DOME, .4, 196, 104, 34, 129], wire = [1, 1, S.IRON, .4];
const PROFILE = [[.5, 5.6], [.3, 5], [.34, 4.2], [.55, 3.4], [.95, 2.6], [1.42, 2], [1.6, 1.45], [1.45, .8], [.9, .25], [.1, 0]]; // radius, height above the lowest bulb
export function garlands(bag, city, ground) {
  const inside = (p, r) => { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) k = !k; } return k; };
  const list = city.buildings.filter(b => b.h > 9 && Math.hypot(b.r[0][0] - 390, b.r[0][1] - 740) < 260), hit = p => list.find(b => inside(p, b.r)), out = [];
  for (let s = 14; s < 372; s += 11) { const wall = d => { for (let t = 0; t < 16; t += .25) { const p = xy(s, -4 + d * t), b = hit(p); if (b) return t > .5 ? [p, b, -4 + d * t] : null; } return null; }, l = wall(1), r = wall(-1); if (!l || !r || l[2] - r[2] > 19 || l[2] - r[2] < 7) continue;
    const c = xy(s, (l[2] + r[2]) / 2), g = ground(...c), low = g + 10, top = low + 5.6; out.push(c); if (!bag) continue; const at = (R, a, h) => [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, low + h], N = 14;
    for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI; for (let k = 1; k < PROFILE.length; k++) beam(bag, at(PROFILE[k - 1][0], a, PROFILE[k - 1][1]), at(PROFILE[k][0], a, PROFILE[k][1]), .02, bulb, 3); for (const k of [2, 3, 4, 5, 6, 7, 8]) beam(bag, at(PROFILE[k][0], a, PROFILE[k][1]), at(PROFILE[k][0], a + 2 * Math.PI / N, PROFILE[k][1]), .02, bulb, 3); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI; beam(bag, at(.3, a, 5.2), at(.8, a, 6.1), .025, bulb, 3); beam(bag, at(.8, a, 6.1), at(1.1, a, 5.7), .025, bulb, 3); beam(bag, at(1.6, a, 1.5), at(2, a, 1.6), .025, bulb, 3); beam(bag, at(2, a, 1.6), at(2, a, 2.2), .025, bulb, 3); }
    for (const [p, b] of [l, r]) { const end = Math.min(b.t + b.h - .6, top + 1.4); beam(bag, [...p, end], [...c, top + .5], .012, wire, 3); for (const o of [0, .5]) { const f = v => [c[0] + (p[0] - c[0]) * v, c[1] + (p[1] - c[1]) * v, top - .2 + (end - top + .2) * v - (1.9 + o) * 4 * v * (1 - v)]; for (let k = 0; k < 9; k++) beam(bag, f(k / 9), f((k + 1) / 9), .026, bulb, 3); } } }
  return out;
}
