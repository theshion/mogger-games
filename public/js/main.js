// The app: connection, home, tables, results. The boards live in paw.js, air.js, uno.js, ludo.js, snakes.js and mafia.js.
import { $, h, fill, icon, ava, tg, initData, buzz, sheet, closeSheet, toast, ask, sfx, soundOn, setSound, tile, wait } from './ui.js';
import * as paw from './paw.js';
import * as uno from './uno.js';
import * as ludo from './ludo.js';
import * as snakes from './snakes.js';
import * as mafia from './mafia.js';
import * as air from './air.js';
import * as airGuide from './airguide.js';
import { ITEMS, DAILY, PACKS } from './store.js';
import { nth } from './ranks.js';
import * as cutline from './show/client.js';
import * as hollow from './hollow.js';
import * as last from './last.js';
import * as respawn from './respawn.js';
import * as act from './act.js';
import * as gallery from './gallery.js';
import * as quiet from './quiet.js';
import * as sides from './sides.js';
import * as hall from './hall.js';
import { steer, focusOn } from './keys.js';
import { canFill, filled, onFill, swap, enter, leave as shrink } from './wide.js';

const BOARDS = { paw, air, uno, ludo, snakes, mafia };
const app = $('#app'), query = new URLSearchParams(location.search);
BOARDS.hollow = hollow;
BOARDS.last = last;
BOARDS.cutline = cutline;
BOARDS.respawn = respawn;
BOARDS.act = act;
BOARDS.gallery = gallery;
BOARDS.quiet = quiet;
const S = { me: null, games: null, phrases: [], times: [], online: 0, link: '', tab: 'play', room: null, resume: null, mode: {} };
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// ---------------------------------------------------------------- connection
let ws, tries = 0, dead = false, first = true, lastPong = 0;
const table = (code) => { try { const c = sessionStorage.getItem('back'); if (code) sessionStorage.setItem('back', code); else sessionStorage.removeItem('back'); return c || undefined; } catch { return undefined; } }; // where to go on after the app has loaded itself again
export function send(m, quiet) { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); else if (!quiet) toast('Connecting again, one moment'); }
function connect() {
  if (dead) return;
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  const mine = ws;
  ws.onopen = () => {
    const start = first ? tg()?.initDataUnsafe?.start_param || query.get('start') || '' : '';
    ws.send(JSON.stringify({ t: 'hello', init: initData(), guest: query.get('guest') || undefined, start, back: first ? table() : S.room?.code }));
  };
  ws.onmessage = (e) => { if (mine === ws) { lastPong = Date.now(); on(JSON.parse(e.data)); } };
  ws.onclose = () => {
    if (mine !== ws || dead) return;
    if (S.me) banner(true);
    setTimeout(connect, Math.min(400 * 2 ** tries++, 6000));
  };
}
setInterval(() => { if (ws?.readyState === 1 && S.me) { if (lastPong && Date.now() - lastPong > 25000) ws.close(); else send({ t: 'ping' }); } }, 9000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && ws?.readyState > 1) { tries = 0; connect(); } });
function banner(show) { $('#lost')?.remove(); if (show) app.prepend(h('div.warn', { id: 'lost' }, 'Connection lost, trying again')); }

function on(m) {
  if (m.t === 'w') return game?.board.snap?.(m); // where everybody is, many times a second
  if (m.t === 'ready') {
    if (S.build && m.build !== S.build) { if (S.room) table(S.room.code); return location.reload(); } // the server was updated while this app was open
    S.build = m.build; tries = 0; banner(false);
    m.me.at = performance.now(); Object.assign(S, { me: m.me, games: m.games, phrases: m.phrases, times: m.times, stars: m.stars, online: m.online, link: m.link });
    const start = first ? tg()?.initDataUnsafe?.start_param || query.get('start') || '' : '';
    if (first || !S.room) home();
    else S.room.waiting = true; // the server puts us back at the table, or it is gone
    if (first && /^o_/.test(start) && S.games[start.slice(2)]) pick(start.slice(2));
    first = false;
    if (S.room) setTimeout(() => { if (S.room?.waiting) { S.room = null; game = null; home(); toast('That table is gone'); } }, 1500);
  } else if (m.t === 'login') {
    dead = true;
    fill(app, h('div.boot', null, h('img', { src: '/img/bot.jpg', alt: '' }), h('div.logo', null, 'Mogger', h('br'), 'Games'), h('p.empty', null, 'Open the game from the bot in Telegram, so your friends can see who is playing.')));
  } else if (m.t === 'room') { S.resume = null; room(m); }
  else if (m.t === 'closed') { S.room = null; game = null; closeSheet(); home(); send({ t: 'me' }); if (m.text) toast(m.text); }
  else if (m.t === 'resume') { S.resume = m; if (!S.room) home(); }
  else if (m.t === 'err') { toast(m.text); buzz('error'); if (S.room?.waiting) { S.room = null; game = null; home(); } }
  else if (m.t === 'say') bubble(m);
  else if (m.t === 'invoice') pay(m.url);
  else if (m.t === 'me') { S.me = m.me; S.me.at = performance.now(); S.online = m.online; if (!S.room) home(); }
  else hall.on(m);
}

// ---------------------------------------------------------------- telegram around the app
const BARS = { paw: '#080909', air: '#04100d', home: '#0b0b0c', uno: '#0a0228', ludo: '#1b2a99', snakes: '#0b0c0f', mafia: '#0d0d0e', day: '#e6e2d6' };
const paintBars = (c) => { const t = tg(); try { t?.setHeaderColor?.(c); t?.setBackgroundColor?.(c); t?.setBottomBarColor?.(c); } catch { /* old Telegram */ } };
BARS.cutline = '#090e13';
BARS.hollow = '#060606';
BARS.last = '#08090a';
BARS.respawn = '#0b1018';
BARS.act = '#080b09';
BARS.gallery = '#1d1636';
BARS.quiet = '#0a0c0b';
function light(day) { if ((document.body.dataset.at === 'day') === day) return; day ? document.body.dataset.at = 'day' : delete document.body.dataset.at; paintBars(BARS[day ? 'day' : 'mafia']); }
function chrome() {
  const t = tg(), w = S.room?.game || 'home';
  document.body.dataset.w = w; delete document.body.dataset.at;
  paintBars(BARS[w]);
  if (!t) return;
  const back = !!S.room || S.tab !== 'play', playing = S.room?.phase === 'play' && S.room.you >= 0;
  try {
    back ? t.BackButton.show() : t.BackButton.hide();
    playing ? t.enableClosingConfirmation() : t.disableClosingConfirmation();
  } catch { /* old Telegram */ }
}
function goBack() {
  if (closeSheet()) return;
  if (S.room) leave(); else if (S.tab !== 'play') { S.tab = 'play'; home(); }
}
async function leave() {
  if (S.room?.phase === 'play' && S.room.you >= 0 && !S.room.safe && !(await ask('Leave this game?', 'The computer plays on for you and you get no XP.', 'Leave'))) return;
  if (!S.room) return;
  send({ t: 'leave' });
  S.room = null; game = null; home(); send({ t: 'me' });
}
const share = (code) => {
  const url = `${S.link}r_${code}`, t = tg(), text = `Come and play ${S.games[S.room.game].title} with me`;
  buzz('tick');
  if (t?.openTelegramLink && t.initData) t.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`);
  else copy(url);
};
async function copy(text) { try { await navigator.clipboard.writeText(text); toast('Copied'); } catch { toast(text); } }

// ---------------------------------------------------------------- home
function home() {
  if (S.room) return;
  chrome(); shrink();
  const old = $('.scroll', app), keep = old && app.dataset.at === S.tab ? old.scrollTop : 0;
  const lv = S.me.level;
  fill(app,
    h('div.head', null, ava(S.me, 44), h('div.grow', null, h('div.cut', null, h('b', null, S.me.name)), h('div.rk-sub', null, hall.die(hall.side(lv.n)), h('span.cut', null, `Level ${lv.n} · ${S.online} online`)), h('div.bar', null, h('i', { style: { width: `${(lv.have / lv.need) * 100}%` } }))), h('button.coins', { 'aria-label': 'Store', onclick: () => tab('store') }, h('img', { src: '/img/item-coin.webp', alt: '' }), S.me.coins), fullBtn(), soundBtn()),
    h('div.scroll', null, S.tab === 'play' ? playTab() : S.tab === 'rank' ? hall.view() : S.tab === 'store' ? storeTab() : meTab()),
    h('nav.tabs', null, [['play', 'Play'], ['rank', 'Ranks'], ['store', 'Store'], ['me', 'Profile']].map(([k, t]) => h('button', { cls: S.tab === k ? 'on' : '', onclick: () => tab(k) }, icon(k), t))),
  );
  app.dataset.at = S.tab;
  $('.scroll', app).scrollTop = keep;
  hall.news();
}
function tab(k) { S.tab = k; buzz('tick'); if (k === 'rank') hall.load({ fresh: true }); if (k === 'me' || k === 'store') send({ t: 'me' }); home(); }
function soundBtn() { const b = h('button.icon', { 'aria-label': 'Sound', onclick: () => { setSound(!soundOn()); fill(b, icon(soundOn() ? 'sound' : 'mute')); toast(soundOn() ? 'Sound on' : 'Sound off'); } }, icon(soundOn() ? 'sound' : 'mute')); return b; }

// The whole screen, only on a computer.
const paintFull = (b) => { b.setAttribute('aria-label', filled() ? 'Leave full screen' : 'Full screen'); fill(b, icon(filled() ? 'small' : 'full')); return b; };
const fullBtn = () => canFill() && paintFull(h('button.icon.wide', { onclick: () => { buzz('tick'); swap(); } }));
onFill(() => document.querySelectorAll('.icon.wide').forEach(paintFull));

function playTab() {
  const input = h('input', { placeholder: 'Table code', maxlength: 12, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'Table code', onkeydown: (e) => e.key === 'Enter' && go() });
  const go = () => { if (input.value.trim()) send({ t: 'join', code: input.value }); else input.focus(); };
  return [
    S.resume && h('button.resume', { onclick: () => send({ t: 'join', code: S.resume.code }) }, h('img', { src: `/img/${S.resume.game}-t.jpg`, alt: '' }), h('div.grow', null, h('b', null, 'Back to your table'), h('span.small', null, `${S.games[S.resume.game].title} · ${S.resume.code}`)), icon('play')),
    hall.strip(),
    h('div.tiles', null, Object.entries(S.games).map(([k, g]) => h('button.tile', { 'data-w': k, onclick: () => pick(k) }, h('b', null, g.title), h('span', null, `${g.min} to ${g.max} players`)))),
    h('div.code', null, input, h('button.btn', { onclick: go }, 'Join')),
  ];
}

function pick(k) {
  const g = S.games[k];
  S.mode[k] ||= k === 'air' && g.modes.easy ? 'easy' : 'classic';
  const draw = () => {
    const go = (kind, n, level, more) => { closeSheet(); buzz(); send({ t: 'create', game: k, mode: S.mode[k], kind, players: n, level, ...more }); };
    const low = () => g.modes[S.mode[k]].least || g.min;
    const bots = () => k === 'cutline' ? go('bots', 30) : g.levels ? sheet([h('h2', null, 'How good should they be?'), h('div.list', null, g.levels.map(([a, b], i) => h('button.opt', { onclick: () => go('bots', undefined, i) }, h('div.grow', null, h('b', null, a), h('div.small.dim', null, b)), icon('play')))), h('button.btn', { style: { 'margin-top': '10px' }, onclick: () => go('friends', undefined, undefined, g.random && { random: false }) }, g.random ? 'Choose the sides first' : 'Choose the teams first')], { w: k }) : (g.modes[S.mode[k]].seats || g.crowd ? go('bots') : sheet([h('h2', null, 'How many players?'), h('div.nums', null, Array.from({ length: g.max - low() + 1 }, (_, i) => h('button.btn', { onclick: () => go('bots', low() + i) }, low() + i))), h('p.small', null, 'You and the computer')], { w: k }));
    fill(box,
      h('div.tile', { 'data-w': k }, h('b', null, g.title), h('button.how', { onclick: () => howTo(k) }, icon('rules'), 'How to play')),
      k === 'air' && h('button.air-practice', { onclick: () => airGuide.practice(() => { S.mode.air = 'easy'; pick(k); }) },
        icon('play'), h('div.grow', null, h('b', null, 'Practice karo'), h('span', null, '3 examples · Akele khelo · Koi timer nahi'))),
      ...Object.entries(g.modes).map(([id, x]) => h('button.mode', { cls: id === S.mode[k] ? 'on' : '', onclick: () => { S.mode[k] = id; buzz('tick'); draw(); } }, h('i'), h('div.grow', null, h('b', null, x.name), h('span', null, x.about)))),
      h('div.acts', null,
        [['quick', 'bolt', 'Quick match', () => go('quick')], ['friends', 'duo', 'With friends', () => go('friends')], ['bots', 'chip', 'Computer', bots]].map(([id, pic, name, f]) => h('button.btn.go', { cls: id, onclick: f }, icon(pic), name))),
    );
  };
  const box = sheet([], { w: k });
  draw();
}

function pay(url) {
  const t = tg();
  if (!t?.openInvoice) return toast('Update Telegram to pay with Stars');
  t.openInvoice(url, (s) => { if (s === 'paid') { toast('Coins are on the way'); buzz('success'); } else if (s === 'failed') toast('The payment did not go through'); });
}
function storeTab() {
  const m = S.me, off = m.bag.off || [];
  return [
    h('div.tile', { 'data-w': 'home' }, h('b', null, 'Store'), h('div.shopt', null, 'Take something along to your next Mafia table. It is used up only when it helps you.')),
    m.daily && h('button.daily', { onclick: () => { buzz('success'); sfx('item'); send({ t: 'daily' }); } }, h('img', { src: '/img/item-coin.webp', alt: '' }), h('div.grow', null, h('b', null, `${DAILY} coins for today`), h('span', null, 'Come back tomorrow for more')), h('span.take', null, 'Take')),
    h('div.goods', null, Object.entries(ITEMS).map(([k, x]) => {
      const have = m.bag[k] || 0, short = x.price - m.coins;
      return h('div.good', null, h('img', { src: `/img/item-${k}.webp`, alt: '' }), h('div.grow', null, h('b', null, x.name), h('p', null, x.about),
        h('div.row', null, h('button.btn.red', { disabled: short > 0, onclick: async () => { if (await ask(`Buy ${x.name}?`, `It costs ${x.price} of your ${m.coins} coins.`, 'Buy')) { send({ t: 'buy', item: k }); sfx('item'); buzz('success'); } } }, short > 0 ? `${short} coins to go` : `${x.price} coins`),
          have > 0 && h('button.have', { cls: off.includes(k) ? '' : 'on', 'aria-label': off.includes(k) ? 'Turn on' : 'Turn off', onclick: () => { buzz('tick'); send({ t: 'use', item: k }); } }, h('span', null, `You have ${have}`), h('i.sw')))));
    })),
    S.stars && [h('h2.sec', null, 'Get coins'), h('div.packs', null, PACKS.map((p, i) => h('button.pack', { onclick: () => send({ t: 'pay', i }) }, h('img', { src: '/img/item-coin.webp', alt: '' }), h('b', null, p.coins), h('span', null, `${p.stars} Stars`)))), h('p.small.dim', { style: { 'margin-top': '10px' } }, 'Coins are only for this game and cannot be turned back into money. A question about a payment? Send /paysupport to the bot.')],
    h('h2.sec', null, 'How to get coins'),
    h('div.list', null, [['Win No Respawn, Last Alive, Hollow, Dead Air or Mafia', '+50'], ['Win any other game', '+25'], ['Play a game to the end', '+6'], ['Come by every day', `+${DAILY}`], ['Finish a week in the top ten', '+75 to +500']].map(([a, b]) => h('div.li', null, h('div.grow', null, a), h('b', null, b)))),
    h('p.small.dim', { style: { margin: '10px 0' } }, 'Full coins need at least two people at the table.'),
  ];
}

const HOW = {
  paw: ['Steal the most gems across all raids. Everyone plays at once.', ['Scout', 'Tap a planet to lock your secret route. Its number is the loot for EACH cat. The limit is how many can land safely.'], ['Stay or jump', 'The scan shows how many cats picked each planet, including you. Tap your planet again for a stay bonus or jump to another one. Nobody sees the switches until landing.'], ['Ghost Ping mode', 'Arm your ping before picking a vault. It adds a fake cat to that scan, even if you jump away. It never counts at landing. Each player gets one per match.'], ['Landing', 'Over the limit? Everyone there gets zero. Empty and busted vaults gain 3 extra gems for the next raid, or 6 in Gold rush. Base loot and limits rotate.'], ['Timeout', 'Your autopilot picks a route if you miss the scan, then stays if you miss the jump. Tied leaders share the win.']],
  air: ['Signal is your team’s battery. One or more ghosts want it to reach zero.', ['Your goal', 'Keep the signal above zero until the last round. Good work brings it up, mistakes bring it down, and it also fades a little every round.'], ['Every round', 'First, tap the name you think most people will pick. This is not a vote. Follow the next task on your phone. The steps are shown before each round.'], ['Radio desk', 'In a radio round, read the top order out loud or send it with the arrow. If you see its button, press it. Ghosts can block a player.'], ['Clues', 'When somebody was blocked, you see a few names. The ghost is always one of them. Compare the clues.'], ['The vote', 'From round 2 on you vote. If more than half tap the same name, that person is out. A wrong vote costs 15 signal.'], ['No microphone', 'Use the text box, or the arrow next to your order.'], ['In a group', 'Tap Join under the table message and play right there with buttons, without the app.']],
  mafia: ['The mafia hides among you. At night it picks somebody, by day the town talks and votes somebody out.', ['Night', 'Tap the person you want to visit, if your role has work to do.'], ['Day', 'Talk. Who is too quiet, who is too sure?'], ['Vote', 'Most votes and you are up, then the town says out or keep. A tie saves you.'], ['The town wins', 'when the mafia and the Maniac are gone.'], ['The mafia wins', 'when it is half of the town.'], ['Asleep', 'Miss two votes in a row and you leave the game.']],
  uno: ['Match the card on the pile by colour, number or sign. No match? Draw one.', ['Skip', 'The next player sits out.'], ['Reverse', 'The direction turns around.'], ['+2 and +4', 'The next player draws and loses the turn. In Stack mode they can pass it on.'], ['Wild', 'Fits on anything, you pick the colour.'], ['Uno', 'Press Uno when you go down to one card. If you forget and someone catches you, you draw two.'], 'First with an empty hand wins.'],
  ludo: ['Roll a six to bring a token out, then take it all the way around to the centre.', ['Another roll', 'You get one for a six, a capture and a token that reaches home. Three sixes in a row lose the turn.'], ['Capture', 'Land on a token of another colour and it goes back to its yard.'], ['Safe squares', 'Nobody can be captured on a star or a start square.'], ['Home', 'You need the exact number to finish.'], ['5 to 12 players', 'The board gets bigger, with a yard for each of you. Everybody has four tokens, and only a six brings one out. The game ends when three players are home, or after an hour. Then the player who got furthest wins. The house rule Short game and the mode Quick are faster.']],
  snakes: ['Roll, walk, and be the first on square 150. The map has five floors, from the pit up to the sky.', ['Ladders', 'Take you up.'], ['Snakes', 'Take you down.'], ['A six', 'You roll again. Three in a row lose the turn.'], ['The last square', 'Rolled too much? You bounce back.'], ['Whole map', 'The map follows whoever moves. Drag it to look around, or tap Whole map.'], ['Small board', 'A house rule for the old board with 100 squares, a shorter game.'], ['Power-ups', 'Walk onto one to keep it, up to three. Use one before you roll.']],
};
HOW.cutline = [
  'Take a seat with up to 29 friends. Empty seats go to computer runners. Each round opens with a flyover and a countdown.',
  ['Move', 'Use the left stick and drag the view to turn. On a computer, use WASD or arrows and drag with the mouse. Space jumps. E shoves a runner in front of you. Only a mouse? Hold the stick and jump with the right button.'],
  ['Score', 'Race as far as you can, then run another lap. On open floors, stay alive and collect amber flares. A mistake costs 12 points and sends you back.'],
  ['Qualify', 'Finish above the cut. Three mistakes can knock you out early while there are spare runners. On the roof, early cuts start in the last 26 seconds.'],
  ['Ghosts', 'Follow the pointer and collect blue flares. The best ghost with a flare returns for the next round. Ghosts cannot shove or change the floor.'],
  ['One life', 'One mistake and you stay a ghost. The last runner wins.'], ['Points', 'No eliminations. Your points add up across all seven rounds.'],
];
HOW.hollow = ['A night in an old hotel. Everybody walks around at the same time, but one of you is Hollow: a ghost is inside.',
  ['Walk', 'Put your thumb anywhere on the screen and drag. On a computer, use WASD or arrows, or click where you want to go. The keys for the buttons are on the buttons, M opens the map.'], ['Guests', 'The gold signs are your work. Stand there and press Work. When all the work is done, you win.'],
  ['The Hollow', 'Looks like everybody else. Alone with somebody it can take them. It can also walk through mirrors and curse the hotel. A taking makes a thud that is heard in the next rooms.'],
  ['A borrowed face', 'For 20 seconds the Hollow can look like any guest it picks, with the name too. So the one you saw may be innocent. Two of the same person? One of them is Hollow. Whoever sees the face change knows everything.'],
  ['Footprints', 'After a taking, the Hollow leaves black footprints for a few seconds. They do not tell who it was, but they tell where it went. Careful: a ghost can make false ones behind anybody.'],
  ['Report', 'You found somebody on the floor? Press Report. Everybody comes together, talks and votes one person out.'], ['Bell', 'No body, but you saw something? Ring the bell in the lobby, once a night.'],
  ['When you are taken', 'You are an evil ghost now. You know who is Hollow, and you win and lose with them. Nobody has to be muted: talk in the voice chat as if you were still alive, and blame the wrong people. Until your body is found, nobody knows.'],
  ['What a ghost can do', 'Put footprints behind a guest, haunt somebody, point somebody out to the Hollow, make the lights of a room blink, slam doors, make work jump about, and fake a thud. Everything costs will, which comes back with time. Ghosts can not take anybody and can not vote.'],
  ['Salt', 'Ghosts can do nothing in a room for a while after somebody has drawn the salt circle there. The Medium sees ghosts that are close, and knows false footprints.'],
  ['When you are voted out', 'You stay with the guests. You do not learn who is Hollow and you do not see anybody, but you can turn the light back on and open a valve now and then.'], ['Lights out', 'Go to the Power room and turn all switches up.'], ['Freezing', 'Two valves, in the Kitchen and the Boiler room, have to be opened within 60 seconds, both at nearly the same time.'],
  ['Guests win', 'When all the work is done (what the dead left undone falls away), every Hollow is out, or dawn comes.'], ['The Hollow wins', 'When it is as many as the guests, or the hotel freezes.'], ['Infected', 'No votes: whoever is caught hunts too. Slam doors and last until dawn.']];
HOW.last = ['A show for up to 30 contestants in ten arenas. After each round some are out. The last one alive wins.',
  ['Move', 'Left thumb walks, drag on the right side to look around. On a computer, use WASD or arrows and drag with the mouse. Space jumps, E shoves. Only a mouse? Drag on the left side to walk and jump with the right button.'], ['Jump and shove', 'Two buttons on the right. A shove throws whoever stands in front of you, best near an edge.'],
  ['Every round is different', 'Name and rule are shown before it starts. The top left tells how many places are left.'],
  ['Out is not the end', 'You run on as a ghost. The best ghosts of a round come back to life.'], ['The final', 'A roof in a storm that breaks apart. Push the others off and stay on.'],
  ['Points', 'In this mode nobody is ever out. Every round gives up to 100 points, the final 200.'], ['One life', 'Every fall is final and no ghost comes back.'],
  ['The crowd', 'You can start alone. Computer players fill the empty places and drop out like everybody else.'], ['On a computer', 'W, A, S and D walk, space jumps, E shoves, the mouse looks around.']];
HOW.respawn = ['A shooter with one life a round, in a meme park or in an old desert city. The last team standing wins the round, and nobody comes back before the next one.',
  ['Before a round', 'Take one of the cards, a weapon and a tool. All of them are free from the first round. Cards stay with you for the whole match, and whoever lost gets four to choose from.'],
  ['On a phone', 'Your left thumb runs, your right thumb looks around. Your weapon fires by itself when the crosshair is on somebody. The big button fires too. You can turn all of this off in the settings.'],
  ['On a computer', 'W, A, S and D run, the mouse aims and fires, space jumps, shift slides, E uses your tool, R reloads, M opens the map. The keys minus and plus change how fast the mouse turns you. Only a mouse? The right button runs forward, the wheel jumps and slides, the middle button uses the tool.'],
  ['Moving fast', 'Slide while you run, jump out of the slide, and jump at a ledge to pull yourself up. Roofs are open to everybody.'],
  ['Down', 'In a team you are not out at once. For a whole minute a teammate can pick you up by standing close to you.'],
  ['The meme park', 'The map to start with. Nine places where everything is far too big: a pigeon in sneakers, a glass of chai with biscuits as stairs, a maze of phones, a lake of golgappa, a buffalo with headphones. Neon light and short ways, so somebody is always near.'],
  ['The old city', 'The host can choose it in the lobby. Eighteen places, from the old stepwell to a railway station, a fort, a lake and a fair. Every round is somewhere else. Cloth roofs throw you up when you jump on them.'],
  ['The storm', 'After half a minute the sand closes in. Stay inside the circle on your map. If it catches you, run straight back in: it takes little health at first and more with every circle.'],
  ['The supply crate', 'A big lantern lowers a crate, a yellow sign shows where. Whoever reaches it first gets 50 extra health, a full magazine and the tool back.'],
  ['The modes', 'Team elimination: first to five rounds. Short match: first to three. Last one standing: everybody alone on the whole map. Squads: teams of three. Winner stays: one against one while the others watch.'],
  ['Teams', 'Pick your team in the lobby. Teams can be of any size, so all of you can also play together against the computer.'],
  ['Computer players', 'They take the free places. The host chooses how good they are, all of them or one by one: Easy, Normal, Hard or Unbeatable. You can also start alone.']];
HOW.act = ['Hide and seek on a film lot at night, for up to 16. Hiders turn into any thing they see, and the night crew looks for them with an air gun.',
  ['Who seeks', 'The game draws it at the start of every round and tells you in big letters: You are a hider, or You are a seeker. If you would rather pick your sides yourselves, the host taps We choose in the lobby.'],
  ['Hiding', 'You have 30 seconds. Point at a thing and press the big button, and you look exactly like it. Walk to a place where it fits and let go: you stand still by yourself, with your back to the wall.'],
  ['Points', 'Every second you stay hidden pays. Big things pay more than small ones, and it pays more while somebody of the crew is close. Whoever is never caught gets 60 points extra.'],
  ['Whistles', 'Every 30 seconds, more often with few players, everybody who is hidden whistles by itself, and the crew hears from where. Whistle yourself when somebody is far away and you get points for it. Dares are small tasks for extra points.'],
  ['One shot', 'The gun of the crew shoots air. Whatever it hits flies away. If it was you, you are caught at once, and you are on the crew from then on.'],
  ['The crew', 'Look for what does not belong there, and shoot it. You have 6 shots, and one comes back every 4 seconds. A real thing costs you the shot, a player gives you 2 back.'],
  ['Tricks and tools', 'Hiders pick one trick: a copy of themselves, a swap, darkness, a whistle from somewhere else, a dash or a crew jacket. The crew picks a tool: a microphone, a megaphone, a wind machine, motion lights, a full drum or a count of who is near.'],
  ['The lot', 'Sixteen places, from a western street and a jungle temple to a moon base, a diner, a giant desk and a tiny city. Some of them close while you play, and you hear about it 20 seconds before.'],
  ['On a phone', 'Your left thumb walks, your right thumb looks around. A short tap on a thing turns you into it, or shoots at it. You can hold the phone upright or on its side.'],
  ['On a computer', 'W, A, S and D walk, the mouse looks and clicks. Space jumps, shift crouches, E uses the trick or the tool, F whistles, Q and R or the wheel turn you, X puts the green suit back on, M opens the map. Only a mouse? Hold the right button to walk. The keys minus and plus change how fast the mouse turns you.'],
  ['The modes', 'Full shoot: three rounds, and nobody has to seek twice before everybody had a turn. Short take: two short rounds. Last one hidden: one long round, whoever is found helps to seek. Lights out: two rounds in the dark.'],
  ['Computer players', 'They take the free places on both sides. The host chooses how good they are, all of them or one by one. You can also start alone.']];
HOW.gallery = ['An art robbery for up to 12. Thieves walk among a hundred visitors and swap real paintings for fakes they paint by hand. Security has to find them in the crowd.',
  ['Who is who', 'The game draws it and tells you in big letters before the doors open. If you would rather pick your sides yourselves, the host taps We choose in the lobby.'],
  ['The job', 'Find a camera, paints, a craft knife, tape and a blank canvas in drawers, desks and lockers. Photograph a painting, paint a fake, cut out the real one, hang the fake in its place and carry the roll to the van. A line on the screen always says what comes next.'],
  ['Your fake', 'It has to match the photo by at least 60 percent, and a number shows how close you are. A stall in the restroom is the quietest place to paint.'],
  ['The empty frame', 'Once the real one is cut out you have 14 seconds to hang the fake. After that the alarm rings, and security sees the painting glow through the walls for a while. You can still run for it.'],
  ['Staying calm', 'Walk, look at the art, sit down, read the flyer. Running can be heard, and a visitor who sees you at work calls security.'],
  ['The van', 'It waits outside, in another place each time. Security cannot see it.'],
  ['Security', 'Look for whoever does not behave like a visitor, grab them and carry them to the yellow ring in the security room. An innocent visitor costs a strike, and the whole gallery panics.'],
  ['Caught', 'Tap fast to break free. In the cell, solve the sliding picture and leave through the vent. A friend with a keycard can open the door, too, and a keycard comes out of the pocket of a guard, from behind.'],
  ['Who wins', 'The thieves, as soon as enough paintings are in the van or security has no strikes left. Security, when the museum closes or the whole crew sits in the cell.'],
  ['Talking', 'Your microphone is off until you turn it on. Then everybody close to you hears you, the other side as well.'],
  ['On a phone', 'Your left thumb walks, your right thumb looks around, and the big button does what is written on it. You can hold the phone upright or on its side.'],
  ['On a computer', 'W, A, S and D walk, the mouse looks around, E or a click does what the sign says. Shift runs, space jumps, Q paints, F grabs, drops or throws, C hands something over, V talks, M opens the plan. Only a mouse? Hold the right button to walk. The keys minus and plus change how fast the mouse turns you.'],
  ['The modes', 'The big job: one round of 8 minutes. Quick job: 5 minutes, fewer paintings, and every thief brings two tools along. Quiet day: only 45 visitors, so it is much harder to hide.'],
  ['Your own rules', 'In the lobby the host can also set how many guards and paintings there are, how long it takes and how close a fake has to be.'],
  ['Computer players', 'They take the free places on both sides. The host chooses how good they are, all of them or one by one. You can also start alone.']];
HOW.quiet = ['A housing society at night, for up to 12. After eleven the neighbours are not themselves any more. All of you start in the basement and have to get through sixty doors, up to the helicopter on the roof.',
  ['The doors', 'Every door has a number and opens when you come close. Some are locked: find a key or fuses in the drawers, add up a number from the walls, shut valves or pull a lever. A line at the top always says what comes next. The building is a different one every night.'],
  ['Listen', 'You hear everything before you see it. A whistle, a delivery order, a humming in the next room: the group chat of the society tells you who is on the way.'],
  ['Hiding', 'In wardrobes, under beds, behind curtains, under tables. They must not see you go in. After 14 seconds you have to cough, so come out in time.'],
  ['Noise', 'Running can be heard through a door. Crouch, and nobody hears you. A cracker makes all of them look the other way.'],
  ['The torch', 'It runs on batteries and fills up on the stairs. Turn it off when somebody looks for light. On the roof it is all you have to keep them away.'],
  ['Who walks around', 'The night watchman, a delivery rider on a scooter, an aunty who hears every step, a collector at the door, a wedding band, a plumber under water, the sleepers of a hostel, sheets on a line, the whole society meeting, and the Secretary.'],
  ['Down', 'You are not out at once. For 45 seconds a friend can help you up. Whoever is out watches the others and wakes up when somebody reaches the next stairs.'],
  ['The stairs', 'Every fifth door leads to a staircase. Nobody follows you there. If all of you are down, you start again from the last stairs, two times in a night.'],
  ['Talking', 'Your microphone is off until you turn it on. Then everybody close to you hears you. There are also eight quick phrases.'],
  ['On a phone', 'Your left thumb walks, and runs when you push it further out. Your right thumb looks around, and the big button does what is written on it. You can hold the phone upright or on its side.'],
  ['On a computer', 'W, A, S and D walk, the mouse looks around, E or a click does what the sign says. Shift runs, C crouches, F switches the torch, 1 to 4 use your things, V talks, T opens the quick phrases, B shows the others a place. Only a mouse? Hold the right button to walk. The keys minus and plus change how fast the mouse turns you.'],
  ['The modes', 'The climb: sixty doors, about 15 minutes. Short climb: thirty. Last one human: behind the third door one of you turns into a neighbour and hunts the rest. Endless: there is no roof, and your group has a record to beat.'],
  ['Computer players', 'They take the free places. The host chooses how good they are. You can also start alone.']];
const howTo = (k) => k === 'air' && (S.room?.mode ?? S.mode.air) === 'easy'
  ? airGuide.help(S.room, S.room ? null : () => pick(k))
  : sheet([h('h2', null, `How to play ${S.games[k].title}`), HOW[k].map((p) => h('p', null, Array.isArray(p) ? [h('b', null, `${p[0]}: `), p[1]] : p)), k === 'mafia' && mafia.allRoles(), h('button.btn', { onclick: closeSheet }, 'Got it')], { w: k });

function meTab() {
  const m = S.me, sum = (k) => m.games.reduce((a, g) => a + g[k], 0);
  return [
    hall.mePart(m),
    h('div.stat', null, [[sum('played'), 'Played'], [sum('wins'), 'Won'], [m.best, 'Best streak']].map(([a, b]) => h('div', null, h('b', null, a), h('span', null, b)))),
    hall.myShelf(m),
    h('h2.sec', null, 'Games'),
    h('div.list', null, Object.entries(S.games).map(([k, g]) => { const x = m.games.find((y) => y.game === k) || { played: 0, wins: 0 }; return h('div.li', null, h('img', { src: `/img/${k}-t.jpg`, alt: '', width: 40, height: 40, style: { 'border-radius': '8px' } }), h('div.grow', null, h('b', null, g.title), h('div.small.dim', null, `${count(x.played, 'game')}`)), h('b', null, x.played ? `${Math.round((x.wins / x.played) * 100)}% won` : 'Not played')); })),
    m.last.length > 0 && [h('h2.sec', null, 'Last games'), h('div.list', null, m.last.map((r) => {
      // A saved result can outlive the game or mode that awarded it.
      const game = S.games[r.game], mode = game?.modes?.[r.mode]?.name;
      return h('div.li', null, h('div.num', null, r.place),
        h('div.grow', null, h('b', null, game?.title || 'Archived game'),
          h('div.small.dim', null, [mode, `${nth(r.place)} of ${r.players}`].filter(Boolean).join(' · '))),
        h('b', null, `+${r.xp} XP`));
    }))],
    h('h2.sec', null, 'Settings'),
    h('div.list', null, h('button.opt', { cls: m.hidden ? 'on' : '', onclick: () => send({ t: 'hide', on: !m.hidden }) }, h('div.grow', null, h('b', null, 'Hide me from ranks'), h('div.small.dim', null, 'Your name and picture stay out of the boards, and you win no trophies')), h('i.sw')),
      m.boost !== undefined && h('button.opt', { cls: m.boost ? 'on' : '', onclick: () => send({ t: 'boost', on: !m.boost }) }, h('div.grow', null, h('b', null, 'Boost in No Respawn'), h('div.small.dim', null, m.boost ? 'Everything is on. Only you see this' : 'Off. You still see where everybody is, and only you see this')), h('i.sw')),
      h('button.opt', { cls: m.quiet ? 'on' : '', onclick: () => send({ t: 'quiet', on: !m.quiet }) }, h('div.grow', null, h('b', null, 'No messages about ranks'), h('div.small.dim', null, 'No challenges, and the bot does not write when somebody passes you')), h('i.sw'))),
  ];
}

// ---------------------------------------------------------------- tables
let game = null; // the open board: { code, round, el, update }
function room(v) {
  const was = S.room;
  S.room = v;
  v.at = performance.now();
  if (!was || was.code !== v.code || was.phase !== v.phase) { closeSheet(); chrome(); }
  else if (v.game === 'air' && was.g?.step !== v.g?.step && $('.air-guide')) closeSheet();
  if (v.phase === 'lobby') { game = null; BOARDS[v.game].preload?.(v); return lobby(v); }
  if (!game || game.code !== v.code || game.round !== v.round) openGame(v);
  else game.push(v);
}

// The computer players of a crowd: they sit in the seats nobody has taken. Long rows end with how many more there are.
function computers(v, opt) {
  const n = v.size - v.seats.length, at = v.sizes.indexOf(v.size), can = v.host && !v.pub, less = can && v.sizes[at - 1], more = can && v.sizes[at + 1], show = v.cap > 12 ? Math.max(1, 6 - v.seats.length) : n, step = (to) => Math.abs(to - v.size);
  const face = (t, tag, x) => h('div.seat', null, h('div.ava.cpu', { style: { '--s': '56px' } }, t), h('div.nm', null, tag), h('div.tag', null, 'Computer'), x);
  const away = less && h('button.x', { 'aria-label': step(less) > 1 ? `Remove ${step(less)} computer players` : 'Remove a computer player', onclick: () => opt({ time: less }) }, icon('close'));
  return [Array.from({ length: Math.min(show, n) }, (_, i) => { const last = i === Math.min(show, n) - 1; return last && n > show ? face(`+${n - show + 1}`, 'More', away) : face(icon('chip'), `Player ${v.seats.length + i + 1}`, last && away); }),
    more && h('button.seat.none', { onclick: () => opt({ time: more }) }, h('div.ava', { style: { '--s': '56px' } }, icon('plus')), h('div.tag', null, step(more) > 1 ? `Add ${step(more)} computers` : 'Add computer'))];
}
function lobby(v) {
  const g = S.games[v.game], m = g.modes[v.mode], keep = $('.scroll', app)?.scrollTop || 0, free = v.cap - v.seats.length;
  const team = !!v.opts.team, need = m.seats || m.least || g.min, ready = v.seats.length >= need;
  const opt = (o) => { buzz('tick'); send({ t: 'opts', ...o }); };
  const seat = (s, i) => h('div.seat', null, h('div', { cls: s.on ? '' : 'off', style: { position: 'relative' } }, ava(s, 56, i === v.you ? 'ring' : ''), hall.tag(s)), h('div.nm.cut', null, s.name), h('div.tag', null, team ? `Team ${i % 2 ? 'B' : 'A'}` : s.host ? 'Host' : s.bot ? 'Computer' : s.on ? 'Ready' : 'Away'),
    v.host && i !== v.you && h('button.x', { 'aria-label': `Remove ${s.name}`, onclick: () => send({ t: 'kick', i }) }, icon('close')));
  fill(app,
    h('div.gbar', null, h('button.icon', { 'aria-label': 'Leave', onclick: leave }, icon('back')), h('div.t', null, h('b', null, g.title)), fullBtn(), h('button.icon', { 'aria-label': 'How to play', onclick: () => howTo(v.game) }, icon('rules'))),
    h('div.scroll', null, h('div.lob', null, h('div', null,
      v.pub ? h('p.note', { style: { 'text-align': 'center', margin: '14px 0' } }, 'Looking for players') : [tile(v.code.slice(0, 8)), h('div.two', null, h('button.btn.bone', { onclick: () => share(v.code) }, icon('share'), 'Invite'), h('button.btn', { onclick: () => copy(`${S.link}r_${v.code}`) }, icon('copy'), 'Copy link'))],
      v.game === 'air' && !v.pub && v.opts.easy && h('div.vc', null, h('img', { src: '/img/air-mic.webp', alt: '' }),
        h('div.grow', null, h('b', null, '1 Ghost chhupa hai'), h('p', null, ready ? 'Role kisi ko mat batana. Pehle round mein sirf ek naam chuno.' : '4 log chahiye. Invite bhejo ya Add computer dabao.'))),
      v.game === 'air' && !v.pub && !v.opts.easy && h('div.vc', null, h('img', { src: '/img/air-mic.webp', alt: '' }), h('div.grow', null, h('b', null, 'Share hints with your friends'), h('p', null, v.simple ? 'Someone is in the group chat. Play the slower rounds together.' : 'Every phone is different. Talk or use the text box.')), v.vc && h('button.btn', { onclick: () => { const t = tg(); t?.openTelegramLink ? t.openTelegramLink(v.vc) : open(v.vc); } }, 'Open')),
      v.random != null && sides.how(v, g, send),
      v.game === 'cutline' ? cutline.seats(v, send) : v.sides ? sides.lineup(v, g, send, () => S.room) : h('div.seats', null, v.seats.map(seat), g.crowd ? computers(v, opt) : Array.from({ length: Math.min(free, Math.max(8, Math.ceil((v.seats.length + 1) / 4) * 4) - v.seats.length) }, () => (v.host && !v.pub ? h('button.seat.none', { onclick: () => { buzz('tick'); send({ t: 'bot' }); } }, h('div.ava', { style: { '--s': '56px' } }, icon('plus')), h('div.tag', null, 'Add computer')) : h('div.seat.none', null, h('div.ava', { style: { '--s': '56px' } }), h('div.tag', null, 'Empty'))))),
      !v.pub && hall.aim(v),
      g.crowd && h('p.note', { style: { 'text-align': 'center', 'text-wrap': 'balance', margin: '2px 0 12px' } }, `${BOARDS[v.game].crowd?.(v) || `${v.size} contestants`}. ${v.size > v.seats.length ? 'Computer players make room when friends join' : 'No computer players'}`), v.sides && v.host && !v.pub && sides.levels(v, g, send)), h('div', null,
      v.pub ? h('div.mode.on', null, h('i'), h('div.grow', null, h('b', null, m.name), h('span', null, m.about))) : [
        h('h2.sec', null, 'Mode'),
        v.host ? h('div.chips', null, Object.entries(g.modes).map(([k, x]) => h('button.chip', { cls: k === v.mode ? 'on' : '', onclick: () => opt({ mode: k }) }, x.name))) : h('div.chips', null, h('span.chip.on', { style: { 'line-height': '38px' } }, m.name)),
        h('p.small.dim', { style: { margin: '8px 0 0' } }, m.about),
        v.game !== 'cutline' && !(v.game === 'air' && v.opts.easy) && [(v.host || !v.sides) && [h('h2.sec', null, g.timeName || 'Seconds a turn'),
        h('div.chips', null, (!g.crowd ? g.times || S.times : v.sizes.length < 9 ? v.sizes : [...new Set([v.sizes[0], ...g.times.filter((t) => v.sizes.includes(t))])]).filter((t) => v.host || t === (v.size || v.time)).map((t) => h('button.chip', { cls: t === (v.size || v.time) ? 'on' : '', disabled: !v.host, onclick: () => opt({ time: t }) }, t)))],
        g.choices && Object.entries(g.choices).flatMap(([k, c]) => { const now = v.opts[k] || 0, say = (x) => c.say[x] || (x ? `${x}${c.unit || ''}` : c.say[0]); return [h('h2.sec', null, c.name), h('div.chips', null, c.list.filter((x) => v.host || x === now).map((x) => h('button.chip', { cls: x === now ? 'on' : '', disabled: !v.host, onclick: () => opt({ pick: k, v: x }) }, say(x))))]; }),
        h('h2.sec', null, 'House rules'),
        h('div.list', null, Object.entries(g.rules).filter(([k]) => !(team && k === 'places') && (k !== 'quiet' || v.group)).map(([k, [a, b]]) => h('button.opt', { cls: v.opts[k] ? 'on' : '', disabled: !v.host, onclick: () => opt({ rule: k }) }, h('div.grow', null, h('b', null, a), h('div.small.dim', null, b)), h('i.sw'))))],
      ]))),
    h('div.foot', null, v.pub ? h('button.btn', { disabled: true, id: 'soon' }, 'Starting soon')
      : v.host ? h('div.row', null, team && v.seats.length > 2 && h('button.btn', { style: { width: '64px', padding: 0 }, 'aria-label': 'Mix teams', onclick: () => send({ t: 'mix' }) }, icon('mix')), h('button.btn.red.grow', { disabled: !ready, onclick: () => { buzz('medium'); send({ t: 'start' }); } }, ready ? 'Start the game' : `Needs ${count(need - v.seats.length, 'more player')}`))
        : h('button.btn', { disabled: true }, v.you < 0 ? 'The table is full, you are watching' : v.boss ? [h('span.cut', null, `Waiting for ${v.boss}`)] : 'Waiting for the host')),
  );
  $('.scroll', app).scrollTop = keep;
  tick();
}
let ticking;
function tick() {
  clearTimeout(ticking);
  const v = S.room, b = $('#soon');
  if (!b || !v?.starts) return;
  b.textContent = `Starts in ${Math.max(0, Math.ceil((v.starts - (performance.now() - v.at)) / 1000))}`;
  ticking = setTimeout(tick, 300);
}

// ---------------------------------------------------------------- playing
function openGame(v) {
  const g = S.games[v.game], title = h('div.t', null), stage = h('div.game');
  const sound = soundBtn();
  fill(app, h('div.gbar', null, h('button.icon', { 'aria-label': 'Leave', onclick: leave }, icon('back')), sound, title, h('button.icon', { 'aria-label': 'How to play', onclick: () => howTo(v.game) }, icon('rules')), !g.phased && h('button.icon', { 'aria-label': 'Say something', onclick: phrases }, icon('say'))), stage);
  const ctx = {
    root: stage, info: g, me: S.me, send, light,
    act: (m) => { if ((!me.queue.length && !me.busy) || m.a === 'uno' || m.a === 'catch') send({ t: 'move', m }); },
    free: () => !me.queue.length && !me.busy,
    note(text) { $('.big-note', stage)?.remove(); const n = h('div.big-note', null, text); stage.append(n); setTimeout(() => n.remove(), 1300); },
  };
  const me = { code: v.code, round: v.round, queue: [], busy: false, view: v };
  const paint = (x) => {
    if (x.game === 'cutline') fill(title, cutline.title(x));
    else fill(title, h('b', null, g.modes[x.mode].name), h('div.note', null, x.you < 0 ? 'Watching' : x.watching ? `${x.watching} watching` : g.title));
    me.board.render(x);
    $('.away', stage)?.remove();
    if (x.you >= 0 && x.seats[x.you].auto && x.phase === 'play') stage.append(h('div.away', null, h('div.grow', null, h('b', null, 'The computer plays for you')), h('button.btn.red', { onclick: () => send({ t: 'back' }) }, 'I am back')));
  };
  const turnOf = (x) => x.phase === 'play' && x.you >= 0 && x.g.turn === x.you;
  me.board = BOARDS[v.game].mount(ctx, v);
  me.push = async (x) => {
    me.queue.push(x);
    if (me.busy) return;
    me.busy = true;
    while (me.queue.length && game === me) {
      const y = me.queue.shift(), mine = turnOf(me.view), before = me.view;
      if (y.ev.length && !document.hidden && me.queue.length < 3) try { await Promise.race([me.board.play(y, before), wait(6000)]); } catch (e) { console.error(e); }
      if (game !== me) return;
      me.view = y;
      paint(y);
      if (turnOf(y) && (!mine || y.ev.some((e) => e.e === 'roll' || e.e === 'start'))) { if (!mine) { sfx('turn'); buzz('medium'); } }
      if (y.phase === 'end' && before.phase !== 'end') { await wait(500); if (game === me) result(y); }
    }
    me.busy = false;
    if (game === me) me.board.idle?.(me.view);
  };
  if (me.board.live) me.push = async (x) => { // a game in real time: everything at once, nothing waits
    const before = me.view; me.view = x; paint(x);
    if (x.phase === 'end' && before.phase !== 'end') { await wait(1100); if (game === me) result(x); }
  };
  game = me; if (BOARDS[v.game].wide) enter();
  paint(v);
  me.board.idle?.(v);
  if (v.phase === 'end') result(v);
  else if (v.ev.some((e) => e.e === 'start') && turnOf(v)) sfx('turn');
}
function phrases() {
  if (!S.room || S.room.you < 0) return;
  sheet([h('h2', null, 'Say it'), h('div.phr', null, S.phrases.map((t, i) => h('button.btn', { onclick: () => { send({ t: 'say', i }); closeSheet(); } }, t)))]);
}
function bubble({ s, i }) {
  const at = $(`[data-seat="${s}"]`, app)?.getBoundingClientRect(), host = $('.game', app);
  if (!at || !host) return;
  const box = host.getBoundingClientRect(), b = h('div.say', null, S.phrases[i]);
  host.append(b);
  const w = b.offsetWidth / 2 + 8;
  b.style.left = `${Math.min(box.width - w, Math.max(w, at.left + at.width / 2 - box.left))}px`;
  b.style.top = `${Math.max(16, at.top - box.top + (at.top - box.top > 60 ? -14 : at.height + 12))}px`;
  sfx('say');
  setTimeout(() => b.remove(), 2300);
}

function result(v) {
  $('.end', app)?.remove(); closeSheet();
  const r = v.result, best = r[0].seats, won = best.includes(v.you), names = best.map((s) => v.seats[s].name);
  const B = BOARDS[v.game], reason = B.why?.(v.g);
  sfx(won || v.you < 0 ? 'win' : 'lose'); buzz(won ? 'success' : 'light');
  app.append(h('div.end', null,
    won && !B.finale && h('div.bits', { 'aria-hidden': 'true' }, Array.from({ length: 12 }, () => h('i', { style: { left: `${4 + Math.random() * 88}%`, top: `${4 + Math.random() * 34}%`, '--z': `${10 + Math.random() * 26}px`, 'animation-delay': `${-Math.random() * 4}s` } }))),
    h('div.scroll', null,
      B.finale ? B.finale(v) : h('div.champ', { style: { zoom: best.length > 6 ? 0.34 : best.length > 2 ? 0.46 : best.length > 1 ? 0.72 : 1 } }, best.map((s) => h('div.ringed', null, ava(v.seats[s]), h('img', { src: '/img/home-art.webp', alt: '' })))),
      h('h1', null, B.headline ? B.headline(v.g) : won ? 'You won' : `${names.join(' + ')} won`),
      reason && h('p', { style: { margin: '-2px 0 10px', color: 'var(--dim)' } }, reason),
      v.xp > 0 && h('div.pls', null, `+${v.xp} XP${v.coins ? ` · +${v.coins} coins` : ''}`), hall.climb(v),
      h('div.list', null, r.flatMap((x) => x.seats.map((s) => h('div.li', { cls: s === v.you ? 'me' : '' }, B.headline ? '' : h('div.num', null, x.place), B.badge ? B.badge(s) : ava(v.seats[s], 38), h('div.grow', null, h('div.cut', null, h('b', null, v.seats[s].name)), h('div.small.dim', null, B.badge ? B.score(v.g, s) : B.headline ? B.score(v.g, s) : v.seats[s].left ? 'Left' : v.seats[s].bot ? 'Computer' : B.score?.(v.g, s) || '')))))),
      B.extra?.(v),
    ),
    h('div.foot', null, h('div.two', null, h('button.btn', { onclick: leave }, 'Home'), S.games[v.game].levels && v.host && v.seats.filter((s) => !s.left).length < 2 && h('button.btn', { onclick: () => { buzz(); send({ t: 'again', stay: true }); } }, v.random ? 'Lobby' : 'Teams'), h('button.btn.red', { onclick: () => { buzz(); send({ t: 'again' }); } }, 'Play again'))),
  ));
}

// ---------------------------------------------------------------- start
// The height Telegram gives. While the app is minimized that is only the small bar at the bottom, and some
// phones never correct it afterwards, so a value that cannot be right is left out and the window counts.
function fit() {
  const s = tg()?.viewportStableHeight || 0;
  document.documentElement.style.setProperty('--vh', s > innerHeight * 0.5 ? `${s}px` : '100dvh');
}
let refit = [];
function back() { // opened again
  if (document.hidden) return;
  refit.forEach(clearTimeout);
  try { tg()?.expand(); } catch { /* old Telegram */ }
  fit(); refit = [150, 500, 1200].map((ms) => setTimeout(fit, ms));
}
(async () => {
  for (let i = 0; i < 25 && !tg(); i++) await wait(100); // fall back if the host bridge is unavailable
  const t = tg();
  try {
    t?.ready(); t?.expand();
    t?.onEvent?.('viewportChanged', fit); t?.onEvent?.('activated', back);
    t?.disableVerticalSwipes?.(); t?.BackButton?.onClick(goBack);
  } catch { /* old Telegram */ }
  addEventListener('resize', fit); addEventListener('focus', back); document.addEventListener('visibilitychange', back);
  fit(); connect();
})();
addEventListener('keydown', (e) => e.key === 'Escape' && goBack());
hall.init(S, { send, home, tab }); focusOn(app); steer();
