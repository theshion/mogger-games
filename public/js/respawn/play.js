// No Respawn: how people move, what a shot hits, what everything in the bag does. The one file for the server and the phones.
import { VEILS, POOLS, HALF, onMap } from './map.js';

export const RUN = 6.2, WIDE = 0.36, TALL = 1.78, LOW = 1.12, STEP = 0.46, JUMP = 8.1, HP = 100;
const UP = 23, DOWN = 27, CELL = 4, key = (x, z) => Math.floor((x + HALF + 4) / CELL) * N + Math.floor((z + HALF + 4) / CELL);
export function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- what somebody can carry. All of it is free from the first round on.
// dmg: a hit on the body, head: times that, rate: shots a second, mag: shots until reloading, load: seconds, near/far: metres where it starts and stops getting weaker, low: how weak it gets,
// spread: degrees standing still, run: more while running, kick: degrees up with every shot, move: how fast its owner runs.
export const GUNS = [
  { k: 'rifle', name: 'Karvan', what: 'Rifle', about: 'Good at any distance', dmg: 14, head: 1.6, rate: 8, mag: 28, load: 1.9, near: 28, far: 62, low: 0.6, spread: 0.55, run: 1.5, kick: 0.42, move: 1, auto: true },
  { k: 'smg', name: 'Hornet', what: 'Close range', about: 'Very fast, for lanes and rooms', dmg: 9.5, head: 1.45, rate: 13.5, mag: 34, load: 1.6, near: 12, far: 32, low: 0.45, spread: 1.4, run: 0.7, kick: 0.26, move: 1.08, auto: true },
  { k: 'shotgun', name: 'Doorman', what: 'Shotgun', about: 'Two shots up close end it', dmg: 8, head: 1.25, rate: 1.35, mag: 6, load: 2.3, near: 7, far: 21, low: 0.2, spread: 3.6, run: 0.4, kick: 2.6, move: 1.05, pellets: 8 },
  { k: 'long', name: 'Lighthouse', what: 'Long range', about: 'A scope and one heavy shot', dmg: 68, head: 1.8, rate: 0.85, mag: 5, load: 2.5, near: 200, far: 201, low: 1, spread: 0.1, run: 5, hip: 3.2, kick: 3.2, move: 0.93, scope: 3.4 },
  { k: 'burst', name: 'Triplet', what: 'Burst rifle', about: 'Three shots at once, very exact', dmg: 15, head: 1.6, rate: 2.4, mag: 24, load: 2, near: 36, far: 80, low: 0.7, spread: 0.32, run: 1.7, kick: 0.5, move: 0.99, burst: 3, gap: 0.06 },
  { k: 'heavy', name: 'Monsoon', what: 'Machine gun', about: 'Sixty shots, slow to carry', dmg: 12, head: 1.4, rate: 9.6, mag: 60, load: 3.5, near: 26, far: 60, low: 0.6, spread: 1.05, run: 2.4, kick: 0.34, move: 0.88, auto: true },
  { k: 'hand', name: 'Verdict', what: 'Hand cannon', about: 'Few shots, each one hurts. Run fast', dmg: 34, head: 1.75, rate: 2.2, mag: 6, load: 1.7, near: 20, far: 45, low: 0.5, spread: 0.6, run: 1.2, kick: 2.2, move: 1.12 },
  { k: 'boom', name: 'Firecracker', what: 'Launcher', about: 'Shells that burst. Good around corners', dmg: 50, head: 1, rate: 0.85, mag: 4, load: 2.6, near: 99, far: 100, low: 1, spread: 0.5, run: 1.4, kick: 2.4, move: 0.97, shell: { v: 34, g: 9, r: 2.8 } },
];
// n: how many, wait: seconds until the next one
export const TOOLS = [
  { k: 'frag', name: 'Grenade', about: 'Throw it, it bursts after a moment', n: 2, wait: 1.2 },
  { k: 'smoke', name: 'Smoke', about: 'Nobody sees through it for 9 seconds', n: 2, wait: 1.2 },
  { k: 'med', name: 'Med pack', about: 'Gives back 70 health', n: 2, wait: 2 },
  { k: 'dash', name: 'Dash', about: 'A burst of speed, again and again', n: 99, wait: 6 },
  { k: 'hook', name: 'Hook', about: 'Pulls you up to a roof or a ledge', n: 99, wait: 7 },
  { k: 'wall', name: 'Barrier', about: 'A shield that stands where you want it', n: 2, wait: 3 },
  { k: 'scout', name: 'Scout', about: 'Shows everybody near you for 4 seconds', n: 99, wait: 18 },
];
// One of three after every round, for the rest of the match. Two of the same add up when more is true.
export const CARDS = [
  { k: 'thick', name: 'Thick skin', about: '20 more health', more: true }, { k: 'light', name: 'Light feet', about: 'Run 8% faster', more: true }, { k: 'quick', name: 'Quick hands', about: 'Reload 35% faster', more: true },
  { k: 'steady', name: 'Steady aim', about: 'Shots spread 40% less', more: true }, { k: 'big', name: 'Big pockets', about: '40% more shots before reloading', more: true }, { k: 'hard', name: 'Hard hitter', about: 'Shots do 9% more', more: true },
  { k: 'second', name: 'Second wind', about: 'An elimination gives back 40 health' }, { k: 'refill', name: 'Refill', about: 'An elimination fills your weapon' }, { k: 'rush', name: 'Rush', about: 'After an elimination you run 25% faster for 4 seconds' },
  { k: 'hop', name: 'Double jump', about: 'Jump once more in the air' }, { k: 'slider', name: 'Long slide', about: 'Slide much further, and more often' }, { k: 'mark', name: 'Marker', about: 'Whoever you hit stays visible for 3 seconds' },
  { k: 'ears', name: 'Sharp ears', about: 'Steps close to you show on the map' }, { k: 'spare', name: 'Spare tool', about: 'One more use of your tool, or a shorter wait', more: true }, { k: 'heal', name: 'Fast healer', about: 'Health comes back sooner and faster' },
  { k: 'storm', name: 'Storm coat', about: 'The storm hurts you half as much' }, { k: 'medic', name: 'Medic', about: 'Pick up a mate in half the time', team: true }, { k: 'last', name: 'Last stand', about: 'The last one of a team gets 50 health on top', team: true },
  { k: 'soft', name: 'Soft shoes', about: 'Nobody hears or sees your steps' }, { k: 'wide', name: 'Big bang', about: 'Your grenades and shells reach 35% further' },
];
const count = (c, k) => (c || []).reduce((n, x) => n + (x === k ? 1 : 0), 0);
export const have = (c, k) => !!c && c.includes(k);
// A head start for the accounts named with `./games.sh boost ID`. The server alone knows who has it, and only their own phone is told.
// It rests until its owner switches it on, in the profile or in the game. Where the others are (SIGHT) is always there. Every other part has its own switch as well.
export const BOOST = [
  { k: 'gun', name: 'Stronger weapon', about: 'Three times the damage, faster, straight and far, no kick' },
  { k: 'ammo', name: 'Never empty', about: 'You never have to reload' },
  { k: 'aim', name: 'Smart shots', about: 'They find whoever is close to the crosshair' },
  { k: 'fire', name: 'Fires by itself', about: 'As soon as somebody is under the crosshair, with a mouse too' },
  { k: 'eyes', name: 'Sees everybody', about: 'Through walls, with health and distance, and on the map' },
  { k: 'warn', name: 'Sixth sense', about: 'An orange arc shows from where somebody aims at you' },
  { k: 'ghost', name: 'Ghost', about: 'Your shots are quiet and do not show you on their map' },
  { k: 'skin', name: 'Iron skin', about: 'Almost nothing hurts, and your health comes back after two seconds' },
  { k: 'rise', name: 'Gets up alone', about: 'Three seconds after you go down, as often as it takes' },
  { k: 'legs', name: 'Fast legs', about: 'You run 15% faster and jump once more in the air' },
  { k: 'storm', name: 'Storm proof', about: 'The storm hardly hurts, and you see through it' },
  { k: 'tool', name: 'Endless tools', about: 'They never run out and are ready again quickly' },
  { k: 'bag', name: 'Every weapon', about: 'Change your weapon and tool in the middle of a round' },
  { k: 'cards', name: 'All cards', about: 'Every card works from the first round on' },
];
export const SIGHT = ['eyes'];
// more, wide: how far beside somebody a shot still counts, in metres, and for each metre between them. soon: seconds between two grenades, wait: times the wait of the other tools. fog: how much of the storm is left to see.
export const ACE = { dmg: 3, rate: 1.25, spread: 0.2, kick: 0.2, reach: 2, low: 0.9, more: 0.5, wide: 0.035, hurt: 0.05, rest: 2, heal: 30, rise: 3, move: 1.15, storm: 0.1, soon: 3, wait: 0.25, fog: 0.16 };
// What a weapon is like in somebody's hands, with their cards. ace: the parts of a head start that are on, or nothing. free: it never runs empty
export function arm(gun, cards, ace = null) {
  const g = GUNS[gun], n = (k) => count(cards, k), a = { ...g, i: gun, mag: Math.round(g.mag * (1 + 0.4 * n('big'))), load: g.load / (1 + 0.5 * n('quick')), spread: g.spread * 0.6 ** n('steady'), run: g.run * 0.7 ** n('steady'), dmg: g.dmg * (1 + 0.09 * n('hard')), move: g.move * (1 + 0.08 * n('light')) };
  if (ace?.includes('gun')) { a.dmg *= ACE.dmg; a.rate *= ACE.rate; a.spread *= ACE.spread; a.run *= ACE.spread; a.kick *= ACE.kick; a.near *= ACE.reach; a.far *= ACE.reach; a.low = Math.max(a.low, ACE.low); if (a.hip) a.hip *= ACE.spread; }
  if (ace?.includes('legs')) a.move *= ACE.move; if (ace?.includes('ammo')) a.free = true; return a;
}
export const health = (cards) => HP + 20 * count(cards, 'thick');
export const uses = (tool, cards, ace) => { const t = TOOLS[tool], n = count(cards, 'spare'); if (ace?.includes('tool')) return { n: 99, wait: t.n > 50 ? t.wait * ACE.wait : ACE.soon }; return t.n > 50 ? { n: t.n, wait: t.wait * 0.65 ** n } : { n: t.n + n, wait: t.wait }; };
export const weaker = (g, d) => (d <= g.near ? 1 : d >= g.far ? g.low : 1 - ((d - g.near) / (g.far - g.near)) * (1 - g.low));

// ---------------------------------------------------------------- the world
export const topAt = (s, x, z) => { if (s.k !== 'r') return s.y1; const q = s.ax === 'x' ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0); return s.ya + (s.yb - s.ya) * Math.max(0, Math.min(1, q)); };
export const lowAt = (s, x, z) => (s.thin ? topAt(s, x, z) - 0.3 : s.y0);
let GRID, N; // squares of four metres, and the solids that touch each of them
onMap((m) => { N = Math.ceil((HALF * 2 + 8) / CELL); if (m.grid) { GRID = m.grid; return; } GRID = m.grid = new Map(); for (const s of m.S) { if (s.ghost) continue; s.n = 0; for (let x = Math.floor((s.x0 + HALF + 3) / CELL); x <= Math.floor((s.x1 + HALF + 5) / CELL); x++) for (let z = Math.floor((s.z0 + HALF + 3) / CELL); z <= Math.floor((s.z1 + HALF + 5) / CELL); z++) { const k = x * N + z; GRID.has(k) ? GRID.get(k).push(s) : GRID.set(k, [s]); } } });
const NONE = [];
// How far a point is from a solid, seen from above: negative inside, with the way out.
export function gap(s, x, z) {
  if (s.k === 'c') { const dx = x - s.x, dz = z - s.z, l = Math.hypot(dx, dz) || 1e-6; return [l - s.r, dx / l, dz / l]; }
  let px = x, pz = z, c = 1, n = 0;
  if (s.a) { c = Math.cos(s.a); n = Math.sin(s.a); const dx = x - s.x, dz = z - s.z; px = s.x + dx * c - dz * n; pz = s.z + dx * n + dz * c; }
  const ax = s.lx0 ?? s.x0, bx = s.lx1 ?? s.x1, az = s.lz0 ?? s.z0, bz = s.lz1 ?? s.z1, ox = Math.max(ax - px, px - bx), oz = Math.max(az - pz, pz - bz); let nx, nz, l;
  if (ox <= 0 && oz <= 0) { l = Math.max(ox, oz); if (ox > oz) { nx = px - ax < bx - px ? -1 : 1; nz = 0; } else { nx = 0; nz = pz - az < bz - pz ? -1 : 1; } }
  else { const ex = px < ax ? px - ax : px > bx ? px - bx : 0, ez = pz < az ? pz - az : pz > bz ? pz - bz : 0; l = Math.hypot(ex, ez); nx = ex / l; nz = ez / l; }
  return s.a ? [l, nx * c + nz * n, -nx * n + nz * c] : [l, nx, nz];
}
// The city is the same for everybody; barriers and smoke belong to one match.
export class World {
  constructor() { this.walls = []; this.smoke = []; }
  near(x, z) { const a = GRID.get(key(x, z)) || NONE; return this.walls.length ? a.concat(this.walls) : a; }
  // The highest floor under a point, not higher than y + up.
  floor(x, y, z, up = 0.1, r = 0.02) { let best = -1e9, s0 = null; for (const s of this.near(x, z)) { if (s.y0 > y + up) continue; const t = topAt(s, x, z); if (t <= y + up && t > best && gap(s, x, z)[0] <= r) { best = t; s0 = s; } } return s0 && { y: best, s: s0 }; }
  // Is there room for somebody to stand?
  fits(x, y, z, r = WIDE - 0.04, tall = TALL) { for (const s of this.near(x, z)) { if (lowAt(s, x, z) >= y + tall || s.y1 <= y + 0.02) continue; const g = gap(s, x, z); if (g[0] < r && (s.k === 'r' ? topAt(s, x - g[1] * Math.max(0, g[0]), z - g[2] * Math.max(0, g[0])) > y + STEP : true)) return false; } return true; }
  // May somebody who is low stand up here?
  head(b) { for (const s of this.near(b.x, b.z)) { const low = lowAt(s, b.x, b.z); if (low > b.y + 0.9 && low < b.y + TALL && gap(s, b.x, b.z)[0] < 0.22) return false; } return true; }
  // A straight line: how far until something solid. Returns { t, s, n } or null. d has length 1.
  ray(ox, oy, oz, dx, dy, dz, max) {
    let best = max, hit = null, nx = 0, ny = 0, nz = 0, cx = Math.floor((ox + HALF + 4) / CELL), cz = Math.floor((oz + HALF + 4) / CELL); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, qx = Math.abs(CELL / (dx || 1e-9)), qz = Math.abs(CELL / (dz || 1e-9));
    let tx = ((dx > 0 ? cx + 1 : cx) * CELL - HALF - 4 - ox) / (dx || 1e-9), tz = ((dz > 0 ? cz + 1 : cz) * CELL - HALF - 4 - oz) / (dz || 1e-9), t = 0; const tag = ++mark;
    const test = (s) => {
      if (s.n === tag) return; s.n = tag; let lo = 0, hi = best, ax = 0, ay = 0, az = 0;
      const cut = (d, o, a, b, x, y, z) => { if (Math.abs(d) < 1e-9) { if (o < a || o > b) hi = -1; return; } let u = (a - o) / d, v = (b - o) / d, m = -1; if (u > v) { [u, v] = [v, u]; m = 1; } if (u > lo) { lo = u; ax = x * m; ay = y * m; az = z * m; } if (v < hi) hi = v; };
      if (s.k === 'c') { const ex = ox - s.x, ez = oz - s.z, a = dx * dx + dz * dz, b = ex * dx + ez * dz, c = ex * ex + ez * ez - s.r * s.r, q = b * b - a * c; if (a < 1e-9 ? c > 0 : q < 0) return; if (a >= 1e-9) { const w = Math.sqrt(q), u = (-b - w) / a, v = (-b + w) / a; if (u > lo) { lo = u; ax = (ex + dx * u) / s.r; az = (ez + dz * u) / s.r; } if (v < hi) hi = v; } cut(dy, oy, s.y0, s.y1, 0, 1, 0); }
      else if (s.a) { const c = Math.cos(s.a), n = Math.sin(s.a), ex = ox - s.x, ez = oz - s.z, px = ex * c - ez * n, pz = ex * n + ez * c, vx = dx * c - dz * n, vz = dx * n + dz * c; cut(vx, px, s.lx0 - s.x, s.lx1 - s.x, 1, 0, 0); cut(vz, pz, s.lz0 - s.z, s.lz1 - s.z, 0, 0, 1); cut(dy, oy, s.y0, s.y1, 0, 1, 0); const kx = ax * c + az * n; az = -ax * n + az * c; ax = kx; }
      else { cut(dx, ox, s.x0, s.x1, 1, 0, 0); if (hi < lo) return; cut(dz, oz, s.z0, s.z1, 0, 0, 1); if (hi < lo) return; if (s.k !== 'r') cut(dy, oy, s.y0, s.y1, 0, 1, 0); else { // below the slope: y - top(x) <= 0
        const m = s.ax === 'x' ? (s.yb - s.ya) / (s.x1 - s.x0) : (s.yb - s.ya) / (s.z1 - s.z0), f = oy - s.ya - m * (s.ax === 'x' ? ox - s.x0 : oz - s.z0), v = dy - m * (s.ax === 'x' ? dx : dz), l = Math.hypot(1, m), half = (a, b, k) => { if (Math.abs(b) < 1e-9) { if (a > 0) hi = -1; return; } const u = -a / b; if (b < 0) { if (u > lo) { lo = u; ay = k / l; ax = s.ax === 'x' ? (-m * k) / l : 0; az = s.ax === 'x' ? 0 : (-m * k) / l; } } else if (u < hi) hi = u; };
        half(f, v, 1); if (s.thin) half(-f - 0.3, -v, -1); else cut(dy, oy, s.y0, s.y1, 0, 1, 0); } }
      if (lo <= hi && lo < best && (lo > 0 || hi > 0)) { best = lo; hit = s; nx = ax; ny = ay; nz = az; }
    };
    for (const s of this.walls) test(s);
    for (let i = 0; i < 120 && t < best; i++) { if (cx < 0 || cz < 0 || cx >= N || cz >= N) break; const a = GRID.get(cx * N + cz); if (a) for (const s of a) test(s); if (tx < tz) { t = tx; tx += qx; cx += sx; } else { t = tz; tz += qz; cz += sz; } }
    return hit && { t: best, s: hit, n: [nx, ny, nz] };
  }
  open(a, b, eyes = false) { // nothing solid between two points; eyes: cloth and smoke count too
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz); if (l < 0.05) return true;
    if (eyes) {
      for (const v of VEILS) { const px = v.x1 - v.x0, pz = v.z1 - v.z0, q = dx * pz - dz * px; if (Math.abs(q) < 1e-9) continue; const t = ((v.x0 - a[0]) * pz - (v.z0 - a[2]) * px) / q, u = ((v.x0 - a[0]) * dz - (v.z0 - a[2]) * dx) / q; if (t > 0 && t < 1 && u > 0 && u < 1) { const y = a[1] + dy * t; if (y > v.y0 && y < v.y1) return false; } }
      for (const s of this.smoke) { const t = Math.max(0, Math.min(1, ((s.x - a[0]) * dx + (s.y - a[1]) * dy + (s.z - a[2]) * dz) / (l * l))); if (Math.hypot(a[0] + dx * t - s.x, a[1] + dy * t - s.y, a[2] + dz * t - s.z) < s.r * 0.86) return false; }
    }
    return !this.ray(a[0], a[1], a[2], dx / l, dy / l, dz / l, l - 0.02);
  }
}
let mark = 0;
export const barrier = (x, y, z, a, id) => ({ k: 'b', x, z, a, id, hp: 260, y0: y, y1: y + 1.45, lx0: x - 1.25, lx1: x + 1.25, lz0: z - 0.13, lz1: z + 0.13, x0: x - 1.3, x1: x + 1.3, z0: z - 1.3, z1: z + 1.3, m: 'shield', n: 0 });
export function wet(x, y, z) { for (const p of POOLS) if (y < p.y - 0.05 && y > p.y - 1.2 && (p.r ? Math.hypot(x - p.x, z - p.z) < p.r : x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1)) return p; return null; }

// ---------------------------------------------------------------- one small step in time
// go = { x, z, jump, duck }: the way somebody wants to go, at most 1 long. sp: their speed. Returns what just happened: jump, land, slide, climb or nothing.
export const body = (x, y, z) => ({ x, y, z, vx: 0, vy: 0, vz: 0, on: 1, air: 0, hop: 0, low: 0, slide: 0, wait: 0, up: 0, hops: 0, push: 0, hook: null, sp: 1, more: 0, long: 0 });
export const tall = (b) => TALL - b.low * (TALL - LOW);
export function step(b, go, dt, w) {
  if (dt > 0.012 && Math.hypot(b.vx, b.vz) * dt > 0.34) { const a = step(b, go, dt / 2, w), c = step(b, { ...go, jump: false }, dt / 2, w); return a || c; } // very fast: two short steps, so that nobody gets past a thin wall
  let what = ''; const l = Math.hypot(go.x, go.z), k = l > 1 ? 1 / l : 1, was = b.y, ox = b.x, oz = b.z, ground = !!b.on, h = tall(b); b.wait = Math.max(0, b.wait - dt); b.push = Math.max(0, b.push - dt);
  if (b.hook) { // on the way up
    const dx = b.hook.x - b.x, dy = b.hook.y - b.y, dz = b.hook.z - b.z, d = Math.hypot(dx, dy, dz); b.hook.t -= dt;
    if (d < 1.3 || b.hook.t <= 0) { b.vx *= 0.45; b.vz *= 0.45; b.vy = Math.max(b.vy * 0.4, dy > -1 ? 6.6 : 1); b.hook = null; b.air = 1; }
    else { const v = 18; b.vx += ((dx / d) * v - b.vx) * Math.min(1, dt * 12); b.vy += ((dy / d) * v - b.vy) * Math.min(1, dt * 12); b.vz += ((dz / d) * v - b.vz) * Math.min(1, dt * 12); b.on = 0; }
  } else if (b.up) { // climbing a ledge
    b.vx = b.vz = 0; b.vy = 6.4; if (b.y >= b.up - 0.02) { b.y = b.up + 0.02; b.vy = 1.2; b.vx = b.ux * 4.2; b.vz = b.uz * 4.2; b.up = 0; b.air = 0; } else if ((b.ut -= dt) < 0) b.up = 0;
  } else {
    const slow = go.duck && !b.slide && ground ? 0.5 : 1, v = RUN * b.sp * slow * (ground && wet(b.x, b.y, b.z) ? 0.84 : 1), tx = go.x * k * v, tz = go.z * k * v, sp = Math.hypot(b.vx, b.vz);
    if (go.duck && !b.held && ground && sp > 3.6 && !b.wait && l > 0.3) { const q = Math.max(10.4 + b.long * 1.6, sp); b.vx = (go.x / l) * q; b.vz = (go.z / l) * q; b.slide = 0.72 + b.long * 0.4; b.wait = b.long ? 1.1 : 1.7; what = 'slide'; }
    if (b.slide > 0) { b.slide -= dt; const f = Math.max(0, 1 - (dt * (ground ? 5.2 : 0.6)) / Math.max(1, sp)); b.vx *= f; b.vz *= f; b.vx += go.x * k * dt * 7; b.vz += go.z * k * dt * 7; if (b.slide <= 0 || sp < 3) b.slide = 0; }
    else { const ex = tx - b.vx, ez = tz - b.vz, e = Math.hypot(ex, ez), hold = b.push > 0 ? 6 : ground ? (l > 0.05 ? 58 : 66) : 17, m = Math.min(1, (hold * dt) / (e || 1)); if (ground || b.push <= 0) if (ground || l > 0.05) { b.vx += ex * m; b.vz += ez * m; } }
    b.hop = go.jump ? 0.13 : Math.max(0, b.hop - dt); b.air = ground ? 0 : b.air + dt; if (ground) b.hops = b.more;
    if (b.hop && (b.air < 0.1 || b.hops > 0)) { if (b.air >= 0.1) b.hops--; b.vy = JUMP; b.on = 0; b.air = 1; b.hop = 0; if (b.slide > 0) { b.slide = 0; b.wait = Math.min(b.wait, 0.5); } what = 'jump'; }
    b.vy -= (b.vy > 0 ? UP : DOWN) * dt; if (b.vy < -34) b.vy = -34;
  }
  b.held = !!go.duck; if (b.tight > 0) b.tight -= dt; b.low = Math.max(0, Math.min(1, b.low + (go.duck || b.slide > 0 || b.tight > 0 || (b.low > 0 && !w.head(b)) ? dt : -dt) * 8));
  b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; const jumped = !b.on && ground; b.on = 0;
  let high = -1e9, wall = null, soft = 0, tight = false, block = false; const reach = ground && !jumped ? STEP : 0.14;
  for (const s of w.near(b.x, b.z)) {
    if (b.y > s.y1 + 0.6 || b.y + h < s.y0) continue; const [far, nx, nz] = gap(s, b.x, b.z); if (far >= WIDE) continue;
    const e = Math.max(0, far), top = s.k === 'r' ? topAt(s, b.x - nx * e, b.z - nz * e) : s.y1, bottom = s.thin ? top - 0.3 : s.y0, old = s.k === 'r' ? Math.min(top, topAt(s, ox, oz)) : top; // old: how high a slope was where somebody comes from
    if (b.vy * dt <= Math.max(0, top - old) + 0.001 && far < 0.14 && was >= old - reach - 0.02) { if (top > high && (b.y <= top + 0.001 || (ground && !jumped && b.y - top < 0.42))) { high = top; soft = s.spring || 0; } continue; }
    if (b.y >= top - 0.03 || b.y + h <= bottom + 0.02) continue;
    if (b.vy > 0 && was + h <= bottom + 0.14 && far < 0.22) { b.y = bottom - h; b.vy = 0; if (!(b.tight > 0)) b.up = 0; if (b.hook) b.hook.t = 0; continue; }
    if (s.thin && far <= 0 && was < bottom) { // the head meets a flight of stairs from below: back to where it is higher
      if (b.vy > 0) { b.vy = 0; b.up = 0; b.y = Math.max(was, Math.min(b.y, bottom - h)); if (b.hook) b.hook.t = 0; } if (b.y + h <= bottom + 0.02) continue;
      const m = (s.yb - s.ya) / (s.ax === 'x' ? s.x1 - s.x0 : s.z1 - s.z0), d = Math.max(-0.6, Math.min(0.6, (b.y + h - bottom) / m)); tight = true; if (s.ax === 'x') { b.x += d; if (b.vx * d < 0) b.vx = 0; } else { b.z += d; if (b.vz * d < 0) b.vz = 0; } continue;
    }
    if (top <= was + reach && far > 0.1) continue; // a small step, soon under the feet
    if (far < -0.1 && (was + h <= bottom + 0.08 || gap(s, ox, oz)[0] > 0)) { block = true; continue; } // the floor rises and the ceiling does not: no way on
    const p = WIDE - far; b.x += nx * p; b.z += nz * p; const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= v * nx; b.vz -= v * nz; if (b.hook && v < -9) b.hook.t = Math.min(b.hook.t, 0.25); }
    if (!wall || top < wall[0]) wall = [top, nx, nz, s];
  }
  if (high > -1e8 && b.y <= high + 0.42) { b.y = high; if (soft && b.vy < -2.4 && !go.duck) { b.vy = Math.min(12.5, Math.max(8.6, -b.vy * 0.96)); b.air = 1; b.up = 0; what = 'spring'; } // a cloth roof throws everybody up again, and higher with every jump; who ducks stays
    else { if (!ground && b.vy < -5.5) what = what || 'land'; b.vy = 0; b.on = 1; b.air = 0; b.up = 0; } }
  if (block) { b.x = ox; b.z = oz; b.vx = b.vz = 0; if (ground && !jumped) { b.y = was; b.vy = 0; b.on = 1; b.air = 0; return what; } }
  else if (wall || tight) for (const s of w.near(b.x, b.z)) { // pushed out of one thing into another: back to where there was room
    if (s.y1 <= b.y + STEP || gap(s, b.x, b.z)[0] >= 0.2) continue; const top = s.k === 'r' ? topAt(s, b.x, b.z) : s.y1; if (top <= b.y + STEP + 0.02 || (s.thin ? top - 0.3 : s.y0) >= b.y + h - 0.05) continue;
    b.x = ox; b.z = oz; b.vx = b.vz = 0; break;
  }
  // Pull up onto a ledge: in the air, towards a wall whose top is not too high.
  if (wall && !b.on && !b.up && !b.hook && l > 0.3 && b.vy < 5.2) { const [t, nx, nz] = wall, rise = t - b.y, into = -(go.x * nx + go.z * nz) / l; if (into > 0.55 && rise > 0.2 && rise < 1.72 && w.fits(b.x - nx * 0.62, t + 0.03, b.z - nz * 0.62, 0.2, 1.2) && w.fits(b.x, b.y + 0.5, b.z, 0.2, rise + 0.7)) { b.up = t; b.ux = -nx; b.uz = -nz; b.ut = 0.6; what = 'climb'; if (!w.fits(b.x - nx * 0.62, t + 0.03, b.z - nz * 0.62, 0.2)) b.tight = 0.45; } }
  return what;
}

// ---------------------------------------------------------------- what a shot hits
export const eye = (b) => b.y + tall(b) - 0.2;
// Somebody as two shapes: a round body and a head. Returns how far away the line meets them and what part, or null. more: a little help for thumbs.
export function meets(ox, oy, oz, dx, dy, dz, b, more = 0) {
  const h = tall(b), hy = b.y + h - 0.17, px = b.x - ox, pz = b.z - oz, q = px * dx + (hy - oy) * dy + pz * dz;
  if (q > 0) { const d = Math.hypot(ox + dx * q - b.x, oy + dy * q - hy, oz + dz * q - b.z); if (d < 0.17 + more * 0.35) return [Math.max(0, q - 0.12), 'head']; }
  const a = dx * dx + dz * dz; if (a < 1e-6) return null; const t = (px * dx + pz * dz) / a; if (t < 0) return null;
  const r = 0.31 + more, d = Math.hypot(ox + dx * t - b.x, oz + dz * t - b.z); if (d > r) return null;
  const y = oy + dy * t; return y > b.y - more && y < b.y + h - 0.24 + more * 0.5 ? [Math.max(0, t - 0.28), 'body'] : null;
}
// A shell or a grenade: { x, y, z, vx, vy, vz }. Returns 'hit' when it touches something. bounce: how much it springs back.
export function fly(p, dt, w, g = 14, bounce = 0) {
  p.vy -= g * dt; const v = Math.hypot(p.vx, p.vy, p.vz), l = v * dt; if (l < 1e-5) return ''; const dx = p.vx / v, dy = p.vy / v, dz = p.vz / v, h = w.ray(p.x, p.y, p.z, dx, dy, dz, l + 0.08);
  if (!h) { p.x += dx * l; p.y += dy * l; p.z += dz * l; return p.y < -14 ? 'hit' : ''; }
  const t = Math.max(0, h.t - 0.08); p.x += dx * t; p.y += dy * t; p.z += dz * t; if (!bounce) return 'hit';
  const [nx, ny, nz] = h.n, q = p.vx * nx + p.vy * ny + p.vz * nz, f = ny > 0.5 ? 0.72 : 0.9; p.vx = (p.vx - (1 + bounce) * q * nx) * f; p.vy = (p.vy - (1 + bounce) * q * ny) * f; p.vz = (p.vz - (1 + bounce) * q * nz) * f; if (ny > 0.5 && Math.abs(p.vy) < 1) p.vy = 0; p.x += nx * 0.02; p.y += ny * 0.02; p.z += nz * 0.02; return 'bounce';
}
export const LASTS = 60; // so many seconds somebody on the ground can still be picked up
// The storm: circles over time [second, x, z, radius], straight lines between them.
export function stormAt(list, t) { if (!list) return [0, 0, 999]; let i = 0; while (i + 1 < list.length && list[i + 1][0] <= t) i++; const a = list[i], b = list[i + 1]; if (!b) return [a[1], a[2], a[3]]; const k = (t - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k]; }
export const way = (yaw, pitch) => { const c = Math.cos(pitch); return [Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c]; };
