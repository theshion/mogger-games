// No Respawn: what the places sound like. The fair has a tune, engines hum at the station, water laps at the steps, crickets sing at night.
// Worked out on the phone, a few thousandths of a second at a time, so that nobody notices. The rows are rings: what runs over the end goes on at the start.
import { onMap, M } from './map.js';

const B = 16000, TAU = Math.PI * 2, any = (a = 0, b = 1) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), clamp1 = (x) => clamp(x, 0, 1);
const swell = (a, at, len, vol, lo, hi) => { let l = 0, m = 0, h = 0; const n = Math.round(len * B), s = Math.round(at * B), kh = 1 - Math.exp((-TAU * hi) / B), kl = 1 - Math.exp((-TAU * lo) / B); for (let i = -300; i < n; i++) { l += (Math.random() * 2 - 1 - l) * kh; m += (l - m) * kh; h += (m - h) * kl; if (i >= 0) a[(s + i) % a.length] += (m - h) * vol * Math.sin((Math.PI * i) / n) ** 2; } }; // a breath of noise
const click = (a, at, len, vol, lo, hi) => { let l = 0, h = 0; const n = Math.round(len * B), s = Math.round(at * B), kh = 1 - Math.exp((-TAU * hi) / B), kl = 1 - Math.exp((-TAU * lo) / B); for (let i = 0; i < n; i++) { l += (Math.random() * 2 - 1 - l) * kh; h += (l - h) * kl; a[(s + i) % a.length] += (l - h) * vol * Math.exp((-5 * i) / n) * Math.min(1, i / 8); } }; // a short hard sound
const slide = (a, at, len, vol, f0, f1, curve = 4) => { let p = 0; const n = Math.round(len * B), s = Math.round(at * B); for (let i = 0; i < n; i++) { const t = i / n; p += f0 * (f1 / f0) ** Math.min(1, t * 1.6); a[(s + i) % a.length] += Math.sin((p / B) * TAU) * vol * Math.exp(-curve * t) * Math.min(1, i / 24, (n - i) / 40); } }; // a tone that goes up or down
const table = (h) => Float32Array.from({ length: 1025 }, (_, i) => h.reduce((s, v, k) => s + v * Math.sin((TAU * (k + 1) * i) / 1024), 0)), REED = table([0.6, 0.42, 0.3, 0.24, 0.13, 0.1, 0.05, 0.04]), HORN = table([0.4, 0.4, 0.34, 0.26, 0.2, 0.14, 0.1, 0.06]);
const reed = (a, at, len, vol, f, t = REED, rise = 0.035, fall = 0.07) => { const n = Math.round(len * B), s = Math.round(at * B), r = rise * B, e = fall * B; let p = 0, q = 0.3; for (let i = 0; i < n; i++) { const w = (f / B) * 1024 * (1 + 0.003 * Math.sin((i / B) * TAU * 5.2)); p = (p + w) % 1024; q = (q + w * 1.004) % 1024; const j = p | 0, k = q | 0; a[(s + i) % a.length] += (t[j] + (t[j + 1] - t[j]) * (p - j) + t[k] + (t[k + 1] - t[k]) * (q - k)) * 0.5 * vol * Math.min(1, i / r, (n - i) / e); } };
const hold = (a, vol, f, t = null) => { const w = Math.round((f * a.length) / B) / a.length; for (let i = 0; i < a.length; i++) { const p = ((i * w) % 1) * 1024, j = p | 0; a[i] += (t ? t[j] + (t[j + 1] - t[j]) * (p - j) : Math.sin((p / 1024) * TAU)) * vol; } }; // goes on all the time
const under = function* (a, vol, lo, hi, step = 1.5) { const n = Math.round(a.length / B / step), w = a.length / B / n; for (let i = 0; i < n; i++) { swell(a, i * w, w * 2, vol, lo, hi); yield; } }; // even noise without a seam

// seconds, how loud it is made, and how it is made
const D = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.26], TUNE = '0-123-43 2-101--. 2-345-43 4-323--. 5-434-32 3-212-10 1-234321 0-1.0--.'.replace(/ /g, ''), HALF = 60 / 104 / 2;
export const BEDS = {
  fair: [TUNE.length * HALF, 0.8, function* (a) {
    for (let i = 0; i < TUNE.length; i++) { const n = +TUNE[i]; if (!(n >= 0)) continue; let l = 1; while (TUNE[i + l] === '-') l++; reed(a, i * HALF, l * HALF * 0.96 + 0.03, 0.62, D[n]); if (l > 2) reed(a, i * HALF + 0.02, l * HALF * 0.9, 0.2, D[n] * 1.5); yield; }
    hold(a, 0.13, 146.83, REED); yield; hold(a, 0.10, 220, REED); yield;
    for (let b = 0; b < TUNE.length / 8; b++) { const o = b * 8 * HALF; for (const [t, v] of [[0, 1], [4, 0.7], [7, b % 2 ? 0.5 : 0]]) if (v) { slide(a, o + t * HALF, 0.2, v * 0.95, 112, 58); click(a, o + t * HALF, 0.02, v * 0.6, 300, 2200); } for (const [t, v] of [[3, 0.55], [6, 0.8], [7, 0.3]]) { click(a, o + t * HALF, 0.05, v, 900, 4600); slide(a, o + t * HALF, 0.05, v * 0.4, 380, 260); } yield; }
  }],
  water: [9, 0.7, function* (a) { yield* under(a, 0.55, 130, 420); for (let i = 0; i < 13; i++) { swell(a, any(0, 9), any(0.8, 2), any(0.5, 1.1), 260, 900); yield; } for (let i = 0; i < 20; i++) { const f = any(420, 900); slide(a, any(0, 9), any(0.04, 0.09), any(0.02, 0.07), f, f * 1.8, 3); } yield; }],
  engine: [2, 0.7, function* (a) { yield* under(a, 0.3, 150, 700, 1); hold(a, 0.08, 50); hold(a, 0.05, 150); yield; for (let i = 0; i < 18; i++) { const v = [1, 0.7, 0.86][i % 3]; slide(a, i / 9, 0.1, v * 0.7, 170, 62, 3); click(a, i / 9 + 0.008, 0.08, v * 0.9, 180, 900); if (i % 2) click(a, i / 9 + 0.03, 0.012, 0.16, 1400, 5000); } yield; }],
  loom: [2.4, 0.7, function* (a) { hold(a, 0.05, 75); hold(a, 0.03, 150); yield; for (const [n, o, v] of [[4, 0, 1], [5, 0.17, 0.45], [6, 0.08, 0.28]]) for (let i = 0; i < n; i++) { const t = o + (i * 2.4) / n; click(a, t, 0.05, v * 0.9, 700, 3800); slide(a, t, 0.05, v * 0.4, 250, 190); click(a, t + 1.0 / n, 0.04, v * 0.55, 900, 4600); slide(a, t + 1.6 / n, 0.09, v * 0.5, 104, 66); yield; } }],
  fire: [5, 0.8, function* (a) { yield* under(a, 0.6, 50, 260, 1); yield* under(a, 0.14, 400, 1700, 0.5); for (let i = 0; i < 90; i++) click(a, any(0, 5), any(0.004, 0.02), any(0.1, 1) ** 3 * 1.3, 900, 6500); yield; }],
  reel: [1, 0.6, function* (a) { yield* under(a, 0.16, 500, 1800, 0.25); hold(a, 0.05, 120); hold(a, 0.02, 240); for (let i = 0; i < 24; i++) click(a, i / 24, 0.014, i % 2 ? 0.75 : 1, 1100, 4800); yield; }],
  crickets: [6, 0.5, function* (a) { for (const [f, n, v, o] of [[4300, 11, 1, 0], [4760, 8, 0.6, 0.21], [3920, 5, 0.42, 0.37]]) { for (let i = 0; i < n; i++) { const t = o + (i * 6) / n + any(0, 0.05); for (let k = 0; k < 4; k++) slide(a, t + k * 0.027, 0.021, v * (0.7 + 0.1 * k), f * 0.99, f, 1); } yield; } }],
  bird: [0.6, 0.6, function* (a) { let t = 0.01; for (let i = 0; i < 4; i++) { const f = any(2300, 3300); slide(a, t, any(0.05, 0.09), any(0.5, 1), f, f * any(0.75, 1.4), 2); t += any(0.08, 0.15); } yield; }],
  horn: [2.4, 0.7, function* (a) { for (const f of [277.2, 349.2, 415.3]) { reed(a, 0.02, 1.9, 0.4, f, HORN, 0.09, 0.3); yield; } swell(a, 0, 2.2, 0.12, 400, 2600); }],
  drip: [1.1, 0.6, function* (a) { const f = any(700, 1000); [[0, 1], [0.19, 0.4], [0.37, 0.2], [0.58, 0.1]].forEach(([t, v]) => slide(a, 0.01 + t, 0.06, v, f, f * 1.7, 3)); yield; }],
  gong: [3.2, 0.7, function* (a) { for (const [m, v, l] of [[1, 1, 3], [2.0, 0.5, 2.2], [2.76, 0.45, 1.8], [5.4, 0.2, 0.9]]) { slide(a, 0.01, l, v, 330 * m, 330 * m, 5); yield; } }],
};
export function* row(n) { const [len, vol, f] = BEDS[n], a = new Float32Array(Math.round(len * B)); yield* f(a); let m = 1e-6; for (const x of a) m = Math.max(m, Math.abs(x)); for (let i = 0; i < a.length; i++) a[i] *= vol / m; return a; }

// where it comes from: loudness, metres until it is half as loud, points or [x0, x1, z0, z1, y] of a water
const LAKE = [[-86, 86, 104, 176, -2.7], [-300, 300, 176, 332, -2.9], [-74, -42, -13.5, -10.5, 0], [-10.5, 10.5, -10.5, 10.5, -10]], CISTERN = [-24, 24, 42.4, 80];
let SPOTS; onMap(({ k, LAMPS }) => { SPOTS = k !== 'city' ? [{ n: 'fair', v: 0.16, far: 16, at: [[78, 4, 62]], tune: true }, { n: 'water', v: 0.10, far: 7, at: [[0, 0, 62]], in: [[-18, 18, 48, 76, -0.5]] }, { n: 'reel', v: 0.08, far: 7, at: [[0, 4, -43]] }, { n: 'fire', v: 0.12, far: 5, at: [[62, 1, -62], [-78, 3, 0]] }, { n: 'crickets', v: 0.03 }] : [
  { n: 'fair', v: 0.15, far: 15, at: [[134.5, 3, 50]], tune: true }, { n: 'water', v: 0.10, far: 6, at: [[0, 1, 48.4]], in: LAKE }, { n: 'engine', v: 0.11, far: 8, at: [[51.5, 1.5, -133.3], [-51.5, 1.5, -133.3]] },
  { n: 'loom', v: 0.08, far: 8, at: [[120, 1.4, -168], [145, 1.4, -168], [168, 1.4, -120], [168, 1.4, -145]] }, { n: 'reel', v: 0.09, far: 6, at: [[139.5, 7, -50]] },
  { n: 'fire', v: 0.12, far: 4, at: [...LAMPS.filter((l) => l.c === 'fire' && l.y < 4).map((l) => [l.x, l.y, l.z]), [109.2, 1, 157], [157, 1, 109.2]] }, { n: 'crickets', v: 0.045 },
]; });
const made = {}; let work = null; // rows, and later the sounds made of them. Kept for the next table
function cook() { // four thousandths of a second, then a rest
  const names = Object.keys(BEDS).filter((n) => !made[n]); let n = '', it = null;
  const go = () => { const end = performance.now() + 4; do { if (!it) { n = names.shift(); if (!n) return; it = row(n); } const r = it.next(); if (r.done) { made[n] = { a: r.value }; it = null; } } while (performance.now() < end); setTimeout(go, 34); }; go();
}
export class Around {
  constructor(ears) { this.ears = ears; this.on = {}; this.wait = 0; this.next = { bird: 4, horn: 14, drip: 1, gong: 9 }; }
  sound(c, n) { const m = made[n]; if (!m) return null; if (!m.b) { m.b = c.createBuffer(1, m.a.length, B); m.b.getChannelData(0).set(m.a); m.a = null; } return m.b; }
  // from where, seen from the ears: how far, how much to the left or right
  from(p, x, y, z, yaw) { const dx = p[0] - x, dy = p[1] - y, dz = p[2] - z, d = Math.hypot(dx, dy, dz); return [d, d < 1 ? 0 : clamp((-(dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d) * Math.min(1, d / 5), -0.8, 0.8)]; }
  // dark: 0 evening, 1 night. menu: people choose, there is music already
  tick(dt, dark, menu) {
    work ||= setTimeout(cook, 800); if ((this.wait -= dt) > 0) return; const step = 0.2 - this.wait; this.wait = 0.2; const { x, y, z, yaw } = this.ears, c = this.ears.ctx(); if (!c || !Number.isFinite(x + y + z + yaw)) return; const now = c.currentTime, deep = y < -3.2 ? 0.3 : 1;
    for (const s of SPOTS) {
      let d = 0, pan = 0; if (s.at) { let best = 1e9, p = null; for (const q of s.at) { const l = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (l < best) { best = l; p = q; } } for (const [x0, x1, z0, z1, h] of s.in || []) { const q = [clamp(x, x0, x1), h, clamp(z, z0, z1)], l = (q[0] - x) ** 2 + (h - y) ** 2 * 0.5 + (q[2] - z) ** 2; if (l < best) { best = l; p = q; } } [d, pan] = this.from(p, x, y, z, yaw); }
      const v = s.n === 'crickets' ? s.v * clamp1(dark * 1.6 - 0.3) * deep : (s.v / (1 + (d / s.far) ** 2)) * (s.tune && menu ? 0 : 1) * (deep < 1 && !(s.in && d < 12) ? deep : 1), l = this.on[s.n];
      if (v < 0.004) { if (l) this.off(s.n, now); continue; } const b = l ? null : this.sound(c, s.n); if (!l && !b) continue;
      const q = l || this.start(c, s.n, b); q.v.gain.setTargetAtTime(v, now, 0.3); if (s.at) q.f.frequency.setTargetAtTime(clamp(7800 / (1 + d * 0.06), 700, 7800), now, 0.3); if (q.q) q.q.pan.setTargetAtTime(pan, now, 0.25);
    }
    for (const n in this.next) if ((this.next[n] -= step) <= 0) this.chance(c, n, x, y, z, yaw, dark, deep);
  }
  chance(c, n, x, y, z, yaw, dark, deep) { if (M.k !== 'city') { this.next[n] = 9; return; } // now and then: a bird, a train, a drop of water, a bell by the lake
    let p = null, v = 0, far = 10, rate = 1; const t = Math.random() * TAU;
    if (n === 'bird') { this.next[n] = any(5, 15); if (dark < 0.5 && deep === 1) { p = [x + Math.sin(t) * any(12, 26), y + 5, z + Math.cos(t) * any(12, 26)]; v = 0.06; far = 18; rate = any(0.8, 1.15); } }
    else if (n === 'horn') { this.next[n] = any(45, 85); p = [Math.random() < 0.5 ? 60 : -60, 4, -134]; v = 0.16; far = 34; rate = any(0.94, 1.03); }
    else if (n === 'drip') { this.next[n] = any(0.7, 2.6); if (y < -2.5 && x > CISTERN[0] && x < CISTERN[1] && z > CISTERN[2] && z < CISTERN[3]) { p = [x + Math.sin(t) * 7, y, z + Math.cos(t) * 7]; v = 0.09; far = 9; rate = any(0.75, 1.3); } }
    else { this.next[n] = any(28, 60); p = [-44, 4, 128]; v = 0.12; far = 26; rate = any(0.97, 1.02); }
    const b = p && this.sound(c, n); if (!b) return; const [d, pan] = this.from(p, x, y, z, yaw); v /= 1 + (d / far) ** 2; if (v < 0.006) return; const o = this.start(c, n, b, false); o.s.playbackRate.value = rate; o.v.gain.value = v; o.f.frequency.value = clamp(7800 / (1 + d * 0.03), 900, 7800); if (o.q) o.q.pan.value = pan;
  }
  start(c, n, b, round = true) { const s = c.createBufferSource(), w = this.ears.way(); s.buffer = b; s.loop = round; w.v.gain.value = 0; s.connect(w.f); w.s = s; if (round) { this.on[n] = w; s.start(0, Math.random() * b.duration); } else { s.onended = () => w.v.disconnect(); s.start(); } return w; }
  off(n, now) { const l = this.on[n]; delete this.on[n]; l.v.gain.setTargetAtTime(0, now, 0.25); l.s.stop(now + 1.6); l.s.onended = () => l.v.disconnect(); }
  stop() { for (const n in this.on) { const l = this.on[n]; try { l.s.stop(); } catch { /* has stopped */ } l.v.disconnect(); } this.on = {}; }
}
