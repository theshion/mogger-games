// Paw Heist. A public headcount separates two simultaneous, private decisions.
export const min = 2, max = 12, phased = true, fill = 4;
export const times = [8, 12, 15, 20, 30], timeName = 'Seconds per choice';
export const modes = {
  classic: { name: 'Moon job', about: 'Five raids. Scout a vault, read the crowd, then stay or jump.', opts: {} },
  ghost: { name: 'Ghost Ping', about: 'Once per game, fake an extra landing on your scan to scare others away.', opts: { ghost: true } },
  sprint: { name: 'Quick grab', about: 'Three raids with eight seconds per choice.', opts: { short: true, time: 8 } },
  rush: { name: 'Gold rush', about: 'Five raids. Unclaimed vaults grow twice as fast.', opts: { rich: true } },
};
export const rules = { jackpot: ['Double finale', 'Double all points on the last raid.'] };
const counts = picks => [0, 1, 2].map(i => picks.filter(p => p === i).length);
const blank = n => Array(n).fill(null);

function raid(g, rnd) {
  g.round++;
  g.phase = 'scout';
  g.len = g.opts.talk || g.opts.time || 12;
  g.step++;
  g.picks = blank(g.roles.length);
  g.routes = null;
  if (g.opts.ghost) g.pings = [];
  g.gains = null;
  const n = g.roles.length;
  const slots = [Math.max(1, Math.floor(n / 4)), Math.ceil(n / 3), Math.ceil(n / 2)];
  const offset = rnd(3);
  const factor = g.opts.jackpot && g.round === g.rounds ? 2 : 1;
  g.bonus = 2 * factor;
  g.vaults = g.carry.map((extra, i) => {
    const rank = (i + offset) % 3;
    return { cap: slots[rank], loot: ([10, 7, 5][rank] + rnd(3) + extra) * factor };
  });
}

export function create(n, opts, rnd) {
  const g = { opts, roles: Array(n).fill('cat'), alive: Array(n).fill(true),
    scores: Array(n).fill(0), carry: [0, 0, 0], round: 0, rounds: opts.short ? 3 : 5, step: 0, over: false };
  if (opts.ghost) g.used = [];
  raid(g, rnd);
  return g;
}

export function act(g, s, m) {
  if (g.over || !g.alive[s] || g.phase === 'reveal' || m.a !== 'raid' || m.v !== g.step ||
      !Number.isInteger(m.i) || m.i < 0 || m.i > 2 || g.picks[s] !== null) throw Error('That choice is closed');
  if (m.k === 'ping') {
    if (!g.opts.ghost || g.phase !== 'scout' || g.used.includes(s)) throw Error('Ghost ping unavailable');
    g.used.push(s);
    g.pings.push(s);
  }
  g.picks[s] = m.i;
  return [];
}
export const ready = (g, people) => g.phase !== 'reveal' && people.every(s => g.picks[s] !== null);
export const seen = e => e;
export const span = () => 0;

// An extra contact is visible for the scan only. It never occupies a slot.
function radar(g) {
  if (!g.routes) return null;
  const scan = counts(g.routes);
  for (const s of g.pings || []) scan[g.routes[s]]++;
  return scan;
}

export function bot(g, s, rnd) {
  if (g.over || g.phase === 'reveal' || g.picks[s] !== null) return null;
  // Bots only see the previous scan and their own route.
  const scan = radar(g);
  const values = g.vaults.map(({ cap, loot }, i) => {
    const stay = g.routes?.[s] === i;
    const risk = scan ? Math.max(0, scan[i] + (stay ? 0 : 1) - cap) * 6 : 0;
    return loot + (stay ? g.bonus : 0) - risk + rnd(10);
  });
  const ping = g.opts.ghost && !scan && !g.used.includes(s) && rnd(g.rounds - g.round + 1) === 0;
  return { a: 'raid', v: g.step, i: values.indexOf(Math.max(...values)), k: ping ? 'ping' : undefined };
}

export function tick(g, rnd) {
  if (g.over) return [];
  if (g.phase === 'reveal') {
    if (g.round === g.rounds) g.over = true;
    else raid(g, rnd);
    return [];
  }
  // A shortened clock can expire before a scheduled computer move.
  for (const s of g.picks.keys()) {
    if (g.picks[s] === null) g.picks[s] = g.routes ? g.routes[s] : bot(g, s, rnd).i;
  }
  g.step++;
  if (g.phase === 'scout') {
    g.routes = g.picks;
    g.picks = blank(g.roles.length);
    g.phase = 'jump';
  } else {
    g.phase = 'reveal';
    g.len = 6;
    const landed = counts(g.picks);
    g.gains = g.picks.map((i, s) => {
      const vault = g.vaults[i];
      const gain = landed[i] > vault.cap ? 0 : vault.loot + (g.routes[s] === i ? g.bonus : 0);
      g.scores[s] += gain;
      return gain;
    });
    g.carry = landed.map((n, i) => n && n <= g.vaults[i].cap ? 0 : g.carry[i] + (g.opts.rich ? 6 : 3));
  }
  return [];
}

export function view(g, s) {
  const { phase, step, round, rounds, vaults, scores, gains, bonus } = g;
  const reveal = phase === 'reveal';
  return { phase, step, round, rounds, vaults, scores, gains, bonus,
    ...(g.opts.ghost ? { available: s >= 0 && !g.used.includes(s), pinged: g.pings.includes(s),
      fakes: reveal ? counts(g.pings.map(p => g.routes[p])) : null } : {}),
    mine: g.picks[s] ?? null, origin: g.routes?.[s] ?? null,
    locked: g.picks.filter(i => i !== null).length,
    scan: reveal ? counts(g.picks) : radar(g),
    landings: reveal ? g.picks : null, routes: reveal ? g.routes : null };
}

export function result(g) {
  return [...new Set(g.scores)].sort((a, b) => b - a)
    .map(score => [...g.scores.keys()].filter(s => g.scores[s] === score));
}
