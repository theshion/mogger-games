// Paint Job: an art robbery for up to 12. Thieves walk among a hundred visitors, paint fakes by hand and carry the real paintings to a van; security has to find them in the crowd.
// The phones move their own player and say what they do; the server checks it. Visitors, doors, things, who sees what, arrests, the clock and the computer players are decided here.
import { FRAMES, BOXES, SEATS, STALLS, DOORS, DOOR, VANS, VENTS, CELL, RING, ROOM, BOX, STARTS, POSTS, roomAt, outside } from '../../public/js/gallery/map.js';
import { World, body, bend, clamp, hurl, fly, ACT, IT, JOBS, EDGE, CORNER, GRAB, opens, solved, slide, scramble, dab, canvas, RUN, CHASE, HAUL, LUG, LOOKS_, TINTS, TALL, ROLLR } from '../../public/js/gallery/play.js';
import { match } from '../../public/js/gallery/refs.js';
import * as crowd from './gallerycrowd.js';
import * as nav from './gallerynav.js';
import * as bots from './gallerybots.js';

export const min = 1, max = 12, phased = true, live = true, crowd_ = true, fill = 1, made = 1, pace = 66; // made: goes up when a match that is running could not go on with new rules
export { crowd_ as crowd };
export const times = [4, 6, 8, 10, 12], timeName = 'Players';
export const called = [['Thieves', 'I want to steal', 'All of us steal'], ['Security', 'I want to guard']]; // the two sides in the lobby
export const random = ['The game draws who steals and who guards. You find out when the round starts', 'Everybody picks a side here'];
export const modes = {
  classic: { name: 'The big job', about: 'One round, 8 minutes. Thieves hide in a crowd of a hundred, security looks for them', opts: {} },
  quick: { name: 'Quick job', about: 'Five minutes, fewer paintings, and every thief brings two tools along', opts: { quick: true } },
  quiet: { name: 'Quiet day', about: 'Only 45 visitors. It is much harder to hide', opts: { quiet: true } },
};
export const levels = [
  ['Easy', 'Thieves are clumsy, security grabs the wrong people. Good for a first try'],
  ['Normal', 'About as good as most people'],
  ['Hard', 'They paint well, keep calm and notice who is not looking at the art'],
  ['Unbeatable', 'They know every drawer by heart and never lose a face in the crowd'],
];
export const rules = { alone: ['No help', 'Thieves get no arrow and no next step'], strict: ['Strict museum', 'Two wrong arrests and security is fired'] };
// What the host can set besides, as in a museum of one's own. 0: the game decides
export const choices = {
  guards: { name: 'Guards', list: [0, 1, 2, 3, 4], say: ['Auto'] }, paint: { name: 'Paintings', list: [0, 1, 2, 3, 4, 5, 6, 8], say: ['Auto'] },
  mins: { name: 'Minutes', list: [0, 5, 8, 12], say: ['Auto'] }, like: { name: 'Fakes must match', list: [0, 45, 60, 75], say: ['Auto'], unit: '%' },
};
const NAMES = ['Ash', 'Bela', 'Cyra', 'Dev', 'Elio', 'Faye', 'Gio', 'Hana', 'Idris', 'Jett', 'Kaya', 'Luca', 'Nova', 'Otis', 'Pia', 'Remy', 'Suki', 'Theo'];
const BOARD = 5000, LOAD = 60000, LOOK = 3500, PICK = 24000, REEL = 4000, END = 15000, AGO = -999, SHIFT = 7, RINGS = 14, GLOW = 14, R_ = { bag: 3 };
export const all = (g) => g.role.map((_, i) => i), nameOf = (g, i) => (i < g.n ? g.names[i] : g.bots[(i - g.n) % g.bots.length]);
export const thief = (g, i) => g.role[i] === 0, guard = (g, i) => g.role[i] === 1, me = (g, i) => g.pp[g.slot[i]];
const { hypot, sin, cos, abs, floor, round, PI, min: least, max: most } = Math;
export const guardsOf = (n, opts = {}) => clamp(opts.guards || (n <= 4 ? 1 : n <= 8 ? 2 : 3), 1, most(1, n - 1));
// How many paintings the thieves need: a row for 1, 2, 3 and 4 guards, from one thief to eleven. Found by letting the computer play hundreds of matches, so that both sides win about equally often
const NEED = [[2, 3, 4, 5, 5, 6, 6, 6, 6, 6, 6], [1, 2, 3, 3, 4, 5, 5, 6, 6, 6], [1, 1, 2, 3, 3, 4, 5, 5, 5], [1, 1, 2, 2, 3, 3, 4, 4]];
const QUICK = [[1, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4], [1, 1, 2, 2, 2, 3, 3, 4, 4, 4], [1, 1, 1, 2, 2, 2, 2, 2, 3], [1, 1, 1, 1, 1, 2, 2, 3]]; // the same for five minutes
const needOf = (T, S, o) => o.paint || ((o.quick ? QUICK : NEED)[least(S, 4) - 1][T - 1] ?? 6);
export const size = (n, opts, want) => most(2, n, want || 12);
export const teams = (opts = {}) => ({ k: 2, part: (n) => { const s = guardsOf(n, opts); return [n - s, s]; } });
setTimeout(() => nav.build(), 2500).unref();

export function create(n, { sides, cpu, ...opts }, rnd) {
  const N = cpu ? n + cpu.flat().length : size(n, opts, opts.talk), draw = !sides, ids = Array.from({ length: N }, (_, i) => i), r = () => rnd(1e6) / 1e6, zero = (v = 0) => ids.map(() => v);
  const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let role = draw ? null : [...sides, ...cpu.flatMap((l, t) => l.map(() => t))]; if (draw) { const G = guardsOf(N, opts), l = mix(ids), us = l.filter((i) => i < n), s = l.slice(0, G); if (n > 1 && !us.some((i) => !s.includes(i))) s[s.findIndex((i) => i < n)] = l.find((i) => !s.includes(i)); role = ids.map((i) => (s.includes(i) ? 1 : 0)); }
  if (!role.includes(1)) role[N - 1] = 1; if (!role.includes(0)) role[N - 1] = 0; const T = role.filter((x) => !x).length, S = N - T, mins = opts.mins || (opts.quick ? 5 : 8);
  const g = { made, n, N, opts, names: [], bots: mix(NAMES), draw, role, T, lvl: ids.map((i) => (i < n ? 1 : cpu?.flat()[i - n] ?? 1)), now: 0, q: 0, phase: 'board', until: BOARD, in: [], rdy: [], serial: 1, fx: [], fxq: [], hx: [], hxq: [], cx: [], cxq: [], evs: [], ch: {},
    pp: [], slot: zero(-1), tint: zero(0), look: ids.map(() => rnd(LOOKS_)), b: ids.map(() => body(0, 0, 0)), yaw: zero(), pitch: zero(), warp: zero(1), room: zero(3), rise: zero(3), loose: zero(AGO), flag: zero(), auto: ids.map((i) => i >= n), hist: ids.map(() => []), mind: ids.map(() => ({})), say: ids.map(() => []), ask: ids.map(() => null), beat: 0,
    bag: ids.map(() => Array(R_.bag).fill(0)), hand: zero(-1), key: zero(), card: zero(), carry: zero(null), job: zero(null), sit: zero(null), emote: zero(null), idle: zero(), stun: zero(AGO), st: zero(''), by: zero(-1), tug: zero(), tap: zero(AGO), cell: zero(null), times: zero(), cool: zero(AGO), dash: zero(AGO), ram: zero(AGO), radio: zero(AGO), meter: zero(), quiet: zero(AGO), noise: zero(), eyes: ids.map(() => []),
    items: [], fr: FRAMES.map(() => ({ s: 0, e: 0 })), box: BOXES.map(() => 0), door: DOORS.map(() => ({ o: 0, u: 0, t: AGO })), canv: [], photo: [], van: rnd(VANS.length), code: '', got: [], strikes: 0, need: needOf(T, S, opts), lives: opts.strict ? 2 : 2 * S + 1, mins, end: mins * 60, like: opts.like || 60, pings: [], alarm: AGO,
    stat: ids.map(() => ({ photos: 0, paint: 0, hung: 0, out: 0, freed: 0, fled: 0, arrests: 0, wrong: 0, found: 0, back: 0 })), over: false, winner: null, why: '', cards: [] };
  while (new Set(g.code).size < 3) g.code = String(100 + rnd(900)); stock(g, r); return g;
}
// What lies in which drawer. Every kind of thing has rooms where one would look for it
const HOME = { camera: ['lobby', 'shop', 'office'], paint: ['storage', 'closet', 'workshop'], canvas: ['storage', 'closet', 'workshop', 'archive'], knife: ['kitchen', 'office', 'workshop'], tape: ['shop', 'office', 'storage', 'archive'], key: ['lobby', 'kitchen', 'office', 'shop'], note: ['office', 'lobby', 'director'] };
export const home = HOME, OPEN = ['lobby', 'shop', 'office', 'storage', 'closet', 'kitchen']; // rooms that nobody locks
const KIT = ['camera', 'canvas', 'paint', 'knife', 'tape', 'canvas']; // on a quick job everybody has two of these in the pocket from the start
function stock(g, r) {
  if (g.opts.quick) all(g).filter((i) => thief(g, i)).forEach((i, n) => { for (const k of [0, 1]) g.bag[i][k] = item(g, KIT[(2 * n + k) % 6], { at: 'p' }).id; });
  const { T, need } = g, half = most(5, Math.ceil(T * 0.6)), l = [['camera', most(4, Math.ceil(T / 3))], ['paint', half], ['knife', half], ['tape', half], ['canvas', need + 4], ['key', most(3, Math.ceil(T / 2))], ['note', 2]], full = new Set();
  for (const open of [true, false]) for (const [k, n] of l) for (let i = 0; i < n; i++) { // first those that lie where nothing is locked: one of each, and a canvas for every painting
    if ((i < (k === 'canvas' ? need : 1)) !== open) continue; const free = (f) => BOXES.filter((b) => !full.has(b.i) && b.r !== 'security' && (!open || OPEN.includes(b.r)) && f(b)); let bs = free((b) => HOME[k].includes(b.r)); if (!bs.length) bs = free(() => true); if (!bs.length) bs = BOXES.filter((b) => b.r !== 'security');
    const b = bs[floor(r() * bs.length)]; full.add(b.i); item(g, k, { at: 'b', box: b.i });
  }
}
const newId = (g) => g.serial++;
export function item(g, k, o) { const t = { id: newId(g), k: IT[k] ?? k, ...o }; g.items.push(t); touch(g, 'it'); return t; }
export const touch = (g, ...l) => { for (const k of l) g.ch[k] = g.q; };
export const get = (g, id) => (id ? g.items.find((t) => t.id === id) : null);
export const has = (g, i, k) => { for (const id of g.bag[i]) { const t = get(g, id); if (t && t.k === IT[k]) return t; } return null; };

// ---------------------------------------------------------------- what is not saved: walls with their doors, and what the canvases look like
const kept = new WeakMap();
export function world(g) { let w = kept.get(g); if (w) return w; w = new World(); DOORS.forEach((d, i) => w.door(i, d.kind === 'stall' ? shutStall(g, d.stall) : !g.door[i].o)); const v = VANS[g.van]; w.put({ k: 'b', x0: v.x0, x1: v.x1, z0: v.z0, z1: v.z1, y0: 0, y1: v.h, m: 'van', n: 0 }); kept.set(g, w); return w; }
const shutStall = (g, s) => !!g.stall?.[s];
const grids = new WeakMap(); export function grid(g, c) { let m = grids.get(g); if (!m) grids.set(g, (m = new Map())); let o = m.get(c.id); if (!o) { o = canvas(); for (const s of c.st) dab(o, unstroke(s)); m.set(c.id, o); } return o; }
export const unstroke = ([b, c, p]) => ({ b, c, p: Buffer.from(p, 'base64') });

// ---------------------------------------------------------------- what the phones see
const c50 = (n) => round(n * 50), a8 = (a) => round((a / (PI * 2)) * 256) & 255, tenth = (g, u) => most(0, round((u - g.q) * 10));
const FULL = 9, NEAR = 26;
function people(g, s) { // nine bytes for everybody: which place in the row, where, which way, what they do, what they hold. The row is shuffled, so that a phone of security never knows who is a player
  const p = s >= 0 ? me(g, s) : null, out = []; g.pp.forEach((o, k) => { if (o.out || (s >= 0 && k === g.slot[s])) return; const near = !p || (hypot(o.x - p.x, o.z - p.z) < NEAR && (abs(o.y - p.y) < 3 || hypot(o.x - p.x, o.z - p.z) < 20)); if (!near && (g.beat + k) % 4) return; out.push(o, k); });
  const u = Buffer.alloc((out.length / 2) * FULL); for (let i = 0, j = 0; i < out.length; i += 2, j += FULL) { const o = out[i], x = round((o.x - BOX.x0) * 100), z = round((o.z - BOX.z0) * 100); u[j] = out[i + 1]; u[j + 1] = x >> 8; u[j + 2] = x; u[j + 3] = z >> 8; u[j + 4] = z; u[j + 5] = clamp(round((o.y + 0.3) * 16), 0, 255); u[j + 6] = a8(o.a); u[j + 7] = o.act | (o.f || 0) << 5; u[j + 8] = o.h || 0; }
  return u.toString('base64');
}
// Parts of the match that change now and then. They go out when they do, and all of them with the view. Security is not told how good a fake is, nor of those that nobody can see yet.
const guards = (g, s) => s >= 0 && guard(g, s) && g.phase !== 'end';
const PART = {
  it: (g, s) => g.items.filter((t) => t.at === 'f' || (t.at === 'b' && g.box[t.box])).map((t) => [t.id, t.k, t.at === 'f' ? 0 : t.box + 1, t.at === 'f' ? c50(t.x) : 0, t.at === 'f' ? c50(t.y) : 0, t.at === 'f' ? c50(t.z) : 0, a8(t.a || 0), t.f ?? t.c ?? 0]),
  fr: (g, s) => g.fr.flatMap((f, i) => (f.s || f.e ? [[i, f.s, f.e, f.c || 0, guards(g, s) ? 0 : f.s === 2 ? (f.rung ? 0 : round(f.t + RINGS)) : f.pct || 0]] : [])), bx: (g) => g.box.join(''), dr: (g) => g.door.map((d) => d.o + d.u * 2).join(''), ph: (g, s) => (guards(g, s) ? [] : g.photo),
  got: (g, s) => ({ got: g.got.length, need: g.need, strikes: g.strikes, lives: g.lives, end: g.end, code: s >= 0 && thief(g, s) && g.knows ? g.code : '' }), cv: (g, s) => (guards(g, s) ? g.canv.filter((c) => g.fr[c.f].c === c.id || g.items.some((t) => t.c === c.id && t.at === 'f')).map((c) => [c.id, c.f, 0, c.st.length]) : g.canv.map((c) => [c.id, c.f, c.pct, c.st.length])),
  crew: (g, s) => all(g).map((i) => (s >= 0 && guard(g, s) && thief(g, i) ? [i, -1, g.st[i] === 'cell' ? 'cell' : ''] : [i, g.slot[i], g.st[i], ...(thief(g, i) ? [g.bag[i].map((id) => get(g, id)?.k || 0), g.key[i], g.card[i], g.carry[i]?.roll ? 1 : 0] : [])])),
  bag: (g, s) => (s < 0 ? null : { bag: g.bag[s].map((id) => { const t = get(g, id); return t ? [t.id, t.k, t.c || 0] : 0; }), hand: g.hand[s], key: g.key[s], card: g.card[s], roll: g.carry[s]?.roll ? get(g, g.carry[s].roll)?.f ?? -1 : -1, man: g.carry[s]?.k ?? -1, st: g.st[s], sit: g.sit[s], cell: g.cell[s], times: g.times[s], look: g.look[s] }),
};
const asked = (m) => Array.isArray(m.ask) && m.ask.length === 2 && m.ask.every((x) => Number.isInteger(x) && x >= 0);
export function peek(g, uid, m) { if (asked(m)) (g.peek ||= {})[uid] = m.ask; } // somebody who only watches wants to see a fake
export function snap(g, s, uid) {
  const on = g.phase === 'play' || g.phase === 'end', b = s >= 0 ? g.b[s] : null, out = { t: 'w', q: round(g.q * 1000), e: [...g.fx, ...(s >= 0 && guard(g, s) ? g.cx : g.hx)] }; if (on) out.p = people(g, s); const late = g.q - 0.22;
  for (const k in PART) if ((g.ch[k] ?? AGO) > late) (out.s ||= {})[k] = PART[k](g, s);
  if (b && on) { const J = g.job[s]; out.me = [c50(b.x), c50(b.y), c50(b.z), g.warp[s], a8(g.yaw[s]), round(g.meter[s] * 100), tenth(g, g.stun[s]), J ? round(clamp((J.t || 0) / (J.T || 1)) * 100) : -1, J ? J.done || 0 : 0, tenth(g, g.cool[s]), round(g.tug[s] * 100), tenth(g, g.ram[s])]; if (g.eyes[s].length) out.y = g.eyes[s]; }
  if (s >= 0 && g.say[s].length) { out.m = g.say[s]; g.say[s] = []; } const pg = g.pings.filter((p) => p.team === (s >= 0 ? g.role[s] : 1)); if (pg.length) out.b = pg.map((p) => [p.id, p.kind, c50(p.x), c50(p.y), c50(p.z), round((p.until - g.q) * 10), p.by ?? -1]);
  const want = s >= 0 ? g.ask[s] : g.peek?.[uid]; if (want) { const [id, from] = want, c = g.canv.find((x) => x.id === id); if (s >= 0) g.ask[s] = null; else delete g.peek[uid]; if (c) { let n = from, l = 0; while (n < c.st.length && n < from + 400 && l < 14000) l += c.st[n++][2].length + 12; out.cv = [id, from, c.st.slice(from, n), c.st.length]; } } if (g.vo?.length && b) { const l = g.vo.filter((v) => v.s !== s).map((v) => heard(g, v, s)).filter(Boolean); if (l.length) out.v = l; }
  if (g.phase === 'play' && s >= 0 && s < g.n && thief(g, s) && !g.opts.alone && !g.auto[s] && (g.beat + s * 5) % 16 === 0) out.h = bots.advice(g, s) || 0; return out; // now and then: what to do next
}
export function view(g, you) {
  const on = g.phase === 'play' || g.phase === 'end', G = you >= 0 && guard(g, you), parts = {}; for (const k in PART) parts[k] = PART[k](g, you);
  return { you, n: g.n, N: g.N, opts: g.opts, phase: g.phase, left: most(0, round(g.until - g.now)), q: round(g.q * 1000), names: all(g).map((i) => nameOf(g, i)), role: g.role, draw: !!g.draw, late: late(g), rdy: g.rdy, need: g.need, mins: g.mins, like: g.like, lives: g.lives, van: G && g.phase !== 'end' ? -1 : g.van, looks: on ? g.pp.map((p) => p.look * 4 + p.tint) : [], look: you >= 0 ? g.look[you] : 0, tint: you >= 0 ? g.tint[you] : 0, slot: you >= 0 ? g.slot[you] : -1, wear: G ? [] : all(g).map((i) => (thief(g, i) ? g.look[i] : -1)), parts,
    stat: g.phase === 'end' ? g.stat : undefined, cards: g.phase === 'end' ? g.cards : undefined, loot: g.phase === 'end' ? g.got.map((t) => [t.f, t.by, t.pct]) : undefined, who: g.phase === 'end' ? all(g).map((i) => g.slot[i]) : undefined, over: g.over, winner: g.winner, why: g.why };
}
// Somebody speaks: everybody close by hears it from that side, also the other team. Only the own team is told who it is
const heard = (g, v, s) => { const a = me(g, v.s), b = me(g, s), dx = a.x - b.x, dz = a.z - b.z, d = hypot(dx, dz, (a.y - b.y) * 1.6), team = g.role[v.s] === g.role[s]; return d > 15 ? null : [a8(Math.atan2(dx, dz)), round(clamp(1.15 - d / 15) * 100), v.d, team ? v.s : -2 - ((v.s * 5 + g.van * 4 + 7) % 13)]; }; // a voice of the other side has a number of its own, not the seat
export const seen = (e) => e, span = () => 0, ready = () => false, forced = () => null, bot = () => null;
export function result(g) { const p = all(g).filter((i) => i < g.n), a = p.filter((i) => g.role[i] === g.winner), b = p.filter((i) => g.role[i] !== g.winner); return b.length ? [a, b] : [a]; }

// ---------------------------------------------------------------- small helpers
const note = (g, s, text) => { if (s >= 0 && s < g.n) g.say[s].push(text); return false; };
export const place = (x, y, z) => roomAt(x, y, z).name;
export function ping(g, team, kind, x, y, z, secs = 7, by = -1) { const o = g.pings.find((p) => p.team === team && p.kind === kind && hypot(p.x - x, p.z - z) < 5 && p.until - g.q > 1); if (o) { Object.assign(o, { x, y, z, until: g.q + secs }); return o; } const p = { id: newId(g), team, kind, x, y, z, by, until: g.q + secs, from: g.q }; g.pings.push(p); (team ? g.cxq : g.hxq).push(['ping', kind, c50(x), c50(y), c50(z), by]); if (team) bots.told(g, p); return p; }
export const loose = (g, i) => g.st[i] === '' && g.stun[i] <= g.q; // free to do something
const near = (g, i, x, y, z, far) => { const b = g.b[i]; return hypot(b.x - x, b.z - z) <= far + 0.5 && abs(b.y - y) < 2; };
const reach = (g, i, x, y, z) => world(g).reach(g.b[i], x, y, z), inside = (g, i, r) => { const b = g.b[i]; return roomAt(b.x, b.y + 0.1, b.z).k === r; }; // nothing through a wall
export const front = (f, d = 1.1) => [f.x + sin(f.a) * d, ROOM[f.r].y, f.z + cos(f.a) * d];
export const topspeed = (g, i) => (g.stun[i] > g.q || g.st[i] === 'held' || (guard(g, i) && g.q < SHIFT) ? 0 : g.carry[i]?.roll ? LUG : g.carry[i] ? HAUL : guard(g, i) ? CHASE : RUN);
const seated = (g, i) => { const s = g.sit[i]; return s ? (s[0] === 'seat' ? SEATS[s[1]] : STALLS[s[1]]) : null; };

// ---------------------------------------------------------------- what the phones say: where they are, and what they do
export function walk(g, s, x, y, d, go, m = {}) {
  if (asked(m)) g.ask[s] = m.ask; if (typeof m.v === 'string' && m.v.length < 1400 && g.phase !== 'board') (g.voq ||= []).push({ s, d: m.v }); if (g.phase !== 'play' || x == null) return true; const { z } = m; if (![x, y, z, d, m.p].every(Number.isFinite)) return false;
  if (m.w === g.warp[s]) { g.yaw[s] = bend(d); g.pitch[s] = clamp(m.p, -1.5, 1.5); }
  if (Array.isArray(m.u)) for (const a of m.u.slice(0, 8)) if (Array.isArray(a)) act_(g, s, a, m);
  if (m.w === g.warp[s] && g.st[s] !== 'held') {
    const b = g.b[s], l = hypot(x - b.x, z - b.z), up = y - b.y; if (g.sit[s]) { if (l < 0.6) return true; stand(g, s); } if (l > g.room[s] + 0.5 || up > g.rise[s] + 0.4 || y < -2 || y > 14) return false; if (l > 0.02 && !passes(g, s, b, x, y, z)) return false; if (guard(g, s) && outside(x, z)) return false; if (g.st[s] === 'cell' && !inCell(x, z)) return false;
    if (g.job[s] && l > 0.12 && g.job[s].far + 0.3 < hypot(x - g.job[s].x, z - g.job[s].z)) quit(g, s); g.room[s] -= l; if (up > 0) g.rise[s] -= up; b.vx = (x - b.x) / 0.06; b.vz = (z - b.z) / 0.06; b.x = x; b.y = y; b.z = z; b.low = m.k & 2 ? 1 : 0; b.on = m.k & 1 ? 0 : 1; g.flag[s] = m.k & 7; if (l > 0.05) g.emote[s] = null;
  } return true;
}
export const inCell = (x, z) => x > CELL.x0 && x < CELL.x1 + 0.2 && z > CELL.z0 - 0.2 && z < CELL.z1;
// Nothing solid between here and there, apart from doors that open for this one.
function passes(g, s, b, x, y, z) { const w = world(g); for (const h of [0.75, 1.45]) { const o = [b.x, b.y + h, b.z], dx = x - b.x, dy = y - b.y, dz = z - b.z, l = hypot(dx, dy, dz); for (let k = 0; k < 4; k++) { const t = w.ray(...o, dx / l, dy / l, dz / l, l); if (!t) return true; const i = t.s.door ? t.s.door - 1 : -1; if (i >= 0 && may(g, s, i)) { swing(g, i, 1); continue; } break; } } return false; }
export const may = (g, s, i) => opens(DOORS[i], guard(g, s), !!g.card[s], !!g.door[i].u);
function swing(g, i, o) { const d = g.door[i]; if (d.o === o) { d.t = g.q; return; } d.o = o; d.t = g.q; world(g).door(i, !o); touch(g, 'dr'); }

// One thing somebody does. a: its name and what it is about
export function act_(g, s, a, m = {}) {
  const [k, x, y, z] = a; if (g.phase !== 'play') return false; if (k === 'stuck') return stuck(g, s); if (k === 'tug') return tug(g, s, x); if (k === 'slide') return tile(g, s, x); if (k === 'vent') return vent(g, s, x); if (k === '-') return quit(g, s); if (!loose(g, s)) return false; const T = thief(g, s);
  if (k === '+') return begin(g, s, x, y); if (k === 'emote') { g.emote[s] = Number.isInteger(x) && x > 0 && x < 32 ? x : null; return true; } if (k === 'hand') { g.hand[s] = Number.isInteger(x) && x >= -1 && x < R_.bag ? x : -1; touch(g, 'bag'); return true; } if (k === 'stand') return stand(g, s); if (k === 'sit') return sit(g, s, x, y);
  if (!T) { if (k === 'grab') return grab(g, s, x); if (k === 'letgo') return letGo(g, s); if (k === 'radio' && [x, y, z].every(Number.isFinite) && g.radio[s] < g.q) { g.radio[s] = g.q + 2.5; ping(g, 1, 'radio', clamp(x, BOX.x0, BOX.x1), clamp(y, 0, 12), clamp(z, BOX.z0, BOX.z1), 9, s); return true; } return false; }
  if (k === 'radio' && [x, y, z].every(Number.isFinite) && g.radio[s] < g.q) { g.radio[s] = g.q + 2.5; ping(g, 0, 'radio', clamp(x, BOX.x0, BOX.x1), clamp(y, 0, 12), clamp(z, BOX.z0, BOX.z1), 9, s); return true; }
  if (k === 'take') return take(g, s, x); if (k === 'drop') return drop(g, s, x); if (k === 'throw') return hurl_(g, s, x); if (k === 'give') return give(g, s, x, y); if (k === 'charge') return charge(g, s); const J = g.job[s]; if (!J) return false;
  if (k === 'edge' && J.k === 'cut') return edge(g, s, J, x); if (k === 'corner' && J.k === 'hang') return corner(g, s, J, x); if (k === 'ref' && J.k === 'paint') return choose(g, s, J, x); if (k === 'st' && J.k === 'paint') return paint(g, s, J, x); if (k === 'wipe' && J.k === 'paint') return wipe(g, s, J); if (k === 'code' && J.k === 'code') return code(g, s, J, x); return false;
}
function stuck(g, s) { if (g.cool[s] > g.q || g.st[s] === 'held') return false; g.cool[s] = g.q + 5; const b = g.b[s]; if (g.sit[s]) stand(g, s); quit(g, s); const c = g.st[s] === 'cell', n = c ? nav.node(4, 0, -24) : nav.node(b.x, b.y, b.z, 5); warp(g, s, nav.px(n), nav.py(n), nav.pz(n)); return true; }
export function warp(g, i, x, y, z, yaw) { Object.assign(g.b[i], body(x, y, z)); g.warp[i]++; g.room[i] = 3; g.rise[i] = 3; g.hist[i] = []; if (yaw != null) g.yaw[i] = yaw; }

// ---------------------------------------------------------------- sitting down, as all the others do
export function sit(g, s, kind, i) {
  if (g.carry[s] || g.sit[s]) return false; const o = kind === 'seat' ? SEATS[i] : kind === 'stall' ? STALLS[i] : null; if (!o) return false; const y = o.f ?? o.y; if (!near(g, s, o.x, y, o.z, 1.8)) return false; if (busy(g, kind, i)) return note(g, s, kind === 'stall' ? 'Somebody is in there' : 'That seat is taken');
  quit(g, s); g.sit[s] = [kind, i]; Object.assign(g.b[s], { x: o.x, y, z: o.z, vx: 0, vy: 0, vz: 0, on: 1 }); g.yaw[s] = o.a; g.emote[s] = null; if (kind === 'stall') { (g.stall ||= {})[i] = 1; world(g).door(o.dr, 1); touch(g, 'dr'); g.door[o.dr].o = 0; } touch(g, 'bag'); return true;
}
export const busy = (g, kind, i) => all(g).some((j) => g.sit[j]?.[0] === kind && g.sit[j][1] === i) || crowd.sits(g, kind, i);
export function stand(g, s) { const o = g.sit[s]; if (!o) return false; const q = seated(g, s), stall = o[0] === 'stall'; g.sit[s] = null; if (g.job[s]) quit(g, s); const d = stall ? 0 : q.d; Object.assign(g.b[s], { x: q.x + sin(q.a) * d, z: q.z + cos(q.a) * d }); g.room[s] += 1.2; if (stall) unstall(g, o[1]); touch(g, 'bag'); return true; }
function unstall(g, i) { if (!g.stall?.[i]) return; delete g.stall[i]; const d = STALLS[i].dr; g.door[d].o = 1; world(g).door(d, 0); touch(g, 'dr'); }

// ---------------------------------------------------------------- things that take a moment
const JOBS_AT = { photo: 1, cut: 1, hang: 1, inspect: 1 };
export function begin(g, s, k, id) {
  const T = thief(g, s), b = g.b[s]; if (g.job[s]?.k === k && g.job[s].id === id) return true; if (!JOBS[k] || (g.carry[s] && !(g.carry[s].roll ? ['van', 'door', 'code', 'bar'] : ['lock']).includes(k))) return false; quit(g, s); const o = { k, id, t: 0, T: JOBS[k].t || 0, x: b.x, z: b.z, far: 0.7, done: 0, at: g.q }, on = () => { if (g.sit[s] && k !== 'paint') stand(g, s); const t = k === 'box' ? BOXES[id] : F && JOBS_AT[k] ? F : k === 'roll' ? get(g, id) : DOORS[id] && ['door', 'code', 'bar'].includes(k) ? DOORS[id] : null; if (t) o.face = Math.atan2(t.x - b.x, t.z - b.z); g.job[s] = o; g.emote[s] = null; return true; }, F = FRAMES[id], fr = g.fr[id];
  if (T) {
    if (k === 'box') { const x = BOXES[id]; if (!x || g.box[id] || !near(g, s, x.x, x.y, x.z, JOBS.box.far) || !inside(g, s, x.r)) return false; return on(); }
    if (k === 'photo') { if (!F || fr.s || !near(g, s, F.x, ROOM[F.r].y, F.z, JOBS.photo.far)) return false; if (!has(g, s, 'camera')) return note(g, s, 'You need a camera for that'); if (g.photo.includes(id)) return note(g, s, 'You have a photo of this one'); return on(); }
    if (k === 'roll') { const t = get(g, id); if (!t || t.k !== IT.roll || t.at !== 'f' || t.vx || !near(g, s, t.x, t.y - 0.2, t.z, JOBS.roll.far) || !reach(g, s, t.x, t.y + 0.15, t.z)) return false; return on(); }
    if (k === 'cut') { if (!F || fr.s || !near(g, s, F.x, ROOM[F.r].y, F.z, JOBS.cut.far)) return false; if (!has(g, s, 'knife')) return note(g, s, 'You need a craft knife to cut it out'); if (all(g).some((j) => j !== s && g.job[j]?.k === 'cut' && g.job[j].id === id)) return note(g, s, 'Somebody of your crew is at it'); o.done = fr.e; return on(); }
    if (k === 'hang') { if (!F || fr.s !== 2 || !near(g, s, F.x, ROOM[F.r].y, F.z, JOBS.hang.far)) return false; const t = fake(g, s, id); if (!t) return note(g, s, 'You need a fake of this painting'); if (!has(g, s, 'tape')) return note(g, s, 'You need tape to hang it'); const c = g.canv.find((q) => q.id === t.c); if (c.pct < g.like) return note(g, s, `Your fake matches ${c.pct}%. It has to be ${g.like}%`); o.item = t.id; return on(); }
    if (k === 'paint') { const t = get(g, id); if (!t || !g.bag[s].includes(id) || (t.k !== IT.canvas && t.k !== IT.fake)) return false; if (!has(g, s, 'paint')) return note(g, s, 'You need paints'); if (t.k === IT.canvas && !g.photo.length) return note(g, s, 'Take a photo of a painting first'); if (!b.on) return false; o.c = t.c || 0; return on(); }
    if (k === 'door' || k === 'code' || k === 'bar') { const d = DOORS[id]; if (!d || g.door[id].u && k !== 'bar' || !near(g, s, d.x, d.y, d.z, 1.9 + (d.b - d.a) / 2)) return false; const back = d.exit && d.lock !== 'bar' && outside(b.x, b.z); /* from outside there is a handle */ if (k === 'door' && back) return on(); if (k === 'door' && d.lock === 'brass' && !g.key[s]) return note(g, s, 'Locked. You need a brass key'); if (k === 'door' && d.lock === 'card' && !g.card[s]) return note(g, s, 'Locked. You need a keycard'); if ((k === 'code') !== (d.lock === 'code') || (k === 'bar') !== (d.lock === 'bar')) return false; return on(); }
    if (k === 'van') { const v = VANS[g.van]; if (!g.carry[s]?.roll || !near(g, s, v.bx, 0, v.bz, JOBS.van.far)) return false; return on(); }
    if (k === 'pick') { const j = id; if (!guard(g, j) || g.card[s] || !near(g, s, g.b[j].x, g.b[j].y, g.b[j].z, JOBS.pick.far) || !reach(g, s, g.b[j].x, g.b[j].y + 1, g.b[j].z)) return false; o.far = 99; return on(); }
    if (k === 'cell') { if (!near(g, s, DOOR.cell.x - 0.7, 0, DOOR.cell.z, JOBS.cell.far)) return false; if (!g.card[s]) return note(g, s, 'You need a keycard'); return on(); }
    return false;
  }
  if (k === 'inspect') { if (!F || fr.s === 4 || !near(g, s, F.x, ROOM[F.r].y, F.z, JOBS.inspect.far)) return false; return on(); }
  if (k === 'lock') { if (!g.carry[s] || g.carry[s].wrong || !near(g, s, RING.x, 0, RING.z, JOBS.lock.far)) return false; return on(); }
  if (k === 'stall') { const t = STALLS[id]; if (!t || !near(g, s, t.x + sin(t.a) * 1.2, t.y, t.z + cos(t.a) * 1.2, JOBS.stall.far)) return false; return on(); }
  if (k === 'roll') { const t = get(g, id); if (!t || t.at !== 'f' || t.vx || !near(g, s, t.x, t.y - 0.2, t.z, JOBS.roll.far) || !reach(g, s, t.x, t.y + 0.15, t.z)) return false; return on(); }
  return false;
}
export function quit(g, s) { const J = g.job[s]; if (!J) return false; g.job[s] = null; if (J.k === 'cut' && g.fr[J.id].s === 0) { g.fr[J.id].e = J.done; touch(g, 'fr'); } return true; }
export const fake = (g, s, f) => { for (const id of g.bag[s]) { const t = get(g, id); if (t?.k === IT.fake && g.canv.find((c) => c.id === t.c)?.f === f) return t; } return null; };
function work(g, s, dt, r) {
  const J = g.job[s]; if (!J) return; if (!loose(g, s)) return quit(g, s); if (J.k === 'pick') { const e = g.b[J.id], b = g.b[s]; if (hypot(e.x - b.x, e.z - b.z) > 2.1 || abs(e.y - b.y) > 1.5) { quit(g, s); return note(g, s, 'Too far away'); } } if (!J.T) return; J.t += dt; if (J.t < J.T) return; const id = J.id; g.job[s] = null; const b = g.b[s], T = thief(g, s);
  if (J.k === 'box') { g.box[id] = 1; touch(g, 'bx', 'it'); g.fxq.push(['box', id]); }
  else if (J.k === 'photo') { if (!g.photo.includes(id)) { g.photo.push(id); g.stat[s].photos++; touch(g, 'ph'); g.fxq.push(['flash', g.slot[s]]); g.hxq.push(['photo', s, id]); } }
  else if (J.k === 'roll' && T) { const t = get(g, id); if (t?.at === 'f') { t.at = 'c'; g.carry[s] = { roll: id }; g.hand[s] = -1; touch(g, 'it', 'bag', 'crew'); g.fxq.push(['lift', g.slot[s]]); } }
  else if (J.k === 'roll') { const t = get(g, id); if (t?.at === 'f') seize(g, s, t, r); }
  else if (J.k === 'door') { const d = g.door[id]; d.u = 1; swing(g, id, 1); touch(g, 'dr'); g.fxq.push(['key', id]); }
  else if (J.k === 'bar') { g.door[id].u = 1; swing(g, id, 1); g.door[id].hold = g.q + 9; g.alarm = g.q + 8; const d = DOORS[id]; g.fxq.push(['bell', id]); ping(g, 1, 'bell', d.x, d.y, d.z, 9); }
  else if (J.k === 'van') deliver(g, s);
  else if (J.k === 'pick') { g.card[s] = 1; touch(g, 'bag', 'crew'); g.fxq.push(['card', g.slot[s]]); note(g, s, 'You have a keycard. It opens security and the cell'); setLate(g, 4, 'robbed', id); }
  else if (J.k === 'cell') { const i = DOOR.cell.i; swing(g, i, 1); g.door[i].hold = g.q + 8; let n = 0; for (const j of all(g)) if (g.st[j] === 'cell') { g.st[j] = ''; g.cell[j] = null; n++; g.stat[s].freed++; note(g, j, 'The gate is open. Out of here'); } touch(g, 'crew', 'bag'); g.fxq.push(['free', g.slot[s]]); if (n) ping(g, 1, 'cell', DOOR.cell.x, 0, DOOR.cell.z, 8); }
  else if (J.k === 'inspect') inspect(g, s, id, r);
  else if (J.k === 'lock') lockUp(g, s, r);
  else if (J.k === 'stall') { const t = STALLS[id]; const i = all(g).find((j) => g.sit[j]?.[0] === 'stall' && g.sit[j][1] === id); if (i != null) { stand(g, i); warp(g, i, t.x, t.y, t.z, t.a); g.stun[i] = g.q + 0.6; note(g, i, 'Security opened the door'); } else crowd.disturb(g, 'stall', id, r); unstall(g, id); g.fxq.push(['stall', id]); }
}
const setLate = (g, secs, k, i) => { (g.later ||= []).push([g.q + secs, k, i]); };

// ---------------------------------------------------------------- things: pockets, hands, the floor
export function take(g, s, id) {
  const t = get(g, id), b = g.b[s]; if (!t || g.carry[s] || t.k === IT.roll) return false; if (t.at === 'b' ? !g.box[t.box] || !near(g, s, BOXES[t.box].x, BOXES[t.box].y, BOXES[t.box].z, 1.9) || !inside(g, s, BOXES[t.box].r) : t.at !== 'f' || t.vx || !near(g, s, t.x, t.y - 0.2, t.z, 1.9) || !reach(g, s, t.x, t.y + 0.15, t.z)) return false;
  g.fxq.push(['take', g.slot[s]]); touch(g, 'it', 'bag', 'crew');
  if (t.k === IT.key) { if (g.key[s]) return note(g, s, 'You have a brass key. Leave this one for the others'); g.key[s] = 1; g.items.splice(g.items.indexOf(t), 1); return true; } if (t.k === IT.card) { g.card[s] = 1; g.items.splice(g.items.indexOf(t), 1); return true; } if (t.k === IT.note) { g.knows = 1; touch(g, 'got'); g.items.splice(g.items.indexOf(t), 1); g.hxq.push(['code', s]); return true; }
  if (['camera', 'paint', 'knife', 'tape'].some((k) => IT[k] === t.k && has(g, s, k))) return note(g, s, 'You have one of these'); let i = g.bag[s].indexOf(0); if (i < 0) { i = g.hand[s] >= 0 ? g.hand[s] : g.bag[s].findIndex((q) => get(g, q)?.k !== IT.fake); if (i < 0) i = 0; put(g, s, g.bag[s][i], b); } g.bag[s][i] = t.id; t.at = 'p'; delete t.box; return true;
}
function put(g, i, id, b, k = 0) { const t = get(g, id); if (!t) return; g.bag[i] = g.bag[i].map((q) => (q === id ? 0 : q)); const w = world(g), a = g.yaw[i] + k * 1.3; let x = b.x + sin(a) * 0.55, z = b.z + cos(a) * 0.55; if (!w.open([b.x, b.y + 0.5, b.z], [x, b.y + 0.5, z])) { x = b.x; z = b.z; } const f = w.floor(x, b.y + 0.3, z, 0.3) || { y: b.y }; Object.assign(t, { at: 'f', x, y: f.y, z, a: g.yaw[i] }); touch(g, 'it', 'bag', 'crew', ...(t.c ? ['cv'] : [])); }
export function drop(g, s, i) {
  if (g.carry[s]?.roll) return hurl_(g, s, 0.05); i = Number.isInteger(i) ? i : g.hand[s]; const id = g.bag[s][i]; if (!id) return false; quit(g, s); put(g, s, id, g.b[s]); g.fxq.push(['drop', g.slot[s]]); return true;
}
function hurl_(g, s, power) { const c = g.carry[s]; if (!c?.roll || !Number.isFinite(power)) return false; const t = get(g, c.roll); g.carry[s] = null; quit(g, s); Object.assign(t, { at: 'f', a: g.yaw[s] + PI / 2, ...hurl(g.b[s], g.yaw[s], g.pitch[s], clamp(power)) }); touch(g, 'it', 'bag', 'crew'); g.fxq.push(['throw', t.id, g.slot[s], ...['x', 'y', 'z', 'vx', 'vy', 'vz'].map((k) => c50(t[k]))]); return true; }
export function give(g, s, i, to) { const id = g.bag[s][i], b = g.b[s]; if (!id || !thief(g, to) || to === s || !loose(g, to) || !near(g, s, g.b[to].x, g.b[to].y, g.b[to].z, 2) || !reach(g, s, g.b[to].x, g.b[to].y + 1, g.b[to].z)) return false; const k = g.bag[to].indexOf(0); if (k < 0) return note(g, s, 'Their pockets are full'); g.bag[s][i] = 0; g.bag[to][k] = id; touch(g, 'bag', 'crew'); g.fxq.push(['take', g.slot[to]]); note(g, to, `${nameOf(g, s)} gave you something`); return true; }
// Everything somebody has on them falls to the floor.
export function empty(g, i) { const b = g.b[i]; if (g.carry[i]?.roll) hurl_(g, i, 0.12); g.bag[i].forEach((id, k) => { if (id) put(g, i, id, b, k + 1); }); if (g.key[i]) { g.key[i] = 0; const t = item(g, 'key', { at: 'p' }); put(g, i, t.id, b, 4); } g.hand[i] = -1; }
// Security puts things away: a painting goes back to its wall, a tool into some drawer.
function seize(g, s, t, r) {
  if (t.k === IT.roll) { const f = g.fr[t.f]; if (f.s === 3) { const c = g.canv.find((q) => q.id === f.c); if (c) c.gone = 1; blank(g, r); } Object.assign(f, { s: 0, e: 0, c: 0, pct: 0 }); g.items.splice(g.items.indexOf(t), 1); g.stat[s].back++; touch(g, 'fr', 'it'); g.fxq.push(['back', t.f, g.slot[s]]); g.evs.push({ e: 'back', f: t.f }); } else { Object.assign(t, { at: 'b', box: closed(g, r) }); touch(g, 'it'); g.fxq.push(['take', g.slot[s]]); }
}
const closed = (g, r) => { let l = BOXES.filter((b) => !g.box[b.i] && ROOM[b.r].l === 0 && !['security', 'archive', 'workshop'].includes(b.r)); if (!l.length) { l = BOXES.filter((b) => b.r === 'storage' || b.r === 'office'); for (const b of l) if (!g.items.some((t) => t.at === 'b' && t.box === b.i)) g.box[b.i] = 0; touch(g, 'bx'); } return l[floor(r() * l.length)].i; }; // somebody has tidied up, one can look again
const blank = (g, r) => item(g, 'canvas', { at: 'b', box: closed(g, r) });

// ---------------------------------------------------------------- a painting: the photo, the fake, the knife, the tape
function choose(g, s, J, f) { const c = g.canv.find((q) => q.id === J.c); if (!g.photo.includes(f) || (c && c.st.length)) return false; if (c) { c.f = f; touch(g, 'cv'); } else J.f = f; return true; }
export function paint(g, s, J, l) {
  if (!Array.isArray(l)) return false; let c = g.canv.find((q) => q.id === J.c); if (!c) { const t = get(g, J.id); if (!t) return false; c = { id: newId(g), f: J.f ?? g.photo[g.photo.length - 1], pct: 0, st: [], by: s }; g.canv.push(c); t.k = IT.fake; t.c = J.c = c.id; touch(g, 'bag', 'crew', 'cv'); } if (c.gone) return false; const o = grid(g, c);
  for (const q of l.slice(0, 12)) { if (!Array.isArray(q) || c.st.length >= 1400) break; const [b, col, p] = q; if (!Number.isInteger(b) || b < 0 || b > 3 || !Number.isInteger(col) || col < -1 || col > 0xffffff || typeof p !== 'string' || p.length > 340 || !p.length) continue; const u = unstroke(q); if (u.p.length < 2 || u.p.length % 2 || u.p.some((v) => v > 250)) continue; c.st.push([b, col, p]); dab(o, u); }
  c.by = s; c.pct = match(o, c.f); touch(g, 'cv'); return true;
}
function wipe(g, s, J) { const c = g.canv.find((q) => q.id === J.c); if (!c) return false; c.st = []; c.pct = 0; grids.get(g)?.delete(c.id); touch(g, 'cv'); return true; }
function edge(g, s, J, e) {
  if (!Number.isInteger(e) || e < 0 || e > 3 || J.done & (1 << e) || g.q - J.at < EDGE - 0.12) return false; J.at = g.q; J.done |= 1 << e; const f = g.fr[J.id]; f.e = J.done; touch(g, 'fr'); g.fxq.push(['cut', J.id, e]); if (J.done !== 15) return true;
  g.job[s] = null; f.s = 2; f.e = 15; f.t = g.q; f.by = s; f.rung = 0; const F = FRAMES[J.id], [x, y, z] = front(F, 0.62); item(g, 'roll', { at: 'f', f: J.id, x, y: y + ROLLR, z, a: F.a + PI / 2 }); g.fxq.push(['out', J.id]); g.hxq.push(['cutout', s, J.id]); return true;
}
function corner(g, s, J, e) {
  if (!Number.isInteger(e) || e < 0 || e > 3 || J.done & (1 << e) || g.q - J.at < CORNER - 0.1) return false; J.at = g.q; J.done |= 1 << e; g.fxq.push(['tape', J.id, e]); if (J.done !== 15) return true;
  const t = get(g, J.item), c = t && g.canv.find((q) => q.id === t.c), f = g.fr[J.id]; g.job[s] = null; if (!c || f.s !== 2) return false; g.bag[s] = g.bag[s].map((q) => (q === t.id ? 0 : q)); g.items.splice(g.items.indexOf(t), 1); Object.assign(f, { s: 3, c: c.id, pct: c.pct, hung: s, al: 0 }); g.stat[s].hung++; g.stat[c.by].paint = most(g.stat[c.by].paint, c.pct); g.cards.push({ f: J.id, c: c.id, pct: c.pct, by: c.by, found: 0 }); g.pings = g.pings.filter((p) => !(p.kind === 'empty' && p.f === J.id)); touch(g, 'fr', 'bag', 'crew', 'cv'); g.fxq.push(['hung', J.id]); return true;
}
function code(g, s, J, x) { if (g.q - J.at < 0.25) return false; J.at = g.q; if (String(x) !== g.code) { g.fxq.push(['beep', J.id, 0]); return note(g, s, 'Wrong code'); } g.job[s] = null; g.door[J.id].u = 1; swing(g, J.id, 1); g.fxq.push(['beep', J.id, 1]); return true; }
function deliver(g, s) { const t = get(g, g.carry[s]?.roll); if (!t) return; g.carry[s] = null; t.at = 'v'; const c = g.cards.find((q) => q.f === t.f && !q.found); g.got.push({ f: t.f, by: s, t: round(g.q), pct: c?.pct || 0 }); g.stat[s].out++; touch(g, 'got', 'bag', 'crew', 'it'); g.hxq.push(['van', s, t.f]); g.evs.push({ e: 'van' }); }

// ---------------------------------------------------------------- security: grab, carry, lock up, look closely
export function grab(g, s, k) {
  const b = g.b[s], p = g.pp[k]; if (g.carry[s] || g.cool[s] > g.q || g.q < SHIFT || !p || p.out || p.by != null) return false; g.cool[s] = g.q + 0.9; const i = p.who; if (i >= 0 && guard(g, i)) return false;
  const close = (x, y, z) => { const dx = x - b.x, dz = z - b.z, d = hypot(dx, dz); return abs(y - b.y) < 1.5 && d < GRAB + 0.55 && (d < 0.7 || (dx * sin(g.yaw[s]) + dz * cos(g.yaw[s])) / d > 0.2); }; if (!close(p.x, p.y, p.z) && !(i >= 0 ? g.hist[i] : []).some(([q, x, y, z]) => q > g.q - 0.45 && close(x, y, z)) && !(i < 0 && close(p.x - sin(p.a) * 0.6, p.y, p.z - cos(p.a) * 0.6))) return false;
  if (shutStall(g, i >= 0 ? (g.sit[i]?.[0] === 'stall' ? g.sit[i][1] : -1) : crowd.stallOf(g, k))) return false; if (!world(g).open([b.x, b.y + 1.1, b.z], [p.x, p.y + 1.1, p.z])) return false; if (g.sit[s]) stand(g, s); quit(g, s); const slot = g.slot[s];
  if (i >= 0) { if (g.sit[i]) stand(g, i); quit(g, i); empty(g, i); g.st[i] = 'held'; g.by[i] = s; g.tug[i] = 0; g.meter[i] = 0; p.by = slot; g.carry[s] = { k, who: i }; g.warp[i]++; g.stat[s].arrests++; g.fxq.push(['got', slot, k]); touch(g, 'bag', 'crew'); g.evs.push({ e: 'got', i, s }); }
  else { crowd.lifted(g, k); p.by = slot; g.carry[s] = { k, who: -1, wrong: 1, t: g.q + 1.5 }; g.strikes++; g.stat[s].wrong++; g.fxq.push(['wrong', slot, k]); touch(g, 'bag', 'got'); ping(g, 0, 'panic', p.x, p.y, p.z, 5); g.evs.push({ e: 'wrong', s }); }
  return true;
}
function letGo(g, s) { const c = g.carry[s]; if (!c || c.wrong) return false; free(g, c.who, 0.4); return true; }
export function free(g, i, stun = 0) { // out of the arms of a guard
  const s = g.by[i], b = g.b[s], p = me(g, i); g.st[i] = ''; g.by[i] = -1; delete p.by; g.carry[s] = null; const n = nav.node(b.x + sin(g.yaw[s]) * 0.9, b.y, b.z + cos(g.yaw[s]) * 0.9, 3); warp(g, i, nav.px(n), nav.py(n), nav.pz(n), g.yaw[s]); g.stun[i] = g.q + stun; g.safe = g.safe || {}; g.safe[i] = g.q + 1.2; touch(g, 'bag', 'crew');
}
function tug(g, i, n = 1) { if (g.st[i] !== 'held') return false; n = clamp(Number.isInteger(n) ? n : 1, 1, 4); if (g.q - g.tap[i] < 0.09 * n) n = 1; if (g.q - g.tap[i] < 0.07) return false; g.tap[i] = g.q; g.tug[i] += 0.0105 * n; g.fxq.push(['tug', g.slot[i]]); if (g.tug[i] >= 1) { const s = g.by[i]; free(g, i); g.stun[s] = g.q + 2.4; g.stat[i].fled++; g.fxq.push(['fled', g.slot[i], g.slot[s]]); note(g, s, `${nameOf(g, i)} got away`); } return true; }
function lockUp(g, s, r) {
  const c = g.carry[s]; if (!c || c.wrong) return; const i = c.who, p = me(g, i); g.carry[s] = null; delete p.by; g.st[i] = 'cell'; g.by[i] = -1; g.times[i]++; const spots = [[4, -24], [6.4, -23.4], [3, -22.4], [7.6, -26.6], [5, -26.8], [2.6, -28]], [x, z] = spots[floor(r() * spots.length)]; warp(g, i, x, 0, z, -PI / 2);
  g.cell[i] = g.T <= 2 || g.times[i] < 4 ? { p: scramble(6 + g.times[i] * 3, r), n: 0, at: round(g.q * 10) / 10, last: g.T <= 2 && g.times[i] >= 3 } : { p: null, last: true }; if (g.cell[i].last) g.cell[i].p = null; g.fxq.push(['locked', g.slot[i], g.slot[s]]); touch(g, 'bag', 'crew'); g.evs.push({ e: 'locked', i, s });
}
function tile(g, i, x) { const c = g.cell[i]; if (g.st[i] !== 'cell' || !c?.p || !Number.isInteger(x)) return false; const p = slide(c.p, x); if (!p) return false; c.p = p; c.n++; if (solved(p)) c.open = 1; touch(g, 'bag'); return true; }
function vent(g, i, v) { const c = g.cell[i], V = VENTS[v]; if (g.st[i] !== 'cell' || !c?.open || !V || V.cell) return false; g.st[i] = ''; g.cell[i] = null; g.stat[i].fled++; warp(g, i, V.x + sin(V.a) * 0.9, V.y, V.z + cos(V.a) * 0.9, V.a); g.stun[i] = g.q + 0.8; g.hxq.push(['vent', i, v]); touch(g, 'bag', 'crew'); setLate(g, 3, 'gone', i); return true; }
function inspect(g, s, id, r) {
  const f = g.fr[id], F = FRAMES[id]; if (f.s === 0) { note(g, s, 'It is real'); g.cxq.push(['real', s, id]); return; }
  if (f.s === 2) { if (!f.al) { f.al = 1; ping(g, 1, 'empty', F.x, F.y, F.z, 12); } return note(g, s, 'The frame is empty'); }
  if (f.s !== 3) return; const c = g.canv.find((q) => q.id === f.c); if (c) c.gone = 1; const card = g.cards.find((q) => q.c === f.c); if (card) card.found = s + 1; Object.assign(f, { s: 4 }); g.stat[s].found++; g.end = most(g.q + 20, g.end - 15); blank(g, r); touch(g, 'fr', 'got'); g.fxq.push(['fake', id, g.slot[s]]); g.evs.push({ e: 'fake', f: id });
  const t = g.items.find((q) => q.k === IT.roll && q.f === id && q.at !== 'v'); if (t) glow(g, t.id); // the real one is still in the house: security knows where for a while
}
const glow = (g, id) => { g.hot = (g.hot || []).filter((h) => h.id !== id); g.hot.push({ id, until: g.q + GLOW }); };
// An empty frame rings the alarm if no fake hangs in it in time
function alarms(g) { g.fr.forEach((f, i) => { if (f.s !== 2 || f.rung || !(g.q >= f.t + RINGS)) return; f.rung = 1; const F = FRAMES[i], t = g.items.find((q) => q.k === IT.roll && q.f === i && q.at !== 'v'); g.fxq.push(['alarm', i]); f.al = g.q + 18; ping(g, 1, 'empty', F.x, F.y, F.z, 12).f = i; if (t) glow(g, t.id); touch(g, 'fr'); }); }
// Where a painting is that glows, as long as it is in the building
function glowing(g) {
  g.hot = g.hot.filter((h) => {
    const t = get(g, h.id), i = t?.at === 'c' ? all(g).findIndex((j) => g.carry[j]?.roll === t.id) : -1, o = i >= 0 ? g.b[i] : t; if (!t || t.at === 'v' || h.until < g.q || o.x == null || outside(o.x, o.z)) { g.pings = g.pings.filter((p) => p.id !== h.p); return false; }
    const p = g.pings.find((q) => q.id === h.p); if (p) { Object.assign(p, { x: o.x, y: o.y, z: o.z, until: g.q + 1.5 }); bots.told(g, p); } else h.p = ping(g, 1, 'roll', o.x, o.y, o.z, 1.5).id; return true;
  });
}
// The shoulder: a short sprint that throws people over.
function charge(g, s) { if (g.ram[s] > g.q || g.carry[s] || g.sit[s]) return false; quit(g, s); g.ram[s] = g.q + 7; g.dash[s] = g.q + 0.42; g.room[s] += 6; g.fxq.push(['charge', g.slot[s]]); return true; }
function crash(g, s, r) {
  const b = g.b[s], y = g.yaw[s]; for (const j of all(g)) { if (!guard(g, j)) continue; const e = g.b[j], dx = e.x - b.x, dz = e.z - b.z, d = hypot(dx, dz); if (d > 1.35 || abs(e.y - b.y) > 1.2 || (d > 0.5 && (dx * sin(y) + dz * cos(y)) / d < 0.3) || g.stun[j] > g.q + 1) continue; g.dash[s] = AGO; g.stun[j] = g.q + 3.2; quit(g, j); const c = g.carry[j]; if (c && !c.wrong) { free(g, c.who); g.stat[s].freed++; } g.fxq.push(['bump', g.slot[s], g.slot[j]]); note(g, j, 'Somebody ran you over'); return; }
  g.pp.forEach((p, k) => { if (p.who >= 0 || p.by != null || hypot(p.x - b.x, p.z - b.z) > 0.95 || abs(p.y - b.y) > 1) return; if (crowd.tip(g, k, r)) { g.fxq.push(['bump', g.slot[s], k]); g.meter[s] = 1; } });
}

// ---------------------------------------------------------------- what visitors notice
function suspect(g, dt, r) {
  const w = world(g); for (const i of all(g)) {
    if (!thief(g, i)) continue; const b = g.b[i], J = g.job[i], hidden = g.sit[i]?.[0] === 'stall'; let c = g.st[i] || hidden || g.stun[i] > g.q ? 0 : J ? JOBS[J.k].sus || 0 : g.carry[i]?.roll ? 0.22 : 0; if (J?.k === 'box' && !BOXES[J.id].free) c = 0.15; if (outside(b.x, b.z)) c = 0; const eyes = []; let sum = 0;
    if (c) for (let k = 0; k < g.pp.length; k++) { const p = g.pp[k]; if (p.who >= 0 || p.by != null || abs(p.y - b.y) > 1.6) continue; const dx = b.x - p.x, dz = b.z - p.z, d = hypot(dx, dz); if (d > 8.5 || !['go', 'do', 'sit', 'wait'].includes(p.on)) continue; const f = (dx * sin(p.a) + dz * cos(p.a)) / (d || 1), turned = p.on === 'do' && p.act !== ACT.talk && p.act !== ACT.laugh && f < 0.75; if (f < 0.42 || turned || !w.open([p.x, p.y + 1.5, p.z], [b.x, b.y + 1.2, b.z], { eyes: true })) continue; eyes.push([k, (1.2 - d / 9) * (p.on === 'do' ? 0.8 : 1)]); }
    eyes.sort((x, y) => y[1] - x[1]); eyes.slice(0, 3).forEach((e, n) => { sum += e[1] * [1, 0.4, 0.2][n]; }); g.eyes[i] = eyes.slice(0, 5).map((e) => e[0]); g.meter[i] = clamp(g.meter[i] + (sum ? sum * c * 0.55 : -0.3) * dt); if (g.meter[i] < 1 || g.quiet[i] > g.q || !eyes.length) continue;
    const k = eyes[0][0], p = g.pp[k]; g.meter[i] = 0.35; g.quiet[i] = g.q + 5; crowd.shout(g, k, r, b.x, b.z); g.fxq.push(['shout', k]); note(g, i, 'A visitor has seen you'); ping(g, 1, 'saw', b.x, b.y, b.z, 7);
  }
}
// Whoever runs is heard by security near by.
function noises(g, i, dt) { const b = g.b[i]; if (!thief(g, i) || g.st[i] || outside(b.x, b.z)) return; const h = g.hist[i], v = h.length > 8 ? hypot(b.x - h[0][1], b.z - h[0][3]) / most(0.1, g.q - h[0][0]) : 0; g.noise[i] = clamp(g.noise[i] + (v > 3.6 ? dt * 0.8 : -dt * 0.6), 0, 2); if (g.noise[i] < 1.4) return; g.noise[i] = 0; if (!all(g).some((j) => guard(g, j) && hypot(g.b[j].x - b.x, g.b[j].z - b.z) < 24 && abs(g.b[j].y - b.y) < 3)) return; ping(g, 1, 'steps', b.x, b.y, b.z, 3); }

// ---------------------------------------------------------------- the match goes on
const late = (g) => (g.phase === 'board' ? all(g).filter((i) => i < g.n && !g.auto[i] && !g.in.includes(i) && !g.rdy.includes(i)) : []); // the game waits for phones that are still loading, but not forever
export function act(g, s, m) {
  if (m.a === 'in') { if (g.in.includes(s)) return []; g.in.push(s); if (g.phase === 'board') g.until = most(g.until, g.now + LOOK); return [{ e: 'rdy' }]; }
  if (m.a === 'look' && ['board', 'pick'].includes(g.phase) && Number.isInteger(m.c) && m.c >= 0 && m.c < (guard(g, s) ? 2 : LOOKS_)) { g.look[s] = m.c; if (Number.isInteger(m.k) && m.k >= 0 && m.k < TINTS) g.tint[s] = m.k; return [{ e: 'pick' }]; }
  if (m.a === 'ready' && ['board', 'pick'].includes(g.phase) && !g.rdy.includes(s)) { g.rdy.push(s); return [{ e: 'rdy' }]; } return [];
}
export function tick(g, dt, rnd, auto = []) {
  const ev = [], r = () => rnd(1e6) / 1e6; g.now += dt; g.beat++; for (const k of ['fx', 'hx', 'cx']) { g[k] = g[`${k}q`]; g[`${k}q`] = []; } g.vo = g.voq || []; g.voq = [];
  for (let i = 0; i < g.n; i++) { const a = auto.includes(i); if (a !== g.auto[i]) { g.auto[i] = a; g.warp[i]++; Object.assign(g.b[i], { vx: 0, vy: 0, vz: 0, up: 0 }); g.mind[i] = {}; if (g.job[i]) quit(g, i); } }
  if (g.phase === 'play') play(g, dt / 1000, r, ev); else if (g.phase === 'end') { g.q += dt / 1000; crowd.tick(g, dt / 1000, r); }
  if (g.phase === 'pick' && g.until - g.now > 1500) { const p = all(g).filter((i) => i < g.n && !g.auto[i]); if (p.length && p.every((i) => g.rdy.includes(i))) g.until = g.now + 1500; }
  if (g.evs.length) { ev.push(...g.evs.filter((e) => e.e)); g.evs = []; } if (g.phase === 'play' || g.now < g.until) return ev; if (g.now < LOAD && late(g).length) { g.until = g.now + 500; return ev; }
  if (g.phase === 'board') { g.phase = 'pick'; g.until = g.now + PICK + (g.draw ? REEL : 0); for (const i of all(g)) { g.look[i] = guard(g, i) ? floor(r() * 2) : floor(r() * LOOKS_); g.tint[i] = floor(r() * TINTS); } ev.push({ e: 'pick' }); } else if (g.phase === 'pick') { start(g, r); ev.push({ e: 'go' }); } else if (g.phase === 'end') { g.over = true; ev.push({ e: 'over' }); } return ev;
}
function start(g, r) {
  g.phase = 'play'; g.q = 0; const many = g.opts.quiet ? 45 : 100, order = [...Array(most(20, many - g.T)).fill(-1), ...all(g)]; for (let i = order.length - 1; i > 0; i--) { const j = floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } crowd.fill(g, r, order);
  const st = [...STARTS].sort(() => r() - 0.5); let a = 0, c = 0; for (const i of all(g)) { const k = order.indexOf(i), p = g.pp[k], T = thief(g, i); g.slot[i] = k; Object.assign(p, { look: T ? g.look[i] : LOOKS_ + g.look[i], tint: g.tint[i] }); const [x, z] = T ? st[a++ % st.length] : POSTS[c++ % POSTS.length], n = nav.node(x + (a > st.length ? 1 : 0), 0, z); warp(g, i, nav.px(n), 0, nav.pz(n), T ? PI : r() * 6); mirror(g, i); } for (const k in PART) touch(g, k); bots.begin(g, r); g.until = 1e12;
}
const mirror = (g, i) => { const b = g.b[i], p = me(g, i); if (g.st[i] === 'held') { const s = me(g, g.by[i]); p.x = s.x; p.z = s.z; p.y = s.y + 1.62; p.a = s.a; b.x = p.x; b.y = s.y; b.z = p.z; } else { p.x = b.x; p.y = b.y; p.z = b.z; p.a = g.sit[i] ? seated(g, i).a : g.job[i]?.face ?? g.yaw[i]; } };
// What everybody sees somebody do. Whoever stands still among the art looks like all the others do
function pose(g, i, dt) {
  const p = me(g, i), b = g.b[i], J = g.job[i], h = g.hist[i], v = h.length > 3 ? hypot(b.x - h.at(-3)[1], b.z - h.at(-3)[3]) : 1; g.idle[i] = v < 0.03 && !J ? g.idle[i] + dt : 0; let a = 0;
  if (g.st[i] === 'held') a = g.q - g.tap[i] < 0.35 ? ACT.struggle : ACT.held; else if (g.stun[i] > g.q) a = ACT.dazed; else if (g.dash[i] > g.q) a = ACT.charge; else if (J) a = ACT[JOBS[J.k].act]; else if (g.sit[i]) a = ACT.sit; else if (b.low > 0.5) a = ACT.crouch; else if (g.carry[i]) a = 0; else if (g.emote[i]) a = g.emote[i]; else if (g.st[i] === 'cell') a = g.idle[i] > 2 ? ACT.cell : 0; else if (g.idle[i] > 0.9 && thief(g, i)) a = FRAMES.some((f) => hypot(f.x - b.x, f.z - b.z) < 4 && abs(f.y - b.y) < 3) ? ACT.look : g.idle[i] > 4 ? ACT.think : 0;
  p.act = a; const it = get(g, g.bag[i][g.hand[i]]); p.h = g.carry[i]?.roll ? 10 : g.carry[i] ? 11 : J?.k === 'photo' ? IT.camera : J?.k === 'cut' ? IT.knife : J?.k === 'hang' ? IT.tape : it ? it.k : 0; p.f = (b.on ? 0 : 1) | (b.low > 0.5 ? 2 : 0);
}
function play(g, dt, r, ev) {
  g.q += dt; const w = world(g); if (g.later?.length) { const l = g.later.filter((o) => o[0] <= g.q); g.later = g.later.filter((o) => o[0] > g.q); for (const [, k, i] of l) { if (k === 'robbed') note(g, i, 'Somebody had a hand in your pocket'); if (k === 'gone') g.cxq.push(['gone', i]); } }
  for (const i of all(g)) {
    const v = topspeed(g, i); g.room[i] = least(g.loose[i] > g.q ? 14 : 4, g.room[i] + (v * 1.3 + 1) * dt); g.rise[i] = least(3.2, g.rise[i] + 7 * dt); if (g.auto[i]) bots.play(g, i, dt, r, w); work(g, i, dt, r); if (g.dash[i] > g.q) crash(g, i, r); if (g.st[i] === 'held') g.tug[i] = most(0, g.tug[i] - 0.012 * dt); const c = g.carry[i]; if (c?.wrong && g.q >= c.t) { g.carry[i] = null; crowd.dropped(g, c.k, r); g.stun[i] = g.q + 2.6; const p = g.pp[c.k]; crowd.scare(g, p.x, p.y, p.z, 15, r, c.k); touch(g, 'bag'); g.fxq.push(['panic', c.k]); }
    g.hist[i].push([g.q, g.b[i].x, g.b[i].y, g.b[i].z]); if (g.hist[i].length > 14) g.hist[i].shift(); noises(g, i, dt);
  }
  crowd.tick(g, dt, r); for (const i of all(g)) if (g.st[i] !== 'held') { mirror(g, i); pose(g, i, dt); } for (const i of all(g)) if (g.st[i] === 'held') { mirror(g, i); pose(g, i, dt); } for (const i of all(g)) { const c = g.carry[i]; if (c?.wrong) { const p = g.pp[c.k], b = me(g, i); p.x = b.x; p.z = b.z; p.y = b.y + 1.62; p.a = b.a; } }
  for (const t of g.items) if (t.at === 'f' && t.vx != null) { fly(t, dt / 2, w); fly(t, dt / 2, w); if (t.rest) { for (const k of ['vx', 'vy', 'vz', 'rest']) delete t[k]; const n = nav.at(t.x, t.y, t.z) >= 0 ? -1 : nav.node(t.x, t.y - ROLLR, t.z, 4); if (n >= 0) { t.x = nav.px(n); t.y = nav.py(n) + ROLLR; t.z = nav.pz(n); } touch(g, 'it'); } }
  if (g.beat % 2 === 0) doors(g); if (g.beat % 3 === 0) suspect(g, dt * 3, r); for (const e of g.evs) if (e.empty != null && g.fr[e.empty].s === 2 && (g.fr[e.empty].al ?? AGO) < g.q) { const F = FRAMES[e.empty]; g.fr[e.empty].al = g.q + 18; ping(g, 1, 'empty', F.x, F.y, F.z, 12).f = e.empty; g.fxq.push(['shout', e.k]); }
  if (g.beat % 4 === 0) alarms(g); if (g.hot?.length && g.beat % 8 === 0) glowing(g);
  g.pings = g.pings.filter((p) => p.until > g.q); over(g, ev);
}
function doors(g) { // doors open for whoever is allowed through and close behind them
  const want = new Set(crowd.doors(g)); for (const i of all(g)) { if (g.st[i]) continue; const b = g.b[i]; for (const d of DOORS) { if (d.kind === 'stall' || d.kind === 'bars' || abs(d.y - b.y) > 1.5) continue; const u = d.way === 'x' ? b.x : b.z, v = abs((d.way === 'x' ? b.z : b.x) - d.at); if (u < d.a - 0.5 || u > d.b + 0.5) continue; if (v < 0.75 && g.door[d.i].o) g.door[d.i].t = g.q; if (v < 1.7 && may(g, i, d.i)) want.add(d.i); } }
  DOORS.forEach((d, i) => { const o = g.door[i]; if (d.kind === 'stall') return; if (want.has(i)) return swing(g, i, 1); if (!o.o || (o.hold ?? AGO) > g.q || g.q - o.t < 1.4 || ((d.lock === 'code' || d.lock === 'brass') && d.exit)) return; if (d.lock === 'bar') o.u = 0; swing(g, i, 0); if (d.k === 'cell') for (const j of all(g)) if (thief(g, j) && !g.st[j] && inCell(g.b[j].x, g.b[j].z)) { g.st[j] = 'cell'; g.cell[j] = { p: scramble(8, Math.random), n: 0, at: g.q }; touch(g, 'crew', 'bag'); } });
  crowd.stalls(g).forEach((shut, i) => { const d = STALLS[i].dr, me_ = all(g).some((j) => g.sit[j]?.[0] === 'stall' && g.sit[j][1] === i), s = shut || me_; if (!!g.stall?.[i] !== s) { (g.stall ||= {}); if (s) g.stall[i] = 1; else delete g.stall[i]; } const o = s ? 0 : 1; if (g.door[d].o !== o) { g.door[d].o = o; world(g).door(d, !o); touch(g, 'dr'); } });
}
function over(g, ev) {
  const T = all(g).filter((i) => thief(g, i)), end = (w, why) => { g.phase = 'end'; g.winner = w; g.why = why; g.until = g.now + END; for (const i of all(g)) { quit(g, i); g.eyes[i] = []; } ev.push({ e: 'end' }); }; if (g.got.length >= g.need) return end(0, 'van'); if (g.strikes >= g.lives && !all(g).some((i) => g.carry[i]?.wrong)) return end(0, 'fired'); if (g.q >= g.end) return end(1, 'time');
  if (T.every((i) => g.st[i] === 'cell') && (T.length > 2 || T.every((i) => g.cell[i]?.last))) return end(1, 'cell'); if (g.q >= g.end - 60 && !g.minute) { g.minute = 1; ev.push({ e: 'minute' }); }
}
