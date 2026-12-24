// The hotel at night: walking, light and shadow, the buttons, the meeting. Rules and secrets stay on the server.
import { h, fill, icon, ava, svg, sfx, buzz, toast, wait } from './ui.js';
import { W, H, ROOMS, DOORS, HALLS, THINGS, JOBS, MIRRORS, BELL, FUSES, VALVES, cellAt, step, roomName } from './hollowmap.js';
import { work } from './hollowjobs.js';

const PC = ['#ff4a3d', '#5b8cff', '#ffc02e', '#b07bff', '#2fd6b5', '#ff86c0', '#a5e03a', '#ff8a1f', '#5fd4ff', '#c98f62', '#f0f0ea', '#7d8699'];
const PX = 64, RISE = 0.806, TAU = Math.PI * 2; // pixels of a tile in the picture, and how high walls stand
const CW = 144, CH = 176, FEET = 132, ST = 88; // one frame of a figure
const ROLE = {
  guest: ['Guest', 'Do your work around the hotel. One of you is Hollow. Find out who, and vote.', 'guest'],
  lamp: ['Lamplighter', 'You are a guest with a brighter lantern. A power cut does not bother you.', 'lamp'],
  medium: ['Medium', 'You are a guest who can see ghosts when they are close. They may show you something.', 'medium'],
  hollow: ['Hollow', 'You wear a guest, but you are a ghost inside. Take the others one by one. Nobody may see it.', 'hollow'],
};
const pics = {}, img = (n) => (pics[n] ||= Object.assign(new Image(), { src: `/img/hollow-${n}.webp` }));
const load = (n) => { const i = img(n); return i.decode ? i.decode().then(() => i, () => i) : new Promise((r) => { i.onload = () => r(i); }); };
const paint = (kind, c) => { // a figure in the colour of its player
  const a = img(kind), m = img(`${kind}-m`), k = `${kind}${c}`;
  if (pics[k]) return pics[k];
  if (!a.naturalWidth || !m.naturalWidth) return null;
  const mk = () => Object.assign(document.createElement('canvas'), { width: a.naturalWidth, height: a.naturalHeight }), out = mk(), t = mk(), x = out.getContext('2d'), y = t.getContext('2d');
  y.drawImage(m, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = c; y.fillRect(0, 0, t.width, t.height);
  x.drawImage(a, 0, 0); x.globalCompositeOperation = 'multiply'; x.drawImage(t, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(a, 0, 0);
  return (pics[k] = out);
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
const TALLS = { shelf: 0.95, bottles: 0.93, pillar: 1.21, wardrobe: 1.06, fridge: 1.09, furnace: 1.1, bigclock: 1.18, tree: 1.05, plant: 0.75, palm: 1.05, bed: 0, generator: 0.6, piano: 0.75, washer: 0.62, tank: 0.95, pump: 0.8, planter: 0.62, counter: 0.52, island: 0.52, desk: 0.46, bell: 0.55 };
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

export function mount(ctx, first) {
  for (const n of ['map', 'guest', 'guest-m', 'body', 'body-m', 'foe', 'ghost', 'ghost-m']) load(n);
  for (const n of ['p-guest', 'p-hollow', 'p-ghost']) img(n);
  const cv = h('canvas.hw-view'), c = cv.getContext('2d', { alpha: false }), dark = document.createElement('canvas'), dc = dark.getContext('2d');
  const root = h('div.hw', null, cv), pad = h('div.hw-pad'), knob = h('div.hw-stick', { hidden: true }, h('i')), top = h('div.hw-top'), jobsBox = h('button.hw-jobs', { 'aria-label': 'Your work', onclick: () => { wide = !wide; buzz('tick'); jobs(); } }), acts = h('div.hw-acts'), hint = h('div.hw-hint', { role: 'status' }), veil = h('div.hw-over'), alarm = h('div.hw-alarm', { role: 'status' });
  root.append(pad, knob, h('div.hw-hud', null, top, alarm, jobsBox), hint, acts, veil); ctx.root.append(root);
  let v = first, g = first.g, wide = false, alive = true, card = null, map = null;
  const now = () => performance.now(), since = () => now() - v.at, left = (ms) => Math.max(0, ms - since());
  const act = (m) => ctx.send({ t: 'move', m });
  const me = { x: 29, y: 30, d: 64, go: false, warp: -1, step: 0, r: 5.6, sent: 0, was: '' }, them = new Map();
  let bodies = [], shut = null, cam = null, S = 40, dpr = 1, VW = 0, VH = 0, vx = 0, vy = 0, near = {}, flash = 0, shake = 0, heart = 0;
  const seat = v.you, mine = () => PC[seat] || '#fff', name = (s) => (s === v.you ? 'You' : v.seats[s]?.name || '');
  const walks = () => seat >= 0 && !card && !g.over && g.inside < 0 && (g.phase === 'roam' || (g.phase === 'hide' && g.role !== 'hollow'));

  // ---------------------------------------------------------------- hands
  let touch = null; const keys = new Set();
  const lift = (e) => { if (touch && e.pointerId === touch.id) { touch = null; vx = vy = 0; knob.hidden = true; } };
  pad.addEventListener('pointerdown', (e) => {
    if (touch) return; const b = pad.getBoundingClientRect(); touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { pad.setPointerCapture(e.pointerId); } catch { /* fine */ }
    knob.hidden = false; knob.style.transform = `translate(${e.clientX - b.left}px,${e.clientY - b.top}px)`; knob.firstChild.style.transform = ''; hint.classList.remove('walk');
  });
  pad.addEventListener('pointermove', (e) => {
    if (!touch || e.pointerId !== touch.id) return;
    let dx = e.clientX - touch.x, dy = e.clientY - touch.y; const d = Math.hypot(dx, dy), R = 46;
    if (d > R * 1.5) { touch.x += dx * (1 - (R * 1.5) / d); touch.y += dy * (1 - (R * 1.5) / d); const b = pad.getBoundingClientRect(); knob.style.transform = `translate(${touch.x - b.left}px,${touch.y - b.top}px)`; dx = e.clientX - touch.x; dy = e.clientY - touch.y; } // the stick follows the thumb
    const k = Math.min(1, R / (Math.hypot(dx, dy) || 1)); knob.firstChild.style.transform = `translate(${dx * k}px,${dy * k}px)`;
    const l = Math.hypot(dx, dy); if (l < 9) vx = vy = 0; else { const f = Math.min(1, l / 34); vx = (dx / l) * f; vy = (dy / l) * f; }
  });
  pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift);
  const KEY = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd' };
  const down = (e) => { if (!root.isConnected) { removeEventListener('keydown', down); removeEventListener('keyup', up); return; } if (/INPUT/.test(document.activeElement?.tagName)) return; const k = KEY[e.key]; if (k) { keys.add(k); e.preventDefault(); } else if (e.key === ' ' || e.key === 'e') acts.querySelector('.hw-b.main:not(:disabled)')?.click(); };
  const up = (e) => { const k = KEY[e.key]; if (k) keys.delete(k); };
  addEventListener('keydown', down); addEventListener('keyup', up);

  // ---------------------------------------------------------------- picture
  function size() {
    const w = root.clientWidth, y = root.clientHeight; if (!w || !y) return;
    dpr = Math.min(devicePixelRatio || 1, slow > 1 ? 1 : slow ? 1.5 : 2); VW = w; VH = y; cv.width = Math.round(w * dpr); cv.height = Math.round(y * dpr); S = Math.max(w / 8.9, y / 17); dark.width = Math.ceil(w / 2); dark.height = Math.ceil(y / 2);
  }
  let slow = 0; new ResizeObserver(size).observe(root); size();
  const shine = (...stops) => { const e = document.createElement('canvas'), x = e.getContext('2d'); e.width = e.height = 128; const q = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach((s, i) => q.addColorStop([0, 0.4, 1][i], s)); x.fillStyle = q; x.fillRect(0, 0, 128, 128); return e; };
  const glow = shine('rgba(255,190,100,.55)', 'rgba(255,160,70,.2)', 'rgba(255,140,50,0)'), glare = shine('rgba(255,40,90,.6)', 'rgba(255,20,80,.24)', 'rgba(255,20,80,0)');
  const fog = document.createElement('canvas'); fog.width = fog.height = 256; { const x = fog.getContext('2d'); for (let i = 0; i < 26; i++) { const a = Math.random() * 256, b = Math.random() * 256, r = 30 + Math.random() * 60; for (const [p, q] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { const f = x.createRadialGradient(a + p, b + q, 0, a + p, b + q, r); f.addColorStop(0, 'rgba(150,215,220,.10)'); f.addColorStop(1, 'rgba(150,215,220,0)'); x.fillStyle = f; x.fillRect(0, 0, 256, 256); } } }

  function figure(o, t) {
    const { x, y, d, go, s } = o, a = (d / 255) * 360, side = a > 90.5 && a < 269.5, q = side ? 180 - a : a > 180 ? a - 360 : a; // -90 up … 90 down, right half
    const row = Math.max(0, Math.min(4, Math.round((90 - q) / 45))), foe = o.foe, dead = o.dead, k = S / ST;
    const pic = foe ? img('foe') : paint(dead ? 'ghost' : 'guest', PC[s]); if (!pic || (foe && !pic.naturalWidth)) return;
    const col = dead ? Math.floor(t / 160 + s) % 4 : go ? 1 + (Math.floor(o.step * 6) % 6) : 0;
    c.save(); c.globalAlpha = (o.a ?? 1) * (dead ? 0.62 : 1);
    if (!dead) { c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.ellipse(x * S, (y + 0.05) * S, 0.36 * S, 0.17 * S, 0, 0, TAU); c.fill(); }
    c.translate(x * S, y * S + (dead ? Math.sin(t / 420 + s) * 3 : 0)); if (side) c.scale(-1, 1);
    c.drawImage(pic, col * CW, row * CH, CW, CH, (-CW / 2) * k, -FEET * k, CW * k, CH * k); c.restore();
    if (!dead) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (foe ? 0.6 + 0.2 * Math.sin(t / 220 + s) : 0.55) * (o.a ?? 1); const r = (foe ? 1.5 : 1.05) * S; c.drawImage(foe ? glare : glow, x * S - r, (y - 0.35) * S - r, r * 2, r * 2); c.restore(); }
    if (o.busy && !dead) { c.fillStyle = '#ffd9a0'; for (let i = 0; i < 3; i++) { c.globalAlpha = 0.35 + 0.65 * Math.max(0, Math.sin(t / 180 - i)); c.beginPath(); c.arc((x - 0.16 + i * 0.16) * S, (y - 1.62) * S, 0.045 * S, 0, TAU); c.fill(); } c.globalAlpha = 1; }
  }
  function tag(o) {
    if ((o.a ?? 1) < 0.2 || (!g.dead && o !== me && Math.hypot(o.x - me.x, o.y - me.y) > me.r + 0.3)) return; const text = name(o.s); c.font = `650 ${Math.round(Math.max(11, S * 0.29))}px Onest,sans-serif`; c.textAlign = 'center'; c.globalAlpha = o.a ?? 1;
    const foe = o.foe || (g.roles[o.s] === 'hollow' && !o.dead), y = (o.y - (o.foe ? 1.55 : 1.36)) * S; c.lineWidth = 3.5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(3,12,15,.85)'; c.strokeText(text, o.x * S, y); c.fillStyle = foe ? '#ff5d80' : o.dead ? '#a9d8dd' : '#f6efe0'; c.fillText(text, o.x * S, y); c.globalAlpha = 1;
  }
  const marker = (x, y, t, color, size2 = 1) => { const b = Math.sin(t / 260) * 0.07; c.save(); c.translate(x * S, (y - 1.25 + b) * S); c.fillStyle = color; c.strokeStyle = '#06141a'; c.lineWidth = 2.5; c.beginPath(); const q = 0.17 * S * size2; c.moveTo(0, -q * 1.35); c.lineTo(q, 0); c.lineTo(0, q * 1.35); c.lineTo(-q, 0); c.closePath(); c.stroke(); c.fill(); c.restore(); c.save(); c.globalAlpha = 0.35 + 0.25 * Math.sin(t / 260); c.strokeStyle = color; c.lineWidth = 2; c.beginPath(); c.ellipse(x * S, y * S, 0.42 * S, 0.26 * S, 0, 0, TAU); c.stroke(); c.restore(); };

  let last = now(), frames = 0, spent = 0, cx = 29, cy = 28;
  function frame(t) {
    if (!alive || !root.isConnected) { alive = false; return; }
    requestAnimationFrame(frame);
    const gap = t - last, dt = Math.min(100, gap); last = t;
    if (dt <= 0 || document.hidden || !VW) return;
    if (gap < 400) { spent += gap; if (++frames === 90) { if (spent / 90 > 27 && slow < 2) { slow++; size(); } frames = 0; spent = 0; } } // a slow phone gets a softer picture, not a slower game
    walk(dt, t); follow(dt, t);
    const eye = seat >= 0 ? me : { x: 29, y: 28.6 }, watch = g.phase === 'meet' || g.phase === 'vote' || g.phase === 'out' || g.phase === 'role' || g.over;
    const k = cam === null ? 1 : 1 - Math.exp(-dt / 110); cam = true; cx += (eye.x - cx) * k; cy += (eye.y - 0.7 - cy) * k; if (Math.hypot(eye.x - cx, eye.y - cy) > 9) { cx = eye.x; cy = eye.y - 0.7; }
    const sh = shake > 0 ? (shake -= dt, Math.sin(t / 18) * shake * 0.012) : 0, ox = VW / 2 - cx * S + sh, oy = VH * 0.5 - cy * S;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#05090b'; c.fillRect(0, 0, cv.width, cv.height); c.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
    const m = img('map'), x0 = Math.max(0, -ox / S), y0 = Math.max(0, -oy / S), x1 = Math.min(W, (VW - ox) / S), y1 = Math.min(H, (VH - oy) / S), f = m.naturalWidth ? m.naturalWidth / W : PX;
    if (m.naturalWidth) c.drawImage(m, x0 * f, y0 * f, (x1 - x0) * f, (y1 - y0) * f, x0 * S, y0 * S, (x1 - x0) * S, (y1 - y0) * S);
    for (const i of g.shut) { const d = DOORS[i], on = 0.75 + 0.25 * Math.sin(t / 90); c.fillStyle = '#1b0c12'; c.fillRect(d.x * S, (d.y - 0.1) * S, d.w * S, d.h * S); c.strokeStyle = `rgba(255,70,110,${on})`; c.lineWidth = 3; for (let q = 0.25; q < d.w + d.h; q += 0.5) { c.beginPath(); c.moveTo((d.x + Math.min(q, d.w)) * S, (d.y - 0.1 + Math.max(0, q - d.w)) * S); c.lineTo((d.x + Math.max(0, q - d.h)) * S, (d.y - 0.1 + Math.min(q, d.h)) * S); c.stroke(); } c.strokeRect(d.x * S + 1.5, (d.y - 0.1) * S, d.w * S - 3, d.h * S); }
    const live = [...them.values()], all = []; if (seat >= 0 && g.inside < 0) all.push({ ...me, s: seat, dead: g.dead, foe: g.opts.hunt && g.role === 'hollow', busy: !!card });
    all.push(...live);
    const see = (x, y) => x > x0 - 2 && x < x1 + 2 && y > y0 - 2 && y < y1 + 3;
    const sort = [...FRONT.filter((q) => q.x + q.w > x0 && q.x < x1 && q.y + q.h > y0 && q.y < y1).map((q) => [q.z, 0, q]), ...bodies.map((b) => [b.y - 0.3, 1, b]), ...all.map((o) => [o.dead ? 99 : o.y, 2, o])].sort((a, b) => a[0] - b[0]);
    for (const [, kind, o] of sort) {
      if (kind === 0) { if (m.naturalWidth && all.some((p) => !p.dead && p.y < o.z && p.y > o.y - 0.6 && p.x > o.x - 0.7 && p.x < o.x + o.w + 0.7)) c.drawImage(m, o.x * f, o.y * f, o.w * f, o.h * f, o.x * S, o.y * S, o.w * S, o.h * S); }
      else if (kind === 1) { const p = paint('body', PC[o.s]); if (p) { const z = S / ST; c.fillStyle = 'rgba(120,10,40,.35)'; c.beginPath(); c.ellipse(o.x * S, (o.y + 0.1) * S, 0.95 * S, 0.5 * S, 0, 0, TAU); c.fill(); c.drawImage(p, (o.x - 1) * S, (o.y - 0.95) * S, 176 * z, 144 * z); } }
      else if (see(o.x, o.y)) figure(o, t);
    }
    const busyTime = g.phase === 'roam' || g.phase === 'hide';
    if (busyTime && seat >= 0) {
      g.jobs.forEach((j) => { const q = JOBS[j.j]; if (!j.ok && see(q.x, q.y) && !(g.role === 'hollow' && g.opts.hunt)) marker(q.x, q.y, t, '#ffc04a'); });
      if (g.dark && !g.dead) marker(FUSES.x, FUSES.y, t, '#8fe0ff', 1.3); if (g.cold && !g.dead) VALVES.forEach((q, i) => { if (!g.cold.ok[i]) marker(q.x, q.y, t, '#ff6a6a', 1.3); });
      if (g.role === 'hollow' && !g.opts.hunt && !g.dead) for (const q of MIRRORS) if (see(q.x, q.y)) marker(q.x, q.y, t + 400, '#ff4d78', 0.8);
      if (near.prey != null) { const p = them.get(near.prey); if (p) { c.strokeStyle = '#ff2f62'; c.lineWidth = 3; c.beginPath(); c.ellipse(p.x * S, p.y * S, 0.55 * S, 0.3 * S, 0, 0, TAU); c.stroke(); } }
      if (g.inside >= 0) { const q = MIRRORS[g.inside]; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7 + 0.3 * Math.sin(t / 150); c.fillStyle = 'rgba(255,50,100,.28)'; c.beginPath(); c.ellipse(q.x * S, (q.y - 0.8) * S, 0.7 * S, 0.8 * S, 0, 0, TAU); c.fill(); c.restore(); }
    }
    // what the lantern does not reach
    if (!g.dead && seat >= 0 && !watch) {
      const want = g.inside >= 0 ? 3 : g.phase === 'hide' && g.role === 'hollow' ? 0.8 : g.light || 5.6; me.r += (want - me.r) * (1 - Math.exp(-dt / 260)); const r = me.r + Math.sin(t / 170) * 0.03, ex = me.x, ey = me.y - 0.2, P = sight(ex, ey, r + 0.6, shut), z = S / 2;
      dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalCompositeOperation = 'source-over'; dc.clearRect(0, 0, dark.width, dark.height); dc.fillStyle = 'rgba(4,13,17,.94)'; dc.fillRect(0, 0, dark.width, dark.height); dc.setTransform(1, 0, 0, 1, ox / 2, oy / 2); dc.globalCompositeOperation = 'destination-out';
      const q = dc.createRadialGradient(ex * z, ey * z, 0, ex * z, ey * z, (r + 0.6) * z); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(0.72, 'rgba(0,0,0,.96)'); q.addColorStop(0.9, 'rgba(0,0,0,.5)'); q.addColorStop(1, 'rgba(0,0,0,0)'); dc.fillStyle = q; dc.beginPath(); P.forEach(([a, b], i) => (i ? dc.lineTo(a * z, b * z) : dc.moveTo(a * z, b * z))); dc.closePath(); dc.fill();
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(dark, 0, 0, dark.width * 2, dark.height * 2);
    } else { c.setTransform(dpr, 0, 0, dpr, 0, 0); if (g.dead && !watch) { c.fillStyle = 'rgba(16,60,72,.38)'; c.fillRect(0, 0, VW, VH); } }
    if (!slow) { c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = g.cold ? 0.9 : 0.5; const F = 520, sx = ((((t / 60 - cx * S) % F) + F) % F) - F, sy = ((((t / 95 - cy * S) % F) + F) % F) - F; for (let a = sx; a < VW; a += F) for (let b = sy; b < VH; b += F) c.drawImage(fog, a, b, F, F); c.restore(); }
    c.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr); if (!watch) for (const o of all) if (see(o.x, o.y)) tag(o);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (busyTime && seat >= 0) arrows(ox, oy, t);
    if (g.cold && !g.dead) { const a = 0.35 + 0.2 * Math.sin(t / 300), e = c.createRadialGradient(VW / 2, VH / 2, VH * 0.28, VW / 2, VH / 2, VH * 0.62); e.addColorStop(0, 'rgba(120,220,255,0)'); e.addColorStop(1, `rgba(150,230,255,${a})`); c.fillStyle = e; c.fillRect(0, 0, VW, VH); }
    if (flash > 0) { c.fillStyle = `rgba(255,30,80,${Math.min(0.6, flash / 500)})`; c.fillRect(0, 0, VW, VH); flash -= dt; }
  }
  function arrows(ox, oy, t) { // shows the way to work that is off the screen
    const goals = [];
    if (!g.dead && g.cold) VALVES.forEach((q, i) => { if (!g.cold.ok[i]) goals.push([q, '#ff6a6a']); }); else if (!g.dead && g.dark && g.role !== 'hollow') goals.push([FUSES, '#8fe0ff']);
    else if (g.role !== 'hollow') { const todo = g.jobs.filter((j) => !j.ok).map((j) => JOBS[j.j]).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)); if (todo[0]) goals.push([todo[0], '#ffc04a']); }
    for (const [q, color] of goals) {
      const x = q.x * S + ox, y = q.y * S + oy; if (x > 24 && x < VW - 24 && y > 210 && y < VH - 40) continue;
      const a = Math.atan2(y - VH / 2, x - VW / 2), k = Math.min((VW / 2 - 30) / Math.abs(Math.cos(a) || 0.001), (y < VH / 2 ? VH / 2 - 225 : VH / 2 - 205) / Math.abs(Math.sin(a) || 0.001)), px = VW / 2 + Math.cos(a) * k, py = VH / 2 + Math.sin(a) * k;
      c.save(); c.translate(px, py); c.fillStyle = 'rgba(4,16,20,.82)'; c.strokeStyle = color; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 17, 0, TAU); c.fill(); c.stroke(); c.rotate(a); c.fillStyle = color; c.beginPath(); const b = Math.sin(t / 200) * 1.5; c.moveTo(9 + b, 0); c.lineTo(-4 + b, -7); c.lineTo(-4 + b, 7); c.closePath(); c.fill(); c.restore();
    }
  }

  // ---------------------------------------------------------------- moving
  function walk(dt, t) {
    let x = vx, y = vy; if (keys.size) { x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0); y = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0); const l = Math.hypot(x, y) || 1; x /= l; y /= l; }
    const can = walks() && (x || y); me.go = false;
    if (can) {
      const s = ((g.speed || 4.1) * dt) / 1000, was = [me.x, me.y]; me.d = Math.round(((Math.atan2(y, x) / TAU + 1) % 1) * 255);
      if (g.dead) { me.x = Math.max(1.5, Math.min(W - 1.5, me.x + x * s)); me.y = Math.max(1.5, Math.min(H - 1.5, me.y + y * s)); } else [me.x, me.y] = step([me.x, me.y], x * s, y * s, g.shut);
      const w = Math.hypot(me.x - was[0], me.y - was[1]); me.go = w > 0.001; const q = Math.floor(me.step * 2); me.step = (me.step + w * 0.55) % 1000; if (!g.dead && Math.floor(me.step * 2) !== q) sfx('foot');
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
      o.step = (o.step + Math.hypot(o.x - px, o.y - py) * 0.55) % 1000; const last2 = q.at(-1); o.d = b.d; o.go = !!(b.f & 1); o.dead = !!(last2.f & 2); o.busy = !!(last2.f & 4); o.foe = !!(last2.f & 8);
      o.a = Math.max(0, Math.min(1, (o.a ?? 0) + (o.gone ? -dt : dt) / 170)); if (o.gone && o.a <= 0) them.delete(s);
    }
  }
  function snap(m) {
    const t = now(), here = new Set();
    for (const [s, x, y, d, f] of m.p) { here.add(s); let o = them.get(s); if (!o) them.set(s, (o = { s, x: x / 100, y: y / 100, q: [], step: Math.random() * 9, a: 0 })); if (o.gone) { o.q = []; o.x = x / 100; o.y = y / 100; } o.gone = false; o.q.push({ t, x: x / 100, y: y / 100, d, f }); if (o.q.length > 12) o.q.shift(); }
    for (const [s, o] of them) if (!here.has(s)) o.gone = true;
    bodies = m.b.map(([s, x, y]) => ({ s, x: x / 100, y: y / 100 }));
    if (m.me && m.me[2] !== me.warp) { me.x = m.me[0] / 100; me.y = m.me[1] / 100; me.warp = m.me[2]; me.was = ''; }
  }

  // ---------------------------------------------------------------- buttons
  const R = 1.75, dist = (p) => Math.hypot(p.x - me.x, p.y - me.y);
  function look() { // what is in reach
    const n = {}; if (seat < 0 || !['roam', 'hide'].includes(g.phase)) return n;
    if (!g.dead) {
      if (g.dark && dist(FUSES) < R) n.use = { k: 'dark' };
      if (g.cold) VALVES.forEach((q, i) => { if (dist(q) < R && !g.cold.ok[i]) n.use = { k: 'cold', i }; });
      if (!g.opts.hunt && bodies.some((b) => dist(b) < 3)) n.body = true;
      if (g.role === 'hollow') { let low = g.opts.hunt ? 1.25 : 1.7; for (const [s, o] of them) if (!o.gone && !o.dead && g.roles[s] !== 'hollow' && dist(o) < low) { low = dist(o); n.prey = s; } if (!g.opts.hunt) { const i = MIRRORS.findIndex((q) => dist(q) < 1.5); if (i >= 0) n.glass = i; } }
      if (!g.opts.hunt && dist(BELL) < 2.4) n.bell = true;
    }
    if (!n.use && !(g.opts.hunt && g.role === 'hollow')) { let low = R; g.jobs.forEach((j, i) => { if (!j.ok && dist(JOBS[j.j]) < low) { low = dist(JOBS[j.j]); n.use = { k: 'job', i }; } }); }
    return n;
  }
  const btn = (cls, pic, text, f, off) => h('button.hw-b', { cls, disabled: off, onclick: () => { buzz('medium'); f(); } }, icon(pic), h('span', null, text));
  let shown = '', beat = 0;
  function buttons() {
    near = look(); const cool = Math.ceil(left(g.cool) / 1000), curse = Math.ceil(left(g.curse) / 1000), kn = Math.ceil(left(g.knock) / 1000), sl = Math.ceil(left(g.slam) / 1000), hot = g.phase === 'roam', free = !card && hot;
    const key = JSON.stringify([near, cool, curse, kn, sl, g.phase, g.dead, g.role, g.inside, !!card, g.bells, g.dark, !!g.cold]); if (key === shown) return; shown = key;
    if (seat < 0 || !['roam', 'hide'].includes(g.phase) || card) return fill(acts);
    if (g.inside >= 0) return fill(acts, btn('main hot', 'mirror', 'Step out', () => act({ a: 'mirror', to: -1 })), ...MIRRORS.map((q, i) => [q, i]).filter(([q, i]) => i !== g.inside && q.set === MIRRORS[g.inside].set).map(([q, i]) => btn('wide', 'mirror', ROOMS.find((r) => r.id === q.room).name, () => act({ a: 'mirror', to: i }))));
    const list = [], use = near.use, foe = g.role === 'hollow' && !g.dead, label = !use ? 'Use' : use.k === 'dark' ? 'Turn on' : use.k === 'cold' ? 'Open valve' : foe ? 'Pretend' : 'Work';
    if (foe) list.push(btn(`main hot${near.prey != null && !cool && hot ? ' go' : ''}`, 'claw', cool ? `${cool}` : 'Take', () => { if (near.prey != null) act({ a: 'take', to: near.prey }); }, !free || cool > 0 || near.prey == null));
    if (!(foe && g.opts.hunt)) list.push(btn(`${foe ? '' : 'main'}${use ? ' go' : ''}`, 'hand', label, () => begin(use), !use));
    if (near.body) list.push(btn('hot go', 'call', 'Report', () => act({ a: 'report' })));
    if (near.bell && g.bells && !g.dark && !g.cold && !near.body) list.push(btn('', 'bell', 'Ring bell', () => act({ a: 'bell' })));
    if (near.glass != null) list.push(btn('', 'mirror', 'Mirror', () => act({ a: 'mirror' })));
    if (foe && !g.opts.hunt) list.push(btn('', 'bolt', curse ? `${curse}` : 'Curse', () => atlas(true), curse > 0 || g.dark || !!g.cold));
    if (g.dead) list.push(btn('', 'knock', kn ? `${kn}` : 'Knock', () => act({ a: 'knock' }), kn > 0));
    if (g.opts.hunt && !foe && !g.dead) list.push(btn('', 'lock', sl ? `${sl}` : 'Slam door', () => act({ a: 'slam' }), sl > 0));
    fill(acts, list);
  }
  function begin(u) {
    act({ a: 'open' }); vx = vy = 0; touch = null; knob.hidden = true;
    const job = u.k === 'job' ? JOBS[g.jobs[u.i].j] : null, foe = g.role === 'hollow' && u.k === 'job';
    card = work(root, u.k === 'dark' ? 'switches' : u.k === 'cold' ? 'valve' : job.kind, u.k === 'dark' ? 'Bring the light back' : u.k === 'cold' ? 'Open the valve' : job.name, (ok) => {
      card = null; shown = ''; if (!ok || foe) { act({ a: 'shut' }); if (ok) say('Everybody thinks you are working'); return; }
      act(u.k === 'job' ? { a: 'job', i: u.i } : { a: 'fix', k: u.k, i: u.i });
    });
    shown = ''; buttons();
  }

  // ---------------------------------------------------------------- the map of the hotel
  function plan(pickRoom) {
    const s = svg(`${HALLS.map(([x, y, w, q]) => `<rect class="h" x="${x}" y="${y}" width="${w}" height="${q}"/>`).join('')}${DOORS.map((d) => `<rect class="h" x="${d.x}" y="${d.y}" width="${d.w}" height="${d.h}"/>`).join('')}${ROOMS.map((r, i) => `<g class="r" data-i="${i}"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx=".6"/></g>`).join('')}`, `0 1 ${W} ${H - 2}`); s.setAttribute('class', 'hw-plan');
    const text = (x, y, str) => { const words = str.split(' '), e = document.createElementNS('http://www.w3.org/2000/svg', 'text'); e.setAttribute('x', x); e.setAttribute('y', y - (words.length - 1) * 0.95 + 0.6); words.forEach((q, i) => { const n = document.createElementNS('http://www.w3.org/2000/svg', 'tspan'); n.setAttribute('x', x); if (i) n.setAttribute('dy', 2.1); n.textContent = q; e.append(n); }); s.append(e); };
    ROOMS.forEach((r) => text(r.x + r.w / 2, r.y + r.h - (r.name.includes(' ') ? 3 : 2.6), r.name));
    const dot = (x, y, cls, r = 0.8) => s.insertAdjacentHTML('beforeend', cls === 'job' ? `<path class="job" d="M${x} ${y - 1.3}L${x + 1} ${y}L${x} ${y + 1.3}L${x - 1} ${y}z"/>` : `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`);
    if (!pickRoom) g.jobs.forEach((j) => { if (!j.ok) dot(JOBS[j.j].x, JOBS[j.j].y, 'job'); });
    if (g.dark) dot(FUSES.x, FUSES.y, 'fix', 1.2); if (g.cold) VALVES.forEach((q, i) => { if (!g.cold.ok[i]) dot(q.x, q.y, 'fix', 1.2); });
    dot(me.x, me.y, 'me', 1.1);
    if (pickRoom) s.querySelectorAll('.r').forEach((r) => r.addEventListener('click', () => pickRoom(+r.dataset.i)));
    return s;
  }
  function atlas(curse) {
    shutMap(); let kind = 'doors';
    const close = h('button.icon', { 'aria-label': 'Close', onclick: () => shutMap() }, icon('close')), body = h('div.hw-mapb');
    const draw = () => fill(body, plan(curse && ((i) => { act({ a: 'curse', k: kind, to: i }); shutMap(); })), curse ? [h('p', null, kind === 'doors' ? 'Tap a room to lock its doors' : 'Tap a room, everybody in it hears a ghost'), h('div.hw-curses', null, h('button.btn', { cls: kind === 'doors' ? 'on' : '', onclick: () => { kind = 'doors'; draw(); } }, icon('lock'), 'Lock doors'), h('button.btn', { cls: kind === 'knock' ? 'on' : '', onclick: () => { kind = 'knock'; draw(); } }, icon('knock'), 'False knock'), h('button.btn.red', { onclick: () => { act({ a: 'curse', k: 'dark' }); shutMap(); } }, icon('off'), 'Lights out'), h('button.btn.red', { onclick: () => { act({ a: 'curse', k: 'cold' }); shutMap(); } }, icon('cold'), 'Freeze'))]
      : h('p', null, g.jobs.some((j) => !j.ok) ? 'The yellow signs are your work' : 'Your work is done, help to find the Hollow'));
    draw(); map = h('div.hw-map', { onclick: (e) => { if (e.target === map) shutMap(); } }, h('div.hw-mapc', { cls: curse ? 'foe' : '' }, h('div.hj-top', null, h('b', null, curse ? 'Pick a curse' : 'The hotel'), close), body)); root.append(map); buzz('tick');
  }
  const shutMap = () => { map?.remove(); map = null; };

  // ---------------------------------------------------------------- texts on the screen
  let hintAt;
  function say(text, ms = 2600, cls = '') { clearTimeout(hintAt); hint.className = `hw-hint on ${cls}`; hint.textContent = text; if (ms) hintAt = setTimeout(() => { hint.className = 'hw-hint'; }, ms); }
  const bar = h('i'), pct = h('span'), time = h('b.hw-time'), mapBtn = h('button.hw-mapbtn', { 'aria-label': 'Map', onclick: () => atlas(false) }, icon('map'));
  top.append(h('div.hw-bar', null, bar, pct), time, mapBtn);
  function jobs() {
    const hunt = g.opts.hunt, foe = g.role === 'hollow'; bar.style.width = `${g.done * 100}%`; pct.textContent = hunt ? `${g.roles.filter((r) => r !== 'hollow').length} still human` : `Work ${Math.round(g.done * 100)}%`;
    jobsBox.hidden = seat < 0 || !['roam', 'hide'].includes(g.phase); jobsBox.classList.toggle('foe', foe && !g.dead);
    const ok = g.jobs.filter((j) => j.ok).length;
    fill(jobsBox, h('b', null, g.dead ? 'You are a ghost' : foe ? (hunt ? 'Catch everybody' : 'Pretend to work') : hunt ? 'Run. Work brings dawn closer' : `Your work ${ok} of ${g.jobs.length}`), !(hunt && foe) && (wide ? g.jobs : g.jobs.filter((j) => !j.ok).sort((a, b) => dist(JOBS[a.j]) - dist(JOBS[b.j])).slice(0, 2)).map((j) => { const q = JOBS[j.j]; return h('span', { cls: j.ok ? 'ok' : '' }, `${ROOMS.find((r) => r.id === q.room).name}: ${q.name}`); }), !(hunt && foe) && g.jobs.length > 2 && h('small', null, wide ? 'Show less' : 'Show all'));
  }
  function second() { // ten times a second: clocks and buttons
    if (!alive || !root.isConnected) return; setTimeout(second, 100);
    const n = left(g.night); time.textContent = ['roam', 'hide'].includes(g.phase) ? clock(n) : ''; time.classList.toggle('low', n < 60000);
    const t = left(g.left), cd = veil.querySelector('[data-t]'); if (cd) { cd.textContent = Math.ceil(t / 1000); const b = veil.querySelector('.hm-line i'); if (b) b.style.width = `${Math.min(100, (t / (+b.dataset.of || 1)) * 100)}%`; }
    if (g.cold && !g.over) alarm.replaceChildren(icon('cold'), h('span', null, `The hotel is freezing: ${Math.ceil(left(g.cold.left) / 1000)}`), h('small', null, `Open both valves: ${VALVES.map((q, i) => `${ROOMS.find((r) => r.id === q.room).name}${g.cold.ok[i] ? ' is open' : ''}`).join(', ')}`)); else if (g.dark && !g.over) alarm.replaceChildren(icon('off'), h('span', null, 'The lights are out'), h('small', null, 'Turn them on in the Power room')); else if (g.phase === 'hide') alarm.replaceChildren(icon('claw'), h('span', null, `${g.role === 'hollow' ? 'You wake up in' : 'Run and hide'} ${Math.ceil(left(g.left) / 1000)}`)); else alarm.replaceChildren();
    alarm.classList.toggle('foe', g.role === 'hollow' && !g.dead);
    if (!wide && ++beat % 15 === 0) jobs();
    buttons();
    if (g.opts.hunt && g.phase === 'roam' && g.role !== 'hollow' && !g.over) { let low = 99; for (const o of them.values()) if (o.foe && !o.gone) low = Math.min(low, dist(o)); if (low < 7 && now() - heart > 380 + low * 90) { heart = now(); sfx('heart'); buzz('light'); } }
  }
  const portrait = (kind, color) => { const e = h('div.hw-pic', { cls: kind, style: { '--pc': color || '#fff' } }, h('img', { src: `/img/hollow-p-${kind}.webp`, alt: '' })); return e; };
  function role() {
    const r = seat < 0 ? null : g.role, [title, text, pic] = ROLE[r] || ['Watching', 'You watch this night. Sit down in the next one.', 'ghost'], hunt = g.opts.hunt, pack = r === 'hollow' ? g.roles.map((x, s) => (x === 'hollow' && s !== seat ? s : -1)).filter((s) => s >= 0) : [];
    veil.className = `hw-over role ${r === 'hollow' ? 'foe' : ''}`; const count = g.opts.hunt ? 0 : (g.n >= 9 ? 2 : 1) + (g.opts.more && g.n >= 7 ? 1 : 0);
    fill(veil, h('div.hw-small', null, 'You are'), h('h1', null, title), portrait(pic, mine()), h('p', null, hunt ? (r === 'hollow' ? 'Catch the guests. Everybody you catch hunts with you.' : 'Run, hide, slam doors. Whoever is caught hunts too. Last until dawn.') : text), pack.length ? h('div.hw-pack', null, h('span', null, 'With you'), pack.map((s) => h('div', null, ava(v.seats[s], 34), h('b', null, v.seats[s].name)))) : count ? h('div.hw-small', null, `${count === 1 ? 'One of you is' : `${count} of you are`} Hollow`) : '');
  }

  // ---------------------------------------------------------------- the meeting
  let pickOf = null, drawn = '', field = null, talkBox = null, talked = -1;
  function meeting() {
    const m = g.meet || {}, vote = g.phase === 'vote', can = vote && seat >= 0 && !g.dead && g.mine == null, n = v.seats.length;
    if (!field) {
      field = h('input', { placeholder: g.dead ? 'Talk to the other ghosts' : 'Say something', maxlength: 200, enterkeyhint: 'send', autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter') speak(); } }); talkBox = h('div.hm-talk'); talked = -1;
    }
    const speak = (t) => { const s = (t || field.value).trim(); if (s) { ctx.send({ t: 'chat', text: s }); if (!t) field.value = ''; } };
    const key = JSON.stringify([g.phase, g.voted, g.mine, pickOf, g.dead, v.seats.map((s) => s.left)]);
    if (key !== drawn) {
      drawn = key; const total = vote ? (v.time || 45) * 1000 : 11000, kept = talkBox.scrollTop, focus = document.activeElement === field;
      const title = m.body != null ? [h('b', null, `${name(m.by)} found ${name(m.body) === 'You' ? 'your body' : name(m.body)}`), h('span', null, `${m.room}, taken about ${m.ago} ${m.ago === 1 ? 'second' : 'seconds'} ago`)] : [h('b', null, `${name(m.by)} rang the bell`), h('span', null, m.gone?.length ? 'Look who is missing' : 'Everybody is here')];
      veil.className = `hw-over meet${n > 8 ? ' many' : ''}`;
      fill(veil, h('div.hm-head', null, h('div.grow', null, title), h('div.hm-clock', { cls: vote ? 'vote' : '' }, h('b', { 'data-t': '' }, Math.ceil(left(g.left) / 1000)), h('span', null, vote ? 'Vote' : 'Talk'))), h('div.hm-line', null, h('i', { 'data-of': total })),
        h('div.hm-grid', null, v.seats.map((p, s) => { const out = !g.alive[s]; return h('button.hm-p', { cls: `${out ? 'out' : ''} ${pickOf === s ? 'on' : ''} ${g.mine === s ? 'my' : ''}`, style: { '--pc': PC[s] }, disabled: out || !can, onclick: () => { pickOf = pickOf === s ? null : s; buzz('tick'); meeting(); } }, ava(p, n > 8 ? 34 : 40), h('div.grow', null, h('b.cut', null, s === seat ? 'You' : p.name), h('span', null, out ? (m.gone?.includes(s) ? 'Taken tonight' : 'Gone') : g.roles[s] === 'hollow' ? 'Hollow' : g.voted[s] ? 'Voted' : vote ? 'Thinking' : 'Here')), g.voted[s] && !out && icon('check')); })),
        talkBox, seat >= 0 && !g.dead && h('div.hm-chips', null, ['Where was it?', `I was in the ${ROOMS[Math.floor(Math.random() * ROOMS.length)].name}`, pickOf != null && pickOf !== seat ? `It is ${v.seats[pickOf].name}` : 'I did not see anything', 'Skip this one'].map((t, i) => h('button', { onclick: () => speak(i === 1 ? `I was in the ${me.last || 'Lobby'}` : t) }, i === 1 ? `I was in the ${me.last || 'Lobby'}` : t))),
        seat >= 0 && h('div.hm-say', null, field, h('button.icon', { 'aria-label': 'Send', onclick: () => speak() }, icon('send'))),
        h('div.hm-foot', null, seat < 0 || g.dead ? h('p', null, g.dead ? 'Ghosts can not vote, but they can talk to each other' : 'You are watching') : !vote ? h('p', null, 'Talk first, the vote comes in a moment') : g.mine != null ? h('p', null, g.mine < 0 ? 'You skipped' : `You voted for ${name(g.mine)}`) : [h('button.btn', { onclick: () => act({ a: 'vote', to: -1 }) }, 'Skip'), h('button.btn.red', { disabled: pickOf == null, onclick: () => act({ a: 'vote', to: pickOf }) }, pickOf == null ? 'Tap a name' : `Vote ${name(pickOf) === 'You' ? 'yourself' : name(pickOf)}`)]));
      talkBox.scrollTop = kept; if (focus) field.focus();
    }
    if (g.talk.length !== talked) { talked = g.talk.length; fill(talkBox, g.talk.length ? g.talk.map((t) => h('div.hm-t', { cls: `${t.ghost ? 'gh' : ''} ${t.s === seat ? 'my' : ''}`, style: { '--pc': PC[t.s] } }, h('b', null, t.s === seat ? 'You' : v.seats[t.s]?.name), h('span', null, t.text))) : h('p', null, 'Who was where? Write it here, or talk in your voice chat')); talkBox.scrollTop = 1e6; }
  }
  function verdict() {
    const o = g.out, s = o.s, votes = g.votes || [], who = (x) => votes.map((q, i) => (q === x ? i : -1)).filter((i) => i >= 0);
    veil.className = `hw-over out${o.hollow ? ' foe' : ''}`; const rows = [...new Set(votes.filter((x) => x != null))].sort((a, b) => who(b).length - who(a).length);
    fill(veil, s >= 0 ? portrait(o.hollow ? 'hollow' : 'guest', PC[s]) : h('div.hw-none', null, icon('skip')), h('h1', null, s < 0 ? (o.tie ? 'It is a tie' : 'Nobody goes') : `${name(s)} ${s === seat ? 'are' : 'is'} out`), h('p', null, s < 0 ? 'The night goes on' : o.hollow == null ? 'Nobody knows if it was right' : o.hollow ? 'There was a ghost inside' : 'That was a real guest'), o.left != null && h('div.hw-small', null, o.left === 0 ? 'No Hollow is left' : `${o.left} Hollow ${o.left === 1 ? 'is' : 'are'} still here`),
      h('div.hw-votes', null, rows.map((x) => h('div', null, h('b.cut', null, x < 0 ? 'Skip' : name(x)), h('span', null, who(x).map((i) => ava(v.seats[i], 24)))))));
  }
  async function taken(e) { // the last thing one sees
    shake = 700; flash = 500; veil.className = 'hw-over taken'; fill(veil, portrait('hollow'), h('h1', null, 'Taken'), h('p', null, `${v.seats[e.s].name} is Hollow. You are a ghost now: walk through walls, finish your work, and knock to warn the others.`)); await wait(3600); if (veil.classList.contains('taken')) { veil.className = 'hw-over'; fill(veil); }
  }

  // ---------------------------------------------------------------- news from the server
  function render(x) {
    const was = g; v = x; g = x.g; if (seat >= 0 && g.phase === 'roam') me.last = roomName(me.x, me.y);
    shut = g.shut.length ? new Set(g.shut.flatMap((i) => { const d = DOORS[i], o = []; for (let a = 0; a < d.w; a++) for (let b = 0; b < d.h; b++) o.push((d.y + b) * W + d.x + a); return o; })) : null;
    if (g.phase !== was.phase || x === first) { if (g.phase !== 'roam' && g.phase !== 'hide') { card?.shut(); shutMap(); vx = vy = 0; touch = null; knob.hidden = true; } drawn = ''; if (g.phase === 'meet') { pickOf = null; field = null; } }
    root.classList.toggle('dead', g.dead); jobs(); shown = '';
    if (g.phase === 'role') { if (!veil.classList.contains('role')) role(); } else if (g.phase === 'meet' || g.phase === 'vote') meeting(); else if (g.phase === 'out') { if (was.phase !== 'out' || !veil.classList.contains('out')) verdict(); } else if (!veil.classList.contains('taken')) { veil.className = 'hw-over'; if (veil.firstChild) fill(veil); field = null; }
    for (const e of x.ev) news(e);
    if (x === first && g.phase === 'roam' && seat >= 0) say('Put your thumb down and drag to walk', 4000, 'walk');
  }
  function news(e) {
    const it = e.e, foe = g.role === 'hollow';
    if (it === 'start') sfx('night');
    else if (it === 'roam') { sfx('roam'); if (seat >= 0) say(g.opts.hunt ? (foe ? 'Catch them' : 'They are coming') : g.dead ? 'Finish your work, ghosts count too' : foe ? 'Get somebody alone, then take them' : 'Put your thumb down and drag to walk. Follow the yellow arrow', 5200, 'walk'); }
    else if (it === 'hide') { sfx('roam'); if (seat >= 0 && !foe) say('Drag your thumb to walk. Hide', 5000, 'walk'); }
    else if (it === 'take') { if (e.to === seat) { sfx('take'); buzz('error'); card?.shut(); shutMap(); taken(e); } else if (e.s === seat) { sfx('take'); buzz('heavy'); flash = 260; say(`${v.seats[e.to].name} is taken. Walk away`); } else { sfx('take'); buzz('error'); flash = 300; shake = 400; say(`${v.seats[e.s].name} took ${v.seats[e.to].name}. Report it`, 5000, 'bad'); } }
    else if (it === 'turn') { sfx(e.to === seat || e.s === seat ? 'take' : 'curse'); if (e.to === seat) { flash = 500; shake = 500; buzz('error'); card?.shut(); say('You are Hollow now. Hunt with them', 4000, 'bad'); } else say(`${v.seats[e.to].name} is caught`, 2200, 'bad'); }
    else if (it === 'meet') { sfx(e.body != null ? 'body' : 'bell'); buzz('warning'); flash = 200; }
    else if (it === 'vote') { sfx('turn'); buzz('light'); } else if (it === 'voted') sfx('relay'); else if (it === 'talk') sfx('say');
    else if (it === 'out') { sfx(e.hollow ? 'win' : 'door'); buzz('medium'); }
    else if (it === 'job') { sfx('item'); if (g.jobs.every((j) => j.ok)) say('All your work is done', 3000); else say('Done', 1200); }
    else if (it === 'dark') { sfx('curse'); buzz('warning'); } else if (it === 'cold') { sfx('curse'); buzz('error'); } else if (it === 'lit' || it === 'warm') { sfx('ladder'); say(it === 'lit' ? 'The light is back' : 'It is warm again'); } else if (it === 'valve') sfx('valve');
    else if (it === 'doors') { sfx('door'); if (foe || roomName(me.x, me.y) === ROOMS[e.room].name) say(`${ROOMS[e.room].name} is locked`); } else if (it === 'slam') { if (dist({ x: DOORS[e.i].x + 1, y: DOORS[e.i].y + 1 }) < 8) sfx('door'); }
    else if (it === 'knock') { sfx('knock'); buzz('heavy'); shake = 260; say(`Somebody knocked in the ${ROOMS[e.room].name}. Is it a ghost?`, 4200); }
    else if (it === 'glass') sfx('glass'); else if (it === 'end') { card?.shut(); shutMap(); }
  }
  requestAnimationFrame(frame); setTimeout(second, 0);
  return { live: true, render, snap, play: async () => {} };
}

export { headline, why, score } from './hollowtext.js';
