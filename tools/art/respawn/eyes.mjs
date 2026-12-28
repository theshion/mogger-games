// Places from where the city is looked at: everywhere somebody can stand, and the camera behind and above them. node eyes.mjs > eyes.json
import * as N from '../../../server/games/respawnnav.js'; import { PLACES } from '../../../public/js/respawn/map.js'; import { World, dice } from '../../../public/js/respawn/play.js';
N.build(); const r = dice(5), w = new World(), out = []; for (let i = 0; i < N.count; i++) { if (r() > 0.3) continue; const p = [N.X[i], N.Y[i] + 1.5, N.Z[i]]; out.push(p); const a = r() * 6.28, q = [p[0] + Math.sin(a) * 3, p[1] + 1.1, p[2] + Math.cos(a) * 3]; if (w.open(p, q)) out.push(q); }
for (const p of PLACES) for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = p.r * (0.4 + r() * 0.8), q = [p.x + Math.sin(a) * d, 10 + r() * 14, p.z + Math.cos(a) * d]; if (Math.abs(q[0]) < 84 && Math.abs(q[2]) < 84) out.push(q); }
process.stdout.write(JSON.stringify(out.map((p) => p.map((x) => +x.toFixed(2)))));
