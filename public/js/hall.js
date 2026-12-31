// The ranks in the app: the hall with the three best, the boards, a person's card, what a game did to your place, and the end of a week.
import { h, fill, icon, ava, svg, sheet, closeSheet, toast, sfx, buzz } from './ui.js';
import { WORTH, PRIZES, BEST, GROUP, NEED, SAME, LADDER, METAL, title, after, nth, count, left } from './ranks.js';

let S, go; // the state of the app, and what this file needs from it: send, home, tab
export function init(state, tools) { S = state; go = tools; }
const B = { chat: null, game: '', span: 'week', d: null, at: 0, fresh: true }; // the board that is open

// ------------------------------------------------------------ small parts
// Six ranks, six sides of a dice.
const DOTS = [[], [[12, 12]], [[7.4, 7.4], [16.6, 16.6]], [[7.4, 7.4], [12, 12], [16.6, 16.6]], [[7.4, 7.4], [16.6, 7.4], [7.4, 16.6], [16.6, 16.6]], [[7.4, 7.4], [16.6, 7.4], [12, 12], [7.4, 16.6], [16.6, 16.6]], [[7.6, 6.6], [16.4, 6.6], [7.6, 12], [16.4, 12], [7.6, 17.4], [16.4, 17.4]]];
export const side = (level) => LADDER.filter(([n]) => level >= n).length;
export function die(n) {
  const s = svg(`<path fill-rule="evenodd" d="M7 1.500h10A5.500 5.500 0 0122.500 7v10a5.500 5.500 0 01-5.500 5.500H7A5.500 5.500 0 011.500 17V7A5.500 5.500 0 017 1.500z${DOTS[n].map(([x, y]) => `M${x - 2} ${y}a2 2 0 104 0a2 2 0 10-4 0z`).join('')}"/>`, '0 0 24 24');
  s.setAttribute('class', 'rk-die'); s.setAttribute('aria-hidden', 'true');
  return s;
}
const face = (p) => ava(p, 0, '', true), pic = (name) => h('img', { src: `/img/ranks/${name}.webp`, alt: '', draggable: 'false' });
const coins = (n) => h('em.rk-coin', null, h('img', { src: '/img/item-coin.webp', alt: '' }), n, h('span.rk-sr', null, ' coins'));
const move = (u) => (u.was === undefined || u.was === u.place ? null : !u.was ? h('i.rk-mv.new', null, 'New') : h('i.rk-mv', { cls: u.was > u.place ? 'up' : 'down', 'aria-label': `${Math.abs(u.was - u.place)} ${u.was > u.place ? 'up' : 'down'}` }, icon(u.was > u.place ? 'up' : 'down'), Math.abs(u.was - u.place)));
const ends = () => (B.d?.ends ?? S.me.week.ends) - (performance.now() - (B.d ? B.at : S.me.at || 0)); // how long this week still has
const closing = (ms) => new Date(Date.now() + ms).toLocaleString('en', { weekday: 'long', hour: 'numeric', minute: '2-digit' }); // in the time of whoever reads it
const ago = (s) => (s < 90 ? 'just now' : s < 5400 ? `${count(Math.round(s / 60), 'minute')} ago` : s < 129600 ? `${count(Math.round(s / 3600), 'hour')} ago` : `${count(Math.round(s / 86400), 'day')} ago`);
const board = (t) => (t.game ? S.games[t.game]?.title || t.game : t.board || 'Everyone');
// The place somebody has this week, in the lobby.
export const tag = (s) => s.place > 0 && h('i.rk-at', { cls: s.place < 4 ? `m${s.place}` : '' }, nth(s.place));
export const aim = (v) => v.best && h('p.rk-aim', null, v.best.s === v.you ? `You are ${nth(v.best.place)} this week. Whoever finishes ahead of you gets ${WORTH.upset} XP extra` : [h('b', null, v.seats[v.best.s].name), ` is ${nth(v.best.place)} this week. Finish ahead of them for ${WORTH.upset} XP extra`]);

// ------------------------------------------------------------ the hall
const SPOT = [[35.77, 32.04, 28.45, 40.22], [4.7, 39.94, 25.97, 35.19], [69.34, 44.97, 25.97, 35.19]]; // the windows in the picture, in percent
function hall(top, { head, sub, note, line, prize, cls }) {
  const spot = (i) => {
    const u = top[i], [x, y, w, t] = SPOT[i], open = !!u?.key;
    return h(open ? 'button.rk-spot' : 'div.rk-spot', { cls: `m${i + 1}`, style: { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${t}%` }, onclick: open ? () => who(u) : null },
      h('div.rk-win', null, u ? face(u) : h('span.rk-free', null, 'Free'), h('i.rk-no', null, i + 1)), h('b.cut', null, u ? (u.key === S.me.key ? 'You' : u.name) : `${nth(i + 1)} place`), u && h('span', null, line(u)), prize && coins(prize[i]));
  };
  return [h('div.rk-when', null, h('b', null, head), h('span', null, sub, note && h('span', null, note))), h('div.rk-hall', { cls }, [1, 0, 2].map(spot))];
}

// ------------------------------------------------------------ the tab
export function load(o = {}) {
  Object.assign(B, o); if (B.chat == null) B.chat = S.me.week.chat;
  go.send({ t: 'board', chat: B.chat, game: B.game, span: B.span }, true);
}
export function open(chat) { Object.assign(B, { chat, game: '', span: 'week', fresh: true }); go.tab('rank'); }
export function view() {
  const d = B.d, groups = d?.groups || (S.me.week.chat ? [{ key: S.me.week.chat, title: S.me.week.title }] : []), span = d?.span || B.span, list = d?.list || [], waiting = !d || d.chat !== B.chat || d.game !== B.game || d.span !== B.span;
  const set = (o) => { buzz('tick'); B.fresh = true; load(o); go.home(); }, chip = (on, text, o) => h('button.chip', { cls: on ? 'on' : '', onclick: () => set(o) }, text), show = B.fresh && !waiting; if (show) B.fresh = false;
  requestAnimationFrame(() => { const row = document.querySelector('.rk-row'), on = row?.querySelector('.on'); if (on && (on.offsetLeft < row.scrollLeft || on.offsetLeft + on.offsetWidth > row.scrollLeft + row.clientWidth)) row.scrollLeft = on.offsetLeft - 14; }); // the group that is open is in sight
  const week = span === 'week', time = ends(), game = d?.game && S.games[d.game].title;
  return h('div.rk', { cls: `${waiting ? 'wait' : ''} ${show ? 'show' : ''}`, 'data-ends': '' },
    groups.length > 0 && h('div.rk-row', null, groups.map((g) => chip(B.chat === g.key, g.title, { chat: g.key })), chip(!B.chat, 'Everyone', { chat: '' })),
    h('div.rk-bar', null, h('div.seg', { role: 'group' }, [['week', 'This week'], ['all', 'All time'], ['past', 'Winners']].map(([k, t]) => h('button', { cls: B.span === k ? 'on' : '', 'aria-pressed': String(B.span === k), onclick: () => B.span !== k && set({ span: k, ...(k === 'past' ? { game: '' } : {}) }) }, t))), h('button.icon', { 'aria-label': 'How the ranks work', onclick: info }, icon('rules'))),
    span === 'past' ? winners(d) : [
      hall(list, { head: game || (week ? `Week ${d?.week || S.me.week.week}` : 'All time'), sub: week ? `${left(time)} left` : 'Every game so far', note: d?.people > 0 && count(d.people, 'player'), line: (u) => `${u.xp} XP`, prize: week && !d?.game && (d?.chat ? GROUP : PRIZES) }),
      d && mine(d),
      d && h('h2.sec', null, 'Best in each game'), d && h('div.rk-games', null, [['', { title: 'All games' }], ...Object.entries(S.games)].map(([k, g]) => { const top = d.leaders[k]; return h('button.rk-g', { cls: B.game === k ? 'on' : '', 'aria-pressed': String(B.game === k), onclick: () => set({ game: k }) }, h('div', null, k ? h('img', { src: `/img/${k}-t.jpg`, alt: '' }) : h('span', null, die(6)), top && ava(top, 26)), h('b.cut', null, g.title), h('span.cut', null, k ? (top ? (top.key === S.me.key ? 'You' : top.name) : 'Nobody yet') : 'Together')); })),
      week && !d?.chat && d?.game && h('p.rk-hint', null, `Whoever is first in ${game} when the week ends gets a trophy and ${BEST} coins.`),
      list.length > 3 && h('div.list.rk-list', null, list.slice(3).map((u) => h('button.li', { cls: u.key === S.me.key ? 'me' : '', onclick: () => who(u) }, h('div.num', null, u.place), ava(u, 40), h('div.grow', null, h('div.cut', null, h('b', null, u.name)), h('div.rk-sub', null, die(side(u.level)), h('span.cut', null, title(u.level)))), move(u), h('b.rk-xp', null, u.xp, h('small', null, ' XP'))))),
      d?.latest?.length > 0 && [h('h2.sec', null, 'Latest games'), h('div.list', null, d.latest.map((x) => h('div.li', null, S.games[x.game] && h('img', { src: `/img/${x.game}-t.jpg`, alt: '', width: 40, height: 40, style: { 'border-radius': '8px' } }), h('div.grow', null, h('div.cut', null, h('b', null, x.key === S.me.key ? 'You' : x.name || 'The computer'), ' won'), h('div.small.dim', null, `${S.games[x.game]?.title || 'Archived game'} · ${count(x.people, 'person', 'people')} · ${ago(x.ago)}`)), x.xp > 0 && h('b.rk-xp', null, `+${x.xp}`, h('small', null, ' XP')))))],
      d && !list.length && h('p.rk-hint', null, 'Nobody is on this board yet. The first game with other people takes the first place.'),
      d && list.length > 0 && list.length < NEED && week && h('p.rk-hint', null, `This board gives out trophies as soon as ${NEED} people are on it.`),
      d && !groups.length && h('p.rk-hint', null, 'Every group has a board of its own. Send /play in your group, finish a game, and it shows up here.'),
    ]);
}
// How you stand, and what it takes to get further.
function mine(d) {
  const m = d.me, play = h('button.btn.bone', { onclick: () => go.tab('play') }, 'Play');
  if (!m) return h('div.rk-me.none', null, h('div.grow', null, h('b', null, S.me.hidden ? 'You are hidden from the ranks' : 'You are not on this board yet'), h('span', null, S.me.hidden ? 'Turn that off in your profile to take part' : 'One game with other people is enough')), !S.me.hidden && play);
  const n = m.next, b = m.behind;
  return h('button.rk-me', { onclick: () => who(n || b) }, h('div.rk-num', null, m.place), h('div.grow', null,
    h('b', null, n ? [`${n.xp} XP to pass `, h('span', null, n.name)] : b ? `You lead by ${b.xp - 1} XP` : 'You are first'),
    h('div.rk-line', null, h('i', { style: { width: `${n ? Math.max(4, (m.xp / (m.xp + n.xp)) * 100) : 100}%` } })),
    h('span', null, b ? (b.xp > 1 ? `${b.name} is ${b.xp - 1} XP behind you` : `${b.name} has just as many as you`) : `${m.xp} XP from ${count(m.games, 'game')}`)), move(m));
}
function winners(d) {
  if (!d?.past?.length) return [hall([], { head: 'Winners', sub: 'Nobody yet', cls: 'empty' }), h('p.rk-hint', null, `The first trophies are given out on ${closing(ends())}. A board needs at least ${NEED} people for that.`)];
  return d.past.map((w) => h('div.rk-week', null, h('div.rk-wh', null, h('b', null, `Week ${w.week}`), h('span', null, `${new Date(w.end * 1000).toLocaleDateString('en', { day: 'numeric', month: 'short' })} · ${count(w.people, 'player')}`)), three(w.top)));
}
const three = (top) => h('div.rk-three', null, top.map((u) => h(u.key ? 'button' : 'div', { cls: `m${u.place}`, onclick: u.key ? () => who(u) : null }, h('div.rk-win', null, face(u), h('i.rk-no', null, u.place)), h('b.cut', null, u.name), h('span', null, `${u.xp} XP`))));

// ------------------------------------------------------------ how it works
export function info() {
  const part = (a, b) => h('div.li', null, h('div.grow', null, a), h('b', null, b)), prize = (name, text, list) => h('div.rk-prize', null, h('b', null, name), h('p', null, text), h('div', null, list.map((n, i) => h('span', null, pic(METAL[i + 1]), coins(n)))));
  sheet([h('h2', null, 'How the ranks work'), h('p', null, 'Play with other people and collect XP. The board starts from zero every week, so everybody has a chance.'),
    h('h2.sec', null, 'What a game gives'), h('div.list.rk-parts', null, part('Each person who finishes behind you', `+${WORTH.each}`), part('A win', `+${WORTH.win}`), part('Playing to the end', `+${WORTH.done}`), part('A long game counts more', `up to ×${WORTH.most}`), part('Finishing ahead of the best placed person at the table', `+${WORTH.upset}`)),
    h('p.small.dim', { style: { margin: '10px 0 0' } }, `Whoever leaves early gets nothing. Games only against the computer count for your level, not for the board. Two people alone: ${SAME} games a day count.`),
    h('h2.sec', null, 'Prizes'), h('p', null, `The week ends on ${closing(ends())}. A board needs at least ${NEED} people.`),
    prize('Everyone', `The best of all groups together. Places 4 to 10 get ${PRIZES[9]} coins each.`, PRIZES.slice(0, 3)), prize('Your group', 'Every group has a board of its own. If you win in several, the best one pays.', GROUP), prize('Best in a game', 'One trophy for every game.', [BEST]),
    h('h2.sec', null, 'Six ranks'), h('p', null, 'All XP you ever got make your level. It never goes down.'), ladder(S.me.level.n), h('button.btn', { style: { 'margin-top': '14px' }, onclick: closeSheet }, 'Got it')]);
}
const ladder = (level) => h('div.rk-ladder', null, LADDER.map(([n, name], i) => h('div', { cls: side(level) === i + 1 ? 'on' : level < n ? 'off' : '' }, pic(`rank${i + 1}`), h('b', null, name), h('span', null, `Level ${n}`))));

// ------------------------------------------------------------ a person
let card = null;
const badge = (level) => h('div.rk-ti', null, pic(`rank${side(level)}`), h('div', null, h('b', null, title(level)), h('span', null, `Level ${level}`)));
const top = (m) => h('div.rk-p', { cls: m.medal ? `m${m.medal}` : '' }, h('div.rk-win', null, face(m), m.medal && h('i.rk-no', null, m.medal)), h('div.grow', null, h('h2', null, m.name), m.level?.n && badge(m.level.n), m.here && m.key !== S.me.key && h('div.rk-on', null, 'In the app now')));
const stats = (list) => h('div.stat', null, list.map(([a, b, c]) => h('div', null, h('b', null, a), h('span', null, b), c && h('span.cut', null, c))));
const shelf = (list) => h('div.rk-shelf', null, list.map((t) => h('div', null, h('div', null, pic(METAL[Math.min(3, t.place)]), t.game && h('img.g', { src: `/img/${t.game}-t.jpg`, alt: '' })), h('b', null, t.game ? 'Best' : nth(t.place)), h('span', null, board(t)), h('span', null, `Week ${t.week}`))));
const won = (m) => m.games.reduce((a, g) => a + (g.wins || 0), 0);
export function who(p) {
  if (!p?.key) return;
  buzz('tick'); const box = sheet([top({ key: p.key, name: p.name, medal: p.medal, level: p.level?.n ? p.level : { n: p.level || 0 } }), h('div.rk-load')], { onclose: () => { card = null; } });
  card = { key: p.key, box }; go.send({ t: 'who', key: p.key, chat: B.chat ?? S.me.week.chat });
}
function show(m) {
  if (card?.key !== m.key) return;
  if (!m.level) return fill(card.box, top(m), h('p', { style: { margin: '14px 0' } }, `${m.name} is hidden from the ranks.`), h('button.btn', { onclick: closeSheet }, 'Close'));
  const you = m.key === S.me.key, d = m.duel, best = m.games.filter((g) => S.games[g.game]).slice(0, 3);
  fill(card.box, top(m), stats([[m.place ? nth(m.place) : 'None', 'This week', m.board || 'Everyone'], [won(m), 'Games won'], [m.best, 'Best streak']]),
    d && h('div.rk-duel', null, h('p', null, 'When you both play, who finishes ahead?'), h('div', null, h('b', null, d.won), h('i', { style: { '--p': `${(d.won / (d.won + d.lost)) * 100}%` } }), h('b', null, d.lost)), h('div', null, h('span', null, 'You'), h('span.cut', null, m.name))),
    m.trophies.length > 0 && [h('h2.sec', null, count(m.trophies.length, 'trophy', 'trophies')), shelf(m.trophies)],
    best.length > 0 && [h('h2.sec', null, 'Best games'), h('div.list', null, best.map((g) => h('div.li', null, h('img', { src: `/img/${g.game}-t.jpg`, alt: '', width: 40, height: 40, style: { 'border-radius': '8px' } }), h('div.grow', null, h('b', null, S.games[g.game].title), h('div.small.dim', null, `${count(g.wins, 'win')} in ${count(g.played, 'game')}`)), h('b.rk-xp', null, g.xp, h('small', null, ' XP')))))],
    !you && (m.quiet ? h('p.rk-hint', null, `${m.name} does not take challenges right now.`) : h('div.rk-do', null, h('button.btn.red', { onclick: () => dare(m) }, icon('bolt'), 'Challenge'))));
}
function dare(m) {
  sheet([h('h2', null, `Challenge ${m.name}`), h('p', null, `Pick a game. A table opens and ${m.here ? 'they see it at once' : 'the bot asks them to sit down'}.`), h('div.rk-pick', null, Object.entries(S.games).map(([k, g]) => h('button', { onclick: () => { closeSheet(); buzz('medium'); go.send({ t: 'dare', key: m.key, game: k }); } }, h('img', { src: `/img/${k}-t.jpg`, alt: '' }), h('span', null, g.title))))]);
}
function dared(m) {
  const g = S.games[m.game]; if (!g) return; document.querySelector('.rk-dared')?.remove();
  const el = h('div.rk-dared', { role: 'alert' }, ava(m.from, 44), h('div.grow', null, h('b.cut', null, `${m.from.name} challenges you`), h('span', null, g.title)), h('button.btn.bone', { onclick: () => { el.remove(); closeSheet(); go.send({ t: 'join', code: m.code }); } }, 'Play'), h('button.icon', { 'aria-label': 'Not now', onclick: () => el.remove() }, icon('close')));
  document.body.append(el); sfx('turn'); buzz('medium'); setTimeout(() => el.remove(), 45000);
}

// ------------------------------------------------------------ the profile and the first page
export const mePart = (m) => { const n = after(m.level.n); return [
  h('div.rk-card', null, pic(`rank${side(m.level.n)}`), h('div.grow', null, h('h2', null, title(m.level.n)), h('p', null, `Level ${m.level.n} · ${m.level.need - m.level.have} XP to level ${m.level.n + 1}`), h('div.rk-line', null, h('i', { style: { width: `${(m.level.have / m.level.need) * 100}%` } })), h('p', null, n ? `${n[1]} from level ${n[0]}` : 'There is nothing above you'))),
]; };
export const myShelf = (m) => [h('h2.sec', null, 'Trophies'), m.trophies.length ? shelf(m.trophies) : h('div.rk-none', null, pic('gold'), h('p', null, 'Finish a week in the top three, or as the best in a game, and your first trophy stands here.'))];
export function strip() {
  const w = S.me.week, m = w.me, n = m?.next, time = left(w.ends - (performance.now() - S.me.at)).split(' ');
  if (S.me.hidden) return null;
  return h('button.rk-strip', { onclick: () => open(w.chat) }, h('div.rk-num', null, m ? m.place : icon('rank')), h('div.grow', null, h('b.cut', null, m ? `${nth(m.place)} ${w.title ? `in ${w.title}` : 'this week'}` : `Week ${w.week}${w.people ? ` · ${count(w.people, 'player')}` : ' is open'}`), h('span.cut', null, m ? (n ? `${n.xp} XP to pass ${n.name}` : m.behind ? `${m.behind.name} is ${m.behind.xp - 1} XP behind you` : 'Nobody is close to you') : 'One game puts you on the board')), h('div.rk-left', null, h('b', null, time.slice(0, 2).join(' ')), h('span', null, 'left')));
}

// ------------------------------------------------------------ after a game
export function climb(v) {
  const x = v.how, c = v.climb; if (!x || x.why === 'left') return null;
  const part = (a, b) => h('span', null, a, h('b', null, b)), min = Math.max(1, Math.round(x.min));
  if (x.why) return h('p.rk-hint', null, x.why === 'same' ? `You two have played ${SAME} games today. More of them only count for your level until tomorrow.` : x.why === 'even' ? 'All of you finished together. The ranks count who finishes ahead of whom.' : 'Only games with other people count for the ranks.');
  const parts = h('div.rk-how', null, x.beat > 0 && part(`${count(x.beat, 'person', 'people')} behind you`, `+${x.beat * WORTH.each}`), x.win && x.beat > 0 && part('Win', `+${WORTH.win}`), part('Finished', `+${WORTH.done}`), x.times >= 1.05 && part(count(min, 'minute'), `×${x.times.toFixed(1)}`), x.extra > 0 && part('Ahead of the best placed', `+${x.extra}`));
  if (!c) return parts;
  const rows = c.rows, me = rows.findIndex((r) => r.you), up = !c.was || c.was > c.now, start = up ? [...rows.filter((r) => !r.you), rows[me]] : rows, H = 48;
  const xp = h('b.rk-xp', null, rows[me].xp - v.xp), row = (r) => h('div.rk-c', { cls: r.you ? 'you' : '', style: { transform: `translateY(${start.indexOf(r) * H}px)` } }, ava(r, 34), h('div.grow.cut', null, h('b', null, r.you ? 'You' : r.name)), r.you ? xp : h('b.rk-xp', null, r.xp)), els = rows.map(row);
  const text = !c.was ? 'New on the board' : up ? `${count(c.was - c.now, 'place')} up` : `Still ${nth(c.now)}`, far = c.next ? [`${c.next.xp} XP to pass `, h('b', null, c.next.name)] : c.ahead ? [h('b', null, c.ahead.name), ` is ${c.ahead.xp} XP behind you`] : 'Nobody else is on the board yet';
  const el = h('div.rk-climb', { cls: up ? 'up' : '' }, h('div.rk-ch', null, h('b.cut', null, c.board || 'Everyone'), h('span', null, up && c.was > 0 && icon('up'), text)), h('div.rk-cb', { style: { height: `${rows.length * H}px` } }, rows.map((r, i) => h('div.rk-slot', { style: { top: `${i * H}px` } }, r.place)), els), h('p', null, far));
  setTimeout(() => { // first how it was, then everybody moves to where they are now
    if (!el.isConnected) return;
    els.forEach((e, i) => { e.style.transform = `translateY(${i * H}px)`; }); el.classList.add('done'); if (up) { sfx('ladder'); buzz('success'); }
    const t0 = performance.now(), run = () => { const k = Math.min(1, (performance.now() - t0) / 900); xp.textContent = Math.round(rows[me].xp - v.xp * (1 - k) ** 3); if (k < 1 && el.isConnected) requestAnimationFrame(run); }; run();
  }, 1100);
  return [parts, el];
}

// ------------------------------------------------------------ a week is over
let told = 0;
export function news() {
  const n = S.me?.news; if (!n || told === n.week || S.room || document.querySelector('#over .sheet')) return;
  told = n.week; const got = () => { S.me.news = null; go.send({ t: 'saw' }, true); }, best = n.won.filter((t) => t.place < 4 || t.game);
  sheet([h('h2', null, `Week ${n.week} is over`), n.top.length > 0 && [h('p.dim', null, n.board || 'Everyone'), three(n.top)],
    h('p', { style: { 'margin-top': '14px' } }, n.place ? `${n.board ? 'Across all groups you' : 'You'} finished ${nth(n.place)} of ${n.people} with ${n.xp} XP.` : 'You took something home.', !n.won.length && ' A new week has begun, and everybody starts from zero.'),
    best.length > 0 && shelf(best.map((t) => ({ ...t, week: n.week }))), n.coins > 0 && h('div.rk-paid', null, coins(`+${n.coins}`)), h('button.btn.red', { style: { 'margin-top': '14px' }, onclick: () => { closeSheet(); open(S.me.week.chat); } }, 'See the new week')], { onclose: got });
  if (n.won.length) { sfx('win'); buzz('success'); }
}

// ------------------------------------------------------------ messages of the server
export function on(m) {
  if (m.t === 'board') { if (m.chat !== B.chat || m.game !== B.game || m.span !== B.span) return; B.d = m; B.at = performance.now(); if (S.tab === 'rank' && !S.room) go.home(); }
  else if (m.t === 'who') show(m);
  else if (m.t === 'go') { if (S.room) return; open(m.chat ?? S.me.week.chat); if (m.who) who(m.who); }
  else if (m.t === 'asked') toast(m.ok ? `${m.name} has been asked` : `The bot cannot write to ${m.name}. Send them the link`);
  else if (m.t === 'dared') dared(m);
}
setInterval(() => { if (S?.tab === 'rank' && !S.room && !document.hidden && S.me) load(); }, 45000);
