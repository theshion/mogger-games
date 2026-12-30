// The ranks in Telegram: the board and the card of a person as pictures, the standings under a finished game, the last hours
// and the winners of a week in the groups, and a few private messages, which everybody can switch off.
import * as db from './db.js';
import * as rank from './rank.js';
import { log } from './config.js';
import { GAMES, TITLES } from './games/index.js';
import { GROUP, PRIZES, NEED, nth, count, left, title } from '../public/js/ranks.js';
import { me, api, patient, esc, link, open, avatar, hint, pick } from './telegram.js';
import { draw } from './poster.js';

const DAY = 86400e3, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const topic = (m) => (m?.is_topic_message ? { message_thread_id: m.message_thread_id } : {}), at = (id) => `b_${(id && rank.chatOf(id)?.key) || 'all'}`;
const ready = Promise.withResolvers(); // the bot knows its own name, links work from now on

// ------------------------------------------------------------ pictures
const ids = new Map(); // what a picture shows -> its number at Telegram, the same picture is not drawn twice
const quick = (p) => { let t; return Promise.race([p.catch(() => null), new Promise((r) => { t = setTimeout(r, 6000, null); })]).finally(() => clearTimeout(t)); }; // a slow profile picture is there the next time
const faces = (list) => Promise.all(list.map(async (u, i) => ({ ...u, face: await quick(avatar(u.key, i < 3)) })));
async function send(method, body, what) {
  const key = JSON.stringify(what), known = ids.get(key), edit = method === 'editMessageMedia';
  const put = (photo) => { const { caption, parse_mode, ...rest } = body; return edit ? { ...rest, media: { type: 'photo', media: photo || 'attach://photo', caption, parse_mode } } : { ...body, ...(photo ? { photo } : {}) }; };
  if (known) try { return await patient(method, put(known)); } catch (e) { if (e.code !== 400 || /not modified/.test(e.message)) throw e; }
  const m = await patient(method, put(), { field: 'photo', name: 'ranks.jpg', data: await draw(what) });
  if (ids.size > 300) ids.clear(); if (m.photo) ids.set(key, m.photo.at(-1).file_id);
  return m;
}
// The picture, or the same as text where there is none: on a machine that cannot draw, or in a group without photos.
async function show(chat, { what, caption, text, keys }, extra = {}) {
  const body = { chat_id: chat, parse_mode: 'HTML', reply_markup: { inline_keyboard: keys }, ...extra };
  try { return await send('sendPhoto', { ...body, caption }, what); } catch (e) { if (e.code === 403) throw e; if (!/right now/.test(e.message)) log(e.message); return patient('sendMessage', { ...body, text }); }
}
export const ranksKey = (chat) => ({ text: 'Ranks', url: link(at(chat)) });

// ------------------------------------------------------------ the board
const everyone = 'Everyone', lead = (list) => (list.length > 1 ? (list[0].xp > list[1].xp ? `<b>${esc(list[0].name)}</b> leads by ${list[0].xp - list[1].xp} XP.` : `<b>${esc(list[0].name)}</b> and <b>${esc(list[1].name)}</b> have just as many XP.`) : list.length ? `<b>${esc(list[0].name)}</b> is first.` : '');
const place = (m, where = '') => `${nth(m.place)}${where}${m.next ? `, ${m.next.xp} XP to pass <b>${esc(m.next.name)}</b>` : m.behind ? (m.behind.xp > 1 ? `, ${m.behind.xp - 1} XP ahead of <b>${esc(m.behind.name)}</b>` : `, level with <b>${esc(m.behind.name)}</b>`) : ''}`;
const lines = (list, more = () => '') => `<blockquote>${list.map((u) => `<b>${u.place}</b>  ${esc(u.name)} · ${u.xp} XP${more(u)}`).join('\n')}</blockquote>`;
// chat: the number of a group, 0 is everybody. by: whoever asked, their own place is in the text.
async function boardOf({ chat = 0, span = 'week', game = '', by = null }) {
  const c = chat ? rank.chatOf(chat) : null, name = c?.title || (chat ? 'This group' : everyone), week = span === 'week', b = rank.show({ chat, span, game }, by?.uid, 10);
  const what = { kind: 'board', title: name, sub: [game && TITLES[game], week ? `${game ? 'week' : 'Week'} ${rank.number()}` : game ? 'all time' : 'All time'].filter(Boolean).join(' · '), right: [week ? `${left(rank.endsIn())} left` : 'Every game so far', count(b.people, 'player')],
    rows: (await faces(b.list)).map((u) => ({ place: u.place, name: u.name, key: u.key, face: u.face, xp: u.xp, was: week ? u.was : undefined, coins: week && !game && b.people >= NEED ? (chat ? GROUP : PRIZES)[u.place - 1] : 0 })) };
  const head = `<b>${esc(name)}</b> · ${game ? what.sub : what.sub[0].toLowerCase() + what.sub.slice(1)}`, foot = [lead(b.list), week ? `${left(rank.endsIn())} left.` : ''].filter(Boolean).join(' '), mine = by && b.me ? `\n<b>${esc(by.name)}</b> is ${place(b.me)}.` : by && !by.hidden ? `\n<b>${esc(by.name)}</b> is not on this board yet, one game with other people is enough.` : '';
  return { people: b.people, what, caption: `${head}\n${foot}${mine}`, text: `${head}\n${lines(b.list)}\n${foot}${mine}` };
}
// Buttons: the span, in the private chat also the groups of whoever looks, and the way into the app.
function boardKeys({ chat, span, game, by, dm }) {
  const key = (id) => (id ? rank.chatOf(id)?.key || '-' : '-'), to = (o) => { const x = { chat, span, game, ...o }; return `r:b:${x.span === 'all' ? 'a' : 'w'}:${key(x.chat)}:${x.game}`; }, tab = (text, on, o) => ({ text, callback_data: to(o), ...(on ? { style: 'primary' } : {}) });
  const groups = dm ? rank.chatsOf(by.uid).slice(0, 3) : [], more = groups.length ? [{ id: 0, title: everyone }, ...groups].map((g) => tab([...g.title].slice(0, 28).join(''), g.id === chat, { chat: g.id })) : [];
  return [[tab('This week', span === 'week', { span: 'week' }), tab('All time', span === 'all', { span: 'all' })], ...Array.from({ length: Math.ceil(more.length / 2) }, (_, i) => more.slice(i * 2, i * 2 + 2)), [dm ? { ...open('Open the ranks', at(chat)), style: undefined } : { text: 'Open the ranks', url: link(at(chat)) }]];
}
const asked = new Map(); // when a chat last asked, one picture every few seconds is enough
const tooSoon = (id) => { const t = Date.now(), old = asked.get(id) || 0; if (t - old < 6000) return true; if (asked.size > 3000) asked.clear(); asked.set(id, t); return false; };
const WORDS = { hide: 'act', hideandseek: 'act', deadair: 'air', norespawn: 'respawn', lastalive: 'last', alive: 'last' };

// /top, also with the name of a game: /top uno
export async function top(m, arg) {
  const dm = m.chat.type === 'private', by = db.login(m.from), word = arg.toLowerCase(), game = Object.hasOwn(GAMES, word) ? word : WORDS[word] || '';
  if (tooSoon(m.chat.id)) return;
  const o = { chat: dm ? rank.chatsOf(by.uid)[0]?.id || 0 : m.chat.id, span: 'week', game, by, dm };
  if (!rank.board(o).length && rank.board({ ...o, span: 'all' }).length) o.span = 'all'; // a new week has just begun
  api('sendChatAction', { chat_id: m.chat.id, action: 'upload_photo', ...topic(m) }).catch(() => {});
  const b = await boardOf(o);
  if (!b.people) return api('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text: `<b>Nobody is on ${game ? `the ${esc(TITLES[game])} board` : 'this board'} yet</b>\nThe first game with other people takes the first place. The best three of a week get trophies and coins.`, reply_markup: { inline_keyboard: [[dm ? open('Play') : { text: 'Pick a game', callback_data: 'r:play', style: 'primary' }]] }, ...topic(m) });
  const x = await show(m.chat.id, { ...b, keys: boardKeys(o) }, topic(m));
  if (!dm) replace(`board:${m.chat.id}`, m.chat.id, x.message_id);
}
// One message of a kind in a group: the new one takes the place of the old one.
function replace(key, chat, id) {
  const old = db.kvGet(key); db.kvSet(key, id || 0);
  if (old && old !== id) api('deleteMessage', { chat_id: chat, message_id: old }).catch(() => {});
}

// ------------------------------------------------------------ one person
// /rank for your own card, as an answer to somebody's message for theirs.
export async function card(m) {
  const dm = m.chat.type === 'private', by = db.login(m.from), other = m.entities?.find((e) => e.type === 'text_mention')?.user || (m.reply_to_message && !m.reply_to_message.forum_topic_created ? m.reply_to_message.from : null);
  if (tooSoon(`c${m.chat.id}`)) return;
  const own = !other || other.is_bot || other.id === by.uid, u = own ? by : db.user(other.id);
  if (!u) return hint(m.chat, m, `${db.cleanName(other.first_name)} has not played yet`);
  if (u.hidden) return hint(m.chat, m, own ? 'You are hidden from the ranks. You can change that in your profile in the app' : `${u.name} is hidden from the ranks`);
  api('sendChatAction', { chat_id: m.chat.id, action: 'upload_photo', ...topic(m) }).catch(() => {});
  const theirs = own ? null : new Set(rank.chatsOf(u.uid).map((c) => c.id)), chat = dm ? rank.chatsOf(by.uid).find((c) => !theirs || theirs.has(c.id))?.id || 0 : m.chat.id, board = chat ? rank.chatOf(chat)?.title || 'This group' : everyone, p = rank.person(u, by.uid), { me: here } = rank.show({ chat }, u.uid, 1), n = here?.next, b = here?.behind, cups = {};
  for (const t of p.trophies) cups[t.place] = (cups[t.place] || 0) + 1;
  const what = { kind: 'card', name: u.name, key: u.key, face: await quick(avatar(u.key, true)), medal: rank.medal(u.uid, chat) || 0, place: here?.place || 0, where: chat ? ['This week in', board] : ['This week', everyone], level: p.level.n, line: n ? [`${n.xp} XP to pass`, n.name] : b ? (b.xp > 1 ? [`${b.xp - 1} XP ahead of`, b.name] : ['Level with', b.name]) : here ? 'First on the board' : 'One game with other people is enough to get a place',
    stats: [[p.games.reduce((a, g) => a + (g.wins || 0), 0), 'Games won'], [p.best, 'Best streak'], [here?.xp || 0, 'XP this week']], duel: p.duel ? { won: p.duel.lost, lost: p.duel.won, by: by.name } : null, trophies: cups, games: p.games.filter((g) => Object.hasOwn(GAMES, g.game)).slice(0, 3).map((g) => ({ game: g.game, text: g.wins ? count(g.wins, 'win') : count(g.played, 'game') })) };
  const caption = `<b>${esc(u.name)}</b> · ${title(p.level.n)}, level ${p.level.n}\n${here ? place(here, ` ${chat ? `in ${esc(board)}` : 'of everyone'} this week`) : `Not on the board${chat ? ` of ${esc(board)}` : ''} this week yet`}${p.duel ? `\nAgainst ${esc(by.name)}: ${p.duel.lost} to ${p.duel.won}` : ''}`;
  const keys = [[own ? (dm ? open('Open the ranks', at(chat)) : { text: 'Open the ranks', url: link(at(chat)), style: 'primary' }) : dm ? open(`Challenge ${[...u.name].slice(0, 20).join('')}`, `p_${u.key}`) : { text: `Challenge ${[...u.name].slice(0, 20).join('')}`, url: link(`p_${u.key}`), style: 'primary' }]];
  return show(m.chat.id, { what, caption, text: `${caption}\n<blockquote>${what.stats.map(([a, t]) => `${t}: <b>${a}</b>`).join('\n')}</blockquote>`, keys }, { ...topic(m), ...(dm ? {} : { reply_parameters: { message_id: m.message_id, allow_sending_without_reply: true } }) });
}

// ------------------------------------------------------------ under a finished game
// The three best of the board, and where the people of this table are now.
export function standing(room) {
  const s = room.standings; if (!s) return '';
  const move = (r) => (r.up ? `  +${r.up}` : '') + (!r.was ? '' : r.was > r.place ? `  ↑ ${r.was - r.place}` : r.was < r.place ? `  ↓ ${r.place - r.was}` : '');
  return `\n\n<b>${esc(room.chat?.title || 'This group')}</b> · week ${s.week}\n${lines(s.rows, move)}${s.more?.length ? `\n${s.more.slice(0, 6).map((x) => `${esc(x.name)} +${x.up}`).join(' · ')}${s.more.length > 6 ? ` · ${s.more.length - 6} more` : ''}` : ''}`;
}
// A text under a picture may have 1024 letters. If it gets too long, what everybody got goes first, then the board.
const long = (html) => html.replace(/<[^>]+>/g, '').replace(/&\w+;/g, '.').length;
export const fit = (text, more, max = 1024) => [more, more.slice(0, more.indexOf('</blockquote>') + 13), ''].map((x) => text + x).find((x) => long(x) <= max) ?? text;

// ------------------------------------------------------------ the week in the groups
const groups = (week) => rank.busy(week).filter((g) => g.games >= 3 && rank.board({ chat: g.id, week }).length >= NEED).map((g) => g.id);
const play = { text: 'Pick a game', callback_data: 'r:play', style: 'primary' };
// Two hours before the end: how it stands. The message goes when the winners are known.
export async function lastHours() {
  for (const chat of groups(rank.weekOf())) try {
    const b = await boardOf({ chat }), list = rank.board({ chat }), close = list.slice(1, 6).map((u, i) => ({ u, over: list[i], gap: list[i].xp - u.xp + 1 })).sort((x, y) => x.gap - y.gap)[0], more = `<b>${left(rank.endsIn())} left in week ${rank.number()}</b>\n${lead(list)} The closest race: <b>${esc(close.u.name)}</b> needs ${close.gap} XP to pass <b>${esc(close.over.name)}</b>.\nFirst place gets a trophy and ${GROUP[0]} coins.`;
    const x = await show(chat, { ...b, caption: more, text: `${more}\n${b.text}`, keys: [[play], [{ text: 'Open the ranks', url: link(at(chat)) }]] });
    replace(`last:${chat}`, chat, x.message_id); await sleep(1500);
  } catch (e) { log(e.message); }
}
// The week is over: the winners in every group, and a private message for everybody who won something.
export async function week(w) {
  if (w !== rank.weekOf() - 1) return; // the server was off for longer, only the last week is news
  await ready.promise;
  const day = new Date(rank.startOf(w + 1) * 1000).toLocaleDateString('en', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }), n = rank.number(w);
  for (const { id: chat } of rank.busy(w)) try {
    const won = rank.winners(w, chat); if (!won.length) continue;
    const list = rank.board({ chat, week: w }), rows = await faces(list.slice(0, 10)), name = rank.chatOf(chat)?.title || 'This group', coins = (uid) => won.find((t) => t.uid === uid)?.coins || 0;
    const what = { kind: 'board', title: ['', list[0].name, `wins week ${n}`], sub: name, right: [day, count(list.length, 'player')], rows: rows.map((u, i) => ({ place: i + 1, name: u.name, key: u.key, face: u.face, xp: u.xp, coins: coins(u.uid) })) };
    const text = `<b>Week ${n} is over</b>\n<blockquote>${won.map((t) => `<b>${t.place}</b>  <a href="tg://user?id=${t.uid}">${esc(t.name)}</a> · ${t.xp} XP${t.coins ? ` · ${t.coins} coins` : ''}`).join('\n')}</blockquote>\nEverybody starts from zero again. The next winners are known on Sunday.`;
    await show(chat, { what, caption: text, text, keys: [[play], [{ text: 'Open the ranks', url: link(at(chat)) }]] }, { disable_notification: night() });
    replace(`last:${chat}`, chat, 0); await sleep(1500);
  } catch (e) { log(e.message); }
  for (const uid of rank.lucky(w)) try {
    const u = db.user(uid), x = u && !u.quiet ? rank.news(u) : null; if (!x?.won.length) continue; // seen in the app already
    const what = (t) => (t.game ? `Best in ${esc(TITLES[t.game] || t.game)}` : `${nth(t.place)} ${t.board ? `in ${esc(t.board)}` : 'of everyone'}`);
    await patient('sendMessage', { chat_id: uid, parse_mode: 'HTML', disable_notification: night(), text: `<b>Week ${x.week} is over, and you won something</b>\n<blockquote>${x.won.toSorted((a, b) => !!a.game - !!b.game || !!a.board - !!b.board || a.place - b.place).slice(0, 8).map(what).join('\n')}</blockquote>${x.coins ? `\n${x.coins} coins are yours.` : ''}`, reply_markup: { inline_keyboard: [[open('See your trophies')], [quiet]] } }); await sleep(120);
  } catch (e) { if (e.code !== 403 && e.code !== 400) log(e.message); } // has never written to the bot
}

// ------------------------------------------------------------ private messages
const quiet = { text: 'No messages about ranks', callback_data: 'r:q' }, night = () => { const h = new Date(Date.now() + 5.5 * 3600e3).getUTCHours(); return h < 9; }; // without a sound between midnight and nine in India
// Somebody lost a place among the first three while they were not there. At most once a day.
export async function passed({ uid, now, by, xp, chat, title: name }) {
  const u = db.user(uid); if (!u || u.quiet || u.hidden || Date.now() - (u.told || 0) * 1000 < DAY * .8) return;
  db.q('UPDATE users SET told=? WHERE uid=?').run(db.now(), uid);
  await api('sendMessage', { chat_id: uid, parse_mode: 'HTML', disable_notification: night(), text: `<b>${esc(by)} passed you</b>\nYou are ${nth(now)} ${chat ? `in ${esc(name || 'your group')}` : 'of everyone'} now. ${xp} XP bring you back, the week ends in ${left(rank.endsIn())}.`, reply_markup: { inline_keyboard: [[open('See the board', at(chat))], [quiet]] } }).catch((e) => { if (e.code !== 403 && e.code !== 400) log(e.message); });
}
export const challenge = (u, by, room) => api('sendMessage', { chat_id: u.uid, parse_mode: 'HTML', text: `<b>${esc(by.name)} challenges you</b>\n${esc(TITLES[room.game])} · table <code>${room.code}</code>`, reply_markup: { inline_keyboard: [[open('Sit down', `r_${room.code}`)], [quiet]] } }).then(() => true, (e) => { if (e.code !== 403 && e.code !== 400) throw e; return false; });

// ------------------------------------------------------------ taps
export async function tap(q) {
  const [, kind, span, key, game] = q.data.split(':'), m = q.message, answer = (text) => api('answerCallbackQuery', { callback_query_id: q.id, ...(text ? { text } : {}) }).catch(() => {});
  if (!m) return answer();
  if (kind === 'q' || kind === 'l') {
    db.login(q.from); db.setQuiet(q.from.id, kind === 'q'); answer(kind === 'q' ? 'No more messages about ranks and challenges' : 'You will hear about it again');
    return api('editMessageReplyMarkup', { chat_id: m.chat.id, message_id: m.message_id, reply_markup: { inline_keyboard: [[kind === 'q' ? { text: 'Turn the messages on again', callback_data: 'r:l' } : quiet]] } }).catch(() => {});
  }
  if (kind === 'top') { answer(); return top({ ...m, from: q.from, reply_to_message: undefined }, ''); } // from the first message of the private chat
  if (kind === 'play') { if (tooSoon(`p${m.chat.id}`)) return answer('Pick a game below'); await answer(); return pick(m.chat, m); }
  if (kind !== 'b') return answer();
  const by = db.login(q.from), dm = m.chat.type === 'private', c = key === '-' ? null : rank.chatBy(key), chat = c?.id || 0;
  if ((key !== '-' && !c) || (chat && chat !== m.chat.id && !rank.chatsOf(by.uid).some((x) => x.id === chat))) return answer('That board is for people who play in that group');
  const o = { chat, span: span === 'a' ? 'all' : 'week', game: Object.hasOwn(GAMES, game) ? game : '', by, dm };
  if (tooSoon(`t${m.chat.id}:${m.message_id}:${q.data}`)) return answer();
  answer();
  const b = await boardOf(dm ? o : { ...o, by: null }), body = { chat_id: m.chat.id, message_id: m.message_id, parse_mode: 'HTML', reply_markup: { inline_keyboard: boardKeys(o) } };
  if (!b.people) return api(m.photo ? 'editMessageCaption' : 'editMessageText', { ...body, [m.photo ? 'caption' : 'text']: `<b>${esc(b.what.title)}</b>\nNobody is on this board yet.` }).catch(() => {});
  try { await (m.photo ? send('editMessageMedia', { ...body, caption: b.caption }, b.what) : api('editMessageText', { ...body, text: b.text })); } catch (e) { if (!/not modified/.test(e.message)) log(e.message); }
}

// ------------------------------------------------------------ from the moment the bot is on
export function run() {
  ready.resolve();
  (async () => { for (const id of rank.nameless()) { const c = await api('getChat', { chat_id: id }).catch(() => null); if (c) rank.meetChat(c); await sleep(300); } })(); // groups that played before their names were kept
  const look = () => { const ms = rank.endsIn(), w = rank.weekOf(); if (ms < 2 * 3600e3 && ms > 20 * 60e3 && db.kvGet('lasthours') !== w) { db.kvSet('lasthours', w); lastHours().catch((e) => log(e.message)); } };
  look(); setInterval(look, 60e3).unref();
}
