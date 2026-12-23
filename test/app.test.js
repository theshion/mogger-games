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
let api, app, port, updates = [], id = 1, mid = 1;
const login = (n, start) => sign({ user: JSON.stringify({ id: n, first_name: `P${n} <b>` }), auth_date: `${Math.floor(Date.now() / 1000)}`, ...(start ? { start_param: start } : {}) }, TOKEN);
const until = async (f, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 20))) { const x = f(); if (x) return x; } throw new Error(`timed out: ${f}`); };

async function boot() {
  app = spawn(process.execPath, ['--no-warnings', 'server/index.js'], { env: { ...process.env, DEV: '', PORT: '0', HOST: '127.0.0.1', BOT_TOKEN: TOKEN, APP_URL: 'https://games.test', BOT_API: `http://127.0.0.1:${api.address().port}`, DATA_DIR: data }, stdio: ['ignore', 'pipe', 'inherit'] });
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

before(async () => {
  api = http.createServer(async (q, r) => {
    let raw = ''; for await (const c of q) raw += c;
    const m = q.url.split('/').pop(); let b = {}; try { b = JSON.parse(raw); } catch { b = { raw }; }
    let result = true;
    if (m === 'getUpdates') { for (let i = 0; i < 20 && !updates.length; i++) await new Promise((x) => setTimeout(x, 25)); if (r.destroyed) return; /* asked by the server that was just stopped */ result = updates.splice(0); } else calls.push([m, b]);
    if (m === 'getMe') result = { id: 1, username: 'gamesbot', has_main_web_app: true };
    if (m === 'sendPhoto') result = { message_id: ++mid, photo: [{ file_id: 'F' }] };
    if (m === 'getUserProfilePhotos') result = { total_count: 0, photos: [] };
    if (m === 'getMyDescription') result = { description: 'Written by the owner' };
    if (m === 'getMyShortDescription') result = { short_description: '' };
    r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ ok: true, result }));
  }).listen(0, '127.0.0.1');
  await new Promise((r) => api.on('listening', r));
  await boot();
});
after(async () => { await halt(); api.closeAllConnections(); api.close(); fs.rmSync(data, { recursive: true, force: true }); });

test('only logins signed by Telegram are accepted', async () => {
  const good = login(5);
  assert.equal(verify(good, TOKEN).user.id, 5);
  assert.equal(verify(good.replace('P5', 'P6'), TOKEN), null);
  assert.equal(verify(good, '2:OTHER'), null);
  assert.equal(verify(good, ''), null);
  assert.equal(verify(good, TOKEN, Date.now() / 1000 + 3 * 86400), null);
  for (const bad of ['', 'hash=00', good.replace(/hash=\w+/, 'hash=zz')]) { const p = await player(0, '', bad); assert.ok(p.last('login')); assert.equal(p.last('ready'), undefined); }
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
  let seq = -1;
  for (const end = Date.now() + 50000; Date.now() < end && a.room.phase === 'play';) {
    const p = a.room.g.turn === a.room.you ? a : b, g = p.room.g;
    if (p.room.seq !== a.room.seq || a.room.seq === seq || p.room.phase !== 'play') { await new Promise((r) => setTimeout(r, 4)); continue; }
    seq = a.room.seq; const c = g.can[0];
    p.send({ t: 'move', m: c != null ? { a: 'play', c, k: 'r' } : g.drawn != null ? { a: 'pass' } : { a: 'draw' } });
    await until(() => a.room.seq > seq);
    await new Promise((r) => setTimeout(r, 90));
  }
  assert.equal(a.room.phase, 'end'); assert.equal(a.room.result[0].place, 1); assert.ok(a.room.xp + b.room.xp >= 60); a.send({ t: 'top', span: 'week' }); assert.equal((await until(() => a.last('top'))).list.length, 2);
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
  await until(() => calls.length >= 5);
  const all = JSON.stringify(calls);
  assert.match(all, /start=r_ABCDE/); assert.match(all, /start=o_uno/); assert.match(all, /startapp=g_snakes_/);
  assert.ok(!all.includes(TOKEN));
});
