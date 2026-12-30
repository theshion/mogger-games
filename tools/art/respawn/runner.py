"""The person of No Respawn: hood, goggles, a long scarf, loose clothes with straps. Modelled with numpy on the CC0 figure of MakeHuman, baked down for the phones.
MH=folder of the figure (see ../hollow/human.py)  OUT=folder  python runner.py still|bake"""
import os, sys, json, struct; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '../hollow'))
from kit import *
from human import Human, X, Y, Z, rot
from guest import Guest
OUT = os.environ.get('OUT', H + '/../out/respawn/') + '/'
BONES = ['hips', 'spine', 'chest', 'head', 'uarmL', 'larmL', 'handL', 'uarmR', 'larmR', 'handR', 'ulegL', 'llegL', 'footL', 'ulegR', 'llegR', 'footR']
PARENT = [-1, 0, 1, 2, 2, 4, 5, 2, 7, 8, 0, 10, 11, 0, 13, 14]
unit = lambda v: np.asarray(v, float)/(np.linalg.norm(v) + 1e-12)
def group(b):
    s = b[-1] if b[-2:] in ('.L', '.R') else ''
    for n, k in (('upperarm', 'uarm'), ('lowerarm', 'larm'), ('wrist', 'hand'), ('finger', 'hand'), ('metacarpal', 'hand'), ('upperleg', 'uleg'), ('lowerleg', 'lleg'), ('foot', 'foot'), ('toe', 'foot')):
        if b.startswith(n): return k + s
    if b in ('root', 'spine05', 'spine04') or b.startswith('pelvis'): return 'hips'
    if b == 'spine03': return 'spine'
    if b.startswith(('spine', 'clavicle', 'shoulder', 'breast')): return 'chest'
    return 'head'
def fabric(name, c, rough=.9, fold=1., weave=700, wear=.25): # cloth with soft folds, a weave and light, worn edges
    n = N(name); co = n.co('Object'); st = n.co('Object', (1, 1, 1.7)); big = n.noise(st, 4.4, 2, .45, 1.1); mid = n.noise(st, 11, 3, .5, .8); fine = n.noise(co, weave, 2); dirt = n.noise(co, 5, 6, .65)
    dust = n.mix(n.ramp(dirt, (.42, 0.), (.7, 1.)), c, tuple(min(1, q*(1 - wear) + wear*w) for q, w in zip(c, (.80, .66, .48)))); n.set(Base_Color=n.mix(n.ramp(fine, (.35, .16), (.62, 0.)), dust, tuple(q*.55 for q in c)), Roughness=rough)
    h = n.math('ADD', n.math('ADD', n.math('MULTIPLY', n.ramp(big, (.32, 0.), (.68, 1.)), .95), n.math('MULTIPLY', mid, .5)), n.math('MULTIPLY', fine, .03)); n.bump(h, .62*fold, .02); return n.m
def bandage(name, c, a0, ax, step): # strips wound around an arm or a leg; the same on both sides
    n = N(name); g = n.n('NewGeometry'); s = n.n('SeparateXYZ'); n.l(g.outputs['Position'], s.inputs[0]); x, y, z = s.outputs; ab = n.math('ABSOLUTE', x); d = n.math('ADD', n.math('ADD', n.math('MULTIPLY', n.math('SUBTRACT', ab, float(a0[0])), float(ax[0])), n.math('MULTIPLY', n.math('SUBTRACT', y, float(a0[1])), float(ax[1]) + .22)), n.math('MULTIPLY', n.math('SUBTRACT', z, float(a0[2])), float(ax[2])))
    saw = n.math('FRACT', n.math('DIVIDE', d, step)); fine = n.noise(n.co('Object'), 600, 2); n.set(Base_Color=n.mix(n.ramp(saw, (.0, 1.), (.16, 0.)), c, tuple(q*.28 for q in c)), Roughness=.95); n.bump(n.math('ADD', saw, n.math('MULTIPLY', fine, .08)), .9, .008); return n.m

def quilted(name, c, a0, ax, step): # the jacket: padded rows with stitches between them, around the body and around the arms, a seam at the shoulder, a dark hem
    n = N(name); g = n.n('NewGeometry'); s = n.n('SeparateXYZ'); n.l(g.outputs['Position'], s.inputs[0]); x, y, z = s.outputs; ab = n.math('ABSOLUTE', x); M_ = lambda a, b: n.math('MULTIPLY', a, b); A = lambda a, b: n.math('ADD', a, b); S = lambda a, b: n.math('SUBTRACT', a, b)
    along = A(A(M_(S(ab, float(a0[0])), float(ax[0])), M_(S(y, float(a0[1])), float(ax[1]))), M_(S(z, float(a0[2])), float(ax[2]))); arm = n.math('GREATER_THAN', ab, .235); d = A(M_(z, S(1., arm)), M_(A(along, 3.), arm)); wave = M_(n.noise(n.co('Object'), 9, 2), .010); saw = n.math('FRACT', n.math('DIVIDE', A(d, wave), step)); puff = n.math('POWER', n.math('SINE', M_(saw, math.pi)), .55)
    line = n.math('LESS_THAN', puff, .42); seam = n.math('LESS_THAN', n.math('ABSOLUTE', S(ab, .235)), .0035); hem = n.math('LESS_THAN', z, .992); front = M_(n.math('LESS_THAN', ab, .0045), n.math('LESS_THAN', y, 0.)); fold = n.math('MAXIMUM', n.math('MAXIMUM', M_(line, .52), M_(seam, .7)), n.math('MAXIMUM', M_(hem, .62), M_(front, .75)))
    co = n.co('Object'); fine = n.noise(co, 700, 2); dirt = n.noise(co, 5, 6, .65); dust = n.mix(n.ramp(dirt, (.42, 0.), (.7, 1.)), c, tuple(min(1, q*.75 + .25*w) for q, w in zip(c, (.80, .66, .48)))); n.set(Base_Color=n.mix(fold, dust, tuple(q*.22 for q in c)), Roughness=.9)
    big = n.noise(n.co('Object', (1, 1, 1.7)), 4.4, 2, .45, 1.1); n.bump(A(A(M_(puff, 1.1), M_(n.ramp(big, (.32, 0.), (.68, 1.)), .55)), M_(fine, .03)), .8, .016); return n.m

class Runner(Guest):
    def __init__(self, who='male'):
        self.h = Human(who); self.parts = []; self.light = {}; h = self.h; self.curl(); z_eye = h.head['eye.L'][2]
        self.cloth = fabric('cloth', (.60, .60, .60)); self.under = fabric('under', (.34, .34, .34), .92, .55); self.gear = fabric('gear', (.030, .031, .036), .62, .35, 900, .08); self.accent = fabric('accent', (.86, .86, .86), .9, .9, 500, .04)
        rubber = N('rubber').set(Base_Color=(.028, .028, .031), Roughness=.6); self.rubber = rubber.bump(rubber.noise(rubber.co(), 90, 3), .25, .004).m; self.sole = plain('sole', (.66, .62, .55), .7); self.steel = plain('steel', (.42, .40, .37), .32, 1.); self.lens = plain('lens', (.02, .02, .025), .06, 0., Coat_Weight=1.); self.shell = plain('shell', (.075, .078, .086), .48)
        a0, a1 = h.head['lowerarm01.L'], h.head['wrist.L']; ax = unit(a1 - a0); la = np.linalg.norm(a1 - a0); along = lambda p: float((np.array([abs(p[0]), p[1], p[2]]) - a0) @ ax)/la; k0, k1 = h.head['lowerleg01.L'], h.head['foot.L']; kx = unit(k1 - k0); self.quilt = quilted('quilt', (.62, .62, .62), a0, ax, .052); self.wrapA = bandage('wrapA', (.52, .45, .35), a0, ax, .023); self.wrapL = bandage('wrapL', (.52, .45, .35), k0, kx, .030)
        arm = lambda p: abs(p[0]) > .28 and p[2] > .7
        # trousers: wide at the thigh and the knee, narrow below
        def wide(v): z, x = v[:, 2], np.abs(v[:, 0]); return .022 + .028*np.exp(-((z - .72)/.13)**2) + .040*np.exp(-((z - .48)/.10)**2) + .046*np.exp(-((z - .33)/.065)**2)
        self.surface('helper-tights', lambda p: .20 < p[2] < 1.04 and abs(p[0]) < .34, wide, self.under, 'trousers', 3)
        self.surface('helper-tights', lambda p: .08 < p[2] < .30 and abs(p[0]) < .34, .015, self.wrapL, 'shins', 2)
        self.shoes()
        # jacket: short, with a hem, wide sleeves down to the middle of the forearm
        def loose(v): z, x = v[:, 2], np.abs(v[:, 0]); return .026 + .020*np.exp(-((z - 1.0)/.05)**2)*(x < .28) + .014*np.clip((x - .30)/.10, 0, 1) - .008*np.exp(-((x - .20)/.05)**2)*(z > 1.3)
        self.surface('helper-tights', lambda p: p[2] > .955 and not (arm(p) and along(p) > .46), loose, self.quilt, 'jacket', 3, solid=.012)
        self.surface('helper-tights', lambda p: arm(p) and .34 < along(p) < 1.02, .013, self.wrapA, 'forearms', 2)
        self.surface('body', lambda p: abs(p[0]) > .44 and .6 < p[2] < 1.25, .0055, self.gear, 'gloves', 1)
        self.torso(); self.straps(); self.hood(); self.face(z_eye); self.scarf(); self.plates()
    def curl(self): # the hands are closed around a grip already, that saves fifteen bones each
        h = self.h; turn = {}
        for s in 'LR':
            kn = [h.head[f'finger{i}-1.{s}'] for i in (2, 3, 4, 5)]; w = h.head[f'wrist.{s}']; fd = unit(np.mean(kn, 0) - w); across = unit(kn[0] - kn[3]); pn = unit(np.cross(fd, across)); tip = h.tail[f'finger3-3.{s}'] - kn[1]
            if tip @ pn < 0: pn = -pn
            a = across if np.cross(across, fd) @ pn > 0 else -across
            for i, q in ((2, (34, 52, 30)), (3, (62, 80, 46)), (4, (66, 82, 48)), (5, (70, 80, 46))):
                for j, d in enumerate(q): turn[f'finger{i}-{j + 1}.{s}'] = [(a, d)]
            t = unit(h.tail[f'finger1-3.{s}'] - h.head[f'finger1-1.{s}']); r = fd if np.cross(fd, t) @ pn > 0 else -fd; b = unit(np.cross(t, pn)); b = b if np.cross(b, t) @ (pn - .35*across) > 0 else -b
            turn[f'finger1-1.{s}'] = [(r, 38)]; turn[f'finger1-2.{s}'] = [(b, 22)]; turn[f'finger1-3.{s}'] = [(b, 34)]
            self.palm = getattr(self, 'palm', {}); self.palm[s] = (w, fd, pn, across, np.mean(kn, 0))
        v = h.pose(turn); h.v = v
    def bake_in(self, o, bone): # a loose piece that follows one bone
        bpy.context.view_layer.update(); d = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); v = np.array([o.matrix_world @ q.co for q in d.vertices]); f = [list(q.vertices) for q in d.polygons]; mat = o.data.materials[0]; n = o.name; bpy.data.objects.remove(o); return self.add(n, v, f, mat, {'chest': 'spine01', 'hips': 'root'}.get(bone, bone), smooth=not n.startswith(('box', 'pouch')))
    def shoes(self):
        h = self.h
        for s in (1, -1):
            q = h.v[h.ids('body')]; q = q[(q[:, 2] < .11) & (q[:, 0]*s > 0)]; bone = 'foot.L' if s*h.head['foot.L'][0] > 0 else 'foot.R'; an = h.head[bone]; y0, y1 = q[:, 1].max() + .020, q[:, 1].min() - .030; low_ = q[q[:, 2] < .05]; mid = lambda y: (lambda e: (e[:, 0].max() + e[:, 0].min())/2)(low_[np.argsort(abs(low_[:, 1] - y))[:60]])
            T_ = np.linspace(0, 1, 17); cx = np.polyval(np.polyfit(T_, [mid(np.clip(y0 + (y1 - y0)*t, low_[:, 1].min(), low_[:, 1].max())) for t in T_], 2), T_); wd = np.interp(T_, [0, .06, .2, .45, .68, .85, .95, 1], [.018, .036, .043, .043, .053, .047, .030, .008]); hg = np.interp(T_, [0, .05, .16, .30, .42, .55, .72, .88, .96, 1], [.05, .105, .135, .135, .118, .094, .074, .062, .046, .028]); rows = []
            for t, x, w_, g in zip(T_, cx, wd, hg): y = y0 + (y1 - y0)*t; rows.append([(x + w_*np.sign(math.cos(a))*abs(math.cos(a))**.72*(1 - .32*max(0, math.sin(a))**2*(1 if t < .5 else .55)), y, .018 + g*max(0, math.sin(a))**.80 - .010*max(0, -math.sin(a))) for a in np.linspace(-.5*math.pi, 1.5*math.pi, 20, endpoint=False)])
            P = np.array(rows); n, m = P.shape[:2]; f = [(i*m + j, (i + 1)*m + j, (i + 1)*m + (j + 1) % m, i*m + (j + 1) % m) for i in range(n - 1) for j in range(m)] + [list(range(m)), list(range((n - 1)*m, n*m))[::-1]]; self.add('boots', P.reshape(-1, 3), f if s > 0 or True else f, self.rubber, bone, sub=1)
            out = [(x - w_ - .009, y0 + (y1 - y0)*t) for t, x, w_ in zip(T_, cx, wd)] + [(x + w_ + .009, y0 + (y1 - y0)*t) for t, x, w_ in list(zip(T_, cx, wd))[::-1]]; k = len(out); lift = [(.016*max(0, (t - .8)/.2)**2) for t in T_]; lift += lift[::-1]
            v = [(x, y, z + e) for z in (-.002, .010, .030) for (x, y), e in zip(out, lift)]; f = [(i*k + j, i*k + (j + 1) % k, (i + 1)*k + (j + 1) % k, (i + 1)*k + j) for i in range(2) for j in range(k)] + [list(range(k))[::-1], list(range(2*k, 3*k))]; self.add('sole', v, f, self.sole, bone, smooth=False)
            for t, e in ((.40, .012), (.56, .010)): # two straps over the foot
                y = y0 + (y1 - y0)*t; x, w_, g = np.interp(t, T_, cx), np.interp(t, T_, wd), np.interp(t, T_, hg); rows = [[(x + (w_ + .005)*math.cos(a), y + d, .020 + (g + .003)*max(0, math.sin(a))**.80) for a in np.linspace(.05, math.pi - .05, 14)] for d in (-.013, .013)]; P = np.array(rows); self.add('strapfoot', P.reshape(-1, 3), [(j, j + 1, 14 + j + 1, 14 + j) for j in range(13)], self.gear, bone, solid=.006)
    def torso(self): # what straps and bags lie on
        v, f, n = [], [], 0
        for o, q, w in self.parts:
            if o.name.startswith(('jacket', 'trousers')):
                for p in o.data.polygons:
                    c = np.mean([q[i] for i in p.vertices], 0)
                    if abs(c[0]) < (.30 if c[2] > 1.36 else .205) and c[2] > .84: f.append([n + i for i in p.vertices])
                v += [tuple(p) for p in q]; n += len(q)
        self.tree = BVHTree.FromPolygons(v, f)
    def lay(self, c, d, push): # the point of the clothes in one direction from the middle
        d = Vector(unit(d)); h = self.tree.ray_cast(Vector(c) + d*.8, -d, .8); return None if h[0] is None else np.array(h[0]) + np.array(d)*push
    def strap(self, c, nrm, half, push, mat, name, a0=0., a1=2*math.pi, n=64): # a band around the body, in a plane through c
        nrm = unit(nrm); u = unit(np.cross(nrm, (0, 1, 0))); w = np.cross(nrm, u); rows = [[], []]; closed = a1 - a0 > 6.2
        for i in range(n):
            a = a0 + (a1 - a0)*i/(n if closed else n - 1); d = u*math.cos(a) + w*math.sin(a)
            for k, s in enumerate((-1, 1)): p = self.lay(np.array(c) + nrm*half*s, d, push); rows[k].append(p if p is not None else (rows[k][-1] if rows[k] else np.array(c) + d*.16))
        P = np.array(rows); P = np.stack([(np.roll(P[k], 1, 0) + P[k]*2 + np.roll(P[k], -1, 0))/4 if closed else P[k] for k in range(2)]); m = n; f = [(j, (j + 1) % m, m + (j + 1) % m, m + j) for j in range(m if closed else m - 1)]; v = P.reshape(-1, 3); nm = np.cross(v[f[0][1]] - v[f[0][0]], v[f[0][3]] - v[f[0][0]]); f = [q[::-1] for q in f] if nm @ (v[f[0][0]] - np.array(c)) < 0 else f; return self.add(name, v, f, mat, self.near(v), solid=.009)
    def piece(self, name, size, c, d, push, mat, bone, bevel=.012, turn=0.): # something that sits on the clothes, square to them
        p = self.lay(c, d, push + size[1]/2); d = unit(d); o = box(name, size, p, mat, bevel, seg=3); y = Vector(d); o.rotation_euler = y.to_track_quat('Y', 'Z').to_euler(); o.rotation_euler.rotate_axis('Y', turn); return self.bake_in(o, bone)
    def straps(self):
        h = self.h; c = np.array([0, h.head['spine03'][1] - .01, 1.0]); self.strap((0, c[1], .985), (0, .05, 1), .021, .012, self.gear, 'belt'); s = np.array([.0, c[1], 1.18])
        self.strap(s, unit((.90, 0, .44)), .019, .013, self.gear, 'strap'); self.strap((0, c[1], 1.255), (0, .10, 1), .015, .012, self.gear, 'chestband')
        for x, w in ((-.10, .075), (-.005, .06), (.09, .075)): self.piece('pouch', (w, .036, .088), (x*.35, c[1], .955), (x*1.2, -1, 0), .006, self.gear, 'hips')
        self.piece('pouch', (.09, .045, .13), (.02, c[1], .90), (-1, -.06, 0), .012, self.gear, 'hips'); self.piece('pouch', (.09, .045, .13), (-.02, c[1], .90), (1, .1, 0), .012, self.gear, 'hips')
        self.piece('box', (.05, .014, .03), (0, c[1], .985), (0, -1, 0), .008, self.steel, 'hips', .004); self.piece('box', (.04, .012, .046), (.0, c[1], 1.255), (-.35, -1, 0), .008, self.steel, 'chest', .004, .3)
        # the bag on the back, with a rolled cloth under it
        self.piece('pouch', (.25, .085, .27), (0, c[1], 1.215), (0, 1, 0), .006, self.gear, 'chest', .035); self.piece('pouch', (.17, .03, .13), (0, c[1], 1.175), (0, 1, 0), .088, self.gear, 'chest', .012); self.piece('box', (.20, .014, .016), (0, c[1], 1.300), (0, 1, 0), .090, self.steel, 'chest', .003)
        p = self.lay((0, c[1], 1.045), (0, 1, 0), .062); self.bake_in(tube('roll', [(x, p[1], p[2]) for x in np.linspace(-.155, .155, 9)], .052, self.accent, 14, taper=[.86, 1, 1, .94, 1, .94, 1, 1, .86]), 'chest')
        for x in (-.075, .075): self.bake_in(tube('roll', [(x + .001*i, p[1], p[2]) for i in range(-7, 8, 7)], .056, self.gear, 14), 'chest')
    def hood(self):
        h = self.h; hd = h.v[h.ids('body')]; hd = hd[hd[:, 2] > 1.5]; c = (hd.max(0) + hd.min(0))/2; top = hd[:, 2].max(); self.c, self.top = c, top; nk = h.head['neck01']; q0 = .135 # here the opening begins
        gap = lambda q: math.radians(57 - 10*max(0, min(1, (q - .5)/.35)))*(1 - (1 - min(1, max(0, q - q0)/.15))**2.6)**.5
        def at(q, a): # a point of the cloth: how far down, and the direction
            z = top + .040 - q*.345; r = np.interp(q, [0, .05, .12, .22, .36, .52, .66, .78, .88, 1], [.004, .052, .086, .112, .124, .125, .116, .104, .110, .138]); cy = np.interp(q, [0, .4, .78, 1], [c[1] + .022, c[1] + .010, nk[1] + .012, nk[1] + .006]); back, fr = max(0, math.sin(a)), max(0, -math.sin(a)); hang = math.sin(min(1, max(0, q - .05)*1.5)*math.pi) # the cloth hangs down behind the head
            fold = 1 + (.022*math.sin(a*6 + q*7) + .012*math.sin(a*13 - q*11))*min(1, q*2.2); return (c[0]*(1 - q) + r*.99*math.cos(a)*fold, cy + (r*1.05 + .030*hang)*back*fold - r*(1.06 + .16*math.sin(min(1, q*1.75)*math.pi))*fr, z + .016*back*hang + .030*fr*max(0, .34 - q)*2 + (.0 if q < .8 else .030*back*(q - .8)*5))
        def cloth(qs, m):
            v, idx = [], []
            for q in qs:
                g = gap(q); row = []
                for k in range(m + 1):
                    if g < 1e-4 and k == m: row.append(row[0]); continue
                    row.append(len(v)); v.append(at(q, 1.5*math.pi + g + (2*math.pi - 2*g)*k/m))
                idx.append(row)
            f = [(idx[i][k], idx[i][k + 1], idx[i + 1][k + 1], idx[i + 1][k]) for i in range(len(qs) - 1) for k in range(m)]; return v, f
        fine = sorted({*np.linspace(0, 1, 25), q0, q0 + .006, q0 + .018, q0 + .05, q0 + .10}); v, f = cloth(fine, 48); q_ = np.array([(top + .040 - p[2])/.345 for p in v]); w = np.zeros((len(v), len(h.order)), np.float32); k = np.clip((q_ - .74)/.22, 0, 1); w[:, h.order.index('head')] = 1 - k; w[:, h.order.index('spine01')] = k; self.add('hood', v, f, self.cloth, w, sub=1, solid=.013); self.light['hood'] = cloth([0, .05, q0, q0 + .02, q0 + .07, q0 + .14, .37, .48, .60, .72, .84, 1], 20)
        ed = [.86, .74, .62, .5, .4, .32, q0 + .14, q0 + .10, q0 + .07, q0 + .045, q0 + .025, q0 + .01, q0 + .003]; put = lambda q, s: np.array(at(q, 1.5*math.pi + s*gap(q))) + (0, -.004, 0); rim = np.array([put(q, 1) for q in ed] + [put(q0, 0)] + [put(q, -1) for q in ed[::-1]]); r2 = rim[[0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26]]
        self.light['rim'] = self.take(tube('rim', r2, .0095, self.cloth, 5, cap=False)); self.bake_in(tube('rim', rim, .0095, self.cloth, 10), 'head')
    def take(self, o): bpy.context.view_layer.update(); v = [q.co[:] for q in o.data.vertices]; f = [list(q.vertices) for q in o.data.polygons]; bpy.data.objects.remove(o); return v, f
    def face(self, ze):
        c = self.c; self.surface('body', lambda p: 1.44 < p[2] < ze - .012 and abs(p[0]) < .11, .0075, self.gear, 'mask', 3); self.surface('body', lambda p: p[2] > ze - .03 and abs(p[0]) < .11 and p[1] < c[1] + .02, .004, self.under, 'cap', 2)
        rows, fr = [], []; z0 = ze + .002
        for q in np.linspace(-1, 1, 11): # one wide lens
            row = []
            for a in np.linspace(-1.02, 1.02, 25): e = abs(a/1.02); hgt = .031*(1 - .42*e**4) - .010*math.exp(-(a/.13)**2)*(q < 0); row.append((c[0] + .096*math.sin(a), c[1] + .012 - .123*math.cos(a) - .012*(1 - q*q)*(1 - e**4), z0 + q*hgt - .006*e**2))
            rows.append(row)
        P = np.array(rows); r, m = P.shape[:2]; f = [(i*m + j, i*m + j + 1, (i+1)*m + j + 1, (i+1)*m + j) for i in range(r-1) for j in range(m-1)]; self.add('lens', P.reshape(-1, 3), f, self.lens, 'head', solid=.004); L = P[::5, ::3]; n_ = L.shape[1]; self.light['lens'] = (L.reshape(-1, 3), [(i*n_ + j, i*n_ + j + 1, (i+1)*n_ + j + 1, (i+1)*n_ + j) for i in range(2) for j in range(n_ - 1)])
        rim = np.concatenate([P[0], P[1:-1, -1], P[-1][::-1], P[1:-1, 0][::-1], P[0][:1]]); rim[:, 1] -= .002; r2 = np.concatenate([P[0][::3], P[2:-1:3, -1], P[-1][::-3], P[2:-1:3, 0][::-1], P[0][:1]]); r2[:, 1] -= .002; self.light['frame'] = self.take(tube('frame', r2, .0075, self.shell, 5, cap=False)); self.bake_in(tube('frame', rim, .0075, self.shell, 8, cap=False), 'head')
        for s in (1, -1): self.bake_in(tube('band', [(c[0] + s*.099*math.sin(a), c[1] + .010 - .118*math.cos(a), z0 - .004 + .006*(a - 1)) for a in np.linspace(1.0, 2.0, 8)], .010, self.gear, 8), 'head')
    def scarf(self):
        h = self.h; nk = h.head['neck01']
        for r, z, rr, rz, dip, tilt, ph in ((.124, .020, .030, .046, .050, .012, .4), (.116, .062, .026, .036, .022, -.016, 2.1), (.132, -.016, .024, .032, .085, -.010, 4.)):
            rows = []
            for a in np.linspace(0, 2*math.pi, 56, endpoint=False):
                fr, bk = max(0, -math.sin(a)), max(0, math.sin(a)); k = r*(1 + .035*math.sin(3*a + ph)); c = np.array([math.cos(a)*k*1.08, nk[1] + .002 + math.sin(a)*k*.98 - .014*fr, nk[2] + .006 + z - dip*fr**1.6 + .012*bk + tilt*math.cos(a)]); o = np.array([math.cos(a), math.sin(a), 0]); g = 1 + .14*math.sin(4*a + ph) + .08*math.sin(9*a + 2*ph); row = []
                for t in np.linspace(0, 2*math.pi, 20, endpoint=False): q = g*(1 + .15*math.sin(3*t + 5*a + ph) + .07*math.sin(5*t - 7*a)); row.append(c + o*(rr*q*math.cos(t)) + np.array([0, 0, 1])*(rz*q*math.sin(t)))
                rows.append(row)
            n, m = len(rows), 20; v = np.array(rows).reshape(-1, 3); f = [(i*m + j, i*m + (j + 1) % m, ((i + 1) % n)*m + (j + 1) % m, ((i + 1) % n)*m + j) for i in range(n) for j in range(m)]; self.add('scarf', v, [q[::-1] for q in f], self.accent, 'spine01')
        self.bake_in(ball('scarf', .034, (.058, nk[1] + .148, nk[2] + .022), self.accent, (1.2, .8, .9), n=16), 'chest'); self.tie = np.array([.058, nk[1] + .172, nk[2] + .018]) # here the long end is tied on
    def plates(self): # one guard on the left shoulder
        h = self.h; u0 = h.head['upperarm01.L']; a0 = h.head['lowerarm01.L']; ax = unit(a0 - u0); side = unit(np.cross(ax, (0, 1, 0))); side = side if side[2] > 0 else -side; rows = []
        for t in np.linspace(-.02, .135, 8): row = []; e = 1 - .55*abs((t - .055)/.08)**3; [row.append(u0 + ax*t + (side*math.cos(a) + np.array([0, 1, 0])*math.sin(a))*(.082 + .010*(1 - abs(a)/1.25)) + side*.004) for a in np.linspace(-1.2*max(.45, e), 1.2*max(.45, e), 13)]; rows.append(row)
        P = np.array(rows); r, m = P.shape[:2]; f = [(i*m + j, i*m + j + 1, (i+1)*m + j + 1, (i+1)*m + j) for i in range(r-1) for j in range(m-1)]; v = P.reshape(-1, 3); q = np.cross(v[1] - v[0], v[m] - v[0]) @ (v[m*4 + 6] - (u0 + ax*.05)); f = f if q > 0 else [g[::-1] for g in f]; self.add('plate', v, f, self.shell, 'upperarm01.L', solid=.009)

SKIP = ('box', 'band', 'strapfoot'); FLAT = ('hood', 'jacket', 'lens', 'belt', 'strap', 'chestband', 'cuffs', 'plate'); HEAD = ('hood', 'rim', 'lens', 'frame', 'mask', 'cap', 'scarf')
WITH = dict(boots=('strapfoot',), belt=('box',), chestband=('box',), pouch=('box',)) # small things without points of their own are painted on these
def low(c, tris): # one light mesh from all pieces; o.runs says which faces belong to which piece
    V, F, U, runs, out = [], [], [], [], []; share = dict(scarf=1.1, pouch=.5, sole=.6, boots=.55, gloves=1.0, roll=.5, mask=2.6, cap=.7)
    for i, (o, v0, w) in enumerate(c.parts): # every piece gets its share of the triangles
        nm = o.name.split('.')[0]
        if nm in SKIP or (nm == 'roll' and o.data.materials[0] == c.gear): continue
        if nm in c.light: v, f = c.light[nm]; out.append((i, nm, [tuple(p) for p in v], [list(q) for q in f], 0)); continue
        keep = [(m.name, m.show_viewport) for m in o.modifiers]
        for m in o.modifiers: m.show_viewport = m.type != 'SUBSURF' and not (m.type == 'SOLIDIFY' and nm in FLAT)
        bpy.context.view_layer.update(); d = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); v = [q.co[:] for q in d.vertices]; f = [list(q.vertices) for q in d.polygons]
        for m, s in keep: o.modifiers[m].show_viewport = s
        va = np.array(v); size = sum(np.linalg.norm(np.cross(va[q[1]] - va[q[0]], va[q[2]] - va[q[0]]))/2*(1 if len(q) == 3 else 2) for q in f if len(q) < 5) + 1e-4; out.append((i, nm, v, f, size*share.get(nm, 1.)))
    total = sum(q[4] for q in out)
    for i, nm, v, f, s in out:
        o = mesh('bit', v, f); full = sum(len(q) - 2 for q in f); m = o.modifiers.new('t', 'TRIANGULATE')
        if s: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, max(14, tris*s/total)/full)
        bpy.context.view_layer.update(); d = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); n = len(V); p = np.array([q.co[:] for q in d.vertices]); V += [tuple(q) for q in p]; k = 1.75 if nm in HEAD[:-1] else 1.25 if nm == 'scarf' else 1.; U += [tuple(q) for q in (p - p.mean(0))*k + p.mean(0)]; runs.append((i, nm, len(F), len(F) + len(d.polygons))); F += [[n + q for q in g.vertices] for g in d.polygons]; bpy.data.objects.remove(o)
    o = mesh('low', U, F, plain('bake', (.5, .5, .5))); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.005, area_weight=.4); bpy.ops.object.mode_set(mode='OBJECT') # the head gets more room on the picture
    o.data.vertices.foreach_set('co', np.array(V, np.float32).ravel()); o.data.update(); print('triangles', len(F)); return o, runs
def bake(c, o, runs, name, size=1024):
    s = bpy.context.scene; n = o.data.materials[0].node_tree; tex = n.nodes.new('ShaderNodeTexImage'); n.nodes.active = tex; b = s.render.bake; b.use_selected_to_active = True; b.cage_extrusion = .022; b.max_ray_distance = .06; b.margin = 0; b.use_clear = True; o.hide_render = True; uv = np.zeros(len(o.data.loops)*2, np.float32); o.data.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); P = np.array([v.co[:] for v in o.data.vertices]); bits = []
    for i, nm, a, z in runs: # every piece as a thing of its own, so that it takes nothing from its neighbours
        f = [list(o.data.polygons[k].vertices) for k in range(a, z)]; ids = sorted({q for g in f for q in g}); at = {q: k for k, q in enumerate(ids)}; m = mesh('one', P[ids], [[at[q] for q in g] for g in f], o.data.materials[0]); l = m.data.uv_layers.new(name='uv'); st = o.data.polygons[a].loop_start; l.data.foreach_set('uv', uv[st:st + len(m.data.loops)].ravel()); m.hide_render = True; bits.append((i, nm, m))
    def spread(a, on, n=20): # the colours run a little over the edge of every piece
        a, on = a.copy(), on.copy()
        for _ in range(n):
            for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)): m = np.roll(on, d, ax) & ~on; a[m] = np.roll(a, d, ax)[m]; on |= m
        a[~on] = a[on].mean(0); return a
    cover = {}
    def go(kind, nm, prep=None, **k):
        img = bpy.data.images.new(nm, size, size, alpha=True, float_buffer=True, is_data=True); tex.image = img; prep and prep(); s.cycles.samples = 48 if kind == 'AO' else 4; full = np.zeros((size, size, 4), np.float32); px = np.zeros(size*size*4, np.float32)
        for i, pn, m in bits:
            bpy.ops.object.select_all(action='DESELECT'); c.parts[i][0].select_set(True); [q.select_set(True) for q, *_ in c.parts if q.name.split('.')[0] in WITH.get(pn, ())]; m.hide_render = False; m.select_set(True); bpy.context.view_layer.objects.active = m; bpy.ops.object.bake(type=kind, **k); m.hide_render = True
            img.pixels.foreach_get(px); q = px.reshape(size, size, 4); on = cover.setdefault(i, q[..., 3] > .5); full[on] = q[on]; full[on, 3] = 1 # only the colours say which points were met
        on = full[..., 3] > .5; a = spread(full[..., :3], on)[::-1]
        if kind == 'DIFFUSE': a = np.where(a < .0031308, a*12.92, 1.055*np.maximum(a, 1e-6)**(1/2.4) - .055)
        from PIL import Image; Image.fromarray((np.clip(a, 0, 1)*255 + .5).astype(np.uint8)).save(OUT + nm + '.png'); print('baked', nm, f'{on.mean():.2f} of the picture', flush=True)
    go('DIFFUSE', name + '-c', pass_filter={'COLOR'}); go('NORMAL', name + '-n'); s.world.light_settings.distance = .22; go('AO', name + '-o')
    def flat(): # which part takes the colour of the team, which one the colour of the person, which one shines
        for q, *_ in c.parts: m = q.data.materials[0]; nm = q.name.split('.')[0]; k = (1., 0, 0) if m == c.accent else (0, 1., 0) if m in (c.cloth, c.quilt) else (0, .62, 0) if m == c.under else (0, 0, 1.) if nm == 'lens' else (0, 0, 0); q.data.materials[0] = glow('m', k, 1.)
    go('EMIT', name + '-m', flat); [bpy.data.objects.remove(m) for *_, m in bits]
def pack(c, meshes, name):
    h = c.h; HV = np.concatenate([v for _, v, _ in c.parts]); G = np.array([BONES.index(group(b)) for b in h.order]); HW = []
    for _, v, w in c.parts: k = np.zeros((len(v), 16), np.float32); np.add.at(k.T, G, w.T); HW.append(k)
    HW = np.concatenate(HW); from mathutils.kdtree import KDTree; t = KDTree(len(HV)); [t.insert(p, i) for i, p in enumerate(HV)]; t.balance(); to = lambda p: (p[0], p[2], -p[1]); lods, blob = [], b''
    for o in meshes:
        me = o.data; me.calc_loop_triangles(); uv = me.uv_layers[0].data; nm = [n.vector[:] for n in me.corner_normals]; verts, seen, idx = [], {}, []
        for tri in me.loop_triangles:
            for l in tri.loops:
                vi = me.loops[l].vertex_index; key = (vi, tuple(round(q, 5) for q in uv[l].uv), tuple(round(q, 1) for q in nm[l]))
                if key not in seen: seen[key] = len(verts); verts.append((me.vertices[vi].co[:], nm[l], uv[l].uv[:]))
                idx.append(seen[key])
        pos = np.array([to(v[0]) for v in verts], np.float32); nor = np.array([to(v[1]) for v in verts], np.float32); uvs = np.array([v[2] for v in verts], np.float32); w = np.zeros((len(verts), 16), np.float32)
        for i, v in enumerate(verts):
            for _, k, d in t.find_n(v[0], 5): w[i] += HW[k]/(d + 1e-4)
        si = np.argsort(-w, 1)[:, :4]; sw = np.take_along_axis(w, si, 1); sw /= sw.sum(1, keepdims=True); q = np.round(sw*255).astype(int); q[:, 0] += 255 - q.sum(1)
        b = (np.clip(pos/3*32767, -32767, 32767)).astype('<i2').tobytes() + (np.clip(uvs*65535, 0, 65535)).astype('<u2').tobytes() + np.array(idx, '<u2').tobytes() + (np.clip(nor*127, -127, 127)).astype('i1').tobytes() + si.astype('u1').tobytes() + q.astype('u1').tobytes(); b += b'\0'*(-len(b) % 4); lods.append(dict(v=len(verts), i=len(idx), at=len(blob))); blob += b; print('points', len(verts), 'triangles', len(idx)//3)
    J = {'hips': 'root', 'spine': 'spine03', 'chest': 'spine02', 'head': 'neck01'}; J.update({a + s: b + '.' + s for s in 'LR' for a, b in (('uarm', 'upperarm01'), ('larm', 'lowerarm01'), ('hand', 'wrist'), ('uleg', 'upperleg01'), ('lleg', 'lowerleg01'), ('foot', 'foot'))}); r = lambda p: [round(float(q), 4) for q in to(p)]
    grip = {s: dict(at=r(w + fd*.082 + pn*.034), f=r(fd), u=r(across), p=r(pn)) for s, (w, fd, pn, across, kn) in c.palm.items()}
    head = dict(lods=lods, bones=BONES, parent=PARENT, at=[r(h.head[J[b]]) for b in BONES], grip=grip, tie=r(c.tie)); j = json.dumps(head, separators=(',', ':')).encode(); j += b' '*(-len(j) % 4); open(OUT + name + '.bin', 'wb').write(struct.pack('<I', len(j)) + j + blob); print(name + '.bin', len(j) + len(blob))
def lighter(o, tris): # the same surface with fewer triangles, for people far away
    q = o.copy(); q.data = o.data.copy(); link(q); m = q.modifiers.new('d', 'DECIMATE'); m.ratio = tris/len(o.data.polygons); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = q; q.select_set(True); bpy.ops.object.modifier_apply(modifier='d'); return q

if __name__ == '__main__':
    fresh(samples=48); what = sys.argv[1]; c = Runner(sys.argv[2] if len(sys.argv) > 2 else 'male')
    if what == 'bake': o, runs = low(c, int(os.environ.get('TRIS', '4600'))); bake(c, o, runs, 'runner'); o.hide_render = False; far = lighter(o, 1500); pack(c, [o, far], 'runner'); bpy.ops.wm.save_as_mainfile(filepath=OUT + 'runner.blend')
    if what == 'still':
        world((.30, .27, .30), 1.); m = c.accent.node_tree; b = m.nodes['Principled BSDF']; [m.links.remove(l) for l in list(b.inputs['Base Color'].links)]; b.inputs['Base Color'].default_value = (.02, .55, .80, 1); m = c.cloth.node_tree; b = m.nodes['Principled BSDF']; q = b.inputs['Base Color'].links[0].from_socket; x = m.nodes.new('ShaderNodeMixRGB'); x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[2].default_value = (.16, .17, .21, 1); m.links.new(q, x.inputs[1]); m.links.new(x.outputs[0], b.inputs['Base Color'])
        for o_ in (c.under, c.quilt): m = o_.node_tree; b = m.nodes['Principled BSDF']; q = b.inputs['Base Color'].links[0].from_socket; x = m.nodes.new('ShaderNodeMixRGB'); x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[2].default_value = (.16, .17, .21, 1); m.links.new(q, x.inputs[1]); m.links.new(x.outputs[0], b.inputs['Base Color'])
        light('AREA', (-2.4, -2.0, 2.6), 170, (1, .78, .5), .8, look=(0, 0, 1)); light('AREA', (2.4, 1.4, 2.4), 150, (.55, .75, 1), 1, look=(0, 0, 1.1)); light('AREA', (-1.8, 2.2, 2.2), 90, (1, .7, .4), 1, look=(0, 0, 1.1)); print('parts', len(c.parts))
        for n, a, d, z, l in (('front', -.5, 5, .93, 85), ('back', 2.65, 5, .93, 85), ('head', -.45, 2.2, 1.55, 90)): camera((d*math.sin(a), -d*math.cos(a), z + .35), (0, 0, z), 560, 920, lens=l); shoot(OUT + f'runner-{n}.png')
        w = c.palm['R'][0]; camera((w[0] - .35, w[1] - .55, w[2] + .1), (w[0], w[1], w[2] - .06), 560, 920, lens=75); shoot(OUT + 'runner-hand.png')
