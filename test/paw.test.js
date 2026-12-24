import test from 'node:test';
import assert from 'node:assert/strict';
import * as paw from '../server/games/paw.js';
const rnd = () => 0;
const pick = (g, s, i) => paw.act(g, s, { a: 'raid', i, v: g.step });

test('only the owner sees a pick, only totals appear after scouting', () => {
  const g = paw.create(3, {}, rnd);
  pick(g, 0, 1);
  for (const s of [-1, 1]) {
    const v = paw.view(g, s);
    assert.equal(v.mine, null);
    assert.equal(v.scan, null);
    assert.equal(v.picks, undefined);
  }
  assert.equal(paw.view(g, 0).mine, 1);
  assert.throws(() => pick(g, 0, 2));
  for (const i of [-1, 3, '1', 0.5, null]) assert.throws(() => pick(g, 1, i));
  pick(g, 1, 0); pick(g, 2, 1);
  assert.ok(paw.ready(g, [0, 1, 2]));
  paw.tick(g, rnd);
  assert.throws(() => paw.act(g, 0, { a: 'raid', i: 2, v: 1 }));
  pick(g, 0, 2);
  const v = paw.view(g, 1);
  assert.deepEqual(v.scan, [1, 2, 0]);
  assert.equal(v.routes, null);
  assert.equal(v.landings, null);
  assert.equal(v.mine, null);
});

test('switches, crowd bust, carry, stay bonus and tied ranks', () => {
  const g = paw.create(4, {}, rnd);
  [0, 1, 2, 1].forEach((i, s) => pick(g, s, i));
  paw.tick(g, rnd);
  [0, 0, 2, 2].forEach((i, s) => pick(g, s, i));
  paw.tick(g, rnd);
  assert.deepEqual(g.gains, [0, 0, 7, 5]);
  assert.deepEqual(paw.result(g), [[2], [3], [0, 1]]);
  assert.throws(() => pick(g, 1, 2));
  paw.tick(g, rnd);
  assert.deepEqual(g.vaults.map(v => v.loot), [13, 10, 5]);
});

test('timeouts, recovery and double finale work at every table size and mode', () => {
  for (const mode of Object.values(paw.modes)) for (let n = 2; n <= 12; n++) {
    let g = paw.create(n, { ...mode.opts, jackpot: true }, rnd);
    for (let i = 0; i < g.rounds * 3; i++) {
      if (g.phase === 'scout') paw.act(g, 0, paw.bot(g, 0, rnd));
      if (g.round === g.rounds) assert.equal(g.bonus, 4);
      g = JSON.parse(JSON.stringify(g));
      paw.tick(g, rnd);
      if (g.phase === 'reveal') assert.deepEqual(g.routes, g.picks);
    }
    assert.ok(g.over);
    assert.equal(paw.result(g).flat().length, n);
    assert.ok(g.scores.every(Number.isFinite));
  }
});

test('a Ghost Ping affects the scan only and can be spent just once', () => {
  const ping = g => paw.act(g, 0, { a: 'raid', i: 0, v: g.step, k: 'ping' });
  assert.throws(() => ping(paw.create(2, {}, rnd)));
  const g = paw.create(2, { ghost: true }, rnd);
  ping(g);
  assert.ok(paw.view(g, 0).pinged);
  assert.equal(paw.view(g, 1).pinged, false);
  pick(g, 1, 1);
  paw.tick(g, rnd);
  assert.deepEqual(paw.view(g, 1).scan, [2, 1, 0]);
  assert.equal(paw.view(g, -1).fakes, null);
  assert.throws(() => paw.act(g, 1, { a: 'raid', i: 1, v: g.step, k: 'ping' }));
  pick(g, 0, 0);
  pick(g, 1, 1);
  paw.tick(g, rnd);
  assert.deepEqual(g.gains, [12, 9]);
  assert.deepEqual(paw.view(g, -1).scan, [1, 1, 0]);
  assert.deepEqual(paw.view(g, -1).fakes, [1, 0, 0]);
  paw.tick(g, rnd);
  assert.throws(() => ping(g));
  assert.deepEqual(g.pings, []);
  assert.ok(paw.view(g, 1).available);
});
