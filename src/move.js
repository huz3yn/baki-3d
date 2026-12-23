// Moving through the city. From the air: drag the ground, turn with the right button, zoom towards the pointer.
// On the street: drag to look round, walk with the keys, walls stop you. Double click flies to the spot.
import * as THREE from 'three';
import { inPoly } from './ground.js';

const EYE = 1.7, SOFT = .8, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, ease = t => t * t * (3 - 2 * t);

export function roam(camera, dom, city, ground, { centre = [0, 0], limit = 1600, top = 900, hint } = {}) {
  const pos = camera.position, target = V(0, 0, 0), last = { p: V(0, 0, 0), t: V(0, 0, 0) }, keys = new Set(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let yaw = 0, pitch = -.5, gy = 0, gp = -.5, zoom = 0, flight = null, walk = V(0, 0, 0); const zoomAt = new THREE.Vector2();
  const g = (x, z) => Math.max(ground(x, -z), city.sea ?? -1e9), alt = () => pos.y - g(pos.x, pos.z), street = () => alt() < 7;

  // --- what stands in the way: houses in a grid of 32 m cells, old town walls as lines with open gates
  const cell = new Map(), put = (o, a, b, c, d) => { for (let x = Math.floor((a - 2) / 32); x <= Math.floor((c + 2) / 32); x++) for (let y = Math.floor((b - 2) / 32); y <= Math.floor((d + 2) / 32); y++) { const k = x + ',' + y; (cell.get(k) || cell.set(k, []).get(k)).push(o); } };
  for (const b of city.buildings) { const X = b.r.map(p => p[0]), Y = b.r.map(p => p[1]); put({ r: b.r, y0: b.g, y1: b.t + b.h, arc: b.f?.arc }, Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)); }
  for (const w of city.walls || []) { const l = w.ring ? [...w.ring, w.ring[0]] : w.line; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; put({ a, b, w: w.plain ? .4 : 1.6 }, Math.min(a[0], b[0]) - 2, Math.min(a[1], b[1]) - 2, Math.max(a[0], b[0]) + 2, Math.max(a[1], b[1]) + 2); } }
  const gates = []; for (const r of city.roads) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i]; // a mapped way through a wall is an open gate
    for (const w of city.walls || []) { const l = w.ring ? [...w.ring, w.ring[0]] : w.line; for (let j = 1; j < l.length; j++) { const c = l[j - 1], d = l[j], ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - c[0], vy = d[1] - c[1], q = ux * vy - uy * vx; if (Math.abs(q) < 1e-6) continue; const t = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / q, s = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / q; if (t >= 0 && t <= 1 && s >= 0 && s <= 1) gates.push([a[0] + ux * t, a[1] + uy * t]); } } }
  const about = (x, y) => cell.get(Math.floor(x / 32) + ',' + Math.floor(y / 32)) || [];
  const near = (a, b, x, y) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), px = a[0] + dx * t, py = a[1] + dy * t; return [Math.hypot(x - px, y - py), px, py]; };
  const roof = (x, y) => about(x, y).reduce((m, o) => o.r && o.y1 > m && inPoly(x, y, o.r) ? o.y1 : m, -1e9);
  // moves a point out of walls it touches; returns null when it is stuck
  const free = (x, y) => push(x, y, SOFT) || push(x, y, .42) || push(x, y, .2); // lanes in the old town can be under two metres wide
  const push = (x, y, SOFT) => { for (let k = 0; k < 6; k++) { let hit = false;
    for (const o of about(x, y)) { if (o.a) { const [d, px, py] = near(o.a, o.b, x, y), R = o.w + SOFT; if (d >= R || gates.some(q => Math.hypot(q[0] - x, q[1] - y) < 5.5)) continue; const s = (R + .01 - d) / (d || 1); x += (x - px) * s; y += (y - py) * s; hit = true; continue; }
      const inn = inPoly(x, y, o.r); let m = 1e9, qx = 0, qy = 0, e = 0; o.r.forEach((a, i) => { const [d, px, py] = near(a, o.r[(i + 1) % o.r.length], x, y); if (d < m) { m = d; qx = px; qy = py; e = i; } });
      if (o.arc && (inn ? o.arc.some(i => near(o.r[i], o.r[(i + 1) % o.r.length], x, y)[0] < 2.5) : o.arc.includes(e))) continue; // arcades are open to walkers
      if (!inn && m >= SOFT) continue; const s = (inn ? -(SOFT + .01 + m) : SOFT + .01 - m) / (m || 1); x += (x - qx) * s; y += (y - qy) * s; hit = true; }
    if (!hit) return [x, y]; } return null; };
  const spot = (x, y) => { let q = free(x, y); for (let r = 2; !q && r < 60; r += 2) for (let i = 0; !q && i < 12; i++) q = free(x + Math.cos(i * .5236) * r, y + Math.sin(i * .5236) * r); return q || [x, y]; };
  const hold = () => { const dx = pos.x - centre[0], dz = pos.z + centre[1], d = Math.hypot(dx, dz); if (d > limit) { pos.x = centre[0] + dx * limit / d; pos.z = -centre[1] + dz * limit / d; } };

  // --- the point under the pointer: march along the view ray over the ground and the roofs
  const aim = (cx, cy, max = 1600) => { const b = dom.getBoundingClientRect(); ndc.set((cx - b.left) / b.width * 2 - 1, 1 - (cy - b.top) / b.height * 2); camera.updateMatrixWorld(); ray.setFromCamera(ndc, camera); const o = ray.ray.origin, d = ray.ray.direction; let t = 0;
    for (let i = 0; i < 700 && t < max; i++) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, h = y - g(x, z); if (h < .05) return { p: V(x, y, z), t, d: d.clone() }; if (h < 90 && roof(x, -z) > y) return { p: V(x, y, z), t, d: d.clone(), house: true }; t += h > 90 ? Math.max(2, (h - 88) * .7) : clamp(h * .4, .4, 4); }
    return { p: o.clone().addScaledVector(d, max), t: max, d: d.clone(), sky: true }; };

  const fly = (x, y, z, ny, np, s) => { zoom = 0; const d = Math.hypot(x - pos.x, z - pos.z); ny = yaw + Math.atan2(Math.sin(ny - yaw), Math.cos(ny - yaw)); flight = { a: pos.clone(), b: V(x, y, z), y0: yaw, p0: pitch, y1: ny, p1: np, t: 0, s: s ?? clamp(.7 + d / 260, .8, 2.6), up: d > 60 ? Math.min(d * .22, 90) : 0 }; };
  const open = (x, y, a) => { let s = 1.5; for (; s < 60; s += 1.5) { const px = x - Math.sin(a) * s, py = y + Math.cos(a) * s; if (about(px, py).some(o => o.r ? inPoly(px, py, o.r) : near(o.a, o.b, px, py)[0] < o.w + .6)) break; } return s; };
  const land = (p, look = yaw) => { const [x, y] = spot(p.x, -p.z);
    if (open(x, y, look) < 16) { let best = -1e9, a0 = look; for (let i = -12; i <= 12; i++) { const a = a0 + i * .2618, v = open(x, y, a) - Math.abs(i) * 1.6; if (v > best) { best = v; look = a; } } } // do not arrive facing a wall
    fly(x, g(x, -y) + EYE, -y, look, .04); };
  const rise = () => { const h = 34, x = pos.x + Math.sin(yaw) * 26, z = pos.z + Math.cos(yaw) * 26; fly(x, Math.max(g(x, z), roof(x, -z), g(pos.x, pos.z)) + h, z, yaw, -.62, .9); };

  // --- pointer
  const pts = new Map(); let grab = null, twist = null, moved = 0;
  const start = () => { const l = [...pts.values()]; grab = twist = null; if (l.length === 2) twist = { d: Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y), a: Math.atan2(l[1].y - l[0].y, l[1].x - l[0].x), x: (l[0].x + l[1].x) / 2, y: (l[0].y + l[1].y) / 2 };
    else if (l.length === 1) { const e = l[0], turn = e.b === 2 || e.mod; if (street()) grab = { look: 1 }; else if (turn) { const c = dom.getBoundingClientRect(), h = aim(c.left + c.width / 2, c.top + c.height / 2, 700); grab = { orbit: h.p }; } else { const h = aim(e.x, e.y); grab = { pan: h.p.y, x: h.p.x, z: h.p.z }; } } };
  const drag = (x, y, dx, dy) => { const k = 1.15 * camera.fov * Math.PI / 180 / dom.clientHeight; moved += Math.abs(dx) + Math.abs(dy);
    if (grab?.look) { gy += dx * k * 1.25; gp = clamp(gp + dy * k * 1.25, -1.2, 1.3); }
    else if (grab?.orbit) { const c = grab.orbit, r = pos.distanceTo(c), ny = gy - dx * .0052, np = clamp(gp - dy * .0042, -1.5, -.06); gy = yaw = ny; gp = pitch = np; pos.set(c.x + Math.sin(ny) * Math.cos(np) * r, c.y - Math.sin(np) * r, c.z + Math.cos(ny) * Math.cos(np) * r); }
    else if (grab) { const b = dom.getBoundingClientRect(); ndc.set((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2); ray.setFromCamera(ndc, camera); const d = ray.ray.direction, H = pos.y - grab.pan, t = d.y < -.02 ? Math.min(H / -d.y, H * 9) : H * 9, l = Math.hypot(d.x, d.z) || 1, f = d.y < -.02 && H / -d.y < H * 9 ? 1 : H * 9 / t; let mx = grab.x - (pos.x + d.x * t * f), mz = grab.z - (pos.z + d.z * t * f); const m = Math.hypot(mx, mz), cap = Math.max(6, H * .5); if (m > cap) { mx *= cap / m; mz *= cap / m; grab.x -= 0; } pos.x += mx; pos.z += mz; if (m > cap) { grab.x = pos.x + d.x * t * f; grab.z = pos.z + d.z * t * f; } } };
  dom.style.touchAction = 'none'; dom.style.cursor = 'grab';
  dom.addEventListener('contextmenu', e => e.preventDefault());
  dom.addEventListener('pointerdown', e => { if (document.activeElement !== document.body) document.activeElement?.blur?.(); flight = null; zoom = 0; dom.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button, mod: e.ctrlKey || e.shiftKey || e.metaKey }); moved = 0; dom.style.cursor = 'grabbing'; start(); });
  dom.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) drag(p.x, p.y, dx, dy); else if (twist) { const l = [...pts.values()], d = Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y), a = Math.atan2(l[1].y - l[0].y, l[1].x - l[0].x), x = (l[0].x + l[1].x) / 2, y = (l[0].y + l[1].y) / 2; let da = a - twist.a; da = Math.atan2(Math.sin(da), Math.cos(da)); gy = yaw += da; if (street()) gp = clamp(gp + (y - twist.y) * .003, -1.2, 1.3); else gp = pitch = clamp(pitch + (y - twist.y) * .003, -1.5, -.06); wheel(Math.log(twist.d / d) * 4, x, y); twist = { d, a, x, y }; } });
  const end = e => { if (!pts.delete(e.pointerId)) return; dom.style.cursor = 'grab'; start(); }; dom.addEventListener('pointerup', end); dom.addEventListener('pointercancel', end);
  let tap = 0; dom.addEventListener('pointerup', e => { if (e.pointerType !== 'touch' || moved > 12) return; const t = performance.now(); if (t - tap < 320) go(e.clientX, e.clientY); tap = t; });
  const go = (x, y) => { const h = aim(x, y); if (h.sky) return; if (h.house) { h.p.addScaledVector(h.d, -.8); if (!street()) { const [sx, sy] = spot(h.p.x, -h.p.z); land(V(sx, 0, -sy)); return; } } land(h.p); used(); };
  dom.addEventListener('dblclick', e => go(e.clientX, e.clientY));
  const wheel = (n, x, y) => { if (flight) return; if (street()) { if (n > 0) { zoom += n; if (zoom > .8) rise(); } else walk.addScaledVector(V(-Math.sin(yaw), 0, -Math.cos(yaw)), Math.min(-n * 7, 12)); return; } zoom = clamp(zoom + n, -4, 4); zoomAt.set(x, y); };
  dom.addEventListener('wheel', e => { e.preventDefault(); wheel(clamp(e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1) / 100, -1.5, 1.5), e.clientX, e.clientY); used(); }, { passive: false });

  // --- keys work by position, so any keyboard layout is fine
  const KEY = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', KeyE: 'u', PageUp: 'u', KeyQ: 'd', PageDown: 'd', ShiftLeft: 'run', ShiftRight: 'run' };
  addEventListener('keydown', e => { const k = KEY[e.code]; if (!k || e.ctrlKey || e.altKey || e.metaKey || e.target.type === 'range' && e.code.startsWith('Arrow')) return; if (k !== 'run') { if (flight) flight = null; e.preventDefault(); used(); } keys.add(k); });
  addEventListener('keyup', e => keys.delete(KEY[e.code])); addEventListener('blur', () => { keys.clear(); pts.clear(); grab = twist = null; });

  // --- a short line of help for the mode you are in; it leaves once you have used it for a while
  let left = { air: 6, street: 6 }, shown = ''; const TXT = { air: 'Sürüklə: xəritəni çək · Sağ düymə: fırlat · Təkər: yaxınlaş · İki klik: küçəyə en · W A S D: hərəkət', street: 'Sürüklə: ətrafa bax · W A S D: gəz · Shift: qaç · İki klik: ora get · Təkər geri: yuxarı qalx' };
  let lastUse = 0; function used() { const t = performance.now(); if (t - lastUse < 1200) return; lastUse = t; left[street() ? 'street' : 'air']--; }
  dom.addEventListener('pointerup', () => { if (moved > 20) used(); });

  const out = () => { camera.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')); const cp = Math.cos(pitch), d = V(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp), h = alt(), t = d.y < -.03 ? clamp(h / -d.y, 3, 700) : clamp(h * 12, 25, 700); target.copy(pos).addScaledVector(d, t); last.p.copy(pos); last.t.copy(target); };
  const read = () => { const d = V(0, 0, 0).subVectors(target, pos), l = d.length() || 1; gy = yaw = Math.atan2(-d.x, -d.z); gp = pitch = Math.asin(clamp(d.y / l, -1, 1)); flight = null; zoom = 0; walk.set(0, 0, 0); };
  const vel = V(0, 0, 0);
  function update(dt = 0) {
    if (last.p.distanceToSquared(pos) > 1e-6 || last.t.distanceToSquared(target) > 1e-6) { const keep = pts.size && last.t.distanceToSquared(target) < 1e-6; if (!keep) read(); }
    if (flight) { const f = flight; f.t = Math.min(1, f.t + dt / f.s); const h = ease(Math.min(1, f.t * 1.18)), v = ease(f.t); pos.x = f.a.x + (f.b.x - f.a.x) * h; pos.z = f.a.z + (f.b.z - f.a.z) * h; pos.y = f.a.y + (f.b.y - f.a.y) * v + f.up * Math.sin(Math.PI * f.t); gy = yaw = f.y0 + (f.y1 - f.y0) * v; gp = pitch = f.p0 + (f.p1 - f.p0) * v;
      if (h < 1) pos.y = Math.max(pos.y, g(pos.x, pos.z) + EYE, f.t < .84 ? roof(pos.x, -pos.z) + 2 : -1e9); if (f.t >= 1) flight = null; }
    else if (dt) { const low = street(), k = 1 - Math.exp(-dt * 20), turn = (keys.has('tl') - keys.has('tr')) * dt * 1.7; gy += turn; if (!low) { yaw += turn; } yaw += (gy - yaw) * k; pitch += (gp - pitch) * k;
      const f = keys.has('f') - keys.has('b'), s = keys.has('r') - keys.has('l'), up = keys.has('u') - keys.has('d'), n = Math.hypot(f, s) || 1, sp = low ? (keys.has('run') ? 13 : 5) : clamp(alt() * .9, 14, 320) * (keys.has('run') ? 2 : 1), sy = Math.sin(yaw), cy = Math.cos(yaw);
      vel.lerp(V((-sy * f + cy * s) / n * sp, up * (low ? 14 : clamp(alt() * .8, 12, 220)), (-cy * f - sy * s) / n * sp), 1 - Math.exp(-dt * (low ? 11 : 6)));
      const wk = 1 - Math.exp(-dt * 7), wx = walk.x * wk, wz = walk.z * wk; walk.x -= wx; walk.z -= wz; const mx = vel.x * dt + wx, mz = vel.z * dt + wz;
      if (low && up <= 0) { const steps = Math.max(1, Math.ceil(Math.hypot(mx, mz) / .5)); for (let i = 0; i < steps; i++) { const q = free(pos.x + mx / steps, -(pos.z + mz / steps)); if (!q) break; pos.x = q[0]; pos.z = -q[1]; } const y = g(pos.x, pos.z) + EYE; pos.y += (y - pos.y) * (1 - Math.exp(-dt * 10)); if (pos.y < y - .5) pos.y = y - .5; }
      else { pos.x += mx; pos.z += mz; pos.y = Math.min(pos.y + vel.y * dt, top); const r = roof(pos.x, -pos.z) + 3; if (pos.y < r) pos.y += (r - pos.y) * (1 - Math.exp(-dt * 9)) + .02;
        if (up < 0 && alt() < 9 && r < -1e8) { pos.y = g(pos.x, pos.z) + 6.9; gp = Math.max(gp, -.1); const q = spot(pos.x, -pos.z); pos.x = q[0]; pos.z = -q[1]; } }
      if (!low && Math.abs(zoom) > .002) { const z = zoom * (1 - Math.exp(-dt * 9)); zoom -= z; const h = aim(zoomAt.x, zoomAt.y, 1400), dist = h.t; if (z < 0 && (alt() < 16 || dist < 22) && !h.sky) land(h.p.clone().sub(pos).setLength(Math.min(dist, 45)).add(pos)); else { const c = Math.exp(z * .32) - 1; pos.addScaledVector(h.d, clamp(-c * Math.min(dist, 900), -200, 200)); if (pos.y > top) pos.y = top; } }
      if (low && zoom > 0) zoom = Math.max(0, zoom - dt * 1.5); }
    hold(); const fl = g(pos.x, pos.z) + (flight || street() ? EYE - .3 : EYE); if (pos.y < fl) pos.y = fl; out();
    if (hint && dt) { const m = street() ? 'street' : 'air', t = left[m] > 0 ? TXT[m] : ''; if (t !== shown) { shown = t; if (t) hint.textContent = t; hint.style.opacity = t ? 1 : 0; } }
  }
  return { target, update, aim, go, free, keys, gates, get street() { return street(); }, get flying() { return !!flight; }, get yaw() { return yaw; }, get pitch() { return pitch; } };
}
