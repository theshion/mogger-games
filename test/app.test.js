// The whole server with a stand-in for Telegram: logins, tables, a full game, the bot, a restart.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import { sign, verify } from '../server/auth.js';

const TOKEN = '1:TEST', data = fs.mkdtempSync(path.join(os.tmpdir(), 'games-')), calls = [];
let api, app, port, updates = [], id = 1, mid = 1, pack = 0, started = false;
const login = (n, start) => sign({ user: JSON.stringify({ id: n, first_name: `P${n} <b>` }), auth_date: `${Math.floor(Date.now() / 1000)}`, ...(start ? { start_param: start } : {}) }, TOKEN);
const until = async (f, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 20))) { const x = f(); if (x) return x; } throw new Error(`timed out: ${f}`); };

async function boot() {
  app = spawn(process.execPath, ['--no-warnings', 'server/index.js'], { env: { ...process.env, DEV: '', PORT: '0', HOST: '127.0.0.1', BOT_TOKEN: TOKEN, STARS: 'on', OWNER_ID: '41', APP_URL: 'https://games.test', BOT_API: `http://127.0.0.1:${api.address().port}`, DATA_DIR: data }, stdio: ['ignore', 'pipe', 'inherit'] });
  let out = ''; app.stdout.on('data', (d) => { out += d; });
  port = await until(() => /on port (\d+)/.exec(out)?.[1]);
  await until(() => /is on/.test(out));
}
const halt = () => new Promise((r) => { app.on('exit', r); app.kill('SIGTERM'); });
async function player(n, start, init) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), p = { ws, got: [], room: null, key: '' };
  ws.on('message', (d) => { const m = JSON.parse(d); p.got.push(m); if (m.t === 'room') p.room = m; if (m.t === 'ready') p.key = m.me.key; });
  p.send = (m) => ws.send(JSON.stringify(m));
  p.last = (t) => p.got.findLast((m) => m.t === t);
  await new Promise((r) => ws.on('open', r));
  p.send({ t: 'hello', init: init ?? login(n), start });
  await until(() => p.last('ready') || p.last('login'));
  return p;
}

// Two people in the app finish a game of Uno.
async function playOut(a, b) {
  let seq = -1;
  for (const end = Date.now() + 50000; Date.now() < end && a.room.phase === 'play';) {
    const p = a.room.g.turn === a.room.you ? a : b, g = p.room.g;
    if (p.room.seq !== a.room.seq || a.room.seq === seq || p.room.phase !== 'play') { await new Promise((r) => setTimeout(r, 4)); continue; }
    seq = a.room.seq; const c = g.can[0];
    p.send({ t: 'move', m: c != null ? { a: 'play', c, k: 'r' } : g.drawn != null ? { a: 'pass' } : { a: 'draw' } });
    await until(() => a.room.seq > seq);
    await new Promise((r) => setTimeout(r, 90));
  }
}

before(async () => {
  api = http.createServer(async (q, r) => {
    let raw = ''; for await (const c of q) raw += c;
    const m = q.url.split('/').pop(); let b = {}; try { b = JSON.parse(raw); } catch { b = { raw }; for (const [, k, v] of raw.matchAll(/name="(\w+)"\r\n\r\n([\s\S]*?)\r\n--/g)) b[k] = /^(-?\d+|true|false|[[{][\s\S]*)$/.test(v) ? JSON.parse(v) : v.replace(/\r\n/g, '\n'); }
    let result = true;
    if (m === 'getUpdates') { for (let i = 0; i < 20 && !updates.length; i++) await new Promise((x) => setTimeout(x, 25)); if (r.destroyed) return; /* asked by the server that was just stopped */ result = updates.splice(0); } else calls.push([m, b]);
    if (m === 'sendChatAction' && b.chat_id === 65 && !started) { r.setHeader('content-type', 'application/json'); return r.end('{"ok":false,"error_code":403,"description":"Forbidden: bot can\'t initiate conversation with a user"}'); }
    if (m === 'getChatMember') result = { status: b.user_id === 109 ? 'administrator' : 'member' };
    if (m === 'getMe') result = { id: 1, username: 'gamesbot', has_main_web_app: true, supports_inline_queries: true };
    if (m === 'sendPhoto') result = { message_id: ++mid, photo: [{ file_id: 'F' }] };
    if (m === 'getUserProfilePhotos') result = { total_count: 0, photos: [] };
    if (m === 'getMyDescription') result = { description: 'Written by the owner' };
    if (m === 'getMyShortDescription') result = { short_description: '' };
    if (m === 'sendMessage' || m === 'sendSticker') result = { message_id: ++mid };
    if (m === 'createNewStickerSet') pack = 50;
    if (m === 'addStickerToSet') pack++;
    if (m === 'getStickerSet') { if (!pack) { r.setHeader('content-type', 'application/json'); return r.end('{"ok":false,"error_code":400,"description":"STICKERSET_INVALID"}'); } result = { stickers: Array.from({ length: pack }, (_, i) => ({ file_id: `S${i}`, file_unique_id: `U${i}` })) }; }
    r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ ok: true, result }));
  }).listen(0, '127.0.0.1');
  await new Promise((r) => api.on('listening', r));
  await boot();
});
after(async () => { await halt(); api.closeAllConnections(); api.close(); fs.rmSync(data, { recursive: true, force: true }); });

test('Hollow in a group: a table that opens in the app, and in every menu', async () => {
  const say = (text, chat = { id: -300, type: 'supergroup' }) => updates.push({ update_id: id++, message: { message_id: 6, chat, from: { id: 77, first_name: 'Meher' }, text } });
  say('/hollow hunt'); const [, t] = await until(() => calls.find(([m, b]) => m === 'sendPhoto' && JSON.stringify(b).includes('-300')));
  const all = JSON.stringify(t); assert.match(all, /Hollow/); assert.match(all, /Infected/); assert.match(all, /0 of 12/); assert.match(all, /startapp=r_/);
  say('/help'); const text = await until(() => calls.map((c) => JSON.stringify(c)).find((c) => c.includes('-300') && c.includes('Pick a game'))); assert.match(text, /new:hollow:classic/); assert.match(text, /Hollow/);
  for (const [, b] of calls.filter(([m]) => m === 'setMyCommands')) assert.ok(JSON.stringify(b).includes('hollow'));
});

test('Last Alive in a group: one person is enough, and it is in every menu', async () => {
  const say = (text, chat = { id: -310, type: 'supergroup' }) => updates.push({ update_id: id++, message: { message_id: 7, chat, from: { id: 78, first_name: 'Zoya' }, text } });
  say('/last quick'); const [, t] = await until(() => calls.find(([m, b]) => m === 'sendPhoto' && JSON.stringify(b).includes('-310')));
  const all = JSON.stringify(t); assert.match(all, /Last Alive/); assert.match(all, /Short show/); assert.match(all, /0 of 30/); assert.match(all, /startapp=r_/);
  say('/help'); const text = await until(() => calls.map((c) => JSON.stringify(c)).find((c) => c.includes('-310') && c.includes('Pick a game'))); assert.match(text, /new:last:classic/); assert.match(text, /Last Alive, (Cutline, )?Hollow/);
});

test('No Respawn in a group: a table with its picture, and it is in every menu', async () => {
  const say = (text, chat = { id: -320, type: 'supergroup' }) => updates.push({ update_id: id++, message: { message_id: 8, chat, from: { id: 79, first_name: 'Kabir' }, text } });
  say('/respawn squads'); const [, t] = await until(() => calls.find(([m, b]) => m === 'sendPhoto' && JSON.stringify(b).includes('-320')));
  const all = JSON.stringify(t); assert.match(all, /No Respawn/); assert.match(all, /Squads/); assert.match(all, /0 of 12/); assert.match(all, /startapp=r_/);
  say('/help'); const text = await until(() => calls.map((c) => JSON.stringify(c)).find((c) => c.includes('-320') && c.includes('Pick a game'))); assert.match(text, /new:respawn:classic/); assert.match(text, /No Respawn, Last Alive/);
  for (const [, b] of calls.filter(([m]) => m === 'setMyCommands')) assert.ok(JSON.stringify(b).includes('respawn'));
});

test('Act Natural in a group: a table with its picture, and it is in every menu', async () => {
  const say = (text, chat = { id: -330, type: 'supergroup' }) => updates.push({ update_id: id++, message: { message_id: 9, chat, from: { id: 80, first_name: 'Arjun' }, text } });
  say('/hide quick'); const [, t] = await until(() => calls.find(([m, b]) => m === 'sendPhoto' && JSON.stringify(b).includes('-330')));
  const all = JSON.stringify(t); assert.match(all, /Act Natural/); assert.match(all, /Short take/); assert.match(all, /0 of 16/); assert.match(all, /startapp=r_/);
  say('/help'); const text = await until(() => calls.map((c) => JSON.stringify(c)).find((c) => c.includes('-330') && c.includes('Pick a game'))); assert.match(text, /new:act:classic/); assert.match(text, /Act Natural/);
  for (const [, b] of calls.filter(([m]) => m === 'setMyCommands')) assert.ok(JSON.stringify(b).includes('hide'));
  say('/howto hide'); const how = await until(() => calls.map((c) => JSON.stringify(c)).find((c) => c.includes('-330') && c.includes('Chhupo ya dhundho'))); assert.match(how, /new:act:classic/); say('/howto'); await until(() => calls.map((c) => JSON.stringify(c)).find((c) => c.includes('-330') && c.includes('Practice karo') && c.includes('new:air:easy')));
});

test('Paint Job in a group: a table with its picture, its guide, and it is in every menu', async () => {
  const say = (text, chat = { id: -340, type: 'supergroup' }) => updates.push({ update_id: id++, message: { message_id: 9, chat, from: { id: 81, first_name: 'Zoya' }, text } }); let from = calls.length; const here = (x) => until(() => calls.slice(from).map((c) => JSON.stringify(c)).find((c) => c.includes('-340') && c.includes(x)));
  say('/heist quick'); const [, t] = await until(() => calls.find(([m, b]) => m === 'sendPhoto' && JSON.stringify(b).includes('-340'))), all = JSON.stringify(t); assert.match(all, /Paint Job/); assert.match(all, /Quick job/); assert.match(all, /0 of 12/); assert.match(all, /startapp=r_/); assert.doesNotMatch(all, /Thieves|Steals/);
  say('/help'); assert.match(await here('Pick a game'), /new:gallery:classic/); for (const [, b] of calls.filter(([m]) => m === 'setMyCommands')) assert.ok(JSON.stringify(b).includes('heist'));
  for (const word of ['heist', 'Paint Job', 'gallery']) { from = calls.length; say(`/howto ${word}`); assert.match(await here('Chori karo ya pakdo'), /new:gallery:classic/); }
  from = calls.length; say('/modes'); await here('Quiet day'); const parts = calls.slice(from).filter(([m, b]) => m === 'sendMessage' && b.chat_id === -340).map(([, b]) => b.text); assert.ok(parts.length > 1 && parts.every((x) => x.length < 4000), `${parts.map((x) => x.length)}`); const said = parts.join('\n'); for (const x of ['Paint Job', 'The big job', 'Act Natural', 'Uno', 'Snakes']) assert.ok(said.includes(x), x);
});

test('only logins signed by Telegram are accepted', async () => {
  const good = login(5);
  assert.equal(verify(good, TOKEN).user.id, 5);
  assert.equal(verify(good.replace('P5', 'P6'), TOKEN), null);
  assert.equal(verify(good, '2:OTHER'), null);
  assert.equal(verify(good, ''), null);
  assert.equal(verify(good, TOKEN, Date.now() / 1000 + 3 * 86400), null);
  for (const bad of ['', 'hash=00', good.replace(/hash=\w+/, 'hash=zz')]) { const p = await player(0, '', bad); assert.ok(p.last('login')); assert.equal(p.last('ready'), undefined); }
  const [a, b] = [await player(1), await player(2)]; assert.match(a.last('ready').build, /^[\w-]{10}$/); assert.equal(a.last('ready').build, b.last('ready').build, 'an app that stays open loads itself again when this changes');
});

test('pages, headers and pictures', async () => {
  const get = (u) => fetch(`http://127.0.0.1:${port}${u}`);
  const r = await get('/');
  assert.equal(r.status, 200); assert.match(r.headers.get('content-security-policy'), /default-src 'none'/);
  assert.equal((await get('/js/main.js')).status, 200);
  for (const u of ['/server/config.js', '/../server/config.js', '/%2e%2e/.env', '/a/nobodynobody.jpg']) assert.equal((await get(u)).status, 404, u);
  assert.equal((await fetch(`http://127.0.0.1:${port}/`, { method: 'POST' })).status, 405);
});

test('friends share a table, play it out and nobody sees another hand', { timeout: 60000 }, async () => {
  const a = await player(11); a.send({ t: 'create', game: 'uno', mode: 'classic', kind: 'friends' });
  const code = (await until(() => a.room)).code, b = await player(12, `r_${code}`);
  await until(() => a.room.seats.length === 2);
  b.send({ t: 'start' }); assert.match((await until(() => b.last('err'))).text, /host/);
  a.send({ t: 'start' });
  await until(() => a.room.phase === 'play' && b.room?.phase === 'play');
  assert.equal(a.room.g.hand.length, 7); assert.notDeepEqual(a.room.g.hand, b.room.g.hand);
  assert.ok(!JSON.stringify(b.room).includes(JSON.stringify(a.room.g.hand)));
  const off = a.room.g.turn === a.room.you ? b : a; off.send({ t: 'move', m: { a: 'draw' } }); await until(() => off.last('err'));
  await playOut(a, b);
  assert.equal(a.room.phase, 'end'); assert.equal(a.room.result[0].place, 1);
  const [w, l] = a.room.result[0].seats.includes(a.room.you) ? [a, b] : [b, a]; await until(() => w.room.xp && l.room.xp);
  assert.ok(w.room.xp >= 35 && l.room.xp >= 5 && w.room.xp > l.room.xp); assert.deepEqual([w.room.how.beat, w.room.how.win, l.room.how.beat], [1, true, 0]); assert.deepEqual([w.room.climb.now, l.room.climb.now, l.room.climb.next.name], [1, 2, w.last('ready').me.name]);
  l.send({ t: 'board' }); const d = await until(() => l.last('board')); assert.deepEqual([d.list.length, d.people, d.me.place, d.chat, d.span], [2, 2, 2, '', 'week']); assert.equal(d.leaders.uno.name, d.list[0].name); assert.ok(d.ends > 0);
  a.ws.close(); b.ws.close();
});

test('strange messages do no harm', async () => {
  const p = await player(21);
  for (const m of [null, 1, [], { t: '__proto__' }, { t: 'constructor' }, { t: 'create', game: '__proto__' }, { t: 'create', game: 'ludo', mode: 'constructor', kind: 'bots', players: 1e9 }, { t: 'move' }, { t: 'move', m: { a: 'move', i: '__proto__' } }, { t: 'move', m: { a: 'roll', v: 6 } }, { t: 'opts', rule: '__proto__' }, { t: 'say', i: 'length' }, { t: 'kick', i: -1 }]) p.send(m);
  p.ws.send('{'); p.send({ t: 'ping' });
  await until(() => p.last('pong')); p.ws.close();
  assert.equal((await fetch(`http://127.0.0.1:${port}/health`)).status, 200);
});

test('an empty bot profile is filled in, the owner\'s own text stays', async () => {
  await until(() => calls.find(([m]) => m === 'setMyProfilePhoto'));
  const names = calls.map(([m]) => m);
  assert.ok(names.includes('setMyShortDescription')); assert.ok(!names.includes('setMyDescription'));
  assert.match(calls.find(([m]) => m === 'setMyProfilePhoto')[1].raw, /attach:\/\/picture[\s\S]*name="picture"/);
});

test('a group table: message, joining, result of a restart', async () => {
  calls.length = 0;
  updates.push({ update_id: id++, message: { message_id: 5, chat: { id: -100, type: 'supergroup' }, from: { id: 31, first_name: 'Host & <i>' }, text: '/ludo@gamesbot' } });
  const sent = await until(() => calls.find(([m]) => m === 'sendPhoto')), code = /startapp=r_([A-Z0-9]+)/.exec(JSON.stringify(sent[1]))[1];
  const p = await player(31, `r_${code}`);
  assert.equal((await until(() => p.room)).host, true);
  const edit = await until(() => calls.find(([m]) => m === 'editMessageCaption'));
  assert.match(edit[1].caption, /P31 &lt;b&gt;/);
  p.send({ t: 'bot' }); p.send({ t: 'start' });
  await until(() => p.room.phase === 'play');
  await halt(); await boot();
  const q = await player(31, '');
  assert.equal(q.last('resume')?.code ?? (await until(() => q.last('resume'))).code, code);
  q.send({ t: 'join', code }); await until(() => q.room?.phase === 'play');
  assert.equal(q.room.you, 0); q.ws.close();
});

test('the bot answers in private chats and inline', async () => {
  calls.length = 0;
  const dm = (text) => updates.push({ update_id: id++, message: { message_id: 1, chat: { id: 41, type: 'private' }, from: { id: 41, first_name: 'A' }, text } });
  dm('/start'); dm('/start r_ABCDE'); dm('/uno'); dm('/top'); dm('hello'); updates.push({ update_id: id++, inline_query: { id: '9', from: { id: 41 }, query: '' } });
  for (const answer of [/start=r_ABCDE/, /start=o_uno/, /startapp=g_snakes_/, /<b>Everyone<\/b> · week 1/]) await until(() => answer.test(JSON.stringify(calls))); // the board is a picture and comes later than the rest
  const all = JSON.stringify(calls);
  assert.ok(!all.includes(TOKEN));
});

const group = { id: -200, type: 'supergroup' }, who = (n) => ({ id: n, first_name: `P${n}` });
const say = (n, text) => updates.push({ update_id: id++, message: { message_id: ++mid, chat: group, from: who(n), text } });
const tap = (n, data) => updates.push({ update_id: id++, callback_query: { id: `q${id}`, from: who(n), data, message: { message_id: 1, chat: group } } });
const sent = (method, f = () => true) => calls.findLast(([m, b]) => m === method && f(b))?.[1];
async function look(n) {
  const qid = `i${id}`; updates.push({ update_id: id++, inline_query: { id: qid, from: who(n), query: '', chat_type: 'supergroup' } });
  return (await until(() => sent('answerInlineQuery', (b) => b.inline_query_id === qid))).results;
}

test('the group gets its own commands and a hello', async () => {
  calls.length = 0;
  updates.push({ update_id: id++, my_chat_member: { chat: group, from: who(51), old_chat_member: { status: 'left' }, new_chat_member: { status: 'member' } } });
  const c = await until(() => sent('setMyCommands', (b) => b.scope?.chat_id === -200));
  assert.ok(c.commands.some((x) => x.command === 'invite'));
  assert.match((await until(() => sent('sendPhoto'))).caption, /\/join/);
  calls.length = 0; say(51, '/play Some Song'); say(51, '/play');
  await until(() => sent('sendPhoto')); await new Promise((r) => setTimeout(r, 100));
  assert.equal(calls.filter(([m]) => m === 'sendPhoto').length, 1); // the song was for the music bot
});

test('Uno in the group chat, together with a player in the app', { timeout: 90000 }, async () => {
  calls.length = 0;
  await until(() => pack === 111); // made for the person who wrote to the bot in private
  say(51, '/uno@gamesbot');
  const code = /<code>([A-Z0-9]{5})<\/code>/.exec((await until(() => sent('sendPhoto'))).caption)[1];
  tap(52, `t:start:${code}`); await until(() => sent('answerCallbackQuery', (b) => b.show_alert && /Join/.test(b.text)));
  tap(52, `t:join:${code}`); await until(() => sent('answerCallbackQuery', (b) => b.text === 'You are in'));
  const app3 = await player(53, `r_${code}`);
  await until(() => app3.room?.seats.length === 3);
  say(52, '/begin'); await until(() => sent('sendMessage', (b) => /Only the host/.test(b.text)));
  say(54, '/invite'); assert.match((await until(() => sent('sendPhoto', (b) => /calls/.test(b.caption)))).caption, /P54/);
  tap(51, `t:start:${code}`);
  await until(() => app3.room.phase === 'play');
  await until(() => sent('sendSticker')); const first = await until(() => sent('sendMessage', (b) => /your turn/.test(b.text)));
  assert.equal(first.reply_markup.inline_keyboard[0][0].switch_inline_query_current_chat, '');
  const files = calls.filter(([m]) => m === 'sendSticker').length; assert.equal(files, 1);
  let moves = 0, colours = 0;
  for (const end = Date.now() + 75000; Date.now() < end && app3.room.phase === 'play';) {
    const g = app3.room.g, seq = app3.room.seq;
    if (g.turn === 2) app3.send({ t: 'move', m: g.can.length ? { a: 'play', c: g.can[0], k: 'r' } : g.drawn != null ? { a: 'pass' } : { a: 'draw' } });
    else {
      const n = 51 + g.turn, list = await look(n);
      if (app3.room.seq !== seq) continue;
      const go = list.filter((x) => /^(c\d|draw|pass)/.test(x.id)), x = go.find((y) => y.id[0] === 'c') || go[0];
      assert.equal(list.length, g.counts[g.turn] + 2); assert.ok(x, JSON.stringify(list));
      if (!moves) { const wrong = await look(51 + (1 - g.turn)); assert.ok(wrong.every((y) => !/^(c\d|draw|pass)/.test(y.id))); }
      updates.push({ update_id: id++, message: { message_id: ++mid, chat: group, from: who(n), via_bot: { id: 1 }, sticker: { file_unique_id: `U${x.sticker_file_id.slice(1)}` } } });
      if (+x.id.slice(1) >= 100) {
        await until(() => sent('sendMessage', (b) => /pick a colour/.test(b.text) && b.text.includes(`P${n}`)));
        tap(n === 51 ? 52 : 51, `t:col:${code}:g`); await until(() => sent('answerCallbackQuery', (b) => /not your card/.test(b.text)));
        tap(n, `t:col:${code}:g`); colours++;
      }
      moves++;
    }
    await until(() => app3.room.seq > seq);
    await new Promise((r) => setTimeout(r, 90));
  }
  assert.equal(app3.room.phase, 'end'); assert.ok(moves > 5);
  const over = await until(() => sent('sendMessage', (b) => / won</.test(b.text)));
  assert.match(over.reply_markup.inline_keyboard[0][0].callback_data, /^t:again:/);
  calls.length = 0; tap(52, `t:again:${code}`);
  await until(() => app3.room.phase === 'lobby'); assert.equal(app3.room.seats.length, 3);
  assert.ok(await until(() => sent('sendPhoto')));
  say(51, '/close'); await until(() => app3.last('closed')); app3.ws.close();
});

test('Mafia in the group chat: private roles, votes in the group, a result', { timeout: 110000 }, async () => {
  calls.length = 0;
  const town = { id: -1002222, type: 'supergroup' }, five = [61, 62, 63, 64, 65];
  const press = (n, data, chat = town) => { const qid = `m${id}`; updates.push({ update_id: id++, callback_query: { id: qid, from: who(n), data, message: { message_id: 1, chat } } }); return until(() => sent('answerCallbackQuery', (b) => b.callback_query_id === qid)); };
  updates.push({ update_id: id++, message: { message_id: ++mid, chat: town, from: who(61), text: '/mafia' } });
  const code = await until(() => /<code>([A-Z0-9]{5})<\/code>/.exec(JSON.stringify(calls.filter(([m]) => m === 'sendPhoto')))?.[1]);
  for (const n of [62, 63, 64]) assert.equal((await press(n, `t:join:${code}`)).text, 'You are in');
  assert.match((await press(61, `t:start:${code}`)).text, /at least 5/);
  assert.equal((await press(65, `t:join:${code}`)).url, `https://t.me/gamesbot?start=m_${code}`); // has never started the bot
  started = true;
  updates.push({ update_id: id++, message: { message_id: 1, chat: { id: 65, type: 'private' }, from: who(65), text: `/start m_${code}` } });
  await until(() => sent('sendMessage', (b) => b.chat_id === 65 && /You are in/.test(b.text)));
  assert.equal((await press(61, `t:start:${code}`)).text, 'Here we go');
  const roles = {};
  for (const n of five) roles[n] = (await press(n, `m:${code}:0:me`)).text.split('.')[0];
  assert.deepEqual(Object.values(roles).sort(), ['Detective', 'Doctor', 'Don', 'Townie', 'Townie']);
  assert.match((await press(71, `m:${code}:0:me`)).text, /not playing/);
  const step = () => Math.max(...[...JSON.stringify(calls).matchAll(new RegExp(`m:${code}:(\\d+):`, 'g'))].map((x) => +x[1])), over = () => sent('sendMessage', (b) => /t:again/.test(JSON.stringify(b))) || calls.find(([m, b]) => m === 'sendPhoto' && /t:again/.test(JSON.stringify(b)));
  let done = -1; const dm = (n) => ({ id: n, type: 'private' }), don = five.find((n) => roles[n] === 'Don');
  for (const end = Date.now() + 95000; Date.now() < end && !over();) {
    const s = step();
    if (s === done) { await new Promise((r) => setTimeout(r, 60)); continue; }
    done = s;
    const t = five.indexOf(don);
    await Promise.all(five.flatMap((n, i) => [
      press(n, `m:${code}:${s}:n:${n === don ? (t + 1) % 5 : i ? 0 : 1}:check`, dm(n)), press(n, `m:${code}:${s}:r`), press(n, `m:${code}:${s}:v:${n === don ? -1 : t}`), press(n, `m:${code}:${s}:j:yes`)]));
  }
  const fin = await until(over), text = JSON.stringify(fin);
  assert.match(text, /The town won/); assert.match(text, /Don/);
  const early = calls.slice(0, calls.findIndex(([m, b]) => /The vote|Who goes/.test(JSON.stringify(b)))).filter(([m, b]) => JSON.stringify(b).includes('-1002222'));
  for (const n of five) assert.ok(!early.some(([, b]) => new RegExp(`P${n}[^,]{0,30}(${roles[n]})`).test(b.caption || b.text || '')), 'the group does not see roles');
  assert.match((await press(62, `t:again:${code}:mafia`)).text, /open again/);
});

test('Dead Air in the group chat: secrets in a window, one message a round, a vote, a result', { timeout: 110000 }, async () => {
  calls.length = 0;
  const gc = { id: -1003333, type: 'supergroup', username: 'latenightgc' }, four = [81, 82, 83, 84], here = ([, b]) => b.chat_id === gc.id;
  const press = (n, data) => { const qid = `a${id}`; updates.push({ update_id: id++, callback_query: { id: qid, from: who(n), data, message: { message_id: 1, chat: gc } } }); return until(() => sent('answerCallbackQuery', (b) => b.callback_query_id === qid)); };
  updates.push({ update_id: id++, message: { message_id: ++mid, chat: gc, from: who(81), text: '/deadair short' } });
  const code = await until(() => /<code>([A-Z0-9]{5})<\/code>/.exec(JSON.stringify(calls.filter(([m]) => m === 'sendPhoto')))?.[1]);
  assert.match(JSON.stringify(calls), /t\.me\/latenightgc\?videochat/);
  assert.match((await press(81, `t:start:${code}`)).text, /at least/);
  for (const n of [82, 83, 84]) assert.equal((await press(n, `t:join:${code}`)).text, 'You are in');
  assert.equal((await press(81, `t:start:${code}`)).text, 'Here we go');
  const role = {}; for (const n of four) { const a = await press(n, `a:${code}:1:me`); assert.ok(a.show_alert); role[n] = /You are the ghost/.test(a.text) ? 'ghost' : 'crew'; }
  assert.equal(Object.values(role).filter((r) => r === 'ghost').length, 1); assert.match((await press(71, `a:${code}:1:me`)).text, /not in this game/);
  const ghost = four.find((n) => role[n] === 'ghost'), g = four.indexOf(ghost), kinds = new Set();
  const step = () => Math.max(1, ...[...JSON.stringify(calls).matchAll(new RegExp(`a:${code}:(\\d+):`, 'g'))].map((x) => +x[1])), over = () => calls.find(([, b]) => new RegExp(`t:again:${code}:air`).test(JSON.stringify(b)));
  let done = 0;
  for (const end = Date.now() + 90000; Date.now() < end && !over();) {
    const s = step(); if (s === done) { await new Promise((r) => setTimeout(r, 60)); continue; }
    const post = await until(() => calls.findLast((c) => /send/.test(c[0]) && here(c) && JSON.stringify(c[1]).includes(`a:${code}:${s}:`)));
    const text = post[1].text || post[1].caption || String(post[1].raw); done = s; kinds.add(text.split('\n')[0]);
    assert.ok(!/undefined|\[object/.test(text), text); assert.ok(!/\p{Emoji_Presentation}/u.test(text));
    if (/:me"/.test(JSON.stringify(post[1]))) assert.ok((await press(four[0], `a:${code}:${s}:me`)).text.length <= 200);
    await Promise.all(four.flatMap((n, i) => [press(n, `a:${code}:${s}:r`), press(n, `a:${code}:${s}:p:${i ? 0 : 1}`), press(n, `a:${code}:${s}:n`), press(n, `a:${code}:${s}:v:${n === ghost ? -1 : g}`)]));
  }
  assert.match(JSON.stringify(await until(over)), /found the ghost|to sunrise|ghost won/); assert.ok(kinds.size > 2, [...kinds].join());
  assert.match((await press(81, `a:${code}:1:me`)).text, /over/);
  assert.match((await press(82, `t:again:${code}:air`)).text, /open again/);
});

test('one table for each game in a group, a second request sits down at the first', { timeout: 30000 }, async () => {
  calls.length = 0;
  const gc = { id: -1004444, type: 'supergroup' }, say = (n, text) => updates.push({ update_id: id++, message: { message_id: ++mid, chat: gc, from: who(n), text } });
  const press = (n, data) => { const qid = `o${id}`; updates.push({ update_id: id++, callback_query: { id: qid, from: who(n), data, message: { message_id: 1, chat: gc } } }); return until(() => sent('answerCallbackQuery', (b) => b.callback_query_id === qid)); };
  const codes = () => new Set([...JSON.stringify(calls).matchAll(/<code>([A-Z0-9]{5})<\/code>/g)].map((x) => x[1])), note = (re) => until(() => sent('sendMessage', (b) => b.chat_id === gc.id && re.test(b.text)));
  say(91, '/deadair short'); await until(() => codes().size === 1); const [code] = codes();
  await new Promise((r) => setTimeout(r, 200));
  say(92, '/deadair long'); await note(/already has an open table here. You are in/);
  await press(93, 'new:air:classic'); await until(() => calls.filter(([m, b]) => m === 'sendMessage' && /already has an open table/.test(b.text)).length === 2);
  assert.equal(codes().size, 1); assert.equal((await press(94, `t:join:${code}`)).text, 'You are in');
  assert.match((await press(92, `t:start:${code}`)).text, /Only the host/);
  assert.equal((await press(91, `t:start:${code}`)).text, 'Here we go');
  say(95, '/deadair'); await note(/being played here right now/); assert.equal(codes().size, 1);
  say(95, '/ludo'); await until(() => codes().size === 2);
  // Played in the app it counts just the same, also for Play again.
  const ludo = [...codes()].find((c) => c !== code), a = await player(95, `r_${ludo}`), b = await player(96, `r_${ludo}`);
  await until(() => b.room?.seats.length === 2); a.send({ t: 'start' }); await until(() => b.room.phase === 'play');
  say(97, '/ludo'); await note(/Ludo is being played here right now/); assert.match((await press(98, 'new:ludo:quick')).text, /Ludo is being played here right now/); assert.equal(codes().size, 2);
  a.ws.close(); b.ws.close();
  say(91, '/close'); await note(/closed/);
});

test('whoever opened the table is the host, no matter who sits down first', { timeout: 40000 }, async () => {
  calls.length = 0;
  const gc = { id: -1007777, type: 'supergroup' }, say = (n, text) => updates.push({ update_id: id++, message: { message_id: ++mid, chat: gc, from: who(n), text } });
  const at = () => [...new Set([...JSON.stringify(calls.filter(([, b]) => b.chat_id === gc.id)).matchAll(/startapp=r_([A-Z0-9]{5})/g)].map((x) => x[1]))]; // tables of earlier tests may still be talking
  for (const [k, game] of [[0, 'hide'], [1, 'ludo'], [2, 'last'], [3, 'respawn'], [4, 'heist']]) {
    const [mine, first, late] = [120, 121, 122].map((n) => n + 10 * k); say(mine, `/${game}`); const code = await until(() => at()[k]);
    const b = await player(first, `r_${code}`); await until(() => b.room); assert.equal(b.room.host, false, 'sat down first'); assert.equal(b.room.boss, `P${mine}`); assert.ok(!b.room.seats[0].host);
    b.send({ t: 'start' }); assert.match((await until(() => b.last('err'))).text, /Only the host/);
    await until(() => calls.some(([m, x]) => m === 'editMessageCaption' && x.caption.includes(`Tap join, P${mine} starts the game`)), 6000);
    const a = await player(mine, `r_${code}`); await until(() => a.room?.seats.length === 2); assert.equal(a.room.host, true); assert.deepEqual(a.room.seats.map((s) => s.host), [false, true]); assert.equal(a.room.boss, undefined);
    // Goes out and comes back: another host meanwhile, and then the first one again.
    a.send({ t: 'leave' }); await until(() => b.room.host); const c = await player(late, `r_${code}`); await until(() => c.room); assert.equal(c.room.host, false);
    a.send({ t: 'join', code }); await until(() => b.room.seats.length === 3 && !b.room.host); await until(() => a.room.seats.length === 3 && a.room.host);
    a.send({ t: 'start' }); await until(() => c.room.phase === 'play'); for (const p of [a, b, c]) { p.send({ t: 'leave' }); p.ws.close(); }
  }
  // Shared into a chat: the table belongs to whoever shared it, also if somebody else opens it first.
  updates.push({ update_id: id++, inline_query: { id: 'share', from: who(170), query: '', chat_type: 'group' } });
  const [, g, code] = /g_(uno)_([A-Z0-9]{8})/.exec(JSON.stringify(await until(() => sent('answerInlineQuery', (b) => b.inline_query_id === 'share'))));
  const b = await player(171, `g_${g}_${code}`); await until(() => b.room); assert.equal(b.room.host, false); const a = await player(170, `g_${g}_${code}`); await until(() => a.room?.host); assert.equal(b.room.host, false);
  for (const p of [a, b]) p.ws.close();
});

test('ranks: standings under a game played in the app, the board behind a button of the group, a card, a challenge', { timeout: 70000 }, async () => {
  calls.length = 0;
  const gc = { id: -1008888, type: 'supergroup', title: 'Night & Owls' }, say = (n, text) => updates.push({ update_id: id++, message: { message_id: ++mid, chat: gc, from: who(n), text } }), post = (f) => calls.findLast(([m, b]) => m === 'sendPhoto' && b.chat_id === gc.id && f(b))?.[1];
  say(201, '/uno'); const table = await until(() => post((b) => /Table code/.test(b.caption))), code = /<code>([A-Z0-9]{5})<\/code>/.exec(table.caption)[1], a = await player(201, `r_${code}`), b = await player(202, `r_${code}`);
  await until(() => a.room?.host && a.room.seats.length === 2); a.send({ t: 'start' }); await until(() => a.room.phase === 'play' && b.room.phase === 'play'); await playOut(a, b); assert.equal(a.room.phase, 'end');
  const end = await until(() => post((x) => / won</.test(x.caption))); assert.match(end.caption, /<b>Night &amp; Owls<\/b> · week 1\n<blockquote><b>1<\/b> {2}P20\d &lt;b&gt; · \d+ XP {2}\+\d+\n<b>2<\/b>/); assert.ok(end.disable_notification); assert.ok(await until(() => sent('deleteMessage', (x) => x.chat_id === gc.id)));
  const [again, ranks] = end.reply_markup.inline_keyboard[0], key = /startapp=b_([0-9a-f]{12})$/.exec(ranks.url)[1]; assert.equal(again.callback_data, 'new:uno:classic');
  // Somebody who never played there comes through that button and sees the board, others do not.
  const c = await player(203, `b_${key}`), x = await player(204, `p_${a.key}`); assert.equal((await until(() => c.last('go'))).chat, key); assert.equal((await until(() => x.last('go'))).who.key, a.key);
  c.send({ t: 'board', chat: key }); const d = await until(() => c.last('board')); assert.deepEqual([d.title, d.list.length, d.me], ['Night & Owls', 2, null]); assert.deepEqual(d.groups, [{ key, title: 'Night & Owls' }]); assert.deepEqual([d.latest.length, d.leaders.uno.key], [1, d.list[0].key]);
  x.send({ t: 'board', chat: key }); assert.match((await until(() => x.last('err'))).text, /people who play in that group/); x.send({ t: 'board', chat: 'nobodyatall1' }); x.send({ t: 'board', span: 'past' }); assert.deepEqual((await until(() => x.last('board'))).past, []);
  a.send({ t: 'who', key: b.key }); const card = await until(() => a.last('who')); assert.deepEqual([card.name, card.here, card.board, card.duel.won + card.duel.lost, card.games[0].game], [b.last('ready').me.name, true, '', 1, 'uno']);
  a.send({ t: 'who', key: b.key, chat: key }); const near = await until(() => a.last('who') !== card && a.last('who')); assert.deepEqual([near.board, near.place], ['Night & Owls', d.list.find((u) => u.key === b.key).place], 'the place on the board that is open');
  x.send({ t: 'who', key: b.key, chat: key }); assert.equal((await until(() => x.last('who'))).board, '', 'the name of a group is only for people who play there');
  // A challenge: in the app at once, from the bot when they are not there, and not every minute.
  for (const p of [a, b]) p.send({ t: 'leave' }); c.send({ t: 'dare', key: a.key, game: 'ludo' }); const got = await until(() => a.last('dared')); assert.deepEqual([got.game, got.from.key, got.code], ['ludo', c.key, (await until(() => c.room)).code]); assert.equal((await until(() => c.last('asked'))).ok, true);
  c.send({ t: 'leave' }); c.send({ t: 'dare', key: a.key, game: 'uno' }); assert.match((await until(() => c.last('err'))).text, /ten minutes/);
  b.ws.close(); await new Promise((r) => setTimeout(r, 100)); c.send({ t: 'dare', key: b.key, game: 'uno' }); assert.match((await until(() => sent('sendMessage', (m) => m.chat_id === 202 && /challenges you/.test(m.text)))).text, /P203 &lt;b&gt; challenges you<\/b>\nUno/);
  a.send({ t: 'quiet', on: true }); await until(() => a.last('me')?.me?.quiet || a.last('me')?.quiet); x.send({ t: 'dare', key: a.key, game: 'uno' }); await until(() => /does not take challenges/.test(x.last('err').text));
  say(202, '/top'); const [, top] = await until(() => calls.find(([m, y]) => m === 'sendPhoto' && y.raw?.includes('ranks.jpg'))); assert.match(top.caption, /<b>Night &amp; Owls<\/b> · week 1\n<b>P20\d &lt;b&gt;<\/b> leads by \d+ XP\./); assert.match(top.caption, /<b>P202<\/b> is (1st|2nd)/); assert.equal(top.reply_markup.inline_keyboard[1][0].text, 'Open the ranks');
  for (const p of [a, c, x]) p.ws.close();
});

test('a host who went away: somebody else takes over, an old table makes room for a new one', { timeout: 40000 }, async () => {
  process.env.HOST_AWAY = '900'; await halt(); await boot();
  try {
    calls.length = 0;
    const gc = { id: -1005555, type: 'supergroup' }, say = (n, text) => updates.push({ update_id: id++, message: { message_id: ++mid, chat: gc, from: who(n), text } }), rest = (ms) => new Promise((r) => setTimeout(r, ms));
    const press = (n, data) => { const qid = `h${id}`; updates.push({ update_id: id++, callback_query: { id: qid, from: who(n), data, message: { message_id: 1, chat: gc } } }); return until(() => sent('answerCallbackQuery', (b) => b.callback_query_id === qid)); };
    const codes = () => [...new Set([...JSON.stringify(calls).matchAll(/<code>([A-Z0-9]{5})<\/code>/g)].map((x) => x[1]))];
    say(101, '/deadair'); const code = await until(() => codes()[0]);
    assert.equal((await press(102, `t:join:${code}`)).text, 'You are in');
    assert.match((await press(102, `t:bot:${code}`)).text, /Only the host/);
    // A group admin at the table need not wait, and the host stays the host.
    await press(109, `t:join:${code}`); assert.match((await press(109, `t:bot:${code}`)).text, /sits down/);
    assert.match((await press(101, `t:bot:${code}`)).text, /sits down/); assert.match((await press(102, `t:bot:${code}`)).text, /Only the host/);
    await rest(1000);
    assert.match((await press(103, `t:bot:${code}`)).text, /Join the table first/);
    say(104, '/deadair'); await until(() => sent('sendMessage', (b) => /The host is away, so you are the host now/.test(b.text)));
    assert.match((await press(104, `t:bot:${code}`)).text, /sits down/); assert.match((await press(101, `t:bot:${code}`)).text, /sits down/, 'who opened the table is back');
    assert.match((await press(104, `t:bot:${code}`)).text, /Only the host/); assert.equal(codes().length, 1);
    await rest(1000);
    assert.equal((await press(102, `t:start:${code}`)).text, 'Here we go', 'anybody at the table, after two minutes');
    // Nobody touched this one for a long time.
    say(105, '/ludo'); await until(() => codes().length === 2);
    await rest(4800); say(106, '/ludo'); await until(() => codes().length === 3);
  } finally { delete process.env.HOST_AWAY; await halt(); await boot(); }
});

test('the owner closes any table, in groups and from the private chat, nobody else does', { timeout: 30000 }, async () => {
  calls.length = 0;
  const gc = { id: -1006666, type: 'supergroup', title: 'Night <b>' }, dm = (n) => ({ id: n, type: 'private' }), say = (n, text, chat = gc) => updates.push({ update_id: id++, message: { message_id: ++mid, chat, from: who(n), text } });
  const press = (n, data, chat = gc) => { const qid = `w${id}`; updates.push({ update_id: id++, callback_query: { id: qid, from: who(n), data, message: { message_id: 1, chat } } }); return until(() => sent('answerCallbackQuery', (b) => b.callback_query_id === qid)); };
  const codes = () => [...new Set([...JSON.stringify(calls).matchAll(/<code>([A-Z0-9]{5})<\/code>/g)].map((x) => x[1]))], open = async (n, c) => { const k = codes().length; say(n, c); await until(() => codes().length === k + 1); return codes()[k]; };
  const air = await open(111, '/deadair'), ludo = await open(112, '/ludo'), a = await player(112, `r_${ludo}`), b = await player(113, `r_${ludo}`);
  await until(() => b.room?.seats.length === 2); a.send({ t: 'start' }); await until(() => b.room.phase === 'play');
  // not the owner
  assert.match((await press(114, `x:${ludo}`)).text, /Only the host or a group admin/);
  say(114, `/close ${ludo}`); await until(() => sent('sendMessage', (x) => /Only the host or a group admin can close/.test(x.text)));
  say(114, '/tables', dm(114)); say(114, `/close ${ludo}`, dm(114));
  // the owner: a list with buttons, a running game by its button, another one by its code
  say(41, '/tables', dm(41)); const list = await until(() => sent('sendMessage', (x) => x.chat_id === 41 && /Open tables/.test(x.text)));
  assert.ok(!sent('sendMessage', (x) => x.chat_id === 114 && /Open tables|is closed/.test(x.text)));
  assert.match(list.text, /Night &lt;b&gt;/); assert.ok(JSON.stringify(list.reply_markup).includes(`x:${ludo}`)); assert.equal(b.room.phase, 'play');
  assert.equal((await press(41, `x:${ludo}`, dm(41))).text, 'Table closed'); await until(() => b.last('closed')); assert.equal(b.last('closed').text, 'This table was closed');
  const again = await open(112, '/ludo');
  say(41, '/close'); const pick = await until(() => sent('sendMessage', (x) => /Which table should I close/.test(x.text))); assert.equal(pick.reply_markup.inline_keyboard.length, 2);
  say(41, '/close ludo'); await until(() => sent('sendMessage', (x) => x.chat_id === gc.id && x.text === 'The table is closed'));
  assert.match((await press(41, `x:${again}`)).text, /closed already/);
  say(41, `/close ${air}`, dm(41)); await until(() => sent('sendMessage', (x) => x.chat_id === 41 && /Dead Air<\/b> \w+ is closed/.test(x.text)));
  a.ws.close(); b.ws.close();
});

test('the store: coins, items, Stars once and back', async () => {
  const dm = { id: 41, type: 'private' }, from = { id: 41, first_name: 'A' }, write = (more) => updates.push({ update_id: id++, message: { message_id: 1, chat: dm, from, ...more } });
  const press = (data) => { const qid = `s${id}`; updates.push({ update_id: id++, callback_query: { id: qid, from, data, message: { message_id: 1, chat: dm } } }); return until(() => sent('answerCallbackQuery', (b) => b.callback_query_id === qid)); };
  const p = await player(41); const coins = async () => { p.got.length = 0; p.send({ t: 'me' }); return (await until(() => p.last('me'))).me; };
  calls.length = 0; write({ text: '/store' }); await until(() => /Night vest/.test(JSON.stringify(calls)));
  assert.match((await press('s:buy:vest')).text, /Not enough/); assert.match((await press('s:day')).text, /25/); assert.match((await press('s:day')).text, /already/);
  for (const bad of ['s:buy:__proto__', 's:i:constructor', 's:pay:9', 's:toString', 's:']) assert.ok((await press(bad)).show_alert, bad);
  await press('s:pay:0'); const bill = await until(() => sent('sendInvoice')); assert.equal(bill.currency, 'XTR'); assert.equal(bill.prices.length, 1);
  const ask = (x) => { const qid = `c${id}`; updates.push({ update_id: id++, pre_checkout_query: { id: qid, from, currency: 'XTR', total_amount: 25, invoice_payload: 'coins:0', ...x } }); return until(() => sent('answerPreCheckoutQuery', (b) => b.pre_checkout_query_id === qid)); };
  assert.equal((await ask({})).ok, true); assert.equal((await ask({ total_amount: 1 })).ok, false); assert.equal((await ask({ invoice_payload: 'x' })).ok, false);
  const paid = { successful_payment: { currency: 'XTR', total_amount: 25, invoice_payload: 'coins:0', telegram_payment_charge_id: 'CH_1' } };
  write(paid); write(paid); await until(() => sent('sendMessage', (b) => /200 coins are yours/.test(b.text))); await new Promise((r) => setTimeout(r, 150));
  assert.equal((await coins()).coins, 225);
  p.send({ t: 'buy', item: 'vest' }); p.send({ t: 'buy', item: '__proto__' }); p.send({ t: 'use', item: 'vest' }); await new Promise((r) => setTimeout(r, 100));
  const me = await coins(); assert.equal(me.coins, 105); assert.equal(me.bag.vest, 1); assert.deepEqual(me.bag.off, ['vest']);
  p.send({ t: 'pay', i: 1 }); assert.ok((await until(() => p.last('invoice'))).url);
  write({ text: '/refund CH_1' }); await until(() => sent('refundStarPayment')); await new Promise((r) => setTimeout(r, 100));
  assert.equal((await coins()).coins, 0); p.ws.close();
});
