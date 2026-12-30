// Every file of the game is asked for once. What the lobby has fetched already, or is fetching right now, the game takes from here.
const got = new Map();
export const file = (n, how) => { let p = got.get(n); if (!p) { p = fetch(`/img/respawn/${n}`, how).then((r) => { if (!r.ok) throw new Error(n); return r.blob(); }); got.set(n, p); p.catch(() => got.delete(n)); } return p; };
export const buffer = async (n) => (await file(n)).arrayBuffer();
