// Places from where the lot is looked at: everywhere somebody can stand or crouch, and the camera behind and above them. node eyes.mjs > eyes.json
import * as N from '../../../server/games/actnav.js'; import { World, dice } from '../../../public/js/act/play.js'; import { PLACES, HALF } from '../../../public/js/act/map.js';
N.build(); const r = dice(5), w = new World(), out = []; const put = (p, q) => { if (w.open(p, q, { eyes: true })) out.push(q); };
for (let i = 0; i < N.count; i++) { if (r() > 0.42) continue; const p = [N.X[i], N.Y[i] + 1.5, N.Z[i]]; if (Math.abs(p[0]) > HALF - 0.3 || Math.abs(p[2]) > HALF - 0.3) continue; out.push(p); if (r() < 0.3) out.push([p[0], N.Y[i] + 0.45, p[2]]); if (r() < 0.12) put(p, [p[0], p[1] + 1.5, p[2]]); const a = r() * 6.28; put(p, [p[0] + Math.sin(a) * 3.2, p[1] + 0.9, p[2] + Math.cos(a) * 3.2]); }
for (const p of PLACES) for (let i = 0; i < 26; i++) { const q = [p.x + (r() - 0.5) * 42, 4 + r() * 4, p.z + (r() - 0.5) * 40]; if (w.fits(q[0], q[1] - 0.4, q[2], 0.4, 0.8)) out.push(q); } // people who watch fly around
process.stdout.write(JSON.stringify(out.map((p) => p.map((x) => +x.toFixed(2)))));
