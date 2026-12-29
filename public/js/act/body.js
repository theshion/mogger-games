// Act Natural: the people. Two bodies, one in a green suit and one of the night crew, and nothing recorded: feet stay where they are put, hands hold what is carried.
import * as T from '../vendor/three.module.min.js';
import { file, buffer } from './files.js';
import { SOLID } from './things.js';
import { tile } from './map.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (x) => x * x * (3 - 2 * x), soft = (dt, k) => 1 - Math.exp(-dt * k), TAU = Math.PI * 2;
export const wrap = (a) => a - Math.round(a / TAU) * TAU;
const [HIPS, SPINE, CHEST, HEAD, UAL, LAL, HAL, UAR, LAR, HAR, ULL, LLL, FOL, ULR, LLR, FOR] = Array.from({ length: 16 }, (_, i) => i);
// The colour of everybody's bands, caps and names, by seat. Strong ones, none of them the green of the suits.
export const OWN = [[1, 0.36, 0.08], [0.16, 0.52, 1], [1, 0.18, 0.42], [1, 0.80, 0.10], [0.58, 0.34, 1], [0.10, 0.86, 0.90], [0.95, 0.95, 0.92], [1, 0.45, 0.72], [0.72, 0.46, 0.22], [0.50, 0.70, 1], [1, 0.12, 0.10], [0.80, 0.62, 1], [0.98, 0.62, 0.40], [0.35, 0.40, 0.95], [0.72, 0.74, 0.78], [0.92, 0.28, 0.86]].map((c) => c.map((v) => v * v));
export const GREEN = [0.05, 0.62, 0.16], NAVY = [0.05, 0.065, 0.11], EARTH = [0.10, 0.095, 0.085], AMBER = [0.95, 0.62, 0.05];

const BODY_V = `in vec4 si; in vec4 sw; uniform vec4 uBone[48]; uniform vec4 uSee; out vec3 vP; out vec3 vN; out vec2 vU; out vec3 vR;
void main(){ vec3 q = position*3.; vec4 p = vec4(q, 1.); ivec4 i = ivec4(si + .5)*3; vec4 a = uBone[i.x]*sw.x + uBone[i.y]*sw.y + uBone[i.z]*sw.z + uBone[i.w]*sw.w, b = uBone[i.x + 1]*sw.x + uBone[i.y + 1]*sw.y + uBone[i.z + 1]*sw.z + uBone[i.w + 1]*sw.w, c = uBone[i.x + 2]*sw.x + uBone[i.y + 2]*sw.y + uBone[i.z + 2]*sw.z + uBone[i.w + 2]*sw.w;
 vP = vec3(dot(a, p), dot(b, p), dot(c, p)); vN = vec3(dot(a.xyz, normal), dot(b.xyz, normal), dot(c.xyz, normal)); vU = uv; vR = q; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }`;
const BODY_F = `${SOLID} uniform vec3 uTeam, uCoat, uLegs, uKey; uniform vec4 uSee, uLc, uLd; uniform sampler2D uCol, uNor, uMask; uniform float uFine; in vec3 vP; in vec3 vN; in vec2 vU; in vec3 vR; out vec4 o;
void main(){ if (uSee.w < 1. && grain() > uSee.w) discard; vec2 u = vec2(vU.x, 1. - vU.y); vec3 c = texture(uCol, u).rgb; c *= c; vec3 m = texture(uMask, u).rgb, n = normalize(vN), v = normalize(vP - cameraPosition), n0 = n; if (!gl_FrontFacing) n = -n;
 if (uFine > 0.) { vec3 t = texture(uNor, u).rgb*2. - 1., a = dFdx(vP), b = dFdy(vP); vec2 s = dFdx(vU), w = dFdy(vU); vec3 bp = cross(b, n), ap = cross(n, a), x = bp*s.x + ap*w.x, y = bp*s.y + ap*w.y; float k = max(dot(x, x), dot(y, y)); k = k > 0. ? inversesqrt(k) : 0.; k *= gl_FrontFacing ? 1. : -1.; n = normalize(x*(t.x*k*1.25) + y*(t.y*k*1.25) + n*max(.25, t.z)); }
 float r = smoothstep(.35, .62, m.r), g = smoothstep(.25, .5, m.g); c = mix(c, c*mix(uLegs*2.2, uCoat*1.6, smoothstep(.70, .88, m.g)), g*(1. - r)); c = mix(c, c*uTeam*1.05 + uTeam*.02, r); float lens = smoothstep(.4, .6, m.b);
 vec3 key = vec3(0.); float k = uSee.z; if (k > 0.) { vec3 q = floor(vR*vec3(38., 56., 38.)); float e = fract(sin(dot(q, vec3(12.989, 78.233, 37.719)))*43758.5453)*.30 + (1. - vR.y/1.95)*.70, z = k*1.10 - e; if (z > 0.) discard; key = uKey*smoothstep(-.16, -.01, z)*2.6; }
 vec3 q = lit(c, vP, n, v, uLc, uLd, 1., lens*.9 + .05); if (lens > 0.) { vec3 h = reflect(v, n); q += lens*(uLc.rgb*(.10 + .9*smoothstep(.2, .9, h.y))*.55*(.25 + .75*pow(1. - max(0., dot(n, -v)), 3.))); } if (gl_FrontFacing) { float f = 1. - max(0., dot(n0, -v)); q += uTeam*f*f*f*uLd.w*(.25 + .75*clamp(n0.y + .45, 0., 1.)); } o = done(misty(q, vP, cameraPosition) + key); }`;
// What is held: the same shapes as the things, but turned in every way
const HELD_V = `in vec4 place; in vec2 uv0; in vec4 nor; in vec4 tint; uniform mat4 uG; out vec3 vP; out vec3 vN; out vec3 vU; out vec4 vT; out float vO; flat out float vG; void main(){ vG = mod(floor(place.w/64.), 4.); vec4 p = uG*vec4(place.xyz*.0005, 1.); vP = p.xyz; vN = mat3(uG)*nor.xyz; vU = vec3(uv0*.001953125, mod(place.w, 64.)); vT = tint; vO = abs(nor.w); gl_Position = projectionMatrix*viewMatrix*p; }`;
const HELD_F = `${SOLID} uniform sampler2DArray uSkin; uniform float uArt; uniform vec4 uSee, uLc, uLd; uniform float uOn; in vec3 vP; in vec3 vN; in vec3 vU; in vec4 vT; in float vO; flat in float vG; out vec4 o; void main(){ if (uSee.w < 1. && grain() > uSee.w) discard; if (uSee.z > 0. && grain() < uSee.z) discard; float k = floor(vU.z + .5); vec3 n = normalize(vN), v = normalize(vP - cameraPosition); if (!gl_FrontFacing) n = -n; vec4 t = texture(uSkin, vec3(vU.xy, k)); bool art = k > uArt - .5; vec3 c = t.rgb*mix(vec3(1.), vT.rgb, art ? 1. : t.a); c *= c; if (k > 61.5) c = vec3(.5); vec3 r = lit(c, vP, n, v, uLc, uLd, vO, max(.3, vG*.34)); r += c*vT.a*(art ? t.a : 1.)*4.*uOn; o = done(misty(r, vP, cameraPosition)); }`;
const BLOB_V = `in vec4 spot; in vec3 lean; out vec2 vU; out float vK; void main(){ vec2 q = position.xy; vU = q; vK = lean.z; vec3 p = spot.xyz + vec3(q.x*spot.w, (q.x*lean.x + q.y*lean.y)*spot.w, q.y*spot.w); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); gl_Position.z -= .0006*gl_Position.w; }`;
const BLOB_F = `in vec2 vU; in float vK; out vec4 o; void main(){ float r = length(vU); if (r > 1.) discard; float a = (1. - r); a = a*a*(3. - 2.*a)*vK; o = vec4(vec3(1. - a), 1.); }`;

const q0 = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), m0 = new T.Matrix4(), v0 = V(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
// A bone that points along d while its knee or elbow looks towards pole.
function along(out, d, pole) { v3.copy(d).normalize(); v4.copy(pole).addScaledVector(v3, -pole.dot(v3)); if (v4.lengthSq() < 1e-8) v4.set(0, 0, 1).addScaledVector(v3, -v3.z); v4.normalize(); v5.crossVectors(v3, v4); return out.setFromRotationMatrix(m0.makeBasis(v5, v3, v4)); }
const euler = (out, yaw, pitch, roll = 0) => { out.setFromAxisAngle(Y, yaw); if (pitch) out.multiply(q2.setFromAxisAngle(X, pitch)); if (roll) out.multiply(q2.setFromAxisAngle(Z, roll)); return out; };
const pic = async (n) => { const b = await file(n); let im; if (window.createImageBitmap) try { im = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch { /* older phones */ } if (!im) { im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); } const t = new T.Texture(im); Object.assign(t, { flipY: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, colorSpace: T.NoColorSpace, needsUpdate: true }); return t; };

export class People {
  constructor(lot, things, world, low) { this.lot = lot; this.things = things; this.world = world; this.low = low; this.list = []; this.junk = []; this.turn = 0; }
  async load(max = 16, step) {
    const wide = (src, k, Kind) => { const v = src.length / k, o = new Kind(v * 4); for (let i = 0; i < v; i++) for (let j = 0; j < k; j++) o[i * 4 + j] = src[i * k + j]; return o; };
    const one = async (n) => { const [a, c, b, m] = await Promise.all([buffer(`${n}.bin`), pic(`${n}-c.webp`), pic(`${n}-n.webp`), pic(`${n}-m.webp`)]), k = new DataView(a).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, k))), at = 4 + k; this.junk.push(c, b, m); step?.();
      const lods = h.lods.map((l) => { let o = at + l.at; const part = (Kind, q) => { const x = new Kind(a.slice(o, o + q * Kind.BYTES_PER_ELEMENT)); o += q * Kind.BYTES_PER_ELEMENT; return x; }, g = new T.BufferGeometry(), v = l.v; g.setAttribute('position', new T.BufferAttribute(wide(part(Int16Array, v * 3), 3, Int16Array), 4, true)); g.setAttribute('uv', new T.BufferAttribute(part(Uint16Array, v * 2), 2, true)); const ix = part(Uint16Array, l.i); g.setAttribute('normal', new T.BufferAttribute(wide(part(Int8Array, v * 3), 3, Int8Array), 4, true)); g.setAttribute('si', new T.BufferAttribute(part(Uint8Array, v * 4), 4)); g.setAttribute('sw', new T.BufferAttribute(part(Uint8Array, v * 4), 4, true)); g.setIndex(new T.BufferAttribute(ix, 1)); this.junk.push(g); return g; }), A = h.at.map((p) => V(...p)), rest = {}, grip = {};
      const arms = new T.BufferGeometry(); { const g = lods[0], s = g.attributes.si.array, w = g.attributes.sw.array, ix = g.index.array, l = [], mine = (i) => { let x = 0; for (let k = i * 4; k < i * 4 + 4; k++) if ([LAL, HAL, LAR, HAR].includes(s[k])) x += w[k]; return x > 127; }; for (let t = 0; t < ix.length; t += 3) if (mine(ix[t]) && mine(ix[t + 1]) && mine(ix[t + 2])) l.push(ix[t], ix[t + 1], ix[t + 2]); for (const k in g.attributes) arms.setAttribute(k, g.attributes[k]); arms.setIndex(new T.BufferAttribute(new Uint16Array(l), 1)); this.junk.push(arms); } // lower arms and hands, all that the own eyes see
      const inv = (from, to, pole) => along(new T.Quaternion(), v0.copy(A[to]).sub(A[from]), pole).invert().clone(); for (const [a1, b1, c1] of [[UAL, LAL, HAL], [UAR, LAR, HAR], [ULL, LLL, FOL], [ULR, LLR, FOR]]) { const d = V().copy(A[c1]).sub(A[a1]), t = V().copy(A[b1]).sub(A[a1]).dot(d) / d.lengthSq(), pole = V().copy(A[b1]).sub(A[a1]).addScaledVector(d, -t); rest[a1] = { i: inv(a1, b1, pole), j: inv(b1, c1, pole), l1: A[a1].distanceTo(A[b1]), l2: A[b1].distanceTo(A[c1]) }; }
      for (const s of 'LR') { const g = h.grip[s], f = V(...g.f), u = V(...g.u); u.addScaledVector(f, -u.dot(f)).normalize(); grip[s] = { off: V(...g.at).sub(A[s === 'L' ? HAL : HAR]), inv: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f, u, V().crossVectors(f, u))).invert() }; } return { lods, arms, A, rest, grip, uCol: c, uNor: b, uMask: m }; };
    [this.suit, this.crew] = await Promise.all([one('suit'), one('crew')]);
    const hold = (F, U) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(F.normalize(), U, V().crossVectors(F, U))); this.holds = { R: hold(V(0, 0, 1), V(0, 1, 0)), L: hold(V(0, 0, 1), V(0, 1, 0)), T: hold(V(-1, 0, 0), V(0, 0, 1)) };
    { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]); this.bs = new Float32Array(max * 4); this.bl = new Float32Array(max * 3); g.setAttribute('spot', new T.InstancedBufferAttribute(this.bs, 4)); g.setAttribute('lean', new T.InstancedBufferAttribute(this.bl, 3)); g.instanceCount = max; this.blobs = this.lot.add(g, this.lot.mat(BLOB_V, BLOB_F, { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor }), { order: 504 }); }
    for (let i = 0; i < max; i++) this.list.push(new Figure(this, i)); return this;
  }
  // everything that belongs to all of them, once per picture
  frame(dt, cam) {
    const e = cam.position; this.turn = (this.turn + 1) % 6;
    this.list.forEach((f, i) => { const on = f.on, far = Math.hypot(f.pos.x - e.x, f.pos.y - e.y, f.pos.z - e.z); f.mesh.visible = on; f.cam.visible = f.torch.visible = on && f.wear === 1 && !f.bare; if (on) { if (i % 6 === this.turn || f.fresh) f.sense(); f.shine(dt); f.mesh.geometry = f.arms ? f.kit.arms : f.kit.lods[far > 15 || this.low ? 1 : 0]; f.own.uFine.value = far < 14 && !this.low ? 1 : 0; }
      const b = i * 4, fl = on && !f.arms ? f.ground() : null; if (fl) { const h = Math.max(0, f.pos.y - fl.y), k = clamp(1 - h / 4) * (1 - f.gone); this.bs.set([f.pos.x + f.sway.x, fl.y + 0.03, f.pos.z + f.sway.z, 0.44 + h * 0.10], b); this.bl.set([fl.gx, fl.gz, 0.66 * k], i * 3); } else this.bs[b + 3] = 0; });
    const q = this.blobs.geometry.attributes; q.spot.needsUpdate = q.lean.needsUpdate = true;
  }
  free() { for (const f of this.list) f.free(); for (const x of this.junk) x.dispose(); this.list = []; }
}

const NP = 32; // what a pose says, see stand
const P0 = new Float32Array(NP), P1 = new Float32Array(NP), blend = (k) => { if (k > 0.001) for (let i = 0; i < NP; i++) P0[i] = mix(P0[i], P1[i], k); };
// 0 hips y z yaw pitch roll | 5 back pitch, chest pitch yaw, head pitch | 9 left foot x y z tip | 13 right foot | 17 knees out | 18 right hand x y z, its pitch yaw roll | 24 left hand x y z, its pitch yaw roll | 30 how much the right and the left hand follow the look
const say = (o, ...a) => { for (let i = 0; i < NP; i++) o[i] = a[i] ?? 0; };

export class Figure {
  constructor(p, i) {
    this.p = p; this.i = i; this.wear = -1; const u = p.lot.u, th = p.things; this.own = { uBone: { value: new Float32Array(192) }, uTeam: { value: V(...OWN[i % 16]) }, uCoat: { value: V(...GREEN) }, uLegs: { value: V(...GREEN) }, uKey: { value: V(0.05, 0.9, 0.22) }, uLc: { value: new T.Vector4(0.2, 0.2, 0.2, 1) }, uLd: { value: new T.Vector4(0, 0.6, 0, 0.05) }, uSee: { value: new T.Vector4(1, 1, 0, 1) }, uFine: { value: 1 }, uCol: { value: null }, uNor: { value: null }, uMask: { value: null }, uOn: { value: 1 } };
    this.mesh = p.lot.add(p.suit.lods[0], p.lot.mat(BODY_V, BODY_F, { uniforms: { ...u, ...this.own }, side: T.DoubleSide }), { order: 295 }); const held = (k) => { const uG = { value: new T.Matrix4() }, x = p.lot.add(th.near[th.no[k]], p.lot.mat(HELD_V, HELD_F, { uniforms: { ...u, ...this.own, uG }, side: T.DoubleSide }), { order: 296 }); x.visible = false; x.g = uG.value; return x; }; this.cam = held('xcam'); this.torch = held('xlamp');
    this.P = Array.from({ length: 16 }, () => V()); this.Q = Array.from({ length: 16 }, () => new T.Quaternion()); this.R = V(); this.RQ = new T.Quaternion(); this.L = V(); this.LQ = new T.Quaternion(); this.root = new T.Quaternion(); this.pos = V(); this.sway = V(); this.vel = V(); this.w = {}; this.feet = [0, 0]; this.light = new Float32Array(12); this.col = [0.2, 0.2, 0.2, 0, 0.5, 0]; this.dress(0); this.reset();
  }
  reset() { Object.assign(this, { on: false, bare: false, arms: false, gone: 0, going: 0, yaw: 0, pitch: 0, face: 0, y: null, phase: Math.random(), kick: 0, fresh: true, fade: 1, act: null, t: Math.random() * 9, turning: false, last: null, tap: false }); Object.assign(this.w, { air: 0, low: 0, win: 0, aim: 0, go: 0, run: 0, climb: 0, fps: 0, fear: 0, up: 0 }); this.vel.set(0, 0, 0); this.sway.set(0, 0, 0); }
  // 0 the green suit, 1 a jacket of the crew
  dress(k) { if (this.wear === k) return; this.wear = k; const kit = (this.kit = k ? this.p.crew : this.p.suit), o = this.own; o.uCol.value = kit.uCol; o.uNor.value = kit.uNor; o.uMask.value = kit.uMask; o.uCoat.value.set(...(k ? NAVY : GREEN)); o.uLegs.value.set(...(k ? EARTH : GREEN)); o.uTeam.value.set(...(k ? AMBER : OWN[this.i % 16])); }
  shot() { this.kick = 1; }
  play(name, len) { this.act = { name, len, t: 0 }; }
  vanish(k = 0.5) { this.going = k; } // seconds until nothing is left. The suit goes, the thing comes
  appear() { this.going = 0; this.gone = 1; this.coming = true; }

  // o: x y z yaw pitch, vx vy vz, air low climb, aim (0..1), win (0..), fps (seen from the own eyes), fear
  update(dt, o) {
    const s = this, w = s.w, A = s.kit.A, crew = s.wear === 1; s.t += dt; if (s.y == null || Math.abs(o.y - s.y) > 1.6 || o.air) s.y = o.y; else s.y += (o.y - s.y) * soft(dt, 17); s.last = [o.x, o.z]; s.pos.set(o.x, s.y, o.z); s.on = true; s.arms = !!o.fps;
    if (s.going) { s.gone = Math.min(1, s.gone + dt / s.going); if (s.gone >= 1) { s.on = false; return; } } else if (s.gone > 0) s.gone = Math.max(0, s.gone - dt / 0.45); const turn1 = s.fresh || o.fps ? 1 : soft(dt, 26); s.yaw += wrap(o.yaw - s.yaw) * turn1; s.pitch += (o.pitch - s.pitch) * turn1;
    const c = Math.cos(s.yaw), n = Math.sin(s.yaw), k14 = soft(dt, 13); s.vel.x += (o.vx - s.vel.x) * k14; s.vel.z += (o.vz - s.vel.z) * k14; s.vel.y += (o.vy - s.vel.y) * k14; const fx = s.vel.x * c - s.vel.z * n, fz = s.vel.x * n + s.vel.z * c, v = Math.hypot(fx, fz), dx = v > 0.05 ? fx / v : 0, dz = v > 0.05 ? fz / v : 1;
    const to = (key, x, up, down = up) => { w[key] += (x - w[key]) * soft(dt, x > w[key] ? up : down); }; s.kick *= Math.exp(-dt * 11);
    to('air', o.air ? 1 : 0, 15, 20); to('low', o.low ? 1 : 0, 13); to('win', o.win ? 1 : 0, 6); to('aim', Math.max(o.aim ?? 0, s.kick > 0.15 ? 1 : 0), 18, 7); to('climb', o.climb ? 1 : 0, 18, 12); to('go', clamp(v / 1.1), 12); to('run', clamp((v - 1.6) / 3.8), 9); to('fear', o.fear ? 1 : 0, 9, 4); to('up', s.act?.name === 'caught' ? 1 : 0, 14, 6); w.fps = o.fps ? 1 : 0;

    // the hips look where the legs go; standing still they wait until the head has turned far
    const m = Math.atan2(dx, dz), back = Math.abs(m) > 1.85, turn = v > 0.4 ? clamp(back ? wrap(m + Math.PI) : m, back ? -0.7 : -0.95, back ? 0.7 : 0.95) - (1 - w.run) * 0.1 : -0.18, want = s.yaw + turn; let df = wrap(want - s.face); if (s.fresh) { s.face = want; df = 0; }
    if (v > 0.4) { s.face += df * soft(dt, 11); s.turning = false; } else { if (Math.abs(df) > 0.95) s.turning = true; else if (Math.abs(df) < 0.06) s.turning = false; if (s.turning) s.face += clamp(df, -dt * 5.5, dt * 5.5); }
    let hw = wrap(s.face - s.yaw); if (Math.abs(hw) > 1.35) { hw = Math.sign(hw) * 1.35; s.face = s.yaw + hw; }

    // steps: a foot stays on the ground for a part of the round trip, then swings to the front
    const T1 = mix(0.98, 0.60, w.run), st = mix(0.62, 0.37, w.run), half = Math.min(mix(0.36, 0.60, w.run), (Math.max(v, s.turning ? 0.9 : 0) * T1 * st) / 2), f = Math.cos(m), was = s.phase; s.phase = (s.phase + (o.air ? 0.25 : 1) * (dt / T1) * (s.turning ? 1.3 : Math.max(w.go, 0.001) * clamp(v / 0.6))) % 1; s.tap = !o.air && v > 1.5 && Math.floor(was * 2) !== Math.floor(s.phase * 2);
    const breath = Math.sin(s.t * 1.9), aim = w.aim, run = w.run * (1 - w.low * 0.6), S1 = Math.sin(s.phase * TAU), C1 = Math.cos(s.phase * TAU), bob = Math.cos((s.phase - st / 2) * TAU * 2), fwd = f * w.go, feet = [];
    for (const [k, q] of [[1, s.phase], [-1, (s.phase + 0.5) % 1]]) { let off, y = 0, tip = 0; if (q < st) { const u = q / st, e = Math.max(0, (u - 0.6) / 0.4); off = 1 - 2 * u; tip = e * 0.75 * run - (1 - Math.min(1, u * 6)) * 0.30 * run; } else { const u = (q - st) / (1 - st); off = -1 + 2 * ease(u); y = mix(0.11, 0.40, run) * Math.sin(Math.PI * u ** 0.85) * (f < 0 ? 0.6 : 1); tip = mix(mix(0.5, 1.15, run), -0.30, ease(Math.min(1, u * 1.15))); } const g = w.go, x = k * mix(0.125, 0.10, g), z = mix(k > 0 ? 0.07 : -0.07, 0, g), cs = Math.cos(hw), sn = Math.sin(hw); feet.push([x * cs + z * sn + dx * off * half * (s.turning ? 0.12 : 1), y * (s.turning ? 0.4 : g), -x * sn + z * cs + dz * off * half * (s.turning ? 0.12 : 1), tip * g * (f < -0.3 ? -0.4 : 1)]); }
    const [L, R] = feet, lean = 0.20 * run * fwd, sw = C1 * w.go * (f < 0 ? -1 : 1), fear = w.fear, ar = mix(0.13, 0.27, run); // the arms go against the legs
    say(P0, 0.905 - 0.045 * run - 0.030 * run * bob - 0.012 * w.go * bob, -0.01, hw + 0.10 * S1 * run, 0.03 + lean * 0.5, -0.05 * dx * run, 0.02 + lean, 0.03 + lean * 1.1 + breath * 0.010, 0.13 * sw * run, 0.01 - lean * 0.5, ...L, ...R, 0.12 * (1 - w.go),
      mix(-0.285, -0.225, run), mix(0.885 + 0.006 * breath, 1.10 + 0.13 * sw + 0.16 * fear, run), mix(0.05, 0.13, run) + ar * sw, 0, 0, 0,
      mix(0.285, 0.225, run), mix(0.885 + 0.006 * breath, 1.10 - 0.13 * sw + 0.16 * fear, run), mix(0.05, 0.13, run) - ar * sw, 0, 0, 0, 0, 0);
    if (crew && !s.bare) { // the camera in the right hand, the torch in the left one
      const j = 0.035 * S1 * run, y0 = 0.02 * Math.abs(S1) * run; P0.set([mix(mix(-0.17, -0.20, run), -0.075, aim), mix(mix(1.14, 1.10, run) + y0, 1.575, aim), mix(mix(0.27, 0.22, run) + j, 0.235, aim), mix(0.30, 0, aim), mix(0.35, 0.02, aim), 0, 0.235, mix(1.30, 1.27, run) + y0, mix(0.30, 0.26, run) - j, 0.02 + 0.05 * S1 * run, -0.05 + 0.05 * S1 * run, 0, mix(0.35, 1, aim), 0.92], 18); P0[7] += -0.12; }
    if (w.low > 0.01) { P1.set(P0); P1[0] = 0.545; P1[1] = -0.10; P1[3] = 0.30; P1[5] = 0.42; P1[6] = 0.40; P1[8] = 0; P1[9] *= 1.2; P1[11] = P1[11] * 0.9 + 0.17; P1[13] *= 1.2; P1[15] = P1[15] * 0.9 - 0.20; P1[16] = 0.12 + P1[14]; P1[17] = 0.55; if (P1[16] < 0.4) P1[14] += 0.05; if (crew && !s.bare) { P1[19] -= 0.44; P1[25] -= 0.44; P1[20] += 0.12; P1[26] += 0.12; } else { P1[18] = -0.24; P1[19] = 0.52 + 0.06 * sw; P1[20] = 0.42 + 0.12 * sw; P1[24] = 0.24; P1[25] = 0.52 - 0.06 * sw; P1[26] = 0.42 - 0.12 * sw; } blend(w.low); }
    if (w.air > 0.01) { const u = clamp(s.vel.y / 7, -1, 1), up = Math.max(0, u), dn = Math.max(0, -u), sn = Math.sin(hw), cs = Math.cos(hw), put = (x, z) => [x * cs + z * sn, -x * sn + z * cs], [ax, az] = put(0.12, mix(0.16, 0.24, up)), [bx, bz] = put(-0.12, mix(-0.12, -0.30, up)); P1.set(P0); P1[0] = 0.92; P1[3] = 0.10 + 0.10 * up; P1[5] = 0.14; P1[6] = 0.14 + 0.1 * dn; P1.set([ax, 0.10 + 0.24 * up + 0.10 * dn, az, 0.45 - 0.5 * dn, bx, 0.12 + 0.10 * up + 0.04 * dn, bz, 0.75 - 0.3 * dn, 0.25], 9); if (!crew || s.bare) { P1.set([-0.42, 1.12 + 0.28 * dn + 0.1 * up, 0.10 + 0.12 * up], 18); P1.set([0.42, 1.12 + 0.28 * dn + 0.1 * up, 0.10 - 0.1 * up], 24); } blend(w.air); }
    if (w.climb > 0.01) { P1.set(P0); P1[0] = 0.95; P1[3] = 0.25; P1[5] = 0.15; P1[6] = 0.0; P1.set([0.11, 0.16, -0.10, 1.0, -0.11, 0.40, 0.18, 0.7, 0.2, -0.20, 1.72, 0.34, 0, 0, 0, 0.20, 1.72, 0.34], 9); blend(w.climb); }
    if (w.up > 0.01) { P1.set(P0); const q = Math.sin(s.t * 23) * 0.02; P1[3] = -0.08; P1[5] = -0.10; P1[6] = -0.12; P1[8] = -0.12; P1.set([-0.34, 1.78 + q, 0.12, -0.3, 0, 0, 0.34, 1.78 - q, 0.12, -0.3, 0, 0, 0, 0], 18); blend(w.up); }
    if (w.win > 0.01) { // a small dance, a different one for everybody
      const b = Math.max(0, Math.sin(s.t * 5.2 + s.i)), a = Math.sin(s.t * 5.2 + s.i), h = Math.sin(s.t * 2.6 + s.i), odd = (s.i + (o.win | 0)) % 4; say(P1, 0.90 - 0.05 * b, 0, -0.1 + 0.22 * h, 0.02, 0.05 * a, -0.02, -0.04, -0.1 - 0.2 * h, -0.06 + 0.08 * b, 0.17 + 0.03 * a, 0.06 * Math.max(0, h), 0.05, 0.3 * Math.max(0, h), -0.17, 0.06 * Math.max(0, -h), -0.04, 0.3 * Math.max(0, -h), 0.22);
      P1.set(odd === 0 ? [-0.36, 1.62 + 0.10 * a, 0.16, -0.4, 0, 0, 0.36, 1.62 - 0.10 * a, 0.16, -0.4, 0, 0, 0, 0] : odd === 1 ? [-0.24, 0.98, 0.12, 0, 0, 0, 0.30, 1.86 + 0.05 * b, 0.10, -1, 0, 0, 0, 0] : odd === 2 ? [-0.18 - 0.12 * a, 1.24, 0.34, 0, 0.5, 0, 0.18 - 0.12 * a, 1.24, 0.34, 0, -0.5, 0, 0, 0] : [-0.30 + 0.24 * h, 1.10 + 0.30 * b, 0.26, 0, 0, 0, 0.30 + 0.24 * h, 1.10 + 0.30 * b, 0.26, 0, 0, 0, 0, 0], 18); blend(w.win); }

    // ---- trunk
    const pit = s.pitch * (1 - w.win), P = s.P, Q = s.Q, hp = P0; if (s.act) { s.act.t += dt; if (s.act.t >= s.act.len) s.act = null; } const act = s.act, q = act ? act.t / act.len : 0;
    P[HIPS].set(s.sway.x, hp[0], hp[1]); euler(Q[HIPS], hp[2], hp[3], hp[4]); const cy = hp[7];
    euler(Q[SPINE], mix(hp[2], cy, 0.5), hp[5] - pit * 0.18, hp[4] * 0.5); euler(Q[CHEST], cy, hp[6] - pit * 0.42, -0.03 * dx * run); euler(Q[HEAD], mix(0, cy, 0.08) + (act?.name === 'look' ? Math.sin(q * TAU) * 0.9 : 0), hp[8] - pit * 0.85, act?.name === 'whistle' ? 0.08 * Math.sin(q * 20) : 0);
    const hang = (b, on) => P[b].copy(A[b]).sub(A[on]).applyQuaternion(Q[on]).add(P[on]); hang(SPINE, HIPS); hang(CHEST, SPINE); hang(HEAD, CHEST); hang(UAL, CHEST); hang(UAR, CHEST); hang(ULL, HIPS); hang(ULR, HIPS);

    // ---- legs, with the ground under each foot
    const near = !o.air && s.w.air < 0.3 && !s.gone && !o.fps, world = s.p.world, grounds = []; let sink = 0; for (const j of [0, 1]) { const x = hp[9 + j * 4], z = hp[11 + j * 4]; let h = 0; if (near) { const fl = world.floor(s.pos.x + x * c + z * n, s.y + 0.42, s.pos.z - x * n + z * c, 0.05, 0.04); h = fl ? clamp(fl.y - s.y, -0.42, 0.42) : 0; } s.feet[j] += (h - s.feet[j]) * soft(dt, 16); grounds.push(s.feet[j]); sink = Math.min(sink, s.feet[j]); }
    if (sink < -0.02) for (const b of [HIPS, SPINE, CHEST, HEAD, UAL, UAR, ULL, ULR]) P[b].y += sink * 0.62;
    for (const [j, U, K, F, k] of [[0, ULL, LLL, FOL, 1], [1, ULR, LLR, FOR, -1]]) { const o1 = 9 + j * 4, tip = hp[o1 + 3]; v0.set(hp[o1], A[F].y + hp[o1 + 1] + grounds[j] + 0.12 * Math.sin(Math.max(0, Math.min(1.5, tip))), hp[o1 + 2]); v1.set(k * hp[17], 0, 1).applyAxisAngle(Y, hp[2]); s.limb(U, K, F, v0, v1); euler(Q[F], hp[2] + k * 0.05, tip); }

    // ---- hands
    if (o.fps) { // seen from the own eyes: both hands sit in the picture and turn with the look
      const e0 = (o.eye ?? 1.62), sway = o.sway || [0, 0], y = 0.010 * Math.abs(S1) * w.go, x1 = 0.008 * S1 * w.go; q0.setFromAxisAngle(X, -s.pitch); const put = (out, x2, y2, z2) => out.set(x2 + x1 + sway[0] * 0.05, y2 + y - sway[1] * 0.05 + 0.004 * breath, z2).applyQuaternion(q0).add(v2.set(0, e0, 0));
      put(s.R, mix(o.R?.[0] ?? -0.175, -0.012, aim), mix(o.R?.[1] ?? -0.165, -0.098, aim), mix(o.R?.[2] ?? 0.40, 0.33, aim) - s.kick * 0.05); s.RQ.copy(q0).multiply(euler(q1, mix(0.16, 0, aim) + sway[0] * 0.3, mix(0.06, 0, aim) + s.kick * 0.10, mix(-0.10, 0, aim)));
      put(s.L, o.L?.[0] ?? 0.215, (o.L?.[1] ?? -0.185) - 0.10 * aim, o.L?.[2] ?? 0.42); s.LQ.copy(q0).multiply(euler(q1, -0.10 + sway[0] * 0.4, 0.02 + sway[1] * 0.3, 0)); // the shoulders turn with the look, so that the hands always reach
      P[UAR].set(-0.20, -0.276, 0.065).applyQuaternion(q0).add(v2.set(0, e0, 0)); P[UAL].set(0.17, -0.276, 0.11).applyQuaternion(q0).add(v2); s.hand('R', s.R, s.RQ, s.p.holds.R, UAR, LAR, HAR, v1.set(-0.5, -0.8, -0.35).applyQuaternion(q0)); s.hand('L', s.L, s.LQ, s.p.holds.L, UAL, LAL, HAL, v1.set(0.5, -0.8, -0.35).applyQuaternion(q0));
    } else for (const [k, j, at, qt, U, K, H] of [['R', 18, s.R, s.RQ, UAR, LAR, HAR], ['L', 24, s.L, s.LQ, UAL, LAL, HAL]]) {
      const side = k === 'R' ? -1 : 1, fol = hp[k === 'R' ? 30 : 31], piv = v0.copy(A[U]).setX(0).sub(A[CHEST]).applyQuaternion(Q[CHEST]).add(P[CHEST]); v2.set(hp[j], hp[j + 1], hp[j + 2]); if (sink < -0.02) v2.y += sink * 0.62; if (fol > 0.01) { q0.setFromAxisAngle(X, -pit * fol); v2.sub(piv).applyQuaternion(q0).add(piv); } if (act?.name === 'whistle' && k === 'R' && !crew) v2.lerp(v3.set(-0.03, P[HEAD].y + 0.07, 0.20), Math.sin(Math.min(1, q * 5, (1 - q) * 5) * Math.PI / 2)); if (act?.name === 'use' && k === 'L') v2.lerp(v3.set(0.12, 1.40, 0.46), Math.sin(q * Math.PI)); at.copy(v2);
      if (crew && !s.bare) { euler(qt, hp[j + 4] + (k === 'R' ? 0 : cy * 0), hp[j + 3] - pit * fol, hp[j + 5]); s.hand(k, at, qt, s.p.holds[k], U, K, H, v1.set(side * 0.6, -0.8, -0.25)); } else { s.limb(U, K, H, v6_.copy(at), v1.set(side * (0.35 + 0.4 * w.win), -0.25 - 0.4 * w.climb, -0.9 * (1 - w.up) * (1 - w.climb))); Q[H].copy(Q[K]); }
    }

    // ---- everything into the numbers the graphics chip reads
    s.root.setFromAxisAngle(Y, s.yaw); const B = s.own.uBone.value; for (let b = 0; b < 16; b++) { q0.copy(s.root).multiply(Q[b]); m0.makeRotationFromQuaternion(q0); const e = m0.elements; v0.copy(P[b]).applyQuaternion(s.root).add(s.pos); const r = A[b], j = b * 12; for (let i = 0; i < 3; i++) { B[j + i * 4] = e[i]; B[j + i * 4 + 1] = e[4 + i]; B[j + i * 4 + 2] = e[8 + i]; B[j + i * 4 + 3] = (i === 0 ? v0.x : i === 1 ? v0.y : v0.z) - (e[i] * r.x + e[4 + i] * r.y + e[8 + i] * r.z); } }
    if (crew) for (const [at, qt, x] of [[s.R, s.RQ, s.cam], [s.L, s.LQ, s.torch]]) { q0.copy(s.root).multiply(qt); v0.copy(at).applyQuaternion(s.root).add(s.pos); x.g.compose(v0, q0, v1.set(1, 1, 1)); }
    s.own.uSee.value.z = s.gone; s.own.uSee.value.w = s.fade; s.fresh = false;
  }
  limb(U, K, F, to, pole) { // two bones reach for a point
    const s = this, r = s.kit.rest[U], P = s.P; v0.copy(to).sub(P[U]); let l = v0.length(); const max = (r.l1 + r.l2) * 0.997, min = Math.abs(r.l1 - r.l2) + 0.10; v0.divideScalar(l || 1); l = clamp(l, min, max); P[F].copy(P[U]).addScaledVector(v0, l); const a = (r.l1 * r.l1 - r.l2 * r.l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, r.l1 * r.l1 - a * a)); v2_.copy(pole).addScaledVector(v0, -pole.dot(v0)); if (v2_.lengthSq() < 1e-6) v2_.set(0, 0, 1); v2_.normalize(); P[K].copy(P[U]).addScaledVector(v0, a).addScaledVector(v2_, h);
    along(s.Q[U], v1_.copy(P[K]).sub(P[U]), v2_).multiply(r.i); along(s.Q[K], v1_.copy(P[F]).sub(P[K]), v2_).multiply(r.j);
  }
  hand(k, at, q, hold, U, L, H, pole) { const g = this.kit.grip[k], Q = this.Q[H]; Q.copy(q); if (hold) Q.multiply(hold); Q.multiply(g.inv); v6_.copy(g.off).applyQuaternion(Q); v7_.copy(at).sub(v6_); this.limb(U, L, H, v7_, pole); }
  // Where the light of the torch begins, and where the flash is
  lens(out) { return out.set(0, 0, 0.16).applyMatrix4(this.torch.g); }
  bulb(out) { return out.set(-0.10, 0.05, 0.08).applyMatrix4(this.cam.g); }
  bone(b, out, x = 0, y = 0, z = 0) { return out.set(x, y, z).applyQuaternion(this.Q[b]).add(this.P[b]).applyQuaternion(this.root).add(this.pos); }
  ground() { const w = this.p.world, f = w.floor(this.pos.x, this.pos.y + 0.3, this.pos.z, 0.1, 0.25); if (!f) return null; const s = f.s, m = s.k === 'r' ? (s.ax === 'x' ? (s.yb - s.ya) / (s.x1 - s.x0) : (s.yb - s.ya) / (s.z1 - s.z0)) : 0; return { y: f.y, gx: s.ax === 'x' ? m : 0, gz: s.ax === 'z' ? m : 0 }; }
  sense() { this.p.lot.breath(this.pos.x, this.pos.y + 1.25, this.pos.z, this.p.world, this.light); this.sensed = true; } // which light falls here
  shine(dt) { if (!this.sensed) return; const l = this.light, k = this.lit ? soft(dt, 8) : 1, off = this.p.lot.off[tile(this.pos.x, this.pos.z)], u = this.own, c = this.col; for (let i = 0; i < 6; i++) c[i] += (mix(l[i], l[6 + i] + (i < 3 ? this.p.lot.dim[i] : 0), off) - c[i]) * k; this.lit = true; u.uLc.value.set(c[0], c[1], c[2], 1); u.uLd.value.set(c[3], c[4], c[5], 0.030 / this.p.lot.exp); }
  free() { this.mesh.removeFromParent(); this.cam.removeFromParent(); this.torch.removeFromParent(); }
}
const v1_ = V(), v2_ = V(), v6_ = V(), v7_ = V();
