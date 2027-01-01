// A map as plain numbers for the art tools: MAP=park node map.mjs > map.json (without MAP: the city)
import { use, F, TIER, H } from '../../../public/js/respawn/map.js';
const { k, S, VEILS, POOLS, LAMPS, DECOR, PLACES, SKY, VATS, HALF } = use(process.env.MAP);
process.stdout.write(JSON.stringify({ k, S, VEILS, POOLS, LAMPS, DECOR, PLACES, SKY, VATS, F, HALF, TIER, H }));
