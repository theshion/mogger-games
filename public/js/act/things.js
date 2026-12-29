// Act Natural: all the things on the lot. Real ones and people who pretend to be one go through the same few lines, so nothing on the screen gives anybody away.
import * as T from '../vendor/three.module.min.js';
import { KINDS, TINTS } from './props.js';
import { tile } from './map.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, soft = (dt, k) => 1 - Math.exp(-dt * k), N = 16; // sixteen numbers for each thing: place and turn, colour and mark, light, where the light comes from
export const SOLID = `vec3 lit(vec3 c, vec3 p, vec3 n, vec3 v, vec4 lc, vec4 ld, float free, float gloss){ vec3 l = lc.rgb*max(.12, 1. + dot(n, ld.xyz)*1.15)*mix(1., free, .92) + beams(p, n); vec3 r = c*l; if (gloss > 0.) { float e = mix(14., 80., gloss), f = .04 + .96*pow(1. - max(0., dot(n, -v)), 5.); vec3 s = lc.rgb*length(ld.xyz)*pow(max(0., dot(n, normalize(normalize(ld.xyz + vec3(0., .001, 0.)) - v))), e)*1.6; for (int i = 0; i < TORCH; i++) { if (uTc[i].w <= 0.) continue; vec3 d = uTa[i].xyz - p; float q = dot(d, d); d *= inversesqrt(q); float k = -dot(d, uTb[i].xyz); if (k < uTb[i].w || q > (uTa[i].w + 1.)*(uTa[i].w + 1.)) continue; s += uTc[i].rgb*uTc[i].w*smoothstep(uTb[i].w, 1., k)*pow(max(0., dot(n, normalize(d - v))), e)*1.8/(1. + q*.05); } r += s*mix(.05, .22, gloss)*(.5 + 2.*f)*free + lc.rgb*f*gloss*.35*free; } return r; }`;
const V = `in vec4 place; in vec2 uv0; in vec4 nor; in vec4 tint; in vec4 iA; in vec4 iB; in vec4 iL; in vec4 iD; out vec3 vP; out vec3 vN; out vec3 vU; out vec4 vT; flat out vec4 vL; flat out vec4 vD; out float vO; flat out float vG; flat out float vE;
void main(){ float g = floor(place.w/64.); vE = step(4., g); vG = g - vE*4.; vec3 q = place.xyz*.0005; float s = sin(iA.w), c = cos(iA.w), w = iD.w; q.x += sin(q.y*9. + w*40.)*w*.05; q.y *= 1. + w*.10; vP = vec3(q.x*c + q.z*s, q.y, q.z*c - q.x*s) + iA.xyz; vec3 n = nor.xyz; vN = vec3(n.x*c + n.z*s, n.y, n.z*c - n.x*s); vU = vec3(uv0*.001953125, place.w - g*64.); vT = vec4(tint.rgb*(nor.w < 0. ? vec3(1.) : iB.rgb), tint.a); vO = abs(nor.w); vL = iL; vD = iD; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }`;
const F = `${SOLID} uniform sampler2DArray uSkin; uniform float uArt, uSprig, uCut; in vec3 vP; in vec3 vN; in vec3 vU; in vec4 vT; flat in vec4 vL; flat in vec4 vD; in float vO; flat in float vG; flat in float vE; out vec4 o;
void main(){ if (vE > .5 && !gl_FrontFacing) discard; float k = floor(vU.z + .5); vec3 n = normalize(vN), v = normalize(vP - cameraPosition); if (!gl_FrontFacing) n = -n;
 if (k > 61.5) { float f = .06 + .94*pow(1. - max(0., dot(-v, n)), 4.); if (grain() > .30 + f*.6) discard; vec3 c = vT.rgb*vT.rgb; o = done(misty(lit(c*.7, vP, n, v, vL, vD, vO, 1.) + vL.rgb*f*.8, vP, cameraPosition)); return; }
 vec4 t = texture(uSkin, vec3(vU.xy, k)); if ((k == uSprig || k == uCut) && t.a < .45) discard; bool art = k > uArt - .5; vec3 c = t.rgb*mix(vec3(1.), vT.rgb, art ? 1. : t.a); c *= c; vec3 r = lit(c, vP, n, v, vL, vD, vO, vG*.34);
 if (vT.a > .01) r += c*vT.a*(art ? t.a : 1.)*3.4*vL.a; if (vD.w < 0.) r = mix(r, vec3(dot(r, vec3(.3, .5, .2)))*vec3(.55, .62, .60), .62*min(1., -vD.w)); o = done(misty(r, vP, cameraPosition)); }`;
// The soft shade around the foot of a thing, or behind a picture on a wall. The nearer to its outline, the darker.
const SHADE_V = `in vec4 sA; in vec4 sB; out vec2 vQ; flat out vec4 vB; void main(){ float s = sin(sA.w), c = cos(sA.w), r = sB.z > 0. ? sB.z : -sB.z; vec2 e = sB.xy + r; vQ = position.xy*e; vB = sB; vec3 p; if (sB.z > 0.) p = vec3(vQ.x*c + vQ.y*s, 0., vQ.y*c - vQ.x*s); else p = vec3(vQ.x*c, vQ.y - r*.25, -vQ.x*s); gl_Position = projectionMatrix*viewMatrix*vec4(sA.xyz + p, 1.); gl_Position.z -= .0005*gl_Position.w; }`;
const SHADE_F = `in vec2 vQ; flat in vec4 vB; out vec4 o; void main(){ float r = abs(vB.z), round_ = step(1., vB.w), k = vB.w - round_*2.; float d = round_ > .5 ? length(vQ) - vB.x : length(max(abs(vQ) - vB.xy, 0.)) + min(0., max(abs(vQ.x) - vB.x, abs(vQ.y) - vB.y)); float a = 1. - smoothstep(-r*.35, r, d); o = vec4(vec3(1. - a*a*k), 1.); }`;
const LIVE = 40; // the first rows of the shades belong to things that move
const RGB = KINDS.map((K) => K.tints.map((t) => TINTS[t] || [1, 1, 1])), BIG = KINDS.map((K) => Math.hypot(K.w, K.h, K.d) / 2);

export class Things {
  constructor(lot, world) { this.lot = lot; this.world = world; this.list = []; this.byId = new Map(); this.live = new Map(); this.meshes = []; this.cam = null; this.junk = []; this.stale = true; this.counts = { near: 0, far: 0, tris: 0 }; }
  async load(step) {
    const [a, b] = await Promise.all([this.lot.ask('things', 'near.bin').then((x) => { step?.(); return x; }), this.lot.ask('things', 'far.bin').then((x) => { step?.(); return x; })]); this.kinds = a.map((o) => o.k); this.no = Object.fromEntries(this.kinds.map((k, i) => [k, i])); this.m = this.lot.mat(V, F, { side: T.DoubleSide });
    const geo = (o) => { const g = new T.BufferGeometry(), at = (k, x, n, unit) => { const q = new T.BufferAttribute(x, n, !!unit); q.onUpload(function () { this.array = null; }); g.setAttribute(k, q); }; at('place', o.place, 4); at('uv0', o.uv0, 2); at('nor', o.nor, 4, true); at('tint', o.tint, 4, true); const ix = new T.BufferAttribute(o.index, 1); ix.onUpload(function () { this.array = null; }); g.setIndex(ix); g.n = o.index.length / 3; this.junk.push(g); return g; };
    this.near = a.map(geo); this.far = b.map((o, i) => (o.index.length < this.near[i].n * 3 * 0.9 ? geo(o) : this.near[i])); this.size = a.map((o) => [o.r, o.top]);
    { const g = new T.InstancedBufferGeometry(), n = 700; g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]); this.sA = new Float32Array(n * 4); this.sB = new Float32Array(n * 4); for (const [k, x] of [['sA', this.sA], ['sB', this.sB]]) { const q = new T.InstancedBufferAttribute(x, 4); q.setUsage(T.DynamicDrawUsage); g.setAttribute(k, q); } g.instanceCount = 0; for (let i = 0; i < LIVE; i++) this.sA[i * 4 + 1] = -99; this.shades = this.lot.add(g, this.lot.mat(SHADE_V, SHADE_F, { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor }), { order: 503 }); }
    return this;
  }
  // One bucket: all things of a kind that are near (or far) in one step
  bucket(kind, far, room) { const src = (far ? this.far : this.near)[kind], g = new T.InstancedBufferGeometry(); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.setIndex(src.index); const a = new Float32Array(room * N), b = new T.InstancedInterleavedBuffer(a, N); b.setUsage(T.DynamicDrawUsage); for (const [k, o] of [['iA', 0], ['iB', 4], ['iL', 8], ['iD', 12]]) g.setAttribute(k, new T.InterleavedBufferAttribute(b, 4, o)); const x = this.lot.add(g, this.m, { order: 300 }); x.visible = false; return { x, g, a, b, n: 0, room, tris: src.n }; }
  make(kind) { return (this.meshes[kind] ||= [null, null]); }
  room(kind, far, n) { const m = this.make(kind); let b = m[far]; if (!b || b.room < n) { if (b) lose(b); b = m[far] = this.bucket(kind, far, Math.max(4, Math.ceil(n * 1.4))); } return b; }

  // t: a thing as play.js knows it { id kind tint x y z a w h d }. live: it moves, so it is drawn on its own and its light is asked for again and again
  put(t) { const o = this.byId.get(t.id) || { id: t.id, light: null }; const moved = o.kind !== t.kind || o.x == null || Math.hypot(o.x - t.x, o.y - t.y, o.z - t.z) > 0.02 || Math.abs(o.a - t.a) > 0.01; Object.assign(o, { kind: t.kind, tint: t.tint, x: t.x, y: t.y, z: t.z, a: t.a }); if (moved) { o.light = null; o.of = tile(o.x, o.z); o.no = this.lot.pieceOf(o.x, o.y + 0.3, o.z); o.table = null; } if (!this.byId.has(t.id)) { this.byId.set(t.id, o); this.list.push(o); } this.stale = true; return o; }
  take(id) { const o = this.byId.get(id); if (!o) return; this.byId.delete(id); const i = this.list.indexOf(o); if (i >= 0) { this.list[i] = this.list.at(-1); this.list.pop(); } this.stale = true; }
  clear() { this.list = []; this.byId.clear(); this.stale = true; for (const k of [...this.live.keys()]) this.still(k); }
  mark(id, k = 1) { const o = this.byId.get(id); if (o) { o.mark = k; this.stale = true; } }
  hop(id) { const o = this.byId.get(id); if (o) { o.hop = 1; this.stale = true; } }
  light(o, world) { const K = KINDS[o.kind], h = K ? K.h : 0.3, y = o.y + (K?.wall ? h / 2 : clamp(h * 0.6, 0.25, 1.2)), s = K?.wall ? K.d / 2 + 0.12 : 0; return this.lot.breath(o.x + Math.sin(o.a) * s, y, o.z + Math.cos(o.a) * s, world, o.light || new Float32Array(12)); }
  write(a, i, o, dark, w = 0) { const L = o.light, c = RGB[o.kind]?.[o.tint] || RGB[o.kind]?.[0] || WHITE, p = i * N, k = dark; let y = o.y, wob = 0; if (o.hop > 0) { const q = 1 - o.hop; y += Math.sin(Math.min(1, q * 1.6) * Math.PI) * 0.10; wob = Math.sin(q * 26) * o.hop * 0.8; } a[p] = o.x; a[p + 1] = y; a[p + 2] = o.z; a[p + 3] = o.a; a[p + 4] = c[0]; a[p + 5] = c[1]; a[p + 6] = c[2]; a[p + 7] = 0; for (let q = 0; q < 3; q++) { a[p + 8 + q] = mix(L[q], L[6 + q] + this.lot.dim[q], k); a[p + 12 + q] = mix(L[3 + q], L[9 + q], k); } a[p + 11] = 1 - k; a[p + 15] = o.mark ? -o.mark : wob || w; }
  // Somebody who walks around as a thing, or a thing in the hands. Drawn every time anew.
  move(key, o, dt = 0.016) {
    let l = this.live.get(key); if (!l) this.live.set(key, (l = { o: { light: new Float32Array(12) }, to: new Float32Array(12), t: 0, b: null, far: 0 })); const e = this.lot.eye || o, far = Math.hypot(o.x - e.x, o.z - e.z) > 26 ? 1 : 0; if (l.kind !== o.kind || !l.b || l.far !== far) { this.drop(l); l.kind = o.kind; l.far = far; l.b = this.bucket(o.kind, far, 1); l.b.g.instanceCount = 1; l.b.x.renderOrder = 299; }
    Object.assign(l.o, o); if ((l.t -= dt) <= 0) { l.t = 0.12 + Math.random() * 0.05; const w = l.o.light; l.o.light = l.to; this.light(l.o, this.world); l.o.light = w; if (!l.lit) { w.set(l.to); l.lit = true; } } const k = soft(dt, 9), L = l.o.light; for (let i = 0; i < 12; i++) L[i] += (l.to[i] - L[i]) * k; l.b.x.visible = true; l.b.x.userData.g = o.y; this.write(l.b.a, 0, l.o, this.lot.off[tile(o.x, o.z)], o.wob || 0); l.b.b.needsUpdate = true; l.at = o; l.show = true; return l;
  }
  still(key) { const l = this.live.get(key); if (l) { this.drop(l); this.live.delete(key); } }
  drop(l) { if (l.b) { lose(l.b); l.b = null; } }
  // Which of them can be seen: looked up again only after the camera has moved or turned a little.
  frame(dt, cam) { this.look(dt, cam); this.moving(); }
  look(dt, cam) {
    const e = cam.position, q = cam.quaternion, c = this.cam, lot = this.lot; let again = this.stale || !c || Math.hypot(e.x - c.x, e.y - c.y, e.z - c.z) > 0.6 || Math.abs(q.x * c.q.x + q.y * c.q.y + q.z * c.q.z + q.w * c.q.w) < 0.9985 || c.fov !== cam.fov; for (let k = 0; k < 16; k++) if (this.dim?.[k] !== lot.off[k]) again = true; for (const o of this.hops || []) { o.hop = Math.max(0, o.hop - dt * 1.5); again = true; } if (!again) return; this.stale = false;
    this.cam = { x: e.x, y: e.y, z: e.z, q: q.clone(), fov: cam.fov }; this.dim = Float32Array.from(lot.off); this.hops = []; const P = lot.fr.planes, H = lot.u.uH.value, low = lot.q.low, S = [], near = H * (low ? 0.0062 : 0.0105), least = low ? 3.4 : 2.2, B = (this.tmp ||= Array.from({ length: this.near.length * 2 }, () => [])); for (const l of B) l.length = 0; let budget = 90;
    for (const o of this.list) { // a little more than what is in the picture, for the next few pictures
      const r = BIG[o.kind], K = KINDS[o.kind], dx = o.x - e.x, dz = o.z - e.z, y = o.y + K.h / 2, d = Math.hypot(dx, dz, y - e.y); if ((H * r) / d < least) continue; let out = false; for (let i = 0; i < 4; i++) { const p = P[i]; if (p.normal.x * o.x + p.normal.y * y + p.normal.z * o.z + p.constant < -r - 0.9 - d * 0.06) { out = true; break; } } if (out) continue; if (d > 5 && !lot.sees(o.no)) continue;
      if (!o.light) { if (budget-- > 0 || d < 14) o.light = this.light(o, this.world); else { this.stale = true; continue; } } if (o.hop > 0) this.hops.push(o); o.d = d; B[o.kind * 2 + ((H * r) / d < near * 22 * (0.5 + r * 0.5) && d > 7 ? 1 : 0)].push(o); if (d < (low ? 18 : 34)) S.push(o);
    }
    let nN = 0, nF = 0, tris = 0; for (let k = 0; k < this.near.length; k++) for (const f of [0, 1]) { const l = B[k * 2 + f], m = this.meshes[k]?.[f]; if (!l.length) { if (m) m.x.visible = false; continue; } const b = this.room(k, f, l.length); l.forEach((o, i) => this.write(b.a, i, o, lot.off[o.of])); b.b.clearUpdateRanges(); b.b.addUpdateRange(0, l.length * N); b.b.needsUpdate = true; b.g.instanceCount = l.length; b.x.visible = true; b.x.renderOrder = 200 + Math.min(90, l[0].d); tris += l.length * b.tris; f ? (nF += l.length) : (nN += l.length); }
    this.counts = { near: nN, far: nF, tris }; this.shade(S);
  }
  shade(S) { // sorted by distance, the nearest ones when there are too many
    const max = this.sA.length / 4 - LIVE; if (S.length > max) S.sort((a, b) => a.d - b.d); let n = LIVE; for (const o of S) { if (n >= max + LIVE) break; if (!o.hidden && this.stain(n, o)) n++; } this.shades.geometry.instanceCount = n; this.all = n;
  }
  moving() { // what moves takes its shade along in every picture
    let n = 0; for (const l of this.live.values()) if (l.show && l.at && !l.at.bare && !l.at.hidden && n < LIVE) { l.o.d = 0; l.o.table = null; if (this.stain(n, l.o)) n++; } for (let i = n; i < this.moved; i++) this.sA[i * 4 + 1] = -99; const to = this.all || Math.max(n, this.moved || 0); this.moved = n; this.all = 0; if (!to) return;
    const g = this.shades.geometry; for (const k of ['sA', 'sB']) { const q = g.attributes[k]; q.clearUpdateRanges(); q.addUpdateRange(0, to * 4); q.needsUpdate = true; } this.shades.visible = g.instanceCount > 0;
  }
  stain(n, o) {
    const K = KINDS[o.kind]; if (!K) return false; const i = n * 4, wall = K.wall, up = o.y > 0.05 && !wall; if (up && o.table == null) { const f = this.world.floor(o.x + Math.cos(o.a) * K.w * 0.5, o.y + 0.03, o.z - Math.sin(o.a) * K.w * 0.5, 0.05, 0.02, null); o.table = f && Math.abs(f.y - o.y) < 0.05 ? 1 : 0; }
    this.sA[i] = o.x - (wall ? Math.sin(o.a) * (K.d / 2 - 0.004) : 0); this.sA[i + 1] = o.y + (wall ? K.h / 2 : 0.012); this.sA[i + 2] = o.z - (wall ? Math.cos(o.a) * (K.d / 2 - 0.004) : 0); this.sA[i + 3] = o.a; const r = clamp(Math.min(K.h, 1.1) * 0.26, 0.03, 0.26) * (up && !o.table ? 0.25 : 1);
    this.sB[i] = (wall ? K.w : K.round ? K.r * 2 : K.w) / 2 * 0.97; this.sB[i + 1] = (wall ? K.h : K.round ? K.r * 2 : K.d) / 2 * 0.97; this.sB[i + 2] = wall ? -0.07 : r; this.sB[i + 3] = (K.round && !wall ? 2 : 0) + clamp(0.58 - (o.d || 0) * 0.009, 0.2, 0.58); return true;
  }
  free() { for (const l of this.live.values()) this.drop(l); for (const m of this.meshes) for (const b of m || []) if (b) lose(b); for (const g of this.junk) g.dispose(); this.meshes = []; this.live.clear(); }
}
const WHITE = [1, 1, 1];
// Throws one bucket away. The shape itself belongs to all buckets of a kind and stays on the graphics chip.
const lose = ({ x, g }) => { x.removeFromParent(); for (const k of ['place', 'uv0', 'nor', 'tint']) delete g.attributes[k]; g.index = null; g.dispose(); };
