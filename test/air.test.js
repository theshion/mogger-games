import test from 'node:test';
import assert from 'node:assert/strict';
import { easyResult, needVotes, steps } from '../public/js/airsteps.js';
import * as air from '../server/games/air.js';
import { secret, guide } from '../server/airchat.js';
import { DIALS, SWITCHES, BUTTONS, PICKS, CALLS, SCALES, PLACES, SECRETS, SAME, EASY_CALLS, EASY_SAME } from '../server/games/air-words.js';

const R = (n) => Math.floor(Math.random() * n);
const clock = (t) => { let now = 1e12; t.mock.method(Date, 'now', () => now); return (ms) => { now += ms; }; };
const table = (n, mode = 'classic', more = {}) => air.create(n, { ...air.modes[mode].opts, ...more }, R);
const to = (g, kind) => { g.jobs = [kind]; air.tick(g, R); air.tick(g, R); assert.equal(g.job.kind, kind); return g.job; };
const people = (g, role) => g.roles.map((_, s) => s).filter((s) => g.roles[s] === role);

test('words are all different, so nobody shouts an order two desks could follow', () => {
  const all = [...DIALS, ...SWITCHES, ...BUTTONS, ...PICKS.map((p) => p[0])];
  assert.equal(new Set(all.map((x) => x.toLowerCase())).size, all.length);
  for (const c of CALLS) { assert.match(c.e, /…/); assert.doesNotMatch(c.q, /…/); }
});

test('panel: an order is done by the desk that has the control, and pays', (t) => {
  clock(t);
  const g = table(4), j = to(g, 'panel'), [who, o] = Object.entries(j.orders)[0], was = g.signal;
  const ev = air.act(g, o.at, { a: 'set', i: o.i, v: o.v }, R);
  assert.deepEqual(ev[0], { e: 'done', s: o.at, to: +who });
  assert.ok(g.signal > was); assert.notEqual(j.orders[who].id, o.id);
  const c = j.desks[0].findIndex((x) => x.k === 'dial' || x.k === 'sw' || x.k === 'pick' || x.k === 'btn');
  assert.throws(() => air.act(g, 0, { a: 'set', i: 9, v: 1 }, R)); assert.ok(c >= 0);
  assert.throws(() => air.act(g, 0, { a: 'set', i: j.desks[0].findIndex((x) => x.k !== 'btn'), v: 77 }, R));
});

test('panel: an order nobody follows costs signal, the player gets a new one', (t) => {
  const pass = clock(t), g = table(4), j = to(g, 'panel'), id = j.orders[0].id, was = g.signal;
  pass(27000);
  const ev = air.pulse(g, R, []);
  assert.equal(ev.filter((e) => e.e === 'miss').length, 4); assert.ok(g.signal < was); assert.notEqual(j.orders[0].id, id);
});

test('nobody sees the order, the desk, the mark or the number of somebody else', (t) => {
  clock(t);
  for (const kind of ['panel', 'twins', 'scale', 'caller']) {
    const g = table(5), j = to(g, kind);
    for (let s = 0; s < 5; s++) {
      const v = air.view(g, s), raw = JSON.stringify(v), o = (s + 1) % 5;
      if (kind === 'panel') { assert.equal(v.job.order.id, j.orders[s].id); for (const c of j.desks[o]) assert.ok(!raw.includes(JSON.stringify(c.name))); }
      if (kind === 'twins') assert.deepEqual(v.job.mark, j.marks[s]);
      if (kind === 'scale') { assert.equal(v.job.num, j.num[s]); assert.equal(v.job.row.length, 0); }
      if (g.roles[s] === 'crew') assert.ok(!v.roles.includes('echo'), 'the crew does not know');
    }
    assert.equal(air.view(g, -1).roles.filter(Boolean).length, 0);
  }
});

test('caller: the ghost hears a hole in the question and only the first answer', (t) => {
  clock(t);
  const g = table(5), j = to(g, 'caller'), e = people(g, 'echo')[0], [a, b] = people(g, 'crew');
  assert.match(air.view(g, e).job.q, /…/); assert.doesNotMatch(air.view(g, a).job.q, /…/);
  air.speak(g, a, 'Scroll'); air.speak(g, b, 'Eat');
  assert.deepEqual(air.view(g, e).job.tip, { s: a, text: 'Scroll' }); assert.equal(air.view(g, b).job.tip, null);
  assert.ok(!JSON.stringify(air.view(g, b)).includes('Scroll'));
  for (let s = 0; s < 5; s++) if (!j.says[s]) air.speak(g, s, 'x');
  assert.ok(air.ready(g)); air.tick(g, R);
  assert.equal(g.phase, 'news'); assert.equal(g.last.says[a], 'Scroll');
});

test('twins: every crew member has a twin, the ghost has none', (t) => {
  clock(t);
  for (const n of [2, 4, 5, 8, 11]) {
    const g = table(n, n < 4 ? 'crew' : 'classic'), j = to(g, 'twins');
    for (const s of people(g, 'crew')) { assert.ok(j.twin[s].length); for (const x of j.twin[s]) assert.deepEqual(j.marks[x], j.marks[s]); }
    for (const s of people(g, 'echo')) assert.ok(!people(g, 'crew').some((x) => String(j.marks[x]) === String(j.marks[s])));
    const was = g.signal; for (const s of people(g, 'crew')) air.act(g, s, { a: 'pick', to: j.twin[s][0] }, R);
    air.tick(g, R); assert.ok(g.signal > was);
  }
});

test('scale: too early skips the lower numbers', (t) => {
  clock(t);
  const g = table(4), j = to(g, 'scale'), by = [0, 1, 2, 3].sort((a, b) => j.num[a] - j.num[b]), was = g.signal;
  assert.equal(air.act(g, by[0], { a: 'next' }, R)[0].e, 'next');
  assert.deepEqual(air.act(g, by[3], { a: 'next' }, R)[0], { e: 'slip', s: by[3], n: 2 });
  assert.ok(g.signal < was); assert.ok(air.ready(g));
});

test('sync: together pays, a late one costs, three tries', (t) => {
  const pass = clock(t), g = table(4), j = to(g, 'sync');
  let was = g.signal;
  for (let s = 0; s < 4; s++) { air.act(g, s, { a: 'live' }, R); pass(200); }
  assert.equal(j.tries[0].ok, 4); assert.ok(g.signal > was);
  assert.throws(() => air.act(g, 0, { a: 'live' }, R));
  pass(3000); was = g.signal; for (let s = 0; s < 3; s++) air.act(g, s, { a: 'live' }, R);
  pass(3200); assert.equal(air.pulse(g, R, [])[0].e, 'try'); assert.equal(j.tries[1].ok, 3); assert.ok(g.signal < was);
  pass(3000); for (let s = 0; s < 4; s++) air.act(g, s, { a: 'live' }, R);
  assert.ok(air.ready(g));
});

test('jam: only the ghost, once an hour, and the trace always has the ghost in it', (t) => {
  clock(t);
  for (let i = 0; i < 30; i++) {
    const g = table(6); to(g, 'panel');
    const e = people(g, 'echo')[0], c = people(g, 'crew')[0];
    assert.throws(() => air.act(g, c, { a: 'jam', to: e }, R), /Only the ghost/);
    air.act(g, e, { a: 'jam', to: c }, R);
    assert.throws(() => air.act(g, e, { a: 'jam', to: c }, R));
    assert.ok(g.traces[0].set.includes(e)); assert.equal(g.traces[0].set.length, 4);
    assert.ok(air.view(g, c).job.jam > 0);
  }
});

test('votes: more than half cuts a line, the last ghost ends the game, a wrong cut costs', (t) => {
  clock(t);
  const start = () => { const g = table(5); g.hour = 1; to(g, 'panel'); air.tick(g, R); assert.equal(g.phase, 'news'); air.tick(g, R); assert.equal(g.phase, 'talk'); return g; };
  let g = start(), e = people(g, 'echo')[0], crew = people(g, 'crew');
  for (const s of crew) air.act(g, s, { a: 'vote', to: e }, R);
  air.tick(g, R); assert.equal(g.win, 'found'); assert.deepEqual(air.result(g)[0].sort(), crew);
  g = start(); e = people(g, 'echo')[0]; crew = people(g, 'crew'); const was = g.signal;
  for (const s of [e, crew[1], crew[2]]) air.act(g, s, { a: 'vote', to: crew[0] }, R);
  air.tick(g, R); assert.equal(g.phase, 'cut'); assert.equal(g.signal, was - 15); assert.ok(!g.gone.length);
  air.tick(g, R); air.tick(g, R); assert.ok(g.job.desks?.[crew[0]] || g.job, 'still works');
  g = start(); air.act(g, 0, { a: 'vote', to: 1 }, R); air.act(g, 2, { a: 'vote', to: 1 }, R);
  air.tick(g, R); assert.equal(g.phase, 'brief', 'two of five are not enough');
});

test('whole nights with computers end, whoever plays', (t) => {
  const pass = clock(t);
  for (const [mode, n, chat] of [['classic', 4], ['classic', 12], ['short', 6], ['haunted', 9], ['crew', 2], ['crew', 7], ['long', 5], ['classic', 5, 1], ['long', 10, 1], ['crew', 3, 1]]) {
    const g = table(n, mode, { talk: 20, ...(chat ? { chat: true } : {}) }), all = [...Array(n).keys()];
    let step = g.step, left = g.len * 1000, i = 0;
    for (; !g.over && i < 40000; i++) {
      pass(300); left -= 300; air.pulse(g, R, all);
      if (g.over) break;
      if (g.phase === 'talk') for (const s of all) { const m = air.bot(g, s, R); if (m) air.act(g, s, m, R); }
      if (g.step !== step) { step = g.step; left = g.len * 1000; }
      if (left <= 0 || (g.phase !== 'job' && air.ready(g, all))) air.tick(g, R);
      if (i % 50 === 0) for (const s of [-1, ...all]) assert.ok(JSON.stringify(air.view(g, s)).length < 9000);
    }
    assert.ok(g.over, `${mode} ${n} stuck in ${g.phase}`);
    assert.equal(air.result(g).flat().length, n); assert.ok(air.awards(g).length <= 3);
  }
});

test('same: more than half on one person pays, no vote after the first hour', (t) => {
  clock(t);
  const g = table(5), j = to(g, 'same'), was = g.signal;
  for (let s = 0; s < 4; s++) air.act(g, s, { a: 'pick', to: 2 }, R);
  assert.ok(!air.ready(g)); air.act(g, 4, { a: 'pick', to: 1 }, R); assert.ok(air.ready(g)); assert.ok(SAME[j.t]);
  air.tick(g, R); assert.equal(g.last.most, 4); assert.ok(g.signal > was);
  air.tick(g, R); assert.equal(g.phase, 'brief');
});

test('word: the ghost only sees the four choices, and winning means it guessed wrong', (t) => {
  clock(t);
  for (const right of [true, false]) {
    const g = table(5), j = to(g, 'word'), e = people(g, 'echo')[0], was = g.signal, v = air.view(g, e).job;
    assert.equal(v.w, null); assert.equal(v.blind, true); assert.equal(v.of.length, 4);
    for (const s of people(g, 'crew')) { assert.equal(air.view(g, s).job.w, j.of[j.w]); assert.equal(air.view(g, s).job.blind, false); air.act(g, s, { a: 'pick', to: j.w }, R); }
    assert.throws(() => air.act(g, e, { a: 'pick', to: 4 }, R)); air.act(g, e, { a: 'pick', to: right ? j.w : (j.w + 1) % 4 }, R);
    air.tick(g, R); assert.equal(g.last.won, !right); assert.equal(g.signal > was, !right); assert.equal(g.last.blind, null);
  }
});

test('group chat: only rounds without a fast clock, and every secret fits into the small window', (t) => {
  clock(t);
  for (let i = 0; i < 40; i++) for (const mode of ['classic', 'long', 'crew', 'haunted']) assert.ok(table(6, mode, { chat: true }).jobs.every((k) => k !== 'panel' && k !== 'sync'));
  const names = Array.from({ length: 12 }, (_, i) => ({ name: `Somebody with a name ${i}` }));
  for (const [kind, n] of [['twins', PLACES.length], ['scale', SCALES.length], ['caller', CALLS.length], ['word', SECRETS.length * 4]]) for (let x = 0; x < n; x++) {
    const g = table(12, 'haunted', { chat: true }); g.jobs = [kind]; air.tick(g, R);
    if (kind === 'word') { g.job.t = x >> 2; g.job.of = Object.keys(SECRETS[x >> 2].w); g.job.w = x % 4; } else if (kind === 'twins') g.job.marks[0] = PLACES[x]; else g.job.t = x;
    for (const s of [0, people(g, 'echo')[0], people(g, 'crew')[0]]) { const text = secret({ g, seats: names }, s); assert.ok(text.length <= 200, `${text.length} ${text}`); if (kind === 'word' && g.roles[s] === 'echo') assert.ok(!text.includes(g.job.of[x % 4])); }
  }
});

// A group gets the same three tasks, with its briefing in the message itself.
function nextTask(g, kind) {
  air.tick(g, R);
  if (!g.opts.chat) {
    assert.equal(air.view(g, 0).next, kind);
    air.tick(g, R);
  }
  assert.equal(g.job.kind, kind);
}

function easyVote(n, chat, together = true) {
  const g = table(n, 'easy', { chat }), everyone = g.roles.map((_, i) => i);
  const [ghost] = people(g, 'echo'), [crew] = people(g, 'crew');
  assert.equal(people(g, 'echo').length, 1);
  assert.equal(air.view(g, crew).roles[ghost], null);
  assert.match(secret({ g }, ghost), /Tum Ghost ho/);
  assert.match(secret({ g }, crew), /Tum Crew ho/);
  nextTask(g, 'same');
  assert.ok(EASY_SAME.includes(air.view(g, -1).job.q));
  assert.ok(steps(g, 'same')[1][2].includes(needVotes(n)));
  assert.equal(steps(air.view(g, ghost), 'same', ghost)[0], 'Alag naam chuno');
  assert.throws(() => air.act(g, crew, { a: 'vote', to: ghost }, R));
  for (const s of everyone) air.act(g, s, { a: 'pick', to: together ? 0 : s }, R);
  air.tick(g, R);
  assert.equal(g.phase, 'news');
  assert.equal(g.last.delta > 0, together);
  nextTask(g, 'caller');
  const { q, e } = EASY_CALLS[g.job.t];
  assert.equal(air.view(g, -1).job.q, '');
  assert.doesNotMatch(steps(air.view(g, crew), 'caller', crew)[1].join(' '), /Show the question/);
  if (chat) assert.match(steps(g, 'caller')[1].join(' '), /Show the question/);
  assert.equal(air.view(g, ghost).job.q, e);
  assert.equal(air.view(g, crew).job.q, q);
  assert.ok(!secret({ g }, ghost).includes(q));
  assert.ok(secret({ g }, crew).includes(q));
  assert.equal(air.ready(g, everyone), false);
  for (const s of everyone) air.speak(g, s, 'Answer ' + s);
  assert.ok(air.ready(g, everyone));
  air.tick(g, R);
  if (!chat) air.tick(g, R);
  assert.equal(g.phase, 'talk');
  assert.equal(g.last.q, q);
  assert.equal(g.last.says[ghost], 'Answer ' + ghost);
  return { g, everyone, ghost, crew };
}

for (const chat of [false, true]) {
  const kind = chat ? 'group' : 'app';
  test('Easy ' + kind + ' · catching the only ghost ends the game before round 3', () => {
    const { g, ghost, crew } = easyVote(4, chat);
    for (const s of people(g, 'crew')) air.act(g, s, { a: 'vote', to: ghost }, R);
    air.act(g, ghost, { a: 'vote', to: crew }, R);
    air.tick(g, R);
    assert.equal(g.win, 'found');
    assert.match(easyResult(air.view(g, crew)), /Ghost pakda/);
  });

  test('Easy ' + kind + ' · half the votes are not enough, hidden word decides the result', () => {
    for (const correct of [true, false]) {
      const { g, everyone, ghost, crew } = easyVote(12, chat, false);
      const votes = people(g, 'crew').slice(0, 6);
      for (const s of everyone) air.act(g, s, { a: 'vote', to: votes.includes(s) ? ghost : -1 }, R);
      nextTask(g, 'word');
      assert.deepEqual(g.cut, []);
      const { of, w } = g.job;
      assert.equal(air.view(g, crew).job.w, of[w]);
      assert.equal(air.view(g, ghost).job.w, null);
      assert.equal(air.view(g, -1).job.w, null);
      assert.ok(!secret({ g }, ghost).includes('Tumhara word'));
      for (const s of everyone) air.act(g, s, { a: 'pick', to: s === ghost && !correct ? (w + 1) % 4 : w }, R);
      air.tick(g, R);
      assert.ok(g.over);
      assert.equal(g.win, correct ? 'echo' : 'crew');
      assert.ok(easyResult(air.view(g, ghost)).includes(of[w]));
    }
  });

  test('Easy ' + kind + ' · a wrong majority costs 15 signal and can end the game', () => {
    for (const together of [true, false]) {
      const { g, crew, everyone } = easyVote(4, chat, together);
      const before = g.signal;
      for (const s of everyone) air.act(g, s, { a: 'vote', to: s === crew ? -1 : crew }, R);
      air.tick(g, R);
      assert.equal(g.signal, Math.max(0, before - 15));
      if (together) assert.equal(g.phase, chat ? 'job' : 'cut');
      else assert.equal(g.win, 'echo');
    }
  });
}

test('Easy · public guide has examples and each Telegram question fits a private popup', () => {
  assert.match(guide(), /Practice karo/);
  assert.match(guide(), /Ye vote nahi hai/);
  const g = table(4, 'easy', { chat: true });
  g.jobs = ['caller'];
  air.tick(g, R);
  for (const [i, c] of EASY_CALLS.entries()) {
    g.job.t = i;
    assert.match(c.e, /…/);
    assert.doesNotMatch(c.q, /…/);
    for (let s = 0; s < g.n; s++) assert.ok(secret({ g }, s).length <= 200);
  }
});
