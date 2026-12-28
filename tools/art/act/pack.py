"""Puts the lot together for the phones: OUT=folder TO=../../../public/img/act python pack.py lot|things|skins|air|people   (the light: light.py)
lot-<part>.bin, near.bin, far.bin, air.bin: uint32 length of the head, the head (JSON), then the numbers one kind after the other, each stored as the difference to the point before (packs better). squeeze.mjs packs them once more."""
import json, math, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import numpy as np
from PIL import Image
from look import *
OUT = os.environ.get('OUT', H + '/../out/act/') + '/'; TO = os.environ.get('TO', H + '/../../../public/img/act') + '/'; os.makedirs(TO, exist_ok=True); what = sys.argv[1:] or ['lot', 'things', 'skins']
SEE, LEVELS, HALF = 5.5, [3.05, 6.2], 110 # squares of 5.5 metres, three heights: on the ground, on the floor above, higher up
GAIN, DIM = 3.2, 1.6 # as in light.py
class Box: # numbers, column by column
    def __init__(self): self.p = []
    def put(self, a, t):
        for c in (a.T if a.ndim > 1 else [a]): self.p.append(np.diff(c, prepend=0).astype({'h': np.int16, 'H': np.uint16, 'b': np.uint8}[t]).tobytes())
        self.p.append(b'\0'*(-sum(map(len, self.p)) % 4))
    def save(self, name, head): h = json.dumps(head, separators=(',', ':')).encode(); h += b' '*(-len(h) % 4); b = b''.join([len(h).to_bytes(4, 'little'), h, *self.p]); open(OUT + name, 'wb').write(b); return len(b)
def weld(A): # every different row once, in the order of use. Gives the rows and the number of the row for every point
    A = np.ascontiguousarray(A); _, first, back = np.unique(A.view([('', A.dtype)]*A.shape[1]).ravel(), return_index=True, return_inverse=True); o = np.argsort(first); rank = np.empty(len(o), int); rank[o] = np.arange(len(o)); return A[first[o]], rank[back.ravel()]
def near_uv(uv, ch, n): lo = np.full((n, 2), 1e9); hi = -lo; np.minimum.at(lo, ch, uv); np.maximum.at(hi, ch, uv); return uv - np.round((lo + hi)/2)[ch] # whole tiles come off, so that the numbers stay small
if 'skins' in what: # colours, and beside it how much of its own colour a point takes. Every square stands on its head: the first row is v = 0
    a = np.asarray(Image.open(OUT + 'skins.png')).copy(); n = 512
    for i in range(len(LAYERS)): y, x = i//8*n, i % 8*n; a[y:y + n, x:x + n] = a[y:y + n, x:x + n][::-1]
    Image.fromarray(a[..., :3]).save(TO + 'skins.webp', quality=64, method=6); Image.fromarray(a[..., 3]).resize((a.shape[1]//2, a.shape[0]//2), Image.BOX).save(TO + 'skins-a.webp', quality=68, method=6)
if 'people' in what: # one picture with the colours and the shade in the folds, one with the bumps, one that says what takes which colour
    import shutil
    for who in ('suit', 'crew'):
        if not os.path.exists(OUT + who + '-c.png'): continue
        g = lambda k, m='RGB': np.asarray(Image.open(OUT + f'{who}-{k}.png').convert(m)).astype(np.float32)/255; c, ao = g('c')**2.2, g('o', 'L')[..., None]; out = np.clip(c*(.30 + .70*np.clip(ao*1.15, 0, 1)), 0, 1)**.5; im = lambda a: Image.fromarray(np.round(np.clip(a, 0, 1)*255).astype(np.uint8))
        im(out).save(TO + who + '-c.webp', quality=78, method=6); im(g('n')).save(TO + who + '-n.webp', quality=80, method=6); im(g('m')).save(TO + who + '-m.webp', quality=74, method=6); shutil.copy(OUT + who + '.bin', TO)
if 'things' in what: # all things in their fine and their plain shape. A point: place and picture, uv, direction and how open it lies, colour and glow
    from made import *; from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    r = np.random.default_rng(5); dirs = r.normal(size=(40, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]; KINDS_, LOD = [c['k'] for c in CAT] + EXTRA, ([], []); cols = ([[], [], [], [], []], [[], [], [], [], []]); own = json.load(open(OUT + 'props.json')); tot = [0, 0]
    for k in KINDS_:
        make(k); f, s = np.array(FAR), np.array(SZ); p, uv, la, gl = np.array(P, float), np.array(UV, float), np.array(LA), np.array(GL); ti = np.array([(*c[:3], 0.) if len(c) == 4 else (*c, 1.) for c in TI]); ix = np.array(IX, int) # ti[3] = 0: takes the colour of the piece
        near_, plain_ = f == 0, (f == 1) | (s > .23); plain_ = plain_ if plain_.any() else near_; big = ix[near_]; m = p[big]; nn = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); good = np.linalg.norm(nn, axis=1) > 1e-9; sc = rs.EmbreeScene(robust=True); fl = np.array([[-9, -.004, -9], [9, -.004, -9], [9, -.004, 9], [-9, -.004, 9]]); wall = k in {c['k'] for c in CAT if c['wall']}; TriangleMesh(sc, np.concatenate([p, fl]).astype(np.float32), np.concatenate([big[good], [] if wall else [[len(p), len(p) + 2, len(p) + 1], [len(p), len(p) + 3, len(p) + 2]]] if not wall else [big[good]]).astype(np.int32))
        for lod, keep in enumerate((near_, plain_)):
            t = ix[keep]; m = p[t]; n = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); a = np.linalg.norm(n, axis=1); t, n = t[a > 1e-9], (n/np.maximum(a, 1e-12)[:, None])[a > 1e-9]; q = t.ravel(); fn = np.repeat(n, 3, 0); key = np.round(p[q]*500).astype(np.int64)@np.array([4000037, 2003, 1]); _, g = np.unique(key, return_inverse=True); g = g.ravel(); ord_ = np.argsort(g, kind='stable'); cut = np.r_[0, np.nonzero(np.diff(g[ord_]))[0] + 1, len(g)]; area = np.repeat(np.linalg.norm(np.cross(p[t][:, 1] - p[t][:, 0], p[t][:, 2] - p[t][:, 0]), axis=1), 3); sn = np.zeros_like(fn)
            for i in range(len(cut) - 1): # soft where faces meet at a flat angle, hard at an edge
                w = ord_[cut[i]:cut[i + 1]]; c = fn[w] @ fn[w].T > .62; sn[w] = (c[..., None]*(fn[w]*area[w][:, None])[None]).sum(1)
            sn /= np.maximum(np.linalg.norm(sn, axis=1), 1e-12)[:, None]; mid = np.repeat(p[t].mean(1), 3, 0); o = p[q]*.94 + mid*.06 + fn*.006; d = dirs[None]*np.sign((dirs[None]*fn[:, None]).sum(-1))[..., None]; w = (d*fn[:, None]).sum(-1); free = np.asarray(sc.run(np.repeat(o, 40, 0).astype(np.float32), np.ascontiguousarray(d.reshape(-1, 3)).astype(np.float32), dists=np.full(len(o)*40, .55, np.float32), query='OCCLUDED')).reshape(-1, 40) < 0; ao = (free*w).sum(1)/w.sum(1)
            ch = np.array(CH)[q]; _, ch = np.unique(ch, return_inverse=True); u = near_uv(uv[q], ch.ravel(), ch.max() + 1); assert np.abs(u).max()*512 < 32700, (k, np.abs(u).max()); A = np.c_[np.round(p[q]*2000), la[q], np.round(u*512), np.round(sn*126), np.round(ao*255/16)*16, np.round(np.clip(ti[q][:, :3], 0, 1)*255), gl[q], ti[q][:, 3]].astype(np.int64); assert np.abs(A[:, :3]).max() < 32700, k
            A[:, 9] = np.clip(A[:, 9], 0, 254)//2*2 + (A[:, 14] > 0); V, I = weld(A[:, :14]); assert len(V) < 65536; LOD[lod].append([len(V), len(I)]); tot[lod] += len(I)//3
            for c_, v in zip(cols[lod], (V[:, :4], V[:, 4:6], V[:, 6:10], V[:, 10:14], I)): c_.append(v)
    for lod, name in enumerate(('near.bin', 'far.bin')):
        b = Box(); [b.put(np.concatenate(c), t) for c, t in zip(cols[lod], 'hhbbH')]; size = b.save(name, dict(kinds=KINDS_, n=LOD[lod], unit=2000)); print(name, 'triangles', tot[lod], 'points', sum(n for n, _ in LOD[lod]), 'bytes', size)
def cells(m, s): # the square of a face within its part: 0 to 3, inside of a hall 4 to 7 (the phone counts the same way, see place() in world.js)
    x0, z0 = (-HALF + s % 4*55, -HALF + s//4*55) if s < 16 else (-430, -430); side, n = (27.5, 2) if s < 16 else (215, 4); c = np.clip(np.floor((m[:, 0] - x0)/side), 0, n - 1).astype(int) + n*np.clip(np.floor((m[:, 2] - z0)/side), 0, n - 1).astype(int)
    if s < 16: c += 4*np.any([(m[:, 0] > h[0] + .3) & (m[:, 0] < h[1] - .3) & (m[:, 2] > h[2] + .3) & (m[:, 2] < h[3] - .3) & (m[:, 1] < 10.3) for h in HALLS_], axis=0)
    return c
if 'lot' in what: # one file for each of the sixteen places and one for the town around, a small one that says what there is
    D = dict(np.load(OUT + 'lot.npz')); M = json.load(open(OUT + 'map.json')); HALLS_ = [(h['x0'], h['x1'], h['z0'], h['z1']) for h in M['DECOR'] if h['n'] == 'hall']; T_, ch, sec, cls = D['idx'].astype(np.int64), D['chart'], D['sec'], D['cls'].astype(int); lay = D['layer'] & 63; keep = lay[T_[:, 0]] != 61; T_, cls = T_[keep], cls[keep]; special = np.isin(lay[T_[:, 0]], (62, L['cut'])); cls[special] = 4 # water is drawn on its own, glass and lattices come after everything else
    pos, uv = D['pos'].astype(np.float64), D['uv'].astype(np.float64); part = sec[ch[T_[:, 0]]].astype(int); ps = sec[ch]; unit, fine = np.where(ps == 16, .02, .01), np.where(ps == 16, 64., 512.); uv = near_uv(uv, ch, len(sec)); assert (np.abs(uv).max(1)*fine).max() < 32700, (np.abs(uv).max(1)*fine).max()
    far_only = np.isin(ch, D['proxy'][:, 0]); lm = np.round(D['lm']*8).astype(np.int64); lm[far_only] = 65535; A = np.c_[np.round(pos/unit[:, None]), D['layer'], np.round(uv*fine[:, None]), lm, np.round(D['lc']*8), np.round(np.clip(D['tint'], 0, 1)*255), D['glow']].astype(np.int64); sizes, box, begin, number, who = [], [], [], [], np.full(len(T_), -1); most = 0
    for s in range(17):
        own = np.nonzero(part == s)[0]; cell = cells(pos[T_[own]].mean(1), s); chunks, V, I = [], [], []; begin.append(len(box)); number.append([-1]*(8 if s < 16 else 16)); [number[-1].__setitem__(int(c), len(box) + i) for i, c in enumerate(np.unique(cell))]
        for c in np.unique(cell): # every piece has its own points in the order in which they are used: stand-ins for far away, big, middle, small things, at last what one can see through
            t = own[cell == c]; t = t[np.argsort(cls[t], kind='stable')]; v, i = weld(A[T_[t].ravel()]); I.append(i); V.append(v); b = v[:, :3]*(.02 if s == 16 else .01); most = max(most, len(v)); assert len(v) < 65536, (s, c, len(v)); who[t] = len(box); box.append(1); chunks.append([len(v), *(np.cumsum(np.bincount(cls[t], minlength=5))*3).tolist(), *[round(float(x), 1) for x in (*b.min(0), *b.max(0))], int(c)])
        V = np.concatenate(V); b = Box(); b.put(V[:, :4], 'h'); b.put(V[:, 4:6], 'h'); b.put(V[:, 6:10], 'H'); b.put(V[:, 10:14], 'b'); b.put(np.concatenate(I), 'H'); sizes.append((len(V), sum(map(len, I))//3, b.save(f'lot-{s}.bin', dict(chunks=chunks))))
    a = np.array(sizes); print('points', a[:, 0].tolist(), 'triangles', a[:, 1].tolist()); print('all', a[:, :2].sum(0).tolist(), 'bytes', a[:, 2].sum(), 'most points in a piece', most, 'pieces', len(box)); np.savez(OUT + 'chunks.npz', who=who, keep=keep, n=len(box))
    leaf = D['leaf'].astype(np.float64); J = json.load(open(OUT + 'lot.json')); head = dict(see=dict(cell=SEE, levels=LEVELS, first=begin, cells=number[:16], size=(len(box) + 7)//8), high=D['high'].tolist(), far=int(D['chigh']), gain=GAIN, dim=DIM, layers=LAYERS, cloth=J['cloth'], wires=J['wires'], niche=J['niche'], leaf=np.round(leaf, 3).tolist()); json.dump(head, open(OUT + 'lot-head.json', 'w'), separators=(',', ':')); print('leaves', len(leaf), 'cloth', len(J['cloth']), 'wires', len(J['wires']), 'niche', len(J['niche']))
def shot(job): # rays from places where a camera can be: which pieces of the lot do they meet?
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    seed, bins = job; r = np.random.default_rng(seed); G = globals(); sc = rs.EmbreeScene(robust=True); TriangleMesh(sc, G['V_'], G['F_']); C_ = G['CLEAR']
    def first(o, d): # glass does not end the look: up to three panes are passed
        out = []; t0 = np.zeros(len(o), np.float32); at_ = o.copy(); go = np.arange(len(o))
        for _ in range(4):
            h = sc.run(at_[go], d[go], output=1); p, t = np.asarray(h['primID']), np.asarray(h['tfar']); ok = p >= 0; q = np.full(len(o), -1); q[go[ok]] = p[ok]; out.append(q); t0[go] = np.where(ok, t0[go] + t, 1e3); th = ok & C_[np.maximum(p, 0)]; go = go[th]
            if not len(go): break
            at_[go] = o[go] + d[go]*(t0[go] + .004)[:, None]; t0[go] += .004
        return out, t0
    if bins is None: # the camera hangs up to five metres behind somebody, but never in a wall
        e = np.repeat(G['EYES'][seed::4], 3, 0); a, b, l = r.uniform(0, 2*math.pi, len(e)), r.uniform(-.5, 1.1, len(e)), r.uniform(.6, 5.2, len(e)); d = np.stack([np.cos(b)*np.cos(a), np.sin(b), np.cos(b)*np.sin(a)], 1).astype(np.float32); h = sc.run(e, d, output=1); t = np.where(np.asarray(h['primID']) >= 0, np.asarray(h['tfar']) - .2, 1e3); return (e + d*np.maximum(0, np.minimum(t, l))[:, None].astype(np.float32))
    out = np.zeros((len(bins), G['SIZE']), bool)
    for k, i in enumerate(bins):
        q = G['CAMS'][i]; n = 36000; o = np.ascontiguousarray(q[r.integers(0, len(q), n)]); a = r.uniform(0, 2*math.pi, n); e = np.where(r.random(n) < .55, r.uniform(-.16, .16, n), np.arcsin(r.uniform(-1, 1, n))); d = np.ascontiguousarray(np.stack([np.cos(e)*np.cos(a), np.sin(e), np.cos(e)*np.sin(a)], 1).astype(np.float32))
        for p in first(o, d)[0]: out[k, G['WHO'][p[p >= 0]]] = True
    return out
if 'seen' in what: # what can be seen at all from every square of the lot at every height, one bit for each piece: the phone does not draw the rest
    import multiprocessing as mp, time; t0 = time.time(); D = dict(np.load(OUT + 'lot.npz')); C = np.load(OUT + 'chunks.npz'); EYES = np.array(json.load(open(OUT + 'eyes.json')), np.float32); V_ = D['pos'].astype(np.float32); T_ = D['idx'][C['keep']]; real = D['cls'][C['keep']] > 0; F_, WHO = np.ascontiguousarray(T_[real].astype(np.int32)), C['who'][real]; CLEAR = np.isin(D['layer'][F_[:, 0]] & 63, (62, L['cut'])); SIZE = int(C['n'])
    with mp.get_context('fork').Pool(4) as pool: P_ = np.concatenate([EYES, *pool.map(shot, [(i, None) for i in range(4)])])
    N_ = round(HALF*2/SEE); CAMS, KEYS = [], []; lim = [-99., *LEVELS, 99.]; r = np.random.default_rng(6)
    for y in range(len(lim) - 1): # a little more than the square itself, so that nothing is missing at its edge
        q = P_[(P_[:, 1] > lim[y] - .5) & (P_[:, 1] < lim[y + 1] + .5)]; q = q[np.argsort(q[:, 0])]
        for i in range(N_):
            a = q[np.searchsorted(q[:, 0], -HALF + i*SEE - 1.):np.searchsorted(q[:, 0], -HALF + i*SEE + SEE + 1.)]
            for j in range(N_):
                b = a[(a[:, 2] > -HALF + j*SEE - 1.) & (a[:, 2] < -HALF + j*SEE + SEE + 1.)]
                if len(b) > 5: KEYS.append((y*N_ + j)*N_ + i); CAMS.append(b if len(b) < 3000 else b[r.integers(0, len(b), 3000)])
    print(len(P_), 'places for a camera,', len(CAMS), f'of {N_*N_*(len(lim) - 1)} squares, {time.time() - t0:.0f} s', flush=True); jobs = np.array_split(np.random.default_rng(7).permutation(len(CAMS)), 24)
    with mp.get_context('fork').Pool(4) as pool: o = pool.map(shot, [(100 + k, j) for k, j in enumerate(jobs)], chunksize=1)
    B = np.zeros((len(CAMS), SIZE), bool); [B.__setitem__(j, x) for j, x in zip(jobs, o)]; at = np.zeros(N_*N_*(len(lim) - 1), np.uint16); at[KEYS] = np.arange(len(KEYS)) + 1; c = B.sum(1); print('pieces seen: middle', int(np.median(c)), 'nine of ten', int(np.percentile(c, 90)), 'most', c.max(), 'of', SIZE, f'{time.time() - t0:.0f} s'); open(OUT + 'seen.bin', 'wb').write(at.tobytes() + np.packbits(B, 1, bitorder='little').tobytes())
if 'air' in what: # the light in the air on a grid of two metres: from all sides and from where most of it comes, with everything on and with the lamps that never go out
    G = np.load(OUT + 'air.npz'); a = G['light'].astype(np.float64); ok = G['ok']; print('points in the air', ok.shape, 'usable', f'{ok.mean():.2f}') # light: [all or safe, y, z, x, six sides, rgb]
    c0 = a.mean(-2); c1 = np.stack([(a[..., 0, :] - a[..., 1, :])/2, (a[..., 2, :] - a[..., 3, :])/2, (a[..., 4, :] - a[..., 5, :])/2], -2); lum = np.array([.35, .45, .2]); way = (c1*lum).sum(-1)/np.maximum((c0*lum).sum(-1), 1e-5)[..., None]; b = Box(); g = np.array([GAIN, DIM])[:, None, None, None, None]; e = np.round(np.sqrt(np.clip(c0/g, 0, 1))*255).astype(np.int64); d = np.round(np.clip(way, -1, 1)*127).astype(np.int64)
    e[:, ~ok] = 0; d[:, ~ok] = 0; b.put(ok.astype(np.int64).ravel(), 'b')
    for k in (0, 1): b.put(e[k].reshape(-1, 3), 'b'); b.put(d[k].reshape(-1, 3), 'b')
    print('air.bin', b.save('air.bin', dict(from_=G['at0'].tolist(), step=float(G['step']), heights=G['heights'].tolist(), n=list(ok.shape), gain=[GAIN, DIM])))
