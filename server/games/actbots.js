// Act Natural: the computer players. They hide where a thing like that could stand, sit still, run when they are found; and they look, listen and doubt when they seek. They only use what a person could notice.
import * as N from './actnav.js';
import { World, step, eye, bend, stand, tints, clear, settle, dress, KINDS, SLOTS, TRICKS, TOOLS, REACH, STEP } from '../../public/js/act/play.js';
import { PLACES, HALF, tile } from '../../public/js/act/map.js';
import { all, far, hides, lot, own, turn, put, shoot, use, closes, speed, fit, whistle } from './act.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// How good they are, from easy to unbeatable. look: seconds between two looks, eye: how fast something becomes suspicious, hit: how often they hit somebody who runs, wide: how far to the side they see, react: seconds before the shot, spin: how fast they turn, itch: seconds between two shots at nothing in particular,
// ear: how exactly they hear where a whistle comes from (metres off at 30 m), note: how much a thing that flinches tells them, mem: seconds they remember it. odd: how often they hide where nothing like that belongs, calm: how long they stand it when somebody looks at them, wit: how well they use their trick, stop: how often they stand still the moment somebody could see them walk. far: from how far they notice that a thing moves
export const GRADES = [
  { look: 0.4, eye: 0.23, hit: 0.4, far: 11, wide: 0.75, react: [1, 0.9], spin: 2.6, itch: 9, ear: 13, mem: 9, odd: 0.62, calm: 2.2, wit: 0.2, stop: 0, tries: 2, note: 0.3 },
  { look: 0.28, eye: 0.35, hit: 0.6, far: 15, wide: 0.95, react: [0.6, 0.6], spin: 4.2, itch: 7, ear: 8, mem: 15, odd: 0.25, calm: 7, wit: 0.5, stop: 0.3, tries: 5, note: 0.55 },
  { look: 0.2, eye: 0.36, hit: 0.8, far: 21, wide: 1.1, react: [0.35, 0.35], spin: 7, itch: 6, ear: 5.5, mem: 24, odd: 0.06, calm: 30, wit: 0.85, stop: 0.85, tries: 10, note: 0.85 },
  { look: 0.14, eye: 0.75, hit: 0.95, far: 28, wide: 1.35, react: [0.12, 0.12], spin: 13, itch: 5, ear: 1.8, mem: 45, odd: 0, calm: 99, wit: 1, stop: 1, tries: 18, note: 1.2 },
];
const grade = (g, i) => GRADES[g.lvl[i]];
export const warm = () => N.warm();
export function trick(g, i, r) { return Math.floor(r() * TRICKS.length); }
export function tool(g, i, r) { return Math.floor(r() * TOOLS.length); }
export function where(g, i, r) { return Math.floor(r() * 16); }
export function spot(x, y, z) { N.build(); const n = N.node(x, y, z); return n < 0 ? [x, y, z] : [N.X[n], N.Y[n], N.Z[n]]; }

// ---------------------------------------------------------------- what they know about the lot of this round
export function dressed(g, R) {
  N.build(); const T = (R.tight = new Uint8Array(N.count)); for (const t of [...R.slots, ...R.odd.values()]) if (t?.solid) N.cover(t, (n, v) => { if (T[n] < v) T[n] = v; });
  R.of = Array.from({ length: 16 }, () => new Map()); for (const t of R.slots) if (t && t.y < 2.2) { const m = R.of[tile(t.x, t.z)]; m.get(t.kind)?.push(t) || m.set(t.kind, [t]); } R.free = [];
}
// Something was shot off its place.
export function lost(R, t) { const m = R.of[tile(t.x, t.z)], l = m.get(t.kind), i = l ? l.indexOf(t) : -1; if (i < 0) return; l.splice(i, 1); if (!l.length) m.delete(t.kind); }
// Empty places on the floor of a part of the lot where something could stand, each with what would look natural there.
function spots(g, k) {
  const R = lot(g); if (R.free[k]) return R.free[k]; const l = []; SLOTS.forEach((s, i) => { if (s.base != null || R.slots[i] || s.y > 5 || tile(s.x, s.z) !== k || g.off.includes(i)) return; const n = N.node(s.x, s.y, s.z); if (n < 0 || Math.abs(N.Y[n] - s.y) > 0.5 || Math.hypot(N.X[n] - s.x, N.Z[n] - s.z) > 1.6 || R.tight[n] > 1) return;
    for (const kind of s.kin) { if (KINDS[kind].wall || !R.of[k].has(kind)) continue; const t = stand(s, kind, tints(s, kind)[0]); if (clear(R.w, s, t)) { l.push({ s, kind, n, x: s.x, y: s.y, z: s.z }); break; } } }); return (R.free[k] = l);
}
export const study = (g) => { const R = lot(g); for (let k = 0; k < 16; k++) if (!R.free[k]) return spots(g, k); }; // a part of the lot at a time while everybody chooses
// How strange a thing looks where it stands: 0 as if it had always been there, 1 in the middle of nowhere.
export function odd(g, i, t) {
  const R = lot(g), K = KINDS[t.kind]; if (K.wall) return 0.12; let v = 0.8; for (const s of near(t.x, t.z)) if (s.base == null && Math.abs(s.y - t.y) < 0.4 && s.kin.includes(t.kind)) { const d = Math.hypot(s.x - t.x, s.z - t.z), q = K.round ? 0 : Math.abs(bend(s.a - t.a)); if (d < 0.7) v = Math.min(v, clamp(d * 0.35 + Math.max(0, q - 0.2) * 0.4, 0, 0.6)); }
  let twin = 0, wall = false; R.w.round(t.x, t.z, 3, (s) => { if (s.thing) { if (s.kind === t.kind && s.id !== t.id) twin++; } else if (s.wall && s.y1 > t.y + 1) wall = true; }, true); if (wall) v *= 0.72; if (twin) v *= twin > 1 ? 0.6 : 0.75; if (!R.of[tile(t.x, t.z)].has(t.kind)) v = Math.min(1, v + 0.25); return v;
}
const GRID = new Map(); SLOTS.forEach((s) => { if (s.base != null) return; const k = Math.floor(s.x / 4) * 1000 + Math.floor(s.z / 4); GRID.get(k)?.push(s) || GRID.set(k, [s]); });
function* near(x, z) { const a = Math.floor(x / 4), b = Math.floor(z / 4); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) yield* GRID.get(i * 1000 + j) || []; }

// ---------------------------------------------------------------- walking
function goTo(g, i, n, hide) { const m = g.mind[i], b = g.b[i], a = N.node(b.x, b.y, b.z), T = lot(g).tight; if (a < 0 || n < 0) return false; const p = N.path(a, n, (q) => (T[q] ? (T[q] > 1 ? 24 : 1.2) : 0) + (hide && g.shut.length && g.shut.includes(tile(N.X[q], N.Z[q])) ? 5 : 0), 26000); if (!p) return false; m.path = p; m.k = Math.min(1, p.length - 1); m.goal = n; m.still = 0; m.sweep = 0; return true; }
const straight = (w, x, y, z, n, R) => { const dx = N.X[n] - x, dz = N.Z[n] - z, d = Math.hypot(dx, dz), k = Math.ceil(d / 0.6); if (Math.abs(N.Y[n] - y) > 0.5) return false; for (let q = 1; q <= k; q++) { const px = x + (dx * q) / k, pz = z + (dz * q) / k, f = w.floor(px, y, pz, 0.4); if (!f || Math.abs(f.y - y) > 0.42 || !w.fits(px, f.y + 0.03, pz, R)) return false; } return true; };
// One step along the way. Returns true while there is still some of it left.
function follow(g, i, m, b, dt, r, w, stop = false) {
  let gx = 0, gz = 0, jump = false, busy = false; const mine = own(g, i);
  if (!stop && m.path && m.k < m.path.length) {
    busy = true; if (g.q >= (m.cut ?? -99)) { m.cut = g.q + 0.25; for (let t = Math.min(m.path.length - 1, m.k + 4); t > m.k; t--) if (straight(w, b.x, b.y, b.z, m.path[t], b.r + 0.07)) { let ok = true; for (let s = m.k; s < t; s++) if (N.kind(m.path[s], m.path[s + 1])) ok = false; if (ok) { m.k = t; break; } } }
    const n = m.path[m.k], dx = N.X[n] - b.x, dz = N.Z[n] - b.z, d = Math.hypot(dx, dz); if (d < 0.45 && Math.abs(N.Y[n] - b.y) < 1.4) { m.k++; if (m.k >= m.path.length) busy = false; } else { gx = dx / (d || 1); gz = dz / (d || 1); if (m.k > 0 && N.kind(m.path[m.k - 1], n) === 1 && b.on) jump = N.Y[n] > b.y - 0.3 && g.q > (m.hop ?? -99); if (jump) m.hop = g.q + 0.3; }
    m.tick = (m.tick || 0) + dt; if (m.tick > 0.5) { if (busy && Math.hypot(b.x - (m.ox ?? 1e9), b.z - (m.oz ?? 1e9)) < 0.35) { m.still = (m.still || 0) + 1; jump = true; const a = r() * 6.28; m.side = [Math.cos(a), Math.sin(a), g.q + 0.45]; if (m.still > 2) { m.path = null; busy = false; m.lost = (m.lost || 0) + 1; } } else m.still = 0; m.ox = b.x; m.oz = b.z; m.tick = 0; } if (m.side && m.side[2] > g.q) { gx = gx * 0.3 + m.side[0]; gz = gz * 0.3 + m.side[1]; }
  }
  if (!busy && b.on && Math.hypot(b.vx, b.vz) < 0.05 && !gx) { b.vx = b.vz = 0; return false; } b.sp = speed(g, i); const k = Math.max(1, Math.round(dt * 45)); for (let t = 0; t < k; t++) step(b, { x: gx, z: gz, jump: jump && t < 2, duck: false }, dt / k, w, mine); g.flag[i] = b.on ? 0 : 1; if (Math.hypot(gx, gz) > 0.2) m.to_ = Math.atan2(gx, gz); return busy;
}
const face = (g, i, yaw, pitch, fast, dt) => { const d = bend(yaw - g.yaw[i]), v = fast * dt; g.yaw[i] = bend(g.yaw[i] + clamp(d, -v, v)); g.pitch[i] += clamp(pitch - g.pitch[i], -v * 0.7, v * 0.7); return Math.abs(d) < 0.05 && Math.abs(pitch - g.pitch[i]) < 0.06; };

// How fast somebody has moved during the last second.
const quick = (g, j) => { const h = g.hist[j], b = g.b[j]; return h.length > 4 ? Math.hypot(b.x - h[0][1], b.z - h[0][3]) / Math.max(0.1, g.q - h[0][0]) : 0; };

// ---------------------------------------------------------------- the two sides
export function play(g, i, dt, r, w) {
  const m = g.mind[i], b = g.b[i]; fit(g, i); if (m.seed == null) { m.seed = r(); m.next = g.q + r() * 0.6; } if (g.hold[i] > g.q) return; if (g.role[i]) return seek(g, i, m, b, dt, r, w); return hide(g, i, m, b, dt, r, w);
}
export function go(g) { for (const i of all(g)) if (g.role[i]) g.mind[i] = {}; }

// Can one of the crew see this one right now?
function watched(g, i, w, most = 30) { const b = g.b[i], me = own(g, i), t = me || { x: b.x, y: b.y, z: b.z, w: 0.6, h: b.h }; let best = null, d0 = most; for (const j of all(g)) { if (g.role[j] !== 1 || g.hold[j] > g.q) continue; const e = g.b[j], d = far(e, b); if (d < d0 && (d < 3 || Math.abs(bend(Math.atan2(b.x - e.x, b.z - e.z) - g.yaw[j])) < 1.15) && w.sees([e.x, eye(e), e.z], t, me) > 0) { d0 = d; best = j; } } return best == null ? null : [best, d0]; }

// ---------------------------------------------------------------- hiding
function job(g, i, m, b, r, w) { // where to, and as what
  const R = lot(g), T = grade(g, i), k = m.at ?? tile(b.x, b.z), kinds = R.of[k]; m.at = k; m.job = null; if (!kinds.size) return;
  if (r() > T.odd) { let best = null, v0 = -99; const l = spots(g, k); for (let t = 0; t < T.tries * 2 && l.length; t++) { const s = l[Math.floor(r() * l.length)]; if (!kinds.has(s.kind) || m.been?.includes(s.s.i) || all(g).some((j) => j !== i && g.mind[j].job?.s === s.s.i)) continue; const d = flat(s, b), crowd = all(g).filter((j) => j !== i && hides(g, j) && flat(g.b[j], s) < 7).length, twins = kinds.get(s.kind).filter((q) => flat(q, s) < 5).length, v = r() * 1.5 + Math.min(3, twins) * 0.5 - d * (g.q > -8 ? 0.09 : 0.025) - crowd * 1.4 + (s.y > 1 ? 0.5 : 0); if (v > v0) { v0 = v; best = s; } }
    if (best) { const from = [...kinds.get(best.kind)].sort((p, q) => flat(p, b) + flat(p, best) - flat(q, b) - flat(q, best))[0], C = tints(best.s, best.kind), tint = C.includes(from.tint) || r() < 0.5 ? from.tint : (kinds.get(best.kind).find((q) => C.includes(q.tint)) || from).tint, t = stand(best.s, best.kind, tint), src = kinds.get(best.kind).find((q) => q.tint === tint) || from; if (clear(w, best.s, t)) { m.job = { s: best.s.i, src, kind: best.kind, tint, t, n: best.n }; (m.been ||= []).push(best.s.i); } } }
  if (!m.job) { const n = N.around(PLACES[k].x, PLACES[k].z, 20, r); if (n < 0) return; const l = [...kinds.keys()].filter((q) => !KINDS[q].wall && KINDS[q].h > 0.35), kind = l[Math.floor(r() * l.length)], src = kinds.get(kind)?.[0]; if (!src) return; m.job = { s: -1, src, kind, tint: src.tint, t: null, n, a: r() * 6.28 }; }
  m.why = 'copy'; m.late = g.q + 40;
}
const sees = (g, i, t, w, d = 7.5) => { const b = g.b[i]; return Math.hypot(t.x - b.x, t.z - b.z) < d && Math.abs(t.y - b.y) < 4 && w.sees([b.x, b.y + 1.7, b.z], t, t) > 0; };
function hide(g, i, m, b, dt, r, w) {
  const T = grade(g, i), a = g.as[i]; if (g.bare[i] || (g.phase === 'seek' && !a && !g.coat[i])) return flee(g, i, m, b, dt, r, w, T); const k = tile(b.x, b.z);
  if (a?.on) { if (g.q < m.next) return; m.next = g.q + 0.25 + r() * 0.2; return sit(g, i, m, b, r, w, T, a, k); }
  if (!m.job && g.q >= (m.wait ?? -99)) { m.wait = g.q + 0.5; job(g, i, m, b, r, w); if (m.job && !sees(g, i, m.job.src, w)) { const s = m.job.src, n = N.node(s.x, b.y > 2 ? s.y : 0, s.z); if (!goTo(g, i, n, true)) { m.job = null; m.lost = (m.lost || 0) + 1; } } }
  if (m.job && m.why === 'copy' && !m.job.src.in) { m.job = null; m.path = null; } const j = m.job; if (j && !m.path && m.why === 'copy' && a?.kind === j.kind) { m.why = 'walk'; goTo(g, i, j.n, true); }
  if (j && m.why === 'copy' && sees(g, i, j.src, w)) { if (turn(g, i, j.kind, j.tint)) { m.why = 'walk'; if (!goTo(g, i, j.n, true)) m.job = null; } else { m.job = null; m.path = null; } }
  if (g.phase === 'seek' && a && g.q >= m.next && !g.shut.includes(k) && !(rush(g, k) < 9)) { m.next = g.q + 0.25; if (T.stop && b.on && watched(g, i, w, 34) && r() < T.stop) { const s = settle(w, a.kind, a.tint, b.x, b.y, b.z, a.a); if (s && put(g, i, [s.x, s.y, s.z, s.a])) { m.held = g.q + 1 + r() * 1.5; b.vx = b.vz = 0; return; } } }
  const more = follow(g, i, m, b, dt, r, w); if (g.as[i] && !g.as[i].on) Object.assign(g.as[i], { x: b.x, y: b.y, z: b.z, a: Math.hypot(b.vx, b.vz) > 0.5 ? bend(g.as[i].a + clamp(bend(Math.atan2(b.vx, b.vz) - g.as[i].a), -4 * dt, 4 * dt)) : g.as[i].a, v: g.q }); if (m.to_ != null) face(g, i, m.to_, 0, 5, dt);
  if (j && m.why === 'walk' && !more) { m.path = null; let ok = false; if (j.t && Math.hypot(j.t.x - b.x, j.t.z - b.z) < 1.7) ok = put(g, i, [j.t.x, j.t.y, j.t.z, j.t.a]); if (!ok) { const s = settle(w, j.kind, j.tint, b.x, b.y, b.z, j.t ? j.t.a : j.a ?? 0); if (s) ok = put(g, i, [s.x, s.y, s.z, s.a]); } if (ok) { m.why = 'sit'; m.fear = 0; m.job = null; m.next = g.q + 0.4; } else { m.job = null; m.lost = (m.lost || 0) + 1; } }
  if (j && g.q > m.late) { m.job = null; m.path = null; }
  if ((m.lost || 0) > 4) { m.lost = 0; m.at = null; if (a) { const s = settle(w, a.kind, a.tint, b.x, b.y, b.z, a.a); if (s && put(g, i, [s.x, s.y, s.z, s.a])) { m.why = 'sit'; m.job = null; } } }
}
function sit(g, i, m, b, r, w, T, a, k) { // still as a thing. What could make somebody leave?
  if (g.phase !== 'seek') return; const by = watched(g, i, w), kt = TRICKS[g.trick[i]].k, ready = g.uses[i] > 0 && g.cool[i] <= g.q;
  if (m.held) { if ((by || g.q < m.held) && !(rush(g, k) < 9)) return; m.held = 0; const j = m.job; leaveIt(g, i, m); if (j) { m.late = g.q + 40; if (j.kind === a.kind) { m.why = 'walk'; if (goTo(g, i, j.n, true)) return; } else { m.why = 'copy'; if (goTo(g, i, N.node(j.src.x, 0, j.src.z), true)) return; } } m.job = null; m.why = 'copy'; return; }
  if (closes(g, k)) { const at = g.wrap.find((o) => o.l.includes(k)).at; if (!by || g.q > at - 7 - m.seed * 3) { const next = away(g, i, k, r); if (next != null) { m.at = next; m.been = []; g.as[i].on && leaveIt(g, i, m); const l = spots(g, next), s = l[Math.floor(r() * l.length)]; job(g, i, m, b, r, w); if (m.job) { m.why = m.job.kind === a.kind ? 'walk' : 'copy'; const o = m.why === 'walk' ? m.job.n : N.node(m.job.src.x, 0, m.job.src.z); if (!goTo(g, i, o, true)) m.job = null; } else if (s) goTo(g, i, s.n, true); } } return; }
  if (by && by[1] < 9) { m.fear = (m.fear || 0) + 0.35 * (by[1] < 4 ? 1.6 : 1); if (ready && r() < T.wit * 0.12) { if (kt === 'dark' && by[1] < 7) use(g, i); else if (kt === 'swap') { if (use(g, i)) { m.fear = 0; return; } } else if (kt === 'voice') use(g, i, Math.atan2(g.b[by[0]].x - b.x, g.b[by[0]].z - b.z) + Math.PI + (r() - 0.5), 0); } if (m.fear > T.calm * (0.7 + m.seed) && by[1] < 6) { m.fear = 0; leaveIt(g, i, m); m.at = null; run(g, i, m, b, r, w); m.job = null; m.why = 'copy'; } } else m.fear = Math.max(0, (m.fear || 0) - 0.1);
  if (!by && ready && kt === 'stand' && g.q > 4 && r() < T.wit * 0.03) { if (use(g, i)) { m.job = null; m.why = 'copy'; m.wait = -99; } }
  if (!by && T.wit > 0.6 && r() < 0.012 && !g.bare[i]) whistle(g, i);
}
const rush = (g, k) => { const o = g.wrap.find((q) => q.l.includes(k)); return o && o.at - 20 <= g.q ? o.at - g.q : 99; }; // seconds until this place closes
const leaveIt = (g, i, m) => { const a = g.as[i]; if (a?.on) { lot(g).w.drop(lot(g).odd.get(a.id)); lot(g).odd.delete(a.id); a.on = 0; a.v = g.q; } m.path = null; };
// The nearest place that stays open.
const away = (g, i, k, r) => { const l = PLACES.map((_, q) => q).filter((q) => !closes(g, q)); if (!l.length) return null; const d = (q) => Math.max(Math.abs((q % 4) - (k % 4)), Math.abs((q >> 2) - (k >> 2))) + r() * 0.9; return l.map((q) => [d(q), q]).sort((a, b) => a[0] - b[0])[0][1]; };
function run(g, i, m, b, r, w) { // out of sight, away from the crew
  const crew = all(g).filter((j) => g.role[j] === 1 && far(g.b[j], b) < 45), k = tile(b.x, b.z), shut = g.shut.includes(k); let best = -1, v0 = -1e9; const to = shut ? PLACES[away(g, i, k, r) ?? k] : null;
  for (let t = 0; t < 14; t++) { const n = to ? N.around(to.x, to.z, 22, r) : N.around(b.x, b.z, 26, r); if (n < 0) continue; const x = N.X[n], y = N.Y[n], z = N.Z[n]; let v = r() * 4 - (to ? 0 : Math.abs(Math.hypot(x - b.x, z - b.z) - 17) * 0.4); for (const j of crew) { const e = g.b[j], d = Math.hypot(e.x - x, e.z - z); v += Math.min(24, d) * 0.5; if (!w.open([e.x, eye(e), e.z], [x, y + 1, z], { eyes: true })) v += 9; const dx = x - b.x, dz = z - b.z, ex = e.x - b.x, ez = e.z - b.z; if ((dx * ex + dz * ez) / ((Math.hypot(dx, dz) || 1) * (Math.hypot(ex, ez) || 1)) > 0.5) v -= 9; } if (g.shut.includes(tile(x, z))) v -= 30; if (v > v0) { v0 = v; best = n; } }
  return best >= 0 && goTo(g, i, best, true);
}
function flee(g, i, m, b, dt, r, w, T) {
  if (m.why !== 'run' || !m.path) { if (g.q >= (m.wait ?? -99)) { m.wait = g.q + 0.35; m.why = 'run'; run(g, i, m, b, r, w); } } const kt = TRICKS[g.trick[i]].k, ready = g.uses[i] > 0 && g.cool[i] <= g.q;
  follow(g, i, m, b, dt, r, w); if (m.to_ != null) face(g, i, m.to_, 0, 6, dt); if (ready && r() < T.wit * dt * 1.5) { if (kt === 'dash' && m.to_ != null) use(g, i, m.to_, 0); else if (kt === 'dark') use(g, i); else if (kt === 'crew' && g.lock[i] <= g.q) use(g, i); }
  if (g.lock[i] > g.q || g.q < m.next || g.shut.includes(tile(b.x, b.z)) || g.coat[i]) return; m.next = g.q + 0.3; const by = watched(g, i, w, 26); if (by && r() > 0.05) return;
  let best = null, d0 = 7.5; w.round(b.x, b.z, 7.5, (t) => { if (!t.thing || !(t.id < 10000) || KINDS[t.kind].wall || t.h < 0.35) return; const d = flat(t, b); if (d < d0 && Math.abs(t.y - b.y) < 2 && sees(g, i, t, w)) { d0 = d; best = t; } }); if (!best || !turn(g, i, best.kind, best.tint)) return;
  m.job = null; m.at = null; m.why = 'copy'; m.fear = 0; const near = spots(g, tile(b.x, b.z)).filter((s) => s.kind === best.kind && flat(s, b) < 14).sort((p, q) => flat(p, b) - flat(q, b))[0]; if (near && r() > T.odd) { const t = stand(near.s, best.kind, best.tint); if (clear(w, near.s, t) && goTo(g, i, near.n, true)) { m.job = { s: near.s.i, src: best, kind: best.kind, tint: best.tint, t, n: near.n }; m.why = 'walk'; m.late = g.q + 20; return; } }
  const s = settle(w, best.kind, best.tint, b.x, b.y, b.z, best.a + (r() - 0.5) * T.odd); if (s && put(g, i, [s.x, s.y, s.z, s.a])) { m.why = 'sit'; m.path = null; } else { m.job = { s: -1, src: best, kind: best.kind, tint: best.tint, t: null, n: N.around(b.x, b.z, 6, r, b.y), a: best.a }; m.why = 'walk'; m.late = g.q + 12; if (!goTo(g, i, m.job.n, true)) m.job = null; }
}
export function felt(g, i) { const m = g.mind[i]; m.job = null; m.path = null; m.why = ''; m.wait = g.q; m.next = g.q; }
// A shot landed beside somebody hidden: they get nervous, and the crew that looks their way notices.
export function jolt(g, i) {
  const a = g.as[i], b = g.b[i], w = lot(g).w; if (g.auto[i]) g.mind[i].fear = (g.mind[i].fear || 0) + 2.5; for (const j of all(g)) { if (g.role[j] !== 1 || !g.auto[j] || g.hold[j] > g.q) continue; const e = g.b[j], T = grade(g, j), me = own(g, i), t = me || { x: b.x, y: b.y, z: b.z, w: 0.6, h: b.h }; if (far(e, b) > T.far || Math.abs(bend(Math.atan2(b.x - e.x, b.z - e.z) - g.yaw[j])) > T.wide || !w.sees([e.x, eye(e), e.z], t, me)) continue; const S = (g.mind[j].sus ||= {}); S[a.id] = (S[a.id] || 0) + T.note; }
}
export function blown(g, i) { const m = g.mind[i]; m.job = null; m.path = null; m.why = 'copy'; m.wait = g.q + 0.8; m.at = null; }

// ---------------------------------------------------------------- seeking
export function heard(g, o) { for (const j of all(g)) if (g.role[j] === 1 && g.auto[j] && g.hold[j] <= g.q) { const b = g.b[j], d = Math.hypot(o.x - b.x, o.z - b.z); if (d > 58) continue; const T = grade(g, j), e = (T.ear * d) / 30 + 0.6, a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * e; const m = g.mind[j]; (m.hear ||= []).push({ x: o.x + Math.cos(a) * q, z: o.z + Math.sin(a) * q, y: o.y, e: e + 1.4, at: g.q }); if (m.hear.length > 6 + 4 * g.lvl[j]) m.hear.shift(); } }
export function told(g, i, k) { g.mind[i].hot = k ? g.q + 14 : 0; if (!k) g.mind[i].to = null; }
export function flash(g, e) { for (const j of all(g)) if (g.role[j] === 1 && g.auto[j] && Math.hypot(g.b[j].x - e.x, g.b[j].z - e.z) < 45) (g.mind[j].hear ||= []).push({ x: e.x, z: e.z, y: e.y + 0.5, e: 7, at: g.q }); }
function seek(g, i, m, b, dt, r, w) {
  const T = grade(g, i); if (g.phase === 'hide') { if (g.q > (m.look ?? -99)) { m.look = g.q + 1 + r() * 2; m.turn = r() * 6.28 - 3.14; } face(g, i, m.turn ?? 0, 0, 1.6, dt); return; }
  if (g.q >= m.next) { m.next = g.q + T.look * (0.8 + r() * 0.4); look(g, i, m, b, r, w, T, T.look); }
  // somebody in the picture?
  let aim = null; const j = m.prey; if (j != null) { if (!hides(g, j) || (g.as[j] && !m.sus?.[g.as[j].id]) || g.q - m.preyAt > 6) m.prey = null; else if (g.q - m.preyAt < 0.5) { const e = g.b[j]; aim = { x: e.x, y: e.y + (g.as[j] ? KINDS[g.as[j].kind].h : 1.5) * 0.55, z: e.z, id: g.as[j] ? g.as[j].id : -(j + 1), on: 1, runs: quick(g, j) > 0.8 }; } }
  if (!aim && m.shot) { aim = m.shot; if (g.q > m.shot.till) { m.shot = null; aim = null; } }
  if (aim) {
    const dx = aim.x - b.x, dz = aim.z - b.z, d = Math.hypot(dx, dz) || 1, ok = face(g, i, Math.atan2(dx, dz), Math.atan2(aim.y - eye(b), d), T.spin, dt); follow(g, i, m, b, dt, r, w, !aim.on && d < REACH * 0.7);
    if (ok && d < REACH - 0.5 && g.rest[i] <= g.q && g.ammo[i] >= 1 && g.q >= (m.fire ?? -99)) { const miss = aim.runs && r() > T.hit ? (r() < 0.5 ? -1 : 1) * (0.2 + 1.2 / d) : 0; shoot(g, i, g.yaw[i] + miss, g.pitch[i], aim.id); m.fire = g.q + T.react[0] * 0.5 + r() * T.react[1]; if (!aim.on) { m.shot = null; (m.done ||= {})[aim.id] = 1; } else if (!miss && aim.id > 0 && m.sus) delete m.sus[aim.id]; }
    if (aim.on && (!m.path || g.q > (m.chase ?? -99))) { m.chase = g.q + 0.5; if (d > 4) goTo(g, i, N.node(aim.x, b.y, aim.z)); } return;
  }
  if (g.q >= (m.plan ?? -99) || !m.path) route(g, i, m, b, r, w, T);
  const more = follow(g, i, m, b, dt, r, w); if (!more) { m.path = null; m.sweep = (m.sweep || 0) + dt; m.to_ = bend((m.to_ ?? g.yaw[i]) + dt * 1.7 * (m.seed > 0.5 ? 1 : -1)); if (m.sweep > 0.7 + m.seed) { m.plan = -99; m.sweep = 0; } } else m.plan = Math.max(m.plan ?? -99, g.q + 0.2);
  face(g, i, (m.to_ ?? g.yaw[i]) + Math.sin(g.q * 1.4 + i) * 0.55, -0.12, T.spin * 0.7, dt); tools(g, i, m, b, r, T);
}
function look(g, i, m, b, r, w, T, dt) { // everything strange within a few metres
  const e = [b.x, eye(b), b.z], S = (m.sus ||= {}); if (m.hear?.length) m.hear = m.hear.filter((h) => g.q - h.at < T.mem);
  for (const j of all(g)) {
    if (!hides(g, j)) continue; const o = g.b[j], a = g.as[j], d = far(o, b); if (d > (a ? T.far : 36)) continue; const q = Math.abs(bend(Math.atan2(o.x - b.x, o.z - b.z) - g.yaw[i])); if (q > T.wide && d > 2) continue; if (g.coat[j]) continue; const me = own(g, j), t = me || { x: o.x, y: o.y, z: o.z, w: 0.6, h: o.h }, see = w.sees(e, t, me); if (!see) continue;
    if (!a) { if (m.prey == null || m.prey === j || g.q - m.preyAt > 0.6) { if (m.prey !== j) m.fire = g.q + T.react[0] + r() * T.react[1]; m.prey = j; m.preyAt = g.q; } continue; } if (m.done?.[a.id]) continue;
    const v = quick(g, j); let s = 0.025 + (a.on ? (g.stay[j]?.odd ?? 0.5) * 0.35 : 0.2); if (v > 0.5) s += 2.6; for (const l of m.hear || []) if (Math.hypot(l.x - o.x, l.z - o.z) < l.e) s += 1.1 / l.e; if (m.hot > g.q) s *= 1.8; if (g.mic[i] > g.q && q < 0.35) s += 0.5;
    S[a.id] = (S[a.id] || m.seed * 0.12) + s * T.eye * dt * see * (d > 14 ? 0 : 1.35 - d / 16) + (v > 0.5 && d > 14 ? 1.4 * T.eye * dt * see : 0); if (S[a.id] > 1 && (m.prey == null || g.q - m.preyAt > 0.6)) { m.prey = j; m.preyAt = g.q; m.fire = g.q + T.react[0] + r() * T.react[1]; } else if (m.prey === j) m.preyAt = g.q;
  }
  if (m.prey == null && !m.shot && g.ammo[i] > 3 && r() < dt / T.itch) { // a shot at something that only looks strange. Mostly where the last whistle came from
    const l = []; w.round(b.x, b.z, 9, (t) => { if (t.thing && t.y < b.y + 2.4 && !m.done?.[t.id] && Math.abs(bend(Math.atan2(t.x - b.x, t.z - b.z) - g.yaw[i])) < T.wide) l.push(t); }, true); const h = m.hear?.at(-1); if (h) l.sort((p, q) => Math.hypot(p.x - h.x, p.z - h.z) - Math.hypot(q.x - h.x, q.z - h.z)); const t = l[Math.floor(r() * r() * l.length)]; if (t && w.sees(e, t, t) > 0) { m.shot = { x: t.x, y: t.y + t.h * 0.55, z: t.z, id: t.id, till: g.q + 2.5 }; m.fire = g.q + T.react[0] * 0.5; } }
}
function route(g, i, m, b, r, w, T) { // where next
  m.plan = g.q + 2.5 + r() * 2; const at = tile(b.x, b.z); if (m.prey != null && g.q - m.preyAt < 5) { const e = g.b[m.prey]; if (goTo(g, i, N.node(e.x, e.y, e.z))) return; }
  const h = (m.hear || []).filter((o) => !o.went && Math.hypot(o.x - b.x, o.z - b.z) < 48).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) + p.e - Math.hypot(q.x - b.x, q.z - b.z) - q.e)[0]; if (h && r() < 0.85) { h.went = 1; const n = N.around(h.x, h.z, Math.max(3, h.e * 0.7), r, h.y, 14); if (n >= 0 && goTo(g, i, n)) { m.plan = g.q + 6; return; } }
  if (m.to == null || (m.until ?? 0) < g.q || g.shut.includes(m.to)) { // another place: where many hide and nobody of the crew looks yet
    let best = at, v0 = -99; for (let k = 0; k < 16; k++) { if (g.shut.includes(k)) continue; const p = PLACES[k], d = Math.hypot(p.x - b.x, p.z - b.z), others = all(g).filter((j) => j !== i && g.role[j] === 1 && (g.mind[j].to === k || (!g.auto[j] && tile(g.b[j].x, g.b[j].z) === k))).length, v = g.count[k] * 1.6 - others * 1.1 - d / 38 - (k === m.to ? 1.3 : 0) + r() * 1.6; if (v > v0) { v0 = v; best = k; } } m.to = best; m.until = g.q + 22 + r() * 16 + Math.min(20, g.count[best] * 6);
  }
  const p = PLACES[m.to]; let n = -1; for (let k = 0; k < 8 && n < 0; k++) { const c = at === m.to ? N.around(p.x, p.z, 26, r) : N.around(p.x, p.z, 20, r); if (c < 0 || lot(g).tight[c] > 1 || tile(N.X[c], N.Z[c]) !== m.to || (m.last || []).some((q) => Math.hypot(N.X[q] - N.X[c], N.Z[q] - N.Z[c]) < 7)) continue; n = c; } if (n < 0) n = N.around(p.x, p.z, 24, r); if (n >= 0) { (m.last ||= []).push(n); if (m.last.length > 5) m.last.shift(); goTo(g, i, n); }
}
function tools(g, i, m, b, r, T) {
  if (g.uses[i] < 1 || g.cool[i] > g.q || g.q < (m.toolAt ?? 6)) return; m.toolAt = g.q + 0.8; const t = TOOLS[g.tool[i]].k, k = tile(b.x, b.z), some = g.count[k] > 0 || g.q < 14;
  if (t === 'load') return g.ammo[i] < 2 && use(g, i); if (t === 'eye') return m.to === k && r() < 0.3 && use(g, i); if (t === 'horn') return some && r() < 0.5 && use(g, i); if (t === 'count' || t === 'mic') return some && r() < 0.6 && use(g, i); if (t === 'fan') return some && r() < 0.35 && use(g, i);
}
