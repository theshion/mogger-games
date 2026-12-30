// Mafia rules. There are no turns: everybody acts in the same phase, a phase ends when its
// time is up or when all have acted. act() is a player's move, tick() moves on to the next phase.
import { ROLES } from '../../public/js/roles.js';

export const min = 5, max = 16, phased = true, fill = 8;
export const times = [30, 45, 60, 90, 120];
export const timeName = 'Seconds to talk';

export const modes = {
  classic: { name: 'Classic', about: 'Doctor, Detective, Jester and more, the bigger the table the more roles', opts: {} },
  simple: { name: 'Simple', about: 'Only mafia, a Doctor, a Detective and townies', opts: { simple: true } },
  chaos: { name: 'Chaos', about: 'A Maniac on the loose and a special role for almost everybody', opts: { chaos: true } },
  speed: { name: 'Speed', about: 'Short nights and 30 seconds to talk', opts: { fast: true, time: 30 } },
  secret: { name: 'Secret', about: 'Nobody learns who the dead really were', opts: { hide: true } },
};
export const rules = {
  hide: ['Hidden roles', 'Roles stay secret until the end'],
  anon: ['Secret votes', 'You see how many votes, not who voted'],
  direct: ['No second vote', 'Most votes and you are out, without a yes or no'],
  quiet: ['Quiet nights', 'In a group: messages at night, and of players who are out, are removed'],
  fair: ['No store items', 'Everybody plays with bare hands'],
};

const fail = (text) => { throw new Error(text); };
const LEN = { night: [45, 25], vote: [45, 25], judge: [25, 15], bomb: [20, 15] };
export const isMafia = (g, s) => ROLES[g.roles[s]]?.team === 'mafia';
export const living = (g) => g.roles.map((_, s) => s).filter((s) => g.alive[s]);
const busy = (g) => living(g).filter((s) => ROLES[g.roles[s]].night);
const pickOne = (list, rnd) => list[rnd(list.length)];

export function deal(n, opts) {
  const crooks = n < 7 ? 1 : n < 10 ? 2 : n < 14 ? 3 : 4, list = ['don', ...Array(crooks - 1).fill('mafia')];
  const extra = opts.simple ? [['doctor', 5], ['detective', 5]]
    : opts.chaos ? [['doctor', 5], ['detective', 5], ['bomber', 6], ['maniac', 7], ['jester', 8], ['singer', 9], ['witness', 10]]
      : [['doctor', 5], ['detective', 5], ['jester', 7], ['singer', 8], ['bomber', 9], ['witness', 10]];
  for (const [r, from] of extra) if (n >= from) list.push(r);
  while (list.length < n) list.push('townie');
  return list;
}

function phase(g, name) {
  g.phase = name; g.step++;
  g.len = name === 'day' ? g.opts.talk || 60 : LEN[name][g.opts.fast ? 1 : 0] + (name === 'night' && g.day === 1 ? 10 : 0);
}
// gear: what each player brought from the store. Used up items are listed in g.spent.
export function create(n, opts, rnd, gear = []) {
  const roles = deal(n, opts);
  for (let i = n - 1; i > 0; i--) { const j = rnd(i + 1); [roles[i], roles[j]] = [roles[j], roles[i]]; }
  const spent = [], notes = {}, has = (s, k) => !!gear[s]?.includes(k);
  for (const s of roles.map((_, x) => x).filter((x) => has(x, 'lead')).sort(() => rnd(3) - 1)) {
    if (roles[s] !== 'townie') continue;
    const from = roles.map((_, x) => x).filter((x) => roles[x] !== 'townie' && !has(x, 'lead'));
    if (!from.length) break;
    const o = pickOne(from, rnd); [roles[s], roles[o]] = [roles[o], roles[s]];
    spent.push({ s, k: 'lead' }); notes[s] = [{ day: 1, k: 'lead' }];
  }
  const g = { n, gear: { vest: roles.map((_, s) => s).filter((s) => has(s, 'vest')), papers: roles.map((_, s) => s).filter((s) => has(s, 'papers')) }, spent, opts, roles, alive: Array(n).fill(true), day: 1, step: 0, acts: {}, hints: [], votes: {}, judge: null, ready: [], idle: Array(n).fill(0),
    selfHeal: [], found: {}, notes, spoke: [], chat: [], log: [], jest: [], win: null, over: false, turn: -1 };
  phase(g, 'night');
  return g;
}

const use = (g, s, k) => { g.gear[k] = g.gear[k].filter((x) => x !== s); g.spent.push({ s, k }); };
const add = (g, list, x) => list.push({ i: g.lines = (g.lines || 0) + 1, day: g.day, ...x }); // numbered, so the app can put everything in order
const note = (g, s, ev, x) => { add(g, g.notes[s] ||= [], x); ev.push({ e: 'note', s, ...x }); };
function bury(g, s, why, ev) {
  if (!g.alive[s]) return;
  g.alive[s] = false;
  const r = g.opts.hide ? null : g.roles[s];
  add(g, g.log, { s, r, why });
  ev.push({ e: 'out', s, r, why });
}
function heir(g, ev) { // a dead Don is replaced
  const gang = living(g).filter((s) => isMafia(g, s));
  if (gang.length && !gang.some((s) => g.roles[s] === 'don')) { g.roles[gang[0]] = 'don'; note(g, gang[0], ev, { k: 'don' }); }
}
function finished(g, ev) {
  const all = living(g), gang = all.filter((s) => isMafia(g, s)), mad = all.filter((s) => g.roles[s] === 'maniac');
  g.win = !all.length ? 'nobody' : mad.length && all.length <= 2 ? 'maniac' : !gang.length && !mad.length ? 'town' : gang.length && !mad.length && gang.length * 2 >= all.length ? 'mafia' : g.day > 25 ? 'nobody' : null;
  if (!g.win) return false;
  g.over = true; g.phase = 'over';
  ev.push({ e: 'over', win: g.win });
  return true;
}

function dawn(g, rnd, ev) {
  const a = g.acts, by = (r) => living(g).filter((s) => g.roles[s] === r && a[s]);
  const held = new Set(by('singer').map((s) => a[s].to));
  for (const s of held) if (ROLES[g.roles[s]].night) note(g, s, ev, { k: 'held' });
  const free = (s) => !held.has(s), hits = new Map(), hit = (to, why) => { if (!hits.has(to)) hits.set(to, why); };
  const gang = living(g).filter((s) => isMafia(g, s) && a[s] && free(s)), boss = gang.find((s) => g.roles[s] === 'don');
  if (gang.length) {
    const count = {}; for (const s of gang) count[a[s].to] = (count[a[s].to] || 0) + 1;
    hit(boss != null ? a[boss].to : +Object.keys(count).sort((x, y) => count[y] - count[x])[0], 'mafia');
  }
  for (const s of by('maniac').filter(free)) hit(a[s].to, 'maniac');
  for (const s of by('detective').filter(free)) if (a[s].k === 'shoot') hit(a[s].to, 'detective');
  for (const s of by('doctor').filter(free)) { if (a[s].to === s) g.selfHeal.push(s); if (hits.delete(a[s].to)) { ev.push({ e: 'saved' }); note(g, s, ev, { k: 'saved', to: a[s].to }); } }
  for (const s of g.gear.vest.filter((x) => hits.has(x))) { hits.delete(s); use(g, s, 'vest'); ev.push({ e: 'vest' }); note(g, s, ev, { k: 'vest' }); }
  for (const s of by('detective').filter(free)) if (a[s].k === 'check') {
    const to = a[s].to; let r = g.roles[to];
    if (g.gear.papers.includes(to) && (isMafia(g, to) || r === 'maniac' || r === 'jester')) { r = r === 'jester' ? 'mafia' : 'townie'; use(g, to, 'papers'); note(g, to, ev, { k: 'papers' }); }
    (g.found[s] ||= {})[to] = ROLES[r].team === 'mafia' || r === 'maniac'; note(g, s, ev, { k: 'check', to, r });
  }
  for (const s of by('witness').filter(free)) note(g, s, ev, { k: 'saw', to: a[s].to, who: living(g).filter((x) => x !== s && a[x]?.to === a[s].to && free(x)) });
  ev.push({ e: 'day', day: g.day });
  for (const [s, why] of hits) bury(g, s, why, ev);
  for (const s of living(g)) if (g.idle[s] >= 2) bury(g, s, 'sleep', ev);
  heir(g, ev);
  g.ready = [];
  if (!finished(g, ev)) phase(g, 'day');
}
function night(g, ev) {
  heir(g, ev);
  if (finished(g, ev)) return;
  g.day++; g.acts = {}; g.hints = []; g.votes = {}; g.judge = null;
  phase(g, 'night');
  ev.push({ e: 'night', day: g.day });
}
function out(g, s, ev) {
  if (g.roles[s] === 'jester') g.jest.push(s);
  bury(g, s, 'vote', ev);
  if (g.roles[s] === 'bomber' && living(g).length > 1) { g.bomb = s; phase(g, 'bomb'); ev.push({ e: 'bomb', s }); } else night(g, ev);
}
export const tally = (g) => { const c = {}; for (const to of Object.values(g.votes)) c[to] = (c[to] || 0) + 1; return c; };

export function tick(g, rnd) {
  const ev = [];
  if (g.over) return ev;
  if (g.phase === 'night') dawn(g, rnd, ev);
  else if (g.phase === 'day') { g.votes = {}; phase(g, 'vote'); ev.push({ e: 'vote' }); } else if (g.phase === 'vote') {
    for (const s of living(g)) g.idle[s] = s in g.votes ? 0 : g.idle[s] + 1;
    const c = tally(g), top = Object.keys(c).sort((x, y) => c[y] - c[x]), who = +top[0];
    if (!top.length || who < 0 || c[top[0]] === c[top[1]]) { add(g, g.log, { why: 'split' }); ev.push({ e: 'split' }); night(g, ev); } else if (g.opts.direct) out(g, who, ev);
    else { g.judge = { who, say: {} }; phase(g, 'judge'); ev.push({ e: 'judge', s: who, n: c[who] }); }
  } else if (g.phase === 'judge') {
    const { who, say } = g.judge, yes = Object.values(say).filter(Boolean).length, no = Object.values(say).length - yes;
    ev.push({ e: 'judged', s: who, yes, no, out: yes > no });
    if (yes > no) out(g, who, ev); else { add(g, g.log, { s: who, why: 'spared' }); night(g, ev); }
  } else if (g.phase === 'bomb') {
    const angry = Object.keys(g.judge?.say || {}).map(Number).filter((s) => g.judge.say[s] && g.alive[s]);
    boom(g, pickOne(angry.length ? angry : living(g), rnd), ev);
  }
  return ev;
}
function boom(g, to, ev) { g.bomb = null; bury(g, to, 'bomb', ev); night(g, ev); }

// people: the living who are neither a computer nor away. Only they decide when the talking ends.
export const ready = (g, people = living(g)) => !g.over && (g.phase === 'night' ? busy(g).every((s) => g.acts[s]) : g.phase === 'vote' ? living(g).every((s) => s in g.votes)
  : g.phase === 'judge' ? living(g).every((s) => s === g.judge.who || s in g.judge.say) : g.phase === 'day' ? !people.length || g.ready.filter((s) => people.includes(s)).length * 2 > people.length : false);

export function act(g, s, m, rnd) {
  const { a, to, k } = m, there = Number.isInteger(to) && g.alive[to] === true;
  if (g.over) fail('This game is over');
  if (a === 'bomb') {
    if (g.phase !== 'bomb' || g.bomb !== s) fail('Not now');
    if (!there) fail('Pick somebody who is still here');
    const ev = []; boom(g, to, ev); return ev;
  }
  if (!g.alive[s]) fail('You are out of this game');
  if (a === 'night') {
    const r = g.roles[s];
    if (g.phase !== 'night') fail('Wait for the night');
    if (!ROLES[r].night) fail('You sleep at night');
    if (!there) fail('Pick somebody who is still here');
    if (to === s && r !== 'doctor') fail('Pick somebody else');
    if (isMafia(g, s) && isMafia(g, to)) fail('That is one of yours');
    if (to === s && g.selfHeal.includes(s)) fail('You already looked after yourself once');
    if (r === 'detective' && k !== 'check' && k !== 'shoot') fail('Check or shoot?');
    g.acts[s] = r === 'detective' ? { to, k } : { to };
    const ev = [], h = isMafia(g, s) ? 'mafia' : r;
    if (isMafia(g, s)) ev.push({ e: 'plan', s, to });
    if (!g.hints.includes(h)) { g.hints.push(h); if (!g.opts.hide) ev.push({ e: 'hint', r: h }); }
    return ev;
  }
  if (a === 'vote') {
    if (g.phase !== 'vote') fail('It is not time to vote');
    if (to !== -1 && !there) fail('Pick somebody who is still here');
    if (to === s) fail('You cannot vote for yourself');
    g.votes[s] = to;
    return [{ e: 'voted', s, to }];
  }
  if (a === 'judge') {
    if (g.phase !== 'judge') fail('It is not time to vote');
    if (g.judge.who === s) fail('This one is about you');
    if (k !== 'yes' && k !== 'no') fail('Yes or no?');
    g.judge.say[s] = k === 'yes';
    return [{ e: 'said', s }];
  }
  if (a === 'ready') {
    if (g.phase !== 'day') fail('Not now');
    if (g.ready.includes(s)) return [];
    g.ready.push(s);
    return [{ e: 'ready', s }];
  }
  fail('Unknown move');
}

// Words: the town by day, the mafia among themselves at night, one last sentence for the dead.
export function speak(g, s, text) {
  let to = 'all', last = false;
  if (!g.over) {
    if (!g.alive[s]) { if (g.spoke.includes(s)) to = 'dead'; else { g.spoke.push(s); last = true; } } else if (g.phase === 'night') { if (!isMafia(g, s)) fail('The town is asleep'); to = 'mafia'; }
  }
  add(g, g.chat, { s, text, to, ...(last ? { last } : {}) });
  if (g.chat.length > 80) g.chat.shift();
  return [{ e: last ? 'last' : 'chat', s, text, to }];
}
const hears = (g, s, to) => to === 'all' || g.over || (s >= 0 && (to === 'mafia' ? isMafia(g, s) : !g.alive[s]));

export const forced = () => null;
export const span = () => 0;

// What a computer player does in this phase, null if there is nothing to do.
export function bot(g, s, rnd) {
  if (g.over) return null;
  const all = living(g), rest = all.filter((x) => x !== s), bad = isMafia(g, s), knows = g.found[s] || {}, enemy = rest.filter((x) => knows[x] === true);
  if (g.phase === 'bomb') return g.bomb === s ? { a: 'bomb', to: pickOne(all, rnd) } : null;
  if (!g.alive[s]) return null;
  if (g.phase === 'night') {
    if (g.acts[s] || !ROLES[g.roles[s]].night) return null;
    if (bad) { const mate = all.find((x) => x !== s && isMafia(g, x) && g.acts[x]); return { a: 'night', to: mate != null && rnd(10) < 9 ? g.acts[mate].to : pickOne(rest.filter((x) => !isMafia(g, x)), rnd) }; }
    if (g.roles[s] === 'detective') { if (enemy.length) return { a: 'night', k: 'shoot', to: enemy[0] }; const open = rest.filter((x) => !(x in knows)); return { a: 'night', k: 'check', to: pickOne(open.length ? open : rest, rnd) }; }
    if (g.roles[s] === 'doctor' && !g.selfHeal.includes(s) && rnd(4) === 0) return { a: 'night', to: s };
    return { a: 'night', to: pickOne(rest, rnd) };
  }
  if (g.phase === 'vote') {
    if (s in g.votes) return null;
    if (enemy.length) return { a: 'vote', to: enemy[0] };
    const ok = rest.filter((x) => (bad ? !isMafia(g, x) : knows[x] !== false)), c = tally(g), lead = ok.filter((x) => c[x]).sort((x, y) => c[y] - c[x])[0];
    if (!ok.length || (!bad && rnd(10) === 0)) return { a: 'vote', to: -1 };
    return { a: 'vote', to: lead != null && rnd(10) < 6 ? lead : pickOne(ok, rnd) };
  }
  if (g.phase === 'judge') {
    const w = g.judge.who;
    if (w === s || s in g.judge.say) return null;
    return { a: 'judge', k: (bad ? !isMafia(g, w) : w in knows ? knows[w] : rnd(10) < 7) ? 'yes' : 'no' };
  }
  return null;
}

export function view(g, s) {
  const mine = s != null && s >= 0, bad = mine && isMafia(g, s);
  const show = (x) => g.over || x === s || (!g.alive[x] && !g.opts.hide) || (bad && isMafia(g, x));
  const acts = {}; for (const [x, v] of Object.entries(g.acts)) if (+x === s || (bad && isMafia(g, +x))) acts[x] = v;
  const left = {}; if (!g.opts.hide) for (const x of living(g)) left[g.roles[x]] = (left[g.roles[x]] || 0) + 1;
  const say = Object.values(g.judge?.say || {});
  return {
    n: g.n, opts: g.opts, phase: g.phase, step: g.step, day: g.day, turn: -1, over: g.over, win: g.win, jest: g.over ? g.jest : [],
    alive: g.alive, roles: g.roles.map((r, x) => (show(x) ? r : null)), left, acts, selfHeal: mine && g.selfHeal.includes(s), hints: g.opts.hide ? [] : g.hints,
    votes: g.opts.anon ? (mine && s in g.votes ? { [s]: g.votes[s] } : {}) : g.votes, tally: tally(g), voted: Object.keys(g.votes).map(Number),
    judge: g.judge && { who: g.judge.who, yes: say.filter(Boolean).length, no: say.filter((x) => !x).length, me: mine ? g.judge.say[s] : undefined },
    bomb: g.phase === 'bomb' ? g.bomb : null, ready: g.ready, notes: mine ? g.notes[s] || [] : [], log: g.log.slice(-40), spoke: mine && g.spoke.includes(s),
    chat: g.chat.filter((c) => hears(g, s, c.to)),
  };
}
// Private events reach only the people they are for; the app gets all it needs from view().
export function seen(e, s, g) {
  if (e.e === 'note') return e.s === s ? e : null;
  if (e.e === 'plan') return s >= 0 && isMafia(g, s) ? e : null;
  if (e.e === 'chat') return hears(g, s, e.to) ? e : null;
  if (e.e === 'voted' && g.opts.anon && e.s !== s) return { e: 'voted' };
  return e;
}

export const winners = (g) => g.roles.map((_, s) => s).filter((s) => g.jest.includes(s) || (g.win === 'maniac' ? g.roles[s] === 'maniac' && g.alive[s] : ROLES[g.roles[s]].team === g.win));
export const through = (g, s) => !g.alive[s]; // whose game is over for good
export function result(g) {
  if (!g.over) return null;
  const best = winners(g);
  return [best, g.roles.map((_, s) => s).filter((s) => !best.includes(s))];
}
