// Act Natural: the film lot on the screen. Shapes, surfaces and light were worked out before (tools/art/act); here they are drawn in as few steps as possible.
import * as T from '../vendor/three.module.min.js';
import { HALF, TILE, LAMPS, POOLS, DECOR, tile } from './map.js';
import { file, buffer } from './files.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, rest = () => new Promise((r) => setTimeout(r, 0)), sq = (l) => l.map((v) => v * v);
export const MOON = [-0.458, 0.657, 0.598];
// The colours of the lamps, as in tools/art/act/lot.py
export const LIGHT = { gold: [1, 0.74, 0.38], warm: [1, 0.82, 0.56], fire: [1, 0.56, 0.22], safe: [1, 0.92, 0.78], cool: [0.72, 0.88, 1], moon: [0.66, 0.78, 1], violet: [0.70, 0.40, 1], pink: [1, 0.40, 0.72], day: [1, 0.97, 0.92], orange: [1, 0.58, 0.20], leaf: [0.62, 1, 0.52], cyan: [0.36, 0.92, 1], sodium: [1, 0.66, 0.28], amber: [1, 0.70, 0.26], green: [0.40, 1, 0.56], red: [1, 0.24, 0.18], wine: [0.86, 0.16, 0.30], fluo: [0.86, 1, 0.94] };
for (const k in LIGHT) LIGHT[k] = sq(LIGHT[k]);
const open = async (b) => { if (window.createImageBitmap) try { return await createImageBitmap(b); } catch { /* older phones: the plain way */ } const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); URL.revokeObjectURL(i.src); return i; };
export const picture = async (n) => open(await file(n));
const asTex = (im) => { const t = new T.Texture(im); Object.assign(t, { flipY: false, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, colorSpace: T.NoColorSpace, needsUpdate: true }); t.onUpdate = () => { im.close?.(); t.onUpdate = null; }; return t; };
export const HALLS = DECOR.filter((d) => d.n === 'hall'), NT = 4, NS = 6; // how many torches and how many lamps in wet floors at once
const inHall = (x, y, z) => HALLS.some((h) => x > h.x0 + 0.3 && x < h.x1 - 0.3 && z > h.z0 + 0.3 && z < h.z1 - 0.3 && y < 10.3);
// Which piece of the lot a point belongs to: the place, and its square of 27.5 metres in there (4 to 7: inside of a hall). As in pack.py
export const cell = (x, y, z) => { const k = tile(x, z), u = clamp(Math.floor((x + HALF - (k % 4) * TILE) / 27.5), 0, 1), v = clamp(Math.floor((z + HALF - (k >> 2) * TILE) / 27.5), 0, 1); return [k, u + 2 * v + (inHall(x, y, z) ? 4 : 0)]; };

export const COMMON = `precision highp float; precision highp int; precision highp sampler2DArray;
uniform float uFog, uExp, uTime, uTown; uniform vec3 uHaze; uniform vec4 uTa[TORCH], uTb[TORCH], uTc[TORCH], uF0; uniform vec3 uF0c; uniform sampler2D uCloud; uniform vec4 uMoon;
vec3 tone(vec3 c){ c *= uExp; c = (c*(2.51*c + .03))/(c*(2.43*c + .59) + .14); return sqrt(clamp(c, 0., 1.)); }
#ifdef VERT
float grain(){ return .5; }
#else
float grain(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); }
#endif
vec4 done(vec3 c){ return vec4(tone(c) + (grain() - .5)/190., 1.); }
vec3 heaven(vec3 d){ float h = max(0., d.y); vec3 c = vec3(.0052, .0080, .0195)*(1.5 - h) + vec3(.050, .036, .050)*exp(-h*7.5) + vec3(.080, .040, .018)*exp(-h*17.); vec2 q = d.xz/(h + .16); float n = texture(uCloud, q*.045 + uTime*.0006).r*.65 + texture(uCloud, q*.13 - uTime*.0009).g*.35; n = smoothstep(.46, .86, n)*smoothstep(.02, .30, h); float m = max(0., dot(d, uMoon.xyz)); return c + (vec3(.020, .021, .034) + vec3(.10, .115, .15)*pow(m, 14.))*n; }
vec3 misty(vec3 c, vec3 p, vec3 e){ vec3 d = p - e; float l = length(d); d /= l; return mix(uHaze*(1. + 1.4*uTown*exp(-max(0., d.y)*8.)), c, exp(-l*uFog*(1. - .6*clamp(d.y*1.6, 0., 1.)))); }
vec3 beams(vec3 p, vec3 n){ vec3 l = vec3(0.); for (int i = 0; i < TORCH; i++) { if (uTc[i].w <= 0.) continue; vec3 d = p - uTa[i].xyz; float r = length(d); d /= max(r, .001); float c = dot(d, uTb[i].xyz); if (c < uTb[i].w || r > uTa[i].w + .9) continue; float k = (c - uTb[i].w)/(1. - uTb[i].w); k = smoothstep(0., .34, k)*(.42 + .58*k) + 1.1*smoothstep(.955, 1., k); l += uTc[i].rgb*uTc[i].w*k*(.22 + .78*max(0., -dot(n, d)))*smoothstep(uTa[i].w + .9, uTa[i].w - .2, r)/(.55 + r*r*.040); }
 if (uF0.w > 0.) { vec3 d = uF0.xyz - p; float q = dot(d, d); l += uF0c*uF0.w*(.25 + .75*max(0., dot(n, d)*inversesqrt(q + .01)))/(1. + q*.10); } return l; }
`;
const LOT_V = `in vec4 place; in vec2 uv0; in vec4 lm0; in vec4 tint; uniform vec4 uLm; uniform vec2 uUnit; uniform float uFade; out vec3 vP; out vec3 vU; out vec2 vL; out vec3 vC; out vec4 vT; flat out float vG;
void main(){ vG = floor(place.w/64.); vP = place.xyz*uUnit.x; vU = vec3(uv0*uUnit.y, place.w - vG*64.); vL = lm0.xy*uLm.xy; vC = vec3(lm0.zw*uLm.zw, lm0.x > 65000. ? 0. : uFade); vT = tint; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }`;
const LOT_COLOUR = `uniform sampler2DArray uSkin; uniform sampler2D uLa, uFa, uSa; uniform vec3 uGain; uniform float uOff, uArt, uSprig, uCut; uniform vec4 uSp[SHINE]; uniform vec4 uSc[SHINE]; in vec3 vP; in vec3 vU; in vec2 vL; in vec3 vC; in vec4 vT; flat in float vG; out vec4 o;
vec3 bake(sampler2D a, vec2 p, float g){ vec3 l = textureLod(a, p, 0.).rgb; return l*l*g; }
vec3 light(){ vec3 l = vec3(0.); if (vC.z < .999) l = bake(uFa, vC.xy, uGain.x); if (vC.z > .001) l = mix(l, bake(uLa, vL, uGain.x), vC.z); if (uOff > 0.) l = mix(l, bake(uSa, vC.xy, uGain.y), uOff); return l; }
vec3 shine(vec3 n, vec3 v, float e, vec3 l){ vec3 s = vec3(0.); for (int i = 0; i < SHINE; i++) { if (uSc[i].w <= 0.) continue; vec3 d = uSp[i].xyz - vP; float q = dot(d, d); d *= inversesqrt(q); float a = dot(n, d); if (a <= 0.) continue; s += uSc[i].rgb*uSc[i].w*pow(max(0., dot(n, normalize(d - v))), e)*min(1., a*3.)/(1. + q*.012); }
 for (int i = 0; i < TORCH; i++) { if (uTc[i].w <= 0.) continue; vec3 d = uTa[i].xyz - vP; float q = dot(d, d); d *= inversesqrt(q); float c = -dot(d, uTb[i].xyz); if (c < uTb[i].w || q > (uTa[i].w + 1.)*(uTa[i].w + 1.)) continue; s += uTc[i].rgb*uTc[i].w*smoothstep(uTb[i].w, 1., c)*pow(max(0., dot(n, normalize(d - v))), e)*1.6/(1. + q*.05); } return s; }`;
const LOT_F = `${LOT_COLOUR}
void main(){ float k = floor(vU.z + .5); vec4 t = texture(uSkin, vec3(vU.xy, k)); bool art = k > uArt - .5 && k != uSprig; vec3 c = t.rgb*mix(vec3(1.), vT.rgb, art ? 1. : t.a); c *= c; vec3 l = light(), n = normalize(cross(dFdx(vP), dFdy(vP))), v = normalize(vP - cameraPosition); if (dot(n, v) > 0.) n = -n; l += beams(vP, n); vec3 r;
 if (vG > 2.5 && n.y > .5) { // a wet street: puddles are mirrors, the rest is dark and a little rough
  float a = texture(uCloud, vP.xz*.037).r*.62 + texture(uCloud, vP.xz*.129 + .3).g*.38, w = smoothstep(.47, .60, a); vec2 g = (vec2(texture(uCloud, vP.xz*.71 + uTime*.004).r, texture(uCloud, vP.zx*.67 - uTime*.003).g) - .5)*mix(.22, .035, w) + (t.rg - .3)*mix(.16, .0, w); vec3 m = normalize(vec3(g.x, 1., g.y)); float f = .03 + .97*pow(1. - max(0., dot(-v, m)), 5.);
  c *= mix(.78, .42, w); r = c*l + heaven(reflect(v, m))*f*mix(.35, 1.25, w) + shine(m, v, mix(26., 210., w), l)*mix(.05 + f*.9, .16 + f*3.2, w); }
 else if (vG > .5) { float f = .035 + .965*pow(1. - max(0., dot(-v, n)), 5.), e = vG > 1.5 ? 1. : 0.; vec3 m = normalize(n + (t.rgb - .5)*mix(.10, .03, e)); r = c*l*(1. - f*.4) + shine(m, v, mix(20., 90., e), l)*mix(.05, .16, e)*(.4 + f*3.) + l*f*mix(.10, .30, e); }
 else r = c*l;
 float b = floor(vT.a*255. + .5); if (b > 0.) { float e = b/255.*(art ? t.a : 1.)*(mod(b, 2.) > .5 ? 1. - uOff : 1.); r += c*e*3.4; } o = done(misty(r, vP, cameraPosition)); }`;
// What one can see through: panes of glass, and lattices with holes
const PANE_F = `${LOT_COLOUR}
void main(){ float k = floor(vU.z + .5); vec3 n = normalize(cross(dFdx(vP), dFdy(vP))), v = normalize(vP - cameraPosition); if (dot(n, v) > 0.) n = -n;
 if (k > 61.5) { float f = .05 + .95*pow(1. - max(0., dot(-v, n)), 4.); vec3 c = vT.rgb*vT.rgb, r = reflect(v, n), s = heaven(r)*1.4 + vec3(.012) + shine(n, v, 260., vec3(0.))*.9; float a = clamp(f*.62 + .07, 0., .9); s = misty(s*f + c*.02, vP, cameraPosition); o = vec4(tone(s), a); return; }
 vec4 t = texture(uSkin, vec3(vU.xy, k)); if (t.a < .45) discard; vec3 c = t.rgb*vT.rgb; c *= c; o = vec4(done(misty(c*(light() + beams(vP, n)), vP, cameraPosition)).rgb, 1.); }`;
const LEAF_V = `in vec3 card; in vec2 uv0; in vec4 lit; in vec4 dim; uniform float uOffs[17]; out vec3 vP; out vec2 vU; out vec3 vL; void main(){ vec3 p = card; float s = uTime*1.3 + p.x*.7 + p.z*.5; p += vec3(sin(s), sin(s*1.3 + 2.)*.5, cos(s*.9))*.022; vP = p; vU = uv0; vL = mix(lit.rgb, dim.rgb, uOffs[int(dim.a + .5)])*(.6 + .8*lit.a); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`;
const LEAF_F = `uniform sampler2DArray uSkin; uniform float uSprig; in vec3 vP; in vec2 vU; in vec3 vL; out vec4 o; void main(){ vec4 t = texture(uSkin, vec3(vU, uSprig)); if (t.a*(1. + distance(vP, cameraPosition)*.028) < .5) discard; vec3 c = t.rgb*t.rgb; o = done(misty(c*(vL + beams(vP, vec3(0., 1., 0.))), vP, cameraPosition)); }`;
const WATER_V = `in vec3 col; in vec4 lit; in vec4 dim; uniform float uOffs[17]; out vec3 vP; flat out vec3 vC; flat out vec4 vK; void main(){ vP = position; vC = col; vK = vec4(mix(lit.rgb, dim.rgb, uOffs[int(dim.a + .5)]), lit.a); gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.); }`;
const WATER_F = `uniform vec4 uSp[SHINE]; uniform vec4 uSc[SHINE]; in vec3 vP; flat in vec3 vC; flat in vec4 vK; out vec4 o; float wave(vec2 p){ return texture(uCloud, p).r; }
void main(){ vec2 p = vP.xz; float t = uTime*.03, e = .013; vec2 a = p*.11 + vec2(t, t*.6), b = p*.19 - vec2(t*.7, -t); float h = wave(a) + wave(b); vec2 g = (vec2(wave(a + vec2(e, 0)) + wave(b + vec2(e, 0)), wave(a + vec2(0, e)) + wave(b + vec2(0, e))) - h)*2.6; g += .030*vec2(sin(p.x*3.1 + uTime*1.6) + sin(p.y*2.3 + p.x + uTime*1.2), sin(p.y*3.3 - uTime*1.4) + sin(p.x*2.7 - p.y + uTime)); vec3 n = normalize(vec3(-g.x, 1., -g.y)), v = normalize(vP - cameraPosition), r = reflect(v, n); r.y = abs(r.y);
 float f = .03 + .97*pow(1. - max(0., dot(-v, n)), 5.); vec3 l = vK.rgb, c = vC*vC*(l*1.6 + beams(vP, n))*(.8 + .5*h*.5), s = mix(l*.32, heaven(r), vK.w); for (int i = 0; i < SHINE; i++) { if (uSc[i].w <= 0.) continue; vec3 d = uSp[i].xyz - vP; float q = dot(d, d); d *= inversesqrt(q); s += uSc[i].rgb*uSc[i].w*pow(max(0., dot(n, normalize(d - v))), 160.)*2.2/(1. + q*.012); } o = done(misty(mix(c, s, min(1., f*1.2 + .03)) + s*.08, vP, cameraPosition)); }`;
const SKY_V = `out vec3 vD; uniform mat4 uInv; void main(){ vec4 a = uInv*vec4(position.xy, 1., 1.); vD = a.xyz/a.w - cameraPosition; gl_Position = vec4(position.xy, 1., 1.); }`;
const SKY_F = `in vec3 vD; out vec4 o; void main(){ vec3 d = normalize(vD), c = heaven(d); float a = acos(clamp(dot(d, uMoon.xyz), -1., 1.)); vec3 u = normalize(cross(uMoon.xyz, vec3(0., 1., 0.))), w = cross(u, uMoon.xyz); vec2 q = vec2(dot(d, u), dot(d, w))/.030; float s = texture(uCloud, q*.11 + .37).r; c = mix(c, vec3(1.05, 1.02, .92)*(.62 + .5*smoothstep(.35, .62, s)), smoothstep(.0305, .0285, a)); c += vec3(.16, .18, .23)*exp(-a*16.)*.35; o = done(c); }`;
const STAR_V = `in vec2 seed; uniform float uH; out vec3 vC; void main(){ float b = .35 + 2.2*pow(seed.x, 6.), k = smoothstep(.05, .34, position.y); vC = mix(vec3(1., .86, .70), vec3(.74, .86, 1.), seed.y)*b*k*(.80 + .20*sin(uTime*(1.4 + seed.y*4.) + seed.x*90.))*.62; gl_Position = projectionMatrix*vec4(mat3(viewMatrix)*position, 1.); gl_Position.z = gl_Position.w*.99999; gl_PointSize = clamp(uH*.0028*(.6 + b*.5), 2., 8.); }`;
const STAR_F = `in vec3 vC; out vec4 o; void main(){ o = vec4(vC*(1. - smoothstep(.2, 1., length(gl_PointCoord*2. - 1.))), 1.); }`;
// The glow around a lamp, seen from anywhere
const GLOW_V = `in vec4 col; in vec4 size; uniform float uH; uniform float uOffs[17]; out vec3 vC; void main(){ vec4 q = viewMatrix*vec4(position, 1.); q.z += size.y; float l = max(.4, -q.z), g = uH*size.x/l, f = size.w > 0. ? .82 + .18*sin(uTime*11. + position.x*17.)*sin(uTime*7.3 + position.z*9.) : 1.; f *= col.a > .5 ? 1. : 1. - uOffs[int(size.z)]; vC = col.rgb*f*exp(-l*uFog*1.2)*min(1., g/3.)*smoothstep(.5, 2.2, l); gl_Position = projectionMatrix*q; gl_PointSize = f > 0. ? clamp(g, 2., 700.) : 0.; }`;
const GLOW_F = `in vec3 vC; out vec4 o; void main(){ float r = length(gl_PointCoord*2. - 1.); if (r > 1.) discard; o = vec4(vC*(pow(1. - r, 2.6)*.34 + smoothstep(.13, .03, r)*.8), 1.); }`;
// Light that stands in the haze: a cone from a film lamp, a street lamp or a torch
const CONE_V = `in vec4 cA; in vec4 cB; in vec4 cC; uniform float uOffs[17]; out vec3 vP; out vec3 vN; out vec4 vC; out float vK; void main(){ vec3 z = cB.xyz, x = normalize(abs(z.y) > .95 ? cross(z, vec3(1., 0., 0.)) : cross(z, vec3(0., 1., 0.))), y = cross(x, z); float r = position.z*cA.w*cB.w + .04; vP = cA.xyz + z*position.z*cA.w + (x*position.x + y*position.y)*r; vN = normalize(x*position.x + y*position.y - z*cB.w); vC = cC; if (cC.a < 0.) vC.a = 1. + cC.a > -17. ? 1. - uOffs[int(-cC.a - .5)] : 1.; vK = position.z; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }`;
const CONE_F = `in vec3 vP; in vec3 vN; in vec4 vC; in float vK; out vec4 o; void main(){ vec3 v = vP - cameraPosition; float l = length(v), f = abs(dot(normalize(vN), v/l)), a = f*f*(1. - vK)*(1. - vK)*smoothstep(0., .02, vK)*smoothstep(.3, 3., l)*exp(-l*uFog*2.)*vC.a; float n = texture(uCloud, vP.xz*.05 + vP.y*.07 + uTime*.006).r; o = vec4(vC.rgb*a*(.55 + .9*n), 1.); }`;
const MOTE_V = `in float seed; uniform float uH; out vec3 vC; void main(){ vec3 b = vec3(18., 7., 18.), p = position*b + vec3(uTime*.12, -uTime*.03 + sin(uTime*.4 + seed*40.)*.3, uTime*.07); p = mod(p - cameraPosition + b*.5, b) - b*.5 + cameraPosition; vec4 q = viewMatrix*vec4(p, 1.); float l = -q.z; gl_Position = projectionMatrix*q; gl_PointSize = clamp(uH*(.008 + .012*seed)/max(.3, l), 1., 9.); vC = (vec3(.030, .032, .038) + beams(p, vec3(0., 1., 0.))*.22)*smoothstep(9., 4., l)*smoothstep(.5, 1.6, l)*(.4 + seed); }`;
const MOTE_F = `in vec3 vC; out vec4 o; void main(){ float r = length(gl_PointCoord*2. - 1.); o = vec4(tone(vC)*smoothstep(1., .1, r)*.6, 1.); }`;

// Clouds that repeat, made at the start: for smoke, puddles, waves and the sky.
function clouds(n = 128) {
  const d = new Uint8Array(n * n * 4), f = new Float32Array(n * n), sm = (x) => x * x * (3 - 2 * x); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < 2; c++) { f.fill(0); for (let p = c ? 5 : 4, w = 1; p < n / 2; p *= 2, w *= 0.52) { const g = Array.from({ length: p * p }, rnd); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i / n * p, y = j / n * p, a = Math.floor(x), b = Math.floor(y), u = sm(x - a), v = sm(y - b), q = (k, l) => g[((b + l) % p) * p + (a + k) % p]; f[j * n + i] += w * mix(mix(q(0, 0), q(1, 0), u), mix(q(0, 1), q(1, 1), u), v); } } let lo = 9, hi = 0; for (const x of f) { lo = Math.min(lo, x); hi = Math.max(hi, x); } for (let i = 0; i < f.length; i++) d[i * 4 + c] = sm((f[i] - lo) / (hi - lo)) * 255; }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); Object.assign(t, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, needsUpdate: true }); return t;
}
const WC = { river: [0.05, 0.24, 0.30], pond: [0.08, 0.26, 0.20], sea: [0.03, 0.17, 0.24], fountain: [0.10, 0.34, 0.36] };
const apart = (s, x, z) => (s.box ? Math.hypot(Math.max(s.box[0] - x, 0, x - s.box[2]), Math.max(s.box[1] - z, 0, z - s.box[3])) : 60); // metres from a point to a place
const m0 = new T.Matrix4(), WIDE = 2048, ADD = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor };
export { ADD };
export class Lot {
  constructor(renderer, quality) {
    this.r = renderer; this.q = quality; this.scene = new T.Scene(); this.scene.matrixWorldAutoUpdate = false; this.junk = []; this.queue = []; this.fresh = []; this.busy = 0; this.beat = 0; this.last = 0; this.seenNow = null; this.fr = new T.Frustum(); this.off = new Float32Array(17); this.exp = 1.5; this.torches = []; this.flashT = 0;
    const v3 = (...a) => ({ value: new T.Vector3(...a) }), v4 = (...a) => ({ value: new T.Vector4(...a) }), n = (value) => ({ value }), many = (k) => ({ value: Array.from({ length: k }, () => new T.Vector4(0, 0, 0, 0)) }); this.nt = quality.low ? 2 : NT; this.ns = quality.low ? 3 : NS;
    this.u = { uFog: n(0.0042), uExp: n(1.5), uTime: n(0), uTown: n(1), uHaze: v3(0.012, 0.014, 0.024), uTa: many(this.nt), uTb: many(this.nt), uTc: many(this.nt), uF0: v4(0, 0, 0, 0), uF0c: v3(1, 1, 1), uCloud: n(null), uMoon: v4(...MOON, 1), uSp: many(this.ns), uSc: many(this.ns), uGain: v3(3.2, 1.6, 0), uSkin: n(null), uFa: n(null), uSa: n(null), uArt: n(99), uSprig: n(99), uCut: n(99), uH: n(800), uInv: { value: new T.Matrix4() }, uOffs: { value: this.off } };
    // sixteen places, and the town around them
    this.parts = Array.from({ length: 17 }, (_, k) => { const x = -HALF + (k % 4) * TILE, z = -HALF + (k >> 2) * TILE; return { k, box: k < 16 ? [x, z, x + TILE, z + TILE] : null, chunks: [], at: [], fade: 0, want: false, d: 1e9, rank: k, cold: 0, map: null, u: { uLa: n(null), uFade: n(0), uOff: n(0), uLm: v4(), uUnit: { value: new T.Vector2(k < 16 ? 0.01 : 0.02, k < 16 ? 1 / 512 : 1 / 64) } } }; });
    this.shineAt = Array.from({ length: this.ns }, () => ({ l: null, w: 0, on: false }));
  }
  mat(vertexShader, fragmentShader, o = {}) { const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, defines: { TORCH: this.nt, SHINE: this.ns, ...(this.q.low ? { LOW: 1 } : {}) }, uniforms: this.u, vertexShader: `#define VERT\n${COMMON}${vertexShader}`, fragmentShader: COMMON + fragmentShader, ...o }); this.junk.push(m); return m; }
  add(g, m, o = {}) { const x = new (o.kind || T.Mesh)(g, m); x.frustumCulled = false; x.matrixAutoUpdate = false; if (o.order) x.renderOrder = o.order; (o.scene || this.scene).add(x); this.junk.push(g); return x; }
  // First what is needed to stand at a place; the rest follows on its own.
  async load(step, spots = [[0, 0, 30]]) {
    let done = 0; const first = this.parts.filter((s) => !s.box || spots.some(([x, z, r]) => apart(s, x, z) < r)), all = first.length + 6, tick = (x) => { done++; step?.(done / all); return x; }; this.around(...spots[0]); this.eye = { x: spots[0][0], z: spots[0][1] };
    this.heads = file('lot.json').then(async (b) => JSON.parse(await b.text())).then(tick); const skins = Promise.all([picture('skins.webp').then(tick), picture('skins-a.webp').then(tick)]), light = Promise.all(['far', 'safe'].map((n) => picture(`${n}.webp`).then((im) => { const x = asTex(im); this.junk.push(x); return x; }))).then(tick), sight = buffer('seen.bin').catch(() => null), breath = this.ask('air', 'air.bin').then(tick).catch(() => null), near = first.map((s) => this.part(s).then(tick));
    this.head = await this.heads; this.air = await breath; this.build(this.head); const [skin, alpha] = await skins; await this.skins(skin, alpha); this.sight = await sight; const [a, b] = await light; this.u.uFa.value = a; this.u.uSa.value = b; await Promise.all(near); await Promise.all(first.filter((s) => s.box).sort((p, q) => p.d - q.d).slice(0, 1).map((s) => this.dress(s).catch(() => 0))); tick();
    (async () => { for (let bad = 0; bad < 8 && !this.dead;) { const e = this.eye, s = this.parts.filter((q) => !q.ready).sort((p, q) => apart(p, e.x, e.z) - apart(q, e.x, e.z))[0]; if (!s) { this.whole = true; return; } try { await this.part(s); } catch { s.come = null; bad++; await new Promise((r) => setTimeout(r, 1500 * bad)); } } })(); return this;
  }
  around(x, z) { for (const s of this.parts) s.d = apart(s, x, z); [...this.parts].sort((a, b) => a.d - b.d).forEach((s, i) => { s.rank = i; }); }
  // A helper unpacks the files beside the game; where there is none, the game does it itself.
  async ask(what, n) {
    const b = await file(n), self = async () => (await import('./unpack.js')).unpack(what, await b.arrayBuffer()); if (this.helper === undefined) { this.asked = new Map(); this.no = 0; try { this.helper = new Worker(new URL('./unpack.js', import.meta.url), { type: 'module' }); this.helper.onmessage = ({ data: [id, o, why] }) => { const q = this.asked.get(id); this.asked.delete(id); if (o) q?.[0](o); else q?.[1](new Error(why)); }; this.helper.onerror = () => { this.helper = null; for (const q of this.asked.values()) q[2](); this.asked.clear(); }; } catch { this.helper = null; } }
    if (!this.helper) return self(); return new Promise((yes, no) => { const id = ++this.no; this.asked.set(id, [yes, no, () => self().then(yes, no)]); this.helper.postMessage([id, what, b]); });
  }
  part(s) { return (s.come ||= this.ask('lot', `lot-${s.k}.bin`).then((l) => this.place(s, l))); }
  async place(s, l) {
    const h = await this.heads; if (this.dead) return; const { see } = h, uniforms = { ...this.u, ...s.u }, m = this.mat(LOT_V, LOT_F, { uniforms }), p = this.mat(LOT_V, PANE_F, { uniforms, transparent: true, depthWrite: false, side: T.DoubleSide }), drop = function () { this.array = null; };
    l.forEach((c, i) => {
      const g = new T.BufferGeometry(), at = (k, a, n, unit) => { const b = new T.BufferAttribute(a, n, !!unit); b.onUpload(drop); g.setAttribute(k, b); }, [x0, y0, z0, x1, y1, z1] = c.box, box = new T.Box3(new T.Vector3(x0, y0, z0), new T.Vector3(x1, y1, z1)), no = see.first[s.k] + i; at('place', c.place, 4); at('uv0', c.uv0, 2); at('lm0', c.lm0, 4); at('tint', c.tint, 4, true); const ix = new T.BufferAttribute(c.index, 1); ix.onUpload(drop); g.setIndex(ix);
      const x = this.add(g, m); Object.assign(x, { no, box, ends: c.ends, visible: false, ok: this.last === 0 }); if (!x.ok) this.fresh.push(x); s.chunks.push(x); s.at[c.cell] = no; if (c.ends[4] > c.ends[3]) { const g2 = new T.BufferGeometry(); for (const k in g.attributes) g2.setAttribute(k, g.attributes[k]); g2.setIndex(ix); g2.setDrawRange(c.ends[3], c.ends[4] - c.ends[3]); x.pane = this.add(g2, p, { order: 700 }); x.pane.visible = false; }
    }); // while people play, two pieces a picture go to the graphics chip
    s.u.uLm.value.set(1 / 8 / WIDE, 1 / 8 / h.high[s.k], 1 / 8 / WIDE, 1 / 8 / h.far); s.ready = true;
  }
  // The fine light of one place. It goes onto the graphics chip between two pictures, one after the other.
  dress(s) { return (s.load ||= picture(`light-${s.k}.webp`).then((im) => new Promise((done) => { const x = asTex(im); this.queue.push(() => { if (this.dead || !s.load) { x.dispose(); im.close?.(); return done(); } this.r.initTexture(x); s.map = x; s.u.uLa.value = x; done(); }); if (this.last === 0) this.queue.shift()?.(); })).catch((e) => { setTimeout(() => { s.load = null; }, 4000); throw e; })); }
  strip(s) { s.map?.dispose(); s.map = s.load = null; s.u.uLa.value = null; }
  // Which places are so near that they need the fine light. Called a few times a second.
  tend(e, dt) {
    this.around(e.x, e.z); const list = this.parts.filter((s) => s.box && s.ready).sort((a, b) => a.d - b.d), most = this.q.low ? 3 : 6; list.forEach((s, i) => { s.want = i < most && s.d < (s.want ? 34 : 27); s.cold = s.want ? 0 : s.cold + dt; if (!s.want && s.cold > 3 && s.fade === 0 && s.map) this.strip(s); });
    for (const s of list) if (s.want && !s.load && this.busy < 2) { this.busy++; this.dress(s).catch(() => 0).finally(() => { this.busy--; }); }
  }
  async skins(im, al) { // one square after the other into a stack of textures; the second picture is the fourth channel
    const n = this.q.low ? 256 : 512, names = this.head.layers, data = new Uint8Array(n * n * 4 * names.length), c = document.createElement('canvas'), x = (c.width = n, c.height = n, c.getContext('2d', { willReadFrequently: true })), a = document.createElement('canvas'), y = (a.width = n, a.height = n, a.getContext('2d', { willReadFrequently: true }));
    for (let i = 0; i < names.length; i++) { const u = i % 8, v = i >> 3; x.drawImage(im, u * 512, v * 512, 512, 512, 0, 0, n, n); y.drawImage(al, u * 256, v * 256, 256, 256, 0, 0, n, n); const p = x.getImageData(0, 0, n, n).data, q = y.getImageData(0, 0, n, n).data, o = i * n * n * 4; for (let k = 0; k < p.length; k += 4) p[k + 3] = q[k]; data.set(p, o); if (i % 5 === 4) await rest(); }
    im.close?.(); al.close?.(); const t = new T.DataArrayTexture(data, n, n, names.length); Object.assign(t, { format: T.RGBAFormat, type: T.UnsignedByteType, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, anisotropy: this.q.low ? 1 : Math.min(4, this.r.capabilities.getMaxAnisotropy()), colorSpace: T.NoColorSpace, needsUpdate: true }); t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; this.junk.push(t); this.u.uSkin.value = t;
    const id = (s) => names.indexOf(s); this.u.uArt.value = id('city'); this.u.uSprig.value = id('sprig'); this.u.uCut.value = id('cut');
  }
  // The light in the air at a point: [colour, way] with everything on, and the same with only what never goes out. world: nothing solid may lie between the point and the places that were measured.
  breath(x, y, z, world, out = new Float32Array(12)) {
    const A = this.air; out.fill(0); if (!A) { out[0] = out[1] = out[2] = out[6] = out[7] = out[8] = 0.25; out[4] = out[10] = 0.6; return out; }
    const [H, NZ, NX] = A.n, u = clamp((x - A.from) / A.step, 0, NX - 1.001), v = clamp((z - A.from) / A.step, 0, NZ - 1.001), i = Math.floor(u), j = Math.floor(v), Y = clamp(y, A.heights[0], A.heights[H - 1]); let k = 0; while (k < H - 2 && Y > A.heights[k + 1]) k++; const t = clamp((Y - A.heights[k]) / (A.heights[k + 1] - A.heights[k])); let sum = 0;
    for (const far of [0, 1]) { // the eight points around it; where all of them are in walls, a wider circle
      for (let c = 0; c < H; c++) { const wy = c === k ? 1 - t : c === k + 1 ? t : far ? 0.02 : 0; if (wy <= 0.001) continue; for (let b = j - far; b <= j + 1 + far; b++) for (let a = i - far; a <= i + 1 + far; a++) { if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const n = (c * NZ + b) * NX + a; if (!A.ok[n]) continue; const w = (Math.max(0, 1 - Math.abs(a - u)) + (far ? 0.05 : 0.002)) * (Math.max(0, 1 - Math.abs(b - v)) + (far ? 0.05 : 0.002)) * (wy + 0.002); if (w < 0.004 && !far) continue; if (world && !world.open([x, y, z], [A.from + a * A.step, A.heights[c], A.from + b * A.step], BARE)) continue; sum += w; for (let q = 0; q < 6; q++) { out[q] += A.all[n * 6 + q] * w; out[6 + q] += A.safe[n * 6 + q] * w; } } }
      if (sum > 0.01) break;
    }
    if (sum > 0) for (let q = 0; q < 12; q++) out[q] /= sum; else { out[0] = out[1] = out[2] = out[6] = out[7] = out[8] = 0.03; out[4] = out[10] = 0.5; } return out;
  }
  build(h) {
    this.u.uCloud.value = clouds(); this.junk.push(this.u.uCloud.value); this.u.uGain.value.set(h.gain, h.dim, 0); const f = (a, k) => new T.BufferAttribute(new Float32Array(a), k), set = (o) => { const g = new T.BufferGeometry(); for (const k in o) if (k !== 'index') g.setAttribute(k, o[k]); if (o.index) g.setIndex(o.index); return g; };
    if (h.leaf.length) { // leaves of the climbing plants. Their light comes from the air
      const P = [], U = [], L = [], D = [], I = []; for (const [x, y, z, a, b, c, d, e, g, l, k] of h.leaf) { const o = P.length / 3, q = this.breath(x, y, z, null), at = [[0, 0.5], [0.5, 0.5], [0, 0], [0.5, 0]][k | 0]; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + a * s + d * t, y + b * s + e * t, z + c * s + g * t); U.push(at[0] + (s > 0 ? 0.497 : 0.003), at[1] + (t > 0 ? 0.497 : 0.003)); L.push(q[0], q[1], q[2], l); D.push(q[6], q[7], q[8], tile(x, z)); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
      this.add(set({ card: f(P, 3), uv0: f(U, 2), lit: f(L, 4), dim: f(D, 4), index: I }), this.mat(LEAF_V, LEAF_F, { side: T.DoubleSide }), { order: 500 });
    }
    { // water
      const P = [], C = [], L = [], D = [], I = []; POOLS.forEach((w) => { const c = WC[w.c], x = w.r ? w.x : (w.x0 + w.x1) / 2, z = w.r ? w.z : (w.z0 + w.z1) / 2, q = this.breath(x, w.y + 0.8, z, null), out = inHall(x, 1, z) ? 0 : 1, o = P.length / 3, put = (a, b) => { P.push(a, w.y, b); C.push(...c); L.push(q[0], q[1], q[2], out); D.push(q[6], q[7], q[8], tile(x, z)); }; if (w.r) { put(w.x, w.z); for (let j = 0; j < 24; j++) put(w.x + Math.cos(j / 24 * 6.2832) * w.r, w.z - Math.sin(j / 24 * 6.2832) * w.r); for (let j = 0; j < 24; j++) I.push(o, o + 1 + j, o + 1 + (j + 1) % 24); } else { put(w.x0, w.z1); put(w.x1, w.z1); put(w.x1, w.z0); put(w.x0, w.z0); I.push(o, o + 1, o + 2, o, o + 2, o + 3); } });
      this.add(set({ position: f(P, 3), col: f(C, 3), lit: f(L, 4), dim: f(D, 4), index: I }), this.mat(WATER_V, WATER_F), { order: 502 });
    }
    { // the glow around lamps, and light in the haze
      const P = [], C = [], S = [], A = [], B = [], K = []; for (const l of LAMPS) {
        const c = LIGHT[l.c], k = l.p > 1000 ? 1.25 : l.p > 300 ? 1 : l.p > 100 ? 0.75 : 0.5, bright = l.panel ? 0.35 : 1; P.push(l.x, l.y - (l.street && !l.w ? 0 : 0.05), l.z); C.push(...c.map((v) => v * bright), l.safe ? 1 : 0); S.push((l.c === 'fire' ? 1.7 : l.w ? 2.6 : 1.5) * k, l.w ? 0.35 : 0.2, l.of ?? 16, l.c === 'fire' ? 1 : 0);
        if (l.to && !l.panel) { const d = [l.to[0] - l.x, l.to[1] - l.y, l.to[2] - l.z], n = Math.hypot(...d), w = Math.tan(((l.w || 60) / 2) * Math.PI / 180) * (l.w > 100 ? 0.42 : 0.62); A.push(l.x, l.y, l.z, Math.min(n * 1.02, l.rig ? 12 : 9)); B.push(d[0] / n, d[1] / n, d[2] / n, w); K.push(...c.map((v) => v * (l.rig ? 0.20 : l.look ? 0.12 : 0.085)), l.safe ? 1 : -(l.of + 1)); }
      }
      this.glow = this.add(set({ position: f(P, 3), col: f(C, 4), size: f(S, 4) }), this.mat(GLOW_V, GLOW_F, ADD), { kind: T.Points, order: 900 });
      const n = 14, g = new T.InstancedBufferGeometry(), V = [], I = []; for (const z of [0, 0.03, 0.2, 0.5, 1]) for (let i = 0; i <= n; i++) V.push(Math.cos(i / n * 6.2832), Math.sin(i / n * 6.2832), z); for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, b + 1, a, b + 1, a + 1); } g.setAttribute('position', f(V, 3)); g.setIndex(I);
      this.fixedCones = A.length / 4; for (let i = 0; i < 16; i++) { A.push(0, -99, 0, 0); B.push(0, 0, 1, 0); K.push(0, 0, 0, 0); } for (const [k, a] of [['cA', A], ['cB', B], ['cC', K]]) { const b = new T.InstancedBufferAttribute(new Float32Array(a), 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); } g.instanceCount = this.fixedCones; this.cones = this.add(g, this.mat(CONE_V, CONE_F, { ...ADD, side: T.DoubleSide }), { order: 890 }); this.cones.visible = !this.q.low;
    }
    this.add(set({ position: f([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3) }), this.mat(SKY_V, SKY_F, { depthWrite: false, depthFunc: T.LessEqualDepth }), { order: 600 });
    { let q = 9; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, n = this.q.low ? 260 : 520, P = [], S = []; while (P.length < n * 3) { const y = r(), a = r() * 6.2832, w = Math.sqrt(1 - y * y); if (y < 0.05) continue; P.push(w * Math.cos(a), y, w * Math.sin(a)); S.push(r(), r()); } this.stars = this.add(set({ position: f(P, 3), seed: f(S, 2) }), this.mat(STAR_V, STAR_F, ADD), { kind: T.Points, order: 601 }); }
    if (!this.q.low) { const n = 130; this.motes = this.add(set({ position: new T.BufferAttribute(new Float32Array(n * 3).map(Math.random), 3), seed: new T.BufferAttribute(new Float32Array(n).map(Math.random), 1) }), this.mat(MOTE_V, MOTE_F, ADD), { kind: T.Points, order: 901 }); }
    this.lampList = LAMPS.filter((l) => !l.panel || l.p > 100).map((l) => ({ x: l.x, y: l.y, z: l.z, c: LIGHT[l.c], p: l.p * (l.panel ? 0.5 : 1), of: l.of ?? 16, safe: !!l.safe, w: l.w }));
  }
  // Lamps that are mirrored in wet and in polished floors: the ones that matter most from here. They fade in and out.
  mirror(e, world, dt) {
    if ((this.mirT = (this.mirT || 0) - dt) <= 0) { this.mirT = 0.3; const l = []; for (const a of this.lampList) { const d = Math.hypot(a.x - e.x, a.y - e.y, a.z - e.z); if (d > 60) continue; l.push([Math.pow(a.p, 0.6) / (12 + d * d), a]); } l.sort((a, b) => b[0] - a[0]); const best = []; for (const [, a] of l) { if (best.length >= this.ns) break; const d = [a.x - e.x, a.y - 0.25 - e.y, a.z - e.z], n = Math.hypot(...d) || 1; if (world && world.ray(e.x, e.y, e.z, d[0] / n, d[1] / n, d[2] / n, n - 0.5, { eyes: true, bare: true })) continue; best.push(a); } for (const s of this.shineAt) s.on = best.includes(s.l); for (const a of best) if (!this.shineAt.some((s) => s.l === a)) { const s = this.shineAt.find((q) => !q.on && q.w <= 0.001); if (s) { s.l = a; s.on = true; s.w = 0; } } }
    this.shineAt.forEach((s, i) => { s.w = clamp(s.w + (s.on ? dt : -dt) * 3.4); const c = this.u.uSc.value[i]; if (!s.l || s.w <= 0) { c.w = 0; return; } const a = s.l; this.u.uSp.value[i].set(a.x, a.y, a.z, 1); c.set(a.c[0], a.c[1], a.c[2], s.w * Math.pow(a.p, 0.5) * 0.20 * (a.safe ? 1 : 1 - this.off[a.of])); });
  }
  // off: how dark each place is, 0 to 1. torches: [{ x y z dx dy dz reach wide k c cone }], the most important first.
  frame(time, cam, world, { torches = [], dark = null } = {}) {
    const u = this.u, e = cam.position, dt = clamp(time - this.last, 0, 0.1); this.last = time; u.uTime.value = time % 1000; if (dark) for (let k = 0; k < 16; k++) this.off[k] = dark[k];
    this.queue.shift()?.(); for (let i = 0; i < 2 && this.fresh.length; i++) this.fresh.shift().ok = true; if ((this.beat -= dt) <= 0) { this.beat = 0.25; this.eye = { x: e.x, z: e.z }; this.tend(e, 0.25); const b = this.breath(e.x, e.y, e.z, null), o = this.off[tile(e.x, e.z)], L = mix(b[0] + b[1] + b[2], b[6] + b[7] + b[8], o) / 3; this.want = clamp(0.95 / (0.16 + L * 1.25), 0.95, 3.1); this.inside = inHall(e.x, e.y, e.z) ? 1 : 0; }
    this.exp += ((this.want || 1.6) - this.exp) * (1 - Math.exp(-dt * 1.6)); u.uExp.value = this.exp; const inn = (this.innK = mix(this.innK ?? this.inside, this.inside, 1 - Math.exp(-dt * 3))); u.uTown.value = 1 - inn; u.uHaze.value.set(mix(0.013, 0.007, inn), mix(0.015, 0.008, inn), mix(0.026, 0.011, inn));
    torches.slice(0, this.nt).forEach((t, i) => { u.uTa.value[i].set(t.x, t.y, t.z, t.reach); u.uTb.value[i].set(t.dx, t.dy, t.dz, t.wide); u.uTc.value[i].set(t.c[0], t.c[1], t.c[2], t.k); }); for (let i = torches.length; i < this.nt; i++) u.uTc.value[i].w = 0;
    if (this.cones?.visible) { const a = this.cones.geometry.attributes, list = torches.filter((t) => t.cone > 0).slice(0, 16); list.forEach((t, i) => { const o = (this.fixedCones + i) * 4; a.cA.array.set([t.x, t.y, t.z, Math.min(t.reach, 9)], o); a.cB.array.set([t.dx, t.dy, t.dz, 0.30], o); a.cC.array.set([t.c[0] * t.cone, t.c[1] * t.cone, t.c[2] * t.cone, 1], o); }); this.cones.geometry.instanceCount = this.fixedCones + list.length; if (list.length) for (const k of ['cA', 'cB', 'cC']) { a[k].clearUpdateRanges(); a[k].addUpdateRange(this.fixedCones * 4, list.length * 4); a[k].needsUpdate = true; } }
    this.flashT = Math.max(0, this.flashT - dt); u.uF0.value.w = this.flashT > 0 ? this.flashK * (this.flashT / this.flashL) ** 2 : 0; if (!this.q.low) this.mirror(e, world, dt);
    m0.copy(cam.matrixWorld).invert().premultiply(cam.projectionMatrix); this.fr.setFromProjectionMatrix(m0); u.uInv.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse); const v = (this.seenNow = this.view(e)), sees = (n) => !v || (v[n >> 3] >> (n & 7)) & 1, d1 = u.uH.value * (this.q.low ? 0.030 : 0.044);
    for (const s of this.parts) {
      const to = s.want && s.map ? 1 : 0; if (s.fade !== to) { s.fade = to ? Math.min(1, s.fade + dt * 2) : Math.max(0, s.fade - dt * 2.5); s.u.uFade.value = s.fade; } s.u.uOff.value = this.off[s.k];
      for (const c of s.chunks) { if (!(c.visible = c.ok && !!sees(c.no) && this.fr.intersectsBox(c.box))) { if (c.pane) c.pane.visible = false; if (c.ok && !c.up) { c.up = c.visible = true; c.geometry.setDrawRange(0, 3); } continue; } c.up = true; const { min, max } = c.box, d = Math.hypot(Math.max(min.x - e.x, 0, e.x - max.x), Math.max(min.z - e.z, 0, e.z - max.z)), [a, b, m, n] = c.ends; if (d < d1) c.geometry.setDrawRange(a, n - a); else if (d < d1 * 2.4) c.geometry.setDrawRange(a, m - a); else c.geometry.setDrawRange(0, b); c.renderOrder = 1 + s.rank * 5 + Math.min(4.9, d * 0.03); if (c.pane) { c.pane.visible = d < d1 * 2.4; c.pane.renderOrder = 760 - Math.min(59, d * 0.5); } }
    }
  }
  // Which pieces can be seen from here at all, one bit for each (worked out before by pack.py). Null: nothing is known, everything in front of the camera is drawn.
  view(e) { const { cell: c, levels, size } = this.head.see, n = (HALF * 2) / c, i = Math.floor((e.x + HALF) / c), j = Math.floor((e.z + HALF) / c); if (!this.sight || this.blind || e.y > 11 || i < 0 || j < 0 || i >= n || j >= n) return null; let l = 0; while (l < levels.length && e.y > levels[l]) l++; const all = n * n * (levels.length + 1), k = (this.rows ||= new Uint16Array(this.sight, 0, all))[(l * n + j) * n + i]; return k ? new Uint8Array(this.sight, all * 2 + (k - 1) * size, size) : null; }
  // Can anything be seen that stands in this piece? n: the number from pieceOf
  sees(n) { const v = this.seenNow; return n < 0 || !v || !!((v[n >> 3] >> (n & 7)) & 1); }
  pieceOf(x, y, z) { const [k, c] = cell(x, y, z), p = this.head.see.cells?.[k]; return p ? p[c] ?? -1 : this.parts[k].at[c] ?? -1; }
  flash(x, y, z, k = 1, c = [1, 0.97, 0.92], l = 0.22) { this.u.uF0.value.set(x, y, z, k); this.u.uF0c.value.set(...c); this.flashK = k; this.flashL = this.flashT = l; }
  free() { this.dead = true; this.helper?.terminate(); this.queue = []; for (const s of this.parts) this.strip(s); for (const x of this.junk) x.dispose?.(); this.junk = []; this.scene.clear(); }
}
const BARE = { bare: true, eyes: true };
