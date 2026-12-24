// The Ludo board.
import { h, fill, ava, svg, sfx, buzz, wait, timer } from './ui.js';
import { dice, mini } from './dice.js';

// Riso inks on paper, one for each player, and one dark for the lines.
const HUE = ['#ff3d2e', '#00a77f', '#ffb400', '#2447e8', '#8f45d6', '#ff86b8', '#35b9e6', '#8a5a34'], DEEP = ['#c21a12', '#006b55', '#dd8300', '#1428a8', '#61219f', '#e04f8c', '#0f86b3', '#5c3617'], INK = '#14122a', PAPER = '#f1e9d6';
export const NAMES = ['Red', 'Green', 'Yellow', 'Blue', 'Violet', 'Pink', 'Sky blue', 'Brown'];
// The 52 squares from red's start, clockwise.
const TRACK = [[1, 6], [2, 6], [3, 6], [4, 6], [5, 6], [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0], [7, 0], [8, 0]];
for (let q = 1; q < 4; q++) for (let i = 0; i < 13; i++) { const [x, y] = TRACK[(q - 1) * 13 + i]; TRACK.push([14 - y, x]); }
const turn = ([x, y], k) => { for (let i = 0; i < k; i++) [x, y] = [14 - y, x]; return [x, y]; };
const SAFE = [0, 8, 13, 21, 26, 34, 39, 47], YARD = [[1.6, 1.6], [3.4, 1.6], [1.6, 3.4], [3.4, 3.4]];
const colorOf = (g, s) => (g.n === 2 ? s * 2 : s);

// The square board, turned by k quarters: how wide it is, where a token stands and where its yard is.
const square = (k) => ({ size: 15, svg: draw(k), at: (c, p, i) => turn(place(c, p, i), k), yard: (c) => turn([2.5, 2.5], (c + k) % 4) });

// Five to eight players: a round board with an arm for each of them, their own yard at the bottom.
function round(arms, me) {
  const rows = [5, 4, 3, 3][arms - 5], side = 2 * rows + 1, track = arms * side, step = (2 * Math.PI) / arms, half = step / 2, safe = Math.max(3, 2 * rows - 4);
  const flat = 1.5 / Math.tan(half), tip = 1.5 / Math.sin(half), R = [7.9, 7.7, 7.7, 8.4][arms - 5], r = (R - 0.22 - tip) / (1 + 1 / Math.sin(half)), D = tip + r / Math.sin(half), W = 2 * R + 0.2, C = W / 2;
  const dir = (c) => Math.PI / 2 - half + (c - me) * step, to = (a, d, t = 0) => [C + Math.cos(a) * d - Math.sin(a) * t, C + Math.sin(a) * d + Math.cos(a) * t];
  const out = (j) => flat + rows - 0.5 - j; // the middle of row j, 0 is the outer end of an arm
  const spot = (n) => { const c = Math.floor(n / side), i = n % side; return i < rows - 1 ? [c, 1, i + 1] : i < 2 * rows - 1 ? [c + 1, -1, 2 * rows - 2 - i] : [c + 1, i === 2 * rows - 1 ? 0 : 1, 0]; };
  const yard = (c) => to(dir(c) + half, D), f = (n) => n.toFixed(3), pt = (q) => q.map(f).join(' ');
  const at = (c, p, i) => {
    let q;
    if (p < 0) { const [x, y] = yard(c); q = [x, y + r * 0.42]; }
    else if (p < track) { const [b, t, j] = spot((p + side * c) % track); q = to(dir(b), out(j), t); }
    else q = p < track + rows - 1 ? to(dir(c), out(p - track + 1)) : to(dir(c), flat * 0.66);
    return [q[0] - 0.5, q[1] - 0.5];
  };
  const line = `stroke="${INK}" stroke-width=".05"`;
  const cell = (b, t, j, fill) => { const [x, y] = to(dir(b), out(j), t); return `<rect x="${f(x - 0.5)}" y="${f(y - 0.5)}" width="1" height="1" fill="${fill}" ${line} transform="rotate(${f((dir(b) * 180) / Math.PI)} ${pt([x, y])})"/>`; };
  let o = `<circle cx="${C}" cy="${C}" r="${R}" fill="${PAPER}"/>`;
  for (let c = 0; c < arms; c++) {
    const a = dir(c), b = a + step, m = a + half, [x, y] = yard(c), edge = (g) => pt(to(g, R));
    o += `<path d="M${pt([C, C])}L${edge(a)}A${R} ${R} 0 0 1 ${edge(b)}z" fill="${HUE[c]}"/><g fill="${DEEP[c]}">`;
    for (let d = tip + 0.5; d < R - 0.1; d += 0.3) for (let q = -1; q <= 1; q += 0.3 / (d * half)) { const s = 0.17 * ((d - tip) / (R - tip)) ** 1.6; if (s > 0.035) o += `<circle cx="${f(to(m + q * half, d)[0])}" cy="${f(to(m + q * half, d)[1])}" r="${f(s)}"/>`; }
    o += `</g><circle cx="${f(x + 0.12)}" cy="${f(y + 0.12)}" r="${f(r)}" fill="${INK}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${PAPER}" ${line}/>`;
    { const [u, v] = at(c, -1); o += `<circle cx="${f(u + 0.5)}" cy="${f(v + 0.56)}" r=".5" fill="${HUE[c]}" fill-opacity=".22" stroke="${HUE[c]}" stroke-width=".07"/>`; }
  }
  for (let n = 0; n < track; n++) { const [b, t, j] = spot(n), s = n % side, [x, y] = to(dir(b), out(j), t); o += cell(b, t, j, s ? PAPER : HUE[Math.floor(n / side)]); if (s === 0 || s === safe) o += star(x, y, 0.4, s ? INK : PAPER); }
  for (let c = 0; c < arms; c++) {
    for (let j = 1; j < rows; j++) o += cell(c, 0, j, HUE[c]);
    o += `<path d="M${pt([C, C])}L${pt(to(dir(c), flat, -1.5))}L${pt(to(dir(c), flat, 1.5))}z" fill="${HUE[c]}" ${line} stroke-linejoin="round"/>`;
  }
  return { size: W, round: true, svg: `${o}<circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="${INK}" stroke-width=".16"/>`, at, yard: (c) => { const [x, y] = yard(c); return [x - 0.5, y - 0.5 - r * 0.42]; } };
}

// Where a token of colour c stands, before the board is turned towards the viewer.
function place(c, p, i) {
  if (p < 0) return turn(YARD[i], c);
  if (p <= 51) return TRACK[(p + 13 * c) % 52];
  if (p < 57) return turn([p - 51, 7], c);
  return turn([5.95, 7], c);
}

function draw(k) { // k = quarter turns
  const at = (p) => turn(p, k), line = `stroke="${INK}" stroke-width=".045"`;
  const cell = ([x, y], fill) => `<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}" ${line}/>`;
  // The dots get bigger towards one corner, like a print seen up close.
  const dots = (X, Y, c) => { let d = ''; for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { const r = 0.205 * ((i + j) / 38) ** 1.3; if (r > 0.035) d += `<circle cx="${(X + 0.15 + i * 0.3).toFixed(2)}" cy="${(Y + 0.15 + j * 0.3).toFixed(2)}" r="${r.toFixed(3)}"/>`; } return `<g fill="${DEEP[c]}">${d}</g>`; };
  let o = `<rect width="15" height="15" fill="${PAPER}"/>`;
  for (let c = 0; c < 4; c++) {
    const [x, y] = turn([2.5, 2.5], (c + k) % 4), X = x - 2.5, Y = y - 2.5;
    o += `<rect x="${X}" y="${Y}" width="6" height="6" fill="${HUE[c]}"/>${dots(X, Y, c)}<rect x="${X}" y="${Y}" width="6" height="6" fill="none" ${line}/><circle cx="${X + 3.13}" cy="${Y + 3.13}" r="2.32" fill="${INK}"/><circle cx="${X + 3}" cy="${Y + 3}" r="2.32" fill="${PAPER}" ${line}/>`;
    for (const yard of YARD) { const [a, b] = turn(yard, (c + k) % 4); o += `<circle cx="${a + 0.5}" cy="${b + 0.56}" r=".52" fill="${HUE[c]}" fill-opacity=".22" stroke="${HUE[c]}" stroke-width=".07"/>`; }
  }
  TRACK.forEach((p, i) => {
    const [x, y] = at(p), start = i % 13 === 0;
    o += cell([x, y], start ? HUE[i / 13] : PAPER);
    if (SAFE.includes(i)) o += star(x + 0.5, y + 0.5, 0.4, start ? PAPER : INK);
  });
  for (let c = 0; c < 4; c++) {
    for (let p = 52; p < 57; p++) o += cell(turn([p - 51, 7], (c + k) % 4), HUE[c]);
    const [a, b, d] = [[-1.5, -1.5], [-1.5, 1.5], [0, 0]].map(([x, y]) => { const [u, v] = turn([7 + x, 7 + y], (c + k) % 4); return `${u + 0.5} ${v + 0.5}`; });
    o += `<path d="M${a}L${b}L${d}z" fill="${HUE[c]}" ${line} stroke-linejoin="round"/>`;
  }
  return o;
}
const star = (x, y, r, fill) => `<path fill="${fill}" d="${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4 - Math.PI / 2, q = i % 2 ? r * 0.3 : r; return `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(3)} ${(y + Math.sin(a) * q).toFixed(3)}`; }).join('')}z"/>`;
const pawn = (c) => h('img', { src: `/img/pawn${c}.webp`, alt: '', draggable: 'false' });

export function mount(ctx, first) {
  const me = Math.max(0, first.you), n = first.g.n, k = (3 - colorOf(first.g, me) + 4) % 4; // your yard is bottom left
  const map = n > 4 ? round(n, me) : square(k), END = first.g.home ?? 57;
  const board = h('div.board', { cls: n > 4 ? 'round' : '' }, svg(map.svg, `0 0 ${map.size} ${map.size}`)), up = h('div.side', { cls: n > 4 ? 'many' : '' }), low = h('div.side', { cls: n > 4 ? 'many' : '' }), stage = h('div.stage', null, board), info = h('div.grow', { role: 'status' }), info2 = h('div.grow.dim.small');
  board.firstChild.setAttribute('class', 'bd');
  const die = dice(() => { if (v.g.turn === v.you && v.g.phase === 'roll' && ctx.free()) { buzz('medium'); ctx.act({ a: 'roll' }); } });
  ctx.root.append(up, stage, low, h('div.dock', null, info, die.el, info2));
  let v = first, U = 24;
  const last = []; // what everybody rolled last
  const toks = first.g.pos.map((row, s) => row.map((_, i) => { const el = h('div.tok', { 'data-t': `${s}.${i}`, onclick: () => tap(s, i) }, pawn(colorOf(first.g, s))); board.append(el); return el; }));
  const faces = first.seats.map((p, s) => { const el = h('div.yd', { style: { '--pc': HUE[colorOf(first.g, s)] } }, ava(p)); board.append(el); return el; });
  const xy = (s, p, i) => map.at(colorOf(v.g, s), p, i);

  new ResizeObserver(() => {
    const most = Math.min(stage.clientWidth - (map.round ? 6 : 18), stage.clientHeight - (map.round ? 10 : 22)), n = map.round ? most : Math.floor(most / 15) * 15;
    if (n <= 0) return;
    U = n / map.size; board.style.width = board.style.height = `${n}px`; board.style.setProperty('--u', `${U}px`);
    faces.forEach((el, s) => { const [x, y] = map.yard(colorOf(v.g, s)); el.style.transform = `translate(${(x - 0.06) * U}px,${(y - 0.06) * U}px)`; });
    lay(v.g);
  }).observe(stage);

  const put = (el, x, y, sc = 1) => { el.style.transform = `translate(${x * U}px,${y * U}px) scale(${sc})`; };
  function lay(g) { // tokens sharing a square stand next to each other
    const at = new Map();
    g.pos.forEach((row, s) => row.forEach((p, i) => { const c = xy(s, p, i), key = c.join(); if (!at.has(key)) at.set(key, []); at.get(key).push([s, i, c]); }));
    for (const list of at.values()) list.forEach(([s, i, [x, y]], n) => {
      const many = list.length, r = many > 1 ? 0.27 : 0, a = (n / many) * Math.PI * 2 + 0.7;
      put(toks[s][i], x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, many > 1 ? 0.72 : 1);
      toks[s][i].style.zIndex = 3 + Math.round(y + Math.sin(a) * r);
    });
  }
  function tap(s, i) { if (v.g.turn === v.you && v.g.phase === 'move' && s === v.g.hand && v.g.can.includes(i) && ctx.free()) { buzz(); ctx.act({ a: 'move', i }); } }

  // Many players: small panels, in the order of the yards around the board.
  const seats = first.g.pos.map((_, s) => [s, map.yard(colorOf(first.g, s))]).sort((a, b) => a[1][1] - b[1][1] || a[1][0] - b[1][0]), cutAt = Math.floor(n / 2);
  const rows = [seats.slice(0, cutAt), seats.slice(cutAt)].map((l) => l.sort((a, b) => a[1][0] - b[1][0]).map((q) => q[0]));
  function panel(x, s, right) {
    if (s == null) return h('div.pl');
    const p = x.seats[s], g = x.g, c = colorOf(g, s), on = x.phase === 'play' && g.turn === s, a = ava(p, n > 6 ? 24 : n > 4 ? 30 : 42, 'ring'), home = g.pos[s].filter((q) => q === END).length;
    a.style.setProperty('--ring', PAPER); a.dataset.seat = s;
    if (on && x.total) timer(a, x.ends - (performance.now() - x.at), x.total);
    return h('div.pl', { cls: `${right ? 'r' : ''} ${on ? 'on' : ''}`, style: { '--pc': HUE[c], '--pt': c === 2 || c === 5 || c === 6 ? INK : '#fff' } }, a, h('div.in2', null, h('div.nm.cut', null, s === x.you && n > 4 ? 'You' : p.name), h('div.sub', null, n > 4 ? way(g, s) : `${g.opts.team ? `${s % 2 ? 'B' : 'A'} · ` : ''}${home}/${g.pos[s].length}${g.opts.team ? '' : ' in'}`)), mini(last[s]));
  }
  function render(x) {
    v = x; const g = x.g, by = {};
    g.pos.forEach((_, s) => { by[(colorOf(g, s) + k) % 4] = s; }); // 0 top left, 1 top right, 2 bottom right, 3 bottom left
    if (n > 4) [up, low].forEach((el, i) => fill(el, rows[i].map((s) => panel(x, s)))); else { fill(up, panel(x, by[0]), panel(x, by[1], true)); fill(low, panel(x, by[3]), panel(x, by[2], true)); }
    const live = x.phase === 'play', mine = live && g.turn === x.you, move = mine && g.phase === 'move';
    toks.forEach((row, s) => row.forEach((el, i) => el.classList.toggle('can', move && s === g.hand && g.can.includes(i) && !(g.can.length > 1 && new Set(g.can.map((j) => g.pos[s][j])).size === 1))));
    die.set(mine && g.phase === 'roll', HUE[colorOf(g, g.turn)]); die.face(g.die);
    fill(info, h('b', null, !live ? '' : mine ? (g.phase === 'roll' ? 'Roll the dice' : g.hand !== x.you ? 'Move your partner' : 'Pick a token') : `${x.seats[g.turn].name}`), !mine && live ? h('div.small.dim', null, 'is playing') : '');
    info2.textContent = x.you < 0 ? '' : g.opts.hunt && !g.hits[x.you] ? 'Capture one to go home' : `You are ${NAMES[colorOf(g, x.you)].toLowerCase()}`;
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
      else if (e.e === 'move') await walk(toks[e.s][e.i], e.from, e.steps, e.s, e.i, e.steps.length > 1 ? 140 : 190);
      else if (e.e === 'hit') {
        const el = toks[e.s][e.i], [a, b] = xy(e.s, e.from, e.i), [c, d] = xy(e.s, -1, e.i);
        sfx('hit'); buzz('heavy'); ctx.note(e.s === x.you ? 'You got captured' : `${who(e.by)} captured ${x.seats[e.s].name}`);
        el.style.zIndex = 21; put(el, c, d);
        await el.animate([{ transform: `translate(${a * U}px,${b * U}px)` }, { transform: `translate(${((a + c) / 2) * U}px,${((b + d) / 2 - 1.5) * U}px) scale(1.5) rotate(200deg)` }, { transform: `translate(${c * U}px,${d * U}px) rotate(360deg)` }], { duration: 520, easing: 'ease-in-out' }).finished;
      } else if (e.e === 'home') { sfx('ladder'); buzz('success'); await wait(350); } else if (e.e === 'out') { ctx.note(`${who(e.s)} finished`); await wait(400); }
    }
  }
  return { render, play };
}
// One token each: how far it has come.
const way = (g, s) => (g.pos[s][0] === g.home ? 'Home' : `${Math.floor((Math.max(0, g.pos[s][0]) / g.home) * 100)}%`);
export const score = (g, s) => (g.n > 4 ? (g.pos[s][0] === g.home ? 'Home' : `${way(g, s)} of the way`) : `${g.pos[s].filter((p) => p === (g.home ?? 57)).length} of ${g.pos[s].length} home`);
