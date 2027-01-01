// No Respawn: the city, the shared physics, what a phone may not do, rounds, cards, storm, whole matches, and two people on a real server.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import * as R from '../server/games/respawn.js';
import * as nav from '../server/games/respawnnav.js';
import { World, body, step, eye, tall, way, meets, barrier, stormAt, arm, health, uses, GUNS, TOOLS, CARDS, RUN, LASTS } from '../public/js/respawn/play.js';
import { PLACES, STARTS, S, HALF, M, use } from '../public/js/respawn/map.js';
import { WHERE, ABOUT, headline, why, score, now } from '../public/js/respawn/text.js';
import { unpack } from '../public/js/respawn/unpack.js';
import { BEDS, row } from '../public/js/respawn/around.js';

const rng = (a) => (n) => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
const match = (n = 2, mode = 'classic', opts = {}, seed = 1) => { const rnd = rng(seed), g = R.create(n, { ...R.modes[mode].opts, talk: 6, map: 1, ...opts }, rnd); g.names = ['Meher', 'Zoya', 'Kabir', 'Arjun'].slice(0, n); const auto = []; return { g, rnd, auto, tick: (k = 1) => { for (; k > 0; k--) R.tick(g, 50, rnd, auto); }, till: (p) => { for (let i = 0; i < 9000 && g.phase !== p && !g.over; i++) R.tick(g, 50, rnd, auto); assert.equal(g.phase, p); } }; };
// Everybody stands still on the open square, people on one side and their opponents on the other.
const field = (x, gap = 8) => { const { g } = x; x.till('play'); g.auto.fill(false); g.storm = [[0, 0, 62, 300], [999, 0, 62, 300]]; const at = [0, 0]; for (const i of R.all(g)) { const t = g.team[i] === g.team[0] ? 0 : 1; Object.assign(g.b[i], body(22 + at[t]++ * 1.4, 0, t ? 50 + gap : 50)); g.hist[i] = []; g.hp[i] = 100; g.st[i] = 0; } x.tick(2); return g; };
const say = (g, s, m = {}) => { const b = g.b[s]; return R.walk(g, s, m.x ?? b.x, m.y ?? b.y, m.d ?? 0, true, { r: g.r, w: g.warp[s], p: 0, z: m.z ?? b.z, ...m }); };
const aim = (g, s, j, up = 1.1) => { const a = g.b[s], b = g.b[j], y = eye(a), l = Math.hypot(b.x - a.x, b.y + up - y, b.z - a.z); return [Math.round(g.q * 1000), Math.atan2(b.x - a.x, b.z - a.z), Math.asin((b.y + up - y) / l)]; };
const foe = (g, s = 0) => R.all(g).find((i) => R.foes(g, s, i)), mate = (g, s = 0) => R.all(g).find((i) => i !== s && !R.foes(g, s, i));

test('every place has words, and ground under everybody at the start', () => {
  const w = new World(); use('park'); const names = PLACES.map((p) => p.k); use('city'); assert.deepEqual(Object.keys(WHERE).sort(), [...PLACES.map((p) => p.k), 'city', ...names, 'park'].sort()); assert.deepEqual(Object.keys(ABOUT).sort(), Object.keys(WHERE).sort());
  for (const [x, z, y = 0] of STARTS) { const f = w.floor(x, y + 0.6, z); assert.ok(f && Math.abs(f.y - y) < 0.7, `nothing under ${x} ${y} ${z}`); }
  for (const mode of ['classic', 'last', 'squads', 'duel']) for (let seed = 1; seed < 8; seed++) { const x = match(3, mode, { talk: 12 }, seed); x.till('ready'); const on = R.all(x.g).filter((i) => x.g.st[i] === 0); for (const i of on) { const b = x.g.b[i]; assert.ok(w.fits(b.x, b.y + 0.02, b.z, 0.05), `${mode}, ${x.g.place}: somebody stands in a wall at ${[b.x, b.y, b.z]}`); } assert.ok(on.length === (mode === 'duel' ? 2 : 12)); }
});

test('the net for the computer players joins the whole city', () => {
  nav.build(); assert.ok(nav.count > 100000); const r = rng(7), one = () => { const i = r(nav.count); return i; };
  for (let k = 0; k < 40; k++) { const a = one(), b = one(); if (Math.abs(nav.X[a]) > HALF || Math.abs(nav.X[b]) > HALF) continue; assert.ok(nav.path(a, b), `no way from ${nav.X[a]} ${nav.Y[a]} ${nav.Z[a]} to ${nav.X[b]} ${nav.Y[b]} ${nav.Z[b]}`); }
});

test('running, jumping, sliding, climbing and the hook feel the same at any speed of the phone', () => {
  const w = new World(), run = (fps, s, go, b) => { let top = b.y; const seen = new Set(); for (let t = 0; t < s - 1e-6; t += 1 / fps) { const e = step(b, go(t), 1 / fps, w); if (e) seen.add(e); top = Math.max(top, b.y); } return { b, top, seen }; }, open = () => body(-3, 0, 52);
  const a = run(60, 1, () => ({ x: 1, z: 0 }), open()).b, c = run(20, 1, () => ({ x: 1, z: 0 }), open()).b; assert.ok(a.x + 3 > RUN * 0.8 && a.x + 3 < RUN * 1.05, `${a.x}`); assert.ok(Math.abs(a.x - c.x) < 0.45, `${a.x} ${c.x}`);
  for (const fps of [20, 60]) { const j = run(fps, 1.4, (t) => ({ x: 0, z: 0, jump: t === 0 }), open()); assert.ok(j.top > 1.1 && j.top < 1.7, `jump ${j.top}`); assert.equal(j.b.on, 1); }
  const s = run(60, 1.2, (t) => ({ x: 1, z: 0, duck: t > 0.5 }), open()); assert.ok(s.seen.has('slide')); assert.ok(s.b.x > a.x + 1, 'sliding is faster');
  const box = S.find((q) => q.k === 'b' && !q.ghost && !q.a && q.y0 < 0.05 && q.y1 > 1 && q.y1 < 1.4 && q.x1 - q.x0 > 0.9 && q.x1 - q.x0 < 3 && w.fits(q.x0 - 1.4, 0.05, (q.z0 + q.z1) / 2) && w.floor(q.x0 - 1.4, 0.6, (q.z0 + q.z1) / 2)?.y === 0); assert.ok(box, 'a crate to climb on'); const up = run(60, 1.6, (t) => ({ x: t < 0.85 ? 1 : 0, z: 0, jump: t > 0.05 && t < 0.1 }), body(box.x0 - 1.4, 0, (box.z0 + box.z1) / 2)); assert.ok(up.top >= box.y1 - 0.05, `top ${up.top} of ${box.y1}`);
  const h = body(22.9, 0, 60); h.hook = { x: 22.9, y: 5.15, z: 81.1, t: 1.5 }; const k = run(60, 2.2, () => ({ x: 0, z: 1 }), h); assert.ok(k.b.y > 3.5 && k.b.z > 78, `the hook ended at ${k.b.x} ${k.b.y} ${k.b.z}`);
});

test('nobody runs or falls through a wall', () => {
  const w = new World(), r = rng(3); for (let k = 0; k < 4000; k++) { const i = r(nav.count), a = r(628) / 100, b = body(nav.X[i], nav.Y[i], nav.Z[i]); const fps = k % 2 ? 60 : 25; for (let t = 0; t < 3; t += 1 / fps) step(b, { x: Math.sin(a), z: Math.cos(a), jump: r(12) === 0, duck: r(20) === 0 }, 1 / fps, w); assert.ok(Math.abs(b.x) < HALF + 1 && Math.abs(b.z) < HALF + 1 && b.y > -13, `left the city at ${b.x} ${b.y} ${b.z}`); assert.ok(w.fits(b.x, b.y + 0.05, b.z, 0.12, tall(b) - 0.1), `stuck in something at ${b.x} ${b.y} ${b.z}`); }
});

test('a phone cannot run too fast, fly, walk through walls or send nonsense', () => {
  const x = match(); x.till('ready'); const { g } = x, b0 = { ...g.b[0] }; say(g, 0, { x: b0.x + 1 }); assert.equal(g.b[0].x, b0.x, 'nobody moves before the start'); field(x);
  const b = g.b[0], x0 = b.x; assert.equal(say(g, 0, { x: x0 - 0.3 }), true); assert.ok(Math.abs(b.x - x0 + 0.3) < 1e-9); assert.equal(say(g, 0, { x: x0 - 30 }), false, 'too far'); assert.equal(say(g, 0, { y: 9 }), false, 'too high');
  for (const v of [NaN, Infinity, undefined, 'a', null]) { assert.equal(R.walk(g, 0, v, 0, 0, true, { r: g.r, w: g.warp[0], p: 0, z: 0 }), false); assert.equal(R.walk(g, 0, 0, 0, 0, true, { r: g.r, w: g.warp[0], p: v, z: 0 }), false); }
  assert.equal(say(g, 0, { x: 0, w: g.warp[0] - 1 }), true, 'an old message is only ignored'); assert.ok(Math.abs(b.x - x0) < 1); assert.equal(R.walk(g, 0, 0, 0, 0, true, { r: g.r + 1 }), true);
  let gone = 0; for (let i = 0; i < 60; i++) { x.tick(); const q = b.z; if (say(g, 0, { z: q - 0.9 })) gone += 0.9; } assert.ok(gone < 3 * RUN * 1.6 + 6, `${gone} m in 3 seconds`);
  const w = new World(); nav.build(); let wall = null; for (let i = 5; i < nav.count && !wall; i += 37) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = [nav.X[i], nav.Y[i], nav.Z[i]], h = w.ray(p[0], p[1] + 1, p[2], dx, 0, dz, 1.4), q = h && [p[0] + dx * (h.t + 0.9), p[1], p[2] + dz * (h.t + 0.9)]; if (h && w.fits(q[0], q[1] + 0.05, q[2]) && !w.open([p[0], p[1] + 1, p[2]], [q[0], q[1] + 1, q[2]]) && !w.open([p[0], p[1] + 1.6, p[2]], [q[0], q[1] + 1.6, q[2]])) wall = [p, q]; }
  assert.ok(wall, 'a wall with room on both sides'); Object.assign(b, { x: wall[0][0], y: wall[0][1], z: wall[0][2] }); g.room[0] = 5; assert.equal(say(g, 0, { x: wall[1][0], z: wall[1][2] }), false, 'through a wall');
  for (const m of [{}, { a: 'x' }, { a: 'gun', c: 99 }, { a: 'gun', c: '1' }, { a: 'card', c: 7 }, { a: 'tool', c: -1 }]) assert.doesNotThrow(() => R.act(g, 0, m));
  for (const f of [[], [[]], [[1, 2]], [['a', 'b', 'c', 1, 1, 1]], [[0, 0, 0, 99, 0, 1]], [[0, 0, 0, -5, 0, 1]], 'x', [null]]) assert.doesNotThrow(() => say(g, 0, { f })); for (const u of [[], ['a'], [0, 0, 0], [NaN, 1]]) assert.doesNotThrow(() => say(g, 0, { u }));
});

test('a shot counts when it can hit: not through walls, not mates, not faster than the weapon', () => {
  const x = match(2); const g = field(x), j = foe(g), m = mate(g); g.gun[0] = 0; const hit = (i, n = 1, head = 0, up) => { const f = aim(g, 0, i, up); return say(g, 0, { f: Array.from({ length: n }, () => [...f, i, head, 1]) }); };
  hit(j); assert.equal(g.hp[j], 100 - GUNS[0].dmg); x.tick(6); hit(j, 1, 1); assert.ok(Math.abs(g.hp[j] - (100 - GUNS[0].dmg * (1 + GUNS[0].head))) < 1e-9, 'a hit on the head'); hit(m); assert.equal(g.hp[m], 100, 'mates are safe');
  g.hp[j] = 100; g.heat[0] = 3; g.mag[0] = 28; hit(j, 6); assert.ok(g.hp[j] >= 100 - 3 * GUNS[0].dmg - 1e-9, 'six shots at once are three'); x.tick(20); g.hp[j] = 100; const f = aim(g, 0, j); say(g, 0, { f: [[f[0], f[1] + 1.2, f[2], j, 0, 1]] }); assert.equal(g.hp[j], 100, 'looked somewhere else');
  x.tick(20); g.hp[j] = 100; const a = g.b[0], b = g.b[j]; g.walls.push(barrier((a.x + b.x) / 2, 0, (a.z + b.z) / 2, Math.atan2(b.x - a.x, b.z - a.z), 77)); g.b[j].low = 1; g.hist[j] = []; hit(j, 1, 0, 0.6); assert.equal(g.hp[j], 100, 'behind the shield'); const hp = g.walls[0].hp; say(g, 0, { f: [[...aim(g, 0, j), -77, 0, 1]] }); assert.ok(g.walls[0].hp < hp, 'the shield takes it');
  g.walls = []; g.mag[0] = 0; hit(j); assert.equal(g.hp[j], 100, 'an empty weapon'); say(g, 0, { l: 1 }); x.tick(45); assert.equal(g.mag[0], arm(0, g.cards[0]).mag);
});

test('down, picked up, out: one life a round', () => {
  const x = match(2, 'classic', { talk: 6 }), g = field(x), j = foe(g), m = mate(g); R.harm(g, m, 500, j, { gun: 0 }); assert.equal(g.st[m], 1, 'down, not out'); Object.assign(g.b[0], { x: g.b[m].x + 1, z: g.b[m].z }); g.hist[0] = [];
  for (let i = 0; i < 90 && g.st[m] === 1; i++) { say(g, 0, { h: m }); x.tick(); } assert.equal(g.st[m], 0, 'a mate picks up'); assert.equal(g.stat[0].up, 1); assert.ok(g.hp[m] > 0);
  R.harm(g, m, 500, j); assert.equal(g.st[m], 1); x.tick(20 * (LASTS - 2)); assert.equal(g.st[m], 1, 'a minute to be picked up'); x.tick(20 * 3); assert.equal(g.st[m], 2, 'nobody came'); assert.equal(g.phase, 'play'); for (const i of R.all(g).filter((q) => g.team[q] === g.team[0])) { R.harm(g, i, 500, j); R.harm(g, i, 500, j); } x.tick(); assert.equal(g.phase, 'after'); assert.equal(g.score[g.team[j]], 1); assert.ok(g.stat[j].out >= 2); assert.equal(g.log.length, 1); assert.equal(g.log[0][1], g.team[j]);
  x.till('ready'); assert.ok(R.all(g).every((i) => g.st[i] === 0), 'everybody is back in the next round');
});

test('whoever goes down is not finished at once', () => {
  const x = match(2, 'classic', { talk: 6 }), g = field(x), j = foe(g), m = mate(g), left = () => g.life[m] - g.q; R.harm(g, m, 500, j, { gun: 0 }); assert.equal(g.st[m], 1); R.harm(g, m, 900, j, { gun: 0 }); assert.equal(g.st[m], 1, 'the rest of the burst does nothing'); assert.ok(left() > LASTS - 0.1);
  x.tick(60); R.harm(g, m, 100, j, { gun: 0 }); assert.equal(g.st[m], 1); assert.ok(left() < LASTS - 20 && left() > LASTS - 26, `${left()}`); R.harm(g, m, 250, j, { gun: 0 }); assert.equal(g.st[m], 2, 'but it can be done');
  const y = match(2, 'classic', { talk: 6 }), f = field(y), a = foe(f), b = mate(f); R.harm(f, b, 500, a); f.storm = [[0, 60, 60, 5], [999, 60, 60, 5]]; y.tick(200); assert.equal(f.st[b], 1); const l = f.life[b] - f.q; assert.ok(l > LASTS - 15 && l < LASTS - 10, `in the storm the time runs a little faster: ${l}`);
});

test('computer players leave people on the ground alone, the good ones for a while', () => {
  for (const [lvl, wait, end] of [[0, 30, 1], [1, 30, 1], [2, 12, 2], [3, 12, 2]]) { const x = match(2, 'classic', { talk: 4 }), g = field(x, 9), m = mate(g), bots = R.all(g).filter((i) => R.foes(g, 0, i)); g.lvl = g.team.map(() => lvl); Object.assign(g.b[0], { x: 150, z: 160 }); /* the only mate is far away */ x.auto.push(...bots.filter((i) => i < g.n)); R.harm(g, m, 500, bots[0]); assert.equal(g.st[m], 1); x.tick();
    for (const i of bots) { g.auto[i] = true; g.mind[i] = {}; } const left = () => g.life[m] - g.q; let hit = 0; for (let t = 0; t < 20 * wait; t++) { for (const i of bots) { Object.assign(g.b[i], { x: g.b[m].x + (i - bots[0]) * 2 - 1, z: g.b[m].z + 9 }); g.yaw[i] = Math.PI; } x.tick(); hit += g.fx.filter((e) => e[0] === 'h' && e[2] === m).length; } assert.equal(hit, 0, `level ${lvl}: no shot in ${wait} seconds`); assert.equal(g.st[m], 1); assert.ok(left() > LASTS - wait - 1);
    if (end === 2) { for (let t = 0; t < 20 * 20 && g.st[m] === 1; t++) { for (const i of bots) { Object.assign(g.b[i], { x: g.b[m].x + (i - bots[0]) * 2 - 1, z: g.b[m].z + 9 }); g.yaw[i] = Math.PI; } x.tick(); } assert.equal(g.st[m], 2, `level ${lvl} shoots again after a while`); } }
});

test('tools: each one does its thing and then has to wait', () => {
  const x = match(2), g = field(x), j = foe(g), tool = (k) => { g.tool[0] = TOOLS.findIndex((t) => t.k === k); g.uses[0] = uses(g.tool[0], g.cards[0]).n; g.wait[0] = 0; }, [, yaw] = aim(g, 0, j);
  tool('frag'); say(g, 0, { u: [yaw, 0.1] }); assert.equal(g.shells.length, 1); say(g, 0, { u: [yaw, 0.1] }); assert.equal(g.shells.length, 1, 'not again at once'); Object.assign(g.shells[0], { x: g.b[j].x, y: 0.4, z: g.b[j].z, vx: 0, vy: 0, vz: 0 }); x.tick(50); assert.equal(g.shells.length, 0); assert.ok(R.all(g).some((i) => R.foes(g, 0, i) && g.hp[i] < 100), 'it bursts');
  tool('smoke'); say(g, 0, { u: [yaw, 0.1] }); x.tick(60); assert.equal(g.smoke.length, 1); assert.equal(R.world(g).open([g.smoke[0].x - 5, 1.5, g.smoke[0].z], [g.smoke[0].x + 5, 1.5, g.smoke[0].z], true), false, 'nobody sees through'); x.tick(200); assert.equal(g.smoke.length, 0);
  tool('med'); g.hp[0] = 20; say(g, 0, { u: [0, 0] }); x.tick(50); assert.ok(g.hp[0] > 85, `${g.hp[0]}`); tool('wall'); say(g, 0, { u: [yaw, 0] }); assert.equal(g.walls.length, 1); tool('scout'); say(g, 0, { u: [0, 0] }); assert.ok(g.fxq.some((e) => e[0] === 'scout' && e[2].includes(j)));
  tool('hook'); const b = g.b[0]; assert.equal(R.use(g, 0, [0, 0, b.x, 4, b.z + 60]), false, 'too far away'); assert.equal(R.use(g, 0, [0, 0, b.x, 5, b.z + 20]), true); tool('dash'); const free = g.room[0]; say(g, 0, { u: [0, 0] }); assert.ok(g.room[0] > free);
});

test('cards: three to choose from, four for those who lost, and they work', () => {
  const x = match(2), g = field(x), j = foe(g); for (const i of R.all(g)) if (g.team[i] === g.team[j]) { R.harm(g, i, 900, 0); R.harm(g, i, 900, 0); } x.tick(); x.till('pick'); assert.equal(g.offer[0].length, 3); assert.equal(g.offer[1 === j ? 1 : j].length, 4); assert.equal(R.view(g, 0).offer.length, 3); assert.equal(R.view(g, -1).offer, null);
  const k = g.offer[0][1]; R.act(g, 0, { a: 'card', c: 1 }); assert.deepEqual(g.cards[0], [k]); R.act(g, 0, { a: 'card', c: 0 }); assert.equal(g.cards[0].length, 1, 'only one'); R.act(g, 0, { a: 'gun', c: 3 }); assert.equal(g.gun[0], 3); x.till('ready'); assert.ok(R.all(g).every((i) => g.cards[i].length === 1), 'whoever does not choose gets one');
  assert.ok(health(['thick']) > health([])); assert.ok(arm(0, ['big']).mag > GUNS[0].mag); assert.ok(arm(0, ['quick']).load < GUNS[0].load); assert.equal(new Set(CARDS.map((c) => c.k)).size, CARDS.length);
  const p = match(2, 'classic', { plain: true }), h = field(p); for (const i of R.all(h)) if (R.foes(h, 0, i)) { R.harm(h, i, 900, 0); R.harm(h, i, 900, 0); } p.tick(); p.till('pick'); assert.equal(h.offer[0], null); const s = match(2, 'classic', { same: true }); s.till('pick'); assert.equal(new Set(s.g.gun).size, 1); R.act(s.g, 0, { a: 'gun', c: (s.g.gun[0] + 1) % 8 }); assert.equal(new Set(s.g.gun).size, 1);
});

test('the supply crate comes down under the open sky, about as far from one team as from the other', () => {
  const w = new World(), len = (p) => p.reduce((l, n, k) => l + (k ? Math.hypot(nav.X[n] - nav.X[p[k - 1]], nav.Z[n] - nav.Z[p[k - 1]]) : 0), 0); let odd = 0;
  for (const [i, p] of PLACES.entries()) { const x = match(2, 'classic', {}, 40 + i), { g } = x; g.places = g.places.map(() => p.k); x.till('ready'); assert.equal(g.box.length, 1, p.k); const [q] = g.box, n = nav.node(q.x, q.y, q.z), way = [p.a, p.b].map((e) => len(nav.path(nav.node(e[0], e[2] || 0, e[1]), n))); assert.ok(Math.hypot(nav.X[n] - q.x, nav.Y[n] - q.y, nav.Z[n] - q.z) < 0.1, `${p.k}: somebody can get there`); assert.equal(w.ray(q.x, q.y + 0.3, q.z, 0, 1, 0, 40), null, `${p.k}: open sky`); assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < p.r, `${p.k}: in the middle of things`); if (Math.abs(way[0] - way[1]) > 16) odd++; } assert.ok(odd <= 3, `${odd} places where one team has it much closer`);
  assert.equal(match(2, 'duel').g.box.length, 0); const d = match(2, 'duel'); d.till('play'); assert.equal(d.g.box.length, 0, 'one against one is decided without it'); const l = match(2, 'last', { talk: 12 }); l.till('play'); assert.equal(l.g.box.length, 2); for (const q of l.g.box) { const [X, Z, r] = stormAt(l.g.storm, q.at + 20); assert.ok(Math.hypot(q.x - X, q.z - Z) < r, 'the storm is not there yet'); }
});

test('whoever reaches the supply crate first has more health, a full magazine and the tool back', () => {
  const x = match(2), g = field(x), m = mate(g), j = foe(g); g.box = [{ n: 0, at: g.q + R.FALL + 0.5, x: g.b[0].x, y: 0, z: g.b[0].z - 6, up: false, got: -1 }]; const [q] = g.box; x.tick(); assert.deepEqual(R.view(g, 0).box, [], 'nobody knows of it before it can be seen'); x.tick(12); assert.deepEqual(R.view(g, 0).box, [[0, q.at, q.x, 0, q.z, -1]]);
  Object.assign(g.b[0], { x: q.x, z: q.z }); g.hp[0] = 30; g.hurt[0] = g.q; g.mag[0] = 2; g.uses[0] = 0; g.wait[0] = g.q + 20; x.tick(60); assert.equal(q.got, -1, 'still in the air'); g.st[j] = 1; g.life[j] = g.q + 99; Object.assign(g.b[j], { x: q.x, z: q.z }); while (g.q < q.at) { g.hurt[0] = g.q; x.tick(); } assert.equal(q.got, 0, 'not for somebody on the ground');
  assert.equal(g.hp[0], health(g.cards[0]) + 50); assert.equal(g.mag[0], arm(g.gun[0], g.cards[0]).mag); assert.equal(g.uses[0], uses(g.tool[0], g.cards[0]).n); assert.ok(g.wait[0] <= g.q); assert.ok([...g.fx, ...g.fxq].some((e) => e[0] === 'got' && e[1] === 0)); assert.equal(R.view(g, 0).box[0][5], 0);
  Object.assign(g.b[m], { x: q.x, z: q.z }); x.tick(4); assert.equal(g.hp[m], 100, 'once and no more'); assert.ok(g.hp[0] > 140, 'it stays on top');
});

test('computer players forget the round before: nobody runs to where somebody was then', () => {
  const x = match(1, 'classic', { talk: 10 }), { g } = x; g.places = g.places.map((_, i) => (i % 2 ? 'station' : 'fort')); x.till('play'); const r = g.r; x.tick(200); assert.ok(Object.values(g.know).some((k) => Object.keys(k).length), 'they tell each other whom they see'); for (const k of Object.values(g.know)) for (const j in k) k[j].at = 70; // as if the round had been a long one
  for (const i of g.team.keys()) if (g.team[i] === 1) g.st[i] = 2; x.till('pick'); x.till('play'); assert.equal(g.r, r + 1); const p = PLACES.find((o) => o.k === g.place);
  for (let k = 0; k < 100; k++) { x.tick(); for (const i of g.team.keys()) { const m = g.mind[i]; if (i && m.path) assert.ok(Math.hypot(nav.X[m.goal] - p.x, nav.Z[m.goal] - p.z) < p.r * 1.7, `goes to ${nav.X[m.goal]}, ${nav.Z[m.goal]} because of ${m.why}`); } }
});

test('a match from before an update goes on to its end', () => {
  for (const mode of ['last', 'squads', 'classic']) for (const phase of ['board', 'play']) { const x = match(1, mode, { talk: 12 }, 3), { g } = x; x.auto.push(0); x.till(phase); x.tick(20); const old = JSON.parse(JSON.stringify(g)); for (const k of ['been', 'zone', 'box', 'in', 'know', 'loose']) delete old[k]; const rnd = rng(5); assert.equal(R.view(old, 0).phase, phase); R.snap(old, 0);
    for (let t = 0; t < 30000 && !old.over; t++) R.tick(old, 50, rnd, [0]); assert.ok(old.over, `${mode}, begun in ${phase}`); }
});

test('the storm closes and hurts everybody outside', () => {
  for (const mode of ['classic', 'last', 'duel']) { const x = match(2, mode, { talk: 12 }); x.till('play'); const l = x.g.storm; assert.equal(l.at(-1)[3], 0, 'at the end nothing is safe'); for (let i = 1; i < l.length; i++) { assert.ok(l[i][0] > l[i - 1][0]); assert.ok(l[i][3] <= l[i - 1][3]); assert.ok(Math.hypot(l[i][1] - l[i - 1][1], l[i][2] - l[i - 1][2]) <= l[i - 1][3] + 0.01, 'the next circle lies in the last one'); } }
  const x = match(2), g = field(x); g.storm = [[0, 60, 60, 5], [999, 60, 60, 5]]; const a = g.hp[0]; x.tick(80); assert.ok(g.hp[0] < a - 6 && g.hp[0] > a - 10, `${g.hp[0]}`); assert.deepEqual(stormAt([[0, 0, 0, 10], [10, 10, 0, 0]], 5), [5, 0, 5]);
});

test('whoever runs when the storm comes gets out alive', () => {
  nav.build(); let all = 0, live = 0, hurt = 0; for (const [mode, talk] of [['classic', 10], ['last', 12], ['squads', 12]]) for (let s = 0; s < 6; s++) { const x = match(2, mode, { talk }, 70 + s), l = (x.till('play'), x.g.storm), rnd = rng(900 + s), part = () => rnd(1e4) / 1e4; let before = 0;
    for (let i = 0; i + 1 < l.length; i++) { const [t0, x0, z0, r0] = l[i], [t1, x1, z1, r1] = l[i + 1]; if (r1 > r0 - 0.01) continue; const k = R.bite(l, t0 + 0.1); assert.ok(k >= before && k <= 6, `${k} a second`); before = k; if (r1 < 1) continue;
      for (let n = 0; n < 5; n++) { const a = part() * Math.PI * 2, d = Math.sqrt(part()) * r0, px = x0 + Math.cos(a) * d, pz = z0 + Math.sin(a) * d, away = Math.hypot(px - x1, pz - z1); if (away < r1 + 1 || Math.abs(px) > 170 || Math.abs(pz) > 170) continue; const from = nav.node(px, 0, pz, 3), to = nav.around(x1 + ((px - x1) / away) * r1 * 0.75, z1 + ((pz - z1) / away) * r1 * 0.75, Math.max(3, r1 * 0.24), part); if (from < 0 || to < 0) continue; const way = nav.path(from, to); if (!way) continue;
        let q = t0; while (q < t1) { const [X, Z, r] = stormAt(l, q); if (Math.hypot(px - X, pz - Z) > r) break; q += 0.1; } let hp = 100, at = 0, u = [nav.X[from], nav.Z[from]], out = false; for (let t = 0; t < 90 && hp > 0; t += 0.05) { const [X, Z, r] = stormAt(l, q + t), o = Math.hypot(u[0] - X, u[1] - Z) > r; if (o) hp -= R.bite(l, q + t) * 0.05; else if (t > 0.3) { out = true; break; } if (t > 1.5) for (let w = RUN * 0.9 * 0.05; w > 0 && at + 1 < way.length;) { const b = way[at + 1], dx = nav.X[b] - u[0], dz = nav.Z[b] - u[1], L = Math.hypot(dx, dz); if (L <= w) { u = [nav.X[b], nav.Z[b]]; at++; w -= L; } else { u = [u[0] + (dx / L) * w, u[1] + (dz / L) * w]; w = 0; } } }
        all++; if (out) { live++; hurt += 100 - hp; } } } }
  assert.ok(all > 100 && live / all > 0.97, `${live} of ${all}`); assert.ok(hurt / live < 15, `${(hurt / live).toFixed(1)} health lost`);
});

test('the phones are not told what others may choose or how hurt an opponent is', () => {
  const x = match(2), g = field(x), j = foe(g); R.harm(g, j, 37, 0); const p = R.snap(g, 0).p, k = p.findIndex((v, i) => i % 8 === 0 && v === j); assert.equal(p.length % 8, 0); assert.equal(p[k + 7], -1); const v = JSON.stringify(R.view(g, 0)); for (const w of ['"mind"', '"skill"', '"seed"', '"hist"', '"offer":[[']) assert.ok(!v.includes(w), w); assert.ok(JSON.stringify(R.snap(g, 0)).length < 900);
});

test('duel: the winner stays, the loser goes to the end of the line', () => {
  const x = match(3, 'duel', { talk: 2 }), { g } = x; assert.equal(g.N, 3); x.till('play'); g.auto.fill(false); const [a, b] = g.pair, c = R.all(g).find((i) => i !== a && i !== b); assert.equal(g.st[c], 2); R.harm(g, b, 900, a); x.tick(); assert.equal(g.score[g.team[a]], 1); x.till('ready'); assert.deepEqual([...g.pair].sort(), [a, c].sort());
});

for (const [mode, m] of Object.entries(R.modes)) test(`computers finish a whole match, also after it was saved: ${m.name}`, { concurrency: true }, () => {
  for (const [n, talk] of mode === 'classic' || mode === 'last' ? [[4, 10], [3, 6]] : [[2, 4], [5, 12]]) {
    const rnd = rng(n * 77 + talk), auto = Array.from({ length: n }, (_, s) => s); let g = R.create(n, { ...m.opts, talk, ...(n % 2 ? {} : { map: 1 }) }, rnd); g.names = auto.map((s) => `Player${s}`); let step50 = 0;
    for (; step50 < 48000 && !g.over; step50++) { R.tick(g, 50, rnd, auto); if (step50 % 1900 === 900) g = JSON.parse(JSON.stringify(g)); if (step50 % 80 === 0) for (const b of g.b) assert.ok([b.x, b.y, b.z].every(Number.isFinite), 'a place that is no number'); }
    assert.ok(g.over, `${mode} with ${n}`); const min = g.now / 60000; assert.ok(min > (mode === 'duel' ? 1.5 : 2.2) && min < 26, `${min.toFixed(1)} minutes`); assert.ok(g.winner != null && g.log.length === g.r + 1); assert.deepEqual(R.result(g).flat().sort((a, b) => a - b), auto);
    for (const you of [-1, ...auto]) { const v = R.view(g, you); for (const t of [headline(v), why(v), now(v), ...auto.map((s) => score(v, s))]) assert.ok(t && !/undefined|null|NaN/.test(t), t); }
  }
});

for (const [map, times, least, most] of [['city', ['golden', 'dusk', 'night'], [8e5, 6e5], 3.4e6], ['park', ['neon'], [1e5, 6e4], 1.6e6]]) test(`the ${map} on the phone: seventeen parts, and light for every part at every time of day`, () => {
  const dir = new URL(`../public/img/respawn/${map === 'city' ? '' : 'park/'}`, import.meta.url), head = JSON.parse(fs.readFileSync(new URL('city.json', dir))), size = (f) => { const b = fs.readFileSync(new URL(f, dir)); assert.equal(b.toString('latin1', 8, 15), 'WEBPVP8', f); return b.toString('latin1', 12, 16) === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383]; }; let points = 0, faces = 0, all = 0;
  for (let k = 0; k < 17; k++) {
    const raw = fs.readFileSync(new URL(`city-${k}.bin.br`, dir)), b = zlib.brotliDecompressSync(raw), { chunks, leaf } = unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); all += raw.length; assert.ok(chunks.length > 5 && leaf.P.length === leaf.n * 16);
    for (const c of chunks) { const n = c.place.length / 4, [a, x, y, z] = c.ends; assert.ok(a >= 0 && a <= x && x <= y && y <= z && z === c.index.length && z % 3 === 0 && n <= 65535, `part ${k}`); let top = 0, layer = 0; for (const i of c.index) top = Math.max(top, i); for (let i = 3; i < c.place.length; i += 4) layer = Math.max(layer, c.place[i]); assert.ok(top === n - 1 && layer < head.layers.length, `part ${k}: a point that is not there`); points += n; faces += z / 3; }
    for (const t of times) assert.deepEqual(size(`light-${t}-${k}.webp`), [2048, head.high[k]], `light of part ${k}, ${t}`);
  }
  for (const t of times) assert.deepEqual(size(`far-${t}.webp`), [2048, head.far], t); assert.ok(points > least[0] && faces > least[1], `${points} points, ${faces} faces`); assert.ok(all < most, `${all} bytes for all shapes`);
});

for (const map of ['city', 'park']) test(`the list of what can be seen from where: the ground under everybody is always on it, and much of the ${map} is not`, () => {
  use(map); const dir = new URL(`../public/img/respawn/${map === 'city' ? '' : 'park/'}`, import.meta.url), { see } = JSON.parse(fs.readFileSync(new URL('city.json', dir))), b = zlib.brotliDecompressSync(fs.readFileSync(new URL('seen.bin.br', dir))), n = (HALF * 2) / see.cell, all = n * n * (see.levels.length + 1), rows = new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + all * 2)); let known = 0, most = 0; for (const k of rows) { if (k) known++; most = Math.max(most, k); }
  assert.equal(b.length, all * 2 + most * see.size); assert.equal(known, most, 'a list of its own for every square'); let seen = 0, looked = 0; const boxes = []; for (let k = 0; k < 17; k++) { const c = zlib.brotliDecompressSync(fs.readFileSync(new URL(`city-${k}.bin.br`, dir))), { chunks } = unpack(c.buffer.slice(c.byteOffset, c.byteOffset + c.byteLength)); assert.equal(boxes.length, see.first[k], `part ${k}`); for (const x of chunks) boxes.push(x.box); } assert.equal(boxes.length, see.trees[0]);
  for (const s of [...STARTS, ...PLACES.flatMap((p) => [p.a, p.b])]) { const [x, z, y = 0] = s, e = y + 1.5; let l = 0; while (l < see.levels.length && e > see.levels[l]) l++; const k = rows[(l * n + Math.floor((z + HALF) / see.cell)) * n + Math.floor((x + HALF) / see.cell)]; assert.ok(k, `nothing known at ${s}`); const on = (i) => (b[all * 2 + (k - 1) * see.size + (i >> 3)] >> (i & 7)) & 1; looked++; for (let i = 0; i < boxes.length; i++) seen += on(i); assert.ok(boxes.some((q, i) => on(i) && x >= q[0] - 0.1 && x <= q[3] + 0.1 && z >= q[2] - 0.1 && z <= q[5] + 0.1), `no ground at ${s}`); }
  assert.ok(looked > (map === 'city' ? 120 : 50), `${looked} places`); assert.ok(seen / looked < boxes.length * (map === 'city' ? 0.6 : 0.9), `${Math.round(seen / looked)} of ${boxes.length} pieces`);
});

test('the first round waits for a phone that is still loading the city, but not forever', () => {
  let x = match(2), { g } = x; x.tick(400); assert.equal(g.phase, 'board'); assert.deepEqual(R.view(g, 0).late, [0, 1]); assert.equal(R.act(g, 0, { a: 'in' }).length, 1); assert.equal(R.act(g, 0, { a: 'in' }).length, 0); x.tick(200); assert.equal(g.phase, 'board'); assert.deepEqual(R.view(g, 1).late, [1]);
  R.act(g, 1, { a: 'in' }); x.tick(90); assert.equal(g.phase, 'board', 'whoever comes last can look around for a moment'); x.tick(20); assert.equal(g.phase, 'pick'); assert.deepEqual(R.view(g, 1).late, []);
  x = match(2); x.till('pick'); assert.ok(x.g.now >= 45000 && x.g.now < 46000, `${x.g.now}`); // nobody answers
  x = match(2); x.auto.push(1); R.act(x.g, 0, { a: 'in' }); x.till('pick'); assert.ok(x.g.now < 9000, 'nobody waits for a seat without a phone'); x = match(1); x.g.in = undefined; R.act(x.g, 0, { a: 'ready' }); x.till('pick'); assert.ok(x.g.now < 2000);
});
test('a phone asks for every file once, and again only when it did not arrive', async (t) => {
  const asked = [], real = globalThis.fetch; let ok = false; t.after(() => { globalThis.fetch = real; }); globalThis.fetch = async (u) => { asked.push(u); return { ok, blob: async () => new Blob([u]) }; };
  const { file, buffer } = await import('../public/js/respawn/files.js'); await assert.rejects(file('a.bin')); ok = true;
  const [p, q] = await Promise.all([file('a.bin'), file('a.bin', { priority: 'low' })]); assert.equal(p, q); assert.equal((await buffer('a.bin')).byteLength, 18); assert.deepEqual(asked, ['/img/respawn/a.bin', '/img/respawn/a.bin']);
  const list = ['city.json', 'skins.webp', 'skins-a.webp', 'seen.bin', ...Array.from({ length: 17 }, (_, k) => `city-${k}.bin`)], dir = new URL('../public/img/respawn/', import.meta.url), code = fs.readFileSync(new URL('../public/js/respawn.js', import.meta.url), 'utf8'); for (const f of list.slice(0, 4)) assert.ok(code.includes(`'${f}'`), f);
  for (const f of ['runner.bin', 'guns.bin', 'runner-c.webp', ...list, 'far-golden.webp', 'sky-golden.webp', ...[...list, 'far-neon.webp', 'sky-neon.webp'].map((n) => `park/${n}`)]) assert.ok(fs.existsSync(new URL(f, dir)) || fs.existsSync(new URL(`${f}.br`, dir)), f); // what the lobby fetches early is there
});
test('the sounds of the places: made in small steps, not too loud, and no seam where a ring closes', () => {
  for (const n of Object.keys(BEDS)) { const it = row(n); let r, k = 0, top = 0, most = 0; while (!(r = it.next()).done) k++; const a = r.value; for (let i = 0; i < a.length; i++) { assert.ok(Number.isFinite(a[i]), n); top = Math.max(top, Math.abs(a[i])); if (i) most = Math.max(most, Math.abs(a[i] - a[i - 1])); } assert.ok(k > 0 && a.length === Math.round(BEDS[n][0] * 16000), n); assert.ok(Math.abs(top - BEDS[n][1]) < 1e-3, `${n} ${top}`); assert.ok(Math.abs(a[0] - a[a.length - 1]) <= most, n); }
});
test('how many play: teams stay even, squads are whole, and nobody is left over', () => {
  const N = (mode, n, want) => R.size(n, R.modes[mode].opts, want);
  assert.deepEqual([[1, 10], [2, 2], [3, 2], [5, 4], [11, 4], [1, 1]].map(([n, w]) => N('classic', n, w)), [10, 2, 4, 6, 12, 2]);
  assert.deepEqual([[1, 1], [10, 9], [2, 12]].map(([n, w]) => N('squads', n, w)), [9, 12, 12]); assert.deepEqual([[1, 1], [8, 6], [2, 11]].map(([n, w]) => N('last', n, w)), [6, 8, 11]); assert.deepEqual([[1, 2], [4, 2], [1, 5]].map(([n, w]) => N('duel', n, w)), [2, 4, 5]);
});
test('the lobby: computer players are added and taken away, and make room for a friend', async (t) => {
  const { Room, enter, lobby } = await import('../server/rooms.js'), room = new Room({ game: 'respawn', mode: 'classic' }), who = (i) => ({ uid: `t${i}`, key: `t${i}`, name: `P${i}` }), a = who(1), b = who(2), con = (user) => ({ user, room: null }); t.after(() => room.close());
  enter(con(a), room); assert.deepEqual([room.seats.length, room.size], [1, 10]); assert.deepEqual(room.sizes, [2, 4, 6, 8, 10, 12]);
  lobby(room, a, { t: 'bot' }); assert.deepEqual([room.seats.length, room.size], [1, 11]); lobby(room, a, { t: 'bot' }); assert.equal(room.size, 12); assert.throws(() => lobby(room, a, { t: 'bot' }), /full/);
  lobby(room, a, { t: 'opts', time: 2 }); assert.equal(room.size, 2); lobby(room, a, { t: 'opts', time: 3 }); assert.equal(room.size, 2, 'no team with one more'); enter(con(b), room); assert.deepEqual([room.seats.length, room.size], [2, 2]); assert.equal(room.view(b).size, 2);
  assert.throws(() => lobby(room, b, { t: 'opts', time: 8 }), /host/); lobby(room, a, { t: 'opts', mode: 'duel' }); assert.equal(room.size, 2); lobby(room, a, { t: 'bot' }); assert.equal(room.size, 3); lobby(room, a, { t: 'start' }); assert.deepEqual([room.g.n, room.g.N], [2, 3]);
});
test('two people on the server: play, are stopped when they cheat, and keep their place after a restart', async (t) => {
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'respawn-')), until = async (f, ms = 14000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 15))) { const x = f(); if (x) return x; } throw new Error(`timed out: ${f}`); };
  let app, port;
  const boot = async () => { app = spawn(process.execPath, ['--no-warnings', 'server/index.js'], { env: { ...process.env, DEV: '1', PORT: '0', HOST: '127.0.0.1', BOT_TOKEN: '', DATA_DIR: data }, stdio: ['ignore', 'pipe', 'inherit'] }); let out = ''; app.stdout.on('data', (d) => { out += d; }); port = await until(() => /on port (\d+)/.exec(out)?.[1]); };
  const halt = () => new Promise((r) => { app.on('exit', r); app.kill('SIGTERM'); });
  const join = async (name, start) => { const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), p = { got: [], room: null, w: null, n: 0, bytes: 0, send: (m) => ws.send(JSON.stringify(m)) }; ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'w') { p.w = m; p.n++; p.bytes += d.length; } else p.got.push(m); if (m.t === 'room') p.room = m.room ?? m; }); await new Promise((r) => ws.on('open', r)); p.send({ t: 'hello', guest: name, start }); await until(() => p.got.some((m) => m.t === 'ready')); return p; };
  t.after(async () => { await halt(); fs.rmSync(data, { recursive: true, force: true }); });
  await boot(); let a = await join('Meher'); a.send({ t: 'create', game: 'respawn', mode: 'quick', kind: 'friends' }); await until(() => a.room?.code); const code = a.room.code, b = await join('Zoya', `r_${code}`); await until(() => a.room.seats.length === 2); a.send({ t: 'opts', time: 4 }); await until(() => a.room.time === 4); a.send({ t: 'start' });
  await until(() => a.room.phase === 'play' && b.room?.phase === 'play'); assert.equal(a.room.g.N, 4); assert.notEqual(a.room.g.team[0], a.room.g.team[1], 'two friends play against each other'); const go = async (f) => { await until(() => a.room.g.phase === f && b.room.g.phase === f); };
  for (const f of ['board', 'pick']) { await go(f); for (const p of [a, b]) p.send({ t: 'move', m: { a: 'ready' } }); } await go('ready'); await go('play'); await until(() => a.w?.q > 100 && a.w.me);
  const [x, y, z, warp] = a.w.me; assert.equal(a.w.p.length, 3 * 8); a.send({ t: 'p', r: 0, w: warp, x: x / 50 + 0.2, y: y / 50, z: z / 50, d: 0, p: 0 }); await until(() => Math.abs(a.w.me[0] - x - 10) < 3 || a.w.me[3] > warp); a.send({ t: 'p', r: 0, w: a.w.me[3], x: 0, y: 5, z: 0, d: 0, p: 0 }); await until(() => a.w.me[3] > warp); assert.ok(Math.hypot(a.w.me[0] - x, a.w.me[2] - z) < 400, 'no jump across the city');
  const n = a.n, k = a.bytes; await new Promise((r) => setTimeout(r, 1000)); assert.ok(a.n - n >= 13, `${a.n - n} pictures a second`); assert.ok((a.bytes - k) / 1024 < 24, `${Math.round((a.bytes - k) / 1024)} KB a second`);
  const team = a.room.g.team.join(); await halt(); await boot(); a = await join('Meher', `r_${code}`); await until(() => a.room?.phase === 'play' && a.w); assert.equal(a.room.g.team.join(), team);
  for (const [f, type] of [['img/respawn/city-0.bin', /octet/], ['img/respawn/city.json', /json/], ['img/respawn/skins.webp', /webp/], ['js/respawn/client.js', /javascript/], ['css/respawn.css', /css/], ['fonts/archivo.woff2', /font|woff/]]) { const r = await fetch(`http://127.0.0.1:${port}/${f}`); assert.equal(r.status, 200, f); assert.match(r.headers.get('content-type'), type, f); }
});

test('the meme park: the map to start with, ground under every start, a way from everywhere to everywhere, and nobody gets stuck', () => {
  const x = match(3, 'classic', { map: 0 }, 5), { g } = x; assert.equal(g.map, 'park'); assert.equal(M.k, 'park'); assert.equal(PLACES.length, 9); const w = new World(); assert.equal(R.view(g, 0).map, 'park');
  for (const [a, b, y = 0] of STARTS) { const f = w.floor(a, y + 0.6, b); assert.ok(f && Math.abs(f.y - y) < 0.7 && w.fits(a, f.y + 0.02, b, 0.05), `no good start at ${a} ${y} ${b}`); }
  const r = rng(11), one = () => r(nav.count); for (let k = 0; k < 60; k++) { const a = one(), b = one(); assert.ok(nav.path(a, b), `no way from ${nav.X[a]} ${nav.Y[a]} ${nav.Z[a]} to ${nav.X[b]} ${nav.Y[b]} ${nav.Z[b]}`); } assert.equal(nav.traps.length, 0);
  for (const mode of ['classic', 'last', 'squads', 'duel']) for (let seed = 1; seed < 8; seed++) { const q = match(3, mode, { map: 0, talk: 12 }, seed); q.till('ready'); for (const i of R.all(q.g)) if (q.g.st[i] === 0) { const b = q.g.b[i]; assert.ok(w.fits(b.x, b.y + 0.02, b.z, 0.05) && Math.abs(b.x) < HALF && Math.abs(b.z) < HALF, `${mode}, ${q.g.place}: a bad start at ${[b.x, b.y, b.z]}`); } if (q.g.zone) assert.ok(q.g.zone.r <= M.all, mode); }
});

test('two matches on two maps at the same time do not get into each other, and an old match stays in the city', () => {
  const a = match(2, 'classic', { map: 0, talk: 8 }, 3), b = match(2, 'classic', { map: 1, talk: 8 }, 4); for (const x of [a, b]) { x.auto.push(0, 1); x.till('play'); }
  const park = new Set(), city = new Set(); use('park'); for (const p of PLACES) park.add(p.k); use('city'); for (const p of PLACES) city.add(p.k);
  for (let k = 0; k < 500; k++) { a.tick(); b.tick(); } assert.ok(park.has(a.g.place) && city.has(b.g.place)); for (const p of a.g.b) assert.ok(Math.abs(p.x) < 96 && Math.abs(p.z) < 96);
  const old = JSON.parse(JSON.stringify(b.g)); delete old.map; assert.equal(R.view(old, 0).map, 'city'); R.tick(old, 50, rng(1), [0, 1]); assert.equal(M.k, 'city');
});
