// Dead Air in the group chat. The bot posts one message for each round, everybody plays with the
// buttons under it, and secrets open in a small window that only the person who tapped can see.
// It is the same table as in the app. Nobody has to start the bot for it.
import { log } from './config.js';
import { rooms } from './rooms.js';
import { api, link, esc, photo, patient, sendTable } from './telegram.js';
import { fit, standing, ranksKey } from './podium.js';
import { headline, score } from './airtext.js';
import { echo, describe, view } from './games/air.js';
import { steps, needVotes, easyGuide, easyResult } from '../public/js/airsteps.js';

const fail = (text) => { throw new Error(text); };
const plain = (room, s) => [...room.seats[s].name].slice(0, 24).join('');
const name = (room, s) => esc(plain(room, s)), bold = (room, s) => `<b>${name(room, s)}</b>`;
const who = (room, s) => { const p = room.seats[s]; return p.uid ? `<a href="tg://user?id=${p.uid}">${name(room, s)}</a>` : name(room, s); };
const here = (room) => room.seats.map((_, s) => s).filter((s) => !room.g.gone.includes(s));
const can = (room) => here(room).filter((s) => !room.g.cut.includes(s));
export const isAir = (room) => !!room?.chat && room.game === 'air';
const live = (room) => isAir(room) && !!room.g?.opts.chat;
const KEEP = 60e3; // a round that is over leaves the group after a minute

// ------------------------------------------------------------ texts
const meter = (g) => { const n = Math.round(g.signal), k = Math.min(10, Math.ceil(n / (g.opts.easy ? 3 : 10))); return `Signal <b>${n}</b>  ${'▰'.repeat(k)}${'▱'.repeat(10 - k)}`; };
const round = (g) => (g.opts.free ? `Round ${g.hour}` : `Round ${g.hour} of ${g.hours}`);
const mins = (s) => (s < 60 ? `${s} seconds` : s % 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s / 60} ${s === 60 ? 'minute' : 'minutes'}`);
const names = (room, list) => list.map((s) => name(room, s)).join(', ');
const step3 = (list) => list.map((t, i) => `<b>${i + 1}.</b> ${esc(t)}`).join('\n');

// These examples are public and never read a live role.
export const guide = () => [
  '<b>Dead Air · Easy</b>',
  'Group mein /deadair easy bhejo. Sab Join dabao. 4 se kam ho toh host Add computer dabaye. Phir Start.',
  'My role dabao. Role sirf tumhe dikhega. Use chhupa kar Ready dabao.',
  ...easyGuide.map(([title, line]) => '<b>' + esc(title) + '</b> · ' + esc(line)),
  'Akele seekhna hai? Mini App mein Dead Air kholo aur Practice karo dabao.',
].join('\n\n');

function guidedText(room, kind) {
  const g = room.g, j = g.job, l = g.last;
  const status = meter(g) + ' · ' + mins(g.len);
  if (kind === 'intro') return [
    '<b>Dead Air · Easy</b>',
    'Signal radio ki battery hai. Crew ko 3 round tak ise 0 se upar rakhna hai. Ek Ghost ise 0 karna chahta hai.',
    '<b>My role</b> dabao. Apna role kisi ko mat batana. Phir <b>Ready</b> dabao.',
    g.ready.length + ' ready · ' + status,
  ].join('\n\n');
  if (kind === 'job') {
    const [title, how] = steps(g, j.kind);
    const q = j.kind === 'same' ? '<b>' + esc(view(g, -1).job.q) + '</b>' : '';
    const done = Object.keys(j.picks || j.says).length;
    const progress = done + '/' + g.n + (j.kind === 'caller' ? ' ne jawab diya' : j.kind === 'word' ? ' ne word chuna' : ' ne naam chuna');
    const hints = j.kind === 'word' ? g.wire.filter(w => w.i > j.wired0).slice(-12) : [];
    return [
      '<b>' + round(g) + ' · ' + title + '</b>', q, step3(how),
      hints.length && '<blockquote>' + hints.map(w => bold(room, w.s) + ' · ' + esc(w.text)).join('\n') + '</blockquote>',
      progress + ' · ' + status,
    ].filter(Boolean).join('\n\n');
  }
  if (kind === 'news') return [
    '<b>' + (l.delta > 0 ? '+' : '') + l.delta + ' signal</b>',
    l.top == null ? 'Kisi ne naam nahi chuna.' : l.most + '/' + l.n + ' ne ' + bold(room, l.top) + ' ko chuna.',
    'Ab ek sawaal milega. <b>Next round</b> dabao.', status,
  ].join('\n\n');
  const answers = here(room).map(s => bold(room, s) + ' · ' + esc(l.says[s] || 'Jawab nahi aaya'));
  return [
    '<b>Ab vote karo · Ghost kaun hai?</b>',
    esc(l.q) + '\n<blockquote>' + answers.join('\n') + '</blockquote>',
    'Ghost ko poora sawaal nahi dikha. Kiska jawab ajeeb laga? Uska naam dabao. ' + needVotes(g.n) + ' vote chahiye.',
    'Galat insaan chuna toh 15 signal jayega. Shak nahi? Skip dabao.',
    Object.keys(g.votes).length + '/' + g.n + ' ne vote diya · ' + status,
  ].join('\n\n');
}

// How the last round went.
function story(room) {
  const g = room.g, l = g.last;
  if (!l) return '';
  const row = (list) => (list.length ? `\n<blockquote>${list.join('\n')}</blockquote>` : ''), pick = Object.entries(l.picks || {});
  const text = {
    same: () => `${l.top == null ? 'Nobody tapped a name' : `${l.most} of ${l.n} tapped ${bold(room, l.top)}`}${row(pick.map(([s, x]) => `${name(room, s)} tapped ${name(room, x)}`))}`,
    word: () => `The word was <b>${esc(l.w)}</b>. ${l.blind ? `${bold(room, l.blind[0])} ${l.won ? 'got it' : 'did not get it'}` : l.won ? 'The ghost did not get it' : 'The ghost got it'}${l.lost ? `\n${l.lost} of you tapped a wrong word` : ''}`,
    twins: () => `${l.right} of ${l.n} found their twin${row(Object.entries(l.marks).map(([s, p]) => `${bold(room, s)} ${esc(p)}, ${l.picks[s] == null ? 'no answer' : `tapped ${name(room, l.picks[s])}`}`))}`,
    scale: () => `${l.slip ? `${l.slip} ${l.slip === 1 ? 'person was' : 'people were'} skipped` : 'Perfect order'}${row(l.row.map((r) => `<b>${r.v}</b>  ${name(room, r.s)}${r.miss ? ', skipped' : r.by ? ', too early' : ''}`))}`,
    caller: () => `The question was: <b>${esc(l.q)}</b>${row(Object.entries(l.says).map(([s, t]) => `${bold(room, s)} ${esc(t)}`))}`,
  }[l.kind]();
  return `<b>${l.delta > 0 ? '+' : ''}${l.delta} signal</b>\n${text}`;
}
const told = { same: 'tapped', word: 'tapped a word', twins: 'found somebody', scale: 'done', caller: 'answered' };
const texts = {
  intro: (room) => `<b>Dead Air</b> · ${esc(room.G.modes[room.mode].name)}\nYou run a secret radio station at night. Go to the voice chat, you win by talking.\n\n${step3(room.g.opts.free ? ['Tap <Ready> when you are in the voice chat.', 'Every round is a small game. Some things only you can see.', 'Keep the signal above zero as long as you can.'] : ['Tap <My role>. Only you can see it.', `Keep the signal above zero for ${room.g.hours} rounds.`, `${view(room.g, -1).ghosts > 1 ? 'Some of you are ghosts' : 'One of you is a ghost'}. Find out who, and vote.`])}\n\n${meter(room.g)}\n<i>${room.g.ready.length} ready. We start in ${mins(room.g.len)} or when all are ready</i>`,
  job(room) {
    const g = room.g, j = g.job, [title, how] = steps(g, j.kind), v = view(g, -1).job;
    const done = j.kind === 'scale' ? j.row.map((r) => r.s) : j.kind === 'caller' ? here(room).filter((s) => j.says[s] || g.ready.includes(s)) : Object.keys(j.picks).map(Number);
    const more = j.kind === 'same' ? `\n\n<b>${esc(v.q)}</b>` : j.kind === 'word' ? `\n\nIt is about: <b>${esc(v.t)}</b>` : j.kind === 'scale' ? `\n\n<b>${esc(v.t)}</b>\n1 is ${esc(v.lo.toLowerCase())}, 99 is ${esc(v.hi.toLowerCase())}${j.row.length ? `\n<blockquote>${j.row.map((r) => `<b>${r.v}</b>  ${name(room, r.s)}${r.miss ? ', skipped' : ''}`).join('\n')}</blockquote>` : ''}` : j.kind === 'caller' ? '\n\nReply to this message with your answer, or say it and tap Done.' : '';
    const said = g.wire.filter((w) => w.i > (j.wired0 || 0) && room.seats[w.s].bot).slice(-8);
    return `<b>${round(g)} · ${title}</b>\n${step3(how)}${more}${said.length ? `\n<blockquote>${said.map((w) => `${bold(room, w.s)} ${esc(w.text)}`).join('\n')}</blockquote>` : ''}\n\n${meter(g)}\n<i>${done.length} of ${here(room).length} ${told[j.kind]}${done.length ? `: ${names(room, done)}` : ''}. Time: ${mins(g.len)}</i>`;
  },
  news: (room) => `${story(room)}\n\n${meter(room.g)}\n<i>Next round in ${mins(room.g.len)} or when all are ready</i>`,
  talk(room) {
    const g = room.g, all = Object.entries(g.votes);
    return `${story(room)}\n\n${meter(g)}\n\n<b>Who is the ghost?</b>\nTalk about it, then tap a name. More than half of you must agree. A wrong vote costs 15 signal.${all.length ? `\n<blockquote>${all.map(([s, to]) => `${name(room, s)}: ${to < 0 ? 'nobody' : bold(room, to)}`).join('\n')}</blockquote>` : ''}\n<i>Time: ${mins(g.len)}</i>`;
  },
};
// "<Ready>" in the steps above means the name of a button.
const paint = (room, kind) => room.g.opts.easy ? guidedText(room, kind) : texts[kind](room).replace(/&lt;([^&]+)&gt;/g, '<b>$1</b>');
const endText = (room) => `<b>${room.g.opts.easy ? esc(easyResult(room.g)) : headline(room.g)}</b>\n<blockquote>${room.seats.map((_, s) => `${bold(room, s)}  ${score(room.g, s)}`).join('\n')}</blockquote>${room.g.opts.free ? '' : `Signal ${Math.round(room.g.signal)} after ${room.g.hour} ${room.g.hour === 1 ? 'round' : 'rounds'}`}`;

// ------------------------------------------------------------ buttons
const key = (room, text, act, arg = '', style) => ({ text, callback_data: `a:${room.code}:${room.g.step}:${act}${arg === '' ? '' : `:${arg}`}`, ...(style ? { style } : {}) });
const pairs = (list) => list.reduce((a, x, i) => { if (i % 2) a.at(-1).push(x); else a.push([x]); return a; }, []);
const people = (room, act, list) => pairs(list.map((s) => key(room, plain(room, s), act, s)));
const keys = {
  intro: (room) => [[...(room.g.opts.free ? [] : [key(room, 'My role', 'me', '', 'primary')]), key(room, 'Ready', 'r', '', 'success')], [...(!room.g.opts.easy && room.chat.name ? [{ text: 'Voice chat', url: `https://t.me/${room.chat.name}?videochat` }] : []), { text: 'Open in the app', url: link(`r_${room.code}`) }]],
  job(room) {
    const j = room.g.job, see = (text) => [key(room, text, 'me', '', 'primary')];
    if (room.g.opts.easy && j.kind === 'caller') return [see('Show the question')];
    return { same: () => people(room, 'p', here(room)), word: () => [see('Show my word'), ...pairs(j.of.map((t, i) => key(room, t, 'p', i)))], twins: () => [see('Show my place'), ...people(room, 'p', here(room))],
      scale: () => [see('Show my number'), [key(room, 'My number is next', 'n', '', 'success')]], caller: () => [see('Show the question'), [key(room, 'Done', 'r', '', 'success')]] }[j.kind]();
  },
  news: (room) => [[key(room, 'Next round', 'r', '', 'success')]],
  talk: (room) => { const c = {}; for (const x of Object.values(room.g.votes)) c[x] = (c[x] || 0) + 1; const n = (x) => (c[x] ? ` · ${c[x]}` : ''); return [...pairs(can(room).map((s) => key(room, plain(room, s) + n(s), 'v', s))), [key(room, (room.g.opts.easy ? 'Skip' : 'Nobody, not sure') + n(-1), 'v', -1)], [key(room, 'My role', 'me')]]; },
};

// What only one person may read. Telegram shows at most 200 letters.
export function secret(room, s) {
  const g = room.g, bad = echo(g, s), j = g.phase === 'job' ? view(g, s).job : null;
  if (j && g.gone.includes(s)) return 'You were voted out. You can listen, but please do not help.';
  if (g.opts.easy) {
    if (j?.kind === 'caller') return j.q + '\n\n' + (bad ? 'Ek shabd gayab hai. Andaza lagao.' : 'Sawaal mat batana.') + ' Bot ke message par Reply karke sirf jawab likho.';
    if (j?.kind === 'word') return bad ? 'Tum Ghost ho. Sabke hint padho aur sahi word dabao.' : 'Tumhara word · ' + j.w + '\n\nBas ek hint do. Word mat batana. Phir apna word dabao.';
    return bad ? 'Tum Ghost ho. Pehle alag naam chuno. Phir adhoore sawaal ka jawab do. Vote se bacho. Signal 0 hua toh tum jeete.' : 'Tum Crew ho. Signal bachao ya Ghost pakdo. Pehle round mein naam chunna hai, vote baad mein.';
  }
  if (j?.kind === 'word') return j.w ? `The secret word is: ${j.w}\n\nSay one word about it, but not the word itself. Then tap the word below.` : g.opts.free ? 'You do not know the word. Listen to the others, then tap the word that you think it is.' : 'You are the ghost, so you do not know the word. Act as if you do. Listen, then tap your guess.';
  if (j?.kind === 'twins') return `You are here: ${j.place}\n\nSay something about it, but not its name. ${bad ? 'You are the ghost, nobody else is here.' : 'Somebody else is in the same place. Tap them.'}`;
  if (j?.kind === 'scale') return `Your number: ${j.num}\n\nDo not say it. Say one of the "${j.t}" that fits. 1 is ${j.lo.toLowerCase()}, 99 is ${j.hi.toLowerCase()}. The smallest number taps first.`;
  if (j?.kind === 'caller') return `${j.q}\n\n${bad ? 'You are the ghost, so a word is missing. Say something that could fit.' : 'Give a short answer. Do not repeat the question.'}`;
  const mates = here(room).filter((x) => x !== s && echo(g, x));
  if (g.opts.free) return 'There is no ghost in this game. You all play together.';
  return bad ? `You are the ghost. Act like the others, but make small mistakes so that the signal falls to zero. Do not get caught.${mates.length ? ` With you: ${mates.map((x) => plain(room, x)).join(', ')}` : ''}` : 'You are crew. Keep the signal above zero and find the ghost. Somebody here only acts like one of you.';
}

// ------------------------------------------------------------ posting. A group may only get about 20 messages a minute
const feeds = new Map();
const feed = (room) => { let f = feeds.get(room.code); if (!f) feeds.set(room.code, f = { line: Promise.resolve(), live: null }); return f; };
const run = (f, job) => { f.line = f.line.then(job).catch((e) => log(e.message)); };
const topic = (room) => (room.chat.topic ? { message_thread_id: room.chat.topic } : {});
const edit = (p) => p.id && patient(p.pic ? 'editMessageCaption' : 'editMessageText', { chat_id: p.chat, message_id: p.id, parse_mode: 'HTML', [p.pic ? 'caption' : 'text']: p.text, reply_markup: { inline_keyboard: p.keys } }).catch((e) => { if (!/not modified/.test(e.message)) throw e; });
function finish(f) {
  const p = f.live;
  if (!p) return;
  clearTimeout(p.timer); f.live = null; p.keys = [];
  run(f, () => edit(p));
  setTimeout(() => run(f, () => p.id && api('deleteMessage', { chat_id: p.chat, message_id: p.id }).catch(() => {})), KEEP).unref();
}
function post(room, kind, head = '') {
  const f = feed(room);
  finish(f);
  const end = kind === 'end', p = { kind, head: head ? `${head}\n\n` : '', pic: kind === 'intro' || end, chat: room.chat.id, id: 0, timer: 0 };
  p.text = end ? fit(p.head + endText(room), standing(room)) : p.head + paint(room, kind);
  p.keys = end ? [[{ text: 'Play again', callback_data: `t:again:${room.code}:air`, style: 'success' }, ranksKey(room.chat.id)]] : keys[kind](room);
  if (!end) f.live = p;
  const { text, keys: buttons } = p;
  run(f, async () => { p.id = (p.pic ? await photo(p.chat, 'air', text, buttons, topic(room)) : await patient('sendMessage', { chat_id: p.chat, parse_mode: 'HTML', text, reply_markup: { inline_keyboard: buttons }, ...topic(room) })).message_id; });
}
function refresh(room) {
  const p = feed(room).live;
  if (!p || p.kind !== room.g.phase || p.timer) return;
  p.timer = setTimeout(() => {
    p.timer = 0;
    if (feeds.get(room.code)?.live !== p || p.kind !== room.g?.phase) return;
    const text = p.head + paint(room, p.kind);
    const buttons = keys[p.kind](room);
    if (text === p.text && JSON.stringify(buttons) === JSON.stringify(p.keys)) return;
    p.text = text; p.keys = buttons;
    run(feed(room), () => edit(p));
  }, 2500);
}

export function follow(room, ev = []) {
  if (!isAir(room)) return;
  if (room.closed) { const f = feeds.get(room.code); if (f) finish(f); feeds.delete(room.code); return; }
  if (room.phase === 'lobby') { if (room.chat.done) { room.chat.done = false; sendTable(room).catch((e) => log(e.message)); } return; }
  if (!live(room) || !ev.length) return;
  const g = room.g, has = (k) => ev.find((e) => e.e === k), cut = has('cut');
  const head = g.opts.easy ? (cut ? bold(room, cut.s) + (cut.echo ? ' Ghost tha!' : ' Crew mein tha. 15 signal gaya.') : has('stay') ? 'Koi bahar nahi hua.' : '') : cut ? (cut.echo ? `${who(room, cut.s)} <b>was a ghost.</b> Well done.` : `${who(room, cut.s)} <b>is not a ghost.</b> That costs 15 signal. They play on, but cannot vote any more.`) : has('stay') ? 'Nobody was voted out.' : '';
  if (has('over')) { post(room, 'end', head || (g.last && !cut && !g.opts.easy ? story(room) : '')); room.chat.done = true; feeds.delete(room.code); }
  else if (has('start')) post(room, 'intro');
  else if (has('job')) { g.job.wired0 = g.lines; post(room, 'job', head); }
  else if (has('talk')) post(room, 'talk');
  else if (has('news')) post(room, 'news');
  else refresh(room);
}

// ------------------------------------------------------------ taps and answers
const acts = {
  me: (room, s) => ({ alert: true, text: secret(room, s).slice(0, 200) }),
  r(room, s, uid) { room.move(uid, { a: 'ready' }); return 'Got it'; },
  p(room, s, uid, to) { room.move(uid, { a: 'pick', to: +to }); if (room.g.job?.kind === 'twins') room.move(uid, { a: 'ready' }); if (room.g.opts.easy) return room.g.job?.kind === 'word' ? 'Word chuna ✓' : 'Tumne chuna · ' + plain(room, +to) + '. Ye vote nahi hai.'; return room.g.job?.kind === 'word' ? 'Got it, nobody can see your word' : `You tapped ${plain(room, +to)}. You can change it`; },
  n(room, s, uid) { room.move(uid, { a: 'next' }); return 'You are in the row'; },
  v(room, s, uid, to) { room.move(uid, { a: 'vote', to: +to }); if (room.g.opts.easy) return to < 0 ? 'Vote skip kiya' : 'Tumhara vote · ' + plain(room, +to); return to < 0 ? 'Nobody, then' : `You vote for ${plain(room, +to)}`; },
};
export async function tap(q) {
  const [, code, step, act, arg] = /^a:([A-Z0-9]+):(\d+):([a-z]+)(?::(-?\d+))?$/.exec(q.data) || [], room = rooms.get(code);
  let out;
  try {
    if (!live(room) || room.chat.id !== q.message?.chat.id || !Object.hasOwn(acts, act)) fail('This game is over');
    const s = room.seatOf(q.from.id);
    if (s < 0) fail('You are not in this game. Join the next one');
    if (+step !== room.g.step || room.phase !== 'play') fail('That round is over, look at the newest message');
    out = acts[act](room, s, q.from.id, arg);
    room.seats[s].miss = 0; if (room.seats[s].auto) { room.seats[s].auto = false; room.plan(); }
  } catch (e) { if (e.constructor !== Error) log(e.stack); out = { alert: true, text: e.constructor === Error ? e.message : 'Something went wrong' }; }
  return api('answerCallbackQuery', { callback_query_id: q.id, text: out.text ?? out, show_alert: !!out.alert });
}
// Replies to the current prompt carry answers and Easy hints to the same table in the app.
export function heard(m) {
  const to = m.reply_to_message?.message_id;
  if (!to || !m.text || m.text.startsWith('/')) return false;
  const room = [...rooms.values()].find((r) => live(r) && r.chat.id === m.chat.id && r.phase === 'play' && feeds.get(r.code)?.live?.id === to);
  if (!room || room.g.phase !== 'job' || room.seatOf(m.from.id) < 0) return false;
  const { opts, job } = room.g;
  if (job.kind !== 'caller' && !(opts.easy && job.kind === 'word')) return false;
  try { room.speak(m.from.id, m.text); } catch (e) { log(e.message); }
  return true;
}
