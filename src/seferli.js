// Furniture of İslam Səfərli street after its 2026 renewal, from the opening photographs (crossmedia.az, aztv.az, nocomment.az):
// shrub beds along both sides, long concrete seats with brown-red slats, backed benches, bent black lamps, white tapered tubs.
// The beds follow the measured gap between the houses; how many of each thing stands there is estimated.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function shrubKinds(paint) {
  // shrub cushions: leaves with a few blossoms, one unit wide
  const cushion = (leaf, bloom, seed) => { let s = seed; const R = () => (s = s * 16807 % 2147483647) / 2147483647, p = []; for (let i = 0; i < 11; i++) { const a = R() * 6.283, r = .5 * Math.sqrt(R()), h = .16 + R() * .3; p.push(paint(new THREE.IcosahedronGeometry(.19 + R() * .13, 1).scale(1, .85, 1).translate(Math.cos(a) * r, h, Math.sin(a) * r), leaf[i % leaf.length])); } for (let i = 0; i < 12 && bloom; i++) { const a = R() * 6.283, r = .5 * Math.sqrt(R()); p.push(paint(new THREE.IcosahedronGeometry(.055, 0).translate(Math.cos(a) * r, .52 + R() * .18, Math.sin(a) * r), bloom)); } return mergeGeometries(p); };
  return [cushion([0x4c6b2a, 0x5d7c33, 0x3c5a26], 0, 7), cushion([0x3f5a28, 0x4f6d30], 0xb8301c, 19), cushion([0x6f8a3c, 0x59742f], 0xd98a1e, 31), cushion([0x33502a, 0x2c4524], 0, 43)];
}

export function seferliItems(city, paint) {
  const bx = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c), WOOD = 0x8f3b22, CON = 0xb9b8b3, out = [], lamps = [];
  const kinds = shrubKinds(paint), shrubs = [[], [], [], []], seats = [], backs = [], tubs = [];
  let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (const [x, y, a, len, wid, side, k] of city.beds) { const u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]], at = (p, q) => [x + u[0] * p + n[0] * q, y + u[1] * p + n[1] * q];
    for (let p = -len / 2 + .5; p < len / 2 - .3; p += .85) for (let q = -wid / 2 + .4; q < wid / 2 - .2; q += .8) shrubs[Math.floor(R() * 4)].push([...at(p + (R() - .5) * .4, q + (R() - .5) * .3), R() * 6.28]);
    const inner = -side * wid / 2, face = side > 0 ? a : a + Math.PI; if (k % 3 === 0) seats.push([...at(0, inner - side * .1), face]); else if (k % 3 === 1) backs.push([...at(len / 4, inner + side * .2), face]); else tubs.push([...at(-len / 2 - .9, inner + side * .4), a]);
    if (k % 2 === 0) { const c = at(len / 2 - .5, inner + side * .5); lamps.push([...c, side > 0 ? a : a + Math.PI]); } }
  const seat = () => { const p = [], sh = new THREE.Shape([[-1.9, 0], [1.5, 0], [1.5, .46], [-1.2, .46]].map(q => new THREE.Vector2(...q))); p.push(paint(new THREE.ExtrudeGeometry(sh, { depth: .78, bevelEnabled: false }).translate(0, 0, -.39), CON)); for (let i = 0; i < 7; i++) p.push(bx(2.5, .05, .085, .2, .49, -.33 + i * .11, WOOD)); return mergeGeometries(p); };
  const back = () => { const p = [bx(.12, .42, .5, -.8, .21, 0, CON), bx(.12, .42, .5, .8, .21, 0, CON), bx(1.75, .1, .5, 0, .39, 0, CON)]; for (let i = 0; i < 4; i++) p.push(bx(1.8, .04, .1, 0, .46, .18 - i * .12, WOOD)); for (let i = 0; i < 3; i++) p.push(bx(1.8, .1, .04, 0, .6 + i * .14, -.27 - i * .03, WOOD)); return mergeGeometries(p); };
  const lamp = lite => { const n = lite ? 4 : 8, q = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 3.6, 0], [0, 5.2, .25], [0, 6.2, .8], [0, 6.75, 1.6]].map(v => new THREE.Vector3(...v))); return mergeGeometries([paint(new THREE.TubeGeometry(q, lite ? 5 : 18, .065, n), 0x17191b), paint(new THREE.CylinderGeometry(.13, .13, .5, n).translate(0, .25, 0), 0x17191b), paint(new THREE.CylinderGeometry(.09, .15, .32, n).rotateX(-.35).translate(0, 6.62, 1.72), 0x17191b), paint(new THREE.CylinderGeometry(.13, .13, .03, n).rotateX(-.35).translate(0, 6.45, 1.78), 0xfff1d0)]); };
  const tub = () => mergeGeometries([paint(new THREE.CylinderGeometry(.46, .32, .85, 4).rotateY(Math.PI / 4).translate(0, .43, 0), 0xe3e1da), paint(new THREE.IcosahedronGeometry(.42, 1).translate(0, 1.05, 0), 0x4c6b2a)]);
  kinds.forEach((g, i) => out.push([g, shrubs[i], null, 130])); out.push([seat(), seats, null, 220], [back(), backs, null, 200], [tub(), tubs, null, 220], [lamp(), lamps, null, 330, lamp(true)]);
  return { items: out, lamps: lamps.map(l => [...l, [1.78, 6.42]]) };
}
