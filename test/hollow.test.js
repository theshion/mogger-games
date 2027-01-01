// Hollow: the hotel, the rules, what must stay secret, and a night on a real server.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import * as H from '../server/games/hollow.js';
import { JOBS, MIRRORS, BELL, FUSES, VALVES, SEATS, DOORS, ROOMS, POWERS, W, H as TALL, open, step, clear, cellAt } from '../public/js/hollowmap.js';
import * as M from '../public/js/hollowmap.js';
import { headline, why, score } from '../public/js/hollowtext.js';

const rng = (a) => (n) => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
const night = (n = 6, opts = {}, seed = 1) => { const rnd = rng(seed), g = H.create(n, { talk: 30, ...opts }, rnd); for (let i = 0; i < 200 && !['roam', 'hide'].includes(g.phase); i++) H.tick(g, 100, rnd); return { g, rnd, foe: g.roles.indexOf('hollow'), one: g.roles.findIndex((r) => r !== 'hollow') }; };
const at = (g, s, x, y) => { g.pos[s] = [x, y]; g.room[s] = 1; };
const act = (x, s, m) => H.act(x.g, s, m, x.rnd);

test('every place in the hotel can be reached', () => {
  const key = (x, y) => `${x},${y}`, seen = new Set([key(58, 60)]), q = [[58, 60]];
  for (const [x, y] of q) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(x + a, y + b); if (!seen.has(k) && open((x + a) / 2, (y + b) / 2)) { seen.add(k); q.push([x + a, y + b]); } }
  const near = (p, d = 1.7) => q.some(([x, y]) => Math.hypot(x / 2 - p.x, y / 2 - p.y) < d && clear(x / 2, y / 2, p.x, p.y));
  for (const p of [...JOBS, ...MIRRORS, BELL, FUSES, ...VALVES]) assert.ok(near(p, 1.2), `${p.name || p.room || 'place'} at ${p.x} ${p.y}`);
  for (const r of ROOMS) assert.ok(near({ x: r.x + r.w / 2, y: r.y + r.h / 2 }, 5), r.name);
  for (const [x, y] of SEATS) assert.ok(open(x, y));
  for (const r of ROOMS) assert.ok(DOORS.some((d) => d.rooms.includes(r.id)), r.name);
});

test('the picture of the hotel is as big as the hotel', () => {
  const size = (f) => { const b = fs.readFileSync(new URL(`../public/img/${f}.webp`, import.meta.url)); assert.equal(b.toString('latin1', 12, 16), 'VP8 ', f); return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; };
  assert.deepEqual(size('hollow-map'), [W * 10, TALL * 10]);
  for (let i = 0; i * 26 < W; i++) for (let j = 0; j * 24 < TALL; j++) assert.deepEqual(size(`hollow-map${i}${j}`), [Math.min(26, W - i * 26) * 64 + 8, Math.min(24, TALL - j * 24) * 64 + 8]);
});

test('nobody walks through walls, whatever the phone says', () => {
  const x = night(), { g, one: s } = x, from = [...g.pos[s]];
  assert.equal(H.walk(g, s, from[0] + 8, from[1], 0, true), false, 'too far in one step');
  assert.deepEqual(g.pos[s], from);
  assert.equal(H.walk(g, s, NaN, 3, 0, true), false);
  at(g, s, 22.5, 25); assert.equal(H.walk(g, s, 21.6, 25, 0, true), false, 'into the wall');
  at(g, s, 29, 31); assert.equal(H.walk(g, s, 29.4, 31, 0, true), true);
  let far = 0; for (let i = 0; i < 100; i++) { const p = step(g.pos[s], 0.3, 0); if (H.walk(g, s, ...p, 0, true)) far += 1; } // without time passing there is only a little room
  assert.ok(far < 6, `${far} steps in no time`);
  const p = [29, 31], rnd = rng(4); for (let i = 0; i < 4000; i++) { const q = step(p, (rnd(100) - 50) / 90, (rnd(100) - 50) / 90); [p[0], p[1]] = q; assert.ok(open(...p) && cellAt(...p) === 0); }
});

test('the phone gets only what its player can see', () => {
  const x = night(8), { g, foe, one } = x, two = g.roles.findIndex((r, s) => r !== 'hollow' && s !== one);
  at(g, one, 5, 8); at(g, foe, 50, 45); at(g, two, 5.5, 8);
  const mine = H.snap(g, one), text = JSON.stringify(H.view(g, one));
  assert.deepEqual(mine.p.map((p) => p[0]).filter((s) => s === foe || s === two), [two]);
  assert.ok(!text.includes('hollow'), 'the role of the Hollow is in the view');
  assert.deepEqual(H.view(g, one).roles.map((r, s) => (r ? s : -1)).filter((s) => s >= 0), [one]);
  assert.ok(!('sus' in H.view(g, one)) && !('pos' in H.view(g, one)));
  at(g, foe, 5, 14.6); assert.ok(!H.snap(g, one).p.some((p) => p[0] === foe), 'through a wall');
  g.cool[foe] = 0; at(g, two, 48, 45); at(g, foe, 48.5, 45); // taken far away: nobody hears of it
  const ev = act(x, foe, { a: 'take', to: two });
  assert.equal(H.seen(ev[0], one), null); assert.ok(H.seen(ev[0], two)); assert.ok(H.view(g, one).alive[two], 'nobody knows yet');
  assert.equal(H.snap(g, one).b.length, 0); assert.equal(H.view(g, two).dead, true);
  assert.equal(H.view(g, two).roles[foe], 'hollow', 'ghosts know everything');
  assert.ok(!H.snap(g, one).p.some((p) => p[0] === two), 'living guests do not see ghosts');
  assert.ok(!JSON.stringify(H.view(g, -1)).includes('"hollow"'), 'people who watch know nothing');
});

test('taking, finding, talking, voting', () => {
  const x = night(6, {}, 3), { g, foe, rnd } = x, [a, b, c, d, e] = g.roles.map((r, s) => (r === 'hollow' ? -1 : s)).filter((s) => s >= 0);
  assert.throws(() => act(x, a, { a: 'take', to: b })); at(g, foe, 6, 8); at(g, a, 12, 12);
  g.cool[foe] = 0; assert.throws(() => act(x, foe, { a: 'take', to: a }), /far/);
  at(g, a, 6.8, 8); act(x, foe, { a: 'take', to: a }); assert.equal(g.alive[a], false); assert.equal(g.bodies.length, 1);
  assert.throws(() => act(x, foe, { a: 'take', to: b }), /Not yet/);
  assert.throws(() => act(x, a, { a: 'report' })); at(g, b, 40, 30); assert.throws(() => act(x, b, { a: 'report' }), /Nobody/);
  at(g, b, 8, 8); act(x, b, { a: 'report' }); assert.equal(g.phase, 'meet'); assert.equal(H.view(g, b).meet.room, 'Library');
  assert.throws(() => act(x, b, { a: 'vote', to: foe }), /time/); H.speak(g, b, 'It was in the library'); H.speak(g, a, 'It was Zoya'); H.speak(g, a, 'Blame the one in red', true); assert.throws(() => H.speak(g, b, 'x', true), /guests/);
  assert.deepEqual(H.view(g, c).talk.map((t) => t.text), ['It was in the library', 'It was Zoya'], 'ghosts talk like in the voice chat, but what they tell the Hollow stays there'); for (const s of [a, foe]) assert.equal(H.view(g, s).talk.length, 3);
  while (g.phase === 'meet') H.tick(g, 200, rnd);
  assert.throws(() => act(x, a, { a: 'vote', to: foe }), /Ghosts/); assert.throws(() => act(x, b, { a: 'vote', to: a }), /alive/);
  for (const s of [b, c, d]) act(x, s, { a: 'vote', to: foe }); assert.throws(() => act(x, b, { a: 'vote', to: -1 }), /voted/);
  assert.equal(H.view(g, c).votes, null, 'who voted for whom comes later');
  act(x, e, { a: 'vote', to: -1 }); act(x, foe, { a: 'vote', to: b });
  for (let i = 0; i < 200 && !g.over; i++) H.tick(g, 100, rnd);
  assert.equal(g.why, 'found'); assert.deepEqual(H.result(g)[1].sort(), [foe, a].sort(), 'an evil ghost loses with the Hollow');
  assert.match(headline(H.view(g, b)), /guests won/); assert.ok(why(g)); for (let s = 0; s < 6; s++) assert.ok(score(H.view(g, s), s));
});

test('the Hollow leaves footprints after a taking, seen only from near, and they dry', () => {
  const x = night(7, { plain: true }), { g, foe } = x, [a, b, far] = g.roles.map((r, s) => s).filter((s) => s !== foe);
  for (const s of g.roles.keys()) at(g, s, 48, 45); at(g, a, 9, 5); at(g, foe, 9.4, 5); at(g, b, 11, 5.2);
  H.tick(g, 100, x.rnd); assert.deepEqual(H.snap(g, b).f, [], 'nothing before');
  g.cool[foe] = 0; act(x, foe, { a: 'take', to: a });
  for (let i = 0; i < 8; i++) { at(g, foe, 9 + i * 0.5, 5); H.tick(g, 100, x.rnd); }
  const f = H.snap(g, b).f; assert.ok(f.length >= 4 && f.length <= 8, `${f.length} prints`); assert.ok(f.every((q) => q.length === 4), 'where, which way, how wet: not who');
  assert.deepEqual(H.snap(g, far).f, [], 'nobody far away gets them');
  at(g, foe, 48, 45); for (let i = 0; i < 90; i++) H.tick(g, 100, x.rnd); const n = g.steps.length; at(g, foe, 48, 47); H.tick(g, 100, x.rnd); assert.equal(g.steps.length, n, 'the shoes are dry');
  for (let i = 0; i < 170; i++) H.tick(g, 100, x.rnd); assert.equal(g.steps.length, 0, 'the floor is dry');
});

test('a tie sends nobody away, and nobody is told in a secret game', () => {
  const x = night(6, { silent: true }, 8), { g, foe, rnd } = x, crew = g.roles.map((r, s) => s).filter((s) => s !== foe);
  g.now += 13000; at(g, crew[0], 29, 30.5); act(x, crew[0], { a: 'bell' }); assert.equal(g.bells[crew[0]], 0);
  while (g.phase === 'meet') H.tick(g, 200, rnd);
  for (let s = 0; s < 6; s++) act(x, s, { a: 'vote', to: s % 2 ? crew[0] : crew[1] });
  while (g.phase === 'vote') H.tick(g, 200, rnd);
  assert.equal(g.out.s, -1); assert.ok(g.out.tie); assert.equal(H.view(g, crew[2]).out.left, null);
});

test('work, curses and mirrors', () => {
  const x = night(6, { short: true }, 5), { g, foe, one, rnd } = x, job = JOBS[g.jobs[one][0].j];
  at(g, one, 29, 31); assert.throws(() => act(x, one, { a: 'job', i: 0 }), /closer/);
  at(g, one, job.x, job.y); act(x, one, { a: 'open' }); assert.throws(() => act(x, one, { a: 'job', i: 0 }), /fast/);
  H.tick(g, 250, rnd); for (let i = 0; i < 6; i++) H.tick(g, 250, rnd); act(x, one, { a: 'job', i: 0 }); assert.ok(g.jobs[one][0].ok); assert.ok(H.view(g, one).done > 0);
  assert.throws(() => act(x, foe, { a: 'job', i: 0 })); assert.throws(() => act(x, one, { a: 'curse', k: 'dark' }));
  g.curse = 0; act(x, foe, { a: 'curse', k: 'dark' }); const plain = g.roles.indexOf('guest'); assert.ok(H.light(g, plain) < 2 && H.light(g, foe) > 6 && H.light(g, g.roles.indexOf('lamp')) > 6);
  at(g, one, FUSES.x, FUSES.y); act(x, one, { a: 'open' }); for (let i = 0; i < 4; i++) H.tick(g, 250, rnd); act(x, one, { a: 'fix', k: 'dark' }); assert.equal(g.dark, false);
  g.curse = 0; act(x, foe, { a: 'curse', k: 'cold' }); at(g, one, VALVES[0].x, VALVES[0].y); act(x, one, { a: 'fix', k: 'cold', i: 0 }); assert.ok(g.cold); at(g, plain, VALVES[1].x, VALVES[1].y); act(x, plain, { a: 'fix', k: 'cold', i: 1 }); assert.equal(g.cold, null);
  g.curse = 0; act(x, foe, { a: 'curse', k: 'doors', to: 0 }); const d = DOORS[0]; at(g, one, d.x - 0.6, d.y + 1); H.tick(g, 100, rnd); assert.equal(H.walk(g, one, d.x + 0.6, d.y + 1, 0, true), false, 'the door is locked');
  at(g, foe, MIRRORS[0].x, MIRRORS[0].y); at(g, one, MIRRORS[0].x, MIRRORS[0].y + 1); act(x, foe, { a: 'mirror' }); assert.ok(!H.snap(g, one).p.some((p) => p[0] === foe), 'nobody sees who is in a mirror');
  assert.throws(() => act(x, foe, { a: 'mirror', to: 4 })); act(x, foe, { a: 'mirror', to: 2 }); act(x, foe, { a: 'mirror', to: -1 }); assert.ok(Math.hypot(g.pos[foe][0] - MIRRORS[2].x, g.pos[foe][1] - MIRRORS[2].y) < 1);
  assert.throws(() => act(x, one, { a: 'mirror' }));
  g.curse = 0; act(x, foe, { a: 'curse', k: 'cold' }); for (let i = 0; i < 300 && !g.over; i++) H.tick(g, 250, rnd); assert.equal(g.why, 'cold');
});

const kill = (x, foe, o) => { const { g } = x; at(g, o, 48, 45); at(g, foe, 48.5, 45); g.cool[foe] = 0; return act(x, foe, { a: 'take', to: o }); };
const power = (x, s, k, more = {}) => { x.g.will[s] = 100; return act(x, s, { a: 'haunt', k, ...more }); };

test('what the dead left undone falls away, but only when everybody knows that they are gone', () => {
  const x = night(5, { short: true }, 9), { g, foe, rnd } = x, [dead, ...rest] = g.roles.map((r, s) => s).filter((s) => s !== foe);
  for (const s of rest) g.jobs[s].forEach((j) => { j.ok = true; }); g.jobs[rest[0]][0].ok = false; kill(x, foe, dead); assert.ok(H.view(g, rest[0]).done < 0.8, 'the bar does not give it away');
  const job = JOBS[g.jobs[dead][0].j]; at(g, dead, job.x, job.y); assert.throws(() => act(x, dead, { a: 'job', i: 0 }), /not your job/);
  const own = JOBS[g.jobs[rest[0]][0].j]; at(g, rest[0], own.x, own.y); act(x, rest[0], { a: 'open' }); for (let k = 0; k < 6; k++) H.tick(g, 250, rnd); act(x, rest[0], { a: 'job', i: 0 }); assert.equal(g.over, false, 'not yet');
  at(g, rest[1], g.bodies[0].x + 1, g.bodies[0].y); act(x, rest[1], { a: 'report' }); assert.equal(g.why, 'jobs'); assert.ok(H.result(g)[1].includes(dead) && H.result(g)[1].includes(foe) && !H.result(g)[0].includes(dead));
});

test('whoever is taken becomes an evil ghost: knows the Hollow, wins with them, and nobody is told', () => {
  const x = night(9, {}, 4), { g, foe } = x, pack = g.roles.flatMap((r, s) => (r === 'hollow' ? [s] : [])), crew = g.roles.flatMap((r, s) => (r === 'hollow' ? [] : [s])), [a, b] = crew; assert.equal(pack.length, 2);
  for (const s of crew) at(g, s, 5, 8); const ev = kill(x, foe, a), v = H.view(g, a); assert.equal(v.ghost, 'evil'); assert.equal(v.secret, true); assert.equal(v.by, foe);
  assert.deepEqual(v.roles.flatMap((r, s) => (r === 'hollow' ? [s] : [])), pack); assert.deepEqual(v.roles.filter((r) => r && r !== 'hollow').length, 1, 'of the guests only the own role'); assert.equal(v.jobs.length, 0);
  const w = H.view(g, b); assert.equal(w.evil, null); assert.ok(w.alive[a]); assert.ok(!JSON.stringify(w).includes('"hollow"')); for (const e of ev) if (e.only && !e.only.includes(b)) assert.equal(H.seen(e, b), null); assert.ok(H.view(g, foe).evil[a]); assert.ok(H.snap(g, foe).p.some((p) => p[0] === a && p[4] & 16), 'the Hollow sees its ghost');
  assert.throws(() => act(x, a, { a: 'take', to: b })); assert.throws(() => act(x, a, { a: 'fix', k: 'dark' })); assert.throws(() => act(x, b, { a: 'haunt', k: 'flick' })); assert.throws(() => act(x, foe, { a: 'haunt', k: 'flick' }));
  for (const s of crew) if (s !== a) g.alive[s] = false; g.alive[crew[1]] = g.alive[crew[2]] = g.alive[crew[3]] = true; kill(x, foe, crew[1]); assert.equal(g.why, 'taken', 'two Hollow and two guests: ghosts do not count'); assert.deepEqual(H.result(g)[0].sort(), [...pack, a, crew[1]].sort());
  assert.match(score(g, a), /evil ghost/); assert.match(score(H.view(g, b), a), /evil ghost/);
});

test('whoever is voted out stays with the guests, learns nothing, sees nobody, and can repair now and then', () => {
  const x = night(7, {}, 6), { g, foe, rnd } = x, [a, b, c] = g.roles.flatMap((r, s) => (r === 'hollow' ? [] : [s])); g.now += 13000; at(g, a, 29, 30.5); act(x, a, { a: 'bell' }); while (g.phase === 'meet') H.tick(g, 200, rnd); for (let s = 0; s < 7; s++) act(x, s, { a: 'vote', to: a }); while (g.phase !== 'roam') H.tick(g, 200, rnd);
  const v = H.view(g, a); assert.equal(v.ghost, 'kind'); assert.ok(!JSON.stringify(v).includes('"hollow"'), 'no hidden role'); assert.equal(v.evil, null); at(g, a, 30, 31); at(g, b, 30.5, 31); assert.deepEqual(H.snap(g, a).p, []); kill(x, foe, c); at(g, a, 48, 45); assert.deepEqual(H.snap(g, a).b, [], 'and no bodies'); assert.deepEqual(H.snap(g, a).p, [], 'not even who was just taken'); assert.ok(H.view(g, a).alive[c]);
  for (const k of POWERS) assert.throws(() => act(x, a, { a: 'haunt', k: k.k, to: b, i: 0 })); g.curse = 0; act(x, foe, { a: 'curse', k: 'dark' }); at(g, a, FUSES.x, FUSES.y); act(x, a, { a: 'open' }); for (let i = 0; i < 4; i++) H.tick(g, 250, rnd); act(x, a, { a: 'fix', k: 'dark' }); assert.equal(g.dark, false); g.curse = 0; act(x, foe, { a: 'curse', k: 'dark' }); assert.throws(() => act(x, a, { a: 'fix', k: 'dark' }), /Rest/);
  assert.ok(!H.result({ ...g, over: true, win: 'hollow' })[0].includes(a));
});

test('the six powers: what they do, what they cost, and that the guests can not tell', () => {
  const x = night(9, {}, 4), { g, foe, rnd } = x, crew = g.roles.flatMap((r, s) => (r === 'hollow' ? [] : [s])), a = crew.find((s) => g.roles[s] === 'guest'), med = g.roles.indexOf('medium'), lamp = g.roles.indexOf('lamp'), [b, c] = crew.filter((s) => s !== a && g.roles[s] === 'guest'); for (const s of g.roles.keys()) at(g, s, 64, 45);
  kill(x, foe, a); g.bodies = []; g.will[a] = 10; at(g, a, 9, 5); at(g, b, 10, 5); at(g, c, 12, 5.2); at(g, med, 11, 5); assert.throws(() => act(x, a, { a: 'haunt', k: 'steps', to: b }), /weak/); assert.throws(() => power(x, a, 'steps', { to: foe }), /close/); assert.throws(() => power(x, a, 'nothing'), /Unknown/);
  g.steps = []; let ev = power(x, a, 'steps', { to: b }); assert.equal(g.will[a], 100 - POWERS.find((p) => p.k === 'steps').cost); assert.ok(ev.every((e) => H.seen(e, b) === null && H.seen(e, c) === null && H.seen(e, foe))); for (let i = 0; i < 8; i++) { at(g, b, 10 + i * 0.5, 5); H.tick(g, 100, rnd); } const f = H.snap(g, c).f; assert.ok(f.length >= 4); assert.ok(f.every((q) => q.length === 4), 'they look like real ones'); assert.ok(H.snap(g, med).f.every((q) => q[4] === 1), 'the Medium knows better');
  at(g, a, 10, 5); at(g, b, 10, 5); ev = power(x, a, 'scare', { to: b }); assert.ok(H.seen(ev[1], b)); assert.equal(H.seen(ev[0], b), null); assert.ok(H.light(g, b) < 3); const p = H.snap(g, b).p.find((q) => q[0] === 99); assert.ok(p && !(p[4] & 16), 'a monster without a name'); assert.ok(!H.snap(g, c).p.some((q) => q[0] === 99)); assert.throws(() => power(x, a, 'scare', { to: b }), /alone/); for (let i = 0; i < 52; i++) H.tick(g, 100, rnd); assert.ok(H.light(g, b) > 5);
  power(x, a, 'mark', { to: b }); assert.equal(H.snap(g, foe).k[0], b); assert.equal(H.snap(g, c).k, undefined);
  at(g, c, 12, 5.2); at(g, lamp, 12, 11); power(x, a, 'flick'); assert.equal(H.light(g, c), 3); assert.equal(H.light(g, lamp), 7); assert.throws(() => power(x, a, 'flick'), /moment/);
  const d = DOORS[0]; at(g, a, d.x + 1, d.y + 1); ev = power(x, a, 'move'); assert.equal(ev[0].e, 'slam'); assert.ok(g.shut[0]); assert.throws(() => power(x, a, 'move'), /moment/);
  const i = JOBS.findIndex((j) => j.kind === 'candles' && j.room === 'library'), j = JOBS[i]; at(g, c, j.x, j.y); at(g, a, j.x, j.y); g.jobs[c][0] = { j: i, ok: false }; act(x, c, { a: 'open' }); power(x, a, 'move'); assert.equal(g.work[c], null); act(x, c, { a: 'open' }); for (let k = 0; k < 8; k++) H.tick(g, 250, rnd); assert.throws(() => act(x, c, { a: 'job', i: 0 }), /hold still/); for (let k = 0; k < 36; k++) H.tick(g, 250, rnd); act(x, c, { a: 'job', i: 0 });
  at(g, c, 29, 30); const lie = power(x, a, 'knock', { i: ROOMS.findIndex((r) => r.id === 'lobby') }).find((e) => e.e === 'thud'); assert.ok(H.seen(lie, c)); at(g, c, 48, 46); at(g, b, 48, 37); const real = kill(x, foe, c).find((e) => e.e === 'thud'); assert.deepEqual(Object.keys(H.seen(lie, c) || lie).sort(), Object.keys(H.seen(real, b) || real).sort(), 'a false thud is like a real one'); assert.equal(H.seen(real, foe), null);
});

test('salt keeps ghosts out of a room for a while, and a taking they prepared counts for them', () => {
  const x = night(7, {}, 11), { g, foe, rnd } = x, [a, b] = g.roles.flatMap((r, s) => (r === 'hollow' ? [] : [s])); kill(x, foe, a); const i = JOBS.findIndex((j) => j.kind === 'salt' && j.room === 'library'), j = JOBS[i]; g.jobs[b][0] = { j: i, ok: false }; at(g, b, j.x, j.y); at(g, a, j.x, j.y); act(x, b, { a: 'open' }); for (let k = 0; k < 6; k++) H.tick(g, 250, rnd); act(x, b, { a: 'job', i: 0 });
  assert.deepEqual(H.view(g, a).salt, [ROOMS.findIndex((r) => r.id === 'library')]); for (const k of ['steps', 'scare', 'mark', 'flick', 'move']) assert.throws(() => power(x, a, k, { to: b }), /salt/); g.now += 76000; power(x, a, 'scare', { to: b }); kill(x, foe, b); assert.equal(g.aid[a], 1);
});

test('a borrowed face: the guests see somebody else, the Hollow and their ghosts do not, and who sees the change knows', () => {
  const x = night(8), { g, foe } = x, [a, b, c, d] = g.roles.flatMap((r, s) => (r === 'hollow' ? [] : [s])); for (const s of g.roles.keys()) at(g, s, 3 + s, 7.6);
  for (const s of g.roles.keys()) if (s !== foe) at(g, s, 29, 31); at(g, foe, 48, 45); g.mask = [];
  for (const to of [foe, 99, null, 1.5]) assert.throws(() => act(x, foe, { a: 'face', to })); assert.throws(() => act(x, a, { a: 'face', to: b }), /can not/); assert.throws(() => act(x, foe, { a: 'face', to: -1 }), /own face/);
  let ev = act(x, foe, { a: 'face', to: b }); assert.deepEqual(ev[0].only, [foe]); assert.deepEqual(H.view(g, foe).face, { o: b, left: H.FACE }); for (const s of [a, b, -1]) assert.equal(H.view(g, s).face, null); assert.throws(() => act(x, foe, { a: 'face', to: a }), /Not yet/);
  // next to a: two people who look like b, and nothing that says which one it is
  at(g, foe, 29.5, 31.5); let p = H.snap(g, a).p; assert.equal(p.filter((q) => q[0] === b).length, 2); assert.ok(!p.some((q) => q[0] === foe)); const fake = p.find((q) => q.length > 5); assert.equal(fake[0], b); assert.ok(fake[5] > 99); assert.equal(fake.length, 6);
  // a taking in front of c: c blames the face, whoever is taken learns the truth
  for (const s of g.roles.keys()) if (s !== foe) at(g, s, 8, 7.6); at(g, foe, 48, 45); at(g, d, 48.6, 45); at(g, c, 46, 45); g.cool[foe] = 0; ev = act(x, foe, { a: 'take', to: d }); const took = ev.filter((e) => e.e === 'take'); assert.deepEqual(took.map((e) => [e.s, e.only]), [[foe, [foe, d]], [b, [c]]]); assert.ok(g.sus[c][b] > 50 && g.sus[c][foe] < 50);
  assert.deepEqual(H.snap(g, d).p.find((q) => q[0] === foe).slice(5), [foe, b]); // the new ghost sees both
  // it ends by itself. c stands there and sees it
  let end = []; for (let i = 0; i < 260 && !end.length; i++) { g.mind[foe].busy = 0; end = H.tick(g, 100, x.rnd).filter((e) => e.e === 'face'); } assert.equal(end.length, 1); assert.ok(end[0].only.includes(c)); assert.deepEqual([end[0].a, end[0].b], [b, foe]); assert.ok(g.sus[c][foe] > 50); assert.equal(H.view(g, foe).face, null); assert.ok(H.view(g, foe).mask > 20000); assert.throws(() => act(x, foe, { a: 'face', to: b }), /Not yet/);
  // whoever is out for everybody can not be worn, a meeting takes the face away, and nobody is taken by themselves
  g.mask[foe] = 0; g.known[a] = false; assert.throws(() => act(x, foe, { a: 'face', to: a }), /Pick a guest/); g.known[a] = true; act(x, foe, { a: 'face', to: c }); g.cool[foe] = 0; at(g, c, 48.4, 45); ev = act(x, foe, { a: 'take', to: c }); assert.equal(ev[0].e, 'face'); assert.ok(ev.filter((e) => e.e === 'take').every((e) => e.s === foe));
  g.mask[foe] = 0; act(x, foe, { a: 'face', to: a }); at(g, foe, g.bodies[0].x, g.bodies[0].y); act(x, foe, { a: 'report' }); assert.equal(H.view(g, foe).face, null);
  const old = night(6); delete old.g.face; delete old.g.mask; H.tick(old.g, 100, old.rnd); H.snap(old.g, old.foe); H.view(old.g, old.foe); // a night that was saved before
});

test('Infected: whoever is caught hunts too, and dawn saves the rest', () => {
  const x = night(6, { hunt: true }, 2), { g, foe, one, rnd } = x; assert.equal(g.phase, 'hide');
  at(g, one, ...g.pos[foe]); assert.deepEqual(H.snap(g, foe).p, [], 'the hunter does not look while the others hide'); assert.equal(H.walk(g, foe, ...g.pos[foe], 0, true), false);
  while (g.phase === 'hide') H.tick(g, 250, rnd);
  at(g, foe, 29, 32); at(g, one, 29.8, 32); g.cool[foe] = 0; act(x, foe, { a: 'take', to: one }); assert.equal(g.roles[one], 'hollow'); assert.ok(g.alive[one]);
  const free = g.roles.indexOf('guest'); assert.equal(H.view(g, free).roles[one], 'hollow', 'everybody sees who hunts');
  at(g, free, DOORS[5].x + 1, DOORS[5].y - 0.6); act(x, free, { a: 'slam' }); assert.ok(g.shut[5]); assert.throws(() => act(x, free, { a: 'slam' }), /Not yet/);
  for (let i = 0; i < 1000 && !g.over; i++) H.tick(g, 250, rnd); assert.equal(g.why, 'dawn'); assert.ok(!H.result(g)[0].includes(one) && H.result(g)[0].includes(free));
});

test('computer players finish every kind of night, also after it was saved', () => {
  const ends = new Set();
  for (const [mode, m] of Object.entries(H.modes)) for (const n of [4, 7, 12]) {
    const rnd = rng(n * 31 + mode.length); let g = H.create(n, { talk: 20, ...m.opts }, rnd); g.names = g.roles.map((_, i) => `Bot${i}`); const auto = g.roles.map((_, s) => s);
    for (let i = 0; i < 16000 && !g.over; i++) { H.tick(g, 66, rnd, auto); if (i % 900 === 450) g = JSON.parse(JSON.stringify(g)); if (i % 40 === 0) for (const s of auto) if (g.alive[s]) assert.ok(cellAt(...g.pos[s]) === 0, `${mode} ${n}: computer in a wall at ${g.pos[s]}`); }
    assert.ok(g.over, `${mode} with ${n}`); assert.deepEqual(H.result(g).flat().sort((a, b) => a - b), auto); ends.add(g.why); assert.ok(headline(g) && why(g));
  }
  assert.ok(ends.size >= 3, [...ends].join());
});

test('a night on the server: walking, being put back, talking, coming back after a restart', async (t) => {
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'hollow-')), until = async (f, ms = 12000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 20))) { const x = f(); if (x) return x; } throw new Error(`timed out: ${f}`); };
  let app, port;
  const boot = async () => { app = spawn(process.execPath, ['--no-warnings', 'server/index.js'], { env: { ...process.env, DEV: '1', PORT: '0', HOST: '127.0.0.1', BOT_TOKEN: '', DATA_DIR: data }, stdio: ['ignore', 'pipe', 'inherit'] }); let out = ''; app.stdout.on('data', (d) => { out += d; }); port = await until(() => /on port (\d+)/.exec(out)?.[1]); };
  const halt = () => new Promise((r) => { app.on('exit', r); app.kill('SIGTERM'); });
  const join = async (name, start) => { const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), p = { got: [], room: null, w: null, send: (m) => ws.send(JSON.stringify(m)) }; ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'w') { p.w = m; p.n = (p.n || 0) + 1; } else p.got.push(m); if (m.t === 'room') p.room = m; }); await new Promise((r) => ws.on('open', r)); p.send({ t: 'hello', guest: name, start }); await until(() => p.got.some((m) => m.t === 'ready')); return p; };
  t.after(async () => { await halt(); fs.rmSync(data, { recursive: true, force: true }); });
  await boot();
  let a = await join('Meher'); a.send({ t: 'create', game: 'hollow', mode: 'classic', kind: 'friends' }); await until(() => a.room); const code = a.room.code;
  const b = await join('Zoya', `r_${code}`); await until(() => b.room?.seats.length === 2);
  a.send({ t: 'start' }); await until(() => a.got.some((m) => m.t === 'err' && /4/.test(m.text))); a.send({ t: 'bot' }); a.send({ t: 'bot' }); await until(() => a.room.seats.length === 4); a.send({ t: 'start' });
  await until(() => a.room.phase === 'play' && a.w && b.w); assert.ok(!JSON.stringify(a.room.g.roles).includes('hollow') || a.room.g.role === 'hollow');
  await until(() => a.room.g.phase === 'roam', 15000); const [x, y, warp] = a.w.me.map((v, i) => (i < 2 ? v / 100 : v)), to = [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].map(([i, j]) => [x + i, y + j]).find((p) => open(...p));
  a.send({ t: 'p', x: to[0], y: to[1], d: 0, go: true }); await until(() => Math.abs(a.w.me[0] - to[0] * 100) < 2 && Math.abs(a.w.me[1] - to[1] * 100) < 2); assert.equal(a.w.me[2], warp);
  a.send({ t: 'p', x: 5, y: 8, d: 0, go: true }); await until(() => a.w.me[2] > warp); assert.ok(Math.abs(a.w.me[0] - to[0] * 100) < 2, 'the server did not let the phone jump');
  const n = a.n; await new Promise((r) => setTimeout(r, 1000)); assert.ok(a.n - n >= 10, `${a.n - n} pictures a second`);
  a.send({ t: 'chat', text: 'hello' }); await until(() => a.got.some((m) => m.t === 'err' && /together/.test(m.text)));
  const role = a.room.g.role, jobs = JSON.stringify(a.room.g.jobs.map((j) => j.j)); await halt(); await boot(); a = await join('Meher', `r_${code}`); await until(() => a.room?.phase === 'play' && a.w);
  assert.equal(a.room.g.role, role); assert.equal(JSON.stringify(a.room.g.jobs.map((j) => j.j)), jobs);
});

test('a click finds a way that can be walked, round furniture and through doors, never through a locked one', () => {
  for (const j of M.JOBS) {
    const way = M.route(29, 33, j.x, j.y); assert.ok(way, `no way to ${j.name}`); let p = [29, 33];
    for (const [x, y] of way) for (let k = 0; k < 4000 && Math.hypot(x - p[0], y - p[1]) > 0.06; k++) { const d = Math.hypot(x - p[0], y - p[1]), s = Math.min(d, 0.07); p = M.step(p, ((x - p[0]) / d) * s, ((y - p[1]) / d) * s); }
    assert.ok(Math.hypot(p[0] - j.x, p[1] - j.y) < 1.7, `stuck on the way to ${j.name} at ${p}`);
  }
  const all = M.DOORS.map((_, i) => i); assert.equal(M.route(29, 33, M.JOBS.find((j) => j.room !== 'lobby').x, M.JOBS.find((j) => j.room !== 'lobby').y, all), null);
  assert.equal(M.route(29, 33, -5, -5), null);
});
