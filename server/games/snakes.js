// Snakes and ladders rules, with optional power-ups and a board that moves.
import { BIG, SMALL, spotOn } from '../../public/js/snakemap.js';
export const min = 2, max = 12;

// The old board with 100 squares that most people grew up with.
const OLD = {
  snakes: { 98: 78, 95: 75, 93: 73, 87: 24, 64: 60, 62: 19, 56: 53, 49: 11, 47: 26, 16: 6 },
  ladders: { 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 99 },
};
// The big map.
const TOWER = {
  snakes: { 148: 114, 138: 123, 130: 90, 118: 98, 107: 94, 92: 53, 82: 61, 70: 51, 56: 23, 39: 20 },
  ladders: { 3: 35, 5: 49, 11: 31, 47: 66, 58: 78, 74: 87, 76: 115, 100: 141, 112: 132, 125: 145, 135: 146 },
};
export const POWERS = {
  shield: ['Shield', 'The next snake can not bite you'],
  pick: ['Loaded dice', 'Choose the number yourself'],
  double: ['Double', 'Your next roll counts twice'],
  swap: ['Swap', 'Change places with a player'],
  freeze: ['Freeze', 'A player misses the next turn'],
};
const KINDS = Object.keys(POWERS);

export const modes = {
  classic: { name: 'Classic', about: 'One big map, 150 squares, five floors to climb', opts: {} },
  power: { name: 'Power-ups', about: 'Pick up shields, swaps, freezes and loaded dice', opts: { power: true, fresh: true } },
  storm: { name: 'Storm', about: 'All snakes and ladders move every three rounds', opts: { fresh: true, storm: true } },
  fight: { name: 'Knockout', about: 'Land on someone and they fall ten squares', opts: { fresh: true, bump: true } },
};
export const rules = {
  small: ['Small board', 'The old one with 100 squares, a shorter game'],
  fresh: ['New board', 'Every game gets its own snakes and ladders'],
  power: ['Power-ups', 'Items on the board you can keep and use'],
  storm: ['Moving board', 'Snakes and ladders move every three rounds'],
  bump: ['Knock back', 'Land on a player and they fall ten squares'],
  places: ['Play for every place', 'Keep going after the first player is home. With 5 or more, until three are home'],
};

const fail = (text) => { throw new Error(text); };
const endOf = (g) => g.size || SMALL; // the last square

function cross(spot, a, b) {
  const [p, q] = a.map(spot), [u, v] = b.map(spot);
  const o = (i, j, k) => (j[0] - i[0]) * (k[1] - i[1]) - (j[1] - i[1]) * (k[0] - i[0]);
  return o(p, q, u) * o(p, q, v) <= 0 && o(u, v, p) * o(u, v, q) <= 0;
}
// Closer than most of a square, so that one lies on the other.
function near(spot, a, b) {
  const far = ([x, y], [p, q]) => { const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - p[0] - dx * t, y - p[1] - dy * t); };
  const p = a.map(spot), q = b.map(spot);
  return cross(spot, a, b) || Math.min(far(p[0], q), far(p[1], q), far(q[0], p), far(q[1], p)) < 0.7;
}

// A random board: the least tangled of many tries. keep = squares that must stay free.
export function board(rnd, keep = [], size = SMALL) {
  const spot = spotOn(size), big = size > SMALL;
  let best = null, low = Infinity;
  for (let t = 0; t < 60 && low; t++) {
    const used = new Set([1, size, ...keep]), lines = [], snakes = {}, ladders = {};
    const add = (list, n, from, to, minLen, maxLen, down) => {
      for (let k = 0, guard = 0; k < n && guard < 400; guard++) {
        const a = from + rnd(to - from + 1), b = down ? a - minLen - rnd(maxLen - minLen) : a + minLen + rnd(maxLen - minLen);
        if (b < 2 || b >= size || used.has(a) || used.has(b) || spot(a)[1] === spot(b)[1]) continue;
        if (Math.abs(spot(a)[0] - spot(b)[0]) > 5) continue;
        if (guard < 250 && lines.some((l) => near(spot, l, [a, b]))) continue; // look for a free place first
        used.add(a); used.add(b); list[a] = b; lines.push([a, b]); k++;
      }
    };
    add(snakes, 1, size - 6, size - 1, 20, 60, true);
    add(snakes, big ? 9 : 7, 25, size - 4, 10, 45, true);
    add(ladders, 1, 3, 12, 14, 34, false);
    add(ladders, big ? 10 : 6, 8, size - 22, 11, big ? 48 : 38, false);
    let bad = 0;
    for (let i = 0; i < lines.length; i++) for (let j = 0; j < i; j++) if (cross(spot, lines[i], lines[j])) bad++;
    if (lines.length < (big ? 21 : 15)) continue;
    if (bad < low) { low = bad; best = { snakes, ladders }; }
  }
  return best;
}

const taken = (g) => new Set([1, endOf(g), ...g.pos, ...Object.keys(g.items).map(Number), ...['snakes', 'ladders'].flatMap((k) => Object.entries(g.board[k]).flat().map(Number))]);
function drop(g, rnd) {
  const t = taken(g), free = [];
  for (let i = 5; i < endOf(g) - 3; i++) if (!t.has(i)) free.push(i);
  if (!free.length) return null;
  const at = free[rnd(free.length)];
  g.items[at] = KINDS[rnd(KINDS.length)];
  return at;
}

export function create(n, opts, rnd) {
  const size = opts.small ? SMALL : BIG;
  const g = { n, opts, size, pos: Array(n).fill(0), board: opts.fresh ? board(rnd, [], size) : opts.small ? OLD : TOWER, items: {}, bag: Array.from({ length: n }, () => []), shield: Array(n).fill(false),
    double: Array(n).fill(false), pick: Array(n).fill(0), frozen: Array(n).fill(false), turn: rnd(n), sixes: 0, moves: 0, used: false, out: [], over: false };
  if (opts.power) for (let i = 0; i < (opts.small ? 11 : 14 + Math.floor(n / 2)); i++) drop(g, rnd);
  return g;
}

function next(g, ev, rnd) {
  g.sixes = 0; g.used = false; g.moves++;
  if (g.opts.storm && g.moves % (3 * (g.n - g.out.length)) === 0) {
    g.board = board(rnd, g.pos, endOf(g));
    ev.push({ e: 'storm' });
  }
  for (let k = 0; k < g.n * 2; k++) {
    g.turn = (g.turn + 1) % g.n;
    if (g.out.includes(g.turn)) continue;
    if (!g.frozen[g.turn]) return;
    g.frozen[g.turn] = false;
    ev.push({ e: 'thaw', s: g.turn });
  }
}

// Snakes, ladders and items on the square a player has just landed on.
function land(g, s, ev, rnd) {
  const at = g.pos[s];
  if (g.board.ladders[at]) { g.pos[s] = g.board.ladders[at]; ev.push({ e: 'ladder', s, from: at, to: g.pos[s] }); }
  else if (g.board.snakes[at]) {
    if (g.shield[s]) { g.shield[s] = false; ev.push({ e: 'block', s }); }
    else { g.pos[s] = g.board.snakes[at]; ev.push({ e: 'snake', s, from: at, to: g.pos[s] }); }
  }
  const kind = g.items[g.pos[s]];
  if (kind && g.bag[s].length < 3) {
    delete g.items[g.pos[s]];
    g.bag[s].push(kind);
    ev.push({ e: 'item', s, k: kind });
    drop(g, rnd);
  }
}

export function act(g, s, m, rnd) {
  const ev = [];
  if (g.over) fail('The game is over');
  if (g.turn !== s) fail('Not your turn');
  if (m.a === 'use') {
    const i = g.bag[s].indexOf(m.k);
    if (i < 0) fail('You do not have that');
    if (g.used) fail('One power-up a turn');
    const other = m.to;
    if (m.k === 'swap' || m.k === 'freeze') if (!Number.isInteger(other) || other < 0 || other >= g.n || other === s || g.out.includes(other)) fail('Pick a player');
    if (m.k === 'pick' && !(Number.isInteger(m.v) && m.v >= 1 && m.v <= 6)) fail('Pick a number');
    g.bag[s].splice(i, 1);
    g.used = true;
    if (m.k === 'shield') g.shield[s] = true;
    if (m.k === 'double') g.double[s] = true;
    if (m.k === 'pick') g.pick[s] = m.v;
    if (m.k === 'freeze') g.frozen[other] = true;
    if (m.k === 'swap') [g.pos[s], g.pos[other]] = [g.pos[other], g.pos[s]];
    return [{ e: 'use', s, k: m.k, to: other }];
  }
  if (m.a !== 'roll') fail('Unknown move');
  const die = g.pick[s] || rnd(6) + 1, go = die * (g.double[s] ? 2 : 1);
  g.pick[s] = 0;
  ev.push({ e: 'roll', s, v: die, x: g.double[s] ? 2 : undefined });
  g.double[s] = false;
  g.sixes = die === 6 ? g.sixes + 1 : 0;
  if (g.sixes === 3) { ev.push({ e: 'three', s }); next(g, ev, rnd); return ev; }
  const from = g.pos[s], steps = [];
  for (let k = 0, p = from, d = 1; k < go; k++) { if (p === endOf(g)) d = -1; p += d; steps.push(p); } // too far: bounce back
  g.pos[s] = steps.at(-1);
  ev.push({ e: 'move', s, from, steps });
  if (g.pos[s] !== endOf(g)) land(g, s, ev, rnd);
  if (g.pos[s] === endOf(g)) {
    g.out.push(s);
    ev.push({ e: 'out', s, place: g.out.length });
    if (!g.opts.places || g.n - g.out.length < 2 || (g.n > 4 && g.out.length > 2)) { g.over = true; return ev; }
    next(g, ev, rnd);
    return ev;
  }
  if (g.opts.bump) for (let o = 0; o < g.n; o++) {
    if (o === s || g.pos[o] !== g.pos[s] || g.out.includes(o)) continue;
    const was = g.pos[o];
    g.pos[o] = Math.max(0, was - 10);
    ev.push({ e: 'bump', s: o, by: s, from: was, to: g.pos[o] });
  }
  if (die === 6) g.used = false; else next(g, ev, rnd);
  return ev;
}

export const forced = () => null;

export function bot(g, s, rnd) {
  const bag = g.bag[s], others = g.pos.map((_, i) => i).filter((i) => i !== s && !g.out.includes(i));
  const lead = others.sort((a, b) => g.pos[b] - g.pos[a])[0];
  if (!g.used && bag.length) {
    if (bag.includes('pick') && !g.pick[s]) {
      const score = (v) => { const p = g.pos[s] + v; return p > endOf(g) ? -9 : p === endOf(g) ? 999 : (g.board.ladders[p] || g.board.snakes[p] || p) + (g.items[p] ? 3 : 0); };
      const v = [1, 2, 3, 4, 5, 6].sort((a, b) => score(b) - score(a))[0];
      if (score(v) > g.pos[s] + 9 || rnd(5) === 0) return { a: 'use', k: 'pick', v };
    }
    if (bag.includes('swap') && g.pos[lead] - g.pos[s] > 18) return { a: 'use', k: 'swap', to: lead };
    if (bag.includes('shield') && !g.shield[s]) return { a: 'use', k: 'shield' };
    if (bag.includes('freeze') && g.pos[lead] > g.pos[s] && rnd(2)) return { a: 'use', k: 'freeze', to: lead };
    if (bag.includes('double') && g.pos[s] < endOf(g) - 15 && rnd(2)) return { a: 'use', k: 'double' };
  }
  return { a: 'roll' };
}

export const legal = (g, s) => g.turn === s && !g.over;
export const view = (g) => ({ n: g.n, opts: g.opts, size: endOf(g), pos: g.pos, board: g.board, items: g.items, bag: g.bag, shield: g.shield, frozen: g.frozen, double: g.double, pick: g.pick, used: g.used, turn: g.turn, out: g.out, over: g.over,
  storm: g.opts.storm ? 3 * (g.n - g.out.length) - (g.moves % (3 * (g.n - g.out.length))) : 0 });
export const seen = (e) => e;

export const through = (g, s) => g.out.includes(s); // whose game is over for good
export function result(g) {
  if (!g.over) return null;
  const rest = g.pos.map((_, s) => s).filter((s) => !g.out.includes(s)).sort((a, b) => g.pos[b] - g.pos[a]);
  return [...g.out, ...rest].map((s) => [s]);
}
const SPAN = { snake: 900, ladder: 800, bump: 700, storm: 1300, item: 500, block: 700, three: 700, use: 700, thaw: 500 };
export const span = (ev) => ev.reduce((t, e) => t + (e.e === 'roll' ? 850 : e.e === 'move' ? 150 + e.steps.length * 150 : SPAN[e.e] || 0), 0);
