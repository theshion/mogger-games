// How a mouse turns the view of a game. One rule stands above all others: the view moves only while the mouse moves.
// When the browser lends the pointer, it only tells how far the hand went. Many web views never lend it, Telegram for Mac does not even
// answer. Then the pointer stays on the screen, and at its sides it has no more room.
export const STEP = 0.055; // degrees of turning for one pixel, about where the shooters people know start

const QUIET = 110; // milliseconds nobody listens after the pointer was lent or given back: browsers report jumps then
const PAUSE = 140; // so long without a word, and the hand has come to rest

export class Mouse {
  constructor() { this.quiet = -1e9; this.hand = false; this.rest(); } // hand: this browser tells of the hand even where the pointer cannot go on
  rest() { // the pointer may be anywhere now
    this.x = null; this.y = 0; this.at = -1e9; this.size = 0; this.wait = null; this.sx = 0; this.sy = 0; this.same = 0;
    this.end = [0, 0]; this.since = [0, 0]; this.back = [0, 0]; this.doubt = [null, null];
  }
  change(t) { this.rest(); this.quiet = t + QUIET; } // lent or given back
  left(x, y = 0) { this.rest(); this.back = [x, y]; } // it slipped out of the window: to the left -1, to the right 1, up -1, down 1

  // The pointer is lent. dx, dy: what the browser says about the way. Gives back what counts.
  lent(dx, dy, t) {
    const d = Math.hypot(dx, dy), pause = t - this.at, gap = Math.min(34, Math.max(8, pause)), before = pause < 120 ? this.size : 0; this.at = t;
    if (t < this.quiet || !d) return [0, 0];
    // The same long step again and again is not a hand. It is the web view that answers its own pointer.
    if (d >= 10 && dx === this.sx && dy === this.sy) { if (++this.same >= (d < 40 ? 6 : 4)) return [0, 0]; } else { this.same = 1; this.sx = dx; this.sy = dy; }
    // One lonely leap comes from the browser as well. A real swing goes on, so the leap counts together with the next step.
    const w = this.wait; this.wait = null;
    if (w && dx * w[0] + dy * w[1] > 0.5 * d * w[2] && d > w[2] * 0.15) { this.size = d; return [dx + w[0], dy + w[1]]; }
    if (d > 100 && d / gap > 5 && d > 6 * before) { this.wait = [dx, dy, d]; return [0, 0]; }
    this.size = d; return [dx, dy];
  }

  // The pointer stays on the screen at x, y. mx, my: what the browser says about the way, sx, sy: the side of the screen it is at.
  free(x, y, mx, my, sx, sy, t) {
    if (this.x == null) { this.x = x; this.y = y; this.at = t; return [0, 0]; }
    let dx = x - this.x, dy = y - this.y; const pause = t - this.at, gap = Math.min(34, Math.max(8, pause)); this.x = x; this.y = y; this.at = t;
    const on = (d, m, s) => s && m * s > 0 && (this.hand || Math.abs(m) > Math.abs(d) + 2); // pushed on against the side
    if (on(dx, mx, sx)) { this.hand = true; dx = mx; } if (on(dy, my, sy)) { this.hand = true; dy = my; }
    dx = this.room(0, dx, sx, t, pause, gap); dy = this.room(1, dy, sy, t, pause, gap); return [dx, this.back[0] ? 0 : dy];
  }
  // At a side: who swings the mouse back at once, to go on turning, does not want the view to come back with it.
  room(a, d, side, t, pause, gap) {
    if (this.back[a]) { if (pause <= PAUSE && d * this.back[a] <= 0) return 0; this.back[a] = 0; }
    const q = this.doubt[a]; if (q) { // back for the next turn, or really the other way? The hand is slower when it aims
      q.way += d; const fast = Math.abs(d) / gap > 0.7; if (!fast && d * q.side <= 0 && t - q.t < 60) return 0;
      this.doubt[a] = null; if (fast && d * q.side < 0) { this.back[a] = q.side; return 0; } return q.way;
    }
    if (side) { if (this.end[a] !== side) { this.end[a] = side; this.since[a] = t; } return d; }
    const s = this.end[a]; this.end[a] = 0; if (!s || this.hand || d * s >= 0 || t - this.since[a] > 600) return d;
    if (Math.abs(d) / gap > 0.7) { this.back[a] = s; return 0; } this.doubt[a] = { side: s, way: d, t }; return 0;
  }
}
