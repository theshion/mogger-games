// Quiet Hours: the door to the game. The building and everybody in it come only when somebody opens a table.
import { h, fill } from './ui.js';
import { headline, why, score, times } from './quiet/text.js';

export { headline, why, score };
export const wide = true; // on a computer it takes the whole screen
// What the lobby says about who is on which side.
export const crowd = (v) => (v.mode === 'hunt' ? 'One of you turns into a neighbour on the way up' : 'All of you together, against the whole building');
export function finale(v) { // how the night went, in three numbers
  const g = v.g, c = g.parts?.crew || [], out = c.filter((x) => x[0] === 'safe').length, front = g.parts?.dr?.[0] || 0, help = (g.stat || []).reduce((n, s) => n + s.helped, 0); return h('div.qh-sum', null, h('div', null, h('b', null, front), h('span', null, g.last ? `of ${g.last} doors` : 'Doors')), h('div', null, h('b', null, g.last ? `${out}/${g.N}` : `${Math.max(front, g.best || 0)}`), h('span', null, g.last ? 'Got out' : 'Best of this group')), h('div', null, h('b', null, help), h('span', null, `${times(help, 'time').split(' ')[1]} somebody was helped up`)));
}
let code = null; const client = () => (code ||= import('./quiet/client.js').catch((e) => { code = null; throw e; }));
// While people wait in the lobby the building is already on its way. Once the game is open, it decides itself what comes next.
let early = false; export function preload() { if (early) return; early = true; client().then((c) => Promise.all([import('./quiet/files.js'), c.parts()])).then(([{ file, FILES }]) => { const list = [...FILES], next = async () => { while (early && list.length) await file(list.shift(), { priority: 'low' }).catch(() => 0); }; return Promise.all([next(), next(), next()]); }).catch(() => { early = false; }); }

const LINES = ['Running can be heard through a door', 'The stairs are safe', 'Listen first. Then look', 'Nobody sleeps in this building', 'If the torch flickers, find a battery'];
export function mount(ctx, first) {
  const bar = h('i'), say = h('p', null, LINES[Math.floor(Math.random() * LINES.length)]), load = h('div.qh-load', null, h('div', null, h('h1', null, 'Quiet hours'), say, h('div.bar', null, bar), h('span', null, 'Opening the basement'))), root = h('div.qh', null, load), lie = () => root.classList.toggle('land', root.clientWidth > root.clientHeight); ctx.root.append(root); lie(); if (window.ResizeObserver) new ResizeObserver(lie).observe(root); let inner = null, v = first; early = false;
  const progress = (k, text) => { if (k < 0) { load.className = 'qh-load bad'; root.append(load); return fill(load, h('div', null, h('h1', null, 'Something is missing'), h('p', null, text))); } bar.style.transform = `scaleX(${k})`; if (k >= 1) { load.classList.add('off'); setTimeout(() => load.isConnected && load.classList.contains('off') && load.remove(), 500); } };
  client().then((c) => { if (root.isConnected) inner = c.play(ctx, root, v, progress); }).catch((e) => { console.error(e); if (root.isConnected) progress(-1, 'The game could not be loaded. Check the connection and open the table again.'); });
  const board = root.board = { live: true, render(x) { v = x; inner?.render(x); }, snap(m) { inner?.snap(m); }, get debug() { return inner?.debug; } }; return board;
}
