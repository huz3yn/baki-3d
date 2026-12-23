// SRTM .hgt.gz -> terrain.json in the grid format osm2city.py --terrain expects.
// node terrain.mjs N40E049.hgt.gz LAT LON HALF_METRES CELL out.json
import fs from 'node:fs';
import zlib from 'node:zlib';
const [, , src, la, lo, half, cellArg, out] = process.argv;
const lat0 = +la, lon0 = +lo, H = +half, cell = +cellArg;
const buf = zlib.gunzipSync(fs.readFileSync(src));
const n = Math.round(Math.sqrt(buf.length / 2)); // 3601 for 1 arc-second
const baseLat = Math.floor(lat0), baseLon = Math.floor(lon0);
const kLat = 111320, kLon = 111320 * Math.cos(lat0 * Math.PI / 180), step = 1 / (n - 1);
const COAST = JSON.parse(fs.readFileSync(new URL('../data/coast.json', import.meta.url))).coast;
// Sea cells carry seabed depths: mask them with the coastline, or they drag the shore down.
const SHORE = -26;
const sea = (x, y) => { let c = y < COAST[0][1] ? x > COAST[0][0] : false; for (let i = 1; i < COAST.length; i++) { const [ax, ay] = COAST[i - 1], [bx, by] = COAST[i]; if ((ay > y) !== (by > y) && x > ax + (bx - ax) * (y - ay) / (by - ay)) c = !c; } return c; }; // inlets and moles: count the shore crossings to the west
const raw = (r, c) => {
  const v = buf.readInt16BE((Math.min(n - 1, Math.max(0, r)) * n + Math.min(n - 1, Math.max(0, c))) * 2);
  const y = (baseLat + 1 - r * step - lat0) * kLat, x = (baseLon + c * step - lon0) * kLon;
  return v < SHORE || sea(x, y) ? SHORE : v;
};
// SRTM is a surface model: rooftops lift it. A low percentile over a small
// window approximates bare ground, a Gaussian then removes the steps.
const r0 = Math.round((baseLat + 1 - lat0) / step), c0 = Math.round((lon0 - baseLon) / step);
const R = Math.ceil(H / 23) + 8, W = 2 * R + 1;
const ground = new Float32Array(W * W);
for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
  const s = [];
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) s.push(raw(r0 + j - R + a, c0 + i - R + b));
  s.sort((x, y) => x - y);
  ground[j * W + i] = s[6];
}
const blur = new Float32Array(W * W);
for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
  let sum = 0, w = 0;
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
    const y = Math.min(W - 1, Math.max(0, j + a)), x = Math.min(W - 1, Math.max(0, i + b));
    const g = Math.exp(-(a * a + b * b) / 4.5); sum += ground[y * W + x] * g; w += g;
  }
  blur[j * W + i] = sum / w;
}
const at = (j, i) => blur[Math.min(W - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))];
const cub = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
const sample = (x, y) => {
  const fr = (baseLat + 1 - (lat0 + y / kLat)) / step - r0 + R, fc = (lon0 + x / kLon - baseLon) / step - c0 + R;
  const j = Math.floor(fr), i = Math.floor(fc), v = fr - j, u = fc - i, q = [];
  for (let a = -1; a < 3; a++) q.push(cub(at(j + a, i - 1), at(j + a, i), at(j + a, i + 1), at(j + a, i + 2), u));
  return cub(...q, v);
};
const N = Math.round(2 * H / cell) + 1, el = [];
let lo_ = 1e9, hi = -1e9;
for (let j = 0; j < N; j++) {
  const row = [];
  for (let i = 0; i < N; i++) { const z = +sample(-H + i * cell, -H + j * cell).toFixed(2); row.push(z); lo_ = Math.min(lo_, z); hi = Math.max(hi, z); }
  el.push(row);
}
fs.writeFileSync(out, JSON.stringify({ source: 'SRTM 1 arc-second', attribution: 'SRTM, NASA/USGS (public domain)', cell_m: cell, min_x: -H, min_y: -H, cols: N, rows: N, z_min: lo_, z_max: hi, elevations: el }));
console.log(`terrain ${N}x${N}, z ${lo_}..${hi} m`);
