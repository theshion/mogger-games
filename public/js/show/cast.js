// Original articulated figure, facing -Z. Each section of the coat or trousers
// is an elliptical cross section [height, half width, half depth, offset Z].
import * as T from '../vendor/three.module.min.js';

const coat = 0x8598ac,
  panel = 0x374152,
  cuff = 0x151922,
  seam = 0x929ca1,
  orange = 0xf4843c;
const cloth = [0x99b0bb, 0xc79a71, 0x879e96, 0xb09892, 0x7891b2];
function tailor() {
  const pos = [],
    col = [],
    idx = [];
  function piece(tint, rings, off = 0, n = 10) {
    const c = new T.Color(tint),
      base = pos.length / 3;
    for (let j = 0; j < rings.length; j++) {
      const [y, w, d, z = 0] = rings[j];
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) * Math.PI * 2) / n,
          k = base + j * n + i,
          l = base + j * n + ((i + 1) % n);
        pos.push(off + w * Math.sin(a), y, z + d * Math.cos(a));
        col.push(c.r, c.g, c.b);
        if (j > 0) idx.push(k - n, l - n, k, l - n, l, k);
        if (i > 0 && i < n - 1) {
          if (!j) idx.push(base, l, k);
          if (j === rings.length - 1) idx.push(base + j * n, k, l);
        }
      }
    }
  }
  function done() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  return { piece, done };
}
function patterns() {
  let { piece, done } = tailor();
  piece(panel, [
    [-0.093, 0.152, 0.114],
    [0.005, 0.188, 0.132],
    [0.14, 0.158, 0.118],
  ]);
  piece(cuff, [
    [0.035, 0.18, 0.137],
    [0.091, 0.185, 0.137],
  ]);
  piece(
    coat,
    [
      [0.078, 0.195, 0.15],
      [0.123, 0.209, 0.16],
      [0.142, 0.195, 0.15],
      [0.168, 0.204, 0.156],
      [0.213, 0.18, 0.14],
      [0.323, 0.215, 0.15],
      [0.466, 0.237, 0.151],
      [0.535, 0.25, 0.13],
      [0.583, 0.168, 0.115],
      [0.612, 0.095, 0.09],
    ],
    0,
    14
  );
  piece(
    panel,
    [
      [0.489, 0.234, 0.15],
      [0.53, 0.253, 0.139],
      [0.585, 0.154, 0.119],
      [0.63, 0.117, 0.11],
    ],
    0,
    14
  );
  piece(
    orange,
    [
      [0.47, 0.24, 0.155],
      [0.492, 0.24, 0.152],
    ],
    0,
    14
  );
  piece(cuff, [
    [0.57, 0.144, 0.13, 0.022],
    [0.64, 0.129, 0.124, 0.034],
    [0.684, 0.111, 0.104, 0.046],
  ]);
  piece(seam, [
    [0.143, 0.202, 0.155],
    [0.15, 0.203, 0.155],
  ]);
  for (const x of [-0.129, 0.129])
    piece(
      panel,
      [
        [0.206, 0.026, 0.02, 0.106],
        [0.466, 0.025, 0.023, 0.137],
      ],
      x,
      5
    );
  const torso = done();
  ({ piece, done } = tailor());
  piece(
    0xde9a73,
    [
      [-0.065, 0.061, 0.062],
      [0.032, 0.072, 0.069],
      [0.053, 0.063, 0.079, -0.019],
      [0.072, 0.079, 0.1, -0.02],
      [0.132, 0.103, 0.115, -0.007],
      [0.202, 0.097, 0.1],
      [0.244, 0.07, 0.082],
    ],
    0,
    12
  );
  piece(
    0xb46a52,
    [
      [0.098, 0.018, 0.02, -0.117],
      [0.119, 0.016, 0.026, -0.116],
      [0.16, 0.01, 0.012, -0.104],
    ],
    0,
    6
  );
  for (const x of [-1, 1]) {
    piece(
      0xd69173,
      [
        [0.09, 0.01, 0.017],
        [0.13, 0.023, 0.022],
        [0.156, 0.013, 0.016],
      ],
      x * 0.096,
      6
    );
    piece(
      0x342723,
      [
        [0.14, 0.026, 0.006, -0.112],
        [0.151, 0.032, 0.008, -0.109],
      ],
      x * 0.041,
      6
    );
  }
  piece(
    0x211f22,
    [
      [0.076, 0.078, 0.05, 0.06],
      [0.126, 0.105, 0.078, 0.039],
      [0.177, 0.108, 0.12, 0.002],
      [0.209, 0.114, 0.123, -0.004],
      [0.255, 0.091, 0.095, 0.002],
      [0.277, 0.049, 0.063, 0.012],
    ],
    0,
    12
  );
  piece(
    0x383239,
    [
      [0.188, 0.09, 0.113, -0.011],
      [0.228, 0.103, 0.124, -0.012],
      [0.258, 0.078, 0.09, -0.005],
    ],
    0.012,
    9
  );
  const head = done();
  ({ piece, done } = tailor());
  piece(coat, [
    [-0.32, 0.063, 0.067],
    [-0.272, 0.081, 0.078],
    [-0.249, 0.073, 0.073],
    [-0.213, 0.081, 0.087],
    [-0.116, 0.091, 0.095],
    [-0.025, 0.099, 0.102],
    [0.037, 0.091, 0.085],
    [0.075, 0.053, 0.055],
  ]);
  piece(panel, [
    [-0.322, 0.072, 0.068],
    [-0.28, 0.082, 0.082],
  ]);
  piece(orange, [
    [-0.188, 0.088, 0.093],
    [-0.15, 0.092, 0.097],
  ]);
  piece(seam, [
    [-0.145, 0.093, 0.097],
    [-0.136, 0.094, 0.098],
  ]);
  const arm = done();
  ({ piece, done } = tailor());
  piece(coat, [
    [-0.26, 0.05, 0.05],
    [-0.231, 0.072, 0.065],
    [-0.215, 0.06, 0.057],
    [-0.124, 0.073, 0.082],
    [-0.055, 0.083, 0.075],
    [0.014, 0.067, 0.071],
  ]);
  piece(cuff, [
    [-0.288, 0.05, 0.05],
    [-0.245, 0.059, 0.058],
  ]);
  piece(
    panel,
    [
      [-0.403, 0.032, 0.043],
      [-0.361, 0.049, 0.064],
      [-0.316, 0.047, 0.059],
      [-0.28, 0.043, 0.044],
    ],
    0,
    8
  );
  const fore = done();
  ({ piece, done } = tailor());
  piece(panel, [
    [-0.444, 0.073, 0.081],
    [-0.392, 0.079, 0.091],
    [-0.37, 0.09, 0.092],
    [-0.353, 0.083, 0.083],
    [-0.21, 0.11, 0.112],
    [-0.075, 0.108, 0.14],
    [0.022, 0.103, 0.119],
  ]);
  piece(0x394253, [
    [-0.304, 0.103, 0.113],
    [-0.29, 0.11, 0.114],
    [-0.17, 0.116, 0.126],
    [-0.15, 0.11, 0.122],
  ]);
  piece(cuff, [
    [-0.214, 0.117, 0.131],
    [-0.186, 0.117, 0.131],
  ]);
  const thigh = done();
  ({ piece, done } = tailor());
  piece(panel, [
    [-0.406, 0.059, 0.066],
    [-0.352, 0.076, 0.082],
    [-0.334, 0.065, 0.07],
    [-0.211, 0.08, 0.094, 0.01],
    [-0.127, 0.089, 0.096, 0.01],
    [-0.093, 0.076, 0.081],
    [0.012, 0.08, 0.084],
  ]);
  piece(cuff, [
    [-0.448, 0.062, 0.088],
    [-0.375, 0.072, 0.083],
    [-0.318, 0.077, 0.08],
  ]);
  piece(0x151923, [
    [-0.487, 0.084, 0.159, -0.051],
    [-0.438, 0.085, 0.161, -0.052],
    [-0.426, 0.072, 0.143, -0.044],
    [-0.373, 0.069, 0.091, -0.005],
  ]);
  piece(0x737677, [
    [-0.49, 0.084, 0.161, -0.052],
    [-0.47, 0.086, 0.161, -0.052],
  ]);
  piece(orange, [
    [-0.412, 0.055, 0.014, 0.078],
    [-0.391, 0.046, 0.015, 0.078],
  ]);
  const shin = done();
  return { torso, head, arm, fore, thigh, shin };
}

export function cast(scene, n) {
  const batches = {},
    material = new T.MeshPhongMaterial({ vertexColors: true, shininess: 13, specular: 0x1d2024 });
  function batch(name, geo, mat, count) {
    const b = new T.InstancedMesh(geo, mat, count);
    b.frustumCulled = false;
    b.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(b);
    batches[name] = b;
    return b;
  }
  for (const [k, geo] of Object.entries(patterns())) batch(k, geo, material, k === 'head' || k === 'torso' ? n : n * 2);
  const label = document.createElement('canvas');
  label.width = 512;
  label.height = 512;
  const ctx = label.getContext('2d');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#131a23';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) {
    const x = (i % 5) * 100 + 50,
      y = Math.floor(i / 5) * 84;
    ctx.fillStyle = '#f3f2df';
    ctx.font = '900 76px Shoulders, sans-serif';
    ctx.fillText(String(i + 1).padStart(2, '0'), x, y + 70, 92);
  }
  const tex = new T.CanvasTexture(label);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const bib = new T.PlaneGeometry(0.306, 0.259);
  const uv = [];
  for (let i = 0; i < n; i++) uv.push(((i % 5) * 100) / 512, 1 - ((Math.floor(i / 5) + 1) * 84) / 512);
  bib.setAttribute('shift', new T.InstancedBufferAttribute(new Float32Array(uv), 2));
  const ink = new T.MeshBasicMaterial({ map: tex });
  ink.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 shift;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = shift + uv * vec2(100.,84.)/512.;');
  };
  batch('bib', bib, ink, n);
  const shadow = document.createElement('canvas');
  shadow.width = shadow.height = 64;
  const sc = shadow.getContext('2d'),
    grad = sc.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, '#000c');
  grad.addColorStop(0.46, '#0007');
  grad.addColorStop(1, '#0000');
  sc.fillStyle = grad;
  sc.fillRect(0, 0, 64, 64);
  batch(
    'shadow',
    new T.PlaneGeometry(1.25, 2.1),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(shadow), depthWrite: false, transparent: true }),
    n
  );
  const bones = Array.from({ length: 6 }, () => new T.Object3D());
  const tint = new T.Color();
  function part(type, i, parent, x, y, z, bend = 0, side = 0, turn = 0, level = 0, color = 0xffffff) {
    const o = bones[level];
    o.position.set(x, y, z);
    o.rotation.set(bend, turn, side, 'YXZ');
    o.updateMatrix();
    if (parent) o.matrix.premultiply(parent);
    if (type) {
      const b = batches[type];
      b.setMatrixAt(i, o.matrix);
      b.setColorAt(i, tint.set(color));
    }
    return o.matrix;
  }
  const poses = Array.from({ length: n }, (_, i) => ({ a: i * 2.41, move: 0, push: 0, air: 0, turn: 0 }));
  function animate(people, seat, t, dt, winner, floor, visible) {
    let slot = 0;
    const decal = bib.getAttribute('shift');
    for (const [i, p] of people.entries()) {
      if (!visible(p, i)) continue;
      decal.setXY(slot, uv[i * 2], uv[i * 2 + 1]);
      const pose = poses[i],
        win = winner === i;
      const lerp = 1 - Math.exp(-15 * dt);
      const stride = win ? 0 : Math.min(1, p.speed / 5.8);
      pose.move += (stride - pose.move) * lerp;
      pose.push += ((p.push ? 1 : 0) - pose.push) * lerp;
      pose.air += ((!p.grounded && !win ? 1 : 0) - pose.air) * lerp;
      pose.turn += Math.atan2(Math.sin(p.yaw - pose.turn), Math.cos(p.yaw - pose.turn)) * lerp;
      pose.a += (6 + 8 * pose.move) * dt;
      const { a, move, push, air, turn } = pose,
        run = move * (1 - air);
      const step = Math.sin(a) * run,
        lift = Math.abs(Math.cos(a)) * run;
      const idle = Math.sin(t * 2.9 + i),
        drop = p.land || 0;
      const height = 0.947 + (((i + 5) * 7) % 11) * 0.011;
      const y = p.y + 0.925 * height + lift * 0.081 + idle * 0.009 - 0.075 * drop;
      bones[0].scale.set(1, height, 1);
      const base = part(null, 0, null, p.x, y, p.z, 0, 0, turn);
      const ghost = p.ghost && !win;
      const jacket = p.tagged ? 0xff5035 : ghost ? 0x61d5ff : i === seat ? 0xffaa65 : cloth[i % cloth.length];
      const torso = part(
        'torso',
        slot,
        base,
        0,
        0,
        0,
        -0.21 * run - 0.13 * air - 0.16 * push,
        step * 0.058,
        step * 0.19,
        1,
        jacket
      );
      part('bib', slot, torso, 0, 0.329, 0.155, 0, 0, 0, 2, ghost ? 0x71dcff : 0xffffff);
      part(
        'head',
        slot,
        torso,
        0,
        0.604,
        -0.024,
        run * 0.16 - idle * 0.04,
        0,
        -step * 0.14,
        2,
        ghost ? 0x83eaff : [0xffefe2, 0xcfaa96, 0x966b55, 0xfff3e0][i % 4]
      );
      for (let j = 0; j < 2; j++) {
        const sign = j ? 1 : -1,
          k = slot * 2 + j,
          phase = step * sign;
        const upper = part(
          'arm',
          k,
          torso,
          sign * 0.227,
          0.491,
          0,
          win ? -0.25 : 0.12 - phase * 0.88 + push * 1.28,
          sign * (win ? 2.38 + 0.13 * idle : 0.08 + air * 0.91 + run * 0.1),
          0,
          2,
          jacket
        );
        part('fore', k, upper, 0, -0.305, 0, win ? 0.42 : 0.19 + (1 - push) * (run * 0.98 + air * 0.43), 0, 0, 3, jacket);
        const knee = Math.max(0, -sign * Math.cos(a)) * run;
        const leg = part(
          'thigh',
          k,
          base,
          sign * 0.098,
          0,
          0,
          0.08 + phase * 0.78 + knee * 0.32 + (j ? 0.94 : -0.23) * air + 0.39 * drop,
          sign * 0.048,
          0,
          2,
          ghost ? 0x54cfff : 0xffffff
        );
        part('shin', k, leg, 0, -0.425, 0, -0.13 - knee * 1.29 - air * 0.9 - 0.74 * drop, 0, 0, 3, ghost ? 0x54cfff : 0xffffff);
      }
      part('shadow', slot, null, p.x, floor(p) + 0.028, p.z + 0.13, -Math.PI / 2, 0, -0.55);
      slot++;
    }
    decal.needsUpdate = true;
    for (const b of Object.values(batches)) {
      b.count = b === batches.fore || b === batches.arm || b === batches.thigh || b === batches.shin ? slot * 2 : slot;
      if (!slot) continue;
      b.instanceMatrix.needsUpdate = true;
      b.instanceColor.needsUpdate = true;
    }
  }
  return animate;
}
