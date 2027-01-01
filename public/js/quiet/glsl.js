// Quiet Hours: what all its shaders share. The light of a room lies in two small pictures (walls) and in a cube (things and people); torches are worked out on the spot.
import { NX, NY, NZ } from './light.js';
export const SLOTS = 12, TORCH = 4, LAMPS = 8; // how many rooms can be ready at once, how many torches, how many lamps are seen in a shiny floor
export const head = (o) => `#define TORCH ${TORCH}\n#define SLOTS ${SLOTS}\n#define LAMPS ${LAMPS}\n#define NX ${NX}.\n#define NY ${NY}.\n#define NZ ${NZ}.\n#define SHM ${o.shadow || 512}.\n${o.bump ? '#define BUMP\n' : ''}${o.shadow ? '#define SHADOW\n' : ''}`;
export const COMMON = `precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler3D; precision highp sampler2DShadow;
uniform mat4 projectionMatrix, viewMatrix, modelMatrix; uniform vec3 cameraPosition;
uniform float uExp, uTime, uFog, uH; uniform vec3 uHaze, uAmb; uniform vec4 uTa[TORCH], uTb[TORCH], uTc[TORCH]; uniform sampler2DShadow uSh; uniform mat4 uShM; uniform vec4 uRo[SLOTS], uRs[SLOTS], uRt[SLOTS]; uniform sampler3D uVol;
vec3 tone(vec3 c){ c *= uExp; c = (c*(2.51*c + .03))/(c*(2.43*c + .59) + .14); return sqrt(clamp(c, 0., 1.)); }
#ifdef VERT
float grain(){ return .5; }
#else
float grain(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); }
#endif
vec4 done(vec3 c){ return vec4(tone(c) + (grain() - .5)/170., 1.); }
vec3 misty(vec3 c, vec3 p, vec3 e){ return mix(uHaze, c, exp(-distance(p, e)*uFog)); }
float shade(vec3 p){
#ifdef SHADOW
 vec4 q = uShM*vec4(p, 1.); if (q.w < .02) return 1.; vec3 s = q.xyz/q.w; if (s.x < .01 || s.x > .99 || s.y < .01 || s.y > .99 || s.z > 1.) return 1.; const float e = .85/SHM; return (texture(uSh, s + vec3(-e, -e*.4, 0.)) + texture(uSh, s + vec3(e*.4, -e, 0.)) + texture(uSh, s + vec3(e, e*.4, 0.)) + texture(uSh, s + vec3(-e*.4, e, 0.)))*.25;
#else
 return 1.;
#endif
}
// The light of a torch: a wide soft edge, a ring, a hot middle
float spot(float c, float edge){ float k = (c - edge)/(1. - edge); return smoothstep(0., .22, k)*(.20 + .22*k) + .10*smoothstep(.46, .56, k)*smoothstep(.70, .60, k) + .95*smoothstep(.62, .97, k); }
vec3 beams(vec3 p, vec3 n, vec4 m, float soft){ vec3 l = vec3(0.); for (int i = 0; i < TORCH; i++) { float w = uTc[i].w*m[i]; if (w <= 0.) continue; vec3 d = p - uTa[i].xyz; float r = length(d); d /= max(r, .001); float c = dot(d, uTb[i].xyz); if (c < uTb[i].w || r > uTa[i].w + 1.) continue; float k = spot(c, uTb[i].w)*(soft + (1. - soft)*max(0., -dot(n, d)))*smoothstep(uTa[i].w + 1., uTa[i].w*.55, r)*min(1., .26 + r*.25)/(.62 + r*r*.050); if (i == 0) k *= shade(p + n*.022); l += uTc[i].rgb*w*k; } return l; }
vec3 flash(vec3 p, vec3 n, vec3 v, vec4 m, float e){ vec3 s = vec3(0.); for (int i = 0; i < TORCH; i++) { float w = uTc[i].w*m[i]; if (w <= 0.) continue; vec3 d = uTa[i].xyz - p; float q = dot(d, d); d *= inversesqrt(q); float k = -dot(d, uTb[i].xyz); if (k < uTb[i].w || q > (uTa[i].w + 1.)*(uTa[i].w + 1.)) continue; float h = pow(max(0., dot(n, normalize(d - v))), e); if (h < .002) continue; k = spot(k, uTb[i].w)*h/(1. + q*.06); if (i == 0) k *= shade(p + n*.022); s += uTc[i].rgb*w*k; } return s; }
// The light at a point of a room. lc: how bright, and how open the place is. ld: where most of it comes from
void lamp(vec3 p, float slot, out vec4 lc, out vec3 ld){ int s = int(slot + .5); vec4 o = uRo[s], q = uRs[s]; vec3 u = (p - o.xyz)*q.xyz; u = vec3(clamp(u.x*NX, .5, NX - .5)/(NX*4.), (clamp(u.y*NY, .5, NY - .5) + float(s)*NY)/(NY*float(SLOTS)), clamp(u.z, .5/NZ, 1. - .5/NZ)); vec4 a = textureLod(uVol, u, 0.), b = textureLod(uVol, u + vec3(.25, 0., 0.), 0.), c = textureLod(uVol, u + vec3(.5, 0., 0.), 0.), d = textureLod(uVol, u + vec3(.75, 0., 0.), 0.);
 vec3 l1 = a.rgb*a.rgb*4.*o.w*(1. - a.a*(1. - q.w)), l2 = c.rgb*c.rgb*4.; float w1 = dot(l1, vec3(1.)), w2 = dot(l2, vec3(1.)); lc = vec4(l1 + l2, c.a); ld = ((b.rgb*2.008 - 1.008)*w1 + (d.rgb*2.008 - 1.008)*w2)/max(1e-4, w1 + w2); }
// How a thing looks in that light
vec3 lit(vec3 c, vec3 p, vec3 n, vec3 v, vec4 lc, vec3 ld, float free, float gloss, vec4 m){ float k = min(1., length(ld)); vec3 l = lc.rgb*(1. - .78*k + 1.55*max(0., dot(n, ld)))*mix(.25, 1., free) + uAmb*(.3 + .7*lc.a)*free*(.82 + .18*n.y) + beams(p, n, m, .10)*mix(.55, 1., free), r = c*l;
 if (gloss > 0.) { float e = mix(12., 90., gloss), f = .04 + .96*pow(1. - max(0., dot(n, -v)), 5.); vec3 s = lc.rgb*k*pow(max(0., dot(n, normalize(ld/max(k, .01) - v))), e)*1.3 + flash(p, n, v, m, e)*1.5; r += s*mix(.05, .24, gloss)*(.5 + 2.*f)*free + lc.rgb*f*gloss*.35*free; } return r; }
`;
export const SKY = `uniform sampler2D uTown; uniform float uAlt; vec3 heaven(vec3 d){ float e = asin(clamp(d.y, -1., 1.)); vec3 c = textureLod(uTown, vec2(atan(d.x, d.z)*.15915494 + .5, clamp((1.2 - e - uAlt)/1.55, .002, .998)), 0.).rgb; return c*c*1.5; }`;
export const NOISE = `float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float cloud(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }`;
const MIRROR = `uniform vec4 uPa[LAMPS], uPb[LAMPS], uPc[LAMPS]; uniform int uPn;
vec3 mirror(vec3 p, vec3 n, vec3 v, float e){ vec3 s = vec3(0.), r = reflect(v, n); for (int i = 0; i < uPn; i++) { float w = uPc[i].w; if (w <= 0.) continue; vec3 a = uPa[i].xyz - p, b = uPb[i].xyz; float q = dot(r, b), t = clamp((dot(r, a)*q - dot(a, b))/max(1e-4, dot(b, b) - q*q), 0., 1.); vec3 d = a + b*t; float l = dot(d, d); d *= inversesqrt(l); float c = dot(n, d); if (c <= 0.) continue; s += uPc[i].rgb*w*pow(max(0., dot(n, normalize(d - v))), e)*min(1., c*4.)/(1. + l*.03); } return s; }`;

// ---- floors, walls, ceilings
export const SHELL_V = `in vec3 position; in vec2 uv; in vec2 lm; in vec4 nor; in vec4 tint; out vec3 vP; out vec3 vN; out vec3 vU; out vec3 vT; out vec2 vL; flat out float vK;
void main(){ vP = position; vN = nor.xyz; vK = nor.w*127.; vU = vec3(uv, tint.w); vT = tint.rgb/255.; vL = lm; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.); }`;
export const SHELL_F = `${NOISE} ${MIRROR} uniform sampler2DArray uWall, uHigh; uniform sampler2D uOne, uTwo; uniform vec4 uSw, uTm; uniform vec2 uLay[24]; in vec3 vP; in vec3 vN; in vec3 vU; in vec3 vT; in vec2 vL; flat in float vK; out vec4 o;
void main(){ vec3 n = normalize(vN), v = vP - cameraPosition; float far = length(v); v /= far; int k = int(vU.z + .5); vec2 g = uLay[k]; if (k == 21 && texture(uHigh, vU).r < .34 + .34*grain()) discard; vec3 c = texture(uWall, vU).rgb*vT; c *= c; c *= 1. - vK*.006; vec3 m = n;
#ifdef BUMP
 float near = smoothstep(11., 3., far); if (near > 0.) { const float e = .0035; float h = texture(uHigh, vU).r, x = texture(uHigh, vU + vec3(e, 0., 0.)).r - h, y = texture(uHigh, vU + vec3(0., e, 0.)).r - h; vec3 t = abs(n.x) > .5 ? vec3(0., 0., 1.) : vec3(1., 0., 0.), b = abs(n.y) > .5 ? vec3(0., 0., 1.) : vec3(0., 1., 0.); m = normalize(n - (t*x + b*y)*(g.y/e)*near); c *= mix(1., .72 + .5*h, near*.6); }
#endif
 float gl = g.x, wet = 0.; if (uSw.w > 0. && n.y > .7) { float a = cloud(vP.xz*.8)*.65 + cloud(vP.xz*2.7)*.35; wet = smoothstep(.50, .60, a)*uSw.w; c *= 1. - .5*wet; gl = mix(gl, 1., wet); m = normalize(mix(m, n, wet)); }
 vec4 a = texture(uOne, vL), b = texture(uTwo, vL); vec3 l = a.rgb*a.rgb*4.*uSw.x*(1. - a.a*(1. - uSw.y)) + b.rgb*b.rgb*4. + uAmb*(.2 + .8*b.a), r = c*(l + beams(vP, m, uTm, .06));
 if (gl > .1) { float f = pow(1. - max(0., dot(-v, m)), 5.), q = gl*(.045 + .955*f); r += (mirror(vP, m, v, mix(24., 900., gl*gl)) + flash(vP, m, v, uTm, mix(20., 400., gl*gl))*.9)*mix(.05, .30, gl)*(.35 + 3.*f) + l*q*.45; r *= 1. - q*.3; }
 o = done(misty(r, vP, cameraPosition)); }`;
// ---- what hangs or stands around: many of the same kind in one step
const SOLID_IN = `in vec4 place; in vec2 uv0; in vec4 nor; in vec4 tint; out vec3 vP; out vec3 vN; out vec3 vU; out vec4 vT; out vec4 vL; out vec3 vD; out float vO; flat out vec4 vM; flat out vec3 vG;
float open(){ float f = nor.w*127.; return floor(f < 0. ? f + 256.5 : f + .5); }`;
export const THING_V = `${SOLID_IN} in vec4 iA; in vec4 iB; in vec4 iC;
void main(){ float g = floor(place.w/64.), e = step(4., g), code = mod(iB.w, 8.), up = floor(iB.w/8.); vec3 q = place.xyz*.0005*iC.wzw, n = nor.xyz; float slot = n.z < -.3 ? iC.y : iC.x; int i = int(slot + .5); float w = iA.w + (up > 1.5 ? uTime*4.2*uRo[i].w : 0.), s = sin(w), c = cos(w); vP = vec3(q.x*c + q.z*s, q.y, q.z*c - q.x*s) + iA.xyz; vN = vec3(n.x*c + n.z*s, n.y, n.z*c - n.x*s);
 float f = open(), glow = code < .5 ? 0. : code < 1.5 ? 1. : uRo[i].w*(code > 2.5 ? uRs[i].w : 1.); vO = f/254.; vU = vec3(uv0*.001953125, place.w - g*64.); vT = vec4(tint.rgb*(mod(f, 2.) > .5 ? vec3(1.) : iB.rgb), tint.a*glow); vG = vec3(g - e*4., e, mod(up, 2.)); lamp(vP + vN*.12, slot, vL, vD); vM = uRt[i]; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }`;
// one of them alone, turned in every way. uWho: in which room, in which room before, how far from the one to the other, glow. uTint.w: held by the own eyes
export const LOOSE_V = `${SOLID_IN} uniform vec4 uWho, uTint; uniform float uSize;
void main(){ float g = floor(place.w/64.), e = step(4., g); vec4 p = modelMatrix*vec4(place.xyz*.0005*uSize, 1.); vP = p.xyz; vN = normalize(mat3(modelMatrix)*nor.xyz); float f = open(); vO = f/254.; vU = vec3(uv0*.001953125, place.w - g*64.); vT = vec4(tint.rgb*(mod(f, 2.) > .5 ? vec3(1.) : uTint.rgb), tint.a*uWho.w); vG = vec3(g - e*4., e, 0.); lamp(vP, uWho.x, vL, vD); if (uWho.z > .01) { vec4 a; vec3 b; lamp(vP, uWho.y, a, b); vL = mix(vL, a, uWho.z); vD = mix(vD, b, uWho.z); } vM = uRt[int(uWho.x + .5)]; gl_Position = projectionMatrix*viewMatrix*p; if (uTint.w > .5) { vM = vec4(0., vM.yzw); gl_Position.z = gl_Position.z*.04 - gl_Position.w*.95; } }`;
export const THING_F = `uniform sampler2DArray uSkin; uniform float uArt, uCut; uniform vec3 uSpill; in vec3 vP; in vec3 vN; in vec3 vU; in vec4 vT; in vec4 vL; in vec3 vD; in float vO; flat in vec4 vM; flat in vec3 vG; out vec4 o;
void main(){ if (vG.y > .5 && !gl_FrontFacing) discard; float k = floor(vU.z + .5); if (k == uCut) discard; vec3 n = normalize(vN), v = normalize(vP - cameraPosition); if (!gl_FrontFacing) n = -n; vec4 t = texture(uSkin, vec3(vU.xy, k)); bool art = k > uArt - .5; vec3 c = t.rgb*mix(vec3(1.), vT.rgb, art ? 1. : t.a); c *= c;
 vec3 r = lit(c, vP, n, v, vL, vD, vO, vG.x*.34, vM) + c*uSpill*(.35 + .65*max(0., n.y*.5 + .5)); if (vT.a > .01) r += c*vT.a*(art ? t.a : 1.)*3.6; if (vG.z > .5) { float f = 1. - abs(dot(n, v)); r += vec3(1., .80, .42)*(.010 + c*.16 + .16*f*f)*(.62 + .38*sin(uTime*4.6)); } o = done(misty(r, vP, cameraPosition)); }`;
export const PANE_F = `uniform float uCut; in vec3 vP; in vec3 vN; in vec3 vU; in vec4 vT; in vec4 vL; in vec3 vD; in float vO; flat in vec4 vM; flat in vec3 vG; out vec4 o;
void main(){ if (abs(vU.z - uCut) > .5) discard; vec3 n = normalize(vN), v = normalize(vP - cameraPosition); if (dot(n, v) > 0.) n = -n; float f = .05 + .95*pow(1. - max(0., dot(-v, n)), 4.); vec3 s = vL.rgb*(.10 + f*.6) + flash(vP, n, v, vM, 160.)*1.4 + beams(vP, n, vM, .4)*.035 + uAmb*.3; o = vec4(tone(misty(s*.5, vP, cameraPosition)), clamp(.13 + f*.7, 0., .92)); }`;
// ---- signs, posters, marks on the floor, numbers on the doors
export const SIGN_V = `in vec3 position; in vec3 normal; in vec2 uv; in vec2 slot; out vec3 vP; out vec3 vN; out vec2 vU; flat out vec2 vS; void main(){ vP = position; vN = normal; vU = uv; vS = slot; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.); gl_Position.z -= .00016*gl_Position.w; }`;
export const SIGN_F = `uniform sampler2D uSign; in vec3 vP; in vec3 vN; in vec2 vU; flat in vec2 vS; out vec4 o; void main(){ vec4 t = texture(uSign, vU); if (t.a < .02) discard; vec3 n = normalize(vN), v = normalize(vP - cameraPosition), c = t.rgb*t.rgb; vec4 lc; vec3 ld; lamp(vP + n*.10, vS.x, lc, ld); vec3 r = lit(c, vP, n, v, lc, ld, 1., .12, uRt[int(vS.x + .5)]) + c*vS.y; o = vec4(done(misty(r, vP, cameraPosition)).rgb, t.a); }`;
// ---- the town behind the windows, and above the roof
export const WINDOW_V = `in vec3 position; in vec3 normal; out vec3 vP; out vec3 vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.); }`;
export const WINDOW_F = `${SKY} ${NOISE} uniform float uSlot; in vec3 vP; in vec3 vN; out vec4 o; void main(){ vec3 v = normalize(vP - cameraPosition), n = normalize(vN); float f = .04 + .96*pow(1. - abs(dot(v, n)), 5.); vec2 q = vec2(dot(vP.xz, vec2(abs(n.z), abs(n.x))), vP.y); float d = cloud(q*vec2(3., 1.1))*.5 + cloud(q*vec2(17., 5.))*.5; vec4 lc; vec3 ld; lamp(vP + n*.5, uSlot, lc, ld); vec3 c = heaven(v)*(1. - f)*(.72 + .28*d) + vec3(.010, .013, .020)*(.5 + d) + lc.rgb*(f*.35 + .012*d) + beams(vP, n, uRt[int(uSlot + .5)], .3)*(.012 + .05*d*d) + flash(vP, n, v, uRt[int(uSlot + .5)], 300.)*.8; o = done(misty(c, vP, cameraPosition)); }`;
export const SKY_V = `in vec3 position; out vec3 vD; uniform mat4 uInv; void main(){ vec4 a = uInv*vec4(position.xy, 1., 1.); vD = a.xyz/a.w - cameraPosition; gl_Position = vec4(position.xy, .99999, 1.); }`;
export const SKY_F = `${SKY} in vec3 vD; out vec4 o; void main(){ o = done(heaven(normalize(vD))); }`;
// ---- water in flooded rooms
export const WATER_V = `in vec3 position; uniform float uLevel; out vec3 vP; void main(){ vP = vec3(position.x, uLevel, position.z); gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }`;
export const WATER_F = `${NOISE} ${MIRROR} uniform vec4 uTm; uniform float uSlot; uniform vec4 uRing[4]; in vec3 vP; out vec4 o;
void main(){ vec2 p = vP.xz; float t = uTime*.5; vec2 e = vec2(.06, 0.); float h = cloud(p*2.1 + t) + .5*cloud(p*5.3 - t*1.3), x = cloud((p + e.xy)*2.1 + t) + .5*cloud((p + e.xy)*5.3 - t*1.3) - h, y = cloud((p + e.yx)*2.1 + t) + .5*cloud((p + e.yx)*5.3 - t*1.3) - h; vec2 g = vec2(x, y)*1.1; for (int i = 0; i < 4; i++) { vec2 d = p - uRing[i].xy; float l = length(d), a = uRing[i].z; if (a <= 0.) continue; g += d/max(l, .05)*sin(l*17. - uTime*9.)*exp(-l*1.5)*a*.35; }
 vec3 n = normalize(vec3(-g.x, 1., -g.y)), v = normalize(vP - cameraPosition); float f = .03 + .97*pow(1. - max(0., dot(-v, n)), 5.); vec4 lc; vec3 ld; lamp(vP + vec3(0., .3, 0.), uSlot, lc, ld); vec3 c = vec3(.030, .046, .036)*(lc.rgb*1.3 + uAmb + beams(vP, vec3(0., 1., 0.), uTm, .2)*1.1) + mirror(vP, n, v, 260.)*(.10 + f) + flash(vP, n, v, uTm, 130.)*(.25 + f) + lc.rgb*f*.5; o = vec4(tone(misty(c, vP, cameraPosition)), clamp(.66 + f*.5, 0., 1.)); }`;
// ---- the glow around lamps, cones of light in the dusty air, dust
export const GLOW_V = `in vec3 position; in vec4 col; in vec2 size; out vec3 vC; void main(){ vec4 q = viewMatrix*vec4(position, 1.); q.xyz *= 1. - .16/max(.3, length(q.xyz)); int i = int(size.y + .5); float l = max(.3, -q.z), f = col.a < 1.5 ? 1. : uRo[i].w*(col.a > 2.5 ? uRs[i].w : 1.); vC = col.rgb*f*exp(-l*uFog*1.6)*smoothstep(.2, 1.4, l); gl_Position = projectionMatrix*q; gl_PointSize = f > .01 ? clamp(uH*size.x/l, 2., 900.) : 0.; }`;
export const GLOW_F = `in vec3 vC; out vec4 o; void main(){ float r = length(gl_PointCoord*2. - 1.); if (r > 1.) discard; float a = 1. - r; o = vec4(vC*(a*a*a*.30 + a*a*.06) + (grain() - .5)/255., 1.); }`;
export const CONE_V = `in vec3 position; in vec4 cA; in vec4 cB; in vec4 cC; out vec3 vP; out vec3 vN; out vec4 vC; out float vK; void main(){ vec3 z = cB.xyz, x = normalize(abs(z.y) > .95 ? cross(z, vec3(1., 0., 0.)) : cross(z, vec3(0., 1., 0.))), y = cross(x, z); float r = position.z*cA.w*cB.w + .03; vP = cA.xyz + z*position.z*cA.w + (x*position.x + y*position.y)*r; vN = normalize(x*position.x + y*position.y - z*cB.w); vC = cC; vK = position.z; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }`;
export const CONE_F = `${NOISE} in vec3 vP; in vec3 vN; in vec4 vC; in float vK; out vec4 o; void main(){ vec3 v = vP - cameraPosition; float l = length(v), f = abs(dot(normalize(vN), v/l)), a = f*f*(1. - vK)*(1. - vK)*smoothstep(0., .03, vK)*smoothstep(.3, 2.2, l)*vC.a; float n = cloud(vP.xz*1.3 + vP.y*.9 + uTime*.16); o = vec4(vC.rgb*a*(.5 + n) + (grain() - .5)/255., 1.); }`;
export const MOTE_V = `in vec4 position; uniform float uSlot; out vec3 vC; void main(){ vec3 b = vec3(7., 3.4, 7.), p = position.xyz*b + vec3(uTime*.05, -uTime*.02 + sin(uTime*.5 + position.w*40.)*.12, uTime*.03); p = mod(p - cameraPosition + b*.5, b) - b*.5 + cameraPosition; vec4 q = viewMatrix*vec4(p, 1.); float l = -q.z; gl_Position = projectionMatrix*q; gl_PointSize = clamp(uH*(.0022 + .0034*position.w)/max(.3, l), 1., 7.); int i = int(uSlot + .5); vec4 m = uRt[i]; vec4 lc; vec3 ld; lamp(p, uSlot, lc, ld); vC = (lc.rgb*.05 + beams(p, normalize(cameraPosition - p), m, 1.)*.16)*smoothstep(3.6, 1.8, l)*smoothstep(.25, .8, l)*(.35 + position.w); }`;
export const MOTE_F = `in vec3 vC; out vec4 o; void main(){ float r = length(gl_PointCoord*2. - 1.); o = vec4(tone(vC)*smoothstep(1., .1, r)*.55, 1.); }`;
// ---- the shadow picture of the own torch
export const DARK_F = `out vec4 o; void main(){ o = vec4(1.); }`;
export const DARK_SHELL = `in vec3 position; void main(){ gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.); }`;
export const DARK_THING = `in vec4 place; in vec4 iA; in vec4 iC; void main(){ vec3 q = place.xyz*.0005*iC.wzw; float s = sin(iA.w), c = cos(iA.w); gl_Position = projectionMatrix*viewMatrix*vec4(vec3(q.x*c + q.z*s, q.y, q.z*c - q.x*s) + iA.xyz, 1.); }`;
