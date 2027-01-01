// No Respawn: rounds with one life in a 3D city, alone or in teams, up to 12. The phones move their own player and say what they hit;
// the server checks it. Storm, shells, health, rounds and the computer players are decided here.
import { HALF, PLACES, STARTS, M, use as onto } from '../../public/js/respawn/map.js';
import { World, step, body, tall, eye, meets, fly, way, barrier, arm, ACE, BOOST, SIGHT, uses, health, have, weaker, dice, stormAt, LASTS, GUNS, TOOLS, CARDS, RUN } from '../../public/js/respawn/play.js';
import * as bots from './respawnbots.js';

export const min = 1, max = 12, phased = true, live = true, crowd = true, fill = 1, pace = 50, aces = true; // aces: the seats in g.ace have a head start, see BOOST in play.js
export const times = [4, 6, 8, 10, 12], timeName = 'Players';
export const modes = {
  classic: { name: 'Team elimination', about: 'Two teams. The first one to win five rounds, about 10 minutes', opts: { teams: 2, need: 5 } },
  quick: { name: 'Short match', about: 'Two teams, first to three rounds, about 6 minutes', opts: { teams: 2, need: 3 } },
  last: { name: 'Last one standing', about: 'Everybody alone. Four rounds, each in another part of the map, the last one in all of it', opts: { solo: true, rounds: 4 } },
  squads: { name: 'Squads', about: 'Teams of three. Three rounds, each in another part of the map, the last one in all of it', opts: { squad: 3, rounds: 3 } },
  duel: { name: 'Winner stays', about: 'One against one while the others watch. First to five wins', opts: { duel: true, need: 5, time: 2 } },
};
// How good a computer player is. The last one is better than any human being.
export const levels = [
  ['Easy', 'Slow, and they often miss. Good for a first try'],
  ['Normal', 'About as good as most people'],
  ['Hard', 'Quick and exact, for people who play a lot'],
  ['Unbeatable', 'Faster than any human. They react in a tenth of a second, hear your steps and hardly ever miss'],
];
export const rules = {
  plain: ['No cards', 'Everybody stays the same for the whole match'],
  same: ['Same weapon for all', 'Every round everybody gets the same one, drawn by lot'],
};
export const choices = { map: { name: 'Map', list: [0, 1], say: ['Meme park', 'Old city'] } };
const NAMES = ['Rey', 'Mika', 'Tano', 'Ira', 'Ivo', 'Nila', 'Oren', 'Juno', 'Kian', 'Sable', 'Dara', 'Enzo', 'Rhea', 'Taj', 'Lior', 'Vesh'];
const BOARD = 8000, LOAD = 45000, LOOK = 5000, PICK = 15000, READY = 3600, AFTER = 6200, CROWN = 9000, HELP = 3, BACK = 1.2, SAFE = 2.5; // SAFE: seconds in which nothing can finish somebody who has just gone down
const fail = (t) => { throw new Error(t); };
export const all = (g) => g.team.map((_, i) => i), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const foes = (g, i, j) => i !== j && g.team[i] !== g.team[j], inn = (g, i) => g.st[i] === 0 || g.st[i] === 1, stands = (g, i) => g.st[i] === 0;
// A head start: the parts of it that are on. It rests while the computer plays for somebody who has gone. g.kit: who has switched something off,
// g.robot: who lets the computer play for them. That one plays like an Unbeatable computer player and knows where the others are, without any other part of the head start.
// g.plain: whose head start rests. That one plays like everybody else and only sees where the others are.
const FULL = BOOST.map((q) => q.k), kit = (g, i) => (!g.ace?.includes(i) ? null : g.plain?.[i] || g.robot?.[i] ? SIGHT : g.kit?.[i] || FULL); export const robot = (g, i) => !!g.robot?.[i] && !!kit(g, i), boost = (g, i) => (g.auto[i] && !robot(g, i) ? null : kit(g, i)), has = (g, i, k) => !!boost(g, i)?.includes(k);
export const held = (g, i) => arm(g.gun[i], g.cards[i], boost(g, i)); // the weapon in somebody's hands
const rises = (g, i) => g.st[i] === 1 && !!g.alone?.[i] && has(g, i, 'rise'); // down is down: only who had that part on before they fell gets up alone, switching while they lie there changes nothing
const stays = (g, i) => stands(g, i) || rises(g, i); // on their feet, or soon again
const worlds = new WeakMap();
const here = (g) => onto(g.map); // every match says first on which map it is. One from before an update is in the city
export const world = (g) => { here(g); let w = worlds.get(g); if (!w) { w = new World(); worlds.set(g, w); } w.walls = g.walls; w.smoke = g.smoke; return w; };

// How many play when n people are there and the host wants this many: two even teams, squads of three, or everybody alone.
export function size(n, opts, want) {
  if (opts.duel) return Math.max(2, n, want || 2);
  if (opts.squad) return Math.max(9, Math.ceil(Math.max(n, want || 12) / opts.squad) * opts.squad);
  return opts.solo ? Math.max(6, n, want || 12) : Math.max(2, 2 * Math.ceil(Math.max(n, want || 10) / 2));
}
// The sides somebody can choose in the lobby: two teams of any size, or whole squads. Nothing to choose when everybody is alone.
export const teams = (opts, N) => (opts.solo || opts.duel ? null : opts.squad ? { k: N / opts.squad, each: opts.squad } : { k: 2 });
setTimeout(() => { onto('park'); bots.warm(); }, 1500).unref(); // once, soon after the start, and on the side: nobody's game has to wait for it
// sides: which side everybody plays for, cpu: how good the computer players of each side are. Without them people are spread by lot.
export function create(n, { sides, cpu, ...opts }, rnd) {
  const map = opts.map ? 'city' : 'park'; onto(map); bots.warm();
  const N = sides ? n + cpu.flat().length : size(n, opts, opts.talk), r = () => rnd(1e6) / 1e6;
  const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }, ids = Array.from({ length: N }, (_, i) => i);
  // Real people are spread over the teams first, computer players fill the rest.
  const K = opts.solo || opts.duel ? N : sides ? cpu.length : opts.squad ? N / opts.squad : 2; let team = Array(N);
  if (sides) team = [...sides, ...cpu.flatMap((l, t) => l.map(() => t))]; else [...mix(ids.slice(0, n)), ...ids.slice(n)].forEach((i, k) => { team[i] = K === N ? i : k % K; });
  const lvl = ids.map((i) => (i < n ? 1 : cpu?.flat()[i - n] ?? 1)); // the computer also plays for somebody who has gone, as well as most people do
  const g = { n, N, K, map, opts, team, names: [], bots: mix(NAMES), r: -1, of: opts.rounds || opts.need * 2 - 1, places: route(mix), place: null, zone: null, been: [], flip: 0, seed: rnd(1e9), now: 0, q: 0, phase: 'board', until: BOARD, in: [], storm: null, score: Array(K).fill(0),
    b: ids.map(() => body(0, 0, 0)), yaw: ids.map(() => 0), pitch: ids.map(() => 0), warp: ids.map(() => 1), auto: ids.map((i) => i >= n), st: ids.map(() => 2), hp: ids.map(() => 100), hurt: ids.map(() => -9), flag: ids.map(() => 0),
    gun: ids.map(() => rnd(GUNS.length)), tool: ids.map(() => rnd(TOOLS.length)), cards: ids.map(() => []), offer: ids.map(() => null), took: ids.map(() => false), mag: ids.map(() => 0), load: ids.map(() => 0), heat: ids.map(() => 0), uses: ids.map(() => 0), wait: ids.map(() => 0), heal: ids.map(() => 0), rush: ids.map(() => 0), help: ids.map(() => null), life: ids.map(() => 0), by: ids.map(() => ({})), room: ids.map(() => 3), rise: ids.map(() => 3), hist: ids.map(() => []),
    lvl, skill: ids.map((i) => [0, 0.25, 0.5, 0.75][lvl[i]] + r() * [0.5, 0.5, 0.5, 0.25][lvl[i]]), mind: ids.map(() => ({})), walls: [], smoke: [], shells: [], box: [], serial: 1, fx: [], fxq: [], rdy: [], over: false, winner: null, won: null, when: ids.map(() => 0), queue: opts.duel ? mix(ids) : null, pair: null,
    stat: ids.map(() => ({ out: 0, down: 0, dmg: 0, help: 0, up: 0, died: 0, head: 0, pts: 0, wins: 0 })), round: ids.map(() => 0), last: null, order: [], log: [], notes: [] };
  if (wide(g)) g.zone = zone(g, r); return g;
}
// The places of a match: it opens at one of the great ones, then old town and new town take turns.
function route(mix) { if (M.k !== 'city') return [PLACES[0].k, ...mix(PLACES.slice(1).map((p) => p.k))]; const first = mix(['well', 'station', 'fort', 'palace', 'fair'])[0], rest = PLACES.filter((p) => p.k !== first), old = mix(rest.filter((p) => Math.max(Math.abs(p.x), Math.abs(p.z)) < 90).map((p) => p.k)), out = mix(rest.filter((p) => Math.max(Math.abs(p.x), Math.abs(p.z)) >= 90).map((p) => p.k)), l = [first]; let o = first === 'well'; while (old.length || out.length) { const from = (o && out.length) || !old.length ? out : old; l.push(from.pop()); o = from === old; } return l; }
// Everybody alone, and squads: every round in another part of the city, as big as the crowd needs. The last round takes all of it.
export const wide = (g) => !!(g.opts.solo || g.opts.squad); const ALL = () => ({ x: 0, z: 0, r: M.all, k: 'city' }); // k: all of it, whichever map it is
function zone(g, r) {
  if (g.r + 2 >= g.of) return ALL(); const R = Math.round(Math.min(132, 78 + 4.5 * g.N) * (M.k === 'city' ? 1 : 0.62)), m = HALF - R * 0.78, free = PLACES.filter((p) => !g.been.includes(p.k)); let best = null, d0 = -1;
  for (let k = 0; k < 5; k++) { const p = free[Math.floor(r() * free.length)], d = Math.min(200, ...g.been.map((q) => { const o = PLACES.find((e) => e.k === q); return Math.hypot(o.x - p.x, o.z - p.z); })) + r(); if (d > d0) { d0 = d; best = p; } }
  const at = (v) => Math.round(Math.max(-m, Math.min(m, v + (r() - 0.5) * 30))); return { x: at(best.x), z: at(best.z), r: R, k: best.k };
}
export const nameOf = (g, i) => (i < g.n ? g.names[i] : g.bots[(i - g.n) % g.bots.length]);
const placeOf = (g) => PLACES.find((p) => p.k === g.place) || null;

// ---------------------------------------------------------------- what the phones see
const c = (n) => Math.round(n * 50), a8 = (a) => Math.round((a / (Math.PI * 2)) * 256) & 255;
export function snap(g, s) {
  const p = [], on = ['ready', 'play', 'after', 'crown'].includes(g.phase);
  if (on) for (const i of all(g)) { if (i === s || g.st[i] === 2) continue; const b = g.b[i]; p.push(i, c(b.x), c(b.y), c(b.z), a8(g.yaw[i]), Math.round(g.pitch[i] * 60), g.flag[i] | (g.st[i] === 1 ? 64 : 0) | (g.load[i] > g.q ? 16 : 0), s < 0 || g.team[i] === g.team[s] || g.st[s] === 2 || has(g, s, 'eyes') ? Math.ceil(g.hp[i]) : -1); }
  const b = s >= 0 ? g.b[s] : null;
  return { t: 'w', r: g.r, q: Math.round(g.q * 1000), p, e: g.fx, sh: g.shells.map((o) => [o.id, o.k, c(o.x), c(o.y), c(o.z), o.s]), me: b && [c(b.x), c(b.y), c(b.z), g.warp[s], a8(g.yaw[s]), Math.ceil(g.hp[s]), g.st[s], g.mag[s], g.uses[s], Math.max(0, Math.round((g.wait[s] - g.q) * 10)), g.st[s] === 1 ? Math.round(((rises(g, s) ? lies(g, s) + ACE.rise : g.life[s]) - g.q) * 10) : 0, helped(g, s)] };
}
const helped = (g, s) => { for (const i of all(g)) if (g.help[i]?.to === s) return Math.round((g.help[i].t / (HELP * (have(g.cards[i], 'medic') ? 0.5 : 1))) * 100); return g.help[s] ? Math.round((g.help[s].t / (HELP * (have(g.cards[s], 'medic') ? 0.5 : 1))) * 100) : 0; };
export function view(g, you) {
  here(g); return { you, map: g.map || 'city', ace: kit(g, you) || undefined, robot: robot(g, you) || undefined, plain: (!!kit(g, you) && !!g.plain?.[you]) || undefined, n: g.n, N: g.N, K: g.K, opts: g.opts, phase: g.phase, left: Math.max(0, Math.round(g.until - g.now)), r: g.r, of: g.of, team: g.team, names: all(g).map((i) => nameOf(g, i)), place: g.place, next: nextPlace(g), zone: g.zone || (wide(g) ? ALL() : null), storm: g.storm, score: g.score, st: g.st, gun: g.gun, tool: g.tool, cards: g.deck ? g.cards.map((l, i) => (i !== you && g.deck[i] ? ['thick', 'soft'] : l)) : g.cards, offer: you >= 0 ? g.offer[you] : null, took: you >= 0 && g.took[you],
    rdy: g.rdy, late: late(g), walls: g.walls.map((w) => [w.id, w.x, w.y0, w.z, w.a, w.hp]), smoke: g.smoke.map((s) => [s.x, s.y, s.z, s.r, Math.round((s.until - g.q) * 10) / 10]), box: (g.box || []).filter((q) => q.up).map((q) => [q.n, q.at, q.x, q.y, q.z, q.got]), pair: g.pair, queue: g.queue, stat: g.stat, last: g.last, over: g.over, winner: g.winner, won: g.won, order: g.order, log: g.log };
}
const nextPlace = (g) => (wide(g) ? 'city' : g.places[(g.phase === 'board' || g.phase === 'pick' ? g.r + 1 : g.r) % g.places.length]);
export const seen = (e) => e;
export const span = () => 0;
export const ready = () => false;
export const forced = () => null;
export const bot = () => null;
export function result(g) { // the best first; when a computer player wins, the first place stays empty
  const people = all(g).filter((i) => i < g.n);
  if (g.K === 2 && !g.opts.duel) { const w = g.winner, a = people.filter((i) => g.team[i] === w), b = people.filter((i) => g.team[i] !== w); return b.length ? [a, b] : [a]; }
  if (g.opts.squad) { const t = g.order.map((k) => people.filter((i) => g.team[i] === k)); return [t[0], ...t.slice(1).filter((l) => l.length)]; }
  const o = g.order.filter((i) => i < g.n).map((i) => [i]); return g.winner < g.n ? o : [[], ...o];
}

// ---------------------------------------------------------------- what the players do
export const speed = (g, i) => held(g, i).move * (g.rush[i] > g.q ? 1.25 : 1) * (g.st[i] === 1 ? 0.24 : 1);
// Fifteen to twenty times a second a phone says where its player is, where it looks and what it shot at.
export function walk(g, s, x, y, d, go, m = {}) {
  const { z } = m; if (g.phase !== 'play' || g.st[s] === 2 || m.r !== g.r || robot(g, s)) return true;
  if (![x, y, z, d, m.p].every(Number.isFinite)) return false;
  g.yaw[s] = d; g.pitch[s] = Math.max(-1.5, Math.min(1.5, m.p));
  if (m.w === g.warp[s]) {
    const b = g.b[s], l = Math.hypot(x - b.x, z - b.z), up = y - b.y;
    if (l > g.room[s] + 0.5 || up > g.rise[s] + 0.4 || y < -14 || y > 24) return false;
    if (l > 0.02 && !world(g).open([b.x, b.y + 1, b.z], [x, y + 1, z]) && !world(g).open([b.x, b.y + 1.6, b.z], [x, y + 1.6, z])) return false; // straight through a wall
    g.room[s] -= l; if (up > 0) g.rise[s] -= up;
    const k = m.k | 0; b.x = x; b.y = y; b.z = z; b.low = k & 2 || k & 4 ? 1 : 0; g.flag[s] = k & 47;
  }
  if (m.l) reload(g, s);
  if (Array.isArray(m.f)) for (const f of m.f.slice(0, 6)) if (Array.isArray(f)) shot(g, s, f);
  if (Array.isArray(m.u)) use(g, s, m.u);
  const h = Number.isInteger(m.h) ? m.h : -1; if (h >= 0 && h < g.N) { if (g.help[s]?.to !== h) g.help[s] = { to: h, t: 0 }; g.help[s].at = g.q; } else g.help[s] = null;
  return true;
}
// The first round waits for phones that are still loading the city, but not forever.
const late = (g) => (g.phase === 'board' ? all(g).filter((i) => i < g.n && !g.auto[i] && !g.in?.includes(i) && !g.rdy.includes(i)) : []);
export function act(g, s, m) {
  if (m.a === 'in') { g.in ||= []; if (g.in.includes(s)) return []; g.in.push(s); if (g.phase === 'board') g.until = Math.max(g.until, g.now + LOOK); return [{ e: 'rdy' }]; }
  if (m.a === 'auto' && kit(g, s) && !!m.v !== robot(g, s)) { (g.robot ||= {})[s] = !!m.v; dress(g, s); return [{ e: 'pick' }]; }
  if (m.a === 'plain' && kit(g, s) && !!m.v !== !!g.plain?.[s]) { (g.plain ||= {})[s] = !!m.v; dress(g, s); return [{ e: 'pick' }]; }
  if (m.a === 'kit' && kit(g, s) && Array.isArray(m.c)) { const on = FULL.filter((k) => m.c.includes(k) || SIGHT.includes(k)); if (on.join() === (g.kit?.[s] || FULL).join()) return []; (g.kit ||= {})[s] = on; dress(g, s); return [{ e: 'pick' }]; }
  if (g.phase === 'play' && has(g, s, 'bag') && stands(g, s) && Number.isInteger(m.c)) { // another weapon or tool out of the bag, in the middle of a round
    if (m.a === 'gun' && GUNS[m.c] && m.c !== g.gun[s] && !g.opts.same) { g.gun[s] = m.c; g.mag[s] = held(g, s).mag; g.load[s] = 0; g.heat[s] = Math.min(g.heat[s], 1); return [{ e: 'pick' }]; }
    if (m.a === 'tool' && TOOLS[m.c] && m.c !== g.tool[s]) { g.tool[s] = m.c; g.uses[s] = uses(m.c, g.cards[s], boost(g, s)).n; g.wait[s] = Math.max(g.wait[s], g.q + 0.3); return [{ e: 'pick' }]; }
  }
  if (g.phase !== 'pick' && g.phase !== 'board') return [];
  if (m.a === 'gun' && Number.isInteger(m.c) && GUNS[m.c] && !g.opts.same) { g.gun[s] = m.c; return [{ e: 'pick' }]; }
  if (m.a === 'tool' && Number.isInteger(m.c) && TOOLS[m.c]) { g.tool[s] = m.c; return [{ e: 'pick' }]; }
  if (m.a === 'card' && g.phase === 'pick' && g.offer[s] && !g.took[s] && g.offer[s][m.c]) { take(g, s, m.c); return [{ e: 'pick' }]; }
  if (m.a === 'ready' && !g.rdy.includes(s)) { g.rdy.push(s); return [{ e: 'rdy' }]; }
  return [];
}
const take = (g, s, k) => { g.cards[s].push(g.offer[s][k]); g.took[s] = true; };
export function reload(g, s) { const a = held(g, s); if (g.load[s] > g.q || g.mag[s] >= a.mag || g.st[s] !== 0) return; g.load[s] = g.q + a.load * 0.94; g.full ||= {}; g.full[s] = true; if (g.auto[s]) g.fxq.push(['load', s]); }
// One shot from a phone: [when it saw the others, yaw, pitch, then for each hit: who, head or not, how many pellets].
function shot(g, s, f) {
  if (g.st[s] !== 0 || g.phase !== 'play') return; const a = held(g, s); if (g.heat[s] < 1 || g.load[s] > g.q || g.mag[s] <= 0) return;
  const [t, yaw, pitch] = f; if (![t, yaw, pitch].every(Number.isFinite) || Math.abs(pitch) > 1.57) return;
  const quiet = has(g, s, 'ghost'); g.heat[s]--; if (!a.free) g.mag[s]--; if (!quiet) (g.bang ||= [])[s] = g.q; g.fxq.push(['s', s, Math.round(yaw * 1000), Math.round(pitch * 1000), ...(quiet ? [1] : [])]);
  if (a.shell) return shell(g, s, 'boom', yaw, pitch, a.shell.v);
  const b = g.b[s], w = world(g), o = [b.x, eye(b), b.z], at = Math.max(g.q - 0.6, Math.min(g.q, t / 1000)); let left = a.pellets || 1;
  for (let k = 3; k + 2 < f.length && k < 3 + 3 * 8; k += 3) {
    const j = f[k], n = Math.min(left, Math.max(1, f[k + 2] | 0)); if (!Number.isInteger(j) || left <= 0) continue; left -= n;
    if (j < 0) { const wl = g.walls.find((q) => q.id === -j); if (wl && Math.hypot(wl.x - b.x, wl.z - b.z) < 90) crack(g, wl, a.dmg * n); continue; }
    if (j >= g.N || !foes(g, s, j) || !inn(g, j)) continue;
    const p = then(g, j, at), dir = way(yaw, pitch), px = p.x - o[0], pz = p.z - o[2], q = Math.hypot(px, pz) || 1, side = Math.abs(px * dir[2] - pz * dir[0]) / Math.hypot(dir[0], dir[2]); if (px * dir[0] + pz * dir[2] < -0.5 || side > 1.3 + q * 0.09) continue;
    const top = [p.x, p.y + tall(p) - 0.2, p.z], mid = [p.x, p.y + 0.8, p.z]; if (!w.open(o, top) && !w.open(o, mid)) { const u = [o[0] + dir[2] * -0.55, o[1], o[2] + dir[0] * 0.55]; if (!w.open(u, top) && !w.open(u, mid)) continue; } // the camera stands a little beside the head
    const d = Math.hypot(px, top[1] - o[1], pz), head = f[k + 1] === 1; harm(g, j, a.dmg * n * (head ? a.head : 1) * weaker(a, d), s, { head, gun: g.gun[s] });
  }
}
// Where somebody was a moment ago, as the one who shot saw it.
function then(g, j, t) { const h = g.hist[j]; for (let i = h.length - 1; i > 0; i--) if (h[i - 1][0] <= t) { const a = h[i - 1], b = h[i], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0] || 1))); return { x: a[1] + (b[1] - a[1]) * k, y: a[2] + (b[2] - a[2]) * k, z: a[3] + (b[3] - a[3]) * k, low: b[4] }; } const b = g.b[j]; return h[0] ? { x: h[0][1], y: h[0][2], z: h[0][3], low: h[0][4] } : b; }
function shell(g, s, k, yaw, pitch, v) { const b = g.b[s], d = way(yaw, pitch), y = eye(b) - 0.12; g.shells.push({ id: g.serial++, k, s, x: b.x + d[0] * 0.5, y: y + d[1] * 0.5, z: b.z + d[2] * 0.5, vx: d[0] * v, vy: d[1] * v + (k === 'boom' ? 0.6 : 2.6), vz: d[2] * v, t: 0 }); }
function crack(g, w, d) { w.hp -= d; if (w.hp <= 0) { g.walls = g.walls.filter((q) => q !== w); g.fxq.push(['gone', w.id]); } }
// Tools. u: [yaw, pitch, and for the hook where it holds].
export function use(g, s, u) {
  if (g.st[s] !== 0 || g.wait[s] > g.q || g.uses[s] <= 0 || !u.slice(0, 2).every(Number.isFinite)) return false;
  const t = TOOLS[g.tool[s]], b = g.b[s], [yaw, pitch] = u, w = world(g);
  if (t.k === 'med') { if (g.hp[s] >= health(g.cards[s]) - 2) return false; g.heal[s] = 70; }
  if (t.k === 'hook') { const p = u.slice(2, 5); if (p.length < 3 || !p.every(Number.isFinite)) return false; const d = Math.hypot(p[0] - b.x, p[1] - b.y, p[2] - b.z); if (d > 30) return false; g.room[s] += d + 8; g.rise[s] += Math.max(0, p[1] - b.y) + 6; g.loose[s] = g.q + 1.8; g.fxq.push(['hook', s, c(p[0]), c(p[1]), c(p[2])]); if (g.auto[s]) b.hook = { x: p[0], y: p[1], z: p[2], t: 1.5 }; }
  if (t.k === 'dash') { g.room[s] += 9; g.loose[s] = g.q + 0.6; g.fxq.push(['dash', s]); if (g.auto[s]) { b.vx = Math.sin(yaw) * 17; b.vz = Math.cos(yaw) * 17; b.push = 0.2; } }
  if (t.k === 'frag' || t.k === 'smoke') { shell(g, s, t.k, yaw, pitch, 17); g.fxq.push(['toss', s]); }
  if (t.k === 'wall') { const x = b.x + Math.sin(yaw) * 1.5, z = b.z + Math.cos(yaw) * 1.5, f = w.floor(x, b.y, z, 0.7) || { y: b.y }; const q = barrier(x, f.y - 0.02, z, yaw, g.serial++); q.until = g.q + 30; g.walls.push(q); g.fxq.push(['wall', q.id, x, q.y0, z, yaw]); }
  if (t.k === 'scout') { const l = all(g).filter((i) => foes(g, s, i) && inn(g, i) && far(g.b[i], b) < 36 && !has(g, i, 'ghost')); g.fxq.push(['scout', s, l]); for (const i of all(g)) if (g.auto[i] && !foes(g, s, i)) for (const j of l) bots.told(g, i, j); }
  const n = uses(g.tool[s], g.cards[s], boost(g, s)); if (n.n < 50) g.uses[s]--; g.wait[s] = g.q + n.wait * 0.96; if (t.k === 'med') g.fxq.push(['med', s]); return true;
}

// ---------------------------------------------------------------- health
export function harm(g, j, d, s = -1, { head = false, gun = -1, why = 'shot' } = {}) {
  if (g.phase !== 'play' || !inn(g, j) || d <= 0) return; const b = g.b[j]; g.hurt[j] = g.q; if (s === j) d *= 0.5; if (has(g, j, 'skin')) d *= ACE.hurt;
  if (g.st[j] === 1) { if (rises(g, j) || g.q - lies(g, j) < SAFE) return; g.life[j] -= d * 0.2; if (s >= 0) g.fxq.push(['h', s, j, Math.round(d), head ? 1 : 0]); if (g.life[j] <= g.q) out(g, j, s, { head, gun, why }); return; }
  const real = Math.min(d, g.hp[j]); g.hp[j] -= d; g.heal[j] = 0;
  if (s >= 0 && s !== j) { g.stat[s].dmg += real; if (head) g.stat[s].head++; g.by[j][s] = (g.by[j][s] || 0) + real; g.fxq.push(['h', s, j, Math.round(d), head ? 1 : 0]); if (g.auto[j]) bots.felt(g, j, s); }
  else if (s < 0 || s === j) g.fxq.push(['ouch', j, Math.round(d)]);
  if (g.hp[j] > 0) return;
  const mates = all(g).some((i) => i !== j && g.team[i] === g.team[j] && stays(g, i));
  if (!mates && !has(g, j, 'rise')) return out(g, j, s, { head, gun, why });
  g.st[j] = 1; g.hp[j] = 0; g.life[j] = g.q + LASTS; (g.fell ||= [])[j] = g.q; (g.alone ||= {})[j] = has(g, j, 'rise'); g.warp[j]++; g.help[j] = null; if (s >= 0 && s !== j) { g.stat[s].down++; reward(g, s); } g.fxq.push(['down', j, s, gun, head ? 1 : 0]); g.mind[j] = {}; b.hook = null;
}
export const lies = (g, j) => g.fell?.[j] ?? -99; // since when somebody is on the ground
function reward(g, s) { const k = g.cards[s]; if (g.st[s] !== 0) return; if (have(k, 'second')) g.hp[s] = Math.min(health(k), g.hp[s] + 40); if (have(k, 'refill')) { g.mag[s] = held(g, s).mag; g.load[s] = 0; } if (have(k, 'rush')) g.rush[s] = g.q + 4; }
function out(g, j, s, { head = false, gun = -1, why = 'shot' } = {}) {
  if (g.st[j] === 2) return; const was = g.st[j]; g.st[j] = 2; g.when[j] = g.q; g.hp[j] = 0; g.stat[j].died++; g.help[j] = null; const b = g.b[j], sum = Object.entries(g.by[j]).sort((a, z) => z[1] - a[1]); if (s < 0 || s === j) s = sum[0] ? +sum[0][0] : -1;
  if (s >= 0) { g.stat[s].out++; g.round[s]++; if (was === 0) reward(g, s); for (const [i, d] of sum) if (+i !== s && d > 30) g.stat[i].help++; }
  g.fxq.push(['out', j, s, gun, head ? 1 : 0, c(b.x), c(b.y), c(b.z), why]); g.sum = true;
  if (g.K < g.N) { const t = all(g).filter((i) => g.team[i] === g.team[j]); if (!t.some((i) => stays(g, i))) for (const i of t) if (g.st[i] === 1) out(g, i, -1, { why: 'team' }); else if (t.length === 1) lastOne(g, i); const left = t.filter((i) => stands(g, i)); if (left.length === 1 && !t.some((i) => g.st[i] === 1)) lastOne(g, left[0]); }
}
function lastOne(g, i) { if (!have(g.cards[i], 'last') || g.lastUp?.[i] === g.r) return; (g.lastUp ||= {})[i] = g.r; g.hp[i] += 50; g.fxq.push(['last', i]); }
function burst(g, o) { // a grenade or a shell goes off
  const wide = have(g.cards[o.s], 'wide') ? 1.35 : 1, r = (o.k === 'boom' ? GUNS.find((q) => q.shell).shell.r : 5.4) * wide, w = world(g), a = held(g, o.s), top = o.k === 'boom' ? a.dmg * 1.12 : 105; g.fxq.push(['boom', c(o.x), c(o.y), c(o.z), Math.round(r * 10), o.k === 'boom' ? 0 : 1]);
  for (const i of all(g)) { if (!inn(g, i)) continue; const b = g.b[i], y = b.y + 0.9, dx = b.x - o.x, dy = y - o.y, dz = b.z - o.z, d = Math.max(0, Math.hypot(dx, dy, dz) - 0.45); if (d > r) continue; if (!w.open([o.x, o.y + 0.12, o.z], [b.x, y, b.z]) && !w.open([o.x, o.y + 0.12, o.z], [b.x, b.y + 1.5, b.z])) continue;
    const k = 1 - d / r, l = Math.hypot(dx, dy, dz) || 1; if (i === o.s || foes(g, i, o.s)) { push(g, i, (dx / l) * 8 * k, 3 + 5 * k, (dz / l) * 8 * k); harm(g, i, top * (0.28 + 0.72 * k), o.s, { gun: o.k === 'boom' ? g.gun[o.s] : 100, why: 'boom' }); } }
  for (const q of [...g.walls]) if (Math.hypot(q.x - o.x, q.z - o.z) < r) crack(g, q, 150);
}
function push(g, i, x, y, z) { if (g.st[i] !== 0) return; g.room[i] += 6; g.rise[i] += 3; g.loose[i] = g.q + 0.7; if (g.auto[i]) Object.assign(g.b[i], { vx: g.b[i].vx + x, vy: y, vz: g.b[i].vz + z, on: 0, push: 0.3 }); else g.fxq.push(['push', i, c(x), c(y), c(z)]); }

// ---------------------------------------------------------------- the storm: circles over time [second, x, z, radius], straight lines between them
function makeStorm(g, r) {
  const drift = (x, z, a) => { const w = r() * Math.PI * 2, d = Math.sqrt(r()) * a; return [x + Math.cos(w) * d, z + Math.sin(w) * d]; };
  if (wide(g)) { const { r: R, k } = g.zone, all = k === 'city', hold = all ? 45 : 30, m = HALF - 24; let { x, z } = g.zone; const l = [[0, x, z, R], [hold * M.pace, x, z, R]]; for (const [a, b, u, d] of all ? [[118, 146, 0.46, 0.42], [190, 214, 0.23, 0.19], [244, 260, 0.1, 0.1], [290, 292, 0, 0.03]] : [[84, 110, 0.52, 0.27], [148, 170, 0.28, 0.19], [198, 214, 0.125, 0.11], [242, 244, 0, 0.045]]) { const [nx, nz] = drift(x, z, d * R).map((v) => Math.max(-m, Math.min(m, v))), q = Math.round(u * R); l.push([a * M.pace, nx, nz, q], [b * M.pace, nx, nz, q]); [x, z] = [nx, nz]; } return l; }
  const p = placeOf(g), [x, z] = drift(p.x, p.z, p.r * 0.26), [x2, z2] = drift(x, z, p.r * 0.16), t = (g.opts.duel ? 0.72 : 1) * (p.r > 44 ? 1.14 : 1); const open = g.opts.duel ? p.r : Math.round(p.r * 1.5); /* at first the streets around the place are open too */ return [[0, p.x, p.z, open], [38 * t, p.x, p.z, open], [70 * t, x, z, p.r * 0.56], [82 * t, x, z, p.r * 0.56], [108 * t, x2, z2, 9], [116 * t, x2, z2, 9], [132 * t, x2, z2, 0]];
}

// What the storm takes from somebody outside, in health a second: little at first, a bit more with every circle that closes. Whoever runs when it comes gets out alive. Once no place is safe any more it grows until the round is over.
export function bite(l, q) { const end = l.at(-1)[0]; if (q > end) return 8 + (q - end) * 0.8; let n = 0; for (let i = 0; i + 1 < l.length; i++) if (l[i + 1][3] < l[i][3] - 0.01 && q >= l[i][0]) n++; return [2, 2, 3, 4.5][n] ?? 6; }

// ---------------------------------------------------------------- a crate comes down from the sky, hanging under a big lantern: the first one there has all the health and 50 on top, a full magazine and the tool back
export const FALL = 9, REACH = 1.7;
function crates(g, r) {
  if (g.opts.duel) return []; const l = [], add = (at, p) => { if (p) l.push({ n: l.length, at, x: p[0], y: p[1], z: p[2], up: false, got: -1 }); };
  if (wide(g)) for (const at of [38, 104]) { const [x, z, R] = stormAt(g.storm, at + 32); add(at, bots.sky(x, z, R * 0.6, r)); } // where it will still be safe for a while
  else { const p = placeOf(g), [x, z] = stormAt(g.storm, 70); add(24, bots.sky(x, z, p.r * 0.42, r, [[p.a[0], p.a[2] || 0, p.a[1]], [p.b[0], p.b[2] || 0, p.b[1]]])); } // about as far from one team as from the other
  return l;
}
function drop(g, ev) {
  for (const q of g.box || []) {
    if (q.got >= 0) continue; if (!q.up && g.q >= q.at - FALL) { q.up = true; ev.push({ e: 'box' }); } if (g.q < q.at) continue; let who = -1, d0 = REACH;
    for (const i of all(g)) if (stands(g, i)) { const b = g.b[i], d = Math.hypot(b.x - q.x, b.z - q.z); if (d < d0 && Math.abs(b.y - q.y) < 1.5) { d0 = d; who = i; } } if (who < 0) continue;
    const k = g.cards[who]; q.got = who; g.hp[who] = Math.max(g.hp[who], health(k) + 50); g.mag[who] = held(g, who).mag; g.load[who] = 0; g.uses[who] = uses(g.tool[who], k, boost(g, who)).n; g.wait[who] = 0; g.heal[who] = 0; g.fxq.push(['got', who, q.n]); ev.push({ e: 'box' });
  }
}

// ---------------------------------------------------------------- the match goes on
export function tick(g, dt, rnd, auto = []) {
  here(g); const ev = []; g.now += dt; g.fx = g.fxq; g.fxq = []; g.loose ||= all(g).map(() => 0); g.been ||= []; if (wide(g) && g.r >= 0) g.zone ||= ALL(); // a match from before an update has no such things
  for (let i = 0; i < g.n; i++) { const a = auto.includes(i) || robot(g, i); if (a !== g.auto[i]) { g.auto[i] = a; g.warp[i]++; Object.assign(g.b[i], { vx: 0, vy: 0, vz: 0, hook: null, up: 0 }); g.mind[i] = {}; } }
  if (g.phase === 'play') { bots.prepare(); play(g, dt / 1000, rnd, ev); return ev; } // a table that was saved goes on at once after a restart
  if (g.phase === 'after' || g.phase === 'crown') g.q += dt / 1000;
  if ((g.phase === 'board' || g.phase === 'pick') && g.until - g.now > 1200 && g.rdy.length) { const p = all(g).filter((i) => i < g.n && (!g.auto[i] || (robot(g, i) && !auto.includes(i)))); if (p.length && p.every((i) => g.rdy.includes(i))) g.until = g.now + 1200; }
  if (g.now < g.until) return ev;
  if (g.now < LOAD && late(g).length) { g.until = g.now + 500; return ev; }
  if (g.phase === 'board') { offers(g, rnd); g.phase = 'pick'; g.until = g.now + PICK; g.rdy = []; ev.push({ e: 'pick' }); }
  else if (g.phase === 'pick') { for (const i of all(g)) if (g.offer[i] && !g.took[i]) take(g, i, bots.choose(g, i, rnd)); open(g, rnd); ev.push({ e: 'round' }); }
  else if (g.phase === 'ready') { g.phase = 'play'; g.q = 0; g.until = g.now + 9e5; ev.push({ e: 'go' }); }
  else if (g.phase === 'after') {
    if (g.winner != null) { g.phase = 'crown'; g.until = g.now + CROWN; crown(g); ev.push({ e: 'crown' }); }
    else { if (wide(g)) g.zone = zone(g, () => rnd(1e6) / 1e6); offers(g, rnd); g.phase = 'pick'; g.until = g.now + (g.opts.plain ? PICK * 0.7 : PICK); g.rdy = []; ev.push({ e: 'pick' }); }
  } else if (g.phase === 'crown') { g.over = true; ev.push({ e: 'over' }); }
  return ev;
}
// All the cards for a head start, and back to the own ones without it.
function deal(g, i) {
  const full = !!kit(g, i)?.includes('cards'); if (full === !!g.deck?.[i]) return full;
  if (full) { (g.kept ||= {})[i] = g.cards[i]; g.cards[i] = CARDS.filter((k) => !(k.team && g.K === g.N)).map((k) => k.k); g.offer[i] = null; } else g.cards[i] = g.kept?.[i] || [];
  (g.deck ||= {})[i] = full; return full;
}
// The head start was switched on or off in the middle of a match: weapon, tool, cards and health follow at once.
function dress(g, i) {
  deal(g, i); const a = held(g, i), u = uses(g.tool[i], g.cards[i], boost(g, i)); g.uses[i] = u.n; g.mag[i] = a.free ? a.mag : Math.min(g.mag[i] ?? a.mag, a.mag); if (a.free) g.load[i] = 0; g.hp[i] = Math.min(g.hp[i], health(g.cards[i]));
}
function offers(g, rnd) { // three cards for everybody, four for those who lost the round. None before the first round
  if (g.opts.same) { const k = rnd(GUNS.length); g.gun = g.gun.map(() => k); }
  for (const i of all(g)) {
    g.took[i] = false; g.offer[i] = null; if (i >= g.n) { const [gun, tool] = bots.bag(g, i, rnd); if (!g.opts.same) g.gun[i] = gun; g.tool[i] = tool; }
    if (deal(g, i)) continue; // a head start: all of them, nothing to choose
    if (g.r < 0 || g.opts.plain) continue; const pool = CARDS.filter((k) => (k.more ? g.cards[i].filter((q) => q === k.k).length < 3 : !have(g.cards[i], k.k)) && !(k.team && g.K === g.N)), o = [], n = g.last && g.last.team !== g.team[i] && !g.opts.solo ? 4 : 3;
    while (o.length < n && pool.length) o.push(pool.splice(rnd(pool.length), 1)[0].k); g.offer[i] = o;
  }
}
const put = (g, i, x, y, z, yaw) => { const f = world(g).floor(x, y + 0.6, z); g.b[i] = body(x, f ? f.y : y, z); g.yaw[i] = yaw; g.pitch[i] = 0; g.warp[i]++; g.room[i] = 3; g.rise[i] = 3; g.mind[i] = {}; g.hist[i] = []; g.flag[i] = 0; };
// Which way to look at the start: towards the others, but rather through a gate than at the next wall. The camera stands behind the back and needs room there too. Returns the direction and how free the view is.
function gaze(w, x, y, z, yaw) { let best = yaw, top = -99; for (let k = 0; k < 11; k++) for (const a of k ? [k * 0.11, k * -0.11] : [0]) { let s = k * -2.4; for (const q of [-0.32, -0.16, 0, 0.16, 0.32]) { const h = w.ray(x, y + 1.6, z, Math.sin(yaw + a + q), 0, Math.cos(yaw + a + q), 26); s += h ? h.t : 26; } for (const [q, up] of [[-0.12, 1.7], [0.12, 1.7], [-0.1, 0.8], [0.2, 0.8]]) s -= Math.max(0, 3.8 - (w.ray(x, y + up, z, -Math.sin(yaw + a + q), 0.05, -Math.cos(yaw + a + q), 4)?.t ?? 4)) * (up > 1 ? 12 : 8); if (s > top) { top = s; best = yaw + a; } } return [best, top]; }
// A start place near a point, up to a few steps from the wall. used: places that are already taken
function stand(w, x, y, z, tx, tz, used, near = 1) { let best = null; for (const d of [0, 1.3, 2.6, 3.6]) { const a = Math.atan2(tx - x, tz - z), s = bots.spot(x + Math.sin(a) * d, y, z + Math.cos(a) * d); if ((d && Math.abs(s[1] - y) > 0.6) || used.some((u) => Math.hypot(u[0] - s[0], u[2] - s[2]) < near)) continue; const [dir, v] = gaze(w, s[0], y, s[2], Math.atan2(tx - s[0], tz - s[2])); if (!best || v - d * 4 > best[3]) best = [s, dir, v, v - d * 4]; } if (!best) return stand(w, x, y, z, tx, tz, used, near - 0.35); used.push(best[0]); return best; }
function open(g, rnd) { // the next round: everybody to their place, all bags full
  const r = () => rnd(1e6) / 1e6; g.r++; g.q = 0; g.phase = 'ready'; g.until = g.now + READY; g.know = {}; g.walls = []; g.smoke = []; g.shells = []; g.fxq = []; g.last = null; g.sum = false; g.bang = []; g.flip = rnd(2); g.seed = rnd(1e9); g.loose = all(g).map(() => 0);
  const w = world(g), city = wide(g); if (city) { g.been ||= []; g.zone ||= zone(g, r); g.been.push(g.zone.k); } g.place = city ? 'city' : g.places[g.r % g.places.length]; g.storm = makeStorm(g, r); g.box = crates(g, r);
  let play = all(g); if (g.opts.duel) { g.pair = [g.queue[0], g.queue[1]]; play = g.pair; }
  for (const i of all(g)) { const on = play.includes(i); g.st[i] = on ? 0 : 2; g.hp[i] = health(g.cards[i]); g.hurt[i] = -9; g.heal[i] = 0; g.rush[i] = 0; g.help[i] = null; g.by[i] = {}; g.when[i] = 0; g.round[i] = 0; const a = held(g, i); g.mag[i] = a.mag; g.load[i] = 0; g.heat[i] = 2; const u = uses(g.tool[i], g.cards[i], boost(g, i)); g.uses[i] = u.n; g.wait[i] = 0; }
  if (city) { // far away from each other
    const { x: X, z: Z, r: R } = g.zone, used = [], took = []; let S = STARTS.filter(([x, z]) => Math.hypot(x - X, z - Z) < R - 9); if (S.length < g.K) S = [...STARTS].sort((a, b) => Math.hypot(a[0] - X, a[1] - Z) - Math.hypot(b[0] - X, b[1] - Z)).slice(0, g.K + 2); S = S.map((p) => [...p]);
    for (const k of [...Array(g.K).keys()].sort(() => rnd(3) - 1)) { let best = null, d0 = -1; for (let t = 0; t < 16 || !best; t++) { const p = S[rnd(S.length)], d = Math.min(...used.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])), R * 0.7) + r() * 12; if (!used.includes(p) && d > d0) { d0 = d; best = p; } } used.push(best); all(g).filter((i) => g.team[i] === k).forEach((i, j) => { const y = best[2] || 0, k = g.opts.squad ? j : 1, [n, dir] = stand(w, best[0] + (k - 1) * 1.3, y, best[1] + (g.opts.squad ? j % 2 : 0), X, Z, took); put(g, i, n[0], y, n[2], dir); }); }
  } else { const p = placeOf(g), ends = g.flip ? [p.b, p.a] : [p.a, p.b]; for (const t of [0, 1]) { // people get the places with the best view
    const own = play.filter((i) => (g.opts.duel ? play.indexOf(i) : g.team[i]) === t), n = own.length, [x, z, y, dx, dz] = ends[t], o = ends[1 - t], wide = dx > dz, S = own.map((_, k) => { const u = n > 1 ? (k / (n - 1)) * 2 - 1 : 0, v = k % 2 ? 0.8 : -0.8, used = own.used ||= []; return stand(w, x + (wide ? u * dx : v * dx), y, z + (wide ? v * dz : u * dz), o[0], o[1], used); }).sort((a, b) => b[2] - a[2]);
    [...own].sort((a, b) => (g.auto[a] || a >= g.n) - (g.auto[b] || b >= g.n)).forEach((i, k) => put(g, i, S[k][0][0], y, S[k][0][2], S[k][1])); } }
}
function play(g, dt, rnd, ev) {
  g.q += dt; const w = world(g), r = () => rnd(1e6) / 1e6, [sx, sz, sr] = stormAt(g.storm, g.q);
  for (const i of all(g)) {
    if (!inn(g, i)) continue; const b = g.b[i], k = g.cards[i], a = held(g, i), v = RUN * speed(g, i), loose = g.loose[i] > g.q; g.room[i] = Math.min(loose ? 30 : 5, g.room[i] + (v * 1.55 + 1) * dt); g.rise[i] = Math.min(loose ? 30 : 3.4, g.rise[i] + 7 * dt); g.heat[i] = Math.min(a.burst ? 6 : 3, g.heat[i] + a.rate * (a.burst || 1) * 1.14 * dt);
    if (a.free || (g.load[i] && g.load[i] <= g.q)) { g.load[i] = 0; g.mag[i] = a.mag; }
    if (rises(g, i) && g.q - lies(g, i) >= ACE.rise) { g.st[i] = 0; g.hp[i] = health(k); g.warp[i]++; g.by[i] = {}; g.mind[i] = {}; g.fxq.push(['up', i, i]); }
    if (g.st[i] === 1) { // down: somebody has to help
      const by = all(g).find((j) => g.help[j]?.to === i && g.q - g.help[j].at < 0.4 && stands(g, j) && g.team[j] === g.team[i] && far(g.b[j], b) < 2.3);
      if (by == null) { if (g.life[i] <= g.q) out(g, i, -1, { why: 'bled' }); continue; }
      const h = g.help[by], need = HELP * (have(g.cards[by], 'medic') ? 0.5 : 1); h.t += dt; g.life[i] += dt; if (h.t >= need) { g.st[i] = 0; g.hp[i] = have(g.cards[by], 'medic') ? 85 : 60; g.warp[i]++; g.stat[by].up++; g.help[by] = null; g.by[i] = {}; g.fxq.push(['up', i, by]); g.mind[i] = {}; } continue;
    }
    const top = health(k); if (g.heal[i] > 0) { const h = Math.min(g.heal[i], 42 * dt); g.heal[i] -= h; g.hp[i] = Math.min(Math.max(top, g.hp[i]), g.hp[i] + h); } else if (g.hp[i] < top && g.q - g.hurt[i] > (has(g, i, 'skin') ? ACE.rest : have(k, 'heal') ? 3.4 : 6)) g.hp[i] = Math.min(top, g.hp[i] + (has(g, i, 'skin') ? ACE.heal : have(k, 'heal') ? 24 : 14) * dt);
    if (g.auto[i]) bots.play(g, i, dt, r, w);
    g.hist[i].push([g.q, b.x, b.y, b.z, b.low]); if (g.hist[i].length > 22) g.hist[i].shift();
  }
  // outside the storm wall
  g.gust = (g.gust || 0) + dt; if (g.gust >= 0.5) { g.gust = 0; for (const i of all(g)) if (inn(g, i) && Math.hypot(g.b[i].x - sx, g.b[i].z - sz) > sr) { const d = (bite(g.storm, g.q) / 2) * (have(g.cards[i], 'storm') ? 0.5 : 1) * (has(g, i, 'storm') ? ACE.storm : 1); if (g.st[i] === 1) { g.life[i] -= d * 0.15; if (g.life[i] <= g.q) out(g, i, -1, { why: 'storm' }); } else harm(g, i, d, -1, { why: 'storm' }); } }
  for (const o of [...g.shells]) { // what flies
    o.t += dt; let gone = false; const n = Math.max(1, Math.round(dt * 60)); for (let k = 0; k < n && !gone; k++) { const h = fly(o, dt / n, w, o.k === 'boom' ? 9 : 15, o.k === 'boom' ? 0 : 0.42); if (o.k === 'boom') { if (h === 'hit' || o.t > 4) gone = true; else for (const i of all(g)) if (inn(g, i) && foes(g, i, o.s) && Math.hypot(g.b[i].x - o.x, g.b[i].z - o.z) < 0.5 && o.y > g.b[i].y - 0.1 && o.y < g.b[i].y + tall(g.b[i]) + 0.1) gone = true; } else if (h && !o.hit) o.hit = o.t; }
    if (o.k !== 'boom') gone = o.t > (o.k === 'frag' ? 2.1 : 2.4) || (o.k === 'smoke' && o.hit && o.t - o.hit > 0.5); if (!gone) continue; g.shells = g.shells.filter((q) => q !== o);
    if (o.k === 'smoke') { g.smoke.push({ x: o.x, y: o.y + 1.2, z: o.z, r: 4.2, until: g.q + 9 }); g.fxq.push(['smoke', o.x, o.y + 1.2, o.z, 4.2, 9]); } else burst(g, o);
  }
  if (g.smoke.length) g.smoke = g.smoke.filter((s) => s.until > g.q); for (const q of [...g.walls]) if (q.until < g.q) crack(g, q, 1e9); drop(g, ev);
  if (g.sum) { g.sum = false; ev.push({ e: 'sum' }); done(g, ev); } else if (g.q > g.storm.at(-1)[0] + 20) { for (const i of all(g)) if (inn(g, i)) out(g, i, -1, { why: 'storm' }); done(g, ev); }
}
// Is the round over? Then who gets what.
function done(g, ev) {
  const left = [...new Set(all(g).filter((i) => stays(g, i)).map((i) => g.team[i]))]; if (left.length > 1) return;
  const last = (t) => Math.max(...all(g).filter((i) => g.team[i] === t && (!g.pair || g.pair.includes(i))).map((i) => (stands(g, i) ? 1e9 : g.when[i])));
  const teams = g.pair ? g.pair.map((i) => g.team[i]) : [...Array(g.K).keys()], rank = teams.map((t) => [t, last(t)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]), win = left[0] ?? rank[0]; g.phase = 'after'; g.until = g.now + AFTER; for (const i of all(g)) if (g.st[i] === 1) g.st[i] = 0;
  const city = wide(g), pay = {}; if (city) { const P = g.opts.solo ? [10, 7, 5, 4, 3, 2, 1] : [10, 6, 4, 2]; rank.forEach((t, k) => { pay[t] = (P[k] || 0) + all(g).filter((i) => g.team[i] === t).reduce((n, i) => n + g.round[i] * 2, 0); g.score[t] += pay[t]; }); } else g.score[win]++;
  for (const i of all(g)) { if (g.team[i] === win) g.stat[i].wins++; const s = g.stat[i]; s.pts = Math.round(s.out * 100 + s.help * 40 + s.up * 60 + s.dmg * 0.5); }
  const best = all(g).filter((i) => !g.pair || g.pair.includes(i)).sort((a, b) => g.round[b] - g.round[a] || g.stat[b].dmg - g.stat[a].dmg)[0]; g.last = { team: win, rank, pay, best, outs: g.round[best], r: g.r }; g.log.push([g.place || 'city', win, best, g.round[best]]);
  if (g.opts.duel) { const w = all(g).find((i) => g.team[i] === win), l = g.pair.find((i) => i !== w); g.queue = [w, ...g.queue.filter((i) => i !== w && i !== l), l]; }
  const need = g.opts.need, sorted = g.score.map((s, t) => [t, s]).sort((a, b) => b[1] - a[1]); if (need ? g.score[win] >= need : g.r + 1 >= g.of) finish(g, need ? win : tie(g, sorted));
  ev.push({ e: 'end' });
}
const outs = (g, t) => all(g).filter((i) => g.team[i] === t).reduce((n, i) => n + g.stat[i].out * 1000 + g.stat[i].dmg, 0);
const tie = (g, l) => l.filter((x) => x[1] === l[0][1]).sort((a, b) => outs(g, b[0]) - outs(g, a[0]))[0][0];
function finish(g, t) { g.winner = t; g.won = all(g).filter((i) => g.team[i] === t); const o = [...Array(g.K).keys()].sort((a, b) => (b === t) - (a === t) || g.score[b] - g.score[a] || outs(g, b) - outs(g, a)); g.order = o; }
function crown(g) { // the winners stand together: in the city above the water
  g.walls = []; g.smoke = []; g.shells = []; g.storm = null; g.q = 0; const l = [...g.won].sort((a, b) => g.stat[b].pts - g.stat[a].pts); g.st.fill(2); l.slice(0, 6).forEach((i, k) => { g.st[i] = 0; put(g, i, M.crown[0] + [0, -0.82, 0.82, -1.55, 1.55, 0.42][k], M.crown[1], M.crown[2] + [1.9, 1.25, 1.25, 0.5, 0.5, -0.35][k], 0); g.b[i].y = M.crown[1]; }); // close together, so that a phone shows all of them
}
export { stormAt, stormAt as storm };
