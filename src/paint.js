// The painted look with a day and night cycle, on the whole map (or, from resm.html, the Maiden Tower quarter only).
import * as THREE from 'three';
import { roam } from './move.js';
import { bake } from './bake.js';
import { facadeMaterial } from './facade.js';
import { heightSampler, paintMask, makeGround, makeSea } from './ground.js';
import { makeBuildings, makeQuay, balconies } from './buildings.js';
import { PART } from './style.js';
import { addLandmarks, metroSign } from './landmarks.js';
import { makeKerbs, makePaint, addMasonry, makePools, makeProps } from './streets.js';
import { makeMonuments } from './monuments.js';
import { makeDress } from './dress.js';
import { floods, farLamps } from './lights.js';
import { garlands } from './garlands.js';
import { near as inZone } from './zone.js';
import { makeTrees } from './trees.js';
import { photoShapes } from './photo.js';
import { slowShadows } from './shadow.js';
import { U, setHour, lightDir, seaColor, brushTexture, patchPaint, bindPaint, makeDome, lampMap, lampHalos } from './day.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), CX = PART ? 172 : 0, CY = PART ? 2 : 0, R = PART ? 165 : 640, FAR = 460, BOX = PART ? 185 : 640;
patchPaint(2 * BOX); U.uBrush.value = brushTexture(); U.uMist.value.set(...(PART ? [CX, -CY, 135, 380] : [0, 0, 1650, 2050]));
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xffffff, PART ? .0011 : .00036);
const camera = new THREE.PerspectiveCamera(48, 1, .5, 6000);

const full = await (await fetch('/city.json')).json(), dist = (x, y) => Math.hypot(x - CX, y - CY), ground = heightSampler(full.terrain);
// for the sample, everything outside the circle is dropped before anything is built; shops point at buildings by number, so renumber them
const inside = (x, y) => dist(x, y) < R, keep = new Map(), S = full.street, at = (l, i = 0) => (l || []).filter(e => inside(e[i], e[i + 1]));
const buildings = PART && full.buildings.filter((b, i) => b.r.some(p => inside(...p)) && keep.set(i, keep.size)), rest = PART && full.buildings.filter((b, i) => !keep.has(i) && b.r.every(p => dist(...p) < FAR));
const city = PART && { ...full, crop: inside, buildings, walls: full.walls.filter(w => (w.ring || w.line).some(p => inside(...p))),
  areas: full.areas.filter(a => a.k !== 'park' || a.p.some(p => dist(...p) < 700)), water: full.water.filter(w => inside(...w[0])), crossings: at(full.crossings), junctions: at(full.junctions), trees: at(full.trees),
  furniture: Object.fromEntries(Object.entries(full.furniture).map(([k, l]) => [k, at(l)])),
  street: { ...S, doors: at(S.doors), pipes: at(S.pipes), monuments: at(S.monuments, 1), atms: at(S.atms), plates: at(S.plates), signs: at(S.signs, 1), stops: at(S.stops), fountains: at(S.fountains), lifts: at(S.lifts), lines: S.lines.filter(l => l[2].some(p => inside(...p))),
    shops: S.shops.filter(s => inside(s[0], s[1]) && keep.has(s[8])).map(s => { const c = [...s]; c[8] = keep.get(s[8]); return c; }) } };
const roads = PART ? full.roads.filter(r => r.p.some(p => dist(...p) < 520)) : full.roads, part = !PART ? full : { ...city, roads: roads.filter(r => r.p.some((p, i) => inside(...p) || i && dist((p[0] + r.p[i - 1][0]) / 2, (p[1] + r.p[i - 1][1]) / 2) < R)) };

const mask = paintMask(!PART ? full : { ...full, roads, buildings: full.buildings.filter(b => dist(...b.r[0]) < 300) }), tex = { ...bake(renderer), ...mask.uniforms };
const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1), mid = new THREE.Vector3(CX, ground(CX, CY) + 8, -CY);
Object.assign(sun.shadow.camera, PART ? { left: -BOX, right: BOX, top: 150, bottom: -150, near: 60, far: 760 } : { left: -BOX, right: BOX, top: 560, bottom: -560, near: 100, far: 1900 }); sun.castShadow = true;
const MAP = PART ? 2048 : Math.min(4096, renderer.capabilities.maxTextureSize); sun.shadow.mapSize.set(MAP, MAP); sun.shadow.bias = -.0006; sun.shadow.normalBias = .3; sun.shadow.radius = PART ? 2.2 : 1.5; sun.target.position.copy(mid);
scene.add(sun, sun.target, hemi);

let sign; const mat = facadeMaterial({ ...tex, sunGLSL: '0.,1.,0.' }), kerbs = makeKerbs(part, PART ? mask.kerbs.filter(s => inside(s[0], s[1])) : mask.kerbs, ground, mask.roadAt, mat), sea = makeSea(part, tex);
const houses = makeBuildings(part, mat, ground, bag => { sign = addLandmarks(part, bag, ground); addMasonry(part, bag, ground, mask.roadAt); photoShapes(part, bag, ground); }), trees = makeTrees(part, ground);
const dress = makeDress(part, ground, 4), props = makeProps(part, ground, mask.roadAt, balconies, dress.userData.terrace), lamps = props.userData.lampsAt, posts = props.userData.posts;
scene.add(makeGround(part, tex), sea, houses, makeQuay(part, mat), trees, kerbs, makePaint(part, ground, mask.roadAt), dress, makeMonuments(part, ground), props, makePools(part, { ground, water: new THREE.MeshStandardMaterial({ color: 0x2f7d86, roughness: .08 }) }));
if (PART) scene.add(backdrop()); else scene.add(metroSign(sign));
const far = PART ? [] : farLamps(part, inZone);
lampMap([...lamps.map(l => [l[0], l[1], 15, .95]), ...far.filter(l => Math.abs(l[0]) < 1100 && Math.abs(l[1] - 90) < 1100).map(l => [l[0], l[1], 17, .8]), ...floods(part), ...part.street.shops.map(s => [s[0] + s[3] * 1.6, s[1] - s[2] * 1.6, 7.5, .62]), ...posts.map(l => [l[0], l[1], 9, .7]), ...(PART ? [] : garlands(null, part, ground).map(c => [...c, 13, .45])), ...towerLights()], ground, ...(PART ? [CX, CY, 2 * R + 40] : [0, 90, 2200]));
const halos = lampHalos(lamps, ground, posts, far); scene.add(halos, makeDome()); bindPaint(scene); scene.updateMatrixWorld(); const caster = slowShadows(renderer, scene, sun);

// plain blocks behind the sample, softened by the mist, so the quarter does not float in the void
function backdrop() {
  const p = [], c = [], n = [], k = new THREE.Color();
  rest.forEach((b, j) => { const r = b.r, top = b.t + b.h, lo = b.g - 2; k.set([0xd9c39c, 0xcdb48c, 0xe2d2b2, 0xc4ab88][j % 4]); const v = (a, y) => { p.push(a[0], y, -a[1]); c.push(k.r, k.g, k.b); };
    for (let i = 0; i < r.length; i++) { const a = r[i], q = r[(i + 1) % r.length], L = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1; for (const [e, y] of [[a, lo], [q, lo], [q, top], [a, lo], [q, top], [a, top]]) { v(e, y); n.push((q[1] - a[1]) / L, 0, (q[0] - a[0]) / L); } }
    k.set(0xa58d78); for (const t of THREE.ShapeUtils.triangulateShape(r.map(e => new THREE.Vector2(...e)), [])) for (const i of t) { v(r[i], top); n.push(0, 1, 0); } });
  const g = new THREE.BufferGeometry(); for (const [name, a] of [['position', p], ['color', c], ['normal', n]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, 3));
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }));
}
function towerLights() { // floodlights at the foot of the Maiden Tower, round the drum and along its buttress
  const [cx, cy] = [170.9, -5.65], at = (x, y) => [cx + x, cy + y, 7.5, .34, 1]; // round the drum, along the buttress and before the bastions
  return [...Array.from({ length: 9 }, (_, i) => { const a = 1.25 + i * .5; return at(Math.cos(a) * 9.6, Math.sin(a) * 9.6); }), at(11, -6.4), at(15.5, -9.2), at(21.6, -9.3), at(27, -11.6), at(33.6, -7), at(21.6, 6)]; }

const cam = (q.get('cam') || (PART ? '192,18,88,166,-6,-14' : '330,60,330,-130,45,470')).split(',').map(Number); camera.position.set(cam[0], cam[1], cam[2]);
const ctl = roam(camera, renderer.domElement, part, ground, { centre: [CX, CY], limit: PART ? R - 10 : 1600, top: PART ? 260 : 900, hint: $('hint') }); ctl.target.set(cam[3], cam[4], cam[5]);
let ratio = Math.min(devicePixelRatio, 1.25);
const fit = () => { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); halos.material.uniforms.uPx.value = innerHeight * ratio; };
addEventListener('resize', fit); fit(); ctl.update();

// time of day
const PRESET = [['Səhər', 7.6], ['Günorta', 12.8], ['Axşam', 17.6], ['Alatoran', 19.7], ['Gecə', 22.5]];
const BACK = PART ? 400 : 950, STEP = .006;
let hour = +(q.get('saat') || 17.6), goal = null, run = false, shadows = 0; const cast = new THREE.Vector3(), spot = new THREE.Vector3(), aim = new THREE.Vector3();
const seaMat = sea.material, label = h => String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(Math.floor(h * 60 % 60)).padStart(2, '0');
function show(force) {
  setHour(hour, sun, hemi); seaMat.color.copy(seaColor);
  // the shadow window follows the view once it leaves the middle of the map
  if (!PART) { const x = ctl.target.x, z = ctl.target.z, d = Math.hypot(x, z), k = Math.max(0, d - 300) / (d || 1); aim.set(x * k, mid.y, z * k); }
  // the sun moves in small steps, together with its shadow
  const shift = !PART && Math.hypot(aim.x - mid.x, aim.z - mid.z) > 60;
  if ((force || shift || cast.angleTo(lightDir) > STEP) && !(caster.busy && !force)) { if (!PART) { mid.x = aim.x; mid.z = aim.z; } caster.move(spot.copy(mid).addScaledVector(lightDir, BACK), force, mid); cast.copy(lightDir); shadows++; }
  $('hour').value = hour % 24; $('clock').textContent = label(hour); buttons.forEach((b, i) => b.setAttribute('aria-pressed', i < 5 ? !run && Math.abs((goal ?? hour) % 24 - PRESET[i][1]) < .03 : run));
}
const buttons = [...PRESET.map(p => p[0]), 'Dövr'].map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { if (i < 5) { run = false; goal = PRESET[i][1]; if (goal < hour - .01) goal += 24; } else { run = !run; goal = null; } show(); }; $('row').append(b); return b; });
$('hour').oninput = e => { run = false; goal = null; hour = +e.target.value; show(); };

show(true); await renderer.compileAsync(scene, camera); renderer.render(scene, camera);
$('load').style.opacity = 0; setTimeout(() => $('load').remove(), 600);
const timer = new THREE.Timer(); timer.connect(document); let acc = 0, frames = 0, slow = 0, fast = 0;
renderer.setAnimationLoop(() => {
  timer.update(); const dt = Math.min(timer.getDelta(), .4), t = timer.getElapsed();
  if (run) { hour = (hour + dt * .4) % 24; show(); }
  else if (goal !== null) { hour += Math.min(goal - hour, dt * Math.max(.5, (goal - hour) * 1.8)); if (goal - hour < .004) { hour = goal % 24; goal = null; } show(); }
  if (cast.angleTo(lightDir) > STEP || !PART && frames % 15 === 0) show(); // catch up once the previous shadow is finished
  ctl.update(dt);
  dress.userData.uT.value = sea.userData.uT.value = trees.userData.uT.value = U.uSkyT.value = t; props.userData.cull(camera); houses.userData.cull(camera); trees.userData.cull(camera); kerbs.userData.cull(camera); dress.userData.cull(camera);
  renderer.render(scene, camera);
  acc += dt; frames++; if (acc >= 1) { const fps = frames / acc; slow = fps < 40 && fps > 8 && document.hasFocus() ? slow + 1 : 0; fast = fps > 57 ? fast + 1 : 0; const old = ratio;
    if (slow > 1) { ratio = Math.max(.7, ratio - .12); slow = 0; } else if (fast > 12) { ratio = Math.min(devicePixelRatio, 1.25, ratio + .06); fast = 0; } if (ratio !== old && !q.has('fixed')) fit(); else ratio = old; acc = frames = 0; }
});
window.__g = { renderer, scene, camera, ctl, ground, sun, set: h => { run = false; goal = null; hour = h; show(true); }, caster, get shadows() { return shadows; }, info: { buildings: part.buildings.length, lamps: lamps.length, shops: part.street.shops.length, trees: trees.userData.count } };
