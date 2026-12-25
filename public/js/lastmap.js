// Last Alive: the arenas and how somebody moves in them. The one file for the server and the phones.
// Metres; y is up. A solid is a box or a round block and y is its top. Moving ones follow the clock of the round.
export const SPEED = 6.4, JUMP = 9, R = 0.38, TALL = 1.72;
const UP = 26, DOWN = 32, STEP = 0.4, CELL = 6;
export function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const box = (x, y, z, w, h, d, o) => ({ k: 'b', x, y, z, w, h, d, a: 0, ...o });
const disc = (x, y, z, r, h, o) => ({ k: 'c', x, y, z, r, h, a: 0, ...o });
export const HEX = 1.9;
const hexes = (n, y, first, out) => { for (let q = -n; q <= n; q++) for (let r = Math.max(-n, -q - n); r <= Math.min(n, -q + n); r++) out.push(disc(HEX * Math.sqrt(3) * (q + r / 2), y, HEX * 1.5 * r, HEX * 0.866, 0.7, { id: first++, hex: true, ring: Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) })); return first; };
const rows = (n, wide, gap, z, y = 0) => Array.from({ length: n }, (_, i) => { const per = Math.min(n, Math.floor(wide / gap)), k = Math.floor(i / per), left = Math.min(per, n - k * per); return [((i % per) - (left - 1) / 2) * gap, y, z - k * 1.7]; });
const circle = (n, r, y = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; });

// Each arena: solids, where everybody starts, how deep a fall ends, and what the game and the pictures need to know.
export const ARENAS = {
  eye(rnd, n) { // stop and go under a searchlight
    const s = [box(0, 0, 13, 42, 5, 54), box(0, 0, 61, 42, 5, 36), box(0, 0, 127, 42, 5, 90)], lamp = [0, 22, 172];
    for (const x of [-21.6, 21.6]) s.push(box(x, 7, 78, 1.2, 12, 190, { mat: 'wall' }));
    for (let z = 9, k = 0; z < 146; z += 6.6, k++) {
      if (Math.abs(z - 41.5) < 5 || Math.abs(z - 80.5) < 5) continue;
      const m = 3 + Math.floor(rnd() * 2);
      for (let i = 0; i < m; i++) { const x = -17 + ((i + 0.2 + rnd() * 0.6) * 34) / m, w = 1.8 + rnd() * 2.4; s.push(k % 4 === 3 ? box(x, 0.95, z, w + 2.4, 0.95, 0.7, { mat: 'rail' }) : box(x, 2.5 + rnd() * 0.5, z + rnd() * 2 - 1, w, 3, 0.75, { a: rnd() * 0.5 - 0.25, mat: 'slab', cover: true })); }
    }
    return { s, start: rows(n, 36, 2.6, -3), kill: -7, lamp, goal: 150, len: 140, from: -14 };
  },
  glass(rnd, n) { // three panels in each row, not all of them hold
    const s = [box(0, 0, -8, 18, 2, 17), box(0, 0, 39.6, 14, 2, 7), box(0, 0, 87, 18, 2, 14)], rowsAt = [];
    for (let r = 0; r < 14; r++) { const z = r < 7 ? 3.3 + r * 4.9 : 46.2 + (r - 7) * 4.9; rowsAt.push(z); for (let c = 0; c < 3; c++) s.push(box((c - 1) * 5, 0, z, 3.5, 0.16, 3.5, { id: r * 3 + c, mat: 'glass' })); }
    return { s, start: rows(n, 16, 1.9, -3), kill: -24, rows: rowsAt, mid: [0, 0, 39.6], goal: 80.5, len: 125, tiles: 42 };
  },
  floor(rnd, n) { // three floors, each tile holds you once
    const s = []; let id = 0; for (const y of [0, -9, -18]) id = hexes(7, y, id, s);
    return { s, start: circle(n, 13), kill: -30, tiles: id, len: 130, layers: [0, -9, -18] };
  },
  shaft(rnd, n) { // up, before the water comes
    const top = 41.4, s = [disc(0, 0, 0, 15, 3), disc(0, top + 6, 0, 4.4, top + 9, { mat: 'core' }), disc(0, top + 1.1, 0, 7.4, 0.8, { mat: 'deck' })], ways = [[], []], saves = [];
    for (const k of [0, 1]) {
      let a = k * Math.PI + 0.3, y = 0;
      for (let i = 0; i < 36; i++) {
        y += 1.15; const rest = i % 9 === 8, hard = i / 36, q = rest ? 0 : rnd(), mv = q > 0.86 - hard * 0.1 ? { r: 1.3, w: 1 + rnd() * 0.5, p: rnd() * 6 } : q > 0.68 - hard * 0.12 ? { t: 0.09, w: 0.9 + rnd() * 0.5, p: rnd() * 6 } : null, slim = !rest && !mv && q > 0.45;
        const len = rest ? 4.6 : slim ? 1.5 : 2.7, wide = rest ? 4 : slim ? 3 : 2.5, rho = 9.4;
        a += (i ? (4.05 + hard * 0.25) / rho : 0) + (rest ? 0.1 : 0);
        const o = box(Math.cos(a) * rho, y, Math.sin(a) * rho, wide, rest ? 0.7 : 0.45, len, { a: -a, th: a, rho, mat: rest ? 'deck' : mv ? 'lift' : 'step', rest, ...(mv ? { mv } : {}) });
        ways[k].push(s.length); if (rest) saves.push([o.x, y, o.z]); s.push(o); if (rest) a += 0.1;
      }
    }
    return { s, start: circle(n, 12.5), kill: -40, ways, saves, top: top + 1, len: 140, water: (t) => Math.max(-3, Math.min(top + 0.4, (t - 16) * 0.355 - 1.5)) };
  },
  mark(rnd, n) { // a freight yard: pass the mark on
    const s = [box(0, 0, 0, 52, 3, 52)], H = 26;
    for (const [x, z, w, d] of [[0, -H, 53, 1], [0, H, 53, 1], [-H, 0, 1, 53], [H, 0, 1, 53]]) s.push(box(x, 5, z, w, 8, d, { mat: 'wall' }));
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      if ((!i && !j) || rnd() < 0.18) continue;
      const turn = rnd() < 0.5, x = i * 9.6 + rnd() * 2 - 1, z = j * 9.6 + rnd() * 2 - 1, w = turn ? 2.5 : 6.1, d = turn ? 6.1 : 2.5, two = rnd() < 0.22;
      s.push(box(x, 2.6, z, w, 2.6, d, { mat: 'freight', tint: Math.floor(rnd() * 4) })); if (two) s.push(box(x, 5.2, z, w, 2.6, d, { mat: 'freight', tint: Math.floor(rnd() * 4) }));
      const e = rnd() < 0.5 ? -1 : 1; if (!two || rnd() < 0.5) s.push(box(x + (turn ? e * 2.1 : 0), 1.3, z + (turn ? 0 : e * 2.1), 1.5, 1.3, 1.5, { mat: 'crate' }));
    }
    s.push(disc(0, 1.1, 0, 3.4, 1.1, { mat: 'deck' }), disc(0, 2.2, 0, 1.8, 1.1, { mat: 'deck' }));
    return { s, start: circle(n, 6.6), kill: -9, half: H, waves: 3, wave: 22, len: 90 };
  },
  sweep(rnd, n) { // jump the arms while the floor gets smaller
    const s = []; const id = hexes(4, 0, 0, s); s.push(disc(0, 3.2, 0, 1.3, 3.2, { mat: 'core' }));
    return { s, start: circle(n, 9.5), kill: -16, tiles: id, len: 100, ring: 4, arms: (t) => arms(t) };
  },
  signs(rnd, n) { // remember the signs
    const s = []; for (let i = 0; i < 36; i++) s.push(box(((i % 6) - 2.5) * 4.5, 0, (Math.floor(i / 6) - 2.5) * 4.5, 4.36, 0.8, 4.36, { id: i, mat: 'sign' }));
    return { s, start: rows(n, 24, 3.4, 6.5), kill: -16, tiles: 36, len: 110 };
  },
  keys(rnd, n) { // a dark maze, fewer keys than people
    const N = 11, C = 5.4, s = [box(0, 0, 0, N * C + 2, 3, N * C + 2)], open = Array.from({ length: N * N }, () => [0, 0, 0, 0]), D = [[1, 0], [0, 1], [-1, 0], [0, -1]], at = (x, z) => z * N + x, ok = (x, z) => x >= 0 && z >= 0 && x < N && z < N;
    const seen = new Set([0]), stack = [[0, 0]];
    while (stack.length) { const [x, z] = stack.at(-1), go = [0, 1, 2, 3].filter((d) => ok(x + D[d][0], z + D[d][1]) && !seen.has(at(x + D[d][0], z + D[d][1]))); if (!go.length) { stack.pop(); continue; } const d = go[Math.floor(rnd() * go.length)], to = [x + D[d][0], z + D[d][1]]; open[at(x, z)][d] = open[at(...to)][(d + 2) % 4] = 1; seen.add(at(...to)); stack.push(to); }
    for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) for (const d of [0, 1]) { const X = x + D[d][0], Z = z + D[d][1], mid = (q) => q >= 4 && q <= 6; if (ok(X, Z) && (rnd() < 0.24 || (mid(x) && mid(z) && mid(X) && mid(Z)))) open[at(x, z)][d] = open[at(X, Z)][d + 2] = 1; }
    const p = (q) => (q - (N - 1) / 2) * C, wall = (x, z, w, d) => s.push(box(x, 3.4, z, w, 3.4, d, { mat: 'maze' }));
    for (let i = 0; i <= N; i++) { // walls in one line become one long wall
      for (const way of [0, 1]) for (let j = 0, from = -1; j <= N; j++) { const shut = j < N && (i === 0 || i === N || !open[way ? at(j, i - 1) : at(i - 1, j)][way]); if (shut && from < 0) from = j; if (!shut && from >= 0) { const len = (j - from) * C, c = p(0) - C / 2 + from * C + len / 2, l = p(0) - C / 2 + i * C; way ? wall(c, l, len + 0.5, 0.5) : wall(l, c, 0.5, len + 0.5); from = -1; } }
    }
    s.push(disc(0, 0.35, 0, 3, 0.35, { mat: 'deck' }));
    return { s, start: circle(n, 5.4), kill: -9, open, N, C, cell: (x, z) => at(Math.max(0, Math.min(N - 1, Math.round(x / C + (N - 1) / 2))), Math.max(0, Math.min(N - 1, Math.round(z / C + (N - 1) / 2)))), mid: (c) => [p(c % N), p(Math.floor(c / N))], len: 125 };
  },
  pull(rnd, n) { // two teams, one rope
    const s = [box(-20, 0, 0, 33, 2.4, 9), box(20, 0, 0, 33, 2.4, 9)];
    return { s, start: Array.from({ length: n }, (_, i) => pullAt(i % 2 ? 1 : -1, i >> 1, 0)), kill: -22, len: 60 };
  },
  roof(rnd, n) { // the last one: push, and mind the floor
    const s = []; const id = hexes(4, 0, 0, s);
    return { s, start: circle(n, 8), kill: -20, tiles: id, len: 135 };
  },
};
export const pullAt = (side, k, off) => [side * (4.6 + k * 1.75) + off, 0, k % 2 ? 0.62 : -0.62];
// The arms of the sweeper: angle and speed at a moment.
export function arms(t) {
  const one = (from, w, more, a) => (t < from ? null : { a: a + w * (t - from) + (more * (t - from) ** 2) / 2, w: w + more * (t - from), y: 0.5 });
  return [one(2, 0.85, 0.013, 0.8), one(26, -0.7, -0.013, 2.2), one(58, 1.15, 0.012, 4)].filter(Boolean);
}
export const WARM = { sweep: 22, signs: 22 }; // so long a fall costs nothing
export const REACH = 13.4; // length of an arm
// Did an arm just go through somebody? Then the way it throws them.
export function struck(b, t, dt) {
  const d = Math.hypot(b.x, b.z); if (b.y > 0.62 || b.y < -0.5 || d > REACH || d < 1.2) return null;
  for (const o of arms(t)) { let q = Math.atan2(b.z, b.x) - o.a; q -= Math.round(q / (Math.PI * 2)) * Math.PI * 2; if (Math.abs(q) * d < 0.42 + Math.abs(o.w) * d * dt * 0.5) { const v = Math.min(15, 6 + Math.abs(o.w) * d * 0.7) * Math.sign(o.w), n = [-b.z / d, b.x / d]; return [n[0] * v + (b.x / d) * 3, 5.5, n[1] * v + (b.z / d) * 3]; } }
  return null;
}

// ---------------------------------------------------------------- the world
export function at(s, t) { // where a solid is now
  const m = s.mv; if (!m) return [s.x, s.y, s.z, s.a];
  const q = Math.sin(t * m.w + m.p); if (m.t) { const a = s.th + q * m.t * 1.6; return [Math.cos(a) * s.rho, s.y, Math.sin(a) * s.rho, -a]; }
  return [Math.cos(s.th) * (s.rho + q * m.r), s.y, Math.sin(s.th) * (s.rho + q * m.r), s.a];
}
export class World {
  constructor(key, seed, n) {
    Object.assign(this, ARENAS[key](dice(seed), n)); this.key = key; this.t = 0; this.gone = new Uint8Array(this.tiles || 0); this.grid = new Map(); this.moving = [];
    this.byId = []; this.s.forEach((s, i) => {
      if (s.id != null) this.byId[s.id] = i;
      if (s.mv) return this.moving.push(i);
      const q = (s.k === 'c' ? s.r : s.a ? Math.hypot(s.w, s.d) / 2 : 0) + 1, w = q > 1 ? q : s.w / 2 + 1, d = q > 1 ? q : s.d / 2 + 1;
      for (let x = Math.floor((s.x - w) / CELL); x <= Math.floor((s.x + w) / CELL); x++) for (let z = Math.floor((s.z - d) / CELL); z <= Math.floor((s.z + d) / CELL); z++) { const k = x * 4096 + z; this.grid.has(k) ? this.grid.get(k).push(i) : this.grid.set(k, [i]); }
    });
  }
  near(x, z) { const a = this.grid.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || []; return this.moving.length ? a.concat(this.moving) : a; }
  // How far a point is from a solid, seen from above: negative inside, with the way out.
  gap(i, x, z) {
    const s = this.s[i], [cx, , cz, a] = at(s, this.t); let dx = x - cx, dz = z - cz;
    if (s.k === 'c') { const l = Math.hypot(dx, dz) || 1e-6; return [l - s.r, dx / l, dz / l]; }
    const c = Math.cos(a), n = Math.sin(a), lx = dx * c - dz * n, lz = dx * n + dz * c, ox = Math.abs(lx) - s.w / 2, oz = Math.abs(lz) - s.d / 2; let nx, nz, l;
    if (ox <= 0 && oz <= 0) { l = Math.max(ox, oz); nx = ox > oz ? Math.sign(lx) || 1 : 0; nz = ox > oz ? 0 : Math.sign(lz) || 1; } else { const ex = Math.max(ox, 0) * Math.sign(lx), ez = Math.max(oz, 0) * Math.sign(lz); l = Math.hypot(ex, ez); nx = ex / l; nz = ez / l; }
    return [l, nx * c + nz * n, -nx * n + nz * c];
  }
  has(s) { return s.id == null || !this.gone[s.id]; }
  // The highest solid under a point: [height, number] or null.
  under(x, y, z, r = 0.05) { let best = null; for (const i of this.near(x, z)) { const s = this.s[i]; if (s.y <= y + 0.05 && (!best || s.y > best[0]) && this.has(s) && this.gap(i, x, z)[0] < r) best = [s.y, i]; } return best; }
  // Is there a wall between two points? Only for boxes that stand still.
  blocked(a, b, only) {
    for (const s of this.s) {
      if (s.k !== 'b' || s.mv || (only ? !s[only] : s.mat !== 'maze' && s.mat !== 'wall' && s.mat !== 'freight')) continue;
      const c = Math.cos(s.a), n = Math.sin(s.a), L = (p) => { const x = p[0] - s.x, z = p[2] - s.z; return [x * c - z * n, p[1] - (s.y - s.h / 2), x * n + z * c]; }, p = L(a), q = L(b), half = [s.w / 2, s.h / 2, s.d / 2]; let lo = 0, hi = 1;
      for (let k = 0; k < 3 && lo <= hi; k++) { const d = q[k] - p[k]; if (Math.abs(d) < 1e-9) { if (Math.abs(p[k]) > half[k]) lo = 2; continue; } const u = (-half[k] - p[k]) / d, v = (half[k] - p[k]) / d; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v)); }
      if (lo <= hi) return lo || 1e-6;
    }
    return 0;
  }
}
export const body = (x, y, z) => ({ x, y, z, vx: 0, vy: 0, vz: 0, on: -1, air: 0, hop: 0, stun: 0 });
// One small step in time. go = { x, z, jump }: the way somebody wants to go, at most 1 long. Returns 'jump' or 'land' or nothing.
export function step(b, go, dt, w) {
  let what = '';
  if (b.on >= 0) { const s = w.s[b.on]; if (s.mv) { const p = at(s, w.t - dt), q = at(s, w.t), t = q[3] - p[3], dx = b.x - p[0], dz = b.z - p[2], c = Math.cos(t), n = Math.sin(t); b.x = q[0] + dx * c + dz * n; b.z = q[2] - dx * n + dz * c; b.y += q[1] - p[1]; } }
  b.stun = Math.max(0, b.stun - dt);
  const l = Math.hypot(go.x, go.z), k = l > 1 ? 1 / l : 1, hold = b.on >= 0 ? (b.stun ? 9 : l > 0.05 ? 52 : 60) : b.stun ? 2.5 : 24, v = SPEED * (b.sp || 1), tx = go.x * k * v, tz = go.z * k * v, ex = tx - b.vx, ez = tz - b.vz, e = Math.hypot(ex, ez), m = Math.min(1, (hold * dt) / (e || 1));
  b.vx += ex * m; b.vz += ez * m;
  b.hop = go.jump ? 0.14 : Math.max(0, b.hop - dt); b.air = b.on >= 0 ? 0 : b.air + dt;
  if (b.hop && b.air < 0.11 && !b.stun) { b.vy = JUMP; b.on = -1; b.air = 1; b.hop = 0; what = 'jump'; }
  const was = b.y, ground = b.on >= 0;
  b.vy -= (b.vy > 0 ? UP : DOWN) * dt; if (b.vy < -38) b.vy = -38;
  b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; b.on = -1;
  let floor = -1, high = -1e9;
  for (const i of w.near(b.x, b.z)) {
    const s = w.s[i]; if (!w.has(s) || b.y > s.y + 0.5 || b.y + TALL < s.y - s.h) continue;
    const [far, nx, nz] = w.gap(i, b.x, b.z); if (far >= R) continue;
    if (b.vy <= 0 && was >= s.y - (ground ? STEP : 0.12) && far < 0.26) { if (b.y <= s.y + (ground ? 0.12 : 0) && s.y > high) { high = s.y; floor = i; } continue; }
    if (b.y >= s.y - 0.02) continue;
    if (b.vy > 0 && was + TALL <= s.y - s.h + 0.05 && far < 0.2) { b.y = s.y - s.h - TALL; b.vy = 0; continue; }
    if (b.y + TALL > s.y - s.h && b.y < s.y - 0.02) { const p = R - far; b.x += nx * p; b.z += nz * p; const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= v * nx; b.vz -= v * nz; } }
  }
  if (floor >= 0) { b.y = high; if (!ground && b.vy < -5) what = what || 'land'; b.vy = 0; b.on = floor; b.air = 0; }
  return what;
}
