// Turns the packed files of the lot into numbers for the graphics chip. Works beside the game (as a worker), so that nothing stutters while the lot comes in.
const open = (buf) => {
  const n0 = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n0))); let at = 4 + n0;
  const col = (K, n, k) => { const out = []; for (let c = 0; c < k; c++) { const a = new K(buf.slice(at, at + n * K.BYTES_PER_ELEMENT)); at += n * K.BYTES_PER_ELEMENT; for (let i = 1; i < n; i++) a[i] += a[i - 1]; out.push(a); } at += -at & 3; return out; }; // each number is stored as the difference to the one before
  return { h, col };
};
const weave = (cols, from, n, K) => { const k = cols.length, o = new K(n * k); for (let c = 0; c < k; c++) { const a = cols[c]; for (let i = 0, j = c; i < n; i++, j += k) o[j] = a[from + i]; } return o; };
// One place of the lot: pieces with the ends of their index ranges (stand-ins, big, middle, small things, what one can see through), their box, and which square of the place they are.
function lot(buf) {
  const { h, col } = open(buf); let V = 0, N = 0; for (const c of h.chunks) { V += c[0]; N += c[5]; }
  const place = col(Int16Array, V, 4), uv = col(Int16Array, V, 2), lm = col(Uint16Array, V, 4), tint = col(Uint8Array, V, 4), ix = col(Uint16Array, N, 1)[0]; let v = 0, e = 0;
  return h.chunks.map(([n, a, b, c, d, f, x0, y0, z0, x1, y1, z1, cell]) => { const o = { ends: [a, b, c, d, f], box: [x0, y0, z0, x1, y1, z1], cell, place: weave(place, v, n, Int16Array), uv0: weave(uv, v, n, Int16Array), lm0: weave(lm, v, n, Uint16Array), tint: weave(tint, v, n, Uint8Array), index: ix.slice(e, e + f) }; v += n; e += f; return o; });
}
// All kinds of things in one file. The fourth number of a direction: how open the point lies; below zero it keeps its own colour.
function things(buf) {
  const { h, col } = open(buf); let V = 0, N = 0; for (const [v, n] of h.n) { V += v; N += n; }
  const place = col(Int16Array, V, 4), uv = col(Int16Array, V, 2), nor = col(Uint8Array, V, 4), tint = col(Uint8Array, V, 4), ix = col(Uint16Array, N, 1)[0], way = nor.slice(0, 3).map((a) => new Int8Array(a.buffer)), free = new Int8Array(V); for (let i = 0; i < V; i++) { const q = Math.max(1, nor[3][i] >> 1); free[i] = nor[3][i] & 1 ? -q : q; } let v = 0, e = 0;
  return h.kinds.map((k, i) => { const [n, m] = h.n[i], o = { k, place: weave(place, v, n, Int16Array), uv0: weave(uv, v, n, Int16Array), nor: weave([...way, free], v, n, Int8Array), tint: weave(tint, v, n, Uint8Array), index: ix.slice(e, e + m) }; let r = 0, top = 0; for (let j = 0; j < n; j++) { const x = o.place[j * 4], y = o.place[j * 4 + 1], z = o.place[j * 4 + 2]; r = Math.max(r, x * x + z * z); top = Math.max(top, y); } o.r = Math.sqrt(r) / h.unit; o.top = top / h.unit; v += n; e += m; return o; });
}
// The light in the air. For every point of the grid: usable or not, then twice (everything on, only what never goes out) its colour and where most of it comes from.
function air(buf) { const { h, col } = open(buf), n = h.n[0] * h.n[1] * h.n[2], ok = col(Uint8Array, n, 1)[0], sets = [0, 1].map((k) => { const c = col(Uint8Array, n, 3), d = col(Uint8Array, n, 3).map((a) => new Int8Array(a.buffer)), o = new Float32Array(n * 6); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const q = c[j][i] / 255; o[i * 6 + j] = q * q * h.gain[k]; o[i * 6 + 3 + j] = d[j][i] / 127; } return o; }); return { from: h.from_, step: h.step, heights: h.heights, n: h.n, ok, all: sets[0], safe: sets[1] }; }
export const unpack = (what, buf) => ({ lot, things, air })[what](buf);
const moved = (o) => (Array.isArray(o) ? o : [o]).flatMap((c) => Object.values(c).filter((a) => ArrayBuffer.isView(a)).map((a) => a.buffer));
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = async ({ data: [id, what, blob] }) => { try { const o = unpack(what, await blob.arrayBuffer()); self.postMessage([id, o], moved(o)); } catch (e) { self.postMessage([id, null, String(e)]); } };
