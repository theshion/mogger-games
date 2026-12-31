"""Building blocks for furniture and things: boxes and drums with soft edges, pipes, turned shapes, cut-out boards, and clay (clay.py). All of them go into the open model. y is up, the front looks to +z, metres.
m: 0 clay, 1 wood, 2 polished, 3 metal, 4 marble, 5 leaves, 6 cloth. g: how much it shines by itself (0 to 255). tint=1: takes the colour that a thing gets where it stands"""
import math
from contextlib import contextmanager
import numpy as np
import clay
PI = math.pi; V = lambda *a: np.array(a, float); X = lambda h: tuple(int(h[i:i + 2], 16)/255 for i in (1, 3, 5)); lerp = lambda a, b, t: tuple(p + (q - p)*t for p, q in zip(a, b))
CUR, MAT = [], [np.eye(4)]
@contextmanager
def at(x=0, y=0, z=0, a=0, rx=0, rz=0, k=1):
    c, s = math.cos(a), math.sin(a); A = np.array([[c, 0, s, 0], [0, 1, 0, 0], [-s, 0, c, 0], [0, 0, 0, 1.]]); c, s = math.cos(rx), math.sin(rx); B = np.array([[1, 0, 0, 0], [0, c, -s, 0], [0, s, c, 0], [0, 0, 0, 1.]]); c, s = math.cos(rz), math.sin(rz); C = np.array([[c, -s, 0, 0], [s, c, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1.]]); k = k if hasattr(k, '__len__') else (k, k, k); D = np.diag([*k, 1.]); E = np.eye(4); E[:3, 3] = x, y, z; MAT.append(MAT[-1] @ E @ A @ B @ C @ D)
    try: yield
    finally: MAT.pop()
def add(P, N, T, c, m=0, g=0, tint=0, uv=None):
    P, N, T = np.asarray(P, float).reshape(-1, 3), np.asarray(N, float).reshape(-1, 3), np.asarray(T, int).reshape(-1, 3); C = np.asarray(c(P, N) if callable(c) else np.tile(c, (len(P), 1)), float); M = MAT[-1]; Q = P @ M[:3, :3].T + M[:3, 3]; J = N @ np.linalg.inv(M[:3, :3]); J /= np.maximum(np.linalg.norm(J, axis=1), 1e-9)[:, None]
    f = np.cross(Q[T[:, 1]] - Q[T[:, 0]], Q[T[:, 2]] - Q[T[:, 0]]); T = T.copy(); w = (f*J[T].sum(1)).sum(1) < 0; T[w] = T[w][:, ::-1]; T = T[np.linalg.norm(f, axis=1) > 1e-10]; CUR.append((Q, J, C, np.full(len(Q), m), np.full(len(Q), g), np.full(len(Q), tint), T, np.zeros((len(Q), 2)) if uv is None else np.asarray(uv, float)))
def bb(x0, x1, y0, y1, z0, z1, c, r=.02, **o): # a box, its edges broken by r
    lo, hi = V(min(x0, x1), min(y0, y1), min(z0, z1)), V(max(x0, x1), max(y0, y1), max(z0, z1)); r = min(r, *((hi - lo)*.49)); P, N, F, at_ = [], [], [], {}
    for a in range(3):
        for s in (0, 1):
            u, v = (a + 1) % 3, (a + 2) % 3; n = np.zeros(3); n[a] = 2*s - 1; ids = []
            for i, j in ((0, 0), (1, 0), (1, 1), (0, 1)): p = np.zeros(3); p[a] = (lo, hi)[s][a]; p[u] = lo[u] + r if i == 0 else hi[u] - r; p[v] = lo[v] + r if j == 0 else hi[v] - r; k = [0]*3; k[a], k[u], k[v] = s, i, j; at_[a, tuple(k)] = len(P); ids.append(len(P)); P.append(p); N.append(n)
            F += [ids[:3], [ids[0], ids[2], ids[3]]]
    for a in range(3): # the strips along the twelve edges
        u, v = (a + 1) % 3, (a + 2) % 3
        for i in (0, 1):
            for j in (0, 1):
                k0, k1 = [0]*3, [0]*3; k0[u] = k1[u] = i; k0[v] = k1[v] = j; k1[a] = 1; p, q, s, t = at_[u, tuple(k0)], at_[u, tuple(k1)], at_[v, tuple(k1)], at_[v, tuple(k0)]; F += [[p, q, s], [p, s, t]]
    for i in range(8): k = (i & 1, i >> 1 & 1, i >> 2); F.append([at_[0, k], at_[1, k], at_[2, k]])
    add(P, N, F, c, **o)
def rb(x0, x1, y0, y1, z0, z1, c, r=.06, n=1, puff=0., **o): # a cushion: round edges of radius r; puff: its middle stands out
    lo, hi = V(min(x0, x1), min(y0, y1), min(z0, z1)), V(max(x0, x1), max(y0, y1), max(z0, z1)); mid, h = (lo + hi)/2, (hi - lo)/2; r = min(r, *(h*.98)); K = 2*n + 2 + (2 if puff else 0); t = np.tan(np.linspace(-PI/4, 0, n + 1)); g = np.r_[t, [0]*(2 if puff else 0), -t[::-1]]; inner = np.r_[[-1.]*(n + 1), [-.4, .4] if puff else [], [1.]*(n + 1)]; P, N, F, seen = [], [], [], {}
    def pt(d, s): # d: direction on the cube, s: which corner
        k = (tuple(np.round(d, 5)), tuple(np.round(s, 5)))
        if k in seen: return seen[k]
        e = d/np.linalg.norm(d); p = mid + s*(h - r) + e*r
        if puff: q = np.abs(s); w = [1 - q[1]*(q[1] > .99)*0, 0, 0]; b = np.prod([1 - .86*q[i]**4 for i in range(3) if abs(e[i]) < .7] or [0]); p = p + e*puff*b
        seen[k] = len(P); P.append(p); N.append(e); return seen[k]
    for a in range(3):
        u, v = (a + 1) % 3, (a + 2) % 3
        for s in (-1, 1):
            G = np.zeros((K, K), int)
            for i in range(K):
                for j in range(K): d, c_ = np.zeros(3), np.zeros(3); d[a] = s; c_[a] = s; d[u], d[v] = g[i], g[j]; c_[u], c_[v] = inner[i], inner[j]; G[i, j] = pt(d, c_)
            for i in range(K - 1):
                for j in range(K - 1): F += [[G[i, j], G[i + 1, j], G[i + 1, j + 1]], [G[i, j], G[i + 1, j + 1], G[i, j + 1]]]
    add(P, N, [f for f in F if len(set(f)) == 3], c, **o)
def frame_(d): d = d/np.linalg.norm(d); u = np.cross(d, V(0, 1, 0) if abs(d[1]) < .9 else V(1, 0, 0)); u /= np.linalg.norm(u); return d, u, np.cross(d, u)
def cy(p, q, r0, c, r1=None, n=14, e=.012, caps=3, **o): # a drum from p to q; caps: 1 at p, 2 at q
    p, q = V(*p), V(*q); r1 = r0 if r1 is None else r1; d, u, w = frame_(q - p); e = min(e, r0*.6 + 1e-6, r1*.6 + 1e-6, np.linalg.norm(q - p)*.4); a = np.arange(n)/n*2*PI; o_ = np.cos(a)[:, None]*u + np.sin(a)[:, None]*w; P, N, F = [], [], []; rings = ([(p, r0 - e, -d)] if caps & 1 else []) + [(p + d*(e if caps & 1 else 0), r0, None), (q - d*(e if caps & 2 else 0), r1, None)] + ([(q, r1 - e, d)] if caps & 2 else [])
    for c_, r, k in rings: P.append(c_ + o_*r); N.append(o_ if k is None else np.tile(k, (n, 1)))
    for i in range(len(rings) - 1):
        for j in range(n): a_, b_ = i*n + j, i*n + (j + 1) % n; F += [[a_, b_, b_ + n], [a_, b_ + n, a_ + n]]
    for i, on in ((0, caps & 1), (len(rings) - 1, caps & 2)):
        if on: F += [[i*n, i*n + j, i*n + j + 1] for j in range(1, n - 1)]
    add(np.concatenate(P), np.concatenate(N), F, c, **o)
def lathe(prof, c, n=20, x=0, z=0, kx=1., kz=1., soft=True, twist=0., lobes=None, **o): # turned: [(radius, height)] from below; the same point twice: a sharp edge there
    q = np.array([p[:2] for p in prof], float); m = len(q); d = np.zeros((m, 2)); s = [0]
    for i in range(1, m): s.append(s[-1] + (0 if np.allclose(q[i], q[i - 1]) else 1))
    for i in range(m):
        l = [q[j + 1] - q[j] for j in (i - 1, i) if 0 <= j < m - 1 and np.linalg.norm(q[j + 1] - q[j]) > 1e-6]; d[i] = sum(k/np.linalg.norm(k) for k in l) if l else (0, 1)
    d /= np.maximum(np.linalg.norm(d, axis=1), 1e-9)[:, None]; a = np.arange(n)/n*2*PI; P, N, F = [], [], []
    for i in range(m): b = a + twist*(q[i, 1] - q[0, 1]); r = q[i, 0]*(1 if lobes is None else 1 + lobes[1]*np.cos(a*lobes[0])); P.append(np.stack([x + np.cos(b)*r*kx, np.full(n, q[i, 1]), z + np.sin(b)*r*kz], 1)); k = np.stack([np.cos(b)*d[i, 1]/kx, np.full(n, -d[i, 0]), np.sin(b)*d[i, 1]/kz], 1); N.append(k/np.maximum(np.linalg.norm(k, axis=1), 1e-9)[:, None])
    for i in range(m - 1):
        if np.allclose(q[i], q[i + 1]): continue
        for j in range(n): a_, b_ = i*n + j, i*n + (j + 1) % n; F += [[a_, b_, b_ + n], [a_, b_ + n, a_ + n]]
    P, N = np.concatenate(P), np.concatenate(N)
    if q[0, 0] < 1e-6: N[:n] = (0, -1, 0)
    if q[-1, 0] < 1e-6: N[-n:] = (0, 1, 0)
    if lobes: # the directions follow the lobes
        N = N*0; f = np.array(F); fn = np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]); out = P[f].mean(1) - np.c_[np.full(len(f), x), P[f].mean(1)[:, 1], np.full(len(f), z)]; w = (fn*out).sum(1) < 0; fn[w] *= -1; [np.add.at(N, f[:, i], fn) for i in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
    add(P, N, F, c, **o)
def tube(pts, r, c, n=7, loop=False, **o): # a pipe through the points
    p = np.array(pts, float); m = len(p); r = np.full(m, r) if not hasattr(r, '__len__') else np.array(r, float); t = np.array([(p[(i + 1) % m] if loop or i < m - 1 else p[i]) - (p[i - 1] if loop or i else p[i]) for i in range(m)]); t /= np.linalg.norm(t, axis=1)[:, None]; _, u, w = frame_(t[0]); a = np.arange(n)/n*2*PI; P, N, F = [], [], []
    for i in range(m): u = u - t[i]*(u @ t[i]); u /= np.linalg.norm(u); w = np.cross(t[i], u); k = np.cos(a)[:, None]*u + np.sin(a)[:, None]*w; P.append(p[i] + k*r[i]); N.append(k)
    for i in range(m if loop else m - 1):
        for j in range(n): a_, b_, c_, d_ = i*n + j, i*n + (j + 1) % n, (i + 1) % m*n + (j + 1) % n, (i + 1) % m*n + j; F += [[a_, b_, c_], [a_, c_, d_]]
    if not loop:
        for i, s in ((0, -1), (m - 1, 1)): b = len(P)*n; P.append(np.array(P[i])); N.append(np.tile(t[i]*s, (n, 1))); F += [[b, b + j, b + j + 1] for j in range(1, n - 1)]
    add(np.concatenate(P), np.concatenate(N), F, c, **o)
def ball(x, y, z, rx, c, ry=None, rz=None, n=16, k=9, lo=0., hi=1., **o): # lo, hi: only a part of it, from below
    ry, rz = ry or rx, rz or rx; P, N, F = [], [], []
    for i in range(k + 1):
        b = PI*(lo + (hi - lo)*i/k) - PI/2
        for j in range(n): a = j/n*2*PI; d = V(math.cos(b)*math.cos(a), math.sin(b), math.cos(b)*math.sin(a)); P.append(V(x, y, z) + d*(rx, ry, rz)); N.append(d/(rx, ry, rz))
    for i in range(k):
        for j in range(n): a_, b_ = i*n + j, i*n + (j + 1) % n; F += [[a_, b_, b_ + n], [a_, b_ + n, a_ + n]]
    N = np.array(N); add(P, N/np.linalg.norm(N, axis=1)[:, None], F, c, **o)
def ring(x, y, z, R, r, c, ax='y', n=24, k=8, a0=0., a1=2*PI, **o):
    full = abs(a1 - a0 - 2*PI) < 1e-6; f = {'y': lambda u, v: (u, 0, v), 'z': lambda u, v: (u, v, 0), 'x': lambda u, v: (0, u, v)}[ax]; m = n if full else n + 1; tube([V(x, y, z) + V(*f(math.cos(a0 + (a1 - a0)*i/n)*R, math.sin(a0 + (a1 - a0)*i/n)*R)) for i in range(m)], r, c, k, full, **o)
def ears(p): # a flat outline into triangles
    p = [V(*q) for q in p]; i = list(range(len(p))); a = sum(p[j][0]*p[(j + 1) % len(p)][1] - p[(j + 1) % len(p)][0]*p[j][1] for j in range(len(p)))
    if a < 0: i.reverse()
    x = lambda a, b, c: (b[0] - a[0])*(c[1] - a[1]) - (b[1] - a[1])*(c[0] - a[0]); T = []
    while len(i) > 3:
        for k in range(len(i)):
            a, b, c = i[k - 1], i[k], i[(k + 1) % len(i)]
            if x(p[a], p[b], p[c]) <= 1e-12 or any(x(p[a], p[b], p[q]) >= 0 and x(p[b], p[c], p[q]) >= 0 and x(p[c], p[a], p[q]) >= 0 for q in i if q not in (a, b, c)): continue
            T.append((a, b, c)); i.pop(k); break
        else: break
    return T + [tuple(i)]
def cutout(line, d0, d1, c, e=.008, smooth=False, **o): # a board with the outline (x, y), from z = d0 to d1, its edges broken by e
    q = np.array(line, float); m = len(q)
    if sum(q[i - 1][0]*q[i][1] - q[i][0]*q[i - 1][1] for i in range(m)) < 0: q = q[::-1]
    t = np.roll(q, -1, 0) - q; t /= np.maximum(np.linalg.norm(t, axis=1), 1e-9)[:, None]; nf = np.c_[t[:, 1], -t[:, 0]]; vn = nf + np.roll(nf, 1, 0); vn /= np.maximum((vn*nf).sum(1), .35)[:, None]; inn = q - vn*e; P, N, F = [], [], []; tri = ears(inn)
    for z, s in ((d1, 1), (d0, -1)): b = len(P); P += [(*a, z) for a in inn]; N += [(0, 0, s)]*m; F += [tuple(b + v for v in f) for f in tri]
    for i in range(m):
        j = (i + 1) % m; n0, n1 = (vn[i]/np.linalg.norm(vn[i]), vn[j]/np.linalg.norm(vn[j])) if smooth else (nf[i], nf[i]); b = len(P); P += [(*q[i], d1 - e), (*q[j], d1 - e), (*q[j], d0 + e), (*q[i], d0 + e)]; N += [(*n0, 0), (*n1, 0), (*n1, 0), (*n0, 0)]; F += [(b, b + 1, b + 2), (b, b + 2, b + 3), (i, j, b + 1), (i, b + 1, b), (m + i, m + j, b + 2), (m + i, b + 2, b + 3)]
    add(P, N, F, c, **o)
def sheet(f, nu, nv, c, back=True, **o): # a thin leaf or cloth: f(u, v) -> point, both from 0 to 1
    P = np.array([f(i/nu, j/nv) for i in range(nu + 1) for j in range(nv + 1)], float); G = P.reshape(nu + 1, nv + 1, 3); du, dv = np.gradient(G, axis=0), np.gradient(G, axis=1); N = np.cross(du, dv).reshape(-1, 3); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]; F = [t for i in range(nu) for j in range(nv) for a in (i*(nv + 1) + j,) for t in ((a, a + nv + 1, a + nv + 2), (a, a + nv + 2, a + 1))]; add(P, N, F, c, **o)
    if back: add(P - N*.004, -N, F, c, **o)
CELLS = None
def pic(name, x0, x1, y0, y1, z, g=0): # a picture from the signs, looks to +z
    global CELLS
    if CELLS is None: import json, os; CELLS = json.load(open(os.environ.get('OUT', os.path.dirname(os.path.abspath(__file__)) + '/../out/gallery') + '/cells.json'))
    s, u0, v0, u1, v1 = CELLS[name]; add([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 0, 1)]*4, [(0, 1, 2), (0, 2, 3)], (1, 1, 1), 7, g, int(s[-1]), [(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
def mold(f, lo, hi, s, n, c, **o): P, T, N = clay.solid(f, lo, hi, s, n); add(P, N, T, c, **o) # clay
def sb(x0, x1, y0, y1, z0, z1, c, f='tfblr', **o): # a plain little box for crowds of small things. f: top, front, back, left, right, under
    P, N, F = [], [], []; x0, x1 = min(x0, x1), max(x0, x1)
    for k in f: q, n = dict(t=(((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)), (0, 1, 0)), u=(((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)), (0, -1, 0)), f=(((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)), (0, 0, 1)), b=(((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)), (0, 0, -1)), l=(((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)), (-1, 0, 0)), r=(((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)), (1, 0, 0)))[k]; b = len(P); P += q; N += [n]*4; F += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
    add(P, N, F, c, **o)
def model(): # what is on the table, as one: points, directions, colours, m, g, tint, triangles
    o = 0; T = []; CUR.sort(key=lambda q: np.ptp(q[0], axis=0).max() < .17) # small parts come last: from far away they are left out
    for q in CUR: T.append(q[6] + o); o += len(q[0])
    big = sum(len(q[6]) for q in CUR if np.ptp(q[0], axis=0).max() >= .17); r = [np.concatenate([q[i] for q in CUR]) for i in range(6)] + [np.concatenate(T), np.concatenate([q[7] for q in CUR]), big or o]; CUR.clear(); return r
