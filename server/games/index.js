import * as uno from './uno.js';
import * as ludo from './ludo.js';
import * as snakes from './snakes.js';

export const GAMES = { uno, ludo, snakes };
export const TITLES = { uno: 'Uno', ludo: 'Ludo', snakes: 'Snakes & Ladders' };
export const TIME = { uno: 20, ludo: 20, snakes: 15 }; // seconds a turn

// What the app needs to draw menus.
export const catalog = Object.fromEntries(Object.entries(GAMES).map(([key, g]) => [key, {
  title: TITLES[key], min: g.min, max: g.max, time: TIME[key], modes: g.modes, rules: g.rules, powers: g.POWERS,
}]));
