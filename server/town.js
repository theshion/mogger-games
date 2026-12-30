// Mafia in the group chat. The group sees the story and votes there; roles and night work come
// by private message. It is the same table as in the app.
import { cfg, log } from './config.js';
import * as db from './db.js';
import { rooms } from './rooms.js';
import { api, me, link, esc, photo, patient, sendTable } from './telegram.js';
import { fit, standing, ranksKey } from './podium.js';
import { isMafia, living, tally, winners } from './games/mafia.js';
import { ROLES, MAFIA_HINT, WINS } from '../public/js/roles.js';

const fail = (text) => { throw new Error(text); };
const name = (room, s) => esc([...room.seats[s].name].slice(0, 24).join(''));
const bold = (room, s) => `<b>${name(room, s)}</b>`;
const who = (room, s) => { const p = room.seats[s]; return p.uid ? `<a href="tg://user?id=${p.uid}">${name(room, s)}</a>` : name(room, s); };
const pick = (list, n) => list[n % list.length];
export const isTown = (room) => !!room?.chat && room.game === 'mafia';
export const botLink = (start) => `https://t.me/${me.username}?start=${start}`;

// The bot may only write to people who have started it. This shows "typing" for a moment, or fails.
export const canWrite = (uid) => api('sendChatAction', { chat_id: uid, action: 'typing' }).then(() => true, (e) => { if (e.code !== 403 && e.code !== 400) throw e; return false; });
export function join(room, user) { room.joinChat(user); room.seats[room.seatOf(user.uid)].dm = true; }

// ------------------------------------------------------------ texts
const NIGHTS = ['The lights go out. Whoever has work to do, does it now.', 'The streets are empty, almost.', 'A dog barks somewhere. Nobody opens the window.', 'The rain washes every trace away.', 'One lamp is still on. Who lives there?'];
const CALM = ['Everybody woke up. A quiet night.', 'Coffee, newspaper, and nobody is missing.', 'Nothing happened, or nobody wants to talk about it.'];
const WHY = { mafia: 'The mafia came by', maniac: 'The Maniac came by', detective: 'The Detective shot first', sleep: 'Slept through two votes and left town' };
const people = (room, more = () => '') => `<blockquote>${living(room.g).map((s) => `<b>${s + 1}</b>  ${who(room, s)}${more(s)}`).join('\n')}</blockquote>`;
function left(g) {
  if (g.opts.hide) return '';
  const c = {}; for (const s of living(g)) c[g.roles[s]] = (c[g.roles[s]] || 0) + 1;
  return `\nStill in town: ${Object.keys(ROLES).filter((r) => c[r]).map((r) => `${ROLES[r].name}${c[r] > 1 ? ` x${c[r]}` : ''}`).join(', ')}`;
}
const was = (r) => (r ? `, ${ROLES[r].name}` : '');
function story(room, ev) {
  const out = [];
  for (const e of ev) {
    if (e.e === 'split') out.push('The town could not agree. Nobody goes.');
    else if (e.e === 'judged') out.push(e.out ? '' : `${bold(room, e.s)} stays, ${e.yes} to ${e.no}`);
    else if (e.e === 'out' && e.why === 'vote') out.push(`The town voted ${bold(room, e.s)} out${was(e.r)}`);
    else if (e.e === 'out' && e.why === 'bomb') out.push(`${bold(room, e.s)} goes along${was(e.r)}`);
    else if (e.e === 'out') out.push(`${bold(room, e.s)} is gone${was(e.r)}\n<i>${WHY[e.why]}</i>`);
    else if (e.e === 'saved') out.push('The Doctor was in the right place tonight');
    else if (e.e === 'vest') out.push('Somebody came home with a hole in the vest, alive');
  }
  if (!out.length && ev.some((e) => e.e === 'day')) out.push(pick(CALM, room.g.day));
  return out.filter(Boolean).join('\n');
}
const secs = (g) => `${g.len} seconds`;
const texts = {
  night: (room) => `<b>Night ${room.g.day}</b> · ${secs(room.g)}\n${pick(NIGHTS, room.g.day - 1)}\n${people(room)}${left(room.g)}${room.g.hints.length && !room.g.opts.hide ? `\n\n<i>${room.g.hints.map((r) => (r === 'mafia' ? MAFIA_HINT : ROLES[r].hint)).join('\n')}</i>` : ''}`,
  day: (room) => `<b>Day ${room.g.day}</b> · ${secs(room.g)}\nWho was it? Talk it out, then you vote.\n${people(room)}${left(room.g)}${room.g.ready.length ? `\n\n<i>${room.g.ready.length} ${room.g.ready.length === 1 ? 'wants' : 'want'} to vote now</i>` : ''}`,
  vote(room) {
    const g = room.g, all = Object.entries(g.votes);
    const list = g.opts.anon ? [`${all.length} of ${living(g).length} voted`] : all.map(([s, to]) => `${name(room, s)} votes ${to < 0 ? 'for nobody' : `for ${bold(room, to)}`}`);
    return `<b>Who goes?</b> · ${secs(g)}\nTap a name. You can change your mind until the time is up.${list.length ? `\n<blockquote>${list.join('\n')}</blockquote>` : ''}`;
  },
  judge(room) {
    const { who: s, say } = room.g.judge, n = Object.values(say), yes = n.filter(Boolean).length;
    return `<b>${name(room, s)} is up</b> · ${secs(room.g)}\n${who(room, s)}, say something for yourself.\nEverybody else: out, or not?\n<blockquote>Vote out <b>${yes}</b>\nKeep <b>${n.length - yes}</b></blockquote>`;
  },
  bomb: (room) => `<b>Tick, tick</b> · ${secs(room.g)}\n${who(room, room.g.bomb)} was the Bomber. Who goes along?`,
};
export function endText(room) {
  const g = room.g, best = winners(g), rest = g.roles.map((_, s) => s).filter((s) => !best.includes(s)), line = (s) => `${name(room, s)} · ${ROLES[g.roles[s]].name}`;
  const min = Math.max(1, Math.round((Date.now() - (room.chat.began || Date.now())) / 60e3));
  room.chat.took ||= `${g.day} ${g.day === 1 ? 'day' : 'days'}, ${min} ${min === 1 ? 'minute' : 'minutes'}`;
  return `<b>${WINS[g.win]}</b>\n${best.length ? `<blockquote><b>Winners</b>\n${best.map(line).join('\n')}</blockquote>\n` : ''}${rest.length ? `<blockquote>${rest.map(line).join('\n')}</blockquote>\n` : ''}${room.chat.took}`;
}

// ------------------------------------------------------------ buttons
const key = (room, text, act, arg = '', style) => ({ text, callback_data: `m:${room.code}:${room.g.step}:${act}${arg === '' ? '' : `:${arg}`}`, ...(style ? { style } : {}) });
const pairs = (list) => list.reduce((a, x, i) => { if (i % 2) a.at(-1).push(x); else a.push([x]); return a; }, []);
const plain = (room, s) => [...room.seats[s].name].slice(0, 24).join('');
const keys = {
  night: (room) => [[key(room, 'My role', 'me', '', 'primary'), { text: 'Act in private', url: botLink('act') }], [{ text: 'Open in the app', url: link(`r_${room.code}`) }]],
  day: (room) => [[key(room, 'My role', 'me', '', 'primary'), key(room, 'Vote now', 'r')], [{ text: 'Open in the app', url: link(`r_${room.code}`) }]],
  vote: (room) => { const c = tally(room.g); return [...pairs(living(room.g).map((s) => key(room, `${plain(room, s)}${c[s] ? ` · ${c[s]}` : ''}`, 'v', s))), [key(room, `Nobody${c[-1] ? ` · ${c[-1]}` : ''}`, 'v', -1)]]; },
  judge: (room) => [[key(room, 'Vote out', 'j', 'yes', 'danger'), key(room, 'Keep', 'j', 'no', 'success')]],
  bomb: (room) => pairs(living(room.g).map((s) => key(room, plain(room, s), 'b', s, 'danger'))),
};
function nightKeys(room, s, mode = 'check') {
  const g = room.g, r = g.roles[s], bad = isMafia(g, s), list = living(g).filter((x) => (x === s ? r === 'doctor' && !g.selfHeal.includes(s) : !(bad && isMafia(g, x))));
  const cop = r === 'detective', rows = pairs(list.map((x) => key(room, `${x === s ? 'Myself' : plain(room, x)}${g.acts[s]?.to === x && (!cop || g.acts[s].k === mode) ? ' · picked' : ''}`, 'n', cop ? `${x}:${mode}` : x, cop ? (mode === 'shoot' ? 'danger' : 'primary') : bad || r === 'maniac' ? 'danger' : 'primary')));
  return cop ? [[key(room, mode === 'check' ? 'Checking' : 'Check', 'k', 'check', mode === 'check' ? 'success' : ''), key(room, mode === 'shoot' ? 'Shooting' : 'Shoot', 'k', 'shoot', mode === 'shoot' ? 'success' : '')], ...rows] : rows;
}

// ------------------------------------------------------------ private messages
const gang = (room, s) => room.g.roles.map((_, x) => x).filter((x) => x !== s && isMafia(room.g, x));
function roleText(room, s) {
  const g = room.g, r = ROLES[g.roles[s]], mates = isMafia(g, s) ? gang(room, s) : [];
  return `<b>You are ${/^(Mafia)$/.test(r.name) ? 'Mafia' : `the ${r.name}`.replace('the Townie', 'a Townie')}</b>\n${r.about}${mates.length ? `\n\n<b>With you</b>\n<blockquote>${mates.map((x) => `${name(room, x)} · ${ROLES[g.roles[x]].name}`).join('\n')}</blockquote>\nWrite here at night, the others read it.` : ''}`;
}
const picked = (room, s) => { const a = room.g.acts[s]; return a ? `\n\nTonight: ${a.k ? `${a.k === 'shoot' ? 'shoot' : 'check'} ` : ''}<b>${a.to === s ? 'yourself' : name(room, a.to)}</b>` : `\n\n<b>${ROLES[room.g.roles[s]].night}</b>`; };
const nightText = (room, s, card) => `${card ? roleText(room, s) : `<b>Night ${room.g.day}</b>`}${picked(room, s)}`;
function noteText(room, e) {
  const g = room.g, n = (s) => bold(room, s);
  return { held: () => 'The Singer dropped by. You had a lovely evening and got nothing done.', check: () => `${n(e.to)} is ${ROLES[e.r].name}`, saved: () => `Somebody came for ${n(e.to)} tonight. You were there first.`,
    saw: () => (e.who.length ? `At the house of ${n(e.to)} you saw ${e.who.map(n).join(', ')}` : `Nobody came to the house of ${n(e.to)}`), don: () => 'The old Don is gone. From now on your word counts.',
    vest: () => 'Somebody came for you tonight. Your vest took it.', papers: () => 'Somebody asked for your papers, and believed them.', lead: () => `Your Lead part was used: you are the ${ROLES[g.roles[e.s]].name}.` }[e.k]();
}

// ------------------------------------------------------------ telling the story
const feeds = new Map();
const feed = (room) => { let f = feeds.get(room.code); if (!f) feeds.set(room.code, f = { group: Promise.resolve(), dm: Promise.resolve(), asked: [] }); return f; };
const run = (f, line, job) => { f[line] = f[line].then(job).catch((e) => log(e.message)); };
const here = (room, body) => ({ chat_id: room.chat.id, parse_mode: 'HTML', ...(room.chat.topic ? { message_thread_id: room.chat.topic } : {}), ...body });

function edit(p) {
  if (!p.id) return;
  const body = { chat_id: p.chat, message_id: p.id, parse_mode: 'HTML', reply_markup: { inline_keyboard: p.keys } };
  return patient(p.pic ? 'editMessageCaption' : 'editMessageText', { ...body, [p.pic ? 'caption' : 'text']: p.text }).catch((e) => { if (!/not modified/.test(e.message)) throw e; });
}
function finishPost(f) {
  const p = f.live;
  if (!p) return;
  clearTimeout(p.timer); f.live = null; p.keys = [];
  run(f, 'group', () => edit(p));
}
function post(room, kind, head, pic) {
  const f = feed(room);
  finishPost(f);
  const p = { kind, head: head ? `${head}\n\n` : '', pic, chat: room.chat.id, id: 0, timer: 0 };
  p.text = kind === 'end' ? fit(p.head + endText(room), standing(room)) : p.head + texts[kind](room);
  p.keys = kind === 'end' ? [[{ text: 'Play again', callback_data: `t:again:${room.code}:mafia`, style: 'success' }], [ranksKey(room.chat.id), { text: 'Store', url: botLink('store') }]] : keys[kind](room);
  const { text, keys: buttons } = p;
  if (kind !== 'end') f.live = p;
  run(f, 'group', async () => { p.id = (pic ? await photo(room.chat.id, pic, text, buttons, room.chat.topic ? { message_thread_id: room.chat.topic } : {}) : await patient('sendMessage', here(room, { text, reply_markup: { inline_keyboard: buttons } }))).message_id; });
}
function refresh(room) {
  const f = feed(room), p = f.live;
  if (!p || p.kind !== room.g.phase) return;
  const text = p.head + texts[p.kind](room);
  if (text === p.text) return;
  p.text = text; p.keys = keys[p.kind](room);
  p.timer ||= setTimeout(() => { p.timer = 0; run(f, 'group', () => edit(p)); }, 2000);
}
const canDm = (p) => p.uid && p.dm && !p.left;
function dm(room, s, text, buttons, pic) {
  const p = room.seats[s], f = feed(room);
  if (!canDm(p)) return;
  run(f, 'dm', async () => {
    const m = pic ? await photo(p.uid, pic, text, buttons || []) : await patient('sendMessage', { chat_id: p.uid, parse_mode: 'HTML', text, ...(buttons ? { reply_markup: { inline_keyboard: buttons } } : {}) });
    if (buttons) f.asked.push({ chat_id: p.uid, message_id: m.message_id });
  });
}
function askNight(room, card) {
  room.g.roles.forEach((r, s) => {
    const works = room.g.alive[s] && !!ROLES[r].night;
    if (card) dm(room, s, works ? nightText(room, s, true) : roleText(room, s), works ? nightKeys(room, s) : undefined, `role-${r}`);
    else if (works) dm(room, s, nightText(room, s), nightKeys(room, s));
  });
}

export function follow(room, ev = []) {
  if (!isTown(room)) return;
  if (room.closed) { const f = feeds.get(room.code); if (f) finishPost(f); feeds.delete(room.code); return; }
  if (room.phase === 'lobby') { if (room.chat.done) { room.chat.done = false; sendTable(room).catch((e) => log(e.message)); } return; }
  if (!ev.length) return;
  const g = room.g, has = (k) => ev.some((e) => e.e === k), f = feed(room);
  if (has('start')) { room.chat.began = Date.now(); room.chat.took = ''; }
  if (has('day') || has('over')) { const old = f.asked; f.asked = []; run(f, 'dm', () => Promise.all([...old, ...f.asked.splice(0)].map((m) => api('editMessageReplyMarkup', { ...m, reply_markup: { inline_keyboard: [] } }).catch(() => {})))); }
  const head = story(room, ev);
  if (has('over')) { post(room, 'end', head, g.win === 'town' ? 'mafia-day' : 'mafia-night'); room.chat.done = true; }
  else if (has('start') || has('night')) post(room, 'night', head, 'mafia-night');
  else if (has('day')) post(room, 'day', head, 'mafia-day');
  else for (const k of ['vote', 'judge', 'bomb']) if (has(k)) post(room, k, head);
  if (has('start')) askNight(room, true); else if (has('night') && !g.over) askNight(room);
  for (const e of ev) {
    if (e.e === 'note') dm(room, e.s, noteText(room, e));
    else if (e.e === 'out' && !g.over && e.why !== 'sleep') dm(room, e.s, '<b>You are out</b>\nWrite your last words here, one message. The group will read them.');
    else if (e.e === 'plan') gang(room, e.s).filter((x) => g.alive[x]).forEach((x) => dm(room, x, `${bold(room, e.s)} picks ${bold(room, e.to)}`));
    else if (e.e === 'chat' && e.to === 'mafia') gang(room, e.s).filter((x) => g.alive[x]).forEach((x) => dm(room, x, `${bold(room, e.s)}: ${esc(e.text)}`));
    else if (e.e === 'last') run(f, 'group', () => patient('sendMessage', here(room, { text: `<b>Last words of ${name(room, e.s)}</b>\n<blockquote>${esc(e.text)}</blockquote>` })));
  }
  if (!g.over) refresh(room);
  if (g.over) feeds.delete(room.code);
}

// ------------------------------------------------------------ taps
const acts = {
  me(room, s, q) { const g = room.g; return { alert: true, text: `${ROLES[g.roles[s]].name}. ${ROLES[g.roles[s]].about}${isMafia(g, s) && gang(room, s).length ? ` With you: ${gang(room, s).map((x) => room.seats[x].name).join(', ')}` : ''}`.slice(0, 198) }; },
  r(room, s, q) { room.move(q.from.id, { a: 'ready' }); return 'More than half have to want it'; },
  v(room, s, q, to) { room.move(q.from.id, { a: 'vote', to: +to }); return to < 0 ? 'Nobody then' : `You vote for ${room.seats[to].name}`; },
  j(room, s, q, k) { room.move(q.from.id, { a: 'judge', k }); return k === 'yes' ? 'Out' : 'Keep'; },
  b(room, s, q, to) { room.move(q.from.id, { a: 'bomb', to: +to }); return 'Boom'; },
  k(room, s, q, mode) { card(room, s, q, mode); return ''; },
  n(room, s, q, to, k) { room.move(q.from.id, { a: 'night', to: +to, k }); card(room, s, q, k); return 'Done. You can change it until morning'; },
};
function card(room, s, q, mode) {
  if (q.message.chat.type !== 'private') return;
  const pic = !!q.message.photo;
  run(feed(room), 'dm', () => edit({ id: q.message.message_id, chat: q.message.chat.id, pic, text: nightText(room, s, pic), keys: nightKeys(room, s, mode) }));
}
export async function tap(q) {
  const [, code, step, act, a, b] = /^m:([A-Z0-9]+):(\d+):([a-z]+)(?::([\w-]+))?(?::(\w+))?$/.exec(q.data) || [], room = rooms.get(code);
  let out;
  try {
    if (!isTown(room) || !room.g || !Object.hasOwn(acts, act)) fail('This game is over');
    const s = room.seatOf(q.from.id);
    if (s < 0) fail('You are not playing in this one');
    if (act !== 'me' && (+step !== room.g.step || room.phase !== 'play')) fail('Too late, that moment has passed');
    out = acts[act](room, s, q, a, b);
  } catch (e) { if (e.constructor !== Error) log(e.stack); out = { alert: true, text: e.constructor === Error ? e.message : 'Something went wrong' }; }
  return api('answerCallbackQuery', { callback_query_id: q.id, text: out.text ?? out, show_alert: !!out.alert });
}

// ------------------------------------------------------------ words
const playing = (f) => [...rooms.values()].find((r) => isTown(r) && r.phase === 'play' && f(r));
// Something written to the bot in private: the mafia at night, or last words.
export async function heard(m) {
  const room = playing((r) => r.seatOf(m.from.id) >= 0);
  if (!room) return false;
  const s = room.seatOf(m.from.id), dead = !room.g.alive[s];
  let text = '';
  try { room.speak(m.from.id, m.text); if (dead) text = room.g.chat.at(-1).last ? 'The group reads it now' : 'You had your last words. Now watch.'; } catch (e) { text = e.message; }
  if (text) await api('sendMessage', { chat_id: m.chat.id, text });
  return true;
}
// The rule "Quiet nights": players say nothing at night, the dead say nothing at all.
export function hush(m) {
  const room = playing((r) => r.opts.quiet && r.chat.id === m.chat.id && r.seats.some((p) => p.uid === m.from.id && !p.left));
  if (!room) return false;
  const s = room.seatOf(m.from.id);
  if (room.g.phase !== 'night' && room.g.alive[s]) return false;
  api('deleteMessage', { chat_id: m.chat.id, message_id: m.message_id }).catch(() => {});
  return true;
}
// "Act in private" and /role: the card once more.
export function again(uid) {
  const room = playing((r) => r.seatOf(uid) >= 0);
  if (!room) return false;
  const s = room.seatOf(uid), g = room.g, works = g.alive[s] && g.phase === 'night' && !!ROLES[g.roles[s]].night;
  room.seats[s].dm = true;
  dm(room, s, works ? nightText(room, s, true) : roleText(room, s), works ? nightKeys(room, s) : undefined, `role-${g.roles[s]}`);
  return true;
}
// t.me/bot?start=m_CODE: somebody who had never started the bot sits down.
export async function sitDown(m, code) {
  const room = rooms.get(code), say = (text, keys2) => api('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text, ...(keys2 ? { reply_markup: { inline_keyboard: keys2 } } : {}) });
  if (!isTown(room)) return say('That table is closed');
  try { join(room, db.login(m.from)); } catch (e) { return say(esc(e.message)); }
  const id = String(room.chat.id);
  return say('<b>You are in</b>\nYour role comes here when the game starts.', id.startsWith('-100') && room.chat.msg ? [[{ text: 'Back to the group', url: `https://t.me/c/${id.slice(4)}/${room.chat.msg}` }]] : undefined);
}
export const rolesText = () => `<b>Who is who in Mafia</b>\n<blockquote>${Object.values(ROLES).map((r) => `<b>${r.name}</b> ${r.about}`).join('\n')}</blockquote>\nThe town wins when the mafia and the Maniac are gone. The mafia wins when it is half of the town.`;
