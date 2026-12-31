// Paint Job: the hundred visitors. They look at paintings, take photos, sit, talk, have a coffee, go to the restroom, get lost, and run when something frightens them.
// Thieves hide among them, so they walk just as fast and do just what thieves can do as well.
import { FRAMES, SEATS, LOOKS, STALLS, ROOMS, ROOM, UP } from '../../public/js/gallery/map.js';
import { World, ACT, bend, clamp, LOOKS_, TINTS } from '../../public/js/gallery/play.js';
import * as N from './gallerynav.js';

const minds = new WeakMap(), W = new World(), { sin, cos, hypot, atan2, PI, floor, abs } = Math;
export const SPOTS = []; // everything a visitor can go to. kind, x y z, a: where they look then, f: which frame, seat, stall
let ready = false;
function spots() {
  if (ready) return; ready = true; N.build(); const add = (o) => { const n = N.node(o.x, o.y, o.z, 0.8); if (n < 0) return; if (o.kind === 'view' && hypot(N.px(n) - o.x, N.pz(n) - o.z) > 0.6) return; SPOTS.push({ ...o, i: SPOTS.length, n, r: ROOMS[N.ROOM_[n]].k, up: o.y > 3 ? 1 : 0 }); };
  for (const f of FRAMES) { const y = ROOM[f.r].y; for (const [d, s] of [[1.7, 0], [2.3, -1.05], [2.3, 1.05], [2.9, -0.3], [2.6, 2.1]]) { const x = f.x + sin(f.a) * d + cos(f.a) * s, z = f.z + cos(f.a) * d - sin(f.a) * s; add({ kind: 'view', x, y, z, a: atan2(f.x - x, f.z - z), f: f.i }); } }
  for (const l of LOOKS) { if (l.statue) for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.7, x = l.x + sin(a) * (l.r + 0.5), z = l.z + cos(a) * (l.r + 0.5); add({ kind: 'view', x, y: l.y, z, a: a + PI, f: -1 }); } else add({ kind: l.wash ? 'wash' : 'read', x: l.x, y: l.y, z: l.z, a: l.face + PI, f: -1 }); }
  for (const s of SEATS) { const x = s.x + sin(s.a) * s.d, z = s.z + cos(s.a) * s.d; add({ kind: 'sit', x, y: s.f, z, a: s.a, seat: s.i, f: -1 }); }
  for (const s of STALLS) add({ kind: 'stall', x: s.x, y: s.y, z: s.z, a: s.a, stall: s.i, f: -1 });
  for (const [x, z, l] of [[-9, 20, 0], [9, 17, 0], [-6, 8.6, 0], [6.6, 8.4, 0], [-8, -6, 0], [8, -6, 0], [-20, 9, 0], [-30, 10.4, 0], [20, 7.4, 0], [33, 11, 0], [-24.4, 24.6, 0], [29, 18.6, 0], [0, 10.6, 1], [-11.6, 0, 1], [11.6, 4, 1], [-30, 11, 1], [-22, -11, 1], [8, 19, 1], [28, 25, 1], [18, -11.4, 1], [32, 11.6, 1], [28, -21.4, 1]]) for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.4; add({ kind: 'talk', x: x + sin(a) * 0.78, y: l ? UP : 0, z: z + cos(a) * 0.78, a: a + PI, f: -1, circle: `${x},${z},${l}` }); }
  for (const [x, z, l] of [[-34, -18, 0], [-26, -17.6, 0], [-33, -25.6, 0], [22, -18, 0], [18, -24.6, 0], [28, -18.4, 0], [34, 27, 0], [11.4, -22.6, 1]]) add({ kind: 'lost', x, y: l ? UP : 0, z, a: 0, f: -1 }); // behind doors that say staff only
}
const BY = { view: 5.2, sit: 3, talk: 1.9, read: 1.9, wash: 0.5, stall: 0.5, lost: 0.55 }, IN = { lobby: 0.9, cafe: 0.8, shop: 0.8, atrium: 0.3 }; // how much they like what, and where
const FREE = { go: 1, do: 1, sit: 1, wait: 1 };
export const sits = (g, kind, i) => { const M = mind(g); for (const s of SPOTS) if (s[kind] === i && s.kind === (kind === 'seat' ? 'sit' : 'stall')) { const k = M.busy.get(s.i); return k != null && (kind === 'stall' ? g.pp[k].on === 'do' : g.pp[k].on === 'sit'); } return false; };
export const stalls = (g) => { const M = mind(g), o = STALLS.map(() => false); for (const s of SPOTS) if (s.kind === 'stall') { const k = M.busy.get(s.i); if (k != null && g.pp[k].on === 'do' && g.pp[k].at === s.i) o[s.stall] = true; } return o; };
export const stallOf = (g, k) => { const p = g.pp[k], s = p.on === 'do' && p.at != null ? SPOTS[p.at] : null; return s?.kind === 'stall' ? s.stall : -1; };
export function disturb(g, kind, i, r) { const M = mind(g); for (const s of SPOTS) if (s.kind === 'stall' && s.stall === i) { const k = M.busy.get(s.i); if (k != null && g.pp[k].on === 'do') shout(g, k, r); } }
// Somebody ran into them. Returns false when they lie on the floor already
export function tip(g, k, r) { const p = g.pp[k], M = mind(g); if (!FREE[p.on] && p.on !== 'panic') return false; if (M.of[k].spot != null && M.busy.get(M.of[k].spot) === k) M.busy.delete(M.of[k].spot); M.of[k].spot = null; M.of[k].path = null; if (p.on === 'sit') up(p); p.on = 'down'; p.act = ACT.tumble; p.t = 1.6 + r() * 0.5; p.then = 1; return true; }
const up = (p) => { const s = SPOTS[p.at]; if (s) { p.x = N.px(s.n); p.z = N.pz(s.n); p.y = N.H[s.n]; } p.at = null; };
const mind = (g) => { let M = minds.get(g); if (!M) { spots(); M = { of: g.pp.map(() => ({})), busy: new Map(), grid: new Map() }; minds.set(g, M); g.pp.forEach((p, k) => { if (p.who < 0 && p.on === 'sit' && p.at != null) M.busy.set(p.at, k); }); } return M; };
export const taken = (g, i) => mind(g).busy.get(i);

// ---------------------------------------------------------------- a new round: people everywhere
export function fill(g, r, order) { // order: -1 for a visitor, otherwise the seat of a player. Nobody can tell from the place in the row who is who
  spots(); minds.delete(g); g.pp = order.map((who) => (who >= 0 ? { x: 0, y: 0, z: 0, a: 0, act: 0, h: 0, who, look: 0, tint: 0 } : { x: 0, y: 0, z: 0, a: r() * 6.28, act: 0, h: 0, who, look: floor(r() * LOOKS_), tint: floor(r() * TINTS), s: 1.95 + r() * 0.35, on: 'go', t: 0, pal: -1 })); const M = mind(g);
  const l = g.pp.map((p, k) => k).filter((k) => g.pp[k].who < 0); for (let i = 0; i < l.length; i++) { const u = r(); if (u < 0.3 && i + 1 < l.length) { g.pp[l[i + 1]].pal = l[i]; if (u < 0.08 && i + 2 < l.length) { g.pp[l[i + 2]].pal = l[i]; i++; } i++; } } // some come in twos and threes
  for (const k of l) { const p = g.pp[k], s = choose(g, M, k, r, true); if (!s) continue; Object.assign(p, { x: N.px(s.n), y: N.H[s.n], z: N.pz(s.n) }); arrive(g, M, k, s, r); p.t *= r(); if (r() < 0.45) leave(g, M, k, r); }
}
const free = (M, s) => !M.busy.has(s.i);
function choose(g, M, k, r, any = false) {
  const p = g.pp[k], lead = p.pal >= 0 ? M.of[p.pal] : null, ls = lead?.spot != null ? SPOTS[lead.spot] : null; if (ls && ls.kind !== 'stall') { const near = SPOTS.filter((s) => s.kind !== 'stall' && s.kind !== 'lost' && s.kind !== 'wash' && s.up === ls.up && hypot(s.x - ls.x, s.z - ls.z) < 4.5 && free(M, s)); if (near.length) { const same = near.filter((s) => (s.f >= 0 && s.f === ls.f) || (s.circle && s.circle === ls.circle)); return (same.length ? same : near)[floor(r() * (same.length || near.length))]; } }
  let best = null, top = -1e9; for (let t = 0; t < 9; t++) { const s = SPOTS[floor(r() * SPOTS.length)]; if (!free(M, s) || (s.kind === 'lost' && r() > 0.5)) continue; const d = any ? 0 : hypot(s.x - p.x, s.z - p.z) + abs(s.y - p.y) * 4; if (!any && d < 2.5) continue; const v = Math.log(BY[s.kind] || 1) * 0.9 - d * 0.05 + r() * 2.4 + (IN[s.r] || 0) + (s.f >= 0 && g.fr?.[s.f]?.s === 3 && s.f !== M.of[k].seen ? 0.7 : 0); if (v > top) { top = v; best = s; } } return best; // a new painting makes people curious
}
const STAFF = (n) => { const d = N.DOOR_[n]; return ROOMS[N.ROOM_[n]].staff || d ? 14 : 0; }, NEVER = (n) => (ROOMS[N.ROOM_[n]].staff || N.DOOR_[n] ? -1 : 0), OPEN = new Set(['w1', 'w2', 'e1', 'e2', 'storage', 'office', 'kitchen', 'closet']);
// On the way to a place. Returns whether there is a way
function go(g, M, k, s, cost) { const p = g.pp[k], m = M.of[k], a = N.node(p.x, p.y, p.z, 2), t = N.path(a, s.n, cost || (s.kind === 'lost' || ROOMS[N.ROOM_[a]]?.staff ? STAFF : NEVER)); if (!t) return false; if (m.spot != null && M.busy.get(m.spot) === k) M.busy.delete(m.spot); m.path = N.corners(t); m.i = 0; m.spot = s.i; m.still = 0; m.far = N.length(t); M.busy.set(s.i, k); return true; }
export function leave(g, M, k, r) {
  const p = g.pp[k], m = M.of[k]; if (p.on === 'sit') { const s = SPOTS[p.at]; if (s) { p.x = N.px(s.n); p.z = N.pz(s.n); p.y = N.H[s.n]; } } if (m.spot != null && M.busy.get(m.spot) === k) M.busy.delete(m.spot); m.spot = null; p.at = null; p.act = 0; p.on = 'go'; for (let t = 0; t < 3; t++) { const s = choose(g, M, k, r); if (s && go(g, M, k, s)) return; } p.on = 'wait'; p.t = 1.5 + r() * 2;
}
function arrive(g, M, k, s, r) {
  const p = g.pp[k], m = M.of[k]; m.path = null; p.at = s.i; m.spot = s.i; M.busy.set(s.i, k); p.a = s.a; const u = r();
  if (s.kind === 'sit') { const q = SEATS[s.seat]; p.on = 'sit'; p.x = q.x; p.z = q.z; p.y = q.f; p.a = q.a; p.act = u < 0.3 && q.f < 1 && q.x > 14 && q.z > 14 ? ACT.drink : ACT.sit; p.t = 14 + r() * 26; return; }
  p.on = 'do'; p.t = 7 + r() * 15; if (s.kind === 'stall') { p.act = ACT.sit; p.t = 12 + r() * 14; return; } if (s.kind === 'wash') { p.act = ACT.wash; p.t = 3 + r() * 3; return; } if (s.kind === 'talk') { p.act = u < 0.7 ? ACT.talk : ACT.laugh; p.t = 9 + r() * 16; return; } if (s.kind === 'read') { p.act = u < 0.6 ? ACT.think : ACT.look; return; } if (s.kind === 'lost') { p.act = ACT.think; p.t = 3 + r() * 5; return; }
  const f = s.f >= 0 && g.fr ? g.fr[s.f] : null; if (f?.s === 2) { shout(g, k, r); g.evs?.push({ empty: s.f, k }); return; } M.of[k].seen = s.f; if (f?.s === 3 && r() < (1 - (f.pct || 0) / 100) * 0.85) { p.act = r() < 0.6 ? ACT.laugh : ACT.point; p.t = 5 + r() * 5; return; } // a bad fake makes them laugh
  p.act = u < 0.42 ? ACT.look : u < 0.62 ? ACT.think : u < 0.82 ? ACT.phone : u < 0.92 ? ACT.point : ACT.talk; if (p.act === ACT.phone) p.t = 3 + r() * 4;
}

// ---------------------------------------------------------------- when something happens
export function shout(g, k, r, x, z) { const p = g.pp[k], M = mind(g); if (p.who >= 0) return; if (p.on === 'sit') { const s = SPOTS[p.at]; if (s) { p.x = N.px(s.n); p.z = N.pz(s.n); p.y = N.H[s.n]; } } M.of[k].path = null; p.on = 'shout'; p.act = ACT.shout; p.t = 2.4; if (x != null) p.a = atan2(x - p.x, z - p.z); }
// Everybody close by runs away from a point. far: how close is close
export function scare(g, x, y, z, far, r, but = -1) {
  const M = mind(g); g.pp.forEach((p, k) => { if (p.who >= 0 || k === but || p.by != null || abs(p.y - y) > 3.2) return; const d = hypot(p.x - x, p.z - z); if (d > far || ['panic', 'fall', 'down'].includes(p.on)) return; if (d > far * 0.6 && r() < 0.35) return; flee(g, M, k, x, z, r, d); });
}
function flee(g, M, k, x, z, r, d = 5) {
  const p = g.pp[k], m = M.of[k]; if (p.on === 'sit') { const s = SPOTS[p.at]; if (s) { p.x = N.px(s.n); p.z = N.pz(s.n); p.y = N.H[s.n]; } p.at = null; } m.wait = 0.1 + d * 0.04 + r() * 0.35; p.left = 7 + r() * 6; p.act = ACT.panic;
  if (p.y > UP - 0.3 && r() < 0.5) { // somebody always goes over the glass
    for (const [ax, az, ux, uz] of [[-9, p.z, 1, 0], [9, p.z, -1, 0], [p.x, 8, 0, -1]]) { if (ux ? p.z < -8 || p.z > 7 : abs(p.x) > 8) continue; const q = hypot(p.x - ax, p.z - az); if (q > 3.4 || (ux ? (p.x - ax) * ux > 0.2 : (p.z - az) * uz > 0.2)) continue; const tx = ax + ux * 2.2 + (r() - 0.5), tz = az + uz * 2.2 + (r() - 0.5), n = N.at(tx, 0, tz); if (n < 0) continue; p.on = 'fall'; p.t = 0; m.f = [p.x, p.y, p.z, N.px(n), N.H[n], N.pz(n), 0.25 + q / 4.6]; if (m.spot != null) M.busy.delete(m.spot); m.spot = null; m.path = null; return; }
  }
  p.on = 'panic'; let best = null, top = -1e9; for (let t = 0; t < 14; t++) { const s = SPOTS[floor(r() * SPOTS.length)]; if (s.kind === 'lost' || s.kind === 'stall' || !free(M, s)) continue; const e = hypot(s.x - x, s.z - z), c = hypot(s.x - p.x, s.z - p.z) + abs(s.y - p.y) * 5, dot = ((s.x - p.x) * (p.x - x) + (s.z - p.z) * (p.z - z)) / ((c || 1) * (hypot(p.x - x, p.z - z) || 1)), v = Math.min(e, 30) * 0.12 - c * 0.05 + dot * 1.6 + r(); if (v > top) { top = v; best = s; } }
  if (!best || !go(g, M, k, best)) { p.on = 'wait'; p.t = 2; }
}
// A guard has let go of them: they sit on the floor for a moment, then they run.
export function dropped(g, k, r) { const p = g.pp[k]; p.by = null; const n = N.node(p.x, p.y - 1.2, p.z, 3); if (n >= 0) { p.x = N.px(n); p.y = N.H[n]; p.z = N.pz(n); } p.on = 'down'; p.act = ACT.dazed; p.t = 1.6 + r() * 0.6; p.then = 1; }
export function lifted(g, k) { const M = mind(g), m = M.of[k], p = g.pp[k]; if (m.spot != null && M.busy.get(m.spot) === k) M.busy.delete(m.spot); m.spot = null; m.path = null; p.on = 'held'; p.act = ACT.held; p.at = null; }

// ---------------------------------------------------------------- a step in time for all of them
const R = 0.3;
export function tick(g, dt, r) {
  const M = mind(g), G = M.grid; G.clear(); g.pp.forEach((p, k) => { if (p.by != null || p.out) return; const c = cell(p.x, p.y, p.z), l = G.get(c); l ? l.push(k) : G.set(c, [k]); });
  for (let k = 0; k < g.pp.length; k++) {
    const p = g.pp[k]; if (p.who >= 0 || p.on === 'held') continue; const m = M.of[k]; p.t -= dt;
    if (p.on === 'go' || p.on === 'panic') {
      if (m.wait > 0) { m.wait -= dt; continue; } if (!m.path) { p.on = 'wait'; p.t = 0.5 + r(); continue; } if (p.on === 'panic') { p.left -= dt; if (r() < dt * 0.05) { p.on = 'down'; p.act = ACT.tumble; p.t = 1.3; p.then = 1; continue; } if (p.left <= 0) { p.on = 'go'; p.act = 0; } }
      if (walk(g, M, k, p, m, dt, r)) { const s = SPOTS[m.spot]; if (p.on === 'panic') { p.on = 'wait'; p.act = ACT.dazed; p.t = 1.5 + r() * 1.5; m.path = null; } else if (s) arrive(g, M, k, s, r); }
    } else if (p.on === 'fall') { const [x0, y0, z0, x1, y1, z1, T] = m.f; p.t += dt * 2; const u = clamp(p.t / T), v = Math.max(0, p.t - T * 0.6); p.x = x0 + (x1 - x0) * u; p.z = z0 + (z1 - z0) * u; p.y = y0 + Math.sin(Math.min(1, u) * PI) * 0.9 - 9 * v * v; p.act = ACT.panic; p.a = atan2(x1 - x0, z1 - z0); if (p.y <= y1 && p.t > T * 0.6) { p.y = y1; p.x = x1; p.z = z1; p.on = 'down'; p.act = ACT.tumble; p.t = 2; p.then = 1; } }
    else if (p.t <= 0) { if (p.on === 'shout' || (p.on === 'down' && p.then)) { p.then = 0; flee(g, M, k, p.x + sin(p.a) * 2, p.z + cos(p.a) * 2, r); } else leave(g, M, k, r); }
    else if (p.on === 'do' && (p.act === ACT.look || p.act === ACT.think || p.act === ACT.talk || p.act === ACT.laugh) && r() < dt * 0.12) { const s = SPOTS[p.at]; p.act = s?.kind === 'talk' ? (r() < 0.65 ? ACT.talk : ACT.laugh) : r() < 0.6 ? ACT.look : r() < 0.6 ? ACT.think : ACT.point; }
  }
}
const cell = (x, y, z) => floor((x + 50) / 1.5) * 4096 + floor((z + 50) / 1.5) * 4 + (y > 2.8 ? 1 : 0);
function walk(g, M, k, p, m, dt, r) {
  let n = m.path[m.i]; if (n == null) return true; let dx = N.px(n) - p.x, dz = N.pz(n) - p.z, d = hypot(dx, dz); const last = m.i === m.path.length - 1; if (d < (last ? 0.18 : 0.42)) { m.i++; if (last) return true; n = m.path[m.i]; dx = N.px(n) - p.x; dz = N.pz(n) - p.z; d = hypot(dx, dz) || 1; }
  let ux = dx / (d || 1), uz = dz / (d || 1), v = p.on === 'panic' ? 4.7 : p.s; if (last && d < 0.7) v *= 0.6; let sx = 0, sz = 0, slow = 1; const gx = floor((p.x + 50) / 1.5), gz = floor((p.z + 50) / 1.5), fl = p.y > 2.8 ? 1 : 0;
  for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) for (const q of M.grid.get(i * 4096 + j * 4 + fl) || []) {
    if (q === k) continue; const o = g.pp[q], ex = o.x - p.x, ez = o.z - p.z, e = hypot(ex, ez); if (e > 1.35 || abs(o.y - p.y) > 1) continue; if (e < 0.02) { sx += r() - 0.5; sz += r() - 0.5; continue; } const f = (ex * ux + ez * uz) / e; if (e < R * 2.1) { sx -= (ex / e) * 1.5; sz -= (ez / e) * 1.5; } if (f < 0.2) continue; const side = ex * uz - ez * ux, c = side > -0.05 ? -1 : 1, w = (1.35 - e) * f * 1.5; sx += uz * c * w; sz -= ux * c * w; if (f > 0.85 && e < 0.85) slow = Math.min(slow, 0.45);
  }
  ux += sx; uz += sz; const l = hypot(ux, uz) || 1; ux /= l; uz /= l; const sp = v * slow * dt; let x = p.x + ux * sp, z = p.z + uz * sp, c = N.at(x, p.y, z); if (c < 0) { c = N.at(x, p.y, p.z); if (c >= 0) z = p.z; else { c = N.at(p.x, p.y, z); if (c >= 0) x = p.x; else { x = p.x; z = p.z; } } }
  const gone = hypot(x - p.x, z - p.z); if (gone > 1e-4) { const w = atan2(x - p.x, z - p.z), q = bend(w - p.a); p.a = bend(p.a + clamp(q, -9 * dt, 9 * dt)); } p.x = x; p.z = z; if (c >= 0) { if (c < N.H.length / 3 || c >= (N.H.length / 3) * 2) p.y = N.H[c]; else { const f = W.floor(x, p.y, z, 0.5); if (f) p.y = f.y; } }
  m.still = gone < sp * 0.35 ? (m.still || 0) + dt : Math.max(0, (m.still || 0) - dt); if (m.still > 1.6) { m.still = 0; if (p.on === 'panic' || !SPOTS[m.spot]) { p.on = 'wait'; p.act = 0; p.t = 0.6; m.path = null; } else if (r() < 0.5) leave(g, M, k, r); else { const s = SPOTS[m.spot]; go(g, M, k, s); } }
  return false;
}
// Which door a visitor who got lost walks through right now: those stand open for them.
export const doors = (g) => { const l = []; g.pp.forEach((p) => { if (p.who >= 0 || p.on !== 'go') return; const n = N.at(p.x, p.y, p.z); if (n >= 0 && N.DOOR_[n]) l.push(N.DOOR_[n] - 1); }); return l; };
