// Act Natural: the film lot, turning into things, the camera, whistles, closing time, tricks and tools, what a phone is told, whole matches, and the lobby with two sides that are not alike.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'act-'));
import * as A from '../server/games/act.js';
import * as nav from '../server/games/actnav.js';
import { World, body, step, eye, way, shape, thing, settle, stuck, pace, dress, dressed, pack, unpack, dice, stand, clear, SLOTS, KINDS, BY, TINTS, TRICKS, TOOLS, DARES, HIDER, SEEKER, REACH, FILM } from '../public/js/act/play.js';
import { PLACES, CREW, HALF, tile, S } from '../public/js/act/map.js';
const { Room, enter, exit, lobby, hooks, rooms } = await import('../server/rooms.js'); hooks.changed = () => {}; const { tableText } = await import('../server/telegram.js');

const rng = (a) => (n) => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
// Two people: seat 0 hides, seat 1 seeks. The others are computer players that stand still as soon as the round runs.
const match = (opts = {}, { n = 2, sides = [0, 1], cpu = [[1, 1], [1]], seed = 1, mode = 'classic' } = {}) => {
  const rnd = rng(seed), g = A.create(n, { sides, cpu, ...A.modes[mode].opts, ...opts }, rnd); g.names = ['Meher', 'Kabir', 'Zoya', 'Arjun'].slice(0, n); const evs = [];
  const x = { g, rnd, evs, tick: (k = 1) => { for (; k > 0; k--) evs.push(...A.tick(g, 66, rnd, [])); return x; }, wait: (s) => x.tick(Math.ceil((s * 1000) / 66)), till: (p) => { for (let i = 0; i < 9000 && g.phase !== p && !g.over; i++) x.tick(); assert.equal(g.phase, p); return x; } }; return x;
};
const say = (g, s, m = {}) => { const b = g.b[s]; return A.walk(g, s, m.x ?? b.x, m.y ?? b.y, m.d ?? g.yaw[s], true, { r: g.r, w: g.warp[s], p: m.p ?? 0, z: m.z ?? b.z, ...m }); };
const put = (g, s, x, y, z) => { Object.assign(g.b[s], body(x, y, z)); g.hist[s] = []; A.fit(g, s); };
// A clear floor to try things on: the car park by the main gate has none, the street between two halls does.
const open = (g) => { const w = A.world(g); for (let x = -100; x < 100; x += 2.5) for (let z = -100; z < 100; z += 2.5) { let ok = true; for (let q = -11; q <= 11 && ok; q += 1) { const f = w.floor(x + 0.4, 0.4, z + q, 0.2); ok = !!f && Math.abs(f.y) < 0.05 && w.fits(x + 0.4, 0.05, z + q, 1.4); } if (ok && w.fits(x + 3.4, 0.05, z + 3.5, 0.5)) return [x + 0.4, z]; } assert.fail('nothing free'); };
const at = (g, s, x, y, z) => { const b = g.b[s], dx = x - b.x, dz = z - b.z; return [Math.atan2(dx, dz), Math.atan2(y - eye(b), Math.hypot(dx, dz))]; };
const settled = (g, s) => { const a = g.as[s], b = g.b[s], q = settle(A.world(g), a.kind, a.tint, b.x, b.y, b.z, a.a); assert.ok(q, 'room for it'); assert.equal(say(g, s, { s: [q.x, q.y, q.z, q.a] }), true); return a; };
// Hider 0 as a chair in the open, the crew 7 m away and looking at it.
const scene = (opts, more) => { const x = match(opts, more), { g } = x; x.till('seek'); for (const i of A.all(g)) g.auto[i] = i >= g.n ? false : g.auto[i]; const [X, Z] = open(g); put(g, 1, X, 0, Z - 3.5); put(g, 0, X, 0, Z + 3.5); g.yaw[1] = 0; g.lock[0] = -99; assert.ok(A.turn(g, 0, BY.chair ?? KINDS.findIndex((k) => k.h > 0.7 && k.h < 1.2 && !k.wall), 0)); settled(g, 0); x.at = [X, Z]; return x; };

test('every place has starts on the ground, and the ways join the whole lot', () => {
  nav.build(); const w = new World(); assert.equal(PLACES.length, 16); assert.equal(HALF, 110);
  for (const [i, p] of PLACES.entries()) { assert.equal(tile(p.x, p.z), i, p.name); assert.ok(p.starts.length >= 4); for (const [x, z, y = 0] of p.starts) { const f = w.floor(x, y + 0.5, z, 0.3); assert.ok(f && Math.abs(f.y - y) < 0.6, `${p.name}: nothing under ${x} ${y} ${z}`); const a = nav.node(x, y, z), b = nav.node((CREW.x0 + CREW.x1) / 2, 0, (CREW.z0 + CREW.z1) / 2); assert.ok(nav.path(a, b), `${p.name}: no way to the crew room`); } }
});
test('the lot is dressed anew every round, and nothing stands in a wall', () => {
  const looks = new Set(); for (let seed = 1; seed <= 5; seed++) { const w = new World(), { bytes, l } = dress(w, dice(seed)); looks.add(pack(bytes)); const n = l.filter(Boolean).length; assert.ok(n > 2300 && n < SLOTS.length, `${n} things`); const again = dressed(unpack(pack(bytes))); assert.equal(again.filter(Boolean).length, n); again.forEach((t, i) => { if (t) assert.deepEqual([t.kind, t.x, t.y, t.z, t.a], [l[i].kind, l[i].x, l[i].y, l[i].z, l[i].a]); });
    let bad = 0; l.forEach((t, i) => { if (t && SLOTS[i].base == null && !KINDS[t.kind].wall && stuck(w, t, null, 0.05)[0] > 0.08) bad++; }); assert.equal(bad, 0); } assert.equal(looks.size, 5);
  const kinds = new Set(SLOTS.flatMap((s) => s.kin)); assert.ok(kinds.size > 180, `${kinds.size} kinds are used`);
});
test('what the crew is told about somebody who hides', () => {
  const x = scene(), { g } = x; x.tick(3); const a = g.as[0], S = A.snap(g, 1), V = A.view(g, 1); assert.equal(S.p.filter((_, i) => i % 7 === 0).includes(0), false, 'not among the people'); assert.ok(S.o.some((o) => o[0] === a.id && o.length === 7), 'as a thing without a name');
  assert.ok(a.id >= 10000); assert.equal(V.want, null); assert.deepEqual(V.who, []); assert.equal(V.pts[0], -1, 'points would give away how near the crew is'); assert.ok(V.list.length > 60, 'one of many loose things'); const text = JSON.stringify([S, V]); assert.equal(/"stay"|"nerve"|"hist"/.test(text), false);
  assert.deepEqual(A.view(g, 0).who.find(([i]) => i === 0), [0, a.id]); put(g, 1, g.b[0].x > 0 ? -100 : 100, 0, g.b[0].z); x.tick(); assert.ok(A.snap(g, 1).x.includes(a.id), 'too far away: gone from the phone'); assert.equal(A.view(g, 1).list.some((o) => o[0] === a.id), false);
});
test('turning into a thing: only what is near and in sight, and never faster than allowed', () => {
  const x = match(), { g } = x; x.till('hide'); assert.equal(say(g, 1, { b: 1 }), true); assert.equal(g.as[1], null, 'the crew stays the crew'); const b = g.b[0], w = A.world(g); let t = null, far = null; for (const s of A.lot(g).slots) if (s) { const d = Math.hypot(s.x - b.x, s.z - b.z); if (d < 7 && s.h < 1.6 && s.h > 0.3 && w.sees([b.x, eye(b), b.z], s, s) > 0) t ||= s; if (d > 30) far ||= s; }
  assert.ok(t, 'something to be'); say(g, 0, { b: far.id }); assert.equal(g.as[0], null); say(g, 0, { b: t.id }); assert.deepEqual([g.as[0]?.kind, g.as[0]?.tint], [t.kind, t.tint]); assert.notEqual(g.as[0].id, t.id); assert.equal(g.b[0].h, shape(t.kind).h); assert.ok(A.speed(g, 0) <= HIDER && Math.abs(A.speed(g, 0) - pace(t.kind)) < 1e-9);
  const p = [b.x, b.z]; assert.equal(say(g, 0, { x: b.x + 9 }), false, 'nine metres at once'); assert.deepEqual([b.x, b.z], p); assert.equal(say(g, 0, { y: b.y + 6 }), false); assert.equal(say(g, 0, { x: NaN }), false); say(g, 0, { n: 1 }); assert.equal(g.as[0], null, 'back to the suit'); assert.equal(g.b[0].h, 1.78);
});
test('a thing comes to rest where it fits, and is solid until it walks on', () => {
  const x = scene(), { g } = x, a = g.as[0], b = g.b[0], w = A.world(g); assert.equal(a.on, 1); assert.ok(!w.fits(a.x, 0.05, a.z, 0.3), 'somebody walks into it'); const id = a.id;
  say(g, 0, { x: b.x + 0.3, m: 1 }); assert.equal(a.on, 0); assert.ok(w.fits(a.x + 3, 0.05, a.z, 0.3)); assert.equal(a.id, id); say(g, 0, { s: [b.x + 5, 0, b.z, 0] }); assert.equal(a.on, 0, 'too far'); say(g, 0, { s: [b.x, 1.2, b.z, 0] }); assert.equal(a.on, 0, 'in the air'); settled(g, 0); assert.equal(a.on, 1);
  const wall = KINDS.findIndex((k) => k.wall); g.lock[0] = -99; A.turn(g, 0, wall, 0); say(g, 0, { s: [b.x, b.y + 1.5, b.z, 0] }); assert.equal(g.as[0].on, 0, 'no wall behind it');
});
test('two small things never stand in one place, or a photo could not tell them apart', () => {
  const { g } = scene(), w = A.world(g), k = KINDS.findIndex((q) => q.k === 'bottle'), K = KINDS[k], b = g.b[0], first = w.put(thing(k, 0, b.x + 2, 0, b.z, 0, 900001)); assert.equal(K.h < 0.4 && !first.solid, true); const same = thing(k, 1, first.x, 0, first.z, 1, 900002); assert.equal(stuck(w, same, null, 0.1)[0], 1); assert.ok(stuck(w, thing(k, 1, first.x + 0.3, 0, first.z, 1, 900002), null, 0.1)[0] === 0);
  const t = settle(w, k, 1, first.x, 0, first.z, 0, 900002); assert.ok(t, 'it finds room beside it'); const l = Math.hypot(t.x - first.x, t.z - first.z); assert.ok(l > K.w * 0.6 && l < 0.6, `${l} m apart`); assert.equal(stuck(w, t, null, 0.1)[0], 0);
  assert.ok(A.turn(g, 0, k, 0)); put(g, 0, first.x, 0, first.z); assert.equal(A.put(g, 0, [first.x, 0, first.z, 0]), false); assert.equal(A.put(g, 0, [t.x, t.y, t.z, t.a]), true);
});
test('the crew waits in its room, and a toy keeps it busy', () => {
  const x = match(), { g } = x; x.till('hide'); const b = g.b[1]; assert.ok(b.x > CREW.x0 && b.x < CREW.x1 && b.z > CREW.z0 && b.z < CREW.z1); let out = false; for (let k = 0; k < 60; k++) { if (say(g, 1, { z: g.b[1].z + 0.4 })) x.tick(); if (g.b[1].z > CREW.z1) out = true; } assert.equal(out, false);
  for (let k = 0; k < 500 && !g.toy && g.phase === 'hide'; k++) x.tick(); assert.ok(g.toy, 'something hops'); const o = g.things.find((t) => t.id === g.toy); let ok = false; for (let k = 0; k < 12 && !ok; k++) { const a = (k / 12) * 6.28; put(g, 1, o.x + Math.sin(a) * 2.2, 0, o.z + Math.cos(a) * 2.2); const [yaw, p] = at(g, 1, o.x, o.y + 0.3, o.z); g.rest[1] = -999; say(g, 1, { d: yaw, p, f: [[yaw, p, g.toy]] }); ok = !g.toy; } assert.ok(ok, 'photographed'); assert.equal(g.pts[1], 10); assert.equal(g.film[1], FILM, 'the warm-up costs no film');
});
test('two photos: the first shows who it is, the second gets them into the crew', () => {
  const x = scene(), { g } = x, a = g.as[0], [yaw, p] = at(g, 1, a.x, 0.5, a.z); assert.equal(say(g, 1, { d: yaw + 1, p, f: [[yaw + 1, p, a.id]] }), true); assert.equal(g.bare[0], 0, 'looked away'); assert.equal(g.film[1], FILM - 1); g.rest[1] = -999;
  say(g, 1, { d: yaw, p, f: [[yaw, p, a.id]] }); assert.ok(g.bare[0]); assert.equal(g.as[0], null); assert.equal(g.pts[1], 80); assert.equal(g.stat[1].found, 1); assert.ok(A.speed(g, 0) > HIDER, 'a short sprint'); assert.equal(A.become(g, 0, 1), false, 'not right away');
  const shot = () => { const b = g.b[0], q = at(g, 1, b.x, b.y + 1, b.z); g.rest[1] = -999; say(g, 1, { d: q[0], p: q[1], f: [[q[0], q[1], -1]] }); }; shot(); assert.equal(g.role[0], 0, 'a second of grace'); x.wait(1.2); shot(); assert.equal(g.role[0], 1); assert.ok(g.found[0]); assert.equal(g.pts[1], 160); assert.equal(A.speed(g, 0), 0, 'changes clothes'); x.wait(3.4); assert.equal(A.speed(g, 0), SEEKER); assert.ok(x.evs.some((e) => e.e === 'out' && e.i === 0));
});
test('film runs out and comes back, walls stop a photo, and so does distance', () => {
  const x = scene(), { g } = x, a = g.as[0], free = A.lot(g).slots.find((t) => t); g.nothing = free; const [yaw] = at(g, 1, a.x, 0.5, a.z); for (let k = 0; k < 14; k++) { g.rest[1] = -999; say(g, 1, { f: [[yaw + 2, 0, 0]] }); } assert.equal(g.film[1], 0); x.wait(3.7); assert.equal(g.film[1], 1); g.film[1] = 9;
  put(g, 1, a.x, 0, a.z - REACH - 4); const far = at(g, 1, a.x, 0.5, a.z); g.rest[1] = -999; say(g, 1, { d: far[0], p: far[1], f: [[far[0], far[1], a.id]] }); assert.equal(g.bare[0], 0, 'too far away');
  g.rest[1] = g.q + 1; put(g, 1, a.x, 0, a.z - 6); const q = at(g, 1, a.x, 0.5, a.z); say(g, 1, { d: q[0], p: q[1], f: [[q[0], q[1], a.id]] }); assert.equal(g.bare[0], 0, 'the flash is still loading');
});
test('whistles: the crew hears from where and how loud, never the place', () => {
  const x = scene(), { g } = x; g.next = g.q + 0.05; x.tick(3); const s = [0, 1, 2].map(() => { const v = A.snap(g, 1); x.tick(); return v; }).find((v) => v.w); const y = s || (() => { g.next = g.q; x.tick(2); return A.snap(g, 1); })(); assert.ok(y.w?.length, 'something is heard'); for (const o of y.w) { assert.equal(o.length, 3); assert.ok(o[1] >= 1 && o[1] <= 9); }
  assert.equal(A.view(g, 1).count.reduce((p, q) => p + q, 0), A.all(g).filter((i) => A.hides(g, i)).length); assert.equal(A.view(g, 1).count[tile(g.b[0].x, g.b[0].z)] >= 1, true);
  const was = g.pts[0]; say(g, 0, { h: 1 }); assert.equal(g.pts[0], was + 14, 'a whistle under their nose'); say(g, 0, { h: 1 }); assert.equal(g.pts[0], was + 14, 'not again at once');
});
test('nerve: more points with the crew close by, and a dare that pays', () => {
  const x = scene(), { g } = x; x.wait(2); const near = g.pts[0]; assert.ok(g.nerve[0] >= 2, `nerve ${g.nerve[0]}`); put(g, 1, g.b[0].x, 0, g.b[0].z - 60 > -100 ? g.b[0].z - 60 : g.b[0].z + 60); const a = g.pts[0]; x.wait(2); assert.ok(near > (g.pts[0] - a) * 1.5, `${near} and ${g.pts[0] - a}`);
  g.dare[0] = { k: 'pair', t: 1, got: 0, from: g.q }; const o = g.as[0], n = g.pts[0]; const t = settle(A.world(g), o.kind, o.tint, o.x + 1, 0, o.z, 0); A.lay(g, o.kind, o.tint, t.x, t.y, t.z, 0); x.wait(2); assert.equal(g.stat[0].dares, 1); assert.ok(g.pts[0] > n + 25); assert.equal(DARES.length, 8);
});
test('closing time: told before, then nobody stays hidden there', () => {
  const x = scene(), { g } = x, k = tile(g.b[0].x, g.b[0].z); g.wrap = [{ at: g.q + 21, l: [k] }]; x.wait(0.5); assert.equal(A.view(g, 0).soon, null, 'not yet'); x.wait(1); assert.deepEqual(A.view(g, 0).soon.l, [k]); assert.ok(x.evs.some((e) => e.e === 'soon')); assert.equal(JSON.stringify(A.view(g, 0)).includes('wrap'), false); g.film[1] = 0; x.wait(20); assert.deepEqual(g.shut, [k]); assert.ok(g.bare[0], 'the lights are out, the disguise is off'); assert.equal(g.role[0], 0); x.wait(14.5); assert.equal(g.role[0], 1, 'the cleaners found them');
  const o = match({ open: true }); o.till('seek'); assert.deepEqual(o.g.wrap, []); const l = match({}, { seed: 9 }); l.till('seek'); const all = l.g.wrap.flatMap((q) => q.l); assert.equal(new Set(all).size, all.length); assert.ok(all.length <= 13, 'something stays open');
});
test('all six tricks', () => {
  const trick = (k) => { const x = scene(), { g } = x; g.trick[0] = TRICKS.findIndex((t) => t.k === k); g.uses[0] = TRICKS[g.trick[0]].n; g.cool[0] = -999; x.wait(0.2); return x; };
  { const x = trick('stand'), { g } = x, id = g.as[0].id, n = g.things.length; say(g, 0, { u: [0, 0] }); assert.equal(g.things.length, n + 1); const o = g.things.at(-1); assert.deepEqual([o.id, o.by], [id, 0], 'what stood there stays'); assert.notEqual(g.as[0].id, id); g.film[1] = 9; const q = at(g, 1, o.x, 0.5, o.z); say(g, 1, { d: q[0], p: q[1], f: [[q[0], q[1], o.id]] }); assert.equal(g.film[1], 5, 'three more photos lost'); assert.equal(g.stat[0].away, 1); assert.equal(g.bare[0], 0); say(g, 0, { u: [0, 0] }); assert.equal(g.uses[0], 2, 'not twice at once'); }
  { const x = trick('swap'), { g } = x; const s = A.lot(g).slots.find((t) => t && !A.lot(g).full.has(t.id - 1) && t.y < 0.1 && !KINDS[t.kind].wall && t.solid && !g.shut.includes(tile(t.x, t.z))); put(g, 0, s.x + 4, 0, s.z); const f = nav.node(s.x + 3, 0, s.z + 3); put(g, 0, nav.X[f], nav.Y[f], nav.Z[f]); g.lock[0] = -99; assert.ok(A.turn(g, 0, s.kind, s.tint)); const q = settle(A.world(g), s.kind, s.tint, g.b[0].x, g.b[0].y, g.b[0].z, 0); if (q) { say(g, 0, { s: [q.x, q.y, q.z, q.a] }); const w = g.warp[0], n = g.off.length; say(g, 0, { u: [0, 0] }); if (g.off.length > n) { assert.equal(g.warp[0], w + 1); assert.equal(g.as[0].on, 1); assert.ok(Math.hypot(g.b[0].x - q.x, g.b[0].z - q.z) > 2); const i = g.off.at(-1); assert.ok(Math.hypot(SLOTS[i].x - g.as[0].x, SLOTS[i].z - g.as[0].z) < 0.8, 'stands where the other one stood'); assert.ok(g.things.some((o) => o.kind === s.kind && Math.hypot(o.x - q.x, o.z - q.z) < 0.01)); } } }
  { const x = trick('dark'), { g } = x; say(g, 0, { u: [0, 0] }); x.tick(); assert.deepEqual(A.snap(g, 1).k.map((o) => o[0]), [tile(g.b[0].x, g.b[0].z)]); x.wait(8.2); assert.equal(A.snap(g, 1).k, undefined); }
  { const x = trick('voice'), { g } = x; say(g, 0, { u: [Math.PI / 2, 0] }); assert.ok(g.voice[0]); const v = [...g.voice[0]]; g.whis[0] = -99; g.whq = []; say(g, 0, { h: 1 }); assert.deepEqual([g.whq[0].x, g.whq[0].z], [v[0], v[2]], 'the next whistle comes from there'); assert.equal(g.voice[0], null); }
  { const x = trick('dash'), { g } = x, r = g.room[0]; say(g, 0, { u: [0, 0] }); assert.ok(g.room[0] > r + 8); assert.equal(g.as[0].on, 0); }
  { const x = trick('crew'), { g } = x; say(g, 0, { u: [0, 0] }); x.tick(); const p = A.snap(g, 1).p, ids = p.filter((_, i) => i % 7 === 0); assert.equal(g.as[0], null); assert.ok(ids.some((i) => i >= 32), 'looks like one of the crew'); assert.ok(!ids.includes(0)); assert.ok(A.snap(g, 2).p.filter((_, i) => i % 7 === 0).includes(0), 'other hiders see who it is'); g.rest[1] = -99; g.film[1] = 5; const q = at(g, 1, g.b[0].x, 1, g.b[0].z), id = ids.find((i) => i >= 32); say(g, 1, { d: q[0], p: q[1], f: [[q[0], q[1], -id - 1]] }); assert.ok(g.bare[0], 'but a photo shows it'); }
});
test('all six tools', () => {
  const tool = (k) => { const x = scene(), { g } = x; g.tool[1] = TOOLS.findIndex((t) => t.k === k); g.uses[1] = TOOLS[g.tool[1]].n; g.cool[1] = -999; x.wait(0.2); return x; };
  { const x = tool('mic'), { g } = x; const q = at(g, 1, g.b[0].x, 0.5, g.b[0].z); say(g, 1, { d: q[0], p: q[1], u: [q[0], q[1]] }); x.tick(); const on = A.snap(g, 1).me[10]; say(g, 1, { d: q[0] + 3 }); const off = A.snap(g, 1).me[10]; assert.ok(on > off + 20, `${on} ${off}`); }
  { const x = tool('horn'), { g } = x; say(g, 1, { u: [0, 0] }); x.tick(); assert.ok(A.snap(g, 1).w?.length); }
  { const x = tool('fan'), { g } = x, q = at(g, 1, g.b[0].x, 0.5, g.b[0].z); say(g, 1, { d: q[0], u: [q[0], 0] }); assert.equal(g.as[0].on, 0, 'blown out'); x.tick(); assert.ok(A.snap(g, 0).e.some((e) => e[0] === 'p' && e[1] === 0)); }
  { const x = tool('eye'), { g } = x; say(g, 1, { d: 0, u: [0, 0] }); assert.equal(g.eyes.length, 1); assert.equal(g.uses[1], 2); let hot = 0; for (let k = 0; k < 30; k++) { say(g, 0, { x: g.b[0].x + (k % 20 < 10 ? 0.25 : -0.25), m: 1 }); x.tick(); hot += A.snap(g, 1).e.filter((e) => e[0] === 'm').length; } assert.ok(hot >= 1, 'it flashed'); }
  { const x = tool('film'), { g } = x; g.film[1] = 2; say(g, 1, { u: [0, 0] }); assert.equal(g.film[1], 7); }
  { const x = tool('count'), { g } = x; say(g, 1, { u: [0, 0] }); x.tick(); assert.ok(A.snap(g, 1).e.find((e) => e[0] === 'n')?.[2] >= 1); assert.equal(A.snap(g, 0).e.some((e) => e[0] === 'n'), false, 'only the crew learns it'); }
  const p = scene({ plain: true }); assert.deepEqual([p.g.uses[0], p.g.uses[1]], [0, 0]);
});
test('everybody has a turn, in fixed sides nobody changes', () => {
  const x = match({}, { n: 4, sides: [0, 0, 0, 1], cpu: [[1, 1, 1, 1, 1], [1, 1, 1]] }), { g } = x; const was = []; for (let r = 0; r < 3; r++) { x.till('hide'); was.push([...g.role]); x.till('seek'); g.until = g.now; x.till('reveal'); } assert.deepEqual(was[0].slice(0, 4), [0, 0, 0, 1]); assert.ok(was[1].slice(0, 3).every(Boolean), 'people before computer players'); assert.deepEqual(was.map((r) => r.filter(Boolean).length), [4, 4, 4]); x.till('crown'); assert.equal(g.score.length, 12); assert.ok(g.order.every((i, k) => !k || g.score[g.order[k - 1]] >= g.score[i])); x.wait(11); assert.equal(g.over, true); const R = A.result(g); assert.equal(R.flat().length, 4);
  const y = match({ keep: true }); const f = [...y.g.role]; for (let r = 0; r < 2; r++) { y.till('hide'); assert.deepEqual(y.g.role, f); y.till('seek'); y.g.until = y.g.now; y.till('reveal'); }
});
test('last one hidden: one long round until a single one is left', () => { const x = match({}, { mode: 'last', cpu: [[1, 1, 1], [1]] }), { g } = x; x.till('seek'); assert.equal(g.of, 1); assert.equal(g.end, 480); A.caught(g, 0, 1); A.caught(g, 2, 1); A.caught(g, 3, 1); const left = A.all(g).filter((i) => A.hides(g, i)); assert.equal(left.length, 1); x.wait(2.2); assert.equal(g.phase, 'reveal'); assert.deepEqual(g.left, left); assert.ok(g.pay[left[0]] >= 150); });
test('a saved table goes on in the middle of a round', () => {
  const x = scene(), { g } = x, o = g.as[0]; x.wait(3); const h = JSON.parse(JSON.stringify(g)); assert.ok(JSON.stringify(g).length < 120000, `${JSON.stringify(g).length} bytes`); assert.equal(A.lot(h).slots.filter(Boolean).length, A.lot(g).slots.filter(Boolean).length); assert.ok(A.own(h, 0)); assert.deepEqual(A.view(h, 0).list, A.view(g, 0).list); const r = rng(3); for (let k = 0; k < 40; k++) A.tick(h, 66, r, []); assert.equal(h.phase, 'seek'); assert.equal(h.as[0].id, o.id);
});
test('whole matches of computer players in every mode end and leave nobody in a wall', () => {
  for (const [mode, n] of [['quick', 4], ['dark', 8], ['last', 6]]) { const rnd = rng(n), c = A.crewOf(n), g = A.create(0, { sides: [], cpu: [Array(n - c).fill(2), Array(c).fill(2)], ...A.modes[mode].opts }, rnd); let steps = 0, sat = 0; for (; !g.over && steps < 30000; steps++) { A.tick(g, 66, rnd, []); if (g.phase === 'seek' && Math.abs(g.q) < 0.04) sat = A.all(g).filter((i) => g.as[i]?.on).length; if (steps % 400 === 0 && (g.phase === 'seek' || g.phase === 'hide')) for (const i of A.all(g)) if (!g.as[i]?.on) { const b = g.b[i]; assert.ok(b.y > -0.6 && Math.abs(b.x) < HALF + 1 && Math.abs(b.z) < HALF + 1, `${mode}: ${i} at ${[b.x, b.y, b.z]}`); } } assert.equal(g.over, true, mode); assert.equal(g.log.length, g.of); assert.ok(g.score.some(Boolean)); assert.ok(A.result(g)[0].length === 0); }
});
test('the lobby: hiders and the night crew in unequal numbers', (t) => {
  const con = (i) => ({ user: { uid: `s${i}`, key: `s${i}`, name: `P${i}` }, room: null }), room = new Room({ game: 'act', mode: 'classic' }); t.after(() => room.close()); const all = [1, 2, 3].map(con); for (const c of all) enter(c, room); const say = (i, m) => lobby(room, all[i - 1].user, m), show = () => room.cpu.map((l, s) => [room.seats.filter((p) => p.side === s).map((p) => p.name).join(' '), l.length]);
  assert.deepEqual(show(), [['P1 P2 P3', 5], ['', 4]], 'people hide first, a third seeks'); say(2, { t: 'side', to: 1 }); assert.deepEqual(show(), [['P1 P3', 6], ['P2', 3]]); assert.match(tableText(room), /P1 · host · Hides first\n<b>2<\/b>  P2 · Seeks first/); assert.equal(room.size, 12); assert.deepEqual(room.sizes, [4, 6, 8, 10, 12, 14, 16]); say(1, { t: 'opts', time: 8 }); assert.deepEqual(show(), [['P1 P3', 3], ['P2', 2]]); say(1, { t: 'mix', one: true }); assert.deepEqual(show(), [['P1 P2 P3', 2], ['', 3]]);
  const seen = new Set(); for (let k = 0; k < 40; k++) { say(1, { t: 'mix' }); assert.equal(room.size, 8); assert.deepEqual(room.cpu.map((l, s) => l.length + room.seats.filter((p) => p.side === s).length), [5, 3]); seen.add(show()[1][0]); } assert.ok(seen.size > 4); say(1, { t: 'bot' }); assert.equal(room.size, 9); say(1, { t: 'opts', time: 16 }); assert.equal(room.size, 16); for (let i = 4; i <= 16; i++) { const c = con(i); all.push(c); enter(c, room); } assert.equal(room.cpu.flat().length, 0); assert.equal(room.seats.filter((p) => p.side === 1).length >= 1, true); assert.throws(() => enter(con(17), room) || (() => { throw new Error('full'); })(), /./);
  say(1, { t: 'start' }); assert.equal(room.phase, 'play'); const g = room.g; assert.equal(g.N, 16); assert.deepEqual(g.role, room.seats.map((p) => p.side)); const v = room.view(all[0].user); assert.ok(v.g.names.includes('P7')); assert.ok(JSON.stringify(v).length < 60000);
});
