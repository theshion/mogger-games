// Turns a packed file of shapes (tools/art/gallery/pack.py) into numbers for the graphics chip: { ...head, sets: [{ ...what, name: numbers, index }] }
const TY = { h: Int16Array, H: Uint16Array, b: Uint8Array, c: Int8Array };
export function unpack(buf) {
  const n0 = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n0))); let at = 4 + n0, V = 0, N = 0; for (const s of h.sets) { V += s.v; N += s.i; }
  const col = (K, n) => { const a = new K(buf.slice(at, at + n * K.BYTES_PER_ELEMENT)); at += n * K.BYTES_PER_ELEMENT; for (let i = 1; i < n; i++) a[i] += a[i - 1]; return a; }, sets = h.sets.map((s) => ({ ...s })); // each number is stored as the difference to the one before
  for (const [name, t, k] of h.cols) { const K = TY[t]; for (const s of sets) s[name] = new K(s.v * k); for (let c = 0; c < k; c++) { const a = col(K, V); let o = 0; for (const s of sets) { const q = s[name]; for (let i = 0, j = c; i < s.v; i++, j += k) q[j] = a[o + i]; o += s.v; } } at += -at & 3; }
  const ix = col(Uint16Array, N); let o = 0; for (const s of sets) { s.index = ix.slice(o, o + s.i); o += s.i; } return { ...h, sets };
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = async ({ data: [id, blob] }) => { try { const o = unpack(await blob.arrayBuffer()); self.postMessage([id, o], o.sets.flatMap((s) => Object.values(s).filter((a) => ArrayBuffer.isView(a)).map((a) => a.buffer))); } catch (e) { self.postMessage([id, null, String(e)]); } };
