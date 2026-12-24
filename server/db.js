import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { cfg } from './config.js';

fs.mkdirSync(path.join(cfg.data, 'ava'), { recursive: true });
const db = new DatabaseSync(path.join(cfg.data, 'games.db'));
db.exec(`
  PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;
  CREATE TABLE IF NOT EXISTS users(uid INTEGER PRIMARY KEY, key TEXT UNIQUE NOT NULL, name TEXT NOT NULL, photo TEXT, xp INTEGER DEFAULT 0,
    streak INTEGER DEFAULT 0, best INTEGER DEFAULT 0, hidden INTEGER DEFAULT 0, seen INTEGER);
  CREATE TABLE IF NOT EXISTS results(id INTEGER PRIMARY KEY, ts INTEGER, game TEXT, mode TEXT, uid INTEGER, place INTEGER, win INTEGER, players INTEGER, humans INTEGER, xp INTEGER, chat INTEGER);
  CREATE INDEX IF NOT EXISTS results_uid ON results(uid, ts); CREATE INDEX IF NOT EXISTS results_ts ON results(ts); CREATE INDEX IF NOT EXISTS results_chat ON results(chat, ts);
  CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT);
`);
const has = new Set(db.prepare('PRAGMA table_info(users)').all().map((c) => c.name)); // columns that came later
for (const [name, type] of [['coins', 'INTEGER DEFAULT 0'], ['daily', 'INTEGER DEFAULT 0'], ['bag', 'TEXT']]) if (!has.has(name)) db.exec(`ALTER TABLE users ADD COLUMN ${name} ${type}`);
db.exec('CREATE TABLE IF NOT EXISTS pays(charge TEXT PRIMARY KEY, uid INTEGER, coins INTEGER, stars INTEGER, ts INTEGER, back INTEGER DEFAULT 0)');
const cache = new Map();
const q = (sql) => { let s = cache.get(sql); if (!s) cache.set(sql, s = db.prepare(sql)); return s; };
const now = () => Math.floor(Date.now() / 1000);

// Control and direction characters could break other people's screens.
export const cleanName = (s) => String(s || '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Player';

export function login(u) {
  const name = cleanName([u.first_name, u.last_name].filter(Boolean).join(' '));
  const photo = typeof u.photo_url === 'string' && u.photo_url.length < 500 ? u.photo_url : null;
  q('INSERT INTO users(uid,key,name,photo,seen) VALUES(?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET name=excluded.name, photo=COALESCE(excluded.photo, photo), seen=excluded.seen')
    .run(u.id, crypto.randomBytes(9).toString('base64url'), name, photo, now());
  return user(u.id);
}
export const user = (uid) => q('SELECT * FROM users WHERE uid=?').get(uid);
export const byKey = (key) => q('SELECT * FROM users WHERE key=?').get(key);
export const setHidden = (uid, on) => q('UPDATE users SET hidden=? WHERE uid=?').run(on ? 1 : 0, uid);

// A level needs a bit more each time: 100, 200, 300...
export function level(xp) {
  let n = 1, need = 100;
  while (xp >= need) { xp -= need; n++; need += 100; }
  return { n, have: xp, need };
}

export function record(rows) {
  db.exec('BEGIN');
  try {
    for (const r of rows) {
      q('INSERT INTO results(ts,game,mode,uid,place,win,players,humans,xp,chat) VALUES(?,?,?,?,?,?,?,?,?,?)').run(now(), r.game, r.mode, r.uid, r.place, r.win, r.players, r.humans, r.xp, r.chat || null);
      if (r.humans > 1) q('UPDATE users SET streak=CASE WHEN ? THEN streak+1 ELSE 0 END WHERE uid=?').run(r.win, r.uid);
      q('UPDATE users SET xp=xp+?, best=MAX(best,streak), coins=coins+? WHERE uid=?').run(r.xp, r.coins || 0, r.uid);
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}

// ------------------------------------------------------------ coins and items
// The bag is { item: how many, off: [items not to use] }.
export const bag = (u) => JSON.parse(u?.bag || '{}');
const setBag = (uid, b) => q('UPDATE users SET bag=? WHERE uid=?').run(JSON.stringify(b), uid);
const today = () => Math.floor(Date.now() / 86400e3);
export const dailyReady = (u) => (u.daily || 0) < today();
export function daily(uid, coins) {
  if (!q('UPDATE users SET coins=coins+?, daily=? WHERE uid=? AND COALESCE(daily,0)<?').run(coins, today(), uid, today()).changes) throw new Error('You already took your coins today');
}
export function buy(uid, item, price) {
  if (!q('UPDATE users SET coins=coins-? WHERE uid=? AND coins>=?').run(price, uid, price).changes) throw new Error('Not enough coins');
  const b = bag(user(uid)); b[item] = (b[item] || 0) + 1; setBag(uid, b);
}
export function useItem(uid, item) { const b = bag(user(uid)), off = new Set(b.off); if (!off.delete(item)) off.add(item); setBag(uid, { ...b, off: [...off] }); }
export const gear = (uid) => { const b = bag(user(uid)); return Object.keys(b).filter((k) => k !== 'off' && b[k] > 0 && !b.off?.includes(k)); };
export function spend(uid, item) { const b = bag(user(uid)); if (b[item] > 0) { b[item]--; setBag(uid, b); } }
export function pay({ charge, uid, coins, stars }) { // false if this payment is known already
  if (!q('INSERT OR IGNORE INTO pays(charge,uid,coins,stars,ts) VALUES(?,?,?,?,?)').run(charge, uid, coins, stars, now()).changes) return false;
  q('UPDATE users SET coins=coins+? WHERE uid=?').run(coins, uid);
  return true;
}
export const pays = (uid) => q('SELECT * FROM pays WHERE uid=? ORDER BY ts DESC LIMIT 5').all(uid);
export const payOf = (charge) => q('SELECT * FROM pays WHERE charge=?').get(charge);
export function payBack(charge) {
  if (q('UPDATE pays SET back=1 WHERE charge=? AND back=0').run(charge).changes) { const p = payOf(charge); q('UPDATE users SET coins=MAX(0,coins-?) WHERE uid=?').run(p.coins, p.uid); }
}

const BACK = { week: 7 * 86400, all: 1e10 };
// Only wins against people count for the board.
export function top({ game = '', span = 'week', chat = 0, limit = 30 }) {
  return q(`SELECT u.key, u.name, u.photo, SUM(r.xp) xp, SUM(r.win AND r.humans>1) wins, COUNT(*) games FROM results r JOIN users u USING(uid)
    WHERE r.ts>? AND (?='' OR r.game=?) AND (?=0 OR r.chat=?) AND u.hidden=0 GROUP BY r.uid HAVING SUM(r.xp)>0 ORDER BY xp DESC, wins DESC LIMIT ?`)
    .all(now() - (BACK[span] || BACK.week), game, game, chat, chat, limit);
}
// People who played in this group lately, to call them to a new table.
export const regulars = (chat, limit = 12) => q('SELECT u.uid, u.name FROM results r JOIN users u USING(uid) WHERE r.chat=? AND u.hidden=0 GROUP BY r.uid ORDER BY MAX(r.ts) DESC LIMIT ?').all(chat, limit);
export function stats(uid) {
  const games = q('SELECT game, COUNT(*) played, SUM(win) wins FROM results WHERE uid=? GROUP BY game').all(uid);
  const last = q('SELECT ts, game, mode, place, players, win, xp FROM results WHERE uid=? ORDER BY id DESC LIMIT 12').all(uid);
  return { games, last };
}
export const kvSet = (k, v) => q('INSERT OR REPLACE INTO kv VALUES(?,?)').run(k, JSON.stringify(v));
export const kvGet = (k) => { const r = q('SELECT v FROM kv WHERE k=?').get(k); return r ? JSON.parse(r.v) : null; };
export const close = () => db.close();
