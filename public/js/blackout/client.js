import { h, fill, svg, buzz, icon, sfx, tone } from '../ui.js';
import {
  STEP,
  JUMP,
  ACTION,
  DASH,
  COOLDOWN,
  pad,
  clamp,
  atBox,
  STREETS,
  runStep,
  yardStep,
  laneHit,
  hazardFront,
} from './street.js';

export const title = (v) =>
  h(
    'div.br-title',
    null,
    h('b', null, STREETS[v.g.round]),
    h('small', null, v.you < 0 ? 'Watching' : 'Night ' + (v.g.round + 1) + ' of ' + v.g.rounds)
  );
export const badge = (s) => h('span.br-badge', null, pad(s + 1));
export function seats(v, send) {
  return h(
    'section.br-party',
    null,
    h('p', null, v.seats.length + ' of 8 seats taken. The computer fills empty seats.'),
    h(
      'div',
      null,
      v.seats.map((s, i) =>
        h(
          'div',
          null,
          badge(i),
          h('span.cut', null, s.name),
          v.host &&
            i !== v.you &&
            h('button', { 'aria-label': 'Remove ' + s.name, onclick: () => send({ t: 'kick', i }) }, icon('close'))
        )
      )
    )
  );
}
export const score = (g, s) => g.total[s] + ' points · Escapes ' + g.escapes[s] + '/' + g.rounds;
export const finale = (v) =>
  h('div.br-finale', null, h('small', null, 'Blackout Run  /  Winner'), h('b', null, pad(v.g.winner + 1)));
const pen = (d) => svg('<path d="' + d + '" />', '0 0 24 24');
const put = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};
const axis = (n) => Math.round(n * 1000) / 1000;
function read([x, y, z, yaw, speed, hits, injury, caught, loot, charge, place, stun, dash]) {
  return {
    x: x / 100,
    y: y / 100,
    z: z / 100,
    yaw: yaw / 100,
    speed: speed / 100,
    grounded: y <= 0,
    hits,
    injury,
    caught,
    loot,
    charge,
    place,
    stun: stun / 100,
    dash: dash / 100,
    pick: 0,
  };
}
function board(g, v) {
  const last = g.round === g.rounds - 1;
  return h(
    'section.br-card',
    null,
    h('small', null, last ? 'Final scores' : 'Night ' + (g.round + 1) + ' of ' + g.rounds),
    h('h2', null, last ? 'Best getaway' : STREETS[g.round]),
    h(
      'div.br-row.br-legend',
      null,
      h('span', null, 'Rank'),
      h('span', null, 'Runner'),
      h('span', null, 'Tonight'),
      h('span', null, 'Total')
    ),
    g.ranks.map((s, i) =>
      h(
        'div.br-row',
        { cls: s === v.you ? 'br-mine' : '' },
        h('span', null, pad(i + 1)),
        h('b.cut', null, v.seats[s].name),
        h('span', null, '+' + g.scores[s]),
        h('b', null, g.total[s])
      )
    ),
    h('p', null, last ? 'Winner · ' + v.seats[g.winner].name : 'Next stop · ' + STREETS[g.round + 1])
  );
}
export function mount(ctx, first) {
  let canvas = h('canvas', { 'aria-label': 'Blackout Run street' });
  const seat = first.you,
    n = first.seats.length;
  const labels = first.seats.map((s, i) => h('span.br-tag', { cls: i === seat ? 'br-own' : '' }, i === seat ? 'You' : pad(i + 1)));
  const stick = h('div.br-stick', null, h('i')),
    jump = h('button.br-jump', { 'aria-label': 'Jump' }, pen('M12 19V4M5 11l7-7 7 7M4 21h16'), h('span', null, 'Jump'));
  const power = h('span', null, 'Dash'),
    dash = h('button.br-dash', { 'aria-label': 'Dash' }, pen('M5 5l7 7-7 7m8-14 7 7-7 7'), power);
  const behind = h(
    'button.br-behind',
    { 'aria-label': 'Look back' },
    pen('M2 12q10-14 20 0-10 14-20 0M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0'),
    h('span', null, 'Look back')
  );
  const use = h('button.br-use'),
    action = h('div.br-actions', null, stick, jump, dash, behind, use);
  const timer = h('b'),
    left = h('span'),
    right = h('span'),
    meter = h('div.br-meter', null, h('i'));
  const message = h('div.br-copy', null, h('strong'), h('p')),
    banner = h('div.br-status', null, h('div', null, left, timer, right), meter);
  const feedback = h('div.br-feedback'),
    hit = h('div.br-flare'),
    summary = h('div.br-summary'),
    load = h('div.br-load', null, 'Opening the street');
  const root = h('div.br-stage', null, canvas, h('div.br-frame'), hit, labels, banner, message, feedback, action, summary, load);
  ctx.root.append(root);
  let v = first,
    g = v.g,
    m,
    people = [],
    local,
    history = [],
    renderer,
    stamp = 0,
    tick = 0,
    bank = 0,
    shake = 0,
    noticeEnd = 0;
  let stickId,
    look = false,
    start,
    ax = 0,
    ay = 0,
    mask = 0,
    press = 0,
    lastSend = -100,
    footAt = 0,
    lastClock = 0;
  const keys = new Set(),
    events = new AbortController();
  const listen = (el, type, f) => el.addEventListener(type, f, { signal: events.signal });
  const axisKeys = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0);
  const controls = () => ({
    x: axis(clamp(ax + axisKeys('KeyD', 'ArrowRight') - axisKeys('KeyA', 'ArrowLeft'), -1, 1)),
    y: axis(clamp(ay + axisKeys('KeyW', 'ArrowUp') - axisKeys('KeyS', 'ArrowDown'), -1, 1)),
  });
  const hint = (a, b = '') => {
    put(message.firstChild, a);
    put(message.lastChild, b);
    message.hidden = !a;
  };
  function notify(text, sec = 0.95, red = false) {
    put(feedback, text);
    feedback.classList.toggle('br-danger', red);
    noticeEnd = performance.now() + sec * 1000;
  }
  function ring(d) {
    if (!root.isConnected || seat < 0) return;
    if (m.phase === 'circle') d = ACTION;
    else if (m.phase === 'yard') {
      if (seat !== m.chosen || d !== ACTION) return;
      if (!local || !atBox(local)) {
        notify('Move to the switch');
        return;
      }
    } else if (m.phase !== 'run' || d === ACTION || local?.place) return;
    mask |= d;
    press |= d;
    if (d === JUMP && local?.grounded) {
      buzz('tick');
      sfx('rub');
    }
    if (d === DASH && !local?.cool) {
      buzz('light');
      tone(126, 0, 0.24, 0.06, 'triangle', 620);
    }
    send(performance.now());
  }
  function send(now) {
    if (!root.isConnected || seat < 0 || !m || document.hidden || now - lastSend < 53) return;
    if (m.phase !== 'yard' && m.phase !== 'run' && !mask) return;
    ctx.send({ t: 'p', ...controls(), d: mask }, true);
    mask = 0;
    lastSend = now;
  }
  function reset() {
    keys.clear();
    look = false;
    stickId = undefined;
    ax = ay = 0;
    mask = press = 0;
    stick.firstChild.style.transform = '';
  }
  listen(window, 'blur', reset);
  listen(document, 'visibilitychange', reset);
  listen(window, 'keydown', (e) => {
    if (!root.isConnected || document.querySelector('.sheet') || e.target.tagName === 'INPUT') return;
    if (
      ![
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'KeyA',
        'KeyS',
        'KeyD',
        'KeyW',
        'KeyQ',
        'KeyE',
        'Space',
        'ShiftLeft',
        'ShiftRight',
      ].includes(e.code)
    )
      return;
    e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'KeyE') ring(ACTION);
    if (e.code === 'Space') ring(JUMP);
    if (e.code.startsWith('Shift')) ring(DASH);
  });
  listen(window, 'keyup', (e) => keys.delete(e.code));
  for (const [button, bit] of [
    [jump, JUMP],
    [use, ACTION],
    [dash, DASH],
  ]) {
    listen(button, 'pointerdown', (e) => {
      e.preventDefault();
      ring(bit);
    });
    listen(button, 'click', (e) => {
      if (e.detail === 0) ring(bit);
    });
  }
  listen(behind, 'pointerdown', (e) => {
    behind.setPointerCapture(e.pointerId);
    look = true;
  });
  const move = (e) => {
    if (stickId !== e.pointerId) return;
    const dx = e.clientX - start.x,
      dy = start.y - e.clientY,
      len = Math.max(32, Math.hypot(dx, dy));
    ax = dx / len;
    ay = dy / len;
    stick.firstChild.style.transform = 'translate(' + Math.round(ax * 27) + 'px,' + Math.round(-ay * 27) + 'px)';
  };
  listen(root, 'pointerdown', (e) => {
    if (e.target.closest('button') || seat < 0 || stickId !== undefined) return;
    if (m.phase === 'circle') return ring(ACTION);
    if (m.phase === 'yard' && seat === m.chosen && !e.target.closest('.br-stick') && atBox(local)) return ring(ACTION);
    if (!['yard', 'run'].includes(m.phase)) return;
    root.setPointerCapture(e.pointerId);
    stickId = e.pointerId;
    const r = stick.getBoundingClientRect();
    start = e.target.closest('.br-stick') ? { x: r.x + r.width * 0.5, y: r.y + r.height * 0.5 } : { x: e.clientX, y: e.clientY };
    move(e);
  });
  listen(root, 'pointermove', move);
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    listen(behind, event, () => (look = false));
    listen(root, event, (e) => {
      if (e.pointerId === stickId) {
        stickId = undefined;
        ax = ay = 0;
        stick.firstChild.style.transform = '';
      }
    });
  }
  function change(f) {
    root.dataset.phase = f.phase;
    reset();
    for (const tag of labels) tag.classList.remove('br-choice');
    lastClock = 0;
    shake = bank = noticeEnd = 0;
    history = [];
    local = f.me ? { ...f.me } : null;
    const run = f.phase === 'run',
      yard = f.phase === 'yard',
      circle = f.phase === 'circle';
    action.hidden = seat < 0;
    stick.hidden = !(run || yard);
    jump.hidden = dash.hidden = behind.hidden = !run;
    summary.hidden = f.phase !== 'board';
    banner.hidden = message.hidden = feedback.hidden = false;
    if (f.phase === 'board') {
      fill(summary, board(g, v));
      banner.hidden = message.hidden = feedback.hidden = true;
    } else fill(summary);
    use.hidden = !circle && !(yard && seat === f.chosen);
    put(use, circle ? 'Spin the bottle' : 'Cut power');
    if (f.phase === 'spin') sfx('dice');
    if (yard) {
      buzz(seat === f.chosen ? 'heavy' : 'tick');
      sfx('night');
    }
    if (f.phase === 'trip') {
      buzz('heavy');
      sfx('relay');
      sfx('door');
      shake = 0.12;
    }
    if (run) {
      sfx('thunder');
      buzz('medium');
    }
    if (f.phase === 'board') sfx('key');
  }
  function snap(f) {
    if (!root.isConnected || f.round !== g.round) return;
    const now = performance.now(),
      changed = !m || f.phase !== m.phase || f.round !== m.round;
    if (changed) change(f);
    else if (local && f.me) {
      const a = f.me,
        b = m.me;
      if (a.loot > b.loot || a.charge > b.charge) {
        sfx('key');
        notify(a.charge > b.charge ? 'Spark collected  +8' : 'Spark  +5', 0.55);
      }
      if (a.hits > b.hits) {
        buzz('warning');
        sfx('hit');
        shake = 0.135;
        notify(['', 'Barrier', 'Van', 'Flash'][a.injury] + '  −4', 0.8, true);
      }
      if (a.caught > b.caught) {
        sfx('take');
        shake = 0.14;
        notify('Caught  −25  ·  Break free', 1.6, true);
      }
      if (!b.place && a.place) {
        sfx('item');
        buzz('success');
      }
      if (f.pulse !== m.pulse) {
        sfx('knock');
        shake = Math.max(shake, 0.048);
      }
      if (f.flash && !m.flash && laneHit(a.x, f.flash[0] / 100)) {
        sfx('bad');
        buzz('light');
      }
      // Correct against the authoritative pose. Keep a small amount of predicted
      // motion between acknowledgements so steering still feels local on a phone.
      const dx = local.x - a.x,
        dz = local.z - a.z;
      const soft = !a.place && a.hits === b.hits && Math.hypot(dx, dz) < 1.45;
      const lift =
        soft && local.y > 0 && a.y === 0 && local.vy > 0 && local.y < 1.15 ? { y: local.y, vy: local.vy, grounded: false } : {};
      Object.assign(local, a, lift);
      if (soft) {
        local.x += dx * 0.62;
        local.z += dz * 0.62;
      }
    }
    m = f;
    stamp = now;
    history.push({ time: now, poses: f.p.map(read) });
    if (history.length > 5) history.shift();
  }
  function render(next) {
    v = next;
    g = v.g;
    snap(g.frame);
  }
  function hud(clock, t, p) {
    const phase = m.phase,
      chosen = seat === m.chosen,
      remaining = Math.max(0, m.duration / 100 - clock);
    const pos = m.p.reduce((r, o, i) => r + (i !== seat && o[2] < p.z * 100 - 1 ? 1 : 0), 1);
    let l = 'Night ' + pad(g.round + 1),
      r = pad(n) + ' runners',
      bar = remaining / (m.duration / 100);
    if (phase === 'circle') hint('The dare', 'One spin decides who cuts the lights.');
    if (phase === 'spin') {
      const name = chosen ? 'You' : v.seats[m.chosen].name;
      if (clock > 3.12 && lastClock <= 3.12) {
        sfx('glass');
        buzz('light');
      }
      hint(
        clock < 3.12 ? 'Who goes first?' : name,
        clock < 3.12 ? 'Watch the bottle.' : chosen ? 'Your turn to cut the power.' : 'Get ready to run.'
      );
      labels.forEach((el, i) => el.classList.toggle('br-choice', clock >= 3.12 && i === m.chosen));
    }
    if (phase === 'yard') {
      r = chosen ? 'Your dare' : 'Get ready';
      use.disabled = !atBox(p);
      hint(
        chosen ? (atBox(p) ? 'Flip the switch' : 'Reach the switch') : p.charge ? 'Spark secured' : 'Grab a spark',
        chosen
          ? atBox(p)
            ? 'Tap Cut power or press E.'
            : 'Push the stick up to approach the box.'
          : p.charge
            ? 'Run as soon as the lights go out.'
            : 'Move to a gold spark before lights out.'
      );
    }
    if (phase === 'trip') {
      if (clock >= 0.9 && lastClock < 0.9) sfx('creak');
      hint(clock < 0.98 ? 'Lights out' : 'Time to run', 'Steer left and right.');
    }
    if (phase === 'run') {
      l = 'Place ' + (p.place || Math.min(n, pos)) + ' / ' + n;
      bar = clamp(-p.z / g.road.length, 0, 1);
      r = Math.max(0, Math.ceil(g.road.length + p.z)) + ' m left';
      const danger = m.flash && laneHit(p.x, m.flash[0] / 100);
      const gap = Math.round(-p.z - hazardFront(clock, g.hard));
      const block = g.road.blocks.find((o) => p.z - o.z > 0 && p.z - o.z < (o.van ? 11 : 6.4) && Math.abs(o.x - p.x) < o.w + 0.18);
      const line = p.loot + ' sparks  ·  ' + (p.caught ? 'Caught once' : Math.max(0, gap) + ' m lead');
      message.classList.toggle('br-red', !!danger && !p.place);
      if (p.place) hint('You escaped', 'Place ' + p.place + '  ·  ' + p.loot + ' sparks  ·  ' + p.hits + ' hits');
      else if (danger) hint('Dodge the flash', 'Move out of the red strip.');
      else if (block) hint(block.van ? 'Dodge the van' : 'Jump', line);
      else if (clock < 2.8) hint('Run', 'Steer left and right. Jump the stripes.');
      else if (gap <= 4 && !p.caught) hint('Right behind you', line);
      else hint(' ', line);
      put(power, p.cool > 0 ? p.cool.toFixed(1) + 's' : 'Dash');
      dash.style.setProperty('--ready', Math.round((1 - (p.cool || 0) / COOLDOWN) * 100) + '%');
      dash.disabled = p.cool > 0;
      action.hidden = seat < 0 || !!p.place;
    } else message.classList.remove('br-red');
    put(left, l);
    put(right, r);
    put(timer, Math.ceil(remaining) + 's');
    meter.firstChild.style.transform = 'scaleX(' + clamp(bar, 0, 1) + ')';
    hit.style.opacity = String(Math.min(1, shake * 5));
    feedback.hidden = t > noticeEnd;
    if (p.speed > 1 && !p.place && p.grounded && t > footAt) {
      sfx('foot');
      footAt = t + (p.speed > 7 ? 216 : 322);
    }
    lastClock = clock;
  }
  function loop(now) {
    if (!root.isConnected || v.phase === 'end') {
      clearInterval(pump);
      events.abort();
      renderer?.dispose();
      return;
    }
    const dt = clamp((now - tick) / 1000, 0.001, 0.1);
    tick = now;
    if (m && !document.hidden) {
      bank += dt;
      while (bank >= STEP) {
        if (local) {
          const cmd = { ...controls(), d: press };
          press = 0;
          if (m.phase === 'run') runStep(local, cmd, g.road);
          if (m.phase === 'yard') yardStep(local, cmd);
        }
        bank -= STEP;
      }
      const past = now - 90;
      while (history.length > 2 && history[1].time <= past) history.shift();
      const a = history[0],
        b = history[1] || a,
        k = clamp((past - a.time) / (b.time - a.time || 1), 0, 1);
      people = b.poses.map((p, i) => {
        if (i === seat) return { ...local };
        const o = a.poses[i],
          out = { ...p };
        for (const key of ['x', 'y', 'z']) out[key] = o[key] + (p[key] - o[key]) * k;
        return out;
      });
      const clock = m.elapsed / 100 + clamp((now - stamp) / 1000, 0, 0.21),
        p = people[seat < 0 ? Math.max(0, m.chosen) : seat];
      if (m.phase !== 'board') hud(clock, now, p);
      if (renderer) {
        renderer.render({ g, m, people, dt, clock, t: now / 1000, seat, look: look || keys.has('KeyQ'), shake, labels });
        load.remove();
      }
      shake *= Math.exp(-dt * 8);
    }
    requestAnimationFrame(loop);
  }
  const pump = setInterval(() => send(performance.now()), 66);
  const fallback = async () => {
    const { overhead } = await import('./overhead.js');
    const copy = canvas.cloneNode(false);
    canvas.replaceWith(copy);
    canvas = copy;
    labels.forEach((l) => (l.hidden = true));
    renderer = overhead(canvas);
  };
  Promise.all([import('./world.js'), document.fonts.load('800 52px Shoulders')])
    .then(([mod]) => {
      if (root.isConnected && v.phase !== 'end') renderer = mod.world(canvas, n);
    })
    .catch(fallback);
  listen(canvas, 'webglcontextlost', (e) => {
    e.preventDefault();
    renderer?.dispose();
    renderer = null;
    fallback();
  });
  requestAnimationFrame(loop);
  return { live: true, render, snap };
}
