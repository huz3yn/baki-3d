// Moving sun without stutter: the next shadow map is drawn a slice per frame into a spare map,
// and the finished map replaces the old one together with the light direction.
import * as THREE from 'three';

export function slowShadows(renderer, scene, sun, budget = 190000) {
  const twin = sun.clone(false); twin.target = new THREE.Object3D(); twin.target.position.copy(sun.target.position); twin.shadow = sun.shadow.clone(); twin.shadow.camera = sun.shadow.camera.clone(); twin.shadow.map = null; twin.shadow.needsUpdate = true;
  const slices = []; let load = 1e9, job = -1, ready = false; const at = new THREE.Vector3(), direct = renderer.shadowMap.render, clear = renderer.clear;
  // every caster belongs to one slice; what the camera culls still has to cast
  scene.traverse(m => { if (!m.isMesh || !m.castShadow) return; const g = m.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.count ?? 1); if (load + t > budget) { slices.push([]); load = 0; } slices[slices.length - 1].push(m); load += t; });
  const draw = (k, camera, first) => { const list = slices[k], seen = list.map(m => m.visible); list.forEach(m => { m.visible = true; }); if (!first) renderer.clear = () => {}; renderer.shadowMap.needsUpdate = twin.shadow.needsUpdate = true;
    try { direct.call(renderer.shadowMap, [twin], { visible: true, layers: camera.layers, children: list, traverse: f => scene.traverse(f) }, camera); } finally { renderer.clear = clear; list.forEach((m, i) => { m.visible = seen[i]; }); } };
  const swap = () => { const s = sun.shadow, t = twin.shadow; [s.map, t.map] = [t.map, s.map]; s.matrix.copy(t.matrix); sun.position.copy(twin.position); sun.target.position.copy(twin.target.position); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); job = -1; };
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.render = (lights, target, camera) => { if (job < 0) return; const n = ready ? 1 : slices.length; for (let i = 0; i < n; i++) draw(job, camera, job++ === 0); if (job >= slices.length) { swap(); ready = true; } };
  return { slices: slices.length, get busy() { return job >= 0; }, move(position, now, aim = twin.target.position) { if (now) ready = false; else if (job >= 0) return false; at.copy(position); twin.position.copy(at); twin.target.position.copy(aim); twin.target.updateMatrixWorld(); twin.updateMatrixWorld(); job = 0; return true; } };
}
