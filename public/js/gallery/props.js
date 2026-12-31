// Paint Job: everything that stands in the museum and everything that moves but has no legs. What never moves is put together once, room by room, with the light that was worked out for it; the rest is drawn in groups of the same kind.
import * as T from '../vendor/three.module.min.js';
import { file, shapes } from './files.js';
import { COMMON } from './glsl.js';
const rest = () => new Promise((r) => setTimeout(r, 0)), HEAD = COMMON.replace('#ifdef VERT', '#if 1') + 'uniform mat4 projectionMatrix, viewMatrix; uniform vec3 cameraPosition;\n';
const STILL_V = `${HEAD}in vec3 position; in vec4 nor, col, lit; in vec2 uv0; uniform float uGain; out vec3 vP, vN, vQ, vL; out vec4 vC; out vec2 vU; flat out ivec2 vM; flat out vec2 vX; void main(){ vP = vQ = position; vN = nor.xyz; vC = col; vL = lit.rgb*lit.rgb*uGain; vU = uv0/8192.; vM = ivec2(int(nor.w*127. + .5), int(lit.a*255. + .5)); vX = vec2(1., 0.); gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }`;
const MOVE_V = `${HEAD}in vec3 place; in vec4 nor; in vec3 col, mat; in vec2 uv0; in vec4 iA, iB, iC, iL, iD, iT; out vec3 vP, vN, vQ, vL; out vec4 vC; out vec2 vU; flat out ivec2 vM; flat out vec2 vX;
void main(){ vec4 p = vec4(place/2000., 1.); vQ = p.xyz; vP = vec3(dot(iA, p), dot(iB, p), dot(iC, p)); vN = normalize(vec3(dot(iA.xyz, nor.xyz), dot(iB.xyz, nor.xyz), dot(iC.xyz, nor.xyz))); int m = int(mat.x + .5); vM = ivec2(m, int(mat.z + .5)); vC = vec4(col*(m != 7 && mat.z > .5 ? iT.rgb : vec3(1.)), mat.y/255.); vU = uv0/8192.;
 vec3 d = iD.xyz; float dl = length(d), k = .60 + .22*(vN.y*.5 + .5) + dl*(.62*dot(vN, d/max(dl, .001)) + .10), a = .25 + .75*nor.w; vL = iL.rgb*max(.12, k)*a; vX = vec2(iT.a, iL.a); gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }`;
const FRAG = `${COMMON}uniform vec3 cameraPosition; uniform sampler2DArray uSkin; uniform float uArt; in vec3 vP, vN, vQ, vL; in vec4 vC; in vec2 vU; flat in ivec2 vM; flat in vec2 vX; out vec4 o;
void main(){ vec3 n = normalize(vN), v = normalize(vP - cameraPosition), q = vQ, l = vL; if (!gl_FrontFacing && vM.x == 5) n = -n; int m = vM.x; if (vX.x < .999 && fract(52.98*fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) > vX.x) discard;
 vec3 c = m == 7 ? texture(uSkin, vec3(vU, uArt - 1. + float(vM.y))).rgb : vC.rgb; c *= c; float f = pow(1. - max(0., -dot(n, v)), 4.), e = pow(1. - abs(v.y), 2.); vec3 h = reflect(v, n), r;
 if (m == 1) { float s = q.x*.7 + q.y*1.3 + q.z*.9; c *= .965 + .05*sin(s*38. + sin(q.x*7.)*2. + sin(q.z*5. + q.y*6.)*2.5)*(.5 + .5*sin(s*7.)); } else if (m == 4) { float s = sin(q.x*3.1 + sin(q.y*4.3 + q.z*2.)*1.6 + sin(q.z*5.1)*.8); c *= 1. - .16*pow(1. - abs(s), 7.); }
 if (m == 3) { float s = smoothstep(-.35, .9, h.y); r = c*l*(.40 + 1.30*s*s + .50*smoothstep(.16, .0, abs(h.y - .10))) + l*f*.30; }
 else if (m == 2) r = c*l + l*((f*.42 + .035)*(.30 + .9*smoothstep(-.1, .8, h.y)) + .30*smoothstep(.955, .985, dot(h, vec3(.342, .831, .439))));
 else if (m == 5) r = c*l*(1.08 + f*.3); else if (m == 6) r = c*l*(1. + f*.7); else r = c*l*(1. + f*.22) + l*f*.03;
 r += c*vC.a*2.6; r = mix(r, vec3(1., .86, .35)*(.35 + 1.4*f + .25*c), vX.y); o = done(misty(r, distance(vP, cameraPosition))); }`;
const PANE_V = `${HEAD}in vec3 position; in vec4 iA, iB, iC; out vec3 vP; void main(){ vec4 p = vec4(position, 1.); vP = vec3(dot(iA, p), dot(iB, p), dot(iC, p)); gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }`;
const PANE_F = `${COMMON}uniform vec3 cameraPosition; in vec3 vP; out vec4 o; void main(){ vec3 n = normalize(cross(dFdx(vP), dFdy(vP))), v = normalize(vP - cameraPosition); float f = pow(1. - abs(dot(n, v)), 3.), s = smoothstep(.05, .0, abs(fract((vP.x + vP.z)*.21 + vP.y*.16) - .5) - .035)*.10; o = vec4(tone(mix(vec3(.55, .80, .92), vec3(.86, .95, 1.), f)*1.2), clamp(.12 + s + f*.42, 0., .8)); }`;
const names = ['iA', 'iB', 'iC', 'iL', 'iD', 'iT'];
// A group of things of one kind. Every picture: begin(), put() for each one, end()
class Pool {
  constructor(props, geo, mat, max, order, keys = names) { const g = new T.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); this.a = {}; for (const k of keys) { const b = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); this.a[k] = b; } g.instanceCount = 0; this.max = max; this.n = 0; const m = (this.mesh = new T.Mesh(g, mat)); m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = order; props.s.scene.add(m); }
  // m: 12 numbers, the first three rows of where it is. l: light and where it comes from. o: { t: colour, fade, glow }
  put(m, l, o) {
    if (this.n >= this.max) return; const i = this.n++ * 4, a = this.a; for (let k = 0; k < 4; k++) { a.iA.array[i + k] = m[k]; a.iB.array[i + k] = m[4 + k]; a.iC.array[i + k] = m[8 + k]; } if (!a.iL) return;
    for (let k = 0; k < 3; k++) { a.iL.array[i + k] = l[k]; a.iD.array[i + k] = l[3 + k]; a.iT.array[i + k] = o?.t ? o.t[k] : 1; } a.iL.array[i + 3] = o?.glow || 0; a.iT.array[i + 3] = o?.fade ?? 1;
  }
  end() { const m = this.mesh; m.visible = this.n > 0; m.geometry.instanceCount = this.n; if (this.n) for (const k in this.a) { const b = this.a[k]; b.clearUpdateRanges(); b.addUpdateRange(0, this.n * 4); b.needsUpdate = true; } this.n = 0; }
}
export const at = (out, x, y, z, yaw = 0, pitch = 0, k = 1, roll = 0, kx = 1, ky = 1) => { // turn, tilt, roll, size -> the three rows
  const c = Math.cos(yaw), s = Math.sin(yaw), d = Math.cos(pitch), e = Math.sin(pitch), f = Math.cos(roll), g = Math.sin(roll), a = k * kx, b = k * ky; out[0] = (c * f + s * e * g) * a; out[1] = (-c * g + s * e * f) * b; out[2] = s * d * k; out[3] = x; out[4] = d * g * a; out[5] = d * f * b; out[6] = -e * k; out[7] = y; out[8] = (-s * f + c * e * g) * a; out[9] = (s * g + c * e * f) * b; out[10] = c * d * k; out[11] = z; return out;
};
export class Props {
  constructor(stage) { this.s = stage; this.junk = []; this.pools = new Map(); this.parts = []; }
  async load() { const [d, l] = await Promise.all([shapes('things.bin'), file('things-l.bin').then((b) => b.arrayBuffer()).catch(() => null)]); this.D = d; this.of = Object.fromEntries(d.sets.map((s, i) => [s.n, i])); const raw = (v, f, o) => { const m = this.s.mat(v, f, o); return m; }; this.mStill = raw(STILL_V, FRAG, { side: T.DoubleSide }); this.mMove = raw(MOVE_V, FRAG, { side: T.DoubleSide }); await this.still(d, l && new Uint8Array(l)); return this; }
  async still(d, l) {
    const S = this.s, N = d.inst.reduce((n, i) => n + d.sets[i[0]].v, 0), L = new Uint8Array(N * 3); if (l) { const c = [0, 0, 0]; for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) c[k] = (c[k] + l[k * N + i]) & 255; L[i * 3 + 1] = c[0]; L[i * 3] = c[0] + c[1]; L[i * 3 + 2] = c[0] + c[2]; } } else L.fill(130);
    const by = new Map(); let o = 0; for (const i of d.inst) { const k = i[9]; if (!by.has(k)) by.set(k, []); by.get(k).push([i, o]); o += d.sets[i[0]].v; } const m = new Float32Array(12);
    for (const [sec, list] of by) {
      const V = list.reduce((n, [i]) => n + d.sets[i[0]].v, 0), I = list.reduce((n, [i]) => n + d.sets[i[0]].i, 0), B = list.reduce((n, [i]) => n + d.sets[i[0]].b, 0), P = new Float32Array(V * 3), J = new Int8Array(V * 4), C = new Uint8Array(V * 4), K = new Uint8Array(V * 4), U = new Int16Array(V * 2), X = V > 65535 ? new Uint32Array(I) : new Uint16Array(I); let v = 0, big = 0, small = B; const box = new T.Box3(), pt = new T.Vector3();
      for (const [[n, x, y, z, a, p, k, kx, t], from] of list) {
        const q = d.sets[n], tint = d.tints[t]; at(m, x, y, z, a, p, k, 0, kx); const nk = 1 / k, nx = 1 / (k * kx * kx);
        for (let i = 0; i < q.v; i++) {
          const X0 = q.place[i * 3] / 2000, Y0 = q.place[i * 3 + 1] / 2000, Z0 = q.place[i * 3 + 2] / 2000, w = v + i; P[w * 3] = m[0] * X0 + m[1] * Y0 + m[2] * Z0 + x; P[w * 3 + 1] = m[4] * X0 + m[5] * Y0 + m[6] * Z0 + y; P[w * 3 + 2] = m[8] * X0 + m[9] * Y0 + m[10] * Z0 + z; if (i % 7 === 0) box.expandByPoint(pt.set(P[w * 3], P[w * 3 + 1], P[w * 3 + 2]));
          let a0 = q.nor[i * 4] * nx, a1 = q.nor[i * 4 + 1] * nk, a2 = q.nor[i * 4 + 2] * nk, b0 = m[0] * a0 + m[1] * a1 + m[2] * a2, b1 = m[4] * a0 + m[5] * a1 + m[6] * a2, b2 = m[8] * a0 + m[9] * a1 + m[10] * a2; const h = 126 / (Math.hypot(b0, b1, b2) || 1), M = q.mat[i * 3], G = q.mat[i * 3 + 1], F = q.mat[i * 3 + 2]; J[w * 4] = b0 * h; J[w * 4 + 1] = b1 * h; J[w * 4 + 2] = b2 * h; J[w * 4 + 3] = M;
          for (let c = 0; c < 3; c++) { C[w * 4 + c] = q.col[i * 3 + c] * (F && M !== 7 ? tint[c] : 1); K[w * 4 + c] = L[(from + i) * 3 + c]; } C[w * 4 + 3] = G; K[w * 4 + 3] = M === 7 ? F : 0; U[w * 2] = q.uv0[i * 2]; U[w * 2 + 1] = q.uv0[i * 2 + 1];
        }
        for (let i = 0; i < q.b; i++) X[big++] = q.index[i] + v; for (let i = q.b; i < q.i; i++) X[small++] = q.index[i] + v; v += q.v;
      }
      const g = new T.BufferGeometry(), put = (k, a, n, u) => g.setAttribute(k, new T.BufferAttribute(a, n, !!u)); put('position', P, 3); put('nor', J, 4, true); put('col', C, 4, true); put('lit', K, 4, true); put('uv0', U, 2); g.setIndex(new T.BufferAttribute(X, 1)); const x = new T.Mesh(g, this.mStill); x.frustumCulled = false; x.matrixAutoUpdate = false; x.renderOrder = 0; x.box = box.expandByScalar(0.2); x.sec = sec; x.big = B; x.all = I; S.scene.add(x); this.junk.push(g); this.parts.push(x); await rest();
    }
  }
  geo(name) { const q = this.D.sets[this.of[name]]; if (q.g) return q.g; const g = new T.BufferGeometry(); g.setAttribute('place', new T.BufferAttribute(q.place, 3)); g.setAttribute('nor', new T.BufferAttribute(q.nor, 4, true)); g.setAttribute('col', new T.BufferAttribute(q.col, 3, true)); g.setAttribute('mat', new T.BufferAttribute(q.mat, 3)); g.setAttribute('uv0', new T.BufferAttribute(q.uv0, 2)); g.setIndex(new T.BufferAttribute(q.index, 1)); this.junk.push(g); return (q.g = g); }
  pool(name, max = 24) { let p = this.pools.get(name); if (!p) { p = new Pool(this, this.geo(name), this.mMove, max, 1); this.pools.set(name, p); } return p; }
  pane(max = 8) { let p = this.pools.get('pane'); if (!p) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.junk.push(g); p = new Pool(this, g, this.s.mat(PANE_V, PANE_F, { transparent: true, depthWrite: false, side: T.DoubleSide }), max, 41, ['iA', 'iB', 'iC']); this.pools.set('pane', p); } return p; }
  frame(cam) { const e = cam.position, S = this.s; for (const x of this.parts) { const on = !!S.sees(x.sec) && S.fr.intersectsBox(x.box); x.visible = on; if (on) { const d = x.box.distanceToPoint(e); x.geometry.setDrawRange(0, d > (S.low ? 7 : 15) ? x.big : x.all); } } for (const p of this.pools.values()) p.end(); }
  free() { for (const x of this.parts) x.removeFromParent(); for (const p of this.pools.values()) { p.mesh.removeFromParent(); p.mesh.geometry.dispose(); } for (const x of this.junk) x.dispose?.(); }
}
