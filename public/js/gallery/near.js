// Paint Job: what one can do right here. A list, the best first; the display shows it and the buttons do it. The server checks everything again.
import { FRAMES, BOXES, SEATS, STALLS, DOORS, DOOR, VANS, ROOM, RING, outside, roomAt } from './map.js';
import { IT, ITEMS, JOBS, GRAB, ACT, opens } from './play.js';
import { BOX_, THE } from './text.js';

const { hypot, sin, cos, abs, atan2 } = Math, low = (s) => s[0].toLowerCase() + s.slice(1);
const TOOLS = new Set([IT.camera, IT.paint, IT.knife, IT.tape]), DOORN = { workshop: 'the workshop', archive: 'the archive', director: "the director's office", security: 'security', gate: 'the loading gate', back: 'the kitchen exit', fire: 'the fire exit' };
export const needed = (what, tool) => `Needed to ${what}: ${low(tool)}`;

// S: what the phone knows. Gives back { list: [{ k, id, label, key, dim, go }], grab: the slot of the person in reach of security }
export function around(S) {
  const out = [], b = S.me, B = S.bag, q = S.q, yaw = S.yaw; let grab = -1; if (!B || !S.can()) return { list: out, grab };
  const dir = (x, z) => { const dx = x - b.x, dz = z - b.z, d = hypot(dx, dz); return [d, d < 0.35 ? 1 : (dx * sin(yaw) + dz * cos(yaw)) / d]; }, far = (x, y, z, m) => abs(b.y - y) < 1.9 && hypot(b.x - x, b.z - z) <= m + 0.25, here = roomAt(b.x, b.y + 0.1, b.z).k, clear = (x, y, z) => S.world.reach(b, x, y, z);
  // w: added to the score, a lower one wins. at: where it is
  const add = (k, id, label, at, o = {}) => { const [d, c] = at ? dir(at[0], at[2]) : [0, 1]; if (at && d > 0.9 && c < (o.wide ?? -0.1)) return; out.push({ k, id, label, at, face: at ? atan2(at[0] - b.x, at[2] - b.z) : null, v: d + (1 - c) * 1.1 + (o.w || 0), ...o }); }, job = (k, id, label, at, o) => add(k, id, label, at, { job: 1, ...o });
  const items = B.bag.map((t) => (t ? { id: t[0], k: t[1], c: t[2] } : null)), has = (k) => items.find((t) => t && t.k === IT[k]), work = (t) => (t.c ? S.works.get(t.c) : null);
  if (S.sit) add('stand', 0, 'Stand up', null, { w: -5 });

  if (S.thief) {
    if (B.roll >= 0) {
      if (S.van >= 0) { const v = VANS[S.van]; if (far(v.bx, 0, v.bz, JOBS.van.far)) job('van', 0, 'Load the painting', [v.x, 1, v.z], { w: -3 }); }
    } else {
      // painting: anywhere, best where nobody looks
      const paints = has('paint'), blank = has('canvas'), open = items.filter((t) => t && t.k === IT.fake).map((t) => [t, work(t)]).find(([, c]) => c && c.pct < S.g.like), hung = (f) => S.fr[f]?.s >= 3;
      if (paints && (blank || open) && (S.photos.length || open)) { const [t, c] = open || [blank]; add('paint', t.id, c ? `Go on painting (${c.pct}%)` : 'Paint a fake', null, { key: 'Q', w: S.sit?.[0] === 'stall' ? -6 : 3.4, job: 1 }); }
      else if (blank && S.photos.length && S.sit?.[0] === 'stall') add('paint', 0, needed('paint', 'paints'), null, { dim: 1, w: 3 });
      if (!S.sit) {
        // paintings on the wall
        for (const F of FRAMES) {
          const y = ROOM[F.r].y; if (abs(b.y - y) > 1.9) continue; const d = hypot(b.x - F.x, b.z - F.z); if (d > 5.3) continue; const front = (b.x - F.x) * sin(F.a) + (b.z - F.z) * cos(F.a); if (front < 0.05) continue; const at = [F.x, F.y, F.z], st = S.fr[F.i]?.s || 0, close = d <= JOBS.cut.far + 0.25;
          if (st === 0) {
            const seen = S.photos.includes(F.i), cam = has('camera'), knife = has('knife'); if (!seen && cam && d <= 5.2) job('photo', F.i, 'Take a photo', at, { wide: 0.72, w: -0.4 }); if (close && knife) job('cut', F.i, 'Cut it out', at, { wide: 0.3, w: seen ? 0 : 0.6 });
            else if (close && !(cam && !seen)) add('cut', F.i, needed(seen ? 'cut it out' : 'take a photo', seen ? 'Craft knife' : 'Camera'), at, { dim: 1, wide: 0.5, w: 1.2 });
          } else if (st === 2 && close) {
            const t = items.find((o) => o && o.k === IT.fake && work(o)?.f === F.i), c = t && work(t); if (!t) { add('hang', F.i, 'Empty. Hang a fake of this one', at, { dim: 1, wide: 0.5, w: 1.4 }); continue; }
            if (c.pct < S.g.like) add('hang', F.i, `Your fake matches ${c.pct}%. It needs ${S.g.like}%`, at, { dim: 1, wide: 0.4, w: 0.5 }); else if (!has('tape')) add('hang', F.i, needed('hang it', 'Tape'), at, { dim: 1, wide: 0.4, w: 0.5 }); else job('hang', F.i, 'Hang your fake', at, { wide: 0.3, w: -2.4 });
          }
        }
        for (const x of BOXES) if (S.bx[x.i] !== '1' && x.r === here && far(x.x, x.y, x.z, JOBS.box.far)) job('box', x.i, `Search ${BOX_[x.n]}`, [x.x, x.y, x.z], { w: 0.1 });
        for (const t of S.items) { // what lies around
          const x = t.box >= 0 ? BOXES[t.box] : t; if (!far(x.x, t.box >= 0 ? x.y : t.y - 0.2, x.z, 1.9) || (t.box >= 0 ? x.r !== here : !clear(t.x, t.y + 0.15, t.z))) continue; if (t.k === IT.roll) { job('roll', t.id, 'Pick up the painting', [t.x, t.y, t.z], { w: -1 }); continue; } if ((t.k === IT.key && B.key) || (t.k === IT.card && B.card) || (TOOLS.has(t.k) && items.some((o) => o && o.k === t.k))) continue;
          const full = ![IT.key, IT.card, IT.note].includes(t.k) && items.every(Boolean), c = t.k === IT.fake ? S.works.get(t.f) : null; add('take', t.id, `${full ? 'Swap for' : 'Take'} ${c ? `the fake (${c.pct}%)` : THE[t.k]}`, [t.x, t.y, t.z], { w: -0.5 + (full ? 1.5 : 0), item: t.k });
        }
        for (const [seat, slot, , bag] of S.crew) { // somebody of the crew next to me
          if (seat === S.seat || !S.isThief(seat) || slot < 0) continue; const p = S.people.at(slot); if (!p || !far(p.x, p.y, p.z, 1.8) || !clear(p.x, p.y + 1, p.z)) continue; const t = items[B.hand]; if (t && bag && bag.includes(0)) add('give', B.hand, `Hand over ${THE[t.k].replace('the ', '')} to ${S.name(seat)}`, [p.x, p.y, p.z], { key: 'C', to: seat, w: 0.4 });
        }
        for (const [seat, slot] of S.crew) { // the keycard on somebody's belt
          if (S.isThief(seat) || B.card || slot < 0) continue; const p = S.people.at(slot); if (!p || !far(p.x, p.y, p.z, JOBS.pick.far - 0.1) || !clear(p.x, p.y + 1, p.z)) continue; const dx = b.x - p.x, dz = b.z - p.z, d = hypot(dx, dz) || 1; if ((dx * sin(p.yaw) + dz * cos(p.yaw)) / d < 0.25) job('pick', seat, 'Steal the keycard', [p.x, p.y, p.z], { w: -1 });
        }
        for (const s of STALLS) if (far(s.x, s.y, s.z, 1.5) && S.dr[s.dr] !== '0' && S.dr[s.dr] !== '2') add('stall', s.i, 'Hide in the stall', [s.x, s.y, s.z], { w: 0.2, wide: 0 });
      }
    }
    if (!S.sit) for (const d of DOORS) { // doors that do not open by themselves
      if (!d.lock || d.kind === 'stall' || !far(d.x, d.y, d.z, 1.9 + (d.b - d.a) / 2 - 0.2)) continue; const u = +S.dr[d.i] || 0, on = d.k === 'cell' ? 0 : u >> 1; if (u & 1 || (on && d.lock !== 'bar') || opens(d, false, B.card, on)) continue; const at = [d.x, d.y + 1, d.z];
      if (d.k === 'cell') { if (!S.crew.some(([s, , st]) => st === 'cell' && s !== S.seat) || !far(d.x - 0.7, 0, d.z, 1.9)) continue; if (B.card) job('cell', 0, 'Let them out', at, { w: -2 }); else add('cell', 0, needed('open the cell', 'Keycard'), at, { dim: 1 }); continue; }
      const what = `open ${DOORN[d.k] || 'it'}`; if (d.exit && d.lock !== 'bar' && outside(b.x, b.z)) { job('door', d.i, `Open ${DOORN[d.k] || 'the door'} from outside`, at, { w: -0.6 }); continue; } if (d.lock === 'brass') B.key ? job('door', d.i, `Unlock ${DOORN[d.k] || 'the door'}`, at, { w: -0.6 }) : add('door', d.i, needed(what, 'Brass key'), at, { dim: 1, w: 0.8 }); else if (d.lock === 'card') add('door', d.i, needed(what, 'Keycard'), at, { dim: 1, w: 0.8 }); else if (d.lock === 'code') job('code', d.i, S.got.code ? 'Type the code' : 'Try a code', at, { w: S.got.code ? -0.6 : 0.6 }); else if (d.lock === 'bar') job('bar', d.i, 'Push the fire exit open', at, { w: B.roll >= 0 ? -1 : 2.2, loud: 1 });
    }
  } else {
    if (B.man >= 0) { if (far(RING.x, 0, RING.z, JOBS.lock.far)) job('lock', 0, 'Lock them up', [RING.x + 2, 1, RING.z], { w: -5 }); }
    else {
      for (const F of FRAMES) { const y = ROOM[F.r].y; if (abs(b.y - y) > 1.9 || S.fr[F.i]?.s === 4) continue; const d = hypot(b.x - F.x, b.z - F.z), front = (b.x - F.x) * sin(F.a) + (b.z - F.z) * cos(F.a); if (d <= JOBS.inspect.far + 0.2 && front > 0.05) job('inspect', F.i, 'Look closely', [F.x, F.y, F.z], { wide: 0.45 }); }
      for (const s of STALLS) { const x = s.x + sin(s.a) * 1.2, z = s.z + cos(s.a) * 1.2; if (far(x, s.y, z, JOBS.stall.far - 0.3) && S.dr[s.dr] !== '1' && S.dr[s.dr] !== '3') job('stall', s.i, 'Open the stall', [s.x, s.y + 1, s.z], { wide: 0.3 }); }
      for (const t of S.items) if (t.k === IT.roll && t.box < 0 && far(t.x, t.y - 0.2, t.z, JOBS.roll.far) && clear(t.x, t.y + 0.15, t.z)) job('roll', t.id, 'Bring the painting back', [t.x, t.y, t.z], { w: -1.5 });
      if (S.q > 7) { let best = 1e9; for (const p of S.people.list()) { // whom security would grab
        if (p.by != null || p.slot === S.slot || S.guards.has(p.slot) || abs(p.y - b.y) > 1.4) continue; const [d, c] = dir(p.x, p.z); if (d > GRAB + 0.35 || (d > 0.7 && c < 0.45)) continue; if (p.act === ACT.sit && STALLS.some((s) => abs(s.y - p.y) < 1 && hypot(s.x - p.x, s.z - p.z) < 0.7)) continue; const v = d + (1 - c) * 2.4 - (p.slot === S.aim ? 0.25 : 0); if (v < best && S.world.open([b.x, b.y + 1.1, b.z], [p.x, p.y + 1.1, p.z])) { best = v; grab = p.slot; } } }
    }
  }
  if (!S.sit && B.roll < 0 && B.man < 0 && !(S.guard && q < 7)) { let best = null, l = 1.35; for (const s of SEATS) { if (abs(s.f - b.y) > 0.6) continue; const [d, c] = dir(s.x, s.z); if (d < l && (d < 0.8 || c > 0.1) && !S.people.sits(s.x, s.z)) { l = d; best = s; } } if (best) add('sit', best.i, 'Sit down', [best.x, best.y, best.z], { w: 1.5 }); }
  out.sort((x, y) => x.v - y.v); const seen = new Set(), list = out.filter((o) => { const k = o.k === 'take' ? `take${o.item}` : o.k === 'box' || o.k === 'photo' || o.k === 'inspect' || o.k === 'stall' || o.dim ? o.k : `${o.k}${o.id}`; if (seen.has(k)) return false; seen.add(k); return true; }).sort((x, y) => (x.dim || 0) - (y.dim || 0)).slice(0, 4);
  return { list, grab };
}
// The nearest door back into the building for somebody who stands outside with empty hands. From outside both have a handle
export function wayIn(S) { const b = S.me; if (!outside(b.x, b.z)) return null; const [a, c] = [['gate', 'Through the loading gate'], ['back', 'Through the kitchen exit']].map(([k, text]) => ({ x: DOOR[k].x, y: DOOR[k].y, z: DOOR[k].z, text, l: hypot(DOOR[k].x - b.x, DOOR[k].z - b.z) })); return a.l < c.l ? a : c; }
// The nearest way out of the building for somebody with a painting: { x y z, door, text }
export function wayOut(S) {
  const b = S.me, v = VANS[S.van]; if (!v) return null; if (outside(b.x, b.z)) return { x: v.bx, y: 0, z: v.bz, out: 1 }; let best = null;
  for (const [k, more, text] of [['gate', (d) => ((+S.dr[d.i] || 0) >> 1 ? 0 : S.got.code ? 3 : 25), S.got.code ? `Loading gate, code ${S.got.code}` : 'Through the loading gate'], ['back', (d) => ((+S.dr[d.i] || 0) >> 1 ? 0 : S.bag?.key ? 2 : 40), 'Through the kitchen exit'], ['fire', () => 6, 'Upstairs, through the fire exit']]) { const d = DOOR[k], l = hypot(d.x - b.x, d.z - b.z) + abs(d.y - b.y) * 3.5 + hypot(d.x - v.bx, d.z - v.bz) + more(d); if (!best || l < best.l) best = { l, x: d.x, y: d.y, z: d.z, door: d, text }; }
  return best;
}
export { ITEMS };
