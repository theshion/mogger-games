// Quiet Hours: everybody else. The server says many times a second where they are; here they walk on smoothly in between. Also their torches, the crowd from behind, crackers in the air and the helicopter.
import * as T from '../vendor/three.module.min.js';
import { ACT, FOE, FOES, clamp, way } from './play.js';
import { line, along } from './nav.js';

const TAU = Math.PI * 2, { PI, hypot, sin, cos, abs, min, max, exp, tan, acos } = Math, mix = (a, b, k) => a + (b - a) * k, soft = (dt, k) => 1 - exp(-dt * k), turnTo = (a, b) => { const d = b - a; return d - Math.round(d / TAU) * TAU; };
const LATE = 140, KITS = { watch: 'watch', rider: 'rider', aunty: 'aunty', collect: 'collector', band: 'bandsman', plumber: 'plumber', laundry: 'sheet', sec: 'secretary' }; void tan; void acos;
export const kitsOf = (floor) => [...new Set(floor.events.map((e) => KITS[e.foe]).filter(Boolean))];
const V = () => new T.Vector3(), v0 = V(), v1 = V(), q0 = new T.Quaternion(), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0);

export class Crowd {
  constructor(S, stage, folk) { this.S = S; this.stage = stage; this.folk = folk; this.men = new Map(); this.zeds = new Map(); this.mob = { on: false, s: 0, to: 0, v: 4.2, f: -1, P: null, all: [] }; this.toss = new Map(); this.flash = []; this.pool = []; this.heli = { k: 0, at: null, in: 99, land: false, gone: 0, spin: 0 }; this.mad = new Set(); }
  clear() { for (const k of [...this.folk.list.keys()]) this.folk.drop(k); this.men.clear(); this.zeds.clear(); this.mob.on = false; this.mob.P = null; this.mob.all = []; for (const t of this.toss.values()) { t.x.visible = false; this.pool.push(t.x); } this.toss.clear(); this.flash.length = 0; this.mad.clear(); this.heli.gone = 0; this.heli.in = 99; this.heli.land = false; }
  put(M, key, r, q) { let o = M.get(key); if (!o) M.set(key, (o = { key, l: [], x: r.x, y: r.y, z: r.z, yaw: r.a, vx: 0, vy: 0, vz: 0, at: null, v: 0 })); const b = o.l.at(-1); if (b && b.q >= q) { if (b.q - q > 2000) o.l = []; else if (b.q === q) o.l.pop(); else return o; } if (b && hypot(r.x - b.x, r.z - b.z) > 5) o.l = []; o.l.push(r); if (o.l.length > 8) o.l.shift(); o.seen = q; o.fl = r.fl; o.act = r.act; return o; }
  // Eleven bytes for everybody: who, where, how they stand
  people(b64, q) { const u = atob(b64); for (let i = 0; i + 10 < u.length; i += 11) { const c = (k) => u.charCodeAt(i + k); this.put(this.men, c(0), { q, x: (c(1) * 256 + c(2)) / 100 - 327.68, z: (c(3) * 256 + c(4)) / 100 - 327.68, y: (c(5) * 256 + c(6)) / 100 - 10, a: (c(7) / 256) * TAU, p: (c(8) / 255 - 0.5) * PI, act: c(9), fl: c(10) }, q); } for (const [k, o] of this.men) if (o.seen < q - 900) this.gone(this.men, k, `p${k}`); }
  ghosts(b64, q) { const u = b64 ? atob(b64) : ''; for (let i = 0; i + 10 < u.length; i += 11) { const c = (k) => u.charCodeAt(i + k), o = this.put(this.zeds, c(0), { q, x: (c(2) * 256 + c(3)) / 100 - 327.68, z: (c(4) * 256 + c(5)) / 100 - 327.68, y: (c(6) * 256 + c(7)) / 100 - 10, a: (c(8) / 256) * TAU, p: 0, act: c(9), fl: 0, more: c(10) }, q); o.kind = c(1); o.more = c(10); } for (const [k, o] of this.zeds) if (o.seen < q - 420) { this.gone(this.zeds, k, `z${k}`); this.mad.delete(k); } }
  gone(M, k, key) { M.delete(k); this.folk.drop(key); }
  meeting(c) { const m = this.mob; if (!c) { m.on = false; return; } if (!m.on || m.f !== c[0]) { m.on = true; m.f = c[0]; m.P = null; m.s = c[1] / 100; } m.to = c[1] / 100; m.go = !!c[2]; }
  crackers(l) { const now = new Set(); for (const [id, x, y, z, lit] of l || []) { now.add(id); let t = this.toss.get(id); if (!t) { const m = this.pool.pop() || this.stage.loose('icracker'); this.toss.set(id, (t = { x: m, p: [x / 50, y / 50, z / 50], a: Math.random() * 6 })); } t.to = [x / 50, y / 50, z / 50]; t.lit = lit; } for (const [id, t] of this.toss) if (!now.has(id)) { t.x.visible = false; this.pool.push(t.x); this.toss.delete(id); } }

  move(o, t, dt) { // where somebody is right now, between two words of the server
    const l = o.l; if (!l.length) return; let p = l[0], n = l[0]; for (let j = l.length - 1; j >= 0; j--) if (l[j].q <= t) { p = l[j]; n = l[j + 1] || l[j]; break; } const span = n.q - p.q, k = span ? clamp((t - p.q) / span) : 0; let x = mix(p.x, n.x, k), y = mix(p.y, n.y, k), z = mix(p.z, n.z, k); o.yaw = p.a + turnTo(p.a, n.a) * k; o.pitch = mix(p.p, n.p, k);
    if (span) { const s = 1000 / span; o.vx = (n.x - p.x) * s; o.vy = (n.y - p.y) * s; o.vz = (n.z - p.z) * s; } else if (t - p.q < 180) { const e = (t - p.q) / 1000; x += o.vx * e; z += o.vz * e; } else { const e = exp(-dt * 9); o.vx *= e; o.vy *= e; o.vz *= e; } // a word is missing: on the same way for a moment
    const q = k < 0.5 ? p : n; o.pose = q.act; o.flag = q.fl; o.x = x; o.y = y; o.z = z; o.v = hypot(o.vx, o.vz); o.at = this.stage.tower.roomAt(x, y + 0.3, z, o.at ?? this.S.at);
  }
  // now: the clock of the match in milliseconds
  frame(dt, now, cam) {
    const S = this.S, F = this.folk, t = now - LATE, g = S.g, out = []; this.t = (this.t || 0) + dt;
    for (const [s, o] of this.men) {
      this.move(o, t, dt); const f = F.get(`p${s}`), [c, k] = g.look[s] || [0, 0], dead = !!(o.flag & 32) || (g.phase === 'end' && g.won === 'zombies'); f.dress(null, { id: s, c, k, dead }); const sit = S.parts.crew?.[s]?.[5] ?? -1, own = s === S.seat && !S.watching() && !S.posing, eye = S.watching() && s === S.watch; o.seat = s; o.down = o.pose === ACT.down; o.dead = dead; o.sits = sit >= 0; o.lamp = !dead && !!(o.flag & 8) && !(o.flag & 64) && !o.down && !o.sits;
      f.place(o.at, dt); f.update(dt, { x: o.x, y: o.y, z: o.z, yaw: o.yaw, pitch: o.pitch, vx: o.vx, vy: o.vy, vz: o.vz, air: o.flag & 1, low: o.flag & 2, act: o.pose, lamp: o.lamp, hidden: own || eye || sit >= 0 || S.alone }); o.f = f; if (!own && !eye && o.f.on) { f.head(v0); o.hx = v0.x; o.hy = v0.y; o.hz = v0.z; } else { o.hx = o.x; o.hy = o.y + 1.65; o.hz = o.z; } if (!own) { out.push(o); if (f.tap && o.sits === false) this.tap(o, dead ? 'drag' : 'step'); }
    }
    S.crew = out;
    for (const [id, o] of this.zeds) { this.move(o, t, dt); const f = F.get(`z${id}`); f.dress(o.kind, { id, n: o.kind === FOE.band || o.kind === FOE.laundry ? o.more : 0 }); f.place(o.at, dt); f.update(dt, { x: o.x, y: o.y, z: o.z, yaw: o.yaw, pitch: 0, vx: o.vx, vy: o.vy, vz: o.vz, act: o.pose, more: o.more, lamp: o.kind === FOE.watch }); o.f = f; if (f.tap) this.tap(o, o.kind === FOE.sec || o.kind === FOE.watch ? 'boot' : 'drag'); }
    this.march(dt); this.fly(dt); this.copter(dt); for (const q of this.flash) q.t -= dt; this.flash = this.flash.filter((q) => q.t > 0);
  }
  tap(o, k) { const d = hypot(o.x - this.S.ear[0], o.z - this.S.ear[2]); if (d < 15 && abs(o.y - this.S.ear[1]) < 3.5) this.S.sfx(k === 'step' ? `step${(Math.random() * 4) | 0}` : k, { vol: k === 'step' ? (o.v > 3 ? 0.34 : o.flag & 2 ? 0.05 : 0.15) : k === 'boot' ? 0.5 : 0.3, at: [o.x, o.y, o.z], far: k === 'boot' ? 6 : 4, rate: 0.9 + Math.random() * 0.2, dull: o.at !== this.S.at && !this.S.isOpen(max(o.at, this.S.at)) }); }

  // The society meeting: a handful of them leads, the rest is noise and light
  march(dt) {
    const m = this.mob, F = this.folk, N = F.low ? 7 : 13, tw = this.stage.tower; if (!m.on) { if (m.all.length) { m.all.forEach((_, i) => F.drop(`m${i}`)); m.all = []; } return; } const a = m.f * 5; if (!m.P) { for (let i = a; i < a + 4; i++) if (!tw.rooms[i]?.nav) return; m.P = line(tw, a, a + 3); }
    const d = m.to - m.s, was = m.s; m.s += m.go ? clamp(d, -4 * dt, 9 * dt) * 0.5 + (d > 0 ? min(d, 5.5 * dt) * 0.5 : 0) : 0; if (abs(d) > 6) m.s = m.to; m.v += ((m.s - was) / dt - m.v) * soft(dt, 6);
    for (let i = 0; i < N; i++) { const o = (m.all[i] ||= { off: (i % 3) - 1 + (Math.random() - 0.5) * 0.7, lag: (i / 3) * 0.95 + Math.random() * 0.5, kind: FOE.crowd, at: a }); const s = m.s - o.lag, f = F.get(`m${i}`); f.dress(FOE.crowd, { id: i * 5 + 2 }); if (s < 0.1) { f.on = false; o.on = false; continue; } const [x, z, r, ang] = along(m.P, s), R = tw.rooms[r], nx = cos(ang), nz = -sin(ang); let e = o.off * 0.62; while (abs(e) > 0.06 && !R.nav.ok[R.nav.cell(x + nx * e, z + nz * e)]) e *= 0.7; o.e = mix(o.e ?? e, e, soft(dt, 5)); o.x = x + nx * o.e; o.z = z + nz * o.e; o.y = R.y + R.nav.h[R.nav.cell(o.x, o.z)]; o.at = r; o.on = true; f.place(r, dt); f.update(dt, { x: o.x, y: o.y, z: o.z, yaw: ang + sin(this.t * 2 + i) * 0.12, pitch: 0, vx: sin(ang) * m.v, vy: 0, vz: cos(ang) * m.v, act: i < 6 ? ACT.reach : 0 }); o.f = f; if (f.tap && i % 2 === 0) this.tap({ ...o, v: m.v, flag: 0 }, 'drag'); }
  }
  lead() { const m = this.mob; return m.on && m.P ? along(m.P, max(0.1, m.s)) : null; }

  fly(dt) { for (const t of this.toss.values()) { const k = soft(dt, 18), d = hypot(t.to[0] - t.p[0], t.to[1] - t.p[1], t.to[2] - t.p[2]); for (let i = 0; i < 3; i++) t.p[i] += (t.to[i] - t.p[i]) * k; t.a += d * 9; const R = this.stage.tower.roomAt(t.p[0], t.p[1] + 0.2, t.p[2], this.S.at), s = this.stage.slotAt(R); t.x.visible = s != null; if (s == null) continue; t.x.who.set(s, s, 0, 1); q0.setFromAxisAngle(X, t.a).premultiply(v1q.setFromAxisAngle(Y, t.a * 0.3)); t.x.matrix.compose(v0.set(t.p[0], t.p[1] + 0.04, t.p[2]), q0, v1.set(1, 1, 1)); t.x.matrixWorld.copy(t.x.matrix); this.S.sparks?.fuse(t.p[0], t.p[1] + 0.14, t.p[2]); } }
  bang(x, y, z) { this.flash.push({ x, y: y + 0.3, z, t: 0.16, T: 0.16, k: 9, room: this.stage.tower.roomAt(x, y + 0.3, z, this.S.at) }); }

  // The helicopter comes in over the town, lands, and leaves again
  copter(dt) {
    const h = this.heli, P = this.S.pad; if (!P || (h.in > 11 && !h.land && !h.gone)) { if (h.x) h.x.visible = h.r.visible = false; h.on = false; return; } if (!h.x) { h.x = this.stage.loose('heli', { size: 2 }); h.r = this.stage.loose('rotor', { size: 2 }); } if (h.land || h.gone) h.k = min(1, h.k + dt / 2.5); else { h.in = max(0, h.in - dt); h.k = clamp(1 - h.in / 11); } if (h.gone) h.gone += dt;
    const u = 1 - (1 - min(1, h.k)) ** 2, far = 1 - u, g = h.gone ? h.gone ** 1.7 : 0, sway = sin(this.t * 1.1) * 0.12 * (h.land && !h.gone ? 0.1 : 1), x = P[0] + far * 52 + g * 1.9, z = P[2] - far * 66 + g * 3.4, y = P[1] + 0.02 + far * 21 + (h.land && !h.gone ? 0 : 0.5 * min(1, far * 30 + (h.gone ? 1 : 0))) + g * 1.25, yaw = h.gone ? mix(0.45, 0.52, min(1, h.gone)) : mix(0.45, -0.66, min(1, far * 2.2)); h.p = [x, y, z]; h.on = true;
    q0.setFromAxisAngle(Y, yaw).multiply(v1q.setFromAxisAngle(X, h.gone ? min(0.26, h.gone * 0.12) : -0.14 * min(1, far * 6) * (far > 0.02 ? 1 : 0))); h.x.matrix.compose(v0.set(x, y + sway, z), q0, v1.set(1, 1, 1)); h.x.matrixWorld.copy(h.x.matrix); h.spin += dt * 31; v0.set(0, 2.5, 0); h.r.matrix.copy(h.x.matrix).multiply(m0.makeRotationY(h.spin).setPosition(v0)); h.r.matrixWorld.copy(h.r.matrix); const s = this.stage.slotAt(this.S.last) ?? this.stage.slotAt(this.S.at); h.x.visible = h.r.visible = s != null; if (s != null) { h.x.who.set(s, s, 0, 1); h.r.who.set(s, s, 0, 1); }
  }

  // Which torches the picture gets besides the own one: what is dangerous first, then who is close
  lights(cam, n = 3, skip = -1) {
    const e = cam.position, l = [], S = this.S, see = new Set(this.stage.seen), ok = (at) => see.has(at) || abs(at - S.at) < 2; for (const q of this.flash) l.push([0, { x: q.x, y: q.y, z: q.z, d: [0, 1, 0], c: [1, 0.72, 0.38], k: q.k * (q.t / q.T), edge: -1, far: 14, room: q.room }]);
    for (const [id, o] of this.zeds) { if (!o.f?.on || !ok(o.at)) continue; const d = hypot(o.x - e.x, o.z - e.z); if (o.kind === FOE.watch) { const a = o.yaw + (o.more / 127 - 1) * 1.2, mad = this.mad.has(id), p = o.f.lens(v0, v1) ? v0 : v0.set(o.x, o.y + 1.2, o.z), D = way(a, -0.10); l.push([d * 0.3, { x: p.x, y: p.y, z: p.z, d: D, c: mad ? [1, 0.20, 0.10] : [1, 0.84, 0.46], k: mad ? 3.6 : 3, edge: cos(0.54), far: 15, room: o.at, cone: 9 }]); } else if (o.kind === FOE.rider && o.pose === ACT.ride) { const D = way(o.yaw, -0.05); l.push([d * 0.3, { x: o.x + D[0] * 0.75, y: o.y + 0.92, z: o.z + D[2] * 0.75, d: D, c: [1, 0.94, 0.78], k: 5, edge: cos(0.50), far: 24, room: o.at, cone: 12 }]); } }
    for (const o of this.men.values()) { if (!o.lamp || !o.f?.on || o.seat === skip || (o.seat === S.seat && !S.watching() && !S.posing) || !ok(o.at)) continue; if (!o.f.lens(v0, v1)) continue; const d = hypot(o.x - e.x, o.z - e.z); if (d < 26) l.push([d + 1, { x: v0.x, y: v0.y, z: v0.z, d: [v1.x, v1.y, v1.z], c: [1, 0.93, 0.80], k: 2.1, edge: cos(0.50), far: 15, room: o.at, cone: 6.5 }]); }
    const h = this.heli; if (h.on && S.pad && h.k > 0.05) { const P = S.pad, [x, y, z] = h.p, dx = P[0] - x + sin(this.t * 0.8) * 2.4, dy = P[1] - y - 0.1, dz = P[2] - z + cos(this.t * 0.7) * 2.4, q = hypot(dx, dy, dz) || 1; if (!h.land && !h.gone && dy < -1.5) l.push([2, { x, y: y + 0.4, z, d: [dx / q, dy / q, dz / q], c: [0.80, 0.90, 1], k: 34, edge: cos(0.20), far: 90, room: S.last, cone: 46 }]); }
    return l.sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]);
  }
  nearest(kind) { let best = null, d = 1e9; for (const o of this.zeds.values()) if (o.kind === kind) { const l = hypot(o.x - this.S.ear[0], (o.y - this.S.ear[1]) * 2, o.z - this.S.ear[2]); if (l < d) { d = l; best = o; } } return best; }
  seat(s) { return this.men.get(s) || null; }
  free() { for (const t of this.toss.values()) t.x.gone(); for (const x of this.pool) x.gone(); this.heli.x?.gone(); this.heli.r?.gone(); }
}
const v1q = new T.Quaternion(), m0 = new T.Matrix4(); void FOES;
