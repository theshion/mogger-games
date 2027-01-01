"""Everybody who lives in the building: four neighbours who are still themselves, and those who are not. Modelled with numpy on the CC0 figure of MakeHuman, baked down for the phones with the tools of No Respawn and Act Natural.
MH=folder of the figure (see ../hollow/human.py)  OUT=folder  python folk.py <who> still|bake"""
import importlib.util, json, math, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '../act'), os.path.join(H, '../respawn'), os.path.join(H, '../hollow')]
import people as A; from people import *
import human as HM
R.FLAT = tuple(R.FLAT) + ('gown', 'vest', 'flap', 'cape', 'hat'); R.HEAD = ('face', 'eye', 'teeth', 'hair', 'hat', 'pack', 'slice', 'glass', 'roller', 'stache', 'visor', 'neck'); R.SKIP += ('tiny',); R.WITH.update(shirt=('tiny',), coat=('tiny',), vest=('tiny',), gown=('tiny',))
A.SMALL.clear(); A.SMALL.update(face=3.2, eye=2.2, teeth=1.4, hair=1.25, arms=1.25, feet=.5, shirt=1., trousers=.8, boots=.5, sole=.35, gown=1., coat=1., hat=1.1, vest=.9, collar=1.7, belt=.5, roller=.5, slice=.8, pack=1.4, glass=7., stache=1.6, cord=.7, flap=.8, parcel=.6, badge=1., helmet=1.5, visor=1.2, strap=.6, pouch=.5, sheet=1.)
_tube = tube
def tube(name, pts, r, mat=None, n=12, taper=None, cap=True): return _tube(name, pts, r, mat, n, taper=None if taper is None else np.linspace(1., taper, len(pts)), cap=cap)
SKIN, DEAD = (.44, .255, .165), (.25, .30, .225)
def weave(name, c, rough=.9, fold=1., wear=.0): return fabric(name, c, rough, fold, 700, wear)
def shaped(h, file, k): # another body: the points and the joints move
    sk = json.load(open(HM.MH + 'default.mhskel')); d = np.zeros_like(h.v)
    for l in open(HM.MH + file):
        if l[0] != '#' and l.strip(): i, *q = l.split(); d[int(i)] = [float(x) for x in q]
    h.v = h.v + HM.ax(d)*k; J = {a: h.v[i].mean(0) for a, i in sk['joints'].items()}; h.head = {b: J[e['head']] for b, e in sk['bones'].items()}; h.tail = {b: J[e['tail']] for b, e in sk['bones'].items()}; lo = np.array([0, 0, h.v[h.ids('body')][:, 2].min()]); h.v -= lo
    for t in (h.head, h.tail):
        for b in t: t[b] = t[b] - lo
class Folk(Person):
    sex, dead, jaw, hold, thin, skin_c = 'male', False, 0., (1., .5), 0., SKIN # hold: how far the right and the left hand are closed
    def curl(self): # like the grip of the runner, but each hand on its own. Below .9: a claw
        h = self.h; turn = {}
        if self.thin: shaped(h, 'universal-male-young-averagemuscle-minweight.target', self.thin)
        for s, k in zip('RL', self.hold):
            kn = [h.head[f'finger{i}-1.{s}'] for i in (2, 3, 4, 5)]; w = h.head[f'wrist.{s}']; fd = unit(np.mean(kn, 0) - w); across = unit(kn[0] - kn[3]); pn = unit(np.cross(fd, across)); tip = h.tail[f'finger3-3.{s}'] - kn[1]
            if tip @ pn < 0: pn = -pn
            a = across if np.cross(across, fd) @ pn > 0 else -across; J_ = ((34, 52, 30), (62, 80, 46), (66, 82, 48), (70, 80, 46)) if k > .9 else ((-8, 52*k + 14, 40*k + 8), (-4, 56*k + 14, 44*k + 8), (2, 58*k + 14, 44*k + 8), (10, 58*k + 14, 46*k + 8)) if self.dead else tuple((70*k*.45, 80*k*.7, 46*k*.7) for _ in range(4))
            for i, q in zip((2, 3, 4, 5), J_):
                for j, d in enumerate(q): turn[f'finger{i}-{j + 1}.{s}'] = [(a, d)]
            t = unit(h.tail[f'finger1-3.{s}'] - h.head[f'finger1-1.{s}']); r = fd if np.cross(fd, t) @ pn > 0 else -fd; b = unit(np.cross(t, pn)); b = b if np.cross(b, t) @ (pn - .35*across) > 0 else -b; q = 1. if k > .9 else .4
            turn[f'finger1-1.{s}'] = [(r, 38*q)]; turn[f'finger1-2.{s}'] = [(b, 22*q)]; turn[f'finger1-3.{s}'] = [(b, 34*q)]; self.palm = getattr(self, 'palm', {}); self.palm[s] = (w, fd, pn, across, np.mean(kn, 0))
        if self.jaw: turn['jaw'] = [(X, self.jaw)]
        h.v = h.pose(turn)
    def begin(self):
        self.start(self.sex); h = self.h; self.cloth = self.quilt = weave('cloth', (.74, .74, .74)); self.under = weave('under', (.56, .56, .56), .92, .8); d = self.dead; n = N('skin'); co = n.co('Object'); a = n.noise(co, 26, 5); b = n.noise(co, 300, 2); c = DEAD if d else self.skin_c; n.set(Base_Color=n.mix(n.ramp(a, (.35, .35), (.7, 0.)), c, tuple(q*.62 for q in c)), Roughness=.6); self.skin = n.bump(n.math('ADD', n.math('MULTIPLY', a, .5), n.math('MULTIPLY', b, .22)), .35 if d else .16, .004).m
        n = N('hair'); co = n.co('Object', (1, 1, .16)); a = n.noise(co, 190, 3, .6, .6); n.set(Base_Color=n.mix(n.ramp(a, (.3, 0.), (.75, 1.)), (.012, .009, .008), (.060, .044, .036) if not d else (.085, .080, .070)), Roughness=.55); self.hair_ = n.bump(a, .9, .012).m; self.ivory = plain('ivory', (.50, .46, .30) if d else (.80, .78, .72), .4); b = h.head; self.u0, self.u1 = b['upperarm01.L'], b['lowerarm01.L']; self.ux = unit(self.u1 - self.u0); self.ul = np.linalg.norm(self.u1 - self.u0); self.zn = b['neck01'][2]; self.zh = b['upperleg01.L'][2]; self.S = self.top/1.748
        self.up = lambda p: float((np.array([abs(p[0]), p[1], p[2]]) - self.u0) @ self.ux)/self.ul; self.reach = lambda p: self.up(p) if self.up(p) < 1 and self.along(p) < .12 else 1 + self.along(p)
    def head_on(self, teeth=True):
        h = self.h; zn = self.zn; self.surface('body', lambda p: p[2] > zn - .075 and abs(p[0]) < .115, .0, self.skin, 'face', 0); f = [q for q in h.groups['body'] if h.v[q].mean(0)[2] > zn - .03 and abs(h.v[q].mean(0)[0]) < .14]; self.look = BVHTree.FromPolygons([tuple(p) for p in h.v], f); self.head_ = self.look; self.eyes = []
        for s in 'lr':
            i = h.ids(f'helper-{s}-eye'); c = h.v[i].mean(0); self.eyes.append(c); g = N('eye'); co = g.n('NewGeometry').outputs['Position']; e = g.n('VectorMath', operation='SUBTRACT'); g.l(co, e.inputs[0]); e.inputs[1].default_value = tuple(c); q = g.n('SeparateXYZ'); g.l(e.outputs[0], q.inputs[0]); r = g.math('SQRT', g.math('ADD', g.math('MULTIPLY', q.outputs[0], q.outputs[0]), g.math('MULTIPLY', q.outputs[2], q.outputs[2]))); white, iris = ((.80, .80, .62), (.50, .52, .36)) if self.dead else ((.84, .82, .78), (.085, .045, .022)); g.set(Base_Color=g.mix(g.math('LESS_THAN', r, .0062 if not self.dead else .0052), white, g.mix(g.math('LESS_THAN', r, .0028 if not self.dead else .0016), iris, (.006, .005, .005))), Roughness=.15); self.surface(f'helper-{s}-eye', lambda p: True, .0004, g.m, 'eye', 0)
        if teeth and self.jaw: self.surface('helper-upper-teeth', lambda p: True, .0, self.ivory, 'teeth', 0); self.surface('helper-lower-teeth', lambda p: True, .0, self.ivory, 'teeth', 0)
    def at_face(self, x, z, push=0.): # the point of the face straight ahead of the camera
        h = self.look.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)), 2.); return np.array([x, (h[0][1] if h[0] else -.10) - push, z])
    def hair(self, vol=lambda a, b: .016, line=None, n=56, m=30, z0=None, mat=None, name='hair'): # a shell over the skull. vol: how thick at an angle and a height, line: the lowest height of the hair at an angle (0 = the face)
        c = np.array([self.c[0], self.c[1] + .012, self.ze + .012]); A_ = np.linspace(0, 2*math.pi, n, endpoint=False); r = np.random.default_rng(3); P = []; line = line or (lambda a: self.ze + (.060 if abs(a) < .75 else .060 - .085*min(1, (abs(a) - .75)/.45) if abs(a) < 1.9 else -.060)); top = math.pi/2; face = lambda a: (a + math.pi/2 + math.pi) % (2*math.pi) - math.pi
        jag = np.convolve(np.r_[r.normal(size=n), ]*.006, [.25, .5, .25], 'same'); rows = np.zeros((m, n, 3))
        for j, a in enumerate(A_):
            f = face(a); zl = line(f) + jag[j]; lo = math.atan2(zl - c[2], .095)
            for i in range(m):
                b = top + (lo - top)*i/(m - 1); d = Vector((math.cos(b)*math.cos(a), math.cos(b)*math.sin(a), math.sin(b))); q = self.look.ray_cast(Vector(c) + d*.5, -d, .5); rr = (Vector(q[0]) - Vector(c)).length if q[0] else .095; ear = math.exp(-((math.cos(a)**2 - 1)/.12)**2)*math.exp(-(b/.42)**2); rr = min(rr, .083*ear + rr*(1 - ear) + .002); e = i/(m - 1); edge = min(1, (1 - e)/.10)**.6; rows[i, j] = [rr, edge*vol(f, b) - .003*(1 - edge), 0]
        rr = rows[..., 0]
        for _ in range(4): rr = (np.roll(rr, 1, 1) + 2*rr + np.roll(rr, -1, 1))/4; e = np.pad(rr, ((1, 1), (0, 0)), 'edge'); rr = (e[:-2] + 2*e[1:-1] + e[2:])/4
        rr[0] = rr[0].mean(); ex = rows[..., 1]; ex[0] = ex[0].mean(); tuft = np.array([[.0035*math.sin(a*9 + 3*math.sin(i*.5)) + .0025*math.sin(a*17 + i*.7) for a in A_] for i in range(m)])*np.clip(np.linspace(0, 1, m)*3, 0, 1)[:, None]*(ex > .004); P = np.zeros((m, n, 3))
        for j, a in enumerate(A_):
            zl = line(face(a)) + jag[j]; lo = math.atan2(zl - c[2], .095)
            for i in range(m): b = top + (lo - top)*i/(m - 1); P[i, j] = c + np.array([math.cos(b)*math.cos(a), math.cos(b)*math.sin(a), math.sin(b)])*(rr[i, j] + ex[i, j] + tuft[i, j])
        v = P.reshape(-1, 3); f = [(i*n + j, (i + 1)*n + j, (i + 1)*n + (j + 1) % n, i*n + (j + 1) % n) for i in range(m - 1) for j in range(n)]; w = np.zeros((len(v), len(self.h.order)), np.float32); w[:, self.h.order.index('head')] = 1; self.head_ = BVHTree.FromPolygons([tuple(q) for q in v], f); return self.add(name, v, f, mat or self.hair_, w, sub=1)
    def curtain(self, long_, face=.80, vol=.016, end=-.012, mat=None, wave=.004): # hair down from the head, open at the face
        z, c = self.ze, self.c; A_ = np.linspace(face, 2*math.pi - face, 44); rows = []; z0 = z + .078; vo = lambda t: -.006 + (vol + .006)*min(1, t*2.6)**.8
        R_ = [max(np.linalg.norm(np.array(self.on_head(a, z + dz, 0))[:2] - np.array([c[0], c[1] + .008])) for dz in (-.02, .0, .02, .04, .055)) for a in A_]; R_ = np.convolve(np.r_[R_[0], R_, R_[-1]], [.25, .5, .25], 'valid')
        for t in np.linspace(0, 1, 15): rows.append([(c[0] + math.sin(a)*(k + vo(t) + .012*math.sin(t*3)*(long_ > .15) + end*t**4 + wave*math.sin(a*11 + t*5)*t), c[1] + .008 - math.cos(a)*(k + vo(t) + end*t**4 + wave*math.sin(a*11 + t*5)*t), z0 - (long_ + .078)*t*(1 - .10*math.exp(-((min(a, 2*math.pi - a) - face)/.25)**2)) + .004*math.sin(a*17)*t) for a, k in zip(A_, R_)])
        P = np.array(rows); a, m = P.shape[:2]; v = P.reshape(-1, 3); w = np.zeros((len(v), len(self.h.order)), np.float32); k = np.clip((self.zn - .01 - v[:, 2])/.10, 0, 1)*.8; w[:, self.h.order.index('head')] = 1 - k; w[:, self.h.order.index('spine01')] = k; f = [(i*m + j, (i + 1)*m + j, (i + 1)*m + j + 1, i*m + j + 1) for i in range(a - 1) for j in range(m - 1)]; self.add('hair', v, f, mat or self.hair_, w, sub=1, solid=.014)
    def strands(self, paths, r=.010, mat=None, name='hair'): [self.bake_in(tube(name, p, r, mat or self.hair_, 6, taper=.15), 'head') for p in paths]
    def top_(self, hem, sleeve, push=.018, mat=None, name='shirt', neck=-.010, hang=.022, cut=None, thick=.008, smooth=3, fall=None): # a shirt: down to the height hem, sleeves up to sleeve (1 = elbow, 2 = wrist)
        arm, reach, S_ = self.arm, self.reach, self.S; zs = self.h.head['upperarm01.L'][2]; x0 = self.u0[0] + .02
        def keep(p): return p[2] > hem and (p[2] < self.zn + neck or abs(p[0]) > .09) and (abs(p[0]) < x0 or reach(p) < sleeve) and (cut is None or cut(p))
        def loose(v): z, x = v[:, 2], np.abs(v[:, 0]); body = x < x0 + .06; return push + hang*np.clip((1.16*S_ - z)/(.22*S_), 0, 1)*body + .012*np.clip((x - x0 - .06)/.10, 0, 1) - .006*np.exp(-((x - x0)/.05)**2)*(z > 1.25*S_)
        if fall is None: return self.surface('helper-tights', keep, loose, mat or self.cloth, name, smooth, solid=thick)
        zc = self.zh + .115; body = keep; keep = lambda p: body(p) and p[2] > zc
        return self.surface('helper-tights', keep, loose, mat or self.cloth, name, smooth, after=lambda v, f, w: self.sewn(v, f, w, zc, hem, sleeve, push + hang, **fall))
    def surface(self, group, keep, push, mat, name, smooth=2, after=None, **k): # after: what happens to the cloth before it is sewn
        if not after: return super().surface(group, keep, push, mat, name, smooth, **k)
        real = self.add; self.add = lambda n, v, f, m, w, **q: real(n, *after(v, f, w)[:2], m, self.last_w, **q)
        try: return super().surface(group, keep, push, mat, name, smooth, **k)
        finally: del self.add
    def sewn(self, v, f, w, zc, hem, sleeve, room, neck=None, flare=.0, fold=.010, slit=0., swing=.62):
        h, o = self.h, self.h.order; v = np.array(v, float); f = [list(q) for q in f]; w = np.array(w, np.float32); V, W = [v], [w]; n = len(v); E = {(a, b) for q in f for a, b in zip(q, q[1:] + q[:1])}; nx = {a: b for a, b in E if (b, a) not in E}; loops = []
        while nx:
            a = next(iter(nx)); l = [a]; b = nx.pop(a)
            while b != a and b in nx: l.append(b); b = nx.pop(b)
            loops.append(l)
        def ring(l, P, wt): # one more row of points under an open edge
            nonlocal n; k = len(l); new = list(range(n, n + k)); V.append(np.array(P)); W.append(np.array(wt, np.float32)); f.extend([l[(i + 1) % k], l[i], new[i], new[(i + 1) % k]] for i in range(k)); n += k; return new
        for l in loops:
            q = v[l]; m = q.mean(0)
            if len(l) < 12: continue
            if abs(m[0]) < .05 and abs(m[2] - zc) < .05: # the hips: from here the cloth falls
                b = h.v[h.ids('helper-tights')]; b = b[(abs(b[:, 0]) < .25*self.S + .02)]; sl = b[abs(b[:, 2] - zc) < .03]; c = (sl.max(0) + sl.min(0))/2; q[:, 2] = zc
                for _ in range(2): q[:, :2] = (np.roll(q, 1, 0)[:, :2] + 2*q[:, :2] + np.roll(q, -1, 0)[:, :2])/4
                v[l] = q; T_ = np.arctan2(q[:, 1] - c[1], q[:, 0] - c[0]); r0 = np.hypot(q[:, 0] - c[0], q[:, 1] - c[1]); k = max(3, int(math.ceil((zc - hem)/.024))); D = np.stack([np.cos(T_), np.sin(T_)], 1); row = l; cut = [int(np.argmin(abs(np.cos(T_ - t) - 1))) for t in (0, math.pi)] if slit else []
                for i in range(1, k + 1):
                    z = zc + (hem - zc)*i/k; zz = max(z, self.zh - .02); sl = b[abs(b[:, 2] - zz) < .028]; K = ((sl[:, :2] - c[:2]) @ D.T).max(0); K = (np.roll(K, 1) + 2*K + np.roll(K, -1))/4; e = i/k; d = zc - z; t = min(1, d/.17); t = t*t*(3 - 2*t); r = r0*(1 - t) + np.maximum(K + room*.72, r0*.9)*t; r = np.maximum(r, K + .026 + .010*min(1, d/.05)) + flare*e**1.15; r = r*(1 + fold*min(1, d/.08)*(np.sin(7*T_ + 1) + .6*np.sin(13*T_ + 2*e)))
                    P = np.stack([c[0] + D[:, 0]*r, c[1] + D[:, 1]*r, np.full(len(l), z) + .004*np.sin(5*T_)*e], 1); wt = self.falls(P, swing); had = len(f); row = ring(row, P, wt)
                    if slit and z < slit: f[:] = f[:had] + [g for j, g in enumerate(f[had:]) if j not in cut]
                if not slit: P = P.copy(); P[:, :2] = c[:2] + (P[:, :2] - c[:2])*(1 - .020/r)[:, None]; P[:, 2] += .006; ring(row, P, wt)
            elif neck and abs(m[0]) < .05 and m[2] > 1.25*self.S: # up to the collar
                C, R_ = self.ring_(self.zn + neck[1], neck[0]); a = np.arctan2((q[:, 1] - C[1])/R_[1], (q[:, 0] - C[0])/R_[0]); S_, C_ = np.sin(a), np.cos(a); P = np.stack([C[0] + R_[0]*C_*1.05, C[1] + R_[1]*S_*1.08 - .006*np.maximum(0, -S_), C[2] - (.030 + neck[2])*np.maximum(0, -S_) + .014*np.maximum(0, S_)], 1); mid = (q + P)/2; mid[:, 2] -= .003; r1 = ring(l, mid, w[l]); ring(r1, P, w[l])
            elif abs(m[0]) > .2: # the cuffs
                sg = 1 if m[0] > 0 else -1; a0, ax, ln, to = (self.u0, self.ux, self.ul, sleeve) if sleeve < 1 else (self.a0, self.ax, self.la, sleeve - 1); M = np.array([sg, 1, 1]); q = q*M; q = q + ax*((to*ln - (q - a0) @ ax))[:, None]; c = q.mean(0)
                for _ in range(2): q = (np.roll(q, 1, 0) + 2*q + np.roll(q, -1, 0))/4
                v[l] = q*M; P = c + (q - c)*.74 - ax*.006; ring(l, P*M, w[l])
        self.last_w = np.concatenate(W); return np.concatenate(V), f
    def falls(self, v, swing=.82, long_=None): # cloth below the hips goes with both legs
        h, o = self.h, self.h.order; nr = self.near(v); up_ = np.clip((v[:, 2] - self.zh - .02)/.06, 0, 1); fall = np.clip((self.zh + .05 - v[:, 2])/(long_ or .11), 0, 1); side = np.clip(v[:, 0]/.13, -1, 1); L_, R_ = ('L', 'R') if h.head['foot.L'][0] > 0 else ('R', 'L'); w = nr*up_[:, None]; k = (1 - up_)*fall*swing; w[:, o.index('upperleg01.' + L_)] += k*(.5 + .5*side); w[:, o.index('upperleg01.' + R_)] += k*(.5 - .5*side); w[:, o.index('root')] += (1 - up_) - k; kn = np.clip((h.head['lowerleg01.L'][2] - v[:, 2])/.3, 0, 1)*.55
        for s in 'LR': a, b = o.index('upperleg01.' + s), o.index('lowerleg01.' + s); w[:, b] += w[:, a]*kn; w[:, a] *= 1 - kn
        return w
    def rear(self, x, z, push=0.): h = self.tree.ray_cast(Vector((x, 1, z)), Vector((0, -1, 0)), 2.); return (h[0][1] if h[0] else .10) + push
    def legs_(self, low_=.10, push=.018, mat=None, knee=.012, hem=.016, name='trousers', top=None): # trousers
        S_ = self.S; z1 = top or self.zh + .10; return self.surface('helper-tights', lambda p: low_ < p[2] < z1 and abs(p[0]) < .34, lambda v: push + .010*np.exp(-((v[:, 2] - .70*S_)/.14)**2) + knee*np.exp(-((v[:, 2] - .47*S_)/.10)**2) + hem*np.exp(-((v[:, 2] - low_ - .05)/.07)**2), mat or self.under, name, 3)
    def bare_arms(self, start): x0 = self.u0[0]; self.surface('body', lambda p: abs(p[0]) > x0 + .02 and .5 < p[2] < 1.45 and self.reach(p) > start, .0, self.skin, 'arms', 0)
    def hands(self, start=1.82): self.bare_arms(start)
    def feet(self, sole=None, strap=None): # bare, perhaps in slippers
        h = self.h; self.surface('body', lambda p: p[2] < .17 and abs(p[0]) < .42, .0, self.skin, 'feet', 0)
        for s in (1, -1) if sole else ():
            q = h.v[h.ids('body')]; q = q[(q[:, 2] < .045) & (q[:, 0]*s > 0)]; c = (q.max(0) + q.min(0))/2; bone = 'foot.L' if s*h.head['foot.L'][0] > 0 else 'foot.R'; A_ = np.linspace(0, 2*math.pi, 26, endpoint=False); out = []
            for a in A_: d = np.array([math.cos(a), math.sin(a)]); k = ((q[:, :2] - c[:2]) @ d); out.append(c[:2] + d*(k.max()*.96 + .008)) if False else out.append([c[0] + math.cos(a)*((q[:, 0].max() - q[:, 0].min())/2 + .006), c[1] + math.sin(a)*((q[:, 1].max() - q[:, 1].min())/2 + .012)])
            k = len(out); v = [(x, y, z) for z in (-.016, .006) for x, y in out]; f = [(j, (j + 1) % k, k + (j + 1) % k, k + j) for j in range(k)] + [list(range(k))[::-1], list(range(k, 2*k))]; self.add('sole', v, f, sole, bone, smooth=False)
            if strap: y = c[1] - .045; rows = [[(c[0] + .052*math.cos(a), y + d + .012*math.sin(a), .012 + .068*max(0, math.sin(a))**.8) for a in np.linspace(.0, math.pi, 12)] for d in (-.032, .030)]; P = np.array(rows); self.add('strap', P.reshape(-1, 3), [(j, j + 1, 12 + j + 1, 12 + j) for j in range(11)], strap, bone, solid=.007)
    def gown(self, top, hem, flare, mat=None, n=64, m=26, push=.030, fold=.035, slit=0., name='gown', waist=0., y_back=0.): # cloth that falls from the body, all around. slit: open at both sides from this height down
        h = self.h; b = h.v[h.ids('helper-tights')]; P = []; zs = [top + (hem - top)*i/(m - 1) for i in range(m)]
        for i, z in enumerate(zs):
            zz = max(z, self.zh - .02); q = b[(abs(b[:, 2] - zz) < .028) & (abs(b[:, 0]) < .25*self.S + .02)]; c = (q.max(0) + q.min(0))/2; e = (top - z)/(top - hem); g = flare*e**1.15 + push*(.42 + .58*min(1, e*5)); T_ = np.linspace(0, 2*math.pi, n, endpoint=False); K = np.array([((q[:, :2] - c[:2]) @ np.array([math.cos(t), math.sin(t)])).max() for t in T_]); K = (np.roll(K, 1) + 2*K + np.roll(K, -1))/4
            P.append([(c[0] + math.cos(t)*(k + g)*(1 + fold*e*(math.sin(7*t + 1) + .6*math.sin(13*t + 2*e))), c[1] + math.sin(t)*(k + g*.95)*(1 + fold*e*(math.sin(7*t + 1) + .6*math.sin(13*t + 2*e))), z + .010*math.sin(5*t)*e) for t, k in zip(T_, K)])
        P = np.array(P); v = P.reshape(-1, 3); f = [(i*n + j, i*n + (j + 1) % n, (i + 1)*n + (j + 1) % n, (i + 1)*n + j) for i in range(m - 1) for j in range(n) if not (slit and zs[i] < slit and j in (0, n//2))]; f = [q[::-1] for q in f] if np.cross(v[f[0][1]] - v[f[0][0]], v[f[0][3]] - v[f[0][0]]) @ (v[f[0][0]] - np.array([0, 0, v[f[0][0]][2]])) < 0 else f
        w = self.near(v)*.0; o = self.h.order; fall = np.clip((self.zh + .06 - v[:, 2])/(self.zh*.55), 0, 1); up_ = np.clip((v[:, 2] - self.zh - .02)/.10, 0, 1); nr = self.near(v); side = np.clip(v[:, 0]/.16, -1, 1); L_, R_ = ('L', 'R') if h.head['foot.L'][0] > 0 else ('R', 'L'); w += nr*up_[:, None]; k = (1 - up_)*fall*.82; w[:, o.index('upperleg01.' + L_)] += k*(.5 + .5*side); w[:, o.index('upperleg01.' + R_)] += k*(.5 - .5*side); w[:, o.index('root')] += (1 - up_) - k; kn = np.clip((h.head['lowerleg01.L'][2] - v[:, 2])/.3, 0, 1)*.55
        for s in 'LR': a, b_ = o.index('upperleg01.' + s), o.index('lowerleg01.' + s); w[:, b_] += w[:, a]*kn; w[:, a] *= 1 - kn
        return self.add(name, v, f, mat or self.cloth, w, sub=1, solid=.006)
    def collar_(self, mat=None, r=.011, k=.016, z=.022, open_=.0, rows=1): # around the neck
        for i in range(rows): c, q = self.ring_(self.zn + z + i*.018, k - .004*i); self.bake_in(tube('collar', [(c[0] + q[0]*math.cos(a)*1.05, c[1] + q[1]*math.sin(a)*1.08 - .006*max(0, -math.sin(a)), c[2] - (.030 + open_)*max(0, -math.sin(a)) + .014*max(0, math.sin(a))) for a in np.linspace(0, 2*math.pi, 33)], r, mat or self.cloth, 8, cap=False), 'chest')
    def lapels(self, mat, long_=.11, wide=.055, z=None): # two points of a shirt collar
        z = z or self.zn - .012
        for s in (1, -1): P = [(s*.020, z - .006), (s*.074, z + .034), (s*(.050 + wide*.4), z - long_*.42), (s*.022, z - long_*.52)]; v = [self.front(x, y, .010) for x, y in P]; self.add('flap', v, [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], mat, 'spine01', solid=.006, smooth=False)
    def front(self, x, z, push=0.): h = self.tree.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)), 2.); return np.array([x, (h[0][1] if h[0] else -.12) - push, z])
    def buttons(self, z0, z1, n, mat, x=0., r=.0065): [self.bake_in(ball('tiny', r, tuple(self.front(x, z0 + (z1 - z0)*i/(n - 1), .001)), mat, (1, .5, 1), n=10), 'spine01' if z0 + (z1 - z0)*i/(n - 1) > 1.18*self.S else 'spine03') for i in range(n)]
    def torso(self):
        v, f, n = [], [], 0
        for o, q, w in self.parts:
            if o.name.startswith(('shirt', 'coat', 'gown', 'vest', 'trousers')):
                for p in o.data.polygons:
                    c = np.mean([q[i] for i in p.vertices], 0)
                    if abs(c[0]) < (.30 if c[2] > 1.30*self.S else .215): f.append([n + i for i in p.vertices])
                v += [tuple(p) for p in q]; n += len(q)
        self.tree = BVHTree.FromPolygons(v, f)
    def pocket_(self, x, z, w, hg, mat, flap=True):
        bone = 'spine01' if z > 1.2*self.S else 'spine03'; G = lambda x0, x1, z0, z1, push: [[self.front(x0 + (x1 - x0)*i/4, z0 + (z1 - z0)*j/4, push) for i in range(5)] for j in range(5)]; self.rows_to('flap', G(x - w/2, x + w/2, z - hg/2, z + hg/2, .006), mat, bone, solid=.006); flap and self.rows_to('flap', G(x - w/2 - .004, x + w/2 + .004, z + hg/2 - .024, z + hg/2 + .012, .012), mat, bone, solid=.005)
    def stache(self, wide=.046, drop=.016, r=.0085, lift=.0):
        z = self.mouth()[2] + .0135
        for s in (1, -1): self.bake_in(tube('stache', [self.at_face(s*wide*t, z - drop*t**2 + lift*t**4, .0045*(1 - t*.4)) for t in np.linspace(.02, 1, 9)], r, self.hair_, 7, taper=.25), 'head')
    def mouth(self): q = np.concatenate([self.h.v[self.h.ids('helper-upper-teeth')]]); return np.array([0, q[:, 1].min(), q[:, 2].min() + .004])
    def brows(self, tilt=.006, r=.0042):
        for s, e in zip((1, -1), sorted(self.eyes, key=lambda c: -c[0])): self.bake_in(tube('stache', [self.at_face(e[0] + s*(-.017 + .038*t), e[2] + .0195 + tilt*(t - .25) - .006*t*t, .0015) for t in np.linspace(0, 1, 7)], r, self.hair_, 6, taper=.5), 'head')
    def cap_(self, mat, band_, peak, tall=.055, badge=None, wide=.016): # a cap with a stiff top and a peak
        ze, q = self.ze, self.c; z0 = ze + .062; T_ = np.linspace(0, 2*math.pi, 40, endpoint=False); ring = lambda z, kx, ky, tilt=0: [(q[0] + math.cos(a)*(.083 + kx), q[1] + .006 + math.sin(a)*(.104 + ky), z + tilt*math.sin(a)) for a in T_]; rows = [ring(z0 - .004, .006, .006, .010), ring(z0 + .030, .007, .007, .008), ring(z0 + .034, .008, .008, .008), ring(z0 + tall*.8, wide + .012, wide + .012, -.006), ring(z0 + tall, wide + .010, wide + .010, -.012), ring(z0 + tall + .008, -.004, -.004, -.010), ring(z0 + tall + .010, -.060, -.075, -.004)]; P = np.array(rows); n = len(T_); f = [(i*n + j, i*n + (j + 1) % n, (i + 1)*n + (j + 1) % n, (i + 1)*n + j) for i in range(len(rows) - 1) for j in range(n)] + [list(range((len(rows) - 1)*n, len(rows)*n))]; self.add('hat', P[:].reshape(-1, 3), f, mat, 'head', sub=1); b = np.array([ring(z0 - .005, .0085, .0085, .010), ring(z0 + .030, .0095, .0095, .008)]); self.add('hat', b.reshape(-1, 3), [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)], band_, 'head', solid=.003); rows = []
        for t in np.linspace(0, 1, 6): rows.append([(q[0] + (.088 + .006*math.sin(t*math.pi))*math.sin(a)*(1 - .12*t), q[1] + .004 - (.110 + .060*t*math.cos(a*.92)**.8)*math.cos(a*.98), z0 - .012 - .026*t - .016*math.sin(a)**2*(1 - t)) for a in np.linspace(-1.15, 1.15, 17)])
        P = np.array(rows); k, m = P.shape[:2]; f = [(i*m + j, i*m + j + 1, (i + 1)*m + j + 1, (i + 1)*m + j) for i in range(k - 1) for j in range(m - 1)]; v = P.reshape(-1, 3); nm = np.cross(v[f[0][1]] - v[f[0][0]], v[f[0][3]] - v[f[0][0]]); self.add('hat', v, f if nm[2] > 0 else [g[::-1] for g in f], peak, 'head', solid=.005)
        if badge: self.bake_in(ball('badge', .019, (q[0], q[1] - .104 - wide*.55, z0 + .040), badge, (1, .35, 1.15), n=14), 'head')
    def rows_to(self, name, rows, mat, bone, closed=False, **k): P = np.array(rows); a, m = P.shape[:2]; f = [(i*m + j, i*m + (j + 1) % m, (i + 1)*m + (j + 1) % m, (i + 1)*m + j) for i in range(a - 1) for j in range(m if closed else m - 1)]; v = P.reshape(-1, 3); w = self.near(v) if bone is None else bone; return self.add(name, v, f, mat, w, **k)
    def marks(self): return []
def short(a, b): return .010 + .012*max(0, math.sin(b)) + .006*(abs(a) > 1.5)
# ---------------------------------------------------------------- the neighbours
class Kabir(Folk): # t-shirt, track pants
    def __init__(self):
        self.begin(); self.head_on(); self.hair(lambda a, b: short(a, b) + .012*max(0, math.sin(b))*(abs(a) < 1.2)); self.brows(.002); self.legs_(.13, .018, self.under, .016, .008, top=self.zh + .045); self.shoes(); self.top_(self.zh - .060, .68, .022, hang=.016, fall=dict(neck=(.012, .006, .004))); self.bare_arms(.50); self.torso(); self.collar_(self.accent, .008, .012, .006, .004)
class Meher(Folk): # a long kurti over narrow trousers, a braid
    sex = 'female'
    def __init__(self):
        self.begin(); self.head_on(); self.hair(lambda a, b: .012 + .008*max(0, math.sin(b)) - .007*math.exp(-(a/.07)**2)*(b > .2), lambda a: self.ze + (.066 - .030*min(1, abs(a)/.7) if abs(a) < .7 else .036 - .060*min(1, (abs(a) - .7)/.35) if abs(a) < 1.8 else -.085)); self.curtain(.085, .84, .013, -.020); self.brows(.001, .0026); self.rings(); c = self.c; zb = self.ze - .050; pts = [(0, c[1] + .088, zb + .02)] + [(.010*math.sin(i*1.9), c[1] + .100 + .016*math.sin(min(1, i/6)*1.5) - .004*max(0, i - 6), zb - .026*i) for i in range(1, 17)]; self.legs_(.09, .007, self.under, .0, .004, top=self.zh + .045); self.feet(self.sole, self.accent); self.top_(.47, 1.35, .012, hang=.010, name='shirt', fall=dict(neck=(.010, .0, .020), flare=.062, fold=.026, swing=.80)); self.hands(1.22); self.torso(); pts = [(x, max(y, self.rear(x, z, .013)) if z < self.zn else y, z) for x, y, z in pts]; self.braid(pts); self.collar_(self.accent, .0065, .010, .0, .020)
        z = self.zn; self.bake_in(tube('cord', [self.front(x, z - .018 - y, .004) for x, y in ((-.030, .0), (-.016, .060), (0, .085), (.016, .060), (.030, .0))], .0055, self.accent, 6), 'spine01')
    def rings(self): # ear rings
        gold = brass('ear', (.85, .58, .16), .25)
        for s in (1, -1): p = np.array([self.c[0] + s*.078, self.c[1] + .004, self.ze - .046]); self.bake_in(ball('badge', .0062, tuple(p), gold, n=8), 'head'); self.bake_in(ball('badge', .0085, tuple(p - (0, 0, .018)), gold, (1, 1, 1.3), n=10), 'head')
    def braid(self, pts):
        for i, p in enumerate(pts): self.bake_in(ball('hair', .0235*(1 - .035*i), tuple(p), self.hair_, (1.15, .85, 1.25), n=10), 'neck01' if i < 3 else 'spine01')
class Arjun(Folk): # hoodie, jeans, a beard
    skin_c = (.36, .205, .13)
    def __init__(self):
        self.begin(); self.head_on(); self.hair(lambda a, b: .014 + .020*max(0, math.sin(b)) + .010*math.sin(a*5)**2); self.brows(.003); denim = weave('denim', (.10, .15, .26), .9, .8); self.legs_(.11, .014, denim, .010, .010, top=self.zh + .045); self.shoes(); self.top_(self.zh - .045, 1.98, .030, hang=.020, smooth=4, fall=dict(neck=(.030, .018, .0), fold=.007)); self.hands(1.90); self.torso(); self.beard()
        for z, k, rr, dz in ((.020, .034, .020, .022), (.052, .030, .017, .030)): c, r = self.ring_(self.zn + z, k); self.bake_in(tube('collar', [(c[0] + r[0]*math.cos(a)*1.10, c[1] + r[1]*math.sin(a)*1.14 + .010*max(0, math.sin(a)), c[2] - dz*1.8*max(0, -math.sin(a)) + dz*.4*max(0, math.sin(a))) for a in np.linspace(0, 2*math.pi, 33)], rr, self.cloth, 9, cap=False), 'chest')
        for s in (1, -1): p = self.front(s*.026, self.zn - .050, .004); self.bake_in(tube('cord', [p, self.front(s*.030, self.zn - .11, .005), self.front(s*.029, self.zn - .18, .005)], .0042, self.accent, 6), 'spine01')
        z = 1.045*self.S; P = [[self.front(x*(1 - .16*(k == 2)), z + y, .007) for x in np.linspace(-.098, .098, 9)] for k, y in enumerate((-.070, -.015, .060))]; self.rows_to('flap', P, self.cloth, 'spine03', solid=.010)
        for s in 'LR': self.band('lowerarm01.' + s, 'wrist.' + s, .93, .020, .016, self.cloth, 'shirt')
    def beard(self): m = self.mouth()[2]; f = lambda p: p[2] < m + .004 - .004*(abs(p[0]) < .024) + 1.1*max(0, abs(p[0]) - .030) and p[2] > m - .062 and p[1] < self.c[1] + .012 and not (abs(p[0]) < .026 and abs(p[2] - m + .006) < .011); self.surface('body', lambda p: abs(p[0]) < .10 and f(p), .0035, self.hair_, 'stache', 0)
class Zoya(Folk): # an oversized shirt, pyjamas, short hair, glasses
    sex = 'female'; skin_c = (.50, .315, .215)
    def __init__(self):
        self.begin(); self.head_on(); z = self.ze; self.hair(lambda a, b: .015 + .010*max(0, math.sin(b)), lambda a: z + (.036 if abs(a) < .62 else .036 - .09*min(1, (abs(a) - .62)/.3)) - .003*math.sin(a*9)); self.curtain(.105, .66, .018, -.030);  self.brows(.001, .003); self.legs_(.08, .018, self.under, .012, .018, top=self.zh + .035); self.feet(self.sole, self.accent); self.top_(self.zh - .120, 1.18, .028, hang=.024, smooth=4, fall=dict(neck=(.014, .004, .012), fold=.016, flare=.008)); self.bare_arms(1.06); self.torso(); self.collar_(self.cloth, .008, .014, .004, .012); self.glasses(.0225, plain('frame', (.055, .035, .03), .35), .0019, square=.96, n=16); self.pocket_(-.062, 1.235*self.S, .070, .075, self.accent, False)
def _glasses(self, r, frame, thick, lens=None, square=.75, n=20):
    E = sorted(self.eyes, key=lambda c: c[0]); ys = min(self.at_face(0, self.ze - .004)[1], min(self.at_face(e[0], e[2] + .012)[1] for e in E)) - .002
    for s, e in zip((-1, 1), E):
        pts = [(e[0] + s*.003 + r*1.12*math.copysign(abs(math.cos(a))**square, math.cos(a)), ys + .010*abs(math.cos(a) + s)*(.5 if math.cos(a)*s > 0 else .1), e[2] - .002 + r*math.copysign(abs(math.sin(a))**square, math.sin(a))) for a in np.linspace(0, 2*math.pi, n + 1)]; self.bake_in(tube('glass', pts, thick, frame, 5, cap=False), 'head'); x = e[0] + s*(.003 + r*1.12); self.bake_in(tube('glass', [(x, ys + .010, e[2] + .004), (x + s*.018, ys + .050, e[2] + .005), (s*(.080), self.c[1] + .004, e[2] + .004)], thick*.9, frame, 5), 'head')
        if lens: q = np.array([(e[0] + s*.003, ys + .001, e[2] - .002)] + pts[:-1]); k = len(q) - 1; self.add('glass', q, [(0, 1 + (j + 1) % k, 1 + j) for j in range(k)], lens, 'head', smooth=False)
    self.bake_in(tube('glass', [(E[0][0] + r*1.05, ys + .001, self.ze + .002), (0, ys - .003, self.ze + .006), (E[1][0] - r*1.05, ys + .001, self.ze + .002)], thick, frame, 6), 'head')
Folk.glasses = _glasses
# ---------------------------------------------------------------- those who are not themselves any more
class Zman(Folk): # a neighbour in what he slept in
    dead, jaw, hold, thin = True, 15., (.62, .62), .55
    def __init__(self):
        self.begin(); self.head_on(); z = self.ze; self.hair(lambda a, b: .013 + .016*max(0, math.sin(b)) + .014*math.sin(a*4 + 1)**2*max(0, math.cos(b))); self.brows(.007); self.legs_(.16, .020, self.under, .014, .012); self.feet(); self.top_(self.zh - .030, .72, .024, hang=.024, cut=lambda p: not (p[2] < self.zh + .02 and math.sin(p[0]*70 + 2*p[1]*30) > .55)); self.bare_arms(.55); self.torso(); self.collar_(self.cloth, .007, .016, .0, .022); r = np.random.default_rng(5); self.strands([[tuple(self.on_head(a, z + .085, .004)), tuple(self.on_head(a*1.05, z + .052, .018)), tuple(np.array(self.on_head(a*1.1, z + .018 - .012*r.random(), .016)))] for a in (-.52, -.30, -.12, .16, .34)], .0075)
class Zwoman(Folk): # open hair, a long shirt
    sex, dead, jaw, hold = 'female', True, 17., (.62, .62)
    def __init__(self):
        self.begin(); self.head_on(); z, c = self.ze, self.c; self.hair(lambda a, b: .012 + .007*max(0, math.sin(b)) + .004*math.sin(a*6)**2, lambda a: z + (.060 if abs(a) < .35 else .060 - .150*min(1, (abs(a) - .35)/.50) if abs(a) < 1.6 else -.100)); self.brows(.006, .003); r = np.random.default_rng(8)
        for a in np.linspace(.62, 2*math.pi - .62, 26): # hair that hangs down around the face
            p0 = np.array(self.on_head(a, z + .030, -.002)); d = np.array([math.sin(a), -math.cos(a), 0]); L_ = .25 + .10*r.random(); q = [p0, p0 + d*.012 - (0, 0, .05), p0 + d*(.020 + .012*r.random()) - (0, 0, L_*.55), p0 + d*(.012 + .030*r.random()) - (0, 0, L_)]; self.bake_in(tube('hair', [tuple(x) for x in q], .0165, self.hair_, 6, taper=.18), 'head')
        self.legs_(.12, .012, self.under, .004, .006); self.feet(); self.top_(self.zh + .03, 1.30, .016, hang=.008); self.hands(1.16); self.gown(self.zh + .115, .40, .060, push=.026, slit=.66, fold=.035); self.torso(); self.collar_(self.cloth, .006, .012, .0, .024)
class Watch(Folk): # the guard of the night. He walks his round for the third week
    dead, jaw, hold, thin = True, 9., (1., 1.), .30
    def __init__(self):
        self.begin(); self.head_on(); k = weave('khaki', (.34, .27, .15), .85, .9); navy = weave('navy', (.030, .034, .050), .8, .6); self.hair(lambda a, b: .008, lambda a: self.ze + (.05 if abs(a) < 1 else -.02 if abs(a) < 1.9 else -.06)); self.brows(.008, .0055); self.stache(.056, .004, .0115, .014); self.legs_(.10, .018, k, .010, .006); self.shoes(); self.top_(self.zh + .010, 1.94, .018, k, 'shirt', hang=.008); self.hands(1.86); self.torso(); self.collar_(k, .0075, .014, .010, .006); self.lapels(k, .13, .060); self.pocket_(.072, 1.245*self.S, .086, .095, k); self.pocket_(-.072, 1.245*self.S, .086, .095, k); self.buttons(1.36*self.S, 1.02*self.S, 7, self.steel); b = plain('belt', (.055, .030, .016), .45); cy = self.h.head['spine03'][1] - .01; self.strap((0, cy, self.zh + .068), (0, .02, 1), .021, .007, b, 'belt'); br = brass('br'); self.piece('badge', (.046, .010, .036), (0, cy, self.zh + .068), (0, -1, 0), .006, br, 'hips', .003); self.cap_(navy, plain('band', (.34, .05, .035), .6), plain('peak', (.012, .012, .014), .25), .060, br)
        for s in (1, -1): a = self.h.head['upperarm01.L'].copy(); p = [np.array([s*(.085 + .095*t), a[1] - .004, 0]) for t in (0, .5, 1)]; q = [self.tree.ray_cast(Vector((x[0], x[1], 2)), Vector((0, 0, -1)), 2.) for x in p]; v = [np.array([x[0], x[1] + d, (h[0][2] if h[0] else a[2] + .05) + .004]) for d in (-.021, .021) for x, h in zip(p, q)]; self.add('flap', v, [(0, 1, 4, 3), (1, 2, 5, 4)] if s > 0 else [(3, 4, 1, 0), (4, 5, 2, 1)], navy, 'spine01', solid=.006, smooth=False)
        cord = plain('cord', (.50, .06, .04), .7); self.bake_in(tube('cord', [self.front(-.100, 1.385*self.S, .008), self.front(-.085, 1.30*self.S, .012), self.front(-.050, 1.275*self.S, .014), self.front(-.022, 1.335*self.S, .010)], .0052, cord, 6), 'spine01'); self.piece('badge', (.062, .006, .018), (.072, cy, 1.325*self.S), (.3, -1, 0), .006, self.sole, 'chest', .002)
class Aunty(Folk): # the face pack was not meant to stay on this long
    sex, dead, jaw, hold = 'female', True, 13., (.55, .55)
    def __init__(self):
        self.begin(); self.head_on(); z, c = self.ze, self.c; self.hair(lambda a, b: .008 + .004*max(0, math.sin(b)), lambda a: z + (.066 if abs(a) < .6 else .066 - .060*min(1, (abs(a) - .6)/.5) if abs(a) < 1.9 else -.070)); self.brows(.005, .0035); m = self.mouth()[2]; E = self.eyes; n = N('pack'); a = n.noise(n.co('Object'), 34, 5); n.set(Base_Color=n.mix(a, (.40, .52, .38), (.60, .70, .52)), Roughness=.8); pk = n.bump(a, .5, .004).m; ok = lambda p: p[1] < c[1] - .006 and z - .110 < p[2] < z + .060 and abs(p[0]) < .074 + .004*math.sin(p[2]*190) and min(math.hypot(p[0] - e[0], (p[2] - e[2])*1.25) for e in E) > .0205 and (p[0]/.032)**2 + ((p[2] - m + .010)/.021)**2 > 1; self.surface('body', ok, .0028, pk, 'pack', 0)
        cu, rim = plain('cu', (.46, .64, .16), .4), plain('rim', (.04, .15, .03), .4)
        for s, e in zip((-1, 1), sorted(E, key=lambda c: c[0])): p = self.at_face(e[0], e[2], .004); p[1] = min(p[1], e[1] - .020); q = np.array([s*.16, -1, .05]); q /= np.linalg.norm(q); [self.bake_in(tube('slice', [p + q*a_, p + q*b_], r_, m_, 18), 'head') for a_, b_, r_, m_ in ((-.002, .0045, .0190, rim), (.0, .0052, .0172, cu))]
        pink = plain('pink', (.78, .20, .36), .6)
        for i, (a, b) in enumerate([(q*.50, 1.05) for q in range(-2, 3)] + [(q*.62, .62) for q in (-3, -2, -1, 0, 1, 2, 3)] + [(math.pi + q*.55, .95) for q in (-1, 0, 1)] + [(math.pi + q*.55, .50) for q in (-2, -1, 0, 1, 2)]): # rollers in rows
            d = Vector((math.cos(b)*math.sin(a), -math.cos(b)*math.cos(a), math.sin(b))); o = Vector((c[0], c[1] + .012, z + .012)); h = self.head_.ray_cast(o + d*.5, -d, .5)
            if not h[0]: continue
            p = np.array(h[0]) + np.array(d)*.010; t = unit(np.cross(d, (0, 0, 1))); self.bake_in(tube('roller', [p - t*.021, p + t*.021], .0135, pink if i % 3 else plain('mint', (.24, .62, .56), .6), 9), 'head')
        g = weave('gown', (.72, .60, .66), .9, .9); self.feet(pink, pink); self.top_(self.zh + .03, 1.42, .024, g, 'shirt', hang=.020); self.hands(1.28); self.gown(self.zh + .125, .085, .105, g, push=.046, fold=.040); self.torso(); self.collar_(plain('lace', (.84, .80, .74), .8), .010, .020, -.006, .020, 1); self.buttons(self.zn - .075, self.zn - .20, 4, pink)
class Collector(Folk): # only a small donation. Every night
    dead, jaw, hold, thin = True, 20., (1., .5), .45
    def __init__(self):
        self.begin(); self.head_on(); z = self.ze; self.hair(lambda a, b: .009 + .010*max(0, math.sin(b)), lambda a: z + (.070 if abs(a) < .8 else .070 - .085*min(1, (abs(a) - .8)/.4) if abs(a) < 1.9 else -.055)); self.brows(.009, .005); self.stache(.030, .004, .006); w = weave('kurta', (.66, .60, .46), .9, 1.); maroon = weave('maroon', (.20, .030, .038), .8, .7); self.legs_(.07, .016, w, .006, .004); self.feet(plain('chappal', (.12, .06, .03), .6), plain('chappal2', (.10, .05, .03), .6)); self.top_(self.zh + .03, 1.96, .020, w, 'shirt', hang=.006); self.hands(1.88); self.gown(self.zh + .115, .44, .050, w, push=.030, slit=.74, fold=.030); arm = self.arm; x0 = self.u0[0]; self.surface('helper-tights', lambda p: p[2] > self.zh + .030 and p[2] < self.zn + .02 and abs(p[0]) < x0 - .004 - .02*(p[2] > 1.33*self.S), lambda v: .036 + .012*np.clip((1.1*self.S - v[:, 2])/.2, 0, 1), maroon, 'vest', 3, solid=.008); self.torso(); self.collar_(maroon, .009, .018, .024, .010); self.buttons(1.33*self.S, 1.02*self.S, 5, brass('bb')); cy = self.h.head['spine03'][1]; p = self.front(.075, 1.28*self.S, .012); gold = plain('gold', (.80, .52, .12), .5)
        for i in range(12): a = i*math.pi/6; self.bake_in(ball('badge', .0115, (p[0] + .021*math.cos(a), p[1], p[2] + .021*math.sin(a)), gold if i % 2 else maroon, (1, .5, 1), n=8), 'chest')
        self.bake_in(ball('badge', .016, tuple(p - np.array([0, .003, 0])), self.sole, (1, .5, 1), n=12), 'chest'); [self.add('flap', [(p[0] + s*.004 - .008, p[1], p[2] - .018), (p[0] + s*.004 + .010, p[1], p[2] - .018), (p[0] + s*.020 + .010, p[1] - .004, p[2] - .088), (p[0] + s*.020 - .008, p[1] - .004, p[2] - .088)], [(0, 1, 2, 3)], gold, 'spine01', solid=.003, smooth=False) for s in (-1, 1)]
        bag = weave('bag', (.30, .20, .10), .95, 1.); self.strap((0, cy, 1.18*self.S), (.74, 0, .67), .016, .006, bag, 'strap'); self.piece('pouch', (.20, .075, .22), (.0, cy, self.zh - .02), (-1, -.15, 0), .030, bag, 'hips', .03)
class Bandsman(Folk): # booked for one wedding. Still playing
    dead, jaw, hold, thin = True, 4., (1., 1.), .35
    def __init__(self):
        self.begin(); self.head_on(); red, white, gold = self.cloth, weave('white', (.72, .70, .64), .85, .7), brass('gd', (.80, .50, .12), .35); z, c = self.ze, self.c; self.hair(lambda a, b: .008, lambda a: z + (.05 if abs(a) < 1 else -.02 if abs(a) < 1.9 else -.06)); self.brows(.008, .005); self.stache(.050, .010, .009, .010); self.legs_(.10, .015, white, .006, .004); self.shoes(); self.top_(self.zh - .020, 1.96, .020, red, 'coat', hang=.012); self.hands(1.88); self.torso(); self.collar_(gold, .009, .016, .028, .004); self.collar_(red, .014, .016, .010, .004)
        for i in range(6): y = 1.365*self.S - i*.046; [self.bake_in(tube('cord', [self.front(s*.006, y, .006), self.front(s*.045, y + .006, .008), self.front(s*(.096 - .007*i), y - .004, .008)], .0062, gold, 6), 'spine01' if y > 1.2*self.S else 'spine03') for s in (1, -1)]; self.bake_in(ball('tiny', .009, tuple(self.front(0, y, .004)), gold, (1, .6, 1), n=8), 'spine01' if y > 1.2*self.S else 'spine03')
        for s in (1, -1): a = self.h.head['upperarm01.L']; h = self.tree.ray_cast(Vector((s*(a[0] - .012), a[1], 2)), Vector((0, 0, -1)), 2.); p = np.array([s*(a[0] - .004), a[1], (h[0][2] if h[0] else a[2] + .05) + .006]); self.bake_in(ball('hat', .050, tuple(p), gold, (1., .95, .28), n=16), 'shoulder01.' + ('L' if s*a[0]*(1 if self.h.head['foot.L'][0] > 0 else -1) > 0 else 'R')); [self.bake_in(tube('cord', [p + (s*.036*math.cos(q), .044*math.sin(q), -.004), p + (s*.046*math.cos(q), .050*math.sin(q), -.040)], .0058, gold, 5), 'shoulder01.' + ('L' if s > 0 else 'R')) for q in np.linspace(-1.5, 1.5, 9)]
        cy = self.h.head['spine03'][1] - .01; self.strap((0, cy, self.zh + .080), (0, .02, 1), .022, .008, white, 'belt'); self.piece('badge', (.052, .010, .042), (0, cy, self.zh + .080), (0, -1, 0), .008, gold, 'hips', .003)
        for s in 'LR': self.band('lowerarm01.' + s, 'wrist.' + s, .88, .024, .024, gold, 'coat')
        self.cap_(red, gold, plain('peak', (.012, .012, .014), .25), .072, gold, .008); q = np.array([c[0], c[1] - .098, z + .115]); self.strands([[tuple(q + (.0, -.004, 0)), tuple(q + (.010*math.sin(i*2), -.012, .05)), tuple(q + (.022*math.sin(i*2.1), -.006 + .012*math.cos(i), .115 + .015*math.sin(i*3)))] for i in range(7)], .012, self.accent, 'hat')
class Secretary(Folk): # the chairman of everything: safari suit, moustache, glasses that shine
    dead, jaw, hold, thin = True, 16., (1., .6), .0
    def __init__(self):
        self.begin(); h = self.h; S_ = self.S
        def belly(v): return .060*np.exp(-((v[:, 2] - 1.075*S_)/.115)**2)*np.clip((-v[:, 1] - .01)/.06, 0, 1)*(np.abs(v[:, 0]) < .2)
        t = h.ids('helper-tights'); h.v[t, 1] -= belly(h.v[t])*1.15; self.head_on(); z = self.ze; self.hair(lambda a, b: .005 + .004*(abs(a) > 1.2), lambda a: z + (.092 if abs(a) < .9 else .092 - .100*min(1, (abs(a) - .9)/.35) if abs(a) < 1.9 else -.055)); self.strands([[tuple(self.on_head(-1.25 + .02*i, z + .056 + .008*i, .004)), tuple(np.array([self.c[0] - .030 + .0*i, self.c[1] - .060 + .020*i, self.top + .010 - .003*abs(i - 2)])), tuple(self.on_head(1.15 + .05*i, z + .060 + .007*i, .004))] for i in range(6)], .0060); self.brows(.010, .0062); self.stache(.040, .008, .0125); suit = weave('suit', (.34, .33, .27), .8, .8); self.legs_(.08, .018, suit, .008, .008); self.shoes(); self.top_(self.zh - .060, .92, .024, suit, 'coat', hang=.018); self.bare_arms(.74); self.torso(); self.collar_(suit, .010, .018, .010, .012); self.lapels(suit, .13, .07); dark = weave('dark', (.27, .26, .21), .8, .6)
        for x, y, w, hg in ((.080, 1.255, .092, .100), (-.080, 1.255, .092, .100), (.092, .985, .110, .130), (-.092, .985, .110, .130)): self.pocket_(x, y*S_, w, hg, dark)
        self.buttons(1.35*S_, .93*S_, 6, self.shell, r=.0085); self.bake_in(tube('badge', [self.front(-.058, 1.262*S_, .014), self.front(-.058, 1.322*S_, .012)], .0048, brass('pen'), 7), 'spine01'); self.bake_in(tube('badge', [self.front(-.074, 1.262*S_, .014), self.front(-.074, 1.316*S_, .012)], .0048, plain('pen2', (.05, .10, .40), .4), 7), 'spine01'); cy = h.head['spine03'][1]; self.glasses(.0235, self.shell, .0046, self.lens, .55); gold = brass('kk'); p = self.lay((.0, cy, self.zh + .0), (1, -.25, 0), .016); self.bake_in(tube('cord', [(p[0], p[1] + .022*math.cos(a), p[2] + .022*math.sin(a) - .02) for a in np.linspace(0, 2*math.pi, 13)], .003, self.steel, 5, cap=False), 'hips'); [self.bake_in(box('badge', (.005, .016, .072), (p[0] + .004, p[1] - .024 + .012*i, p[2] - .080 - .010*(i % 2)), gold, .002, rot=(.16*(i - 2), 0, 0)), 'hips') for i in range(5)]
class Plumber(Folk): # he went down to close the valve. The water has him
    dead, jaw, hold, thin = True, 20., (.60, .60), .40
    def __init__(self):
        self.begin(); self.head_on(); z = self.ze; self.hair(lambda a, b: .007, lambda a: z + (.05 if abs(a) < 1 else -.03 if abs(a) < 1.9 else -.07)); self.brows(.008, .005); self.stache(.036, .012, .0085); w = weave('vest', (.60, .59, .52), .85, .8); blue = weave('blue', (.06, .11, .20), .9, .9); self.legs_(.12, .016, blue, .010, .010, top=self.zh + .12); self.feet(); x0 = self.u0[0]; self.surface('helper-tights', lambda p: self.zh + .03 < p[2] < self.zn - .030 and abs(p[0]) < x0 - .028 - .035*np.clip((p[2] - 1.28*self.S)/.1, 0, 1) and not (p[1] < 0 and abs(p[0]) < .065 and p[2] > 1.35*self.S), .010, w, 'vest', 2, solid=.005); self.surface('body', lambda p: p[2] > 1.10*self.S and p[2] < self.zn - .02 and abs(p[0]) < x0 + .10, .001, self.skin, 'arms', 0); self.bare_arms(.10); self.torso(); self.surface('body', lambda p: p[2] > z + .050 and abs(p[0]) < .12, .013, blue, 'hat', 4); self.hair_, a = blue, self.hair_; rows = []
        c = self.c
        for t in np.linspace(0, 1, 5): rows.append([(c[0] + .084*math.sin(a_)*(1 - .12*t), c[1] + .002 - (.104 + .070*t*math.cos(a_*.92)**.8)*math.cos(a_*.98), z + .052 - .018*t - .010*math.sin(a_)**2) for a_ in np.linspace(-1.1, 1.1, 15)])
        self.rows_to('hat', rows, blue, 'head', solid=.005); self.hair_ = a; cy = self.h.head['spine03'][1] - .01; self.strap((0, cy, self.zh + .075), (0, .03, 1), .020, .008, plain('belt', (.10, .055, .03), .5), 'belt'); self.piece('badge', (.05, .01, .04), (0, cy, self.zh + .075), (0, -1, 0), .006, self.steel, 'hips', .003)
class Rider(Folk): # the order is late. He is not
    dead, hold, thin = True, (1., 1.), .2
    def __init__(self):
        self.begin(); z, c = self.ze, self.c; jac = self.cloth; self.legs_(.09, .015, weave('denim', (.045, .055, .085), .9, .8), .010, .006); self.shoes(); self.top_(self.zh - .010, 1.98, .030, jac, 'coat', hang=.012, smooth=4); self.surface('body', lambda p: abs(p[0]) > self.u1[0] + .07 and .5 < p[2] < 1.3, .0055, self.gear, 'arms', 1); self.torso(); self.collar_(jac, .016, .024, .020, .008)
        self.surface('body', lambda p: p[2] > self.zn - .05 and abs(p[0]) < .10 and p[2] < z - .05, .002, self.gear, 'neck', 1); f = [q for q in self.h.groups['body'] if self.h.v[q].mean(0)[2] > self.zn - .03 and abs(self.h.v[q].mean(0)[0]) < .14]; self.look = BVHTree.FromPolygons([tuple(p) for p in self.h.v], f)
        hc = np.array([c[0], c[1] + .006, z + .004]); n, m = 48, 30; A_ = np.linspace(0, 2*math.pi, n, endpoint=False); rows = []
        for b in np.linspace(math.pi/2, -1.02, m): # the shell of the helmet with a chin
            row = []
            for a in A_: fr = max(0, -math.sin(a)); chin = fr**2*max(0, -math.sin(b))**1.0*.034; rx, ry, rz = .118, .142, .138; row.append((hc[0] + math.cos(b)*math.cos(a)*rx*(1 + .10*(b < -.3)*abs(b + .3)), hc[1] + math.cos(b)*math.sin(a)*ry - chin, hc[2] + math.sin(b)*rz + .012))
            rows.append(row)
        self.rows_to('helmet', rows, self.accent, 'head', True, sub=1); V = [[(hc[0] + math.cos(b)*math.cos(a)*.1215, hc[1] + math.cos(b)*math.sin(a)*.1465 - .003, hc[2] + math.sin(b)*.142 + .012) for a in np.linspace(-math.pi/2 - 1.18, -math.pi/2 + 1.18, 25)] for b in np.linspace(.42, -.24, 9)]; self.rows_to('visor', V, self.lens, 'head', solid=.004); self.bake_in(tube('helmet', [V[0][i] for i in range(25)], .0055, self.shell, 6), 'head'); self.bake_in(tube('helmet', [V[-1][i] for i in range(25)], .0055, self.shell, 6), 'head'); self.bake_in(tube('helmet', [(hc[0] + .090*math.cos(a), hc[1] + .105*math.sin(a) - .012*max(0, -math.sin(a)), z - .108) for a in np.linspace(0, 2*math.pi, 33)], .018, self.shell, 8, cap=False), 'head')
        o = box('parcel', (.40, .30, .42), (0, .285, 1.22*self.S), self.accent, .022, seg=3); self.bake_in(o, 'spine01'); self.bake_in(box('parcel', (.41, .31, .030), (0, .285, 1.22*self.S + .165), self.gear, .006), 'spine01'); cy = self.h.head['spine03'][1]; [self.strap((s*.100, cy, 1.24*self.S), (1, 0, s*.08), .018, .010, self.gear, 'strap', -2.5, 2.5, 48) for s in (-1, 1)]
        for s in 'LR': self.plate('lowerleg01.' + s, 'foot.' + s, .02, (0, -1, .1), 1.0, .075, .078, self.shell, 'flap')
class Sheet(Folk): # somebody stands under the washing. Two holes where nobody cut any
    dead, hold = True, (.5, .5)
    def __init__(self):
        self.begin(); h = self.h; z, c = self.ze, self.c; cl = weave('sheet', (.80, .76, .72), .92, 1.1); n, m = 80, 46; b = h.v[np.r_[h.ids('helper-tights'), h.ids('body')]]; rows = []; r = np.random.default_rng(4); T_ = np.linspace(0, 2*math.pi, n, endpoint=False); top = self.top + .016; body = b[(abs(b[:, 0]) < .27)]
        for i in range(m): # the cloth lies on the head and the shoulders and falls from there
            e = i/(m - 1); zz = top - .0 - (top - .055)*e**1.06; row = []; near_ = body[(body[:, 2] > zz - .02)]
            for t in T_: d = np.array([math.cos(t), math.sin(t)]); w = near_[:, :2] @ d; k = (w.max() if len(near_) else .01); k = max(.02, k) + .016; fall = np.clip((1.42*self.S - zz)/1.3, 0, 1); fold = .010 + .055*fall; row.append((d[0]*(k + .09*fall) + d[0]*fold*(math.sin(9*t + .8) + .5*math.sin(16*t + 2)), d[1]*(k + .09*fall) + d[1]*fold*(math.sin(9*t + .8) + .5*math.sin(16*t + 2)), zz + .02*fall*math.sin(5*t + 1)))
            rows.append(row)
        P = np.array(rows)
        for _ in range(3): q = (np.roll(P, 1, 1) + 2*P + np.roll(P, -1, 1))/4; q[1:-1] = (q[:-2] + 2*q[1:-1] + q[2:])/4; P = q
        v = P.reshape(-1, 3); f = [(i*n + j, i*n + (j + 1) % n, (i + 1)*n + (j + 1) % n, (i + 1)*n + j) for i in range(m - 1) for j in range(n)] + [list(range(n))[::-1]]; nm = np.cross(v[f[0][1]] - v[f[0][0]], v[f[0][3]] - v[f[0][0]]); f = [g[::-1] for g in f]; w = np.zeros((len(v), len(h.order)), np.float32); o = h.order; zs = v[:, 2]; hd = np.clip((zs - self.zn - .02)/.07, 0, 1); ch = np.clip((zs - 1.12*self.S)/.12, 0, 1)*(1 - hd); lg = np.clip((self.zh - zs)/.5, 0, 1)*.7; rest = 1 - hd - ch; w[:, o.index('head')] = hd; w[:, o.index('spine01')] = ch; side = np.clip(v[:, 0]/.18, -1, 1); L_, R_ = ('L', 'R') if h.head['foot.L'][0] > 0 else ('R', 'L'); w[:, o.index('upperleg01.' + L_)] = rest*lg*(.5 + .5*side); w[:, o.index('upperleg01.' + R_)] = rest*lg*(.5 - .5*side); w[:, o.index('root')] = rest*(1 - lg); self.add('sheet', v, f, cl, w, sub=1, solid=.004); self.feet(); self.eyes = [h.v[h.ids(f'helper-{s}-eye')].mean(0) for s in 'lr']; self.look = BVHTree.FromPolygons([tuple(q) for q in v], f)
        for e in self.eyes: # the holes
            p = self.at_face(e[0]*1.25, e[2] - .004, .003); rows = [[(p[0] + k*.0215*math.cos(a), self.at_face(p[0] + k*.0215*math.cos(a), p[2] + k*.029*math.sin(a), .0035)[1], p[2] + k*.029*math.sin(a)) for a in np.linspace(0, 2*math.pi, 18, endpoint=False)] for k in (1., .5, .02)]; self.rows_to('eye', rows, plain('hole', (.006, .006, .007), .9), 'head', True)
ALL = dict(kabir=Kabir, meher=Meher, arjun=Arjun, zoya=Zoya, zman=Zman, zwoman=Zwoman, watch=Watch, aunty=Aunty, collector=Collector, bandsman=Bandsman, secretary=Secretary, plumber=Plumber, rider=Rider, sheet=Sheet)
# ---------------------------------------------------------------- painting: dead skin, dirt, prints
def noise3(P, s, seed=0): # soft noise between 0 and 1 at every point
    q = P*s + 1000.; i = np.floor(q).astype(np.int64); f = q - i; f = f*f*(3 - 2*f); out = 0
    def h(a, b, c): n = (a*73856093) ^ (b*19349663) ^ (c*83492791) ^ (seed*2654435); n = (n ^ (n >> 13))*1274126177 & 0x7fffffff; return ((n ^ (n >> 16)) & 0xffff)/65535.
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1): out = out + h(i[..., 0] + dx, i[..., 1] + dy, i[..., 2] + dz)*(f[..., 0] if dx else 1 - f[..., 0])*(f[..., 1] if dy else 1 - f[..., 1])*(f[..., 2] if dz else 1 - f[..., 2])
    return out
def colours(c, o, name, size): # what the baked pictures do not know yet
    from PIL import Image
    P, N_ = places(o, size); ok = ~np.isnan(P[..., 0]); Q = np.nan_to_num(P, nan=9.).astype(np.float64); rd = lambda k: np.asarray(Image.open(OUT + name + k + '.png').convert('RGB')).astype(np.float32).copy()/255; C, M = rd('-c'), rd('-m'); skin = (M[..., 2] > .25) & (M[..., 2] < .70); eye = M[..., 2] > .8; put = lambda a, col: C.__setitem__(slice(None), C*(1 - a[..., None]) + np.array(col, np.float32)*a[..., None]); mul = lambda a, col: C.__setitem__(slice(None), C*(1 - a[..., None] + a[..., None]*np.array(col, np.float32))); S_ = lambda a, b, x: np.clip((x - a)/(b - a), 0, 1)**2*(3 - 2*np.clip((x - a)/(b - a), 0, 1)); big, mid = noise3(Q, 9, 1), noise3(Q, 31, 2); m = c.mouth() if hasattr(c, 'eyes') else np.array([0, -.1, 1.5])
    if hasattr(c, 'eyes') and skin.any():
        e = np.min([np.sqrt(((Q - np.array(x) - (0, -.014, -.002))*np.array([1., .8, 1.25]))**2).sum(-1)**.5 if False else np.sqrt((((Q - np.array(x) - (0, -.014, -.002))*np.array([1., .8, 1.25]))**2).sum(-1)) for x in c.eyes], 0); lip = np.sqrt((((Q - m - (0, -.006, -.010))*np.array([.62, .7, 1.5]))**2).sum(-1))
        if c.dead:
            mul(skin*S_(.52, .78, big)*.55, (.66, .62, .70)); mul(skin*S_(.50, .30, mid)*.30, (.80, .92, .74)); v = np.abs(noise3(Q + .02*np.stack([big, mid, big], -1), 46, 7) - .5); mul(skin*S_(.030, .006, v)*(.35 + .5*S_(.45, .65, big)), (.42, .34, .48)); mul(skin*S_(.046, .014, e)*.92, (.20, .13, .17)); mul(skin*S_(.030, .012, lip)*.85, (.28, .18, .20)); mul(skin*S_(.10, .0, Q[..., 2])*.5, (.5, .46, .44))
        else: mul(skin*S_(.030, .015, e)*.28, (.62, .48, .48)); mul(skin*S_(.021, .011, lip)*.60, (.88, .58, .58)); mul(skin*S_(.55, .8, big)*.16, (.90, .74, .70))
    if c.dead and name != 'sheet': cl = ok & ~skin & ~eye; mul(cl*S_(.50, .74, noise3(Q, 7, 4))*.42, (.50, .44, .36)); mul(cl*S_(.62, .80, noise3(Q, 19, 5))*.55, (.36, .30, .25)); mul(cl*S_(.42, .05, Q[..., 2])*.45, (.52, .46, .40))
    if name in ('aunty', 'sheet', 'meher', 'zwoman'): # a print, from the front and from behind
        A_ = np.asarray(Image.open(OUT + 'skins.png').convert('RGB')).astype(np.float32)/255; HERE = os.path.dirname(os.path.abspath(__file__)); spec = importlib.util.spec_from_file_location('qlook', HERE + '/look.py'); ql = importlib.util.module_from_spec(spec); spec.loader.exec_module(ql); k = ql.L['print1' if name != 'zwoman' else 'print3']; t = A_[k//6*512:k//6*512 + 512, k % 6*512:k % 6*512 + 512]; gown = ok & ~skin & ~eye & (Q[..., 2] < c.zn + .015 if name != 'sheet' else True) & (Q[..., 2] > .04); base = C.copy(); ang = np.arctan2(Q[..., 0], -Q[..., 1] + .0)*.22; u, v = (np.where(np.abs(N_[..., 0]) > .0, ang, ang)*(1.5 if name != 'sheet' else 1.1)) % 1, (Q[..., 2]*(1.5 if name != 'sheet' else 1.1)) % 1; p = t[((1 - v)*511).astype(int), (u*511).astype(int)]; tone = np.clip(C.mean(-1, keepdims=True)*1.35, 0, 1.3)
        if name == 'aunty': on = gown & (np.abs(C[..., 0] - C[..., 1]) < .16) & (C.mean(-1) > .30) & (M.max(-1) < .2); C[on] = (p*tone*(.96, .86, .90))[on]
        elif name == 'sheet': on = gown & (C.mean(-1) > .2); C[on] = (p*tone*(.94, .92, .88))[on]; mul(on*S_(.5, .75, noise3(Q, 6, 9))*.35, (.62, .58, .50))
        elif name == 'meher': # small flowers in rows, like a block print, and a border below
            on = gown & (M[..., 1] > .8); arm = np.abs(Q[..., 0]) > .185; U, Z = np.where(arm, Q[..., 0]*1.02, np.arctan2(Q[..., 0], -Q[..., 1])*.19), Q[..., 2]; G = .070; row = np.floor(Z/G + .5); fu = (U/G + .5*(row % 2) + .5) % 1 - .5; fz = Z/G - row; rr, th = np.hypot(fu, fz)*G, np.arctan2(fz, fu); bud = rr < .0125*(1 + .34*np.cos(th*5)); core = rr < .0036; gu = (U/G + .5*(row % 2)) % 1 - .5; dot = np.hypot(gu, fz)*G < .0045; hem = (np.abs(Z - .505) < .016) | (np.abs(Z - .540) < .0035); d = ((bud & ~core) | dot | hem) & on; M[d] = (1, 0, 0); C[d] = C[d]*1.08
        else: on = gown & (M[..., 1] > .6); d = np.clip(1.1 - p.mean(-1), 0, 1); C[on] = (C*(1 - .42*S_(.25, .6, d))[..., None])[on]
    if name == 'kabir': g = ok & (M[..., 1] > .6); q = Q; stripe = g & (np.abs(q[..., 2] - 1.245) < .030) & (np.abs(q[..., 0]) < .30); cuff = g & (q[..., 2] > 1.02*c.S) & (np.abs(q[..., 0]) > c.u0[0] + .02) & ((np.stack([np.abs(q[..., 0]), q[..., 1], q[..., 2]], -1) - c.u0) @ c.ux > (.68 - .105)*c.ul); stripe |= cuff; M[stripe] = (1, 0, 0); C[stripe] = C[stripe]*1.12
    if name == 'collector': w = ok & (C.min(-1) > .5) & (np.abs(Q[..., 0]) < .012) & (Q[..., 1] < 0); mul(w*.3, (.6, .5, .4))
    for n_, a in (('-c', C), ('-m', M)): Image.fromarray((np.clip(a, 0, 1)*255 + .5).astype(np.uint8)).save(OUT + name + n_ + '.png')
def masks(c): # which part takes the colour of the person, which one is skin, which one shines
    for q, *_ in c.parts: m = q.data.materials[0]; nm = q.name.split('.')[0]; k = (1., 0, 0) if m == c.accent else (0, 1., 0) if m == c.cloth else (0, .62, 0) if m == c.under else (0, 0, .45) if m == c.skin else (0, 0, 1.) if (nm == 'eye' and c.dead) or m == c.lens else (0, 0, 0); q.data.materials[0] = glow('m', k, 1.)
if __name__ == '__main__':
    who, what = sys.argv[1], sys.argv[2]; fresh(samples=int(os.environ.get('SPP', '20'))); c = ALL[who](); print(who, 'parts', len(c.parts), flush=True)
    if what == 'bake':
        import inspect; src = inspect.getsource(R.bake); a, b = src.index('    def flat():'), src.index("    go('EMIT'"); src = src[:a] + '    flat = lambda: MASKS(c)\n' + src[b:]; src = src.replace('samples = 48 if', 'samples = 20 if'); R.MASKS = masks; exec(src, R.__dict__); size = int(os.environ.get('SIZE', '1024')); o, runs = low(c, int(os.environ.get('TRIS', '5200'))); R.bake(c, o, runs, who, size); colours(c, o, who, size); o.hide_render = False; far = R.lighter(o, 1500); R.pack(c, [o, far], who)
    if what == 'still':
        world((.30, .32, .36), .9); light('AREA', (-2.2, -2.4, 2.6), 150, (1, .90, .78), .8, look=(0, 0, 1)); light('AREA', (2.4, 1.4, 2.4), 130, (.55, .75, 1), 1, look=(0, 0, 1.1)); z = c.ze if hasattr(c, 'ze') else 1.6; z0 = .93*c.S
        def tint(m, t): m = m.node_tree; b = m.nodes['Principled BSDF']; l = b.inputs['Base Color'].links; q = l[0].from_socket if l else None; x = m.nodes.new('ShaderNodeMixRGB'); x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[2].default_value = (*t, 1); (m.links.new(q, x.inputs[1]) if q else None); m.links.new(x.outputs[0], b.inputs['Base Color'])
        [tint(m, t) for m, t in {c.cloth: (.55, .10, .10) if who in ('bandsman',) else (.10, .26, .42), c.under: (.25, .25, .30), c.accent: (.95, .60, .10)}.items()]
        for n, a, d, zz, l, w_, h_ in (('front', -.35, 5, z0, 85, 300, 560), ('back', 2.7, 5, z0, 85, 300, 560), ('head', -.38, 2.0, z - .05, 88, 420, 560)): camera((d*math.sin(a), -d*math.cos(a), zz + .25), (0, 0, zz), w_, h_, lens=l); shoot(OUT + f'../shots/{who}-{n}.png')
        from PIL import Image; I = [Image.open(OUT + f'../shots/{who}-{n}.png').convert('RGB') for n in ('front', 'back', 'head')]; S = Image.new('RGB', (1020, 560)); x = 0
        for i in I: S.paste(i, (x, 0)); x += i.size[0]
        S.save(OUT + f'../shots/folk-{who}.jpg', quality=88)
