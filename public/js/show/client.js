import { hold } from '../keys.js';
import { h, fill, svg, icon, buzz, sfx, hum } from '../ui.js';
import { tag } from '../hall.js';
import { map, body, arenas, tracks, clamp, integrate, STEP, light, covered, marks, flood, dist } from './course.js';

const num = (n) => String(n).padStart(2, '0');
const number = (s) => num(s + 1);
const seconds = (ms) => Math.max(0, Math.ceil(ms / 1000));
const clock = (ms) => Math.floor(seconds(ms) / 60) + ':' + num(seconds(ms) % 60);
const put = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};
export const score = (g, s) => g.total[s] + (g.total[s] === 1 ? ' point' : ' points');
export const badge = (s) => h('span.cl-badge', null, number(s));
export const finale = (v) => h('div.cl-finish', null, h('small', null, 'Cutline  /  Winner'), h('b', null, number(v.g.winner)));
export const title = (v) =>
  h('div.cl-title', null, h('b', null, arenas[v.g.id][0]), h('span', null, 'Round ' + (v.g.index + 1) + ' of ' + v.g.rounds));
export function seats(v, send) {
  return h(
    'div.cl-lobby',
    null,
    h('p', null, v.seats.length + ' of 30 seats taken. The computer fills empty seats.'),
    h(
      'div.cl-members',
      null,
      v.seats.map((s, i) =>
        h(
          'div',
          null,
          badge(i),
          h('span.cut', null, s.name),
          tag(s),
          v.host &&
            i !== v.you &&
            h('button', { 'aria-label': 'Remove ' + s.name, onclick: () => send({ t: 'kick', i }) }, icon('close'))
        )
      )
    )
  );
}
function read(row) {
  const [x, y, z, yaw, warp, bits, points, orbs] = row;
  return {
    x: x / 100,
    y: y / 100,
    z: z / 100,
    yaw: yaw / 100,
    warp,
    ghost: !!(bits & 1),
    tagged: !!(bits & 2),
    grounded: !!(bits & 4),
    push: !!(bits & 8),
    key: !!(bits & 16),
    points,
    orbs,
  };
}

export function mount(ctx, first) {
  const seat = first.you;
  const canvas = h('canvas', { 'aria-label': 'Cutline arena' }),
    joystick = h('div.cl-stick', null, h('i'));
  const jump = h(
    'button.cl-jump',
    { 'aria-label': 'Jump', 'data-key': 'Space' },
    svg('<path d="M12 19V5m-6 6 6-6 6 6M5 21h14"/>', '0 0 24 24'),
    h('span', null, 'Jump')
  );
  const shove = h('button.cl-push', { 'aria-label': 'Shove', 'data-key': 'E' }, icon('hand'), h('span', null, 'Shove'));
  const controls = h('div.cl-controls', null, joystick, jump, shove);
  const time = h('strong'),
    line = h('span'),
    rank = h('span'),
    tally = h('div.cl-tally'),
    cue = h('div.cl-cue'),
    pointer = h('i.cl-pointer');
  const hud = h(
    'div.cl-hud',
    null,
    h('div.cl-status', null, line, time, rank),
    h('div.cl-track', null, h('i')),
    cue,
    pointer,
    tally
  );
  const overlay = h('div.cl-overlay'),
    hit = h('div.cl-hit'),
    loading = h('div.cl-load', null, 'Preparing the arena');
  const root = h('div.cl-stage', null, canvas, h('div.cl-lens'), hit, hud, controls, overlay, loading);
  ctx.root.append(root);
  const state = { yaw: 0, pitch: 0.43, shake: 0, clock: 0 };
  let v = first,
    g = first.g,
    m,
    frame,
    local,
    players = [],
    changes = [],
    since = 0,
    mask = 0,
    stick,
    look;
  let ax = 0,
    az = 0,
    previous = 0,
    dtPool = 0,
    phase = '',
    detail = 2,
    frames = 0,
    cost = 0,
    beat = 0;
  let renderer,
    build,
    set,
    disposed = false;
  const life = new AbortController(),
    opt = { signal: life.signal };
  const now = () => performance.now();
  function vibrate(kind) {
    buzz(kind);
    if (!window.Telegram?.WebApp?.initData || !window.Telegram?.WebApp?.HapticFeedback)
      navigator.vibrate?.(kind === 'heavy' ? 32 : 12);
  }
  const playable = () => phase === 'run' && seat >= 0 && !document.querySelector('#over .sheet');
  let lastPress = -Infinity;
  function transmit() {
    if (!local || phase !== 'run' || !root.isConnected || document.hidden) return;
    const dir = direction();
    ctx.send({ t: 'p', x: +dir.x.toFixed(3), y: +dir.z.toFixed(3), d: mask }, true);
    mask = 0;
  }
  function press(bit) {
    if (!playable() || (bit === 2 && local?.ghost)) return;
    mask |= bit;
    if (bit === 1 && local) local.queue = 0.15;
    vibrate('light');
    if (bit === 2) sfx('match');
    if (now() - lastPress >= 150) {
      lastPress = now();
      transmit();
    }
  }
  function reset() {
    keys.clear();
    ax = az = mask = 0;
    stick = look = null;
    joystick.firstChild.style.transform = '';
  }
  for (const [button, bit] of [
    [jump, 1],
    [shove, 2],
  ])
    button.onpointerdown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      press(bit);
    };
  root.onpointerdown = (e) => {
    if (!playable() || e.button > 0) return;
    root.setPointerCapture(e.pointerId);
    const b = joystick.getBoundingClientRect();
    if (
      !stick &&
      (e.target.closest('.cl-stick') || (e.pointerType !== 'mouse' && e.clientX < b.right + 32 && e.clientY > b.top - 60))
    ) {
      stick = { id: e.pointerId, x: b.x + b.width / 2, y: b.y + b.height / 2 };
      root.onpointermove(e);
    } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  root.onpointermove = (e) => {
    if (e.pointerId === stick?.id) {
      let x = e.clientX - stick.x,
        z = e.clientY - stick.y;
      const d = Math.hypot(x, z),
        r = Math.max(34, d);
      ax = d < 6 ? 0 : x / r;
      az = d < 6 ? 0 : z / r;
      joystick.firstChild.style.transform = 'translate(' + ax * 30 + 'px,' + az * 30 + 'px)';
    }
    if (e.pointerId === look?.id) {
      state.yaw -= (e.clientX - look.x) * 0.007;
      state.pitch = clamp(state.pitch + (e.clientY - look.y) * 0.005, 0.08, 1.35);
      look.x = e.clientX;
      look.y = e.clientY;
    }
  };
  root.onlostpointercapture =
    root.onpointerup =
    root.onpointercancel =
      (e) => {
        if (e.pointerId === stick?.id) {
          ax = az = 0;
          stick = null;
          joystick.firstChild.style.transform = '';
        }
        if (e.pointerId === look?.id) look = null;
      };
  const { keys, off: unhold } = hold(root, playable, (code) => {
    if (!playable()) return false;
    if (code === 'Space') press(1);
    else if (code === 'KeyE' || code === 'KeyF') press(2);
    else return code === 'Enter';
    return true;
  });
  life.signal.addEventListener('abort', unhold);
  // Only a mouse: the stick walks and the right button jumps, also while the stick is held.
  root.addEventListener('contextmenu', (e) => e.preventDefault(), opt);
  root.addEventListener('mousedown', (e) => e.button === 2 && press(1), opt);
  window.addEventListener('blur', reset, opt);
  document.addEventListener('visibilitychange', reset, opt);
  function direction() {
    const down = (k) => Number(keys.has(k));
    const x = ax + down('r') - down('l'),
      z = az + down('d') - down('u');
    const d = Math.max(1, Math.hypot(x, z)),
      s = Math.sin(state.yaw),
      c = Math.cos(state.yaw);
    return playable() ? { x: (x * c + z * s) / d, z: (z * c - x * s) / d } : { x: 0, z: 0 };
  }
  // Input cadence is independent of GPU stalls. The room also expires a stale
  // direction after 320 ms, including when the webview goes into the background.
  const pump = setInterval(transmit, 66);
  function resize() {
    if (!renderer || !root.clientHeight) return;
    const w = root.clientWidth,
      h = root.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, [0.79, 1.12, 1.75][detail], Math.sqrt(1450000 / (w * h))));
    renderer.setSize(w, h, false);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(root);
  function construct() {
    if (!renderer) return;
    set?.dispose();
    set = build(renderer, g.id, v.seats.length, seat);
  }
  function snap(f) {
    if (!f?.w || f.index !== g.index || f.phase !== phase) return;
    const t = now(),
      data = f.p.map(read);
    if (seat >= 0) {
      const p = data[seat],
        old = frame?.me;
      if (!local || p.warp !== local.warp || dist(local, p) > 2.45 || Math.abs(local.y - p.y) > 2) {
        local = { ...body(p), ...p, ...f.me };
        if (old && f.me.hit && old.hit !== f.me.hit) {
          state.shake = 0.14;
          vibrate('heavy');
          sfx(g.id === 'span' ? 'glass' : 'hit');
          hit.animate([{ opacity: 0.78 }, { opacity: 0 }], 420);
        }
      } else {
        const diff = dist(local, p);
        if (diff > 0.28) {
          const k = diff > 1 ? 0.48 : 0.19;
          local.x += (p.x - local.x) * k;
          local.z += (p.z - local.z) * k;
        }
        if (Math.abs(local.y - p.y) > 0.55 || (p.grounded && !local.grounded && local.vy < 0 && local.y < p.y)) {
          local.y = p.y;
          local.vy = f.me.vy;
          local.grounded = p.grounded;
          local.grace = f.me.grace;
        }
        if (Math.abs(f.me.dx) + Math.abs(f.me.dz) > Math.abs(local.dx) + Math.abs(local.dz) + 1) {
          local.dx = f.me.dx;
          local.dz = f.me.dz;
          state.shake = 0.1;
        }
        local.ghost = p.ghost;
      }
      if (frame && (p.orbs > frame.p[seat][7] || (p.key && !(frame.p[seat][5] & 16)))) {
        sfx('key');
        vibrate('light');
      }
    }
    changes.push({ t, data });
    if (changes.length > 7) changes.shift();
    if (!players.length) players = data.map((p) => ({ ...p, speed: 0, land: 0 }));
    frame = f;
    since = t;
  }
  function render(next) {
    const fresh = !m || g.index !== next.g.index;
    v = next;
    g = next.g;
    if (fresh) {
      m = map(g.id);
      local = frame = null;
      players = [];
      changes = [];
      state.yaw = g.id === 'maze' ? -Math.PI / 2 : 0;
      state.pitch = { span: 0.65, climb: 0.34, memory: 0.72, spin: 0.68, maze: 0.56 }[g.id] ?? 0.46;
      construct();
    }
    const changed = phase !== g.phase || fresh;
    phase = g.phase;
    snap(g.frame);
    if (!changed) return;
    reset();
    beat = 0;
    if (phase !== 'run') hum(0);
    root.dataset.phase = phase;
    controls.hidden = seat < 0 || phase !== 'run';
    hud.hidden = phase !== 'run';
    fill(overlay);
    if (phase === 'flight') {
      sfx('night');
      fill(
        overlay,
        h(
          'div.cl-intro',
          null,
          h('small', null, 'Cutline   /   Round ' + number(g.index) + ' of ' + num(g.rounds)),
          h('h1', null, arenas[g.id][0]),
          h('p', null, seat >= 0 && !g.alive[seat] ? 'Ghost run. Follow the pointer to blue flares.' : arenas[g.id][1])
        )
      );
    } else if (phase === 'count') {
      fill(
        overlay,
        h('div.cl-count'),
        h(
          'p',
          null,
          seat < 0
            ? 'Watching'
            : 'Runner ' +
                number(seat) +
                '  /  ' +
                (matchMedia('(pointer:fine)').matches ? 'WASD · Space · E' : 'Drag to look around')
        )
      );
    } else if (phase === 'run') {
      sfx('roam');
      vibrate('light');
    } else if (phase === 'board') {
      const board = g.board,
        still = g.alive.filter(Boolean).length;
      sfx(g.alive[seat] ? 'item' : 'out');
      const status =
        seat < 0
          ? 'Round results'
          : v.opts.points
            ? 'Round complete'
            : g.winner != null
              ? 'Final cut'
              : board.revive === seat
                ? 'You are back'
                : g.alive[seat]
                  ? 'You qualified'
                  : 'Ghost run';
      fill(
        overlay,
        h(
          'div.cl-results',
          null,
          h('small', null, 'Round ' + number(g.index) + '  /  ' + arenas[g.id][0]),
          h('h1', null, status),
          h(
            'p',
            null,
            v.opts.points
              ? g.winner != null
                ? 'Final totals'
                : 'Total points · All runners continue'
              : still + ' in contention' + (board.revive >= 0 ? ' · Runner ' + number(board.revive) + ' returns' : '')
          ),
          h(
            'div.cl-grid',
            null,
            board.order.map((s) =>
              h(
                'div',
                { cls: (g.alive[s] ? 'in ' : '') + (s === seat ? 'mine ' : '') + (s === board.revive ? 'back' : '') },
                h('b', null, number(s)),
                h('span', null, v.opts.points ? g.total[s] : board.scores[s])
              )
            )
          ),
          h('p', null, seat < 0 ? 'Results by runner number' : 'You · ' + number(seat) + '   /   ' + score(g, seat))
        )
      );
    } else if (phase === 'victory') {
      sfx('bell');
      vibrate('heavy');
      fill(
        overlay,
        h(
          'div.cl-victor',
          null,
          h('small', null, 'Cutline  /  Winner'),
          h('h1', null, 'Runner ' + number(g.winner)),
          h('p.cut', null, g.winner === seat ? 'You won the show' : v.seats[g.winner].name + ' · ' + score(g, g.winner))
        )
      );
    }
  }
  function updateHud(left, t) {
    if (phase === 'count') {
      const sec = seconds(left);
      if (sec !== beat) {
        beat = sec;
        put(overlay.firstChild, String(sec || 1));
        sfx('tick');
      }
    }
    if (phase !== 'run') return;
    const p = players[seat],
      w = frame.w,
      ms = w.now,
      ghost = p?.ghost;
    let text = arenas[g.id][1],
      warn = false,
      target = frame.me?.target;
    put(time, clock(left));
    put(
      line,
      seat < 0
        ? 'Watching'
        : ghost
          ? 'Ghost ' + number(seat)
          : 'No. ' +
            number(seat) +
            '   /   ' +
            frame.rank +
            ([11, 12, 13].includes(frame.rank) ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[frame.rank % 10] || 'th')
    );
    put(rank, v.opts.points ? 'No cuts' : frame.cut + ' ' + (frame.cut === 1 ? 'place' : 'places') + ' left');
    hud.querySelector('.cl-track i').style.transform = 'scaleX(' + left / g.duration + ')';
    if (seat < 0) {
      put(cue, text);
      return;
    }
    const remaining = seconds(w.pulse - ms);
    if (ghost)
      text = v.opts.single || g.id === 'roof' ? 'Ghost run · Collect blue flares' : 'Collect the most blue flares to return';
    else if (g.id === 'sweep') {
      const state = light(ms / 1000);
      warn = state === 2 && !covered(p, m);
      text = covered(p, m) ? 'In cover' : ['Run to the gates', 'Stop now', 'Freeze'][state];
    } else if (g.id === 'span') text = 'Cross the glass · Lit panes hold';
    else if (g.id === 'climb')
      text = 'Jump up · Water ' + Math.max(0, p.y - flood((ms - frame.me.tide) / 1000)).toFixed(1) + ' m below';
    else if (g.id === 'memory')
      text =
        w.cue < 0
          ? 'Remember the signs · ' + seconds(5000 - (ms % 10000))
          : ms % 10000 >= 9100
            ? 'Safe on ' + marks[w.cue]
            : 'Find ' + marks[w.cue] + ' · ' + seconds(9100 - (ms % 10000));
    else if (g.id === 'maze') {
      text =
        (p.key ? 'Key secured' : w.keys.length + (w.keys.length === 1 ? ' key left' : ' keys left')) + ' · ' + remaining + ' s';
      if (!p.key && w.keys.length) target = w.keys.map((i) => m.tiles[i]).sort((a, b) => dist(p, a) - dist(p, b))[0];
    } else if (g.id === 'tag') {
      warn = p.tagged;
      text = (p.tagged ? 'Marked · Touch a runner' : 'Avoid marked runners') + ' · ' + remaining + ' s';
    } else if (g.id === 'roof') {
      warn = w.strikes.some((i) => dist(p, m.tiles[i]) < 3.3);
      text = warn ? 'Move out of the strike' : 'Avoid red tiles · ' + remaining + ' s';
    } else if (g.id === 'spin') text = 'Jump the arms · Take amber flares';
    else if (g.id === 'strata') text = 'Keep moving · Deck ' + clamp(1 + Math.round(-p.y / 5), 1, 3) + ' of 3';
    if (frame.me.hit && ms - frame.me.hit < 1450) {
      text = frame.me.reason + (ghost ? ' · Ghost run' : ' · Reset');
      warn = true;
    }
    cue.classList.toggle('alert', warn);
    put(cue, text);
    shove.disabled = ghost || frame.me.cool > ms;
    put(shove.lastChild, ghost ? 'Ghost' : shove.disabled ? ((frame.me.cool - ms) / 1000).toFixed(1) : 'Shove');
    pointer.hidden = !ghost && tracks.includes(g.id);
    if (!pointer.hidden) pointer.style.transform = 'rotate(' + (Math.atan2(target.x - p.x, p.z - target.z) + state.yaw) + 'rad)';
    put(
      tally,
      ghost
        ? p.orbs + (p.orbs === 1 ? ' flare' : ' flares')
        : p.points +
            (p.points === 1 ? ' pt  /  ' : ' pts  /  ') +
            (tracks.includes(g.id)
              ? 'Lap ' + (frame.me.laps + 1)
              : frame.me.faults + (frame.me.faults === 1 ? ' fault' : ' faults'))
    );
    if (t > beat + 480) {
      hum(warn ? 0.58 : 0.17);
      beat = t;
    }
  }
  function draw(t) {
    if (!root.isConnected) {
      dispose();
      return;
    }
    requestAnimationFrame(draw);
    if (!set || !frame || document.hidden || phase === 'end') return;
    const gap = t - previous,
      dt = clamp(gap / 1000, 0, 0.1);
    previous = t;
    if (gap > 0) {
      cost += Math.min(gap, 300);
      frames++;
    }
    if (gap > 90 && frames >= 12 && detail > 0) {
      detail--;
      frames = cost = 0;
      resize();
    }
    if (frames >= 42) {
      if (cost / frames > 23 && detail > 0) {
        detail--;
        resize();
      } else if (cost / frames < 17.6 && detail < 2) {
        detail++;
        resize();
      }
      frames = cost = 0;
    }
    const left = Math.max(0, frame.left - clamp(t - since, 0, 250)),
      dir = direction();
    if (phase === 'run' && local) {
      dtPool += dt;
      while (dtPool >= STEP) {
        integrate(local, dir, m, frame.w);
        dtPool -= STEP;
      }
    }
    const when = t - 95;
    while (changes.length > 2 && changes[1].t <= when) changes.shift();
    const a = changes[0],
      b = changes[1] || a,
      k = clamp((when - a.t) / Math.max(1, b.t - a.t), 0, 1);
    for (const [i, p] of players.entries()) {
      const q = a.data[i],
        r = b.data[i],
        at = i === seat && local ? local : r;
      const x = p.x,
        z = p.z,
        ground = p.grounded;
      const blend = i === seat || q.warp !== r.warp ? 1 : k;
      Object.assign(p, r);
      for (const axis of ['x', 'y', 'z']) p[axis] = q[axis] + (at[axis] - q[axis]) * blend;
      p.yaw = at.yaw;
      p.grounded = at.grounded;
      p.land = Math.max(0, p.land - dt * 5);
      p.speed = Math.min(7, Math.hypot(p.x - x, p.z - z) / Math.max(0.01, dt));
      if (!ground && p.grounded) {
        p.land = 1;
        if (i === seat) {
          sfx('foot');
          vibrate('light');
          state.shake = 0.056;
        }
      }
      if (phase === 'victory' || phase === 'end') {
        p.yaw = 0;
        p.grounded = true;
        p.x = i === g.winner ? 0 : 100;
        p.z = 0;
        p.y = g.id === 'roof' ? 0 : 5;
        p.ghost = false;
        p.tagged = false;
      }
    }
    state.shake *= Math.exp(-12 * dt);
    Object.assign(state, { clock: t, phase, left, winner: g.winner });
    updateHud(left, t);
    set.draw(frame, players, state, dt, detail);
    if (loading.isConnected) loading.remove();
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    clearInterval(pump);
    observer.disconnect();
    life.abort();
    hum(0);
    set?.dispose();
    renderer?.dispose();
  }
  Promise.all([import('../vendor/three.module.min.js'), import('./stage.js'), document.fonts.load('900 70px Shoulders')])
    .then(([T, module]) => {
      if (disposed) return;
      renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
      build = module.stage;
      resize();
      construct();
    })
    .catch((err) => {
      console.error(err);
      put(loading, 'Could not open the arena. Check WebGL 2 and reopen the table.');
    });
  requestAnimationFrame(draw);
  return { live: true, render, snap };
}
