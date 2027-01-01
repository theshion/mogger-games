// Quiet Hours: the tools one room is furnished with. Everything here is worked out from the seed of the match, in the same way on the server and on every phone, so only plain sums decide anything.
// Inside a room: x to the side, z away from the door people come in by (that wall is s, the far one n, the others l at x = 0 and r at x = w). The front of a thing looks to +z, turns are quarter turns.
import { KIND } from './kinds.js';

export const HALF = 0.1, CELL = 0.25, STEP = 0.42, LANE = 0.5, BODY = 0.32; // half a wall, how fine the floor is looked at, a step, half the width of the way from door to door, and of somebody who walks
const OPP = { s: 0, l: 1, n: 2, r: 3 }, over = (a, b, m = 0) => a[0] < b[1] - m && a[1] > b[0] + m && a[2] < b[3] - m && a[3] > b[2] + m;
export const LAMP = { // what a lamp gives: colour, strength, how long it is, how it hangs
  tube: { c: [0.80, 1, 0.84], p: 1.0, len: 1.2, k: 'tubel' }, strip: { c: [1, 0.96, 0.88], p: 1.25, len: 1.2, k: 'strip' }, bulb: { c: [1, 0.66, 0.34], p: 0.8, k: 'bulb' }, sodium: { c: [1, 0.52, 0.16], p: 1.5, k: 'sodium' }, red: { c: [1, 0.07, 0.035], p: 0.55, k: 'redl', own: 1 },
  exit: { c: [0.10, 0.9, 0.42], p: 0.16, k: 'exitl', own: 1 }, fairy: { c: [1, 0.60, 0.24], p: 0.42, len: 2.8, k: 'fairy' }, chand: { c: [1, 0.74, 0.44], p: 1.7, k: 'chand' }, tv: { c: [0.45, 0.68, 1], p: 0.5, own: 1 }, cold: { c: [0.66, 0.84, 1], p: 0.5, own: 1 }, sign: { c: [1, 0.16, 0.50], p: 0.4, own: 1 },
};

export class Build {
  constructor(o, rnd) { // o: the room as tower.js has laid it out
    this.o = o; this.r = rnd; this.w = o.w; this.d = o.d; this.h = o.h; this.things = []; this.boxes = []; this.lamps = []; this.signs = []; this.marks = []; this.windows = []; this.taken = []; this.keep = []; this.fixed = {}; this.look = {}; this.water = 0; this.need = {};
    this.frames = [o.ein, o.eout].filter(Boolean).map((e) => { const a = e.w / 2 + 0.15, q = 0.4; return [...(e.side === 's' ? [e.at - a, e.at + a, 0, q] : e.side === 'n' ? [e.at - a, e.at + a, this.d - q, this.d] : e.side === 'l' ? [0, q, e.at - a, e.at + a] : [this.w - q, this.w, e.at - a, e.at + a]), e.h + 0.14]; }); // nothing hangs over a door
    for (const e of [o.ein, o.eout]) if (e) { const a = e.w / 2 + 0.3, q = 1.35; this.keep.push(e.side === 's' ? [e.at - a, e.at + a, 0, q] : e.side === 'n' ? [e.at - a, e.at + a, this.d - q, this.d] : e.side === 'l' ? [0, q, e.at - a, e.at + a] : [this.w - q, this.w, e.at - a, e.at + a]); }
  }
  // ---- chance
  n(a, b) { return a + Math.floor(this.r() * (b - a + 1)); }
  f(a, b) { return a + this.r() * (b - a); }
  is(p) { return this.r() < p; }
  one(l) { return l[Math.floor(this.r() * l.length)]; }
  mix(l) { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // ---- surfaces: 'name' or 'name.colour'
  dress(floor, low, up, high, ceil, more) { this.look = { floor, low, up, high, ceil, ...more }; } // low: the surface up to the height high, up: above it
  // ---- solid parts of the room itself: walls, pillars, steps. They take the light of the room like its walls do
  box(x0, x1, z0, z1, y0, y1, m, o = {}) { if (x1 - x0 < 0.01 || z1 - z0 < 0.01 || y1 - y0 < 0.01) return null; const q = { k: 'b', x0, x1, z0, z1, y0, y1, m, ...o }; this.boxes.push(q); if (!o.air) this.taken.push([x0, x1, z0, z1, y0, y1]); return q; }
  ramp(ax, x0, x1, z0, z1, ya, yb, m, o = {}) { const q = { k: 'r', ax, x0, x1, z0, z1, ya, yb, y0: Math.min(ya, yb) - 0.3, y1: Math.max(ya, yb), thin: 1, m, ...o }; this.boxes.push(q); this.taken.push([x0, x1, z0, z1, q.y0, q.y1]); return q; }
  // a wall inside the room. way x: along x at z = at. gaps: [from, to, bottom, top]
  wall(way, at, from, to, gaps = [], m = this.look.up, o = {}) {
    const t = (o.t || 0.14) / 2, top = o.top || this.h, put = (a, b, y0, y1) => (way === 'x' ? this.box(a, b, at - t, at + t, y0, y1, m, { wall: 1, ...o }) : this.box(at - t, at + t, a, b, y0, y1, m, { wall: 1, ...o })); let p = from;
    for (const [a, b, y0 = 0, y1 = 2.15] of [...gaps].sort((u, v) => u[0] - v[0])) { put(p, a, 0, top); if (y0 > 0) put(a, b, 0, y0); if (y1 < top) put(a, b, y1, top); if (y0 <= 0) this.keep.push(way === 'x' ? [a, b, at - 0.75, at + 0.75] : [at - 0.75, at + 0.75, a, b]); p = b; } put(p, to, 0, top);
  }
  pillar(x, z, s, m, o) { return this.box(x - s / 2, x + s / 2, z - s / 2, z + s / 2, 0, this.h, m, { pillar: 1, ...o }); }
  // ---- things
  size(k, t) { const K = KIND[k]; return t & 1 ? [K.d, K.w] : [K.w, K.d]; }
  free(r, y0, y1, solid = true, m = 0.015) { if (r[0] < HALF - 0.001 || r[1] > this.w - HALF + 0.001 || r[2] < HALF - 0.001 || r[3] > this.d - HALF + 0.001) return false; for (const q of this.taken) if (q[4] < y1 - 0.01 && q[5] > y0 + 0.01 && over(r, q, m)) return false; if (solid) for (const q of this.keep) if (over(r, q)) return false; for (const q of this.frames) if (y0 < q[4] && over(r, q)) return false; return true; }
  // x, z: its middle. Gives nothing back where there is no room for it
  put(k, x, z, t = 0, o = {}) {
    const K = KIND[k], [w, d] = this.size(k, t), y = o.y ?? (K.wall >= 0.01 ? K.wall : K.ceil ? this.h - K.h : 0), r = [x - w / 2, x + w / 2, z - d / 2, z + d / 2]; if (!o.force && !this.free(r, y, y + K.h, !K.air && y < 1.9, o.m)) return null;
    const q = { k, x, z, y, t: t & 3, tint: o.tint ?? (K.tints.length ? this.one(K.tints) : ''), ...(o.a ? { a: o.a } : {}), ...(o.bare ? { bare: 1 } : {}), ...(o.at ? { at: o.at } : {}) }; this.things.push(q); if (!K.ceil && k !== 'mat') this.taken.push([r[0], r[1], r[2], r[3], y, y + K.h]); return q;
  }
  long(side) { return side === 's' || side === 'n' ? this.w : this.d; }
  // with its back against a wall. at: how far along the wall its middle is, anywhere if nothing is said
  by(side, k, at, o = {}) {
    const K = KIND[k], t = OPP[side], L = this.long(side), w = K.w / 2, off = HALF + (o.off || 0) + K.d / 2 + (K.air ? 0.002 : 0.02); if (w * 2 > L - 2 * HALF) return null;
    for (let i = 0; i < (at == null ? 16 : 1); i++) { const p = at ?? this.f(HALF + w + 0.02, L - HALF - w - 0.02), [x, z] = side === 's' ? [p, off] : side === 'n' ? [p, this.d - off] : side === 'l' ? [off, p] : [this.w - off, p], q = this.put(k, x, z, t, o); if (q) return Object.assign(q, { side, at: p }); } return null;
  }
  any(k, sides = 'nlr', o) { for (const s of this.mix([...sides])) { const q = this.by(s, k, undefined, o); if (q) return q; } return null; }
  some(list, sides) { for (const k of list) this.any(k, sides); }
  // one after the other along a wall, from one end to the other
  row(side, list, { from = 0.12, to, gap = 0.06, loose = 0.5, o } = {}) { const L = to ?? this.long(side) - 0.12; let p = from; const out = []; for (const k of list) { if (!k) { p += 0.7; continue; } const w = KIND[k].w; for (let i = 0; i < 12 && p + w <= L; i++) { const q = this.by(side, k, p + w / 2, o); if (q) { out.push(q); p += w + gap + this.r() * loose; break; } p += 0.3; } } return out; }
  on(q, k, dx = 0, dz = 0, o = {}) { if (!q) return null; const K = KIND[q.k], s = [[dx, dz], [dz, -dx], [-dx, -dz], [-dz, dx]][q.t]; return this.put(k, q.x + s[0], q.z + s[1], q.t + (o.turn || 0), { y: q.y + (o.up ?? K.h), force: 1, ...o }); } // something small on top of it
  // ---- lamps. s: on, dim, off, blink (goes on and off all the time), dead (broken, hangs there and sparks)
  lamp(kind, x, z, o = {}) { const L = LAMP[kind], y = o.y ?? (L.k && KIND[L.k].wall ? KIND[L.k].wall : this.h - (L.k ? KIND[L.k].h : 0.2)), t = o.t || 0; if (L.k && !o.bare) this.put(L.k, x, z, t, { y, force: 1, tint: '' }); this.lamps.push({ kind, x, z, y: y + (o.dy ?? 0), t, s: o.s || 'on', p: o.p || 1 }); }
  wallLamp(kind, side, at, o = {}) { const L = LAMP[kind], K = L.k && KIND[L.k], off = HALF + (K ? K.d / 2 : 0.05), [x, z] = side === 's' ? [at, off] : side === 'n' ? [at, this.d - off] : side === 'l' ? [off, at] : [this.w - off, at]; this.lamp(kind, x, z, { t: OPP[side], y: o.y ?? (kind === 'tube' ? Math.min(2.5, this.h - 0.35) : undefined), ...o }); }
  // ---- what hangs on or is painted on a wall, and on the floor
  sign(side, at, y, n, o) { const L = this.long(side), at_ = Math.max(0.5, Math.min(L - 0.5, at)); this.signs.push({ side, at: at_, y, n, ...o }); }
  mark(n, x, z, t = 0, s = 1) { this.marks.push({ n, x, z, t, s }); }
  // a window, only where there is nothing behind the wall. Gives back whether it could be made
  window(side, at, w = 1.3, y0 = 0.95, y1 = 2.2, o) { const a = at - w / 2, b = at + w / 2, L = this.long(side); if (a < 0.35 || b > L - 0.35) return false; for (const [p, q] of this.o.behind[side]) if (a < q + 0.2 && b > p - 0.2) return false; for (const e of [this.o.ein, this.o.eout]) if (e && e.side === side && a < e.at + e.w / 2 + 0.3 && b > e.at - e.w / 2 - 0.3) return false; for (const q of this.windows) if (q.side === side && a < q.b + 0.3 && b > q.a - 0.3) return false; this.windows.push({ side, a, b, y0, y1, ...o }); return true; }
  outer(side) { return !this.o.behind[side].length; }
  // ---- what belongs to the door out of here: beside it, where it can be reached
  fix(k) { const e = this.o.eout, K = KIND[k], L = this.long(e.side); for (const s of [1, -1]) for (const g of [0.42, 0.7, 1]) { const at = e.at + s * (e.w / 2 + g + K.w / 2 - 0.1); if (at - K.w / 2 < 0.2 || at + K.w / 2 > L - 0.2) continue; const q = this.by(e.side, k, at); if (q) { this.fixed[k] = q; const t = { s: [at, 0.7], n: [at, this.d - 0.7], l: [0.7, at], r: [this.w - 0.7, at] }[e.side]; this.keep.push([t[0] - 0.4, t[0] + 0.4, t[1] - 0.4, t[1] + 0.4]); return q; } } return null; }
}
export const turnOf = (side) => OPP[side];
