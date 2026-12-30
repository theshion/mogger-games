// The head start in No Respawn for the accounts named with ./games.sh boost: the weapon, what they take, what they get to see, and that it is only ever theirs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'boost-')); process.env.BOOST_IDS = '501, 777000';
const db = await import('../server/db.js'), { Room, rooms, enter, exit, hooks, save, load } = await import('../server/rooms.js'), { cfg } = await import('../server/config.js'), R = await import('../server/games/respawn.js'), P = await import('../public/js/respawn/play.js');
hooks.changed = () => {}; ['Kabir', 'Meher', 'Zoya'].forEach((n, i) => db.login({ id: 500 + i, first_name: n }));
const con = (i) => ({ user: db.user(500 + i), open: true }), { arm, body, eye, ACE, GUNS } = P;

const rng = (a) => (n) => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
// Two people of different teams face each other on the open square. ace: the seats with a head start
const field = (ace, gap = 12) => {
  const rnd = rng(3), g = R.create(2, { ...R.modes.classic.opts, talk: 2 }, rnd); g.names = ['Kabir', 'Meher']; if (ace) g.ace = ace; const tick = (k = 1) => { for (; k > 0; k--) R.tick(g, 50, rnd, []); }; for (let i = 0; i < 9000 && g.phase !== 'play'; i++) tick();
  g.storm = [[0, 0, 62, 300], [999, 0, 62, 300]]; g.box = []; for (const i of [0, 1]) { Object.assign(g.b[i], body(22, 0, 50 + i * gap)); g.hist[i] = []; g.hp[i] = 100; g.st[i] = 0; g.gun[i] = 0; g.cards[i] = []; g.mag[i] = R.held(g, i).mag; g.heat[i] = 3; } tick(2);
  const shoot = (s) => { const a = g.b[s], b = g.b[1 - s], y = eye(a), l = Math.hypot(b.x - a.x, b.y + 1.1 - y, b.z - a.z); return R.walk(g, s, a.x, a.y, 0, true, { r: g.r, w: g.warp[s], p: 0, z: a.z, f: [[Math.round(g.q * 1000), Math.atan2(b.x - a.x, b.z - a.z), Math.asin((b.y + 1.1 - y) / l), 1 - s, 0, 1]] }); }; return { g, tick, shoot };
};
// How long somebody shoots at the other until they fall, in seconds
const fight = (ace, s) => { const x = field(ace); const t0 = x.g.q; for (let i = 0; i < 400 && x.g.st[1 - s] === 0; i++) { x.shoot(s); x.tick(); } assert.notEqual(x.g.st[1 - s], 0); return x.g.q - t0; };

test('the weapon is better in everything, with and without cards, and nobody else notices', () => {
  for (let i = 0; i < GUNS.length; i++) for (const cards of [[], ['hard', 'big', 'steady', 'quick']]) {
    const a = arm(i, cards), b = arm(i, cards, true); assert.deepEqual(arm(i, cards, false), a); for (const k of ['dmg', 'rate', 'mag', 'near', 'far']) assert.ok(b[k] > a[k], `${GUNS[i].k} ${k}`); for (const k of ['load', 'spread', 'run', 'kick']) assert.ok(b[k] < a[k], `${GUNS[i].k} ${k}`); assert.ok(b.low >= a.low); assert.equal(b.move, a.move, 'nobody runs faster than the server allows'); if (a.hip) assert.ok(b.hip < a.hip);
  }
});

test('they win a fight much sooner and lose it much later', () => {
  const plain = fight(null, 0), ace = fight([0], 0), other = fight([0], 1); assert.ok(ace < plain * 0.6, `${ace} against ${plain}`); assert.ok(other > plain * 1.7, `${other} against ${plain}`); assert.ok(other > ace * 3);
  const x = field([0]); R.harm(x.g, 0, 40, 1); R.harm(x.g, 1, 40, 0); assert.deepEqual(x.g.hp, [80, 60]); x.tick(58); assert.equal(x.g.hp[0], 100, 'well again after a moment'); assert.equal(x.g.hp[1], 60, 'the other one is not');
});

test('only their own phone knows about it, and it learns how the others are', () => {
  const { g, tick } = field([0]); R.harm(g, 0, 30, 1); R.harm(g, 1, 30, 0); tick(); assert.equal(R.view(g, 0).ace, true); assert.equal(R.view(g, 1).ace, undefined); assert.equal(R.view(g, -1).ace, undefined); assert.ok(!JSON.stringify(R.view(g, 1)).includes('"ace"'));
  const hp = (s) => { const { p } = R.snap(g, s), k = p.findIndex((v, i) => i % 8 === 0 && v === 1 - s); return p[k + 7]; }; assert.equal(hp(0), 70); assert.equal(hp(1), -1); const plain = field(null).g; assert.equal(R.view(plain, 0).ace, undefined);
});

test('the accounts come from .env, whoever sits where, and it lasts over a restart', (t) => {
  assert.deepEqual(cfg.boost, [501, 777000]); const room = new Room({ game: 'respawn', mode: 'classic', host: 500 }), all = [0, 1].map(con); all.forEach((c) => enter(c, room)); room.start(); assert.deepEqual(room.g.ace, [1]); const on = (i) => room.view(all[i].user).g.ace; assert.deepEqual([on(0), on(1)], [undefined, true]);
  all.forEach((c) => exit(c, false)); save(); room.still(); clearTimeout(room.timer); rooms.delete(room.code); load(); const r = rooms.get(room.code); t.after(() => r.close()); assert.deepEqual(r.g.ace, [1]);
  const other = new Room({ game: 'last', mode: 'classic', host: 501 }), c = con(1); t.after(() => other.close()); enter(c, other); other.start(); assert.equal(other.g.ace, undefined, 'the other games stay as they are');
});
