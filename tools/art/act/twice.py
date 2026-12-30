"""Finds faces that lie in the same plane on top of each other: they flicker on the phone and stay black in the light. twice.py (needs lot.py --shape)"""
import sys; from draw import *
from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
z = np.load(OUT + 'shape.npz'); V = z['pos']; T = z['idx'].astype(int)[z['far'] == 0]; own = np.load(OUT + 'own-all.npy')[z['far'] == 0]; lay = z['layer'] & 63; m = V[T]; n = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); area = np.linalg.norm(n, axis=1)/2; ok = area > 1e-5; T, own, m, n, area = T[ok], own[ok], m[ok], n[ok], area[ok]; n = n/(2*area[:, None])
sc = rs.EmbreeScene(robust=True); TriangleMesh(sc, V.astype(np.float32), T.astype(np.int32)); r = np.random.default_rng(1); bad = np.zeros(len(T)); who = {}
for k in range(5):
    w = r.dirichlet((1, 1, 1), len(T)); p = (m*w[..., None]).sum(1); o = (p + n*.004).astype(np.float32); h = sc.run(o, (-n).astype(np.float32), output=1); f, t = np.asarray(h['primID']), np.asarray(h['tfar']); q = (f >= 0) & (f != np.arange(len(T))) & (abs(t - .004) < .0008); q &= (n[np.maximum(f, 0)]*n).sum(1) > .99; q &= (lay[T[:, 0]] != lay[T[np.maximum(f, 0), 0]]) | (abs(z['tint'][T[:, 0]] - z['tint'][T[np.maximum(f, 0), 0]]).sum(1) > .02)
    bad += q
    for i in np.nonzero(q)[0]: a = tuple(sorted((own[i], own[f[i]]))); e = who.setdefault(a, [0, 0., None]); e[0] += 1; e[1] += area[i]/5; e[2] = e[2] if e[2] is not None and area[i] < e[3] else p[i].round(2).tolist(); e[3:] = [max(area[i], (e[3] if len(e) > 3 else 0))]
print('faces', len(T), 'lying on others', int((bad > 0).sum()), f'{area[bad > 0].sum():.0f} m2')
for a, e in sorted(who.items(), key=lambda q: -q[1][1])[:int(sys.argv[1]) if len(sys.argv) > 1 else 45]: print(f'{a[0]:>12} on {a[1]:<12} {e[1]:7.1f} m2  such as', e[2])
if len(sys.argv) > 2: # more about one pair: twice.py 45 wall wall
    want = tuple(sorted(sys.argv[2:4])); seen = []
    for k in range(3):
        w = r.dirichlet((1, 1, 1), len(T)); p = (m*w[..., None]).sum(1); o = (p + n*.004).astype(np.float32); h = sc.run(o, (-n).astype(np.float32), output=1); f, t = np.asarray(h['primID']), np.asarray(h['tfar']); q = np.nonzero((f >= 0) & (f != np.arange(len(T))) & (abs(t - .004) < .0008))[0]
        for i in q:
            if tuple(sorted((own[i], own[f[i]]))) == want and (n[f[i]] @ n[i]) > .99 and (lay[T[i, 0]] != lay[T[f[i], 0]] or abs(z['tint'][T[i, 0]] - z['tint'][T[f[i], 0]]).sum() > .02): seen.append((area[i], p[i].round(2).tolist(), n[i].round(1).tolist(), z['layer'][T[i, 0]] & 63, z['layer'][T[f[i], 0]] & 63))
    for e in sorted(seen, key=lambda e: -e[0])[:14]: print('   ', round(float(e[0]), 2), *e[1:])
