import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn as child } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import WebSocket from 'ws';
import * as G from '../server/games/blackout.js';
import {
  body,
  STEP,
  runStep,
  yardStep,
  atBox,
  street,
  near,
  garden,
  POWER,
  JUMP,
  DASH,
  ACTION,
  EDGE,
} from '../public/js/blackout/street.js';
const bots = Array.from({ length: 8 }, (_, i) => i);
const random =
  (seed = 201) =>
  (n) =>
    Math.floor(((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * n);
const blank = { length: 212, blocks: [], lights: [] },
  idle = { x: 0, y: 0, d: 0 };
const runner = () => ({ ...body(0, 1), x: 0, z: 0 });
function spin(n = 8, opts = {}) {
  const rnd = random(),
    g = G.create(n, opts, rnd);
  G.walk(g, 0, 0, 0, ACTION);
  G.tick(g, 4634, rnd, bots.slice(1));
  assert.equal(g.phase, 'yard');
  assert.equal(g.chosen, 0);
  return g;
}
function race() {
  const g = spin();
  G.tick(g, 12100, random());
  assert.equal(g.phase, 'run');
  return g;
}
test('bottle chooses a connected human and rotates before repeating', () => {
  const rnd = random(),
    g = G.create(8, { rounds: 5 }, rnd),
    picked = [];
  for (let i = 0; i < 5; i++) {
    G.walk(g, 2, 0, 0, ACTION);
    G.tick(g, 32, rnd, bots.slice(3));
    assert.equal(g.phase, 'spin');
    assert.ok(g.chosen < 3);
    picked.push(g.chosen);
    g.phase = 'board';
    g.duration = 0;
    G.tick(g, 20, rnd);
  }
  assert.equal(new Set(picked.slice(0, 3)).size, 3);
  assert.notEqual(picked[3], picked[4]);
});
test('breaker works only for the chosen seat in reach, and others can grab a yard spark just once', () => {
  const g = spin(),
    rnd = random(),
    p = g.players[0],
    q = g.players[1];
  Object.assign(q, POWER);
  for (const i of [0, 1]) G.walk(g, i, 0, 0, ACTION);
  G.tick(g, 80, rnd);
  assert.equal(g.phase, 'yard');
  assert.ok(!g.switched);
  Object.assign(q, garden[0]);
  G.tick(g, 20, rnd);
  assert.equal(q.charge, 1);
  for (let i = 0; i < 18; i++) {
    G.walk(g, 0, 0, 1, 0);
    G.tick(g, 66, rnd);
  }
  assert.ok(atBox(p));
  assert.ok(near(p, POWER, 1));
  assert.equal(q.charge, 1);
  G.walk(g, 0, 0, 0, ACTION);
  G.tick(g, 40, rnd);
  assert.equal(g.phase, 'trip');
  assert.equal(p.charge, 1);
  G.tick(g, 2220, rnd);
  assert.equal(g.phase, 'run');
  assert.equal(g.switched, true);
});
test('idle player cannot hold the night open, non-finite axes and pose or time packets have no effect', () => {
  const g = spin(),
    p = g.players[0],
    initial = { ...p };
  for (const bad of [Infinity, -Infinity, NaN, null, '1', [], {}, 3, -2]) G.walk(g, 0, bad, 1, ACTION);
  for (const d of [-1, 8, 99, 1.4, '4', null]) G.walk(g, 0, 0, 1, d);
  G.tick(g, 1000, random());
  assert.deepEqual(p, initial);
  G.tick(g, 11200, random());
  assert.equal(g.phase, 'run');
  assert.equal(g.switched, false);
  const prev = p.z;
  for (let i = 0; i < 500; i++) G.walk(g, 0, 1, 1, DASH | JUMP, { z: -4000, speed: 999, y: 1234 });
  G.tick(g, 100, random());
  assert.ok(prev - p.z > 0 && prev - p.z <= 1.32);
  assert.ok(p.y < 1);
  assert.ok(p.x <= EDGE);
  assert.throws(() => G.act(g, 0, { a: 'finish', place: 1 }));
  assert.equal(p.place, 0);
});
test('shared movement normalizes diagonals and bounds the yard', () => {
  const p = runner();
  yardStep(p, { x: 1, y: 1 });
  assert.ok(Math.hypot(p.x, p.z) <= 4.75 * STEP + 0.0001);
  for (let i = 0; i < 500; i++) yardStep(p, { x: 1, y: 1 });
  assert.equal(p.x, -EDGE);
  assert.equal(p.z, 5.1);
});
test('jump cannot stack, accepts landing buffer and dash has a cooldown', () => {
  const p = runner();
  for (let i = 0; i < 41; i++) {
    runStep(p, { ...idle, d: JUMP | DASH }, blank);
    assert.ok(p.y < 1.6);
  }
  assert.ok(p.vy < 0);
  assert.ok(p.cool > 3);
  for (let i = 0; i < 9; i++) runStep(p, idle, blank);
  assert.ok(p.vy > 0 && p.y > 0.1);
  for (let i = 0; i < 40; i++) runStep(p, { ...idle, d: DASH }, blank);
  assert.equal(p.dash, 0);
});
test('a van deflects runners to a valid side even if they steer back into it', () => {
  for (const x of [-4, -2, 0, 2, 4]) {
    const p = { ...runner(), x },
      road = { ...blank, blocks: [{ van: true, x, z: -5, w: 1.04 }] };
    for (let i = 0; i < 171; i++) {
      runStep(p, { ...idle, x: Math.sign(x - p.x) }, road);
      assert.ok(Math.abs(p.x) <= EDGE);
      if (p.z < -2.84 && p.z > -7.16) assert.ok(Math.abs(x - p.x) > 1.2);
    }
    assert.equal(p.hits, 1);
    assert.ok(p.z < -11);
  }
});
test('jump avoids a stripe and a spark awards one pickup per runner', () => {
  const road = { ...blank, blocks: [{ van: false, z: -4, x: 0, w: 5.35 }], lights: [{ x: 0, z: -1.5 }] };
  for (const jump of [true, false]) {
    const p = runner();
    for (let i = 0; i < 80; i++) runStep(p, { ...idle, d: jump && i === 4 ? JUMP : 0 }, road);
    assert.equal(p.hits, jump ? 0 : 1);
    assert.equal(p.loot, 1);
  }
});
test('a flash is telegraphed to everyone, only its lane is hit, and the chase penalty happens once', () => {
  const g = race();
  g.road = blank;
  const [p, q] = g.players;
  p.x = 0;
  q.x = 4;
  g.flash = { x: 0, at: g.elapsed + 0.5 };
  assert.ok(G.snap(g, -1).flash);
  G.tick(g, 410, random());
  assert.equal(p.hits, 0);
  G.tick(g, 120, random());
  assert.equal(p.hits, 1);
  assert.equal(q.hits, 0);
  p.z = 8;
  G.tick(g, 100, random());
  assert.equal(p.caught, 1);
  p.z = 9;
  G.tick(g, 40, random());
  assert.equal(p.caught, 1);
  assert.equal(G.snap(g, -1).me, undefined);
  assert.equal(G.snap(g, 0).me.hits, 1);
});
test('street generator, snapshots and room restore are deterministic and exclude bot decisions', () => {
  assert.deepEqual(street(1, false, random()), street(1, false, random()));
  const g = race();
  G.tick(g, 6120, random(), bots);
  const next = JSON.parse(JSON.stringify(g));
  G.tick(g, 1460, random(), bots);
  G.tick(next, 1460, random(), bots);
  assert.deepEqual(G.snap(g, 1), G.snap(next, 1));
  const v = G.view(g, 0);
  assert.ok(!('brains' in v));
  assert.ok(!('cmd' in v));
  assert.ok(!('used' in v));
});
test('complete computer matches resolve every mode and preserve cumulative scores', () => {
  for (const m of Object.values(G.modes)) {
    const rnd = random(360),
      g = G.create(8, m.opts, rnd);
    let t = 0,
      boards = 0;
    const total = bots.map(() => 0);
    while (!g.over && t < 350000) {
      const ev = G.tick(g, 66, rnd, bots);
      t += 66;
      if (ev.length && g.phase === 'board' && !g.over) {
        boards++;
        assert.ok(g.switched);
        assert.ok(g.finishers.length > 0);
        g.scores.forEach((a, i) => (total[i] += a));
      }
    }
    assert.ok(g.over);
    assert.equal(boards, m.opts.rounds);
    assert.deepEqual(g.total, total);
    assert.equal(g.total[g.winner], Math.max(...g.total));
    assert.deepEqual(G.result(g).flat().sort(), bots);
  }
});
async function liveServer(t) {
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'blackout-'));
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

test('two WebSocket seats, a spectator, a dropped connection, a process restart and a player leaving', async (t) => {
  const { connect, until, boot, halt } = await liveServer(t);
  let a = await connect('host'),
    b = await connect('second');
  a.send({ t: 'create', game: 'blackout', mode: 'quick', kind: 'friends' });
  await until(() => a.room);
  const code = a.room.code;
  b.send({ t: 'join', code });
  await until(() => a.room.seats.length === 2);
  a.send({ t: 'start' });
  await until(() => a.w && b.w);
  assert.equal(a.room.seats.filter((s) => s.bot).length, 6);
  assert.equal(a.room.g.rounds, 1);
  const watcher = await connect('spectator', undefined, 'r_' + code);
  await until(() => watcher.w);
  assert.equal(watcher.room.you, -1);
  assert.equal(watcher.w.me, undefined);
  a.send({ t: 'p', x: 0, y: 0, d: ACTION });
  await until(() => a.w.phase === 'spin');
  assert.ok([0, 1].includes(a.w.chosen));
  b.ws.close();
  await until(() => !a.room.seats[1].on);
  b = await connect('second', code);
  await until(() => b.w);
  assert.equal(b.room.you, 1);
  await until(() => a.w.phase === 'yard');
  const chosen = a.w.chosen,
    old = a.w.elapsed;
  await halt();
  await boot();
  a = await connect('host', code);
  b = await connect('second', code);
  await until(() => a.w && b.w);
  assert.equal(b.w.chosen, chosen);
  assert.ok(a.w.elapsed >= old);
  b.send({ t: 'leave' });
  await until(() => a.room.seats[1].left);
  const at = a.w.elapsed;
  await until(() => a.w.elapsed > at + 12);
  assert.equal(a.room.phase, 'play');
  assert.equal(a.room.you, 0);
  a.ws.close();
  b.ws.close();
  watcher.ws.close();
});
