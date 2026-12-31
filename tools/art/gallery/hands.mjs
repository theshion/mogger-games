// How hard is a painting to copy? One that is nearly all yellow would be half done after a single colour, one with a hundred little things would never get there.
// So every painting gets two numbers: how alike one single colour is, and how alike a quick hand gets it with forty strokes. refs.js turns them into the per cent that people see.
import { GW, GH, BRUSH, canvas, dab, likeness, alike } from '../../../public/js/gallery/play.js';
const N = GW * GH;
// Eight of the sixteen colours: each time the one that helps the most points
export function eight(R, all, n = 8) { const I = [...new Set(all)], m = I.map((c) => Array.from(R, (q) => alike(c, q))), have = new Float64Array(N), l = []; while (l.length < n && l.length < I.length) { let b = -1, g = -1; I.forEach((c, i) => { if (l.includes(i)) return; let s = 0; for (let k = 0; k < N; k++) s += Math.max(0, m[i][k] - have[k]); if (s > g) { g = s; b = i; } }); l.push(b); for (let k = 0; k < N; k++) have[k] = Math.max(have[k], m[b][k]); } return l.map((i) => I[i]); }
export const flat = (R, all) => Math.max(...all.map((c) => likeness(new Int32Array(N).fill(c), R)));
// Somebody with a finger: the big areas first, each stroke the best of many ideas and drawn a little badly
export function person(R, pal, strokes, marks, seed = 7, say = null) {
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), g = canvas(), M = pal.map((c) => Float32Array.from(R, (q) => alike(c, q))), now = new Float32Array(N), out = [];
  for (let s = 0; s < strokes; s++) {
    const B = s < strokes * 0.45 ? 0 : s < strokes * 0.85 ? (r() < 0.6 ? 1 : 0) : r() < 0.6 ? 2 : 1, b = 2 - B, rad = BRUSH[b] * GW + 0.28; let top = null, tg = 0.5;
    for (let t = 0; t < 260; t++) {
      const c = Math.floor(r() * pal.length), x = r() * GW, y = r() * GH, a = [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4][Math.floor(r() * 4)], L = r() ** 1.5 * 26, x1 = Math.min(GW, Math.max(0, x + Math.cos(a) * L)), y1 = Math.min(GH, Math.max(0, y + Math.sin(a) * L)), dx = x1 - x, dy = y1 - y, l2 = dx * dx + dy * dy; let gain = 0;
      for (let gy = Math.max(0, Math.floor(Math.min(y, y1) - rad)); gy <= Math.min(GH - 1, Math.ceil(Math.max(y, y1) + rad)); gy++) for (let gx = Math.max(0, Math.floor(Math.min(x, x1) - rad)); gx <= Math.min(GW - 1, Math.ceil(Math.max(x, x1) + rad)); gx++) { const px = gx + 0.5 - x, py = gy + 0.5 - y, u = l2 ? Math.min(1, Math.max(0, (px * dx + py * dy) / l2)) : 0, ex = px - dx * u, ey = py - dy * u; if (ex * ex + ey * ey <= rad * rad) { const k = gy * GW + gx; gain += M[c][k] - now[k]; } }
      if (gain > tg) { tg = gain; top = [c, x, y, x1, y1]; }
    }
    if (top) { const [c, x, y, x1, y1] = top, j = () => (r() - 0.5) * 1.6, q = (v, m) => Math.round(Math.min(1, Math.max(0, v / m)) * 250); const p = [q(x + j(), GW), q(y + j(), GH), q(x1 + j(), GW), q(y1 + j(), GH)]; dab(g, { b, c: pal[c], p }); say?.(b, c, p); for (let k = 0; k < N; k++) now[k] = g[k] >= 0 ? alike(g[k], R[k]) : 0; }
    if (marks.includes(s + 1)) out.push(likeness(g, R));
  } return out;
}
export const ease = (R, all) => { const pal = eight(R, all), l = [3, 7, 11].map((k) => person(R, pal, 90, [40], k * 101)[0]); return [flat(R, all), l.reduce((a, b) => a + b, 0) / l.length]; };
