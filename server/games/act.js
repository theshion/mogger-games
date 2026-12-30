// Act Natural: hide and seek on a film lot at night, up to 16. Hiders turn into any thing they see, the night crew looks for them with a gun that sends things flying.
// The phones move their own player and say what they shot at; the server checks it. What stands where, who is what, whistles, closing time, points and the computer players are decided here.
import { PLACES, CREW, HALF, tile } from '../../public/js/act/map.js';
import { World, body, shape, thing, dressed, dress, clear, stand, tints, pack, unpack, stuck, settle, gap, meets, way, eye, tall, pace, worth, bend, KINDS, SLOTS, TRICKS, TOOLS, DARES, HIDER, SEEKER, SHOTS, BACK, REACH, REST, BLAST, BURST, NAKED, WHISTLE } from '../../public/js/act/play.js';
import * as bots from './actbots.js';

export const min = 1, max = 16, phased = true, live = true, crowd = true, fill = 1, made = 2; export { STEP as pace }; // made: goes up when a match that is running could not go on with new rules
const STEP = 66;
export const times = [8, 12, 16], timeName = 'Players';
export const called = [['Hiders', 'I want to hide', 'All of us hide'], ['Night crew', 'I want to seek']]; // the two sides in the lobby
export const random = ['The game draws who hides and who seeks. You find out when the round starts', 'Everybody picks a side here']; // it can do that by itself, and does unless the host lets people choose

export const modes = {
  classic: { name: 'Full shoot', about: 'Three rounds, about 16 minutes. Everybody hides and seeks in turn, most points win', opts: { rounds: 3 } },
  quick: { name: 'Short take', about: 'Two short rounds, about 8 minutes', opts: { rounds: 2, short: true } },
  last: { name: 'Last one hidden', about: 'One long round. Whoever is found helps to seek, until only one is left', opts: { rounds: 1, last: true } },
  dark: { name: 'Lights out', about: 'Two rounds in the dark. Only the torches of the crew and a few small lamps', opts: { rounds: 2, dark: true } },
};
export const levels = [
  ['Easy', 'They hide in odd places and walk past you. Good for a first try'],
  ['Normal', 'About as good as most people'],
  ['Hard', 'They hide well, listen and notice what is out of place'],
  ['Unbeatable', 'They know the whole lot by heart, hear every whistle and see the smallest move'],
];
export const rules = {
  keep: ['Fixed sides', 'Whoever seeks first seeks in every round'],
  plain: ['No extras', 'No tricks for hiders and no tools for the crew'],
  open: ['The lot stays open', 'No place closes during a round'],
};
const NAMES = ['Ash', 'Bela', 'Cyra', 'Dev', 'Elio', 'Faye', 'Gio', 'Hana', 'Idris', 'Jett', 'Kaya', 'Luca', 'Nova', 'Otis', 'Pia', 'Remy', 'Suki', 'Theo'];
const BOARD = 8000, LOAD = 60000, LOOK = 6000, PICK = 14000, DRAW = 4600, HIDE = 30000, FIRST = 12000, REVEAL = 11000, CROWN = 10000, SEE = 70, NEAR = 90, HOLD = 3.2, CATCH = 200, LAG = 0.45;
export const all = (g) => g.role.map((_, i) => i), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
// A third seeks: in three rounds everybody has a turn.
export const hides = (g, i) => g.role[i] === 0 && !g.found[i], crewOf = (n) => Math.max(1, Math.round(n / 3));
export const nameOf = (g, i) => (i < g.n ? g.names[i] : g.bots[(i - g.n) % g.bots.length]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const size = (n, opts, want) => Math.max(4, 2 * Math.ceil(Math.max(n, want || 12) / 2));
// Two sides of any size: 0 hides first, 1 seeks first. part: how many of each are fair.
export const teams = () => ({ k: 2, part: (n) => [n - crewOf(n), crewOf(n)] });
setTimeout(() => bots.warm(), 2500).unref();
export function create(n, { sides, cpu, ...opts }, rnd) {
  bots.warm(); const N = cpu ? n + cpu.flat().length : size(n, opts, opts.talk), draw = !sides, ids = Array.from({ length: N }, (_, i) => i), r = () => rnd(1e6) / 1e6;
  const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const role = draw ? Array(N).fill(0) : [...sides, ...cpu.flatMap((l, t) => l.map(() => t))]; if (!draw) { if (!role.includes(1)) role[N - 1] = 1; if (!role.includes(0)) role[N - 1] = 0; }
  const lvl = ids.map((i) => (i < n ? 1 : cpu?.flat()[i - n] ?? 1)), zero = () => ids.map(() => 0);
  const g = { made, n, N, opts, names: [], bots: mix(NAMES), draw, first: draw ? null : role, role: [...role], many: draw ? crewOf(N) : role.filter(Boolean).length, sought: zero(), r: -1, of: opts.rounds, now: 0, q: 0, phase: 'board', until: BOARD, in: [], rdy: [], serial: 1, fx: [], fxq: [], hx: [], hxq: [], cx: [], cxq: [], wh: [], whq: [],
    b: ids.map(() => body(0, 0, 0)), yaw: zero(), pitch: zero(), warp: ids.map(() => 1), room: ids.map(() => 3), rise: ids.map(() => 3), loose: ids.map(() => AGO), flag: zero(), auto: ids.map((i) => i >= n), hist: ids.map(() => []), ask: zero(),
    lvl, skill: ids.map((i) => [0, 0.25, 0.5, 0.75][lvl[i]] + r() * [0.5, 0.5, 0.5, 0.25][lvl[i]]), mind: ids.map(() => ({})),
    want: ids.map(() => -1), trick: ids.map(() => rnd(TRICKS.length)), tool: ids.map(() => rnd(TOOLS.length)), ...fresh(N), look: '', off: [], things: [], eyes: [], count: Array(16).fill(0), wrap: [], shut: [], dark: {},
    evs: [], gone: [], score: zero(), pay: zero(), stat: ids.map(() => ({ hid: 0, caught: 0, wrong: 0, away: 0, dares: 0, best: 0 })), best: [], over: false, winner: null, order: [], log: [], bonus: null };
  stage(g, r); return g;
}
// What belongs to one round.
const AGO = -999, fresh = (N) => { const z = (v = 0) => Array(N).fill(v); return { found: z(), as: z(null), bare: z(), lock: z(AGO), fast: z(AGO), jolt: z(AGO), hold: z(AGO), coat: z(null), ammo: z(SHOTS), back: z(), rest: z(AGO), uses: z(), cool: z(AGO), whis: z(AGO), voice: z(null), mic: z(AGO), gas: z(), pts: z(), stay: z(null), top: z(null), dare: z(null), nerve: z(), lost: z(), range: {}, start: [] }; };

// ---------------------------------------------------------------- the things of a round. Rebuilt from what is saved whenever it is not there
const kept = new WeakMap(), num = (id) => id < 10000;
export function lot(g) {
  let R = kept.get(g); if (R?.look === g.look) return R; const w = new World(); R = { look: g.look, w, slots: g.look ? dressed(unpack(g.look)) : [], odd: new Map() }; kept.set(g, R); if (!g.look) return R;
  for (const i of g.off) R.slots[i] = null; R.full = new Set(SLOTS.filter((s, i) => s.base != null && R.slots[i]).map((s) => s.base)); for (const t of R.slots) if (t) w.put(t); for (const o of g.things) R.odd.set(o.id, w.put(make(o))); for (const o of g.as) if (o?.on) { const t = make(o); R.odd.set(o.id, w.put(t)); } bots.dressed(g, R); return R;
}
const make = (o) => thing(o.kind, o.tint, o.x, o.y, o.z, o.a, o.id);
export const world = (g) => lot(g).w;
export function find(g, id) { const R = lot(g); return num(id) ? R.slots[id - 1] : R.odd.get(id) || (() => { const o = g.as.find((a) => a?.id === id); return o ? make(o) : null; })(); }
const newId = (g, rnd = Math.random) => { let id; do id = 10000 + Math.floor(rnd() * 89999); while (g.things.some((o) => o.id === id) || g.as.some((o) => o?.id === id)); return id; }; // drawn by lot, so that it tells nothing
export function lay(g, kind, tint, x, y, z, a, more) { const o = { id: newId(g), kind, tint, x, y, z, a, v: g.q, ...more }; g.things.push(o); const R = lot(g); R.odd.set(o.id, R.w.put(make(o))); return o; }
function lift(g, id) { const R = lot(g); R.w.drop(R.odd.get(id)); R.odd.delete(id); g.things = g.things.filter((o) => o.id !== id); g.gone.push([g.q, id]); }
const down = (g, i) => { const o = g.as[i]; if (!o?.on) return; const R = lot(g); R.w.drop(R.odd.get(o.id)); R.odd.delete(o.id); o.on = 0; o.v = g.q; };
export const own = (g, i) => (g.as[i]?.on ? lot(g).odd.get(g.as[i].id) : null);

// ---------------------------------------------------------------- what the phones see
const c = (n) => Math.round(n * 50), h = (n) => Math.round(n * 100), a8 = (a) => Math.round((a / (Math.PI * 2)) * 256) & 255, a10 = (a) => Math.round((a / (Math.PI * 2)) * 1024) & 1023;
const rec = (o) => [o.id, o.kind * 8 + o.tint, h(o.x), h(o.y), h(o.z), a10(o.a), o.on ?? 1];
// Who is in sight of a seat: hidden people are only told to the crew when they are not too far away.
const reach = (g, s, i) => s < 0 || g.role[s] === 0 || Math.hypot(g.b[s].x - g.b[i].x, g.b[s].z - g.b[i].z) < SEE;
function near(g, s, i) { const k = s * 32 + i, on = reach(g, s, i) ? 1 : 0; let o = g.range[k]; if (!o) o = g.range[k] = [on, g.q]; else if (o[0] !== on) { o[0] = on; o[1] = g.q; } return o; }
export function snap(g, s) {
  const on = ['hide', 'seek', 'reveal', 'crown'].includes(g.phase), crew = s >= 0 && g.role[s] === 1, me = s >= 0 ? g.b[s] : null, p = [], o = [], x = [], late = g.q - 1.5;
  if (on) for (const i of all(g)) {
    if (i === s) continue; const b = g.b[i], hid = hides(g, i), coat = hid && g.coat[i]; if (g.as[i] || (me && hid && !coat && Math.hypot(b.x - me.x, b.z - me.z) > NEAR)) continue;
    p.push(coat && crew ? 32 + coat[1] : i, c(b.x), c(b.y), c(b.z), a8(g.yaw[i]), Math.round(g.pitch[i] * 60), g.flag[i] & 3 | (g.bare[i] && hid ? 4 : 0) | (g.role[i] || coat ? 8 : 0) | (g.hold[i] > g.q ? 16 : 0) | (g.mic[i] > g.q ? 32 : 0));
  }
  if (on) { for (const t of g.things) if (t.v > late) o.push(rec(t)); for (const i of all(g)) { const a = g.as[i]; if (!a) continue; if (!crew) { if (a.v > late || i === s) o.push([...rec(a), i]); continue; } const [in_, since] = near(g, s, i); if (in_ ? a.v > late || since > late : false) o.push(rec(a)); else if (!in_ && since > late) x.push(a.id); } for (const [q, id] of g.gone || []) if (q > late) x.push(id); }
  const m = me && (g.role[s] ? [Math.floor((g.ammo[s] + g.back[s] / BACK) * 10 + 1e-6), tenth(g, g.rest[s]), g.uses[s], tenth(g, g.cool[s]), g.mic[s] > g.q ? 1 + needle(g, s) : 0, tenth(g, g.hold[s])] : [g.bare[s] ? 1 : 0, tenth(g, g.lock[s]), tenth(g, g.fast[s]), g.uses[s], tenth(g, g.cool[s]), tenth(g, g.whis[s]), g.nerve[s], g.gas[s] ? Math.max(1, tenth(g, g.gas[s])) : 0, g.dare[s] ? Math.round(clamp(g.dare[s].got / (g.dare[s].t || g.dare[s].m || 1), 0, 1) * 100) : 0, g.coat[s] ? tenth(g, g.coat[s][0]) : 0]);
  const out = { t: 'w', r: g.r, q: Math.round(g.q * 1000), p, e: s < 0 ? [...g.fx, ...g.hx, ...g.cx] : [...(crew ? g.fx.filter((f) => f[0] !== 'b' || Math.hypot(f[1] / 50 - me.x, f[3] / 50 - me.z) < 30) : g.fx), ...(crew ? g.cx : g.hx)], me: me && [c(me.x), c(me.y), c(me.z), g.warp[s], a8(g.yaw[s]), Math.round(g.pts[s]), ...m] };
  if (o.length) out.o = o; if (x.length) out.x = x; const dark = Object.entries(g.dark).filter(([, u]) => u > g.q).map(([k, u]) => [+k, tenth(g, u)]); if (dark.length) out.k = dark; if (g.wh.length && me && on) { const l = g.wh.filter((w) => w.i !== s).map((w) => heard(w, me)).filter(Boolean); if (l.length) out.w = l; }
  if (s >= 0 && g.ask[s] && g.look) { g.ask[s] = 0; out.look = g.look; } return out;
}
const tenth = (g, u) => Math.max(0, Math.round((u - g.q) * 10));
// A whistle as somebody hears it: from which way and how loud, never the exact place.
const heard = (w, b) => { const dx = w.x - b.x, dz = w.z - b.z, d = Math.hypot(dx, dz); return d > 62 ? null : [a8(Math.atan2(dx, dz)), Math.max(1, Math.round(9 - d / 7)), w.y - b.y > 2 ? 1 : w.y - b.y < -2 ? -1 : 0]; };
// The needle of the boom mic: how well it points at somebody who hides.
function needle(g, s) { const b = g.b[s], d = way(g.yaw[s], g.pitch[s]), y = eye(b); let top = 0; for (const i of all(g)) { if (!hides(g, i)) continue; const e = g.b[i], dx = e.x - b.x, dy = e.y + 0.5 - y, dz = e.z - b.z, l = Math.hypot(dx, dy, dz) || 1; if (l > 32) continue; const k = (dx * d[0] + dy * d[1] + dz * d[2]) / l; top = Math.max(top, clamp((k - 0.72) / 0.27, 0, 1) * (1 - l / 52)); } return Math.round(top * 98); }
export function view(g, you) {
  const crew = you >= 0 && g.role[you] === 1, on = ['hide', 'seek', 'reveal', 'crown'].includes(g.phase), open = !crew || ['reveal', 'crown'].includes(g.phase), list = on ? [...g.things.map(rec), ...all(g).filter((i) => g.as[i] && (open || reach(g, you, i))).map((i) => rec(g.as[i]))].sort((a, b) => a[0] - b[0]) : [];
  return { you, n: g.n, N: g.N, opts: g.opts, phase: g.phase, left: Math.max(0, Math.round(g.until - g.now)), r: g.r, of: g.of, names: all(g).map((i) => nameOf(g, i)), role: g.role, found: g.found, draw: !!g.draw, first: g.first, score: g.score, pay: g.pay, pts: g.pts.map((p, i) => (crew && g.phase === 'seek' && hides(g, i) ? -1 : Math.round(p))), late: late(g), rdy: g.rdy,
    want: crew ? null : g.want, trick: you >= 0 ? g.trick[you] : 0, tool: you >= 0 ? g.tool[you] : 0, dress: Math.max(0, g.r), off: g.off, list, who: open && on ? all(g).filter((i) => g.as[i]).map((i) => [i, g.as[i].id]) : [], fake: crew && g.toy ? g.toy : 0,
    count: g.count, call: calls(g), shut: g.shut, soon: soon(g), eyes: g.eyes.map((e) => [e.id, e.s, h(e.x), h(e.y), h(e.z)]), end: g.end || 0, next: g.phase === 'seek' ? g.next || 0 : 0, dare: you >= 0 && g.dare[you] ? [g.dare[you].k, g.dare[you].to ?? -1] : null, look: you < 0 ? g.look : undefined,
    best: g.best, stat: g.stat, over: g.over, winner: g.winner, order: g.order, log: g.log };
}
const calls = (g) => (g.N <= 3 ? 16 : g.N <= 5 ? 20 : g.N <= 7 ? 25 : WHISTLE); // seconds between two whistles: one pair of eyes on a whole lot hears more often from them
export const soon = (g) => { const w = g.phase === 'seek' && g.wrap.find((o) => o.at > g.q && o.at - 20 <= g.q); return w ? { at: Math.round(w.at * 1000), l: w.l } : null; };
export const seen = (e) => e, span = () => 0, ready = () => false, forced = () => null, bot = () => null;
export function result(g) { const o = g.order.filter((i) => i < g.n).map((i) => [i]); return g.winner < g.n ? o : [[], ...o]; } // the best first; when a computer player wins, the first place stays empty

// ---------------------------------------------------------------- what the players do
export const speed = (g, i) => (g.hold[i] > g.q ? 0 : g.role[i] ? SEEKER : (g.as[i] ? pace(g.as[i].kind) : HIDER) * (g.fast[i] > g.q ? BURST : 1));
export const fit = (g, i) => { const b = g.b[i], a = g.as[i]; if (a) { const s = shape(a.kind); b.r = s.r; b.h = s.h; b.hands = 0; b.low = 0; b.up = 0; } else { b.r = 0.36; b.h = 1.78; b.hands = 1; } b.sp = speed(g, i); }; // how big somebody is right now
export function walk(g, s, x, y, d, go, m = {}) {
  if (m.ask) g.ask[s] = 1; if ((g.phase !== 'hide' && g.phase !== 'seek') || m.r !== g.r) return true; const { z } = m; if (![x, y, z, d, m.p].every(Number.isFinite)) return false;
  g.yaw[s] = bend(d); g.pitch[s] = clamp(m.p, -1.5, 1.5);
  if (m.w === g.warp[s]) {
    const b = g.b[s], l = Math.hypot(x - b.x, z - b.z), up = y - b.y, w = world(g), a = g.as[s]; if (l > g.room[s] + 0.5 || up > g.rise[s] + 0.4 || y < -3 || y > 14) return false; const lo = Math.min(1, b.h * 0.55), hi = Math.min(1.6, b.h * 0.9);
    if (l > 0.02 && !w.open([b.x, b.y + lo, b.z], [x, y + lo, z], { bare: true }) && !w.open([b.x, b.y + hi, b.z], [x, y + hi, z], { bare: true })) return false; if (locked(g, s, x, z)) return false;
    g.room[s] -= l; if (up > 0) g.rise[s] -= up; b.x = x; b.y = y; b.z = z; b.low = m.k & 2 ? 1 : 0; g.flag[s] = m.k & 3;
    if (a && (!a.on || m.m || Math.hypot(x - a.bx, z - a.bz) > 0.5 || Math.abs(y - a.by) > 0.6)) { if (a.on) { down(g, s); leave(g, s); } if (l > 0.005 || Number.isFinite(m.a)) { const ang = Number.isFinite(m.a) ? bend(m.a) : a.a; if (l > 0.005 || Math.abs(bend(ang - a.a)) > 0.01 || Math.abs(up) > 0.01) Object.assign(a, { x, y, z, a: ang, v: g.q }); } }
    if (Array.isArray(m.s) && a && !a.on) put(g, s, m.s);
  }
  if (Array.isArray(m.f)) for (const f of m.f.slice(0, 3)) if (Array.isArray(f)) shoot(g, s, f[0], f[1], f[2]); if (Number.isInteger(m.b)) become(g, s, m.b); if (Array.isArray(m.u)) use(g, s, m.u[0], m.u[1]); if (m.h) whistle(g, s); if (m.n) naked(g, s); return true;
}
const locked = (g, s, x, z) => g.phase === 'hide' && g.role[s] === 1 && !(x > CREW.x0 - 0.05 && x < CREW.x1 + 0.05 && z > CREW.z0 - 0.05 && z < CREW.z1 + 0.05); // the crew waits in its room
// The first round waits for phones that are still loading, but not forever.
const late = (g) => (g.phase === 'board' ? all(g).filter((i) => i < g.n && !g.auto[i] && !g.in.includes(i) && !g.rdy.includes(i)) : []);
export function act(g, s, m) {
  if (m.a === 'in') { if (g.in.includes(s)) return []; g.in.push(s); if (g.phase === 'board') g.until = Math.max(g.until, g.now + LOOK); return [{ e: 'rdy' }]; }
  if (g.phase !== 'pick' && g.phase !== 'board') return [];
  if (m.a === 'place' && Number.isInteger(m.c) && PLACES[m.c] && !g.role[s]) { g.want[s] = m.c; return [{ e: 'pick' }]; }
  if (m.a === 'trick' && TRICKS[m.c]) { g.trick[s] = m.c; return [{ e: 'pick' }]; }
  if (m.a === 'tool' && TOOLS[m.c]) { g.tool[s] = m.c; return [{ e: 'pick' }]; }
  if (m.a === 'ready' && !g.rdy.includes(s)) { g.rdy.push(s); return [{ e: 'rdy' }]; }
  return [];
}
// Somebody turns into a thing they see. id: what they look at.
export function become(g, s, id) {
  if (!hides(g, s) || g.lock[s] > g.q || g.coat[s]) return false; const t = find(g, id), b = g.b[s]; if (!t || g.as[s]?.id === id || Math.hypot(t.x - b.x, t.z - b.z) > 8 || Math.abs(t.y - b.y) > 5) return false; const e = [b.x, eye(b) + 0.3, b.z]; if (!world(g).sees(e, t, t) && !world(g).sees([b.x, b.y + 1.5, b.z], t, t)) return false;
  return turn(g, s, t.kind, t.tint);
}
export function turn(g, s, kind, tint) {
  const b = g.b[s], w = world(g), k = shape(kind), was = g.as[s]; if (was) { down(g, s); leave(g, s); } if (!w.fits(b.x, b.y + 0.02, b.z, k.r * 0.7, k.h * 0.9)) return say(g, s, 'No room for that here'); if (was) g.gone.push([g.q, was.id]);
  g.as[s] = { id: newId(g), kind, tint, x: b.x, y: b.y, z: b.z, a: was ? was.a : g.yaw[s], on: 0, v: g.q }; g.bare[s] = 0; fit(g, s); g.fxq.push(['b', c(b.x), c(b.y), c(b.z), Math.round(k.h * 10)]); return true;
}
function naked(g, s) { const a = g.as[s]; if (!a) return; down(g, s); leave(g, s); g.gone.push([g.q, a.id]); g.as[s] = null; fit(g, s); } // back to the green suit
// A thing comes to rest: the phone says where, the server looks whether it fits there.
export function put(g, s, [x, y, z, a]) {
  const o = g.as[s], b = g.b[s], w = world(g); if (!o || o.on || ![x, y, z, a].every(Number.isFinite) || Math.hypot(x - b.x, z - b.z) > 1.7 || Math.abs(y - b.y) > 2.8) return false; const t = thing(o.kind, o.tint, x, y, z, bend(a), o.id), K = KINDS[o.kind];
  if (K.wall) { const n = [Math.sin(a), Math.cos(a)]; if (y < b.y - 0.1 || !w.ray(x + n[0] * 0.1, y + K.h / 2, z + n[1] * 0.1, -n[0], 0, -n[1], 0.4, { bare: true })) return false; } else { const f = w.floor(x, y, z, 0.12); if (!f || Math.abs(f.y - y) > 0.14 || stuck(w, t, null, 0.1)[0] > 0.1) return false; }
  Object.assign(o, { x, y, z, a: bend(a), on: 1, v: g.q }); lot(g).odd.set(o.id, w.put(t)); if (!K.wall) { b.x = x; b.y = y; b.z = z; } o.bx = b.x; o.by = b.y; o.bz = b.z; g.stay[s] = { x, y, z, a: o.a, kind: o.kind, tint: o.tint, from: g.q, past: 0, on: {}, len: 0, odd: bots.odd(g, s, t) }; return true;
}
// Up again: how long this hiding place was good for.
function leave(g, s) { const t = g.stay[s]; if (!t) return; g.stay[s] = null; if (g.phase !== 'seek' && g.phase !== 'reveal') return; t.len = g.q - Math.max(0, t.from); const v = t.len + t.past * 14; delete t.on; if (!g.top[s] || v > g.top[s].v) g.top[s] = { ...t, v }; }

// ---------------------------------------------------------------- the gun of the crew. What it hits flies away, and whoever was hiding as it is caught
const inside = (t) => t.x > CREW.x0 && t.x < CREW.x1 && t.z > CREW.z0 && t.z < CREW.z1;
export function shoot(g, s, yaw, pitch, id) {
  const warm = g.phase === 'hide'; if ((!warm && g.phase !== 'seek') || g.role[s] !== 1 || g.hold[s] > g.q || g.rest[s] > g.q + 0.08 || g.ammo[s] < 1 || ![yaw, pitch].every(Number.isFinite)) return; if (!Number.isInteger(id)) id = 0; pitch = clamp(pitch, -1.55, 1.55);
  const w = world(g), b = g.b[s], o = [b.x, eye(b), b.z], d = way(yaw, pitch), y8 = a8(yaw), p60 = Math.round(pitch * 60), hit = (t, more = 0.5) => !!t && Math.hypot(t.x - o[0], t.z - o[2]) < REACH + 2 && meets(o, d, t, more) != null && w.sees(o, t, t.thing ? t : null) > 0; if (!warm) g.ammo[s]--; g.rest[s] = g.q + REST;
  // Somebody who moves is seen a little late on every phone, so where they were a moment ago counts as well.
  const struck = (i) => { const a = g.as[i], e = g.b[i], t = a ? own(g, i) || make(a) : { x: e.x, y: e.y, z: e.z, a: 0, w: 0.8, d: 0.8, h: tall(e) }; return hit(t, a?.on ? 0.5 : 0.7) || (!a?.on && g.hist[i].some(([q, x, y, z]) => q > g.q - LAG && hit({ ...t, x, y, z }, 0.5))); };
  const who = warm || !(id < 0) ? g.as.findIndex((a) => a?.id === id) : id < -32 ? all(g).find((i) => hides(g, i) && g.coat[i]?.[1] === -id - 33 && struck(i)) ?? -1 : -id - 1; let t = null, got = 0;
  if (who >= 0) { if (!warm && who < g.N && hides(g, who) && struck(who)) { got = 2; const e = g.as[who] || g.b[who]; t = { x: e.x, y: e.y, z: e.z, h: g.as[who] ? KINDS[g.as[who].kind].h : tall(g.b[who]) }; } } else { t = id > 0 ? find(g, id) : null; if (t && (!warm || inside(t)) && hit(t)) got = id === g.toy ? 2 : t.thing && g.things.find((o) => o.id === id)?.by != null ? 3 : 1; else t = null; }
  const h = t ? null : w.ray(...o, ...d, REACH, { eyes: true }), l = t ? Math.hypot(t.x - o[0], t.y + t.h / 2 - o[1], t.z - o[2]) : h ? Math.max(0.1, h.t - 0.12) : REACH, p = t ? [t.x, t.y + t.h / 2, t.z] : o.map((v, k) => v + d[k] * l);
  (warm ? g.cxq : g.fxq).push(['s', s, y8, p60, got, Math.round(l * 10)]); if (got === 2 && !warm) { caught(g, who, s, y8, p60); g.ammo[s] = Math.min(SHOTS, g.ammo[s] + 2); }
  else if (got) { const by = g.things.find((q) => q.id === id)?.by; if (got === 3) { g.ammo[s] = Math.max(0, g.ammo[s] - 2); g.pts[by] += 15; g.stat[by].away++; g.cxq.push(['d', s]); g.hxq.push(['d', s, by]); } else if (id === g.toy) { g.pts[s] += 10; g.toy = 0; g.toyAt = g.q + 2; } if (got === 1 && !warm) g.stat[s].wrong++; fling(g, t, y8, p60); }
  if (!warm && (t || h)) near_(g, p, w);
}
// Everything that stands on a thing.
const atop = (g, t) => { const l = []; if (!KINDS[t.kind].wall) world(g).round(t.x, t.z, Math.max(t.w, t.d), (u) => { if (u.thing && u !== t && !KINDS[u.kind].wall && Math.abs(u.y - t.y - t.h) < 0.07 && gap(t, u.x, u.z)[0] < 0.05) l.push(u); }, true); return l; };
// A thing is shot off its place for the rest of the round, and what stood on it goes with it. n: how many things below it flew first
function fling(g, t, y8, p60, n = 0) {
  const R = lot(g), up = atop(g, t); if (num(t.id)) { R.w.drop(t); R.slots[t.id - 1] = null; R.full.delete(t.id - 1); bots.lost(R, t); g.off.push(t.id - 1); g.gone.push([g.q, t.id]); } else lift(g, t.id);
  (g.phase === 'hide' ? g.cxq : g.fxq).push(['z', t.id, y8, p60, n]); topple(g, up, y8, p60, n);
}
// Somebody who hid up there was not hit: they only drop to the floor.
function topple(g, up, y8, p60, n) { for (const u of up) { const i = g.as.findIndex((a) => a?.id === u.id), a = (y8 / 128) * Math.PI; if (i >= 0) { leave(g, i); down(g, i); push(g, i, Math.sin(a) * 1.6, 2.2, Math.cos(a) * 1.6); } else if (u.in && n < 4) fling(g, u, y8, p60, n + 1); } }
// A shot that lands close by: whoever hides there flinches, and everybody who looks can see it.
function near_(g, p, w) {
  for (const i of all(g)) { const a = g.as[i]; if (!a || !hides(g, i) || g.jolt[i] > g.q) continue; const y = a.y + KINDS[a.kind].h / 2; if (Math.hypot(a.x - p[0], y - p[1], a.z - p[2]) > BLAST || !w.open(p, [a.x, y, a.z], { bare: true })) continue; g.jolt[i] = g.q + 1.5; g.pts[i] += 5; g.cxq.push(['j', a.id]); g.hxq.push(['j', a.id, i]); bots.jolt(g, i); }
}
export function expose(g, i) { // closing time: the disguise falls off
  const b = g.b[i]; leave(g, i); down(g, i); const a = g.as[i]; if (a) g.gone.push([g.q, a.id]); g.as[i] = null; g.coat[i] = null; g.bare[i] = Math.max(0.01, g.q); g.lock[i] = g.q + NAKED; g.fast[i] = g.q + 3; fit(g, i); g.fxq.push(['e', i, c(b.x), c(b.y), c(b.z)]); if (g.auto[i]) bots.felt(g, i);
}
export function caught(g, i, s, y8 = 0, p60 = 0) { // shot, or found by the cleaners (s: -1): this one belongs to the crew now
  const b = g.b[i], a = g.as[i], t = own(g, i), up = t ? atop(g, t) : [], at = a || b; leave(g, i); down(g, i); if (a) g.gone.push([g.q, a.id]); g.as[i] = null; g.coat[i] = null; g.bare[i] = 0; g.found[i] = Math.max(0.1, g.q); g.role[i] = 1; g.hold[i] = g.q + HOLD; g.warp[i]++; g.ammo[i] = SHOTS / 2; g.back[i] = 0; g.rest[i] = 0; g.dare[i] = null; g.gas[i] = 0; g.nerve[i] = 0; g.mind[i] = {}; const T = TOOLS[g.tool[i]]; g.uses[i] = g.opts.plain ? 0 : T.n; g.cool[i] = g.q + 8; fit(g, i);
  if (s >= 0) { g.pts[s] += CATCH; g.stat[s].caught++; } g.fxq.push(['c', i, s, c(b.x), c(b.y), c(b.z), a ? a.kind * 8 + a.tint : -1, c(at.x), c(at.y), c(at.z), a ? a10(a.a) : 0, y8, p60]); g.evs.push({ e: 'out', i, s }); topple(g, up, y8, p60, 0);
}

// ---------------------------------------------------------------- tricks and tools. v: which way somebody looks
export function use(g, s, yaw = g.yaw[s], pitch = g.pitch[s]) {
  if ((g.phase !== 'seek' && !(g.phase === 'hide' && g.role[s] === 0)) || g.uses[s] < 1 || g.cool[s] > g.q || g.hold[s] > g.q || ![yaw, pitch].every(Number.isFinite)) return false; const crew = g.role[s] === 1, T = crew ? TOOLS[g.tool[s]] : TRICKS[g.trick[s]], b = g.b[s], w = world(g), a = g.as[s]; let ok = true;
  if (T.k === 'stand') { if (!a?.on) return say(g, s, 'Stand still as a thing first'); leave(g, s); g.things.push({ id: a.id, kind: a.kind, tint: a.tint, x: a.x, y: a.y, z: a.z, a: a.a, v: g.q, by: s }); a.id = newId(g); a.on = 0; a.v = g.q; g.hxq.push(['i', s, 'stand']); } // the thing that stood there stays, somebody else walks away
  if (T.k === 'swap') {
    if (!a?.on) return say(g, s, 'Stand still as a thing first'); const R = lot(g), l = R.slots.filter((t) => t && t.kind === a.kind && !R.full.has(t.id - 1) && Math.hypot(t.x - b.x, t.z - b.z) < 30 && Math.hypot(t.x - b.x, t.z - b.z) > 3 && !g.shut.includes(tile(t.x, t.z))); if (!l.length) return say(g, s, 'Nothing like you is near');
    const t = l[Math.floor(Math.random() * l.length)]; leave(g, s); g.things.push({ id: a.id, kind: a.kind, tint: a.tint, x: a.x, y: a.y, z: a.z, a: a.a, v: g.q }); w.drop(t); R.slots[t.id - 1] = null; g.off.push(t.id - 1); g.gone.push([g.q, t.id]);
    Object.assign(a, { id: newId(g), x: t.x, y: t.y, z: t.z, a: t.a, tint: t.tint, on: 0, v: g.q }); Object.assign(b, { x: t.x, y: t.y, z: t.z, vx: 0, vy: 0, vz: 0 }); g.warp[s]++; put(g, s, [t.x, t.y, t.z, t.a]); g.hxq.push(['i', s, 'swap']);
  }
  if (T.k === 'dark') { const k = tile(b.x, b.z); g.dark[k] = g.q + 8; g.fxq.push(['k', k]); }
  if (T.k === 'voice') { const d = way(yaw, 0), h = w.ray(b.x, b.y + 1.2, b.z, d[0], 0, d[2], 26, { bare: true }), l = Math.max(2, (h ? h.t : 26) - 0.8); g.voice[s] = [b.x + d[0] * l, b.y + 1, b.z + d[2] * l]; g.whq.push({ i: s, x: g.voice[s][0], y: g.voice[s][1], z: g.voice[s][2] }); bots.heard(g, g.whq.at(-1)); }
  if (T.k === 'dash') { if (a?.on) { leave(g, s); down(g, s); } g.room[s] += 9; g.loose[s] = g.q + 0.7; g.fxq.push(['q', s, c(b.x), c(b.y), c(b.z), a8(yaw)]); if (g.auto[s]) Object.assign(b, { vx: Math.sin(yaw) * 15, vz: Math.cos(yaw) * 15, push: 0.22 }); }
  if (T.k === 'crew') { if (a) naked(g, s); const l = all(g).filter((i) => g.role[i] === 1); g.coat[s] = [g.q + 12, l[Math.floor(Math.random() * l.length)] ?? 0]; g.bare[s] = 0; }
  if (T.k === 'mic') g.mic[s] = g.q + 7;
  if (T.k === 'horn') { g.fxq.push(['h', s, c(b.x), c(b.y), c(b.z)]); for (const i of all(g)) if (hides(g, i) && far(g.b[i], b) < 35) call(g, i); }
  if (T.k === 'fan') { g.fxq.push(['f', s, c(b.x), c(b.y), c(b.z), a8(yaw)]); for (const i of all(g)) { if (!hides(g, i)) continue; const e = g.b[i], dx = e.x - b.x, dz = e.z - b.z, l = Math.hypot(dx, dz) || 1; if (l > 13 || Math.abs(e.y - b.y) > 3 || (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / l < 0.8 || !w.open([b.x, eye(b), b.z], [e.x, e.y + 0.5, e.z], { bare: true })) continue; if (g.as[i]?.on) { leave(g, i); down(g, i); } push(g, i, (dx / l) * 6.5, 2.6, (dz / l) * 6.5); } }
  if (T.k === 'eye') { const x = b.x + Math.sin(yaw) * 0.9, z = b.z + Math.cos(yaw) * 0.9, f = w.floor(x, b.y, z, 0.6); if (!f || Math.abs(f.y - b.y) > 1) return say(g, s, 'No room here'); g.eyes.push({ id: g.serial++, s, x, y: f.y, z, hot: -9 }); ok = 'eye'; }
  if (T.k === 'load') { if (g.ammo[s] >= SHOTS) return say(g, s, 'Your gun is full'); g.ammo[s] = SHOTS; g.back[s] = 0; g.cxq.push(['i', s, 'load']); }
  if (T.k === 'count') { const k = all(g).filter((i) => hides(g, i) && far(g.b[i], b) < 20).length; g.cxq.push(['n', s, k]); if (g.auto[s]) bots.told(g, s, k); }
  if (g.uses[s] < 90) g.uses[s]--; g.cool[s] = g.q + T.wait * 0.98; if (ok === 'eye') g.evs.push({ e: 'eye' }); return true;
}
const say = (g, s, text) => { (g.role[s] ? g.cxq : g.hxq).push(['!', s, text]); return false; };
function push(g, i, x, y, z) { g.room[i] += 6; g.rise[i] += 3; g.loose[i] = g.q + 0.8; if (g.auto[i]) { Object.assign(g.b[i], { vx: x, vy: y, vz: z, on: 0, push: 0.3 }); bots.blown(g, i); } else g.hxq.push(['p', i, c(x), c(y), c(z)]); }
// A whistle: everybody around hears from which way it comes.
export function call(g, i) { const b = g.b[i], v = g.voice[i]; g.voice[i] = null; const o = v ? { i, x: v[0], y: v[1], z: v[2] } : { i, x: b.x, y: b.y + 0.6, z: b.z }; g.whq.push(o); g.hxq.push(['y', i]); bots.heard(g, o); }
export function whistle(g, s) { // on purpose: a dare that pays when the crew is near
  if (g.phase !== 'seek' || !hides(g, s) || g.whis[s] > g.q || g.bare[s]) return false; g.whis[s] = g.q + 7; const d = Math.min(99, ...all(g).filter((i) => g.role[i] === 1).map((i) => far(g.b[i], g.b[s]))); const p = d < 12 ? 14 : d < 25 ? 9 : d < 45 ? 4 : 1; g.pts[s] += p; g.hxq.push(['+', s, p, 'whistle']); if (g.dare[s]?.k === 'whistle' && d < 20) done(g, s); call(g, s); return true;
}

// ---------------------------------------------------------------- the match goes on
export function tick(g, dt, rnd, auto = []) {
  const ev = []; g.now += dt; for (const k of ['fx', 'hx', 'cx', 'wh']) { g[k] = g[`${k}q`]; g[`${k}q`] = []; } if (g.gone?.length) g.gone = g.gone.filter(([q]) => q > g.q - 2);
  for (let i = 0; i < g.n; i++) { const a = auto.includes(i); if (a !== g.auto[i]) { g.auto[i] = a; g.warp[i]++; Object.assign(g.b[i], { vx: 0, vy: 0, vz: 0, up: 0 }); g.mind[i] = {}; } }
  if (g.phase === 'pick') bots.study(g); if (g.phase === 'hide' || g.phase === 'seek') play(g, dt / 1000, rnd, ev); else if (g.phase === 'reveal' || g.phase === 'crown') g.q += dt / 1000;
  if ((g.phase === 'board' || g.phase === 'pick') && g.until - g.now > 1200 && g.rdy.length) { const p = all(g).filter((i) => i < g.n && !g.auto[i]); if (p.length && p.every((i) => g.rdy.includes(i))) g.until = g.now + 1200; }
  if (g.evs?.length) { ev.push(...g.evs); g.evs = []; } if (g.now < g.until) return ev; if (g.now < LOAD && late(g).length) { g.until = g.now + 500; return ev; }
  const r = () => rnd(1e6) / 1e6;
  if (g.phase === 'board') { cast(g, r); ev.push({ e: 'pick' }); }
  else if (g.phase === 'pick') { places(g, r); g.phase = 'hide'; g.until = g.now + HIDE + (g.r ? 0 : FIRST) - (g.opts.short ? 5000 : 0); g.q = -(g.until - g.now) / 1000; ev.push({ e: 'round' }); }
  else if (g.phase === 'hide') { g.phase = 'seek'; g.q = 0; g.until = g.now + g.end * 1000; if (g.toy) { lift(g, g.toy); } g.toy = 0; g.next = 12; for (const i of all(g)) { if (g.stay[i]) g.stay[i].from = 0; if (g.role[i]) g.pts[i] = Math.min(30, g.pts[i]); } bots.go(g); ev.push({ e: 'go' }); }
  else if (g.phase === 'seek') end(g, ev);
  else if (g.phase === 'reveal') { if (g.r + 1 >= g.of) { crown(g); ev.push({ e: 'crown' }); } else { cast(g, r); ev.push({ e: 'pick' }); } }
  else if (g.phase === 'crown') { g.over = true; ev.push({ e: 'over' }); }
  return ev;
}
// Drawn by lot: whoever has sought least often comes first. People who play together are never all on one side.
const real = (g) => (i) => i < g.n && !g.auto[i];
function lots(g, r) {
  const us = real(g), l = all(g).map((i) => [g.sought[i] + r() * 0.9, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), crew = l.slice(0, g.many), rest = l.slice(g.many);
  if (l.filter(us).length > 1) { if (!crew.some(us)) crew[crew.length - 1] = rest.find(us); else if (!rest.some(us)) crew[crew.findLastIndex(us)] = rest[0]; } return crew;
}
// In turn, after people have chosen for the first round: whoever has not sought yet, people before computer players.
const turns = (g, r) => all(g).map((i) => [g.sought[i] + (real(g)(i) ? 0 : 0.5) + r() * 0.4, i]).sort((a, b) => a[0] - b[0]).slice(0, g.many).map((x) => x[1]);
// Who seeks in the next round, and how the lot looks.
function cast(g, r) {
  g.r++; g.phase = 'pick'; g.rdy = []; Object.assign(g, fresh(g.N)); const same = g.first && (g.r === 0 || g.opts.keep), crew = same ? null : (g.draw ? lots : turns)(g, r); g.until = g.now + PICK + (g.r ? 0 : 4000) + (g.draw && !same ? DRAW : 0);
  g.role = same ? [...g.first] : all(g).map((i) => (crew.includes(i) ? 1 : 0)); g.first ||= [...g.role];
  for (const i of all(g)) { if (g.role[i]) g.sought[i]++; g.want[i] = -1; g.mind[i] = {}; g.b[i] = body(0, 0, 0); if (i >= g.n || g.auto[i]) { g.trick[i] = bots.trick(g, i, r); g.tool[i] = bots.tool(g, i, r); } }
  if (g.r) stage(g, r); // the first look of the lot is there from the beginning, everybody can look around while the others come in
  g.end = g.opts.last ? 480 : g.opts.short ? 150 : g.N <= 8 ? 210 : g.N <= 12 ? 240 : 270; g.wrap = g.opts.open ? [] : closing(g, r);
}
// What stands where on the lot in this round.
function stage(g, r) {
  const w = new World(), { bytes, l } = dress(w, r); g.look = pack(bytes); g.off = []; g.things = []; g.eyes = []; g.gone = []; g.count = Array(16).fill(0); g.shut = []; g.dark = {}; g.best = []; g.toy = 0; g.toyAt = 0;
  // Things that only the server knows of, so that not everything new is somebody.
  const free = SLOTS.filter((s, i) => s.base == null && !bytes[i] && r() < 0.32); for (const s of free) { const kind = s.kin[Math.floor(r() * s.kin.length)], T = tints(s, kind), t = stand(s, kind, T[Math.floor(r() * T.length)]); if (!clear(w, s, t)) continue; w.put(t); g.things.push({ id: 0, kind, tint: t.tint, x: t.x, y: t.y, z: t.z, a: t.a, v: -99 }); } for (const o of g.things) o.id = newId(g, r);
  for (let k = 0; k < 14; k++) { const i = Math.floor(r() * l.length), t = l[i]; if (t && SLOTS[i].base == null && !t.kidsOn && !SLOTS[i].on?.length && t.solid && !KINDS[t.kind].wall && r() < 0.8) { const q = settle(w, t.kind, t.tint, t.x + (r() - 0.5) * 1.6, t.y, t.z + (r() - 0.5) * 1.6, t.a + (r() - 0.5) * 1.4, 0, t); if (q && Math.hypot(q.x - t.x, q.z - t.z) > 0.15) { g.off.push(i); w.drop(t); w.put(q); g.things.push({ id: newId(g, r), kind: t.kind, tint: t.tint, x: q.x, y: q.y, z: q.z, a: q.a, v: -99 }); } } } // some real things stand a little oddly too
  kept.delete(g); lot(g);
}
// Closing time: the places farthest from one that is drawn by lot close first, so that what is left hangs together. With few people it goes faster.
function closing(g, r) {
  const last = Math.floor(r() * 16), P = PLACES.map((p, i) => i), d = (i) => Math.max(Math.abs((i % 4) - (last % 4)), Math.abs((i >> 2) - (last >> 2))) + Math.hypot((i % 4) - (last % 4), (i >> 2) - (last >> 2)) * 0.1 + r() * 0.05, l = P.sort((a, b) => d(b) - d(a)), out = []; const T = g.opts.last ? [[70, 3], [120, 3], [170, 3], [220, 2], [270, 2], [320, 1], [370, 1]] : g.opts.short ? (g.N <= 5 ? [[25, 6], [55, 5], [85, 3]] : g.N <= 9 ? [[30, 5], [65, 4], [100, 3]] : [[45, 5], [90, 5]]) : g.N <= 4 ? [[30, 6], [65, 5], [100, 3]] : g.N <= 6 ? [[40, 5], [80, 5], [125, 3]] : g.N <= 9 ? [[45, 5], [90, 4], [140, 3]] : [[60, 4], [110, 4], [160, 3]]; let k = 0; for (const [at, n] of T) { out.push({ at, l: l.slice(k, k + n) }); k += n; } return out;
}
// Everybody to their place: hiders where they wanted to start, the crew into its room.
function places(g, r) {
  const w = world(g), used = []; g.start = []; for (const i of all(g)) if (!g.role[i] && !PLACES[g.want[i]]) g.want[i] = i >= g.n || g.auto[i] ? bots.where(g, i, r) : Math.floor(r() * 16);
  const at = (i, x, y, z, yaw) => { let best = null; for (let k = 0; k < 26; k++) { const q = Math.sqrt(k / 26) * 2.6, a = k * 2.4, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, f = w.floor(X, y + 0.4, Z, 0.2); if (!f || Math.abs(f.y - y) > 0.5 || !w.fits(X, f.y + 0.02, Z, 0.4) || used.some((u) => Math.hypot(u[0] - X, u[1] - Z) < 0.9) || !w.open([x, y + 1, z], [X, y + 1, Z], { bare: true })) continue; best = [X, f.y, Z]; break; } const p = best || bots.spot(x, y, z); used.push([p[0], p[2]]); Object.assign(g.b[i], body(...p)); g.yaw[i] = yaw; g.pitch[i] = 0; g.warp[i]++; g.room[i] = 3; g.rise[i] = 3; g.flag[i] = 0; fit(g, i); };
  for (const i of all(g)) { if (g.role[i]) { const cx = (CREW.x0 + CREW.x1) / 2, cz = (CREW.z0 + CREW.z1) / 2; at(i, cx + (r() - 0.5) * 6, 0, cz + (r() - 0.5) * 2, 0); const T = TOOLS[g.tool[i]]; g.uses[i] = g.opts.plain ? 0 : T.n; } else { const p = PLACES[g.want[i]], s = p.starts[Math.floor(r() * p.starts.length)]; at(i, s[0], s[2] || 0, s[1], Math.atan2(p.x - s[0], p.z - s[1])); g.uses[i] = g.opts.plain ? 0 : TRICKS[g.trick[i]].n; } }
}
function play(g, dt, rnd, ev) {
  g.q += dt; const r = () => rnd(1e6) / 1e6, w = world(g), seek = g.phase === 'seek'; g.beat = (g.beat || 0) + 1;
  for (const i of all(g)) {
    const b = g.b[i], a = g.as[i]; b.sp = speed(g, i); const v = b.sp, loose = g.loose[i] > g.q; g.room[i] = Math.min(loose ? 16 : 4.5, g.room[i] + (v * 1.3 + 1) * dt); g.rise[i] = Math.min(loose ? 8 : 3.4, g.rise[i] + 7 * dt); if (g.coat[i] && g.coat[i][0] < g.q) g.coat[i] = null;
    if (g.role[i]) { if (g.ammo[i] < SHOTS) { g.back[i] += dt; if (g.back[i] >= BACK) { g.back[i] -= BACK; g.ammo[i]++; } } else g.back[i] = 0; }
    if (g.auto[i]) bots.play(g, i, dt, r, w); g.hist[i].push([g.q, b.x, b.y, b.z]); if (g.hist[i].length > 16) g.hist[i].shift();
    if (hides(g, i) && seek) { const h = g.hist[i], o = h[0], sp = h.length > 5 ? Math.hypot(b.x - o[1], b.z - o[3]) / Math.max(0.1, g.q - o[0]) : 0; if (sp > 0.7) for (const e of g.eyes) if (g.q - e.hot > 1.6 && Math.hypot(e.x - b.x, e.z - b.z) < 9 && Math.abs(e.y - b.y) < 3 && w.open([e.x, e.y + 0.4, e.z], [b.x, b.y + 0.5, b.z], { bare: true })) { e.hot = g.q; g.fxq.push(['m', e.id]); bots.flash(g, e); } }
  }
  if (!seek) return toy(g, r, w);
  if (g.beat % 3 === 0) nerves(g, dt * 3, r, w); closed(g, dt, ev);
  if (g.q >= g.next) { // everybody who hides has to make a sound
    for (const i of all(g)) if (hides(g, i) && !g.bare[i]) call(g, i); const left = g.end - g.q; g.next = g.q + (left < 62 ? (g.N <= 5 ? 10 : 14) : calls(g)); g.count = Array(16).fill(0); for (const i of all(g)) if (hides(g, i)) g.count[tile(g.b[i].x, g.b[i].z)]++; ev.push({ e: 'whistle' });
  }
  const left = all(g).filter((i) => hides(g, i)).length; if (left <= (g.opts.last ? 1 : 0)) { if (!g.stop) { g.stop = g.q + 1.6; } else if (g.q >= g.stop) end(g, ev); } else g.stop = 0;
}
// While the others hide, the crew warms up: one of the things in its room is not what it seems and hops when nobody looks at it.
function toy(g, r, w) {
  if (!g.toy) { if (g.q < (g.toyAt || -99) || g.q > -3 || !all(g).some((i) => g.role[i])) return; const l = lot(g).slots.filter((t) => t && t.solid && t.x > CREW.x0 && t.x < CREW.x1 && t.z > CREW.z0 && t.z < CREW.z1 && t.y < 0.3 && t.h < 1.4); if (!l.length) l.push(...lot(g).slots.filter((t) => t && t.solid && t.h < 1.2 && t.h > 0.5)); for (let k = 0; k < 14; k++) { const s = l[Math.floor(r() * l.length)], x = CREW.x0 + 1 + r() * (CREW.x1 - CREW.x0 - 2), z = CREW.z0 + 1 + r() * (CREW.z1 - CREW.z0 - 2), t = settle(w, s.kind, s.tint, x, 0.05, z, r() * 6.28); if (t) { g.toy = lay(g, s.kind, s.tint, t.x, t.y, t.z, t.a).id; g.hop = g.q + 1.5 + r() * 2; return; } } return; }
  if (g.q < g.hop) return; g.hop = g.q + 1.6 + r() * 2.6; const o = g.things.find((t) => t.id === g.toy), was = lot(g).odd.get(g.toy); if (!o || !was) { g.toy = 0; return; } for (let k = 0; k < 8; k++) { const a = r() * 6.28, d = 0.5 + r() * 0.9, t = settle(w, o.kind, o.tint, o.x + Math.cos(a) * d, o.y + 0.02, o.z + Math.sin(a) * d, o.a + (r() - 0.5) * 2, o.id, was); if (!t || t.x < CREW.x0 + 0.4 || t.x > CREW.x1 - 0.4 || t.z < CREW.z0 + 0.4 || t.z > CREW.z1 - 0.4) continue; w.drop(was); lot(g).odd.set(o.id, w.put(t)); Object.assign(o, { x: t.x, y: t.y, z: t.z, a: t.a, v: g.q }); g.cxq.push(['o', o.id]); return; }
}
// Points for keeping your nerve: one a second, more with the crew close by, more as something big.
function nerves(g, dt, r, w) {
  const crew = all(g).filter((i) => g.role[i] === 1 && g.hold[i] <= g.q);
  for (const i of all(g)) {
    if (!hides(g, i)) continue; const b = g.b[i], a = g.as[i], t = g.stay[i], me = a ? own(g, i) || make(a) : null; let n = 0, d0 = 99; for (const j of crew) { const e = g.b[j], d = far(e, b); d0 = Math.min(d0, d); if (d > 20 || !a) continue; const see = w.sees([e.x, eye(e), e.z], me, me) > 0; if (!see) { if (t?.on) t.on[j] = 0; continue; } n = Math.max(n, d < 7 ? 3 : d < 12 ? 2 : 1); if (t?.on) { if (d < 6) t.on[j] = 1; else if (t.on[j] && d > 8) { t.on[j] = 0; t.past++; } } }
    g.nerve[i] = n; if (a && !g.bare[i]) { g.pts[i] += dt * worth(a.kind) * (1 + n * 0.8) * (a.on ? 1 : 0.7); g.stat[i].hid += dt; } dares(g, i, dt, r, w, d0);
  }
}
function dares(g, i, dt, r, w, near) {
  if (i >= g.n || g.auto[i]) return; const b = g.b[i], a = g.as[i]; let o = g.dare[i]; if (!o) { if (g.q < (g.dareAt?.[i] ?? 14)) return; const l = DARES.filter((d) => d.k !== g.lastDare?.[i] && (d.k !== 'place' || g.q < g.end - 50)), d = l[Math.floor(r() * l.length)]; o = g.dare[i] = { k: d.k, t: d.t, m: d.m, got: 0, from: g.q }; if (d.k === 'place') { const at = tile(b.x, b.z), next = PLACES.map((_, k) => k).filter((k) => k !== at && !closes(g, k) && Math.abs((k % 4) - (at % 4)) + Math.abs((k >> 2) - (at >> 2)) === 1); if (!next.length) { g.dare[i] = null; return; } o.to = next[Math.floor(r() * next.length)]; } (g.lastDare ||= {})[i] = d.k; g.evs.push({ e: 'dare', i }); return; }
  const K = a && KINDS[a.kind], moved = o.x == null ? 0 : Math.hypot(b.x - o.x, b.z - o.z); o.x = b.x; o.z = b.z; const ok = o.k === 'near' ? a && near < 8 : o.k === 'big' ? a?.on && K.h > 1.78 : o.k === 'tiny' ? a?.on && Math.max(K.w, K.h, K.d) < 0.8 : o.k === 'high' ? a?.on && b.y > 1.9 : o.k === 'pair' ? a?.on && twin(g, i, w) : false;
  if (o.m) { if (a && moved < 3) o.got += moved; } else if (o.t) o.got = ok ? o.got + dt : Math.max(0, o.got - dt * 0.5); else if (o.k === 'place' && a && tile(b.x, b.z) === o.to) o.got = 1; if (o.got >= (o.t || o.m || 1)) done(g, i); else if (g.q - o.from > 75) { g.dare[i] = null; (g.dareAt ||= {})[i] = g.q + 4; g.evs.push({ e: 'dare', i }); }
}
const twin = (g, i, w) => { const a = g.as[i]; let ok = false; w.round(a.x, a.z, 2.2, (t) => { if (t.thing && t.id !== a.id && t.kind === a.kind) ok = true; }, true); return ok; };
function done(g, i) { g.dare[i] = null; g.pts[i] += 25; g.stat[i].dares++; (g.dareAt ||= {})[i] = g.q + 9; g.hxq.push(['+', i, 25, 'dare']); g.evs.push({ e: 'dare', i }); }
export const closes = (g, k) => g.shut.includes(k) || g.wrap.some((o) => o.at - 20 <= g.q && o.l.includes(k));
// Places that close. Whoever stays inside without the crew is found by the cleaners.
function closed(g, dt, ev) {
  for (const o of g.wrap) { if (!o.told && g.q >= o.at - 20) { o.told = 1; ev.push({ e: 'soon', l: o.l }); } if (!o.done && g.q >= o.at) { o.done = 1; g.shut.push(...o.l); ev.push({ e: 'shut', l: o.l }); } }
  if (!g.shut.length) return; for (const i of all(g)) { if (!hides(g, i)) continue; const b = g.b[i]; if (!g.shut.includes(tile(b.x, b.z))) { g.gas[i] = 0; continue; } if (!g.gas[i]) { g.gas[i] = g.q + 14; if (g.as[i] || g.coat[i]) expose(g, i); } else if (g.q >= g.gas[i]) { caught(g, i, -1); } else if (g.as[i]) expose(g, i); }
}
function end(g, ev) { // the round is over: who hid best, and what it was worth
  g.phase = 'reveal'; g.until = g.now + REVEAL; g.stop = 0; const left = all(g).filter((i) => hides(g, i)); for (const i of left) { g.pts[i] += g.opts.last ? 150 : 60; leave(g, i); } if (!left.length) for (const i of all(g)) if (g.role[i] && !g.found[i]) g.pts[i] += 40;
  g.best = all(g).filter((i) => g.top[i] && g.top[i].len > 6).sort((a, b) => g.top[b].v - g.top[a].v).slice(0, 3).map((i) => { const t = g.top[i]; g.stat[i].best = Math.max(g.stat[i].best, Math.round(t.len)); return { i, id: g.as[i]?.id || 0, kind: t.kind, tint: t.tint, x: +t.x.toFixed(2), y: +t.y.toFixed(2), z: +t.z.toFixed(2), a: +t.a.toFixed(3), t: Math.round(t.len), past: t.past, still: left.includes(i) }; });
  for (const i of all(g)) { g.pay[i] = Math.round(g.pts[i]); g.score[i] += g.pay[i]; g.bare[i] = 0; } g.left = left; g.log.push([g.r, left.length, g.N - g.many]); g.order = [...all(g)].sort((a, b) => g.score[b] - g.score[a] || a - b); ev.push({ e: 'end' });
}
function crown(g) { // the three best on the round stage of the quiz
  g.phase = 'crown'; g.until = g.now + CROWN; g.q = 0; g.winner = g.order[0]; const p = PLACES.find((q) => q.k === 'tv'); g.things = []; g.shut = []; g.dark = {}; g.eyes = []; for (const i of all(g)) { const k = g.order.indexOf(i), [x, z] = k < 3 ? [[-12, -9.6], [-13.5, -9.2], [-10.5, -9.2]][k] : [-15 + ((k * 1.13) % 6), -13.4 + (k % 3) * 0.9]; g.as[i] = null; g.role[i] = 0; g.found[i] = 0; const f = world(g).floor(p.x + x, 1.2, p.z + z, 0.5); g.b[i] = body(p.x + x, f ? f.y : 0.4, p.z + z); g.yaw[i] = 0; g.pitch[i] = 0; g.warp[i]++; g.flag[i] = 0; }
}
