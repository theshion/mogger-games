// Last Alive on the phone: the camera, the hands, the display. The own player moves at once, the server checks it.
import { hold } from './keys.js';
import { h, fill, icon, buzz, sfx, tone, noise, hum, ava } from './ui.js';
import { World, step, body, struck, WARM } from './lastmap.js';
import { ROUNDS, num, place } from './lasttext.js';

export { headline, why, score } from './lasttext.js';
export const finale = (v) => h('div.la-fin', null, h('span', null, 'No.'), h('b', null, num(v.g.num[v.g.winner])), h('i'));
const HUE = ['#ff5a1f', '#2fd6ff', '#ffd23d', '#ff3d6e', '#5cf28a', '#a97bff', '#ff9ad1', '#3f8cff', '#c6f23c', '#ff8a3d', '#30e0b4', '#f2f2f2'], GREY = '#8d8778';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (Math.PI * 2)) * Math.PI * 2; }, clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
const P = { jump: 'M12 20V5M5.500 11.500L12 5l6.500 6.500', shove: 'M4 12h9M9.500 7.500L14 12l-4.500 4.500M18 5v14', next: 'M9 5l7 7-7 7', prev: 'M15 5l-7 7 7 7' };
const pic = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); p.setAttribute('d', d); s.append(p); return s; };
const SND = {
  jump: () => { noise(0, 0.12, 0.1, 700, 0.8); tone(190, 0, 0.12, 0.05, 'sine', 330); }, land: () => { noise(0, 0.12, 0.28, 190, 0.9); tone(90, 0, 0.1, 0.12, 'sine', 50); }, foot: (v) => noise(0, 0.06, v, 260 + Math.random() * 160, 1.2),
  shove: () => { noise(0, 0.2, 0.28, 900, 0.7); }, hit: () => { tone(120, 0, 0.2, 0.3, 'sine', 45); noise(0, 0.12, 0.5, 420, 0.8); }, glass: () => { noise(0, 0.4, 0.45, 5200, 1.1); for (let i = 0; i < 6; i++) tone(1800 + Math.random() * 2600, i * 0.03, 0.3, 0.04, 'sine'); }, stone: () => { noise(0, 0.35, 0.35, 320, 0.7); }, fall: () => tone(520, 0, 0.7, 0.05, 'sine', 90),
  red: () => { for (const f of [146.8, 155.6, 220]) tone(f, 0, 0.95, 0.1, 'sawtooth', f * 0.985); tone(55, 0, 1, 0.35, 'sine', 40); }, warn: () => [0, 0.16, 0.32].forEach((t) => tone(880, t, 0.09, 0.09, 'square')), go: () => { tone(330, 0, 0.35, 0.09, 'triangle', 494); }, count: () => tone(440, 0, 0.16, 0.14, 'square'), start: () => { tone(880, 0, 0.6, 0.14, 'square'); tone(110, 0, 0.8, 0.3, 'sawtooth', 55); },
  mark: () => { tone(260, 0, 0.4, 0.14, 'sawtooth', 130); tone(277, 0, 0.4, 0.12, 'sawtooth', 138); }, pass: () => [523, 784].forEach((f, i) => tone(f, i * 0.08, 0.2, 0.1)), boom: () => { noise(0, 1.1, 0.9, 130, 0.5); tone(70, 0, 0.9, 0.4, 'sine', 26); }, bolt: () => { noise(0, 0.15, 0.9, 2600, 0.5); noise(0.05, 2, 0.8, 110, 0.6); }, key: () => [988, 1319, 1760].forEach((f, i) => tone(f, i * 0.07, 0.22, 0.09, 'sine')), safe: () => [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.08, 0.35, 0.09)), out: () => { for (const f of [220, 207, 146]) tone(f, 0, 1.2, 0.1, 'sawtooth', f * 0.7); tone(48, 0, 1.4, 0.35, 'sine', 30); },
  splash: () => { noise(0, 0.6, 0.5, 900, 0.5); noise(0.1, 0.8, 0.25, 420, 0.6); }, beat: () => tone(98, 0, 0.12, 0.3, 'sine', 60), good: () => tone(660, 0, 0.1, 0.1, 'triangle', 880), off: () => tone(150, 0, 0.16, 0.12, 'square', 90), drop: () => { noise(0, 0.8, 0.6, 210, 0.6); tone(80, 0, 0.6, 0.3, 'sine', 38); }, tick: () => tone(1250, 0, 0.03, 0.05, 'square'), whoosh: () => noise(0, 0.7, 0.2, 500, 0.6), heart: () => { tone(58, 0, 0.14, 0.3, 'sine', 40); tone(52, 0.2, 0.18, 0.24, 'sine', 36); },
};
const play = (n, ...a) => { if (!document.hidden) try { SND[n](...a); } catch { /* no sound yet */ } };

let kit = null; // the 3D parts come only when somebody opens this game
const parts = () => (kit ||= Promise.all([import('./three.js'), import('./lastworld.js'), import('./lastbody.js')]).then(async ([T, W, B]) => { W.preload(); await Promise.all([B.loadSuit(), document.fonts?.load('800 80px Shoulders').catch(() => 0)]); return { T, W, B }; }).catch((e) => { kit = null; throw e; }));

export const wide = true; // on a computer it takes the whole screen
export function mount(ctx, first) {
  const cv = h('canvas.la-view'), root = h('div.la', null, cv), pad = h('div.la-pad'), knob = h('div.la-stick', { hidden: true }, h('i')), hud = h('div.la-hud'), feed = h('div.la-feed'), mid = h('div.la-mid', { role: 'status' }), acts = h('div.la-acts'), veil = h('div.la-over'), edge = h('div.la-edge'), tags = h('div.la-tags');
  root.append(tags, edge, pad, knob, hud, feed, mid, acts, veil); ctx.root.append(root);
  let v = first, g = first.g, K = null, gl = null, scene = null, cam = null, W = null, stage = null, alive = true, seat = first.you, snapAt = 0, off = null, last = performance.now(), q = 0, st = null, stPrev = {}, ready = false, broken = '';
  let yaw = 0, pitch = 0.3, dist = 6, idle = 9, shake = 0, watch = -1, jumpAt = 0, sent = 0, warp = -1, stepped = 0, lastCount = -1, best = { q: 1.5, slow: 0, n: 0, t: 0, warm: 0 }, eyeY = 0, bump = 0, face = 0, pulled = -1, tugAt = {}, spin = 0;
  const me = Object.assign(body(0, 0, 0), { d: 0 }), them = new Map(), move = { x: 0, y: 0 }, now = () => performance.now(), left = () => Math.max(0, g.left - (now() - v.at));
  const act = (m) => ctx.send({ t: 'move', m }, true), nm = (i) => (i === seat ? 'You' : i < g.n ? v.seats[i]?.name || g.names[i] : `No. ${num(g.num[i])}`), hue = (i) => (i < g.n ? HUE[i % HUE.length] : GREY);
  const inGame = () => seat >= 0 && g.phase === 'play' && g.st[seat] !== 2 && !g.over, free = () => inGame() && g.key !== 'pull';

  // ---------------------------------------------------------------- hands: left thumb walks, the rest of the screen looks around
  let walkT = null, lookT = null, keyed = false, typed = false;
  pad.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return; const b = pad.getBoundingClientRect(), x = e.clientX - b.left; try { pad.setPointerCapture(e.pointerId); } catch { /* fine */ }
    if (!walkT && x < b.width * 0.52 && !(typed && e.pointerType === 'mouse')) { walkT = { id: e.pointerId, x: e.clientX, y: e.clientY }; knob.hidden = false; knob.style.transform = `translate(${x}px,${e.clientY - b.top}px)`; knob.firstChild.style.transform = ''; } else if (!lookT) lookT = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  pad.addEventListener('pointermove', (e) => {
    if (walkT?.id === e.pointerId) {
      let dx = e.clientX - walkT.x, dy = e.clientY - walkT.y; const d = Math.hypot(dx, dy), M = 48; if (d > M * 1.5) { walkT.x += dx * (1 - (M * 1.5) / d); walkT.y += dy * (1 - (M * 1.5) / d); const b = pad.getBoundingClientRect(); knob.style.transform = `translate(${walkT.x - b.left}px,${walkT.y - b.top}px)`; dx = e.clientX - walkT.x; dy = e.clientY - walkT.y; }
      const l = Math.hypot(dx, dy), k = Math.min(1, M / (l || 1)); knob.firstChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; const f = l < 8 ? 0 : Math.min(1, l / 32); move.x = f ? (dx / l) * f : 0; move.y = f ? (dy / l) * f : 0;
    } else if (lookT?.id === e.pointerId) { yaw -= (e.clientX - lookT.x) * 0.0062; pitch = clamp(pitch + (e.clientY - lookT.y) * 0.0042, -0.12, 1.15); lookT.x = e.clientX; lookT.y = e.clientY; idle = 0; }
  });
  const lift = (e) => { if (walkT?.id === e.pointerId) { walkT = null; move.x = move.y = 0; knob.hidden = true; } if (lookT?.id === e.pointerId) lookT = null; };
  pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift);
  const { keys, off: unhold } = hold(root, () => { const ok = inGame(); if (ok) typed = true; return ok; }, (code) => {
    if (!inGame()) return false;
    if (code === 'Space') jump(); else if (code === 'KeyE' || code === 'KeyF') shove(); else return code === 'Enter'; return true;
  });
  // Only a mouse: the left half walks, like a thumb, and the right button jumps. With the keyboard in use the whole screen looks around.
  root.addEventListener('contextmenu', (e) => e.preventDefault()); root.addEventListener('mousedown', (e) => { if (e.button === 2 && inGame()) jump(); });
  const jump = () => { if (g.key === 'pull') return tug(); jumpAt = now(); }, shove = () => { if (!free() || shoveBtn.disabled || !g.alive[seat]) return; act({ a: 'shove' }); own?.play('shove', 0.45); play('shove'); buzz('light'); shoveBtn.disabled = true; shoveBtn.classList.add('wait'); setTimeout(() => { shoveBtn.disabled = false; shoveBtn.classList.remove('wait'); }, 1400); };
  const press = (f) => (e) => { e.preventDefault(); e.stopPropagation(); f(); }, jumpBtn = h('button.la-b.big', { 'aria-label': 'Jump', 'data-key': 'Space', onpointerdown: press(jump) }, pic(P.jump), h('span', null, 'Jump')), shoveBtn = h('button.la-b', { 'aria-label': 'Shove', 'data-key': 'E', onpointerdown: press(shove) }, pic(P.shove), h('span', null, 'Shove')), ring = h('button.la-ring', { 'aria-label': 'Pull', 'data-key': 'Space', onpointerdown: press(() => tug()) }, h('i'), h('b', null, 'Pull')), arrows = [-1, 1].map((k) => h('button.la-b.small', { 'aria-label': k < 0 ? 'Watch the one before' : 'Watch the next one', onpointerdown: press(() => { buzz('tick'); pick(k); }) }, pic(k < 0 ? P.prev : P.next)));
  function pick(k) { const l = g.alive.map((a, i) => i).filter((i) => g.alive[i] && i !== seat && g.st[i] === 0 && them.has(i)); if (!l.length) { watch = -1; return; } const p = l.indexOf(watch); watch = p < 0 ? l[Math.floor(Math.random() * l.length)] : l[(p + k + l.length) % l.length]; }

  // ---------------------------------------------------------------- the rope: press on the beat
  const beats = (t) => 0.85 * t + 0.0065 * t * t, rate = (t) => 0.85 + 0.013 * t;
  function tug() { if (!inGame() || g.key !== 'pull' || !st?.team?.[seat]) return; const b = beats(q), n = Math.round(b), miss = Math.abs((b - n) / rate(q)) * 1000; if (pulled === n) return; pulled = n; act({ a: 'pull', c: n, v: Math.round(miss) }); const good = miss < 75 ? 'Perfect' : miss < 150 ? 'Good' : 'Off the beat'; ring.dataset.r = miss < 75 ? 'a' : miss < 150 ? 'b' : 'c'; ring.lastChild.textContent = good; buzz(miss < 75 ? 'medium' : 'light'); play(miss < 150 ? 'good' : 'off'); tugAt[seat] = now(); setTimeout(() => { ring.dataset.r = ''; ring.lastChild.textContent = 'Pull'; }, 380); }

  // ---------------------------------------------------------------- people
  let own = null; const figs = new Map();
  function figure(i) { let f = figs.get(i); if (f) return f; f = new K.B.Figure(num(g.num[i]), hue(i), i < g.n); f.i = i; const T = K.T; f.ring = new T.Mesh(ringGeo ||= new T.RingGeometry(0.42, 0.5, 32), new T.MeshBasicMaterial({ color: new T.Color(i === seat ? '#ffffff' : hue(i)), transparent: true, opacity: i === seat ? 0.75 : 0.4, depthWrite: false })); f.ring.rotation.x = -Math.PI / 2; f.ring.visible = i < g.n; f.blob = new T.Mesh(blobGeo ||= new T.CircleGeometry(0.46, 20), blobMat ||= new T.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.36, depthWrite: false })); f.blob.rotation.x = -Math.PI / 2; f.blob.position.y = 0.012; f.root.add(f.ring); scene.add(f.root, f.blob); if (i < g.n && i !== seat) { f.tag = h('div.la-tag', { style: { '--c': hue(i) } }, nm(i)); tags.append(f.tag); } figs.set(i, f); return f; }
  let ringGeo, blobGeo, blobMat, halo = [], keyMesh = [];
  const drop = (i) => { const f = figs.get(i); if (!f) return; f.free(); f.ring.material.dispose(); f.blob.removeFromParent(); f.tag?.remove(); figs.delete(i); };
  function sign(k, x, y, z, color, size) { const T = K.T; let m = halo[k]; if (!m) { m = halo[k] = new T.Group(); const c = new T.Mesh(new T.ConeGeometry(0.2, 0.36, 4), new T.MeshBasicMaterial({ color: '#fff', fog: false })); c.rotation.x = Math.PI; m.add(c); scene.add(m); } m.visible = true; m.position.set(x, y + 0.12 * Math.sin(now() / 160), z); m.rotation.y = now() / 400; m.scale.setScalar(size); m.children[0].material.color.set(color).multiplyScalar(1.8); }

  // ---------------------------------------------------------------- what the server says
  let built = '';
  function build() {
    if (!ready || g.phase === 'board' || !g.seed) return; const id = `${g.r}/${g.seed}`; if (id === built) return; built = id;
    for (const i of [...figs.keys()]) drop(i); own = null; stage?.free(); them.clear(); st = null; stPrev = {}; W = new World(g.key, g.seed, g.N); stage = new K.W.Stage(scene, W, best.q < 1); gl.shadowMap.needsUpdate = true; warp = -1; watch = -1; off = null; q = 0; halo.forEach((m) => m.removeFromParent()); halo = []; pulled = -1; lastCount = -1; feed.replaceChildren();
    const a = g.key === 'signs' ? Math.PI : g.key === 'eye' || g.key === 'glass' ? 0 : null; pitch = g.key === 'keys' ? 0.62 : g.key === 'floor' || g.key === 'roof' ? 0.5 : 0.36; spin = a ?? 9;
  }
  function snap(m) {
    if (!alive || !ready || !W || m.r !== g.r) return; const t = now(); snapAt = t;
    if (g.phase === 'play') { const o = m.q - t; if (off == null || Math.abs(o - off) > 500) off = o; else off += (o - off) * (o > off ? 0.12 : 0.03); }
    const s = m.a || {}; if (s.g != null) { const b = []; for (const ch of s.g) { const n = parseInt(ch, 16); b.push(n & 1, (n >> 1) & 1, (n >> 2) & 1, (n >> 3) & 1); } for (let i = 0; i < W.gone.length; i++) W.gone[i] = b[i]; } if (s.h != null) { s.hp = []; for (const ch of s.h) { const n = parseInt(ch, 36); s.hp.push(Math.floor(n / 5), n % 5); } for (let i = 0; i < W.gone.length; i++) W.gone[i] = s.hp[i] ? 0 : 1; } s.gone = W.gone; turn(s); st = s;
    const seen = new Set(); for (let k = 0; k < m.p.length; k += 6) { const i = m.p[k], o = { t, x: m.p[k + 1] / 50, y: m.p[k + 2] / 50, z: m.p[k + 3] / 50, d: (m.p[k + 4] / 64) * Math.PI * 2, f: m.p[k + 5] }; seen.add(i); let l = them.get(i); if (!l) them.set(i, (l = [])); if (l.length && Math.hypot(o.x - l.at(-1).x, o.z - l.at(-1).z) > 3.5) l.length = 0; l.push(o); if (l.length > 8) l.shift(); }
    for (const i of [...them.keys()]) if (!seen.has(i)) { them.delete(i); drop(i); }
    if (m.me) { const [x, y, z, w, d, f] = m.me; keyed = !!(f & 1); if (w !== warp || !inGame() || v.seats[seat]?.auto) { const jumped = w !== warp; warp = w; Object.assign(me, { x: x / 50, y: y / 50, z: z / 50 }); if (jumped) { Object.assign(me, { vx: 0, vy: 0, vz: 0, on: -1, stun: g.phase === 'play' && q > 1 ? 0.5 : 0 }); face = me.d = (d / 64) * Math.PI * 2; if (spin != null) { yaw = spin === 9 ? face : spin; spin = null; } else if (g.key === 'keys') yaw = face; eyeY = me.y; } else if (!inGame()) face = (d / 64) * Math.PI * 2; } }
    for (const e of m.e) effect(e);
  }
  function turn(s) { // something in the arena changed
    if (g.key === 'eye' && s.m !== stPrev.m) { if (s.m === 'stop') { play('red'); say('Freeze', 'red'); buzz('error'); shake = 0.25; } else if (s.m === 'warn') { play('warn'); buzz('warning'); } else if (stPrev.m) { play('go'); say('Run', 'go'); buzz('light'); } }
    if (g.key === 'signs' && s.m !== stPrev.m) { if (s.m === 'call') { play('warn'); buzz('warning'); } else if (s.m === 'drop') { play('drop'); shake = 0.35; buzz('heavy'); } else if (s.m === 'show') play('go'); }
    if (g.key === 'mark') { const i = s.it?.includes(seat), w = stPrev.it?.includes(seat); if (i && !w) { play('mark'); buzz('error'); say('You are marked. Touch somebody', 'red'); } else if (!i && w && s.on) { play('pass'); buzz('success'); say('Passed on. Run', 'go'); } }
    stPrev = { m: s.m, it: s.it, on: s.on };
  }
  const near = (x, y, z, r = 22) => { const d = Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z); return d < r; };
  function effect([k, ...e]) {
    const at = (i) => (i === seat ? me : them.get(i)?.at(-1)), P3 = () => [e[1] / 50, e[2] / 50, e[3] / 50];
    if (k === 'hit') { const [i, x, y, z, by] = e, o = at(i); if (i === seat && inGame()) { Object.assign(me, { vx: x / 50, vy: y / 50, vz: z / 50, on: -1, stun: 0.45 }); shake = 0.5; play('hit'); buzz('heavy'); if (by >= 0) note(`${nm(by)} pushed you`); } else if (o && near(o.x, o.y, o.z)) play('hit'); if (o) stage.burst(o.x, o.y + 1.1, o.z, '#ffffff', 8, 3, 0.16); if (by >= 0 && by !== seat) figs.get(by)?.play('shove', 0.45); }
    else if (k === 'shove') { if (e[0] !== seat) figs.get(e[0])?.play('shove', 0.45); }
    else if (k === 'break') { const s = W.s[W.byId[e[0]]]; if (!s) return; if (near(s.x, s.y, s.z, 26)) play(g.key === 'glass' ? 'glass' : 'stone'); stage.burst(s.x, s.y, s.z, g.key === 'glass' ? '#9fe6ff' : stage.look.glow, g.key === 'glass' ? 26 : 7, g.key === 'glass' ? 5 : 2.5, g.key === 'glass' ? 0.22 : 0.3); }
    else if (['fall', 'splash', 'caught', 'boom', 'over'].includes(k)) { const i = e[0], p = P3(), final = g.st[i] === 2 || g.opts.hard; if (k === 'boom') { stage.burst(p[0], p[1] + 1, p[2], '#ff4a2a', 40, 8, 0.5); if (near(...p, 40)) play('boom'); shake = Math.max(shake, near(...p, 16) ? 0.8 : 0.2); } else if (k === 'caught') stage.burst(p[0], p[1] + 1, p[2], '#ff2a1c', 26, 5, 0.35); else if (k === 'splash') stage.burst(p[0], p[1] + 0.4, p[2], '#9ff5dc', 24, 5, 0.3); if (i === seat) { play(k === 'caught' || k === 'boom' ? 'out' : k === 'splash' ? 'splash' : 'fall'); buzz('error'); shake = 0.7; flash('red'); if (!final) note(k === 'caught' ? (g.key === 'keys' ? 'A guard got you' : 'It saw you move') : 'Try again'); } else if (i < g.n) line(`${nm(i)} ${k === 'caught' ? 'was caught' : k === 'boom' ? 'held the mark' : 'fell'}`); }
    else if (k === 'safe') { if (e[0] === seat) { play('safe'); buzz('success'); flash('go'); say(g.alive[seat] ? 'You are through' : 'You made it, ghost', 'go'); } else if (e[0] < g.n) line(`${nm(e[0])} is through`); }
    else if (k === 'key') { if (e[0] === seat) { play('key'); buzz('success'); say('Bring it to the green light', 'go'); } else if (e[0] < g.n) line(`${nm(e[0])} has a key`); }
    else if (k === 'drop' && e[0] === seat) note('You lost the key'); else if (k === 'bolt') { stage.bolt(e[0] / 50, e[1] / 50); play('bolt'); shake = Math.max(shake, 0.7); }
    else if (k === 'tug') { tugAt[e[0]] = now(); }
  }
  // ---------------------------------------------------------------- words on the screen
  let midT, noteEl = null; const say = (t, c = '') => { mid.className = `la-mid ${c}`; fill(mid, h('b', null, t)); clearTimeout(midT); midT = setTimeout(() => { if (mid.firstChild?.textContent === t) mid.replaceChildren(); }, 1700); }, note = (t) => { noteEl?.remove(); noteEl = h('div.la-note', null, t); feed.before(noteEl); const n = noteEl; setTimeout(() => n.remove(), 1900); }, line = (t) => { const n = h('p', null, t); feed.append(n); while (feed.children.length > 3) feed.firstChild.remove(); setTimeout(() => n.remove(), 4200); }, flash = (c) => { edge.className = `la-edge hit ${c}`; setTimeout(() => { edge.className = 'la-edge'; }, 420); };
  const title = h('b'), sub = h('span'), time = h('div.la-time'), bar = h('i'), signBox = h('canvas.la-sign', { width: 132, height: 132, hidden: true }), more = h('div.la-more'); hud.append(h('div.la-top', null, h('div.grow', null, title, sub), time), h('div.la-bar', null, bar), more, signBox);
  let hudWas = '', actWas = '', signWas = null;
  function display() {
    const R0 = ROUNDS[g.key], ok = g.alive.filter((a, i) => a && g.st[i] === 1).length, inn = g.alive.filter((a, i) => a && g.st[i] === 0).length, all = g.alive.filter(Boolean).length, race = ['eye', 'glass', 'shaft', 'keys'].includes(g.key), final = g.r === g.of - 1; let l = g.phase === 'play' ? Math.max(0, g.len * 1000 - q * 1000) : left(), s = '', x = '';
    if (g.phase === 'play' || g.phase === 'ready') s = g.opts.party ? (race ? `${ok} through` : `${inn} left`) : final ? `${inn} left, one stays` : race ? `${ok} of ${g.places} places taken` : g.key === 'pull' ? 'One team stays' : g.key === 'mark' ? `${inn} left` : `${inn} left, ${g.places} stay`;
    if (g.key === 'mark' && st && g.phase === 'play') { l = st.l; x = st.on ? (st.it.includes(seat) ? 'You hold the mark' : `${st.it.length} marked, round ${st.wv} of 3`) : 'The next mark is coming'; } else if (g.key === 'signs' && st && g.phase === 'play') { l = st.l; x = st.m === 'show' ? 'Learn the signs' : st.m === 'call' ? 'Stand on this sign' : st.m === 'drop' ? 'Hold on' : 'Get ready'; } else if (g.key === 'keys' && g.phase === 'play') x = keyed ? 'Back to the green light' : stage?.near < 11 ? 'A guard is close' : `${st?.k?.length ?? 0} keys are still lying there`; else if (g.key === 'shaft' && g.phase === 'play' && W) { const d = me.y - W.water(q); x = q < 16 ? `The water comes in ${Math.ceil(16 - q)}` : `The water is ${Math.max(0, d).toFixed(0)} m below you`; } else if (g.key === 'eye' && g.phase === 'play' && seat >= 0) x = `${Math.max(0, Math.ceil(W.goal - me.z))} m to go`; else if (g.key === 'pull' && st?.team && g.phase === 'play') x = st.team[seat] ? (st.off * st.team[seat] > 0 ? 'Your team is ahead' : 'Your team is behind') : '';
    if (seat >= 0 && !g.alive[seat] && g.phase === 'play' && g.st[seat] !== 2) x = ['mark', 'pull'].includes(g.key) ? 'You are a ghost. The lot brings one of you back' : 'You are a ghost. Do well and you come back';
    if (WARM[g.key] > q && g.phase === 'play' && !g.opts.hard && g.key === 'sweep') x = `Practice for ${Math.ceil(WARM[g.key] - q)} s, a fall costs nothing`; else if (WARM[g.key] > q && g.phase === 'play' && !g.opts.hard && x) x += '. Practice, a fall costs nothing';
    const k = [R0.name, s, clock(l), x, g.phase].join('|'); if (k !== hudWas) { hudWas = k; title.textContent = R0.name; sub.textContent = s; time.textContent = g.phase === 'play' ? clock(l) : ''; time.classList.toggle('low', g.phase === 'play' && l < 10000); more.textContent = x; more.classList.toggle('hot', /You hold|close|behind/.test(x)); hud.hidden = !['play', 'ready'].includes(g.phase) || (g.phase === 'ready' && left() > 3600); stage?.text(g.phase === 'play' ? (final ? String(inn) : race ? `${ok}/${g.places}` : String(inn)) : 'Ready', g.phase === 'play' ? clock(l) : R0.name, l < 10000 && g.phase === 'play'); if (g.phase === 'play' && l < 10500 && l > 500 && ['eye', 'glass', 'keys', 'mark'].includes(g.key)) play('tick'); }
    const f = race ? ok / Math.max(1, g.places) : 1 - (inn - g.places) / Math.max(1, all - g.places); bar.style.transform = `scaleX(${clamp(f, 0, 1)})`;
    const call = g.key === 'signs' && g.phase === 'play' && st?.call != null ? st.call : -1; if (call !== signWas) { signWas = call; signBox.hidden = call < 0; if (call >= 0 && K) { const c = signBox.getContext('2d'); c.clearRect(0, 0, 132, 132); c.strokeStyle = '#ffc46b'; K.W.sign(c, call, 66, 66, 46); } }
    const mode = seat >= 0 && v.seats[seat].auto ? '' : !inGame() || g.phase !== 'play' ? (g.phase === 'play' && !g.over ? 'watch' : '') : g.key === 'pull' ? (st?.team?.[seat] ? 'pull' : '') : g.alive[seat] && !g.opts.soft ? 'all' : 'jump'; if (mode !== actWas) { actWas = mode; fill(acts, mode === 'watch' ? [arrows[0], h('div.la-who'), arrows[1]] : mode === 'pull' ? ring : mode ? [mode === 'all' && shoveBtn, jumpBtn] : []); acts.className = `la-acts ${mode}`; }
    if (mode === 'watch') { const w = acts.querySelector('.la-who'), t = watch >= 0 ? nm(watch) : ''; if (w && w.dataset.t !== t) { w.dataset.t = t; fill(w, h('span', null, seat >= 0 ? 'Out this round. Watching' : 'Watching'), h('b', null, t)); } }
    edge.classList.toggle('marked', g.key === 'mark' && g.phase === 'play' && !!st?.it?.includes(seat));
  }
  function cover() { // the cards between the rounds
    const f = g.phase, id = `${f}${g.r}${g.over}${g.rdy}${ready}${broken}`; if (veil.dataset.id === id) return; veil.dataset.id = id; veil.className = `la-over at-${f}`;
    if (broken) return fill(veil, h('div.la-card', null, h('h1', null, 'This phone cannot show 3D'), h('p', null, broken)));
    if (!ready) return fill(veil, h('div.la-card.load', null, h('h1', null, 'Last Alive'), h('p', null, 'Opening the gates'), h('u')));
    if (f === 'board') { const n = g.r + 1, R1 = ROUNDS[g.key], l = g.last, me1 = seat >= 0 && (g.alive[seat] ? (l?.back.includes(seat) ? 'You are back in the show' : g.r >= 0 ? 'You are still in' : '') : 'You are out. Run on as a ghost and come back');
      return fill(veil, h('div.la-board', null, h('div.la-h', null, h('span', null, g.r < 0 ? `${g.N} contestants` : `${g.alive.filter(Boolean).length} of ${g.N} left`), me1 && h('b', { cls: g.alive[seat] ? '' : 'out' }, me1)), h('div.la-grid', { style: { '--n': g.N > 20 ? 6 : 5 } }, g.num.map((x, i) => h('div', { cls: `${g.alive[i] ? '' : 'out '}${l?.out.includes(i) ? 'new ' : ''}${l?.back.includes(i) ? 'back ' : ''}${i === seat ? 'you ' : ''}${i < g.n ? 'real' : ''}`, style: { '--c': hue(i) } }, h('b', null, num(x)), h('span', null, i < g.n ? nm(i) : g.opts.party ? g.pts[i] : '')))), h('div.la-next', null, h('span', null, n === g.of - 1 ? 'The final' : `Round ${n + 1} of ${g.of}`), h('h2', null, R1.name), h('p', null, R1.line), h('ul', null, R1.tips.map((t) => h('li', null, t)), h('li', null, g.opts.party ? 'Points for everybody, the best get the most' : n === g.of - 1 ? 'Only one stays' : `${g.places} ${R1.places}`))), seat >= 0 && h('button.btn.go', { disabled: said === g.r, onclick: (e) => { said = g.r; e.currentTarget.disabled = true; act({ a: 'ready' }); buzz('light'); } }, 'I am ready')));
    }
    if (f === 'after') { const l = g.last, s = seat >= 0 ? (l.out.includes(seat) ? ['Out', 'bad', g.opts.hard ? 'One life was all you had' : 'But you can still come back as a ghost'] : l.back.includes(seat) ? ['Back alive', 'good', 'You earned your place'] : g.alive[seat] ? [g.winner === seat ? 'Last one standing' : 'Still alive', 'good', `${l.out.length} are out`] : ['Still a ghost', '', 'The next round is your chance']) : ['Round over', '', '']; if (g.opts.party) { s[0] = 'Round over'; s[1] = ''; s[2] = `You have ${g.pts[seat] ?? 0} points`; } return fill(veil, h('div.la-end', { cls: s[1] }, h('h1', null, s[0]), h('p', null, s[2]))); }
    if (f === 'crown') return fill(veil, h('div.la-end.win', null, h('span', null, `No. ${num(g.num[g.winner])}`), h('h1', null, nm(g.winner)), h('p', null, g.opts.party ? 'Most points of all' : 'The last one alive')));
    veil.replaceChildren();
  }
  let said = -9;
  function intro() { // the flight over the arena, then 3, 2, 1
    const l = left(), n = Math.ceil(l / 1000), R0 = ROUNDS[g.key]; if (n <= 3) { if (veil.querySelector('.la-intro')) veil.replaceChildren(); if (n !== lastCount && n > 0) { lastCount = n; say(String(n), 'count'); play('count'); buzz('light'); } } else if (!veil.querySelector('.la-intro')) { fill(veil, h('div.la-intro', null, h('span', null, g.r === g.of - 1 ? 'The final' : `Round ${g.r + 1} of ${g.of}`), h('h1', null, R0.name), h('p', null, R0.line))); play('whoosh'); }
  }

  // ---------------------------------------------------------------- every frame
  function body1(dt) { // the own player
    const f = (own ||= figure(seat)), live = free() && !v.seats[seat]?.auto; let gx = 0, gz = 0, what = '';
    if (live) {
      let ix = move.x + (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), iz = -move.y + (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0); const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } const s = Math.sin(yaw), c = Math.cos(yaw); gx = s * iz - c * ix; gz = c * iz + s * ix; if (idle > 0.7 && iz > -0.3) yaw -= ix * dt * 1.15;
      me.sp = g.key === 'mark' && st?.it?.includes(seat) ? 1.1 : keyed ? 0.94 : 1; const n = Math.max(1, Math.ceil(dt * 60)), jp = now() - jumpAt < 130; for (let k = 1; k <= n; k++) { W.t = q - dt + (dt * k) / n; const w = step(me, { x: gx, z: gz, jump: jp && k === 1 }, dt / n, W); if (w === 'jump') { jumpAt = 0; what = w; } else if (w && !what) what = w; } W.t = q;
      if (what === 'jump') { play('jump'); f.phase = 0.1; } else if (what === 'land') { play('land'); f.play('land', 0.28); bump = 0.16; stage.burst(me.x, me.y + 0.05, me.z, '#8f949c', 6, 1.8, 0.22); }
      if (g.alive[seat]) for (const [i, p] of figs) { if (i === seat || !g.alive[i] || !p.root.visible) continue; const dx = me.x - p.root.position.x, dz = me.z - p.root.position.z, d = Math.hypot(dx, dz); if (d < 0.66 && d > 0.01 && Math.abs(me.y - p.root.position.y) < 1.4) { const k = Math.min(0.66 - d, dt * 3.5); me.x += (dx / d) * k; me.z += (dz / d) * k; } }
      if (g.key === 'sweep' && !me.stun) { const o = struck(me, q, dt); if (o) { Object.assign(me, { vx: o[0], vy: o[1], vz: o[2], on: -1, stun: 0.5 }); play('hit'); buzz('heavy'); shake = 0.8; flash('red'); } }
      if (gx || gz) me.d = Math.atan2(gx, gz); const t = now(); if (t - sent > 62) { sent = t; ctx.send({ t: 'p', r: g.r, w: warp, x: +me.x.toFixed(3), y: +me.y.toFixed(3), z: +me.z.toFixed(3), d: Math.round((me.d / Math.PI / 2) * 64), o: me.on >= 0 ? 1 : 0 }, true); }
    } else if (g.key === 'pull' && st?.team?.[seat]) me.d = st.team[seat] < 0 ? Math.PI / 2 : -Math.PI / 2; else me.d = face;
    pose(f, dt, { x: me.x, y: me.y, z: me.z, d: me.d, f: (me.on < 0 && live && me.air > 0.07 ? 1 : 0) | (me.stun > 0.1 && live ? 2 : 0) | (g.alive[seat] ? 0 : 4) | (keyed ? 8 : 0) }, live ? Math.hypot(me.vx, me.vz) : 0, me.vy);
    f.root.visible = g.st[seat] !== 2 && !(g.key === 'pull' && !st?.team?.[seat]); f.blob.visible &&= f.root.visible; if (f.root.visible && live && me.on >= 0 && Math.hypot(me.vx, me.vz) > 2) { const s = Math.floor(f.phase * 2); if (s !== stepped) { stepped = s; play('foot', 0.09); } }
  }
  function pose(f, dt, o, speed, vy) {
    f.root.position.set(o.x, o.y, o.z); f.face = (f.face ?? o.d) + turnTo(f.face ?? o.d, o.d) * (1 - Math.exp(-dt * 15)); f.root.rotation.y = f.face; f.ghost(!!(o.f & 4)); const rope = g.key === 'pull' && st?.team?.[f.i] && g.phase !== 'board', win = (g.phase === 'crown' || g.over) && f.i === g.winner; let beat = 0; if (rope) { const a = (now() - (tugAt[f.i] || -9e9)) / 330; beat = a < 1 ? Math.sin(a * Math.PI) : 0.15; }
    f.update(dt, { speed, air: !!(o.f & 1), vy, mode: win ? 'win' : o.f & 2 ? 'limp' : rope ? 'rope' : '', beat }); const u = W.under(o.x, o.y + 0.2, o.z, 0.2); f.blob.visible = !!u && o.y - u[0] < 9 && !(o.f & 4); if (u) { f.blob.position.set(o.x, u[0] + 0.015, o.z); f.blob.scale.setScalar(clamp(1.15 - (o.y - u[0]) * 0.1, 0.4, 1.15)); f.ring.position.y = u[0] - o.y + 0.03; f.ring.visible = f.i < g.n && o.y - u[0] < 9; } else f.ring.visible = false;
  }
  const V3 = () => new K.T.Vector3(); let eye, aim, tmp;
  function camera(dt) {
    let t = me; if (seat < 0 || g.st[seat] === 2 || (g.key === 'pull' && !st?.team?.[seat])) { if (watch < 0 || !them.has(watch) || g.st[watch] === 2) pick(1); const f = figs.get(watch); t = f ? { x: f.root.position.x, y: f.root.position.y, z: f.root.position.z, d: f.face } : { x: 0, y: 2, z: W.goal ? W.goal * 0.5 : 0, d: 0 }; if (f && idle > 1.2) yaw += turnTo(yaw, t.d) * dt * 1.2; }
    if (g.phase === 'crown') { const f = figs.get(g.winner) || own; if (f) t = { x: f.root.position.x, y: f.root.position.y, z: f.root.position.z }; }
    eyeY += (t.y - eyeY) * (1 - Math.exp(-dt * (Math.abs(t.y - eyeY) > 2.5 ? 12 : 9))); bump *= Math.exp(-dt * 9); shake = Math.max(0, shake - dt * 1.7); const narrow = cam.aspect < 0.8, a = now() / 1000; let D = g.key === 'keys' ? 6.4 : narrow ? 6.9 : 6.2, yy = yaw, pp = pitch, h1 = 1.5;
    if (g.phase === 'crown') { yy = a * 0.35; pp = 0.12; D = 4.4; h1 = 1.15; } else if (g.key === 'pull') { const side = st?.team?.[seat] || 1; yy = side < 0 ? Math.PI / 2 : -Math.PI / 2; if (idle > 6) { yaw += turnTo(yaw, yy + side * 0.52) * 0.1; pitch += (0.42 - pitch) * 0.1; } yy = yaw; pp = pitch; D = 9.5; }
    const cp = Math.cos(pp); aim.set(t.x, eyeY + h1 - bump, t.z); eye.set(t.x - Math.sin(yy) * cp * D, eyeY + h1 + 0.35 + Math.sin(pp) * D - bump, t.z - Math.cos(yy) * cp * D);
    if (g.key === 'keys' || g.key === 'mark' || g.key === 'eye') { const k = W.blocked([aim.x, aim.y, aim.z], [eye.x, eye.y, eye.z]); near1 += ((k ? Math.max(0.24, k - 0.07) : 1) - near1) * (1 - Math.exp(-dt * (k && k < near1 ? 30 : 5))); eye.lerpVectors(aim, eye, near1); if (near1 < 0.7) eye.y += (0.7 - near1) * 1.6; } else near1 = 1;
    if (g.key === 'shaft') { const l = Math.hypot(eye.x, eye.z); if (l > 14.9) { eye.x *= 14.9 / l; eye.z *= 14.9 / l; } if (l < 5.1) { eye.x *= 5.1 / (l || 1); eye.z *= 5.1 / (l || 1); } }
    if (g.phase === 'ready') { const l = left(), k = clamp((l - 2700) / 1300, 0, 1), s = k * k * (3 - 2 * k), z = W.goal, p = clamp(1 - (l - 3000) / 6500, 0, 1); if (s > 0) { // over the arena first
      if (g.key === 'eye') tmp.set(-13 + p * 8, 6 + (1 - p) * 9, z * (1 - p) * 0.95 + 4); else if (g.key === 'glass') tmp.set(12 - p * 6, 5 + (1 - p) * 4, z * (1 - p) - 6); else if (g.key === 'shaft') tmp.set(Math.cos(p * 5) * 13.2, 44 * (1 - p) + 3.5, Math.sin(p * 5) * 13.2); else if (g.key === 'keys') tmp.set(Math.cos(p * 1.7 + 1) * (26 - p * 12), 21 - p * 7, Math.sin(p * 1.7 + 1) * (26 - p * 12)); else if (g.key === 'signs') tmp.set(Math.sin(p * 1.2 - 0.6) * 15, 15 - p * 6, 15 + Math.cos(p * 1.2 - 0.6) * 2); else if (g.key === 'pull') tmp.set(-22 + p * 26, 8 - p * 3, 17 - p * 3); else tmp.set(Math.cos(p * 2 + 0.6) * (31 - p * 9), 17 - p * 7, Math.sin(p * 2 + 0.6) * (31 - p * 9)); eye.lerp(tmp, s); if (g.key === 'shaft') tmp.set(Math.cos(p * 5 + 1.25) * 9.5, eye.y - 6.5 + p * 3, Math.sin(p * 5 + 1.25) * 9.5); else tmp.set(0, g.key === 'floor' ? -4 : 0.5, z ? Math.min(z, eye.z + (g.key === 'eye' ? 30 : 22)) : 0); aim.lerp(tmp, s); } }
    if (shake) { const k = shake * shake * 0.22; eye.x += Math.sin(a * 71) * k; eye.y += Math.sin(a * 83 + 1) * k; aim.x += Math.sin(a * 63 + 2) * k * 0.6; }
    cam.position.copy(eye); cam.lookAt(aim); const run = free() ? Math.hypot(me.vx, me.vz) / 6.4 : 0, fov = (narrow ? 66 : 56) + run * 3; if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 5); cam.updateProjectionMatrix(); }
  }
  let near1 = 1;
  function others(dt) {
    const t = now() - 125; let k = 0; const vp = tmp;
    for (const [i, l] of them) {
      const f = figure(i); let a = l[0], b = l[0]; for (let j = l.length - 1; j >= 0; j--) if (l[j].t <= t) { a = l[j]; b = l[j + 1] || l[j]; break; } const u = b.t > a.t ? clamp((t - a.t) / (b.t - a.t), 0, 1) : 0, x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u, z = a.z + (b.z - a.z) * u, gone = Math.hypot(x - (f.px ?? x), z - (f.pz ?? z)) / dt; f.v = (f.v || 0) + (Math.min(12, gone) - (f.v || 0)) * Math.min(1, dt * 12); f.vy = (f.vy || 0) + ((y - (f.py ?? y)) / dt - (f.vy || 0)) * Math.min(1, dt * 14); f.px = x; f.py = y; f.pz = z;
      const u1 = W.under(x, y + 0.2, z, 0.3), air = u1 ? y - u1[0] > 0.24 : true; pose(f, dt, { x, y, z, d: b.d, f: (b.f & ~1) | (air && g.key !== 'pull' ? 1 : 0) }, f.v < 0.35 ? 0 : f.v, f.vy); f.root.visible = g.st[i] !== 2 || g.key === 'pull';
      if (b.f & 16) sign(k++, x, y + 2.5, z, '#ff2a1c', 1.25); else if (b.f & 8) sign(k++, x, y + 2.4, z, '#ffc65a', 0.8);
      if (f.tag) { vp.set(x, y + 2.12, z).project(cam); const d = Math.hypot(x - cam.position.x, z - cam.position.z), on = vp.z < 1 && Math.abs(vp.x) < 1.1 && Math.abs(vp.y) < 1.1 && d < 48 && g.phase !== 'board'; f.tag.hidden = !on; if (on) { f.tag.style.transform = `translate(-50%,-100%) translate(${((vp.x + 1) / 2) * wide}px,${((1 - vp.y) / 2) * high}px) scale(${clamp(1.15 - d * 0.018, 0.6, 1)})`; f.tag.classList.toggle('gh', !g.alive[i]); } }
    }
    if (seat >= 0 && st?.it?.includes(seat) && own) sign(k++, me.x, me.y + 2.5, me.z, '#ff2a1c', 1.25); else if (keyed && own) sign(k++, me.x, me.y + 2.4, me.z, '#ffc65a', 0.8); for (let j = k; j < halo.length; j++) halo[j].visible = false;
  }
  let wide = 0, high = 0;
  function size() { const b = root.getBoundingClientRect(); if (!b.width || (b.width === wide && b.height === high)) return; wide = b.width; high = b.height; gl.setPixelRatio(Math.min(devicePixelRatio || 1, best.q)); gl.setSize(wide, high, false); cam.aspect = wide / high; cam.updateProjectionMatrix(); }
  function pace(dt) { // slow phone: fewer points, then no shadows
    if (g.phase !== 'play' || dt > 0.3) return; best.warm += dt; if (best.warm < 1.2) return; best.t += dt; best.n++; if (best.t < 1.6) return; const fps = best.n / best.t; best.fps = fps; best.t = best.n = 0; if (fps < 43 && best.q > 0.7) { best.q = best.q > 1.2 ? 1.1 : best.q > 1 ? 0.9 : 0.7; if (best.q < 1) { stage.shadows(false); root.classList.add('slow'); } high = 0; best.warm = 0; }
  }
  function frame() {
    if (!alive) return; if (!root.isConnected) return stop(); requestAnimationFrame(frame); const t = now(), dt0 = (t - last) / 1000; last = t; if (document.hidden) return; const dt = Math.min(0.05, Math.max(0.001, dt0)); idle += dt; cover();
    if (!stage || g.phase === 'board') { if (cv.style.visibility !== 'hidden') cv.style.visibility = 'hidden'; hud.hidden = true; if (actWas) { actWas = ''; acts.replaceChildren(); } for (const f of figs.values()) if (f.tag) f.tag.hidden = true; hudWas = ''; return; }
    cv.style.visibility = ''; size(); const est = g.phase === 'play' && off != null ? Math.max(0, (t + off) / 1000) : g.phase === 'ready' ? 0 : q; q = g.phase === 'play' ? (est > q || q - est > 0.4 ? est : q + dt * 0.5) : est; W.t = q;
    if (g.phase === 'ready') intro(); if (seat >= 0) body1(dt); others(dt); camera(dt); stage.update(dt, t / 1000, st, seat >= 0 && g.st[seat] !== 2 ? me : aim, cam.position); if (stage.view) stage.view.value = (gl.domElement.height / Math.tan((cam.fov * Math.PI) / 360)) * 0.5; display();
    if (g.key === 'pull' && inGame()) { const b = beats(q), n = Math.floor(b); if (n !== beatWas) { beatWas = n; if (n > 0) play('beat'); } const d = Math.ceil(b - 0.12) - b; ring.style.setProperty('--k', clamp(1 + d * 1.25, 1, 2.3)); }
    if (seat >= 0 && inGame() && ((g.key === 'keys' && stage.near < 9) || (g.key === 'mark' && st?.it?.includes(seat) && st.l < 7000) || (g.key === 'shaft' && me.y - W.water(q) < 3 && q > 18)) && t - beatAt > 850) { beatAt = t; play('heart'); }
    gl.render(scene, cam); pace(dt0);
  }
  let beatWas = -1, beatAt = 0;
  function stop() { if (!alive) return; alive = false; unhold(); hum(0); for (const i of [...figs.keys()]) drop(i); stage?.free(); gl?.dispose(); gl?.forceContextLoss?.(); }

  parts().then((k) => {
    if (!alive || !root.isConnected) return; K = k; const T = k.T; try { gl = new T.WebGLRenderer({ canvas: cv, antialias: (devicePixelRatio || 1) < 2.5, powerPreference: 'high-performance' }); } catch { broken = 'Update Telegram and the browser of your phone, then try again.'; cover(); return; }
    gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; scene = new T.Scene(); cam = new T.PerspectiveCamera(62, 0.5, 0.1, 480); eye = V3(); aim = V3(); tmp = V3(); ready = true; build(); hum(0.7); last = now(); requestAnimationFrame(frame);
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (alive) { broken = 'The picture was lost. Leave the table and open it again, your place is kept.'; veil.dataset.id = ''; cover(); } });
  }).catch((e) => { console.error(e); if (root.isConnected) { broken = 'The game could not be loaded. Check the connection and open the table again.'; cover(); } });
  cover();

  return {
    live: true, snap,
    render(x) {
      const was = g.phase; v = x; g = x.g; seat = x.you; x.at ??= now(); if (ready) build();
      if (was !== g.phase) { if (g.phase === 'play') { play('start'); buzz('medium'); say('Go', 'go'); off = null; q = 0; } if (g.phase === 'after') { play(seat >= 0 && g.last?.out.includes(seat) ? 'out' : 'safe'); } if (g.phase === 'board') play('drop'); if (g.phase === 'crown') { sfx('win'); idle = 9; } }
      cover();
    },
    get debug() { return { me, q, st, best, stage, W, figs, gl, scene, cam, set: (o) => { if (o.yaw != null) yaw = o.yaw; if (o.pitch != null) pitch = o.pitch; } }; },
  };
}
