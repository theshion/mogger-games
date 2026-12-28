"""Puts the city together for the phones: OUT=folder TO=../../../public/img/respawn python pack.py city|skins|light|sky ...
city.bin: uint32 length of the head, the head (JSON), then the numbers one kind after the other, each stored as the difference to the point before (packs better)."""
import json, math, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import numpy as np
from PIL import Image
from look import *; from sky import SUN, sky, store, grid
OUT = os.environ.get('OUT', H + '/../out/respawn/') + '/'; TO = os.environ.get('TO', H + '/../../../public/img/respawn') + '/'; os.makedirs(TO, exist_ok=True)
GAIN = dict(golden=4., dusk=2.2, night=1.1); what = sys.argv[1:] or ['city', 'skins', 'light', 'sky']; TIMES = list(GAIN)
rows = lambda im, **k: Image.fromarray(im).save(k.pop('to'), **k)
if 'skins' in what: # colours, and beside it how much of the house colour a point takes. Every square stands on its head: the first row is v = 0
    a = np.asarray(Image.open(OUT + 'skins.png')).copy(); n = 512
    for i in range(len(LAYERS)): y, x = i//6*n, i % 6*n; a[y:y + n, x:x + n] = a[y:y + n, x:x + n][::-1]
    Image.fromarray(a[..., :3]).save(TO + 'skins.webp', quality=66, method=6); Image.fromarray(a[..., 3]).resize((a.shape[1]//2, a.shape[0]//2), Image.BOX).save(TO + 'skins-a.webp', quality=70, method=6)
if 'light' in what:
    for t in TIMES:
        if os.path.exists(OUT + f'light-{t}.npy'): a = np.load(OUT + f'light-{t}.npy').astype(np.float32); print(t, 'light above the scale', round(float((a.max(-1) > GAIN[t]).mean())*100, 2), '%', 'middle', np.round(np.median(a.reshape(-1, 3), 0), 3)); Image.fromarray((np.sqrt(np.clip(a/GAIN[t], 0, 1))*255 + .5).astype(np.uint8)).save(TO + f'light-{t}.webp', quality=84, method=6)
if 'sky' in what:
    for t in TIMES: Image.open(OUT + f'sky-{t}.png').save(TO + f'sky-{t}.webp', quality=90, method=6)
if 'people' in what: # one picture with the colours and the shade in the folds, one with the bumps, one that says what takes which colour
    import shutil; g = lambda k, m='RGB': np.asarray(Image.open(OUT + f'runner-{k}.png').convert(m)).astype(np.float32)/255; c, ao = g('c')**2.2, g('o', 'L')[..., None]
    from PIL import ImageFilter
    full = g('o', 'L') + g('c').sum(-1) > .02; out = np.clip(c*(.30 + .70*np.clip(ao*1.15, 0, 1)), 0, 1)**.5
    def spread(a, n=12): # no black beside the pieces
        a = a.copy(); f = full.copy()
        for _ in range(n):
            w = f.astype(np.float32); s_ = sum(np.roll(a*w[..., None], d, x) for d, x in ((1, 0), (-1, 0), (1, 1), (-1, 1))); k = sum(np.roll(w, d, x) for d, x in ((1, 0), (-1, 0), (1, 1), (-1, 1))); new = (~f) & (k > 0); a[new] = s_[new]/k[new][:, None]; f |= new
        return a
    im = lambda a: Image.fromarray(np.round(np.clip(a, 0, 1)*255).astype(np.uint8))
    im(spread(out)).save(TO + 'runner-c.webp', quality=78, method=6); im(spread(g('n'))).save(TO + 'runner-n.webp', quality=82, method=6); im(spread(g('m'))).save(TO + 'runner-m.webp', quality=74, method=6); shutil.copy(OUT + 'runner.bin', TO); shutil.copy(OUT + 'guns.bin', TO)
    for n in ('rifle', 'smg', 'shotgun', 'long', 'burst', 'heavy', 'hand', 'boom'):
        if os.path.exists(OUT + f'gun-{n}.png'): Image.open(OUT + f'gun-{n}.png').save(TO + f'gun-{n}.webp', quality=82, method=6)
if 'city' in what:
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    D = np.load(OUT + 'city.npz'); J = json.load(open(OUT + 'city.json')); M = json.load(open(OUT + 'map.json')); high = int(math.ceil(int(D['high'])/8)*8)
    pos = np.round(D['pos']*100).astype(np.int64); uv = D['uv'].astype(np.float64).copy(); lm = np.round(D['lm']*8).astype(np.int64); tint = np.round(np.clip(D['tint'], 0, 1)*255).astype(np.int64); lay = D['layer'].astype(np.int64); gl = D['glow'].astype(np.int64); T_ = D['idx'].astype(np.int64)
    # corners that belong together lose whole tiles, so that the numbers stay small
    par = np.arange(len(pos))
    def root(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    key = {}
    for i, k in enumerate(zip(map(tuple, pos), map(tuple, lm), map(tuple, np.round(uv*1024).astype(np.int64)), map(tuple, tint), lay, gl)): key.setdefault(k, i); par[i] = key[k]
    for a, b, c in T_: ra = root(a); par[root(b)] = ra; par[root(c)] = ra
    r = np.array([root(i) for i in range(len(pos))]); lo = np.full((len(pos), 2), 1e9); hi = -lo; np.minimum.at(lo, r, uv); np.maximum.at(hi, r, uv); uv -= np.round((lo + hi)/2)[r]; assert np.abs(uv).max() < 31.9, np.abs(uv).max(); uv = np.round(uv*1024).astype(np.int64)
    cen = D['pos'][T_].mean(1); far = np.abs(cen[:, [0, 2]]).max(1) > 92; c = 22.; cell = np.where(far, 1000 + np.floor((cen[:, 0] + 330)/165).astype(int)*8 + np.floor((cen[:, 2] + 330)/165).astype(int), np.floor((cen[:, 0] + 99)/c).astype(int)*16 + np.floor((cen[:, 2] + 99)/c).astype(int)); order = np.lexsort((np.arange(len(T_)), cell)); T_ = T_[order]; cell = cell[order]
    A = np.c_[pos, uv, lm, tint, lay, gl]; seen = {}; out = []; I = []; chunks = []; start = 0
    for k in np.unique(cell): # every chunk has its own points, in the order in which they are used
        t = T_[cell == k]; seen = {}
        for q in t.ravel():
            e = tuple(A[q])
            if e not in seen: seen[e] = len(out); out.append(e)
            I.append(seen[e])
        p = np.array(out[min(seen.values()):])[:, :3]/100; chunks.append([start, t.size, *[round(float(x), 1) for x in (*p.min(0), *p.max(0))]]); start += t.size
    V = np.array(out); I = np.array(I); print('points', len(V), 'triangles', len(I)//3, 'chunks', len(chunks))
    # light for leaves and cloth: from the sun, the sky and the lamps, by rays
    verts = [tuple(p) for p in V[:, :3]/100]; bvh = BVHTree.FromPolygons(verts, [tuple(int(x) for x in t) for t in I.reshape(-1, 3)]); free = lambda p, d, l=200.: bvh.ray_cast(Vector(p), Vector(d), l)[0] is None
    KIND = dict(warm=((1., .62, .30), 3.0), bulb=((1., .70, .40), 5.4), garden=((1., .72, .42), 9.), fire=((1., .46, .16), 5.), pool=((.25, .85, .80), 3.4), neon=((1., .24, .52), 1.6)); lamps = [(np.array([q['x'], q['y'] - (.18 if q.get('hang') else 0), q['z']]), np.array(KIND[q['c']][0])*q['p']*KIND[q['c']][1]/(4*math.pi**2)) for q in M['LAMPS']]
    sunk = dict(golden=np.array((1., .70, .40))*11.5/math.pi, night=np.array((.62, .78, 1.))*.42/math.pi); skyk = dict(golden=.85, dusk=.95, night=.8); g = [np.array([math.cos(i*2.4)*math.sqrt(1 - (y := (i + .5)/14)**2), y, math.sin(i*2.4)*math.sqrt(1 - y*y)]) for i in range(14)]; skyc = {t: np.array([sky(d, t, disc=False) for d in g]) for t in TIMES}
    def light(p, back=0., wrap=.62): # three colours for a point in the air
        o = []; vis = np.array([free(p + d*.15, d) for d in g]); L_ = []; near = [(q, c_) for q, c_ in lamps if np.linalg.norm(q - p) < 13]
        for t in TIMES:
            l = (skyc[t]*vis[:, None]).mean(0)*skyk[t] + (skyc[t]*(~vis)[:, None]).mean(0)*skyk[t]*.28
            if t in sunk and free(p + SUN[t]*.6, SUN[t]): l = l + sunk[t]*wrap
            if t != 'golden':
                for q, c_ in near:
                    d = q - p; r_ = np.linalg.norm(d)
                    if r_ > .5 and free(p, d/r_, r_ - .4): l = l + c_*{'dusk': 1., 'night': .95}[t]*.6/max(.7, r_*r_)
            o += list(np.round(np.sqrt(np.clip(l/GAIN[t], 0, 1))*255).astype(int))
        return o
    leaf = D['leaf']; cl_ = {}; LL = []
    for q in leaf: # leaves of one crown: light from a grid, and the inside darker
        k = tuple(np.round(q[:3]/.9).astype(int)); cl_[k] = cl_.get(k) or light(np.array(k)*.9 + (0, .3, 0)); LL.append([int(min(255, x*(.60 + .52*q[9]))) for x in cl_[k]])
    LL = np.array(LL); o = np.lexsort((leaf[:, 0] + leaf[:, 2]*.1,)); lp = np.round(leaf[o, :3]*100).astype(np.int64); la = np.round(leaf[o, 3:9]*1000).astype(np.int64); lk = leaf[o, 10].astype(np.int64); LL = LL[o]
    cloth = []
    for x0, z0, x1, z1, y0, y1, n, kind in J['cloth']:
        m = np.array([(x0 + x1)/2, y0*.4 + y1*.6, (z0 + z1)/2]); w = np.array([z0 - z1, 0, x1 - x0])/max(.01, math.hypot(x1 - x0, z1 - z0)); q = []
        for sg in (1, -1): p = m + w*sg*.25; e = np.array(light(p, wrap=.0), float)/255; e = [e[i*3:i*3 + 3]**2*GAIN[t] for i, t in enumerate(TIMES)]; k = [max(0, float(SUN[t] @ (w*sg)))*free(m + w*sg*.3, SUN[t]) + .35*max(0, float(SUN[t] @ (w*-sg)))*free(m - w*sg*.3, SUN[t]) if t in sunk else 0 for t in TIMES]; q += [int(round(float(x))) for i, t in enumerate(TIMES) for x in np.sqrt(np.clip((e[i] + (sunk[t]*k[i] if t in sunk else 0))/GAIN[t], 0, 1))*255]
        cloth.append([x0, z0, x1, z1, y0, y1, n, kind, q])
    pool = [int(free((( w['x0'] + w['x1'])/2 if 'x0' in w else w['x'], w['y'] + .2, (w['z0'] + w['z1'])/2 if 'z0' in w else w['z']), SUN['golden'])) for w in M['POOLS']]
    head = dict(v=len(V), i=len(I), chunks=chunks, leaf=len(leaf), cloth=cloth, wires=J['wires'], niche=J['niche'], pool=pool, lm=[4096, high], gain=GAIN, layers=LAYERS, sun={t: [round(float(x), 4) for x in SUN[t]] for t in TIMES}); hb = json.dumps(head, separators=(',', ':')).encode(); hb += b' '*(-len(hb) % 4); parts = [len(hb).to_bytes(4, 'little'), hb]
    def put(a, t): # columns one after the other as differences
        for c_ in (a.T if a.ndim > 1 else [a]): parts.append(np.diff(c_, prepend=0).astype({'h': np.int16, 'H': np.uint16, 'b': np.uint8, 'i': np.int32}[t]).tobytes())
        n = sum(map(len, parts)) % 4; parts.append(b'\0'*(-n % 4))
    put(V[:, :3], 'h'); put(V[:, 3:5], 'h'); put(V[:, 5:7], 'H'); put(V[:, 7:10], 'b'); put(V[:, 10:12], 'b'); put(I, 'i'); put(lp, 'h'); put(la, 'h'); put(LL, 'b'); put(lk, 'b'); b = b''.join(parts); open(TO + 'city.bin', 'wb').write(b); import gzip; print('city.bin', len(b), 'packed', len(gzip.compress(b, 6)))
for f in sorted(os.listdir(TO)): print(f, os.path.getsize(TO + f))
