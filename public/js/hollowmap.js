// The hotel in Hollow: rooms, halls, furniture and places to work. One unit is one floor tile.
// The server, the app and the picture of the map are all made from this file.
export const W = 77, H = 71;
export const ROOMS = [ // id, name, x, y, width, height
  ['library', 'Library', 2, 3, 13, 10], ['suite', 'Room 13', 4, 16, 11, 9], ['bar', 'Bar', 2, 28, 13, 11], ['kitchen', 'Kitchen', 2, 42, 13, 10],
  ['ballroom', 'Ballroom', 22, 3, 14, 13], ['lobby', 'Lobby', 22, 23, 14, 12], ['boiler', 'Boiler room', 22, 42, 14, 10],
  ['pool', 'Pool', 43, 3, 12, 12], ['green', 'Greenhouse', 43, 18, 12, 10], ['power', 'Power room', 43, 31, 11, 8], ['laundry', 'Laundry', 43, 42, 12, 10],
  ['theatre', 'Theatre', 62, 3, 13, 15], ['chapel', 'Chapel', 62, 21, 13, 14], ['infirmary', 'Infirmary', 62, 38, 13, 14],
  ['cellar', 'Wine cellar', 2, 59, 13, 10], ['crypt', 'Crypt', 22, 59, 14, 10], ['garage', 'Garage', 43, 59, 12, 10], ['star', 'Star tower', 62, 59, 13, 10],
].map(([id, name, x, y, w, h]) => ({ id, name, x, y, w, h }));
export const HALLS = [[17, 5, 3, 52], [38, 5, 3, 52], [17, 18, 24, 3], [17, 37, 24, 3], [57, 5, 3, 52], [4, 54, 69, 3]];
// Openings between a room and a hall, or between two rooms: x, y, width, height, rooms that can be locked by it.
export const DOORS = [
  [15, 8, 2, 2, 'library'], [20, 8, 2, 2, 'ballroom'], [36, 8, 2, 2, 'ballroom'], [27, 16, 3, 2, 'ballroom'], [27, 21, 3, 2, 'lobby'], [27, 35, 3, 2, 'lobby'], [20, 28, 2, 2, 'lobby'], [36, 28, 2, 2, 'lobby'],
  [15, 20, 2, 2, 'suite'], [7, 25, 2, 3, 'suite', 'bar'], [15, 33, 2, 2, 'bar'], [10, 39, 2, 3, 'bar', 'kitchen'], [15, 46, 2, 2, 'kitchen'], [20, 45, 2, 2, 'boiler'], [36, 45, 2, 2, 'boiler'], [26, 40, 2, 2, 'boiler'],
  [41, 8, 2, 2, 'pool'], [48, 15, 2, 3, 'pool', 'green'], [41, 22, 2, 2, 'green'], [41, 34, 2, 2, 'power'], [49, 39, 2, 3, 'power', 'laundry'], [41, 46, 2, 2, 'laundry'],
  [55, 8, 2, 2, 'pool'], [55, 22, 2, 2, 'green'], [54, 34, 3, 2, 'power'], [55, 46, 2, 2, 'laundry'], [7, 52, 2, 2, 'kitchen'], [28, 52, 2, 2, 'boiler'], [48, 52, 2, 2, 'laundry'],
  [60, 7, 2, 2, 'theatre'], [68, 18, 2, 3, 'theatre', 'chapel'], [60, 27, 2, 2, 'chapel'], [68, 35, 2, 3, 'chapel', 'infirmary'], [60, 44, 2, 2, 'infirmary'], [68, 52, 2, 2, 'infirmary'],
  [4, 57, 2, 2, 'cellar'], [11, 57, 2, 2, 'cellar'], [28, 57, 2, 2, 'crypt'], [48, 57, 2, 2, 'garage'], [68, 57, 2, 2, 'star'],
  [15, 63, 7, 2, 'cellar', 'crypt'], [36, 63, 7, 2, 'crypt', 'garage'], [55, 63, 7, 2, 'garage', 'star'], // tunnels
].map(([x, y, w, h, ...rooms]) => ({ x, y, w, h, rooms }));
// Furniture nobody can walk through: kind, x, y, width, height.
export const THINGS = [
  ['shelf', 2, 3, 5, 1], ['shelf', 10, 3, 5, 1], ['shelf', 4, 6, 5, 1], ['shelf', 4, 9, 5, 1], ['desk', 10.5, 8, 3, 1.4], ['globe', 2, 11.5, 1, 1], ['plant', 13.8, 11.8, 1, 1],
  ['bed', 4, 16, 3, 4], ['night', 7, 16, 1, 1], ['wardrobe', 10, 16, 2, 1], ['musicbox', 12.6, 16, 1.6, 1], ['chair', 4.3, 22.4, 1.2, 1.2],
  ['bottles', 2, 28, 4.6, 1], ['counter', 3.5, 30.4, 6, 1], ['radio', 10, 28, 1.6, 1], ['table', 4, 34, 1.6, 1.6], ['table', 9, 35, 1.6, 1.6], ['table', 12, 30.6, 1.6, 1.6],
  ['stove', 2, 42, 3, 1], ['sink', 5, 42, 2, 1], ['oven', 7, 42, 2, 1], ['fridge', 13, 50.6, 2, 1], ['island', 5, 46, 5, 2], ['crate', 2, 50, 2, 2],
  ['pillar', 24, 6, 1, 1], ['pillar', 33, 6, 1, 1], ['pillar', 24, 12, 1, 1], ['pillar', 33, 12, 1, 1], ['piano', 30, 3, 3, 1.8], ['candlering', 28, 7.4, 2, 1.2],
  ['bell', 27.5, 27.6, 3, 1.8], ['keyboard', 23, 23, 3, 0.6], ['bigclock', 33, 23, 1.4, 1], ['sofa', 22.4, 31.6, 1.2, 2.6], ['sofa', 34.4, 31.6, 1.2, 2.6], ['plant', 22.2, 26, 1, 1], ['plant', 34.8, 26, 1, 1],
  ['furnace', 28.4, 42, 3.6, 2], ['gauge', 23, 42, 2, 0.8], ['tank', 34, 48, 2, 3], ['coal', 22, 49, 2.6, 2.6], ['valve', 34, 42, 1.4, 0.8],
  ['water', 46, 6, 6, 6], ['lounger', 43.3, 11, 1.2, 2.4], ['pump', 53, 10, 1.6, 1.4], ['window', 48, 3, 3, 0.4],
  ['planter', 45, 20.6, 4, 1.2], ['planter', 45, 24, 3.4, 1.2], ['tree', 43.2, 18, 1.4, 1.4], ['palm', 53.4, 26.4, 1.4, 1.4],
  ['panel', 44.6, 31, 2.6, 0.7], ['switches', 48, 31, 1.8, 0.7], ['mast', 51, 31, 1.8, 0.8], ['generator', 45, 35, 3, 2],
  ['washer', 43, 42, 2, 1], ['basin', 45.2, 42, 2, 1], ['dryer', 53, 42, 2, 1], ['linen', 44, 48, 2.4, 1.8], ['keycart', 51.4, 47.6, 1.8, 1.2], ['valve', 13.8, 42, 1.2, 0.8],
  ['lightbox', 62, 3, 1.8, 0.8], ['stage', 64.4, 3, 8.4, 3], ['seats', 63.6, 9, 4, 1], ['seats', 63.6, 11.2, 4, 1], ['seats', 63.6, 13.4, 4, 1], ['seats', 70.4, 9, 4, 1], ['seats', 70.4, 11.2, 4, 1], ['seats', 70.4, 13.4, 4, 1], ['projector', 62.2, 15.8, 1.8, 1.4],
  ['altar', 64.2, 21, 3.2, 1.4], ['organ', 71, 21, 3, 1.4], ['pew', 63.4, 25.4, 4, 0.9], ['pew', 63.4, 27.8, 4, 0.9], ['pew', 63.4, 30.2, 4, 0.9], ['pew', 70.4, 25.4, 4, 0.9], ['pew', 70.4, 27.8, 4, 0.9], ['pew', 70.4, 30.2, 4, 0.9], ['angel', 62.2, 33.5, 1.2, 1.2], ['angel', 73.6, 33.5, 1.2, 1.2],
  ['cot', 62.3, 38, 1.7, 3], ['cot', 64.8, 38, 1.7, 3], ['medicine', 70.4, 38, 2.2, 0.8], ['cot', 73.1, 38, 1.7, 3], ['optable', 67.2, 43.6, 3.2, 1.5], ['heart', 63, 47.6, 1.8, 1], ['wheelchair', 72.8, 46.6, 1.3, 1.5], ['crate', 72.8, 49.9, 2, 2],
  ['barrels', 6.4, 59, 4.2, 1.6], ['rack', 2.8, 66, 4.6, 1], ['rack', 2.8, 62.6, 4.6, 1], ['table', 10.6, 66.4, 1.6, 1.6],
  ['tomb', 24.2, 61.8, 1.5, 3], ['tomb', 32.4, 61.8, 1.5, 3], ['tomb', 27.2, 63.4, 3.6, 1.8], ['angel', 22.1, 59.1, 1.2, 1.2], ['angel', 34.6, 67.6, 1.2, 1.2], ['keyboard', 31, 59, 3, 0.6],
  ['car', 45.4, 62.4, 5.4, 2.6], ['workbench', 43.2, 59, 3.8, 0.9], ['pump', 53, 59.2, 1.6, 1.4], ['tyres', 43.3, 66.9, 1.9, 1.9], ['crate', 52.8, 66.8, 2, 2],
  ['bigclock', 62.6, 59, 1.4, 1], ['shelf', 71.4, 59, 3, 1], ['scope', 66.8, 62.6, 3.4, 2.8], ['desk', 71, 66.8, 3, 1.4], ['globe', 62.4, 67.6, 1, 1],
].map(([kind, x, y, w, h]) => ({ kind, x, y, w, h }));
// Work for the guests: which small game, what it is called, and where to stand.
export const JOBS = [
  ['candles', 'Light the candles', 'library', 12, 10.1], ['salt', 'Draw the salt circle', 'library', 3, 8],
  ['music', 'Repeat the music box', 'suite', 13.4, 17.7], ['salt', 'Draw the salt circle', 'suite', 10, 22.4],
  ['radio', 'Tune the radio', 'bar', 10.8, 29.7], ['pour', 'Pour the drink', 'bar', 5, 29.7],
  ['pour', 'Fill the kettle', 'kitchen', 6, 43.7], ['clock', 'Set the oven clock', 'kitchen', 8, 43.7],
  ['candles', 'Light the chandelier', 'ballroom', 29, 9.3], ['music', 'Play the piano', 'ballroom', 31.5, 5.5],
  ['keys', 'Hang up the keys', 'lobby', 24.5, 24.4], ['clock', 'Wind the big clock', 'lobby', 33.7, 24.7],
  ['gauge', 'Check the pressure', 'boiler', 24, 43.6], ['wires', 'Fix the furnace wires', 'boiler', 30.2, 44.7],
  ['wipe', 'Wipe the window', 'pool', 49.5, 4.2], ['gauge', 'Check the pump', 'pool', 52.5, 12.2],
  ['pour', 'Water the plants', 'green', 47, 22.6], ['salt', 'Draw the salt circle', 'green', 51, 24.6],
  ['wires', 'Fix the fuse box', 'power', 45.9, 32.5], ['radio', 'Find the signal', 'power', 51.9, 32.6],
  ['wipe', 'Clean the laundry window', 'laundry', 46.2, 43.7], ['keys', 'Sort the room keys', 'laundry', 52.3, 49.6],
  ['wires', 'Fix the stage lights', 'theatre', 62.9, 4.6], ['radio', 'Tune the film sound', 'theatre', 64.7, 16.4],
  ['candles', 'Light the altar candles', 'chapel', 65.8, 23.2], ['music', 'Play the organ', 'chapel', 72.5, 23.4],
  ['pour', 'Mix the medicine', 'infirmary', 71.5, 39.6], ['gauge', 'Check the heart machine', 'infirmary', 63.9, 49.4],
  ['pour', 'Fill the wine bottle', 'cellar', 8.5, 61.4], ['candles', 'Light the cellar candles', 'cellar', 11.4, 65.7],
  ['salt', 'Draw the salt circle', 'crypt', 25, 67], ['keys', 'Hang up the crypt keys', 'crypt', 32.5, 60.4],
  ['wires', 'Fix the old car', 'garage', 51.5, 63.7], ['gauge', 'Check the air pump', 'garage', 53.8, 61.3],
  ['wipe', 'Clean the telescope', 'star', 66.2, 64], ['clock', 'Wind the star clock', 'star', 63.3, 60.7],
].map(([kind, name, room, x, y]) => ({ kind, name, room, x, y }));
// Mirrors: only a Hollow can walk through, to the other mirrors of the same set.
export const MIRRORS = [
  ['library', 8.5, 3.8, 0], ['suite', 9, 16.8, 0], ['bar', 13, 28.8, 0],
  ['ballroom', 27, 3.8, 1], ['pool', 45, 3.8, 1], ['green', 52, 18.8, 1],
  ['kitchen', 12.9, 42.8, 2], ['boiler', 32.9, 42.8, 2], ['laundry', 48.1, 42.8, 2],
  ['theatre', 73.9, 3.8, 1], ['cellar', 14.1, 59.8, 0], ['crypt', 25.6, 59.8, 2],
  ['chapel', 62.9, 21.8, 3], ['infirmary', 67.3, 38.8, 3], ['garage', 51.4, 59.8, 3], ['star', 65.6, 59.8, 3],
].map(([room, x, y, set]) => ({ room, x, y, set }));
// What an evil ghost can do, and how much of its will that takes. near: it needs a living guest close by.
export const POWERS = [
  { k: 'steps', name: 'Footprints', cost: 45, near: true, about: 'Black footprints follow a guest, as if they had just taken somebody' },
  { k: 'scare', name: 'Haunt', cost: 40, near: true, about: 'A guest sees a monster, can hardly see anything else and walks slowly' },
  { k: 'mark', name: 'Point out', cost: 30, near: true, about: 'Every Hollow sees where this guest is for ten seconds' },
  { k: 'flick', name: 'Flicker', cost: 25, about: 'The lights of this room blink, nobody in it sees far' },
  { k: 'move', name: 'Possess', cost: 25, about: 'Slams the next door, or makes the next piece of work jump about' },
  { k: 'knock', name: 'False thud', cost: 20, about: 'It sounds as if somebody is taken in a room you pick' },
];
export const CLOSE = 5; // how near a ghost has to be to a guest
export const BELL = { x: 29, y: 30 }, FUSES = { x: 48.9, y: 32.5 }, VALVES = [{ x: 34.7, y: 43.6, room: 'boiler' }, { x: 14.4, y: 43.6, room: 'kitchen' }];
export const SEATS = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + Math.PI / 12; return [29 + Math.sin(a) * 4.3, 28.6 - Math.cos(a) * 3.4]; }); // around the bell

// 0 = free, 1 = wall, 2 = furniture. A quarter tile each, so that small things fit too.
export const Q = 4, GW = W * Q, GH = H * Q;
export const grid = new Uint8Array(GW * GH).fill(1);
const fill = (x, y, w, h, v) => { for (let j = Math.round(y * Q); j < Math.round((y + h) * Q); j++) for (let i = Math.round(x * Q); i < Math.round((x + w) * Q); i++) grid[j * GW + i] = v; };
for (const r of ROOMS) fill(r.x, r.y, r.w, r.h, 0);
for (const r of HALLS) fill(...r, 0);
for (const d of DOORS) fill(d.x, d.y, d.w, d.h, 0);
for (const t of THINGS) fill(t.x, t.y, t.w, t.h, 2);
export const cellAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 1 : grid[Math.floor(y * Q) * GW + Math.floor(x * Q)]);
export const roomAt = (x, y) => ROOMS.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) || null;
export const roomName = (x, y) => roomAt(x, y)?.name || (y > 60 ? 'Tunnel' : y > 53 ? 'South hall' : x > 56 ? 'East hall' : x < 20.5 ? 'West hall' : x > 37.5 ? 'Middle hall' : y < 29 ? 'Upper hall' : 'Lower hall');

// The thing a ghost at (x, y) can move: the nearest door or piece of work, or null.
export function nearest(x, y, d = 3.2) {
  let best = null, low = d;
  DOORS.forEach((q, i) => { const a = Math.hypot(Math.max(q.x - x, 0, x - q.x - q.w), Math.max(q.y - y, 0, y - q.y - q.h)); if (a < low) { low = a; best = { k: 'door', i, x: q.x + q.w / 2, y: q.y + q.h / 2 }; } });
  JOBS.forEach((q, i) => { const a = Math.hypot(q.x - x, q.y - y); if (a < low) { low = a; best = { k: 'job', i, x: q.x, y: q.y }; } });
  return best;
}

export const BODY = 0.34; // how wide a guest is
const shutAt = (shut, x, y) => shut.some((i) => { const d = DOORS[i]; return x > d.x - 0.02 && x < d.x + d.w + 0.02 && y > d.y - 0.02 && y < d.y + d.h + 0.02; });
// Can somebody stand here? shut = numbers of the doors that are locked now.
export function open(x, y, shut = []) {
  for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) if (cellAt(x + a * BODY, y + b * BODY)) return false;
  return !shut.length || !shutAt(shut, x, y);
}
// Walk from p by (dx, dy), sliding along walls.
export function step(p, dx, dy, shut = []) {
  let [x, y] = p;
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.12)), was = shut.length && shutAt(shut, x, y) ? [] : shut; // whoever stands in a door when it shuts may get out
  dx /= n; dy /= n;
  for (let i = 0; i < n; i++) {
    if (open(x + dx, y + dy, was)) { x += dx; y += dy; }
    else if (dx && open(x + dx, y, was)) x += dx;
    else if (dy && open(x, y + dy, was)) y += dy;
    else { // round a corner
      const l = Math.hypot(dx, dy), sx = (-dy / l) * 0.06, sy = (dx / l) * 0.06;
      if (open(x + dx + sx * 3, y + dy + sy * 3, was) && open(x + sx, y + sy, was)) { x += sx; y += sy; } else if (open(x + dx - sx * 3, y + dy - sy * 3, was) && open(x - sx, y - sy, was)) { x -= sx; y -= sy; } else break;
    }
  }
  return [x, y];
}
// Is there a wall or a locked door between two points?
export function clear(x1, y1, x2, y2, shut = []) {
  const d = Math.hypot(x2 - x1, y2 - y1), n = Math.ceil(d / 0.2);
  for (let i = 1; i < n; i++) { const x = x1 + ((x2 - x1) * i) / n, y = y1 + ((y2 - y1) * i) / n; if (cellAt(x, y) === 1 || (shut.length && shutAt(shut, x, y))) return false; }
  return true;
}

// The way for somebody who clicks where they want to go: corner points from (x1, y1) to the free place nearest to (x2, y2), or null.
const HOP = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], mid = (c) => [((c % GW) + 0.5) / Q, (Math.floor(c / GW) + 0.5) / Q];
export function route(x1, y1, x2, y2, shut = []) {
  const known = new Map(), ok = (c) => { let r = known.get(c); if (r === undefined) { const [x, y] = mid(c); known.set(c, (r = open(x, y, shut))); } return r; };
  const close = (x, y, far) => { // the free cell nearest to a point
    let best = -1, low = far; const n = Math.ceil(far * Q), a = Math.floor(x * Q), b = Math.floor(y * Q);
    for (let j = Math.max(0, b - n); j <= Math.min(GH - 1, b + n); j++) for (let i = Math.max(0, a - n); i <= Math.min(GW - 1, a + n); i++) { const c = j * GW + i, [p, q] = mid(c), d = Math.hypot(p - x, q - y); if (d < low && ok(c)) { low = d; best = c; } }
    return best;
  };
  const from = close(x1, y1, 0.8), to = close(x2, y2, 1.8); if (from < 0 || to < 0) return null;
  const back = new Map([[from, -1]]), line = [from];
  for (let k = 0; k < line.length && !back.has(to); k++) { const c = line[k]; for (const [i, j] of HOP) { const n = c + i + j * GW; if (!back.has(n) && ok(n) && (!i || !j || (ok(c + i) && ok(c + j * GW)))) { back.set(n, c); line.push(n); } } }
  if (!back.has(to)) return null;
  const all = []; for (let c = to; c >= 0; c = back.get(c)) all.unshift(mid(c));
  const free = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.1); for (let i = 1; i <= n; i++) if (!open(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, shut)) return false; return true; };
  const out = []; let at = 0; while (at < all.length - 1) { let far = Math.min(all.length - 1, at + 60); while (far > at + 1 && !free(all[at], all[far])) far--; out.push(all[far]); at = far; }
  return out.length ? out : [mid(to)];
}
