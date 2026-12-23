// The Ludo board.
import { h, fill, ava, svg, sfx, buzz, wait, timer } from './ui.js';
import { dice, mini } from './dice.js';

const HUE = ['#ff3b55', '#14b76c', '#ffb700', '#2480ff'], DEEP = ['#d3142f', '#07894a', '#ef8f00', '#0c55cf'];
export const NAMES = ['Red', 'Green', 'Yellow', 'Blue'];
// The 52 squares from red's start, clockwise.
const TRACK = [[1, 6], [2, 6], [3, 6], [4, 6], [5, 6], [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0], [7, 0], [8, 0]];
for (let q = 1; q < 4; q++) for (let i = 0; i < 13; i++) { const [x, y] = TRACK[(q - 1) * 13 + i]; TRACK.push([14 - y, x]); }
const turn = ([x, y], k) => { for (let i = 0; i < k; i++) [x, y] = [14 - y, x]; return [x, y]; };
const SAFE = [0, 8, 13, 21, 26, 34, 39, 47], YARD = [[1.6, 1.6], [3.4, 1.6], [1.6, 3.4], [3.4, 3.4]];
const colorOf = (g, s) => (g.n === 2 ? s * 2 : s);

// Where a token of colour c stands, before the board is turned towards the viewer.
function place(c, p, i) {
  if (p < 0) return turn(YARD[i], c);
  if (p <= 51) return TRACK[(p + 13 * c) % 52];
  if (p < 57) return turn([p - 51, 7], c);
  return turn([5.95, 7], c);
}

function draw(k) { // k = quarter turns
  const at = (p) => turn(p, k), box = ([x, y], w, hh, s, r = 0.2) => `<rect x="${x + 0.035}" y="${y + 0.035}" width="${w - 0.07}" height="${hh - 0.07}" rx="${r}" ${s}/>`;
  const cell = ([x, y], fill, low) => box([x, y], 1, 1, `fill="${low}"`) + `<rect x="${x + 0.035}" y="${y + 0.035}" width=".93" height=".85" rx=".19" fill="${fill}"/>`;
  let o = '<rect width="15" height="15" fill="#e3eef5"/>';
  for (let c = 0; c < 4; c++) {
    const [x, y] = turn([2.5, 2.5], (c + k) % 4), X = x - 2.5, Y = y - 2.5;
    o += box([X, Y], 6, 6, `fill="${DEEP[c]}"`, 0.7) + `<rect x="${X + 0.035}" y="${Y + 0.035}" width="5.93" height="5.78" rx=".7" fill="${HUE[c]}"/><rect x="${X + 0.85}" y="${Y + 0.85}" width="4.3" height="4.3" rx=".9" fill="${DEEP[c]}"/><rect x="${X + 0.85}" y="${Y + 0.97}" width="4.3" height="4.18" rx=".9" fill="#fff"/>`;
    for (const yard of YARD) { const [a, b] = turn(yard, (c + k) % 4); o += `<circle cx="${a + 0.5}" cy="${b + 0.5}" r=".62" fill="${HUE[c]}" fill-opacity=".28"/><circle cx="${a + 0.5}" cy="${b + 0.55}" r=".48" fill="${HUE[c]}" fill-opacity=".35"/>`; }
  }
  TRACK.forEach((p, i) => {
    const [x, y] = at(p), start = i % 13 === 0;
    o += start ? cell([x, y], HUE[i / 13], DEEP[i / 13]) : cell([x, y], '#fff', '#c5d6e2');
    if (SAFE.includes(i)) o += star(x + 0.5, y + 0.47, 0.34, start ? '#fff' : '#9db4c4');
  });
  for (let c = 0; c < 4; c++) {
    for (let p = 52; p < 57; p++) o += cell(turn([p - 51, 7], (c + k) % 4), HUE[c], DEEP[c]);
    const [a, b, d] = [[-1.44, -1.3], [-1.44, 1.3], [-0.14, 0]].map(([x, y]) => { const [u, v] = turn([7 + x, 7 + y], (c + k) % 4); return `${u + 0.5} ${v + 0.5}`; });
    o += `<path d="M${a}L${b}L${d}z" fill="${HUE[c]}" stroke="${HUE[c]}" stroke-width=".12" stroke-linejoin="round"/>`;
  }
  return o;
}
const star = (x, y, r, fill) => `<path fill="${fill}" stroke="${fill}" stroke-width=".07" stroke-linejoin="round" d="${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.5 : r; return `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(3)} ${(y + Math.sin(a) * q).toFixed(3)}`; }).join('')}z"/>`;
const pawn = (c) => h('img', { src: `/img/pawn${c}.webp`, alt: '', draggable: 'false' });

export function mount(ctx, first) {
  const me = Math.max(0, first.you), k = (3 - colorOf(first.g, me) + 4) % 4; // your yard is bottom left
  const board = h('div.board', null, svg(draw(k), '0 0 15 15')), up = h('div.side'), low = h('div.side'), stage = h('div.stage', null, board), info = h('div.grow', { role: 'status' }), info2 = h('div.grow.dim.small');
  board.firstChild.setAttribute('class', 'bd');
  const die = dice(() => { if (v.g.turn === v.you && v.g.phase === 'roll' && ctx.free()) { buzz('medium'); ctx.act({ a: 'roll' }); } });
  ctx.root.append(up, stage, low, h('div.dock', null, info, die.el, info2));
  let v = first, U = 24;
  const last = []; // what everybody rolled last
  const toks = first.g.pos.map((row, s) => row.map((_, i) => { const el = h('div.tok', { 'data-t': `${s}.${i}`, onclick: () => tap(s, i) }, pawn(colorOf(first.g, s))); board.append(el); return el; }));
  const faces = first.seats.map((p, s) => { const el = h('div.yd', { style: { '--pc': HUE[colorOf(first.g, s)] } }, ava(p)); board.append(el); return el; });
  const xy = (s, p, i) => turn(place(colorOf(v.g, s), p, i), k);

  new ResizeObserver(() => {
    const n = Math.floor(Math.min(stage.clientWidth - 18, stage.clientHeight - 22) / 15) * 15;
    if (n <= 0) return;
    U = n / 15; board.style.width = board.style.height = `${n}px`; board.style.setProperty('--u', `${U}px`);
    faces.forEach((el, s) => { const [x, y] = turn([2.5, 2.5], (colorOf(v.g, s) + k) % 4); el.style.transform = `translate(${(x - 0.06) * U}px,${(y - 0.06) * U}px)`; });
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

  function panel(x, s, right) {
    if (s == null) return h('div.pl');
    const p = x.seats[s], g = x.g, c = colorOf(g, s), on = x.phase === 'play' && g.turn === s, a = ava(p, 42, 'ring'), home = g.pos[s].filter((q) => q === 57).length;
    a.style.setProperty('--ring', '#fff'); a.dataset.seat = s;
    if (on && x.total) timer(a, x.ends - (performance.now() - x.at), x.total);
    return h('div.pl', { cls: `${right ? 'r' : ''} ${on ? 'on' : ''}`, style: { '--pc': HUE[c] } }, a, h('div.in2', null, h('div.nm.cut', null, p.name), h('div.sub', null, `${g.opts.team ? `${s % 2 ? 'B' : 'A'} · ` : ''}${home}/${g.pos[s].length}${g.opts.team ? '' : ' in'}`)), mini(last[s]));
  }
  function render(x) {
    v = x; const g = x.g, by = {};
    g.pos.forEach((_, s) => { by[(colorOf(g, s) + k) % 4] = s; }); // 0 top left, 1 top right, 2 bottom right, 3 bottom left
    fill(up, panel(x, by[0]), panel(x, by[1], true)); fill(low, panel(x, by[3]), panel(x, by[2], true));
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
export const score = (g, s) => `${g.pos[s].filter((p) => p === 57).length} of ${g.pos[s].length} home`;
