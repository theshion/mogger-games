// No Respawn: the tools that the city is drawn with. Metres. x is east, z is south, y is up. A storey is 3.8 m.
// Solids are boxes (k b), ramps (k r) and round pillars (k c). A part can be drawn once and stand there twice, mirrored: see both().
export const F = 3.8;
export let S = [], VEILS = [], POOLS = [], LAMPS = [], DECOR = [], VATS = [], holes = []; // holes: openings in the ground, [x0, x1, z0, z1]
export function sheet() { const o = { S, VEILS, POOLS, LAMPS, DECOR, VATS, holes }; S = []; VEILS = []; POOLS = []; LAMPS = []; DECOR = []; VATS = []; holes = []; return o; } // everything that was drawn so far, and an empty sheet for the next map

// ---------------------------------------------------------------- turned over: where a part really goes. t: [x from z?, sign and place of x, sign and place of z]
let T = null; const same = (a, b) => (a < b ? [a, b] : [b, a]);
const X = (x, z) => T[1] * (T[0] ? z : x) + T[2], Z = (x, z) => T[3] * (T[0] ? x : z) + T[4];
const rect = (o) => { if (!T) return o; const [x0, x1] = same(X(o.x0, o.z0), X(o.x1, o.z1)), [z0, z1] = same(Z(o.x0, o.z0), Z(o.x1, o.z1)); return Object.assign(o, { x0, x1, z0, z1 }); };
const spot = (o) => { if (!T) return o; const x = X(o.x, o.z), z = Z(o.x, o.z); return Object.assign(o, { x, z }); };
const angle = (a) => { const s = Math.sin(a), c = Math.cos(a); return T[0] ? Math.atan2(T[1] * c, T[3] * s) : Math.atan2(T[1] * s, T[3] * c); }; // the way something looks: sin a to the east, cos a to the south
const FLIPS = { x: (c) => [0, -1, 2 * c, 1, 0], z: (c) => [0, 1, 0, -1, 2 * c], turn: (c, d) => [0, -1, 2 * c, -1, 2 * d], d: (c) => [1, 1, c, 1, -c], e: (c) => [1, -1, c, -1, c], to: (c, d) => [0, 1, c, 1, d] };
// x: mirrored at x = c. z: at z = c. d: x and z change places (x' = z + c). e: the other diagonal (x' = c - z). turn: half around (c, d). to: moved by (c, d).
export function flip(k, c, d, fn) { const was = T, t = FLIPS[k](c, d); T = was ? [t[0] ^ was[0], ...(was[0] ? [was[1] * t[3], was[1] * t[4] + was[2], was[3] * t[1], was[3] * t[2] + was[4]] : [was[1] * t[1], was[1] * t[2] + was[2], was[3] * t[3], was[3] * t[4] + was[4]])] : t; try { fn(-1); } finally { T = was; } }
export function both(k, c, fn) { fn(1); flip(k, c, 0, fn); }
export const move = (dx, dz, fn) => flip('to', dx, dz, fn);

const solid = (o) => { if (T && o.arc && o.arc !== 'xz' && T[0]) o.arc = o.arc === 'x' ? 'z' : 'x'; if (T && o.way && T[0]) o.way = o.way === 'x' ? 'z' : 'x'; S.push(o); return o; };
export const B = (x0, x1, z0, z1, y0, y1, m, o) => (x1 - x0 < 0.01 || z1 - z0 < 0.01 || y1 - y0 < 0.01 ? null : solid(rect({ k: 'b', x0, x1, z0, z1, y0, y1, m, ...o })));
// The top of a ramp goes from ya at the low x (or z) to yb at the high one.
export function R(ax, x0, x1, z0, z1, y0, ya, yb, m, o) { const s = { k: 'r', ax, x0, x1, z0, z1, y0: o?.thin ? Math.min(ya, yb) - 0.3 : y0, y1: Math.max(ya, yb), ya, yb, m, ...o }; if (T) { const up = ax === 'x' ? (T[0] ? T[3] : T[1]) : T[0] ? T[1] : T[3]; rect(s); if (T[0]) s.ax = ax === 'x' ? 'z' : 'x'; if (up < 0) { s.ya = yb; s.yb = ya; } } return solid(s); }
export const C = (x, z, r, y0, y1, m, o) => { const s = spot({ k: 'c', x, z, r, y0, y1, m, ...o }); return solid(Object.assign(s, { x0: s.x - r, x1: s.x + r, z0: s.z - r, z1: s.z + r })); };
// A wall that stands at an angle: len long, t thick, turned by a around its middle.
export function plank(x, z, len, t, a, y0, y1, m, o) { const q = spot({ x, z }); let c = Math.cos(a), n = -Math.sin(a); if (T) { [c, n] = [T[1] * (T[0] ? n : c), T[3] * (T[0] ? c : n)]; a = Math.atan2(-n, c); } const hx = (Math.abs(c) * len + Math.abs(n) * t) / 2, hz = (Math.abs(n) * len + Math.abs(c) * t) / 2; S.push({ k: 'b', x: q.x, z: q.z, a, lx0: q.x - len / 2, lx1: q.x + len / 2, lz0: q.z - t / 2, lz1: q.z + t / 2, x0: q.x - hx, x1: q.x + hx, z0: q.z - hz, z1: q.z + hz, y0, y1, m, ...o }); }
export const deco = (n, x, y, z, a = 0, o) => { const q = spot({ n, x, y, z, a, ...o }); if (T) q.a = n === 'awning' ? (T[0] ? 1 - a : a) : angle(a); DECOR.push(q); return q; };
export const lamp = (x, y, z, c = 'warm', o) => { LAMPS.push(spot({ x, y, z, c, ...o })); };
export const veil = (x0, z0, x1, z1, y0, y1, c) => { VEILS.push(rect({ x0, z0, x1, z1, y0, y1, c })); }; // cloth: nobody sees through, everything flies through
export const chamber = (x0, x1, z0, z1, y0, y1, m = 'cream') => { DECOR.push(rect({ n: 'room', x0, x1, z0, z1, y0, y1, m })); }; // the inside of a building: the picture tool paints the walls in here in another colour
export const pool = (o) => { POOLS.push('r' in o ? spot(o) : rect(o)); };
export const hole = (x0, x1, z0, z1) => { const o = rect({ x0, x1, z0, z1 }); holes.push([o.x0, o.x1, o.z0, o.z1]); };

// A wall along x (way 'x', at = z) or along z. Holes are [from, to, bottom, top, kind]: a = arch, d = door, w = window, o = open.
export function wall(way, at, from, to, y0, y1, holes = [], m = 'cream', t = 0.5, o) {
  const put = (a, b, c, d, q) => (way === 'x' ? B(a, b, at - t / 2, at + t / 2, c, d, m, { ...o, ...q }) : B(at - t / 2, at + t / 2, a, b, c, d, m, { ...o, ...q }));
  let p = from;
  for (const [a, b, c, d, kind] of [...holes].sort((q, r) => q[0] - r[0])) {
    put(p, a, y0, y1); put(a, b, y0, y0 + c); put(a, b, y0 + d, y1, kind === 'a' ? { arch: 1 } : null); p = b;
    const h = { n: 'hole', kind, way, at, t, a, b, y0: y0 + c, y1: y0 + d, m }; if (T) { const q = way === 'x' ? [X(a, at), Z(a, at), X(b, at), Z(b, at)] : [X(at, a), Z(at, a), X(at, b), Z(at, b)], w = (way === 'x') !== !!T[0] ? 'x' : 'z'; h.way = w; h.at = w === 'x' ? q[1] : q[0]; [h.a, h.b] = w === 'x' ? same(q[0], q[2]) : same(q[1], q[3]); } DECOR.push(h);
  }
  put(p, to, y0, y1);
}
// A floor with holes in it: [x0, x1, z0, z1].
export function slab(x0, x1, z0, z1, y0, y1, holes, m, o) {
  const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])])].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b);
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i], b = xs[i + 1], cut = holes.filter((h) => h[0] < b - 0.001 && h[1] > a + 0.001 && h[2] < z1 && h[3] > z0).sort((p, q) => p[2] - q[2]); let p = z0;
    for (const h of cut) { B(a, b, p, Math.max(p, h[2]), y0, y1, m, o); p = Math.max(p, h[3]); }
    B(a, b, p, z1, y0, y1, m, o);
  }
}
// A low wall around a roof or a hole. gaps: { n: [[a, b]], s: [], e: [], w: [] }; a side that is false has no wall.
export function rail(x0, x1, z0, z1, y, h, gaps = {}, m = 'cream', t = 0.3, o) {
  const run = (way, at, a, b, g) => { let p = a; const put = (c, d) => (way === 'x' ? B(c, d, at - t / 2, at + t / 2, y, y + h, m, { rail: 1, ...o }) : B(at - t / 2, at + t / 2, c, d, y, y + h, m, { rail: 1, ...o })); for (const [c, d] of [...(g || [])].sort((q, r) => q[0] - r[0])) { put(p, c); p = d; } put(p, b); };
  if (gaps.n !== false) run('x', z0 + t / 2, x0, x1, gaps.n); if (gaps.s !== false) run('x', z1 - t / 2, x0, x1, gaps.s);
  if (gaps.w !== false) run('z', x0 + t / 2, z0 + t, z1 - t, gaps.w); if (gaps.e !== false) run('z', x1 - t / 2, z0 + t, z1 - t, gaps.e);
}
// A house nobody can enter. The art tool puts windows, doors and balconies on it.
export const house = (x0, x1, z0, z1, y1, m, gaps, o) => { B(x0, x1, z0, z1, 0, y1, m, { house: 1, ...o }); if (gaps) rail(x0, x1, z0, z1, y1, 0.95, gaps, m); };
// A house with a room: holes for each side, one floor with a roof.
export function room(x0, x1, z0, z1, y0, y1, holes, m, { roof = true, inside = 'cream', gaps = null, cut = [], t = 0.4, o } = {}) {
  wall('x', z0 + t / 2, x0, x1, y0, y1 - 0.35, holes.n, m, t, o); wall('x', z1 - t / 2, x0, x1, y0, y1 - 0.35, holes.s, m, t, o);
  wall('z', x0 + t / 2, z0 + t, z1 - t, y0, y1 - 0.35, holes.w, m, t, o); wall('z', x1 - t / 2, z0 + t, z1 - t, y0, y1 - 0.35, holes.e, m, t, o);
  if (roof) slab(x0, x1, z0, z1, y1 - 0.35, y1, cut, typeof roof === 'string' ? roof : 'roof', { edge: m });
  if (gaps) rail(x0, x1, z0, z1, y1, 0.95, gaps, m);
  DECOR.push(rect({ n: 'room', x0, x1, z0, z1, y0, y1, m: inside }));
}
export const crate = (x, z, y = 0, s = 1.1, o) => B(x - s / 2, x + s / 2, z - s / 2, z + s / 2, y, y + s, 'crate', { prop: 1, ...o });
export const tree = (x, z, y = 0, r = 0.3, n = 'neem') => { C(x, z, r, y, y + 3.4, 'bark', { tree: n }); deco('tree', x, y, z, (x * 7 + z * 3) % 6, { kind: n }); };
export const pot = (x, z, y = 0, r = 0.42, h = 0.8) => { C(x, z, r, y, y + h, 'clay', { pot: 1 }); };

// ---------------------------------------------------------------- things that stand around
// q: which way it looks in quarter turns, 0 south, 1 east, 2 north, 3 west. l: to its side, f: forward.
const part = (x, z, q, l0, l1, f0, f1, y0, y1, m, o) => { const v = [[l0, l1, f0, f1], [f0, f1, l0, l1], [l0, l1, -f1, -f0], [-f1, -f0, l0, l1]][q]; return B(x + v[0], x + v[1], z + v[2], z + v[3], y0, y1, m, { ghostArt: 1, prop: 1, ...o }); };
const Q = Math.PI / 2;
export const car = (x, z, q, c = 'cream', y = 0) => { part(x, z, q, -0.86, 0.86, -2.1, 2.1, y, y + 0.92, 'metal'); part(x, z, q, -0.74, 0.74, -1.3, 0.8, y + 0.92, y + 1.5, 'metal'); deco('car', x, y, z, q * Q, { c }); };
export const rick = (x, z, q, c = 'teal', y = 0) => { part(x, z, q, -0.68, 0.68, -1.25, 1.25, y, y + 1.72, 'metal'); deco('rick', x, y, z, q * Q, { c }); };
export const truck = (x, z, q, c = 'saffron', load = 1) => { part(x, z, q, -1.2, 1.2, 2, 4, 0, 2.75, 'metal'); if (load) part(x, z, q, -1.22, 1.22, -4, 1.8, 0, 2.6, 'wood'); else { part(x, z, q, -1.22, 1.22, -4, 1.8, 0, 1.15, 'wood'); part(x, z, q, -1.22, -1.08, -4, 1.8, 1.15, 1.95, 'wood'); part(x, z, q, 1.08, 1.22, -4, 1.8, 1.15, 1.95, 'wood'); part(x, z, q, -1.08, 1.08, 1.66, 1.8, 1.15, 1.95, 'wood'); } deco('truck', x, 0, z, q * Q, { c, load }); };
export const bus = (x, z, q, c = 'teal') => { part(x, z, q, -1.25, 1.25, -4.8, 4.8, 0, 3.05, 'metal'); deco('bus', x, 0, z, q * Q, { c }); };
export const cart = (x, z, q, c = 'saffron', y = 0) => { part(x, z, q, -0.72, 0.72, -1.2, 1.2, y, y + 0.95, 'wood'); deco('cart', x, y, z, q * Q, { c }); };
export const boat = (x, z, q, c = 'teal', y = 0) => { part(x, z, q, -0.95, 0.95, -2.6, 2.6, y - 0.4, y + 0.62, 'wood'); deco('boat', x, y, z, q * Q, { c }); };
export const drum = (x, z, y = 0, c = 'teal') => C(x, z, 0.33, y, y + 0.95, 'metal', { drum: c, prop: 1 });
export const tyres = (x, z, n = 4) => C(x, z, 0.52, 0, n * 0.27, 'metal', { tyres: n, prop: 1 });
export const sacks = (x, z, w = 2.4, d = 1.1, y = 0, h = 1.15) => B(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, y + h, 'clay', { sacks: 1, prop: 1 });
export const bale = (x, z, y = 0, w = 1.5, d = 1.1, h = 1.05) => B(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, y + h, 'cloth', { bale: 1, prop: 1 });
export const cot = (x, z, q = 0, y = 0) => part(x, z, q, -0.5, 0.5, -1, 1, y, y + 0.5, 'wood', { ghostArt: 0, cot: 1 });
export const stall = (x, z, way, c) => { way ? B(x - 0.9, x + 0.9, z - 1.5, z + 1.5, 0, 1, 'wood', { stall: c }) : B(x - 1.5, x + 1.5, z - 0.9, z + 0.9, 0, 1, 'wood', { stall: c }); deco('awning', x, 0, z, way ? 1 : 0, { c }); };
export const low = (x, z, w, d, m = 'sand', h = 1.15, y = 0) => B(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, y + h, m, { bench: 2 }); // a low wall to hide behind
// A cloth roof on four posts. Whoever lands on it is thrown up again.
export const tent = (x0, x1, z0, z1, h, c, o) => { for (const [x, z] of [[x0 + 0.1, z0 + 0.1], [x1 - 0.1, z0 + 0.1], [x0 + 0.1, z1 - 0.1], [x1 - 0.1, z1 - 0.1]]) C(x, z, 0.09, 0, h, 'wood', { post: 1 }); B(x0, x1, z0, z1, h - 0.12, h, 'cloth', { tent: c, spring: 1, ...o }); };
// A pit with steps on all four sides, every step low enough to walk up. Returns its floor.
export function pit(x0, x1, z0, z1, deep, wide = 0.6, m = 'step', o) { const n = Math.ceil(deep / 0.44), h = deep / n; hole(x0, x1, z0, z1); for (let i = 1; i < n; i++) { const a = (i - 1) * wide, b = i * wide, y = -h * i; B(x0 + a, x1 - a, z0 + a, z0 + b, -deep - 0.5, y, m, o); B(x0 + a, x1 - a, z1 - b, z1 - a, -deep - 0.5, y, m, o); B(x0 + a, x0 + b, z0 + b, z1 - b, -deep - 0.5, y, m, o); B(x1 - b, x1 - a, z0 + b, z1 - b, -deep - 0.5, y, m, o); } const e = (n - 1) * wide; B(x0 + e, x1 - e, z0 + e, z1 - e, -deep - 0.5, -deep, m, { floor: 1, ...o }); B(x0 - 0.4, x1 + 0.4, z0 - 0.4, z0, -deep - 0.5, -0.6, m); B(x0 - 0.4, x1 + 0.4, z1, z1 + 0.4, -deep - 0.5, -0.6, m); B(x0 - 0.4, x0, z0, z1, -deep - 0.5, -0.6, m); B(x1, x1 + 0.4, z0, z1, -deep - 0.5, -0.6, m); return [x0 + e, x1 - e, z0 + e, z1 - e]; }
// A straight ditch, open on top.
export function ditch(x0, x1, z0, z1, deep, m = 'sand', floor = 'step', ends = {}) { hole(x0, x1, z0, z1); B(x0, x1, z0, z1, -deep - 0.6, -deep, floor, { floor: 1 }); B(x0, x1, z0 - 0.4, z0, -deep - 0.6, -0.6, m); B(x0, x1, z1, z1 + 0.4, -deep - 0.6, -0.6, m); if (ends.w !== false) B(x0 - 0.4, x0, z0 - 0.4, z1 + 0.4, -deep - 0.6, -0.6, m); if (ends.e !== false) B(x1, x1 + 0.4, z0 - 0.4, z1 + 0.4, -deep - 0.6, -0.6, m); }
