// Paint Job: how people move, what is in their way, how a roll flies and how much a fake looks like the real one. The one file for the server and the phones.
import { S, BOX, UP, DOORS, outside } from './map.js';

export const WIDE = 0.34, TALL = 1.7, LOW = 1.05, STEP = 0.42, JUMP = 7.0;
// metres a second. Visitors walk at WALK, and so do thieves who do not run
export const WALK = 2.3, RUN = 5.2, GUARD = 2.9, CHASE = 6, SNEAK = 1.25, HAUL = 3.9, LUG = 4.5, DASH = 9.5;
const UPG = 21, DOWNG = 25, CELL = 3, PAD = 3, NX = Math.ceil((BOX.x1 - BOX.x0 + PAD * 2) / CELL), NZ = Math.ceil((BOX.z1 - BOX.z0 + PAD * 2) / CELL);
const ix = (x) => Math.floor((x - BOX.x0 + PAD) / CELL), iz = (z) => Math.floor((z - BOX.z0 + PAD) / CELL), key = (x, z) => ix(x) * NZ + iz(z);
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const bend = (a) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a <= -Math.PI ? a + Math.PI * 2 : a; };
export function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- the building
export const topAt = (s, x, z) => { if (s.k !== 'r') return s.y1; const q = s.ax === 'x' ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0); return s.ya + (s.yb - s.ya) * clamp(q); };
export const lowAt = (s, x, z) => (s.thin ? topAt(s, x, z) - 0.3 : s.y0);
const spread = (s, fn) => { for (let x = Math.max(0, ix(s.x0 - 0.8)); x <= Math.min(NX - 1, ix(s.x1 + 0.8)); x++) for (let z = Math.max(0, iz(s.z0 - 0.8)); z <= Math.min(NZ - 1, iz(s.z1 + 0.8)); z++) fn(x * NZ + z); };
const GRID = Array.from({ length: NX * NZ }, () => []), NONE = []; S.forEach((s) => { s.n = 0; if (!s.ghost) spread(s, (k) => GRID[k].push(s)); });
// How far a point is from a solid, seen from above: negative inside, with the way out.
export function gap(s, x, z) {
  if (s.k === 'c') { const dx = x - s.x, dz = z - s.z, l = Math.hypot(dx, dz) || 1e-6; return [l - s.r, dx / l, dz / l]; }
  const ox = Math.max(s.x0 - x, x - s.x1), oz = Math.max(s.z0 - z, z - s.z1);
  if (ox <= 0 && oz <= 0) return ox > oz ? [ox, x - s.x0 < s.x1 - x ? -1 : 1, 0] : [oz, 0, z - s.z0 < s.z1 - z ? -1 : 1];
  const ex = x < s.x0 ? x - s.x0 : x > s.x1 ? x - s.x1 : 0, ez = z < s.z0 ? z - s.z0 : z > s.z1 ? z - s.z1 : 0, l = Math.hypot(ex, ez); return [l, ex / l, ez / l];
}
// What a closed door is: a thin box in its opening
export const leaf = (d) => { const t = d.kind === 'gate' ? 0.08 : 0.05; return { k: 'b', x0: d.way === 'x' ? d.a : d.at - t, x1: d.way === 'x' ? d.b : d.at + t, z0: d.way === 'x' ? d.at - t : d.a, z1: d.way === 'x' ? d.at + t : d.b, y0: d.y, y1: d.y + d.h, m: 'door', door: d.i + 1, glass: d.kind === 'slide' ? 1 : 0, n: 0 }; };
let mark = 0;
export class World {
  constructor() { this.own = new Map(); this.both = []; this.leaves = DOORS.map(leaf); this.shut = DOORS.map(() => 0); }
  put(s) { spread(s, (k) => { const l = this.own.get(k); l ? l.push(s) : this.own.set(k, [s]); this.both[k] = null; }); return s; }
  drop(s) { spread(s, (k) => { const l = this.own.get(k), i = l ? l.indexOf(s) : -1; if (i >= 0) l.splice(i, 1); this.both[k] = null; }); }
  door(i, shut) { if (!!this.shut[i] === !!shut) return; this.shut[i] = shut ? 1 : 0; shut ? this.put(this.leaves[i]) : this.drop(this.leaves[i]); }
  cell(k) { const o = this.own.get(k); if (!o || !o.length) return GRID[k] || NONE; return (this.both[k] ||= GRID[k].concat(o)); }
  near(x, z) { return this.cell(key(x, z)); }
  // The highest floor under a point, not higher than y + up.
  floor(x, y, z, up = 0.1, r = 0.02) { let best = -1e9, s0 = null; for (const s of this.near(x, z)) { if (s.y0 > y + up) continue; const t = topAt(s, x, z); if (t <= y + up && t > best && gap(s, x, z)[0] <= r) { best = t; s0 = s; } } return s0 && { y: best, s: s0 }; }
  // Is there room for somebody to stand?
  fits(x, y, z, r = WIDE - 0.04, tall = TALL) { for (const s of this.near(x, z)) { if (lowAt(s, x, z) >= y + tall || s.y1 <= y + 0.02) continue; const g = gap(s, x, z); if (g[0] < r && (s.k === 'r' ? topAt(s, x - g[1] * Math.max(0, g[0]), z - g[2] * Math.max(0, g[0])) > y + STEP : true)) return false; } return true; }
  head(b) { for (const s of this.near(b.x, b.z)) { const low = lowAt(s, b.x, b.z); if (low > b.y + 0.9 && low < b.y + b.h && gap(s, b.x, b.z)[0] < 0.22) return false; } return true; }
  // A straight line: how far until something solid. eyes: glass does not count. cam: nor does anything low.
  ray(ox, oy, oz, dx, dy, dz, max, { eyes = false, cam = false } = {}) {
    let best = max, hit = null, nx = 0, ny = 0, nz = 0, cx = ix(ox), cz = iz(oz); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, qx = Math.abs(CELL / (dx || 1e-9)), qz = Math.abs(CELL / (dz || 1e-9));
    let tx = ((dx > 0 ? cx + 1 : cx) * CELL + BOX.x0 - PAD - ox) / (dx || 1e-9), tz = ((dz > 0 ? cz + 1 : cz) * CELL + BOX.z0 - PAD - oz) / (dz || 1e-9), t = 0; const tag = ++mark;
    const test = (s) => {
      if (s.n === tag) return; s.n = tag; if ((eyes && s.glass) || (cam && (s.low || s.glass))) return; let lo = 0, hi = best, ax = 0, ay = 0, az = 0;
      const cut = (d, o, a, b, x, y, z) => { if (Math.abs(d) < 1e-9) { if (o < a || o > b) hi = -1; return; } let u = (a - o) / d, v = (b - o) / d, m = -1; if (u > v) { [u, v] = [v, u]; m = 1; } if (u > lo) { lo = u; ax = x * m; ay = y * m; az = z * m; } if (v < hi) hi = v; };
      if (s.k === 'c') { const ex = ox - s.x, ez = oz - s.z, a = dx * dx + dz * dz, b = ex * dx + ez * dz, c = ex * ex + ez * ez - s.r * s.r, q = b * b - a * c; if (a < 1e-9 ? c > 0 : q < 0) return; if (a >= 1e-9) { const w = Math.sqrt(q), u = (-b - w) / a, v = (-b + w) / a; if (u > lo) { lo = u; ax = (ex + dx * u) / s.r; az = (ez + dz * u) / s.r; } if (v < hi) hi = v; } cut(dy, oy, s.y0, s.y1, 0, 1, 0); }
      else { cut(dx, ox, s.x0, s.x1, 1, 0, 0); if (hi < lo) return; cut(dz, oz, s.z0, s.z1, 0, 0, 1); if (hi < lo) return; if (s.k !== 'r') cut(dy, oy, s.y0, s.y1, 0, 1, 0); else { // below the slope: y - top(x) <= 0
        const m = s.ax === 'x' ? (s.yb - s.ya) / (s.x1 - s.x0) : (s.yb - s.ya) / (s.z1 - s.z0), f = oy - s.ya - m * (s.ax === 'x' ? ox - s.x0 : oz - s.z0), v = dy - m * (s.ax === 'x' ? dx : dz), l = Math.hypot(1, m), half = (a, b, k) => { if (Math.abs(b) < 1e-9) { if (a > 0) hi = -1; return; } const u = -a / b; if (b < 0) { if (u > lo) { lo = u; ay = k / l; ax = s.ax === 'x' ? (-m * k) / l : 0; az = s.ax === 'x' ? 0 : (-m * k) / l; } } else if (u < hi) hi = u; };
        half(f, v, 1); if (s.thin) half(-f - 0.3, -v, -1); else cut(dy, oy, s.y0, s.y1, 0, 1, 0); } }
      if (lo <= hi && lo < best && (lo > 0 || hi > 0)) { best = lo; hit = s; nx = ax; ny = ay; nz = az; }
    };
    for (let i = 0; i < 90 && t < best; i++) { if (cx < 0 || cz < 0 || cx >= NX || cz >= NZ) break; for (const s of this.cell(cx * NZ + cz)) test(s); if (tx < tz) { t = tx; tx += qx; cx += sx; } else { t = tz; tz += qz; cz += sz; } }
    return hit && { t: best, s: hit, n: [nx, ny, nz] };
  }
  // Can somebody who stands at b touch this? Nothing solid between, apart from the thing itself.
  reach(b, x, y, z, slack = 0.35) { const dx = x - b.x, dy = y - b.y - 1, dz = z - b.z, l = Math.hypot(dx, dy, dz); if (l < 0.3) return true; const t = this.ray(b.x, b.y + 1, b.z, dx / l, dy / l, dz / l, l); return !t || t.t > l - slack; }
  open(a, b, o) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz); return l < 0.05 || !this.ray(a[0], a[1], a[2], dx / l, dy / l, dz / l, l - 0.02, o); }
}

// ---------------------------------------------------------------- one small step in time
// go = { x, z, jump, duck }: the way somebody wants to go, at most 1 long. b.sp: metres a second. Returns what just happened: jump, land, fall, climb or nothing.
export const body = (x, y, z) => ({ x, y, z, vx: 0, vy: 0, vz: 0, on: 1, air: 0, hop: 0, low: 0, up: 0, ut: 0, tight: 0, push: 0, chute: 0, sp: WALK, r: WIDE, h: TALL });
export const tall = (b) => b.h - b.low * (b.h - LOW);
export function step(b, go, dt, w) {
  if (dt > 0.012 && Math.hypot(b.vx, b.vz) * dt > 0.3) { const a = step(b, go, dt / 2, w), c = step(b, { ...go, jump: false }, dt / 2, w); return a || c; } // very fast: two short steps, so that nobody gets past a thin wall
  let what = ''; const l = Math.hypot(go.x, go.z), k = l > 1 ? 1 / l : 1, was = b.y, ox = b.x, oz = b.z, ground = !!b.on, h = tall(b), R = b.r; b.push = Math.max(0, b.push - dt);
  if (b.up) { b.vx = b.vz = 0; b.vy = 5.4; if (b.y >= b.up - 0.02) { b.y = b.up + 0.02; b.vy = 1.2; b.vx = b.ux * 3.6; b.vz = b.uz * 3.6; b.up = 0; b.air = 0.12; } else if ((b.ut -= dt) < 0) b.up = 0; } // over a railing, up on a table
  else {
    const v = b.sp * (go.duck && ground ? SNEAK / WALK : 1), ex = go.x * k * v - b.vx, ez = go.z * k * v - b.vz, e = Math.hypot(ex, ez), hold = b.push > 0 ? 5 : ground ? (l > 0.05 ? 34 : 44) : b.chute ? 9 : 11, m = Math.min(1, (hold * dt) / (e || 1)); if (ground || (b.push <= 0 && l > 0.05)) { b.vx += ex * m; b.vz += ez * m; }
    b.hop = go.jump ? 0.13 : Math.max(0, b.hop - dt); b.air = ground ? 0 : b.air + dt; if (b.hop && b.air < 0.1) { b.vy = JUMP; b.on = 0; b.air = 1; b.hop = 0; what = 'jump'; }
    b.vy = Math.max(-30, b.vy - (b.vy > 0 ? UPG : DOWNG) * dt);
    b.chute = !b.on && b.y > 1.1 && b.vy < 0 && outside(b.x, b.z) ? 1 : 0; if (b.chute && b.vy < -2.3) { b.vy += 60 * dt; if (b.vy > -2.3) b.vy = -2.3; } // out of the fire exit it goes down by parachute
  }
  if (b.tight > 0) b.tight -= dt; b.low = clamp(b.low + (go.duck || b.tight > 0 || (b.low > 0 && !w.head(b)) ? dt : -dt) * 7);
  b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; const jumped = !b.on && ground, vy = b.vy; b.on = 0;
  let high = -1e9, wall = null, tight = false, block = false; const reach = ground && !jumped ? STEP : 0.14;
  for (const s of w.near(b.x, b.z)) {
    if (b.y > s.y1 + 0.6 || b.y + h < s.y0) continue; const [far, nx, nz] = gap(s, b.x, b.z); if (far >= R) continue;
    const e = Math.max(0, far), top = s.k === 'r' ? topAt(s, b.x - nx * e, b.z - nz * e) : s.y1, bottom = s.thin ? top - 0.3 : s.y0, old = s.k === 'r' ? Math.min(top, topAt(s, ox, oz)) : top; // old: how high a slope was where somebody comes from
    if (b.vy * dt <= Math.max(0, top - old) + 0.001 && far < R * 0.39 && was >= old - reach - 0.02) { if (top > high && (b.y <= top + 0.001 || (ground && !jumped && b.y - top < 0.42))) high = top; continue; }
    if (b.y >= top - 0.03 || b.y + h <= bottom + 0.02) continue;
    if (b.vy > 0 && was + h <= bottom + 0.14 && far < 0.22) { b.y = bottom - h; b.vy = 0; if (!(b.tight > 0)) b.up = 0; continue; }
    if (s.thin && far <= 0 && was < bottom) { // the head meets a flight of stairs from below: back to where it is higher
      if (b.vy > 0) { b.vy = 0; b.up = 0; b.y = Math.max(was, Math.min(b.y, bottom - h)); } if (b.y + h <= bottom + 0.02) continue;
      const m = (s.yb - s.ya) / (s.ax === 'x' ? s.x1 - s.x0 : s.z1 - s.z0), d = clamp((b.y + h - bottom) / m, -0.6, 0.6); tight = true; if (s.ax === 'x') { b.x += d; if (b.vx * d < 0) b.vx = 0; } else { b.z += d; if (b.vz * d < 0) b.vz = 0; } continue;
    }
    if (top <= was + reach && far > 0.1) continue; // a small step, soon under the feet
    if (far < -0.1 && (was + h <= bottom + 0.08 || gap(s, ox, oz)[0] > 0) && !s.door) { block = true; continue; } // the floor rises and the ceiling does not: no way on
    const p = R - far; b.x += nx * p; b.z += nz * p; const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= v * nx; b.vz -= v * nz; }
    if (!wall || top < wall[0]) wall = [top, nx, nz, s];
  }
  if (high > -1e8 && b.y <= high + 0.42) { b.y = high; if (!ground && vy < -5) what = what || (vy < -11.5 ? 'fall' : 'land'); b.vy = 0; b.on = 1; b.air = 0; b.up = 0; b.chute = 0; }
  if (block) { b.x = ox; b.z = oz; b.vx = b.vz = 0; if (ground && !jumped) { b.y = was; b.vy = 0; b.on = 1; b.air = 0; return what; } }
  else if (wall || tight) for (const s of w.near(b.x, b.z)) { // pushed out of one thing into another: back to where there was room
    if (s.y1 <= b.y + STEP || gap(s, b.x, b.z)[0] >= R * 0.55) continue; const top = s.k === 'r' ? topAt(s, b.x, b.z) : s.y1; if (top <= b.y + STEP + 0.02 || (s.thin ? top - 0.3 : s.y0) >= b.y + h - 0.05) continue; if (gap(s, ox, oz)[0] < R * 0.55) continue; // a door closed right here: out of it, whatever the way
    b.x = ox; b.z = oz; b.vx = b.vz = 0; break;
  }
  // Over a railing or up on something: in the air, towards a wall whose top is not too high.
  if (wall && !b.on && !b.up && l > 0.3 && b.vy < 4.6 && !b.stiff) { const [t, nx, nz] = wall, rise = t - b.y, into = -(go.x * nx + go.z * nz) / l; if (into > 0.55 && rise > 0.12 && rise < 1.25 && w.fits(b.x - nx * 0.62, t + 0.03, b.z - nz * 0.62, 0.2, 1.1) && w.fits(b.x, b.y + 0.4, b.z, 0.2, rise + 0.7)) { b.up = t; b.ux = -nx; b.uz = -nz; b.ut = 0.6; what = 'climb'; if (!w.fits(b.x - nx * 0.62, t + 0.03, b.z - nz * 0.62, 0.2)) b.tight = 0.45; } }
  return what;
}
export const way = (yaw, pitch) => { const c = Math.cos(pitch); return [Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c]; };

// ---------------------------------------------------------------- a roll in the air. o: { x, y, z, vx, vy, vz }. It bounces twice and lies still
export const ROLLR = 0.16;
export function fly(o, dt, w) {
  if (o.rest) return; o.vy -= 14 * dt; const l = Math.hypot(o.vx, o.vy, o.vz) * dt, d = l > 1e-6 && w.ray(o.x, o.y, o.z, (o.vx * dt) / l, (o.vy * dt) / l, (o.vz * dt) / l, l + ROLLR, { eyes: false });
  if (d) { const [nx, ny, nz] = d.n, v = o.vx * nx + o.vy * ny + o.vz * nz, k = Math.max(0, d.t - ROLLR) / l; o.x += o.vx * dt * k; o.y += o.vy * dt * k; o.z += o.vz * dt * k; o.vx = (o.vx - 1.42 * v * nx) * 0.62; o.vy = (o.vy - 1.42 * v * ny) * 0.62; o.vz = (o.vz - 1.42 * v * nz) * 0.62; if (ny > 0.6 && Math.abs(o.vy) < 1.1) { o.rest = 1; o.vx = o.vy = o.vz = 0; const f = w.floor(o.x, o.y + 0.3, o.z, 0.1, 0.1); if (f) o.y = f.y + ROLLR; } return; }
  o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < 0) { o.y = ROLLR; o.rest = 1; o.vx = o.vy = o.vz = 0; }
}
// power: 0 to 1
export const hurl = (b, yaw, pitch, power) => { const v = 4 + power * 9, d = way(yaw, clamp(pitch * 0.5 + 0.42, -0.2, 0.9)); return { x: b.x + Math.sin(yaw) * 0.35, y: b.y + 1.95, z: b.z + Math.cos(yaw) * 0.35, vx: d[0] * v + b.vx * 0.5, vy: d[1] * v, vz: d[2] * v + b.vz * 0.5, rest: 0 }; };

// ---------------------------------------------------------------- the things thieves need. slot: small enough for a pocket
export const ITEMS = [null,
  { k: 'camera', name: 'Camera', does: 'Take a photo of a painting. Everybody in the crew gets it' }, { k: 'paint', name: 'Paints', does: 'With a canvas and a photo you paint a fake' },
  { k: 'knife', name: 'Craft knife', does: 'Cuts a painting out of its frame' }, { k: 'tape', name: 'Tape', does: 'Hangs a fake into an empty frame' },
  { k: 'canvas', name: 'Blank canvas', does: 'Paint a fake on it' }, { k: 'fake', name: 'Fake', does: 'Hang it where the real one was' }, { k: 'key', name: 'Brass key', does: 'Opens locked doors' }, { k: 'card', name: 'Keycard', does: 'Opens security and the cell' }, { k: 'note', name: 'Sticky note', does: 'The code of the loading gate' }, { k: 'roll', name: 'Painting', does: 'A real one, rolled up. Bring it to the van' }];
export const IT = Object.fromEntries(ITEMS.map((x, i) => [x?.k, i]).filter(([k]) => k));

// Things that take a moment. t: seconds to hold, act: what it looks like, sus: how fast a visitor who sees it gets suspicious, far: from how far it works
export const JOBS = {
  box: { t: 0.65, act: 'search', sus: 0.35, far: 1.7 }, photo: { t: 0.9, act: 'photo', sus: 0.1, far: 5 }, roll: { t: 0.45, act: 'roll', sus: 0.45, far: 1.9 }, cut: { act: 'cut', sus: 1, far: 2.1 }, hang: { act: 'hang', sus: 0.55, far: 2.1 }, paint: { act: 'paint', sus: 0.5, far: 9 },
  door: { t: 0.8, act: 'open', sus: 0.3, far: 1.9 }, code: { act: 'open', sus: 0.2, far: 2.1 }, bar: { t: 0.5, act: 'open', sus: 0.3, far: 1.9 }, van: { t: 0.5, act: 'open', sus: 0, far: 2.6 }, pick: { t: 1.4, act: 'pick', sus: 0.7, far: 1.5 }, cell: { t: 1.1, act: 'open', sus: 0.5, far: 1.9 },
  inspect: { t: 1.3, act: 'inspect', far: 2.6 }, lock: { t: 0.6, act: 'open', far: 2 }, stall: { t: 0.45, act: 'open', far: 1.9 },
};
export const EDGE = 0.5, CORNER = 0.3, GRAB = 1.75; // the least time for one edge of a painting and one corner of a fake; how far the arms of security reach
// Does a door open by itself for somebody who walks up to it?
export const opens = (d, guard, card, free) => (d.kind === 'stall' || d.kind === 'bars' ? false : d.exit ? !guard && free && d.lock !== 'bar' : guard || !d.lock || free || (d.lock === 'card' && card));

// ---------------------------------------------------------------- the puzzle in the cell: nine tiles, 0 is the hole. Right when it reads 1 to 8 and then the hole
export const solved = (p) => p.every((v, i) => v === (i + 1) % 9);
export function slide(p, i) { const h = p.indexOf(0), a = Math.abs((h % 3) - (i % 3)) + Math.abs(Math.floor(h / 3) - Math.floor(i / 3)); if (a !== 1) return null; const q = [...p]; q[h] = q[i]; q[i] = 0; return q; }
export function scramble(n, r) { let p = [1, 2, 3, 4, 5, 6, 7, 8, 0], last = -1; for (let k = 0; k < n; k++) { const h = p.indexOf(0), l = [h - 3, h + 3, h % 3 ? h - 1 : -1, h % 3 < 2 ? h + 1 : -1].filter((i) => i >= 0 && i < 9 && i !== last); p = slide(p, l[Math.floor(r() * l.length)]); last = h; } return solved(p) ? scramble(n + 1, r) : p; }
export function hint(p) { // the shortest way out, looked up from the end: which tile to push next
  const goal = '123456780', from = p.join(''); if (from === goal) return -1; const seen = new Map([[from, null]]); let q = [p]; for (let d = 0; d < 32 && q.length; d++) { const m = []; for (const s of q) for (let i = 0; i < 9; i++) { const t = slide(s, i); if (!t) continue; const k = t.join(''); if (seen.has(k)) continue; seen.set(k, [s.join(''), i]); if (k === goal) { let a = k, u = i; while (seen.get(a)[0] !== from) { a = seen.get(a)[0]; } u = seen.get(a)[1]; return u; } m.push(t); } q = m; } return -1;
}

// ---------------------------------------------------------------- painting. A canvas is 32 x 40 points for the rules; people see their strokes much finer
export const GW = 32, GH = 40, BRUSH = [0.022, 0.045, 0.085]; // how thick the three brushes are, half their width as a part of the canvas width
// A stroke: { b: brush 0 to 2, c: 0xRRGGBB or -1 for the eraser, p: [x, y, x, y, ...] with 0 to 250 across and 0 to 250 down }
export function dab(grid, s) { // grid: Int32Array(GW * GH), -1 where nothing is painted
  const r = (s.b === 3 ? 0.06 : BRUSH[s.b]) * GW, p = s.p; for (let i = 0; i < p.length; i += 2) {
    const x1 = (p[i] / 250) * GW, y1 = (p[i + 1] / 250) * GH, x0 = i ? (p[i - 2] / 250) * GW : x1, y0 = i ? (p[i - 1] / 250) * GH : y1, dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
    for (let gy = Math.max(0, Math.floor(Math.min(y0, y1) - r)); gy <= Math.min(GH - 1, Math.ceil(Math.max(y0, y1) + r)); gy++) for (let gx = Math.max(0, Math.floor(Math.min(x0, x1) - r)); gx <= Math.min(GW - 1, Math.ceil(Math.max(x0, x1) + r)); gx++) { const px = gx + 0.5 - x0, py = gy + 0.5 - y0, u = l2 ? clamp((px * dx + py * dy) / l2) : 0, ex = px - dx * u, ey = py - dy * u; if (ex * ex + ey * ey <= (r + 0.28) ** 2) grid[gy * GW + gx] = s.c; }
  } return grid;
}
const lin = Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2), cbrt = Math.cbrt;
export function lab(c) { const r = lin[(c >> 16) & 255], g = lin[(c >> 8) & 255], b = lin[c & 255], l = cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), m = cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; }
const LABS = new Map(), labOf = (c) => { let q = LABS.get(c); if (!q) { if (LABS.size > 6000) LABS.clear(); LABS.set(c, (q = lab(c))); } return q; };
// How alike two colours are: 1 the same, 0 far apart
export const alike = (a, b) => { const p = labOf(a), q = labOf(b), d = Math.hypot((p[0] - q[0]) * 1.0, (p[1] - q[1]) * 2.1, (p[2] - q[2]) * 2.1); return clamp(1.12 - d / 0.27); };
// ref: the real one as numbers, GW x GH. Points that nobody has painted count as nothing
export function likeness(grid, ref) { let n = 0; for (let i = 0; i < ref.length; i++) if (grid[i] >= 0) n += alike(grid[i], ref[i]); return n / ref.length; }
export const canvas = () => new Int32Array(GW * GH).fill(-1);

// ---------------------------------------------------------------- what people do, one number on the line. The phones draw it, walking and running come from how fast somebody moves
export const ACTS = ['stand', 'look', 'think', 'phone', 'point', 'talk', 'laugh', 'sit', 'drink', 'wash', 'read', 'shout', 'panic', 'tumble', 'held', 'dazed', 'crouch', 'photo', 'paint', 'cut', 'hang', 'search', 'pick', 'charge', 'grab', 'inspect', 'cheer', 'cell', 'roll', 'open', 'struggle', 'wave'];
export const ACT = Object.fromEntries(ACTS.map((a, i) => [a, i]));
export const LOOKS_ = 8, TINTS = 4; // eight kinds of visitors in four sets of colours, and after them the two of security
