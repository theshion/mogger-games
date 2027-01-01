"""Puts the building together for the phones: OUT=folder TO=../../../public/img/quiet python pack.py things|shell|skins|signs|people
near.bin, far.bin: uint32 length of the head, the head (JSON), then the numbers one kind after the other, each stored as the difference to the point before. squeeze.mjs (next door, in act) packs them once more."""
import json, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:] = [H, H + '/../act'] + [p for p in sys.path if os.path.abspath(p or '.') not in (H, os.path.abspath(H + '/../act'))]
import numpy as np
from PIL import Image
from look import *
OUT = os.environ.get('OUT', H + '/../out/quiet/') + '/'; TO = os.environ.get('TO', H + '/../../../public/img/quiet') + '/'; os.makedirs(TO, exist_ok=True); what = sys.argv[1:] or ['things', 'shell', 'skins', 'signs']
class Box: # numbers, column by column
    def __init__(self): self.p = []
    def put(self, a, t):
        for c in (a.T if a.ndim > 1 else [a]): self.p.append(np.diff(c, prepend=0).astype({'h': np.int16, 'H': np.uint16, 'b': np.uint8}[t]).tobytes())
        self.p.append(b'\0'*(-sum(map(len, self.p)) % 4))
    def save(self, name, head): h = json.dumps(head, separators=(',', ':')).encode(); h += b' '*(-len(h) % 4); b = b''.join([len(h).to_bytes(4, 'little'), h, *self.p]); open(OUT + name, 'wb').write(b); return len(b)
def weld(A): # every different row once, in the order of use
    A = np.ascontiguousarray(A); _, first, back = np.unique(A.view([('', A.dtype)]*A.shape[1]).ravel(), return_index=True, return_inverse=True); o = np.argsort(first); rank = np.empty(len(o), int); rank[o] = np.arange(len(o)); return A[first[o]], rank[back.ravel()]
def near_uv(uv, ch, n): lo = np.full((n, 2), 1e9); hi = -lo; np.minimum.at(lo, ch, uv); np.maximum.at(hi, ch, uv); return uv - np.round((lo + hi)/2)[ch]
def flip(name, count, across=6, n=512): # every square stands on its head: the first row is v = 0
    a = np.asarray(Image.open(OUT + name).convert('RGBA')).copy()
    for i in range(count): y, x = i//across*n, i % across*n; a[y:y + n, x:x + n] = a[y:y + n, x:x + n][::-1]
    return a
def save(a, name, q, half=False): im = Image.fromarray(a); im = im.resize((a.shape[1]//2, a.shape[0]//2), Image.BOX) if half else im; im.save(TO + name, quality=q, method=6); print(name, im.size, os.path.getsize(TO + name)//1024, 'kB')
if 'skins' in what: a = flip('skins.png', len(LAYERS)); save(a[..., :3], 'skins.webp', 66); save(a[..., 3], 'skins-a.webp', 68, True)
if 'shell' in what: a = flip('shell.png', len(SHELL)); save(a[..., :3], 'shell.webp', 70); save(a[..., 3], 'shell-h.webp', 72, True)
if 'signs' in what: a = np.asarray(Image.open(OUT + 'signs.png').convert('RGBA')); save(np.array(a), 'signs.webp', 78)
if 'people' in what: # one picture with the colours and the shade in the folds, one with the bumps, one that says what takes which colour
    import glob, shutil
    for f in sorted(glob.glob(OUT + '*-c.png')):
        who = os.path.basename(f)[:-6]; g = lambda k, m='RGB': np.asarray(Image.open(OUT + f'{who}-{k}.png').convert(m)).astype(np.float32)/255; c, ao = g('c')**2.2, g('o', 'L')[..., None]; out = np.clip(c*(.30 + .70*np.clip(ao*1.15, 0, 1)), 0, 1)**.5; im = lambda a: np.round(np.clip(a, 0, 1)*255).astype(np.uint8)
        save(im(out), who + '-c.webp', 78); save(im(g('n')), who + '-n.webp', 80); save(im(g('m')), who + '-m.webp', 72, True); shutil.copy(OUT + who + '.bin', TO)
def one(k): # a thing in its fine and its plain shape: points, directions, how open every point lies
    from made import make, CAT, BYK, P, UV, LA, GL, TI, IX, CH, FAR, SZ; from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    r = np.random.default_rng(5); R = 28; dirs = r.normal(size=(R, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]; make(k); f, s = np.array(FAR), np.array(SZ); p, uv, la, gl = np.array(P, float), np.array(UV, float), np.array(LA), np.array(GL); ti = np.array([(*c[:3], 0.) if len(c) == 4 else (*c, 1.) for c in TI]); ix = np.array(IX, int)
    near_, plain_ = f == 0, (f == 1) | (s > .23); plain_ = plain_ if plain_.any() else near_; big = ix[near_]; m = p[big]; nn = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); good = np.linalg.norm(nn, axis=1) > 1e-9; sc = rs.EmbreeScene(robust=True); b = BYK.get(k.split('__')[0]); up = not b or b.get('wall') or b.get('ceil'); fl = np.array([[-9, -.004, -9], [9, -.004, -9], [9, -.004, 9], [-9, -.004, 9]]); T = big[good] if up else np.concatenate([big[good], [[len(p), len(p) + 2, len(p) + 1], [len(p), len(p) + 3, len(p) + 2]]]); TriangleMesh(sc, np.concatenate([p, fl]).astype(np.float32), T.astype(np.int32)); out = []
    for keep in (near_, plain_):
        t = ix[keep]; m = p[t]; n = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); a = np.linalg.norm(n, axis=1); t, n = t[a > 1e-9], (n/np.maximum(a, 1e-12)[:, None])[a > 1e-9]; q = t.ravel(); fn = np.repeat(n, 3, 0); key = np.round(p[q]*500).astype(np.int64)@np.array([4000037, 2003, 1]); _, g = np.unique(key, return_inverse=True); g = g.ravel(); ord_ = np.argsort(g, kind='stable'); cut = np.r_[0, np.nonzero(np.diff(g[ord_]))[0] + 1, len(g)]; area = np.repeat(np.linalg.norm(np.cross(p[t][:, 1] - p[t][:, 0], p[t][:, 2] - p[t][:, 0]), axis=1), 3); sn = np.zeros_like(fn)
        for i in range(len(cut) - 1): w = ord_[cut[i]:cut[i + 1]]; c = fn[w] @ fn[w].T > .62; sn[w] = (c[..., None]*(fn[w]*area[w][:, None])[None]).sum(1)
        sn /= np.maximum(np.linalg.norm(sn, axis=1), 1e-12)[:, None]; mid = np.repeat(p[t].mean(1), 3, 0); o = p[q]*.94 + mid*.06 + fn*.006; d = dirs[None]*np.sign((dirs[None]*fn[:, None]).sum(-1))[..., None]; w = (d*fn[:, None]).sum(-1); free = np.asarray(sc.run(np.repeat(o, R, 0).astype(np.float32), np.ascontiguousarray(d.reshape(-1, 3)).astype(np.float32), dists=np.full(len(o)*R, .55, np.float32), query='OCCLUDED')).reshape(-1, R) < 0; ao = (free*w).sum(1)/w.sum(1)
        ch = np.array(CH)[q]; _, ch = np.unique(ch, return_inverse=True); u = near_uv(uv[q], ch.ravel(), ch.max() + 1); assert np.abs(u).max()*512 < 32700, (k, np.abs(u).max()); unit = 1000 if k in ('heli', 'rotor') else 2000; A = np.c_[np.round(p[q]*unit), la[q], np.round(u*512), np.round(sn*126), np.round(ao*255/16)*16, np.round(np.clip(ti[q][:, :3], 0, 1)*255), gl[q], ti[q][:, 3]].astype(np.int64); assert np.abs(A[:, :3]).max() < 32700, k
        A[:, 9] = np.clip(A[:, 9], 0, 254)//2*2 + (A[:, 14] > 0); V, I = weld(A[:, :14]); assert len(V) < 65536; out.append((V[:, :4], V[:, 4:6], V[:, 6:10], V[:, 10:14], I))
    return k, out
if 'things' in what: # a point: place and surface, uv, direction and how open it lies, colour and glow
    import multiprocessing as mp; from made import NAMES
    with mp.get_context('fork').Pool(4) as pool: got = dict(pool.map(one, NAMES, chunksize=6))
    for lod, name in enumerate(('near.bin', 'far.bin')):
        cols = [np.concatenate([got[k][lod][i] for k in NAMES]) for i in range(5)]; b = Box(); [b.put(c, t) for c, t in zip(cols, 'hhbbH')]; n = [[len(got[k][lod][0]), len(got[k][lod][4])] for k in NAMES]; size = b.save(name, dict(kinds=NAMES, n=n, unit=2000)); print(name, 'triangles', sum(q for _, q in n)//3, 'points', sum(q for q, _ in n), 'bytes', size)
