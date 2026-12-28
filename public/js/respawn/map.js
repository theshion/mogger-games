// No Respawn: the city. One big map for the server, the phones and the art tools.
// Metres. x is east, z is south, y is up. Solids are boxes (k b), ramps (k r) and round pillars (k c).
// A storey is 3.8 m. The stepwell in the middle goes down 10.4 m.
export const S = [], VEILS = [], POOLS = [], LAMPS = [], DECOR = [], F = 3.8, HALF = 88;
const id = (o) => { S.push(o); return o; };
export const B = (x0, x1, z0, z1, y0, y1, m, o) => (x1 - x0 < 0.01 || z1 - z0 < 0.01 || y1 - y0 < 0.01 ? null : id({ k: 'b', x0, x1, z0, z1, y0, y1, m, ...o }));
// The top of a ramp goes from ya at the low x (or z) to yb at the high one.
const R = (ax, x0, x1, z0, z1, y0, ya, yb, m, o) => id({ k: 'r', ax, x0, x1, z0, z1, y0, y1: Math.max(ya, yb), ya, yb, m, ...o });
const C = (x, z, r, y0, y1, m, o) => id({ k: 'c', x, z, r, y0, y1, x0: x - r, x1: x + r, z0: z - r, z1: z + r, m, ...o });
const deco = (n, x, y, z, a = 0, o) => DECOR.push({ n, x, y, z, a, ...o });
const lamp = (x, y, z, c = 'warm', o) => LAMPS.push({ x, y, z, c, ...o });
const veil = (x0, z0, x1, z1, y0, y1, c) => VEILS.push({ x0, z0, x1, z1, y0, y1, c }); // cloth: nobody sees through, everything flies through

// A wall along x (way 'x', at = z) or along z. Holes are [from, to, bottom, top, kind]: a = arch, d = door, w = window, o = open.
function wall(way, at, from, to, y0, y1, holes = [], m = 'cream', t = 0.5, o) {
  const put = (a, b, c, d, q) => (way === 'x' ? B(a, b, at - t / 2, at + t / 2, c, d, m, { ...o, ...q }) : B(at - t / 2, at + t / 2, a, b, c, d, m, { ...o, ...q }));
  let p = from;
  for (const [a, b, c, d, kind] of [...holes].sort((q, r) => q[0] - r[0])) {
    put(p, a, y0, y1); put(a, b, y0, y0 + c); put(a, b, y0 + d, y1, kind === 'a' ? { arch: 1 } : null); p = b;
    DECOR.push({ n: 'hole', kind, way, at, t, a, b, y0: y0 + c, y1: y0 + d, m });
  }
  put(p, to, y0, y1);
}
// A floor with holes in it: [x0, x1, z0, z1].
function slab(x0, x1, z0, z1, y0, y1, holes, m, o) {
  const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])])].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b);
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i], b = xs[i + 1], cut = holes.filter((h) => h[0] < b - 0.001 && h[1] > a + 0.001).sort((p, q) => p[2] - q[2]); let p = z0;
    for (const h of cut) { B(a, b, p, Math.max(p, h[2]), y0, y1, m, o); p = Math.max(p, h[3]); }
    B(a, b, p, z1, y0, y1, m, o);
  }
}
// A low wall around a roof or a hole. gaps: { n: [[a, b]], s: [], e: [], w: [] }; a side that is false has no wall.
function rail(x0, x1, z0, z1, y, h, gaps = {}, m = 'cream', t = 0.3, o) {
  const cut = (g) => (g || []).map(([a, b]) => [a, b, 0, h, 'o']), run = (way, at, a, b, g) => { let p = a; for (const [c, d] of cut(g).sort((q, r) => q[0] - r[0])) { way === 'x' ? B(p, c, at - t / 2, at + t / 2, y, y + h, m, { rail: 1, ...o }) : B(at - t / 2, at + t / 2, p, c, y, y + h, m, { rail: 1, ...o }); p = d; } way === 'x' ? B(p, b, at - t / 2, at + t / 2, y, y + h, m, { rail: 1, ...o }) : B(at - t / 2, at + t / 2, p, b, y, y + h, m, { rail: 1, ...o }); };
  if (gaps.n !== false) run('x', z0 + t / 2, x0, x1, gaps.n); if (gaps.s !== false) run('x', z1 - t / 2, x0, x1, gaps.s);
  if (gaps.w !== false) run('z', x0 + t / 2, z0 + t, z1 - t, gaps.w); if (gaps.e !== false) run('z', x1 - t / 2, z0 + t, z1 - t, gaps.e);
}
// A house nobody can enter. The art tool puts windows, doors and balconies on it.
const house = (x0, x1, z0, z1, y1, m, gaps, o) => { B(x0, x1, z0, z1, 0, y1, m, { house: 1, ...o }); if (gaps) rail(x0, x1, z0, z1, y1, 0.95, gaps, m); };
// A house with a room: holes for each side, one floor with a roof.
function room(x0, x1, z0, z1, y0, y1, holes, m, { roof = true, inside = 'cream', gaps = null, cut = [], t = 0.4, o } = {}) {
  wall('x', z0 + t / 2, x0, x1, y0, y1 - 0.35, holes.n, m, t, o); wall('x', z1 - t / 2, x0, x1, y0, y1 - 0.35, holes.s, m, t, o);
  wall('z', x0 + t / 2, z0 + t, z1 - t, y0, y1 - 0.35, holes.w, m, t, o); wall('z', x1 - t / 2, z0 + t, z1 - t, y0, y1 - 0.35, holes.e, m, t, o);
  if (roof) slab(x0, x1, z0, z1, y1 - 0.35, y1, cut, 'roof', { edge: m });
  if (gaps) rail(x0, x1, z0, z1, y1, 0.95, gaps, m);
  DECOR.push({ n: 'room', x0, x1, z0, z1, y0, y1, m: inside });
}
const crate = (x, z, y = 0, s = 1.1, o) => B(x - s / 2, x + s / 2, z - s / 2, z + s / 2, y, y + s, 'crate', { prop: 1, ...o });
const tree = (x, z, y = 0, r = 0.3, n = 'neem') => { C(x, z, r, y, y + 3.4, 'bark', { tree: n }); deco('tree', x, y, z, (x * 7 + z * 3) % 6, { kind: n }); };
const pot = (x, z, y = 0, r = 0.42, h = 0.8) => { C(x, z, r, y, y + h, 'clay', { pot: 1 }); };

const holes = []; // openings in the ground: the stepwell and all stairs that go down
// ---------------------------------------------------------------- the stepwell
export const TIER = 2.6, H = [28, 24.2, 20.4, 16.6];
const LAND = 0.7, RUN = 3.2, WIDE = 1.25;
const SIDES = { n: (u, v) => [-u, -v], s: (u, v) => [u, v], e: (u, v) => [v, -u], w: (u, v) => [-v, u] };
function onSide(s) { // the same thing on all four sides: u along the side, v away from the middle
  const f = SIDES[s], rect = (u0, u1, v0, v1) => { const [a, b] = f(u0, v0), [c, d] = f(u1, v1); return [Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)]; };
  return { b: (u0, u1, v0, v1, y0, y1, m, o) => B(...rect(u0, u1, v0, v1), y0, y1, m, o), at: f, rect,
    r: (u0, u1, v0, v1, y0, ya, yb, m, o) => { const q = rect(u0, u1, v0, v1), ax = s === 'n' || s === 's' ? 'x' : 'z', flip = s === 'n' || s === 'e'; return R(ax, ...q, y0, flip ? yb : ya, flip ? ya : yb, m, o); },
    rv: (u0, u1, v0, v1, y0, ya, yb, m, o) => { const q = rect(u0, u1, v0, v1), ax = s === 'n' || s === 's' ? 'z' : 'x', flip = s === 'n' || s === 'w'; return R(ax, ...q, y0, flip ? yb : ya, flip ? ya : yb, m, o); } };
}
const STAIRS = [[-22, -11, 0, 11, 22], [-17.6, -7.4, 7.4, 17.6], [-14, -4.7, 4.7, 14], [-10, 0, 10]];
for (const s of ['n', 's', 'e', 'w']) {
  const q = onSide(s), long = s === 'n' || s === 's';
  for (let k = 1; k <= 3; k++) { // terraces
    const y = -TIER * k, a = long ? H[k - 1] : H[k], v0 = H[k], v1 = H[k - 1], tun = k === 1 ? (s === 'n' ? 12 : 2) : 0;
    if (!tun) q.b(-a, a, v0, v1, -12, y, 'step', { tier: k });
    else { q.b(-a, -tun, v0, v1, -12, y, 'step', { tier: k }); q.b(tun, a, v0, v1, -12, y, 'step', { tier: k }); q.b(-tun, tun, v0, v1, y - 0.4, y, 'step', { tier: k }); q.b(-tun, tun, v0, v1, -12, -2 * TIER, 'step'); }
  }
  q.b(-28.6, 28.6, 28, 28.6, -3, -0.6, 'step'); // holds the street
  STAIRS.forEach((list, i) => { // pairs of flights that meet at the top
    const top = -TIER * i, low = top - TIER, v1 = H[i], v0 = v1 - WIDE;
    for (const u of list) { q.r(u - LAND - RUN, u - LAND, v0, v1, low - 0.3, low, top, 'step', { stairs: 1 }); q.b(u - LAND, u + LAND, v0, v1, low - 0.3, top, 'step', { land: 1 }); q.r(u + LAND, u + LAND + RUN, v0, v1, low - 0.3, top, low, 'step', { stairs: 1 }); }
    if (i === 0) { let p = -28; for (const u of [...list, 99]) { const e = Math.min(28, u - 1.5); q.b(p, e, 28, 28.4, 0, 0.9, 'sand', { rail: 1 }); p = u + 1.5; } }
  });
}
B(-H[3], H[3], -H[3], H[3], -12, -4 * TIER, 'step', { floor: 1 });
B(-10, 10, -10, 10, -10.4, -10.38, 'pool', { ghost: 1 }); POOLS.push({ x0: -10.5, x1: 10.5, z0: -10.5, z1: 10.5, y: -10.12, c: 'teal' });
rail(-11, 11, -11, 11, -10.4, 0.36, { n: [[-1.6, 1.6]], s: [[-1.6, 1.6]], e: [[-1.6, 1.6]], w: [[-1.6, 1.6]] }, 'step', 0.5);
B(-4, 4, -4, 4, -10.4, -9.5, 'marble', { plinth: 1 }); for (const [a, b, c, d, ax, p, r] of [[-1.5, 1.5, 4, 5.4, 'z', -9.5, -10.4], [-1.5, 1.5, -5.4, -4, 'z', -10.4, -9.5], [4, 5.4, -1.5, 1.5, 'x', -9.5, -10.4], [-5.4, -4, -1.5, 1.5, 'x', -10.4, -9.5]]) R(ax, a, b, c, d, -10.4, p, r, 'marble', { stairs: 1 });
for (const [x, z] of [[-2.9, -2.9], [2.9, -2.9], [-2.9, 2.9], [2.9, 2.9]]) C(x, z, 0.32, -9.5, -6.2, 'marble', { col: 1 });
B(-3.7, 3.7, -3.7, 3.7, -6.2, -5.7, 'marble', { cornice: 1 }); C(0, 0, 2.9, -5.7, -4.6, 'marble', { dome: 1 }); lamp(0, -6.6, 0, 'warm', { p: 60, hang: 1 });
holes.push([-28, 28, -28, 28]);

// ---------------------------------------------------------------- the ways down there: north to the haveli, south to the cistern, east to the bazaar, west to the garden
const LOW = -2 * TIER, CEIL = -3;
{ // north: a hall behind an arcade
  const q = onSide('n');
  for (const u of [-7.2, -2.4, 2.4, 7.2]) q.b(u - 0.6, u + 0.6, 24.2, 25.2, LOW, CEIL, 'sand', { pier: 1 });
  B(-12, 12, -37, -28, LOW - 0.6, LOW, 'step', { floor: 1 }); B(-12.6, -12, -37, -28, LOW, -0.6, 'sand'); B(12, 12.6, -37, -28, LOW, -0.6, 'sand'); wall('x', -37.3, -12.6, 12.6, LOW, -0.6, [[5.4, 8.6, 0, 4, 'o']], 'sand', 0.6); B(-12, 12, -28.4, -28, CEIL, -0.6, 'sand');
  for (const x of [-6, 0, 6]) C(x, -32.4, 0.42, LOW, -0.6, 'sand', { col: 1 });
  crate(-9.6, -34.6, LOW); crate(-8.3, -35.1, LOW, 0.9); crate(9.8, -30.4, LOW); pot(-10.8, -30, LOW); pot(10.9, -35.6, LOW); pot(10.2, -34.9, LOW, 0.34, 0.6);
  R('z', 5.4, 8.6, -46.6, -37, LOW - 0.6, 0, LOW, 'step', { stairs: 1 }); B(4.9, 5.4, -46.6, -37.6, LOW, -0.6, 'sand'); B(8.6, 9.1, -46.6, -37.6, LOW, -0.6, 'sand'); holes.push([5.4, 8.6, -46.6, -38.9]);
  lamp(-3, -2, -34, 'warm', { p: 38, hang: 1 }); lamp(3, -2, -34, 'warm', { p: 38, hang: 1 });
}
{ // south
  B(-2, 2, 28, 42.4, LOW - 0.6, LOW, 'step', { floor: 1 }); B(-2.6, -2, 28, 42.4, LOW, -0.6, 'sand'); B(2, 2.6, 28, 42.4, LOW, -0.6, 'sand'); B(-2, 2, 28, 42.4, CEIL, -0.6, 'sand');
  lamp(0, -3.3, 31, 'warm', { p: 14 }); lamp(0, -3.3, 38, 'warm', { p: 14 });
}
for (const [s, c] of [['e', 1], ['w', -1]]) {
  const a = (x0, x1) => (c > 0 ? [x0, x1] : [-x1, -x0]);
  B(...a(28, 38), -2, 2, LOW - 0.6, LOW, 'step', { floor: 1 }); B(...a(28, 48), -2.5, -2, LOW, -0.6, 'sand'); B(...a(28, 48), 2, 2.5, LOW, -0.6, 'sand'); B(...a(28, 38), -2, 2, CEIL, -0.6, 'sand');
  R('x', ...a(38, 48), -2, 2, LOW - 0.6, c > 0 ? LOW : 0, c > 0 ? 0 : LOW, 'step', { stairs: 1 }); holes.push([...a(39.2, 48), -2, 2]);
  rail(...a(38.7, 48), -2.5, 2.5, 0, 0.95, { [s]: false, n: [], s: [] }, 'sand', 0.5); lamp(c * 33, -3.3, 0, 'warm', { p: 16 });
}

// ---------------------------------------------------------------- the haveli: a big old house around a court
{
  const m = 'rose', X = 26, N = -82, s = -38, w = [1, 2.5], W = (a) => [a - 0.75, a + 0.75, ...w, 'w'], door = (a, k = 'a') => [a - 0.95, a + 0.95, 0, 2.6, k], up = F;
  for (const y of [0, up]) { // outside walls
    const g = y === 0, top = y + F - 0.35;
    wall('x', s - 0.3, -X, X, y, top, g ? [[-2.2, 2.2, 0, 3.1, 'a'], W(-20), W(-16), W(-10.5), W(-6), W(11), W(16), W(20)] : [W(-20), W(-14), W(-8), [-2.6, 2.6, 0.9, 2.7, 'w'], W(8), W(14), W(20)], m, 0.6);
    wall('x', N + 0.3, -X, X, y, top, g ? [[-1.4, 1.4, 0, 2.8, 'a']] : [W(-8), W(0), W(8)], m, 0.6);
    wall('z', -X + 0.3, N + 0.6, s - 0.6, y, top, g ? [door(-56), W(-66), W(-50), W(-44)] : [W(-76), W(-66), W(-56), W(-46)], m, 0.6);
    wall('z', X - 0.3, N + 0.6, s - 0.6, y, top, g ? [door(-64), W(-54), W(-58), W(-72)] : [W(-76), W(-64), W(-54)], m, 0.6);
    // rooms around the gallery
    wall('x', -47, -X + 0.6, X - 0.6, y, top, g ? [[-2.2, 2.2, 0, 3.1, 'a'], door(-19.5), door(-9), door(11), door(16)] : [door(-20), door(-7, 'd'), door(7, 'd'), door(17)], 'cream');
    wall('x', -73, -X + 0.6, X - 0.6, y, top, g ? [door(-16.5), [-1.4, 1.4, 0, 2.8, 'a'], door(18)] : [door(-22.5), door(-6), door(6), door(16)], 'cream');
    wall('z', -13, -72.75, -47.25, y, top, g ? [door(-67), door(-53), W(-60)] : [door(-64), door(-52), W(-58)], 'cream');
    wall('z', 13, -72.75, -47.25, y, top, g ? [door(-67), door(-53), W(-60)] : [door(-68), door(-56), W(-62)], 'cream');
    wall('x', -60, -X + 0.6, -13.25, y, top, [door(-22)], 'cream'); wall('x', -60, 13.25, X - 0.6, y, top, [door(22)], 'cream');
    wall('z', -13, N + 0.6, -73.25, y, top, g ? [door(-79.6)] : [door(-77.5)], 'cream'); wall('z', 13, N + 0.6, -73.25, y, top, g ? [door(-77.5)] : [], 'cream');
    wall('z', -13, -46.75, s - 0.6, y, top, g ? [door(-42.5)] : [], 'cream'); wall('z', 13, -46.75, s - 0.6, y, top, g ? [] : [door(-42.5)], 'cream');
    if (g) { wall('z', -3, -46.75, s - 0.6, y, top, [door(-42.5)], 'cream'); wall('z', 3, -46.75, s - 0.6, y, top, [door(-42.5)], 'cream'); wall('z', -3, N + 0.6, -73.25, y, top, [door(-77.5)], 'cream'); wall('z', 3, N + 0.6, -73.25, y, top, [door(-77.5)], 'cream'); }
    // columns around the court
    for (const t of [-10, -5, 0, 5, 10]) for (const e of [-10, 10]) { if (t !== 0) C(t, e - 60, 0.3, y, top, 'marble', { col: 1, arc: 'x' }); if (Math.abs(t) < 10) C(e, t - 60, 0.3, y, top, 'marble', { col: 1, arc: 'z' }); }
  }
  const court = [-9.7, 9.7, -69.7, -50.3], nw = [-22.4, -15, -81.4, -79.3], se = [15.4, 22.8, -40.7, -38.6], ne = [15, 22.4, -81.4, -79.3], sw = [-22.8, -15.4, -40.7, -38.6];
  slab(-X, X, N, s, F - 0.35, F, [court, nw, se], 'pave', { edge: 'cream' }); slab(-X, X, N, s, 2 * F - 0.35, 2 * F, [court, ne, sw], 'roof', { edge: 'cream' });
  R('x', -22.4, -15, -81.4, -79.3, 0, F, 0, 'step', { stairs: 1 }); R('x', 15.4, 22.8, -40.7, -38.6, 0, 0, F, 'step', { stairs: 1 });
  R('x', 15, 22.4, -81.4, -79.3, F, F, 2 * F, 'step', { stairs: 1 }); R('x', -22.8, -15.4, -40.7, -38.6, F, 2 * F, F, 'step', { stairs: 1 });
  B(-22.4, -14.9, -79.3, -79.15, F, F + 0.95, 'wood', { rail: 1 }); B(15.4, 22.9, -40.85, -40.7, F, F + 0.95, 'wood', { rail: 1 }); B(14.9, 22.4, -79.3, -79.15, 2 * F, 2 * F + 0.95, 'cream', { rail: 1 }); B(-22.8, -15.3, -40.85, -40.7, 2 * F, 2 * F + 0.95, 'cream', { rail: 1 });
  rail(-X, X, N, s, 2 * F, 1, {}, m, 0.4, { jag: 1 });
  rail(-10, 10, -70, -50, F, 0.95, {}, 'marble', 0.2, { jali: 1 }); rail(-10, 10, -70, -50, 2 * F, 0.95, {}, 'cream', 0.3);
  // in the court
  B(-2.4, 2.4, -62.4, -57.6, 0, 0.55, 'marble', { plinth: 1 }); tree(0, -60, 0.55, 0.4); for (const [x, z] of [[-6.4, -66.2], [6.4, -66.2], [-6.4, -53.8], [6.4, -53.8]]) B(x - 0.75, x + 0.75, z - 0.75, z + 0.75, 0, 0.95, 'tile', { planter: 1 });
  B(-7.6, -5.4, -60.5, -59.5, 0, 0.5, 'marble', { bench: 1 }); B(5.4, 7.6, -60.5, -59.5, 0, 0.5, 'marble', { bench: 1 });
  // things in the rooms
  crate(-23.6, -69.6); crate(-22.4, -70.4, 0, 0.9); crate(-24, -51); crate(23.8, -50); crate(22.6, -49.4, 0, 0.9); crate(23.9, -69.8, 0, 1.3); crate(-6, -40.2); B(-18.6, -15.4, -56.4, -54.6, 0, 0.85, 'wood', { table: 1 }); B(16, 19.2, -68.4, -66.6, 0, 0.85, 'wood', { table: 1 }); B(-18, -16, -44.2, -42.6, 0, 0.85, 'wood', { table: 1 });
  crate(-9, -76, F); crate(8.6, -75.4, F, 1.3); crate(-23.8, -62.8, F); crate(23.6, -57, F); crate(20, -44, F, 0.9); crate(-10.6, -40, F); B(-2, 2, -44.6, -43.4, F, F + 0.85, 'wood', { table: 1 }); B(16.4, 18.4, -70.6, -67.4, F, F + 0.85, 'wood', { table: 1 }); B(-18.4, -16.4, -54.6, -51.4, F, F + 0.85, 'wood', { table: 1 });
  for (const [x, z] of [[-18, -63.6], [18, -56], [-8, -44.6], [8.4, -77.8], [-18, -50.6]]) B(x - 1.1, x + 1.1, z - 0.5, z + 0.5, 2 * F, 2 * F + 1.15, 'cream', { duct: 1 });
  for (const [x, z] of [[-22.6, -46], [22.6, -46], [-22.6, -76.4], [10.6, -76.4]]) { for (const [a, b] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) C(x + a, z + b, 0.22, 2 * F, 2 * F + 2.9, 'marble', { col: 1 }); B(x - 2.3, x + 2.3, z - 2.3, z + 2.3, 2 * F + 2.9, 2 * F + 3.3, 'marble', { cornice: 1 }); C(x, z, 1.9, 2 * F + 3.3, 2 * F + 4.3, 'marble', { dome: 1 }); }
  for (const [x, z, a, b] of [[0, -44, 3, 0.45], [-17, -58, 0.45, 2.4], [17, -70, 0.45, 2.4], [0, -76, 2.6, 0.45], [12.6, -48, 1.8, 0.45], [-12.4, -73.4, 1.8, 0.45]]) B(x - a, x + a, z - b, z + b, 2 * F, 2 * F + 1.15, 'cream', { bench: 2 });
  B(-23, -20, -72, -69, 2 * F, 2 * F + 2.2, 'metal', { tank: 1 }); B(19.6, 23, -60, -57, 2 * F, 2 * F + 1.2, 'metal', { solar: 1 });
  for (const [x, z] of [[-18, -66.5], [-18, -53.5], [18, -66.5], [18, -53.5], [-8, -42.6], [10.8, -42.8], [0, -42.6], [-8, -77.5], [8, -77.5]]) for (const y of [0, F]) lamp(x, y + 3, z, 'warm', { p: Math.abs(x) > 17 ? 36 : 24, hang: 1 });
  for (const [x, z] of [[-20.6, -76.4], [20.6, -76.4], [-20.6, -44.4], [20.6, -44.4], [15, -78], [-14.6, -78], [0, -77.6]]) for (const y of [0, F]) lamp(x, y + 3, z, 'warm', { p: 20, hang: 1 });
  for (const [x, z] of [[-11.5, -48.5], [11.5, -48.5], [-11.5, -71.5], [11.5, -71.5], [0, -48.5], [0, -71.5], [-11.5, -60], [11.5, -60]]) for (const y of [0, F]) lamp(x, y + 2.9, z, 'warm', { p: 12, hang: 1 });
}

// ---------------------------------------------------------------- the bazaar: a crooked street, shops, roofs, a bridge or two
{
  // west side of the street
  house(38, 55, -60, -48, 2 * F, 'blue', { s: [[44, 46.4]] }); // reached from the lower roof
  room(38, 46, -48, -38, 0, F, { s: [[41, 43, 0, 2.6, 'a']], e: [[-46, -44, 0, 2.6, 'd']] }, 'ochre', { gaps: { n: false, e: false, s: [] } });
  room(46, 55, -48, -38, 0, F, { e: [[-46.6, -39.4, 0, 3, 'o']], s: [[49, 51, 0, 2.6, 'a']], w: [[-46, -44, 0, 2.6, 'd']] }, 'cream', { gaps: { n: false, w: false, e: [], s: [[52, 54.7]] } });
  R('z', 44, 46.4, -48, -41.2, F, 2 * F, F, 'step', { stairs: 1 }); // up to the blue house
  B(52, 55, -38, -34, F - 0.35, F, 'wood', { plank: 1 }); // over the lane
  room(47, 55, -34, -25, 0, F, { e: [[-32.4, -26.6, 0, 3, 'o']], w: [[-30.4, -28.4, 0, 2.6, 'd']] }, 'cream', { gaps: { n: [[52, 54.7]], s: false, e: [[-31, -28]], w: [] } });
  room(47, 55, -25, -15, 0, F, { e: [[-23, -17, 0, 3, 'o']], w: [[-21, -19, 0, 2.6, 'd']] }, 'blue', { gaps: { n: false, s: false, e: [], w: [] } });
  room(47, 55, -15, -6, 0, F, { e: [[-13.6, -8.4, 0, 3, 'o']], w: [[-11.5, -9.5, 0, 2.6, 'd']], s: [[50, 52, 1, 2.5, 'w']] }, 'ochre', { gaps: { n: false, w: [[-14.6, -12.2]], e: [], s: [] } });
  house(38, 43.6, -34, -20, 2 * F, 'cream', { s: false }); house(38, 43.6, -20, -6, F, 'blue', { n: false, e: [[-14.6, -12.2]], w: [], s: [] });
  B(43.6, 47, -14.6, -12.2, F - 0.35, F, 'wood', { plank: 1 }); R('z', 38.4, 40.8, -20, -13.4, F, 2 * F, F, 'step', { stairs: 1 }); R('z', 43.7, 45.5, -32, -24.8, 0, 0, F, 'step', { stairs: 1 }); B(43.6, 47, -24.8, -22.2, F - 0.35, F, 'wood', { plank: 1 });
  house(38, 48, 6, 17, 2 * F, 'rose', { e: [[8, 10.4]] }); room(48, 59, 6, 17, 0, F, { e: [[8, 14, 0, 3, 'o']], n: [[51, 53, 0, 2.6, 'a']], s: [[52, 54, 0, 2.6, 'a']] }, 'cream', { gaps: { w: false, e: [[7.4, 9.8]], n: [], s: [[49, 51.4]] } }); R('x', 48, 55, 8, 10.4, F, 2 * F, F, 'step', { stairs: 1 });
  room(38, 59, 21, 34, 0, F, { n: [[42, 44, 0, 2.6, 'a'], [54, 56, 0, 2.6, 'a']], e: [[24.4, 30.4, 0, 3, 'o']], w: [[26.5, 28.5, 0, 2.6, 'a']], s: [[47, 49, 0, 2.6, 'd']] }, 'ochre', { gaps: { n: [[49, 51.4]], e: [], w: [], s: [[44, 46.4]] } }); B(49, 51.4, 17, 21, F - 0.35, F, 'wood', { plank: 1 });
  wall('x', 27.4, 44, 53, 0, F - 0.35, [[47.4, 49.4, 0, 2.6, 'd']], 'cream');
  // east side
  house(65, 80, -60, -46, 2 * F, 'cream', { s: false }); room(65, 80, -42, -30, 0, F, { w: [[-40, -34, 0, 3, 'o']], n: [[72, 74, 0, 2.6, 'a']], e: [[-37, -35, 0, 2.6, 'a']] }, 'rose', { gaps: { n: [[66, 68.4]], w: [[-31, -28]], e: [], s: false } }); house(65, 80, -30, -20, F, 'cream', { n: false, w: [[-31, -28]], e: [], s: [[76.6, 79]] });
  B(66, 68.4, -46, -42, F - 0.35, F, 'wood', { plank: 1 }); B(65, 68.4, -46.4, -46, 0, 0.01, 'pave'); R('x', 68.4, 75.6, -45.4, -43.2, 0, F, 0, 'step', { stairs: 1 }); B(55, 65, -31, -28, F - 0.5, F, 'sand', { bridge: 1 }); rail(55, 65, -31, -28, F, 0.95, { e: false, w: false }, 'sand', 0.25);
  R('z', 76.6, 79, -20, -12.8, 0, F, 0, 'step', { stairs: 1 }); // from the spice court to the roof
  room(66, 80, -4, 8, 0, F, { n: [[70, 72, 0, 2.6, 'a']], w: [[-2, 1, 1, 2.6, 'w'], [3, 5, 0, 2.6, 'a']], e: [[1, 3, 0, 2.6, 'a']] }, 'blue', { gaps: { n: [], e: [], w: [], s: false } }); house(69, 80, 8, 20, 2 * F, 'ochre', { n: [[73, 75.4]] }); R('z', 73, 75.4, 1, 8, F, F, 2 * F, 'step', { stairs: 1 });
  room(69, 80, 24, 34, 0, F, { w: [[26, 32, 0, 3, 'o']], n: [[73, 75, 0, 2.6, 'a']], e: [[28, 30, 0, 2.6, 'a']] }, 'cream', { gaps: { w: [[25, 27.4]], n: [], e: [], s: [] } }); B(59, 69, 25, 27.4, F - 0.4, F, 'wood', { plank: 1 }); rail(59, 69, 25, 27.4, F, 0.9, { e: false, w: false }, 'wood', 0.12);
  R('x', 80.2, 83.9, 9, 10.2, 0, 0, 0.02, 'pave'); R('z', 81.9, 83.9, 25, 32, 0, 0, F, 'step', { stairs: 1 }); B(80, 83.9, 32, 34, F - 0.4, F, 'wood', { plank: 1 });
  house(84, 92, -62, 36, 2 * F + 2, 'ochre'); house(38, 92, -72, -60, 2 * F + 1.5, 'rose', null, { back: 1 });
  // stalls and goods
  const stall = (x, z, way, c) => { way ? B(x - 0.9, x + 0.9, z - 1.5, z + 1.5, 0, 1, 'wood', { stall: c }) : B(x - 1.5, x + 1.5, z - 0.9, z + 0.9, 0, 1, 'wood', { stall: c }); deco('awning', x, 0, z, way ? 1 : 0, { c }); };
  stall(57.2, -53, 1, 'saffron'); stall(62.8, -50.5, 1, 'teal'); stall(60, -36, 0, 'rose'); stall(57, -22, 1, 'indigo'); stall(63, -24.6, 1, 'saffron'); stall(60.6, -9, 0, 'teal'); stall(61, 3, 1, 'rose'); stall(66.6, 14, 1, 'indigo'); stall(61.4, 19.4, 0, 'saffron'); stall(66, 31, 1, 'teal');
  crate(56.4, -44.6); crate(56.2, -43.3, 0, 0.9); crate(64, -39.4, 0, 1.3); crate(56.3, -14.6); crate(63.9, -17.4, 0, 1.3); crate(63.8, -16.1, 0, 0.9); crate(60.2, 14.6); crate(68, 22, 0, 1.2); crate(45.8, -16.4); crate(45.9, -8.6, 0, 0.9); crate(82, -50, 0, 1.3); crate(82.8, -28); crate(81.2, 4.6); crate(82.6, 17, 0, 1.3);
  crate(41, -45); crate(50, -45.4, 0, 1.2); crate(49.4, -32.6); crate(49.2, -17, 0, 1.2); crate(49, -8); crate(68, -32.6, 0, 1.2); crate(77.4, -40.6); crate(77.6, 5.6); crate(41.4, 31.8, 0, 1.3); crate(56.4, 32); crate(71.4, 32.2, 0, 1.2); crate(77.8, 25.6);
  B(69, 73.4, -14.6, -13.4, 0, 1.1, 'sand', { bench: 1 }); B(70.4, 71.6, -9, -5.6, 0, 1.1, 'sand', { bench: 1 }); tree(73.6, -9.6); pot(67, -18.6); pot(68, -18.8, 0, 0.36, 0.6); pot(79, -5); pot(66.4, -5.2, 0, 0.5, 1);
  veil(70, -17, 76, -17, 0.3, 2.9, 'indigo'); veil(56, -26, 64, -26, 2.2, 5.6, 'saffron'); veil(55, -1.8, 55, 5, 0.2, 2.8, 'rose'); veil(59, 11, 66, 11, 2.3, 5, 'indigo');
  for (const [x, z] of [[52, -43], [42, -43], [52, -29.5], [52, -20], [52, -10.5], [54, 11.5], [50, 24], [48, 31], [72, -36], [73, 2], [74.5, 29], [79.4, 31.6]]) lamp(x, 3, z, 'warm', { p: 28, hang: 1 });
  for (const [x, z] of [[60, -55], [60, -46], [60, -33.5], [60, -20], [60, -12], [62.6, -1], [62.6, 8], [64, 17], [64, 23], [64, 31], [82, -40], [82, -14], [82, 14], [45.6, -30], [45.4, -10], [43, 2.6], [51, -36]]) lamp(x, 3.4, z, 'bulb', { p: 16, wire: 1 });
}

// ---------------------------------------------------------------- the rampart and the garden
{
  const X0 = -86, X1 = -80; B(X0, X1, -62, 38, 0, 2 * F, 'sand', { fort: 1 }); B(X0, X0 + 0.7, -62, 38, 2 * F, 2 * F + 1.6, 'sand', { rail: 1, jag: 1 });
  for (const [a, b] of [[-62, -46.8], [-33.2, -30], [-30, -12.5], [-7.5, 9.6], [22.4, 38]]) B(X1 - 0.4, X1, a, b, 2 * F, 2 * F + 0.95, 'sand', { rail: 1 });
  for (const z of [-40, 16]) { C(-80, z, 6.8, 0, 2 * F, 'sand', { fort: 1 }); for (let i = 0; i < 9; i++) { const a = -1.2 + (i / 8) * 2.4; if (Math.abs(a) > 1.05 || i % 2) continue; } B(-74.4, -73.7, z - 3, z + 3, 2 * F, 2 * F + 1, 'sand', { rail: 1 }); B(-78.6, -75.6, z - 6.2, z - 5.6, 2 * F, 2 * F + 1, 'sand', { rail: 1 }); B(-78.6, -75.6, z + 5.6, z + 6.2, 2 * F, 2 * F + 1, 'sand', { rail: 1 }); }
  R('z', -80, -77.2, -28, -12.5, 0, 2 * F, 0, 'sand', { stairs: 1 }); R('z', -80, -77.2, -7.5, 8, 0, 0, 2 * F, 'sand', { stairs: 1 }); B(-80, -77.2, -33.6, -28, 0, 2 * F, 'sand', { fort: 1 }); B(-80, -77.2, 8, 9.6, 0, 2 * F, 'sand', { fort: 1 });
  house(-79.9, -79.5, -12.4, -7.6, 5.4, 'wood', null, { gate: 1, house: 0 });
  // water in a cross, a pavilion in the middle
  const cx = -58, cz = -12; POOLS.push({ x0: cx - 1.5, x1: cx + 1.5, z0: -46, z1: 22, y: -0.14, c: 'teal' }, { x0: -74, x1: -42, z0: cz - 1.5, z1: cz + 1.5, y: -0.14, c: 'teal' });
  holes.push([cx - 1.5, cx + 1.5, -46, cz - 5.4], [cx - 1.5, cx + 1.5, cz + 5.4, 22], [-74, cx - 5.4, cz - 1.5, cz + 1.5], [cx + 5.4, -42, cz - 1.5, cz + 1.5]);
  B(cx - 1.5, cx + 1.5, -46, 22, -1.1, -0.5, 'tile', { floor: 1 }); B(-74, cx - 1.5, cz - 1.5, cz + 1.5, -1.1, -0.5, 'tile', { floor: 1 }); B(cx + 1.5, -42, cz - 1.5, cz + 1.5, -1.1, -0.5, 'tile', { floor: 1 });
  B(cx - 5.4, cx + 5.4, cz - 5.4, cz + 5.4, 0, 0.9, 'marble', { plinth: 1 }); for (const [a, b, c, d, ax, p, q] of [[cx - 2, cx + 2, cz + 5.4, cz + 6.9, 'z', 0.9, 0], [cx - 2, cx + 2, cz - 6.9, cz - 5.4, 'z', 0, 0.9], [cx + 5.4, cx + 6.9, cz - 2, cz + 2, 'x', 0.9, 0], [cx - 6.9, cx - 5.4, cz - 2, cz + 2, 'x', 0, 0.9]]) R(ax, a, b, c, d, 0, p, q, 'marble', { stairs: 1 });
  for (const [x, z] of [[-3.8, -3.8], [3.8, -3.8], [-3.8, 3.8], [3.8, 3.8], [0, -3.8], [0, 3.8], [-3.8, 0], [3.8, 0]]) C(cx + x, cz + z, 0.28, 0.9, 4.2, 'marble', { col: 1 }); B(cx - 4.8, cx + 4.8, cz - 4.8, cz + 4.8, 4.2, 4.7, 'marble', { cornice: 1 }); C(cx, cz, 3.7, 4.7, 6, 'marble', { dome: 1 }); lamp(cx, 3.7, cz, 'warm', { p: 50, hang: 1 });
  for (const x of [cx - 8.4, cx + 8.4]) for (const z of [-41, -30, 8, 18]) { B(x - 3.4, x + 3.4, z - 0.45, z + 0.45, 0, 1.15, 'hedge', { hedge: 1 }); B(x - (x < cx ? 3.4 : -2.5), x + (x < cx ? -2.5 : 3.4), z + 0.45, z + 4.2, 0, 1.15, 'hedge', { hedge: 1 }); }
  for (const [x, z] of [[-68.5, -20.5], [-47.5, -20.5], [-68.5, -3.4], [-47.5, -3.4]]) { B(x - 1.9, x + 1.9, z - 0.5, z + 0.5, 0, 1.15, 'hedge', { hedge: 1 }); }
  for (const [x, z] of [[-69, -36], [-47, -36], [-69, 13], [-47, 13], [-70.4, -46.6], [-45.6, -46.6], [-70.4, 23.6], [-45.6, 23.6], [-63.6, -25], [-52.4, 1]]) tree(x, z);
  for (const [x, z] of [[-63.4, -34], [-52.6, 14.4], [-62.6, 2.6], [-53.4, -26.4]]) B(x - 1.2, x + 1.2, z - 0.35, z + 0.35, 0, 0.5, 'marble', { bench: 1 });
  for (const [x, z] of [[-75, -18], [-41.4, -33], [-41.4, 14]]) crate(x, z, 0, 1.2); pot(-51, -18.6); pot(-65, -18.6); pot(-51, -5.4); pot(-65, -5.4);
  // walls around the garden
  wall('z', -38, -52, 30, 0, 3.4, [[-47, -44, 0, 2.8, 'a'], [-33, -30, 0, 2.8, 'a'], [-13.5, -10.5, 0, 2.8, 'a'], [6, 9, 0, 2.8, 'a'], [21, 24, 0, 2.8, 'a']], 'rose', 0.6, { cap: 1 }); B(-38.3, -37.7, -2.5, 2.5, 0, 0.02, 'pave');
  room(-76, -40, -62, -52, 0, F, { s: [[-72, -70, 0, 2.6, 'a'], [-64, -62.5, 1, 2.5, 'w'], [-59.4, -56.6, 0, 3, 'a'], [-53.5, -52, 1, 2.5, 'w'], [-46, -44, 0, 2.6, 'a']], e: [[-58, -56, 0, 2.6, 'a']] }, 'cream', { gaps: { n: [], e: [], w: [[-60, -57.6]], s: [] } });
  wall('z', -66, -61.6, -52.4, 0, F - 0.35, [[-58, -56, 0, 2.6, 'd']], 'cream'); wall('z', -50, -61.6, -52.4, 0, F - 0.35, [[-58, -56, 0, 2.6, 'd']], 'cream'); R('x', -80, -76, -60, -57.6, 0, F, F, 'sand', { fort: 1 }); R('z', -80, -77.2, -57.6, -50.4, 0, F, 0, 'sand', { stairs: 1 });
  B(-80, -76, -62, -60, 0, F, 'sand'); crate(-74.4, -60.4); crate(-61.4, -60.6, 0, 1.3); crate(-55, -53.6, 0, 0.9); crate(-41.6, -60.4); crate(-60, -58, F); crate(-47, -55, F, 1.3);
  wall('x', 30, -80, -34, 0, 3.4, [[-73, -70, 0, 2.8, 'a'], [-60, -56, 0, 3, 'a'], [-46, -43, 0, 2.8, 'a']], 'rose', 0.6, { cap: 1 });
  house(-92, -28, -74, -62, 2 * F + 1, 'ochre', null, { back: 1 }); house(-92, -86, -62, 38, F, 'sand', null, { back: 1 });
  for (const [x, z] of [[-70, -57], [-58, -57], [-45, -57]]) lamp(x, 3, z, 'warm', { p: 34, hang: 1 });
  for (const [x, z] of [[-62, -44], [-54, -30], [-62, -22], [-54, -2], [-62, 8], [-54, 20], [-70, -10], [-46, -14], [-37.2, -20], [-37.2, 14], [-37.2, -40]]) lamp(x, 1.5, z, 'garden', { p: 9, post: 1 });
  for (const z of [-56, -40, -22, 0, 16, 32]) lamp(-85, 2 * F + 1.9, z, 'fire', { p: 24 });
}

// ---------------------------------------------------------------- around the stepwell
{
  // north walk to the haveli, lanes on both sides of it
  for (const [x, z] of [[-33, -33], [33, -33], [-33, 33], [33, 33]]) { tree(x, z); }
  for (const [x, z, way] of [[-14, -33.4, 0], [14, -33.4, 0], [-33.4, -16, 1], [-33.4, 16, 1], [33.4, -17, 1], [33.4, 13, 1], [-14, 32.6, 0], [14, 32.6, 0]]) way ? B(x - 0.5, x + 0.5, z - 1.6, z + 1.6, 0, 1.15, 'sand', { bench: 2 }) : B(x - 1.6, x + 1.6, z - 0.5, z + 0.5, 0, 1.15, 'sand', { bench: 2 });
  for (const [x, z, s] of [[-24, -34.6, 1.2], [25, -31.4, 1.1], [35.4, -8.6, 1.3], [-35.4, 6.2, 1.1], [35.2, 24, 1.2], [-31, 25, 1.1], [31.4, -25.4, 0.9]]) crate(x, z, 0, s);
  // gate houses: no free look from one end of the map to the other
  for (const c of [-1, 1]) { room(c > 0 ? 6 : -14, c > 0 ? 14 : -6, 36.6, 41, 0, F, { n: [[c * 10 - 1, c * 10 + 1, 0, 2.6, 'a']], s: [[c * 10 - 1, c * 10 + 1, 0, 2.6, 'a']], ...(c > 0 ? { w: [[37.8, 39.8, 1, 2.5, 'w']] } : { e: [[37.8, 39.8, 1, 2.5, 'w']] }) }, 'rose', { gaps: { n: [], s: [], [c > 0 ? 'e' : 'w']: [[37.6, 40]], [c > 0 ? 'w' : 'e']: [[37.6, 40]] } }); lamp(c * 10, 3, 38.8, 'warm', { p: 18, hang: 1 }); }
  B(-6, 6, 37.6, 40, F - 0.45, F, 'sand', { bridge: 1, arch: 1 }); rail(-6, 6, 37.6, 40, F, 0.95, { e: false, w: false }, 'sand', 0.3);
  R('x', 14, 21, 37.6, 40, 0, F, 0, 'step', { stairs: 1 }); R('x', -21, -14, 37.6, 40, 0, 0, F, 'step', { stairs: 1 });
  B(21, 30, 36.6, 38, 0, 1.2, 'sand', { bench: 2 }); B(-30, -21, 39.6, 41, 0, 1.2, 'sand', { bench: 2 });
  // lanes beside the haveli
  crate(-31, -45); crate(-32.2, -46, 0, 0.9); crate(-29, -62, 0, 1.3); crate(-34, -71); crate(31, -47, 0, 1.3); crate(34.6, -58); crate(29, -70); crate(30.2, -71, 0, 0.9); B(-34.6, -31.4, -54, -53, 0, 1.15, 'sand', { bench: 2 }); B(30, 33.4, -65.6, -64.6, 0, 1.15, 'sand', { bench: 2 }); tree(-32, -79); tree(32.4, -79); tree(-31.6, -66); tree(32, -53.4);
  house(-38, -36.6, -86, -62, F + 1, 'cream', null, { back: 1 }); house(-37.4, -36.8, -62, -52, 3.4, 'rose', null, { house: 0, cap: 1 }); house(-40, 40, -92, -86, 2 * F + 2, 'cream', null, { back: 1 }); house(36.6, 38, -86, -60, 2 * F, 'ochre', null, { back: 1 });
  for (const [x, z] of [[-30, -30], [30, -30], [-30, 30], [30, 30], [0, -32], [-31, -4], [31, 4], [-31, -56], [31, -56], [-33, -76], [31, -72]]) lamp(x, 3.4, z, 'bulb', { p: 18, post: 2 });
}

// ---------------------------------------------------------------- the plaza and the cistern under it
export const SKY = [[-15, -10.4, 50, 54.6], [10.4, 15, 50, 54.6], [-3, 3, 58, 64], [-15, -10.4, 67.4, 72], [10.4, 15, 67.4, 72]];
{
  const X = 24, a = 42.4, b = 80; B(-X, X, a, b, LOW - 0.8, LOW - 0.2, 'step', { floor: 1 }); POOLS.push({ x0: -X, x1: X, z0: a, z1: b, y: LOW - 0.02, c: 'dark' });
  wall('x', a - 0.3, -X - 0.6, X + 0.6, LOW - 0.2, -1, [[-2, 2, 0.2, 2.4, 'a']], 'sand', 0.6); wall('x', b + 0.3, -X - 0.6, X + 0.6, LOW - 0.2, -1, [], 'sand', 0.6);
  wall('z', -X - 0.3, a, b, LOW - 0.2, -1, [[55, 58.4, 0.2, 3.4, 'a']], 'sand', 0.6); wall('z', X + 0.3, a, b, LOW - 0.2, -1, [[64, 67.4, 0.2, 3.4, 'a']], 'sand', 0.6);
  for (let x = -18; x <= 18; x += 6) for (let z = 46; z <= 76; z += 6) if (!(x === 0 && (z === 58 || z === 64))) C(x, z, 0.46, LOW - 0.2, -1, 'sand', { col: 1, arc: 'xz' });
  B(-20.6, 20.6, 60.2, 61.8, LOW - 0.2, LOW + 0.12, 'marble', { walk: 1 }); B(-0.8, 0.8, 44, 78, LOW - 0.2, LOW + 0.1, 'marble', { walk: 1 }); B(-2.6, 2.6, 58.4, 63.6, LOW - 0.2, LOW + 0.55, 'marble', { plinth: 1 });
  crate(-20, 47, LOW - 0.2); crate(-21, 74, LOW - 0.2, 1.3); crate(21, 50, LOW - 0.2, 1.3); crate(9.4, 57.8, LOW - 0.2); crate(-9, 66.6, LOW - 0.2); crate(20.6, 77, LOW - 0.2); B(-14.6, -10.8, 60.4, 61.6, LOW, LOW + 1.1, 'sand', { bench: 2 }); B(10.8, 14.6, 60.4, 61.6, LOW, LOW + 1.1, 'sand', { bench: 2 });
  holes.push([-X - 0.6, X + 0.6, a - 0.6, b + 0.6]); slab(-X - 0.6, X + 0.6, a - 0.6, b + 0.6, -1, 0, SKY, 'pave', { edge: 'sand' });
  for (const [p, q, r, s] of SKY) rail(p - 0.35, q + 0.35, r - 0.35, s + 0.35, 0, 0.5, {}, 'sand', 0.35);
  // stairs down on both sides
  B(24.6, 28.8, 64, 67.4, LOW - 0.6, LOW, 'step', { floor: 1 }); R('z', 25.4, 28.8, 54.4, 64, LOW - 0.6, 0, LOW, 'step', { stairs: 1 }); B(28.8, 29.4, 54.4, 68, LOW, -0.6, 'sand'); B(24.6, 25.4, 54.4, 64, LOW, -0.6, 'sand'); B(24.6, 29.4, 67.4, 68, LOW, -0.6, 'sand'); B(24.6, 28.8, 64, 67.4, -1.4, -0.6, 'sand'); holes.push([25.4, 28.8, 54.4, 63]); rail(25, 29.2, 54.4, 63.4, 0, 0.95, { n: false }, 'sand', 0.4);
  B(-28.8, -24.6, 55, 58.4, LOW - 0.6, LOW, 'step', { floor: 1 }); R('z', -28.8, -25.4, 58.4, 68, LOW - 0.6, LOW, 0, 'step', { stairs: 1 }); B(-29.4, -28.8, 54.4, 68, LOW, -0.6, 'sand'); B(-25.4, -24.6, 58.4, 68, LOW, -0.6, 'sand'); B(-29.4, -24.6, 54.4, 55, LOW, -0.6, 'sand'); B(-28.8, -24.6, 55, 58.4, -1.4, -0.6, 'sand'); holes.push([-28.8, -25.4, 59.4, 68]); rail(-29.2, -25, 59, 68, 0, 0.95, { s: false }, 'sand', 0.4);
  // on top
  C(0, 48.4, 2.6, 0, 0.7, 'marble', { fountain: 1 }); POOLS.push({ x: 0, z: 48.4, r: 2.3, y: 0.62, c: 'teal' }); C(0, 48.4, 0.5, 0, 2, 'marble', { col: 1 });
  for (const [x, z, m] of [[-20, 49, 'blue'], [19.6, 73, 'rose'], [-19.6, 76, 'ochre'], [20.6, 47.4, 'cream']]) { B(x - 1.7, x + 1.7, z - 1.4, z + 1.4, 0, 2.9, m, { kiosk: 1 }); }
  for (const [x, z] of [[-7, 54.4], [7, 54.4], [-7, 68.6], [7, 68.6], [-20.4, 63], [20.4, 60]]) { B(x - 1.3, x + 1.3, z - 1.3, z + 1.3, 0, 0.6, 'sand', { planter: 2 }); tree(x, z, 0.6); }
  for (const [x, z, w, d] of [[0, 71, 3.4, 0.9], [-14, 62, 0.9, 3], [14, 62, 0.9, 3], [0, 54.4, 3, 0.9]]) B(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, 1.15, 'sand', { bench: 2 });
  crate(-10, 46.4); crate(12.4, 45.6, 0, 1.3); crate(-23, 57); crate(23, 66.4, 0, 1.2); crate(6, 77); crate(-9.4, 77.4, 0, 1.3); crate(-10.6, 76.6, 0, 0.9);
  B(-30, 30, 81.4, 86, 0, 0.9, 'sand', { plinth: 1 }); for (const x of [-24, -8, 8, 24]) R('z', x - 2, x + 2, 79.8, 81.4, 0, 0, 0.9, 'step', { stairs: 1 });
  for (let x = -28; x <= 28; x += 4) C(x, 82, 0.3, 0.9, 4.3, 'marble', { col: 1, arc: 'x' }); B(-30, 30, 81.4, 86, 4.3, 4.8, 'roof', { edge: 'sand', cornice: 1 }); house(-34, 40, 86, 94, 2 * F, 'blue', null, { back: 1 });
  R('x', 30, 37.4, 83, 85.4, 0, 4.8, 0, 'step', { stairs: 1 }); rail(-30, 30, 81.4, 86, 4.8, 0.95, { e: [[83, 85.4]], s: false }, 'sand', 0.3); crate(-12, 84.4, 4.8); crate(10, 83.4, 4.8, 1.3); crate(-20, 84.6, 0.9); crate(18, 84.4, 0.9, 1.2);
  for (const [x, z] of [[0, 49], [0, 55.4], [0, 67], [0, 73], [-9, 61], [9, 61], [-15, 61], [15, 61], [-21, 55], [21, 67], [-21, 67], [21, 55]]) lamp(x, -1.76, z, 'warm', { p: 26, hang: 1 }); // lanterns along the ways, a cold glow over the water between them
  for (const [x, z] of [[-8, 47.6], [8, 47.6], [-19, 47.6], [19, 47.6], [-8, 55], [8, 55], [-19, 56], [19, 66], [-8, 67], [8, 67], [-8, 76.6], [8, 76.6], [-19, 76.6], [19, 76.6]]) lamp(x, -3.3, z, 'pool', { p: 12 });
  for (const [x, z] of [[-26, 46], [26, 70], [-12, 72], [12, 50], [-24, 82.6], [-8, 82.6], [8, 82.6], [24, 82.6], [0, 44.4]]) lamp(x, 3.4, z, 'bulb', { p: 16, post: z < 80 ? 2 : 0 });
}

// ---------------------------------------------------------------- the dye yard: vats full of colour, cloth on lines
export const VATS = [];
{
  const C5 = ['indigo', 'saffron', 'rose', 'teal', 'indigo', 'rose', 'saffron', 'indigo', 'teal', 'saffron', 'indigo', 'rose', 'indigo', 'teal', 'rose', 'saffron', 'indigo', 'saffron', 'teal', 'indigo'];
  let i = 0; for (const x of [-76, -70.4, -64.8, -59.2, -53.6]) for (const z of [55, 61, 67, 73]) { const c = C5[i++]; VATS.push({ x, z, r: 1.62, c }); C(x, z, 2, 0, 0.45, 'clay', { vat: c }); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.39; C(x + Math.cos(a) * 1.8, z + Math.sin(a) * 1.8, 0.34, 0, 0.95, 'clay', { vatrim: 1, ghost: 1 }); } POOLS.push({ x, z, r: 1.62, y: 0.66, c }); }
  for (const v of VATS) { const t = 0.36, o = 1.98; for (const [a, b, c, d] of [[-o, o, -o, -o + t], [-o, o, o - t, o], [-o, -o + t, -o + t, o - t], [o - t, o, -o + t, o - t]]) B(v.x + a, v.x + b, v.z + c, v.z + d, 0, 0.95, 'clay', { ghostArt: 1 }); }
  for (const [z, list] of [[43.4, [[-78, -70, 'indigo'], [-67.6, -59.6, 'rose'], [-57, -49, 'saffron']]], [46.8, [[-74, -66, 'teal'], [-63.6, -55.6, 'indigo'], [-52.6, -44.6, 'rose']]], [50.2, [[-78, -70, 'saffron'], [-67.6, -59.6, 'teal'], [-57, -49, 'indigo']]], [78.6, [[-74, -66, 'rose'], [-60, -52, 'indigo']]]]) for (const [a, b, c] of list) { veil(a, z, b, z, 0.25, 2.75, c); C(a - 0.15, z, 0.09, 0, 3, 'wood', { post: 1 }); C(b + 0.15, z, 0.09, 0, 3, 'wood', { post: 1 }); }
  room(-49, -35, 54, 76, 0, F, { w: [[57, 59, 0, 2.6, 'a'], [63, 64.6, 1, 2.5, 'w'], [70, 72, 0, 2.6, 'a']], n: [[-43, -41, 0, 2.6, 'a']], s: [[-46, -44.4, 1, 2.5, 'w'], [-41, -39, 0, 2.6, 'a']], e: [[64, 66, 0, 2.6, 'a']] }, 'blue', { gaps: { n: [], e: [], w: [], s: [[-48.6, -46.2]] } }); R('z', -48.6, -46.2, 76, 83, 0, F, 0, 'step', { stairs: 1 });
  wall('x', 65, -48.6, -42.4, 0, F - 0.35, [[-47, -45, 0, 2.6, 'd']], 'cream'); C(-38.4, 58.4, 1.3, 0, 1.6, 'metal', { boiler: 1 }); C(-38.4, 71.6, 1.3, 0, 1.6, 'metal', { boiler: 1 }); crate(-46.8, 55.8); crate(-46.6, 74.2, 0, 1.3); crate(-42, 67.4, 0, 0.9); B(-44, -41, 60, 61.4, 0, 0.9, 'wood', { table: 1 });
  crate(-40, 60, F, 1.2); crate(-45, 68, F); B(-39.4, -37, 65, 69, F, F + 1.2, 'metal', { solar: 1 }); for (const [x0, x1, z, c] of [[-47, -41, 62, 'rose'], [-44, -38, 73, 'saffron']]) { VEILS.push({ x0, z0: z, x1, z1: z, y0: F + 0.3, y1: F + 2.5, c }); }
  crate(-82, 47, 0, 1.3); crate(-83, 48.2, 0, 0.9); crate(-81.6, 63.6); crate(-83.6, 79, 0, 1.3); crate(-51, 82, 0, 1.2); crate(-66, 83); crate(-36.4, 45.4, 0, 1.2); crate(-37, 81.4); pot(-80.2, 57); pot(-80.4, 58.2, 0, 0.36, 0.6); pot(-81, 70, 0, 0.55, 1.05); pot(-80, 71.2); pot(-50.6, 52.2); pot(-50.8, 79, 0, 0.55, 1.05); B(-72, -68.6, 81.6, 82.8, 0, 1.1, 'wood', { table: 1 }); tree(-60, 82.6); tree(-39.6, 47.4);
  house(-86, -84.6, 38, 86, 2 * F, 'rose', null, { back: 1 }); house(-86, -34, 86, 94, F + 1.4, 'cream', null, { back: 1 }); B(-34.6, -34, 41, 54, 0, 3.4, 'rose', { cap: 1 }); B(-34.6, -34, 76, 81, 0, 3.4, 'rose', { cap: 1 }); house(-92, -86, 38, 86, 2 * F + 1.6, 'ochre', null, { back: 1 });
  for (const [x, z] of [[-45, 59], [-40, 65], [-45, 71], [-39.4, 56.6]]) lamp(x, 3, z, 'warm', { p: 30, hang: 1 }); for (const [x, z] of [[-73, 52.6], [-62, 52.6], [-52, 52.6], [-79.6, 64], [-51, 64], [-62, 76.4], [-74, 76.4], [-44, 48]]) lamp(x, 3.2, z, 'bulb', { p: 15, post: 2 });
}

// ---------------------------------------------------------------- the roofs in the south east, with a cafe on top
{
  const U = 5.7; // one roof between the floors
  house(40, 52, 38, 50, F, 'blue', { e: [[42, 44.4]], s: [[44, 46.4]], n: [], w: [] }); house(56, 69, 38, 50, 2 * F, 'cream', { w: [[42, 44.4]], s: [[60, 62.4]], e: [[41, 43.4]], n: [] }); house(73, 84, 38, 50, F, 'rose', { w: [[41, 43.4]], s: [[76, 78.4]], n: [[80, 82.4]], e: [] });
  house(40, 52, 54, 66, U, 'ochre', { n: [[44, 46.4]], e: [[57, 59.4]], s: [[42, 44.4]], w: [] }); room(56, 69, 54, 68, 0, F, { n: [[61, 63, 0, 2.6, 'a']], w: [[60, 62, 0, 2.6, 'a']], e: [[56, 58, 0, 2.6, 'a'], [62.5, 64, 1, 2.5, 'w']], s: [[59, 61, 0, 2.6, 'a']] }, 'cream', { roof: false }); B(56, 69, 54, 68, F - 0.35, 2 * F, 'cream', { house: 1, up: 1 }); rail(56, 69, 54, 68, 2 * F, 0.95, { n: [[60, 62.4]], w: [[57, 59.4]], e: [[63, 65.4]], s: [] }, 'cream'); house(73, 84, 54, 66, 2 * F, 'blue', { n: [[76, 78.4]], w: [[63, 65.4]], s: [[78, 80.4]], e: [] });
  house(40, 52, 70, 82, F, 'cream', { n: [[42, 44.4]], e: [[74, 76.4]], s: [], w: [[78, 80.4]] }); house(56, 69, 72, 84, U, 'rose', { w: [[74, 76.4]], e: [[76, 78.4]], n: [], s: [] }); house(73, 84, 70, 82, F, 'ochre', { w: [[76, 78.4]], n: [[78, 80.4]], s: [[74, 76.4]], e: [] });
  // planks and stairs between them
  const P = (x0, x1, z0, z1, a, b, ax) => (a === b ? B(x0, x1, z0, z1, a - 0.3, a, 'wood', { plank: 1 }) : R(ax, x0, x1, z0, z1, Math.min(a, b) - 0.3, a, b, 'wood', { plank: 1, stairs: Math.abs(a - b) > 2.5 ? 1 : 0, thin: 1 }));
  R('x', 48.2, 56, 42, 44.4, F, F, 2 * F, 'wood', { stairs: 1, thin: 1 }); P(44, 46.4, 50, 54, F, U, 'z'); P(69, 76.8, 41, 43.4, 2 * F, F, 'x'); P(60, 62.4, 50, 54, 2 * F, 2 * F); P(76, 78.4, 46.6, 54, F, 2 * F, 'z'); P(52, 56, 57, 59.4, U, 2 * F, 'x'); P(69, 73, 63, 65.4, 2 * F, 2 * F); P(42, 44.4, 66, 70, U, F, 'z'); P(78, 80.4, 66, 73.8, 2 * F, F, 'z'); P(52, 56, 74, 76.4, F, U, 'x'); P(69, 73, 76, 78.4, U, F, 'x');
  R('x', 33, 40, 78, 80.4, 0, 0, F, 'step', { stairs: 1 }); R('z', 80, 82.4, 36, 38, 0, F, F, 'step'); B(80, 83.9, 34, 38, F - 0.4, F, 'wood', { plank: 1 }); R('z', 74, 76.4, 82, 85.8, 0, F, 1.7, 'step', { stairs: 1 }); B(74, 80, 84.6, 85.8, 0, 0.01, 'pave'); R('x', 76.4, 80, 83.2, 85.8, 0, 1.7, 0, 'step', { stairs: 1 }); R('x', 33, 40, 44, 46.4, 0, 0, F, 'step', { stairs: 1 }); B(39.6, 40.4, 44, 46.4, F - 0.3, F, 'step');
  // things on the roofs
  C(66.2, 41, 1.2, 2 * F, 2 * F + 2.2, 'metal', { tank: 1 }); C(43, 63.4, 1.1, U, U + 2, 'metal', { tank: 1 }); C(81.4, 63.4, 1.2, 2 * F, 2 * F + 2.2, 'metal', { tank: 1 }); C(43, 80, 1.1, F, F + 2, 'metal', { tank: 1 }); C(66.6, 81.6, 1.2, U, U + 2.1, 'metal', { tank: 1 });
  B(57.4, 60, 45.4, 48.6, 2 * F, 2 * F + 2.5, 'cream', { hut: 1 }); B(80, 83, 38.8, 41.6, F, F + 2.5, 'rose', { hut: 1 }); B(48.6, 51.4, 55, 57, U, U + 2.4, 'ochre', { hut: 1 }); B(74, 77, 55, 58, 2 * F, 2 * F + 2.5, 'blue', { hut: 1 }); B(48.8, 51.4, 78.6, 81.4, F, F + 2.5, 'cream', { hut: 1 }); B(57, 60, 80.4, 83.4, U, U + 2.4, 'rose', { hut: 1 });
  for (const [x, z, y] of [[43, 47, F], [49.6, 39.8, F], [64.4, 47, 2 * F], [76, 46.4, F], [45, 59, U], [82, 59, 2 * F], [46.4, 73.4, F], [62, 75.6, U], [81.6, 72, F], [76.4, 79.6, F]]) crate(x, z, y, 1.15);
  B(58, 63.4, 65.6, 66.8, 2 * F, 2 * F + 1.1, 'wood', { bar: 1 }); B(57, 57.6, 60.4, 67.4, 2 * F, 2 * F + 3, 'cream', { sign: 1 }); for (const [x, z] of [[62, 58], [66, 60.6], [61.4, 62], [66.4, 56.4]]) C(x, z, 0.5, 2 * F, 2 * F + 0.75, 'wood', { cafe: 1 }); B(66.6, 68.4, 66, 67.4, 2 * F, 2 * F + 1.2, 'metal', { solar: 1 });
  B(46, 48.6, 60, 61, U, U + 1.1, 'metal', { solar: 1 }); B(76, 80, 47.6, 48.8, F, F + 1.1, 'metal', { solar: 1 }); B(62.4, 65, 74, 75, U, U + 0.01, 'metal');
  // down in the lanes
  crate(54, 46); crate(54.6, 63, 0, 1.2); crate(71, 47.6, 0, 1.2); crate(70.6, 59); crate(47, 52); crate(63.6, 70.4, 0, 1.2); crate(79, 68.4); crate(58.6, 57); crate(66.4, 65.4, 0, 1.3); crate(54, 79.6); crate(71, 81); crate(48, 84, 0, 1.2); crate(36, 52, 0, 1.2); crate(36.6, 66); crate(37, 72, 0, 1.3); pot(54, 38.6); pot(71, 68, 0, 0.5, 1); tree(36, 60); tree(35.6, 41);
  veil(52, 48, 56, 48, 2.6, 5, 'rose'); veil(69, 56, 73, 56, 2.4, 5.4, 'saffron'); veil(47, 66, 47, 70, 2, 4.6, 'indigo');
  house(40, 92, 86, 94, 2 * F + 1, 'ochre', null, { back: 1 }); house(86, 92, 36, 86, 2 * F + 2, 'cream', null, { back: 1 }); B(84, 86, 38, 86, 0, F, 'cream', { cap: 1 });
  lamp(62.5, 3, 61, 'warm', { p: 26, hang: 1 }); for (const [x, z] of [[58, 60], [62.5, 57], [66, 63], [62, 66]]) lamp(x, 2 * F + 3, z, 'bulb', { p: 14, wire: 1 }); lamp(57.7, 2 * F + 2.2, 64, 'neon', { p: 40, sign: 1 });
  for (const [x, z] of [[54, 44], [54, 58], [54, 69], [71, 44], [71, 60], [71, 74], [46, 52], [63, 52], [78, 52], [46, 68], [63, 70], [78, 68], [36.4, 56], [36.4, 76]]) lamp(x, 3.2, z, 'bulb', { p: 13, wire: 1 }); for (const [x, z, y] of [[46, 44, F], [62, 43, 2 * F], [78, 44, F], [46, 60, U], [78, 60, 2 * F], [46, 76, F], [62, 78, U], [78, 76, F]]) lamp(x, y + 2.6, z, 'bulb', { p: 13, wire: 1 });
}

// ---------------------------------------------------------------- the ground itself and the end of the world
slab(-HALF, HALF, -HALF, HALF, -0.6, 0, holes, 'pave', { ground: 1 });
for (const [a, b, c, d] of [[-HALF - 2, -HALF, -HALF, HALF], [HALF, HALF + 2, -HALF, HALF], [-HALF, HALF, -HALF - 2, -HALF], [-HALF, HALF, HALF, HALF + 2]]) B(a, b, c, d, 0, 30, 'none', { ghostArt: 1, end: 1 });
B(-88, -86.05, -62, 38, 2 * F, 30, 'none', { ghostArt: 1, end: 1 }); B(-HALF, HALF, 86.02, HALF, 4, 30, 'none', { ghostArt: 1, end: 1 }); B(-HALF, HALF, -HALF, -86.02, 4, 30, 'none', { ghostArt: 1, end: 1 }); // nobody gets behind the last walls

// Seven places to fight in. A round of two teams happens in one of them: middle, size and the two ends [x, z, y, spread in x, spread in z].
export const PLACES = [
  { k: 'well', name: 'The stepwell', x: 0, z: 0, r: 47, a: [0, -42.6, 0, 2, 3], b: [0, 43.6, 0, 6, 1] },
  { k: 'haveli', name: 'The haveli', x: 0, z: -60, r: 42, a: [-31.4, -58, 0, 1.2, 2.6], b: [32.4, -59, 0, 1.4, 4] },
  { k: 'bazaar', name: 'The bazaar', x: 61, z: -14, r: 49, a: [60, -57.4, 0, 2.2, 1], b: [63.4, 28.6, 0, 1.6, 2.4] },
  { k: 'garden', name: 'The garden', x: -60, z: -12, r: 50, a: [-58, -57, 0, 5.4, 2], b: [-58, 33.6, 0, 9, 1.4] },
  { k: 'dye', name: 'The dye yard', x: -60, z: 62, r: 37, a: [-81.4, 52, 0, 1.2, 2.6], b: [-39.4, 80, 0, 1.6, 2.6] },
  { k: 'plaza', name: 'The cistern', x: 0, z: 62, r: 40, a: [-31.6, 50, 0, 1.2, 4], b: [32, 74, 0, 1.2, 3] },
  { k: 'roofs', name: 'The rooftops', x: 62, z: 60, r: 38, a: [36.6, 56, 0, 1.2, 2.6], b: [54, 84, 0, 1.4, 1.2] },
];
// Where people start when everybody is alone.
export const STARTS = [[0, -42], [-32, -60], [32, -60], [0, -77], [60, -54], [67, 4], [77.5, -6.6], [60, 28], [42, 28], [41, 4.4], [-58, -57], [-71.6, -26], [-43.6, -26], [-58, 26], [-73.6, 4], [-82, -20, 7.6], [-80, 46], [-56, 80], [-38, 50], [-30, 48], [30, 74], [0, 76], [36, 56], [71, 62], [54, 72], [54, 84], [-31, 0], [31, 8], [0, 34], [-20, 63, -5.4], [20, 55, -5.4], [2.4, -30, -5.2]];
