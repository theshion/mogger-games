// Playing in the group chat itself: Uno with card stickers, joining, starting, calling people.
// It is the same table as in the app, so both kinds of players can sit at it together.
import fs from 'node:fs';
import path from 'node:path';
import { cfg, log, ROOT } from './config.js';
import * as db from './db.js';
import { rooms, lobby } from './rooms.js';
import { GAMES, TITLES, COMMAND, gameOf } from './games/index.js';
import { canPlay, forced } from './games/uno.js';
import { CARDS, COLOR_NAMES } from '../public/js/cards.js';
import { api, me, link, esc, sendTable, tableText, patient } from './telegram.js';
import * as town from './town.js';
import { isAir } from './airchat.js';
import { fit, standing, ranksKey } from './podium.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (text) => { throw Object.assign(new Error(text), { shown: true }); };
const faceOf = (id) => CARDS[id].c + CARDS[id].v;
const VALUE = { s: 'skip', r: 'reverse', d: '+2' };
const label = (f) => (f === 'ww' ? 'Wild' : f === 'wf' ? 'Wild +4' : `${COLOR_NAMES[f[0]]} ${VALUE[f[1]] || f[1]}`);
const FACES = [...new Set(CARDS.map((_, id) => faceOf(id)))];
const FILES = [...FACES, ...FACES.map((f) => `${f}-dim`), 'draw', 'pass', 'info'];
const WORDS = new Map([...FACES.map((f) => [label(f), f]), ['Draw', 'draw'], ['Keep', 'pass']]);

const cardTable = (room) => !!room.chat && room.game === 'uno' && me.inline;
export const inChat = (room) => cardTable(room) || town.isTown(room) || isAir(room);

// ------------------------------------------------------------ the sticker pack
// Telegram wants a person as the owner of a pack, somebody who has started the bot. Until the
// pack is there (or if it cannot be made) the cards are shown as a list with their names.
let pack = null, building = false;
const tried = new Set();
const setName = () => `mogger_cards2_by_${me.username}`;
const sticker = (f) => ({ sticker: `attach://s${FILES.indexOf(f)}`, format: 'static', emoji_list: ['\u{1F0CF}'] });
const file = (f) => ({ field: `s${FILES.indexOf(f)}`, path: path.join(ROOT, 'server', 'stickers', `${f}.webp`) });
const findSet = () => patient('getStickerSet', { name: setName() }).catch((e) => { if (e.code === 400) return null; throw e; });
const keep = (set) => { pack = { id: Object.fromEntries(set.stickers.map((s, i) => [FILES[i], s.file_id])), face: new Map(set.stickers.map((s, i) => [s.file_unique_id, FILES[i]])) }; };

export async function makePack(uid) {
  uid = cfg.owner || uid;
  if (pack || building || !me.username || tried.has(uid)) return;
  building = true;
  try {
    let set = await findSet();
    if (!set) {
      if (!uid) return;
      tried.add(uid);
      log('Making the card stickers');
      const first = FILES.slice(0, 50);
      await patient('createNewStickerSet', { user_id: uid, name: setName(), title: 'Mogger Games cards', stickers: first.map(sticker) }, first.map(file));
      db.kvSet('pack_owner', uid);
      set = await findSet();
    }
    const owner = db.kvGet('pack_owner') || uid;
    for (let i = set?.stickers.length || 50; i < FILES.length; i++) await patient('addStickerToSet', { user_id: owner, name: setName(), sticker: sticker(FILES[i]) }, file(FILES[i]));
    for (let i = 0; i < 5 && set?.stickers.length !== FILES.length; i++) { if (i) await sleep(2000); set = await findSet(); }
    if (set?.stickers.length !== FILES.length) throw new Error('the pack is not complete');
    keep(set);
    log('Card stickers are ready');
  } catch (e) { log('Card stickers:', e.message); } finally { building = false; }
}

// ------------------------------------------------------------ texts
const nameOf = (room, s, tag = false) => {
  const p = room.seats[s], n = esc(p.name);
  return tag && p.uid && p.chat ? `<a href="tg://user?id=${p.uid}">${n}</a>` : n;
};
const pile = (g) => { const f = faceOf(g.pile.at(-1)); return f[0] === 'w' ? `${label(f)}, now ${COLOR_NAMES[g.color]}` : label(f); };
function hands(room) {
  const g = room.g, order = [];
  for (let i = 0, s = g.turn; i < g.n; i++, s = (s + g.dir + g.n) % g.n) if (!g.out.includes(s)) order.push(`<b>${g.hands[s].length}</b>  ${nameOf(room, s)}`);
  return `<blockquote>${order.join('\n')}</blockquote>`;
}
const status = (room) => `<b>Uno</b> · ${room.G.modes[room.mode].name}\nPile: <b>${pile(room.g)}</b>\nTurn: ${nameOf(room, room.g.turn)}\n${hands(room)}`;
function turnText(room, lines) {
  const g = room.g, s = g.turn;
  const hint = g.pending ? (canPlay(g, s).length ? `Answer with a draw card or take ${g.pending}` : `Takes ${g.pending}`) : g.drawn != null ? 'Play the card you drew, or keep it' : '';
  return `${lines.length ? `${lines.slice(-8).join('\n')}\n\n` : ''}<b>${nameOf(room, s, true)}</b>, your turn${hint ? `\n<i>${hint}</i>` : ''}\nPile: <b>${pile(g)}</b>\n${hands(room)}`;
}
function story(room, ev) {
  const out = [], n = (s) => `<b>${nameOf(room, s)}</b>`;
  for (const e of ev) {
    if (e.e === 'play') { const f = faceOf(e.c); if (!room.seats[e.s].chat || room.seats[e.s].auto || f[0] === 'w') out.push(`${n(e.s)} played ${label(f)}${f[0] === 'w' ? `, now ${COLOR_NAMES[e.k]}` : ''}`); }
    else if (e.e === 'draw') out.push(e.why === 'caught' ? `${n(e.s)} forgot to call Uno and takes 2` : `${n(e.s)} drew ${e.n} ${e.n === 1 ? 'card' : 'cards'}`);
    else if (e.e === 'uno') out.push(`${n(e.s)} has one card: Uno`);
    else if (e.e === 'skip') out.push(`${n(e.s)} is skipped`);
    else if (e.e === 'reverse') out.push('The direction changed');
    else if (e.e === 'jump') out.push(`${n(e.s)} jumped in`);
    else if (e.e === 'swap') out.push(`${n(e.s)} swapped hands with ${n(e.to)}`);
    else if (e.e === 'rotate') out.push('All hands moved on');
    else if (e.e === 'out' && !room.g.over) out.push(`${n(e.s)} is out, place ${e.place}`);
  }
  return out;
}

// ------------------------------------------------------------ messages while playing
// One turn message at a time. Moves of the computer and of people in the app are collected
// into the next one, because a group may only get about 20 messages a minute.
const feeds = new Map();
export const telling = (room) => feeds.has(room.code); // the end of this game comes as a message of its own
const to = (room, body) => ({ chat_id: room.chat.id, parse_mode: 'HTML', ...(room.chat.topic ? { message_thread_id: room.chat.topic } : {}), ...body });
const drop = (chat, id) => { if (id) api('deleteMessage', { chat_id: chat, message_id: id }).catch(() => {}); };

export function follow(room, ev = []) {
  if (!room.chat || room.game !== 'uno') return;
  let f = feeds.get(room.code);
  if (room.closed) { if (f) { clearTimeout(f.timer); feeds.delete(room.code); } if (room.phase === 'play') { drop(room.chat.id, room.chat.turn); room.chat.turn = null; } return; }
  if (room.phase === 'lobby') { if (room.chat.done) { room.chat.done = false; sendTable(room).catch((e) => log(e.message)); } return; }
  if (!ev.length || (!room.chat.turn && !f && !room.humans().some((s) => s.chat))) return;
  if (!f) feeds.set(room.code, f = { lines: [], last: 0, first: 0 });
  if (ev[0].e === 'start') f.start = true;
  f.lines.push(...story(room, ev));
  f.first ||= Date.now();
  plan(room, f);
}
function plan(room, f) {
  const now = Date.now(), s = room.seats[room.g.turn], waits = room.phase === 'end' || (s.uid && !s.auto && !forced(room.g));
  clearTimeout(f.timer);
  f.timer = setTimeout(() => tell(room, f).catch((e) => log(e.message)), Math.max(0, f.last + 3000 - now, (waits ? now + 350 : f.first + 6000) - now));
}
async function tell(room, f) {
  if (f.busy) return plan(room, f);
  if (room.closed || room.phase === 'lobby') return;
  f.busy = true;
  const lines = f.lines, old = room.chat.turn, end = room.phase === 'end', start = f.start;
  f.lines = []; f.first = 0; f.start = false; f.last = Date.now();
  try {
    if (end) {
      feeds.delete(room.code); room.chat.turn = null; room.chat.done = true;
      await api('sendMessage', to(room, { text: fit(tableText(room), standing(room), 4096), reply_markup: { inline_keyboard: [[{ text: 'Play again', callback_data: `t:again:${room.code}`, style: 'success' }, ranksKey(room.chat.id)]] } }));
    } else if (room.humans().some((s) => s.chat)) {
      if (start && pack) await api('sendSticker', to(room, { sticker: pack.id[faceOf(room.g.pile[0])] })).catch((e) => log(e.message));
      const keys = [[{ text: 'Your cards', switch_inline_query_current_chat: '', style: 'primary' }], [{ text: 'Open in the app', url: link(`r_${room.code}`) }]];
      if (room.g.risk != null) keys.unshift([{ text: `Catch ${room.seats[room.g.risk].name}`, callback_data: `t:catch:${room.code}`, style: 'danger' }]);
      room.chat.turn = (await api('sendMessage', to(room, { text: turnText(room, lines), reply_markup: { inline_keyboard: keys } }))).message_id;
    } else room.chat.turn = null; // everybody is in the app now
    drop(room.chat.id, old);
  } catch (e) {
    if (e.code === 429) { f.last = Date.now() + (e.wait || 5) * 1000; f.lines = [...lines, ...f.lines]; f.start = start; if (end) { feeds.set(room.code, f); room.chat.turn = old; } setTimeout(() => plan(room, f), 0); } else log(e.message);
  } finally { f.busy = false; }
}

// ------------------------------------------------------------ cards in the message box
const handOf = (uid) => [...rooms.values()].filter((r) => cardTable(r) && r.phase === 'play' && r.seatOf(uid) >= 0 && !r.g.out.includes(r.seatOf(uid)))
  .sort((a, b) => (b.g.turn === b.seatOf(uid)) - (a.g.turn === a.seatOf(uid)) || b.active - a.active)[0];
const twin = (g, id) => { const a = CARDS[id], b = CARDS[g.pile.at(-1)]; return g.opts.jump && !g.pending && a.c !== 'w' && a.c === b.c && a.v === b.v; };
// Somebody who looks at the cards in the chat plays from the chat, and is back if the computer had taken over.
function here(room, uid) {
  const s = room.seats[room.seatOf(uid)], was = s.auto || (!s.chat && !room.online(uid));
  if (!room.online(uid)) s.chat = true;
  if (was) { s.auto = false; s.miss = 0; if (room.g.turn === room.seats.indexOf(s)) room.plan(); }
}

export function cards(q) {
  if (q.chat_type && !/group$/.test(q.chat_type)) return null;
  const room = handOf(q.from.id);
  if (!room) return null;
  here(room, q.from.id);
  const g = room.g, s = room.seatOf(q.from.id), mine = g.turn === s, can = mine ? canPlay(g, s) : [];
  const ok = (id) => can.includes(id) || (!mine && twin(g, id));
  const instead = { message_text: status(room), parse_mode: 'HTML' };
  const item = (key, f, about, text) => (pack ? { type: 'sticker', id: key, sticker_file_id: pack.id[text ? (f === 'info' ? f : `${f}-dim`) : f], ...(text ? { input_message_content: text } : {}) }
    : { type: 'article', id: key, title: f === 'info' ? 'Table' : f === 'draw' ? 'Draw' : f === 'pass' ? 'Keep' : label(f), description: about, input_message_content: text || { message_text: f === 'draw' ? 'Draw' : f === 'pass' ? 'Keep' : label(f) } });
  const hand = g.hands[s].toSorted((a, b) => a - b), list = [];
  if (mine) list.push(g.drawn == null ? item('draw', 'draw', g.pending ? `Take ${g.pending}` : 'Take a card') : item('pass', 'pass', 'Keep the card you drew'));
  const show = hand.length > 46 ? [...hand.filter(ok), ...hand.filter((id) => !ok(id))].slice(0, 46) : hand;
  for (const id of show) list.push(ok(id) ? item(`c${id}`, faceOf(id), 'Play this card') : item(`n${id}`, faceOf(id), mine ? 'Does not fit now' : 'Not your turn', instead));
  list.push(item('info', 'info', 'Show who has how many cards', instead));
  return list;
}

// A card that was sent through the message box. Returns false if it was something else.
export async function played(m) {
  const f = m.sticker ? pack?.face.get(m.sticker.file_unique_id) : WORDS.get(m.text);
  if (!f) return;
  const uid = m.from.id, room = [...rooms.values()].find((r) => cardTable(r) && r.chat.id === m.chat.id && r.phase === 'play' && r.seatOf(uid) >= 0);
  if (!room) return note(m, 'You are not playing here');
  const g = room.g, s = room.seatOf(uid);
  here(room, uid);
  try {
    if (f === 'draw' || f === 'pass') return room.move(uid, { a: f });
    const ids = g.hands[s].filter((id) => faceOf(id) === f), id = ids.find((x) => (g.turn === s ? canPlay(g, s).includes(x) : twin(g, x)));
    if (id == null) return note(m, g.turn === s ? 'That card does not fit now' : 'It is not your turn');
    if (f[0] === 'w') return await ask(room, s, id, 'pick a colour', [['r', 'y'], ['g', 'b']].map((row) => row.map((c) => ({ text: COLOR_NAMES[c], callback_data: `t:col:${room.code}:${c}`, ...(c === 'y' ? {} : { style: { r: 'danger', g: 'success', b: 'primary' }[c] }) }))));
    if (g.opts.seven && f[1] === '7' && g.hands[s].length > 1) return await ask(room, s, id, 'swap hands with', room.others(s).map((x) => [{ text: `${room.seats[x].name} · ${g.hands[x].length}`, callback_data: `t:to:${room.code}:${x}` }]));
    room.move(uid, { a: 'play', c: id }, true);
  } catch (e) { if (e.constructor !== Error || /^\w+: /.test(e.message)) log(e.message); else note(m, e.message); }
}
async function ask(room, s, c, what, keys) {
  if (room.pick) drop(room.chat.id, room.pick.msg);
  const p = room.pick = { s, c };
  p.msg = (await api('sendMessage', to(room, { text: `<b>${nameOf(room, s, true)}</b>, ${what}`, reply_markup: { inline_keyboard: keys } }))).message_id;
  if (room.pick !== p) drop(room.chat.id, p.msg); // the time ran out meanwhile
}

// ------------------------------------------------------------ buttons under the messages
export const lobbyKeys = (room) => {
  const cb = (text, act, style) => ({ text, callback_data: `t:${act}:${room.code}`, ...(style ? { style } : {}) });
  return [[...(room.seats.length < room.cap ? [cb('Join', 'join', 'primary')] : []), cb('Start', 'start', 'success')], [cb(`Mode: ${room.G.modes[room.mode].name}`, 'mode'), cb('Add computer', 'bot')], [{ text: 'Open in the app', url: link(`r_${room.code}`) }, inviteKey(room)], ...(isAir(room) && !room.opts.easy && room.chat.name ? [[{ text: 'Voice chat', url: `https://t.me/${room.chat.name}?videochat` }]] : [])];
};
export const inviteKey = (room) => ({ text: 'Invite', url: `https://t.me/share/url?url=${encodeURIComponent(link(`r_${room.code}`))}&text=${encodeURIComponent(`Come and play ${TITLES[room.game]}. Table code: ${room.code}`)}` });

const acts = {
  async join(room, user) { const was = room.seatOf(user.uid) >= 0; await sit(room, user); return was ? 'You are at the table' : 'You are in'; },
  start(room, user, may) { seated(room, user); lobby(room, user, { t: 'start' }, may); return 'Here we go'; },
  bot(room, user, may) { lobby(room, user, { t: 'bot' }, may); return 'A computer player sits down'; },
  mode(room, user, may) {
    const list = Object.keys(room.G.modes).filter((k) => (room.G.modes[k].seats || 99) >= room.humans().length), next = list[(list.indexOf(room.mode) + 1) % list.length];
    lobby(room, user, { t: 'opts', mode: next }, may);
    return `${room.G.modes[next].name}: ${room.G.modes[next].about}`;
  },
  async again(room, user) {
    if (room.phase === 'end') { if (room.seatOf(user.uid) < 0) fail(`Send /${room.game} for a table of your own`); room.chat.done = true; room.again(); }
    if (room.phase === 'lobby') await sit(room, user);
    return 'The table is open again';
  },
  col(room, user, k) { finishPick(room, user, { k }); return COLOR_NAMES[k]; },
  to(room, user, x) { finishPick(room, user, { to: +x }); return 'Swapped'; },
  catch(room, user) { room.move(user.uid, { a: 'catch' }); return 'Caught'; },
};
// Mafia sends roles by private message, so those players have to start the bot once.
export async function sit(room, user) {
  if (!town.isTown(room)) return room.joinChat(user);
  if (!(await town.canWrite(user.uid))) throw Object.assign(new Error('Start the bot first, it tells you your role'), { url: town.botLink(`m_${room.code}`) });
  town.join(room, user);
}
export const isOwner = (uid) => !!cfg.owner && uid === cfg.owner; // OWNER_ID in .env, may close any table anywhere
const isAdmin = async (chat, uid) => isOwner(uid) || ['creator', 'administrator'].includes((await api('getChatMember', { chat_id: chat, user_id: uid }).catch(() => null))?.status);
// A group admin at the table does not have to wait for the host, who stays the host.
const adminMay = async (room, user) => room.phase === 'lobby' && room.host !== user.uid && !room.away && room.seatOf(user.uid) >= 0 && isAdmin(room.chat.id, user.uid);
const seated = (room, user) => { if (room.seatOf(user.uid) < 0) fail('Join the table first'); };
function finishPick(room, user, more) {
  const p = room.pick;
  if (!p || room.phase !== 'play') fail('Too late');
  if (room.seatOf(user.uid) !== p.s) fail('That is not your card');
  room.move(user.uid, { a: 'play', c: p.c, ...more }, true);
  drop(room.chat.id, p.msg);
}
export async function tap(q) {
  const [, act, code, arg] = /^t:([a-z]+):([A-Z0-9]+)(?::(\w+))?$/.exec(q.data) || [], room = rooms.get(code);
  let text, url, bad = false;
  try {
    if (!room || !Object.hasOwn(acts, act) || room.chat?.id !== q.message?.chat.id) fail('This table is closed, send /play for a new one');
    const user = db.login(q.from);
    text = await acts[act](room, user, ['start', 'bot', 'mode'].includes(act) ? await adminMay(room, user) : arg);
  } catch (e) { if (e.constructor !== Error) log(e.stack); bad = true; url = e.url; text = e.constructor === Error ? e.message : 'Something went wrong'; }
  return api('answerCallbackQuery', { callback_query_id: q.id, ...(url ? { url } : { text, show_alert: bad }) });
}

// ------------------------------------------------------------ commands in a group
const reply = (m, text, keys) => api('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text, reply_parameters: { message_id: m.message_id, allow_sending_without_reply: true }, ...(keys ? { reply_markup: { inline_keyboard: keys } } : {}) });
const note = async (m, text) => { const r = await reply(m, esc(text)); setTimeout(() => drop(m.chat.id, r.message_id), 60e3).unref(); };
const openHere = (chat) => [...rooms.values()].filter((r) => r.chat?.id === chat && r.phase !== 'end').sort((a, b) => b.active - a.active);
const called = new Map();

const closeKeys = (list) => list.slice(0, 30).map((r) => [{ text: `Close ${TITLES[r.game]} ${r.code}`, callback_data: `x:${r.code}`, style: 'danger' }]);
// Close a table with a button: its host, a group admin, or the owner of the bot.
export async function closeTap(q) {
  const room = rooms.get(q.data.slice(2)), uid = q.from.id, ok = room && (isOwner(uid) || room.host === uid || (room.chat?.id && room.chat.id === q.message?.chat.id && await isAdmin(room.chat.id, uid)));
  if (ok) room.close('This table was closed');
  await api('answerCallbackQuery', { callback_query_id: q.id, text: ok ? 'Table closed' : room ? 'Only the host or a group admin can close the table' : 'This table is closed already', show_alert: !ok });
  if (ok && q.message && isOwner(uid) && q.message.chat.type === 'private') return owned(q.message.chat.id, q.message.message_id);
  if (ok && q.message) return drop(q.message.chat.id, q.message.message_id);
}
// Everything that is open right now, only for the owner.
export function owned(chat, msg) {
  const list = [...rooms.values()].filter((r) => r.phase !== 'end').sort((a, b) => b.active - a.active);
  const text = list.length ? `<b>Open tables</b> · ${list.length}\n<blockquote>${list.slice(0, 30).map((r) => `<b>${esc(TITLES[r.game])}</b> ${r.code} · ${r.phase === 'play' ? 'playing' : 'waiting'} · ${r.humans().length} ${r.humans().length === 1 ? 'player' : 'players'}\n${esc(r.chat ? r.chat.title || r.chat.name || 'In a group' : 'In the app')}`).join('\n')}</blockquote>` : 'No table is open right now';
  const body = { chat_id: chat, parse_mode: 'HTML', text, reply_markup: { inline_keyboard: closeKeys(list) } };
  return msg ? api('editMessageText', { ...body, message_id: msg }) : api('sendMessage', body);
}
export async function ownerCommand(name, arg, m) {
  if (name === 'tables' && m.chat.type === 'private') { await owned(m.chat.id); return true; }
  const room = name === 'close' && arg ? rooms.get(arg.toUpperCase()) : null;
  if (!room) { if (name === 'close' && m.chat.type === 'private') { await owned(m.chat.id); return true; } return false; }
  room.close('This table was closed');
  await reply(m, `<b>${esc(TITLES[room.game])}</b> ${room.code} is closed`);
  return true;
}

const commands = {
  async join(m, user, arg) {
    const code = arg.toUpperCase().replace(/[^A-Z0-9]/g, ''), room = code ? rooms.get(code) : openHere(m.chat.id).find((r) => r.phase === 'lobby');
    if (!room) fail(code ? 'No table with that code' : 'No open table here, send /play');
    if (!inChat(room) || room.chat.id !== m.chat.id) return reply(m, `<b>${esc(TITLES[room.game])}</b> · table ${room.code}`, [[{ text: 'Join the table', url: link(`r_${room.code}`), style: 'primary' }]]);
    try { await sit(room, user); } catch (e) { if (!e.url) throw e; return reply(m, 'Your role comes by private message, so start the bot once', [[{ text: 'Start and join', url: e.url, style: 'primary' }]]); }
    return reply(m, `<b>${esc(user.name)}</b> is in · ${room.seats.length} of ${room.cap}`);
  },
  async start(m, user) {
    const room = openHere(m.chat.id).find((r) => r.phase === 'lobby' && r.seatOf(user.uid) >= 0);
    if (!room) fail('Join a table first, or send /play to open one');
    lobby(room, user, { t: 'start' }, await adminMay(room, user));
  },
  leave(m, user) {
    const room = openHere(m.chat.id).find((r) => r.seatOf(user.uid) >= 0);
    if (!room) fail('You are not at a table here');
    room.leave(user.uid);
    return reply(m, `<b>${esc(user.name)}</b> left the table`);
  },
  async invite(m, user) {
    const list = openHere(m.chat.id), room = list.find((r) => r.phase === 'lobby' && r.seatOf(user.uid) >= 0) || list.find((r) => r.phase === 'lobby');
    if (!room) fail(list.length ? 'The game has already started' : 'No open table here, send /play');
    if (Date.now() - (called.get(m.chat.id) || 0) < 120e3) fail('Everybody was just called, wait two minutes');
    called.set(m.chat.id, Date.now()); if (called.size > 5000) called.clear();
    const who = db.regulars(m.chat.id).filter((u) => room.seatOf(u.uid) < 0).slice(0, 8).map((u) => `<a href="tg://user?id=${u.uid}">${esc(u.name)}</a>`);
    return sendTable(room, `\n\n<b>${esc(user.name)}</b> calls ${who.length ? who.join(', ') : 'everybody'}`);
  },
  skipturn(m, user) { const room = openHere(m.chat.id).find((r) => r.phase === 'play' && r.seatOf(user.uid) >= 0); if (!room) fail('You are not playing here'); room.skip(user.uid); },
  async close(m, user, arg) {
    let list = openHere(m.chat.id);
    const want = gameOf(arg) || arg.toLowerCase();
    if (want) list = list.filter((r) => r.game === want || r.code.toLowerCase() === want);
    let room = list.find((r) => r.host === user.uid) || list.find((r) => r.away && r.seatOf(user.uid) >= 0);
    if (!room && list.length && await isAdmin(m.chat.id, user.uid)) {
      if (list.length > 1) return reply(m, 'Which table should I close?', closeKeys(list));
      room = list[0];
    }
    if (!room) fail(list.length ? 'Only the host or a group admin can close the table' : 'No table is open here');
    room.close('This table was closed');
    return reply(m, 'The table is closed');
  },
};
Object.assign(commands, { begin: commands.start });
// Every game with its modes. Telegram takes 4096 characters a message, so it is more than one, about as long as each other.
export function modesText() {
  const list = Object.entries(GAMES).map(([g, G]) => `<b>${esc(TITLES[g])}</b>\n<blockquote>${Object.entries(G.modes).map(([k, x]) => `<b>${esc(x.name)}</b> ${esc(x.about)}\n<code>/${COMMAND[g] || g} ${k}</code>`).join('\n')}</blockquote>`), out = [''];
  const long = (t) => t.replace(/<[^>]+>/g, '').length, all = long(list.join('\n')), most = Math.min(3900, all / Math.ceil(all / 3600) + 200);
  for (const t of list) if (out.at(-1) && long(out.at(-1) + t) > most) out.push(t); else out[out.length - 1] += (out.at(-1) ? '\n' : '') + t;
  return out;
}

export async function command(name, arg, m) {
  if (!Object.hasOwn(commands, name)) return false;
  if (name === 'start' && !openHere(m.chat.id).some((r) => r.phase === 'lobby' && r.seatOf(m.from.id) >= 0)) return false; // then it is a hello
  try { await commands[name](m, db.login(m.from), arg); } catch (e) { if (e.constructor !== Error || /^[a-z]+[A-Z]\w*: /.test(e.message)) throw e; await note(m, e.message); }
  return true;
}
