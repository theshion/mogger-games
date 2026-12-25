// Steering runs at 10 Hz. Bots get the same jump, shove and collision limits as a thumb.
import { map, clamp, inBox, dist, light, rotor, beam, signs, tileAt, GLASS } from '../../public/js/show/course.js';

const paths = new Map();
function aisle(m, p, end) {
  const from = tileAt(m, p.x, p.z),
    to = tileAt(m, end.x, end.z);
  if (from === to || to < 0) return end;
  if (!paths.has(to)) {
    const next = { [to]: to },
      q = [to];
    for (const i of q)
      for (const j of [i - 1, i + 1, i - m.cols, i + m.cols]) {
        const b = m.tiles[j];
        if (!b || next[j] != null || dist(b, m.tiles[i]) > m.size + 0.1 || m.walls.some((w) => inBox(b, w))) continue;
        next[j] = i;
        q.push(j);
      }
    paths.set(to, next);
  }
  return m.tiles[paths.get(to)[from]] || end;
}

export function think(g, p, rnd) {
  const w = g.w,
    t = w.now / 1000,
    m = map(g.id),
    b = p.mind,
    id = g.id;
  const skill = Math.min(0.98, p.skill + g.index * 0.048);
  const closest = (a) => a.reduce((x, y) => (!x || dist(y, p) < dist(x, p) ? y : x), null);
  const other = g.players.filter((q) => q !== p && !q.ghost);
  const nearest = closest(other);
  let goal = p.target,
    jump = false,
    speed = 0.84 + skill * 0.16;
  const stop = { x: 0, z: 0 };
  // Stagger the rush on narrow courses. Give each runner a preferred line
  // across a panel so a following group does not collapse to one point.
  const lane = ((p.s * 13) % 30) / 29 - 0.5;
  if (!p.ghost && (id === 'span' || id === 'climb') && t < 0.15 + ((p.s * 17) % 30) * 0.085) return stop;
  if (b.wait > t) return stop;
  if (rnd(160) < (1 - skill) * 5 && p.grounded) {
    b.wait = t + 0.1 + rnd(6) * 0.1;
    return stop;
  }
  if (p.ghost) {
    if (id === 'maze') goal = aisle(m, p, goal);
  } else if (id === 'sweep') {
    if (light(t) && t % 7 > 3.65 + (1 - skill) * 1.25 && rnd(100) > 1) return stop;
    b.lane ??= Math.round(p.x / 5) * 5;
    const wall = m.walls.find((o) => Math.abs(p.x - o.x) < 3.2 && p.z > o.z && p.z - o.z < 7);
    const lead = other.find((q) => p.z - q.z > 2 && p.z - q.z < 7 && Math.abs(q.x - p.x) < 4);
    if (wall) b.lane = wall.x + (p.x < wall.x ? -3.8 : 3.8);
    else if (lead && !rnd(10)) b.lane = lead.x;
    goal = { x: clamp(b.lane, -16, 16), z: p.z - (wall ? 1.6 : 6) };
  } else if (id === 'span') {
    const row = Math.max(0, Math.floor((-p.z - 6.7) / 4) + 1);
    if (row >= GLASS) goal = { x: p.x, z: p.z - 6 };
    else {
      if (b.row !== row) {
        const lead = other.find((q) => q.z < p.z && p.z - q.z < 4);
        b.side = lead && rnd(4) ? Number(lead.x > 0) : rnd(2);
        b.row = row;
        if (lead && !w.glass[row * 2] && rnd(2)) b.wait = t + 0.25 + rnd(12) / 10;
      }
      for (let i = 0; i < 2; i++) {
        const state = w.glass[row * 2 + i];
        if (state) b.side = state === 1 ? i : 1 - i;
      }
      const pane = m.tiles[row * 2 + b.side];
      goal = { x: pane.x + lane * 2.25, z: pane.z };
      jump = p.grounded && Math.abs(goal.x - p.x) > 2.35 && p.z - goal.z < 4.4;
      if (p.z > -4) goal = { x: goal.x, z: -4.2 };
    }
  } else if (id === 'climb') {
    const ledge = m.tiles[Math.max(0, p.check) + 1] || m.tiles.at(-1);
    goal = { x: ledge.x + lane * 3.8, z: ledge.z };
    jump = p.grounded && (p.check > 0 || p.z < -2.1) && rnd(100) < 65 + skill * 35;
    speed = clamp(dist(goal, p) * 0.39, 0.1, 1);
  } else if (id === 'tag') {
    const threat = closest(other.filter((q) => q.tagged !== p.tagged));
    if (threat && p.tagged) goal = threat;
    else if (threat && dist(p, threat) < 6) {
      const a = Math.atan2(p.z - threat.z, p.x - threat.x) + 0.57;
      goal = { x: clamp(p.x + 7 * Math.cos(a), -17, 17), z: clamp(p.z + 7 * Math.sin(a), -17, 17) };
    }
  } else if (id === 'maze') {
    if (!p.key && w.keys.length) goal = closest(w.keys.map((k) => m.tiles[k]));
    goal = aisle(m, p, goal);
  } else if (id === 'memory' && w.cue >= 0) {
    b.recall ??= {};
    if (b.recall.cycle !== w.cycle) b.recall = { cycle: w.cycle, cue: rnd(100) < skill * 100 ? w.cue : rnd(4) };
    goal = closest(m.tiles.filter((o) => signs(o.i, w.cycle) === b.recall.cue));
    if (dist(p, goal) < 0.8) return stop;
  } else if (id === 'spin') {
    jump =
      p.grounded &&
      rnd(100) < skill * 100 &&
      [0, 1].some((i) => {
        const a = beam(p, rotor(t, i)),
          future = beam({ x: p.x + p.vx * 0.35, z: p.z + p.vz * 0.35 }, rotor(t + 0.35, i));
        return a * future < 0 || Math.abs(a) < 0.9;
      });
  } else if (id === 'strata' || id === 'roof') {
    const i = tileAt(m, p.x, p.z) + (id === 'strata' ? Math.round(-p.y / 5) * m.cols ** 2 : 0);
    const unsafe = (k) => w.fall[k] || w.strikes.includes(k);
    if (id === 'roof' && unsafe(i)) goal = closest(m.tiles.filter((q) => !unsafe(q.i))) || goal;
    if (id === 'strata') {
      const d = Math.max(1, dist(goal, p));
      const j = tileAt(m, p.x + (2 * (goal.x - p.x)) / d, p.z + (2 * (goal.z - p.z)) / d);
      jump = p.grounded && (unsafe(j + Math.round(-p.y / 5) * m.cols ** 2) || !rnd(20));
    }
  }
  let x = goal.x - p.x,
    z = goal.z - p.z;
  const d = Math.hypot(x, z) || 1;
  if (id === 'tag' || id === 'spin') {
    const wall = m.walls.find((o) => inBox({ x: p.x + x / d, z: p.z + z / d }, o, 0.4));
    if (wall) {
      if (Math.abs(p.x - wall.x) > wall.w / 2) z = Math.sign(p.z - wall.z || 1) * d * 3;
      else x = Math.sign(p.x - wall.x || 1) * d * 3;
    }
  }
  const scale = speed / Math.max(0.45, Math.hypot(x, z));
  const push = nearest && dist(nearest, p) < 2 && rnd(30) < 3 * skill;
  return { x: x * scale, z: z * scale, jump, push };
}
