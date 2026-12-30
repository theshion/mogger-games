// Last Alive: a survival show in 3D for up to 30. The crowd is filled up with computer players, whoever is out runs on
// as a ghost and can come back. The phones move their own player and the server checks it, everything else is decided here.
import { World, step, body, at, arms, pullAt, struck, SPEED, WARM } from '../../public/js/lastmap.js';

export const min = 1, max = 30, phased = true, live = true, crowd = true, fill = 1;
export const times = [12, 20, 30], timeName = 'Contestants';
export const modes = {
  classic: { name: 'Full show', about: 'All ten arenas, about 15 minutes. Ghosts can come back', opts: { rounds: 10 } },
  quick: { name: 'Short show', about: 'Five rounds, about 9 minutes', opts: { rounds: 5 } },
  one: { name: 'One life', about: 'Seven rounds. One mistake and you are out for good', opts: { rounds: 7, hard: true } },
  party: { name: 'Points', about: 'Six rounds and nobody is ever out. The most points win', opts: { rounds: 6, party: true } },
};
export const rules = {
  soft: ['No shoving', 'Nobody can push anybody'],
  tough: ['Tough opponents', 'The computer players make fewer mistakes'],
};
const POOL = ['glass', 'floor', 'shaft', 'mark', 'sweep', 'signs', 'keys', 'pull'], RACE = ['eye', 'glass', 'shaft', 'keys'], LOT = ['mark', 'pull'];
const BOARD = 9000, READY = 9500, AFTER = 4500, CROWN = 9000;
const fail = (t) => { throw new Error(t); };
const all = (g) => g.num.map((_, i) => i), ghost = (g, i) => !g.alive[i] && i < g.n, runs = (g, i) => g.alive[i] || i < g.n;
const inn = (g) => all(g).filter((i) => g.alive[i] && g.st[i] === 0), race = (g) => RACE.includes(g.key);
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const worlds = new WeakMap();
const world = (g) => { let w = worlds.get(g); if (!w || w.round !== g.r) { w = new World(g.key, g.seed, g.N); w.round = g.r; w.gone = g.gone; worlds.set(g, w); } w.t = g.q; return w; };

// How many start when n people are there and the host wants this many.
export const size = (n, opts, want) => Math.max(12, n, Math.min(30, want || 30));
export function create(n, opts, rnd) {
  const N = size(n, opts, opts.talk), r = () => rnd(1e6) / 1e6, mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ids = Array.from({ length: N }, (_, i) => i), mid = mix(POOL).slice(0, opts.rounds - 2), num = new Set(); while (num.size < N) num.add(1 + rnd(399));
  const p = mid.indexOf('pull'); if (p === 0 || p > 3) { const q = 1 + rnd(Math.min(3, mid.length - 1)); [mid[p], mid[q]] = [mid[q], mid[p]]; } // two teams need enough people
  const g = { n, N, opts, plan: opts.only ? [opts.only, 'roof'] : ['eye', ...mid, 'roof'], num: [...num], names: [], r: -1, key: 'eye', seed: 1, now: 0, q: 0, phase: 'board', until: BOARD, places: 0, alive: ids.map(() => true), st: ids.map(() => 0), when: ids.map(() => 0), prog: ids.map(() => 0),
    b: ids.map(() => body(0, 0, 0)), yaw: ids.map(() => 0), warp: ids.map(() => 1), auto: ids.map((i) => i >= n), save: ids.map(() => -1), cool: ids.map(() => 0), key1: ids.map(() => false), room: ids.map(() => 4), rise: ids.map(() => 3), skill: ids.map(() => Math.min(0.97, 0.35 + r() * 0.5 + (opts.tough ? 0.25 : 0))), mind: ids.map(() => ({})),
    gone: [], a: {}, fx: [], fxq: [], out: [], left: ids.map(() => null), pts: ids.map(() => 0), last: null, rdy: [], over: false, winner: null, order: [] };
  aim(g); return g;
}
// How many get through the coming round.
function aim(g) {
  const k = g.r + 1, K = g.plan.length, n = g.alive.filter(Boolean).length, end = Math.max(3, Math.min(6, Math.round(g.N * 0.2)));
  g.places = k === K - 1 ? 1 : g.opts.party ? n : Math.max(2, Math.min(n - 1, Math.round(g.N * (end / g.N) ** ((k + 1) / (K - 1)))));
}

// ---------------------------------------------------------------- what the phones see
const c = (n) => Math.round(n * 50);
export function snap(g, s) {
  const p = [], w = g.phase === 'board' || g.over ? null : world(g);
  if (w) for (const i of all(g)) { if (i === s || !runs(g, i) || (g.st[i] === 2 && g.key !== 'pull')) continue; const b = g.b[i]; p.push(i, c(b.x), c(b.y), c(b.z), g.yaw[i], (b.on >= 0 || !g.auto[i] ? 0 : 1) | (b.stun > 0 ? 2 : 0) | (g.alive[i] ? 0 : 4) | (g.key1[i] ? 8 : 0) | (g.a.it?.includes(i) ? 16 : 0) | (g.st[i] === 1 ? 32 : 0)); }
  const b = s >= 0 ? g.b[s] : null;
  return { t: 'w', r: g.r, q: Math.round(g.q * 1000), p, me: b && [c(b.x), c(b.y), c(b.z), g.warp[s], g.yaw[s], g.key1[s] ? 1 : 0], a: w ? state(g) : null, e: g.fx };
}
function state(g) { // what is moving in this arena. Nothing here that a player should not know
  const a = g.a, left = (t) => Math.max(0, Math.round((t - g.q) * 1000)), bits = () => { let o = ''; for (let i = 0; i < g.gone.length; i += 4) o += ((g.gone[i] || 0) | (g.gone[i + 1] || 0) << 1 | (g.gone[i + 2] || 0) << 2 | (g.gone[i + 3] || 0) << 3).toString(16); return o; };
  if (g.key === 'eye') return { m: a.m, l: left(a.until) };
  if (g.key === 'glass') return { g: bits(), c: Object.keys(a.crack).map(Number) };
  if (g.key === 'floor') { let h = ''; for (let i = 0; i < g.gone.length; i++) h += g.gone[i] ? 0 : a.hp[i] ?? 4; let o = ''; for (let i = 0; i < h.length; i += 2) o += (+h[i] * 5 + +(h[i + 1] || 0)).toString(36); return { h: o, c: Object.keys(a.crack).map(Number) }; } // how many steps each tile still holds
  if (g.key === 'sweep' || g.key === 'roof') return { g: bits(), c: Object.keys(a.crack).map(Number), z: (a.zap || []).map((z) => [c(z.x), c(z.z), left(z.at)]) };
  if (g.key === 'mark') return { it: a.it, l: left(a.until), on: a.on, wv: a.wave };
  if (g.key === 'signs') return { g: bits(), m: a.m, l: left(a.until), map: a.m === 'show' || a.m === 'drop' ? a.map : null, call: a.m === 'show' || a.m === 'back' ? null : a.call, turn: a.turn };
  if (g.key === 'keys') return { k: a.keys.filter((k) => !k.by).map((k) => [c(k.x), c(k.z)]), w: a.guards.map((o) => [c(o.x), c(o.z), Math.round(o.d * 100)]) };
  if (g.key === 'pull') return { off: Math.round(a.off * 100), team: a.team, slot: a.slot };
  return {};
}
export function view(g, you) {
  return { n: g.n, N: g.N, opts: g.opts, phase: g.phase, left: Math.max(0, Math.round(g.until - g.now)), r: g.r, of: g.plan.length, key: g.phase === 'board' ? g.plan[g.r + 1] : g.key, seed: g.phase === 'board' ? 0 : g.seed, places: g.places, len: g.phase === 'board' ? 0 : world(g).len, alive: g.alive, st: g.st, num: g.num, names: g.names, last: g.last, pts: g.pts, plan: g.over ? g.plan : g.plan.slice(0, g.r + 1), leftAt: g.left,
    cool: you >= 0 ? Math.max(0, Math.round(g.cool[you] - g.now)) : 0, rdy: g.rdy.length, over: g.over, winner: g.winner, order: g.order };
}
export const seen = (e) => e;
export const span = () => 0;
export const ready = () => false;
export const forced = () => null;
export const bot = () => null;
const over = (g, s) => !!g.opts.hard && !g.alive[s]; // whose game is over for good
export { over as through };
export function result(g) { // the winner first; when a computer from the crowd wins, the first place stays empty
  const seats = g.order.filter((i) => i < g.n), rest = all(g).filter((i) => i < g.n && !seats.includes(i)), list = [...seats, ...rest];
  return g.winner < g.n && g.winner != null ? list.map((i) => [i]) : [[], ...list.map((i) => [i])];
}

// ---------------------------------------------------------------- what the players do
// A phone says where its player is. Too fast or too high, and it goes back to where it was.
export function walk(g, s, x, y, d, go, m = {}) {
  const { z } = m;
  if (g.phase !== 'play' || g.st[s] === 2 || g.key === 'pull' || m.r !== g.r || m.w !== g.warp[s]) return true;
  if (![x, y, z].every(Number.isFinite)) return false;
  const b = g.b[s], l = Math.hypot(x - b.x, z - b.z), up = y - b.y;
  if (l > g.room[s] + 0.6 || up > g.rise[s] + 0.4) return false;
  g.room[s] -= l; if (up > 0) g.rise[s] -= up;
  b.x = x; b.y = y; b.z = z; b.on = m.o ? world(g).under(x, y + 0.1, z, 0.3)?.[1] ?? -1 : -1; if (b.on >= 0 && y - world(g).s[b.on].y > 0.3) b.on = -1;
  if (Number.isFinite(d)) g.yaw[s] = Math.round(d) & 63;
  return true;
}
const face = (g, i) => { const a = (g.yaw[i] / 64) * Math.PI * 2; return [Math.sin(a), Math.cos(a)]; };
export function act(g, s, m) {
  if (m.a === 'ready') { if (g.phase === 'board' && !g.rdy.includes(s)) { g.rdy.push(s); return [{ e: 'rdy' }]; } return []; }
  if (g.phase !== 'play' || g.st[s] !== 0) return [];
  if (m.a === 'shove') shove(g, s);
  if (m.a === 'pull' && g.key === 'pull' && g.a.beat != null && Number.isInteger(m.c) && Math.abs(m.c - beats(g.q)) < 1.1 && !g.a.hit[s] && Number.isFinite(m.v)) { const o = Math.abs(m.v); g.a.hit[s] = o < 75 ? 1 : o < 150 ? 0.55 : -0.35; }
  return [];
}
function shove(g, s) {
  if (g.cool[s] > g.now || g.opts.soft || g.key === 'pull' || !g.alive[s]) return;
  g.cool[s] = g.now + 1400; g.fxq.push(['shove', s]);
  const b = g.b[s], [fx, fz] = face(g, s); let best = null, d0 = 2.1;
  for (const i of inn(g)) { if (i === s) continue; const o = g.b[i], d = far(b, o); if (d < d0 && Math.abs(o.y - b.y) < 1.3 && ((o.x - b.x) * fx + (o.z - b.z) * fz) / (d || 1) > 0.45) { best = i; d0 = d; } }
  if (best != null) { const o = g.b[best], l = far(b, o) || 1, x = fx * 0.5 + ((o.x - b.x) / l) * 0.5, z = fz * 0.5 + ((o.z - b.z) / l) * 0.5; hit(g, best, x * 9, 4, z * 9, s); lose(g, best); }
}
function hit(g, i, x, y, z, by = -1) { const b = g.b[i]; if (g.auto[i]) Object.assign(b, { vx: x, vy: y, vz: z, on: -1, stun: 0.5 }); g.room[i] += 9; g.rise[i] += 2; g.fxq.push(['hit', i, c(x), c(y), c(z), by]); }
function lose(g, i) { if (!g.key1[i]) return; g.key1[i] = false; const k = g.a.keys.find((q) => q.by === i + 1); if (k) Object.assign(k, { by: 0, x: g.b[i].x, z: g.b[i].z, from: g.q + 0.8 }); g.fxq.push(['drop', i]); }

// ---------------------------------------------------------------- the show goes on
export function tick(g, dt, rnd, auto = []) {
  const ev = []; g.now += dt; g.fx = g.fxq; g.fxq = [];
  for (let i = 0; i < g.n; i++) { const a = auto.includes(i); if (a !== g.auto[i]) { g.auto[i] = a; g.warp[i]++; Object.assign(g.b[i], { vx: 0, vy: 0, vz: 0, on: -1 }); g.mind[i] = {}; } }
  if (g.phase === 'play') { play(g, dt / 1000, rnd, ev); return ev; }
  if (g.phase === 'board' && g.rdy.length && g.until - g.now > 1500 && !Array.from({ length: g.n }, (_, i) => i).some((i) => !g.auto[i] && !g.rdy.includes(i))) g.until = g.now + 1500;
  if (g.now < g.until) return ev;
  if (g.phase === 'board') { open(g, rnd); ev.push({ e: 'round' }); }
  else if (g.phase === 'ready') { g.phase = 'play'; g.q = 0; g.until = g.now + world(g).len * 1000; ev.push({ e: 'go' }); }
  else if (g.phase === 'after') {
    if (g.winner != null) { g.phase = 'crown'; g.until = g.now + CROWN; const w = world(g), p = g.key === 'roof' ? [0, 0, 0] : w.start[0]; g.gone.fill(0); g.a = { ...g.a, crack: {}, zap: [] }; put(g, g.winner, p); g.st[g.winner] = 1; ev.push({ e: 'crown' }); }
    else { g.phase = 'board'; g.until = g.now + BOARD; g.rdy = []; aim(g); ev.push({ e: 'board' }); }
  } else if (g.phase === 'crown') { g.over = true; ev.push({ e: 'over' }); }
  return ev;
}
const put = (g, i, [x, y, z]) => { g.b[i] = body(x, y + 0.02, z); g.warp[i]++; g.room[i] = 4; g.rise[i] = 3; g.mind[i] = {}; };
function open(g, rnd) { // build the next arena and put everybody at the start
  g.r++; g.key = g.plan[g.r]; g.seed = 1 + rnd(2 ** 31 - 2); g.q = 0; g.phase = 'ready'; g.until = g.now + READY; g.last = null; g.fxq = [];
  g.gone = []; const w = world(g); g.gone = Array(w.tiles || 0).fill(0); w.gone = g.gone;
  const start = w.start.map((p) => p).sort(() => rnd(3) - 1), ids = all(g).filter((i) => runs(g, i));
  for (const a of ['st', 'when', 'prog']) g[a].fill(0); g.save.fill(-1); g.key1.fill(false); g.cool.fill(0);
  ids.forEach((i, k) => { put(g, i, start[k]); g.yaw[i] = ['eye', 'glass'].includes(g.key) ? 0 : g.key === 'signs' ? 32 : Math.round((Math.atan2(-start[k][0], -start[k][2]) / Math.PI / 2) * 64) & 63; });
  const live = ids.filter((i) => g.alive[i]), r = () => rnd(1e6) / 1e6;
  g.a = {
    eye: () => ({ m: 'go', until: 4, from: {}, n: 0 }),
    glass: () => { const bad = [], ok = {}; let at = rnd(3); for (let q = 0; q < 14; q++) { if (q) at = Math.max(0, Math.min(2, at + rnd(3) - 1)); const more = (at + 1 + rnd(2)) % 3; for (let k = 0; k < 3; k++) bad.push(k !== at && (q % 7 > 3 || k !== more)); } return { bad, ok, crack: {} }; },
    floor: () => ({ crack: {}, hp: {}, foot: {} }), sweep: () => ({ crack: {} }), shaft: () => ({}),
    roof: () => { const order = w.s.filter((s) => s.id != null).map((s) => ({ id: s.id, k: -s.ring + r() * 0.9 })).sort((x, y) => x.k - y.k).map((x) => x.id); return { crack: {}, order, zap: [], next: 16 }; },
    mark: () => ({ it: [], on: false, wave: 0, until: 3.5, imm: {} }),
    signs: () => ({ m: 'back', until: 1, turn: 0, map: [], call: 0 }),
    keys: () => {
      const cells = Array.from({ length: w.N * w.N }, (_, k) => k).filter((k) => Math.hypot(...w.mid(k)) > w.C * 2.3).map((k) => ({ k, o: w.open[k].reduce((x, y) => x + y) + r() })).sort((x, y) => x.o - y.o).map((x) => x.k);
      return { keys: Array.from({ length: Math.min(cells.length, g.places) }, (_, k) => { const [x, z] = w.mid(cells[k]); return { x, z, by: 0, from: 0 }; }), guards: [cells.at(-1), cells.at(-2), ...(g.N > 20 ? [cells.at(-3)] : [])].map((k) => { const [x, z] = w.mid(k); return { x, z, d: 0, to: k, was: k }; }) };
    },
    pull: () => { const team = {}, slot = {}, o = live.map((i) => ({ i, k: (i < g.n ? 0 : 1) + r() * 0.9 })).sort((x, y) => x.k - y.k).map((x) => x.i), n = [0, 0], f = rnd(2); o.forEach((i, k) => { const s = (k + f) % 2; team[i] = s ? 1 : -1; slot[i] = n[s]++; }); return { team, slot, off: 0, v: 0, beat: 0, hit: {} }; },
  }[g.key]();
  if (g.key === 'pull') lineUp(g);
}
function lineUp(g) { for (const i of all(g)) { const t = g.a.team[i]; if (t && g.st[i] !== 2) { const [x, , z] = pullAt(t, g.a.slot[i], g.a.off); Object.assign(g.b[i], { x, z, y: 0, on: 0 }); g.yaw[i] = t < 0 ? 16 : 48; } else if (ghost(g, i)) Object.assign(g.b[i], { x: 0, y: -60, z: 0 }); } }
export const beats = (q) => 0.85 * q + 0.0065 * q * q; // the rope: how many beats have gone by

function through(g, i) { if (g.st[i]) return; g.st[i] = 1; g.when[i] = g.q; g.fxq.push(['safe', i]); g.sum = true; }
function gone(g, i, why = 'fall') { if (g.st[i] === 2) return; g.st[i] = 2; g.when[i] = g.q; const b = g.b[i]; g.fxq.push([why, i, c(b.x), c(b.y), c(b.z)]); lose(g, i); g.warp[i]++; g.sum = true; }
function again(g, i, p, why = 'fall') { // back to a safe place, or out when there is only one life
  if (g.opts.hard && g.alive[i]) return gone(g, i, why);
  const b = g.b[i]; g.fxq.push([why, i, c(b.x), c(b.y), c(b.z)]); lose(g, i); put(g, i, p); g.b[i].stun = 0.7;
}

function play(g, dt, rnd, ev) {
  g.q += dt; const w = world(g), r = () => rnd(1e6) / 1e6; g.sum = false;
  for (const i of all(g)) { g.room[i] = Math.min(5, g.room[i] + dt * SPEED * 1.3); g.rise[i] = Math.min(3, g.rise[i] + dt * 3.6); }
  LOGIC[g.key](g, w, dt, r);
  if (g.key !== 'pull') move(g, w, dt, r);
  for (const i of all(g)) if (runs(g, i) && g.st[i] !== 2 && g.b[i].y < w.kill) {
    const goal = w.goal ? [0, 0, w.goal + 3] : w.top ? [0, w.top + 0.1, 0] : [0, 0.4, 0];
    if (g.st[i] === 1) put(g, i, goal); else if (g.key === 'eye' || g.key === 'keys') again(g, i, w.start[i]); else if (g.key === 'glass') again(g, i, g.save[i] < 0 ? w.start[i] : [(i % 7) * 1.7 - 5.1, 0, 38 + (i % 3)]); else if (g.q < (WARM[g.key] || 0) && !g.opts.hard) { const s = w.s.filter((o) => o.id != null && !g.gone[o.id]).sort((p, q) => Math.hypot(p.x - w.start[i][0], p.z - w.start[i][2]) - Math.hypot(q.x - w.start[i][0], q.z - w.start[i][2]))[0]; again(g, i, [s.x, s.y, s.z]); } else gone(g, i);
  }
  const live = all(g).filter((i) => g.alive[i]), left = inn(g), ok = live.filter((i) => g.st[i] === 1).length, late = g.q >= w.len;
  const end = late || g.a.done || !left.length || (race(g) ? ok >= g.places : g.key === 'mark' ? false : g.key === 'pull' ? false : left.length <= (g.opts.party ? 1 : g.places));
  if (end) { close(g, rnd); ev.push({ e: 'close' }); } else if (g.sum) ev.push({ e: 'sum' });
}
// Who got through, who is out, and which ghost comes back.
function close(g, rnd) {
  const live = all(g).filter((i) => g.alive[i]), key = (i) => (g.st[i] === 1 ? 1e6 - g.when[i] : g.st[i] === 0 ? 1e3 + g.prog[i] : g.when[i]), order = live.map((i) => [i, key(i) + rnd(1000) / 1e6]).sort((a, b) => b[1] - a[1]).map((x) => x[0]), final = g.r === g.plan.length - 1;
  order.forEach((i, k) => { g.pts[i] += Math.round((100 * (order.length - k)) / order.length) * (final ? 2 : 1); });
  const stay = order.filter((i) => g.st[i] === 0).length, keep = g.opts.party ? order.length : final ? 1 : race(g) ? g.places : g.key === 'pull' ? order.filter((i) => g.st[i] !== 2).length : Math.max(g.places, stay), lost = order.slice(keep), back = [];
  if (!final && !g.opts.hard && !g.opts.party) {
    const gh = all(g).filter((i) => ghost(g, i)), can = LOT.includes(g.key) ? gh.sort(() => rnd(3) - 1) : gh.filter((i) => (race(g) ? g.st[i] === 1 : g.st[i] === 0)).sort((a, b) => g.when[a] - g.when[b]);
    back.push(...can.slice(0, Math.max(1, Math.ceil(gh.length / 3))));
  }
  for (const i of [...lost].reverse()) { g.alive[i] = false; g.left[i] = g.r; g.out.push(i); g.st[i] = 2; }
  for (const i of back) { g.alive[i] = true; g.left[i] = null; g.out = g.out.filter((x) => x !== i); }
  for (const i of order.slice(0, keep)) if (g.st[i] !== 2 || !lost.includes(i)) g.st[i] = 1;
  g.last = { key: g.key, out: lost, back, order: order.slice(0, 5) }; g.phase = 'after'; g.until = g.now + AFTER;
  const alive = all(g).filter((i) => g.alive[i]);
  if (final || (!alive.some((i) => i < g.n) && (g.opts.hard || g.r === g.plan.length - 2))) { // the show ends when somebody has won, or when no real player is left in it
    const rest = final ? order.slice(0, keep) : alive.sort(() => rnd(3) - 1);
    if (g.opts.party) g.order = all(g).sort((a, b) => g.pts[b] - g.pts[a]); else g.order = [...rest, ...[...g.out].reverse()];
    g.winner = g.order[0];
  }
}

// ---------------------------------------------------------------- the arenas
const crumble = (g, w, wait) => { for (const [id, t] of Object.entries(g.a.crack)) if (g.q - t > wait) { g.gone[id] = 1; delete g.a.crack[id]; g.fxq.push(['break', +id]); } };
const LOGIC = {
  eye(g, w, dt, r) {
    const a = g.a, hard = Math.min(1, g.q / 90);
    if (g.q >= a.until) {
      if (a.m === 'go') Object.assign(a, { m: 'warn', until: g.q + 0.65 }); else if (a.m === 'warn') Object.assign(a, { m: 'stop', until: g.q + 2.2 + r() * 1.2, from: {}, at: g.q + 0.35, n: a.n + 1 }); else Object.assign(a, { m: 'go', until: g.q + 2 + r() * (3.2 - hard * 1.4) });
    }
    for (const i of all(g)) {
      if (!runs(g, i) || g.st[i]) continue; const b = g.b[i]; g.prog[i] = b.z;
      if (b.z > w.goal && b.y > -1) { through(g, i); continue; }
      if (a.m !== 'stop' || g.q < a.at || b.z < -1) continue;
      const f = (a.from[i] ||= [b.x, b.z, g.q]);
      if (Math.hypot(b.x - f[0], b.z - f[1]) > 0.32) { if (w.blocked(w.lamp, [b.x, b.y + 1.25, b.z], 'cover')) a.from[i] = [b.x, b.z, g.q]; else { again(g, i, w.start[i], 'caught'); delete a.from[i]; } }
    }
  },
  glass(g, w) {
    const a = g.a;
    for (const i of all(g)) {
      if (!runs(g, i) || g.st[i]) continue; const b = g.b[i], s = w.s[b.on]; g.prog[i] = b.z; if (b.z > 36 && b.on >= 0) g.save[i] = 1;
      if (b.z > w.goal && b.on >= 0) through(g, i);
      else if (s?.id != null) { if (a.bad[s.id]) a.crack[s.id] ??= g.q; else a.ok[s.id] ??= g.q; }
    }
    crumble(g, w, 0.22);
  },
  floor(g, w, dt, r) {
    const a = g.a; for (const i of all(g)) { // a tile holds four steps, and nobody for long
      if (!g.alive[i] || g.st[i]) continue; const b = g.b[i], s = w.s[b.on]; g.prog[i] = b.y; if (g.q < 2.5 || s?.id == null || a.crack[s.id] != null) continue;
      const m = (a.foot[i] ||= [-1, 0]); if (m[0] !== s.id || g.q - m[1] > 0.9) { a.foot[i] = [s.id, g.q]; a.hp[s.id] = (a.hp[s.id] ?? 4) - 1; if (a.hp[s.id] <= 0) a.crack[s.id] = g.q; }
    }
    if (g.q > 75 && r() < dt * (1 + (g.q - 75) / 5)) { const id = Math.floor(r() * g.gone.length); if (!g.gone[id]) a.crack[id] ??= g.q; }
    crumble(g, w, 0.5);
  },
  shaft(g, w) {
    const h = w.water(g.q);
    for (const i of all(g)) {
      if (!runs(g, i) || g.st[i]) continue; const b = g.b[i]; g.prog[i] = b.y;
      if (b.on >= 0) { const s = w.s[b.on]; if (s.rest) w.saves.forEach((p, k) => { if (p[0] === s.x && p[2] === s.z && (g.save[i] < 0 || p[1] > w.saves[g.save[i]][1])) g.save[i] = k; }); if (b.y > w.top - 0.3) { through(g, i); continue; } }
      if (b.y < h - 0.7) { const p = w.saves[g.save[i]]; if (p && p[1] > h + 0.5) again(g, i, p, 'splash'); else gone(g, i, 'splash'); }
    }
  },
  mark(g, w, dt, r) {
    const a = g.a, left = inn(g);
    if (g.q >= a.until) {
      if (a.on) { for (const i of a.it) if (g.st[i] === 0) gone(g, i, 'boom'); a.it = []; a.on = false; a.until = g.q + 3.5; if (a.wave >= w.waves) a.done = true; }
      else { const need = g.opts.party ? Math.max(1, Math.round(left.length * 0.3)) : Math.max(1, Math.ceil((left.length - g.places) / (w.waves - a.wave))); a.wave++; a.on = true; a.until = g.q + w.wave; a.it = left.map((i) => [i, r()]).sort((x, y) => x[1] - y[1]).slice(0, Math.min(need, left.length - 1)).map((x) => x[0]); a.imm = {}; for (const i of a.it) { a.imm[i] = g.q + 1.2; g.fxq.push(['mark', -1, i]); } }
    }
    for (const i of all(g)) g.b[i].sp = a.it.includes(i) ? 1.1 : 1;
    for (const i of [...a.it]) { if ((a.imm[i] || 0) > g.q) continue; const o = inn(g).find((k) => !a.it.includes(k) && (a.imm[k] || 0) < g.q && far(g.b[i], g.b[k]) < 1.35 && Math.abs(g.b[i].y - g.b[k].y) < 1.5); if (o != null) { a.it[a.it.indexOf(i)] = o; a.imm[i] = g.q + 2; a.imm[o] = g.q + 0.8; g.fxq.push(['mark', i, o]); } }
  },
  sweep(g, w, dt) {
    const a = g.a; for (const [t, ring] of [[30, 4], [62, 3]]) if (g.q > t && !a['r' + ring]) { a['r' + ring] = 1; for (const s of w.s) if (s.ring === ring) a.crack[s.id] = g.q; }
    crumble(g, w, 2.6);
    for (const i of all(g)) if (g.auto[i] && runs(g, i) && g.st[i] === 0 && !g.b[i].stun) { const h = struck(g.b[i], g.q, dt); if (h) hit(g, i, ...h); }
  },
  signs(g, w, dt, r) {
    const a = g.a; if (g.q < a.until) return;
    if (a.m === 'back') { a.turn++; a.m = 'show'; a.until = g.q + Math.max(2.4, 6 - a.turn * 0.5); a.call = Math.floor(r() * 6); const n = Math.max(2, 9 - a.turn), id = Array.from({ length: 36 }, (_, i) => [i, r()]).sort((x, y) => x[1] - y[1]).map((x) => x[0]); a.map = Array(36); id.forEach((k, i) => { a.map[k] = i < n ? a.call : (a.call + 1 + (i % 5)) % 6; }); }
    else if (a.m === 'show') { a.m = 'call'; a.until = g.q + Math.max(2.6, 5 - a.turn * 0.32); }
    else if (a.m === 'call') { a.m = 'drop'; a.until = g.q + 2.6; a.map.forEach((s, i) => { if (s !== a.call) g.gone[i] = 1; }); g.fxq.push(['drop6']); }
    else { a.m = 'back'; a.until = g.q + 1.2; g.gone.fill(0); }
  },
  keys(g, w, dt, r) {
    const a = g.a;
    for (const i of all(g)) {
      if (!runs(g, i) || g.st[i]) continue; const b = g.b[i], d = Math.hypot(b.x, b.z); b.sp = g.key1[i] ? 0.94 : 1; g.prog[i] = g.key1[i] ? 500 - d : 0;
      if (g.key1[i]) { if (d < 3) { const k = a.keys.find((q) => q.by === i + 1); if (k) a.keys.splice(a.keys.indexOf(k), 1); g.key1[i] = false; through(g, i); } continue; }
      const k = a.keys.find((q) => !q.by && q.from < g.q && Math.hypot(q.x - b.x, q.z - b.z) < 1.15 && b.y < 2); if (k && !b.stun) { if (g.alive[i]) k.by = i + 1; g.key1[i] = true; g.fxq.push(['key', i]); }
    }
    for (const o of a.guards) {
      const [tx, tz] = w.mid(o.to), dx = tx - o.x, dz = tz - o.z, l = Math.hypot(dx, dz), v = Math.min(5.5, 3.4 + g.q * 0.02) * dt;
      if (l > v) { o.x += (dx / l) * v; o.z += (dz / l) * v; o.d = Math.atan2(dx, dz); }
      else { o.x = tx; o.z = tz; const here = o.to, D = [1, w.N, -1, -w.N], ways = [0, 1, 2, 3].filter((d) => w.open[here][d] && Math.hypot(...w.mid(here + D[d])) > w.C * 1.6).map((d) => here + D[d]); const prey = all(g).filter((i) => g.alive[i] && !g.st[i] && far(g.b[i], o) < 13 && !w.blocked([o.x, 1.5, o.z], [g.b[i].x, 1.5, g.b[i].z])).sort((x, y) => far(g.b[x], o) - far(g.b[y], o))[0]; const go = prey != null ? [...ways].sort((x, y) => { const f = (k) => { const [X, Z] = w.mid(k); return Math.hypot(X - g.b[prey].x, Z - g.b[prey].z); }; return f(x) - f(y); })[0] : (ways.filter((k) => k !== o.was).sort(() => r() - 0.5)[0] ?? ways[0]); o.was = here; o.to = go ?? here; }
      for (const i of all(g)) if (g.alive[i] && !g.st[i] && far(g.b[i], o) < 1.2 && g.b[i].y < 2) again(g, i, w.start[i], 'caught');
    }
  },
  pull(g, w, dt, r) {
    const a = g.a, b = beats(g.q), n = Math.floor(b + 0.5);
    if (n > a.beat) {
      if (a.beat > 0) { const s = { 1: [0, 0], '-1': [0, 0] }; for (const i of inn(g)) { const real = !g.auto[i], h = real ? a.hit[i] ?? 0 : r() < 0.3 + g.skill[i] * 0.5 ? 1 : r() < 0.7 ? 0.55 : -0.2, k = real ? 3 : 1; s[a.team[i]][0] += h * k; s[a.team[i]][1] += k; if (h) g.fxq.push(['tug', i, h > 0.9 ? 2 : h > 0 ? 1 : 0]); } const q = (t) => (s[t][1] ? s[t][0] / s[t][1] : 0); a.v += (q(1) - q(-1)) * (1.5 + g.q * 0.05) + (r() - 0.5) * 0.35; }
      a.beat = n; a.hit = {};
    }
    a.off += a.v * dt * 1.5; a.v *= 1 - dt * 1.6; lineUp(g);
    if (Math.abs(a.off) >= 4.4 || g.q > w.len - 0.2) { const lost = a.off > 0 ? -1 : 1; for (const i of inn(g)) if (a.team[i] === lost) gone(g, i, 'over'); a.done = true; }
  },
  roof(g, w, dt, r) {
    const a = g.a, n = Math.floor(g.q < 9 ? 0 : g.q < 100 ? ((g.q - 9) / 91) * 54 : 54 + (g.q - 100) / 3.4);
    for (let k = 0; k < Math.min(n, a.order.length); k++) if (!g.gone[a.order[k]]) a.crack[a.order[k]] ??= g.q;
    crumble(g, w, 1.9);
    const left = inn(g);
    if (g.q > a.next && left.length) { a.next = g.q + 3.4 + r() * 3; const b = g.b[left[Math.floor(r() * left.length)]]; a.zap.push({ x: b.x + r() * 2 - 1, z: b.z + r() * 2 - 1, at: g.q + 1.7 }); }
    for (const z of a.zap.filter((q) => g.q >= q.at)) { g.fxq.push(['bolt', c(z.x), c(z.z)]); for (const i of left) { const b = g.b[i], d = Math.hypot(b.x - z.x, b.z - z.z); if (d < 2.7 && b.y > -1) hit(g, i, ((b.x - z.x) / (d || 1)) * 8, 6, ((b.z - z.z) / (d || 1)) * 8); } }
    a.zap = a.zap.filter((q) => g.q < q.at);
  },
};

// ---------------------------------------------------------------- the computer players
function move(g, w, dt, r) {
  const ids = all(g).filter((i) => g.auto[i] && runs(g, i) && g.st[i] !== 2), go = ids.map((i) => think(g, w, i, r, dt)), n = 4;
  for (let k = 1; k <= n; k++) { w.t = g.q - dt + (dt * k) / n; ids.forEach((i, j) => { step(g.b[i], { x: go[j].x, z: go[j].z, jump: go[j].jump && k === 1 }, dt / n, w); }); }
  const solid = all(g).filter((i) => g.alive[i] && g.st[i] !== 2);
  for (let x = 0; x < solid.length; x++) for (let y = x + 1; y < solid.length; y++) { const a = g.b[solid[x]], b = g.b[solid[y]], d = far(a, b); if (d > 0.7 || Math.abs(a.y - b.y) > 1.4) continue; const k = (0.7 - d) * 0.3, X = d ? (a.x - b.x) / d : 1, Z = d ? (a.z - b.z) / d : 0; if (g.auto[solid[x]]) { a.x += X * k; a.z += Z * k; } if (g.auto[solid[y]]) { b.x -= X * k; b.z -= Z * k; } }
  ids.forEach((i, j) => { if (Math.hypot(go[j].x, go[j].z) > 0.1) g.yaw[i] = Math.round((Math.atan2(go[j].x, go[j].z) / Math.PI / 2) * 64) & 63; });
}
const STAY = { x: 0, z: 0, jump: false };
function think(g, w, i, r, dt) {
  const b = g.b[i], m = g.mind[i], sk = g.skill[i], a = g.a, ground = b.on >= 0;
  if (b.stun > 0) return STAY;
  if (g.st[i] === 1) { if (!m.rest) m.rest = [b.x + r() * 6 - 3, b.z + (w.goal ? 1 + r() * 5 : r() * 6 - 3)]; const l = Math.hypot(m.rest[0] - b.x, m.rest[1] - b.z); const go = to(m.rest[0], m.rest[1], 0.5); return l < 0.5 || !firm(go.x, go.z, 0.8) ? { ...STAY, jump: ground && r() < 0.01 } : go; }
  function to(x, z, stop = 0.15, v = 1) { const dx = x - b.x, dz = z - b.z, l = Math.hypot(dx, dz); return l < stop ? { ...STAY } : { x: (dx / l) * v, z: (dz / l) * v, jump: false }; }
  function firm(x, z, d) { const u = w.under(b.x + x * d, b.y + 0.35, b.z + z * d, 0.12); return u && u[0] > b.y - 0.6 ? u : null; }
  const hops = (go) => { // jump over holes and onto low things on the way
    if (!ground || (!go.x && !go.z)) return go;
    if (!firm(go.x, go.z, 0.55)) go.jump = true;
    else for (const k of w.near(b.x + go.x * 0.8, b.z + go.z * 0.8)) { const s = w.s[k]; if (s.y > b.y + 0.42 && s.y < b.y + 1.42 && w.has(s) && w.gap(k, b.x + go.x * 0.8, b.z + go.z * 0.8)[0] < 0.2) go.jump = true; }
    return go;
  };
  const stuck = (go) => { // walk along a wall for a moment
    if (m.side > 0) { m.side -= dt; return { x: go.z * m.sg + go.x * 0.2, z: -go.x * m.sg + go.z * 0.2, jump: go.jump }; }
    m.still = Math.hypot(b.x - (m.px ?? 1e9), b.z - (m.pz ?? 1e9)) < 0.12 && (go.x || go.z) ? (m.still || 0) + dt : 0; m.px = b.x; m.pz = b.z; if (m.still > 0.25) { m.side = 0.4 + r() * 0.7; m.sg = r() < 0.5 ? -1 : 1; m.still = 0; } return go;
  };
  const push = (p) => { if (g.alive[i] && g.cool[i] < g.now && r() < p) { const [fx, fz] = face(g, i); if (inn(g).some((k) => { const o = g.b[k], d = far(o, b); return k !== i && d < 1.7 && Math.abs(o.y - b.y) < 1 && ((o.x - b.x) * fx + (o.z - b.z) * fz) / (d || 1) > 0.7; })) shove(g, i); } };
  switch (g.key) {
    case 'eye': {
      if (a.m === 'warn' || a.m === 'stop') { if (m.n !== a.n + (a.m === 'warn' ? 1 : 0)) { m.n = a.n + (a.m === 'warn' ? 1 : 0); m.halt = g.q + 0.15 + r() * (0.75 - sk * 0.4) + (r() < 0.06 * (1.3 - sk) ? 0.6 : 0); } if (g.q >= m.halt) return STAY; }
      else if (m.go !== a.n) { m.go = a.n; m.from = g.q + r() * 0.5; } if (a.m === 'go' && g.q < m.from) return STAY;
      m.lane ??= b.x + r() * 4 - 2; let x = Math.max(-19, Math.min(19, m.lane));
      for (const k of w.near(b.x, b.z + 1.2)) { const s = w.s[k]; if (s.cover && s.z > b.z - 0.3 && s.z - b.z < 3.2 && Math.abs(s.x - b.x) < s.w / 2 + 0.75) { x = s.x + (b.x > s.x ? 1 : -1) * (s.w / 2 + 1); if (Math.abs(x) > 20) x = s.x - Math.sign(x) * (s.w / 2 + 1); m.lane = x; } }
      const go = to(b.x + Math.max(-1.6, Math.min(1.6, x - b.x)), b.z + 1.5, 0, 0.86 + sk * 0.14); push(0.004); return hops(stuck(go));
    }
    case 'glass': {
      const here = w.s[b.on]; if (!ground) return m.to ? to(m.to[0], m.to[1], 0.3) : STAY;
      const row = w.rows.findIndex((z) => z > b.z + 1.8);
      if (row < 0) { m.to = [b.x * 0.8, w.goal + 4]; return hops(to(...m.to)); }
      if (here?.id >= 18 && here.id < 21) { m.to = [0, 38]; return hops(to(0, 38)); }
      const mine = here?.id != null ? here.id % 3 : null;
      if (mine == null && b.z < w.rows[row] - 3.6) { m.lane ??= Math.floor(r() * 3); return to((m.lane - 1) * 3.5 + r() - 0.5, w.rows[row] - 2.7, 0.3); }
      if (m.row !== row) { m.row = row; m.wait = g.q + r() * 0.5; m.pick = null; }
      const can = [0, 1, 2].filter((k) => !g.gone[row * 3 + k] && a.crack[row * 3 + k] == null && (mine == null || Math.abs(k - mine) < 2)), known = can.filter((k) => a.ok[row * 3 + k] != null && g.q - a.ok[row * 3 + k] > 0.4);
      if (m.pick == null || !can.includes(m.pick)) { if (known.length) { m.pick = known[Math.floor(r() * known.length)]; m.wait = Math.max(m.wait, g.q + 0.15 + r() * 0.4); } else { m.pick = can.length ? can[Math.floor(r() * can.length)] : null; m.wait = g.q + (can.length === 1 ? 0.3 : 0.8 + r() * 3.4); m.blind = true; } }
      if (m.blind && known.length && !known.includes(m.pick)) { m.pick = null; m.blind = false; }
      if (m.pick == null) { if (mine != null && !can.length) { const k = mine === 1 ? (r() < 0.5 ? 0 : 2) : 1; if (!g.gone[(row - 1) * 3 + k]) { m.to = [(k - 1) * 5, b.z]; return hops(to(...m.to)); } } return STAY; }
      if (g.q < m.wait) { push(0.01); return here?.id != null ? to(here.x, here.z + 0.4, 0.4, 0.5) : STAY; }
      m.to = [(m.pick - 1) * 5 + (r() - 0.5) * 0.6, w.rows[row] + 0.2]; return hops(to(...m.to));
    }
    case 'floor': {
      if (!ground) return m.to && b.y > m.y - 2 ? to(m.to[0], m.to[1], 0.4) : STAY;
      const here = w.s[b.on]; m.y = b.y;
      if (here?.id != null && (m.id === here.id || m.id == null || g.gone[m.id] || (m.at = (m.at || 0) + dt) > 2.2)) {
        m.at = 0; const near = w.s.filter((s) => s.y === here.y && s.id !== here.id && !g.gone[s.id]).map((s) => ({ s, d: Math.hypot(s.x - here.x, s.z - here.z), c: a.crack[s.id] != null })).filter((o) => o.d < 7);
        const pick = near.map((o) => ({ ...o, v: near.filter((q) => Math.hypot(q.s.x - o.s.x, q.s.z - o.s.z) < 3.6).length + (o.d < 3.6 ? 5 : 0) - (o.c ? 6 : 0) + (a.hp[o.s.id] ?? 4) * 1.2 + r() * (5 - sk * 3) })).sort((x, y) => y.v - x.v)[0]; m.id = pick?.s.id ?? null; m.to = pick ? [pick.s.x, pick.s.z] : null; if (g.q < 2.4) return STAY; m.lazy = g.q + 0.1 + r() * 0.9;
      }
      if (!m.to || g.q < (m.lazy || 0)) return STAY; push(0.006); return hops(to(...m.to, 0.2));
    }
    case 'shaft': {
      const way = w.ways[(m.way ??= i % 2)]; if (ground && b.on > 0) { for (const k of [0, 1]) { const q = w.ways[k].indexOf(b.on); if (q >= 0) { if (m.i !== q) { m.wait = g.q + r() * (0.9 - sk * 0.7) + (r() < 0.05 ? 0.8 : 0); m.off = (r() - 0.5) * (1.1 - sk * 0.6); } m.way = k; m.i = q; } } } else if (ground) m.i = -1;
      const next = m.i >= way.length - 1 ? null : w.s[way[(m.i ?? -1) + 1]]; if (!next && b.y > 38) return hops(to(0, 0, 3));
      if (!next) return STAY; const [x, , z] = at(next, g.q + 0.25), d = Math.hypot(x - b.x, z - b.z);
      if (ground && g.q < (m.wait || 0)) return STAY;
      const go = to(x, z, 0.25); if (ground && m.i >= 0 && !firm(go.x, go.z, 0.5)) { if (d > 4.5) return STAY; go.jump = true; const q = 1 + (m.off || 0) * 0.12; go.x *= q; go.z *= q; } else if (ground && m.i < 0 && d < 2.6) go.jump = true; push(0.005); return go;
    }
    case 'mark': {
      const it = a.it.includes(i), foes = inn(g).filter((k) => k !== i && a.it.includes(k) !== it), near = foes.map((k) => [k, far(g.b[k], b) + Math.abs(g.b[k].y - b.y) * 1.5]).sort((x, y) => x[1] - y[1])[0];
      if (it && near) { if (!m.prey || g.q > m.look || !foes.includes(m.prey)) { m.prey = foes.length > 1 && r() < 0.3 ? foes[Math.floor(r() * foes.length)] : near[0]; m.look = g.q + 2 + r() * 2; } const o = g.b[near[1] < 4 ? near[0] : m.prey], q = to(o.x, o.z, 0.1, 0.84 + sk * 0.14); return hops(stuck(q)); }
      if (!it && a.on && near && near[1] < 5 + sk * 6) { const o = g.b[near[0]], l = far(o, b) || 1; let x = (b.x - o.x) / l, z = (b.z - o.z) / l; const e = 18; if (Math.abs(b.x) > e) { x = -Math.sign(b.x) * 0.8; z += Math.sign(z || 1) * 0.8; } if (Math.abs(b.z) > e) { z = -Math.sign(b.z) * 0.8; x += Math.sign(x || 1) * 0.8; } push(0.03); return hops(stuck(to(b.x + x * 5, b.z + z * 5))); }
      if (!m.goal || Math.hypot(m.goal[0] - b.x, m.goal[1] - b.z) < 1.5 || g.q > m.long) { m.goal = [r() * 44 - 22, r() * 44 - 22]; m.long = g.q + 7; } return hops(stuck(to(...m.goal, 0.2, 0.7)));
    }
    case 'sweep': {
      const edge = a.r3 ? 5.4 : a.r4 ? 8 : 10.8, d = Math.hypot(b.x, b.z) || 1; m.rad ??= 4 + r() * 6; const want = Math.min(m.rad, edge - 1); let go = Math.abs(d - want) > 0.8 ? { x: (b.x / d) * Math.sign(want - d) * 0.6, z: (b.z / d) * Math.sign(want - d) * 0.6, jump: false } : { ...STAY };
      arms(g.q).forEach((o, k) => { const th = Math.atan2(b.z, b.x), v = o.w; let q = (th - o.a) * Math.sign(v); q = ((q % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); const t = q / Math.abs(v); if (t < 0.4 && t > 0.06 && m['s' + k] !== Math.floor(g.q * 1.5)) { if (ground) { m['s' + k] = Math.floor(g.q * 1.5); if (t > 0.38 || r() > 0.004 + (1 - sk) * 0.03 + g.q * 0.0006) { m.jump = g.q + Math.max(0, t - 0.27 + (r() - 0.5) * 0.08); } } } });
      if (m.jump && g.q >= m.jump) { m.jump = 0; go.jump = true; } push(0.004); return go;
    }
    case 'signs': {
      if (a.m === 'call') { if (m.turn !== a.turn) { m.turn = a.turn; const know = r() < 0.955 + sk * 0.04 - a.turn * 0.012, ok = w.s.filter((s) => (know ? a.map[s.id] === a.call : true)).map((s) => [s, Math.hypot(s.x - b.x, s.z - b.z) * (0.75 + r() * 0.5)]).sort((x, y) => x[1] - y[1])[0]?.[0]; m.to = ok && [ok.x + r() * 2.4 - 1.2, ok.z + r() * 2.4 - 1.2]; m.go = g.q + 0.25 + r() * (1.1 - sk * 0.7); } if (g.q < m.go || !m.to) return STAY; push(0.002); return to(...m.to, 0.3); }
      if (a.m === 'drop') { push(0.003); return STAY; }
      if (!m.goal || r() < 0.01) m.goal = [r() * 18 - 9, r() * 18 - 9]; return to(...m.goal, 0.6, 0.45);
    }
    case 'keys': {
      const here = w.cell(b.x, b.z);
      if (g.key1[i]) m.tgt = Math.floor((w.N * w.N) / 2); else if (m.tgt == null || here === m.tgt || g.q > (m.long || 0)) { const free = a.keys.filter((k) => !k.by).map((k) => [k, Math.hypot(k.x - b.x, k.z - b.z) * (0.6 + r() * 1.1)]).sort((x, y) => x[1] - y[1]); m.tgt = free.length && (free[0][1] < 9 || r() < 0.35 + sk * 0.3) ? w.cell(free[0][0].x, free[0][0].z) : Math.floor(r() * w.N * w.N); m.long = g.q + 14; m.path = null; }
      if (!m.path || m.for !== m.tgt || !m.path.length || g.q > m.slow) { m.for = m.tgt; m.path = route(w, here, m.tgt); m.slow = g.q + 4; }
      while (m.path.length && Math.hypot(w.mid(m.path[0])[0] - b.x, w.mid(m.path[0])[1] - b.z) < 0.9) { m.path.shift(); m.slow = g.q + 4; }
      if (!m.path.length) { const k = a.keys.find((q) => !q.by && Math.hypot(q.x - b.x, q.z - b.z) < 4); if (k && !g.key1[i]) return to(k.x, k.z); if (g.key1[i]) return hops(to(0, 0)); m.tgt = null; return STAY; }
      const [x, z] = w.mid(m.path[0]); push(0.02); return hops(stuck(to(x + ((i % 5) - 2) * 0.25, z + ((i % 3) - 1) * 0.3, 0.1, 0.8 + sk * 0.18)));
    }
    case 'roof': {
      const bad = (s) => g.gone[s.id] || a.crack[s.id] != null, safe = w.s.filter((s) => !bad(s)), here = w.s[b.on];
      const zap = a.zap.find((z) => Math.hypot(z.x - b.x, z.z - b.z) < 3.2 && z.at - g.q < 0.3 + sk); if (zap) { const l = Math.hypot(b.x - zap.x, b.z - zap.z) || 1; const go = { x: (b.x - zap.x) / l, z: (b.z - zap.z) / l, jump: false }; if (firm(go.x, go.z, 1.2)) return go; }
      if (!safe.length) return STAY;
      if (!ground || !here || bad(here) || g.q > (m.long || 0) || !m.id || g.gone[m.id - 1]) { const s = safe.map((q) => [q, Math.hypot(q.x - b.x, q.z - b.z) + q.ring * (0.6 + sk) + r() * 3]).sort((x, y) => x[1] - y[1])[0][0]; if (ground || !m.id) { m.id = s.id + 1; m.to = [s.x + r() - 0.5, s.z + r() - 0.5]; m.long = g.q + 1.5 + r() * 2; } if (!ground) return m.to ? to(...m.to, 0.3) : STAY; if (here && bad(here)) return hops(to(...m.to, 0.2)); }
      const foe = inn(g).filter((k) => k !== i).map((k) => [k, far(g.b[k], b)]).sort((x, y) => x[1] - y[1])[0];
      if (foe && foe[1] < 4.5 && g.cool[i] < g.now && r() < 0.35 + sk * 0.3 && !g.opts.soft) { const o = g.b[foe[0]], go = to(o.x, o.z, 0.1); if (firm(go.x, go.z, 0.9)) { push(0.09 + sk * 0.12); return go; } }
      return hops(to(...m.to, 0.5, 0.8));
    }
    default: return STAY;
  }
}
function route(w, from, to) { // the shortest way through the maze
  const D = [1, w.N, -1, -w.N], prev = new Map([[from, -1]]), list = [from]; for (const k of list) { if (k === to) break; for (let d = 0; d < 4; d++) if (w.open[k][d] && !prev.has(k + D[d])) { prev.set(k + D[d], k); list.push(k + D[d]); } }
  const out = []; for (let k = to; k !== -1 && k !== from && k != null; k = prev.get(k)) out.unshift(k); return out;
}
