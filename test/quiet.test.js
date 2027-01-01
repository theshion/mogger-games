// Quiet Hours: the building, its locks, the zombies, whole matches with computer players
import test from 'node:test';
import assert from 'node:assert/strict';
import { Tower, build } from '../public/js/quiet/tower.js';
import { World, body, step, dice, FOE, H } from '../public/js/quiet/play.js';
import { ROOMS } from '../public/js/quiet/rooms.js';
import { KIND } from '../public/js/quiet/kinds.js';
import { FAR, inside } from '../public/js/quiet/nav.js';
import * as Q from '../server/games/quiet.js';
import * as foes from '../server/games/quietfoes.js';
import { advice } from '../server/games/quietbots.js';

const die = (s) => { const d = dice(s); return (k) => Math.floor(d() * k); };
const game = (n, o = {}, s = 1) => { const rnd = die(s), g = Q.create(n, { talk: n, ...o }, rnd); g.names = Array.from({ length: n }, (_, i) => `P${i}`); g.rnd = rnd; return g; }, run = (g, ms, auto = []) => { const { rnd } = g, ev = [], fx = []; delete g.rnd; for (let t = 0; t < ms; t += 66) { ev.push(...Q.tick(g, 66, rnd, auto)); fx.push(...g.fx); } g.rnd = rnd; return { ev, fx }; };
const begun = (n, o, s) => { const g = game(n, o, s); for (let i = 0; i < n; i++) Q.act(g, i, { a: 'in' }); run(g, 6000); for (let i = 0; i < n; i++) Q.act(g, i, { a: 'ready' }); run(g, 2000); assert.equal(g.phase, 'play'); return g; };
const goTo = (g, s, i) => { const T = Q.tower(g); T.room(i); for (let d = 1; d <= i; d++) if (!Q.isOpen(g, d)) { if (g.lk[d]) g.lk[d].done = 1; Q.openDoor(g, d, s); } const R = T.rooms[i], p = R.k === 'land' ? [R.climb[1][0], R.climb[1][2]] : foes.mid(R); Q.warp(g, s, p[0], R.y, p[1]); return R; };

test('the same number always makes the same building', () => { for (const mode of ['climb', 'short']) { const a = new Tower(77, { mode }), b = new Tower(77, { mode }); a.grow(99); b.grow(99); const plain = (T) => JSON.stringify(T.rooms.map((r) => [r.k, r.x0, r.z0, r.things, r.stores, r.spots, r.lockd, r.signs])); assert.equal(plain(a), plain(b)); assert.notEqual(plain(a), plain((() => { const c = new Tower(78, { mode }); c.grow(99); return c; })())); } });

test('every room of many buildings can be walked through, and every lock can be opened', () => {
  const seen = new Set(); let weak = 0, all = 0;
  for (let s = 1; s <= 24; s++) {
    const T = new Tower(s * 7919, { mode: s % 4 ? 'climb' : 'short' }); T.grow(99); assert.equal(T.rooms.length, T.last + 1); assert.equal(T.rooms.at(-1).k, 'roof');
    T.rooms.forEach((r, i) => {
      assert.equal(r.i, i); seen.add(r.k); if (r.k === 'land') { assert.ok(Math.abs(r.climb[9][1] - r.climb[0][1] - H) < 0.01); return; } all++; if (r.bad) weak++; assert.ok(!(r.bad >= 6), `${r.k} ${s} ${i} ${r.bad}`);
      if (r.eout) { const a = T.doors[i] ? inside(T.doors[i], r, 0.6) : null, d = T.doors[i + 1]; assert.ok(d, 'a door'); const q = inside(d, r, 0.6), f = r.nav.field(...q); if (a) assert.ok(f[r.nav.free(...a)] < FAR, `${r.k} ${s} ${i}`); }
      for (const q of T.rooms) if (q.f === r.f && q.i < r.i) assert.ok(!(q.x0 < r.x1 - 0.01 && q.x1 > r.x0 + 0.01 && q.z0 < r.z1 - 0.01 && q.z1 > r.z0 + 0.01), 'rooms stand beside each other');
      if (r.lockd) { const L = r.lockd; if (L.k === 'key') { assert.equal(T.rooms[L.at[0]].stores[L.at[1]].has, 'key'); const tags = T.rooms.flatMap((x) => x.stores.filter((q) => q.tag === i + 1)); assert.ok(tags.length > 1 && tags.length < 8 && tags.some((q) => q.has === 'key'), 'a few tags'); } if (L.k === 'fuse') for (const [a, b] of L.at) { assert.equal(T.rooms[a].stores[b].has, 'fuse'); assert.ok(a <= i && a >= i - 1); } if (L.k === 'code') { const l = T.rooms.slice(i - 3 < 0 ? 0 : i - 3, i + 1).flatMap((x) => x.signs.filter((g) => g.n === 'digit')); assert.deepEqual([0, 1, 2].map((o) => l.find((g) => g.o === o)?.d), L.code, `digits ${s} ${i}`); } if (L.k === 'valve') assert.equal(r.valves.length, 3); }
      assert.ok(r.stores.length < 64 && r.spots.length < 64);
    });
  }
  assert.ok(seen.size >= Object.keys(ROOMS).length, `${seen.size} kinds of rooms`); assert.ok(weak < all * 0.01, `${weak} of ${all}`);
});

test('feet: up the stairs, not through walls, over nothing too high', () => {
  const T = new Tower(5, {}), W = new World(); build(T, W, 0); build(T, W, 1); const R = T.rooms[4], b = body(...R.climb[0]); b.y += 0.02; let n = 1;
  for (let t = 0; t < 900 && n < 9; t++) { const p = R.climb[n], dx = p[0] - b.x, dz = p[2] - b.z, l = Math.hypot(dx, dz); if (l < 0.25) { n++; continue; } step(b, { x: dx / l, z: dz / l }, 1 / 60, W); } assert.ok(n >= 9 && Math.abs(b.y - H) < 0.06, `up at ${b.y}, corner ${n}`);
  for (let s = 0; s < 40; s++) { const r = T.rooms[s % 4], a = s * 0.7, q = foes.mid(r), o = body(q[0], r.y, q[1]); o.sp = 5.3; for (let t = 0; t < 240; t++) { step(o, { x: Math.sin(a), z: Math.cos(a), jump: t % 50 === 0 }, 1 / 60, W); assert.ok(o.x > r.x0 - 0.3 && o.x < r.x1 + 0.3 && o.z > r.z0 - 0.3 && o.z < r.z1 + 0.3, `out of ${r.k}`); } }
});

test('doors open for whoever comes near, and a locked one needs what belongs to it', () => {
  const g = begun(2), T = Q.tower(g); run(g, 4200); const d = T.doors[1], p = inside(d, T.rooms[0], 0.9); Q.warp(g, 0, p[0], 0, p[1]); run(g, 300); assert.ok(Q.isOpen(g, 1)); assert.equal(g.front, 1);
  const key = Object.entries(g.lk).find(([, l]) => l.k === 'key'); const i = Number(key[0]) - 1; goTo(g, 0, i); const q = inside(T.doors[i + 1], T.rooms[i], 0.9); Q.warp(g, 0, q[0], T.rooms[i].y, q[1]); run(g, 400); assert.ok(!Q.isOpen(g, i + 1), 'still locked'); assert.equal(Q.begin(g, 0, 'key', i + 1), false);
  const [a, n] = T.rooms[i].lockd.at, s = T.rooms[a].stores[n]; Q.warp(g, 0, s.sx, T.rooms[a].y, s.sz); assert.ok(Q.begin(g, 0, 'take', a * 64 + n)); run(g, 700); assert.equal(g.lk[i + 1].have, 1); Q.warp(g, 0, q[0], T.rooms[i].y, q[1]); assert.ok(Q.begin(g, 0, 'key', i + 1)); run(g, 800); assert.ok(Q.isOpen(g, i + 1)); assert.ok(g.pts[0] >= 20);
});

test('a phone cannot walk through a wall or run too fast', () => { const g = begun(1); run(g, 1000); const b = { ...g.b[0] }, R = Q.roomOf(g, 0); const m = (x, z) => Q.walk(g, 0, x, 0, 0, null, { z, p: 0, w: g.warp[0], k: 0 }); assert.equal(m(b.x + 0.2, b.z), true); assert.equal(m(R.x1 + 3, b.z), false); assert.equal(m(b.x + 9, b.z), false); assert.ok(Math.abs(g.b[0].x - b.x - 0.2) < 1e-9); });

test('down, helped up, and back at the stairs when nobody is left', () => {
  const g = begun(2); goTo(g, 0, 6); goTo(g, 1, 6); g.b[1].x = g.b[0].x + 0.8; g.safe = 4; Q.harm(g, 0, 150, FOE.aunty); assert.equal(g.st[0], 'down'); assert.ok(Q.begin(g, 1, 'help', 0)); run(g, 3000); assert.equal(g.st[0], ''); assert.ok(g.hp[0] >= 40); assert.equal(g.stat[1].helped, 1);
  g.hurt = [-9, -9]; Q.harm(g, 0, 150, FOE.aunty); Q.harm(g, 1, 150, FOE.aunty); run(g, 4000); assert.deepEqual(g.st, ['', '']); assert.equal(g.back, 1); assert.equal(g.at[0], 4); const h = begun(1, { one: true }); Q.harm(h, 0, 300, FOE.aunty); run(h, 4000); assert.equal(h.phase, 'end'); assert.equal(h.won, null);
});

test('hiding: out of sight for the watchman, but he pulls out whom he saw going in', () => {
  const g = begun(1, {}, 3), R = goTo(g, 0, 1); g.foes = []; g.evt = []; const q = R.spots[0]; assert.ok(q); Q.warp(g, 0, q.sx, R.y, q.sz); assert.ok(Q.begin(g, 0, 'hide', 64)); run(g, 500); assert.ok(g.sit[0]); assert.ok(!Q.begin(g, 0, 'take', 64)); Q.leave(g, 0); assert.equal(g.sit[0], null); assert.ok(Math.abs(g.b[0].x - q.sx) < 0.01);
});

test('the scooter hits whoever stands in its way, not whoever hides', () => {
  const g = begun(2, {}, 4); goTo(g, 0, 7); goTo(g, 1, 7); g.evt = [{ foe: 'rider', i: 7, j: 2, f: 1, s: 1, at: 0, wait: 0 }]; g.foes = []; g.band = null; const T = Q.tower(g), P = foes.line(g, 5, 7), p = P[Math.floor(P.length * 0.9)]; Q.warp(g, 0, p[0], T.rooms[p[2]].y, p[1]); let hit = false; const { fx } = run(g, 9000); hit = fx.some((e) => e[0] === 'hurt' && e[1] === 0 && e[2] === FOE.rider); assert.ok(fx.some((e) => e[0] === 'order'), 'a sign first'); assert.ok(hit);
});

test('wire: everybody in a few bytes, parts only when they change, a view for whoever watches', () => {
  const g = begun(3, { cpu: [[1, 1, 1, 1, 1, 1, 1, 1, 1]] }); assert.equal(g.N, 12); run(g, 5000); const a = Q.snap(g, 0), p = Buffer.from(a.p, 'base64'); assert.equal(p.length, 11 * 11); const x = ((p[1] << 8) | p[2]) / 100 - 327.68; assert.ok(Math.abs(x - g.b[p[0]].x) < 0.011); assert.ok(JSON.stringify(a).length < 1500); const v = Q.view(g, 1), w = Q.view(g, -1); assert.equal(v.you, 1); assert.equal(v.seed, g.seed); assert.equal(w.parts.bag, null); assert.ok(JSON.stringify(v).length < 9000); assert.ok(JSON.parse(JSON.stringify(g)).door);
});

test('a match that was saved goes on after a restart', () => { const g = begun(2, {}, 9); goTo(g, 0, 8); run(g, 2000); const rnd = g.rnd; delete g.rnd; const h = JSON.parse(JSON.stringify(g)); h.rnd = rnd; run(h, 3000); assert.equal(h.phase, 'play'); assert.equal(h.front, 8); assert.ok(Q.isOpen(h, 6)); assert.equal(Q.roomOf(h, 8).k, Q.roomOf(g, 8).k); });

const whole = (n, mode, lvl, s) => { const g = game(1, { cpu: [Array(n - 1).fill(lvl)], ...Q.modes[mode].opts }, s), rnd = g.rnd; delete g.rnd; for (let i = 0; i < 60000 && !g.over; i++) { Q.tick(g, 66, rnd, [0]); if (i % 7 === 0) { Q.snap(g, 0); advice(g, 0); } } return g; };
test('computer players climb the whole building, in every mode', () => {
  let out = 0; for (const s of [11, 12, 13]) { const g = whole(4, 'classic', 2, s); assert.ok(g.over); if (g.won) out++; assert.ok(g.front > 10, `doors ${g.front}`); assert.equal(Q.result(g).flat().length, 1); } assert.ok(out >= 2, `${out} of 3 got out`);
  const a = whole(12, 'short', 1, 21); assert.ok(a.over); const h = whole(8, 'hunt', 2, 31); assert.ok(h.over && ['zombies', 'humans'].includes(h.won)); const e = whole(3, 'endless', 2, 41); assert.ok(e.over && e.front > 10); assert.equal(Q.lasted(e), e.front);
});
test('everything has a name and a size', () => { for (const k of Object.keys(KIND)) assert.ok(KIND[k].w > 0 && KIND[k].h > 0, k); for (const m of Object.values(Q.modes)) assert.ok(m.name && m.about); });
