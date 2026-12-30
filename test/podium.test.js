// The ranks in Telegram: names and pictures, the text under a finished game, /top and /rank, the end of a week, private messages. With a stand-in for Telegram.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const data = fs.mkdtempSync(path.join(os.tmpdir(), 'podium-')), calls = [], wait = (ms) => new Promise((r) => setTimeout(r, ms));
let refuse = () => null, mid = 10; // (method, body) => [code, text] when Telegram says no
const api = http.createServer(async (q, r) => {
  const parts = []; for await (const c of q) parts.push(c);
  const raw = Buffer.concat(parts), type = q.headers['content-type'] || '', m = q.url.split('/').pop(); let b = {};
  if (/multipart/.test(type)) for (const [k, v] of await new Response(raw, { headers: { 'content-type': type } }).formData()) b[k] = typeof v === 'string' ? (/^[[{]/.test(v) ? JSON.parse(v) : /^-?\d+$/.test(v) ? +v : v.replace(/\r\n/g, '\n')) : Buffer.from(await v.arrayBuffer()); else try { b = JSON.parse(raw); } catch { /* empty */ }
  const no = refuse(m, b); calls.push([m, b, no]); r.setHeader('content-type', 'application/json');
  if (no) return r.end(JSON.stringify({ ok: false, error_code: no[0], description: no[1] }));
  const result = m === 'getUserProfilePhotos' ? { photos: [] } : m === 'getChat' ? { id: b.chat_id, title: 'Asked' } : /^send|^editMessageMedia/.test(m) ? { message_id: b.message_id || ++mid, ...(b.photo || b.media ? { photo: [{ file_id: `F${mid}` }] } : {}) } : true;
  r.end(JSON.stringify({ ok: true, result }));
}).listen(0, '127.0.0.1');
await new Promise((r) => api.on('listening', r));
Object.assign(process.env, { DATA_DIR: data, BOT_TOKEN: '1:TEST', BOT_API: `http://127.0.0.1:${api.address().port}`, APP_URL: 'https://games.test' });
const db = await import('../server/db.js'), rank = await import('../server/rank.js'), tg = await import('../server/telegram.js'), podium = await import('../server/podium.js'), { draw, stop } = await import('../server/poster.js'), { plain, paint } = await import('../server/painter.js');
Object.assign(tg.me, { id: 1, username: 'gamesbot', direct: true });

const NAMES = ['Kabir', 'Meher', 'Zoya', 'Arjun', 'Tara', 'Dev'], uid = (i) => 700 + i, week = rank.weekOf(); NAMES.forEach((n, i) => db.login({ id: uid(i), first_name: n }));
let match = 5e6; const wrote = (ts, order, chat, game = 'uno') => { match++; order.forEach((i, p) => db.q('INSERT INTO results(ts,game,mode,uid,place,win,players,humans,xp,chat,pts,beat,match) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(ts, game, 'classic', uid(i), p + 1, p ? 0 : 1, order.length, order.length, 0, chat, 100 - 10 * p, 0, match)); rank.forget(); };
const ask = (i, chat, more = {}) => ({ message_id: 5, chat: { id: chat, type: chat < 0 ? 'supergroup' : 'private' }, from: { id: uid(i), first_name: NAMES[i] }, ...more }), of = (chat, m = /^send(Photo|Message)$/) => calls.filter(([k, b]) => m.test(k) && b.chat_id === chat), keys = (b) => b.reply_markup.inline_keyboard.flat();
const size = (jpg) => { for (let i = 2; i < jpg.length;) { const t = jpg[i + 1], l = jpg.readUInt16BE(i + 2); if (t >= 0xc0 && t <= 0xc2) return [jpg.readUInt16BE(i + 7), jpg.readUInt16BE(i + 5)]; i += 2 + l; } return null; };
before(() => { for (const [id, title] of [[-1, 'Night Owls'], [-2, 'Rooftop'], [-3, 'Two of us'], [-4, 'No photos here'], [-5, 'Old week']]) rank.meetChat({ id, title }); podium.run(); });
after(() => { stop(); db.close(); api.closeAllConnections(); api.close(); fs.rmSync(data, { recursive: true, force: true }); });

test('names in the pictures: letters stay, decoration goes', () => {
  for (const [name, want] of [['Kabir', 'Kabir'], ['𝓚𝓪𝓫𝓲𝓻', 'Kabir'], ['🅺🅰🅱🅸🆁', 'KABIR'], ['꧁༒ Zoya ༒꧂', 'Zoya'], ['Tara 👑🔥', 'Tara'], ['मेहर', 'मेहर'], ['عمر', 'عمر'], ['  A   B  ', 'A B'], ['🔥🔥🔥', 'Player'], ['', 'Player'], ['Dev (night)', 'Dev (night)']]) assert.equal(plain(name), want, name);
  assert.equal(plain('★', 'This group'), 'This group'); assert.ok(plain('Z\u0300\u0301\u0302\u0303\u0304\u0305\u0306').length <= 4, 'no towers of accents');
});
test('a board and a card are drawn, also with odd or missing things', async () => {
  const row = (i, more) => ({ place: i + 1, name: NAMES[i % 6], key: `k${i}`, xp: 900 - i * 40, coins: 0, ...more }), long = 'Wolfgang Amadeus Maximilian '.repeat(3);
  const board = { kind: 'board', title: 'Night Owls', sub: 'Week 3', right: ['4 days left', '16 players'], rows: Array.from({ length: 10 }, (_, i) => row(i, { was: i + 2 })) }, card = { kind: 'card', name: 'Kabir', key: 'k', medal: 1, place: 1, where: ['This week in', 'Night Owls'], level: 12, line: ['20 XP to pass', 'Meher'], stats: [[3, 'Games won'], [2, 'Best streak'], [90, 'XP this week']], duel: null, trophies: { 1: 2 }, games: [{ game: 'uno', text: '2 wins' }] };
  for (const what of [board, { ...board, rows: [row(0)] }, { ...board, title: ['', long, 'wins week 3'], sub: long, rows: [row(0, { name: long, face: '/nowhere.jpg' }), row(1, { name: '🔥' })] }, card, { ...card, name: long, place: 0, medal: 0, line: 'One game', duel: { won: 0, lost: 7, by: long }, trophies: {}, games: [] }, { ...card, place: 128 }]) {
    const jpg = await paint(what); assert.deepEqual(size(jpg), [1080, 1350]); assert.ok(jpg.length > 60e3 && jpg.length < 600e3, String(jpg.length));
  }
});
test('another process draws them, and one that fails harms nobody', async () => {
  const good = { kind: 'board', title: 'Night Owls', sub: 'Week 3', right: ['', ''], rows: [{ place: 1, name: 'Kabir', key: 'a', xp: 5 }] };
  assert.deepEqual(size(await draw(good)), [1080, 1350]); await assert.rejects(draw({ kind: 'card' }));
  const [a, b] = await Promise.allSettled([draw({ kind: 'board', rows: null }), draw(good)]); assert.equal(a.status, 'rejected'); assert.equal(b.status, 'fulfilled');
});
test('under a finished game: the three best and everybody who played, never too long', () => {
  const rows = [{ name: 'Kabir', place: 1, xp: 300, was: 1, up: 0 }, { name: 'A <b>', place: 2, xp: 200, was: 4, up: 90 }, { name: 'Zoya', place: 3, xp: 150, was: 2, up: 0 }, { name: 'Dev', place: 6, xp: 20, was: 0, up: 20 }], room = { chat: { title: 'Night & Owls' }, standings: { week: 3, rows, more: [{ name: 'Isha', up: 5 }] } }, s = podium.standing(room);
  assert.match(s, /<b>Night &amp; Owls<\/b> · week 3/); assert.match(s, /<b>1<\/b> {2}Kabir · 300 XP\n/); assert.match(s, /A &lt;b&gt; · 200 XP {2}\+90 {2}↑ 2/); assert.match(s, /Zoya · 150 XP {2}↓ 1/); assert.match(s, /Dev · 20 XP {2}\+20<\/blockquote>\nIsha \+5/); assert.equal(podium.standing({}), '');
  const letters = (t) => t.replace(/<[^>]+>/g, '').replace(/&\w+;/g, '.').length;
  assert.equal(podium.fit('Uno', s), `Uno${s}`); assert.ok(podium.fit('x'.repeat(1024 - letters(s) + 3), s).endsWith('</blockquote>'), 'first the last line goes'); assert.equal(podium.fit('x'.repeat(1000), s), 'x'.repeat(1000), 'then the board');
});
test('/top in a group: a picture, the same one is not sent twice, one message at a time, buttons', async () => {
  const t = db.now(); wrote(t, [0, 1, 2], -1); wrote(t, [1, 0, 2], -1, 'ludo'); calls.length = 0;
  await podium.top(ask(2, -1), ''); let [[m, b]] = of(-1); assert.equal(m, 'sendPhoto'); assert.deepEqual(size(b.photo), [1080, 1350]); assert.match(b.caption, /Night Owls<\/b> · week \d+\n/); assert.match(b.caption, /<b>Zoya<\/b> is 3rd, 31 XP to pass/); const first = mid;
  assert.deepEqual(keys(b).map((k) => k.text), ['This week', 'All time', 'Open the ranks']); assert.match(keys(b)[2].url, /startapp=b_[0-9a-f]{12}$/);
  await podium.top(ask(1, -1), ''); assert.equal(of(-1).length, 1, 'not again within seconds');
  const tap = (i, chat, d, id = first) => podium.tap({ id: 'q', from: { id: uid(i), first_name: NAMES[i] }, data: d, message: { message_id: id, chat: { id: chat, type: chat < 0 ? 'supergroup' : 'private' }, photo: [{}] } }), said = () => calls.findLast(([k]) => k === 'answerCallbackQuery')[1].text;
  await tap(1, -1, keys(b)[1].callback_data); const e = calls.findLast(([k]) => k === 'editMessageMedia')[1]; assert.equal(e.message_id, first); assert.match(e.media.caption, /all time/); assert.ok(!/is 1st|is 2nd/.test(e.media.caption), 'the message is for the whole group');
  await tap(1, -1, keys(b)[0].callback_data); assert.match(String(calls.findLast(([k]) => k === 'editMessageMedia')[1].media.media), /^F\d+$/, 'known to Telegram already');
  const key = rank.chatOf(-1).key; await tap(5, -2, `r:b:w:${key}:`); assert.match(said(), /people who play in that group/); await tap(5, uid(5), `r:b:w:${key}:`); assert.match(said(), /people who play in that group/); await tap(0, uid(0), `r:b:w:${key}:`); assert.equal(said(), undefined);
});
test('/top where nobody played, for one game, in private, and in a group without photos', async () => {
  calls.length = 0; await podium.top(ask(5, -2), ''); assert.match(of(-2)[0][1].text, /Nobody is on this board yet/); assert.equal(keys(of(-2)[0][1])[0].callback_data, 'r:play');
  await podium.top(ask(1, uid(1)), 'ludo'); const [, p] = of(uid(1))[0]; assert.match(p.caption, /Ludo · week/); assert.match(p.caption, /<b>Meher<\/b> is 1st/); assert.ok(keys(p).some((k) => k.text === 'Night Owls') && keys(p).some((k) => k.text === 'Everyone'));
  wrote(db.now(), [3, 4], -4); refuse = (m) => (m === 'sendPhoto' ? [400, 'Bad Request: not enough rights to send photos to the chat'] : null); calls.length = 0;
  await podium.top(ask(3, -4), ''); refuse = () => null; const [, x] = of(-4, /^sendMessage$/)[0]; assert.match(x.text, /<blockquote><b>1<\/b> {2}Arjun · 100 XP\n<b>2<\/b> {2}Tara · 90 XP<\/blockquote>/);
});
test('/rank: your own card, somebody else\'s as an answer, and people who are not there', async () => {
  calls.length = 0; await podium.card(ask(0, -1)); let [, b] = of(-1)[0]; assert.match(b.caption, /<b>Kabir<\/b> · NPC, level 1\n/); assert.equal(b.reply_parameters.message_id, 5); assert.equal(keys(b)[0].text, 'Open the ranks');
  const reply = (i, chat, who) => ask(i, chat, { reply_to_message: { message_id: 4, from: who } });
  await podium.card(reply(0, -2, { id: uid(1), first_name: 'Meher' })); [, b] = of(-2)[0]; assert.match(b.caption, /<b>Meher<\/b>[\s\S]*Against Kabir: 1 to 1/); assert.equal(keys(b)[0].text, 'Challenge Meher'); assert.match(keys(b)[0].url, new RegExp(`startapp=p_${db.user(uid(1)).key}$`));
  await podium.card(reply(0, -3, { id: 99, first_name: 'New' })); assert.match(of(-3).at(-1)[1].text, /New has not played yet/); db.setHidden(uid(2), true); rank.forget(); await podium.card(reply(0, -4, { id: uid(2), first_name: 'Zoya' })); assert.match(of(-4).at(-1)[1].text, /Zoya is hidden/); db.setHidden(uid(2), false); rank.forget();
  // In private: the board of a group in which both play, or else everybody. Nobody learns the name of a group that is not theirs.
  const about = (i, j) => ask(i, uid(i), { entities: [{ type: 'text_mention', user: { id: uid(j), first_name: NAMES[j] } }] }), last = (i) => of(uid(i)).at(-1)[1].caption;
  await podium.card(about(0, 3)); assert.match(last(0), /^<b>Arjun<\/b> · NPC, level 1\n\d(st|nd|rd|th) of everyone this week, /); await podium.card(about(1, 0)); assert.match(last(1), /^<b>Kabir<\/b> · NPC, level 1\n\d(st|nd|rd|th) in Night Owls this week, /);
});
test('the week is over: winners in the group, a message for each of them, nothing for whoever does not want it', async () => {
  const start = rank.startOf(week - 1) + 5000; wrote(start, [4, 3, 0, 5], -5); wrote(start + 60, [4, 0, 3, 5], -5, 'ludo'); db.kvSet('week0', week - 1); db.kvSet('closed', week - 2); assert.deepEqual(rank.closeWeeks(), [week - 1]); db.setQuiet(uid(0), true); calls.length = 0;
  refuse = (m, b) => (m === 'sendMessage' && b.chat_id === uid(3) ? [403, 'Forbidden: bot was blocked by the user'] : null); await podium.week(week - 1); refuse = () => null;
  const [, g] = of(-5)[0]; assert.match(g.caption, /^<b>Week 1 is over<\/b>/); assert.match(g.caption, /<b>1<\/b> {2}<a href="tg:\/\/user\?id=704">Tara<\/a> · 200 XP · 150 coins/); assert.equal(of(-5).length, 1);
  const [, t] = of(uid(4))[0]; assert.match(t.text, /1st of everyone\n1st in Old week\nBest in/); assert.match(t.text, /\n\d+ coins are yours/); assert.equal(of(uid(0)).length, 0, 'quiet'); assert.equal(of(uid(3)).length, 1, 'blocked, and the others still get theirs'); assert.equal(of(uid(5)).length, 1);
  calls.length = 0; await podium.week(week - 3); assert.equal(calls.length, 0, 'an old week is no news'); db.setQuiet(uid(0), false);
});
test('the last hours: only where enough people played, and the message goes with the winners', async () => {
  wrote(db.now(), [2, 0, 1], -1); calls.length = 0; await podium.lastHours();
  assert.deepEqual([...new Set(calls.filter(([m]) => /^send/.test(m)).map(([, b]) => b.chat_id))], [-1]); const [, b] = of(-1)[0], id = mid; assert.match(b.caption, /left in week \d/); assert.match(b.caption, /The closest race: <b>\w+<\/b> needs \d+ XP to pass/);
  calls.length = 0; await podium.lastHours(); await wait(50); assert.ok(calls.some(([m, x]) => m === 'deleteMessage' && x.message_id === id), 'never two of them');
});
test('passed by somebody: once a day, not when switched off; a challenge knows whether it arrived', async () => {
  const x = { uid: uid(5), now: 4, by: 'A <b>', xp: 31, chat: -1, title: 'Night Owls' }; calls.length = 0;
  await podium.passed(x); await podium.passed(x); assert.equal(of(uid(5)).length, 1); assert.match(of(uid(5))[0][1].text, /<b>A &lt;b&gt; passed you<\/b>\nYou are 4th in Night Owls now\. 31 XP bring you back/);
  db.setQuiet(uid(4), true); await podium.passed({ ...x, uid: uid(4) }); assert.equal(of(uid(4)).length, 0); await podium.passed({ ...x, uid: 12345 });
  const u = db.user(uid(1)), by = db.user(uid(0)), room = { game: 'uno', code: 'ABCDE' }; assert.equal(await podium.challenge(u, by, room), true); assert.match(of(uid(1)).at(-1)[1].text, /Kabir challenges you/); refuse = () => [403, 'Forbidden']; assert.equal(await podium.challenge(u, by, room), false); refuse = () => null;
  const press = (d) => podium.tap({ id: 'z', from: { id: uid(1), first_name: 'Meher' }, data: d, message: { message_id: 3, chat: { id: uid(1), type: 'private' } } }); await press('r:q'); assert.equal(db.user(uid(1)).quiet, 1); await press('r:l'); assert.equal(db.user(uid(1)).quiet, 0);
});
