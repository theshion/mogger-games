import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { WebSocketServer } from 'ws';
import { cfg, log, ROOT } from './config.js';
import { verify } from './auth.js';
import * as db from './db.js';
import * as R from './rooms.js';
import * as rank from './rank.js';
import * as tg from './telegram.js';
import { GAMES, catalog } from './games/index.js';
import * as store from './store.js';
import * as podium from './podium.js';
import { ITEMS, DAILY, PACKS } from '../public/js/store.js';

const PUBLIC = path.join(ROOT, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.bin': 'application/octet-stream', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const CSP = "default-src 'none'; script-src 'self' https://telegram.org; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors https://web.telegram.org https://*.telegram.org";
const files = new Map(); // everything in public/, read once
for (const f of fs.readdirSync(PUBLIC, { recursive: true })) {
  const full = path.join(PUBLIC, f), packed = f.endsWith('.br'), type = TYPES[path.extname(packed ? f.slice(0, -3) : f)];
  if (type && packed) { const small = fs.readFileSync(full); files.set(`/${f.slice(0, -3)}`, { small, how: 'br', type, tag: `"${crypto.createHash('sha1').update(small).digest('base64url')}"` }); continue; } // big ones lie in the folder packed
  if (type && fs.statSync(full).isFile()) { const body = fs.readFileSync(full), small = /text|svg|octet|json/.test(type) && body.length > 1500 ? zlib.gzipSync(body, { level: 9 }) : null; files.set(`/${f}`, { body, small, how: 'gzip', type, tag: `"${crypto.createHash('sha1').update(body).digest('base64url')}"` }); }
}
const BUILD = crypto.createHash('sha1').update([...files].map(([n, f]) => n + f.tag).sort().join()).digest('base64url').slice(0, 10); // an app that was open during an update sees that this has changed

const server = http.createServer(async (req, res) => {
  const p = req.url.split('?')[0];
  const send = (code, body = '', head = {}) => { res.writeHead(code, { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', ...head }); res.end(req.method === 'HEAD' ? undefined : body); };
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405);
  if (p === '/health') return send(200, 'ok');
  const a = p.match(/^\/a\/([\w-]{12})(-b)?\.jpg$/);
  if (a) {
    const file = await tg.avatar(a[1], !!a[2]).catch(() => null);
    return file ? send(200, fs.readFileSync(file), { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=3600' }) : send(404, '', { 'cache-control': 'private, max-age=600' });
  }
  const f = files.get(p === '/' ? '/index.html' : p);
  if (!f) return send(404, 'Not found');
  const head = { 'content-type': f.type, etag: f.tag, 'cache-control': /^\/(fonts)\//.test(p) ? 'public, max-age=2592000' : 'no-cache' };
  if (f.type.startsWith('text/html')) head['content-security-policy'] = CSP;
  if (req.headers['if-none-match'] === f.tag) return send(304, '', head);
  if (f.small) head.vary = 'accept-encoding';
  if (f.small && new RegExp(`\\b${f.how}\\b`).test(req.headers['accept-encoding'] || '')) return send(200, f.small, { ...head, 'content-encoding': f.how });
  return send(200, f.body || zlib.brotliDecompressSync(f.small), head);
});

const conns = new Set();
R.hooks.send = (c, m) => { if (c.ws.readyState === 1) c.ws.send(JSON.stringify(m)); };
const send = R.hooks.send;
const online = () => new Set([...conns].map((c) => c.user?.uid).filter(Boolean)).size;
const profile = (u) => ({ key: u.key, name: u.name, xp: u.xp, level: db.level(u.xp), streak: u.streak, best: u.best, hidden: !!u.hidden, quiet: !!u.quiet, boost: cfg.boost.includes(u.uid) ? !!u.boost : undefined, coins: u.coins, bag: db.bag(u), daily: db.dailyReady(u), ...db.stats(u.uid), medal: rank.medal(u.uid), trophies: rank.trophies(u.uid), week: rank.home(u.uid), news: rank.news(u) });

// Open the table a link points to: r_CODE, or g_GAME_CODE from an inline message.
function openLink(c, start) {
  const [, kind, game, code] = /^(r|g_([a-z]+))_([A-Z0-9]{4,12})$/.exec(start || '') || [];
  if (!kind) return false;
  let room = R.rooms.get(code);
  if (!room && game && Object.hasOwn(GAMES, game)) room = new R.Room({ code, game, mode: game === 'air' ? 'easy' : 'classic', host: tg.sharedBy(code) });
  if (!room) { send(c, { t: 'err', text: 'That table is closed, open a new one' }); return false; }
  R.enter(c, room);
  return true;
}

store.hooks.coins = (uid) => { for (const c of conns) if (c.user.uid === uid) handlers.me(c); };
rank.hooks.passed = (p) => { if (![...conns].some((c) => c.user.uid === p.uid)) podium.passed(p); }; // whoever is in the app sees it there
rank.hooks.week = (w) => { for (const c of conns) if (!c.room) handlers.me(c); podium.week(w); };
// The groups whose boards somebody may see: where they played, and the one whose link they came with.
const groupsOf = (c) => { const mine = rank.chatsOf(c.user.uid); return c.guest && !mine.some((x) => x.id === c.guest.id) ? [...mine, c.guest] : mine; };
// A challenge: a table opens, and the other person hears about it in the app or from the bot. Not too often.
const dared = new Map();
function challenge(c, u, game) {
  const t = Date.now(), list = (dared.get(u.uid) || []).filter((x) => t - x.at < 3600e3);
  if (u.quiet) throw new Error(`${u.name} does not take challenges right now`);
  if (list.some((x) => x.by === c.user.uid && t - x.at < 600e3)) throw new Error('You just asked them, give them ten minutes');
  if (list.length > 3) throw new Error('Others have asked them already, try again later');
  dared.set(u.uid, [...list, { by: c.user.uid, at: t }]); if (dared.size > 5000) dared.clear();
  handlers.create(c, { game, kind: 'friends' });
  const { room } = c, there = [...conns].filter((x) => x.user.uid === u.uid && x.room?.phase !== 'play'), say = (ok) => send(c, { t: 'asked', name: u.name, code: room.code, ok });
  for (const x of there) send(x, { t: 'dared', from: { key: c.user.key, name: c.user.name }, game, code: room.code });
  if (there.length) say(true); else podium.challenge(u, c.user, room).then(say, (e) => { log(e.message); say(false); });
}

const handlers = {
  create(c, m) {
    if (!Object.hasOwn(GAMES, m.game)) throw new Error('Unknown game');
    const mode = Object.hasOwn(GAMES[m.game].modes, m.mode) ? m.mode : 'classic';
    if (m.kind === 'quick') return R.enter(c, R.quick(m.game, mode));
    const room = new R.Room({ game: m.game, mode, host: c.user.uid });
    R.enter(c, room);
    if (room.cpu && (m.level != null || m.random != null)) R.lobby(room, c.user, { t: 'opts', level: m.level, random: m.random });
    if (m.kind === 'bots') {
      const want = room.G.modes[mode].seats || Math.min(Math.max(+m.players || (room.G.crowd ? 1 : 2), room.G.modes[mode].least || room.G.min), room.cap);
      while (room.seats.length < want) room.addBot(true);
      room.start();
    }
  },
  join(c, m) {
    const room = R.rooms.get(String(m.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
    if (!room) throw new Error('No table with that code');
    R.enter(c, room);
  },
  leave: (c) => R.exit(c, true),
  move(c, m) { if (c.room && m.m && typeof m.m === 'object') c.room.move(c.user.uid, m.m); },
  p(c, m) { c.room?.walk(c.user.uid, m); }, // where a player walks, in games in real time
  chat(c, m) {
    if (!c.room || typeof m.text !== 'string' || Date.now() - (c.wrote || 0) < 700) return;
    c.wrote = Date.now();
    c.room.speak(c.user.uid, m.text, m.own === true);
  },
  back(c) { const s = c.room?.seats[c.room.seatOf(c.user.uid)]; if (s?.auto) { s.auto = false; s.miss = 0; c.room.plan(); c.room.changed(); } },
  again: (c, m) => c.room?.again(m.stay === true),
  say(c, m) {
    const s = c.room ? c.room.seatOf(c.user.uid) : -1;
    if (s < 0 || c.room.G.phased || !R.PHRASES[m.i] || Date.now() - (c.said || 0) < 1200) return;
    c.said = Date.now();
    for (const x of c.room.watch) send(x, { t: 'say', s, i: m.i });
  },
  // One board: everybody or a group, this week, all time or the winners of the weeks before.
  board(c, m) {
    const groups = groupsOf(c), chat = m.chat ? groups.find((g) => g.key === m.chat) : null;
    if (m.chat && !chat) throw new Error('That board is for people who play in that group');
    const id = chat?.id || 0, game = Object.hasOwn(GAMES, m.game) ? m.game : '', span = ['all', 'past'].includes(m.span) ? m.span : 'week';
    send(c, { t: 'board', chat: chat?.key || '', title: chat?.title || '', game, span, week: rank.number(), ends: rank.endsIn(), groups: groups.map(({ key, title }) => ({ key, title })), ...(span === 'past' ? { past: rank.past(id) } : { ...rank.show({ chat: id, game, span }, c.user.uid), leaders: rank.leaders(id), latest: rank.latest(id, game) }) });
  },
  who(c, m) {
    const u = db.byKey(String(m.key)); if (!u) return;
    send(c, { t: 'who', ...(u.hidden && u.uid !== c.user.uid ? { key: u.key, name: u.name, hidden: true } : { ...rank.person(u, c.user.uid, m.chat && groupsOf(c).find((g) => g.key === m.chat)), quiet: !!u.quiet, here: [...conns].some((x) => x.user.uid === u.uid) }) });
  },
  dare(c, m) { const u = db.byKey(String(m.key)); if (u && u.uid !== c.user.uid && Object.hasOwn(GAMES, m.game)) challenge(c, u, m.game); },
  quiet(c, m) { db.setQuiet(c.user.uid, m.on === true); handlers.me(c); },
  boost(c, m) { if (!cfg.boost.includes(c.user.uid)) return; db.setBoost(c.user.uid, m.on === true); c.room?.boost(c.user.uid, m.on === true); handlers.me(c); }, // in the profile and in the round
  saw(c) { rank.sawNews(c.user.uid); },
  me: (c) => send(c, { t: 'me', me: profile(db.user(c.user.uid)), online: online() }),
  hide(c, m) { db.setHidden(c.user.uid, m.on === true); rank.forget(true); handlers.me(c); },
  buy(c, m) { if (!Object.hasOwn(ITEMS, m.item)) return; db.buy(c.user.uid, m.item, ITEMS[m.item].price); handlers.me(c); },
  use(c, m) { if (!Object.hasOwn(ITEMS, m.item)) return; db.useItem(c.user.uid, m.item); handlers.me(c); },
  daily(c) { db.daily(c.user.uid, DAILY); handlers.me(c); },
  pay(c, m) {
    if (!cfg.stars || !PACKS[m.i] || Date.now() - (c.asked || 0) < 1500) return;
    c.asked = Date.now();
    store.payLink(m.i).then((url) => send(c, { t: 'invoice', url }), (e) => { log(e.message); send(c, { t: 'err', text: 'Telegram did not answer, try again' }); });
  },
  ping: (c) => send(c, { t: 'pong' }),
};
for (const t of ['bot', 'kick', 'mix', 'opts', 'side', 'start']) handlers[t] = (c, m) => { if (c.room) R.lobby(c.room, c.user, m); };

function hello(c, m) {
  let u = verify(m.init, cfg.token);
  if (!u && cfg.dev && m.guest) u = { user: { id: 1e12 + (parseInt(crypto.createHash('sha1').update(String(m.guest)).digest('hex').slice(0, 8), 16)), first_name: String(m.guest) }, start: '' };
  if (!u) { send(c, { t: 'login' }); return c.ws.close(4001); }
  c.user = db.login(u.user);
  conns.add(c);
  send(c, { t: 'ready', build: BUILD, me: profile(c.user), games: catalog, phrases: R.PHRASES, times: R.TIMES, stars: cfg.stars, online: online(), link: tg.me.username ? tg.link('') : `${cfg.url}/?start=` });
  const start = m.start || u.start;
  if (m.back && R.rooms.get(m.back)?.seatOf(c.user.uid) >= 0) return R.enter(c, R.rooms.get(m.back)); // the connection dropped for a moment
  if (openLink(c, start)) return;
  const [, go, key] = /^(b|p)_([\w-]{12}|all)$/.exec(start || '') || []; // from a button in a group: its board, or the card of a person
  if (go === 'b' && (key === 'all' || (c.guest = rank.chatBy(key)))) send(c, { t: 'go', chat: key === 'all' ? '' : key });
  if (go === 'p') { const u = db.byKey(key); if (u && u.uid !== c.user.uid) send(c, { t: 'go', who: { key: u.key, name: u.name } }); }
  const room = R.roomOf(c.user.uid);
  if (room) send(c, { t: 'resume', code: room.code, game: room.game, phase: room.phase });
}

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16384 });
wss.on('connection', (ws) => {
  const c = { ws, user: null, room: null, budget: 40, at: Date.now(), alive: true };
  const late = setTimeout(() => { if (!c.user) ws.close(); }, 10000);
  ws.on('pong', () => { c.alive = true; });
  ws.on('error', () => {});
  ws.on('close', () => { clearTimeout(late); conns.delete(c); if (c.room) R.exit(c, false); });
  ws.on('message', (raw) => {
    const now = Date.now();
    c.budget = Math.min(40, c.budget + (now - c.at) / 80); c.at = now; // about 12 messages a second
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    c.budget -= m.t === 'p' ? 0.5 : 1; // steps are small and there are many of them
    if (c.budget < 0) return ws.close(4008);
    try {
      if (!c.user) { if (m.t === 'hello') hello(c, m); return; }
      if (Object.hasOwn(handlers, m.t)) handlers[m.t](c, m);
    } catch (e) {
      if (e.constructor !== Error) log('error', m.t, e.stack);
      send(c, { t: 'err', text: e.constructor === Error ? e.message : 'Something went wrong' });
      if (c.room) send(c, c.room.view(c.user));
    }
  });
});
setInterval(() => { for (const ws of wss.clients) ws.ping(); for (const c of conns) { if (!c.alive) c.ws.terminate(); c.alive = false; } }, 25000).unref();
setInterval(() => R.save(), 15000).unref();

R.load();
rank.run();
server.listen(cfg.port, cfg.host, () => log(`Mogger Games on port ${server.address().port}`));
tg.run().catch((e) => log('bot stopped', e.message));

function stop() { try { R.save(); db.close(); } catch { /* closing anyway */ } process.exit(0); }
process.on('SIGTERM', stop); process.on('SIGINT', stop);
process.on('unhandledRejection', (e) => log('unhandled', e?.message));
