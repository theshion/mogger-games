// The Uno table.
import { $, h, fill, icon, ava, sheet, closeSheet, sfx, buzz, wait, timer } from './ui.js';
import { CARDS, COLORS, COLOR_NAMES } from './cards.js';

const face = (v) => (v === 's' ? icon('skip') : v === 'r' ? icon('rev') : v === 'd' ? '+2' : v === 'f' ? '+4' : v === 'w' ? 'W' : v);
export function card(id, attrs = {}) {
  const { c, v } = CARDS[id], name = `${c === 'w' ? '' : COLOR_NAMES[c]} ${{ s: 'skip', r: 'reverse', d: 'draw two', w: 'Wild', f: 'Wild draw four' }[v] || v}`.trim();
  return h(attrs.onclick ? 'button' : 'div', { ...attrs, cls: `card c-${c} ${attrs.cls || ''}`, 'aria-label': name, 'data-id': id }, h('u', null, face(v)), h('div.in', null, face(v)), h('u', null, face(v)));
}
const back = () => h('div.card.back', null, h('div.in', null, 'M'));
const tilt = (id) => ((id * 37) % 23) - 11;
const NS = '<g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M50 5A45 45 0 0195 50"/><path d="M50 95A45 45 0 015 50"/><path d="M89 43l6 8 6-8" transform="translate(0 1)"/><path d="M-1 57l6-8 6 8" transform="translate(0 -1)"/></g>';
const HC = { r: 'var(--r)', y: 'var(--y)', g: 'var(--g)', b: 'var(--b)' };

export function mount(ctx) {
  const felt = h('div.felt'), mine = h('div.mine'), hand = h('div.hand');
  ctx.root.append(felt, mine, hand);
  let v, W = 72;
  const size = () => {
    const w = ctx.root.clientWidth, tall = ctx.root.clientHeight;
    W = Math.round(Math.max(50, Math.min(82, w / 5.2, tall / 8.4)));
    ctx.root.style.setProperty('--w', `${W}px`);
  };
  new ResizeObserver(() => { if (v) { size(); render(v); } }).observe(ctx.root);

  // Everyone else sits on an arc above the piles, starting on your left.
  const others = (x) => { const me = Math.max(0, x.you); return Array.from({ length: x.g.n }, (_, i) => (me + i) % x.g.n).filter((s) => s !== x.you); };
  function spot(i, k) {
    if (k === 1) return [50, 13];
    const t = k <= 3 ? 0.1 + (0.8 * i) / (k - 1) : i / (k - 1), a = Math.PI * (1 - t);
    return [50 + Math.cos(a) * 39.5, 45 - Math.sin(a) * 32 - (k > 5 ? 0 : 3)];
  }

  function render(x) {
    v = x; const g = x.g, me = x.you, live = x.phase === 'play', turn = live && g.turn === me;
    size();
    const list = others(x);
    const deckGo = turn && !g.can.length && g.drawn == null;
    fill(felt,
      hue(g),
      h('div.mid', null,
        h('button.pile.deck', { cls: deckGo ? 'go' : '', 'aria-label': 'Draw a card', onclick: draw }, back(), back(), back(), h('em', null, g.pending && turn ? `Take ${g.pending}` : `${g.left} left`)),
        h('div.pile.heap', null, [...g.under, g.top].map((id) => { const c = card(id); c.style.transform = `rotate(${tilt(id)}deg)`; return c; }), g.pending > 0 && h('div.owe', null, `+${g.pending}`))),
      list.map((s, i) => {
        const [l, t] = spot(i, list.length), p = x.seats[s], a = ava(p, list.length > 5 ? (felt.clientHeight < 400 ? 33 : 40) : 46, live && g.turn === s ? 'ring' : ''), mate = g.opts.team && s % 2 === me % 2;
        const el = h('div.op', { 'data-seat': s, cls: `${g.counts[s] === 1 ? 'few' : ''} ${g.out.includes(s) || p.left ? 'done' : ''} ${mate ? 'mate' : ''}`, style: { left: `${l}%`, top: `${t}%`, '--ring': HC[g.color] } }, a, h('div.nm.cut', null, mate ? `${p.name} (team)` : p.name), !g.out.includes(s) && h('div.cnt', null, g.counts[s]), g.called[s] && g.counts[s] === 1 && h('div.un', null, 'Uno'));
        if (live && g.turn === s && x.total) timer(a, x.ends - (performance.now() - x.at), x.total);
        return el;
      }));
    // you
    if (me >= 0) {
      const p = x.seats[me], a = ava(p, 46, turn ? 'ring' : ''), n = g.hand.length;
      a.dataset.seat = me; a.style.setProperty('--ring', HC[g.color]);
      if (turn && x.total) timer(a, x.ends - (performance.now() - x.at), x.total);
      const canUno = live && ((turn && n === 2 && g.can.length && !g.called[me]) || g.risk === me), canCatch = live && g.risk != null && g.risk !== me;
      const say = g.out.includes(me) ? 'You are out, well played' : !live ? '' : !turn ? `${x.seats[g.turn].name} is playing` : g.pending ? (g.can.length ? `Answer or take ${g.pending}` : `You take ${g.pending}`) : g.drawn != null ? 'Play it or keep it' : g.can.length ? 'Your turn' : 'No match, draw a card';
      fill(mine, a, h('div.grow', null, h('div.cut', null, h('b', null, p.name)), h('div.small.dim', { role: 'status' }, say)),
        canCatch && h('button.btn.bone.unob', { onclick: () => ctx.act({ a: 'catch' }) }, 'Catch'),
        turn && g.drawn != null && h('button.btn', { onclick: () => ctx.act({ a: 'pass' }) }, 'Keep'),
        canUno && h('button.btn.red.unob', { onclick: () => { buzz('heavy'); ctx.act({ a: 'uno' }); } }, 'Uno'));
      drawHand(g, turn);
    } else { fill(mine, ); fill(hand, ); }
  }
  function hue(g) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '-3 0 106 100'); s.innerHTML = NS; return h('div.hue', { cls: g.dir < 0 ? 'rev' : '', style: { '--hc': HC[g.color] } }, s); }

  const order = (id) => (CARDS[id].c === 'w' ? 900 : COLORS.indexOf(CARDS[id].c) * 100) + '0123456789srdwf'.indexOf(CARDS[id].v);
  function drawHand(g, turn) {
    const ids = g.hand.slice().sort((a, b) => order(a) - order(b)), room = ctx.root.clientWidth - 24, per = Math.max(7, Math.floor((room - W) / 25) + 1), lines = Math.ceil(ids.length / per), rows = [];
    for (let i = 0; i < lines; i++) rows.push(ids.slice(Math.floor((i * ids.length) / lines), Math.floor(((i + 1) * ids.length) / lines)));
    const top = CARDS[g.top];
    hand.className = `hand ${turn ? 'myturn' : ''}`;
    fill(hand, ...rows.map((r) => {
      const gap = r.length < 2 ? 0 : Math.min(5, (room - W * r.length) / (r.length - 1));
      return h('div.hrow', null, r.map((id, i) => {
        const c = CARDS[id], jump = !turn && g.opts.jump && !g.pending && c.c !== 'w' && c.c === top.c && c.v === top.v && !g.over;
        return card(id, { cls: g.can.includes(id) || jump ? 'ok' : '', onclick: (e) => tap(id, e.currentTarget, jump), style: { 'margin-left': i ? `${gap}px` : 0 } });
      }));
    }));
  }

  // ------------------------------------------------------------ your moves
  function draw() {
    if (v.phase !== 'play' || v.g.turn !== v.you || !ctx.free()) return;
    if (v.g.drawn != null) return ctx.note('Play it or keep it');
    ctx.act({ a: 'draw' });
  }
  function tap(id, el, jump) {
    if (v.phase !== 'play' || !ctx.free()) return;
    if (!v.g.can.includes(id) && !jump) { if (v.g.turn === v.you) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); sfx('bad'); buzz('error'); } return; }
    const m = { a: 'play', c: id }, c = CARDS[id];
    if (c.c === 'w') return sheet([h('h2', null, 'Pick a colour'), h('div.hues', null, COLORS.map((k) => h('button', { style: { background: HC[k], color: k === 'y' ? '#17120a' : '#fff' }, onclick: () => { closeSheet(); ctx.act({ ...m, k }); } }, COLOR_NAMES[k])))]);
    if (v.g.opts.seven && c.v === '7' && v.g.hand.length > 1) {
      const list = others(v).filter((s) => !v.g.out.includes(s)), go = (to) => { closeSheet(); ctx.act({ ...m, to }); };
      if (list.length === 1) return go(list[0]);
      return sheet([h('h2', null, 'Swap hands with'), h('div.list', null, list.map((s) => h('button.li', { onclick: () => go(s) }, ava(v.seats[s], 40), h('div.grow.cut', null, h('b', null, v.seats[s].name)), h('b', null, `${v.g.counts[s]} ${v.g.counts[s] === 1 ? 'card' : 'cards'}`))))]);
    }
    buzz();
    ctx.act(m);
  }

  // ------------------------------------------------------------ what others see happen
  const seatBox = (s) => $(`[data-seat="${s}"]`, ctx.root)?.getBoundingClientRect();
  async function fly(el, from, to, ms, turnTo = 0) {
    if (!from || !to) return;
    el.classList.add('fly'); document.body.append(el);
    const at = (b) => `translate(${b.left + b.width / 2 - W / 2}px,${b.top + b.height / 2 - W * 0.75}px)`, sc = (b) => Math.min(1, b.width / W);
    el.style.setProperty('--w', `${W}px`);
    try { await el.animate([{ transform: `${at(from)} scale(${sc(from)}) rotate(-14deg)` }, { transform: `${at(to)} scale(${sc(to)}) rotate(${turnTo}deg)` }], { duration: ms, easing: 'cubic-bezier(.25,.8,.35,1)', fill: 'forwards' }).finished; } finally { el.remove(); }
  }
  const heap = () => $('.heap', felt), deck = () => $('.deck', felt);
  const counts = (s, d) => { const c = $(`[data-seat="${s}"] .cnt`, felt); if (c) c.textContent = Math.max(0, +c.textContent + d); };

  async function play(x) {
    for (const e of x.ev) {
      const who = e.s != null ? x.seats[e.s].name : '', you = e.s === x.you;
      if (e.e === 'play') {
        const own = you && $(`.hrow [data-id="${e.c}"]`, hand), from = own ? own.getBoundingClientRect() : seatBox(e.s);
        if (own) own.style.visibility = 'hidden'; else counts(e.s, -1);
        sfx('card'); if (you) buzz();
        await fly(card(e.c), from, heap().getBoundingClientRect(), 300, tilt(e.c));
        const c = card(e.c); c.style.transform = `rotate(${tilt(e.c)}deg)`; heap().append(c);
        $('.hue', felt)?.style.setProperty('--hc', HC[e.k]);
        if (CARDS[e.c].c === 'w') ctx.note(COLOR_NAMES[e.k]);
      } else if (e.e === 'draw') {
        const n = Math.min(e.n, 4), box = you ? hand.getBoundingClientRect() : seatBox(e.s), to = you && box ? { left: box.left + box.width / 2 - W / 2, top: box.top + 10, width: W, height: W * 1.5 } : box;
        if (e.why && e.why !== 'caught') ctx.note(you ? `You draw ${e.n}` : `${who} draws ${e.n}`);
        await Promise.all(Array.from({ length: n }, async (_, i) => { await wait(i * 80); sfx('draw'); await fly(you && e.cards ? card(e.cards[i]) : back(), deck().getBoundingClientRect(), to, 280); }));
        counts(e.s, e.n);
      } else if (e.e === 'skip') { ctx.note(you ? 'You are skipped' : `${who} is skipped`); await wait(260); } else if (e.e === 'reverse') { ctx.note('Reverse'); await wait(260); } else if (e.e === 'uno') { sfx('uno'); ctx.note(`${you ? 'You' : who}: Uno`); await wait(260); } else if (e.e === 'jump') { ctx.note(`${you ? 'You jump' : `${who} jumps`} in`); await wait(200); } else if (e.e === 'caught') { sfx('hit'); ctx.note(you ? 'Caught, draw two' : `${who} forgot Uno`); await wait(600); } else if (e.e === 'swap') { ctx.note(`${you ? 'You' : who} and ${e.to === x.you ? 'you' : x.seats[e.to].name} swap`); await wait(800); } else if (e.e === 'rotate') { ctx.note('All hands move on'); await wait(800); } else if (e.e === 'out') { ctx.note(you ? 'You are out' : `${who} is out`); await wait(400); }
    }
  }
  return { render, play };
}
export const score = (g, s) => (g.out.includes(s) ? 'Empty hand' : `${g.counts[s]} ${g.counts[s] === 1 ? 'card' : 'cards'} left`);
