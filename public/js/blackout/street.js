// Metres, seconds and a fixed step. Positive Z points towards the house.
// Only controls enter the simulation. Picking the player and awarding points live on the server.
export const STEP = 1 / 60,
  EDGE = 4.65,
  JUMP = 1,
  ACTION = 2,
  DASH = 4,
  COOLDOWN = 4.3;
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const pad = (n) => String(n).padStart(2, '0');
export const STREETS = ['Willow Grove', 'Harbour Road', 'Copper Hill', 'Railway Row', 'Dawn Avenue'];
export const POWER = { x: 0, z: 5.72 };
export const near = (p, t, r) => Math.hypot(p.x - t.x, p.z - t.z) < r;
export const atBox = (p) => near(p, POWER, 1.68);
export const garden = [
  { x: -3, z: 2.35 },
  { x: 3, z: 2.35 },
  { x: 0, z: 3.15 },
];
export const ringAngle = (i, n) => (i * Math.PI * 2) / n;
export function body(i, n) {
  const a = ringAngle(i, n);
  return {
    x: Math.sin(a) * 2.48,
    y: 0,
    z: Math.cos(a) * 2.48,
    yaw: a,
    speed: 0,
    vy: 0,
    grounded: true,
    buffer: 0,
    land: 0,
    dash: 0,
    cool: 0,
    stun: 0,
    injury: 0,
    slide: 0,
    guard: -1,
    immune: 0,
    hits: 0,
    caught: 0,
    charge: 0,
    boost: 0,
    next: 0,
    pick: 0,
    loot: 0,
    place: 0,
  };
}
export function street(round, hard, rnd) {
  const length = (hard ? 264 : 222) + round * 6,
    blocks = [],
    lights = [];
  // A clear lane in every row, with occasional kerb-to-kerb jump gates.
  let target = 0;
  for (let d = 19, k = 0; d < length - 9; d += hard ? 13 + rnd(4) : 16 + rnd(4), k++) {
    target = clamp(target + 2 * (rnd(3) - 1), -4, 4);
    if (k % 5 === 2) {
      blocks.push({ z: -d, x: 0, w: 5.35, van: false });
    } else {
      const lane = 2 * (rnd(5) - 2),
        side = lane > 0 ? -1 : 1;
      blocks.push({ z: -d, x: lane, w: 1.04, van: true });
      if (k > 0) blocks.push({ z: -d, x: lane + side * 3, w: 1.6, van: false });
      if (Math.abs(target - lane) < 2) target = lane + side * 2;
    }
    lights.push({ z: -d + 6, x: target }, { z: -d - 4, x: target });
  }
  return { length, blocks, lights };
}
export function yardStep(p, cmd) {
  const mag = Math.hypot(cmd.x, cmd.y),
    k = (4.75 * STEP) / Math.max(1, mag);
  p.x = clamp(p.x - cmd.x * k, -EDGE, EDGE);
  p.z = clamp(p.z + cmd.y * k, -1.7, 5.1);
  p.speed = Math.min(1, mag) * 4.75;
  if (mag > 0.05) p.yaw = Math.atan2(cmd.x, -cmd.y);
  if (atBox(p)) p.yaw = Math.atan2(p.x, p.z - POWER.z);
}
export function hit(p, kind) {
  if (p.immune > 0 || p.place) return;
  p.hits++;
  p.injury = kind;
  p.stun = kind === 1 ? 0.49 : 0.68;
  p.dash = 0;
  p.boost = 0;
  p.immune = 1.15;
}
export const laneHit = (x, focus) => Math.abs(x - focus) < 1.45;
export const hazardFront = (t, hard) => -9 + t * (hard ? 9.02 : 8.74);
export function runStep(p, cmd, road) {
  if (p.place) return;
  for (const key of ['cool', 'dash', 'stun', 'immune', 'buffer', 'boost']) p[key] = Math.max(0, p[key] - STEP);
  if (cmd.d & JUMP) p.buffer = 0.155;
  if (p.grounded && p.buffer && !p.stun) {
    p.vy = 8.6;
    p.buffer = 0;
    p.grounded = false;
  }
  if (cmd.d & DASH && !p.cool && !p.stun) {
    p.dash = 0.78;
    p.cool = COOLDOWN;
  }
  p.land = Math.max(0, p.land - STEP * 5);
  if (!p.grounded) {
    p.vy -= 23 * STEP;
    p.y += p.vy * STEP;
    if (p.y <= 0) {
      p.y = 0;
      p.vy = 0;
      p.grounded = true;
      p.land = 1;
    }
  }
  const dx = p.stun && p.injury === 2 ? clamp((p.slide - p.x) * 10, -6, 6) : cmd.x * (p.stun ? 2.9 : 6.9);
  p.x = clamp(p.x + dx * STEP, -EDGE, EDGE);
  p.speed = p.stun ? 1.35 : 8.65 + (p.dash ? 4.4 : 0) + (p.boost ? 1.65 : 0);
  p.z -= p.speed * STEP;
  p.yaw = Math.atan2(-dx, p.speed);
  // A van deflects you sideways. The front stays solid even while recovering from a flash.
  for (let i = p.next; i < road.blocks.length; i++) {
    const b = road.blocks[i],
      dist = p.z - b.z,
      depth = b.van ? 2.17 : 0.35;
    if (dist > depth) break;
    if (dist < -depth) {
      p.next = i + 1;
      continue;
    }
    if (Math.abs(p.x - b.x) > b.w + 0.2) continue;
    if (b.van) {
      if (p.guard === i) {
        // Sliding a thumb back into a car should scrape along its side, never trap the runner.
        if (p.z < b.z + depth - 0.28 || !p.stun) p.x = b.x + Math.sign(p.slide - b.x) * (b.w + 0.21);
        else p.z = b.z + depth;
        continue;
      }
      p.guard = i;
      const dir = Math.abs(b.x) > 3 ? -Math.sign(b.x) : Math.sign(p.x - b.x) || 1;
      p.slide = b.x + dir * (b.w + 0.68);
      if (p.injury !== 2 || !p.stun) {
        p.immune = 0;
        hit(p, 2);
      }
      p.z = b.z + depth;
    } else if (p.y < 0.72) hit(p, 1);
  }
  for (let i = p.pick; i < road.lights.length; i++) {
    const l = road.lights[i];
    if (p.z - l.z > 1) break;
    if (near(p, l, 1)) {
      p.loot++;
      p.boost = 0.65;
      p.pick = i + 1;
    } else if (p.z < l.z - 1) p.pick = i + 1;
  }
}
