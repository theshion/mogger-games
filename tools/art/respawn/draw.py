"""The tools every part of the city is drawn with: solids to ask about, points, faces and charts (rectangles on the map of light)."""
import json, math, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import numpy as np
from look import *
OUT = os.environ.get('OUT', H + '/../out/respawn/') + '/'
M = json.load(open(OUT + 'map.json')); HALF = M['HALF']; PART = HALF/2; S = M['S']; F = M['F']
rng = np.random.default_rng(7); cl = lambda x, a, b: max(a, min(b, x))
SOFT = 'sacks bale cot hay loom tyres tankwagon coalwagon flatwagon wagon engine bogie under flywheel pump seats trough solar stall fence bumper horse ship lantern tent iron crash drum cone fire scope vent'.split() # drawn smaller than the box they are: what stands behind or under them stays whole
for i, s in enumerate(S): s['i'] = i; s['soft'] = any(s.get(k) not in (None, 0, False) for k in SOFT)
SOLID = [s for s in S if not s.get('ghostArt') and s['m'] != 'none']
CELL = 4.; GRID = {}
for s in SOLID:
    for a in range(int((s['x0'] + 199.9)//CELL), int((s['x1'] + 200.1)//CELL) + 1):
        for b in range(int((s['z0'] + 199.9)//CELL), int((s['z1'] + 200.1)//CELL) + 1): GRID.setdefault((a, b), []).append(s)
def near(x0, x1, z0, z1):
    seen = {}
    for a in range(int((x0 + 199.9)//CELL), int((x1 + 200.1)//CELL) + 1):
        for b in range(int((z0 + 199.9)//CELL), int((z1 + 200.1)//CELL) + 1):
            for s in GRID.get((a, b), ()): seen[s['i']] = s
    return list(seen.values())
def top(s, x, z):
    if s['k'] != 'r': return s['y1']
    q = (x - s['x0'])/(s['x1'] - s['x0']) if s['ax'] == 'x' else (z - s['z0'])/(s['z1'] - s['z0']); return s['ya'] + (s['yb'] - s['ya'])*cl(q, 0, 1)
def local(s, x, z): c, n = math.cos(s['a']), math.sin(s['a']); dx, dz = x - s['x'], z - s['z']; return s['x'] + dx*c - dz*n, s['z'] + dx*n + dz*c # a box that stands at an angle: the point as seen from the box
def inside(s, x, y, z, e=.0):
    if s.get('a'): q = local(s, x, z); return s['lx0'] - e <= q[0] <= s['lx1'] + e and s['lz0'] - e <= q[1] <= s['lz1'] + e and s['y0'] - e <= y <= s['y1'] + e
    if not (s['x0'] - e <= x <= s['x1'] + e and s['z0'] - e <= z <= s['z1'] + e and s['y0'] - e <= y): return False
    if s['k'] == 'c': return y <= s['y1'] + e and (x - s['x'])**2 + (z - s['z'])**2 <= s['r']**2
    if s['k'] == 'r': t = top(s, x, z); return y <= t and (not s.get('thin') or y >= t - .3)
    return y <= s['y1'] + e
def full(x, y, z, skip=None, small=True): # is there something solid at this point?
    for s in GRID.get((int((x + 200)//CELL), int((z + 200)//CELL)), ()):
        if s is not skip and (small or not s.get('prop')) and inside(s, x, y, z): return True
    return False
def floor(x, y, z): # the floor below a point
    b = -99.
    for s in GRID.get((int((x + 200)//CELL), int((z + 200)//CELL)), ()):
        if s['x0'] <= x <= s['x1'] and s['z0'] <= z <= s['z1'] and (s['k'] != 'c' or (x - s['x'])**2 + (z - s['z'])**2 <= s['r']**2) and (not s.get('a') or inside(s, x, s['y1'], z)): t = top(s, x, z); b = max(b, t) if t <= y else b
    return b
ROOMS = [d for d in M['DECOR'] if d['n'] == 'room']; HAV = (0, 0, 0, 0) if PARK else (-25.4, 25.4, -81.4, -38.6); RG = {}
for d in ROOMS:
    for a in range(int((d['x0'] + 200)//8), int((d['x1'] + 200)//8) + 1):
        for b in range(int((d['z0'] + 200)//8), int((d['z1'] + 200)//8) + 1): RG.setdefault((a, b), []).append(d)
def indoors(x, y, z): # inside a building? Then what its walls are made of in there
    if HAV[0] < x < HAV[1] and HAV[2] < z < HAV[3] and 0 < y < 2*F - .3 and not (-10 < x < 10 and -70 < z < -50): return 'haveli'
    for d in RG.get((int((x + 200)//8), int((z + 200)//8)), ()):
        if d['x0'] - .02 < x < d['x1'] + .02 and d['z0'] - .02 < z < d['z1'] + .02 and d['y0'] <= y < d['y1'] - .1:
            if d['x0'] + .3 < x < d['x1'] - .3 and d['z0'] + .3 < z < d['z1'] - .3: return d.get('m') or 'cream'
    return None

# ---------------------------------------------------------------- the mesh. A chart is a rectangle on the light map, in metres
P, UV, ST, CH, TI, LA, GL, IX = [], [], [], [], [], [], [], []; CHART = [] # [width, height, points per metre]
PROXY = []; SZ, FAR, CS, NOW = [], [], [], [None, 0, 99.] # of every triangle: how big it is to the eye in metres, and 1 if it only stands in for something finer far away. NOW: size, stand-in, not bigger than
LEAF, WIRES, CLOTHS, NICHE = [], [], [], [] # cards of leaves (centre, two half sides, light 0..1, kind), cables, cloth, little lamps
def chart(w, h, d=6., big=None): CHART.append([max(w, .02), max(h, .02), d]); CS.append(min(w, h) if big is None else big); return len(CHART) - 1
def pt(p, uv, st, c, t, l, g=0): P.append(p); UV.append(uv); ST.append(st); CH.append(c); TI.append(t); LA.append(l); GL.append(g); return len(P) - 1
def quad(p, uv, st, c, t, l, g=0): # four corners, counter-clockwise from outside. t: one colour or four
    if NOW[1] and NOW[2] < 9: return
    k = [pt(p[i], uv[i], st[i], c, t[i] if isinstance(t, list) else t, l, g) for i in range(4)]; IX.append((k[0], k[1], k[2])); IX.append((k[0], k[2], k[3])); q = min(CS[c] if NOW[0] is None else NOW[0], NOW[2]); SZ.extend((q, q)); FAR.extend((NOW[1], NOW[1]))
def tri(p, uv, st, c, t, l, g=0):
    if NOW[1] and NOW[2] < 9: return
    IX.append(tuple(pt(p[i], uv[i], st[i], c, t[i] if isinstance(t, list) else t, l, g) for i in range(3))); SZ.append(min(CS[c] if NOW[0] is None else NOW[0], NOW[2])); FAR.append(NOW[1])
class size: # everything drawn inside counts as this big
    def __init__(self, s, far=None): self.s, self.f = s, far
    def __enter__(self): self.o = list(NOW); NOW[0] = self.s; NOW[1] = NOW[1] if self.f is None else self.f
    def __exit__(self, *a): NOW[:] = self.o
class fine: # not drawn far away; there a plain box takes its place: (x0, x1, y0, y1, z0, z1, layer, colour)
    def __init__(self, *b, most=.2): self.b, self.m = b, most
    def __enter__(self): self.o = list(NOW); NOW[2] = min(NOW[2], self.m); self.c = len(CHART)
    def __exit__(self, *a):
        NOW[:] = self.o
        if self.b and not a[0]: proxy(self.c, *self.b)
def proxy(c, *b): # the plain box. Its light is that of the charts from number c on
    e = len(CHART)
    with size(9., 1): block(*b, 1.5)
    PROXY.extend((i, c, e) for i in range(e, len(CHART)))
class at: # everything drawn inside is laid down (lie 'x' or 'z': what was up points there), turned by a like in the game, made k times as big, and moved to its place
    def __init__(self, x=0., y=0., z=0., a=0., lie=None, k=1., tilt=0.): self.v = (x, y, z, a, lie, k, tilt)
    def __enter__(self): self.n, self.l = len(P), len(LEAF)
    def __exit__(self, *_):
        x, y, z, a, lie, k, tilt = self.v; c, n, e, f = math.cos(a), math.sin(a), math.cos(tilt), math.sin(tilt)
        def turn(X, Y, Z):
            if lie == 'x': X, Y, Z = Y, -X, Z
            elif lie == 'z': X, Y, Z = X, -Z, Y
            if tilt: Y, Z = Y*e - Z*f, Y*f + Z*e # nods forward
            return X*c + Z*n, Y, -X*n + Z*c
        for i in range(self.n, len(P)): q = turn(*P[i]); P[i] = (x + q[0]*k, y + q[1]*k, z + q[2]*k)
        for i in range(self.l, len(LEAF)): p, u, v, l, kd = LEAF[i]; LEAF[i] = (np.array(turn(*p))*k + (x, y, z), np.array(turn(*u))*k, np.array(turn(*v))*k, l, kd)
def shade(t, k): return tuple(cl(q*k, 0, 1) for q in t)
def jitter(x, z, a=.05): r = math.sin(x*12.9898 + z*78.233)*43758.5453; return 1 + ((r - math.floor(r)) - .5)*2*a
WAYS = {'+x': ((0, 0, -1), (0, 1, 0)), '-x': ((0, 0, 1), (0, 1, 0)), '+z': ((1, 0, 0), (0, 1, 0)), '-z': ((-1, 0, 0), (0, 1, 0)), '+y': ((1, 0, 0), (0, 0, -1)), '-y': ((1, 0, 0), (0, 0, 1))}
NORM = {'+x': (1, 0, 0), '-x': (-1, 0, 0), '+z': (0, 0, 1), '-z': (0, 0, -1), '+y': (0, 1, 0), '-y': (0, -1, 0)}
def rect(w, at, u0, u1, v0, v1, lay, t, d=6., g=0, uv=None, ch=None, size=None): # a flat piece on the plane w = at; u, v along WAYS (as numbers of the world)
    du, dv = np.array(WAYS[w][0], float), np.array(WAYS[w][1], float); n = np.abs(np.array(NORM[w], float)); o = n*at; p = [o + du*a + dv*b for a, b in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
    k = size or SIZE.get(lay, 1.); q = uv or [(a/k, b/k) for a, b in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]; W, HH = u1 - u0, v1 - v0
    if ch is None: c = chart(W, HH, d); st = [(0, 0), (W, 0), (W, HH), (0, HH)]
    else: c, a0, b0 = ch; st = [(a - a0, b - b0) for a, b in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
    quad(p, q, st, c, t, L[lay], g)
def block(x0, x1, y0, y1, z0, z1, lay, t, d=5., faces='+x-x+z-z+y', g=0, uv01=False, ch=None): # a small extra box, all sides on charts of their own
    for w in [faces[i:i + 2] for i in range(0, len(faces), 2)]:
        a = {'+x': (x1, -z1, -z0, y0, y1), '-x': (x0, z0, z1, y0, y1), '+z': (z1, x0, x1, y0, y1), '-z': (z0, -x1, -x0, y0, y1), '+y': (y1, x0, x1, -z1, -z0), '-y': (y0, x0, x1, z0, z1)}[w]
        rect(w, *a, lay, t, d, g, uv=[(0, 0), (1, 0), (1, 1), (0, 1)] if uv01 else None, ch=ch)
def lathe(x, z, prof, lay, t, n=12, d=5., turn=0., wrap=None, a0=0, a1=2*math.pi, g=0): # profile: [(radius, height)] from the bottom up
    k = SIZE.get(lay, 1.); R = max(r for r, _ in prof); s = [0.]
    for (r0, y0), (r1, y1) in zip(prof, prof[1:]): s.append(s[-1] + math.hypot(r1 - r0, y1 - y0))
    W = R*(a1 - a0); big = min(2*sorted(r for r, _ in prof)[len(prof)//2], max(s[-1], R)); c = chart(W, s[-1], d, big); rep = wrap or max(1, round(W/k)); own = NOW[0] is None
    def turned(q_, n):
        an = [a0 + (a1 - a0)*i/n for i in range(n + 1)]
        for j, m in zip(q_, q_[1:]):
            (r0, y0), (r1, y1) = prof[j], prof[m]
            for i in range(n):
                a, b = -an[i] + turn, -an[i + 1] + turn; f = lambda r, y, q: (x + r*math.cos(q), y, z + r*math.sin(q))
                p = [f(r0, y0, a), f(r0, y0, b), f(r1, y1, b), f(r1, y1, a)]; u = [i/n*rep, (i + 1)/n*rep]; st = [(W*i/n, s[j]), (W*(i + 1)/n, s[j]), (W*(i + 1)/n, s[m]), (W*i/n, s[m])]; q = [(u[0], s[j]/k), (u[1], s[j]/k), (u[1], s[m]/k), (u[0], s[m]/k)]
                if r1 < 1e-3: tri(p[:3], q[:3], st[:3], c, t, L[lay], g)
                elif r0 < 1e-3: tri([p[0], p[2], p[3]], [q[0], q[2], q[3]], [st[0], st[2], st[3]], c, t, L[lay], g)
                else: quad(p, q, st, c, t, L[lay], g)
    full_ = list(range(len(prof))); less = plain(prof, max(.09*R, .05)); m_ = n if n < 7 else max(5, n//2) if n < 16 else n*3//5
    if own and big > .25 and (len(less) < len(full_) or m_ < n) and n*len(full_) > 14:
        with size(.24): turned(full_, n)
        with size(9., 1): turned(less, m_)
    else: turned(full_, n)
def plain(p, e): # the corners of a line that matter if a mistake of e is allowed
    def cut(a, b):
        if b - a < 2: return []
        (x0, y0), (x1, y1) = p[a], p[b]; l = math.hypot(x1 - x0, y1 - y0) or 1e-9; m = max(range(a + 1, b), key=lambda i: abs((x1 - x0)*(p[i][1] - y0) - (y1 - y0)*(p[i][0] - x0))/l); return [] if abs((x1 - x0)*(p[m][1] - y0) - (y1 - y0)*(p[m][0] - x0))/l < e else cut(a, m) + [m] + cut(m, b)
    return [0] + cut(0, len(p) - 1) + [len(p) - 1]
def disc(x, y, z, r, lay, t, n=12, d=5., r0=0, g=0): # a flat round top
    c = chart(2*r, 2*r, d); k = SIZE.get(lay, 1.); f = lambda q, a: ((x + q*math.cos(a), y, z + q*math.sin(a)), ((x + q*math.cos(a))/k, -(z + q*math.sin(a))/k), (r + q*math.cos(a), r - q*math.sin(a)))
    for i in range(n):
        a, b = -2*math.pi*i/n, -2*math.pi*(i + 1)/n; A, B, C, D = f(r, a), f(r, b), f(r0, b), f(r0, a)
        if r0: quad([A[0], B[0], C[0], D[0]], [A[1], B[1], C[1], D[1]], [A[2], B[2], C[2], D[2]], c, t, L[lay], g)
        else: tri([A[0], B[0], C[0]], [A[1], B[1], C[1]], [A[2], B[2], C[2]], c, t, L[lay], g)

# ---------------------------------------------------------------- the faces of a solid that somebody can see
def faces(s, ways=('+x', '-x', '+z', '-z', '+y', '-y'), cuts=()):
    x0, x1, y0, y1, z0, z1 = s['x0'], s['x1'], s['y0'], s['y1'], s['z0'], s['z1']; out = []
    for w in ways:
        at, u0, u1, v0, v1 = {'+x': (x1, -z1, -z0, y0, y1), '-x': (x0, z0, z1, y0, y1), '+z': (z1, x0, x1, y0, y1), '-z': (z0, -x1, -x0, y0, y1), '+y': (y1, x0, x1, -z1, -z0), '-y': (y0, x0, x1, z0, z1)}[w]
        ax = w[1]; sg = 1 if w[0] == '+' else -1; bx = [x0, x1, z0, z1]
        if ax == 'x': bx = [at - .02, at + .02, z0, z1]
        if ax == 'z': bx = [x0, x1, at - .02, at + .02]
        U, V, cand = {u0, u1}, {v0, v1}, []
        for o in near(*bx):
            if o is s or o['x1'] < bx[0] or o['x0'] > bx[1] or o['z1'] < bx[2] or o['z0'] > bx[3]: continue
            lo, hi = {'x': (o['x0'], o['x1']), 'y': (o['y0'], o['y1']), 'z': (o['z0'], o['z1'])}[ax]
            if lo > at + .011 or hi < at - .011 or o.get('a') or o['soft'] or (w == '+y' and o.get('prop')): continue
            a, b, c, d = {'+x': (-o['z1'], -o['z0'], o['y0'], o['y1']), '-x': (o['z0'], o['z1'], o['y0'], o['y1']), '+z': (o['x0'], o['x1'], o['y0'], o['y1']), '-z': (-o['x1'], -o['x0'], o['y0'], o['y1']), '+y': (o['x0'], o['x1'], -o['z1'], -o['z0']), '-y': (o['x0'], o['x1'], o['z0'], o['z1'])}[w]
            if b <= u0 + .001 or a >= u1 - .001 or d <= v0 + .001 or c >= v1 - .001: continue
            cand.append((o, a, b, c, d, lo, hi)); U |= {cl(a, u0, u1), cl(b, u0, u1)}; V |= {cl(c, v0, v1), cl(d, v0, v1)}
        for a, b in cuts:
            if a == 'v' and ax != 'y' and v0 < b < v1: V.add(b)
            if a == 'x' and w in ('+z', '+y', '-y') and u0 < b < u1: U.add(b)
            if a == 'z' and w == '+y' and v0 < -b < v1: V.add(-b)
        us = sorted(U); vs = sorted(V); us = [q for i, q in enumerate(us) if i == 0 or q - us[i - 1] > .004]; vs = [q for i, q in enumerate(vs) if i == 0 or q - vs[i - 1] > .004]; us[-1] = u1; vs[-1] = v1
        ok = np.ones((len(us) - 1, len(vs) - 1), bool); du, dv = WAYS[w]; e = at + sg*.012
        for i in range(len(us) - 1):
            for j in range(len(vs) - 1):
                um, vm = (us[i] + us[i + 1])/2, (vs[j] + vs[j + 1])/2
                def W(u, v): q = [du[k]*u + dv[k]*v for k in range(3)]; q['xyz'.index(ax)] = e; return q
                for o, a, b, c, d, lo, hi in cand:
                    if not (a - .002 <= um <= b + .002 and c - .002 <= vm <= d + .002): continue
                    if o['k'] == 'b' and lo - .001 <= e <= hi + .001: ok[i, j] = False; break
                    if o['k'] != 'b' and all(inside(o, *W(u, v)) for u in (us[i] + .004, us[i + 1] - .004) for v in (vs[j] + .004, vs[j + 1] - .004)): ok[i, j] = False; break
                    if o['k'] == 'b' and o['i'] < s['i'] and abs((hi if sg > 0 else lo) - at) < .0011: ok[i, j] = False; break # two in the same plane: only one is drawn
        # join what belongs together
        done = ~ok
        for j in range(ok.shape[1]):
            for i in range(ok.shape[0]):
                if done[i, j]: continue
                a = i
                while a + 1 < ok.shape[0] and not done[a + 1, j]: a += 1
                b = j
                while b + 1 < ok.shape[1] and not done[i:a + 1, b + 1].any(): b += 1
                done[i:a + 1, j:b + 1] = True; out.append((w, at, us[i], us[a + 1], vs[j], vs[b + 1]))
    return out
def spot(w, at, u, v, e=0.): # a point on such a face, e metres in front of it
    du, dv = WAYS[w]; n = NORM[w]; q = [du[k]*u + dv[k]*v for k in range(3)]; q['xyz'.index(w[1])] = at; return tuple(q[k] + n[k]*e for k in range(3))
def split(a, b, m): n = max(1, math.ceil((b - a)/m - 1e-6)); return [(a + (b - a)*i/n, a + (b - a)*(i + 1)/n) for i in range(n)]


# ---------------------------------------------------------------- shapes that are not straight
def flat(p, lay, t, d=5., uv=None, g=0, size=None, c=None): # a flat piece with three or more corners, counter-clockwise from outside, on a chart of its own
    p = [np.array(q, float) for q in p]; o = p[0]; u = p[1] - p[0]; u = u/(np.linalg.norm(u) or 1); n = np.zeros(3)
    for i in range(1, len(p) - 1): n += np.cross(p[i] - o, p[i + 1] - o)
    n /= np.linalg.norm(n) or 1; v = np.cross(n, u); q = [(float((e - o) @ u), float((e - o) @ v)) for e in p]; a0, b0 = min(e[0] for e in q), min(e[1] for e in q); st = [(a - a0, b - b0) for a, b in q]; k = size or SIZE.get(lay, 1.)
    if c is None: c = chart(max(e[0] for e in st), max(e[1] for e in st), d)
    if uv is None: # like the walls: up is up, on the floor north is up
        h = np.array([0, 1., 0]) if abs(n[1]) < .8 else np.array([0, 0, -1.]); h = h - n*(h @ n); h /= np.linalg.norm(h); r = np.cross(h, n); uv = [(float(e @ r)/k, float(e @ h)/k) for e in p]
    p = [tuple(e) for e in p]
    if len(p) == 4: return quad(p, uv, st, c, t, L[lay], g)
    pick = lambda i: t[i] if isinstance(t, list) else t
    for i in range(1, len(p) - 1): j = (0, i, i + 1); tri([p[e] for e in j], [uv[e] for e in j], [st[e] for e in j], c, [pick(e) for e in j], L[lay], g)
def frus(x0, x1, z0, z1, y0, X0, X1, Z0, Z1, y1, lay, t, d=5., faces='+x-x+z-z+y', uv01=False): # a box whose top is smaller or larger than its bottom
    a = {'+x': [(x1, y0, z1), (x1, y0, z0), (X1, y1, Z0), (X1, y1, Z1)], '-x': [(x0, y0, z0), (x0, y0, z1), (X0, y1, Z1), (X0, y1, Z0)], '+z': [(x0, y0, z1), (x1, y0, z1), (X1, y1, Z1), (X0, y1, Z1)], '-z': [(x1, y0, z0), (x0, y0, z0), (X0, y1, Z0), (X1, y1, Z0)], '+y': [(X0, y1, Z1), (X1, y1, Z1), (X1, y1, Z0), (X0, y1, Z0)], '-y': [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)]}
    for w in [faces[i:i + 2] for i in range(0, len(faces), 2)]: flat(a[w], lay, t, d, uv=[(0, 0), (1, 0), (1, 1), (0, 1)] if uv01 else None)
def loft(rings, lay, t, d=5., caps='', dark=None, big=None, wrap=None): # skins between rings of points [(z, [(x, y), ...])], each ring counter-clockwise when somebody looks at it from +z
    k = SIZE.get(lay, 1.); n = len(rings[0][1]); per = max(sum(math.dist(r[j], r[(j + 1) % n]) for j in range(n)) for _, r in rings); s = [0.]
    for (z0, r0), (z1, r1) in zip(rings, rings[1:]): s.append(s[-1] + max(.02, abs(z1 - z0), max(math.dist(a, b) for a, b in zip(r0, r1))))
    c = chart(per, s[-1], d, big or min(per/3, s[-1])); base = rings[len(rings)//2][1]; q = [0.]
    for j in range(n): q.append(q[-1] + math.dist(base[j], base[(j + 1) % n]))
    q = [e*per/q[-1] for e in q]; f = (wrap or per/k)/per
    for i in range(len(rings) - 1):
        (z0, r0), (z1, r1) = rings[i], rings[i + 1]
        for j in range(n):
            m = (j + 1) % n; p = [(*r1[j], z1), (*r0[j], z0), (*r0[m], z0), (*r1[m], z1)]; st = [(q[j], s[i + 1]), (q[j], s[i]), (q[j + 1], s[i]), (q[j + 1], s[i + 1])]; col = t(j, i) if callable(t) else t; quad(p, [(a*f, b/k) for a, b in st], st, c, shade(col, dark[j]) if dark else col, L[lay])
    for e in caps: z, r = rings[-1] if e == '+' else rings[0]; r = r if e == '+' else r[::-1]; flat([(x, y, z) for x, y in r], lay, t(-1, 0) if callable(t) else t, d)
def ring(w, b, t, c, e=None): e = c if e is None else e; return [(-w + e, b), (w - e, b), (w, b + e), (w, t - c), (w - c, t), (-w + c, t), (-w, t - c), (-w, b + e)] # a box with its corners cut off, for loft
def glass(p, t=(.10, .13, .17), out=.012, inset=0., g=0): # a dark pane in front of a flat piece, a little lighter at the top
    p = [np.array(q, float) for q in p]; n = np.cross(p[1] - p[0], p[2] - p[0]); n /= np.linalg.norm(n) or 1; m = sum(p)/4; p = [e + (m - e)*inset + n*out for e in p]; flat(p, 'plain', [t, t, shade(t, 2.1), shade(t, 2.1)], 5., g=g)
def wheel(x, y, z, r, w, hub=(.62, .60, .56), n=10, both=False): # stands along z, turns around x; its outside looks to +x if w > 0
    with at(x, y, z, lie='x'):
        a, b = (0, w) if w > 0 else (w, 0); lathe(0, 0, [(r*.96, a), (r, a + .03), (r, b - .03), (r*.96, b)], 'plain', (.10, .10, .10), n, 4.); up = w > 0
        for top_ in ((True, False) if both else (up,)):
            y0 = b if top_ else a; sg = 1 if top_ else -1
            for r0, r1, h, c in ((r*.96, r*.62, 0, (.12, .12, .12)), (r*.62, 0., -.03, hub)): # tyre and rim
                ch = chart(2*r0, 2*r0, 4., 2*r0)
                for i in range(n):
                    e0, e1 = 2*math.pi*i/n, 2*math.pi*(i + 1)/n; f = lambda q, e, yy: (q*math.cos(e), yy, -q*math.sin(e)); q = [f(r0, e0, y0 + sg*h), f(r0, e1, y0 + sg*h), f(r1, e1, y0 + sg*h), f(r1, e0, y0 + sg*h)]; st = [(r0 + e[0], r0 + e[2]) for e in q]; uv = [(e[0], e[2]) for e in q]
                    if not top_: q, st, uv = q[::-1], st[::-1], uv[::-1]
                    if r1: quad(q, uv, st, ch, c, L['plain'])
                    else: j = (0, 1, 2) if top_ else (1, 2, 3); tri([q[e] for e in j], [uv[e] for e in j], [st[e] for e in j], ch, c, L['plain'])
