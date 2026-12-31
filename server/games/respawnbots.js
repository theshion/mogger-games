// No Respawn: the computer players. They see what a person would see, need a moment to react, miss, hide, help their mates and run from the storm.
import * as N from './respawnnav.js';
import { World, step, tall, eye, meets, fly, way, health, have, weaker, GUNS, TOOLS, RUN } from '../../public/js/respawn/play.js';
import { PLACES, DECOR, POOLS } from '../../public/js/respawn/map.js';
import { all, foes, harm, reload, use, stormAt, speed, far, lies, held, has, robot } from './respawn.js';

const IDEAL = { rifle: [10, 30], smg: [4, 13], shotgun: [1.5, 7], long: [26, 70], burst: [12, 36], heavy: [9, 28], hand: [7, 22], boom: [9, 24] }, turn = (a) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// How good they are, from easy to unbeatable. eyes: seconds between two looks, wide: how far to the side they see, ear, bang: metres at which they hear steps and shots, react: seconds until the first shot, spin: how fast they turn,
// miss: how far a shot goes astray, calm: seconds until the aim has settled and how much worse it starts, rest, slack, scope: pauses between bursts, between single shots and with the long rifle, head: how often they go for the head, kind: what is left of their damage
// to people, dodge: how lively they step aside, keep: seconds they expect somebody where they were last, guns, kit: what they take along, all: they know where everybody is, look all around and hunt. Two numbers in one belong to the worst and what the best have more, or a time and how much it varies.
const ANY = [0, 0, 1, 1, 2, 3, 4, 4, 5, 6, 7], ALL = TOOLS.map((t) => t.k);
export const GRADES = [
  { eyes: [0.2, 0.12], wide: 0.95, ear: 5, bang: 0, react: [0.86, -0.14], spin: [2.8, 1], miss: [0.155, -0.03], calm: [1.8, 1.3], rest: [0.35, 0.5], slack: [0.2, 0.5], scope: [0.8, 1.1], head: [0, 0], kind: 0.6, dodge: 0.7, keep: 2.5, guns: ANY, kit: ALL },
  { eyes: [0.13, 0.07], wide: 1.05, ear: 7, bang: 0, react: [0.62, -0.36], spin: [3.4, 4.6], miss: [0.128, -0.082], calm: [1.6, 1.1], rest: [0.22, 0.4], slack: [0.06, 0.3], scope: [0.5, 0.9], head: [0, 0.24], kind: 0.72, dodge: 1, keep: 3.5, guns: ANY, kit: ALL },
  { eyes: [0.1, 0.05], wide: 1.15, ear: 10, bang: 34, react: [0.36, -0.14], spin: [7, 3], miss: [0.06, -0.032], calm: [0.8, 0.7], rest: [0.12, 0.25], slack: [0.04, 0.16], scope: [0.25, 0.5], head: [0.1, 0.35], kind: 1, dodge: 1.3, keep: 5, guns: [0, 0, 0, 1, 1, 3, 4, 4, 5, 6], kit: ['med', 'frag', 'dash', 'wall', 'scout'] },
  { eyes: [0.05, 0.02], wide: 1.4, ear: 17, bang: 80, react: [0.1, 0], spin: [17, 0], miss: [0.004, 0], calm: [1, 0], rest: [0, 0.02], slack: [0, 0.02], scope: [0, 0.05], head: [0.95, 0], kind: 1, dodge: 2, keep: 7, guns: [0, 0, 0, 4, 4, 5, 6, 3], kit: ['med', 'med', 'dash', 'frag', 'scout'], ace: true },
];
const AUTO = { eyes: [0.04, 0], wide: 4, ear: 999, bang: 999, react: [0, 0], spin: [26, 0], miss: [0, 0], calm: [1, 0], rest: [0, 0], slack: [0, 0], scope: [0, 0], head: [1, 0], kind: 1, dodge: 2, keep: 99, guns: ANY, kit: ALL, ace: true, all: true }; // plays for whoever has a head start and has switched to Auto
const grade = (g, i) => (robot(g, i) ? AUTO : GRADES[g.lvl?.[i] ?? (g.opts.tough ? 2 : 1)]), pace = (g, j) => { const v = g.hist[j]; if (!v || v.length < 4) return [0, 0]; const a = v.at(-4), b = v.at(-1), t = b[0] - a[0] || 1; return [(b[1] - a[1]) / t, (b[3] - a[3]) / t]; }; // how fast somebody moves
const spare = (g, T, j) => g.st[j] === 1 && (!T.bang || g.q - lies(g, j) < 15); // they leave people on the ground alone. Only the good ones shoot again, and only after a while
const LONG = GUNS.findIndex((q) => q.scope);
// The cards the good ones like, the best first.
const LIKES = ['hard', 'thick', 'second', 'quick', 'refill', 'heal', 'big', 'steady', 'light', 'medic', 'last', 'rush', 'spare', 'hop', 'mark', 'ears', 'soft', 'slider', 'storm', 'wide'];
export function bag(g, i, rnd) { // weapon and tool for the next round. One long rifle in a team is enough for the good ones
  const T = grade(g, i), kit = T.kit[rnd(T.kit.length)]; let gun = T.guns[rnd(T.guns.length)]; if (T.bang && gun === LONG && all(g).some((j) => j < i && j >= g.n && g.team[j] === g.team[i] && g.gun[j] === LONG)) gun = 0; return [gun, TOOLS.findIndex((t) => t.k === kit)];
}
export function choose(g, i, rnd) { const o = g.offer[i]; if (i < g.n || !grade(g, i).bang) return rnd(o.length); return o.reduce((b, k, n) => (LIKES.indexOf(k) < LIKES.indexOf(o[b]) ? n : b), 0); }
const W0 = new World();
export const prepare = () => N.build(), warm = () => N.warm();
// A place to stand near a point.
export function spot(x, y, z) { N.build(); const f = W0.floor(x, y + 0.6, z); if (f && Math.abs(f.y - y) < 0.7 && W0.fits(x, f.y + 0.02, z)) return [x, f.y, z]; const n = N.node(x, y, z); return n < 0 ? [x, y, z] : [N.X[n], N.Y[n], N.Z[n]]; }
// Where a crate can come down: flat ground or a roof under the open sky that somebody can reach. ends: the starts of the two teams, it should be about as far from both.
const CROWNS = DECOR.filter((d) => d.n === 'tree');
const free = (n) => { const x = N.X[n], y = N.Y[n], z = N.Z[n]; if (y < -0.6 || CROWNS.some((t) => Math.hypot(t.x - x, t.z - z) < 4.4) || POOLS.some((p) => p.y > y - 0.1 && (p.r ? Math.hypot(p.x - x, p.z - z) < p.r + 0.8 : x > p.x0 - 0.8 && x < p.x1 + 0.8 && z > p.z0 - 0.8 && z < p.z1 + 0.8))) return false; for (const [a, b] of [[0, 0], [0.8, 0.8], [0.8, -0.8], [-0.8, 0.8], [-0.8, -0.8]]) { const f = W0.floor(x + a, y + 0.25, z + b); if (!f || Math.abs(f.y - y) > 0.14 || W0.ray(x + a, y + 0.3, z + b, 0, 1, 0, 40)) return false; } return true; };
export function sky(x, z, r0, r, ends = null) {
  N.build(); let best = -1, d0 = 1e9; const from = ends?.map((p) => N.node(...p)), len = (p) => { let l = 0; for (let k = 1; k < p.length; k++) l += Math.hypot(N.X[p[k]] - N.X[p[k - 1]], N.Y[p[k]] - N.Y[p[k - 1]], N.Z[p[k]] - N.Z[p[k - 1]]); return l; };
  for (let k = 0, tries = 0; k < 90 && tries < 5; k++) { const n = N.around(x, z, r0 * (1 + k / 90), r); if (n < 0 || !free(n)) continue; if (!from) { best = n; break; } tries++; const [a, b] = from.map((f) => N.path(f, n)); if (!a || !b) continue; const d = Math.abs(len(a) - len(b)); if (d < d0) { d0 = d; best = n; } if (d < 7) break; }
  return best < 0 ? null : [N.X[best], N.Y[best], N.Z[best]].map((v) => Math.round(v * 100) / 100);
}
// Knowing where somebody is and seeing them are two things: nobody shoots at a wall.
export function told(g, i, j) { const m = g.mind[i], b = g.b[j], o = (m.see ||= {})[j]; if (!o?.eyes || g.q - o.at > 0.3) m.see[j] = { at: g.q, x: b.x, y: b.y, z: b.z }; }
export function felt(g, i, s) { const m = g.mind[i]; told(g, i, s); if (m.tgt == null || g.q - (m.see?.[m.tgt]?.at ?? -9) > 0.6) { m.tgt = s; m.tgtAt = g.q - 0.1; } m.plan = Math.min(m.plan ?? 0, g.q + 0.15); m.hit = g.q; }

function look(g, i, w, r) { // what can this one see right now?
  const m = g.mind[i], b = g.b[i], o = [b.x, eye(b), b.z], see = (m.see ||= {}), know = ((g.know ||= {})[g.team[i]] ||= {}), T = grade(g, i); let best = null, d0 = 1e9;
  for (const j of all(g)) {
    if (!foes(g, i, j) || g.st[j] === 2) { if (see[j] && g.st[j] === 2) delete see[j]; continue; } const e = g.b[j], d = far(b, e); if (T.all) told(g, i, j); if (d > (T.ace ? 140 : 95)) continue;
    const soft = have(g.cards[j], 'soft'), run = T.bang && Math.hypot(...pace(g, j)); if (T.bang && ((d < T.bang && g.q - (g.bang?.[j] ?? -9) < 0.45) || (d < T.ear && run > 3.4 && !soft && !(g.flag[j] & 2)))) told(g, i, j); // ears
    const a = Math.abs(turn(Math.atan2(e.x - b.x, e.z - b.z) - g.yaw[i])), near = soft ? 2.5 : Math.min(9, T.ear); const fresh = see[j] && g.q - see[j].at < 0.8; if (a > T.wide && d > near && !fresh) continue; if (!T.ace && !fresh && d > 16 && r() > (g.q - g.hurt[j] < 1 ? 1 : 1.15 - d / 62) * (g.flag[j] & 2 ? 0.55 : 1)) continue;
    if (!w.open(o, [e.x, e.y + tall(e) - 0.18, e.z], true) && !w.open(o, [e.x, e.y + 0.8, e.z], true)) continue;
    see[j] = { at: g.q, x: e.x, y: e.y, z: e.z, eyes: true }; if (!know[j] || g.q - know[j].at > 0.8) know[j] = { at: g.q, x: e.x, y: e.y, z: e.z }; if (spare(g, T, j)) continue;
    const v = T.ace ? d * 0.4 + g.hp[j] * 0.14 + (g.st[j] === 1 ? 60 : 0) - (m.tgt === j ? 3 : 0) - (Math.abs(turn(Math.atan2(b.x - e.x, b.z - e.z) - g.yaw[j])) < 0.2 ? 9 : 0) : d + (g.st[j] === 1 ? 30 : 0) - (m.tgt === j ? 7 : 0) - (g.hp[j] < 45 ? 4 : 0); if (v < d0) { d0 = v; best = j; } // the best take the one that is nearly out, or looks at them
  }
  if (best != null && best !== m.tgt) { if (m.tgt == null || g.q - (see[m.tgt]?.at ?? -9) > 0.5) m.tgtAt = g.q; m.tgt = best; m.head = !!T.ace; }
}
const goTo = (g, i, n, w) => { // find a way to a node, around the storm if there is one
  const m = g.mind[i], b = g.b[i], a = N.node(b.x, b.y, b.z); if (a < 0 || n < 0) return false; const [sx, sz, sr] = stormAt(g.storm, g.q + 6), p = N.path(a, n, (q) => (Math.hypot(N.X[q] - sx, N.Z[q] - sz) > sr ? 5 : 0)); if (!p) return false; m.path = p; m.k = Math.min(1, p.length - 1); m.goal = n; m.still = 0; return true;
};
// Somewhere close where nobody at that point sees you.
function cover(g, i, t, w, r, wide = 13) { const b = g.b[i], o = [t.x, t.y + 1.5, t.z]; let best = -1, d0 = 1e9; for (let k = 0; k < 16; k++) { const n = N.around(b.x, b.z, wide, r, b.y, 4); if (n < 0) continue; const d = Math.hypot(N.X[n] - b.x, N.Z[n] - b.z) + Math.abs(N.Y[n] - b.y) * 2; if (d < d0 && !w.open(o, [N.X[n], N.Y[n] + 1.2, N.Z[n]])) { d0 = d; best = n; } } return best; }

function plan(g, i, w, r) {
  const m = g.mind[i], b = g.b[i], q = g.q, see = m.see || {}, [x1, z1, r1] = stormAt(g.storm, q + 9), T = grade(g, i), full = health(g.cards[i]); m.plan = q + (T.ace ? 0.35 + r() * 0.3 : 0.7 + r() * 0.6); m.why = ''; m.brave ??= T.ace ? 0.7 + r() * 0.3 : r();
  if (Math.hypot(b.x - x1, b.z - z1) > r1 - 2 && !(T.all && has(g, i, 'storm'))) { const n = N.around(x1, z1, Math.max(3, r1 * 0.55), r, r1 < 14 ? null : null); if (n >= 0 && goTo(g, i, n, w)) { m.why = 'storm'; m.plan = q + 2; return; } }
  const at = (j) => see[j]?.eyes && q - see[j].at < 0.4 && g.st[j] !== 2, vis = m.tgt != null && at(m.tgt) ? m.tgt : null, many = T.ace ? all(g).filter((j) => at(j) && g.st[j] === 0).length : 1;
  const hurt = T.all && has(g, i, 'skin') ? false : T.ace ? g.hp[i] < full * 0.55 && !(vis != null && many < 2 && g.hp[vis] < Math.min(45, g.hp[i])) : g.hp[i] < full * (0.3 + g.skill[i] * 0.3); // the best finish what is nearly done
  if (T.ace && vis != null && (g.load[i] > q || g.mag[i] <= 0) && q > (m.dry || 0)) { m.dry = q + 2; const n = cover(g, i, g.b[vis], w, r, 9); if (n >= 0 && goTo(g, i, n, w)) { m.why = 'peek'; m.hid2 = q; m.plan = q + 1 + r() * 0.6; return; } } // nobody stands in the open with an empty weapon
  if (T.ace && m.hid && vis == null && g.hp[i] < full * 0.8 && q - g.hurt[i] < 12) { m.why = 'hide'; m.plan = q + 0.4; return; } // back when the health is back
  if (hurt && (!m.hid || (T.ace && q - m.hid > 3)) && (vis != null || q - g.hurt[i] < 1.5)) { const t = vis != null ? g.b[vis] : see[m.tgt]; if (t) { const n = cover(g, i, t, w, r); if (n >= 0 && goTo(g, i, n, w)) { m.why = 'hide'; m.hid = q; m.plan = q + 2.6; return; } } }
  if (m.hid && q - m.hid > 7) m.hid = 0;
  if (g.K < g.N) { // a mate on the ground
    let best = null, d0 = 80; for (const j of all(g)) if (j !== i && g.team[j] === g.team[i] && g.st[j] === 1) { const d = far(b, g.b[j]), other = all(g).some((k) => k !== i && k !== j && g.team[k] === g.team[i] && g.st[k] === 0 && g.auto[k] && g.mind[k].why === 'help' && g.mind[k].who === j); if (d < d0 && !other && g.life[j] - q > d / 6 + 1) { d0 = d; best = j; } }
    if (best != null && (vis == null || d0 < 5)) { if (goTo(g, i, N.node(g.b[best].x, g.b[best].y, g.b[best].z), w)) { m.why = 'help'; m.who = best; return; } }
  }
  if (vis != null && !m.shy) m.shy = T.all ? q + 1e3 : T.ace ? (many > 1 ? q + 0.5 + r() * 0.5 : q + 99) : q + 1.1 + r() * 2.2; if (vis == null && q - (m.hid2 || 0) > 2) m.shy = 0;
  if (vis != null && q > m.shy && GUNS[g.gun[i]].k !== 'shotgun' && far(b, g.b[vis]) > 5) { m.shy = 0; if (r() < 0.45 + g.skill[i] * 0.4) { const n = cover(g, i, g.b[vis], w, r, 8); if (n >= 0 && goTo(g, i, n, w)) { m.why = 'peek'; m.hid2 = q; m.plan = q + 1.2 + r() * 1.8; return; } } }
  if (vis != null) { const [near, wide] = IDEAL[GUNS[g.gun[i]].k], d = far(b, g.b[vis]); if (d > wide && r() < 0.5) { const e = g.b[vis]; if (goTo(g, i, N.node(e.x, e.y, e.z), w)) { m.why = 'close'; return; } } m.path = null; m.why = 'fight'; if (d < near) m.back = q + 0.8; return; }
  if ((m.brave > 0.35 && !T.all) || hurt) for (const o of g.box || []) { // a crate is coming down, or lies there
    const d = Math.hypot(o.x - b.x, o.z - b.z); if (!o.up || o.got >= 0 || d > 55 || Math.hypot(o.x - x1, o.z - z1) > r1 - 2) continue; if (q < o.at - 2 && d < 9) { m.path = null; m.why = 'hold'; return; } if (goTo(g, i, N.node(o.x, o.y, o.z), w)) { m.why = 'box'; m.plan = q + 1.4 + r() * 0.8; return; }
  }
  // Where was somebody last? Own eyes first, then what the mates saw.
  let best = null, v0 = 1e9; for (const [k, from] of [[see, 0], [(g.know || {})[g.team[i]] || {}, 5]]) for (const j in k) { if (g.st[j] !== 0) continue; const o = k[j], old = q - o.at; if (old > (T.ace ? 20 : 12) || old < 0) continue; const v = Math.hypot(o.x - b.x, o.z - b.z) + old * (T.ace ? 1.5 : 3) + from; if (v < v0) { v0 = v; best = o; } }
  if (best && v0 < (T.all ? 999 : T.ace ? 120 : m.brave > 0.62 ? 62 : 30) && q > (m.wary || 0)) { if (!T.ace && r() < 0.3) m.wary = q + 3 + r() * 4; const n = N.around(best.x, best.z, 5, r, best.y); if (n >= 0 && goTo(g, i, n, w)) { m.why = 'chase'; m.plan = q + (T.all ? 0.8 : 1.6 + r()); return; } }
  if (m.path && m.k < m.path.length && q < (m.keep || 0)) { m.why = 'roam'; return; }
  if (q < (m.hold || 0)) { m.why = 'hold'; m.path = null; return; }
  const [sx, sz, sr] = stormAt(g.storm, q + 14); let n = -1;
  if (g.opts.solo || g.opts.squad) { for (let t = 0; t < 6 && n < 0; t++) { const p = PLACES[Math.floor(r() * PLACES.length)]; if (Math.hypot(p.x - sx, p.z - sz) < sr && Math.hypot(p.x - b.x, p.z - b.z) < 120) n = N.around(p.x, p.z, 24, r); } if (n < 0) { const u = Math.min(1, 90 / (Math.hypot(sx - b.x, sz - b.z) || 1)); n = N.around(b.x + (sx - b.x) * u, b.z + (sz - b.z) * u, Math.min(60, sr * 0.8), r); } m.stay = m.brave > 0.68 ? r() * 2 : 2 + r() * 8; }
  else { // from the own end to the middle in steps: some run, some hold a corner, some go around
    const p = PLACES.find((o) => o.k === g.place), t = g.opts.duel ? g.pair.indexOf(i) : g.team[i], [own, their] = (t === 0) !== !!g.flip ? [p.a, p.b] : [p.b, p.a]; m.way ??= m.brave > 0.68 ? 'run' : r() < 0.5 ? 'post' : 'side'; m.far = Math.min(1, (m.far ?? (m.way === 'run' ? 0.35 : 0.12)) + (m.way === 'run' ? 0.22 : 0.13) * (0.6 + r() * 0.8));
    const f = m.far, dx = their[0] - own[0], dz = their[1] - own[1], l = Math.hypot(dx, dz) || 1, s = m.way === 'side' ? (m.side || 1) * p.r * 0.62 * Math.sin(Math.PI * Math.min(1, f * 1.1)) : (r() - 0.5) * p.r * 0.8; let x = own[0] + dx * f + (dz / l) * s, z = own[1] + dz * f - (dx / l) * s; const c = Math.hypot(x - p.x, z - p.z); if (c > p.r * 0.9) { x = p.x + ((x - p.x) / c) * p.r * 0.9; z = p.z + ((z - p.z) / c) * p.r * 0.9; }
    for (let k = 0; k < 5; k++) { const c2 = N.around(x, z, 9, r); if (c2 >= 0 && (n < 0 || (m.way !== 'run' && N.Y[c2] > N.Y[n]))) n = c2; } if (n < 0 || Math.hypot(N.X[n] - sx, N.Z[n] - sz) > sr) n = N.around(sx, sz, sr * 0.7, r); m.stay = m.way === 'run' ? r() * 1.2 : 1.5 + r() * (q < 40 ? 6 : 3); }
  if (n >= 0 && goTo(g, i, n, w)) { m.why = 'roam'; m.keep = q + 12; }
}

const straight = (w, x, y, z, n) => { const dx = N.X[n] - x, dz = N.Z[n] - z, d = Math.hypot(dx, dz), k = Math.ceil(d / 0.6); if (Math.abs(N.Y[n] - y) > 0.5) return false; for (let q = 1; q <= k; q++) { const px = x + (dx * q) / k, pz = z + (dz * q) / k, f = w.floor(px, y, pz, 0.4); if (!f || Math.abs(f.y - y) > 0.42 || !w.fits(px, f.y + 0.03, pz, 0.42)) return false; } return true; };
export function play(g, i, dt, r, w) {
  const m = g.mind[i], b = g.b[i], q = g.q, sk = g.skill[i], a = held(g, i), k = g.cards[i], T = grade(g, i), of = (x) => x[0] + x[1] * sk, some = (x) => x[0] + x[1] * r();
  if (m.eye == null) { m.eye = q + r() * 0.2; m.plan = q + r() * 0.3; m.side = r() < 0.5 ? 1 : -1; m.see = {}; }
  if (q >= m.eye) { m.eye = q + some(T.eyes); look(g, i, w, r); }
  if (m.tgt != null && spare(g, T, m.tgt)) { m.tgt = null; m.plan = Math.min(m.plan, q + 0.2); }
  const down = g.st[i] === 1, seen = m.tgt != null ? m.see[m.tgt] : null, vis = seen?.eyes && q - seen.at < 0.32 && g.st[m.tgt] !== 2;
  if (m.tgt != null && g.st[m.tgt] === 2) { m.tgt = null; m.plan = Math.min(m.plan, q + 0.2); }
  if (q >= m.plan) plan(g, i, w, r);
  // ------------------------------------------ where to
  let gx = 0, gz = 0, jump = false, duck = false; const e = vis ? g.b[m.tgt] : null;
  if (m.path && m.k < m.path.length) {
    if (q >= (m.cut || 0)) { m.cut = q + 0.2; for (let t = Math.min(m.path.length - 1, m.k + 5); t > m.k; t--) if (straight(w, b.x, b.y, b.z, m.path[t])) { let flat = true; for (let s = m.k; s < t; s++) if (N.kind(m.path[s], m.path[s + 1])) flat = false; if (flat) { m.k = t; break; } } }
    const n = m.path[m.k], dx = N.X[n] - b.x, dz = N.Z[n] - b.z, d = Math.hypot(dx, dz); if (d < 0.5 && Math.abs(N.Y[n] - b.y) < 1.4) m.k++; else { gx = dx / (d || 1); gz = dz / (d || 1); if (m.k > 0 && N.kind(m.path[m.k - 1], n) === 1 && (b.on || !b.up)) jump = N.Y[n] > b.y - 0.3 && q > (m.hop || 0); if (jump) m.hop = q + 0.3; }
    if (m.k >= m.path.length) { if (m.why !== 'hide' && m.why !== 'peek') m.path = null; if (m.why === 'roam') { m.hold = q + (m.stay ?? r() * 2); m.stay = 0; } if (m.why === 'roam' || m.why === 'chase') m.plan = Math.min(m.plan, q + 0.2 + r() * 0.4); }
  }
  if (vis && m.why !== 'storm' && m.why !== 'hide' && m.why !== 'peek' && m.why !== 'help' && !down) { // a fight: move sideways, sometimes back
    const dx = e.x - b.x, dz = e.z - b.z, d = Math.hypot(dx, dz) || 1, [near] = IDEAL[a.k]; if (q > (m.sideAt || 0)) { m.sideAt = q + (0.35 + r() * 0.9) / T.dodge; m.side = r() < 0.5 ? 1 : -1; m.calm = r() < (T.ace ? 0.04 : a.k === 'long' ? 0.7 : 0.24); }
    const s = m.calm ? 0 : m.side; let f = m.why === 'close' ? 0.8 : d < near || q < (m.back || 0) ? -0.7 : d > near * 1.6 ? 0.35 : 0; if (a.k === 'shotgun' && d > 6) f = 1; const X = (dx / d) * f + (dz / d) * s * 0.9, Z = (dz / d) * f - (dx / d) * s * 0.9;
    if (m.why !== 'close') { const l = Math.hypot(X, Z) || 1; if (!l || w.fits(b.x + (X / l) * 0.7, b.y + 0.05, b.z + (Z / l) * 0.7, 0.3) && w.floor(b.x + (X / l) * 0.9, b.y, b.z + (Z / l) * 0.9, 0.5)?.y > b.y - 1.2) { gx = X; gz = Z; } else { m.side *= -1; gx = gz = 0; } }
    if (sk > 0.5 && r() < dt * 0.5 * T.dodge && d < 18) duck = true; if (r() < dt * 0.28 * T.dodge && d < 14) jump = true;
  }
  if (down) { const mate = all(g).filter((j) => j !== i && g.team[j] === g.team[i] && g.st[j] === 0).sort((x, y) => far(b, g.b[x]) - far(b, g.b[y]))[0]; if (mate != null && far(b, g.b[mate]) < 3) gx = gz = 0; }
  if (!down && m.why === 'help' && m.who != null && g.st[m.who] === 1 && far(b, g.b[m.who]) < 1.9) { gx = gz = 0; duck = true; m.path = null; if (g.help[i]?.to !== m.who) g.help[i] = { to: m.who, t: 0 }; g.help[i].at = q; m.plan = Math.max(m.plan, q + 0.3); } else if (g.help[i]) g.help[i] = null;
  if ((m.why === 'hide' || m.why === 'peek') && (!m.path || m.k >= m.path.length)) { duck = true; if (g.mag[i] < a.mag * 0.7) reload(g, i); }
  // stuck?
  m.tick = (m.tick || 0) + dt; if (m.tick > 0.6) { if (Math.hypot(gx, gz) > 0.3 && Math.hypot(b.x - (m.ox ?? 1e9), b.z - (m.oz ?? 1e9)) < 0.3) { m.still = (m.still || 0) + 1; jump = true; if (m.still > 1) { m.path = null; m.plan = q; m.keep = 0; m.still = 0; m.side *= -1; const t = N.around(b.x, b.z, 4, r, b.y); if (t >= 0) goTo(g, i, t, w); m.plan = q + 0.9; } } else m.still = 0; m.ox = b.x; m.oz = b.z; m.tick = 0; }
  b.sp = speed(g, i); b.more = (have(k, 'hop') ? 1 : 0) + (has(g, i, 'legs') ? 1 : 0); b.long = have(k, 'slider') ? 1 : 0; const n = Math.max(1, Math.round(dt * 60)); for (let t = 0; t < n; t++) step(b, { x: gx, z: gz, jump: jump && t < 2, duck: duck || (m.slip && t < 2) }, dt / n, w); m.slip = false;
  if (!vis && !down && sk > 0.4 && r() < dt * 0.12 && Math.hypot(gx, gz) > 0.8) m.slip = true;
  g.flag[i] = (b.on ? 0 : 1) | (b.low > 0.5 ? 2 : 0) | (b.slide > 0 ? 4 : 0) | (b.hook ? 8 : 0);
  // ------------------------------------------ where to look
  let yaw = g.yaw[i], pitch = 0; const last = vis ? null : T.bang ? expect(g, i, m, T) : seen && q - seen.at < T.keep ? seen : null;
  if (vis || last) { const t = e || last, dx = t.x - b.x, dz = t.z - b.z, d = Math.hypot(dx, dz) || 1, y = e ? (m.head ? e.y + tall(e) - 0.17 : e.y + tall(e) * 0.62) : t.y + (T.bang ? 1.5 : 1.2); yaw = Math.atan2(dx, dz); pitch = Math.atan2(y - eye(b), d); if (a.shell && d > 6) pitch += (a.shell.g * d) / (2 * a.shell.v * a.shell.v) - 0.025; }
  else if (Math.hypot(gx, gz) > 0.2) { const t = m.path ? m.path[Math.min(m.path.length - 1, m.k + 6)] : -1; yaw = t >= 0 && Math.hypot(N.X[t] - b.x, N.Z[t] - b.z) > 1.5 ? Math.atan2(N.X[t] - b.x, N.Z[t] - b.z) : Math.atan2(gx, gz); yaw += Math.sin(q * 1.3 + i) * 0.3; if (t >= 0) pitch = clamp((N.Y[t] - b.y) * 0.09, -0.5, 0.5); }
  else yaw += Math.sin(q * 0.9 + i * 2) * dt * 1.4;
  const da = turn(yaw - g.yaw[i]), fast = of(T.spin) * dt; g.yaw[i] = turn(g.yaw[i] + clamp(da, -fast, fast)); g.pitch[i] += clamp(pitch - g.pitch[i], -fast * 0.7, fast * 0.7);
  if (down) return;
  // ------------------------------------------ hands
  if (g.uses[i] > 0 && g.wait[i] <= q && q > (m.tool || 0)) { m.tool = q + (T.ace ? 0.25 : 0.5); tools(g, i, m, b, e, last, r, w, T); }
  if (g.mag[i] <= 0 || (!vis && !last && g.mag[i] < a.mag * 0.4) || (T.ace && !vis && g.mag[i] < a.mag * 0.7 && q - (seen?.eyes ? seen.at : -9) > 0.9)) reload(g, i);
  if (!vis || g.load[i] > q || g.help[i]) return;
  if (q - m.tgtAt < of(T.react) || Math.abs(T.ace ? turn(yaw - g.yaw[i]) : da) > 0.22) { m.next = Math.max(m.next || 0, q); return; }
  if (g.st[m.tgt] === 1 && r() < 0.9 && all(g).some((j) => foes(g, i, j) && g.st[j] === 0 && m.see[j] && q - m.see[j].at < 1.5)) return;
  m.next = Math.max(m.next || 0, q - dt);
  while (m.next <= q && g.mag[i] > 0) {
    m.run = (m.run ?? 5) - 1; fire(g, i, m, b, e, a, r, w, sk);
    if (a.burst) m.next += m.run % a.burst ? a.gap : 1 / a.rate + some(T.slack); else if (a.auto) m.next += m.run <= 0 && !T.ace ? ((m.run = 4 + Math.floor(r() * 7)), some(T.rest)) : 1 / a.rate; else m.next += 1 / a.rate + some(a.k === 'long' ? T.scope : T.slack);
    m.head = r() < of(T.head); if (g.st[m.tgt] === 2 || spare(g, T, m.tgt) || g.phase !== 'play') break;
  }
}
function fire(g, i, m, b, e, a, r, w, sk) {
  const T = grade(g, i), quiet = has(g, i, 'ghost'); if (!a.free) g.mag[i]--; if (!quiet) (g.bang ||= [])[i] = g.q; const o = [b.x, eye(b), b.z], h = tall(e), away = Math.hypot(e.x - b.x, e.z - b.z); if (T.ace && (a.pellets || away * a.spread > 24)) m.head = false; // too far for the head with this weapon
  const [px, pz] = T.ace && a.shell ? pace(g, m.tgt).map((v) => (v * away) / a.shell.v) : [0, 0], y = T.ace && a.shell ? e.y + 0.25 : m.head ? e.y + h - (T.ace ? 0.2 : 0.17) : e.y + h * 0.6, dx = e.x + px - o[0], dz = e.z + pz - o[2], dy = y - o[1], d = Math.hypot(dx, dz) || 1, bell = () => (r() + r() + r() - 1.5) * 0.9, run = Math.hypot(e.vx || 0, e.vz || 0), v = g.hist[m.tgt], moved = v.length > 3 ? Math.hypot(v.at(-1)[1] - v.at(-4)[1], v.at(-1)[3] - v.at(-4)[3]) / (v.at(-1)[0] - v.at(-4)[0] || 1) : run;
  const calm = Math.min(1, (g.q - m.tgtAt) / T.calm[0]), off = (T.miss[0] + T.miss[1] * sk) * (T.ace ? 1 : (1 + T.calm[1] * (1 - calm)) * (1 + moved / 10) * (a.k === 'long' ? 0.55 : 1) * (g.flag[m.tgt] & 5 ? 1.35 : 1)); // radians of being only human
  const yaw = Math.atan2(dx, dz) + bell() * off, pitch = Math.atan2(dy, d) + bell() * off * 0.8 + (a.shell ? (a.shell.g * d) / (2 * a.shell.v * a.shell.v) - 0.02 : 0); g.fxq.push(['s', i, Math.round(yaw * 1000), Math.round(pitch * 1000), ...(quiet ? [1] : [])]);
  if (a.shell) { const q = way(yaw, pitch); g.shells.push({ id: g.serial++, k: 'boom', s: i, x: o[0] + q[0] * 0.5, y: o[1] - 0.1, z: o[2] + q[2] * 0.5, vx: q[0] * a.shell.v, vy: q[1] * a.shell.v + 0.6, vz: q[2] * a.shell.v, t: 0 }); return; }
  const hits = {}; for (let p = 0; p < (a.pellets || 1); p++) {
    const s = ((a.spread + (a.hip || 0) * 0.2) * Math.PI) / 180, q = way(yaw + bell() * s, pitch + bell() * s); let far0 = 110; const wall = w.ray(o[0], o[1], o[2], q[0], q[1], q[2], far0); if (wall) far0 = wall.t; let who = null;
    for (const j of all(g)) { if (!foes(g, i, j) || g.st[j] === 2) continue; const t = meets(o[0], o[1], o[2], q[0], q[1], q[2], g.b[j]); if (t && t[0] < far0) { far0 = t[0]; who = [j, t[1], t[0]]; } }
    if (who) { const x = (hits[who[0]] ||= [0, 0, who[2]]); x[who[1] === 'head' ? 1 : 0]++; } else if (wall?.s.id && wall.s.m === 'shield') { wall.s.hp -= a.dmg; if (wall.s.hp <= 0) { g.walls = g.walls.filter((z) => z !== wall.s); g.fxq.push(['gone', wall.s.id]); } }
  }
  for (const j in hits) { const [n, hd, t] = hits[j]; harm(g, +j, (n * a.dmg + hd * a.dmg * a.head) * weaker(a, t) * (+j < g.n && !g.auto[j] ? T.kind : 1), i, { head: hd > 0, gun: g.gun[i] }); } // a little kinder to people
}
// Where the next one may come from: what the own eyes and ears say, or a mate.
function expect(g, i, m, T) { const b = g.b[i]; let best = null, v0 = 1e9; for (const l of [m.see, g.know?.[g.team[i]]]) for (const j in l) { const o = l[j], old = g.q - o.at; if (g.st[j] === 2 || old > T.keep || old < 0) continue; const v = Math.hypot(o.x - b.x, o.z - b.z) + old * 5; if (v < v0 && v < 90) { v0 = v; best = o; } } return best; }
// The throw that ends closest to a point. Every try flies all the way, so only the best think about it.
function lob(b, w, to) {
  const yaw = Math.atan2(to.x - b.x, to.z - b.z); let best = null, d0 = 2.6;
  for (let k = 0; k < 8; k++) { const p = -0.3 + k * 0.17, d = way(yaw, p), o = { x: b.x + d[0] * 0.5, y: eye(b) - 0.12 + d[1] * 0.5, z: b.z + d[2] * 0.5, vx: d[0] * 17, vy: d[1] * 17 + 2.6, vz: d[2] * 17 }; for (let t = 0; t < 42; t++) fly(o, 0.05, w, 15, 0.42); const q = Math.hypot(o.x - to.x, o.y - to.y, o.z - to.z); if (q < d0) { d0 = q; best = [yaw, p]; } } return best;
}
function tools(g, i, m, b, e, last, r, w, T) {
  const t = TOOLS[g.tool[i]].k, hp = g.hp[i] / health(g.cards[i]), yaw = g.yaw[i];
  if (T.ace) {
    if (t === 'med') return hp < (e ? 0.35 : 0.72) && use(g, i, [yaw, 0]);
    if (t === 'dash') { if (m.why === 'hide' && m.path) return use(g, i, [Math.atan2(N.X[m.goal] - b.x, N.Z[m.goal] - b.z), 0]); return e && g.q - g.hurt[i] < 0.3 && r() < 0.6 && use(g, i, [yaw + m.side * 1.5, 0]); }
    if (t === 'scout') return !e && last && use(g, i, [yaw, 0]);
    if (t === 'frag') { const o = e || last, d = o ? Math.hypot(o.x - b.x, o.z - b.z) : 0; if (d < 6 || d > 24 || r() > (e ? 0.12 : 0.6)) return false; const p = lob(b, w, o); return p && use(g, i, p); }
  }
  if (t === 'med' && hp < 0.6 && (!e || hp < 0.3)) return use(g, i, [yaw, 0]);
  if (t === 'scout' && !e && !last && r() < 0.5) return use(g, i, [yaw, 0]);
  if (t === 'dash' && ((m.why === 'hide' && r() < 0.8) || (e && r() < 0.16))) { const d = m.why === 'hide' && m.path ? Math.atan2(N.X[m.goal] - b.x, N.Z[m.goal] - b.z) : yaw + m.side * 1.4; return use(g, i, [d, 0]); }
  if (t === 'wall' && e && g.q - g.hurt[i] < 0.6 && far(b, e) > 7 && r() < 0.6) return use(g, i, [yaw, 0]);
  if (t === 'frag' && (last || (e && r() < 0.2))) { const o = e || last, d = Math.hypot(o.x - b.x, o.z - b.z); if (d > 6 && d < 21 && r() < 0.5) { const v = 17, a = 0.5 * Math.asin(Math.min(1, (15 * d) / (v * v))) - 0.12 + Math.atan2(o.y - b.y, d) * 0.6; return use(g, i, [Math.atan2(o.x - b.x, o.z - b.z) + (r() - 0.5) * 0.12, a]); } }
  if (t === 'smoke' && (m.why === 'help' || m.why === 'hide') && r() < 0.6) return use(g, i, [yaw, -0.5]);
  if (t === 'hook' && !e && r() < 0.14) { for (let k = 0; k < 8; k++) { const n = N.around(b.x, b.z, 18, r); if (n < 0 || N.Y[n] < b.y + 2.4 || N.Y[n] > b.y + 12) continue; const p = [N.X[n], N.Y[n] + 0.4, N.Z[n]]; if (w.open([b.x, eye(b), b.z], [p[0], p[1] + 0.3, p[2]])) { m.path = null; m.plan = g.q + 1.5; return use(g, i, [Math.atan2(p[0] - b.x, p[2] - b.z), 0.5, ...p]); } } }
  return false;
}
