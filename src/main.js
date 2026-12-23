import * as THREE from 'three';
import { roam } from './move.js';
import { bake } from './bake.js';
import { LOOK } from './style.js';
import { SUN, patchFog, makeSky } from './sky.js';
import { facadeMaterial } from './facade.js';
import { heightSampler, paintMask, makeGround, makeSea } from './ground.js';
import { makeBuildings, makeQuay, balconies } from './buildings.js';
import { addLandmarks, metroSign } from './landmarks.js';
import { makeKerbs, makePaint, addMasonry, makePools, makeProps } from './streets.js';
import { makeMonuments } from './monuments.js';
import { makeDress } from './dress.js';
import { makeTrees } from './trees.js';
import { photoShapes } from './photo.js';

const q = new URLSearchParams(location.search);
patchFog();
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = LOOK.exposure;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xb8c4c8, LOOK.fog);
const camera = new THREE.PerspectiveCamera(48, 1, .5, 7000);

const city = await (await fetch('/city.json')).json();
const ground = heightSampler(city.terrain);
const mask = paintMask(city), shared = { ...bake(renderer), ...mask.uniforms, sunGLSL: SUN.toArray().map(v => v.toFixed(5)).join(',') };
makeSky(renderer, scene); scene.environmentIntensity = LOOK.env;

const sun = new THREE.DirectionalLight(LOOK.sun, LOOK.power);
sun.position.copy(SUN).multiplyScalar(900).add(new THREE.Vector3(0, 0, 0)); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -590, right: 590, top: 420, bottom: -420, near: 200, far: 1700 });
sun.shadow.mapSize.set(Math.min(4096, renderer.capabilities.maxTextureSize), Math.min(4096, renderer.capabilities.maxTextureSize)); sun.shadow.bias = -.0004; sun.shadow.normalBias = .22; sun.shadow.radius = 1.4;
scene.add(sun, sun.target);

const { sunGLSL, ...tex } = shared, mat = facadeMaterial(shared);
const kerbs = makeKerbs(city, mask.kerbs, ground, mask.roadAt, mat); let sign; const land = makeGround(city, tex), sea = makeSea(city, tex), houses = makeBuildings(city, mat, ground, at => { sign = addLandmarks(city, at, ground); addMasonry(city, at, ground, mask.roadAt); photoShapes(city, at, ground); }), trees = makeTrees(city, ground);
scene.add(land, sea, houses, makeQuay(city, mat), trees, metroSign(sign), kerbs, makePaint(city, ground, mask.roadAt));
const dress = makeDress(city, ground, Math.min(8, renderer.capabilities.getMaxAnisotropy())); scene.add(dress, makeMonuments(city, ground));
const props = makeProps(city, ground, mask.roadAt, balconies, dress.userData.terrace), pool = new THREE.MeshStandardMaterial({ color: 0x1d5560, roughness: .08 }); scene.add(props, makePools(city, { ground, water: pool }));

const cam = (q.get('cam') || '420,38,150,120,-8,0').split(',').map(Number);
camera.position.set(cam[0], cam[1], cam[2]);
const ctl = roam(camera, renderer.domElement, city, ground, { hint: document.getElementById('hint') }); ctl.target.set(cam[3], cam[4], cam[5]);

let ratio = Math.min(devicePixelRatio, 1.25);
const fit = () => { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', fit); fit(); ctl.update();

await renderer.compileAsync(scene, camera);
renderer.render(scene, camera);
renderer.shadowMap.autoUpdate = false; // nothing that casts a shadow moves
document.getElementById('load').style.opacity = 0; setTimeout(() => document.getElementById('load').remove(), 600);

const stats = q.has('stats') && document.body.appendChild(Object.assign(document.createElement('div'), { id: 'stats' }));
const timer = new THREE.Timer(); timer.connect(document);
let acc = 0, frames = 0, slow = 0, fast = 0;
renderer.setAnimationLoop(() => {
  timer.update(); const dt = timer.getDelta(), t = timer.getElapsed();
  ctl.update(Math.min(dt, .4));
  dress.userData.uT.value = sea.userData.uT.value = trees.userData.uT.value = t;
  props.userData.cull(camera); houses.userData.cull(camera); trees.userData.cull(camera); kerbs.userData.cull(camera); dress.userData.cull(camera);
  renderer.render(scene, camera);
  acc += dt; frames++;
  if (acc >= 1) { const fps = frames / acc; // trade resolution for smoothness on weak GPUs
    slow = fps < 40 ? slow + 1 : 0; fast = fps > 57 ? fast + 1 : 0; const old = ratio;
    if (fps < 8 || !document.hasFocus()) slow = 0; // hidden or throttled window, not a slow GPU
    if (slow > 1) { ratio = Math.max(.7, ratio - .12); slow = 0; } else if (fast > 12) { ratio = Math.min(Math.min(devicePixelRatio, 1.25), ratio + .06); fast = 0; }
    if (ratio !== old && !q.has('fixed')) fit(); else ratio = old;
    window.__s = { fps: +fps.toFixed(1), ratio: +ratio.toFixed(2), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, size: renderer.domElement.width + 'x' + renderer.domElement.height };
    if (stats) stats.textContent = Object.entries(window.__s).map(e => e.join(': ')).join('\n');
    acc = frames = 0; }
});
window.__g = { renderer, scene, camera, ctl, ground, trees: trees.userData.count, ...props.userData };
