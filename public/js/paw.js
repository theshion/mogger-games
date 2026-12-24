import { h, fill, ava, buzz } from './ui.js';

const names = ['Ember', 'Tide', 'Nova'];
export const score = (g, s) => g.scores[s] + ' gems';

export function mount(ctx) {
  const board = h('div.paw');
  const clock = h('b.paw-clock');
  const hud = h('div.paw-hud');
  const panel = h('div.paw-panel');
  const crew = h('div.paw-crew');
  board.append(h('img.paw-art', { src: '/img/paw.jpg', alt: 'Paw Heist' }), hud, panel, crew);
  fill(ctx.root, board);
  let timer, lastStep;
  function render(v) {
    const { g, you, seats } = v;
    const reveal = g.phase === 'reveal', jump = g.phase === 'jump';
    const locked = g.mine !== null, watch = you < 0;
    const end = performance.now() + v.ends;
    clearInterval(timer);
    const tick = () => {
      const sec = Math.max(0, Math.ceil((end - performance.now()) / 1000));
      clock.textContent = sec + 's';
      clock.classList.toggle('urgent', sec <= 3);
      if (!sec || !board.isConnected) clearInterval(timer);
    };
    timer = setInterval(tick, 200);
    tick();
    if (lastStep !== g.step) {
      board.scrollTop = 0;
      if (reveal && !watch) buzz(g.gains[you] ? 'success' : 'warning');
      lastStep = g.step;
    }
    fill(hud, h('b', null, 'RAID ' + g.round + ' / ' + g.rounds),
      h('span', null, reveal ? 'LANDING' : g.locked + ' / ' + seats.length + ' LOCKED'), clock);

    const title = reveal ? watch ? 'Vault report' : g.gains[you] ? '+' + g.gains[you] + ' gems!' : 'Busted!'
      : watch ? 'Watching the crew' : locked ? names[g.mine] + ' locked' : jump ? 'Stay or jump?' : 'Pick a vault';
    const hint = reveal ? 'Over the limit = zero. Check where everyone landed.'
      : jump ? 'Scan includes you. Stay for +' + g.bonus + ' or switch in secret.'
      : 'Tap to lock. Too many cats at landing? Nobody there scores.';
    fill(panel, h('h1', { 'aria-live': 'polite' }, title), h('p', null, hint),
      g.vaults.map(({ cap, loot }, i) => {
        const count = g.scan?.[i], over = count > cap;
        const action = reveal ? over ? 'BUST' : count ? 'SAFE' : 'EMPTY'
          : locked ? g.mine === i ? '✓ LOCKED' : ''
          : watch ? '' : jump ? g.origin === i ? 'STAY +' + g.bonus : 'JUMP' : 'PICK';
        return h('button.paw-vault', {
          'data-id': i, cls: (g.mine === i ? 'chosen ' : '') + (over ? 'over' : ''),
          disabled: watch || locked || reveal,
          onclick: () => { buzz('tick'); ctx.act({ a: 'raid', i, v: g.step }); },
        }, h('i.orb'), h('div', null, h('strong', null, names[i]),
          h('small', null, count == null ? 'Limit ' + cap : (reveal ? 'Landed ' : 'Scan ') + count + ' / ' + cap)),
        h('div.paw-value', null, '◆ ' + loot, h('small', null, 'each')), h('b', null, action));
      }));
    const order = [...seats.keys()].sort((a, b) => g.scores[b] - g.scores[a]);
    fill(crew, h('div.paw-label', null, 'CREW  /  GEMS'),
      order.map(s => h('div.paw-row', { cls: s === you ? 'self' : '' },
        ava(seats[s], 28), h('b.cut', null, seats[s].name, s === you ? ' (you)' : ''),
        reveal && h('small', null, names[g.routes[s]], g.routes[s] !== g.landings[s] ? ' → ' + names[g.landings[s]] : '', '  +' + g.gains[s]),
        h('strong', null, g.scores[s]))));
  }
  return { render, play() {} };
}
