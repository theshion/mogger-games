// Paint Job: the screens around a match. Who is who, the choice of a face, the plan, the settings, and at the end every fake next to its original.
import { h, fill, buzz, sheet, closeSheet, soundOn, setSound, tg } from '../ui.js';
import { glyph } from './glyphs.js';
import { desk } from '../keys.js';
import { canFill, filled, swap } from '../wide.js';
import { LOOKS_, TINTS } from './play.js';
import { hung, linen, lies } from './canvas.js';
import { print, pic } from './hud.js';
import { chart, ratio } from './plan.js';
import { WORKS } from './names.js';
import { headline, why, times, list, HOMES, ROOMY, NAME, PEOPLE } from './text.js';

const KEYS = [['W A S D', 'Walk'], ['Mouse', 'Look'], ['E, left button', 'Do what the sign says'], ['R', 'The second thing on the sign'], ['Shift', 'Run'], ['Space', 'Jump, stand up'], ['Z', 'Crouch'], ['1 2 3', 'Pockets'], ['Q', 'Paint'], ['F', 'Grab, or drop and throw'], ['X', 'Drop'], ['C', 'Hand over'], ['T, middle button', 'Shoulder charge'], ['G', 'Gestures'], ['B', 'Show the others a place'], ['V', 'Talk'], ['M, Tab', 'Plan'], ['−  +', 'Mouse speed'], ['O', 'Settings']], legend = () => h('div.pj-legend', null, KEYS.map(([k, t]) => h('div', null, h('kbd', null, k), h('span', null, t))));
const STEPS = [[['photo', 'Photo'], ['paint', 'Paint a fake'], ['cut', 'Cut out the real one'], ['hang', 'Hang the fake'], ['van', 'Off to the van']], [['eye', 'Watch the crowd'], ['inspect', 'Check the paintings'], ['grab', 'Grab a thief'], ['lock', 'Lock them up']]], CARRY = [['camera', 1], ['paint', 2], ['canvas', 5], ['knife', 3], ['tape', 4], ['key', 7], ['note', 9]];
const kept = { id: '', l: [] }; // the fakes of the last match, for the result page

export function extra(v) { // for the result page: the gallery of fakes
  const g = v.g, l = g.cards || []; if (!l.length) return null; return [h('h2.sec', null, 'The fakes'), h('div.pj-wall', null, l.map((c) => { const p = kept.l.find((o) => o.c === c.c && o.f === c.f); return h('figure', null, h('div', null, print(c.f), p?.cv ? h('i.cv', null, copy(p.cv)) : h('i.none')), h('figcaption', null, h('b', null, WORKS[c.f][0]), h('span', null, `${c.pct}% by ${c.by === g.you ? 'you' : g.names[c.by]}${c.found ? ', found out' : ''}`))); }))];
}
const blank = (f) => { const c = h('canvas', { width: 300, height: lies(f) ? 240 : 375 }); linen(c.getContext('2d'), c.width, c.height); return c; }, copy = (s) => { const c = h('canvas', { width: s.width, height: s.height }); c.getContext('2d').drawImage(s, 0, 0); return c; };

export class Menu {
  constructor(S) { this.S = S; this.el = h('div.pj-over'); this.id = ''; this.card = null; this.ending = false; this.fc = 0; }
  get open() { return !!this.card; }
  nm(i) { const S = this.S; return h('b', { cls: i === S.seat ? 'me' : i < S.g.n ? '' : 'cpu' }, S.name(i)); }
  team(r) { const g = this.S.g; return Array.from({ length: g.N }, (_, i) => i).filter((i) => g.role[i] === r).sort((p, q) => (q === this.S.seat) - (p === this.S.seat) || p - q); }
  drawing() { const g = this.S.g; return g.phase === 'pick' && g.draw && this.S.left() > 24000; } // the reel runs

  // draws again only when something has changed
  paint(force) {
    const S = this.S, g = S.g, f = g.phase, mine = S.seat >= 0 && !S.watching(), late = (g.late || []).filter((i) => i !== S.seat), id = [f, g.over, S.touch, mine, f === 'board' ? late : '', f === 'pick' ? `${this.drawing()}${g.look}${g.tint}${g.rdy}` : '', f === 'end' ? this.ending : ''].join('|'); if (!force && id === this.id) return; const fresh = this.id.split('|')[0] !== f; this.id = id; if (fresh) { this.endT = f === 'end' ? performance.now() : 0; if (f !== 'end') this.ending = false; this.reelT = 0; } this.el.className = `pj-over at-${f} ${fresh ? 'fresh' : ''}`;
    if (f === 'board') fill(this.el, this.board(late)); else if (f === 'pick') fill(this.el, this.drawing() ? this.reel() : mine ? this.choose() : this.idle()); else if (f === 'end' && this.ending) { if (fresh || !this.el.firstChild) fill(this.el, this.finale()); } else this.el.replaceChildren(); if (f === 'end' && !this.ending) this.el.replaceChildren(); this.time();
  }
  time() { // every picture
    const S = this.S, g = S.g, t = performance.now(), l = Math.ceil(S.left() / 1000), e = this.el.querySelector('.pj-t'); if (e && e.textContent !== String(l)) { e.textContent = l; e.classList.toggle('low', l <= 5); if (l <= 5 && l > 0 && g.phase === 'pick') S.sfx('tick', { vol: 0.35 }); } if (g.phase === 'pick' && g.draw) { this.spin(t); if (!!this.reelEl?.isConnected !== this.drawing()) this.paint(true); }
    if (g.phase === 'end') { if (!this.ending && this.endT && t - this.endT > 1800) { this.ending = true; this.fc = 0; this.ft = t; this.paint(true); } if (this.ending) this.parade(t); } if (this.card && t - (this.ct || 0) > 320) { this.ct = t; this.maps?.forEach((c, i) => chart(c, i, S)); }
  }
  shown() { const S = this.S, g = S.g; return { look: S.guard ? LOOKS_ + (g.look || 0) : S.seat < 0 ? 0 : g.look || 0, tint: S.seat < 0 ? 0 : g.tint || 0, guard: S.guard }; }

  // ---------------------------------------------------------------- before the match
  board(late) {
    const S = this.S, g = S.g, tm = (t, r, c) => h(`div.${c}`, null, h('span', null, t), h('p', null, this.team(r).map((i) => this.nm(i)))); return h('div.pj-board', null, h('div.pj-title', null, h('span', null, S.info.modes[S.v.mode]?.name || ''), h('h1', null, 'Paint job'), h('p', null, `Swap ${times(g.need, 'painting')} for ${g.need === 1 ? 'a fake' : 'fakes'}. A hundred visitors are watching`)),
      h('div.pj-foot', null, h('ol.pj-steps', null, STEPS[S.guard && !g.draw ? 1 : 0].map(([k, t]) => h('li', null, glyph(k), h('span', null, t)))), g.draw ? h('p.pj-lot', null, 'The game draws who steals and who guards') : h('div.pj-teams', null, tm('Thieves', 0, 'a'), tm('Security', 1, 'b')), h('p.pj-wait', null, late.length ? `Waiting for ${list(late.slice(0, 3).map((i) => S.name(i)))}${late.length > 3 ? ` and ${late.length - 3} more` : ''}` : 'Everybody is here')));
  }
  idle() { return h('div.pj-board', null, h('div.pj-title', null, h('span', null, 'Before the museum opens'), h('h1', null, 'Dressing up'), h('p', null, 'Everybody chooses a face')), h('b.pj-t')); }
  look(d) { const S = this.S, g = S.g, n = S.guard ? 2 : LOOKS_; if (g.rdy.includes(S.seat)) return; g.look = (g.look + d + n) % n; this.wear(); }
  wear() { const S = this.S, g = S.g; buzz('tick'); S.sfx('rustle', { vol: 0.5, rate: 0.95 + Math.random() * 0.12 }); S.act({ a: 'look', c: g.look, k: g.tint }); this.paint(); }
  choose() { // the room with one person in it. Arrows at both sides, the button under the feet
    const S = this.S, g = S.g, n = S.guard ? 2 : LOOKS_, on = g.rdy.includes(S.seat), who = PEOPLE[S.guard ? LOOKS_ + g.look : g.look], us = this.team(S.guard ? 1 : 0).filter((i) => i !== S.seat), arrow = (d, k, t) => h(`button.pj-arrow.${k}`, { 'aria-label': t, disabled: on, onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); this.look(d); } }, glyph(k));
    return h('div.pj-choose', { cls: S.guard ? 'guard' : 'thief' }, h('div.pj-role', null, h('b', null, S.guard ? 'You are security' : 'You are a thief'), h('span', null, S.guard ? `Find ${times(g.role.filter((r) => !r).length, 'thief', 'thieves')} among a hundred visitors` : 'Look like a visitor and act like one'), us.length > 0 && h('span.us', null, `With ${list(us.slice(0, 4).map((i) => S.name(i)))}${us.length > 4 ? ` and ${us.length - 4} more` : ''}`)), h('b.pj-t'), arrow(-1, 'prev', 'The one before'), arrow(1, 'next', 'The next one'),
      h('div.pj-under', null, h('button.pj-pick', { cls: on ? 'on' : '', disabled: on, onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); this.ready(); } }, on ? this.waits() : 'Pick'), h('div.pj-tints', { role: 'group', 'aria-label': 'Colours' }, Array.from({ length: TINTS }, (_, i) => h('button', { cls: i === g.tint ? 'on' : '', disabled: on, 'aria-label': `Outfit ${i + 1}`, onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); if (g.tint === i) return; g.tint = i; this.wear(); } }, i + 1))), h('b.name', null, who), h('span.hint', null, `${g.look + 1} of ${n}. ${S.touch ? 'Swipe to turn' : 'Drag to turn'}`)));
  }
  waits() { const S = this.S, g = S.g, l = S.v.seats.map((s, i) => i).filter((i) => i < g.n && !S.v.seats[i]?.auto && !g.rdy.includes(i)); return l.length ? `Waiting for ${l.length > 1 ? `${l.length} players` : S.name(l[0])}` : 'Here we go'; }
  ready() { const S = this.S, g = S.g; if (g.rdy.includes(S.seat)) return; buzz('success'); S.sfx('plus', { vol: 0.6 }); g.rdy = [...g.rdy, S.seat]; S.act({ a: 'ready' }); this.paint(); }
  // Random roles: a row of pictures runs through a gold frame and stops
  reel() { const S = this.S, r = S.seat >= 0 ? S.g.role[S.seat] : 0, n = 23; this.cells = Array.from({ length: n + 2 }, (_, i) => (i === n - 1 ? r : (i + (n - 1) % 2 + r) % 2)); this.stopAt = n - 1; this.reelEl = h('div.pj-reel', null, h('div.belt', null, this.cells.map((c) => h('div', { cls: c ? 'g' : 't' }, glyph(c ? 'grab' : 'roll'), h('b', null, c ? 'Security' : 'Thief')))), h('i.frame'), h('p', null, 'Who are you today?')); this.was = -1; return this.reelEl; }
  spin(t) {
    if (!this.reelEl?.isConnected || !this.drawing()) return; const gone = 4000 - (this.S.left() - 24000), k = Math.min(1, Math.max(0, gone / 2700)), e = 1 - (1 - k) ** 3.2, at = 1 + (this.stopAt - 1) * e, strip = this.reelEl.firstChild; strip.style.transform = `translateX(calc(${(-at - 0.5).toFixed(3)} * var(--w)))`; const n = Math.round(at); if (n !== this.was) { this.was = n; this.S.sfx('reel', { vol: 0.5, rate: 0.9 + k * 0.3 }); } if (k >= 1 && !this.reelEl.classList.contains('stop')) { this.reelEl.classList.add('stop'); const g = this.S.guard; this.reelEl.lastChild.textContent = this.S.seat < 0 ? '' : g ? 'You guard the museum' : 'You steal the paintings'; this.S.sfx(g ? 'stamp' : 'fled', { vol: 0.7 }); buzz('medium'); } void t;
  }

  // ---------------------------------------------------------------- the end
  finale() {
    const S = this.S, g = S.g, won = S.seat < 0 || g.role[S.seat] === g.winner; this.shots = g.cards || []; for (const c of this.shots) S.works.look(c.c); this.fc = -1; this.stage = h('div.pj-show'); const best = Array.from({ length: g.N }, (_, i) => i).filter((i) => g.role[i] === g.winner).map((i) => [i, this.merit(i)]).filter(([, m]) => m[0] > 0).sort((a, b) => b[1][0] - a[1][0]).slice(0, 3);
    return h('div.pj-end', { cls: won ? 'won' : 'lost' }, h('div.pj-title', null, h('h1', null, headline(g)), h('p', null, why(g))), h('div.pj-low', null, this.stage, best.length > 0 && h('div.pj-best', null, best.map(([i, m]) => h('p', null, this.nm(i), h('span', null, m[1]))))));
  }
  merit(i) { const s = this.S.g.stat?.[i]; if (!s) return [0, '']; return this.S.g.role[i] ? [s.arrests * 4 + s.found * 3 + s.back * 2, s.arrests ? times(s.arrests, 'arrest') : s.found ? times(s.found, 'fake found', 'fakes found') : `${s.back} brought back`] : [s.out * 5 + s.paint / 25 + s.freed * 3 + s.photos, s.out ? `${s.out} in the van` : s.paint ? `Best fake ${s.paint}%` : s.freed ? `${s.freed} freed` : times(s.photos, 'photo')]; }
  parade(t) { // one fake after the other, each next to the real one
    const S = this.S, l = this.shots || []; if (!this.stage?.isConnected) return; for (const c of l) { const w = S.works.get(c.c); if (w && w.st.length >= w.n && w.n && !c.cv) { S.works.look(c.c); c.cv = hung(w.cv, c.f, 300); kept.id = S.g.id; kept.l = l; c.fresh = 1; } } const n = l.length ? Math.floor((t - this.ft - 500) / (l.length > 3 ? 2300 : 3400)) % l.length : -1; if (n < 0 || (n === this.fc && !l[n]?.fresh)) return; const c = l[n]; if (c.fresh && n === this.fc) { c.fresh = 0; } else S.sfx('hung', { vol: 0.4 }); this.fc = n; c.fresh = 0;
    fill(this.stage, h('div.pair', null, h('figure', null, print(c.f), h('figcaption', null, 'Real')), h('figure', { cls: c.found ? 'found' : '' }, c.cv ? copy(c.cv) : blank(c.f), h('figcaption', null, 'Fake'))), h('div.cap', null, h('b', null, WORKS[c.f][0]), h('span', null, `${c.pct}% alike. Painted by ${c.by === S.seat ? 'you' : S.name(c.by)}${c.found ? '. Security found out' : '. Nobody noticed'}`)));
  }

  // ---------------------------------------------------------------- the plan, over the match
  plan() { const S = this.S; if (this.card) return this.close(); if (S.g.phase !== 'play') return; S.giveBack(); this.maps = [0, 1].map(() => h('canvas', { width: 900 })); this.rows = h('div.pj-list'); this.card = h('div.pj-plan', { onpointerdown: (e) => { if (e.target === this.card) { e.stopPropagation(); this.close(); } } }, h('div.in', null, h('div.topline', null, h('b', null, 'The plan'), h('button', { 'aria-label': 'Close', onclick: () => this.close() }, glyph('close'))), h('div.maps', null, [0, 1].map((l) => h('div', { style: { '--a': ratio(l).toFixed(3) } }, h('span', null, l ? 'Upstairs' : 'Ground floor'), this.maps[l]))), h('p.legend', null, h('i.b'), h('span', null, 'Brass key'), h('i.c'), h('span', null, 'Keycard or code'), h('i.f'), h('span', null, 'Fire exit, it rings'), h('i.p'), h('span', null, 'Painting')), this.rows)); S.root.append(this.card); this.crew(); this.ct = 0; this.time(); }
  crew() {
    const S = this.S, g = S.g; if (!this.rows?.isConnected) return; const l = S.crew.filter((c) => S.seat < 0 || g.role[c[0]] === g.role[S.seat]), st = (c) => (c[2] === 'held' ? 'Caught' : c[2] === 'cell' ? 'In the cell' : c[6] ? 'Has a painting' : ''); fill(this.rows, h('div', null, h('h3', null, S.guard ? 'Security' : 'The crew'), l.map((c) => h('p', { cls: c[2] ? 'bad' : '' }, this.nm(c[0]), st(c) ? h('span', null, st(c)) : (c[3] || []).filter(Boolean).map((k) => pic(k)), c[4] > 0 && pic(7), c[5] > 0 && pic(8)))),
      !S.guard && h('div', null, h('h3', null, 'Where things usually lie'), CARRY.map(([k, n]) => h('p', null, pic(n), h('b', null, NAME[n]), h('span', null, HOMES[k].map((r) => ROOMY[r]).join(', ')))), S.got.code && h('p.code', null, h('b', null, 'Gate code'), h('span', null, S.got.code))));
  }
  close() { this.card?.remove(); this.card = null; this.maps = null; buzz('tick'); }

  // ---------------------------------------------------------------- settings
  settings() {
    const S = this.S, o = S.set, row = (k, t, b, f) => h('button.opt', { cls: o[k] ? 'on' : '', onclick: (e) => { o[k] = !o[k]; e.currentTarget.classList.toggle('on', o[k]); buzz('tick'); S.keep(); f?.(); } }, h('div.grow', null, h('b', null, t), h('div.small.dim', null, b)), h('i.sw'));
    const range = (k, name, a, b, more) => { const out = h('b', null, `${Math.round(o[k] * 100)}%`); return h('div.pj-range', null, h('div', null, h('span', null, name), out), h('input', { type: 'range', min: a, max: b, step: 5, value: o[k] * 100, 'aria-label': name, oninput: (e) => { o[k] = e.target.value / 100; out.textContent = `${e.target.value}%`; S.keep(); } }), more && h('p.small.dim', null, more)); };
    const quality = () => h('div.chips', null, [['auto', 'Automatic'], ['high', 'Sharp'], ['low', 'Fast']].map(([k, t]) => h('button.chip', { cls: o.quality === k ? 'on' : '', onclick: (e) => { o.quality = k; S.keep(); buzz('tick'); e.currentTarget.parentNode.replaceWith(quality()); } }, t))), t = tg(), can = desk ? canFill() : !!t?.requestFullscreen && t.isVersionAtLeast?.('8.0'), sound = () => h('button.opt', { cls: soundOn() ? 'on' : '', onclick: (e) => { setSound(!soundOn()); e.currentTarget.classList.toggle('on', soundOn()); buzz('tick'); } }, h('div.grow', null, h('b', null, 'Sound'), h('div.small.dim', null, 'Steps, doors, voices of the crowd')), h('i.sw'));
    sheet([h('h2', null, 'Settings'), S.g.phase === 'play' && S.seat >= 0 && h('button.btn.ghost.pj-stuck', { onclick: () => { S.send('stuck'); closeSheet(); S.hud.tell('Back on your feet', 1400); } }, 'I am stuck'), row('guide', 'Next step', 'An arrow and a line that tell you what to do'), row('hear', 'Hear other players', 'Voices of people who stand close to you'), S.voice.can && h('p.small.dim.pj-mic', null, S.touch ? 'Tap the microphone button in the game to talk' : 'Press V in the game to talk'), sound(), row('music', 'Music', 'A sneaky tune in the background'), S.touch ? range('speed', 'Look around', 40, 220) : range('mouse', 'Mouse speed', 15, 300, 'In the game the keys − and + change it too'), row('soft', 'Calm camera', 'No shaking and no zoom'), S.touch && row('flip', 'Left-handed', 'Walk with the right thumb'), h('div.pj-range', null, h('div', null, h('span', null, 'Picture'))), quality(), h('p.small.dim', null, 'Takes effect the next time you open the table'), can && h('button.btn.ghost', { onclick: () => { buzz('tick'); if (desk) swap(); else try { t.isFullscreen ? t.exitFullscreen() : t.requestFullscreen(); } catch { /* old Telegram */ } closeSheet(); } }, desk ? (filled() ? 'Leave full screen' : 'Full screen') : 'Full screen'), !S.touch && legend(), h('button.btn', { onclick: closeSheet }, 'Done')], { w: 'gallery' });
  }
  key(code) {
    const S = this.S, f = S.g.phase; if (this.card) { if (/^(Escape|KeyM|Tab|Enter|Space)$/.test(code)) { this.close(); return true; } return false; } if (f === 'pick' && S.seat >= 0 && !S.watching() && !this.drawing()) { if (/^(Enter|Space|KeyE)$/.test(code)) { this.ready(); return true; } if (code === 'KeyQ' || code === 'Comma') { this.look(-1); return true; } if (code === 'KeyR' || code === 'Period') { this.look(1); return true; } const n = /^Digit([1-4])$/.exec(code); if (n) { S.g.tint = n[1] - 1; this.wear(); return true; } } return false;
  }
}
