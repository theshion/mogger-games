// Ludo rules. Up to four players share the usual board, more get the same board made bigger (see ludomap.js).
// A token's position counts from its own start square: -1 waiting, then the track (its last square only
// for a second lap), then the home lane, then home. On the usual board that is 0-51, 52-56 and 57.
import { boardFor } from '../../public/js/ludomap.js';
export const min = 2, max = 12;
const HOUR = 60 * 60e3;
const LAST = 3; // with five or more players the game ends when three are home
export const board = boardFor, HOME = board(4).home, SAFE = board(4).safe;

export const modes = {
  classic: { name: 'Classic', about: 'Four tokens, all wait inside until you roll a six', opts: { tokens: 4, places: true, timed: true } },
  quick: { name: 'Quick', about: 'Two tokens, a six brings one out. Best for a big table', opts: { tokens: 2, timed: true } },
  hunter: { name: 'Hunter', about: 'Capture a token first, only then your home lane opens', opts: { tokens: 4, hunt: true, timed: true } },
  team: { name: 'Team 2v2', about: 'With the player across from you, finish both colours', opts: { tokens: 4, team: true, timed: true }, seats: 4 },
};
export const rules = {
  one: ['Start on a one too', 'A 1 brings a token out, not just a 6'],
  hunt: ['Capture to go home', 'Your home lane opens after your first capture'],
  fast: ['Fast start', 'One token is already out, and a 1 or a 6 brings out the others'],
  timed: ['One hour at most', 'After that the player who got furthest wins'],
  short: ['Short game', 'Two tokens home are enough to win'],
  single: ['One token each', 'The shortest game, good for a big table'],
  places: ['Play for every place', 'Keep going after the first player is home'],
};

const fail = (text) => { throw new Error(text); };
export const colorOf = (g, s) => (g.n === 2 ? s * 2 : s);
export const cell = (g, s, p) => { const { track, start } = board(g.n); return p < 0 || p >= track.length ? null : (p + start[colorOf(g, s)]) % track.length; };
const done = (g, s) => g.pos[s].filter((p) => p === board(g.n).home).length >= Math.min(g.opts.short ? 2 : 4, g.pos[s].length);
const mate = (g, s) => (g.opts.team ? (s + 2) % 4 : null);
// In a team, a player who is home moves the partner's tokens.
export const hand = (g, s) => (g.opts.team && done(g, s) ? mate(g, s) : s);

export function create(n, opts, rnd) {
  const k = opts.single ? 1 : opts.tokens || 4;
  if (opts.fast) opts = { ...opts, one: true, out: 1 }; // only when the host asks for it
  return { n, opts, pos: Array.from({ length: n }, () => Array.from({ length: k }, (_, i) => (i < (opts.out || 0) ? 0 : -1))),
    turn: rnd(n), phase: 'roll', die: null, sixes: 0, can: [], hits: Array(n).fill(0), out: [], over: false, ends: opts.timed ? Date.now() + HOUR : 0 };
}

// The squares a token walks for this roll, or null when it can't move.
export function path(g, s, i, die) {
  const { track: { length: track }, home } = board(g.n);
  let p = g.pos[s][i];
  if (p === home) return null;
  if (p < 0) return die === 6 || (g.opts.one && die === 1) ? [0] : null;
  const open = !g.opts.hunt || g.hits[s] > 0, steps = [];
  for (let k = 0; k < die; k++) {
    if (p === home) return null;
    if (p === track - 2 && open) p = track;
    else if (p === track - 1) p = 0;
    else p++;
    steps.push(p);
  }
  return steps;
}

function next(g, ev) {
  if (g.ends && Date.now() > g.ends) { g.over = true; ev.push({ e: 'time' }); return; }
  do g.turn = (g.turn + 1) % g.n; while (g.out.includes(g.turn) && !g.opts.team);
  g.phase = 'roll'; g.sixes = 0; g.can = [];
}

export function act(g, s, m, rnd) {
  const ev = [];
  if (g.over) fail('The game is over');
  if (g.turn !== s) fail('Not your turn');
  if (m.a === 'roll') {
    if (g.phase !== 'roll') fail('Move a token first');
    const die = g.die = rnd(6) + 1, who = hand(g, s);
    ev.push({ e: 'roll', s, v: die });
    g.sixes = die === 6 ? g.sixes + 1 : 0;
    if (g.sixes === 3) { ev.push({ e: 'three', s }); next(g, ev); return ev; }
    g.can = g.pos[who].map((_, i) => i).filter((i) => path(g, who, i, die));
    if (g.can.length) g.phase = 'move';
    else { ev.push({ e: 'none', s }); if (die === 6) g.phase = 'roll'; else next(g, ev); }
    return ev;
  }
  if (m.a === 'move') {
    if (g.phase !== 'move') fail('Roll the dice first');
    if (!g.can.includes(m.i)) fail('That token can not move');
    const who = hand(g, s), from = g.pos[who][m.i], steps = path(g, who, m.i, g.die), to = steps.at(-1);
    g.pos[who][m.i] = to;
    ev.push({ e: 'move', s: who, i: m.i, from, steps });
    let again = g.die === 6;
    const at = cell(g, who, to);
    const { safe, home } = board(g.n);
    if (at != null && !safe.includes(at)) {
      for (let o = 0; o < g.n; o++) {
        if (o === who || o === mate(g, who)) continue;
        g.pos[o].forEach((p, i) => {
          if (cell(g, o, p) !== at) return;
          g.pos[o][i] = -1; g.hits[who]++; again = true;
          ev.push({ e: 'hit', s: o, i, by: who, from: p });
        });
      }
    }
    if (to === home) {
      again = true;
      ev.push({ e: 'home', s: who, i: m.i });
      if (done(g, who) && !g.out.includes(who)) {
        g.out.push(who);
        ev.push({ e: 'out', s: who, place: g.out.length });
        if (!g.opts.team) again = false;
        const left = g.n - g.out.length;
        if (g.opts.team ? g.out.includes(mate(g, who)) : !g.opts.places || left < 2 || (g.n > 4 && g.out.length >= LAST)) { g.over = true; return ev; }
      }
    }
    if (again) { g.phase = 'roll'; g.can = []; if (g.die !== 6) g.sixes = 0; } else next(g, ev);
    return ev;
  }
  fail('Unknown move');
}

export function forced(g) {
  if (g.phase !== 'move') return null;
  const who = hand(g, g.turn), spots = new Set(g.can.map((i) => g.pos[who][i]));
  return spots.size === 1 ? { a: 'move', i: g.can[0] } : null;
}

export function bot(g, s, rnd) {
  if (g.phase === 'roll') return { a: 'roll' };
  const who = hand(g, s), pal = mate(g, who), { track: { length: track }, home, safe } = board(g.n);
  const danger = (at) => {
    if (at == null || safe.includes(at)) return 0;
    let n = 0;
    for (let o = 0; o < g.n; o++) if (o !== who && o !== pal) for (const p of g.pos[o]) { const c = cell(g, o, p); if (c != null) { const d = (at - c + track) % track; if (d > 0 && d < 7) n++; } }
    return n;
  };
  const value = (i) => {
    const from = g.pos[who][i], to = path(g, who, i, g.die).at(-1), at = cell(g, who, to);
    let x = rnd(4) + to / 6;
    if (to === home) x += 45;
    if (from < 0) x += 22;
    if (to >= track && from < track) x += 18;
    if (at != null && !safe.includes(at)) for (let o = 0; o < g.n; o++) if (o !== who && o !== pal) for (const p of g.pos[o]) if (cell(g, o, p) === at) x += 35 + p / 2;
    if (at != null && safe.includes(at)) x += 10;
    return x - danger(at) * 9 + danger(cell(g, who, from)) * 8;
  };
  return { a: 'move', i: g.can.slice().sort((a, b) => value(b) - value(a))[0] };
}

export const view = (g) => ({ n: g.n, opts: g.opts, pos: g.pos, turn: g.turn, phase: g.phase, die: g.die, can: g.can, hand: hand(g, g.turn), hits: g.hits, out: g.out, over: g.over, home: board(g.n).home, left: g.ends ? Math.max(0, g.ends - Date.now()) : null });
export const seen = (e) => e;
export const legal = (g, s) => g.turn === s && !g.over;

export const through = (g, s) => !g.opts.team && g.out.includes(s); // whose game is over for good
export function result(g) {
  if (!g.over) return null;
  const far = (s) => g.pos[s].reduce((a, b) => a + b, 0);
  if (g.opts.team) { const two = (s) => g.out.includes(s) && g.out.includes(mate(g, s)), w = [0, 1].find(two) ?? (far(0) + far(2) >= far(1) + far(3) ? 0 : 1); return [[w, w + 2], [1 - w, 3 - w]]; }
  const rest = g.pos.map((_, s) => s).filter((s) => !g.out.includes(s)).sort((a, b) => far(b) - far(a));
  return [...g.out, ...rest].map((s) => [s]);
}
export const span = (ev) => ev.reduce((t, e) => t + (e.e === 'roll' ? 850 : e.e === 'move' ? 150 + e.steps.length * 150 : e.e === 'hit' ? 600 : e.e === 'home' ? 400 : e.e === 'none' || e.e === 'three' ? 700 : 0), 0);
