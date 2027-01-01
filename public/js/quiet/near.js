// Quiet Hours: what one can do right here. The thing somebody looks at comes first; what is urgent wins.
import { JOBS, way } from './play.js';
import { KIND } from './kinds.js';
const { hypot, acos, max, min, abs } = Math;
const INTO = { in: 'Hide inside', un: 'Hide under it', be: 'Hide behind it', to: 'Hide under the cloth' };

// S: what the phone knows. Gives back the best one and a second one: { k, id, text, at, dim }
export function around(S) {
  const T = S.stage?.tower, me = S.me, l = []; if (!T) return []; const ex = me.x, ey = S.eye, ez = me.z, d = way(S.yaw, S.pitch), P = S.parts, lock = (i) => (P.lk || []).find((x) => x[0] === i && !x[6]), took = S.took;
  const add = (k, id, x, y, z, text, o = {}) => { // y: where to look at it
    const far = hypot(x - ex, z - ez), J = JOBS[k] || [0, 1.9], dx = x - ex, dy = y - ey, dz = z - ez, r = hypot(dx, dy, dz) || 1, a = acos(max(-1, min(1, (dx * d[0] + dy * d[1] + dz * d[2]) / r))); if (far > J[1] + (k === 'board' ? 1.4 : 0.25) || abs(y - ey) > 2.3) return; if (a > (far < 0.75 ? 1.5 : 0.72) && !o.any) return;
    if (!o.any && r > 0.7 && S.world.ray(ex, ey, ez, dx / r, dy / r, dz / r, r - (o.deep ?? 0.62))) return; l.push({ k, id, x, y, z, text, w: a * 1.15 + far * 0.3 - (o.first || 0), dim: o.dim, thing: o.thing, room: o.room });
  };
  for (let i = max(0, S.at - 1); i <= S.at + 1; i++) {
    const R = T.rooms[i]; if (!R || (i !== S.at && !S.isOpen(i > S.at ? i : S.at))) continue;
    R.stores.forEach((q, n) => { const id = i * 64 + n; if (!took.has(id)) add('take', id, q.x, R.y + min(1.35, q.h * 0.62), q.z, 'Search', { thing: q.of, room: i, deep: max(0.62, KIND[q.k] ? max(KIND[q.k].w, KIND[q.k].d) * 0.6 + 0.1 : 0.6) }); });
    R.spots.forEach((q, n) => { const id = i * 64 + n, K = KIND[q.k], h = q.way === 'un' || q.way === 'to' ? 0.45 : min(1.3, (K?.h || 1.6) * 0.6); add('hide', id, q.x, R.y + h, q.z, INTO[q.way] || 'Hide', { thing: q.of, room: i, first: S.scared ? 0.9 : -0.12, deep: max(0.7, K ? max(K.w, K.d) * 0.6 + 0.1 : 0.7) }); });
    (R.valves || []).forEach((t, n) => { const L = lock(i + 1), q = R.things[t]; if (L?.[1] === 'valve' && !(L[5] & (1 << n))) add('valve', i * 8 + n, q.x, R.y + 1, q.z, 'Turn the valve', { thing: t, room: i, first: 0.3, deep: 0.5 }); });
    const L = lock(i + 1), D = T.doors[i + 1], F = (k) => (R.fixed[k] != null ? R.things[R.fixed[k]] : null); if (L && D) {
      if (L[1] === 'key') add('key', i + 1, D.x, D.y + 1.15, D.z, L[2] ? 'Unlock' : 'Locked', { dim: !L[2], first: L[2] ? 0.4 : 0, deep: 0.35 }); const f = F('fusebox'), c = F('keypad'), v = F('lever');
      if (L[1] === 'fuse' && f) add('fuse', i + 1, f.x, R.y + 1.5, f.z, L[2] > L[3] ? 'Put the fuse in' : `Needs ${L[4] - L[3]} more`, { dim: L[2] <= L[3], thing: R.fixed.fusebox, room: i, first: 0.3, deep: 0.4 }); if (L[1] === 'code' && c) add('code', i + 1, c.x, R.y + 1.4, c.z, 'Type the number', { thing: R.fixed.keypad, room: i, first: 0.3, deep: 0.4 }); if (L[1] === 'lever' && v && !S.isOpen(i + 1)) add('lever', i + 1, v.x, R.y + 1.4, v.z, 'Pull the lever', { thing: R.fixed.lever, room: i, first: 0.3, deep: 0.4 });
    }
  }
  S.crew?.forEach((p) => { if (p.down && p.seat !== S.seat) add('help', p.seat, p.x, p.y + 0.5, p.z, `Help ${S.name(p.seat)} up`, { first: 0.8, any: hypot(p.x - ex, p.z - ez) < 1.1, deep: 0.5 }); });
  if (S.knock) { const D = T.doors[S.knock[0]]; if (D) add('hold', S.knock[0], D.x, D.y + 1.1, D.z, 'Hold the door', { first: 1.2, any: true }); }
  if (S.landed && S.pad) add('board', 0, S.pad[0], S.pad[1] + 1.2, S.pad[2], 'Get in', { first: 2, any: true });
  return l.sort((a, b) => (a.dim ? 1 : 0) - (b.dim ? 1 : 0) || a.w - b.w);
}
