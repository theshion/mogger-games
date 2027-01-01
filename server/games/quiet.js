// Quiet Hours: up through a building whose neighbours cannot sleep, for up to 12. Sixty numbered doors between the basement and the roof, and another building for every match.
// The phones move their own player and say what they do; the server checks it. Doors, locks, drawers, who is hurt, the zombies and the computer players are decided here.
import { Tower, build, clear } from '../../public/js/quiet/tower.js';
import { World, body, bend, clamp, dice, hurl, fly, JOBS, ACT, DX, DZ, RUN, CAP, BACK } from '../../public/js/quiet/play.js';
import { IT } from '../../public/js/quiet/kinds.js';
import { inside } from '../../public/js/quiet/nav.js';
import * as foes from './quietfoes.js';
import * as bots from './quietbots.js';

export const min = 1, max = 12, phased = true, live = true, crowd_ = true, fill = 1, made = 1, pace = 66; // made: goes up when a match that is running could not go on with new rules
export { crowd_ as crowd };
export const times = [1, 2, 3, 4, 6, 8, 10, 12], timeName = 'Players';
export const modes = {
  classic: { name: 'The climb', about: '60 doors from the basement to the roof, about 15 minutes. Every building is different', opts: {} },
  short: { name: 'Short climb', about: '30 doors, about 7 minutes', opts: { short: true } },
  hunt: { name: 'Last one human', about: '30 doors, but behind the third one of you turns into a zombie. Whoever gets caught turns too', opts: { short: true, hunt: true } },
  endless: { name: 'Endless', about: 'There is no roof. How many doors can you get through?', opts: { endless: true } },
};
export const levels = [
  ['Easy', 'They run when they should tiptoe. Good company for a first try'],
  ['Normal', 'About as careful as most people'],
  ['Hard', 'They hide in time, find the keys and come back for you'],
  ['Unbeatable', 'They know what every sound means'],
];
export const rules = { one: ['One life', 'Nobody wakes up at the stairs again. Down is down'], blind: ['No help', 'No next step and no arrow on the screen'] };
export const choices = { wild: { name: 'The neighbours', list: [0, 1, 2], say: ['Normal', 'Sleepy', 'Wide awake'] } };
const NAMES = ['Bunty', 'Pinky', 'Sonu', 'Tara', 'Golu', 'Rhea', 'Chintu', 'Nisha', 'Raju', 'Mili', 'Pappu', 'Isha', 'Bablu', 'Juhi', 'Montu', 'Simmi'];
const BOARD = 5000, LOAD = 60000, LOOK = 3500, PICK = 14000, END = 16000, AGO = -999, BACKS = 2, backs = (g) => (g.N < 2 ? 3 : BACKS); // alone one may come back once more

export const LOOKS = 4, TINTS = 6, KITS = ['battery', 'tea', 'cracker', 'aid']; // what one can take along
const { hypot, sin, cos, abs, floor, round, PI, min: least, max: most } = Math;
export const all = (g) => g.st.map((_, i) => i), nameOf = (g, i) => (i < g.n ? g.names[i] : g.bots[(i - g.n) % g.bots.length]);
export const size = (n, opts, want) => most(n, want || 4);
export const teams = () => null;
export const up = (g, i) => g.st[i] === '', turned = (g, i) => g.st[i] === 'turned', alive = (g) => all(g).filter((i) => up(g, i));
export const awake = (g) => [1, 0.86, 1.14][g.opts.wild || 0] * (1 + clamp((g.front - 60) * 0.002, 0, 0.4)); // how quick the neighbours are

export function create(n, { sides, cpu, ...opts }, rnd) {
  const N = cpu ? n + cpu.flat().length : size(n, opts, opts.talk), ids = Array.from({ length: N }, (_, i) => i), zero = (v = 0) => ids.map(() => v), mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return { made, n, N, opts, names: [], bots: mix(NAMES), lvl: ids.map((i) => (i < n ? 1 : cpu?.flat()[i - n] ?? 1)), seed: rnd(4e9), now: 0, q: 0, phase: 'board', until: BOARD, in: [], rdy: [], serial: 1, fx: [], fxq: [], evs: [], ch: {}, beat: 0,
    look: ids.map(() => [rnd(LOOKS), rnd(TINTS)]), kit: ids.map(() => rnd(KITS.length)), b: ids.map(() => body(0, 0, 0)), yaw: zero(), pitch: zero(), warp: zero(1), room: zero(3), rise: zero(3), loose: zero(AGO), flag: zero(), auto: ids.map((i) => i >= n), mind: ids.map(() => ({})), say: ids.map(() => []),
    st: zero(''), hp: zero(CAP), hurt: zero(AGO), by: zero(-1), dn: zero(AGO), batt: zero(100), bag: ids.map(() => [0, 0, 0, 0]), job: zero(null), sit: zero(null), hold: zero(0), stun: zero(AGO), tea: zero(AGO), cool: zero(AGO), at: zero(0), far: zero(0), top: zero(0), pts: zero(0), speed: zero(0), last: ids.map(() => [0, 0]), wet: zero(0), talk: zero(AGO),
    stat: ids.map(() => ({ doors: 0, first: 0, found: 0, helped: 0, downs: 0, noise: 0, hidden: 0, caught: 0, out: 0 })),
    door: [1], lk: {}, took: [], lit: {}, dry: {}, evt: [], floors: 0, front: 0, safe: -1, back: 0, foes: [], toss: [], band: null, crowd: null, knock: null, roof: null, hunter: -1, pings: [], over: false, won: null, why: '', best: 0 };
}

// ---------------------------------------------------------------- what is not saved: the building itself
const kept = new WeakMap(), modeOf = (g) => (g.opts.endless ? 'endless' : g.opts.short ? 'short' : 'climb');
function home(g) { let k = kept.get(g); if (!k) { kept.set(g, (k = { T: new Tower(g.seed, { mode: modeOf(g) }), W: new World(), f: new Set(), loot: new Map() })); raise(g, k); } return k; }
export const tower = (g) => home(g).T, world = (g) => home(g).W, roomOf = (g, i) => home(g).T.rooms[i];
// Floors stand as long as somebody is on them, and always one ahead
function raise(g, k = home(g)) {
  const top = least(floor((g.front + 2) / 5), k.T.count), low = most(0, floor(least(...all(g).filter((i) => g.st[i] !== 'out' && g.st[i] !== 'safe').map((i) => g.at[i]), g.front) / 5) - 1);
  for (let f = low; f <= top; f++) if (!k.f.has(f)) { build(k.T, k.W, f); k.f.add(f); for (const r of k.T.floors[f].rooms) { const d = k.T.doors[r.i]; if (d && g.door[r.i] === 1) k.W.door(d, false); } }
  for (const f of [...k.f]) if (f < low) { clear(k.T, k.W, f); k.f.delete(f); }
  while (g.floors <= top) { const F = k.T.floors[g.floors]; for (const e of F.events) if (!g.opts.hunt || !['watch', 'aunty', 'collect', 'sec'].includes(e.foe)) g.evt.push({ ...e, f: g.floors, s: 0 }); for (const r of F.rooms) if (r.lockd) { const L = r.lockd; g.lk[r.i + 1] = { k: L.k, have: 0, put: 0, need: L.k === 'fuse' ? L.n : L.k === 'valve' ? 3 : 1, v: 0, done: 0 }; touch(g, 'lk'); } g.floors++; }
}
export const touch = (g, ...l) => { for (const k of l) g.ch[k] = g.q; };
export const note = (g, s, ...m) => { if (s >= 0 && s < g.n) g.say[s].push(m.length > 1 ? m : m[0]); return false; };
export const say = (g, who, text, ...more) => { g.fxq.push(['msg', who, text, ...more]); }; // the group chat of the society, on everybody's phone

// ---------------------------------------------------------------- what the phones see
const c50 = (n) => round(n * 50), a8 = (a) => round((a / (PI * 2)) * 256) & 255, tenth = (g, u) => most(0, round((u - g.q) * 10)), SHIFT = 327.68;
function pack(l, k) { const u = Buffer.alloc(l.length * k); l.forEach((o, i) => { let j = i * k; for (const v of o) u[j++] = v; }); return u.toString('base64'); }
const spot3 = (x, y, z) => { const X = clamp(round((x + SHIFT) * 100), 0, 65535), Z = clamp(round((z + SHIFT) * 100), 0, 65535), Y = clamp(round((y + 10) * 100), 0, 65535); return [X >> 8, X & 255, Z >> 8, Z & 255, Y >> 8, Y & 255]; };
const ACTOF = (g, i) => { if (g.st[i] === 'down') return ACT.down; if (g.sit[i]) return ACT.hide; if (g.st[i] === 'turned' && g.cool[i] > g.q + 0.5) return ACT.grab; if (g.hold[i]) return ACT.hold; const J = g.job[i]; if (J) return J.k === 'help' ? ACT.help : ACT.search; if (g.stun[i] > g.q) return ACT.rise; if ((g.wave?.[i] ?? AGO) > g.q) return ACT.shout; return 0; };
function people(g, s) { const at = s >= 0 ? g.at[s] : -1, out = []; for (const i of all(g)) { if (i === s || g.st[i] === 'out' || g.st[i] === 'safe') continue; if (at >= 0 && g.st[s] !== 'out' && g.st[s] !== 'safe' && abs(g.at[i] - at) > 3 && (g.beat + i) % 5) continue; const b = g.b[i]; out.push([i, ...spot3(b.x, b.y, b.z), a8(g.yaw[i]), clamp(round((g.pitch[i] / PI + 0.5) * 255), 0, 255), ACTOF(g, i), (g.flag[i] & 15) | (turned(g, i) ? 32 : 0) | (g.batt[i] > 0 ? 0 : 64)]); } return pack(out, 11); }
function ghosts(g, s) { const at = s >= 0 && !['out', 'safe'].includes(g.st[s]) ? g.at[s] : -1; return pack(g.foes.filter((f) => at < 0 || abs(f.i - at) < 4).map((f) => [f.id & 255, f.k, ...spot3(f.x, f.y, f.z), a8(f.a), f.act || 0, f.more || 0]), 11); }
// Parts of the match that change now and then. They go out when they do, and all of them with the view
const PART = {
  dr: (g) => [g.front, g.door.map((d) => d || 0).join('')], lk: (g) => Object.entries(g.lk).filter(([d]) => d > g.front - 6).map(([d, l]) => [Number(d), l.k, l.have, l.put, l.need, l.v, l.done]), st: (g) => g.took.filter((n) => n >= (g.front - 9) * 64),
  rm: (g) => [Object.entries(g.lit).map(([i, v]) => [Number(i), v]), Object.keys(g.dry).map(Number)],
  crew: (g) => all(g).map((i) => [g.st[i], round(g.hp[i]), g.at[i], g.pts[i], g.st[i] === 'down' ? most(0, round(g.dn[i] - g.q)) : 0, g.sit[i] ? g.sit[i][0] * 64 + g.sit[i][1] : -1]),
  bag: (g, s) => (s < 0 ? null : g.bag[s]), go: (g) => ({ safe: g.safe, back: g.opts.one || g.opts.endless ? 0 : backs(g) - g.back, hunter: g.hunter }),
};
export const seen = (e) => e, span = () => 0, ready = () => false, forced = () => null, bot = () => null, peek = () => {};
const heard = (g, v, s) => { const a = g.b[v.s], b = s >= 0 && up(g, s) ? g.b[s] : null, dx = b ? a.x - b.x : 0, dz = b ? a.z - b.z : 0, d = b ? hypot(dx, dz, (a.y - b.y) * 2) : 6; return d > 17 ? null : [a8(Math.atan2(dx, dz)), round(clamp(1.15 - d / 17) * 100), v.d, v.s]; };
export function snap(g, s) {
  const on = g.phase === 'play' || g.phase === 'end', b = s >= 0 ? g.b[s] : null, out = { t: 'w', q: round(g.q * 1000), e: g.fx }; if (on) { out.p = people(g, s); if (g.foes.length) out.z = ghosts(g, s); if (g.crowd) out.c = [g.crowd.f, round(g.crowd.s * 100), g.crowd.on ? 1 : 0]; if (g.band) out.n = [g.band.i, g.band.on, tenth(g, g.band.until)]; if (g.knock) out.k = [g.knock.door, round(g.knock.m * 100), tenth(g, g.knock.end), g.knock.need, g.knock.have]; if (g.roof) out.r = [tenth(g, g.roof.heli), g.roof.land ? 1 : 0]; }
  const late = g.q - 0.22; for (const k in PART) if ((g.ch[k] ?? AGO) > late) (out.s ||= {})[k] = PART[k](g, s);
  if (b && on) { const J = g.job[s]; out.me = [c50(b.x), c50(b.y), c50(b.z), g.warp[s], a8(g.yaw[s]), round(g.hp[s]), round(g.batt[s]), J ? round(clamp(J.t / (J.T || 1)) * 100) : -1, tenth(g, g.stun[s]), tenth(g, g.cool[s]), tenth(g, g.tea[s]), g.sit[s] ? round(clamp((g.q - g.sit[s][2]) / 14) * 100) : 0, round((g.eye?.[s] || 0) * 100), g.slow?.[s] || 0, tenth(g, g.vent?.[s] ?? 0)]; }
  if (s >= 0 && g.say[s].length) { out.m = g.say[s]; g.say[s] = []; } if (g.pings.length) out.b = g.pings.map((p) => [p.by, c50(p.x), c50(p.y), c50(p.z), tenth(g, p.until)]); if (g.toss.length) out.t2 = g.toss.map((t) => [t.id, c50(t.x), c50(t.y), c50(t.z), t.lit ? 1 : 0]);
  if (g.vo?.length) { const l = g.vo.filter((v) => v.s !== s).map((v) => heard(g, v, s)).filter(Boolean); if (l.length) out.v = l; }
  if (g.phase === 'play' && s >= 0 && s < g.n && !g.opts.blind && !g.auto[s] && (g.beat + s * 5) % 8 === 0) out.h = bots.advice(g, s) || 0; return out;
}
export function view(g, you) {
  const parts = {}; for (const k in PART) parts[k] = PART[k](g, you); const end = g.phase === 'end';
  return { you, n: g.n, N: g.N, opts: g.opts, mode: g.opts.hunt ? 'hunt' : modeOf(g), phase: g.phase, left: most(0, round(g.until - g.now)), q: round(g.q * 1000), seed: g.seed, names: all(g).map((i) => nameOf(g, i)), look: g.look, kit: you >= 0 ? g.kit[you] : 0, late: late(g), rdy: g.rdy, parts, last: g.opts.endless ? 0 : (g.opts.short ? 30 : 60), stat: end ? g.stat : undefined, over: g.over, won: g.won, why: g.why, best: g.best || 0 };
}
// Places: whoever got further and did more for the others is further up. Everybody who reached the helicopter has won
export function result(g) { const p = all(g).filter((i) => i < g.n), score = (i) => (g.opts.hunt ? (won(g, i) ? 1 : 0) : g.pts[i]), l = [...new Set(p.map(score))].sort((a, b) => b - a); return l.map((v) => p.filter((i) => score(i) === v)); }
export const won = (g, i) => (g.opts.hunt ? (g.won === 'zombies' ? g.st[i] === 'turned' : g.st[i] === 'safe') : g.opts.endless ? g.front >= 30 : g.st[i] === 'safe');
export const lasted = (g) => (g.opts.endless ? g.front : 0);

// ---------------------------------------------------------------- what a phone says: where its player is, and what they do
export function walk(g, s, x, y, d, go, m = {}) {
  if (typeof m.v === 'string' && m.v.length < 1400 && g.phase !== 'board') { (g.voq ||= []).push({ s, d: m.v }); g.talk[s] = g.q + 0.4; } if (g.phase !== 'play' || x == null) return true; const { z } = m; if (![x, y, z, d, m.p].every(Number.isFinite)) return false;
  if (m.w === g.warp[s]) { g.yaw[s] = bend(d); g.pitch[s] = clamp(m.p, -1.5, 1.5); }
  if (Array.isArray(m.u)) for (const a of m.u.slice(0, 8)) if (Array.isArray(a)) act_(g, s, a, m);
  if (m.w !== g.warp[s] || !(up(g, s) || turned(g, s))) return true; const b = g.b[s], l = hypot(x - b.x, z - b.z), rise = y - b.y; if (g.sit[s]) { if (l < 0.6) return true; leave(g, s); }
  if (l > g.room[s] + 0.5 || rise > g.rise[s] + 0.4 || y < b.y - 9) return false; if (l > 0.02 && !passes(g, b, x, y, z)) return false;
  if (g.job[s] && l > 0.12 && g.job[s].far + 0.4 < hypot(x - g.job[s].x, z - g.job[s].z)) quit(g, s); g.room[s] -= l; if (rise > 0) g.rise[s] -= rise; b.x = x; b.y = y; b.z = z; b.low = m.k & 2 ? 1 : 0; b.on = m.k & 1 ? 0 : 1; g.flag[s] = m.k & 15; return true;
}
function passes(g, b, x, y, z) { const w = world(g); for (const h of [0.8, 1.0]) { const dx = x - b.x, dy = y - b.y, dz = z - b.z, l = hypot(dx, dy, dz); if (!w.ray(b.x, b.y + h, b.z, dx / l, dy / l, dz / l, l)) return true; } return false; }
const loose = (g, s) => up(g, s) && !(g.stun[s] > g.q);
export const near = (g, s, x, y, z, far) => { const b = g.b[s]; return hypot(b.x - x, b.z - z) < far && abs(b.y - y) < 2.4; };
export function act_(g, s, a) {
  const [k, x, y, z] = a; if (g.phase !== 'play') return false; if (k === 'stuck') return stuck(g, s); if (k === '-') return quit(g, s); if (k === 'say' && Number.isInteger(x) && x >= 0 && x < 8 && g.talk[s] < g.q + 0.3) { g.talk[s] = g.q + 1.2; (g.wave ||= {})[s] = g.q + 1; g.fxq.push(['say', s, x]); return true; }
  if (k === 'ping' && [x, y, z].every(Number.isFinite) && !(g.pings.find((p) => p.by === s)?.until > g.q + 4)) { g.pings = g.pings.filter((p) => p.by !== s); const b = g.b[s]; g.pings.push({ by: s, x: clamp(x, b.x - 30, b.x + 30), y: clamp(y, b.y - 5, b.y + 8), z: clamp(z, b.z - 30, b.z + 30), until: g.q + 6 }); return true; }
  if (turned(g, s)) { if (k === 'hit') return foes.swipe(g, s); if (k === 'vent') return foes.shortcut(g, s); return false; } if (!loose(g, s)) return false;
  if (k === '+') return begin(g, s, x, y); if (k === 'out') return leave(g, s); if (k === 'use') return use(g, s, x, y, z); if (k === 'code') return code(g, s, x, y); if (k === 'hold') { g.hold[s] = y && g.knock && g.knock.door === x && near(g, s, ...knob(g, x), 2.4) ? 1 : 0; return true; } return false;
}
const knob = (g, i) => { const d = tower(g).doors[i]; return [d.x, d.y, d.z]; };
function stuck(g, s) { if (g.cool[s] > g.q || !(up(g, s) || turned(g, s))) return false; g.cool[s] = g.q + 5; leave(g, s); quit(g, s); const R = roomOf(g, g.at[s]), b = g.b[s]; if (R.k === 'land') warp(g, s, R.climb[0][0], R.climb[0][1], R.climb[0][2]); else { const n = R.nav.free(b.x, b.z, 16), p = n >= 0 ? R.nav.at(n) : inside(tower(g).doors[R.i], R, 1); warp(g, s, p[0], R.y + (n >= 0 ? R.nav.h[n] : 0), p[1]); } return true; }
export function warp(g, i, x, y, z, yaw) { Object.assign(g.b[i], body(x, y + 0.02, z)); g.warp[i]++; g.room[i] = 3; g.rise[i] = 3; if (yaw != null) g.yaw[i] = yaw; g.last[i] = [x, z]; g.at[i] = tower(g).roomAt(x, y + 0.3, z, g.at[i]); }

// ---------------------------------------------------------------- things that take a moment
export const storeAt = (g, id) => { const r = roomOf(g, floor(id / 64)); return r?.stores[id % 64]; }, spotAt = (g, id) => { const r = roomOf(g, floor(id / 64)); return r?.spots[id % 64]; };
export const roomIn = (g, id) => { const q = spotAt(g, id); return q ? q.n + (g.N > 6 ? 1 : 0) - all(g).filter((i) => g.sit[i] && g.sit[i][0] * 64 + g.sit[i][1] === id).length : 0; };
const fixedAt = (g, i, k) => { const r = roomOf(g, i); return r && r.fixed[k] != null ? r.things[r.fixed[k]] : null; };
function target(g, s, k, id) { // what somebody wants to do, whether it can be done, and where
  if (!Number.isInteger(id) || id < 0) return null; const at = (o, y) => o && { x: o.x, y, z: o.z };
  if (k === 'take') { const q = storeAt(g, id); return q && !g.took.includes(id) && at({ x: (q.x + q.sx) / 2, z: (q.z + q.sz) / 2 }, q.y); }
  if (k === 'hide') { const q = spotAt(g, id); if (!q) return null; if (roomIn(g, id) < 1) return note(g, s, 'full'); return at({ x: (q.x + q.sx) / 2, z: (q.z + q.sz) / 2 }, q.y); }
  if (k === 'help') return g.st[id] === 'down' && id !== s ? { x: g.b[id].x, y: g.b[id].y, z: g.b[id].z } : null;
  if (k === 'key') { const L = g.lk[id], d = tower(g).doors[id]; if (!L || L.k !== 'key' || L.done || !d) return null; return L.have ? { x: d.x, y: d.y, z: d.z } : note(g, s, 'nokey'); }
  if (k === 'fuse') { const L = g.lk[id], t = fixedAt(g, id - 1, 'fusebox'); if (!L || L.k !== 'fuse' || L.done || !t) return null; return L.have > L.put ? { x: t.x, y: roomOf(g, id - 1).y, z: t.z } : note(g, s, 'nofuse'); }
  if (k === 'valve') { const i = floor(id / 8), L = g.lk[i + 1], r = roomOf(g, i), t = r && r.things[r.valves[id % 8]]; return L && L.k === 'valve' && t && !(L.v & (1 << (id % 8))) ? { x: t.x, y: r.y, z: t.z } : null; }
  if (k === 'lever') { const t = fixedAt(g, id - 1, 'lever'); return t && g.lk[id]?.k === 'lever' && g.door[id] !== 1 ? { x: t.x, y: roomOf(g, id - 1).y, z: t.z } : null; }
  if (k === 'board') return g.roof?.land ? { x: g.roof.x, y: g.roof.y, z: g.roof.z } : null; return null;
}
export function begin(g, s, k, id) {
  const J = JOBS[k]; if (!J || g.sit[s] || !loose(g, s)) return false; const o = target(g, s, k, id); if (!o || !near(g, s, o.x, o.y, o.z, J[1] + (k === 'board' ? 1.5 : 0.45))) return false; if (g.job[s]?.k === k && g.job[s].id === id) return true;
  g.job[s] = { k, id, t: 0, T: J[0], x: o.x, z: o.z, far: J[1] + 0.45 }; if (!J[0]) { done(g, s, g.job[s]); g.job[s] = null; } return true;
}
export function quit(g, s) { g.hold[s] = 0; if (!g.job[s]) return false; g.job[s] = null; return true; }
function work(g, s, dt) { const J = g.job[s]; if (!J) return; if (!loose(g, s)) { g.job[s] = null; return; } if (J.k === 'help' && g.st[J.id] !== 'down') { g.job[s] = null; return; } J.t += dt; if (J.t >= J.T) { g.job[s] = null; done(g, s, J); } }
const score = (g, s, n) => { g.pts[s] += n; touch(g, 'crew'); };
function done(g, s, { k, id }) {
  const b = g.b[s]; if (!target(g, s, k, id)) return; if (k === 'take') return search(g, s, id);
  if (k === 'hide') { const q = spotAt(g, id), r = floor(id / 64); g.sit[s] = [r, id % 64, g.q, b.x, b.z, b.y]; Object.assign(b, { x: q.x, z: q.z, y: q.y, vx: 0, vz: 0, vy: 0 }); g.stat[s].hidden++; g.yaw[s] = Math.atan2(DX[q.t], DZ[q.t]); g.warp[s]++; g.fxq.push(['hide', s, id]); touch(g, 'crew'); foes.saw(g, s); return; }
  if (k === 'help') { g.st[id] = ''; g.hp[id] = 45; g.stun[id] = g.q + 0.8; g.hurt[id] = g.q + 1.5; g.stat[s].helped++; score(g, s, 30); g.fxq.push(['helped', s, id]); note(g, id, 'helped', s); g.evs.push({ e: 'helped', s, i: id }); return; }
  const L = g.lk[id]; if (k === 'key') { L.done = 1; score(g, s, 10); openDoor(g, id, s); g.fxq.push(['unlock', id]); touch(g, 'lk'); return; }
  if (k === 'fuse') { L.put++; score(g, s, 5); g.fxq.push(['fuse', id, L.put]); touch(g, 'lk'); noise(g, s, 5); if (L.put >= L.need) { L.done = 1; g.lit[id - 1] = 1; touch(g, 'rm'); g.fxq.push(['power', id - 1]); openDoor(g, id, s); } return; }
  if (k === 'valve') { const i = floor(id / 8), l = g.lk[i + 1]; l.v |= 1 << (id % 8); score(g, s, 5); g.fxq.push(['valve', i, id % 8]); touch(g, 'lk'); if (l.v === 7) { l.done = 1; g.dry[i] = 1; touch(g, 'rm'); g.fxq.push(['drain', i]); openDoor(g, i + 1, s); foes.drained(g, i); } return; }
  if (k === 'lever') { g.fxq.push(['lever', id]); noise(g, s, 9); g.shut = { ...(g.shut || {}), [id]: g.q + 8 + g.N * 0.35 }; openDoor(g, id, s); return; }
  if (k === 'board') { g.st[s] = 'safe'; g.stat[s].out = 1; score(g, s, 200); g.fxq.push(['aboard', s]); g.evs.push({ e: 'aboard', s }); }
}
// What lies in a drawer. Keys and fuses are where the building says, everything else is luck
function search(g, s, id) {
  const q = storeAt(g, id); g.took.push(id); touch(g, 'st'); noise(g, s, g.b[s].low > 0.5 ? 2 : 4); g.stat[s].found++; if (q.has) { const L = g.lk[q.door]; if (L && !L.done) { L.have++; touch(g, 'lk'); } score(g, s, 10); g.fxq.push(['found', s, IT[q.has], q.door, id]); g.evs.push({ e: 'found', s }); return; }
  const r = dice((g.seed ^ Math.imul(id + 7, 2654435761)) >>> 0), rich = g.N > 8 ? 1.35 : g.N > 4 ? 1.15 : 1, u = r() / rich, k = q.rest ? (r() < 0.5 ? 0 : r() < 0.5 ? 3 : 2) : u < 0.28 ? 0 : u < 0.4 ? 1 : u < 0.54 ? 2 : u < 0.62 ? 3 : -1; if (k < 0) { g.fxq.push(['found', s, 0, 0, id]); return; }
  gain(g, s, k); g.fxq.push(['found', s, k + 1, 0, id]);
}
export function gain(g, s, k) { if (k === 0 && g.batt[s] < 35) { g.batt[s] = 100; g.fxq.push(['charge', s]); return; } g.bag[s][k] = least(3, g.bag[s][k] + 1); touch(g, 'bag'); }
export function leave(g, s) { const o = g.sit[s]; if (!o) return false; g.sit[s] = null; Object.assign(g.b[s], body(o[3], o[5] + 0.02, o[4])); g.warp[s]++; g.room[s] += 1; g.fxq.push(['unhide', s]); touch(g, 'crew'); return true; }
function use(g, s, k, yaw, pitch) {
  if (![0, 1, 2, 3].includes(k) || !g.bag[s][k]) return false; if (k === 0) { if (g.batt[s] > 92) return false; g.batt[s] = 100; g.fxq.push(['charge', s]); } if (k === 3) { if (g.hp[s] >= CAP) return false; g.hp[s] = least(CAP, g.hp[s] + 55); g.fxq.push(['aid', s]); touch(g, 'crew'); } if (k === 1) { g.tea[s] = g.q + 14; g.fxq.push(['tea', s]); }
  if (k === 2) { if (g.cool[s] > g.q || g.sit[s]) return false; g.cool[s] = g.q + 0.8; g.toss.push({ id: g.serial++, by: s, t: g.q + 1.1, ...hurl(g.b[s], Number.isFinite(yaw) ? yaw : g.yaw[s], Number.isFinite(pitch) ? clamp(pitch, -1.5, 1.5) : g.pitch[s]) }); g.fxq.push(['throw', s]); } g.bag[s][k]--; touch(g, 'bag'); return true;
}
export function code(g, s, door, n) {
  const L = g.lk[door], t = fixedAt(g, door - 1, 'keypad'), R = roomOf(g, door - 1); if (!L || L.k !== 'code' || L.done || !t || !near(g, s, t.x, R.y, t.z, 2.6) || g.cool[s] > g.q) return false; const right = R.lockd.code.join('');
  if (String(n) === right) { L.done = 1; score(g, s, 10); g.fxq.push(['unlock', door]); touch(g, 'lk'); openDoor(g, door, s); return true; } g.cool[s] = g.q + 1; g.fxq.push(['wrong', door, s]); noise(g, s, 8); return false;
}
// Something makes a noise: everybody who listens hears it
export function noise(g, s, r, x, y, z) { const b = s >= 0 ? g.b[s] : null; foes.hear(g, x ?? b.x, y ?? b.y, z ?? b.z, r, s); if (s >= 0 && r > 5) g.stat[s].noise++; }

// ---------------------------------------------------------------- doors
export const isOpen = (g, i) => g.door[i] === 1, lockOf = (g, i) => { const L = g.lk[i]; return L && !L.done ? L : null; };
export function openDoor(g, i, by = -1) {
  const k = home(g), d = k.T.door(i); if (!d || g.door[i] === 1) return; raise(g, k); while (g.door.length < i) g.door.push(0); const first = i > g.front; g.door[i] = 1; k.W.door(d, false); g.front = most(g.front, i); raise(g, k); touch(g, 'dr'); g.fxq.push(['open', i, by]); foes.open(g, i); if (first && by >= 0) g.stat[by].first++; if (first && i % 10 === 0) g.evs.push({ e: 'door', i });
}
export function shutDoor(g, i, how = 0) { const k = home(g), d = k.T.doors[i]; if (!d || g.door[i] !== 1) return; g.door[i] = how; k.W.door(d, true); touch(g, 'dr'); g.fxq.push(['shut', i, how]); const t = 0.5; for (const s of all(g)) { const b = g.b[s]; if (!g.sit[s] && abs(b.y - d.y) < 2 && abs(d.way === 'x' ? b.z - d.z : b.x - d.x) < t && abs(d.way === 'x' ? b.x - d.x : b.z - d.z) < d.w / 2 + 0.2) { const r = roomOf(g, i), p = inside(d, r, 0.8); warp(g, s, p[0], r.y, p[1]); } } }
function doors(g) {
  const T = tower(g); for (const s of all(g)) { if (!up(g, s) || g.sit[s]) continue; const b = g.b[s], i = g.at[s] + 1, d = T.doors[i]; if (!d || g.door[i] || lockOf(g, i) || (i === 1 && g.q < 4)) continue; if (hypot(b.x - d.x, b.z - d.z) < 1.75 && abs(b.y - d.y) < 1.3) openDoor(g, i, s); }
  for (const i in g.shut || {}) if (g.shut[i] < g.q) { const d = T.doors[i], under = all(g).some((s) => up(g, s) && hypot(g.b[s].x - d.x, g.b[s].z - d.z) < 1.3), behind = alive(g).some((s) => g.at[s] < i); if (!behind) { delete g.shut[i]; g.lk[i].done = 1; continue; } if (under) continue; delete g.shut[i]; shutDoor(g, Number(i)); }
}

// ---------------------------------------------------------------- hurt, down, up again
export function harm(g, s, hp, k, far) {
  if (!up(g, s) || g.hurt[s] > g.q || g.phase !== 'play') return false; hp *= [1, 0.75, 1.2][g.opts.wild || 0] * (g.N < 2 ? 0.75 : 1); g.hp[s] -= hp; g.hurt[s] = g.q + 1.3; g.by[s] = k; if (g.hp[s] <= 0 || g.job[s]?.k !== 'board') quit(g, s); /* nobody is pulled out of the helicopter */ g.fxq.push(['hurt', s, k, round(hp)]); touch(g, 'crew'); if (g.hp[s] > 0) { note(g, s, 'hit', k); return true; }
  g.hp[s] = 0; leave(g, s); g.st[s] = 'down'; g.dn[s] = g.q + (g.opts.hunt ? 16 : BACK); g.stat[s].downs++; g.warp[s]++; g.fxq.push(['down', s, k]); note(g, s, 'down', k); g.evs.push({ e: 'down', s, k }); void far; const R = roomOf(g, g.at[s]), b = g.b[s]; if (R.k !== 'land') { const n = R.nav.free(b.x, b.z, 12); if (n >= 0) { const p = R.nav.at(n); b.x = p[0]; b.z = p[1]; b.y = R.y + R.nav.h[n]; } } return true;
}
function lives(g, dt) {
  for (const s of all(g)) {
    if (up(g, s)) { if (g.q - g.hurt[s] > 5 && g.hp[s] < CAP) g.hp[s] = least(CAP, g.hp[s] + 5 * dt); const R = roomOf(g, g.at[s]); g.batt[s] = clamp(g.batt[s] + (R?.k === 'land' ? 18 : g.flag[s] & 8 ? -100 / (g.roof ? 420 : 210) : 1.2) * dt, 0, 100); if (g.batt[s] <= 0 && g.bag[s][0]) { g.bag[s][0]--; g.batt[s] = 100; touch(g, 'bag'); g.fxq.push(['charge', s]); } const c = g.sit[s]; if (c && g.q - c[2] > 14) { c[2] = g.q - 6; g.fxq.push(['cough', s]); noise(g, s, 8); note(g, s, 'cough'); } }
    if (g.st[s] === 'down' && g.q > g.dn[s]) { if (g.opts.hunt && g.hunter >= 0) { foes.change(g, s); continue; } g.st[s] = 'out'; g.fxq.push(['gone', s]); touch(g, 'crew'); if (!g.opts.one && g.safe > (g.mind[s].safe ?? -1) && g.safe > g.at[s]) rest(g, s); }
  }
  if (!alive(g).length && !all(g).some((i) => g.st[i] === 'safe')) { g.lost ??= g.q + 3; if (g.q >= g.lost) { g.lost = null; if (g.opts.hunt) return finish(g, 'zombies', 'hunt'); if (g.opts.one || g.opts.endless || g.back >= backs(g)) return finish(g, null, 'down'); again(g); } } else g.lost = null;
}
function rest(g, s, hp = 55) { const R = roomOf(g, most(0, g.safe)), a = s * 0.9; g.st[s] = ''; g.hp[s] = hp; g.batt[s] = most(50, g.batt[s]); g.by[s] = -1; if (R.k === 'land') { const p = R.climb[0], q = R.climb[1]; const t = (s % 4) / 4; warp(g, s, p[0] + (q[0] - p[0]) * t, R.y, p[2] + (q[2] - p[2]) * t); } else { const n = R.nav.free((R.x0 + R.x1) / 2 + sin(a), (R.z0 + R.z1) / 2 + cos(a), 14), p = R.nav.at(n); warp(g, s, p[0], R.y, p[1]); } touch(g, 'crew'); g.fxq.push(['woke', s]); }
// Everybody is down: back to the last stairs, and what was going on up there starts again
function again(g) { g.back++; for (const s of all(g)) if (['down', 'out'].includes(g.st[s])) rest(g, s, 65); foes.reset(g); g.evs.push({ e: 'back' }); g.fxq.push(['again', backs(g) - g.back]); touch(g, 'go', 'crew'); }
export function finish(g, won_, why) { if (g.phase !== 'play') return; g.phase = 'end'; g.won = won_; g.why = why; g.until = g.now + END; for (const i of all(g)) { quit(g, i); g.sit[i] = null; } g.evs.push({ e: 'end' }); touch(g, ...Object.keys(PART)); }

// ---------------------------------------------------------------- the match goes on
const late = (g) => (g.phase === 'board' ? all(g).filter((i) => i < g.n && !g.auto[i] && !g.in.includes(i) && !g.rdy.includes(i)) : []); // the game waits for phones that are still loading, but not forever
export function act(g, s, m) {
  if (m.a === 'in') { if (g.in.includes(s)) return []; g.in.push(s); if (g.phase === 'board') g.until = most(g.until, g.now + LOOK); return [{ e: 'rdy' }]; }
  if (m.a === 'look' && ['board', 'pick'].includes(g.phase) && Number.isInteger(m.c) && m.c >= 0 && m.c < LOOKS) { g.look[s] = [m.c, Number.isInteger(m.k) && m.k >= 0 && m.k < TINTS ? m.k : g.look[s][1]]; return [{ e: 'pick' }]; }
  if (m.a === 'kit' && ['board', 'pick'].includes(g.phase) && Number.isInteger(m.c) && KITS[m.c]) { g.kit[s] = m.c; return [{ e: 'pick' }]; }
  if (m.a === 'ready' && ['board', 'pick'].includes(g.phase) && !g.rdy.includes(s)) { g.rdy.push(s); return [{ e: 'rdy' }]; } return [];
}
export function tick(g, dt, rnd, auto = []) {
  const ev = [], r = () => rnd(1e6) / 1e6; g.now += dt; g.beat++; g.fx = g.fxq; g.fxq = []; g.vo = g.voq || []; g.voq = [];
  for (let i = 0; i < g.n; i++) { const a = auto.includes(i); if (a !== g.auto[i]) { g.auto[i] = a; g.warp[i]++; Object.assign(g.b[i], { vx: 0, vy: 0, vz: 0, up: 0 }); g.mind[i] = { safe: g.mind[i].safe }; if (g.job[i]) quit(g, i); } }
  if (g.phase === 'play') play(g, dt / 1000, r); else if (g.phase === 'end') g.q += dt / 1000;
  if (g.phase === 'pick' && g.until - g.now > 1200) { const p = all(g).filter((i) => i < g.n && !g.auto[i]); if (p.length && p.every((i) => g.rdy.includes(i))) g.until = g.now + 1200; }
  if (g.evs.length) { ev.push(...g.evs); g.evs = []; } if (g.phase === 'play' || g.now < g.until) return ev; if (g.now < LOAD && late(g).length) { g.until = g.now + 500; return ev; }
  if (g.phase === 'board') { g.phase = 'pick'; g.until = g.now + PICK; ev.push({ e: 'pick' }); } else if (g.phase === 'pick') { start(g, r); ev.push({ e: 'go' }); } else if (g.phase === 'end') { g.over = true; ev.push({ e: 'over' }); } return ev;
}
function start(g, r) {
  g.phase = 'play'; g.q = 0; g.until = 1e12; const R = roomOf(g, 0) || home(g).T.room(0), d = tower(g).door(1), cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, far = [cx * 2 - d.x, cz * 2 - d.z], yaw = Math.atan2(d.x - far[0], d.z - far[1]);
  for (const s of all(g)) { const a = (s / g.N) * PI * 2, n = R.nav.free(cx + (far[0] - cx) * 0.55 + sin(a) * 1.6, cz + (far[1] - cz) * 0.55 + cos(a) * 1.6, 12), p = R.nav.at(n); warp(g, s, p[0], R.y, p[1], yaw); g.bag[s][g.kit[s]] = g.kit[s] === 2 ? 2 : 1; g.flag[s] = 8; } void r; for (const k in PART) touch(g, k); say(g, 'sec', 'welcome');
}
function play(g, dt, r) {
  g.q += dt; const w = world(g), T = tower(g);
  for (const s of all(g)) {
    const tr = turned(g, s); if (!up(g, s) && !tr) continue; const v = tr ? (g.slow?.[s] ? 2.4 : 4.7) : RUN; g.room[s] = least(g.loose[s] > g.q ? 14 : 4, g.room[s] + (v * 1.3 + 1) * dt); g.rise[s] = least(3.2, g.rise[s] + 7 * dt); if (g.auto[s]) bots.play(g, s, dt, r, w); work(g, s, dt);
    const b = g.b[s], [lx, lz] = g.last[s], sp = hypot(b.x - lx, b.z - lz) / dt; g.speed[s] += (least(sp, 9) - g.speed[s]) * 0.4; g.last[s] = [b.x, b.z]; const i = T.roomAt(b.x, b.y + 0.3, b.z, g.at[s]); if (i !== g.at[s]) { g.at[s] = i; touch(g, 'crew'); } if (up(g, s) && i > g.far[s]) enter(g, s, i);
  }
  lives(g, dt); if (g.phase !== 'play') return; if (g.beat % 2 === 0) doors(g); foes.tick(g, dt, r); bots.chatter?.(g, r);
  for (const t of g.toss) { if (!t.rest) { fly(t, dt / 2, w); fly(t, dt / 2, w); } if (!t.lit && g.q > t.t) { t.lit = 1; t.end = g.q + 2.6; t.i = T.roomAt(t.x, t.y + 0.2, t.z, g.at[t.by]); g.fxq.push(['bang', c50(t.x), c50(t.y), c50(t.z)]); foes.lure(g, t); } } g.toss = g.toss.filter((t) => !t.lit || t.end > g.q); g.pings = g.pings.filter((p) => p.until > g.q);
  if (g.q > (g.opts.endless ? 2700 : g.opts.short ? 1080 : 2100)) finish(g, null, 'time');
}
// Somebody is the first time in a room
function enter(g, s, i) {
  g.far[s] = i; if (i > g.top[s]) { const n = i - g.top[s]; g.top[s] = i; g.stat[s].doors += n; score(g, s, n * 10); } const R = roomOf(g, i); if (R.k === 'land' && i > g.safe) { g.safe = i; g.fxq.push(['rest', i]); touch(g, 'go'); for (const o of all(g)) { g.mind[o].safe = i; if (g.st[o] === 'out' && !g.opts.one) rest(g, o); } raise(g); }
  for (const e of g.evt) if (e.i === i && !e.s) { e.s = 1; e.at = g.q + (e.wait || 0); } if (R.k === 'roof' && !g.roof) foes.roof(g, R); if (g.opts.hunt && i >= 3 && g.hunter < 0) foes.turn(g, s);
}
