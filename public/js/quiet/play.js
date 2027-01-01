// Quiet Hours: how people move, what is in their way and what eyes can see. The one file for the server and the phones.
export const WIDE = 0.3, TALL = 1.7, LOW = 1.02, STEP = 0.42, JUMP = 6.2, H = 3.6; // H: from one floor to the next
export const WALK = 2.7, RUN = 5.3, SNEAK = 1.3, HURT = 2.2; // metres a second
export const EYE = 1.56, CAP = 100, BACK = 45; // where the eyes are, a whole life, how many seconds somebody can be helped up
const UPG = 20, DOWNG = 25, CELL = 2.5;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const bend = (a) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a <= -Math.PI ? a + Math.PI * 2 : a; };
export function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const DX = [0, 1, 0, -1], DZ = [1, 0, -1, 0]; // the four ways something can look, as quarter turns
export const levelOf = (y) => Math.floor((y + 0.5) / H);

// ---------------------------------------------------------------- the building. Solids: boxes (b), slopes (r) and round ones (c)
export const topAt = (s, x, z) => { if (s.k !== 'r') return s.y1; const q = s.ax === 'x' ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0); return s.ya + (s.yb - s.ya) * clamp(q); };
export const lowAt = (s, x, z) => (s.thin ? topAt(s, x, z) - 0.3 : s.y0);
// How far a point is from a solid, seen from above: negative inside, with the way out.
export function gap(s, x, z) {
  if (s.k === 'c') { const dx = x - s.x, dz = z - s.z, l = Math.sqrt(dx * dx + dz * dz) || 1e-6; return [l - s.r, dx / l, dz / l]; }
  const ox = Math.max(s.x0 - x, x - s.x1), oz = Math.max(s.z0 - z, z - s.z1);
  if (ox <= 0 && oz <= 0) return ox > oz ? [ox, x - s.x0 < s.x1 - x ? -1 : 1, 0] : [oz, 0, z - s.z0 < s.z1 - z ? -1 : 1];
  const ex = x < s.x0 ? x - s.x0 : x > s.x1 ? x - s.x1 : 0, ez = z < s.z0 ? z - s.z0 : z > s.z1 ? z - s.z1 : 0, l = Math.sqrt(ex * ex + ez * ez); return [l, ex / l, ez / l];
}
// A closed door is a thin box in its opening
export const leaf = (d) => { const t = 0.045, a = d.w / 2; return { k: 'b', x0: d.way === 'x' ? d.x - a : d.x - t, x1: d.way === 'x' ? d.x + a : d.x + t, z0: d.way === 'x' ? d.z - t : d.z - a, z1: d.way === 'x' ? d.z + t : d.z + a, y0: d.y, y1: d.y + d.h, door: d.i, glass: d.kind === 'glass' ? 1 : 0, n: 0 }; };
const NONE = [], ix = (v) => Math.floor(v / CELL) + 512, key = (l, x, z) => ((l + 4) * 1024 + x) * 1024 + z; let mark = 0;
export class World {
  constructor() { this.cells = new Map(); this.shut = new Map(); }
  each(s, level, fn) { for (let x = ix(s.x0 - 0.6); x <= ix(s.x1 + 0.6); x++) for (let z = ix(s.z0 - 0.6); z <= ix(s.z1 + 0.6); z++) fn(key(level, x, z)); }
  put(s, levels) { s.n = 0; s.at = levels; for (const l of levels) this.each(s, l, (k) => { const c = this.cells.get(k); c ? c.push(s) : this.cells.set(k, [s]); }); return s; }
  drop(s) { for (const l of s.at || []) this.each(s, l, (k) => { const c = this.cells.get(k), i = c ? c.indexOf(s) : -1; if (i >= 0) c.splice(i, 1); }); }
  door(d, shut) { const was = this.shut.get(d.i); if (!!was === !!shut) return; if (shut) { const s = leaf(d); this.put(s, d.levels); this.shut.set(d.i, s); } else { this.drop(was); this.shut.delete(d.i); } }
  near(x, y, z) { return this.cells.get(key(levelOf(y), ix(x), ix(z))) || NONE; }
  // The highest floor under a point, not higher than y + up.
  floor(x, y, z, up = 0.1, r = 0.02) { let best = -1e9, s0 = null; for (const s of this.near(x, y, z)) { if (s.soft || s.y0 > y + up) continue; const t = topAt(s, x, z); if (t <= y + up && t > best && gap(s, x, z)[0] <= r) { best = t; s0 = s; } } return s0 && { y: best, s: s0 }; }
  // Is there room for somebody to stand?
  fits(x, y, z, r = WIDE - 0.04, tall = TALL) { for (const s of this.near(x, y, z)) { if (s.soft || lowAt(s, x, z) >= y + tall || s.y1 <= y + 0.02) continue; const g = gap(s, x, z); if (g[0] < r && (s.k === 'r' ? topAt(s, x - g[1] * Math.max(0, g[0]), z - g[2] * Math.max(0, g[0])) > y + STEP : true)) return false; } return true; }
  head(b) { for (const s of this.near(b.x, b.y, b.z)) { if (s.soft) continue; const low = lowAt(s, b.x, b.z); if (low > b.y + 0.9 && low < b.y + b.h && gap(s, b.x, b.z)[0] < 0.22) return false; } return true; }
  // A straight line: how far until something solid. eyes: what one can see through does not count, and cloth does. body: cloth does not count
  ray(ox, oy, oz, dx, dy, dz, max, { eyes = false } = {}) {
    let best = max, hit = null, nx = 0, ny = 0, nz = 0, cx = ix(ox), cz = ix(oz); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, qx = Math.abs(CELL / (dx || 1e-9)), qz = Math.abs(CELL / (dz || 1e-9)), L = levelOf(oy - 1);
    let tx = ((dx > 0 ? cx + 1 : cx) - 512) * CELL, tz = ((dz > 0 ? cz + 1 : cz) - 512) * CELL, t = 0; tx = (tx - ox) / (dx || 1e-9); tz = (tz - oz) / (dz || 1e-9); const tag = ++mark;
    const test = (s) => {
      if (s.n === tag) return; s.n = tag; if (eyes ? s.glass : s.soft) return; let lo = 0, hi = best, ax = 0, ay = 0, az = 0;
      const cut = (d, o, a, b, x, y, z) => { if (Math.abs(d) < 1e-9) { if (o < a || o > b) hi = -1; return; } let u = (a - o) / d, v = (b - o) / d, m = -1; if (u > v) { const q = u; u = v; v = q; m = 1; } if (u > lo) { lo = u; ax = x * m; ay = y * m; az = z * m; } if (v < hi) hi = v; };
      if (s.k === 'c') { const ex = ox - s.x, ez = oz - s.z, a = dx * dx + dz * dz, b = ex * dx + ez * dz, c = ex * ex + ez * ez - s.r * s.r, q = b * b - a * c; if (a < 1e-9 ? c > 0 : q < 0) return; if (a >= 1e-9) { const w = Math.sqrt(q), u = (-b - w) / a, v = (-b + w) / a; if (u > lo) { lo = u; ax = (ex + dx * u) / s.r; az = (ez + dz * u) / s.r; } if (v < hi) hi = v; } cut(dy, oy, s.y0, s.y1, 0, 1, 0); }
      else { cut(dx, ox, s.x0, s.x1, 1, 0, 0); if (hi < lo) return; cut(dz, oz, s.z0, s.z1, 0, 0, 1); if (hi < lo) return; if (s.k !== 'r') cut(dy, oy, s.y0, s.y1, 0, 1, 0); else { // below the slope
        const m = s.ax === 'x' ? (s.yb - s.ya) / (s.x1 - s.x0) : (s.yb - s.ya) / (s.z1 - s.z0), f = oy - s.ya - m * (s.ax === 'x' ? ox - s.x0 : oz - s.z0), v = dy - m * (s.ax === 'x' ? dx : dz), l = Math.sqrt(1 + m * m), half = (a, b, k) => { if (Math.abs(b) < 1e-9) { if (a > 0) hi = -1; return; } const u = -a / b; if (b < 0) { if (u > lo) { lo = u; ay = k / l; ax = s.ax === 'x' ? (-m * k) / l : 0; az = s.ax === 'x' ? 0 : (-m * k) / l; } } else if (u < hi) hi = u; };
        half(f, v, 1); if (s.thin) half(-f - 0.3, -v, -1); else cut(dy, oy, s.y0, s.y1, 0, 1, 0); } }
      if (lo <= hi && lo < best && (lo > 0 || hi > 0)) { best = lo; hit = s; nx = ax; ny = ay; nz = az; }
    };
    for (let i = 0; i < 60 && t < best; i++) { for (const s of this.cells.get(key(L, cx, cz)) || NONE) test(s); if (tx < tz) { t = tx; tx += qx; cx += sx; } else { t = tz; tz += qz; cz += sz; } }
    return hit && { t: best, s: hit, n: [nx, ny, nz] };
  }
  open(a, b, o) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz); return l < 0.05 || !this.ray(a[0], a[1], a[2], dx / l, dy / l, dz / l, l - 0.02, o); }
  // Can eyes at a see somebody who stands at b? One free line to the head, the chest or the knees is enough
  sees(a, b, h = TALL) { const e = { eyes: true }, p = [a.x, a.y, a.z]; return this.open(p, [b.x, b.y + h * 0.92, b.z], e) || this.open(p, [b.x, b.y + h * 0.6, b.z], e); }
}

// ---------------------------------------------------------------- one small step in time
// go = { x, z, jump, duck }: the way somebody wants to go, at most 1 long. b.sp: metres a second. Returns what just happened: jump, land, climb or nothing.
export const body = (x, y, z) => ({ x, y, z, vx: 0, vy: 0, vz: 0, on: 1, air: 0, hop: 0, low: 0, up: 0, ut: 0, tight: 0, sp: WALK, r: WIDE, h: TALL });
export const tall = (b) => b.h - b.low * (b.h - LOW);
export function step(b, go, dt, w) {
  let what = ''; const l = Math.sqrt(go.x * go.x + go.z * go.z), k = l > 1 ? 1 / l : 1, was = b.y, ox = b.x, oz = b.z, ground = !!b.on, h = tall(b), R = b.r;
  if (b.up) { b.vx = b.vz = 0; b.vy = 5; if (b.y >= b.up - 0.02) { b.y = b.up + 0.02; b.vy = 1; b.vx = b.ux * 3.4; b.vz = b.uz * 3.4; b.up = 0; b.air = 0.12; } else if ((b.ut -= dt) < 0) b.up = 0; } // over a railing, up on a table
  else {
    const v = b.sp, ex = go.x * k * v - b.vx, ez = go.z * k * v - b.vz, e = Math.sqrt(ex * ex + ez * ez), hold = ground ? (l > 0.05 ? 30 : 40) : 9, m = Math.min(1, (hold * dt) / (e || 1)); if (ground || l > 0.05) { b.vx += ex * m; b.vz += ez * m; }
    b.hop = go.jump ? 0.13 : Math.max(0, b.hop - dt); b.air = ground ? 0 : b.air + dt; if (b.hop && b.air < 0.1) { b.vy = JUMP; b.on = 0; b.air = 1; b.hop = 0; what = 'jump'; }
    b.vy = Math.max(-26, b.vy - (b.vy > 0 ? UPG : DOWNG) * dt);
  }
  if (b.tight > 0) b.tight -= dt; b.low = clamp(b.low + (go.duck || b.tight > 0 || (b.low > 0 && !w.head(b)) ? dt : -dt) * 6);
  b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; const jumped = !b.on && ground, vy = b.vy; b.on = 0;
  let high = -1e9, wall = null, tight = false, block = false; const reach = ground && !jumped ? STEP : 0.14;
  for (const s of w.near(b.x, b.y, b.z)) {
    if (s.soft || b.y > s.y1 + 0.6 || b.y + h < s.y0) continue; if (s.lid) { if (b.vy > 0) b.vy = 0; b.up = 0; b.y = Math.max(Math.min(was, b.y), Math.min(b.y, s.y0 - h)); if (b.y + h > s.y0 + 0.02) b.tight = 0.3; continue; } const [far, nx, nz] = gap(s, b.x, b.z); if (far >= R) continue;
    const e = Math.max(0, far), top = s.k === 'r' ? topAt(s, b.x - nx * e, b.z - nz * e) : s.y1, bottom = s.thin ? top - 0.3 : s.y0, old = s.k === 'r' ? Math.min(top, topAt(s, ox, oz)) : top; // old: how high a slope was where somebody comes from
    if (b.vy * dt <= Math.max(0, top - old) + 0.001 && far < R * 0.39 && was >= old - reach - 0.02) { if (top > high && (b.y <= top + 0.001 || (ground && !jumped && b.y - top < 0.42))) high = top; continue; }
    if (b.y >= top - 0.03 || b.y + h <= bottom + 0.02) continue;
    if (b.vy > 0 && was + h <= bottom + 0.14 && far < 0.22) { b.y = bottom - h; b.vy = 0; if (!(b.tight > 0)) b.up = 0; continue; }
    if (s.thin && far <= 0 && was < bottom) { // the head meets a flight of stairs from below: back to where it is higher
      if (b.vy > 0) { b.vy = 0; b.up = 0; b.y = Math.max(was, Math.min(b.y, bottom - h)); } if (b.y + h <= bottom + 0.02) continue;
      const m = (s.yb - s.ya) / (s.ax === 'x' ? s.x1 - s.x0 : s.z1 - s.z0), d = clamp((b.y + h - bottom) / m, -0.6, 0.6); tight = true; if (s.ax === 'x') { b.x += d; if (b.vx * d < 0) b.vx = 0; } else { b.z += d; if (b.vz * d < 0) b.vz = 0; } continue;
    }
    if (top <= was + reach && far > 0.1) continue; // a small step, soon under the feet
    if (far < -0.1 && (was + h <= bottom + 0.08 || gap(s, ox, oz)[0] > 0) && s.door == null) { block = true; continue; } // the floor rises and the ceiling does not: no way on
    const p = R - far; b.x += nx * p; b.z += nz * p; const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= v * nx; b.vz -= v * nz; }
    if (!wall || top < wall[0]) wall = [top, nx, nz, s];
  }
  if (high > -1e8 && b.y <= high + 0.42) { b.y = high; if (!ground && vy < -4.5) what = what || 'land'; b.vy = 0; b.on = 1; b.air = 0; b.up = 0; }
  if (block) { b.x = ox; b.z = oz; b.vx = b.vz = 0; if (ground && !jumped) { b.y = was; b.vy = 0; b.on = 1; b.air = 0; return what; } }
  else if (wall || tight) for (const s of w.near(b.x, b.y, b.z)) { // pushed out of one thing into another: back to where there was room
    if (s.soft || s.y1 <= b.y + STEP || gap(s, b.x, b.z)[0] >= R * 0.55) continue; const top = s.k === 'r' ? topAt(s, b.x, b.z) : s.y1; if (top <= b.y + STEP + 0.02 || (s.thin ? top - 0.3 : s.y0) >= b.y + h - 0.05) continue; if (gap(s, ox, oz)[0] < R * 0.55) continue;
    b.x = ox; b.z = oz; b.vx = b.vz = 0; break;
  }
  // Over a railing or up on something: in the air, towards a wall whose top is not too high.
  if (wall && !b.on && !b.up && l > 0.3 && b.vy < 4.2) { const [t, nx, nz] = wall, rise = t - b.y, into = -(go.x * nx + go.z * nz) / l; if (into > 0.55 && rise > 0.12 && rise < 1.05 && w.fits(b.x - nx * 0.6, t + 0.03, b.z - nz * 0.6, 0.2, 1.05) && w.fits(b.x, b.y + 0.4, b.z, 0.2, rise + 0.7)) { b.up = t; b.ux = -nx; b.uz = -nz; b.ut = 0.6; what = 'climb'; if (!w.fits(b.x - nx * 0.6, t + 0.03, b.z - nz * 0.6, 0.2)) b.tight = 0.45; } }
  return what;
}
export const way = (yaw, pitch) => { const c = Math.cos(pitch); return [Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c]; };

// ---------------------------------------------------------------- a cracker in the air. It bounces and lies still
export const hurl = (b, yaw, pitch) => { const v = 9.5, d = way(yaw, clamp(pitch + 0.22, -0.7, 1)); return { x: b.x + Math.sin(yaw) * 0.3, y: b.y + 1.4, z: b.z + Math.cos(yaw) * 0.3, vx: d[0] * v, vy: d[1] * v, vz: d[2] * v, rest: 0 }; };
export function fly(o, dt, w) {
  if (o.rest) return; o.vy -= 14 * dt; const l = Math.sqrt(o.vx * o.vx + o.vy * o.vy + o.vz * o.vz) * dt, d = l > 1e-6 && w.ray(o.x, o.y, o.z, (o.vx * dt) / l, (o.vy * dt) / l, (o.vz * dt) / l, l + 0.05);
  if (d) { const [nx, ny, nz] = d.n, v = o.vx * nx + o.vy * ny + o.vz * nz, k = Math.max(0, d.t - 0.05) / l; o.x += o.vx * dt * k; o.y += o.vy * dt * k; o.z += o.vz * dt * k; o.vx = (o.vx - 1.45 * v * nx) * 0.6; o.vy = (o.vy - 1.45 * v * ny) * 0.6; o.vz = (o.vz - 1.45 * v * nz) * 0.6; if (ny > 0.6 && Math.abs(o.vy) < 1.1) { o.rest = 1; o.vx = o.vy = o.vz = 0; } return; }
  o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
}

// ---------------------------------------------------------------- what takes a moment: how long, from how far
export const JOBS = { take: [0.42, 1.9], hide: [0.38, 1.9], help: [2.6, 1.9], fuse: [0.7, 1.9], valve: [1.8, 1.9], lever: [0, 1.9], hold: [0, 2], code: [0, 2], key: [0.5, 2], board: [1.2, 3] };
// What people do, one number on the line
export const ACTS = ['stand', 'search', 'hide', 'help', 'down', 'hold', 'throw', 'grab', 'sweep', 'sleep', 'freeze', 'reach', 'ride', 'shout', 'knock', 'cheer', 'rise', 'hit', 'listen', 'climb'];
export const ACT = Object.fromEntries(ACTS.map((a, i) => [a, i]));
// The ones to be afraid of. r: from how near they reach somebody, hp: what that costs
export const FOES = ['watch', 'rider', 'aunty', 'collect', 'band', 'plumber', 'sleeper', 'laundry', 'sec', 'crowd', 'hunter'], FOE = Object.fromEntries(FOES.map((a, i) => [a, i]));
