// No Respawn: the ways through the city for the computer players. Worked out once from the map, with the same physics as everybody.
import { HALF, S, STARTS } from '../../public/js/respawn/map.js';
import { World, topAt, gap, TALL } from '../../public/js/respawn/play.js';

const N = HALF * 2, W = new World();
export let X, Y, Z, FROM, TO, COST, KIND, count = 0; // nodes, and edges from FROM[i] to FROM[i + 1]. KIND: 0 walk, 1 jump over or up, 2 drop
const cells = []; // cell -> its nodes, lowest first
export function build() {
  if (count) return count;
  const xs = [], ys = [], zs = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = i - HALF + 0.5, z = j - HALF + 0.5, tops = [];
    for (const s of W.near(x, z)) if (!s.end && gap(s, x, z)[0] <= 0) tops.push(topAt(s, x, z));
    tops.sort((a, b) => a - b); const own = []; let last = -99;
    for (const y of tops) { if (y - last < 0.3) { if (own.length && W.fits(x, y + 0.01, z, 0.3) && y > last) { ys[own.at(-1)] = y; last = y; } continue; } if (!W.fits(x, y + 0.01, z, 0.3)) continue; own.push(xs.length); xs.push(x); ys.push(y); zs.push(z); last = y; }
    cells.push(own);
  }
  const n = xs.length, out = Array.from({ length: n }, () => []);
  const line = (a, b, y) => { for (const q of [0.25, 0.5, 0.75]) { const x = xs[a] + (xs[b] - xs[a]) * q, z = zs[a] + (zs[b] - zs[a]) * q; if (!W.fits(x, y, z, 0.24)) return false; } return true; };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (const a of cells[i * N + j]) for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
    if ((!di && !dj) || i + di < 0 || j + dj < 0 || i + di >= N || j + dj >= N) continue; const d = Math.hypot(di, dj);
    for (const b of cells[(i + di) * N + j + dj]) {
      const up = ys[b] - ys[a];
      if (Math.abs(up) <= 1.05) { // the same floor, or a slope
        const steep = Math.abs(up) > 0.5; const mid = W.floor((xs[a] + xs[b]) / 2, Math.max(ys[a], ys[b]), (zs[a] + zs[b]) / 2, 0.2);
        if (mid && Math.abs(mid.y - (ys[a] + ys[b]) / 2) < 0.34 && (!steep || mid.s.k === 'r') && line(a, b, Math.max(ys[a], ys[b]) + (steep ? 0.3 : 0.06))) { out[a].push([b, d * (1 + Math.max(0, up) * 0.4), 0]); continue; }
      }
      if (d > 1) continue; // over and down only straight on
      if (up > -1 && up < 1.62 && line(a, b, Math.max(ys[a], ys[b]) + 0.06)) out[a].push([b, up > 0.46 ? 3.2 + up : 2.2, up > 0.46 ? 1 : 0]);
      else if (up <= -0.46 && up > -4.6 && line(a, b, ys[a] + 0.06)) out[a].push([b, 1.6 - up * 0.35, 2]);
      else if (Math.abs(up) < 0.5) { const top = Math.max(ys[a], ys[b]); if (line(a, b, top + 1.2) && W.fits((xs[a] + xs[b]) / 2, top + 1.2, (zs[a] + zs[b]) / 2, 0.24, 1.3)) out[a].push([b, 4, 1]); } // a low wall between
    }
  }
  // Only what somebody can reach from a start, and leave again.
  const spread = (next, from) => { const seen = new Uint8Array(n), q = [...from]; for (const s of q) seen[s] = 1; for (let k = 0; k < q.length; k++) for (const e of next[q[k]]) { const b = e[0] ?? e; if (!seen[b]) { seen[b] = 1; q.push(b); } } return seen; };
  const back = Array.from({ length: n }, () => []); out.forEach((l, a) => l.forEach(([b]) => back[b].push(a)));
  const start = [at0(xs, ys, zs, 0, 0, 33)], there = spread(out, start), home = spread(back, start), id = new Int32Array(n).fill(-1); count = 0; for (let i = 0; i < n; i++) if (there[i] && home[i]) id[i] = count++;
  traps = []; for (let i = 0; i < n; i++) if (there[i] && !home[i]) traps.push([xs[i], ys[i], zs[i]]);
  X = new Float32Array(count); Y = new Float32Array(count); Z = new Float32Array(count); FROM = new Int32Array(count + 1); const to = [], cost = [], kind = [];
  for (let i = 0; i < n; i++) { const a = id[i]; if (a < 0) continue; X[a] = xs[i]; Y[a] = ys[i]; Z[a] = zs[i]; FROM[a] = to.length; for (const [b, c, k] of out[i]) if (id[b] >= 0) { to.push(id[b]); cost.push(c); kind.push(k); } } FROM[count] = to.length;
  TO = Int32Array.from(to); COST = Float32Array.from(cost); KIND = Uint8Array.from(kind); cells.forEach((c, i) => { cells[i] = c.map((q) => id[q]).filter((q) => q >= 0); });
  // Walls close by cost a little, so that nobody scrapes along them.
  for (let a = 0; a < count; a++) if (FROM[a + 1] - FROM[a] < 8) for (let e = FROM[a]; e < FROM[a + 1]; e++) COST[e] += 0.25;
  G = new Float32Array(count); SEEN = new Int32Array(count); PREV = new Int32Array(count); DONE = new Int32Array(count); return count;
}
export let traps = [];
function at0(xs, ys, zs, x, y, z) { let b = 0, d = 1e9; for (let i = 0; i < xs.length; i++) { const q = Math.hypot(xs[i] - x, ys[i] - y, zs[i] - z); if (q < d) { d = q; b = i; } } return b; }
let G, SEEN, PREV, DONE, turn = 0;
// The node nearest to a point, on the same floor if there is one.
export function node(x, y, z) {
  const i = Math.floor(x + HALF), j = Math.floor(z + HALF); let best = -1, d = 1e9;
  for (let r = 0; r <= 4 && best < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r || i + a < 0 || j + b < 0 || i + a >= N || j + b >= N) continue; for (const n of cells[(i + a) * N + j + b]) { const q = Math.hypot(X[n] - x, Z[n] - z) + Math.abs(Y[n] - y) * 3; if (q < d && Math.abs(Y[n] - y) < 2.4) { d = q; best = n; } } }
  return best;
}
const heap = [];
// The way from one node to another as a list of nodes. shy(n): extra cost of a place, for example outside the storm wall.
export function path(a, b, shy = null, limit = 90000) {
  if (a < 0 || b < 0) return null; turn++; heap.length = 0; G[a] = 0; SEEN[a] = turn; PREV[a] = -1; push(a, 0); const h = (n) => Math.hypot(X[n] - X[b], Z[n] - Z[b], (Y[n] - Y[b]) * 1.2);
  while (heap.length && limit-- > 0) {
    const n = pop(); if (DONE[n] === turn) continue; DONE[n] = turn; if (n === b) { const p = []; for (let q = b; q >= 0; q = PREV[q]) p.push(q); return p.reverse(); }
    for (let e = FROM[n]; e < FROM[n + 1]; e++) { const m = TO[e]; if (DONE[m] === turn) continue; const c = G[n] + COST[e] + (shy ? shy(m) : 0); if (SEEN[m] === turn && c >= G[m]) continue; SEEN[m] = turn; G[m] = c; PREV[m] = n; push(m, c + h(m)); }
  }
  return null;
}
function push(n, f) { let i = heap.length; heap.push([f, n]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }
function pop() { const t = heap[0][1], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return t; }
// How the edge between two nodes of a path is taken.
export function kind(a, b) { for (let e = FROM[a]; e < FROM[a + 1]; e++) if (TO[e] === b) return KIND[e]; return 0; }
export function around(x, z, r, rnd, y = null, tries = 30) { // some node near a point
  for (let k = 0; k < tries; k++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r, i = Math.floor(x + Math.cos(a) * d + HALF), j = Math.floor(z + Math.sin(a) * d + HALF); if (!(i >= 0 && j >= 0 && i < N && j < N)) continue; const c = cells[i * N + j]; if (c?.length) { const n = c[Math.floor(rnd() * c.length)]; if (y == null || Math.abs(Y[n] - y) < 3) return n; } }
  return -1;
}
