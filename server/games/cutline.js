// The live room supplies elapsed time and seat ownership. All game time is serializable.
import {
  arenas,
  map,
  tracks,
  body,
  spawn,
  integrate,
  STEP,
  dist,
  tileAt,
  paneAt,
  GLASS,
  RISE,
  light,
  flood,
  covered,
  signs,
  rotor,
  beam,
  inBox,
  clamp,
} from '../../public/js/show/course.js';
import { think } from './cutline-bots.js';

export const min = 1,
  max = 30,
  fill = 30,
  autoFill = true,
  live = true,
  phased = true;
export const modes = {
  classic: { name: 'Full show', about: 'Seven rounds · 17 min · Ghosts can return', opts: {} },
  quick: { name: 'Short show', about: 'Three rounds · 4 min · Ghosts can return', opts: { short: true } },
  single: { name: 'One life', about: 'One mistake turns you into a ghost for good', opts: { single: true } },
  points: { name: 'Points', about: 'Seven rounds · Most points wins · No cuts', opts: { points: true } },
};
export const times = [],
  rules = {};
export const seen = (e) => e,
  span = () => 0;
export function act() {
  throw new Error('Use the movement controls');
}
const range = (n) => Array.from({ length: n }, (_, i) => i);
function shuffle(list, rnd) {
  const a = [...list];
  for (let i = a.length - 1; i; i--) {
    const j = rnd(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const still = () => ({ x: 0, z: 0, jump: false, push: false });
export function create(n, opts, rnd) {
  const order = shuffle(
    Object.keys(arenas).filter((id) => id !== 'roof'),
    rnd
  ).slice(0, opts.short ? 2 : 6);
  order.push('roof');
  const g = {
    n,
    opts,
    order,
    index: 0,
    over: false,
    total: range(n).fill(0),
    alive: range(n).fill(true),
    history: [],
    clock: 0,
    carry: 0,
    duration: opts.short ? 65000 : 130000,
  };
  openRound(g, rnd);
  return g;
}

function target(g, p, rnd) {
  const m = map(g.id);
  if (tracks.includes(g.id)) {
    const z = p.z < m.front + 13 ? 0 : p.z - 8 - rnd(4);
    return { x: rnd(13) - 6, z, y: 0 };
  }
  const live = m.tiles.filter(
    (b) =>
      Math.abs(b.x) < m.half - 1 &&
      Math.abs(b.z) < m.end - 1 &&
      (!p.ghost ? Math.abs(b.y - p.y) < 3 && !g.w.fall[b.i] : b.y === 0) &&
      dist(b, p) > 5 &&
      dist(b, p) < 19 &&
      !m.walls.some((w) => inBox(b, w, 0.5))
  );
  const b = live.length ? live[rnd(live.length)] : { x: 0, y: 0, z: 0 };
  return { x: b.x, y: b.y, z: b.z };
}
function relocate(g, p, rnd, home = false) {
  let at = spawn(g.id, p.s);
  if (!home && !p.ghost) {
    if (g.id === 'span' && p.check >= 0) at = map(g.id).tiles[p.check];
    if (g.id === 'sweep') at = { ...at, x: ((p.s % 3) - 1) * 10, z: -Math.floor(p.best / 24) * 24 };
    if (g.id === 'climb') {
      const level = Math.min(RISE - 1, Math.max(0, p.check, Math.ceil((flood((g.w.now - p.tide) / 1000) + 2) / 0.88)));
      at = map(g.id).tiles[level];
      p.best = Math.max(p.best, level);
      p.check = level;
    }
    if (g.id === 'roof' || g.id === 'strata') {
      const safe = map(g.id).tiles.filter((b) => !g.w.fall[b.i]);
      if (safe.length) at = safe[rnd(safe.length)];
    }
  }
  const { x, y, z } = at;
  Object.assign(p, body({ x, y, z }), { warp: p.warp + 1, safe: g.w.now + 1650, mind: {} });
  p.target = target(g, p, rnd);
  p.ai = null;
}

function openRound(g, rnd) {
  g.id = g.order[g.index];
  g.phase = 'flight';
  g.left = 5000;
  g.revive = -1;
  g.w = { now: 0, fall: {}, glass: [], keys: [], strikes: [], cue: -1, cycle: -1, pulse: 0 };
  g.solution = g.id === 'span' ? range(GLASS).map(() => rnd(2)) : [];
  g.frames = 0;
  const liveCount = g.alive.filter(Boolean).length;
  g.cut = g.opts.points ? g.n : g.id === 'roof' ? 1 : Math.max(1, Math.floor(liveCount * (g.opts.short ? 0.53 : 0.74)));
  g.players = range(g.n).map((s) => {
    const p = {
      s,
      ghost: !g.alive[s],
      points: 0,
      faults: 0,
      orbs: 0,
      warp: 0,
      cool: 0,
      tagged: false,
      best: 0,
      tide: 0,
      laps: 0,
      check: -1,
      last: -1000,
      input: still(),
      skill: 0.55 + rnd(35) / 100,
    };
    relocate(g, p, rnd, true);
    return p;
  });
  if (g.id === 'tag') mark(g, rnd);
  if (g.id === 'maze') keys(g, rnd);
}

function mark(g, rnd) {
  const alive = g.players.filter((p) => !p.ghost);
  for (const p of g.players) p.tagged = false;
  for (const p of shuffle(alive, rnd).slice(0, Math.ceil(alive.length / 6))) p.tagged = true;
  g.w.pulse = g.w.now + 10000;
}
function keys(g, rnd) {
  const list = map('maze').tiles.filter((b) => Math.floor(b.i / 11) % 2 === 0);
  g.w.keys = shuffle(list, rnd)
    .slice(0, Math.max(1, Math.ceil(g.players.filter((p) => !p.ghost).length * 0.65)))
    .map((b) => b.i);
  for (const p of g.players) p.key = false;
  g.w.pulse = g.w.now + 12500;
}

// Old room packets carry two axes and a two-bit action mask. Never accept a pose or a delta time.
export function walk(g, s, x, z, mask) {
  const p = g.players[s];
  if (
    !p ||
    g.phase !== 'run' ||
    ![x, z].every((v) => Number.isFinite(v) && Math.abs(v) <= 1) ||
    !Number.isInteger(mask) ||
    mask < 0 ||
    mask > 3
  )
    return true;
  p.input = { x, z, jump: p.input.jump || !!(mask & 1), push: p.input.push || !!(mask & 2) };
  p.last = g.w.now;
  return true;
}
function shove(g, p) {
  if (p.cool > g.w.now || p.ghost) return;
  p.cool = g.w.now + 1850;
  let victim,
    best = 2.15;
  for (const q of g.players) {
    if (q === p || q.ghost || q.safe > g.w.now || Math.abs(p.y - q.y) > 1.3) continue;
    const d = dist(p, q);
    if (d < best && (p.x - q.x) * Math.sin(p.yaw) + (p.z - q.z) * Math.cos(p.yaw) > d * 0.25) {
      victim = q;
      best = d;
    }
  }
  if (victim) {
    victim.dx = -Math.sin(p.yaw) * 13;
    victim.dz = -Math.cos(p.yaw) * 13;
    victim.safe = g.w.now + 750;
  }
}
function fault(g, p, rnd, reason) {
  p.faults++;
  p.points = Math.max(0, p.points - 12);
  p.hit = g.w.now;
  p.reason = reason;
  p.tagged = false;
  if (
    !g.opts.points &&
    (g.opts.single || (p.faults >= 3 && (g.id !== 'roof' || g.left < 26000))) &&
    g.alive.filter(Boolean).length > (g.opts.single ? 1 : g.cut)
  ) {
    p.ghost = true;
    g.alive[p.s] = false;
    p.orbs = 0;
    p.best = 0;
  }
  relocate(g, p, rnd);
}
function environment(g, rnd) {
  const w = g.w,
    t = w.now,
    m = map(g.id);
  const living = g.players.filter((p) => !p.ghost);
  if (g.id === 'maze' && t >= w.pulse) {
    for (const p of living) if (!p.key) fault(g, p, rnd, 'Locked out');
    keys(g, rnd);
  }
  if (g.id === 'tag') {
    if (t >= w.pulse) {
      for (const p of living) if (p.tagged) fault(g, p, rnd, 'Mark expired');
      mark(g, rnd);
    } else
      for (const p of living)
        if (p.tagged && p.safe <= t) {
          const q = living.find((a) => !a.tagged && a.safe <= t && dist(a, p) < 1.35 && Math.abs(a.y - p.y) < 1.5);
          if (q) {
            p.tagged = false;
            q.tagged = true;
            p.safe = q.safe = t + 1350;
            p.points += 4;
          }
        }
  }
  if (g.id === 'memory') {
    const cycle = Math.floor(t / 10000),
      phase = t % 10000;
    if (cycle !== w.cycle) {
      w.cycle = cycle;
      w.cue = -1;
    }
    if (phase >= 5000 && w.cue < 0) w.cue = rnd(4);
    if (phase >= 9100 && w.pulse !== cycle + 1) {
      w.pulse = cycle + 1;
      for (const p of living) {
        if (signs(tileAt(m, p.x, p.z), cycle) !== w.cue || !p.grounded) fault(g, p, rnd, 'Wrong sign');
        else p.points += 15;
      }
    }
  }
  if (g.id === 'roof') {
    if (t >= w.pulse) {
      for (const i of w.strikes) for (const p of living) if (dist(p, m.tiles[i]) < 3.3 && t > p.safe) fault(g, p, rnd, 'Lightning');
      const floor = m.tiles.filter((b) => !w.fall[b.i]);
      floor.sort((a, b) => Math.max(Math.abs(b.x), Math.abs(b.z)) - Math.max(Math.abs(a.x), Math.abs(a.z)));
      const remove = clamp(Math.floor((t / g.duration) * 114) - (m.tiles.length - floor.length), 0, floor.length - 7);
      for (const b of floor.splice(0, remove)) w.fall[b.i] = t + 2300;
      const victim = living[rnd(living.length)];
      const near = tileAt(m, victim.x, victim.z);
      w.strikes = [
        ...new Set([
          ...(near >= 0 ? [near] : []),
          ...shuffle(floor, rnd)
            .slice(0, 3)
            .map((b) => b.i),
        ]),
      ];
      w.pulse = t + 3400;
    }
  }
  if (g.id === 'strata') for (const i in w.fall) if (t > w.fall[i] + 5100) delete w.fall[i];
}

function play(g, p, rnd) {
  const w = g.w,
    t = w.now / 1000,
    m = map(g.id),
    id = g.id;
  if (p.ghost || !tracks.includes(id)) {
    if (dist(p, p.target) < 1.3 && Math.abs(p.y - p.target.y) < 2.2) {
      p.orbs++;
      if (!p.ghost) p.points += 6;
      if (p.ghost && tracks.includes(id) && p.z < m.front + 13) relocate(g, p, rnd, true);
      else p.target = target(g, p, rnd);
    }
    if (p.ghost) return;
    if (g.frames % 60 === 0) p.points++;
    if (
      ['roof', 'strata'].includes(id) &&
      (w.fall[tileAt(m, p.target.x, p.target.z) + Math.round(-p.target.y / 5) * m.cols ** 2] || Math.abs(p.y - p.target.y) > 3)
    )
      p.target = target(g, p, rnd);
  }
  if (p.y < (id === 'strata' ? -14 : id === 'climb' ? Math.max(-4, p.best * 0.88 - 4) : -4)) return fault(g, p, rnd, 'Fall');
  if (id === 'sweep' && light(t) === 2 && w.now > p.safe && !covered(p, m) && (Math.hypot(p.vx, p.vz) > 0.65 || !p.grounded))
    return fault(g, p, rnd, 'Seen moving');
  if (id === 'span' && p.grounded && p.z < -5 && p.z >= -5 - 4 * GLASS) {
    const i = paneAt(p);
    if (w.glass[i] == null) w.glass[i] = g.solution[i >> 1] === i % 2 ? 1 : -1;
    if (w.glass[i] === -1) {
      p.grace = 0;
      p.vy = -3;
      p.grounded = false;
    } else if (i > p.check) p.check = i;
  }
  if (id === 'climb') {
    if (p.y < flood(t - p.tide / 1000) && w.now > p.safe) return fault(g, p, rnd, 'Flooded');
    if (p.grounded) p.check = Math.max(p.check, Math.round(p.y / 0.88));
  }
  if (tracks.includes(id) && p.grounded) {
    const reach = id === 'climb' ? p.check : -p.z;
    if (reach > p.best) {
      p.points += (reach - p.best) * (id === 'climb' ? 4 : 1);
      p.best = reach;
    }
    if (id === 'climb' ? reach === RISE : p.z < m.front + 5) {
      p.points += 30;
      p.tide = w.now;
      p.laps++;
      p.best = 0;
      p.check = -1;
      relocate(g, p, rnd, true);
    }
  }
  if (id === 'strata' && p.grounded) {
    const i = tileAt(m, p.x, p.z) + Math.round(-p.y / 5) * m.cols ** 2;
    w.fall[i] ||= w.now + 860;
  }
  if (id === 'spin' && p.y < 0.72 && w.now > p.safe) {
    for (const i of [0, 1])
      if (Math.abs(beam(p, rotor(t, i))) < 0.42 && Math.hypot(p.x, p.z) < 19) return fault(g, p, rnd, 'Hit by an arm');
  }
  if (id === 'maze' && !p.key) {
    const k = w.keys.findIndex((i) => dist(p, m.tiles[i]) < 1.6);
    if (k >= 0) {
      w.keys.splice(k, 1);
      p.key = true;
      p.points += 18;
    }
  }
}

const standing = (g) =>
  [...g.players].sort(
    (a, b) => Number(a.ghost) - Number(b.ghost) || b.points - a.points || a.faults - b.faults || g.total[b.s] - g.total[a.s]
  );
function closeRound(g) {
  const order = standing(g),
    last = g.index === g.order.length - 1 || (g.opts.single && g.alive.filter(Boolean).length === 1);
  const ghosts = order.filter((p) => p.ghost && p.orbs).sort((a, b) => b.orbs - a.orbs);
  for (const [i, p] of order.entries()) {
    g.total[p.s] += Math.round(p.points);
    g.alive[p.s] = !p.ghost && i < g.cut;
  }
  if (!last && !g.opts.single && ghosts.length) {
    g.revive = ghosts[0].s;
    g.alive[g.revive] = true;
  }
  if (g.opts.points) g.alive.fill(true);
  if (g.opts.points) order.sort((a, b) => g.total[b.s] - g.total[a.s]);
  g.history.push({
    id: g.id,
    order: order.map((p) => p.s),
    scores: g.players.map((p) => Math.round(p.points)),
    alive: [...g.alive],
    revive: g.revive,
  });
  g.phase = 'board';
  g.left = 7000;
  if (last) {
    const exit = (s) => g.history.findLastIndex((r) => r.alive[s]);
    g.ranks = order.map((p) => p.s).sort((a, b) => (g.opts.points ? g.total[b] - g.total[a] : exit(b) - exit(a)));
    g.winner = g.ranks[0];
  }
}
function advance(g, rnd) {
  if (g.phase === 'flight') {
    g.phase = 'count';
    g.left = 3000;
  } else if (g.phase === 'count') {
    g.phase = 'run';
    g.left = g.duration;
  } else if (g.phase === 'run') closeRound(g);
  else if (g.phase === 'board' && !g.ranks) {
    g.index++;
    openRound(g, rnd);
  } else if (g.phase === 'board') {
    g.phase = 'victory';
    g.left = 6300;
  } else {
    g.over = true;
    g.phase = 'end';
    g.left = 0;
  }
}

export function tick(g, dt, rnd, auto = []) {
  const ev = [];
  if (g.over || !(dt > 0 && Number.isFinite(dt))) return ev;
  g.carry += dt * 60;
  const bots = new Set(auto);
  while (g.carry >= 1000 && !g.over) {
    g.carry -= 1000;
    g.clock++;
    g.left -= 1000 / 60;
    if (g.phase === 'run') {
      g.w.now = Math.round((++g.frames * 1000) / 60);
      if (g.frames % 3 === 0) environment(g, rnd);
      for (const p of g.players) {
        if (bots.has(p.s)) {
          if ((g.frames + p.s) % 6 === 0 || !p.ai) p.ai = think(g, p, rnd);
        }
        const input = bots.has(p.s) ? p.ai : g.w.now - p.last > 320 ? still() : p.input;
        integrate(p, input, map(g.id), g.w, STEP);
        if (input.push) shove(g, p);
        input.jump = input.push = false;
        play(g, p, rnd);
      }
      if (g.opts.single && g.alive.filter(Boolean).length === 1) g.left = 0;
    }
    if (g.left < 0.001) {
      advance(g, rnd);
      ev.push({ e: g.phase });
    }
  }
  return ev;
}

const cm = (v) => Math.round(v * 100);
export function snap(g, s) {
  const p = g.players[s],
    order = standing(g);
  return {
    t: 'w',
    index: g.index,
    phase: g.phase,
    left: Math.ceil(g.left),
    w: g.w,
    cut: Math.min(g.cut, g.alive.filter(Boolean).length),
    rank: order.findIndex((q) => q === p) + 1,
    p: g.players.map((q) => [
      cm(q.x),
      cm(q.y),
      cm(q.z),
      cm(q.yaw),
      q.warp,
      +q.ghost | (+q.tagged << 1) | (+q.grounded << 2) | (+(q.cool - g.w.now > 1430) << 3) | (+!!q.key << 4),
      Math.round(q.points),
      q.orbs,
    ]),
    me: p && {
      vx: p.vx,
      vy: p.vy,
      vz: p.vz,
      dx: p.dx,
      dz: p.dz,
      grace: p.grace,
      target: p.target,
      cool: p.cool,
      tide: p.tide,
      faults: p.faults,
      hit: p.hit,
      reason: p.reason,
      laps: p.laps,
    },
  };
}
export function view(g, s) {
  return {
    id: g.id,
    index: g.index,
    rounds: g.order.length,
    duration: g.duration,
    phase: g.phase,
    alive: g.alive,
    total: g.total,
    board: g.history.at(-1),
    winner: g.winner,
    frame: snap(g, s),
  };
}
export const through = (g, s) => !!g.opts.single && !g.alive[s]; // whose game is over for good
export const result = (g) => (g.over ? g.ranks.map((s) => [s]) : null);
