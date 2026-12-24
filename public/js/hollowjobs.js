// The small games behind the work in Hollow. Each one gets a box and calls done() when it is solved.
import { h, svg, sfx, buzz, tone } from './ui.js';

const R = (n) => Math.floor(Math.random() * n), mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const at = (el, e) => { const b = el.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 100, ((e.clientY - b.top) / b.height) * 100]; };
const drag = (el, on, up) => { let held = false; el.addEventListener('pointerdown', (e) => { held = true; try { el.setPointerCapture(e.pointerId); } catch { /* fine */ } on(e, true); }); el.addEventListener('pointermove', (e) => held && on(e)); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, (e) => { if (held) { held = false; up?.(e); } }); };
const every = (box, f) => { let last = performance.now(); const go = (t) => { if (!box.isConnected) return; f(Math.min(60, t - last)); last = t; requestAnimationFrame(go); }; requestAnimationFrame(go); };

export const TELL = {
  candles: 'Tap the candles from the shortest to the tallest', salt: 'Draw around the circle with your finger', music: 'Listen, then play the same notes', radio: 'Move the needle until the voice is clear', pour: 'Hold to pour, let go between the lines',
  clock: 'Turn the hand to the time below', keys: 'Tap a key, then the hook with the same number', gauge: 'Tap when the needle is in the green, three times', wires: 'Pull each wire to the same sign', wipe: 'Rub until you can see through it',
  switches: 'Turn all switches up', valve: 'Turn the wheel until it is open',
};

export const PLAY = {
  candles(box, done) {
    const tall = mix([26, 36, 46, 56, 66, 76]), order = [...tall].sort((a, b) => a - b); let n = 0;
    const els = tall.map((t) => h('button.hj-candle', { style: { '--t': `${t}%` }, onclick: (e) => {
      const el = e.currentTarget; if (el.classList.contains('lit')) return;
      if (t === order[n]) { el.classList.add('lit'); sfx('match'); buzz('light'); if (++n === 6) done(); } else { n = 0; els.forEach((x) => x.classList.remove('lit')); sfx('bad'); buzz('error'); }
    } }, h('i'), h('b')));
    box.append(h('div.hj-candles', null, els));
  },
  salt(box, done) {
    const N = 40, seg = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, b = ((i + 0.72) / N) * Math.PI * 2, p = (q) => `${50 + Math.cos(q) * 34} ${50 + Math.sin(q) * 34}`; return `<path d="M${p(a)}A34 34 0 0 1 ${p(b)}"/>`; }).join('');
    const s = svg(`<circle cx="50" cy="50" r="34" class="g"/><path class="st" d="M50 22L66.500 72.700 23.400 41.300H76.600L33.500 72.700z"/>${seg}`, '0 0 100 100'), parts = [...s.querySelectorAll('path')].slice(1); let n = 0; s.setAttribute('class', 'hj-salt');
    drag(s, (e) => { const [x, y] = at(s, e), d = Math.hypot(x - 50, y - 50); if (d < 22 || d > 47) return; const i = Math.floor(((Math.atan2(y - 50, x - 50) / (Math.PI * 2) + 1) % 1) * N); for (const k of [i, (i + 1) % N, (i + N - 1) % N]) if (!parts[k].classList.contains('on')) { parts[k].classList.add('on'); n++; if (n % 4 === 0) { sfx('salt'); buzz('tick'); } if (n === N) { s.classList.add('full'); done(); } } });
    box.append(s);
  },
  music(box, done) {
    const F = [262, 330, 392, 523], song = Array.from({ length: 4 }, () => R(4)); let n = 0, busy = true;
    const pads = F.map((f, i) => h('button.hj-pad', { onclick: () => { if (busy) return; ring(i); if (i !== song[n]) { busy = true; n = 0; buzz('error'); setTimeout(show, 900); return; } if (++n === 4) { busy = true; done(); } } }, svg(['<circle cx="12" cy="12" r="6.500"/>', '<path d="M12 4.500l8 14H4z"/>', '<path d="M5.500 5.500h13v13h-13z"/>', '<path d="M12 3.500l8 8.500-8 8.500-8-8.500z"/>'][i], '0 0 24 24')));
    const dots = song.map(() => h('i'));
    function ring(i) { tone(F[i], 0, 0.5, 0.14, 'sine'); tone(F[i] * 2, 0, 0.25, 0.05, 'sine'); buzz('light'); pads[i].classList.add('on'); setTimeout(() => pads[i].classList.remove('on'), 300); dots.forEach((d, k) => d.classList.toggle('on', k <= n && !busy)); }
    async function show() { busy = true; dots.forEach((d) => d.classList.remove('on')); for (const i of song) { if (!box.isConnected) return; ring(i); await new Promise((r) => setTimeout(r, 520)); } busy = false; }
    box.append(h('div.hj-dots', null, dots), h('div.hj-pads', null, pads)); setTimeout(show, 500);
  },
  radio(box, done) {
    const goal = 14 + R(72); let x = goal > 50 ? 6 : 94, t = 0, held = 0, over = false;
    const wave = svg('<path class="w"/>', '0 0 100 40'), dial = svg(`${Array.from({ length: 41 }, (_, i) => `<path d="M${5 + i * 2.25} ${i % 5 ? 13 : 8}V20"/>`).join('')}<path class="n" d="M50 2V26"/>`, '0 0 100 28'), bars = h('div.hj-bars', null, Array.from({ length: 5 }, () => h('i')));
    dial.setAttribute('class', 'hj-dial'); wave.setAttribute('class', 'hj-wave'); dial.setAttribute('preserveAspectRatio', 'none');
    drag(dial, (e) => { x = Math.max(4, Math.min(96, at(dial, e)[0])); });
    every(box, (dt) => {
      if (over) return; t += dt; const near = Math.max(0, 1 - Math.abs(x - goal) / 26), fine = Math.abs(x - goal) < 2.6; dial.querySelector('.n').setAttribute('d', `M${x} 2V26`);
      let d = ''; for (let i = 0; i <= 100; i += 2) d += `${i ? 'L' : 'M'}${i} ${(20 + Math.sin(i / 7 + t / 160) * 13 * near * Math.sin(i / 19 + t / 700) + (Math.random() - 0.5) * 26 * (1 - near)).toFixed(1)}`;
      wave.firstChild.setAttribute('d', d); [...bars.children].forEach((b, i) => b.classList.toggle('on', near * 5 > i + 0.3));
      held = fine ? held + dt : 0; wave.classList.toggle('ok', fine); if (held > 750) { over = true; sfx('live'); done(); }
    });
    box.append(h('div.hj-radio', null, wave, bars, dial));
  },
  pour(box, done) {
    const lo = 52 + R(26), hi = lo + 11; let f = 0, on = false, over = false;
    const fluid = h('i'), glass = h('div.hj-glass', null, fluid, h('b', { style: { bottom: `${lo}%`, height: `${hi - lo}%` } })), btn = h('button.btn.red', null, 'Hold to pour');
    const stop = () => { if (!on || over) return; on = false; box.classList.remove('run'); if (f >= lo && f <= hi) { over = true; done(); } else if (f > hi) { sfx('bad'); buzz('error'); over = true; setTimeout(() => { f = 0; over = false; }, 500); } };
    btn.addEventListener('pointerdown', (e) => { try { btn.setPointerCapture(e.pointerId); } catch { /* fine */ } if (!over) { on = true; box.classList.add('run'); sfx('pour'); } }); for (const k of ['pointerup', 'pointercancel']) btn.addEventListener(k, stop); btn.addEventListener('contextmenu', (e) => e.preventDefault());
    every(box, (dt) => { if (on) { f += dt * 0.036; if (f > 100) stop(); } fluid.style.height = `${Math.min(100, f)}%`; });
    box.append(h('div.hj-pour', null, h('div.hj-tap'), glass), btn);
  },
  clock(box, done) {
    const goal = (1 + R(11)) * 60 + [0, 15, 30, 45][R(4)]; let m = (goal + 200 + R(300)) % 720, last = null, over = false;
    const s = svg(`<circle cx="50" cy="50" r="46" class="f"/>${Array.from({ length: 12 }, (_, i) => `<path d="M50 ${i % 3 ? 9 : 7}V${i % 3 ? 13 : 16}" transform="rotate(${i * 30} 50 50)"/>`).join('')}<g class="hh"><path d="M50 54V29"/></g><g class="mm"><path d="M50 56V14"/><circle cx="50" cy="18" r="5"/></g><circle cx="50" cy="50" r="3" class="c"/>`, '0 0 100 100'); s.setAttribute('class', 'hj-clock');
    const put = () => { s.querySelector('.hh').setAttribute('transform', `rotate(${m / 2} 50 50)`); s.querySelector('.mm').setAttribute('transform', `rotate(${m * 6} 50 50)`); };
    const a = (e) => { const [x, y] = at(s, e); return ((Math.atan2(y - 50, x - 50) * 180) / Math.PI + 450) % 360; };
    drag(s, (e, first) => { if (over) return; const q = a(e); if (first) { last = q; return; } let d = q - last; if (d > 180) d -= 360; if (d < -180) d += 360; const was = Math.floor(m / 5); m = (m + d / 3 + 720) % 720; last = q; if (Math.floor(m / 5) !== was) { sfx('tick'); buzz('tick'); } put(); }, () => { if (over) return; m = (Math.round(m / 5) * 5) % 720; put(); if (Math.abs(m - goal) < 6 || Math.abs(m - goal) > 714) { m = goal; put(); over = true; done(); } });
    put(); box.append(s, h('div.hj-time', null, `${Math.floor(goal / 60)}:${String(goal % 60).padStart(2, '0')}`));
  },
  keys(box, done) {
    const nums = mix(Array.from({ length: 30 }, (_, i) => 101 + i)).slice(0, 4), left = mix(nums), right = mix(nums); let pick = null, n = 0;
    const key = svg.bind(null, '<circle cx="8" cy="12" r="4.500"/><path d="M12.500 12H22M18.500 12v4M21.500 12v3"/>', '0 0 24 24');
    const ks = left.map((v) => h('button.hj-key', { onclick: (e) => { const el = e.currentTarget; if (el.classList.contains('used')) return; ks.forEach((x) => x.classList.toggle('on', x === el)); pick = [v, el]; buzz('tick'); } }, key(), h('b', null, v)));
    const hs = right.map((v) => h('button.hj-hook', { onclick: (e) => { const el = e.currentTarget; if (!pick || el.classList.contains('used')) return; if (pick[0] === v) { el.classList.add('used'); pick[1].classList.add('used'); pick[1].classList.remove('on'); el.append(key()); pick = null; sfx('key'); buzz('light'); if (++n === 4) done(); } else { sfx('bad'); buzz('error'); } } }, h('b', null, v)));
    box.append(h('div.hj-hooks', null, hs), h('div.hj-keys', null, ks));
  },
  gauge(box, done) {
    let a = 0, v = 0.11, n = 0, z = 20 + R(60), wide = 26, over = false;
    const s = svg('<path class="r" d="M12 62A40 40 0 1 1 88 62"/><path class="z"/><g class="n"><path d="M50 52V16"/></g><circle cx="50" cy="52" r="4"/>', '0 0 100 74'), dots = [0, 1, 2].map(() => h('i')); s.setAttribute('class', 'hj-gauge');
    const ang = (q) => -104 + q * 2.08, P = (q) => { const r = ((ang(q) - 90) * Math.PI) / 180; return `${50 + Math.cos(r) * 40} ${52 + Math.sin(r) * 40}`; };
    const zone = () => s.querySelector('.z').setAttribute('d', `M${P(z - wide / 2)}A40 40 0 0 1 ${P(z + wide / 2)}`);
    const tap = () => { if (over) return; if (Math.abs(a - z) <= wide / 2 + 1.5) { dots[n].classList.add('on'); sfx('valve'); buzz('light'); if (++n === 3) { over = true; return done(); } let q; do q = 16 + R(68); while (Math.abs(q - z) < 22); z = q; wide -= 4; v *= 1.12; zone(); } else { sfx('bad'); buzz('error'); n = Math.max(0, n - 1); dots.forEach((d, i) => d.classList.toggle('on', i < n)); } };
    every(box, (dt) => { if (over) return; a += v * dt; if (a > 100 || a < 0) { v = -v; a = Math.max(0, Math.min(100, a)); } s.querySelector('.n').setAttribute('transform', `rotate(${ang(a)} 50 52)`); });
    zone(); box.append(h('div.hj-dots', null, dots), s, h('button.btn.red', { onpointerdown: tap }, 'Stop it'));
  },
  wires(box, done) {
    const C = ['#ff5a4a', '#ffc04a', '#4fd8c0', '#8fa8ff'], G = ['<circle r="3.200"/>', '<path d="M0-3.600L3.600 2.800H-3.600z"/>', '<path d="M-3-3h6v6h-6z"/>', '<path d="M0-4L4 0 0 4-4 0z"/>'], L = mix([0, 1, 2, 3]), Rr = mix([0, 1, 2, 3]), y = (i) => 14 + i * 24, made = new Set(); let from = null;
    const plug = (x, i, k, side) => `<g transform="translate(${x} ${y(i)})"><rect x="-9" y="-8" width="18" height="16" rx="3" class="p"/><g fill="${C[k]}">${G[k]}</g><rect x="${side ? -13 : 9}" y="-2.500" width="4" height="5" fill="${C[k]}"/></g>`;
    const s = svg(`<g class="l"></g><path class="d"/>${L.map((k, i) => plug(10, i, k, 0)).join('')}${Rr.map((k, i) => plug(90, i, k, 1)).join('')}`, '0 0 100 100'); s.setAttribute('class', 'hj-wires');
    const path = (x1, y1, x2, y2) => `M${x1} ${y1}C${x1 + 24} ${y1} ${x2 - 24} ${y2} ${x2} ${y2}`, d = s.querySelector('.d');
    drag(s, (e, first) => { const [x, q] = at(s, e); if (first) { const i = Math.round((q - 14) / 24); from = x < 34 && L[i] != null && !made.has(L[i]) ? i : null; } if (from == null) return; d.setAttribute('d', path(23, y(from), Math.max(24, x), q)); d.setAttribute('stroke', C[L[from]]); },
      (e) => { if (from == null) return; const [x, q] = at(s, e), i = Math.round((q - 14) / 24), k = L[from]; d.setAttribute('d', ''); if (x > 62 && Rr[i] === k) { made.add(k); s.querySelector('.l').insertAdjacentHTML('beforeend', `<path d="${path(23, y(from), 77, y(i))}" stroke="${C[k]}"/>`); sfx('relay'); buzz('light'); if (made.size === 4) done(); } else if (x > 62) { sfx('bad'); buzz('error'); } from = null; });
    box.append(s);
  },
  wipe(box, done) {
    const c = h('canvas', { width: 300, height: 300 }), x = c.getContext('2d'), N = 12, hit = new Set(); let over = false, k = 0;
    const g = x.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, '#b9d3d6'); g.addColorStop(1, '#7fa3a8'); x.fillStyle = g; x.fillRect(0, 0, 300, 300); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.16})`; x.beginPath(); x.arc(R(300), R(300), 2 + R(26), 0, 7); x.fill(); }
    x.globalCompositeOperation = 'destination-out'; x.lineWidth = 62; x.lineCap = 'round'; let last = null;
    drag(c, (e, first) => { const [a, b] = at(c, e).map((q) => q * 3); if (first || !last) last = [a, b]; x.beginPath(); x.moveTo(...last); x.lineTo(a, b); x.stroke(); for (let t = 0; t <= 1; t += 0.2) { const u = last[0] + (a - last[0]) * t, w = last[1] + (b - last[1]) * t; for (const [p, q] of [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]]) hit.add(`${Math.floor((u + p) / 25)},${Math.floor((w + q) / 25)}`); } last = [a, b]; if (++k % 7 === 0) sfx('rub'); const n = [...hit].filter((q) => q.split(',').every((v) => v >= 0 && v < N)).length; if (!over && n > N * N * 0.8) { over = true; c.classList.add('gone'); done(); } }, () => { last = null; });
    box.append(h('div.hj-win', null, h('img', { src: Math.random() < 0.3 ? '/img/hollow-p-hollow.webp' : '/img/hollow-p-ghost.webp', alt: '' }), c));
  },
  switches(box, done) {
    const on = mix([false, false, false, Math.random() < 0.5, true]), els = on.map((_, i) => h('button.hj-switch', { cls: on[i] ? 'on' : '', onclick: () => { on[i] = !on[i]; els[i].classList.toggle('on', on[i]); sfx('relay'); buzz('medium'); if (on.every(Boolean)) done(); } }, h('i'), h('b')));
    box.append(h('div.hj-switches', null, els));
  },
  valve(box, done) {
    let turn = 0, last = 0, over = false;
    const s = svg('<g class="w"><circle cx="50" cy="50" r="36"/><path d="M50 14v72M14 50h72M24.500 24.500l51 51M75.500 24.500l-51 51"/><circle cx="50" cy="50" r="9" class="c"/><circle cx="50" cy="14" r="6" class="c"/></g>', '0 0 100 100'), bar = h('i'); s.setAttribute('class', 'hj-valve');
    const a = (e) => { const [x, y] = at(s, e); return (Math.atan2(y - 50, x - 50) * 180) / Math.PI; };
    drag(s, (e, first) => { if (over) return; const q = a(e); if (first) { last = q; return; } let d = q - last; if (d > 180) d -= 360; if (d < -180) d += 360; last = q; const was = Math.floor(turn / 45); turn += Math.abs(d); if (Math.floor(turn / 45) !== was) { sfx('valve'); buzz('tick'); } s.querySelector('.w').setAttribute('transform', `rotate(${turn} 50 50)`); bar.style.width = `${Math.min(100, turn / 7.2)}%`; if (turn >= 720) { over = true; done(); } });
    box.append(s, h('div.hj-bar', null, bar));
  },
};

// Opens the card with a small game. onEnd(true) when solved, onEnd(false) when closed.
export function work(root, kind, name, onEnd) {
  const box = h('div.hj-box', { 'data-k': kind }), close = (ok) => { if (!card.isConnected) return; card.remove(); onEnd(ok); };
  const card = h('div.hj', null, h('div.hj-card', null, h('div.hj-top', null, h('b', null, name), h('button.icon', { 'aria-label': 'Close', onclick: () => close(false) }, svg('<path d="M5 5l14 14M19 5L5 19"/>', '0 0 24 24'))), h('p', null, TELL[kind]), box));
  const t0 = performance.now(); let solved = false;
  root.append(card);
  PLAY[kind](box, () => { if (solved) return; solved = true; sfx('item'); buzz('success'); card.classList.add('ok'); setTimeout(() => close(true), Math.max(650, 1350 - (performance.now() - t0))); });
  card.shut = () => close(false);
  return card;
}
