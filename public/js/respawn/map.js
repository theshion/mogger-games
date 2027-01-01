// No Respawn: the maps. One big one each for the server, the phones and the art tools. The city: the old town in the middle, a ring of new places around it. The park: park.js
import { F, B, slab, holes, sheet } from './kit.js';
import { TIER, H, SKY as LIGHT } from './town.js';
import './north.js';
import { WHEEL as GIANT } from './east.js';
import './south.js';
import './west.js';
import * as park from './park.js';
export { F, B, TIER, H };

// ---------------------------------------------------------------- the ground itself and the end of the world
function ground(h, m) {
  slab(-h, h, -h, h, -0.6, 0, holes, m, { ground: 1 });
  for (const [a, b, c, d] of [[-h - 2, -h, -h, h], [h, h + 2, -h, h], [-h, h, -h - 2, -h], [-h, h, h, h + 2]]) B(a, b, c, d, -4, 40, 'none', { ghostArt: 1, end: 1 });
}
ground(176, 'pave'); const CITY = sheet();
// The places to fight in. A round of two teams happens in one of them: middle, size and the two ends [x, z, y, spread in x, spread in z].
const TOWN = [
  { k: 'well', name: 'The stepwell', x: 0, z: 0, r: 47, a: [0, -42.6, 0, 2, 3], b: [0, 43.6, 0, 6, 1] },
  { k: 'haveli', name: 'The haveli', x: 0, z: -60, r: 42, a: [-31.4, -58, 0, 1.2, 2.6], b: [32.4, -59, 0, 1.4, 4] },
  { k: 'bazaar', name: 'The bazaar', x: 61, z: -14, r: 49, a: [60, -57.4, 0, 2.2, 1], b: [63.4, 28.6, 0, 1.6, 2.4] },
  { k: 'garden', name: 'The garden', x: -60, z: -12, r: 50, a: [-58, -57, 0, 5.4, 2], b: [-58, 33.6, 0, 9, 1.4] },
  { k: 'dye', name: 'The dye yard', x: -60, z: 62, r: 37, a: [-81.4, 52, 0, 1.2, 2.6], b: [-39.4, 80, 0, 1.6, 2.6] },
  { k: 'plaza', name: 'The cistern', x: 0, z: 62, r: 40, a: [-31.6, 50, 0, 1.2, 4], b: [32, 74, 0, 1.2, 3] },
  { k: 'roofs', name: 'The rooftops', x: 62, z: 60, r: 38, a: [36.6, 56, 0, 1.2, 2.6], b: [54, 84, 0, 1.4, 1.2] },
  { k: 'fort', name: 'The fort', x: -134, z: -134, r: 56, a: [-95.6, -143.6, 0, 1.2, 2.8], b: [-143.6, -95.6, 0, 2.8, 1.2] },
  { k: 'station', name: 'The station', x: 0, z: -137, r: 62, a: [-70, -140, 0, 2.4, 3], b: [70, -140, 0, 2.4, 3] },
  { k: 'mill', name: 'The mill', x: 134, z: -134, r: 56, a: [94.6, -146.6, 0, 1.6, 3.4], b: [146.6, -94.6, 0, 3.4, 1.6] },
  { k: 'talkies', name: 'The talkies', x: 134, z: -50, r: 52, a: [116, -89.2, 0, 2.4, 0.8], b: [116, -10.8, 0, 2.4, 0.8] },
  { k: 'fair', name: 'The fair', x: 136, z: 50, r: 52, a: [140, 7, 0, 4, 1], b: [140, 93, 0, 4, 1] },
  { k: 'trucks', name: 'The truck stop', x: 134, z: 134, r: 56, a: [94.6, 142, 0, 1.6, 2.6], b: [142, 94.6, 0, 2.6, 1.6] },
  { k: 'palace', name: 'The lake palace', x: 40, z: 134, r: 52, a: [2, 99.6, 0, 3, 2], b: [78, 99.6, 0, 3, 2] },
  { k: 'ghats', name: 'The ghats', x: -44, z: 124, r: 52, a: [-83, 101.2, 0, 1.6, 1], b: [-5, 101.2, 0, 1.6, 1] },
  { k: 'stars', name: 'The observatory', x: -134, z: 134, r: 56, a: [-95, 146, 0, 1.6, 3], b: [-146, 95, 0, 3, 1.6] },
  { k: 'sarai', name: 'The caravan yard', x: -136, z: 50, r: 50, a: [-133.6, 9.4, 0, 1.4, 1.6], b: [-133.6, 90.6, 0, 1.4, 1.6] },
  { k: 'kilns', name: 'The kilns', x: -136, z: -50, r: 54, a: [-133.4, -92, 0, 1.6, 1.4], b: [-133.4, -8, 0, 1.6, 1.4] },
];
// Where people start when everybody is alone.
const BEGIN = [[0, -42], [-32, -60], [32, -60], [0, -77], [60, -54], [67, 4], [77.5, -6.6], [60, 28], [42, 28], [41, 4.4], [-58, -57], [-71.6, -26], [-43.6, -26], [-58, 26], [-73.6, 4], [-82, -20, 7.6], [-80, 46], [-56, 80], [-38, 50], [-30, 48], [30, 74], [0, 76], [36, 56], [71, 62], [54, 72], [54, 84], [-31, 0], [31, 8], [0, 34], [-20, 63, -5.4], [20, 55, -5.4], [2.4, -30, -5.2],
  [170.5, -170.5], [-164.5, -165.5, 5.7], [170.5, 167.5, 0.5], [-170.5, 165.5], [56.5, -170.5], [-55.5, -170.5], [170.5, -62.5], [170.5, 39.5], [-170.5, -65.5], [-170.5, 71.5], [-28.5, 166.5, -2], [56.5, 166.5, -2], [113.5, -116.5], [-107.5, -114.5], [-99.5, 141.5], [132.5, 103.5], [-149.5, 3.5], [0.5, -140.5], [137.5, -11.5], [55.5, -112.5], [113.5, 163.5], [-50.5, -113.5],
  [-117.5, 88.5], [14.5, 129.5, -2], [114.5, -61.5], [169.5, -116.5], [110.5, -170.5], [-116.5, -61.5], [-110.5, -167.5], [116.5, 36.5, 0.3], [-159.5, -115.5], [-158.5, 118.5], [89.5, 122.5], [-126.5, 43.5], [170.5, 124.5], [168.5, 80.5], [-129.5, 168.5], [83.5, -141.5], [140.5, -145.5], [-120.5, -21.5], [-81.5, -142.5], [52.5, 128.5], [105.5, 77.5],
  [-170.5, 34.5], [170.5, -26.5], [-170.5, -25.5], [-136.5, -142.5], [137.5, -88.5], [-107.5, 13.5], [35.5, -141.5], [105.5, -27.5], [138.5, 138.5], [-15.5, -109.5], [-135.5, -90.5], [137.5, 64.5], [85.5, -95.5], [22.5, -103.5], [-33.5, -143.5], [-79.5, -95.5], [17.5, -169.5], [165.5, 6.5]];

// ---------------------------------------------------------------- one map at a time. Whoever needs another one says use() first; everything below changes with it.
// seed: a place from which everybody can get everywhere. crown: where the winners stand. all: how far the storm is away when it starts at the whole map. pace: how long its circles take
const MAPS = { city: { k: 'city', ...CITY, HALF: 176, PLACES: TOWN, STARTS: BEGIN, SKY: LIGHT, WHEEL: GIANT, seed: [0, 0, 33], crown: [0, -9.5, 0], all: 250, pace: 1 }, park: null };
const other = () => { park.build(); ground(park.HALF, 'pave'); return { k: 'park', ...sheet(), HALF: park.HALF, PLACES: park.PLACES, STARTS: park.STARTS, SKY: [], WHEEL: null, seed: [0, 0, 29], crown: park.CROWN, all: 150, pace: 0.8 }; };
export let M, S, VEILS, POOLS, LAMPS, DECOR, VATS, SKY, WHEEL, HALF, PLACES, STARTS;
const after = []; // what has to be worked out again when the map changes
export const onMap = (f) => { after.push(f); f(M); };
export function use(k) { k = Object.hasOwn(MAPS, k || '') ? k : 'city'; if (M?.k === k) return M; M = MAPS[k] ||= other(); ({ S, VEILS, POOLS, LAMPS, DECOR, VATS, SKY, WHEEL, HALF, PLACES, STARTS } = M); for (const f of after) f(M); return M; }
use('city');
