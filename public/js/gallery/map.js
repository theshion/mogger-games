// Paint Job: the museum as numbers, for the server, the phones and the art tools. x: west to east, z: north to south, y: up, in metres.
// Ground floor at 0, upper floor at UP. The street runs around the north and the east side; that is where the van waits.
export const UP = 5.6, CEIL = 5.2, TOP = 11.2, HIGH = 13.4; // floor above, ceiling below it, ceiling above, ceiling of the grand hall
export const BOX = { x0: -44, x1: 60, z0: -46, z1: 34 }; // everything there is
const Q = Math.PI / 2, H = Math.PI;

export const S = []; // solids. k: b box, r slope, c upright cylinder. m: what it is made of. glass: one can look through it. low: the camera passes it
export const GAPS = []; // openings in walls: doors, arches, windows
export const DECOR = []; // things without a body, or what the art tools have to know about a thing: n name, x y z a
export const LAMPS = [];
const B = (x0, x1, z0, z1, y0, y1, m = 'wall', o) => { const s = { k: 'b', x0, x1, z0, z1, y0, y1, m, ...o }; S.push(s); return s; };
const R = (ax, x0, x1, z0, z1, ya, yb, o) => S.push({ k: 'r', ax, x0, x1, z0, z1, ya, yb, y0: Math.min(ya, yb), y1: Math.max(ya, yb), m: 'stairs', ...o });
const C = (x, z, r, y0, y1, m, o) => S.push({ k: 'c', x, z, r, x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0, y1, m, ...o });
const deco = (n, x, y, z, a = 0, o) => { const d = { n, x, y, z, a, ...o }; DECOR.push(d); return d; };

// ---------------------------------------------------------------- rooms. l: 0 ground, 1 above. staff: visitors have no business there
const room = (k, name, l, x0, x1, z0, z1, o) => ({ k, name, l, x0, x1, z0, z1, y: l ? UP : 0, top: l ? TOP : CEIL, ...o });
export const ROOMS = [
  room('security', 'Security', 0, -10, 10, -30, -16, { staff: 1 }),
  room('atrium', 'Atrium', 0, -14, 14, -16, 14, { top: TOP }),
  room('lobby', 'Lobby', 0, -14, 14, 14, 30),
  room('pop', 'Pop hall', 0, -42, -14, -16, 14),
  room('white', 'White hall', 0, 14, 42, -16, 14),
  room('wc', 'Restrooms', 0, -42, -28, 14, 30),
  room('shop', 'Gift shop', 0, -28, -14, 14, 30),
  room('cafe', 'Café', 0, 14, 32, 14, 30),
  room('kitchen', 'Kitchen', 0, 32, 42, 14, 30, { staff: 1 }),
  room('passw', 'West passage', 0, -42, -10, -20, -16, { staff: 1 }),
  room('storage', 'Storage', 0, -42, -24, -30, -20, { staff: 1 }),
  room('workshop', 'Workshop', 0, -24, -10, -30, -20, { staff: 1 }),
  room('passe', 'East passage', 0, 10, 42, -20, -16, { staff: 1 }),
  room('office', 'Office', 0, 10, 26, -30, -20, { staff: 1 }),
  room('archive', 'Archive', 0, 26, 42, -30, -20, { staff: 1 }),
  room('ring', 'Upper atrium', 1, -14, 14, -16, 14),
  room('grand', 'Grand hall', 1, -42, -14, -20, 20, { top: HIGH }),
  room('red', 'Red gallery', 1, -14, 34, 14, 30),
  room('night', 'Night room', 1, 14, 42, -16, 14),
  room('print', 'Print room', 1, 14, 42, -30, -16),
  room('director', "Director's office", 1, -14, 0, -30, -16, { staff: 1 }),
  room('wc2', 'Upstairs restroom', 1, 0, 8, -30, -16),
  room('closet', 'Upstairs storage', 1, 8, 14, -30, -16, { staff: 1 }),
  room('yard', 'Outside', 0, -44, 60, -46, 34, { staff: 1, out: 1, top: 40 }),
];
export const ROOM = Object.fromEntries(ROOMS.map((r, i) => [r.k, Object.assign(r, { i })]));
export const roomAt = (x, y, z) => { const l = y > UP - 1.2 ? 1 : 0; return ROOMS.find((r) => r.l === l && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) || ROOM.yard; };
export const outside = (x, z) => x > 42.1 || z < -30.1; // where security does not go

// ---------------------------------------------------------------- walls. A wall runs along x (at z) or along z (at x). gaps: [from, to, height, { kind, sill }]
const T = 0.4;
function wall(way, at, a, b, y0, y1, gaps = [], o = {}) {
  const t = (o.t ?? T) / 2, m = o.m || 'wall', put = (u, v, p, q, more) => { if (v - u > 0.01 && q - p > 0.01) way === 'x' ? B(u, v, at - t, at + t, p, q, m, { way, ...o.s, ...more }) : B(at - t, at + t, u, v, p, q, m, { way, ...o.s, ...more }); };
  let u = a; for (const [p, q, h = 3.2, g = {}] of [...gaps].sort((x, y) => x[0] - y[0])) {
    put(u, p, y0, y1); if (y0 + h < y1) put(p, q, y0 + h, y1, { over: 1 }); if (g.sill) put(p, q, y0, y0 + g.sill);
    if (g.kind === 'glass') way === 'x' ? B(p, q, at - 0.03, at + 0.03, y0 + (g.sill || 0), y0 + h, 'glass', { glass: 1 }) : B(at - 0.03, at + 0.03, p, q, y0 + (g.sill || 0), y0 + h, 'glass', { glass: 1 });
    GAPS.push({ way, at, a: p, b: q, y: y0, h, t: t * 2, kind: g.kind || 'arch', sill: g.sill || 0 }); u = q;
  }
  put(u, b, y0, y1);
}
const X = (z, a, b, y0, y1, gaps, o) => wall('x', z, a, b, y0, y1, gaps, o), Z = (x, a, b, y0, y1, gaps, o) => wall('z', x, a, b, y0, y1, gaps, o);
const door = { kind: 'door' }, win = (sill) => ({ kind: 'glass', sill });

// The outer walls, ground floor
B(BOX.x0, BOX.x1, BOX.z0, BOX.z1, -1, 0, 'ground', { base: 1 });
X(-30, -42, 42, 0, CEIL, [[-36, -32, 3.6, { kind: 'gate' }], [-21, -13, 4.2, win(2.2)], [13, 23, 4.2, win(2.2)]]);
X(30, -42, 42, 0, CEIL, [[-3, 3, 3.4, win(0)], [-12, -6, 4.2, win(0.5)], [6, 12, 4.2, win(0.5)], [-26, -16, 4.2, win(0.5)], [16, 30, 4.4, win(0.5)]]);
Z(-42, -30, 30, 0, CEIL, []);
Z(42, -30, 30, 0, CEIL, [[21.6, 23.2, 2.5, door]]);
// Inner walls, ground floor
X(-20, -42, -10, 0, CEIL, [[-35, -33.2, 2.5, door], [-18, -16.2, 2.5, door]]); X(-20, 10, 42, 0, CEIL, [[17, 18.8, 2.5, door], [27, 28.8, 2.5, door]]); // security goes through to the back
X(-16, -42, 42, 0, CEIL, [[-35, -33.2, 2.5, door], [-13.2, -11.4, 2.5, door], [-8.6, -2.6, 3.4, win(0.9)], [-1.2, 1.2, 2.9, { kind: 'slide' }], [2.6, 8.6, 3.4, win(0.9)], [11.4, 13.2, 2.5, door], [33.2, 35, 2.5, door]]);
Z(-24, -30, -20, 0, CEIL, []); Z(-10, -30, -16, 0, CEIL, []); Z(10, -30, -16, 0, CEIL, []); Z(26, -30, -20, 0, CEIL, []);
Z(-14, -16, 14, 0, CEIL, [[-10, -6, 4], [5.4, 9.4, 4]], { t: 0.6 }); Z(14, -16, 14, 0, CEIL, [[-10, -6, 4], [5.4, 9.4, 4]], { t: 0.6 });
X(14, -42, 42, 0, CEIL, [[-30.8, -28.6, 3], [-7, 7, 4.4, { kind: 'wide' }], [28.4, 31.2, 3.4]]);
Z(-14, 14, 30, 0, CEIL, [[19.5, 24.5, 3.8]]); Z(14, 14, 30, 0, CEIL, [[19.5, 24.5, 3.8]]);
Z(-28, 14, 30, 0, CEIL, [[24, 26, 2.8]]);
Z(32, 14, 30, 0, CEIL, [[17, 18.8, 2.5, door], [21, 27.5, 2.6, { kind: 'hatch', sill: 1.05 }]]);
Z(-31, 14, 30, 0, CEIL, [[17, 18.8, 2.6], [25.2, 27, 2.6]]); X(22, -42, -31, 0, CEIL, []);
// The pop hall: a thick wall with two big arches. The white hall: walls that stand free
X(-1, -42, -14, 0, CEIL, [[-39, -33.4, 4.5], [-23.4, -17.8, 4.5]], { t: 0.9 });
const free = (way, at, a, b, y, h, t = 0.5) => { way === 'x' ? B(a, b, at - t / 2, at + t / 2, y, y + h, 'panel', { way }) : B(at - t / 2, at + t / 2, a, b, y, y + h, 'panel', { way }); };
free('x', -5.2, 19.5, 27.5, 0, 3.7); free('x', 3.2, 28.5, 36.5, 0, 3.7);

// The floor above: one slab with holes for the atrium and three flights of stairs
export const HOLES = [[-9, 9, -10.5, 8], [16.5, 27, 10.4, 13.8], [-27, -16.5, 10.4, 13.8], [29.5, 40, -19.8, -17.7]];
function slab(x0, x1, z0, z1, y0, y1, holes, m, o) { // cut into boxes around the holes
  const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])])].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b), zs = [...new Set([z0, z1, ...holes.flatMap((h) => [h[2], h[3]])])].filter((z) => z >= z0 && z <= z1).sort((a, b) => a - b), used = new Set();
  const open = (i, j) => { const x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2; return !holes.some((h) => x > h[0] && x < h[1] && z > h[2] && z < h[3]); };
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { if (used.has(i + j * 99) || !open(i, j)) continue; let e = i; while (e + 1 < xs.length - 1 && open(e + 1, j) && !used.has(e + 1 + j * 99)) e++; let f = j; const row = (r) => { for (let c = i; c <= e; c++) if (!open(c, r) || used.has(c + r * 99)) return false; return true; }; while (f + 1 < zs.length - 1 && row(f + 1)) f++; for (let r = j; r <= f; r++) for (let c = i; c <= e; c++) used.add(c + r * 99); B(xs[i], xs[e + 1], zs[j], zs[f + 1], y0, y1, m, o); }
}
slab(-42.2, 42.2, -30.2, 30.2, CEIL, UP, HOLES, 'slab', { base: 1 });

// The upper floor
X(-16, -14, 42, UP, TOP, [[-8, -6.2, 2.5, door], [2.4, 4.6, 2.8], [10.2, 12, 2.5, door], [24.5, 28, 3.8]]);
Z(-14, -30, -20, UP, TOP, []); Z(0, -30, -16, UP, TOP, []); Z(8, -30, -16, UP, TOP, []); Z(14, -30, -16, UP, TOP, []); X(-30, -14, 42, UP, TOP, [[15.5, 20, 4.4, win(2.4)], [23, 27.5, 4.4, win(2.4)]]);
Z(42, -30, 14, UP, TOP, [[-25, -23.2, 2.5, door]]);
X(-20, -42, -14, UP, HIGH, []); X(20, -42, -14, UP, HIGH, []); Z(-42, -20, 20, UP, HIGH, []);
Z(-14, -20, 20, UP, HIGH, [[-13.4, -9.4, 4.4], [-2.2, 2.2, 4.8], [15.2, 18.8, 3.8]], { t: 0.6 });
Z(14, -16, 14, UP, TOP, [[-13.4, -9.4, 4.4], [-2.2, 2.2, 4.8]], { t: 0.6 });
X(-7, -42, -14, UP, HIGH, [[-32.5, -23.5, 5.9]], { t: 1.1 }); X(7, -42, -14, UP, HIGH, [[-32.5, -23.5, 5.9]], { t: 1.1 });
X(14, -14, 42, UP, TOP, [[-2.4, 2.4, 4.2], [28.6, 32, 3.8]]);
Z(-14, 20, 30, UP, TOP, []); Z(34, 14, 30, UP, TOP, []); X(30, -14, 34, UP, TOP, [[-6, 6, 4.4, win(0.6)]]);
X(22, -7, 26, UP, TOP - 1.4, [[8, 12, 3.6]], { t: 0.7 });
free('z', 27.5, -7, 1.5, UP, 3.9);
// The roof
B(-42.2, 42.2, -30.2, 30.2, TOP, TOP + 0.4, 'roof', { base: 1 }); { const r = S.pop(); for (const [x0, x1, z0, z1, y] of [[-14.3, 42.2, -30.2, 14, TOP], [-14.3, 34.2, 14, 30.2, TOP], [-42.2, -14.3, -20.2, 20.2, HIGH]]) S.push({ ...r, x0, x1, z0, z1, y0: y, y1: y + 0.4 }); }

// Stairs. The grand one is solid below, the others are open
R('z', -3, 3, -10.5, 0, UP, 0); for (const s of [-1, 1]) { B(s < 0 ? -3.3 : 3, s < 0 ? -3 : 3.3, -10.5, 0, 0, 0.02, 'cheek', { ghost: 1 }); DECOR.push({ n: 'cheek', x: s * 3.15, y: 0, z: -5.25, a: 0, s }); }
R('x', 16.5, 27, 10.6, 13.8, 0, UP, { thin: 1 }); R('x', -27, -16.5, 10.6, 13.8, UP, 0, { thin: 1 }); R('x', 29.5, 40, -19.8, -17.9, 0, UP, { thin: 1 });
// Railings: glass panes with a white handrail. They are as high as a hip: one can see over them, and with a jump get over them
export const RAILS = [];
const rail = (x0, z0, x1, z1, y, o) => { RAILS.push({ x0, z0, x1, z1, y, ...o }); if (o?.y2 == null) x0 === x1 ? B(x0 - 0.06, x0 + 0.06, Math.min(z0, z1), Math.max(z0, z1), y, y + 1.06, 'rail', { glass: 1, low: 1 }) : B(Math.min(x0, x1), Math.max(x0, x1), z0 - 0.06, z0 + 0.06, y, y + 1.06, 'rail', { glass: 1, low: 1 }); };
rail(-9, -10.5, -9, 8, UP); rail(9, -10.5, 9, 8, UP); rail(-9, 8, 9, 8, UP); rail(-9, -10.5, -3.1, -10.5, UP); rail(3.1, -10.5, 9, -10.5, UP);
rail(16.5, 10.3, 27, 10.3, UP); rail(16.5, 10.3, 16.5, 13.8, UP); rail(-27, 10.3, -16.5, 10.3, UP); rail(-16.5, 10.3, -16.5, 13.9, UP); rail(-27, 13.9, -16.5, 13.9, UP); rail(29.5, -17.6, 40, -17.6, UP); rail(29.5, -19.8, 29.5, -17.6, UP);
// along the flights themselves: thin walls that rise with the stairs
const flank = (ax, at, a, b, ya, yb) => { const n = 6; for (let i = 0; i < n; i++) { const u = a + ((b - a) * i) / n, v = a + ((b - a) * (i + 1)) / n, y = ya + ((yb - ya) * (i + 0.5)) / n; ax === 'x' ? B(Math.min(u, v), Math.max(u, v), at - 0.05, at + 0.05, Math.max(0, y - 0.6), y + 1.15, 'rail', { glass: 1, low: 1, flank: 1 }) : B(at - 0.05, at + 0.05, Math.min(u, v), Math.max(u, v), Math.max(0, y - 0.6), y + 1.15, 'rail', { glass: 1, low: 1, flank: 1 }); } };
flank('z', -3.05, 0, -10.5, 0, UP); flank('z', 3.05, 0, -10.5, 0, UP); flank('x', 10.55, 16.5, 27, 0, UP); flank('x', 10.55, -16.5, -27, 0, UP); flank('x', -17.8, 29.5, 40, 0, UP);
RAILS.push({ x0: -3.05, z0: 0, x1: -3.05, z1: -10.5, y: 0, y2: UP }, { x0: 3.05, z0: 0, x1: 3.05, z1: -10.5, y: 0, y2: UP }, { x0: 16.5, z0: 10.55, x1: 27, z1: 10.55, y: 0, y2: UP }, { x0: -16.5, z0: 10.55, x1: -27, z1: 10.55, y: 0, y2: UP }, { x0: 29.5, z0: -17.8, x1: 40, z1: -17.8, y: 0, y2: UP });

// ---------------------------------------------------------------- outside: a street, a balcony at the fire exit
B(-44, 60, -46, -45.6, 0, 4, 'brick', { yard: 1 }); B(59.6, 60, -45.6, 34, 0, 4, 'brick', { yard: 1 }); B(-44, -43.6, -45.6, -30, 0, 4, 'brick', { yard: 1 }); B(42.2, 59.6, 33.6, 34, 0, 4, 'brick', { yard: 1 }); B(-43.6, -42.2, -30.4, -30, 0, 4, 'brick', { yard: 1 });
B(42.2, 45, -27.4, -20.8, UP - 0.3, UP, 'balcony'); rail(42.2, -27.4, 45, -27.4, UP); rail(42.2, -20.8, 45, -20.8, UP); // open to the east: that is where they jump
// Three places where the van can wait: x, z and where its open back looks
export const VANS = [[-17, -38.4, Q], [29, -38.4, -Q], [51.4, 3, H]].map(([x, z, a]) => { const s = Math.abs(Math.sin(a)) > 0.7; return { x, z, a, w: 2.2, l: 5, h: 2.6, bx: x + Math.sin(a) * 3.1, bz: z + Math.cos(a) * 3.1, x0: x - (s ? 2.5 : 1.1), x1: x + (s ? 2.5 : 1.1), z0: z - (s ? 1.1 : 2.5), z1: z + (s ? 1.1 : 2.5) }; }); // bx, bz: where one stands to load it
for (const [n, x, z, a] of [['skip', -28, -44, 0], ['skip', 8, -44, 0], ['bins', -6, -31.2, H], ['bins', 43.4, 14, Q], ['crates', -39.6, -41, 0.3], ['crates', 44, -42.6, 0.2], ['lampost', -26, -45, 0], ['lampost', 10, -45, 0], ['lampost', 46, -45, 0], ['lampost', 58.8, -20, -Q], ['lampost', 58.8, 14, -Q], ['tree', 57.6, -36, 0], ['tree', 57.4, -6, 0], ['tree', 57.6, 27, 0], ['tree', -41, -44, 0], ['bench2', 58.4, 6, -Q]]) deco(n, x, 0, z, a);
B(-30, -26, -45.2, -42.9, 0, 1.5, 'skip', { yard: 1 }); B(6, 10, -45.2, -42.9, 0, 1.5, 'skip', { yard: 1 }); B(-7.3, -4.7, -31.7, -30.7, 0, 1.2, 'bins', { yard: 1 }); B(42.9, 43.9, 12.7, 15.3, 0, 1.2, 'bins', { yard: 1 }); B(-40.8, -38.4, -42, -40, 0, 1.4, 'crates', { yard: 1 }); B(42.9, 45.2, -43.7, -41.5, 0, 1.4, 'crates', { yard: 1 });
for (const d of DECOR.filter((e) => e.n === 'tree')) C(d.x, d.z, 0.3, 0, 4, 'tree', { yard: 1 });

// ---------------------------------------------------------------- doors. lock: brass, code, card, or bar (the fire exit: opens at once, but it rings). Doors swing, the gate rolls up, the glass doors slide
export const DOORS = [];
const dr = (k, name, way, at, a, b, l, lock, o) => DOORS.push({ i: DOORS.length, k, name, way, at, a, b, y: l ? UP : 0, h: 2.5, lock: lock || '', ...o, x: way === 'x' ? (a + b) / 2 : at, z: way === 'x' ? at : (a + b) / 2 });
dr('w1', 'Staff only', 'x', -16, -35, -33.2, 0); dr('w2', 'Staff only', 'x', -16, -13.2, -11.4, 0); dr('storage', 'Storage', 'x', -20, -35, -33.2, 0); dr('workshop', 'Workshop', 'x', -20, -18, -16.2, 0, 'brass');
dr('e1', 'Staff only', 'x', -16, 11.4, 13.2, 0); dr('e2', 'Staff only', 'x', -16, 33.2, 35, 0); dr('office', 'Office', 'x', -20, 17, 18.8, 0); dr('archive', 'Archive', 'x', -20, 27, 28.8, 0, 'brass');
dr('security', 'Security', 'x', -16, -1.2, 1.2, 0, 'card', { h: 2.9, kind: 'slide' }); dr('kitchen', 'Kitchen', 'z', 32, 17, 18.8, 0);
dr('director', "Director's office", 'x', -16, -8, -6.2, 1, 'brass'); dr('closet', 'Upstairs storage', 'x', -16, 10.2, 12, 1);
dr('gate', 'Loading gate', 'x', -30, -36, -32, 0, 'code', { h: 3.6, kind: 'gate', exit: 1 }); dr('back', 'Kitchen exit', 'z', 42, 21.6, 23.2, 0, 'brass', { exit: 1 }); dr('fire', 'Fire exit', 'z', 42, -25, -23.2, 1, 'bar', { exit: 1 });

// ---------------------------------------------------------------- the cell: bars around the north-east corner of the security room, with a gate to the west
export const CELL = { x0: 1, x1: 9.8, z0: -29.8, z1: -21, gate: [-27, -25.2] };
export const RING = { x: -1.4, z: -26.1 }; // here a guard hands somebody over
{ const bar = (x0, x1, z0, z1) => B(x0, x1, z0, z1, 0, 2.7, 'bars', { glass: 1, low: 1 }); bar(0.95, 1.05, -29.8, -27); bar(0.95, 1.05, -25.2, -21); bar(1.05, 9.8, -21.05, -20.95); }
export const BUNKS = [[3.4, -29.2, 0], [7.4, -29.2, 0], [9.2, -25, -Q]];
// Vents: the one in the cell, and those where somebody can come out again
export const VENTS = [{ x: 5.4, z: -29.7, y: 0, a: 0, cell: 1 }, { x: -41.7, z: -28, y: 0, a: Q, r: 'storage' }, { x: -36.4, z: 21.7, y: 0, a: H, r: 'wc' }, { x: 41.7, z: -28.6, y: 0, a: -Q, r: 'archive' }, { x: 13.7, z: -29, y: UP, a: -Q, r: 'closet' }, { x: 41.7, z: 28.4, y: 0, a: -Q, r: 'kitchen' }, { x: 7.7, z: -17.4, y: UP, a: -Q, r: 'wc2' }, { x: -13.7, z: -26.8, y: UP, a: Q, r: 'director' }];

// ---------------------------------------------------------------- the paintings that can be taken. x y z: the middle of the canvas, a: where it looks, w h: its size (4 to 5, upright or lying)
export const FRAMES = [];
const EYE = 1.95, fr = (r, x, z, a, w = 1.4, lie = 0) => { const R0 = ROOM[r], h = lie ? w * 0.8 : w * 1.25; FRAMES.push({ i: FRAMES.length, r, x, y: R0.y + EYE + (h > 1.9 ? 0.18 : 0), z, a, w, h, lie }); };
const N1 = 0.2, E = 0.025; // how far a wall stands out from its middle line, and a canvas from the wall
const onN = (r, z, x, ...o) => fr(r, x, z + N1 + E, 0, ...o), onS = (r, z, x, ...o) => fr(r, x, z - N1 - E, H, ...o), onW = (r, x, z, ...o) => fr(r, x + N1 + E, z, Q, ...o), onE = (r, x, z, ...o) => fr(r, x - N1 - E, z, -Q, ...o);
onW('pop', -42, -11.5, 1.5); onW('pop', -42, -6, 1.5, 0); onN('pop', -16, -27.6, 1.8, 1); onN('pop', -16, -20.4, 1.5); fr('pop', -28.4, -1 + 0.45 + E, 0, 1.6); onW('pop', -42, 6.4, 1.8, 1); // pop hall
fr('white', 23.5, -5.2 - 0.25 - E, H, 1.4); fr('white', 23.5, -5.2 + 0.25 + E, 0, 1.8, 1); fr('white', 32.5, 3.2 - 0.25 - E, H, 1.8, 1); fr('white', 32.5, 3.2 + 0.25 + E, 0, 1.4); onE('white', 42, -10.6, 1.5); onE('white', 42, 6.4, 1.5); // white hall
onN('ring', -16, -11.4, 1.3); onN('ring', -16, 7.4, 1.2); fr('ring', -14 + 0.3 + E, 8.2, Q, 1.4); fr('ring', 14 - 0.3 - E, 8.2, -Q, 1.4); // around the atrium, above
onW('grand', -42, -16.4, 1.4); onN('grand', -20, -36.5, 1.5); onN('grand', -20, -19.5, 1.8, 1); onW('grand', -42, -3.6, 1.4); onW('grand', -42, 3.6, 1.4); onW('grand', -42, 11.2, 1.5); onS('grand', 20, -36, 1.8, 1); onS('grand', 20, -20.6, 1.4); // grand hall
fr('red', -3.6, 22 - 0.35 - E, H, 1.4); fr('red', 3.4, 22 - 0.35 - E, H, 1.8, 1); fr('red', 17.5, 22 - 0.35 - E, H, 1.5); fr('red', 0, 22 + 0.35 + E, 0, 1.5); fr('red', 19, 22 + 0.35 + E, 0, 1.8, 1); onS('red', 30, 12.5, 1.5); onS('red', 30, 24, 1.4); onE('red', 34, 25.6, 1.4); // red gallery
onE('night', 42, -9, 1.5); onE('night', 42, 1.4, 1.8, 1); fr('night', 27.5 - 0.25 - E, -2.8, -Q, 1.4); fr('night', 27.5 + 0.25 + E, -2.8, Q, 1.5); // night room
fr('print', 14 + 0.2 + E, -24, Q, 1.3); onN('print', -30, 21.5, 1.2); onN('print', -30, 32, 1.3); onN('print', -30, 37.4, 1.2); // print room
// Giant ones: nobody can carry these away
export const GIANTS = [];
const big = (r, x, z, a, w, h, up = 0) => GIANTS.push({ i: GIANTS.length, r, x, y: ROOM[r].y + 1.0 + h / 2 + up, z, a, w, h });
big('grand', -28, -19.775, 0, 5.2, 4.2); big('grand', -28, 19.775, H, 5.2, 4.2); big('atrium', -13.675, 0, Q, 5.4, 3.0, 0.1); big('atrium', 13.675, 0, -Q, 5.4, 3.0, 0.1);
big('white', 24, -15.775, 0, 5, 2.8, 0.1); big('night', 21, -15.775, 0, 3.6, 2.9, 0.1); big('red', 22, 14.225, 0, 4.2, 2.9, 0.1);

// ---------------------------------------------------------------- furniture with a body. SEATS: where one can sit. LOOKS: what visitors stop at besides paintings
export const SEATS = [], LOOKS = [], BOXES = [], STALLS = [];
const seat = (x, y, z, a, h = 0.46, d = 0.72) => SEATS.push({ i: SEATS.length, x, y: y + h, z, a, f: y, d }); // d: how far in front of it one stands up. Below zero: behind it
function bench(x, z, l, way, long = 2.4, m = 'bench', both = 1) { const y = l ? UP : 0, w = 0.62; way === 'x' ? B(x - long / 2, x + long / 2, z - w / 2, z + w / 2, y, y + 0.46, m, { low: 1 }) : B(x - w / 2, x + w / 2, z - long / 2, z + long / 2, y, y + 0.46, m, { low: 1 }); deco('bench', x, y, z, way === 'x' ? 0 : Q, { long, m, r: roomAt(x, y + 0.1, z).k }); const n = Math.max(2, Math.floor(long / 0.95)); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.95, flip = both && i % 2; way === 'x' ? seat(x + o, y, z + (flip ? -0.08 : 0.08), flip ? H : 0) : seat(x + (flip ? -0.08 : 0.08), y, z + o, flip ? -Q : Q); } }
const statue = (n, x, z, l, r, h, a = 0, o) => { const y = l ? UP : 0; C(x, z, r, y, y + h, 'statue', { low: h < 1.3 }); deco(n, x, y, z, a, { r, h, statue: 1, ...o }); LOOKS.push({ x, z, y, r: r + 0.75, statue: 1 }); };
const plant = (x, z, l, k = 'plant') => { const y = l ? UP : 0; C(x, z, 0.34, y, y + 1.2, 'plant', { low: 1 }); deco(k, x, y, z, 0); };
const box = (n, x0, x1, z0, z1, h, l = 0, o = {}) => { const y = l ? UP : 0; B(x0, x1, z0, z1, y, y + h, n, { low: h < 1.5 ? 1 : 0, ...o.s }); deco(n, (x0 + x1) / 2, y, (z0 + z1) / 2, o.a || 0, { w: x1 - x0, d: z1 - z0, h, ...o.d }); };
// Something that opens. n: desk, cabinet, chest, locker, crate, counter, safe. a: where its drawers look. up: how high the drawer sits
const store = (n, r, x, z, a, o = {}) => { const [w, d, h, up] = { desk: [1.6, 0.8, 0.78, 0.56], cabinet: [0.95, 0.5, 1.35, 0.95], chest: [1.3, 0.8, 1.05, 0.7], locker: [0.8, 0.55, 1.95, 1.1], crate: [1.1, 0.9, 0.95, 0.8], cupboard: [1.2, 0.62, 0.92, 0.6], safe: [0.8, 0.7, 0.95, 0.55], till: [1.4, 0.7, 1.05, 0.75] }[n], y = ROOM[r].y, side = Math.abs(Math.sin(a)) > 0.7, hw = (side ? d : w) / 2, hd = (side ? w : d) / 2; B(x - hw, x + hw, z - hd, z + hd, y, y + h, n, { low: h < 1.5 ? 1 : 0 }); BOXES.push({ i: BOXES.length, n, r, x, y, z, a, w, d, h, up, free: ROOM[r].staff ? 0 : 1, ...o }); };

// Lobby
box('reception', 6.4, 11.6, 20.4, 21.6, 1.08, 0); store('till', 'lobby', 8, 19.9, H, { n2: 'Front desk' }); store('locker', 'lobby', -13.3, 26.6, Q); store('locker', 'lobby', -13.3, 27.7, Q); store('locker', 'lobby', -13.3, 28.8, Q);
bench(-6, 25.6, 0, 'x', 2.6); bench(6, 26.4, 0, 'x', 2.6); plant(-4.6, 29.2, 0); plant(4.6, 29.2, 0); plant(12.9, 15.4, 0); plant(-12.9, 15.4, 0); box('mapstand', -1.1, 1.1, 21.7, 22.1, 1.5, 0); LOOKS.push({ x: 0, z: 23.3, y: 0, face: H }, { x: -0.7, z: 20.6, y: 0, face: 0 });
// Atrium
statue('thinker', 0, 5.6, 0, 1.5, 4.4, 0); statue('twist', -9.6, -12.4, 0, 0.7, 3.2, 0); statue('twist', 9.6, -12.4, 0, 0.7, 3.2, 1); bench(-9.8, 1.6, 0, 'z', 2.6); bench(9.8, 1.6, 0, 'z', 2.6); bench(-5.6, 11.6, 0, 'x', 2.6); bench(5.6, 11.6, 0, 'x', 2.6); plant(-12.9, -14.9, 0); plant(12.9, 12.9, 0); plant(-12.9, 12.9, 0);
statue('soldier', -12.2, 11.6, 1, 0.62, 2.7, Q); statue('soldier', 12.2, 11.6, 1, 0.62, 2.7, -Q); bench(-5, 11, 1, 'x', 2.4); bench(5, 11, 1, 'x', 2.4); bench(-11.6, -5.4, 1, 'z', 2.4); bench(11.6, -5.4, 1, 'z', 2.4); plant(-10, -15.1, 1); plant(9, -15.1, 1);
// Pop hall
bench(-28.4, -8.4, 0, 'x', 3.4); bench(-34, 5.6, 0, 'z', 2.6); statue('balloon', -21, -8.6, 0, 1.0, 2.8, 0.4); statue('spray', -37.4, -11.4, 0, 0.62, 2.4, 0); statue('cube', -20.4, 4.6, 0, 0.85, 2.3, 0.5); plant(-41.2, 13.1, 0, 'plant2'); plant(-14.9, -15.2, 0, 'plant2');
// White hall
bench(23.5, -9.6, 0, 'x', 2.6); bench(33, -2.2, 0, 'x', 2.6); bench(24, 1.6, 0, 'x', 2.6); statue('hoop', 36.4, -11, 0, 0.9, 2.7, 0.3); statue('head', 19, -12.2, 0, 0.75, 2.5, 0.5); statue('stack', 37.4, 9.4, 0, 0.7, 2.9, 0); plant(41, 13, 0); plant(15, 13, 0);
// Restrooms
for (const [z0, sx] of [[14.2, 0], [22.2, 1]]) { for (let i = 0; i < 4; i++) { const a = z0 + i * 1.9; B(-41.8, -40, a + 1.84, a + 1.9, 0, 2.1, 'stall', { low: 1 }); STALLS.push({ i: STALLS.length, x: -41, z: a + 0.93, y: 0, a: Q, door: [-40, a + 0.12, a + 1.72], sx }); deco('toilet', -41.5, 0, a + 0.93, Q); B(-41.8, -41.15, a + 0.6, a + 1.26, 0, 0.44, 'toilet', { low: 1 }); B(-40.03, -39.97, a + 1.72, a + 1.9, 0, 2.1, 'stall', { low: 1 }); B(-40.03, -39.97, a - 0.06, a + 0.12, 0, 2.1, 'stall', { low: 1 }); } box('sinks', -36.6, -32.4, sx ? 29.3 : 14.2, sx ? 29.8 : 14.7, 0.86, 0, { a: sx ? H : 0 }); for (let i = 0; i < 3; i++) LOOKS.push({ x: -35.9 + i * 1.4, z: sx ? 28.9 : 15.1, y: 0, face: sx ? 0 : H, wash: 1 }); }
for (let i = 0; i < 3; i++) { const a = 1.3 + i * 1.9; B(a + 1.84, a + 1.9, -29.8, -28, UP, UP + 2.1, 'stall', { low: 1 }); if (!i) B(a - 0.06, a, -29.8, -28, UP, UP + 2.1, 'stall', { low: 1 }); STALLS.push({ i: STALLS.length, x: a + 0.93, z: -29, y: UP, a: 0, door: [-28, a + 0.12, a + 1.72], up: 1 }); deco('toilet', a + 0.93, UP, -29.5, 0); B(a + 0.6, a + 1.26, -29.8, -29.15, UP, UP + 0.44, 'toilet', { low: 1 }); B(a + 1.72, a + 1.9, -28.03, -27.97, UP, UP + 2.1, 'stall', { low: 1 }); B(a - 0.06, a + 0.12, -28.03, -27.97, UP, UP + 2.1, 'stall', { low: 1 }); }
box('sinks', 0.2, 0.7, -25.4, -21.2, 0.86, 1, { a: Q }); LOOKS.push({ x: 1.15, z: -24.4, y: UP, face: -Q, wash: 1 }, { x: 1.15, z: -22.2, y: UP, face: -Q, wash: 1 });
// Gift shop
box('shelf', -27.7, -27.1, 15, 22.6, 1.9, 0, { a: Q }); box('shelf', -23.6, -18.4, 17.2, 17.9, 1.5, 0); box('shelf', -23.6, -18.4, 21.6, 22.3, 1.5, 0); store('till', 'shop', -16.4, 27.6, -Q); store('till', 'shop', -16.4, 28.9, -Q); for (const [x, z, f] of [[-26.3, 17, -Q], [-26.3, 20, -Q], [-22, 18.8, H], [-20, 16.3, 0], [-22.4, 20.7, 0], [-19.6, 23.2, H]]) LOOKS.push({ x, z, y: 0, face: f });
// Café: round tables, two chairs each
for (const [x, z] of [[18, 17.4], [22.6, 17.2], [18.4, 21.6], [23, 22], [17.6, 26.4], [22.2, 26.8], [26.8, 24.6], [27, 28]]) { C(x, z, 0.52, 0, 0.76, 'table', { low: 1 }); deco('table', x, 0, z); for (const s of [-1, 1]) { seat(x + s * 0.98, 0, z, s > 0 ? -Q : Q, 0.45, -0.62); deco('chair', x + s * 1.02, 0, z, s > 0 ? -Q : Q); } }
box('bar', 30.2, 31, 20.8, 27.8, 1.08, 0, { a: -Q }); LOOKS.push({ x: 29.4, z: 22.4, y: 0, face: Q }, { x: 29.4, z: 24.6, y: 0, face: Q }, { x: 28.6, z: 23.4, y: 0, face: Q }); plant(14.9, 29.2, 0); plant(15, 15, 0);
// Kitchen
store('cupboard', 'kitchen', 35, 14.6, 0); store('cupboard', 'kitchen', 36.6, 14.6, 0); store('cupboard', 'kitchen', 41.4, 17.6, -Q); store('cupboard', 'kitchen', 34.6, 29.4, H); box('stove', 38.4, 40.6, 14.2, 14.9, 0.92, 0); box('island', 35.6, 39.6, 20.6, 22, 0.92, 0); box('fridge', 36.8, 38.4, 29, 29.8, 2.1, 0, { a: H });
// Storage
store('crate', 'storage', -40.8, -21.4, H); store('crate', 'storage', -28.6, -29.2, 0); store('crate', 'storage', -30, -21.2, H); store('locker', 'storage', -24.6, -23, -Q); store('locker', 'storage', -24.6, -24.1, -Q); box('rack', -41.7, -40.9, -26.8, -23, 2.4, 0, { a: Q }); box('rack', -30.4, -26.2, -25.4, -24.6, 2.4, 0); store('crate', 'storage', -38.6, -29.2, 0);
// Workshop: where old paintings are mended
store('desk', 'workshop', -21.4, -29.2, 0); store('desk', 'workshop', -14, -29.2, 0); store('cabinet', 'workshop', -23.4, -24.6, Q); store('cabinet', 'workshop', -10.6, -23.4, -Q); store('chest', 'workshop', -13.6, -20.8, H); box('island', -19.6, -15.8, -25.8, -24.4, 0.9, 0); for (const [x, z, a] of [[-22.4, -21.6, 0.7], [-11.6, -27.6, -0.8]]) { C(x, z, 0.45, 0, 1.8, 'easel', { low: 1 }); deco('easel', x, 0, z, a); }
// Office
store('desk', 'office', 13.4, -27.2, H); store('desk', 'office', 17.6, -27.2, H); store('desk', 'office', 21.8, -27.2, H); store('desk', 'office', 14.2, -22.6, 0); store('cabinet', 'office', 10.6, -21.4, Q); store('cabinet', 'office', 25.4, -22.4, -Q); store('cabinet', 'office', 25.4, -23.6, -Q); store('cabinet', 'office', 12.6, -29.4, 0); box('sofa', 21.2, 23.6, -21, -20.2, 0.5, 0, { a: H }); seat(21.8, 0, -20.75, H, 0.46); seat(23, 0, -20.75, H, 0.46); plant(10.8, -29.2, 0); plant(25.2, -29.2, 0);
// Archive
for (const z of [-28.9, -26.3, -23.6]) { store('chest', 'archive', 31.2, z, 0); store('chest', 'archive', 34.6, z, 0); } box('rack', 41, 41.7, -28, -22, 2.4, 0, { a: -Q }); store('cabinet', 'archive', 26.6, -24.6, Q); store('cabinet', 'archive', 26.6, -25.8, Q); box('rack', 38, 38.7, -28.6, -23, 2.4, 0, { a: -Q });
// Security
box('console', -9.8, -8.8, -28, -21.4, 0.8, 0, { a: Q }); box('rackkeys', -6.6, -5.2, -29.8, -29.5, 1.9, 0); store('locker', 'security', -3.6, -29.4, 0); store('locker', 'security', -2.6, -29.4, 0); box('sofa', 6.2, 9, -17.4, -16.5, 0.5, 0, { a: H });
for (const [x, z, a] of BUNKS) { const s = Math.abs(Math.sin(a)) > 0.7; B(x - (s ? 0.45 : 1), x + (s ? 0.45 : 1), z - (s ? 1 : 0.45), z + (s ? 1 : 0.45), 0, 0.46, 'bunk', { low: 1 }); deco('bunk', x, 0, z, a); }
// Upper floor: director's office, storage
store('desk', 'director', -7, -26.2, 0, { n2: "Director's desk" }); store('cabinet', 'director', -13.4, -24, Q); store('safe', 'director', -0.7, -28.8, -Q); store('cabinet', 'director', -13.4, -22.6, Q); box('sofa', -3.4, -0.6, -18.6, -17.6, 0.5, 1, { a: H }); box('bookcase', -11.4, -8.6, -29.8, -29.4, 2.4, 1); box('bookcase', -5.4, -2.6, -29.8, -29.4, 2.4, 1); plant(-13.2, -29.2, 1); plant(-13.2, -17, 1);
store('locker', 'closet', 8.6, -20, Q); store('locker', 'closet', 8.6, -21.1, Q); store('crate', 'closet', 12.6, -23.4, -Q); box('rack', 9, 12.6, -29.7, -29, 2.4, 1);
// Grand hall
statue('bishop', -28, 0, 1, 1.35, 4.2, Q); bench(-36.4, 0, 1, 'z', 3.4); bench(-19.8, -3, 1, 'z', 2.6); bench(-28, -14.4, 1, 'x', 3.4); bench(-34.4, 14.6, 1, 'x', 3.4); statue('bust', -16, -18.4, 1, 0.45, 2.1, 0); statue('bust', -40.4, 18.4, 1, 0.45, 2.1, H); statue('armour', -40.6, -8.6, 1, 0.5, 2.3, Q); statue('armour', -15.6, 8.6, 1, 0.5, 2.3, -Q); statue('armour', -40.6, 8.6, 1, 0.5, 2.3, Q);
// Red gallery
bench(-2, 18, 1, 'x', 2.6); bench(18, 18, 1, 'x', 2.6); bench(3.2, 26.2, 1, 'x', 2.6); bench(20, 26.2, 1, 'x', 2.6); statue('bust', -12.6, 28.6, 1, 0.45, 2.1, 0.8 + Q); statue('vase', 30.4, 17.6, 1, 0.55, 2.0, 0); plant(33, 29, 1);
// Night room
statue('planet', 21, -4.4, 1, 1.25, 3.2, 0); statue('wave', 34.8, 7.6, 1, 0.8, 2.4, 0.6); bench(35.6, -9, 1, 'z', 2.6); bench(21, 4.6, 1, 'x', 2.6);
// Print room
bench(21.5, -22.6, 1, 'x', 2.6); bench(34, -25, 1, 'x', 2.6); box('case', 17, 19.4, -18.6, -17.6, 1, 1); LOOKS.push({ x: 18.2, z: -19.4, y: UP, face: 0 });

dr('cell', 'Cell', 'z', CELL.x0, ...CELL.gate, 0, 'cell', { h: 2.7, kind: 'bars' });
for (const s of STALLS) { s.dr = DOORS.length; dr(`stall${s.i}`, 'Stall', s.up ? 'x' : 'z', s.door[0], s.door[1], s.door[2], s.up ? 1 : 0, '', { h: 2, kind: 'stall', stall: s.i }); }
export const DOOR = Object.fromEntries(DOORS.map((d) => [d.k, d]));

// ---------------------------------------------------------------- where people come in, and where a round starts
export const ENTER = { x: 0, z: 28.6 }; // the glass doors at the front
export const STARTS = [[-8, 17], [-3, 18], [3, 18], [8, 17], [-10, 22.6], [-5, 23.4], [4, 23.8], [10, 24.4], [-2, 26.4], [2.4, 26.8], [-9, 28.2]], POSTS = [[0, -13, 0], [-6, -24, 0], [6, -19, 0], [-6, -19, 0]];
