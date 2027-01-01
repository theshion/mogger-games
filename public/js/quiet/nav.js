// Quiet Hours: the floor of a room in squares of 25 cm, who can stand where, and the way from one place to another. The generator proves with it that every door can be reached; zombies and computer players walk by it.
import { topAt, DX, DZ, H, clamp } from './play.js';
const C = 0.25, FAR = 65000, N8 = [[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7]];
export class Floor {
  constructor(r, solids) { // r: a room, solids: everything in it
    this.r = r; this.nx = (r.x1 - r.x0) * 4; this.nz = (r.z1 - r.z0) * 4; const n = this.nx * this.nz; this.h = new Float32Array(n); this.ok = new Uint8Array(n); this.wide = new Uint8Array(n); this.wet = r.water || 0; this.fields = new Map(); const { nx, nz, h } = this, y = r.y;
    const span = (s, m, fn) => { const x0 = Math.max(0, Math.floor((s.x0 - m - r.x0) / C)), x1 = Math.min(nx - 1, Math.floor((s.x1 + m - r.x0) / C)), z0 = Math.max(0, Math.floor((s.z0 - m - r.z0) / C)), z1 = Math.min(nz - 1, Math.floor((s.z1 + m - r.z0) / C)); for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) fn(j * nx + i, r.x0 + (i + 0.5) * C, r.z0 + (j + 0.5) * C); };
    for (const s of solids) if (s.walk) span(s, 0, (k, x, z) => { if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) return; const t = topAt(s, x, z) - y; if (t < 1.2 && t > h[k]) h[k] = t; });
    this.ok.fill(1); this.wide.fill(1);
    const far2 = (s, x, z) => { if (s.k === 'c') { const dx = x - s.x, dz = z - s.z, l = Math.sqrt(dx * dx + dz * dz) - s.r; return l <= 0 ? 0 : l * l; } const ex = x < s.x0 ? s.x0 - x : x > s.x1 ? x - s.x1 : 0, ez = z < s.z0 ? s.z0 - z : z > s.z1 ? z - s.z1 : 0; return ex * ex + ez * ez; };
    for (const s of solids) { if (s.walk || s.soft) continue; span(s, 0.5, (k, x, z) => { const q = far2(s, x, z); if (q >= 0.25) return; if (s.y1 <= y + h[k] + 0.42 || s.y0 >= y + h[k] + 1.6) return; this.wide[k] = 0; if (q < 0.0961) this.ok[k] = 0; }); }
  }
  cell(x, z) { const i = Math.floor((x - this.r.x0) / C), j = Math.floor((z - this.r.z0) / C); return Math.max(0, Math.min(this.nz - 1, j)) * this.nx + Math.max(0, Math.min(this.nx - 1, i)); }
  at(k) { return [this.r.x0 + ((k % this.nx) + 0.5) * C, this.r.z0 + (Math.floor(k / this.nx) + 0.5) * C]; }
  // The nearest square somebody can stand on
  free(x, z, far = 6) { const c = this.cell(x, z); if (this.ok[c]) return c; const i = c % this.nx, j = Math.floor(c / this.nx); let best = -1, d = 1e9; for (let v = -far; v <= far; v++) for (let u = -far; u <= far; u++) { const a = i + u, b = j + v; if (a < 0 || b < 0 || a >= this.nx || b >= this.nz) continue; const k = b * this.nx + a, q = u * u + v * v; if (q < d && this.ok[k]) { d = q; best = k; } } return best; }
  // How far every square is from one place. wide: only where there is a lot of room
  spread(from, wide = false) {
    const { nx, nz, h } = this, ok = wide ? this.wide : this.ok, d = new Uint16Array(nx * nz).fill(FAR); let q = [from], next = [], far = []; d[from] = 0; const wait = new Map(); let cost = 0; wait.set(0, [from]); let left = 1;
    while (left > 0) { const l = wait.get(cost); if (l) { wait.delete(cost); for (const k of l) { left--; if (d[k] !== cost) continue; const i = k % nx, j = (k / nx) | 0; for (const [u, v, c] of N8) { const a = i + u, b = j + v; if (a < 0 || b < 0 || a >= nx || b >= nz) continue; const m = b * nx + a; if (!ok[m] || Math.abs(h[m] - h[k]) > 0.42) continue; if (u && v && (!ok[j * nx + a] || !ok[b * nx + i])) continue; const e = cost + (this.wet && h[m] < this.wet ? c * 3 : c); if (e < d[m]) { d[m] = e; const w = wait.get(e); w ? w.push(m) : wait.set(e, [m]); left++; } } } } cost++; }
    return d;
  }
  field(x, z) { const c = this.free(x, z); if (c < 0) return null; let f = this.fields.get(c); if (!f) { if (this.fields.size > 24) this.fields.delete(this.fields.keys().next().value); this.fields.set(c, (f = this.spread(c))); } return f; }
  // Is the straight way free? Looked up square by square
  clear(x0, z0, x1, z1) { const dx = x1 - x0, dz = z1 - z0, l = Math.sqrt(dx * dx + dz * dz), n = Math.ceil(l / 0.12); let p = this.cell(x0, z0); for (let i = 1; i <= n; i++) { const k = this.cell(x0 + (dx * i) / n, z0 + (dz * i) / n); if (k !== p && (!this.ok[k] || Math.abs(this.h[k] - this.h[p]) > 0.42)) return false; p = k; } return true; }
  // The next place to walk to, on the way to (tx, tz). As far ahead as the straight way is free
  next(x, z, tx, tz) { if (this.clear(x, z, tx, tz)) return [tx, tz]; const f = this.field(tx, tz); if (!f) return null; let k = this.free(x, z); if (k < 0 || f[k] === FAR) return null; let best = null; for (let n = 0; n < 40 && f[k] > 0; n++) { const i = k % this.nx, j = (k / this.nx) | 0; let m = k; for (const [u, v] of N8) { const a = i + u, b = j + v; if (a < 0 || b < 0 || a >= this.nx || b >= this.nz) continue; const q = b * this.nx + a; if (f[q] < f[m] && (!u || !v || (this.ok[j * this.nx + a] && this.ok[b * this.nx + i]))) m = q; } if (m === k) break; k = m; const [px, pz] = this.at(k); if (this.clear(x, z, px, pz)) best = [px, pz]; else if (best) break; else { best = [px, pz]; break; } } return best || [tx, tz]; }
  far(x, z, tx, tz) { const f = this.field(tx, tz), k = this.free(x, z); return !f || k < 0 || f[k] === FAR ? 999 : f[k] * 0.05; }
}
export { FAR, C as SQUARE };
// A place on the inner side of a door: how far in from its middle
export const inside = (d, room, far = 0.6) => { const s = room.i < d.i ? -1 : 1; return [d.x + DX[d.q] * far * s, d.z + DZ[d.q] * far * s]; };
// On the stairs: the corners of the way up, from the door below to the door above
export const stairs = (r) => r.climb;
export const level = (y) => Math.round(y / H);

// ---------------------------------------------------------------- the middle of a room, and the way through several of them
export const mid = (R) => { const n = R.nav.free((R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2, 18); return n < 0 ? [(R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2] : R.nav.at(n); };
// The way through the rooms a to b from door to door, as a line with its length: for the scooter and for the crowd
export function line(T, a, b) {
  const P = [], add = (x, z, i) => { const p = P[P.length - 1], l = p ? Math.hypot(x - p[0], z - p[1]) : 0; if (p && l < 0.05) return; P.push([x, z, i, (p ? p[3] : 0) + l]); };
  for (let i = a; i <= b; i++) { const R = T.rooms[i]; if (!R || R.k === 'land') continue; const s = T.doors[i] ? inside(T.doors[i], R, 0.55) : mid(R), D = T.doors[i + 1], e = D ? inside(D, R, 0.55) : mid(R); if (T.doors[i] && i > a) add(T.doors[i].x, T.doors[i].z, i); add(...s, i); let [x, z] = s; for (let n = 0; n < 60 && Math.hypot(x - e[0], z - e[1]) > 0.1; n++) { const p = R.nav.next(x, z, ...e); if (!p || Math.hypot(p[0] - x, p[1] - z) < 0.01) break; [x, z] = p; add(x, z, i); } add(...e, i); } return P;
}
export const along = (P, s) => { let n = 1; while (n < P.length - 1 && P[n][3] < s) n++; const a = P[n - 1], b = P[n] || a, t = clamp((s - a[3]) / (b[3] - a[3] || 1)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, t < 0.5 ? a[2] : b[2], Math.atan2(b[0] - a[0], b[1] - a[1])]; };
