// Blackout Run. The room supplies elapsed time and seats currently under computer control.
import {
  body,
  street,
  STEP,
  atBox,
  near,
  garden,
  yardStep,
  runStep,
  clamp,
  hit,
  laneHit,
  hazardFront,
  POWER,
  JUMP,
  ACTION,
  DASH,
} from '../../public/js/blackout/street.js';
export const min = 1,
  max = 8,
  fill = 8,
  autoFill = true,
  live = true,
  phased = true,
  times = [],
  rules = {};
export const modes = {
  classic: { name: 'Three nights', about: 'Three dares, three escapes. Highest score wins.', opts: { rounds: 3 } },
  quick: { name: 'One dare', about: 'One spin and a sprint down the street.', opts: { rounds: 1 } },
  rush: { name: 'Hot pursuit', about: 'Five nights. Faster pursuit and more roadblocks.', opts: { rounds: 5, hard: true } },
};
export const seen = (e) => e,
  span = () => 0;
export function act() {
  throw new Error('Use the street controls');
}
const list = (n) => Array.from({ length: n }, (_, i) => i);
const still = () => ({ x: 0, y: 0, d: 0 });
function phase(g, name, seconds) {
  g.phase = name;
  g.duration = seconds;
  g.elapsed = 0;
  g.cmd = list(g.n).map(still);
  g.last = list(g.n).map(() => -1);
}
function night(g, rnd) {
  g.round++;
  g.road = street(g.round, g.hard, rnd);
  g.players = list(g.n).map((i) => body(i, g.n));
  g.brains = list(g.n).map((i) => ({
    wait: 0,
    x: 0,
    aim: 0,
    next: -1,
    skill: 0.24 + rnd(53) / 100 + 0.035 * g.round,
    delay: 0.2 + rnd(65) / 100,
  }));
  g.chosen = -1;
  g.switched = false;
  g.flash = null;
  g.pulse = 0;
  g.nextFlash = 3.2;
  g.finishers = [];
  g.scores = list(g.n).map(() => 0);
  phase(g, 'circle', g.round === 0 ? 5 : 2.4);
}
export function create(n, opts, rnd) {
  const g = {
    n,
    round: -1,
    rounds: opts.rounds || 3,
    hard: !!opts.hard,
    used: [],
    bank: 0,
    total: list(n).map(() => 0),
    escapes: list(n).map(() => 0),
    over: false,
  };
  night(g, rnd);
  return g;
}
export function walk(g, s, x, y, d) {
  if (!g.cmd[s] || ![x, y].every((v) => Number.isFinite(v) && Math.abs(v) <= 1) || !Number.isInteger(d) || d < 0 || d > 7)
    return true;
  g.cmd[s] = { x, y, d: g.cmd[s].d | d };
  g.last[s] = g.elapsed;
  return true;
}
function choose(g, rnd, auto) {
  const playing = list(g.n).filter((i) => !auto.has(i));
  const pool = playing.length ? playing : list(g.n);
  let free = pool.filter((i) => !g.used.includes(i));
  if (!free.length) {
    g.used = [];
    free = pool;
  }
  g.chosen = free[rnd(free.length)];
  g.used.push(g.chosen);
  phase(g, 'spin', 4.6);
}
function yard(g) {
  // The chosen player always starts opposite the breaker.
  for (let i = 0; i < g.n; i++) {
    const j = (i - g.chosen + g.n) % g.n;
    Object.assign(g.players[i], { x: j ? Math.ceil(j / 2) * (j % 2 ? 1 : -1) * 1.07 : 0, z: -0.45 - 0.5 * (j % 2), yaw: Math.PI });
  }
  phase(g, 'yard', 10);
}
function startRun(g) {
  for (const [i, p] of g.players.entries()) {
    Object.assign(p, { x: (i - (g.n - 1) / 2) * 1.1, z: 0, yaw: 0, speed: 0 });
  }
  phase(g, 'run', g.road.length / 7 + 5);
}
function bot(g, s, p, rnd) {
  const b = g.brains[s],
    c = still();
  if (g.phase === 'yard') {
    if (g.elapsed < b.delay) return c;
    const pt = s === g.chosen ? POWER : garden[(s + g.round) % garden.length];
    if (!near(p, pt, 0.85)) {
      c.x = clamp(p.x - pt.x, -1, 1);
      c.y = clamp(pt.z - p.z, -1, 1);
    } else if (g.elapsed > 3.3 + b.delay) c.d = ACTION;
    return c;
  }
  if (g.phase !== 'run' || g.elapsed < b.delay) return c;
  if ((b.wait -= STEP) > 0) {
    c.x = b.x;
    return c;
  }
  b.wait = 0.102 + rnd(17) / 100;
  const ob = g.road.blocks.slice(p.next).find((o) => p.z - o.z > 0);
  const l = g.road.lights[p.pick],
    smart = rnd(100) < 100 * b.skill;
  if (l && p.pick !== b.next && p.z - l.z < 10) {
    b.next = p.pick;
    b.aim = smart ? l.x : clamp(p.x + rnd(5) - 2, -4, 4);
  }
  if (ob && p.z - ob.z < 9 && ob.van && Math.abs(b.aim - ob.x) < 1.5 && smart) b.aim = ob.x + (ob.x > 0 ? -2.25 : 2.25);
  if (g.flash && laneHit(b.aim, g.flash.x) && smart) b.aim = g.flash.x + (g.flash.x > 0 ? -2.3 : 2.3);
  b.x = c.x = clamp((b.aim - p.x) * 1.2, -1, 1);
  if (
    g.road.blocks.slice(p.next).some((o) => !o.van && p.z - o.z > 0 && p.z - o.z < 3.8 && Math.abs(p.x - o.x) < o.w + 0.7) &&
    smart
  )
    c.d |= JUMP;
  if (!p.cool && rnd(100) < 6 * b.skill * b.skill) c.d |= DASH;
  return c;
}
function race(g, auto, rnd) {
  if (g.elapsed >= g.nextFlash) {
    const active = g.players.filter((p) => !p.place);
    if (active.length) {
      const target = active[rnd(active.length)];
      g.flash = { x: target.x, at: g.elapsed + (g.hard ? 0.89 : 1.21) };
    }
    g.nextFlash += g.hard ? 2.85 : 3.95;
  }
  const fire = g.flash && g.elapsed >= g.flash.at;
  const arrivals = [];
  for (const [i, p] of g.players.entries()) {
    if (p.place) continue;
    const cmd = controls(g, i, p, auto, rnd);
    runStep(p, cmd, g.road);
    if (fire && laneHit(p.x, g.flash.x)) hit(p, 3);
    if (-p.z < hazardFront(g.elapsed, g.hard) && !p.caught) {
      p.caught++;
      p.dash = 1.35;
      p.stun = 0;
    }
    if (-p.z >= g.road.length) arrivals.push(i);
  }
  if (fire) {
    g.pulse++;
    g.flash = null;
  }
  // Resolve same-step finishes by fractional crossing time.
  arrivals.sort((a, b) => {
    const fraction = (s) => (-g.players[s].z - g.road.length) / g.players[s].speed;
    return fraction(b) - fraction(a);
  });
  for (const s of arrivals) {
    const p = g.players[s];
    p.place = g.finishers.push(s);
    p.speed = 0;
    p.yaw = 0;
    p.y = 0;
    p.grounded = true;
    p.z = -g.road.length - 2;
    g.duration = Math.min(g.duration, g.elapsed + 5);
  }
}
function controls(g, s, p, auto, rnd) {
  if (auto.has(s)) return bot(g, s, p, rnd);
  return g.elapsed - g.last[s] < 0.45 ? g.cmd[s] : still();
}
export function points(g, p) {
  const meters = Math.min(g.road.length, Math.max(0, Math.floor(-p.z)));
  return Math.max(
    0,
    meters + (p.place ? 30 + (g.n - p.place) * 6 : 0) + p.loot * 5 + (p.charge ? 8 : 0) - p.hits * 4 - p.caught * 25
  );
}
function board(g) {
  for (const [s, p] of g.players.entries()) {
    g.scores[s] = points(g, p);
    g.total[s] += g.scores[s];
    if (p.place) g.escapes[s]++;
  }
  g.ranks = list(g.n).sort(
    (a, b) =>
      g.total[b] - g.total[a] ||
      g.escapes[b] - g.escapes[a] ||
      g.scores[b] - g.scores[a] ||
      (g.players[a].place || 99) - (g.players[b].place || 99)
  );
  g.winner = g.ranks[0];
  phase(g, 'board', 5);
}
function step(g, rnd, auto) {
  g.elapsed += STEP;
  const due = g.elapsed + 1e-7 >= g.duration;
  switch (g.phase) {
    case 'circle':
      if (due || g.cmd.some((c) => c.d & ACTION)) choose(g, rnd, auto);
      break;
    case 'spin':
      if (due) yard(g);
      break;
    case 'yard': {
      for (const [i, p] of g.players.entries()) {
        const c = controls(g, i, p, auto, rnd);
        yardStep(p, c);
        if (i === g.chosen) {
          if (atBox(p) && c.d & ACTION) {
            g.switched = true;
            p.charge = 1;
          }
        } else if (garden.some((l) => near(p, l, 0.85))) p.charge = 1;
      }
      if (due || g.switched) {
        for (const p of g.players) p.speed = 0;
        phase(g, 'trip', 2.1);
      }
      break;
    }
    case 'trip':
      if (due) startRun(g);
      break;
    case 'run':
      race(g, auto, rnd);
      if (due || g.finishers.length === g.n) board(g);
      break;
    case 'board':
      if (due) {
        if (g.round + 1 === g.rounds) g.over = true;
        else night(g, rnd);
      }
  }
  for (const c of g.cmd) c.d = 0;
}
export function tick(g, dt, rnd, bots = []) {
  const before = g.phase,
    round = g.round,
    auto = new Set(bots);
  g.bank += dt / 1000;
  while (!g.over && g.bank + 1e-9 >= STEP) {
    g.bank -= STEP;
    step(g, rnd, auto);
  }
  return g.over || round !== g.round || before !== g.phase ? [{ e: 'blackout', phase: g.phase }] : [];
}
const cm = (n) => Math.round(n * 100);
export function snap(g, s) {
  return {
    t: 'w',
    phase: g.phase,
    round: g.round,
    chosen: g.chosen,
    elapsed: cm(g.elapsed),
    duration: cm(g.duration),
    pulse: g.pulse,
    flash: g.flash && [cm(g.flash.x), cm(g.flash.at)],
    switched: g.switched,
    p: g.players.map((p) => [
      cm(p.x),
      cm(p.y),
      cm(p.z),
      cm(p.yaw),
      cm(p.speed),
      p.hits,
      p.injury,
      p.caught,
      p.loot,
      p.charge,
      p.place,
      cm(p.stun),
      cm(p.dash),
    ]),
    me: g.players[s] && { ...g.players[s] },
  };
}
export function view(g, s) {
  const { round, rounds, hard, phase, total, scores, road, ranks, winner, escapes } = g;
  return { round, rounds, hard, phase, total, scores, road, ranks, winner, escapes, frame: snap(g, s) };
}
export const result = (g) => (g.over ? g.ranks.map((s) => [s]) : null);
