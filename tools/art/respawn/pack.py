"""Puts the city together for the phones: OUT=folder TO=../../../public/img/respawn python pack.py city|skins|sky|people   (the light: light.py)
city-<part>.bin: uint32 length of the head, the head (JSON), then the numbers one kind after the other, each stored as the difference to the point before (packs better)."""
import json, math, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import numpy as np
from PIL import Image
from look import *; from sky import SUN, sky, store, grid
OUT = os.environ.get('OUT', H + '/../out/respawn/') + '/'; TO = os.environ.get('TO', H + '/../../../public/img/respawn') + '/'; os.makedirs(TO, exist_ok=True)
GAIN = dict(neon=2.4) if PARK else dict(golden=4., dusk=2.2, night=1.1); HALF = json.load(open(OUT + 'map.json'))['HALF']; PART = HALF/2; what = sys.argv[1:] or ['city', 'skins', 'sky']; TIMES = list(GAIN)
rows = lambda im, **k: Image.fromarray(im).save(k.pop('to'), **k)
SEE, LEVELS = 8, [-1., 4., 8.5] # squares of 8 metres, four heights: under the ground, in the streets, on low roofs, on high ones
if 'skins' in what: # colours, and beside it how much of the house colour a point takes. Every square stands on its head: the first row is v = 0
    a = np.asarray(Image.open(OUT + 'skins.png')).copy(); n = 512
    for i in range(len(LAYERS)): y, x = i//6*n, i % 6*n; a[y:y + n, x:x + n] = a[y:y + n, x:x + n][::-1]
    Image.fromarray(a[..., :3]).save(TO + 'skins.webp', quality=66, method=6); Image.fromarray(a[..., 3]).resize((a.shape[1]//2, a.shape[0]//2), Image.BOX).save(TO + 'skins-a.webp', quality=70, method=6)
def shot(job): # rays from places where a camera can be: which pieces of the city do they meet?
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    seed, bins = job; r = np.random.default_rng(seed); G = globals(); sc, lf = rs.EmbreeScene(robust=True), rs.EmbreeScene(robust=True); TriangleMesh(sc, G['V_'], G['F_']); TriangleMesh(lf, G['VL'], G['FL'])
    if bins is None: # the camera stands up to 4 metres behind somebody, but never in a wall
        e = np.repeat(G['EYES'][seed::4], 4, 0); a, b, l = r.uniform(0, 2*math.pi, len(e)), r.uniform(-.55, .95, len(e)), r.uniform(.6, 4.3, len(e)); d = np.stack([np.cos(b)*np.cos(a), np.sin(b), np.cos(b)*np.sin(a)], 1).astype(np.float32); h = sc.run(e, d, output=1); t = np.where(np.asarray(h['primID']) >= 0, np.asarray(h['tfar']) - .2, 1e3); return (e + d*np.maximum(0, np.minimum(t, l))[:, None].astype(np.float32))
    out = np.zeros((len(bins), G['SIZE']), bool)
    for k, i in enumerate(bins):
        q = G['CAMS'][i]; n = 60000; o = np.ascontiguousarray(q[r.integers(0, len(q), n)]); a = r.uniform(0, 2*math.pi, n); e = np.where(r.random(n) < .55, r.uniform(-.16, .16, n), np.arcsin(r.uniform(-1, 1, n))); d = np.ascontiguousarray(np.stack([np.cos(e)*np.cos(a), np.sin(e), np.cos(e)*np.sin(a)], 1).astype(np.float32)); h = sc.run(o, d, output=1); p, t = np.asarray(h['primID']), np.asarray(h['tfar']); ok = p >= 0; out[k, G['WHO'][p[ok]]] = True; h = lf.run(o, d, dists=np.where(ok, t, 1e4).astype(np.float32), output=1); p = np.asarray(h['primID']); out[k, G['TREE'][p[p >= 0]//2]] = True
    return out
if 'seen' in what: # what can be seen at all from every square of the city at every height, one bit for each piece: the phone does not draw the rest
    import multiprocessing as mp, time; t0 = time.time(); D = dict(np.load(OUT + 'city.npz')); C = np.load(OUT + 'chunks.npz'); EYES = np.array(json.load(open(OUT + 'eyes.json')), np.float32); real = D['cls'] > 0; V_, F_, WHO = D['pos'].astype(np.float32), np.ascontiguousarray(D['idx'][real].astype(np.int32)), C['who'][real]; n = int(C['n']); SIZE = n + int(C['m'])
    l = np.random.default_rng(4).permutation(len(D['leaf']))[:len(D['leaf'])//2]; q = D['leaf'][l].astype(np.float32); p, u, v = q[:, :3], q[:, 3:6]*.8, q[:, 6:9]*.8; VL = np.stack([p - u - v, p + u - v, p + u + v, p - u + v], 1).reshape(-1, 3); FL = (np.arange(len(q))[:, None, None]*4 + np.array([[0, 1, 2], [0, 2, 3]])).reshape(-1, 3).astype(np.int32); TREE = n + C['tree'][l]
    with mp.get_context('fork').Pool(4) as pool: P_ = np.concatenate([EYES, *pool.map(shot, [(i, None) for i in range(4)])])
    N_ = int(HALF*2)//SEE; CAMS, KEYS = [], []; lim = [-99., *LEVELS, 99.]; r = np.random.default_rng(6)
    for y in range(len(lim) - 1): # a little more than the square itself, so that nothing is missing at its edge
        q = P_[(P_[:, 1] > lim[y] - .6) & (P_[:, 1] < lim[y + 1] + .6)]; q = q[np.argsort(q[:, 0])]
        for i in range(N_):
            a = q[np.searchsorted(q[:, 0], -HALF + i*SEE - 1.5):np.searchsorted(q[:, 0], -HALF + i*SEE + SEE + 1.5)]
            for j in range(N_):
                b = a[(a[:, 2] > -HALF + j*SEE - 1.5) & (a[:, 2] < -HALF + j*SEE + SEE + 1.5)]
                if len(b) > 5: KEYS.append((y*N_ + j)*N_ + i); CAMS.append(b if len(b) < 3000 else b[r.integers(0, len(b), 3000)])
    print(len(P_), 'places for a camera,', len(CAMS), f'of {N_*N_*(len(lim) - 1)} squares, {time.time() - t0:.0f} s', flush=True); jobs = np.array_split(np.random.default_rng(7).permutation(len(CAMS)), 24)
    with mp.get_context('fork').Pool(4) as pool: o = pool.map(shot, [(100 + k, j) for k, j in enumerate(jobs)], chunksize=1)
    B = np.zeros((len(CAMS), SIZE), bool); [B.__setitem__(j, x) for j, x in zip(jobs, o)]; at = np.zeros(N_*N_*(len(lim) - 1), np.uint16); at[KEYS] = np.arange(len(KEYS)) + 1; c = B[:, :n].sum(1); print('pieces seen: middle', int(np.median(c)), 'nine of ten', int(np.percentile(c, 90)), 'most', c.max(), 'of', n, f'{time.time() - t0:.0f} s'); open(OUT + 'seen.bin', 'wb').write(at.tobytes() + np.packbits(B, 1, bitorder='little').tobytes())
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
if 'city' in what: # one file for each of the sixteen parts and one for the land around, a small one that says what there is
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    D = dict(np.load(OUT + 'city.npz')); J = json.load(open(OUT + 'city.json')); M = json.load(open(OUT + 'map.json')); T_, ch, sec, cls = D['idx'].astype(np.int64), D['chart'], D['sec'], D['cls'].astype(int); pos, uv = D['pos'].astype(np.float64), D['uv'].astype(np.float64); part = sec[ch[T_[:, 0]]].astype(int); ps = sec[ch]
    unit, fine = np.where(ps == 16, .02, .01), np.where(ps == 16, 64., 512.); lo = np.full((len(sec), 2), 1e9); hi = -lo; np.minimum.at(lo, ch, uv); np.maximum.at(hi, ch, uv); uv = uv - np.round((lo + hi)/2)[ch]; assert (np.abs(uv).max(1)*fine).max() < 32700, (np.abs(uv).max(1)*fine).max() # whole tiles come off, so that the numbers stay small
    far_only = np.isin(ch, D['proxy'][:, 0]); lm = np.round(D['lm']*8).astype(np.int64); lm[far_only] = 65535; A = np.c_[np.round(pos/unit[:, None]), D['layer'], np.round(uv*fine[:, None]), lm, np.round(D['lc']*8), np.round(np.clip(D['tint'], 0, 1)*255), D['glow']].astype(np.int64)
    # light for leaves and cloth: from the sun, the sky and the lamps, by rays (the film is the screen itself, it does not light its own cloth)
    sc = rs.EmbreeScene(robust=True); real = T_[cls > 0].astype(np.int32); TriangleMesh(sc, D['pos'].astype(np.float32), real)
    def free(p, d, l=250.): p, d = np.broadcast_arrays(np.asarray(p, np.float32), np.asarray(d, np.float32)); return np.asarray(sc.run(np.ascontiguousarray(p), np.ascontiguousarray(d), dists=np.broadcast_to(np.asarray(l, np.float32), (len(p),)).copy(), query='OCCLUDED')) < 0
    KIND = {**LIGHT, 'film': ((0., 0., 0.), 0.)}; LQ = np.array([[q['x'], q['y'] - (.18 if q.get('hang') else 0), q['z']] for q in M['LAMPS']]); LCO = np.array([np.array(KIND[q['c']][0])*q['p']*KIND[q['c']][1]/(4*math.pi**2) for q in M['LAMPS']])
    sunk = dict(golden=np.array((1., .70, .40))*11.5/math.pi, night=np.array((.62, .78, 1.))*.42/math.pi, neon=np.array((.80, .74, 1.))*.9/math.pi); skyk = dict(golden=.85, dusk=.95, night=.8, neon=.62); g = np.array([[math.cos(i*2.4)*math.sqrt(1 - (y := (i + .5)/14)**2), y, math.sin(i*2.4)*math.sqrt(1 - y*y)] for i in range(14)]); skyc = {t: np.array([sky(d, t, disc=False) for d in g]) for t in TIMES}
    def light(p, wrap=.62): # nine numbers 0..255 for every point in the air
        n = len(p); vis = np.stack([free(p + d*.15, d) for d in g], 1); i, k = np.nonzero(((p[:, None] - LQ[None])**2).sum(-1) < 169); d = LQ[k] - p[i]; r_ = np.linalg.norm(d, axis=1); ok = r_ > .5; i, k, d, r_ = i[ok], k[ok], d[ok], r_[ok]; ok = free(p[i], d/r_[:, None], r_ - .4) if len(i) else np.zeros(0, bool); lamp = np.zeros((n, 3)); np.add.at(lamp, i[ok], LCO[k[ok]]*.6/np.maximum(.7, r_[ok]**2)[:, None]); o = []
        for t in TIMES:
            l = (vis[..., None]*skyc[t] + (~vis)[..., None]*skyc[t]*.28).mean(1)*skyk[t]
            if t in sunk: l = l + sunk[t]*wrap*free(p + SUN[t]*.6, SUN[t])[:, None]
            o.append(np.sqrt(np.clip((l + (0 if t == 'golden' else lamp*{'dusk': 1., 'night': .95, 'neon': 1.}[t]))/GAIN[t], 0, 1))*255)
        return np.concatenate(o, 1)
    leaf = D['leaf'].astype(np.float64); key, inv = np.unique(np.round(leaf[:, :3]/.9).astype(int), axis=0, return_inverse=True); LL = np.minimum(255, light(key*.9 + (0, .3, 0))[inv.ravel()]*(.60 + .52*leaf[:, 9:10])).astype(np.int64); r = np.random.default_rng(3); ls = np.clip(np.floor((leaf[:, 0] + HALF)/PART), 0, 3).astype(int) + 4*np.clip(np.floor((leaf[:, 2] + HALF)/PART), 0, 3).astype(int); ls[np.abs(leaf[:, [0, 2]]).max(1) > HALF + 4] = 16 # leaves of one crown share a grid of light, and the inside is darker
    sizes = []; most = 0; who, tree, begin, trees, box = np.full(len(T_), -1), np.full(len(leaf), -1), [], [], []
    for s in range(17):
        x0, z0 = (-HALF + s % 4*PART, -HALF + s//4*PART) if s < 16 else (-640, -640); side = PART/3 if s < 16 else 1280/6; n_ = 3 if s < 16 else 6; own = np.nonzero(part == s)[0]; m = pos[T_[own]].mean(1); cell = np.clip(np.floor((m[:, 0] - x0)/side), 0, n_ - 1).astype(int) + n_*np.clip(np.floor((m[:, 2] - z0)/side), 0, n_ - 1).astype(int); chunks, V, I = [], [], []
        begin.append(len(box)); cells = np.unique(cell)
        for c in cells: # every chunk has its own points in the order in which they are used: stand-ins for far away, big, middle, small things
            t = own[cell == c]; t = t[np.argsort(cls[t], kind='stable')]; q = T_[t].ravel(); row = np.ascontiguousarray(A[q]); _, first, back = np.unique(row.view([('', row.dtype)]*row.shape[1]).ravel(), return_index=True, return_inverse=True); o = np.argsort(first); rank = np.empty(len(o), int); rank[o] = np.arange(len(o)); I.append(rank[back.ravel()]); V.append(row[first[o]]); b = V[-1][:, :3]*(.02 if s == 16 else .01); most = max(most, len(o)); assert len(o) < 65536
            who[t] = len(box); box.append(1); chunks.append([len(o), *(np.cumsum(np.bincount(cls[t], minlength=4))*3).tolist(), *[round(float(x), 1) for x in (*b.min(0), *b.max(0))]])
        l = np.nonzero(ls == s)[0]; r.shuffle(l); lc = np.clip(np.floor((leaf[l, 0] - x0)/side), 0, n_ - 1).astype(int) + n_*np.clip(np.floor((leaf[l, 2] - z0)/side), 0, n_ - 1).astype(int); o = np.argsort(lc, kind='stable'); l, lc = l[o], lc[o]; green = []; V = np.concatenate(V) # leaves in the same squares, in any order, so that a part of them is enough from far away
        for c in np.unique(lc): i = l[lc == c]; tree[i] = sum(map(len, trees)) + len(green); green.append([len(i), *[round(float(x), 1) for x in (*(leaf[i, :3].min(0) - .9), *(leaf[i, :3].max(0) + .9))]])
        trees.append(green); cm = 2 if s == 16 else 1; hb = json.dumps(dict(chunks=chunks, leaf=len(l), trees=green, cm=cm, **({} if len(TIMES) == 3 else dict(times=len(TIMES)))), separators=(',', ':')).encode(); hb += b' '*(-len(hb) % 4); parts = [len(hb).to_bytes(4, 'little'), hb]
        def put(a, t): # columns one after the other as differences
            for c_ in (a.T if a.ndim > 1 else [a]): parts.append(np.diff(c_, prepend=0).astype({'h': np.int16, 'H': np.uint16, 'b': np.uint8}[t]).tobytes())
            n = sum(map(len, parts)) % 4; parts.append(b'\0'*(-n % 4))
        put(V[:, :4], 'h'); put(V[:, 4:6], 'h'); put(V[:, 6:10], 'H'); put(V[:, 10:14], 'b'); put(np.concatenate(I), 'H'); put(np.round(leaf[l, :3]*100/cm).astype(np.int64), 'h'); put(np.round(leaf[l, 3:9]*1000).astype(np.int64), 'h'); put(LL[l], 'b'); put(leaf[l, 10].astype(np.int64), 'b'); b = b''.join(parts); open(OUT + f'city-{s}.bin', 'wb').write(b); sizes.append((len(V), sum(map(len, I))//3, len(b)))
    a = np.array(sizes); print('points', a[:, 0].tolist(), 'triangles', a[:, 1].tolist()); print('bytes', a[:, 2].sum(), 'most points in a chunk', most) # squeeze.mjs packs them
    C = J['cloth']; m = np.array([[(c[0] + c[2])/2, c[4]*.4 + c[5]*.6, (c[1] + c[3])/2] for c in C]); w = np.array([[c[1] - c[3], 0, c[2] - c[0]] for c in C]); w /= np.maximum(.01, np.linalg.norm(w, axis=1))[:, None]; Q = []
    for sg in (1, -1):
        e = light(m + w*sg*.25, 0.)/255; o = []
        for i, t in enumerate(TIMES):
            l = e[:, i*3:i*3 + 3]**2*GAIN[t]
            if t in sunk: S_ = SUN[t]; l = l + sunk[t]*(np.maximum(0, w @ S_*sg)*free(m + w*sg*.3, S_) + .35*np.maximum(0, -(w @ S_)*sg)*free(m - w*sg*.3, S_))[:, None]
            o.append(np.sqrt(np.clip(l/GAIN[t], 0, 1))*255)
        Q.append(np.concatenate(o, 1))
    Q = np.round(np.concatenate(Q, 1)).astype(int).tolist(); cloth = [[round(x, 2) if isinstance(x, float) else x for x in c[:8]] + [q] for c, q in zip(C, Q)]
    P_ = np.array([[(w_['x0'] + w_['x1'])/2 if 'x0' in w_ else w_['x'], w_['y'] + .2, (w_['z0'] + w_['z1'])/2 if 'z0' in w_ else w_['z']] for w_ in M['POOLS']]); pool = free(P_, SUN[TIMES[0]]).astype(int).tolist()
    n, m = len(box), sum(map(len, trees)); np.savez(OUT + 'chunks.npz', who=who, tree=tree, n=n, m=m); print(n, 'pieces,', m, 'of leaves'); head = dict(see=dict(cell=SEE, levels=LEVELS, first=begin, trees=np.cumsum([n] + [len(t) for t in trees])[:-1].tolist(), size=(n + m + 7)//8), high=D['high'].tolist(), far=int(D['chigh']), cloth=cloth, wires=[[[round(x, 2) for x in p] for p in w_] for w_ in J['wires']], niche=J['niche'], pool=pool, gain=GAIN, layers=LAYERS, sun={t: [round(float(x), 4) for x in SUN[t]] for t in TIMES}); json.dump(head, open(TO + 'city.json', 'w'), separators=(',', ':'))
for f in sorted(os.listdir(TO)): print(f, os.path.getsize(TO + f))
