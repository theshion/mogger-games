// WordSeek, the word game by Binamra Lamsal (MIT License), runs as it is in a container of its own, from the folder wordseek.
// Telegram hands the updates of a bot to one program only. So this file stands between the two: it gives WordSeek the
// messages and buttons that are for it, in the shape of the Bot API, and passes everything WordSeek does on to Telegram.
import http from 'node:http';
import { cfg, log } from './config.js';
import { me, api, hint } from './telegram.js';

export const on = !!cfg.wordKey; // the key is made by games.sh. Without it there is no word game
const PLAY = /^\/(new[456]?|end|leaderboard|score|myscore|daily|pausedaily|seekauth|setgametopic|unsetgametopic|allowonlylen|recreatetopic|wordseek)(?:@(\w+))?(?=\s|$)/i;
const BOSS = /^\/(ban|unban|transfer|broadcast|captcha|stats)(?=\s|$)/i; // for the owner, in the private chat
const WORD = /^[a-z]{4,6}$/i, TAP = /^(wh:|leaderboard |score|vote_end |help_|captcha_)/;
// What WordSeek must not do to a bot that it shares: change the menu or the webhook, or leave a group where it may not write.
const NOT = new Set(['deletewebhook', 'setwebhook', 'setmycommands', 'deletemycommands', 'setchatmenubutton', 'leavechat', 'logout', 'close']);
const MOST = 500, OLD = 120e3; // updates that wait for WordSeek, and how long they are worth anything (ms)

let n = Date.now(), list = [], waiting = null, seen = 0; // the numbers of the updates go up over a restart as well
const awake = () => !!waiting || Date.now() - seen < 20e3;
function give(u) { list.push({ at: Date.now(), u: { update_id: ++n, ...u } }); if (list.length > MOST) list.shift(); waiting?.(); }
// A reply in a normal group carries the number of its thread, and WordSeek would take it for a topic of a forum.
const flat = (m) => { if (!m || m.is_topic_message) return m; const { message_thread_id, ...rest } = m; return rest; };
const order = (m, from, text) => ({ message_id: m.message_id, date: Math.floor(Date.now() / 1000), chat: m.chat, from, text, entities: [{ type: 'bot_command', offset: 0, length: text.split(' ')[0].length }], ...(m.is_topic_message ? { is_topic_message: true, message_thread_id: m.message_thread_id } : {}) });

const reads = new Map();
async function deaf(m) { // in a group the bot sees what people write only as an admin, or with its privacy mode off
  if (me.all || m.chat.type === 'private' || Date.now() - (reads.get(m.chat.id) || 0) < 3600e3) return;
  const x = await api('getChatMember', { chat_id: m.chat.id, user_id: me.id }).catch(() => null);
  if (!x || x.status === 'administrator') return x && reads.set(m.chat.id, Date.now());
  await api('sendMessage', { chat_id: m.chat.id, text: 'I can\'t read this chat yet. Make me an admin, or write your word as a reply to my message', ...(m.is_topic_message ? { message_thread_id: m.message_thread_id } : {}) });
}
const STARTS = 'WordSeek is just starting. Try again in a minute';

// Every message comes by here. True if it was a command for WordSeek and nobody else has to look at it.
export function take(m) {
  if (!on) return false;
  const text = m.text || '', dm = m.chat.type === 'private';
  if (m.forum_topic_edited || WORD.test(text)) { if (awake()) give({ message: flat(m) }); return false; }
  if (/^\/howto(@\w+)?\s+(word|wordseek|seek)\b/i.test(text)) { howto(m).catch((e) => log(e.message)); return true; }
  const c = PLAY.exec(text) || (dm && m.from?.id === cfg.owner && BOSS.exec(text)); if (!c) return false;
  if (c[2] && c[2].toLowerCase() !== me.username.toLowerCase()) return true;
  if (!awake()) { hint(m.chat, m, STARTS).catch((e) => log(e.message)); return true; }
  const name = c[1].toLowerCase(); // the phone may have written a capital letter
  give({ message: name === 'wordseek' ? order(m, m.from, '/help') : flat({ ...m, text: `/${name}${text.slice(1 + name.length)}` }) });
  if (/^new/.test(name)) deaf(m).catch((e) => log(e.message));
  return true;
}
// The same for the buttons. Ours start with w:, they stand for a command.
export function tap(q) {
  if (!on || !q.message) return false;
  const d = q.data || '', mine = /^w:(new[456]?|daily|help|leaderboard)$/.exec(d); if (!mine && !TAP.test(d)) return false;
  const say = (text) => api('answerCallbackQuery', { callback_query_id: q.id, ...(text ? { text, show_alert: true } : {}) }).catch(() => {});
  if (!awake()) { say(STARTS); return true; }
  if (!mine) { give({ callback_query: { ...q, message: flat(q.message) } }); return true; }
  say(); const m = order(q.message, q.from, `/${mine[1]}`); give({ message: m });
  if (/^new/.test(mine[1])) deaf(m).catch((e) => log(e.message));
  return true;
}
export const member = (u) => { if (on && ['left', 'kicked'].includes(u.new_chat_member?.status)) give({ my_chat_member: u }); }; // it forgets the group
// "Share" under the word of the day writes the result behind the name of the bot, so it arrives as an inline query.
export const shared = (q) => (on && /^WordSeek \d+ \d\/6/.test(q.query) ? [{ type: 'article', id: 'word', title: 'Share your result', description: q.query.split('\n')[0], input_message_content: { message_text: q.query } }] : null);

// ------------------------------------------------------------ menus and the guide
export const PRIVATE = [['new', 'WordSeek: guess the hidden word, 5 letters'], ['new4', 'WordSeek with 4 letters'], ['new6', 'WordSeek with 6 letters'], ['daily', 'WordSeek word of the day'], ['end', 'End the word game'], ['leaderboard', 'WordSeek leaderboard'], ['score', 'Your WordSeek points'], ['wordseek', 'WordSeek help']];
export const GROUP = PRIVATE.filter(([c]) => c !== 'daily');
const HOWTO = ['<b>WordSeek · Chhupa hua word pakdo</b>',
  'Bot ek English word chhupata hai. Sab log chat mein words likhte hain, aur har guess ke baad uske letters rangeen buttons ban jaate hain.',
  '<b>Shuru karo</b> · /new (5 letters), /new4 ya /new6. Phir bas ek word likho, message mein aur kuch nahi.',
  '<b>Green</b> · Letter sahi hai aur sahi jagah par hai.',
  '<b>Bina rang</b> · Letter word mein hai, par kisi aur jagah.',
  '<b>Red</b> · Ye letter word mein hai hi nahi.',
  '<b>Points</b> · Jo sabse pehle word pakde, points uske: 30, aur har galat guess ke saath ek kam. Kul 30 guesses milte hain.',
  '<b>Khatam karna</b> · /end. Jisne shuru kiya ya admin turant khatam kar sakta hai, warna 3 vote chahiye.',
  '<b>Ranking</b> · /leaderboard par group aur sabki ranking: aaj, is week, month, year, all time. Apne points: /score',
  '<b>Roz ka word</b> · Meri private chat mein /daily bhejo. Roz ek word, 6 tries, aur streak banti hai. Naya word subah 6 baje.'].join('\n\n');
export const howto = (m) => api('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text: HOWTO, reply_markup: { inline_keyboard: [[{ text: 'Khelo', callback_data: 'w:new', style: 'primary' }, { text: 'All commands', callback_data: 'w:help' }]] }, ...(m.is_topic_message ? { message_thread_id: m.message_thread_id } : {}) });

// ------------------------------------------------------------ the Bot API as WordSeek sees it
function updates(b, res, say) {
  list = list.filter((x) => x.u.update_id >= (b.offset || 0)); // the older ones have arrived
  seen = Date.now(); waiting?.(); // only one waits at a time
  let t; const end = () => { if (waiting !== end) return; clearTimeout(t); waiting = null; seen = Date.now(); list = list.filter((x) => x.at > Date.now() - OLD); say(list.slice(0, b.limit || 100).map((x) => x.u)); };
  waiting = end; t = setTimeout(end, Math.min(50, b.timeout || 0) * 1000);
  res.on('close', () => { if (waiting === end) { clearTimeout(t); waiting = null; } });
  if (list.length) end();
}
export function serve() {
  if (!on) return null;
  const server = http.createServer(async (req, res) => {
    const out = (code, body) => { if (res.destroyed) return; res.writeHead(code, { 'content-type': 'application/json' }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };
    try {
      const [, key, method] = /^\/bot([\w-]+)\/(\w+)$/.exec(req.url.split('?')[0]) || [], parts = []; let size = 0;
      if (key !== cfg.wordKey) return out(401, { ok: false, error_code: 401, description: 'Unauthorized' });
      for await (const c of req) { size += c.length; if (size > 50e6) return req.destroy(); parts.push(c); }
      const body = Buffer.concat(parts), type = req.headers['content-type'] || 'application/json', name = method.toLowerCase();
      if (name === 'getupdates') return updates(size ? JSON.parse(body) : {}, res, (result) => out(200, { ok: true, result }));
      if (NOT.has(name)) return out(200, { ok: true, result: true });
      const r = await fetch(`${cfg.api}/bot${cfg.token}/${method}`, { method: 'POST', headers: { 'content-type': type }, body: size ? body : '{}', signal: AbortSignal.timeout(60e3) });
      out(r.status, await r.text());
    } catch (e) { log('WordSeek:', e.name); if (!res.headersSent) out(502, { ok: false, error_code: 502, description: 'Bad Gateway' }); } // never the address: it holds the token
  });
  server.listen(cfg.wordPort, cfg.host, () => log(`WordSeek may connect on port ${server.address().port}`));
  return server;
}
