// Surfaces are generated once on the GPU into two mip-mapped texture arrays,
// so scene shaders do cheap lookups instead of per-pixel noise.
import * as THREE from 'three';

export const L = { ASHLAR: 0, PLASTER: 1, COBBLE: 2, ASPHALT: 3, GRASS: 4, TILE: 5, ROOF: 6, RUBBLE: 7, WATER: 8 };
const LAYERS = 9, SIZE = 1024;

const noise = /* glsl */`
precision highp float;
uniform highp int uLayer; varying vec2 vUv;
float h1(vec2 p){ p = fract(p * vec2(.1031, .1030) + .137); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.31 + p.y * 3.7); }
vec2 h2(vec2 p){ return vec2(h1(p), h1(p + 71.7)); }
float vn(vec2 p, float n){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h1(mod(i, n)), h1(mod(i+vec2(1,0), n)), f.x), mix(h1(mod(i+vec2(0,1), n)), h1(mod(i+vec2(1,1), n)), f.x), f.y); }
float fbm(vec2 uv, float n){ float a = .5, s = 0.; for(int i = 0; i < 5; i++){ s += a * vn(uv * n + float(i) * n, n); n *= 2.; a *= .5; } return s / .97; }
// staggered masonry: returns distance to the joint (m-ish), block id
vec3 blocks(vec2 uv, float rows, float cols, float jit, float wob){
  uv += (vec2(fbm(uv, 16.), fbm(uv + .37, 16.)) - .5) * wob;
  float y = uv.y * rows, r = mod(floor(y), rows);
  float x = uv.x * cols + mod(r, 2.) * .5 + (h1(vec2(r, 3.)) - .5) * jit;
  float c = floor(x), fx = x - c;
  float e0 = (h1(vec2(mod(c, cols), r + 9.)) - .5) * jit, e1 = (h1(vec2(mod(c + 1., cols), r + 9.)) - .5) * jit;
  if (fx < e0) { c -= 1.; fx += 1.; e1 = e0; e0 = (h1(vec2(mod(c, cols), r + 9.)) - .5) * jit; }
  else if (fx > 1. + e1) { c += 1.; fx -= 1.; e0 = e1; e1 = (h1(vec2(mod(c + 1., cols), r + 9.)) - .5) * jit; }
  float dx = min(fx - e0, 1. + e1 - fx) / cols, dy = min(fract(y), 1. - fract(y)) / rows;
  return vec3(min(dx, dy), h1(vec2(mod(c, cols), r)), h1(vec2(mod(c, cols) + 31., r + 7.)));
}
// rgb albedo (linear), a height 0..1
vec4 surf(vec2 uv, out float rough){
  rough = .9; float f = fbm(uv, 8.), g = fbm(uv + .5, 64.), big = fbm(uv + .2, 3.); rough = .9;
  if (uLayer == 0) { // sawn Absheron limestone, 4 m tile
    vec3 b = blocks(uv, 10., 5., .12, .0012); float j = smoothstep(.0006, .0026, b.x);
    float pit = smoothstep(.66, .8, fbm(uv + .1, 90.)) * .5;
    vec3 c = mix(vec3(.66,.53,.36), vec3(.78,.68,.51), b.y) * (.8 + .22 * f + .16 * g) * mix(.9, 1.06, b.z);
    c = mix(c * .55, c, j) * (1. - pit * .35); return vec4(c, j * (.62 + .1 * b.z) + g * .14 - pit * .16);
  }
  if (uLayer == 1) { // lime plaster with stains
    float cr = smoothstep(.012, .0, abs(fbm(uv + .8, 5.) - .5)) * smoothstep(.5, .7, big);
    vec3 c = vec3(.76,.7,.6) * (.78 + .3 * big + .1 * g) * (1. - cr * .3); return vec4(c, .5 + g * .22 + f * .15 - cr * .25);
  }
  if (uLayer == 2) { // worn stone setts, 3 m tile
    vec3 b = blocks(uv, 20., 12., .5, .009); float j = smoothstep(.001, .0095, b.x);
    vec3 c = mix(vec3(.36,.33,.285), vec3(.52,.47,.39), b.y) * (.72 + .4 * g + .16 * f);
    rough = mix(.95, .62 + .2 * g, j); return vec4(mix(vec3(.17,.15,.12), c, j), j * (.65 + .25 * b.z) + g * .1);
  }
  if (uLayer == 3) { // asphalt
    float s = vn(uv * 256., 256.), cr = smoothstep(.007, .0, abs(fbm(uv + .33, 4.) - .52));
    rough = .86; return vec4(vec3(.075,.077,.08) * (.7 + .5 * s + .3 * big) * (1. - cr * .4), .4 + s * .35 - cr * .3);
  }
  if (uLayer == 4) { // dry-ish lawn
    float s = vn(uv * vec2(256., 128.), 128.);
    rough = 1.; return vec4(mix(vec3(.07,.105,.03), vec3(.2,.2,.075), big * .55 + s * .4 - .12) * (.6 + .7 * g), .3 + s * .4 + f * .3);
  }
  if (uLayer == 5) { // granite pavement slabs, 3 m tile
    vec3 b = blocks(uv, 8., 5., 0., 0.); float j = smoothstep(.0004, .002, b.x);
    vec3 c = mix(vec3(.335,.315,.28), vec3(.385,.362,.322), b.y) * (.84 + .3 * g) * (.88 + .2 * big);
    rough = .72; return vec4(mix(c * .45, c, j), j * .6 + g * .1);
  }
  if (uLayer == 6) { // bitumen felt, patched and dusty
    vec3 b = blocks(uv, 4., 2., .5, .01); float j = smoothstep(.0, .004, b.x);
    vec3 c = mix(vec3(.2,.185,.165), vec3(.36,.325,.27), smoothstep(.25, .8, big * .75 + b.y * .2)) * (.75 + .4 * g);
    return vec4(mix(c * .7, c, j), .5 + g * .2 - (1. - j) * .2);
  }
  if (uLayer == 7) { // fortress masonry, eroded, 4 m tile
    vec3 b = blocks(uv, 14., 7., .42, .009); float e = .003 + .004 * f, j = smoothstep(.0007, e + .001, b.x);
    float pit = smoothstep(.55, .78, fbm(uv + .6, 40.));
    vec3 c = mix(vec3(.5,.4,.27), vec3(.7,.59,.43), b.y * .7 + .3 * big) * (.68 + .36 * g + .16 * f) * mix(.82, 1.08, b.z);
    c = mix(c * .42, c, j) * (1. - pit * .3); return vec4(c, j * (.5 + .3 * b.z) + g * .2 - pit * .22);
  }
  // open-water ripples
  float w = 0.; for (int i = 0; i < 14; i++) { float a = h1(vec2(float(i), 5.)) * 2.4 - 1.2; float k = 3. + float(i) * 1.7;
    vec2 d = floor(vec2(cos(a), sin(a)) * k + .5); w += sin(6.28318 * dot(d, uv) + h1(vec2(float(i), 1.)) * 6.28 + 2. * (fbm(uv, 4.) - .5)) / (k * .45); }
  rough = .1; return vec4(vec3(.5), clamp(.5 + w * .16 + (f - .5) * .3, 0., 1.));
}`;

export function bake(renderer) {
  const rt = () => new THREE.WebGLArrayRenderTarget(SIZE, SIZE, LAYERS, {
    depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
  });
  const A = rt(), N = rt(), uLayer = { value: 0 };
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const mk = body => new THREE.ShaderMaterial({ uniforms: { uLayer }, vertexShader: vs, fragmentShader: noise + body, depthTest: false, depthWrite: false });
  // colour is stored square-rooted: 8 bits would band in the darks otherwise
  const ma = mk('void main(){ float r; vec4 s = surf(vUv, r); gl_FragColor = vec4(sqrt(clamp(s.rgb, 0., 1.)), clamp(s.a, 0., 1.)); }');
  const mn = mk(`void main(){ float r, q; float e = 1. / ${SIZE}.; float k = uLayer == 8 ? 10. : 7.;
    float h = surf(vUv, r).a, hx = surf(vUv + vec2(e, 0.), q).a, hy = surf(vUv + vec2(0., e), q).a;
    vec3 n = normalize(vec3((h - hx) * k, (h - hy) * k, 1.)); gl_FragColor = vec4(n.xy * .5 + .5, r, smoothstep(-.1, .55, h) * .5 + .5); }`);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ma), scene = new THREE.Scene(), cam = new THREE.Camera();
  quad.frustumCulled = false; scene.add(quad);
  for (const [t, m] of [[A, ma], [N, mn]]) {
    quad.material = m;
    for (let i = 0; i < LAYERS; i++) {
      uLayer.value = i; t.texture.generateMipmaps = i === LAYERS - 1;
      renderer.setRenderTarget(t, i); renderer.render(scene, cam);
    }
  }
  renderer.setRenderTarget(null); ma.dispose(); mn.dispose(); quad.geometry.dispose();
  return { uAlb: { value: A.texture }, uNrm: { value: N.texture } };
}
