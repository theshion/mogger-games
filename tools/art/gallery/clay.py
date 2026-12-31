"""Round things out of numbers: shapes as distances (how far is a point from the surface, below zero: inside), melted together, turned into triangles.
Needs numpy and, for fewer triangles, Blender as a module (bpy). y is up, the front looks to +z, metres."""
import math
import numpy as np
V = lambda *a: np.array(a, float); cl = np.clip; PI = math.pi
# ---------------------------------------------------------------- shapes. Every one is a function of points (n, 3)
def ell(c, r):
    c, r = V(*c), V(*r)
    def f(p): q = p - c; a = np.linalg.norm(q/r, axis=1); b = np.linalg.norm(q/(r*r), axis=1); return a*(a - 1)/np.maximum(b, 1e-9)
    return f
def ball(c, r): c = V(*c); return lambda p: np.linalg.norm(p - c, axis=1) - r
def cone(a, b, ra, rb): # a rod with round ends, thick at a as ra, at b as rb
    a, b = V(*a), V(*b); d = b - a; l2 = max(d @ d, 1e-12)
    def f(p): t = cl((p - a) @ d/l2, 0, 1); return np.linalg.norm(p - a - t[:, None]*d, axis=1) - (ra + (rb - ra)*t)
    return f
def rod(pts, r): # along several points; r: one number or one for each point
    r = [r]*len(pts) if not hasattr(r, '__len__') else r; fs = [cone(pts[i], pts[i + 1], r[i], r[i + 1]) for i in range(len(pts) - 1)]; return lambda p: np.min([f(p) for f in fs], 0)
def box(c, h, r=.01): # half sizes h, rounded by r
    c, h = V(*c), V(*h) - r
    def f(p): q = np.abs(p - c) - h; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
    return f
def tor(c, R, r, ax=1, k=(1, 1, 1)): # a ring around the axis ax; k: squeezed
    c, k = V(*c), V(*k)
    def f(p): q = (p - c)/k; o = [i for i in range(3) if i != ax]; return (np.hypot(np.hypot(q[:, o[0]], q[:, o[1]]) - R, q[:, ax]) - r)*k.min()
    return f
def cyl(c, r, h, e=.01, ax=1): # a disc or a drum, half height h, its edge rounded by e
    c = V(*c)
    def f(p): q = p - c; o = [i for i in range(3) if i != ax]; a = np.hypot(q[:, o[0]], q[:, o[1]]) - r + e; b = np.abs(q[:, ax]) - h + e; return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - e
    return f
def half(n, d): n = V(*n); n = n/np.linalg.norm(n); return lambda p: p @ n - d # everything on the side of -n
def spun(prof, x=0., z=0., kx=1., kz=1., bulge=0.): # turned around the upright axis: [(radius, height)] from below, smooth. kz: flat from front to back, bulge: moves the middle forward
    q = np.array(prof, float); y = q[:, 1]; r = q[:, 0]; yy = np.linspace(y[0], y[-1], 200); rr = catmull(y, r, yy)
    def f(p):
        t = np.interp(p[:, 1], yy, rr); h = (p[:, 1] - y[0])/(y[-1] - y[0]); dz = bulge*np.sin(cl(h, 0, 1)*PI)**2; a = np.hypot((p[:, 0] - x)/kx, (p[:, 2] - z - dz)/kz); d = (a - t)*min(kx, kz)*.9; over = np.maximum(y[0] - p[:, 1], p[:, 1] - y[-1]); return np.where(over > 0, np.hypot(np.maximum(d, 0), over), np.maximum(d, over))
    return f
def catmull(x, y, q): # a soft line through the points
    m = np.gradient(y, x); i = cl(np.searchsorted(x, q) - 1, 0, len(x) - 2); h = x[i + 1] - x[i]; t = (q - x[i])/h; return (2*t**3 - 3*t**2 + 1)*y[i] + (t**3 - 2*t**2 + t)*h*m[i] + (-2*t**3 + 3*t**2)*y[i + 1] + (t**3 - t**2)*h*m[i + 1]
# ---------------------------------------------------------------- put together
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0)/k; return np.minimum(a, b) - h*h*k*.25
def melt(k, *fs): # smooth together
    def f(p):
        d = fs[0](p)
        for g in fs[1:]: d = smin(d, g(p), k)
        return d
    return f
def both(*fs): return lambda p: np.min([f(p) for f in fs], 0)
def cut(k, a, *fs): # a without the others
    def f(p):
        d = a(p)
        for g in fs: d = -smin(-d, g(p), k)
        return d
    return f
def meet(k, *fs): # only where all of them are
    def f(p):
        d = fs[0](p)
        for g in fs[1:]: d = -smin(-d, -g(p), k)
        return d
    return f
def grow(f, r): return lambda p: f(p) - r
def shell(f, r, t): return lambda p: np.abs(f(p) - r) - t # a skin around something: r away from it, t thick to both sides
def turned(f, a, c=(0, 0, 0), ax='y'): # turned by a around the axis through c
    c = V(*c); s, o = math.sin(-a), math.cos(-a); M = {'x': [[1, 0, 0], [0, o, -s], [0, s, o]], 'y': [[o, 0, s], [0, 1, 0], [-s, 0, o]], 'z': [[o, -s, 0], [s, o, 0], [0, 0, 1]]}[ax]; M = np.array(M); return lambda p: f((p - c) @ M.T + c)
def moved(f, d): d = V(*d); return lambda p: f(p - d)
def scaled(f, k, c=(0, 0, 0)): c, k = V(*c), V(*(k if hasattr(k, '__len__') else (k, k, k))); return lambda p: f((p - c)/k + c)*k.min()
def twin(f): return lambda p: f(np.c_[np.abs(p[:, 0]), p[:, 1:]]) # the same on both sides
def wavy(f, a, w, ph=0.): return lambda p: f(p) - a*np.sin(p[:, 0]*w + ph)*np.sin(p[:, 1]*w*1.1 + ph*2)*np.sin(p[:, 2]*w*.93 + 1.3 + ph)
# ---------------------------------------------------------------- triangles
def grad(f, p, e=1e-3): g = np.stack([f(p + V(e, 0, 0)) - f(p - V(e, 0, 0)), f(p + V(0, e, 0)) - f(p - V(0, e, 0)), f(p + V(0, 0, e)) - f(p - V(0, 0, e))], 1); return g/np.maximum(np.linalg.norm(g, axis=1), 1e-12)[:, None]
def nets(f, lo, hi, s): # surface nets: one point in every little cube the surface goes through
    lo, hi = V(*lo) - 2*s, V(*hi) + 2*s; n = np.ceil((hi - lo)/s).astype(int) + 1; ax = [lo[i] + np.arange(n[i])*s for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); D = np.concatenate([f(q) for q in np.array_split(G, max(1, len(G)//400000))]).reshape(n); ins = D < 0
    nc = n - 1; cnt = np.zeros(nc, int); acc = np.zeros((*nc, 3))
    for a in range(3): # the twelve edges of every cube
        o = [i for i in range(3) if i != a]
        for u in (0, 1):
            for v in (0, 1):
                sl0 = [slice(0, nc[i]) for i in range(3)]; sl1 = list(sl0); sl0[o[0]] = sl1[o[0]] = slice(u, u + nc[o[0]]); sl0[o[1]] = sl1[o[1]] = slice(v, v + nc[o[1]]); sl1[a] = slice(1, nc[a] + 1); d0, d1 = D[tuple(sl0)], D[tuple(sl1)]; x = (d0 < 0) != (d1 < 0); t = np.where(x, d0/np.where(x, d0 - d1, 1), 0); cnt += x; acc[..., a] += np.where(x, t, 0); acc[..., o[0]] += np.where(x, u, 0); acc[..., o[1]] += np.where(x, v, 0)
    use = cnt > 0; idx = np.full(nc, -1); idx[use] = np.arange(use.sum()); c = np.argwhere(use); P = lo + (c + acc[use]/cnt[use][:, None])*s; F = []
    for a in range(3):
        o1, o2 = (a + 1) % 3, (a + 2) % 3; sl0 = [slice(0, n[i]) for i in range(3)]; sl1 = list(sl0); sl0[a] = slice(0, n[a] - 1); sl1[a] = slice(1, n[a]); x = np.argwhere(ins[tuple(sl0)] != ins[tuple(sl1)]); x = x[(x[:, o1] > 0) & (x[:, o2] > 0) & (x[:, o1] < nc[o1]) & (x[:, o2] < nc[o2])]; e1, e2 = np.eye(3, dtype=int)[o1], np.eye(3, dtype=int)[o2]; q = np.stack([idx[tuple(x.T)], idx[tuple((x - e1).T)], idx[tuple((x - e1 - e2).T)], idx[tuple((x - e2).T)]], 1); flip = ins[tuple(x.T)]; q[~flip] = q[~flip][:, ::-1]; F.append(q)
    F = np.concatenate(F); F = F[(F >= 0).all(1)]
    for _ in range(3): d = f(P); P = P - grad(f, P)*cl(d, -s, s)[:, None]*.9
    return P, np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
def fewer(P, T, n): # Blender leaves out what matters least
    if len(T) <= n: return P, T
    import bpy; m = bpy.data.meshes.new('x'); m.from_pydata(P.tolist(), [], T.tolist()); o = bpy.data.objects.new('x', m); bpy.context.scene.collection.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = n/len(T); d.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg).to_mesh(); e.calc_loop_triangles(); Q = np.zeros(len(e.vertices)*3); e.vertices.foreach_get('co', Q); U = np.zeros(len(e.loop_triangles)*3, int); e.loop_triangles.foreach_get('vertices', U); o.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.meshes.remove(m); return Q.reshape(-1, 3), U.reshape(-1, 3)
def solid(f, lo, hi, s, n): # shape -> points, triangles, directions
    P, T = nets(f, lo, hi, s); P, T = fewer(P, T, n)
    for _ in range(2): P = P - grad(f, P)*cl(f(P), -s, s)[:, None]*.8
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; g = grad(f, P); k = np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-10; T = T[k]; fn = np.cross(b - a, c - a)[k]; w = (fn*(g[T].sum(1))).sum(1) < 0; T[w] = T[w][:, ::-1]; return P, T, g
def shade(parts, at, n, rays=64, far=.5, floor=True, seed=3, lift=.004): # how open every point lies: parts = [(points, triangles)] throw the shade
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    P, T, o = [], [], 0
    for p, t in parts: P.append(p); T.append(t + o); o += len(p)
    if floor: P.append(np.array([[-9, 0, -9], [9, 0, -9], [9, 0, 9], [-9, 0, 9.]])); T.append(np.array([[0, 2, 1], [0, 3, 2]]) + o)
    sc = rs.EmbreeScene(robust=True); TriangleMesh(sc, np.concatenate(P).astype(np.float32), np.concatenate(T).astype(np.int32)); r = np.random.default_rng(seed); d = r.normal(size=(rays, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; D = d[None]*np.where((d[None]*n[:, None]).sum(-1) < 0, -1, 1)[..., None]; w = (D*n[:, None]).sum(-1); free = np.asarray(sc.run(np.repeat(at + n*lift, rays, 0).astype(np.float32), np.ascontiguousarray(D.reshape(-1, 3)).astype(np.float32), dists=np.full(len(at)*rays, far, np.float32), query='OCCLUDED')).reshape(-1, rays) < 0; return (free*w).sum(1)/w.sum(1)
