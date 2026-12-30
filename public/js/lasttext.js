// Last Alive in words. Used by the app, the bot and the server.
export const ROUNDS = {
  eye: { name: 'Dead light', line: 'Run while the light is white. Freeze when it turns red.', tips: ['Behind a tall slab the light cannot see you, there you may always move', 'Caught means back to the start'], places: 'cross the line' },
  glass: { name: 'Thin glass', line: 'Some panels hold, some break. Get to the other side.', tips: ['Watch where others stood, that glass is safe', 'Fall and you start again from the last platform'], places: 'get across' },
  floor: { name: 'No way back', line: 'A tile holds four steps, then it falls. Keep moving.', tips: ['There are three floors, fall through the last one and you are out', 'Cut others off by using up their tiles'], places: 'stay up' },
  shaft: { name: 'Black water', line: 'Climb to the top before the water gets you.', tips: ['Two ways lead up, take the empty one', 'The big ledges save your place, until they are under water'], places: 'reach the top' },
  mark: { name: 'Marked', line: 'Touch somebody to pass the mark on. Do not hold it at zero.', tips: ['The marked ones are a little faster', 'Climb, hide, and never stand still'], places: 'stay clean' },
  sweep: { name: 'The arms', line: 'Jump over the arms. The floor gets smaller.', tips: ['Closer to the middle the arms are slower', 'Tiles blink before they fall'], places: 'stay up' },
  signs: { name: 'Remember', line: 'Learn the signs. Then stand on the right one.', tips: ['When the signs go dark, one is called', 'Everything else falls'], places: 'stay up' },
  keys: { name: 'Lockdown', line: 'Find a key in the dark and bring it back to the middle.', tips: ['There are fewer keys than people. A shove makes them drop it', 'The red lights are guards, stay away'], places: 'bring a key' },
  pull: { name: 'The rope', line: 'Pull together, exactly when the ring closes.', tips: ['On the beat is strong, off the beat you slip', 'The team that goes over the edge is out'], places: 'are on the winning team' },
  roof: { name: 'Last storm', line: 'The roof breaks apart. Push. Only one stays.', tips: ['Leave the tiles that glow', 'A circle on the floor means lightning'], places: 'wins' },
};
export const num = (n) => String(n).padStart(3, '0');
export const place = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
const who = (g) => (g.winner < g.n ? g.names[g.winner] : `No. ${num(g.num[g.winner])}`);
export const headline = (g) => (g.winner == null ? 'The show is over' : `${who(g)} is the last one`);
export const why = (g) => (g.opts.party ? `Most points after ${g.r + 1} rounds` : g.winner < g.n ? `${g.N} came in, one walked out` : 'A computer player took it this time');
const lost = (g, s) => (g.leftAt || g.left)[s];
export const score = (g, s) => (g.opts.party ? `${g.pts[s]} points` : s === g.winner ? `No. ${num(g.num[s])}, last one standing` : `${place(g.order.indexOf(s) + 1)} of ${g.N}, ${lost(g, s) == null ? 'reached the end' : `out in ${ROUNDS[g.plan[lost(g, s)]].name}`}`);
