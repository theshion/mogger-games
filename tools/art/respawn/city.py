"""The city of No Respawn as one light mesh for the phones, from the same numbers the game plays with.
OUT=folder with map.json (node map.mjs)   python city.py   ->  city.npz (points, faces, places on the light map) and city.json (cloth, water, lamps, trees)"""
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
    for a in range(int((s['x0'] + 119.9)//CELL), int((s['x1'] + 120.1)//CELL) + 1):
        for b in range(int((s['z0'] + 119.9)//CELL), int((s['z1'] + 120.1)//CELL) + 1): GRID.setdefault((a, b), []).append(s)
def near(x0, x1, z0, z1):
    seen = {}
    for a in range(int((x0 + 119.9)//CELL), int((x1 + 120.1)//CELL) + 1):
        for b in range(int((z0 + 119.9)//CELL), int((z1 + 120.1)//CELL) + 1):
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
    for s in GRID.get((int((x + 120)//CELL), int((z + 120)//CELL)), ()):
        if s is not skip and (small or not s.get('prop')) and inside(s, x, y, z): return True
    return False
def floor(x, y, z): # the floor below a point
    b = -99.
    for s in GRID.get((int((x + 120)//CELL), int((z + 120)//CELL)), ()):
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

# ---------------------------------------------------------------- floors look different in every quarter: [x0, x1, z0, z1, layer, tint]
AREAS = [(-76, -38.4, -50.2, 29.6, 'grass', (.80, .80, .56)), (-86, -34.6, 30.4, 86, 'earth', (.90, .76, .60)), (-86, -76, -62, 30, 'earth', (.86, .72, .56)), (38, 92, -86, 36, 'cobble', (.84, .72, .58)), (34, 92, 36, 92, 'cobble', (.78, .72, .66)), (-34, 34, 41, 92, 'check', (.94, .86, .76)), (-25.4, 25.4, -81.4, -38.6, 'marble', (.92, .87, .80)), (-40, 40, -92, 41, 'pave', (.90, .80, .67))]
PATHS = [(-60.6, -55.4, -50.2, 29.6), (-76, -38.4, -14.6, -9.4), (-76, -38.4, -50.2, -47.6), (-76, -38.4, 26.6, 29.6), (-41.4, -38.4, -50.2, 29.6), (-76, -73.6, -50.2, 29.6)]
def area(x, z):
    for a, b, c, d in PATHS:
        if a <= x <= b and c <= z <= d: return 'pave', (.88, .76, .62)
    for a, b, c, d, l, t in AREAS:
        if a <= x <= b and c <= z <= d: return l, t
    return 'pave', TINT['pave']
GCUT = [('x', q) for a in [r[:4] for r in AREAS] + PATHS for q in a[:2]] + [('z', q) for a in [r[:4] for r in AREAS] + PATHS for q in a[2:4]]
PAINT = {'cream', 'blue', 'rose', 'ochre'}
def density(s, w, x, y, z): # points of light a metre: fine where people walk, coarse far away
    if s.get('back') or abs(x) > 86.5 or abs(z) > 86.5: return 2.2
    if s.get('house') and y > 2*F: return 3.5
    return 7. if s.get('ground') else 5.5
def material(s, w, x, y, z): # layer and colour of one face, seen from outside at this point
    m = s['m']; t = TINT[m]; lay = MAT[m]; j = jitter(s['x0'], s['z0']); wall = w[1] != 'y'
    if s.get('ground') and w == '+y': l, t = area(x, z); return l, shade(t, 1)
    if s.get('edge') and wall: m = s['edge']; t = TINT[m]; lay = MAT[m]
    if m in PAINT:
        q = indoors(x, y, z)
        if q and wall and not s.get('rail'): t = TINT['cream'] if q == 'room' else (.90, .84, .74); m = 'cream'
        if s.get('house') or s.get('back'): lay = 'old' if jitter(s['x1'], s['z1'], 1) > 1.25 else lay
        t = shade(t, j)
    elif m == 'roof' and w == '-y': lay, t = 'wood', (.70, .54, .40)
    elif m == 'pave' and w == '-y': lay, t = 'plaster', (.90, .84, .74)
    elif m == 'pave' and y > 1 and w == '+y': lay, t = 'check', (.90, .80, .68)
    elif m in ('sand', 'step') and s.get('tier') and w == '+y': lay = 'step'
    elif m == 'wood': t = shade(t, jitter(s['x0'], s['z0'], .16))
    return lay, t
def deck(w, at, u0, u1, v0, v1, s): # one visible piece of a solid, cut into handy sizes
    wall = w[1] != 'y'; m = s['m']; big = 14 if s.get('back') else 8.
    for a, b in split(u0, u1, big):
        for c, d in split(v0, v1, big):
            q = spot(w, at, (a + b)/2, (c + d)/2, .06); lay, t = material(s, w, *q); de = density(s, w, *q)
            if lay == 'plaster' and wall and c < s['y0'] + .99 and d <= s['y0'] + 1.01 and s['y1'] - s['y0'] > 2.4: t = dado(t, s, q)
            rect(w, at, a, b, c, d, lay, t, de)
def dado(t, s, q): # the lower metre is painted darker
    k = jitter(s['x0']*3, s['z0'], 1); return (t[0]*.80, t[1]*.60, t[2]*.50) if k > 1.1 else (t[0]*.52, t[1]*.62, t[2]*.78) if k > .55 else shade(t, .72)

# ---------------------------------------------------------------- steps
def stairs(s):
    ax = s['ax']; up = s['yb'] > s['ya']; run = (s['x1'] - s['x0']) if ax == 'x' else (s['z1'] - s['z0']); rise = abs(s['yb'] - s['ya']); n = max(2, round(rise/.2)); lay = MAT[s['m']]; t = shade(TINT[s['m']], jitter(s['x0'], s['z0'], .03)); lo = min(s['ya'], s['yb']); k = SIZE[lay]
    A, B = (s['x0'], s['x1']) if ax == 'x' else (s['z0'], s['z1']); C, D = (s['z0'], s['z1']) if ax == 'x' else (s['x0'], s['x1']); w = D - C; c = chart(w, run + rise, 6.); r, h = run/n, rise/n; q = 0.
    def at(l, y, v): a = A + l if up else B - l; return (a, y, v) if ax == 'x' else (v, y, a)
    flip = (ax == 'x') == up # which side is left when going up
    a, b = (C, D) if flip else (D, C)
    for i in range(n):
        y0, y1 = lo + i*h, lo + (i + 1)*h; l0, l1 = i*r, (i + 1)*r
        quad([at(l0, y0, a), at(l0, y0, b), at(l0, y1, b), at(l0, y1, a)], [(0, q/k), (w/k, q/k), (w/k, (q + h)/k), (0, (q + h)/k)], [(0, q), (w, q), (w, q + h), (0, q + h)], c, shade(t, .86), L[lay]); q += h
        quad([at(l0, y1, a), at(l0, y1, b), at(l1, y1, b), at(l1, y1, a)], [(0, q/k), (w/k, q/k), (w/k, (q + r)/k), (0, (q + r)/k)], [(0, q), (w, q), (w, q + r), (0, q + r)], c, t, L[lay]); q += r
    for v, right in ((a, False), (b, True)): # both sides, if they are open
        o = .02 if v == max(a, b) else -.02; mid = at(run*.5, lo + rise*.25, v + o)
        if full(*mid) and full(*at(run*.85, lo + rise*.7, v + o)) and full(*at(run*.2, lo + rise*.08, v + o)): continue
        base = max(s['y0'], lo - .3) if s.get('thin') else s['y0']; c = chart(run, lo + rise - base, 4.); f = lambda l, y: ((l/k, y/k), (l, y - base))
        def face(p):
            q = [at(l, y, v) for l, y in p]; g = [f(l, y) for l, y in p]
            if right: q, g = q[::-1], g[::-1]
            (quad if len(p) == 4 else tri)(q, [e[0] for e in g], [e[1] for e in g], c, t, L[lay])
        if s.get('thin'): face([(run, lo + rise - .3), (0, lo - .3 + .0), (0, lo), (run, lo + rise)])
        elif lo - base > .01: face([(run, base), (0, base), (0, lo), (run, lo + rise)])
        else: face([(run, base), (0, base), (run, lo + rise)])
        for i in range(n): face([(l1 := (i + 1)*r, lo + (i + 1)*h), (i*r, lo + i*h), (i*r, lo + (i + 1)*h)])
    end = at(run + .02, lo + rise*.5, (C + D)/2)
    if not full(*end) and not s.get('thin'):
        w_ = ('+' if up else '-') + ax; rect(w_, A + run if up else B - run, *((-s['z1'], -s['z0']) if w_ == '+x' else (s['z0'], s['z1']) if w_ == '-x' else (s['x0'], s['x1']) if w_ == '+z' else (-s['x1'], -s['x0'])), s['y0'], lo + rise, lay, t, 5.)
    if s.get('thin'): # from below
        c = chart(w, math.hypot(run, rise), 3.); z_ = math.hypot(run, rise); quad([at(0, lo - .3, b), at(0, lo - .3, a), at(run, lo + rise - .3, a), at(run, lo + rise - .3, b)], [(0, 0), (w/k, 0), (w/k, z_/k), (0, z_/k)], [(0, 0), (w, 0), (w, z_), (0, z_)], c, shade(t, .8), L[lay])
def slope(s): # a ramp without steps
    ax = s['ax']; lay = MAT[s['m']]; t = TINT[s['m']]; k = SIZE.get(lay, 1.8); x0, x1, z0, z1, ya, yb = s['x0'], s['x1'], s['z0'], s['z1'], s['ya'], s['yb']; y = lambda x, z: top(s, x, z); w, h = (x1 - x0, z1 - z0); c = chart(w, h*1.1, 5.); p = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]
    quad([(a, y(a, b), b) for a, b in p], [(a/k, -b/k) for a, b in p] if ax == 'z' else [(b/k, a/k) for a, b in p], [(a - x0, z1 - b) for a, b in p], c, t, L[lay])
    if s.get('thin'):
        c = chart(w, h, 3.); q = p[::-1]; quad([(a, y(a, b) - .3, b) for a, b in q], [(a/k, -b/k) for a, b in q], [(a - x0, z1 - b) for a, b in q], c, shade(t, .8), L[lay])
        for u, sg in ((0, -1), (1, 1)):
            e = [(x0, z1 if sg > 0 else z0), (x1, z1 if sg > 0 else z0)] if ax == 'x' else [(x1 if sg > 0 else x0, z1), (x1 if sg > 0 else x0, z0)]
            if (sg < 0): e = e[::-1]
            l = math.dist(e[0], e[1]); c = chart(l, .3, 5.); quad([(e[0][0], y(*e[0]) - .3, e[0][1]), (e[1][0], y(*e[1]) - .3, e[1][1]), (e[1][0], y(*e[1]), e[1][1]), (e[0][0], y(*e[0]), e[0][1])], [(0, 0), (l/k, 0), (l/k, .16), (0, .16)], [(0, 0), (l, 0), (l, .3), (0, .3)], c, shade(t, .85), L[lay])

# ---------------------------------------------------------------- arches, frames, windows, doors, balconies. Everything on a wall: w, at, middle u, bottom v
def curve(w, h, n=9): # half of a pointed arch from the wall to the top
    a = [(-w/2 + w/2*(1 - math.cos(q)), h*math.sin(q)**.92) for q in np.linspace(0, math.pi/2, n)]; return a + [(-x, y) for x, y in a[-2::-1]]
def arch(way, at, t, a, b, y1, lay, tint, rise=None, deep=None): # fills the corners of an opening; the opening goes from a to b and up to y1
    w = b - a; h = rise or min(w*.46, 1.5); C = curve(w, h); m = (a + b)/2; k = SIZE[lay]; T = t/2
    for sg in (1, -1):
        f = ('+z' if sg > 0 else '-z') if way == 'x' else ('+x' if sg > 0 else '-x'); du = WAYS[f][0]; d = du[0] or du[2]; c = chart(w, h, 7.); fl = lambda u: m + u*d
        for (u0, v0), (u1, v1) in zip(C, C[1:]):
            q = [(u0, v0), (u1, v1), (u1, h), (u0, h)]; p = [((fl(u), y1 - h + v, at + sg*T) if way == 'x' else (at + sg*T, y1 - h + v, fl(u))) for u, v in q]; quad(p, [(u/k, v/k) for u, v in q], [(u + w/2, v) for u, v in q], c, tint, L[lay])
            n = 1 + .05/max(.1, math.hypot(u0, v0)) # the raised edge of the arch
    s = 0; l = sum(math.dist(p, q) for p, q in zip(C, C[1:])); c = chart(t, l, 7.)
    for (u0, v0), (u1, v1) in zip(C, C[1:]):
        e = math.dist((u0, v0), (u1, v1)); g = lambda u, v, z: (m + u, y1 - h + v, at + z) if way == 'x' else (at + z, y1 - h + v, m + u); p = [g(u0, v0, T), g(u0, v0, -T), g(u1, v1, -T), g(u1, v1, T)]
        if way == 'z': p = p[::-1]
        q = [(0, s), (t, s), (t, s + e), (0, s + e)]; q = q[::-1] if way == 'z' else q; quad(p, [(a_/k, b_/k) for a_, b_ in q], q, c, shade(tint, .9), L[lay]); s += e
class Wall: # draws on a wall: x to the right, y up, z out of it
    def __init__(self, w, at, u, v, wide, high, d=7.): self.w, self.at, self.u, self.v = w, at, u, v; self.c = chart(wide, high, d); self.o = (wide/2, 0.)
    def p(self, x, y, z): return spot(self.w, self.at, self.u + x, self.v + y, z)
    def face(self, x0, x1, y0, y1, z, lay, t, g=0, uv=None): k = SIZE.get(lay, 1.); q = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; quad([self.p(a, b, z) for a, b in q], uv or [(a/k, b/k) for a, b in q], [(a + self.o[0], b + self.o[1]) for a, b in q], self.c, t, L[lay], g)
    def bar(self, x0, x1, y0, y1, z, lay, t, z0=0., top=True, low=True, side=True): # a box standing out of the wall; its sides borrow the light of the front
        self.face(x0, x1, y0, y1, z, lay, t); k = SIZE.get(lay, 1.); st = lambda a, b: (a + self.o[0], b + self.o[1])
        def e(a, b, dark): quad([self.p(*a, z0), self.p(*b, z0), self.p(*b, z), self.p(*a, z)], [(0, 0), (math.dist(a, b)/k, 0), (math.dist(a, b)/k, (z - z0)/k), (0, (z - z0)/k)], [st(*a), st(*b), st(*b), st(*a)], self.c, shade(t, dark), L[lay])
        if low: e((x0, y0), (x1, y0), .6)
        if top: e((x1, y1), (x0, y1), 1.)
        if side: e((x0, y1), (x0, y0), .85); e((x1, y0), (x1, y1), .85)
    def pane(self, w, h, y, z, lay, t, g=0, tip=.36, uv01=True): # the inside of an opening with a pointed top
        C = curve(w, w*tip, 6); y1 = y + h - w*tip; q = lambda u, v: ((u/w + .5), (v - y)/h) if uv01 else (u/SIZE[lay], v/SIZE[lay]); st = lambda a, b: (a + self.o[0], b + self.o[1]); a = [(-w/2, y), (w/2, y), (w/2, y1), (-w/2, y1)]; quad([self.p(u, v, z) for u, v in a], [q(u, v) for u, v in a], [st(u, v) for u, v in a], self.c, t, L[lay], g)
        for (u0, v0), (u1, v1) in zip(C, C[1:]): a = [(0, y1), (u1, y1 + v1), (u0, y1 + v0)]; tri([self.p(u, v, z) for u, v in a], [q(u, v) for u, v in a], [st(u, v) for u, v in a], self.c, t, L[lay], g)
    def ring(self, w, h, y, z, e, lay, t, tip=.36): # the frame around it, from floor to floor
        r = w*tip; w -= .05; e += .025; C = [(-w/2, -h + r)] + curve(w, r - .02, 7) + [(w/2, -h + r)]; y1 = y + h - r; k = SIZE.get(lay, 1.); st = lambda a, b: (a + self.o[0], b + self.o[1]); s = 0
        def far(u, v): n = math.hypot(u, max(v, 0)) or 1; return (u + e*(u/n if v > 0 else math.copysign(1, u)), v + (e*max(v, 0)/n*1.25))
        for (u0, v0), (u1, v1) in zip(C, C[1:]):
            (a0, b0), (a1, b1) = far(u0, v0), far(u1, v1); l = math.dist((u0, v0), (u1, v1)); q = [(u0, v0), (u1, v1), (a1, b1), (a0, b0)]; uv = [(s/k, e/k), ((s + l)/k, e/k), ((s + l)/k, 0), (s/k, 0)]
            quad([self.p(u, y1 + v, z) for u, v in q], uv, [st(u, y1 + v) for u, v in q], self.c, t, L[lay])
            quad([self.p(a0, y1 + b0, 0), self.p(a0, y1 + b0, z), self.p(a1, y1 + b1, z), self.p(a1, y1 + b1, 0)], uv, [st(a0, y1 + b0), st(a0, y1 + b0), st(a1, y1 + b1), st(a1, y1 + b1)], self.c, shade(t, .8), L[lay])
            quad([self.p(u0, y1 + v0, z), self.p(u0, y1 + v0, -.05), self.p(u1, y1 + v1, -.05), self.p(u1, y1 + v1, z)], uv, [st(u0, y1 + v0), st(u0, y1 + v0), st(u1, y1 + v1), st(u1, y1 + v1)], self.c, shade(t, .7), L[lay]); s += l
WOODS = [(.24, .42, .50), (.45, .27, .17), (.20, .33, .56), (.55, .34, .20), (.30, .44, .34)]
def window(w, at, u, v, r, kind, trim, wood, lit):
    W = Wall(w, at, u, v - .3, 2.3, 2.6); g = lit
    if kind == 0: # arched with shutters that stand open
        W.pane(.86, 1.5, .5, .02, 'lattice', (1, 1, 1), g); W.ring(.86, 1.5, .5, .1, .13, 'carved', trim); W.bar(-.66, .66, .34, .48, .17, 'carved', trim)
        for sg in (-1, 1): W.bar(*sorted((sg*.58, sg*1.0)), .52, 1.62, .05, 'shutter', wood, side=False, low=False)
    elif kind == 1: # square with a stone roof over it
        W.face(-.5, .5, .5, 1.8, .02, 'lattice', (1, 1, 1), g, [(0, 0), (1, 0), (1, .8), (0, .8)]); W.bar(-.62, -.5, .42, 1.9, .1, 'plain', trim); W.bar(.5, .62, .42, 1.9, .1, 'plain', trim); W.bar(-.62, .62, 1.8, 1.92, .1, 'plain', trim); W.bar(-.78, .78, 1.94, 2.04, .42, 'carved', trim); W.bar(-.7, .7, .3, .42, .16, 'plain', trim)
    elif kind == 2: # small and high up
        W.pane(.5, .8, 1.1, .02, 'lattice', (.9, .9, .9), g); W.ring(.5, .8, 1.1, .07, .09, 'plain', trim)
    elif kind == 3: # two arches side by side
        for sg in (-1, 1): W.o = (1.15 + sg*.42, 0); W.u = u + sg*.42; W.pane(.62, 1.5, .5, .02, 'lattice', (1, 1, 1), g); W.ring(.62, 1.5, .5, .09, .1, 'carved', trim)
        W.o = (1.15, 0); W.u = u; W.bar(-.9, .9, .32, .47, .18, 'carved', trim); W.bar(-.95, .95, 2.2, 2.3, .3, 'carved', trim)
def doorway(w, at, u, v, kind, trim, wood):
    W = Wall(w, at, u, v, 3., 3.5)
    if kind == 0: W.pane(1.3, 2.5, .16, .03, 'door', wood); W.ring(1.3, 2.5, .16, .14, .2, 'carved', trim); W.bar(-1., 1., 0, .16, .3, 'step', TINT['step'])
    else: W.face(-1.2, 1.2, .1, 2.5, .03, 'shutter', wood, 0, [(0, 0), (1, 0), (1, 1), (0, 1)]); W.bar(-1.34, -1.2, 0, 2.6, .1, 'plain', trim); W.bar(1.2, 1.34, 0, 2.6, .1, 'plain', trim); W.bar(-1.4, 1.4, 2.5, 2.74, .16, 'wood', shade(wood, .8))
def balcony(w, at, u, v, trim, wood, lit): # a small covered balcony on brackets
    W = Wall(w, at, u, v - .5, 2.8, 3.6); D = .72; a = 1.; W.pane(.96, 2., .52, .02, 'lattice', (1, 1, 1), lit); W.bar(-a - .1, a + .1, .34, .52, D, 'carved', trim)
    for sg in (-1, 1):
        for x in (.72,): W.bar(*sorted((sg*x - .07, sg*x + .07)), .0, .34, D*.72, 'carved', trim); W.bar(*sorted((sg*x - .06, sg*x + .06)), -.24, .0, D*.36, 'carved', trim)
        W.bar(*sorted((sg*a - .06, sg*a + .06)), .52, 2.5, D, 'plain', trim, D - .12, top=False, low=False)
    W.face(-a, a, .52, 1.36, D, 'jali', trim); k = SIZE['jali']
    for sg in (-1, 1): q = [(sg*a, .52, 0), (sg*a, .52, D), (sg*a, 1.36, D), (sg*a, 1.36, 0)]; q = q if sg > 0 else q[::-1]; q = q[::-1]; quad([W.p(*e) for e in q], [(e[2]/k, e[1]/k) for e in q], [(e[0] + W.o[0], e[1]) for e in q], W.c, shade(trim, .85), L['jali'])
    W.bar(-a - .06, a + .06, 1.36, 1.46, D + .03, 'plain', trim, D - .12); W.bar(-a - .28, a + .28, 2.5, 2.62, D + .26, 'carved', trim)
    q = [(-a - .1, 2.62, D + .1), (a + .1, 2.62, D + .1), (a*.5, 3.05, .1), (-a*.5, 3.05, .1)]; quad([W.p(*e) for e in q], [(0, 0), (1, 0), (.8, .5), (.2, .5)], [(e[0] + W.o[0], e[1]) for e in q], W.c, trim, L['plain'])
    for sg in (-1, 1): q = [(sg*(a + .1), 2.62, D + .1), (sg*(a + .1), 2.62, 0), (sg*a*.5, 3.05, .1)]; q = q if sg > 0 else q[::-1]; tri([W.p(*e) for e in q], [(0, 0), (.5, 0), (.4, .4)], [(e[0] + W.o[0], e[1]) for e in q], W.c, shade(trim, .85), L['plain'])

def dress(s): # windows, doors, balconies and mouldings on a closed house
    x0, x1, z0, z1, y1 = s['x0'], s['x1'], s['z0'], s['z1'], s['y1']; rs = np.random.default_rng(int(abs(x0*31 + z0*17 + 9)*10)); trim = [(.95, .90, .82), (.93, .80, .62), (.90, .88, .86), (.80, .86, .92)][rs.integers(4)] if s['m'] != 'cream' else [(.86, .66, .50), (.62, .74, .88), (.93, .80, .62)][rs.integers(3)]
    wood = WOODS[rs.integers(len(WOODS))]; style = rs.integers(4); up = s.get('up'); far = s.get('back')
    for w in ('+x', '-x', '+z', '-z'):
        at, u0, u1 = {'+x': (x1, -z1, -z0), '-x': (x0, z0, z1), '+z': (z1, x0, x1), '-z': (z0, -x1, -x0)}[w]; l = u1 - u0
        q = spot(w, at, (u0 + u1)/2, 1, .3)
        if abs(q[0]) > 89 or abs(q[2]) > 89: continue
        n = max(1, int((l - .8)//(3.0 if not far else 3.6))); pitch = (l - .4)/n
        for f in range(int((y1 + .4)//F)):
            y = f*F
            if up and f == 0: continue
            if y + 3 > y1 + .6: continue
            ledge = [(a, b) for a, b in split(u0, u1, 6.) if not full(*spot(w, at, (a + b)/2, y + F - .1, .1)) and y + F - .05 <= y1 + .3]
            for a, b in ledge: e = min(y + F, y1); rect(w, at + (.12 if w[0] == '+' else -.12), a, b, e - .2, e, 'carved', trim, 4.); c = chart(b - a, .24, 3.); p = [spot(w, at, a, e, .12), spot(w, at, b, e, .12), spot(w, at, b, e, 0), spot(w, at, a, e, 0)]; quad(p, [(0, 0), (1, 0), (1, .1), (0, .1)], [(0, 0), (b - a, 0), (b - a, .12), (0, .12)], c, trim, L['plain']); p = [spot(w, at, b, e - .2, .12), spot(w, at, a, e - .2, .12), spot(w, at, a, e - .2, 0), spot(w, at, b, e - .2, 0)]; quad(p, [(0, 0), (1, 0), (1, .1), (0, .1)], [(b - a, .13), (0, .13), (0, .24), (b - a, .24)], c, shade(trim, .6), L['plain'])
            for i in range(n):
                u = u0 + .2 + pitch*(i + .5) + (rs.random() - .5)*.3; r = rs.random(); wide = 1.05
                free = lambda e, a=-wide, b=wide, c=.2, d=2.9: not any(full(*spot(w, at, u + p, y + q_, e)) for p in (a, a/2, 0, b/2, b) for q_ in np.arange(c, d, .45))
                if not free(.12): continue
                lit = 0 if rs.random() < .52 else int(120 + rs.random()*135)
                if f == 0 and not up:
                    if r < .42 and free(.8): doorway(w, at, u, floor(*spot(w, at, u, 1., .3)) if floor(*spot(w, at, u, 1., .3)) > -.5 else 0., int(rs.random() < .45), trim, wood)
                    elif r < .72: window(w, at, u, y + .55, rs, 1 if r < .55 else 2, trim, wood, lit)
                else:
                    g = floor(*spot(w, at, u, y + 1.6, .7)); deep = y - g
                    if not far and r < .3 and deep > 2.4 and free(.75, -1.2, 1.2, -.6, 3.): balcony(w, at, u, y + .5, trim, wood, lit)
                    elif r < .93: window(w, at, u, y + .5, rs, [0, 1, 3, 0][style] if r > .4 else 1 if style != 1 else 0, trim, wood, lit)
        # a pipe down the wall and a box of an air cooler here and there
        if not far and rs.random() < .6:
            u = u0 + .3 if rs.random() < .5 else u1 - .3
            if not full(*spot(w, at, u, 1.2, .12)) and not full(*spot(w, at, u, y1 - .5, .12)): q = spot(w, at, u, 0, .1); lathe(q[0], q[2], [(.05, max(0, floor(q[0], 1, q[2]))), (.05, y1)], 'metal', (.55, .5, .45), 5, 2.)

# ---------------------------------------------------------------- round things
LEAF = [] # cards of leaves: centre, two half sides, light 0..1, kind
def column(s):
    r, a, b, t = s['r'], s['y0'], s['y1'], TINT[s['m']]; lay = MAT[s['m']]; x, z = s['x'], s['z']; h = b - a; n = 8 if r < .25 else 12
    if h < 1.9: return lathe(x, z, [(r, a), (r, b)], lay, t, n)
    block(x - r*1.4, x + r*1.4, a, a + .16, z - r*1.4, z + r*1.4, lay, t, 5.); block(x - r*1.45, x + r*1.45, b - .14, b, z - r*1.45, z + r*1.45, lay, t, 5., '+x-x+z-z-y')
    lathe(x, z, [(r*1.32, a + .16), (r*1.32, a + .24), (r*1.05, a + .32), (r, a + .42), (r*.9, b - .62), (r*1.12, b - .56), (r*1.0, b - .5), (r*1.1, b - .36), (r*1.4, b - .14)], lay, t, n)
def dome(s):
    r, a, b, t = s['r'], s['y0'], s['y1'], TINT[s['m']]; h = b - a; lay = MAT[s['m']]; q = [(r, a), (r, a + .06*h)] + [(r*1.03*math.sin(math.pi*(.56 - .5*k))**.8*(1 - .12*k*k), a + .06*h + h*1.05*k**.92) for k in np.linspace(.06, .97, 10)]
    lathe(s['x'], s['z'], q + [(.05*r, a + h*1.13)], lay, t, 20); lathe(s['x'], s['z'], [(.05*r, a + h*1.1), (.11*r, a + h*1.18), (.03*r, a + h*1.25), (.07*r, a + h*1.31), (0, a + h*1.46)], 'carved', (.93, .74, .42), 8)
def tree(x, z, y, kind, big=1.):
    rs = np.random.default_rng(int(abs(x*7 + z*13)*10)); pink = (abs(x) < 2 and z < -50) or abs(x*3 + z*5) % 7 < 3.4;  t = TINT['bark']; h = 3.3*big; lx, lz = (rs.random(2) - .5)*.5; k = 8; ch = None
    q = [(.42, 0), (.3, .35), (.25, 1.4), (.21, 2.4), (.17, h)]; base = len(P); lathe(x, z, [(r*big, y + a) for r, a in q], 'bark', t, k)
    for i in range(base, len(P)): a = (P[i][1] - y)/h; P[i] = (P[i][0] + lx*a*a, P[i][1], P[i][2] + lz*a*a)
    blobs = []
    for i in range(6): # branches
        a = i*1.05 + rs.random()*.6; l = (1.3 + rs.random()*1.1)*big; up = .7 + rs.random()*.8; p0 = np.array([x + lx*.8, y + h*(.72 + .25*rs.random()), z + lz*.8]); p1 = p0 + np.array([math.cos(a)*l, up*big, math.sin(a)*l]); d = (p1 - p0)/np.linalg.norm(p1 - p0); u = np.cross(d, (0, 1, 0)); u /= np.linalg.norm(u); v = np.cross(u, d); c = chart(.4, l, 3.)
        for j in range(4): e = lambda q_, r, p: tuple(p + (u*math.cos(q_) + v*math.sin(q_))*r); m, n = j*math.pi/2, (j + 1)*math.pi/2; quad([e(n, .11*big, p0), e(m, .11*big, p0), e(m, .035*big, p1), e(n, .035*big, p1)], [(0, 0), (.3, 0), (.3, l), (0, l)], [(j*.1, 0), (j*.1 + .1, 0), (j*.1 + .1, l), (j*.1, l)], c, t, L['bark'])
        blobs.append((p1, 1.15*big*(.8 + rs.random()*.4)))
    blobs.append((np.array([x + lx, y + h + 1.5*big, z + lz]), 1.5*big)); blobs.append((np.array([x + lx, y + h + .6*big, z + lz]), 1.3*big))
    mid = np.mean([b[0] for b in blobs], 0)
    for c, r in blobs:
        for i in range(int(11*r*r) + 6): # cards on the outside of every clump
            d = rs.normal(size=3); d /= np.linalg.norm(d); d[1] = abs(d[1])*.9 - .25; p = c + d*r*(.62 + .4*rs.random())*(1, .75, 1); n = d*.7 + rs.normal(size=3)*.45; n /= np.linalg.norm(n); u = np.cross(n, (0, 1, .02)); u /= np.linalg.norm(u); w = np.cross(n, u); a = rs.random()*6.28; q = (.5 + .28*rs.random())*big
            U = (u*math.cos(a) + w*math.sin(a))*q; V = (-u*math.sin(a) + w*math.cos(a))*q; out = p - mid; LEAF.append((p, U, V, cl(.42 + .34*(p[1] - mid[1])/1.6 + .2*np.linalg.norm(out)/2.4, .1, 1), 2 if pink and rs.random() < .92 else int(rs.random() < .5)))
def bush(x, y, z, r, n=9, kind=0, seed=0): # a little plant from crossed cards
    rs = np.random.default_rng(int(abs(x*17 + z*5 + seed)*10)); bloom = .05 if r < .3 else (.75 if math.sin(x*1.7 + z*2.3) > .1 else .12)
    for i in range(n): a = rs.random()*6.28; d = np.array([math.cos(a), 0, math.sin(a)]); u = np.cross(d, (0, 1, 0))*r*(.55 + .3*rs.random()); v = (np.array([0, 1, 0]) + d*.5*(rs.random()))*r*(.6 + .3*rs.random()); p = np.array([x, y, z]) + d*r*.35*rs.random() + v; LEAF.append((p, u, v, .45 + .4*rs.random(), kind if kind else 2 if rs.random() < bloom else int(rs.random() < .5)))
def rounds(s):
    x, z, r, a, b, t = s['x'], s['z'], s['r'], s['y0'], s['y1'], TINT[s['m']]
    if s.get('vatrim'): return
    if s.get('col'): return column(s)
    if s.get('dome'): return dome(s)
    if s.get('tree'): return tree(x, z, a, s['tree'], 1.1 if a > .4 else 1.)
    if s.get('pot'): lathe(x, z, [(r*.62, a), (r*.98, a + (b - a)*.45), (r*.86, a + (b - a)*.8), (r*1.05, b), (r*.8, b), (r*.72, b - .1)], 'clay', shade(t, jitter(x, z, .12)), 10); disc(x, b - .1, z, r*.74, 'earth', (.35, .26, .2), 8); return bush(x, b - .1, z, r*1.7, 10)
    if s.get('vat'): return lathe(x, z, [(2., 0), (1.96, .8), (2.02, .95), (1.62, .95), (1.6, .3)], 'clay', (.90, .78, .66), 20)
    if s.get('fountain'): lathe(x, z, [(2.6, 0), (2.7, .1), (2.5, .5), (2.62, .7), (2.3, .7), (2.28, .2)], 'marble', TINT['marble'], 20); return lathe(x, z, [(.3, 2), (.9, 2.25), (.95, 2.33), (.8, 2.3), (.2, 2.15)], 'marble', TINT['marble'], 12)
    if s.get('boiler'): lathe(x, z, [(r, 0), (r, b), (r*.9, b + .12), (r*.3, b + .2)], 'metal', (.62, .46, .36), 16); return lathe(x + .5, z, [(.1, b), (.1, 3.45)], 'metal', (.4, .38, .36), 6)
    if s.get('tank'): q = [(r, a)]; [q.extend([(r, a + (b - a)*(k + .1)/4), (r*.955, a + (b - a)*(k + .3)/4), (r*.955, a + (b - a)*(k + .7)/4), (r, a + (b - a)*(k + .9)/4)]) for k in range(4)]; return lathe(x, z, q + [(r*.6, b + .16), (r*.35, b + .18), (r*.35, b + .3), (0, b + .3)], 'plain', (.16, .16, .18) if jitter(x, z, 1) > .8 else (.24, .34, .46), 14)
    if s.get('post'): return lathe(x, z, [(r, a), (r*.8, b)], 'wood', TINT['wood'], 6)
    if s.get('cafe'):
        disc(x, b, z, r, 'wood', (.72, .55, .38), 12); lathe(x, z, [(r, b - .05), (r, b)], 'wood', (.5, .38, .27), 12); lathe(x, z, [(.2, a), (.04, a + .05), (.04, b)], 'metal', (.3, .3, .3), 6)
        for i in range(3): q = i*2.1 + x; cx, cz = x + math.cos(q)*.95, z + math.sin(q)*.95; c = [(.80, .32, .24), (.20, .42, .55), (.90, .66, .24)][i]; block(cx - .2, cx + .2, a + .42, a + .47, cz - .2, cz + .2, 'plain', c, 4., '+x-x+z-z+y-y'); block(cx - .17, cx + .17, a, a + .42, cz - .17, cz + .17, 'plain', shade(c, .5), 3., '+x-x+z-z')
        return
    if s.get('fort'):
        for i in range(12): pass
        lathe(x, z, [(r + .7, a), (r + .12, a + 2.2), (r, b - .6), (r + .15, b - .55), (r + .15, b - .3), (r, b - .25), (r, b)], 'sand', TINT['sand'], 28); return disc(x, b + .012, z, r, 'pave', TINT['pave'], 28)
    lathe(x, z, [(r, a), (r, b)], MAT[s['m']], t, 14); disc(x, b, z, r, MAT[s['m']], t, 14)

# ---------------------------------------------------------------- boxes with something special about them
SPICE = [(.93, .62, .10), (.80, .20, .12), (.72, .36, .12), (.95, .80, .36), (.42, .50, .18), (.60, .12, .20), (.90, .42, .14), (.30, .22, .16)]
def coping(s, h=.12, e=.08, lay='carved', t=None): # a stone cap on top of a low wall
    t = t or TINT.get(s['m'], (.9, .8, .7)); x0, x1, z0, z1, y = s['x0'] - e, s['x1'] + e, s['z0'] - e, s['z1'] + e, s['y1']
    if full((x0 + x1)/2, y + .05, (z0 + z1)/2, s): return
    block(x0, x1, y - h, y + .03, z0, z1, lay, t, 5., '+x-x+z-z+y-y')
def merlons(s):
    lx, lz = s['x1'] - s['x0'], s['z1'] - s['z0']; t = TINT[s['m']] if s['m'] != 'rose' else (.93, .72, .62); a, b = (s['x0'], s['x1']) if lx > lz else (s['z0'], s['z1']); n = max(1, round((b - a)/1.25)); y = s['y1']; e = .02
    for i in range(n):
        m = a + (b - a)*(i + .5)/n; c = chart(1.2, 1.1, 5.); k = SIZE['sand']
        for sg in (1, -1): # a rounded tooth: front and back
            at = (s['z1'] - e if sg > 0 else s['z0'] + e) if lx > lz else (s['x1'] - e if sg > 0 else s['x0'] + e); pr = [(-.42, 0), (.42, 0), (.42, .38), (0, .74), (-.42, .38)]; q = [((m + u*sg, y + v, at) if lx > lz else (at, y + v, m - u*sg)) for u, v in pr]; uv = [(u/k, v/k) for u, v in pr]; st = [(u + .6, v) for u, v in pr]
            quad([q[0], q[1], q[2], q[4]], [uv[i_] for i_ in (0, 1, 2, 4)], [st[i_] for i_ in (0, 1, 2, 4)], c, t, L['sand']); tri([q[4], q[2], q[3]], [uv[4], uv[2], uv[3]], [st[4], st[2], st[3]], c, t, L['sand'])
        A, B_ = ((s['z0'] + e, s['z1'] - e) if lx > lz else (s['x0'] + e, s['x1'] - e)); pr = [(-.42, 0), (-.42, .38), (0, .74), (.42, .38), (.42, 0)]
        for (u0, v0), (u1, v1) in zip(pr, pr[1:]): q = [(m + u0, y + v0, B_), (m + u1, y + v1, B_), (m + u1, y + v1, A), (m + u0, y + v0, A)] if lx > lz else [(A, y + v0, m + u0), (A, y + v1, m + u1), (B_, y + v1, m + u1), (B_, y + v0, m + u0)]; quad(q[::-1] if lx > lz else q[::-1], [(0, 0), (.2, 0), (.2, .2), (0, .2)], [(u0 + .6, v0 + .02), (u1 + .6, v1 + .02), (u1 + .6, v1 + .02), (u0 + .6, v0 + .02)], c, shade(t, .95), L['sand'])
def heap(x, y, z, r, t): lathe(x, z, [(r*.8, y), (r, y + .16), (r*.94, y + .18)], 'cloth', (.72, .55, .36), 7, 4.); lathe(x, z, [(r*.93, y + .15), (r*.6, y + .30), (r*.25, y + .44), (0, y + .48)], 'goods', t, 7, 4.)
def stall(s):
    c = CLOTH[s['stall']]; x0, x1, z0, z1 = s['x0'], s['x1'], s['z0'], s['z1']; rs = np.random.default_rng(int(x0*13 + z0*7 + 5000)); block(x0, x1, 0, .97, z0, z1, 'cloth', tuple(q*.8 + .1 for q in c), 5., '+x-x+z-z'); block(x0 - .06, x1 + .06, .93, 1., z0 - .06, z1 + .06, 'wood', (.66, .49, .34), 5., '+x-x+z-z+y-y')
    lx, lz = x1 - x0, z1 - z0; nx, nz = max(1, round(lx/.62)), max(1, round(lz/.62)); kind = rs.integers(3)
    for i in range(nx):
        for j in range(nz):
            if rs.random() < .16: continue
            x, z = x0 + lx*(i + .5)/nx, z0 + lz*(j + .5)/nz; t = SPICE[rs.integers(len(SPICE))]
            if kind < 2: heap(x, 1., z, .25, t)
            else: h = .16 + .3*rs.random(); block(x - .2, x + .2, 1., 1. + h, z - .22, z + .22, 'cloth', t, 4.)
def awning(d):
    x, z = d['x'], d['z']; w, l = (1.35, 1.9) if d['a'] else (1.9, 1.35); t = CLOTH[d['c']]; lt = tuple(q*.75 + .2 for q in t); y = 2.75
    for a in (-1, 1):
        for b in (-1, 1): lathe(x + a*w, z + b*l, [(.05, 0), (.04, y - .1)], 'wood', (.5, .37, .26), 5, 3.)
    n = 6; c = chart(2*w, 2*l, 6.); c2 = chart(2*w, 2*l, 4.); f = lambda u, v: (x + w*u*1.08, y + .42*(1 - (u if not d['a'] else v)**2)**.5*.0 + .34*(1 - abs(u if d['a'] else v)) - .16*(1 - (v if d['a'] else u)**2)*.6, z + l*v*1.08); k = SIZE['awning']
    for i in range(n):
        for j in range(n):
            u0, u1, v0, v1 = [-1 + 2*q/n for q in (i, i + 1, j, j + 1)]; q = [(u0, v1), (u1, v1), (u1, v0), (u0, v0)]; st = [((u + 1)*w, (v + 1)*l) for u, v in q]; uv = [((v*l if d['a'] else u*w)/k, (u*w if d['a'] else v*l)/k) for u, v in q]; quad([f(*e) for e in q], uv, st, c, lt, L['awning']); q2 = [(p[0], p[1] - .015, p[2]) for p in (f(*e) for e in q[::-1])]; quad(q2, uv[::-1], st[::-1], c2, shade(lt, .72), L['awning'])
    for way, sg in (('x', 1), ('x', -1), ('z', 1), ('z', -1)): # the hanging edge
        for i in range(n):
            a, b = -1 + 2*i/n, -1 + 2*(i + 1)/n; p, q = (f(a, sg), f(b, sg)) if way == 'x' else (f(sg, a), f(sg, b)); m = ((p[0] + q[0])/2, (p[1] + q[1])/2 - .3, (p[2] + q[2])/2); o = [(0, 0), (.4, 0), (.4, .2), (0, .2)]; uv = [(0, 0), (.25, 0), (.25, .1), (0, .1)]
            for r in (0, 1): # two sides, a finger apart, so that each gets its own light
                gap = (-.007 if r else .007)*(1 if way == 'x' else -1); off = lambda k: (k[0], k[1], k[2] + gap) if way == 'x' else (k[0] + gap, k[1], k[2]); e = [off(k) for k in ((p[0], p[1] - .16, p[2]), (q[0], q[1] - .16, q[2]), q, p)]; c = chart(.4, .3, 5.); n_ = off(m)
                quad(e[::-1] if r else e, uv[::-1] if r else uv, o[::-1] if r else o, c, lt, L['awning']); tri([n_, e[1], e[0]] if r else [n_, e[1], e[0]][::-1], uv[:3], o[:3], c, lt, L['awning'])
def boxes(s):
    x0, x1, y0, y1, z0, z1, m = s['x0'], s['x1'], s['y0'], s['y1'], s['z0'], s['z1'], s['m']; t = TINT[m]
    if s.get('crate') or m == 'crate':
        for w in ('+x', '-x', '+z', '-z', '+y'):
            at, u0, u1, v0, v1 = {'+x': (x1, -z1, -z0, y0, y1), '-x': (x0, z0, z1, y0, y1), '+z': (z1, x0, x1, y0, y1), '-z': (z0, -x1, -x0, y0, y1), '+y': (y1, x0, x1, -z1, -z0)}[w]; rect(w, at, u0, u1, v0, v1, 'crate', shade(t, jitter(x0, z0, .16)), 9., uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
        return
    if s.get('stall'): return stall(s)
    if s.get('gate'):
        for w, at in (('+x', x1), ): W = Wall(w, at, -(z0 + z1)/2, 0, 5., 5.6); [W.face(a, a + 2.4, 0, 5.4, .02, 'door', (.45, .30, .20), 0, [(0, 0), (1, 0), (1, 1), (0, 1)]) for a in (-2.4, 0)]; W.ring(4.4, 5.6, 0, .2, .3, 'carved', TINT['sand'], .3)
        return
    if s.get('sign'):
        for f in faces(s): deck(*f, s)
        return rect('+x', x1 + .03, -z1 + .2, -z0 - .2, y0 + .5, y1 - .2, 'signs', (1, 1, 1), 5., 255, uv=[(0, .25), (.5, .25), (.5, .5), (0, .5)])
    if s.get('solar'):
        k = .5; lo, hi = y0 + .35, y1; c = chart(x1 - x0, z1 - z0, 5.); quad([(x0, lo, z1), (x1, lo, z1), (x1, hi, z0), (x0, hi, z0)], [(0, 0), (3, 0), (3, 3), (0, 3)], [(0, 0), (x1 - x0, 0), (x1 - x0, z1 - z0), (0, z1 - z0)], c, (.12, .17, .34), L['tile']); quad([(x0, hi, z0), (x1, hi, z0), (x1, lo - .04, z1), (x0, lo - .04, z1)], [(0, 0)]*4, [(0, 0)]*4, c, (.3, .3, .32), L['plain'])
        for x in (x0 + .1, x1 - .1): lathe(x, z0 + .08, [(.035, y0), (.035, hi)], 'metal', (.5, .5, .5), 4, 2.); lathe(x, z1 - .08, [(.035, y0), (.035, lo)], 'metal', (.5, .5, .5), 4, 2.)
        return
    if s.get('hedge'):
        for f in faces(s, ('+x', '-x', '+z', '-z', '+y')): deck(*f, s)
        n = int((x1 - x0 + z1 - z0)*3.2)
        for i in range(n): r = np.random.default_rng(int(abs(x0*91 + z0*17 + i*7)*10)); a = r.random(2); e = r.integers(5); p = (x0 + a[0]*(x1 - x0), y1, z0 + a[1]*(z1 - z0)) if e < 3 else (x0 if a[0] < .5 else x1, y0 + a[1]*(y1 - y0), z0 + r.random()*(z1 - z0)); bush(*(p[0], p[1] - .12, p[2]), .26, 2, 0, i)
        return
    cuts = GCUT if s.get('ground') else [('v', y0 + 1.)] if m in PAINT and y1 - y0 > 2.4 else []
    ways = ('+x', '-x', '+z', '-z', '+y') + (('-y',) if s.get('house') is None or y0 > .5 else ())
    if s.get('jali'):
        for f in faces(s, ways):
            if f[0][1] != 'y': rect(*f, 'jali', t, 6.)
            else: deck(*f, s)
        return coping(s, .1, .04)
    if s.get('edge') and y1 - y0 < .5: # floors and roofs: a carved band all around
        for f in faces(s, ways, cuts):
            if f[0][1] != 'y':
                for a, b in split(f[2], f[3], 8.): rect(f[0], f[1], a, b, f[4], f[5], 'carved', TINT[s['edge']] if s['edge'] != 'cream' else (.92, .80, .66), 5.)
            else: deck(*f, s)
        return
    for f in faces(s, ways, cuts): deck(*f, s)
    if s.get('house') and y1 > 2: dress(s)
    if s.get('jag'): merlons(s)
    elif s.get('rail') and y1 - y0 < 1.3 and m != 'wood' and y1 - y0 > .6: coping(s)
    elif s.get('rail'): coping(s, .08, .04)
    if s.get('cap'): coping(s, .16, .12) if not s.get('arch') and y1 > 3 and not full((x0 + x1)/2, y1 + .1, (z0 + z1)/2, s) else None
    if s.get('bench') == 2 or s.get('duct') or s.get('bench') == 1: coping(s, .12, .07, 'carved' if s.get('bench') != 1 else 'marble')
    if s.get('cornice'): e = .3; block(x0 - e, x1 + e, y1 - .1, y1 + .04, z0 - e, z1 + e, 'carved', t, 5., '+x-x+z-z+y-y')
    if s.get('plinth') and y1 - y0 > .3: block(x0 - .05, x1 + .05, y1 - .14, y1 - .01, z0 - .05, z1 + .05, 'carved', t, 5., '+x-x+z-z')
    if s.get('planter') == 1: block(x0 - .05, x1 + .05, y1 - .1, y1 + .02, z0 - .05, z1 + .05, 'carved', TINT['marble'], 5., '+x-x+z-z+y'); [bush((x0 + x1)/2 + a*.35, y1, (z0 + z1)/2 + b*.35, .75, 9, 0, a + 2*b) for a in (-1, 1) for b in (-1, 1)]
    if s.get('planter') == 2: coping(s, .12, .08); [bush((x0 + x1)/2 + math.cos(a)*.85, y1, (z0 + z1)/2 + math.sin(a)*.85, .36, 6) for a in np.arange(0, 6.2, .8)]
    if s.get('kiosk'):
        c = [(.80, .30, .24), (.18, .46, .50), (.93, .66, .22)][int(abs(x0)) % 3]; block(x0 - .12, x1 + .12, y1 - .12, y1 + .06, z0 - .12, z1 + .12, 'carved', (.93, .82, .66), 5., '+x-x+z-z+y-y')
        for w, at, u in (('+z', z1, (x0 + x1)/2), ('-z', z0, -(x0 + x1)/2)): W = Wall(w, at, u, 0, 3.2, 3.); W.face(-1.1, 1.1, 1., 2.2, .02, 'shutter', c, 0, [(0, .4), (1, .4), (1, 1), (0, 1)]); W.bar(-1.3, 1.3, .84, 1., .3, 'wood', (.6, .45, .3)); W.bar(-1.3, 1.3, 2.25, 2.33, .7, 'awning', c)
        for w, at, u in (('+x', x1, -(z0 + z1)/2), ('-x', x0, (z0 + z1)/2)): W = Wall(w, at, u, 0, 2.6, 3.); W.face(-.7, .7, .9, 2.3, .02, 'signs', (1, 1, 1), 60, [(.5, .5), (.75, .5), (.75, .75), (.5, .75)])
    if s.get('hut') and y1 - y0 > 2.2:
        for w, at, u in (('+z', z1, (x0 + x1)/2), ('-x', x0, (z0 + z1)/2)):
            if not full(*spot(w, at, u, y0 + 1, .3)): W = Wall(w, at, u, y0, 1.7, 2.4); W.face(-.45, .45, .02, 1.95, .02, 'door', (.22, .40, .52), 0, [(0, 0), (1, 0), (1, 1), (0, 1)]); W.bar(-.56, .56, 1.95, 2.08, .16, 'plain', (.9, .84, .74)); break
        coping(s, .12, .1)
    if s.get('fort') and x1 - x0 > 4: # slits and a moulding along the big wall
        for a, b in split(z0, z1, 7.):
            if not full(x1 + .1, y1 - .75, (a + b)/2): rect('+x', x1 + .1, -b, -a, y1 - .8, y1 - .5, 'carved', t, 4.); q = [(x1 + .1, y1 - .5, b), (x1 + .1, y1 - .5, a), (x1, y1 - .5, a), (x1, y1 - .5, b)]; quad(q, [(0, 0), (1, 0), (1, .1), (0, .1)], [(0, 0), (1, 0), (1, .1), (0, .1)], chart(b - a, .1, 3.), t, L['sand'])
            if not full(x1 + .2, 4.4, (a + b)/2): W = Wall('+x', x1, -(a + b)/2, 3.4, 1.4, 2.2); W.pane(.26, 1.3, .3, .02, 'plain', (.10, .09, .09)); W.ring(.26, 1.3, .3, .06, .14, 'carved', t)
    if s.get('table'): coping(s, .07, .05, 'wood', (.68, .50, .34))
    if s.get('bar'): coping(s, .08, .1, 'marble', (.9, .88, .84))

# ---------------------------------------------------------------- openings in walls, rows of columns, the steps of the well
def openings():
    for d in M['DECOR']:
        if d['n'] == 'awning': awning(d)
        if d['n'] != 'hole': continue
        way, at, t, a, b, y0, y1, k, m = d['way'], d['at'], d['t'], d['a'], d['b'], d['y0'], d['y1'], d['kind'], d['m']; w = b - a; tint = TINT[m]; lay = MAT[m]; trim = (.93, .80, .62) if m != 'sand' else TINT['sand']; rise = min(w*.46, 1.5)
        if k == 'a': arch(way, at, t, a, b, y1, lay, tint, rise)
        for sg in (1, -1):
            f = ('+z' if sg > 0 else '-z') if way == 'x' else ('+x' if sg > 0 else '-x'); du = WAYS[f][0]; u = (a + b)/2*(du[0] or du[2]); W = Wall(f, at + sg*t/2, u, y0 - .3, w + 1.4, y1 - y0 + 1.1); h = y1 - y0
            if k == 'a': W.ring(w, h, .3, .07, .17, 'carved', trim, rise/w)
            elif k in 'dw': W.bar(-w/2 - .12, -w/2, .3, h + .42, .06, 'wood' if k == 'd' else 'plain', (.5, .36, .25) if k == 'd' else trim); W.bar(w/2, w/2 + .12, .3, h + .42, .06, 'wood' if k == 'd' else 'plain', (.5, .36, .25) if k == 'd' else trim); W.bar(-w/2, w/2, h + .3, h + .42, .06, 'wood' if k == 'd' else 'plain', (.5, .36, .25) if k == 'd' else trim)
            if k == 'w': W.bar(-w/2 - .2, w/2 + .2, .17, .3, .14, 'carved', trim); sg > 0 and [W.face(x - .02, x + .02, .3, h + .3, -t/2, 'metal', (.25, .24, .24)) for x in np.arange(-w/2 + .25, w/2, .25)]
            if k == 'o': W.bar(-w/2 - .1, w/2 + .1, h + .3 - .0, h + .3 + .16, .1, 'wood', (.50, .36, .25))
def colonnades():
    C = [s for s in S if s.get('col') and s.get('arc')]
    for s in C:
        for way, u, v in (('x', 'x', 'z'), ('z', 'z', 'x')):
            if way not in s['arc']: continue
            q = [o for o in C if o is not s and way in o['arc'] and abs(o[v] - s[v]) < .02 and abs(o['y1'] - s['y1']) < .02 and 0 < o[u] - s[u] < 6.4]
            if not q: continue
            o = min(q, key=lambda e: e[u]); arch(way, s[v], min(.42, s['r']*1.5), s[u] + s['r']*.7, o[u] - o['r']*.7, s['y1'], MAT[s['m']], TINT[s['m']], 1.05 if s['r'] > .4 else .85)
def well():
    TIER, HH = M['TIER'], M['H']; rows = [[-22, -11, 0, 11, 22], [-17.6, -7.4, 7.4, 17.6], [-14, -4.7, 4.7, 14], [-10, 0, 10]]
    for w, sx in (('+z', 'n'), ('-z', 's'), ('-x', 'e'), ('+x', 'w')): # the walls look to the middle
        sg = -1 if w[0] == '+' else 1; dd = WAYS[w][0]; d = dd[0] or dd[2]
        for i, row in enumerate(rows):
            at = sg*HH[i]; y1 = -TIER*i; y0 = y1 - TIER
            for a, b in split(-HH[i] + .1, HH[i] - .1, 1.5): # a carved band under every edge
                if not any(full(*spot(w, at, q, y1 - .15, .1)) for q in (a + .1, b - .1)): rect(w, at - sg*.05, a, b, y1 - .3, y1 - .06, 'carved', TINT['step'], 5.); q = [spot(w, at, a, y1 - .06, .05), spot(w, at, b, y1 - .06, .05), spot(w, at, b, y1 - .06, 0), spot(w, at, a, y1 - .06, 0)]; quad(q, [(0, 0), (1, 0), (1, .05), (0, .05)], [(0, 0), (1.4, 0), (1.4, .05), (0, .05)], chart(1.5, .06, 4.), TINT['step'], L['plain'])
            for a, b in zip(row, row[1:]):
                u = (a + b)/2*d
                if any(full(*spot(w, at, u + q, y0 + 1., .12)) for q in (-.7, .7)) or not full(*spot(w, at, u, y0 + 1., -.2)): continue
                W = Wall(w, at, u, y0, 2.2, 2.5); W.pane(.95, 1.55, .42, .02, 'goods', (.36, .24, .16), 0); W.ring(.95, 1.55, .42, .12, .16, 'carved', TINT['step']); W.bar(-.75, .75, .28, .42, .22, 'carved', TINT['step']); p = spot(w, at, u, y0 + .52, .14); NICHE.append([round(q, 2) for q in p])
NICHE = []; WIRES = []; CLOTHS = []
def posts():
    for l in M['LAMPS']:
        x, y, z = l['x'], l['y'], l['z']; g = floor(x, y, z)
        if l.get('post') == 1: lathe(x, z, [(.11, g), (.07, g + .12), (.06, y - .16), (.13, y - .1), (.13, y + .12), (.03, y + .22)], 'metal', (.26, .24, .22), 6, 3.)
        elif l.get('post') == 2: lathe(x, z, [(.13, g), (.07, g + .3), (.05, y + .35)], 'metal', (.24, .27, .26), 6, 3.); block(x - .02, x + .02, y + .28, y + .34, z - .02, z + .5, 'metal', (.24, .27, .26), 2., '+x-x+y-y+z') if 0 else None
        elif l.get('wire'): # a cable from house to house with the bulb in its middle
            best = None
            for ax in (0, 1):
                e = []
                for sg in (-1, 1):
                    for q in np.arange(.3, 9, .15):
                        p = (x + sg*q, y + .75, z) if ax == 0 else (x, y + .75, z + sg*q)
                        if full(*p): e.append(sg*q); break
                if len(e) == 2 and (best is None or e[1] - e[0] < best[1][1] - best[1][0]): best = (ax, e)
            ax, e = best or (0, [-2.5, 2.5]); m = (e[0] + e[1])/2; h = max(.4, (e[1] - e[0])/2); f = lambda q: y + .1 + .62*(q/h)**2 if 1 else y; WIRES.append([[round(v, 2) for v in ((x + q, f(q), z) if ax == 0 else (x, f(q), z + q))] for q in np.linspace(e[0], e[1], 9)])
    rs = np.random.default_rng(3) # more cables over the lanes, and washing on the roofs
    for x0, x1, z0, z1, n in ((55, 66, -58, 34, 26), (52, 73, 38, 84, 26), (-37, -27, -80, -40, 5), (27, 37, -80, -40, 5)):
        for _ in range(n):
            z = z0 + rs.random()*(z1 - z0); m = (x0 + x1)/2; y = 4.6 + rs.random()*2.4; e = []
            for sg in (-1, 1):
                for q in np.arange(.2, 12, .2):
                    if full(m + sg*q, y, z): e.append(m + sg*q); break
            if len(e) == 2 and e[1] - e[0] > 2: d = (rs.random() - .5)*3; WIRES.append([[round(e[0] + (e[1] - e[0])*k, 2), round(y - .5*4*k*(1 - k)*(e[1] - e[0])/9 + .4*k, 2), round(z + d*k, 2)] for k in np.linspace(0, 1, 8)])
def cloths():
    for v in M['VEILS']: CLOTHS.append([v['x0'], v['z0'], v['x1'], v['z1'], v['y0'], v['y1'], v['c'], 0])
    for v in M['VEILS']:
        if v['x1'] - v['x0'] > 1: WIRES.append([[v['x0'] - .15, v['y1'] + .04, v['z0']], [v['x1'] + .15, v['y1'] + .04, v['z1']]])
    for x, z, a, y0, y1, c in ((-9.6, -37.98, 0, 1.4, 6.2, 'indigo'), (9.6, -37.98, 0, 1.4, 6.2, 'indigo'), (-4.4, -37.98, 0, 3.4, 6.6, 'saffron'), (4.4, -37.98, 0, 3.4, 6.6, 'saffron')): CLOTHS.append([x - .65, z + .1, x + .65, z + .1, y0, y1, c, 1])
    rs = np.random.default_rng(5)
    for x0, z0, x1, z1, y in ((41, 40.4, 47, 40.4, F), (57.6, 40.2, 64, 40.2, 2*F), (74, 49, 79, 49, F), (41.6, 56, 47.6, 56, 5.7), (74, 65.2, 77.6, 65.2, 2*F), (41, 71.6, 45.6, 71.6, F), (58, 73.2, 65, 73.2, 5.7), (74, 71, 77.4, 71, F), (39.4, -47, 43, -47, F), (67, -57.6, 76, -57.6, 2*F), (50, -31.6, 50, -26, F), (67, 5.6, 71, 5.6, F)):
        n = max(1, int(math.dist((x0, z0), (x1, z1))/1.25)); WIRES.append([[x0, y + 2.1, z0], [(x0 + x1)/2, y + 2.0, (z0 + z1)/2], [x1, y + 2.1, z1]])
        for p, q in ((x0, z0), (x1, z1)): lathe(p, q, [(.04, y), (.03, y + 2.15)], 'metal', (.4, .38, .36), 5, 2.)
        for i in range(n):
            if rs.random() < .25: continue
            a, b = (i + .12)/n, (i + .88)/n; h = .7 + rs.random()*.8; CLOTHS.append([round(x0 + (x1 - x0)*a, 2), round(z0 + (z1 - z0)*a, 2), round(x0 + (x1 - x0)*b, 2), round(z0 + (z1 - z0)*b, 2), round(y + 2.02 - h, 2), round(y + 2.02, 2), ['saffron', 'rose', 'teal', 'indigo', 'white', 'white'][rs.integers(6)], 2])
def rugs():
    for x0, x1, z0, z1, y, t in ((-22, -17, -68.6, -63.4, 0, (.80, .26, .22)), (17, 22, -57, -51.4, 0, (.20, .34, .52)), (-19.4, -15.4, -45.6, -40.8, 0, (.72, .30, .20)), (-9.4, -5, -45.4, -42, 0, (.86, .60, .28)), (15, 21, -80.4, -75, F, (.70, .22, .30)), (-21, -16, -58.6, -48.4, F, (.18, .40, .42)), (-3.4, 3.4, -46, -42, F, (.80, .28, .22)), (60, 67.4, 56.4, 63, 2*F, (.80, .30, .22)), (-60.4, -55.6, -14.4, -9.6, .9, (.75, .25, .25)), (-2.2, 2.2, -2.2, 2.2, -9.5, (.78, .24, .24))): rect('+y', y + .015, x0, x1, -z1, -z0, 'rug', t, 6., uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
SIGNS = {'Stepwell': 1, 'Haveli': 2, 'Bazaar': 3, 'Garden': 4, 'Dye yard': 5, 'Cistern': 6, 'Rooftops': 7}
def boards(): # names of the quarters, for people who are lost
    for n, w, at, u, y in (('Haveli', '+z', -38, -6.4, 2.6), ('Haveli', '+x', 26, 60.6, 2.9), ('Stepwell', '+x', -37.7, 0, 2.6), ('Garden', '-x', -38.3, -15.6, 2.6), ('Garden', '+x', -37.7, 15.8, 2.6), ('Garden', '+x', -37.7, -26.6, 2.6), ('Bazaar', '-x', 38, -11, 2.9), ('Bazaar', '-x', 38, 26, 2.9), ('Cistern', '-z', 36.6, -7.4, 2.9), ('Cistern', '-z', 36.6, 12.6, 2.9), ('Dye yard', '+z', 30.3, -66, 2.5), ('Dye yard', '+x', -34, -47, 2.4), ('Rooftops', '-x', 40, 53.6, 2.5), ('Rooftops', '-x', 40, 63, 2.5), ('Bazaar', '-x', 40, 41, 2.5)):
        i = SIGNS[n]; a, b = i % 4/4, 1 - i//4/4; q = spot(w, at, u, y, .1)
        if full(*q) or not full(*spot(w, at, u, y, -.1)): print('no wall for the sign', n, w, at, u); continue
        W = Wall(w, at, u, y - .4, 1.8, .9); W.bar(-.75, .75, .1, .7, .06, 'wood', (.4, .3, .22)); W.face(-.7, .7, .14, .66, .07, 'signs', (1, 1, 1), 40, [(a, b - .25 + .06), (a + .25, b - .25 + .06), (a + .25, b - .06), (a, b - .06)])

# ---------------------------------------------------------------- what lies behind the last walls: more houses, a hill with a fort, the desert
def beyond():
    rs = np.random.default_rng(11); c = ['blue', 'cream', 'blue', 'ochre', 'rose', 'blue', 'cream']
    for side in range(4):
        u = -150.
        while u < 150:
            w = 7 + rs.random()*9; d = 97 + rs.random()*7
            for k in range(3):
                h = 8 + rs.random()*5 + k*3.2; a, b = u + rs.random()*2, u + w; m = c[rs.integers(len(c))]; t = shade(TINT[m], .86 + rs.random()*.24); e = d + k*17 + rs.random()*4; l = 10 + rs.random()*6; q = {0: (a, b, -e - l, -e), 1: (a, b, e, e + l), 2: (-e - l, -e, a, b), 3: (e, e + l, a, b)}[side]; block(q[0], q[1], 0, h, q[2], q[3], 'old', t, .5); f = {0: '+z', 1: '-z', 2: '+x', 3: '-x'}[side]
                for y in np.arange(h - 2.6, 4, -3.4): # rows of dark windows
                    n = int((b - a)//2.6)
                    for i in range(n):
                        if rs.random() < .25: continue
                        at = {0: q[3], 1: q[2], 2: q[1], 3: q[0]}[side]; s_ = 1 if side in (0, 2) else -1; v = a + (b - a)*(i + .5)/n; v = {0: v, 1: -v, 2: -v, 3: v}[side]; rect(f, at + (.05 if s_ > 0 else -.05), v - .45, v + .45, y - .7, y + .8, 'lattice', (1, 1, 1), .8, int(rs.random() < .45)*(110 + int(rs.random()*140)), uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
            u += w + (rs.random() < .3)*2
    # the hill in the north west
    X, Z = np.meshgrid(np.linspace(-300, 40, 58), np.linspace(-318, -150, 29)); hgt = lambda x, z: 78*np.exp(-(((x + 130)/92)**2 + ((z + 262)/62)**2)**1.4) + 5*np.sin(x*.09)*np.cos(z*.07) + 3*np.sin(x*.21 + z*.17) + 2.2*np.sin(x*.47 - z*.31)*np.sin(z*.43 + 1) + 1.4*np.sin(x*.9 + z*.7); Y = np.maximum(hgt(X, Z), -2.); k = 26.; ch = chart(340, 168, .35)
    for i in range(X.shape[0] - 1):
        for j in range(X.shape[1] - 1): e = [(i + 1, j), (i + 1, j + 1), (i, j + 1), (i, j)]; quad([(X[q], Y[q], Z[q]) for q in e], [(X[q]/k, Z[q]/k) for q in e], [(X[q] + 300, -Z[q] - 150) for q in e], ch, [shade((.80, .62, .46), .85 + .25*math.sin(X[q]*.3)*math.sin(Z[q]*.2)) for q in e], L['earth'])
    top_ = float(hgt(np.array(-130.), np.array(-262.))) - 6
    for x0, x1, z0, z1, h in ((-186, -78, -282, -240, 16), (-170, -96, -276, -250, 27), (-150, -116, -272, -254, 38), (-200, -168, -276, -246, 11), (-96, -58, -272, -244, 10)): block(x0, x1, top_ - 34, top_ + h, z0, z1, 'sand', (.86, .66, .48), .5); [block(x, x + 2.4, top_ + h, top_ + h + 1.8, z1 - 1, z1, 'sand', (.86, .66, .48), .5, '+x-x+z+y') for x in np.arange(x0, x1 - 2, 5.)]
    for x, z, r, h in ((-186, -241, 9, 22), (-150, -240, 8, 21), (-114, -240, 8, 21), (-78, -241, 9, 22), (-150, -254, 6, 44), (-116, -254, 6, 44)): lathe(x, z, [(r*1.15, top_ - 34), (r, top_ + h - 3), (r*1.12, top_ + h - 2), (r*1.12, top_ + h), (r*.7, top_ + h + r*.6), (.4, top_ + h + r*1.1), (0, top_ + h + r*1.6)], 'sand', (.88, .68, .50), 12, .5)
    for x in np.arange(-180, -84, 6.): rect('+z', -239.9, x, x + 1.6, top_ + 4, top_ + 8, 'lattice', (.6, .5, .4), .8, 200 if rs.random() < .5 else 0, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    for a, b, c_, d in ((-320, 320, 88, 320), (-320, 320, -320, -88), (-320, -88, -88, 88), (88, 320, -88, 88)): rect('+y', -.4, a, b, -d, -c_, 'earth', (.80, .64, .48), .12, size=24.)

def build():
    for s in SOLID:
        if s.get('ghost') and s['m'] == 'pool': continue
        n0 = len(IX); kind = next((k for k in ('back', 'house', 'stairs', 'crate', 'stall', 'tree', 'col', 'dome', 'pot', 'hedge', 'jag', 'rail', 'bench', 'ground', 'tier', 'edge') if s.get(k)), s['m'] + s['k'])
        if s['k'] == 'c': rounds(s)
        elif s['k'] == 'r': (stairs if s.get('stairs') else slope)(s)
        else: boxes(s)
        WHO[kind] = WHO.get(kind, 0) + len(IX) - n0; OWN.extend([kind]*(len(IX) - n0))
    for f in (openings, colonnades, well, posts, cloths, rugs, boards, beyond): n0 = len(IX); f(); WHO[f.__name__] = len(IX) - n0; OWN.extend([f.__name__]*(len(IX) - n0))
WHO = {}; OWN = []

# ---------------------------------------------------------------- only what somebody can ever see: rays from many places to every face
def look(job): # one part of the faces: which ones does an eye reach?
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    part, V, T, eyes, mate = job; bvh = BVHTree.FromPolygons([tuple(p) for p in V], [tuple(int(q) for q in t) for t in T]); r = np.random.default_rng(1); W = np.array([[.34, .33, .33], [.8, .1, .1], [.1, .8, .1], [.1, .1, .8], [.45, .45, .1], [.1, .45, .45]]); out = []
    for i, j in [(i, j) for i in part for j in ((i, mate[i]) if i in mate else (i,))]:
        a, b, c = V[T[j]]; n = np.cross(b - a, c - a); l = np.linalg.norm(n); seen = False
        if l > 1e-7:
            n = n/l; q = W @ np.array([a, b, c]) + n*.03; m = q[0]
            if abs(m[0]) > 96 or abs(m[2]) > 96: out.append((i, True)); continue # far away: always
            d = eyes - m; f = d @ n; dist = (d*d).sum(1); ok = np.nonzero((f > .02) & (dist < 7200))[0]
            if len(ok):
                near_ = ok[np.argpartition(dist[ok], min(24, len(ok) - 1))[:24]]; far_ = r.choice(ok, min(len(ok), 34))
                for k, e in enumerate(np.concatenate([near_, far_])):
                    p = q[k % 6]; v = eyes[e] - p; L_ = np.linalg.norm(v)
                    if bvh.ray_cast(Vector(p), Vector(v/L_), L_ - .05)[0] is None: seen = True; break
        out.append((i, seen))
    return out
def cull():
    import multiprocessing as mp
    V = np.array(P, float); T = np.array(IX); eyes = np.array(json.load(open(OUT + 'eyes.json')), float); lead = []; i = 0; mate = {}
    while i < len(T): # the two halves of a square share the answer
        if i + 1 < len(T) and T[i][0] == T[i + 1][0] and T[i][2] == T[i + 1][1]: mate[i] = i + 1; lead.append(i); i += 2
        else: lead.append(i); i += 1
    keep = np.zeros(len(T), bool); parts = np.array_split(np.random.default_rng(2).permutation(lead), 16)
    with mp.get_context('spawn').Pool(4) as pool:
        for l in pool.imap_unordered(look, [(p, V, T, eyes, {int(i): mate[int(i)] for i in p if int(i) in mate}) for p in parts]):
            for i, y in l:
                if y: keep[i] = True; keep[mate.get(i, i)] = True
    return keep

def pack(charts, width=4096, pad=2): # shelves on the light map. Returns the corner of every chart in points
    k = json.loads(os.environ.get('DENSITY', '1')); size = [(max(1, math.ceil(w*d*k)) + 1, max(1, math.ceil(h*d*k)) + 1) for w, h, d in charts]; turn = [b > a and b > 24 for a, b in size]; q = sorted(range(len(charts)), key=lambda i: (-min(size[i]) if turn[i] else -size[i][1], -max(size[i]))); x = y = row = 0; at = [None]*len(charts)
    for i in q:
        w, h = size[i][::-1] if turn[i] else size[i]; w += 2*pad; h += 2*pad
        if x + w > width: x = 0; y += row; row = 0
        row = max(row, h); at[i] = (x + pad, y + pad, turn[i]); x += w
    return at, y + row, size

if __name__ == '__main__':
    import time; t0 = time.time(); build(); print('faces', len(IX), 'points', len(P), 'charts', len(CHART), 'leaves', len(LEAF), f'{time.time() - t0:.0f} s')
    if os.path.exists(OUT + 'eyes.json') and '--all' not in sys.argv: k = cull(); print('seen', int(k.sum()), 'of', len(k), f'{time.time() - t0:.0f} s')
    else: k = np.ones(len(IX), bool)
    seen_ = {}; [seen_.__setitem__(o, seen_.get(o, 0) + 1) for o, q in zip(OWN, k) if q]; print('triangles by kind:', ', '.join(f'{a} {b}' for a, b in sorted(seen_.items(), key=lambda e: -e[1])))
    T = np.array(IX)[k]; use = np.unique(T); new = np.full(len(P), -1); new[use] = np.arange(len(use)); T = new[T]; pos = np.array(P, np.float32)[use]; uv = np.array(UV, np.float32)[use]; st = np.array(ST, np.float32)[use]; ch = np.array(CH)[use]; tint = np.array(TI, np.float32)[use]; lay = np.array(LA, np.uint8)[use]; gl = np.array(GL, np.uint8)[use]
    cu = np.unique(ch); cn = np.full(len(CHART), -1); cn[cu] = np.arange(len(cu)); C = [CHART[i] for i in cu]; ch = cn[ch]; at, high, size = pack(C); print('light map 4096 x', high, 'filled', round(sum((a + 4)*(b + 4) for a, b in size)/4096/max(1, high), 2))
    K = float(os.environ.get('DENSITY', '1')); A = np.array([a[:2] for a in at], np.float32)[ch]; turn = np.array([a[2] for a in at])[ch]; D = np.array([c[2] for c in C], np.float32)[ch]*K; q = st*D[:, None]; q[turn] = q[turn][:, ::-1]; lm = A + .5 + q
    np.savez(OUT + 'city.npz', pos=pos, uv=uv, lm=lm, tint=tint, layer=lay, glow=gl, idx=T.astype(np.uint32), high=high, leaf=np.array([[*p, *u, *v, l, kd] for p, u, v, l, kd in LEAF], np.float32), rest=np.array(P, np.float32)[np.array(IX)[~k]] if (~k).any() else np.zeros((0, 3, 3), np.float32)); json.dump(dict(cloth=CLOTHS, wires=WIRES, niche=NICHE), open(OUT + 'city.json', 'w'), separators=(',', ':')); print('points', len(pos), 'triangles', len(T))
