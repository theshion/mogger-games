// No Respawn: the meme park. Nine places with statues as high as houses, all of them our own: a pigeon in sneakers, a cooker with a moustache, a cat on a sofa.
// Drawn with the same tools as the city. What is only there to stand on or to hide behind is a plain solid (ghostArt); tools/art/respawn/park.py draws the statue around it.
import { B, R, C, plank, lamp, crate, tree, pit, pool, both, move, deco, low, tent, drum, tyres, sacks, pot } from './kit.js';

export const HALF = 96, CELL = 62; // the middle of one place to the next
const G = { ghostArt: 1 }, TAU = Math.PI * 2;
const ring = (n, r, fn, from = 0) => { for (let i = 0; i < n; i++) { const a = from + (i / n) * TAU; fn(Math.sin(a) * r, Math.cos(a) * r, a, i); } };
const post = (x, z, c = 'bulb', p = 26, y = 3.6) => { lamp(x, y, z, c, { p, post: 2 }); C(x, z, 0.1, 0, y, 'metal', { ...G, post: 1 }); };
// A giant thing that lies around: solid and picture in one.
const thing = (n, x, z, w, d, h, a = 0, o = {}) => { if (a) plank(x, z, w, d, a, o.y || 0, (o.y || 0) + h, 'wood', { ...G, prop: 1 }); else B(x - w / 2, x + w / 2, z - d / 2, z + d / 2, o.y || 0, (o.y || 0) + h, 'wood', { ...G, prop: 1 }); deco(n, x, o.y || 0, z, a, { w, d, h, ...o }); };
const cube = (x, z, y = 0, s = 1.5) => { B(x - s / 2, x + s / 2, z - s / 2, z + s / 2, y, y + s, 'marble', { ...G, prop: 1 }); deco('sugar', x, y, z, 0, { s }); };
const box = (x, z, y = 0, s = 2.4, a = 1) => { B(x - s / 2, x + s / 2, z - s / 2, z + s / 2, y, y + s, 'metal', { ...G }); deco('speaker', x, y, z, 0, { s, all: a }); };
const puri = (x, z, r, y1, y0 = -1.32, o = {}) => { C(x, z, r, y0, y1, 'clay', G); deco('puri', x, y0, z, 0, { r, h: y1 - y0, ...o }); };
const phone = (x, z, a, i, h = 5.6, w = 3) => { plank(x, z, w, 0.4, a, 0, h, 'metal', G); deco('phone', x, 0, z, a, { w, h, i }); };

export function build() {
  // ---------------------------------------------------------------- pigeon square: it stands in the middle and stares. Bread for it lies around
  for (const s of [-1, 1]) { B(s * 2.3 - 1.35, s * 2.3 + 1.35, -2.4, 4.4, 0.4, 1.7, 'wood', G); B(s * 2.3 - 1.3, s * 2.3 + 1.3, -2.4, 1, 1.7, 2.9, 'wood', G); C(s * 2.3, -0.7, 0.42, 2.9, 6.2, 'wood', G); lamp(s * 7.4, 1.1, 0, 'neon', { p: 60, soft: 1 }); }
  C(0, -0.6, 3.7, 5.6, 11.4, 'wood', G); C(0, 3.7, 1.9, 10.2, 15.2, 'wood', G); B(-1.5, 1.5, -9.4, -3.6, 7.2, 8.6, 'wood', G); deco('pigeon', 0, 0.4, 0);
  C(0, 0, 8.4, 0, 0.4, 'marble', { disc: 1 }); ring(8, 12.6, (x, z, a, i) => { if (i % 2) low(x, z, 3.2, 3.2, 'marble', 0.9); else thing('bread', x, z, 2.5, 0.8, 2.1, a + 0.35); });
  both('z', 0, () => both('x', 0, () => { tree(18, 15.5); pot(16, 17.4); pot(20, 13.4); thing('bread', 9, 20, 2.5, 0.8, 2.1, 0.7); thing('bread', 19.4, 5, 2.5, 0.8, 2.1, 1.9); crate(25, 12, 0, 1.3); low(7, 25.4, 3.4, 0.8, 'marble', 1); low(25.4, 21, 0.8, 3.4, 'marble', 1); post(13, 13, 'neon', 30); post(24, 26, 'pool', 30); tent(22.4, 27, 2.2, 6.6, 2.6, 'rose'); crate(14, 27, 0, 1.2); post(4.6, 17, 'violet', 30); }));

  // ---------------------------------------------------------------- chai docks: a glass of chai as high as a house, biscuits go up around it
  move(-CELL, 0, () => {
    C(0, 0, 5.2, 0, 9, 'clay', G); ring(20, 5.05, (x, z, a) => plank(x, z, 1.7, 0.3, a, 9, 9.95, 'marble', G)); deco('glass', 0, 0, 0, 0); lamp(0, 10.6, 0, 'garden', { p: 50, soft: 1 });
    for (let i = 0; i < 9; i++) { const a = (i / 11) * TAU + 0.5, x = Math.sin(a) * 7.1, z = Math.cos(a) * 7.1, y = 1 + i * 1; plank(x, z, 3.8, 2.4, a, y - 0.42, y, 'wood', G); deco('biscuit', x, y - 0.42, z, a, { w: 3.8, d: 2.3, h: 0.42, leg: y - 0.42 }); }
    both('z', 0, () => {
      pit(-25, -11, 11, 21, 0.88, 0.6, 'step'); pool({ x0: -24.9, x1: -11.1, z0: 11.1, z1: 20.9, y: -0.3, c: 'chai' }); pit(11, 25, 11, 21, 0.88, 0.6, 'step'); pool({ x0: 11.1, x1: 24.9, z0: 11.1, z1: 20.9, y: -0.3, c: 'chai' });
      for (const s of [-1, 1]) { B(s * 18 - 1.4, s * 18 + 1.4, 10, 22, 0.02, 0.4, 'wood', { plank: 1 }); R('z', s * 18 - 1.4, s * 18 + 1.4, 8.8, 10, 0, 0, 0.4, 'wood'); R('z', s * 18 - 1.4, s * 18 + 1.4, 22, 23.2, 0, 0.4, 0, 'wood'); cube(s * 18, 16, 0.4, 1.3); cube(s * 13.4, 7.6); cube(s * 15.1, 7.4, 0, 1.1); cube(s * 8.6, 18); cube(s * 8.5, 18, 1.5, 1.1); cube(s * 7, 25.4, 0, 1.6); thing('biscuit', s * 21, 25.6, 3.1, 0.7, 2.3, 0, { up: 1 }); post(s * 9.8, 10, 'garden', 30); post(s * 27, 8, 'pool', 30); }
      drum(2.6, 13.4, 0, 'saffron'); drum(3.3, 14, 0, 'rose'); cube(-2.2, 15, 0, 1.6); low(0, 20.4, 4, 0.8, 'wood', 1); tent(-26.6, -22.2, 2.4, 6.8, 2.7, 'saffron'); tent(22.2, 26.6, 2.4, 6.8, 2.7, 'teal'); crate(-27, 23.6, 0, 1.3); crate(27, 23.6, 0, 1.3);
    });
    C(-16.4, 0, 3.1, 0, 4.4, 'metal', G); deco('kettle', -16.4, 0, 0, 0); thing('biscuit', 16.4, 0, 0.8, 4.4, 2.4, 0, { up: 2 });
  });

  // ---------------------------------------------------------------- the feed: phones taller than people, each one shouts something else. Two of them lie on tablets and lead up
  move(CELL, 0, () => {
    B(-4.4, 4.4, -4.4, 4.4, 0, 2.9, 'metal', G); B(-2.2, 2.2, -2.2, 2.2, 2.9, 4.9, 'metal', G); deco('tablets', 0, 0, 0, 0); for (const s of [-1, 1]) { R('x', s > 0 ? 4.4 : -12.6, s > 0 ? 12.6 : -4.4, -1.7, 1.7, 0, s > 0 ? 2.9 : 0, s > 0 ? 0 : 2.9, 'metal', { ...G, thin: 1 }); deco('ramp', s * 8.5, 0, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2, { i: s > 0 ? 3 : 8 }); }
    lamp(0, 7, 0, 'violet', { p: 70, soft: 1 });
    both('z', 0, (q) => {
      const o = q > 0 ? 0 : 5; [[-20, 4.4, 1.2], [-12.4, 7.2, 0.1], [-4.6, 9.4, -0.5], [4.6, 9.4, 0.5], [12.4, 7.2, -0.1], [20, 4.4, -1.2], [-23, 13.4, 0.5], [-15, 14.6, 1.4], [-8.4, 16.4, 0.1], [0, 15, 0.02], [8.4, 16.4, -0.1], [15, 14.6, -1.4], [23, 13.4, -0.5], [-18, 21.6, -0.2], [-4.2, 22.6, 0.6], [4.2, 22.6, -0.6], [18, 21.6, 0.2]].forEach(([x, z, a], i) => phone(x, z, a, (i * 5 + o) % 12, i % 4 === 1 ? 4.2 : 5.6, i % 4 === 1 ? 2.4 : 3));
      for (const s of [-1, 1]) { crate(s * 11, 11.4, 0, 1.2); crate(s * 26, 8, 0, 1.3); crate(s * 12, 20, 0, 1.2); low(s * 25.4, 19, 0.8, 3, 'metal', 1); crate(s * 9.4, 26, 0, 1.3); crate(s * 1.6, 11.2, 0, 1.1); post(s * 17, 9.6, 'neon', 30); post(s * 11.4, 25, 'violet', 30); post(s * 27, 26, 'pool', 30); }
      cube(3.2, -3.4, 2.9, 1); cube(-3.2, 3.4, 2.9, 1);
    });
  });

  // ---------------------------------------------------------------- the pressure cooker: in through four doors, up to the rim inside, out over the handle
  move(CELL, -CELL, () => {
    const r = 11.2, n = 24; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, w = (r * TAU) / n + 0.22, door = i % 6 === 0, x = Math.sin(a) * r, z = Math.cos(a) * r; plank(x, z, w, 0.5, a, door ? 3.1 : 0, door && i % 12 === 6 ? 3.9 : 7.2, 'metal', G); }
    ring(n, r - 1.5, (x, z, a) => plank(x, z, ((r - 1.5) * TAU) / n + 0.3, 2.6, a, 3.55, 3.9, 'metal', G)); deco('cooker', 0, 0, 0, 0, { r }); C(0, 0, 11.9, 10.6, 11.2, 'metal', G); C(0, 0, 6, 11.2, 13, 'metal', G); ring(4, r, (x, z) => C(x, z, 0.3, 7.2, 10.6, 'metal', G), TAU / 8);
    both('x', 0, () => { R('z', 5.2, 7.6, -5.4, 3, 0, 3.9, 0, 'step', { stairs: 1, thin: 1 }); puri(3, 5.6, 1.1, 1.1, 0, { bean: 1 }); puri(4.6, 6.2, 0.8, 0.9, 0, { bean: 1 }); puri(2.8, -5, 1.2, 1.3, 0, { bean: 1 }); });
    puri(0, 0, 1.7, 1.4, 0, { bean: 1 }); lamp(0, 6.4, 0, 'garden', { p: 90, soft: 1 }); ring(4, 9.6, (x, z) => lamp(x, 3.2, z, 'fire', { p: 18 }), TAU / 8);
    // the handle and the way down from it
    B(-1.3, 1.3, -23, -11.4, 3.4, 3.9, 'wood', G); deco('handle', 0, 3.4, -17, 0); R('x', 1.3, 9.5, -22.8, -20.6, 0, 3.9, 0, 'step', { stairs: 1, thin: 1 }); R('x', -9.5, -1.3, -22.8, -20.6, 0, 0, 3.9, 'step', { stairs: 1, thin: 1 }); C(0, -22, 0.4, 0, 3.4, 'metal', {});
    both('x', 0, () => { B(16, 20, -8, -4, 0, 2.2, 'rose', { cap: 1 }); B(17, 20, -7, -4, 2.2, 3.6, 'teal', { cap: 1 }); crate(15, -3, 0, 1.2); tyres(21.6, 2.4); tyres(22.4, 3.4, 5); low(16, 9, 3.4, 0.8, 'marble', 1); low(22, 13, 0.8, 3.4, 'marble', 1); puri(13.6, 15.4, 1.5, 1.5, 0, { bean: 1 }); puri(15.8, 16.4, 1, 1.1, 0, { bean: 1 }); crate(25, 20, 0, 1.3); crate(8, 20, 0, 1.3); tent(20, 24.6, -16, -11.4, 2.7, 'saffron'); crate(13, -16, 0, 1.3); drum(26, -4, 0, 'teal'); puri(5.6, 25, 1.4, 1.4, 0, { bean: 1 }); post(13, 4, 'fire', 34); post(13, -12, 'bulb', 30); post(22, 24, 'neon', 30); post(25, -22, 'pool', 30); low(5, -26, 3.2, 0.8, 'marble', 1); });
  });

  // ---------------------------------------------------------------- golgappa lake: jump from puri to puri, or wade through the green water
  move(0, CELL, () => {
    pit(-18, 18, -14, 14, 1.32, 0.7, 'step'); pool({ x0: -17.9, x1: 17.9, z0: -13.9, z1: 13.9, y: -0.5, c: 'mint' }); puri(0, 0, 3.6, 2.6, -1.32, { face: 1 }); lamp(0, 7.4, 3, 'bulb', { p: 46, soft: 1 });
    both('z', 0, () => both('x', 0, () => { puri(5.6, 3.2, 1.9, 1.4); puri(9.4, 5.6, 2, 0.5); puri(13.4, 2.8, 1.8, 0.2); puri(3, 8.8, 2, 0.5); puri(13.6, 9.4, 1.7, 0.9); low(21.4, 6, 0.8, 3.4, 'marble', 1); crate(21.6, 12.4, 0, 1.3); thing('bread', 9, 17, 2.5, 0.8, 2.1, 0.2); tree(23, 20); cube(3, 17.6, 0, 1.5); tent(13.6, 18.2, 18.4, 23, 2.7, 'teal'); crate(6, 24, 0, 1.3); low(26, 14, 0.8, 3, 'marble', 1); post(19.6, 15.6, 'pool', 34); post(7, 15.4, 'violet', 30); post(26, 25, 'neon', 30); pot(24.6, 2); }));
    both('z', 0, () => { C(0, 21.6, 2.1, 0, 3.4, 'clay', G); deco('matka', 0, 0, 21.6, 0); });
  });

  // ---------------------------------------------------------------- slipper hill: two giant slippers are the way up, more of them are stuck in the ground
  move(-CELL, -CELL, () => {
    B(-8, 8, -7, 7, 0, 1.3, 'rose', { edge: 'cream' }); B(-5.4, 5.4, -5, 5, 1.3, 2.6, 'teal', { edge: 'cream' }); B(-3.4, 3.4, -3.4, 3.4, 2.6, 3.9, 'saffron', { edge: 'cream' });
    for (const s of [-1, 1]) { R('x', s > 0 ? 3.4 : -15.4, s > 0 ? 15.4 : -3.4, -2.2, 2.2, 0, s > 0 ? 3.9 : 0, s > 0 ? 0 : 3.9, 'wood', { ...G, thin: 1 }); deco('slipper', s * 9.4, 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, { l: 12, w: 4.4, up: 3.9, c: s > 0 ? 'blue' : 'rose' }); }
    plank(0, 0, 3.4, 1, 0, 3.9, 12.6, 'wood', G); deco('chappal', 0, 3.9, 0, 0); lamp(0, 5.4, 2.8, 'bulb', { p: 40, soft: 1 }); lamp(0, 5.4, -2.8, 'bulb', { p: 40, soft: 1 });
    both('z', 0, () => { R('x', -5.4, -2.4, 7, 9.4, 0, 0, 1.3, 'step', { stairs: 1 }); R('x', 2.4, 5.4, 7, 9.4, 0, 1.3, 0, 'step', { stairs: 1 }); B(-2.4, 2.4, 7, 9.4, 0, 1.3, 'rose', { edge: 'cream' }); crate(6.6, 5.6, 1.3, 1.1); crate(-6.6, 5.6, 1.3, 1.1); });
    both('z', 0, () => both('x', 0, (q) => {
      thing('stuck', 13, 9.6, 1.9, 0.5, 3.6, 0.5, { c: q > 0 ? 'blue' : 'rose' }); thing('stuck', 20, 6, 1.9, 0.5, 3.6, 1.6, { c: 'teal' }); thing('stuck', 9, 16.6, 1.9, 0.5, 3.6, -0.3, { c: 'saffron' }); thing('stuck', 18.6, 18, 1.9, 0.5, 3.6, 0.9, { c: 'rose' }); thing('stuck', 2.6, 20.6, 1.9, 0.5, 3.6, 0.1, { c: 'blue' });
      crate(24, 11, 0, 1.3); low(14.4, 23.6, 3.4, 0.8, 'marble', 1); crate(25.6, 22, 0, 1.3); tree(25, 2.4); crate(6, 25.6, 0, 1.2); tent(20.6, 25, 14, 18.4, 2.7, 'indigo'); drum(12.2, 13.6, 0, 'rose'); post(11, 6.4, 'bulb', 30); post(16, 14.4, 'neon', 30); post(23, 25.4, 'violet', 30); post(6.4, 19, 'pool', 28);
    }));
  });

  // ---------------------------------------------------------------- the bass buffalo: run under its belly, climb the loudspeakers
  move(CELL, CELL, () => {
    for (const x of [-3.4, 3.4]) for (const z of [-1.6, 1.6]) C(x, z, 0.75, 0.4, 3.6, 'wood', G); C(0, 0, 7.6, 0, 0.4, 'marble', { disc: 1 }); B(-5.4, 5.4, -2.7, 2.7, 3.5, 8.4, 'wood', G); B(-9.2, -5.4, -1.7, 1.7, 5.4, 9, 'wood', G); deco('buffalo', 0, 0.4, 0, -Math.PI / 2); lamp(0, 3.1, 0, 'neon', { p: 60, soft: 1 }); lamp(-10.4, 7, 0, 'violet', { p: 40, soft: 1 });
    // the stage
    B(13, 22, -7, 7, 0, 1.3, 'wood', { stage: 0, edge: 'teal' }); R('x', 10.6, 13, -2, 2, 0, 0, 1.3, 'step', { stairs: 1 }); B(17, 18.4, -2.4, 2.4, 1.3, 2.4, 'metal', G); deco('desk', 17.7, 1.3, 0, -Math.PI / 2); B(23, 24, -8, 8, 0, 8, 'metal', G); deco('wallscreen', 23, 0, 0, -Math.PI / 2, { w: 16, h: 8 }); lamp(19, 6, 0, 'violet', { p: 90, soft: 1 });
    both('z', 0, () => {
      box(20.6, 5.4, 1.3); box(20.6, 5.4, 3.7); box(14.4, 9.4); box(16.9, 9.6); box(16.6, 9.5, 2.4); R('z', 13.2, 15.6, 10.6, 14.6, 0, 2.4, 0, 'step', { stairs: 1 });
      box(-14, 10.4); box(-14, 12.9); box(-14, 12.8, 2.4); R('x', -19.4, -15.2, 9.2, 11.6, 0, 0, 2.4, 'step', { stairs: 1 }); box(-2, 12.6); box(0.5, 12.6, 0, 1.6); box(4.6, 9.6, 0, 1.3); box(-6, 20.4); box(-6, 20.4, 2.4, 1.8); box(7.4, 20.6, 0, 1.8); box(9.2, 20.6, 0, 1.4); crate(-22.4, 5, 0, 1.3); crate(-23.6, 5.4, 0, 1); low(-20, 18, 3.4, 0.8, 'marble', 1); crate(-24, 24, 0, 1.3); crate(24.6, 14, 0, 1.3); low(20, 19, 0.8, 3.4, 'marble', 1); crate(15, 25, 0, 1.3); tent(-15, -10.4, 20, 24.6, 2.7, 'rose'); tyres(25, 22, 5); low(1, 26, 3.4, 0.8, 'marble', 1);
      post(-9.4, 8, 'neon', 34); post(10, 15, 'violet', 34); post(-20, 13.6, 'pool', 30); post(-1, 23, 'neon', 30); post(22, 25, 'pool', 30);
    });
    low(-19, 0, 0.8, 3.6, 'marble', 1); tree(-25, 0);
  });

  // ---------------------------------------------------------------- the samosa pyramids: steps to climb on two of them, and one that got up and left
  const samosa = (x, z, b, h, lvl) => { for (let i = 0; i < lvl; i++) { const k = b * (1 - i / lvl) * 0.86; B(x - k, x + k, z - k, z + k, (h / lvl) * i, (h / lvl) * (i + 1), 'clay', G); } deco('samosa', x, 0, z, 0, { b, h, lvl }); };
  move(-CELL, CELL, () => {
    for (const s of [-1, 1]) { C(s * 1.9, 0, 0.5, 0.4, 3.4, 'wood', G); B(s * 1.9 - 0.9, s * 1.9 + 0.9, -1, 2.2, 0.4, 1.2, 'wood', G); } C(0, 0, 6.4, 0, 0.4, 'marble', { disc: 1 }); for (let i = 0; i < 4; i++) { const k = 4.1 - i; B(-k, k, -k * 0.66, k * 0.66, 3.2 + i * 1.9, 5.1 + i * 1.9, 'clay', G); } deco('shades', 0, 0.4, 0, 0); lamp(0, 2.8, 0, 'neon', { p: 50, soft: 1 }); lamp(0, 7, 6, 'bulb', { p: 40, soft: 1 });
    both('z', 0, () => both('x', 0, (q) => {
      if (q > 0) { pool({ x: 8.4, z: 19.4, r: 2.6, y: 0.5, c: 'mint' }); } else pool({ x: 8.4, z: 19.4, r: 2.6, y: 0.5, c: 'ketchup' }); ring(12, 2.9, (x, z, a) => plank(8.4 + x, 19.4 + z, 1.62, 0.5, a, 0, 0.9, 'marble', { ...G })); deco('dip', 8.4, 0, 19.4, 0); C(8.4, 19.4, 2.7, 0, 0.3, 'marble', {});
      C(13.4, 4.4, 1, 0, 5.6, 'wood', G); deco('bottle', 13.4, 0, 4.4, 0, { c: q > 0 ? 'mint' : 'ketchup' }); crate(9.4, 7.4, 0, 1.2); sacks(20.6, 2.4, 1.1, 2.4); low(4.4, 11.6, 3.2, 0.8, 'sand', 1); crate(25, 10, 0, 1.3); crate(15, 24, 0, 1.3); low(26, 18, 0.8, 3.2, 'sand', 1); drum(3, 24, 0, 'saffron'); tent(20, 24.6, 21, 25.4, 2.7, 'saffron'); post(10.6, 10.8, 'garden', 32); post(4, 17, 'fire', 30); post(22, 7, 'neon', 30); post(26.4, 27, 'pool', 30);
    }));
    for (const s of [-1, 1]) { samosa(s * 18.4, s * 13.6, 4.4, 6, 5); samosa(s * 18.4, -s * 13.6, 3.6, 4.8, 4); }
  });

  // ---------------------------------------------------------------- nani's sofa: a living room for giants. The cushions throw people up, the cat does not care
  move(0, -CELL, () => {
    B(-11, 11, -20, -13, 0, 1.35, 'rose', G); B(-11, 11, -22, -20, 0, 6, 'rose', G); for (const s of [-1, 1]) B(s * 12.2 - 1.2, s * 12.2 + 1.2, -22, -13, 0, 3.2, 'rose', G); deco('sofa', 0, 0, -17, 0); for (const x of [-7.2, 7.2]) B(x - 3.5, x + 3.5, -19.6, -13.1, 1.35, 1.9, 'cloth', { ...G, spring: 1 });
    B(-3.4, 3.2, -18.6, -15, 1.35, 3.6, 'wood', G); C(4, -15.6, 1.2, 1.9, 4.6, 'wood', G); deco('cat', 0, 1.35, -16.8, 0); for (const s of [-1, 1]) { R('x', s > 0 ? 13.4 : -17.6, s > 0 ? 17.6 : -13.4, -21, -18.4, 0, s > 0 ? 3.2 : 0, s > 0 ? 0 : 3.2, 'step', { stairs: 1 }); }
    // the table with books as stairs, the television
    B(-6.4, 6.4, -3, 3, 2.9, 3.3, 'wood', G); for (const x of [-5.6, 5.6]) for (const z of [-2.3, 2.3]) B(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, 2.9, 'wood', G); deco('table', 0, 0, 0, 0); C(0.6, 0, 1.25, 3.3, 5, 'marble', G); deco('cup', 0.6, 3.3, 0, 0.5); lamp(0, 2.3, 0, 'bulb', { p: 34, hang: 1 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (7.5 + (3 - i) * 1.2), h = 0.7 + i * 0.7; thing('books', x, s * 0.6, 1.4, 3.2, h, 0, { i }); }
    B(-7.5, 7.5, 18, 20, 0, 1.3, 'wood', { edge: 'teal' }); B(-5.6, 5.6, 18.6, 19.5, 1.3, 7.6, 'metal', G); deco('tv', 0, 1.3, 18.6, Math.PI); lamp(0, 4, 15, 'pool', { p: 70, soft: 1 });
    both('x', 0, (q) => {
      C(20, -19, 0.3, 0, 8, 'metal', G); C(20, -19, 1.5, 0, 0.3, 'metal', G); C(20, -19, 2.6, 7.4, 10.4, 'cloth', G); deco('lampshade', 20, 0, -19, 0); lamp(20, 7, -19, 'bulb', { p: 110, soft: 1 }); C(14.6, 8.4, 1.5, 0, 3, 'wood', { ...G, prop: 1 }); deco('yarn', 14.6, 0, 8.4, 0, { r: 1.5, c: q > 0 ? 'rose' : 'teal' }); thing('remote', 9.6, 12.6, 4.6, 1.5, 0.9, 0.3); crate(21, 3.4, 0, 1.3); crate(22.6, 12, 0, 1.3); crate(12.6, 17, 0, 1.3); thing('books', 22.6, -6.4, 1.6, 3.4, 1.5, 0, { i: 2 }); thing('books', 15.4, -8, 3.2, 1.5, 2.2, 0, { i: 1 }); low(25.4, -14, 0.8, 3.2, 'marble', 1); tent(20.4, 25, 18.4, 23, 2.7, 'indigo'); crate(10, 25, 0, 1.3); thing('remote', 6, -9, 4.6, 1.5, 0.9, -0.2); pot(26, 7, 0, 0.6, 1.1); cube(16.8, 2, 0, 1.4);
      post(12, 14.8, 'violet', 30); post(25, 9, 'neon', 30); post(17, -11.6, 'bulb', 26); post(16, 24, 'pool', 30);
    });
  });

  // ---------------------------------------------------------------- the wide paths between the places: arches of light, something to run to
  const arch = (x, z, way, c) => { for (const s of [-1, 1]) { const dx = way ? 0 : s * 4.6, dz = way ? s * 4.6 : 0; B(x + dx - 0.45, x + dx + 0.45, z + dz - 0.45, z + dz + 0.45, 0, 5.4, 'metal', G); } B(x - (way ? 0.45 : 5), x + (way ? 0.45 : 5), z - (way ? 5 : 0.45), z + (way ? 5 : 0.45), 5.4, 6.4, 'metal', G); deco('gate', x, 0, z, way ? Math.PI / 2 : 0, { c }); lamp(x, 5, z, c, { p: 46, soft: 1 }); };
  for (const s of [-1, 1]) { arch(0, s * 31, 0, 'neon'); arch(s * 31, 0, 1, 'pool'); for (const t of [-1, 1]) { arch(s * CELL, t * 31, 0, t > 0 ? 'violet' : 'garden'); arch(s * 31, t * CELL, 1, t > 0 ? 'neon' : 'violet'); } }
  both('z', 0, () => both('x', 0, () => { C(31, 31, 2.4, 0, 0.7, 'marble', { round: 3 }); tree(31, 31, 0.7); for (const a of [0, 1, 2, 3]) { const x = 31 + [0, 5.4, 0, -5.4][a], z = 31 + [5.4, 0, -5.4, 0][a]; crate(x, z, 0, 1.3); } for (const d of [12, 20, 42, 50, 74, 82]) { crate(d, 31.4, 0, 1.3); crate(31.4, d, 0, 1.3); } low(46, 29, 3.2, 0.8, 'marble', 1); low(29, 46, 0.8, 3.2, 'marble', 1); low(78, 33, 3.2, 0.8, 'marble', 1); low(33, 78, 0.8, 3.2, 'marble', 1); post(35.4, 35.4, 'violet', 34); post(26.6, 26.6, 'neon', 34); tyres(90, 30.6, 4); tyres(30.6, 90, 4); }));
  // the fence around all of it
  both('z', 0, () => { for (let x = -96; x < 96; x += 12) B(x, x + 12, 95, 96, 0, [4.4, 5.2, 4.8][Math.abs(x / 12) % 3], ['rose', 'teal', 'saffron', 'blue'][Math.abs(x / 12) % 4], { cap: 1 }); });
  both('x', 0, () => { for (let z = -95; z < 95; z += 190 / 16) B(95, 96, z, z + 190 / 16, 0, [4.8, 4.4, 5.2][Math.round(Math.abs(z)) % 3], ['blue', 'saffron', 'rose', 'teal'][Math.round(Math.abs(z + 95) / (190 / 16)) % 4], { cap: 1 }); });
}

const P = CELL;
export const PLACES = [
  { k: 'pigeon', name: 'Pigeon square', x: 0, z: 0, r: 38, a: [0, -28, 0, 4, 1], b: [0, 28, 0, 4, 1] },
  { k: 'chai', name: 'The chai docks', x: -P, z: 0, r: 38, a: [-P, -28, 0, 4, 1], b: [-P, 28, 0, 4, 1] },
  { k: 'feed', name: 'The feed', x: P, z: 0, r: 38, a: [P, -27.6, 0, 4, 1], b: [P, 27.6, 0, 4, 1] },
  { k: 'cooker', name: 'The pressure cooker', x: P, z: -P, r: 40, a: [P - 28.4, -P, 0, 1, 3], b: [P + 28.4, -P, 0, 1, 3] },
  { k: 'puri', name: 'Golgappa lake', x: 0, z: P, r: 40, a: [-28.4, P, 0, 1, 3.4], b: [28.4, P, 0, 1, 3.4] },
  { k: 'slipper', name: 'Slipper hill', x: -P, z: -P, r: 38, a: [-P, -P - 28.4, 0, 4, 1], b: [-P, -P + 28.4, 0, 4, 1] },
  { k: 'bass', name: 'The bass buffalo', x: P, z: P, r: 40, a: [P - 4, P - 28.4, 0, 4, 1], b: [P - 4, P + 28.4, 0, 4, 1] },
  { k: 'samosa', name: 'The samosa pyramids', x: -P, z: P, r: 38, a: [-P, P - 28.4, 0, 4, 1], b: [-P, P + 28.4, 0, 4, 1] },
  { k: 'sofa', name: "Nani's sofa", x: 0, z: -P, r: 40, a: [-28.4, -P, 0, 1, 3], b: [28.4, -P, 0, 1, 3] },
];
export const CROWN = [0, 0, 15];
// Where people start when everybody is alone: worked out by tools/art/respawn/starts.mjs, far from each other, on the ground, next to something to hide behind.
export const STARTS = [[38.5, 10.5], [-92.5, -92.5], [-92.5, 92.5], [92.5, -93.5], [93.5, 93.5], [-73.5, 1.5], [0.5, -93.5], [-1.5, 93.5], [93.5, -28.5], [-15.5, -26.5], [-32.5, 43.5], [93.5, 32.5], [37.5, -48.5], [45.5, 62.5], [-62.5, -50.5], [-89.5, 45.5], [-44.5, -93.5], [46.5, -93.5], [-47.5, 93.5], [8.5, 43.5], [-10.5, 11.5], [-93.5, -30.5], [74.5, -59.5], [74.5, 1.5], [-18.5, -61.5], [59.5, 93.5], [12.5, -10.5], [61.5, 33.5], [-69.5, 71.5], [55.5, -23.5], [93.5, 63.5], [-43.5, -1.5], [28.5, 93.5], [-23.5, 72.5], [-93.5, -61.5], [23.5, -75.5], [-57.5, 28.5], [7.5, -46.5], [-61.5, -22.5], [-93.5, 19.5]];
