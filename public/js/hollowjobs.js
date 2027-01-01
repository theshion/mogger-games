// The small games behind the work in Hollow. Each one gets a box and calls done() when it is solved.
import { h, svg, sfx, buzz, tone } from './ui.js';

const R = (n) => Math.floor(Math.random() * n), mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const at = (el, e) => { const b = el.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 100, ((e.clientY - b.top) / b.height) * 100]; };
const drag = (el, on, up) => { let held = false; el.addEventListener('pointerdown', (e) => { held = true; try { el.setPointerCapture(e.pointerId); } catch { /* fine */ } on(e, true); }); el.addEventListener('pointermove', (e) => held && on(e)); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, (e) => { if (held) { held = false; up?.(e); } }); };
const every = (box, f) => { let last = performance.now(); const go = (t) => { if (!box.isConnected) return; f(Math.min(60, t - last)); last = t; requestAnimationFrame(go); }; requestAnimationFrame(go); };
const pic = (n) => `/img/hollow-j-${n}.webp`, stage = (cls, ...kids) => h(`div.hj-stage.${cls}`, null, kids);

export const TELL = {
  candles: 'Light the candles from the shortest to the tallest', salt: 'Pour the salt around the circle with your finger', music: 'Listen, then play the same notes', radio: 'Move the red needle until the voice is clear', pour: 'Hold to pour, let go between the two lines',
  clock: 'Turn the long hand to the time below', keys: 'Tap a key, then the hook with the same number', gauge: 'Tap when the needle is in the red, three times', wires: 'Pull each wire to the same sign', wipe: 'Rub the glass until you can see through it',
  switches: 'Turn all switches up', valve: 'Turn the wheel until it is open',
};

export const PLAY = {
  candles(box, done) {
    const TALL = [26, 36, 46, 56, 66, 76], tall = mix([0, 1, 2, 3, 4, 5]); let n = 0;
    const els = tall.map((k) => h('button.hj-candle', { 'aria-label': 'Candle', 'data-tall': k, style: { '--i': k, '--t': `${TALL[k]}%` }, onclick: (e) => {
      const el = e.currentTarget; if (el.classList.contains('lit')) return;
      if (k === n) { el.classList.add('lit'); sfx('match'); buzz('light'); if (++n === 6) done(); } else { n = 0; els.forEach((x) => x.classList.remove('lit')); sfx('bad'); buzz('error'); }
    } }));
    box.append(stage('hj-candles', els));
  },
  salt(box, done) {
    const N = 40, on = new Set(), c = h('canvas', { width: 680, height: 680 }), x = c.getContext('2d'), s = stage('hj-salt', c); let last = null, over = false;
    x.setLineDash([3, 13]); x.lineWidth = 3; x.lineCap = 'round'; x.strokeStyle = 'rgba(235,229,217,.55)'; x.beginPath(); x.arc(340, 340, 231, 0, 7); x.stroke(); x.setLineDash([]);
    const grains = (a, b, n) => { for (let i = 0; i < n; i++) { const q = Math.random() * 7, r = Math.random() ** 1.7 * 26, z = 0.8 + Math.random() * 2.3, l = 200 + R(56); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(a + Math.cos(q) * r + 1.5, b + Math.sin(q) * r + 2, z, z); x.fillStyle = `rgb(${l},${l - 4},${l - 14})`; x.fillRect(a + Math.cos(q) * r, b + Math.sin(q) * r, z, z); } };
    drag(c, (e, first) => {
      if (over) return; const [u, w] = at(c, e), d = Math.hypot(u - 50, w - 50); if (first || !last) last = [u, w]; const far = Math.hypot(u - last[0], w - last[1]), k = Math.max(1, Math.ceil(far / 1.6));
      if (d > 21 && d < 47) {
        for (let i = 1; i <= k; i++) { const p = last[0] + ((u - last[0]) * i) / k, q = last[1] + ((w - last[1]) * i) / k, m = Math.hypot(p - 50, q - 50) || 1, z = 34 + (m - 34) * 0.35; grains((50 + ((p - 50) / m) * z) * 6.8, (50 + ((q - 50) / m) * z) * 6.8, 34); const j = Math.floor(((Math.atan2(q - 50, p - 50) / (Math.PI * 2) + 1) % 1) * N), was = on.size; for (const o of [j, (j + 1) % N, (j + N - 1) % N]) on.add(o); if (on.size !== was && on.size % 4 === 0) { sfx('salt'); buzz('tick'); } }
        if (on.size === N) { over = true; s.classList.add('full'); done(); }
      } last = [u, w];
    }, () => { last = null; });
    box.append(s);
  },
  music(box, done) {
    const F = [220, 262, 311, 330, 415], song = Array.from({ length: 4 }, () => R(5)); let n = 0, busy = true;
    const keys = F.map((_, i) => h('button.hj-note', { 'aria-label': `Key ${i + 1}`, onpointerdown: () => { if (busy) return; ring(i); if (i !== song[n]) { busy = true; n = 0; buzz('error'); setTimeout(show, 900); return; } if (++n === 4) { busy = true; done(); } } }));
    const dots = song.map(() => h('i'));
    function ring(i) { tone(F[i], 0, 1.1, 0.13, 'triangle'); tone(F[i] * 2.01, 0, 0.6, 0.045, 'sine'); tone(F[i] * 3.02, 0, 0.3, 0.02, 'sine'); buzz('light'); keys[i].classList.add('on'); setTimeout(() => keys[i].classList.remove('on'), 330); dots.forEach((d, k) => d.classList.toggle('on', k <= n && !busy)); }
    async function show() { busy = true; dots.forEach((d) => d.classList.remove('on')); for (const i of song) { if (!box.isConnected) return; ring(i); await new Promise((r) => setTimeout(r, 580)); } busy = false; }
    box.append(h('div.hj-dots', null, dots), stage('hj-piano', keys)); box.song = song; setTimeout(show, 500);
  },
  radio(box, done) {
    const goal = 14 + R(72); let x = goal > 50 ? 6 : 94, t = 0, held = 0, over = false;
    const wave = svg('<path/>', '0 0 100 40'), needle = h('i'), dial = h('div.hj-dial', { 'data-goal': goal }, needle), bars = h('div.hj-bars', null, Array.from({ length: 5 }, () => h('i')));
    wave.setAttribute('class', 'hj-wave'); wave.setAttribute('preserveAspectRatio', 'none');
    drag(dial, (e) => { x = Math.max(2, Math.min(98, at(dial, e)[0])); }, () => {});
    every(box, (dt) => {
      t += dt; const off = Math.min(1, Math.abs(x - goal) / 26), clear = 1 - off; needle.style.left = `${x}%`;
      let d = 'M0 20'; for (let i = 1; i <= 80; i++) d += `L${i * 1.25} ${20 + Math.sin(i * 0.32 + t / 130) * Math.sin(i * 0.071 + t / 420) * 13 * clear + (Math.random() - 0.5) * 26 * off}`; wave.firstChild.setAttribute('d', d);
      const good = Math.abs(x - goal) < 3; wave.classList.toggle('ok', good); [...bars.children].forEach((b, i) => b.classList.toggle('on', clear * 5 > i + 0.25));
      if (!over) { held = good ? held + dt : 0; if (Math.random() < dt / 420 && off > 0.1) sfx('rub'); if (held > 700) { over = true; done(); } }
    });
    box.append(stage('hj-radio', wave, dial), bars);
  },
  pour(box, done) {
    const lo = 40 + R(34), hi = lo + 11; let f = 0, on = false, over = false;
    const fluid = h('i'), btn = h('button.btn.red', { 'data-lo': lo, 'data-hi': hi }, 'Hold to pour'), y = (p) => 13 + p * 0.78;
    const stop = () => { if (!on || over) return; on = false; box.classList.remove('run'); if (f >= lo && f <= hi) { over = true; done(); } else if (f > hi) { sfx('bad'); buzz('error'); over = true; setTimeout(() => { f = 0; over = false; }, 500); } };
    btn.addEventListener('pointerdown', (e) => { try { btn.setPointerCapture(e.pointerId); } catch { /* fine */ } if (!over) { on = true; box.classList.add('run'); sfx('pour'); } }); for (const k of ['pointerup', 'pointercancel']) btn.addEventListener(k, stop); btn.addEventListener('contextmenu', (e) => e.preventDefault());
    every(box, (dt) => { if (on) { f += dt * 0.036; if (f > 100) stop(); } fluid.style.height = `${Math.min(100, f)}%`; });
    box.append(stage('hj-pour', h('div.hj-stream'), h('div.hj-tumbler', null, h('div.hj-fluid', null, fluid), h('img', { src: pic('glass'), alt: '' }), h('b', { style: { bottom: `${y(lo)}%`, height: `${y(hi) - y(lo)}%` } }))), btn);
  },
  clock(box, done) {
    const goal = (1 + R(11)) * 60 + [0, 15, 30, 45][R(4)]; let m = (goal + 200 + R(300)) % 720, last = null, over = false;
    const s = svg('<g class="hh"><path d="M48.600 55L49 33L46.800 30L50 23L53.200 30L51 33L51.400 55z"/></g><g class="mm"><path d="M48.900 58L49.200 20L50 12L50.800 20L51.100 58z"/></g><circle cx="50" cy="50" r="2.600" class="c"/>', '0 0 100 100');
    const put = () => { s.querySelector('.hh').setAttribute('transform', `rotate(${m / 2} 50 50)`); s.querySelector('.mm').setAttribute('transform', `rotate(${m * 6} 50 50)`); s.dataset.m = m; };
    const a = (e) => { const [x, y] = at(s, e); return ((Math.atan2(y - 50, x - 50) * 180) / Math.PI + 450) % 360; };
    drag(s, (e, first) => { if (over) return; const q = a(e); if (first) { last = q; return; } let d = q - last; if (d > 180) d -= 360; if (d < -180) d += 360; const was = Math.floor(m / 5); m = (m + d / 3 + 720) % 720; last = q; if (Math.floor(m / 5) !== was) { sfx('tick'); buzz('tick'); } put(); }, () => { if (over) return; m = (Math.round(m / 5) * 5) % 720; put(); if (Math.abs(m - goal) < 6 || Math.abs(m - goal) > 714) { m = goal; put(); over = true; done(); } });
    put(); s.dataset.goal = goal; box.append(stage('hj-clock', s), h('div.hj-time', null, `${Math.floor(goal / 60)}:${String(goal % 60).padStart(2, '0')}`));
  },
  keys(box, done) {
    const nums = mix(Array.from({ length: 30 }, (_, i) => 101 + i)).slice(0, 4), left = mix(nums), right = mix(nums); let pick = null, n = 0;
    const key = () => h('img', { src: pic('key'), alt: '' });
    const ks = left.map((v) => h('button.hj-key', { onclick: (e) => { const el = e.currentTarget; if (el.classList.contains('used')) return; ks.forEach((x) => x.classList.toggle('on', x === el)); pick = [v, el]; buzz('tick'); } }, key(), h('b', null, v)));
    const hs = right.map((v) => h('button.hj-hook', { onclick: (e) => { const el = e.currentTarget; if (!pick || el.classList.contains('used')) return; if (pick[0] === v) { el.classList.add('used'); pick[1].classList.add('used'); pick[1].classList.remove('on'); el.append(key()); pick = null; sfx('key'); buzz('light'); if (++n === 4) done(); } else { sfx('bad'); buzz('error'); } } }, h('b', null, v)));
    box.append(stage('hj-rack', hs), h('div.hj-keys', null, ks));
  },
  gauge(box, done) {
    let a = 0, v = 0.11, n = 0, z = 20 + R(60), wide = 22, over = false;
    const s = svg('<path class="z"/><g class="n"><path d="M48.700 58L49.400 24L50 20L50.600 24L51.300 58z"/></g><circle cx="50" cy="50" r="3.400"/>', '0 0 100 100'), dots = [0, 1, 2].map(() => h('i'));
    const ang = (q) => -135 + q * 2.7, P = (q) => { const r = ((ang(q) - 90) * Math.PI) / 180; return `${50 + Math.cos(r) * 33} ${50 + Math.sin(r) * 33}`; };
    const zone = () => { s.dataset.z = z; s.querySelector('.z').setAttribute('d', `M${P(z - wide / 2)}A33 33 0 0 1 ${P(z + wide / 2)}`); };
    const tap = () => { if (over) return; if (Math.abs(a - z) <= wide / 2 + 1.5) { dots[n].classList.add('on'); sfx('valve'); buzz('light'); if (++n === 3) { over = true; return done(); } let q; do q = 16 + R(68); while (Math.abs(q - z) < 22); z = q; wide -= 3; v *= 1.12; zone(); } else { sfx('bad'); buzz('error'); n = Math.max(0, n - 1); dots.forEach((d, i) => d.classList.toggle('on', i < n)); } };
    every(box, (dt) => { if (over) return; a += v * dt; if (a > 100 || a < 0) { v = -v; a = Math.max(0, Math.min(100, a)); } s.dataset.a = a; s.querySelector('.n').setAttribute('transform', `rotate(${ang(a)} 50 50)`); });
    zone(); box.append(h('div.hj-dots', null, dots), stage('hj-gauge', s), h('button.btn.red', { onpointerdown: tap }, 'Stop it'));
  },
  wires(box, done) {
    const C = ['#a3161d', '#c8922f', '#3b7f8c', '#cfc7b6'], G = ['<circle r="2.500"/>', '<path d="M0-3L3 2.300H-3z"/>', '<path d="M-2.400-2.400h4.800v4.800h-4.800z"/>', '<path d="M0-3.300L3.300 0 0 3.300-3.300 0z"/>'], L = mix([0, 1, 2, 3]), Rr = mix([0, 1, 2, 3]), y = (i) => 12.9 + i * 18.06, made = new Set(); let from = null;
    const sign = (x, i, k) => `<g transform="translate(${x} ${y(i)})" fill="${C[k]}" stroke="#000" stroke-width=".3">${G[k]}</g>`;
    const s = svg(`<g class="l"></g><g class="d"></g>${L.map((k, i) => sign(17.5, i, k)).join('')}${Rr.map((k, i) => sign(82.5, i, k)).join('')}`, '0 0 100 80');
    const cable = (x1, y1, x2, y2, c) => { const sag = 5 + Math.abs(x2 - x1) * 0.07, d = `M${x1} ${y1}C${x1 + 20} ${y1 + sag} ${x2 - 20} ${y2 + sag} ${x2} ${y2}`; return `<path class="b" d="${d}"/><path class="w" d="${d}" stroke="${c}"/><path class="s" d="${d}" transform="translate(0 -.7)"/>`; }, d = s.querySelector('.d');
    const row = (q) => Math.max(0, Math.min(3, Math.round((q * 0.8 - 12.9) / 18.06)));
    s.dataset.l = L; s.dataset.r = Rr;
    drag(s, (e, first) => { const [x, q] = at(s, e); if (first) { const i = row(q); from = x < 38 && !made.has(L[i]) ? i : null; if (from != null) sfx('relay'); } if (from == null) return; d.innerHTML = cable(8.1, y(from), Math.max(14, x), q * 0.8, C[L[from]]); },
      (e) => { if (from == null) return; const [x, q] = at(s, e), i = row(q), k = L[from]; d.innerHTML = ''; if (x > 62 && Rr[i] === k) { made.add(k); s.querySelector('.l').insertAdjacentHTML('beforeend', cable(8.1, y(from), 91.9, y(i), C[k])); sfx('relay'); buzz('light'); if (made.size === 4) done(); } else if (x > 62) { sfx('bad'); buzz('error'); } from = null; });
    box.append(stage('hj-wires', s));
  },
  wipe(box, done) { // sometimes there is only the garden behind the glass
    const c = h('canvas', { width: 310, height: 360 }), x = c.getContext('2d'), N = 10, hit = new Set(), who = Math.random() < 0.55; let over = false, k = 0;
    const g = x.createLinearGradient(0, 0, 60, 360); g.addColorStop(0, '#8b989c'); g.addColorStop(1, '#5d6a6f'); x.fillStyle = g; x.fillRect(0, 0, 310, 360); for (let i = 0; i < 26; i++) { const a = R(310), b = R(360), r = 50 + R(90), q = x.createRadialGradient(a, b, 0, a, b, r), l = i % 2 ? '16,24,28' : '215,225,228'; q.addColorStop(0, `rgba(${l},.16)`); q.addColorStop(1, `rgba(${l},0)`); x.fillStyle = q; x.fillRect(0, 0, 310, 360); }
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${Math.random() < 0.6 ? '20,28,32' : '240,246,248'},${0.08 + Math.random() * 0.26})`; const z = 0.5 + Math.random() ** 4 * 2.4; x.fillRect(R(310), R(360), z, z * 1.2); }
    for (let i = 0; i < 16; i++) { const a = R(310), b = R(200), l = 40 + R(140), q = x.createLinearGradient(0, b, 0, b + l); q.addColorStop(0, 'rgba(18,26,30,0)'); q.addColorStop(1, 'rgba(18,26,30,.42)'); x.fillStyle = q; x.fillRect(a, b, 1.6, l); x.beginPath(); x.arc(a + 0.8, b + l, 2.2, 0, 7); x.fill(); }
    x.globalCompositeOperation = 'destination-out'; x.lineWidth = 64; x.lineCap = 'round'; let last = null;
    drag(c, (e, first) => { const q0 = at(c, e), a = q0[0] * 3.1, b = q0[1] * 3.6; if (first || !last) last = [a, b]; x.beginPath(); x.moveTo(...last); x.lineTo(a, b); x.stroke(); for (let t = 0; t <= 1; t += 0.2) { const u = last[0] + (a - last[0]) * t, w = last[1] + (b - last[1]) * t; for (const [p, q] of [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]]) hit.add(`${Math.floor((u + p) / 31)},${Math.floor((w + q) / 36)}`); } last = [a, b]; if (++k % 7 === 0) sfx('rub'); const n = [...hit].filter((q) => q.split(',').every((v) => v >= 0 && v < N)).length; if (!over && n > N * N * 0.8) { over = true; c.classList.add('gone'); if (who) { sfx('body'); buzz('heavy'); } done(); } }, () => { last = null; });
    const w = stage('hj-win', c); w.style.backgroundImage = `url(${pic(who ? 'window' : 'garden')})`; box.append(w);
  },
  switches(box, done) {
    const on = mix([false, false, false, Math.random() < 0.5, true]), els = on.map((_, i) => h('button.hj-switch', { 'aria-label': `Switch ${i + 1}`, cls: on[i] ? 'on' : '', onclick: () => { on[i] = !on[i]; els[i].classList.toggle('on', on[i]); sfx('relay'); buzz('medium'); if (on.every(Boolean)) done(); } }));
    box.append(h('div.hj-switches', null, els));
  },
  valve(box, done) {
    let turn = 0, last = 0, over = false;
    const wheel = h('img', { src: pic('wheel'), alt: '' }), s = stage('hj-valve', wheel), bar = h('i');
    const a = (e) => { const [x, y] = at(s, e); return (Math.atan2(y - 50, x - 50) * 180) / Math.PI; };
    drag(s, (e, first) => { if (over) return; const q = a(e); if (first) { last = q; return; } let d = q - last; if (d > 180) d -= 360; if (d < -180) d += 360; last = q; const was = Math.floor(turn / 45); turn += Math.abs(d); if (Math.floor(turn / 45) !== was) { sfx('valve'); buzz('tick'); } wheel.style.transform = `rotate(${turn}deg)`; bar.style.width = `${Math.min(100, turn / 7.2)}%`; if (turn >= 720) { over = true; done(); } });
    box.append(s, h('div.hj-bar', null, bar));
  },
};

// Opens the card with a small game. onEnd(true) when solved, onEnd(false) when closed.
export function work(root, kind, name, onEnd) {
  const box = h('div.hj-box', { 'data-k': kind }), close = (ok) => { if (!card.isConnected) return; card.remove(); onEnd(ok); };
  const card = h('div.hj', null, h('div.hj-card', null, h('div.hj-top', null, h('b', null, name), h('button.icon', { 'aria-label': 'Close', onclick: () => close(false) }, svg('<path d="M5 5l14 14M19 5L5 19"/>', '0 0 24 24'))), h('p', null, TELL[kind]), box));
  const t0 = performance.now(); let solved = false;
  root.append(card);
  PLAY[kind](box, () => { if (solved) return; solved = true; sfx('item'); buzz('success'); card.classList.add('ok'); setTimeout(() => close(true), Math.max(kind === 'wipe' ? 1300 : 650, 1350 - (performance.now() - t0))); });
  const paper = card.firstChild, fit = () => { const k = Math.min(1, (card.clientHeight - 12) / paper.offsetHeight); paper.style.transform = k < 0.995 && document.body.classList.contains('hw-land') ? `scale(${k})` : ''; }; // a phone on its side is not high
  const room = new ResizeObserver(fit); room.observe(card); room.observe(paper);
  card.shut = () => close(false);
  return card;
}
