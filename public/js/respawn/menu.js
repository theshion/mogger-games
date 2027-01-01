// No Respawn: the screens between the rounds. Teams, cards, weapons, results and the settings.
import { h, fill, buzz, sheet, closeSheet, soundOn, setSound, tg } from '../ui.js';
import { glyph } from './glyphs.js';
import { gunPic } from './hud.js';
import { desk } from '../keys.js';
import { canFill, filled, swap } from '../wide.js';
import { GUNS, TOOLS, CARDS, BOOST, SIGHT } from './play.js';
import { PLACES } from './map.js';
import { where, about, headline, times } from './text.js';

// What the keys do, for people on a computer.
const KEYS = [['W A S D', 'Run'], ['Mouse', 'Look'], ['Left button', 'Fire'], ['Right button', 'Aim'], ['Space', 'Jump'], ['Shift', 'Slide'], ['E', 'Use the tool'], ['R', 'Reload'], ['M', 'Map'], ['Tab', 'Score'], ['−  +', 'Mouse speed'], ['O', 'Settings'], ['Esc', 'Free the mouse']], legend = (ace) => h('div.nr-legend', null, [...KEYS, ...(ace ? [['Z', 'Boost on or off'], ['X', 'Auto on or off']] : [])].map(([k, t]) => h('div', null, h('b', null, k), h('span', null, t))));
const img = (i) => h('img', { src: `/img/respawn/gun-${GUNS[i].k}.webp`, alt: '', draggable: 'false' });
const power = (g) => g.dmg * g.rate * (g.burst || 1) * (g.pellets || 1), top = Math.max(...GUNS.map(power)), BARS = [['Damage', (g) => power(g) / top], ['Range', (g) => Math.min(1, (g.shell ? 34 : (g.near + Math.min(g.far, 90)) / 2) / 90)], ['Running', (g) => (g.move - 0.8) / 0.34]];
const card = (k) => CARDS.find((c) => c.k === k);

// Everybody and what they did.
const TOP = ['Elims', 'Out', 'Helped', 'Damage'];
const rows = (g, order, name, foe, gone = () => false) => order.map((i) => { const s = g.stat[i]; return h('div.r', { cls: `${foe(i) ? 'foe' : 'mate'} ${gone(i) ? 'gone' : ''}` }, name(i), [s.out, s.died, s.up, Math.round(s.dmg)].map((n) => h('span', null, n))); });
const ranked = (g, home) => Array.from({ length: g.N }, (_, i) => i).sort((a, b) => (g.K === 2 && !g.opts.duel ? (g.team[a] !== home) - (g.team[b] !== home) : 0) || g.stat[b].out - g.stat[a].out || g.stat[b].dmg - g.stat[a].dmg);
export function extra(v) { // for the result page
  const g = v.g, you = g.you, home = you >= 0 ? g.team[you] : g.winner, own = you >= 0 ? g.cards[you] : [], n = new Map(); own.forEach((k) => n.set(k, (n.get(k) || 0) + 1));
  return [g.n < g.N && [h('h2.sec', null, 'The whole match'), h('div.nr-table', null, h('div.r.top', null, h('b'), TOP.map((t) => h('span', null, t))), rows(g, ranked(g, home), (i) => h('b', { cls: i === you ? 'me' : '' }, g.names[i]), (i) => g.team[i] !== home))],
    own.length > 0 && [h('h2.sec', null, 'Your cards'), h('div.nr-had', null, [...n].map(([k, m]) => h('span', null, glyph('card', k), m > 1 ? `${card(k).name} ${m} times` : card(k).name)))]];
}

export class Menu {
  constructor(S) { this.S = S; this.el = h('div.nr-over'); this.id = ''; this.said = ''; this.tab = null; this.sack = null; }
  nm(i, cls = '') { const S = this.S; return h('b', { cls: `${cls} ${i === S.seat ? 'me' : i < S.g.n ? '' : 'cpu'}` }, S.name(i)); }
  // what is shown now; draws again only when something has changed
  paint() {
    const S = this.S, { g, seat } = S, f = g.phase, mine = seat >= 0 && !S.away(), id = [f, g.r, g.over, f === 'board' ? `${g.rdy.length} ${g.late}` : '', f === 'pick' ? `${g.took}${g.gun[seat]}${g.tool[seat]}${g.rdy.length}${this.at}${g.ace?.length}` : '', S.touch, mine].join('|'); this.time(); if (id === this.id) return; const fresh = this.id.split('|')[0] !== f; this.id = id; this.el.className = `nr-over at-${f} ${fresh ? 'fresh' : ''}`;
    if (f === 'board') return fill(this.el, this.board()); if (f === 'pick') return fill(this.el, mine ? this.pick() : this.wait()); if (f === 'ready') return fill(this.el, this.intro()); if (f === 'after') return fill(this.el, this.after()); if (f === 'crown') return fill(this.el, this.crown()); this.el.replaceChildren();
  }
  time() { const l = Math.ceil(this.S.left() / 1000), t = this.el.querySelector('.nr-t'); if (t && t.textContent !== String(l)) { t.textContent = l; t.classList.toggle('low', l <= 5); if (l <= 5 && l > 0 && this.S.g.phase === 'pick') this.S.sfx('pick', { vol: 0.4 }); } }
  goal() { const { opts } = this.S.g; return opts.duel ? `First to ${opts.need} wins` : opts.need ? `First team to win ${opts.need} rounds` : opts.solo ? `${opts.rounds} rounds, the most points win` : `${opts.rounds} rounds, the squad with the most points wins`; }
  board() {
    const S = this.S, { g, seat } = S, home = S.home(), team = (t) => S.all.filter((i) => g.team[i] === t).sort((a, b) => (b === seat) - (a === seat) || a - b), col = (t, title, cls) => h('div', { cls }, h('span', null, title), team(t).map((i) => this.nm(i)));
    return h('div.nr-board', null, h('div.nr-h', null, h('span', null, S.info.modes[S.v.mode]?.name || 'No Respawn'), h('h1', null, this.goal()), h('p', null, 'One life a round. Who is out comes back in the next one.')), !S.touch && legend(),
      h('div.nr-foot', null, g.K === 2 && !g.opts.duel ? h('div.nr-teams', null, col(home, seat >= 0 ? 'Your team' : 'Blue', 'a'), col(1 - home, seat >= 0 ? 'The others' : 'Red', 'b')) : g.K < g.N ? h('div.nr-teams.many', null, [...Array(g.K).keys()].sort((a, b) => (b === home) - (a === home)).map((t) => col(t, t === home && seat >= 0 ? 'Your squad' : `Squad ${t + 1}`, t === home ? 'a' : 'b'))) : h('div.nr-teams.solo', null, h('div.a', null, h('span', null, `${g.N} players, everybody alone`), h('p', null, S.all.map((i) => this.nm(i))))),
        h('p.nr-tip', null, S.touch ? 'Left thumb runs, right thumb looks. It fires by itself when you aim at somebody.' : 'W A S D to run, the mouse looks, the left button fires. Without a keyboard, hold the right button to run.'), seat >= 0 && this.ready('I am ready')));
  }
  ready(text) { const S = this.S, { g, seat } = S, on = g.rdy.includes(seat), late = (g.late || []).filter((i) => i !== seat), real = S.all.filter((i) => i < g.n && !S.v.seats[i]?.auto).length; return h('button.nr-btn', { cls: on ? 'on' : '', disabled: on, onclick: () => { buzz('light'); S.sfx('pick'); S.act({ a: 'ready' }); } }, on ? (late.length ? `Waiting for ${late.length > 1 ? `${late.length} players` : S.name(late[0])}` : real > 1 ? `Ready. ${g.rdy.length} of ${real}` : 'Ready') : text); }
  head(sub) { const S = this.S, { g } = S, n = g.phase === 'pick' || g.phase === 'board' ? g.r + 1 : g.r, point = g.opts.need && !g.opts.duel && g.K === 2 ? (g.score[S.home()] === g.opts.need - 1 ? 'Win this one and the match is yours' : g.score[1 - S.home()] === g.opts.need - 1 ? 'Lose this one and it is over' : '') : ''; return h('div.nr-h', null, h('span', null, `Round ${n + 1}${g.opts.need ? '' : ` of ${g.of}`}`), h('h1', null, where(g, true)), h('p', null, sub || point || about(g, true)), h('b.nr-t')); }
  wait() { return h('div.nr-board', null, this.head('The players are choosing cards and weapons')); }
  pick() {
    const S = this.S, { g, seat } = S, cards = g.offer && !g.took;
    if (cards) return h('div.nr-pick', null, this.head(), h('div.nr-foot', null, h('h2', null, g.offer.length > 3 ? 'Pick a card. You lost, so there is one more' : 'Pick a card'), h('div.nr-cards', { cls: `n${g.offer.length}` }, g.offer.map((k, i) => { const c = card(k), n = g.cards[seat].filter((x) => x === k).length; return h('button', { onclick: () => { buzz('medium'); S.sfx('card'); S.act({ a: 'card', c: i }); } }, glyph('card', k), h('b', null, c.name), h('span', null, c.about), n > 0 && h('em', null, `You have ${n}`)); })), h('p.nr-tip', null, 'You keep it for the whole match')));
    const gi = g.gun[seat], gun = GUNS[gi], ti = g.tool[seat], tool = TOOLS[ti], own = g.cards[seat]; const choose = (a, c) => { if (g[a][seat] === c) return; buzz('tick'); S.sfx('pick'); g[a][seat] = c; S.act({ a, c }); S.wear(); this.paint(); };
    return h('div.nr-pick', null, this.head(), h('div.nr-foot', null,
      g.opts.same ? h('h2', null, `Everybody has the ${gun.name}`) : h('div.nr-guns', null, GUNS.map((x, i) => h('button', { cls: i === gi ? 'on' : '', 'aria-label': `${x.name}, ${x.what}`, onclick: () => choose('gun', i) }, img(i), h('b', null, x.name)))),
      h('div.nr-spec', null, h('div', null, h('b', null, gun.what), h('span', null, gun.about)), h('div.bars', null, BARS.map(([n, f]) => h('div', null, h('span', null, n), h('i', null, h('u', { style: { transform: `scaleX(${Math.max(0.06, Math.min(1, f(gun))).toFixed(2)})` } })))))),
      h('div.nr-tools', null, TOOLS.map((x, i) => h('button', { cls: i === ti ? 'on' : '', 'aria-label': x.name, onclick: () => choose('tool', i) }, glyph('tool', x.k)))), h('p.nr-tip', null, h('b', null, tool.name), ` ${tool.about}`),
      g.ace && h('button.nr-more', { onclick: () => this.boost() }, glyph('ui', 'boost'), h('b', null, 'Boost'), h('span', null, g.plain ? 'Off' : `${g.ace.length} of ${BOOST.length} on`)),
      own.length > 0 && !S.has('cards') && h('div.nr-own', null, own.map((k) => h('i', { title: `${card(k).name}. ${card(k).about}` }, glyph('card', k)))), this.ready(g.r < 0 ? 'Ready' : 'Ready for the round')));
  }
  intro() { const S = this.S, { g } = S, duel = g.opts.duel && g.pair ? `${S.name(g.pair[0])} against ${S.name(g.pair[1])}` : ''; return h('div.nr-intro', null, this.plan(), h('span', null, `Round ${g.r + 1}${g.opts.need ? '' : ` of ${g.of}`}`), h('h1', null, where(g)), h('p', null, duel || about(g))); }
  plan() { const { g, hud } = this.S, z = g.zone, p = z || PLACES.find((q) => q.k === g.place); if (!p || p.k === 'city') return null; const cv = h('canvas.nr-where', { width: 240, height: 240, 'aria-hidden': 'true' }); hud.where(cv.getContext('2d'), 240, p.x, p.z, p.r); return cv; } // where in the city this is
  after() {
    const S = this.S, { g, seat } = S, l = g.last, home = S.home(), won = l.team === home && (!g.opts.duel || g.pair?.includes(seat) || seat < 0), me = g.stat[seat], city = g.opts.solo || g.opts.squad, best = h('p', null, l.outs > 0 ? [`Best of the round: `, this.nm(l.best), `, ${times(l.outs, 'elimination')}`] : 'Nobody was eliminated');
    const title = seat < 0 ? 'Round over' : g.opts.duel ? (won ? 'You stay' : `${S.name(S.all.find((i) => g.team[i] === l.team))} stays`) : city ? (won ? (g.opts.solo ? 'Last one standing' : 'Last squad standing') : `${g.opts.solo ? 'You came' : 'Your squad came'} ${['1st', '2nd', '3rd'][l.rank.indexOf(home)] || `${l.rank.indexOf(home) + 1}th`}`) : won ? 'Round won' : 'Round lost';
    const rows = city || g.opts.duel ? h('div.nr-rows', null, [...Array(g.K).keys()].sort((a, b) => g.score[b] - g.score[a]).slice(0, 6).map((t) => h('div', { cls: t === home ? 'me' : '' }, h('b', null, S.all.filter((i) => g.team[i] === t).map((i) => S.name(i)).join(', ')), l.pay[t] ? h('span', null, `+${l.pay[t]}`) : h('span'), h('em', null, g.score[t])))) : h('div.nr-big', null, h('b.a', null, g.score[home]), h('i'), h('b.b', null, g.score[1 - home]));
    return h('div.nr-after', { cls: seat < 0 ? '' : won ? 'won' : 'lost' }, h('h1', null, title), rows, best, me && S.fought() && h('p.dim', null, `You: ${times(g.stat[seat].out, 'elimination')} and ${Math.round(me.dmg)} damage in this match`));
  }
  crown() { const S = this.S, { g } = S; return h('div.nr-crown', null, h('span', null, 'Winner of the match'), h('h1', null, headline(g)), h('p', null, (g.won || []).slice(0, 6).map((i) => this.nm(i)))); }

  // ---- over the picture, when somebody asks for it
  table() { // everybody and what they did
    const S = this.S, { g } = S; if (this.tab) { this.tab.remove(); this.tab = null; return; }
    this.tab = h('div.nr-tab', { onpointerdown: (e) => { e.stopPropagation(); this.table(); } }, h('div', null, h('h2', null, S.info.modes[S.v.mode]?.name || 'No Respawn'), h('p', null, `${this.goal()}. Round ${Math.max(1, g.r + 1)}`), h('div.nr-table', null, h('div.r.top', null, h('b'), TOP.map((t) => h('span', null, t))), rows(g, ranked(g, S.home()), (i) => this.nm(i), (i) => S.foe(i), (i) => S.st(i) === 2)))); S.root.append(this.tab);
  }
  // A head start: another weapon or tool in the middle of a round, and what of it is on
  bag() {
    const S = this.S, { g, seat } = S; if (this.sack) { this.sack.remove(); this.sack = null; return; } const take = (a, c) => { buzz('tick'); this.bag(); S.swap(a, c); }, item = (a, x, i, ...kids) => h('button', { cls: g[a][seat] === i ? 'on' : '', 'aria-label': x.name, onclick: () => take(a, i) }, kids);
    this.sack = h('div.nr-sack', { onpointerdown: (e) => { e.stopPropagation(); if (e.target === e.currentTarget) this.bag(); } }, h('div', null, !g.opts.same && h('div.nr-guns', null, GUNS.map((x, i) => item('gun', x, i, img(i), h('b', null, x.name), !S.touch && h('em', null, i + 1)))), h('div.nr-tools', null, TOOLS.map((x, i) => item('tool', x, i, glyph('tool', x.k)))), h('p', null, S.touch ? 'The round goes on. Tap beside it to close' : 'Next time press 1 to 8 for a weapon or T for the next tool'))); S.root.append(this.sack);
  }
  boost() {
    const S = this.S, o = S.set, off2 = () => o.no.filter((k) => !SIGHT.includes(k)).length, say = () => (S.g.plain ? 'Off. You play like everybody else and still see where they are' : `${BOOST.length - off2()} of ${BOOST.length} are on. Only you see this`), line = h('p.dim', null, say()), list = h('div.list', { hidden: !!S.g.plain });
    const main = h('button.opt', { cls: S.g.plain ? '' : 'on', onclick: () => { S.boost(!!S.g.plain); main.classList.toggle('on', !S.g.plain); list.hidden = !!S.g.plain; line.textContent = say(); } }, h('div.grow', null, h('b', null, 'Boost'), h('div.small.dim', null, 'It stays as you leave it, on your phone and on your computer')), h('i.sw'));
    sheet([h('h2', null, 'Boost'), line, h('div.list', null, main, h('div.opt', { cls: 'on' }, h('div.grow', null, h('b', null, 'Sees everybody'), h('div.small.dim', null, 'Always on, also without the boost')))), list], { w: 'respawn' });
    fill(list, BOOST.filter((q) => !SIGHT.includes(q.k)).map((q) => h('button.opt', { cls: o.no.includes(q.k) ? '' : 'on', onclick: (e) => { const off = !o.no.includes(q.k); o.no = off ? [...o.no, q.k] : o.no.filter((k) => k !== q.k); e.currentTarget.classList.toggle('on', !off); line.textContent = say(); buzz('tick'); S.keep(); S.kit(); } }, h('div.grow', null, h('b', null, q.name), h('div.small.dim', null, q.about)), h('i.sw'))));
  }
  bigMap() { const S = this.S; if (this.big) { this.big.remove(); this.big = null; return; } const cv = h('canvas', { width: 1000, height: 1000 }); this.big = h('div.nr-big-map', { onpointerdown: (e) => { e.stopPropagation(); this.bigMap(); } }, cv, h('p', null, 'You are the white arrow. The bright circle is safe, the dashed one comes next. A yellow square is a supply crate.')); this.big.cv = cv; S.root.append(this.big); S.hud.bigMap(cv); }
  settings() {
    const S = this.S, o = S.set, row = (k, a, b) => h('button.opt', { cls: o[k] ? 'on' : '', onclick: (e) => { o[k] = !o[k]; e.currentTarget.classList.toggle('on', o[k]); buzz('tick'); S.keep(); } }, h('div.grow', null, h('b', null, a), h('div.small.dim', null, b)), h('i.sw'));
    const range = (k, name, min, max, more) => { const out = h('b', null, `${Math.round(o[k] * 100)}%`); return h('div.nr-range', null, h('div', null, h('span', null, name), out), h('input', { type: 'range', min, max, step: 5, value: o[k] * 100, 'aria-label': name, oninput: (e) => { o[k] = e.target.value / 100; out.textContent = `${e.target.value}%`; S.keep(); } }), more && h('p.small.dim', null, more)); };
    const quality = () => h('div.chips', null, [['auto', 'Automatic'], ['high', 'Sharp'], ['low', 'Fast']].map(([k, t]) => h('button.chip', { cls: o.quality === k ? 'on' : '', onclick: (e) => { o.quality = k; S.keep(); buzz('tick'); e.currentTarget.parentNode.replaceWith(quality()); } }, t))), t = tg(), can = desk ? canFill() : !!t?.requestFullscreen && t.isVersionAtLeast?.('8.0');
    sheet([h('h2', null, 'Settings'), S.g.ace && h('button.btn.nr-mine', { onclick: () => { closeSheet(); this.boost(); } }, glyph('ui', 'boost'), S.g.plain ? 'Boost, off' : `Boost, ${S.g.ace.length} of ${BOOST.length} on`), S.touch ? range('speed', 'How fast the view turns', 40, 220) : range('mouse', 'Mouse speed', 15, 300, 'While you play, the keys − and + change it as well'),
      h('div.list', null, S.touch && [row('auto', 'Fire by itself', 'Shoots when somebody is under the crosshair'), row('help', 'Aim help for thumbs', 'The view slows down on somebody. Never with a mouse'), row('flip', 'Buttons for the left hand', 'Run with the right thumb')], row('shake', 'Shaking', 'The picture shakes when something bursts')), h('h2.sec', null, 'Picture'), quality(), h('p.small.dim', { style: { margin: '6px 0 12px' } }, 'Sharp and Fast start the next time you open the table'),
      can && h('button.btn', { onclick: () => { if (desk) swap(); else try { if (t.isFullscreen) t.exitFullscreen(); else t.requestFullscreen(); t.unlockOrientation?.(); } catch { /* old Telegram */ } closeSheet(); } }, (desk ? filled() : t.isFullscreen) ? 'Leave full screen' : desk ? 'Full screen' : 'Full screen. You can turn the phone'), h('button.btn', { onclick: () => { setSound(!soundOn()); closeSheet(); } }, soundOn() ? 'Sound off' : 'Sound on'), !S.touch && [h('h2.sec', null, 'Keys'), legend(S.g.ace)]], { w: 'respawn' });
  }
}
