// The boulevard has a walk on top, a parapet and, west of the big pier, a stone slope below it that runs into the sea.
// OpenStreetMap maps the water line; the slope is about 9 m deep (aerial photographs: a third of the 24-26 m walk above it).
const FROM = [330.9, -170.3], TO = [724.3, 180.3], DEEP = 9, near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1;
export function shoreline(coast) {
  const i0 = coast.findIndex(p => near(p, FROM)), i1 = coast.findIndex(p => near(p, TO)), s = coast.slice(i0, i1 + 1);
  const up = s.map((p, i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * DEEP, p[1] + (b[0] - a[0]) / L * DEEP].map(v => +v.toFixed(2)); });
  return { wall: [...coast.slice(0, i0 + 1), ...up, ...coast.slice(i1)], slope: s.map((p, i) => [...up[i], ...p]) };
}
