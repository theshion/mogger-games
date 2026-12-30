// Act Natural: what the gun sends off. A thing tumbles through the air as a heavy box, hits the floor and the walls, and has gone to dust two seconds later.
import * as T from '../vendor/three.module.min.js';
import { KINDS } from './props.js';
import { tile } from './map.js';
import { LOOK, RGB } from './things.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, R = (a = 1) => (Math.random() * 2 - 1) * a, MOST = 16, LIFE = 2.3, FADE = 0.5, FALL = 15, STEP = 1 / 90, OPEN = { bare: true };
// The same surfaces as things that stand, but turned in every way
const FLY_V = `in vec4 place; in vec2 uv0; in vec4 nor; in vec4 tint; uniform mat4 uG; uniform vec3 uTint; uniform vec4 uLc, uLd; out vec3 vP; out vec3 vN; out vec3 vU; out vec4 vT; flat out vec4 vL; flat out vec4 vD; out float vO; flat out float vG; flat out float vE;
void main(){ float g = floor(place.w/64.); vE = step(4., g); vG = g - vE*4.; vec4 p = uG*vec4(place.xyz*.0005, 1.); vP = p.xyz; vN = mat3(uG)*nor.xyz; vU = vec3(uv0*.001953125, place.w - g*64.); vT = vec4(tint.rgb*(nor.w < 0. ? vec3(1.) : uTint), tint.a); vO = abs(nor.w); vL = uLc; vD = uLd; gl_Position = projectionMatrix*viewMatrix*p; }`;
const FLY_F = LOOK.replace('void main(){', 'uniform float uGone; void main(){ if (uGone > 0. && grain() < uGone) discard;');
// What it sounds like when it comes down
const SOUND = Object.fromEntries(Object.entries({
  clang: 'case case2 lamp ladder moncart camera cooler bin wheelie oil exting milk anvil fan cage candel rope tank dish scicase console solar rover coins thimble battery lbus lwater mast station train crane meter mail hydrant washer news vend phoneb scooter luggage strolley tins freezer cannon balls anchor scam trophy gold fridge stove mixer cpot armour toolb gasb gen golf barrier barrow bbq iron coffee drumj paint',
  smash: 'mirror vase bottle lantern globe tv ink bust pot juke arcA arcB pinball gumball popcorn tower1 tower2 flats house disp wclock paintA paintB paintC',
  soft: 'softbox sandbag cone box1 box2 plant palm rail dummy trunk armchair sofa suitcase hay sack cactus saddle wanted eraser pawn knight rook dice spool matchbox book pod suit mflag fern bigleaf basket baskets cer cer2 melon water fruit ropec lifer prize cake cseat planter parasol books hatbox umbr mchair icebox bigbot tyre',
}).flatMap(([s, l]) => l.split(' ').map((k) => [k, s])));
export const soundOf = (kind) => SOUND[KINDS[kind]?.k] || 'wood';

const v0 = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), q0 = new T.Quaternion(), m0 = new T.Matrix4(), UP = new T.Vector3(0, 1, 0);

export class Flyers {
  constructor(lot, things, world, fx) { Object.assign(this, { lot, things, world, fx }); this.list = []; this.free1 = []; this.hit = null; }
  mesh() {
    const had = this.free1.pop(); if (had) return had; const v = (x) => ({ value: x }), u = { uG: v(new T.Matrix4()), uTint: v(new T.Vector3(1, 1, 1)), uLc: v(new T.Vector4()), uLd: v(new T.Vector4()), uGone: v(0) };
    const x = this.lot.add(this.things.near[0], this.lot.mat(FLY_V, FLY_F, { uniforms: { ...this.lot.u, ...u }, side: T.DoubleSide }), { order: 298 }); x.visible = false; return { x, u };
  }
  // t: a thing as it stood { kind tint x y z a }. yaw, pitch: which way the air went. n: how many flew before it. wait: seconds until the air is there, so long it stands as if nothing had happened
  send(t, yaw, pitch, { n = 0, wait = 0, cam = null } = {}) {
    const K = KINDS[t.kind]; if (!K || (cam && Math.hypot(t.x - cam.x, t.z - cam.z) > 75)) return null; if (this.list.length >= MOST) this.drop(this.list[0]); const half = [K.w / 2, K.h / 2, K.d / 2], vol = K.w * K.h * K.d, big = clamp((Math.log(vol) + 4.6) / 6.2), m = this.mesh(), o = { ...m, kind: t.kind, half, big, t: -wait - n * 0.045, c: new T.Vector3(t.x, t.y + half[1], t.z), q: new T.Quaternion().setFromAxisAngle(UP, t.a), v: new T.Vector3(), w: new T.Vector3(), inv: [0, 1, 2].map((i) => 3 / Math.max(0.02, half[(i + 1) % 3] ** 2 + half[(i + 2) % 3] ** 2)), rad: clamp(Math.min(...half) * 0.9, 0.08, 0.5), floor: t.y, low: -half[1], look: 0, light: new Float32Array(12), to: new Float32Array(12), lit: false, hits: 0, still: 0, left: 0 };
    const c = Math.cos(pitch), d = v0.set(Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c), speed = mix(15.5, 8.6, big) * (0.92 + Math.random() * 0.16) * (n ? 0.62 : 1), up = mix(6.0, 4.9, big) * (0.9 + Math.random() * 0.25);
    o.v.copy(d).multiplyScalar(speed); o.v.y = Math.max(0, o.v.y * 0.45) + up; const w = this.world.ray(o.c.x, o.c.y, o.c.z, d.x, 0, d.z, Math.hypot(half[0], half[2]) + 0.45, OPEN); if (w && Math.abs(w.n[1]) < 0.5) { const s = o.v.x * w.n[0] + o.v.z * w.n[2]; if (s < 0) { o.v.x -= 1.5 * s * w.n[0]; o.v.z -= 1.5 * s * w.n[2]; o.v.multiplyScalar(0.72); o.v.y += 1.2; } } // with a wall behind it, it jumps back into the room
    v1.crossVectors(UP, d).normalize(); o.w.copy(v1).multiplyScalar(mix(9.5, 3.4, big) * (n ? 0.7 : 1)); o.w.x += R(mix(4, 1.1, big)); o.w.y += R(mix(6, 1.8, big)); o.w.z += R(mix(4, 1.1, big));
    const far = cam && Math.hypot(t.x - cam.x, t.z - cam.z) > 26; o.x.geometry = (far ? this.things.far : this.things.near)[t.kind]; o.u.uTint.value.set(...(RGB[t.kind][t.tint] || RGB[t.kind][0])); o.u.uGone.value = 0; this.shine(o, 1); this.pose(o); o.x.visible = true; this.list.push(o); return o;
  }
  // Where the light comes from around it, asked for a few times a second
  shine(o, dt) { if ((o.look -= dt) <= 0) { o.look = 0.12; this.lot.breath(o.c.x, o.c.y, o.c.z, this.world, o.to); if (!o.lit) { o.light.set(o.to); o.lit = true; } } const k = 1 - Math.exp(-dt * 10), L = o.light, off = this.lot.off[tile(o.c.x, o.c.z)] || 0, a = o.u.uLc.value, b = o.u.uLd.value; for (let i = 0; i < 12; i++) L[i] += (o.to[i] - L[i]) * k; const f = (i) => mix(L[i], L[6 + i] + (i < 3 ? this.lot.dim[i] : 0), off); a.set(f(0), f(1), f(2), 1 - off); b.set(f(3), f(4), f(5), 0); }
  pose(o) { o.u.uG.value.compose(o.c, o.q, v1.set(1, 1, 1)); v2.set(0, -o.half[1], 0).applyQuaternion(o.q); const e = o.u.uG.value.elements; e[12] += v2.x; e[13] += v2.y; e[14] += v2.z; }
  turnBy(o, r, j) { // a push at a corner, r from the middle: how much it turns
    v3.crossVectors(r, j).applyQuaternion(q0.copy(o.q).invert()); v3.set(v3.x * o.inv[0], v3.y * o.inv[1], v3.z * o.inv[2]).applyQuaternion(o.q); o.w.add(v3);
  }
  land(o, speed, wall) { if (speed < 1.5 || o.hits > 3 || o.t - o.left < 0.07) return; o.left = o.t; o.hits++; this.hit?.(o, clamp(speed / 9), wall); if (!wall) this.fx.dust(o.c.x, o.floor, o.c.z, o.big > 0.5 ? 5 : 2, 0.10 + 0.22 * o.big); }
  move(o, h) {
    o.v.y -= FALL * h; o.c.addScaledVector(o.v, h); const l = o.w.length(); if (l > 18) o.w.multiplyScalar(18 / l); if (l > 0.001) o.q.premultiply(q0.setFromAxisAngle(v0.copy(o.w).divideScalar(l), Math.min(l, 18) * h)).normalize();
    const e = m0.makeRotationFromQuaternion(o.q).elements, [a, b, c] = o.half, sx = e[1] > 0 ? -1 : 1, sy = e[5] > 0 ? -1 : 1, sz = e[9] > 0 ? -1 : 1, low = e[1] * a * sx + e[5] * b * sy + e[9] * c * sz, deep = o.floor - o.c.y - low; o.low = low; if (deep <= 0) return;
    o.c.y += deep * 0.8; const r = v1.set(e[0] * a * sx + e[4] * b * sy + e[8] * c * sz, low, e[2] * a * sx + e[6] * b * sy + e[10] * c * sz), u = v2.crossVectors(o.w, r).add(o.v); if (u.y >= 0) return; this.land(o, -u.y);
    const arm = v3.crossVectors(r, UP).applyQuaternion(q0.copy(o.q).invert()), give = 1 + arm.x * arm.x * o.inv[0] + arm.y * arm.y * o.inv[1] + arm.z * arm.z * o.inv[2], jump = u.y < -1.6 ? mix(0.42, 0.24, o.big) : 0, j = (-(1 + jump) * u.y) / give, s = Math.hypot(u.x, u.z), f = s > 0.01 ? Math.min(0.5 * j, (s / give) * 0.8) / s : 0, p = new T.Vector3(-u.x * f, j, -u.z * f);
    o.v.add(p); this.turnBy(o, r, p); o.w.multiplyScalar(1 - 1.6 * h); o.v.x *= 1 - 1.2 * h; o.v.z *= 1 - 1.2 * h;
  }
  frame(dt) {
    for (const o of [...this.list]) {
      const was = o.t; o.t += dt; if (o.t < 0) continue; if (was < 0) { o.start?.(o); } if (o.t >= LIFE) { this.drop(o); continue; }
      const s = o.v.length(); if (s > 0.4) { const l = s * dt + o.rad, w = this.world.ray(o.c.x, o.c.y, o.c.z, o.v.x / s, o.v.y / s, o.v.z / s, l, OPEN); if (w && Math.abs(w.n[1]) < 0.6) { const n = o.v.x * w.n[0] + o.v.y * w.n[1] + o.v.z * w.n[2]; if (n < 0) { this.land(o, -n, true); o.v.x -= 1.36 * n * w.n[0]; o.v.y -= 1.36 * n * w.n[1]; o.v.z -= 1.36 * n * w.n[2]; o.w.multiplyScalar(0.7); o.w.y += R(3 - 2 * o.big); } } else if (w && w.n[1] < -0.6 && o.v.y > 0) o.v.y *= -0.2; }
      const f = this.world.floor(o.c.x, o.c.y + 0.1, o.c.z, 0.05, 0.1); if (f && (f.y < o.floor + 0.02 || o.c.y + o.low > f.y - 0.25)) o.floor = f.y; for (let left = Math.min(dt, 0.06); left > 0; left -= STEP) this.move(o, Math.min(STEP, left));
      if (o.t > LIFE - FADE) { if (!o.dust) { o.dust = true; this.fx.dust(o.c.x, o.c.y - o.half[1] * 0.5, o.c.z, o.big > 0.4 ? 5 : 2, 0.12 + 0.2 * o.big); } o.u.uGone.value = clamp((o.t - LIFE + FADE) / FADE); } this.shine(o, dt); this.pose(o); o.x.visible = this.lot.fr.planes.every((p) => p.distanceToPoint(o.c) > -1.6);
    }
  }
  drop(o) { const i = this.list.indexOf(o); if (i >= 0) this.list.splice(i, 1); o.x.visible = false; this.free1.push({ x: o.x, u: o.u }); }
  clear() { for (const o of [...this.list]) this.drop(o); }
}
