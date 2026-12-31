// Paint Job: the door to the game. The museum and everything in it come only when somebody opens a table.
import { h, fill } from './ui.js';
import { headline, why, score, times } from './gallery/text.js';

export { headline, why, score };
export const wide = true; // on a computer it takes the whole screen
// What the lobby says about who is on which side.
export const crowd = (v) => { if (!v.sides) return ''; const S = Math.max(1, Math.min(v.size - 1, v.opts.guards || (v.size <= 4 ? 1 : v.size <= 8 ? 2 : 3))), [a, b] = v.random ? [v.size - S, S] : v.sides.map((l, t) => l.length + v.seats.filter((s) => s.side === t).length); return `${a === 1 ? 'One steals' : `${a} steal`}, ${b === 1 ? 'one guards' : `${b} guard`}`; };
export function finale(v) { // how the job went, in three numbers
  const g = v.g, p = g.parts?.got || {}, c = g.cards || [], best = c.reduce((a, b) => (b.pct > (a?.pct ?? -1) ? b : a), null), jail = (g.stat || []).reduce((n, s) => n + s.arrests, 0); return h('div.pj-sum3', null, h('div', null, h('b', null, `${p.got ?? 0}/${p.need ?? g.need}`), h('span', null, 'Paintings in the van')), h('div', null, h('b', null, jail), h('span', null, jail === 1 ? 'Arrest' : 'Arrests')), h('div', null, h('b', null, best ? `${best.pct}%` : '0'), h('span', null, best ? `Best fake, by ${best.by === g.you ? 'you' : g.names[best.by]}` : times(0, 'fake'))));
}
// Under the list of people: every fake next to its original.
export function extra(v) { const box = h('div.pj-extra'); client().then((c) => { const l = c.extra(v); if (l) fill(box, l); }).catch(() => 0); return box; }
let code = null; const client = () => (code ||= import('./gallery/client.js').catch((e) => { code = null; throw e; }));
// While people wait in the lobby the museum is already on its way. Once the game is open, it decides itself what comes next.
let early = false; export function preload() { if (early) return; early = true; client().then((c) => Promise.all([import('./gallery/files.js'), c.parts()])).then(([{ file }]) => { const list = ['hall.bin', 'air.bin', 'light-0.webp', 'light-1.webp', 'skins.webp', 'skins-a.webp', 'see.bin', 'things.bin', 'things-l.bin', 'folk.bin', 'art.webp', 'big.webp', 'icons.webp'], next = async () => { while (early && list.length) await file(list.shift(), { priority: 'low' }).catch(() => 0); }; return Promise.all([next(), next(), next()]); }).catch(() => { early = false; }); }

const LINES = ['Walk like everybody else', 'Look at the art. It calms the guards', 'Nobody sees a fake that hangs straight', 'The van does not wait forever', 'Never run in a museum. Except now'];
export function mount(ctx, first) {
  const bar = h('i'), say = h('p', null, LINES[Math.floor(Math.random() * LINES.length)]), load = h('div.pj-load', null, h('div', null, h('h1', null, 'Paint job'), say, h('div.bar', null, bar), h('span', null, 'Opening the museum'))), root = h('div.pj', null, load), lie = () => root.classList.toggle('land', root.clientWidth > root.clientHeight); ctx.root.append(root); lie(); if (window.ResizeObserver) new ResizeObserver(lie).observe(root); let inner = null, v = first; early = false;
  const progress = (k, text) => { if (k < 0) { load.className = 'pj-load bad'; root.append(load); return fill(load, h('div', null, h('h1', null, 'Something is missing'), h('p', null, text))); } bar.style.transform = `scaleX(${k})`; if (k >= 1) { load.classList.add('off'); setTimeout(() => load.isConnected && load.classList.contains('off') && load.remove(), 500); } };
  client().then((c) => { if (root.isConnected) inner = c.play(ctx, root, v, progress); }).catch((e) => { console.error(e); if (root.isConnected) progress(-1, 'The game could not be loaded. Check the connection and open the table again.'); });
  const board = root.board = { live: true, render(x) { v = x; inner?.render(x); }, snap(m) { inner?.snap(m); }, get debug() { return inner?.debug; } }; return board;
}
