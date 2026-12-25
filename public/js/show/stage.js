// Cutline set construction. Repeated structures share geometry, materials and draws.
import * as T from '../vendor/three.module.min.js';
import { map, tracks, TAU, GLASS, ground, flood, rotor, light, signs, clamp, inBox } from './course.js';
import { cast } from './cast.js';

// zenith, horizon, key, running lights, deck, housing
const palettes = {
  sweep: [0x1c1622, 0xef8650, 0xffd29b, 0xff5629, 0x897263, 0x433c42],
  span: [0x070d20, 0x4676a0, 0xcbeaff, 0x60f2ff, 0x416a85, 0x26354b],
  strata: [0x160e22, 0xad3d26, 0xffbb77, 0xff6a29, 0x756367, 0x44313a],
  climb: [0x032531, 0x6ddace, 0xcdffed, 0x96fff2, 0x4c8385, 0x253e45],
  tag: [0x180d12, 0x9e3941, 0xffc293, 0xff3b1d, 0x57464a, 0x42343a],
  spin: [0x100f21, 0x914741, 0xffdfa1, 0xffaa3a, 0x695952, 0x433c43],
  memory: [0x1a122e, 0x86679f, 0xfde3ff, 0xdac1ff, 0x736888, 0x342f4d],
  maze: [0x010d13, 0x265357, 0x93f6e3, 0x4effcb, 0x435e63, 0x273a42],
  roof: [0x0c1326, 0x65768e, 0xa7ceff, 0xff5330, 0x546378, 0x223045],
};
const v3 = (x, y, z) => new T.Vector3(x, y, z);
const paint = (w, h, draw) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
function machinePlate(rand) {
  return paint(256, 256, (c, n) => {
    c.fillStyle = '#d8d9dc';
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 6900; i++) {
      c.fillStyle = rand() < 0.5 ? '#02040c10' : '#ffffff3a';
      c.fillRect(rand() * n, rand() * n, rand() * 4, rand() * 2);
    }
    const edge = c.createLinearGradient(0, 0, 0, n);
    edge.addColorStop(0, '#0d182563');
    edge.addColorStop(0.08, '#12171a00');
    edge.addColorStop(0.91, '#12171a00');
    edge.addColorStop(1, '#141e254d');
    c.fillStyle = edge;
    c.fillRect(0, 0, n, n);
    c.strokeStyle = '#080d1990';
    c.lineWidth = 3;
    c.strokeRect(1, 1, 254, 254);
    c.strokeStyle = '#ffffff88';
    c.lineWidth = 1;
    c.strokeRect(4, 4, 248, 248);
    for (let j = 0; j < 4; j++) {
      c.fillStyle = '#14172290';
      c.fillRect(11, 11, 5, 5);
      c.fillStyle = '#f8fffdd0';
      c.fillRect(11, 15, 5, 1);
      c.fillStyle = '#31364372';
      c.fillRect(102, 6, 52, 3);
      c.translate(256, 0);
      c.rotate(Math.PI / 2);
    }
    c.strokeStyle = '#1b202b45';
    c.lineWidth = 1;
    c.strokeRect(21, 21, 214, 214);
  });
}
function skyline(scene, zenith, horizon, sun, noise) {
  const sky = new T.Mesh(
    new T.SphereGeometry(245, 36, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new T.Color(zenith) },
        edge: { value: new T.Color(horizon) },
        sun: { value: new T.Color(sun) },
        clouds: { value: noise },
      },
      vertexShader: 'varying vec3 ray; void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `
      uniform vec3 topColor, edge, sun;
      uniform sampler2D clouds;
      varying vec3 ray;
      void main(){
        vec3 r=normalize(ray);
        float up=abs(r.y);
        float d=length(r-normalize(vec3(.34,.21,-1.)));
        vec2 q=r.xz/(.12+up)*.16;
        float n=texture2D(clouds,q).r*.57+texture2D(clouds,q*3.).r*.3+texture2D(clouds,q*9.).r*.13;
        vec3 c=mix(edge,topColor,smoothstep(.0,.65,up));
        c*=.74+.62*n;
        c+=sun*(.56*exp(-d*6.)+.62*exp(-d*21.)+1.-smoothstep(.057,.061,d));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    })
  );
  sky.renderOrder = 9; // Draw only where the architecture left sky pixels.
  scene.add(sky);
  return sky;
}
// On slow GPUs evaluate the key, rim and aerial perspective per vertex.
// The only remaining texture tap is the machine-plate detail on walking surfaces.
function lightMaterial(scene, key, rim, original) {
  const meshPaint = !!original.vertexColors,
    plate = original.map;
  return new T.ShaderMaterial({
    vertexColors: meshPaint,
    uniforms: {
      direct: { value: key.color },
      edge: { value: rim.color },
      haze: { value: scene.fog.color },
      mist: { value: scene.fog.density },
      plate: { value: plate },
    },
    vertexShader: `
      uniform vec3 direct, edge, haze;
      uniform float mist;
      varying vec3 lightTint, fogTint;
      varying vec2 coords;
      void main(){
        vec4 view=modelViewMatrix*instanceMatrix*vec4(position,1.);
        mat3 axes=mat3(instanceMatrix);
        vec3 n=normalize(axes*(normal/vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]))));
        vec3 lit=mix(haze,vec3(.61,.72,.91),n.y*.5+.5)*.46;
        lit+=direct*.82*max(0.,dot(n,vec3(.46,.59,-.66)));
        lit+=edge*.41*max(0.,dot(n,vec3(-.66,.57,.49)));
        float clear=exp(-mist*mist*view.z*view.z);
        lightTint=lit*clear;
        #ifdef USE_INSTANCING_COLOR
          lightTint*=instanceColor;
        #endif
        #ifdef USE_COLOR
          lightTint*=color;
        #endif
        fogTint=haze*(1.-clear);
        coords=uv;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader: `
      uniform sampler2D plate;
      varying vec3 lightTint, fogTint;
      varying vec2 coords;
      void main(){
        vec3 c=lightTint${plate ? '*texture2D(plate,coords).rgb' : ''};
        gl_FragColor=vec4(sqrt(c+fogTint),1.);
      }`,
  });
}
function clean(scene) {
  const items = new Set();
  scene.traverse((o) => {
    if (o.isInstancedMesh) items.add(o);
    if (o.geometry) items.add(o.geometry);
    if (o.material) {
      items.add(o.material);
      if (o.material.map) items.add(o.material.map);
      for (const u of Object.values(o.material.uniforms || {})) if (u.value?.isTexture) items.add(u.value);
    }
  });
  items.forEach((o) => o.dispose());
}

export function stage(renderer, id, count, seat) {
  const m = map(id),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(63, 1, 0.07, 280);
  const [night, fog, sun, accent, deck, wall] = palettes[id];
  const long = tracks.includes(id),
    roof = id === 'roof',
    tower = id === 'climb',
    span = id === 'span';
  let seed = 439;
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const noise = paint(128, 128, (c) => {
    for (let i = 0; i < 16384; i++) {
      const v = rand() * 255;
      c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      c.fillRect(i % 128, i >> 7, 1, 1);
    }
  });
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  const sky = skyline(scene, night, fog, sun, noise);
  scene.fog = new T.FogExp2(fog, id === 'maze' ? 0.046 : long ? 0.016 : 0.021);
  const key = new T.DirectionalLight(sun, 2.6);
  key.position.set(14, 18, -20);
  const fill = new T.HemisphereLight(0xc9e3ff, fog, 1.45);
  const rim = new T.DirectionalLight(0xffe9df, 1.28);
  rim.position.set(-8, 7, 6);
  scene.add(key, fill, rim);
  const plate = machinePlate(rand);
  const steel = new T.MeshPhongMaterial({ map: plate, specular: 0x617084, shininess: 28, color: 0xffffff });
  const iron = new T.MeshLambertMaterial();
  const neon = new T.MeshBasicMaterial();
  const box = new T.BoxGeometry(),
    cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 16);
  const ring = new T.TorusGeometry(1, 0.018, 6, 64);
  const o = new T.Object3D(),
    col = new T.Color();
  function pool(geo, mat, max) {
    const mesh = new T.InstancedMesh(geo, mat, max);
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
    function put(x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0) {
      if (mesh.count >= max) throw Error('Set capacity exceeded');
      o.position.set(x, y, z);
      o.scale.set(w, h, d);
      o.rotation.set(rx, ry, rz, 'YXZ');
      o.updateMatrix();
      mesh.setMatrixAt(mesh.count, o.matrix);
      mesh.setColorAt(mesh.count++, col.set(color));
    }
    put.mesh = mesh;
    put.update = () => {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    return put;
  }
  const solid = pool(box, iron, 3200),
    slab = pool(box, steel, 1600),
    strip = pool(box, neon, 3800);
  const tube = pool(cylinder, iron, 420),
    rods = pool(cylinder, neon, 140),
    circle = pool(ring, neon, 140);
  const towerTrim = pool(box, neon, 160);
  const tiles = pool(box, steel, 900),
    action = pool(box, neon, 610),
    bulbs = pool(cylinder, neon, 8);
  const glassMat = new T.MeshPhongMaterial({
    color: 0xffffff,
    specular: 0xffffff,
    shininess: 12,
    opacity: 0.61,
    transparent: true,
  });
  const panes = pool(box, glassMat, 66);
  const glowMap = paint(64, 64, (c) => {
    const f = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, '#fffffff0');
    f.addColorStop(0.15, '#ffffff60');
    f.addColorStop(0.43, '#ffffff1e');
    f.addColorStop(1, '#ffffff00');
    c.fillStyle = f;
    c.fillRect(0, 0, 64, 64);
  });
  const halo = pool(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: glowMap,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    420
  );
  const bloom = (x, y, z, r, c = accent, ry = 0) => halo(x, y, z, r, r, 1, c, 0, ry);
  function sign(text, x, y, z, width, h, ry = 0) {
    const tex = paint(512, 128, (c) => {
      c.fillStyle = '#121821';
      c.fillRect(0, 0, 512, 128);
      c.fillStyle = '#' + accent.toString(16).padStart(6, '0');
      c.fillRect(0, 0, 9, 128);
      c.fillRect(503, 0, 9, 128);
      c.font = '850 103px Shoulders,sans-serif';
      c.textAlign = 'center';
      c.fillText(text, 256, 103, 466);
    });
    const screen = new T.Mesh(new T.PlaneGeometry(width, h), new T.MeshBasicMaterial({ map: tex }));
    screen.position.set(x, y, z);
    screen.rotation.y = ry;
    scene.add(screen);
  }
  const cross = (x, y, z, dx, dy, dz, w, c = wall) => {
    const vec = v3(dx, dy, dz),
      rot = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(v3(0, 1, 0), vec.clone().normalize()), 'YXZ');
    solid(x + dx / 2, y + dy / 2, z + dz / 2, w, vec.length(), w, c, rot.x, rot.y, rot.z);
  };
  function banks(x, y, z, dir) {
    const a = (dir * Math.PI) / 2;
    solid(x, y, z, 5, 1.45, 0.45, 0x171b26, 0, a);
    for (let j = -3; j <= 3; j++)
      for (const k of [-1, 1]) strip(x + 0.24 * dir, y + k * 0.31, z + j * 0.63, 0.52, 0.45, 0.2, 0xffead0, 0, a);
    bloom(x + 0.53 * dir, y, z, 9, sun, a);
  }
  // A distant port and building lights, suspended catwalks and radio masts.
  for (let i = 0; i < (long || roof ? 68 : 28); i++) {
    const a = i * 2.4,
      r = 44 + rand() * 66;
    const x = r * Math.sin(a),
      z = long ? rand() * (m.front - 35) + 18 : Math.cos(a) * r;
    if (long && Math.abs(x) < m.half + 12) continue;
    const h = rand() * (roof ? 69 : 42) - (span ? 35 : roof ? 20 : 9),
      w = 4 + rand() * 9;
    const base = tower ? -z * 0.22 : 0;
    solid(x, base + h - 43, z, w, 86, w * 0.85, rand() > 0.5 ? 0x172235 : 0x0b131f);
    solid(x, base + h + 1, z, w * 0.6, 2.4, w * 0.6, 0x101724);
    if (i % 3 === 0) {
      solid(x, base + h + 5, z, 0.23, 10, 0.23, wall);
      strip(x, base + h + 10, z, 0.27, 0.35, 0.27, 0xff462f);
    }
    for (let j = 0; j < (roof ? 22 : span ? 8 : 3); j++) {
      const yy = base + h - rand() * 48;
      strip(x + (rand() - 0.5) * w * 0.8, yy, z + w * 0.43, w * 0.13, 0.2, 0.09, rand() > 0.65 ? 0xffbd78 : 0x7da2c8);
      strip(x - Math.sign(x) * w * 0.503, yy, z + (rand() - 0.5) * w * 0.66, 0.09, 0.21, w * 0.18, 0x8fbace);
    }
  }
  // Draw large surfaces before the distant skyline to reduce overdraw on tile GPUs.
  tiles.mesh.renderOrder = -3;
  slab.mesh.renderOrder = -2;
  const distantLights = strip.mesh.count;
  if (long) {
    for (let j = 0; j < Math.ceil(-m.front / 12) + 1; j++) {
      const z = 6 - j * 12,
        y = tower ? j * 2.89 : 0,
        wide = m.half + (span ? 2 : 1);
      for (const k of [-1, 1]) {
        const x = k * wide;
        slab(x, y - 10, z, 1.4, 40, 1.8, wall);
        solid(x, y + 10, z, 2.3, 0.82, 2.6, 0x1a1e28);
        strip(x - k * 0.73, y + 4, z, 0.13, 10, 0.34, accent);
        cross(x, y - 4, z, 0, 14, -12, 0.31);
        if (!span) {
          slab(x + k * 1.8, y - 2, z, 3.6, 18, 11.98, wall);
          solid(x, y + 5.9, z, 0.45, 0.55, 12, 0x171d25);
          for (const d of [-4, -2, 0, 2, 4]) solid(x, y + 2, z + d, 0.31, 9, 0.22, wall);
          strip(x - k * 0.25, y + 5.5, z, 0.12, 0.1, 11.8, accent);
        }
        if (j % 2 === 0) banks(x - k, y + 7, z, -k);
        if (span) {
          cross(x, y + 8, z, -k * 7, -10, 0, 0.1);
          solid(k * 4, -1.4, z, 0.3, 0.7, 12, wall);
          strip(k * 4, -1, z, 0.11, 0.12, 11.65, accent);
        }
      }
      if (j % 3 === 1) {
        solid(0, y + 10, z, wide * 2, 0.8, 0.85, wall);
        solid(0, y + 12, z, wide * 2, 0.34, 0.35, wall);
        strip(0, y + 9.55, z, wide * 1.92, 0.11, 0.23, accent);
        for (let i = 0; i < 12; i++) cross(-wide + (2 * wide * i) / 12, y + 10, z, wide / 12, 2, 0, 0.16);
        sign(String(j).padStart(2, '0') + '   /   ' + (span ? 'SPAN' : tower ? 'RISE' : 'GATE'), 0, y + 11, z + 0.5, 7, 1.9);
      }
    }
    if (id === 'sweep') {
      for (let j = 0; j < 36; j++) for (let i = -3; i <= 3; i++) slab(i * 4.86, -0.25, 4.5 - j * 5, 4.855, 0.5, 4.995, deck);
      for (const k of [-1, 1]) {
        strip(k * 16.3, 0.015, -82, 0.16, 0.02, 176, accent);
        for (let j = 0; j < 44; j++) strip(k * 5, 0.015, 5 - 4 * j, 0.074, 0.02, 2, 0xd7c6ab);
      }
      for (let j = 0; j < 13; j++) for (const k of [-1, 1]) strip(0.45 * k, 0.02, -j * 12, 0.15, 0.025, 1.2, 0xffffff, 0, k * 0.88);
      // Suspended inspection lens.
      for (let j = 0; j < 5; j++) {
        const z = -22 - 36 * j;
        tube(0, 8, z, 6.8, 2, 6.8, 0x1e2129, Math.PI / 2);
        circle(0, 8, z + 1.05, 3.15, 3.15, 3, 0xff601d);
        circle(0, 8, z + 1.07, 2.55, 2.55, 3, 0xcc6727);
        rods(0, 8, z + 1.08, 3.5, 0.23, 3.5, 0xffebbc, Math.PI / 2);
        bloom(0, 8, z + 1.2, 13, 0xffbd65);
      }
    }
    if (tower)
      for (const b of m.tiles.slice(1)) {
        tube(b.x, b.y - 15, b.z, 1.35, 29, 1.35, wall);
        towerTrim(b.x, b.y - 0.095, b.z + b.d / 2, b.w, 0.15, 0.1, accent);
        for (const k of [-1, 1]) towerTrim(b.x + k * 2.55, b.y + 0.012, b.z, 0.15, 0.02, 2.85, 0xf8c45e);
      }
    if (span)
      for (const b of m.tiles.slice(0, -2)) {
        for (const k of [-1, 1]) {
          solid(b.x + (k * b.w) / 2, -0.17, b.z, 0.075, 0.25, 3.98, wall);
          strip(b.x, -0.025, b.z + (k * b.d) / 2, b.w, 0.052, 0.056, 0x94d6f4);
        }
      }
    if (id !== 'sweep')
      for (const b of m.tiles.filter((b) => b.w > 10)) strip(0, b.y + 0.012, b.z - b.d / 2 + 0.24, b.w, 0.025, 0.28, accent);
  } else if (!roof) {
    // Stadium galleries. The memory room hangs inside a segmented planetarium.
    const radius = m.half + 9;
    for (let i = 0; i < 32; i++) {
      const a = (TAU * i) / 32,
        x = Math.sin(a),
        z = Math.cos(a),
        r = radius;
      const h = id === 'memory' ? 18 + 7 * Math.cos(a * 4) : 7 + (i % 4 === 0 ? 6 : 0);
      slab(x * r, h - 15, z * r, 5.9, 30, 1.3, wall, 0, a);
      solid(x * (r - 0.88), h - 8, z * (r - 0.88), 0.45, 28, 0.62, 0x19202a, 0, a);
      strip(x * (r - 1.24), h - 6, z * (r - 1.24), 0.12, 14, 0.12, accent, 0, a);
      for (const y of [-5, 1, 4.6]) {
        solid(x * (r - 1.1), y, z * (r - 1.1), r * 0.202, 0.82, 0.5, 0x161e28, 0, a);
        strip(x * (r - 1.4), y + 0.46, z * (r - 1.4), r * 0.184, 0.083, 0.13, accent, 0, a);
      }
      if (i % 4 === 0) {
        const c = i % 8 === 0 ? 0xffecca : accent;
        for (const k of [-1, 0, 1]) {
          strip(x * (r - 1.6) + z * k * 1.23, 7, z * (r - 1.6) - x * k * 1.23, 1, 0.68, 0.2, c, 0, a);
        }
        bloom(x * (r - 1.9), 7, z * (r - 1.9), 12, c, a);
      }
      if (id === 'strata' || id === 'tag') {
        tube(x * (r + 4), 2, z * (r + 4), 4, 29, 4, wall);
        rods(x * (r + 4), 15, z * (r + 4), 4.2, 0.33, 4.2, accent);
      }
    }
    for (const k of [-1, 1]) banks(k * (radius - 2), 9, 0, -k);
    if (id === 'memory') for (let i = 0; i < 7; i++) circle(0, 13 + i * 1.3, 0, 22 - i * 2.5, 22 - i * 2.5, 4, accent, Math.PI / 2);
    if (id === 'spin') {
      tube(0, 1.3, 0, 2.4, 2.6, 2.4, 0x2f3037);
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4;
        solid(Math.sin(a) * 1.16, 1.52, Math.cos(a) * 1.16, 0.26, 1.6, 0.17, 0x56515b, 0, a);
        strip(Math.sin(a) * 1.26, 1.54, Math.cos(a) * 1.26, 0.06, 1.35, 0.05, accent, 0, a);
      }
      for (const y of [0.22, 0.72, 2.38]) tube(0, y, 0, 2.8, 0.22, 2.8, 0x16181e);
      rods(0, 2.36, 0, 2.83, 0.074, 2.83, accent);
      rods(0, 2.57, 0, 2.5, 0.17, 2.5, accent);
      for (let i = 1; i < 5; i++) circle(0, 0.026, 0, i * 4, i * 4, 1, 0xedb668, Math.PI / 2);
    }
    if (id === 'maze') {
      for (let i = -5; i <= 5; i++) {
        solid(i * 4.6, 17, 0, 0.42, 0.66, 52, wall);
        strip(i * 4.6, 16.6, 0, 0.15, 0.18, 51, accent);
        cross(-26, 17, i * 4.6, 52, 0, 0, 0.34);
      }
    }
    if (id === 'tag') for (let i = 0; i < 5; i++) circle(0, 8, -radius + 1.6, 3 + i * 0.35, 3 + i * 0.35, 2, accent);
    if (id === 'strata')
      for (const y of [0, -5, -10])
        for (const k of [-1, 1]) {
          solid(k * 20.8, y - 0.52, 0, 0.6, 1, 42, wall);
          strip(k * 20.8, y, 0, 0.61, 0.12, 42, accent);
        }
  }
  for (const b of m.walls) {
    if (id === 'spin') continue;
    slab(b.x, b.h / 2, b.z, b.w, b.h, b.d, wall);
    strip(b.x, b.h + 0.02, b.z, b.w, 0.06, b.d, accent);
    for (const k of [-1, 1]) {
      solid(b.x + k * (b.w / 2 - 0.19), b.h / 2, b.z, 0.24, b.h + 0.14, b.d + 0.19, 0x1a1c24);
      strip(b.x, b.h * 0.75, b.z + k * (b.d / 2 + 0.025), b.w * 0.8, 0.08, 0.06, accent);
      if (id === 'sweep')
        for (let i = -4; i <= 4; i++) strip(b.x + i * 0.45, 0.45, b.z + k * 0.53, 0.18, 0.66, 0.07, 0xffb855, 0, 0, -0.5);
    }
  }
  if (roof) {
    for (let i = 0; i < 5; i++) {
      const x = (i % 2 ? 1 : -1) * (26 + rand() * 10),
        z = -33 + rand() * 60;
      tube(x, 0, z, 0.55, 48, 0.55, wall);
      for (let k = 0; k < 5; k++) {
        rods(x, 24 - k * 3, z, 0.62, 0.46, 0.62, accent);
        cross(x, 20 - k * 3, z, Math.sign(x) * 7, -15, 0, 0.08);
      }
      bloom(x, 24, z, 6);
      strip(x, 24, z, 0.51, 0.35, 0.51, accent);
    }
  }
  const symbol = [];
  if (id === 'memory') {
    for (let k = 0; k < 4; k++) {
      const tex = paint(128, 128, (c) => {
        c.strokeStyle = '#fff';
        c.lineWidth = 9;
        c.lineCap = 'square';
        const p = new Path2D(
          [
            'M28 28L64 62L100 28M64 62V106',
            'M24 64A40 40 0 1 1 104 64A40 40 0 1 1 24 64M44 64H84',
            'M38 24V104M90 24V104',
            'M20 88L64 30L108 88M48 88H80',
          ][k]
        );
        c.stroke(p);
      });
      symbol.push(pool(new T.PlaneGeometry(), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), 49));
    }
  }
  const spectral = new T.Mesh(
    new T.PlaneGeometry(m.half * 2, m.end - m.front),
    new T.MeshBasicMaterial({ color: 0x419cbf, opacity: 0.35, transparent: true, depthWrite: false })
  );
  spectral.rotation.x = -Math.PI / 2;
  spectral.position.set(0, 0.012, (m.end + m.front) / 2);
  scene.add(spectral);
  const tide = new T.Mesh(
    new T.PlaneGeometry(160, 300),
    new T.MeshPhongMaterial({ color: 0x167387, specular: 0x84ffff, shininess: 9, transparent: true, opacity: 0.85 })
  );
  tide.rotation.x = -Math.PI / 2;
  tide.position.z = -80;
  scene.add(tide);
  tide.visible = tower;
  const cone = new T.Mesh(
    new T.ConeGeometry(6, 19, 28, 1, true),
    new T.MeshBasicMaterial({ color: 0xffe7b6, transparent: true, opacity: 0.125, blending: T.AdditiveBlending, depthWrite: false })
  );
  scene.add(cone);
  cone.visible = id === 'sweep';
  const beacon = new T.Mesh(new T.OctahedronGeometry(0.41), new T.MeshBasicMaterial({ color: 0xffbd51 }));
  const flare = new T.Sprite(new T.SpriteMaterial({ map: glowMap, blending: T.AdditiveBlending, depthWrite: false }));
  flare.scale.setScalar(3.6);
  beacon.add(flare);
  scene.add(beacon);
  const drops = [];
  for (let i = 0; i < 420; i++) {
    const x = rand() * 56 - 28,
      y = rand() * 28,
      z = rand() * 56 - 28;
    drops.push(x, y, z, x + 0.11, y - (roof ? 0.95 : 0.12), z);
  }
  const dustGeo = new T.BufferGeometry();
  dustGeo.setAttribute('position', new T.Float32BufferAttribute(drops, 3));
  const dust = new T.LineSegments(
    dustGeo,
    new T.LineBasicMaterial({ color: sun, transparent: true, opacity: roof ? 0.38 : 0.5, depthWrite: false })
  );
  scene.add(dust);
  const people = cast(scene, count);
  const switches = [],
    variants = new Map();
  scene.traverse((obj) => {
    const original = obj.material;
    if (!obj.isInstancedMesh || original.transparent || !(original.isMeshPhongMaterial || original.isMeshLambertMaterial)) return;
    if (!variants.has(original)) variants.set(original, lightMaterial(scene, key, rim, original));
    switches.push({ obj, original, cheap: variants.get(original) });
  });
  let low = false;
  // Light strips on the horizon are decorative. On the lowest setting collapse
  // those instances, leaving every playable light and hazard intact.
  const fullLights = strip.mesh.instanceMatrix.array.slice(0, distantLights * 16);
  let lightsOn = true;
  let stamp = '',
    last = null;
  function floor(w, ghost) {
    const live = id === 'strata' || roof;
    const state = [live ? w.now >> 6 : 0, w.cue, w.cycle, w.now % 10000 >= 9100, w.glass, ghost].join('/');
    if (state === stamp) return;
    stamp = state;
    tiles.mesh.count = panes.mesh.count = 0;
    for (const p of symbol) p.mesh.count = 0;
    if (id !== 'sweep')
      for (const b of m.tiles) {
        let color = deck,
          y = b.y,
          gap = 0.036;
        if (ghost && tower && b.y > 0) continue;
        if (b.i % 2 === 0 && !long) color = col.set(deck).multiplyScalar(0.89).getHex();
        if (ghost && (id === 'strata' || roof) && b.y < 0) continue;
        if (span && b.w < 10) {
          if (w.glass[b.i] !== -1 || ghost) panes(b.x, -0.1, b.z, b.w, 0.2, b.d, w.glass[b.i] === 1 ? 0x57ffe6 : 0x84b4d6);
          continue;
        }
        if (id === 'memory') {
          const k = signs(b.i, Math.max(0, w.cycle));
          if (w.cue < 0 || w.now % 10000 >= 9100) {
            color = [0xa24735, 0x327984, 0x584785, 0xac823c][k];
            symbol[k](b.x, 0.015, b.z, 3, 3, 1, 0xffeed6, -Math.PI / 2);
          }
        }
        const when = w.fall[b.i];
        if (!ghost && when) {
          const left = when - w.now;
          if (left < -900) continue;
          if (left <= 0) y -= left * left * 0.00004;
          color = left > 0 ? 0xf65322 : 0x472f2d;
        }
        if (!ghost && w.strikes.includes(b.i)) color = 0xff522d;
        if (id === 'strata') gap = 0.11;
        tiles(b.x, y - 0.26, b.z, b.w - gap, 0.52, b.d - gap, color);
      }
    tiles.update();
    panes.update();
    symbol.forEach((p) => p.update());
  }
  function events(f, t, me, ghost, list, visible, win) {
    const w = f.w;
    action.mesh.count = 0;
    spectral.visible = ghost;
    if (win) {
      cone.visible = tide.visible = beacon.visible = false;
      action(0, me.y - 0.15, 0, 4, 0.31, 4, 0xd77a40);
      for (const k of [-1, 1]) {
        action(k * 1.86, me.y + 0.025, 0, 0.055, 0.04, 3.8, 0xffe7b3);
        action(0, me.y + 0.025, k * 1.86, 3.8, 0.04, 0.055, 0xffe7b3);
        for (let j = 0; j < 4; j++)
          action(k * (1.4 + 0.43 * j), me.y + 1, -2 - j * 0.45, 0.075, 4 + 2 * Math.sin(j + t * 1.7), 0.075, 0xffc485);
      }
      action.update();
      return;
    }
    if (id === 'spin')
      for (const k of [0, 1]) {
        const angle = rotor(t, k);
        action(0, 0.4 + k * 0.08, 0, 38, 0.26, 0.26, k ? 0xfe411e : 0xffce55, 0, angle);
        action(0, 0.58 + k * 0.08, 0, 38, 0.065, 0.08, 0xfff7d3, 0, angle);
        for (let j = -18; j <= 18; j += 2)
          action(Math.cos(angle) * j, 0.43 + k * 0.08, -Math.sin(angle) * j, 0.22, 0.37, 0.33, 0x26202a, 0, angle);
      }
    if (id === 'sweep') {
      const i = clamp(Math.round((-me.z - 10) / 36), 0, 4),
        z = -22 - i * 36;
      const color = [0x6affe2, 0xffbd3b, 0xff1712][light(t)];
      bulbs.mesh.count = 0;
      for (let j = 0; j < 5; j++) bulbs(0, 8, -20.73 - j * 36, 2.88, 0.14, 2.88, color, Math.PI / 2);
      bulbs.update();
      cone.position.set(Math.sin(t * 1.6) * 3, 4, z + 9.4);
      cone.rotation.x = -1.12;
      cone.rotation.z = Math.sin(t * 1.6) * 0.32;
      cone.material.color.set(color);
      for (const k of [-1, 1]) action(k * 16, 0.06, -82, 0.35, 0.1, 173, color);
    }
    if (tower) {
      tide.visible = tube.mesh.visible = towerTrim.mesh.visible = !ghost;
    }
    if (tower) tide.position.y = flood(t - (f.me?.tide || 0) / 1000) + 0.06 * Math.sin(t * 3.5);
    if (id === 'maze')
      for (const i of w.keys) {
        const b = m.tiles[i],
          y = 1.55 + 0.15 * Math.sin(t * 3);
        action(b.x, y, b.z, 0.22, 1.05, 0.22, 0xffc743);
        action(b.x + 0.17, y - 0.4, b.z, 0.5, 0.19, 0.2, 0xffc743);
        action(b.x, y + 0.66, b.z, 0.57, 0.57, 0.15, 0xffe68a, 0, 0, 0.785);
        action(b.x, 3.9, b.z, 0.062, 3.65, 0.062, 0xffc743);
      }
    if (id === 'tag')
      for (const [i, p] of list.entries())
        if (p.tagged && visible(p, i)) {
          action(p.x, p.y + 2.33, p.z, 0.32, 0.32, 0.32, 0xff3d15, 0.71, t * 2, 0.75);
          action(p.x, p.y + 3, p.z, 0.06, 0.65, 0.06, 0xff7a3c);
        }
    if (roof)
      for (const i of w.strikes) {
        const b = m.tiles[i],
          warn = w.pulse - w.now;
        if (warn < 450) {
          for (let k = 0; k < 8; k++)
            action(b.x + (k % 2) * 0.2, 2 + k * 2, b.z, 0.13, 2.14, 0.13, 0xf5fdff, 0, 0, k % 2 ? 0.31 : -0.31);
        } else action(b.x, 16.5, b.z, 0.035, 27, 0.035, 0xff9069);
        for (let j = 0; j < 20; j++) {
          const a = (j * TAU) / 20;
          action(b.x + Math.sin(a) * 3.3, 0.1, b.z + Math.cos(a) * 3.3, 0.94, 0.055, 0.12, 0xff7045, 0, a);
        }
      }
    action.update();
    beacon.visible = !!f.me && (ghost || (!long && (id !== 'maze' || me.key || !w.keys.length)));
    if (beacon.visible) {
      const b = f.me.target;
      beacon.position.set(b.x, b.y + 1.19 + 0.16 * Math.sin(t * 3), b.z);
      beacon.rotation.y = t * 2;
      beacon.material.color.set(ghost ? 0x62e9ff : 0xffcf5e);
      flare.material.color.copy(beacon.material.color);
    }
  }
  const focus = v3(0, 0, 0),
    eye = v3(0, 0, 0),
    aim = v3(0, 0, 0);
  const clip = new T.Frustum(),
    matrix = new T.Matrix4(),
    ball = new T.Sphere(v3(0, 0, 0), 1.35);
  function draw(f, list, state, dt, detail) {
    const { yaw, pitch, phase, left, winner, shake, clock } = state,
      win = phase === 'victory' || phase === 'end';
    const me = list[win ? winner : Math.max(0, seat)];
    const time = f.w.now / 1000,
      t = clock / 1000;
    floor(f.w, me.ghost);

    const targetY = me.y + 1.15;
    if (last !== me.warp || win) focus.set(me.x, targetY, me.z);
    else focus.lerp(aim.set(me.x, targetY, me.z), 1 - Math.exp(-dt * 16));
    last = me.warp;
    const flight = phase === 'flight' ? clamp(left / 5000, 0, 1) : 0;
    const aspect = renderer.domElement.clientWidth / renderer.domElement.clientHeight;
    camera.aspect = aspect;
    camera.fov = (aspect > 0.95 ? 56 : 64) + flight * 8;
    camera.updateProjectionMatrix();
    const zoom = (aspect > 0.95 ? 4.6 : 4.15) + pitch * 1.15;
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw);
    let back = zoom;
    // Lift clear of walls close behind the shoulder. Keep the runner in frame
    // even in the narrow aisles or when turning at a corner.
    let lift = 0;
    for (const w of m.walls)
      for (let d = 0.34; d < back; d += 0.27) {
        if (inBox({ x: focus.x + dx * d, z: focus.z + dz * d }, w, 0.24)) {
          if (d < 2.6) {
            lift = Math.max(lift, w.h + 1.7);
            back = Math.max(0.17, d * 0.55);
          } else back = d - 0.35;
          break;
        }
      }
    eye.set(focus.x + dx * back, focus.y + pitch * zoom + lift, focus.z + dz * back);
    aim.set(focus.x - dx * Math.min(back, 2.2), focus.y - 0.08, focus.z - dz * Math.min(back, 2.2));
    if (flight) {
      const a = flight * 1.2,
        ease = flight * flight * (3 - 2 * flight);
      eye.lerp(v3(Math.sin(a) * (long ? 9 : 18), tower ? 21 : 14, Math.cos(a) * 21 - (long ? flight * 53 : 0)), ease);
      aim.lerp(v3(0, tower ? 10 : 0, long ? -flight * 75 : 0), ease);
    }
    if (win) {
      const a = (1 - left / 6300) * 1.2 - 0.6;
      eye.set(me.x + Math.sin(a) * 3.45, me.y + 0.98, me.z + Math.cos(a) * 3.45);
      aim.set(me.x, me.y + 0.84, me.z);
    }
    eye.x += shake * Math.sin(t * 70);
    eye.y += shake * Math.cos(t * 57);
    camera.position.copy(eye);
    camera.lookAt(aim);
    sky.position.copy(eye);
    if (low !== (detail === 0)) {
      low = detail === 0;
      for (const part of switches) part.obj.material = low ? part.cheap : part.original;
    }
    if (lightsOn !== (detail > 0 || roof)) {
      lightsOn = !lightsOn;
      if (lightsOn) strip.mesh.instanceMatrix.array.set(fullLights);
      else strip.mesh.instanceMatrix.array.fill(0, 0, distantLights * 16);
      strip.mesh.instanceMatrix.needsUpdate = true;
    }
    dust.visible = detail > 0 || roof;
    dust.position.set(me.x, me.y - 12 - ((t * (roof ? 10 : 1.2)) % 12), me.z);
    halo.mesh.visible = detail > 0;
    key.intensity = roof && f.w.pulse - f.w.now < 150 ? 5.2 : 2.6;
    camera.updateMatrixWorld();
    clip.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const visible = (p, i) => {
      if (win) return i === winner;
      if (i === seat) return true;
      ball.center.set(p.x, p.y + 0.94, p.z);
      if (!clip.intersectsSphere(ball)) return false;
      const x = p.x - me.x,
        z = p.z - me.z;
      return flight || x * dx + z * dz < -0.22 || Math.abs(x * dz - z * dx) > 0.72 || Math.abs(p.y - me.y) > 2;
    };
    events(f, time, me, me.ghost, list, visible, win);
    people(list, seat, t, dt, win ? winner : -1, (p) => (win ? me.y : ground(p, m, f.w)), visible);
    renderer.render(scene, camera);
  }
  return {
    draw,
    dispose() {
      for (const part of switches) part.obj.material = part.original;
      for (const mat of variants.values()) mat.dispose();
      clean(scene);
    },
  };
}
