// Act Natural: the draw. A strip of film runs through the gate, gets slower and stops at the role of this player. Then the light goes on.
import { h, buzz } from '../ui.js';

const RUN = 2.4, READ = 2.35, N = 19, LATE = 1.8; // seconds it runs, seconds to read, how many pictures pass, when it seems to stop at the wrong one
const mix = (a, b, k) => a + (b - a) * k, out = (x) => 1 - (1 - x) ** 2.6, soft = (x) => x * x * (3 - 2 * x);
const path = (t) => (t < LATE ? (N - 0.64) * out(t / LATE) : t < RUN ? mix(N - 0.64, N, soft((t - LATE) / (RUN - LATE))) : N);
export const NEED = 11500; // so much time has to be left for it, otherwise people go straight to their choice
export const HIDES = ['You are a hider', 'Turn into any thing on the lot. Stand where it belongs and do not move'], SEEKS = ['You are a seeker', 'Some things on this lot are people. Find them all'];

export class Draw {
  constructor(S, teams, over) {
    const { g, seat } = S, c = (this.crew = g.role[seat] === 1), W = (this.W = Math.round(Math.min(S.wide * 0.74, S.high * 0.72, 460))), l = Array.from({ length: N + 3 }, (_, i) => (i === N ? c : i === N - 1 || i === N + 1 ? !c : i % 2 ? Math.random() < 0.72 : Math.random() < 0.28));
    Object.assign(this, { S, t: 0, n: 0, lit: false, over: false }); this.strip = h('div.an-reel', { style: { '--w': `${W}px` } }, l.map((x, i) => h('div', { cls: x ? 'b' : 'a' }, h('b', null, x ? 'Seeker' : 'Hider'), h('i', null, i + 4), h('i', null, `${i + 4}A`))));
    const [title, line] = c ? SEEKS : HIDES; this.el = h('div.an-draw', { cls: c ? 'crew' : '', onpointerdown: (e) => { e.stopPropagation(); this.skip(); } }, h('div.an-gate', { style: { '--w': `${W}px` } }, h('i'), h('i'), h('i'), h('i')), this.strip, h('p.an-wait', null, 'The game draws who hides and who seeks'), h('div.an-role', { 'aria-live': 'polite' }, h('span', null, over), h('h1', null, title), h('p', null, line)), h('div.an-both', null, teams));
    this.life = new AbortController(); addEventListener('keydown', (e) => { if (['Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); this.skip(); } }, { signal: this.life.signal, capture: true });
  }
  start() { // the strip is moved by the browser itself, so that it stays smooth while the picture behind it is still being built
    const n = 48, at = (p) => `translate3d(${(-(p + 0.5) * this.W).toFixed(1)}px,-50%,0)`; this.strip.style.transform = at(N); this.run = this.strip.animate?.(Array.from({ length: n + 1 }, (_, i) => ({ transform: at(path((i / n) * RUN)) })), { duration: RUN * 1000 }); return this;
  }
  skip() { if (this.lit) { if (this.t > RUN + 0.35) this.over = true; } else { this.run?.finish?.(); this.t = RUN; } }
  frame(dt) { // tells 'land' once, and is over when it has been read
    this.t += dt; if (this.run && !this.lit && this.run.currentTime != null) this.t = Math.max(this.t, Math.min(RUN, this.run.currentTime / 1000)); if (this.t < RUN) { const n = Math.floor(path(this.t) + 0.5); if (n !== this.n) { this.n = n; this.S.sfx('tick', { vol: 0.28 + 0.4 * (this.t / RUN), gap: 0.05 }); if (this.t > 1) buzz('tick'); } return ''; }
    if (!this.lit) { this.lit = true; this.el.classList.add('hit'); return 'land'; } if (this.t > RUN + READ) this.over = true; return '';
  }
  get since() { return this.t - RUN; }
  end() { this.life.abort(); this.run?.cancel?.(); this.el.remove(); }
}
