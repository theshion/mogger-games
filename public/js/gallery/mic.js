// Runs beside the page: takes what the microphone hears and hands it over in 12000 numbers a second. Loaded by voice.js.
const OUT = 12000;
class Mic extends AudioWorkletProcessor {
  constructor() { super(); this.k = sampleRate / OUT; this.at = 0; this.a = this.b = this.c = 0; this.out = new Float32Array(240); this.n = 0; this.f = 1 - Math.exp((-2 * Math.PI * 4600) / sampleRate); this.h = 1 - Math.exp((-2 * Math.PI * 110) / sampleRate); this.d = 0; }
  process([[x]]) {
    if (!x) return true; for (let i = 0; i < x.length; i++) { this.d += (x[i] - this.d) * this.h; this.a += (x[i] - this.d - this.a) * this.f; this.b += (this.a - this.b) * this.f; const was = this.c; this.c += (this.b - this.c) * this.f; this.at++; if (this.at >= this.k) { this.at -= this.k; this.out[this.n++] = was + (this.c - was) * (1 - this.at); if (this.n === this.out.length) { this.port.postMessage(this.out); this.out = new Float32Array(240); this.n = 0; } } } return true;
  }
}
registerProcessor('mic', Mic);
