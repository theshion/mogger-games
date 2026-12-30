"""The two kinds of people of Act Natural: a hider in a green suit with marks for the camera, and one of the night crew. Modelled with numpy on the CC0 figure of MakeHuman, baked down for the phones.
MH=folder of the figure (see ../hollow/human.py)  OUT=folder  python people.py suit|crew still|bake"""
import os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '../respawn'), os.path.join(H, '../hollow')]
import runner as R; from runner import *
OUT = os.environ.get('OUT', H + '/../out/act/') + '/'; R.OUT = OUT; FONTS = os.environ.get('FONTS', '')
R.FLAT += ('coat', 'collar', 'bill', 'pad', 'dome', 'cuff'); R.HEAD = ('face', 'dome', 'bill', 'lens', 'frame', 'mask', 'skin', 'cups', 'neck'); R.SKIP += ('tag', 'stitch'); R.WITH.update(coat=('tag',), suit=('tag',), dome=('tag',))
SMALL = dict(scarf=1.1, pouch=.55, sole=.6, boots=.6, gloves=1.15, roll=.7, mask=2.2, skin=.8, face=2.6, dome=1.6, bill=1.4, suit=1.1, coat=1.05, trousers=.95, pad=.8, cups=1., neck=1.2)
class Person(Runner):
    def start(self, who='male'):
        self.h = Human(who); self.parts = []; self.light = {}; h = self.h; self.curl(); hd = h.v[h.ids('body')]; hd = hd[hd[:, 2] > 1.5]; self.c = (hd.max(0) + hd.min(0))/2; self.top = hd[:, 2].max(); self.ze = h.head['eye.L'][2]
        self.gear = fabric('gear', (.032, .033, .038), .62, .35, 900, .05); self.accent = fabric('accent', (.86, .86, .86), .85, .7, 600, .02); self.shell = plain('shell', (.060, .062, .070), .42); self.steel = plain('steel', (.46, .46, .47), .3, 1.); self.lens = plain('lens', (.02, .02, .025), .06, 0., Coat_Weight=1.); self.sole = plain('sole', (.86, .85, .82), .6)
        rubber = N('rubber').set(Base_Color=(.040, .041, .046), Roughness=.6); self.rubber = rubber.bump(rubber.noise(rubber.co(), 90, 3), .25, .004).m
        a0, a1 = h.head['lowerarm01.L'], h.head['wrist.L']; self.a0, self.ax, self.la = a0, unit(a1 - a0), np.linalg.norm(a1 - a0); self.along = lambda p: float((np.array([abs(p[0]), p[1], p[2]]) - self.a0) @ self.ax)/self.la; self.arm = lambda p: abs(p[0]) > .28 and p[2] > .7; self.tie = np.array([0, .1, 1.4])
    def torso(self): # what straps and bags lie on
        v, f, n = [], [], 0
        for o, q, w in self.parts:
            if o.name.startswith(('suit', 'coat', 'trousers')):
                for p in o.data.polygons:
                    c = np.mean([q[i] for i in p.vertices], 0)
                    if abs(c[0]) < (.30 if c[2] > 1.36 else .205) and c[2] > .84: f.append([n + i for i in p.vertices])
                v += [tuple(p) for p in q]; n += len(q)
        self.tree = BVHTree.FromPolygons(v, f)
    def band(self, bone, end, t, half, r, mat, name='pad', n=28): # a ring around an arm or a leg
        h = self.h; a, b = h.head[bone], h.head[end]; ax = unit(b - a); c = a + (b - a)*t; ids = h.ids('helper-tights'); ids = ids[h.bone_of(*[bone[:8]], *([end[:8]] if t > .8 else []))[ids] > .35]; v = h.v[ids]; v = v[v[:, 0]*c[0] > 0]; near_ = v[(abs((v - c) @ ax) < .03) & (np.linalg.norm(v - c, axis=1) < .16)]; c = near_.mean(0) if len(near_) else c; c = c - ax*((c - a - (b - a)*t) @ ax); u = unit(np.cross(ax, (0, 1, .2))); w = np.cross(ax, u); rows = [[], []]
        for i in range(n):
            q = 2*math.pi*i/n; d = u*math.cos(q) + w*math.sin(q); s = near_ - c; m = s @ d; side = np.linalg.norm(s - np.outer(m, d) - np.outer(s @ ax, ax), axis=1); k = m[(m > 0) & (side < .022)]; g = (np.percentile(k, 80) if len(k) else .05) + r; [rows[j].append(c + d*g + ax*half*e) for j, e in enumerate((-1, 1))]
        P = np.array(rows); P = np.stack([(np.roll(q, 1, 0) + q*2 + np.roll(q, -1, 0))/4 for q in P]); f = [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)]; v = P.reshape(-1, 3); nm = np.cross(v[f[0][1]] - v[f[0][0]], v[f[0][3]] - v[f[0][0]]); f = [q[::-1] for q in f] if nm @ (v[0] - c) < 0 else f; return self.add(name, v, f, mat, self.near(v), solid=.010)
    def plate(self, bone, end, t, front, wide, high, push, mat, name='pad'): # a curved plate on an arm or a leg: for knees and elbows
        h = self.h; a, b = h.head[bone], h.head[end]; ax = unit(b - a); c = a + (b - a)*t; fr = unit(np.array(front, float) - ax*(np.array(front, float) @ ax)); sd = np.cross(ax, fr); rows = []
        for i in np.linspace(-1, 1, 7): rows.append([c + ax*i*high + (fr*math.cos(q) + sd*math.sin(q))*(push + .012*(1 - i*i)) for q in np.linspace(-wide, wide, 9)*(1 - .22*abs(i)**3)])
        P = np.array(rows); r, m = P.shape[:2]; f = [(i*m + j, i*m + j + 1, (i+1)*m + j + 1, (i+1)*m + j) for i in range(r-1) for j in range(m-1)]; v = P.reshape(-1, 3); q = np.cross(v[1] - v[0], v[m] - v[0]) @ (v[3*m + 4] - c); f = f if q > 0 else [g[::-1] for g in f]; return self.add(name, v, f, mat, bone, solid=.012)
    def goggles(self, r=.123, hg=.031, wide=1.02, z=.002, drop=.0): # one wide lens in its frame
        c, ze = self.c, self.ze; rows = []; z0 = ze + z
        for q in np.linspace(-1, 1, 11):
            row = []
            for a in np.linspace(-wide, wide, 25): e = abs(a/wide); h_ = hg*(1 - .42*e**4) - .010*math.exp(-(a/.13)**2)*(q < 0); row.append((c[0] + (r - .027)*math.sin(a), c[1] + .012 - r*math.cos(a) - .012*(1 - q*q)*(1 - e**4), z0 + q*h_ - .006*e**2 - drop*e))
            rows.append(row)
        P = np.array(rows); n, m = P.shape[:2]; f = [(i*m + j, i*m + j + 1, (i+1)*m + j + 1, (i+1)*m + j) for i in range(n-1) for j in range(m-1)]; self.add('lens', P.reshape(-1, 3), f, self.lens, 'head', solid=.004); L_ = P[::5, ::3]; k = L_.shape[1]; self.light['lens'] = (L_.reshape(-1, 3), [(i*k + j, i*k + j + 1, (i+1)*k + j + 1, (i+1)*k + j) for i in range(2) for j in range(k - 1)])
        rim = np.concatenate([P[0], P[1:-1, -1], P[-1][::-1], P[1:-1, 0][::-1], P[0][:1]]); rim[:, 1] -= .002; r2 = np.concatenate([P[0][::3], P[2:-1:3, -1], P[-1][::-3], P[2:-1:3, 0][::-1], P[0][:1]]); r2[:, 1] -= .002; self.light['frame'] = self.take(tube('frame', r2, .0075, self.shell, 5, cap=False)); self.bake_in(tube('frame', rim, .0075, self.shell, 8, cap=False), 'head')
    def skull(self, mat, name, push, z0, blur=5, n=44, m=26, keep=None): # the head as one smooth shape: no ears, no lips. Its surface is found by rays from the middle
        h = self.h; f = [q for q in h.groups['body'] if h.v[q].mean(0)[2] > 1.40 and abs(h.v[q].mean(0)[0]) < .14]; t = BVHTree.FromPolygons([tuple(p) for p in h.v], f); c = np.array([self.c[0], self.c[1] + .008, self.ze + .012]); A_ = np.linspace(0, 2*math.pi, n, endpoint=False); lo = math.atan2(z0 - c[2], .085); B_ = np.linspace(math.pi/2, lo, m); r = np.zeros((m, n))
        for i, b in enumerate(B_):
            for j, a in enumerate(A_): d = Vector((math.cos(b)*math.cos(a), math.cos(b)*math.sin(a), math.sin(b))); q = t.ray_cast(Vector(c) + d*.5, -d, .5); r[i, j] = (Vector(q[0]) - Vector(c)).length if q[0] else .1
        ears = np.exp(-((np.cos(A_)**2 - 1)/.12)**2)[None]*np.exp(-(B_/.42)**2)[:, None]; r = np.minimum(r, .083*(1 + .25*abs(np.sin(B_))[:, None])*1.0*ears + r*(1 - ears) + .004) # the ears lie flat
        for _ in range(blur): r = (np.roll(r, 1, 1) + 2*r + np.roll(r, -1, 1))/4; e = np.pad(r, ((1, 1), (0, 0)), 'edge'); r = (e[:-2] + 2*e[1:-1] + e[2:])/4
        r[0] = r[0].mean(); r += push; P = np.array([[c + np.array([math.cos(b)*math.cos(a), math.cos(b)*math.sin(a), math.sin(b)])*r[i, j] for j, a in enumerate(A_)] for i, b in enumerate(B_)]); v = P.reshape(-1, 3); f = [(i*n + j, (i + 1)*n + j, (i + 1)*n + (j + 1) % n, i*n + (j + 1) % n) for i in range(m - 1) for j in range(n)]; f = f if keep is None else [q for q in f if keep(v[list(q)].mean(0))]; use = np.unique(np.array(f)); no = np.full(len(v), -1); no[use] = np.arange(len(use)); v = v[use]; f = no[np.array(f)].tolist(); w = np.zeros((len(v), len(h.order)), np.float32); k = np.clip((self.ze - .13 - v[:, 2])/.05, 0, 1); w[:, h.order.index('head')] = 1 - k; w[:, h.order.index('spine01')] = k; self.head_ = self.head_ if keep and hasattr(self, 'head_') else BVHTree.FromPolygons([tuple(q) for q in v], f); return self.add(name, v, f, mat, w, sub=1)
    def on_head(self, a, z, push): c = Vector((self.c[0], self.c[1] + .008, z)); d = Vector((math.sin(a), -math.cos(a), 0)); q = self.head_.ray_cast(c + d*.5, -d, .5); return np.array(q[0] if q[0] else c + d*.1) + np.array(d)*push
    def ring_(self, z, k): # the outline of the neck at a height
        v = self.h.v[self.h.ids('body')]; b = v[(abs(v[:, 2] - z) < .012) & (abs(v[:, 0]) < .072) & (abs(v[:, 1] - self.h.head['neck01'][1]) < .10)]; c = (b.max(0) + b.min(0))/2; r = (b.max(0) - b.min(0))/2 + k; return c, r
class Suit(Person):
    def __init__(self):
        self.start(); h = self.h; self.cloth = self.under = self.quilt = fabric('cloth', (.72, .72, .72), .82, .8, 800, .0); arm, along = self.arm, self.along
        def loose(v): z, x = v[:, 2], np.abs(v[:, 0]); return .013 + .010*np.exp(-((z - .47)/.09)**2)*(x < .3) + .010*np.exp(-((z - .17)/.05)**2) + .010*np.exp(-((z - .93)/.07)**2)*(x < .26) + .008*np.exp(-((x - .42)/.06)**2)*(z > .9)
        self.surface('helper-tights', lambda p: p[2] > .075, loose, self.cloth, 'suit', 4); self.surface('body', lambda p: abs(p[0]) > .44 and .6 < p[2] < 1.25, .0065, self.cloth, 'gloves', 2); self.skull(self.cloth, 'face', .012, 1.415)
        self.shoes(); self.torso()
        for z, k, rr, dz in ((.030, .024, .017, .018), (.056, .017, .013, .022)): c, r = self.ring_(h.head['neck01'][2] + z, k); self.bake_in(tube('neck', [(c[0] + r[0]*math.cos(a)*1.05, c[1] + r[1]*math.sin(a)*1.08 - .004*max(0, -math.sin(a)), c[2] - dz*1.5*max(0, -math.sin(a)) + dz*.7*max(0, math.sin(a))) for a in np.linspace(0, 2*math.pi, 33)], rr, self.gear, 10, cap=False), 'chest')
        self.goggles(.126, .029, 1.02, .004); self.bake_in(tube('cups', [tuple(self.on_head(a, self.ze + .004 + .012*(1 - math.cos(a))/2, .003)) for a in np.linspace(1.10, 2*math.pi - 1.10, 26)], .0105, self.gear, 6), 'head')
        c = np.array([0, h.head['spine03'][1] - .01, 1.0]); self.strap((0, c[1], .985), (0, .04, 1), .019, .010, self.gear, 'belt'); [self.strap((sx*.112, c[1], 1.24), (1, 0, sx*.10), .015, .010, self.gear, 'strap', -2.62, 2.62, 56) for sx in (-1, 1)]; self.strap((0, c[1], 1.245), (0, .06, 1), .015, .011, self.gear, 'chestband')
        self.piece('pouch', (.17, .050, .21), (0, c[1], 1.235), (0, 1, 0), .010, self.shell, 'chest', .022); self.piece('pouch', (.11, .022, .11), (0, c[1], 1.235), (0, 1, 0), .058, self.gear, 'chest', .010); p = self.lay((.055, c[1], 1.33), (0, 1, 0), .036); self.bake_in(tube('roll', [(p[0], p[1], p[2]), (p[0] + .004, p[1] + .004, p[2] + .13)], .0065, self.shell, 6), 'chest'); self.piece('pouch', (.072, .030, .050), (.0, c[1], 1.245), (0, -1, 0), .012, self.shell, 'chest', .008); self.piece('pouch', (.085, .036, .10), (.03, c[1], .955), (1, -.25, 0), .008, self.gear, 'hips')
        for s in 'LR': self.plate('lowerleg01.' + s, 'foot.' + s, .02, (0, -1, .1), 1.05, .075, .076, self.shell); self.plate('lowerarm01.' + s, 'wrist.' + s, .02, (0, 1, -.1), 1.0, .058, .054, self.shell); self.band('upperarm01.' + s, 'lowerarm01.' + s, .50, .022, .018, self.accent); self.band('upperleg01.' + s, 'lowerleg01.' + s, .42, .026, .016, self.gear); self.band('lowerarm01.' + s, 'wrist.' + s, .93, .017, .012, self.gear); self.band('lowerleg01.' + s, 'foot.' + s, .86, .020, .020, self.accent)
    def marks(self): # white crosses and dots that a camera can follow
        h = self.h; b = lambda n: h.head[n]; m = lambda n, e, t: b(n) + (b(e) - b(n))*t; o = []; cy = b('spine03')[1]
        for x, z in ((-.11, 1.37), (.11, 1.37), (0, 1.12), (-.12, 1.10), (.12, 1.10), (-.085, .90), (.085, .90)): o.append(((x, cy, z), (0, -1, 0), 'x'))
        for x, z in ((-.13, 1.40), (.13, 1.40), (0, 1.08), (-.12, 1.02), (.12, 1.02), (-.09, .86), (.09, .86)): o.append(((x, cy, z), (0, 1, 0), 'x'))
        for s, sx in (('L', 1 if b('foot.L')[0] > 0 else -1), ('R', -1 if b('foot.L')[0] > 0 else 1)):
            for d in ((sx, 0, .3), (0, -1, 0), (0, 1, 0)): o += [(m('upperarm01.' + s, 'lowerarm01.' + s, .22), d, 'x'), (m('upperarm01.' + s, 'lowerarm01.' + s, .78), d, 'o'), (m('lowerarm01.' + s, 'wrist.' + s, .55), d, 'x'), (m('upperleg01.' + s, 'lowerleg01.' + s, .22), d, 'x'), (m('upperleg01.' + s, 'lowerleg01.' + s, .68), d, 'o'), (m('lowerleg01.' + s, 'foot.' + s, .42), d, 'x')]
            o.append((b('upperarm01.' + s) + np.array([0, 0, .0]), (0, 0, 1), 'x')); o.append((m('wrist.' + s, 'finger3-2.' + s, .55), (sx*.2, 0, 1), 'o'))
        c = self.c; o += [((c[0], c[1], self.top - .055), (0, -.75, .66), 'x'), ((c[0], c[1], self.ze + .04), (0, 1, 0), 'x'), ((c[0], c[1], self.ze - .055), (0, -1, 0), 'o'), ((c[0], c[1], self.ze + .02), (1, 0, .25), 'o'), ((c[0], c[1], self.ze + .02), (-1, 0, .25), 'o')]; return o
class Crew(Person):
    def __init__(self):
        self.start(); h = self.h; arm, along = self.arm, self.along; self.cloth = self.quilt = fabric('cloth', (.62, .62, .62), .72, 1.0, 900, .04); self.under = fabric('under', (.42, .42, .42), .92, .7, 700, .06); skin = plain('skin', (.40, .25, .17), .55); self.skin_ = skin
        def wide(v): z = v[:, 2]; return .022 + .024*np.exp(-((z - .70)/.13)**2) + .026*np.exp(-((z - .46)/.10)**2) + .030*np.exp(-((z - .22)/.06)**2)
        self.surface('helper-tights', lambda p: .13 < p[2] < 1.04 and abs(p[0]) < .34, wide, self.under, 'trousers', 3); self.shoes()
        def loose(v): z, x = v[:, 2], np.abs(v[:, 0]); return .030 + .022*np.exp(-((z - 1.02)/.06)**2)*(x < .28) + .016*np.clip((x - .30)/.10, 0, 1) - .008*np.exp(-((x - .20)/.05)**2)*(z > 1.3)
        self.surface('helper-tights', lambda p: p[2] > .925 and not (arm(p) and along(p) > .90), loose, self.cloth, 'coat', 4, solid=.012); self.surface('body', lambda p: abs(p[0]) > .44 and .6 < p[2] < 1.25, .0055, self.gear, 'gloves', 1); self.torso(); cy = h.head['spine03'][1] - .01
        for s in 'LR': self.band('lowerarm01.' + s, 'wrist.' + s, .90, .026, .022, self.gear, 'cuff')
        self.strap((0, cy, .945), (0, .02, 1), .030, .006, self.gear, 'belt') # the ribbed hem of the jacket, a bib with the pass, a radio at the shoulder
        for z, k, rr, dz in ((.030, .034, .020, .020), (.058, .026, .015, .026)): c, r = self.ring_(h.head['neck01'][2] + z, k); self.bake_in(tube('collar', [(c[0] + r[0]*math.cos(a)*1.05, c[1] + r[1]*math.sin(a)*1.08 - .006*max(0, -math.sin(a)), c[2] - dz*1.6*max(0, -math.sin(a)) + dz*.7*max(0, math.sin(a))) for a in np.linspace(0, 2*math.pi, 33)], rr, self.cloth, 10, cap=False), 'chest')
        ze, c = self.ze, self.c; self.skull(self.gear, 'mask', .010, 1.43, keep=lambda p: p[2] < ze - .010 - .035*max(0, (p[1] - c[1])/.1)); self.surface('body', lambda p: ze - .035 < p[2] < ze + .09 and abs(p[0]) < .11 and p[1] < c[1] + .02, .002, skin, 'skin', 1); hair = fabric('hair', (.045, .032, .026), .8, .6, 260, .0); self.skull(hair, 'mask', .006, 1.43, 3, keep=lambda p: p[1] > c[1] - .012 and ze - .055 < p[2])
        self.goggles(.122, .023, .98, .001); q = c; [self.bake_in(tube('band', [(q[0] + s*(.095 + .004*t), q[1] - .058 + .115*t, ze + .004 + .002*t) for t in np.linspace(0, 1, 5)], .0045, self.shell, 6), 'head') for s in (1, -1)]
        self.skull(self.accent, 'dome', .017, 1.43, 6, 48, 34, keep=lambda p: p[2] > ze + .050 - .040*np.clip((p[1] - c[1] + .10)/.2, 0, 1)); rows = [] # a cap with a bent peak
        z0 = ze + .050
        for t in np.linspace(0, 1, 6): rows.append([(q[0] + (.094 + .010*math.sin(t*math.pi))*math.sin(a)*(1 - .10*t), q[1] + .004 - (.112 + .078*t*math.cos(a*.92)**.8)*math.cos(a*.98), z0 - .010*t - .030*math.sin(a)**2*(.35 + .65*t) + .006*math.sin(t*math.pi)) for a in np.linspace(-1.18, 1.18, 17)])
        P = np.array(rows); n, m = P.shape[:2]; f = [(i*m + j, i*m + j + 1, (i+1)*m + j + 1, (i+1)*m + j) for i in range(n-1) for j in range(m-1)]; v = P.reshape(-1, 3); nm = np.cross(v[f[0][1]] - v[f[0][0]], v[f[0][3]] - v[f[0][0]]); f = f if nm[2] > 0 else [g[::-1] for g in f]; self.add('bill', v, f, self.accent, 'head', solid=.006)
        s = 1; e = np.array([q[0] + s*.094, q[1] + .010, ze - .006]) # a headset over one ear, with its microphone, the band goes over the cap
        cup = tube('cups', [e + (s*.002, 0, 0), e + (s*.034, 0, 0)], .034, self.shell, 14); self.bake_in(cup, 'head'); self.bake_in(tube('cups', [(q[0] + math.sin(a)*.112, q[1] + .016, ze + .012 + math.cos(a)*(self.top - ze + .012)) for a in np.linspace(-1.35, 1.52, 16)], .0075, self.shell, 6), 'head'); self.bake_in(tube('cups', [e + (s*.022, -.02, -.012), e + (s*.018, -.072, -.040), e + (-s*.022, -.108, -.052)], .0048, self.shell, 6), 'head'); self.bake_in(ball('cups', .0115, tuple(e + (-s*.026, -.111, -.053)), self.gear, (1, 1, 1), n=8), 'head')
        for x, w in ((-.115, .07), (.115, .07)): self.piece('pouch', (w, .032, .085), (x*.35, cy, 1.115), (x*1.1, -1, 0), .012, self.cloth, 'spine03', .010)
        for sx in (1, -1): d = (sx, .12, 0); p = np.array([sx*.09, h.head['upperleg01.L'][1], .60]); self.pocket(p, d, (.13, .030, .17))
        self.piece('pouch', (.062, .040, .125), (.03, cy, .915), (1, -.35, 0), .030, self.shell, 'hips', .010); p = self.lay((.03, cy, .985), (1, -.35, 0), .052); self.bake_in(tube('roll', [(p[0], p[1], p[2]), (p[0] + .006, p[1], p[2] + .10)], .006, self.shell, 6), 'hips') # the radio
        a = self.lay((-.03, cy, .885), (-1, -.25, 0), .036); rows = [(a[0] - .004, a[1] + .052*math.cos(t), a[2] - .030 + .052*math.sin(t)) for t in np.linspace(0, 2*math.pi, 21)]; self.bake_in(tube('roll', rows, .017, self.accent, 8, cap=False), 'hips') # a roll of tape at the belt
        a = self.lay((-.075, cy, 1.24), (-.1, -1, 0), .010); self.bake_in(box('tag', (.062, .004, .088), a, self.sole, .002, seg=2), 'chest')
    def pocket(self, p, d, size): # on the outside of a leg
        v = [q for o, q, _ in self.parts if o.name.startswith('trousers')][0]; d = unit(d); s = v - p; m = s @ d; side = np.linalg.norm(s - np.outer(m, d), axis=1); g = np.percentile(m[(side < .03) & (m > 0)], 70); o = box('pouch', size, p + d*(g + size[1]*.34), self.under, .012, seg=3); y = Vector(d); o.rotation_euler = y.to_track_quat('Y', 'Z').to_euler(); self.bake_in(o, 'upperleg01.L' if (p[0] > 0) == (self.h.head['foot.L'][0] > 0) else 'upperleg01.R')
    def marks(self):
        cy = self.h.head['spine03'][1]; b = self.h.head; m = lambda n, e, t: b[n] + (b[e] - b[n])*t; o = [((0, cy, 1.275), (0, 1, 0), 'crew'), ((.085, cy, 1.255), (.1, -1, 0), 'bird'), ((-.075, cy, 1.24), (-.1, -1, 0), 'pass'), ((self.c[0], self.c[1], self.ze + .088), (0, -1, .12), 'capbird')]
        for s, sx in (('L', 1 if b['foot.L'][0] > 0 else -1), ('R', -1 if b['foot.L'][0] > 0 else 1)): o += [(m('upperarm01.' + s, 'lowerarm01.' + s, .62), None, ('ring', 'upperarm01.' + s, 'lowerarm01.' + s, .014)), (m('lowerleg01.' + s, 'foot.' + s, .30), None, ('ring', 'lowerleg01.' + s, 'foot.' + s, .016))]
        return o
# ---------------------------------------------------------------- painting on the finished pictures
def places(o, size): # where in space every point of the picture lies, and which way it looks
    me = o.data; me.calc_loop_triangles(); uv = np.zeros(len(me.loops)*2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)*size; P = np.full((size, size, 3), np.nan, np.float32); N_ = np.zeros((size, size, 3), np.float32); V_ = np.array([v.co[:] for v in me.vertices])
    for t in me.loop_triangles:
        q = uv[list(t.loops)]; p = V_[list(t.vertices)]; x0, y0 = np.floor(q.min(0) - 1).astype(int); x1, y1 = np.ceil(q.max(0) + 1).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, size - 1), min(y1, size - 1); X_, Y_ = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); a, b, c = q; det = (b[1] - c[1])*(a[0] - c[0]) + (c[0] - b[0])*(a[1] - c[1])
        if abs(det) < 1e-9: continue
        u = ((b[1] - c[1])*(X_ - c[0]) + (c[0] - b[0])*(Y_ - c[1]))/det; v = ((c[1] - a[1])*(X_ - c[0]) + (a[0] - c[0])*(Y_ - c[1]))/det; w = 1 - u - v; ok = (u > -.12) & (v > -.12) & (w > -.12); s = P[y0:y1 + 1, x0:x1 + 1]; e = N_[y0:y1 + 1, x0:x1 + 1]; inside = ok & (np.isnan(s[..., 0]) | ((u >= 0) & (v >= 0) & (w >= 0))); s[inside] = (u[..., None]*p[0] + v[..., None]*p[1] + w[..., None]*p[2])[inside]; e[inside] = np.array(t.normal[:])
    return P[::-1], N_[::-1]
def picture(kind): # white on nothing, 256 points wide
    from PIL import Image, ImageDraw, ImageFont
    f = lambda n, s: ImageFont.truetype(os.environ.get('FONT') or sorted(glob.glob(f'{FONTS}/{n}*'))[0], s); S_ = 512
    im = Image.new('L', (S_, S_), 0); d = ImageDraw.Draw(im); c = S_//2
    if kind == 'x': d.rectangle((c - 34, 60, c + 34, S_ - 60), fill=255); d.rectangle((60, c - 34, S_ - 60, c + 34), fill=255)
    if kind == 'o': d.ellipse((70, 70, S_ - 70, S_ - 70), fill=255)
    if kind == 'crew': g = f('Archivo', 158); g.set_variation_by_axes([900, 112]) if hasattr(g, 'set_variation_by_axes') else 0; d.text((c, c - 40), 'CREW', font=g, fill=255, anchor='mm'); d.rectangle((40, c + 62, S_ - 40, c + 78), fill=255); g = f('Archivo', 62); g.set_variation_by_axes([700, 100]); d.text((c, c + 122), 'Night shift', font=g, fill=255, anchor='mm')
    if kind in ('bird', 'capbird'): bird(d, c, c, 200, 255)
    return np.asarray(im).astype(np.float32)/255
def bird(d, x, y, r, v): # the bird of the studio: two wings and a small body
    k = r/100
    for s in (-1, 1): d.polygon([(x + s*6*k, y - 8*k), (x + s*44*k, y - 46*k), (x + s*98*k, y - 52*k), (x + s*74*k, y - 30*k), (x + s*82*k, y - 12*k), (x + s*56*k, y - 4*k), (x + s*58*k, y + 14*k), (x + s*30*k, y + 14*k), (x + s*8*k, y + 30*k)], fill=v)
    d.polygon([(x - 13*k, y - 20*k), (x + 13*k, y - 20*k), (x + 9*k, y + 36*k), (x + 16*k, y + 70*k), (x, y + 58*k), (x - 16*k, y + 70*k), (x - 9*k, y + 36*k)], fill=v); d.ellipse((x - 15*k, y - 48*k, x + 15*k, y - 16*k), fill=v)
def paint(c, o, name, size=1024): # decals from straight ahead: only what looks towards them takes them
    from PIL import Image
    P, N_ = places(o, size); ok = ~np.isnan(P[..., 0]); C = np.asarray(Image.open(OUT + name + '-c.png').convert('RGB')).astype(np.float32)/255; M = np.asarray(Image.open(OUT + name + '-m.png').convert('RGB')).astype(np.float32)/255; C, M = C.copy(), M.copy(); pics = {}; P0 = np.nan_to_num(P, nan=99.); SIZE = dict(x=.034, o=.019, crew=.118, bird=.075, capbird=.070)
    def put(a, col): C[:] = C*(1 - a[..., None]) + np.array(col)*a[..., None]; M[:] = M*(1 - a[..., None])
    for at, d, k in c.marks():
        if isinstance(k, tuple): # a bright strip all around an arm or a leg
            a, b = c.h.head[k[1]], c.h.head[k[2]]; ax = unit(b - a); s = (P0 - at) @ ax; r = np.linalg.norm(P0 - at - s[..., None]*ax, axis=-1); w = np.clip((k[3] - abs(s))/.0025 + .5, 0, 1)*(r < .13)*ok*(M.max(-1) > .3); put(w, (.86, .88, .86)); continue
        d = unit(d); u = unit(np.cross((0, 0, 1), d)) if abs(d[2]) < .9 else unit(np.cross((0, -1, 0), d)); v = np.cross(d, u); q = P0 - np.array(at); s, t, z = q @ u, q @ v, q @ d; face = N_ @ d
        if k == 'pass': w = (abs(s) < .031) & (abs(t) < .044) & (face > .5) & (z > 0) & (z < .30) & (M.max(-1) < .3) & (C.max(-1) > .5); put(w*(t > .012), (.05, .72, .34)); put(w*(abs(t + .012) < .004)*(abs(s) < .022), (.12, .12, .14)); put(w*(abs(t + .024) < .003)*(abs(s) < .016), (.12, .12, .14)); continue
        g = SIZE[k]; im = pics.setdefault(k, picture(k)); e = im.shape[0]; x, y = (s/g + 1)/2*e, (1 - t/g)/2*e; on = ok & (face > .35) & (z > 0) & (z < .32) & (x >= 0) & (x < e - 1) & (y >= 0) & (y < e - 1); a = np.zeros(ok.shape, np.float32); a[on] = im[y[on].astype(int), x[on].astype(int)]
        a *= (M.max(-1) > .25) if k != 'capbird' else 1.; put(a*.96, (.93, .94, .93) if k != 'capbird' else (.06, .06, .07))
    for n_, a in (('-c', C), ('-m', M)): Image.fromarray((np.clip(a, 0, 1)*255 + .5).astype(np.uint8)).save(OUT + name + n_ + '.png')
    print('painted', name)
import inspect
_s = inspect.getsource(R.low).replace("share = dict(scarf=1.1, pouch=.5, sole=.6, boots=.55, gloves=1.0, roll=.5, mask=2.6, cap=.7)", "share = SMALL"); assert "SMALL" in _s; R.SMALL = SMALL; exec(_s, R.__dict__); low = R.low
import glob
if __name__ == '__main__':
    who, what = sys.argv[1], sys.argv[2]; fresh(samples=int(os.environ.get('SPP', '48'))); c = dict(suit=Suit, crew=Crew)[who]()
    if what == 'bake':
        o, runs = low(c, int(os.environ.get('TRIS', '4200'))); R.bake(c, o, runs, who); paint(c, o, who); o.hide_render = False; far = R.lighter(o, 1300); R.pack(c, [o, far], who)
    if what == 'still':
        T_ = dict(suit=((.05, .62, .16), (.05, .62, .16), (1., .35, .08)), crew=((.05, .065, .11), (.10, .095, .085), (.95, .62, .05)))[who]; world((.30, .30, .34), 1.)
        def tint(m, t): m = m.node_tree; b = m.nodes['Principled BSDF']; q = b.inputs['Base Color'].links[0].from_socket; x = m.nodes.new('ShaderNodeMixRGB'); x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[2].default_value = (*t, 1); m.links.new(q, x.inputs[1]); m.links.new(x.outputs[0], b.inputs['Base Color'])
        [tint(m, t) for m, t in {c.cloth: T_[0], c.under: T_[1], c.accent: T_[2]}.items()]
        light('AREA', (-2.4, -2.0, 2.6), 170, (1, .82, .6), .8, look=(0, 0, 1)); light('AREA', (2.4, 1.4, 2.4), 150, (.55, .75, 1), 1, look=(0, 0, 1.1)); light('AREA', (-1.8, 2.2, 2.2), 90, (1, .7, .4), 1, look=(0, 0, 1.1)); print('parts', len(c.parts))
        for n, a, d, z, l in (('front', -.5, 5, .93, 85), ('back', 2.65, 5, .93, 85), ('head', -.45, 2.2, 1.55, 90)): camera((d*math.sin(a), -d*math.cos(a), z + .35), (0, 0, z), 420, 690, lens=l); shoot(OUT + f'{who}-{n}.png')
