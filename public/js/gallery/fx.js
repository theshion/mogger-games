// Paint Job: what puffs, flashes and flies. One cloud of points: soft dust, a glow, the stars of somebody who has been knocked over, scraps of canvas.
import * as T from '../vendor/three.module.min.js';
import { COMMON } from './glsl.js';

const R = (a = 1) => (Math.random() * 2 - 1) * a, HEAD = COMMON.replace('#ifdef VERT', '#if 1');
const V = `${HEAD}uniform mat4 projectionMatrix, viewMatrix; uniform vec3 cameraPosition; uniform float uH; in vec3 position; in vec4 look; in vec3 kind; out vec4 vC; flat out float vK; flat out float vR; void main(){ vec4 q = viewMatrix*vec4(position, 1.); float l = max(.05, -q.z); gl_Position = projectionMatrix*q; gl_PointSize = kind.x > 0. ? clamp(uH*kind.x*2./l, 1., 900.) : 0.; vK = kind.y; vR = kind.z; vC = vec4(kind.y < .5 || kind.y > 2.5 ? misty(look.rgb, l) : look.rgb, look.a*smoothstep(.12, .5, l)); }`;
const F = `${COMMON}in vec4 vC; flat in float vK; flat in float vR; out vec4 o;
float star(vec2 p){ float a = atan(p.x, p.y) + vR, k = 6.2831853/5.; a = mod(a + k*.5, k) - k*.5; vec2 q = length(p)*vec2(abs(sin(a)), cos(a)); vec2 e = vec2(.0, .92), f = vec2(sin(k*.5), cos(k*.5))*.46, d = f - e; return ((q.x - e.x)*d.y - (q.y - e.y)*d.x)/length(d); }
void main(){ vec2 p = gl_PointCoord*2. - 1.; float r = length(p), a = 0.; vec3 c = vC.rgb;
 if (vK < .5) { if (r > 1.) discard; float w = .12*sin(atan(p.y, p.x)*5. + vR*3.) + .08*sin(atan(p.y, p.x)*3. - vR); a = smoothstep(.0, .22, 1. - r - .14 + w*.7); c *= .90 + .22*smoothstep(.5, -.9, p.y); o = vec4(tone(c)*a*vC.a, a*vC.a); return; }
 if (vK < 1.5) { a = smoothstep(1., .0, r); a *= a; o = vec4(tone(c*a)*vC.a, 0.); return; }
 if (vK < 2.5) { p.y = -p.y; float d = -star(p), w = fwidth(d); if (d > .13) discard; vec3 k = mix(vec3(.13, .07, .20), c*(1. + .25*p.y), smoothstep(w, -w, d)); a = smoothstep(.13, .13 - w*1.5, d); o = vec4(k*a*vC.a, a*vC.a); return; }
 float s = sin(vR), k = cos(vR); vec2 q = mat2(k, s, -s, k)*p; if (abs(q.x) > .68 || abs(q.y) > .40) discard; c *= .86 + .28*step(0., q.x + .4*q.y); o = vec4(tone(c)*vC.a, vC.a); }`;
export class Fx {
  constructor(stage, world, low) {
    Object.assign(this, { stage, world, low }); const n = (this.n = low ? 180 : 360); this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.k = new Float32Array(n * 3); this.d = Array(n).fill(null); this.l = new Float32Array(6); this.uH = { value: 600 };
    const g = (this.g = new T.BufferGeometry()); for (const [a, b, s] of [['position', this.p, 3], ['look', this.c, 4], ['kind', this.k, 3]]) g.setAttribute(a, new T.BufferAttribute(b, s).setUsage(T.DynamicDrawUsage)); const m = stage.mat(V, F, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }, { uH: this.uH });
    const x = (this.x = new T.Points(g, m)); x.frustumCulled = false; x.matrixAutoUpdate = false; x.renderOrder = 60; x.visible = false; stage.scene.add(x); stage.junk.push(g);
  }
  // one point: where, how fast, how big, colour, how long. kind: 0 dust 1 glow 2 star 3 scrap; g: how heavy, drag, grow, spin
  dot(x, y, z, vx, vy, vz, r, c, len, { kind = 0, a = 1, g = 0, drag = 1, grow = 0, spin = 0, floor = null } = {}) { this.i = (this.i + 1) % this.n; this.d[this.i] = { x, y, z, vx, vy, vz, r, c, len, t: 0, kind, a, g, drag, grow, spin, floor, w: Math.random() * 6.28 }; }
  light(x, y, z, k = 1) { const l = this.stage.breath(x, y, z, this.l); return [l[0] * k, l[1] * k, l[2] * k]; }
  dust(x, y, z, n = 4) { const c = this.light(x, y + 0.5, z, 0.62); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 0.5 + Math.random() * (n > 6 ? 1.6 : 0.7); this.dot(x + Math.cos(a) * 0.12, y + 0.07, z + Math.sin(a) * 0.12, Math.cos(a) * v, 0.18 + Math.random() * 0.3, Math.sin(a) * v, 0.09 + Math.random() * 0.09, c, 0.34 + Math.random() * 0.26, { a: 0.75, drag: 3.2, grow: 0.5 }); } }
  flash(x, y, z) { this.dot(x, y, z, 0, 0, 0, 1.5, [1.5, 1.5, 1.65], 0.20, { kind: 1 }); this.dot(x, y, z, 0, 0, 0, 0.42, [5, 5, 5.4], 0.16, { kind: 1 }); }
  scraps(x, y, z, a) { const c = Math.cos(a), s = Math.sin(a), l = this.light(x + s * 0.6, y, z + c * 0.6, 0.75), f = this.world.floor(x + s * 0.5, y, z + c * 0.5, 0.2)?.y ?? y - 1.5; for (let i = 0; i < (this.low ? 12 : 24); i++) { const u = R(0.6), v = R(0.7), w = 0.8 + Math.random() * 0.3; this.dot(x + c * u + s * 0.06, y + v, z - s * u + c * 0.06, s * (0.4 + Math.random()) + c * u, 0.4 + Math.random() * 1.2, c * (0.4 + Math.random()) - s * u, 0.022 + Math.random() * 0.03, [l[0] * w, l[1] * w * 0.95, l[2] * w * 0.84], 1.1 + Math.random() * 0.7, { kind: 3, g: 4.4, drag: 1.5, spin: R(9), floor: f + 0.02 }); } }
  stars(x, y, z, n = 10) { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + R(0.2), v = 1.6 + Math.random() * 1.5; this.dot(x, y + R(0.15), z, Math.cos(a) * v, 1.3 + Math.random() * 1.6, Math.sin(a) * v, 0.075 + Math.random() * 0.06, i % 3 ? [1, 0.80, 0.16] : [1, 0.97, 0.80], 0.6 + Math.random() * 0.35, { kind: 2, g: 4.2, drag: 1.7, spin: R(5) }); } this.dust(x, y - 0.6, z, 5); }
  // small paper squares in all colours, for whoever has won
  party(x, y, z) { const C = [[1, 0.30, 0.24], [1, 0.76, 0.12], [0.16, 0.66, 0.62], [0.34, 0.42, 0.95], [0.95, 0.42, 0.62], [0.96, 0.93, 0.84]], l = this.light(x, y, z, 0.8); for (let i = 0; i < 3; i++) { const c = C[Math.floor(Math.random() * C.length)]; this.dot(x + R(2.6), y + Math.random() * 0.8, z + R(1.4), R(0.5), -0.3, R(0.5), 0.035 + Math.random() * 0.03, c.map((v, j) => v * v * Math.max(0.5, l[j]) * 1.3), 2.6 + Math.random(), { kind: 3, g: 1.1, drag: 1.2, spin: R(8), floor: 0.02 }); } }
  clear() { this.d.fill(null); }
  frame(dt, cam) {
    const { p, c, k, d } = this; this.uH.value = this.stage.r.domElement.height * 0.5 * cam.projectionMatrix.elements[5]; let any = false; for (let i = 0; i < this.n; i++) {
      const o = d[i], a = i * 4, b = i * 3; if (!o) { if (k[b]) { k[b] = 0; any = true; } continue; } any = true; o.t += dt; if (o.t >= o.len) { d[i] = null; k[b] = 0; c[a + 3] = 0; continue; } const e = Math.exp(-o.drag * dt); o.vx *= e; o.vz *= e; o.vy = o.vy * e - o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.floor != null && o.y < o.floor) { o.y = o.floor; o.vx = o.vy = o.vz = o.spin = 0; }
      const u = o.t / o.len, f = o.kind === 0 ? 1 : o.kind === 1 ? (1 - u) ** 2 : u < 0.7 ? 1 : (1 - u) / 0.3; p[b] = o.x; p[b + 1] = o.y; p[b + 2] = o.z; c[a] = o.c[0]; c[a + 1] = o.c[1]; c[a + 2] = o.c[2]; c[a + 3] = o.a * f; k[b] = o.r * (1 + o.grow * u) * (o.kind === 0 ? Math.min(1, (1 - u) * 1.6) : o.kind === 2 ? Math.min(1, u * 8) * (u < 0.7 ? 1 : (1 - u) / 0.3) : 1); k[b + 1] = o.kind; k[b + 2] = o.w + o.t * o.spin;
    } this.x.visible = any; if (any) for (const n of ['position', 'look', 'kind']) this.g.attributes[n].needsUpdate = true;
  }
  warm(v) { for (let i = 0; i < 4; i++) this.dot(v.x, v.y, v.z, 0, 0, 0, 0.05, [1, 1, 1], 0.05, { kind: i }); }
}
