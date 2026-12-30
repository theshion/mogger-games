import * as uno from './uno.js';
import * as ludo from './ludo.js';
import * as snakes from './snakes.js';
import * as mafia from './mafia.js';
import * as blackout from './blackout.js';
import * as cutline from './cutline.js';
import * as air from './air.js';

export const GAMES = { air, uno, ludo, snakes, mafia };
export const TITLES = { air: 'Dead Air', uno: 'Uno', ludo: 'Ludo', snakes: 'Snakes & Ladders', mafia: 'Mafia' };
export const TIME = { air: 60, uno: 20, ludo: 20, snakes: 15, mafia: 60 }; // seconds a turn

// Real-time games use their own clocks.
Object.assign(GAMES, { hollow, cutline, blackout });
Object.assign(TITLES, { hollow: 'Hollow', cutline: 'Cutline', blackout: 'Blackout Run' });
Object.assign(TIME, { hollow: 45, cutline: 0, blackout: 0 });

// What the app needs to draw menus.
export const catalog = Object.fromEntries(Object.entries(GAMES).map(([key, g]) => [key, {
  title: TITLES[key], min: g.min, max: g.max, time: TIME[key], modes: g.modes, rules: g.rules, powers: g.POWERS, times: g.times, timeName: g.timeName, phased: g.phased, live: g.live,
}]));
import * as hollow from './hollow.js';
