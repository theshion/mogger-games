// Quiet Hours: everything that lies over the picture. The number of the door, the crew, what is left in the torch, the chat of the society, what one can do here.
import { h, fill } from '../ui.js';
import { glyph } from './glyphs.js';
import { THING, SAY, SAYS, STEP, FROM, TINT, post, clock, FOE_ } from './text.js';
const { min, max, round, hypot, abs, ceil } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), now = () => performance.now();
export const tint = (k) => TINT[k] || '#fff';
const KEY = { take: 'drawer', hide: 'hide', help: 'help', key: 'key', fuse: 'fuse', valve: 'valve', lever: 'lever', code: 'code', hold: 'hold', board: 'heli', out: 'out', stop: 'close', grab: 'claw', drop: 'hold' };
const AIM = { go: 'door', run: 'run', flee: 'run', hide: 'hide', chased: 'hide', aside: 'hide', hold: 'hold', board: 'heli', help: 'help', seekkey: 'key', seekfuse: 'fuse', key: 'key', fuse: 'fuse', code: 'code', lever: 'lever', valve: 'valve', tiptoe: 'door', plank: 'door', wait: 'people' };
const DOING = { take: 'Searching', hide: 'Climbing in', help: 'Helping up', key: 'Unlocking', fuse: 'Putting the fuse in', valve: 'Turning', board: 'Getting in' };

export class Hud {
  constructor(S) {
    this.S = S; this.id = {}; this.t = 0; const bar = (k, sign) => h(`div.qh-bar.${k}`, null, glyph(sign), h('div', null, h('i')));
    this.plate = h('div.qh-plate', null, h('b', null, '1'), h('span')); this.where = h('div.qh-where'); this.team = h('div.qh-crew'); this.stepE = h('div.qh-step', { role: 'status' }); this.chat = h('div.qh-chat', { role: 'log' }); this.mid = h('div.qh-say', { role: 'status' }); this.note = h('div.qh-note', { role: 'status' }); this.list = h('div.qh-feed');
    this.life = bar('life', 'heart'); this.batt = bar('batt', 'torch'); this.wind = h('div.qh-wind', null, h('i')); this.state = h('div.qh-state', null, this.life, this.batt, this.wind); this.kit = h('div.qh-kit'); this.ask = h('div.qh-ask'); this.job = h('div.qh-job', { hidden: true }, h('span'), h('div', null, h('i')));
    this.push = h('div.qh-push', { hidden: true }, glyph('hold'), h('div', null, h('b'), h('div', null, h('i')), h('span'))); this.tune = h('div.qh-tune', { hidden: true }, h('div', null, Array.from({ length: 7 }, () => h('i'))), h('b')); this.eye = h('div.qh-eye', { hidden: true }, glyph('eye'), h('div', null, h('i'))); this.tags = h('div.qh-tags'); this.edge = h('div.qh-edge'); this.hit = h('div.qh-hit'); this.cover = h('div.qh-cover', { hidden: true }, h('i'), h('i')); this.dot = h('div.qh-dot'); this.air = h('div.qh-air', { hidden: true }, h('i'));
    this.look = h('div.qh-watch', { hidden: true }, h('button', { 'aria-label': 'The one before', onclick: () => S.nextWatch(-1) }, glyph('prev')), h('div', null, h('span', null, 'Watching'), h('b'), h('p')), h('button', { 'aria-label': 'The next one', onclick: () => S.nextWatch(1) }, glyph('next')));
    this.words = h('div.qh-words', { hidden: true }, SAY.map((t, i) => h('button', { tabindex: -1, onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); S.talk(i); } }, glyph(SAYS[i]), h('span', null, t), h('kbd', null, i + 1))));
    this.digits = h('div.qh-digits', null, h('b'), h('b'), h('b')); this.padE = h('div.qh-code', { hidden: true }, h('p', null, 'Type the number from the walls'), this.digits, h('div.keys', null, [1, 2, 3, 4, 5, 6, 7, 8, 9, 'x', 0, '<'].map((k) => h('button', { tabindex: -1, 'aria-label': k === 'x' ? 'Close' : k === '<' ? 'Delete' : String(k), onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); S.type(k); } }, k === 'x' ? glyph('close') : k === '<' ? glyph('prev') : k))), h('span', null, 'The dots under a number say which place it has'));
    this.el = h('div.qh-hud', { hidden: true }, this.cover, this.edge, this.hit, this.tags, this.dot, this.plate, this.where, this.team, this.list, h('div.qh-col', null, this.stepE, this.push, this.tune, this.chat), this.eye, this.mid, this.note, this.state, this.air, this.kit, this.job, this.ask, this.look, this.words, this.padE);
    this.tag = Array.from({ length: 12 }, () => { const e = h('div.qh-tag', null, h('b'), h('i')); this.tags.append(e); return { e, id: '' }; }); this.mark = Array.from({ length: 8 }, () => { const e = h('div.qh-mark', null, h('i'), h('div'), h('span')); this.tags.append(e); return { e, id: '' }; }); this.pings = [];
  }
  once(k, id, f) { if (this.id[k] === id) return false; this.id[k] = id; f(); return true; }
  text(e, t) { if (e.textContent !== t) e.textContent = t; }

  set() { // who sees what
    const S = this.S, g = S.g, on = g.phase === 'play', w = S.watching(); this.once('set', `${on}|${w}|${S.touch}|${S.seat}|${S.st}|${!!S.sit}`, () => { this.el.hidden = !on; this.el.className = `qh-hud ${w ? 'looks' : ''} ${S.touch ? '' : 'keys'} ${S.st ? `is-${S.st}` : ''}`; this.look.hidden = !w || !on; this.id.ask = this.id.kit = null; this.veil(); }); if (!on) return; this.door(); this.crew(); this.bag(); this.near(); this.step(); this.watching();
  }
  clear(x, y) { // a mark never lies on a button or on the life at the bottom
    const S = this.S, t = performance.now(); if (!this.flat) return [S.touch ? Math.min(x, S.wide - 78) : x, y];
    if (!this.taken || t - this.takenT > 800) { this.takenT = t; const R = this.el.parentElement, o = R.getBoundingClientRect(); this.taken = [...R.querySelectorAll('.qh-b,.qh-state,.qh-kit,.qh-feed>:not(.off)')].map((e) => { const r = e.getBoundingClientRect(); return r.width ? [r.left - o.left - 20, r.right - o.left + 20, r.top - o.top - 30, r.bottom - o.top + 18, /\b(qk|mic)\b/.test(e.className)] : null; }).filter(Boolean); }
    for (let i = 0; i < 6; i++) { const r = this.taken.find((q) => x > q[0] && x < q[1] && y > q[2] && y < q[3]); if (!r) break; if (r[4]) x = r[0] + r[1] < S.wide ? r[1] + 1 : r[0] - 1; else y = r[2] - 1; } return [x, y];
  }
  reset() { this.id = {}; this.mid.replaceChildren(); this.list.replaceChildren(); this.chat.replaceChildren(); this.stepE.replaceChildren(); this.note.className = 'qh-note'; this.doing(null); this.say2(false); this.keypad(false); clearTimeout(this.sayT); for (const m of [...this.tag, ...this.mark]) this.off(m); this.set(); }
  size() { const { wide, high } = this.S; this.flat = wide > high; }
  watching() { const S = this.S; if (!S.watching()) return; const b = this.look.children[1]; this.text(b.children[1], S.watch >= 0 ? (S.watch === S.seat ? 'You' : S.name(S.watch)) : 'The building'); this.text(b.children[2], S.seat < 0 || S.auto() ? '' : S.st === 'safe' ? 'You are in the helicopter' : S.parts.go?.back > 0 || S.g.mode === 'endless' ? 'You wake up at the next stairs' : 'You are out of this round'); }

  // ---------------------------------------------------------------- the door, the floor, the crew
  door() { const S = this.S, n = S.front, g = S.g; this.once('door', `${n}/${g.last}`, () => { const b = this.plate.firstChild, was = +b.textContent || 0; this.text(b, String(n)); this.text(this.plate.lastChild, g.last ? `of ${g.last}` : 'doors'); if (n > was && this.seen) { this.plate.classList.remove('hop'); void this.plate.offsetWidth; this.plate.classList.add('hop'); } this.seen = true; }); this.text(this.where, S.place || ''); }
  crew() { this.veil();
    const S = this.S, l = S.parts.crew || [], g = S.g, N = l.length; if (!N) return; const left = (c) => (c[0] === 'down' ? max(0, ceil(c[4] - (now() - S.crewAt) / 1000)) : 0);
    this.once('crew', `${S.seat}|${this.flat}|${l.map((c, i) => `${c[0]}${round(c[1] / 8)}${left(c)}${c[5] >= 0 ? 'h' : ''}${g.look[i]}`)}`, () => fill(this.team, l.map((c, i) => h('div', { cls: `${c[0]} ${i === S.seat ? 'me' : ''} ${c[5] >= 0 ? 'hid' : ''}`, style: { '--c': tint(g.look[i]?.[1] ?? 0), '--k': clamp(c[1] / 100).toFixed(2) } }, h('i', null, c[0] === 'down' ? left(c) : c[0] === 'safe' ? glyph('check') : c[0] === 'turned' ? glyph('claw') : c[0] === 'out' ? glyph('close') : [...S.name(i, true)][0]?.toUpperCase() || '?'), h('span', null, S.name(i, true)))))); this.team.classList.toggle('many', N > 6);
  }
  // ---------------------------------------------------------------- pockets
  bag() {
    const S = this.S, b = S.parts.bag || [0, 0, 0, 0], on = S.seat >= 0 && !S.watching() && S.st !== 'turned', cool = S.own.cool > S.q ? 1 : 0, tea = S.own.tea > S.q ? 1 : 0; this.once('kit', `${on}|${b}|${S.touch}|${cool}|${tea}`, () => {
      if (!on) return this.kit.replaceChildren(); const was = this.had || b; this.had = [...b]; fill(this.kit, THING.map(([k, name], i) => h('button', { tabindex: -1, 'aria-label': name, cls: `${b[i] ? '' : 'none'} ${b[i] > was[i] ? 'new' : ''} ${(i === 2 && cool) || (i === 1 && tea) ? 'busy' : ''}`, onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); S.use(i); } }, glyph(k), h('b', null, b[i] || ''), !S.touch && h('kbd', null, i + 1))));
    });
  }
  // ---------------------------------------------------------------- what one can do here
  near() {
    const S = this.S, K = !S.touch, rows = [], o = S.near[0]; if (K && S.control() && !S.code) { if (S.sit) rows.push(['E', 'Come out']); else if (S.holding) rows.push(['E', 'Let go']); else if (S.job) { /* the bar says it */ } else if (S.st === 'turned') { rows.push(['E', S.near.length ? `Grab ${S.near[0].text}` : 'Grab', S.near.length ? '' : 'less']); if (S.own.vent <= S.q) rows.push(['Q', 'Take the vent to the others', 'less']); } else if (o) rows.push([o.dim ? '' : 'E', o.text, o.dim ? 'dull' : '']); }
    this.once('ask', rows.map((r) => r.join()).join('|'), () => fill(this.ask, rows.map(([k, t, c]) => h('div', { cls: c || '' }, k && h('kbd', null, k), h('span', null, t))))); const aim = !!o && !o.dim && !S.sit; if (this.dotOn !== aim) { this.dotOn = aim; this.dot.classList.toggle('on', aim); }
  }
  claw() { const e = h('div.qh-claw', { cls: (this.left = !this.left) ? 'left' : '' }, h('i'), h('i'), h('i')); this.el.append(e); setTimeout(() => e.remove(), 340); } // somebody who has turned grabs
  doing(J) { this.J = J; const on = !!J?.T; this.job.hidden = !on; if (on) this.text(this.job.firstChild, DOING[J.k] || ''); }
  sign(o) { const S = this.S; return S.sit ? ['out', 'Come out'] : S.holding ? ['hold', 'Let go'] : S.job ? ['close', 'Stop'] : S.st === 'turned' ? ['claw', o ? 'Grab' : ''] : o ? [KEY[o.k], o.text] : ['hand', '']; }

  // ---------------------------------------------------------------- what to do next
  step() {
    const S = this.S, H0 = S.hint, k = H0?.[0], s = S.set.guide && k && STEP[k], L = H0?.[4] ? (S.parts.lk || []).find((x) => x[0] === H0[4]) : null; let t = s ? s[1] : '', sub = s ? s[2] : ''; if (k === 'seekfuse' || k === 'fuse') { if (L) { t = k === 'fuse' ? `Put the fuse in` : 'Find the fuses'; sub = `${L[3] + L[2]} of ${L[4]} found. ${k === 'fuse' ? 'The box hangs on the wall' : 'Look into the drawers'}`; } } if (k === 'valve' && L) { const n = [0, 1, 2, 3].filter((b) => L[5] & (1 << b)).length; sub = `${n} of ${S.stage?.tower?.rooms[H0[4] - 1]?.valves?.length || 3} are shut`; }
    if (S.roofT != null && !S.landed) { t = `Helicopter in ${clock(ceil(S.roofT))}`; sub = S.g.mode === 'hunt' ? 'Hold out' : 'Keep them off with your torches'; } const id = `${S.touch}|${t}|${sub}`; if (this.id.step === id) return; const fresh = !this.id.step?.startsWith(`${S.touch}|${t}|`) && !(S.roofT != null && this.id.step?.includes('Helicopter')); this.id.step = id; if (!t) return this.stepE.replaceChildren(); if (!fresh && this.stepE.firstChild) { this.text(this.stepE.querySelector('b'), t); this.text(this.stepE.querySelector('span'), sub); return; } fill(this.stepE, glyph(S.roofT != null ? 'heli' : s[0]), h('div', null, h('b', null, t), h('span', null, sub))); this.stepE.className = `qh-step ${['hide', 'chased', 'run', 'flee', 'hunter', 'still', 'aside', 'hold', 'board'].includes(k) ? 'hot' : ''}`;
  }

  // ---------------------------------------------------------------- words
  tell(t, ms = 2600) { this.text(this.note, t); this.note.classList.add('on'); clearTimeout(this.noteT); this.noteT = setTimeout(() => this.note.classList.remove('on'), ms); }
  say(t, sub = '', tone = '', ms = 2600) { fill(this.mid, h('b', { cls: tone }, t), sub && h('span', null, sub)); clearTimeout(this.sayT); this.sayT = setTimeout(() => this.mid.replaceChildren(), ms); }
  feed(t, sign, tone = '') { const e = h('p', { cls: tone }, glyph(sign), h('span', null, t)); this.list.prepend(e); while (this.list.children.length > (this.flat ? 4 : 3)) this.list.lastChild.remove(); setTimeout(() => e.classList.add('off'), 4600); setTimeout(() => e.remove(), 5100); }
  message(who, text, ...a) { // a card of the society's group
    const t = post(text, ...a); if (!t) return; const [name, c] = FROM[who] || FROM.grp, e = h('div.qh-card', { style: { '--c': c } }, h('i', null, name[0]), h('div', null, h('b', null, name), h('span', null, t))); this.chat.prepend(e); while (this.chat.children.length > 2) this.chat.lastChild.remove(); setTimeout(() => e.classList.add('off'), 5600); setTimeout(() => e.remove(), 6000);
  }
  ouch(hp) { const e = this.hit; e.style.setProperty('--h', clamp(hp / 50, 0.35, 1)); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  cause(k) { return FOE_[k === 9 && this.S.at === this.S.last ? 11 : k] || ['The neighbours', 'Stay together and listen']; }

  // ---------------------------------------------------------------- quick words and the number lock
  say2(on) { this.words.hidden = !on; if (on) this.keypad(false); }
  get talks() { return !this.words.hidden; }
  keypad(on) { this.padE.hidden = !on; if (on) { this.words.hidden = true; this.typed(''); } this.S.root.classList.toggle('coding', on); this.near(); }
  typed(s) { [...this.digits.children].forEach((e, i) => { this.text(e, s[i] ?? ''); e.className = s[i] != null ? 'on' : ''; }); }
  wrong() { this.padE.classList.remove('bad'); void this.padE.offsetWidth; this.padE.classList.add('bad'); this.typed(''); }
  // In a hiding place: only a slit is left to look through
  veil() { const S = this.S, w = S.sit && !S.watching() ? `${S.sit.way || 'in'} ${S.sit.k || ''}` : ''; this.once('veil', w, () => { this.cover.hidden = this.air.hidden = !w; this.cover.className = `qh-cover ${w}`; }); }

  // ---------------------------------------------------------------- every picture
  frame(dt) {
    const S = this.S, g = S.g; if (g.phase !== 'play' || !S.cam) return; this.t += dt; const t = now(), o = S.own, w = S.watching(), act = !w && S.seat >= 0; if (t - (this.slow || 0) > 180) { this.slow = t; this.door(); this.crew(); this.bag(); this.near(); this.step(); }
    const fill1 = (e, k, v, low) => { v = clamp(v); if (abs((this[k] ?? -1) - v) > 0.004) { this[k] = v; e.style.transform = `scaleX(${v.toFixed(3)})`; } const c = `${k}L`; if (this[c] !== low) { this[c] = low; e.parentNode.parentNode.classList.toggle('low', low); } }; if (act) { fill1(this.life.lastChild.firstChild, 'lifeV', o.hp / 100, o.hp <= 35); fill1(this.batt.lastChild.firstChild, 'battV', o.batt / 100, o.batt < 15); const s = clamp(S.wind); if (abs((this.windV ?? -1) - s) > 0.01) { this.windV = s; this.wind.firstChild.style.transform = `scaleX(${s.toFixed(3)})`; this.wind.classList.toggle('on', s < 0.985); } this.wind.classList.toggle('tea', o.tea > S.q); }
    const J = this.J; if (J && !this.job.hidden) this.job.lastChild.firstChild.style.transform = `scaleX(${clamp((t - J.t0) / (J.T * 1000)).toFixed(3)})`; if (!this.air.hidden) this.air.firstChild.style.transform = `scaleX(${clamp(1 - o.hide / 100).toFixed(3)})`;
    const see = act && !S.sit && S.st === '' ? o.seen : 0; this.sv = (this.sv || 0) + (see - (this.sv || 0)) * (1 - Math.exp(-dt * 10)); const on = this.sv > 0.03; if (this.eye.hidden === on) this.eye.hidden = !on; if (on) { this.eye.lastChild.firstChild.style.transform = `scaleX(${this.sv.toFixed(3)})`; this.eye.classList.toggle('hot', this.sv > 0.75); }
    const k = S.knock, k1 = !!k && abs(k[0] - S.at) < 3; if (this.push.hidden === k1) this.push.hidden = !k1; if (k1) { const b = this.push.lastChild; this.text(b.firstChild, k[4] >= k[3] ? 'The door holds' : `${k[4]} of ${k[3]} hold the door`); b.children[1].firstChild.style.transform = `scaleX(${clamp(k[1] / 100).toFixed(3)})`; this.push.classList.toggle('bad', k[4] < k[3]); this.text(b.lastChild, `Hold on for ${ceil(max(0, S.knockEnd - S.q))}`); }
    const n = S.music, n1 = !!n && n[0] === S.at && act; if (this.tune.hidden === n1) this.tune.hidden = !n1; if (n1) { this.tune.classList.toggle('stop', !n[1]); this.text(this.tune.lastChild, n[1] ? 'They play. Move' : 'Stand still'); }
    const bad = act ? clamp((45 - o.hp) / 45) * 0.8 + (S.st === 'down' ? 0.5 : 0) + this.sv * 0.35 : 0, v = bad * (0.82 + 0.18 * Math.sin(this.t * 5)); if (abs((this.ev || 0) - v) > 0.015) { this.ev = v; this.edge.style.opacity = clamp(v).toFixed(2); } if (this.talks && !S.touch && hypot(S.me.vx, S.me.vz) > 2.8) this.say2(false); this.people(t); this.points(t);
  }
  put(m, id, cls, x, y, k = 1) { m.new = m.id !== id; m.id = id; const c = `${(m.base ||= m.e.className.split(' ')[0])} ${cls} on`; if (m.cls !== c) { m.cls = c; m.e.className = c; } m.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${k !== 1 ? ` scale(${k.toFixed(2)})` : ''}`; return m; }
  off(m) { if (m.id || m.cls) { m.id = ''; m.cls = ''; m.base ||= m.e.className.split(' ')[0]; m.e.className = m.base; m.e.style.opacity = ''; } }
  people() { // names over the others, as long as one is not far away
    const S = this.S, e = S.cam.position, l = S.crew || []; let n = 0; for (const p of l) { if (n >= 12 || (S.watching() && p.seat === S.watch)) continue; const d = hypot(p.hx - e.x, p.hy - e.y, p.hz - e.z); if (d > 30 || abs(p.at - S.at) > 2 || p.dead) continue; const q = S.screen(p.hx, p.hy + 0.34, p.hz); if (!q || q[0] < -50 || q[0] > S.wide + 50 || q[1] < 20 || q[1] > S.high) continue; const c = S.parts.crew?.[p.seat] || [], m = this.put(this.tag[n++], `n${p.seat}`, `${c[0] || ''} ${S.talking(p.seat) > 0.06 ? 'talk' : ''} ${p.sits ? 'hid' : ''}`, q[0], q[1]); if (m.new) { this.text(m.e.firstChild, S.name(p.seat)); m.e.style.setProperty('--c', tint(S.g.look[p.seat]?.[1] ?? 0)); } const o = clamp(1.25 - d / 30, 0.25, 1).toFixed(2); if (m.o !== o) { m.o = o; m.e.style.opacity = o; } const hp = clamp((c[1] ?? 100) / 100).toFixed(2); if (m.hp !== hp) { m.hp = hp; m.e.style.setProperty('--k', hp); } } for (; n < 12; n++) this.off(this.tag[n]);
  }
  points() { // where to go, who needs help, what somebody shows
    const S = this.S, l = [], H0 = S.hint, f = S.cam.position; if (S.set.guide && H0 && H0[1] && AIM[H0[0]] && !S.watching() && !S.sit) { const near = H0[0] === 'go' || H0[0] === 'run'; l.push({ id: `go${H0[0]}${H0[4]}`, x: H0[1] / 50, y: H0[2] / 50 + (near ? 0.5 : 0), z: H0[3] / 50, k: AIM[H0[0]], t: near && H0[4] ? `Door ${H0[4]}` : '', c: `go ${['hide', 'chased', 'aside', 'hold', 'board'].includes(H0[0]) ? 'hot' : ''}`, far: 1.5 }); }
    for (const p of S.crew || []) if (p.down && H0?.[0] !== 'help') l.push({ id: `d${p.seat}`, x: p.x, y: p.y + 0.9, z: p.z, k: 'help', t: S.name(p.seat), c: 'down' }); for (const p of this.pings) { const s = p.until - S.q; if (s > 0) l.push({ id: `p${p.by}`, x: p.x, y: p.y, z: p.z, k: 'ping', t: S.name(p.by), c: 'ping', o: clamp(s / 0.8) }); }
    const top = this.flat ? 84 : 168, foot = this.flat ? (S.touch ? 90 : 116) : 236; for (let i = 0; i < 8; i++) { const m = this.mark[i], o = l[i]; if (!o) { this.off(m); continue; } const [x0, y0, on] = S.edge(o.x, o.y, o.z, 30, top, foot), [x, y] = this.clear(x0, y0), d = hypot(o.x - f.x, o.y - f.y, o.z - f.z); this.put(m, o.id, `${o.c} ${on ? '' : 'out'}`, x, y); if (m.new || m.k !== o.k) { m.k = o.k; m.e.children[1].replaceChildren(glyph(o.k)); } this.text(m.e.lastChild, on && d > 3 ? [o.t, `${round(d)} m`].filter(Boolean).join(', ') : o.t || ''); const a = (o.o ?? 1) * (on && o.far && d < o.far ? 0 : on && d < 2.2 ? 0.45 : 1); if (m.a !== a) { m.a = a; m.e.style.opacity = a.toFixed(2); } if (!on) m.e.style.setProperty('--w', `${Math.atan2(y - S.high / 2, x - S.wide / 2).toFixed(2)}rad`); }
  }
  spot(by, x, y, z, s) { this.pings = this.pings.filter((p) => p.by !== by); this.pings.push({ by, x, y, z, until: s }); }
}
