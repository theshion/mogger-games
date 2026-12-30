// Act Natural: the tools that the film lot is drawn with. Metres. x is east, z is south, y is up. The way something looks: sin a to the east, cos a to the south.
// Solids are boxes (k b), ramps (k r) and round pillars (k c). m says what they are made of, 'layer.colour'. A thin wall has two sides: 'north or west/south or east'.
export const S = [], DECOR = [], LAMPS = [], POOLS = [], GROUND = [], SPOTS = [], PLACES = [], BASE = [];

// ---------------------------------------------------------------- turned over: where a part really goes. t: [x from z?, sign and place of x, sign and place of z]
let T = null; const same = (a, b) => (a < b ? [a, b] : [b, a]);
const X = (x, z) => T[1] * (T[0] ? z : x) + T[2], Z = (x, z) => T[3] * (T[0] ? x : z) + T[4];
const rect = (o) => { if (!T) return o; const [x0, x1] = same(X(o.x0, o.z0), X(o.x1, o.z1)), [z0, z1] = same(Z(o.x0, o.z0), Z(o.x1, o.z1)); return Object.assign(o, { x0, x1, z0, z1 }); };
const place = (o) => { if (!T) return o; const x = X(o.x, o.z), z = Z(o.x, o.z); return Object.assign(o, { x, z }); };
const angle = (a) => { if (!T) return a; const s = Math.sin(a), c = Math.cos(a); return T[0] ? Math.atan2(T[1] * c, T[3] * s) : Math.atan2(T[1] * s, T[3] * c); };
const FLIPS = { x: (c) => [0, -1, 2 * c, 1, 0], z: (c) => [0, 1, 0, -1, 2 * c], turn: (c, d) => [0, -1, 2 * c, -1, 2 * d], to: (c, d) => [0, 1, c, 1, d], r: (c, d) => [1, 1, c, -1, d], l: (c, d) => [1, -1, c, 1, d] };
// x: mirrored at x = c. z: at z = c. turn: half around (c, d). to: moved by (c, d). r, l: a quarter turn and then moved (r: what was south is east, l: what was south is west).
export function flip(k, c, d, fn) { const was = T, t = FLIPS[k](c, d); T = was ? [t[0] ^ was[0], ...(was[0] ? [was[1] * t[3], was[1] * t[4] + was[2], was[3] * t[1], was[3] * t[2] + was[4]] : [was[1] * t[1], was[1] * t[2] + was[2], was[3] * t[3], was[3] * t[4] + was[4]])] : t; try { fn(-1); } finally { T = was; } }
export function both(k, c, fn) { fn(1); flip(k, c, 0, fn); }
export const move = (dx, dz, fn) => flip('to', dx, dz, fn);

const solid = (o) => { S.push(o); return o; };
export const B = (x0, x1, z0, z1, y0, y1, m, o) => (x1 - x0 < 0.01 || z1 - z0 < 0.01 || y1 - y0 < 0.01 ? null : solid(rect({ k: 'b', x0, x1, z0, z1, y0, y1, m, ...o })));
// The top of a ramp goes from ya at the low x (or z) to yb at the high one. thin: only 0.3 thick, people can stand below. steps: it looks like stairs.
export function R(ax, x0, x1, z0, z1, y0, ya, yb, m, o) { const s = { k: 'r', ax, x0, x1, z0, z1, y0: o?.thin ? Math.min(ya, yb) - 0.3 : y0, y1: Math.max(ya, yb), ya, yb, m, ...o }; if (T) { const up = ax === 'x' ? (T[0] ? T[3] : T[1]) : T[0] ? T[1] : T[3]; rect(s); if (T[0]) s.ax = ax === 'x' ? 'z' : 'x'; if (up < 0) { s.ya = yb; s.yb = ya; } } return solid(s); }
export const C = (x, z, r, y0, y1, m, o) => { const s = place({ k: 'c', x, z, r, y0, y1, m, ...o }); return solid(Object.assign(s, { x0: s.x - r, x1: s.x + r, z0: s.z - r, z1: s.z + r })); };
// A box that stands at an angle: w to its side, d to its front, turned so that it looks along a.
export function turned(x, z, w, d, a, y0, y1, m, o) { const q = place({ x, z }), t = angle(a), c = Math.cos(t), n = Math.sin(t), hx = (Math.abs(c) * w + Math.abs(n) * d) / 2, hz = (Math.abs(n) * w + Math.abs(c) * d) / 2; return solid({ k: 'b', x: q.x, z: q.z, a: t, lx0: q.x - w / 2, lx1: q.x + w / 2, lz0: q.z - d / 2, lz1: q.z + d / 2, x0: q.x - hx, x1: q.x + hx, z0: q.z - hz, z1: q.z + hz, y0, y1, m, ...o }); }
export const deco = (n, x, y, z, a = 0, o) => { const q = place({ n, x, y, z, a, ...o }); q.a = angle(a); DECOR.push(q); return q; };
export const area = (n, x0, x1, z0, z1, y0, y1, o) => { const q = rect({ n, x0, x1, z0, z1, y0, y1, ...o }); DECOR.push(q); return q; };
// A lamp. to: the point it is aimed at, then it is a film lamp. s: how big it is. safe: it stays on when the lights of a place go out.
export const lamp = (x, y, z, c, p, o) => { const q = place({ x, y, z, c, p, ...o }); if (o?.to) { const t = place({ x: o.to[0], z: o.to[2] }); q.to = [t.x, o.to[1], t.z]; } LAMPS.push(q); };
export const pool = (o) => { POOLS.push('r' in o ? place(o) : rect(o)); };
export const ground = (x0, x1, z0, z1, m, o) => { GROUND.push(rect({ x0, x1, z0, z1, m, ...o })); }; // what the floor at height 0 is made of; the last one counts
export const start = (x, z, y = 0) => { const q = place({ x, z }); BASE.push([q.x, q.z, y]); };

// ---------------------------------------------------------------- walls
const turn = (m, way) => { if (!T || !m.includes('/')) return m; const n = way === 'x' ? (T[0] ? T[1] : T[3]) : T[0] ? T[3] : T[1]; return n < 0 ? m.split('/').reverse().join('/') : m; };
// A wall along x (way 'x', at = z) or along z. Holes: [from, to, bottom, top, kind]. d door, e door of steel, w window, s shop window, o open, a arch, b big door of a stage.
// A narrow door sits so that somebody who walks along the lines of the grid gets through without a turn.
const door = (way, at, h) => { const [a, b, , , kind] = h, w = b - a; if (!'deo'.includes(kind) || w > 1.7 || !T) return h; const c = (a + b) / 2, p = way === 'x' ? (T[0] ? Z(c, at) : X(c, at)) : T[0] ? X(at, c) : Z(at, c), s = way === 'x' ? (T[0] ? T[3] : T[1]) : T[0] ? T[1] : T[3], off = p - (Math.floor(p) + 0.5), free = w / 2 - 0.36, d = off > free ? free - off : off < -free ? -free - off : 0; return d ? [a + d * s, b + d * s, ...h.slice(2)] : h; };
export function wall(way, at, from, to, y0, y1, gaps = [], m = 'ply', t = 0.22, o) {
  const holes = gaps.map((h) => door(way, at, h));
  const mm = turn(m, way), run = (way === 'x') !== !!(T && T[0]) ? 'x' : 'z', put = (a, b, c, d, q) => (way === 'x' ? B(a, b, at - t / 2, at + t / 2, c, d, mm, { wall: 1, way: run, ...o, ...q }) : B(at - t / 2, at + t / 2, a, b, c, d, mm, { wall: 1, way: run, ...o, ...q }));
  let p = from;
  for (const [a, b, c, d, kind, q] of [...holes].sort((q, r) => q[0] - r[0])) {
    put(p, a, y0, y1); put(a, b, y0, y0 + c); put(a, b, y0 + d, y1); if (kind === 'w' || kind === 's') put(a, b, y0 + c, y0 + d, { m: 'glass', clear: 1, wall: 0 }); p = b;
    const h = { n: 'hole', kind, way, at, t, a, b, y0: y0 + c, y1: y0 + d, m: mm, ...o, ...q }; if (T) { const e = way === 'x' ? [X(a, at), Z(a, at), X(b, at), Z(b, at)] : [X(at, a), Z(at, a), X(at, b), Z(at, b)], w = (way === 'x') !== !!T[0] ? 'x' : 'z'; h.way = w; h.at = w === 'x' ? e[1] : e[0]; [h.a, h.b] = w === 'x' ? same(e[0], e[2]) : same(e[1], e[3]); } DECOR.push(h);
  }
  put(p, to, y0, y1);
}
// Four walls: holes for each side. out/in: what they look like from outside and inside.
export function room(x0, x1, z0, z1, y0, y1, holes, out, inn, t = 0.22, o) {
  if (holes.n !== false) wall('x', z0 + t / 2, x0, x1, y0, y1, holes.n, `${out}/${inn}`, t, o); if (holes.s !== false) wall('x', z1 - t / 2, x0, x1, y0, y1, holes.s, `${inn}/${out}`, t, o);
  if (holes.w !== false) wall('z', x0 + t / 2, z0 + t, z1 - t, y0, y1, holes.w, `${out}/${inn}`, t, o); if (holes.e !== false) wall('z', x1 - t / 2, z0 + t, z1 - t, y0, y1, holes.e, `${inn}/${out}`, t, o);
}
// A floor with holes in it: [x0, x1, z0, z1].
export function slab(x0, x1, z0, z1, y0, y1, holes, m, o) {
  const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])])].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b);
  for (let i = 0; i + 1 < xs.length; i++) { const a = xs[i], b = xs[i + 1], cut = holes.filter((h) => h[0] < b - 0.001 && h[1] > a + 0.001 && h[2] < z1 && h[3] > z0).sort((p, q) => p[2] - q[2]); let p = z0; for (const h of cut) { B(a, b, p, Math.max(p, h[2]), y0, y1, m, o); p = Math.max(p, h[3]); } B(a, b, p, z1, y0, y1, m, o); }
}
// Something along the edges of a place high up: a railing. Sides without one are false, gaps: { n: [[a, b]] }. look: pipe, wood, stone
export function rail(x0, x1, z0, z1, y, gaps = {}, look = 'pipe', h = 1) {
  const t = 0.1, run = (way, at, a, b, g) => { let p = a; const put = (c, d) => { if (d - c < 0.05) return; way === 'x' ? B(c, d, at - t / 2, at + t / 2, y, y + h, 'metal.black', { rail: look, clear: 1 }) : B(at - t / 2, at + t / 2, c, d, y, y + h, 'metal.black', { rail: look, clear: 1 }); }; for (const [c, d] of [...(g || [])].sort((q, r) => q[0] - r[0])) { put(p, c); p = d; } put(p, b); };
  if (gaps.n !== false) run('x', z0 + t / 2, x0, x1, gaps.n); if (gaps.s !== false) run('x', z1 - t / 2, x0, x1, gaps.s); if (gaps.w !== false) run('z', x0 + t / 2, z0 + t, z1 - t, gaps.w); if (gaps.e !== false) run('z', x1 - t / 2, z0 + t, z1 - t, gaps.e);
}
// Stairs: up along x or z from (y0) to (y1). dir: 1 up towards the higher number, -1 towards the lower one. Below them is room.
export const stairs = (ax, x0, x1, z0, z1, y0, y1, dir = 1, m = 'plank.dark', o) => R(ax, x0, x1, z0, z1, y0, dir > 0 ? y0 : y1, dir > 0 ? y1 : y0, m, { steps: 1, thin: 1, ...o });

// ---------------------------------------------------------------- the buildings of the lot: 45 x 43 m, 10.6 high, with a crew way behind the set
export const HX = 22.5, HZ = 21.5;
export function stage(no, big, small, floor = 'deck') {
  const h = { n: [], s: [], e: [], w: [] }; for (const [s, at] of big) h[s].push([at - 2.6, at + 2.6, 0, 5.4, 'b']); for (const [s, at] of small) h[s].push([at - 0.65, at + 0.65, 0, 2.4, 'e']);
  ground(-HX, HX, -HZ, HZ, floor); const o = { hall: no }; wall('x', -HZ + 0.25, -HX, HX, 0, 10.6, h.n, 'ribs.hall/quilt.grey', 0.5, o); wall('x', HZ - 0.25, -HX, HX, 0, 10.6, h.s, 'quilt.grey/ribs.hall', 0.5, o); wall('z', -HX + 0.25, -HZ + 0.5, HZ - 0.5, 0, 10.6, h.w, 'ribs.hall/quilt.grey', 0.5, o); wall('z', HX - 0.25, -HZ + 0.5, HZ - 0.5, 0, 10.6, h.e, 'quilt.grey/ribs.hall', 0.5, o);
  B(-HX, HX, -HZ, HZ, 10.6, 11, 'metal.roof', { lid: 1 }); area('hall', -HX, HX, -HZ, HZ, 0, 10.6, { no, big: big.map(([s, at]) => s + at), t: T ? [T[2], T[4]] : [0, 0] });
  for (const [x, z] of [[-14, -20.4], [14, -20.4], [-14, 20.4], [14, 20.4]]) lamp(x, 5.2, z, 'safe', 26, { safe: 1, s: 0.3 }); // the small lamps that never go out
}
export const spotlight = (x, z, c, p, tx, tz, o) => lamp(x, 8.3, z, c, p, { to: [tx, 0, tz], s: 0.5, rig: 1, ...o }); // a film lamp under the roof
// A walk under the roof along a wall, with its stairs.
export const steel = (x0, x1, z0, z1, y, gaps) => { B(x0, x1, z0, z1, y - 0.12, y, 'metal.steel', { grate: 1 }); if (gaps) rail(x0, x1, z0, z1, y, gaps); };

// ---------------------------------------------------------------- where things stand. kinds: one of these. p: how often there is something at all. on: what stands on top of it: [kinds, to its side, to its front, turned by, how often]
export const put = (kinds, x, z, a = 0, o = {}) => { const q = place({ kinds: kinds.split(' '), x, z, y: 0, p: 0.86, ...o }); q.a = angle(a); if (T && q.on && T[1] * T[3] * (T[0] ? -1 : 1) < 0) q.on = q.on.map(([k, l, f, t = 0, ...r]) => [k, -l, f, -t, ...r]); SPOTS.push(q); return q; };
export const row = (kinds, n, x0, z0, x1, z1, a = 0, o) => { for (let i = 0; i < n; i++) { const q = n > 1 ? i / (n - 1) : 0; put(kinds, x0 + (x1 - x0) * q, z0 + (z1 - z0) * q, a, o); } };
// A rack of steel or wood: boards at these heights, things on every board. Long along x, open to both sides. each: what stands on the boards
export function rack(x0, x1, z, d, ys, kinds, n, o = {}) {
  for (const y of ys) B(x0, x1, z - d / 2, z + d / 2, y - 0.06, y, o.m || 'ply.pine', { board: 1 }); const top = (o.top || ys.at(-1) + 0.9), k = Math.max(1, Math.round((x1 - x0) / 2.6)); for (let i = 0; i <= k; i++) for (const s of [-1, 1]) B(...((x) => [x - 0.04, x + 0.04])(x0 + 0.04 + ((x1 - x0 - 0.08) * i) / k), z + s * (d / 2 - 0.04) - 0.04, z + s * (d / 2 - 0.04) + 0.04, 0, top, 'metal.steel', { post: 1, thinly: 1 });
  ys.forEach((y, j) => { const l = Array.isArray(kinds) ? kinds[j % kinds.length] : kinds; if (l) for (let i = 0; i < n; i++) put(l, x0 + 0.5 + ((x1 - x0 - 1) * i) / Math.max(1, n - 1), z + (o.off || 0), o.a ?? (i % 2 ? Math.PI : 0), { y, p: 0.7, ...o.put }); });
}
export const Q = Math.PI / 2;
export function site(k, name, x, z, fn) { PLACES.push({ k, name, x, z }); const at = PLACES.length - 1, a = [S.length, DECOR.length, LAMPS.length, SPOTS.length, BASE.length]; move(x, z, fn); const own = (l, i) => { for (; i < l.length; i++) l[i].of ??= at; }; own(S, a[0]); own(DECOR, a[1]); own(LAMPS, a[2]); own(SPOTS, a[3]); PLACES[at].starts = BASE.slice(a[4]); }

// ---------------------------------------------------------------- things that stand in more than one place
// A parked car, 4.3 m long; its front looks along a, which is a quarter turn.
export const car = (x, z, a, c) => { const w = Math.abs(Math.sin(a)) > 0.7; B(x - (w ? 2.15 : 0.88), x + (w ? 2.15 : 0.88), z - (w ? 0.88 : 2.15), z + (w ? 0.88 : 2.15), 0, 0.92, 'metal.car', { art: 0 }); B(x - (w ? 1.1 : 0.74), x + (w ? 1.1 : 0.74), z - (w ? 0.74 : 1.1), z + (w ? 0.74 : 1.1), 0.92, 1.42, 'metal.car', { art: 0 }); deco('car', x, 0, z, a, { c }); };
// A street lamp whose arm reaches along a.
export const pole = (x, z, a, y = 0.14) => { C(x, z, 0.09, y, 5.2, 'metal.black', { post: 1 }); deco('streetlamp', x, y, z, a); lamp(x + Math.sin(a) * 1.3, 4.9, z + Math.cos(a) * 1.3, 'sodium', 210, { s: 0.25, safe: 1, to: [x + Math.sin(a) * 1.6, 0, z + Math.cos(a) * 1.6], w: 130 }); };
