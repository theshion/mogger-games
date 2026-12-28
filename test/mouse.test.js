// The mouse turns the view of a game: only while it moves, never by itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Mouse, STEP } from '../public/js/mouse.js';

const add = (l) => l.reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
// Moves over a screen of 1200 points at 60 steps a second. hand: this browser tells of the hand even at the side, as the one on a Mac does.
function screen(m, { x = 600, y = 300, w = 1200, h = 700, hand = false } = {}) {
  let t = 1000; const at = { x, y }, turned = [];
  const step = (dx, dy = 0) => {
    t += 16; const nx = Math.max(0, Math.min(w - 1, at.x + dx)), ny = Math.max(0, Math.min(h - 1, at.y + dy)), mx = hand ? dx : nx - at.x, my = hand ? dy : ny - at.y, still = nx === at.x && ny === at.y; at.x = nx; at.y = ny;
    if (still && !hand) return [0, 0]; // nothing has moved, so nobody is told
    const r = m.free(nx, ny, mx, my, nx <= 1 ? -1 : nx >= w - 2 ? 1 : 0, ny <= 1 ? -1 : ny >= h - 2 ? 1 : 0, t); turned.push(r); return r;
  };
  step(0.4); return { at, turned, step, go: (n, dx, dy = 0) => add(Array.from({ length: n }, () => step(dx, dy))), rest: (ms) => { t += ms; } };
}

test('a lent mouse turns the view exactly as far as the hand goes', () => {
  const m = new Mouse(); let t = 5000; const way = [[3, 0], [9, -1], [24, -2], [60, 1], [130, 4], [210, 6], [140, 2], [40, 0], [6, 0]];
  assert.deepEqual(add(way.map(([x, y]) => m.lent(x, y, t += 16))), add(way));
  assert.deepEqual(add([[0, 0], [260, 10], [380, 8], [300, 0], [90, 2]].map(([x, y]) => m.lent(x, y, t += 16))), [1030, 20], 'a hard swing out of nowhere counts as well');
});
test('right after it was lent or given back, and for a lonely leap, the view stays', () => {
  const m = new Mouse(); m.change(1000); assert.deepEqual(m.lent(700, -300, 1040), [0, 0]); assert.deepEqual(m.lent(4, 1, 1130), [4, 1]);
  assert.deepEqual(add([[5, 0], [820, 340], [6, 1], [5, 0]].map(([x, y], i) => m.lent(x, y, 1146 + i * 16))), [16, 1], 'one leap');
  assert.deepEqual(add([[-640, 0], [640, 0], [3, 0]].map(([x, y], i) => m.lent(x, y, 1300 + i * 16))), [3, 0], 'there and back');
});
test('a web view that answers its own pointer does not send the view round and round', () => {
  const m = new Mouse(); let t = 0; const sum = add(Array.from({ length: 600 }, () => m.lent(-134, 0, t += 16))); assert.ok(Math.abs(sum[0]) * STEP < 30, `${sum[0]}`);
  assert.deepEqual(m.lent(7, 2, t += 16), [7, 2], 'the hand counts again at once');
});
test('without a lent mouse: at the side the view stops, and it never goes on by itself', () => {
  const m = new Mouse(), s = screen(m); assert.deepEqual(s.go(10, 30), [300, 0]); s.go(20, 40); assert.equal(s.at.x, 1199); const n = s.turned.length; s.go(200, 40); assert.equal(s.turned.length, n, 'no word, no turning');
  s.rest(900); assert.deepEqual(s.go(6, -5), [-30, 0], 'back in after a rest');
});
test('at the side the mouse can swing back for the next turn', () => {
  const m = new Mouse(), s = screen(m); s.go(20, 40); assert.deepEqual(s.go(15, -60), [0, 0], 'the way back does not count'); assert.deepEqual(s.go(10, 50), [500, 0], 'the next swing does');
  const n = new Mouse(), q = screen(n); q.go(20, 40); assert.ok(q.go(12, -4)[0] <= -44, 'a slow hand is aiming, not swinging back');
});
test('on a Mac the hand goes on at the side of the screen, and so does the view', () => {
  const m = new Mouse(), s = screen(m, { hand: true }); s.go(18, 40); assert.equal(s.at.x, 1199); assert.deepEqual(s.go(50, 40), [2000, 0]); assert.deepEqual(s.go(5, -40), [-200, 0], 'and back at once');
  assert.deepEqual(s.go(3, 0), [0, 0]);
});
test('who slips out of the window comes back without turning the view back', () => {
  const m = new Mouse(); m.left(1); let t = 0; const f = (x) => m.free(x, 200, 0, 0, 0, 0, t += 16); f(380); assert.deepEqual(add([350, 310, 280, 250].map(f)), [0, 0]); assert.deepEqual(add([262, 290].map(f)), [40, 0]);
});
