// Groves and evergreens: which crowns stay green in winter, and how far each grove really reaches.
// run in the folder holding the raw downloads: s2feb.json, s2dec.json (Sentinel-2 L2A, 18 Feb and 10 Dec 2026), chm.bin, chm.json (Meta/WRI canopy height)
import fs from 'fs'; const P = process.argv[2]; const J = f => JSON.parse(fs.readFileSync(f));
const F = J('s2feb.json'), D = J('s2dec.json'), C = J('chm.json'), ch = fs.readFileSync('chm.bin'), city = J(P + '/public/city.json');
const nd = S => S.B08.map((v, i) => (v - S.B04[i]) / (v + S.B04[i])), f = nd(F), d = nd(D);
fs.writeFileSync(P + '/data/evergreen.json', JSON.stringify({ about: 'Copernicus Sentinel-2 L2A, 18 Feb and 10 Dec 2026, 10 m: 255 * lower NDVI of the two winter dates, same grid as satellite.json', n: F.n, v: Buffer.from(Uint8Array.from(f, (v, i) => Math.max(0, Math.min(255, Math.round(Math.min(v, d[i]) * 255))))).toString('base64') }));
const cm = (x, y) => { const i = Math.round((x - C.a[0]) / (C.b[0] - C.a[0]) * (C.w - 1)), j = Math.round((y - C.a[1]) / (C.b[1] - C.a[1]) * (C.h - 1)); return ch[j * C.w + i] || 0; };
const inP = (x, y, r) => { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) k = !k; } return k; };
let s = 77; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
// the boulevard strip and every mapped park inside the detailed zone
const STRIP = [[-60, -760], [200, -760], [200, -420], [330, -200], [640, 170], [900, 330], [1300, 460], [1260, 720], [860, 560], [560, 330], [330, 190], [200, 60], [180, -120], [60, -340], [20, -420], [-60, -640]];
const parks = city.areas.filter(a => a.k === 'park' && a.p.some(p => Math.hypot(...p) < 1100)).map(a => ({ p: a.p, b: [Math.min(...a.p.map(q => q[0])), Math.min(...a.p.map(q => q[1])), Math.max(...a.p.map(q => q[0])), Math.max(...a.p.map(q => q[1]))] }));
const out = [], g = new Map(), key = (x, y) => Math.floor(x / 5) + ',' + Math.floor(y / 5);
for (let n = 0; n < 900000; n++) { const x = -1100 + R() * 2300, y = -1100 + R() * 2100, h = cm(x, y); if (h < 3) continue; if (!inP(x, y, STRIP) && !parks.some(a => x > a.b[0] && y > a.b[1] && x < a.b[2] && y < a.b[3] && inP(x, y, a.p))) continue;
  const m = 3.3 + Math.min(1.6, h * .1); let ok = true; for (let i = -1; i < 2 && ok; i++) for (let j = -1; j < 2; j++) if ((g.get(key(x + i * 5, y + j * 5)) || []).some(t => Math.hypot(t[0] - x, t[1] - y) < m)) { ok = false; break; } if (!ok) continue;
  let top = h; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) top = Math.max(top, cm(x + a, y + b)); const t = [+x.toFixed(1), +y.toFixed(1), +(top * 1.06).toFixed(1)]; out.push(t); const k = key(x, y); (g.get(k) || g.set(k, []).get(k)).push(t); }
fs.writeFileSync(P + '/data/groves.json', JSON.stringify(out)); console.log('groves', out.length, 'boulevard', out.filter(t => inP(t[0], t[1], STRIP)).length);
