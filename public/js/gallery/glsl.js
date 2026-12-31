// What all pictures of the museum share: how bright becomes white, the haze far away, the grain that hides steps in soft colours.
export const COMMON = `precision highp float; precision highp int; precision highp sampler2DArray;
uniform float uExp, uTime, uFog; uniform vec3 uHaze;
vec3 tone(vec3 c){ c *= uExp; float l = dot(c, vec3(.30, .56, .14)); c = max(vec3(0.), mix(vec3(l), c, 1.14)); c = c*(1. + c*.22)/(1. + c*.80); return sqrt(clamp(c, 0., 1.)); }
#ifdef VERT
float grain(){ return .5; }
#else
float grain(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); }
#endif
vec4 done(vec3 c){ return vec4(tone(c) + (grain() - .5)/200., 1.); }
vec3 misty(vec3 c, float l){ return mix(uHaze, c, exp(-l*uFog)); }
`;
export const shared = { uExp: { value: 1.5 }, uTime: { value: 0 }, uFog: { value: 0.0016 }, uHaze: { value: [0.75, 0.82, 0.92] } };
