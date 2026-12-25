import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../server/games/index.js';
import { CARDS } from '../public/js/cards.js';
import { SAFE, cell, path } from '../server/games/ludo.js';

// A repeatable random source.
const seeded = (seed) => (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
const card = (c, v) => CARDS.findIndex((x) => x.c === c && x.v === v);
const refuses = (g, s, m, text) => assert.throws(() => g.act(g.s, s, m, seeded(1)), text ? { message: text } : undefined);

function check(key, g, n) {
  if (key === 'uno') {
    const all = [...g.deck, ...g.pile, ...g.hands.flat()];
    assert.equal(all.length, 108);
    assert.equal(new Set(all).size, 108, 'every card is somewhere exactly once');
  }
  if (key === 'ludo') for (const p of g.pos.flat()) assert.ok(p >= -1 && p <= GAMES.ludo.board(n).home);
  if (key === 'snakes') for (const p of g.pos) assert.ok(p >= 0 && p <= g.size);
  assert.ok(g.turn >= 0 && g.turn < n);
}

for (const [key, G] of Object.entries(GAMES)) {
  if (G.phased) continue; // Mafia has tests of its own
  for (const [mode, { opts, seats }] of Object.entries(G.modes)) {
    test(`${key} ${mode}: computer players always finish`, () => {
      const lengths = [];
      for (let seed = 1; seed <= 40; seed++) {
        for (const places of [false, true]) {
          const rnd = seeded(seed * 7919), n = seats || G.min + (seed % (G.max - G.min + 1));
          const g = G.create(n, { ...opts, places: places || opts.places }, rnd);
          let moves = 0;
          while (!g.over) {
            const s = g.turn, m = (G.forced(g)) || G.bot(g, s, rnd);
            const ev = G.act(g, s, m, rnd);
            assert.ok(Array.isArray(ev) && G.span(ev) >= 0);
            JSON.stringify(G.view(g, s));
            check(key, g, n);
            assert.ok(++moves < (key === 'ludo' ? 90000 : 20000), `still going: seed ${seed}, ${n} players`);
          }
          lengths.push(moves);
          const r = G.result(g);
          assert.deepEqual(r.flat().sort((a, b) => a - b), [...Array(n).keys()], 'everyone gets a place');
        }
      }
      const avg = lengths.reduce((a, b) => a + b) / lengths.length;
      console.log(`  ${key} ${mode}: ${Math.round(avg)} moves on average`);
    });
  }
  test(`${key}: junk from a client never breaks a game`, () => {
    const rnd = seeded(5), g = G.create(2, {}, rnd);
    const before = JSON.stringify(g);
    for (const m of [{}, { a: 'play' }, { a: 'play', c: 'x' }, { a: 'play', c: -1 }, { a: 'play', c: 999 }, { a: 'move', i: 99 }, { a: 'move', i: '__proto__' }, { a: 'use', k: 'swap', to: 1e9 }, { a: 'constructor' }, { a: 'pass' }, { a: 'catch' }]) assert.throws(() => G.act(g, g.turn, m, rnd));
    assert.equal(JSON.stringify(g), before);
    for (const a of ['roll', 'draw']) assert.throws(() => G.act(g, 1 - g.turn, { a }, rnd));
  });
}

test('uno: draw cards, stacking, the uno call and secrets', () => {
  const U = GAMES.uno, rnd = seeded(3);
  const set = (opts, hands) => {
    const g = U.create(hands.length, opts, rnd), all = hands.flat();
    g.pile = [card('r', '5')]; g.color = 'r'; g.turn = 0; g.dir = 1;
    g.hands = hands.map((h) => h.slice());
    g.deck = CARDS.map((_, i) => i).filter((i) => !all.includes(i) && i !== g.pile[0]);
    return g;
  };
  let g = set({}, [[card('r', 'd'), card('b', '1'), card('b', '2')], [card('g', '1')], [card('g', '2')]]);
  U.act(g, 0, { a: 'play', c: card('r', 'd') }, rnd);
  assert.equal(g.hands[1].length, 3); assert.equal(g.turn, 2);
  g = set({ stack: true }, [[card('r', 'd'), card('b', '1'), card('b', '2')], [card('g', 'd'), card('g', '1'), card('g', '3')], [card('g', '2')]]);
  U.act(g, 0, { a: 'play', c: card('r', 'd') }, rnd);
  assert.throws(() => U.act(g, 1, { a: 'play', c: card('g', '1') }, rnd));
  U.act(g, 1, { a: 'play', c: card('g', 'd') }, rnd);
  assert.equal(g.pending, 4); assert.deepEqual(U.forced(g), { a: 'draw' });
  U.act(g, 2, { a: 'draw' }, rnd);
  assert.equal(g.hands[2].length, 5); assert.equal(g.turn, 0);
  g = set({}, [[card('r', '1'), card('b', '1')], [card('g', '1'), card('g', '3')]]);
  U.act(g, 0, { a: 'play', c: card('r', '1') }, rnd);
  assert.equal(g.risk, 0);
  U.act(g, 1, { a: 'catch' }, rnd);
  assert.equal(g.hands[0].length, 3);
  g = set({}, [[card('r', '1'), card('b', '1')], [card('g', '1'), card('g', '3')]]);
  U.act(g, 0, { a: 'uno' }, rnd);
  U.act(g, 0, { a: 'play', c: card('r', '1') }, rnd);
  assert.equal(g.risk, null); assert.throws(() => U.act(g, 1, { a: 'catch' }, rnd));
  const v = JSON.stringify(U.view(g, 1));
  assert.ok(!('hands' in U.view(g, 1)) && !v.includes('"deck"'));
  assert.equal(U.seen({ e: 'draw', s: 0, cards: [1] }, 1).cards, undefined);
  assert.throws(() => U.act(g, 1, { a: 'play', c: card('g', '3') }, rnd));
});

test('ludo: starting, capturing, safe squares and the home lane', () => {
  const L = GAMES.ludo, g = L.create(4, { tokens: 4 }, () => 0);
  assert.equal(path(g, 0, 0, 5), null); assert.deepEqual(path(g, 0, 0, 6), [0]);
  g.pos[0][0] = 3; g.pos[1][0] = 47; // 47 + 13 = square 60 % 52 = 8, safe
  assert.equal(cell(g, 1, 47), 8); assert.ok(SAFE.includes(8));
  g.pos[1][0] = 44; // square 5
  g.turn = 0; L.act(g, 0, { a: 'roll' }, () => 1);
  const ev = L.act(g, 0, { a: 'move', i: 0 }, () => 1);
  assert.equal(g.pos[1][0], -1); assert.ok(ev.some((e) => e.e === 'hit')); assert.equal(g.turn, 0, 'a capture earns another roll');
  g.pos[0][0] = 49;
  assert.deepEqual(path(g, 0, 0, 3), [50, 52, 53]);
  g.pos[0][0] = 55; assert.equal(path(g, 0, 0, 3), null); assert.deepEqual(path(g, 0, 0, 2), [56, 57]);
  const h = L.create(2, { tokens: 4, hunt: true }, () => 0);
  h.pos[0][0] = 50; assert.deepEqual(path(h, 0, 0, 3), [51, 0, 1]);
  h.hits[0] = 1; assert.deepEqual(path(h, 0, 0, 3), [52, 53, 54]);
});

test('snakes: snakes, ladders, bouncing and boards', () => {
  const S = GAMES.snakes, g = S.create(2, { small: true }, () => 0);
  g.turn = 0; S.act(g, 0, { a: 'roll' }, () => 3); assert.equal(g.pos[0], 14);
  g.turn = 0; g.pos[0] = 98 - 3; S.act(g, 0, { a: 'roll' }, () => 2); assert.equal(g.pos[0], 78);
  g.turn = 0; g.pos[0] = 97; S.act(g, 0, { a: 'roll' }, () => 4); assert.equal(g.pos[0], 78, '97 + 5 bounces to 98, a snake');
  g.turn = 0; g.pos[0] = 97; S.act(g, 0, { a: 'roll' }, () => 2); assert.ok(g.over);
  for (let i = 1; i < 60; i++) {
    const b = S.board(seeded(i * 31)), ends = [...Object.entries(b.snakes), ...Object.entries(b.ladders)].flat().map(Number);
    assert.equal(new Set(ends).size, ends.length); assert.equal(ends.length, 30, `board ${i}`);
    for (const [a, z] of Object.entries(b.snakes)) assert.ok(+a > z);
    for (const [a, z] of Object.entries(b.ladders)) assert.ok(+a < z);
  }
});

test('snakes: the big map with 150 squares', () => {
  const S = GAMES.snakes, g = S.create(12, {}, () => 0);
  assert.equal(S.max, 12); assert.equal(g.size, 150);
  g.turn = 0; g.pos[0] = 99; S.act(g, 0, { a: 'roll' }, () => 0); assert.equal(g.pos[0], 141, 'square 100 is a ladder here, not the end');
  g.turn = 0; g.pos[0] = 146; S.act(g, 0, { a: 'roll' }, () => 4); assert.equal(g.pos[0], 149, '146 + 5 bounces back');
  g.turn = 0; S.act(g, 0, { a: 'roll' }, () => 0); assert.ok(g.over); assert.equal(S.result(g)[0][0], 0); assert.equal(S.result(g).length, 12);
  const fine = (b, n) => {
    const ends = [...Object.entries(b.snakes), ...Object.entries(b.ladders)].flat().map(Number);
    assert.equal(new Set([1, 150, ...ends]).size, ends.length + 2, `board ${n}`); assert.equal(ends.length, 42); assert.ok(ends.every((x) => x > 1 && x < 150));
    for (const [a, z] of Object.entries(b.snakes)) assert.ok(+a > z);
    for (const [a, z] of Object.entries(b.ladders)) assert.ok(+a < z);
  };
  fine(g.board, 'classic'); for (let i = 1; i < 60; i++) fine(S.board(seeded(i * 31), [], 150), i);
  // Every place: with many players until three are home.
  const p = S.create(6, { places: true }, () => 0);
  for (const s of [2, 4, 5]) { assert.ok(!p.over); p.turn = s; p.pos[s] = 149; S.act(p, s, { a: 'roll' }, () => 0); }
  assert.ok(p.over); assert.deepEqual(S.result(p).slice(0, 3), [[2], [4], [5]]);
  // A game that was saved before the big map goes on with its 100 squares.
  const old = S.create(2, { small: true }, () => 0); delete old.size; old.turn = 0; old.pos[0] = 99; S.act(old, 0, { a: 'roll' }, () => 0); assert.ok(old.over); assert.equal(S.view(old).size, 100);
});

test('ludo boards: one closed way around, every square once, in bounds', () => {
  const { board } = GAMES.ludo;
  for (const n of [2, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    const b = board(n), key = ([x, y]) => `${x},${y}`, all = [...b.track, ...b.lane.flat()];
    assert.equal(b.arms, Math.max(4, n + (n % 2)));
    for (const [x, y] of all) assert.ok(x >= 0 && y >= 0 && x < b.W && y < b.H && Number.isInteger(x) && Number.isInteger(y));
    b.track.forEach(([x, y], i) => { const [u, v] = b.track[(i + 1) % b.track.length]; assert.equal(Math.max(Math.abs(x - u), Math.abs(y - v)), 1, 'the next square is a neighbour'); });
    // the squares under the yards belong to nothing else
    for (const [x, y, w, h] of b.yard) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) all.push([x + i, y + j]);
    assert.equal(new Set(all.map(key)).size, all.length, 'nothing lies on top of something else');
    b.start.forEach((s, c) => { const [x, y] = b.lane[c][0], [u, v] = b.track[(s + b.track.length - 2) % b.track.length]; assert.equal(Math.abs(x - u) + Math.abs(y - v), 1, 'the home lane begins where the lap ends'); });
    assert.equal(b.safe.length, b.arms * 2);
  }
});

test('ludo with five to twelve: bigger board, four tokens each, three home end it', () => {
  const L = GAMES.ludo;
  for (let n = 5; n <= 12; n++) {
    const b = L.board(n), T = b.track.length, g = L.create(n, { tokens: 4, places: true, single: true, fast: true }, () => 0);
    assert.deepEqual(g.pos, Array(n).fill([0])); assert.deepEqual(L.create(n, L.modes.classic.opts, () => 0).pos, Array(n).fill([-1, -1, -1, -1]));
    assert.equal(new Set(g.pos.map((_, s) => cell(g, s, 0))).size, n, 'every start is another square');
    g.pos[0][0] = T - 2; assert.deepEqual(path(g, 0, 0, 1), [T]); assert.equal(path(g, 0, 0, 6), null);
    // captured on an open square, and back with a one
    g.pos[0][0] = 0; g.pos[1][0] = T - b.start[1] + 1; assert.equal(cell(g, 1, g.pos[1][0]), 1); g.turn = 0;
    L.act(g, 0, { a: 'roll' }, () => 0); L.act(g, 0, { a: 'move', i: 0 }, () => 0); assert.equal(g.pos[1][0], -1);
    assert.deepEqual(path(g, 1, 0, 1), [0]); assert.equal(path(g, 1, 0, 3), null);
    g.out = [2, 3]; g.pos[2][0] = g.pos[3][0] = b.home; g.pos[0][0] = b.home - 1; g.turn = 0; g.phase = 'roll';
    L.act(g, 0, { a: 'roll' }, () => 0); L.act(g, 0, { a: 'move', i: 0 }, () => 0);
    assert.ok(g.over); assert.deepEqual(L.result(g).slice(0, 3).flat(), [2, 3, 0]); assert.equal(L.result(g).flat().length, n);
  }
  assert.deepEqual([L.HOME, ...SAFE], [57, 0, 8, 13, 21, 26, 34, 39, 47]);
});

test('ludo: nobody leaves the yard without a six, in every mode and at every table', () => {
  const L = GAMES.ludo;
  for (const { opts, seats } of Object.values(L.modes)) for (const n of seats ? [seats] : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    const g = L.create(n, opts, () => 0), before = JSON.stringify(g.pos);
    assert.ok(g.pos.flat().every((p) => p === -1));
    for (const die of [1, 2, 3, 4, 5]) for (let i = 0; i < n; i++) { L.act(g, g.turn, { a: 'roll' }, () => die - 1); assert.equal(JSON.stringify(g.pos), before); assert.equal(g.phase, 'roll'); }
    const s = g.turn; L.act(g, s, { a: 'roll' }, () => 5); assert.equal(g.phase, 'move'); L.act(g, s, { a: 'move', i: 1 }, () => 0); assert.equal(g.pos[s][1], 0);
  }
});

test('ludo short game: four tokens, two home are enough', () => {
  const L = GAMES.ludo, { home } = L.board(8);
  for (const short of [true, false]) {
    const g = L.create(8, { ...L.modes.classic.opts, places: false, short }, () => 0);
    g.pos[0] = [home, home - 1, 5, -1]; g.turn = 0;
    L.act(g, 0, { a: 'roll' }, () => 0); L.act(g, 0, { a: 'move', i: 1 }, () => 0);
    assert.equal(g.over, short); if (short) assert.equal(L.result(g)[0][0], 0);
  }
});

test('ludo: after an hour the player who got furthest wins', () => {
  const L = GAMES.ludo;
  for (const mode of ['classic', 'team']) {
    const n = mode === 'team' ? 4 : 12, g = L.create(n, L.modes[mode].opts, () => 0);
    g.pos[3] = [20, 5, -1, -1]; g.pos[1] = [9, -1, -1, -1]; g.turn = 0;
    L.act(g, 0, { a: 'roll' }, () => 1); assert.ok(!g.over); assert.ok(L.view(g).left > 3500e3);
    g.ends = Date.now() - 1; const ev = L.act(g, 1, { a: 'roll' }, () => 1); L.act(g, 1, { a: 'move', i: 0 }, () => 1);
    assert.ok(g.over); assert.deepEqual(L.result(g)[0], mode === 'team' ? [1, 3] : [3]); assert.equal(L.result(g).flat().length, n); assert.ok(ev);
  }
});
