// Act Natural: the words that the lobby, the bot and the result page need, so that they do not have to load the lot.
export const WHERE = { creek: 'Dusty Creek', giant: "Giant's study", tiny: 'Tiny city', moon: 'Moon base', temple: 'Jungle temple', diner: 'Comet diner', cinema: 'Moths cinema', market: 'Supermarket', ship: 'Harbour', props: 'Prop house', tv: 'TV studio', manor: 'Old manor', work: 'Workshop', gate: 'Main gate', canteen: 'Canteen', camp: 'Trailer park' };
export const ORDER = Object.keys(WHERE);
export const ABOUT = { creek: 'A western street with a saloon, a stable and a water tower', giant: 'A desk, a bed and books for somebody 40 metres tall', tiny: 'Streets and towers that only reach to your chest', moon: 'A dome, craters and a rover under black cloth', temple: 'Stairs, pots and plants around a stone idol', diner: 'A neon street with a diner, machines and records', cinema: 'Seats, a hotel lobby and a laundry', market: 'Long shelves, trolleys and freezers', ship: 'A ship in a water tank and boxes on the pier', props: 'Racks full of everything. The best place to disappear', tv: 'A quiz stage, a kitchen set and cameras', manor: 'Dark rooms, armour and paintings on every wall', work: 'Half built sets, timber and paint', gate: 'The square, the fountain and the crew room', canteen: 'Tables, costumes and make-up mirrors', camp: 'Trailers, a campfire and parked trucks' };
export const place = (i) => WHERE[ORDER[i]] || '';
const all = (g) => Array.from({ length: g.N }, (_, i) => i);
export const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const times = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, '0')}`;
export const nth = (n) => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;
export function headline(g) { if (g.winner == null) return 'That is a wrap'; return g.winner === g.you ? 'You won the night' : `${g.names[g.winner]} won the night`; }
export function why(g) { // the one line under the result
  const a = all(g), best = a.reduce((x, y) => (g.stat[y].best > g.stat[x].best ? y : x), 0), who = (i) => (i === g.you ? 'You' : g.names[i]), s = g.stat[best]?.best || 0; if (s > 20) return `${who(best)} sat still the longest in one place, ${clock(s)}`; const c = a.reduce((x, y) => (g.stat[y].caught > g.stat[x].caught ? y : x), 0); return g.stat[c].caught ? `${who(c)} caught the most, ${g.stat[c].caught}` : 'Nobody was caught';
}
export function score(g, i) { const s = g.stat[i], own = [times(g.score[i], 'point')]; if (s.caught) own.push(`${s.caught} caught`); if (s.hid >= 1) own.push(`hidden for ${clock(s.hid)}`); if (s.dares) own.push(times(s.dares, 'dare')); return own.join(' · '); }
// One line for the group while a match is on.
export function now(g) { const hid = all(g).filter((i) => g.role[i] === 0 && !g.found[i]).length, r = `Round ${Math.max(0, g.r) + 1}${g.of > 1 ? ` of ${g.of}` : ''}`; return g.phase === 'seek' ? `${r} · ${hid} still hidden` : g.phase === 'hide' ? `${r} · Everybody is hiding` : r; }
