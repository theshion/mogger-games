// Hollow: a night in an old hotel. One guest is hollow, with a ghost inside. Everybody walks around at the same time.
// Whoever is taken comes back as an evil ghost (g.evil): it knows who is Hollow, wins and loses with them, and lies in the voice chat.
// Whoever is voted out stays with the guests, learns nothing and can only repair what breaks.
// The clock of the game is g.now in milliseconds, so a game that was saved goes on where it was.
import { ROOMS, DOORS, JOBS, MIRRORS, BELL, FUSES, VALVES, SEATS, POWERS, CLOSE, W, H, open, step, clear, nearest, roomAt, roomName } from '../../public/js/hollowmap.js';

export const min = 4, max = 12, phased = true, live = true, fill = 6;
export const times = [20, 30, 45, 60, 90], timeName = 'Seconds to vote';
export const modes = {
  classic: { name: 'Night shift', about: 'Do your work, find the Hollow, vote it out', opts: {} },
  quick: { name: 'Short night', about: 'Four jobs each, faster hands, shorter votes', opts: { short: true, time: 30 } },
  dark: { name: 'No power', about: 'You only see what your lantern reaches', opts: { dim: true } },
  hunt: { name: 'Infected', about: 'No votes. Whoever is caught hunts too. Last until dawn', opts: { hunt: true } },
};
export const rules = {
  more: ['One more Hollow', 'For big tables, from 7 players on'],
  silent: ['Keep it secret', 'Nobody is told if the one you threw out was Hollow'],
  plain: ['No special guests', 'Without the Medium and the Lamplighter'],
};
export const SPEED = 4.1, GHOST = 5.8, HUNTER = 3.85;
const TAKE = 1.7, REACH = 1.9, COLD = 60000, HOLD = 14000, NIGHT = 15 * 60e3, HUNT = 160e3, WET = 6500, DRY = 16000; // after a taking the Hollow leaves black footprints for a while
const EAR = 15, FLICK = 5000, SCARE = 5000, CALM = 35000, JAM = 9000, MARK = 10000, SALT = 75000, CARE = 45000, FULL = 100, WILL = FULL / 60000; // the other side: how far a thud is heard, how long things last, how fast the will of a lone ghost comes back
export const FACE = 20000, AGAIN = 28000; // how long a Hollow looks like somebody else, and how long until it can do so again
const fail = (text) => { throw new Error(text); };
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), r2 = (n) => Math.round(n * 100) / 100;
const list = (g) => g.roles.map((_, s) => s);
const bad = (g, s) => g.roles[s] === 'hollow';
const living = (g) => list(g).filter((s) => g.alive[s]);
const crew = (g) => living(g).filter((s) => !bad(g, s));
const evil = (g, s) => !!g.evil?.[s], side = (g, s) => s >= 0 && (evil(g, s) || (bad(g, s) && g.alive[s])), us = (g) => list(g).filter((s) => side(g, s)); // the Hollow and their ghosts
const salted = (g, x, y) => { const r = roomAt(x, y); return !!r && g.salt?.[r.id] > g.now; }, rate = (g) => WILL / (1 + 0.45 * Math.max(0, list(g).filter((s) => evil(g, s)).length - 1)); // many ghosts tire sooner
const shut = (g) => Object.keys(g.shut).map(Number);
const wears = (g, s) => (g.face?.[s] && g.face[s].until > g.now ? g.face[s] : null), looks = (g, x, s) => (x >= 0 && side(g, x) ? s : wears(g, s)?.o ?? s); // whom x takes s for. The Hollow and their ghosts are not fooled
const bared = (g, s) => { const f = g.face?.[s]; if (!f) return []; delete g.face[s]; (g.mask ||= [])[s] = g.now + AGAIN; return change(g, s, f.o, s); }; // the own face comes back
// Whoever sees it happen knows everything.
function change(g, s, a, b) {
  const who = crew(g).filter((x) => spots(g, x, s, 0)); for (const x of who) g.sus[x][s] += 90;
  return [{ e: 'face', s, a, b, x: r2(g.pos[s][0]), y: r2(g.pos[s][1]), only: [...new Set([...who, ...us(g)])] }];
}
const cooldown = (g) => (g.opts.hunt ? 2500 : (g.opts.short ? 14000 : 21000) - Math.max(0, g.n / g.first.length - 6) * 1500 + (g.first.length < 2 ? 0 : g.n < 11 ? 9000 : 4000)); // quicker when one Hollow has many guests against it

export function create(n, opts, rnd) {
  const all = Array.from({ length: n }, (_, s) => s), mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const order = mix(all), roles = Array(n).fill('guest'), many = opts.hunt ? 1 : Math.min((n >= 9 ? 2 : 1) + (opts.more && n >= 7 ? 1 : 0), Math.floor((n - 1) / 2));
  order.slice(0, many).forEach((s) => { roles[s] = 'hollow'; });
  if (!opts.plain && !opts.hunt) { if (n >= 5) roles[order[many]] = 'lamp'; if (n >= 6) roles[order[many + 1]] = 'medium'; }
  const seat = mix(SEATS);
  const jobs = all.map(() => { // each in another room where possible
    const out = [], rooms = new Set();
    for (const loose of [false, true]) for (const j of mix(JOBS.map((_, i) => i))) if (out.length < (opts.hunt ? 3 : opts.short ? 4 : 7) && !out.some((x) => x.j === j) && (loose || !rooms.has(JOBS[j].room))) { out.push({ j, ok: false }); rooms.add(JOBS[j].room); }
    return out;
  });
  const g = { n, opts, roles, first: order.slice(0, many), alive: all.map(() => true), known: all.map(() => true), pos: all.map((s) => [...seat[s]]), dir: all.map(() => 64), go: all.map(() => false), room: all.map(() => 1.5), warp: all.map(() => 1), work: all.map(() => null),
    jobs, now: 0, phase: 'role', until: 7000, night: opts.hunt ? HUNT - (n - 4) * 6500 : NIGHT, cool: all.map(() => 0), curse: 0, dark: false, cold: null, shut: {}, bodies: [], bells: all.map(() => 1), knock: all.map(() => 0), slam: all.map(() => 0), inside: all.map(() => -1),
    votes: all.map(() => null), meet: null, out: null, talk: [], mind: all.map(() => ({})), sus: all.map(() => all.map(() => 0)), saw: all.map(() => ({})), over: false, win: null, taken: all.map(() => 0), caught: all.map(() => 0),
    evil: all.map(() => false), by: all.map(() => -1), will: all.map(() => 0), used: all.map(() => 0), aid: all.map(() => 0), care: all.map(() => 0), haunt: {}, calm: {}, flick: {}, jam: {}, rest: {}, salt: {}, touch: {}, mark: null };
  return g;
}

// ---------------------------------------------------------------- who sees what
const shaky = (g, s) => (g.haunt?.[s]?.until > g.now ? 2.6 : g.roles[s] !== 'lamp' && g.flick?.[roomAt(...g.pos[s])?.id] > g.now ? 3 : 99); // haunted, or the lights blink
const lamp = (g, s) => (!g.alive[s] ? 99 : g.opts.hunt ? (bad(g, s) ? 5.8 : 6.4) : bad(g, s) || g.roles[s] === 'lamp' ? 7 : g.dark ? 1.9 : g.opts.dim ? 3.3 : 5.6);
export const light = (g, s) => (g.alive[s] && !bad(g, s) ? Math.min(lamp(g, s), shaky(g, s)) : lamp(g, s));
const sees = (g, s, x, y, more = 0) => { if (!g.alive[s]) return evil(g, s); const [a, b] = g.pos[s], d = Math.hypot(a - x, b - y); return d <= light(g, s) + more && (d < 1.1 || clear(a, b, x, y, shut(g))); };
function spots(g, s, o, more) { // does s see player o?
  if (s < 0) return false;
  if (!g.alive[s]) return evil(g, s) || (!g.alive[o] && !g.known[o]); // a guest who was voted out sees nobody but the dead everybody knows of
  if (g.inside[o] >= 0) return false;
  if (!g.alive[o]) return (g.roles[s] === 'medium' && far(g.pos[s], g.pos[o]) < 3.6) || (bad(g, s) && evil(g, o) && far(g.pos[s], g.pos[o]) < 7); // the Hollow see their ghosts
  return sees(g, s, ...g.pos[o], more);
}
// Sent many times a second: only what this seat can see.
export function snap(g, s) {
  const p = [], c = (n) => Math.round(n * 100);
  for (const o of g.phase === 'hide' && s >= 0 && bad(g, s) ? [] : list(g)) if (o !== s && (s < 0 ? g.alive[o] && g.phase !== 'roam' : spots(g, s, o, 0.9))) { const f = g.alive[o] && wears(g, o), v = [o, c(g.pos[o][0]), c(g.pos[o][1]), g.dir[o], (g.go[o] ? 1 : 0) | (g.alive[o] ? 0 : 2) | (g.work[o] ? 4 : 0) | (g.opts.hunt && bad(g, o) ? 8 : 0) | (evil(g, o) ? 16 : 0)]; if (f && side(g, s)) v.push(o, f.o); else if (f) { v[0] = f.o; v.push(f.id); } p.push(v); } // a borrowed face: the guests get that one, under a number that says nothing
  const h = s >= 0 && g.haunt?.[s]; if (h && h.until > g.now && far(g.pos[s], g.pos[h.by]) < 9) p.push([99, c(g.pos[h.by][0]), c(g.pos[h.by][1]), g.dir[h.by], 9]); // a monster without a name
  const hunt = s >= 0 && g.mark && g.mark.until > g.now && side(g, s) && g.alive[g.mark.o] ? [g.mark.o, c(g.pos[g.mark.o][0]), c(g.pos[g.mark.o][1])] : undefined, knows = s >= 0 && (side(g, s) || (g.roles[s] === 'medium' && g.alive[s]));
  const me = s < 0 ? null : [c(g.pos[s][0]), c(g.pos[s][1]), g.warp[s]];
  return { t: 'w', n: Math.round(g.now), p, me, k: hunt, b: g.bodies.filter((b) => s >= 0 && sees(g, s, b.x, b.y, 0.5)).map((b) => [b.s, c(b.x), c(b.y)]), f: (g.steps || []).filter((q) => s >= 0 && sees(g, s, q.x, q.y, 0.5)).map((q) => [c(q.x), c(q.y), q.d, Math.round((1 - (g.now - q.t) / DRY) * 100), ...(knows && q.v ? [1] : [])]) };
}
export function view(g, you) {
  const dead = you >= 0 && !g.alive[you], wraith = dead && evil(g, you), all = g.over || wraith, me = you >= 0, left = (t) => Math.max(0, Math.round(t - g.now)), pack = me && bad(g, you);
  return { n: g.n, opts: g.opts, phase: g.phase, left: left(g.until), night: left(g.night), over: g.over, win: g.win, why: g.why,
    role: me ? g.roles[you] : null, dead, alive: all || g.opts.hunt ? g.alive : g.known, roles: g.roles.map((r, s) => (g.over || s === you || (r === 'hollow' && (pack || wraith || g.opts.hunt)) || (g.out?.s === s && !g.opts.silent && r === 'hollow') ? r : null)),
    ghost: !dead ? null : wraith ? 'evil' : 'kind', evil: g.over || side(g, you) ? g.evil : null, by: g.over ? g.by : wraith && g.by[you] >= 0 ? g.by[you] : null, secret: wraith && g.known[you], will: wraith ? Math.floor(g.will[you]) : 0, rate: rate(g) * 1000, care: dead && !wraith ? left(g.care?.[you] || 0) : 0, salt: wraith ? ROOMS.flatMap((r, i) => (g.salt[r.id] > g.now ? [i] : [])) : null, used: g.over ? g.used : null, aid: g.over ? g.aid : null,
    jobs: me && !dead ? g.jobs[you].map(({ j, ok }) => ({ j, ok })) : [], done: bar(g), light: me ? light(g, you) : 0, speed: me ? legs(g, you) : SPEED,
    cool: pack ? left(g.cool[you]) : 0, curse: pack ? left(g.curse) : 0, face: pack && !dead && wears(g, you) ? { o: g.face[you].o, left: left(g.face[you].until) } : null, mask: pack ? left(g.mask?.[you] || 0) : 0, inside: me ? g.inside[you] : -1, bells: me ? g.bells[you] : 0, knock: me ? left(g.knock[you]) : 0, slam: me ? left(g.slam[you]) : 0,
    dark: g.dark, cold: g.cold && { left: left(g.cold.until), ok: g.cold.hold.map((t) => t > g.now) }, shut: shut(g),
    outs: g.outs || [], meet: g.meet, voted: g.votes.map((v) => v != null), votes: g.phase === 'out' || g.over ? g.votes : null, mine: me ? g.votes[you] : null, out: g.out, talk: g.talk.filter((t) => !t.side || g.over || side(g, you)), taken: g.over ? g.taken : null, caught: g.over ? g.caught : null };
}
export const seen = (e, you) => { if (e.only && !e.only.includes(you)) return null; const { only, ...rest } = e; return rest; };
export const span = () => 0;

// What the dead have left undone falls away, as soon as everybody knows that they are gone.
const bar = (g) => { const mine = g.jobs.flatMap((l, s) => ((g.opts.hunt ? g.first.includes(s) : bad(g, s)) ? [] : g.opts.hunt || g.known[s] ? l : l.filter((j) => j.ok))); return mine.length ? mine.filter((j) => j.ok).length / mine.length : 0; };
const legs = (g, s) => (!g.alive[s] ? GHOST : g.opts.hunt && bad(g, s) ? HUNTER : SPEED), pace = (g, s) => legs(g, s) * (g.haunt?.[s]?.until > g.now ? 0.6 : 1);
const roams = (g, s) => g.phase === 'roam' || (g.phase === 'hide' && !bad(g, s));

// ---------------------------------------------------------------- walking
// A phone says where its player is now. False = that is not possible, the phone has to go back.
export function walk(g, s, x, y, d, go) {
  if (![x, y, d].every(Number.isFinite) || !roams(g, s) || g.inside[s] >= 0) return false;
  const p = g.pos[s], way = Math.hypot(x - p[0], y - p[1]);
  g.dir[s] = Math.max(0, Math.min(255, Math.round(d))); g.go[s] = !!go;
  if (way > g.room[s] + 0.02) return false;
  if (x < 1 || y < 1 || x > W - 1 || y > H - 1) return false;
  if (g.alive[s] && way > 0) { const now = shut(g); if (!open(x, y) || !clear(p[0], p[1], x, y, inDoor(p, now) ? [] : now) || (now.length && !inDoor(p, now) && !open(x, y, now))) return false; }
  g.room[s] -= way; g.pos[s] = [r2(x), r2(y)];
  if (way > 0.05) g.work[s] = null;
  return true;
}
const inDoor = ([x, y], now) => now.some((i) => { const d = DOORS[i]; return x > d.x - 0.4 && x < d.x + d.w + 0.4 && y > d.y - 0.4 && y < d.y + d.h + 0.4; });
function put(g, s, x, y) { g.pos[s] = [r2(x), r2(y)]; g.warp[s]++; g.room[s] = 1; g.go[s] = false; g.work[s] = null; }

// ---------------------------------------------------------------- what players can do
const near = (g, s, p, d = REACH) => far(g.pos[s], [p.x, p.y]) <= d;
const nearDoor = ([x, y]) => { let best = -1, low = 3; DOORS.forEach((d, i) => { const a = Math.hypot(Math.max(d.x - x, 0, x - d.x - d.w), Math.max(d.y - y, 0, y - d.y - d.h)); if (a < low) { low = a; best = i; } }); return best; };
const facing = (g, room) => list(g).filter((s) => roomAt(...g.pos[s])?.id === room);

export function act(g, s, m, rnd) {
  if (g.over) fail('The game is over');
  const alive = g.alive[s], foe = bad(g, s);
  if (m.a === 'vote') {
    if (g.phase !== 'vote') fail('It is not time to vote');
    if (!alive) fail('Ghosts can not vote');
    if (m.to !== -1 && !(Number.isInteger(m.to) && g.alive[m.to])) fail('Pick somebody who is alive');
    if (g.votes[s] != null) fail('You have voted');
    g.votes[s] = m.to;
    const ev = [{ e: 'voted', s }];
    if (living(g).every((x) => g.votes[x] != null)) g.until = Math.min(g.until, g.now + 900);
    return ev;
  }
  if (!roams(g, s)) fail('Wait a moment');
  if (m.a === 'mirror') {
    if (!foe || !alive || g.opts.hunt) fail('You can not do that');
    if (g.inside[s] < 0) { const i = MIRRORS.findIndex((x) => near(g, s, x, 1.7)); if (i < 0) fail('Go to a mirror'); g.inside[s] = i; put(g, s, MIRRORS[i].x, MIRRORS[i].y); return [{ e: 'glass', s, i, only: [s] }]; }
    if (m.to === -1) { g.inside[s] = -1; put(g, s, ...g.pos[s]); return [{ e: 'glass', s, i: -1, only: [s] }]; }
    if (!MIRRORS[m.to] || MIRRORS[m.to].set !== MIRRORS[g.inside[s]].set) fail('This mirror does not lead there');
    g.inside[s] = m.to; put(g, s, MIRRORS[m.to].x, MIRRORS[m.to].y);
    return [{ e: 'glass', s, i: m.to, only: [s] }];
  }
  if (g.inside[s] >= 0) fail('Step out of the mirror first');
  if (m.a === 'open') { // starts to work: the others see that somebody is busy, true or not
    const i = JOBS.findIndex((j) => near(g, s, j));
    if (alive && (i >= 0 || near(g, s, FUSES) || VALVES.some((v) => near(g, s, v)))) g.work[s] = { t: g.now };
    else if (!alive) g.work[s] = { t: g.now };
    return [];
  }
  if (m.a === 'shut') { g.work[s] = null; return []; }
  if (m.a === 'job') {
    const job = g.jobs[s][m.i];
    if (!job || job.ok || foe || (!alive && !g.opts.hunt)) fail('That is not your job');
    if (!near(g, s, JOBS[job.j])) fail('Go closer');
    if (g.jam?.[job.j] > g.now) fail('It does not hold still. Wait a moment');
    if (!g.work[s] || g.now - g.work[s].t < 1200) fail('Not so fast');
    if (JOBS[job.j].kind === 'salt' && !g.opts.hunt) (g.salt ||= {})[JOBS[job.j].room] = g.now + SALT; // no ghost does anything in there for a while
    job.ok = true; g.work[s] = null;
    if (g.opts.hunt) g.night -= 25000 / (3 * (g.n - g.first.length)); // dawn comes sooner
    const ev = [{ e: 'job', s, only: [s] }, { e: 'bar' }];
    if (!g.opts.hunt && bar(g) >= 1) return [...ev, ...end(g, 'guests', 'jobs')];
    return ev;
  }
  if (m.a === 'fix') {
    if (!alive && (evil(g, s) || bad(g, s))) fail('You do not repair anything');
    if (!alive && g.care?.[s] > g.now) fail('Rest a moment');
    if (!alive) (g.care ||= [])[s] = g.now + CARE;
    if (m.k === 'dark') { if (!g.dark) fail('The light is on'); if (!near(g, s, FUSES)) fail('Go closer'); if (!g.work[s] || g.now - g.work[s].t < 700) fail('Not so fast'); g.dark = false; g.work[s] = null; g.curse = Math.max(g.curse, g.now + 20000); return [{ e: 'lit' }]; }
    if (!g.cold || !VALVES[m.i]) fail('Nothing to fix');
    if (!near(g, s, VALVES[m.i])) fail('Go closer');
    g.cold.hold[m.i] = g.now + HOLD;
    if (g.cold.hold.every((t) => t > g.now)) { g.cold = null; g.curse = Math.max(g.curse, g.now + 25000); return [{ e: 'warm' }]; }
    return [{ e: 'valve', i: m.i }];
  }
  if (m.a === 'take') {
    if (!foe || !alive) fail('You can not do that');
    if (g.phase !== 'roam') fail('Wait a moment');
    if (g.cool[s] > g.now) fail('Not yet');
    const o = m.to;
    if (!Number.isInteger(o) || !g.alive[o] || o === s || bad(g, o) || g.inside[o] >= 0) fail('Nobody to take');
    if (far(g.pos[s], g.pos[o]) > (g.opts.hunt ? 1.25 : TAKE) + 0.35 || !clear(...g.pos[s], ...g.pos[o], shut(g))) fail('Too far away');
    return take(g, s, o, rnd);
  }
  if (m.a === 'haunt') return haunt(g, s, m, rnd);
  if (m.a === 'face') { // looks like somebody else for a while
    if (!foe || !alive || g.opts.hunt) fail('You can not do that');
    if (g.phase !== 'roam') fail('Wait a moment');
    if (m.to === -1) { if (!wears(g, s)) fail('This is your own face'); return bared(g, s); }
    if (wears(g, s) || g.mask?.[s] > g.now) fail('Not yet');
    const o = m.to; if (!Number.isInteger(o) || o === s || !g.known[o] || bad(g, o)) fail('Pick a guest');
    (g.face ||= {})[s] = { o, until: g.now + FACE, id: 100 + rnd(9000) }; return change(g, s, s, o);
  }
  if (m.a === 'report') {
    if (!alive) fail('Ghosts can not call for help');
    const b = g.bodies.filter((x) => far(g.pos[s], [x.x, x.y]) < 3.2 && sees(g, s, x.x, x.y, 1)).sort((a, c) => far(g.pos[s], [a.x, a.y]) - far(g.pos[s], [c.x, c.y]))[0];
    if (!b) fail('Nobody lies here');
    return gather(g, s, b, rnd);
  }
  if (m.a === 'bell') {
    if (!alive || g.opts.hunt) fail('You can not do that');
    if (!near(g, s, BELL, 2.6)) fail('Go to the bell in the lobby');
    if (g.dark || g.cold) fail('Fix the hotel first');
    if (!g.bells[s]) fail('You have rung it already');
    if (g.now - g.roamed < 12000) fail('Wait a few seconds');
    g.bells[s]--;
    return gather(g, s, null, rnd);
  }
  if (m.a === 'curse') {
    if (!foe || !alive || g.opts.hunt) fail('You can not do that');
    if (g.curse > g.now) fail('Not yet');
    if (g.dark || g.cold) fail('One curse at a time');
    const room = ROOMS[m.to];
    if (m.k === 'dark') { g.dark = true; g.curse = g.now + 32000; return [{ e: 'dark' }]; }
    if (m.k === 'cold') { g.cold = { until: g.now + COLD, hold: [0, 0] }; g.curse = g.now + 40000; return [{ e: 'cold' }]; }
    if (!room) fail('Pick a room');
    if (m.k === 'doors') { DOORS.forEach((d, i) => { if (d.rooms.includes(room.id)) g.shut[i] = g.now + 9000; }); g.curse = g.now + 18000; return [{ e: 'doors', room: m.to }]; }
    if (m.k === 'knock') { g.curse = g.now + 10000; return [{ e: 'fake', s, room: m.to, only: us(g) }, ...thud(g, ...spot(m.to, rnd), rnd)]; }
    fail('Unknown curse');
  }
  if (m.a === 'slam') { // the Infected mode: shut a door behind you
    if (!g.opts.hunt || foe) fail('You can not do that');
    if (g.slam[s] > g.now) fail('Not yet');
    const i = nearDoor(g.pos[s]);
    if (i < 0) fail('Go to a door');
    g.shut[i] = g.now + 5000; g.slam[s] = g.now + 22000;
    return [{ e: 'slam', i }];
  }
  fail('Unknown move');
}
const spot = (i, rnd) => { const all = JOBS.filter((j) => j.room === ROOMS[i].id), j = all[rnd(all.length)]; return [j.x, j.y]; };
// Somebody falls: whoever is not far away hears it, and the room it came from. A false one sounds just the same. without: who saw it themselves
function thud(g, x, y, rnd, without = []) {
  const only = crew(g).filter((s) => far(g.pos[s], [x, y]) < EAR && !without.includes(s)); if (!only.length) return [];
  for (const s of only) { const b = g.mind[s]; if (b && !b.busy && !rnd(3)) { b.goal = { x, y }; b.rest = 0; } } // some computer players go and look
  return [{ e: 'thud', x: r2(x), y: r2(y), name: roomName(x, y), only }];
}
// What an evil ghost does to the living. It never touches them, and it can not vote.
function haunt(g, s, m, rnd) {
  const p = POWERS.find((q) => q.k === m.k), at = g.pos[s], o = m.to, need = (x, y) => { if (salted(g, x, y)) fail('The salt keeps you away'); };
  if (!evil(g, s) || g.opts.hunt) fail('You can not do that');
  if (!p) fail('Unknown power');
  if (g.phase !== 'roam') fail('Wait a moment');
  if (g.will[s] < p.cost) fail('Your will is too weak');
  if (p.near) { if (!Number.isInteger(o) || !g.alive[o] || bad(g, o) || far(at, g.pos[o]) > CLOSE + 0.8) fail('No guest is close enough'); need(...g.pos[o]); }
  const use = (who, ...ev) => { g.will[s] -= p.cost; g.used[s]++; for (const x of who) (g.touch[x] ||= []).push({ s, t: g.now, k: m.k }); return ev; };
  if (m.k === 'steps') { if (g.wet?.[o] > g.now) fail('They leave prints already'); (g.wet ||= {})[o] = g.now + WET; return use([o], { e: 'steps', s, to: o, only: us(g) }); }
  if (m.k === 'scare') { if (g.calm[o] > g.now) fail('Leave them alone for a while'); g.haunt[o] = { until: g.now + SCARE, by: s }; g.calm[o] = g.now + CALM; g.work[o] = null; return use([o], { e: 'scare', s, to: o, only: us(g) }, { e: 'boo', only: [o] }); }
  if (m.k === 'mark') { g.mark = { o, until: g.now + MARK }; return use([o], { e: 'mark', s, to: o, only: us(g) }); }
  if (m.k === 'flick') {
    const r = roomAt(...at); if (!r) fail('Fly into a room first'); need(...at); if (g.rest[r.id] > g.now) fail('The lights need a moment');
    g.flick[r.id] = g.now + FLICK; g.rest[r.id] = g.now + 20000; return use(facing(g, r.id).filter((x) => g.alive[x] && !bad(g, x)), { e: 'flick', s, room: ROOMS.indexOf(r), only: [...us(g), ...facing(g, r.id).filter((x) => g.alive[x] && !bad(g, x))] });
  }
  if (m.k === 'move') {
    const t = nearest(...at); if (!t) fail('Nothing here can be moved'); need(t.x, t.y); const id = t.k + t.i; if (g.rest[id] > g.now) fail('It needs a moment');
    g.rest[id] = g.now + 20000; if (t.k === 'door') { g.shut[t.i] = g.now + 6000; return use([], { e: 'slam', i: t.i }); }
    const by = crew(g).filter((x) => near(g, x, JOBS[t.i], 5)); g.jam[t.i] = g.now + JAM; for (const x of by) if (near(g, x, JOBS[t.i])) g.work[x] = null; return use(by.filter((x) => near(g, x, JOBS[t.i])), { e: 'jam', i: t.i, only: [...us(g), ...by] });
  }
  if (!ROOMS[m.i]) fail('Pick a room'); const [x, y] = spot(m.i, rnd); need(x, y);
  return use([], { e: 'fake', s, room: m.i, only: us(g) }, ...thud(g, x, y, rnd));
}

function take(g, s, o, rnd) {
  const pre = wears(g, s)?.o === o ? bared(g, s) : []; // nobody is taken by themselves
  const at = [...g.pos[o]], as = looks(g, -1, s), who = living(g).filter((x) => x !== s && x !== o && !bad(g, x) && (spots(g, x, o, 0) || spots(g, x, s, 0)));
  g.taken[s]++;
  g.cool[s] = g.now + cooldown(g);
  if (g.opts.hunt) {
    g.roles[o] = 'hollow'; g.caught[o] = Math.round(g.now); g.cool[o] = g.now + 5000; g.work[o] = null; g.mind[o] = {};
    const ev = [{ e: 'turn', s, to: o }];
    if (!crew(g).length) ev.push(...end(g, 'hollow', 'all'));
    return ev;
  }
  g.alive[o] = false; g.work[o] = null; g.mind[o] = {}; g.caught[o] = Math.round(g.now);
  g.bodies.push({ s: o, x: at[0], y: at[1], t: g.now });
  for (const x of new Set((g.touch[o] || []).filter((q) => g.now - q.t < 15000).map((q) => q.s))) g.aid[x]++; // a ghost had a hand in it
  g.evil[o] = true; g.by[o] = s; g.will[o] = 50; delete g.haunt[o]; if (g.mark?.o === o) g.mark = null;
  put(g, s, ...at); (g.wet ||= {})[s] = g.now + WET;
  for (const x of who) if (x !== as) g.sus[x][as] += 90;
  const ev = [...pre, { e: 'take', s, to: o, only: as === s ? [s, o, ...who] : [s, o] }, ...(as === s ? [] : [{ e: 'take', s: as, to: o, only: who }]), { e: 'gain', s, to: o, only: us(g).filter((x) => x !== s && x !== o) }, ...thud(g, ...at, rnd, who)];
  return [...ev, ...check(g)];
}
// Everybody to the lobby.
function gather(g, by, body, rnd) {
  g.known = [...g.alive]; g.phase = 'meet'; g.until = g.now + (g.opts.short ? 8000 : 11000); g.votes = g.votes.map(() => null); g.out = null; g.talk = [];
  const gone = g.bodies.map((b) => b.s);
  g.meet = { by, body: body ? body.s : null, room: body ? roomName(body.x, body.y) : null, ago: body ? Math.round((g.now - body.t) / 1000) : 0, gone };
  if (body) for (const s of living(g)) for (const [o, seen] of Object.entries(g.saw[s])) { const x = seen.filter((y) => y.r === g.meet.room && Math.abs(y.t - body.t) < 12000).at(-1); if (+o !== s && x) g.sus[s][o] += 2.6 - Math.abs(x.t - body.t) / 8000; }
  g.bodies = []; g.steps = []; g.wet = {}; g.dark = false; g.cold = null; g.shut = {}; g.inside = g.inside.map(() => -1);
  const seat = [...SEATS]; let k = rnd(12);
  for (const s of list(g)) { put(g, s, ...seat[k++ % 12]); g.mind[s] = {}; }
  g.haunt = {}; g.flick = {}; g.jam = {}; g.face = {}; g.mark = null; if (bar(g) >= 1) return [{ e: 'meet', s: by, body: g.meet.body }, ...end(g, 'guests', 'jobs')]; // only the dead had something left to do
  return [{ e: 'meet', s: by, body: g.meet.body }];
}
function count(g) {
  const n = Array(g.n + 1).fill(0);
  for (const s of living(g)) n[g.votes[s] == null || g.votes[s] < 0 ? g.n : g.votes[s]]++;
  const top = Math.max(...n), who = n.flatMap((x, i) => (x === top ? [i] : []));
  g.out = { s: who.length === 1 && who[0] < g.n ? who[0] : -1, tie: who.length > 1, left: 0 };
  if (g.out.s >= 0) { g.alive[g.out.s] = false; g.known[g.out.s] = false; g.caught[g.out.s] = Math.round(g.now); g.out.hollow = g.opts.silent ? null : bad(g, g.out.s);
    if (bad(g, g.out.s)) g.evil[g.out.s] = true; else for (const x of new Set((g.touch[g.out.s] || []).filter((q) => q.k === 'steps').map((q) => q.s))) g.aid[x]++; // framed
  }
  g.touch = {}; if (g.out.s >= 0) (g.outs ||= []).push(g.out.s);
  g.out.left = g.opts.silent ? null : living(g).filter((s) => bad(g, s)).length;
  g.phase = 'out'; g.until = g.now + 7500;
  return [{ e: 'out', ...g.out }];
}
function roam(g) {
  g.phase = 'roam'; g.roamed = g.now; g.meet = null; g.out = null; g.until = 0;
  for (const s of list(g)) { g.cool[s] = g.now + (g.opts.hunt ? 0 : Math.min(cooldown(g), 13000)); g.mind[s] = {}; g.saw[s] = {}; g.sus[s] = g.sus[s].map((x) => (x > 50 ? x : x * 0.6)); }
  g.curse = Math.max(g.curse, g.now + 14000); g.face = {}; g.mask = list(g).map(() => g.now + 12000);
}
function check(g) {
  if (g.over) return [];
  const a = living(g).filter((s) => bad(g, s)).length, b = crew(g).length;
  if (!a) return end(g, 'guests', 'found');
  if (!g.opts.hunt && bar(g) >= 1) return end(g, 'guests', 'jobs');
  if (a >= b && !g.opts.hunt) return end(g, 'hollow', 'taken');
  return [];
}
function end(g, win, why) { g.over = true; g.win = win; g.why = why; g.phase = 'end'; return [{ e: 'end', win, why }]; }

function trail(g) { // black footprints: they show where the Hollow went, not who it is
  if (g.steps?.length && g.steps[0].t < g.now - DRY) g.steps = g.steps.filter((q) => q.t >= g.now - DRY);
  for (const s of Object.keys(g.wet || {})) {
    if (g.wet[s] < g.now || g.inside[s] >= 0) { delete g.wet[s]; continue; }
    const at = g.pos[s], last = (g.steps ||= []).findLast((q) => q.s === +s); if (!last || far([last.x, last.y], at) > 0.55) g.steps.push({ s: +s, x: at[0], y: at[1], d: g.dir[s], t: g.now, v: bad(g, +s) ? 0 : 1 }); // v: made by a ghost
  }
}
// ---------------------------------------------------------------- time
export function tick(g, dt, rnd, auto = []) {
  const ev = [];
  if (g.over) return ev;
  if (!g.evil) Object.assign(g, { evil: list(g).map(() => false), by: list(g).map(() => -1), will: list(g).map(() => 0), used: list(g).map(() => 0), aid: list(g).map(() => 0), care: [], haunt: {}, calm: {}, flick: {}, jam: {}, rest: {}, salt: {}, touch: {} }); // a night that was saved before there were evil ghosts
  g.now += dt;
  for (const s of list(g)) g.room[s] = Math.min(1.9, g.room[s] + (dt / 1000) * pace(g, s) * 1.15);
  if (g.phase === 'role' && g.now >= g.until) {
    g.night += g.now;
    if (g.opts.hunt) { g.phase = 'hide'; g.until = g.now + 12000; g.night += 12000; ev.push({ e: 'hide' }); } else { roam(g); ev.push({ e: 'roam' }); }
  } else if (g.phase === 'hide' && g.now >= g.until) { roam(g); ev.push({ e: 'roam' }); }
  else if (g.phase === 'meet' && g.now >= g.until) { g.phase = 'vote'; g.until = g.now + (g.opts.talk || 45) * 1000; ev.push({ e: 'vote' }); }
  else if (g.phase === 'vote' && g.now >= g.until) ev.push(...count(g));
  else if (g.phase === 'out' && g.now >= g.until) { const e = check(g); if (e.length) return [...ev, ...e]; roam(g); ev.push({ e: 'roam' }); }
  if (g.phase === 'roam' || g.phase === 'hide') {
    let opened = false;
    for (const i of Object.keys(g.shut)) if (g.shut[i] <= g.now) { delete g.shut[i]; opened = true; }
    if (opened) ev.push({ e: 'open' });
    if (g.cold && g.now >= g.cold.until) return [...ev, ...end(g, 'hollow', 'cold')];
    for (const s of Object.keys(g.face || {})) if (g.face[s].until <= g.now) ev.push(...bared(g, +s));
    trail(g); if (g.phase === 'roam') for (const s of list(g)) if (evil(g, s)) g.will[s] = Math.min(FULL, g.will[s] + dt * rate(g));
    if (g.now >= g.night) return [...ev, ...end(g, 'guests', 'dawn')];
    if (!(g.beat = ((g.beat || 0) + 1) % 7)) watch(g, auto);
  }
  for (const s of auto) { if (g.over) break; think(g, s, dt, rnd, ev); }
  return ev;
}

// ---------------------------------------------------------------- computer players
const GX = W * 2, GY = H * 2, free = new Uint8Array(GX * GY);
for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) free[y * GX + x] = open(x / 2 + 0.25, y / 2 + 0.25) ? 1 : 0;
const ways = new Map();
const node = (x, y) => { // the nearest free point of the net
  const a = Math.floor(x * 2), b = Math.floor(y * 2);
  for (let r = 0; r < 4; r++) { let best = -1, low = 9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const n = (b + j) * GX + a + i, d = Math.hypot((a + i) / 2 + 0.25 - x, (b + j) / 2 + 0.25 - y); if (free[n] && d < low && clear(x, y, (a + i) / 2 + 0.25, (b + j) / 2 + 0.25)) { low = d; best = n; } } if (best >= 0) return best; }
  return -1;
};
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function way(x, y) { // how far every point is from (x, y)
  const to = node(x, y);
  if (ways.has(to)) return ways.get(to);
  const d = new Uint16Array(GX * GY).fill(65535), q = [to]; if (to >= 0) d[to] = 0;
  for (let i = 0; i < q.length; i++) { const n = q[i]; for (const [a, b] of AROUND) { const o = n + b * GX + a; if (free[o] && d[o] === 65535 && (!a || !b || (free[n + a] && free[n + b * GX]))) { d[o] = d[n] + 1; q.push(o); } } }
  if (ways.size > 400) ways.delete(ways.keys().next().value);
  ways.set(to, d);
  return d;
}
function follow(g, s, goal, dt) {
  const p = g.pos[s], v = (pace(g, s) * 0.94 * dt) / 1000, dist = far(p, [goal.x, goal.y]), now = shut(g);
  const toward = (x, y) => { const l = Math.hypot(x - p[0], y - p[1]) || 1, k = Math.min(1, v / l), q = g.alive[s] ? step(p, (x - p[0]) * k, (y - p[1]) * k, now) : [p[0] + (x - p[0]) * k, p[1] + (y - p[1]) * k]; const m = far(p, q); if (m > 0.001) { g.dir[s] = Math.round(((Math.atan2(q[1] - p[1], q[0] - p[0]) / (Math.PI * 2) + 1) % 1) * 255); g.pos[s] = [r2(q[0]), r2(q[1])]; } g.go[s] = m > 0.02; return m; };
  if (dist < 0.3) { g.go[s] = false; return true; }
  if (!g.alive[s]) { toward(goal.x, goal.y); return false; }
  const d = way(goal.x, goal.y); let n = node(...p);
  if (n < 0) { toward(goal.x, goal.y); return false; }
  if (d[n] === 65535) return true;
  let aim = null;
  for (let i = 0; i < 5; i++) { let best = n; for (const [a, b] of AROUND) { const o = n + b * GX + a; if (free[o] && d[o] < d[best] && (!a || !b || (free[n + a] && free[n + b * GX]))) best = o; } if (best === n) break; n = best; const t = [(n % GX) / 2 + 0.25, Math.floor(n / GX) / 2 + 0.25]; if (!aim || straight(p, t)) aim = t; else break; }
  const m = !aim || (dist < 1.2 && straight(p, [goal.x, goal.y])) ? toward(goal.x, goal.y) : toward(...aim), b = g.mind[s];
  b.stuck = m < v * 0.2 ? (b.stuck || 0) + dt : 0;
  if (b.stuck > 1200) { b.stuck = 0; if (dist < 1.6) return true; b.goal = null; }
  return false;
}
const straight = (a, b) => { const n = Math.ceil(far(a, b) / 0.25); for (let i = 1; i <= n; i++) if (!open(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false; return true; };

// What the computer players notice.
function watch(g, auto) {
  for (const s of auto) if (g.alive[s]) for (const who of living(g)) if (who !== s && spots(g, s, who, 0)) { const o = looks(g, s, who); if (o === s) continue; const a = (g.saw[s][o] ||= []), r = roomName(...g.pos[who]); if (a.at(-1)?.r === r && g.now - a.at(-1).from < 6000) a.at(-1).t = g.now; else a.push({ t: g.now, from: g.now, r }); if (a.length > 8) a.shift();
    if (g.wet?.[who] > g.now && !bad(g, s) && (bad(g, who) || g.roles[s] !== 'medium') && (g.noted ||= {})[`${s} ${o}`] !== g.wet[who]) { g.noted[`${s} ${o}`] = g.wet[who]; g.sus[s][o] += 1.9; } } // black footprints behind somebody, true or not
}
const pick = (a, rnd) => a[rnd(a.length)];
const after = (g, rnd, a, b) => g.now + a + rnd(b - a + 1);
const say = (g, s, text) => { g.talk.push({ s, text, ghost: !g.alive[s] }); };

function think(g, s, dt, rnd, ev) {
  const b = g.mind[s], name = (o) => g.names?.[o] || `Player ${o + 1}`;
  const run = (m) => { try { ev.push(...act(g, s, m, rnd)); return true; } catch { return false; } };
  if (g.phase === 'meet' || g.phase === 'vote') {
    if (!g.alive[s]) { if (evil(g, s)) lie(g, s, rnd, ev, name); return; }
    const top = list(g).filter((o) => o !== s && g.alive[o] && !(bad(g, s) && bad(g, o))).sort((x, y) => g.sus[s][y] - g.sus[s][x])[0], sure = top == null ? 0 : g.sus[s][top];
    if (b.say == null) { b.say = after(g, rnd, 2500, 16000); b.vote = 0; }
    if (g.now >= b.say) {
      b.say = Infinity;
      const was = Object.entries(g.saw[s]).filter(([o]) => g.alive[o]).sort((x, y) => y[1].at(-1).t - x[1].at(-1).t)[0];
      const line = !bad(g, s) && sure > 50 ? `I saw it. It is ${name(top)}` : !bad(g, s) && sure >= 2 ? `${name(top)} was near it` : was && rnd(3) ? `I was with ${name(was[0])}` : rnd(2) ? `I was in the ${pick(ROOMS, rnd).name}` : pick(['I saw nothing', 'No idea, I skip', 'Who was in the hall?', 'Where was everybody?'], rnd);
      say(g, s, line); ev.push({ e: 'talk', s });
      if (!bad(g, s) && sure >= 2 && sure <= 50) for (const o of living(g)) if (o !== s && o !== top) g.sus[o][top] += 1.7;
      if (!bad(g, s) && sure > 50) for (const o of living(g)) if (o !== s && o !== top) g.sus[o][top] += 2.4;
    }
    if (g.phase !== 'vote' || g.votes[s] != null) return;
    b.vote ||= after(g, rnd, 5000, Math.max(6000, Math.min(19000, (g.opts.talk || 45) * 600)));
    if (g.now < b.vote) return;
    const counts = list(g).map((o) => living(g).filter((x) => g.votes[x] === o).length);
    if (bad(g, s)) { const o = list(g).filter((x) => g.alive[x] && !bad(g, x)).sort((x, y) => counts[y] - counts[x])[0]; return run({ a: 'vote', to: counts[o] || !rnd(3) ? o : -1 }); }
    return run({ a: 'vote', to: sure >= 1.8 || (sure > 0.9 && !rnd(2)) ? top : -1 });
  }
  if (!roams(g, s)) return;
  const me = g.pos[s], sight = living(g).filter((o) => o !== s && spots(g, s, o, 0));
  if (b.busy) { // at work
    g.go[s] = false;
    if (g.now < b.busy) return;
    b.busy = 0;
    const x = b.then; b.goal = null; b.then = null;
    if (x) { if (!g.work[s]) g.work[s] = { t: g.now - 3000 }; run(x); }
    g.work[s] = null; b.rest = after(g, rnd, 200, 1500);
    return;
  }
  if (g.opts.hunt) return bad(g, s) ? chase(g, s, dt, rnd, sight, run) : flee(g, s, dt, rnd, sight, run);
  if (g.alive[s]) {
    const body = g.bodies.find((x) => far(me, [x.x, x.y]) < 3 && sees(g, s, x.x, x.y));
    if (body && (!bad(g, s) || (b.fake === body.s && sight.length))) {
      b.shock ||= after(g, rnd, 500, 1400);
      if (g.now >= b.shock) { for (const o of sight) if (far(g.pos[o], [body.x, body.y]) < 5 && g.now - body.t < 9000 && looks(g, s, o) !== s) g.sus[s][looks(g, s, o)] += 2.6; return void run({ a: 'report' }); }
    }
    if (bad(g, s)) {
      const prey = sight.filter((o) => !bad(g, o)).sort((x, y) => far(me, g.pos[x]) - far(me, g.pos[y]))[0], ready = g.cool[s] - g.now;
      if (prey != null && ready < 2500) {
        const others = crew(g).filter((o) => o !== prey && (spots(g, o, prey, 0) || spots(g, o, s, 0))).length;
        if (others <= (g.dark && !rnd(40) ? 1 : 0)) {
          if (ready <= 0 && far(me, g.pos[prey]) <= TAKE && clear(...me, ...g.pos[prey], shut(g))) { if (run({ a: 'take', to: prey })) { b.goal = null; b.rest = 0; b.fake = rnd(4) ? -1 : prey; } return; }
          follow(g, s, { x: g.pos[prey][0], y: g.pos[prey][1] }, dt); return;
        }
      }
      if (!wears(g, s) && !(g.mask?.[s] > g.now) && ready < 7000 && !rnd(160) && !crew(g).some((o) => spots(g, o, s, 0))) { const o = list(g).filter((x) => x !== s && g.known[x] && !bad(g, x)); if (o.length) run({ a: 'face', to: pick(o, rnd) }); }
      if (g.now >= g.curse && !g.dark && !g.cold) { b.curse ||= after(g, rnd, 4000, 26000); if (g.now >= b.curse) { b.curse = 0; const k = pick(['dark', 'dark', 'cold', 'doors', 'knock'], rnd); run({ a: 'curse', k, to: rnd(ROOMS.length) }); } }
    } else {
      if (g.cold && b.cold == null) { const order = crew(g).sort((x, y) => far(g.pos[x], [VALVES[0].x, VALVES[0].y]) - far(g.pos[y], [VALVES[0].x, VALVES[0].y])), i = order.indexOf(s); b.cold = i < Math.ceil(order.length / 2) ? 0 : 1; b.goal = null; b.go = after(g, rnd, 300, 2500); }
      if (!g.cold && b.cold != null) { b.cold = null; b.goal = null; }
      if (b.cold != null) { if (g.now >= b.go && follow(g, s, VALVES[b.cold], dt)) { if (g.cold.hold[b.cold] < g.now + 3000) { g.work[s] = { t: g.now }; b.busy = g.now + 1600; b.then = { a: 'fix', k: 'cold', i: b.cold }; } } return; }
      if (g.dark && b.dark == null) { b.dark = rnd(3) === 0; b.goal = null; }
      if (!g.dark) b.dark = null;
      if (b.dark) { if (follow(g, s, FUSES, dt)) { g.work[s] = { t: g.now }; b.busy = after(g, rnd, 2500, 4500); b.then = { a: 'fix', k: 'dark' }; } return; }
    }
  } else return evil(g, s) ? spook(g, s, dt, rnd, run) : mend(g, s, dt, rnd);
  if (g.now < (b.rest || 0)) { g.go[s] = false; return; }
  if (!b.goal) {
    const todo = g.jobs[s].map((x, i) => ({ ...x, i })).filter((x) => !x.ok), real = !bad(g, s) && todo.length;
    if (real) { const near = todo.sort((x, y) => far(me, [JOBS[x.j].x, JOBS[x.j].y]) - far(me, [JOBS[y.j].x, JOBS[y.j].y]))[rnd(Math.min(2, todo.length))]; b.goal = { x: JOBS[near.j].x, y: JOBS[near.j].y, job: near.i }; } else { const j = pick(JOBS, rnd); b.goal = { x: j.x, y: j.y }; }
  }
  if (follow(g, s, b.goal, dt) && b.goal) { g.work[s] = { t: g.now }; b.busy = after(g, rnd, 7500, 15000); b.then = b.goal.job != null ? { a: 'job', i: b.goal.job } : null; }
}
function lie(g, s, rnd, ev, name) { // an evil ghost at the table blames somebody who did nothing
  const b = g.mind[s]; if (b.say == null) b.say = rnd(2) ? after(g, rnd, 5000, 20000) : Infinity; if (g.now < b.say) return; b.say = Infinity;
  const o = pick(crew(g), rnd); if (o == null) return; say(g, s, pick([`${name(o)} was behind me`, `Look at ${name(o)}, there were footprints`, `It was ${name(o)}, trust me`], rnd)); ev.push({ e: 'talk', s });
  for (const x of crew(g)) if (x !== o) g.sus[x][o] += 0.5;
}
function spook(g, s, dt, rnd, run) { // an evil ghost: stays near a guest, best one who is alone with a Hollow not far away
  const b = g.mind[s], all = crew(g); if (!all.length) return;
  if (b.prey == null || !g.alive[b.prey] || g.now > b.swap) { const foes = living(g).filter((x) => bad(g, x)), worth = (o) => Math.min(...foes.map((x) => far(g.pos[x], g.pos[o]))) + 7 * all.filter((x) => x !== o && far(g.pos[x], g.pos[o]) < 7).length + rnd(12); b.prey = all.map((o) => [worth(o), o]).sort((x, y) => x[0] - y[0])[0][1]; b.swap = after(g, rnd, 14000, 30000); b.off = [rnd(30) / 10 - 1.5, rnd(30) / 10 - 1.5]; }
  const o = b.prey, [x, y] = g.pos[o]; follow(g, s, { x: Math.max(2, Math.min(W - 2, x + b.off[0])), y: Math.max(2, Math.min(H - 2, y + b.off[1])) }, dt);
  b.next ||= after(g, rnd, 5000, 15000); if (g.now < b.next || far(g.pos[s], [x, y]) > 4) return;
  const near = living(g).some((q) => bad(g, q) && far(g.pos[q], [x, y]) < 12), seen = all.some((q) => q !== o && far(g.pos[q], [x, y]) < 6), k = near && !seen ? pick(['mark', 'flick', 'scare'], rnd) : seen ? pick(['steps', 'steps', 'flick', 'move'], rnd) : pick(['knock', 'move', 'mark', 'scare'], rnd);
  if (run({ a: 'haunt', k, to: o, i: rnd(ROOMS.length) })) { b.next = after(g, rnd, 9000, 26000); b.swap = Math.min(b.swap, g.now + 8000); } else b.next = g.now + 2500;
}
function mend(g, s, dt, rnd) { // voted out: repairs what it can, otherwise drifts about
  const b = g.mind[s], i = g.cold ? g.cold.hold.findIndex((t) => t < g.now + 2000) : -1, at = bad(g, s) ? null : i >= 0 ? VALVES[i] : g.dark ? FUSES : null, m = i >= 0 ? { a: 'fix', k: 'cold', i } : { a: 'fix', k: 'dark' };
  if (at && g.care[s] <= g.now) { if (follow(g, s, at, dt)) { b.mend ||= after(g, rnd, 1500, 3500); g.work[s] ||= { t: g.now }; if (g.now >= b.mend) { b.mend = 0; try { act(g, s, m, rnd); } catch { /* somebody was faster */ } } } return; }
  b.mend = 0; if (!b.goal) { const j = pick(JOBS, rnd); b.goal = { x: j.x, y: j.y }; } if (follow(g, s, b.goal, dt)) b.goal = null;
}
function chase(g, s, dt, rnd, sight, run) {
  const b = g.mind[s], me = g.pos[s], prey = sight.filter((o) => !bad(g, o)).sort((x, y) => far(me, g.pos[x]) - far(me, g.pos[y]))[0];
  if (prey != null) { b.last = { x: g.pos[prey][0], y: g.pos[prey][1] }; b.lose = g.now + 3500; if (far(me, g.pos[prey]) < 1.25 && g.cool[s] <= g.now) return void run({ a: 'take', to: prey }); follow(g, s, b.last, dt); return; }
  if (b.last && g.now < b.lose) { if (follow(g, s, b.last, dt)) b.last = null; return; }
  if (!b.goal) { const j = pick(JOBS, rnd); b.goal = { x: j.x, y: j.y }; }
  if (follow(g, s, b.goal, dt)) b.goal = null;
}
function flee(g, s, dt, rnd, sight, run) {
  const b = g.mind[s], me = g.pos[s], foe = sight.filter((o) => bad(g, o)).sort((x, y) => far(me, g.pos[x]) - far(me, g.pos[y]))[0];
  if (foe != null) {
    if (far(me, g.pos[foe]) < 3.4 && g.slam[s] <= g.now && nearDoor(me) >= 0 && !rnd(12)) run({ a: 'slam' });
    if (!b.run || g.now > b.run) { // the place that is far from the hunter and not behind them
      const d = JOBS.map((j) => ({ x: j.x, y: j.y })).map((p) => ({ ...p, v: way(p.x, p.y)[node(...g.pos[foe])] - 1.15 * way(p.x, p.y)[node(...me)] + rnd(8) })).sort((x, y) => y.v - x.v)[0];
      b.goal = d; b.run = g.now + 1500;
    }
  }
  if (g.now < (b.rest || 0) && foe == null) { g.go[s] = false; return; }
  if (!b.goal) { const todo = g.jobs[s].map((x, i) => ({ ...x, i })).filter((x) => !x.ok), t = todo.length ? pick(todo, rnd) : null, j = t ? JOBS[t.j] : pick(JOBS, rnd); b.goal = { x: j.x, y: j.y, job: t?.i }; }
  if (follow(g, s, b.goal, dt) && b.goal) { if (b.goal.job != null && foe == null) { g.work[s] = { t: g.now }; b.busy = after(g, rnd, 3500, 6500); b.then = { a: 'job', i: b.goal.job }; } else b.goal = null; }
}

// ---------------------------------------------------------------- words and results
// Ghosts may talk too, they do in the voice chat as well. own: only for the Hollow and their ghosts
export function speak(g, s, text, own = false) {
  if (!['meet', 'vote', 'out'].includes(g.phase) && !g.over) fail('Talk when everybody is together');
  if (own && !side(g, s)) fail('You are with the guests');
  g.talk.push({ s, text, ghost: !g.alive[s] && !g.over, ...(own && !g.over ? { side: true } : {}) });
  if (g.talk.length > 60) g.talk.shift();
  const t = text.toLowerCase(); // the computer players listen when a name is said
  if (own) return [{ e: 'talk', s, only: us(g) }];
  if (g.alive[s] && g.names) for (const o of living(g)) if (o !== s && g.names[o].length > 1 && t.includes(g.names[o].toLowerCase())) for (const x of living(g)) if (x !== s && x !== o) g.sus[x][o] += 0.7;
  return [{ e: 'talk', s }];
}
export const ready = () => false;
export const forced = () => null;
export const through = (g, s) => !g.opts.hunt && !g.alive[s]; // whose game is over for good
export function result(g) {
  if (!g.over) return null;
  const hollow = g.opts.hunt ? g.first : list(g).filter((s) => bad(g, s) || evil(g, s)), rest = list(g).filter((s) => !hollow.includes(s));
  if (g.win === 'hollow') return [hollow, rest];
  if (g.opts.hunt) { const last = rest.filter((s) => !bad(g, s)); return [last, list(g).filter((s) => !last.includes(s))].filter((x) => x.length); }
  return [rest, hollow];
}
