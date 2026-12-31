"""From the raw light to what the phones load: OUT=folder python light.py -> public/img/gallery/light-0.webp, light-1.webp, OUT/air.npz. The filter against noise is the one that comes with Blender, used as in act/light.py."""
import importlib.util, json, os, sys; H = os.path.dirname(os.path.abspath(__file__)); import numpy as np
from PIL import Image
_s = importlib.util.spec_from_file_location('actlight', H + '/../act/light.py'); A = importlib.util.module_from_spec(_s); _s.loader.exec_module(A)
OUT = os.environ.get('OUT', H + '/../out/gallery/') + '/'; TO = H + '/../../../public/img/gallery/'; GAIN = 3.2
def soft(a): # what is brighter than white is pulled down gently, or the sun would burn holes into the floor
    m = a.max(-1, keepdims=True); k = GAIN*.62; n = np.where(m > k, k + (GAIN - k)*(1 - np.exp(-(m - k)/(GAIN - k))), m); return a*n/np.maximum(m, 1e-6)
def pieces(k): # every wall has a square of its own on the map: x, y, width, height
    d = np.load(OUT + 'hall.npz'); I = d['idx'].astype(int); n = len(d['pos']); e = np.concatenate([I[:, [0, 1]], I[:, [1, 2]]]); c = np.arange(n); old = None
    while old is None or (old != c).any(): old = c.copy(); q = np.minimum(c[e[:, 0]], c[e[:, 1]]); np.minimum.at(c, e[:, 0], q); np.minimum.at(c, e[:, 1], q)
    c = np.unique(c, return_inverse=True)[1]; lm = d['lm']; m = c.max() + 1; a = np.full((m, 2), 1e9); b = np.zeros((m, 2)); np.minimum.at(a, c, lm); np.maximum.at(b, c, lm); on = np.zeros(m, bool); on[c[d['map'] == k]] = True; used = np.zeros(m, bool); used[c[I.ravel()]] = True; a, b = np.floor(a).astype(int), np.floor(b).astype(int) + 1; return np.concatenate([a, b - a], 1)[on & used]
def tidy(a, k, P=12, W=2048, H=2048): # the filter looks at neighbours, and for a small piece those are strangers. So every small one gets its own mirror images around it
    plain = A.denoise(a); out = plain.copy(); R = pieces(k); R = R[R[:, 2:].min(1) < 110]; R = R[np.argsort(-R[:, 3], kind='stable')]; x = y = top = 0; put = [[]]
    for x0, y0, w, h in R:
        if w + 2*P > W: continue
        if x + w + 2*P > W: x, y = 0, y + top; top = 0
        if y + h + 2*P > H: x = y = top = 0; put.append([])
        put[-1].append((x0, y0, w, h, x, y)); x += w + 2*P; top = max(top, h + 2*P)
    for l in put:
        q = np.zeros((H, W, 3), np.float32)
        for x0, y0, w, h, x, y in l: q[y:y + h + 2*P, x:x + w + 2*P] = np.pad(a[y0:y0 + h, x0:x0 + w], ((P, P), (P, P), (0, 0)), 'symmetric')
        q = A.denoise(q)
        for x0, y0, w, h, x, y in l: # the calmer one of both, and what is still restless is smoothed inside of its own edges
            u, v, r, s = max(0, x0 - 1), max(0, y0 - 1), min(a.shape[1], x0 + w + 1), min(a.shape[0], y0 + h + 1); one = np.pad(plain[y0:y0 + h, x0:x0 + w], ((3, 3), (3, 3), (0, 0)), 'symmetric'); two = q[y + P - 3:y + P + h + 3, x + P - 3:x + P + w + 3]; c = min((one, two), key=unrest)
            for _ in range(7):
                if unrest(c) < .012: break
                c = np.pad(blur(c)[3:-3, 3:-3], ((3, 3), (3, 3), (0, 0)), 'symmetric')
            out[v:s, u:r] = c[3 + v - y0:3 + s - y0, 3 + u - x0:3 + r - x0]
    print('small pieces', len(R), 'in', len(put)); return out
def blur(c):
    for ax in (0, 1): c = c*.5 + (np.roll(c, 1, ax) + np.roll(c, -1, ax))*.25
    return c
def unrest(c): m = c.mean(-1); return float(np.abs(m - blur(m[..., None])[..., 0])[1:-1, 1:-1].mean()/max(m.mean(), 1e-4))
def air():
    q = np.load(OUT + 'raw-air.npz'); a, X, Y, Z = q['a'].astype(np.float32), q['x'], q['y'], q['z']; ok = a.reshape(*a.shape[:3], -1).max(-1) > .012; m = .10
    for s in json.load(open(OUT + 'map.json'))['S']:
        if s.get('glass') or s['m'] in ('ground', 'roof') or s['k'] == 'r' and s.get('thin'): continue
        i = (X > s['x0'] - m) & (X < s['x1'] + m); j = (Z > s['z0'] - m) & (Z < s['z1'] + m); k = (Y > s['y0'] - m) & (Y < s['y1'] + m); ok[np.ix_(k, j, i)] = False
    e = a.mean(3); lum = a @ np.array((.3, .55, .15), np.float32); d = np.stack([lum[..., 0] - lum[..., 1], lum[..., 2] - lum[..., 3], lum[..., 4] - lum[..., 5]], -1)/np.maximum(2*lum.mean(-1, keepdims=True), .02); l = np.linalg.norm(d, axis=-1, keepdims=True); d = d*np.minimum(1, .85/np.maximum(l, 1e-6)); v = np.concatenate([e, d], -1); out = v.copy(); w = ok.astype(np.float32)
    for y in range(len(Y)): # what lies inside of a wall takes the mean of its neighbours
        c, n = v[y]*w[y][..., None], w[y].copy()
        for _ in range(14):
            if n.min() > 0: break
            s_, t = np.zeros_like(c), np.zeros_like(n)
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): s_ += np.roll(c, (dy, dx), (0, 1)); t += np.roll(n, (dy, dx), (0, 1))
            new = (n == 0) & (t > 0); c[new] = s_[new]/t[new][:, None]; n[new] = 1
        out[y] = c
    np.savez(OUT + 'air.npz', v=out, x=X, y=Y, z=Z, gain=GAIN); print('air usable', f'{ok.mean():.3f}', 'middle', np.round(np.median(e[ok], 0), 2))
def lend(a, q, T): # points inside of another piece are black, and with them half a board: they borrow from the nearest free point that looks the same way
    import bpy; from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh; from mathutils.kdtree import KDTree; p, n = q['pos'], q['nor']; sc = rs.EmbreeScene(robust=True); TriangleMesh(sc, p.astype(np.float32), T.astype(np.int32)); r = np.random.default_rng(5); d = r.normal(size=(24, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; F = np.cross(p[T[:, 1]] - p[T[:, 0]], p[T[:, 2]] - p[T[:, 0]]); bad = np.zeros(len(p), bool); dark = np.flatnonzero(a.max(1) < .25*np.median(a.max(1)))
    for k in np.array_split(dark, max(1, len(dark)//60000)): D = np.where((d[None]*n[k][:, None]).sum(-1, keepdims=True) < 0, -d[None], d[None]); h = np.asarray(sc.run(np.repeat(p[k] + n[k]*.010, 24, 0).astype(np.float32), np.ascontiguousarray(D.reshape(-1, 3)).astype(np.float32), query='INTERSECT')).reshape(-1, 24); bad[k] = (((F[np.maximum(h, 0)]*D).sum(-1) > 0) & (h >= 0)).mean(1) > .45
    good = np.flatnonzero(~bad); s = p + n*.22; t = KDTree(len(good)); [t.insert(s[i], int(i)) for i in good]; t.balance(); w = np.flatnonzero(bad); a = a.copy(); new = np.zeros((len(w), 3), np.float32)
    for j, i in enumerate(w): f = t.find_n(s[i], 3); o = np.array([1/max(e[2], .01) for e in f]); new[j] = (a[[e[1] for e in f]]*o[:, None]).sum(0)/o.sum()
    a[w] = new; print('inside of something', len(w), 'of', len(p)); return a
def things(): # little noise is taken out by looking at the neighbours on the same model that look the same way
    a = np.load(OUT + 'raw-things.npy').astype(np.float32); q = np.load(OUT + 'things.npz'); T = q['idx'].astype(int); n = q['nor']; E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); w = np.clip((n[E[:, 0]]*n[E[:, 1]]).sum(1), 0, 1)**6; m = np.minimum(a.max(1, keepdims=True), 9.); a = a*m/np.maximum(a.max(1, keepdims=True), 1e-6); a = lend(a, q, T)
    for _ in range(2): s = a*2.; k = np.full(len(a), 2.); np.add.at(s, E[:, 0], a[E[:, 1]]*w[:, None]); np.add.at(k, E[:, 0], w); a = s/k[:, None]
    b = np.round(np.sqrt(np.clip(soft(a)/GAIN, 0, 1))*255).astype(np.uint8); np.save(OUT + 'things-l.npy', b); print('things', b.shape, 'middle', np.median(b, 0))
if __name__ == '__main__':
    for k in (0, 1):
        f = OUT + f'raw-{k}.npy'
        if not os.path.exists(f): continue
        a = np.load(f).astype(np.float32); w = A.seen(a); b = soft(tidy(A.fill(a, w), k)); im = Image.fromarray((np.sqrt(np.clip(b/GAIN, 0, 1))*255 + .5).astype(np.uint8)); hi = int(np.load(OUT + 'hall.npz')['high'][k]); im = im if im.size[0] == 2048 else im.resize((2048, hi), Image.BICUBIC); im.save(TO + f'light-{k}.webp', quality=84, method=6); m = b.max(-1); print(k, im.size, os.path.getsize(TO + f'light-{k}.webp')//1024, 'kB middle', np.round(np.median(m), 2), 'bright', np.round(np.percentile(m, [90, 98]), 2))
    if 'maps' in sys.argv: raise SystemExit
    if os.path.exists(OUT + 'raw-air.npz'): air()
    if os.path.exists(OUT + 'raw-things.npy') and len(np.load(OUT + 'raw-things.npy')) == len(np.load(OUT + 'things.npz')['pos']): things()
