// Paint Job: what moves in the museum and is no person. Doors, drawers, tools on the floor and in hands, rolls in the air, the van, the mobile in the atrium.
import { DOORS, BOXES, VANS, UP } from './map.js';
import { ITEMS, IT, ROLLR, fly } from './play.js';
import { at } from './props.js';

const { sin, cos, PI, hypot, abs, max, min, exp } = Math, X = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), soft = (dt, k) => 1 - exp(-dt * k);
const LEAF = { w1: '2f8f92', w2: '2f8f92', e1: '4a78b8', e2: '4a78b8', storage: '6f8a92', workshop: 'a8703e', office: '5f86c2', archive: 'a89a5a', kitchen: '2f9a94', director: '8c5a36', closet: 'd89a4a', back: 'd8743a', fire: 'c8443c' }, STALL = (d) => (d.y > 1 ? 'd23a36' : d.z < 22 ? '2c4a94' : '239a94');
// Where the thing lies that somebody finds in there, seen from the front: to the right, up, forward. And how the moving part moves
const OPEN = { desk: ['deskm', 0.42, 0, 0.60, 0.56], cabinet: ['cabinetm', 0.36, 0, 0.99, 0.42], chest: ['chestm', 0.46, 0, 0.73, 0.60], till: ['tillm', 0.36, 0, 0.77, 0.50], locker: ['lockerm', 0, 0.02, 1.12, 0.10, -0.385, 0, 0.25, 1.85], cupboard: ['cupboardm', 0, -0.30, 0.60, 0.12, -0.59, 0, 0.27, 1.9], safe: ['safem', 0, 0.05, 0.58, 0.10, -0.35, 0, 0.27, 1.8], crate: ['cratem', 0, 0, 0.84, 0.02, 0, 0.885, -0.45, 0] };
export const inside = (b, o = []) => { const [, , u, y, f] = OPEN[b.n], c = cos(b.a), s = sin(b.a); o[0] = b.x + u * c + f * s; o[1] = b.y + y; o[2] = b.z - u * s + f * c; return o; };
// How a thing lies on the floor: lifted by, tilted by
const LIES = { camera: [0.10, 0], paint: [0.055, PI / 2], knife: [0.025, PI / 2], tape: [0.035, 0], canvas: [0.06, 0], fake: [0.065, 0], key: [0.025, PI / 2], card: [0.012, -PI / 2], note: [0.02, -PI / 2] };
// How a thing sits in the right hand: moved, turned (around x, then y, then z)
const HELD = { camera: [0, 0, 0.02, 0, 0, 0], paint: [0, 0.03, 0.02, 0.3, 0, 0], knife: [0, 0.05, 0.02, 0.25, 0, 0], tape: [0, 0, 0.03, PI / 2, 0, 0], canvas: [0, 0, 0.02, 0, 0, 0.1], fake: [0, 0, 0.02, 0, 0, 0.1], key: [0, 0.05, 0.03, 0, 0, 0], card: [0, 0, 0.03, 0, 0, 0], note: [0, 0, 0.03, 0, 0, 0] };

export class Rig {
  constructor(S, stage, props) {
    this.S = S; this.stage = stage; this.p = props; this.m = new Float32Array(12); this.l = new Float32Array(6); this.t = 0; this.items = new Map(); this.air = new Map(); this.van = -1; this.glow = -1; this.hot = -1;
    this.doors = DOORS.map((d) => ({ d, e: 0, to: 0, v: 0, way: 1, l: null, t: X(d.kind === 'stall' ? STALL(d) : LEAF[d.k] || 'c8ced4'), part: 0 })); this.boxes = BOXES.map((b) => ({ b, e: 0, to: 0, l: null, t: null }));
    for (const o of this.boxes) { const s = props.D.inst.find((i) => props.D.sets[i[0]].n === o.b.n && hypot(i[1] - o.b.x, i[3] - o.b.z) < 0.1 && abs(i[2] - o.b.y) < 0.5); o.t = s ? props.D.tints[s[8]] : null; }
    for (const o of this.doors) o.part = [stage.part(o.d.x + (o.d.way === 'z' ? 0.7 : 0), o.d.y + 1, o.d.z + (o.d.way === 'x' ? 0.7 : 0)), stage.part(o.d.x - (o.d.way === 'z' ? 0.7 : 0), o.d.y + 1, o.d.z - (o.d.way === 'x' ? 0.7 : 0))];
  }
  light(x, y, z) { return Float32Array.from(this.stage.breath(x, y, z, this.l)); }
  // what the server says
  setDoors(s) { DOORS.forEach((d, i) => { const n = +s[i] || 0, o = this.doors[i], to = n & 1; if (o.to !== to) { o.to = to; if (to) { const p = this.S.closest(d.x, d.y, d.z, 3); if (p) o.way = (d.way === 'x' ? p.z - d.z : p.x - d.x) > 0 ? -1 : 1; } } o.u = n >> 1; }); }
  setBoxes(s, now) { this.boxes.forEach((o, i) => { o.to = +s[i] || 0; if (now) o.e = o.to; }); }
  setItems(l) { const on = new Set(); for (const [id, k, b, x, y, z, a, f] of l) { on.add(id); const o = this.items.get(id) || { id }; Object.assign(o, { k, box: b - 1, f, a: (a / 256) * PI * 2 }); if (b) { const q = inside(BOXES[b - 1]); o.x = q[0]; o.y = q[1]; o.z = q[2]; o.a = BOXES[b - 1].a; } else { o.x = x / 50; o.y = y / 50; o.z = z / 50; if (this.air.has(id)) { const q = this.air.get(id); q.end = [o.x, o.y, o.z]; } } o.l = null; this.items.set(id, o); } for (const id of this.items.keys()) if (!on.has(id)) { this.items.delete(id); this.air.delete(id); } }
  hurl(id, o) { this.air.set(id, { ...o, a: 0, t: 0, end: null, rest: 0 }); }
  get(id) { return this.items.get(id); }
  // How far a door stands open, 0 to 1
  open(i) { return this.doors[i].e; }

  frame(dt, cam) {
    const { stage: G, p: P, m, S } = this, e = cam.position; this.t += dt; const t = this.t, far = (x, y, z) => hypot(x - e.x, (y - e.y) * 1.2, z - e.z);
    for (const o of this.doors) { // doors swing a little past where they stop
      const d = o.d, slow = d.kind === 'gate' ? 1.5 : d.kind === 'stall' ? 9 : 7; if (d.kind === 'gate' || d.kind === 'slide' || d.kind === 'bars') { const w = o.to - o.e, s = dt * (d.kind === 'gate' ? 0.75 : 1.8); o.e += max(-s, min(s, w)); } else { o.v += ((o.to - o.e) * slow * slow - o.v * slow * 1.25) * dt; o.e += o.v * dt; if (o.e < 0) { o.e = 0; o.v = 0; } }
      if (far(d.x, d.y + 1, d.z) > 70 || !(G.sees(o.part[0]) || G.sees(o.part[1]))) continue; const l = (o.l ||= this.light(d.x + (d.way === 'z' ? 0.55 : 0), d.y + 1.4, d.z + (d.way === 'x' ? 0.55 : 0))), E = o.e, along = d.way === 'x', a0 = along ? 0 : -PI / 2, sx = along ? 1 : 0, sz = along ? 0 : 1, q = { t: o.t };
      if (d.kind === 'gate') { const k = max(0.05, 1 - E * 0.95); P.pool('gate', 2).put(at(m, d.x, d.y + 3.6 * (1 - k), d.z, a0, 0, 1, 0, 1, k), l); continue; }
      if (d.kind === 'bars') { const s = E * 1.72; P.pool('cellgate', 2).put(at(m, along ? d.a - s : d.at, d.y, along ? d.at : d.a - s, a0), l); continue; }
      if (d.kind === 'slide') { for (const k of [0, 1]) { const s = E * 1.1, u = k ? d.b + s : d.a - s, a = a0 + (k ? PI : 0); P.pool('slide', 4).put(at(m, along ? u : d.at, d.y, along ? d.at : u, a), l); P.pane(6).put(at(m, (along ? u : d.at) + (k ? -1 : 1) * sx * 0.06, d.y + 0.12, (along ? d.at : u) + (k ? -1 : 1) * sz * 0.06, a, 0, 1, 0, 1.08, 2.66)); } continue; }
      const n = d.kind === 'stall' ? 'stallleaf' : d.k === 'director' ? 'leafwood' : d.lock === 'bar' ? 'leafbar' : 'leaf', w = d.kind === 'stall' ? 1.35 : 1.5; for (const k of [0, 1]) P.pool(n, 44).put(at(m, along ? (k ? d.b : d.a) : d.at, d.y, along ? d.at : k ? d.b : d.a, a0 + (k ? PI + o.way * E * w : -o.way * E * w)), l, q);
    }
    for (const o of this.boxes) {
      const b = o.b, r = far(b.x, b.y + 0.7, b.z); o.e += (o.to - o.e) * soft(dt, 9); if (r > 34 || !G.sees((o.part ??= G.part(b.x, b.y + 0.7, b.z)))) continue; const [n, s, , , , u, y, z, turn] = OPEN[b.n], c = cos(b.a), q = sin(b.a), l = (o.l ||= this.light(b.x + q * (b.d / 2 + 0.25), b.y + b.up, b.z + c * (b.d / 2 + 0.25))), g = { t: o.t || [1, 1, 1], glow: this.hot === b.i ? 0.16 + 0.10 * sin(t * 5) : 0 };
      if (u == null) at(m, b.x + q * s * o.e, b.y, b.z + c * s * o.e, b.a); else if (b.n === 'crate') at(m, b.x + z * q, b.y + y, b.z + z * c, b.a, -o.e * 1.25); else at(m, b.x + u * c + z * q, b.y + y, b.z - u * q + z * c, b.a - o.e * turn); P.pool(n, 24).put(m, l, g);
    }
    for (const [id, o] of this.air) { // a roll somebody has thrown
      const n = max(1, Math.ceil(dt * 60)); o.t += dt; for (let i = 0; i < n && !o.rest; i++) fly(o, dt / n, S.world); o.a += dt * (o.rest ? 0 : 5); if (o.end && (o.rest || o.t > 1.5)) { const k = soft(dt, 9); o.x += (o.end[0] - o.x) * k; o.y += (o.end[1] - o.y) * k; o.z += (o.end[2] - o.z) * k; if (hypot(o.x - o.end[0], o.y - o.end[1], o.z - o.end[2]) < 0.03) { this.air.delete(id); continue; } } else if (o.t > 6) { this.air.delete(id); continue; }
      if (!o.wait || (o.wait -= dt) <= 0) { P.pool('roll', 16).put(at(m, o.x, o.y, o.z, o.yaw || 0, 0, 1, o.rest ? 0 : sin(o.a) * 0.25), this.stage.breath(o.x, o.y + 0.3, o.z, this.l)); }
    }
    for (const o of this.items.values()) {
      const k = ITEMS[o.k]?.k; if (!k || this.air.has(o.id) || (o.box >= 0 && this.boxes[o.box].e < 0.35)) continue; const r = far(o.x, o.y, o.z); if (r > (k === 'roll' ? 60 : 32) || !G.sees((o.part ??= G.part(o.x, o.y + 0.3, o.z)))) continue; o.l ||= this.light(o.x, o.y + 0.35, o.z); const [up, tilt] = o.box >= 0 ? [LIES[k]?.[0] || 0.05, k === 'camera' || k === 'tape' ? 0 : LIES[k]?.[1] || 0] : LIES[k] || [0, 0], big = k === 'roll' ? 1 : k === 'key' || k === 'card' || k === 'note' ? 1.25 : 1.12;
      P.pool(k, k === 'roll' ? 16 : 24).put(at(m, o.x, o.y + (k === 'roll' ? 0 : up), o.z, o.a, tilt, big), o.l, { glow: S.wants(o) ? 0.20 + 0.14 * sin(t * 4 + o.id) : 0 });
    }
    if (this.van >= 0) { const v = VANS[this.van]; if (G.sees((this.vp ??= G.part(v.x, 1, v.z)))) P.pool('van', 1).put(at(m, v.x, 0, v.z, v.a), (this.vl ||= this.light(v.bx, 1.4, v.bz))); } // security does not see it
    if (G.sees((this.mp ??= G.part(0, UP + 2, 3)))) P.pool('mobile', 1).put(at(m, 0, 10.9, 3, t * 0.10, 0, 1, sin(t * 0.4) * 0.03), (this.ml ||= this.light(0, UP + 3.4, 3)));
  }
  // A thing in the right hand of somebody. f: the person, its hands are in f.keep
  hand(f, k) {
    const n = ITEMS[k]?.k, h = HELD[n]; if (!h) return; const K = f.keep, m = this.m, both = n === 'camera' || n === 'canvas' || n === 'fake', c = cos(f.yaw), s = sin(f.yaw); let x, y, z, R;
    if (both) { x = (K[9] + K[21]) / 2; y = (K[10] + K[22]) / 2 + 0.04; z = (K[11] + K[23]) / 2 + 0.05; const w = this.w || (this.w = new Float32Array(12)); at(w, 0, 0, 0, 0, n === 'camera' ? 0 : 0.2); R = [w[0], w[1], w[2], w[4], w[5], w[6], w[8], w[9], w[10]]; if (f.act !== 17 && n === 'camera') y -= 0.02; }
    else { const o = 12, D = [-0.819 * 0.10, -0.574 * 0.10, 0]; x = K[21] + K[o] * D[0] + K[o + 1] * D[1]; y = K[22] + K[o + 3] * D[0] + K[o + 4] * D[1]; z = K[23] + K[o + 6] * D[0] + K[o + 7] * D[1]; const w = this.w || (this.w = new Float32Array(12)); at(w, 0, 0, 0, 0, h[3]); R = [w[0], w[1], w[2], w[4], w[5], w[6], w[8], w[9], w[10]]; x += h[0]; y += h[1]; z += h[2]; }
    const g = f.k; for (let r = 0; r < 3; r++) { const a = R[r], b = R[3 + r], d = R[6 + r]; m[r] = (c * a + s * d) * g; m[4 + r] = b * g; m[8 + r] = (-s * a + c * d) * g; } m[3] = f.x + (c * x + s * z) * g; m[7] = f.y + y * g; m[11] = f.z + (-s * x + c * z) * g; this.p.pool(n, 24).put(m, this.pair(f), { fade: f.fade });
  }
  // A thing anywhere: the knife in front of a painting, the tape. k: which one
  show(k, x, y, z, yaw = 0, pitch = 0, size = 1, roll = 0) { this.p.pool(k, k === 'roll' ? 16 : 24).put(at(this.m, x, y, z, yaw, pitch, size, roll), this.stage.breath(x, y, z, this.l)); }
  warm(v) { for (const k of Object.keys(LIES)) this.show(k, v.x, v.y, v.z, 0, 0, 0.02); this.show('roll', v.x, v.y, v.z, 0, 0, 0.02); }
  pair(f) { const l = this.l; for (let i = 0; i < 3; i++) { l[i] = f.light[i]; l[3 + i] = f.from[i]; } return l; }
  // The roll over somebody's head
  above(f) { const K = f.keep, c = cos(f.yaw), s = sin(f.yaw), g = f.k, y = max((K[10] + K[22]) / 2 + 0.17, K[34] + 0.62), z = (K[11] + K[23]) / 2 + 0.02, x = (K[9] + K[21]) / 2; this.p.pool('roll', 16).put(at(this.m, f.x + (c * x + s * z) * g, f.y + y * g, f.z + (-s * x + c * z) * g, f.yaw, 0, g, (K[10] - K[22]) * 1.2), this.pair(f), { fade: f.fade }); }
}
export { ROLLR, IT };
