// Uno rules. The state is plain JSON; act() changes it and returns what happened.
import { CARDS, COLORS, fits, points } from '../../public/js/cards.js';

export const min = 2, max = 8;

export const modes = {
  classic: { name: 'Classic', about: 'The rules everyone knows', opts: {} },
  stack: { name: 'Stack', about: 'Answer a +2 or +4 with your own, the next one takes it all', opts: { stack: true } },
  chaos: { name: 'Chaos', about: 'Stacking, jump in, 7 swaps hands, 0 moves them all', opts: { stack: true, seven: true, jump: true, dig: true } },
  speed: { name: 'Speed', about: '5 cards and 8 seconds a turn', opts: { cards: 5, time: 8 } },
  team: { name: 'Team 2v2', about: 'You and the player across from you, one empty hand wins', opts: { team: true, stack: true }, seats: 4 },
};
export const rules = {
  stack: ['Stack draw cards', 'Pass a +2 or +4 on with one of yours'],
  dig: ['Draw until it fits', 'No card to play? Keep drawing until you have one'],
  seven: ['Seven and zero', '7 swaps hands with a player, 0 moves every hand on'],
  jump: ['Jump in', 'Play an identical card even when it is not your turn'],
  places: ['Play for every place', 'Keep going after the first player is out'],
};

const fail = (text) => { throw new Error(text); };
export const alive = (g) => g.hands.map((_, s) => s).filter((s) => !g.out.includes(s));

function shuffle(a, rnd) {
  for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function create(n, opts, rnd) {
  const deck = shuffle(CARDS.map((_, i) => i), rnd);
  const hands = Array.from({ length: n }, () => deck.splice(0, opts.cards || 7));
  const first = deck.findIndex((id) => CARDS[id].v >= '0' && CARDS[id].v <= '9');
  const top = deck.splice(first, 1)[0];
  return { n, opts, deck, hands, pile: [top], color: CARDS[top].c, turn: rnd(n), dir: 1, pending: 0, drawn: null, called: Array(n).fill(false), risk: null, out: [], over: false };
}

function next(g, from = g.turn, steps = 1) {
  let s = from;
  while (steps > 0) { s = (s + g.dir + g.n) % g.n; if (!g.out.includes(s)) steps--; }
  return s;
}

function take(g, s, n, rnd, ev, why) {
  const cards = [];
  while (cards.length < n) {
    if (!g.deck.length) {
      if (g.pile.length < 2) break;
      g.deck = shuffle(g.pile.splice(0, g.pile.length - 1), rnd);
      ev.push({ e: 'shuffle' });
    }
    cards.push(g.deck.pop());
  }
  g.hands[s].push(...cards);
  g.called[s] = false;
  if (g.risk === s) g.risk = null;
  ev.push({ e: 'draw', s, n: cards.length, cards, why });
  return cards;
}

const pass = (g, steps = 1) => { g.turn = next(g, g.turn, steps); g.drawn = null; };
export const canPlay = (g, s) => g.hands[s].filter((id) => fits(id, g.pile.at(-1), g.color, g.pending) && (g.drawn == null || g.drawn === id));

export function act(g, s, m, rnd) {
  const ev = [];
  if (g.over || g.out.includes(s)) fail('This game is over for you');
  if (m.a === 'uno') {
    const h = g.hands[s];
    if (g.risk === s) g.risk = null;
    else if (!(g.turn === s && h.length === 2 && canPlay(g, s).length)) fail('Not yet');
    if (g.called[s]) return ev;
    g.called[s] = true;
    return [{ e: 'uno', s }];
  }
  if (m.a === 'catch') {
    if (g.risk == null || g.risk === s) fail('Nobody to catch');
    const who = g.risk;
    ev.push({ e: 'caught', s: who, by: s });
    take(g, who, 2, rnd, ev, 'caught');
    return ev;
  }
  if (m.a === 'play') {
    const h = g.hands[s], id = m.c, card = CARDS[id], top = g.pile.at(-1);
    if (!card || !h.includes(id)) fail('You do not have that card');
    if (g.turn !== s) {
      const t = CARDS[top];
      if (!g.opts.jump || g.pending || card.c === 'w' || card.c !== t.c || card.v !== t.v) fail('Not your turn');
      ev.push({ e: 'jump', s });
      g.turn = s; g.drawn = null;
    } else if (g.drawn != null && g.drawn !== id) fail('Play the card you drew, or pass');
    else if (!fits(id, top, g.color, g.pending)) fail(g.pending ? 'Answer with a draw card or take them' : 'That card does not fit');
    const others = alive(g).filter((x) => x !== s);
    if (card.c === 'w' && !COLORS.includes(m.k)) fail('Pick a colour');
    if (g.opts.seven && card.v === '7' && h.length > 1 && !others.includes(m.to)) fail('Pick a player to swap with');
    if (g.risk !== s) g.risk = null;
    h.splice(h.indexOf(id), 1);
    g.pile.push(id);
    g.color = card.c === 'w' ? m.k : card.c;
    ev.push({ e: 'play', s, c: id, k: g.color });
    if (h.length === 1) {
      if (m.u && !g.called[s]) { g.called[s] = true; ev.push({ e: 'uno', s }); }
      if (!g.called[s]) g.risk = s;
    } else g.called[s] = false;
    if (!h.length) {
      g.out.push(s); g.risk = null;
      ev.push({ e: 'out', s, place: g.out.length });
      if (!g.opts.places || g.opts.team || alive(g).length < 2) { g.over = true; return ev; }
    }
    let steps = 1;
    if (card.v === 'r') { g.dir = -g.dir; ev.push({ e: 'reverse', d: g.dir }); if (alive(g).length === 2 && !g.out.includes(s)) steps = 2; }
    if (card.v === 's') { ev.push({ e: 'skip', s: next(g) }); steps = 2; }
    if (card.v === 'd' || card.v === 'f') {
      const n = card.v === 'd' ? 2 : 4;
      if (g.opts.stack) { g.pending += n; ev.push({ e: 'stack', n: g.pending }); }
      else { take(g, next(g), n, rnd, ev, 'hit'); steps = 2; }
    }
    if (g.opts.seven && h.length) {
      if (card.v === '7') {
        [g.hands[s], g.hands[m.to]] = [g.hands[m.to], g.hands[s]];
        ev.push({ e: 'swap', s, to: m.to });
      } else if (card.v === '0') {
        const seats = alive(g), old = seats.map((x) => g.hands[x]);
        seats.forEach((x) => { g.hands[next(g, x)] = old[seats.indexOf(x)]; });
        ev.push({ e: 'rotate', d: g.dir });
      }
      if (card.v === '7' || card.v === '0') { g.called = g.hands.map((x) => x.length === 1); g.risk = null; }
    }
    pass(g, steps);
    return ev;
  }
  if (g.turn !== s) fail('Not your turn');
  if (m.a === 'draw') {
    if (g.drawn != null) fail('You already drew a card');
    g.risk = null;
    if (g.pending) {
      const n = g.pending; g.pending = 0;
      take(g, s, n, rnd, ev, 'stack');
      pass(g);
      return ev;
    }
    const ok = (id) => fits(id, g.pile.at(-1), g.color);
    let got = take(g, s, 1, rnd, ev);
    if (g.opts.dig) while (got.length && !ok(got[0]) && ev.length < 40) got = take(g, s, 1, rnd, ev);
    if (got.length && ok(got[0])) g.drawn = got[0];
    else { ev.push({ e: 'pass', s }); pass(g); }
    return ev;
  }
  if (m.a === 'pass') {
    if (g.drawn == null) fail('Draw a card first');
    ev.push({ e: 'pass', s });
    pass(g);
    return ev;
  }
  fail('Unknown move');
}

// The only thing this player can do, if there is no choice.
export const forced = (g) => (g.pending && !canPlay(g, g.turn).length ? { a: 'draw' } : null);

export function bot(g, s, rnd) {
  const can = canPlay(g, s), h = g.hands[s];
  if (!can.length) return g.drawn != null ? { a: 'pass' } : { a: 'draw' };
  const count = { r: 0, y: 0, g: 0, b: 0 };
  for (const id of h) if (CARDS[id].c !== 'w') count[CARDS[id].c]++;
  const best = COLORS.slice().sort((a, b) => count[b] - count[a])[0];
  const low = Math.min(...alive(g).filter((x) => x !== s && !(g.opts.team && x === (s + 2) % 4)).map((x) => g.hands[x].length));
  const value = (id) => {
    const { c, v } = CARDS[id];
    let x = c === 'w' ? (v === 'f' ? -14 : -10) : count[c] * 2 + points(id) / 10;
    if (low <= 2 && 'srdf'.includes(v)) x += 25;
    if (h.length <= 2 && c === 'w') x += 12;
    if (g.opts.seven && v === '7') x += (h.length - low) * 3;
    return x + rnd(3);
  };
  const id = can.slice().sort((a, b) => value(b) - value(a))[0];
  const m = { a: 'play', c: id, k: best };
  if (g.opts.seven && CARDS[id].v === '7') m.to = alive(g).filter((x) => x !== s).sort((a, b) => g.hands[a].length - g.hands[b].length)[0];
  if (rnd(100) < 85) m.u = true;
  return m;
}

export const legal = (g, s) => g.turn === s && !g.over;

export function view(g, s) {
  const mine = s != null && s >= 0;
  return {
    n: g.n, opts: g.opts, top: g.pile.at(-1), under: g.pile.slice(-4, -1), color: g.color, turn: g.turn, dir: g.dir, pending: g.pending,
    left: g.deck.length, counts: g.hands.map((h) => h.length), called: g.called, risk: g.risk, out: g.out, over: g.over,
    hand: mine ? g.hands[s] : [], can: mine && g.turn === s && !g.over ? canPlay(g, s) : [], drawn: mine && g.turn === s ? g.drawn : null,
    show: g.over ? g.hands : null,
  };
}
export const seen = (e, s) => (e.cards ? { ...e, cards: e.s === s ? e.cards : undefined } : e);

export const through = (g, s) => g.out.includes(s); // whose game is over for good
export function result(g) {
  if (!g.over) return null;
  const score = (s) => g.hands[s].reduce((n, id) => n + points(id), 0);
  if (g.opts.team) { const w = g.out[0]; return [[w, (w + 2) % 4], [(w + 1) % 4, (w + 3) % 4]]; }
  const rest = alive(g).sort((a, b) => score(a) - score(b));
  return [...g.out, ...rest].map((s) => [s]);
}

const SPAN = { play: 420, draw: 380, swap: 900, rotate: 900, caught: 900, skip: 350, reverse: 350, stack: 250, uno: 300, jump: 300, out: 500, shuffle: 300 };
export const span = (ev) => ev.reduce((t, e) => t + (SPAN[e.e] || 0), 0);
