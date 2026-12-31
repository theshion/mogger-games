// Paint Job: ways through the museum for visitors and computer players. A grid of half a metre in three layers: ground floor, stairs, upper floor.
import { S, BOX, ROOMS, DOORS, roomAt } from '../../public/js/gallery/map.js';
import { World, topAt, lowAt, gap, TALL } from '../../public/js/gallery/play.js';

const C = 0.5, NX = Math.ceil((BOX.x1 - BOX.x0) / C), NZ = Math.ceil((BOX.z1 - BOX.z0) / C), L = NX * NZ, ALL = L * 3;
export let H = null, ROOM_ = null, DOOR_ = null, NEAR = null; // how high the floor is (NaN: nobody can stand there), which room it is, which door it lies in (0: none), how close the walls are
export const px = (n) => BOX.x0 + (Math.floor((n % L) / NZ) + 0.5) * C, pz = (n) => BOX.z0 + ((n % L) % NZ + 0.5) * C, py = (n) => H[n];
export const roomOf = (n) => ROOMS[ROOM_[n]], doorOf = (n) => DOOR_[n] - 1;
let G, SEEN, PREV, DONE, turn = 0;
export function build() {
  if (H) return; const W = new World(), h = new Float32Array(ALL).fill(NaN), rm = new Uint8Array(ALL), dr = new Uint8Array(ALL), nr = new Uint8Array(ALL);
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    const x = BOX.x0 + (i + 0.5) * C, z = BOX.z0 + (j + 0.5) * C, near = W.near(x, z), on = near.filter((s) => gap(s, x, z)[0] <= 0), tops = on.map((s) => topAt(s, x, z));
    for (const y of tops) { if (y < -0.1 || on.some((s) => topAt(s, x, z) > y + 0.02 && lowAt(s, x, z) < y + TALL - 0.05)) continue; const l = y < 0.3 ? 0 : y < 5.3 ? 1 : y < 5.7 ? 2 : -1, n = l * L + i * NZ + j; if (l < 0 || (l === 1 && !on.some((s) => s.k === 'r' && Math.abs(topAt(s, x, z) - y) < 0.01))) continue; if (!W.fits(x, y + 0.34, z, 0.36, TALL - 0.36) || h[n] > y) continue; h[n] = y; rm[n] = roomAt(x, y, z).i; }
  }
  for (const d of DOORS) if (d.kind !== 'stall') for (let l = d.y ? 2 : 0, i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const x = BOX.x0 + (i + 0.5) * C, z = BOX.z0 + (j + 0.5) * C, u = d.way === 'x' ? x : z, v = d.way === 'x' ? z : x; if (u > d.a && u < d.b && Math.abs(v - d.at) < 0.36) dr[l * L + i * NZ + j] = d.i + 1; }
  H = h; ROOM_ = rm; DOOR_ = dr; NEAR = nr; for (let n = 0; n < ALL; n++) { if (h[n] !== h[n]) continue; let c = 0; for (let k = 0; k < 8; k++) if (next(n, k) < 0) c++; nr[n] = c; }
  for (let z = -27; z < -21; z += C) { const a = at(44.75, 5.6, z), b = at(49.25, 0, z); if (a >= 0 && b >= 0) JUMP.set(a, b); } // off the balcony, by parachute
  G = new Float32Array(ALL); SEEN = new Int32Array(ALL); PREV = new Int32Array(ALL); DONE = new Int32Array(ALL);
}
const JUMP = new Map();
const DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1];
// The cell next to this one in one of eight directions, on whatever layer the floor goes on there. -1: a wall
export function next(n, k) {
  const l = Math.floor(n / L), i = Math.floor((n % L) / NZ), j = (n % L) % NZ, a = i + DI[k], b = j + DJ[k]; if (a < 0 || b < 0 || a >= NX || b >= NZ) return -1; const y = H[n], c = a * NZ + b;
  for (const q of l === 1 ? [1, 0, 2] : [l, 1]) { const m = q * L + c; if (Math.abs(H[m] - y) < 0.46) { if (k > 3 && (next(n, DI[k] > 0 ? 0 : 1) < 0 || next(n, DJ[k] > 0 ? 2 : 3) < 0)) return -1; return m; } } return -1; // not around a corner
}
export const at = (x, y, z) => { const i = Math.floor((x - BOX.x0) / C), j = Math.floor((z - BOX.z0) / C); if (i < 0 || j < 0 || i >= NX || j >= NZ) return -1; const c = i * NZ + j; let best = -1, d = 0.9; for (let l = 0; l < 3; l++) { const q = Math.abs(H[l * L + c] - y); if (q < d) { d = q; best = l * L + c; } } return best; };
export function node(x, y, z, far = 4) { // the place nearest to a point on the same floor
  build(); const o = at(x, y, z); if (o >= 0) return o; let best = -1, d = 1e9; for (let r = 1; r <= far * 2 && best < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const m = at(x + a * C, y, z + b * C); if (m < 0) continue; const q = Math.hypot(px(m) - x, pz(m) - z); if (q < d) { d = q; best = m; } } return best;
}
const hf = [], hn = [];
function push(n, f) { let i = hf.length; while (i) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hf[i] = hf[p]; hn[i] = hn[p]; i = p; } hf[i] = f; hn[i] = n; }
function pop() { const t = hn[0], f = hf.pop(), n = hn.pop(), l = hf.length; if (l) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= l) break; if (c + 1 < l && hf[c + 1] < hf[c]) c++; if (f <= hf[c]) break; hf[i] = hf[c]; hn[i] = hn[c]; i = c; } hf[i] = f; hn[i] = n; } return t; }
// The way from one place to another. cost(n): what it costs to pass there in addition, or -1 when nobody gets through. Returns a list of places, or null
export const stats = { calls: 0, pops: 0 };
export function path(a, b, cost = null, limit = 150000) {
  build(); stats.calls++; if (a < 0 || b < 0) return null; if (++turn > 2e9) { SEEN.fill(0); DONE.fill(0); turn = 1; } hf.length = hn.length = 0; G[a] = 0; SEEN[a] = turn; PREV[a] = -1; push(a, 0); const bx = px(b), by = H[b], bz = pz(b);
  while (hf.length && limit-- > 0) {
    const n = pop(); if (DONE[n] === turn) continue; DONE[n] = turn; stats.pops++; if (n === b) { const p = []; for (let q = b; q >= 0; q = PREV[q]) p.push(q); return p.reverse(); }
    for (let k = 0; k < 9; k++) { const m = k < 8 ? next(n, k) : JUMP.get(n) ?? -1; if (m < 0 || DONE[m] === turn) continue; const more = cost ? cost(m) : 0; if (more < 0) continue; const c = G[n] + (k > 7 ? 5 : k > 3 ? 0.707 : 0.5) + NEAR[m] * 0.07 + more; if (SEEN[m] === turn && c >= G[m]) continue; SEEN[m] = turn; G[m] = c; PREV[m] = n; push(m, c + Math.hypot(px(m) - bx, (H[m] - by) * 1.6, pz(m) - bz) * 1.12); }
  } return null;
}
// Can one walk straight from here to there?
export function straight(x, y, z, n) { const dx = px(n) - x, dz = pz(n) - z, l = Math.hypot(dx, dz), k = Math.ceil(l / 0.24); let h = y; for (let q = 1; q <= k; q++) { const m = at(x + (dx * q) / k, h, z + (dz * q) / k); if (m < 0 || NEAR[m] > 5) return false; h = H[m]; } return Math.abs(h - H[n]) < 0.5; }
// The corners of a way: only the places where one has to turn. gates: these stay in, so that nobody forgets a door.
export function corners(p) {
  const out = []; let i = 0; while (i < p.length - 1) { let k = i + 1; for (let step = Math.min(p.length - 1 - i, 44); step > 1; step = Math.floor(step * 0.6)) if (straight(px(p[i]), H[p[i]], pz(p[i]), p[i + step])) { k = i + step; break; } if (k > i + 1) for (let q = i + 1; q < k; q++) if (DOOR_[p[q]] || JUMP.has(p[q])) { k = q; break; } out.push(p[k]); i = k; } return out;
}
export const jumps = (n) => JUMP.has(n);
export const length = (p) => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(px(p[i]) - px(p[i - 1]), pz(p[i]) - pz(p[i - 1])); return l; };
