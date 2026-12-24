import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../server/games/mafia.js';
import { ROLES } from '../public/js/roles.js';

const seeded = (seed) => (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
const set = (roles, opts = {}) => { const g = M.create(roles.length, opts, seeded(1)); g.roles = roles; return g; };
const go = (g, moves, rnd = seeded(2)) => { const ev = []; for (const [s, m] of moves) ev.push(...M.act(g, s, m, rnd)); ev.push(...M.tick(g, rnd)); return ev; };
const n = (to, k) => ({ a: 'night', to, k }), v = (to) => ({ a: 'vote', to }), j = (k) => ({ a: 'judge', k });
const BASE = ['don', 'mafia', 'doctor', 'detective', 'townie', 'townie', 'townie', 'jester', 'bomber'];

for (const [mode, { opts }] of Object.entries(M.modes)) {
  test(`mafia ${mode}: computer players always finish, nothing leaks`, () => {
    const wins = {}; let days = 0, games = 0;
    for (let seed = 1; seed <= 40; seed++) for (let size = M.min; size <= M.max; size++) {
      const rnd = seeded(seed * 7919 + size), g = M.create(size, opts, rnd);
      assert.equal(g.roles.length, size);
      for (let i = 0; !g.over; i++) {
        assert.ok(i < 300, 'still going');
        const step = g.step;
        for (let s = 0; s < size && g.step === step && !g.over; s++) { const m = M.bot(g, s, rnd); if (m) M.act(g, s, m, rnd); }
        for (let s = -1; s < size; s++) {
          const x = M.view(g, s), bad = s >= 0 && M.isMafia(g, s);
          JSON.stringify(x);
          if (!g.over) x.roles.forEach((r, o) => { if (r && o !== s && !(bad && M.isMafia(g, o))) assert.ok(!g.alive[o] && !g.opts.hide, 'a role was shown'); });
          if (!bad && !g.over) for (const o of Object.keys(x.acts)) assert.equal(+o, s);
        }
        if (g.step === step && !g.over) M.tick(g, rnd);
      }
      const r = M.result(g);
      assert.deepEqual(r.flat().sort((a, b) => a - b), [...Array(size).keys()]);
      wins[g.win] = (wins[g.win] || 0) + 1; days += g.day; games++;
    }
    console.log(`  ${mode}: ${(days / games).toFixed(1)} days`, JSON.stringify(wins));
    assert.ok(wins.town > games * 0.1 && wins.mafia > games * 0.1, 'both sides can win');
  });
}

test('mafia: the night', () => {
  let g = set([...BASE]);
  let ev = go(g, [[0, n(4)], [1, n(5)], [2, n(6)], [3, n(1, 'check')]]);
  assert.equal(g.alive[4], false); assert.equal(g.alive[5], true); assert.equal(g.phase, 'day');
  assert.equal(g.notes[3].find((x) => x.k === 'check').r, 'mafia');
  assert.equal(M.seen(ev.find((e) => e.e === 'note'), 5, g), null);
  g = set([...BASE]); ev = go(g, [[0, n(4)], [2, n(4)]]); assert.ok(g.alive[4]); assert.ok(ev.some((e) => e.e === 'saved'));
  g = set([...BASE]); g.roles[4] = 'singer'; go(g, [[0, n(5)], [1, n(6)], [4, n(0)]]); assert.ok(g.alive[5]); assert.equal(g.alive[6], false); // the Don was kept busy
  g = set([...BASE]); g.roles[4] = 'witness'; go(g, [[0, n(5)], [2, n(5)], [4, n(5)]]); assert.deepEqual(g.notes[4][0].who, [0, 2]);
  g = set([...BASE]); go(g, [[3, n(0, 'shoot')]]); assert.equal(g.alive[0], false); assert.equal(g.roles[1], 'don');
  g = set([...BASE]);
  for (const [s, m] of [[0, n(1)], [0, n(0)], [4, n(1)], [3, n(1)], [0, n(99)], [0, n('1')], [0, v(3)], [0, {}], [0, { a: 'constructor' }], [8, { a: 'bomb', to: 1 }]]) assert.throws(() => M.act(g, s, m, seeded(1)));
  M.act(g, 2, n(2), seeded(1)); M.tick(g, seeded(1)); M.tick(g, seeded(1)); M.tick(g, seeded(1)); assert.equal(g.phase, 'night'); assert.throws(() => M.act(g, 2, n(2), seeded(1)));
});

test('mafia: votes, the Jester and the Bomber', () => {
  const day = (g) => { go(g, []); assert.equal(g.phase, 'day'); go(g, []); assert.equal(g.phase, 'vote'); };
  let g = set([...BASE]); day(g);
  let ev = go(g, [[0, v(4)], [4, v(0)]]); assert.ok(ev.some((e) => e.e === 'split')); assert.equal(g.phase, 'night');
  g = set([...BASE]); day(g); go(g, [[0, v(7)], [1, v(7)]]); assert.equal(g.phase, 'judge'); assert.throws(() => M.act(g, 7, j('no'), seeded(1)));
  go(g, [[0, j('yes')], [1, j('no')]]); assert.ok(g.alive[7]); // a tie is a no
  g = set([...BASE]); day(g); go(g, [[0, v(7)], [1, v(7)]]); go(g, [[0, j('yes')]]); assert.equal(g.alive[7], false); assert.deepEqual(g.jest, [7]);
  g = set([...BASE]); day(g); go(g, [[0, v(8)]]); go(g, [[0, j('yes')], [1, j('yes')]]); assert.equal(g.phase, 'bomb');
  assert.throws(() => M.act(g, 0, { a: 'bomb', to: 3 }, seeded(1))); M.act(g, 8, { a: 'bomb', to: 0 }, seeded(1)); assert.equal(g.alive[0], false); assert.equal(g.phase, 'night');
  g = set(['don', 'doctor', 'townie', 'townie', 'townie']); day(g); go(g, [[1, v(0)], [2, v(0)]]); go(g, [[1, j('yes')]]); assert.equal(g.win, 'town'); assert.deepEqual(M.result(g)[0], [1, 2, 3, 4]);
  g = set([...BASE], { anon: true }); day(g); M.act(g, 0, v(4), seeded(1)); assert.deepEqual(M.view(g, 5).votes, {}); assert.equal(M.view(g, 5).tally[4], 1);
  g = set([...BASE]); for (let i = 0; i < 2; i++) { day(g); go(g, [[0, v(-1)]]); } go(g, []); assert.ok(g.alive[0]); assert.equal(g.alive[4], false); assert.equal(g.log.find((x) => x.s === 4).why, 'sleep');
});

test('mafia: who hears what', () => {
  const g = set([...BASE]);
  assert.throws(() => M.speak(g, 4, 'hello')); M.speak(g, 0, 'the townie');
  assert.equal(M.view(g, 1).chat.length, 1); for (const s of [-1, 2, 4, 7]) assert.equal(M.view(g, s).chat.length, 0);
  go(g, [[0, n(4)]]); assert.equal(M.speak(g, 4, 'it was P0')[0].e, 'last'); assert.equal(M.view(g, 5).chat.length, 1);
  M.speak(g, 4, 'psst'); assert.equal(M.view(g, 5).chat.length, 1); assert.equal(M.view(g, 4).chat.length, 2);
  for (const r of Object.values(ROLES)) assert.ok(r.name && r.about && ['town', 'mafia', 'alone'].includes(r.team));
});

test('mafia: things from the store', () => {
  const make = (gear) => { const g = M.create(9, {}, seeded(1), gear); g.roles = [...BASE]; return g; };
  let g = make([[], [], [], [], ['vest']]); go(g, [[0, n(4)]]); assert.ok(g.alive[4]); assert.deepEqual(g.spent, [{ s: 4, k: 'vest' }]);
  go(g, []); go(g, []); assert.equal(g.phase, 'night'); go(g, [[0, n(4)]]); assert.equal(g.alive[4], false);
  g = make([[], ['papers'], [], [], ['papers']]); go(g, [[3, n(1, 'check')]]); assert.equal(g.notes[3][0].r, 'townie'); assert.equal(g.notes[1][0].k, 'papers');
  assert.ok(!/gear|spent|papers/.test(JSON.stringify(M.view(g, 3))));
  let swaps = 0;
  for (let i = 0; i < 60; i++) { const x = M.create(9, {}, seeded(i * 977), [['lead']]); assert.notEqual(x.roles[0], 'townie'); swaps += x.spent.length; assert.deepEqual([...x.roles].sort(), M.deal(9, {}).sort()); }
  assert.ok(swaps > 3 && swaps < 40);
  g = M.create(5, {}, seeded(3), Array(5).fill(['lead', 'vest'])); assert.equal(g.spent.length, 0);
});
