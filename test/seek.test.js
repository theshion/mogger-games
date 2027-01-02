// WordSeek next to Mogger Games: who gets which message, the Bot API it sees, menus, and what it must not do. With stand-ins for Telegram and for WordSeek.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const data = fs.mkdtempSync(path.join(os.tmpdir(), 'seek-')), calls = [], KEY = 'a1b2c3d4e5f60718', wait = (ms) => new Promise((r) => setTimeout(r, ms));
let inbox = [], waiting = null, mid = 100, n = 0, off = 0; const admins = new Set([1]), lines = [];
const print = console.log; console.log = (...a) => { lines.push(a.join(' ')); print(...a); };
const api = http.createServer(async (q, r) => {
  const parts = []; for await (const c of q) parts.push(c); const raw = Buffer.concat(parts), m = q.url.split('/').pop(); let b = {}; try { b = JSON.parse(raw); } catch { b = { raw, type: q.headers['content-type'] }; }
  r.setHeader('content-type', 'application/json'); const say = (result) => r.end(JSON.stringify({ ok: true, result }));
  if (m === 'getUpdates') { const give = () => say(inbox.splice(0)); if (inbox.length) return give(); waiting = give; return setTimeout(() => { if (waiting === give) { waiting = null; give(); } }, 15000).unref(); }
  calls.push([m, b, q.url]); if (/slow/.test(b.text)) { r.statusCode = 429; return r.end('{"ok":false,"error_code":429,"description":"Too Many Requests","parameters":{"retry_after":3}}'); }
  say(m === 'getMe' ? { id: 1, username: 'gamesbot', has_main_web_app: true } : m === 'getUserProfilePhotos' ? { photos: [] } : m === 'getChatMember' ? { status: admins.has(b.user_id) ? 'administrator' : 'member' } : /^getMy/.test(m) ? { short_description: 'x', description: 'x' } : /^send/.test(m) ? { message_id: ++mid, photo: [{ file_id: 'F' }] } : true);
}).listen(0, '127.0.0.1');
await new Promise((r) => api.on('listening', r));
Object.assign(process.env, { DATA_DIR: data, BOT_TOKEN: '1:TEST', OWNER_ID: '703', BOT_API: `http://127.0.0.1:${api.address().port}`, APP_URL: 'https://games.test', WORD_KEY: KEY, WORD_PORT: '0', HOST: '127.0.0.1' });
const db = await import('../server/db.js'), tg = await import('../server/telegram.js'), { stop } = await import('../server/poster.js');
tg.run();
after(() => { stop(); db.close(); api.closeAllConnections(); api.close(); fs.rmSync(data, { recursive: true, force: true }); setTimeout(() => process.exit(process.exitCode || 0), 50).unref(); });
const until = async (ok, what) => { for (let i = 0; i < 300; i++) { const x = ok(); if (x) return x; await wait(15); } assert.fail(`never came: ${what}`); };
const port = (await until(() => /connect on port (\d+)/.exec(lines.join('\n')), 'the port'))[1]; await until(() => calls.some(([m]) => m === 'setMyCommands'), 'the bot');
const seek = async (method, body = {}, key = KEY) => { const r = await fetch(`http://127.0.0.1:${port}/bot${key}/${method}`, { method: 'POST', ...(body instanceof FormData ? { body } : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) }); return { status: r.status, ...await r.json() }; };
const more = async (timeout = 1) => { const { result } = await seek('getUpdates', { offset: off, timeout }); if (result.length) off = result.at(-1).update_id + 1; return result; };
const from = (id) => ({ id, first_name: `P${id}` }), chat = (id) => (id < 0 ? { id, type: 'supergroup', title: 'Night Owls' } : { id, type: 'private' }), G = -100;
const feed = (u) => { inbox.push({ update_id: ++n, ...u }); const w = waiting; waiting = null; w?.(); };
const text = (id, t, where = G, x = {}) => feed({ message: { message_id: 1000 + n, date: 1, chat: chat(where), from: from(id), text: t, ...(t[0] === '/' ? { entities: [{ type: 'bot_command', offset: 0, length: t.split(' ')[0].length }] } : {}), ...x } });
const tap = (id, data, where = G, m = {}) => feed({ callback_query: { id: 'q', from: from(id), data, message: { message_id: 5, date: 1, chat: chat(where), ...m } } });

test('before it is there: a word about it, nothing is kept for later', async () => {
  calls.length = 0; text(700, '/new'); text(700, 'crane'); await until(() => calls.some(([, b]) => /just starting/.test(b.text || '')), 'the hint'); tap(700, 'w:new'); await until(() => calls.some(([m, b]) => m === 'answerCallbackQuery' && /just starting/.test(b.text)), 'the same on a button'); assert.deepEqual(await more(), []);
});
test('it gets its commands, short words and its buttons, and nothing else', async () => {
  text(700, '/new'); text(701, 'Crane'); text(701, 'hello sab log'); text(701, 'ok'); text(701, 'kaisaa!'); text(701, '/new@otherbot'); text(700, '/play'); text(700, '/rank'); text(700, '/ban 5'); text(700, '/NEW4@GamesBot'); text(700, '/leaderboard week 6'); text(700, '/seekauth @kabir'); text(702, '/newgame');
  await wait(150); const got = await more(); assert.deepEqual(got.map((u) => u.message.text), ['/new', 'Crane', '/new4@GamesBot', '/leaderboard week 6', '/seekauth @kabir']); assert.ok(got.every((u, i) => !i || u.update_id > got[i - 1].update_id));
  tap(700, 'wh:correct:S'); tap(700, 'vote_end -100'); tap(700, 'leaderboard group today 5'); tap(700, 'm:x'); tap(700, 'r:top'); await wait(150); assert.deepEqual((await more()).map((u) => u.callback_query.data), ['wh:correct:S', 'vote_end -100', 'leaderboard group today 5']);
  tap(700, 'w:new6'); await wait(60); const [u] = await more(); assert.equal(u.message.text, '/new6'); assert.equal(u.message.from.id, 700); assert.deepEqual(u.message.entities, [{ type: 'bot_command', offset: 0, length: 5 }]);
  text(700, '/wordseek'); await wait(60); assert.equal((await more())[0].message.text, '/help');
});
test('a reply in a normal group is no topic, a topic stays one', async () => {
  text(700, 'crane', G, { message_thread_id: 9 }); text(700, 'crane', G, { message_thread_id: 9, is_topic_message: true }); tap(700, 'w:new', G, { is_topic_message: true, message_thread_id: 9 }); await wait(80);
  assert.deepEqual((await more()).map((u) => u.message.message_thread_id), [undefined, 9, 9]);
});
test('the owner runs it from the private chat, nobody else, and never from a group', async () => {
  for (const [id, where] of [[703, 703], [700, 700], [703, G]]) text(id, '/transfer 1 2', where); await wait(80); assert.deepEqual((await more()).map((u) => u.message.chat.id), [703]);
});
test('its calls go to Telegram with the real token, pictures as they are, errors as they are', async () => {
  calls.length = 0; assert.equal((await seek('sendMessage', { chat_id: 5, text: 'hi' })).result.message_id, mid); assert.match(calls[0][2], /^\/bot1:TEST\/sendMessage$/);
  const f = new FormData(); f.set('chat_id', '5'); f.set('photo', new Blob([Buffer.alloc(300e3, 7)]), 'a.png'); assert.ok((await seek('sendPhoto', f)).ok); assert.ok(calls[1][1].raw.length > 300e3 && /^multipart\/form-data; boundary=/.test(calls[1][1].type));
  const no = await seek('sendMessage', { text: 'slow' }); assert.equal(no.status, 429); assert.equal(no.parameters.retry_after, 3);
});
test('it cannot change the bot or leave a group, and nobody gets in without the key', async () => {
  calls.length = 0; for (const m of ['deleteWebhook', 'setWebhook', 'setMyCommands', 'leaveChat', 'logOut', 'close']) assert.deepEqual((await seek(m)).result, true); assert.equal(calls.length, 0);
  assert.equal((await seek('getMe', {}, 'wrong')).status, 401); assert.equal((await seek('getMe', {}, '1:TEST').catch(() => ({ status: 401 }))).status, 401); assert.equal((await fetch(`http://127.0.0.1:${port}/`)).status, 401); assert.equal(calls.length, 0);
});
test('a long wait ends as soon as there is something; what was not confirmed comes again', async () => {
  const t = Date.now(), p = seek('getUpdates', { offset: off, timeout: 30 }); await wait(100); text(701, 'light'); const a = (await p).result; assert.equal(a[0].message.text, 'light'); assert.ok(Date.now() - t < 1500);
  const b = (await seek('getUpdates', { offset: off, timeout: 0 })).result; assert.equal(b[0].update_id, a[0].update_id); off = b[0].update_id + 1; assert.equal((await seek('getUpdates', { offset: off, timeout: 0 })).result.length, 0);
});
test('a group where the bot may not read', async () => {
  admins.clear(); calls.length = 0; text(700, '/new', -200); await until(() => calls.some(([, b]) => /Make me an admin/.test(b.text || '') && b.chat_id === -200), 'the note'); admins.add(1); calls.length = 0; text(700, '/new', -300); await wait(150); assert.ok(!calls.some(([, b]) => /Make me an admin/.test(b.text || ''))); await more();
});
test('menus, the guide, the home page, sharing, leaving', async () => {
  const menu = (type) => calls.find(([m, b]) => m === 'setMyCommands' && b.scope?.type === type); calls.length = 0; feed({ my_chat_member: { chat: chat(G), from: from(700), old_chat_member: { status: 'left' }, new_chat_member: { status: 'administrator' } } });
  await until(() => menu('chat'), 'the menu'); const names = menu('chat')[1].commands.map((c) => c.command); for (const c of ['new', 'new4', 'new6', 'end', 'leaderboard', 'score', 'wordseek']) assert.ok(names.includes(c), c); assert.ok(names.length <= 100 && new Set(names).size === names.length); assert.ok(menu('chat')[1].commands.every((c) => c.description.length <= 256));
  const keys = (b) => (typeof b.reply_markup === 'string' ? JSON.parse(b.reply_markup) : b.reply_markup).inline_keyboard.flat().map((k) => k.callback_data); calls.length = 0; text(700, '/howto word'); const how = await until(() => calls.find(([, b]) => /Chhupa hua word/.test(b.text || '')), 'the guide'); assert.ok(how[1].text.length < 4096 && !/[\u{1f300}-\u{1faff}\u2600-\u27bf]/u.test(how[1].text)); assert.deepEqual(keys(how[1]), ['w:new', 'w:help']);
  calls.length = 0; feed({ inline_query: { id: 'i', from: from(700), query: 'WordSeek 12 3/6\n\nxx' } }); assert.equal((await until(() => calls.find(([m]) => m === 'answerInlineQuery'), 'sharing'))[1].results[0].input_message_content.message_text, 'WordSeek 12 3/6\n\nxx');
  await more(0); feed({ my_chat_member: { chat: chat(G), from: from(700), old_chat_member: { status: 'member' }, new_chat_member: { status: 'kicked' } } }); await wait(80); assert.equal((await more())[0].my_chat_member.new_chat_member.status, 'kicked');
});
test('the folder holds the whole program, its license and no links to the other bot\'s channels', () => {
  const at = (p) => fs.readFileSync(new URL(`../wordseek/${p}`, import.meta.url), 'utf8'); assert.match(at('LICENSE'), /Binamra Lamsal/); for (const len of ['four', 'five', 'six']) assert.ok(JSON.parse(at(`src/data/all-${len}.json`)).length > 9000);
  for (const f of ['src/commands/help.ts', 'src/util/generate-leaderboard-keyboard.ts', 'src/handlers/handle-banned-users.ts']) assert.ok(!/UPDATES_CHANNEL|DONATION_LINK|DISCUSSION_GROUP|t\.me\/binamra/.test(at(f)), f); assert.match(fs.readFileSync(new URL('../.gitignore', import.meta.url), 'utf8'), /^\/data\/$/m);
});
