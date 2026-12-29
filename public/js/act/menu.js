// Act Natural: the screens between the rounds. The call sheet, the start, the best hiding places, results and the settings.
import { h, fill, buzz, sheet, closeSheet, soundOn, setSound, tg } from '../ui.js';
import { glyph } from './glyphs.js';
import { nameOf, a } from './hud.js';
import { desk } from '../keys.js';
import { canFill, filled, swap } from '../wide.js';
import { TRICKS, TOOLS } from './play.js';
import { PLACES } from './map.js';
import { place, list, times, clock, nth, headline, ORDER, ABOUT } from './text.js';

// What the keys do, for people on a computer.
const KEYS = [['W A S D', 'Walk'], ['Mouse', 'Look'], ['Left button', 'Become, or take a photo'], ['E', 'Trick or tool'], ['F', 'Whistle'], ['Q R', 'Turn the thing you are'], ['X', 'Back to the green suit'], ['Space', 'Jump'], ['Shift', 'Crouch'], ['M', 'Map'], ['Tab', 'Score'], ['−  +', 'Mouse speed'], ['O', 'Settings'], ['Esc', 'Free the mouse']], legend = () => h('div.an-legend', null, KEYS.map(([k, t]) => h('div', null, h('b', null, k), h('span', null, t))));
const TOP = ['Caught', 'Hidden', 'Round', 'Total'], line = (g, i, name) => { const s = g.stat[i]; return h('div.r', null, name(i), [s.caught, clock(s.hid), g.phase === 'seek' && g.pts[i] < 0 ? '?' : ['reveal', 'crown'].includes(g.phase) || g.over ? g.pay[i] : Math.max(0, g.pts[i]), g.score[i]].map((n) => h('span', null, n))); };
const ranked = (g) => Array.from({ length: g.N }, (_, i) => i).sort((p, q) => g.score[q] - g.score[p] || p - q);
export function extra(v) { const g = v.g; return g.n < g.N && [h('h2.sec', null, 'The whole night'), h('div.an-table', null, h('div.r.top', null, h('b'), TOP.map((t) => h('span', null, t))), ranked(g).map((i) => line(g, i, (j) => h('b', { cls: j === g.you ? 'me' : '' }, g.names[j]))))]; } // for the result page

export class Menu {
  constructor(S) { this.S = S; this.el = h('div.an-over'); this.id = ''; this.tab = null; this.at = -1; }
  nm(i) { const S = this.S; return h('b', { cls: i === S.seat ? 'me' : i < S.g.n ? '' : 'cpu' }, S.name(i)); }
  // what is shown now; draws again only when something has changed
  paint() {
    const S = this.S, { g, seat } = S, f = g.phase, mine = seat >= 0 && !S.auto(), id = [f, g.r, g.over, f === 'board' || f === 'pick' ? `${g.rdy.length} ${g.late}` : '', f === 'pick' ? `${g.want}${g.trick}${g.tool}` : '', f === 'reveal' ? this.at : '', S.touch, mine].join('|'); this.time(); if (id === this.id) return; const fresh = this.id.split('|')[0] !== f; this.id = id; this.el.className = `an-over at-${f} ${fresh ? 'fresh' : ''}`;
    if (f === 'board') return fill(this.el, this.board()); if (f === 'pick') return fill(this.el, mine ? (S.crew() ? this.tools() : this.start()) : this.wait()); if (f === 'reveal') return fill(this.el, this.reveal()); if (f === 'crown') return fill(this.el, this.crown()); this.el.replaceChildren();
  }
  time() { const l = Math.ceil(this.S.left() / 1000), t = this.el.querySelector('.an-t'); if (t && t.textContent !== String(l)) { t.textContent = l; t.classList.toggle('low', l <= 5); if (l <= 5 && l > 0 && this.S.g.phase === 'pick') this.S.sfx('tick', { vol: 0.4 }); } }
  ready(text) { const S = this.S, { g, seat } = S, on = g.rdy.includes(seat), late = (g.late || []).filter((i) => i !== seat), real = S.all.filter((i) => i < g.n && !S.v.seats[i]?.auto).length; return h('button.an-btn', { cls: on ? 'on' : '', disabled: on, onclick: () => { buzz('light'); S.sfx('pick'); S.act({ a: 'ready' }); } }, on ? (late.length ? `Waiting for ${late.length > 1 ? `${late.length} players` : S.name(late[0])}` : real > 1 ? `Ready. ${g.rdy.length} of ${real}` : 'Ready') : text); }
  teams() { const S = this.S, { g } = S, l = (r) => S.all.filter((i) => (g.phase === 'board' ? g.first : g.role)[i] === r).sort((p, q) => (q === S.seat) - (p === S.seat) || p - q); return h('div.an-teams', null, h('div.a', null, h('span', null, g.phase === 'board' ? 'Hide first' : 'Hide'), h('p', null, l(0).map((i) => this.nm(i)))), h('div.b', null, h('span', null, g.phase === 'board' ? 'Seek first' : 'Seek'), h('p', null, l(1).map((i) => this.nm(i))))); }
  head(over, title, sub) { return h('div.an-h', null, h('span', null, over), h('h1', null, title), sub && h('p', null, sub), h('b.an-t')); }
  round() { const { g } = this.S; return g.of > 1 ? `Round ${g.r + 1} of ${g.of}` : 'One long round'; }
  board() {
    const S = this.S, { g } = S; return h('div.an-board', null, this.head(S.info.modes[S.v.mode]?.name || 'Act Natural', 'Act natural', 'Hiders wear a green screen suit and can turn into any thing on the lot. The night crew looks for them with a flash camera.'), !S.touch && legend(), h('div.an-foot', null, this.teams(), h('ul.an-how', null, h('li', null, 'First photo of a hider: the disguise falls off'), h('li', null, 'Second photo: caught, and one more on the crew'), h('li', null, `Everybody who hides whistles every ${g.call} seconds`)), S.seat >= 0 && this.ready('I am ready')));
  }
  wait() { return h('div.an-board', null, this.head(this.round(), 'Places, everybody', 'The players choose where they start'), h('div.an-foot', null, this.teams())); }
  // hiders: where to start and which trick to take along
  start() {
    const S = this.S, { g, seat } = S, to = g.want[seat], T = TRICKS[g.trick], choose = (m) => { buzz('tick'); S.sfx('pick'); if (m.a === 'place') g.want = g.want.map((w, i) => (i === seat ? m.c : w)); else g.trick = m.c; S.act(m); S.preview(); this.paint(); };
    if (!this.sheet) { this.sheet = h('canvas', { width: 640, height: 640, 'aria-hidden': 'true' }); S.hud.bigMap(this.sheet, { plain: true }); }
    return h('div.an-pick', null, this.head(this.round(), 'You hide', to >= 0 ? `${place(to)}. ${ABOUT[ORDER[to]]}` : 'Tap the place where you want to start'), h('div.an-foot', null,
      h('div.an-plan', null, this.sheet, h('div', null, PLACES.map((p, i) => { const n = g.want.filter((w, j) => w === i && j !== seat && !g.role[j]); return h('button', { cls: i === to ? 'on' : '', 'aria-label': `Start at ${p.name}`, onclick: () => choose({ a: 'place', c: i }) }, h('b', null, p.name), n.length > 0 && h('span', null, n.map(() => h('i')))); }))),
      h('div.an-side2', null, !g.opts.plain && [h('div.an-kit', { role: 'group', 'aria-label': 'Trick' }, TRICKS.map((x, i) => h('button', { cls: i === g.trick ? 'on' : '', 'aria-label': x.name, onclick: () => choose({ a: 'trick', c: i }) }, glyph('trick', x.k)))), h('p.an-tip', null, h('b', null, T.name), ` ${T.about}`)], this.ready('Ready'))));
  }
  tools() {
    const S = this.S, { g, seat } = S, T = TOOLS[g.tool], choose = (c) => { buzz('tick'); S.sfx('pick'); g.tool = c; S.act({ a: 'tool', c }); this.paint(); }, mates = S.all.filter((i) => g.role[i] && i !== seat);
    return h('div.an-pick.crew', null, this.head(this.round(), 'You seek', mates.length ? `With ${list(mates.slice(0, 4).map((i) => S.name(i)))}. You wait in the crew room while the others hide` : 'You wait in the crew room while the others hide'), h('div.an-foot', null, h('div.an-side2', null, !g.opts.plain && [h('div.an-kit', { role: 'group', 'aria-label': 'Tool' }, TOOLS.map((x, i) => h('button', { cls: i === g.tool ? 'on' : '', 'aria-label': x.name, onclick: () => choose(i) }, glyph('tool', x.k)))), h('p.an-tip', null, h('b', null, T.name), ` ${T.about}`)], h('ul.an-how', null, h('li', null, 'A photo reaches 15 m. You have 10, and one comes back every 3.5 seconds'), h('li', null, 'Look for things that stand where they make no sense'), h('li', null, 'Follow the whistles. The map counts who is where')), this.ready('Ready'))));
  }
  // the best hiding places, one after the other
  reveal() {
    const S = this.S, { g, seat } = S, b = g.best[this.at], crew = S.all.filter((i) => g.role[i]).length, free = S.all.filter((i) => !g.role[i]).length, order = S.all.map((i) => i).sort((p, q) => g.pay[q] - g.pay[p]), mine = order.indexOf(seat);
    const top = b ? h('div.an-h', null, h('span', null, g.best.length > 1 ? `Hiding place ${['one', 'two', 'three'][this.at]}` : 'Best hiding place'), h('h1', null, `${S.name(b.i)}, ${a(nameOf(b.kind))}`), h('p', null, `${clock(b.t)} in one place${b.past ? `. The crew walked past ${b.past === 1 ? 'once' : b.past === 2 ? 'twice' : `${b.past} times`}` : ''}${b.still ? '. Never found' : ''}`)) : h('div.an-h', null, h('span', null, this.round()), h('h1', null, free ? 'That is a wrap' : 'All found'), h('p', null, free ? `${times(free, 'hider')} got away` : 'The crew has everybody'));
    return h('div.an-reveal', null, top, h('div.an-foot', null, h('h2', null, free ? (seat >= 0 && !g.role[seat] ? 'You were not caught' : `${list(S.all.filter((i) => !g.role[i]).slice(0, 4).map((i) => S.name(i)))} not caught`) : `All found, by ${times(crew, 'crew member')}`), h('div.an-rows', null, order.slice(0, S.wide > S.high ? 8 : 6).concat(mine >= (S.wide > S.high ? 8 : 6) ? [seat] : []).map((i) => h('div', { cls: i === seat ? 'me' : '' }, h('i', null, order.indexOf(i) + 1), this.nm(i), h('span', null, `+${g.pay[i]}`), h('em', null, g.score[i]))))));
  }
  crown() { const S = this.S, { g } = S, o = g.order || [], me = o.indexOf(S.seat); return h('div.an-crown', null, h('span', null, 'That is a wrap'), h('h1', null, headline(g)), h('p', null, o.slice(0, 3).map((i, k) => h('span', null, `${nth(k + 1)} `, this.nm(i), ` ${g.score[i]}`))), me > 2 && h('p.dim', null, `You came ${nth(me + 1)} with ${times(g.score[S.seat], 'point')}`)); }

  // ---- over the picture, when somebody asks for it
  table() { const S = this.S, { g } = S; if (this.tab) { this.tab.remove(); this.tab = null; return; } this.tab = h('div.an-tab', { onpointerdown: (e) => { e.stopPropagation(); this.table(); } }, h('div', null, h('h2', null, S.info.modes[S.v.mode]?.name || 'Act Natural'), h('p', null, g.r < 0 ? 'Before the first round' : this.round()), h('div.an-table', null, h('div.r.top', null, h('b'), TOP.map((t) => h('span', null, t))), ranked(g).map((i) => { const e = line(g, i, (j) => this.nm(j)); e.classList.add(g.role[i] ? 'crew' : 'hid'); return e; })))); S.root.append(this.tab); }
  bigMap() { const S = this.S; if (this.big) { this.big.remove(); this.big = null; return; } const cv = h('canvas', { width: 1000, height: 1000 }); this.big = h('div.an-big', { onpointerdown: (e) => { e.stopPropagation(); this.bigMap(); } }, cv, h('p', null, S.counted ? 'You are the white arrow. The green numbers say how many hid there at the last whistle.' : 'You are the white arrow. After every whistle, green numbers say how many hide in each place.')); this.big.cv = cv; S.root.append(this.big); S.hud.bigMap(cv); }
  settings() {
    const S = this.S, o = S.set, row = (k, t, b) => h('button.opt', { cls: o[k] ? 'on' : '', onclick: (e) => { o[k] = !o[k]; e.currentTarget.classList.toggle('on', o[k]); buzz('tick'); S.keep(); } }, h('div.grow', null, h('b', null, t), h('div.small.dim', null, b)), h('i.sw'));
    const range = (k, name, min, max, more) => { const out = h('b', null, `${Math.round(o[k] * 100)}%`); return h('div.an-range', null, h('div', null, h('span', null, name), out), h('input', { type: 'range', min, max, step: 5, value: o[k] * 100, 'aria-label': name, oninput: (e) => { o[k] = e.target.value / 100; out.textContent = `${e.target.value}%`; S.keep(); } }), more && h('p.small.dim', null, more)); };
    const quality = () => h('div.chips', null, [['auto', 'Automatic'], ['high', 'Sharp'], ['low', 'Fast']].map(([k, t]) => h('button.chip', { cls: o.quality === k ? 'on' : '', onclick: (e) => { o.quality = k; S.keep(); buzz('tick'); e.currentTarget.parentNode.replaceWith(quality()); } }, t))), t = tg(), can = desk ? canFill() : !!t?.requestFullscreen && t.isVersionAtLeast?.('8.0');
    sheet([h('h2', null, 'Settings'), S.touch ? range('speed', 'How fast the view turns', 40, 220) : range('mouse', 'Mouse speed', 15, 300, 'While you play, the keys − and + change it as well'),
      h('div.list', null, S.touch && [row('tap', 'Tap a thing', 'Seekers photograph what they tap, hiders become it'), row('flip', 'Buttons for the left hand', 'Walk with the right thumb')], row('snap', 'Line up by itself', 'A thing that stops near a wall turns its back to it'), row('soft', 'Softer flash', 'The picture does not go bright when a photo is taken')), h('h2.sec', null, 'Picture'), quality(), h('p.small.dim', { style: { margin: '6px 0 12px' } }, 'Sharp and Fast start the next time you open the table'),
      can && h('button.btn', { onclick: () => { if (desk) swap(); else try { if (t.isFullscreen) t.exitFullscreen(); else t.requestFullscreen(); t.unlockOrientation?.(); } catch { /* old Telegram */ } closeSheet(); } }, (desk ? filled() : t.isFullscreen) ? 'Leave full screen' : desk ? 'Full screen' : 'Full screen. You can turn the phone'), h('button.btn', { onclick: () => { setSound(!soundOn()); closeSheet(); } }, soundOn() ? 'Sound off' : 'Sound on'), !S.touch && [h('h2.sec', null, 'Keys'), legend()]], { w: 'act' });
  }
}
