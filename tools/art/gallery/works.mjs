// Every painting by its number: 0 to 39 can be taken (FRAMES in the map), after them the giants.
import { Pic } from './kit.mjs'; import { WORKS as A } from './works1.mjs'; import { WORKS as B } from './works2.mjs'; import { FRAMES, GIANTS } from '../../../public/js/gallery/map.js';
export const ALL = Object.assign([], A, B), LIE = FRAMES.map((f) => f.lie);
export function draw(i) { const w = ALL[i], g = i >= FRAMES.length ? GIANTS[i - FRAMES.length] : null, [W, H] = g ? [Math.round(g.w * 160), Math.round(g.h * 160)] : LIE[i] ? [600, 480] : [480, 600], p = new Pic(W, H, i * 31 + 7); if (w) w.fn(p); else p.all('#888888'); return p; }
