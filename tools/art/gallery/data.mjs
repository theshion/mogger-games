// The museum's numbers for the art tools: OUT=folder node data.mjs -> map.json
import * as m from '../../../public/js/gallery/map.js'; import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync(process.env.OUT, { recursive: true }); const o = { F: [] }; for (const [k, v] of Object.entries(m)) if (typeof v !== 'function' && !['ROOM', 'DOOR'].includes(k)) o[k] = v; writeFileSync(`${process.env.OUT}/map.json`, JSON.stringify(o)); console.log('solids', o.S.length, 'openings', o.GAPS.length, 'things', o.DECOR.length);
