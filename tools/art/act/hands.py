"""The hands that the own eyes see: a glove around the grip of the gun, another one around the torch, and a sleeve behind each. A glove is a sum of capsules, its surface is found on a grid of points and thinned out."""
import itertools
from shape import *
GLOVE, DIP, PATCH, CUFF, DENIM, SEAM = (.60, .59, .58), (.20, .20, .215), (.90, .46, .10), (.125, .125, .135), (.27, .33, .46), (.78, .80, .78)
unit = lambda v: np.asarray(v, float)/max(1e-9, float(np.linalg.norm(v)))
def capsule(q, a, b, ra, rb): # how far the points q are from a rod that gets thinner
    a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(((q - a) @ d)/max(1e-12, d @ d), 0, 1); return np.linalg.norm(q - a - t[..., None]*d, axis=-1) - (ra + (rb - ra)*t)
def egg(q, c, r, turn): # a flat round lump. turn: its three axes
    v = ((q - np.array(c, float)) @ np.array(turn, float).T)/np.array(r, float); l = np.linalg.norm(v, axis=-1); return (l - 1)*min(r)
def melt(a, b, k): h = np.clip(.5 + .5*(b - a)/k, 0, 1); return b + (a - b)*h - k*h*(1 - h) # two lumps grow together over the length k
def surface(f, o, h): # the points and faces where f changes its sign, one point in every cell the surface goes through
    s = f < 0; n = np.array(f.shape) - 1; c = sum(s[i:n[0] + i, j:n[1] + j, k:n[2] + k].astype(int) for i, j, k in itertools.product((0, 1), repeat=3)); cell = (c > 0) & (c < 8); no = np.full(cell.shape, -1); no[cell] = np.arange(cell.sum()); ids = np.argwhere(cell); p, m = np.zeros((len(ids), 3)), np.zeros(len(ids)); T_ = []
    for ax in range(3):
        u, w = (ax + 1) % 3, (ax + 2) % 3; E = np.eye(3, dtype=int)
        for a, b in itertools.product((0, 1), repeat=2):
            d0 = E[u]*a + E[w]*b; v0, v1 = f[tuple((ids + d0).T)], f[tuple((ids + d0 + E[ax]).T)]; x = (v0 < 0) != (v1 < 0); q = (ids + d0).astype(float); q[x, ax] += v0[x]/(v0[x] - v1[x]); p[x] += q[x]; m[x] += 1
        lo = [slice(None)]*3; hi = [slice(None)]*3; lo[ax] = slice(0, -1); hi[ax] = slice(1, None); e = np.argwhere(s[tuple(lo)] != s[tuple(hi)]); e = e[(e[:, u] > 0) & (e[:, w] > 0) & (e[:, u] < n[u]) & (e[:, w] < n[w])]
        k = [no[tuple((e - d).T)] for d in (0*E[u], E[u], E[u] + E[w], E[w])]; out = s[tuple(e.T)]; a, b, c_, d = k; T_.append(np.where(out[:, None], np.c_[a, b, c_], np.c_[a, c_, b])); T_.append(np.where(out[:, None], np.c_[a, c_, d], np.c_[a, d, c_]))
    return o + h*p/m[:, None], np.concatenate(T_)
def thin(p, t, want): # fewer faces, the shape stays
    import bpy; me = bpy.data.meshes.new('h'); me.from_pydata(p.tolist(), [], t.tolist()); ob = bpy.data.objects.new('h', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('s', 'SMOOTH'); m.factor, m.iterations = .5, 2; m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = want/len(t); dg = bpy.context.evaluated_depsgraph_get(); r = ob.evaluated_get(dg).to_mesh(); r.calc_loop_triangles(); v = np.array([q.co for q in r.vertices]); f = np.array([q.vertices for q in r.loop_triangles]); bpy.data.objects.remove(ob); return v, f
def skin(v, f, lay, col): # onto the lists of draw.py, a picture from each of the six sides
    k = SIZE.get(lay, 1.)/dict(fabric=3.6).get(lay, 1.); m = v[f]; n = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); way = np.argmax(np.c_[n[:, 0], -n[:, 0], n[:, 1], -n[:, 1], n[:, 2], -n[:, 2]], 1)
    for w in range(6):
        g = f[way == w]
        if not len(g): continue
        i, j = [(2, 1), (0, 2), (0, 1)][w//2]; q = v[g].reshape(-1, 3); u0, v0 = q[:, i].min(), q[:, j].min(); ch = chart(np.ptp(q[:, i]), np.ptp(q[:, j]), 6.)
        for t_ in g: p3 = [tuple(v[a]) for a in t_]; tri(p3, [(p[i]/k, p[j]/k) for p in p3], [(p[i] - u0, p[j] - v0) for p in p3], ch, [col(p) for p in p3] if callable(col) else col, L[lay])
def lump(fun, lo, hi, h, want, lay, col): # a shape given by its distance
    lo, hi = np.array(lo, float), np.array(hi, float); ax = [np.arange(lo[i], hi[i] + h, h) for i in range(3)]; q = np.stack(np.meshgrid(*ax, indexing='ij'), -1); v, f = surface(fun(q), lo, h); skin(*thin(v, f, want), lay, col)
def finger(q, pts, r): # joints from the knuckle to the tip
    d = None
    for a, b, ra, rb in zip(pts, pts[1:], r, r[1:]): e = capsule(q, a, b, ra, rb); d = e if d is None else melt(d, e, .003)
    return d
def dipped(ends): # a grey knitted glove, its finger ends dipped in black rubber
    def col(p):
        q = np.array(p, float); d = min(float(capsule(q, a, b, r, r)) for a, b, r in ends); k = min(1., max(0., d/.004)); return tuple(DIP[i] + (GLOVE[i] - DIP[i])*k for i in range(3))
    return col
def rings(rows, lay, t, n=18, cap0=False): # a sleeve: rows of (middle, direction, radius, how it folds)
    P_ = []
    for c, d, r, w in rows:
        d = unit(d); a = unit(np.cross(d, (0, 1, .2))); b = np.cross(d, a); P_.append([np.array(c) + (a*math.cos(q) + b*math.sin(q))*(r + w*math.sin(3*q + 40*c[2]) + .6*w*math.sin(5*q - 61*c[2])) for q in np.linspace(0, 2*PI, n + 1)[:-1]])
    v = np.concatenate([np.array(x) for x in P_]); f = []
    for i in range(len(rows) - 1):
        for j in range(n): a, b, c, d = i*n + j, i*n + (j + 1) % n, (i + 1)*n + (j + 1) % n, (i + 1)*n + j; f += [(a, b, c), (a, c, d)]
    f = np.array(f); m = v[f[0]]; c0 = np.array(rows[0][0]); f = f if np.cross(m[1] - m[0], m[2] - m[0]) @ (m.mean(0) - c0) > 0 else f[:, ::-1]
    if cap0: v = np.concatenate([v, c0[None]]); k = len(v) - 1; e = np.array([(k, j, (j + 1) % n) for j in range(n)]); m = v[e[0]]; e = e if np.cross(m[1] - m[0], m[2] - m[0]) @ unit(rows[0][1]) < 0 else e[:, ::-1]; f = np.concatenate([f, e])
    skin(v, f, lay, t)
def arm(w, d, r=.0300): # cuff and sleeve from the wrist w along d
    w, d = np.array(w, float), unit(d); at_ = lambda s: w + d*s
    rings([(at_(.000), d, r + .0010, 0), (at_(.004), d, r + .0032, 0), (at_(.026), d, r + .0050, 0), (at_(.030), d, r + .0036, 0)], 'worn', CUFF, 20) # a strap around the wrist
    rings([(at_(.030), d, r + .0020, 0), (at_(.052), d, r + .0052, .0004), (at_(.056), d, r + .0040, 0)], 'fabric', GLOVE, 20)
    rings([(at_(.044), d, r + .0010, 0), (at_(.0445), d, r + .0105, 0), (at_(.049), d, r + .0135, 0), (at_(.064), d, r + .0130, .0002), (at_(.067), d, r + .0110, 0)], 'fabric', DENIM, 20, True) # the hem
    rings([(at_(.066), d, r + .0110, 0), (at_(.080), d, r + .0140, .0010), (at_(.100), d, r + .0160, .0018), (at_(.118), d, r + .0180, .0014), (at_(.150), d, r + .0215, .0022), (at_(.185), d, r + .0240, .0026), (at_(.225), d, r + .0280, .0026), (at_(.290), d, r + .0320, .0030), (at_(.360), d, r + .0360, .0030)], 'fabric', DENIM, 18)
    rings([(at_(.104), d, r + .0178, .0016), (at_(.105), d, r + .0190, .0016), (at_(.122), d, r + .0208, .0014), (at_(.123), d, r + .0196, .0014)], 'plain', SEAM, 18)
def tab(w, d, up, r=.0300, wide=.62): # the orange end of the strap, bent around the wrist on its upper side
    w, d = np.array(w, float), unit(d); u = unit(np.array(up, float) - d*(np.array(up, float) @ d)); s = np.cross(d, u); g = [[w + d*a + (u*math.cos(q) + s*math.sin(q))*(r + e) for q in np.linspace(-wide, wide, 7)] for a, e in ((.0065, .0040), (.0075, .0068), (.0225, .0082), (.0235, .0056))]; v = np.array(g).reshape(-1, 3); f = []
    for i in range(3):
        for j in range(6): a, b, c, e = i*7 + j, i*7 + j + 1, i*7 + j + 8, i*7 + j + 7; f += [(a, b, c), (a, c, e)]
    f = np.array(f); m = v[f[20]]; f = f if np.cross(m[1] - m[0], m[2] - m[0]) @ (m.mean(0) - w) > 0 else f[:, ::-1]; skin(v, f, 'worn', PATCH)
def right_hand(): # around the grip of xgun. The fingers come from the holder's right (-x) around the front
    J = [[(-.037, .001, .006), (-.0385, .003, .044), (-.020, .001, .057), (.004, -.003, .0525)], [(-.0375, -.022, .000), (-.0335, -.0235, .034), (-.0005, -.0255, .0345), (.0265, -.0275, .0135)], [(-.0370, -.0435, -.006), (-.0325, -.0450, .0275), (.0005, -.0470, .0290), (.0262, -.0485, .0085)], [(-.0345, -.0635, -.014), (-.0300, -.0645, .0180), (.0010, -.0660, .0205), (.0245, -.0670, .0035)]]
    R_ = [(.0122, .0114, .0106, .0092), (.0126, .0118, .0110, .0096), (.0122, .0114, .0106, .0092), (.0112, .0104, .0096, .0084)]; W = np.array([-.022, -.052, -.082])
    def f(q):
        fs = [finger(q, a, r) for a, r in zip(J, R_)]; palm = None
        for a, k in zip(J, (.0150, .0152, .0148, .0138)): e = capsule(q, W + (np.array(a[0]) - W)*.18, a[0], .0200, k); palm = e if palm is None else melt(palm, e, .010)
        palm = melt(palm, capsule(q, (-.018, -.066, -.066), (-.013, -.036, -.052), .0185, .0170), .014); th = finger(q, [(-.014, -.030, -.058), (.0175, -.004, -.040), (.0315, .0085, -.012), (.0325, .0110, .0165)], (.0185, .0142, .0118, .0098)); palm = melt(palm, th, .010); palm = melt(palm, capsule(q, W, W + unit((-.16, -.42, -.80))*.030, .0275, .0300), .012); d = palm
        for e in fs: d = np.where(e < d, melt(d, e, .0055), melt(d, e, .0055))
        return d
    lump(f, (-.075, -.125, -.135), (.052, .034, .078), .0021, 1150, 'fabric', dipped([(a[2], a[3], .0125) for a in J] + [(a[1], a[2], .0130) for a in J] + [((.0290, .0060, -.018), (.0325, .0110, .0165), .0128)])); arm(W + unit((-.16, -.42, -.80))*.018, (-.16, -.42, -.80)); tab(W + unit((-.16, -.42, -.80))*.018, (-.16, -.42, -.80), (.62, .75, -.2))
def left_hand(): # around the torch, the thumb on top beside its switch
    J = [[(.0345, -.004, .034), (.0300, -.031, .040), (-.004, -.0325, .042), (-.0275, -.012, .041)], [(.0355, -.007, .013), (.0300, -.0345, .018), (-.005, -.0335, .020), (-.0285, -.011, .019)], [(.0350, -.009, -.008), (.0290, -.0350, -.004), (-.005, -.0325, -.002), (-.0280, -.011, -.003)], [(.0330, -.011, -.028), (.0270, -.0340, -.026), (-.004, -.0310, -.024), (-.0262, -.013, -.025)]]
    R_ = [(.0122, .0114, .0106, .0092), (.0126, .0118, .0110, .0096), (.0122, .0114, .0106, .0092), (.0112, .0104, .0096, .0084)]; W = np.array([.044, -.006, -.088]); D = (.24, -.40, -.88)
    def f(q):
        palm = None
        for a, k in zip(J, (.0150, .0152, .0148, .0138)): e = capsule(q, W + (np.array(a[0]) - W)*.18, a[0], .0200, k); palm = e if palm is None else melt(palm, e, .010)
        palm = melt(palm, finger(q, [(.036, .006, -.062), (.0245, .0245, -.030), (.0115, .0310, .006), (.0035, .0300, .0340)], (.0195, .0148, .0120, .0098)), .010); d = melt(palm, capsule(q, W, W + unit(D)*.030, .0275, .0300), .012)
        for a, r in zip(J, R_): d = melt(d, finger(q, a, r), .0055)
        return d
    lump(f, (-.050, -.060, -.140), (.090, .058, .066), .0021, 1150, 'fabric', dipped([(a[2], a[3], .0125) for a in J] + [(a[1], a[2], .0130) for a in J] + [((.0130, .0300, .001), (.0035, .0300, .0340), .0130)])); arm(W + unit(D)*.018, D); tab(W + unit(D)*.018, D, (-.35, .92, 0))
