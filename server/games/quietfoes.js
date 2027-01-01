// Quiet Hours: the neighbours who cannot sleep. Each of them follows one simple rule, and something can always be heard or read before they come.
import { FOE, ACT, TALL, EYE, tall, bend, clamp } from '../../public/js/quiet/play.js';
import { inside } from '../../public/js/quiet/nav.js';
import { all, up, alive, tower, world, roomOf, harm, shutDoor, openDoor, isOpen, say, note, touch, awake, warp, leave, finish, quit } from './quiet.js';
const { hypot, sin, cos, abs, floor, round, PI, atan2, min: least, max: most } = Math, AGO = -999;
export const LAND = (i) => i % 5 === 4, floorOf = (i) => floor(i / 5);

// ---------------------------------------------------------------- walking: across a room by its squares, from door to door, up and down the stairs. Computer players go the same way
const turnTo = (o, dx, dz, dt, k = 9) => { if (abs(dx) + abs(dz) < 1e-5) return; o.a = bend(o.a + clamp(bend(atan2(dx, dz) - o.a), -k * dt, k * dt)); };
function go(o, x, z, v, dt, near = 0.1) { const dx = x - o.x, dz = z - o.z, l = hypot(dx, dz); if (l < 1e-4) return true; const m = least(l, v * dt); o.x += (dx / l) * m; o.z += (dz / l) * m; turnTo(o, dx, dz, dt); return l - m < near; }
const ground = (o, R, dt) => { const y = R.y + R.nav.h[R.nav.cell(o.x, o.z)]; o.y += clamp(y - o.y, -7 * dt, 7 * dt); };
function stair(o, R, dir, v, dt, to) { // along the corners of the staircase. to: stop at this place on it
  const P = R.climb; if (!R.len) { R.len = [0]; for (let n = 1; n < P.length; n++) R.len.push(R.len[n - 1] + hypot(P[n][0] - P[n - 1][0], P[n][1] - P[n - 1][1], P[n][2] - P[n - 1][2])); } const L = R.len, all_ = L[L.length - 1], at = (x, y, z) => { let best = 1e9, c = 0; for (let n = 1; n < P.length; n++) { const a = P[n - 1], b = P[n], l = L[n] - L[n - 1] || 1, t = clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1]) + (z - a[2]) * (b[2] - a[2])) / (l * l)), q = hypot(a[0] + (b[0] - a[0]) * t - x, (a[1] + (b[1] - a[1]) * t - y) * 2, a[2] + (b[2] - a[2]) * t - z); if (q < best) { best = q; c = L[n - 1] + l * t; } } return c; };
  if (o.ci !== R.i) { o.ci = R.i; o.c = at(o.x, o.y, o.z); } let end = dir > 0 ? all_ : 0; if (to) { end = at(...to); dir = end > o.c ? 1 : -1; } o.c = dir > 0 ? least(end, o.c + v * dt) : most(end, o.c - v * dt); let n = 1; while (n < P.length - 1 && L[n] < o.c) n++; const a = P[n - 1], b = P[n], t = clamp((o.c - L[n - 1]) / (L[n] - L[n - 1] || 1)), k = least(1, dt * 12); turnTo(o, (b[0] - a[0]) * dir, (b[2] - a[2]) * dir, dt); o.x += (a[0] + (b[0] - a[0]) * t - o.x) * k; o.y += (a[1] + (b[1] - a[1]) * t - o.y) * k; o.z += (a[2] + (b[2] - a[2]) * t - o.z) * k; return abs(o.c - end) < 0.06;
}
// One step towards a place in room i. True when there. o: { x, y, z, a, i }
export function walkTo(g, o, i, x, z, v, dt, y) {
  const T = tower(g), R = T.rooms[o.i]; if (!R) return false;
  if (o.cross) { const d = T.doors[o.cross], Q = T.rooms[o.over]; if (!d || !Q) { o.cross = 0; return false; } const p = Q.k === 'land' ? (d.i === Q.i ? [Q.climb[0][0], Q.climb[0][2]] : [Q.climb[9][0], Q.climb[9][2]]) : inside(d, Q, 0.5); if (go(o, p[0], p[1], v, dt)) { o.i = o.over; o.cross = 0; o.ci = -1; } o.y += clamp(d.y - o.y, -7 * dt, 7 * dt); return false; }
  if (o.i === i) { if (R.k === 'land') return stair(o, R, 1, v, dt, [x, y ?? R.y, z]); if (!R.nav.ok[R.nav.cell(x, z)]) { const n = R.nav.free(x, z, 12); if (n < 0) return true; [x, z] = R.nav.at(n); } const p = R.nav.next(o.x, o.z, x, z); if (!p) { const n = R.nav.free(o.x, o.z, 14); if (n >= 0) { const q = R.nav.at(n); go(o, q[0], q[1], v, dt); } return false; } go(o, p[0], p[1], v, dt); ground(o, R, dt); return hypot(o.x - x, o.z - z) < 0.32; }
  const fore = i > o.i, d = fore ? o.i + 1 : o.i, D = T.doors[d]; if (!D) return false; if (R.k === 'land') { if (stair(o, R, fore ? 1 : -1, v, dt) && isOpen(g, d)) { o.cross = d; o.over = fore ? o.i + 1 : o.i - 1; } return false; }
  const q = inside(D, R, 0.5), p = R.nav.next(o.x, o.z, q[0], q[1]); if (p) go(o, p[0], p[1], v, dt); else { const n = R.nav.free(o.x, o.z, 14); if (n >= 0) go(o, ...R.nav.at(n), v, dt); } ground(o, R, dt); if (hypot(o.x - q[0], o.z - q[1]) < 0.34 && isOpen(g, d)) { o.cross = d; o.over = fore ? o.i + 1 : o.i - 1; } return false;
}
export const mid = (R) => { const n = R.nav.free((R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2, 18); return n < 0 ? [(R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2] : R.nav.at(n); };
// The way through the rooms a to b from door to door, as a line with its length: for the scooter and for the crowd
export function line(g, a, b) {
  const T = tower(g), P = [], add = (x, z, i) => { const p = P[P.length - 1], l = p ? hypot(x - p[0], z - p[1]) : 0; if (p && l < 0.05) return; P.push([x, z, i, (p ? p[3] : 0) + l]); };
  for (let i = a; i <= b; i++) { const R = T.rooms[i]; if (!R || R.k === 'land') continue; const s = T.doors[i] ? inside(T.doors[i], R, 0.55) : mid(R), D = T.doors[i + 1], e = D ? inside(D, R, 0.55) : mid(R); if (T.doors[i] && i > a) add(T.doors[i].x, T.doors[i].z, i); add(...s, i); let [x, z] = s; for (let n = 0; n < 60 && hypot(x - e[0], z - e[1]) > 0.1; n++) { const p = R.nav.next(x, z, ...e); if (!p || hypot(p[0] - x, p[1] - z) < 0.01) break; [x, z] = p; add(x, z, i); } add(...e, i); } return P;
}
const along = (P, s) => { let n = 1; while (n < P.length - 1 && P[n][3] < s) n++; const a = P[n - 1], b = P[n] || a, t = clamp((s - a[3]) / (b[3] - a[3] || 1)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, t < 0.5 ? a[2] : b[2], atan2(b[0] - a[0], b[1] - a[1])]; };
export const progress = (P, x, z, i) => { let best = 1e9, s = 0; for (let n = 1; n < P.length; n++) { const a = P[n - 1], b = P[n]; if (b[2] !== i && a[2] !== i) continue; const l = b[3] - a[3] || 1, t = clamp(((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / (l * l)), d = hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - z); if (d < best) { best = d; s = a[3] + l * t; } } return s; };

// ---------------------------------------------------------------- who is where
function spawn(g, k, i, x, z, o = {}) { const R = roomOf(g, i), f = { id: g.serial++, k: FOE[k], i, x, y: R.y + (R.nav ? R.nav.h[R.nav.cell(x, z)] : 0), z, a: 0, act: 0, st: '', t: g.q, more: 0, ...o }; g.foes.push(f); return f; }
const hid = (g, s) => !!g.sit[s], away = (o, b) => hypot(o.x - b.x, o.z - b.z), open2 = (g, a, b) => world(g).open([a.x, a.y + 1, a.z], [b.x, b.y + 0.9, b.z]);
const some = (g, r, R, far, from) => { for (let n = 0; n < 50; n++) { const k = floor(r() * R.nav.ok.length); if (!R.nav.ok[k]) continue; const p = R.nav.at(k); if (!from || hypot(p[0] - from.x, p[1] - from.z) > far) return p; } return mid(R); };
const nearest = (g, f, ok = () => true) => { let best = -1, d = 1e9; for (const s of alive(g)) { const l = away(f, g.b[s]) + abs(g.at[s] - f.i) * 6; if (l < d && ok(s)) { d = l; best = s; } } return best; };
const sign = (g, k, go_, f) => { g.sign = { k, go: go_, f }; };

// A door has just been opened: who lives behind it is already there
export function open(g, i) {
  const r = () => Math.random(), R = roomOf(g, i), hard = tower(g).floors[floorOf(i)]?.hard || 0; if (!R || g.foes.some((f) => f.home === i)) return;
  for (const e of g.evt) {
    if (e.i !== i || e.s > 1) continue; const d = tower(g).doors[i], more = g.N > 8 ? 2 : g.N > 4 ? 1 : 0;
    if (e.foe === 'aunty') { const p = some(g, r, R, least(6, hypot(R.w, R.d) * 0.5), d); spawn(g, 'aunty', i, ...p, { home: i, st: 'idle', go: g.q + 2, hx: p[0], hz: p[1] }); }
    if (e.foe === 'sleeper') { const b = [...R.beds].sort(() => r() - 0.5).slice(0, 2 + hard + more); for (const t of b) { const top = { bed: 0.56, charpai: 0.5, bunk: 0.5, cbed: 0.7 }[t.k] || 0.5; spawn(g, 'sleeper', i, t.x, t.z, { home: i, st: 'sleep', act: ACT.sleep, y: R.y + top, a: ((t.t + 2) * PI) / 2, bed: [t.x, R.y + top, t.z, ((t.t + 2) * PI) / 2] }); } }
    if (e.foe === 'plumber') { const p = mid(R); spawn(g, 'plumber', i, ...p, { home: i, st: 'swim', y: R.y, go: g.q }); }
    if (e.foe === 'laundry') { const n = least(7, (e.n ?? 2) + hard + more); for (let k = 0; k < n; k++) { const p = some(g, r, R, 5, d); spawn(g, 'laundry', i, ...p, { home: i, st: 'hang', a: r() * 6, more: floor(r() * 5) }); } }
    if (e.foe === 'band') { const p = [[0.25, 0.3], [0.75, 0.3], [0.75, 0.7], [0.25, 0.7]].map(([u, v]) => { const n = R.nav.free(R.x0 + (R.x1 - R.x0) * u, R.z0 + (R.z1 - R.z0) * v, 16); return R.nav.at(n); }); for (let k = 0; k < 3; k++) spawn(g, 'band', i, ...p[2], { home: i, st: 'march', n: k, more: k }); g.band = { i, on: 1, until: g.q + 7, ways: p, w: 3, trail: [] }; }
  }
}
// Everybody was down: whoever was about is gone, and what had not been got over yet begins again
export function reset(g) { g.foes = []; g.crowd = g.knock = g.band = g.roof = g.sign = null; for (const e of g.evt) if (e.i > g.safe && e.s < 3) { e.s = 0; delete e.go; } for (const s of all(g)) g.far[s] = least(g.far[s], most(0, g.safe)); for (let i = most(1, g.safe + 1); i <= g.front; i++) if (g.door[i] === 1) open(g, i); else if (g.door[i] > 1) { g.door[i] = 0; openDoor(g, i); } }
export const drained = (g, i) => { for (const f of g.foes) if (f.home === i && f.k === FOE.plumber) { f.st = 'dry'; f.act = ACT.down; } };

// ---------------------------------------------------------------- what starts when somebody comes in
function begin(g, e, r) {
  const T = tower(g), f0 = e.f * 5, lead = least(g.front, f0 + 3); if (['aunty', 'sleeper', 'plumber', 'laundry', 'band'].includes(e.foe)) { e.s = 3; if (e.foe === 'aunty') say(g, 'aunty', 'aunty'); if (e.foe === 'laundry' && !e.n) say(g, 'grp', 'laundry'); if (e.foe === 'plumber' && e.j === 0) say(g, 'grp', 'plumber'); if (e.foe === 'sleeper') say(g, 'warden', 'sleeper'); if (e.foe === 'band') say(g, 'grp', 'band'); return; }
  if (e.foe === 'crowd') { const P = line(g, f0, f0 + 3); void P; g.crowd = { f: e.f, s: -7, on: 0, go: g.q + 2.6, e: g.evt.indexOf(e) }; say(g, 'sec', 'crowd'); g.fxq.push(['siren', f0]); e.s = 2; return; }
  if (e.foe === 'sec') { const i = most(f0, e.i - 1), R = roomOf(g, i), p = T.doors[i] ? inside(T.doors[i], R, 0.7) : mid(R); spawn(g, 'sec', i, ...p, { st: 'hunt', e: g.evt.indexOf(e), rest: g.q + 1.6 }); say(g, 'sec', 'sec'); g.fxq.push(['siren', i]); e.s = 2; return; }
  if (g.foes.some((f) => f.k === FOE.watch || f.k === FOE.rider) || g.knock || g.sign) { e.at = g.q + 4; if ((e.tries = (e.tries || 0) + 1) > 8) e.s = 3; return; } // one after the other
  if (e.foe === 'watch') { sign(g, 'watch', g.q + 5.5, e.f); say(g, 'grp', 'watch'); g.fxq.push(['whistle', f0]); e.go = g.q + 5.5; }
  if (e.foe === 'rider') { sign(g, 'rider', g.q + 5.2, e.f); say(g, 'app', 'rider', lead - f0 + 1); g.fxq.push(['order', f0]); e.go = g.q + 5.2; e.left = e.twice ? 2 : 1; }
  if (e.foe === 'collect') { const door = most(f0 + 1, lead); if (!isOpen(g, door) || LAND(door)) { e.s = 3; return; } const in_ = alive(g).filter((s) => g.at[s] >= door).length; if (!in_) { e.at = g.q + 2; return; } shutDoor(g, door, 3); const d = T.doors[door], R = roomOf(g, door - 1), p = inside(d, R, 0.7); spawn(g, 'collect', door - 1, ...p, { st: 'knock', act: ACT.knock, a: (d.q * PI) / 2, e: g.evt.indexOf(e) }); g.knock = { door, m: 0.6, go: g.q + 3, end: g.q + 13, need: clamp(Math.ceil(in_ / 2.5), 1, 4), have: 0 }; say(g, 'coll', 'collect'); g.fxq.push(['bell', door]); }
  e.s = 2; void r;
}
function arrive(g, e, r) { // the sign is over, here they are
  const T = tower(g), f0 = e.f * 5, R = roomOf(g, f0), lead = least(g.front, f0 + 3); g.sign = null; e.go = null; const d = T.doors[f0];
  if (e.foe === 'watch') { const p = d ? inside(d, R, 0.6) : some(g, r, R, least(R.d, R.w) * 0.7, T.doors[f0 + 1]); spawn(g, 'watch', f0, ...p, { st: 'walk', to: lead, f0, x0: p[0], z0: p[1], n: {}, e: g.evt.indexOf(e), long: 0 }); g.fxq.push(['dim', f0, 1.2]); }
  if (e.foe === 'rider') { const P = line(g, f0, lead); spawn(g, 'rider', f0, P[0][0], P[0][1], { st: 'ride', act: ACT.ride, s: 0, way: 1, off: 0, to: lead, f0, e: g.evt.indexOf(e) }); for (let i = f0; i <= lead; i++) g.fxq.push(['dim', i, 2.2]); }
}
const over = (g, f) => { f.gone = 1; const e = g.evt[f.e]; if (e && e.s === 2) e.s = 3; };

// ---------------------------------------------------------------- ears
// Somebody made a noise that carries r metres
export function hear(g, x, y, z, r, s = -1) {
  for (const f of g.foes) {
    if (abs(f.y - y) > 2.4) continue; const d = hypot(f.x - x, f.z - z), i = s >= 0 ? g.at[s] : f.i, k = i === f.i ? 1 : abs(i - f.i) === 1 ? 1.6 : 9; if (d * k > r) continue;
    if (f.k === FOE.aunty && f.st !== 'eat' && !(f.rest > g.q)) { f.st = 'go'; f.hx = x; f.hz = z; f.loud = r; f.heard = g.q; f.wait = 0; }
    if (f.k === FOE.watch && r >= 7 && (f.looks || 0) < 4 && ['walk', 'sweep', 'back', 'look'].includes(f.st) && i < f.f0 + 4) { if (f.st !== 'look') { f.was = f.st; f.looks = (f.looks || 0) + 1; g.fxq.push(['huh', f.id]); } f.st = 'look'; f.lx = x; f.lz = z; f.li = i; f.wait = 0; }
    if (f.k === FOE.sleeper && f.st === 'sleep' && d * k < r * 0.45) { f.st = 'rise'; f.act = ACT.rise; f.t = g.q; f.s = s; g.fxq.push(['wake', f.id]); }
  }
}
export function saw(g, s) { for (const f of g.foes) if ((f.k === FOE.watch || f.k === FOE.sec) && f.who === s && g.q - (f.seen ?? AGO) < 0.7) { f.pull = s; } } // he saw where you went in
export function lure(g, t) { for (const f of g.foes) if (f.k === FOE.aunty && f.i === t.i) { f.st = 'eat'; f.hx = t.x; f.hz = t.z; f.t = g.q; } hear(g, t.x, t.y, t.z, 16, -1); for (const f of g.foes) if (f.k === FOE.watch && f.st !== 'gone' && abs(f.i - t.i) < 2) { f.was = f.was || 'walk'; f.st = 'look'; f.lx = t.x; f.lz = t.z; f.li = t.i; f.wait = 0; f.who = -1; } }

// ---------------------------------------------------------------- one after the other
export function tick(g, dt, r) {
  g.eye = all(g).map(() => 0); const v = awake(g);
  for (const e of g.evt) { if (e.s === 1 && g.q >= e.at) begin(g, e, r); if (e.go && g.q >= e.go) arrive(g, e, r); }
  if (g.beat % 4 === 0) steps(g); if (g.hunter >= 0) glare(g, dt); if (g.knock) knock(g, dt); if (g.crowd) crowd(g, dt, v); if (g.band) band(g, dt, v, r); if (g.roof) rooftop(g, dt, r);
  for (const f of g.foes) { if (f.gone || f.rest > g.q) { if (f.rest > g.q && f.act !== ACT.grab && f.k !== FOE.sleeper) f.act = 0; continue; } if (f.act === ACT.grab) f.act = 0; const k = f.k; if (k === FOE.watch) watch(g, f, dt, v); else if (k === FOE.rider) rider(g, f, dt, v); else if (k === FOE.aunty) aunty(g, f, dt, v, r); else if (k === FOE.plumber) plumber(g, f, dt, v); else if (k === FOE.sleeper) sleeper(g, f, dt, v); else if (k === FOE.laundry) laundry(g, f, dt, v); else if (k === FOE.sec) sec(g, f, dt, v); else if (k === FOE.crowd) climber(g, f, dt, v); }
  const low = least(...all(g).filter((s) => up(g, s)).map((s) => g.at[s]), g.front) - 7; g.foes = g.foes.filter((f) => !f.gone && f.i >= low);
}
function steps(g) { // running, walking, tiptoeing, talking
  for (const s of alive(g)) {
    if (hid(g, s)) continue; const b = g.b[s], R = roomOf(g, g.at[s]), v = g.speed[s]; let n = v > 3.6 ? 12 : v > 0.5 ? (b.low > 0.5 || v < 1.5 ? 1.3 : 5.5) : 0; if (g.talk[s] > g.q) n = most(n, 9); if (n) hear(g, b.x, b.y, b.z, n, s); if (v > 3.6) g.stat[s].noise += 0.2;
    if (R?.kicks?.length && v > 1.4 && b.low < 0.5) for (const t of R.kicks) if (hypot(t.x - b.x, t.z - b.z) < 0.34 && !((g.clink ||= {})[`${R.i}.${t.n}`] > g.q)) { g.clink[`${R.i}.${t.n}`] = g.q + 4; g.fxq.push(['clink', R.i, t.n]); hear(g, b.x, b.y, b.z, 14, s); note(g, s, 'clink'); }
  }
}
// Players who have turned do not like a torch in the face either
function glare(g, dt) { g.slow = all(g).map((h) => { if (g.st[h] !== 'turned') return 0; const e = g.b[h]; let n = 0; for (const s of alive(g)) { if (!(g.flag[s] & 8) || g.batt[s] <= 0 || hid(g, s)) continue; const b = g.b[s], dx = e.x - b.x, dz = e.z - b.z, d = hypot(dx, dz); if (d > 8 || abs(e.y - b.y) > 2 || abs(bend(atan2(dx, dz) - g.yaw[s])) > 0.26 + 0.4 / most(1, d) || !open2(g, b, e)) continue; n = 1; g.batt[s] = most(0, g.batt[s] - 6 * dt); } return n; }); }
const grab = (g, f, s, hp, rest = 1.6) => { if (!harm(g, s, hp, f.k)) return false; f.act = ACT.grab; f.rest = g.q + rest; g.stat[s].caught++; return true; };
const same = (g, f, s) => abs(g.b[s].y - f.y) < 1.3;

// The night watchman: what his torch shows him, and whoever runs
function watch(g, f, dt, v) {
  const w = world(g), sway = f.st === 'sweep' ? sin(g.q * 2.1) * 1.05 : f.st === 'chase' ? 0 : sin(g.q * 1.5) * 0.5, look = f.a + sway, ey = { x: f.x, y: f.y + 1.62, z: f.z }; f.more = round((clamp(sway / 1.2, -1, 1) + 1) * 127);
  let best = -1, n = 0; for (const s of alive(g)) { const b = g.b[s]; let k = f.n[s] || 0, sees = false; if (!hid(g, s) && abs(g.at[s] - f.i) < 2 && g.at[s] < f.f0 + 4 && same(g, f, s)) { const d = away(f, b), a = abs(bend(atan2(b.x - f.x, b.z - f.z) - look)); sees = (d < 1.5 || (d < 12.5 && a < 0.54)) && w.sees(ey, b, tall(b)); if (sees) k += dt * (1.7 - d * 0.085) * (b.low > 0.5 ? 0.6 : 1) * (g.flag[s] & 8 && g.batt[s] > 0 ? 1.25 : 1) * v; } if (!sees) k -= dt * 0.35; else if (f.who === s) { f.seen = g.q; f.lx = b.x; f.lz = b.z; f.li = g.at[s]; } f.n[s] = k = clamp(k, 0, 1); g.eye[s] = most(g.eye[s], k); if (sees && k > n) { n = k; best = s; } }
  if (best >= 0 && n >= 1 && f.st !== 'chase') { f.st = 'chase'; f.who = best; f.seen = g.q; f.rest = g.q + 0.55; g.fxq.push(['alert', f.id, best]); note(g, best, 'seen'); return; }
  if (f.st === 'chase') {
    const s = f.who, b = g.b[s]; if (f.pull === s && hid(g, s)) { if (away(f, b) < 1.9) { leave(g, s); f.pull = -1; grab(g, f, s, 40); note(g, s, 'pulled'); return; } f.lx = b.x; f.lz = b.z; f.li = g.at[s]; f.seen = g.q; }
    if (!up(g, s) || g.at[s] >= f.f0 + 4 || g.at[s] < f.f0 || (hid(g, s) && f.pull !== s) || g.q - f.seen > 3.6) { f.st = 'look'; f.was = 'back'; f.wait = 0; f.who = -1; f.pull = -1; f.n = {}; g.fxq.push(['lost', f.id]); return; }
    walkTo(g, f, f.li, f.lx, f.lz, 5.55 * v, dt); if (!hid(g, s) && away(f, b) < 1.1 && same(g, f, s) && open2(g, f, b)) { grab(g, f, s, 40, 1.9); f.n[s] = 0.6; } return;
  }
  if (g.q - f.t > 48 && f.st !== 'back') { f.st = 'back'; f.looks = 9; f.n = {}; f.who = -1; } // his round is over
  if (f.st === 'look') { if (f.wait ? g.q > f.wait : walkTo(g, f, f.li, f.lx, f.lz, 3.1 * v, dt)) { if (!f.wait) { f.wait = g.q + 2.4; return; } f.st = f.was === 'look' ? 'walk' : f.was || 'walk'; f.was = null; f.wait = 0; } else if (!f.wait && g.q - (f.lt ??= g.q) > 7) { f.st = f.was || 'walk'; f.was = null; f.lt = null; } if (f.st !== 'look') f.lt = null; return; }
  if (f.st === 'walk' || f.st === 'back') { if (hypot(f.x - (f.mx ?? 1e6), f.z - (f.mz ?? 0)) > 0.25) { f.mx = f.x; f.mz = f.z; f.mt = g.q; } else if (g.q - f.mt > 1.6) { f.mt = g.q; if (f.st === 'walk') { f.st = 'sweep'; f.wait = g.q + 2.6; } else { g.fxq.push(['dim', f.i, 1.2]); g.fxq.push(['calm', 'watch']); return over(g, f); } } }
  if (f.st === 'walk') { const lead = least(g.front, f.f0 + 3); if (f.long < 2 && lead > f.to) { f.to = lead; f.long++; } const p = mid(roomOf(g, f.to)); if (walkTo(g, f, f.to, ...p, 2.35 * v, dt)) { f.st = 'sweep'; f.wait = g.q + 3.6; } return; }
  if (f.st === 'sweep') { if (g.q > f.wait) { f.st = 'back'; f.wait = 0; } return; }
  if (f.st === 'back') { if (walkTo(g, f, f.f0, f.x0, f.z0, 2.5 * v, dt)) { g.fxq.push(['dim', f.i, 1]); g.fxq.push(['calm', 'watch']); over(g, f); } }
}
// The delivery rider: there and back again, right through, and towards every torch that is on
function rider(g, f, dt, v) {
  const P = line(g, f.f0, f.to), L = P[P.length - 1][3]; if (f.st === 'wait') { f.act = ACT.reach; if (g.q > f.t) { f.st = 'ride'; f.act = ACT.ride; if (f.way < 0) g.fxq.push(['horn', f.i]); } return; }
  const s0 = f.s, sp = 12.5 * (0.9 + v * 0.1); f.s = clamp(f.s + f.way * sp * dt, 0, L); const [x, z, i, a] = along(P, f.s), R = roomOf(g, i); let pull = 0; const nx = cos(a), nz = -sin(a);
  for (const s of alive(g)) { if (hid(g, s) || !(g.flag[s] & 8) || g.batt[s] <= 0 || abs(g.at[s] - i) > 1) continue; const b = g.b[s], ahead = ((b.x - x) * sin(a) + (b.z - z) * cos(a)) * f.way, off = (b.x - x) * nx + (b.z - z) * nz; if (ahead > -0.5 && ahead < 8 && abs(off) < 3.4 && abs(off) > abs(pull)) pull = clamp(off, -2.6, 2.6); }
  f.off += clamp(pull - f.off, -6 * dt, 6 * dt); let o = f.off; while (abs(o) > 0.05 && R.nav && !R.nav.ok[R.nav.cell(x + nx * o, z + nz * o)]) o *= 0.7; f.x = x + nx * o; f.z = z + nz * o; f.y = R.y + (R.nav ? R.nav.h[R.nav.cell(f.x, f.z)] : 0); f.i = i; f.a = f.way > 0 ? a : bend(a + PI);
  for (const s of alive(g)) { const b = g.b[s]; if (hid(g, s) || abs(g.at[s] - i) > 1 || !same(g, f, s)) continue; const back = (b.x - f.x) * sin(f.a) + (b.z - f.z) * cos(f.a), side = abs((b.x - f.x) * cos(f.a) - (b.z - f.z) * sin(f.a)); if (back > -1 && back < 1.3 && side < 1.25 && open2(g, f, b) && harm(g, s, 62, f.k)) { g.stat[s].caught++; } } void s0;
  if ((f.way > 0 && f.s >= L) || (f.way < 0 && f.s <= 0)) { if (f.way > 0) { f.way = -1; f.st = 'wait'; f.t = g.q + 1.7; g.fxq.push(['brake', f.i]); } else { const e = g.evt[f.e]; if (e && --e.left > 0) { e.go = null; f.way = 1; f.st = 'wait'; f.t = g.q + 4.5; f.to = least(g.front, f.f0 + 3); f.s = 0; say(g, 'app', 'twice'); g.fxq.push(['order', f.f0]); } else { g.fxq.push(['calm', 'rider']); over(g, f); } } }
}
// The gossip aunty: slices of cucumber on her eyes, but her ears are fine
function aunty(g, f, dt, v, r) {
  for (const s of alive(g)) if (!hid(g, s) && g.at[s] === f.i && away(f, g.b[s]) < 0.9 && same(g, f, s)) { if (grab(g, f, s, 35, 2)) { f.st = 'idle'; f.go = g.q + 3; } return; }
  const R = roomOf(g, f.i), to = (x, z, sp) => { const n = R.nav.free(x, z, 10); if (n < 0) return true; return walkTo(g, f, f.i, ...R.nav.at(n), sp, dt); };
  if (f.st === 'eat') { f.act = ACT.listen; if (away(f, { x: f.hx, z: f.hz }) > 1) to(f.hx, f.hz, 3.4 * v); if (g.q - f.t > 8) { f.st = 'idle'; f.act = 0; f.go = g.q + 2; } return; }
  if (f.st === 'go') { const fresh = g.q - f.heard < 0.9, d = away(f, { x: f.hx, z: f.hz }); f.act = 0; if (!f.wait && to(f.hx, f.hz, (fresh && d < 5 && f.loud > 5 ? 4.7 : 3) * v)) { f.wait = g.q + 1.6; } if (f.wait) { f.act = ACT.listen; if (g.q > f.wait) { f.st = 'idle'; f.act = 0; f.go = g.q + 1; } } return; }
  if (g.q > f.go) { const p = some(g, r, R, 0); f.hx = p[0]; f.hz = p[1]; f.go = g.q + 5 + r() * 3; } f.act = to(f.hx, f.hz, 1.05 * v) ? ACT.listen : 0;
}
// The plumber: whoever stands in the water for too long
export const wet = (g, s) => { const R = roomOf(g, g.at[s]); return !!R?.water && !g.dry[R.i] && g.b[s].y < R.y + 0.16; };
function plumber(g, f, dt, v) {
  if (f.st === 'dry') return; const R = roomOf(g, f.i); let best = -1, d = 1e9; for (const s of alive(g)) if (g.at[s] === f.i && !hid(g, s) && wet(g, s)) { const l = away(f, g.b[s]); if (l < d) { d = l; best = s; } } const swim = (x, z, sp) => { const n = R.nav.free(x, z, 8); if (n < 0) return true; const p = R.nav.at(n), dx = p[0] - f.x, dz = p[1] - f.z, l = hypot(dx, dz); if (l < 0.15) return true; const m = least(l, sp * dt); f.x += (dx / l) * m; f.z += (dz / l) * m; turnTo(f, dx, dz, dt, 5); return false; }; f.y = R.y;
  if (best >= 0) { f.act = d < 3 ? ACT.reach : 0; f.calm = 0; swim(g.b[best].x, g.b[best].z, 2.25 * v); if (d < 0.8) grab(g, f, best, 30, 2); return; }
  f.act = 0; if (!f.px || swim(f.px, f.pz, 0.9)) { f.px = R.x0 + 1 + Math.random() * (R.x1 - R.x0 - 2); f.pz = R.z0 + 1 + Math.random() * (R.z1 - R.z0 - 2); }
}
// Sleepers of the hostel: quiet feet, and mind the bottles
function sleeper(g, f, dt, v) {
  if (f.st === 'sleep') return; if (f.st === 'rise') { f.act = ACT.rise; if (g.q - f.t > 0.95) { const R = roomOf(g, f.i), n = R.nav.free(f.x, f.z, 14), p = n >= 0 ? R.nav.at(n) : [f.x, f.z]; Object.assign(f, { st: 'chase', act: 0, t: g.q, x: p[0], z: p[1], y: R.y }); if (!(f.s >= 0) || !up(g, f.s)) f.s = nearest(g, f, (s) => g.at[s] === f.i && !hid(g, s)); } return; }
  if (f.st === 'chase') { let s = f.s; if (!(s >= 0) || !up(g, s) || hid(g, s) || g.at[s] !== f.i) s = f.s = nearest(g, f, (q) => g.at[q] === f.i && !hid(g, q)); if (s < 0 || g.q - f.t > 12) { f.st = 'tired'; f.act = ACT.sleep; f.t = g.q; return; } const b = g.b[s]; f.act = ACT.reach; walkTo(g, f, f.i, b.x, b.z, 4.3 * v, dt); if (away(f, b) < 0.95 && same(g, f, s)) grab(g, f, s, 25, 1.7); return; }
  if (f.st === 'tired' && g.q - f.t > 5) { f.st = 'sleep'; f.act = ACT.sleep; f.t = g.q; }
}
// The laundry: they move while nobody looks at them
const looked = (g, f) => { for (const s of alive(g)) { if (hid(g, s) || abs(g.at[s] - f.i) > 1) continue; const b = g.b[s], dx = f.x - b.x, dz = f.z - b.z, d = hypot(dx, dz); if (d > 19 || abs(f.y - b.y) > 2) continue; if (abs(bend(atan2(dx, dz) - g.yaw[s])) < 0.6 && abs(g.pitch[s]) < 0.9 && world(g).sees({ x: b.x, y: b.y + EYE, z: b.z }, f, TALL)) return s; } return -1; };
function laundry(g, f, dt, v) {
  const s = nearest(g, f, (q) => g.at[q] === f.i && !hid(g, q)); if (s < 0) { f.act = ACT.freeze; return; } const b = g.b[s], d = away(f, b); if (f.st === 'hang') { f.act = ACT.freeze; if (d < 8) f.st = 'on'; return; }
  f.still = looked(g, f); if (f.still >= 0) { f.act = ACT.freeze; f.ok = g.q + 0.35; return; } if (f.ok > g.q) return; f.act = ACT.reach; walkTo(g, f, f.i, b.x, b.z, 3.9 * v, dt); if (d < 0.95 && same(g, f, s) && harm(g, s, 30, f.k)) { g.stat[s].caught++; g.fxq.push(['sheet', f.id]); f.gone = 1; }
}
// The Secretary: after you until the next stairs
function sec(g, f, dt, v) {
  if (f.st === 'boss') { const s = nearest(g, f, (q) => !hid(g, q)); if (s < 0) return; const lit = beam(g, f); f.more = lit ? 1 : 0; walkTo(g, f, g.at[s], g.b[s].x, g.b[s].z, (lit ? 1 : least(2.5, 1.6 + g.N * 0.12)) * v, dt); if (away(f, g.b[s]) < 1.15) grab(g, f, s, 45, 2.2); return; }
  const top = floorOf(f.i) * 5 + 4, s = nearest(g, f, (q) => g.at[q] < top && g.at[q] >= top - 4 && !(hid(g, q) && f.pull !== q)); if (s < 0) { if (!alive(g).some((q) => g.at[q] < top && g.at[q] >= top - 4)) { g.fxq.push(['calm', 'sec']); over(g, f); } return; }
  const b = g.b[s]; if (world(g).sees({ x: f.x, y: f.y + 1.7, z: f.z }, b, tall(b))) { f.seen = g.q; f.who = s; } if (f.pull >= 0 && hid(g, f.pull) && away(f, b) < 1.9) { leave(g, s); f.pull = -1; } walkTo(g, f, g.at[s], b.x, b.z, 4.75 * v, dt); g.eye[s] = 1; if (away(f, b) < 1.15 && same(g, f, s) && open2(g, f, b) && !hid(g, s)) grab(g, f, s, 45, 2);
}
// The collector at the door
function knock(g, dt) {
  const k = g.knock, d = tower(g).doors[k.door]; k.have = all(g).filter((s) => g.hold[s] && up(g, s) && g.at[s] >= k.door && hypot(g.b[s].x - d.x, g.b[s].z - d.z) < 2.7).length; for (const s of all(g)) if (g.hold[s] && hypot(g.b[s].x - d.x, g.b[s].z - d.z) >= 2.7) g.hold[s] = 0; if (g.q < k.go) return; const f = g.foes.find((q) => q.k === FOE.collect);
  for (const s of alive(g)) if (f && !hid(g, s) && g.at[s] < k.door && away(f, g.b[s]) < 1.15 && same(g, f, s)) harm(g, s, 25, FOE.collect); k.m = clamp(k.m + (k.have >= k.need ? 0.2 : k.have ? -0.05 : -0.3) * dt); const end = (ok) => { for (const s of all(g)) g.hold[s] = 0; g.knock = null; g.door[k.door] = 0; openDoor(g, k.door); g.fxq.push([ok ? 'receipt' : 'burst', k.door]); if (f) over(g, f); g.fxq.push(['calm', 'collect']); };
  if (k.m <= 0) { const l = alive(g).filter((s) => g.at[s] >= k.door && !hid(g, s)).sort((a, b) => away(d, g.b[a]) - away(d, g.b[b])).slice(0, 1 + floor(g.N / 5)); for (const s of l) if (away(d, g.b[s]) < 9) { harm(g, s, 50, FOE.collect); g.stat[s].caught++; } return end(false); } if (g.q >= k.end) end(true);
}
// The society meeting: a whole crowd from behind
const roads = new WeakMap(); export const road = (g) => { const k = g.crowd.f; let c = roads.get(g); if (!c || c.k !== k) { for (let i = k * 5; i < k * 5 + 4; i++) if (!roomOf(g, i)) return null; roads.set(g, (c = { k, P: line(g, k * 5, k * 5 + 3) })); } return c.P; };
function crowd(g, dt, v) {
  const c = g.crowd, P = road(g), a = c.f * 5, in_ = alive(g).filter((s) => g.at[s] >= a && g.at[s] < a + 4); if (!P) return; if (!c.on) { if (g.q > c.go) { c.on = 1; g.fxq.push(['roar', a]); } return; } const pr = in_.map((s) => [s, progress(P, g.b[s].x, g.b[s].z, g.at[s])]), last = pr.length ? least(...pr.map((p) => p[1])) : c.s + 5, lead = pr.length ? most(...pr.map((p) => p[1])) : last; const gap = most(last, lead - 16) - c.s;
  c.s = least(P[P.length - 1][3] + 1, c.s + (gap > 15 ? 6.2 : gap > 7 ? 4.7 : 4.15) * v * dt); for (const [s, q] of pr) if (q < c.s + 0.4 && !(g.hurt[s] > g.q)) { harm(g, s, 34, FOE.crowd); g.stat[s].caught++; } for (const s of all(g)) if (g.st[s] === 'down' && g.at[s] >= a && g.at[s] < a + 4 && progress(P, g.b[s].x, g.b[s].z, g.at[s]) < c.s) g.dn[s] = least(g.dn[s], g.q + 2);
  if (!in_.length && alive(g).some((s) => g.at[s] >= a + 4)) { const e = g.evt[c.e]; if (e) e.s = 3; if (!alive(g).some((s) => g.at[s] < a)) shutDoor(g, a + 4, 4); g.crowd = null; g.fxq.push(['calm', 'crowd']); say(g, 'sec', 'escaped'); }
}
// The wedding band: walk while they play, stand still when they stop
function band(g, dt, v, r) {
  const b = g.band, in_ = alive(g).filter((s) => g.at[s] === b.i), l = g.foes.filter((f) => f.k === FOE.band); if (!l.length) { g.band = null; return; } if (!in_.length) { b.until = most(b.until, g.q + 2.5); if (!b.on) b.on = 1; }
  if (g.q >= b.until) { b.on = b.on ? 0 : 1; b.until = g.q + (b.on ? 3.2 + r() * 3.2 : 2 + r() * 1.5); b.since = g.q; g.fxq.push(['music', b.on, b.i]); }
  if (b.on) { const f = l[0], p = b.ways[b.w]; if (walkTo(g, f, b.i, p[0], p[1], 1.7 * v, dt)) b.w = (b.w + 1) % 4; b.trail.push([round(f.x * 100) / 100, round(f.z * 100) / 100, round(f.a * 100) / 100, round(f.y * 100) / 100]); if (b.trail.length > 30) b.trail.shift(); l.slice(1).forEach((o, n) => { const t = b.trail[most(0, b.trail.length - 1 - 13 * (n + 1))]; if (t) [o.x, o.z, o.a, o.y] = t; }); for (const o of l) { o.act = ACT.cheer; for (const s of in_) if (!hid(g, s) && away(o, g.b[s]) < 0.75) harm(g, s, 20, FOE.band); } return; }
  for (const o of l) { o.act = ACT.freeze; const s = nearest(g, o, (q) => g.at[q] === b.i); if (s >= 0) turnTo(o, g.b[s].x - o.x, g.b[s].z - o.z, dt, 3); }
  if (g.q - b.since > 0.6) for (const s of in_) if (!hid(g, s) && g.speed[s] > 0.6 && !(g.hurt[s] > g.q)) { if (!harm(g, s, 35, FOE.band)) continue; g.stat[s].caught++; if (up(g, s)) { const R = roomOf(g, b.i), p = inside(tower(g).doors[b.i], R, 1); warp(g, s, p[0], R.y, p[1]); g.stun[s] = g.q + 0.5; } }
}

// ---------------------------------------------------------------- the roof: one minute until the helicopter is there
export function roof(g, R) { const m = R.marks.find((q) => q.n === 'helipad'), [x, z] = m ? [m.x, m.z] : mid(R), t = g.opts.hunt ? 30 : 60; g.roof = { i: R.i, heli: g.q + t, land: 0, x, y: R.y, z, next: g.q + 5, boss: g.q + t - 32 }; say(g, 'pilot', 'roof', t); g.fxq.push(['roof']); g.evs.push({ e: 'roof' }); }
const beam = (g, f) => { let n = 0; for (const s of alive(g)) { if (!(g.flag[s] & 8) || g.batt[s] <= 0) continue; const b = g.b[s], dx = f.x - b.x, dz = f.z - b.z, d = hypot(dx, dz); if (d < 12 && abs(bend(atan2(dx, dz) - g.yaw[s])) < 0.24 + 0.5 / most(1, d) && abs(g.pitch[s]) < 0.7) n++; } return n; };
function rooftop(g, dt, r) {
  const o = g.roof, R = roomOf(g, o.i), here = alive(g).filter((s) => g.at[s] === o.i), v = 1; void v; if (!o.land && g.q >= o.heli) { o.land = 1; o.off = g.q + 26; g.fxq.push(['heli']); say(g, 'pilot', 'land'); }
  if (!o.land && g.opts.hunt !== true && g.q > o.next) { const n = g.foes.filter((f) => f.k === FOE.crowd).length; if (n < 5 + g.N * 1.5) { const side = floor(r() * 4), u = 0.12 + r() * 0.76, x = side === 0 ? R.x0 + 0.7 : side === 1 ? R.x1 - 0.7 : R.x0 + (R.x1 - R.x0) * u, z = side === 2 ? R.z0 + 0.7 : side === 3 ? R.z1 - 0.7 : R.z0 + (R.z1 - R.z0) * u; const k = R.nav.free(x, z, 10); if (k >= 0) { const p = R.nav.at(k); spawn(g, 'crowd', o.i, ...p, { st: 'climb', act: ACT.climb, t: g.q, more: floor(r() * 8), a: atan2(o.x - p[0], o.z - p[1]), lit: 0 }); g.fxq.push(['grunt', g.foes.at(-1).id]); } } o.next = g.q + (2.6 + r() * 1.6) / (0.65 + 0.35 * here.length); }
  if (!o.land && !g.opts.hunt && g.N > 1 && o.boss && g.q > o.boss) { o.boss = 0; const p = inside(tower(g).doors[o.i], R, 1); spawn(g, 'sec', o.i, ...p, { st: 'boss' }); say(g, 'sec', 'boss'); g.fxq.push(['siren', o.i]); }
  if (o.land && (g.q > o.off || (!here.length && !all(g).some((s) => up(g, s) && g.at[s] > o.i - 6)))) { const out = all(g).filter((s) => g.st[s] === 'safe'); if (out.length || g.q > o.off) finish(g, out.length ? (g.opts.hunt ? 'humans' : 'out') : g.opts.hunt ? 'zombies' : null, out.length ? 'roof' : 'missed'); }
}
function climber(g, f, dt, v) {
  if (f.st === 'climb') { f.act = ACT.climb; if (g.q - f.t > 1.3) { f.st = 'walk'; f.act = 0; } return; } if (f.st === 'fall') { f.act = ACT.hit; if (g.q - f.t > 0.9) f.gone = 1; return; } const n = beam(g, f); f.lit = most(0, f.lit + (n ? least(2, n) : -0.5) * dt); if (f.lit > 1.9) { f.st = 'fall'; f.t = g.q; g.fxq.push(['fall', f.id]); return; }
  const s = nearest(g, f, (q) => g.at[q] === f.i && !hid(g, q)); if (s < 0) return; f.act = n ? ACT.hit : ACT.reach; walkTo(g, f, f.i, g.b[s].x, g.b[s].z, (n ? 0.25 : 1.9) * v, dt); if (!n && away(f, g.b[s]) < 0.9) grab(g, f, s, 18, 1.5);
}

// ---------------------------------------------------------------- Last one human: players who have turned
export function turn(g, by) { const l = alive(g); if (l.length < 2) return; const s = l[floor(Math.random() * l.length)]; void by; g.hunter = s; change(g, s); say(g, 'grp', 'turned'); }
export function change(g, s) { g.st[s] = 'turned'; g.hp[s] = 100; g.sit[s] = null; quit(g, s); g.stun[s] = g.q + 2.5; g.cool[s] = g.q + 3; g.fxq.push(['turned', s]); g.evs.push({ e: 'turned', s }); note(g, s, 'you'); touch(g, 'crew', 'go'); }
export function swipe(g, s) { if (g.cool[s] > g.q || g.stun[s] > g.q) return false; g.cool[s] = g.q + 1; g.fxq.push(['swipe', s]); const b = g.b[s], y = g.yaw[s]; for (const i of alive(g)) { const e = g.b[i], dx = e.x - b.x, dz = e.z - b.z, d = hypot(dx, dz); if (d > 1.55 || abs(e.y - b.y) > 1.3 || (d > 0.5 && (dx * sin(y) + dz * cos(y)) / d < 0.4)) continue; if (hid(g, i)) leave(g, i); if (harm(g, i, 50, FOE.hunter)) { g.cool[s] = g.q + 2.4; g.pts[s] += 10; g.stat[s].helped++; } return true; } return true; }
export function shortcut(g, s) { // through the lift shaft, to just behind the others
  if ((g.vent?.[s] ?? AGO) > g.q) return false; const l = alive(g).map((i) => g.at[i]); if (!l.length) return false; let i = most(0, least(...l) - 1); while (i > 0 && !isOpen(g, i)) i--; if (g.at[s] >= i) return false; (g.vent ||= {})[s] = g.q + 20; const R = roomOf(g, i), p = R.k === 'land' ? [R.climb[0][0], R.climb[0][2]] : tower(g).doors[i] ? inside(tower(g).doors[i], R, 0.8) : mid(R); warp(g, s, p[0], R.y, p[1]); g.fxq.push(['vent', s, i]); return true;
}
