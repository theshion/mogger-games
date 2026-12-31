// The paintings on the walls: the real ones, empty frames, the fakes of the players and those that security has found out.
import * as T from '../vendor/three.module.min.js';
import { FRAMES, GIANTS } from './map.js';
import { BIGS } from './names.js';
import { COMMON } from './glsl.js';
import { picture } from './files.js';
import { asTex } from './stage.js';
import { CW, CH, lies } from './canvas.js';
const N = FRAMES.length, ALL = [...FRAMES, ...GIANTS], CELLS = 16;
// Where a point of a painting is: u to the right, v up, both from the middle in metres; o: in front of it
export const spot = (F, u, v, o = 0, out = []) => { const c = Math.cos(F.a), s = Math.sin(F.a); out[0] = F.x + u * c + o * s; out[1] = F.y + v; out[2] = F.z - u * s + o * c; return out; };
const V = `${COMMON.replace('#ifdef VERT', '#if 1')}uniform mat4 projectionMatrix, viewMatrix; in vec3 position; in vec4 uv0; in vec4 cell; in vec4 more; out vec3 vP; out vec4 vU; flat out vec4 vC, vM; void main(){ vP = position; vU = uv0; vC = cell; vM = more; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }`;
const F_ = `${COMMON}uniform sampler2D uArtS, uBig, uFake, uNear, uL0, uL1, uStamp; uniform float uGain, uNearI; uniform vec4 uS[${ALL.length}]; uniform vec3 cameraPosition; in vec3 vP; in vec4 vU; flat in vec4 vC, vM; out vec4 o;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); } float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
vec3 cut(sampler2D t, vec4 c, vec2 q, vec2 size){ q = clamp(q, .004, .996); vec2 uv = c.xy + q*c.zw, a = dFdx(vU.xy)*size, b = dFdy(vU.xy)*size; float l = clamp(.5*log2(max(max(dot(a, a), dot(b, b)), 1e-6)) - .35, 0., 3.2); return textureLod(t, uv, l).rgb; }
void main(){ int id = int(vM.x); vec4 S = uS[id]; vec2 q = vU.xy, m = q*vM.zw; float st = S.x; bool lie = vM.y > .5 && vM.y < 1.5; vec2 up = lie ? vec2(q.y, 1. - q.x) : q; vec3 c = vM.y > 1.5 ? cut(uBig, vC, q, vM.zw*128.) : abs(floor(vM.x) - uNearI) < .5 ? texture(uNear, clamp(q, .003, .997)).rgb : cut(uArtS, vC, up, vec2(256., 320.)); float shine = .10;
 vec2 e = min(m, vM.zw - m); float d = min(e.x, e.y);
 if (st > .5) {
  float w = .030 + .030*nz(m*9. + S.w) + .012*nz(m*46.); int bits = int(S.y + .5); bool left = m.x < vM.z - m.x, top = m.y < vM.w - m.y; float ed = e.y < e.x ? (top ? 0. : 2.) : (left ? 3. : 1.); 
  if (st < 1.5) { if (((bits >> int(ed)) & 1) == 1) { float k = abs(d - w*.75); c = mix(vec3(.10, .07, .06), c, smoothstep(.002, .007, k)); c *= 1. - .25*smoothstep(.03, .0, d - w*.75)*step(w*.75, d); } }
  else if (st < 2.5) { if (d > w) { vec2 g = m*vec2(1., 5.); float b = nz(vec2(m.x*3., floor(m.y/.17)*7.))*.5 + nz(vec2(m.x*24., m.y*90.))*.35; c = mix(vec3(.50, .36, .25), vec3(.66, .50, .35), b); c *= 1. - .45*smoothstep(.985, 1., abs(fract(m.y/.17)*2. - 1.)); c *= .55 + .45*smoothstep(0., .13, d - w); shine = 0.; } else { c = mix(c, vec3(.95, .92, .85), smoothstep(w*.55, w*.92, d)); c *= mix(1., .72, smoothstep(w*.90, w, d)); } }
  else { vec4 f = vec4(mod(S.z, 4.)*.25, floor(S.z*.25)*.25, .25, .25); c = cut(uFake, f, up, vec2(256., 320.)); shine = .02; vec2 t = min(m, vM.zw - m); vec2 n = vec2(t.x + t.y - .115, t.x - t.y); if (abs(n.x) < .034 && abs(n.y) < .115) { float a = .80 + .10*nz(m*70.); c = mix(c, vec3(.93, .86, .66)*a, .86); }
   if (st > 3.5) { float g = dot(c, vec3(.3, .55, .15)); c = mix(vec3(g), c, .45)*.80; vec2 s = (m - vM.zw*.5)/vec2(min(vM.z, 1.5)*.92); s = mat2(.966, .259, -.259, .966)*s; s.y *= 2.6; if (abs(s.x) < .5 && abs(s.y) < .5) { float a = texture(uStamp, s + .5).r; c = mix(c, vec3(.88, .10, .08), a*(.82 + .18*nz(m*60.))); } } }
 }
 c *= c; vec3 l = fract(vM.x) < .1 ? textureLod(uL0, vU.zw, 0.).rgb : textureLod(uL1, vU.zw, 0.).rgb; l *= l*uGain; vec3 n = normalize(cross(dFdx(vP), dFdy(vP))), v = normalize(vP - cameraPosition), h = reflect(v, n); float f = pow(1. - abs(dot(n, v)), 4.); o = done(misty(c*l*1.04 + l*(shine*f + shine*.35*pow(max(0., h.y), 5.)), distance(vP, cameraPosition))); }`;
const stamp = () => { const c = document.createElement('canvas'); c.width = 256; c.height = 100; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 100); x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.roundRect?.(8, 8, 240, 84, 14); x.stroke(); x.font = '70px Lilita, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Fake', 128, 54); const t = new T.CanvasTexture(c); t.flipY = false; return t; };
const PROUD = new Set(['grand', 'red', 'ring', 'atrium']); // here a strip runs along the wall at the height of the paintings: they hang in front of it
export class Art {
  constructor(stage) { this.s = stage; this.S = ALL.map((_, i) => new T.Vector4(0, 0, 0, i * 3.7)); this.cells = new Map(); this.list = []; this.near = -1; this.pix = new Map(); }
  async load() {
    const [a, b] = await Promise.all([picture('art.webp'), picture('big.webp')]), s = this.s, mip = { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }, P = [], U = [], C = [], M = [], I = []; const ta = asTex(a, mip), tb = asTex(b, mip); this.cv = document.createElement('canvas'); this.cv.width = CW * 4; this.cv.height = CH * 4; this.x = this.cv.getContext('2d'); this.x.fillStyle = '#f3ecdc'; this.x.fillRect(0, 0, CW * 4, CH * 4); this.tf = new T.CanvasTexture(this.cv); Object.assign(this.tf, { flipY: false, ...mip, colorSpace: T.NoColorSpace }); this.none = asTex(this.cv, {}); this.st = stamp();
    ALL.forEach((F, i) => { const [map, ...l] = s.head.pics[i], big = i >= N, k = big ? 2 : lies(i) ? 1 : 0, cell = big ? BIGS[i - N] : [(i % 8) / 8, Math.floor(i / 8) / 5, 1 / 8, 1 / 5], o = P.length / 3; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], c) => { const on = PROUD.has(F.r), more = on ? 0.009 : 0; P.push(...spot(F, u * (F.w / 2 + more), v * (F.h / 2 + more), on ? 0.016 : -0.013)); U.push((u + 1) / 2, (1 - v) / 2, l[c * 2], l[c * 2 + 1]); C.push(...cell); M.push(i + (map ? 0.25 : 0), k, F.w, F.h); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    const g = new T.BufferGeometry(), at = (n, x, k) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(x), k)); at('position', P, 3); at('uv0', U, 4); at('cell', C, 4); at('more', M, 4); g.setIndex(I); this.m = s.mat(V, F_, {}, { uArtS: { value: ta }, uBig: { value: tb }, uFake: { value: this.tf }, uNear: { value: this.none }, uNearI: { value: -1 }, uStamp: { value: this.st }, uS: { value: this.S } }); this.mesh = new T.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 1; s.scene.add(this.mesh); this.junk = [g, ta, tb, this.tf, this.none, this.st]; return this;
  }
  // l: [[frame, state, edges cut, which canvas, how alike]], works: the fakes. State: 0 real, 2 empty, 3 a fake hangs, 4 found out
  set(l, works) { this.list = l; this.works = works; for (let i = 0; i < N; i++) this.S[i].x = this.S[i].y = 0; for (const [i, s, e, c] of l) { this.S[i].x = s || (e ? 1 : 0); this.S[i].y = e; if (s >= 3) { this.S[i].z = this.cell(c); works.look(c); } } }
  cell(id) { let k = this.cells.get(id); if (k == null) { k = 0; const used = new Set(this.cells.values()); while (used.has(k) && k < CELLS - 1) k++; this.cells.set(id, k); } return k; }
  edges(i, e) { const s = this.S[i]; if (s.x < 2) { s.x = e ? 1 : 0; s.y = e; } } // the own knife is seen at once
  frame(near) { // near: the painting in front of the player gets a finer picture
    let hot = false; for (const [, s, , c] of this.list) if (s >= 3) { const w = this.works.get(c); if (w && (w.shown !== w.st.length || w.new)) { this.works.look(c); w.shown = w.st.length; w.new = 0; const k = this.cell(c); this.x.drawImage(w.cv, (k % 4) * CW, Math.floor(k / 4) * CH); hot = true; } } if (hot) this.tf.needsUpdate = true;
    if (near === this.near) return; this.near = near; const u = this.m.uniforms; u.uNearI.value = -1; if (near < 0 || near >= N) return; const have = this.pix.get(near); if (have) { u.uNear.value = have; u.uNearI.value = near; return; }
    picture(`p-${near}.webp`).then((im) => { if (!this.mesh.parent) return; const t = asTex(im, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 }); this.pix.set(near, t); if (this.pix.size > 6) { const [k, old] = this.pix.entries().next().value; if (k !== this.near) { old.dispose(); this.pix.delete(k); } } if (this.near === near) { u.uNear.value = t; u.uNearI.value = near; } }).catch(() => 0);
  }
  free() { this.mesh?.removeFromParent(); for (const x of this.junk || []) x.dispose(); for (const t of this.pix.values()) t.dispose(); }
}
