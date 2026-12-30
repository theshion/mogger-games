// The models and surface maps are drawn locally. Solid scenery batches by shape and finish.
import * as T from '../vendor/three.module.min.js';
import { POWER, garden } from './street.js';
const PI = Math.PI,
  TAU = 2 * PI;
export function dice(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function painted(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d', { willReadFrequently: true }), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 1;
  return t;
}
function pool(c, x, y, w, h, color) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color);
  g.addColorStop(1, 'transparent');
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
function grain(c, n, w, h, rnd) {
  const data = c.getImageData(0, 0, w, h),
    pixels = data.data;
  for (let i = 0; i < n; i++) {
    const index = Math.floor(rnd() * w * h) * 4,
      delta = (rnd() - 0.5) * 30;
    for (let j = 0; j < 3; j++) pixels[index + j] += delta;
  }
  c.putImageData(data, 0, 0);
}
export function sky(day, round) {
  const rnd = dice(81);
  return painted(768, 768, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h * 0.58);
    g.addColorStop(0, day ? '#64b5da' : '#03091c');
    g.addColorStop(0.55, day ? '#acd9e6' : ['#183662', '#204c61', '#492d52', '#1e2251', '#694551'][round]);
    g.addColorStop(1, day ? '#ffe5be' : '#607490');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    if (day) {
      pool(c, 530, 136, 320, 250, '#fffede');
      return;
    }
    for (let i = 0; i < 450; i++) {
      c.fillStyle = rnd() < 0.5 ? '#ffffffa8' : '#afcdf044';
      c.fillRect(rnd() * w, rnd() * h * 0.39, 1.8, 1);
    }
    pool(c, 540, 155, 196, 124, '#92c0f9aa');
    pool(c, 540, 155, 84, 42, '#c8edffdf');
    c.fillStyle = '#e6f7ff';
    c.beginPath();
    c.ellipse(540, 155, 34, 19, 0, 0, TAU);
    c.fill();
    for (let j = 0; j < 20; j++) pool(c, rnd() * w, 85 + rnd() * 215, 130, 5 + rnd() * 16, '#a9b8cd24');
  });
}
const place = (parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
  const o = new T.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz, 'YXZ');
  parent.add(o);
  return o;
};
function plane(parent, map, x, y, z, w, h, rx = -PI / 2, ry = 0) {
  return place(parent, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }), x, y, z, rx, ry);
}
function batch(root, baked = false) {
  const bins = new Map(),
    dummy = new T.Object3D();
  function add(kind, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz, 'YXZ');
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    if (!bins.has(kind)) bins.set(kind, []);
    bins.get(kind).push([dummy.matrix.clone(), color]);
  }
  const box = (...a) => add('box', ...a),
    light = (...a) => add('light', ...a),
    round = (...a) => add('round', ...a);
  function beam(color, a, b, width) {
    const [x, y, z] = a,
      dx = b[0] - x,
      dy = b[1] - y,
      dz = b[2] - z;
    box(
      color,
      x + dx / 2,
      y + dy / 2,
      z + dz / 2,
      width,
      Math.hypot(dx, dy, dz),
      width,
      Math.atan2(Math.hypot(dx, dz), dy),
      Math.atan2(dx, dz)
    );
  }
  function glow(color, x, y, z, w, h = w) {
    add('glow', color, x, y, z, w, h, 1);
  }
  function finish() {
    for (const [kind, items] of bins) {
      const geo =
        kind === 'round' ? new T.DodecahedronGeometry(0.5) : kind === 'glow' ? new T.PlaneGeometry(1, 1) : new T.BoxGeometry();
      const bake = baked && (kind === 'round' || kind === 'box');
      if (bake) {
        // Rigid street scenery only needs moonlight. Bake the directional light into the vertex colours.
        const light = new T.Vector3(0.65, 0.71, 0.23).normalize(),
          normal = new T.Vector3(),
          normals = geo.getAttribute('normal'),
          tint = [];
        for (let i = 0; i < normals.count; i++) {
          normal.fromBufferAttribute(normals, i);
          const lambert = Math.max(0, light.dot(normal));
          tint.push(0.15 + 0.24 * lambert, 0.22 + 0.36 * lambert, 0.33 + 0.57 * lambert);
        }
        geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
      }
      const mat = bake
        ? new T.MeshBasicMaterial({ vertexColors: true })
        : kind === 'light'
          ? new T.MeshBasicMaterial()
          : kind === 'glow'
            ? new T.MeshBasicMaterial({
                map: painted(64, 64, (c) => pool(c, 32, 32, 32, 32, '#ffffffae')),
                side: T.DoubleSide,
                transparent: true,
                depthWrite: false,
                blending: T.AdditiveBlending,
              })
            : new T.MeshLambertMaterial();
      const m = new T.InstancedMesh(geo, mat, items.length);
      items.forEach(([mx, color], i) => {
        m.setMatrixAt(i, mx);
        m.setColorAt(i, new T.Color(color));
      });
      root.add(m);
    }
  }
  return { box, light, round, beam, glow, finish };
}
function tree(b, x, z, size, rnd, day) {
  b.box(day ? 0x775032 : 0x201c27, x, size * 0.4, z, 0.24, size * 0.8, 0.26);
  for (let i = 0; i < 7; i++) {
    const k = i * 2.4,
      r = i ? size * 0.22 : 0;
    b.round(
      (day ? [0x507a3c, 0x779747, 0x899f4e] : [0x142e30, 0x203945, 0x233d3d])[i % 3],
      x + Math.cos(k) * r,
      size * (i ? 0.73 + rnd() * 0.23 : 1.12),
      z + Math.sin(k) * r,
      size * 0.54,
      size * 0.67,
      size * 0.55,
      0.25,
      k
    );
  }
}
function sand() {
  const rnd = dice(124);
  return painted(768, 768, (c, w, h) => {
    c.fillStyle = '#c7a47a';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 110; i++) pool(c, rnd() * w, rnd() * h, 55, 42, rnd() < 0.6 ? '#7b472426' : '#fff2ab38');
    grain(c, 100000, w, h, rnd);
    for (let i = 0; i < 8; i++) {
      c.save();
      c.translate(384 + Math.sin((i * PI) / 4) * 106, 384 + Math.cos((i * PI) / 4) * 106);
      c.rotate(-0.6);
      pool(c, 0, 44, 17, 65, '#322119b0');
      pool(c, 0, 0, 17, 14, '#180b0bbd');
      c.restore();
    }
    c.save();
    c.translate(384, 384);
    for (const r of [58, 62, 143]) {
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.strokeStyle = '#fff3caac';
      c.lineWidth = r === 62 ? 2.8 : 1;
      c.stroke();
    }
    for (let i = 0; i < 64; i++) {
      c.rotate(TAU / 64);
      c.fillStyle = '#fff6d7dc';
      c.fillRect(-0.85, 62, 1.7, i % 8 ? 3 : 13);
    }
    c.restore();
    for (let k = 0; k < 115; k++) {
      const a = rnd() * TAU,
        r = 240 + rnd() * 150;
      pool(c, 384 + Math.cos(a) * r, 384 + Math.sin(a) * r, 32, 41, '#2c211948');
    }
  });
}
function bottle(parent) {
  const group = new T.Group();
  parent.add(group);
  const g = new T.Group();
  group.add(g);
  g.position.y = 0.161;
  g.rotation.x = PI / 2;
  const shape = [
    [-0.6, 0.116],
    [-0.57, 0.15],
    [-0.52, 0.158],
    [0.1, 0.158],
    [0.17, 0.138],
    [0.24, 0.077],
    [0.44, 0.063],
    [0.46, 0.079],
    [0.52, 0.079],
    [0.53, 0.045],
  ];
  const geo = new T.LatheGeometry(
    shape.map(([y, r]) => new T.Vector2(r, y)),
    20
  );
  g.add(new T.Mesh(geo, new T.MeshPhongMaterial({ color: 0x0c6248, shininess: 90, specular: 0xdcffde, side: T.DoubleSide })));
  const band = (at, r, h, color) => place(g, new T.CylinderGeometry(r, r, h, 24), new T.MeshPhongMaterial({ color }), 0, at, 0);
  band(-0.585, 0.136, 0.018, 0x042522);
  band(-0.17, 0.161, 0.32, 0xe4e8cb);
  band(-0.19, 0.163, 0.102, 0x206350);
  band(0.442, 0.072, 0.051, 0xf1af46);
  band(0.511, 0.081, 0.052, 0xf0a337);
  place(
    g,
    new T.PlaneGeometry(0.57, 0.13),
    new T.MeshBasicMaterial({ color: 0x583d29, opacity: 0.36, transparent: true }),
    0,
    -0.17,
    -0.151
  );
  const arrow = new T.Shape();
  arrow.moveTo(-0.17, 0.68);
  arrow.lineTo(0, 0.97);
  arrow.lineTo(0.17, 0.68);
  place(group, new T.ShapeGeometry(arrow), new T.MeshBasicMaterial({ color: 0xfff5c7, side: T.DoubleSide }), 0, 0.035, 0, PI / 2);
  return group;
}
export function park(parent) {
  const b = batch(parent),
    rnd = dice(320),
    wood = 0xb67141,
    steel = 0x233b48,
    red = 0xb83121;
  plane(parent, sand(), 0, 0, 0, 18, 18);
  b.box(0x75853c, 0, -0.12, 0, 140, 0.2, 120);
  for (let i = -16; i <= 16; i++) {
    for (const side of [-1, 1]) {
      const z = side * 8.45;
      b.box(i % 4 ? 0x497175 : 0xbea074, i * 0.53, 0.64, z, 0.134, 1.28, 0.13);
      if (i % 5 === 0) tree(b, i * 0.71, z * 1.55, 4 + rnd() * 3, rnd, true);
    }
  }
  for (const z of [-8.45, 8.45]) for (const y of [0.31, 1.02]) b.box(steel, 0, y, z, 17.4, 0.085, 0.1);
  for (const x of [-7, 7]) {
    for (let i = -8; i < 8; i += 3) tree(b, x, i, 4 + rnd() * 3, rnd, true);
  }
  // Timber play tower, rope ladder, slide and a pair of suspended seats.
  for (const x of [-5.1, -2.65]) for (const z of [-5.1, -7.3]) b.box(wood, x, 2, z, 0.18, 4, 0.18);
  b.box(wood, -3.87, 2.22, -6.2, 2.92, 0.22, 2.73);
  for (const side of [-1, 1]) b.box(0x427486, -3.87 + side * 0.83, 4, -6.2, 1.99, 0.15, 3.2, 0, 0, -side * 0.46);
  for (let i = 0; i < 9; i++) b.box(0xeac77f, -5 + i * 0.28, 2.84, -5.03, 0.09, 1.18, 0.1);
  b.box(red, -3.84, 3.41, -5.03, 2.66, 0.14, 0.18);
  for (const x of [-4.74, -3.83]) b.box(red, x, 1.12, -4.87, 0.09, 2.24, 0.09);
  for (let i = 0; i < 8; i++) b.box(steel, -4.29, 0.25 + i * 0.27, -4.88, 0.91, 0.075, 0.09);
  b.box(0xe9aa3c, -1.18, 1.12, -5.93, 3.94, 0.18, 1.28, 0, 0, -0.61);
  for (const z of [-6.55, -5.3]) b.box(0xe16322, -1.18, 1.22, z, 3.97, 0.36, 0.1, 0, 0, -0.61);
  for (const x of [1.16, 5.48]) {
    for (const offset of [-1, 1]) b.beam(red, [x, 3.4, -5.8], [x, 0, -5.8 + offset * 1.23], 0.135);
  }
  b.box(steel, 3.32, 3.41, -5.8, 4.67, 0.16, 0.2);
  for (const x of [2.4, 4.15]) {
    for (const s of [-1, 1]) b.box(steel, x + s * 0.43, 1.97, -5.8, 0.035, 2.87, 0.035);
    b.box(wood, x, 0.52, -5.8, 1.07, 0.094, 0.46);
  }
  for (let i = 0; i < 18; i++) {
    const h = 3 + rnd() * 7;
    b.box(i % 2 ? 0xb17f68 : 0xb39d80, -35 + i * 4, h / 2, -20, 3.85, h, 5);
  }
  b.finish();
  return bottle(parent);
}
function facade(b, x, z, yaw, rnd, paint, hero = false, lit = true) {
  const sc = Math.sin(yaw),
    co = Math.cos(yaw);
  function block(color, r, y, d, w, h, t, shine = false, angle = 0) {
    (shine ? b.light : b.box)(color, x + co * r + sc * d, y, z + co * d - sc * r, w, h, t, 0, yaw, angle);
  }
  const edge = hero ? 0xb6c1c4 : 0x677688;
  block(paint, 0, 2.91, -3.5, 10, 5.82, 7);
  if (hero) for (let i = 1; i < 31; i++) block(0x435166, 0, i * 0.184, 0.012, 10, 0.019, 0.031);
  for (const side of [-1, 1]) {
    block(0x1a2433, side * 2.65, 6.5, -3.5, 5.92, 0.28, 7.83, false, -side * 0.33);
    block(edge, side * 4.865, 2.91, 0.05, 0.16, 5.8, 0.13);
  }
  block(0x293347, 0, 5.98, -3.44, 8.73, 0.64, 6.96);
  block(0x253443, 0, 6.51, -3.44, 5.42, 0.53, 6.96);
  block(0x242f39, 0, 7.04, -3.44, 2.43, 0.53, 6.96);
  block(edge, 0, 3.09, 0.04, 10.12, 0.18, 0.2);
  block(0x363444, 3.55, 6.42, -4, 0.8, 2.4, 1.12);
  block(edge, 3.55, 7.62, -4, 1.03, 0.19, 1.36);
  for (const r of [-3.1, 0, 3.1])
    for (const y of [1.65, 4.46]) {
      if (r === 0 && y < 2) continue;
      const warm = lit && (hero || rnd() > 0.54);
      block(edge, r, y, 0.037, 1.84, 1.85, 0.125);
      block(warm ? (rnd() > 0.4 ? 0xffbd65 : 0xf38c4a) : 0x122133, r, y, 0.124, 1.59, 1.61, 0.054, true);
      block(0x364050, r, y, 0.171, 1.72, 0.071, 0.038);
      block(0x364050, r, y, 0.171, 0.072, 1.7, 0.04);
      block(edge, r, y - 0.89, 0.116, 2, 0.123, 0.32);
      if (hero && warm) b.glow(0xff9644, x + co * r, y, z + co * 0.23, 3.8, 3.6);
    }
  const door = hero ? -0.95 : 0;
  block(edge, door, 1.28, 0.122, 1.47, 2.56, 0.23);
  if (hero && !lit) block(0x080910, door, 1.23, 0.25, 1.26, 2.46, 0.105, true);
  else {
    block(0x6e2723, door, 1.23, 0.25, 1.26, 2.46, 0.105);
    block(0x331720, door, 0.57, 0.31, 0.9, 0.76, 0.052);
    block(lit ? 0xf8ac50 : 0x111525, door, 1.81, 0.31, 0.8, 0.77, 0.055, true);
    block(0xe9bc78, door - 0.46, 1.11, 0.38, 0.085, 0.09, 0.102, true);
  }
  block(0x2b3e4d, door, 2.82, 0.58, 3.59, 0.18, 1.35);
  for (const dir of [-1, 1]) block(edge, door + 1.66 * dir, 1.39, 1.13, 0.132, 2.78, 0.132);
}
export function house(parent, rnd, trip) {
  const b = batch(parent);
  facade(b, 1.48, 6.15, PI, rnd, 0x7a8c98, true, !trip);
  const pave = painted(512, 512, (c, w, h) => {
    c.fillStyle = '#18332a';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 7; j++) {
        c.fillStyle = i > 1 && i < 7 ? '#3c485a' : '#283e37';
        c.fillRect(i * 57, j * 74, 56, 73);
      }
    pool(c, 290, 24, 154, 190, trip ? '#9c242aaf' : '#ffaf7077');
    grain(c, 46000, w, h, rnd);
  });
  plane(parent, pave, 0, -0.013, 1.85, 12, 9.3);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 29; j++) b.box(0x6b7077, 5.39 * side, 0.5, -2 + j * 0.29, 0.12, 0.98, 0.213);
    b.box(0xa4aeb4, 5.39 * side, 0.83, 1.98, 0.13, 0.092, 8.43);
    for (let i = 0; i < 4; i++) tree(b, side * (6 + rnd() * 2), i * 3, 5 + rnd() * 2, rnd, false);
    for (let j = 0; j < 8; j++) b.round(0x274337, side * (3.12 + rnd() * 1.45), 0.32, 5 - rnd(), 1.14, 1, 1);
  }
  const x = POWER.x,
    z = POWER.z;
  b.box(0x384959, x, 3.45, z + 0.26, 0.086, 3.67, 0.083);
  b.box(0x222938, x, 1.49, z + 0.14, 1.1, 1.55, 0.42);
  b.box(0x748495, x, 1.49, z - 0.081, 0.98, 1.44, 0.078);
  b.box(0x161c29, x, 1.49, z - 0.14, 0.785, 1.25, 0.046);
  b.box(0xf8a825, x, 1.45, z - 0.19, 0.52, 0.86, 0.075);
  b.box(0x272535, x, 1.45, z - 0.26, 0.29, 0.77, 0.09);
  const lever = new T.Group();
  parent.add(lever);
  lever.position.set(x, 1.66, z - 0.38);
  const handle = batch(lever);
  handle.light(0xff4330, 0, 0, 0, 0.59, 0.21, 0.23);
  handle.glow(0xf91811, 0, 0, -0.13, 1.25);
  handle.finish();
  b.light(trip ? 0xff4c21 : 0x98ffce, x, 1.995, z - 0.208, 0.37, 0.068, 0.08);

  for (const s of [-1, 1]) b.light(0xffb12d, x + s * 0.59, 1.46, z - 0.006, 0.04, 1.71, 0.04);
  b.finish();
  const hinge = new T.Group();
  parent.add(hinge);
  hinge.position.set(0.54, 1.49, z - 0.43);
  const cover = batch(hinge);
  cover.box(0x718697, -0.54, 0, -0.155, 1.07, 1.51, 0.09);
  cover.box(0x222d37, -0.94, 0.03, -0.272, 0.083, 0.35, 0.167);
  cover.light(0xffb13e, -0.52, 0.19, -0.21, 0.52, 0.56, 0.04);
  for (let i = 0; i < 4; i++) cover.box(0x1c2732, -0.52, -0.23 - i * 0.076, -0.214, 0.65, 0.031, 0.044);
  cover.finish();
  const front = new T.Group();
  if (trip) {
    parent.add(front);
    front.position.set(3.06, 0, 5.77);
    const leaf = batch(front);
    leaf.box(0x6e2723, -0.63, 1.23, 0, 1.26, 2.46, 0.105);
    leaf.box(0x331720, -0.63, 0.57, -0.06, 0.9, 0.76, 0.052);
    leaf.light(0x111525, -0.63, 1.81, -0.06, 0.8, 0.77, 0.055);
    leaf.light(0xe9bc78, -1.08, 1.11, -0.13, 0.085, 0.09, 0.102);
    leaf.finish();
  }
  return { hinge, lever, front };
}
function asphalt(rnd) {
  const t = painted(512, 1024, (c, w, h) => {
    c.fillStyle = '#182438';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 275; i++) pool(c, rnd() * w, rnd() * h, 40 + rnd() * 127, 10 + rnd() * 32, '#0a102a40');
    for (let i = 0; i < 2; i++) {
      const x = i ? 440 : 72,
        z = i ? 740 : 228;
      pool(c, x, z, 305, 215, '#ffc58366');
      pool(c, x, z, 148, 171, '#ffcf7a47');
      pool(c, 512 - x, z, 244, 280, '#5fa4d340');
      for (let j = 0; j < 440; j++) {
        c.fillStyle = rnd() < 0.55 ? '#f0c08a18' : '#00081727';
        c.fillRect(x + rnd() * 112 - 56, z + rnd() * 339 - 113, rnd() * 34, 1 + rnd() * 4);
      }
    }
    for (const s of [-1, 1]) {
      c.fillStyle = '#c2cfe09f';
      c.fillRect(254 + s * 222, 0, 4, 1024);
      for (let i = 0; i < 8; i++) {
        c.fillStyle = '#dfb467cd';
        c.fillRect(254 + s * 5, i * 128, 3.7, 69);
        c.fillStyle = '#f1f5edbe';
        c.fillRect(254 + s * 211, i * 128, 3.8, 5);
      }
    }
    grain(c, 97000, w, h, rnd);
  });
  t.wrapT = T.RepeatWrapping;
  t.repeat.y = 12;
  return t;
}
function van(b, x, z, k) {
  const steel = 0x384552,
    color = [0x99564b, 0xc1b89f, 0x518391][k % 3];
  b.box(0x070d15, x, 0.085, z, 2, 0.165, 4.42);
  b.box(color, x, 1.11, z, 2.032, 1.47, 3.96);
  b.box(color, x, 1.94, z + 0.18, 1.96, 0.486, 3.54);
  b.box(0x172436, x, 1.53, z + 0.07, 2.05, 0.68, 3.84);
  for (const dx of [-0.85, 0.85]) {
    for (const dz of [-1.37, 1.37]) {
      b.box(0x0b0e18, x + dx, 0.4, z + dz, 0.42, 0.73, 0.755);
      b.box(steel, x + dx * 1.16, 0.41, z + dz, 0.159, 0.42, 0.41);
    }
    b.light(0xff3323, x + dx, 0.96, z + 2.02, 0.22, 0.37, 0.086);
    b.glow(0xff231a, x + dx, 0.96, z + 2.19, 1.64);
    b.box(color, x + dx * 1.1, 1.5, z + 1.93, 0.13, 0.89, 0.16);
  }
  b.box(color, x, 1.37, z + 2.01, 0.063, 1.7, 0.09);
  b.box(steel, x, 0.55, z + 2.04, 2.14, 0.194, 0.183);
  b.light(0xffe3aa, x, 0.847, z + 2.07, 0.607, 0.19, 0.05);
  b.light(0xff3327, x, 2.04, z + 2.013, 0.642, 0.082, 0.055);
}
function hurdle(b, x, z, w) {
  for (const side of [-1, 1]) {
    b.box(0x222337, x + side * (w - 0.22), 0.403, z, 0.14, 0.812, 0.165);
    b.box(0xde5124, x + side * (w - 0.22), 0.07, z, 0.34, 0.14, 0.69);
    b.light(0xff9d35, x + side * (w - 0.22), 0.867, z, 0.144, 0.161, 0.144);
  }
  b.box(0x191e31, x, 0.54, z, w * 2, 0.433, 0.15);
  for (let i = -w + 0.23; i < w - 0.15; i += 0.58) b.light(0xff8b32, x + i, 0.54, z + 0.09, 0.261, 0.427, 0.043, 0, 0, -0.44);
  b.light(0xffe6a8, x, 0.769, z, w * 2, 0.061, 0.15);
}
export function avenue(parent, road, round) {
  const rnd = dice(241 + round),
    b = batch(parent, true),
    z = -road.length;
  plane(parent, asphalt(rnd), 0, -0.008, -144, 11.25, 384);
  for (const s of [-1, 1]) {
    b.box(0x526379, s * 6.86, 0.033, -146, 2.54, 0.133, 380);
    b.box(0x28423e, s * 13.29, -0.024, -146, 10.52, 0.09, 380);
    b.box(0x83919a, s * 5.61, 0.06, -146, 0.16, 0.16, 380);
    b.box(0x3f4e60, s * 7.26, 0.57, -146, 0.095, 0.089, 380);
    b.box(0x202939, s * 7.26, 7.76, -146, 0.044, 0.044, 380);
    for (let i = 0; i < 64; i++) {
      b.box(0x4e5a6b, s * 7.26, 0.44, 8 - i * 5.6, 0.107, 0.85, 0.119);
      b.light(0xffb547, s * 7.26, 0.74, 8 - i * 5.6, 0.11, 0.135, 0.125);
    }
  }
  // Each block has its own bounds so the renderer can skip distant instances.
  const chunks = [];
  for (let j = 0; j < 6; j++) {
    const zone = new T.Group();
    parent.add(zone);
    const a = batch(zone, true),
      center = 6 - j * 56;
    chunks.push({ center, zone });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const at = center - i * 14;
        facade(a, s * (10.5 + rnd() * 3), at, (-s * PI) / 2, rnd, [0x3a4657, 0x465666, 0x614954, 0x486069][Math.floor(rnd() * 4)]);
        tree(a, s * 8.8, at - 5.9, 4 + rnd() * 4, rnd, false);
        const h = 10 + rnd() * 22;
        a.box(0x142038, s * 25, h / 2, at, 10, h, 9);
        for (let k = 0; k < 25; k++)
          a.light(rnd() < 0.64 ? 0x526886 : 0xcca878, s * 19.98, 7 + rnd() * (h - 7), at - 4 + rnd() * 8, 0.072, 0.45, 0.77);
        if ((i + (s > 0 ? 0 : 1)) % 2) continue;
        const pole = s * 6.21,
          t = at - 2.6,
          bulb = s * 4.86;
        a.box(0x414956, pole, 3.35, t, 0.124, 6.7, 0.136);
        a.box(0x111925, pole, 0.68, t, 0.298, 1.3, 0.274);
        a.beam(0x39485a, [pole, 6.54, t], [bulb, 6.94, t], 0.116);
        a.box(0x182232, bulb, 6.95, t, 1.02, 0.165, 0.426);
        a.light(0xffecc6, bulb, 6.83, t, 0.899, 0.082, 0.405);
        a.glow(0xffb34a, bulb, 6.75, t + 0.2, 4.25, 3.68);
        a.glow(0xffbf69, bulb, 6.75, t + 0.29, 2.7, 0.66);
        a.box(0x202933, s * 7.26, 3.88, t, 0.17, 7.81, 0.169);
        a.box(0x262637, s * 7.26, 7.4, t, 1.51, 0.093, 0.131);
        for (const dx of [-0.6, 0.6]) a.beam(0x212e40, [s * 7.26 + dx, 7.51, t], [s * 7.26 + dx, 7.51, t - 28], 0.032);
      }
    }
    for (const [i, o] of road.blocks.entries()) {
      if (-o.z < j * 56 || -o.z >= (j + 1) * 56) continue;
      if (o.van) van(a, o.x, o.z, i);
      else hurdle(a, o.x, o.z, o.w);
    }
    a.finish();
  }
  for (const s of [-1, 1]) {
    b.box(0x273344, s * 6, 3.75, z, 1.24, 7.5, 2.55);
    b.light(0x4afad5, s * 5.53, 2.72, z + 1.3, 0.16, 5.42, 0.12);
    b.glow(0x13cfa1, s * 5.53, 2.72, z + 1.47, 2, 7.2);
    b.box(0x0e1926, s * 8, 3, z - 7, 4, 6, 15);
  }
  b.box(0x374656, 0, 6.47, z - 6, 20, 2.37, 15);
  b.light(0x69fada, 0, 5.29, z + 1.59, 10.98, 0.18, 0.12);
  for (let i = -5; i <= 5; i++) b.light(0x9ffbe7, i, 0.003, z, 0.46, 0.015, 1.52);
  const sign = painted(512, 128, (c, w, h) => {
    c.fillStyle = '#0b302e';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#bbffeb';
    c.textAlign = 'center';
    c.font = '800 86px Shoulders, sans-serif';
    c.fillText('Safe zone', 256, 99);
  });
  plane(parent, sign, 0, 6.48, z + 1.56, 7.2, 1.8, 0);
  b.finish();
  return chunks;
}
export function sparks(parent, count) {
  const gold = new T.InstancedMesh(new T.OctahedronGeometry(0.4), new T.MeshBasicMaterial({ color: 0xffcd45 }), count);
  const soft = new T.InstancedMesh(
    new T.PlaneGeometry(1.85, 1.85),
    new T.MeshBasicMaterial({
      map: painted(64, 64, (c) => pool(c, 32, 32, 32, 32, '#ff9b17ed')),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    count
  );
  gold.frustumCulled = soft.frustumCulled = false;
  const o = new T.Object3D();
  parent.add(gold, soft);
  return (time, runner, road) => {
    const lights = road ? road.lights : garden;
    let n = 0;
    for (let i = road ? runner.pick : 0; i < lights.length; i++) {
      const l = lights[i];
      if (road && l.z < runner.z - 60) break;
      if (!road && runner.charge) break;
      o.position.set(l.x, 0.87 + Math.sin(5 * time + i) * 0.12, l.z);
      o.scale.set(0.73, 1.07, 0.73);
      o.rotation.set(0.04, time * 2.8, 0.11);
      o.updateMatrix();
      gold.setMatrixAt(n, o.matrix);
      o.rotation.set(0, road ? 0 : PI, 0);
      o.scale.setScalar(1);
      o.updateMatrix();
      soft.setMatrixAt(n, o.matrix);
      n++;
    }
    gold.count = soft.count = n;
    gold.instanceMatrix.needsUpdate = soft.instanceMatrix.needsUpdate = true;
  };
}
