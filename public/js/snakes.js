// The Snakes & Ladders board.
import { h, fill, icon, ava, svg, sheet, closeSheet, sfx, buzz, wait, timer } from './ui.js';
import { dice } from './dice.js';

const PC = ['#ff4a3d', '#5b8cff', '#ffc02e', '#b07bff', '#2fd6b5', '#ff86c0'];
const spot = (n) => { const r = Math.floor((n - 1) / 10), c = (n - 1) % 10; return [r % 2 ? 9 - c : c, 9 - r]; };
const mid = (n) => { const [x, y] = spot(n); return [x + 0.5, y + 0.5]; };

function wavy(head, tail) { // the middle line of a snake, head first
  const [x1, y1] = mid(head), [x2, y2] = mid(tail), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, waves = Math.max(1, Math.round(L / 2.1)), out = [], N = Math.round(L * 9) + 10, side = head % 2 ? 1 : -1;
  for (let i = 0; i <= N; i++) { const t = i / N, a = Math.sin(t * waves * Math.PI * 2 * 0.5 * 2) * Math.min(0.34, L * 0.09) * Math.min(1, t * 5) * Math.min(1, (1 - t) * 3) * side; out.push([x1 + dx * t + nx * a, y1 + dy * t + ny * a]); }
  return out;
}
// Black snakes with an oil film: every snake has its own pair of colours.
const OIL = [['#1f8f6a', '#7a3fae'], ['#a0405e', '#c98a3a'], ['#2f6fc4', '#1fa28c'], ['#7d46c9', '#c04a7e'], ['#b8702c', '#3f9c5b']];
function snake(head, tail, n) {
  const p = wavy(head, tail), N = p.length - 1, [c1, c2] = OIL[n % OIL.length], L = [], R = [], S = [];
  const width = (t) => (t < 0.08 ? 0.12 + t * 0.7 : 0.19 * (1 - t) ** 0.6 + 0.012), nor = [];
  p.forEach(([x, y], i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = width(i / N), ox = -(b[1] - a[1]) / l, oy = (b[0] - a[0]) / l, f = (v) => v.toFixed(3);
    nor.push([ox, oy, w]);
    L.push(`${f(x + ox * w)} ${f(y + oy * w)}`); R.unshift(`${f(x - ox * w)} ${f(y - oy * w)}`);
    // scales: two crossing threads, tighter where the body is thin
    if (i % 2 === 0 && i < N - 5) { const q = p[Math.min(N, i + 3)]; for (const m of [-1, 1]) S.push(`M${f(x + ox * w * m)} ${f(y + oy * w * m)}Q${f((x + q[0]) / 2)} ${f((y + q[1]) / 2)} ${f(q[0] - ox * w * m * 0.96)} ${f(q[1] - oy * w * m * 0.96)}`); }
  });
  const shine = nor.map(([ox, oy, w], i) => `${(p[i][0] - ox * w * 0.42 * Math.sign(oy + 0.01 || 1)).toFixed(3)} ${(p[i][1] - Math.abs(oy) * w * 0.42).toFixed(3)}`).slice(3, Math.round(N * 0.8)).join('L');
  const ang = (Math.atan2(p[0][1] - p[4][1], p[0][0] - p[4][0]) * 180) / Math.PI, body = `M${L.join('L')}L${R.join('L')}z`, [hx, hy] = p[0], [tx, ty] = p[N];
  return `<g><linearGradient id="o${n}" gradientUnits="userSpaceOnUse" x1="${hx}" y1="${hy}" x2="${tx}" y2="${ty}">${[0, 0.14, 0.3, 0.46, 0.62, 0.8, 1].map((t, i) => `<stop offset="${t}" stop-color="${['#17181c', c1, '#17181c', c2][i % 4]}"/>`).join('')}</linearGradient>
<path d="${body}" transform="translate(.06 .12)" fill="#1a1c22" fill-opacity=".34"/><path d="${body}" fill="url(#o${n})" stroke="#08080a" stroke-width=".05" stroke-linejoin="round"/>
<path d="${S.join('')}" fill="none" stroke="#050506" stroke-opacity=".62" stroke-width=".026"/><path d="M${shine}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".034" stroke-linecap="round"/>
<g transform="translate(${hx} ${hy}) rotate(${ang})"><path d="M.36 0h.18l.1-.07M.54 0l.1.07" stroke="#ff2d3f" stroke-width=".032" fill="none" stroke-linecap="round"/><path d="M-.24-.13C-.14-.27.06-.25.2-.15.33-.09.42-.07.42 0S.33.09.2.15C.06.25-.14.27-.24.13z" fill="#121316" stroke="#050506" stroke-width=".04"/><path d="M-.1-.1C0-.15.16-.1.28-.03" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".03" stroke-linecap="round"/>
<path d="M.02-.17L.17-.115.05-.09zM.02.17L.17.115.05.09z" fill="#ff5a1f"/></g></g>`;
}
function ladder(foot, top) {
  const [x1, y1] = mid(foot), [x2, y2] = mid(top), L = Math.hypot(x2 - x1, y2 - y1), a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, n = Math.max(3, Math.round(L / 0.42));
  const rails = `M0-.19H${L}M0 .19H${L}`, d = `${rails}${Array.from({ length: n - 1 }, (_, i) => `M${((i + 1) * L) / n}-.19v.38`).join('')}`;
  return `<g transform="translate(${x1} ${y1}) rotate(${a})" fill="none" stroke-linecap="round"><path d="${d}" transform="translate(.04 .09)" stroke="#1a1c22" stroke-opacity=".34" stroke-width=".12"/><path d="${d}" stroke="#0b0b0c" stroke-width=".135"/><path d="${d}" stroke="#ff5a1f" stroke-width=".085"/><path d="${rails}" transform="translate(0 -.014)" stroke="#ffd2b8" stroke-width=".022"/></g>`;
}
function draw(b) {
  let o = '<linearGradient id="st" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f5f7"/><stop offset=".38" stop-color="#c9cdd5"/><stop offset=".52" stop-color="#eef0f3"/><stop offset="1" stop-color="#b3b8c3"/></linearGradient><rect width="10" height="10" fill="url(#st)"/>';
  for (let n = 1; n <= 100; n++) { const [x, y] = spot(n); o += `${n === 100 ? `<rect x="${x}" y="${y}" width="1" height="1" fill="#0b0b0c"/>` : (x + y) % 2 ? `<rect x="${x}" y="${y}" width="1" height="1" fill="#2b2f3a" fill-opacity=".15"/>` : ''}<text x="${x + 0.07}" y="${y + 0.25}" font-family="Mono" font-weight="700" font-size=".2" fill="${n === 100 ? '#ff5a1f' : '#3a3f4b'}">${n}</text>`; }
  return o + Object.entries(b.ladders).map(([a, z]) => ladder(+a, +z)).join('') + Object.entries(b.snakes).map(([a, z], i) => snake(+a, +z, i)).join('');
}

export function mount(ctx, first) {
  const board = h('div.board'), strip = h('div.strip'), bag = h('div.bag'), stage = h('div.stage', null, board), info = h('div.grow', { role: 'status' }), info2 = h('div.grow.dim.small');
  const die = dice(() => { if (v.g.turn === v.you && ctx.free()) { buzz('medium'); ctx.act({ a: 'roll' }); } });
  ctx.root.append(strip, stage, first.g.opts.power ? bag : '', h('div.dock', null, info, die.el, info2));
  const powers = ctx.info.powers;
  let v = first, U = 36, shown = '';
  const men = first.seats.map((p, s) => { const el = h('div.man', { style: { '--pc': PC[s] } }, ava(p)); el.firstChild.style.setProperty('--s', 'inherit'); board.append(el); return el; });
  const size = () => {
    const n = Math.floor(Math.min(stage.clientWidth - 18, (stage.clientHeight - 16) / 1.1) / 10) * 10;
    if (n <= 0) return;
    U = n / 10; board.style.width = board.style.height = `${n}px`; board.style.setProperty('--u', `${U}px`); lay(v.g);
  };
  new ResizeObserver(size).observe(stage);

  function boardArt(b) { const key = JSON.stringify(b); if (key === shown) return; shown = key; board.querySelector('.bd')?.remove(); const s = svg(draw(b), '0 0 10 10'); s.setAttribute('class', 'bd'); board.prepend(s); }
  const xy = (p, s = 0) => (p < 1 ? [s * 0.85 - 0.1, 9.98] : spot(p)) /* waiting under the first row */, put = (el, x, y, sc = 1) => { el.style.transform = `translate(${(x + 0.13) * U}px,${(y + 0.13) * U}px) scale(${sc})`; };
  function lay(g) {
    const at = new Map();
    g.pos.forEach((p, s) => { if (!at.has(p)) at.set(p, []); at.get(p).push(s); });
    for (const [p, list] of at) list.forEach((s, i) => { const [x, y] = xy(p, s), many = p < 1 ? 1 : list.length, a = (i / many) * Math.PI * 2, r = many > 1 ? 0.24 : 0; put(men[s], x + Math.cos(a) * r, y + Math.sin(a) * r, many > 1 ? 0.7 : 1); men[s].style.zIndex = s === g.turn ? 6 : 4; });
  }
  function items(g) { board.querySelectorAll('.item').forEach((x) => x.remove()); for (const [n, k] of Object.entries(g.items)) { const [x, y] = spot(+n); board.append(h('div.item', { title: powers[k][0], style: { transform: `translate(${(x + 0.3) * U}px,${(y + 0.33) * U}px)` } }, icon(k))); } }

  function render(x) {
    v = x; const g = x.g, live = x.phase === 'play', mine = live && g.turn === x.you;
    boardArt(g.board); lay(g); items(g);
    men.forEach((m, s) => m.classList.toggle('sh', !!g.shield[s]));
    fill(strip, ...x.seats.map((p, s) => {
      const a = ava(p, 40, 'ring'), on = live && g.turn === s; a.style.setProperty('--ring', PC[s]); a.dataset.seat = s;
      if (on && x.total) timer(a, x.ends - (performance.now() - x.at), x.total);
      const extra = g.frozen[s] ? 'Frozen' : g.shield[s] ? 'Shield' : g.opts.power ? `${g.bag[s].length} ${g.bag[s].length === 1 ? 'item' : 'items'}` : '';
      return h('div.sp', { cls: on ? 'on' : '', style: { '--pc': PC[s] } }, a, h('div.ps', null, g.pos[s]), h('div.nm.cut', null, s === x.you ? 'You' : p.name), extra && h('div.bagn', null, extra));
    }));
    die.set(mine, PC[g.turn]);
    fill(info, h('b', null, !live ? '' : mine ? 'Roll the dice' : x.seats[g.turn].name), live && !mine ? h('div.small.dim', null, 'is playing') : '');
    info2.textContent = !live ? '' : g.storm ? (g.storm === 1 ? 'Board moves after this turn' : `Board moves in ${g.storm} turns`) : x.you >= 0 ? `${100 - g.pos[x.you]} to go` : '';
    if (g.opts.power && x.you >= 0) {
      const have = g.bag[x.you], armed = [g.pick[x.you] && `Next roll is ${g.pick[x.you]}`, g.double[x.you] && 'Next roll counts twice'].filter(Boolean).join(' · ');
      fill(bag, ...(armed ? [h('span.note', { style: { 'align-self': 'center' } }, armed)] : have.length ? have.map((k) => h('button', { disabled: !mine || g.used, onclick: () => use(k) }, icon(k), powers[k][0])) : [h('span.note', { style: { 'align-self': 'center' } }, 'Walk onto an item to pick it up')]));
    }
  }
  function use(k) {
    if (!ctx.free()) return;
    const go = (o) => { closeSheet(); buzz(); ctx.act({ a: 'use', k, ...o }); };
    const body = k === 'pick' ? h('div.phr', null, [1, 2, 3, 4, 5, 6].map((n) => h('button.btn', { style: { font: 'var(--fw) 20px var(--fnt)' }, onclick: () => go({ v: n }) }, n)))
      : k === 'swap' || k === 'freeze' ? h('div.list', null, v.seats.map((p, s) => (s === v.you || v.g.out.includes(s) ? null : h('button.li', { onclick: () => go({ to: s }) }, ava(p, 40), h('div.grow.cut', null, h('b', null, p.name)), h('b', null, v.g.pos[s]))))) : h('button.btn.red', { onclick: () => go() }, 'Use it');
    sheet([h('h2', null, powers[k][0]), h('p', null, powers[k][1]), body]);
  }

  const slide = async (el, pts, ms) => { el.style.zIndex = 20; await el.animate(pts.map(([x, y]) => ({ transform: `translate(${(x + 0.13) * U}px,${(y + 0.13) * U}px)` })), { duration: ms, easing: 'ease-in-out', fill: 'none' }).finished; };
  async function play(x) {
    const who = (s) => (s === x.you ? 'You' : x.seats[s].name);
    const r = x.ev.find((e) => e.e === 'roll'); if (r) die.set(false, PC[r.s]);
    for (const e of x.ev) {
      const el = men[e.s];
      if (e.e === 'roll') { await die.roll(e.v); if (e.x) { ctx.note(`${e.v} x 2`); await wait(250); } }
      else if (e.e === 'move') {
        let p = e.from; el.style.zIndex = 20;
        for (const q of e.steps) {
          const [a, b] = xy(p, e.s), [c, d] = xy(q); sfx('step');
          el.animate([{ transform: `translate(${(a + 0.13) * U}px,${(b + 0.13) * U}px)` }, { transform: `translate(${((a + c) / 2 + 0.13) * U}px,${((b + d) / 2 - 0.12) * U}px) scale(1.12)` }, { transform: `translate(${(c + 0.13) * U}px,${(d + 0.13) * U}px)` }], { duration: 140 });
          put(el, c, d); p = q; await wait(140);
        }
      } else if (e.e === 'snake') { sfx('snake'); buzz('error'); await wait(120); await slide(el, wavy(e.from, e.to).map(([a, b]) => [a - 0.5, b - 0.5]), 780); put(el, ...xy(e.to)); }
      else if (e.e === 'ladder') { sfx('ladder'); buzz('success'); await wait(100); await slide(el, [xy(e.from), xy(e.to)], 620); put(el, ...xy(e.to)); }
      else if (e.e === 'block') { sfx('item'); ctx.note('Shield holds'); await wait(650); }
      else if (e.e === 'item') { sfx('item'); buzz(); ctx.note(e.s === x.you ? powers[e.k][0] : `${who(e.s)}: ${powers[e.k][0]}`); board.querySelectorAll('.item').forEach((i) => { if (i.title === powers[e.k][0]) i.style.opacity = 0.6; }); await wait(420); }
      else if (e.e === 'bump') { sfx('hit'); buzz('heavy'); ctx.note(`${who(e.s)} knocked back`); await slide(el, [xy(e.from), xy(e.to, e.s)], 560); put(el, ...xy(e.to, e.s)); }
      else if (e.e === 'storm') { sfx('snake'); ctx.note('The board moves'); board.animate([{ filter: 'blur(0)' }, { filter: 'blur(7px)' }], { duration: 500 }); await wait(480); boardArt(x.g.board); board.animate([{ filter: 'blur(7px)' }, { filter: 'blur(0)' }], { duration: 500 }); await wait(500); }
      else if (e.e === 'three') { sfx('bad'); ctx.note('Three sixes, turn lost'); await wait(650); }
      else if (e.e === 'thaw') { ctx.note(`${who(e.s)}: turn missed`); await wait(420); }
      else if (e.e === 'use') { sfx('item'); ctx.note(e.to != null ? `${powers[e.k][0]}: ${who(e.to)}` : `${who(e.s)}: ${powers[e.k][0]}`); if (e.k === 'swap') { const a = xy(x.g.pos[e.to], e.s), b = xy(x.g.pos[e.s], e.to); await Promise.all([slide(men[e.s], [a, b], 600), slide(men[e.to], [b, a], 600)]); } else await wait(600); }
    }
  }
  return { render, play };
}
export const score = (g, s) => (g.out.includes(s) ? 'Home' : `Square ${g.pos[s]}`);
