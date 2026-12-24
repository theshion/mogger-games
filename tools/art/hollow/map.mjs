// Writes the hotel as numbers for hotel.py: node map.mjs [folder]
import { mkdirSync, writeFileSync } from 'node:fs';
import * as M from '../../../public/js/hollowmap.js';
const to = process.argv[2] || new URL('../out', import.meta.url).pathname; mkdirSync(to, { recursive: true });
const cells = Array.from({ length: M.H }, (_, y) => Array.from({ length: M.W }, (_, x) => (M.cellAt(x + 0.5, y + 0.5) === 1 ? 1 : 0)));
writeFileSync(`${to}/map.json`, JSON.stringify({ W: M.W, H: M.H, rooms: M.ROOMS, halls: M.HALLS, doors: M.DOORS, things: M.THINGS, mirrors: M.MIRRORS, cells }));
