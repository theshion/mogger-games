// A 3D die drawn with CSS.
import { h, sfx, wait } from './ui.js';
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const TURN = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };

export const mini = (v) => h('div.md', { cls: v ? '' : 'no', 'aria-label': v ? `Rolled ${v}` : null }, v ? Array.from({ length: 9 }, (_, i) => h('s', { style: { visibility: PIPS[v].includes(i) ? 'visible' : 'hidden' } })) : null);
export function dice(onroll) {
  const cube = h('div.cube', null, [1, 2, 3, 4, 5, 6].map((n) => h('i', null, Array.from({ length: 9 }, (_, i) => h('s', { style: { visibility: PIPS[n].includes(i) ? 'visible' : 'hidden' } })))));
  const el = h('button.dz', { 'aria-label': 'Roll the dice', onclick: onroll }, cube);
  let spin = 0;
  const show = (v) => { const [x, y] = TURN[v]; cube.style.transform = `rotateX(${x + spin * 360}deg) rotateY(${y + spin * 360}deg)`; };
  show(1);
  return {
    el,
    set(go, color) { el.classList.toggle('go', go); el.style.setProperty('--dc', color); el.disabled = !go; },
    async roll(v) { spin += spin > 3 ? -2 : 2; sfx('dice'); show(v); el.setAttribute('aria-label', `Rolled ${v}`); await wait(760); },
    face: (v) => { if (v) show(v); },
  };
}
