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
      q('UPDATE users SET xp=xp+?, best=MAX(best,streak) WHERE uid=?').run(r.xp, r.uid);
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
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
