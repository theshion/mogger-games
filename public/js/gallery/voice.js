// Paint Job: talking to whoever stands close. The own voice goes to the server in small pieces with every step; the server hands it on to everybody within fifteen metres, also to the other side.
import { audio, buzz, toast } from '../ui.js';

const RATE = 12000, now = () => performance.now(), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767], MOVE = [-1, -1, -1, -1, 2, 4, 6, 8];
// Four bits for every number. Each piece starts with where it begins, so that a lost one does no harm
export function squeeze(x, st) {
  const n = x.length & ~1, o = new Uint8Array(3 + n / 2); let { p, i } = st; o[0] = p & 255; o[1] = (p >> 8) & 255; o[2] = i; for (let k = 0; k < n; k++) { const v = Math.round(clamp(x[k], -1, 1) * 32000); let d = v - p, c = 0, s = STEP[i], q = s >> 3; if (d < 0) { c = 8; d = -d; } if (d >= s) { c |= 4; d -= s; q += s; } s >>= 1; if (d >= s) { c |= 2; d -= s; q += s; } s >>= 1; if (d >= s) { c |= 1; q += s; } p = clamp(p + (c & 8 ? -q : q), -32768, 32767); i = clamp(i + MOVE[c & 7], 0, 88); o[3 + (k >> 1)] |= k & 1 ? c << 4 : c; } st.p = p; st.i = i; return o;
}
export function unsqueeze(o) { let p = (o[0] | (o[1] << 8)) << 16 >> 16, i = clamp(o[2], 0, 88); const n = (o.length - 3) * 2, x = new Float32Array(n); for (let k = 0; k < n; k++) { const c = (o[3 + (k >> 1)] >> (k & 1 ? 4 : 0)) & 15, s = STEP[i]; let q = s >> 3; if (c & 4) q += s; if (c & 2) q += s >> 1; if (c & 1) q += s >> 2; p = clamp(p + (c & 8 ? -q : q), -32768, 32767); i = clamp(i + MOVE[c & 7], 0, 88); x[k] = p / 32768; } return x; }
const pack = (u) => btoa(String.fromCharCode(...u)), unpack = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export class Voice {
  constructor(S) { this.S = S; this.on = false; this.live = false; this.can = !!(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode); this.q = []; this.n = 0; this.st = { p: 0, i: 0 }; this.loud = 0; this.floor = 0.006; this.hang = 0; this.hold = false; this.who = new Map(); this.seen = new Map(); this.asking = false; }
  // The microphone was allowed before: it may be opened again without a question, but it stays shut until somebody wants to talk
  start() { if (this.S.set.mic && this.can) navigator.permissions?.query?.({ name: 'microphone' }).then((p) => { if (p.state === 'granted') this.open(); }).catch(() => 0); }
  async open() {
    if (this.on || this.asking || !this.can) return; const c = audio(); if (!c) { toast('Switch the sound on first'); return; } this.asking = true;
    try { const s = (this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } })); if (!this.ready) { await c.audioWorklet.addModule(new URL('./mic.js', import.meta.url)); this.ready = true; } if (this.gone) { s.getTracks().forEach((t) => t.stop()); return; } this.src = c.createMediaStreamSource(s); this.node = new AudioWorkletNode(c, 'mic', { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' }); this.node.port.onmessage = ({ data }) => this.got(data); this.src.connect(this.node); this.on = true; this.S.set.mic = true; this.S.keep(); s.getAudioTracks()[0].onended = () => this.shut(); this.S.hud.tell(this.S.heard || 'Microphone on. People close to you hear you, the other side too', 3200); }
    catch (e) { this.S.hud.tell(e?.name === 'NotAllowedError' ? 'The microphone is not allowed. You can change that in the settings of your phone' : 'No microphone found here', 3600); } finally { this.asking = false; }
  }
  shut() { this.on = this.live = false; this.stream?.getTracks().forEach((t) => t.stop()); this.src?.disconnect(); if (this.node) this.node.port.onmessage = null; this.src = this.node = this.stream = null; this.q = []; this.n = 0; this.loud = 0; }
  // A tap switches it on and off. Held, it is on for as long as the finger stays
  press() { if (!this.can) return this.S.hud.tell('This phone cannot send your voice', 2200); this.t0 = now(); if (!this.on) { this.first = true; this.open(); } else this.hold = true; }
  lift() { if (!this.t0) return; const quick = now() - this.t0 < 320; this.t0 = 0; this.hold = false; if (this.first) { this.first = false; return; } if (this.on && quick) { this.shut(); this.S.set.mic = false; this.S.keep(); buzz('tick'); this.S.hud.tell('Microphone off', 1400); } }
  got(x) { // only what is louder than the room goes out
    let s = 0; for (const v of x) s += v * v; const r = Math.sqrt(s / x.length); this.floor += (Math.min(r, 0.03) - this.floor) * (r < this.floor ? 0.2 : 0.004); this.loud = Math.max(this.loud * 0.8, clamp((r - this.floor) * 9, 0, 1)); const t = now(); if (r > Math.max(0.010, this.floor * 2.6) || this.hold) this.hang = t + 380; this.live = t < this.hang; if (!this.live) { this.q = [x]; this.n = x.length; return; } this.q.push(x); this.n += x.length; while (this.n > 1900) this.n -= this.q.shift().length;
  }
  // What has come together since the last step, ready to be sent
  take() { if (!this.on || !this.live || !this.n) return null; const x = new Float32Array(this.n); let o = 0; for (const q of this.q) { x.set(q, o); o += q.length; } this.q = []; this.n = 0; return pack(squeeze(x, this.st)); }
  // Somebody close by: [from where, how loud in %, the piece, which seat]. Below zero: a voice of the other side, without a name
  hear([dir, vol, data, who]) {
    if (!this.S.set.hear) return; const c = audio(); if (!c || document.hidden) return; let x; try { x = unsqueeze(unpack(data)); } catch { return; } if (!x.length) return; let w = this.who.get(who); if (!w || w.c !== c) { const g = c.createGain(), p = c.createStereoPanner?.(); (p ? g.connect(p) : g).connect(c.destination); w = { c, g, p, t: 0 }; this.who.set(who, w); }
    const a = (dir / 256) * Math.PI * 2, t = c.currentTime; w.g.gain.setTargetAtTime((vol / 100) * 1.5, t, 0.03); w.p?.pan.setTargetAtTime(clamp(-Math.sin(a - this.S.yaw) * 0.8, -0.8, 0.8), t, 0.04); let s = 0; for (const v of x) s += v * v; this.seen.set(who, { t: now(), l: clamp(Math.sqrt(s / x.length) * 7, 0, 1) });
    const b = c.createBuffer(1, x.length, RATE); b.getChannelData(0).set(x); const n = c.createBufferSource(); n.buffer = b; n.connect(w.g); if (w.t < t + 0.015) w.t = t + 0.11; if (w.t > t + 0.6) w.t = t + 0.11; n.start(w.t); w.t += b.duration;
  }
  // How far the mouth of somebody is open. Only for the own side: a voice alone does not give a thief away
  level(slot) { const S = this.S; if (slot < 0) return 0; if (slot === S.slot) return this.live ? this.loud : 0; const i = S.seatAt(slot), q = i >= 0 && this.seen.get(i); return q && now() - q.t < 200 ? q.l : 0; }
  stop() { this.gone = true; this.shut(); for (const w of this.who.values()) try { w.g.disconnect(); w.p?.disconnect(); } catch { /* fine */ } this.who.clear(); }
}
