"""From the raw light to what the phones load: OUT=folder TO=folder python light.py
light-<place>.webp with all details for one place and everything switched on, far.webp one coarse picture of all of it, safe.webp the same with only the lamps that never go out; air.npz: the light in the air for people and things."""
import os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import ctypes, glob, json, numpy as np
from PIL import Image
OUT = os.environ.get('OUT', H + '/../out/act/') + '/'; TO = os.environ.get('TO', H + '/../../../public/img/act') + '/'; GAIN, DIM = 3.2, 1.6 # what counts as white: with everything on, with the few lamps only
def denoise(a): # Intel's filter for light maps, which Blender brings along
    p = glob.glob(sys.prefix + '/lib/python*/site-packages/bpy/lib/libOpenImageDenoise.so*')
    if not p: print('no denoiser found'); return a
    [ctypes.CDLL(f, mode=ctypes.RTLD_GLOBAL) for f in sorted(glob.glob(os.path.dirname(p[0]) + '/libtbb.so*'))[:1]]; o = ctypes.CDLL(sorted(p)[0]); P_ = ctypes.c_void_p; S_ = ctypes.c_size_t
    for f, r, q in (('oidnReleaseFilter', None, [P_]), ('oidnReleaseDevice', None, [P_]), ('oidnNewDevice', P_, [ctypes.c_int]), ('oidnCommitDevice', None, [P_]), ('oidnNewFilter', P_, [P_, ctypes.c_char_p]), ('oidnSetSharedFilterImage', None, [P_, ctypes.c_char_p, P_, ctypes.c_int, S_, S_, S_, S_, S_]), ('oidnSetFilterBool', None, [P_, ctypes.c_char_p, ctypes.c_bool]), ('oidnCommitFilter', None, [P_]), ('oidnExecuteFilter', None, [P_]), ('oidnGetDeviceError', ctypes.c_int, [P_, ctypes.POINTER(ctypes.c_char_p)])): getattr(o, f).restype = r; getattr(o, f).argtypes = q
    dv = o.oidnNewDevice(1); o.oidnCommitDevice(dv); f = o.oidnNewFilter(dv, b'RT'); a = np.ascontiguousarray(a, np.float32); out = np.zeros_like(a); h, w = a.shape[:2]
    for n_, b in ((b'color', a), (b'output', out)): o.oidnSetSharedFilterImage(f, n_, b.ctypes.data, 3, w, h, 0, 0, 0)
    o.oidnSetFilterBool(f, b'hdr', True); o.oidnCommitFilter(f); o.oidnExecuteFilter(f); m = ctypes.c_char_p(); e = o.oidnGetDeviceError(dv, ctypes.byref(m)); print('denoised' if not e else ('denoiser says', m.value)); o.oidnReleaseFilter(f); o.oidnReleaseDevice(dv); return a if e else out
def seen(a): # points behind a frame, a step or a crate get no light at all, not from the sky and not from the lamps
    def near(m, f): # the smallest or the biggest of a point and its eight neighbours
        for ax in (0, 1): m = f(f(m, np.roll(m, 1, ax)), np.roll(m, -1, ax))
        return m
    k = a.max(-1); hole = near(near(k <= np.median(k)*FLOOR, np.minimum), np.maximum); half = near(hole, np.maximum) & ~hole # the points at the edge of a hole are half dark: they go as well
    print('points without light', f'{hole.mean():.3f}', 'their edges', f'{half.mean():.3f}'); return np.where(hole | half, 0., 1.).astype(np.float32)
def fill(a, w): # their neighbours lend them some, or dark blotches would grow around every arch
    c = a*w[..., None]; up = [(c, w)] # weighted halves, down to a few points, and back up again
    while min(up[-1][1].shape) > 4:
        c, w = up[-1]; h, l = w.shape; h2, l2 = (h + 1)//2, (l + 1)//2; c = np.pad(c, ((0, h2*2 - h), (0, l2*2 - l), (0, 0))); w = np.pad(w, ((0, h2*2 - h), (0, l2*2 - l))); up.append((c.reshape(h2, 2, l2, 2, 3).sum((1, 3)), w.reshape(h2, 2, l2, 2).sum((1, 3))))
    c, w = up[-1]; v = c/np.maximum(w, 1e-6)[..., None]
    for c, w in up[-2::-1]: v = v.repeat(2, 0).repeat(2, 1)[:w.shape[0], :w.shape[1]]; v = np.where(w[..., None] > 0, c/np.maximum(w, 1e-6)[..., None], v)
    return v.astype(np.float32)
FLOOR = .0012
def smooth(k): # one part: holes filled, noise gone. Gives the light of what never goes out and of all the lamps
    f = OUT + f'smooth-{k}.npy'; r = [OUT + f'raw-{n}-{k}.npy' for n in ('base', 'lamps')]
    if not os.path.exists(f) or os.path.getmtime(f) < max(map(os.path.getmtime, r)): a = [np.load(p).astype(np.float32) for p in r]; w = seen(sum(a)); np.save(f, np.stack([denoise(fill(b, w)) for b in a]).astype(np.float16))
    return np.load(f).astype(np.float32)
def coarse(D, L_): # every point of the coarse picture is the mean of the fine points it stands for
    at, turn, size, cat, cturn, cs = [D[k] for k in ('at', 'turn', 'size', 'cat', 'cturn', 'cs')]; sec = D['sec'].astype(int); out = np.zeros((int(D['chigh']), 2048, 3), np.float32); prox = D['proxy']; isp = np.zeros(len(at), bool); isp[prox[:, 0]] = True; mean = np.zeros((len(at), 3), np.float32)
    n = cs[:, 0]*cs[:, 1]; who = np.repeat(np.arange(len(at)), n); i = np.arange(n.sum()) - np.repeat(np.cumsum(n) - n, n); a = i % cs[who, 0]; b = i//cs[who, 0] # chart, column and row of every coarse point
    lo, hi = [], []
    for q, x in ((a, 0), (b, 1)): m = np.maximum(cs[who, x] - 1, 1); s = size[who, x]; one = cs[who, x] == 1; l0 = np.where(one, 0, np.clip((q - .5)/m, 0, 1)*(s - 1)); h0 = np.where(one, s - 1, np.clip((q + .5)/m, 0, 1)*(s - 1)); l0 = np.floor(l0 + .5).astype(int); h0 = np.maximum(l0, np.floor(h0 + .5).astype(int)); lo.append(l0); hi.append(h0)
    t = turn[who]; X0, X1, Y0, Y1 = np.where(t, lo[1], lo[0]), np.where(t, hi[1], hi[0]), np.where(t, lo[0], lo[1]), np.where(t, hi[0], hi[1]); X0 = X0 + at[who, 0]; X1 = X1 + at[who, 0] + 1; Y0 = Y0 + at[who, 1]; Y1 = Y1 + at[who, 1] + 1; ct = cturn[who]; cx = cat[who, 0] + np.where(ct, b, a); cy = cat[who, 1] + np.where(ct, a, b)
    for k, l in L_.items():
        q = np.nonzero((sec[who] == k) & ~isp[who])[0]; S = np.pad(np.cumsum(np.cumsum(l.astype(np.float64), 0), 1), ((1, 0), (1, 0), (0, 0))); v = (S[Y1[q], X1[q]] - S[Y0[q], X1[q]] - S[Y1[q], X0[q]] + S[Y0[q], X0[q]])/((Y1[q] - Y0[q])*(X1[q] - X0[q]))[:, None]; out[cy[q], cx[q]] = v; np.add.at(mean, who[q], v/n[who[q]][:, None])
    cn = D['cn']
    for i, a, b in prox: # a plain box takes the light of what it stands for
        c = cn[a:b]; c = c[c >= 0]; c = c[~isp[c]]
        if len(c): out[cat[i, 1], cat[i, 0]] = mean[c].mean(0)
    return out
def air(): # which points in the air count: those that are not inside of something
    q = [OUT + f'raw-{n}-air.npy' for n in ('base', 'lamps')]
    if not all(map(os.path.exists, q)): return print('no light in the air yet')
    b, l = [np.load(p).astype(np.float32) for p in q]; hy, step, at0 = np.array((.6, 1.8, 3.9, 5.7)), 2., -109.; x = np.arange(b.shape[2])*step + at0; ok = np.ones(b.shape[:3], bool); m = .06
    for s in json.load(open(OUT + 'map.json'))['S']:
        if s.get('base') or s['m'] == 'glass' or s.get('mesh') or s.get('rail'): continue
        i0, i1 = np.searchsorted(x, s['x0'] - m), np.searchsorted(x, s['x1'] + m); j0, j1 = np.searchsorted(x, s['z0'] - m), np.searchsorted(x, s['z1'] + m)
        if i0 >= i1 or j0 >= j1: continue
        X, Z = np.meshgrid(x[i0:i1], x[j0:j1]); y0, y1 = np.full(X.shape, s['y0'] - m), np.full(X.shape, s['y1'] + m); in_ = np.ones(X.shape, bool)
        if s['k'] == 'c': in_ = np.hypot(X - s['x'], Z - s['z']) < s['r'] + m
        elif s['k'] == 'r': u = (X - s['x0'])/(s['x1'] - s['x0']) if s['ax'] == 'x' else (Z - s['z0'])/(s['z1'] - s['z0']); y1 = s['ya'] + (s['yb'] - s['ya'])*np.clip(u, 0, 1) + m; y0 = y1 - .3 - 2*m if s.get('thin') else y0
        elif s.get('a'): c, n = np.cos(s['a']), np.sin(s['a']); dx, dz = X - s['x'], Z - s['z']; u, v = dx*c - dz*n, dx*n + dz*c; in_ = (abs(u) < (s['lx1'] - s['lx0'])/2 + m) & (abs(v) < (s['lz1'] - s['lz0'])/2 + m)
        for k, h in enumerate(hy): ok[k, j0:j1, i0:i1] &= ~(in_ & (h > y0) & (h < y1))
    np.savez(OUT + 'air.npz', light=np.stack([b + l, b]), ok=ok, at0=at0, step=step, heights=hy, gain=GAIN, dim=DIM); print('air', ok.shape, 'usable', f'{ok.mean():.3f}', 'middle', np.round(np.median((b + l)[ok].mean(1), 0), 3), np.round(np.median(b[ok].mean(1), 0), 3))
def save(a, g, to, q=82): Image.fromarray((np.sqrt(np.clip(a/g, 0, 1))*255 + .5).astype(np.uint8)).save(to, quality=q, method=6)
if __name__ == '__main__':
    air()
    if 'air' in sys.argv: sys.exit()
    D = dict(np.load(OUT + 'lot.npz')); os.makedirs(TO, exist_ok=True); parts = [k for k in range(17) if all(os.path.exists(OUT + f'raw-{n}-{k}.sum') for n in ('base', 'lamps'))]; A, B = {}, {}
    for k in parts: b, l = smooth(k); A[k] = b + l; B[k] = b; save(A[k], GAIN, TO + f'light-{k}.webp')
    save(coarse(D, A), GAIN, TO + 'far.webp', 84); save(coarse(D, B), DIM, TO + 'safe.webp', 84); s = [os.path.getsize(TO + f'light-{k}.webp') for k in parts]; print('parts', len(parts), 'bytes', sum(s), 'biggest', max(s), 'far', os.path.getsize(TO + 'far.webp'), os.path.getsize(TO + 'safe.webp'))
    for k in parts: m = A[k].max(-1); print(k, 'middle', np.round(np.median(m), 2), 'bright', np.round(np.percentile(m, [90, 98]), 2), 'above the scale', f'{(m > GAIN).mean()*100:.2f} %')
