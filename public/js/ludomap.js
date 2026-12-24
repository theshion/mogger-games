// The Ludo boards: a cross with an arm for every colour, always on a square grid. Four colours get the usual
// 15 by 15 board. Up to twelve get the same board made bigger, with more arms on a side and yards between them.
// Both the server (rules) and the app (drawing) use this file.
// Everything goes clockwise from the left side. A token starts on the second square of its arm.
const KIND = {
  4: { a: 6, b: 0, sides: [1, 1, 1, 1] }, // a: how long an arm is, b: how wide a yard between two arms is
  6: { a: 5, b: 4, sides: [2, 1, 2, 1] },
  8: { a: 4, b: 4, sides: [2, 2, 2, 2] },
  10: { a: 4, b: 3, sides: [3, 2, 3, 2] },
  12: { a: 4, b: 3, sides: [3, 3, 3, 3] },
};
const made = {};
export function boardFor(n) { // n players; with an odd number one yard stays empty
  const arms = Math.max(4, n + (n % 2));
  return made[arms] ||= build(arms, KIND[arms]);
}
export function build(arms, { a, b, sides }) {
  const span = (k) => 2 * a + 3 * k + b * (k - 1), W = span(sides[1]), H = span(sides[0]);
  // Seen from a side: depth from the edge, and how far along it, clockwise.
  const put = [(d, t) => [d, H - 1 - t], (d, t) => [t, d], (d, t) => [W - 1 - d, t], (d, t) => [W - 1 - t, H - 1 - d]];
  const list = sides.flatMap((k, side) => Array.from({ length: k }, (_, i) => ({ side, t: a + i * (3 + b), last: i === k - 1 })));
  const track = [], start = [], safe = [], lane = [], yard = [], goal = [];
  list.forEach(({ side, t, last }, c) => {
    const at = put[side], next = list[(c + 1) % arms], to = put[next.side], box = (d0, d1, t0, t1) => { const p = at(d0, t0), q = at(d1, t1); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.abs(p[0] - q[0]) + 1, Math.abs(p[1] - q[1]) + 1]; };
    start.push(track.length);
    for (let d = 1; d < a; d++) track.push(at(d, t + 2));
    if (!last) for (let i = 0; i < b; i++) track.push(at(a - 1, t + 3 + i)); // under the yard to the next arm
    for (let d = a - 1; d >= 0; d--) { if (d === 2) safe.push(track.length); track.push(to(d, next.t)); }
    track.push(to(0, next.t + 1), to(0, next.t + 2));
    lane.push(Array.from({ length: a - 1 }, (_, i) => at(i + 1, t + 1)));
    yard.push(last ? box(0, a - 1, t + 3, t + 2 + a) : box(0, a - 2, t + 3, t + 2 + b)); // x, y, width, height
    goal.push([at(a - 0.5, t - 0.5), at(a - 0.5, t + 2.5), at(a - 0.05, t + 1), last, at(a + 1, t + 1), at(0, t + 1)]); // both corners, where a token stands, last arm of this side, tip of a short goal, last square of the lap
  });
  return { arms, a, W, H, track, start, safe: [...start, ...safe].sort((x, y) => x - y), lane, yard, goal, home: track.length + a - 1 };
}
