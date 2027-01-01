// No Respawn: the door to the game. The city and everything in it come only when somebody opens a table.
import { h, fill } from './ui.js';
import { headline, why, score, WHERE } from './respawn/text.js';

export { headline, why, score };
export const wide = true; // on a computer it takes the whole screen
// What the lobby says about empty places.
export const crowd = (v) => (v.opts.duel ? 'Two play, the others watch and wait for their turn' : v.opts.squad ? `${v.size / 3} squads of three` : v.opts.solo ? `${v.size} players, everybody alone` : v.sides.map((l, t) => l.length + v.seats.filter((s) => s.side === t).length).join(' against '));
export function finale(v) { // the score, and under it who had which round
  const g = v.g, t = g.winner, log = g.log || [], sides = g.K === 2 && !g.opts.duel, home = g.you >= 0 ? g.team[g.you] : t, short = (k) => WHERE[k].replace('The ', '').replace(/^./, (x) => x.toUpperCase());
  return h('div.nr-end', null, h('div.nr-fin', null, sides ? [h('b', null, g.score[t]), h('i'), h('b', null, g.score[1 - t])] : h('b', null, g.score[t], h('span', null, g.opts.need ? 'rounds' : 'points'))),
    log.length > 1 && log.length < 10 && h('div.nr-strip', { 'aria-label': 'The rounds' }, log.map(([k, w], n) => h('span', { cls: w === home ? 'a' : sides ? 'b' : '' }, sides ? short(k) : `${n + 1}. ${g.names[g.team.indexOf(w)]}`))));
}
// Under the list of people: everybody with the computer players, and the cards of this match.
export function extra(v) { const box = h('div.nr-sum'); client().then((c) => fill(box, c.extra(v))).catch(() => 0); return box; }
let code = null; const client = () => (code ||= import('./respawn/client.js').catch((e) => { code = null; throw e; }));
// While people wait in the lobby the city is already on its way. Once the game is open, it decides itself what comes next.
let early = ''; export function preload(v) { // of the map that the lobby shows; when the host takes another one, that one comes in instead
  const map = v.opts?.map ? 'city' : 'park', dir = map === 'city' ? '' : 'park/', t = dir ? 'neon' : 'golden'; if (early === map) return; early = map;
  client().then((c) => Promise.all([import('./respawn/files.js'), c.parts()])).then(([{ file }]) => { const list = [...['city.json', 'skins.webp', 'skins-a.webp', `far-${t}.webp`, `sky-${t}.webp`, 'seen.bin'].map((f) => dir + f), 'runner.bin', 'guns.bin', 'runner-c.webp', 'runner-n.webp', 'runner-m.webp', ...Array.from({ length: 17 }, (_, k) => `${dir}city-${k}.bin`)], next = async () => { while (early === map && list.length) await file(list.shift(), { priority: 'low' }); }; return Promise.all([next(), next(), next()]); }).catch(() => { early = ''; }); }

const LINES = ['One life a round', 'Everybody has every weapon', 'A new card after every round', 'The storm keeps you moving'];
export function mount(ctx, first) {
  const bar = h('i'), say = h('p', null, LINES[Math.floor(Math.random() * LINES.length)]), load = h('div.nr-load', null, h('div', null, h('h1', null, 'No Respawn'), say, h('div.bar', null, bar), h('span', null, 'Opening the city'))), root = h('div.nr', null, load); ctx.root.append(root); let inner = null, v = first; early = false;
  const progress = (k, text) => { if (k < 0) { load.className = 'nr-load bad'; root.append(load); return fill(load, h('div', null, h('h1', null, 'Something is missing'), h('p', null, text))); } bar.style.transform = `scaleX(${k})`; if (k >= 1) { load.classList.add('off'); setTimeout(() => load.isConnected && load.classList.contains('off') && load.remove(), 500); } };
  client().then((c) => { if (root.isConnected) inner = c.play(ctx, root, v, progress); }).catch((e) => { console.error(e); if (root.isConnected) progress(-1, 'The game could not be loaded. Check the connection and open the table again.'); });
  const board = root.board = { live: true, render(x) { v = x; inner?.render(x); }, snap(m) { inner?.snap(m); }, get debug() { return inner?.debug; } }; return board;
}
