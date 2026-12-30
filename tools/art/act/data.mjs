// The numbers of the game for the art tools: node data.mjs <folder>  ->  props.json, map.json
import { writeFileSync } from 'node:fs';
import { TINTS, KINDS } from '../../../public/js/act/props.js';
const out = process.argv[2]; writeFileSync(`${out}/props.json`, JSON.stringify({ TINTS, KINDS }));
try { const m = await import('../../../public/js/act/map.js'); writeFileSync(`${out}/map.json`, JSON.stringify({ S: m.S, F: 4, DECOR: m.DECOR, LAMPS: m.LAMPS, POOLS: m.POOLS, GROUND: m.GROUND, PLACES: m.PLACES, SPOTS: m.SPOTS })); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; console.log('no map yet'); }
