// Mafia: at night you sit in front of the cameras, by day it is in the paper.
import { h, fill, icon, ava, sheet, closeSheet, sfx, buzz, wait, svg } from './ui.js';
import { ROLES, MAFIA_HINT, WINS } from './roles.js';

const TEAM = { town: 'Town', mafia: 'Mafia', alone: 'On your own' };
const face = (r, cls = '') => h('img.rf', { cls, src: `/img/role-${r}.webp`, alt: ROLES[r].name, draggable: 'false' });
export const roleCard = (r, more) => h('div.rcard', { 'data-team': ROLES[r].team }, face(r), h('div.grow', null, h('b', null, ROLES[r].name), h('span', null, TEAM[ROLES[r].team]), h('p', null, ROLES[r].about), more));
export const allRoles = () => h('div.roles', null, Object.keys(ROLES).map((r) => roleCard(r)));

export function mount(ctx, v) {
  let how = 'check', step = -1, last = 0, seen = 0;
  const title = h('h1'), sub = h('div.mf-sub'), clock = h('div.mf-clock'), mast = h('div.grow'), bar = h('i');
  const top = h('div.mf-top', null, h('div.mf-mast', null, mast, clock), title, sub, h('div.mf-bar', null, bar));
  const grid = h('div.mf-grid'), todo = h('div.mf-do'), feed = h('div.mf-feed'), mine = h('button.mf-me', { 'aria-label': 'My role', onclick: () => showRole() });
  const input = h('input', { maxlength: 300, autocomplete: 'off', enterkeyhint: 'send', 'aria-label': 'Message', onkeydown: (e) => { if (e.key === 'Enter') say(); } });
  const talk = h('div.mf-talk', null, mine, input, h('button.icon', { 'aria-label': 'Send', onclick: () => say() }, icon('send')));
  const root = h('div.mf', null, top, grid, todo, feed, talk);
  ctx.root.append(root);
  const nm = (x, s) => (s === x.you ? 'You' : x.seats[s].name);

  function say() { const text = input.value.trim(); if (!text) return input.focus(); ctx.send({ t: 'chat', text }); input.value = ''; }
  function showRole() {
    const g = v.g, r = v.you >= 0 && g.roles[v.you];
    if (!r) return sheet([h('h2', null, 'Who is who'), allRoles()], { w: 'mafia' });
    const mates = ROLES[r].team === 'mafia' ? g.roles.map((x, s) => s).filter((s) => s !== v.you && g.roles[s] && ROLES[g.roles[s]].team === 'mafia') : [];
    sheet([h('div.reveal', { 'data-team': ROLES[r].team }, face(r), h('div.small', null, `${TEAM[ROLES[r].team]}. You are`), h('h1', null, ROLES[r].name), h('p', null, ROLES[r].about),
      mates.length > 0 && h('div.mates', null, h('b', null, 'With you'), mates.map((s) => h('div.row', null, ava(v.seats[s], 32), h('span', null, `${v.seats[s].name}, ${ROLES[g.roles[s]].name}`))))),
    h('button.btn.red', { onclick: closeSheet }, 'Got it'), h('button.btn', { style: { 'margin-top': '8px' }, onclick: () => sheet([h('h2', null, 'Who is who'), allRoles()], { w: 'mafia' }) }, 'All roles')], { w: 'mafia' });
  }

  // What a tap on somebody does right now, or null.
  function aim(x, s) {
    const g = x.g, me = x.you, r = me >= 0 ? g.roles[me] : null;
    if (x.phase !== 'play' || me < 0 || !g.alive[s]) return null;
    if (g.phase === 'bomb') return g.bomb === me ? { a: 'bomb', to: s } : null;
    if (!g.alive[me]) return null;
    if (g.phase === 'vote') return s === me ? null : { a: 'vote', to: s };
    if (g.phase !== 'night' || !ROLES[r].night) return null;
    if (s === me && (r !== 'doctor' || g.selfHeal)) return null;
    if (s !== me && ROLES[r].team === 'mafia' && g.roles[s]) return null;
    return { a: 'night', to: s, ...(r === 'detective' ? { k: how } : {}) };
  }
  // What the paper prints in the morning.
  function headline(x) {
    const lost = [];
    for (const e of x.g.log.slice().reverse()) { if (!['mafia', 'maniac', 'detective', 'sleep'].includes(e.why)) break; lost.unshift(nm(x, e.s)); }
    if (!lost.length) return x.g.day === 1 ? 'A quiet night' : 'Everybody woke up';
    return lost.length > 2 ? `${lost.length} people are gone` : `${lost.join(' and ')} ${lost.length > 1 || lost[0] === 'You' ? 'are' : 'is'} gone`;
  }
  const cross = () => { const s = svg('<path d="M12 14L88 86M86 11L14 90"/>', '0 0 100 100'); s.setAttribute('class', 'x'); return s; };
  const go = (m) => { if (!ctx.free()) return; buzz(); ctx.act(m); };

  function lines(x) {
    const g = x.g;
    const WHY = { mafia: 'The mafia came by', maniac: 'The Maniac came by', detective: 'The Detective shot first', sleep: 'Slept through two votes and left town', vote: 'Voted out', bomb: 'Went along with the Bomber' };
    const log = g.log.map((e) => ({ i: e.i, el: () => (e.why === 'split' ? h('div.ln', null, 'No agreement. Nobody goes.') : e.why === 'spared' ? h('div.ln', null, `${nm(x, e.s)} ${e.s === x.you ? 'stay' : 'stays'}`)
      : h('div.gone2', null, e.r ? face(e.r) : ava(x.seats[e.s], 36), h('div', null, h('b', null, `${nm(x, e.s)}${e.r ? `, ${ROLES[e.r].name}` : ''}`), h('span', null, WHY[e.why])))) }));
    const notes = g.notes.map((e) => ({ i: e.i || 0, el: () => h('div.secret', null, icon('eye'), h('span', null, { held: () => 'The Singer dropped by. You got nothing done.', check: () => `${nm(x, e.to)}: ${ROLES[e.r].name}`, saved: () => `You saved ${nm(x, e.to)} tonight`, saw: () => (e.who.length ? `At the house of ${nm(x, e.to)}: ${e.who.map((s) => nm(x, s)).join(', ')}` : `Nobody came to the house of ${nm(x, e.to)}`),
      don: () => 'The old Don is gone. Now your word counts.', vest: () => 'Somebody came for you. Your vest took it.', papers: () => 'Somebody asked for your papers, and believed them.', lead: () => 'Your Lead part got you this role' }[e.k]())) }));
    const chat = g.chat.map((c) => ({ i: c.i, el: () => h('div.msg', { cls: `${c.s === x.you ? 'mine' : ''} ${c.to !== 'all' ? c.to : ''} ${c.last ? 'last' : ''}` }, ava(x.seats[c.s], 28), h('div', null, h('b', null, `${nm(x, c.s)}${c.last ? ', last words' : c.to === 'mafia' ? ', to the mafia' : c.to === 'dead' ? ', from the other side' : ''}`), h('span', null, c.text))) }));
    return [...log, ...notes, ...chat].sort((a, b) => a.i - b.i);
  }

  function task(x) {
    const g = x.g, me = x.you, alive = me >= 0 && g.alive[me], r = me >= 0 ? g.roles[me] : null, name = (s) => nm(x, s);
    if (x.phase !== 'play') return ['', []];
    if (g.phase === 'bomb') return [g.bomb === me ? 'Boom. Tap who goes with you' : `${name(g.bomb)} takes somebody along`, []];
    if (me < 0) return [{ night: 'The town is asleep', day: 'The town is talking', vote: 'The town votes', judge: `${name(g.judge?.who)} is up` }[g.phase], []];
    if (g.phase === 'judge') {
      const w = g.judge.who, me2 = g.judge.me;
      return [w === me ? 'It is about you. Say something' : `${name(w)}: out, or not?`, [h('div.verdict', null, ava(x.seats[w], 60), ...(alive && w !== me
        ? [h('button.btn.out', { cls: me2 === true ? 'on' : '', onclick: () => go({ a: 'judge', k: 'yes' }) }, `Out · ${g.judge.yes}`), h('button.btn.keep', { cls: me2 === false ? 'on' : '', onclick: () => go({ a: 'judge', k: 'no' }) }, `Keep · ${g.judge.no}`)]
        : [h('b', null, `Out ${g.judge.yes}`), h('b', null, `Keep ${g.judge.no}`)]))]];
    }
    if (!alive) return ['You are out. Watch how it ends', []];
    if (g.phase === 'night') {
      const a = g.acts[me];
      if (!ROLES[r].night) return ['You sleep. Morning comes soon', []];
      return [a ? `${r === 'detective' ? (a.k === 'shoot' ? 'You shoot ' : 'You check ') : 'Tonight: '}${a.to === me ? 'yourself' : x.seats[a.to].name}` : ROLES[r].night,
        r === 'detective' ? [h('div.seg', null, ['check', 'shoot'].map((k) => h('button', { cls: how === k ? 'on' : '', onclick: () => { how = k; buzz('tick'); render(v); } }, icon(k === 'check' ? 'look' : 'aim'), k === 'check' ? 'Check' : 'Shoot')))] : []];
    }
    if (g.phase === 'day') return ['Who was it? Talk it out', [h('button.btn', { disabled: g.ready.includes(me), onclick: () => go({ a: 'ready' }) }, `Vote now${g.ready.length ? ` · ${g.ready.length}` : ''}`)]];
    const my = g.votes[me];
    return [my == null ? 'Tap who has to go' : my < 0 ? 'You vote for nobody' : `You vote for ${x.seats[my].name}`, [h('button.btn', { cls: my === -1 ? 'on' : '', onclick: () => go({ a: 'vote', to: -1 }) }, `Nobody${g.tally[-1] ? ` · ${g.tally[-1]}` : ''}`)]];
  }

  function render(x) {
    v = x; const g = x.g, over = x.phase !== 'play', dark = g.phase === 'night' || (over && g.win !== 'town'), me = x.you;
    if (g.step !== step) { step = g.step; how = 'check'; }
    root.dataset.at = dark ? 'night' : 'day'; ctx.light(!dark);
    mast.textContent = dark ? `Cam 01 to ${String(g.n).padStart(2, '0')}` : `The Mogger Post, day ${g.day}`;
    title.textContent = over ? WINS[g.win] : { night: `Night ${g.day}`, day: headline(x), vote: 'Who has to go?', judge: 'Last chance', bomb: 'Tick, tick' }[g.phase];
    const [text, buttons] = task(x);
    sub.textContent = text;
    grid.style.setProperty('--n', g.n > 12 ? 5 : g.n < 7 ? 3 : 4); grid.classList.toggle('many', g.n > 12); grid.classList.toggle('few', g.n < 7);
    fill(grid, x.seats.map((p, s) => {
      const m = aim(x, s), r = g.roles[s], picked = g.phase === 'night' ? me >= 0 && g.acts[me]?.to === s : g.phase === 'vote' ? g.votes[me] === s : g.judge?.who === s && g.phase === 'judge';
      const mates = g.phase === 'night' ? Object.entries(g.acts).filter(([o, a]) => +o !== me && a.to === s).length : 0, n = g.phase === 'vote' ? g.tally[s] : 0;
      return h(m ? 'button.cam' : 'div.cam', { 'data-seat': s, cls: `${m ? 'can' : ''} ${picked ? 'pick' : ''} ${g.alive[s] ? '' : 'gone'}`, onclick: m && (() => go(m)) },
        ava(p), !g.alive[s] && !dark && cross(), r && face(r, 'mini'),
        h('div.no', null, !g.alive[s] && dark ? 'No signal' : `${dark ? 'Cam ' : ''}${String(s + 1).padStart(2, '0')}`),
        n > 0 ? h('i.cnt2', null, n) : mates > 0 && h('i.cnt2', null, icon('aim')), g.phase === 'vote' && g.voted.includes(s) && h('i.did', null, icon('check')),
        h('div.nm', null, h('div.cut', null, s === me ? 'You' : p.name), (r || !g.alive[s] || (p.auto && !p.bot)) && h('div.tag.cut', null, r ? ROLES[r].name : !g.alive[s] ? 'Gone' : 'Away')));
    }));
    fill(todo, buttons); todo.hidden = !buttons.length;
    const list = lines(x), hints = g.phase === 'night' && !over ? g.hints : [];
    if (list.length + hints.length !== last || seen !== g.step) {
      last = list.length + hints.length; seen = g.step;
      fill(feed, list.length || hints.length ? '' : h('div.ln', null, 'Trust nobody.'), list.slice(-70).map((l) => l.el()), hints.map((k) => h('div.ln.hint', null, k === 'mafia' ? MAFIA_HINT : ROLES[k].hint)));
      feed.scrollTop = 1e6;
    }
    const r = me >= 0 && g.roles[me], alive = me >= 0 && g.alive[me], gang = r && ROLES[r].team === 'mafia';
    fill(mine, r ? face(r) : icon('me'));
    const can = me >= 0 && (over || (alive ? (g.phase === 'night' ? gang : !x.group) : true));
    input.disabled = !can;
    input.placeholder = me < 0 ? 'You are watching' : over ? 'Say something' : !alive ? (g.spoke ? 'To the others who are out' : 'Your last words, one message') : g.phase === 'night' ? (gang ? 'To the mafia' : 'The town is asleep') : x.group ? 'Talk in the group' : 'Talk to the town';
    talk.classList.toggle('off', !can);
  }

  const beat = setInterval(() => {
    if (!root.isConnected) return clearInterval(beat);
    const left = v.phase === 'play' ? Math.max(0, v.ends - (performance.now() - v.at)) : 0;
    clock.textContent = left ? `${Math.floor(left / 60000)}:${String(Math.ceil(left / 1000) % 60).padStart(2, '0')}` : '';
    if (Math.ceil(left / 1000) === 60) clock.textContent = '1:00';
    clock.classList.toggle('hot', left > 0 && left < 10000);
    bar.style.width = `${v.total ? Math.min(100, (left / v.total) * 100) : 0}%`;
  }, 200);

  async function play(x) {
    const name = (s) => nm(x, s), big = async (text, s, ms = 950) => { ctx.note(text); sfx(s); await wait(ms); };
    for (const e of x.ev) {
      if (e.e === 'day') { root.dataset.at = 'day'; ctx.light(true); mast.textContent = `The Mogger Post, day ${e.day}`; title.textContent = `Day ${e.day}`; await big('Good morning', 'day'); if (!x.ev.some((y) => y.e === 'out')) await big('Everybody is here', 'item', 900); }
      else if (e.e === 'out') { buzz('heavy'); await big(`${name(e.s)} ${e.s === x.you ? 'are' : 'is'} out`, 'hit', 1100); }
      else if (e.e === 'split') await big('Nobody goes', 'bad', 900);
      else if (e.e === 'judged' && !e.out) await big(`${name(e.s)} ${e.s === x.you ? 'stay' : 'stays'}`, 'item', 900);
      else if (e.e === 'judge') { buzz('medium'); await big(`${name(e.s)} ${e.s === x.you ? 'are' : 'is'} up`, 'uno', 800); }
      else if (e.e === 'vote') { buzz('medium'); await big('Time to vote', 'turn', 700); }
      else if (e.e === 'bomb') await big('Tick, tick', 'uno', 800);
      else if (e.e === 'night') { root.dataset.at = 'night'; ctx.light(false); await big('Night falls', 'night', 900); }
      else if (e.e === 'voted' || e.e === 'said') sfx('card');
      else if ((e.e === 'chat' || e.e === 'last') && e.s !== x.you) sfx('say');
      else if (e.e === 'plan' && e.s !== x.you) { sfx('say'); buzz('tick'); }
    }
  }
  if (v.phase === 'play' && v.you >= 0 && v.g.day === 1 && v.g.phase === 'night' && v.g.alive[v.you]) setTimeout(() => { sfx('night'); showRole(); }, 60);
  return { render, play };
}
export const score = (g, s) => (g.roles[s] ? ROLES[g.roles[s]].name : '');
export const headline = (g) => WINS[g.win];
