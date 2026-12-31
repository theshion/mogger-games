// What people paint. A stroke is a brush, a colour and a row of points; here it becomes a picture, for the rules it counts in play.js (dab).
import { FRAMES } from './map.js';
import { BRUSH } from './play.js';

export const LINEN = '#f3ecdc', CW = 256, CH = 320;
export const lies = (f) => FRAMES[f].w > FRAMES[f].h; // a lying painting is kept standing on its right side, everywhere in the rules
export const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;
export const open = (s) => ({ b: s[0], c: s[1], p: Uint8Array.from(atob(s[2]), (c) => c.charCodeAt(0)) }); // as it comes from the server
export const close = (s) => [s.b, s.c, btoa(String.fromCharCode(...s.p))];
export const thick = (s) => (s.b === 3 ? 0.06 : BRUSH[s.b]) * 2; // as a part of the short side

// Draws a stroke into a standing picture of w x h. from: the point to go on from, for a line that is still growing
export function stroke(x, s, w, h, from = 0) {
  const p = s.p, n = p.length / 2, X = (i) => (p[i * 2] / 250) * w, Y = (i) => (p[i * 2 + 1] / 250) * h, l = thick(s) * w; if (!n) return;
  x.lineCap = x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = s.c < 0 ? LINEN : hex(s.c); x.lineWidth = l; const a = Math.max(0, from - 1); x.beginPath(); x.moveTo(X(a), Y(a)); if (n === 1) x.lineTo(X(0) + 0.01, Y(0)); for (let i = a + 1; i < n; i++) x.lineTo(X(i), Y(i)); x.stroke();
  if (s.c < 0 || n < 2) return; // the hairs of the brush: a few thin lines along the way, lighter and darker
  for (const [o, c, k] of HAIR) { x.strokeStyle = c; x.lineWidth = l * k; x.beginPath(); for (let i = Math.max(1, a); i < n; i++) { const dx = X(i) - X(i - 1), dy = Y(i) - Y(i - 1), d = Math.hypot(dx, dy) || 1, u = (-dy / d) * o * l, v = (dx / d) * o * l; x.moveTo(X(i - 1) + u, Y(i - 1) + v); x.lineTo(X(i) + u, Y(i) + v); } x.stroke(); }
}
const HAIR = [[-0.33, 'rgba(255,255,255,.13)', 0.07], [-0.12, 'rgba(0,0,0,.07)', 0.06], [0.08, 'rgba(255,255,255,.10)', 0.05], [0.26, 'rgba(0,0,0,.09)', 0.08], [0.40, 'rgba(255,255,255,.08)', 0.05]];
export function linen(x, w, h) { // the empty canvas with its weave
  x.fillStyle = LINEN; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(120,96,60,.05)'; for (let i = 0; i < w; i += 4) x.fillRect(i, 0, 1.4, h); for (let i = 0; i < h; i += 4) x.fillRect(0, i, w, 1.4);
}

// All fakes of a match. Their strokes come from the server when somebody has to see them, a part at a time.
export class Works {
  constructor() { this.all = new Map(); this.busy = 0; this.want = new Set(); }
  // [[id, painting, how alike in %, how many strokes]]
  list(l) { for (const [id, f, pct, n] of l) { let c = this.all.get(id); if (!c) this.all.set(id, (c = { id, f, pct, n, st: [], cv: null, drawn: 0, x: null })); if (n < c.st.length || f !== c.f) this.clear(c); c.f = f; c.pct = pct; c.n = n; } }
  clear(c) { c.st = []; c.drawn = 0; if (c.x) linen(c.x, CW, CH); c.new = 1; }
  get(id) { return this.all.get(id) || null; }
  // What to ask the server for next: [id, from which stroke on]
  ask(t) { if (this.busy > t) return null; for (const id of this.want) { const c = this.all.get(id); if (c && c.st.length < c.n) { this.busy = t + 700; return [id, c.st.length]; } } return null; }
  take([id, from, l, n]) { this.busy = 0; const c = this.all.get(id); if (!c || from !== c.st.length) return; for (const s of l) c.st.push(open(s)); c.n = Math.max(n, c.st.length); c.new = 1; }
  // The picture as it is now
  look(id) { const c = this.all.get(id); if (!c) return null; this.want.add(id); if (!c.cv) { c.cv = document.createElement('canvas'); c.cv.width = CW; c.cv.height = CH; c.x = c.cv.getContext('2d'); linen(c.x, CW, CH); } for (; c.drawn < c.st.length; c.drawn++) stroke(c.x, c.st[c.drawn], CW, CH); return c; }
  full(id) { const c = this.all.get(id); return !!c && c.st.length >= c.n; }
}
// Shows a standing picture the way it hangs. Gives back a canvas w wide
export function hung(src, f, w) { const l = lies(f), h = Math.round(l ? w * 0.8 : w * 1.25), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; if (l) x.setTransform(0, 1, -1, 0, w, 0); x.drawImage(src, 0, 0, l ? h : w, l ? w : h); return c; }
