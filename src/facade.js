// One material for every building part. Style travels per vertex, so a whole
// tile of the city is a single draw call. Windows are recessed by parallax in
// the shader: real-looking depth and sun shadow with no extra triangles.
import { GOLD, PAINT, SOFT } from './style.js';
import { LED } from './day.js';
import * as THREE from 'three';

export const S = { OLD: 0, BOOM: 1, PLAIN: 2, STONE: 3, GLASS: 4, WOOD: 5, TRIM: 6, ROOF: 7, MAIDEN: 8, PYRAMID: 9, SEAM: 10, YELLOW: 11, WHITE: 12, GOLD: 13, IRON: 14, DOME: 15, TILEBLUE: 16 };

export function facadeMaterial(shared) {
  const m = new THREE.MeshStandardMaterial({ envMapIntensity: 1 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
      attribute vec2 aU; attribute vec4 aA; attribute vec3 aL; attribute vec4 aT;
      varying vec2 vU; flat varying vec4 vA; flat varying vec3 vL; varying vec3 vP; flat varying vec3 vNw; flat varying vec4 vT;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vU = aU; vA = aA; vL = aL; vP = position; vNw = normal; vT = aT;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
      ${PAINT ? 'uniform float uSkyT;\n' + LED : ''}
      precision highp sampler2DArray;
      uniform sampler2DArray uAlb, uNrm; uniform sampler2D uMask; uniform float uMapHalf, uMapMid;
      varying vec2 vU; flat varying vec4 vA; flat varying vec3 vL; varying vec3 vP; flat varying vec3 vNw; flat varying vec4 vT;
      ${PAINT ? '#define SUND uSun' : 'const vec3 SUND = vec3(SUN_VALUE);'}
      float hs(vec3 p){ p = fract(p * .1031 + .11); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      // opening with its origin at the middle of the sill; optional round head
      float opening(vec2 p, vec2 w, float arch){
        float b = max(abs(p.x) - w.x, max(-p.y, p.y - w.y));
        if (arch > .5 && p.y > w.y - w.x) return length(p - vec2(0., w.y - w.x)) - w.x;
        return b; }
      `.replace('SUN_VALUE', shared.sunGLSL))
      .replace('#include <color_fragment>', /* glsl */`
      ${SOFT ? 'vec3 gLit = vec3(0.);' : ''} int cd = int(vT.a * 255. + .5); bool spec = vT.r > 0.; vec2 uv = vU; float H = vA.x, lv = vA.y, st = vA.z, sd = vA.w;
      vec3 Nw = normalize(vNw), V = normalize(cameraPosition - vP);
      vec3 T = abs(Nw.y) > .9 ? vec3(1.,0.,0.) : normalize(cross(vec3(0.,1.,0.), Nw)), B = cross(Nw, T);
      float fw = max(length(vec2(dFdx(uv.x), dFdy(uv.x))), length(vec2(dFdx(uv.y), dFdy(uv.y)))) + 1e-4;
      bool yellow = st > 10.5 && st < 11.5; if (yellow) st = 1.; float layer = 0., bump = 1., rgh = .9, met = 0., sunK = 1., aoK = 1.; vec3 tint = vec3(1.), glassN = vec3(0.);
      float wallL = vL.x, yg = uv.y - mix(vL.y, vL.z, clamp(uv.x / max(wallL, .01), 0., 1.)); // height above the street
      float s2 = fract(sd * 17.31), s3 = fract(sd * 71.7);
      if (st < .5) { layer = sd < .78 || spec ? 0. : 1.; tint = mix(vec3(.92,.86,.78), vec3(1.1,1.05,.97), s2); if (layer > .5) tint *= s3 < .3 ? vec3(1.04,.9,.72) : s3 < .5 ? vec3(.95,.97,.98) : vec3(1.,.95,.86); }
      else if (st < 1.5) { layer = 0.; tint = mix(vec3(.9,.86,.8), vec3(1.14,1.12,1.08), s2); }
      else if (st < 2.5) { layer = s3 < .55 ? 0. : 1.; tint = mix(vec3(.78,.77,.76), vec3(1.08,1.04,.98), s2); bump = .6; }
      else if (st < 3.5) layer = 7.;
      else if (st > 5.5 && st < 6.5) { layer = 0.; tint = vec3(1.12,1.1,1.05); bump = .5; }
      else if (st > 6.5 && st < 7.5) { layer = 6.; tint = mix(vec3(.72,.71,.7), vec3(1.3,1.25,1.16), s2); if (s3 < .14) tint = vec3(1.25,.78,.55); else if (s3 < .3) tint = vec3(1.35,1.4,1.42); }
      else if (st > 7.5 && st < 8.5) layer = 7.; else if (st > 14.5) layer = 0.; if (yellow) { layer = 1.; bump = .4; }
      vec2 tuv = uv * .25 + vec2(sd * 7., 0.); if (layer > 5.5 && layer < 6.5) { float a = sd * 40.; tuv = mat2(cos(a), sin(a), -sin(a), cos(a)) * uv * .19 + sd * 9.; }
      vec4 al = texture(uAlb, vec3(tuv, layer)), nr = texture(uNrm, vec3(tuv, layer));
${PAINT ? '      al = mix(al, textureLod(uAlb, vec3(tuv, layer), 7.), .5); nr.xy = mix(nr.xy, vec2(.5), .5); nr.a = mix(nr.a, 1., .5);\n' : ''}      float macro = texture(uAlb, vec3(uv * .031 + sd, 1.)).a;            // large soft variation
      vec3 col = al.rgb * al.rgb * tint * (.74 + .5 * macro);
      if (spec) { if ((cd & 128) > 0) { layer = 1.; al = texture(uAlb, vec3(tuv, 1.)); nr = texture(uNrm, vec3(tuv, 1.)); bump = .5; } col = vT.rgb * vT.rgb * (.62 + .62 * al.a) * (.74 + .42 * macro); }
      if (st < 1.5 || (st > 14.5 && st < 15.5) || (spec && st > 5.5 && st < 6.5)) col = mix(vec3(dot(col, vec3(.34,.5,.16))), col, spec ? .74 : .82); // limestone greys as it ages
      if (yellow) col = vec3(.80,.47,.07) * (.82 + .3 * al.a);
      vec2 nt = (nr.xy * 2. - 1.) * bump; rgh = nr.b; aoK = nr.a;

      if (st < 3.5 && abs(Nw.y) < .5) {
        float sh = (H - .7) / max(lv, 1.);
${SOFT ? `        { float e = min(min(uv.x, wallL - uv.x), H - uv.y), k = 1. - smoothstep(.03, .5, e); col *= ${GOLD ? 'vec3(1.10,1.0,.84)' : 'vec3(1.12,1.04,.92)'} * (1. + .32 * k * step(1.2, wallL)); col *= mix(.72, 1.04, smoothstep(0., .75 * H, yg)); }` : ''}
        // rising damp and soot, rain streaks under the cornice
        float streak = texture(uAlb, vec3(uv.x * .21 + sd, uv.y * .012, 1.)).a;
        col *= mix(.62, 1., smoothstep(-.3, 1.5 + macro, yg)) * mix(1., .68 + .5 * streak, smoothstep(H - 4.5, H, uv.y));
        if (yg < .55 + .1 * s2) { col = mix(col, vec3(dot(col, vec3(.33))) * vec3(.86,.83,.8), .6); }
        bool boom = st > .5 && st < 1.5, stone = st > 2.5, old = st < .5 || stone;
        float bay = old ? 2.7 + s2 * .9 : boom ? 2.9 + s2 * .7 : 2.7 + s2;
        if (stone) bay = 3.7; float n = floor(wallL / bay);
        if (wallL > 1.7 && !stone) n = max(n, 1.);
        float fl = floor(uv.y / sh);
        if (boom) { float cy = uv.y - floor(uv.y / sh + .5) * sh; // string courses
          float bd = 1. - smoothstep(.1 - fw, .1 + fw, abs(cy)); if (uv.y > sh * .5 && uv.y < H - 1.) { col = mix(col, col * 1.16, bd); nt.y += bd * cy * 7.; col *= 1. - .34 * smoothstep(-.42, -.1, cy) * step(cy, -.1); } }
        if (boom && uv.y < sh && yg > .5 && ((cd & 1) > 0 || (!spec && s3 > .4))) { // rusticated ground floor
          float k = abs(fract(uv.y / .4 + .5) - .5) * 0.4, g0 = (1. - smoothstep(.014, .045 + fw, k)) * (1. - smoothstep(.07, .2, fw)); col *= 1. - .42 * g0; nt.y += g0 * .6 * sign(fract(uv.y / .4 + .5) - .5); }
        if (n > .5 && fl < lv - .5) {
          float cw = wallL / n, ci = clamp(floor(uv.x / cw), 0., n - 1.); vec2 c = vec2(uv.x - (ci + .5) * cw, uv.y - fl * sh);
          float r = hs(vec3(ci, fl, sd * 97.)), rc = hs(vec3(ci, 3., sd * 53.));
          vec2 w = old ? vec2(.4 + .1 * s3, 1.35) : boom ? vec2((.6 + .1 * s3) * clamp(sh / 4.1, 1., 1.7), clamp(sh - 1.6, 1.5, sh * .64)) : vec2(.62 + .3 * s3, 1.5);
          float sill = old ? 1. : boom ? .85 : .9, arch = old ? step(.45, s3) : boom ? step(.5, fract(s3 * 3. + step(lv - 1.5, fl) * .4)) : 0., depth = old ? .27 : .2;
          float gc = mix(vL.y, vL.z, (ci + .5) / n), rise = fl * sh - gc; bool street = abs(rise) < .4;
          if (boom) { if ((cd & 12) == 12) arch = step(lv - 1.5, fl); else if ((cd & 8) > 0) arch = 1.; else if ((cd & 20) == 20 && abs(fl - 1.) < .5) { arch = 1.; w = vec2(min(cw * .5 - .32, 1.2), 0.); w.y = w.x + .12; sill = .75; } else if ((cd & 16) > 0) arch = 0.; else if ((cd & 4) > 0) arch = step(abs(fl - 1.), .5); } else if ((cd & 12) == 8) arch = 1.; else if ((cd & 16) > 0) arch = 0.;
          bool door = false, has = !(old && r < (stone ? .4 : .22)); if (stone) { arch = 1.; depth = .38; w.x = .42; sill = 1.3; }
          if (street) {
            if (old && rc < .24) { door = true; has = true; sill = 0.; w = vec2(.52, 2.2); arch = step(.4, s2); }
            else if (boom && ((cd & 2) > 0 || (!spec && s2 > .45))) { sill = .12; w = vec2(min(cw * .5 - .5, 1.), min(sh - .9, 3.1)); arch = step(.5, s3); }
          }
          bool tall = (cd & 64) > 0 && sh > 5.5; if (tall) w.x = .62; // brick panels need room beside the windows
          w.x = min(w.x, cw * .5 - .2);
          if (boom && fl > .5 && ((cd & 32) > 0 || (!spec && s2 < .3))) { // flat pilasters between the bays
            float e = cw * .5 - abs(c.x), pw = .2, on = 1. - smoothstep(pw - fw, pw + fw, e); col *= 1. + .12 * on; col *= 1. - .3 * (smoothstep(pw - .01, pw, e) * (1. - smoothstep(pw, pw + .09 + fw, e))) * (1. - smoothstep(.1, .4, fw)); nt.x += on * smoothstep(pw - .07, pw, e) * sign(c.x) * -.5; }
          if ((cd & 64) > 0 && fl > .5) { float q = max(abs(abs(c.x) - (cw * .5 + w.x) * .5) - (cw * .5 - w.x) * .5 + (tall ? .1 : .3), abs(c.y - sh * .5) - sh * .5 + .42), on = 1. - smoothstep(-fw, fw, q); col = mix(col, vec3(.33,.085,.05) * (.8 + .4 * al.a), on); }
          if (rise + sill < .25 && !(street && sill < .2)) has = false;
          if (has && w.x > .2 && w.y < sh - sill - .2) {
            vec2 p = vec2(c.x, c.y - sill); float d0 = opening(p, w, arch), cov = 1. - smoothstep(-fw, fw, d0), far = smoothstep(.12, .5, fw);
            // carved surround, sill slab and its drop shadow
            float tr = (1. - smoothstep(.13 - fw, .13 + fw, d0)) * (boom ? 1. : .55);
            col = mix(col, vec3(dot(col, vec3(.36))) * vec3(1.3,1.24,1.12), tr * .75);
            nt = mix(nt, vec2(0.), tr * .6) ; nt += tr * (1. - far) * normalize(p - vec2(0., w.y * .5) + 1e-3) * .5 * smoothstep(.07, .13, d0);
            if (!door) { float sl = max(abs(p.x) - w.x - .14, abs(p.y + .06) - .06); float si = 1. - smoothstep(-fw, fw, sl); col = mix(col, vec3(.62,.56,.46), si); nt.y += si * .3;
              float under = step(abs(p.x), w.x + .14) * smoothstep(-.5, -.12, p.y) * step(p.y, -.12); col *= 1. - .38 * under * (1. - far); }
            if (boom && !door && !(street && (cd & 2) > 0)) { // hoods over the windows: pediments on the first floor, straight mouldings above, keystones on arches
              float room = sh - sill - w.y, hw = w.x + .3, y0 = w.y + .17, ax = abs(p.x), nearK = 1. - smoothstep(.08, .22, fw);
              if (room > .5 && s3 > .18) { float ped = step(abs(fl - 1.), .5) * step(.62, room) * step(.4, fract(s2 * 5.)), y1 = y0 + .15 + ped * max(0., 1. - ax / hw) * .42, on = (1. - smoothstep(hw - fw, hw + fw, ax)) * smoothstep(y0 - fw, y0 + fw, p.y) * (1. - smoothstep(y1 - fw, y1 + fw, p.y));
                float inner = ped * step(p.y, y1 - .12) * step(y0 + .12, p.y) * step(ax, hw - .3); col = mix(col, col * mix(1.24, .8, inner), on); nt.y += on * nearK * smoothstep(y1 - .07, y1, p.y) * .7;
                col *= 1. - .46 * (1. - smoothstep(hw - .06, hw, ax)) * smoothstep(y0 - .2, y0, p.y) * step(p.y, y0) * step(0., d0); }
              if (arch > .5 && room > .35) { float ky = max(abs(p.x) - .11 - (p.y - w.y) * .12, abs(p.y - w.y - .1) - .24), on = 1. - smoothstep(-fw, fw, ky); col = mix(col, col * 1.22, on); nt.x += on * nearK * sign(p.x) * .3 * smoothstep(.05, .1, ax); }
              // rain runs off the sill ends and leaves dark tracks
              float tr2 = smoothstep(.5, .85, texture(uAlb, vec3(uv.x * .9 + sd * 3., uv.y * .03, 1.)).a) * step(ax, w.x + .2) * smoothstep(-1.1, -.1, p.y) * step(p.y, -.12); col *= 1. - .3 * tr2 * step(.4, r); }
            // louvred shutters on part of the old houses
            if (old && !stone && !door && s2 < .4 && cw * .5 > w.x * 2.) { float q = abs(p.x) - w.x * 1.5; float shd = max(abs(q) - w.x * .47, abs(p.y - w.y * .5) - w.y * .5);
              float k = 1. - smoothstep(-fw, fw, shd); float lou = sin(p.y * 70.) * (1. - smoothstep(.01, .05, fw));
              col = mix(col, (s3 < .5 ? vec3(.10,.17,.13) : vec3(.19,.10,.05)) * (1. + .35 * lou), k); nt = mix(nt, vec2(0., lou * .4), k); rgh = mix(rgh, .6, k); }
            // look into the recess along the view ray
            vec3 vt = vec3(dot(V, T), dot(V, B), max(dot(V, Nw), .12)); vec2 pg = p - vt.xy / vt.z * depth;
            float dg = mix(opening(pg, w, arch), d0, far);
            float glass = cov * (1. - smoothstep(-fw, fw, dg)), jamb = cov - glass;
            vec3 lt = vec3(dot(SUND, T), dot(SUND, B), dot(SUND, Nw));
            float recSun = 1.; if (lt.z > .02) { vec2 q = pg + lt.xy / lt.z * depth; recSun = 1. - smoothstep(-fw - .02, fw + .02, opening(q, w, arch)); }
            col = mix(col, col * .72, jamb); sunK = mix(1., .35, jamb); aoK = mix(aoK, .6, jamb);
            vec3 frame = s3 < .35 ? vec3(.62,.6,.55) : s3 < .7 ? vec3(.16,.085,.04) : vec3(.07,.13,.12);
            float fr = max(-dg - .055, 0.); fr = min(fr, min(abs(pg.x) - .028, abs(pg.y - w.y * .68) - .026));
            float fm = (1. - smoothstep(-fw, fw, fr)) * (1. - far * .6);
            if (door) { float pl = step(.06, abs(fract(pg.y * 1.35) - .5)) * step(.05, abs(abs(pg.x) - w.x * .5)); col = mix(col, vec3(.17,.09,.042) * (.7 + .4 * pl) * (.8 + .5 * macro), glass); nt *= 1. - glass; rgh = mix(rgh, .62, glass); }
            else {
              float cu = step(.55, r) * smoothstep(w.x * (.25 + .5 * rc), w.x * (.3 + .5 * rc), abs(pg.x));
              vec3 gl = mix(vec3(.045,.055,.062), vec3(.4,.37,.31), cu * .55);
              col = mix(col, mix(gl, frame, fm), glass); rgh = mix(rgh, mix(.07, .55, fm), glass); met = glass * (1. - fm) * .0;
              nt *= 1. - glass; glassN = (T * (hs(vec3(ci, fl, 1.)) - .5) + B * (hs(vec3(ci, fl, 2.)) - .5)) * .035 * glass;
${SOFT ? `              { float on = ${PAINT ? 'smoothstep(0., .05, hs(vec3(ci + 7., fl + 3., sd * 31.)) - 1. + .62 * uWin)' : 'step(.76, hs(vec3(ci + 7., fl + 3., sd * 31.)))'} * step(.5, st + 1.) * glass * (1. - fm); vec2 q = pg - vec2(0., w.y * .78); gLit = vec3(1.,.55,.2) * on * (.34 + .9 * exp(-dot(q, q) * 1.6)) * (.75 + .5 * r); }
` : ''}              met = glass * (1. - fm) * .34; col = mix(col, vec3(.42,.47,.5), met * .5);
            }
            sunK = mix(sunK, recSun, glass); aoK = mix(aoK, .75, glass);
          }
        }
${PAINT ? `        if (uLampOn > .01 && st < 3.5 && abs(Nw.y) < .5) gLit += col * vec3(1.,.66,.32) * (st < .5 || stone ? .62 : .4) * exp(-max(yg, 0.) / (st < .5 ? 5. : 7.)) * smoothstep(.12, .45, rgh) * uLampOn; // warm street light thrown back on every front
        if (uLampOn > .01) { // floodlights: one on every pier and storey, brightest at its foot (night photographs)
          float fb = texture2D(uLamp, (vP.xz + Nw.xz * 1.6 - uLampBox.xy) / uLampBox.zw + .5).b; if (spec && abs(sd - .3125) < .0004) fb = .6; if (fb > .02 && abs(Nw.y) < .5) { float cw = wallL / max(n, 1.), ex = cw * .5 - abs(mod(uv.x, cw) - cw * .5), cy = uv.y - fl * sh, lat = mix(exp(-ex * ex * 5.), .32, smoothstep(.15, .6, fw));
            float rise = fl < .5 ? .8 * exp(-cy / 2.4) : exp(-cy / (sh * .46)), crown = .5 * smoothstep(H - 1.8, H - .4, uv.y); gLit += col * vec3(1.,.72,.38) * fb * (2.6 * lat * rise + crown + .14) * smoothstep(.12, .45, rgh) * uLampOn; } }
` : ''}      } else if (st > 3.5 && st < 4.5) { // curtain wall
        vec2 g = abs(fract(uv / vec2(1.6, 3.4)) - .5) * vec2(1.6, 3.4); float mu = smoothstep(.04 + fw, .04, .8 - g.x) + smoothstep(.12 + fw, .12, 1.7 - g.y);
        vec2 g2 = abs(fract(uv / vec2(6.4, 13.6)) - .5) * vec2(6.4, 13.6); float mu2 = (1. - smoothstep(.16, .16 + fw, 3.2 - g2.x)) * .55 + (1. - smoothstep(.3, .3 + fw, 6.8 - g2.y)); float pn = hs(vec3(floor(uv / vec2(1.6, 3.4)), 5.));
${PAINT ? `        if (uWin > .1) { if (H > 160.) { float rw = abs(fract(vP.y / 3.6) - .5) * 3.6; gLit = ledCol(clamp((vP.y - 76.) / H, 0., 1.), (vP.x + vP.z) * .05, uSkyT + sd * 3.) * mix(1. - smoothstep(.42 - fw, .42 + fw, rw), .3, smoothstep(.5, 1.6, fw)) * 1.7 * uLampOn; }
          else if (H < 60.) gLit = vec3(1.,.76,.48) * (.16 + .14 * pn) * uWin; // halls glow evenly
          else gLit = mix(vec3(1.,.72,.4), vec3(.85,.92,1.), step(.5, sd)) * mix(step(.8, hs(vec3(floor(uv / vec2(3.2, 3.4)), 11.))), .2, smoothstep(.6, 2., fw)) * .34 * uWin; }
` : ''}
        col = mix(vec3(.2,.3,.38) * (.82 + .36 * pn * (1. - smoothstep(.3, 1.2, fw)) + .1), vec3(.1,.11,.12), max(min(mu, 1.) * (1. - smoothstep(.3, 1.2, fw)), min(mu2, 1.) * .55 * smoothstep(.12, .5, fw) * (1. - smoothstep(2., 5., fw)))); rgh = .16; met = .72; nt = vec2(0.); aoK = 1.;
      } else if (st > 4.5 && st < 5.5) { // glazed timber balcony
        float hh = H; vec2 g = vec2(abs(fract(uv.x / .62) - .5) * .62, uv.y); vec3 wood = mix(vec3(.24,.125,.055), vec3(.36,.22,.115), s2) * (.6 + .6 * al.a);
        float pane = step(g.x, .25) * step(1., g.y) * step(g.y, hh - .4) * step(.03, abs(g.y - hh * .72)); float grv = smoothstep(.0, .035, abs(fract(uv.x / .155) - .5));
        col = mix(wood * (g.y < 1. ? .75 + .25 * grv : 1.), vec3(.1,.115,.12), pane * step(.5, abs(Nw.y) < .5 ? 1. : 0.)); rgh = mix(.66, .1, pane); met = pane * .3; nt = vec2(0.); aoK = 1.;
      } else if (st > 8.5 && st < 9.5) { // metro pyramid: blue glazing in a white steel grid
        float rows = 1.45, colw = 2.05; vec2 g = vec2(abs(fract(uv.x / colw) - .5) * colw, abs(fract(uv.y / rows) - .5) * rows); float lw = max(.035, fw * .5);
        float mu = max(smoothstep(colw * .5 - lw - fw, colw * .5 - lw + fw, g.x), smoothstep(rows * .5 - lw - fw, rows * .5 - lw + fw, g.y)) * mix(1., .35, smoothstep(.2, .9, fw));
        float bd = min(abs(uv.y - H * .36), abs(uv.y - H * .68)); mu = max(mu, 1. - smoothstep(.13, .13 + fw, bd));
        vec2 id = floor(uv / vec2(colw, rows)); float r = hs(vec3(id, 3.));
        // interior seen through the pane: floor glow low down, dark steel above
        vec3 vt = vec3(dot(V, T), dot(V, B), max(dot(V, Nw), .2)); vec2 pi = uv - vt.xy / vt.z * 2.6; float rib = smoothstep(.12, .2, abs(fract(pi.x / 6.) - .5) * 6.) * smoothstep(.1, .18, abs(fract(pi.y / 4.4) - .5) * 4.4);
        vec3 gl = mix(vec3(.035,.17,.24), vec3(.11,.33,.40), smoothstep(0., H, uv.y) * .6 + .25 * r) * (.55 + .45 * rib) + vec3(.07,.05,.02) * (1. - smoothstep(0., 5., pi.y));
        col = mix(gl, vec3(.74,.77,.78), mu); rgh = mix(.05, .4, mu); met = mix(.42, 0., mu); nt = vec2(0.); aoK = 1.; glassN = (T * (r - .5) + B * (hs(vec3(id, 7.)) - .5)) * .02 * (1. - mu);
      } else if (st > 9.5 && st < 10.5) { // standing-seam metal roof
        float k = abs(fract(uv.x / .6) - .5) * .6, sm = (1. - smoothstep(.015, .015 + fw, k)) * (1. - smoothstep(.1, .5, fw)); vec3 pc = spec ? vT.rgb * vT.rgb : sd < .4 ? vec3(.33,.38,.36) : sd < .8 ? vec3(.42,.42,.41) : vec3(.34,.2,.14);
        col = pc * (.7 + .5 * macro) * (1. - .4 * sm); rgh = .5; met = .25; nt = vec2(sm * .4, 0.);
      } else if (st > 11.5 && st < 12.5) { col = vec3(.80,.78,.73) * (.86 + .2 * al.a); rgh = .8; nt *= .3;
      } else if (st > 12.5 && st < 13.5) { bool tile = sd > .35; col = tile ? vec3(.50,.35,.06) * (.75 + .4 * al.a) : vec3(.78,.5,.12); met = tile ? .15 : .75; rgh = tile ? .5 : .34; nt = vec2(0.);
      } else if (st > 13.5 && st < 14.5) { col = vec3(.035,.037,.04); met = .4; rgh = .5; nt = vec2(0.);
      } else if (st > 15.5) { vec2 g = abs(fract(uv / .5) - .5); float d = abs(length(fract(uv) - .5) - .3); col = mix(vec3(.008,.026,.075), vec3(.012,.075,.115), smoothstep(.05 + fw, .03, d) + step(.46, max(g.x, g.y)) * .5); rgh = .25; nt = vec2(0.);
      } else if (st > 14.5) { if (!spec) col *= vec3(1.12,1.08,.98); // pale ashlar dome
${PAINT ? `        if (spec && cd > 128 && cd < 134) gLit = (cd == 133 ? col * (.55 + .5 * hs(vec3(floor(vP * .3)))) : cd == 129 ? col * 1.5 : cd == 130 ? vec3(.10,.32,1.) * .75 : cd == 131 ? col * vec3(1.,.70,.36) * .42 : col * vec3(.92,.96,1.) * .75) * uLampOn; // 129 bulbs, 130 blue, 131 warm and 132 white floodlight
        if (spec && uLampOn > .01 && (cd & 63) == 0) { float fb = texture2D(uLamp, (vP.xz + Nw.xz * 1.6 - uLampBox.xy) / uLampBox.zw + .5).b, up = .45 + .55 * step(abs(Nw.y), .5); if ((cd & 64) > 0) { float h = max(vP.y - H, 0.); h = mod(h, lv) / lv; fb = 0.; gLit += col * vec3(1.,.74,.42) * (.1 + .95 * exp(-h * 3.2)) * up * uLampOn; } gLit += col * vec3(1.,.74,.44) * fb * .5 * up * uLampOn; } // carved stone: lit with its front, or tier by tier where the photographs show it` : ''}
      } else if (st > 7.5 && st < 8.5) { // Maiden Tower: courses are real geometry
        col *= ${PAINT ? 'vec3(1.34,1.16,.90)' : 'vec3(.86,.8,.74)'};
        col *= mix(.72, 1.05, smoothstep(0., 9., uv.y));
      }
      if (st > 2.5 && st < 3.5) col *= mix(.7, 1.02, smoothstep(-.4, 2.5, yg));
${PAINT ? `      if (uLampOn > .01) { if (st > 7.5 && st < 8.5) gLit = col * vec3(1.,.74,.48) * (.28 + .75 * exp(-uv.y / 14.)) * uLampOn; else if (st > 5.5 && st < 6.5 || st > 14.5 && st < 15.5 && !spec) gLit = col * vec3(1.,.68,.34) * .24 * uLampOn; } // the Maiden Tower whole, cornices and pale domes faintly` : ''}
      diffuseColor.rgb = col;`)
      .replace('#include <emissivemap_fragment>', SOFT ? 'totalEmissiveRadiance += gLit' + (PAINT ? ' * (.7 + 1.1 * uWin)' : '') + ';' : '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rgh, .05, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met;')
      .replace('#include <normal_fragment_maps>', `
      { vec3 nw = normalize(T * nt.x + B * nt.y + Nw * sqrt(max(1. - dot(nt, nt), .15)) + glassN); normal = normalize((viewMatrix * vec4(nw, 0.)).xyz); }`)
      .replace('#include <aomap_fragment>', `
      { // street-canyon occlusion from the blurred footprint map
        vec2 mu = (vP.xz + Nw.xz * 3.5 + vec2(0., uMapMid)) / (2. * uMapHalf) + .5; float occ = texture(uMask, mu).a;
        float up = abs(Nw.y) > .5 ? 0. : occ * exp(-max(yg, 0.) / 7.); float ao = aoK * (1. - .62 * up);
        reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; reflectedLight.directDiffuse *= sunK; reflectedLight.directSpecular *= sunK; }`);
  };
  return m;
}
