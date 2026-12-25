// Metres, seconds, Y up. Both the simulation and the WebGL stage use this geometry.
// Negative Z points down the track. There is deliberately no glass solution here.
export const arenas = {
  sweep: ['Black sun', 'Run on green. Freeze on red or shelter behind a barricade.'],
  span: ['Thin air', 'Cross the glass. Follow lit panes and jump across gaps.'],
  strata: ['Fault line', 'Keep moving. Three decks crumble under your feet.'],
  climb: ['High water', 'Jump up the spillway before the flood reaches you.'],
  tag: ['Heat sink', 'Pass the burning mark by touching another runner.'],
  spin: ['Dead centre', 'Jump the rotating arms. Collect the amber flares.'],
  memory: ['Afterimage', 'Remember the tiles. Stand on the requested sign.'],
  maze: ['Cold storage', 'Find the gold keys before the vault locks.'],
  roof: ['Landfall', 'Dodge lightning and stay on the sinking roof.'],
};
export const marks = ['Fork', 'Orbit', 'Twin', 'Peak'];
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export const TAU = Math.PI * 2,
  SPEED = 6.6,
  STEP = 1 / 60,
  GLASS = 32,
  RISE = 48;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const inBox = (p, b, pad = 0) => Math.abs(p.x - b.x) <= b.w / 2 + pad && Math.abs(p.z - b.z) <= b.d / 2 + pad;
export const tracks = ['sweep', 'span', 'climb'];
export const timeOf = (w) => w.now / 1000;
export const light = (t) => (t % 7 < 3.6 ? 0 : t % 7 < 4.6 ? 1 : 2);
export const flood = (t) => -3 + (t % 60) * 0.78;
export const rotor = (t, i) => t * (i ? -0.72 : 0.52) + (i ? 1.6 : 0) + (i ? -1 : 1) * t * t * 0.0014;
export const beam = (p, a) => p.x * Math.sin(a) + p.z * Math.cos(a);
export const tileAt = (m, x, z) => {
  const i = Math.floor(x / m.size + m.cols / 2),
    j = Math.floor(z / m.size + m.cols / 2);
  return i < 0 || j < 0 || i >= m.cols || j >= m.cols ? -1 : i + j * m.cols;
};
export const signs = (i, cycle) => (i * 7 + Math.floor(i / 7) * 2 + cycle * 3 + Math.floor((i * 13) / 5)) % 4;
export const paneAt = (p) => Math.floor((-p.z - 5) / 4) * 2 + (p.x < 0 ? 0 : 1);
export const covered = (p, m) => m.walls.some((b) => p.z >= b.z && p.z < b.z + 4 && Math.abs(p.x - b.x) < b.w / 2);
const courses = {};
export function map(id) {
  if (courses[id]) return courses[id];
  const m = { id, walls: [], tiles: [], cols: 0, size: 0, half: 18, end: 18, front: -18 };
  const slab = (x, y, z, w, d) => m.tiles.push({ x, y, z, w, d, i: m.tiles.length });
  const wall = (x, z, w, d, h) => m.walls.push({ x, z, w, d, h });
  if (id === 'sweep') {
    m.half = 17;
    m.end = 7;
    m.front = -170;
    slab(0, 0, -81.5, 34, 177);
    for (let i = 0; i < 13; i++) for (let j = -1; j <= 1; j++) wall(10 * j + (i % 2 ? 2 : -2), -10 - i * 12, 5.2, 1, 2.35);
  } else if (id === 'span') {
    m.half = 9;
    m.end = 8;
    m.front = -GLASS * 4 - 13;
    for (let i = 0; i < GLASS; i++) for (const x of [-1.8, 1.8]) slab(x, 0, -7 - i * 4, 3.42, 3.84);
    slab(0, 0, 1.5, 18, 13);
    slab(0, 0, m.front + 4, 18, 8);
  } else if (id === 'climb') {
    m.half = 10;
    m.end = 8;
    m.front = -RISE * 3.65 - 9;
    slab(0, 0, 1.5, 20, 13);
    for (let i = 1; i <= RISE; i++) slab(Math.sin(i * 0.54) * 4.5, i * 0.88, -3.65 * i - 3.25, 5.6, 3.12);
  } else {
    m.cols = { strata: 15, memory: 7, roof: 11, maze: 11, spin: 10, tag: 10 }[id];
    m.size = id === 'strata' ? 2.7 : id === 'memory' ? 5 : id === 'maze' ? 4.6 : 3.8;
    m.end = m.half = (m.cols * m.size) / 2;
    m.front = -m.end;
    for (let k = 0; k < (id === 'strata' ? 3 : 1); k++) {
      for (let z = 0; z < m.cols; z++)
        for (let x = 0; x < m.cols; x++)
          slab((x + 0.5) * m.size - m.half, k ? -k * 5 : 0, (z + 0.5) * m.size - m.end, m.size, m.size);
    }
    if (id === 'maze') {
      // Staggered aisles with wider cross passages. Grid centres form a navigation graph.
      for (let r = 1; r <= 9; r += 2)
        for (let c = 0; c < 11; c++) {
          if ((c + 2 * r) % 4 === 0 || (r === 5 && c === 5)) continue;
          const b = m.tiles[r * 11 + c];
          wall(b.x, b.z, m.size, 2.5, 3.5);
        }
    }
    if (id === 'tag')
      for (let i = 0; i < 8; i++)
        wall(11 * Math.cos((i * TAU) / 8), 11 * Math.sin((i * TAU) / 8), i % 2 ? 2 : 4, i % 2 ? 4 : 2, 2.4);
    if (id === 'spin') wall(0, 0, 2, 2, 2.6);
  }
  courses[id] = m;
  return m;
}

export function spawn(id, s) {
  if (tracks.includes(id))
    return { x: (((s * 3 + 5) % 10) - 4.5) * (id === 'sweep' ? 2.5 : 1.45), z: 3.6 - Math.floor(s / 10) * 2, y: 0 };
  if (id === 'maze') return { x: (((s + 5) % 10) - 4.5) * 4.6, z: (Math.floor(s / 10) - 1.5) * 9.2, y: 0 };
  const a = (s * 7 * TAU) / 30,
    r = s % 2 ? 13 : 8.5;
  return { x: r * Math.sin(a), z: r * Math.cos(a), y: 0 };
}
export function body(at) {
  return { ...at, vx: 0, vy: 0, vz: 0, dx: 0, dz: 0, yaw: 0, grounded: true, grace: 0.1, queue: 0 };
}

// w contains only the observed environment. Platforms support a landing from above.
export function ground(p, m, w, y = p.y) {
  if (p.z < m.front || p.z > m.end || Math.abs(p.x) > m.half) return -100;
  if (p.ghost) return 0;
  if (m.id === 'climb') {
    const i = Math.round((-p.z - 3.25) / 3.65);
    if (p.z >= -5) return 0;
    const b = m.tiles[i];
    return b && inBox(p, b, 0.09) && b.y <= y + 0.04 ? b.y : -100;
  }
  if (m.id === 'span' && p.z < -5 && p.z >= -5 - GLASS * 4) {
    const i = paneAt(p);
    return inBox(p, m.tiles[i], 0.09) && w.glass[i] !== -1 ? 0 : -100;
  }
  if (m.id === 'strata' || m.id === 'roof') {
    let i = tileAt(m, p.x, p.z);
    if (i < 0) return -100;
    for (; i < m.tiles.length; i += m.cols ** 2) {
      if (m.tiles[i].y <= y + 0.04 && (!w.fall[i] || w.fall[i] > w.now)) return m.tiles[i].y;
    }
    return -100;
  }
  return 0;
}

function slide(p, m, axis, d) {
  p[axis] += d;
  if (!p.ghost || m.id === 'maze')
    for (const b of m.walls) {
      if (p.y < b.h && inBox(p, b, 0.25)) {
        p[axis] -= d;
        break;
      }
    }
}
export function integrate(p, input, m, w, dt = STEP) {
  const k = SPEED / Math.max(1, Math.hypot(input.x, input.z));
  const ease = 1 - Math.exp(-dt * (p.grounded ? 19 : 8));
  p.vx += (input.x * k - p.vx) * ease;
  p.vz += (input.z * k - p.vz) * ease;
  if (input.x || input.z) p.yaw = Math.atan2(-input.x, -input.z);
  if (input.jump) p.queue = 0.15;
  if (p.queue > 0 && p.grace > 0) {
    p.vy = 8.35;
    p.grace = p.queue = 0;
    p.grounded = false;
  }
  p.queue -= dt;
  slide(p, m, 'x', (p.vx + p.dx) * dt);
  slide(p, m, 'z', (p.vz + p.dz) * dt);
  p.dx *= Math.exp(-4 * dt);
  p.dz *= Math.exp(-4 * dt);
  if (p.ghost || !['strata', 'roof', 'span', 'climb', 'spin'].includes(m.id)) {
    p.x = clamp(p.x, 0.3 - m.half, m.half - 0.3);
    p.z = clamp(p.z, m.front + 0.3, m.end - 0.3);
  }
  const floor = ground(p, m, w);
  p.vy -= 22 * dt;
  p.grounded = p.vy <= 0 && p.y >= floor - 0.04 && p.y + p.vy * dt <= floor;
  if (p.grounded) {
    p.y = floor;
    p.vy = 0;
    p.grace = 0.11;
  } else {
    p.y += p.vy * dt;
    p.grace = Math.max(0, p.grace - dt);
  }
}
