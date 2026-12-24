"""The guests of the masquerade and what is left of the Hollow. python guest.py still|sheets|cards ..."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from human import Human, X, Y, Z
S = lambda t: math.sin(2*math.pi*t)
OUT = os.environ.get('OUT', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../out/')) + '/'

def walk(p, idle=False, lamp=True):
    """one step cycle, p from 0 to 1"""
    t = {'spine03': [(X, 3)], 'neck01': [(X, -2)]}; k = 0 if idle else 1
    for s, sg, q in (('L', 1, p), ('R', -1, p + .5)):
        a = -26*S(q)*k; bend = (8 + 46*max(0, S(q + .22))**1.5)*k + (1-k)*3  # the knee bends while the leg swings forward
        t['upperleg01.' + s] = [(Y, sg*6), (X, a - 5*k)]; t['lowerleg01.' + s] = [(X, bend)]; t['foot.' + s] = [(X, -a*.35 - bend*.25)]
        t['upperarm01.' + s] = [(Y, sg*37), (X, 20*S(q)*k + 6)]; t['lowerarm01.' + s] = [(X, -6 - 10*max(0, -S(q))*k)]
    if lamp: t['upperarm01.L'] = [(Y, 30), (X, -16 + 3*S(p)*k)]; t['lowerarm01.L'] = [(X, -34)]; t['wrist.L'] = [(X, 24)]
    t['root'] = [(Z, 5*S(p + .25)*k)]; t['spine02'] = [(Z, -9*S(p + .25)*k)]; t['head'] = [(Z, 4*S(p + .25)*k), (X, 4)]
    return t, (0, 0, -.018*k + .02*abs(S(p + .25))*k)

class Guest:
    def __init__(self, kind, tint=(.62, .62, .63), pale=(.78, .74, .66)):
        self.kind, self.h = kind, Human('female' if kind == 1 else 'male'); h = self.h; self.parts = []; self.tint = tint
        self.black = cloth('black', (.012, .012, .014), .8, .15); self.wool = cloth('coat', tint, .88, .5); self.leather = N('leather'); n = self.leather; a = n.noise(n.co('Object'), 60, 5); n.set(Base_Color=(.012, .01, .009), Roughness=n.ramp(a, (.3, .55), (.7, .3))).bump(a, .3, .003); self.leather = n.m
        self.satin = cloth('satin', (.02, .018, .02), .45, .2); self.porc = self.porcelain(pale); self.body()
    def porcelain(self, c):
        n = N('porcelain'); co = n.co('Object'); a = n.noise(co, 7, 8, .65); v = n.n('TexVoronoi', feature='DISTANCE_TO_EDGE', i_Scale=11.); w = n.n('VectorMath', operation='ADD'); q = n.n('TexNoise', i_Scale=9.); n.l(co, q.inputs['Vector']); n.l(co, w.inputs[0]); s = n.n('VectorMath', operation='SCALE'); s.inputs['Scale'].default_value = .09; n.l(q.outputs[1], s.inputs[0]); n.l(s.outputs[0], w.inputs[1]); n.l(w.outputs[0], v.inputs['Vector'])
        crack = n.math('MULTIPLY', n.ramp(v.outputs[0], (0., 1.), (.012, 0.)), n.ramp(n.noise(co, 4.5, 2), (.5, 0.), (.6, 1.)))
        base = n.mix(n.ramp(a, (.35, 0.), (.75, .75)), c, tuple(q*.5 for q in c)); paint = n.n('VertexColor', layer_name='paint'); base = n.mix(paint.outputs[1], base, paint.outputs[0]); base = n.mix(crack, base, (.02, .012, .01))
        n.set(Base_Color=base, Roughness=.24, Subsurface_Weight=.12, Subsurface_Radius=(.01, .006, .004), Coat_Weight=.5, Coat_Roughness=.12); return n.bump(n.math('SUBTRACT', n.math('MULTIPLY', a, .15), crack), .5, .002).m

    # ------------------------------------------------ the pieces, on the standing figure
    def add(self, name, v, f, mat, w=None, **k): # w: weights for each point, or a bone
        h = self.h; v = np.asarray(v, float)
        if isinstance(w, str): q = np.zeros((len(v), len(h.order)), np.float32); q[:, h.order.index(w)] = 1; w = q
        o = mesh(name, v, f, mat, **k); self.parts.append((o, v, w)); return o
    def near(self, v, n=6): # weights from the body under a point
        h = self.h; ids = h.ids('helper-tights'); b = h.v[ids]; v = np.asarray(v, float); out = np.zeros((len(v), len(h.order)), np.float32)
        for i, p in enumerate(v): d = ((b - p)**2).sum(1); j = np.argpartition(d, n)[:n]; k = 1/(d[j] + 1e-5); out[i] = (h.w[ids[j]]*k[:, None]).sum(0)/k.sum()
        return out
    def surface(self, group, keep, push, mat, name, smooth=2, **k): # clothing that lies on the body
        h = self.h; f = [q for q in h.groups[group] if keep(h.v[q].mean(0))]; ids = sorted({i for q in f for i in q}); at = {i: k for k, i in enumerate(ids)}; f = [[at[i] for i in q] for q in f]; v = h.v[ids].copy(); w = h.w[ids]
        nb = [set() for _ in ids]; [nb[a].add(b) or nb[b].add(a) for q in f for a, b in zip(q, q[1:] + q[:1])]
        for _ in range(smooth): v = np.array([v[i]*.5 + v[list(nb[i])].mean(0)*.5 for i in range(len(v))])
        nm = np.zeros_like(v)
        for q in f: c = np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]); nm[q] += c
        nm /= np.linalg.norm(nm, axis=1, keepdims=True) + 1e-9; v += nm*(push(v) if callable(push) else push)[..., None] if callable(push) else nm*push
        return self.add(name, v, f, mat, w, sub=1, **k)
    def body(self):
        h, k = self.h, self.kind; girl = k == 1
        self.surface('body', lambda p: p[2] < .14, .012, self.leather, 'shoes', 3)
        self.surface('helper-tights', lambda p: p[2] < 1.0 and abs(p[0]) < .34, .012, self.black, 'trousers', 1)
        self.surface('body', lambda p: p[2] > 1.42 and abs(p[0]) < .13, .001, self.black, 'head', 0)
        arm = h.bone_of('lowerarm', 'wrist', 'metacarpal', 'finger'); hand = h.bone_of('wrist', 'metacarpal', 'finger')
        self.surface('body', lambda p: abs(p[0]) > .44 and p[2] < 1.2 and p[2] > .7, .004, self.leather, 'gloves', 1)
        def puff(v): # shoulders, chest and wide sleeves
            r = np.full(len(v), .021); r -= .009*np.exp(-((np.abs(v[:, 0]) - .235)/.05)**2); r += .014*np.clip((np.abs(v[:, 0]) - .33)/.12, 0, 1); return r
        self.surface('helper-tights', lambda p: p[2] > .985, puff, self.wool, 'coat', 3, solid=.008)
        self.skirt(); self.collar(); self.belt(); self.mask(); self.hat()
    def ring(self, z, grow=.03): # the outline of the torso at a height
        h = self.h; b = h.v[h.ids('helper-tights')]; b = b[(abs(b[:, 2] - z) < .03) & (abs(b[:, 0]) < .24)]; c = (b.max(0) + b.min(0))/2; return c, (b[:, 0].max() - b[:, 0].min())/2 + grow, (b[:, 1].max() - b[:, 1].min())/2 + grow
    def skirt(self, n=72, rows=26):
        k = self.kind; hem = [.42, .05, .36, .06][k]; flare = [.19, .24, .15, .22][k]; top = 1.03; c, a, b = self.ring(1.02, .028); P = []; gap = [.5, .25, .9, .35][k]
        for i in range(rows):
            q = i/(rows-1); z = top + (hem - top)*q; row = []
            for j in range(n):
                t = -math.pi/2 + gap/2*q**.5*.6 + .02 + (2*math.pi - gap*q**.5*.6 - .04)*j/(n-1); fold = 1 + (.05*math.sin(9*t + 1) + .03*math.sin(17*t))*q; g = flare*q**.85 + .03*math.sin(min(1, q*3)*math.pi/2)
                row.append((c[0] + math.cos(t)*(a + g)*fold, c[1] + math.sin(t)*(b + g)*fold, z))
            P.append(row)
        P = np.array(P); P[0, :, :2] = c[:2] + (P[0, :, :2] - c[:2])*.72; self.nrow = n; f = [(i*n + j, i*n + j + 1, (i+1)*n + j + 1, (i+1)*n + j) for i in range(rows-1) for j in range(n-1)]; v = P.reshape(-1, 3); w = self.near(v)
        root = self.h.order.index('root'); fall = np.clip((top - v[:, 2])/.5, 0, 1)[:, None]*.35; hip = np.zeros_like(w); hip[:, root] = 1; w = w*(1 - fall) + hip*fall
        self.sk = self.add('skirt', v, f, self.wool, w); g = self.sk.vertex_groups.new(name='pin'); g.add(list(range(n*2)), 1., 'REPLACE'); g.add(list(range(n*2, n*3)), .5, 'REPLACE')
    def collar(self):
        h = self.h; nk = h.head['neck01']; k = self.kind; up = [.1, .07, .12, .05][k]; rows = []
        for r, z, wd in ((.072, -.035, 0), (.074, up*.45, .004), (.088, up, .012), (.108, up*.62, .02), (.125, up*.1, .03), (.128, up*.02 - .01, .03)):
            row = []
            for t in np.linspace(-math.pi/2 + .28, 1.5*math.pi - .28, 40): fr = max(0, -math.sin(t)); row.append((math.cos(t)*(r*1.02 + .008*fr), nk[1] + .012 + math.sin(t)*(r + .01) - fr*(.02 + wd), nk[2] + z - fr*(.055 + wd*1.2) + (.012 if math.sin(t) > 0 else 0)))
            rows.append(row)
        P = np.array(rows); c = P.shape[1]; f = [(i*c + j, i*c + j + 1, (i+1)*c + j + 1, (i+1)*c + j) for i in range(len(P)-1) for j in range(c-1)]; self.add('collar', P.reshape(-1, 3), f, self.wool, self.near(P.reshape(-1, 3))*.0 + self.one('spine01', len(f) and P.size//3), sub=1, solid=.006)
        for s in (1, -1): # lapels
            z0 = nk[2] - .05; L = [[(s*(.03 + .085*u*math.sin(q*math.pi*.9 + .12) + .012*(1 - q)), 0, z0 - .3*q) for u in (0, .33, .66, 1)] for q in np.linspace(0, 1, 9)]; L = np.array(L); L[..., 0] *= (1 - np.linspace(0, .75, 9))[:, None]; self.on(L, .012); c = 4; f = [(i*c + j, i*c + j + 1, (i+1)*c + j + 1, (i+1)*c + j) for i in range(8) for j in range(3)]; v = L.reshape(-1, 3); self.add('lapel', v, f, self.satin, self.near(v), sub=2, solid=.009)
        for i in range(4 if k in (0, 2) else 6): # buttons
            for s in ((1, -1) if k == 0 else (0,)):
                p = np.array([[[s*.05 + (0 if k == 0 else .012), 0, 1.24 - i*(.075 if k != 1 else .05)]]]); self.on(p, .012); b = lathe('button', [(1e-4, 0), (.011, 0), (.011, .004), (1e-4, .006)], None, 14); v = np.array([q.co[:] for q in b.data.vertices]); f = [q.vertices[:] for q in b.data.polygons]; bpy.data.objects.remove(b); v = v[:, [0, 2, 1]]*np.array([1, -1, 1]) + p[0, 0]; self.add('button', v, f, brass('btn'), self.near(v, 3))
    def one(self, b, n): q = np.zeros((n, len(self.h.order)), np.float32); q[:, self.h.order.index(b)] = 1; return q
    def on(self, P, off): # lay points on the front of the coat
        coat = next(p for p in self.parts if p[0].name.split('.')[0] == 'coat'); T = BVHTree.FromPolygons([Vector(q) for q in coat[1]], [q.vertices[:] for q in coat[0].data.polygons])
        for p in P.reshape(-1, 3): h = T.ray_cast(Vector((p[0], -2, p[2])), Vector((0, 1, 0))); p[1] = (h[0][1] if h[0] else -.12) - off
    def belt(self):
        if self.kind == 3: return
        c, a, b = self.ring(1.03, .042); rows = []
        for z, r in ((1.045, -.05), (1.052, 0), (1.054, .008), (1.03, .011), (1.006, .008), (1.008, 0)): rows.append([(c[0] + math.cos(t)*(a + r), c[1] + math.sin(t)*(b + r), z) for t in np.linspace(0, 2*math.pi, 56, endpoint=False)])
        P = np.array(rows); n = 56; f = [(i*n + j, i*n + (j+1) % n, (i+1)*n + (j+1) % n, (i+1)*n + j) for i in range(5) for j in range(n)]; v = P.reshape(-1, 3); self.add('belt', v, f, self.leather if self.kind != 2 else self.black, self.near(v))
        y = c[1] - b - .014; q = [(-.03, y, 1.006), (.03, y, 1.006), (.03, y, 1.054), (-.03, y, 1.054), (-.03, y, 1.006)]; o = tube('buckle', q, .005, None, 8); v = np.array([p.co[:] for p in o.data.vertices]); f = [p.vertices[:] for p in o.data.polygons]; bpy.data.objects.remove(o); self.add('buckle', v, f, brass(), 'spine05')
    def cast(self, nx=121, nz=161, w=.082, up=.082, down=.128): # a mask, cast from the face itself
        h = self.h; e = (h.head['eye.L'] + h.head['eye.R'])/2; T = BVHTree.FromPolygons([Vector(p) for p in h.v], [f for g in ('body',) for f in h.groups[g]]); xs = np.linspace(-w, w, nx); zs = np.linspace(e[2] + up, e[2] - down, nz); Yv = np.zeros((nz, nx))
        for i, z in enumerate(zs):
            for j, x in enumerate(xs): q = T.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0))); Yv[i, j] = q[0][1] if q[0] else np.nan
        far = np.nanmax(Yv); Yv = np.where(np.isnan(Yv), far, Yv); Yv = np.minimum(Yv, e[1] + .085)
        ker = np.exp(-np.linspace(-2, 2, 9)**2/2); ker /= ker.sum()
        for _ in range(2): Yv = np.apply_along_axis(lambda r: np.convolve(np.pad(r, 4, 'edge'), ker, 'valid'), 0, Yv); Yv = np.apply_along_axis(lambda r: np.convolve(np.pad(r, 4, 'edge'), ker, 'valid'), 1, Yv)
        return e, xs, zs, Yv
    def mask(self, cut=None, name='mask', bone='head'):
        e, xs, zs, Yv = self.cast(); k = self.kind; v, f, col, at = [], [], [], {}; mid = (zs[0] + zs[-1])/2; rx = .079; rz = (zs[0] - zs[-1])/2
        ex = abs(self.h.head['eye.L'][0]) + .002; gold = (.55, .33, .09); red = (.28, .012, .02); ink = (.012, .011, .013)
        def shape(x, z):
            q = ((x/rx)**2 + (abs((z - mid)/rz))**2.3); eye = min(((x - s*ex)*math.cos(.16*s) + (z - e[2])*math.sin(.16*s)*1.)**2/.0185**2 + ((z - e[2]) - s*(x - s*ex)*.16)**2/(.0088 if k != 3 else .015)**2 for s in (1, -1)); return q < 1 and eye > 1 and (cut is None or cut(x, z))
        for i, z in enumerate(zs):
            for j, x in enumerate(xs):
                if shape(x, z): at[i, j] = len(v); v.append((x, Yv[i, j] - .011 - (.004 if k == 2 else 0), z))
        for (i, j) in at:
            q = [(i, j), (i, j+1), (i+1, j+1), (i+1, j)]
            if all(a in at for a in q): f.append([at[a] for a in q][::-1])
        m = self.add(name, v, f, self.porc, bone, sub=1, solid=.004); lay = m.data.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT')
        for i, (x, y, z) in enumerate(v):
            c, a = (0, 0, 0), 0.; dz = z - e[2]; lip = ((x/.024)**2 + ((dz + .0765 + .004*abs(x)/.02)/.0105)**2)
            if k == 1 and lip < 1: c, a = red, .95
            if k == 1 and abs(x + .034 + .012*math.sin(dz*90)) < .0016 and dz < -.012 and dz > -.1: c, a = gold, 1.
            if k == 2 and x > .001*math.sin(z*300): c, a = ink, .97
            if k == 2 and abs(x - .001*math.sin(z*300)) < .0014: c, a = gold, 1.
            if k == 0 and abs(dz - .038 - .012*math.cos(x*40)) < .0022: c, a = gold, .8
            if k == 0 and lip < .75: c, a = (.16, .1, .08), .5
            lay.data[i].color = (*c, a)
        if k == 3: # the beak of a plague doctor
            n0 = e + np.array([0, -.052, -.035]); pts = [n0 + np.array([0, -.21*t + .03, -.012 - .1*t**2]) for t in np.linspace(0, 1, 14)]; o = tube('beak', pts, .047, None, 28, taper=[1.02*(1 - t)**.8 + .06 for t in np.linspace(0, 1, 14)]); v = np.array([p.co[:] for p in o.data.vertices]); f = [p.vertices[:] for p in o.data.polygons]; bpy.data.objects.remove(o); b = self.add('beak', v, f, self.porc, bone, sub=1); lay = b.data.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT')
            for i, p in enumerate(v): lay.data[i].color = (*gold, 1. if int((p[1] + 1)*70) % 7 == 0 else 0.)
            for s in (1, -1): g = lathe('lens', [(.0135, 0), (.0185, .004), (.02, .01), (.0165, .013), (.0135, .01)], None, 24); q = np.array([p.co[:] for p in g.data.vertices])[:, [0, 2, 1]]*np.array([1, -1, 1]) + np.array([s*ex, e[1] - .052, e[2]]); f = [p.vertices[:] for p in g.data.polygons]; bpy.data.objects.remove(g); self.add('lens', q, f, brass('lens'), bone)
    def raw(self, o): v = np.array([p.co[:] for p in o.data.vertices]); f = [p.vertices[:] for p in o.data.polygons]; bpy.data.objects.remove(o); return v, f
    def hat(self):
        h, k = self.h, self.kind; top = h.v[h.ids('body')][:, 2].max(); c = np.array([0, h.head['head'][1] - .012, top - .075]); felt = cloth('felt', (.014, .013, .014), .85, .3)
        def bend(P, a, tilt=.1, brim=0., pinch=0.):
            P = P.copy(); r = np.hypot(P[..., 0], P[..., 1]); P[..., 1] *= 1.18; P[..., 2] += brim*np.clip(r - .1, 0, 1)*np.cos(2*np.arctan2(P[..., 1], P[..., 0]))*-1; hi = np.clip((P[..., 2] - .06)/.06, 0, 1)
            P[..., 0] *= 1 - pinch*hi*np.clip(-P[..., 1]/.08, 0, 1); P[..., 2] -= pinch*.05*hi*np.exp(-(P[..., 0]/.026)**2); y, z = P[..., 1].copy(), P[..., 2].copy(); P[..., 1] = y*math.cos(tilt) + z*math.sin(tilt)*-1; P[..., 2] = y*math.sin(tilt) + z*math.cos(tilt); return P
        if k == 0: pr, kw = [(.15, -.002), (.153, .004), (.13, .0), (.1, .004), (.094, .012), (.092, .05), (.088, .09), (.078, .112), (.05, .118), (1e-4, .108)], dict(brim=.3, pinch=.5, tilt=-.06)
        elif k == 1: pr, kw = [(.235, -.012), (.238, -.006), (.19, .006), (.14, .008), (.097, .006), (.091, .014), (.088, .05), (.078, .075), (.05, .083), (1e-4, .084)], dict(brim=.2, tilt=-.14)
        elif k == 2: pr, kw = [(.142, .006), (.146, .012), (.12, .0), (.097, .002), (.092, .01), (.09, .06), (.093, .12), (.1, .175), (.098, .182), (1e-4, .182)], dict(brim=.5, tilt=-.03)
        else: return self.hood()
        o = lathe('hat', pr, None, 56, f=lambda P, a: bend(P, a, **kw)); v, f = self.raw(o); self.add('hat', v + c, f, felt, 'head', sub=1)
        o = lathe('band', [(.0935, .012), (.0965, .014), (.0955, .042), (.092, .044)], None, 56, f=lambda P, a: bend(P, a, **kw)); v, f = self.raw(o); self.add('band', v + c, f, self.wool, 'head')
        if k == 1: # a bun and a few feathers
            v, f = self.raw(ball('bun', .052, (0, 0, 0), None, n=28)); self.add('bun', v*np.array([1.1, .9, 1]) + c + np.array([0, .105, -.05]), f, self.black, 'head', sub=1)
            for i in range(5): q = np.linspace(0, 1, 12); a = .5 + i*.16; p = np.stack([.09 + .16*q*math.sin(a), .02 + .17*q*math.cos(a), .02 + .13*np.sin(q*2.2)], 1); v, f = self.raw(tube('feather', p, .014, None, 6, taper=np.sin(q*2.9 + .15)**.8)); self.add('feather', v*np.array([1, 1, 1]) + c, f, self.black, 'head')
        if k == 2: self.cape()
    def cape(self):
        c, a, b = self.ring(1.4, .03); nk = self.h.head['neck01']; rows = []
        for q in np.linspace(0, 1, 14): rows.append([(math.cos(t)*(.085 + .22*q**.6)*(1 + .03*math.sin(11*t)*q), nk[1] + .015 + math.sin(t)*(.08 + .13*q**.6)*(1 + .03*math.sin(11*t)*q), nk[2] - .02 - .035*q**.5 - .29*q**1.7) for t in np.linspace(-math.pi/2 + .3 + .5*q, 1.5*math.pi - .3 - .5*q, 60)])
        P = np.array(rows); n = 60; f = [(i*n + j, i*n + j + 1, (i+1)*n + j + 1, (i+1)*n + j) for i in range(13) for j in range(n-1)]; v = P.reshape(-1, 3); w = self.near(v)*.45 + self.one('spine01', len(v))*.55; self.add('cape', v, f, self.wool, w, sub=1, solid=.007)
    def hood(self):
        h = self.h; top = h.v[h.ids('body')][:, 2].max(); c = np.array([0, h.head['head'][1] + .005, top - .13]); rows = []
        for q in np.linspace(0, 1, 18): # from the rim at the face to the back of the head
            a = .35 + (math.pi*.62)*q; r = .152*math.sin(min(a + .35, math.pi/2))*(1 - (max(0, q - .5)/.5)**2.2); y = -.105 + .27*q**.9; rows.append([(math.cos(t)*r*(.86 if math.sin(t) > 0 else .98)*(1 + .025*math.sin(5*t + q*9)), y + (.03*max(0, -math.sin(t))) + .0*q, (math.sin(t)*r*(1.12 if math.sin(t) > 0 else 1.45) + .02*q*(1 if math.sin(t) > 0 else 0))) for t in np.linspace(-1.15, math.pi + 1.15, 44)])
        P = np.array(rows) + c; n = 44; f = [(i*n + j, i*n + j + 1, (i+1)*n + j + 1, (i+1)*n + j) for i in range(17) for j in range(n-1)]; v = P.reshape(-1, 3); k = np.clip((v[:, 2] - (top - .3))/.12, 0, 1)[:, None]; self.add('hood', v, f, self.wool, self.one('head', len(v))*k + self.one('spine01', len(v))*(1-k), sub=1, solid=.01)
        nk = self.h.head['neck01']; rows = [[(math.cos(t)*(.1 + .15*q**.55)*(1 + .03*math.sin(9*t)*q), nk[1] + .01 + math.sin(t)*(.1 + .085*q**.55)*(1 + .03*math.sin(9*t)*q), nk[2] + .03 - .05*q**.5 - .19*q**1.8) for t in np.linspace(-math.pi/2 + .05, 1.5*math.pi - .05, 60)] for q in np.linspace(0, 1, 12)]; P = np.array(rows); n = 60; f = [(i*n + j, i*n + j + 1, (i+1)*n + j + 1, (i+1)*n + j) for i in range(11) for j in range(n-1)]; v = P.reshape(-1, 3); self.add('mantle', v, f, self.wool, self.near(v)*.45 + self.one('spine01', len(v))*.55, sub=1, solid=.008)

    # ------------------------------------------------ moving
    def set(self, t, move=(0, 0, 0)):
        for o, v, w in self.parts:
            q = self.h.pose(t, move, v, w); o.data.vertices.foreach_set('co', q.astype(np.float32).ravel()); o.data.update()
    def lantern(self, oil=60.):
        """an oil lantern in the left hand; call after set()"""
        h = self.h; p = h.follow('wrist.L', h.head['finger3-1.L']) + np.array([.005, -.01, -.025]); old = bpy.data.objects.get('lamp')
        if not old:
            e = link(bpy.data.objects.new('lamp', None)); b, g = brass('lampbrass', (.32, .2, .08)), N('glass').set(Base_Color=(1, .8, .5), Roughness=.05, Transmission_Weight=1., Emission_Color=(1, .45, .12), Emission_Strength=1.4).m
            lathe('lb', [(1e-4, -.25), (.05, -.25), (.052, -.24), (.046, -.215), (.036, -.2), (1e-4, -.2)], b, 28, parent=e); lathe('lg', [(.032, -.2), (.042, -.17), (.04, -.13), (.03, -.1)], g, 28, parent=e); lathe('lt', [(.034, -.1), (.04, -.094), (.026, -.07), (.028, -.06), (1e-4, -.045)], b, 28, parent=e); tube('lh', [(.045*math.cos(a), 0, -.12 + .13*math.sin(a)) for a in np.linspace(-.2, math.pi + .2, 20)], .0028, b, 8, e)
            for a in range(4): tube('lw', [(.043*math.cos(a*math.pi/2 + .7), .043*math.sin(a*math.pi/2 + .7), z) for z in (-.215, -.095)], .0025, b, 6, e)
            ball('flame', .012, (0, 0, -.155), glow('flame', (1, .5, .16), 60.), (1, 1, 2.2), e); l = light('POINT', (0, 0, -.15), oil, (1, .55, .22), .03); l.parent = e; l.name = 'oil'; old = e
        old.location = p; return old

def simulate(g, poses, loops=3, step=3, wind=.9, name=None, wall=None):
    """The hem of the coat is real cloth: goes through the poses a few times and keeps the last round. Returns its points for each pose."""
    keep = OUT + f'cloth-{name}.npz'
    if name and os.path.exists(keep): return list(np.load(keep)['a'])
    s = bpy.context.scene; h = g.h; sk = g.sk; v, w = next((v, w) for o, v, w in g.parts if o is sk); per = len(poses)
    sk.modifiers.clear()
    ids = h.ids('helper-tights'); at = {i: k for k, i in enumerate(ids)}; f = [[at[i] for i in q] for q in h.groups['helper-tights'] if h.v[q][:, 2].mean() < 1.15 and abs(h.v[q][:, 0].mean()) < .3]; legs = mesh('legs', h.v[ids], f, None); frames = loops*per*step
    for o, vv, ww in ((sk, v, w), (legs, h.v[ids], h.w[ids])):
        o.shape_key_add(name='b'); o.data.shape_keys.key_blocks[0].data.foreach_set('co', h.pose(*(poses[0] if wall else walk(0, True)), vv, ww).astype(np.float32).ravel())
        for i, (t, m) in enumerate(poses):
            k = o.shape_key_add(name=f'k{i}'); k.data.foreach_set('co', h.pose(t, m, vv, ww).astype(np.float32).ravel())
            for fr in range(1, frames + step + 2, step): n = (fr - 1)//step; k.value = 1. if n % per == i and n > 0 else 0.; k.keyframe_insert('value', frame=fr + 6)
    legs.modifiers.new('c', 'COLLISION'); legs.collision.thickness_outer = .014; legs.collision.cloth_friction = 3; extra = [legs]
    if wall: fl = mesh('fl', [(-3, wall, -3), (3, wall, -3), (3, wall, 4), (-3, wall, 4)], [(0, 1, 2, 3)]); fl.modifiers.new('c', 'COLLISION'); fl.collision.thickness_outer = .012; fl.collision.cloth_friction = 8; extra.append(fl)
    c = sk.modifiers.new('cloth', 'CLOTH'); q = c.settings; q.quality = 7; q.mass = .35; q.tension_stiffness = q.compression_stiffness = 22; q.shear_stiffness = 9; q.bending_stiffness = 1.4 if not wall else .5; q.air_damping = 2.2; q.vertex_group_mass = 'pin'; c.collision_settings.distance_min = .008; c.collision_settings.collision_quality = 3; c.collision_settings.use_self_collision = False
    c.point_cache.frame_start = 1; c.point_cache.frame_end = frames + 8; ef = link(bpy.data.objects.new('wind', None)); ef.rotation_euler = (math.pi/2, 0, 0); extra.append(ef)
    with bpy.context.temp_override(object=ef, active_object=ef, selected_objects=[ef]): bpy.ops.object.forcefield_toggle() if not ef.field or ef.field.type == 'NONE' else None
    ef.field.type = 'WIND'; ef.field.strength = wind*60; ef.field.flow = .2; out = []; first = 7 + (loops - 1)*per*step
    for fr in range(1, frames + 8):
        s.frame_set(fr)
        if fr >= first and (fr - first) % step == 0 and len(out) < per: e = sk.evaluated_get(bpy.context.evaluated_depsgraph_get()); a = np.zeros(len(v)*3, np.float32); e.data.vertices.foreach_get('co', a); out.append(a.reshape(-1, 3).copy())
    for o in extra: bpy.data.objects.remove(o)
    sk.modifiers.clear(); sk.shape_key_clear(); x = sk.modifiers.new('solid', 'SOLIDIFY'); x.thickness = .008; x = sk.modifiers.new('sub', 'SUBSURF'); x.levels = x.render_levels = 1
    if name: np.savez_compressed(keep, a=np.array(out))
    return out
def skirt_to(g, a): g.sk.data.vertices.foreach_set('co', a.astype(np.float32).ravel()); g.sk.data.update()


PER = 8
def cycle(g, k):
    """the eight steps of walking and, last, standing: (pose, move, cloth)"""
    P = [walk(i/PER) for i in range(PER)]; I = [walk(0, True)]
    return list(zip(P + I, simulate(g, P, name=f'walk{k}-c', wind=.3) + simulate(g, I, 14, name=f'stand{k}-c', wind=.05)))
def studio():
    world((.05, .06, .08), 1.); light('AREA', (-1.6, -3., 3.6), 210, (1, .93, .85), 1.4, look=(0, 0, .9)); light('AREA', (2.2, 2.4, 3.2), 260, (.62, .78, 1), 1.2, look=(0, 0, 1)); light('AREA', (2.6, -2.4, 1.4), 40, (1, .75, .55), 1.5, look=(0, 0, .9))
FW, FH, PPM, FEET = 128, 176, 78, 148; TILT = math.radians(27)  # one frame, pixels for a metre, where the feet stand, and how far the camera looks down
def sprite_camera(w=FW, h=FH, feet=FEET, ppm=PPM, k=2):
    up = Vector((0, math.sin(TILT), math.cos(TILT))); aim = up*((feet - h/2)/ppm); back = Vector((0, -math.cos(TILT), math.sin(TILT))); camera(aim + back*8, aim, w*k, h*k, ortho=max(w, h)/ppm)
def masked(objs, wool, path):
    """a picture of only the parts that take the colour of the player"""
    s = bpy.context.scene; on, off = glow('on', (1, 1, 1), 1.), glow('off', (0, 0, 0), 0.); was = []
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.data.materials: was.append((o, o.data.materials[0])); o.data.materials[0] = on if o.data.materials[0] == wool else off
    vt, lk, n = s.view_settings.view_transform, s.view_settings.look, s.cycles.samples; s.view_settings.look = 'None'; s.view_settings.view_transform = 'Raw'; s.cycles.samples = 8; s.cycles.use_denoising = False; shoot(path); s.cycles.use_denoising = True; s.view_settings.view_transform = vt; s.view_settings.look = lk; s.cycles.samples = n
    for o, m in was: o.data.materials[0] = m

if __name__ == '__main__' and sys.argv[1] == 'still':
    k = int(sys.argv[2]); s = fresh(samples=40); world((.02, .025, .035), 1.); g = Guest(k); C = cycle(g, k); (t, c) = C[1]; g.set(*t); skirt_to(g, c); g.lantern(9)
    light('AREA', (-2, -3, 3.4), 130, (1, .86, .7), 1.2, look=(0, 0, 1)); light('AREA', (2.4, 2.2, 2.6), 170, (.55, .75, 1), 1., look=(0, 0, 1.2)); light('AREA', (-2.4, 2, 1.8), 90, (1, .3, .2), .8, look=(0, 0, 1.2)); mesh('floor', [(-4, -4, 0), (4, -4, 0), (4, 4, 0), (-4, 4, 0)], [(0, 1, 2, 3)], plain('fl', (.03, .03, .032), .4)); s.render.film_transparent = False
    camera((1.1, -4.2, 1.55), (0.05, 0, .93), 560, 860, lens=62); shoot(OUT + f'still-{k}.png'); camera((.35, -1.5, 1.66), (0, 0, 1.55), 560, 560, lens=80); shoot(OUT + f'face-{k}.png')
if __name__ == '__main__' and sys.argv[1] == 'sheet': # sheet <guest> [rows] [columns]
    k = int(sys.argv[2]); rows = [int(q) for q in (sys.argv[3] if len(sys.argv) > 3 else '01234')]; cols = [int(q) for q in (sys.argv[4] if len(sys.argv) > 4 else '012345678')]
    s = fresh(samples=32); g = Guest(k); C = cycle(g, k); studio(); sprite_camera(); man = link(bpy.data.objects.new('man', None)); g.lantern(5).parent = man
    for o, v, w in g.parts: o.parent = man
    for i in cols:
        (t, c) = C[i]; t = (dict(t[0]), t[1]); t[0]['head'] = [(q, d) for q, d in t[0]['head'] if q != X] + [(X, -17)]; g.set(*t); skirt_to(g, c); g.lantern()
        for r in rows: man.rotation_euler[2] = math.radians(45*r); shoot(OUT + f'g{k}-{r}-{i}.png'); masked(None, g.wool, OUT + f'g{k}m-{r}-{i}.png')
