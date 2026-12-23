// Look presets. The default is the neutral daylight look; ?style=gold is the warm late-afternoon look.
export const GOLD = new URLSearchParams(location.search).get('style') === 'gold';
// The game's own look: painted, with a day and night cycle. ?style=real and ?style=gold keep the two earlier looks.
// resm.html shows the same look on a small part of the map only.
export const PAINT = document.documentElement.dataset.style === 'paint', SOFT = GOLD || PAINT, PART = document.documentElement.dataset.part === 'qala';
export const LOOK = GOLD
  ? { elevation: 21, azimuth: -62, sun: 0xffb069, power: 5.6, env: .78, exposure: 1.02, fog: .00062 }
  : { elevation: 36, azimuth: 38, sun: 0xffe0b8, power: 4.3, env: .6, exposure: .92, fog: .00056 };
// split toning in linear light: cool teal shade, honey highlights, slightly calmer mid tones
export const gradeGLSL = GOLD ? /* glsl */`
  { vec3 c = gl_FragColor.rgb; float L = dot(c, vec3(.2126,.7152,.0722)), hi = smoothstep(.06, .75, L);
    c = mix(vec3(L), c, 1.08); c *= mix(vec3(.88,.97,1.15), vec3(1.07,1.,.88), hi); gl_FragColor.rgb = max(c, 0.); }` : '';
