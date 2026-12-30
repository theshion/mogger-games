// Ranks: what a game is worth, boards, movement, the end of a week, trophies, groups, head to head, an old database.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
const data = process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'rank-'));
const db = await import('../server/db.js'), rank = await import('../server/rank.js'), { Room, rooms, enter, exit, hooks, save, load } = await import('../server/rooms.js'), words = await import('../public/js/ranks.js');
hooks.changed = () => {};

const NAMES = ['Kabir', 'Meher', 'Zoya', 'Arjun', 'Tara', 'Dev', 'Isha', 'Rohan', 'Naina', 'Vihaan', 'Aanya', 'Myra'], uid = (i) => 500 + i;
NAMES.forEach((n, i) => db.login({ id: uid(i), first_name: n }));
const clean = () => { for (const t of ['results', 'trophies', 'chats']) db.q(`DELETE FROM ${t}`).run(); db.q("DELETE FROM kv WHERE k IN ('week0','closed')").run(); db.q('UPDATE users SET xp=0, coins=0, streak=0, best=0, hidden=0, saw=0, quiet=0').run(); rank.forget(); };
let match = 1e6;
// One finished game written down directly: who finished in which order, when, where, and how much each of them got.
const wrote = (ts, order, { chat = null, game = 'uno', pts } = {}) => { match++; order.forEach((i, p) => db.q('INSERT INTO results(ts,game,mode,uid,place,win,players,humans,xp,chat,pts,beat,match) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(ts, game, 'classic', uid(i), p + 1, p ? 0 : 1, order.length, order.length, 0, chat, pts?.[p] ?? 100 - 10 * p, 0, match)); rank.forget(); };
const names = (list) => list.map((u) => u.name), now = () => Math.floor(Date.now() / 1000), p = (i, group, more = {}) => ({ uid: uid(i), group, gone: false, stay: 600e3, ...more });

test('what a game is worth: people behind you, a win, and how long it took', () => {
  const xp = (list, min, o) => rank.score(list, min * 60e3, o).map((x) => x.pts);
  assert.deepEqual(xp([p(0, 0), p(1, 1)], 0), [35, 5], 'two people'); assert.deepEqual(xp([p(0, 0), p(1, 1)], 10), [70, 10], 'ten minutes count twice'); assert.deepEqual(xp([p(0, 0), p(1, 1)], 90), [105, 15], 'three times at most');
  assert.deepEqual(xp([p(0, 0), p(1, 1), p(2, 2), p(3, 3)], 0), [55, 25, 15, 5]); assert.deepEqual(xp([p(0, 0), p(1, 0), p(2, 1), p(3, 1), p(4, 1)], 0), [55, 55, 5, 5, 5], 'a team beats the other team');
  assert.deepEqual(xp([p(0, 1), p(1, 2)], 0), [15, 5], 'a computer player won: nobody gets the win'); assert.deepEqual(xp([p(0, 0), p(1, 0)], 0), [null, null], 'together against the computer is no contest'); assert.deepEqual(xp([p(0, 0)], 5), [null]);
  assert.deepEqual(rank.score([p(0, 0)], 600e3).map((x) => [x.xp, x.why]), [[24, 'cpu']], 'but it counts for the level');
});
test('leaving: nothing for whoever goes, and nothing to win from somebody who was never there', () => {
  const s = (list, o) => rank.score(list, 0, o).map((x) => [x.pts, x.win]);
  assert.deepEqual(s([p(0, 0, { gone: true }), p(1, 1), p(2, 2)]), [[0, false], [25, false], [15, false]], 'the computer finished first for somebody who left: both others are ahead of them');
  assert.deepEqual(s([p(0, 0), p(1, 1, { gone: true, stay: 20e3 })]), [[null, true], [0, false]], 'gone after 20 seconds'); assert.deepEqual(s([p(0, 0), p(1, 1, { gone: true, stay: 61e3 })]), [[35, true], [0, false]]);
  assert.deepEqual(s([p(0, 0), p(1, 1), p(2, 2)], { upset: uid(1) }), [[65, true], [15, false], [5, false]], '20 more for finishing ahead of the best placed'); assert.deepEqual(s([p(0, 0), p(1, 1)], { upset: uid(0) }), [[35, true], [5, false]], 'the best placed gets nothing extra');
  assert.deepEqual(s([p(0, 0), p(1, 1)], { same: true }), [[null, true], [null, false]]);
});
test('a week ends on Sunday at 22:00 in India', () => {
  const at = (s) => Date.parse(s) / 1000, w = rank.weekOf(at('2026-12-30T12:00:00Z'));
  assert.equal(new Date(rank.startOf(w) * 1000).toISOString(), '2026-12-27T16:30:00.000Z'); assert.equal(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'long', hour: '2-digit', minute: '2-digit' }).format(rank.startOf(w + 1) * 1000), 'Sunday 22:00');
  assert.equal(rank.weekOf(at('2027-01-03T16:29:59Z')), w); assert.equal(rank.weekOf(at('2027-01-03T16:30:00Z')), w + 1);
  assert.deepEqual([60e3 * 8, 3 * 3600e3 + 12 * 60e3, 52 * 3600e3, 86400e3, 3600e3].map(words.left), ['8 minutes', '3 hours 12 minutes', '2 days 4 hours', '1 day', '1 hour']); assert.deepEqual([1, 2, 3, 4, 11, 12, 21, 103, 111].map(words.nth), ['1st', '2nd', '3rd', '4th', '11th', '12th', '21st', '103rd', '111th']);
  assert.deepEqual([1, 4, 5, 17, 18, 40, 99].map(words.title), ['NPC', 'NPC', 'Side character', 'Main character', 'Mini boss', 'Mogger', 'Mogger']); assert.deepEqual(words.after(17), [18, 'Mini boss']); assert.equal(words.after(40), undefined);
});
test('boards: everybody, a group, a game, all time, and who hides is not on them', () => {
  clean(); const t = now(), start = rank.startOf(rank.weekOf()), last = start - 3600;
  wrote(t, [0, 1, 2], { chat: -1 }); wrote(t, [1, 0], { chat: -2, game: 'ludo' }); wrote(last, [3, 0], { chat: -1 });
  assert.deepEqual(rank.board().map((u) => [u.name, u.xp, u.wins, u.games]), [['Kabir', 190, 1, 2], ['Meher', 190, 1, 2], ['Zoya', 80, 0, 1]]);
  assert.deepEqual(names(rank.board({ chat: -2 })), ['Meher', 'Kabir']); assert.deepEqual(names(rank.board({ game: 'uno' })), ['Kabir', 'Meher', 'Zoya']); assert.deepEqual(names(rank.board({ span: 'all' })), ['Kabir', 'Meher', 'Arjun', 'Zoya']);
  db.setHidden(uid(0), true); rank.forget(); assert.deepEqual(names(rank.board({ span: 'all' })), ['Meher', 'Arjun', 'Zoya']); assert.equal(rank.leaders().uno.name, 'Meher'); db.setHidden(uid(0), false); rank.forget();
  const v = rank.show({}, uid(2)); assert.deepEqual([v.people, v.me.place, v.me.next.name, v.me.next.xp], [3, 3, 'Meher', 111]); assert.equal(rank.show({}, uid(7)).me, null); assert.equal(rank.show({}, uid(0), 1).list.length, 1);
});
test('movement since yesterday, only within the week', () => {
  clean(); const t = now(), start = rank.startOf(rank.weekOf()), old = t - 90000;
  wrote(old, [0, 1, 2]); wrote(t, [2, 3], { pts: [60, 10] });
  const was = rank.show({}).list.map((u) => [u.name, u.was]);
  if (old > start + 900) assert.deepEqual(was, [['Zoya', 3], ['Kabir', 1], ['Meher', 2], ['Arjun', 0]]); else assert.ok(was.every(([, x]) => x === undefined));
  assert.deepEqual(rank.show({ span: 'all' }).list.map((u) => u.was), [0, 0, 0, 0], 'all time looks back a week');
});
test('a finished game: written down, places before and after, who was passed', () => {
  clean(); const t = now(), heard = []; rank.hooks.passed = (x) => heard.push(x);
  wrote(t, [0, 1, 2, 3], { chat: -1, pts: [200, 180, 170, 20] });
  const play = (list, more = {}) => rank.played({ people: list.map((x, s) => ({ s, at: x.group + 1, ...x })), ms: 600e3, game: 'uno', mode: 'classic', players: list.length, chat: -1, title: 'Night Owls', coins: (x) => (x.win ? 25 : 6), ...more });
  const { scores, standings } = play([p(4, 0), p(3, 1), p(2, 2)], { upset: uid(2) }); // Tara 45 times 2 and 20 more, Arjun 15 times 2 and 20 more, Zoya 5 times 2
  assert.deepEqual(scores.map((x) => x.xp), [110, 50, 10]); const [a, b, c] = scores.map((x) => x.climb);
  assert.deepEqual([a.was, a.now, a.board, a.people], [0, 4, 'Night Owls', 5]); assert.deepEqual([b.was, b.now, b.next.name], [4, 5, 'Tara']); assert.deepEqual([c.was, c.now, c.next.name, c.next.xp], [3, 3, 'Meher', 1], 'as many as Meher, who was there first');
  assert.deepEqual(standings.rows.map((r) => [r.place, r.was, r.up]), [[1, 1, 0], [2, 2, 0], [3, 3, 10], [4, 0, 110], [5, 4, 50]], 'the three best, and everybody who played'); assert.deepEqual(standings.more, []); assert.equal(heard.length, 0);
  const again = play([p(4, 0), p(5, 1), p(6, 2)]); assert.deepEqual([again.scores[0].climb.was, again.scores[0].climb.now, again.scores[0].climb.ahead.name], [4, 1, 'Kabir']); assert.deepEqual(again.scores[0].climb.rows.map((r) => [r.name, !!r.you]), [['Tara', true], ['Kabir', false], ['Meher', false], ['Zoya', false]]);
  assert.deepEqual(heard.map((x) => [x.uid, x.was, x.now, x.by]), [[uid(0), 1, 2, 'Tara'], [uid(1), 2, 3, 'Tara'], [uid(2), 3, 4, 'Tara']]); assert.deepEqual([heard[0].title, heard[0].xp], ['Night Owls', 1]);
  const u = db.user(uid(4)); assert.deepEqual([u.streak, u.best, u.coins], [2, 2, 50]); assert.equal(db.user(uid(5)).streak, 0); rank.hooks.passed = () => {};
  const s = play(NAMES.map((_, i) => p(11 - i, i))).standings; assert.deepEqual([s.people, s.rows.length, s.more.length], [12, 8, 4], 'a big table: five of the others, the rest in one line'); assert.ok(s.rows.filter((r) => r.place > 3).every((r) => r.up >= s.more[0].up)); assert.ok(s.rows.every((r, i, l) => !i || r.place > l[i - 1].place));
});
test('two people alone: five games a day count, more people have no limit', () => {
  clean(); const play = (list) => rank.played({ people: list.map((x, s) => ({ s, at: x.group + 1, ...x })), ms: 0, game: 'uno', mode: 'classic', players: list.length, coins: () => 0 }).scores[0].pts;
  assert.deepEqual(Array.from({ length: 7 }, (_, i) => play(i % 2 ? [p(1, 0), p(0, 1)] : [p(0, 0), p(1, 1)])), [35, 35, 35, 35, 35, null, null]); assert.equal(play([p(0, 0), p(2, 1)]), 35, 'somebody else'); assert.equal(play([p(0, 0), p(1, 1), p(2, 2)]), 45);
  assert.deepEqual(rank.versus(uid(0), uid(1)), { won: 4, lost: 2 }); assert.deepEqual(rank.versus(uid(1), uid(0)), { won: 2, lost: 4 }); assert.equal(rank.versus(uid(0), uid(9)), null);
});
test('the end of a week: trophies and coins, exactly once, also after the server was off', () => {
  clean(); const w = rank.weekOf(), old = rank.startOf(w - 1) + 1000; rank.meetChat({ id: -1, title: 'Night Owls' }); rank.meetChat({ id: -2, title: 'Second' });
  assert.deepEqual(rank.closeWeeks(), [], 'the first start gives no prizes for the past'); assert.equal(rank.number(), 1); assert.equal(rank.news(db.user(uid(0))), null);
  db.kvSet('week0', w - 3); db.kvSet('closed', w - 4);
  wrote(old, [0, 1, 2, 3], { chat: -1 }); wrote(old, [1, 0, 2], { chat: -2, game: 'ludo', pts: [30, 20, 10] }); wrote(old, [4, 5], { game: 'mafia', pts: [5, 4] }); wrote(rank.startOf(w - 3) + 5, [6, 7]);
  assert.deepEqual(rank.closeWeeks(), [w - 3, w - 2, w - 1]); assert.deepEqual(rank.closeWeeks(), []);
  assert.deepEqual(rank.winners(w - 1, 0, 10).map((t) => [t.name, t.place, t.xp, t.coins]), [['Kabir', 1, 120, 500], ['Meher', 2, 120, 300], ['Zoya', 3, 90, 200], ['Arjun', 4, 70, 75], ['Tara', 5, 5, 75], ['Dev', 6, 4, 75]]);
  assert.equal(rank.winners(w - 3).length, 0, 'two people are no board');
  // everybody, best in a game, and one group: Kabir 500 + Uno 100 + 150, Meher 300 + Ludo 100 + 150, Zoya 200 + 50
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((i) => db.user(uid(i)).coins), [750, 550, 250, 75, 75, 75, 0]);
  assert.deepEqual([...rank.medals(-1)].map(([u, n]) => [u, n]), [[uid(0), 1], [uid(1), 2], [uid(2), 3]]); assert.equal(rank.medal(uid(2), -1), 3); assert.equal(rank.medal(uid(5)), undefined);
  const mine = rank.trophies(uid(0)); assert.deepEqual(mine.map((t) => [t.board, t.game, t.place, t.week]), [['', '', 1, 3], ['', 'uno', 1, 3], ['Night Owls', '', 1, 3], ['Second', '', 2, 3]]);
  wrote(now(), [2, 9], { chat: -2 }); assert.deepEqual(rank.trophies(uid(0), uid(9)).map((t) => t.board).sort(), ['', '', 'A group', 'Second'], 'only the names of groups you share');
  const n = rank.news(db.user(uid(2))); assert.deepEqual([n.week, n.place, n.people, n.coins, n.top.length], [3, 3, 6, 250, 3]); rank.sawNews(uid(2)); assert.equal(rank.news(db.user(uid(2))), null); assert.equal(rank.news(db.user(uid(11))), null);
  assert.deepEqual(rank.past(-1).map((x) => [x.week, x.people, names(x.top)]), [[3, 4, ['Kabir', 'Meher', 'Zoya']]]); db.setHidden(uid(1), true); assert.deepEqual(rank.past(-1)[0].top[1], { place: 2, xp: 90, name: 'Hidden player', key: '' }); db.setHidden(uid(1), false);
});
test('groups: names, keys, a group that got a new number', () => {
  clean(); wrote(now(), [0, 1], { chat: -5 }); assert.deepEqual(rank.nameless(), [-5]); assert.deepEqual(rank.chatsOf(uid(0)), []); assert.equal(rank.home(uid(0)).title, '');
  rank.meetChat({ id: -5, title: 'Night\u202e Owls', username: 'owls' }); const c = rank.chatOf(-5); assert.equal(c.title, 'Night Owls'); assert.match(c.key, /^[0-9a-f]{12}$/); rank.meetChat({ id: -5, title: 'Owls' }); assert.deepEqual([rank.chatOf(-5).key, rank.chatOf(-5).title], [c.key, 'Owls']); assert.equal(rank.chatBy(c.key).id, -5); assert.equal(rank.chatBy('nope'), undefined);
  assert.deepEqual([rank.home(uid(0)).title, rank.home(uid(0)).me.place, rank.home(uid(9)).chat], ['Owls', 1, '']); assert.deepEqual(rank.nameless(), []); rank.moveChat(-5, -1005); assert.equal(rank.board({ chat: -1005 }).length, 2); assert.equal(rank.chatBy(c.key).id, -1005);
});

const con = (i) => ({ user: db.user(uid(i)), room: null });
test('a table knows who is best placed, pays when it ends, and lets people go whose game is over', (t) => {
  clean(); wrote(now(), [0, 1, 2], { pts: [90, 50, 40] });
  const room = new Room({ game: 'snakes', mode: 'classic', host: uid(1) }), all = [1, 0, 2].map(con); t.after(() => room.close()); all.forEach((c) => enter(c, room));
  const v = room.view(all[0].user); assert.deepEqual(v.best, { s: 1, place: 1 }); assert.deepEqual(v.seats.map((s) => s.place), [2, 1, 3]);
  room.opts.places = true; room.start(); assert.deepEqual(room.upset, { uid: uid(0), place: 1 }); assert.equal(room.view(all[0].user).safe, undefined);
  room.startAt -= 600e3; room.g.out = [0]; assert.equal(room.view(all[0].user).safe, true); exit(all[0], true); assert.deepEqual([room.seats[0].left, room.seats[0].kept], [true, true]);
  room.g.pos = [150, 20, 90]; room.g.out = [0, 2]; room.g.over = true; clearTimeout(room.timer); room.finish();
  assert.deepEqual(room.result.map((r) => r.seats), [[0], [2], [1]]); assert.deepEqual([0, 1, 2].map((s) => room.paid[s].xp), [(5 + 20 + 20) * 2 + 20, 10, 30 + 20]); const w = room.view(all[1].user); assert.deepEqual([w.xp, w.how.beat, w.climb.was, w.climb.now, w.coins], [10, 0, 1, 2, 6]); assert.equal(rank.board()[0].name, 'Meher');
});
test('a game goes on after a restart with the same start and the same best placed person', (t) => {
  clean(); wrote(now(), [0, 1, 2]); const room = new Room({ game: 'snakes', mode: 'classic', host: uid(0) }), all = [0, 1].map(con); all.forEach((c) => enter(c, room)); room.start(); room.startAt -= 300e3; all.forEach((c) => exit(c, false)); room.leave(uid(1)); assert.ok(room.seats[1].quit);
  save(); clearTimeout(room.timer); rooms.delete(room.code); load(); const r = rooms.get(room.code); t.after(() => r.close()); assert.ok(Math.abs(Date.now() - r.startAt - 300e3) < 2000); assert.deepEqual(r.upset, { uid: uid(0), place: 1 }); assert.ok(r.seats[1].quit);
});
test('a database from before the ranks keeps its results', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rank-old-')), raw = new DatabaseSync(path.join(dir, 'games.db'));
  raw.exec(`CREATE TABLE users(uid INTEGER PRIMARY KEY, key TEXT UNIQUE NOT NULL, name TEXT NOT NULL, photo TEXT, xp INTEGER DEFAULT 0, streak INTEGER DEFAULT 0, best INTEGER DEFAULT 0, hidden INTEGER DEFAULT 0, seen INTEGER);
    CREATE TABLE results(id INTEGER PRIMARY KEY, ts INTEGER, game TEXT, mode TEXT, uid INTEGER, place INTEGER, win INTEGER, players INTEGER, humans INTEGER, xp INTEGER, chat INTEGER);
    INSERT INTO users(uid,key,name,xp) VALUES(1,'k1','Kabir',62),(2,'k2','Meher',22);
    INSERT INTO results(ts,game,mode,uid,place,win,players,humans,xp,chat) VALUES(${now()},'uno','classic',1,1,1,2,2,50,-1),(${now()},'uno','classic',2,2,0,2,2,22,-1),(${now()},'uno','classic',1,1,1,2,1,12,NULL)`); raw.close();
  const run = (code) => { const r = spawnSync(process.execPath, ['--no-warnings', '--input-type=module', '-e', code], { env: { ...process.env, DATA_DIR: dir }, cwd: path.join(import.meta.dirname, '..'), encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout); };
  const look = `const rank = await import('./server/rank.js'), db = await import('./server/db.js'); console.log(JSON.stringify({ board: rank.board({ span: 'all' }).map((u) => [u.name, u.xp, u.games]), chat: rank.board({ span: 'all', chat: -1 }).length, duel: rank.versus(1, 2), xp: db.user(1).xp })); db.close();`;
  const want = { board: [['Kabir', 50, 1], ['Meher', 22, 1]], chat: 2, duel: { won: 1, lost: 0 }, xp: 62 }; assert.deepEqual(run(look), want); assert.deepEqual(run(look), want, 'a second start changes nothing'); fs.rmSync(dir, { recursive: true, force: true });
});
test.after(() => { db.close(); fs.rmSync(data, { recursive: true, force: true }); });
