// Analytic sky with thin clouds, rendered once to a cube map: free at run time.
// The same function colours the haze, so distant buildings melt into the horizon.
import * as THREE from 'three';
import { GOLD, LOOK, gradeGLSL } from './style.js';

export const SUN = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - LOOK.elevation), THREE.MathUtils.degToRad(LOOK.azimuth)); // south-east morning sun, or low in the west

export const hazeGLSL = /* glsl */`
const vec3 SUN_DIR = vec3(${SUN.toArray().map(v => v.toFixed(5)).join(',')});
vec3 hazeColor(vec3 d){ float s = max(dot(d, SUN_DIR), 0.);
  return ${GOLD ? 'mix(vec3(.47,.58,.66), vec3(1.02,.74,.47), .22 + .78 * pow(s, 2.)) + vec3(.9,.5,.18) * pow(s, 14.) * .5' : 'mix(vec3(.50,.61,.72), vec3(.74,.73,.68), .25 + .75 * pow(s, 3.)) + vec3(.5,.36,.2) * pow(s, 24.) * .5'}; }
`;

// Haze must be mixed in linear light, before tone mapping (stock fog comes after it).
export function patchFog() {
  THREE.ShaderChunk.fog_pars_fragment = `
#ifdef USE_FOG
  uniform vec3 fogColor; varying float vFogDepth; uniform float fogDensity;
  ${hazeGLSL}
#endif`;
  THREE.ShaderChunk.fog_fragment = '';
  THREE.ShaderChunk.opaque_fragment += `
#if defined( USE_FOG ) && defined( STANDARD )
  { vec3 vd = -inverseTransformDirection(normalize(vViewPosition), viewMatrix);
    float dist = length(vViewPosition), hz = cameraPosition.y + vd.y * dist * .5 + 27.;
    float f = 1. - exp(-pow(dist * fogDensity, 1.5) * exp(-max(hz, 0.) / 260.));
    ${gradeGLSL}
    gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeColor(vd), f); }
#endif`;
}

export function makeSky(renderer, scene) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uEnv: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`
    varying vec3 vD; uniform float uEnv; ${hazeGLSL}
    float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float a = .5, s = 0.; for(int i = 0; i < 6; i++){ s += a * n(p); p = mat2(1.6,1.2,-1.2,1.6) * p; a *= .5; } return s; }
    void main(){ vec3 d = normalize(vD); float s = max(dot(d, SUN_DIR), 0.), y = max(d.y, 0.);
      vec3 zen = ${GOLD ? 'vec3(.07,.20,.40)' : 'vec3(.085,.21,.50)'}, c = mix(hazeColor(d), mix(${GOLD ? 'vec3(.33,.49,.60)' : 'vec3(.27,.46,.72)'}, zen, smoothstep(.1, .8, y)), 1. - exp(-y * ${GOLD ? '3.6' : '5.5'}));
      vec2 q = d.xz / (y + .16) * 1.15; float w = fbm(q * vec2(.9, 2.1) + fbm(q * 1.3) * 1.4);
      float cl = smoothstep(.5, .86, w) * smoothstep(.03, .22, y) * .72;
      c = mix(c, ${GOLD ? 'mix(vec3(.80,.66,.60), vec3(1.25,.86,.52), pow(s, 1.5)) + vec3(.8,.42,.15) * pow(s, 8.)' : 'vec3(.92,.92,.92) + vec3(.5,.42,.3) * pow(s, 6.)'}, cl);
      c += vec3(1.,.82,.58) * (pow(s, 180.) * .7 + pow(s, 8.) * .1);
      if (uEnv < .5) c += vec3(1.,.93,.8) * smoothstep(.99985, .99995, s) * 30.;
      if (d.y < 0.) c = mix(c, uEnv > .5 ? vec3(.27,.235,.18) : hazeColor(d), smoothstep(0., uEnv > .5 ? -.12 : -.01, d.y));
      if (uEnv > .5) c = mix(c, vec3(dot(c, vec3(.3,.5,.2))) * ${GOLD ? 'vec3(.90,1.,1.12), .35)' : 'vec3(1.02,1.,.97), .5)'}; // real shade is less blue than the zenith
      gl_FragColor = vec4(c, 1.); }`,
  });
  const s = new THREE.Scene(), ball = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), mat); s.add(ball);
  const shot = size => { const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false }); new THREE.CubeCamera(.1, 100, rt).update(renderer, s); return rt; };
  const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  scene.background = shot(1024).texture;
  mat.uniforms.uEnv.value = 1;
  const small = shot(128), pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromCubemap(small.texture).texture;
  small.dispose(); pm.dispose(); renderer.toneMapping = tm; mat.dispose(); ball.geometry.dispose();
}
