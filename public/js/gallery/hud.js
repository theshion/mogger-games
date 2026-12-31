// Paint Job: everything that lies over the picture. What is in the pockets, what one can do here, who is watching, where to go next.
import { h, fill } from '../ui.js';
import { glyph } from './glyphs.js';
import { ITEMS, IT } from './play.js';
import { roomAt, RING, DOOR, FRAMES } from './map.js';
import { hung } from './canvas.js';
import { step, clock, PING, EMOTES, NAME, TIPS } from './text.js';
import { WORKS } from './names.js';
import { file } from './files.js';

const { min, max, round, hypot, abs, floor, ceil } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), now = () => performance.now(), TAG = 1.98;
const SIGN = { radio: 'point', panic: 'alarm', empty: 'frame', saw: 'eye', steps: 'steps', bell: 'bell', cell: 'cell', roll: 'roll' }, DOING = { box: 'Searching', photo: 'Hold still', roll: 'Picking it up', door: 'Unlocking', bar: 'Pushing', van: 'Loading', pick: 'Stay close behind', cell: 'Opening the cell', inspect: 'Looking closely', lock: 'Locking up', stall: 'Opening the stall' };
const GO = { box: 'box', take: 'take', photo: 'photo', paint: 'paint', cut: 'cut', hang: 'hang', roll: 'roll', van: 'van', drop: 'drop' };
// The little picture of a thing in a pocket. All of them stand in one row in icons.webp
export const pic = (k) => h('i.pj-i', { style: { '--n': k - 1 } });
const urls = new Map(); export const print = (f) => { const i = h('img', { alt: '', draggable: false }), k = `p-${f}.webp`, u = urls.get(k); if (u) i.src = u; else file(k).then((b) => { const s = URL.createObjectURL(b); urls.set(k, s); i.src = s; }).catch(() => 0); return i; }; // a painting the way it hangs

export class Hud {
  constructor(S) {
    this.S = S; this.id = {}; this.t = 0; this.q = { n: -1 }; const b = (k) => h('b', { 'data-k': k });
    this.top = h('button.pj-top', { 'aria-label': 'Plan and crew', onclick: () => S.plan() }, h('div.a', null, glyph('van'), b('got')), h('div.c', null, b('time'), h('span')), h('div.b', null, glyph('strike'), b('lives')));
    this.goal = h('div.pj-goal'); this.eye = h('div.pj-meter', { hidden: true }, glyph('eye'), h('div', null, h('i')), h('span')); this.team = h('div.pj-crew'); this.list = h('div.pj-feed'); this.mid = h('div.pj-say', { role: 'status' }); this.note = h('div.pj-note', { role: 'status' });
    this.tags = h('div.pj-tags'); this.marks = h('div.pj-marks'); this.bar = h('div.pj-job', { hidden: true }, h('span'), h('div', null, h('i'))); this.fight = h('div.pj-tug', { hidden: true }, h('b', null, 'Break free'), h('div', null, h('i')), h('span')); this.ask = h('div.pj-ask'); this.slots = h('div.pj-slots'); this.pow = h('div.pj-pow', { hidden: true }, h('span', null, 'Throw'), h('div', null, Array.from({ length: 9 }, () => h('i')))); this.flash = h('div.pj-flash'); this.pics = h('div.pj-pics'); this.edge = h('div.pj-edge'); this.dot = h('div.pj-dot');
    this.round = h('div.pj-wheel', { hidden: true }, h('p'), EMOTES.map(([k, t], i) => h('div', { 'data-k': k, style: { '--a': `${i * 45}deg` } }, glyph(k), h('b', null, i + 1), h('span', null, t)))); this.wheelKeys = EMOTES.map((e) => e[0]); this.look = h('div.pj-watch', { hidden: true }, h('button', { 'aria-label': 'The one before', onclick: () => S.nextWatch(-1) }, glyph('prev')), h('div', null, h('span', null, 'Watching'), h('b')), h('button', { 'aria-label': 'The next one', onclick: () => S.nextWatch(1) }, glyph('next')));
    this.el = h('div.pj-hud', { hidden: true }, this.edge, this.flash, this.marks, this.tags, this.dot, this.top, this.goal, this.eye, this.team, this.list, this.mid, this.note, this.pics, this.bar, this.fight, this.pow, this.ask, this.slots, this.look, this.round);
    this.tag = Array.from({ length: 16 }, () => { const e = h('div.pj-tag', null, h('b')); this.tags.append(e); return { e, id: '' }; }); this.mark = Array.from({ length: 12 }, () => { const e = h('div.pj-mark', null, h('i'), h('div', null, h('b'), h('span'))); this.marks.append(e); return { e, id: '' }; }); this.over = []; this.pin = { x: 0, y: 0 };
  }
  $(k) { return (this.el_ ||= new Map()).get(k) || (this.el_.set(k, this.el.querySelector(`[data-k="${k}"]`)), this.el_.get(k)); }
  // draws a part again only when something about it has changed
  once(k, id, f) { if (this.id[k] === id) return false; this.id[k] = id; f(); return true; }
  text(e, t) { if (e.textContent !== t) e.textContent = t; }

  // ---------------------------------------------------------------- what stands where
  set() {
    const S = this.S, g = S.g, on = g.phase === 'play', w = S.watching(); this.once('set', `${on}${w}${S.guard}${S.touch}${S.seat}`, () => { this.el.hidden = !on; this.el.className = `pj-hud ${S.guard ? 'guard' : 'thief'} ${w ? 'looks' : ''} ${S.touch ? '' : 'keys'}`; this.id.ask = this.id.slots = null; this.look.hidden = !w; S.root.classList.toggle('lent', w && S.seat >= 0); }); if (!on) return; this.got(S.got); this.crew(); this.bag(S.bag); this.near(); if (w && S.watch >= 0) this.text(this.look.querySelector('b'), S.watch === S.seat ? 'You' : S.name(S.watch));
  }
  reset() { this.id = {}; this.over = []; this.mid.replaceChildren(); this.list.replaceChildren(); this.pics.replaceChildren(); this.goal.replaceChildren(); this.note.className = 'pj-note'; this.job(null); this.wheel(false); clearTimeout(this.sayT); for (const m of [...this.tag, ...this.mark]) { m.id = ''; m.e.className = m.e.className.replace(' on', ''); } this.set(); }
  size() { const { wide, high } = this.S; this.flat = wide > high; this.big = wide >= 2200 && high >= 1200 ? 1.55 : wide >= 1500 && high >= 800 ? 1.12 : 1; } // big: the same steps as in gallery.css
  room(r) { const e = this.top.children[1].lastChild; this.text(e, r.name); }
  got(was) {
    const S = this.S, o = S.got; if (o.need == null) return; const inCell = S.crew.filter((c) => c[2] === 'cell').length; this.once('got', `${o.got}/${o.need}/${o.strikes}/${o.lives}`, () => { fill(this.$('got'), o.got, h('i', null, `/${o.need}`)); fill(this.$('lives'), o.strikes, h('i', null, `/${o.lives}`)); }); void inCell;
    if (was && was !== o) for (const [k, e] of [['got', this.top.children[0]], ['strikes', this.top.children[2]]]) if (was[k] != null && was[k] !== o[k]) { e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); }
  }
  // ---------------------------------------------------------------- pockets
  bag(was) {
    const S = this.S, b = S.bag; if (!b) return; const works = b.bag.map((t) => (t && t[1] === IT.fake ? S.works.get(t[2]) : null)); works.forEach((c, i) => c && S.works.look(b.bag[i][2])); const id = `${S.guard}|${JSON.stringify(b.bag)}|${b.hand}|${b.key}${b.card}|${b.roll}|${b.man}|${b.st}|${works.map((c) => c && `${c.pct}.${c.st.length}`)}`;
    this.once('slots', id, () => {
      if (S.guard) return this.slots.replaceChildren(); const before = was?.bag || b.bag, one = (t, i) => { const c = works[i], new1 = t && !before.some((o) => o && o[0] === t[0]); return h('button.pj-slot', { cls: `${b.hand === i ? 'on' : ''} ${new1 ? 'new' : ''}`, tabindex: -1, 'aria-label': t ? NAME[t[1]] : 'Empty pocket', onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); S.pocket(i); } }, t && (c?.cv ? h('div.pj-mini', null, hung(c.cv, c.f, 80), h('em', { cls: c.pct >= S.g.like ? 'ok' : '' }, `${c.pct}%`)) : pic(t[1])), h('b', null, i + 1)); };
      fill(this.slots, b.bag.map(one), (b.key > 0 || b.card > 0) && h('div.pj-more', null, b.key > 0 && h('div.pj-slot.s', { cls: was && !was.key ? 'new' : '', 'aria-label': 'Brass key' }, pic(IT.key)), b.card > 0 && h('div.pj-slot.s', { cls: was && !was.card ? 'new' : '', 'aria-label': 'Keycard' }, pic(IT.card)))); this.slots.classList.toggle('dull', b.roll >= 0 || !!b.st);
    }); this.near();
  }
  // ---------------------------------------------------------------- what one can do here: the key and the word, as on a sign
  near() {
    const S = this.S, b = S.bag, l = S.near.list, on = S.control() && !!b && !b.st && !S.job && !S.stunned(), K = !S.touch, rows = []; if (on) {
      if (S.guard && b.man >= 0) { const o = l.find((x) => x.k === 'lock'); if (S.haul()) rows.push(o ? { o, k: 'E', t: o.label } : { t: 'Carry them to the yellow ring', dim: 1 }, { k: 'X', t: 'Let go', f: 'go' }); }
      else {
        if (S.guard && S.near.grab >= 0) rows.push({ k: 'F', t: S.own.cool > S.q ? 'Wait' : 'Grab this person', f: 'grab', dim: S.own.cool > S.q ? 1 : 0, main: 1 }); let r = 0; l.forEach((o, i) => { const k = o.key || (i === S.sel ? 'E' : !r++ ? 'R' : ''); rows.push({ o, k: o.dim ? '' : k, t: o.label, dim: o.dim, sel: i === S.sel, loud: o.loud }); }); rows.sort((x, y) => (y.main || 0) - (x.main || 0) || (y.sel || 0) - (x.sel || 0));
        if (b.roll >= 0) rows.push({ k: 'F', t: 'Drop', f: 'drop' }, { k: 'F', t: 'Hold: throw', f: 'none' }); else if (S.thief && b.hand >= 0 && b.bag[b.hand]) rows.push({ k: 'X', t: `Drop ${NAME[b.bag[b.hand][1]].toLowerCase()}`, f: 'drop' });
      }
    }
    if (S.touch) for (let i = rows.length; i--;) if (rows[i].f === 'none' || rows[i].f === 'go' || rows[i].f === 'grab') rows.splice(i, 1);
    this.once('ask', JSON.stringify([K, rows.map((r) => [r.k, r.t, r.dim, r.sel])]), () => fill(this.ask, rows.slice(0, 4).map((r, i) => h(r.dim && !r.o ? 'div.way' : 'button.way', { cls: `${i ? 'less' : ''} ${r.dim ? 'dull' : ''} ${r.loud ? 'loud' : ''}`, tabindex: -1, onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); if (r.o) S.doIt(r.o); else if (r.f === 'drop') S.drop(); } }, K && r.k && h('kbd', null, r.k), h('span', null, r.t)))));
  }
  shakeAt() { const e = this.ask.firstChild; if (!e) return; e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); }

  // ---------------------------------------------------------------- the crew: what they carry and how they are
  crew() {
    const S = this.S, g = S.g; if (S.seat < 0) return this.team.replaceChildren(); const l = S.crew.filter((c) => c[0] !== S.seat && g.role[c[0]] === g.role[S.seat]), bad = S.crew.filter((c) => g.role[c[0]] === 0 && c[2] === 'cell').length, T = g.role.filter((r) => r === 0).length, w = (c) => (c[2] ? 0 : c[6] ? 1 : c[0] < g.n ? 2 : 3), rows = S.guard ? l : l.sort((a, b) => w(a) - w(b) || a[0] - b[0]), n = rows.length > 5 ? 4 : 5;
    this.once('crew', `${S.guard}${bad}${JSON.stringify(rows)}`, () => fill(this.team, S.guard && h('p.sum', null, glyph('cell'), h('span', null, `${bad} of ${T} locked up`)), rows.slice(0, n).map((c) => h('p', { cls: c[2] || (c[6] ? 'roll' : ''), 'data-slot': c[1] }, h('b', null, S.name(c[0])), c[2] ? h('span', null, c[2] === 'held' ? 'Caught' : 'In the cell') : c[6] ? h('span', null, 'Has a painting') : !S.guard && [...(c[3] || []).filter(Boolean).map((k) => pic(k)), c[4] > 0 && pic(IT.key), c[5] > 0 && pic(IT.card)])), rows.length > n && h('p.sum', null, h('span', null, `${rows.length - n} more`)))); this.got(null);
  }
  // ---------------------------------------------------------------- the next step
  guide() {
    const S = this.S, g = S.g, b = S.bag; if (S.watching() || g.phase !== 'play' || !b) return this.once('goal', '', () => this.goal.replaceChildren()); let a = null;
    if (S.guard) { if (S.haul()) a = ['lock', 'To the cell', 'Carry them to the yellow ring in the security room']; else if (S.q < 7) a = ['clock', 'Get ready', `The museum opens in ${ceil(7 - S.q)}`]; else if (S.set.guide) { const n = floor(S.q / 22), l = TIPS[1]; if (S.q % 22 < 9 && (S.set.games < 4 || n % 3 === 0)) a = ['bulb', '', l[n % l.length]]; } }
    else if (b.st) a = null; else if (S.near.list[0]?.k === 'hang' && !S.near.list[0].dim) a = ['hang', 'Hang your fake', 'So that nobody misses the real one']; else if (b.roll >= 0) { const o = S.wayOut(); a = o && ['van', o.out ? 'Load the van' : 'Get it to the van', o.out ? 'Run to the open back' : o.text]; }
    else if (S.set.guide && S.wayIn() && !g.opts.alone) a = ['door', 'Back inside', S.wayIn().text];
    else if (S.set.guide && S.hint && !g.opts.alone) { const t = b.bag.find((q) => q && q[1] === IT.fake), [x, y] = step(S.hint, { fake: !!t, stall: S.sit?.[0] === 'stall' }); a = [GO[S.hint[0]] || 'arrow', x, y]; }
    this.once('goal', JSON.stringify(a), () => fill(this.goal, a && [glyph(a[0]), h('div', null, a[1] && h('b', null, a[1]), a[2] && h('span', null, a[2]))]));
  }
  // where the next step is, as a point in the museum
  aim1() { const S = this.S, b = S.bag; if (S.watching() || !b || b.st || S.job) return null; if (S.guard) return S.haul() ? [RING.x, 0.9, RING.z] : null; if (b.roll >= 0) { const o = S.wayOut(); return o && [o.x, o.y + 1.3, o.z]; } const help = S.set.guide && !S.g.opts.alone, i = help && S.wayIn(); if (i) return S.near.list.some((x) => x.k === 'door') ? null : [i.x, i.y + 1.3, i.z]; const o = help && S.hint; return o && o[3] != null && !S.near.list.some((x) => x.k === o[0] && x.id === o[1]) ? [o[3], o[4] + 1.1, o[5]] : null; }

  // ---------------------------------------------------------------- jobs that take a moment
  job(J) { this.J = J; const t = J && DOING[J.k]; this.bar.hidden = !t; if (t) { this.text(this.bar.firstChild, t); this.bar.lastChild.firstChild.style.transform = 'scaleX(0)'; } this.id.ask = null; this.near(); }

  // ---------------------------------------------------------------- words
  tell(t, ms = 2600) { this.text(this.note, t); this.note.classList.add('on'); clearTimeout(this.noteT); this.noteT = setTimeout(() => this.note.classList.remove('on'), ms); }
  say(t, sub = '', tone = '', ms = 2600) { this.low = 0; fill(this.mid, h('b', { cls: tone }, t), sub && h('span', null, sub)); clearTimeout(this.sayT); this.sayT = setTimeout(() => this.mid.replaceChildren(), ms); }
  feed(t, sign, tone = '') { const e = h('p', { cls: tone }, glyph(sign), h('span', null, t)); this.list.prepend(e); while (this.list.children.length > (this.flat ? 5 : 3)) this.list.lastChild.remove(); setTimeout(() => e.classList.add('dull'), 5600); setTimeout(() => e.remove(), 6100); }
  news(k, x, y, z) { if (!PING[k]) return; this.feed(`${PING[k]}, ${roomAt(x, y, z).name}`, SIGN[k] || 'alarm', this.S.guard ? 'warn' : k === 'panic' ? 'yay' : 'warn'); }
  white() { this.flash.classList.remove('on'); void this.flash.offsetWidth; this.flash.classList.add('on'); }
  photo(f, seat) { const S = this.S, e = h('div.pj-photo', { style: { '--r': `${(Math.random() * 10 - 9).toFixed(1)}deg` } }, print(f), h('b', null, WORKS[f][0]), h('span', null, `Photo by ${seat === S.seat ? 'you' : S.name(seat)}`)); this.pics.replaceChildren(e); setTimeout(() => e.classList.add('dull'), 3000); setTimeout(() => e.remove(), 3500); }
  // signs over people: a wrong arrest, a shout
  cross(slot) { this.sign(slot, 'cross', 3200); } alarm(slot) { this.sign(slot, 'alarm', 3600); }
  sign(slot, k, ms) { this.over = this.over.filter((o) => o.slot !== slot || o.k !== k); const e = h(`div.pj-sign.${k}`, null, k === 'cross' ? h('i') : h('b', null, '!')); this.tags.append(e); this.over.push({ slot, k, e, until: now() + ms }); if (this.over.length > 6) this.over.shift().e.remove(); }
  tugged() { this.fight.classList.remove('hit'); void this.fight.offsetWidth; this.fight.classList.add('hit'); }

  // ---------------------------------------------------------------- gestures
  wheel(on) { this.round.hidden = !on; this.turned = null; this.round.querySelectorAll('.on').forEach((e) => e.classList.remove('on')); this.text(this.round.firstChild, this.S.touch ? 'Slide to a gesture' : 'Press 1 to 8'); }
  wheelOn() { return !this.round.hidden; }
  wheelAt(x, y) { const b = this.round.getBoundingClientRect(), dx = x - (b.left + b.width / 2), dy = y - (b.top + b.height / 2), d = hypot(dx, dy); let k = null; if (d > 34 && d < 190) k = this.wheelKeys[round((Math.atan2(dx, -dy) / Math.PI) * 4 + 8) % 8]; if (k !== this.turned) { this.turned = k; for (const e of this.round.children) e.classList.toggle('on', !!k && e.dataset.k === k); } return k; }

  // ---------------------------------------------------------------- every picture
  frame(dt) {
    const S = this.S, g = S.g; if (g.phase !== 'play' || !S.cam) return; this.t += dt; const t = now(), o = S.own, b = S.bag, w = S.watching();
    const left = S.clock(), low = left < 60; this.text(this.$('time'), clock(ceil(left))); if (this.lowT !== low) { this.lowT = low; this.top.classList.toggle('low', low); } if (t - (this.gt || 0) > 200) { this.gt = t; this.guide(); this.near(); this.bag(b); }
    // being watched
    const m = S.thief && !w ? o.meter : 0, see = m > 0.03 || S.eyes.length > 0; this.mv = (this.mv || 0) + (m - (this.mv || 0)) * (1 - Math.exp(-dt * 9)); if (this.eye.hidden === see) this.eye.hidden = !see; if (see) { this.eye.children[1].firstChild.style.transform = `scaleX(${this.mv.toFixed(3)})`; const c = m > 0.6 ? 'hot' : m > 0.25 ? 'warm' : ''; if (this.eyeC !== c) { this.eyeC = c; this.eye.className = `pj-meter ${c}`; this.text(this.eye.lastChild, c === 'hot' ? 'Stop. Act like a visitor' : c === 'warm' ? 'Somebody is watching you' : 'Somebody looks your way'); } }
    // jobs, the fight in somebody's arms, the throw
    const J = this.J; if (J && !this.bar.hidden && J.T) this.bar.lastChild.firstChild.style.transform = `scaleX(${clamp((t - J.t0) / (J.T * 1000)).toFixed(3)})`; const held = b?.st === 'held' && !w; if (this.fight.hidden === held) { this.fight.hidden = !held; if (held) this.text(this.fight.lastChild, S.touch ? 'Tap as fast as you can' : 'Hit Space as fast as you can'); } if (held) this.fight.children[1].firstChild.style.transform = `scaleX(${o.tug.toFixed(3)})`;
    const p = S.power, thr = p > 0; if (this.pow.hidden === thr) this.pow.hidden = !thr; if (thr) { const n = ceil(p * 9); if (this.pn !== n) { this.pn = n; [...this.pow.lastChild.children].forEach((e, i) => e.classList.toggle('on', i < n)); } } const bad = held ? 0.75 : m > 0.4 ? (m - 0.4) * 1.3 : 0; if (abs((this.ev || 0) - bad) > 0.02) { this.ev = bad; this.edge.style.opacity = bad.toFixed(2); }
    if (this.wheelOn() && !S.touch && hypot(S.me.vx, S.me.vz) > 0.6) this.wheel(false); const dot = S.guard && !w && S.near.grab >= 0 && b?.man < 0; if (this.dot.hidden === dot) this.dot.hidden = !dot;
    this.people(t); this.points(t);
  }
  put(m, id, cls, x, y, k = 1) { if (m.id !== id) { m.id = id; m.new = true; } else m.new = false; const c = `${m.base ||= m.e.className.split(' ')[0]} ${cls} on`; if (m.cls !== c) { m.cls = c; m.e.className = c; } m.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${k !== 1 ? ` scale(${k.toFixed(2)})` : ''}`; return m; }
  off(m) { if (m.id || m.cls !== m.base) { m.id = ''; m.cls = m.base ||= m.e.className.split(' ')[0]; m.e.className = m.cls; m.e.style.opacity = ''; } }
  people(t) { // names over the own crew, an eye over whoever is looking, a cross over the wrong person
    const S = this.S, e = S.cam.position; let n = 0; const all = S.seat < 0, show = S.crew.filter((c) => c[1] >= 0 && c[1] !== S.slot && (all || S.g.role[c[0]] === S.g.role[S.seat])); for (const [i, slot, st, , , , roll] of show) { const p = S.person(slot); if (!p || n >= 11) continue; const d = hypot(p.x - e.x, p.y - e.y, p.z - e.z); if (d > 42 && !st) continue; const q = S.screen(p.x, p.y + TAG + (p.held === 10 ? 0.5 : 0), p.z); if (!q || q[0] < -40 || q[0] > S.wide + 40 || q[1] < 0 || q[1] > S.high) continue; const m = this.put(this.tag[n++], `n${i}`, `${S.g.role[i] ? 'g' : 't'} ${roll ? 'roll' : ''} ${S.talks(slot) > 0.08 ? 'talk' : ''}`, q[0], q[1]); if (m.new) this.text(m.e.firstChild, S.name(i)); m.e.style.opacity = clamp(1.35 - d / 46, 0.35, 1).toFixed(2); }
    if (S.thief) for (const slot of S.eyes) { const p = S.person(slot); if (!p || n >= 16) continue; const q = S.screen(p.x, p.y + TAG, p.z); if (!q) continue; const m = this.put(this.tag[n++], `e${slot}`, `saw ${S.guards.has(slot) ? 'g' : ''}`, q[0], q[1]); if (m.new) m.e.firstChild.replaceChildren(glyph('eye')); m.e.style.opacity = 1; }
    for (; n < 16; n++) { const m = this.tag[n]; if (m.id) { this.off(m); m.e.firstChild.replaceChildren(); } } const low = !this.over.length || !this.mid.firstChild ? 0 : (this.low ||= this.mid.getBoundingClientRect().bottom - S.root.getBoundingClientRect().top); /* signs stay below the big word */ for (const o of this.over) { if (t > o.until) { o.e.remove(); o.dead = 1; continue; } const p = S.person(o.slot), q = p && S.screen(p.x, p.y + (o.k === 'cross' ? 1.35 : 2.1), p.z); o.e.style.visibility = q ? '' : 'hidden'; if (q) { const l = clamp(5 / hypot(p.x - e.x, p.z - e.z), 0.45, 1.25); o.e.style.transform = `translate(${q[0].toFixed(1)}px,${max(q[1], low && low + (o.k === 'cross' ? 66 : 58) * l).toFixed(1)}px) scale(${l.toFixed(2)})`; } } if (this.over.some((o) => o.dead)) this.over = this.over.filter((o) => !o.dead);
  }
  points(t) { // places: the next step, what others have reported
    const S = this.S, f = S.focus(), l = []; const a = this.aim1(); if (a) l.push({ id: 'go', x: a[0], y: a[1], z: a[2], k: S.guard ? 'lock' : S.bag.roll >= 0 ? 'van' : S.wayIn() ? 'door' : GO[S.hint?.[0]] || 'arrow', c: 'go' }); for (const p of S.pings) { const s = p.until - S.q; if (s <= 0) continue; l.push({ id: `p${p.id}`, x: p.x, y: p.y + (p.k === 'radio' ? 0.2 : 1.6), z: p.z, k: SIGN[p.k] || 'alarm', c: `${p.k} ${S.guard ? 'g' : 't'}`, t: p.k === 'radio' && p.by >= 0 ? S.name(p.by) : PING[p.k], o: clamp(s / 1.2) }); }
    if (!S.guard) for (const i in S.fr) { const o = S.fr[i], s = o.pct - S.q; if (o.s === 2 && s > 0) l.push({ id: `f${i}`, x: FRAMES[i].x, y: FRAMES[i].y + 0.3, z: FRAMES[i].z, k: 'bell', c: 'rings', t: `Alarm in ${ceil(s)}` }); } // an empty frame waits for its fake
    if (S.thief && !S.watching() && !S.bag?.st) for (const c of S.crew) if (c[2] === 'cell' && S.bag?.card) { l.push({ id: 'cell', x: DOOR.cell.x, y: 1.6, z: DOOR.cell.z, k: 'cell', c: 'go2', t: 'Let them out' }); break; }
    const tall = S.high >= 560, top = !this.flat ? 150 : tall ? 150 * this.big : 112, foot = this.flat ? 96 : 210, W = S.wide, H = S.high, put = [], near = (q, x, y) => abs(q[0] - x) < 46 && abs(q[1] - y) < 46, pads = S.touch ? (this.flat ? [[W - 260, H - 175, W, H], [0, H - 240, 180, H - 165]] : [[W - 175, H - 265, W, H], [0, H - 412, 64, H - 248]]) : [];
    for (const o of l) { const e = S.edge(o.x, o.y, o.z, 30, top, foot); [o.sx, o.sy, o.on] = e; if (e[2]) put.push([e[0], e[1], o.k]); }
    /* marks at the edge of the screen lie neither on a button nor on another mark */ for (const o of l) if (!o.on) { let x = o.sx, y = o.sy; const low = y > H / 2; for (const [x0, y0, x1, y1] of pads) { const a = S.set.flip ? W - x1 : x0, b = S.set.flip ? W - x0 : x1; if (x > a && x < b && y > y0 - 46 && y < y1) y = y0 - 52; } for (let k = 0; k < 4; k++) { const n = put.find((q) => near(q, x, y)); if (!n) break; if (n[2] === o.k && n[3]) { o.two = true; break; } if (x < 40 || x > W - 40) y = low ? n[1] - 52 : n[1] + 52; else x = n[0] + (x > W / 2 ? -104 : 104); } o.sx = x; o.sy = y; if (!o.two) put.push([x, y, o.k, 1]); }
    for (let i = 0; i < 12; i++) {
      const m = this.mark[i], o = l[i]; if (!o || o.two) { this.off(m); continue; } const d = hypot(o.x - f.x, (o.y - f.y) * 0.6, o.z - f.z), { sx: x, sy: y, on } = o;
      this.put(m, o.id, `${o.c} ${on ? '' : 'far'} ${on ? '' : x < 70 ? 'l' : x > W - 70 ? 'r' : ''}`, x, y); const s = `${o.k}/${o.t || ''}`; if (m.s !== s) { m.s = s; m.e.firstChild.replaceChildren(glyph(o.k)); this.text(m.e.lastChild.firstChild, o.t || ''); } const q = `${round(d)} m`; if (d < 2.2 && o.id === 'go') m.e.style.opacity = 0; else m.e.style.opacity = (o.o ?? 1).toFixed(2); this.text(m.e.lastChild.lastChild, d > 3 ? q : ''); if (!on) { const w = Math.atan2(y - S.high / 2, x - S.wide / 2); m.e.firstChild.style.setProperty('--w', `${((w * 180) / Math.PI).toFixed(0)}deg`); } } void t;
  }
}
void ITEMS;
