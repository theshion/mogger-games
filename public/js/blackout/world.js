import * as T from '../vendor/three.module.min.js';
import { cast } from '../show/cast.js';
import { park, house, avenue, sky, dice, sparks, painted } from './scenery.js';
import { ringAngle, clamp, near, POWER, hazardFront } from './street.js';

function release(group) {
  const dispose = new Set();
  group.traverse((o) => {
    if (o.isInstancedMesh) dispose.add(o);
    if (o.geometry) dispose.add(o.geometry);
    if (o.material) {
      dispose.add(o.material);
      if (o.material.map) dispose.add(o.material.map);
    }
  });
  for (const item of dispose) item.dispose();
  group.removeFromParent();
}
function warnings(scene) {
  const ribbon = painted(128, 128, (c, w, h) => {
    c.fillStyle = '#f41b2844';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ff271d';
    c.fillRect(0, 0, 4, h);
    c.fillRect(124, 0, 4, h);
    c.strokeStyle = '#ff4738a1';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(0, 68);
    c.lineTo(64, 29);
    c.lineTo(128, 68);
    c.stroke();
  });
  ribbon.wrapT = T.RepeatWrapping;
  ribbon.repeat.y = 13;
  const band = new T.Mesh(
    new T.PlaneGeometry(2.9, 42),
    new T.MeshBasicMaterial({ map: ribbon, transparent: true, depthWrite: false, blending: T.AdditiveBlending })
  );
  band.rotation.x = -Math.PI / 2;
  scene.add(band);
  return band;
}
export function world(canvas, n) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: 'high-performance' });
  const camera = new T.PerspectiveCamera(58, 1, 0.08, 87),
    scene = new T.Scene(),
    sun = new T.DirectionalLight(),
    skyLight = new T.HemisphereLight(),
    torch = new T.PointLight(0xffeed7, 10, 9);
  const castFrame = cast(scene, n + 1);
  scene.add(sun, skyLight, torch);
  const warning = warnings(scene),
    day = sky(true, 0),
    parkSet = new T.Group(),
    bottle = park(parkSet);
  scene.add(parkSet);
  const v = new T.Vector3(),
    view = new T.Vector3(),
    target = new T.Vector3();
  let nightSet, nightSky, drive, street, door, dark, closed, open, chunks, stars, pursuer, streak;
  let current = -1,
    w = 0,
    h = 0,
    quality = Math.min(1.5, devicePixelRatio || 1),
    slow = 0,
    fast = 0,
    prev = '',
    follow = 0,
    oldY = 0,
    camX = 0;
  function build(g) {
    if (current === g.round) return;
    if (nightSet) release(nightSet);
    nightSky?.dispose();
    nightSky = sky(false, g.round);
    current = g.round;
    nightSet = new T.Group();
    scene.add(nightSet);
    drive = new T.Group();
    street = new T.Group();
    closed = new T.Group();
    dark = new T.Group();
    nightSet.add(drive, street);
    drive.add(closed, dark);
    door = house(closed, dice(44 + g.round), false);
    open = house(dark, dice(44 + g.round), true);
    open.hinge.rotation.y = -1.9;
    chunks = avenue(street, g.road, g.round);
    stars = sparks(nightSet, g.road.lights.length);
    pursuer = new T.Group();
    street.add(pursuer);
    const lens = new T.Mesh(new T.SphereGeometry(0.137, 8, 6), new T.MeshBasicMaterial({ color: 0xffdf92 }));
    lens.position.set(0, 1.37, 0);
    streak = new T.Mesh(
      new T.ConeGeometry(2.26, 10, 16, 1, true),
      new T.MeshBasicMaterial({
        color: 0xff7b2a,
        transparent: true,
        opacity: 0.07,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
      })
    );
    streak.rotation.x = Math.PI / 2 - 0.077;
    streak.position.set(0, 0.98, -5);
    pursuer.add(lens, streak);
  }
  function size(dt) {
    if (dt > 1 / 39) {
      slow++;
      fast = 0;
    } else if (dt < 1 / 54) {
      fast++;
      slow = Math.max(0, slow - 1);
    }
    if (slow > 13 && quality > 0.67) {
      quality = Math.max(0.67, quality * 0.81);
      slow = 0;
      w = 0;
    }
    if (fast > 300 && quality < 1.35) {
      quality = Math.min(quality * 1.11, 1.4, devicePixelRatio || 1);
      fast = 0;
      w = 0;
    }
    if (w === canvas.clientWidth && h === canvas.clientHeight) return;
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const scale = Math.min(quality, Math.sqrt(1050000 / (w * h || 1)));
    renderer.setSize(Math.max(1, w * scale), Math.max(1, h * scale), false);
    camera.aspect = w / (h || 1);
  }
  function render({ g, m, people, clock, dt, t, seat, look, shake, labels }) {
    size(dt);
    const play = seat < 0 ? Math.max(m.chosen, 0) : seat;
    const p = people[play],
      phase = m.phase,
      daytime = phase === 'circle' || phase === 'spin',
      trip = phase === 'trip',
      yard = trip || phase === 'yard',
      race = !daytime && !yard;
    if (!p || !w || !h) return;
    if (current !== g.round) build(g);
    const reset = prev !== phase;
    if (reset) {
      prev = phase;
      scene.fog = new T.FogExp2(
        daytime ? 0xffdfae : [0x385475, 0x38656d, 0x65405c, 0x282f61, 0x855062][g.round],
        daytime ? 0.024 : yard ? 0.036 : 0.021
      );
      skyLight.color.set(daytime ? 0xfff8eb : 0xb0d2ff);
      skyLight.groundColor.set(daytime ? 0x996442 : 0x544054);
      skyLight.intensity = daytime ? 1.83 : 1.52;
      sun.color.set(daytime ? 0xffebb2 : 0xb5d0ff);
      sun.intensity = daytime ? 2.09 : 1.1;
      sun.position.set(8, 9, daytime ? 4 : 3);
      scene.background = daytime ? day : nightSky;
      parkSet.visible = daytime;
      nightSet.visible = !daytime;
      drive.visible = yard;
      street.visible = race;
      closed.visible = !trip;
      dark.visible = trip;
      camX = p.x;
      follow = 0;
      oldY = 0;
    }
    const blend = 1 - Math.exp(-dt * 11),
      portrait = Math.max(0.44, Math.min(0.9, camera.aspect));
    const angle = ringAngle(m.chosen, n),
      reveal = phase === 'spin' && clock > 3.12;
    warning.visible = race && !!m.flash;
    let hunter;
    if (daytime) {
      const k = phase === 'spin' ? clamp(clock / 3.12, 0, 1) : 0;
      bottle.rotation.y = phase === 'spin' ? (Math.PI * 10 + angle) * (1 - (1 - k) ** 2.1) : 0;
      bottle.scale.setScalar(1.14 + Math.sin(k * Math.PI) * 0.19);
      const close = reveal ? clamp((clock - 3.12) * 1.83, 0, 1) : 0;
      const reach = Math.max(1.11, 0.759 / portrait);
      view.set(Math.sin(t * 0.34) * 0.33, 5.86 * reach, 5.78 * reach);
      target.set(0, 0.42, 0);
      if (close) {
        const face = people[m.chosen];
        view.lerp(v.set(-face.x * 0.85, 2.47, -face.z * 0.85), close);
        target.lerp(v.set(face.x, 0.94, face.z), close);
      }
      camera.fov = 56;
      torch.intensity = 0;
    } else if (yard) {
      const q = people[m.chosen],
        dist = Math.hypot(q.x, q.z - POWER.z);
      door.hinge.rotation.y = -1.88 * clamp(2.7 - dist, 0, 1);
      const zoom = trip ? clamp(clock * 2.75, 0, 1) : 0;
      const cut = trip ? clamp((clock - 0.78) * 1.9, 0, 1) : 0;
      if (trip) {
        open.front.rotation.y = -1.85 * clamp((clock - 0.86) * 3, 0, 1);
        open.lever.position.y = 1.66 - 0.45 * clamp((clock - 0.34) * 6, 0, 1);
      }
      camX += (p.x - camX) * blend;
      const r = Math.max(1, 0.62 / portrait);
      view.set(camX * 0.84 - 1.02 * clamp((p.z - 2) * 0.45, 0, 1), 2.84, p.z - 4.39 * r);
      target.set(camX * 0.78, 1.06, p.z + 2.71);
      view.lerp(v.set(-0.96, 1.63, 3.68), zoom);
      target.lerp(v.set(0.1, 1.37, 5.65), zoom);
      if (cut) {
        view.lerp(v.set(0.26, 1.63, 0.99), cut);
        target.lerp(v.set(2.42, 1.2, 4.98), cut);
        if (clock > 1.08)
          hunter = { x: 2.43, y: 0, z: 5.64 - (clock - 1.08) * 1.83, yaw: 0.32, speed: 3.7, tagged: true, grounded: true };
      }
      camera.fov = 60;
      torch.position.set(camX, 2.1, p.z - 0.69);
      torch.intensity = trip ? 2.1 : 11.2;
      if (trip) {
        torch.position.set(-0.52 + cut * 2.41, 1.8, 4.25 - cut * 1.1);
        torch.intensity = 2.1 + cut * 9;
        torch.color.set(0xff9b69);
      } else torch.color.set(0xffeed7);
      stars(t, { charge: trip || seat === m.chosen || p.charge }, null);
    } else {
      const stop = g.road.length - 3;
      const line = Math.min(stop, hazardFront(clock, g.hard));
      const victim = people.filter((o) => !o.place && !o.caught).sort((a, b) => b.z - a.z)[0] || p;
      hunter = { x: victim.x, y: 0, z: -line, yaw: 0, speed: line >= stop ? 0 : 8.72, tagged: true, grounded: true };
      pursuer.position.set(hunter.x + 0.28, 0, hunter.z - 0.57);
      for (const c of chunks) {
        const offset = p.z - c.center;
        c.zone.visible = offset < (look ? 15 : 69) && offset > -(look ? 124 : 69);
      }
      streak.visible = follow > 0.46 || hunter.z - p.z < 6;
      const backwards = look || p.place || phase === 'board';
      follow += ((backwards ? 1 : 0) - follow) * Math.min(1, dt * 17);
      const turn = follow * Math.PI;
      camX += (p.x - camX) * blend;
      oldY += (p.y * 0.33 - oldY) * blend;
      const d = clamp(4.47 + 0.68 * (0.66 / portrait - 1), 4.25, 5.04);
      view.set(
        camX * 0.87 + Math.sin(turn) * d,
        2.61 + oldY + Math.sin(turn) * 0.7 - 0.085 * (p.land || 0),
        p.z + Math.cos(turn) * d
      );
      target.set(camX * 0.75, 1.05 + oldY, p.z - Math.cos(turn) * 3.35);
      camera.fov = 64 + (p.dash ? 6 : 0);
      torch.color.set(0xffeed7);
      torch.position.set(p.x, 2.92, p.z + 1.6);
      torch.intensity = 12;
      if (m.flash) {
        warning.position.set(m.flash[0] / 100, 0.028, p.z - 14);
        warning.material.opacity = 0.7 + 0.27 * Math.sin(20 * t);
      }
      stars(t, p, g.road);
    }
    camera.position.copy(view);
    if (shake > 0.001) {
      camera.position.x += shake * Math.sin(t * 128);
      camera.position.y += shake * Math.sin(t * 168);
    }
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const onScreen = (q, i) => {
      if (trip && clock > 0.25) return i === n;
      if (yard && i !== play && Math.abs(q.x - p.x) < 1.26 && q.z < p.z - 1.04) return false;
      if (i === play && !reveal) return true;
      if (reveal && i !== m.chosen && clock > 3.38) return false;
      if (i === n && follow < 0.8 && q.z > p.z + 1.36) return false;
      if (race && i !== n) {
        if (Math.abs(q.x - p.x) < 0.54 && Math.abs(q.z - p.z) < 2.16) return false;
        if (q.z > p.z + 1.5 && follow < 0.2) return false;
        if (people.some((a, j) => j < i && j !== play && Math.hypot(a.x - q.x, a.z - q.z) < 0.48)) return false;
      }
      if (camera.position.distanceToSquared(v.set(q.x, q.y + 1.57, q.z)) < 3) return false;
      return !race || Math.abs(q.z - p.z) < 43;
    };
    castFrame(
      hunter ? [...people, hunter] : people,
      seat,
      t,
      dt,
      phase === 'board' ? g.winner : p.place ? play : -1,
      () => 0,
      onScreen
    );
    const placed = [];
    for (let i = 0; i < labels.length; i++) {
      const tag = labels[i],
        q = people[i];
      let yes = !reveal && !(i === seat && yard) && onScreen(q, i) && !(race && (i === play || Math.abs(q.z - p.z) > 15)) && !trip;
      if (yes) {
        v.set(q.x, q.y + 2.02, q.z).project(camera);
        yes =
          v.z < 1 &&
          Math.abs(v.x) < 0.92 &&
          v.y < 0.67 &&
          v.y > -0.51 &&
          !placed.some(([x, y]) => Math.abs(x - v.x) * w < 53 && Math.abs(y - v.y) * h < 38);
        if (yes) placed.push([v.x, v.y]);
      }
      tag.hidden = !yes;
      if (yes)
        tag.style.transform =
          'translate(-50%,-100%) translate(' + Math.round((v.x + 1) * w * 0.5) + 'px,' + Math.round((1 - v.y) * h * 0.5) + 'px)';
    }
    renderer.render(scene, camera);
  }
  function dispose() {
    release(scene);
    day.dispose();
    nightSky?.dispose();
    renderer.dispose();
  }
  return { render, dispose };
}
