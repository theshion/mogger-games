// The hotel at night: walking, light and shadow, the buttons, the meeting. Rules and secrets stay on the server.
import { h, fill, icon, ava, svg, sfx, hum, buzz, wait } from './ui.js';
import { W, H, ROOMS, DOORS, HALLS, THINGS, JOBS, MIRRORS, BELL, FUSES, VALVES, POWERS, CLOSE, cellAt, step, nearest, roomAt, roomName, route } from './hollowmap.js';
import { hold, desk } from './keys.js';
import { side } from './wide.js';
import { work } from './hollowjobs.js';

const PC = ['#a3262b', '#3c5fa8', '#c39237', '#70498c', '#2d8375', '#c27e8f', '#808b38', '#bb5d2a', '#7faac3', '#80593c', '#d5ccb8', '#636c79'];
const PX = 96, CUT = [13, 12], RISE = 0.806, TAU = Math.PI * 2; // pixels of a tile in the picture, how many tiles one piece of it holds, and how high walls stand
const CW = 128, CH = 176, FEET = 148, ST = 92, STEPS = 8; // one frame of a figure: eight steps, then standing
const FOE = { w: 176, h: 224, feet: 190 }, BODY = { w: 208, h: 144 }, KIND = (s) => s % 4; // four outfits, twelve colours: no two guests look the same
const ROLE = {
  guest: ['Guest', 'Do your work around the hotel. One of you is Hollow. Find out who, and vote.', 'guest'],
  lamp: ['Lamplighter', 'You are a guest with a brighter lantern. A power cut does not bother you.', 'lamp'],
  medium: ['Medium', 'You are a guest who sees ghosts when they are close, and who knows which footprints are false.', 'medium'],
  hollow: ['Hollow', 'You look like a guest, but nobody is left inside. Take the others one by one, never in front of a witness. For a while you can wear the face of any guest. Whoever you take comes back as an evil ghost and helps you.', 'hollow'],
};
const HAND = desk ? 'Walk with W A S D, or click where you want to go' : 'Put your thumb down and drag to walk';
// Pictures. On a slow line one knows the size of a picture long before all of it is there, so only `there` says that it can be drawn. One that failed is fetched again.
const pics = {}, img = (n) => (pics[n] ||= Object.assign(new Image(), { onerror: () => setTimeout(() => { delete pics[n]; }, 2500), src: `/img/hollow-${n}.webp` })), there = (i) => i.complete && i.naturalWidth > 0;
let calm = 0; // until then a picture is being unpacked, which says nothing about how fast the phone draws
const load = (n) => { const i = img(n), end = () => { calm = performance.now() + 1500; return i; }; end(); return i.decode ? i.decode().then(end, end) : there(i) ? Promise.resolve(i) : new Promise((r) => { i.addEventListener('load', () => r(end())); i.addEventListener('error', () => r(i)); }); };
// Everything is fetched while people still wait for the others, what is needed first comes first. Three at a time.
let early = null; export function preload() {
  early ||= (() => {
    const near = []; for (let i = 0; i * CUT[0] < W; i++) for (let j = 0; j * CUT[1] < H; j++) near.push([Math.hypot((i + 0.5) * CUT[0] - 29, (j + 0.5) * CUT[1] - 29), `map${i}${j}`]); near.sort((a, b) => a[0] - b[0]).forEach((e, i) => { near[i] = e[1]; }); // from the lobby outwards
    const four = (f) => [0, 1, 2, 3].flatMap(f), q = ['map', ...four((k) => [`g${k}`, `g${k}-m`]), ...near.slice(0, 6), 'foe', 'p-guest', 'p-hollow', ...near.slice(6, 16), ...four((k) => [`body${k}`, `body${k}-m`]), 'p-lamp', 'p-medium', ...near.slice(16), 'p-taken', 'p-ghost', ...four((k) => [`bust${k}`, `bust${k}-m`])];
    const next = () => { const n = q.shift(); if (!n) return; const i = img(n); if (i.complete) return next(); i.addEventListener('load', next); i.addEventListener('error', () => { if (!i.again) q.push(n); setTimeout(next, 2600); }); }; next(); next(); next(); return true;
  })();
}
const drop = () => { for (const k in pics) if (pics[k] instanceof HTMLCanvasElement) delete pics[k]; }; // a phone may empty painted pictures while the app is in the background: paint them again
document.addEventListener('visibilitychange', () => { if (!document.hidden) drop(); });
const own = (k, e) => { e.addEventListener('contextlost', () => { delete pics[k]; }); return (pics[k] = e); };
const paint = (kind, c) => { // a figure in the colour of its player
  const a = img(kind), m = img(`${kind}-m`), k = `${kind}${c}`;
  if (pics[k]) return pics[k];
  if (!there(a)) return null; if (!there(m)) return a; // without the colour for now
  const mk = () => Object.assign(document.createElement('canvas'), { width: a.naturalWidth, height: a.naturalHeight }), out = mk(), t = mk(), x = out.getContext('2d'), y = t.getContext('2d');
  y.drawImage(m, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = c; y.fillRect(0, 0, t.width, t.height);
  x.drawImage(a, 0, 0); x.globalCompositeOperation = 'multiply'; x.drawImage(t, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(a, 0, 0);
  return own(k, out);
};
const spirit = (kind, c, evil) => { // the same person after death: pale, or dark red for an evil ghost, and gone below the knees
  const k = `dead${kind}${c}${evil ? 1 : 0}`, a = paint(kind, c); if (pics[k] || !a || a instanceof Image) return pics[k] || null; // not before the colour is there
  const out = Object.assign(document.createElement('canvas'), { width: a.width, height: a.height }), x = out.getContext('2d');
  x.drawImage(a, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = evil ? 'rgba(104,8,16,.8)' : 'rgba(158,205,228,.66)'; x.fillRect(0, 0, out.width, out.height); x.globalCompositeOperation = 'destination-out';
  for (let r = 0; r * CH < out.height; r++) { const q = x.createLinearGradient(0, r * CH + 84, 0, r * CH + 146); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = q; x.fillRect(0, r * CH + 84, out.width, CH - 84); }
  return own(k, out);
};
const bust = (s, cls = '') => { // the portrait of a player, in their colour
  const e = h(`canvas${cls}`, { width: 300, height: 380 }), k = `bust${KIND(s)}`, go = () => { const p = paint(k, PC[s]), x = e.getContext('2d'); if (p) { x.clearRect(0, 0, 300, 380); x.drawImage(p, 0, 0, 300, 380); } return p instanceof HTMLCanvasElement; };
  const on = (n) => { if (!go() && n) Promise.all([load(k), load(`${k}-m`)]).then(() => setTimeout(() => on(n - 1), go() ? 0 : 2700)); }; on(8);
  return e;
};
const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// Walls as whole tiles, for the light.
const wall = new Uint8Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) wall[y * W + x] = cellAt(x + 0.5, y + 0.5) === 1 ? 1 : 0;
const isWall = (x, y, shut) => x < 0 || y < 0 || x >= W || y >= H || wall[y * W + x] === 1 || (shut !== null && shut.has(y * W + x));
const CORNERS = [];
for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) { const a = wall[(y - 1) * W + x - 1], b = wall[(y - 1) * W + x], c = wall[y * W + x - 1], d = wall[y * W + x], n = a + b + c + d; if (n === 1 || n === 3 || (n === 2 && a === d)) CORNERS.push([x, y]); }
// Things that stand in front of whoever is behind them: walls and tall furniture.
const FRONT = [];
for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) if (wall[y * W + x] && !wall[(y - 1) * W + x]) { let w = 1; while (x + w < W && w < 8 && wall[y * W + x + w] && !wall[(y - 1) * W + x + w]) w++; FRONT.push({ x, y: y - RISE, w, h: RISE + 0.12, z: y + 0.1 }); x += w - 1; }
const TALLS = { shelf: 0.93, bottles: 0.93, pillar: 1.1, wardrobe: 1.03, fridge: 1.03, furnace: 1.04, bigclock: 1.06, tree: 0.7, plant: 0.55, palm: 0.65, bed: 0, generator: 0.55, piano: 0.6, washer: 0.6, tank: 1.05, pump: 0.75, planter: 0.55, counter: 0.54, island: 0.52, desk: 0.47, bell: 0.45,
  seats: 0.62, projector: 0.8, altar: 0.5, pew: 0.55, angel: 0.95, optable: 0.5, heart: 0.72, wheelchair: 0.55, rack: 0.77, tomb: 0.46, car: 0.8, tyres: 0.5, scope: 0.95, lightbox: 0.85 };
for (const t of THINGS) if (TALLS[t.kind]) FRONT.push({ x: t.x, y: t.y - TALLS[t.kind], w: t.w, h: t.h + TALLS[t.kind], z: t.y + t.h * 0.6 });

function ray(ox, oy, a, max, shut) { // how far one can look
  const dx = Math.cos(a), dy = Math.sin(a), sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, ix = Math.abs(1 / dx), iy = Math.abs(1 / dy);
  let x = Math.floor(ox), y = Math.floor(oy), tx = (dx > 0 ? x + 1 - ox : ox - x) * ix, ty = (dy > 0 ? y + 1 - oy : oy - y) * iy, side = 0, d = 0;
  while (d < max) { if (tx < ty) { d = tx; x += sx; tx += ix; side = 0; } else { d = ty; y += sy; ty += iy; side = 1; } if (d < max && isWall(x, y, shut)) return Math.min(max, d + (side && dy < 0 ? 0.92 / Math.max(0.35, -dy) : 0.16)); }
  return max;
}
function sight(x, y, r, shut) {
  const A = []; for (let i = 0; i < 72; i++) A.push((i / 72) * TAU);
  for (const [cx, cy] of CORNERS) { const dx = cx - x, dy = cy - y; if (dx * dx + dy * dy < r * r) { const a = (Math.atan2(dy, dx) + TAU) % TAU; A.push(a - 0.0008, a, a + 0.0008); } }
  if (shut !== null) for (const k of shut) { const u = k % W, v = Math.floor(k / W); for (const [p, q] of [[u, v], [u + 1, v], [u, v + 1], [u + 1, v + 1]]) { const a = (Math.atan2(q - y, p - x) + TAU) % TAU; A.push(a - 0.0008, a + 0.0008); } }
  A.sort((a, b) => a - b);
  return A.map((a) => { const d = ray(x, y, a, r, shut); return [x + Math.cos(a) * d, y + Math.sin(a) * d]; });
}

// film grain, made once
let grain = '';
const GRAIN = () => { if (grain) return grain; const e = document.createElement('canvas'), x = e.getContext('2d'); e.width = e.height = 128; const d = x.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255 * Math.random(); } x.putImageData(d, 0, 0); return (grain = e.toDataURL()); };

export const wide = true; // on a computer it takes the whole screen
export function mount(ctx, first) {
  const self = `g${KIND(Math.max(0, first.you))}`; Promise.all([load(self), load(`${self}-m`)]).then(() => { preload(); // the own figure before everything else
    first.seats.forEach((_, s) => setTimeout(() => load(`g${KIND(s)}`).then(() => load(`g${KIND(s)}-m`)).then(() => paint(`g${KIND(s)}`, PC[s])), 400 + s * 160)); }); // colour the coats before anybody walks
  const cv = h('canvas.hw-view'), c = cv.getContext('2d', { alpha: false }), dark = document.createElement('canvas'), dc = dark.getContext('2d');
  const root = h('div.hw', null, cv), pad = h('div.hw-pad'), knob = h('div.hw-stick', { hidden: true }, h('i')), top = h('div.hw-top'), jobsBox = h('button.hw-jobs', { 'aria-label': 'Your work', onclick: () => { wide = !wide; buzz('tick'); jobs(); } }), acts = h('div.hw-acts'), hint = h('div.hw-hint', { role: 'status' }), veil = h('div.hw-over'), alarm = h('div.hw-alarm', { role: 'status' });
  const film = h('div.hw-film', null, h('i', { style: { backgroundImage: `url(${GRAIN()})` } })); root.append(film, pad, knob, h('div.hw-hud', null, top, alarm, jobsBox), hint, acts, veil); ctx.root.append(root);
  let v = first, g = first.g, wide = false, alive = true, card = null, map = null;
  const now = () => performance.now(), since = () => now() - v.at, left = (ms) => Math.max(0, ms - since());
  const act = (m) => ctx.send({ t: 'move', m });
  const me = { x: 29, y: 30, d: 64, go: false, warp: -1, step: 0, r: 5.6, sent: 0, was: '' }, them = new Map();
  let prints = [], beam = Math.PI / 2, storm = 9000 + Math.random() * 20000, bolt = 0, bodies = [], shut = null, cam = null, S = 40, dpr = 1, VW = 0, VH = 0, vx = 0, vy = 0, near = {}, flash = 0, shake = 0, heart = 0;
  let boo = 0, blink = 0, blinkAt = -1, heard = [], quarry = null, jams = [], own = false, atJob = -1, twin = false, puffs = []; // haunted until, lights blinking until and where, thuds, whom a ghost points out, work that jumps about, writing to the Hollow alone
  const seat = v.you, mine = () => PC[seat] || '#fff', name = (s) => (s === v.you ? 'You' : v.seats[s]?.name || '');
  const walks = () => seat >= 0 && !card && !g.over && g.inside < 0 && (g.phase === 'roam' || (g.phase === 'hide' && g.role !== 'hollow'));

  // ---------------------------------------------------------------- hands
  let touch = null, viewX = 0, viewY = 0;
  const lift = (e) => { if (touch && e.pointerId === touch.id) { const click = touch.click && e.type === 'pointerup'; touch = null; vx = vy = 0; knob.hidden = true; if (click && walks()) { const b = pad.getBoundingClientRect(); walkTo(e.clientX - b.left, e.clientY - b.top); } } };
  pad.addEventListener('pointerdown', (e) => {
    if (touch || e.button > 0) return; const b = pad.getBoundingClientRect(); path = null; touch = { id: e.pointerId, x: e.clientX, y: e.clientY, click: e.pointerType === 'mouse' };
    try { pad.setPointerCapture(e.pointerId); } catch { /* fine */ }
    knob.hidden = touch.click; knob.style.transform = `translate(${e.clientX - b.left}px,${e.clientY - b.top}px)`; knob.firstChild.style.transform = ''; hint.classList.remove('walk');
  });
  pad.addEventListener('pointermove', (e) => {
    if (!touch || e.pointerId !== touch.id) return;
    let dx = e.clientX - touch.x, dy = e.clientY - touch.y; const d = Math.hypot(dx, dy), R = 46;
    if (touch.click) { if (d < 9) return; touch.click = false; knob.hidden = false; } // a mouse that moves is a stick, a mouse that clicks is a goal
    if (d > R * 1.5) { touch.x += dx * (1 - (R * 1.5) / d); touch.y += dy * (1 - (R * 1.5) / d); const b = pad.getBoundingClientRect(); knob.style.transform = `translate(${touch.x - b.left}px,${touch.y - b.top}px)`; dx = e.clientX - touch.x; dy = e.clientY - touch.y; } // the stick follows the thumb
    const k = Math.min(1, R / (Math.hypot(dx, dy) || 1)); knob.firstChild.style.transform = `translate(${dx * k}px,${dy * k}px)`;
    const l = Math.hypot(dx, dy); if (l < 9) vx = vy = 0; else { const f = Math.min(1, l / 34); vx = (dx / l) * f; vy = (dy / l) * f; }
  });
  pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift);
  // On a computer: WASD or arrows walk, E, Space and Enter press the big button, the other buttons show their key. A click walks there.
  const { keys } = hold(root, walks, (code) => {
    if (code === 'Escape' && (map || card)) { if (map) shutMap(); else card.shut(); return true; }
    if (code === 'KeyM' && ['roam', 'hide'].includes(g.phase) && seat >= 0 && !card) { if (map) shutMap(); else atlas(false); return true; }
    const main = ['Space', 'Enter', 'NumpadEnter'].includes(code); if (map || card || !['roam', 'hide'].includes(g.phase) || seat < 0) return false;
    const id = main ? 'E' : code.replace(/^(Key|Digit|Numpad)/, ''), b = acts.querySelector(`[data-key="${id}"]`) || (coven.hidden ? null : coven.querySelector(`[data-key="${id}"]`)); if (b && !b.disabled) b.click(); return main || !!b;
  });
  let path = null, idleAt = 0; // where a click sends the player
  function walkTo(px, py) {
    const x = (px - viewX) / S, y = (py - viewY) / S; idleAt = now();
    path = g.dead ? [[Math.max(1.5, Math.min(W - 1.5, x)), Math.max(1.5, Math.min(H - 1.5, y))]] : route(me.x, me.y, x, y, g.shut); if (!path) say('No way there', 1200);
  }
  root.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------------------------------------------------------------- picture
  // The hotel is cut into 36 pieces, so that a phone never holds all of it. They come when somebody walks near; until then a small, soft picture stands in.
  let coming = 0; const pieces = new Map(), piece = (i, j) => { // unpacked before it is drawn, so that nothing stops for a moment
    const n = `map${i}${j}`; if (!pieces.has(n) && coming < 2) { coming++; pieces.set(n, null); load(n).then((m) => { coming--; if (there(m)) pieces.set(n, m); else setTimeout(() => pieces.delete(n), 3000); }); }
    return pieces.get(n);
  }; // two at a time, so that the figures are not kept waiting
  function ahead(x0, y0, x1, y1) { for (let i = Math.max(0, Math.floor((x0 - 7) / CUT[0])); i * CUT[0] < Math.min(W, x1 + 7); i++) for (let j = Math.max(0, Math.floor((y0 - 7) / CUT[1])); j * CUT[1] < Math.min(H, y1 + 7); j++) piece(i, j); }
  function floor(x, y, w, q, ox, oy) {
    const at = (n) => Math.round((ox + n * S) * dpr), down = (n) => Math.round((oy + n * S) * dpr), k = PX / (S * dpr), L = at(x), T = down(y), R = at(x + w), B = down(y + q);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = Math.floor(x / CUT[0]); i * CUT[0] < x + w; i++) for (let j = Math.floor(y / CUT[1]); j * CUT[1] < y + q; j++) {
      const l = Math.max(L, at(i * CUT[0])), u = Math.max(T, down(j * CUT[1])), r = Math.min(R, at((i + 1) * CUT[0])), b = Math.min(B, down((j + 1) * CUT[1])); if (r <= l || b <= u) continue;
      const sx = (l - ox * dpr) * k, sy = (u - oy * dpr) * k, sw = (r - l) * k, sh = (b - u) * k, m = piece(i, j);
      if (m) c.drawImage(m, sx - i * CUT[0] * PX + 4, sy - j * CUT[1] * PX + 4, sw, sh, l, u, r - l, b - u);
      else { const e = img('map'), z = e.naturalWidth / W / PX; if (there(e)) c.drawImage(e, sx * z, sy * z, sw * z, sh * z, l, u, r - l, b - u); }
    }
    c.restore();
  }
  function size() {
    const w = root.clientWidth, y = root.clientHeight; if (!w || !y) return;
    dpr = Math.min(devicePixelRatio || 1, [2, 1.6, 1.3][slow]); VW = w; VH = y; cv.width = Math.round(w * dpr); cv.height = Math.round(y * dpr); S = lying ? Math.max(w / 19.5, y / 10) : w > y ? Math.max(w / 21, y / 11.5) : Math.max(w / 8.9, y / 17); coarse = slow ? 4 : 2; dark.width = Math.ceil(w / coarse); dark.height = Math.ceil(y / coarse); root.classList.toggle('slow', slow > 0);
  }
  let slow = 0, coarse = 2, lying = false; new ResizeObserver(size).observe(root); size();
  const upright = side((lie, full) => { if (!alive) return; lying = lie; document.body.classList.toggle('hw-land', lie); document.body.classList.toggle('hw-lie', full); size(); });
  const shine = (...stops) => { const e = document.createElement('canvas'), x = e.getContext('2d'); e.width = e.height = 128; const q = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach((s, i) => q.addColorStop([0, 0.4, 1][i], s)); x.fillStyle = q; x.fillRect(0, 0, 128, 128); return e; };
  const glow = shine('rgba(255,186,110,.5)', 'rgba(255,150,70,.15)', 'rgba(255,130,50,0)'), glare = shine('rgba(255,40,30,.5)', 'rgba(200,16,16,.2)', 'rgba(180,10,10,0)');
  const fog = document.createElement('canvas'); fog.width = fog.height = 256; { const x = fog.getContext('2d'); for (let i = 0; i < 26; i++) { const a = Math.random() * 256, b = Math.random() * 256, r = 30 + Math.random() * 60; for (const [p, q] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { const f = x.createRadialGradient(a + p, b + q, 0, a + p, b + q, r); f.addColorStop(0, 'rgba(176,190,200,.085)'); f.addColorStop(1, 'rgba(176,190,200,0)'); x.fillStyle = f; x.fillRect(0, 0, 256, 256); } } }

  function figure(o, t) {
    const { x, y, d, go } = o, s = o.look ?? o.s, a = (d / 255) * 360, side = a > 90.5 && a < 269.5, q = side ? 180 - a : a > 180 ? a - 360 : a; // -90 up … 90 down, right half
    const row = Math.max(0, Math.min(4, Math.round((90 - q) / 45))), foe = o.foe, dead = o.dead, k = S / ST, kind = `g${KIND(s)}`;
    const pic = foe ? img('foe') : dead ? spirit(kind, PC[s], o.evil) : paint(kind, PC[s]), blank = !pic || (foe && !there(pic));
    const w = foe ? FOE.w : CW, hh = foe ? FOE.h : CH, feet = foe ? FOE.feet : FEET, col = dead ? STEPS : go ? Math.floor(o.step * 1.3 * STEPS) % STEPS : STEPS, al = o.a ?? 1;
    if (!dead) { // the shadow falls away from my lantern
      const mine2 = Math.hypot(x - me.x, y - me.y) < 0.05, ang = mine2 ? Math.PI * 0.4 : Math.atan2(y - me.y, x - me.x), long = mine2 ? 0.34 : 0.8;
      c.save(); c.translate(x * S, y * S); c.scale(1, 0.62); c.rotate(ang); const f = c.createLinearGradient(-0.2 * S, 0, long * 1.75 * S, 0); f.addColorStop(0, `rgba(0,0,0,${0.66 * al})`); f.addColorStop(0.35, `rgba(0,0,0,${0.42 * al})`); f.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = f; c.beginPath(); c.moveTo(0, -0.17 * S); c.lineTo(long * 1.6 * S, -0.27 * S); c.quadraticCurveTo(long * 1.95 * S, 0, long * 1.6 * S, 0.27 * S); c.lineTo(0, 0.17 * S); c.arc(0, 0, 0.17 * S, Math.PI / 2, Math.PI * 1.5); c.fill(); c.restore();
    }
    if (blank) { // the picture is still on its way: a shape in the same colour, so that nobody is ever invisible
      c.save(); c.translate(x * S, y * S - (dead ? 0.15 * S : 0)); c.scale(S, S * (foe ? 1.35 : 1)); c.globalAlpha = al * (dead ? 0.45 : 0.92); c.fillStyle = foe ? '#2a0a0e' : dead ? '#9ecde4' : PC[s]; c.beginPath(); c.moveTo(-0.23, 0); c.quadraticCurveTo(-0.17, -0.5, -0.19, -0.86); c.quadraticCurveTo(0, -1.02, 0.19, -0.86); c.quadraticCurveTo(0.17, -0.5, 0.23, 0); c.quadraticCurveTo(0, 0.09, -0.23, 0); c.fill();
      c.fillStyle = foe ? '#4a1016' : dead ? '#cfe6f0' : '#2b2325'; c.beginPath(); c.arc(0, -1.07, 0.145, 0, TAU); c.fill(); c.restore();
    } else {
    c.save(); c.globalAlpha = al * (dead ? 0.68 + 0.14 * Math.sin(t / 340 + s * 2) : 1); c.translate(x * S, y * S + (dead ? Math.sin(t / 620 + s) * 0.06 * S - 0.12 * S : 0)); if (side) c.scale(-1, 1);
    c.drawImage(pic, col * w, row * hh, w, hh, (-w / 2) * k, -feet * k, w * k, hh * k); c.restore(); }
    if (dead && o.evil) { const r = 0.7 * S; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (0.34 + 0.16 * Math.sin(t / 210 + s)) * al; c.drawImage(glare, x * S - r, (y - 1.15) * S - r, r * 2, r * 2); c.restore(); }
    if (!dead) { // the light one carries
      const h2 = (a * Math.PI) / 180, lx = x + (foe ? 0 : Math.cos(h2) * 0.36 + Math.sin(h2) * 0.24 * (side ? 1 : -1) * -1), ly = y - (foe ? 1.2 : 0.55) + (foe ? 0 : Math.sin(h2) * 0.2), r = (foe ? 1.15 : 0.95) * S;
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (foe ? 0.55 + 0.25 * Math.sin(t / 190 + s) : 0.62 + 0.06 * Math.sin(t / 83 + s * 3) + 0.05 * Math.sin(t / 37 + s)) * al; c.drawImage(foe ? glare : glow, lx * S - r, ly * S - r, r * 2, r * 2); c.restore();
    }
    if (o.busy && !dead) { c.fillStyle = '#ebe5d9'; for (let i = 0; i < 3; i++) { c.globalAlpha = 0.3 + 0.7 * Math.max(0, Math.sin(t / 180 - i)); c.fillRect((x - 0.17 + i * 0.14) * S, (y - 1.78) * S, 0.06 * S, 0.06 * S); } c.globalAlpha = 1; }
  }
  function tag(o) {
    if ((o.a ?? 1) < 0.2 || (!g.dead && o !== me && Math.hypot(o.x - me.x, o.y - me.y) > me.r + 0.3)) return; const fake = o.look != null && o.look !== o.s, text = fake ? `${name(o.s)} as ${name(o.look)}` : o.id != null && o.s === seat ? v.seats[seat].name : name(o.s); c.font = `600 ${Math.round(Math.max(11.5, S * 0.27))}px Onest,sans-serif`; c.textAlign = 'center'; c.globalAlpha = o.a ?? 1;
    const foe = o.foe || (g.roles[o.s] === 'hollow' && !o.dead), y = (o.y - (o.foe ? 1.96 : 1.6)) * S; c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,.8)'; c.strokeText(text, o.x * S, y); c.fillStyle = foe || o.evil ? '#ff5a60' : o.dead ? '#a9cede' : '#ebe5d9'; c.fillText(text, o.x * S, y); c.globalAlpha = 1;
  }
  const marker = (x, y, t, color, size2 = 1) => { // a thin sign over a place, and a ring on the floor
    const q = 0.15 * S * size2, b = Math.sin(t / 380) * 0.05, p = (t / 1700) % 1;
    c.save(); c.translate(x * S, y * S); c.strokeStyle = color; c.lineWidth = 1.5; c.globalAlpha = 0.85 * (1 - p); c.beginPath(); c.ellipse(0, 0, (0.2 + p * 0.42) * S, (0.12 + p * 0.26) * S, 0, 0, TAU); c.stroke();
    if (Math.hypot(x - me.x, y - me.y) < 1.5 && !g.dead) { c.restore(); return; } // standing on it: the ring is enough
    c.globalAlpha = 1; c.translate(0, (-1.3 + b) * S); c.rotate(Math.PI / 4); c.fillStyle = 'rgba(5,5,5,.72)'; c.lineWidth = 2; c.fillRect(-q, -q, q * 2, q * 2); c.strokeRect(-q, -q, q * 2, q * 2); c.fillStyle = color; c.fillRect(-q * 0.42, -q * 0.42, q * 0.84, q * 0.84); c.restore();
  };

  let last = now(), frames = 0, spent = 0, poor = 0, fine = 0, tries = 0, cx = 29, cy = 28;
  function frame(t) {
    if (!alive || !root.isConnected) { upright(); alive = false; return; }
    requestAnimationFrame(frame);
    const gap = t - last, dt = Math.min(100, gap); last = t;
    if (dt <= 0 || document.hidden || !VW) return;
    if (gap < 400 && t > calm) { spent += gap; if (++frames === 50) { // a slow phone gets a softer picture, not a slower game. Only if it goes on, and it may try the sharp one again twice
      const q = spent / 50; frames = 0; spent = 0; poor = q > 25 ? poor + 1 : 0; fine = q < 18.5 ? fine + 1 : 0; if (poor > 1 && slow < 2) { slow++; poor = fine = 0; size(); } else if (fine > 5 && slow && tries < 2) { slow--; tries++; fine = 0; size(); }
    } }
    walk(dt, t); follow(dt, t);
    const eye = seat >= 0 ? me : { x: 29, y: 28.6 }, watch = g.phase === 'meet' || g.phase === 'vote' || g.phase === 'out' || g.phase === 'role' || g.over;
    const k = cam === null ? 1 : 1 - Math.exp(-dt / 110); cam = true; cx += (eye.x - cx) * k; cy += (eye.y - 0.7 - cy) * k; if (Math.hypot(eye.x - cx, eye.y - cy) > 9) { cx = eye.x; cy = eye.y - 0.7; }
    const sh = shake > 0 ? (shake -= dt, Math.sin(t / 18) * shake * 0.012) : 0, ox = VW / 2 - cx * S + sh, oy = VH * 0.5 - cy * S; viewX = ox; viewY = oy;
    piece(Math.floor(eye.x / CUT[0]), Math.floor(eye.y / CUT[1])); // the ground under one's feet first
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#050505'; c.fillRect(0, 0, cv.width, cv.height); c.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
    const x0 = Math.max(0, -ox / S), y0 = Math.max(0, -oy / S), x1 = Math.min(W, (VW - ox) / S), y1 = Math.min(H, (VH - oy) / S);
    floor(x0, y0, x1 - x0, y1 - y0, ox, oy); ahead(x0, y0, x1, y1);
    for (const i of g.shut) { const d = DOORS[i], on = 0.75 + 0.25 * Math.sin(t / 90); c.fillStyle = '#140606'; c.fillRect(d.x * S, (d.y - 0.1) * S, d.w * S, d.h * S); c.strokeStyle = `rgba(214,40,46,${on})`; c.lineWidth = 3; for (let q = 0.25; q < d.w + d.h; q += 0.5) { c.beginPath(); c.moveTo((d.x + Math.min(q, d.w)) * S, (d.y - 0.1 + Math.max(0, q - d.w)) * S); c.lineTo((d.x + Math.max(0, q - d.h)) * S, (d.y - 0.1 + Math.min(q, d.h)) * S); c.stroke(); } c.strokeRect(d.x * S + 1.5, (d.y - 0.1) * S, d.w * S - 3, d.h * S); }
    for (const [px, py, d, left2, fake] of prints) if (px > x0 - 1 && px < x1 + 1 && py > y0 - 1 && py < y1 + 1) { // black, wet footprints
      const a2 = (d / 255) * TAU, f2 = Math.min(1, left2 / 40); c.save(); c.translate(px * S, py * S); c.scale(1, 0.7); c.rotate(a2); c.fillStyle = fake ? `rgba(176,196,206,${0.5 * f2})` : `rgba(6,1,2,${0.86 * f2})`; // a false one is pale for those who know
      for (const w of [-1, 1]) { c.beginPath(); c.ellipse(w * 0.13 * S, w * 0.12 * S, 0.13 * S, 0.062 * S, 0, 0, TAU); c.fill(); for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse((w * 0.13 + 0.19 - Math.abs(i) * 0.014) * S, (w * 0.12 + i * 0.034) * S, 0.05 * S, 0.012 * S, i * 0.12, 0, TAU); c.fill(); } } c.restore();
    }
    const live = [...them.values()], all = []; if (seat >= 0 && g.inside < 0) all.push({ ...me, s: seat, look: g.face?.o, dead: g.dead, evil: g.ghost === 'evil', foe: g.opts.hunt && g.role === 'hollow', busy: !!card });
    all.push(...live);
    const see = (x, y) => x > x0 - 2 && x < x1 + 2 && y > y0 - 2 && y < y1 + 3;
    const sort = [...FRONT.filter((q) => q.x + q.w > x0 && q.x < x1 && q.y + q.h > y0 && q.y < y1).map((q) => [q.z, 0, q]), ...bodies.map((b) => [b.y - 0.3, 1, b]), ...all.map((o) => [o.dead ? 99 : o.y, 2, o])].sort((a, b) => a[0] - b[0]);
    for (const [, kind, o] of sort) {
      if (kind === 0) { if (all.some((p) => !p.dead && p.y < o.z && p.y > o.y - 0.6 && p.x > o.x - 0.7 && p.x < o.x + o.w + 0.7)) floor(o.x, o.y, o.w, o.h, ox, oy); }
      else if (kind === 1) { const p = paint(`body${KIND(o.s)}`, PC[o.s]), z = S / ST; if (p) c.drawImage(p, o.x * S - (BODY.w / 2) * z, o.y * S - (BODY.h / 2) * z, BODY.w * z, BODY.h * z); }
      else if (see(o.x, o.y)) figure(o, t);
    }
    const busyTime = g.phase === 'roam' || g.phase === 'hide';
    for (const q of (puffs = puffs.filter((p) => t < p.until))) { const k = 1 - (q.until - t) / 1100; for (let i = 0; i < 9; i++) { const a = i * 2.4 + k * 1.3, r = (0.1 + k * 0.55) * (0.5 + (i % 3) * 0.3), e = (0.24 + k * 0.3) * S; c.globalAlpha = 0.85 * (1 - k) ** 1.4; c.fillStyle = i % 4 ? '#0b0708' : '#4d0d13'; c.beginPath(); c.arc((q.x + Math.cos(a) * r) * S, (q.y - 0.75 + Math.sin(a) * r * 1.3 - k * 0.35) * S, e, 0, TAU); c.fill(); } c.globalAlpha = 1; } // smoke: a face has changed
    if (busyTime && seat >= 0) {
      g.jobs.forEach((j) => { const q = JOBS[j.j]; if (!j.ok && see(q.x, q.y) && !(g.role === 'hollow' && g.opts.hunt)) marker(q.x, q.y, t, '#d8b06c'); });
      const hands = !g.dead || g.ghost === 'kind'; if (g.dark && hands) marker(FUSES.x, FUSES.y, t, '#a8d4ea', 1.3); if (g.cold && hands) VALVES.forEach((q, i) => { if (!g.cold.ok[i]) marker(q.x, q.y, t, '#ff5a60', 1.3); });
      if (g.role === 'hollow' && !g.opts.hunt && !g.dead) for (const q of MIRRORS) if (see(q.x, q.y)) marker(q.x, q.y, t + 400, '#e0323a', 0.8);
      if (near.prey != null) { const p = them.get(near.prey); if (p) { c.strokeStyle = '#ff3a42'; c.lineWidth = 2; c.beginPath(); c.ellipse(p.x * S, p.y * S, 0.55 * S, 0.3 * S, 0, 0, TAU); c.stroke(); } }
      if (near.thing) marker(near.thing.x, near.thing.y, t, '#ff5a60', 0.7);
      for (const q of heard) if (t < q.until && see(q.x, q.y)) marker(q.x, q.y, t, '#ebe5d9');
      for (const q of jams) if (t < q.until) { const p = JOBS[q.i], a = (q.until - t) / 9000; if (see(p.x, p.y)) { c.strokeStyle = `rgba(235,229,217,${0.7 * a})`; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse((p.x + Math.sin(t / 23 + i * 2) * 0.09) * S, (p.y + Math.cos(t / 19 + i) * 0.07) * S, (0.3 + i * 0.17) * S, (0.2 + i * 0.11) * S, 0, 0, TAU); c.stroke(); } } }
      if (quarry && !g.dead) marker(quarry[1] / 100, quarry[2] / 100, t, '#ff3a42', 1.1);
      if (g.inside >= 0) { const q = MIRRORS[g.inside]; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7 + 0.3 * Math.sin(t / 150); c.fillStyle = 'rgba(190,20,26,.34)'; c.beginPath(); c.ellipse(q.x * S, (q.y - 0.8) * S, 0.7 * S, 0.8 * S, 0, 0, TAU); c.fill(); c.restore(); }
    }
    // what the lantern does not reach
    if (!g.dead && seat >= 0 && !watch) {
      const want = g.inside >= 0 ? 3 : g.phase === 'hide' && g.role === 'hollow' ? 0.8 : boo > t ? 2.3 : Math.max(g.light || 5.6, 3), winks = blink > t && g.role !== 'hollow' && g.role !== 'lamp' && roomAt(me.x, me.y) === ROOMS[blinkAt], goal2 = winks ? (Math.sin(t / 47) + Math.sin(t / 113) > 0.2 ? Math.min(want, 4.6) : 1.5) : g.dark || g.opts.dim ? Math.min(want, g.light || want) : want; me.r += (goal2 - me.r) * (1 - Math.exp(-dt / (winks ? 40 : 260))); const r = me.r + Math.sin(t / 170) * 0.03, ex = me.x, ey = me.y - 0.2, P = sight(ex, ey, r + 0.6, shut), z = S / coarse;
      const deep = 0.965 - bolt * 0.42, want2 = (me.d / 255) * TAU; let turn = ((want2 - beam + Math.PI * 3) % TAU) - Math.PI; beam += turn * (1 - Math.exp(-dt / 150)); // the lantern follows the hand
      dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalCompositeOperation = 'source-over'; dc.clearRect(0, 0, dark.width, dark.height); dc.fillStyle = `rgba(4,5,7,${deep})`; dc.fillRect(0, 0, dark.width, dark.height); dc.setTransform(1, 0, 0, 1, ox / coarse, oy / coarse); dc.globalCompositeOperation = 'destination-out';
      dc.beginPath(); P.forEach(([a, b], i) => (i ? dc.lineTo(a * z, b * z) : dc.moveTo(a * z, b * z))); dc.closePath();
      const all360 = dc.createRadialGradient(ex * z, ey * z, 0, ex * z, ey * z, (r + 0.6) * z), sway = 1 + Math.sin(t / 71) * 0.012 + Math.sin(t / 29) * 0.008;
      all360.addColorStop(0, 'rgba(0,0,0,.92)'); all360.addColorStop(0.45, 'rgba(0,0,0,.78)'); all360.addColorStop(0.82, 'rgba(0,0,0,.5)'); all360.addColorStop(1, 'rgba(0,0,0,0)'); dc.fillStyle = all360; dc.fill();
      const fx = ex + Math.cos(beam) * r * 0.36, fy = ey + Math.sin(beam) * r * 0.33, ahead = dc.createRadialGradient(fx * z, fy * z, 0, fx * z, fy * z, r * 0.86 * sway * z); ahead.addColorStop(0, 'rgba(0,0,0,.96)'); ahead.addColorStop(0.5, 'rgba(0,0,0,.8)'); ahead.addColorStop(1, 'rgba(0,0,0,0)'); dc.fillStyle = ahead; dc.fill();
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(dark, 0, 0, dark.width * coarse, dark.height * coarse);
      if (!slow) { c.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.2 * sway; const w2 = r * 0.8 * S; c.drawImage(glow, fx * S - w2, fy * S - w2, w2 * 2, w2 * 2); c.fillStyle = '#ffd9a8'; for (let i = 0; i < 16; i++) { const u = t / 5200 + i * 0.618, rr2 = ((i * 0.37 + u * 0.13) % 1) * r * 0.75, aa = i * 2.4 + u; c.globalAlpha = 0.3 * Math.max(0, Math.sin(u * 5 + i)) * (1 - rr2 / r); c.fillRect((ex + Math.cos(aa) * rr2) * S, (ey + Math.sin(aa * 1.1) * rr2 - 0.4) * S, 1.6, 1.6); } c.restore(); }
    } else { c.setTransform(dpr, 0, 0, dpr, 0, 0); if (g.dead && !watch) { c.fillStyle = g.ghost === 'evil' ? 'rgba(38,5,10,.5)' : 'rgba(14,34,48,.5)'; c.fillRect(0, 0, VW, VH); } }
    if (!slow) { c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = g.cold ? 0.65 : 0.16; const F = 520, sx = ((((t / 60 - cx * S) % F) + F) % F) - F, sy = ((((t / 95 - cy * S) % F) + F) % F) - F; for (let a = sx; a < VW; a += F) for (let b = sy; b < VH; b += F) c.drawImage(fog, a, b, F, F); c.restore(); }
    c.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr); if (!watch) for (const o of all) if (see(o.x, o.y)) tag(o);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (path) { const [x, y] = path.at(-1), k = 1 + Math.sin(t / 170) * 0.12; c.strokeStyle = 'rgba(216,176,108,.8)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x * S + ox, y * S + oy, S * 0.3 * k, S * 0.21 * k, 0, 0, TAU); c.stroke(); }
    if (busyTime && seat >= 0) arrows(ox, oy, t);
    if (g.cold && !g.dead) { const a = 0.35 + 0.2 * Math.sin(t / 300), e = c.createRadialGradient(VW / 2, VH / 2, VH * 0.28, VW / 2, VH / 2, VH * 0.62); e.addColorStop(0, 'rgba(170,205,225,0)'); e.addColorStop(1, `rgba(190,220,236,${a})`); c.fillStyle = e; c.fillRect(0, 0, VW, VH); }
    if (busyTime && seat >= 0 && !g.dead) { // a storm outside
      storm -= dt; if (storm < 0) { storm = 24000 + Math.random() * 42000; bolt = 1; setTimeout(() => { bolt = 0.8; }, 190); setTimeout(() => sfx('thunder'), 500 + Math.random() * 900); }
      if (bolt > 0) { c.fillStyle = `rgba(170,198,235,${bolt * 0.2})`; c.fillRect(0, 0, VW, VH); bolt = Math.max(0, bolt - dt / 420); }
    }
    if (boo > t && !watch) { const a = 0.5 + 0.2 * Math.sin(t / 120), e = c.createRadialGradient(VW / 2, VH / 2, VH * 0.12, VW / 2, VH / 2, VH * 0.55); e.addColorStop(0, 'rgba(120,4,10,0)'); e.addColorStop(1, `rgba(120,4,10,${a})`); c.fillStyle = e; c.fillRect(0, 0, VW, VH); }
    if (flash > 0) { c.fillStyle = `rgba(150,8,14,${Math.min(0.7, flash / 500)})`; c.fillRect(0, 0, VW, VH); flash -= dt; }
  }
  function arrows(ox, oy, t) { // shows the way to work that is off the screen
    const goals = [], hands = !g.dead || g.ghost === 'kind'; for (const q of heard) if (t < q.until) goals.push([q, '#ebe5d9']); if (quarry && !g.dead) goals.push([{ x: quarry[1] / 100, y: quarry[2] / 100 }, '#ff3a42']);
    if (hands && g.cold) VALVES.forEach((q, i) => { if (!g.cold.ok[i]) goals.push([q, '#ff5a60']); }); else if (hands && g.dark && g.role !== 'hollow') goals.push([FUSES, '#a8d4ea']);
    else if (g.role !== 'hollow') { const todo = g.jobs.filter((j) => !j.ok).map((j) => JOBS[j.j]).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)); if (todo[0]) goals.push([todo[0], '#d8b06c']); }
    const up = lying ? 74 : 225, low = lying ? 74 : 205; // as far from the edge as the display needs
    for (const [q, color] of goals) {
      const x = q.x * S + ox, y = q.y * S + oy; if (x > 24 && x < VW - 24 && y > (lying ? 50 : 210) && y < VH - 40) continue;
      const a = Math.atan2(y - VH / 2, x - VW / 2), k = Math.min((VW / 2 - 30) / Math.abs(Math.cos(a) || 0.001), (y < VH / 2 ? VH / 2 - up : VH / 2 - low) / Math.abs(Math.sin(a) || 0.001)), px = VW / 2 + Math.cos(a) * k, py = VH / 2 + Math.sin(a) * k;
      c.save(); c.translate(px, py); c.rotate(a); const b = Math.sin(t / 260) * 3; c.lineJoin = c.lineCap = 'round'; for (const [w, k2] of [['rgba(0,0,0,.75)', 7], [color, 2.5]]) { c.strokeStyle = w; c.lineWidth = k2; c.beginPath(); c.moveTo(-5 + b, -11); c.lineTo(6 + b, 0); c.lineTo(-5 + b, 11); c.moveTo(-13 + b, -7); c.lineTo(-6 + b, 0); c.lineTo(-13 + b, 7); c.stroke(); } c.restore();
    }
  }

  // ---------------------------------------------------------------- moving
  function walk(dt, t) {
    let x = vx, y = vy; if (keys.size) { x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0); y = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0); const l = Math.hypot(x, y) || 1; x /= l; y /= l; }
    let most = Infinity; if (x || y || !walks()) path = null;
    while (path) { const [a, b] = path[0], d = Math.hypot(a - me.x, b - me.y); if (d < 0.06) { path.shift(); if (!path.length) path = null; continue; } x = (a - me.x) / d; y = (b - me.y) / d; most = d; break; }
    const can = walks() && (x || y); me.go = false;
    if (can) {
      const s = Math.min(most, ((g.speed || 4.1) * (boo > t ? 0.6 : 1) * dt) / 1000), was = [me.x, me.y]; me.d = Math.round(((Math.atan2(y, x) / TAU + 1) % 1) * 255);
      if (g.dead) { me.x = Math.max(1.5, Math.min(W - 1.5, me.x + x * s)); me.y = Math.max(1.5, Math.min(H - 1.5, me.y + y * s)); } else [me.x, me.y] = step([me.x, me.y], x * s, y * s, g.shut);
      const w = Math.hypot(me.x - was[0], me.y - was[1]); me.go = w > 0.001; const q = Math.floor(me.step * 2.6); me.step = (me.step + w * 0.55) % 1000; if (!g.dead && Math.floor(me.step * 2.6) !== q) sfx('foot');
      if (me.go) idleAt = t; else if (path && t - idleAt > 350) path = null; // a door was locked in front of us
    }
    const key = `${me.x.toFixed(2)},${me.y.toFixed(2)},${me.go}`;
    if (seat >= 0 && t - me.sent > 82 && key !== me.was && (g.phase === 'roam' || g.phase === 'hide') && g.inside < 0 && me.warp >= 0) { me.sent = t; me.was = key; ctx.send({ t: 'p', x: +me.x.toFixed(2), y: +me.y.toFixed(2), d: me.d, go: me.go }, true); }
  }
  function follow(dt, t) { // the others, a moment behind so that they glide
    const at = t - 130;
    for (const [s, o] of them) {
      const q = o.q; while (q.length > 2 && q[1].t <= at) q.shift();
      const a = q[0], b = q[1] || a, k = b.t > a.t ? Math.max(0, Math.min(1, (at - a.t) / (b.t - a.t))) : 1, px = o.x, py = o.y;
      if (Math.hypot(b.x - a.x, b.y - a.y) > 3) { o.x = b.x; o.y = b.y; } else { o.x = a.x + (b.x - a.x) * k; o.y = a.y + (b.y - a.y) * k; }
      o.step = (o.step + Math.hypot(o.x - px, o.y - py) * 0.55) % 1000; const last2 = q.at(-1); o.d = b.d; o.go = !!(b.f & 1); o.dead = !!(last2.f & 2); o.busy = !!(last2.f & 4); o.foe = !!(last2.f & 8); o.evil = !!(last2.f & 16);
      o.a = Math.max(0, Math.min(1, (o.a ?? 0) + (o.gone ? -dt : dt) / 170)); if (o.gone && o.a <= 0) them.delete(s);
    }
  }
  function snap(m) {
    const t = now(), here = new Set();
    for (const [s, x, y, d, f, id = s, look = s] of m.p) { here.add(id); let o = them.get(id); if (!o) them.set(id, (o = { s, id, x: x / 100, y: y / 100, q: [], step: Math.random() * 9, a: 0 })); if (o.gone) { o.q = []; o.x = x / 100; o.y = y / 100; } o.gone = false; o.look = look; if (s === seat && id !== s && !twin) { twin = true; say('Somebody walks around with your face', 3600, 'bad'); buzz('warning'); } o.q.push({ t, x: x / 100, y: y / 100, d, f }); if (o.q.length > 12) o.q.shift(); }
    for (const [id, o] of them) if (!here.has(id)) o.gone = true;
    quarry = m.k || null; prints = (m.f || []).map((q) => [q[0] / 100, q[1] / 100, q[2], q[3], q[4]]); bodies = m.b.map(([s, x, y]) => ({ s, x: x / 100, y: y / 100 }));
    if (m.me && m.me[2] !== me.warp) { me.x = m.me[0] / 100; me.y = m.me[1] / 100; me.warp = m.me[2]; me.was = ''; path = null; }
  }

  // ---------------------------------------------------------------- buttons
  const R = 1.75, dist = (p) => Math.hypot(p.x - me.x, p.y - me.y);
  function look() { // what is in reach
    const n = {}; if (seat < 0 || !['roam', 'hide'].includes(g.phase)) return n;
    if (!g.dead) {
      if (g.dark && dist(FUSES) < R) n.use = { k: 'dark' };
      if (g.cold) VALVES.forEach((q, i) => { if (dist(q) < R && !g.cold.ok[i]) n.use = { k: 'cold', i }; });
      if (!g.opts.hunt && bodies.some((b) => dist(b) < 3)) n.body = true;
      if (g.role === 'hollow') { let low = g.opts.hunt ? 1.25 : 1.7; for (const { s, ...o } of them.values()) if (!o.gone && !o.dead && g.roles[s] !== 'hollow' && dist(o) < low) { low = dist(o); n.prey = s; } if (!g.opts.hunt) { const i = MIRRORS.findIndex((q) => dist(q) < 1.5); if (i >= 0) n.glass = i; } }
      if (!g.opts.hunt && dist(BELL) < 2.4) n.bell = true;
    }
    if (g.ghost === 'kind' && !left(g.care)) { if (g.dark && dist(FUSES) < R) n.use = { k: 'dark' }; if (g.cold) VALVES.forEach((q, i) => { if (dist(q) < R && !g.cold.ok[i]) n.use = { k: 'cold', i }; }); }
    if (g.ghost === 'evil') { let low = CLOSE; for (const [s, o] of them) if (!o.gone && !o.dead && g.roles[s] !== 'hollow' && dist(o) < low) { low = dist(o); n.prey = s; } n.room = ROOMS.indexOf(roomAt(me.x, me.y)); n.salt = g.salt?.includes(n.room); n.thing = nearest(me.x, me.y); }
    if (!n.use && !(g.opts.hunt && g.role === 'hollow')) { let low = R; g.jobs.forEach((j, i) => { if (!j.ok && dist(JOBS[j.j]) < low) { low = dist(JOBS[j.j]); n.use = { k: 'job', i }; } }); }
    return n;
  }
  const btn = (cls, pic, text, f, off, key) => h('button.hw-b', { cls, disabled: off, 'data-key': key || null, onclick: () => { buzz('medium'); f(); } }, icon(pic), h('span', null, text));
  // An evil ghost: six powers and the will they take. One tap, and it happens to whoever or whatever is close.
  const SIGN = { steps: 'steps', scare: 'ghost', mark: 'eye2', flick: 'lamp2', move: 'door2', knock: 'knock' }, will = () => Math.min(100, (g.will || 0) + (g.phase === 'roam' ? (since() / 1000) * (g.rate || 0) : 0));
  const willBar = h('i'), whom = h('span'), spells = POWERS.map((p, i) => h('button.hw-p', { 'data-key': String(i + 1), title: p.about, 'aria-label': `${p.name}. ${p.about}`, onclick: () => { buzz('medium'); if (p.k === 'knock') atlas('thud'); else act({ a: 'haunt', k: p.k, to: near.prey }); } }, icon(SIGN[p.k]), h('b', null, p.name), h('em', null, p.cost)));
  const coven = h('div.hw-coven', { hidden: true }, h('div.hw-will', null, whom, h('div', null, willBar)), h('div.hw-ps', null, spells)); root.append(coven);
  function powers() {
    const on = g.ghost === 'evil' && g.phase === 'roam' && !g.over; coven.hidden = !on; if (!on) return; const n = will(), ok = (p) => n >= p.cost && !(near.salt && p.k !== 'knock') && (!p.near || near.prey != null) && (p.k !== 'flick' || near.room >= 0) && (p.k !== 'move' || near.thing);
    willBar.style.transform = `scaleX(${n / 100})`; whom.textContent = near.salt ? 'Salt. You can do nothing in this room' : near.prey != null ? `${name(near.prey)} is close` : 'Fly close to a guest'; spells.forEach((b, i) => { b.disabled = !ok(POWERS[i]); b.classList.toggle('poor', n < POWERS[i].cost); });
  }
  let shown = '', beat = 0;
  function buttons() {
    near = look(); powers(); const cool = Math.ceil(left(g.cool) / 1000), curse = Math.ceil(left(g.curse) / 1000), rest = Math.ceil(left(g.care) / 1000), worn = g.face ? Math.ceil(left(g.face.left) / 1000) : 0, mask = Math.ceil(left(g.mask || 0) / 1000), sl = Math.ceil(left(g.slam) / 1000), hot = g.phase === 'roam', free = !card && hot;
    const key = JSON.stringify([worn, mask, near.use, near.prey, near.body, near.bell, near.glass, cool, curse, rest, sl, g.phase, g.dead, g.role, g.inside, !!card, g.bells, g.dark, !!g.cold]); if (key === shown) return; shown = key;
    if (seat < 0 || !['roam', 'hide'].includes(g.phase) || card || g.ghost === 'evil') return fill(acts);
    if (g.ghost === 'kind') return fill(acts, (g.dark || g.cold) && btn(`main${near.use ? ' go' : ''}`, 'hand', rest ? `${rest}` : near.use?.k === 'cold' ? 'Open valve' : g.cold && !near.use ? 'Open valve' : 'Turn on', () => begin(near.use), !near.use || rest > 0, 'E'));
    if (g.inside >= 0) return fill(acts, btn('main hot', 'mirror', 'Step out', () => act({ a: 'mirror', to: -1 }), false, 'E'), ...MIRRORS.map((q, i) => [q, i]).filter(([q, i]) => i !== g.inside && q.set === MIRRORS[g.inside].set).map(([q, i], k) => btn('wide', 'mirror', ROOMS.find((r) => r.id === q.room).name, () => act({ a: 'mirror', to: i }), false, String(k + 1))));
    const list = [], use = near.use, foe = g.role === 'hollow' && !g.dead, label = !use ? 'Use' : use.k === 'dark' ? 'Turn on' : use.k === 'cold' ? 'Open valve' : foe ? 'Pretend' : 'Work';
    if (foe) list.push(btn(`main hot${near.prey != null && !cool && hot ? ' go' : ''}`, 'claw', cool ? `${cool}` : 'Take', () => { if (near.prey != null) act({ a: 'take', to: near.prey }); }, !free || cool > 0 || near.prey == null, 'E'));
    if (!(foe && g.opts.hunt)) list.push(btn(`${foe ? '' : 'main'}${use ? ' go' : ''}`, 'hand', label, () => begin(use), !use, foe ? 'F' : 'E'));
    if (near.body) list.push(btn('hot go', 'call', 'Report', () => act({ a: 'report' }), false, 'R'));
    if (near.bell && g.bells && !g.dark && !g.cold && !near.body) list.push(btn('', 'bell', 'Ring bell', () => act({ a: 'bell' }), false, 'B'));
    if (near.glass != null) list.push(btn('', 'mirror', 'Mirror', () => act({ a: 'mirror' }), false, 'X'));
    if (foe && !g.opts.hunt) list.push(btn('', 'bolt', curse ? `${curse}` : 'Curse', () => atlas(true), curse > 0 || g.dark || !!g.cold, 'Q'));
    if (foe && !g.opts.hunt) list.push(btn(g.face ? 'hot' : '', 'mask', g.face ? `Own face ${worn}` : mask ? `${mask}` : 'Wear a face', () => (g.face ? act({ a: 'face', to: -1 }) : borrow()), !free || (!g.face && mask > 0), 'C'));
    if (g.opts.hunt && !foe && !g.dead) list.push(btn('', 'lock', sl ? `${sl}` : 'Slam door', () => act({ a: 'slam' }), sl > 0, 'Q'));
    fill(acts, list);
  }
  function begin(u) {
    act({ a: 'open' }); vx = vy = 0; touch = null; knob.hidden = true;
    atJob = u.k === 'job' ? g.jobs[u.i].j : -1; const job = atJob >= 0 ? JOBS[atJob] : null, foe = g.role === 'hollow' && u.k === 'job';
    card = work(root, u.k === 'dark' ? 'switches' : u.k === 'cold' ? 'valve' : job.kind, u.k === 'dark' ? 'Bring the light back' : u.k === 'cold' ? 'Open the valve' : job.name, (ok) => {
      card = null; shown = ''; if (ok && !foe && job?.kind === 'salt' && !g.opts.hunt) setTimeout(() => say('The salt lies. No ghost can do anything in here for a while', 3600), 900); if (!ok || foe) { act({ a: 'shut' }); if (ok) say('Everybody thinks you are working'); return; }
      act(u.k === 'job' ? { a: 'job', i: u.i } : { a: 'fix', k: u.k, i: u.i });
    });
    shown = ''; buttons();
  }

  // ---------------------------------------------------------------- the map of the hotel
  function plan(pickRoom) {
    const s = svg(`${HALLS.map(([x, y, w, q]) => `<rect class="h" x="${x}" y="${y}" width="${w}" height="${q}"/>`).join('')}${DOORS.map((d) => `<rect class="h" x="${d.x}" y="${d.y}" width="${d.w}" height="${d.h}"/>`).join('')}${ROOMS.map((r, i) => `<g class="r" data-i="${i}"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx=".6"/></g>`).join('')}`, `1.4 2.4 ${W - 2.8} ${H - 3.8}`); s.setAttribute('class', 'hw-plan');
    const text = (x, y, str) => { const words = str.split(' '), e = document.createElementNS('http://www.w3.org/2000/svg', 'text'); e.setAttribute('x', x); e.setAttribute('y', y - (words.length - 1) * 1.1 + 0.6); words.forEach((q, i) => { const n = document.createElementNS('http://www.w3.org/2000/svg', 'tspan'); n.setAttribute('x', x); if (i) n.setAttribute('dy', 2.5); n.textContent = q; e.append(n); }); s.append(e); };
    const dot = (x, y, cls, r = 0.8) => s.insertAdjacentHTML('beforeend', cls === 'job' ? `<path class="job" d="M${x} ${y - 1.9}L${x + 1.5} ${y}L${x} ${y + 1.9}L${x - 1.5} ${y}z"/>` : `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`);
    if (!pickRoom) g.jobs.forEach((j) => { if (!j.ok) dot(JOBS[j.j].x, JOBS[j.j].y, 'job'); });
    if (g.dark) dot(FUSES.x, FUSES.y, 'fix', 1.2); if (g.cold) VALVES.forEach((q, i) => { if (!g.cold.ok[i]) dot(q.x, q.y, 'fix', 1.2); });
    ROOMS.forEach((r) => text(r.x + r.w / 2, r.y + r.h - (r.name.includes(' ') ? 3 : 2.6), r.name));
    if (g.ghost === 'evil') for (const o of them.values()) if (!o.dead && !o.gone) dot(o.x, o.y, g.roles[o.s] === 'hollow' ? 'bad' : 'who', 0.9);
    for (const q of heard) if (now() < q.until) dot(q.x, q.y, 'who', 1);
    dot(me.x, me.y, 'me', 1.1);
    if (pickRoom) s.querySelectorAll('.r').forEach((r) => r.addEventListener('click', () => pickRoom(+r.dataset.i)));
    return s;
  }
  function borrow() { // whose face the Hollow wears for a while
    shutMap(); const who = v.seats.map((_, s) => s).filter((s) => s !== seat && g.alive[s] && g.roles[s] !== 'hollow');
    map = h('div.hw-map', { onclick: (e) => { if (e.target === map) shutMap(); } }, h('div.hw-mapc.foe.faces', null, h('div.hj-top', null, h('b', null, 'Wear a face'), h('button.icon', { 'aria-label': 'Close', onclick: () => shutMap() }, icon('close'))), h('p', null, 'For 20 seconds everybody takes you for this guest. Whoever sees you change knows who you are'),
      h('div.hw-faces', null, who.map((s) => h('button.hm-p', { style: { '--pc': PC[s] }, onclick: () => { buzz('medium'); act({ a: 'face', to: s }); shutMap(); } }, bust(s), h('div', null, h('b.cut', null, v.seats[s].name))))))); root.append(map); buzz('tick');
  }
  function atlas(curse) {
    shutMap(); let kind = 'doors';
    const close = h('button.icon', { 'aria-label': 'Close', onclick: () => shutMap() }, icon('close')), body = h('div.hw-mapb');
    const draw = () => fill(body, plan(curse && ((i) => { act(curse === 'thud' ? { a: 'haunt', k: 'knock', i } : { a: 'curse', k: kind, to: i }); shutMap(); })), curse === 'thud' ? h('p', null, 'Tap a room. Whoever is near it thinks that somebody falls there') : curse ? [h('p', null, kind === 'doors' ? 'Tap a room to lock its doors' : 'Tap a room. Whoever is near it thinks that somebody falls there'), h('div.hw-curses', null, h('button.btn', { cls: kind === 'doors' ? 'on' : '', onclick: () => { kind = 'doors'; draw(); } }, icon('lock'), 'Lock doors'), h('button.btn', { cls: kind === 'knock' ? 'on' : '', onclick: () => { kind = 'knock'; draw(); } }, icon('knock'), 'False thud'), h('button.btn.red', { onclick: () => { act({ a: 'curse', k: 'dark' }); shutMap(); } }, icon('off'), 'Lights out'), h('button.btn.red', { onclick: () => { act({ a: 'curse', k: 'cold' }); shutMap(); } }, icon('cold'), 'Freeze'))]
      : h('p', null, g.ghost ? (g.ghost === 'evil' ? 'Red is Hollow, the others are guests' : 'You see nobody, but you can repair what breaks') : g.jobs.some((j) => !j.ok) ? 'The gold signs are your work' : 'Your work is done, help to find the Hollow'));
    draw(); map = h('div.hw-map', { onclick: (e) => { if (e.target === map) shutMap(); } }, h('div.hw-mapc', { cls: curse ? 'foe' : '' }, h('div.hj-top', null, h('b', null, curse === 'thud' ? 'A false thud' : curse ? 'Pick a curse' : 'The hotel'), close), body)); root.append(map); buzz('tick');
  }
  const shutMap = () => { map?.remove(); map = null; };

  // ---------------------------------------------------------------- texts on the screen
  let hintAt;
  function say(text, ms = 2600, cls = '') { clearTimeout(hintAt); hint.className = `hw-hint on ${cls}`; hint.textContent = text; if (ms) hintAt = setTimeout(() => { hint.className = 'hw-hint'; }, ms); }
  const bar = h('i'), pct = h('span'), time = h('b.hw-time'), mapBtn = h('button.hw-mapbtn', { 'aria-label': 'Map', 'data-key': 'M', onclick: () => atlas(false) }, icon('map'));
  top.append(h('div.hw-bar', null, bar, pct), time, mapBtn);
  function jobs() {
    const hunt = g.opts.hunt, foe = g.role === 'hollow'; bar.style.width = `${g.done * 100}%`; pct.textContent = hunt ? `${g.roles.filter((r) => r !== 'hollow').length} still human` : `Work ${Math.round(g.done * 100)}%`;
    jobsBox.hidden = seat < 0 || !['roam', 'hide'].includes(g.phase); jobsBox.classList.toggle('foe', foe && !g.dead);
    jobsBox.classList.toggle('foe', (foe && !g.dead) || g.ghost === 'evil');
    if (g.ghost) { const pack = g.roles.map((r, s) => (r === 'hollow' && s !== seat && g.alive[s] ? name(s) : '')).filter(Boolean); return fill(jobsBox, ...(g.ghost === 'evil' ? [h('b', null, 'You are an evil ghost'), h('span', null, pack.length ? `Make ${pack.join(' and ')} win` : 'Make the Hollow win'), h('small', null, g.secret ? 'Nobody knows that you are gone. Talk as if you were alive' : 'They know that you are gone. Blame the wrong people')] : [h('b', null, 'You are out'), h('span', null, 'You are still with the guests'), h('small', null, 'Repair lights and valves for them')])); }
    const ok = g.jobs.filter((j) => j.ok).length;
    fill(jobsBox, h('b', null, foe ? (hunt ? 'Catch everybody' : 'Pretend to work') : hunt ? 'Run. Work brings dawn closer' : `Your work ${ok} of ${g.jobs.length}`), !(hunt && foe) && (wide ? g.jobs : g.jobs.filter((j) => !j.ok).sort((a, b) => dist(JOBS[a.j]) - dist(JOBS[b.j])).slice(0, 2)).map((j) => { const q = JOBS[j.j]; return h('span', { cls: j.ok ? 'ok' : '' }, `${ROOMS.find((r) => r.id === q.room).name}: ${q.name}`); }), !(hunt && foe) && g.jobs.length > 2 && h('small', null, wide ? 'Show less' : 'Show all'));
  }
  function second() { // ten times a second: clocks and buttons
    if (!alive || !root.isConnected) { hum(0); return; } setTimeout(second, 100); hum(g.over ? 0 : g.dark || g.cold ? 0.8 : 0.35);
    const n = left(g.night); time.textContent = ['roam', 'hide'].includes(g.phase) ? clock(n) : ''; time.classList.toggle('low', n < 60000);
    const t = left(g.left), cd = veil.querySelector('[data-t]'); if (cd) { cd.textContent = Math.ceil(t / 1000); const b = veil.querySelector('.hm-line i'); if (b) b.style.width = `${Math.min(100, (t / (+b.dataset.of || 1)) * 100)}%`; }
    if (g.cold && !g.over) alarm.replaceChildren(icon('cold'), h('span', null, `The hotel is freezing: ${Math.ceil(left(g.cold.left) / 1000)}`), h('small', null, `Open both valves: ${VALVES.map((q, i) => `${ROOMS.find((r) => r.id === q.room).name}${g.cold.ok[i] ? ' is open' : ''}`).join(', ')}`)); else if (g.dark && !g.over) alarm.replaceChildren(icon('off'), h('span', null, 'The lights are out'), h('small', null, 'Turn them on in the Power room')); else if (g.phase === 'hide') alarm.replaceChildren(icon('claw'), h('span', null, `${g.role === 'hollow' ? 'You wake up in' : 'Run and hide'} ${Math.ceil(left(g.left) / 1000)}`)); else alarm.replaceChildren();
    alarm.classList.toggle('foe', (g.role === 'hollow' && !g.dead) || g.ghost === 'evil');
    if (boo > now() && now() - heart > 430) { heart = now(); sfx('heart'); buzz('light'); }
    if (!wide && ++beat % 15 === 0) jobs();
    buttons();
    if (g.opts.hunt && g.phase === 'roam' && g.role !== 'hollow' && !g.over) { let low = 99; for (const o of them.values()) if (o.foe && !o.gone) low = Math.min(low, dist(o)); if (low < 7 && now() - heart > 380 + low * 90) { heart = now(); sfx('heart'); buzz('light'); } }
  }
  const scene = (kind) => h('div.hw-scene', null, h('img', { src: `/img/hollow-p-${kind}.webp`, alt: '' }));
  function role() {
    const r = seat < 0 ? null : g.role, [title, text, pic] = ROLE[r] || ['Watching', 'You watch this night. Sit down in the next one.', 'guest'], hunt = g.opts.hunt, pack = r === 'hollow' ? g.roles.map((x, s) => (x === 'hollow' && s !== seat ? s : -1)).filter((s) => s >= 0) : [];
    veil.className = `hw-over role ${r === 'hollow' ? 'foe' : ''}`; const count = g.opts.hunt ? 0 : (g.n >= 9 ? 2 : 1) + (g.opts.more && g.n >= 7 ? 1 : 0);
    fill(veil, scene(pic), h('div.hw-small', null, 'You are'), h('h1', null, title), h('p', null, hunt ? (r === 'hollow' ? 'Catch the guests. Everybody you catch hunts with you.' : 'Run, hide, slam doors. Whoever is caught hunts too. Last until dawn.') : text), pack.length ? h('div.hw-pack', null, h('span', null, 'With you'), pack.map((s) => h('div', null, ava(v.seats[s], 34), h('b', null, v.seats[s].name)))) : count ? h('div.hw-small', null, `${count === 1 ? 'One of you is' : `${count} of you are`} Hollow`) : '', !hunt && seat >= 0 && r !== 'hollow' && h('div.hw-small', null, 'Whoever is taken comes back as an evil ghost and lies for the Hollow'));
  }

  // ---------------------------------------------------------------- the meeting
  let pickOf = null, drawn = '', field = null, talkBox = null, talked = -1;
  const faces = {};
  function meeting() {
    const m = g.meet || {}, vote = g.phase === 'vote', can = vote && seat >= 0 && !g.dead && g.mine == null, n = v.seats.length;
    if (!field) {
      field = h('input', { placeholder: 'Say something', maxlength: 200, enterkeyhint: 'send', autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter') speak(); } }); talkBox = h('div.hm-talk'); talked = -1;
    }
    const speak = (t) => { const s = (t || field.value).trim(); if (s) { ctx.send({ t: 'chat', text: s, ...(own && g.evil ? { own: true } : {}) }); if (!t) field.value = ''; } };
    const key = JSON.stringify([g.phase, g.voted, g.mine, pickOf, g.dead, own, v.seats.map((s) => s.left)]);
    if (key !== drawn) {
      drawn = key; const total = vote ? (v.time || 45) * 1000 : 11000, kept = talkBox.scrollTop, focus = document.activeElement === field;
      const title = m.body != null ? [h('b', null, `${name(m.by)} found ${name(m.body) === 'You' ? 'your body' : name(m.body)}`), h('span', null, `${m.room}, taken about ${m.ago} ${m.ago === 1 ? 'second' : 'seconds'} ago`)] : [h('b', null, `${name(m.by)} rang the bell`), h('span', null, m.gone?.length ? 'Look who is missing' : 'Everybody is here')];
      veil.className = `hw-over meet${n > 8 ? ' many' : ''}`; const word = (p, s, out) => (out ? (g.outs?.includes(s) ? 'Voted out' : 'Evil ghost') : g.roles[s] === 'hollow' ? 'Hollow' : g.voted[s] ? 'Voted' : vote ? 'Thinking' : 'Here');
      fill(veil, h('div.hm-head', null, h('div.grow', null, title), h('div.hm-clock', { cls: vote ? 'vote' : '' }, h('b', { 'data-t': '' }, Math.ceil(left(g.left) / 1000)), h('span', null, vote ? 'Vote' : 'Talk'))), h('div.hm-line', null, h('i', { 'data-of': total })),
        h('div.hm-grid', { cls: n < 7 ? 'few' : '' }, v.seats.map((p, s) => { const out = !g.alive[s]; return h('button.hm-p', { cls: `${out ? 'out' : ''} ${pickOf === s ? 'on' : ''} ${g.mine === s ? 'my' : ''}`, style: { '--pc': PC[s] }, disabled: out || !can, 'data-s': s, onclick: () => { pickOf = pickOf === s ? null : s; buzz('tick'); meeting(); } }, (faces[s] ||= bust(s)), h('div', null, h('b.cut', null, s === seat ? 'You' : p.name), h('span', null, word(p, s, out))), g.voted[s] && !out && icon('check')); })),
        talkBox, seat >= 0 && !g.dead && h('div.hm-chips', null, ['Where was it?', `I was in the ${ROOMS[Math.floor(Math.random() * ROOMS.length)].name}`, pickOf != null && pickOf !== seat ? `It is ${v.seats[pickOf].name}` : 'I did not see anything', 'Skip this one'].map((t, i) => h('button', { onclick: () => speak(i === 1 ? `I was in the ${me.last || 'Lobby'}` : t) }, i === 1 ? `I was in the ${me.last || 'Lobby'}` : t))),
        seat >= 0 && h('div.hm-say', null, g.evil && h('button.hm-own', { cls: own ? 'on' : '', 'aria-pressed': String(own), onclick: () => { own = !own; buzz('tick'); meeting(); } }, icon(own ? 'lock' : 'say'), own ? 'Hollow only' : 'Everybody'), field, h('button.icon', { 'aria-label': 'Send', onclick: () => speak() }, icon('send'))),
        h('div.hm-foot', null, seat < 0 || g.dead ? h('p', null, g.ghost === 'evil' ? 'Ghosts can not vote. Talk them into the wrong one' : g.dead ? 'You can not vote any more, but you can talk' : 'You are watching') : !vote ? h('p', null, 'Talk first, the vote comes in a moment') : g.mine != null ? h('p', null, g.mine < 0 ? 'You skipped' : `You voted for ${name(g.mine)}`) : [h('button.btn', { onclick: () => act({ a: 'vote', to: -1 }) }, 'Skip'), h('button.btn.red', { disabled: pickOf == null, onclick: () => act({ a: 'vote', to: pickOf }) }, pickOf == null ? 'Tap a name' : `Vote ${name(pickOf) === 'You' ? 'yourself' : name(pickOf)}`)]));
      talkBox.scrollTop = kept; if (focus) field.focus();
    }
    if (g.talk.length !== talked) { talked = g.talk.length; fill(talkBox, g.talk.length ? g.talk.map((t) => h('div.hm-t', { cls: `${t.ghost ? 'gh' : ''} ${t.side ? 'own' : ''} ${t.s === seat ? 'my' : ''}`, style: { '--pc': PC[t.s] } }, h('b', null, t.s === seat ? 'You' : v.seats[t.s]?.name, t.side && h('i', null, ' to the Hollow')), h('span', null, t.text))) : h('p', null, 'Who was where? Write it here, or talk in your voice chat')); talkBox.scrollTop = 1e6; }
  }
  function verdict() {
    const o = g.out, s = o.s, votes = g.votes || [], who = (x) => votes.map((q, i) => (q === x ? i : -1)).filter((i) => i >= 0);
    veil.className = `hw-over out${o.hollow ? ' foe' : ''}`; const rows = [...new Set(votes.filter((x) => x != null))].sort((a, b) => who(b).length - who(a).length);
    fill(veil, s >= 0 ? (o.hollow ? scene('hollow') : bust(s, '.hw-bust')) : h('div.hw-none', null, icon('skip')), h('h1', null, s < 0 ? (o.tie ? 'It is a tie' : 'Nobody goes') : `${name(s)} ${s === seat ? 'are' : 'is'} out`), h('p', null, s < 0 ? 'The night goes on' : o.hollow == null ? 'Nobody knows if it was right' : o.hollow ? 'Nobody was left behind that face' : s === seat ? 'You stay with the guests. You can still repair what breaks' : 'That was a real guest'), s === seat && o.hollow && o.left > 0 && h('div.hw-small', null, 'You haunt on as an evil ghost'), o.left != null && h('div.hw-small', null, o.left === 0 ? 'No Hollow is left' : `${o.left} Hollow ${o.left === 1 ? 'is' : 'are'} still here`),
      h('div.hw-votes', null, rows.map((x) => h('div', null, h('b.cut', null, x < 0 ? 'Skip' : name(x)), h('span', null, who(x).map((i) => ava(v.seats[i], 24)))))));
  }
  async function taken(e) { // the last thing one sees
    shake = 700; flash = 500; sfx('scream'); buzz('error'); veil.className = 'hw-over taken'; fill(veil, scene('taken'), h('h1', null, 'Taken'), h('p', null, `${v.seats[e.s].name} is Hollow`)); await wait(1900); if (!veil.classList.contains('taken')) return;
    veil.className = 'hw-over taken after'; fill(veil, scene('ghost'), h('h1', null, 'You are an evil ghost now'), h('p', null, `Make ${v.seats[e.s].name} win, you win together.`), h('p', null, 'Nobody knows yet that you are gone. Keep talking in the voice chat as if you were alive, and lie.')); veil.firstChild.classList.add('wraith'); await wait(6500); if (veil.classList.contains('after')) { veil.className = 'hw-over'; fill(veil); }
  }

  // ---------------------------------------------------------------- news from the server
  function render(x) {
    const was = g; v = x; g = x.g; if (seat >= 0 && g.phase === 'roam') me.last = roomName(me.x, me.y);
    shut = g.shut.length ? new Set(g.shut.flatMap((i) => { const d = DOORS[i], o = []; for (let a = 0; a < d.w; a++) for (let b = 0; b < d.h; b++) o.push((d.y + b) * W + d.x + a); return o; })) : null;
    if (g.phase !== was.phase || x === first) { if (g.phase !== 'roam' && g.phase !== 'hide') { card?.shut(); shutMap(); vx = vy = 0; touch = null; knob.hidden = true; } drawn = ''; if (g.phase === 'meet') { pickOf = null; field = null; } }
    root.classList.toggle('dead', g.dead); jobs(); shown = '';
    if (g.phase === 'role') { if (!veil.classList.contains('role')) role(); } else if (g.phase === 'meet' || g.phase === 'vote') meeting(); else if (g.phase === 'out') { if (was.phase !== 'out' || !veil.classList.contains('out')) verdict(); } else if (!veil.classList.contains('taken')) { veil.className = 'hw-over'; if (veil.firstChild) fill(veil); field = null; }
    for (const e of x.ev) news(e);
    if (x === first && g.phase === 'roam' && seat >= 0) say(HAND, 4000, 'walk');
  }
  function news(e) {
    const it = e.e, foe = g.role === 'hollow';
    if (it === 'start') sfx('night');
    else if (it === 'roam') { twin = false; sfx('roam'); if (seat >= 0) say(g.opts.hunt ? (foe ? 'Catch them' : 'They are coming') : g.ghost === 'evil' ? 'Haunt the guests. Fly close to one and pick a power' : g.dead ? 'You are out, but still with the guests. Repair what breaks' : foe ? 'Get somebody alone, then take them' : `${HAND}. Follow the gold arrow`, 5200, 'walk'); }
    else if (it === 'hide') { sfx('roam'); if (seat >= 0 && !foe) say(`${HAND}. Hide`, 5000, 'walk'); }
    else if (it === 'take') { if (e.to === seat) { sfx('take'); buzz('error'); card?.shut(); shutMap(); taken(e); } else if (e.s === seat && foe) { sfx('take'); buzz('heavy'); flash = 260; say(`${v.seats[e.to].name} is taken. Walk away`); } else { sfx('take'); buzz('error'); flash = 300; shake = 400; say(e.s === seat ? `Somebody with your face took ${v.seats[e.to].name}` : `${v.seats[e.s].name} took ${v.seats[e.to].name}. Report it`, 5000, 'bad'); } }
    else if (it === 'face') {
      const on = e.b !== e.s, n = (s) => v.seats[s].name; puffs.push({ x: e.x, y: e.y, until: now() + 1100 }); if (dist(e) < 12) sfx('glass');
      if (e.s === seat) { buzz('medium'); say(on ? `You look like ${n(e.b)} now. It lasts 20 seconds` : 'Your own face is back', on ? 3400 : 2600, on ? '' : 'bad'); } else if (foe || g.ghost === 'evil') { if (on) say(`${n(e.s)} looks like ${n(e.b)} now`, 2600); } else { buzz('error'); shake = 260; say(`${n(e.a)} turned into ${n(e.b)}`, 5000, 'bad'); }
    }
    else if (it === 'turn') { sfx(e.to === seat || e.s === seat ? 'take' : 'curse'); if (e.to === seat) { flash = 500; shake = 500; buzz('error'); card?.shut(); say('You are Hollow now. Hunt with them', 4000, 'bad'); } else say(`${v.seats[e.to].name} is caught`, 2200, 'bad'); }
    else if (it === 'meet') { sfx(e.body != null ? 'body' : 'bell'); buzz('warning'); flash = 200; }
    else if (it === 'vote') { sfx('turn'); buzz('light'); } else if (it === 'voted') sfx('relay'); else if (it === 'talk') sfx('say');
    else if (it === 'out') { sfx(e.hollow ? 'win' : 'door'); buzz('medium'); }
    else if (it === 'job') { sfx('item'); if (g.jobs.every((j) => j.ok)) say('All your work is done', 3000); else say('Done', 1200); }
    else if (it === 'dark') { sfx('curse'); buzz('warning'); } else if (it === 'cold') { sfx('curse'); buzz('error'); } else if (it === 'lit' || it === 'warm') { sfx('ladder'); say(it === 'lit' ? 'The light is back' : 'It is warm again'); } else if (it === 'valve') sfx('valve');
    else if (it === 'doors') { sfx('door'); if (foe || roomName(me.x, me.y) === ROOMS[e.room].name) say(`${ROOMS[e.room].name} is locked`); } else if (it === 'slam') { const d = dist({ x: DOORS[e.i].x + 1, y: DOORS[e.i].y + 1 }); if (d < 8) sfx('door'); if (d < 5 && !g.opts.hunt && !g.dead) say('A door slams by itself', 2000); }
    else if (it === 'thud') { sfx('knock'); buzz('heavy'); shake = 220; heard = [...heard.filter((q) => now() < q.until), { x: e.x, y: e.y, until: now() + 8000 }]; say(`A thud: ${e.name}. Somebody fell, or a ghost lies`, 4200); }
    else if (it === 'boo') { boo = now() + 5000; flash = 220; shake = 500; sfx('scream'); buzz('error'); card?.shut(); say('Something is right behind you', 3000, 'bad'); }
    else if (it === 'flick') { blink = now() + 5000; blinkAt = e.room; if (ROOMS[e.room] === roomAt(me.x, me.y)) { sfx('curse'); buzz('light'); } if (e.s === seat) say(`The lights in the ${ROOMS[e.room].name} blink`, 2000); }
    else if (it === 'jam') { jams = [...jams.filter((q) => now() < q.until), { i: e.i, until: now() + 9000 }]; sfx('door'); if (card && atJob === e.i && !foe) { card.shut(); buzz('warning'); say('It jumps out of your hands. Wait a moment', 2600, 'bad'); } else if (g.ghost === 'evil' && dist(JOBS[e.i]) < 4) say('It will not hold still for a while', 1800); }
    else if (it === 'steps' || it === 'scare' || it === 'mark' || it === 'fake' || it === 'gain') { // only the Hollow and their ghosts hear of these
      const who = e.to != null ? v.seats[e.to].name : '', by = e.s === seat; if (by || it === 'mark' || it === 'gain') sfx(it === 'gain' ? 'curse' : 'relay');
      if (it === 'gain') say(`${v.seats[e.s].name} took ${who}. ${who} haunts with you now`, 3600); else if (it === 'mark') say(by ? `Every Hollow sees ${who} now` : `A ghost points out ${who}`, 3200); else if (by) say(it === 'steps' ? `Black footprints follow ${who}` : it === 'scare' ? `${who} sees a monster` : `They hear it: ${ROOMS[e.room].name}`, 2400); else if (!g.dead && it !== 'scare') say(it === 'steps' ? `A ghost puts footprints behind ${who}` : `A ghost fakes a thud: ${ROOMS[e.room].name}`, 2800);
    }
    else if (it === 'glass') sfx('glass'); else if (it === 'end') { card?.shut(); shutMap(); }
  }
  requestAnimationFrame(frame); setTimeout(second, 0);
  return { live: true, render, snap, play: async () => {} };
}

// The picture over the last list: the Hollow itself, or those who saw the morning.
export function finale(v) {
  const g = v.g, evil = g.win === 'hollow'; if (evil) return h('div.hw-fin.foe', null, h('img', { src: '/img/hollow-p-hollow.webp', alt: '' }));
  const all = g.roles.map((_, s) => s).filter((s) => g.roles[s] !== 'hollow'), up = all.filter((s) => g.alive[s]), row = (up.length ? up : all).slice(0, 5), k = row.length, e = h('div.hw-fin', null, row.map((s, i) => { const b = bust(s), off = i - (k - 1) / 2; b.style.cssText = `left:${50 + off * (k > 3 ? 18 : 25)}%;z-index:${9 - Math.round(Math.abs(off) * 2)};transform:translateX(-50%) scale(${1 - Math.abs(off) * 0.09});filter:brightness(${1 - Math.abs(off) * 0.16}) saturate(.8)`; return b; })); return e;
}
export { headline, why, score } from './hollowtext.js';
