// Act Natural: the ways through the film lot for the computer players. Worked out once from the walls and floors; the things of a round come on top of it.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { HALF } from '../../public/js/act/map.js';
import { World, topAt, lowAt, gap, TALL } from '../../public/js/act/play.js';

const N = HALF * 2, KNEE = 0.45;
export let X, Y, Z, CELL, FROM, TO, COST, KIND, count = 0; // nodes sorted by cell: cell k has the nodes CELL[k] to CELL[k + 1], node i the edges FROM[i] to FROM[i + 1]. KIND: 0 walk, 1 jump over or up, 2 drop
export let traps = []; // where somebody could get in but never out again

// It takes a few seconds, so a running server lets a helper do it on the side. If the ways are needed before that is done, build() works them out at once.
let helper = null;
export function warm() {
  if (count || helper) return; helper = new Worker(new URL(import.meta.url), { workerData: { ways: 1 } }); helper.unref();
  helper.once('message', (m) => { if (!count) take(m); helper = null; }); helper.once('error', () => { helper = null; });
}
function take(m) { ({ X, Y, Z, CELL, FROM, TO, COST, KIND, traps } = m); count = X.length; G = new Float32Array(count); SEEN = new Int32Array(count); PREV = new Int32Array(count); DONE = new Int32Array(count); return count; }
export const build = () => count || take(work());

function work() {
  const W = new World(), xs = [], ys = [], zs = [], cell = new Int32Array(N * N + 1);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = i - HALF + 0.5, z = j - HALF + 0.5, tops = [], full = []; cell[i * N + j] = xs.length;
    for (const s of W.near(x, z)) if (gap(s, x, z)[0] <= 0) { const t = topAt(s, x, z); tops.push(t); full.push([lowAt(s, x, z), t]); }
    tops.sort((a, b) => a - b); let last = -99, own = false;
    for (const y of tops) { if (full.some(([l, t]) => t > y + 0.02 && l < y + TALL - 0.2)) continue; const free = W.fits(x, y + KNEE, z, 0.3, TALL - KNEE); if (!free) continue; if (y - last < 0.3) { if (own && y > last) { ys[ys.length - 1] = y; last = y; } continue; } own = true; xs.push(x); ys.push(y); zs.push(z); last = y; } // a low step beside somebody is no wall
  }
  const n = cell[N * N] = xs.length, from = new Int32Array(n + 1); let m = 0, to = new Int32Array(n * 9), cost = new Float32Array(n * 9), kind = new Uint8Array(n * 9);
  const add = (b, c, k) => { if (m === to.length) { const more = (A) => { const q = new A.constructor(m * 2); q.set(A); return q; }; to = more(to); cost = more(cost); kind = more(kind); } to[m] = b; cost[m] = c; kind[m++] = k; };
  const line = (a, b, y, knee = 0) => { for (const q of [0.25, 0.5, 0.75]) { const x = xs[a] + (xs[b] - xs[a]) * q, z = zs[a] + (zs[b] - zs[a]) * q; if (!W.fits(x, y + knee, z, 0.24, TALL - knee)) return false; } return true; };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let a = cell[i * N + j]; a < cell[i * N + j + 1]; a++) { from[a] = m; for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
    if ((!di && !dj) || i + di < 0 || j + dj < 0 || i + di >= N || j + dj >= N) continue; const d = Math.hypot(di, dj), k = (i + di) * N + j + dj;
    for (let b = cell[k]; b < cell[k + 1]; b++) {
      const up = ys[b] - ys[a];
      if (Math.abs(up) <= 1.05) { // the same floor, or a slope
        const steep = Math.abs(up) > 0.5, mid = W.floor((xs[a] + xs[b]) / 2, Math.max(ys[a], ys[b]), (zs[a] + zs[b]) / 2, 0.2);
        if (mid && Math.abs(mid.y - (ys[a] + ys[b]) / 2) < 0.34 && (!steep || mid.s.k === 'r') && line(a, b, Math.max(ys[a], ys[b]) + (steep ? 0.3 : 0.06), steep ? 0 : 0.38)) { add(b, d * (1 + Math.max(0, up) * 0.4), 0); continue; }
      }
      if (d > 1) continue; // over and down only straight on
      if (up > -1 && up < 1.62 && line(a, b, Math.max(ys[a], ys[b]) + 0.06)) add(b, up > 0.46 ? 3.2 + up : 2.2, up > 0.46 ? 1 : 0);
      else if (up <= -0.46 && up > -10.5 && line(a, b, ys[a] + 0.06)) add(b, 1.6 - up * 0.35 + Math.max(0, -4 - up) * 0.9, 2); // nobody gets hurt by a fall, but from high up it is the last choice
      else if (Math.abs(up) < 0.5) { const top = Math.max(ys[a], ys[b]); if (line(a, b, top + 1.2) && W.fits((xs[a] + xs[b]) / 2, top + 1.2, (zs[a] + zs[b]) / 2, 0.24, 1.3)) add(b, 4, 1); } // a low wall between
    } } }
  from[n] = m;
  // Only what somebody can reach from the middle of the lot, and leave again.
  const rf = new Int32Array(n + 1), rt = new Int32Array(m); for (let e = 0; e < m; e++) rf[to[e] + 1]++; for (let i = 0; i < n; i++) rf[i + 1] += rf[i]; { const at = rf.slice(); for (let a = 0; a < n; a++) for (let e = from[a]; e < from[a + 1]; e++) rt[at[to[e]]++] = a; }
  let first = 0, d0 = 1e9; for (let i = 0; i < n; i++) { const q = Math.hypot(xs[i], ys[i], zs[i]); if (q < d0) { d0 = q; first = i; } }
  const spread = (F, T) => { const seen = new Uint8Array(n), q = new Int32Array(n); let l = 1; q[0] = first; seen[first] = 1; for (let k = 0; k < l; k++) for (let e = F[q[k]]; e < F[q[k] + 1]; e++) if (!seen[T[e]]) { seen[T[e]] = 1; q[l++] = T[e]; } return seen; };
  const there = spread(from, to), home = spread(rf, rt), id = new Int32Array(n).fill(-1), lost = []; let c = 0, l = 0; for (let i = 0; i < n; i++) if (there[i] && home[i]) id[i] = c++; else if (there[i]) lost.push([xs[i], ys[i], zs[i]]);
  for (let a = 0; a < n; a++) if (id[a] >= 0) for (let e = from[a]; e < from[a + 1]; e++) if (id[to[e]] >= 0) l++;
  const o = { X: new Float32Array(c), Y: new Float32Array(c), Z: new Float32Array(c), CELL: new Int32Array(N * N + 1), FROM: new Int32Array(c + 1), TO: new Int32Array(l), COST: new Float32Array(l), KIND: new Uint8Array(l), traps: lost }; let k = 0;
  for (let q = 0; q < N * N; q++) { let more = 0; for (let i = cell[q]; i < cell[q + 1]; i++) if (id[i] >= 0) more++; o.CELL[q + 1] = o.CELL[q] + more; }
  for (let i = 0; i < n; i++) { const a = id[i]; if (a < 0) continue; o.X[a] = xs[i]; o.Y[a] = ys[i]; o.Z[a] = zs[i]; o.FROM[a] = k; for (let e = from[i]; e < from[i + 1]; e++) if (id[to[e]] >= 0) { o.TO[k] = id[to[e]]; o.COST[k] = cost[e]; o.KIND[k++] = kind[e]; }
    if (k - o.FROM[a] < 8) for (let e = o.FROM[a]; e < k; e++) o.COST[e] += 0.25; } // walls close by cost a little, so that nobody scrapes along them
  o.FROM[c] = k; return o;
}

let G, SEEN, PREV, DONE, turn = 0;
// The node nearest to a point, on the same floor if there is one.
export function node(x, y, z) {
  const i = Math.floor(x + HALF), j = Math.floor(z + HALF); let best = -1, d = 1e9;
  for (let r = 0; r <= 4 && best < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r || i + a < 0 || j + b < 0 || i + a >= N || j + b >= N) continue; const k = (i + a) * N + j + b; for (let n = CELL[k]; n < CELL[k + 1]; n++) { const q = Math.hypot(X[n] - x, Z[n] - z) + Math.abs(Y[n] - y) * 3; if (q < d && Math.abs(Y[n] - y) < 2.4) { d = q; best = n; } } }
  return best;
}
// Which nodes a thing stands on: 2 nobody gets past there, 1 it is tight.
export function cover(t, fn) { for (let i = Math.floor(t.x0 - 0.5 + HALF); i <= Math.floor(t.x1 + 0.5 + HALF); i++) for (let j = Math.floor(t.z0 - 0.5 + HALF); j <= Math.floor(t.z1 + 0.5 + HALF); j++) { if (i < 0 || j < 0 || i >= N || j >= N) continue; const k = i * N + j; for (let n = CELL[k]; n < CELL[k + 1]; n++) { if (t.y1 < Y[n] + 0.4 || t.y0 > Y[n] + 1.7) continue; const g = gap(t, X[n], Z[n])[0]; if (g < 0.34) fn(n, g < 0.12 ? 2 : 1); } } }
const hf = [], hn = []; // the heap: what a node costs, and which it is
// The way from one node to another as a list of nodes. shy(n): extra cost of a place, for example where things stand in the way.
export function path(a, b, shy = null, limit = 1e6) {
  if (a < 0 || b < 0) return null; turn++; hf.length = hn.length = 0; G[a] = 0; SEEN[a] = turn; PREV[a] = -1; push(a, 0); const bx = X[b], by = Y[b], bz = Z[b], h = (n) => { const x = X[n] - bx, y = (Y[n] - by) * 1.2, z = Z[n] - bz; return Math.sqrt(x * x + y * y + z * z) * 1.08; };
  while (hf.length && limit > 0) {
    const n = pop(); if (DONE[n] === turn) continue; DONE[n] = turn; limit--; if (n === b) { const p = []; for (let q = b; q >= 0; q = PREV[q]) p.push(q); return p.reverse(); }
    for (let e = FROM[n]; e < FROM[n + 1]; e++) { const m = TO[e]; if (DONE[m] === turn) continue; const c = G[n] + COST[e] + (shy ? shy(m) : 0); if (SEEN[m] === turn && c >= G[m]) continue; SEEN[m] = turn; G[m] = c; PREV[m] = n; push(m, c + h(m)); }
  }
  return null;
}
function push(n, f) { let i = hf.length; while (i) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hf[i] = hf[p]; hn[i] = hn[p]; i = p; } hf[i] = f; hn[i] = n; }
function pop() { const t = hn[0], f = hf.pop(), n = hn.pop(), l = hf.length; if (l) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= l) break; if (c + 1 < l && hf[c + 1] < hf[c]) c++; if (f <= hf[c]) break; hf[i] = hf[c]; hn[i] = hn[c]; i = c; } hf[i] = f; hn[i] = n; } return t; }
// How the edge between two nodes of a path is taken.
export function kind(a, b) { for (let e = FROM[a]; e < FROM[a + 1]; e++) if (TO[e] === b) return KIND[e]; return 0; }
export function around(x, z, r, rnd, y = null, tries = 30) { // some node near a point
  for (let k = 0; k < tries; k++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r, i = Math.floor(x + Math.cos(a) * d + HALF), j = Math.floor(z + Math.sin(a) * d + HALF); if (!(i >= 0 && j >= 0 && i < N && j < N)) continue; const c = CELL[i * N + j], l = CELL[i * N + j + 1] - c; if (l) { const n = c + Math.floor(rnd() * l); if (y == null || Math.abs(Y[n] - y) < 3) return n; } }
  return -1;
}
if (!isMainThread && workerData?.ways) { const o = work(); parentPort.postMessage(o, [o.X, o.Y, o.Z, o.CELL, o.FROM, o.TO, o.COST, o.KIND].map((a) => a.buffer)); }
