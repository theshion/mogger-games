import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn as child } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import WebSocket from 'ws';
import * as G from '../server/games/cutline.js';
import { arenas, map, spawn, inBox, ground, integrate, STEP, body, tileAt, signs, SPEED, rotor } from '../public/js/show/course.js';

const rng =
  (seed = 239) =>
  (n) =>
    Math.floor(((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296) * n);
const all = Array.from({ length: 30 }, (_, i) => i);
function round(id, opts = {}, n = 30) {
  const rnd = rng();
  const g = G.create(n, opts, rnd);
  // Advance out of a prior board to use the production arena initializer.
  g.phase = 'board';
  g.left = 1;
  g.order[1] = id;
  G.tick(g, 8017, rnd);
  assert.equal(g.phase, 'run');
  return g;
}
const idle = { x: 0, z: 0 };
const world = { now: 0, fall: {}, glass: [] };
test('all 270 starts stand on a floor and clear the solid walls', () => {
  for (const id in arenas)
    for (const s of all) {
      const m = map(id),
        p = spawn(id, s);
      assert.equal(ground(p, m, world), p.y, id + ' seat ' + s);
      assert.ok(!m.walls.some((b) => inBox(p, b, 0.25)), id + ' seat ' + s);
    }
});
test('frame-independent motion, coyote jump, buffered jump, landing and no mid-air jump', () => {
  const p = body({ x: 0, y: 0, z: 0 }),
    m = map('memory');
  for (let i = 0; i < 60; i++) integrate(p, { x: 1, z: 1 }, m, world);
  assert.ok(Math.hypot(p.x, p.z) < SPEED && Math.hypot(p.x, p.z) > 6);
  p.grounded = false;
  p.grace = 0.05;
  p.y = -0.08;
  integrate(p, { ...idle, jump: true }, m, world);
  assert.ok(p.vy > 7);
  for (let i = 0; i < 24; i++) integrate(p, { ...idle, jump: true }, m, world);
  assert.ok(p.y > 1 && p.y < 1.7 && p.vy < 0);
  for (let i = 0; i < 30; i++) integrate(p, idle, m, world);
  assert.equal(p.y, 0);
  assert.ok(p.grounded);
  Object.assign(p, { grounded: false, grace: 0, y: 0.036, vy: -4 });
  integrate(p, { ...idle, jump: true }, m, world);
  integrate(p, idle, m, world);
  assert.ok(p.vy > 7);
  const x = round('memory'),
    y = structuredClone(x);
  G.walk(x, 0, 1, 0, 0);
  G.walk(y, 0, 1, 0, 0);
  G.tick(x, 200, rng());
  for (let i = 0; i < 10; i++) G.tick(y, 20, rng());
  assert.deepEqual(x.players[0], y.players[0]);
});
test('inputs cannot set coordinates, fly, send non-finite axes or multiply simulation time', () => {
  const g = round('memory'),
    p = g.players[0],
    start = { ...p };
  for (const bad of [Infinity, NaN, -2, 1.1, '1', null, [1], {}, 1e19]) G.walk(g, 0, bad, 0, 1);
  for (const mask of [-1, 8, 1.5, {}, '1']) G.walk(g, 0, 1, 0, mask);
  G.tick(g, 100, rng());
  assert.equal(p.x, start.x);
  assert.equal(p.y, 0);
  assert.throws(() => G.act(g, 0, { a: 'finish', x: 99, vy: 99 }));
  for (let i = 0; i < 1000; i++) G.walk(g, 0, 1, 1, 3);
  assert.equal(p.x, start.x);
  G.tick(g, 100, rng());
  assert.ok(Math.hypot(p.x - start.x, p.z - start.z) <= SPEED * 0.1);
  G.tick(g, 2000, rng());
  assert.equal(p.y, 0);
  assert.ok(Math.hypot(p.x - start.x, p.z - start.z) < 3);
  assert.equal(g.winner, undefined);
});
test('shoves are range, facing and cooldown limited and ghosts cannot interfere', () => {
  const g = round('memory', {}, 3),
    [a, b, c] = g.players;
  Object.assign(a, { x: 0, z: 0 });
  Object.assign(b, { x: 0, z: -1, safe: 0 });
  Object.assign(c, { x: 0, z: 0.7, safe: 0 });
  G.walk(g, 0, 0, 0, 2);
  G.tick(g, 17, rng());
  assert.ok(b.dz < -8);
  assert.equal(c.dz, 0);
  b.dz = 0;
  b.safe = 0;
  G.walk(g, 0, 0, 0, 2);
  G.tick(g, 17, rng());
  assert.equal(b.dz, 0);
  a.cool = 0;
  a.ghost = true;
  G.walk(g, 0, 0, 0, 2);
  G.tick(g, 17, rng());
  assert.equal(b.dz, 0);
});
test('Black sun catches movement except in cover', () => {
  const g = round('sweep'),
    [a, b] = g.players;
  g.frames = 288;
  g.w.now = 4800;
  Object.assign(a, { x: 1, z: 0 });
  Object.assign(b, { x: -2, z: -8 });
  for (const s of [0, 1]) G.walk(g, s, 0.7, 0, 0);
  G.tick(g, 120, rng());
  assert.equal(a.faults, 1);
  assert.equal(b.faults, 0);
});
test('Thin air sends no solution to any seat or spectator, and breaks only the tested pane', () => {
  const g = round('span'),
    other = structuredClone(g);
  other.solution = other.solution.map((i) => 1 - i);
  for (const s of [...all, -1]) assert.deepEqual(G.view(g, s), G.view(other, s));
  const bad = 1 - g.solution[0],
    a = g.players[0];
  Object.assign(a, { x: bad ? 1.8 : -1.8, z: -7 });
  G.tick(g, 100, rng());
  assert.equal(g.w.glass[bad], -1);
  assert.equal(g.w.glass[1 - bad], undefined);
  assert.ok(a.y < 0);
  G.tick(g, 900, rng());
  assert.equal(a.faults, 1);
  Object.assign(a, { x: bad ? -1.8 : 1.8, z: -7 });
  G.tick(g, 100, rng());
  assert.equal(g.w.glass[1 - bad], 1);
  assert.equal(a.check, 1 - bad);
});
test('Fault line drops through three levels and restores abandoned panels', () => {
  const g = round('strata'),
    p = g.players[0],
    m = map('strata');
  const i = tileAt(m, p.x, p.z);
  G.tick(g, 1700, rng());
  assert.equal(p.y, -5);
  assert.ok(g.w.fall[i]);
  G.tick(g, 1600, rng());
  assert.equal(p.y, -10);
  G.tick(g, 1800, rng());
  assert.ok(p.faults > 0);
  G.tick(g, 1200, rng());
  assert.ok(!g.w.fall[i]);
});
test('High water demands jumps, and flood rescue cannot award free progress', () => {
  const g = round('climb'),
    p = g.players[0],
    m = map(g.id);
  const b = m.tiles[1];
  assert.equal(ground({ x: b.x, z: b.z, y: 0 }, m, g.w), -100);
  assert.equal(ground({ x: b.x, z: b.z, y: 1 }, m, g.w), b.y);
  g.frames = 1800;
  G.tick(g, 100, rng());
  assert.equal(p.faults, 1);
  assert.equal(p.points, 0);
  assert.ok(p.y > 20);
});
test('Heat sink transfers a mark on contact and penalizes the holder at expiry', () => {
  const g = round('tag', {}, 4),
    p = g.players.find((p) => p.tagged),
    q = g.players.find((p) => !p.tagged);
  Object.assign(p, { x: 0, z: 0, safe: 0 });
  Object.assign(q, { x: 0.8, z: 0, safe: 0 });
  G.tick(g, 60, rng());
  assert.ok(!p.tagged && q.tagged);
  g.w.pulse = g.w.now;
  G.tick(g, 55, rng());
  assert.equal(q.faults, 1);
  assert.equal(p.faults, 0);
});
test('Dead centre has moving arms that a jumper can clear', () => {
  const g = round('spin'),
    a = rotor(2, 0);
  g.frames = 119;
  for (const p of g.players.slice(0, 2)) Object.assign(p, { x: 5 * Math.cos(a), z: -5 * Math.sin(a), safe: 0 });
  g.players[1].y = 1.35;
  G.tick(g, 20, rng());
  assert.equal(g.players[0].faults, 1);
  assert.equal(g.players[1].faults, 0);
});
test('Afterimage hides the cue before recall then checks the requested sign', () => {
  const g = round('memory');
  G.tick(g, 4500, rng());
  assert.equal(g.w.cue, -1);
  G.tick(g, 1000, rng());
  assert.ok(g.w.cue >= 0);
  const m = map(g.id),
    a = g.players[0],
    b = g.players[1];
  const good = m.tiles.find((t) => signs(t.i, g.w.cycle) === g.w.cue),
    bad = m.tiles.find((t) => signs(t.i, g.w.cycle) !== g.w.cue);
  Object.assign(a, { x: good.x, z: good.z });
  Object.assign(b, { x: bad.x, z: bad.z });
  G.tick(g, 3700, rng());
  assert.equal(a.faults, 0);
  assert.equal(b.faults, 1);
});
test('Cold storage keys have one holder, expire and cannot be collected through walls', () => {
  const g = round('maze'),
    m = map(g.id),
    i = g.w.keys[0],
    key = m.tiles[i];
  assert.ok(g.w.keys.length < g.n);
  for (const p of g.players.slice(0, 2)) Object.assign(p, { x: key.x, z: key.z });
  G.tick(g, 100, rng());
  assert.ok(g.players[0].key && !g.players[1].key);
  assert.ok(!g.w.keys.includes(i));
  g.w.pulse = 120;
  G.tick(g, 55, rng());
  assert.equal(g.players[1].faults, 1);
  const b = m.walls[0],
    p = body({ x: b.x, y: 0, z: b.z + 2 });
  for (let i = 0; i < 60; i++) integrate(p, { x: 0, z: -1 }, m, world);
  assert.ok(p.z >= b.z + b.d / 2 + 0.24);
});
test('Landfall telegraphs strikes and removes roof panels', () => {
  const g = round('roof'),
    p = g.players[0],
    m = map(g.id);
  g.frames = 3600;
  g.w.strikes = [tileAt(m, p.x, p.z)];
  G.tick(g, 100, rng());
  assert.equal(p.faults, 1);
  const i = Object.keys(g.w.fall)[0],
    b = m.tiles[i];
  assert.ok(g.w.fall[i] > g.w.now);
  G.tick(g, 2400, rng());
  assert.equal(ground(b, m, g.w), -100);
});
test('exactly the best collecting ghost returns, except in one life', () => {
  for (const single of [false, true]) {
    const g = round('tag', { single });
    for (const s of [0, 1]) {
      g.players[s].ghost = true;
      g.alive[s] = false;
      g.players[s].orbs = s + 1;
    }
    g.left = 1;
    G.tick(g, 50, rng());
    assert.equal(g.phase, 'board');
    assert.ok(!g.alive[0]);
    assert.equal(g.alive[1], !single);
    assert.equal(g.history.at(-1).order.length, 30);
  }
});
test('all four computer-only shows finish through JSON restores with a unique winner and every seat ranked', () => {
  const mixes = new Set();
  for (const [mode, { opts }] of Object.entries(G.modes)) {
    const rnd = rng(15 + mixes.size);
    let g = G.create(30, opts, rnd);
    mixes.add(g.order.join());
    assert.equal(new Set(g.order).size, g.order.length);
    assert.equal(g.order.at(-1), 'roof');
    for (let t = 0; !g.over && t < 1200000; t += 200) {
      G.tick(g, 200, rnd, all);
      if (t % 157000 === 0) g = JSON.parse(JSON.stringify(g));
      if (opts.points) assert.ok(g.alive.every(Boolean));
    }
    assert.ok(g.over, mode);
    assert.deepEqual(
      G.result(g)
        .flat()
        .sort((a, b) => a - b),
      all
    );
    assert.equal(G.result(g)[0][0], g.winner);
    if (!opts.single && !opts.short) assert.ok(g.clock / 60 >= 900 && g.clock / 60 <= 1200);
    if (opts.points) assert.equal(g.total[g.winner], Math.max(...g.total));
    if (!opts.single) assert.equal(g.history.length, opts.short ? 3 : 7);
  }
  assert.equal(mixes.size, 4);
});

async function liveServer(t) {
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'cutline-'));
  let server, port;
  const until = async (f) => {
    for (let n = 0; n < 700; n++) {
      if (f()) return;
      await wait(20);
    }
    assert.fail('Timed out waiting for ' + f);
  };
  const boot = async () => {
    server = child(process.execPath, ['server/index.js'], {
      env: { ...process.env, HOST: '127.0.0.1', PORT: '0', DEV: '1', BOT_TOKEN: '', DATA_DIR: data },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    server.stdout.on('data', (s) => {
      port ||= /on port (\d+)/.exec(s)?.[1];
    });
    await until(() => port);
  };
  const halt = () =>
    new Promise((resolve) => {
      server.once('exit', () => {
        port = 0;
        resolve();
      });
      server.kill('SIGTERM');
    });
  const connect = async (guest, back, start) => {
    const ws = new WebSocket('ws://127.0.0.1:' + port + '/ws');
    const c = { ws, send: (x) => ws.send(JSON.stringify(x)) };
    ws.on('message', (d) => {
      const m = JSON.parse(d);
      c[m.t] = m;
    });
    ws.on('open', () => c.send({ t: 'hello', guest, back, start }));
    await until(() => c.ready);
    return c;
  };
  t.after(async () => {
    if (port) await halt();
    fs.rmSync(data, { recursive: true, force: true });
  });
  await boot();
  return { connect, until, boot, halt };
}

test('a group link seats 30 separate clients and accepts a spectator without replacing a runner', async (t) => {
  const { connect, until } = await liveServer(t);
  const host = await connect('host');
  host.send({ t: 'create', game: 'cutline', mode: 'quick', kind: 'friends' });
  await until(() => host.room);
  const start = 'r_' + host.room.code;
  const entrants = await Promise.all(all.slice(1).map((i) => connect('runner-' + i, undefined, start)));
  const players = [host, ...entrants];
  await until(() => players.every((c) => c.room?.seats.length === 30));
  host.send({ t: 'start' });
  await until(() => players.every((c) => c.w));
  assert.equal(new Set(players.map((c) => c.room.you)).size, 30);
  assert.ok(host.room.seats.every((s) => !s.bot && s.on));
  assert.equal(host.room.g.rounds, 3);
  const viewer = await connect('viewer', undefined, start);
  await until(() => viewer.w);
  assert.equal(viewer.room.you, -1);
  assert.equal(viewer.w.me, undefined);
  assert.equal(viewer.w.p.length, 30);
  assert.ok(!('solution' in viewer.room.g));
  for (const c of [...players, viewer]) c.ws.close();
});

test('starting alone assigns 29 computer runners', async (t) => {
  const { connect, until } = await liveServer(t);
  const player = await connect('solo');
  player.send({ t: 'create', game: 'cutline', mode: 'classic', kind: 'bots' });
  await until(() => player.w);
  assert.equal(player.room.seats.filter((s) => s.bot).length, 29);
  assert.equal(player.room.g.rounds, 7);
  player.ws.close();
});

test('two WebSocket seats, bot fill, drop, restart, resume and deliberate leave', async (t) => {
  const { connect, until, boot, halt } = await liveServer(t);
  let a = await connect('seat-a'),
    b = await connect('seat-b');
  a.send({ t: 'create', game: 'cutline', mode: 'quick', kind: 'friends' });
  await until(() => a.room);
  const code = a.room.code;
  b.send({ t: 'join', code });
  await until(() => a.room.seats.length === 2);
  a.send({ t: 'start' });
  await until(() => a.w?.phase === 'run' && b.w);
  assert.equal(a.room.seats.filter((p) => p.bot).length, 28);
  a.ws.close();
  await until(() => !b.room.seats[0].on);
  a = await connect('seat-a', code);
  await until(() => a.w);
  assert.equal(a.room.you, 0);
  const id = a.room.g.id,
    prev = a.w.w.now;
  await halt();
  await boot();
  a = await connect('seat-a', code);
  b = await connect('seat-b', code);
  await until(() => a.w && b.w);
  assert.equal(a.room.g.id, id);
  assert.ok(a.w.w.now >= prev);
  b.send({ t: 'leave' });
  await until(() => a.room.seats[1].left);
  assert.equal(a.room.phase, 'play');
  const at = a.w.w.now;
  await until(() => a.w.w.now > at + 200);
  a.ws.close();
  b.ws.close();
});

test('points boards put the cumulative leader first even after a lower round score', () => {
  const g = round('memory', { points: true });
  g.total[2] = 140;
  g.players[0].points = 100;
  g.left = 1;
  G.tick(g, 20, rng());
  assert.equal(g.history.at(-1).order[0], 2);
  assert.ok(g.alive.every(Boolean));
});
