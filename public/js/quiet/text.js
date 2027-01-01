// Quiet Hours: every word of the game in one place. The server needs some of them for the messages in the group.
export const times = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const PEOPLE = ['Kabir', 'Meher', 'Arjun', 'Zoya'];
export const TINT = ['#ffb02e', '#ff5340', '#3fd0d8', '#f2ecd8', '#b583ff', '#a6e048']; // the colour of somebody: on the screen and on their clothes
export const THING = [['battery', 'Battery', 'Fills up your torch'], ['tea', 'Tea', 'Run for 14 seconds without getting tired'], ['cracker', 'Cracker', 'Throw it. They all go and look'], ['aid', 'First aid', 'Half a life, right now']];
export const SAY = ['Wait', 'Hide', 'Run', 'Over here', 'Quiet', 'Thanks', 'I found it', 'Help me'], SAYS = ['still', 'hide', 'run', 'ping', 'ear', 'heart', 'key', 'help'];
// Who got somebody, and what would have helped. The same order as FOES in play.js
export const FOE_ = [
  ['The night watchman', 'He walks the whole floor once. Hide when you hear the whistle and wait until he has gone back'], ['The delivery rider', 'He rides through every open door. When an order comes in, hide or stand close to a wall'], ['Aunty from the flat', 'She hardly sees anything, but she hears every step. Crouch, or throw a cracker into a corner'],
  ['The collector', 'Push the door shut, all together, until he gives up'], ['The wedding band', 'Move while they play. When the music stops, do not take a single step'], ['The plumber', 'He only swims. Stay on the planks and on the furniture'], ['A sleeper', 'They wake up from noise. Crouch past the beds'], ['The laundry', 'Sheets only move while nobody looks. Keep your eyes on them'],
  ['The Secretary', 'He never stops. Run, and break his line of sight before you hide'], ['The society meeting', 'Run, and do not look back. Nobody can talk to a crowd'], ['One of your own', 'Turned friends cannot stand your torch. Keep the light on them'],
  ['The neighbours from below', 'They climb up the walls. Hold your torch on them until they let go'], // the same crowd, but on the roof
];
export const CAUSE = ['watch', 'rider', 'aunty', 'collect', 'band', 'plumber', 'sleeper', 'laundry', 'sec', 'crowd', 'hunter'];
// The group chat of the society
export const FROM = { sec: ['Secretary', '#ff5a4d'], grp: ['Shanti Heights', '#8fd3b0'], aunty: ['Aunty, third floor', '#ffb35c'], warden: ['Hostel warden', '#b9a4ff'], app: ['Midnight Tiffin', '#ffd23f'], coll: ['Festival committee', '#ff9a3c'], pilot: ['Pilot', '#7cc8ff'] };
const POST = {
  welcome: () => 'Quiet hours have begun. After 11 nobody walks around in this building', pilot: () => 'I can pick you up from the roof. Sixty doors, and I am above you', short: () => 'I can pick you up from the roof. Thirty doors, and I am above you', endless: () => 'I am looking for the roof of this building. There does not seem to be one',
  aunty: () => 'Who is making that noise? I can hear every single step', laundry: () => 'Please take your sheets off the line before night. They have been moving again', plumber: () => 'Water everywhere up here. The plumber went in on Monday and has not come out', sleeper: () => 'Lights are out in the hostel. Whoever wakes them up will regret it', band: () => 'The wedding band is still playing. When the music stops, stand still',
  crowd: () => 'All residents into the corridor. Everybody. Now', sec: () => 'I can see you. I am coming up in person', watch: () => 'Did anybody hear that whistle? The watchman is on his round', rider: (n) => `Your order is on its way. It comes through ${times(n, 'door')}`, collect: () => 'Collection for the festival. Open up, I know you are at home', twice: () => 'Wrong flat. The rider is coming back', escaped: () => 'The meeting is over. Minutes will be sent around',
  roof: (t) => `I see your light. Give me ${t} seconds and keep them off with your torches`, land: () => 'I am down. Get in, quickly', boss: () => 'Nobody leaves without paying their dues', turned: () => 'One of you is not one of you any more',
};
export const post = (k, ...a) => (POST[k] ? POST[k](...a) : '');
// A word to one player alone
export const NOTE = { full: 'There is no room left in there', nokey: 'Locked. The key lies in a drawer close by', nofuse: 'You need a fuse. Look into the drawers', cough: 'You had to cough. Come out before somebody looks', clink: 'Careful, that made a noise', seen: 'You have been seen', pulled: 'You have been pulled out', you: 'The neighbours have got you. Now you are one of them' };
// What to do next: the sign, what, and how
export const STEP = {
  lie: ['help', 'Hold on', 'Somebody can help you up'], sit: ['ear', 'Do not make a sound', 'Come out when it is quiet again'], hide: ['hide', 'Hide', 'In a cupboard, under a bed, behind a curtain'], chased: ['run', 'Run, then hide', 'They must not see where you go in'], hunter: ['torch', 'Something is close', 'Your light makes it slow'], aside: ['hide', 'Out of the way', 'The scooter is coming. Hide, or stand close to a wall'],
  hold: ['hold', 'Hold the door', 'Push together until the collector gives up'], board: ['heli', 'Get in', 'The helicopter does not wait for long'], light: ['torch', 'Keep them off', 'They cannot stand the light of your torch'], still: ['still', 'Do not move', 'Wait until the music goes on'], run: ['run', 'Run', 'Do not stop before the stairs'], flee: ['run', 'Out of this room', 'She never leaves it'], look: ['eye', 'Keep looking at them', 'Sheets only move when nobody looks'],
  tiptoe: ['low', 'Tiptoe', 'Crouch. They wake up from noise'], plank: ['jump', 'Stay out of the water', 'Jump from plank to plank'], seekkey: ['key', 'Find the key', 'It lies in a drawer close by'], seekfuse: ['fuse', 'Find the fuses', ''], key: ['key', 'Unlock the door', 'You have the key'], fuse: ['fuse', 'Put the fuse in', 'The box hangs on the wall'], code: ['code', 'Find the number', 'Three red numbers are on the walls. The dots say which one comes first'], lever: ['lever', 'Pull the lever', 'It opens the shutter'], valve: ['valve', 'Close the valves', ''], wait: ['people', 'Wait for the others', 'The stairs are safe'],
};
export const TIPS = ['Running can be heard through a door', 'The stairs are safe. Your torch fills up there', 'Drawers hold batteries, tea, crackers and first aid', 'Two can share a wardrobe', 'Stay together, but not in a heap', 'A cracker in a corner buys you ten seconds', 'Whoever is out wakes up at the next stairs'];

// ---------------------------------------------------------------- after a match, and the line in the group while it is on. g: what one player sees
const crew = (g) => g.parts?.crew || [], out = (g) => crew(g).filter((c) => c[0] === 'safe').length, front = (g) => g.parts?.dr?.[0] ?? 0;
export function headline(g) {
  const n = out(g), N = g.N; if (g.mode === 'endless') return `${front(g)} doors`; if (g.mode === 'hunt') return g.won === 'zombies' ? 'Everybody has turned' : n === 1 ? 'The last one human got out' : 'The humans got out';
  return !n ? 'Nobody saw the roof' : n === N ? (N === 1 ? 'You made it out' : 'Everybody got out') : `${n} of ${N} got out`;
}
export function why(g) {
  const d = front(g), last = g.last; if (g.mode === 'endless') return d > (g.best || 0) && d > 5 ? 'A new best for this group' : g.best ? `The best of this group is ${g.best}` : 'The night goes on without you'; if (g.mode === 'hunt') return g.won === 'zombies' ? `Nobody human was left at door ${d}` : 'The helicopter is in the air'; if (out(g)) return out(g) === g.N ? 'The sun is coming up over Shanti Heights' : 'The helicopter could not wait any longer'; return g.why === 'time' ? 'The night is over and the gates stay locked' : g.why === 'missed' ? 'The helicopter left without you' : `The neighbours got you at door ${d} of ${last}`;
}
export function score(g, i) { const s = g.stat?.[i], c = crew(g)[i]; if (!s || !c) return ''; const l = [c[0] === 'safe' ? 'Got out' : `Door ${c[2]}`]; if (s.helped) l.push(`${s.helped} helped up`); if (s.found) l.push(times(s.found, 'drawer')); if (g.mode === 'hunt' && s.caught) l.push(`${s.caught} caught`); return l.join(' · '); }
export function now(g) { const c = crew(g), up = c.filter((x) => !x[0]).length, d = front(g); if (g.phase !== 'play') return 'Before the doors open'; return `Door ${d}${g.last ? ` of ${g.last}` : ''}. ${up} of ${g.N} on their feet`; }
// For the page with the result: who did what best
export function awards(g) {
  const S = g.stat || [], best = (k, min, name, say) => { let b = -1; S.forEach((s, i) => { if (s[k] >= min && (b < 0 || s[k] > S[b][k])) b = i; }); return b < 0 ? null : { i: b, name, text: say(Math.round(S[b][k])) }; };
  return [best('helped', 1, 'Best neighbour', (n) => `Helped ${times(n, 'friend')} up`), best('first', 3, 'First through the door', (n) => `Opened ${times(n, 'door')}`), best('found', 3, 'Light fingers', (n) => `Went through ${times(n, 'drawer')}`), best('hidden', 3, 'Never seen', (n) => `Hid ${times(n, 'time')}`), best('noise', 8, 'Loudest feet', (n) => `Made noise ${times(n, 'time')}`), best('downs', 2, 'Hard to keep down', (n) => `Went down ${times(n, 'time')}`), best('caught', 1, g.mode === 'hunt' ? 'The best zombie' : 'Popular with the neighbours', (n) => (g.mode === 'hunt' ? `Caught ${times(n, 'friend')}` : `Was caught ${times(n, 'time')}`))].filter(Boolean);
}
