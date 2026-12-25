// Last Alive: the contestants. One suit for everybody, moved by hand-made poses: nothing is recorded, all of it is worked out.
import * as T from './three.js';

const D = Math.PI / 180, S = (p) => Math.sin(p * Math.PI * 2), C = (p) => Math.cos(p * Math.PI * 2), up = (x) => Math.max(0, x), mix = (a, b, k) => a + (b - a) * k;
const [HIPS, SPINE, CHEST, HEAD, UAL, LAL, HAL, UAR, LAR, HAR, ULL, LLL, FOL, ULR, LLR, FOR] = Array.from({ length: 16 }, (_, i) => i);
let suit = null, wait = null;
const tex = (n, color) => new Promise((ok, no) => new T.TextureLoader().load(`/img/last/${n}.webp`, (t) => { if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 2; ok(t); }, undefined, no));
export function loadSuit() {
  return (wait ||= Promise.all([fetch('/img/last/suit.bin').then((r) => { if (!r.ok) throw new Error('suit'); return r.arrayBuffer(); }), tex('suit', true), tex('suit-n'), tex('suit-m')]).then(([buf, map, nor, mask]) => {
    const len = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))), g = new T.BufferGeometry(); let o = 4 + len;
    const part = (Kind, n) => { const a = new Kind(buf.slice(o, o + n * Kind.BYTES_PER_ELEMENT)); o += n * Kind.BYTES_PER_ELEMENT; return a; }, v = head.v;
    const pos = Float32Array.from(part(Int16Array, v * 3), (x) => (x / 32767) * 3), uv = Float32Array.from(part(Uint16Array, v * 2), (x) => (x / 65535) * 4), idx = part(Uint16Array, head.i), nrm = part(Int8Array, v * 3), si = part(Uint8Array, v * 4), sw = part(Uint8Array, v * 4);
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('normal', new T.BufferAttribute(nrm, 3, true)); g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); g.setIndex(new T.BufferAttribute(idx, 1));
    suit = { g, head, map, nor, mask }; return suit;
  }).catch((e) => { wait = null; throw e; }));
}
function numberPlate(text) { // printed, a bit worn
  const c = document.createElement('canvas'); c.width = 192; c.height = 144; const x = c.getContext('2d'); x.fillStyle = '#cfc9ba'; x.fillRect(0, 0, 192, 144); x.fillStyle = '#121211'; x.font = '800 112px Shoulders,Onest,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 96, 80, 176);
  x.globalAlpha = 0.5; for (let i = 0; i < 90; i++) { x.fillStyle = i % 3 ? '#cfc9ba' : '#8d887b'; x.fillRect(Math.random() * 192, Math.random() * 144, Math.random() * 5, 1 + Math.random() * 1.5); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
const e = new T.Euler(0, 0, 0, 'YXZ');

export class Figure {
  constructor(text, color, vivid) {
    const { g, head, map, nor, mask } = suit; this.u = { uNum: { value: numberPlate(text) }, uMask: { value: mask }, uTint: { value: new T.Color(color) }, uGlow: { value: vivid ? 2.6 : 1.3 }, uGhost: { value: 0 } };
    const m = this.mat = new T.MeshStandardMaterial({ map, normalMap: nor, roughness: 0.8, metalness: 0, side: T.DoubleSide }); m.normalScale.set(1.1, 1.1);
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNum, uMask; uniform vec3 uTint; uniform float uGlow, uGhost;')
        .replace('#include <map_fragment>', 'vec2 q0 = vMapUv; vec3 mk = vec3(0.); if (q0.x > 1.5) diffuseColor.rgb *= texture2D(uNum, vec2(q0.x - 2., q0.y)).rgb * .8; else { vec3 c0 = texture2D(map, q0).rgb; mk = texture2D(uMask, q0).rgb; diffuseColor.rgb *= mix(c0, c0 * uTint, smoothstep(.3, .7, mk.r)); } diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55,.75,.85), uGhost * .7);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .14, step(.5, mk.g));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += mix(uTint, vec3(1.), .55) * step(.5, mk.b) * uGlow + uTint * smoothstep(.3,.7,mk.r) * .1 + vec3(.1,.2,.26) * uGhost;');
    };
    m.customProgramCacheKey = () => 'suit';
    this.bones = head.bones.map(() => new T.Bone()); head.bones.forEach((_, i) => { const p = head.parent[i], a = head.at[i], b = p < 0 ? [0, 0, 0] : head.at[p]; this.bones[i].position.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (p >= 0) this.bones[p].add(this.bones[i]); });
    this.hip = this.bones[0].position.y;
    const mesh = this.mesh = new T.SkinnedMesh(g, m); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
    this.root = new T.Group(); this.lean = new T.Group(); this.root.add(this.lean); this.lean.add(mesh); mesh.add(this.bones[0]); this.root.updateMatrixWorld(true); mesh.bind(new T.Skeleton(this.bones));
    this.p = new Float32Array(48); this.want = new Float32Array(48); this.phase = Math.random(); this.y = 0; this.tilt = 0; this.k = {}; this.t = Math.random() * 9; this.act = null; this.seed = Math.random();
  }
  ghost(on) { if (this.isGhost === on) return; this.isGhost = on; this.mat.transparent = on; this.mat.opacity = on ? 0.42 : 1; this.mat.depthWrite = true; this.u.uGhost.value = on ? 1 : 0; this.mesh.castShadow = !on; this.mat.needsUpdate = true; }
  play(name, len) { this.act = { name, t: 0, len }; }
  // speed in metres a second, air: in the air, vy: up or down, mode: rope, win, limp
  update(dt, { speed = 0, air = false, vy = 0, mode = '', turn = 0, beat = 0 } = {}) {
    this.t += dt; const w = this.want, set = (b, x, y = 0, z = 0) => { w[b * 3] = x * D; w[b * 3 + 1] = y * D; w[b * 3 + 2] = z * D; }; w.fill(0); let y = 0, tilt = 0, fast = 14; const t = this.t;
    const run = Math.min(1, speed / 6), breath = Math.sin(t * 1.7 + this.seed * 9);
    this.phase = (this.phase + (dt * speed) / (1.5 + run * 1.05)) % 1; const p = this.phase;
    if (mode === 'rope') {
      const pull = beat; tilt = -16 - pull * 12; y = -0.1 - pull * 0.05; set(HIPS, 0, 0); set(SPINE, 6); set(CHEST, 4, 0); set(HEAD, 8 + pull * 6);
      for (const [a, b, c, s, q] of [[UAL, LAL, HAL, 1, 0], [UAR, LAR, HAR, -1, 1]]) { set(a, -62 + pull * 26 + q * 6, s * -14, s * -40); set(b, -38 - pull * 48 - q * 10); set(c, -10); }
      set(ULL, -52 - pull * 6); set(LLL, 62 + pull * 10); set(FOL, -4); set(ULR, -18 - pull * 6); set(LLR, 34 + pull * 12); set(FOR, -2);
    } else if (mode === 'win') {
      const b = Math.abs(Math.sin(t * 5)) * 0.5; y = b * 0.12; set(SPINE, -5); set(CHEST, -6); set(HEAD, -12); set(UAL, -168 + b * 10, 0, 28); set(LAL, -18); set(UAR, 8, 0, 38); set(LAR, -60); set(ULL, -6 - b * 10); set(LLL, 10 + b * 14); set(ULR, 2); set(LLR, 6);
    } else if (mode === 'limp') { // thrown through the air
      const f = t * 11; tilt = -38; set(SPINE, -10); set(HEAD, 14); set(UAL, -70 + 40 * Math.sin(f), 0, 30); set(LAL, -30); set(UAR, -60 + 40 * Math.sin(f + 2), 0, -30); set(LAR, -40); set(ULL, -40 + 26 * Math.sin(f + 1)); set(LLL, 40); set(ULR, 0 + 26 * Math.sin(f + 3)); set(LLR, 55);
    } else if (air) {
      const k = Math.max(-1, Math.min(1, vy / 8)), f = vy < -13 ? t * 13 : 0, wild = vy < -13 ? 1 : 0; fast = 11;
      set(SPINE, 8 + k * 4); set(CHEST, 4); set(HEAD, -4 + (k < 0 ? 10 : 0));
      set(UAL, mix(-34, -86, up(-k)) + wild * 50 * Math.sin(f), 0, mix(-20, 22, up(-k))); set(LAL, -48); set(UAR, mix(26, -70, up(-k)) + wild * 50 * Math.sin(f + 2), 0, mix(20, -22, up(-k))); set(LAR, -56);
      set(ULL, mix(-64, -30, up(-k)) + wild * 25 * Math.sin(f + 1)); set(LLL, mix(74, 34, up(-k))); set(FOL, 18); set(ULR, mix(18, -8, up(-k)) + wild * 25 * Math.sin(f + 4)); set(LLR, mix(34, 26, up(-k))); set(FOR, 24);
    } else {
      const i = 1 - run, sw = 14 + 34 * run; tilt = run * 7;
      for (const [u, l, f, a, la, ha, s, q] of [[ULL, LLL, FOL, UAL, LAL, HAL, 1, p], [ULR, LLR, FOR, UAR, LAR, HAR, -1, p + 0.5]]) {
        const go = Math.min(1, speed / 1.2); set(u, (-(8 * run) - sw * S(q)) * go - i * 2, 0, s * i * 3); set(l, (10 + (30 + 56 * run) * up(C(q - 0.08)) ** 1.5) * go + i * 5); set(f, (-6 + 18 * up(-S(q)) - 8 * up(S(q))) * go - i * 3);
        set(a, (sw * 0.95 * S(q) + 4 * run) * go + i * (4 + breath * 1.5), 0, s * (-39 + run * 5)); set(la, mix(-13 - breath * 2, -82 - 14 * S(q + 0.1), run)); set(ha, -4);
      }
      set(HIPS, 0, 7 * S(p) * run); set(SPINE, 3 + run * 4, -8 * S(p) * run); set(CHEST, 2 + run * 3 + i * breath * 1.2, -7 * S(p) * run); set(HEAD, -4 * run - i * 2, i * 16 * Math.sin(t * 0.55 + this.seed * 20) + turn * 14); y = (-0.055 + 0.07 * Math.abs(S(p + 0.06))) * run - i * 0.012;
    }
    if (this.act) { const a = this.act; a.t += dt; const q = a.t / a.len; if (q >= 1) this.act = null; else if (a.name === 'shove') { const k = q < 0.35 ? q / 0.35 : 1 - (q - 0.35) / 0.65, r = q < 0.18 ? 1 : 0; for (const [u, l, s] of [[UAL, LAL, 1], [UAR, LAR, -1]]) { set(u, mix(w[u * 3] / D, -84, k), s * -8, s * -34); set(l, r ? -100 : mix(-30, -6, k)); } w[SPINE * 3] += 14 * k * D; tilt += 9 * k; fast = 30; } else if (a.name === 'land') { const k = Math.sin(Math.PI * q); y -= 0.17 * k; w[ULL * 3] -= 34 * k * D; w[ULR * 3] -= 30 * k * D; w[LLL * 3] += 60 * k * D; w[LLR * 3] += 58 * k * D; w[SPINE * 3] += 12 * k * D; fast = 26; } }
    const k = 1 - Math.exp(-dt * fast), a = this.p; for (let i = 0; i < 48; i++) a[i] += (w[i] - a[i]) * k; this.y += (y - this.y) * k; this.tilt += (tilt * D - this.tilt) * k;
    for (let i = 0; i < 16; i++) { e.set(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]); this.bones[i].quaternion.setFromEuler(e); }
    this.bones[0].position.y = this.hip + this.y; this.lean.rotation.x = this.tilt;
  }
  free() { this.root.removeFromParent(); this.mat.dispose(); this.u.uNum.value.dispose(); this.mesh.skeleton.dispose(); }
}
