"""Everything for the phones: OUT=folder TO=../../../public/img/gallery python pack.py people|hall|things|skins|air
A .bin: uint32 length of the head, the head (JSON), then the numbers, one column after the other, each stored as the difference to the point before. The head says: cols [[name, type, how many], ...], sets [{v points, i numbers of the index, ...}].
squeeze.mjs packs them once more."""
import json, math, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import numpy as np
from PIL import Image
OUT = os.environ.get('OUT', H + '/../out/gallery') + '/'; TO = os.environ.get('TO', H + '/../../../public/img/gallery') + '/'; TY = dict(h=np.int16, H=np.uint16, b=np.uint8, c=np.int8)
def weld(A): A = np.ascontiguousarray(A); _, first, back = np.unique(A.view([('', A.dtype)]*A.shape[1]).ravel(), return_index=True, return_inverse=True); o = np.argsort(first); rank = np.empty(len(o), int); rank[o] = np.arange(len(o)); return A[first[o]], rank[back.ravel()]
def order(T, n): # triangles that share points come one after the other: packs better and draws faster
    from collections import deque; near = [[] for _ in range(n)]; [near[v].append(i) for i, t in enumerate(T) for v in t]; done = np.zeros(len(T), bool); out = []; q = deque(); live = np.array([len(a) for a in near]); start = 0; recent = deque(maxlen=14)
    while len(out) < len(T):
        best = -1; top = -1e9
        for v in recent:
            for t in near[v]:
                if done[t]: continue
                s = sum((4 if w in recent else 0) + 2/live[w] for w in T[t]); best, top = (t, s) if s > top else (best, top)
        if best < 0:
            while done[start]: start += 1
            best = start
        done[best] = True; out.append(best)
        for w in T[best]: live[w] = max(1, live[w] - 1); recent.append(w)
    return T[out]
def save(name, cols, sets, idx, head): # cols: [(name, type, rows of every set)]
    b = [];
    def put(a, t):
        for c in (a.T if a.ndim > 1 else [a]): b.append(np.diff(c, prepend=0).astype(TY[t]).tobytes())
        b.append(b'\0'*(-sum(map(len, b)) % 4))
    for n, t, r in cols: put(np.concatenate(r).astype(np.int64), t)
    put(np.concatenate(idx).astype(np.int64), 'H'); h = json.dumps(dict(cols=[[n, t, r[0].shape[1]] for n, t, r in cols], sets=sets, **head), separators=(',', ':')).encode(); h += b' '*(-len(h) % 4); raw = b''.join([len(h).to_bytes(4, 'little'), h, *b]); open(OUT + name, 'wb').write(raw); print(name, 'sets', len(sets), 'points', sum(s['v'] for s in sets), 'triangles', sum(s['i'] for s in sets)//3, 'bytes', len(raw))
def reuse(P, T): # points in the order in which they are used
    seen = {}; new = []
    for v in T.ravel():
        if v not in seen: seen[v] = len(seen)
    o = np.array(sorted(seen, key=seen.get), int); m = np.empty(len(P), int); m[o] = np.arange(len(o)); return o, m[T]
what = sys.argv[1:]
if 'people' in what:
    J = json.load(open(OUT + 'folk.json')); place, nor, bone, idx, sets = [], [], [], [], []
    for n in range(10):
        D = np.load(OUT + f'folk-{n}.npz')
        for k in '01':
            T = order(D['T' + k], len(D['P' + k])); o, T = reuse(D['P' + k], T); p = D['P' + k][o]; place.append(np.c_[np.round(p*10000), D['S' + k][o]]); nor.append(np.c_[np.round(D['N' + k][o]*127), np.round(D['ao' + k][o]*127)]); bone.append(np.c_[D['B0' + k][o], D['B1' + k][o], np.round(D['W' + k][o]*255), np.zeros(len(o))]); idx.append(T.ravel()); sets.append(dict(v=len(o), i=T.size, look=n, lod=int(k)))
    save('folk.bin', [('place', 'h', place), ('nor', 'c', nor), ('bone', 'b', bone)], sets, idx, dict(at=J['at'], eye=J['eye'], er=J['er'], names=J['names'], unit=10000))

if 'hall' in what:
    from look import LAYERS, ART
    D = dict(np.load(OUT + 'hall.npz')); J = json.load(open(OUT + 'hall.json')); T_ = D['idx'].astype(int); k0 = D['pics']; pic = np.isin(T_[:, 0], k0); keep = ~pic; lay = D['layer'].astype(int); uv = D['uv'].copy(); place, uvs, lms, tints, idx, sets = [], [], [], [], [], []; low, high = np.full(3, 1e9), np.full(3, -1e9)
    # a chart's numbers on the surface start near zero, so that they fit into two bytes
    par = np.arange(len(uv))
    def find(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for a, b, c in T_: ra, rb, rc = find(a), find(b), find(c); par[rb] = ra; par[rc] = ra
    root = np.array([find(a) for a in range(len(par))]); lo, hi = np.full((len(uv), 2), 1e9), np.full((len(uv), 2), -1e9); np.minimum.at(lo, root, uv); np.maximum.at(hi, root, uv); rep = lay < ART; uv[rep] -= np.round((lo + hi)[root[rep]]/2); assert np.abs(uv).max() < 63.9, np.abs(uv).max(); uv *= np.where(rep, 512, 8192)[:, None]
    lm = D['lm']/np.stack([np.full(len(uv), 2048), D['high'][D['map'].astype(int)]], 1)
    for s_, key in enumerate(J['keys']):
        t = T_[keep & (D['sec'] == s_)]; o, t = reuse(D['pos'], t) if len(t) else (np.zeros(0, int), t); assert len(o) < 65536; p = D['pos'][o]
        place.append(np.c_[np.round(p*400), lay[o] + 64*D['shine'][o].astype(int) + 256*D['map'][o].astype(int)]); uvs.append(np.round(uv[o])); lms.append(np.round(lm[o]*65535)); tints.append(np.c_[np.round(D['tint'][o]*255), D['glow'][o]]); idx.append(t.ravel()); sets.append(dict(v=len(o), i=t.size, k=key, box=[round(float(v), 2) for v in (*p.min(0), *p.max(0))] if len(o) else [0]*6))
    pics = [[int(D['map'][k]), *[round(float(v), 5) for v in lm[k:k + 4].ravel()]] for k in k0]
    save('hall.bin', [('place', 'h', place), ('uv0', 'h', uvs), ('lm0', 'H', lms), ('tint', 'b', tints)], sets, idx, dict(layers=LAYERS, art=ART, pics=pics, glass=J['glass'], inst=J['inst'], gain=3.2))
if 'see' in what: # which rooms can be seen from where: from eyes all over the place, rays in all directions
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    D = dict(np.load(OUT + 'hall.npz')); J = json.load(open(OUT + 'hall.json')); M = json.load(open(OUT + 'map.json')); sc = rs.EmbreeScene(); TriangleMesh(sc, D['pos'].astype(np.float32), D['idx'].astype(np.int32)); sec = D['sec'].astype(int); r = np.random.default_rng(3); NX, NZ = 52, 40; out = np.zeros((2, NZ, NX), np.uint32); S = [s for s in M['S'] if s['m'] in ('wall', 'panel', 'brick', 'statue', 'slab')]
    lo, hi = np.array([[s['x0'], s['y0'], s['z0']] for s in S]), np.array([[s['x1'], s['y1'], s['z1']] for s in S]); R = int(os.environ.get('RAYS', '700')); E, C = [], []
    for l in (0, 1):
        for j in range(NZ):
            for i in range(NX):
                for h in (.7, 1.7, 2.6, 3.8):
                    for _ in range(3):
                        p = np.array([-44 + 2*(i + r.random()), l*M['UP'] + h, -46 + 2*(j + r.random())])
                        if l and (abs(p[0]) > 45 or abs(p[2]) > 30) or ((p > lo - .05) & (p < hi + .05)).all(1).any(): continue
                        E.append(p); C.append((l, j, i))
    E, C = np.array(E, np.float32), np.array(C); print('eyes', len(E)); bits = (np.uint32(1) << sec.astype(np.uint32))
    for a in range(0, len(E), 1500):
        e = np.repeat(E[a:a + 1500], R, 0); d = r.normal(size=e.shape).astype(np.float32); d /= np.linalg.norm(d, axis=1)[:, None]; d[:, 1] *= .6; d /= np.linalg.norm(d, axis=1)[:, None]; f = np.asarray(sc.run(e, d)); ok = f >= 0; c = np.repeat(C[a:a + 1500], R, 0)[ok]; np.bitwise_or.at(out, (c[:, 0], c[:, 1], c[:, 2]), bits[f[ok]])
    n = np.array([bin(v).count('1') for v in out.ravel()]); print('rooms seen: mean', n[n > 0].mean().round(1), 'most', n.max(), 'empty cells', int((n == 0).sum())); open(OUT + 'see.bin', 'wb').write(np.array([NX, NZ], np.uint32).tobytes() + out.tobytes())
if 'air' in what:
    q = np.load(OUT + 'air.npz'); v = q['v']; e = np.round(np.sqrt(np.clip(v[..., :3]/float(q['gain']), 0, 1))*255); d = np.round(np.clip(v[..., 3:], -1, 1)*127) + 128; a = np.concatenate([e, d], -1).astype(np.uint8); X, Y, Z = q['x'], q['y'], q['z']; h = json.dumps(dict(n=[len(Y), len(Z), len(X)], x=float(X[0]), z=float(Z[0]), step=float(X[1] - X[0]), y=[float(y) for y in Y], gain=float(q['gain']))).encode(); h += b' '*(-len(h) % 4); t = a.reshape(-1, 6); b = np.diff(t.T.astype(int), prepend=0, axis=1).astype(np.uint8); open(OUT + 'air.bin', 'wb').write(len(h).to_bytes(4, 'little') + h + b.tobytes()); print('air.bin', a.shape)

if 'things' in what:
    import place, things as TH, clay; S = place.scene(); KEYS = json.load(open(OUT + 'hall.json'))['keys']; names = sorted({s[0] for s in S}) + TH.MOVES; K = [dict(np.load(OUT + f'things/{n}.npz')) for n in names]; place_, nor, col, mat, uvs, idx, sets = [], [], [], [], [], [], []
    for n, q in zip(names, K): assert len(q['P']) < 65536 and np.abs(q['P']).max() < 16.3, n; place_.append(np.round(q['P']*2000)); nor.append(np.c_[np.round(q['N']*126), np.round((clay.shade([(q['P'], q['T'])], q['P'], q['N'], 96, .7 if n == 'van' else .35, False) if n in TH.MOVES else np.ones(len(q['P'])))*127)]); col.append(np.round(q['C']*255)); mat.append(np.c_[q['m'], q['g'], q['t']]); uvs.append(np.round(q['uv']*8192)); idx.append(q['T'].ravel()); sets.append(dict(v=len(q['P']), i=q['T'].size, n=n, b=int(q['big'])*3, r=round(float(np.linalg.norm(q['P'], axis=1).max()), 2)))
    tints = sorted({s[7] for s in S}); inst = [[names.index(s[0]), *[round(float(v), 3) for v in s[1:4]], round(float(s[4]), 4), round(float(s[5]), 4), round(float(s[6]), 3), round(float(s[8]), 4), tints.index(s[7]), KEYS.index(place.sector(*s[1:4]))] for s in S]; save('things.bin', [('place', 'h', place_), ('nor', 'c', nor), ('col', 'b', col), ('mat', 'b', mat), ('uv0', 'h', uvs)], sets, idx, dict(inst=inst, tints=[[round(float(v), 3) for v in t] for t in tints]))
    if os.path.exists(OUT + 'things-l.npy'):
        l = np.load(OUT + 'things-l.npy'); n = sum(len(K[i[0]]['P']) for i in inst); assert len(l) == n, (len(l), n); y = l.astype(int); c = np.stack([y[:, 1], y[:, 0] - y[:, 1], y[:, 2] - y[:, 1]], 1); open(OUT + 'things-l.bin', 'wb').write(np.diff(c.T, prepend=0, axis=1).astype(np.uint8).tobytes()); print('light of things', n)
