// No Respawn: the words that the lobby and the result page need, so that they do not have to load the city.
export const WHERE = { well: 'The stepwell', haveli: 'The haveli', bazaar: 'The bazaar', garden: 'The garden', dye: 'The dye yard', plaza: 'The cistern', roofs: 'The rooftops', city: 'The whole city' };
export const ABOUT = { well: 'Stairs all the way down to the water', haveli: 'A big house with a yard and galleries', bazaar: 'Narrow lanes, stalls and curtains', garden: 'Hedges, open lawns and a long pool', dye: 'Round vats, drying cloth and low walls', plaza: 'Dark halls under a sunny square', roofs: 'Jump from house to house', city: 'Everything is open. The storm decides how long' };
const all = (g) => Array.from({ length: g.N }, (_, i) => i), list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`), times = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
export function headline(g) {
  if (g.winner == null) return 'Match over'; const me = g.you >= 0 ? g.team[g.you] : -1, solo = g.K === g.N, won = me === g.winner;
  if (g.K === 2 && !g.opts.duel) { const [a, b] = [g.score[g.winner], g.score[1 - g.winner]]; return me < 0 ? `${list(all(g).filter((i) => g.team[i] === g.winner && i < g.n).map((i) => g.names[i])) || 'The computer team'} won ${a} to ${b}` : won ? `Your team won ${a} to ${b}` : `Your team lost ${b} to ${a}`; }
  if (solo) return won ? 'You won the match' : `${g.names[g.winner]} won the match`;
  return won ? 'Your squad won the match' : `${list(all(g).filter((i) => g.team[i] === g.winner).map((i) => g.names[i]))} won`;
}
// One line for the group while a match is on.
export function now(g) { const r = `Round ${Math.max(0, g.r) + 1}`; return g.K === 2 && !g.opts.duel ? `${r} · Team 1 ${g.score[0]} : ${g.score[1]} Team 2` : g.opts.need ? `${r} · First to ${g.opts.need}` : `${r} of ${g.of}`; }
export function why(g) { const a = all(g).sort((x, y) => g.stat[y].out - g.stat[x].out || g.stat[y].dmg - g.stat[x].dmg)[0], s = g.stat[a]; return `${a === g.you ? 'You' : g.names[a]} had the most eliminations, ${s.out}`; }
export function score(g, i) { const s = g.stat[i], own = [times(s.out, 'elimination')]; if (g.K === g.N && !g.opts.duel) own.unshift(`${g.score[g.team[i]]} points`); else if (g.opts.duel) own.unshift(times(g.score[g.team[i]], 'round')); if (s.up) own.push(`${s.up} picked up`); own.push(`${Math.round(s.dmg)} damage`); return own.join(' · '); }
