"""The museum itself: walls, floors, ceilings, arches, stairs, windows, frames and signs, with places on two maps of light.
OUT=folder python hall.py -> hall.npz (points and faces), hall.json (lamps, glass, where every painting takes its light from). Everything comes from public/js/gallery/map.js (data.mjs writes it as map.json)."""
import json, math, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H]
import look # ours, before draw.py looks for one
sys.path.append(H + '/../act')
import numpy as np
from shape import *
import draw as D_
HARD = ('wall', 'panel', 'slab', 'roof', 'ground', 'brick')
for s in S: s['soft'] = s['m'] not in HARD
UP, CEIL, TOP, HIGH = M['UP'], M['CEIL'], M['TOP'], M['HIGH']; ROOMS = M['ROOMS']; GAPS, HOLES, FRAMES, GIANTS, DOORS = M['GAPS'], M['HOLES'], M['FRAMES'], M['GIANTS'], M['DOORS']
LAMPS, GLASS, INST, PICS, SKY = [], [], [], [], []
def room_at(x, y, z):
    l = 1 if y > UP - .25 else 0
    for r in ROOMS:
        if r['l'] == l and not r.get('out') and r['x0'] - .001 <= x <= r['x1'] + .001 and r['z0'] - .001 <= z <= r['z1'] + .001: return r['k']
    return 'yard'
RM = {r['k']: r for r in ROOMS}

# ---------------------------------------------------------------- colours, as they look on the screen
CREAM, IVORY, SNOW, NAVY, BLUE, RED, GREEN, CORAL, MUST, TEAL, MINT, PINK, LILAC, GOLD_, DWOOD, OAK, WALN, GREY, SAGE, SKYB = (.97, .91, .79), (.96, .92, .84), (.97, .965, .95), (.15, .20, .42), (.20, .38, .72), (.74, .17, .16), (.14, .45, .34), (.97, .52, .43), (.98, .76, .30), (.13, .50, .50), (.66, .88, .78), (.97, .68, .74), (.80, .75, .94), (.95, .72, .30), (.36, .21, .14), (.86, .66, .44), (.56, .34, .21), (.62, .65, .68), (.64, .77, .62), (.60, .82, .95)
# floor, walls: bands (up to which height, layer, colour), skirting (height, colour), rail between the bands, crown (height, depth, colour), ceiling, arch: colour of the arches seen from here, door: colour of the door frames
STYLE = dict(
    lobby=dict(floor=('terrazzo', (1, 1, 1)), bands=[(1.2, 'dado', (.24, .33, .60)), (9, 'stucco', CREAM)], skirt=(.16, NAVY), rail=GOLD_, crown=(.26, .20, SNOW), ceil=('coffer', SNOW), arch=NAVY, door=NAVY),
    atrium=dict(floor=('parquet', (.80, .45, .32)), bands=[(1.2, 'dado', (.90, .82, .68)), (9, 'stucco', (.98, .90, .74))], skirt=(.18, DWOOD), rail=(.62, .30, .20), crown=(.24, .18, SNOW), ceil=('plain', SNOW), arch=NAVY, door=DWOOD),
    ring=dict(floor=('pale', (1., .99, .97)), bands=[(1.2, 'dado', (.92, .90, .86)), (9, 'stucco', (.99, .95, .87))], skirt=(.18, (.30, .34, .44)), rail=GOLD_, crown=(.40, .32, SNOW), ceil=('plain', SNOW), arch=NAVY, door=NAVY),
    pop=dict(floor=('pop', (1, 1, 1)), bands=[(9, 'stucco', (.98, .96, .92))], skirt=(.12, SNOW), rail=None, crown=None, ceil=('plain', (.97, .96, .95)), arch=MUST, door=TEAL, walls={'+x': (.99, .80, .30), '-x': (.98, .62, .70)}),
    pop2=dict(floor=('pop', (1, 1, 1)), bands=[(9, 'stucco', (.99, .97, .93))], skirt=(.12, SNOW), rail=None, crown=None, ceil=('plain', (.97, .96, .95)), arch=(.16, .66, .78), door=TEAL, walls={'+x': (.36, .78, .84), '-x': (.62, .52, .90)}),
    white=dict(floor=('pale', (.97, .97, .98)), bands=[(9, 'stucco', (.98, .98, .975))], skirt=(.10, (.90, .90, .90)), rail=None, crown=None, ceil=('plain', SNOW), arch=SNOW, door=(.86, .88, .90), walls={'-x': (.98, .58, .47)}),
    wc=dict(floor=('tiles', (.46, .76, .64)), bands=[(2.2, 'tiles', (.99, .74, .79)), (9, 'stucco', SNOW)], skirt=(.10, (.22, .34, .52)), rail=(.22, .34, .52), crown=None, ceil=('ceiling', SNOW), arch=PINK, door=NAVY),
    wcm=dict(floor=('tiles', (.46, .76, .64)), bands=[(2.2, 'tiles', (.56, .80, .96)), (9, 'stucco', SNOW)], skirt=(.10, (.22, .34, .52)), rail=(.22, .34, .52), crown=None, ceil=('ceiling', SNOW), arch=(.36, .62, .92), door=NAVY),
    shop=dict(floor=('planks', (.98, .80, .58)), bands=[(1.1, 'dado', (.94, .97, .93)), (9, 'stucco', (.52, .83, .72))], skirt=(.14, SNOW), rail=SNOW, crown=(.18, .14, SNOW), ceil=('plain', SNOW), arch=(.20, .62, .52), door=TEAL),
    cafe=dict(floor=('check', (.80, .36, .27)), bands=[(1.45, 'metro', (.14, .52, .52)), (9, 'stucco', (1., .82, .46))], skirt=(.12, (.10, .34, .36)), rail=OAK, crown=(.18, .14, SNOW), ceil=('plain', (.99, .94, .85)), arch=TEAL, door=TEAL),
    kitchen=dict(floor=('tiles', (.70, .74, .78)), bands=[(2.5, 'metro', (.98, .99, .99)), (9, 'stucco', (.80, .91, .92))], skirt=(.12, (.40, .46, .52)), rail=(.14, .52, .52), crown=None, ceil=('ceiling', SNOW), arch=TEAL, door=TEAL),
    passw=dict(floor=('concrete', (.74, .78, .76)), bands=[(1.5, 'stucco', (.26, .56, .54)), (9, 'stucco', (.90, .94, .86))], skirt=(.10, (.18, .36, .36)), rail=(.98, .80, .30), crown=None, ceil=('ceiling', (.93, .95, .92)), arch=GREY, door=(.26, .40, .44)),
    storage=dict(floor=('concrete', (.72, .73, .74)), bands=[(9, 'brick', (.92, .66, .54))], skirt=(.10, (.36, .38, .42)), rail=None, crown=None, ceil=('concrete', (.86, .86, .84)), arch=GREY, door=(.30, .38, .44)),
    workshop=dict(floor=('planks', (.72, .52, .36)), bands=[(1.3, 'dado', (.62, .42, .27)), (9, 'stucco', (.97, .79, .47))], skirt=(.12, WALN), rail=WALN, crown=None, ceil=('plain', (.96, .92, .84)), arch=WALN, door=WALN),
    office=dict(floor=('carpet', (.24, .44, .74)), bands=[(1.1, 'stucco', (.62, .74, .90)), (9, 'stucco', (.90, .94, .98))], skirt=(.12, SNOW), rail=SNOW, crown=None, ceil=('ceiling', SNOW), arch=GREY, door=(.40, .50, .62)),
    archive=dict(floor=('terrazzo', (.78, .74, .52)), bands=[(1.3, 'stucco', (.44, .46, .27)), (9, 'stucco', (.80, .79, .56))], skirt=(.12, (.28, .28, .18)), rail=(.94, .88, .66), crown=None, ceil=('ceiling', (.96, .95, .88)), arch=GREY, door=(.44, .40, .24)),
    security=dict(floor=('check', (.52, .76, .95)), bands=[(2.1, 'stucco', (.17, .40, .76)), (9, 'stucco', (.76, .88, .36))], skirt=(.12, (.10, .20, .42)), rail=(.96, .97, .92), crown=None, ceil=('ceiling', SNOW), arch=NAVY, door=(.16, .30, .60)),
    grand=dict(floor=('slate', (.46, .43, .47)), bands=[(1.45, 'dado', (.42, .23, .15)), (12, 'damask', (.64, .13, .15))], skirt=(.24, (.24, .13, .09)), rail=GOLD_, crown=(.55, .42, (.98, .90, .74)), ceil=('coffer', (.96, .89, .76)), arch=(.97, .93, .84), door=DWOOD),
    red=dict(floor=('parquet', (.86, .62, .46)), bands=[(1.2, 'dado', (.97, .93, .85)), (9, 'stucco', (.74, .20, .22))], skirt=(.18, SNOW), rail=(.99, .95, .87), crown=(.34, .28, SNOW), ceil=('coffer', SNOW), arch=(.98, .94, .86), door=DWOOD),
    night=dict(floor=('carpet', (.30, .35, .66)), bands=[(1.0, 'stucco', (.13, .17, .42)), (9, 'stucco', (.24, .33, .68))], skirt=(.10, (.06, .08, .22)), rail=(.36, .52, .95), crown=None, ceil=('stars', (1, 1, 1)), arch=(.22, .30, .66), door=(.10, .14, .36)),
    print=dict(floor=('planks', (.98, .84, .64)), bands=[(1.1, 'dado', (.96, .97, .93)), (9, 'stucco', (.62, .78, .62))], skirt=(.14, SNOW), rail=SNOW, crown=(.20, .16, SNOW), ceil=('plain', SNOW), arch=(.36, .54, .40), door=(.34, .44, .34)),
    director=dict(floor=('parquet', (.62, .36, .23)), bands=[(1.8, 'dado', (.52, .29, .17)), (9, 'damask', (.20, .46, .35))], skirt=(.18, (.28, .15, .09)), rail=GOLD_, crown=(.30, .24, (.98, .92, .78)), ceil=('coffer', (.97, .92, .82)), arch=DWOOD, door=DWOOD),
    wc2=dict(floor=('check', (.97, .62, .68)), bands=[(2.0, 'tiles', (.98, .80, .83)), (9, 'stucco', SNOW)], skirt=(.10, (.80, .38, .48)), rail=(.80, .38, .48), crown=None, ceil=('ceiling', SNOW), arch=PINK, door=(.80, .38, .48)),
    closet=dict(floor=('concrete', (.80, .76, .70)), bands=[(9, 'stucco', (.90, .87, .78))], skirt=(.10, (.52, .46, .40)), rail=None, crown=None, ceil=('concrete', (.92, .91, .88)), arch=GREY, door=(.44, .40, .36)),
    yard=dict(floor=('asphalt', (.60, .62, .68)), bands=[(.9, 'pale', (.80, .77, .72)), (30, 'brick', (.96, .62, .48))], skirt=(.0, GREY), rail=(.90, .87, .80), crown=None, ceil=None, arch=GREY, door=(.30, .34, .42)))
STYLE['passe'] = STYLE['passw']
def style(k, x=0, z=0): return STYLE['pop2' if k == 'pop' and z > -1 else 'wcm' if k == 'wc' and z > 22 else k]
DF, DW, DC, DT, DO = 15., 14., 5., 9., 4.5 # points per metre: floors, walls, ceilings, thin things, outside

# ---------------------------------------------------------------- tools
def Q4(p, n, uv, st, c, t, lay, g=0): # a square that looks to n
    a, b, d = np.array(p[0], float), np.array(p[1], float), np.array(p[2], float)
    if np.cross(b - a, d - a) @ np.array(n, float) < 0: p, uv, st = p[::-1], uv[::-1], st[::-1]; t = t[::-1] if isinstance(t, list) else t
    quad([tuple(e) for e in p], uv, st, c, t, L[lay], g)
def mould(w, at, u0, u1, prof, lay, t, d=DT, g=0): # a profile [(how far out, height)] from below to above, drawn along a wall
    if u1 - u0 < .02: return
    ln = [0.]; [ln.append(ln[-1] + math.dist(a, b)) for a, b in zip(prof, prof[1:])]; c = chart(u1 - u0, ln[-1], d, max(.12, ln[-1])); k = SIZE[lay]; n = np.array(NORM[w], float)
    for i in range(len(prof) - 1):
        (a, y0), (b, y1) = prof[i], prof[i + 1]; o = n*(y1 - y0) + np.array((0, a - b, 0.)); p = [spot(w, at, u0, y0, a), spot(w, at, u1, y0, a), spot(w, at, u1, y1, b), spot(w, at, u0, y1, b)]; Q4(p, o if np.linalg.norm(o) > 1e-6 else n, [(u0/k, ln[i]/k), (u1/k, ln[i]/k), (u1/k, ln[i + 1]/k), (u0/k, ln[i + 1]/k)], [(0, ln[i]), (u1 - u0, ln[i]), (u1 - u0, ln[i + 1]), (0, ln[i + 1])], c, t, lay, g)
def slab_(x0, x1, y0, y1, z0, z1, lay, t, d=DT, f='+x-x+z-z+y-y', g=0): block(x0, x1, y0, y1, z0, z1, lay, t, d, f, g)
def minus(r, holes): # rectangles that stay of r = (x0, x1, z0, z1) without the holes
    out = [r]
    for h in holes:
        new = []
        for x0, x1, z0, z1 in out:
            a, b, c, d = max(x0, h[0]), min(x1, h[1]), max(z0, h[2]), min(z1, h[3])
            if a >= b or c >= d: new.append((x0, x1, z0, z1)); continue
            if c > z0: new.append((x0, x1, z0, c))
            if d < z1: new.append((x0, x1, d, z1))
            if a > x0: new.append((x0, a, c, d))
            if b < x1: new.append((b, x1, c, d))
        out = new
    return [r for r in out if r[1] - r[0] > .02 and r[3] - r[2] > .02]
def ground(x0, x1, z0, z1, y, lay, t, d=DF, g=0, m=12.): # looks up, in pieces of at most m metres
    for a, b in split(x0, x1, m):
        for c, e in split(z0, z1, m): rect('+y', y, a, b, -e, -c, lay, t, d, g)
def above(x0, x1, z0, z1, y, lay, t, d=DC, g=0, m=12.):
    for a, b in split(x0, x1, m):
        for c, e in split(z0, z1, m): rect('-y', y, a, b, c, e, lay, t, d, g)
def sign(name, w, at, u, v, wide=None, high=None, out=.035, g=0, edge=(.12, .13, .18)): # a board with a picture on a wall, u and v its middle
    lay, a, b, c, d = CELLS[name]; r = (c - a)/(d - b); wide = wide or high*r; high = wide/r; u0, u1, v0, v1 = u - wide/2, u + wide/2, v - high/2, v + high/2
    rect(w, at + (1 if w[0] == '+' else -1)*out, u0, u1, v0, v1, lay, (1, 1, 1), 14., g, uv=[(a, b), (c, b), (c, d), (a, d)])
    if out > .012 and edge: mould(w, at, u0, u1, [(0, v0), (out, v0)], 'plain', edge); mould(w, at, u0, u1, [(out, v1), (0, v1)], 'plain', edge); side(w, at, u0, v0, v1, out, -1, edge); side(w, at, u1, v0, v1, out, 1, edge)
def side(w, at, u, v0, v1, out, sg, t, lay='plain', d=DT): # the narrow edge of something that stands out of a wall
    p = [spot(w, at, u, v0, 0), spot(w, at, u, v0, out), spot(w, at, u, v1, out), spot(w, at, u, v1, 0)]; n = np.array(WAYS[w][0], float)*sg; Q4(p, n, [(0, v0), (out, v0), (out, v1), (0, v1)], [(0, 0), (out, 0), (out, v1 - v0), (0, v1 - v0)], chart(out, v1 - v0, d, .2), t, lay)
def lamp(k, x, y, z, p, c='warm', to=None, r=.12, w=None, d=None, cone=75): LAMPS.append(dict(k=k, x=x, y=y, z=z, p=p, c=c, to=to, r=r, w=w, d=d, cone=cone))
def inst(n, x, y, z, a=0., k=1., **o): INST.append(dict(n=n, x=round(x, 3), y=round(y, 3), z=round(z, 3), a=round(a, 4), k=k, **o))
def to_u(w, x, z): return {'+x': -z, '-x': z, '+z': x, '-z': -x}[w]

# ---------------------------------------------------------------- walls
def wall_face(w, at, u0, u1, v0, v1, own=None):
    ax = w[1]; cuts = sorted({u0, u1} | {q for r in ROOMS for q in ([r['x0'], r['x1']] if ax == 'z' else [r['z0'], r['z1']]) for q in [to_u(w, q, q)] if u0 < q < u1} | ({to_u(w, 0, -1), to_u(w, 0, 22)} if ax == 'x' else set()) ); cuts = [c for c in cuts if u0 <= c <= u1]
    parts = []
    for a, b in zip(cuts, cuts[1:]):
        if b - a < .003: continue
        x, _, z = spot(w, at, (a + b)/2, 0, .28); k = room_at(x, v0 + .3 if v0 > UP - .5 else .3, z); q = style(k, x, z)
        if parts and parts[-1][2] is q and parts[-1][3] == k: parts[-1][1] = b
        else: parts.append([a, b, q, k])
    for a, b, q, k in parts: dress(w, at, a, b, v0, v1, q, k)
def dress(w, at, u0, u1, v0, v1, q, k):
    base = 0. if k == 'yard' else RM[k]['y']; y0 = base; den = DO if k == 'yard' else DW; pm = (u0 + u1)/2; x, _, z = spot(w, at, pm, 0, .2)
    if k == 'ring' and v0 < UP - .3: base = 0
    for y1, lay, t in q['bands']:
        a, b = max(v0, y0), min(v1, base + y1); y0 = base + y1
        if b - a < .01: continue
        t = q.get('walls', {}).get(w, t)
        if k == 'storage' and w == '+z' and at < -29: # little green tiles around the gate
            for p, r, l_, c_, d0, d1 in ((u0, u1, 'mosaic', (1, 1, 1), a, min(b, 3.9)), (u0, u1, lay, t, max(a, 3.9), b)):
                if d1 - d0 > .01: [rect(w, at, e, f, d0, d1, l_, c_, den) for e, f in split(p, r, 14)]
            continue
        for e, f in split(u0, u1, 14): rect(w, at, e, f, a, b, lay, t, den)
        if q['rail'] and b < v1 - .02 and abs(b - (base + y1)) < .01 and k != 'yard': mould(w, at, u0, u1, [(0, b - .045), (.030, b - .030), (.036, b + .018), (.018, b + .040), (0, b + .042)], 'plain', q['rail'])
        if k == 'yard' and abs(b - .9) < .01 and v0 < .5: mould(w, at, u0, u1, [(0, b - .10), (.06, b - .08), (.06, b), (0, b + .04)], 'plain', q['rail'], DO)
    if q['skirt'][0] and abs(v0 - base) < .02: h = q['skirt'][0]; mould(w, at, u0, u1, [(.026, base), (.026, base + h - .02), (0, base + h)], 'plain', q['skirt'][1])
    roof_ = {'yard': 99}.get(k, RM[k]['top'] if k != 'atrium' else CEIL)
    if q['crown'] and abs(v1 - roof_) < .02: h, d, c = q['crown']; mould(w, at, u0, u1, [(0, roof_ - h - .05), (.025, roof_ - h - .03), (.025, roof_ - h), (d*.42, roof_ - h*.52), (d*.86, roof_ - h*.24), (d, roof_ - .05), (d, roof_)], 'plain', c)
def walls():
    ends = {(g['way'], round(g['at'], 2), round(e, 2)) for g in GAPS for e in (g['a'], g['b'])}
    for s in S:
        if s['m'] not in ('wall', 'panel') or s.get('glass'): continue
        way = s['way']; at = (s['z0'] + s['z1'])/2 if way == 'x' else (s['x0'] + s['x1'])/2; long_ = ('+z', '-z') if way == 'x' else ('+x', '-x'); narrow = ('+x', '-x') if way == 'x' else ('+z', '-z')
        for f in faces(s, long_): wall_face(*f)
        for w in narrow:
            e = {'+x': s['x1'], '-x': s['x0'], '+z': s['z1'], '-z': s['z0']}[w]
            if (way, round(at, 2), round(e, 2)) in ends: continue # the arch or the frame covers it
            for f in faces(s, (w,)): wall_face(*f)
        if s['m'] == 'panel' or s['y1'] < s['y0'] + 5 and not s.get('over'):
            for f in faces(s, ('+y',)): k = room_at((s['x0'] + s['x1'])/2, s['y0'] + .4, (s['z0'] + s['z1'])/2); rect(*f, 'plain', SNOW if s['m'] == 'panel' else shade(style(k)['door'], 1.1), DW)
            if s['m'] == 'panel': # a white cap
                x0, x1, z0, z1, y = s['x0'] - .03, s['x1'] + .03, s['z0'] - .03, s['z1'] + .03, s['y1']; slab_(x0, x1, y, y + .06, z0, z1, 'plain', (.93, .93, .93))

# ---------------------------------------------------------------- openings
def contour(a, b, h, r, n=9): # up on the left side, around, down on the right side
    p = [(a, 0.)]
    if r > .01: p += [(a + r - r*math.cos(t), h - r + r*math.sin(t)) for t in np.linspace(0, PI/2, n)]; p += [(b - r + r*math.sin(t), h - r + r*math.cos(t)) for t in np.linspace(0, PI/2, n)]
    else: p += [(a, h), (b, h)]
    p += [(b, 0.)]; out = [p[0]]
    for q in p[1:]:
        if math.dist(q, out[-1]) > 1e-4: out.append(q)
    return out
def offset(p, w): # the same line, w further out
    n = len(p); d = []
    for i in range(n - 1): x, y = p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]; l = math.hypot(x, y); d.append((-y/l, x/l))
    out = []
    for i in range(n): a = d[max(0, i - 1)]; b = d[min(n - 2, i)]; m = (a[0] + b[0], a[1] + b[1]); k = 2/(m[0]**2 + m[1]**2); out.append((p[i][0] + m[0]*k*w, p[i][1] + m[1]*k*w))
    return out
def portal(g, r, wide, dep, sides, inner, lay='plain', base=0.): # the casing around an opening. sides: colours on the + side and on the - side, inner: colour of the reveal
    way, at, t, y = g['way'], g['at'], g['t']/2, g['y']; p = contour(g['a'], g['b'], g['h'], r); q = offset(p, wide); P3 = (lambda u, v, o: (u, y + v, at + o)) if way == 'x' else (lambda u, v, o: (at + o, y + v, u)); s = [0.]; [s.append(s[-1] + math.dist(a, b)) for a, b in zip(p, p[1:])]; mid = ((g['a'] + g['b'])/2, g['h']*.4); k = SIZE[lay]
    for sg, col in zip((1, -1), sides):
        if col is None: continue
        f = t + dep; c = chart(s[-1], wide + dep, DT, wide); n = P3(0, 0, sg); n = np.array(n) - np.array(P3(0, 0, 0))
        for i in range(len(p) - 1):
            a, b, e, d = p[i], p[i + 1], q[i + 1], q[i]; o = np.array(P3(d[0] - a[0] + e[0] - b[0], d[1] - a[1] + e[1] - b[1], 0)) - np.array(P3(0, 0, 0)); st = lambda j, v: (s[j], v)
            Q4([P3(*a, sg*f), P3(*b, sg*f), P3(*e, sg*f), P3(*d, sg*f)], n, [(s[i]/k, 0), (s[i + 1]/k, 0), (s[i + 1]/k, wide/k), (s[i]/k, wide/k)], [st(i, 0), st(i + 1, 0), st(i + 1, wide), st(i, wide)], c, col, lay)
            Q4([P3(*d, sg*f), P3(*e, sg*f), P3(*e, sg*t), P3(*d, sg*t)], o, [(s[i]/k, wide/k), (s[i + 1]/k, wide/k), (s[i + 1]/k, (wide + dep)/k), (s[i]/k, (wide + dep)/k)], [st(i, wide), st(i + 1, wide), st(i + 1, wide + dep), st(i, wide + dep)], c, shade(col, .92), lay)
        if base: # its feet stand on blocks
            for u0, u1 in ((g['a'] - wide - .03, g['a'] + .0), (g['b'] - .0, g['b'] + wide + .03)):
                w0, w1 = sorted((at + sg*t, at + sg*(f + .03))); (slab_(u0, u1, y, y + base, w0, w1, 'plain', shade(col, .86), DT, '+x-x+z+y' if sg > 0 else '+x-x-z+y') if way == 'x' else slab_(w0, w1, y, y + base, u0, u1, 'plain', shade(col, .86), DT, '+x+z-z+y' if sg > 0 else '-x+z-z+y'))
    f0, f1 = (-t - dep if sides[1] is not None else -t), (t + dep if sides[0] is not None else t); c = chart(s[-1], f1 - f0, DT, .5)
    for i in range(len(p) - 1):
        a, b = p[i], p[i + 1]; m = ((a[0] + b[0])/2, (a[1] + b[1])/2); o = np.array(P3(mid[0] - m[0], mid[1] - m[1], 0)) - np.array(P3(0, 0, 0)); e = np.cross(np.array(P3(*b, 0)) - np.array(P3(*a, 0)), np.array(P3(0, 0, 1)) - np.array(P3(0, 0, 0))); e = e if e @ o > 0 else -e
        Q4([P3(*a, f0), P3(*b, f0), P3(*b, f1), P3(*a, f1)], e, [(s[i]/k, 0), (s[i + 1]/k, 0), (s[i + 1]/k, (f1 - f0)/k), (s[i]/k, (f1 - f0)/k)], [(s[i], 0), (s[i + 1], 0), (s[i + 1], f1 - f0), (s[i], f1 - f0)], c, inner, lay)
def corners(g, r): # what stays of the wall between a round arch and the square hole behind it
    way, at, t, y, h = g['way'], g['at'], g['t']/2, g['y'], g['h']; n = 9
    for sg in (1, -1):
        w = ('+' if sg > 0 else '-') + ('z' if way == 'x' else 'x'); mx = (g['a'] + g['b'])/2; x, z = (mx, at + sg*(t + .3)) if way == 'x' else (at + sg*(t + .3), mx); k = room_at(x, y + .4, z); q = style(k, x, z); base = 0 if k == 'yard' else RM[k]['y']; lay, c = next((l, c) for b, l, c in q['bands'] if base + b > y + h - .5*r); c = q.get('walls', {}).get(w, c)
        for u, s in ((g['a'], 1), (g['b'], -1)):
            arc = [(u + s*(r - r*math.cos(a)), y + h - r + r*math.sin(a)) for a in np.linspace(0, PI/2, n)]; pts = [(u, y + h)] + arc; f = at + sg*t; ch = chart(r, r, DW)
            for i in range(1, len(pts) - 1):
                tr = [pts[0], pts[i], pts[i + 1]]; p3 = [((a, b, f) if way == 'x' else (f, b, a)) for a, b in tr]; uu_ = [to_u(w, a, a) for a, _ in tr]; o = np.cross(np.array(p3[1]) - p3[0], np.array(p3[2]) - p3[0]) @ np.array(NORM[w]); j = (0, 1, 2) if o > 0 else (0, 2, 1); kk = SIZE[lay]; lo = min(to_u(w, u, u), to_u(w, u + s*r, u + s*r)); tri([p3[e] for e in j], [(uu_[e]/kk, tr[e][1]/kk) for e in j], [(uu_[e] - lo, tr[e][1] - (y + h - r)) for e in j], ch, c, L[lay])
ARCH = { # some have a colour of their own: (way, at, from) -> on the + side, on the - side, inside
    ('z', -14, -10): ((.17, .26, .58), (1., .80, .24), (.17, .26, .58)), ('z', -14, 5.4): (RED, (.16, .72, .82), RED), ('z', 14, -10): (SNOW, GREEN, GREEN), ('z', 14, 5.4): (SNOW, (.17, .26, .58), (.17, .26, .58)),
    ('x', -1, -39): ((.20, .72, .46), (.20, .72, .46), (.99, .80, .26)), ('x', -1, -23.4): ((.99, .78, .24), (.99, .78, .24), (.18, .68, .80)), ('x', 14, -7): (NAVY, (.17, .26, .58), GOLD_), ('x', 14, 28.4): (TEAL, SNOW, TEAL), ('x', 14, -30.8): (PINK, (.99, .80, .26), PINK),
    ('z', -14, 19.5): (NAVY, (.20, .62, .52), (.20, .62, .52)), ('z', 14, 19.5): (TEAL, NAVY, MUST), ('z', -28, 24): ((.20, .62, .52), PINK, PINK), ('z', -31, 17): (PINK, PINK, PINK), ('z', -31, 25.2): ((.36, .62, .92), (.36, .62, .92), (.36, .62, .92))}
def openings():
    for g in GAPS:
        w = g['b'] - g['a']; mx = (g['a'] + g['b'])/2; key = (g['way'], g['at'], g['a']); up = g['y'] > 1; f = lambda sg: (mx, g['y'] + .4, g['at'] + sg*(g['t']/2 + .4)) if g['way'] == 'x' else (g['at'] + sg*(g['t']/2 + .4), g['y'] + .4, mx); A, B = [room_at(*f(s)) for s in (1, -1)]; qa, qb = [style(k, f(s)[0], f(s)[2]) for k, s in ((A, 1), (B, -1))]
        if g['kind'] in ('arch', 'wide'):
            r = min(w/2, g['h'] - 2.05) if g['kind'] == 'arch' else 1.6; big_ = g['h'] > 4.6; wide = .62 if g['h'] > 5.5 else .46 if big_ else .36 if g['h'] > 2.9 else .22; sides = (qa['arch'], qb['arch'], qa['arch']); sides = ARCH.get(key if not up else None, sides); corners(g, r); portal(g, r, wide, .12 if big_ else .09, sides[:2], sides[2], base=.42 if g['h'] > 3 else .22)
        elif g['kind'] in ('door', 'slide', 'gate'):
            c = (qa['door'], qb['door']); steel = g['kind'] != 'door'; portal(g, 0, .20 if steel else .13, .06, (c[0] if A != 'yard' else (.34, .38, .46), c[1] if B != 'yard' else (.34, .38, .46)), shade(c[0], 1.0) if A != 'yard' else shade(c[1], 1.0))
        elif g['kind'] == 'hatch':
            c = (.92, .95, .95); portal(dict(g, y=g['y'] + g['sill'], h=g['h'] - g['sill']), 0, .12, .05, (c, c), c); a, b, y = g['a'], g['b'], g['y'] + g['sill']; slab_(g['at'] - .42, g['at'] + .42, y - .02, y + .06, a - .1, b + .1, 'grain', OAK, DW) # the counter between the café and the kitchen
        elif g['kind'] == 'glass': window(g, A, B, qa, qb)
def window(g, A, B, qa, qb):
    out = 'yard' in (A, B); y0, y1 = g['y'] + g['sill'], g['y'] + g['h']; way, at, t = g['way'], g['at'], g['t']/2; c = {'security': (.16, .26, .48), 'atrium': (.16, .26, .48)}.get(A if A != 'yard' else B, (.93, .93, .92)); portal(dict(g, y=y0, h=y1 - y0), 0, .12, .045, tuple(None if k == 'yard' else c for k in (A, B)), shade(c, .98)); W = g['b'] - g['a']; n = max(2, round(W/1.5)); m = 1 if y1 - y0 > 2.3 else 0
    def bar_(u0, u1, v0, v1, d=.05): slab_(u0, u1, v0, v1, at - d, at + d, 'plain', c, DT) if way == 'x' else slab_(at - d, at + d, v0, v1, u0, u1, 'plain', c, DT)
    e = .07; bar_(g['a'], g['b'], y0, y0 + e); bar_(g['a'], g['b'], y1 - e, y1); [bar_(u, u + e, y0 + e, y1 - e) for u in [g['a']] + [g['b'] - e]]; [bar_(g['a'] + W*i/n - e/2, g['a'] + W*i/n + e/2, y0 + e, y1 - e) for i in range(1, n)]
    if m: v = y1 - (y1 - y0)*.30; bar_(g['a'] + e, g['b'] - e, v - .03, v + .03, .04)
    if g['sill'] > .3 or not out: # a board to lean on
        for sg, k in ((1, A), (-1, B)):
            if k == 'yard': continue
            w0, w1 = sorted((at + sg*.05, at + sg*(t + .14))); slab_(g['a'] - .1, g['b'] + .1, y0 - .05, y0 + .02, w0, w1, 'plain', c, DT) if way == 'x' else slab_(w0, w1, y0 - .05, y0 + .02, g['a'] - .1, g['b'] + .1, 'plain', c, DT)
    GLASS.append([way, at, g['a'], g['b'], y0, y1, 1 if out else 0]) # the pane itself is drawn on the phone
    if out: # daylight comes in here
        sg = 1 if A != 'yard' else -1; o = (mx_, (y0 + y1)/2, at - sg*.35) if (mx_ := (g['a'] + g['b'])/2) is not None and way == 'x' else (at - sg*.35, (y0 + y1)/2, (g['a'] + g['b'])/2); lamp('area', *o, 4.6*W*(y1 - y0)*(1. if g['y'] < 1 else .8), 'sky', to=(o[0] + (0 if way == 'x' else sg), o[1] - .15, o[2] + (sg if way == 'x' else 0)), w=W*.96, d=(y1 - y0)*.96)

# ---------------------------------------------------------------- floors and ceilings
LIGHTS_ON = (-8.6, 8.6, -10.2, 7.6) # the glass roof above the atrium
def floors():
    for r in ROOMS:
        if r.get('out'): continue
        k = r['k']; parts = [(k, (r['x0'], r['x1'], r['z0'], r['z1']))]
        if k == 'pop': parts = [('pop', (r['x0'], r['x1'], r['z0'], -1)), ('pop2', (r['x0'], r['x1'], -1, r['z1']))]
        for k2, q in parts:
            s = STYLE[k2]; lay, t = s['floor']
            for e in minus(q, HOLES if r['l'] else []):
                if k == 'atrium': # a border of dark wood, and a round piece of marble under the great thinker
                    continue
                ground(*e, r['y'], lay, t)
            lay, t = s['ceil']; top_ = r['top'] if k != 'atrium' else CEIL; hole = [LIGHTS_ON] if k == 'ring' else HOLES if r['l'] == 0 else []
            for e in minus(q, hole): above(*e, top_, lay, t, 6. if lay != 'stars' else 2., 235 if lay == 'stars' else 0)
    # the atrium
    x0, x1, z0, z1 = -14, 14, -16, 14; b = .9; P0 = STYLE['atrium']['floor'][1]
    for e in minus((x0, x1, z0, z1), [(x0 + b, x1 - b, z0 + b, z1 - b)]): ground(*e, 0, 'planks', (.42, .22, .16))
    ground(x0 + b, x1 - b, z0 + b, z1 - b, 0, 'parquet', P0)
    for r1, r0, lay, t in ((3.7, 3.45, 'marble', (.93, .72, .34)), (3.45, 2.7, 'marble', (.20, .24, .46)), (2.7, 2.5, 'marble', (.93, .72, .34)), (2.5, 0, 'marble', (.96, .94, .90))): disc(0, .012, 5.6, r1, lay, t, 40, DF, r0)
    for i in range(16): # a star of two colours in the dark ring
        a, da = i*PI/8, PI/22; f = lambda q, e: (q*math.sin(e), .016, 5.6 + q*math.cos(e)); flat([f(2.74, a - da), f(2.74, a + da), f(3.42, a)], 'marble', (.95, .92, .84) if i % 2 else (.80, .28, .24), DF)
    ground(-1.5, 1.5, 9.5, 30, .012, 'fabric', (.66, .14, .15), DF); [ground(a, a + .12, 9.5, 30, .016, 'fabric', GOLD_, DF) for a in (-1.42, 1.30)] # a red carpet from the doors to the statue
    lay, a, b_, c, d = CELLS['mat']; rect('+y', .022, -1.3, 1.3, -28.9, -27.6, lay, (1, 1, 1), DF, uv=[(a, b_), (c, b_), (c, d), (a, d)])
    lay, a, b_, c, d = CELLS['rug']; rect('+y', UP + .012, -9.6, -4.4, 21.2, 24.4, lay, (1, 1, 1), DF, uv=[(a, b_), (c, b_), (c, d), (a, d)])
    # around the holes: the edge of the floor
    for i, h in enumerate(HOLES):
        for w, at, u0, u1 in (('-x', h[1], h[2], h[3]), ('+x', h[0], -h[3], -h[2]), ('-z', h[3], -h[1], -h[0]), ('+z', h[2], h[0], h[1])):
            if i and w[1] == 'x' and False: continue
            c = STYLE['ring' if i == 0 else 'white']['crown']; rect(w, at, u0, u1, CEIL, UP, 'plain', SNOW, DW); mould(w, at, u0, u1, [(0, UP - .16), (.03, UP - .14), (.03, UP - .02), (0, UP + .0)], 'plain', GOLD_ if i == 0 else (.80, .82, .84)); mould(w, at, u0, u1, [(0, CEIL), (.05, CEIL + .0), (.05, CEIL + .07), (0, CEIL + .09)], 'plain', SNOW)
    # the glass roof
    a, b_, c, d = LIGHTS_ON; y = TOP + .75
    for w, at, u0, u1 in (('-x', b_, c, d), ('+x', a, -d, -c), ('-z', d, -b_, -a), ('+z', c, a, b_)): rect(w, at, u0, u1, TOP, y, 'plain', SNOW, DW); mould(w, at, u0, u1, [(0, TOP), (.14, TOP), (.14, TOP + .10), (0, TOP + .14)], 'plain', GOLD_)
    n, m = 6, 6
    for i in range(1, n): x = a + (b_ - a)*i/n; slab_(x - .06, x + .06, y - .22, y, c, d, 'plain', SNOW, DT, '+x-x-y')
    for i in range(1, m): z = c + (d - c)*i/m; slab_(a, b_, y - .16, y, z - .05, z + .05, 'plain', SNOW, DT, '+z-z-y')
    SKY.append([a, b_, c, d, y]); lamp('area', (a + b_)/2, y - .02, (c + d)/2, 2.9*(b_ - a)*(d - c), 'sky', to=((a + b_)/2, 0, (c + d)/2), w=b_ - a, d=d - c)
    # beams under the ceilings of the big halls
    def beams(k, xs, zs, w=.36, h=.34, t=SNOW):
        r = RM[k]; y1 = r['top']
        for x in xs: slab_(x - w/2, x + w/2, y1 - h, y1, r['z0'] + .2, r['z1'] - .2, 'plain', t, DC, '+x-x-y')
        for z in zs: slab_(r['x0'] + .2, r['x1'] - .2, y1 - h + .02, y1, z - w/2, z + w/2, 'plain', t, DC, '+z-z-y')
    beams('pop', (-35, -28, -21), (-10.5, -5.5, 4, 9), .22, .30, (.93, .93, .94)); beams('white', (21, 28, 35), (-8.5, 6.5), .22, .30, (.95, .95, .95)); beams('shop', (-21,), (19.4, 24.8), .24, .26); beams('cafe', (20, 26), (22,), .26, .30, (.62, .40, .24)); beams('print', (21, 28, 35), (), .24, .30); beams('workshop', (-19.4, -14.6), (), .26, .30, WALN); beams('storage', (-36, -30), (), .3, .34, (.80, .80, .78))

# ---------------------------------------------------------------- stairs and railings
def stairs():
    for s in S:
        if s['k'] != 'r': continue
        ax, thin = s['ax'], s.get('thin'); a, b = (s['x0'], s['x1']) if ax == 'x' else (s['z0'], s['z1']); c, d = (s['z0'], s['z1']) if ax == 'x' else (s['x0'], s['x1']); n = 32; up = 1 if s['yb'] > s['ya'] else -1; lo, hi = (a, b) if up > 0 else (b, a) # from the foot to the head
        P3 = (lambda u, y, v: (u, y, v)) if ax == 'x' else (lambda u, y, v: (v, y, u)); st = (hi - lo)/n; rise = UP/n; W = d - c; strips = [(c, c + W*.17, 'marble', (.95, .93, .89)), (c + W*.17, d - W*.17, 'fabric', (.70, .14, .15)), (d - W*.17, d, 'marble', (.95, .93, .89))] if not thin else [(c, d, 'terrazzo' if ax == 'x' and abs(a) < 28 else 'concrete', (1, 1, 1) if ax == 'x' and abs(a) < 28 else (.80, .84, .82))]
        for v0, v1, lay, t in strips:
            k = SIZE[lay]; ln = n*(abs(st) + rise); ch = chart(v1 - v0, ln, 11.); q = 0.
            for i in range(n):
                u0, u1, y0, y1 = lo + st*i, lo + st*(i + 1), rise*i, rise*(i + 1); f = lambda v, s_: (v - v0, s_); nz = np.array(P3(-math.copysign(1, st), 0, 0)) # riser, then tread with a small nose
                Q4([P3(u0, y0, v0), P3(u0, y0, v1), P3(u0, y1, v1), P3(u0, y1, v0)], nz, [(v0/k, q/k), (v1/k, q/k), (v1/k, (q + rise)/k), (v0/k, (q + rise)/k)], [f(v0, q), f(v1, q), f(v1, q + rise), f(v0, q + rise)], ch, shade(t, .80), lay); q += rise
                Q4([P3(u0, y1, v0), P3(u0, y1, v1), P3(u1, y1, v1), P3(u1, y1, v0)], (0, 1, 0), [(v0/k, q/k), (v1/k, q/k), (v1/k, (q + abs(st))/k), (v0/k, (q + abs(st))/k)], [f(v0, q), f(v1, q), f(v1, q + abs(st)), f(v0, q + abs(st))], ch, t, lay); q += abs(st)
        sl = math.hypot(hi - lo, UP); t = SNOW if thin else (.96, .93, .87)
        for v, sg in ((c - .02, -1), (d + .02, 1)): # its sides
            nn = np.array(P3(0, 0, sg)); lo2 = -.34 if thin else None
            if thin: flat_([P3(lo, -.0, v), P3(lo + st*1.2, -.0, v), P3(hi, UP - .34, v), P3(hi, UP + .02, v), P3(lo, rise + .02, v)], nn, 'plain', t)
            else: flat_([P3(lo, 0, v), P3(hi, 0, v), P3(hi, UP + .02, v), P3(lo, rise + .02, v)], nn, 'stucco', (.93, .86, .72)); mouldline([P3(lo, rise*.6, v), P3(hi, UP - .10, v)], nn, .05, .20, GOLD_)
        if thin: flat_([P3(lo + st*1.2, 0, c), P3(lo + st*1.2, 0, d), P3(hi, UP - .34, d), P3(hi, UP - .34, c)], (0, -1, 0), 'plain', SNOW)
def flat_(p, n, lay, t, d=DW): a, b, c = [np.array(q, float) for q in p[:3]]; flat(p if np.cross(b - a, c - a) @ np.array(n, float) > 0 else p[::-1], lay, t, d)
def mouldline(p, n, out, h, t): # a band along a sloping side
    a, b = [np.array(q, float) for q in p]; n = np.array(n, float); u = np.array((0, 1., 0)); q = [a - u*h/2, b - u*h/2, b + u*h/2, a + u*h/2]; flat_([tuple(e + n*out) for e in q], n, 'plain', t, DT); flat_([tuple(q[3]), tuple(q[2]), tuple(q[2] + n*out), tuple(q[3] + n*out)], u, 'plain', t, DT); flat_([tuple(q[0]), tuple(q[1]), tuple(q[1] + n*out), tuple(q[0] + n*out)], -u, 'plain', t, DT)
def rails():
    for r in M['RAILS']:
        a, b = np.array((r['x0'], r['y'], r['z0']), float), np.array((r['x1'], r.get('y2', r['y']), r['z1']), float); l = float(np.linalg.norm(b - a)); out = r['x0'] > 42 or (r['x1'] > 42); hr = (.42, .44, .48) if out else OAK if r['y'] > 1 or abs(r['x0']) < 4 else (.90, .91, .92); up = np.array((0, 1.02, 0)); n = max(1, round(l/1.6)); d = (b - a)/l
        pipe([tuple(a + up), tuple(b + up)], .042, 'grain' if hr is OAK else 'plain', hr, 8)
        for i in range(n + 1): p = a + (b - a)*i/n; p = p + d*(.03 if i == 0 else -.03 if i == n else 0); bar(tuple(p - (0, .05, 0)), tuple(p + up), .035, 'metal', (.80, .82, .85) if not out else hr)
        if out: [pipe([tuple(a + (0, h, 0)), tuple(b + (0, h, 0))], .018, 'plain', hr, 6) for h in (.2, .4, .6, .8)]
        else: GLASS.append(['r', *[round(float(v), 3) for v in (*a, *b)], .06, .94])

# ---------------------------------------------------------------- paintings: frames, plates, lamps
LOOK_ = dict(grand=('gold', .19, .10), red=('gold', .16, .09), director=('gold', .14, .08), ring=('thin', .07, .05), pop=('loud', .10, .07), white=('thin', .06, .05), night=('silver', .11, .07), print=('black', .06, .045), atrium=('gold', .20, .11))
LOUD = [(.96, .30, .28), (.18, .66, .80), (.99, .78, .22), (.98, .98, .96), (.46, .30, .84), (.22, .74, .48)]
def frames():
    for f in FRAMES + [dict(g, big=1) for g in GIANTS]:
        kind, wide, dep = LOOK_[f['r']]; big_ = f.get('big'); wide *= 1.5 if big_ else 1.; dep *= 1.25 if big_ else 1.; a = f['a']; W, HH = f['w'], f['h']; c0, s0 = math.cos(a), math.sin(a); P3 = lambda u, v, o: (f['x'] + u*c0 + o*s0, f['y'] + v, f['z'] - u*s0 + o*c0); n = lambda u, v, o: np.array(P3(u, v, o)) - np.array(P3(0, 0, 0)); back = -.028
        t, t2 = dict(gold=((.96, .70, .28), (.80, .52, .18)), thin=((.93, .78, .56), (.80, .62, .42)), silver=((.78, .82, .90), (.52, .58, .72)), black=((.14, .14, .17), (.10, .10, .13)))[kind] if kind != 'loud' else (LOUD[f['i'] % 6], shade(LOUD[f['i'] % 6], .8)); t = (.97, .97, .95) if kind == 'thin' and f['r'] == 'white' and f['i'] % 2 else t; t2 = shade(t, .84) if kind == 'thin' else t2
        prof = [(0, .004), (.012, dep*.55), (wide*.30, dep*.50), (wide*.42, dep*.92), (wide*.70, dep), (wide*.92, dep*.62), (wide, 0)] if kind in ('gold', 'silver') else [(0, .004), (.006, dep), (wide - .01, dep), (wide, dep - .02), (wide, 0)]
        with D_.size(.5):
            for (du, dv, L2, cu, cv) in ((1, 0, W, 0, -HH/2), (0, 1, HH, W/2, 0), (-1, 0, W, 0, HH/2), (0, -1, HH, -W/2, 0)): # four sides with mitred corners
                ou, ov = dv, -du; ln = [0.]; [ln.append(ln[-1] + math.dist(p, q)) for p, q in zip(prof, prof[1:])]; ch = chart(L2 + 2*wide, ln[-1], 14., wide)
                for i in range(len(prof) - 1):
                    (p0, o0), (p1, o1) = prof[i], prof[i + 1]; e = lambda s_, p, o: P3(cu + ou*p + du*s_*(L2/2 + p), cv + ov*p + dv*s_*(L2/2 + p), back + o); p4 = [e(-1, p0, o0), e(1, p0, o0), e(1, p1, o1), e(-1, p1, o1)]; nn = n(ou*(o0 - o1), ov*(o0 - o1), p1 - p0); mid_ = L2/2 + wide; kk = SIZE['plain']
                    Q4(p4, nn, [(0, ln[i]/kk), (L2/kk, ln[i]/kk), (L2/kk, ln[i + 1]/kk), (0, ln[i + 1]/kk)], [(mid_ - L2/2 - p0, ln[i]), (mid_ + L2/2 + p0, ln[i]), (mid_ + L2/2 + p1, ln[i + 1]), (mid_ - L2/2 - p1, ln[i + 1])], ch, t2 if (i in (1, 5)) and kind in ('gold', 'silver') or i == 0 else t, 'metal', 0)
        # the picture itself is drawn on the phone; here it only gets its place on the map of light
        k0 = len(P); p4 = [P3(-W/2, -HH/2, back + .012), P3(W/2, -HH/2, back + .012), P3(W/2, HH/2, back + .012), P3(-W/2, HH/2, back + .012)]; quad(p4, [(0, 0), (1, 0), (1, 1), (0, 1)], [(0, 0), (W, 0), (W, HH), (0, HH)], chart(W, HH, 12.), (.5, .5, .5), L['plain']); PICS.append(k0)
        w = {0: '+z', 1: '+x', 2: '-z', 3: '-x'}[round((a % (2*PI))/(PI/2)) % 4]; at = {'x': f['x'], 'z': f['z']}[w[1]] - (1 if w[0] == '+' else -1)*.035; u = to_u(w, f['x'], f['z']) # a small plate beside it
        sign('label', w, at, u + W/2 + wide + .30, RM[f['r']]['y'] + (1.42 if not big_ else 1.36), wide=.26 if not big_ else .4, out=.012, edge=None)
        y1 = min((RM[f['r']]['top'] if f['r'] != 'atrium' else CEIL), RM[f['r']]['y'] + 5.3) - .30; o = 2.0 if not big_ else 2.9; x, _, z = P3(0, 0, o); ty = f['y'] - .1
        for q in ((-.27, .27) if big_ else (0,)): x, _, z = P3(q*W, 0, o); tx, _, tz = P3(q*W, 0, 0); lamp('spot', x, y1, z, 62*(1.5 if big_ else 1)*(.72 if f['r'] in ('white', 'pop', 'print') else 1.7 if f['r'] == 'night' else 1), 'warm' if f['r'] != 'night' else 'cool', to=(tx, ty, tz), r=.07, cone=58 if not big_ else 74); inst('spot', x, y1, z, a + PI, to=[round(tx, 2), round(ty, 2), round(tz, 2)])
        p = P3(0, 0, o); q = max(.7, W/2); a0, a1 = P3(-q, 0, o), P3(q, 0, o); yy = y1 + .16; pipe([(a0[0], yy, a0[2]), (a1[0], yy, a1[2])], .022, 'plain', (.16, .16, .19), 4); top_ = RM[f['r']]['top'] if f['r'] != 'atrium' else CEIL
        for e in (a0, a1): pipe([(e[0], yy, e[2]), (e[0], top_, e[2])], .010, 'plain', (.16, .16, .19), 4, cap=False)

# ---------------------------------------------------------------- lamps that light the rooms
def lights():
    def globe(x, z, y, top_, r=.30, p=70, c='warm'): lamp('point', x, y, z, p, c, r=r); inst('globe', x, y, z, 0, r/.3); pipe([(x, y + r*.9, z), (x, top_, z)], .014, 'plain', (.90, .74, .40), 5, cap=False)
    def panel(x, z, top_, w=1.2, d=1.2, p=60, c='white', only=False): rect('-y', top_ - .015, x - w/2, x + w/2, z - d/2, z + d/2, 'plain', (1., .99, .96), 3., 255); [slab_(*q, 'plain', (.92, .92, .92), DT, '+x-x+z-z-y') for q in ((x - w/2 - .05, x + w/2 + .05, top_ - .04, top_, z - d/2 - .05, z - d/2), (x - w/2 - .05, x + w/2 + .05, top_ - .04, top_, z + d/2, z + d/2 + .05), (x - w/2 - .05, x - w/2, top_ - .04, top_, z - d/2, z + d/2), (x + w/2, x + w/2 + .05, top_ - .04, top_, z - d/2, z + d/2))]; lamp('area', x, top_ - .05, z, p, c, to=(x, 0, z), w=w, d=d)
    for x, z in ((-9.5, 18), (0, 18.4), (9.5, 18), (-9.5, 25.6), (0, 26), (9.5, 25.6)): globe(x, z, 3.7, CEIL, .32, 62)
    for x, z in ((-11.6, -13.4), (11.6, -13.4), (-11.6, 3.4), (11.6, 3.4), (-11.6, 11.2), (11.6, 11.2), (0, 11.4)): globe(x, z, 3.9, CEIL, .26, 46)
    for x, z in ((-11.8, -13), (11.8, -13), (-11.8, 4.6), (11.8, 4.6), (-5, 11.6), (5, 11.6), (0, -13.6)): globe(x, z, UP + 3.6, TOP, .28, 44)
    for i, (x, z) in enumerate(((-38.5, -13), (-31.5, -13), (-24.5, -13), (-17.5, -13), (-38.5, -4), (-31.5, -4), (-24.5, -4), (-17.5, -4), (-38.5, 2.5), (-31.5, 2.5), (-24.5, 2.5), (-17.5, 2.5), (-38.5, 11), (-31.5, 11), (-24.5, 11), (-17.5, 11))): panel(x, z, CEIL, 1.6, 1.6, 58)
    for x, z in ((17.5, -12), (24.5, -12), (31.5, -12), (38.5, -12), (17.5, -1), (24.5, -1), (31.5, .4), (38.5, -1), (17.5, 10.6), (38.5, 10.6), (31.5, 10.6)): panel(x, z, CEIL, 2.2, 1.1, 66)
    for x, z in ((-36, 16.4), (-34.6, 19.8), (-36, 24.4), (-34.6, 28), (-29.4, 18), (-29.4, 26)): panel(x, z, CEIL, 1.2, 1.2, 42)
    for x, z in ((-24.4, 16.6), (-17.6, 16.6), (-24.4, 22.4), (-17.6, 22.4), (-24.4, 27.6), (-17.6, 27.6)): globe(x, z, 3.7, CEIL, .24, 44)
    for x, z in ((18, 17.4), (22.6, 17.2), (18.4, 21.6), (23, 22), (17.6, 26.4), (22.2, 26.8), (26.8, 24.6), (27, 28), (28.6, 18)): globe(x, z, 2.95, CEIL, .20, 26, 'gold')
    for x, z in ((35, 17), (39.4, 17), (35, 21.4), (39.4, 21.4), (35, 26.4), (39.4, 26.4)): panel(x, z, CEIL, 1.2, 1.2, 44)
    for x in (-39, -31, -23, -15): panel(x, -18, CEIL, 1.8, .6, 34)
    for x in (14, 22): panel(x, -18, CEIL, 1.8, .6, 34)
    for x, z in ((-39, -27.4), (-33.4, -27.4), (-27.6, -27.4), (-38.4, -22.4), (-32.4, -22.4), (-26.8, -22.4)): panel(x, z, CEIL, 1.8, .5, 36)
    for x, z in ((-21.6, -27.2), (-17, -27.2), (-12.4, -27.2), (-20, -22.6), (-13.6, -22.6)): globe(x, z, 3.5, CEIL, .24, 40, 'gold')
    for x, z in ((13.2, -27.4), (18, -27.4), (22.8, -27.4), (13.2, -22.6), (18, -22.6), (22.8, -22.6)): panel(x, z, CEIL, 1.2, 1.2, 42)
    for x, z in ((29.4, -27.4), (34, -27.4), (39.6, -27.4), (29.4, -22.6), (34, -22.6), (39.6, -22.6)): panel(x, z, CEIL, 1.2, 1.2, 38)
    for x, z in ((-6.4, -26.4), (-6.4, -21), (-1.2, -23), (-1.2, -18.4), (6, -18.4), (3.6, -26), (7.6, -24)): panel(x, z, CEIL, 1.2, 1.2, 44)
    for x, z in ((-35, -13.4), (-21, -13.4), (-35, 0), (-21, 0), (-35, 13.4), (-21, 13.4)): inst('chandelier', x, UP + 5.1, z); lamp('point', x, UP + 5.0, z, 330, 'gold', r=.55); pipe([(x, UP + 5.5, z), (x, HIGH, z)], .02, 'plain', GOLD_, 5, cap=False)
    for x, z in ((-10, 18), (0, 17.6), (10, 18), (20, 18), (29, 18), (-10, 26), (0, 26), (10, 26), (20, 26), (29, 26)): globe(x, z, UP + 3.9, TOP, .28, 56)
    for x, z in ((18, -12), (26, -4), (38, -4), (18, 8), (30, 9), (38, -13), (38, 11)): lamp('point', x, UP + 4.6, z, 78, 'blue', r=.6)
    lamp('point', 21, UP + 2.2, -4.4, 95, 'pink', r=.5)
    for x, z in ((18, -27), (25, -27), (32, -27), (39, -27), (18, -20), (25, -20), (36, -21.6)): globe(x, z, UP + 3.8, TOP, .26, 48)
    for x, z in ((-10.6, -26.6), (-3.6, -26.6), (-10.6, -19.6), (-3.6, -19.6)): globe(x, z, UP + 3.6, TOP, .24, 74, 'gold')
    for x, z in ((2.4, -27), (5.8, -27), (4, -22.6), (4, -18.4)): panel(x, z, TOP, 1.2, 1.2, 40)
    for x, z in ((11, -26.6), (11, -20)): panel(x, z, TOP, 1.6, .5, 40)

# ---------------------------------------------------------------- signs and what hangs on the walls
def signs():
    def over(g, w, at, name, high=.30, up=.36, gl=0): sign(name, w, at, to_u(w, (g['a'] + g['b'])/2, (g['a'] + g['b'])/2), g['y'] + g['h'] + up, high=high, g=gl)
    names = dict(w1='staff', w2='staff', storage='storage', workshop='workshop', e1='staff', e2='staff', office='office', archive='archive', kitchen='kitchen', director='director', closet='closet')
    for d in DOORS:
        n = names.get(d['k'])
        if not n: continue
        w = {'x': '+z', 'z': '-x'}[d['way']] if d['k'] != 'x' else '+z'; sg = 1 if w[0] == '+' else -1; g = dict(a=d['a'], b=d['b'], y=d['y'], h=d['h']); over(g, w, d['at'] + sg*.2, n)
    G = {(g['way'], g['at'], g['a']): g for g in GAPS}
    over(G['x', -16, -1.2], '+z', -15.8, 'security', .42, .50); over(G['x', 14, -30.8], '-z', 13.8, 'rest', .40, .52); over(G['z', -28, 24], '+x', -27.8, 'rest', .34, .42); over(G['z', -14, 19.5], '+x', -13.8, 'shop', .52, .62); over(G['z', 14, 19.5], '-x', 13.8, 'cafe', .52, .62); over(G['x', 14, 28.4], '-z', 13.8, 'cafe', .40, .55)
    sign('woman', '-x', -31 - .2, 16.4, 1.7, high=.5); sign('man', '-x', -31 - .2, 24.6, 1.7, high=.5); sign('woman', '+x', -31 + .2, -16.4, 1.7, high=.5); sign('man', '+x', -31 + .2, -24.6, 1.7, high=.5)
    over(G['x', -16, 2.4], '+z', -15.8, 'rest', .34, .44); over(G['x', -30, -36], '+z', -29.8, 'gate', .42, .44); over(G['z', 42, 21.6], '-x', 41.8, 'exit', .30, .34, 200); over(G['z', 42, -25], '-x', 41.8, 'fire', .40, .40, 200)
    sign('museum', '+z', -15.8 + .0, 0, 4.42, wide=6.4, out=.07); sign('banner1', '+z', -15.8, -2.2, UP + 2.9, high=3.0, out=.05)
    sign('banner1', '+x', -13.7, -4.0, 3.2, high=2.4, out=.05); sign('banner2', '-x', 13.7, 4.0, 3.2, high=2.4, out=.05); sign('banner2', '+x', -13.8, -28.2, 3.0, high=2.4, out=.05); sign('banner1', '-x', 13.8, 27.6, 3.0, high=2.4, out=.05)
    sign('exit', '-z', 29.8, 0, 3.75, high=.34, g=200)
    # the names of the halls: over the arches downstairs, beside them upstairs, and large inside
    for z in (-10, 5.4): over(G['z', -14, z], '+x', -13.7, 'popr', .46, .40); over(G['z', 14, z], '-x', 13.7, 'whiter', .46, .40)
    sign('grandr', '+x', -13.7, -4.7, UP + 2.7, wide=2.2, out=.05); sign('nightr', '-x', 13.7, 4.7, UP + 2.7, wide=2.2, out=.05); sign('redr', '-z', 13.8, 4.5, UP + 2.7, wide=2.2, out=.05); sign('printr', '+z', -15.8, 30.3, UP + 2.5, wide=2.2, out=.05)
    sign('popr', '-z', 13.8, 21.3, 3.2, wide=3.8, out=.06); sign('whiter', '-z', 13.8, -21.2, 3.2, wide=3.8, out=.06); sign('redr', '+x', -13.8, -25.0, UP + 3.1, wide=3.6, out=.06); sign('nightr', '+x', 14.3, -8.2, UP + 3.0, wide=3.6, out=.06); sign('printr', '-z', -16.2, -18.3, UP + 3.0, wide=3.6, out=.06)
    sign('banner3', '-z', -16.2, -32.6, UP + 2.8, high=2.9, out=.05); sign('banner2', '-x', -14.3, -.3, 2.9, high=2.6, out=.05); sign('banner2', '+x', 14.3, .3, 2.9, high=2.6, out=.05); sign('banner1', '-x', 33.8, 19.2, UP + 3.0, high=2.8, out=.05)
    for w, at, u in (('-z', 13.8, -22.0), ('+z', -15.8, 36.6)): sign('moons', w, at, u, UP + 3.3, wide=7.6, out=.05, g=150)
    for w, at, u in (('+z', -6.45, -37.2), ('-z', -7.55, 18.8), ('-z', 6.45, 18.8), ('+z', 7.55, -37.2)): # rugs on the walls of the grand hall
        sign('rug', w, at, u, UP + 3.35, wide=3.5, out=.04); x = u if w == '+z' else -u; z = at + (.09 if w == '+z' else -.09); pipe([(x - 1.95, UP + 4.56, z), (x + 1.95, UP + 4.56, z)], .035, 'plain', GOLD_, 7)
    # posters, clocks, papers
    for i, (w, at, u, y) in enumerate((('-z', 29.8, 15.0, 2.1), ('-z', 29.8, 26.8, 2.1), ('+x', -27.8, -28.4, 2.1), ('-x', -14.2, 16.2, 2.1), ('-x', -14.2, 17.7, 2.1), ('+z', 14.2, 16.2, 2.6))): sign(f'post{i}', w, at, u, y, high=1.1)
    sign('post3', '+x', 14.2, -28.2, 2.6, high=1.0); sign('post5', '+z', 14.2, 18.0, 2.6, high=1.0); sign('menu', '-x', 31.8, 20.0, 2.4, high=1.2); sign('cakes', '-x', 31.8, 28.9, 2.0, wide=1.0)
    for w, at, u, y in (('+z', -15.8, 5.6, 4.25), ('-x', 9.8, -17.4, 3.3), ('-x', 25.8, -23.0, 3.2), ('-x', -10.2, -21.6, 3.2), ('+x', 32.2, -20.0, 3.3), ('+x', -13.8, -15.6, 3.4)): sign('clock', w, at, u, y, high=.62)
    sign('notes', '+z', -29.8, 11.6, 1.9, wide=1.0); sign('notes', '-z', -20.2, -22.4, 1.8, wide=1.0); sign('calendar', '+z', -29.8, 24.0, 1.9, high=.7); sign('plan', '+z', -29.8, -22.55, 2.2, wide=1.7); sign('sketch', '+z', -29.8, -11.8, 2.1, high=.9); sign('plan', '+x', -9.8, 19.0, 2.3, wide=1.7)
    sign('fragile', '-x', -24.2, -28.2, 1.9, high=.6); sign('wet', '+z', -19.8, -30.0, 1.7, high=.6); sign('sheet', '+x', 26.2, 22.2, 1.8, high=.6)
    sign('tickets', '-z', 20.4, -9.0, .62, wide=1.5, out=.06)
    sign('map', '+z', 22.1, 0, .98, high=.95, out=.03); sign('map', '-z', 21.7, 0, .98, high=.95, out=.03)
    for w, at, u, y in (('+z', -15.8, -10.8, 1.4), ('+z', -15.8, -32.2, 1.4), ('+z', -15.8, 32.2, 1.4), ('-z', -20.2, -29.6, 1.5), ('-x', 9.8, -23.6, 1.6), ('+x', -9.8, 28.9, 1.5)): sign('sheet', w, at, u, y, high=.34, out=.008, edge=None)
    sign('keypad', '+z', -29.8, -31.5, 1.35, high=.30, out=.05, g=60); sign('reader', '+z', -15.8, 1.62, 1.35, high=.26, out=.05, g=80); sign('keypad', '-z', -30.2, 31.5, 1.35, high=.30, out=.05, g=60)
    sign('celldisp', '-x', 1. - .06, -24.6, 1.9, wide=.9, out=.05, g=230)
    # the screens of the security room
    for i in range(6): sign(f'cam{i}', '+x', -9.8, 22.4 + (i % 3)*1.62, 1.70 + (i//3)*1.07, wide=1.5, out=.09, g=235)
    lamp('area', -9.4, 2.0, -24.1, 16, 'cool', to=(0, 1.4, -24), w=4.6, d=1.7)

# ---------------------------------------------------------------- outside
def yard():
    B_ = M['BOX']; W2 = STYLE['yard']
    ground(-44, 60, -46, -34.4, 0, 'asphalt', (.58, .60, .66), DO, m=16); ground(-44, 60, -34.4, -30, .02, 'paving', (.86, .84, .80), DO, m=16); ground(46.8, 60, -34.4, 34, 0, 'asphalt', (.58, .60, .66), DO, m=16); ground(42, 46.8, -34.4, 34, .02, 'paving', (.86, .84, .80), DO, m=16)
    for q in ((-44, 46.95, -34.55, -34.4), (46.8, 46.95, -34.4, 34)): slab_(q[0], q[1], 0, .07, q[2], q[3], 'plain', (.84, .83, .80), DO, '+x-z+y')
    for x in np.arange(-42, 56, 5.): ground(x, x + 2.4, -40.3, -40.1, .012, 'plain', (.96, .96, .93), 3.)
    for z in np.arange(-32, 32, 5.): ground(53.2, 53.4, z, z + 2.4, .012, 'plain', (.96, .96, .93), 3.)
    for v in M['VANS']: # where vans may stand
        x0, x1, z0, z1 = v['x0'] - .5, v['x1'] + .5, v['z0'] - .5, v['z1'] + .5; [ground(*q, .013, 'plain', (.99, .80, .28), 4.) for q in ((x0, x1, z0, z0 + .12), (x0, x1, z1 - .12, z1), (x0, x0 + .12, z0, z1), (x1 - .12, x1, z0, z1))]
    ground(-36.4, -31.6, -30, -29.6, .03, 'metal', (.80, .82, .84), 6.)
    for s in S: # walls around the yard
        if s['m'] != 'brick': continue
        for f in faces(s, ('+x', '-x', '+z', '-z')):
            if abs(f[1]) > 59.8 or f[0] == '-z' and f[1] < -45.9 or f[0] == '-x' and f[1] > 59.7 and False: continue
            [rect(f[0], f[1], a, b, f[4], f[5], 'brick', (.88, .58, .48), DO) for a, b in split(f[2], f[3], 16)]
        slab_(s['x0'] - .08, s['x1'] + .08, s['y1'], s['y1'] + .14, s['z0'] - .08, s['z1'] + .08, 'plain', (.86, .84, .80), 3.)
    # the edge of the roof
    x0, x1, z0, z1 = -42.2, 42.2, -30.2, 30.2
    for w, at, u0, u1 in (('-z', z0, -x1, -x0), ('+x', x1, -z1, -z0)): rect(w, at, u0, u1, CEIL, UP, 'pale', (.90, .87, .80), DO); mould(w, at, u0, u1, [(0, CEIL - .1), (.10, CEIL - .04), (.10, UP), (0, UP + .08)], 'plain', (.93, .90, .84), DO)
    for w, at, u0, u1 in (('-z', z0, -x1 - .24, 14.44), ('-x', -14.2, z0 - .24, -20.2), ('-z', -20.2, 14.2, 42.44), ('+x', x1, -14.44, 30.44), ('+z', 14.2, 34.2, 42.44), ('+x', 34.2, -z1, -14.2)): mould(w, at, u0, u1, [(0, TOP - .1), (.16, TOP + .0), (.24, TOP + .5), (.24, TOP + .9), (0, TOP + .9)], 'plain', (.93, .90, .84), DO)
    slab_(42.2, 45, UP - .3, UP, -27.4, -20.8, 'concrete', (.80, .82, .84), 6.)
    # houses across the street, only to look at
    r = np.random.default_rng(5)
    def house(x0, x1, z0, z1, h, w, k): a = {'+z': (z1, x0, x1), '-z': (z0, -x1, -x0), '-x': (x0, z0, z1), '+x': (x1, -z1, -z0)}[w]; u0 = k*.5; q = (a[2] - a[1])/9.; n = max(1, round(q*2))/2; rect(w, a[0], a[1], a[2], 0, h, 'town', (1, 1, 1), 1.2, uv=[(u0, 0), (u0 + n, 0), (u0 + n, round(h/3)/3), (u0, round(h/3)/3)]); mould(w, a[0], a[1], a[2], [(0, h - .2), (.3, h), (.3, h + .5), (0, h + .5)], 'plain', (.95, .92, .86), 1.2); rect('+y', h + .5, x0, x1, -z1, -z0, 'plain', (.70, .50, .44), 1.)
    x = -52.
    while x < 66: l = 9. if r.random() < .6 else 13.5; house(x, x + l, -62, -52, 9 + 3*int(r.integers(0, 3)), '+z', int(r.integers(2))); x += l + .05
    z = -52.
    while z < 44: l = 9. if r.random() < .6 else 13.5; house(66, 76, z, z + l, 9 + 3*int(r.integers(0, 3)), '-x', int(r.integers(2))); z += l + .05
    x = -52.
    while x < 60: l = 9. if r.random() < .6 else 13.5; house(x, x + l, 46, 56, 9 + 3*int(r.integers(0, 3)), '-z', int(r.integers(2))); x += l + .05
    ground(-60, 66, 34, 46, -.02, 'asphalt', (.58, .60, .66), 1.5, m=30); ground(-44, 42, 30, 34, .0, 'paving', (.86, .84, .80), 3., m=24); ground(-60, 80, -62, -46, -.02, 'paving', (.80, .78, .74), 1., m=40); ground(60, 80, -62, 60, -.03, 'paving', (.80, .78, .74), 1., m=40)

def more_glass(): # the show case upstairs, the cakes in the café
    GLASS.extend([['x', -18.59, 17.02, 19.38, UP + .69, UP + .98, 0], ['x', -17.61, 17.02, 19.38, UP + .69, UP + .98, 0], ['z', 17.01, -18.58, -17.62, UP + .69, UP + .98, 0], ['z', 19.39, -18.58, -17.62, UP + .69, UP + .98, 0], ['z', 30.30, 24.60, 26.0, 1.13, 1.54, 0], ['z', 30.80, 24.60, 26.0, 1.13, 1.54, 0], ['x', 24.60, 30.31, 30.79, 1.13, 1.54, 0], ['x', 26.0, 30.31, 30.79, 1.13, 1.54, 0]])
def build(): more_glass(); walls(); openings(); floors(); stairs(); rails(); frames(); lights(); signs(); yard()
def shelves(size, width):
    q = sorted(range(len(size)), key=lambda i: (-size[i][1], -size[i][0])); x = y = row = 0; at_ = np.zeros((len(size), 2), int)
    for i in q:
        w, h = size[i]
        if x + w > width: x = 0; y += row; row = 0
        row = max(row, h); at_[i] = (x, y); x += w
    return at_, y + row
if __name__ == '__main__':
    import time; t0 = time.time(); build(); K = float(os.environ.get('DENSITY', '1')); T_ = np.array(IX); pos, uv, st, tint = [np.array(a, np.float64) for a in (P, UV, ST, TI)]; ch = np.array(CH); lay = np.array(LA, np.uint8) & 63; gl = np.array(GL, np.uint8); C = np.array([c[:2] for c in CHART]); D = np.array([c[2] for c in CHART])*K; n = len(CHART)
    mean = np.stack([np.bincount(ch, pos[:, i], n)/np.maximum(np.bincount(ch, minlength=n), 1) for i in range(3)], 1); m = pos[T_]; nr = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); area = np.linalg.norm(nr, axis=1)/2; nr /= np.maximum(np.linalg.norm(nr, axis=1), 1e-12)[:, None]; bad = area < 1e-9; print('faces', len(T_), 'points', len(pos), 'charts', n, 'without area', int(bad.sum()), 'm2', round(area.sum()))
    # which place a face belongs to: the room it looks into
    mid = m.mean(1) + nr*.25; keys = [r['k'] for r in ROOMS if not r.get('out')] + ['pop2', 'grand2', 'grand3', 'yard', 'far']; no = {k: i for i, k in enumerate(keys)}; sec = []
    for x, y, z in mid:
        k = room_at(x, y - (.1 if y > UP - .3 and y < UP else 0), z); k = 'pop2' if k == 'pop' and z > -1 else 'grand2' if k == 'grand' and -7 < z < 7 else 'grand3' if k == 'grand' and z >= 7 else k; k = 'far' if k == 'yard' and (x > 60.5 or z < -46.5 or z > 34 and True or z > 30.2 and x < 42) else k; sec.append(no[k])
    sec = np.array(sec); up = np.zeros(n, bool); up[ch[T_[:, 0]]] = (np.array([keys[s] in {r['k'] for r in ROOMS if r['l']} | {'grand2', 'grand3'} for s in sec])); at_, turn, size, high = np.zeros((n, 2), int), np.zeros(n, bool), np.zeros((n, 2), int), []
    for p in (0, 1):
        i = np.nonzero(up == p)[0]; q = np.maximum(1, np.ceil(C[i]*D[i][:, None] - 1e-6)).astype(int) + 1; t = q[:, 1] > q[:, 0]; w = np.where(t[:, None], q[:, ::-1], q) + 2; a, h = shelves(w.tolist(), 2048); at_[i], turn[i], size[i] = a + 1, t, q; high.append(h)
    f = st/np.maximum(C[ch], 1e-9)*np.maximum(size[ch] - 1, 0); q = np.where(turn[ch][:, None], f[:, ::-1], f); lm = at_[ch] + .5 + np.clip(q, 0, np.where(turn[:, None], size[:, ::-1], size)[ch] - 1); print('light maps 2048 x', high)
    np.savez(OUT + 'hall.npz', pos=pos.astype(np.float32), uv=uv.astype(np.float32), lm=lm.astype(np.float32), tint=np.clip(tint, 0, 1).astype(np.float32), layer=lay, shine=(np.array(LA, np.uint8) >> 6), glow=gl, idx=T_.astype(np.uint32), sec=sec.astype(np.uint8), map=up[ch].astype(np.uint8), high=np.array(high), pics=np.array(PICS)); json.dump(dict(lamps=LAMPS, glass=GLASS, inst=INST, sky=SKY, keys=keys), open(OUT + 'hall.json', 'w')); print('lamps', len(LAMPS), 'glass', len(GLASS), f'{time.time() - t0:.0f} s'); c = np.bincount(sec, minlength=len(keys)); print(', '.join(f'{k} {c[i]}' for i, k in enumerate(keys)))
