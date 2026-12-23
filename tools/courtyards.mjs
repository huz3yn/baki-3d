// Buildings mapped with courtyards in OpenStreetMap: outer id -> inner rings (local metres). Writes data/courtyards.json
import fs from 'fs';
const X = 5, Y = 4, B = [49.811, 40.348, 49.8605, 40.3850], out = {}, wait = ms => new Promise(r => setTimeout(r, ms)), r2 = v => Math.round(v * 100) / 100;
const join = parts => { const rings = []; parts = parts.map(p => [...p]); while (parts.length) { let r = parts.pop(); for (let go = 1; go && r[0] !== r.at(-1);) { go = 0; for (let i = 0; i < parts.length; i++) { const p = parts[i]; if (p[0] === r.at(-1)) r = r.concat(p.slice(1)); else if (p.at(-1) === r.at(-1)) r = r.concat(p.reverse().slice(1)); else continue; parts.splice(i, 1); go = 1; break; } } if (r[0] === r.at(-1) && r.length > 3) rings.push(r.slice(0, -1)); } return rings; };
async function tile(b, deep = 0) {
  const u = 'https://api.openstreetmap.org/api/0.6/map.json?bbox=' + b.map(v => v.toFixed(5)).join(','); let r; for (let k = 0; k < 3; k++) { r = await fetch(u, { headers: { 'User-Agent': 'city-map-build' } }).catch(() => null); if (r?.ok || r?.status === 400) break; await wait(4000); }
  if (r?.status === 400 && deep < 2) { const m = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; for (const q of [[b[0], b[1], ...m], [m[0], b[1], b[2], m[1]], [b[0], m[1], m[0], b[3]], [...m, b[2], b[3]]]) await tile(q, deep + 1); return; }
  if (!r?.ok) { console.log('failed', u, r?.status); return; }
  const E = (await r.json()).elements, N = new Map(), W = new Map(); for (const e of E) e.type === 'node' ? N.set(e.id, [r2((e.lon - 49.8352) * 84818), r2((e.lat - 40.3662) * 111320)]) : e.type === 'way' && W.set(e.id, e.nodes);
  for (const e of E) if (e.type === 'relation' && e.tags?.building && e.members.some(m => m.role === 'inner')) { const inn = e.members.filter(m => m.role === 'inner'), way = inn.map(m => W.get(m.ref)); if (way.some(w => !w || w.some(n => !N.has(n)))) continue; const o = join(way).map(w => w.map(n => N.get(n))); if (o.length) out[e.id] = o; }
  await wait(700);
}
for (let i = 0; i < X; i++) for (let j = 0; j < Y; j++) await tile([B[0] + (B[2] - B[0]) * i / X, B[1] + (B[3] - B[1]) * j / Y, B[0] + (B[2] - B[0]) * (i + 1) / X, B[1] + (B[3] - B[1]) * (j + 1) / Y]);
fs.writeFileSync(new URL('../data/courtyards.json', import.meta.url), JSON.stringify(out)); console.log('buildings with courtyards', Object.keys(out).length);
