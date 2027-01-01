// Small helpers: elements, icons, sheets, sounds and the Telegram bridge.
export const $ = (q, el = document) => el.querySelector(q);
export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b);
    else if (k === 'cls') el.className += ` ${v}`;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(3)) if (c != null && c !== false) el.append(c); // text always goes in as text
  return el;
}
export const fill = (el, ...kids) => el.replaceChildren(...kids.flat(3).filter((c) => c != null && c !== false));
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const PATHS = {
  back: 'M15 5l-7 7 7 7', up: 'M12 19.500V5M6 11l6-6 6 6', down: 'M12 4.500V19M6 13l6 6 6-6', check: 'M5 12.500l4.500 4.500L19 7.500', close: 'M5 5l14 14M19 5L5 19', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  play: 'M7 4.5v15l12-7.5z', rank: 'M4 20V11h5v9M9.500 20V4h5v16M15 20v-6h5v6', me: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.500 20.500c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500',
  say: 'M4 5h16v11H10l-5 4v-4H4z', sound: 'M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9c1.500 1.800 1.500 4.200 0 6M18.500 6.500c3 3.300 3 7.700 0 11', mute: 'M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5',
  rules: 'M5 4h11l3 3v13H5zM9 10h6M9 14h6', share: 'M12 15V4M8 7.500L12 3.500l4 4M6 12v8h12v-8', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', mix: 'M3 7h4l9 10h5M3 17h4l3-3.300M13 10.300L16 7h5M18.500 4.500L21 7l-2.500 2.500M18.500 14.500L21 17l-2.500 2.500',
  send: 'M4 12l16-7-6 16-3-7z', eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9a3 3 0 100 6 3 3 0 000-6z', look: 'M10.500 4a6.500 6.500 0 100 13 6.500 6.500 0 000-13zM15.500 15.500L20.500 20.500', aim: 'M12 5a7 7 0 100 14 7 7 0 000-14zM12 2v5M12 17v5M2 12h5M17 12h5', store: 'M5 8h14l1 12.500H4zM8.500 10.500V7a3.500 3.500 0 017 0v3.500',
  bolt: 'M13.500 3L5 13.500h6L9.500 21 19 10.500h-6z', duo: 'M9 11a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM2.500 20c.7-4 3.300-6 6.500-6s5.800 2 6.500 6M15.500 4.300a3.500 3.500 0 010 6.400M18 14.500c1.900 1 3 2.800 3.500 5.500', chip: 'M7 7h10v10H7zM10 10h4v4h-4zM9.500 3v4M14.500 3v4M9.500 17v4M14.500 17v4M3 9.500h4M3 14.500h4M17 9.500h4M17 14.500h4', star: 'M12 1l2.200 8.800L23 12l-8.800 2.200L12 23l-2.200-8.800L1 12l8.800-2.200z',
  full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', small: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5',
  mask: 'M4 5c5 2.200 11 2.200 16 0v6c0 5-3.500 8.500-8 9.500-4.500-1-8-4.500-8-9.500zM7.800 11c.8-1 2.400-1 3.200 0M13 11c.8-1 2.400-1 3.200 0M9 15.300c1.800 1.400 4.200 1.400 6 0',
  skip: 'M12 3a9 9 0 100 18 9 9 0 000-18zM6 6l12 12', rev: 'M4 9h13l-4-4.500M20 15H7l4 4.500',
  hand: 'M8 11V5.500a1.500 1.500 0 013 0V10M11 10V4a1.500 1.500 0 013 0v6M14 10.500V6a1.500 1.500 0 013 0v7.500c0 4-2.300 7-6 7-2.800 0-4.300-1.200-5.600-3.600L3.600 13c-.6-1.700 1.400-2.700 2.500-1.300L8 14', steps: 'M8 3.500c1.700 0 2.600 1.800 2.600 4S9.900 12 8.300 12 5.400 9.700 5.400 7.500 6.300 3.500 8 3.500zM6.300 14h3.800v1.300a1.900 1.900 0 01-3.800 0zM16 7.500c1.700 0 2.600 1.800 2.600 4s-.7 4.500-2.300 4.500-2.900-2.300-2.900-4.500.9-4 2.600-4zM14.300 18h3.800v1a1.900 1.900 0 01-3.800 0z', ghost: 'M5.500 20V11a6.500 6.500 0 0113 0v9l-2.200-1.800L14.200 20 12 18.200 9.800 20l-2.100-1.800zM9.700 10.500v1.500M14.300 10.500v1.500', eye2: 'M12 5v3M12 16v3M5 12h3M16 12h3M12 10.500a1.500 1.500 0 100 3 1.500 1.500 0 000-3zM4 4l2.500 2.500M20 4l-2.500 2.500M4 20l2.500-2.500M20 20l-2.500-2.500', lamp2: 'M9 17.500h6M10 20.500h4M12 3.500a6 6 0 00-3.600 10.800c.6.500.6 1.200.6 3.200h6c0-2 0-2.700.6-3.200A6 6 0 0012 3.500zM12.500 7.500l-2 3.200h3l-2 3.300', door2: 'M5 20.500V4h9v16.500M3 20.500h18M11.300 12v1M17 8l3-1.500M17 12h3.500M17 16l3 1.500', bell: 'M12 4a5.500 5.500 0 015.500 5.500c0 5 2 6 2 7.500h-15c0-1.500 2-2.500 2-7.500A5.500 5.500 0 0112 4zM12 4V2.500M10 20.500h4', claw: 'M5 20C4 14 5 8 8.500 3.500M10.500 20.500c-1-6 0-12 3-17M16 20c-.7-5 .2-10 3.500-14.500', map: 'M3.500 6l5.500-2.500 6 2.500 5.500-2.500V18L15 20.500 9 18l-5.500 2.500zM9 3.500V18M15 6v14.500', call: 'M12 3l9.500 17h-19zM12 9.500v5M12 17.200h.01', lock: 'M6 11h12v9.500H6zM8.500 11V7.500a3.500 3.500 0 017 0V11', cold: 'M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M12 6l-2-2M12 6l2-2M12 18l-2 2M12 18l2 2', off: 'M9 18h6M10 21h4M8.500 14.500C6.500 13 5.500 11 5.500 9A6.500 6.500 0 0112 2.500 6.500 6.500 0 0118.500 9c0 2-1 4-3 5.500V16h-7zM3 3l18 18', mirror: 'M12 2.500c4 0 6 3.500 6 7.500s-2 8-6 8-6-4-6-8 2-7.500 6-7.500zM12 18v3.500M8.500 21.500h7M9.500 9.500l3-3.500', ghost: 'M5 20.500V10a7 7 0 0114 0v10.500l-2.300-2-2.400 2-2.300-2-2.300 2-2.400-2zM9.500 10v1.500M14.500 10v1.500', knock: 'M5 4h9v17H5zM11 12.500h.01M17.500 9l2.500-1.500M18 12.500h3M17.500 16l2.500 1.500',
  shield: 'M12 3l7.500 3v6c0 4.500-3 7.500-7.500 9-4.500-1.500-7.500-4.500-7.500-9V6z', pick: 'M5 5h14v14H5zM9 9h.01M15 15h.01M12 12h.01', double: 'M4 7l6 5-6 5zM12 7l6 5-6 5z', swap: 'M4 8h14l-3.500-3.500M20 16H6l3.500 3.500', freeze: 'M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9',
};
export function icon(name, extra = '') {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', `i ${extra}`); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', PATHS[name]); s.append(p);
  return s;
}
export function svg(markup, box) { // only for drawings made by the app itself
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', box); s.innerHTML = markup;
  return s;
}

const HUES = ['#c2281d', '#0c6b52', '#2343c4', '#a86a00', '#5b2a9d', '#2c6470', '#8f1f4f'];
const nopic = new Set();
export function ava(p, size, cls = '', big = false) {
  if (p.medal) cls += ` ring m${p.medal}`; // first to third of last week
  let n = 0; for (const c of p.key || '') n = (n * 31 + c.charCodeAt(0)) >>> 0;
  const el = h('div.ava', { cls, style: { ...(size ? { '--s': `${size}px` } : {}), '--c': HUES[n % HUES.length] } }, [...(p.name || '?').trim()][0]?.toUpperCase() || '?');
  if (!nopic.has(p.key)) el.append(h('img', { src: p.bot ? `/img/bot-${p.key}.jpg` : `/a/${p.key}${big ? '-b' : ''}.jpg`, alt: '', draggable: 'false', onerror: (e) => { nopic.add(p.key); setTimeout(() => nopic.delete(p.key), 600000); e.target.remove(); } }));
  return el;
}

// ---------------------------------------------------------------- telegram
export const tg = () => window.Telegram?.WebApp;
export function initData() {
  if (tg()?.initData) return tg().initData;
  return new URLSearchParams(location.hash.slice(1)).get('tgWebAppData') || ''; // if telegram.org could not be reached
}
export function buzz(kind = 'light') {
  const f = tg()?.HapticFeedback;
  try { if (['success', 'error', 'warning'].includes(kind)) f?.notificationOccurred(kind); else if (kind === 'tick') f?.selectionChanged(); else f?.impactOccurred(kind); } catch { /* old Telegram */ }
}

// ---------------------------------------------------------------- overlays
const over = $('#over');
let sheetEl = null, sheetDone = null;
export function sheet(content, { onclose, lock, w } = {}) {
  closeSheet();
  const box = h('div.sheet', { role: 'dialog' }, content);
  sheetEl = h('div', { 'data-w': w }, h('div.shade', { onclick: () => !lock && closeSheet() }), box);
  sheetDone = onclose;
  over.append(sheetEl);
  return box;
}
export function closeSheet() { if (!sheetEl) return false; const f = sheetDone; sheetEl.remove(); sheetEl = sheetDone = null; f?.(); return true; }
let toastTimer;
export function toast(text) { $('#toast')?.remove(); clearTimeout(toastTimer); over.append(h('div', { id: 'toast', role: 'status' }, text)); toastTimer = setTimeout(() => $('#toast')?.remove(), 2400); }
export const ask = (title, text, yes) => new Promise((res) => {
  let ok = false;
  sheet([h('h2', null, title), h('p', null, text), h('div.two', null, h('button.btn', { onclick: closeSheet }, 'Cancel'), h('button.btn.red', { onclick: () => { ok = true; closeSheet(); } }, yes))], { onclose: () => res(ok) });
});

// ---------------------------------------------------------------- sound
let ctx, on = true;
try { on = localStorage.getItem('sound') !== 'off'; } catch { /* storage is blocked */ }
export const soundOn = () => on;
export function setSound(v) { on = v; try { localStorage.setItem('sound', v ? 'on' : 'off'); } catch { /* fine */ } }
export const audio = () => (on && ctx?.state === 'running' ? ctx : null); // for games that make their own sounds
addEventListener('pointerdown', () => { try { ctx ||= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); } catch { /* no audio */ } }, { capture: true });
export function tone(f, t, len, vol = 0.12, type = 'triangle', to = f) {
  if (!on || ctx?.state !== 'running') return;
  const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + len + 0.02);
}
export function noise(t, len, vol, freq, q = 1) {
  const n = Math.ceil(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  s.connect(f).connect(g).connect(ctx.destination); s.start(ctx.currentTime + t);
}
// A low hum under a game: two slow notes and wind. hum(0) lets it fade away.
let air = null;
export function hum(level) {
  if (!on || ctx?.state !== 'running' || document.hidden) level = 0;
  if (!air) {
    if (!level) return;
    const out = ctx.createGain(), low = ctx.createBiquadFilter(), n = ctx.sampleRate * 3, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), src = ctx.createBufferSource(), wind = ctx.createBiquadFilter(), sway = ctx.createOscillator(), much = ctx.createGain(), soft = ctx.createGain(); let q = 0;
    for (let i = 0; i < n; i++) { q = q * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = q * 6 * Math.min(1, i / 9000, (n - i) / 9000); }
    out.gain.value = 0; low.type = 'lowpass'; low.frequency.value = 170; src.buffer = b; src.loop = true; wind.type = 'bandpass'; wind.frequency.value = 420; wind.Q.value = 1.4; soft.gain.value = 1.5; sway.frequency.value = 0.07; much.gain.value = 170;
    const notes = [[43.6, 0.5], [46.2, 0.34], [87.4, 0.16], [130.8, 0.07]].map(([f, v]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.value = v; o.connect(g).connect(low); o.start(); return o; });
    low.connect(out); src.connect(wind).connect(soft).connect(out); sway.connect(much).connect(wind.frequency); out.connect(ctx.destination); src.start(); sway.start(); air = { out, all: [...notes, src, sway] };
  }
  const a = air; a.out.gain.setTargetAtTime(level * 0.12, ctx.currentTime, level ? 1.2 : 0.25);
  if (!level) { air = null; setTimeout(() => { a.all.forEach((o) => { try { o.stop(); } catch { /* has stopped */ } }); a.out.disconnect(); }, 1500); }
}
const FX = {
  // Hollow
  thunder: () => { noise(0, 0.12, 0.35, 1400, 0.5); noise(0.08, 2.6, 0.9, 110, 0.6); noise(0.5, 2.2, 0.5, 70, 0.8); }, scream: () => { noise(0, 0.9, 0.5, 1900, 0.8); tone(980, 0, 0.8, 0.12, 'sawtooth', 210); tone(1043, 0, 0.8, 0.1, 'sawtooth', 190); tone(38, 0, 1.4, 0.25, 'sine', 28); },
  match: () => noise(0, 0.22, 0.4, 4200, 0.7), salt: () => noise(0, 0.05, 0.16, 6200, 1), pour: () => { for (let i = 0; i < 8; i++) tone(300 + Math.random() * 260, i * 0.07, 0.09, 0.03, 'sine', 620); }, tick: () => tone(1500, 0, 0.025, 0.04, 'square'), key: () => [1800, 2350, 2900].forEach((f, i) => tone(f, i * 0.035, 0.12, 0.05, 'sine')),
  valve: () => { tone(140, 0, 0.12, 0.09, 'sawtooth', 190); noise(0, 0.08, 0.2, 1300, 2); }, rub: () => noise(0, 0.1, 0.12, 2600, 1.6), foot: () => noise(0, 0.05, 0.14, 240 + Math.random() * 130, 1.4), door: () => { tone(90, 0, 0.25, 0.22, 'square', 45); noise(0, 0.16, 0.7, 320); },
  take: () => { noise(0, 0.5, 0.7, 700, 0.6); tone(740, 0, 0.7, 0.16, 'sawtooth', 60); tone(46, 0, 0.9, 0.3, 'sine', 32); }, bell: () => [0, 0.42, 0.84].forEach((t) => { tone(1046, t, 0.9, 0.12, 'sine'); tone(2637, t, 0.5, 0.05, 'sine'); tone(1568, t, 0.7, 0.05, 'sine'); }),
  curse: () => { tone(110, 0, 1.3, 0.16, 'sawtooth', 38); tone(116, 0.05, 1.2, 0.12, 'sawtooth', 41); }, glass: () => { tone(2200, 0, 0.5, 0.05, 'sine', 700); tone(1300, 0.05, 0.6, 0.05, 'sine', 300); }, knock: () => [0, 0.17, 0.5].forEach((t) => { tone(120, t, 0.09, 0.26, 'sine', 70); noise(t, 0.05, 0.6, 260); }),
  heart: () => { tone(58, 0, 0.14, 0.32, 'sine', 40); tone(52, 0.2, 0.18, 0.26, 'sine', 36); }, body: () => [220, 233, 311].forEach((f) => tone(f, 0, 1, 0.09, 'sawtooth', f * 0.94)), creak: () => tone(170 + Math.random() * 60, 0, 0.8, 0.025, 'sawtooth', 90), roam: () => { tone(98, 0, 1.6, 0.1, 'sine', 65); tone(147, 0.2, 1.5, 0.06, 'triangle', 98); tone(1175, 0.5, 1.4, 0.025, 'sine'); },
  card: () => noise(0, 0.09, 0.5, 1900, 0.8), draw: () => noise(0, 0.07, 0.35, 3000, 0.9),
  dice: () => { for (let i = 0; i < 6; i++) noise(i * 0.085 + Math.random() * 0.02, 0.045, 0.7 - i * 0.07, 900 + Math.random() * 700, 3); },
  step: () => tone(420, 0, 0.06, 0.08, 'triangle', 520), out: () => tone(300, 0, 0.18, 0.12, 'triangle', 760),
  hit: () => { tone(320, 0, 0.3, 0.16, 'sawtooth', 70); noise(0, 0.12, 0.5, 500); }, snake: () => { noise(0, 0.5, 0.28, 5200, 1.2); tone(520, 0, 0.7, 0.1, 'sine', 110); },
  ladder: () => [392, 494, 587, 784].forEach((f, i) => tone(f, i * 0.09, 0.14, 0.09)), item: () => [660, 990].forEach((f, i) => tone(f, i * 0.07, 0.16, 0.09)),
  turn: () => [523, 784].forEach((f, i) => tone(f, i * 0.09, 0.2, 0.09, 'sine')), uno: () => [330, 330, 660].forEach((f, i) => tone(f, i * 0.09, 0.12, 0.13, 'square')),
  night: () => { tone(196, 0, 0.9, 0.1, 'sine', 98); tone(233, 0.25, 1.1, 0.07, 'sine', 116); }, day: () => [330, 415, 494, 659].forEach((f, i) => tone(f, i * 0.1, 0.4, 0.07, 'sine')),
  relay: () => { noise(0, 0.03, 0.4, 2400, 2); tone(150, 0, 0.04, 0.05, 'square', 90); }, static: () => { noise(0, 0.7, 0.3, 3200, 0.4); noise(0.1, 0.5, 0.2, 900, 0.5); }, live: () => { tone(880, 0, 0.35, 0.09, 'sine'); noise(0, 0.05, 0.4, 1800, 2); },
  bad: () => tone(180, 0, 0.16, 0.12, 'square', 120), win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 0.1)), lose: () => [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.32, 0.09)), say: () => tone(700, 0, 0.07, 0.06, 'sine', 900),
};
export function sfx(name) { if (on && ctx?.state === 'running' && !document.hidden) try { FX[name]?.(); } catch { /* never break a game over a beep */ } }

// A ring around a picture that empties while the turn runs out.
export function timer(host, ends, total) {
  host.querySelector('.timer')?.remove();
  if (!total || ends <= 0) return;
  const s = svg('<circle cx="50" cy="50" r="47" pathLength="100" stroke-dasharray="100" vector-effect="non-scaling-stroke"/>', '0 0 100 100');
  s.setAttribute('class', 'timer'); host.append(s);
  const left = Math.min(ends, total);
  s.firstChild.animate([{ strokeDashoffset: 100 - (left / total) * 100 }, { strokeDashoffset: 100 }], { duration: left, delay: Math.max(0, ends - total), fill: 'both' });
}
export const tile = (code) => h('div.tilesrow', { 'aria-label': `Table code ${code}` }, [...code].map((c) => h('div.lt', null, c)));
