// The Ludo board.
import { h, fill, ava, svg, sfx, buzz, wait, timer } from './ui.js';
import { dice, mini } from './dice.js';
import { boardFor } from './ludomap.js';

// Riso inks on paper, one for each player, and one dark for the lines.
const HUE = ['#ff3d2e', '#00a77f', '#ffb400', '#2447e8', '#8f45d6', '#ff86b8', '#35b9e6', '#8a5a34', '#ff7a14', '#a2cf1d', '#8c1540', '#9097a8'], DEEP = ['#c21a12', '#006b55', '#dd8300', '#1428a8', '#61219f', '#e04f8c', '#0f86b3', '#5c3617', '#cf5200', '#6f960a', '#5a0a27', '#636a7c'], INK = '#14122a', PAPER = '#f1e9d6';
export const NAMES = ['Red', 'Green', 'Yellow', 'Blue', 'Violet', 'Pink', 'Sky blue', 'Brown', 'Orange', 'Lime', 'Maroon', 'Grey'];
const SPOTS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
const colorOf = (g, s) => (g.n === 2 ? s * 2 : s);

// The board for n players, turned so that the yard of colour me is at the bottom. Places are squares, counted from the top left.
function mapFor(n, me) {
  const B = boardFor(n), k = B.arms % 4 ? (B.yard[me][1] + B.yard[me][3] / 2 < B.H / 2 ? 2 : 0) : 3 - Math.floor(me / (B.arms / 4)); // quarter turns, a long board only turns half
  const turn = ([x, y]) => { let w = B.W, h = B.H; for (let i = 0; i < k; i++) { [x, y] = [h - 1 - y, x]; [w, h] = [h, w]; } return [x, y]; };
  const W = k % 2 ? B.H : B.W, H = k % 2 ? B.W : B.H;
  const yards = B.yard.map(([x, y, w, h]) => { const p = turn([x, y]), q = turn([x + w - 1, y + h - 1]); return { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), w: Math.abs(p[0] - q[0]) + 1, h: Math.abs(p[1] - q[1]) + 1 }; });
  for (const a of yards) { // the white field in a yard: a circle, or longer in a narrow yard
    const s = Math.min(a.w, a.h), r = s * (s === 6 ? 0.387 : 0.42), gap = s === 6 ? 0.9 : s === 5 ? 0.86 : s === 4 ? 0.8 : a.w === a.h ? 0.68 : 0.55;
    a.dot = s === 6 ? 0.52 : a.w === 3 && a.h === 3 ? 0.37 : 0.44; a.face = s === 6 ? 1.12 : a.w === 3 && a.h === 3 ? 0.72 : 0.9;
    Object.assign(a, { cx: a.x + a.w / 2, cy: a.y + a.h / 2, rx: r + (a.w - s) / 2, ry: r + (a.h - s) / 2, r: a.w === 3 && a.h === 3 ? 0.95 : r, gx: a.w > s ? 1.02 : gap, gy: a.h > s ? 1.02 : gap });
  }
  // Where tokens that are home stand: from eight arms on every colour has a way with four places, up to the disc in the middle.
  const C = [(B.W - 1) / 2, (B.H - 1) / 2], disc = { 6: 1.2, 8: 2.1, 10: 1.7, 12: 3 }[B.arms] || 0;
  const ends = B.goal.map(([a, b, stand, , tip]) => {
    if (B.arms === 4) return Array(4).fill(stand);
    if (B.arms === 6) return Array(4).fill([(a[0] + b[0] + tip[0]) / 3, (a[1] + b[1] + tip[1]) / 3]);
    const from = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = Math.hypot(from[0] - C[0], from[1] - C[1]), ux = (from[0] - C[0]) / L, uy = (from[1] - C[1]) / L, side = 3 * Math.abs(a[0] === b[0] ? ux : uy); // how wide the way is at its start
    const near = Math.max(disc + 0.62, (0.8 * L) / side), gap = Math.min(1.1, (L - 0.55 - near) / 3), put = (d, t) => [C[0] + ux * d - uy * t, C[1] + uy * d + ux * t];
    return gap < 0.8 ? [put(disc + 0.75, -0.41), put(disc + 0.75, 0.41), put(disc + 1.75, -0.5), put(disc + 1.75, 0.5)] : [0, 1, 2, 3].map((i) => put(near + i * gap, 0)); // a short way has them two by two
  });
  const at = (c, p, i) => {
    if (p < 0) { const a = yards[c], [u, v] = SPOTS[i]; return [a.cx - 0.5 + u * a.gx, a.cy - 0.5 + v * a.gy]; }
    const T = B.track.length;
    return turn(p < T ? B.track[(p + B.start[c]) % T] : p < B.home ? B.lane[c][p - T] : ends[c][i]);
  };
  return { W, H, k, at, yard: (c) => [yards[c].cx - 0.5, yards[c].cy - 0.5], face: (c) => yards[c].face, svg: draw(B, turn, yards, W, H, ends, disc) };
}

function draw(B, turn, yards, W, H, ends, disc) {
  const line = `stroke="${INK}" stroke-width=".045"`, pt = (p) => turn(p).map((v) => v + 0.5).join(' ');
  const cell = (p, fill) => { const [x, y] = turn(p); return `<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}" ${line}/>`; };
  // The dots get bigger towards one corner, like a print seen up close.
  const dots = ({ x, y, w, h }, c) => { let d = ''; const I = Math.round(w / 0.3), J = Math.round(h / 0.3); for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) { const r = 0.205 * ((i + j) / (I + J - 2)) ** 1.3; if (r > 0.035) d += `<circle cx="${(x + (i + 0.5) * (w / I)).toFixed(2)}" cy="${(y + (j + 0.5) * (h / J)).toFixed(2)}" r="${r.toFixed(3)}"/>`; } return `<g fill="${DEEP[c]}">${d}</g>`; };
  const field = (a, off, fill, more = '') => `<rect x="${a.cx - a.rx + off}" y="${a.cy - a.ry + off}" width="${a.rx * 2}" height="${a.ry * 2}" rx="${a.r}" fill="${fill}" ${more}/>`;
  let o = `<rect width="${W}" height="${H}" fill="${PAPER}"/>`;
  yards.forEach((a, c) => {
    const box = `<rect x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}"`;
    o += `${box} fill="${HUE[c]}"/>${dots(a, c)}${box} fill="none" ${line}/>${field(a, 0.13, INK)}${field(a, 0, PAPER, line)}`;
    for (const [u, v] of SPOTS) o += `<circle cx="${a.cx + u * a.gx}" cy="${a.cy + v * a.gy + 0.06}" r="${a.dot}" fill="${HUE[c]}" fill-opacity=".22" stroke="${HUE[c]}" stroke-width=".07"/>`;
  });
  B.track.forEach((p, i) => {
    const c = B.start.indexOf(i), [x, y] = turn(p);
    o += cell(p, c < 0 ? PAPER : HUE[c]);
    if (B.safe.includes(i)) o += star(x + 0.5, y + 0.5, 0.4, c < 0 ? INK : PAPER);
  });
  const X = W / 2, Y = H / 2, f = (v) => v.toFixed(3);
  if (disc) { // the floor around the middle, its dots get bigger towards the disc
    const [p, q] = [turn([B.a - 0.5, B.a - 0.5]), turn([B.W - B.a - 0.5, B.H - B.a - 0.5])].map((v) => v.map((n) => n + 0.5)), x = Math.min(p[0], q[0]), y = Math.min(p[1], q[1]), w = Math.abs(p[0] - q[0]), h = Math.abs(p[1] - q[1]), far = Math.hypot(w, h) / 2;
    o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PAPER}"/><g fill="${INK}" fill-opacity=".6">`;
    for (let u = 0.17; u < w; u += 1 / 3) for (let v = 0.17; v < h; v += 1 / 3) { const r = 0.17 * Math.max(0, 1 - (Math.hypot(x + u - X, y + v - Y) - disc) / (far - disc)) ** 1.5; if (r > 0.03) o += `<circle cx="${f(x + u)}" cy="${f(y + v)}" r="${f(r)}"/>`; }
    o += '</g>';
  }
  B.goal.forEach(([a, b, , , tip, last], c) => {
    for (const p of B.lane[c]) o += cell(p, HUE[c]);
    o += `<path d="M${pt(a)}L${pt(b)}L${B.arms === 6 ? pt(tip) : `${X} ${Y}`}z" fill="${HUE[c]}" ${line} stroke-linejoin="round"/>`;
    if (!disc) return;
    // An arrow on the square where this colour turns in.
    const [x, y] = turn(last), [u, v] = turn(B.lane[c][0]), dx = u - x, dy = v - y;
    o += `<path d="M${x + 0.5 + dx * 0.32} ${y + 0.5 + dy * 0.32}L${x + 0.5 - dx * 0.24 + dy * 0.32} ${y + 0.5 - dy * 0.24 - dx * 0.32}L${x + 0.5 - dx * 0.24 - dy * 0.32} ${y + 0.5 - dy * 0.24 + dx * 0.32}z" fill="${HUE[c]}" ${line} stroke-linejoin="round"/>`;
    if (B.arms > 6) for (const e of ends[c]) { const [ex, ey] = turn(e); o += `<circle cx="${f(ex + 0.5)}" cy="${f(ey + 0.56)}" r=".36" fill="${PAPER}" stroke="${DEEP[c]}" stroke-width=".07"/>`; }
  });
  if (disc) {
    o += `<circle cx="${X + 0.12}" cy="${Y + 0.14}" r="${disc}" fill="${INK}"/><circle cx="${X}" cy="${Y}" r="${disc}" fill="${INK}"/>`;
    // A ring with a piece for every colour, each at the end of its own way.
    const way = B.goal.map(([a, b], c) => { const [x, y] = turn(B.arms === 6 ? ends[c][0] : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); return [Math.atan2(y + 0.5 - Y, x + 0.5 - X), c]; }).sort((p, q) => p[0] - q[0]);
    const R = disc * 0.89, wide = (disc * 0.16).toFixed(3), on = (g) => `${f(X + Math.cos(g) * R)} ${f(Y + Math.sin(g) * R)}`;
    way.forEach(([g, c], i) => { const n = way.length; if (n === 6) g = ((i + 0.5) / 3 - 1) * Math.PI; const before = n === 6 ? g - Math.PI / 3 : i ? way[i - 1][0] : way[n - 1][0] - 2 * Math.PI, after = n === 6 ? g + Math.PI / 3 : i < n - 1 ? way[i + 1][0] : way[0][0] + 2 * Math.PI; o += `<path d="M${on((before + g) / 2 + 0.05)}A${R} ${R} 0 0 1 ${on((g + after) / 2 - 0.05)}" fill="none" stroke="${HUE[c]}" stroke-width="${wide}"/>`; });
    o += `${star(X, Y - disc * 0.28, disc * 0.4, PAPER)}<text x="${X}" y="${f(Y + disc * 0.5)}" text-anchor="middle" font-size="${f(disc * 0.35)}" font-family="Gasoek,sans-serif" fill="${PAPER}">Home</text>`;
  }
  return o;
}
const star = (x, y, r, fill) => `<path fill="${fill}" d="${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4 - Math.PI / 2, q = i % 2 ? r * 0.3 : r; return `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(3)} ${(y + Math.sin(a) * q).toFixed(3)}`; }).join('')}z"/>`;
const pawn = (c) => h('img', { src: `/img/pawn${c}.webp`, alt: '', draggable: 'false' });

export function mount(ctx, first) {
  const me = Math.max(0, first.you), n = first.g.n, map = mapFor(n, colorOf(first.g, me)), END = first.g.home ?? 57;
  const board = h('div.board', { cls: n > 4 ? 'big' : '' }, svg(map.svg, `0 0 ${map.W} ${map.H}`)), many = n > 8 ? 'many most' : n > 4 ? 'many' : '', up = h('div.side', { cls: many }), low = h('div.side', { cls: many }), stage = h('div.stage', null, board), info = h('div.grow', { role: 'status' }), info2 = h('div.grow.dim.small');
  board.firstChild.setAttribute('class', 'bd');
  const die = dice(() => { if (v.g.turn === v.you && v.g.phase === 'roll' && ctx.free()) { buzz('medium'); ctx.act({ a: 'roll' }); } });
  ctx.root.append(up, stage, low, h('div.dock', null, info, die.el, info2));
  let v = first, U = 24;
  const last = []; // what everybody rolled last
  const toks = first.g.pos.map((row, s) => row.map((_, i) => { const el = h('div.tok', { 'data-t': `${s}.${i}`, onclick: () => tap(s, i) }, pawn(colorOf(first.g, s))); board.append(el); return el; }));
  const faces = first.seats.map((p, s) => { const el = h('div.yd', { style: { '--pc': HUE[colorOf(first.g, s)] } }, ava(p)); board.append(el); return el; });
  const xy = (s, p, i) => map.at(colorOf(v.g, s), p, i);

  new ResizeObserver(() => {
    const fit = Math.min((stage.clientWidth - (n > 4 ? 14 : 18)) / map.W, (stage.clientHeight - (n > 4 ? 14 : 22)) / map.H), u = n > 4 ? Math.floor(fit * 2) / 2 : Math.floor(fit);
    if (u <= 0) return;
    U = u; board.style.width = `${u * map.W}px`; board.style.height = `${u * map.H}px`; board.style.setProperty('--u', `${U}px`);
    faces.forEach((el, s) => { const [x, y] = map.yard(colorOf(v.g, s)); const z = map.face(colorOf(v.g, s)), o = (1 - z) / 2; el.style.width = el.style.height = `${z * U}px`; el.style.transform = `translate(${(x + o) * U}px,${(y + o) * U}px)`; });
    lay(v.g);
  }).observe(stage);

  const put = (el, x, y, sc = 1) => { el.style.transform = `translate(${x * U}px,${y * U}px) scale(${sc})`; };
  function lay(g) { // tokens sharing a square stand next to each other
    const at = new Map();
    g.pos.forEach((row, s) => row.forEach((p, i) => { const c = xy(s, p, i), key = c.join(); if (!at.has(key)) at.set(key, []); at.get(key).push([s, i, c]); }));
    for (const list of at.values()) list.forEach(([s, i, [x, y]], n) => {
      const many = list.length, r = many > 1 ? 0.27 : 0, a = (n / many) * Math.PI * 2 + 0.7;
      put(toks[s][i], x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, many > 1 ? 0.72 : g.n > 6 && g.pos[s][i] === END ? 0.8 : 1);
      toks[s][i].style.zIndex = 3 + Math.round(y + Math.sin(a) * r);
    });
  }
  function tap(s, i) { if (v.g.turn === v.you && v.g.phase === 'move' && s === v.g.hand && v.g.can.includes(i) && ctx.free()) { buzz(); ctx.act({ a: 'move', i }); } }

  // Many players: small panels, in the order of the yards around the board.
  const seats = first.g.pos.map((_, s) => [s, map.yard(colorOf(first.g, s))]).sort((a, b) => a[1][1] - b[1][1] || a[1][0] - b[1][0]), cutAt = Math.floor(n / 2);
  const line = (l) => l.sort((a, b) => a[1][0] - b[1][0]).map((q) => q[0]), rows = [seats.slice(0, cutAt), seats.slice(cutAt)].map((l) => (n > 8 ? [...line(l.slice(0, 3)), ...line(l.slice(3))] : line(l)));
  function panel(x, s, right) {
    if (s == null) return h('div.pl');
    const p = x.seats[s], g = x.g, c = colorOf(g, s), on = x.phase === 'play' && g.turn === s, a = ava(p, n > 8 ? 26 : n > 6 ? 24 : n > 4 ? 30 : 42, 'ring'), home = g.pos[s].filter((q) => q === END).length;
    a.style.setProperty('--ring', PAPER); a.dataset.seat = s;
    if (on && x.total) timer(a, x.ends - (performance.now() - x.at), x.total);
    return h('div.pl', { cls: `${right ? 'r' : ''} ${on ? 'on' : ''}`, style: { '--pc': HUE[c], '--pt': [2, 5, 6, 8, 9, 11].includes(c) ? INK : '#fff' } }, a, h('div.in2', null, h('div.nm.cut', null, s === x.you && n > 4 ? 'You' : p.name), h('div.sub', null, g.pos[s].length < 2 ? way(g, s) : `${g.opts.team ? `${s % 2 ? 'B' : 'A'} · ` : ''}${home}/${need(g, s)}${g.opts.team || n > 8 ? '' : ' in'}`)), mini(last[s]));
  }
  function render(x) {
    v = x; const g = x.g, by = {};
    g.pos.forEach((_, s) => { by[(colorOf(g, s) + map.k) % 4] = s; }); // 0 top left, 1 top right, 2 bottom right, 3 bottom left
    if (n > 4) [up, low].forEach((el, i) => fill(el, rows[i].map((s) => panel(x, s)))); else { fill(up, panel(x, by[0]), panel(x, by[1], true)); fill(low, panel(x, by[3]), panel(x, by[2], true)); }
    const live = x.phase === 'play', mine = live && g.turn === x.you, move = mine && g.phase === 'move';
    toks.forEach((row, s) => row.forEach((el, i) => el.classList.toggle('can', move && s === g.hand && g.can.includes(i) && !(g.can.length > 1 && new Set(g.can.map((j) => g.pos[s][j])).size === 1))));
    die.set(mine && g.phase === 'roll', HUE[colorOf(g, g.turn)]); die.face(g.die);
    fill(info, h('b', null, !live ? '' : mine ? (g.phase === 'roll' ? 'Roll the dice' : g.hand !== x.you ? 'Move your partner' : 'Pick a token') : `${x.seats[g.turn].name}`), !mine && live ? h('div.small.dim', null, 'is playing') : '');
    info2.textContent = x.you < 0 ? '' : g.opts.hunt && !g.hits[x.you] ? 'Capture one to go home' : `You are ${NAMES[colorOf(g, x.you)].toLowerCase()}`;
    if (live && g.left != null && (n > 4 || g.left < 15 * 60e3)) info2.append(h('div.small', null, `${Math.ceil(g.left / 60e3)} min left`));
    lay(g);
  }

  async function walk(el, from, steps, s, i, ms) {
    el.style.zIndex = 20;
    for (const p of steps) {
      const [a, b] = xy(s, from, i), [x, y] = xy(s, p, i);
      sfx(from < 0 ? 'out' : 'step');
      el.animate([{ transform: `translate(${a * U}px,${b * U}px)` }, { transform: `translate(${((a + x) / 2) * U}px,${((b + y) / 2 - 0.42) * U}px) scale(1.12)`, offset: 0.5 }, { transform: `translate(${x * U}px,${y * U}px)` }], { duration: ms, easing: 'linear' });
      put(el, x, y); from = p;
      await wait(ms);
    }
  }
  async function play(x) {
    const who = (s) => (s === x.you ? 'You' : x.seats[s].name);
    die.set(false, HUE[colorOf(x.g, x.ev.find((e) => e.e === 'roll')?.s ?? x.g.turn)]);
    toks.flat().forEach((t) => t.classList.remove('can'));
    for (const e of x.ev) {
      if (e.e === 'roll') { await die.roll(e.v); last[e.s] = e.v; }
      else if (e.e === 'three') { ctx.note('Three sixes, turn lost'); sfx('bad'); await wait(650); }
      else if (e.e === 'none') await wait(300);
      else if (e.e === 'time') { ctx.note('Time is up'); sfx('bad'); await wait(900); }
      else if (e.e === 'move') await walk(toks[e.s][e.i], e.from, e.steps, e.s, e.i, e.steps.length > 1 ? 140 : 190);
      else if (e.e === 'hit') {
        const el = toks[e.s][e.i], [a, b] = xy(e.s, e.from, e.i), [c, d] = xy(e.s, -1, e.i);
        sfx('hit'); buzz('heavy'); ctx.note(e.s === x.you ? 'You got captured' : `${who(e.by)} captured ${x.seats[e.s].name}`);
        el.style.zIndex = 21; put(el, c, d);
        await el.animate([{ transform: `translate(${a * U}px,${b * U}px)` }, { transform: `translate(${((a + c) / 2) * U}px,${((b + d) / 2 - 1.5) * U}px) scale(1.5) rotate(200deg)` }, { transform: `translate(${c * U}px,${d * U}px) rotate(360deg)` }], { duration: 520, easing: 'ease-in-out' }).finished;
      } else if (e.e === 'home') { // a little pop in the finish
        sfx('ladder'); buzz('success');
        toks[e.s][e.i].firstChild.animate([{ transform: 'none' }, { transform: 'translateY(-30%) scale(1.7)', offset: 0.45 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
        await wait(350);
      } else if (e.e === 'out') { ctx.note(`${who(e.s)} finished`); await wait(400); }
    }
  }
  return { render, play };
}
const need = (g, s) => Math.min(g.opts.short ? 2 : 4, g.pos[s].length);
// One token each: how far it has come.
const way = (g, s) => (g.pos[s][0] === g.home ? 'Home' : `${Math.floor((Math.max(0, g.pos[s][0]) / g.home) * 100)}%`);
export const score = (g, s) => (g.pos[s].length < 2 ? (g.pos[s][0] === g.home ? 'Home' : `${way(g, s)} of the way`) : `${g.pos[s].filter((p) => p === (g.home ?? 57)).length} of ${need(g, s)} home`);
