// The head start in No Respawn for the accounts named with ./games.sh boost: the weapon, what they take, what they get to see, and that it is only ever theirs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'boost-')); process.env.BOOST_IDS = '501, 777000';
const db = await import('../server/db.js'), { Room, rooms, enter, exit, hooks, save, load } = await import('../server/rooms.js'), { cfg } = await import('../server/config.js'), R = await import('../server/games/respawn.js'), P = await import('../public/js/respawn/play.js');
hooks.changed = () => {}; ['Kabir', 'Meher', 'Zoya'].forEach((n, i) => db.login({ id: 500 + i, first_name: n }));
const con = (i) => ({ user: db.user(500 + i), open: true }), { arm, body, eye, health, uses, ACE, BOOST, CARDS, GUNS, TOOLS } = P, ALL = BOOST.map((q) => q.k);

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
    const a = arm(i, cards), b = arm(i, cards, ALL); assert.deepEqual(arm(i, cards, null), a); assert.deepEqual(arm(i, cards, []), a, 'everything switched off'); for (const k of ['dmg', 'rate', 'near', 'far', 'move']) assert.ok(b[k] > a[k], `${GUNS[i].k} ${k}`); for (const k of ['spread', 'run', 'kick']) assert.ok(b[k] < a[k], `${GUNS[i].k} ${k}`); assert.ok(b.low >= a.low); assert.ok(b.free && !a.free); if (a.hip) assert.ok(b.hip < a.hip);
  }
});

test('they win a fight much sooner and hardly anything hurts them', () => {
  const plain = fight(null, 0), ace = fight([0], 0); assert.ok(ace < plain * 0.4, `${ace} against ${plain}`); const y = field([0]); for (let i = 0; i < 300; i++) { y.shoot(1); y.tick(); } assert.equal(y.g.st[0], 0, 'fifteen seconds of fire and still on their feet'); assert.ok(y.g.stat[1].dmg > 0);
  const x = field([0]); R.harm(x.g, 0, 40, 1); R.harm(x.g, 1, 40, 0); assert.deepEqual(x.g.hp, [98, 60]); x.tick(58); assert.equal(x.g.hp[0], 100, 'well again after a moment'); assert.equal(x.g.hp[1], 60, 'the other one is not');
});

test('only their own phone knows about it, and it learns how the others are', () => {
  const { g, tick } = field([0]); R.harm(g, 0, 600, 1); R.harm(g, 1, 30, 0); tick(); assert.deepEqual(R.view(g, 0).ace, ALL); assert.equal(R.view(g, 1).ace, undefined); assert.equal(R.view(g, -1).ace, undefined); assert.ok(!JSON.stringify(R.view(g, 1)).includes('"ace"'));
  const hp = (s) => { const { p } = R.snap(g, s), k = p.findIndex((v, i) => i % 8 === 0 && v === 1 - s); return p[k + 7]; }; assert.equal(hp(0), 70); assert.equal(hp(1), -1); const plain = field(null).g; assert.equal(R.view(plain, 0).ace, undefined);
});

test('the accounts come from .env, whoever sits where, and it lasts over a restart', (t) => {
  assert.deepEqual(cfg.boost, [501, 777000]); const room = new Room({ game: 'respawn', mode: 'classic', host: 500 }), all = [0, 1].map(con); all.forEach((c) => enter(c, room)); assert.equal(db.user(501).boost, 0); room.start(); assert.deepEqual(room.g.ace, [1]); assert.deepEqual(room.view(all[1].user).g.ace, ['eyes'], 'it rests until they want it'); assert.equal(room.view(all[1].user).g.plain, true); assert.equal(room.view(all[0].user).g.plain, undefined); db.setBoost(501, true); room.boost(501, true); room.boost(500, true); assert.equal(room.view(all[1].user).g.plain, undefined); const on = (i) => room.view(all[i].user).g.ace; assert.deepEqual([on(0), on(1)], [undefined, ALL]); room.move(501, { a: 'auto', v: 1 }); assert.equal(room.view(all[1].user).g.robot, true); assert.equal(room.view(all[0].user).g.robot, undefined); room.move(500, { a: 'auto', v: 1 }); assert.equal(room.view(all[0].user).g.robot, undefined); room.move(501, { a: 'kit', c: ['eyes'] }); assert.deepEqual(on(1), ['eyes']); room.move(501, { a: 'kit', c: ALL }); room.move(501, { a: 'auto', v: 0 });
  all.forEach((c) => exit(c, false)); save(); room.still(); clearTimeout(room.timer); rooms.delete(room.code); load(); const r = rooms.get(room.code); t.after(() => r.close()); assert.deepEqual(r.g.ace, [1]);
  const other = new Room({ game: 'last', mode: 'classic', host: 501 }), c = con(1); t.after(() => other.close()); enter(c, other); other.start(); assert.equal(other.g.ace, undefined, 'the other games stay as they are');
});

// Everybody else gone, so that only the two of them count
const alone = (x) => { for (const i of R.all(x.g)) if (i > 1) x.g.st[i] = 2; return x; };

test('every card from the first round on, nothing to choose, and the others do not see it', () => {
  const rnd = rng(5), g = R.create(2, { ...R.modes.classic.opts, talk: 4 }, rnd); g.ace = [0]; const seen = []; for (let i = 0; i < 9000 && g.phase !== 'play'; i++) { R.tick(g, 50, rnd, []); if (g.phase === 'pick') seen.push(g.offer[0]); }
  assert.ok(seen.length && seen.every((o) => o === null)); assert.equal(g.cards[0].length, CARDS.length); assert.deepEqual(R.view(g, 0).cards[0], g.cards[0]); assert.deepEqual(R.view(g, 1).cards[0], ['thick', 'soft']); assert.equal(health(R.view(g, 1).cards[0]), health(g.cards[0]), 'the bar over their head is right for the others too'); assert.equal(g.hp[0], 120); assert.deepEqual(g.cards[1], []);
  const solo = R.create(2, { ...R.modes.last.opts, talk: 6 }, rng(6)); solo.ace = [1]; for (let i = 0; i < 9000 && solo.phase !== 'pick'; i++) R.tick(solo, 50, rnd, []); assert.ok(!solo.cards[1].includes('medic'), 'cards for teams are no use alone'); assert.ok(solo.cards[1].includes('hop'));
});

test('the weapon never runs empty and tools do not run out', () => {
  const x = field([0]), { g } = x; g.hp[1] = 1e6; for (let i = 0; i < 200; i++) { x.shoot(0); x.tick(); } assert.equal(g.mag[0], R.held(g, 0).mag); assert.ok(g.stat[0].dmg > R.held(g, 0).dmg * GUNS[0].mag * 3, `${g.stat[0].dmg}`); assert.equal(g.load[0], 0);
  g.tool[0] = 0; g.uses[0] = uses(0, [], ALL).n; let n = 0; const t0 = g.q; for (let i = 0; i < 400; i++) { if (R.use(g, 0, [Math.PI, 0.5])) n++; x.tick(); } assert.ok(n >= 6, `${n} grenades`); assert.ok(n <= (g.q - t0) / (ACE.soon * 0.95) + 1);
  for (const [i, t] of TOOLS.entries()) assert.ok(uses(i, [], ALL).wait <= Math.max(ACE.soon, t.wait), t.k);
});

test('whoever has it gets up alone and cannot be finished, not even as the last one', () => {
  const x = alone(field([0])), { g } = x; R.harm(g, 0, 9000, 1); assert.equal(g.st[0], 1, 'down, not out'); x.tick(4); assert.equal(g.phase, 'play', 'the round goes on'); R.harm(g, 0, 9000, 1); assert.equal(g.st[0], 1); const wait = R.snap(g, 0).me[10]; assert.ok(wait > 20 && wait <= 30, `${wait}`); x.tick(62); assert.equal(g.st[0], 0); assert.equal(g.hp[0], health(g.cards[0])); assert.equal(g.phase, 'play');
  const y = alone(field(null)); R.harm(y.g, 0, 900, 1); assert.equal(y.g.st[0], 2, 'everybody else is out as before'); y.tick(2); assert.equal(y.g.phase, 'after');
  const m = alone(field([0])); R.harm(m.g, 0, 9000, 1); R.harm(m.g, 1, 900, 0); assert.equal(m.g.st[1], 2, 'the last one of the others is out while they lie there'); m.tick(2); assert.equal(m.g.phase, 'after'); assert.equal(m.g.last.team, m.g.team[0], 'and the round is theirs');
});

test('a round always comes to an end, whatever two of them do', () => {
  const rnd = rng(8), g = R.create(2, { ...R.modes.duel.opts, talk: 2 }, rnd); g.ace = [0, 1]; for (let i = 0; i < 9000 && g.phase !== 'play'; i++) R.tick(g, 50, rnd, []); let n = 0; for (; n < 9000 && g.phase === 'play'; n++) R.tick(g, 50, rnd, []); assert.notEqual(g.phase, 'play'); assert.ok(n * 0.05 < 200, `${n * 0.05} seconds`);
});

test('the storm hardly hurts, their shots stay quiet and a scout does not find them', () => {
  const x = field([0]), { g } = x; g.storm = [[0, 500, 500, 1], [1, 500, 500, 1], [2, 500, 500, 0.5], [999, 500, 500, 0.4]]; x.tick(100); assert.ok(g.hp[0] > 95, `${g.hp[0]}`); assert.ok(g.hp[1] < 92, `${g.hp[1]}`);
  const y = field([0]); y.shoot(0); y.shoot(1); const s = y.g.fxq.filter((e) => e[0] === 's'); assert.deepEqual(s.map((e) => [e[1], e[4]]), [[0, 1], [1, undefined]]); assert.ok(!(y.g.bang[0] > 0)); assert.ok(y.g.bang[1] > 0); y.g.tool[1] = 6; y.g.uses[1] = 9; y.g.wait[1] = 0; R.use(y.g, 1, [0, 0]); assert.deepEqual(y.g.fxq.find((e) => e[0] === 'scout'), ['scout', 1, []]);
});

test('another weapon and tool in the middle of a round, for them alone', () => {
  const x = field([0]), { g } = x; assert.deepEqual(R.act(g, 0, { a: 'gun', c: 3 }), [{ e: 'pick' }]); assert.equal(g.gun[0], 3); assert.equal(g.mag[0], R.held(g, 0).mag); assert.deepEqual(R.act(g, 0, { a: 'tool', c: 4 }), [{ e: 'pick' }]); assert.equal(g.tool[0], 4);
  for (const m of [{ a: 'gun', c: 99 }, { a: 'gun', c: 1.5 }, { a: 'tool', c: -1 }, { a: 'gun', c: 3 }]) assert.deepEqual(R.act(g, 0, m), []); assert.deepEqual(R.act(g, 1, { a: 'gun', c: 3 }), []); assert.equal(g.gun[1], 0); g.opts = { ...g.opts, same: true }; assert.deepEqual(R.act(g, 0, { a: 'gun', c: 1 }), [], 'one weapon for all stays one weapon for all');
});

test('every part can be switched off by its owner and nobody else, and it rests while the computer plays', () => {
  const x = field([0]), { g } = x; assert.deepEqual(R.act(g, 1, { a: 'kit', c: ALL }), []); assert.equal(R.view(g, 1).ace, undefined); assert.deepEqual(R.act(g, 0, { a: 'kit', c: ['eyes', 'nonsense'] }), [{ e: 'pick' }]); assert.deepEqual(R.view(g, 0).ace, ['eyes']); assert.equal(R.held(g, 0).dmg, GUNS[0].dmg); assert.deepEqual(R.act(g, 0, { a: 'kit', c: ['eyes'] }), [], 'no news'); assert.deepEqual(R.act(g, 0, { a: 'kit', c: [] }), [], 'where the others are is always there'); assert.deepEqual(R.act(g, 0, { a: 'gun', c: 3 }), []);
  assert.deepEqual(JSON.parse(JSON.stringify(g.kit)), { 0: ['eyes'] }); R.act(g, 0, { a: 'kit', c: ALL.filter((k) => k !== 'cards') }); assert.equal(R.has(g, 0, 'gun'), true); g.auto[0] = true; assert.equal(R.has(g, 0, 'gun'), false); assert.equal(R.held(g, 0).dmg, GUNS[0].dmg);
});

test('Auto: the computer plays for them without the boost, finds everybody, and the switch is theirs alone', () => {
  const rnd = rng(12), cpu = [[1, 1, 1, 1], [1, 1, 1, 1, 1]], g = R.create(1, { ...R.modes.classic.opts, need: 2, sides: [0], cpu }, rnd); g.names = ['Meher']; assert.deepEqual(R.act(g, 0, { a: 'auto', v: 1 }), [], 'not without a head start'); g.ace = [0]; assert.deepEqual(R.act(g, 0, { a: 'auto', v: 1 }), [{ e: 'pick' }]); assert.deepEqual(R.act(g, 0, { a: 'auto', v: 1 }), [], 'no news');
  assert.equal(R.view(g, 0).robot, true); assert.equal(R.view(g, -1).robot, undefined); let n = 0; for (; n < 30000 && !g.over; n++) R.tick(g, 50, rnd, []); assert.ok(g.over); assert.ok(g.stat[0].out >= 2, `${g.stat[0].out} out`); assert.ok(g.cards[0].length < CARDS.length);
  const x = field([0]), y = x.g; R.act(y, 0, { a: 'auto', v: 1 }); x.tick(2); assert.equal(y.auto[0], true); const at = [y.b[0].x, y.b[0].z], w = y.warp[0]; assert.ok(R.walk(y, 0, at[0] + 1, y.b[0].y, 0, true, { r: y.r, w, p: 0, z: at[1] })); assert.deepEqual([y.b[0].x, y.b[0].z], at, 'the phone does not steer now'); for (const k of ALL) assert.equal(R.has(y, 0, k), k === 'eyes', `${k} while the computer plays`); assert.equal(R.held(y, 0).dmg, GUNS[0].dmg); assert.equal(health(y.cards[0]), 100); R.harm(y, 0, 40, 1); assert.ok(y.hp[0] <= 60);
  R.act(y, 0, { a: 'auto', v: 0 }); x.tick(2); assert.equal(y.auto[0], false); assert.ok(y.warp[0] > w); assert.equal(R.view(y, 0).robot, undefined); assert.deepEqual(JSON.parse(JSON.stringify(y.robot)), { 0: false }); assert.ok(R.has(y, 0, 'gun'), 'the boost is as they left it');
});

test('down is down: switching to Auto or to the boost while lying there gets nobody up', () => {
  for (const [rest, m, up] of [[true, { a: 'auto', v: 1 }, false], [true, { a: 'plain', v: 0 }, false], [false, { a: 'auto', v: 1 }, false], [false, null, true]]) {
    const rnd = rng(5), g = R.create(1, { ...R.modes.classic.opts, sides: [0], cpu: [[0, 0], [0, 0, 0]] }, rnd), run = (k) => { for (; k > 0; k--) R.tick(g, 50, rnd, []); }; g.names = ['Kabir']; g.ace = [0]; g.plain = { 0: rest };
    for (let i = 0; i < 9000 && g.phase !== 'play'; i++) run(1); run(40); R.harm(g, 0, 5000, -1); assert.equal(g.st[0], 1); if (m) R.act(g, 0, m, rnd); run(70); assert.equal(g.phase, 'play'); assert.equal(g.st[0], up ? 0 : 1, JSON.stringify([rest, m]));
  }
});

test('the owner has the head start without being named, until somebody says otherwise', () => {
  const ask = (env) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', "import { cfg } from './server/config.js'; console.log(JSON.stringify(cfg.boost));"], { cwd: path.join(import.meta.dirname, '..'), env: { PATH: process.env.PATH, ...env } }));
  assert.deepEqual(ask({}), []); assert.deepEqual(ask({ OWNER_ID: '7001' }), [7001]); assert.deepEqual(ask({ OWNER_ID: '7001', BOOST_IDS: '' }), []); assert.deepEqual(ask({ OWNER_ID: '7001', BOOST_IDS: '501,502' }), [501, 502]); assert.deepEqual(ask({ OWNER_ID: '0' }), [], 'computer players have no number');
});

test('switched off they play like everybody else and only see where the others are, and it comes back in the middle of a round', () => {
  const x = field([0]), { g } = x; g.cards[0] = ['hard']; R.act(g, 0, { a: 'kit', c: ALL }); assert.deepEqual(R.act(g, 1, { a: 'plain', v: 1 }), [], 'nobody else has a switch');
  assert.deepEqual(R.act(g, 0, { a: 'plain', v: 1 }), [{ e: 'pick' }]); assert.deepEqual(R.act(g, 0, { a: 'plain', v: 1 }), [], 'no news'); assert.deepEqual(R.view(g, 0).ace, ['eyes']); assert.equal(R.view(g, 0).plain, true); assert.equal(R.view(g, 1).plain, undefined);
  for (const k of ALL) assert.equal(R.has(g, 0, k), k === 'eyes', k); assert.equal(R.held(g, 0).dmg, arm(0, g.cards[0]).dmg); assert.ok(g.mag[0] <= R.held(g, 0).mag); assert.ok(g.hp[0] > 0);
  R.harm(g, 0, 40, 1); assert.ok(g.hp[0] <= 60, 'hurt like everybody'); const { p } = R.snap(g, 0), k = p.findIndex((v, i) => i % 8 === 0 && v === 1); assert.equal(p[k + 7], g.hp[1], 'and still sees how the others are');
  R.act(g, 0, { a: 'plain', v: 0 }); assert.deepEqual(R.view(g, 0).ace, ALL); assert.ok(g.cards[0].length > 10 && g.deck[0], 'the cards are there at once'); R.act(g, 0, { a: 'plain', v: 1 }); assert.deepEqual(g.cards[0].length, g.kept[0].length, 'and the own ones come back');
  R.act(g, 0, { a: 'auto', v: 1 }); assert.deepEqual(R.view(g, 0).ace, ['eyes'], 'Auto plays without it'); R.act(g, 0, { a: 'auto', v: 0 }); assert.deepEqual(R.view(g, 0).ace, ['eyes']);
  const solo = field([0]); R.act(solo.g, 0, { a: 'plain', v: 1 }); const t = fight(null, 0), y = (() => { const t0 = solo.g.q; for (let i = 0; i < 400 && solo.g.st[1] === 0; i++) { solo.shoot(0); solo.tick(); } return solo.g.q - t0; })(); assert.ok(Math.abs(t - y) < 0.3, `${y} against ${t}`);
});

test('switched off, health, harm, healing, cards, speed and the storm are the same as for everybody', () => {
  const live = (ace) => { const x = alone(field(ace)), { g } = x; if (ace) R.act(g, 0, { a: 'plain', v: 1 }); const out = [g.hp[0], health(g.cards[0]), R.held(g, 0), uses(g.tool[0], g.cards[0], R.boost(g, 0))]; R.harm(g, 0, 30, 1); out.push(g.hp[0]); for (let i = 0; i < 9; i++) { x.tick(20); out.push(g.hp[0]); } R.harm(g, 0, 900, 1); out.push(g.st[0]); return out; };
  assert.deepEqual(live([0]), live(null)); assert.equal(live([0])[0], 100);
  const storm = (ace) => { const x = field(ace), { g } = x; if (ace) R.act(g, 0, { a: 'plain', v: 1 }); g.storm = [[0, 500, 500, 1], [999, 500, 500, 0.4]]; x.tick(60); return g.hp[0]; }; assert.equal(storm([0]), storm(null)); assert.ok(storm([0]) < 100);
  const rnd = rng(5), g = R.create(2, { ...R.modes.classic.opts, talk: 4 }, rnd); g.ace = [0]; g.plain = { 0: true }; let offers = 0; for (let i = 0; i < 60000 && g.r < 2 && !g.over; i++) { R.tick(g, 50, rnd, []); if (g.phase === 'pick' && g.offer[0]) offers++; } assert.ok(offers > 0, 'they pick cards like everybody'); assert.ok(g.cards[0].length < 3);
});
