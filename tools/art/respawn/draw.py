"""The tools every part of the city is drawn with: solids to ask about, points, faces and charts (rectangles on the map of light)."""
import json, math, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import numpy as np
from look import *
OUT = os.environ.get('OUT', H + '/../out/respawn/') + '/'
M = json.load(open(OUT + 'map.json')); S = M['S']; F = M['F']
rng = np.random.default_rng(7); cl = lambda x, a, b: max(a, min(b, x))
for i, s in enumerate(S): s['i'] = i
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
def inside(s, x, y, z, e=.0):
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
        if s['x0'] <= x <= s['x1'] and s['z0'] <= z <= s['z1'] and (s['k'] != 'c' or (x - s['x'])**2 + (z - s['z'])**2 <= s['r']**2): t = top(s, x, z); b = max(b, t) if t <= y else b
    return b
ROOMS = [d for d in M['DECOR'] if d['n'] == 'room']; HAV = (-25.4, 25.4, -81.4, -38.6)
def indoors(x, y, z):
    if HAV[0] < x < HAV[1] and HAV[2] < z < HAV[3] and 0 < y < 2*F - .3 and not (-10 < x < 10 and -70 < z < -50): return 'haveli'
    for d in ROOMS:
        if d['x0'] + .3 < x < d['x1'] - .3 and d['z0'] + .3 < z < d['z1'] - .3 and d['y0'] <= y < d['y1'] - .2: return 'room'
    return None

# ---------------------------------------------------------------- the mesh. A chart is a rectangle on the light map, in metres
P, UV, ST, CH, TI, LA, GL, IX = [], [], [], [], [], [], [], []; CHART = [] # [width, height, points per metre]
def chart(w, h, d=6.): CHART.append([max(w, .02), max(h, .02), d]); return len(CHART) - 1
def pt(p, uv, st, c, t, l, g=0): P.append(p); UV.append(uv); ST.append(st); CH.append(c); TI.append(t); LA.append(l); GL.append(g); return len(P) - 1
def quad(p, uv, st, c, t, l, g=0): # four corners, counter-clockwise from outside. t: one colour or four
    k = [pt(p[i], uv[i], st[i], c, t[i] if isinstance(t, list) else t, l, g) for i in range(4)]; IX.append((k[0], k[1], k[2])); IX.append((k[0], k[2], k[3]))
def tri(p, uv, st, c, t, l, g=0): IX.append(tuple(pt(p[i], uv[i], st[i], c, t, l, g) for i in range(3)))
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
    W = R*(a1 - a0); c = chart(W, s[-1], d); rep = wrap or max(1, round(W/k)); an = [a0 + (a1 - a0)*i/n for i in range(n + 1)]
    for j in range(len(prof) - 1):
        (r0, y0), (r1, y1) = prof[j], prof[j + 1]
        for i in range(n):
            a, b = -an[i] + turn, -an[i + 1] + turn; f = lambda r, y, q: (x + r*math.cos(q), y, z + r*math.sin(q))
            p = [f(r0, y0, a), f(r0, y0, b), f(r1, y1, b), f(r1, y1, a)]; u = [i/n*rep, (i + 1)/n*rep]; st = [(W*i/n, s[j]), (W*(i + 1)/n, s[j]), (W*(i + 1)/n, s[j + 1]), (W*i/n, s[j + 1])]; q = [(u[0], s[j]/k), (u[1], s[j]/k), (u[1], s[j + 1]/k), (u[0], s[j + 1]/k)]
            if r1 < 1e-3: tri(p[:3], q[:3], st[:3], c, t, L[lay], g)
            elif r0 < 1e-3: tri([p[0], p[2], p[3]], [q[0], q[2], q[3]], [st[0], st[2], st[3]], c, t, L[lay], g)
            else: quad(p, q, st, c, t, L[lay], g)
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
            if lo > at + .011 or hi < at - .011: continue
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

