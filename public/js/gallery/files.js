// Every file of the game is asked for once. What the lobby has fetched already, or is fetching right now, the game takes from here.
const got = new Map();
export const file = (n) => { let p = got.get(n); if (!p) { p = fetch(`/img/gallery/${n}`).then((r) => { if (!r.ok) throw new Error(n); return r.blob(); }); got.set(n, p); p.catch(() => got.delete(n)); } return p; };
export const picture = async (n) => { const b = await file(n); if (window.createImageBitmap) try { return await createImageBitmap(b); } catch { /* older phones: the plain way */ } const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); URL.revokeObjectURL(i.src); return i; };
// The packed shapes are opened beside the game (in a worker), so that nothing stutters
let w = null, n = 0; const wait = new Map();
export async function shapes(name) {
  const b = await file(name); if (w === null) try { w = new Worker(new URL('./unpack.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data: [id, o, err] }) => { const [yes, no] = wait.get(id); wait.delete(id); if (err) no(new Error(err)); else yes(o); }; w.onerror = () => { w = 0; for (const [, no] of wait.values()) no(new Error('worker')); wait.clear(); }; } catch { w = 0; }
  if (w) try { return await new Promise((yes, no) => { wait.set(++n, [yes, no]); w.postMessage([n, b]); }); } catch { /* without a helper then */ }
  return (await import('./unpack.js')).unpack(await b.arrayBuffer());
}
