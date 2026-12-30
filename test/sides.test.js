// Choosing teams in the lobby of No Respawn, computer players on the free places, and how good they are.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sides-'));
const { Room, enter, exit, lobby, save, load, rooms, hooks } = await import('../server/rooms.js');
const R = await import('../server/games/respawn.js'), { GRADES } = await import('../server/games/respawnbots.js'), { tableText } = await import('../server/telegram.js');
hooks.changed = () => {};

const who = (i) => ({ uid: `s${i}`, key: `s${i}`, name: `P${i}` }), con = (i) => ({ user: who(i), room: null });
const table = (t, n = 1, mode = 'classic') => { const room = new Room({ game: 'respawn', mode }), all = Array.from({ length: n }, (_, i) => con(i + 1)); t.after(() => room.close()); for (const c of all) enter(c, room); return [room, all, (i, m) => lobby(room, who(i), m)]; };
// What the lobby shows: for every side the people, then the computer players.
const show = (room) => room.cpu.map((l, t) => [room.seats.filter((s) => s.side === t).map((s) => s.name).join(' '), l.length]);

test('everybody picks a team, a computer player moves over or makes room', (t) => {
  const [room, , say] = table(t, 3); assert.deepEqual(show(room), [['P1 P3', 3], ['P2', 4]], 'friends who choose nothing are spread');
  say(2, { t: 'side', to: 0 }); assert.deepEqual(show(room), [['P1 P2 P3', 2], ['', 5]], 'nobody needs the host for the own place');
  say(2, { t: 'side', to: 0 }); say(2, { t: 'side', to: 7 }); say(2, { t: 'side', to: 'length' }); assert.deepEqual(show(room), [['P1 P2 P3', 2], ['', 5]]);
  assert.throws(() => say(2, { t: 'side', i: 0, to: 1 }), /host/); say(1, { t: 'side', i: 2, to: 1 }); assert.deepEqual(show(room), [['P1 P2', 3], ['P3', 4]]);
  assert.throws(() => lobby(room, who(9), { t: 'side', to: 1 }), /Join/);
  const v = room.view(who(3)); assert.deepEqual([v.sides, v.level, v.size, v.seats.map((s) => s.side)], [[[1, 1, 1], [1, 1, 1, 1]], 1, 10, [0, 0, 1]]);
  assert.match(tableText(room), /P2 · Team 1\n<b>3<\/b>  P3 · Team 2/);
});
test('teams of any size: three friends against six computer players', (t) => {
  const [room, , say] = table(t, 3); say(1, { t: 'mix', one: true }); assert.deepEqual(show(room).map((x) => x[1]), [2, 5]);
  say(1, { t: 'kick', side: 0, i: 0 }); say(1, { t: 'kick', side: 0, i: 0 }); say(1, { t: 'bot', side: 1 }); assert.deepEqual([show(room).map((x) => x[1]), room.size], [[0, 6], 9]);
  say(1, { t: 'opts', level: 3 }); say(1, { t: 'start' }); const g = room.g; assert.deepEqual([g.n, g.N, g.K], [3, 9, 2]); assert.deepEqual(g.team, [0, 0, 0, 1, 1, 1, 1, 1, 1]); assert.deepEqual(g.lvl.slice(3), Array(6).fill(3)); assert.ok(g.skill.slice(3).every((x) => x >= 0.75));
  assert.equal(g.opts.cpu, undefined, 'the rules keep only the rules'); assert.throws(() => say(1, { t: 'side', to: 1 }), /started/);
});
test('no team is ever empty, and twelve is the most', (t) => {
  const [room, all, say] = table(t, 1); for (let k = 0; k < 4; k++) say(1, { t: 'kick', side: 0, i: 0 }); for (let k = 0; k < 4; k++) say(1, { t: 'kick', side: 1, i: 0 });
  assert.deepEqual(show(room), [['P1', 0], ['', 1]]); assert.throws(() => say(1, { t: 'kick', side: 1, i: 0 }), /Somebody/); say(1, { t: 'kick', side: 0, i: 0 }); say(1, { t: 'kick', side: 1, i: 5 }); say(1, { t: 'kick', side: 'length', i: 0 });
  say(1, { t: 'side', to: 1 }); assert.deepEqual(show(room), [['', 1], ['P1', 0]], 'the computer takes the empty place');
  for (let k = 0; k < 10; k++) say(1, { t: 'bot', side: 0 }); assert.deepEqual(show(room), [['', 11], ['P1', 0]]); assert.throws(() => say(1, { t: 'bot', side: 1 }), /full/);
  enter(con(2), room); enter(con(3), room); assert.deepEqual([show(room), room.size], [[['P2', 9], ['P1 P3', 0]], 12], 'the newcomers go where fewer play, the big team gives one up');
  for (let k = 4; k <= 12; k++) enter(con(k), room); assert.equal(room.size, 12); assert.equal(room.cpu.flat().length, 0); const [x, y] = [0, 1].map((s) => room.seats.filter((p) => p.side === s)); assert.deepEqual([x.length, y.length], [6, 6]);
  for (const p of y.slice(1)) lobby(room, { uid: p.uid }, { t: 'side', to: 0 }); assert.throws(() => lobby(room, { uid: y[0].uid }, { t: 'side', to: 0 }), /Somebody/); assert.throws(() => say(1, { t: 'mix', one: true }), /Somebody/);
  exit(all[0], true); assert.equal(room.size, 12, 'somebody left, the computer takes over');
});
test('mix and all together', (t) => {
  const [room, , say] = table(t, 5); say(1, { t: 'mix', one: true }); assert.deepEqual(show(room).map((x) => [x[0].split(' ').filter(Boolean).length, x[1]]), [[5, 0], [0, 5]]);
  const seen = new Set(); for (let k = 0; k < 30; k++) { say(1, { t: 'mix' }); const n = show(room).map((x) => x[0].split(' ').length); assert.deepEqual(n.sort(), [2, 3]); assert.equal(room.size, 10); assert.deepEqual(room.cpu.map((l, i) => l.length + room.seats.filter((p) => p.side === i).length), [5, 5]); seen.add(show(room)[0][0]); } assert.ok(seen.size > 6, 'by lot');
  assert.throws(() => lobby(room, who(3), { t: 'mix' }), /host/);
});
test('squads of three, and everybody alone', (t) => {
  const [room, , say] = table(t, 4, 'squads'); assert.deepEqual(show(room), [['P1', 2], ['P2', 2], ['P3', 2], ['P4', 2]]); assert.deepEqual([room.size, room.sizes], [12, [9, 12]]);
  say(2, { t: 'side', to: 0 }); say(3, { t: 'side', to: 0 }); assert.deepEqual(show(room), [['P1 P2 P3', 0], ['', 3], ['', 3], ['P4', 2]]); assert.throws(() => say(4, { t: 'side', to: 0 }), /full/);
  say(1, { t: 'opts', time: 9 }); assert.deepEqual(show(room), [['P1 P2 P3', 0], ['P4', 2], ['', 3]], 'one squad less'); say(1, { t: 'kick', side: 2, i: 0 }); assert.equal(room.size, 9, 'squads stay whole'); say(1, { t: 'bot' }); assert.equal(room.size, 12);
  say(1, { t: 'mix', one: true }); assert.deepEqual(show(room).map((x) => x[1]), [0, 2, 3, 3]); say(1, { t: 'opts', mode: 'last' }); assert.equal(room.cpu.length, 1); assert.deepEqual([room.size, room.cpu[0].length], [10, 6]);
  say(1, { t: 'bot' }); assert.equal(room.size, 11); say(1, { t: 'kick', side: 0, i: 3 }); assert.equal(room.size, 10); say(1, { t: 'opts', time: 6 }); assert.equal(room.cpu[0].length, 2); assert.throws(() => say(1, { t: 'kick', side: 0, i: 0 }), /smallest/); say(2, { t: 'side', to: 1 }); assert.ok(room.seats.every((p) => p.side === 0));
  say(1, { t: 'opts', level: 2 }); say(1, { t: 'opts', level: 0, side: 0, i: 1 }); say(1, { t: 'start' }); assert.deepEqual([room.g.K, room.g.lvl], [6, [1, 1, 1, 1, 2, 0]]);
});
test('another mode: teams stay between the two team modes, and are dealt again after everybody was alone', (t) => {
  const [room, , say] = table(t, 3); say(1, { t: 'mix', one: true }); say(1, { t: 'bot', side: 1 }); say(1, { t: 'opts', level: 3, side: 1 }); const was = structuredClone(room.cpu); say(1, { t: 'opts', mode: 'quick' }); assert.deepEqual(room.cpu, was); assert.equal(room.g, null); assert.equal(room.opts.need, 3);
  say(1, { t: 'opts', mode: 'squads' }); assert.deepEqual(show(room)[0], ['P1 P2 P3', 0], 'friends stay together'); say(1, { t: 'opts', mode: 'duel' }); assert.deepEqual([room.size, room.cpu], [3, [[]]]); say(1, { t: 'bot' }); assert.deepEqual(room.cpu, [[1]]);
  say(1, { t: 'opts', mode: 'classic' }); assert.deepEqual(show(room), [['P1 P3', 3], ['P2', 4]]);
});
test('how good the computer players are: all of them, one team, or a single one', (t) => {
  const [room, , say] = table(t, 1); say(1, { t: 'opts', level: 2 }); assert.deepEqual([room.level, room.cpu], [2, [[2, 2, 2, 2], [2, 2, 2, 2, 2]]]); say(1, { t: 'opts', level: 3, side: 1 }); say(1, { t: 'opts', level: 0, side: 0, i: 3 }); assert.deepEqual(room.cpu, [[2, 2, 2, 0], [3, 3, 3, 3, 3]]);
  say(1, { t: 'bot', side: 1 }); assert.equal(room.cpu[1].at(-1), 3, 'a new one is as good as its team'); for (const bad of [-1, 4, 1.5, '1', null, 'length']) say(1, { t: 'opts', level: bad }); say(1, { t: 'opts', level: 1, side: 9 }); say(1, { t: 'opts', level: 1, side: 0, i: 'push' }); assert.equal(room.cpu[0].length, 4); assert.equal(typeof room.cpu[0].push, 'function');
});
test('after a match: the teams stay, people who left are replaced, and alone it goes straight on or back to the lobby', (t) => {
  const [room, all, say] = table(t, 3); say(1, { t: 'side', to: 1 }); say(1, { t: 'opts', level: 3 }); const was = show(room); say(1, { t: 'start' }); const end = () => { room.g.over = true; room.g.winner = 0; room.g.won = [0]; room.finish(); }; end(); room.again(); assert.equal(room.phase, 'lobby'); assert.deepEqual(show(room), was);
  say(1, { t: 'start' }); exit(all[2], true); exit(all[1], true); end(); room.again(true); assert.equal(room.phase, 'lobby', 'alone, but there is something to change'); assert.deepEqual([show(room).map((x) => x[0]).join(''), room.size, new Set(room.cpu.flat()).size], ['P1', 10, 1]);
  say(1, { t: 'start' }); end(); room.again(); assert.equal(room.phase, 'play'); assert.deepEqual(room.g.lvl.slice(1), Array(9).fill(3));
});
test('a restart keeps the teams, also of a table from before there were any', (t) => {
  const [room, , say] = table(t, 2); say(2, { t: 'side', to: 0 }); say(1, { t: 'opts', level: 3, side: 1 }); const was = [show(room), structuredClone(room.cpu), room.level], { code } = room; save(); rooms.delete(code); load(); let r = rooms.get(code); assert.deepEqual([show(r), r.cpu, r.level], was);
  for (const p of r.seats) delete p.side; delete r.cpu; delete r.level; save(); rooms.delete(code); load(); r = rooms.get(code); assert.deepEqual([show(r), r.level, r.size], [[['P1', 4], ['P2', 4]], 1, 10]); r.close();
});
test('a public table deals the teams itself', (t) => {
  const room = new Room({ game: 'respawn', mode: 'classic', pub: true }); t.after(() => room.close()); enter(con(1), room); enter(con(2), room); lobby(room, who(2), { t: 'side', to: 0 }); assert.deepEqual(show(room), [['P1', 4], ['P2', 4]]);
});

// ---------------------------------------------------------------- how they play
const dice = (a) => (n) => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
// A match of computer players only. Returns the rounds every side has won.
function match(mode, cpu, seed, change) {
  const rnd = dice(seed), o = R.modes[mode].opts, g = R.create(0, { ...o, talk: cpu.flat().length, cpu, ...(o.solo || o.duel ? {} : { sides: [] }) }, rnd); change?.(g); for (let k = 0; k < 40000 && !g.over; k++) R.tick(g, 50, rnd, []); assert.ok(g.over, 'the match comes to an end'); return g;
}
test('every level beats the one below it', () => {
  for (const [a, b] of [[1, 0], [2, 1], [3, 2]]) { const g = match('quick', [[b, b, b], [a, a, a]], 7 + a); assert.equal(g.winner, 1, `${R.levels[a][0]} against ${R.levels[b][0]}: ${g.score}`); assert.deepEqual(g.score, [g.score[0], 3]); assert.ok(g.score[0] <= 1, `${R.levels[a][0]} against ${R.levels[b][0]}: ${g.score}`); }
});
test('the best one beats a very good human being, and two of them a whole team', () => {
  // 0.2 seconds to react, a quick wrist, hardly a shot astray and every second one at the head: as good as people get
  GRADES.push({ ...GRADES[2], eyes: [0.08, 0.04], react: [0.2, 0], spin: [11, 0], miss: [0.013, 0], calm: [0.35, 1.2], rest: [0.04, 0.12], slack: [0.02, 0.08], head: [0.45, 0] });
  try { const g = match('duel', [[3, 1]], 11, (x) => { x.lvl[1] = 4; x.skill[1] = 0.9; }); assert.equal(g.team[g.won[0]], 0, `${g.score}`); } finally { GRADES.length = 4; }
  const g = match('quick', [[3, 3], [1, 1, 1, 1, 1, 1]], 5); assert.equal(g.winner, 0, `${g.score}`);
});
test('they do not see through walls: somebody who is only heard is not shot at', async () => {
  const B = await import('../server/games/respawnbots.js'), g = match('quick', [[3], [0]], 3); g.st = [0, 0]; g.mind[0] = { see: {} }; g.q = 5; B.told(g, 0, 1); assert.equal(g.mind[0].see[1].eyes, undefined); g.mind[0].see[1] = { at: 4.9, x: 1, y: 0, z: 1, eyes: true }; B.told(g, 0, 1); assert.equal(g.mind[0].see[1].eyes, true, 'eyes count more'); g.q = 6; B.told(g, 0, 1); assert.equal(g.mind[0].see[1].eyes, undefined);
});
