// Keyboard and mouse for people on a computer. Games ask for the place of a key, not for its letter,
// so Caps Lock and a Hindi, French or Russian keyboard make no difference.
const GUESS = { ' ': 'Space', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', enter: 'Enter', escape: 'Escape' };
export const codeOf = (e) => { // some web views leave e.code empty
  if (e.code && e.code !== 'Unidentified') return e.code;
  const k = String(e.key || '').toLowerCase(); return GUESS[k] || (/^[a-z]$/.test(k) ? `Key${k.toUpperCase()}` : /^\d$/.test(k) ? `Digit${k}` : '');
};
export const MOVES = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
// A computer? Laptops with a touch screen often look like a phone to the page, but Telegram says what it runs on.
export const desk = matchMedia('(hover:hover) and (pointer:fine)').matches || /tgWebAppPlatform=(tdesktop|macos|unigram)\b/.test(location.hash);
export const typing = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '');
const combo = (e) => e.metaKey || e.ctrlKey || e.altKey;

// The web view inside Telegram for Mac gives keys only to a page that has the focus. Take it at the start and after every click.
export function focusOn(el, signal) {
  el.tabIndex = -1; el.style.outline = 'none';
  const take = () => { if (el.isConnected && !typing() && !document.querySelector('.sheet')) { window.focus(); el.focus({ preventScroll: true }); } };
  setTimeout(take, 0); el.addEventListener('pointerup', () => setTimeout(take, 0), { signal }); addEventListener('focus', () => setTimeout(take, 0), { signal });
}

// Held keys of a game in real time. live(): may the player move now? press(code): one key went down, true if it was used.
export function hold(root, live, press) {
  const keys = new Set(), life = new AbortController(), { signal } = life, drop = () => keys.clear(), off = () => { drop(); life.abort(); };
  addEventListener('keydown', (e) => {
    if (!root.isConnected) return off();
    if (combo(e)) return drop(); // a Mac never tells that a key went up while Command is held
    if (typing() || document.querySelector('.sheet')) return;
    const code = codeOf(e), k = MOVES[code];
    if (k ? live() : e.repeat ? code === 'Space' && live() : press(code)) { if (k) keys.add(k); e.preventDefault(); e.stopImmediatePropagation(); }
  }, { capture: true, signal });
  addEventListener('keyup', (e) => { const k = MOVES[codeOf(e)]; if (k) keys.delete(k); if (e.key === 'Meta') drop(); }, { capture: true, signal });
  addEventListener('blur', drop, { signal }); document.addEventListener('visibilitychange', drop, { signal });
  focusOn(root, signal);
  return { keys, off };
}

// Everything else: arrows go from button to button, Enter and Space press. In a game with dice, Space rolls.
const CAN = 'button:not(:disabled),a[href],input:not(:disabled),.tok.can', ROLL = '.dz.go,.dz.on,.dz';
const sign = (el) => `${el.tagName}|${el.dataset.t || ''}|${el.getAttribute('aria-label') || ''}|${el.textContent.slice(0, 24)}`;
export function steer() {
  let last = null; // where we were: the lists are drawn anew all the time
  const layer = () => [...document.querySelectorAll('.sheet')].at(-1) || document.querySelector('.hw-map,.hj') || document.querySelector('#app');
  const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; };
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).pointerEvents !== 'none'; };
  const list = () => [...layer().querySelectorAll(CAN)].filter(shown);
  const first = (all) => all.find((el) => !el.closest('.gbar')) || all[0]; // not the way out
  const go = (el) => { if (!el) return; if (el.tabIndex < 0) el.tabIndex = 0; el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); last = { ...box(el), id: sign(el) }; };
  const here = (all) => { const a = document.activeElement; if (all.includes(a)) return a; return last && all.find((el) => { const b = box(el); return sign(el) === last.id && Math.hypot(b.x - last.x, b.y - last.y) < 90; }); };
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || combo(e)) return;
    const code = codeOf(e), side = code.startsWith('Arrow') ? MOVES[code] : null, hit = code === 'Enter' || code === 'NumpadEnter' || code === 'Space';
    if (!side && !hit) return;
    if (typing() && !(side === 'u' || side === 'd')) return;
    const all = list(), at = here(all);
    if (hit) {
      if (e.repeat) return e.preventDefault();
      const el = at || (!document.querySelector('.sheet') && all.find((q) => q.matches(ROLL)));
      e.preventDefault(); if (el) { last = { ...box(el), id: sign(el) }; el.click(); } else go(first(all));
      return;
    }
    e.preventDefault(); if (!at && !last) return go(first(all));
    const from = at ? box(at) : last; let best = null, low = Infinity;
    for (const el of all) {
      if (el === at) continue; const b = box(el), dx = b.x - from.x, dy = b.y - from.y, on = side === 'l' ? -dx : side === 'r' ? dx : side === 'u' ? -dy : dy, across = Math.abs(side === 'l' || side === 'r' ? dy : dx);
      if (on < 3) continue; const score = on + across * 2.2; if (score < low) { low = score; best = el; }
    }
    go(best || at);
  });
}
