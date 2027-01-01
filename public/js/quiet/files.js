// Every file of the game is asked for once. What the lobby has fetched already, or is fetching right now, the game takes from here.
const got = new Map();
export const file = (n, o) => { let p = got.get(n); if (!p) { p = fetch(`/img/quiet/${n}`, o).then((r) => { if (!r.ok) throw new Error(n); return r.blob(); }); got.set(n, p); p.catch(() => got.delete(n)); } return p; };
export const picture = async (n) => { const b = await file(n); if (window.createImageBitmap) try { return await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch { /* older phones: the plain way */ } const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); URL.revokeObjectURL(i.src); return i; };
export const PEOPLE = ['kabir', 'meher', 'arjun', 'zoya'], DEAD = ['zman', 'zwoman', 'watch', 'aunty', 'collector', 'bandsman', 'secretary', 'plumber', 'rider', 'sheet'];
export const FILES = ['shell.webp', 'skins.webp', 'near.bin', 'far.bin', 'shell-h.webp', 'skins-a.webp', 'signs.webp', ...[...PEOPLE, ...DEAD].flatMap((n) => [`${n}.bin`, `${n}-c.webp`, `${n}-m.webp`, `${n}-n.webp`])];
// The packed shapes are opened beside the game (in a worker), so that nothing stutters
let w = null, n = 0; const wait = new Map();
export async function shapes(name) {
  const b = await file(name); if (w === null) try { w = new Worker(new URL('./unpack.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data: [id, o, err] }) => { const [yes, no] = wait.get(id); wait.delete(id); if (err) no(new Error(err)); else yes(o); }; w.onerror = () => { w = 0; for (const [, no] of wait.values()) no(new Error('worker')); wait.clear(); }; } catch { w = 0; }
  if (w) try { return await new Promise((yes, no) => { wait.set(++n, [yes, no]); w.postMessage([n, b]); }); } catch { /* without a helper then */ }
  return (await import('./unpack.js')).unpack(await b.arrayBuffer());
}
// The helpers that work out the rooms and their light. Without workers the page does it itself, one room at a time
export class Helpers {
  constructor(n = 1) { this.w = []; this.n = 0; this.wait = new Map(); this.self = null; for (let i = 0; i < n; i++) try { const w1 = new Worker(new URL('./light.js', import.meta.url), { type: 'module' }); w1.busy = 0; w1.onmessage = ({ data: [id, o, err] }) => { const q = this.wait.get(id); this.wait.delete(id); w1.busy--; if (q) err ? q[1](new Error(err)) : q[0](o); }; w1.onerror = (e) => { e.preventDefault?.(); this.w = this.w.filter((x) => x !== w1); for (const [k, q] of this.wait) if (q[2] === w1) { this.wait.delete(k); this.alone(q[3]).then(q[0], q[1]); } }; this.w.push(w1); } catch { /* the page does it */ } }
  async alone(m) { if (!this.self) { const { Maker } = await import('./light.js'); this.self = new Maker(); if (this.first) this.self.do(this.first); } await new Promise((r) => setTimeout(r, 0)); return this.self.do(m); }
  ask(i, m) { const w1 = this.w[i]; if (!w1) return this.alone(m); w1.busy++; return new Promise((yes, no) => { const id = ++this.n; this.wait.set(id, [yes, no, w1, m]); w1.postMessage([id, ...m]); }); }
  open(seed, mode) { this.first = ['open', seed, mode]; if (!this.w.length) return this.alone(this.first); return Promise.all(this.w.map((_, i) => this.ask(i, this.first))); }
  get count() { return Math.max(1, this.w.length); }
  busy(i) { return this.w[i] ? this.w[i].busy : 0; }
  stop() { for (const w1 of this.w) w1.terminate(); this.w = []; this.wait.clear(); }
}
