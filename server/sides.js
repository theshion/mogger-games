// Who plays on which side, for games whose free places go to computer players of different strength.
// People have seat.side. room.cpu holds for every side how good its computer players are, room.level is what a new one gets.
// Two teams can be of any size. Squads always have three, and where everybody is alone there is one side for all.
// Two teams that are not alike, such as hiders and seekers, say with part(n) how many of n belong on each side.
const fail = (text) => { throw new Error(text); };
const shape = (r) => r.G.teams(r.opts, r.G.size(r.seats.length, r.opts, r.time)) || { k: 1, alone: true };
const free = (T) => !T.each && !T.alone; // two teams: every side is as big as people want it
const on = (r, t) => r.seats.filter((s) => s.side === t).length, all = (r, t) => on(r, t) + r.cpu[t].length;
const part = (r, n) => { const T = shape(r); return T.part ? T.part(n) : [n / 2, n / 2]; };
const least = (r) => (shape(r).part ? (on(r, 0) < part(r, Math.max(total(r), r.seats.length))[0] ? 0 : 1) : r.cpu.map((_, t) => t).sort((a, b) => on(r, a) - on(r, b) || all(r, a) - all(r, b))[0]); // friends who choose nothing play against each other
const like = (r, t) => r.cpu[t].at(-1) ?? r.level;
const length = (r, t, n) => { while (r.cpu[t].length > Math.max(0, n)) r.cpu[t].pop(); while (r.cpu[t].length < n) r.cpu[t].push(like(r, t)); };
const even = (r, n) => { const P = part(r, n); r.cpu.forEach((_, t) => length(r, t, P[t] - on(r, t))); };

const least_ = (r, T) => { for (let n = 2; n < r.G.max; n++) if (T.part(n).every((x, t) => x >= on(r, t))) return n; return r.G.max; }; // the smallest number with room for all people where they are
export const total = (r) => r.seats.length + r.cpu.flat().length;
export const sizes = (r) => { const { max, size } = r.G, n = r.seats.length, T = shape(r), most = free(T) ? (T.part ? least_(r, T) : 2 * Math.max(...r.cpu.map((_, t) => on(r, t)))) : 0; return [...new Set(Array.from({ length: max }, (_, i) => size(n, r.opts, i + 1)))].filter((x) => x <= max && x >= most); };

const over = (r, t) => all(r, t) - part(r, total(r))[t];

// Put everything right after somebody came, went or chose something.
export function fit(r) {
  const T = shape(r), fresh = !r.cpu, { max } = r.G; r.level ??= 1; r.cpu ||= [];
  while (r.cpu.length < T.k) r.cpu.push([]);
  r.cpu.length = T.k;
  for (const s of r.seats) if (!(s.side < T.k)) s.side = null;
  for (let t = 0; T.each && t < T.k; t++) for (const s of r.seats.filter((x) => x.side === t).slice(T.each)) s.side = null;
  if (fresh && free(T)) even(r, r.G.size(r.seats.length, r.opts, r.time));
  for (const s of r.seats) if (s.side == null) { s.side = least(r); if (free(T)) r.cpu[s.side].pop(); } // a computer player makes room
  if (!free(T)) return r.cpu.forEach((_, t) => length(r, t, T.each ? T.each - on(r, t) : r.G.size(r.seats.length, r.opts, r.time) - r.seats.length));
  for (const t of [0, 1]) if (!all(r, t)) r.cpu[t].push(r.level);
  for (let t; total(r) > max && (t = [0, 1].filter((x) => r.cpu[x].length && all(r, x) > 1).sort((a, b) => over(r, b) - over(r, a))[0]) != null;) r.cpu[t].pop(); // the bigger team gives one up
}
// Another mode. Between two modes with two teams everything stays as it is.
export function turn(r, before) {
  const T = shape(r); if (before && r.cpu && free(T) && free(before)) return fit(r);
  if (before?.alone || T.alone) for (const s of r.seats) s.side = null;
  r.cpu = null; fit(r);
}
export const now = (r) => (r.cpu ? shape(r) : null);
export function gone(r, seat) { if (free(shape(r)) && r.cpu[seat.side]) r.cpu[seat.side].push(like(r, seat.side)); fit(r); } // the computer takes over the place of somebody who left
export function move(r, seat, to) {
  const T = shape(r), from = seat.side; if (T.alone || !r.cpu[to] || to === from) return;
  if (T.each && on(r, to) >= T.each) fail('That squad is full');
  if (free(T) && r.seats.length >= r.G.max && on(r, from) < 2) fail('Somebody has to play for the other team');
  seat.side = to; if (free(T)) { r.cpu[from].push(like(r, from)); r.cpu[to].pop(); } fit(r);
}
export function add(r, t) {
  const T = shape(r); if (!free(T)) { const n = sizes(r).find((x) => x > total(r)); if (!n) fail('The table is full'); r.time = n; return fit(r); }
  if (total(r) >= r.G.max) fail('The table is full'); if (!r.cpu[t]) t = T.part ? (all(r, 1) < part(r, total(r) + 1)[1] ? 1 : 0) : all(r, 1) < all(r, 0) ? 1 : 0; r.cpu[t].push(like(r, t));
}
export function drop(r, t, i) {
  const T = shape(r), l = r.cpu[t]; if (l?.[i] == null || T.each) return;
  if (T.alone) { const n = sizes(r).findLast((x) => x < total(r)); if (!n) fail('That is the smallest number'); r.time = n; }
  else if (all(r, t) < 2) fail('Somebody has to play for this team'); l.splice(i, 1); fit(r);
}
export function resize(r, n) { r.time = n; if (free(shape(r))) even(r, n); fit(r); }
export function level(r, v, t, i) {
  if (!r.G.levels[v]) return;
  if (t == null) { r.level = v; r.cpu = r.cpu.map((l) => l.map(() => v)); } else if (r.cpu[t]) r.cpu[t] = r.cpu[t].map((x, k) => (i == null || k === i ? v : x));
}
// Everybody somewhere else by lot, or all people on one side against the computer players.
export function mix(r, rnd, one) {
  const T = shape(r), n = Math.min(r.G.max, 2 * Math.ceil(total(r) / 2)), l = r.seats.map((s) => [rnd(1e6), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); if (T.alone) return;
  if (one) {
    if (T.each) l.sort((a, b) => a.side - b.side); else if (l.length >= r.G.max) fail('Somebody has to play for the other team');
    l.forEach((s, k) => { s.side = T.each ? Math.floor(k / T.each) : 0; }); if (free(T)) { const P = part(r, n); length(r, 0, P[0] - l.length); length(r, 1, Math.min(T.part ? P[1] : Math.max(n / 2, l.length), r.G.max - l.length)); }
  } else if (T.part) { const P = T.part(n), d = P.flatMap((k, t) => Array(k).fill(t)); for (let i = d.length - 1; i > 0; i--) { const j = rnd(i + 1); [d[i], d[j]] = [d[j], d[i]]; } l.forEach((s, k) => { s.side = d[k]; }); even(r, n); }
  else { const o = rnd(T.k); l.forEach((s, k) => { s.side = (k + o) % T.k; }); if (free(T)) even(r, n); }
  fit(r);
}
