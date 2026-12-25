// Last Alive: the arenas, the shared physics, what a phone may not do, whole shows, and one on a real server.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import * as L from '../server/games/last.js';
import { ARENAS, World, body, step, at, arms, struck, pullAt, WARM } from '../public/js/lastmap.js';
import { ROUNDS, headline, why, score } from '../public/js/lasttext.js';

const rng = (a) => (n) => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
const show = (only, n = 2, opts = {}, seed = 1) => { const rnd = rng(seed), g = L.create(n, { ...L.modes.classic.opts, talk: 12, only, ...opts }, rnd); g.names = ['Meher', 'Zoya', 'Kabir'].slice(0, n); return { g, rnd, run: (s, auto = []) => { for (let t = 0; t < s && !g.over; t += 0.066) L.tick(g, 66, rnd, auto); }, till: (p, auto = []) => { for (let i = 0; i < 9000 && g.phase !== p && !g.over; i++) L.tick(g, 66, rnd, auto); assert.equal(g.phase, p); } }; };
const say = (g, s, x, y, z, o = 1) => L.walk(g, s, x, y, 0, true, { r: g.r, w: g.warp[s], z, o });

test('every arena has ground under everybody at the start, words and a length', () => {
  for (const k of Object.keys(ARENAS)) for (const seed of [1, 99, 123456]) {
    const w = new World(k, seed, 30); assert.ok(w.start.length >= 30, `${k}: ${w.start.length} places`); assert.ok(w.len >= 45);
    for (const [x, y, z] of w.start.slice(0, 30)) { const u = w.under(x, y + 0.3, z, 0.2); assert.ok(u && Math.abs(u[0] - y) < 0.4, `${k}: nothing under ${x} ${y} ${z}`); }
    assert.ok(ROUNDS[k].name && ROUNDS[k].line && ROUNDS[k].tips.length && ROUNDS[k].places, k);
  }
  assert.deepEqual(Object.keys(ROUNDS).sort(), Object.keys(ARENAS).sort());
});

test('the same seed builds the same arena on every phone', () => {
  for (const k of Object.keys(ARENAS)) assert.deepEqual(new World(k, 42, 30).s, new World(k, 42, 30).s, k);
  assert.notDeepEqual(new World('keys', 1, 30).s, new World('keys', 2, 30).s);
});

test('walking, jumping, walls and falling feel the same at any speed of the phone', () => {
  const run = (fps, s, go, w, b) => { for (let t = 0; t < s - 1e-6; t += 1 / fps) step(b, go(t), 1 / fps, w); return b; }, w = new World('mark', 5, 12);
  const free = new World('eye', 3, 12), a = run(60, 1, () => ({ x: 0, z: 1 }), free, body(20, 0, -2.5)), b = run(30, 1, () => ({ x: 0, z: 1 }), free, body(20, 0, -2.5)); assert.ok(a.z > 3 && a.z < 4.5 && Math.abs(a.z - b.z) < 0.25, `${a.z} ${b.z}`);
  let top = 0; const j = body(20, 0, -2.5); step(j, { x: 0, z: 0 }, 1 / 60, free); for (let i = 0; i < 90; i++) { step(j, { x: 0, z: 0, jump: i === 0 }, 1 / 60, free); top = Math.max(top, j.y); } assert.ok(top > 1.1 && top < 2.2, `jump ${top}`); assert.ok(j.on >= 0);
  const c = run(60, 9, () => ({ x: 1, z: 0 }), w, body(20, 0, 23.5)); assert.ok(c.x < 26, `through the wall at ${c.x}`);
  const f = body(0, 0, 6); const g = new World('glass', 1, 12); g.gone.fill(1); run(60, 2, () => ({ x: 0, z: 0 }), g, f); assert.ok(f.y < -5);
});

test('a phone cannot run too fast, fly, or send nonsense', () => {
  const x = show('mark'), { g } = x; x.till('ready'); const b0 = { ...g.b[0] }; say(g, 0, b0.x + 1, b0.y, b0.z); assert.equal(g.b[0].x, b0.x, 'nobody moves before the start'); x.till('play');
  const b = g.b[0], from = [b.x, b.y, b.z]; assert.equal(say(g, 0, b.x + 0.3, b.y, b.z), true); assert.ok(Math.abs(g.b[0].x - from[0] - 0.3) < 1e-9);
  assert.equal(say(g, 0, b.x + 30, b.y, b.z), false, 'too far'); assert.equal(say(g, 0, b.x, b.y + 12, b.z), false, 'too high');
  for (const v of [NaN, Infinity, undefined, 'a']) assert.equal(say(g, 0, v, 0, 0), false); assert.ok(Math.abs(b.x - from[0] - 0.3) < 1e-9);
  assert.equal(L.walk(g, 0, 0, 0, 0, true, { r: g.r, w: g.warp[0] - 1, z: 0 }), true, 'an old message is only ignored'); assert.ok(Math.abs(b.x) > 0.1 || Math.abs(b.z) > 0.1);
  let far = 0, z = b.z; for (let i = 0; i < 45; i++) { L.tick(g, 66, x.rnd); if (say(g, 0, b.x, b.y, z + 0.9)) { z += 0.9; far += 0.9; } } assert.ok(far < 3 * 6.4 * 1.5 + 5, `${far} m in 3 s`);
  for (const m of [{}, { a: 'x' }, { a: 'pull', c: 1, v: 0 }, { a: 'shove', to: 9 }]) assert.doesNotThrow(() => L.act(g, 0, m));
});

test('the phones are not told what only the server should know', () => {
  const x = show('glass'); x.till('play'); const all = JSON.stringify([L.snap(x.g, 0), L.view(x.g, 0)]); assert.ok(!all.includes('bad')); assert.ok(!('plan' in L.view(x.g, 0)) || L.view(x.g, 0).plan.length === 1, 'the next arenas stay a surprise');
  const s = show('signs'); s.till('play'); s.run(2); assert.equal(L.snap(s.g, 0).a.call, null); while (s.g.a.m !== 'call') s.run(0.1); assert.equal(L.snap(s.g, 0).a.map, null, 'the signs are dark when one is called');
});

test('Dead light: moving in red sends you back, standing still does not', () => {
  const x = show('eye'), { g } = x; x.till('play'); for (const s of [0, 1]) { g.room[s] = 99; assert.ok(say(g, s, s ? 19 : 20, 0, 5)); }
  while (g.a.m !== 'stop') x.run(0.06); x.run(0.7); const [w0, w1] = g.warp; for (let i = 0; i < 9 && g.warp[0] === w0; i++) { say(g, 0, g.b[0].x, 0, g.b[0].z + 0.3); x.run(0.06); }
  assert.ok(g.warp[0] > w0 && g.b[0].z < 0, 'back at the line'); assert.equal(g.warp[1], w1); assert.ok(g.b[1].z > 4.5);
});

test('a shove throws, has a pause, and can be switched off', () => {
  const x = show('mark'), { g } = x; x.till('play'); const near = () => { Object.assign(g.b[0], { x: 0, y: 1.1, z: 0 }); Object.assign(g.b[1], { x: 0, y: 1.1, z: 1.2 }); g.yaw[0] = 0; for (let i = 2; i < g.N; i++) g.b[i].x = 20; };
  const hits = () => { L.tick(g, 66, x.rnd); return g.fx.filter((e) => e[0] === 'hit' && e[5] === 0).length; };
  near(); L.act(g, 0, { a: 'shove' }); assert.equal(hits(), 1); near(); L.act(g, 0, { a: 'shove' }); assert.equal(hits(), 0, 'not again at once'); g.cool[0] = 0; g.opts.soft = true; near(); L.act(g, 0, { a: 'shove' }); assert.equal(hits(), 0);
});

test('The rope: pulling on the beat moves it, off the beat does not', () => {
  const pull = (v) => { const x = show('pull', 1, { talk: 12 }, 4), { g } = x; x.till('play'); g.auto.fill(false); for (let i = 1; i < g.N; i++) g.skill[i] = 0.5; const t = g.a.team[0]; let last = -1; for (let i = 0; i < 260 && g.phase === 'play'; i++) { const b = Math.round(L.beats(g.q)); if (b !== last && Math.abs(L.beats(g.q) - b) < 0.1) { last = b; L.act(g, 0, { a: 'pull', c: b, v }); } L.tick(g, 66, x.rnd); } return g.a.off * t; };
  assert.ok(pull(20) > pull(400)); const [x0] = pullAt(-1, 0, 0), [x1] = pullAt(1, 0, 0); assert.ok(x0 * x1 < 0, 'the teams stand on two sides');
});

test('The arms: jump over them or be thrown', () => {
  let hit = 0; const on = body(0, 0, 8), up = body(0, 1.6, 8); for (let t = 5; t < 15; t += 1 / 60) { if (struck(on, t, 1 / 60)) hit++; assert.equal(struck(up, t, 1 / 60), null); } assert.ok(hit > 0); assert.ok(arms(5).length < arms(80).length);
  const w = new World('shaft', 7, 30), lift = w.s.find((s) => s.mv); assert.notDeepEqual(at(lift, 0), at(lift, 1.3));
});

test('the first seconds of The arms and Remember are practice', () => {
  for (const k of ['sweep', 'signs']) { const x = show(k), { g } = x; x.till('play'); x.run(1); g.b[0].y = -30; x.run(0.2); assert.equal(g.st[0], 0, k); assert.ok(g.b[0].y > -1); for (let i = 0; i < 400 && g.q < WARM[k] + 0.1; i++) { L.tick(g, 66, x.rnd); g.st.fill(0); g.phase = 'play'; } g.b[0].y = -30; x.run(0.2); assert.equal(g.st[0], 2, `${k}: now it counts`); }
});

test('whoever is out runs on as a ghost and can come back; in One life it is over', () => {
  const x = show('glass', 2, { only: null, rounds: 5 }, 3), { g } = x; x.till('play'); g.alive[1] = false; g.left[1] = 0; g.st[1] = 0;
  assert.ok(L.snap(g, 0).p.length % 6 === 0); const i = L.snap(g, 0).p.findIndex((v, k) => k % 6 === 0 && v === 1); assert.ok(L.snap(g, 0).p[i + 5] & 4, 'others see a ghost'); g.st[1] = 1; g.when[1] = 1; g.prog[1] = 999; x.till('after'); assert.ok(g.last.back.includes(1) && g.alive[1]);
  const y = show(null, 1, { ...L.modes.one.opts }, 3); y.till('play'); y.g.alive[0] = false; y.g.st[0] = 2; for (let k = 0; k < 9000 && !y.g.over; k++) L.tick(y.g, 66, y.rnd); assert.ok(y.g.over);
});

for (const [mode, m] of Object.entries(L.modes)) test(`computers finish a whole show, also after it was saved: ${m.name}`, { concurrency: true }, () => {
  for (const [n, talk] of [[1, 12], [5, 30]]) {
    const rnd = rng(n * 77 + talk), auto = Array.from({ length: n }, (_, s) => s); let g = L.create(n, { ...m.opts, talk }, rnd); g.names = auto.map((s) => `Bot${s}`); assert.equal(g.N, talk); assert.equal(new Set(g.num).size, talk);
    for (let i = 0; i < 40000 && !g.over; i++) { L.tick(g, 66, rnd, auto); if (i % 1700 === 900) g = JSON.parse(JSON.stringify(g)); if (i % 60 === 0) for (const b of g.b) assert.ok([b.x, b.y, b.z].every(Number.isFinite), `${g.key}: a place that is no number`); }
    assert.ok(g.over, `${mode} with ${n}`); assert.ok(g.now > 4.5 * 60000, `only ${Math.round(g.now / 1000)} s long`); assert.ok(g.now < 24 * 60000, `${Math.round(g.now / 60000)} min long`); assert.ok(g.winner != null); assert.deepEqual(L.result(g).flat().sort((a, b) => a - b), auto); if (g.winner >= n) assert.equal(L.result(g)[0].length, 0);
    assert.ok(headline(g) && why(g)); for (const s of auto) assert.ok(!/undefined|null|NaN/.test(score(g, s)), score(g, s)); if (mode === 'party') assert.ok(g.alive.every(Boolean));
  }
});

test('one person on the server: starts alone, moves, is stopped, keeps the place after a restart', async (t) => {
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'last-')), until = async (f, ms = 14000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 15))) { const x = f(); if (x) return x; } throw new Error(`timed out: ${f}`); };
  let app, port;
  const boot = async () => { app = spawn(process.execPath, ['--no-warnings', 'server/index.js'], { env: { ...process.env, DEV: '1', PORT: '0', HOST: '127.0.0.1', BOT_TOKEN: '', DATA_DIR: data }, stdio: ['ignore', 'pipe', 'inherit'] }); let out = ''; app.stdout.on('data', (d) => { out += d; }); port = await until(() => /on port (\d+)/.exec(out)?.[1]); };
  const halt = () => new Promise((r) => { app.on('exit', r); app.kill('SIGTERM'); });
  const join = async (name, start) => { const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), p = { got: [], room: null, w: null, send: (m) => ws.send(JSON.stringify(m)) }; ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'w') { p.w = m; p.n = (p.n || 0) + 1; p.bytes = (p.bytes || 0) + d.length; } else p.got.push(m); if (m.t === 'room') p.room = m.room ?? m; }); await new Promise((r) => ws.on('open', r)); p.send({ t: 'hello', guest: name, start }); await until(() => p.got.some((m) => m.t === 'ready')); return p; };
  t.after(async () => { await halt(); fs.rmSync(data, { recursive: true, force: true }); });
  await boot(); let a = await join('Meher'); a.send({ t: 'create', game: 'last', mode: 'quick', kind: 'bots', players: 1 }); await until(() => a.room?.phase === 'play'); const code = a.room.code; assert.equal(a.room.seats.length, 1); assert.equal(a.room.g.N, 30);
  a.send({ t: 'move', m: { a: 'ready' } }); await until(() => a.room.g.phase === 'ready'); await until(() => a.room.g.phase === 'play'); await until(() => a.w?.q > 100);
  const [x, y, z, warp] = a.w.me, to = z / 50 + 0.4; a.send({ t: 'p', r: 0, w: warp, x: x / 50, y: y / 50, z: to, d: 0, o: 1 }); await until(() => Math.abs(a.w.me[2] - to * 50) < 3); a.send({ t: 'p', r: 0, w: warp, x: 0, y: 0, z: 151, d: 0, o: 1 }); await until(() => a.w.me[3] > warp); assert.ok(a.w.me[2] < 200, 'no jump to the finish');
  const n = a.n, b = a.bytes; await new Promise((r) => setTimeout(r, 1000)); assert.ok(a.n - n >= 10, `${a.n - n} pictures a second`); assert.ok((a.bytes - b) / 1024 < 40, `${Math.round((a.bytes - b) / 1024)} KB a second`);
  const num = a.room.g.num[0]; await halt(); await boot(); a = await join('Meher', `r_${code}`); await until(() => a.room?.phase === 'play' && a.w); assert.equal(a.room.g.num[0], num);
  const suit = await fetch(`http://127.0.0.1:${port}/img/last/suit.bin`), three = await fetch(`http://127.0.0.1:${port}/js/three.js`); assert.equal(suit.status, 200); assert.equal(three.headers.get('content-encoding'), 'gzip'); assert.match(await three.text(), /MIT License/);
});
