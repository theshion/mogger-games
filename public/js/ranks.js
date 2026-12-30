// Ranks: what a game is worth, the prizes of a week, the names of the levels and a few words. Used by the server, the bot and the app.
export const WORTH = { done: 5, each: 10, win: 20, upset: 20, most: 3 }; // a longer game pays up to three times as much
export const PRIZES = [500, 300, 200, 75, 75, 75, 75, 75, 75, 75], BEST = 100, GROUP = [150, 100, 50]; // coins: the board of everybody, the best of a game, the board of a group
export const NEED = 3; // people on a board before it has winners
export const SAME = 5; // games a day against the same person, two at the table, that count

export const LADDER = [[1, 'NPC'], [5, 'Side character'], [10, 'Main character'], [18, 'Mini boss'], [28, 'Final boss'], [40, 'Mogger']];
export const title = (level) => LADDER.filter(([n]) => level >= n).at(-1)[1];
export const after = (level) => LADDER.find(([n]) => level < n); // the next name: [level, name]
export const METAL = ['', 'gold', 'silver', 'bronze'];

export const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export function left(ms) { // 2 days 4 hours, 3 hours 12 minutes, 8 minutes
  const m = Math.max(1, Math.round(ms / 60e3)), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24;
  if (d) return count(d, 'day') + (h ? ` ${count(h, 'hour')}` : '');
  return h ? count(h, 'hour') + (m % 60 ? ` ${count(m % 60, 'minute')}` : '') : count(m, 'minute');
}
