import * as paw from './paw.js';
import * as uno from './uno.js';
import * as ludo from './ludo.js';
import * as snakes from './snakes.js';
import * as mafia from './mafia.js';
import * as cutline from './cutline.js';
import * as air from './air.js';

export const GAMES = { paw, air, uno, ludo, snakes, mafia };
export const TITLES = { paw: 'Paw Heist', air: 'Dead Air', uno: 'Uno', ludo: 'Ludo', snakes: 'Snakes & Ladders', mafia: 'Mafia' };
export const TIME = { paw: 12, air: 60, uno: 20, ludo: 20, snakes: 15, mafia: 60 }; // seconds a turn

// Hollow runs in real time.
Object.assign(GAMES, { hollow });
Object.assign(TITLES, { hollow: 'Hollow' });
Object.assign(TIME, { hollow: 45 });
// Last Alive, too, in 3D. Its time is the number of contestants.
Object.assign(GAMES, { last });
Object.assign(TITLES, { last: 'Last Alive' });
Object.assign(TIME, { last: 30 });
// Cutline uses its own clock.
Object.assign(GAMES, { cutline });
Object.assign(TITLES, { cutline: 'Cutline' });
Object.assign(TIME, { cutline: 0 });

// No Respawn, a 3D shooter with one life a round. Its time is the number of players in the city.
Object.assign(GAMES, { respawn });
Object.assign(TITLES, { respawn: 'No Respawn' });
Object.assign(TIME, { respawn: 10 });

// Act Natural, hide and seek on a film lot. Its time is the number of players, too.
Object.assign(GAMES, { act });
Object.assign(TITLES, { act: 'Act Natural' });
Object.assign(TIME, { act: 12 });

// Paint Job, a heist in a museum full of visitors. Its time is the number of players as well.
Object.assign(GAMES, { gallery });
Object.assign(TITLES, { gallery: 'Paint Job' });
Object.assign(TIME, { gallery: 12 });

// Quiet Hours, a building full of zombies. Its time is the number of players, like above.
Object.assign(GAMES, { quiet });
Object.assign(TITLES, { quiet: 'Quiet Hours' });
Object.assign(TIME, { quiet: 4 });

// Other names people type, and the command that opens a table where it is not the name itself.
const WORDS = { hide: 'act', hideandseek: 'act', deadair: 'air', norespawn: 'respawn', lastalive: 'last', alive: 'last', heist: 'gallery', paintjob: 'gallery', museum: 'gallery', zombie: 'quiet', zombies: 'quiet', quiethours: 'quiet', society: 'quiet' };
export const COMMAND = { air: 'deadair', act: 'hide', gallery: 'heist', quiet: 'zombie' };
const plain = (text) => String(text).toLowerCase().replace(/[^a-z]/g, '');
export const gameOf = (word) => { const w = plain(word); return Object.hasOwn(GAMES, w) ? w : Object.hasOwn(WORDS, w) ? WORDS[w] : Object.keys(TITLES).find((k) => w && plain(TITLES[k]) === w) || ''; }; // also "Paint Job" and "no respawn"

// What the app needs to draw menus.
export const catalog = Object.fromEntries(Object.entries(GAMES).map(([key, g]) => [key, {
  title: TITLES[key], min: g.min, max: g.max, time: TIME[key], modes: g.modes, rules: g.rules, powers: g.POWERS, times: g.times, timeName: g.timeName, phased: g.phased, live: g.live, crowd: g.crowd, levels: g.levels, called: g.called, random: g.random, choices: g.choices,
}]));
import * as hollow from './hollow.js';
import * as last from './last.js';
import * as respawn from './respawn.js';
import * as act from './act.js';
import * as gallery from './gallery.js';
import * as quiet from './quiet.js';
