// Who is how good: what a game is worth, the boards, the weeks and their winners, head to head.
import crypto from 'node:crypto';
import { q, tx, now, level, record, cleanName, kvGet, kvSet } from './db.js';
import { WORTH, PRIZES, BEST, GROUP, NEED, SAME } from '../public/js/ranks.js';

// ------------------------------------------------------------ weeks
const DAY = 86400, WEEK = 7 * DAY, SHIFT = 318600; // a week ends on Sunday at 22:00 in India, that is 16:30 UTC
export const weekOf = (ts = now()) => Math.floor((ts - SHIFT) / WEEK), startOf = (w) => w * WEEK + SHIFT;
export const endsIn = () => startOf(weekOf() + 1) * 1000 - Date.now(); // milliseconds
export const number = (w = weekOf()) => w - (kvGet('week0') ?? w) + 1; // the week in which ranks began is week 1

// ------------------------------------------------------------ what a game is worth
// people: [{ uid, group, gone, stay, won }]. Group 0 won, unless the game says itself who did (won). gone: left early, or the computer played for them at the end.
// stay: how long they were in, in milliseconds. upset: the best placed person at the table. same: these two have played enough today.
export function score(people, ms, { upset, same } = {}) {
  const min = ms / 60e3, times = Math.min(WORTH.most, 1 + min / 10), real = (p) => !p.gone || p.stay >= 60e3; // whoever leaves in the first minute was never there
  return people.map((p) => {
    const others = people.filter((o) => o.uid !== p.uid && o.group !== p.group && real(o)), win = (p.won ?? p.group === 0) && !p.gone, base = { ...p, win, beat: 0, extra: 0, times, min };
    if (p.gone) return { ...base, xp: 0, pts: others.length ? 0 : null, why: 'left' };
    if (!others.length || same) return { ...base, xp: Math.round((win ? 12 : 4) * times), pts: null, why: same ? 'same' : people.some((o) => o.uid !== p.uid && real(o)) ? 'even' : 'cpu' };
    const behind = others.filter((o) => o.gone || o.group > p.group), extra = p.uid !== upset && behind.some((o) => o.uid === upset) ? WORTH.upset : 0;
    const xp = Math.round((WORTH.done + WORTH.each * behind.length + (win && behind.length ? WORTH.win : 0)) * times) + extra;
    return { ...base, beat: behind.length, extra, xp, pts: xp };
  });
}
// How often two people alone at a table have played in the last day.
const met = (a, b) => q('SELECT COUNT(*) n FROM results x JOIN results y ON y.match=x.match AND y.uid=? WHERE x.uid=? AND x.ts>? AND x.humans=2 AND x.pts IS NOT NULL').get(b, a, now() - DAY).n;

// ------------------------------------------------------------ boards
const kept = new Map(); // answers for a minute, until somebody finishes a game
// lazy: a board that takes long, because thousands of games are on it, may be ten minutes old. The running games must not wait for it.
function keep(key, make, lazy = false) {
  const old = kept.get(key), t = performance.now(); if (old && t < old.until) return old.x;
  if (kept.size > 500) kept.clear();
  const x = make(), stay = lazy && performance.now() - t > 25; kept.set(key, { x, stay, until: t + (stay ? 600e3 : 60e3) });
  return x;
}
export const forget = (all = false) => { for (const [k, o] of kept) if (all || !o.stay) kept.delete(k); };
const only = (chat, game) => (chat ? ' AND r.chat=?' : '') + (game ? ' AND r.game=?' : ''), these = (chat, game) => [chat, game].filter(Boolean); // a part of the results

// chat: one group, 0 is everybody. game: one game, '' is all of them. span: week or all. until: how it stood at that moment.
export function board({ chat = 0, game = '', span = 'week', week = weekOf(), until = 0 } = {}) {
  const from = span === 'all' ? 0 : startOf(week), to = Math.min(until || 1e11, span === 'all' ? 1e11 : startOf(week + 1));
  return keep(`b ${chat} ${game} ${from} ${to}`, () => q(`SELECT u.uid, u.key, u.name, u.xp total, SUM(r.pts) xp, SUM(r.win) wins, COUNT(*) games, MAX(r.ts) at FROM results r JOIN users u USING(uid)
    WHERE r.ts>=? AND r.ts<? AND r.pts IS NOT NULL${only(chat, game)} AND u.hidden=0
    GROUP BY r.uid HAVING SUM(r.pts)>0 ORDER BY xp DESC, wins DESC, at, r.uid`).all(from, to, ...these(chat, game)), span === 'all');
}
const placeOf = (list, uid) => list.findIndex((u) => u.uid === uid) + 1; // 0: not on it
// The same board a day ago, for all time a week ago.
function earlier(o) {
  const t = now() - (o.span === 'all' ? WEEK : DAY), until = t - (t % 900);
  return o.span !== 'all' && until <= startOf(weekOf()) ? null : new Map(board({ ...o, until }).map((u, i) => [u.uid, i + 1]));
}
// First to third of last week, they wear it for a week.
export const medals = (chat = 0) => keep(`m ${chat} ${weekOf()}`, () => new Map(q("SELECT uid, place FROM trophies WHERE week=? AND chat=? AND game='' AND place<4").all(weekOf() - 1, chat).map((r) => [r.uid, r.place])));
export const medal = (uid, chat = 0) => (chat && medals(chat).get(uid)) || medals().get(uid);

export function show(o = {}, uid = 0, most = 50) {
  const list = board(o), was = earlier(o), gap = (a, b) => ({ key: b.key, name: b.name, xp: Math.abs(a.xp - b.xp) + 1 });
  const row = (u, i) => ({ key: u.key, name: u.name, place: i + 1, was: was ? was.get(u.uid) || 0 : undefined, xp: u.xp, wins: u.wins, games: u.games, level: level(u.total).n, medal: medal(u.uid, o.chat) });
  const i = placeOf(list, uid) - 1;
  return { people: list.length, list: list.slice(0, most).map(row), me: i < 0 ? null : { ...row(list[i], i), next: i ? gap(list[i], list[i - 1]) : null, behind: list[i + 1] ? gap(list[i], list[i + 1]) : null } };
}
// Who is ahead in each game this week.
export const leaders = (chat = 0) => keep(`l ${chat} ${weekOf()}`, () => {
  const best = {};
  for (const r of q(`SELECT r.game, u.key, u.name, SUM(r.pts) xp FROM results r JOIN users u USING(uid) WHERE r.ts>=? AND r.pts IS NOT NULL${only(chat)} AND u.hidden=0 GROUP BY r.game, r.uid HAVING SUM(r.pts)>0 ORDER BY xp DESC, SUM(r.win) DESC, MAX(r.ts), r.uid`).all(startOf(weekOf()), ...these(chat))) best[r.game] ||= { key: r.key, name: r.name, xp: r.xp };
  return best;
});
// The last games on a board: who won, how many people played, how many seconds ago.
export const latest = (chat = 0, game = '', most = 5) => keep(`t ${chat} ${game}`, () => q(`SELECT match, game, ts, COUNT(*) people FROM (SELECT r.match, r.game, r.ts FROM results r WHERE r.pts IS NOT NULL${only(chat, game)} ORDER BY r.ts DESC, r.id DESC LIMIT ${most * 30}) GROUP BY match ORDER BY ts DESC, match DESC LIMIT ${most}`).all(...these(chat, game)).map((m) => {
  const w = q('SELECT u.key, u.name, u.hidden, r.pts FROM results r JOIN users u USING(uid) WHERE r.match=? AND r.win=1 ORDER BY r.pts DESC, r.id').all(m.match), one = w.find((x) => !x.hidden) || w[0];
  return { game: m.game, people: m.people, at: m.ts, xp: one?.pts || 0, key: one?.hidden ? '' : one?.key, name: !one ? '' : (one.hidden ? 'Hidden player' : one.name) + (w.length > 1 ? ` and ${w.length - 1} more` : '') };
})).map(({ at, ...x }) => ({ ...x, ago: now() - at }));
// The best placed person at a table. Whoever finishes ahead of them gets something extra.
export function upset(uids, chat = 0) {
  const list = board({ chat }), i = list.findIndex((u) => uids.includes(u.uid));
  return list.length >= NEED && uids.length > 1 && i >= 0 && i < 10 ? { uid: list[i].uid, place: i + 1 } : null;
}

// ------------------------------------------------------------ groups
// People see the boards of groups they have played in, or whose link they got in the group.
export function meetChat({ id, title }) {
  if (!title) return;
  q('INSERT INTO chats(id,key,title) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title').run(id, crypto.randomBytes(6).toString('hex'), cleanName(title));
}
export const chatOf = (id) => q('SELECT * FROM chats WHERE id=?').get(id);
export const chatBy = (key) => q('SELECT * FROM chats WHERE key=?').get(String(key));
export const chatsOf = (uid) => q('SELECT c.id, c.key, c.title FROM results r JOIN chats c ON c.id=r.chat WHERE r.uid=? AND r.pts IS NOT NULL GROUP BY c.id ORDER BY MAX(r.ts) DESC LIMIT 8').all(uid);
export const nameless = () => q('SELECT DISTINCT r.chat id FROM results r LEFT JOIN chats c ON c.id=r.chat WHERE r.chat IS NOT NULL AND c.id IS NULL AND r.ts>? LIMIT 50').all(now() - 30 * DAY).map((r) => r.id); // played before their names were kept
export const busy = (week = weekOf()) => q('SELECT chat id, COUNT(DISTINCT match) games FROM results WHERE chat IS NOT NULL AND pts IS NOT NULL AND ts>=? AND ts<? GROUP BY chat').all(startOf(week), startOf(week + 1));
export function moveChat(from, to) { // a group that became a supergroup
  tx(() => { q('UPDATE results SET chat=? WHERE chat=?').run(to, from); q('UPDATE OR IGNORE trophies SET chat=? WHERE chat=?').run(to, from); q('UPDATE OR IGNORE chats SET id=? WHERE id=?').run(to, from); });
  forget(true);
}

// ------------------------------------------------------------ a finished game
export const hooks = { passed: () => {}, week: () => {} }; // set by the bot and the server

// people: [{ s, uid, group, at, gone, stay }] with their seat and place. Writes the game down and tells everybody what it did to their place.
export function played({ people, ms, game, mode, players, chat = 0, title = '', upset: best, coins }) {
  const same = people.length === 2 && met(people[0].uid, people[1].uid) >= SAME, scores = score(people, ms, { upset: best, same });
  const before = [...board({ chat })];
  record(scores.map((x) => ({ uid: x.uid, game, mode, place: x.gone ? players : x.at, win: x.win, players, humans: people.length, xp: x.xp, pts: x.pts, beat: x.beat, coins: coins(x), chat })));
  forget();
  const list = board({ chat }), row = (u) => ({ key: u.key, name: u.name, place: placeOf(list, u.uid), xp: u.xp });
  for (const x of scores) {
    const i = placeOf(list, x.uid) - 1, was = placeOf(before, x.uid);
    if (i < 0 || !x.pts) continue;
    const to = Math.min(list.length, was && was > i + 1 ? Math.min(was, i + 4) : i + 2); // everybody who was just passed, but not more than fits on a phone
    x.climb = { board: chat ? title || 'This group' : '', was, now: i + 1, people: list.length, rows: list.slice(Math.max(0, i - 2), to).map((u) => ({ ...row(u), you: u.uid === x.uid || undefined })), more: Math.max(0, was - to), next: i ? { name: list[i - 1].name, xp: list[i - 1].xp - list[i].xp + 1 } : null, ahead: !i && list[1] ? { name: list[1].name, xp: list[0].xp - list[1].xp } : null };
  }
  const here = new Map(people.map((p) => [p.uid, { was: placeOf(before, p.uid) || 1e9, now: placeOf(list, p.uid) }]));
  before.slice(0, 3).forEach((u, i) => { // somebody at the top who was not there just lost a place
    const at = placeOf(list, u.uid), by = at > i + 1 && !here.has(u.uid) && list.find((x) => here.has(x.uid) && here.get(x.uid).was > i + 1 && here.get(x.uid).now < at);
    if (by) hooks.passed({ uid: u.uid, was: i + 1, now: at, by: by.name, xp: list[i].xp - list[at - 1].xp + 1, chat, title });
  });
  // For the group: the three best, and where the people of this table are now. The five who got most, the others only with what they got.
  const rows = list.map((u, i) => ({ uid: u.uid, name: u.name, place: i + 1, xp: u.xp, was: placeOf(before, u.uid), up: scores.find((x) => x.uid === u.uid)?.pts || 0 })), got = rows.filter((r) => r.up && r.place > 3).sort((a, b) => b.up - a.up);
  const standings = list.length < 2 || !scores.some((x) => x.pts) ? null : { week: number(), people: list.length, rows: rows.filter((r) => r.place < 4 || got.indexOf(r) >= 0 && got.indexOf(r) < 5), more: got.slice(5).map((r) => ({ name: r.name, up: r.up })) };
  return { scores, standings };
}

// ------------------------------------------------------------ people
export const versus = (a, b) => { const x = q('SELECT SUM(x.place<y.place) won, SUM(x.place>y.place) lost FROM results x JOIN results y ON y.match=x.match AND y.uid=? WHERE x.uid=? AND x.pts IS NOT NULL').get(b, a); return x.won || x.lost ? { won: x.won, lost: x.lost } : null; };
// Trophies, the newest first. Names of groups are only for people who play there too.
export function trophies(uid, by = uid) {
  const mine = by === uid ? null : new Set(chatsOf(by).map((c) => c.id));
  return q("SELECT t.*, c.title FROM trophies t LEFT JOIN chats c ON c.id=t.chat WHERE t.uid=? AND (t.place<4 OR t.game<>'') ORDER BY t.week DESC, t.chat<>0, t.game<>'', t.place LIMIT 60").all(uid)
    .map((t) => ({ week: number(t.week), place: t.place, game: t.game, people: t.people, xp: t.xp, board: t.chat ? (!mine || mine.has(t.chat) ? t.title : '') || 'A group' : '' }));
}
export function person(u, by = u.uid, chat = null) { // chat: the group whose board is open. Whoever is not on it is shown among everybody
  const near = chat ? board({ chat: chat.id }) : [], here = placeOf(near, u.uid) ? chat : null, list = here ? near : board(), i = placeOf(list, u.uid);
  return { key: u.key, name: u.name, xp: u.xp, level: level(u.xp), streak: u.streak, best: u.best, hidden: !!u.hidden, medal: medal(u.uid, here?.id), board: here?.title || '', place: i || null, week: list[i - 1]?.xp || 0, people: list.length, trophies: trophies(u.uid, by),
    games: q('SELECT game, COUNT(*) played, SUM(win) wins, SUM(pts) xp FROM results WHERE uid=? AND pts IS NOT NULL GROUP BY game ORDER BY xp DESC').all(u.uid), duel: by === u.uid ? null : versus(by, u.uid) };
}
// The board that matters most to somebody: the group they played in last, otherwise everybody.
export function home(uid) {
  const g = chatsOf(uid)[0], b = show({ chat: g?.id || 0 }, uid, 3);
  return { chat: g?.key || '', title: g?.title || '', week: number(), ends: endsIn(), people: b.people, top: b.list, me: b.me };
}

// ------------------------------------------------------------ the end of a week
export const winners = (week, chat = 0, most = 3) => q("SELECT t.place, t.xp, t.people, t.coins, u.uid, u.key, u.name, u.hidden, u.xp total FROM trophies t JOIN users u USING(uid) WHERE t.week=? AND t.chat=? AND t.game='' AND t.place<=? ORDER BY t.place").all(week, chat, most);
export const lucky = (week) => q('SELECT DISTINCT uid FROM trophies WHERE week=?').all(week).map((r) => r.uid); // everybody who won something
const veil = (w) => (w.hidden ? { place: w.place, xp: w.xp, name: 'Hidden player', key: '' } : { place: w.place, xp: w.xp, name: w.name, key: w.key });
export function past(chat = 0, most = 20) {
  const weeks = q("SELECT DISTINCT week FROM trophies WHERE chat=? AND game='' ORDER BY week DESC LIMIT ?").all(chat, most).map((r) => r.week);
  return weeks.map((w) => { const top = winners(w, chat); return { week: number(w), end: startOf(w + 1), people: top[0]?.people || 0, top: top.map(veil) }; });
}
function finishWeek(week) {
  const add = (list, chat, game, prizes) => list.slice(0, prizes.length).map((u, i) => ({ uid: u.uid, chat, game, place: i + 1, xp: u.xp, people: list.length, coins: prizes[i] })), enough = (o) => { const list = board({ week, ...o }); return list.length >= NEED ? list : []; };
  const all = add(enough({}), 0, '', PRIZES), games = q('SELECT DISTINCT game FROM results WHERE ts>=? AND ts<? AND pts IS NOT NULL').all(startOf(week), startOf(week + 1)).flatMap(({ game }) => add(enough({ game }), 0, game, [BEST]));
  const paid = new Set(), groups = busy(week).flatMap(({ id }) => add(enough({ chat: id }), id, '', GROUP)).sort((a, b) => b.coins - a.coins || b.people - a.people);
  for (const t of groups) if (paid.has(t.uid)) t.coins = 0; else paid.add(t.uid); // one group a week pays coins, the best one
  const list = [...all, ...games, ...groups];
  for (const t of list) { q('INSERT OR IGNORE INTO trophies(week,uid,chat,game,place,xp,people,coins) VALUES(?,?,?,?,?,?,?,?)').run(week, t.uid, t.chat, t.game, t.place, t.xp, t.people, t.coins); q('UPDATE users SET coins=coins+? WHERE uid=?').run(t.coins, t.uid); }
}
// Every week is closed once, also when the server was off at that moment.
export function closeWeeks() {
  const current = weekOf(), done = [];
  if (kvGet('week0') == null) { kvSet('week0', current); kvSet('closed', current - 1); }
  for (let w = kvGet('closed') + 1; w < current; w++) { tx(() => { finishWeek(w); kvSet('closed', w); }); done.push(w); }
  if (done.length) forget(true);
  return done;
}
export function run() { // from now on, every Sunday
  for (const w of closeWeeks()) hooks.week(w);
  setTimeout(run, Math.min(endsIn() + 1500, 6 * 3600e3)).unref();
}
// How last week ended for somebody, until they have seen it.
export function news(u) {
  const week = weekOf() - 1;
  if ((u.saw || 0) >= week || number(week) < 1) return null;
  const list = board({ week }), i = placeOf(list, u.uid), won = q('SELECT t.chat, t.game, t.place, t.coins, t.people, c.title FROM trophies t LEFT JOIN chats c ON c.id=t.chat WHERE t.week=? AND t.uid=? ORDER BY t.place, t.chat<>0').all(week, u.uid);
  if (!i && !won.length) return null;
  const chat = won.find((t) => t.chat)?.chat || chatsOf(u.uid)[0]?.id || 0, best = winners(week, chat).length ? chat : 0;
  return { week: number(week), place: i, people: list.length, xp: list[i - 1]?.xp || 0, coins: won.reduce((a, t) => a + t.coins, 0), won: won.map((t) => ({ place: t.place, game: t.game, board: t.title || '', coins: t.coins })), board: (best && chatOf(best)?.title) || '', top: winners(week, best).map(veil) };
}
export const sawNews = (uid) => q('UPDATE users SET saw=? WHERE uid=?').run(weekOf() - 1, uid);
