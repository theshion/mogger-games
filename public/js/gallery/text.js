// Paint Job: the words that the lobby, the bot and the result page need, so that they do not have to load the museum. And those of the game itself.
export const times = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s)) % 60).padStart(2, '0')}`;
export const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const all = (g) => Array.from({ length: g.N }, (_, i) => i);

// ---------------------------------------------------------------- the result
const REASON = { van: (g) => `${times(g.need, 'painting')} in the van, ${g.need === 1 ? 'a fake' : 'fakes'} on the wall`, fired: () => 'Security grabbed too many innocent visitors and got fired', time: () => 'The museum closed before the van was full', cell: () => 'The whole crew ended up in the cell' };
export const mine = (g) => (g.you >= 0 ? g.role[g.you] : -1);
export function headline(g) { const r = mine(g); if (g.winner == null) return 'The museum is closed'; if (g.winner === 0) return r === 0 ? 'You got away with it' : 'The thieves got away'; return r === 1 ? 'You saved the museum' : r === 0 ? 'Security got you' : 'Security saved the museum'; }
export const why = (g) => REASON[g.why]?.(g) || '';
export function score(g, i) {
  const s = g.stat?.[i]; if (!s) return g.role[i] ? 'Security' : 'Thief'; const own = [g.role[i] ? 'Security' : 'Thief'];
  if (g.role[i]) { if (s.arrests) own.push(times(s.arrests, 'arrest')); if (s.wrong) own.push(`${s.wrong} wrong`); if (s.found) own.push(times(s.found, 'fake found', 'fakes found')); if (s.back) own.push(`${s.back} brought back`); } else { if (s.out) own.push(`${s.out} in the van`); if (s.paint) own.push(`best fake ${s.paint}%`); if (s.photos) own.push(times(s.photos, 'photo')); if (s.freed) own.push(`${s.freed} freed`); if (s.fled) own.push(times(s.fled, 'escape')); }
  return own.join(' · ');
}
// One line for the group while a match is on
export function now(g) { const p = g.parts?.got || {}; return g.phase === 'play' ? `${p.got ?? 0} of ${p.need ?? g.need} paintings in the van` : g.phase === 'end' ? headline(g) : 'Everybody is getting dressed'; }

// ---------------------------------------------------------------- the game
export const BOX_ = { desk: 'the desk', cabinet: 'the cabinet', chest: 'the print drawers', till: 'the till', locker: 'the locker', crate: 'the crate', cupboard: 'the cupboard', safe: 'the safe' };
export const NAME = [null, 'Camera', 'Paints', 'Craft knife', 'Tape', 'Blank canvas', 'Fake', 'Brass key', 'Keycard', 'Sticky note', 'Painting'];
export const THE = [null, 'the camera', 'the paints', 'the craft knife', 'the tape', 'the canvas', 'the fake', 'the brass key', 'the keycard', 'the sticky note', 'the painting'];
export const A = { camera: 'a camera', paint: 'paints', knife: 'a craft knife', tape: 'tape', canvas: 'a blank canvas', key: 'a brass key', card: 'a keycard', note: 'the sticky note with the gate code' };
export const ROOMY = { lobby: 'lobby', kitchen: 'kitchen', office: 'office', shop: 'gift shop', storage: 'storage', closet: 'upstairs storage', workshop: 'workshop', archive: 'archive', director: "director's office" };
export const HOMES = { camera: ['lobby', 'shop', 'office'], paint: ['storage', 'closet', 'workshop'], canvas: ['storage', 'closet', 'workshop', 'archive'], knife: ['kitchen', 'office', 'workshop'], tape: ['shop', 'office', 'storage', 'archive'], key: ['lobby', 'kitchen', 'office', 'shop'], note: ['office', 'lobby', 'director'] };
export const either = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} or ${a.at(-1)}`);
const roomsOf = (k) => { const s = either(HOMES[k].map((r) => ROOMY[r])); return `${s[0].toUpperCase()}${s.slice(1)}`; };
// The next step: a short order and why. a: what the server says, o: what the player has
export function step([k, , what], o = {}) {
  if (k === 'box') return [`Find ${A[what]}`, `Search drawers and lockers. ${roomsOf(what)}`]; if (k === 'take') return [`Get ${A[what]}`, 'It lies open. Somebody left it there'];
  if (k === 'photo') return ['Take a photo', 'Walk up to a painting and photograph it']; if (k === 'paint') return [o.fake ? 'Finish your fake' : 'Paint a fake', o.stall ? 'Nobody can see you in here' : 'A restroom stall is a quiet place for it'];
  if (k === 'cut') return ['Cut out the real one', 'Wait until nobody looks your way']; if (k === 'hang') return ['Hang your fake', 'Into the empty frame, before the alarm rings']; if (k === 'roll') return ['Pick up the painting', 'It lies on the floor. Do not leave it there'];
  if (k === 'van') return [o.out ? 'Load the van' : 'Bring it to the van', o.out ? 'Run to the open back' : o.via || 'Out of the building']; if (k === 'drop') return ['Drop this fake', 'Another one hangs there already']; return ['', ''];
}
export const PING = { radio: 'Look here', panic: 'Panic', empty: 'Empty frame', saw: 'A visitor saw something', steps: 'Somebody runs', bell: 'Fire exit', cell: 'The cell is open', roll: 'Stolen painting' };
export const EMOTES = [['look', 'Look around'], ['think', 'Think'], ['phone', 'On the phone'], ['point', 'Point'], ['talk', 'Chat'], ['laugh', 'Laugh'], ['wave', 'Wave'], ['read', 'Read the flyer']];
export const PEOPLE = ['Milo', 'Greta', 'Otto', 'Pia', 'Hugo', 'Rosa', 'Bob', 'Kai', 'Frank', 'Wanda'];
export const TIPS = {
  0: ['Walk like everybody else. Running can be heard', 'Stand in front of a painting for a while. Visitors do that', 'An empty frame rings the alarm after 14 seconds. Hang the fake first, then run', 'A stall in the restroom is the best place to paint', 'Press on a guard from behind and their keycard is yours', 'Friends carry tools for you. Hand over what you do not need'],
  1: ['Everybody in here looks at art. Who does not?', 'A wrong arrest costs a strike and the whole hall panics', 'Look closely at a painting. A fake is worth 15 seconds', 'Thieves search drawers. Visitors never do', 'Somebody with a roll over their head is not a visitor', 'Watch the loading gate, the kitchen exit and the fire exit'],
};
