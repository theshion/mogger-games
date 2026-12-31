// Paint Job: everybody on the screen. The server says a few times a second where they are; here they walk on smoothly in between. The own player is drawn from what the phone knows.
import { BOX, STALLS, SEATS, UP } from './map.js';
import { ACT, LOOKS_ } from './play.js';

const TAU = Math.PI * 2, { hypot, sin, cos, abs, min, max, exp } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, k) => a + (b - a) * k, soft = (dt, k) => 1 - exp(-dt * k), turnTo = (a, b) => { const d = b - a; return d - Math.round(d / TAU) * TAU; };
const CARRIED = new Set([ACT.held, ACT.struggle]), NEAR = 150, FAR = 340; // near people are shown this many milliseconds late, so that they never jump; the ones far away come less often and later
export class Crowd {
  constructor(S, folk) { this.S = S; this.folk = folk; this.all = []; this.own = this.make(-1); this.sphere = null; this.n = 0; this.out = new Float32Array(6); }
  make(slot) { const f = this.folk.add(); return { slot, f, l: [], x: 0, y: 0, z: 0, yaw: 0, v: 0, act: 0, fl: 0, held: 0, by: null, late: NEAR, sec: 0, floor: 0, lit: null, n: 0, on: false, seat: null }; }
  // A new match: everybody in the row gets their face. The own place in the row stays empty, the own player is drawn apart
  cast(looks) { this.all.forEach((o) => { o.l = []; o.on = false; o.f.on = false; o.by = null; }); looks.forEach((c, i) => { const o = (this.all[i] ||= this.make(i)); o.f.look = c >> 2; o.f.tint = c & 3; o.look = c; }); this.count = looks.length; this.cards = looks; }
  at(slot) { if (slot === this.S.slot) return this.own; const o = this.all[slot]; return o?.on ? o : null; }
  list() { return this.all.filter((o) => o.on && o.slot < this.count); }
  sits(x, z) { return this.all.some((o) => o.on && o.act === ACT.sit && hypot(o.x - x, o.z - z) < 0.5); }
  take(b64, q) { // nine bytes for everybody who is told of
    const u = atob(b64), S = this.S; for (let i = 0; i + 8 < u.length; i += 9) {
      const c = (k) => u.charCodeAt(i + k), o = this.all[c(0)]; if (!o) continue; const a = c(7), r = { q, x: (c(1) * 256 + c(2)) / 100 + BOX.x0, z: (c(3) * 256 + c(4)) / 100 + BOX.z0, y: c(5) / 16 - 0.3, a: (c(6) / 256) * TAU, act: a & 31, fl: a >> 5, h: c(8) };
      const f = S.world.floor(r.x, r.y, r.z, 0.16, 0.05); if (f && abs(f.y - r.y) < 0.14 && !(r.fl & 1)) r.y = f.y; r.floor = f ? f.y : 0;
      if (r.act === ACT.sit) { const s = this.stall(r); if (s) { r.x -= sin(s.a) * 0.42; r.z -= cos(s.a) * 0.42; } }
      const b = o.l.at(-1); if (b && b.q >= q) { if (b.q === q) o.l.pop(); else if (b.q - q > 2000) o.l = []; else continue; } if (b && (hypot(r.x - b.x, r.z - b.z) > 6 || abs(r.y - b.y) > 4.5)) o.l = []; o.l.push(r); if (o.l.length > 9) o.l.shift(); if (!o.on) { o.on = true; o.l = [r]; o.late = NEAR; }
      o.act = r.act; o.gap = b ? min(500, q - b.q) : 264; o.sec = S.stage.part(r.x, r.y + 0.5, r.z); o.lit = Float32Array.from(S.stage.breath(r.x, r.y + 1, r.z, this.out));
    }
  }
  put(slot, r) { const o = this.all[slot]; if (!o) return; o.l.push(r); if (o.l.length > 9) o.l.shift(); o.on = true; o.act = r.act; o.gap = 66; o.sec = this.S.stage.part(r.x, r.y + 0.5, r.z); o.lit = Float32Array.from(this.S.stage.breath(r.x, r.y + 1, r.z, this.out)); r.floor = this.S.world.floor(r.x, r.y, r.z, 0.2)?.y ?? 0; }
  stall(r) { return STALLS.find((s) => abs(s.y - r.y) < 1 && hypot(s.x - r.x, s.z - r.z) < 0.5); }
  closest(x, y, z, far) { let best = null, l = far; const all = [this.own, ...this.all]; for (const o of all) { if (!o.on || abs(o.y - y) > 1.5) continue; const d = hypot(o.x - x, o.z - z); if (d < l) { l = d; best = o; } } return best; }

  // now: the clock of the match in milliseconds
  frame(dt, now, cam) {
    const S = this.S, e = cam.position, seen = S.watching() ? S.slotOf(S.watch) : -1; this.n++; for (const o of this.all) {
      const f = o.f; if (!o.on || o.slot >= this.count || (o.slot === S.slot && !S.watching())) { f.on = false; continue; }
      const want = o.gap > 160 ? FAR : NEAR; o.late += clamp(want - o.late, -dt * 160, dt * 420); const t = now - o.late, l = o.l; let p = l[0], n = l[0]; for (let j = l.length - 1; j >= 0; j--) if (l[j].q <= t) { p = l[j]; n = l[j + 1] || l[j]; break; }
      const span = n.q - p.q, k = span ? clamp((t - p.q) / span) : 0; let x = mix(p.x, n.x, k), y = mix(p.y, n.y, k), z = mix(p.z, n.z, k); const a = p.a + turnTo(p.a, n.a) * k, q = k < 0.5 ? p : n, sp = span ? hypot(n.x - p.x, n.z - p.z) / (span / 1000) : 0;
      if (!span && t - p.q < 130 && o.v > 0.5 && l.length > 1) { const w = l.at(-2), d = max(1, p.q - w.q); x += ((p.x - w.x) / d) * (t - p.q); z += ((p.z - w.z) / d) * (t - p.q); } // a word is missing: on the same way for a moment
      o.v += ((sp || (t - p.q < 130 ? o.v : 0)) - o.v) * soft(dt, 12); o.x = x; o.y = y; o.z = z; o.yaw = a; o.fl = q.fl; o.held = q.h; o.pose = q.act;
      if (CARRIED.has(q.act)) this.lift(o, dt); else o.by = null; const lt = o.lit; if (lt) for (let i = 0; i < 3; i++) { const w = soft(dt, 5); f.light[i] += (lt[i] - f.light[i]) * w; f.from[i] += (lt[3 + i] - f.from[i]) * w; }
      const crewed = S.mates.has(o.slot); Object.assign(f, { on: true, x: o.x, y: o.y, z: o.z, yaw: f.fresh ? a : f.yaw + turnTo(f.yaw, o.yaw) * soft(dt, 16), v: o.v, act: q.act, held: q.h, air: q.fl & 1, low: q.fl & 2 ? 1 : 0, floor: o.by != null ? o.y - 1.62 : mix(p.floor, n.floor, k), mark: o.slot === seen ? 2 : crewed ? 1 : 0, glow: S.aim === o.slot ? 1 : 0, talk: S.talks(o.slot), quick: 11 });
      const d = hypot(o.x - e.x, o.z - e.z); f.fade = abs(o.y + 0.9 - e.y) < 1.3 ? clamp((d - 0.42) / 0.55) : 1; if (S.front) this.shade(o, f, S.front); f.keep = q.h && (d < 45 || q.h === 10) ? (o.keep ||= new Float32Array(36)) : null; if (f.fresh) for (let i = 0; i < 3 && lt; i++) { f.light[i] = lt[i]; f.from[i] = lt[3 + i]; }
    }
  }
  lift(o, dt) { // somebody over a shoulder goes where that shoulder goes
    let c = o.by != null ? this.at(o.by) : null; if (!c || c.held !== 11 || hypot(c.x - o.x, c.z - o.z) > 3) { o.by = null; let l = 2; for (const q of [this.own, ...this.all]) { if (!q.on || q.held !== 11) continue; const d = hypot(q.x - o.x, q.z - o.z); if (d < l) { l = d; o.by = q.slot; c = q; } } } if (!c || o.by == null) return; o.x = c.x; o.y = c.y + 1.62; o.z = c.z; o.yaw = c.yaw; void dt;
  }
  // Whoever stands between the knife and the eye is only a shade, so that one sees what one does and still knows that somebody is there
  shade(o, f, { F, D, k }) { const x = o.x - F.x, z = o.z - F.z, u = x * sin(F.a) + z * cos(F.a), v = x * cos(F.a) - z * sin(F.a); if (abs(o.y - F.y) < 2.6 && u > -0.2 && u < D + 0.6 && abs(v) < F.w / 2 + 0.45) f.fade = min(f.fade, 1 - 0.8 * k); }
  // The own player. p: { x, y, z, yaw, v, act, air, low, held, fade }
  self(dt, p) {
    const o = this.own, S = this.S, f = o.f; o.on = !p.off; o.slot = S.slot; if (p.off) { f.on = false; return; } const c = S.g.slot >= 0 && this.cards ? this.cards[S.slot] : S.guard ? (LOOKS_ + (S.g.look || 0)) * 4 : (S.g.look || 0) * 4; f.look = c >> 2; f.tint = c & 3; let { x, z } = p; if (p.act === ACT.sit && p.stall) { x -= sin(p.yaw) * 0.42; z -= cos(p.yaw) * 0.42; }
    Object.assign(o, { x, y: p.y, z, yaw: p.yaw, v: p.v, act: p.act, held: p.held, by: null }); const l = S.stage.breath(x, p.y + 1, z, this.out), w = f.fresh ? 1 : soft(dt, 6); for (let i = 0; i < 3; i++) { f.light[i] += (l[i] - f.light[i]) * w; f.from[i] += (l[3 + i] - f.from[i]) * w; }
    o.sec = S.stage.part(x, p.y + 0.5, z); Object.assign(f, { on: true, x, y: p.y, z, yaw: p.yaw, v: p.v, act: p.act, held: p.held, air: p.air ? 1 : 0, low: p.low ? 1 : 0, floor: p.floor, fade: p.fade, mark: 2, glow: 0, talk: S.talks(S.slot), quick: 15, keep: p.held ? (o.keep ||= new Float32Array(36)) : null });
  }
  // The picture at the end has its own people: whoever stands there from the match is not drawn
  hush(on) { if (!on) return; const S = this.S, [x, z] = S.room.at || [0, 0], who = new Set(S.g.who || []); for (const o of [this.own, ...this.all]) if (o === this.own || who.has(o.slot) || hypot(o.x - x, o.z - z) < 7) o.f.on = false; }
  see(T) { const S = this.S, s = (this.sphere ||= new T.Sphere(new T.Vector3(), 1.35)); return (f) => { const o = this.by.get(f); if (!o) return true; /* somebody of the choosing room or of the last picture */ if (o === this.own) return true; if (!S.stage.sees(o.sec) && !f.mark) return false; s.center.set(f.x, f.y + 0.95, f.z); return S.stage.fr.intersectsSphere(s); }; }
  get by() { if (this.map_?.size !== this.folk.all.length) this.map_ = new Map([[this.own.f, this.own], ...this.all.map((o) => [o.f, o])]); return this.map_; }
  // What they hold is drawn after their hands are known
  things(rig) { for (const o of [this.own, ...this.all]) { const f = o.f; if (!f.on || !f.keep || (!f.seen && o !== this.own)) continue; if (o.held === 10) rig.above(f); else if (o.held && o.held < 10) rig.hand(f, o.held); } }
  clear() { for (const o of [this.own, ...this.all]) { o.on = false; o.f.on = false; o.l = []; } }
}
export { UP, SEATS };
