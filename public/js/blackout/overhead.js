// An overhead renderer keeps the very same room and controls playable without WebGL.
import { ringAngle, garden, hazardFront } from './street.js';
export function overhead(canvas) {
  const c = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  function render({ g, m, people, seat, clock, look }) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      me = people[seat < 0 ? Math.max(m.chosen, 0) : seat];
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const fill = (x, y, a, b, color) => {
      c.fillStyle = color;
      c.fillRect(x - a / 2, y - b / 2, a, b);
    };
    const dot = (x, y, r, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    };
    const day = m.phase === 'circle' || m.phase === 'spin',
      yard = ['trip', 'yard'].includes(m.phase),
      run = !yard && !day;
    const scale = Math.min(w / 12, h / (run ? 23 : 14)),
      X = (x) => w / 2 + (yard ? -x : x) * scale,
      Y = (z) => (run ? h * (look ? 0.43 : 0.66) + (z - me.z) * scale : h * 0.54 + (yard ? 2 - z : z) * scale);
    fill(w / 2, h / 2, w, h, day ? '#958264' : '#0e2430');
    if (day) {
      dot(w / 2, Y(0), scale * 4, '#ad8d69');
      const a =
        m.phase === 'spin' ? (10 * Math.PI + ringAngle(m.chosen, people.length)) * (1 - Math.max(0, 1 - clock / 3.12) ** 2.1) : 0;
      c.save();
      c.translate(w / 2, Y(0));
      c.rotate(-a);
      fill(0, 0, 13, 46, '#134c3b');
      fill(0, 26, 7, 14, '#f6c064');
      c.restore();
    } else if (yard) {
      fill(w / 2, Y(6) - 50, scale * 11, 100, '#455366');
      fill(w / 2, Y(5.72), 44, 38, '#13192c');
      fill(w / 2, Y(5.72), 26, 13, '#f54c3e');
      if (seat !== m.chosen && !me.charge) for (const l of garden) dot(X(l.x), Y(l.z), 9, '#ffcc52');
    } else {
      fill(w / 2, h / 2, scale * 10.6, h, '#243044');
      for (let i = 0; i < g.road.length; i += 2) fill(w / 2, Y(-i), 2, scale, '#958362');
      for (const b of g.road.blocks) {
        fill(X(b.x), Y(b.z), b.w * 2 * scale, scale * (b.van ? 4 : 0.7), b.van ? '#758691' : '#ff8835');
        if (b.van) fill(X(b.x), Y(b.z + 1.22), b.w * 1.7 * scale, 9, '#1d2632');
        else for (let x = b.x - b.w + 0.1; x < b.x + b.w; x += 0.7) fill(X(x), Y(b.z), 5, 13, '#271a18');
      }
      for (const l of g.road.lights.slice(me.pick)) dot(X(l.x), Y(l.z), 7, '#ffcb4c');
      if (m.flash) fill(X(m.flash[0] / 100), h / 2, scale * 2.9, h, '#ff24296e');
      fill(w / 2, Y(-g.road.length), scale * 11, 8, '#7bfadc');
      fill(w / 2, Y(-hazardFront(clock, g.hard)), scale * 11, 4, '#fb4a36');
    }
    for (const [s, p] of people.entries()) {
      const x = X(p.x),
        y = Y(p.z);
      dot(x, y + 3, 12, '#0006');
      dot(x, y, 11 + p.y * 4, seat === s ? '#ffb74b' : '#a1c9d9');
      c.fillStyle = '#091527';
      c.textAlign = 'center';
      c.font = '700 13px Onest';
      c.fillText(String(s + 1), x, y + 4);
    }
  }
  return { render, dispose() {} };
}
