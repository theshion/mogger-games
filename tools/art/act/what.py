"""What does a look from one point to another meet? run.sh what.py x,y,z,X,Y,Z [x,y,z,X,Y,Z ...]   (needs lot.py --shape)"""
import os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import numpy as np
from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
from look import LAYERS
OUT = os.environ.get('OUT', H + '/../out/act/') + '/'; z = np.load(OUT + 'shape.npz'); own = np.load(OUT + 'own-all.npy'); T, P = z['idx'].astype(np.int32), z['pos'].astype(np.float32); real = np.nonzero(z['far'] == 0)[0]; sc = rs.EmbreeScene(robust=True); TriangleMesh(sc, P, np.ascontiguousarray(T[real]))
for a in sys.argv[1:]:
    q = np.array([float(v) for v in a.split(',')], np.float32); o, d = q[:3].copy(), q[3:] - q[:3]; d /= np.linalg.norm(d); print(a); far = 0.
    for _ in range(int(os.environ.get('N', '8'))):
        h = sc.run(o[None].astype(np.float32), d[None].astype(np.float32), output=1); f, t = int(np.asarray(h['primID'])[0]), float(np.asarray(h['tfar'])[0])
        if f < 0: print('   nothing'); break
        i = real[f]; v = T[i]; p = P[v]; n = np.cross(p[1] - p[0], p[2] - p[0]); n /= np.linalg.norm(n); l = int(z['layer'][v[0]]); far += t; print(f'   {far:7.3f} m', own[i], LAYERS[l & 63] if (l & 63) < len(LAYERS) else l & 63, 'tint', z['tint'][v[0]].round(2).tolist(), 'glow', int(z['glow'][v[0]]), 'front' if n@d < 0 else 'BACK', 'at', (o + d*t).round(2).tolist()); o = o + d*(t + .0005); far += .0005
