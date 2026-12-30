// Act Natural: how people and things move, where a thing fits, how the lot is dressed for a round and what the gun hits. The one file for the server and the phones.
import { S, POOLS, SPOTS, HALF, tile } from './map.js';
import { KINDS, BY, TINTS } from './props.js';
export { KINDS, BY, TINTS };

export const WIDE = 0.36, TALL = 1.78, LOW = 1.12, STEP = 0.46, JUMP = 8.1;
export const HIDER = 5.7, SEEKER = 6.9; // metres a second. The crew is faster, but has to look everywhere
const UP = 23, DOWN = 27, CELL = 4, PAD = 4, N = Math.ceil((HALF * 2 + PAD * 2) / CELL), at = (v) => Math.floor((v + HALF + PAD) / CELL), key = (x, z) => at(x) * N + at(z);
export function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const bend = (a) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a <= -Math.PI ? a + Math.PI * 2 : a; };

// ---------------------------------------------------------------- the world: walls and floors for everybody, things only for this round
export const topAt = (s, x, z) => { if (s.k !== 'r') return s.y1; const q = s.ax === 'x' ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0); return s.ya + (s.yb - s.ya) * clamp(q, 0, 1); };
export const lowAt = (s, x, z) => (s.thin ? topAt(s, x, z) - 0.3 : s.y0);
const spread = (s, fn) => { for (let x = Math.max(0, at(s.x0 - 1)); x <= Math.min(N - 1, at(s.x1 + 1)); x++) for (let z = Math.max(0, at(s.z0 - 1)); z <= Math.min(N - 1, at(s.z1 + 1)); z++) fn(x * N + z); };
const GRID = Array.from({ length: N * N }, () => []), NONE = []; S.forEach((s) => { s.n = 0; if (!s.ghost) spread(s, (k) => GRID[k].push(s)); });
// How far a point is from a solid, seen from above: negative inside, with the way out.
export function gap(s, x, z) {
  if (s.k === 'c') { const dx = x - s.x, dz = z - s.z, l = Math.hypot(dx, dz) || 1e-6; return [l - s.r, dx / l, dz / l]; }
  let px = x, pz = z, c = 1, n = 0;
  if (s.a) { c = Math.cos(s.a); n = Math.sin(s.a); const dx = x - s.x, dz = z - s.z; px = s.x + dx * c - dz * n; pz = s.z + dx * n + dz * c; }
  const ax = s.lx0 ?? s.x0, bx = s.lx1 ?? s.x1, az = s.lz0 ?? s.z0, bz = s.lz1 ?? s.z1, ox = Math.max(ax - px, px - bx), oz = Math.max(az - pz, pz - bz); let nx, nz, l;
  if (ox <= 0 && oz <= 0) { l = Math.max(ox, oz); if (ox > oz) { nx = px - ax < bx - px ? -1 : 1; nz = 0; } else { nx = 0; nz = pz - az < bz - pz ? -1 : 1; } }
  else { const ex = px < ax ? px - ax : px > bx ? px - bx : 0, ez = pz < az ? pz - az : pz > bz ? pz - bz : 0; l = Math.hypot(ex, ez); nx = ex / l; nz = ez / l; }
  return s.a ? [l, nx * c + nz * n, -nx * n + nz * c] : [l, nx, nz];
}
let mark = 0;
export class World {
  constructor() { this.own = new Map(); this.both = []; this.soft = new Map(); }
  // Things of this round. Only solid ones are in the way; small ones and pictures on a wall can just be shot.
  put(t) { if (t.solid) spread(t, (k) => { const l = this.own.get(k); l ? l.push(t) : this.own.set(k, [t]); this.both[k] = null; }); else spread(t, (k) => { const l = this.soft.get(k); l ? l.push(t) : this.soft.set(k, [t]); }); t.n = 0; t.in = 1; return t; }
  drop(t) { if (!t?.in) return; const m = t.solid ? this.own : this.soft; spread(t, (k) => { const l = m.get(k), i = l ? l.indexOf(t) : -1; if (i >= 0) l.splice(i, 1); if (t.solid) this.both[k] = null; }); t.in = 0; }
  clear() { this.own.clear(); this.soft.clear(); this.both = []; }
  cell(k) { const o = this.own.get(k); if (!o || !o.length) return GRID[k] || NONE; return (this.both[k] ||= GRID[k].concat(o)); }
  near(x, z) { return this.cell(key(x, z)); }
  // Every solid within r of a point, and every thing, small ones too.
  round(x, z, r, fn, soft = false) { const tag = ++mark; for (let i = Math.max(0, at(x - r)); i <= Math.min(N - 1, at(x + r)); i++) for (let j = Math.max(0, at(z - r)); j <= Math.min(N - 1, at(z + r)); j++) { const k = i * N + j; for (const s of this.cell(k)) if (s.n !== tag) { s.n = tag; fn(s); } if (soft) for (const s of this.soft.get(k) || NONE) if (s.n !== tag) { s.n = tag; fn(s); } } }
  // The highest floor under a point, not higher than y + up.
  floor(x, y, z, up = 0.1, r = 0.02, skip = null) { let best = -1e9, s0 = null; for (const s of this.near(x, z)) { if (s === skip || s.y0 > y + up) continue; const t = topAt(s, x, z); if (t <= y + up && t > best && gap(s, x, z)[0] <= r) { best = t; s0 = s; } } return s0 && { y: best, s: s0 }; }
  // Is there room for somebody to stand?
  fits(x, y, z, r = WIDE - 0.04, tall = TALL, skip = null) { for (const s of this.near(x, z)) { if (s === skip || lowAt(s, x, z) >= y + tall || s.y1 <= y + 0.02) continue; const g = gap(s, x, z); if (g[0] < r && (s.k === 'r' ? topAt(s, x - g[1] * Math.max(0, g[0]), z - g[2] * Math.max(0, g[0])) > y + STEP : true)) return false; } return true; }
  head(b) { for (const s of this.near(b.x, b.z)) { const low = lowAt(s, b.x, b.z); if (low > b.y + 0.9 && low < b.y + b.h && gap(s, b.x, b.z)[0] < 0.22) return false; } return true; }
  // A straight line: how far until something solid. eyes: glass, bars and railings do not count. skip: this one does not count. bare: no things at all.
  ray(ox, oy, oz, dx, dy, dz, max, { eyes = false, skip = null, bare = false } = {}) {
    let best = max, hit = null, nx = 0, ny = 0, nz = 0, cx = at(ox), cz = at(oz); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, qx = Math.abs(CELL / (dx || 1e-9)), qz = Math.abs(CELL / (dz || 1e-9));
    let tx = ((dx > 0 ? cx + 1 : cx) * CELL - HALF - PAD - ox) / (dx || 1e-9), tz = ((dz > 0 ? cz + 1 : cz) * CELL - HALF - PAD - oz) / (dz || 1e-9), t = 0; const tag = ++mark;
    const test = (s) => {
      if (s.n === tag) return; s.n = tag; if ((eyes && s.clear) || s === skip) return; let lo = 0, hi = best, ax = 0, ay = 0, az = 0;
      const cut = (d, o, a, b, x, y, z) => { if (Math.abs(d) < 1e-9) { if (o < a || o > b) hi = -1; return; } let u = (a - o) / d, v = (b - o) / d, m = -1; if (u > v) { [u, v] = [v, u]; m = 1; } if (u > lo) { lo = u; ax = x * m; ay = y * m; az = z * m; } if (v < hi) hi = v; };
      if (s.k === 'c') { const ex = ox - s.x, ez = oz - s.z, a = dx * dx + dz * dz, b = ex * dx + ez * dz, c = ex * ex + ez * ez - s.r * s.r, q = b * b - a * c; if (a < 1e-9 ? c > 0 : q < 0) return; if (a >= 1e-9) { const w = Math.sqrt(q), u = (-b - w) / a, v = (-b + w) / a; if (u > lo) { lo = u; ax = (ex + dx * u) / s.r; az = (ez + dz * u) / s.r; } if (v < hi) hi = v; } cut(dy, oy, s.y0, s.y1, 0, 1, 0); }
      else if (s.a) { const c = Math.cos(s.a), n = Math.sin(s.a), ex = ox - s.x, ez = oz - s.z, px = ex * c - ez * n, pz = ex * n + ez * c, vx = dx * c - dz * n, vz = dx * n + dz * c; cut(vx, px, s.lx0 - s.x, s.lx1 - s.x, 1, 0, 0); cut(vz, pz, s.lz0 - s.z, s.lz1 - s.z, 0, 0, 1); cut(dy, oy, s.y0, s.y1, 0, 1, 0); const kx = ax * c + az * n; az = -ax * n + az * c; ax = kx; }
      else { cut(dx, ox, s.x0, s.x1, 1, 0, 0); if (hi < lo) return; cut(dz, oz, s.z0, s.z1, 0, 0, 1); if (hi < lo) return; if (s.k !== 'r') cut(dy, oy, s.y0, s.y1, 0, 1, 0); else { // below the slope: y - top(x) <= 0
        const m = s.ax === 'x' ? (s.yb - s.ya) / (s.x1 - s.x0) : (s.yb - s.ya) / (s.z1 - s.z0), f = oy - s.ya - m * (s.ax === 'x' ? ox - s.x0 : oz - s.z0), v = dy - m * (s.ax === 'x' ? dx : dz), l = Math.hypot(1, m), half = (a, b, k) => { if (Math.abs(b) < 1e-9) { if (a > 0) hi = -1; return; } const u = -a / b; if (b < 0) { if (u > lo) { lo = u; ay = k / l; ax = s.ax === 'x' ? (-m * k) / l : 0; az = s.ax === 'x' ? 0 : (-m * k) / l; } } else if (u < hi) hi = u; };
        half(f, v, 1); if (s.thin) half(-f - 0.3, -v, -1); else cut(dy, oy, s.y0, s.y1, 0, 1, 0); } }
      if (lo <= hi && lo < best && (lo > 0 || hi > 0)) { best = lo; hit = s; nx = ax; ny = ay; nz = az; }
    };
    for (let i = 0; i < 130 && t < best; i++) { if (cx < 0 || cz < 0 || cx >= N || cz >= N) break; for (const s of bare ? GRID[cx * N + cz] : this.cell(cx * N + cz)) test(s); if (tx < tz) { t = tx; tx += qx; cx += sx; } else { t = tz; tz += qz; cz += sz; } }
    return hit && { t: best, s: hit, n: [nx, ny, nz] };
  }
  open(a, b, o) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz); return l < 0.05 || !this.ray(a[0], a[1], a[2], dx / l, dy / l, dz / l, l - 0.02, o); }
  // How much of a thing (or of a person: { x, y, z, w, h }) somebody sees from a point: 0 to 1.
  sees(e, t, skip = null) { const h = t.h, w = (t.w || 0.6) * 0.42, dx = t.x - e[0], dz = t.z - e[2], l = Math.hypot(dx, dz) || 1, px = -dz / l, pz = dx / l, o = { eyes: true, skip: skip || t }; let n = 0; for (const [s, u] of [[0, 0.88], [0, 0.45], [-1, 0.66], [1, 0.66]]) if (this.open(e, [t.x + px * w * s, t.y + h * u, t.z + pz * w * s], o)) n += 0.25; return n; }
}
export function wet(x, y, z) { for (const p of POOLS) if (y < p.y - 0.05 && y > p.y - 1.2 && (p.r ? Math.hypot(x - p.x, z - p.z) < p.r : x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1)) return p; return null; }

// ---------------------------------------------------------------- things
// A thing as the world knows it. kind and tint are numbers. Its foot is at y, its front looks along a.
export function thing(kind, tint, x, y, z, a = 0, id = 0) {
  const K = KINDS[kind], t = { id, kind, tint, x, y, z, a, y0: y, y1: y + K.h, h: K.h, w: K.w, d: K.d, thing: 1, n: 0, in: 0, solid: !K.wall && (K.h >= 0.4 || Math.max(K.w, K.d) >= 0.5) };
  if (K.round) return Object.assign(t, { k: 'c', r: K.r, x0: x - K.r, x1: x + K.r, z0: z - K.r, z1: z + K.r });
  const c = Math.abs(Math.cos(a)), n = Math.abs(Math.sin(a)), hx = (c * K.w + n * K.d) / 2, hz = (n * K.w + c * K.d) / 2; return Object.assign(t, { k: 'b', lx0: x - K.w / 2, lx1: x + K.w / 2, lz0: z - K.d / 2, lz1: z + K.d / 2, x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz });
}
// How big somebody is while they walk around as this. Big things are slower, but bring more points.
const size = (K) => Math.max(K.h, K.w, K.d);
export const shape = (kind) => { const K = KINDS[kind]; return { r: clamp(Math.min(K.w, K.d) / 2, 0.13, 0.42), h: clamp(K.h, 0.2, 2.24) }; };
export const pace = (kind) => clamp(5.75 - 0.62 * size(KINDS[kind]), 4.3, 5.3);
export const worth = (kind) => { const s = size(KINDS[kind]); return s < 0.5 ? 0.6 : s < 0.9 ? 0.85 : s < 1.4 ? 1 : s < 1.9 ? 1.3 : 1.6; };

// ---------------------------------------------------------------- the dressing: which thing stands where in this round
// Every place for a thing, those on top of other things too. One byte for each: 0 nothing, otherwise 1 + 8 x which kind + which colour.
export const SLOTS = []; for (const s of SPOTS) { const base = SLOTS.length; SLOTS.push({ ...s, i: base }); for (const [k, side, front, turn = 0, p = 0.7] of s.on || []) SLOTS.push({ i: SLOTS.length, kinds: k.split(' '), side, front, a: turn, p, base, of: s.of }); }
for (const s of SLOTS) s.kin = s.kinds.map((k) => BY[k].i);
const noise = (i, k) => { let h = Math.imul(i * 31 + k * 7 + 5, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Where the thing of a slot stands exactly. Nobody puts things down perfectly straight.
export function stand(slot, kind, tint, under) {
  const K = KINDS[kind], i = slot.i, j = (slot.j ?? 0.035) * (noise(i, 1) * 2 - 1), s = slot.y > 0 ? 0.01 : 0.025, a = bend((under ? under.a : 0) + slot.a + j), q = (k) => (noise(i, k) * 2 - 1) * s; if (!under) return thing(kind, tint, slot.x + (K.wall ? 0 : q(2)), slot.y, slot.z + (K.wall ? 0 : q(3)), K.wall ? slot.a : a, i + 1);
  const c = Math.cos(under.a), n = Math.sin(under.a), u = slot.side * (under.w / 2 - 0.05) * 0.9, f = slot.front * (under.d / 2 - 0.05) * 0.9; return thing(kind, tint, under.x + u * c + f * n, under.y + under.h, under.z - u * n + f * c, a, i + 1);
}
export const tints = (slot, kind) => { const all = KINDS[kind].tints; if (!slot.t) return all.map((_, i) => i); const l = slot.t.split(' ').map((t) => all.indexOf(t)).filter((i) => i >= 0); return l.length ? l : all.map((_, i) => i); };
export const code = (slot, kind, tint) => 1 + 8 * slot.kin.indexOf(kind) + tint;
// All things of a round, from the bytes. The place of a thing in the list is its slot; empty ones are null.
export function dressed(bytes) { const l = Array(SLOTS.length).fill(null); SLOTS.forEach((s, i) => { const c = bytes[i]; if (!c) return; const kind = s.kin[(c - 1) >> 3], tint = (c - 1) & 7; if (kind == null) return; const under = s.base == null ? null : l[s.base]; if (s.base != null && !under) return; l[i] = stand(s, kind, tint, under); }); return l; }

// ---------------------------------------------------------------- does it fit?
// How deep the outline of a thing sits in a solid, and the shortest way out: [depth, x, z].
const axes = (s) => { const c = Math.cos(s.a || 0), n = Math.sin(s.a || 0), x0 = s.lx0 ?? s.x0, x1 = s.lx1 ?? s.x1, z0 = s.lz0 ?? s.z0, z1 = s.lz1 ?? s.z1, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ox = s.a ? s.x : cx, oz = s.a ? s.z : cz; return { x: ox + (cx - ox) * c + (cz - oz) * n, z: oz - (cx - ox) * n + (cz - oz) * c, u: [c, -n], v: [n, c], hu: (x1 - x0) / 2, hv: (z1 - z0) / 2 }; };
export function deep(t, s) {
  if (t.k === 'c' && s.k === 'c') { const dx = t.x - s.x, dz = t.z - s.z, l = Math.hypot(dx, dz) || 1e-6; return [t.r + s.r - l, dx / l, dz / l]; }
  if (t.k === 'c') { const [g, x, z] = gap(s, t.x, t.z); return [t.r - g, x, z]; }
  if (s.k === 'c') { const [g, x, z] = gap(t, s.x, s.z); return [s.r - g, -x, -z]; }
  const A = axes(t), O = axes(s), dx = A.x - O.x, dz = A.z - O.z; let best = 1e9, bx = 0, bz = 0; for (const [x, z] of [A.u, A.v, O.u, O.v]) { const d = dx * x + dz * z, r = A.hu * Math.abs(A.u[0] * x + A.u[1] * z) + A.hv * Math.abs(A.v[0] * x + A.v[1] * z) + O.hu * Math.abs(O.u[0] * x + O.u[1] * z) + O.hv * Math.abs(O.v[0] * x + O.v[1] * z), q = r - Math.abs(d); if (q <= 0) return [q, 0, 0]; if (q < best) { best = q; bx = d < 0 ? -x : x; bz = d < 0 ? -z : z; } }
  return [best, bx, bz];
}
// Is a solid in the way of a thing that stands at this height?
const blocks = (s, t, slack) => { if (s === t || s.y1 <= t.y0 + 0.05 || s.y0 >= t.y1 - 0.03) return false; if (s.k !== 'r') return true; const [g, nx, nz] = gap(s, t.x, t.z), e = Math.max(0, g), x = t.x - nx * e, z = t.z - nz * e, top = topAt(s, x, z); return top > t.y0 + 0.12 + slack && (!s.thin || top - 0.3 < t.y1); };
// Small things are not in the way of people, but two things in one place could not be told apart by a shot: one of them stands beside the other. How far they stand in each other, a little is fine.
const mixed = (s, t, some) => { if (s === t || s.id === t.id || KINDS[s.kind].wall || s.y1 <= t.y0 + 0.04 || s.y0 >= t.y1 - 0.04) return null; const q = deep(t, s); q[0] -= some * Math.min(s.w, s.d, t.w, t.d); if (!q[1] && !q[2]) { q[1] = Math.sin(t.a); q[2] = Math.cos(t.a); } return q; };
export function stuck(w, t, skip = null, slack = 0) { let most = 0, by = null; w.round(t.x, t.z, Math.hypot(t.w, t.d) / 2 + 0.1, (s) => { if (s === skip) return; const small = s.thing && !s.solid; if (!small && !blocks(s, t, slack)) return; const q = small ? mixed(s, t, 0.5) : deep(t, s), v = q && (small ? (q[0] > 0 ? 1 : 0) : q[0]); if (v > most) { most = v; by = s; } }, true); return [most, by]; }
// Somebody stops as a thing: it lines up with walls and with things beside it and is moved out of what it stands in. Returns where it stands, or null when there is no room.
export function settle(w, kind, tint, x, y, z, a, id = 0, skip = null) {
  const K = KINDS[kind]; if (K.wall) return hang(w, kind, tint, x, y, z, a, id);
  const f = w.floor(x, y, z, 0.3, 0.02, skip); if (!f || y - f.y > 0.5) return null; y = f.s.k === 'r' ? f.y : f.y; let best = 0.16, to = a; // line up with what is around, up to nine degrees
  if (!K.round) w.round(x, z, 1.9, (s) => { if (s === skip || s.k === 'c' || s.y1 < y + 0.2 || s.y0 > y + 1.2 || s.base) return; const g = gap(s, x, z)[0]; if (g > (s.thing ? 1.6 : 1.1)) return; const d = bend((a - (s.a || 0)) * 4) / 4; if (Math.abs(d) < best) { best = Math.abs(d); to = a - d; } });
  let t = thing(kind, tint, x, y, z, bend(to), id); for (let k = 0; k < 10; k++) { let q = [0.004, 0, 0]; w.round(t.x, t.z, Math.hypot(K.w, K.d) / 2 + 0.1, (s) => { if (s === skip) return; const small = s.thing && !s.solid; if (!small && !blocks(s, t, 0.1)) return; const p = small ? mixed(s, t, 0.3) : deep(t, s); if (p && p[0] > q[0]) q = p; }, true); if (q[0] <= 0.004) break; t = thing(kind, tint, t.x + q[1] * (q[0] + 0.004), y, t.z + q[2] * (q[0] + 0.004), t.a, id); }
  if (stuck(w, t, skip, 0.1)[0] > 0.06 || Math.hypot(t.x - x, t.z - z) > 0.95) return null; const g = w.floor(t.x, y, t.z, 0.2, 0.02, skip); if (!g || Math.abs(g.y - y) > 0.25) return null; if (!w.open([x, y + Math.min(0.5, K.h), z], [t.x, y + Math.min(0.5, K.h), t.z], { skip, bare: true })) return null; return g.y === y ? t : thing(kind, tint, t.x, g.y, t.z, t.a, id);
}
// A picture, a clock, a poster: they hang on the next wall. high: the middle of it above the floor.
export function hang(w, kind, tint, x, y, z, a, id = 0, high = 1.6) {
  const K = KINDS[kind], Y = y + high; let best = null; for (let i = 0; i < 16; i++) { const q = (i / 16) * Math.PI * 2, h = w.ray(x, Y, z, Math.sin(q), 0, Math.cos(q), 1.5, { bare: true }); if (h && Math.abs(h.n[1]) < 0.1 && !h.s.clear && h.s.k === 'b' && !h.s.art && h.s.y1 > Y + K.h / 2 && h.s.y0 < Y - K.h / 2 && (!best || h.t < best.t)) best = { ...h, q }; }
  if (!best) return null; const [nx, , nz] = best.n, px = x + Math.sin(best.q) * best.t, pz = z + Math.cos(best.q) * best.t; for (const s of [-1, 1]) { const ox = px + nx * 0.3 - nz * s * K.w * 0.48, oz = pz + nz * 0.3 + nx * s * K.w * 0.48, h = w.ray(ox, Y, oz, -nx, 0, -nz, 0.6, { bare: true }); if (!h || Math.abs(h.t - 0.3) > 0.04) return null; }
  const t = thing(kind, tint, px + nx * (K.d / 2 + 0.005), Y - K.h / 2, pz + nz * (K.d / 2 + 0.005), Math.atan2(nx, nz), id); let free = true; w.round(t.x, t.z, 1.2, (s) => { if (s.thing && KINDS[s.kind].wall && Math.hypot(s.x - t.x, s.z - t.z) < (s.w + t.w) / 2 && Math.abs(s.y + s.h / 2 - Y) < (s.h + t.h) / 2) free = false; }, true); return free ? t : null;
}

// ---------------------------------------------------------------- one small step in time
// go = { x, z, jump, duck }: the way somebody wants to go, at most 1 long. b.sp: metres a second, b.r and b.h: how wide and how high they are, b.hands: they can pull themselves up. Returns what just happened: jump, land, climb or nothing.
export const body = (x, y, z) => ({ x, y, z, vx: 0, vy: 0, vz: 0, on: 1, air: 0, hop: 0, low: 0, up: 0, ut: 0, tight: 0, push: 0, sp: HIDER, r: WIDE, h: TALL, hands: 1 });
export const tall = (b) => (b.hands ? b.h - b.low * (b.h - LOW) : b.h);
export const eye = (b) => b.y + tall(b) - 0.16;
export function step(b, go, dt, w, skip = null) {
  if (dt > 0.012 && Math.hypot(b.vx, b.vz) * dt > 0.3) { const a = step(b, go, dt / 2, w, skip), c = step(b, { ...go, jump: false }, dt / 2, w, skip); return a || c; } // very fast: two short steps, so that nobody gets past a thin wall
  let what = ''; const l = Math.hypot(go.x, go.z), k = l > 1 ? 1 / l : 1, was = b.y, ox = b.x, oz = b.z, ground = !!b.on, h = tall(b), R = b.r; b.push = Math.max(0, b.push - dt);
  if (b.up) { b.vx = b.vz = 0; b.vy = 6.4; if (b.y >= b.up - 0.02) { b.y = b.up + 0.02; b.vy = 1.2; b.vx = b.ux * 4.2; b.vz = b.uz * 4.2; b.up = 0; b.air = 0; } else if ((b.ut -= dt) < 0) b.up = 0; } // climbing a ledge
  else {
    const v = b.sp * (go.duck && ground && b.hands ? 0.5 : 1) * (ground && wet(b.x, b.y, b.z) ? 0.84 : 1), ex = go.x * k * v - b.vx, ez = go.z * k * v - b.vz, e = Math.hypot(ex, ez), hold = b.push > 0 ? 6 : ground ? (l > 0.05 ? 52 : 60) : 17, m = Math.min(1, (hold * dt) / (e || 1)); if (ground || (b.push <= 0 && l > 0.05)) { b.vx += ex * m; b.vz += ez * m; }
    b.hop = go.jump ? 0.13 : Math.max(0, b.hop - dt); b.air = ground ? 0 : b.air + dt; if (b.hop && b.air < 0.1) { b.vy = JUMP; b.on = 0; b.air = 1; b.hop = 0; what = 'jump'; }
    b.vy = Math.max(-34, b.vy - (b.vy > 0 ? UP : DOWN) * dt);
  }
  if (b.tight > 0) b.tight -= dt; if (b.hands) b.low = clamp(b.low + (go.duck || b.tight > 0 || (b.low > 0 && !w.head(b)) ? dt : -dt) * 8, 0, 1);
  b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; const jumped = !b.on && ground; b.on = 0;
  let high = -1e9, wall = null, tight = false, block = false; const reach = ground && !jumped ? STEP : 0.14, L = w.near(b.x, b.z);
  for (const s of L) {
    if (s === skip || b.y > s.y1 + 0.6 || b.y + h < s.y0) continue; const [far, nx, nz] = gap(s, b.x, b.z); if (far >= R) continue;
    const e = Math.max(0, far), top = s.k === 'r' ? topAt(s, b.x - nx * e, b.z - nz * e) : s.y1, bottom = s.thin ? top - 0.3 : s.y0, old = s.k === 'r' ? Math.min(top, topAt(s, ox, oz)) : top; // old: how high a slope was where somebody comes from
    if (b.vy * dt <= Math.max(0, top - old) + 0.001 && far < R * 0.39 && was >= old - reach - 0.02) { if (top > high && (b.y <= top + 0.001 || (ground && !jumped && b.y - top < 0.42))) high = top; continue; }
    if (b.y >= top - 0.03 || b.y + h <= bottom + 0.02) continue;
    if (b.vy > 0 && was + h <= bottom + 0.14 && far < 0.22) { b.y = bottom - h; b.vy = 0; if (!(b.tight > 0)) b.up = 0; continue; }
    if (s.thin && far <= 0 && was < bottom) { // the head meets a flight of stairs from below: back to where it is higher
      if (b.vy > 0) { b.vy = 0; b.up = 0; b.y = Math.max(was, Math.min(b.y, bottom - h)); } if (b.y + h <= bottom + 0.02) continue;
      const m = (s.yb - s.ya) / (s.ax === 'x' ? s.x1 - s.x0 : s.z1 - s.z0), d = clamp((b.y + h - bottom) / m, -0.6, 0.6); tight = true; if (s.ax === 'x') { b.x += d; if (b.vx * d < 0) b.vx = 0; } else { b.z += d; if (b.vz * d < 0) b.vz = 0; } continue;
    }
    if (top <= was + reach && far > 0.1) continue; // a small step, soon under the feet
    if (far < -0.1 && !s.thing && (was + h <= bottom + 0.08 || gap(s, ox, oz)[0] > 0)) { block = true; continue; } // the floor rises and the ceiling does not: no way on
    const p = R - far; b.x += nx * p; b.z += nz * p; const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= v * nx; b.vz -= v * nz; }
    if (!wall || top < wall[0]) wall = [top, nx, nz, s];
  }
  if (high > -1e8 && b.y <= high + 0.42) { b.y = high; if (!ground && b.vy < -5.5) what = what || 'land'; b.vy = 0; b.on = 1; b.air = 0; b.up = 0; }
  if (block) { b.x = ox; b.z = oz; b.vx = b.vz = 0; if (ground && !jumped) { b.y = was; b.vy = 0; b.on = 1; b.air = 0; return what; } }
  else if (wall || tight) for (const s of w.near(b.x, b.z)) { // pushed out of one thing into another: back to where there was room
    if (s === skip || s.y1 <= b.y + STEP || gap(s, b.x, b.z)[0] >= R * 0.55) continue; const top = s.k === 'r' ? topAt(s, b.x, b.z) : s.y1; if (top <= b.y + STEP + 0.02 || (s.thin ? top - 0.3 : s.y0) >= b.y + h - 0.05) continue; if (s.thing && gap(s, ox, oz)[0] < R * 0.55) continue; // something was put down right here: out of it, whatever the way
    b.x = ox; b.z = oz; b.vx = b.vz = 0; break;
  }
  // Pull up onto a ledge: in the air, towards a wall whose top is not too high.
  if (wall && b.hands && !b.on && !b.up && l > 0.3 && b.vy < 5.2) { const [t, nx, nz] = wall, rise = t - b.y, into = -(go.x * nx + go.z * nz) / l; if (into > 0.55 && rise > 0.2 && rise < 1.72 && w.fits(b.x - nx * 0.62, t + 0.03, b.z - nz * 0.62, 0.2, 1.2) && w.fits(b.x, b.y + 0.5, b.z, 0.2, rise + 0.7)) { b.up = t; b.ux = -nx; b.uz = -nz; b.ut = 0.6; what = 'climb'; if (!w.fits(b.x - nx * 0.62, t + 0.03, b.z - nz * 0.62, 0.2)) b.tight = 0.45; } }
  return what;
}
export const way = (yaw, pitch) => { const c = Math.cos(pitch); return [Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c]; };

// ---------------------------------------------------------------- the gun of the crew. It fires air: whatever is hit flies away
export const SHOTS = 6, BACK = 4, REACH = 20, REST = 0.7, BLAST = 2.2; // shots in the drum, seconds until one comes back, how far it carries, seconds between two shots, how close to a hit somebody hidden flinches
// Where a line meets the outline of a thing or a person, with a little help for thumbs. Returns how far away, or null. miss: how far beside it the line passes.
export function meets(o, d, t, more = 0) {
  const c = Math.cos(t.a || 0), n = Math.sin(t.a || 0), ex = o[0] - t.x, ez = o[2] - t.z, px = ex * c - ez * n, pz = ex * n + ez * c, vx = d[0] * c - d[2] * n, vz = d[0] * n + d[2] * c, hw = (t.w || 0.7) / 2 + more, hd = (t.d || 0.5) / 2 + more; let lo = 0, hi = REACH + 4;
  for (const [p, v, a, b] of [[px, vx, -hw, hw], [pz, vz, -hd, hd], [o[1], d[1], t.y - more, t.y + t.h + more]]) { if (Math.abs(v) < 1e-9) { if (p < a || p > b) return null; continue; } let u = (a - p) / v, q = (b - p) / v; if (u > q) [u, q] = [q, u]; lo = Math.max(lo, u); hi = Math.min(hi, q); if (lo > hi) return null; }
  return lo;
}
// What the gun points at: the nearest of these that the line meets and that nothing hides. list: things and people { x, y, z, a, w, h, d }.
export function aim(w, o, d, list, max = REACH) { let best = null, t0 = max; for (const more of [0, 0.12, 0.28]) { for (const t of list) { const dx = t.x - o[0], dz = t.z - o[2]; if (dx * dx + dz * dz > (max + 2) ** 2) continue; const q = meets(o, d, t, more); if (q != null && q < t0 && w.sees(o, t) > 0) { t0 = q; best = t; } } if (best) break; } return best; }
export const place = (x, z) => tile(x, z);

// ---------------------------------------------------------------- what everybody takes along. n: how often in a round, wait: seconds until the next time
export const TRICKS = [
  { k: 'stand', name: 'Stand-in', about: 'Leaves a copy of you behind. Whoever shoots it loses 2 more shots', n: 3, wait: 10 },
  { k: 'swap', name: 'Swap', about: 'Trade places with a thing like you, up to 30 m away', n: 3, wait: 14 },
  { k: 'dark', name: 'Blackout', about: 'All lights of the place go out for 8 seconds', n: 2, wait: 25 },
  { k: 'voice', name: 'Thrown voice', about: 'A whistle that comes from where you look. Your next one does too', n: 5, wait: 8 },
  { k: 'dash', name: 'Dash', about: 'A quick burst forward, also as a thing', n: 5, wait: 5 },
  { k: 'crew', name: 'Crew jacket', about: 'Look like one of the night crew for 12 seconds', n: 2, wait: 22 },
];
export const TOOLS = [
  { k: 'mic', name: 'Boom mic', about: 'The needle jumps when you point it at somebody who hides. Runs for 7 seconds', n: 99, wait: 20 },
  { k: 'horn', name: 'Megaphone', about: 'Everybody who hides within 35 m has to whistle', n: 99, wait: 26 },
  { k: 'fan', name: 'Wind machine', about: 'Blows everybody in front of you out of their hiding place', n: 99, wait: 16 },
  { k: 'eye', name: 'Motion light', about: 'Put it down. It flashes when somebody moves within 9 m. You have 3', n: 3, wait: 4 },
  { k: 'load', name: 'Full drum', about: 'All six shots back at once', n: 99, wait: 24 },
  { k: 'count', name: 'Head count', about: 'Tells how many hide within 20 m of you', n: 99, wait: 18 },
];
// Small tasks for people who sit too well. t: seconds it has to last, m: metres to go
export const DARES = [
  { k: 'near', text: 'Stay within 8 m of the crew', t: 6 }, { k: 'move', text: 'Move 20 m in disguise', m: 20 }, { k: 'big', text: 'Be something taller than you', t: 15 }, { k: 'tiny', text: 'Be something smaller than a chair', t: 20 },
  { k: 'pair', text: 'Stand beside one just like you', t: 10 }, { k: 'high', text: 'Stand 2 m up or higher', t: 10 }, { k: 'whistle', text: 'Whistle with the crew within 20 m' }, { k: 'place', text: 'Get to' },
];
export const BURST = 1.5, WHISTLE = 30, NAKED = 4; // how much faster somebody is right after losing their disguise, seconds between two whistles, seconds until they can be something again

// ---------------------------------------------------------------- dressing the lot for a round. r() gives 0 to 1. Returns the bytes and leaves the things standing in w. bare: how often a place stays empty although something could stand there
export function dress(w, r) {
  const bytes = new Uint8Array(SLOTS.length), l = Array(SLOTS.length).fill(null), order = SLOTS.map((s, i) => i).filter((i) => SLOTS[i].base == null).sort((a, b) => rank(SLOTS[b]) - rank(SLOTS[a]) || a - b);
  const pick = (i) => { const s = SLOTS[i], under = s.base == null ? null : l[s.base]; if ((s.base != null && !under) || r() > s.p) return; const k = [...s.kin].sort(() => r() - 0.5); for (const kind of k) { const T = tints(s, kind), tint = T[Math.floor(r() * T.length)], t = stand(s, kind, tint, under); if (!clear(w, s, t)) continue; bytes[i] = code(s, kind, tint); l[i] = w.put(t); return; } };
  order.forEach(pick); SLOTS.forEach((s, i) => { if (s.base != null) pick(i); }); return { bytes, l };
}
const rank = (s) => (s.y ? 0 : Math.max(...s.kin.map((k) => KINDS[k].w * KINDS[k].d)));
// Is there room for this thing at its place?
export const clear = (w, slot, t) => (KINDS[t.kind].wall || slot.base != null ? true : stuck(w, t, null, 0.05)[0] < 0.06);
export const pack = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s); };
export const unpack = (s) => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; };
