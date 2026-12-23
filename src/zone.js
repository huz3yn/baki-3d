// Where the city is drawn in full detail: a circle of 1040 m round the origin plus the pedestrian part of Nizami street.
export const NIZ = { a: [219, 675], u: [.9336, .3584] }; // start of the mapped pedestrian line and its direction
export const st = (x, y) => { const p = x - NIZ.a[0], q = y - NIZ.a[1]; return [p * NIZ.u[0] + q * NIZ.u[1], -p * NIZ.u[1] + q * NIZ.u[0]]; }; // metres along and left of the street
export const xy = (s, t) => [NIZ.a[0] + s * NIZ.u[0] - t * NIZ.u[1], NIZ.a[1] + s * NIZ.u[1] + t * NIZ.u[0]];
export const strip = (x, y, m = 0) => { const [s, t] = st(x, y); return s > -60 - m && s < 470 + m && t > -62 - m && t < 50 + m; };
const GROW = 400; // the first detailed circle was 640 m; every radius asked for below is widened by this
export const near = (x, y, r = 640) => Math.hypot(x, y) < r + GROW || strip(x, y, Math.max(0, r - 640));
// paving of the pedestrian street from wall to wall, in street metres
export const PAVED = [[-2, 14], [84, 14], [92, 6], [190, 6], [198, 10], [227, 10], [227, 32], [238.5, 32], [238.5, 3], [300, -3], [306, 14], [360, 12], [368, -4], [374, -18], [237, -17], [237, -40], [225, -40], [225, -16], [160, -14], [96, -12], [94, -55], [86, -55], [84, -9], [30, -14], [-2, -20]].map(p => xy(...p));
// raised flower bed with trees in front of the set-back house: along, left, length, depth
export const GARDEN = [329, 3.4, 33, 9];
// middle of the open space between the two rows of houses
export const MIDLINE = [[92, -4], [195, -6.5], [240, -9.5], [300, -11], [368, -12]];

// --- the seaside park. Upper alley (middle line, about 11 m wide) and the edge of its terrace with the balustrade, from mapped steps and retaining walls
export const ALLEY = [[146, -269], [206, -177], [229, -142], [257, -103], [276, -77], [326, -6], [347, 19], [375, 37], [402, 58], [421, 73], [479, 114], [544, 161], [638, 223], [686, 250]];
export const alley = (x, y) => { let m = 1e9, side = 0; for (let i = 1; i < ALLEY.length; i++) { const a = ALLEY[i - 1], b = ALLEY[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))), ex = x - a[0] - dx * t, ey = y - a[1] - dy * t, d = Math.hypot(ex, ey); if (d < m) { m = d; side = dx * ey - dy * ex > 0 ? 1 : -1; } } return m * side; }; // metres from the middle line, positive towards the city
export const TERRACE = [[[152, -275], [212, -183], [235, -148], [263, -109], [285, -78], [350, 9], [391, 37.6], [400, 36], [405, 28], [417, 26], [428, 33.6], [430, 46.6], [426, 54], [430, 62], [483, 108.8], [548, 155.5], [642, 217.5], [690, 244]], [[702, 230], [724, 242.4]]];
export const STAIRS = [[157, -277, 5], [267, -110, 5], [286, -83, 5], [393, 40, 3], [431, 60, 5.5], [551, 150, 5], [645, 213, 5]]; // gaps in the balustrade: x, y, half width

// --- İslam Səfərli street, rebuilt for walkers and opened on 1 May 2026 (president.az): middle line from Azərbaycan avenue to Mirzəağa Əliyev street
export const SEFERLI = [[84.3, 387], [70.5, 427.2], [69.4, 435.6], [69.5, 448.6], [38.5, 547.1], [33.9, 560.6], [15.4, 616.9], [3, 658.4], [-11.1, 703.9], [-24.6, 751.6], [-38.3, 796.5], [-53.2, 843.5], [-70.2, 898.3], [-85.3, 949.6], [-99.5, 998.3]];
// the shopping quarter: ground between the houses is paved, green seen from above there is tree crowns
export const TOWN = [[-330, 300], [-60, 385], [200, 350], [330, 160], [560, 380], [800, 640], [720, 990], [-100, 1040], [-400, 880]];
