// The Snakes & Ladders board.
import { h, fill, icon, ava, svg, sheet, closeSheet, sfx, buzz, wait, timer } from './ui.js';
import { dice } from './dice.js';
import { spotOn, FLOORS, SMALL } from './snakemap.js';

const PC = ['#ff4a3d', '#5b8cff', '#ffc02e', '#b07bff', '#2fd6b5', '#ff86c0', '#a5e03a', '#ff8a1f', '#5fd4ff', '#c98f62', '#f4f4f6', '#8a93a6'];
// The big map has a beam with a name over each floor and a place to wait at the bottom.
const BEAM = 0.5, WAIT = 1.1;
let size = SMALL, spot = spotOn(SMALL);
function shape(n) { size = n; const at = spotOn(n); spot = n === SMALL ? at : (q) => { const [x, y] = at(q); return [x, y + (Math.floor(y / 3) + 1) * BEAM]; }; }
const high = () => (size === SMALL ? 10 : size / 10 + FLOORS.length * BEAM + WAIT);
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
// Each floor has its own metal and its own pattern, from the pit up to the sky.
const METAL = [['#a39c9b', '#837c7d', '#b9b1ae'], ['#a9b5c4', '#8795a8', '#c2ccd8'], ['#dfe2e8', '#bfc4ce', '#f1f3f6'], ['#cdc2e4', '#aca0cb', '#e3dbf3'], ['#f6e3c4', '#e3bd86', '#fff3de']];
const WEAR = [
  '<pattern id="w0" width="1.4" height="1.4" patternUnits="userSpaceOnUse"><path d="M.1.2l.3.25-.1.3.35.3M.9.1l-.15.3.3.2M1.3.9l-.35.15.1.3" fill="none" stroke="#1b1718" stroke-width=".03"/></pattern>',
  '<pattern id="w1" width="1" height=".5" patternUnits="userSpaceOnUse"><path d="M0 0h1M0 .25h1M.2 0v.25M.7.25v.25" stroke="#121a26" stroke-width=".025"/></pattern>',
  '<pattern id="w2" width=".5" height=".5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v.5" stroke="#1c212c" stroke-width=".09"/></pattern>',
  '<pattern id="w3" width=".5" height=".25" patternUnits="userSpaceOnUse"><path d="M0 0Q.25.24.5 0" fill="none" stroke="#231540" stroke-width=".03"/></pattern>',
  '<pattern id="w4" width="1.7" height="1.7" patternUnits="userSpaceOnUse"><path d="M.5.2q.03.27.3.3-.27.03-.3.3-.03-.27-.3-.3.27-.03.3-.3zM1.35 1.05q.02.16.18.18-.16.02-.18.18-.02-.16-.18-.18.16-.02.18-.18z" fill="#7a3c00"/></pattern>'];
const INK = ['#1f1a1b', '#1a2230', '#343a46', '#2f2348', '#5a3410'];
// Where on a beam the name can be read: away from everything that crosses it.
function gapOn(b, y) {
  const at = [];
  for (const [k, list] of [['s', b.snakes], ['l', b.ladders]]) for (const [a, z] of Object.entries(list)) for (const [x, q] of k === 's' ? wavy(+a, +z) : Array.from({ length: 60 }, (_, i) => { const [x1, y1] = mid(+a), [x2, y2] = mid(+z); return [x1 + ((x2 - x1) * i) / 59, y1 + ((y2 - y1) * i) / 59]; })) if (Math.abs(q - y) < 0.45) at.push(x);
  let best = 5, far = -1;
  for (const x of [5, 4, 6, 3, 7, 2, 8, 1.4, 8.6]) { const d = Math.min(1.5, ...at.map((q) => Math.abs(q - x))); if (d > far + 0.01) { far = d; best = x; } }
  return best;
}
function tower(b) {
  const H = high(), row = size / 10;
  let o = `<linearGradient id="bm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3e47"/><stop offset=".45" stop-color="#17181c"/><stop offset="1" stop-color="#08080a"/></linearGradient>${WEAR.join('')}${METAL.map(([a, b, c], i) => `<linearGradient id="m${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset=".4" stop-color="${b}"/><stop offset=".56" stop-color="${c}"/><stop offset="1" stop-color="${a}"/></linearGradient>`).join('')}<rect width="10" height="${H}" fill="#0b0b0d"/>`;
  FLOORS.forEach((name, f) => {
    const y = row - (f + 1) * 3 + (FLOORS.length - f) * BEAM;
    o += `<rect y="${y}" width="10" height="3" fill="url(#m${f})"/><rect y="${y}" width="10" height="3" fill="url(#w${f})" opacity="${[0.3, 0.2, 0.06, 0.22, 0.3][f]}"/><rect y="${y - BEAM}" width="10" height="${BEAM}" fill="url(#bm)"/><path d="M0 ${y - BEAM + 0.02}h10M0 ${y - 0.015}h10" stroke="${METAL[f][2]}" stroke-width=".03" stroke-opacity=".75"/>
<text x="${gapOn(b, y - BEAM / 2)}" y="${y - 0.13}" text-anchor="middle" font-family="Pirata" font-size=".44" fill="${METAL[f][2]}">${name}</text>${[0.24, 9.76].map((x) => `<circle cx="${x}" cy="${y - BEAM / 2}" r=".07" fill="${METAL[f][1]}"/>`).join('')}`;
  });
  for (let n = 1; n <= size; n++) {
    const [x, y] = spot(n), f = Math.floor((n - 1) / 30), end = n === size, num = `<text x="${x + 0.08}" y="${y + 0.27}" font-family="Mono" font-weight="700" font-size=".22" fill="${end ? '#ff5a1f' : INK[f]}">${n}</text>`;
    o += end ? `<rect x="${x}" y="${y}" width="1" height="1" fill="#0b0b0c"/><rect x="${x + 0.05}" y="${y + 0.05}" width=".9" height=".9" fill="none" stroke="#ff5a1f" stroke-width=".04"/><path d="M.42.86V.36M.42.38h.36l-.1.13.1.13H.42" transform="translate(${x} ${y})" fill="#ff5a1f" stroke="#ff5a1f" stroke-width=".05" stroke-linejoin="round"/>${num}`
      : `${(n + Math.floor((n - 1) / 10)) % 2 === Math.floor((n - 1) / 10) % 2 ? `<rect x="${x}" y="${y}" width="1" height="1" fill="#10131b" fill-opacity=".13"/>` : ''}<path d="M${x + 0.02} ${y + 0.98}V${y + 0.02}H${x + 0.98}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width=".03"/>${num}`;
  }
  // which way the next row goes
  for (let r = 1; r < row; r++) { const [x, y] = spot(r * 10), up = spot(r * 10 + 1)[1]; o += `<path d="M${x + 0.5} ${y + 0.09}v-.${y - up > 1.1 ? '56' : '18'}m-.1.1l.1-.1.1.1" fill="none" stroke="#ff5a1f" stroke-width=".06" stroke-linecap="round" stroke-linejoin="round"/>`; }
  return `${o}<path d="M0 ${H - WAIT + 0.03}h10" stroke="#ff5a1f" stroke-width=".06"/><text x="5" y="${H - 0.36}" text-anchor="middle" font-family="Pirata" font-size=".62" fill="#5a5f6b">Start</text>`;
}
function draw(b) {
  const art = () => Object.entries(b.ladders).map(([a, z]) => ladder(+a, +z)).join('') + Object.entries(b.snakes).map(([a, z], i) => snake(+a, +z, i)).join('');
  if (size !== SMALL) return tower(b) + art();
  let o = '<linearGradient id="st" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f5f7"/><stop offset=".38" stop-color="#c9cdd5"/><stop offset=".52" stop-color="#eef0f3"/><stop offset="1" stop-color="#b3b8c3"/></linearGradient><rect width="10" height="10" fill="url(#st)"/>';
  for (let n = 1; n <= 100; n++) { const [x, y] = spot(n); o += `${n === 100 ? `<rect x="${x}" y="${y}" width="1" height="1" fill="#0b0b0c"/>` : (x + y) % 2 ? `<rect x="${x}" y="${y}" width="1" height="1" fill="#2b2f3a" fill-opacity=".15"/>` : ''}<text x="${x + 0.07}" y="${y + 0.25}" font-family="Mono" font-weight="700" font-size=".2" fill="${n === 100 ? '#ff5a1f' : '#3a3f4b'}">${n}</text>`; }
  return o + art();
}

export function mount(ctx, first) {
  shape(first.g.size || SMALL);
  const n = first.seats.length, tall = size !== SMALL, wait1 = Math.min(0.85, 9.9 / n), small = Math.min(1, wait1 / 0.85); // how close they stand before the first square
  const board = h('div.board', { cls: tall ? 'tall' : '' }), strip = h('div.strip', { cls: n > 6 ? 'many' : '', style: { '--n': Math.ceil(n / 2) } }), bag = h('div.bag'), stage = h('div.stage', { cls: tall ? 'climb' : '' }, board), info = h('div.grow', { role: 'status' }), info2 = h('div');
  const die = dice(() => { if (v.g.turn === v.you && ctx.free()) { buzz('medium'); ctx.act({ a: 'roll' }); } });
  // The big map: as wide as the screen, and it follows whoever moves. The button shows all of it at once.
  let whole = false, hold = 0;
  const lens = h('button.lens', { onclick: () => { whole = !whole; hold = 0; buzz(); label(); resize(); follow(v.g.pos[v.g.turn], v.g.turn, true); } });
  const label = () => fill(lens, svg(whole ? '<path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/>' : '<path d="M10 5v5H5M14 19v-5h5M10 10L4 4M14 14l6 6"/>', '0 0 24 24'), whole ? 'Closer' : 'Whole map');
  label();
  for (const e of ['touchstart', 'wheel', 'pointerdown']) stage.addEventListener(e, () => { hold = performance.now() + 5000; }, { passive: true });
  function follow(p, s, now) {
    if (!tall || whole || (performance.now() < hold && s !== v.you)) return;
    const y = (xy(p, s)[1] + 0.5) * U + board.offsetTop - stage.clientHeight * 0.52;
    stage.scrollTo({ top: Math.max(0, y), behavior: now ? 'auto' : 'smooth' });
  }
  ctx.root.append(strip, stage, first.g.opts.power ? bag : '', h('div.dock', null, info, die.el, h('div.grow.dim.small', null, info2, tall ? lens : '')));
  const powers = ctx.info.powers;
  let v = first, U = 36, shown = '';
  const men = first.seats.map((p, s) => { const el = h('div.man', { style: { '--pc': PC[s] } }, ava(p)); el.firstChild.style.setProperty('--s', 'inherit'); board.append(el); return el; });
  const resize = () => {
    if (tall) {
      const w = Math.min(stage.clientWidth - 20, 520), fit = (stage.clientHeight - 20) / high();
      if (w <= 0 || fit <= 0) return;
      const near = w / 10; lens.hidden = fit > near * 0.93;
      U = whole || lens.hidden ? Math.min(near, fit) : near; board.style.width = `${U * 10}px`; board.style.height = `${U * high()}px`; board.style.setProperty('--u', `${U}px`); lay(v.g); follow(v.g.pos[v.g.turn], v.g.turn, true);
      return;
    }
    const n = Math.floor(Math.min(stage.clientWidth - 18, (stage.clientHeight - 16) / 1.1) / 10) * 10;
    if (n <= 0) return;
    U = n / 10; board.style.width = board.style.height = `${n}px`; board.style.setProperty('--u', `${U}px`); lay(v.g);
  };
  new ResizeObserver(resize).observe(stage);

  function boardArt(b) { const key = JSON.stringify(b); if (key === shown) return; shown = key; board.querySelector('.bd')?.remove(); const s = svg(draw(b), `0 0 10 ${high()}`); s.setAttribute('class', 'bd'); board.prepend(s); }
  const xy = (p, s = 0) => (p < 1 ? [s * wait1 - (1 - small) * 0.37 - (tall ? 0.02 : 0.1), tall ? high() - WAIT + 0.06 : 9.98] : spot(p)) /* waiting under the first row */, put = (el, x, y, sc = 1) => { el.style.transform = `translate(${(x + 0.13) * U}px,${(y + 0.13) * U}px) scale(${sc})`; };
  function lay(g) {
    const at = new Map();
    g.pos.forEach((p, s) => { if (!at.has(p)) at.set(p, []); at.get(p).push(s); });
    for (const [p, list] of at) list.forEach((s, i) => { const [x, y] = xy(p, s), many = p < 1 ? 1 : list.length, a = (i / many) * Math.PI * 2, r = many > 4 ? 0.31 : many > 1 ? 0.24 : 0; put(men[s], x + Math.cos(a) * r, y + Math.sin(a) * r, p < 1 ? small : many > 7 ? 0.42 : many > 4 ? 0.5 : many > 1 ? 0.7 : 1); men[s].style.zIndex = s === g.turn ? 6 : 4; });
  }
  function items(g) { board.querySelectorAll('.item').forEach((x) => x.remove()); for (const [n, k] of Object.entries(g.items)) { const [x, y] = spot(+n); board.append(h('div.item', { title: powers[k][0], style: { transform: `translate(${(x + 0.3) * U}px,${(y + 0.33) * U}px)` } }, icon(k))); } }

  function render(x) {
    v = x; const g = x.g, live = x.phase === 'play', mine = live && g.turn === x.you;
    boardArt(g.board); lay(g); items(g);
    if (live) follow(g.pos[g.turn], g.turn);
    men.forEach((m, s) => m.classList.toggle('sh', !!g.shield[s]));
    fill(strip, ...x.seats.map((p, s) => {
      const a = ava(p, 40, 'ring'), on = live && g.turn === s; a.style.setProperty('--ring', PC[s]); a.dataset.seat = s;
      if (on && x.total) timer(a, x.ends - (performance.now() - x.at), x.total);
      const extra = g.frozen[s] ? 'Frozen' : g.shield[s] ? 'Shield' : g.opts.power ? `${g.bag[s].length} ${g.bag[s].length === 1 ? 'item' : 'items'}` : '';
      return h('div.sp', { cls: on ? 'on' : '', style: { '--pc': PC[s] } }, a, h('div.ps', null, g.pos[s]), h('div.nm.cut', null, s === x.you ? 'You' : p.name), extra && h('div.bagn', null, extra));
    }));
    die.set(mine, PC[g.turn]);
    fill(info, h('b', null, !live ? '' : mine ? 'Roll the dice' : x.seats[g.turn].name), live && !mine ? h('div.small.dim', null, 'is playing') : '');
    info2.textContent = !live ? '' : g.storm ? (g.storm === 1 ? 'Board moves after this turn' : `Board moves in ${g.storm} turns`) : x.you >= 0 ? `${size - g.pos[x.you]} to go` : '';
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
      if (e.e === 'roll') { follow(v.g.pos[e.s], e.s); await die.roll(e.v); if (e.x) { ctx.note(`${e.v} x 2`); await wait(250); } }
      else if (e.e === 'move') {
        let p = e.from; el.style.zIndex = 20; follow(e.steps.at(-1), e.s);
        for (const q of e.steps) {
          const [a, b] = xy(p, e.s), [c, d] = xy(q); sfx('step');
          el.animate([{ transform: `translate(${(a + 0.13) * U}px,${(b + 0.13) * U}px)` }, { transform: `translate(${((a + c) / 2 + 0.13) * U}px,${((b + d) / 2 - 0.12) * U}px) scale(1.12)` }, { transform: `translate(${(c + 0.13) * U}px,${(d + 0.13) * U}px)` }], { duration: 140 });
          put(el, c, d); p = q; await wait(140);
        }
      } else if (e.e === 'snake') { sfx('snake'); buzz('error'); await wait(120); follow(e.to, e.s); await slide(el, wavy(e.from, e.to).map(([a, b]) => [a - 0.5, b - 0.5]), 780); put(el, ...xy(e.to)); }
      else if (e.e === 'ladder') { sfx('ladder'); buzz('success'); await wait(100); follow(e.to, e.s); await slide(el, [xy(e.from), xy(e.to)], 620); put(el, ...xy(e.to)); }
      else if (e.e === 'block') { sfx('item'); ctx.note('Shield holds'); await wait(650); }
      else if (e.e === 'item') { sfx('item'); buzz(); ctx.note(e.s === x.you ? powers[e.k][0] : `${who(e.s)}: ${powers[e.k][0]}`); board.querySelectorAll('.item').forEach((i) => { if (i.title === powers[e.k][0]) i.style.opacity = 0.6; }); await wait(420); }
      else if (e.e === 'bump') { sfx('hit'); buzz('heavy'); ctx.note(`${who(e.s)} knocked back`); follow(e.to, e.s); await slide(el, [xy(e.from), xy(e.to, e.s)], 560); put(el, ...xy(e.to, e.s)); }
      else if (e.e === 'storm') { sfx('snake'); ctx.note('The board moves'); board.animate([{ filter: 'blur(0)' }, { filter: 'blur(7px)' }], { duration: 500 }); await wait(480); boardArt(x.g.board); board.animate([{ filter: 'blur(7px)' }, { filter: 'blur(0)' }], { duration: 500 }); await wait(500); }
      else if (e.e === 'three') { sfx('bad'); ctx.note('Three sixes, turn lost'); await wait(650); }
      else if (e.e === 'thaw') { ctx.note(`${who(e.s)}: turn missed`); await wait(420); }
      else if (e.e === 'use') { sfx('item'); ctx.note(e.to != null ? `${powers[e.k][0]}: ${who(e.to)}` : `${who(e.s)}: ${powers[e.k][0]}`); if (e.k === 'swap') { const a = xy(x.g.pos[e.to], e.s), b = xy(x.g.pos[e.s], e.to); await Promise.all([slide(men[e.s], [a, b], 600), slide(men[e.to], [b, a], 600)]); } else await wait(600); }
    }
  }
  return { render, play };
}
export const score = (g, s) => (g.out.includes(s) ? 'Home' : `Square ${g.pos[s]}`);
