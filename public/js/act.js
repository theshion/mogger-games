// Act Natural: the door to the game. The lot and everything on it come only when somebody opens a table.
import { h, fill } from './ui.js';
import { headline, why, score } from './act/text.js';

export { headline, why, score };
export const wide = true; // on a computer it takes the whole screen
// What the lobby says about who is on which side.
export const crowd = (v) => { if (!v.sides) return ''; const c = Math.max(1, Math.round(v.size / 3)), [a, b] = v.random ? [v.size - c, c] : v.sides.map((l, t) => l.length + v.seats.filter((s) => s.side === t).length); return `${a === 1 ? 'One hides' : `${a} hide`}, ${b === 1 ? 'one seeks' : `${b} seek`}${v.mode === 'last' || v.opts.keep ? '' : v.random ? ' in every round' : ' first. Everybody takes turns'}`; };
export function finale(v) { // the three best, and how the rounds went
  const g = v.g, top = (g.order || []).slice(0, 3), log = g.log || []; return h('div.an-end', null, h('ol.an-podium', null, top.map((i, k) => h('li', { cls: i === g.you ? 'me' : '' }, h('i', null, k + 1), h('b', null, i === g.you ? 'You' : g.names[i]), h('span', null, g.score[i])))),
    log.length > 0 && h('div.an-strip', { 'aria-label': 'The rounds' }, log.map(([r, left, all]) => h('span', null, `Round ${r + 1}: ${left ? `${left} of ${all} got away` : 'all found'}`))));
}
// Under the list of people: everybody with the computer players.
export function extra(v) { const box = h('div.an-sum'); client().then((c) => fill(box, c.extra(v))).catch(() => 0); return box; }
let code = null; const client = () => (code ||= import('./act/client.js').catch((e) => { code = null; throw e; }));
// While people wait in the lobby the lot is already on its way. Once the game is open, it decides itself what comes next.
let early = false; export function preload() { if (early) return; early = true; client().then((c) => Promise.all([import('./act/files.js'), c.parts()])).then(([{ file }]) => { const list = ['lot.json', 'skins.webp', 'skins-a.webp', 'far.webp', 'safe.webp', 'near.bin', 'far.bin', 'air.bin', 'seen.bin', 'suit.bin', 'crew.bin', ...['suit', 'crew'].flatMap((k) => ['c', 'n', 'm'].map((m) => `${k}-${m}.webp`)), ...Array.from({ length: 17 }, (_, k) => `lot-${k}.bin`)], next = async () => { while (early && list.length) await file(list.shift(), { priority: 'low' }); }; return Promise.all([next(), next(), next()]); }).catch(() => { early = false; }); }

const LINES = ['Be the lamp', 'Nobody looks twice at a chair', 'Stand where you belong', 'Breathe quietly', 'A thing that moves is not a thing'];
export function mount(ctx, first) {
  const bar = h('i'), say = h('p', null, LINES[Math.floor(Math.random() * LINES.length)]), load = h('div.an-load', null, h('div', null, h('h1', null, 'Act natural'), say, h('div.bar', null, bar), h('span', null, 'Opening the lot'))), root = h('div.an', null, load), lie = () => root.classList.toggle('land', root.clientWidth > root.clientHeight); ctx.root.append(root); lie(); if (window.ResizeObserver) new ResizeObserver(lie).observe(root); let inner = null, v = first; early = false;
  const progress = (k, text) => { if (k < 0) { load.className = 'an-load bad'; root.append(load); return fill(load, h('div', null, h('h1', null, 'Something is missing'), h('p', null, text))); } bar.style.transform = `scaleX(${k})`; if (k >= 1) { load.classList.add('off'); setTimeout(() => load.isConnected && load.classList.contains('off') && load.remove(), 500); } };
  client().then((c) => { if (root.isConnected) inner = c.play(ctx, root, v, progress); }).catch((e) => { console.error(e); if (root.isConnected) progress(-1, 'The game could not be loaded. Check the connection and open the table again.'); });
  const board = root.board = { live: true, render(x) { v = x; inner?.render(x); }, snap(m) { inner?.snap(m); }, get debug() { return inner?.debug; } }; return board;
}
