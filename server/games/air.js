// Dead Air: a pirate radio station at night, played by talking in a voice chat.
// Every phone shows something else, so the crew has to say it out loud. One of them is a ghost ("echo" in here).
// Phases: intro, then for each hour brief > job > news > talk (> cut). pulse() runs the clocks inside a job.
// opts.chat: somebody plays with the buttons in the group chat, so only jobs without a fast clock.
import { DIALS, SWITCHES, BUTTONS, PICKS, SCALES, CALLS, VAGUE, SECRETS, SAME, PLACES, EASY_CALLS, EASY_SAME } from './air-words.js';

export const min = 2, max = 12, phased = true, fill = 5;
export const times = [30, 45, 60, 90, 120];
export const timeName = 'Seconds to talk before each vote';
export const modes = {
  easy: { name: 'Easy', about: 'Pehli baar? 3 round, 1 Ghost. 4–12 players. Mic zaroori nahi.', least: 4, opts: { easy: true, hours: 3 } },
  classic: { name: 'Full night', about: '6 rounds, about 15 minutes. One of you is the ghost. From 4 players', least: 4, opts: { hours: 6 } },
  short: { name: 'Short night', about: '4 rounds, about 8 minutes. Includes the radio desk. From 4 players', least: 4, opts: { hours: 4 } },
  long: { name: 'Long night', about: '8 rounds, about 25 minutes, with every kind of round. From 4 players', least: 4, opts: { hours: 8 } },
  haunted: { name: 'Haunted', about: 'One ghost more than usual, and they are stronger. From 5 players', least: 5, opts: { hours: 6, more: true } },
  crew: { name: 'No ghost', about: 'You all play together and it gets harder. How long can you last? From 2 players', opts: { free: true, hours: 99 } },
};
export const rules = {
  hard: ['Rush hour', 'Less time for every order'],
  blind: ['No clues', 'You are not told who could have blocked a desk'],
  mute: ['Voice only', 'Nothing can be sent as text'],
};

const fail = (text) => { throw new Error(text); };
const pickOne = (list, rnd) => list[rnd(list.length)];
const mix = (list, rnd) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Everything ends early when all are ready, so the clocks can be generous.
const LEN = { intro: 60, brief: 40, news: 40, cut: 12 };
const JOB = { same: 45, panel: 75, twins: 100, word: 100, scale: 130, caller: 70, sync: 70 }, CHAT = { same: 75, twins: 150, word: 130, scale: 170, caller: 110 };
const lasts = (g, kind) => (g.opts.chat ? CHAT : JOB)[kind];
const SYNC_TRIES = 3, SYNC_OK = 1000, SYNC_OPEN = 3000;

export const ghosts = (n, opts) => (opts.free ? 0 : opts.easy ? 1 : (n < 7 ? 1 : n < 11 ? 2 : 3) + (opts.more ? 1 : 0));
export const echo = (g, s) => g.roles[s] === 'echo';
const here = (g) => g.roles.map((_, s) => s).filter((s) => !g.gone.includes(s)); // an Echo that was found is off the air
const crew = (g) => here(g).filter((s) => !echo(g, s));
const voting = (g) => !g.opts.free && g.hour > 1; // in the first hour nobody knows anything yet
const voters = (g) => here(g).filter((s) => !g.cut.includes(s));

function phase(g, name, len) { g.phase = name; g.step++; g.len = len ?? LEN[name]; }
const sameQuestions = g => g.opts.easy ? EASY_SAME : SAME;
const calls = g => g.opts.easy ? EASY_CALLS : CALLS;
function plan(n, opts, rnd) {
  if (opts.easy) return ['same', 'caller', 'word'];
  if (opts.chat) {
    const [a, b, c] = mix(['twins', 'word', 'scale'], rnd);
    return opts.free ? ['same', a, 'word', b, 'same', c] : ['same', a, 'caller', b, 'word', c, 'same', 'twins'].slice(0, opts.hours);
  }
  const [a, b, c] = mix(['twins', 'scale', 'sync'], rnd);
  if (opts.free) return ['same', 'panel', a, 'panel', 'word', b, 'panel', c];
  if (opts.hours < 6) return ['same', 'panel', rnd(2) ? 'caller' : 'twins', 'panel'];
  return opts.hours > 6 ? ['same', 'panel', a, 'caller', 'panel', b, 'word', c] : ['same', 'panel', rnd(2) ? 'caller' : a, 'word', 'panel', b];
}
export function create(n, opts, rnd) {
  const roles = mix(Array.from({ length: n }, (_, i) => (i < ghosts(n, opts) ? 'echo' : 'crew')), rnd);
  const g = { n, opts, roles, alive: Array(n).fill(true), gone: [], cut: [], hour: 0, hours: opts.hours || 6, jobs: plan(n, opts, rnd), step: 0, signal: opts.easy ? 20 : opts.free ? 60 : (opts.chat ? 42 : opts.hours < 6 ? 36 : 55) + (opts.more && n < 7 ? 8 : 0) + (n > 6 ? 6 : 0), job: null, last: null, votes: {}, ready: [], traces: [], wire: [], lines: 0,
    sum: Array.from({ length: n }, () => ({ did: 0, lost: 0, stray: 0, late: 0 })), used: { scale: [], call: [], same: [], word: [], place: [] }, charge: Array(n).fill(0), win: null, over: false, turn: -1 };
  phase(g, 'intro');
  return g;
}

function bump(g, by) { g.signal = Math.max(0, Math.min(100, g.signal + (g.opts.easy ? Math.round(by) : by))); return g.signal <= 0; }
function end(g, win, ev) { g.over = true; g.win = win; g.phase = 'over'; g.step++; ev.push({ e: 'over', win }); return ev; }

// ------------------------------------------------------------ the jobs
const hard = (g) => g.hour + (g.opts.hard ? 3 : 0);
const orderTime = (g) => Math.max(10, 23 - hard(g) * 1.1 + (g.n > 6 ? 3 : 0)) * 1000;

const start = {
  panel(g, rnd) {
    const all = here(g), per = all.length < 4 ? 4 : all.length > 7 ? 3 : 4, bag = { sw: mix(SWITCHES, rnd), dial: mix(DIALS, rnd), btn: mix(BUTTONS, rnd), pick: mix(PICKS, rnd) }, desks = {};
    for (const s of all) desks[s] = mix(['dial', 'sw', 'btn', 'pick'], rnd).slice(0, per).map((k) => { const x = bag[k].pop(); return k === 'pick' ? { k, name: x[0], of: x[1], v: rnd(3) } : { k, name: x, v: k === 'dial' ? 1 + rnd(5) : k === 'sw' ? rnd(2) : 0 }; });
    return { desks, orders: {}, no: 0, done: 0, miss: 0, stray: 0, late: {}, jams: {}, cool: {}, brain: {} };
  },
  // Tap a person. No ghost and no crew here, it only counts how many think the same.
  same(g, rnd) { return { t: fresh(g, 'same', sameQuestions(g).length, rnd), picks: {} }; },
  word(g, rnd) {
    const t = fresh(g, 'word', SECRETS.length, rnd), of = mix(Object.keys(SECRETS[t].w), rnd), all = here(g), bad = all.filter((s) => echo(g, s));
    return { t, of, w: rnd(of.length), blind: g.opts.free ? [pickOne(all, rnd)] : bad, picks: {} };
  },
  twins(g, rnd) {
    const base = [1 + rnd(3), 3 + rnd(5), 1 + rnd(4), rnd(4), rnd(4)], span = [3, 5, 4, 4, 4], from = [1, 3, 1, 0, 0], seen = new Set(), marks = {}, twin = {};
    const next = g.opts.chat ? () => PLACES[fresh(g, 'place', PLACES.length, rnd)] : () => { for (let t = 0; ; t++) { const p = [...base]; for (let i = 0; i < (t > 30 ? 4 : 1 + rnd(3)); i++) { const j = rnd(5); p[j] = from[j] + rnd(span[j]); } const id = p.join(); if (!seen.has(id)) { seen.add(id); return p; } } };
    const list = mix(crew(g), rnd);
    while (list.length) { const set = list.splice(0, list.length === 3 ? 3 : 2), p = next(); for (const s of set) { marks[s] = p; twin[s] = set.filter((x) => x !== s); } }
    for (const s of here(g).filter((x) => echo(g, x))) { marks[s] = next(); twin[s] = []; }
    return { marks, twin, picks: {} };
  },
  scale(g, rnd) {
    const t = fresh(g, 'scale', SCALES.length, rnd), nums = mix(Array.from({ length: 99 }, (_, i) => i + 1), rnd), num = {};
    for (const s of here(g)) num[s] = nums.find((v, i) => v && Object.values(num).every((o) => Math.abs(o - v) > (g.n > 8 ? 2 : 4)) && (nums[i] = 0, true));
    return { t, num, row: [], slip: 0 };
  },
  caller(g, rnd) { return { t: fresh(g, 'call', calls(g).length, rnd), says: {}, order: [] }; },
  sync() { return { tries: [], open: null, rest: 0 }; },
};
function fresh(g, key, n, rnd) { let left = Array.from({ length: n }, (_, i) => i).filter((i) => !g.used[key].includes(i)); if (!left.length) { g.used[key] = []; left = [...Array(n).keys()]; } const t = pickOne(left, rnd); g.used[key].push(t); return t; }

// Fun marks to describe: rings, legs, dots, the shape in the middle and where the ring is open.
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
export const describe = (p) => `${WORDS[p[0]]} ${p[0] === 1 ? 'ring' : 'rings'}, ${WORDS[p[1]]} legs, ${['a circle', 'a triangle', 'a square', 'a star'][p[3]]} in the middle, ${WORDS[p[2]]} ${p[2] === 1 ? 'dot' : 'dots'}, open ${['at the top', 'on the right', 'at the bottom', 'on the left'][p[4]]}`;
const cap = (t) => t[0].toUpperCase() + t.slice(1);

export const say = (c, v) => (c.k === 'btn' ? `Press ${c.name}` : c.k === 'sw' ? `Turn ${v ? 'on' : 'off'} ${c.name}` : c.k === 'dial' ? `Set ${c.name} to ${v}` : `Put ${c.name} on ${c.of[v]}`);
function order(g, s, rnd, now) {
  const j = g.job, taken = Object.values(j.orders).map((o) => `${o.at}.${o.i}`), old = j.orders[s];
  let spots = [];
  for (const at of here(g)) j.desks[at].forEach((c, i) => { if (!taken.includes(`${at}.${i}`) || (old && old.at === at && old.i === i)) spots.push({ at, i, c }); });
  if (old) spots = spots.filter((x) => x.at !== old.at || x.i !== old.i);
  const far = spots.filter((x) => x.at !== s), from = far.length && rnd(100) < 86 ? far : spots.length ? spots : null;
  if (!from) { delete j.orders[s]; return; }
  const { at, i, c } = pickOne(from, rnd), v = c.k === 'btn' ? 1 : c.k === 'sw' ? 1 - c.v : c.k === 'dial' ? pickOne([1, 2, 3, 4, 5].filter((x) => x !== c.v), rnd) : pickOne([0, 1, 2].filter((x) => x !== c.v), rnd);
  j.orders[s] = { id: ++j.no, at, i, v, from: now, till: now + orderTime(g) };
}
function touch(g, s, i, v, rnd, now) {
  const j = g.job, c = j.desks[s]?.[i];
  if (!c) fail('That is not on your desk');
  if (c.k === 'btn') v = 1; else if (!(c.k === 'dial' ? [1, 2, 3, 4, 5] : c.k === 'sw' ? [0, 1] : [0, 1, 2]).includes(v)) fail('It does not go there');
  if (c.k !== 'btn' && c.v === v) return [];
  if (c.k !== 'btn') c.v = v;
  const who = Object.keys(j.orders).map(Number).find((x) => { const o = j.orders[x]; return o.at === s && o.i === i && o.v === v; });
  if (who == null) { j.stray++; g.sum[s].stray++; return bump(g, -2 / g.n) ? end(g, 'echo', []) : [{ e: 'stray', s }]; }
  j.done++; g.sum[s].did++; bump(g, BAL.done / here(g).length);
  order(g, who, rnd, now);
  return [{ e: 'done', s, to: who }];
}
const worse = (g) => (g.opts.chat && !g.opts.easy ? BAL.chat - (g.n > 6 ? 0.3 : 0) : 1); // in the group chat a round is easier, so a mistake costs more
const lossOf = (g) => (BAL.loss + hard(g) * BAL.up) / here(g).length;
export const BAL = { done: 1.2, loss: 7.6, up: 1, fade: 3, chat: 1.9, twins: 7, twinsBad: 26, scale: 7, slip: 22, sync: 3, syncBad: 13, cut: 15, same: 7, sameBad: 12, word: 6, wordBad: 13 }; // how much signal things are worth

function begin(g, rnd, ev) {
  const kind = g.jobs[(g.hour - 1) % g.jobs.length], now = Date.now();
  g.ready = [];
  g.job = { kind, from: g.signal, begun: now, ...start[kind](g, rnd) };
  phase(g, 'job', lasts(g, kind));
  g.charge = g.roles.map((r, s) => (r === 'echo' && !g.gone.includes(s) ? (g.opts.more ? 2 : 1) : 0));
  if (kind === 'panel') for (const s of here(g)) order(g, s, rnd, now);
  ev.push({ e: 'job', k: kind });
}
// What everybody may know once a job is over.
function wrap(g, ev) {
  const j = g.job, n = here(g).length, good = crew(g), out = { kind: j.kind, hour: g.hour };
  if (j.kind === 'panel') Object.assign(out, { done: j.done, miss: j.miss, stray: j.stray, late: j.late });
  if (j.kind === 'same') {
    const c = {}; for (const x of Object.values(j.picks)) c[x] = (c[x] || 0) + 1;
    const top = Object.keys(c).map(Number).sort((a, b) => c[b] - c[a])[0], most = c[top] || 0;
    bump(g, most * 2 > n ? BAL.same * (most / n) : -BAL.sameBad * worse(g) * (1 - most / n));
    Object.assign(out, { q: sameQuestions(g)[j.t], top: top ?? null, most, n, picks: j.picks });
  }
  if (j.kind === 'word') {
    const knew = j.blind.filter((s) => j.picks[s] === j.w).length, lost = here(g).filter((s) => !j.blind.includes(s) && j.picks[s] !== j.w).length, won = g.opts.free ? knew > 0 : !knew;
    bump(g, (won ? BAL.word : -BAL.wordBad * worse(g)) - lost * 2);
    Object.assign(out, { t: SECRETS[j.t].t, w: j.of[j.w], won, blind: g.opts.free ? j.blind : null, lost });
  }
  if (j.kind === 'twins') {
    const ok = good.filter((s) => j.twin[s].includes(j.picks[s])), bad = good.length - ok.length;
    bump(g, bad ? -BAL.twinsBad * worse(g) * (bad / good.length) : BAL.twins);
    Object.assign(out, { right: ok.length, n: good.length, picks: j.picks, marks: g.opts.chat ? Object.fromEntries(Object.entries(j.marks).map(([s, p]) => [s, p[0]])) : j.marks });
  }
  if (j.kind === 'scale') {
    const left = here(g).filter((s) => !j.row.some((r) => r.s === s));
    j.slip += left.length;
    if (left.length) bump(g, -BAL.slip * worse(g) * (left.length / n));
    if (!j.slip) bump(g, BAL.scale);
    Object.assign(out, { t: SCALES[j.t], row: [...j.row, ...left.map((s) => ({ s, v: j.num[s], miss: true }))], slip: j.slip });
  }
  if (j.kind === 'caller') { const none = g.opts.chat || g.opts.easy ? [] : here(g).filter((s) => !j.says[s]); bump(g, none.length ? -3 * none.length : 4); Object.assign(out, { q: calls(g)[j.t].q, says: j.says }); }
  if (j.kind === 'sync') {
    if (j.open) shut(g);
    for (let i = j.tries.length; i < SYNC_TRIES; i++) { j.tries.push({ at: {}, ok: 0 }); bump(g, -BAL.syncBad / 2); }
    out.tries = j.tries;
  }
  bump(g, -BAL.fade - (g.opts.free ? hard(g) * 0.7 : 0)); // the old transmitter fades by itself
  if (j.trace) out.trace = j.trace;
  out.delta = Math.round(g.signal) - Math.round(j.from);
  g.last = out; g.job = null;
  if (g.signal <= 0) return end(g, 'echo', ev);
  if (g.hour >= g.hours) return end(g, 'crew', ev);
  g.votes = {}; g.ready = [];
  ev.push({ e: 'news', delta: out.delta });
  if (g.opts.chat && voting(g)) return talk(g, ev); // one message in the group for both
  phase(g, 'news');
  return ev;
}
function talk(g, ev) { g.votes = {}; g.ready = []; phase(g, 'talk', (g.opts.talk || 60) + (g.opts.chat ? 15 : 0)); ev.push({ e: 'talk' }); return ev; }
function shut(g) { // one try of going live together is over
  const j = g.job, t = j.open, all = here(g), hits = Object.values(t.at).sort((a, b) => a - b), mid = hits[Math.floor((hits.length - 1) / 2)];
  t.ok = hits.filter((x) => Math.abs(x - mid) <= SYNC_OK).length; t.n = all.length; t.mid = mid;
  const bad = all.length - t.ok;
  bump(g, bad ? -BAL.syncBad * (bad / all.length) : BAL.sync);
  j.tries.push(t); j.open = null; j.rest = Date.now() + 2500;
  return { e: 'try', ok: t.ok, n: t.n };
}

// ------------------------------------------------------------ moving on
export function tick(g, rnd) {
  const ev = [];
  if (g.over) return ev;
  if (g.phase === 'intro' || g.phase === 'cut') brief(g, ev, rnd);
  else if (g.phase === 'news') voting(g) ? talk(g, ev) : brief(g, ev, rnd);
  else if (g.phase === 'brief') begin(g, rnd, ev);
  else if (g.phase === 'job') wrap(g, ev);
  else if (g.phase === 'talk') {
    const c = tally(g), top = Object.keys(c).sort((a, b) => c[b] - c[a])[0], who = +top;
    if (top == null || who < 0 || c[top] * 2 <= voters(g).length) { ev.push({ e: 'stay' }); return brief(g, ev, rnd); }
    const bad = echo(g, who);
    g.cut.push(who); g.seen = { s: who, echo: bad };
    if (bad) g.gone.push(who); else bump(g, -BAL.cut);
    ev.push({ e: 'cut', s: who, echo: bad });
    if (g.signal <= 0) return end(g, 'echo', ev);
    if (!here(g).some((s) => echo(g, s))) return end(g, 'found', ev);
    if (crew(g).length < 2) return end(g, 'echo', ev);
    if (g.opts.chat) return brief(g, ev, rnd);
    g.ready = []; phase(g, 'cut');
  }
  return ev;
}
function brief(g, ev, rnd) { g.hour++; g.ready = []; g.votes = {}; g.seen = null; ev.push({ e: 'hour', hour: g.hour }); if (g.opts.chat) begin(g, rnd, ev); else phase(g, 'brief'); return ev; }
export const tally = (g) => { const c = {}; for (const to of Object.values(g.votes)) c[to] = (c[to] || 0) + 1; return c; };

// people: seats with a person behind them. Nobody has to wait for more than they need.
export function ready(g, people = []) {
  if (g.over) return false;
  const j = g.job, all = here(g), said = () => people.filter((s) => !g.gone.includes(s)).every((s) => g.ready.includes(s));
  if (g.phase === 'talk') return voters(g).every((s) => s in g.votes);
  if (g.phase !== 'job') return people.length > 0 && said();
  if (j.kind === 'same' || j.kind === 'word') return all.every((s) => s in j.picks);
  if (j.kind === 'caller' && g.opts.chat && !g.opts.easy) return people.length > 0 && people.every((s) => g.gone.includes(s) || j.says[s] || g.ready.includes(s));
  return j.kind === 'twins' ? all.every((s) => s in j.picks) && said() : j.kind === 'scale' ? j.row.length >= all.length : j.kind === 'caller' ? all.every((s) => j.says[s]) : j.kind === 'sync' && j.tries.length >= SYNC_TRIES;
}

export function act(g, s, m, rnd) {
  const { a, to, i, v } = m, j = g.job, now = Date.now();
  if (g.over) fail('This game is over');
  if (g.gone.includes(s)) fail('You are out of this game');
  if (a === 'ready') { if (g.ready.includes(s) || g.phase === 'talk') return []; g.ready.push(s); return [{ e: 'ready', s }]; }
  if (a === 'vote') {
    if (g.phase !== 'talk') fail('It is not time to vote');
    if (g.cut.includes(s)) fail('You have no vote any more');
    if (to !== -1 && !voters(g).includes(to)) fail('Pick somebody who still has a vote');
    if (to === s) fail('You cannot vote for yourself');
    g.votes[s] = to;
    return [{ e: 'voted', s }];
  }
  if (g.phase !== 'job') fail('Not now');
  if (a === 'set' && j.kind === 'panel') return touch(g, s, i, v, rnd, now);
  if (a === 'shout' && j.kind === 'panel') { // send your order as text, for people without a microphone
    if (g.opts.mute) fail('Say it out loud');
    if ((j.cool[s] || 0) > now) fail('Give it a few seconds');
    const o = j.orders[s]; if (!o) return [];
    j.cool[s] = now + 6000; (j.heard ||= {})[o.id] = now;
    return wired(g, s, say(j.desks[o.at][o.i], o.v));
  }
  if (a === 'jam') {
    if (!echo(g, s)) fail('Only the ghost can do that');
    if (!g.charge[s]) fail('You have used that already');
    if (j.kind !== 'panel') fail('Only while the desk is live');
    if (!here(g).includes(to) || to === s) fail('Pick somebody else');
    g.charge[s]--; j.jams[to] = now + 9000;
    const all = here(g), want = Math.max(2, Math.ceil(all.length * 0.55)), set = mix([s, ...mix(all.filter((x) => x !== s), rnd).slice(0, want - 1)], rnd);
    if (!g.opts.blind) { (j.trace ||= []).push(set); g.traces.push({ hour: g.hour, set }); }
    return [{ e: 'jam', s: to }];
  }
  if (a === 'pick' && j.kind === 'same') { if (!here(g).includes(to)) fail('Pick somebody in the game'); j.picks[s] = to; return [{ e: 'picked', s }]; }
  if (a === 'pick' && j.kind === 'word') { if (!Number.isInteger(to) || !j.of[to]) fail('Pick one of the four'); j.picks[s] = to; return [{ e: 'picked', s }]; }
  if (a === 'pick' && j.kind === 'twins') { if (!here(g).includes(to) || to === s) fail('Pick somebody else'); j.picks[s] = to; return [{ e: 'picked', s }]; }
  if (a === 'next' && j.kind === 'scale') {
    if (j.row.some((r) => r.s === s)) return [];
    const mine = j.num[s], low = here(g).filter((x) => x !== s && !j.row.some((r) => r.s === x) && j.num[x] < mine).sort((x, y) => j.num[x] - j.num[y]);
    for (const x of low) { j.row.push({ s: x, v: j.num[x], miss: true }); j.slip++; }
    j.row.push({ s, v: mine, by: low.length });
    if (low.length && bump(g, -BAL.slip * worse(g) * (low.length / here(g).length))) return end(g, 'echo', []);
    return [{ e: low.length ? 'slip' : 'next', s, n: low.length }];
  }
  if (a === 'live' && j.kind === 'sync') {
    if (j.tries.length >= SYNC_TRIES || j.rest > now) fail('Get ready for the next one');
    j.open ||= { t0: now, at: {} };
    if (s in j.open.at) return [];
    j.open.at[s] = now - j.open.t0;
    const ev = [{ e: 'live', s }];
    if (here(g).every((x) => x in j.open.at)) ev.push(shut(g));
    return g.signal <= 0 ? end(g, 'echo', ev) : ev;
  }
  fail('Unknown move');
}

function wired(g, s, text) { const x = { i: ++g.lines, s, text }; g.wire.push(x); if (g.wire.length > 30) g.wire.shift(); return [{ e: 'wire', ...x }]; }
// Typed words: the answer to a caller, or a line for everybody.
export const wire = true;
export function speak(g, s, text) {
  if (g.phase === 'job' && g.job.kind === 'caller' && !g.over) {
    if (g.gone.includes(s)) fail('You are out of this game');
    if (!g.job.says[s]) g.job.order.push(s);
    g.job.says[s] = text.slice(0, 40);
    return [{ e: 'said', s }];
  }
  if (g.opts.mute && !g.over) fail('This table is voice only');
  return wired(g, s, text.slice(0, 140));
}

// Runs a few times a second. auto: seats nobody is sitting at, the computer works there.
export function pulse(g, rnd, auto = []) {
  const j = g.job, now = Date.now(), ev = [];
  if (g.over || g.phase !== 'job') return ev;
  const bots = auto.filter((s) => !g.gone.includes(s)), age = now - j.begun;
  if (age > lasts(g, j.kind) * 1000 + 5000) { const by = now - j.begun; j.begun = now; for (const o of Object.values(j.orders || {})) { o.from += by; o.till = now + orderTime(g); } return ev; } // the server was away
  if (j.kind === 'panel') {
    for (const s of here(g)) {
      const o = j.orders[s];
      if (!o) order(g, s, rnd, now);
      else if (now >= o.till) {
        j.miss++; j.late[o.at] = (j.late[o.at] || 0) + 1; g.sum[s].lost++; g.sum[o.at].late++;
        const dead = bump(g, -lossOf(g)); ev.push({ e: 'miss', s });
        if (dead) return end(g, 'echo', ev);
        order(g, s, rnd, now);
      }
    }
    for (const s of bots) {
      const o = j.orders[s], b = (j.brain[s] ||= {});
      if (o && b.told !== o.id && now - o.from > 900 + (s % 4) * 350) { b.told = o.id; (j.heard ||= {})[o.id] = now; if (!auto.includes(o.at)) ev.push(...wired(g, s, say(j.desks[o.at][o.i], o.v))); }
      if ((j.jams[s] || 0) > now) continue;
      // Orders for this desk that were said out loud. People talk, so theirs count as heard after a while.
      for (const [x, q] of Object.entries(j.orders)) if (q.at === s && b.skip !== q.id) {
        const heard = j.heard?.[q.id] ?? (auto.includes(+x) ? null : q.from + 5200);
        if (heard == null || now < heard + 1600 + (q.id % 5) * 450) continue;
        if (rnd(100) < (echo(g, s) ? 45 : 7)) { b.skip = q.id; continue; }
        ev.push(...touch(g, s, q.i, q.v, rnd, now)); break;
      }
      if (g.over) return ev;
      if (echo(g, s) && g.charge[s] && age > 9000 && rnd(100) < 3) { const rest = here(g).filter((x) => x !== s); if (rest.length) ev.push(...act(g, s, { a: 'jam', to: pickOne(rest, rnd) }, rnd)); }
    }
  } else if (j.kind === 'sync') {
    if (j.open && now - j.open.t0 > SYNC_OPEN) { ev.push(shut(g)); if (g.signal <= 0) return end(g, 'echo', ev); }
    const idle = now - Math.max(j.begun, j.rest);
    if (j.tries.length < SYNC_TRIES && j.rest <= now && (j.open || (idle > 11000 && bots.length))) for (const s of bots) {
      if (j.open && s in j.open.at) continue;
      if (!j.open || rnd(100) < (echo(g, s) ? 14 : 62)) ev.push(...act(g, s, { a: 'live' }, rnd));
      if (g.over || !j.open) break;
    }
  } else if (j.kind === 'scale') {
    const say2 = (s) => { const x = SCALES[j.t].x; return x[Math.min(x.length - 1, Math.floor((j.num[s] - 1) / 100 * x.length))]; };
    for (const s of bots) {
      const b = ((j.brain ||= {})[s] ||= {});
      if (!b.told && age > 2500 + bots.indexOf(s) * 1800) { b.told = 1; ev.push(...wired(g, s, say2(s))); }
      const rest = here(g).filter((x) => !j.row.some((r) => r.s === x));
      if (!rest.includes(s) || age < 12000 || now - (j.laid || 0) < 2600) continue;
      const lowest = rest.every((x) => j.num[x] >= j.num[s]), due = age > 16000 + j.num[s] * 460;
      if ((lowest && rest.every((x) => auto.includes(x) || j.num[x] - j.num[s] > 12)) || due) { if (!lowest && !echo(g, s) && rnd(100) < 90) continue; j.laid = now; ev.push(...act(g, s, { a: 'next' }, rnd)); if (g.over) return ev; }
    }
  } else if (j.kind === 'twins') {
    for (const s of bots) {
      const b = ((j.brain ||= {})[s] ||= {});
      if (!b.told && age > 2500 + bots.indexOf(s) * 2600) { b.told = 1; const p = j.marks[echo(g, s) ? pickOne(crew(g), rnd) : s]; ev.push(...wired(g, s, g.opts.chat ? p[1] : cap(describe(p)))); }
      if (!(s in j.picks) && age > 22000 + bots.indexOf(s) * 1500) { const rest = here(g).filter((x) => x !== s); ev.push(...act(g, s, { a: 'pick', to: j.twin[s].length && rnd(100) < 82 ? j.twin[s][0] : pickOne(rest, rnd) }, rnd)); }
      if (s in j.picks && !g.ready.includes(s)) g.ready.push(s);
    }
  } else if (j.kind === 'same') {
    for (const s of bots) if (!(s in j.picks) && age > 5000 + bots.indexOf(s) * 1700) { const all = here(g); ev.push(...act(g, s, { a: 'pick', to: rnd(100) < (echo(g, s) ? 30 : 72) ? all[(j.t * 7 + g.n) % all.length] : pickOne(all, rnd) }, rnd)); }
  } else if (j.kind === 'word') {
    for (const s of bots) {
      const b = ((j.brain ||= {})[s] ||= {}), i = bots.indexOf(s), dark = j.blind.includes(s);
      if (!b.told && age > 7000 + i * 4000) { b.told = 1; ev.push(...wired(g, s, pickOne(SECRETS[j.t].w[j.of[dark ? rnd(4) : j.w]], rnd))); }
      if (!(s in j.picks) && age > 26000 + i * 2500) ev.push(...act(g, s, { a: 'pick', to: dark && rnd(100) > 38 ? rnd(4) : j.w }, rnd));
    }
  } else if (j.kind === 'caller') {
    for (const s of bots) if (!j.says[s] && age > 6000 + bots.indexOf(s) * 2400) {
      const x = calls(g)[j.t].a.filter((t) => !Object.values(j.says).includes(t));
      ev.push(...speak(g, s, echo(g, s) || !x.length ? pickOne(VAGUE, rnd) : pickOne(x, rnd)));
    }
  }
  return ev;
}

export const forced = () => null;
export const span = () => 0;
// Computer players outside of the jobs: they only vote. They read the traces like everybody else.
export function bot(g, s, rnd) {
  if (g.phase !== 'talk' || !voters(g).includes(s) || s in g.votes) return null;
  const rest = voters(g).filter((x) => x !== s), sets = g.traces.map((t) => t.set.filter((x) => rest.includes(x))).filter((x) => x.length);
  const hot = {}; for (const set of sets) for (const x of set) hot[x] = (hot[x] || 0) + 1;
  const top = rest.filter((x) => sets.length > 1 && hot[x] === sets.length && !(echo(g, s) && echo(g, x))), c = tally(g), lead = rest.filter((x) => c[x] > 1 && !(echo(g, s) && echo(g, x))).sort((a, b) => c[b] - c[a])[0];
  if (top.length && top.length < 3) return { a: 'vote', to: pickOne(top, rnd) };
  if (lead != null && rnd(10) < 6) return { a: 'vote', to: lead };
  return { a: 'vote', to: echo(g, s) && rnd(10) < 4 ? pickOne(rest.filter((x) => !echo(g, x)).length ? rest.filter((x) => !echo(g, x)) : rest, rnd) : -1 };
}

export function view(g, s) {
  const mine = s != null && s >= 0, bad = mine && echo(g, s), now = Date.now(), j = g.job, on = mine && !g.gone.includes(s);
  let job = null;
  if (j) {
    job = { kind: j.kind };
    if (j.kind === 'panel') {
      const o = on && j.orders[s];
      Object.assign(job, { done: j.done, miss: j.miss, desk: on ? j.desks[s] : [], order: o ? { id: o.id, text: say(j.desks[o.at][o.i], o.v), left: Math.max(0, o.till - now), of: o.till - o.from } : null, jam: on ? Math.max(0, (j.jams[s] || 0) - now) : 0, cool: on ? Math.max(0, (j.cool[s] || 0) - now) : 0 });
    }
    if (j.kind === 'same') Object.assign(job, { q: sameQuestions(g)[j.t], pick: j.picks[s], picked: Object.keys(j.picks).map(Number) });
    if (j.kind === 'word') Object.assign(job, { t: SECRETS[j.t].t, of: j.of, w: on && !j.blind.includes(s) ? j.of[j.w] : null, blind: on && j.blind.includes(s), pick: j.picks[s], picked: Object.keys(j.picks).map(Number) });
    if (j.kind === 'twins') Object.assign(job, { mark: on && !g.opts.chat ? j.marks[s] : null, place: on && g.opts.chat ? j.marks[s][0] : null, pick: j.picks[s], picked: Object.keys(j.picks).map(Number) });
    if (j.kind === 'scale') { const t = SCALES[j.t]; Object.assign(job, { t: t.t, lo: t.lo, hi: t.hi, num: on ? j.num[s] : null, row: j.row }); }
    if (j.kind === 'caller') { const first = j.order[0]; Object.assign(job, { q: bad ? calls(g)[j.t].e : mine ? calls(g)[j.t].q : '', says: on ? j.says[s] : null, did: j.order, tip: bad && first != null && first !== s ? { s: first, text: j.says[first] } : null }); }
    if (j.kind === 'sync') Object.assign(job, { tries: j.tries, live: Object.keys(j.open?.at || {}).map(Number), rest: Math.max(0, j.rest - now), of: SYNC_TRIES });
  }
  const show = (x) => g.over || x === s || g.gone.includes(x) || (bad && echo(g, x));
  return {
    n: g.n, opts: g.opts, phase: g.phase, step: g.step, hour: g.hour, hours: g.hours, next: g.phase === 'brief' ? g.jobs[(g.hour - 1) % g.jobs.length] : null, turn: -1, over: g.over, win: g.win, signal: Math.round(g.signal), job, last: g.last,
    roles: g.roles.map((r, x) => (show(x) ? r : null)), ghosts: ghosts(g.n, g.opts), cut: g.cut, gone: g.gone, seen: g.seen || null, votes: g.votes, ready: g.ready, traces: g.traces, vote: voting(g), charge: bad ? g.charge[s] : 0,
    wire: g.wire.slice(-6), sum: g.over ? g.sum : null, best: g.best || 0,
  };
}
export function seen(e, s, g) {
  if (e.e === 'jam') return e.s === s || (s >= 0 && echo(g, s)) ? e : null;
  if (e.e === 'miss' || e.e === 'stray') return e.s === s ? e : { e: e.e };
  return e;
}

export const lasted = (g) => (g.opts.free ? g.hour - 1 : 0); // full hours without an Echo, for the record of a group
export function awards(g) {
  const top = (k) => { const v = Math.max(...g.sum.map((x) => x[k])); return v > 1 ? g.sum.findIndex((x) => x[k] === v) : -1; };
  return [['did', 'Best hands'], ['lost', 'Nobody listens to'], ['stray', 'Presses everything']].map(([k, t]) => ({ t, s: top(k) })).filter((x) => x.s >= 0);
}
export const through = (g, s) => g.gone.includes(s); // whose game is over for good
export function result(g) {
  if (!g.over) return null;
  const all = g.roles.map((_, s) => s);
  if (g.opts.free) return lasted(g) >= 6 ? [all] : [[], all];
  const won = all.filter((s) => echo(g, s) === (g.win === 'echo'));
  return [won, all.filter((s) => !won.includes(s))];
}
