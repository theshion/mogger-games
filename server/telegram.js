// The bot around the app: commands, group tables, inline sharing, profile pictures.
import fs from 'node:fs';
import path from 'node:path';
import { cfg, log, ROOT } from './config.js';
import * as db from './db.js';
import { Room, rooms, hooks } from './rooms.js';
import { GAMES, TITLES, COMMAND, gameOf } from './games/index.js';
import * as rank from './rank.js';
import * as podium from './podium.js';
import * as chat from './chat.js';
import * as town from './town.js';
import * as store from './store.js';
import * as seek from './seek.js';
import { headline, score } from './airtext.js';
import * as airchat from './airchat.js';
import * as night from '../public/js/hollowtext.js';
import * as show from '../public/js/lasttext.js';
import * as rounds from '../public/js/respawn/text.js';
import * as shoot from '../public/js/act/text.js';
import * as heist from '../public/js/gallery/text.js';
import * as quiet from '../public/js/quiet/text.js';

export const me = { id: 0, username: '', direct: false, inline: false };
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function api(method, body = {}, file) {
  const files = [file || []].flat(), opt = { method: 'POST', signal: AbortSignal.timeout(method === 'getUpdates' || files.length > 1 ? 65000 : 20000) };
  if (files.length) {
    opt.body = new FormData();
    for (const [k, v] of Object.entries(body)) opt.body.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
    for (const f of files) opt.body.set(f.field, new Blob([f.data || fs.readFileSync(f.path)]), f.name || path.basename(f.path)); // a picture from the disk, or one just drawn
  } else { opt.headers = { 'content-type': 'application/json' }; opt.body = JSON.stringify(body); }
  let r;
  try { r = await (await fetch(`${cfg.api}/bot${cfg.token}/${method}`, opt)).json(); } catch (e) { throw new Error(`${method}: ${e.name}`); } // never the address: it holds the token
  if (!r.ok) throw Object.assign(new Error(`${method}: ${r.description}`), { code: r.error_code, wait: r.parameters?.retry_after });
  return r.result;
}

export async function patient(...a) { // waits when Telegram says there were too many messages
  for (let i = 0; ; i++) try { return await api(...a); } catch (e) { if (i > 5 || (e.code && e.code !== 429)) throw e; await sleep(((e.wait || 2) + 1) * 1000); }
}

// A link that opens the app from any chat. Without a main Mini App set in BotFather it
// goes through the bot's private chat, which shows the button there.
export const link = (start) => (me.direct ? `https://t.me/${me.username}?startapp=${start}` : `https://t.me/${me.username}?start=${start}`);

const COMMANDS = [['play', 'Pick a game'], ['paw', 'Open a Paw Heist table'], ['deadair', 'Play Dead Air · Easy'], ['howto', 'Dead Air kaise khelein? Baaki: /howto zombie, /howto hide, /howto heist'], ['uno', 'Open an Uno table'], ['ludo', 'Open a Ludo table'], ['snakes', 'Open a Snakes & Ladders table'], ['mafia', 'Open a Mafia table'], ['join', 'Join a table, add its code for a certain one'], ['modes', 'All games and modes'], ['roles', 'Who is who in Mafia'], ['top', 'Leaderboard of this week'], ['rank', 'Your rank card, or as a reply somebody else\'s'], ['profile', 'Your level, coins and items'], ['store', 'Spend your coins'], ['help', 'How it works']];
const IN_GROUP = [...COMMANDS.slice(0, 9), ['begin', 'Start the game, for the host'], ['invite', 'Call people to the table'], ['skipturn', 'Skip a player who takes too long'], ['leave', 'Leave the table'], ['close', 'Close the table'], ...COMMANDS.slice(9)];
if (seek.on) { COMMANDS.splice(1, 0, ...seek.PRIVATE); IN_GROUP.splice(1, 0, ...seek.GROUP); }
const commandList = (list, scope) => ({ commands: list.map(([command, description]) => ({ command, description })), ...(scope ? { scope } : {}) });
for (const list of [COMMANDS, IN_GROUP]) list.splice(1, 0, ['last', 'Open Last Alive, a 3D survival show'], ['cutline', 'Open Cutline, a live 3D survival show'], ['hollow', 'Open a Hollow table, a night in a haunted hotel']);
for (const list of [COMMANDS, IN_GROUP]) list.splice(1, 0, ['zombie', 'Open Quiet Hours, sixty doors in a society full of zombies'], ['heist', 'Open Paint Job, thieves and security in a crowded museum'], ['hide', 'Open Act Natural, hide and seek where you turn into anything'], ['respawn', 'Open No Respawn, a 3D team shooter with one life a round']);
export const open = (text, start = '') => ({ text, web_app: { url: `${cfg.url}/${start ? `?start=${start}` : ''}` }, style: 'primary' });
const cover = (name) => path.join(ROOT, 'public', 'img', `${name}.jpg`);

export async function photo(chat, name, caption, keyboard, extra = {}) {
  const body = { chat_id: chat, caption, parse_mode: 'HTML', reply_markup: { inline_keyboard: keyboard }, ...extra };
  const known = db.kvGet(`file_${name}`), size = fs.statSync(cover(name)).size;
  if (known?.size === size) try { return await patient('sendPhoto', { ...body, photo: known.id }); } catch (e) { if (e.code !== 400) throw e; }
  const m = await patient('sendPhoto', body, { field: 'photo', path: cover(name) });
  db.kvSet(`file_${name}`, { id: m.photo.at(-1).file_id, size });
  return m;
}

export function tableText(room) {
  const names = room.seats.map((s) => (s.bot ? `${s.name} (computer)` : esc(s.name)));
  const head = `<b>${esc(TITLES[room.game])}</b> · ${room.G.modes[room.mode].name}`;
  if (room.game === 'cutline') {
    const runners = room.seats.filter(s => !s.bot).length;
    if (room.phase === 'end') return head + '\n\nWinner · Runner ' + String(room.g.winner + 1).padStart(2, '0') + ' · ' + room.g.total[room.g.winner] + ' points';
    if (room.phase === 'play') return head + '\n\nRound ' + (room.g.index + 1) + ' of ' + room.g.order.length + ' · ' + room.g.alive.filter(Boolean).length + ' in contention';
    return head + '\n\n' + runners + ' of 30 seats taken. The computer fills empty seats when the host starts.\n\nTable code <code>' + room.code + '</code>';
  }
  if (room.phase === 'end' && room.game === 'mafia' && room.chat) return `${head}\n\n${town.endText(room)}`;
  if (room.phase === 'end' && room.game === 'air') return `${head}\n\n<b>${headline(room.g)}</b>\n<blockquote>${names.map((n, s) => `<b>${n}</b>  ${score(room.g, s)}`).join('\n')}</blockquote>`;
  if (room.phase === 'end' && room.game === 'last') return `${head}\n\n<b>${esc(show.headline(room.g))}</b>\n${show.why(room.g)}\n<blockquote>${names.map((n, s) => `<b>${n}</b>  ${show.score(room.g, s)}`).join('\n')}</blockquote>`;
  if (room.game === 'act' && room.g && room.phase !== 'lobby') {
    const g = room.G.view(room.g, -1), list = (more) => `<blockquote>${names.map((n, s) => `<b>${n}</b>${more(s)}`).join('\n')}</blockquote>`;
    if (room.phase === 'end') return `${head}\n\n<b>${esc(shoot.headline(g))}</b>\n${esc(shoot.why(g))}\n${list((s) => `  ${shoot.score(g, s)}`)}`;
    return `${head}\n\n<b>Playing now</b> · ${shoot.now(g)}\n${list(() => '')}`;
  }
  if (room.game === 'respawn' && room.g && room.phase !== 'lobby') {
    const g = room.G.view(room.g, -1), list = (more) => `<blockquote>${names.map((n, s) => `<b>${n}</b>${more(s)}`).join('\n')}</blockquote>`;
    if (room.phase === 'end') return `${head}\n\n<b>${esc(rounds.headline(g))}</b>\n${esc(rounds.why(g))}\n${list((s) => `  ${rounds.score(g, s)}`)}`;
    return `${head}\n\n<b>Playing now</b> · ${rounds.now(g)}\n${list((s) => (g.K === 2 && !g.opts.duel ? ` · Team ${g.team[s] + 1}` : ''))}`;
  }
  if (room.game === 'gallery' && room.g && room.phase !== 'lobby') { // who steals stays a secret until the end
    const g = room.G.view(room.g, -1), list = (more) => `<blockquote>${names.map((n, s) => `<b>${n}</b>${more(s)}`).join('\n')}</blockquote>`;
    if (room.phase === 'end') return `${head}\n\n<b>${esc(heist.headline(g))}</b>\n${esc(heist.why(g))}\n${list((s) => `  ${heist.score(g, s)}`)}`;
    return `${head}\n\n<b>Playing now</b> · ${heist.now(g)}\n${list(() => '')}`;
  }
  if (room.game === 'quiet' && room.g && room.phase !== 'lobby') {
    const g = room.G.view(room.g, -1), list = (more) => `<blockquote>${names.map((n, s) => `<b>${n}</b>${more(s)}`).join('\n')}</blockquote>`;
    if (room.phase === 'end') return `${head}\n\n<b>${esc(quiet.headline(g))}</b>\n${esc(quiet.why(g))}\n${list((s) => `  ${quiet.score(g, s)}`)}`;
    return `${head}\n\n<b>Playing now</b> · ${quiet.now(g)}\n${list(() => '')}`;
  }
  if (room.phase === 'end' && room.game === 'hollow') return `${head}\n\n<b>${night.headline(room.g)}</b>\n${night.why(room.g)}\n<blockquote>${names.map((n, s) => `<b>${n}</b>  ${night.score(room.g, s)}`).join('\n')}</blockquote>`;
  if (room.phase === 'end') {
    const lines = room.result.map((r) => `<b>${r.place}</b>  ${r.seats.map((s) => names[s]).join(' + ')}`);
    return `${head}\n\n<b>${room.result[0].seats.map((s) => names[s]).join(' + ')} won</b>\n<blockquote>${lines.join('\n')}</blockquote>`;
  }
  if (room.game === 'air' && room.opts.easy && room.phase === 'lobby') {
    const need = room.G.modes.easy.least - names.length;
    const list = names.length ? '<blockquote>' + names.join(' · ') + '</blockquote>' : '';
    return [head, list, 'Sab Join dabao. ' + (need > 0 ? need + ' aur chahiye. Host Add computer bhi daba sakta hai.' : 'Host Start dabaye.'),
      '1 Ghost chhupa hai. Mic zaroori nahi. Kaise khelein? /howto', 'Table code <code>' + room.code + '</code>'].filter(Boolean).join('\n\n');
  }
  const side = (i) => (room.game === 'gallery' ? (room.seats[i].side ? 'Security' : 'Thief') : room.game === 'act' ? `${room.seats[i].side ? 'Seeks' : 'Hides'}${room.mode === 'last' || room.opts.keep ? '' : ' first'}` : `${room.opts.squad ? 'Squad' : 'Team'} ${room.seats[i].side + 1}`);
  const boss = room.host && room.seatOf(room.host) < 0 ? esc([...(db.user(room.host)?.name || 'The host')].slice(0, 24).join('')) : ''; // opened the table and is not here yet
  const who = names.length ? `<blockquote>${names.map((n, i) => `<b>${i + 1}</b>  ${n}${room.phase === 'lobby' && room.host && room.seats[i].uid === room.host ? ' · host' : ''}${room.cpu?.length > 1 ? ` · ${side(i)}` : ''}`).join('\n')}</blockquote>` : '<blockquote>Nobody yet, be the first</blockquote>';
  return room.phase === 'play' ? `${head}\n\n<b>Playing now</b>\n${who}` : `${head}\n\n<b>${names.length < room.cap ? 'Table is open' : 'Table is full'}</b> · ${names.length} of ${room.cap}\n${who}\n${room.game === 'mafia' && names.length < room.G.min ? `<i>${room.G.min - names.length} more to start, or add computer players</i>` : chat.inChat(room) ? `<i>${room.game === 'mafia' ? 'Your role comes by private message, the vote is here' : room.game === 'air' ? 'Go to the voice chat and tap Join. You play right here, or in the app for more kinds of rounds' : 'Play right here with cards, or in the app'}</i>` : `<i>${names.length < room.cap ? `Tap join, ${boss || 'the host'} starts the game` : `${boss || 'The host'} can start the game now`}${room.size > names.length ? `. ${room.size - names.length} ${room.size - names.length > 1 ? 'computer players fill' : 'computer player fills'} up` : ''}${room.random ? '. The game draws who hides and who seeks' : ''}</i>`}\n\nTable code: <code>${room.code}</code>`;
}
const tableKeys = (room) => (room.phase === 'lobby' && chat.inChat(room) ? chat.lobbyKeys(room) : room.phase === 'end' ? [[{ text: 'Play again', callback_data: `new:${room.game}:${room.mode}`, style: 'success' }]]
  : [[{ text: room.phase === 'play' ? 'Watch' : room.seats.length < room.cap ? 'Join the table' : 'Open the table', url: link(`r_${room.code}`), style: room.phase === 'play' ? undefined : 'primary' }], ...(room.phase === 'lobby' ? [[chat.inviteKey(room)]] : [])]);

// Post the table, or move it down to the newest message.
export async function sendTable(room, more = '', extra = {}) {
  const old = room.chat.msg;
  room.chat.msg = 0; room.chat.text = tableText(room) + more;
  const m = await photo(room.chat.id, room.game, room.chat.text, tableKeys(room), { ...(room.chat.topic ? { message_thread_id: room.chat.topic } : {}), ...extra });
  room.chat.msg = m.message_id; room.chat.sent = Date.now();
  if (old) api('deleteMessage', { chat_id: room.chat.id, message_id: old }).catch(() => {});
  hooks.changed(room); // somebody may have joined meanwhile
}
// A finished game: who won and how the board stands now, as the newest message, where everybody sees it. It stays, the message of the table goes.
async function result(room) {
  const c = room.chat, old = c.msg, text = podium.fit(tableText(room), podium.standing(room));
  c.done = true; c.msg = 0;
  await photo(c.id, room.game, text, [[{ text: 'Play again', callback_data: `new:${room.game}:${room.mode}`, style: 'success' }, podium.ranksKey(c.id)]], { disable_notification: true, ...(c.topic ? { message_thread_id: c.topic } : {}) });
  if (old) api('deleteMessage', { chat_id: c.id, message_id: old }).catch(() => {});
}
const POST_AGAIN = 30e3;
// A short note that leaves after a minute.
export async function hint(where, m, text) {
  const x = await api('sendMessage', { chat_id: where.id, text, ...(m ? { reply_parameters: { message_id: m.message_id, allow_sending_without_reply: true } } : {}), ...(m?.is_topic_message ? { message_thread_id: m.message_thread_id } : {}) });
  setTimeout(() => api('deleteMessage', { chat_id: where.id, message_id: x.message_id }).catch(() => {}), 60e3).unref();
}
async function joinFirst(room, where, user, m, extra) {
  let sits = room.seatOf(user.uid) >= 0;
  if (!sits && chat.inChat(room)) try { await chat.sit(room, user); sits = room.seatOf(user.uid) >= 0; } catch (e) { if (e.constructor !== Error) throw e; } // has to start the bot first, or plays elsewhere
  const over = sits && room.away && room.host !== user.uid;
  if (over) { room.host = user.uid; room.changed(); }
  const text = `${TITLES[room.game]} already has an open table here. ${over ? 'The host is away, so you are the host now' : sits ? 'You are in' : 'Tap Join'}.`;
  if (Date.now() - (room.chat.sent || 0) < POST_AGAIN) return hint(where, m, text);
  return sendTable(room, `\n\n<i>${esc(text)}</i>`, extra);
}
const tableHere = (id, game, phase) => [...rooms.values()].find((r) => r.chat?.id === id && r.game === game && r.phase === phase);
const taken = (game) => `${TITLES[game]} is being played here right now. Wait for the end, or pick another game.`;
async function openTable(where, game, mode, from, m) {
  rank.meetChat(where);
  if (!me.inline || !me.direct) await meet().catch(() => {}); // perhaps it was just switched on
  const user = db.login(from), extra = m ? { reply_parameters: { message_id: m.message_id, allow_sending_without_reply: true } } : {};
  const mine = [...rooms.values()].find((r) => r.chat?.id === where.id && r.phase === 'lobby' && r.host === user.uid && r.game === game && r.chat.msg);
  if (mine) { mine.seen(user.uid); if ((mode !== 'classic' || game === 'air') && mine.humans().length <= (GAMES[game].modes[mode].seats || 99)) mine.setMode(mode); return sendTable(mine, '', extra); }
  // A game runs only once in a group, here or in the app: whoever asks for a second table sits down at the open one.
  let first = tableHere(where.id, game, 'lobby');
  if (first?.stale) { first.close(); first = null; } // everybody has gone, start afresh
  if (tableHere(where.id, game, 'play')) return hint(where, m, taken(game));
  if (first && first.humans().length >= first.cap && first.seatOf(user.uid) < 0) return hint(where, m, `The ${TITLES[game]} table here is full. It has to start and end first, or pick another game.`);
  if (first) return joinFirst(first, where, user, m, extra);
  const room = new Room({ game, mode, chat: { id: where.id, sent: Date.now(), ...(where.title ? { title: where.title } : {}), ...(where.username ? { name: where.username } : {}), ...(m?.is_topic_message ? { topic: m.message_thread_id } : {}) }, host: user.uid });
  try { if (chat.inChat(room)) await chat.sit(room, user).catch((e) => { if (!e.url) throw e; }); await sendTable(room, '', extra); } catch (e) { room.close(); throw e; }
  if (game === 'uno') chat.makePack(user.uid);
}
async function meet() {
  const m = await api('getMe');
  Object.assign(me, { id: m.id, username: m.username, direct: !!m.has_main_web_app, all: !!m.can_read_all_group_messages, inline: !!m.supports_inline_queries });
}

// Keep the table message in the group up to date, at most once every three seconds.
const dirty = new Map();
hooks.changed = (room, ev) => {
  chat.follow(room, ev); town.follow(room, ev); airchat.follow(room, ev);
  const c = room.chat; if (!c) return;
  if (!room.closed && room.phase === 'end' && !c.done && room.standings !== undefined && !chat.telling(room) && room.seats.some((s) => s.uid && !s.left && !s.auto)) return result(room).catch((e) => log(e.message));
  if (!room.closed && room.phase === 'lobby' && c.done) { c.done = false; return sendTable(room).catch((e) => log(e.message)); }
  if (!c.msg || dirty.has(room.code)) return;
  dirty.set(room.code, setTimeout(async () => {
    dirty.delete(room.code); if (!room.chat.msg) return;
    const text = room.closed && room.phase !== 'end' ? `<b>${esc(TITLES[room.game])}</b>\n\nThis table is closed` : tableText(room);
    if (text === room.chat.text) return;
    room.chat.text = text;
    const keys = room.closed ? [[{ text: 'New table', callback_data: `new:${room.game}:${room.mode}`, style: 'success' }]] : tableKeys(room);
    try { await api('editMessageCaption', { chat_id: room.chat.id, message_id: room.chat.msg, caption: text, parse_mode: 'HTML', reply_markup: { inline_keyboard: keys } }); } catch (e) { if (!/not modified/.test(e.message)) log(e.message); }
  }, 3000));
};

const HOME_TEXT = '<b>Mogger Games</b>\n\nPaw Heist, Dead Air, Uno, Ludo, Snakes & Ladders and Mafia with your friends, live, right here in Telegram.\n\n<blockquote><b>In a group:</b> Send /play and pick a game\n<b>With friends:</b> Share your table link\n<b>Alone:</b> Quick match or the computer</blockquote>'.replace('Snakes & ', 'Snakes &amp; ');
const GROUP_TEXT = '<b>Mogger Games</b>\n\n<blockquote>/play Pick a game\n/join Join the table\n/begin Start the game\n/new WordSeek, guess the hidden word\n/invite Call people to the table\n/modes All games and modes\n/top Leaderboard of this group\n/rank Your rank card</blockquote>\n\nDead Air, Uno and Mafia run right here in the chat and in the app. Paw Heist (/paw), Ludo and Snakes &amp; Ladders open in the app. Dead Air samjho /howto · Khelo /deadair easy. Hide and seek samjho /howto hide · Khelo /hide. Museum ki chori samjho /howto heist · Khelo /heist. Zombie wala game samjho /howto zombie · Khelo /zombie';
const HIDE_TEXT = ['<b>Act Natural · Chhupo ya dhundho</b>',
  'Raat ka film set. Kuch log cheezein ban kar chhupte hain, baaki air gun lekar unhe dhundhte hain.',
  '<b>Kaun kya banega</b> · Har round ke shuru mein game khud randomly chunta hai aur bada likh kar batata hai: You are a hider ya You are a seeker. Khud chunna ho toh host lobby mein We choose dabaye.',
  '<b>Chhupna</b> · 30 second milte hain. Kisi bhi cheez par nishana rakho aur bada button dabao, tum bilkul waisi hi cheez ban jaoge. Jahan wo cheez sahi lage, wahan ruk jao.',
  '<b>Points</b> · Har second ke points milte hain. Badi cheez bano ya crew paas ho toh zyada. Kabhi pakde na gaye toh 60 extra.',
  '<b>Seeti</b> · Lagbhag har 30 second mein sabki seeti khud bajti hai, aur crew us taraf aati hai.',
  '<b>Crew</b> · Jo cheez galat jagah khadi lage us par fire karo. Cheez udd jaati hai, aur agar wo koi player tha toh wo pakda gaya aur crew mein aa jata hai. 6 shots hain, har 4 second mein ek wapas aata hai. Soch kar chalao.',
  '<b>Band jagah</b> · Map ki jagahein ek ek karke band hoti hain. 20 second pehle pata chalta hai, tab tak nikal jao.',
  'Khelo /hide · Akele bhi chalega, khaali seats computer bhar deta hai.'].join('\n\n');
const HEIST_TEXT = ['<b>Paint Job · Chori karo ya pakdo</b>',
  'Ek museum aur sau visitors. Chor unhi ke beech ghoomte hain, asli painting nikaal kar apni banayi nakli taang dete hain. Security ko unhe bheed mein dhundhna hai.',
  '<b>Kaun kya banega</b> · Game khud randomly chunta hai aur bada likh kar batata hai. Khud chunna ho toh host lobby mein We choose dabaye.',
  '<b>Chor</b> · Drawers aur lockers mein camera, paints, knife, tape aur khaali canvas dhundho. Painting ki photo lo, haath se nakli banao, asli kaato, nakli taango, roll uthao aur van tak bhaago. Agla step screen par likha rehta hai.',
  '<b>Nakli painting</b> · Photo se kam se kam 60% milni chahiye, number screen par dikhta hai. Washroom ka band stall banane ke liye sabse shaant jagah hai. Kaatne ke baad nakli turant taango: khaali frame 14 second mein alarm bajata hai, aur security ko asli painting deewar ke paar bhi dikhti hai.',
  '<b>Pakde mat jao</b> · Aaram se chalo aur paintings dekho, jaise visitor. Bhaagne ki awaaz jaati hai, aur koi visitor tumhe kaat-te dekh le toh security ko bulata hai.',
  '<b>Security</b> · Jo visitor jaisa na lage use pakdo aur security room ke yellow ring tak le jao. Galat aadmi pakda toh ek strike lagti hai aur poora hall panic karta hai. Van security ko nahi dikhti.',
  '<b>Jail</b> · Puzzle solve karo aur vent se nikal jao, ya koi dost keycard se gate khol de. Keycard guard ki jeb se, uske peeche jaakar.',
  '<b>Jeet</b> · Kaafi paintings van mein, ya security ke strikes khatam, toh chor jeete. Time khatam, ya saare chor jail mein, toh security jeeti.',
  'Khelo /heist · Akele bhi chalega, khaali seats computer bhar deta hai.'].join('\n\n');
const QUIET_TEXT = ['<b>Quiet Hours · Zombie society</b>',
  'Raat ke 11 baje ke baad is society ke padosi insaan nahi rehte. Sab basement se shuru karte hain, 60 darwaze paar karke chhat tak jaana hai, wahan helicopter aata hai.',
  '<b>Darwaze</b> · Paas jao, khud khulta hai. Lock ho toh drawers mein key ya fuse dhundho, deewar ke number jodo, valve band karo ya lever kheecho. Agla step upar likha rehta hai. Har raat building nayi banti hai.',
  '<b>Suno</b> · Wo dikhne se pehle sunai dete hain. Watchman ki seeti, delivery ka order, aunty ki badbad. Society ka group chat bhi bata deta hai ki kaun aa raha hai.',
  '<b>Chhupo</b> · Almari, bed ke neeche, parde ke peeche, table ke neeche. Andar jaate hue koi dekhe nahi. 14 second baad khaansi aa jaati hai, usse pehle nikal aao.',
  '<b>Awaaz</b> · Bhaagne ki awaaz darwaze ke paar jaati hai. Jhuk kar chalo toh kuch nahi. Patakha phenko toh sab udhar dekhte hain.',
  '<b>Torch</b> · Battery se chalti hai, seedhiyon par charge hoti hai. Chhat par isi se unhe door rakhna hai.',
  '<b>Gir gaye</b> · 45 second tak koi dost utha sakta hai. Out ho gaye toh dusron ko dekho, agli seedhi par phir jaag jaoge. Sab gir gaye toh pichhli seedhi se phir se, raat mein do baar.',
  '<b>Modes</b> · The climb (60 darwaze), Short climb (30 darwaze), Last one human (tum mein se ek zombie ban jaata hai) aur Endless (building khatam hi nahi hoti, group ka record todo).',
  'Khelo /zombie · Akele bhi chalega, khaali seats computer bhar deta hai. Headphones laga ke khelna.'].join('\n\n');
const pickKeys = [['paw', 'air'], ['uno', 'ludo'], ['snakes', 'mafia']].map((row) => row.map((g) => ({ text: g === 'snakes' ? 'Snakes' : TITLES[g], callback_data: g === 'air' ? 'new:air:easy' : `new:${g}:classic`, style: 'primary' })));

pickKeys.unshift([{ text: 'Hollow', callback_data: 'new:hollow:classic', style: 'primary' }]);
pickKeys.unshift([{ text: 'Last Alive', callback_data: 'new:last:classic', style: 'primary' }]);
pickKeys.splice(1, 0, [{ text: 'Cutline', callback_data: 'new:cutline:classic', style: 'primary' }]);
pickKeys.unshift([{ text: 'Act Natural', callback_data: 'new:act:classic', style: 'primary' }, { text: 'No Respawn', callback_data: 'new:respawn:classic', style: 'primary' }]);
pickKeys.unshift([{ text: 'Paint Job', callback_data: 'new:gallery:classic', style: 'primary' }]);
pickKeys.unshift([{ text: 'Quiet Hours · Zombies', callback_data: 'new:quiet:classic', style: 'primary' }]);
if (seek.on) pickKeys.splice(1, 0, [{ text: 'WordSeek · Guess the word', callback_data: 'w:new', style: 'primary' }]);
const withHollow = (text) => text.replace('Dead Air, Uno, Ludo', 'Quiet Hours, Paint Job, Act Natural, No Respawn, Last Alive, Cutline, Hollow, Dead Air, Uno, Ludo').replace(/ open in the app\./, ' and Hollow open in the app.').replace(/Ludo and Snakes &amp; Ladders and Hollow/, 'Quiet Hours, Paint Job, Act Natural, No Respawn, Last Alive, Cutline, Hollow, Ludo and Snakes &amp; Ladders');

// A voice chat has just started. In a group that plays already, once a night at most; the message leaves after a minute.
async function nightcall(m) {
  const key = `call:${m.chat.id}`;
  if (Date.now() - (db.kvGet(key) || 0) < 20 * 3600e3 || !rank.board({ span: 'all', chat: m.chat.id }).length || [...rooms.values()].some((r) => r.chat?.id === m.chat.id && r.phase !== 'end')) return;
  db.kvSet(key, Date.now());
  const x = await photo(m.chat.id, 'air', '<b>Dead Air · Easy</b>\n3 round, 1 Ghost. Mic zaroori nahi. Kaise khelein? /howto', [[{ text: 'Open a table', callback_data: 'new:air:easy', style: 'primary' }]], { disable_notification: true, ...(m.is_topic_message ? { message_thread_id: m.message_thread_id } : {}) });
  setTimeout(() => api('deleteMessage', { chat_id: m.chat.id, message_id: x.message_id }).catch(() => {}), 60e3).unref();
}

export const pick = (where, m) => photo(where.id, 'home', '<b>What are we playing?</b>\nPick a game and I open a table', pickKeys, m?.is_topic_message ? { message_thread_id: m.message_thread_id } : {});

async function onMessage(m) {
  if (m.via_bot?.id === me.id) return m.from && m.chat.type !== 'private' ? chat.played(m) : undefined;
  if (m.successful_payment) return store.paid(m);
  if (m.migrate_to_chat_id) { rank.moveChat(m.chat.id, m.migrate_to_chat_id); for (const r of rooms.values()) if (r.chat?.id === m.chat.id) Object.assign(r.chat, { id: m.migrate_to_chat_id, msg: 0 }); return; } // the group got a new number
  if (m.new_chat_title && rank.chatOf(m.chat.id)) return rank.meetChat({ ...m.chat, title: m.new_chat_title });
  if (m.video_chat_started && m.chat.type !== 'private') return nightcall(m);
  if (m.from && m.chat.type !== 'private' && (town.hush(m) || airchat.heard(m))) return;
  if (seek.take(m)) return;
  if (m.from && m.chat.type === 'private' && m.text && m.text[0] !== '/') return town.heard(m);
  const text = m.text || '', cmd = text.match(/^\/([a-z]+)(?:@(\w+))?(?:\s+(\S+))?/i);
  if (!cmd || (cmd[2] && cmd[2].toLowerCase() !== me.username.toLowerCase()) || !m.from || m.from.is_bot) return;
  let name = cmd[1].toLowerCase(), arg = cmd[3] || '';
  const dm = m.chat.type === 'private'; if (!dm) rank.meetChat(m.chat);
  const named = gameOf(text.replace(/^\S+\s*/, '')) || gameOf(arg); if (name === 'play' && named) { name = named; arg = ''; }
  if (Object.values(COMMAND).includes(name)) name = gameOf(name);
  if (name === 'howto' || (['air', 'act', 'gallery', 'quiet'].includes(name) && /^(help|howto)$/i.test(arg))) {
    const what = name === 'howto' ? named : name, hide = what === 'act';
    const big = { gallery: [HEIST_TEXT, 'Paint Job'], quiet: [QUIET_TEXT, 'Quiet Hours'] }[what];
    if (big) return api('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text: big[0], reply_markup: { inline_keyboard: [[dm ? open(big[1], `o_${what}`) : { text: 'Table kholo', callback_data: `new:${what}:classic`, style: 'primary' }]] }, ...(m.is_topic_message ? { message_thread_id: m.message_thread_id } : {}) });
    const button = dm ? (hide ? open('Act Natural', 'o_act') : open('Dead Air', 'o_air')) : hide ? { text: 'Table kholo', callback_data: 'new:act:classic', style: 'primary' } : { text: 'Easy khelo', callback_data: 'new:air:easy', style: 'primary' };
    return api('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text: hide ? HIDE_TEXT : airchat.guide(),
      reply_markup: { inline_keyboard: [[button]] }, ...(m.is_topic_message ? { message_thread_id: m.message_thread_id } : {}) });
  }
  if (name === 'air' && !arg) arg = 'easy';
  if (name === 'modes') { for (const text of chat.modesText()) await api('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text, ...(m.is_topic_message ? { message_thread_id: m.message_thread_id } : {}) }); return; }
  if (['top', 'leaderboard', 'ranks'].includes(name)) return podium.top(m, arg);
  if (name === 'rank') return podium.card(m);
  if (name === 'roles') return api('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text: town.rolesText() });
  if (name === 'profile' || name === 'store') {
    if (dm) return store.show(m.chat.id, name === 'store' ? 'home' : 'me', db.login(m.from));
    return api('sendMessage', { chat_id: m.chat.id, text: name === 'store' ? 'The store is in our private chat' : 'Your profile is in our private chat', reply_parameters: { message_id: m.message_id, allow_sending_without_reply: true }, reply_markup: { inline_keyboard: [[{ text: name === 'store' ? 'Open the store' : 'Open my profile', url: town.botLink(name), style: 'primary' }]] } });
  }
  if (chat.isOwner(m.from.id) && await chat.ownerCommand(name, arg, m)) return;
  if (dm) {
    chat.makePack(m.from.id);
    if (await store.command(name, text.replace(/^\S+\s*/, '').trim(), m) !== false) return;
    if (name === 'start') {
      if (arg.startsWith('m_')) return town.sitDown(m, arg.slice(2));
      if (arg === 'store' || arg === 'profile') return store.show(m.chat.id, arg === 'store' ? 'home' : 'me', db.login(m.from));
      if (arg === 'act' && town.again(m.from.id)) return;
    }
    if (name === 'join') {
      const code = arg.toUpperCase().replace(/[^A-Z0-9]/g, ''), room = rooms.get(code);
      return api('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', ...(room ? { text: `<b>${esc(TITLES[room.game])}</b> · table ${room.code}\nTap to sit down`, reply_markup: { inline_keyboard: [[open('Join the table', `r_${code}`)]] } } : { text: code ? 'No table with that code' : 'Send the code too, like <code>/join ABCDE</code>' }) });
    }
    const known = /^(r|g_[a-z]+)_[A-Z0-9]{4,12}$/.test(arg);
    if (name === 'start' && /^(b_([0-9a-f]{12}|all)|p_[\w-]{12})$/.test(arg)) return api('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text: arg[0] === 'p' ? '<b>Ready for a duel?</b>\nTap to see their card and challenge them' : '<b>The ranks</b>\nTap to see the whole board', reply_markup: { inline_keyboard: [[open(arg[0] === 'p' ? 'Open the card' : 'Open the ranks', arg)]] } });
    if (name === 'start' && known) return api('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text: '<b>Your table is ready</b>\nTap to sit down', reply_markup: { inline_keyboard: [[open('Join the table', arg)]] } });
    if (GAMES[name]) return photo(m.chat.id, name, `<b>${esc(TITLES[name])}</b>\nPick a mode and play`, [[open('Play', `o_${name}`)]]);
    if (['start', 'help', 'play'].includes(name)) return photo(m.chat.id, 'home', withHollow(HOME_TEXT), [[open('Play')], [{ text: 'Profile', callback_data: 's:open:me' }, { text: 'Store', callback_data: 's:open:home' }], ...(seek.on ? [[{ text: 'WordSeek', callback_data: 'w:new' }, { text: 'Word of the day', callback_data: 'w:daily' }]] : []), [{ text: 'Ranks', callback_data: 'r:top' }], [{ text: 'Add to a group', url: `https://t.me/${me.username}?startgroup=true` }]]);
    return;
  }
  if (Object.hasOwn(GAMES, name)) return openTable(m.chat, name, Object.hasOwn(GAMES[name].modes, arg.toLowerCase()) ? arg.toLowerCase() : 'classic', m.from, m);
  if (name === 'play' && arg && !cmd[2]) return; // "/play some song" is for a music bot
  if (await chat.command(name, arg, m)) return;
  const topic = m.is_topic_message ? { message_thread_id: m.message_thread_id } : {};
  if (name === 'play') return pick(m.chat, m);
  if (['help', 'start'].includes(name)) return photo(m.chat.id, 'home', withHollow(GROUP_TEXT), pickKeys, topic);
}

// The first time only, and only what the owner has left empty: bio, description and picture.
const BIO = 'Paw Heist, Dead Air, Uno, Ludo, Snakes & Ladders and Mafia with friends. Live in Telegram.';
const ABOUT = 'Paw Heist, Dead Air, Uno, Ludo, Snakes & Ladders and Mafia, live with your friends.\n\n• 27 modes, 2 to 16 players\n• Quick match, private tables or the computer\n• XP, levels and weekly ranks\n• Works in groups: /paw, /deadair, /uno, /ludo, /snakes, /mafia\n\nPress Start to play';
async function dressUp(id) {
  if (db.kvGet('dressed')) return;
  const empty = async (get, field) => !(await api(get))[field];
  if (await empty('getMyShortDescription', 'short_description')) await api('setMyShortDescription', { short_description: BIO });
  if (await empty('getMyDescription', 'description')) await api('setMyDescription', { description: ABOUT });
  if (!(await api('getUserProfilePhotos', { user_id: id, limit: 1 })).total_count) await api('setMyProfilePhoto', { photo: { type: 'static', photo: 'attach://picture' } }, { field: 'picture', path: cover('bot') });
  db.kvSet('dressed', true);
}

const taps = new Map();
async function onCallback(q) {
  const old = /^t:again:(\w+?)(?::(\w+))?$/.exec(q.data || '');
  if (seek.tap(q)) return;
  if (q.data?.startsWith('m:')) return town.tap(q);
  if (q.data?.startsWith('x:')) return chat.closeTap(q);
  if (q.data?.startsWith('a:')) return airchat.tap(q);
  if (q.data?.startsWith('r:')) return podium.tap(q);
  if (q.data?.startsWith('s:open:')) { api('answerCallbackQuery', { callback_query_id: q.id }).catch(() => {}); return store.show(q.message.chat.id, q.data === 's:open:me' ? 'me' : 'home', db.login(q.from)); }
  if (q.data?.startsWith('s:')) return store.tap(q);
  if (old && !rooms.has(old[1])) q.data = `new:${old[2] || 'uno'}:classic`; // that table is long gone
  else if (q.data?.startsWith('t:')) return chat.tap(q);
  const [, game, mode] = (q.data || '').match(/^new:(\w+):(\w+)$/) || [];
  if (!game || !Object.hasOwn(GAMES, game) || !q.message) return api('answerCallbackQuery', { callback_query_id: q.id });
  const key = q.message.chat.id;
  if (tableHere(key, game, 'play')) return api('answerCallbackQuery', { callback_query_id: q.id, text: taken(game), show_alert: true });
  if (Date.now() - (taps.get(key) || 0) < 5000) return api('answerCallbackQuery', { callback_query_id: q.id, text: 'A table was just opened' });
  taps.set(key, Date.now()); if (taps.size > 5000) taps.clear();
  await api('answerCallbackQuery', { callback_query_id: q.id, text: tableHere(key, game, 'lobby') ? 'There is an open table already' : 'Table opened' });
  await openTable(q.message.chat, game, mode, q.from);
}

// Added to a group: say hello, and give the group its own command list right away.
async function onMember(u) {
  const now = u.new_chat_member?.status, was = u.old_chat_member?.status; seek.member(u);
  if (!/group$/.test(u.chat.type) || !['member', 'administrator'].includes(now)) return;
  rank.meetChat(u.chat);
  await api('setMyCommands', commandList(IN_GROUP, { type: 'chat', chat_id: u.chat.id })).catch((e) => log(e.message));
  if (['left', 'kicked', undefined].includes(was)) await photo(u.chat.id, 'home', withHollow(GROUP_TEXT), pickKeys);
}

const shared = new Map(); // tables that were offered in a chat: who opened them
export const sharedBy = (code) => shared.get(code) || null;
const share = (code, from) => { if (from) { db.login(from); shared.set(code, from.id); if (shared.size > 6000) for (const k of [...shared.keys()].slice(0, 2000)) shared.delete(k); } return code; };
const onInline = (q) => api('answerInlineQuery', {
  inline_query_id: q.id, cache_time: 0, is_personal: true,
  results: seek.shared(q) || chat.cards(q) || Object.keys(GAMES).map((g) => {
    const code = share(Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join(''), q.from);
    return { type: 'article', id: code, title: TITLES[g], description: 'Open a table in this chat', thumbnail_url: `${cfg.url}/img/${g}-t.jpg`,
      input_message_content: { message_text: `<b>${esc(TITLES[g])}</b>\nA table is open, come and play`, parse_mode: 'HTML' }, reply_markup: { inline_keyboard: [[{ text: 'Join the table', url: link(`g_${g}_${code}`), style: 'primary' }]] } };
  }),
});

// ------------------------------------------------------------ profile pictures
const AVA_AGE = 24 * 3600e3, busy = new Map();
export async function avatar(key, big = false) { // big: for the hall and the pictures of the ranks
  const u = db.byKey(key), id = key + (big ? '-b' : '');
  if (!u) return null;
  const file = path.join(cfg.data, 'ava', `${id}.jpg`), none = `${file}.none`;
  const fresh = (f) => { try { return Date.now() - fs.statSync(f).mtimeMs < AVA_AGE; } catch { return false; } };
  if (fresh(file)) return file;
  if (fresh(none)) return fs.existsSync(file) ? file : null;
  if (!busy.has(id)) busy.set(id, fetchAvatar(u, file, none, big ? 600 : 160).finally(() => busy.delete(id)));
  await busy.get(id);
  return fs.existsSync(file) ? file : null;
}
async function fetchAvatar(u, file, none, want) {
  const get = async (url) => {
    const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
    const b = Buffer.from(await r.arrayBuffer());
    if (!r.ok || b.length > 2e6 || b[0] !== 0xff || b[1] !== 0xd8) throw new Error('not a jpeg');
    fs.writeFileSync(file, b);
  };
  if (cfg.token) try {
    const p = await api('getUserProfilePhotos', { user_id: u.uid, limit: 1 });
    if (p.photos[0]) {
      const size = p.photos[0].find((s) => s.width >= want) || p.photos[0].at(-1), f = await api('getFile', { file_id: size.file_id });
      return await get(`${cfg.api}/file/bot${cfg.token}/${f.file_path}`);
    }
  } catch { /* try the address from the login */ }
  try { if (/^https:\/\/(t\.me|[a-z0-9-]+\.(telesco\.pe|telegram-cdn\.org))\//.test(u.photo || '')) return await get(u.photo); } catch { /* no picture */ }
  fs.writeFileSync(none, '');
}

export async function run() {
  if (!cfg.token) return log('No BOT_TOKEN: the bot is off');
  for (let wait = 3; ; wait = Math.min(wait * 2, 60)) {
    try { await meet(); break; } catch (e) {
      if (e.code === 401 || e.code === 404) return log('Telegram does not know this BOT_TOKEN. Check it in .env');
      log(e.message); await sleep(wait * 1000);
    }
  }
  seek.serve();
  log(`Bot @${me.username} is on.`, me.direct ? 'Links open the app directly.' : 'Tip: set the main Mini App in BotFather so links open the app directly.', me.inline ? '' : 'Tip: turn on Inline Mode in BotFather to play Uno in group chats.');
  const setup = [['setMyCommands', commandList(COMMANDS)], ['setMyCommands', commandList(COMMANDS, { type: 'all_private_chats' })], ['setMyCommands', commandList(IN_GROUP, { type: 'all_group_chats' })], ['setMyCommands', commandList(IN_GROUP, { type: 'all_chat_administrators' })]];
  if (cfg.url) setup.push(['setChatMenuButton', { menu_button: { type: 'web_app', text: 'Play', web_app: { url: `${cfg.url}/` } } }]);
  for (const [k, v] of setup) await api(k, v).catch((e) => log(e.message));
  await dressUp(me.id).catch((e) => log(e.message));
  if (me.inline) chat.makePack(); // look for the card stickers
  setInterval(() => meet().catch(() => {}), 10 * 60e3).unref();
  podium.run();
  const on = { message: onMessage, callback_query: onCallback, inline_query: onInline, my_chat_member: onMember, pre_checkout_query: store.checkout };
  for (let offset = 0; ;) {
    try {
      const list = await api('getUpdates', { offset, timeout: 50, allowed_updates: Object.keys(on) });
      for (const u of list) {
        offset = u.update_id + 1;
        for (const k in on) if (u[k]) on[k](u[k]).catch?.((e) => log(e.message));
      }
    } catch (e) { log(e.message); await sleep((e.wait || 3) * 1000); }
  }
}
