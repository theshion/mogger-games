"""The city of No Respawn as one light mesh for the phones, from the same numbers the game plays with.
OUT=folder with map.json (node map.mjs)   python city.py   ->  city.npz (points, faces, places on the light map) and city.json (cloth, water, lamps, trees)"""
import json, math, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import numpy as np
from draw import *; from houses import *; from quarters import *
if PARK: import park

# ---------------------------------------------------------------- floors look different in every quarter: [x0, x1, z0, z1, layer, tint]. The first that fits counts
def quarter(cx, cz, kind, list_): # the same on both sides, like the solids in the game
    o = []
    for (a, b, c, d), lay, t in list_:
        for q in (0, 1): e = (a, b, c, d) if not q else {'d': (c, d, a, b), 'e': (-d, -c, -b, -a), 'z': (a, b, -d, -c), 'x': (-b, -a, c, d)}[kind]; o.append((cx + e[0], cx + e[1], cz + e[2], cz + e[3], lay, t))
    return o
STONE, DUST, WALK = (.78, .74, .70), (.92, .78, .60), (.90, .80, .67)
OLD = [(-60.6, -55.4, -50.2, 29.6, 'pave', (.88, .76, .62)), (-76, -38.4, -14.6, -9.4, 'pave', (.88, .76, .62)), (-76, -38.4, -50.2, -47.6, 'pave', (.88, .76, .62)), (-76, -38.4, 26.6, 29.6, 'pave', (.88, .76, .62)), (-41.4, -38.4, -50.2, 29.6, 'pave', (.88, .76, .62)), (-76, -73.6, -50.2, 29.6, 'pave', (.88, .76, .62)),
    (-76, -38.4, -50.2, 29.6, 'grass', (.80, .80, .56)), (-86, -34.6, 30.4, 86, 'earth', (.90, .76, .60)), (-86, -76, -62, 30, 'earth', (.86, .72, .56)), (38, 86, -86, 36, 'cobble', (.84, .72, .58)), (34, 86, 36, 86, 'cobble', (.78, .72, .66)), (-34, 34, 41, 86, 'check', (.94, .86, .76)), (-25.4, 25.4, -81.4, -38.6, 'marble', (.92, .87, .80)), (-86, 86, -86, 86, 'pave', WALK)]
AREAS = OLD + quarter(-138.5, -138.5, 'd', [((2.6, 17.4, 2.6, 17.4), 'pave', (.92, .78, .62)), ((-6, 38, -4.4, 1.4), 'pave', (.90, .76, .60)), ((6, 25, -33.5, -26.5), 'straw', (.80, .70, .52)), ((-38, -6, -38, -6), 'pave', (.84, .70, .55)), ((14.5, 27.5, 14.5, 27.5), 'cobble', (.92, .78, .62)), ((-37.5, 37.5, -37.5, 37.5), 'earth', DUST)]) \
    + quarter(0, 0, 'x', [((-12, 12, -121, -107), 'check', (.96, .90, .82)), ((12, 40, -121, -107), 'check', (.88, .80, .72)), ((-84, 84, -127, -126.3), 'step', WALK), ((-84, 84, -135, -134.3), 'step', WALK), ((-84, 84, -145.7, -145), 'step', WALK), ((-84, 84, -153.7, -153), 'step', WALK), ((-84, 84, -126.3, -121), 'pave', (.84, .76, .68)), ((-84, 84, -145, -135), 'pave', (.84, .76, .68)), ((-38, 38, -172, -160), 'step', STONE), ((-42, 42, -160, -153.7), 'step', (.80, .74, .68)), ((58, 80, -172, -158), 'asphalt', (1, 1, 1)), ((-92, 92, -106, -101.4), 'asphalt', (1, 1, 1)), ((-92, 92, -107, -106), 'pave', WALK), ((-92, 92, -101.4, -88), 'cobble', (.88, .78, .68)), ((-92, 92, -176, -107), 'earth', (.82, .70, .58))]) \
    + quarter(138.5, -138.5, 'e', [((15, 37.5, -37.5, -15), 'check', (.82, .72, .64)), ((-31, 15, -37.5, -17), 'step', (.74, .68, .63)), ((-31, -18, -8, 8), 'step', STONE), ((-8, 14.7, -17, 8), 'cobble', (.78, .68, .60)), ((-37.5, 37.5, -37.5, 37.5), 'earth', (.80, .64, .53))]) \
    + quarter(138.5, -50, 'z', [((-14, -4, -20, 20), 'check', (.96, .78, .68)), ((-30, -19.2, -42, 42), 'asphalt', (1, 1, 1)), ((-37.5, -30, 13, 37), 'check', (.88, .82, .76)), ((-19.2, -14, -42, 42), 'pave', (.88, .78, .70)), ((-13, 1, 29, 41), 'pave', (.84, .76, .66)), ((21, 33, 29, 41), 'pave', (.84, .76, .66)), ((-37.5, 37.5, -42, 42), 'cobble', (.80, .72, .66))]) \
    + quarter(138.5, 50, 'z', [((-38, 36, -4, 4), 'earth', (.94, .80, .62)), ((-12, 6, -9, 9), 'earth', (.94, .80, .62)), ((-10.4, 14.4, 14.6, 37.4), 'earth', (.94, .80, .62)), ((-18, 16, 9, 14.6), 'earth', (.92, .76, .58)), ((-25, -7, 25, 44), 'earth', (.92, .76, .58)), ((19, 34, 14, 26), 'earth', (.90, .74, .58)), ((-38, 37.5, -42, 42), 'grass', (.92, .82, .54))]) \
    + quarter(138.5, 138.5, 'd', [((-34, -19, -34, -19), 'step', (.66, .62, .58)), ((-32, -14, 7, 21), 'check', (.92, .84, .74)), ((-37.5, -5.6, 5.4, 30), 'earth', (.92, .76, .58)), ((-37.5, 3, -21.4, 5.4), 'gravel', (.96, .84, .72)), ((-37.5, 37.5, -37.5, 37.5), 'asphalt', (1, 1, 1))]) \
    + quarter(0, 0, 'x', [((-92, 92, 102.8, 104), 'step', WALK), ((-92, 92, 88, 104), 'pave', (.92, .82, .68))]) \
    + quarter(-138.5, 138.5, 'e', [((-37.5, -23, 23, 37.5), 'check', (.94, .88, .80)), ((-37.5, -32, -37.5, 23), 'pave', (.90, .76, .64)), ((-8.4, 1.4, -17, 16), 'pave', (.92, .78, .66)), ((10.6, 29.4, 5.6, 24.4), 'pave', (.92, .78, .66)), ((7.6, 20.4, -20.4, -7.6), 'pave', (.92, .78, .66)), ((-20.6, -8.4, 8.4, 20.6), 'pave', (.92, .78, .66)), ((18.6, 31.4, -31.4, -18.6), 'pave', (.92, .78, .66)), ((-35, -17.6, 1.4, 19.4), 'sand', (.93, .78, .62)), ((-37.5, 37.5, -2.2, 2.2), 'pave', (.90, .78, .66)), ((-37.5, 37.45, -37.45, 37.5), 'grass', (.84, .82, .54))]) \
    + quarter(-138.5, 50, 'z', [((-23, 23, -2.4, 2.4), 'pave', (.88, .74, .58)), ((-2.4, 2.4, -23, 23), 'pave', (.88, .74, .58)), ((-23, 23, -23, 23), 'earth', (.94, .80, .60)), ((-34, 34, -34, 34), 'pave', (.86, .74, .60)), ((-37.5, 36.5, -42, 42), 'cobble', (.90, .76, .60))]) \
    + quarter(-138.5, -50, 'z', [((-28, 14, 16.4, 19.6), 'brick', (.80, .70, .62)), ((-38, 37.5, -42, 42), 'earth', (.88, .64, .50))]) \
    + [(86, 101, -88, 88, 'asphalt', (1, 1, 1)), (-101, -86, -101, 101, 'earth', (.92, .76, .58)), (-101, 101, -101, -86, 'cobble', (.86, .76, .64)), (-101, 101, 86, 101, 'pave', (.90, .80, .66)), (-176, 176, -176, 176, 'pave', (.86, .76, .64))]
if PARK: AREAS = park.FLOORS
def tiles(x0, x1, z0, z1, i=0): # cuts a piece of ground so that every part has one look
    while i < len(AREAS):
        a, b, c, d, l, t = AREAS[i]; a, b, c, d = max(a, x0), min(b, x1), max(c, z0), min(d, z1)
        if b - a > .01 and d - c > .01:
            yield a, b, c, d, l, t; i += 1
            if a - x0 > .01: yield from tiles(x0, a, z0, z1, i)
            if x1 - b > .01: yield from tiles(b, x1, z0, z1, i)
            if c - z0 > .01: yield from tiles(a, b, z0, c, i)
            if z1 - d > .01: yield from tiles(a, b, d, z1, i)
            return
        i += 1
def ground(s):
    for w, y, u0, u1, v0, v1 in faces(s, ('+y',)):
        for a, b, c, d, l, t in tiles(u0, u1, -v1, -v0):
            for p, q in split(a, b, 8.):
                for e, g in split(c, d, 8.): rect(w, y, p, q, -g, -e, l, t, 6.)
    for f in faces(s, ('+x', '-x', '+z', '-z', '-y')): deck(*f, s)
PLASTER = {'cream', 'blue', 'rose', 'ochre', 'saffron', 'teal'}
INSIDE = dict(cream=('plaster', TINT['cream']), haveli=('plaster', (.90, .84, .74)), blue=('plaster', TINT['blue']), rose=('plaster', (.60, .24, .24)), ochre=('plaster', (.92, .80, .60)), brick=('brick', (1., .94, .88)), marble=('marble', TINT['marble']), metal=('ribs', (.66, .70, .68)), wood=('wood', (.74, .58, .44)))
def density(s, w, x, y, z): # points of light a metre; made coarser later where nobody ever comes near
    if s.get('lake') or (y < -2.7 and z > 104): return 2.
    if s.get('house') and y > 2*F: return 3.5
    return 6. if w == '+y' and y < 5 else 5. if y < 5.4 else 4.2
def material(s, w, x, y, z): # layer and colour of one face, seen from outside at this point
    m = s['m']; j = jitter(s['x0'], s['z0']); wall = w[1] != 'y'
    if s.get('edge') and wall: m = s['edge']
    t, lay = TINT[m], MAT[m]
    if m in PLASTER:
        q = indoors(x, y, z) if wall and not s.get('rail') else None
        if q: lay, t = INSIDE[q] if m != 'rose' or q != 'cream' else INSIDE['cream']
        if s.get('house'): lay = 'old' if jitter(s['x1'], s['z1'], 1) > 1.25 else lay
        t = shade(t, j)
    elif m == 'metal' and not s.get('prop'): lay, t = ('ribs', (.80, .76, .72) if w == '+y' else (.62, .60, .58) if w == '-y' else (.66, .72, .70)) if max(s['x1'] - s['x0'], s['z1'] - s['z0']) > 3 else (lay, (.46, .44, .43))
    elif m == 'brick': t = shade(t, jitter(s['x0'], s['z0'], .07)); lay, t = ('roof', (.80, .68, .58)) if w == '+y' and y > 3.4 else (lay, t)
    elif m == 'roof' and w == '-y': lay, t = 'wood', (.70, .54, .40)
    elif m == 'pave' and w == '-y': lay, t = 'plaster', (.90, .84, .74)
    elif m == 'pave' and y > 1 and w == '+y': lay, t = 'check', (.90, .80, .68)
    elif m in ('sand', 'step') and s.get('tier') and w == '+y': lay = 'step'
    elif m == 'sand' and s.get('fort') and w == '+y': lay, t = 'pave', (.94, .80, .63)
    elif m == 'marble' and s.get('island') and w == '+y': lay, t = 'check', (.96, .91, .84)
    elif m == 'wood': t = shade(t, jitter(s['x0'], s['z0'], .16))
    return lay, t
def deck(w, at, u0, u1, v0, v1, s): # one visible piece of a solid, cut into handy sizes
    wall = w[1] != 'y'; big = 8.
    for a, b in split(u0, u1, big):
        for c, d in split(v0, v1, big):
            q = spot(w, at, (a + b)/2, (c + d)/2, .06); lay, t = material(s, w, *q); de = density(s, w, *q)
            if lay == 'plaster' and wall and c < s['y0'] + .99 and d <= s['y0'] + 1.01 and s['y1'] - s['y0'] > 2.4: t = dado(t, s, q)
            rect(w, at, a, b, c, d, lay, t, de)
def dado(t, s, q): # the lower metre is painted darker
    k = jitter(s['x0']*3, s['z0'], 1); return (t[0]*.80, t[1]*.60, t[2]*.50) if k > 1.1 else (t[0]*.52, t[1]*.62, t[2]*.78) if k > .55 else shade(t, .72)

# ---------------------------------------------------------------- boxes with something special about them
def boxes(s):
    x0, x1, y0, y1, z0, z1, m = s['x0'], s['x1'], s['y0'], s['y1'], s['z0'], s['z1'], s['m']; t = TINT[m]
    if s.get('crate') or m == 'crate':
        for w in ('+x', '-x', '+z', '-z', '+y'):
            at, u0, u1, v0, v1 = {'+x': (x1, -z1, -z0, y0, y1), '-x': (x0, z0, z1, y0, y1), '+z': (z1, x0, x1, y0, y1), '-z': (z0, -x1, -x0, y0, y1), '+y': (y1, x0, x1, -z1, -z0)}[w]; rect(w, at, u0, u1, v0, v1, 'crate', shade(t, jitter(x0, z0, .16)), 9., uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
        return
    if s.get('stall'): return stall(s)
    if s.get('ground'): return ground(s)
    if s.get('gate'):
        for w, at in (('+x', x1), ('-x', x0)): W = Wall(w, at, (z0 + z1)/2*(-1 if w == '+x' else 1), 0, 5., 5.6); [W.face(a, a + 2.4, 0, 5.4, .02, 'door', (.45, .30, .20), 0, [(0, 0), (1, 0), (1, 1), (0, 1)]) for a in (-2.4, 0)]; W.ring(4.4, 5.6, 0, .2, .3, 'carved', TINT['sand'], .3)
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
    cuts = [('v', y0 + 1.)] if m in PLASTER and y1 - y0 > 2.4 else []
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
        for w, at, u in (('+z', z1, (x0 + x1)/2), ('-z', z0, -(x0 + x1)/2)): W = Wall(w, at, u, y0, 3.2, 3.); W.face(-1.1, 1.1, 1., 2.2, .02, 'shutter', c, 0, [(0, .4), (1, .4), (1, 1), (0, 1)]); W.bar(-1.3, 1.3, .84, 1., .3, 'wood', (.6, .45, .3)); W.bar(-1.3, 1.3, 2.25, 2.33, .7, 'awning', c)
        for w, at, u in (('+x', x1, -(z0 + z1)/2), ('-x', x0, (z0 + z1)/2)): W = Wall(w, at, u, y0, 2.6, 3.); W.bar(-.62, .62, .8, 2.4, .05, 'wood', (.4, .3, .22)); W.face(-.56, .56, .86, 2.34, .06, 'bills', (1, 1, 1), 60, cell(12 + int(abs(x0*3 + z0)) % 4, 4, 4))
    if s.get('hut') and y1 - y0 > 2.2:
        for w, at, u in (('+z', z1, (x0 + x1)/2), ('-x', x0, (z0 + z1)/2)):
            if not full(*spot(w, at, u, y0 + 1, .3)): W = Wall(w, at, u, y0, 1.7, 2.4); W.face(-.45, .45, .02, 1.95, .02, 'door', (.22, .40, .52), 0, [(0, 0), (1, 0), (1, 1), (0, 1)]); W.bar(-.56, .56, 1.95, 2.08, .16, 'plain', (.9, .84, .74)); break
        coping(s, .12, .1)
    if s.get('fort') and y1 > 5 and y1 - y0 > 3 and s['k'] == 'b': # slits and a moulding along the big walls
        for w, a, u0, u1 in (('+x', x1, -z1, -z0), ('-x', x0, z0, z1), ('+z', z1, x0, x1), ('-z', z0, -x1, -x0)):
            for p, q in split(u0, u1, 6.):
                if q - p < 2 or full(*spot(w, a, (p + q)/2, y1 - .7, .1)) or full(*spot(w, a, p + .1, y1 - .7, .1)) or full(*spot(w, a, q - .1, y1 - .7, .1)): continue
                rect(w, a + (.10 if w[0] == '+' else -.10), p, q, y1 - .8, y1 - .5, 'carved', t, 4.); c = chart(q - p, .12, 3.); e = [spot(w, a, p, y1 - .5, .10), spot(w, a, q, y1 - .5, .10), spot(w, a, q, y1 - .5, 0), spot(w, a, p, y1 - .5, 0)]; quad(e, [(0, 0), (1, 0), (1, .1), (0, .1)], [(0, 0), (q - p, 0), (q - p, .1), (0, .1)], c, t, L['sand'])
                if not full(*spot(w, a, (p + q)/2, 4.2, .2)) and y0 < 3: W = Wall(w, a, (p + q)/2, 3.2, 1.4, 2.2); W.pane(.26, 1.2, .3, .02, 'plain', (.10, .09, .09)); W.ring(.26, 1.2, .3, .06, .14, 'carved', t)
    if s.get('table'): coping(s, .07, .05, 'wood', (.68, .50, .34))
    if s.get('bar'): coping(s, .08, .1, 'marble', (.9, .88, .84))

# ---------------------------------------------------------------- openings in walls, rows of columns, the steps of the well
def openings():
    for d in M['DECOR'] + vaults():
        if d['n'] == 'awning': awning(d)
        if d['n'] != 'hole' or d['t'] < .19 or (d['m'] == 'metal' and d['kind'] != 'a'): continue
        way, at, t, a, b, y0, y1, k, m = d['way'], d['at'], d['t'], d['a'], d['b'], d['y0'], d['y1'], d['kind'], d['m']; w = b - a; tint = TINT[m]; lay = MAT[m]; trim = {'sand': TINT['sand'], 'brick': (.86, .72, .60), 'marble': (.93, .90, .85)}.get(m, (.93, .80, .62)); rise = d.get('rise') or min(w*.46, 1.5); side = d.get('side', 0)
        if k == 'a': arch(way, at, t, a, b, y1, lay, tint, rise)
        for sg in (1, -1):
            if side and side != sg: continue
            f = ('+z' if sg > 0 else '-z') if way == 'x' else ('+x' if sg > 0 else '-x'); du = WAYS[f][0]; u = (a + b)/2*(du[0] or du[2]); W = Wall(f, at + sg*t/2, u, y0 - .3, w + 1.4, y1 - y0 + 1.1); h = y1 - y0
            if k == 'a': W.ring(w, h, .3, .07, .17, 'carved', trim, rise/w)
            elif k in 'dw': W.bar(-w/2 - .12, -w/2, .3, h + .42, .06, 'wood' if k == 'd' else 'plain', (.5, .36, .25) if k == 'd' else trim); W.bar(w/2, w/2 + .12, .3, h + .42, .06, 'wood' if k == 'd' else 'plain', (.5, .36, .25) if k == 'd' else trim); W.bar(-w/2, w/2, h + .3, h + .42, .06, 'wood' if k == 'd' else 'plain', (.5, .36, .25) if k == 'd' else trim)
            if k == 'w': W.bar(-w/2 - .2, w/2 + .2, .17, .3, .14, 'carved', trim); [W.face(x - .02, x + .02, .3, h + .3, -t/2 + .01, 'metal', (.25, .24, .24)) for x in np.arange(-w/2 + .25, w/2, .25)]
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
def posts():
    for l in M['LAMPS']:
        x, y, z = l['x'], l['y'], l['z']; g = floor(x, y, z)
        if l.get('post') == 1: lathe(x, z, [(.11, g), (.07, g + .12), (.06, y - .16), (.13, y - .1), (.13, y + .12), (.03, y + .22)], 'metal', (.26, .24, .22), 6, 3.)
        elif l.get('post') == 2: lathe(x, z, [(.13, g), (.07, g + .3), (.05, y + .35)], 'metal', (.24, .27, .26), 6, 3.)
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
    for x0, x1, z0, z1, n in ((55, 66, -58, 34, 26), (52, 73, 38, 84, 26), (-37, -27, -80, -40, 5), (27, 37, -80, -40, 5), (106, 124, -88, -12, 14), (146, 174, -88, -72, 4), (146, 174, -28, -12, 4), (-100, -86, -84, 84, 8), (88, 102, 14, 84, 6), (-104, -88, 100, 160, 5), (88, 104, -160, -104, 6), (-104, -88, -160, -104, 4)):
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
    for x, z, a, y0, y1, c in ((-9.6, -37.98, 0, 1.4, 6.2, 'indigo'), (9.6, -37.98, 0, 1.4, 6.2, 'indigo'), (-4.4, -37.98, 0, 3.4, 6.6, 'saffron'), (4.4, -37.98, 0, 3.4, 6.6, 'saffron'), (-4, -107, 0, 5.4, 8.2, 'indigo'), (4, -107, 0, 5.4, 8.2, 'saffron'), (-10.6, -107, 0, 4.6, 8.0, 'rose'), (10.6, -107, 0, 4.6, 8.0, 'rose')): CLOTHS.append([x - .65, z + .1, x + .65, z + .1, y0, y1, c, 1])
    rs = np.random.default_rng(5)
    for x0, z0, x1, z1, y in ((41, 40.4, 47, 40.4, F), (57.6, 40.2, 64, 40.2, 2*F), (74, 49, 79, 49, F), (41.6, 56, 47.6, 56, 5.7), (74, 65.2, 77.6, 65.2, 2*F), (41, 71.6, 45.6, 71.6, F), (58, 73.2, 65, 73.2, 5.7), (74, 71, 77.4, 71, F), (39.4, -47, 43, -47, F), (67, -57.6, 76, -57.6, 2*F), (50, -31.6, 50, -26, F), (67, 5.6, 71, 5.6, F), (95, -122, 95, -118.4, F), (127, -17.4, 134, -17.4, F), (127, -82.6, 134, -82.6, F), (161, -14, 168, -14, F), (161, -86, 168, -86, F), (-164, 21, -164, 27, 2*F), (-112.6, 73, -112.6, 79, 2*F), (-150, 77.8, -143, 77.8, 2*F), (112, 156.6, 119, 156.6, F), (156.6, 112, 156.6, 119, F)):
        n = max(1, int(math.dist((x0, z0), (x1, z1))/1.25)); WIRES.append([[x0, y + 2.1, z0], [(x0 + x1)/2, y + 2.0, (z0 + z1)/2], [x1, y + 2.1, z1]])
        for p, q in ((x0, z0), (x1, z1)): lathe(p, q, [(.04, y), (.03, y + 2.15)], 'metal', (.4, .38, .36), 5, 2.)
        for i in range(n):
            if rs.random() < .25: continue
            a, b = (i + .12)/n, (i + .88)/n; h = .7 + rs.random()*.8; CLOTHS.append([round(x0 + (x1 - x0)*a, 2), round(z0 + (z1 - z0)*a, 2), round(x0 + (x1 - x0)*b, 2), round(z0 + (z1 - z0)*b, 2), round(y + 2.02 - h, 2), round(y + 2.02, 2), ['saffron', 'rose', 'teal', 'indigo', 'white', 'white'][rs.integers(6)], 2])
def rugs():
    for x0, x1, z0, z1, y, t in ((-22, -17, -68.6, -63.4, 0, (.80, .26, .22)), (17, 22, -57, -51.4, 0, (.20, .34, .52)), (-19.4, -15.4, -45.6, -40.8, 0, (.72, .30, .20)), (-9.4, -5, -45.4, -42, 0, (.86, .60, .28)), (15, 21, -80.4, -75, F, (.70, .22, .30)), (-21, -16, -58.6, -48.4, F, (.18, .40, .42)), (-3.4, 3.4, -46, -42, F, (.80, .28, .22)), (60, 67.4, 56.4, 63, 2*F, (.80, .30, .22)), (-60.4, -55.6, -14.4, -9.6, .9, (.75, .25, .25)), (-2.2, 2.2, -2.2, 2.2, -9.5, (.78, .24, .24)), (29.6, 33.4, 135.6, 139.6, 0, (.78, .24, .28)), (46.6, 50.4, 135.6, 139.6, 0, (.78, .24, .28)), (36.6, 43.4, 153.4, 158.4, F, (.20, .34, .52)), (-172, -168.4, 32, 37, 0, (.80, .30, .22)), (-108.6, -105, 62, 67, 0, (.20, .42, .42)), (-172, -168.4, 62, 67, F, (.72, .26, .34)), (-108.6, -105, 32, 37, F, (.84, .56, .24)), (-172, -165, 164.6, 171.6, 0, (.24, .30, .54)), (128.4, 131, -52, -48, 0, (.70, .18, .22)), (-3, 3, -118.6, -114, 0, (.70, .18, .22))): rect('+y', y + .015, x0, x1, -z1, -z0, 'rug', t, 6., uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
SIGNS = {'Stepwell': 1, 'Haveli': 2, 'Bazaar': 3, 'Garden': 4, 'Dye yard': 5, 'Cistern': 6, 'Rooftops': 7}
def boards(): # names of the quarters, for people who are lost
    for n, w, at, u, y in (('Haveli', '+z', -38, -6.4, 2.6), ('Haveli', '+x', 26, 60.6, 2.9), ('Stepwell', '+x', -37.7, 0, 2.6), ('Garden', '-x', -38.3, -15.6, 2.6), ('Garden', '+x', -37.7, 15.8, 2.6), ('Garden', '+x', -37.7, -26.6, 2.6), ('Bazaar', '-x', 38, -11, 2.9), ('Bazaar', '-x', 38, 26, 2.9), ('Cistern', '-z', 36.6, -7.4, 2.9), ('Cistern', '-z', 36.6, 12.6, 2.9), ('Dye yard', '+z', 30.3, -66, 2.5), ('Dye yard', '+x', -34, -47, 2.4), ('Rooftops', '-x', 40, 58.6, 2.5), ('Rooftops', '-x', 40, 63, 2.5), ('Bazaar', '-x', 40, 41, 2.5),
        ('Fort', '+x', -101, 145.4, 3.), ('Fort', '+z', -101, -145.4, 3.), ('Fort', '+x', -101, 134.4, 3.), ('Fort', '+z', -101, -134.4, 3.), ('Station', '+z', -107, -3.8, 5.), ('Station', '+z', -107, 3.8, 5.), ('Station', '-x', 57, -122, 2.6), ('Station', '+x', -57, 122, 2.6), ('Mill', '-x', 101, -143.6, 2.6), ('Mill', '+z', -101, 143.6, 2.6), ('Mill', '-x', 101, -118.6, 2.6), ('Mill', '+z', -101, 118.6, 2.6), ('Talkies', '-x', 101, -28, 3.4), ('Talkies', '-x', 101, -72, 3.4), ('Talkies', '-x', 124.2, -40, 3.), ('Fair', '-x', 101.1, 45.2, 2.6), ('Fair', '-x', 101.1, 54.8, 2.6), ('Truck stop', '-z', 92, -96, 2.6), ('Truck stop', '-x', 92, 97, 2.6), ('Lake palace', '-z', 122, -36.4, 2.6), ('Lake palace', '-z', 122, -43.6, 2.6), ('Observatory', '+x', -101, -139, 2.5), ('Observatory', '-z', 101, 139, 2.5), ('Observatory', '+x', -101, -150, 2.5), ('Observatory', '-z', 101, 150, 2.5), ('Caravan yard', '+x', -104.5, -46, 2.7), ('Caravan yard', '+x', -104.5, -54, 2.7), ('Kilns', '-z', -38, 131.6, 2.4), ('Kilns', '+z', -62, -131.6, 2.4)):
        lay = 'signs' if n in SIGNS else 'names'; i = SIGNS.get(n, NAMES.get(n)); a, b = i % 4/4, 1 - i//4/4; q = spot(w, at, u, y, .1)
        if full(*q) or not full(*spot(w, at, u, y, -.1)): print('no wall for the sign', n, w, at, u); continue
        SIGNAT.append(q); W = Wall(w, at, u, y - .4, 1.8, .9); W.bar(-.75, .75, .1, .7, .06, 'wood', (.4, .3, .22)); W.face(-.7, .7, .14, .66, .07, lay, (1, 1, 1), 40, [(a, b - .25 + .06), (a + .25, b - .25 + .06), (a + .25, b - .06), (a, b - .06)])
    for sg in (-1, 1): # numbers of the platforms, over the heads
        for x in (26, 62):
            for y, z, n in ((2.75, -124, '1'), (3.0, -137.4, '2'), (3.0, -142.6, '3'), (3.0, -156, '4')):
                if x == 62 and z > -130 or x == 26 and n == '4': continue
                uv = cell(NAMES[n], 4, 4); [rect(w, sg*x + e, m - .34, m + .34, y - .34, y + .34, 'names', (1, 1, 1), 6., uv=uv) for w, e, m in (('+x', .05, -z), ('-x', -.05, z))]; block(sg*x - .045, sg*x + .045, y - .38, y + .38, z - .38, z + .38, 'metal', (.2, .2, .22), 4., '+z-z+y-y'); beam((sg*x, y + .3, z), (sg*x, y + .9, z), .05, 'metal', (.2, .2, .22))
def lanes(): # paint on the asphalt, kerbs beside it
    white, yellow = (.90, .88, .82), (.92, .74, .28)
    with size(.15):
        for x0, x1, z0, z1, way in ((94.4, 94.6, -84, 84, 'z'), (-88, 88, -103.8, -103.64, 'x'), (113.9, 114.06, -90, -10, 'z'), (171, 171.16, 101, 172, 'z'), (101, 172, 171, 171.16, 'x')):
            for q in np.arange((x0 if way == 'x' else z0) + 1, (x1 if way == 'x' else z1) - 2, 6.):
                p = (q, q + 2.6, z0, z1) if way == 'x' else (x0, x1, q, q + 2.6)
                if abs(floor((p[0] + p[1])/2, .4, (p[2] + p[3])/2)) < .02 and not any(s.get('prop') is None and inside(s, (p[0] + p[1])/2, .3, (p[2] + p[3])/2) for s in near(*p)): rect('+y', .012, p[0], p[1], -p[3], -p[2], 'plain', white, 2.5)
        for x0, x1, z0, z1 in ((-84, 84, -126.9, -126.78), (-84, 84, -135.12, -135.0), (-84, 84, -145.0, -144.88), (-84, 84, -153.12, -153.0)):
            for a, b in split(x0, x1, 7.): rect('+y', .013, a, b, -z1, -z0, 'plain', yellow, 2.5)
        for x, z, way in ((94.5, -44, 'z'), (94.5, 44, 'z'), (0, -103.7, 'x'), (114, -50, 'z')): # stripes to cross the road on
            for i in range(-4, 5): p = (x - 2 + 0, x + 2, z + i*.9 - .24, z + i*.9 + .24) if way == 'x' else (x + i*.9 - .24, x + i*.9 + .24, z - 2, z + 2); p = (z, ) and p; rect('+y', .012, p[0], p[1], -p[3], -p[2], 'plain', white, 2.5) if abs(floor((p[0] + p[1])/2, .4, (p[2] + p[3])/2)) < .02 else None

# ---------------------------------------------------------------- what lies behind the last walls: more houses, a hill with a fort, the desert
def beyond():
    rs = np.random.default_rng(11); c = ['blue', 'cream', 'blue', 'ochre', 'rose', 'blue', 'cream']; E = 178.
    def houses(side, u, end, deep=3, tall=0): # rows of houses that nobody can reach
        while u < end:
            w = 7 + rs.random()*9; d = E + 2 + rs.random()*6
            for k in range(deep):
                h = 6 + rs.random()*5 + k*3.2 + tall; a, b = u + rs.random()*2, u + w; m = c[rs.integers(len(c))]; t = shade(TINT[m], .86 + rs.random()*.24); e = d + k*17 + rs.random()*4; l = 10 + rs.random()*6; q = {0: (a, b, -e - l, -e), 1: (a, b, e, e + l), 2: (-e - l, -e, a, b), 3: (e, e + l, a, b)}[side]; block(q[0], q[1], 0, h, q[2], q[3], 'old', t, .5); f = {0: '+z', 1: '-z', 2: '+x', 3: '-x'}[side]
                for y in np.arange(h - 2.6, 4, -3.4): # rows of dark windows
                    n = int((b - a)//2.6)
                    for i in range(n):
                        if rs.random() < .25: continue
                        at = {0: q[3], 1: q[2], 2: q[1], 3: q[0]}[side]; s_ = 1 if side in (0, 2) else -1; v = a + (b - a)*(i + .5)/n; v = {0: v, 1: -v, 2: -v, 3: v}[side]; rect(f, at + (.05 if s_ > 0 else -.05), v - .45, v + .45, y - .7, y + .8, 'lattice', (1, 1, 1), .8, int(rs.random() < .45)*(110 + int(rs.random()*140)), uv=FULL)
            u += w + (rs.random() < .35)*3
    houses(0, 96, 190, 3); houses(0, -92, 92, 2, 1); houses(3, -190, 6, 3); houses(2, 4, 186, 2); houses(2, -100, -14, 1); houses(1, -190, -104, 2); houses(3, 14, 96, 1, -1)
    # the land around: dunes, and hills far away. Points on rings that lie wider and wider
    n = 72; R_ = [178, 200, 232, 276, 334, 408, 500, 620]; hump = lambda x, z, X, Z, w, d, h: h*math.exp(-(((x - X)/w)**2 + ((z - Z)/d)**2)**1.3)
    def high(x, z, r): # how high the land is
        far_ = cl((r - 215)/150, 0, 1); d = 5.5*math.sin(x*.021 + z*.013 + 1)*math.sin(z*.027 - x*.011) + 3*math.sin(x*.05 + 2)*math.sin(z*.043); y = -.5 + far_*max(0, 5 + d*1.5)
        y += hump(x, z, -300, -330, 120, 84, 74) + hump(x, z, 390, 250, 150, 110, 34) + hump(x, z, -430, 180, 90, 160, 40) + hump(x, z, 120, -470, 190, 80, 38) + hump(x, z, 60, 520, 260, 80, 46) + hump(x, z, -230, 470, 110, 90, 30)
        if z > 176 and abs(x) < 300: q = cl((330 - z)/60, 0, 1)*cl((300 - abs(x))/70, 0, 1) if z < 330 else 0; y = y*(1 - q) - 4.2*q # the lake goes on
        return y
    P_ = [[(max(-r, min(r, 1.4143*r*math.cos(a))), max(-r, min(r, 1.4143*r*math.sin(a)))) for a in np.linspace(0, 2*math.pi, n + 1)] for r in R_]; k = 34.; ch = chart(1300, 1300, .22)
    for i in range(len(R_) - 1):
        for j in range(n):
            q = [P_[i][j], P_[i][j + 1], P_[i + 1][j + 1], P_[i + 1][j]]; y = [high(x, z, max(abs(x), abs(z))) if i or max(abs(x), abs(z)) > 179 else (-4.2 if z > 177 and abs(x) < 86 else -.5) for x, z in q]
            quad([(q[e][0], y[e], q[e][1]) for e in range(4)], [(q[e][0]/k, -q[e][1]/k) for e in range(4)], [(q[e][0] + 650, 650 - q[e][1]) for e in range(4)], ch, [shade((.86, .68, .50), .88 + .2*math.sin(q[e][0]*.05)*math.sin(q[e][1]*.04)) for e in range(4)], L['earth'])
    # a fort on the big hill in the north west: walls, a palace, towers
    top_ = high(-300, -330, 330) - 5; X, Z = -300, -330; t = (.86, .66, .48)
    for x0, x1, z0, z1, h in ((-70, 66, -26, 26, 17), (-48, 44, -20, 16, 29), (-24, 22, -14, 12, 42), (-88, -46, -18, 20, 12), (42, 88, -14, 20, 11)):
        block(X + x0, X + x1, top_ - 38, top_ + h, Z + z0, Z + z1, 'sand', t, .5); [block(X + x, X + x + 2.6, top_ + h, top_ + h + 2., Z + z1 - 1, Z + z1, 'sand', t, .5, '+x-x+z+y') for x in np.arange(x0, x1 - 2, 5.4)]; [block(X + x1 - 1, X + x1, top_ + h, top_ + h + 2., Z + z, Z + z + 2.6, 'sand', t, .5, '+x-z+z+y') for z in np.arange(z0, z1 - 2, 5.4)]
    for x, z, r, h in ((-70, 26, 10, 24), (-24, 26, 9, 23), (20, 26, 9, 23), (66, 26, 10, 24), (66, -26, 10, 24), (-24, 12, 6, 48), (22, 12, 6, 48), (44, 16, 6, 34)): lathe(X + x, Z + z, [(r*1.15, top_ - 38), (r, top_ + h - 3), (r*1.12, top_ + h - 2), (r*1.12, top_ + h), (r*.7, top_ + h + r*.6), (.4, top_ + h + r*1.1), (0, top_ + h + r*1.6)], 'sand', (.88, .68, .50), 12, .5)
    for x in np.arange(-62, 60, 7.): rect('+z', Z + 26.1, X + x, X + x + 1.8, top_ + 4, top_ + 9, 'lattice', (.6, .5, .4), .8, 200 if rs.random() < .5 else 0, uv=FULL); rect('+x', X + 66.1, -Z - x*.4 - 1, -Z - x*.4 + .8, top_ + 4, top_ + 9, 'lattice', (.6, .5, .4), .8, 200 if rs.random() < .5 else 0, uv=FULL)
    # on the other shore of the lake: steps, small temples, lights. By the road in the south east: poles, a second fuel stop far away
    for x in np.arange(-190, 200, 34.): z = 322 + rs.random()*16; h = 5 + rs.random()*6; w = 12 + rs.random()*14; block(x, x + w, -5, 1.2, z - 8, z, 'step', TINT['step'], .5); block(x + 2, x + w - 2, 1.2, h, z - 4, z + 6, 'old', shade(TINT[c[rs.integers(7)]], .95), .5); [lathe(x + 2 + (w - 4)*q, z - 2, [(2., h), (2.1, h + 1), (1.2, h + 2.6), (.1, h + 3.8)], 'marble', TINT['marble'], 8, .5) for q in (0, 1)]; [rect('-z', z - 4.05, -x - q - 1, -x - q, 2.2, 4.4, 'lattice', (1, 1, 1), .8, 160 + int(rs.random()*90), uv=FULL) for q in np.arange(3, w - 3, 2.8)]
    for i in range(16):
        for x, z, dx in ((184, 60 + i*24., 1), (60 + i*24., 184, 0)): lathe(x, z, [(.22, -.5), (.16, 9.4)], 'wood', (.40, .31, .25), 5, .5); block(*((x - 1.3, x + 1.3, 8.6, 8.8, z - .08, z + .08) if dx else (x - .08, x + .08, 8.6, 8.8, z - 1.3, z + 1.3)), 'wood', (.40, .31, .25), .5)
        for o in (-1.2, 1.2): z = 60 + i*24.; q = [[184 + o, 8.9, z], [184 + o, 8., z + 12], [184 + o, 8.9, z + 24]]; WIRES.append(q); WIRES.append([[p[2], p[1], p[0]] for p in q])
    for sx, sz in ((1, 0), (0, 1)): f = lambda a, b, c_, d: (a, b, c_, d) if sx else (c_, d, a, b); a, b, c_, d = f(188, 196, 100, 600); rect('+y', .25, a, b, -d, -c_, 'asphalt', (1, 1, 1), .4) # roads into the desert
    for i in range(90): # dry bushes and rocks
        a = rs.random()*6.283; r = 190 + rs.random()**2*170; x, z = r*1.3*math.cos(a), r*1.3*math.sin(a); r = max(abs(x), abs(z))
        if r < 186 or (z > 170 and abs(x) < 310): continue
        y = high(x, z, r); h = 1.2 + rs.random()*2.4
        if i % 3: bush(x, y - .2, z, h, 7, 1, i)
        else: lathe(x, z, [(h*1.2, y - 1), (h*1.1, y + h*.4), (h*.6, y + h*.9), (0, y + h)], 'sand', (.74, .58, .44), 6, .6)

def build():
    for s in SOLID:
        if s.get('ghost') and s['m'] == 'pool': continue
        n0 = len(IX); kind = next((k for k in KINDS if s.get(k)), s['m'] + s['k'])
        if special(s): pass
        elif s['k'] == 'c': rounds(s)
        elif s['k'] == 'r': (stairs if s.get('stairs') else slope)(s)
        else: boxes(s)
        WHO[kind] = WHO.get(kind, 0) + len(IX) - n0; OWN.extend([kind]*(len(IX) - n0))
    if PARK: DECO.update(park.DECO_)
    for d in M['DECOR']:
        if d['n'] in DECO: n0 = len(IX); DECO[d['n']](d); WHO[d['n']] = WHO.get(d['n'], 0) + len(IX) - n0; OWN.extend([d['n']]*(len(IX) - n0))
    for f in (park.lights, park.edges, park.around) if PARK else (openings, colonnades, well, posts, cloths, rugs, boards, facing, cinema, lanes, strings, beyond): n0 = len(IX); f(); WHO[f.__name__] = len(IX) - n0; OWN.extend([f.__name__]*(len(IX) - n0))
KINDS = ('house', 'dial', 'stairs', 'crate', 'stall', 'tree', 'col', 'dome', 'pot', 'hedge', 'jag', 'iron', 'grate', 'canopy', 'train', 'seats', 'sacks', 'bale', 'bricks', 'loom', 'arena', 'gallery', 'tent', 'drum', 'tyres', 'sign', 'container', 'rail', 'bench', 'ground', 'tier', 'edge', 'fort', 'saw', 'horse')
WHO = {}; OWN = []

# ---------------------------------------------------------------- only what somebody can ever see (pip install embreex): rays from many places in all directions, and rays to every face from the places next to it
def look(job): # how far is the nearest eye that sees each face? (inf: nobody)
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    seed, cells, name = job; z = np.load(name); V, T, eyes, lead, mate = [z[k] for k in ('V', 'T', 'eyes', 'lead', 'mate')]; sc = rs.EmbreeScene(robust=True); TriangleMesh(sc, V, T); r = np.random.default_rng(seed); near_ = np.full(len(T), np.inf, np.float32); back, bn = np.zeros(len(T), np.int32), np.full(len(T), np.inf, np.float32); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; N = np.cross(b - a, c - a); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
    for _ in range(int(os.environ.get('RAYS', '26'))): # a million rays each time
        o = np.repeat(eyes[r.integers(0, len(eyes), 20000)], 50, 0); d = r.normal(size=o.shape).astype(np.float32)*(1, .6, 1); d = (d/np.linalg.norm(d, axis=1)[:, None]).astype(np.float32); h = sc.run(o, d, output=1); p, t = h['primID'], h['tfar']; ok = p >= 0; p, t = p[ok], t[ok]; f = (N[p]*d[h['primID'] >= 0]).sum(1); ok = f < 0; np.minimum.at(near_, p[ok], t[ok]); ok = (f > .03) & (t < 60); np.add.at(back, p[ok], 1); np.minimum.at(bn, p[ok], t[ok])
    W = np.array([[.34, .33, .33], [.8, .1, .1], [.1, .8, .1], [.1, .1, .8], [.45, .45, .1], [.1, .45, .45]], np.float32); high = eyes[np.argsort(-eyes[:, 1])[:4000]]; O, D_, L_, I_ = [], [], [], []
    def ask():
        if not O: return
        o, d, l, i = np.concatenate(O), np.concatenate(D_), np.concatenate(L_), np.concatenate(I_); free = sc.run(o, d, dists=np.maximum(l - .05, .01).astype(np.float32), query='OCCLUDED') < 0; np.minimum.at(near_, i[free], l[free]); O.clear(); D_.clear(); L_.clear(); I_.clear()
    for (cx, cz), part in cells:
        q = np.hypot(eyes[:, 0] - cx, eyes[:, 2] - cz); C = []
        if max(abs(cx), abs(cz)) > HALF + 8: C = [eyes[r.integers(0, len(eyes), 600)], high[r.integers(0, len(high), 400)]]
        else:
            for e, f, n in ((0, 16, 700), (16, 32, 350), (32, 55, 250), (55, 90, 200), (90, 160, 120)): i = np.nonzero((q >= e) & (q < f))[0]; C.append(eyes[r.choice(i, n, replace=False)] if len(i) > n else eyes[i])
        C = np.concatenate(C)
        for i in np.array_split(part, max(1, len(part)//400)):
            i = np.concatenate([i, mate[i][mate[i] >= 0]]); k = r.integers(0, 6, (len(i), len(C))); w = W[k]; p = w[..., :1]*a[i][:, None] + w[..., 1:2]*b[i][:, None] + w[..., 2:]*c[i][:, None] + N[i][:, None]*.03; v = p - C[None]; l = np.sqrt((v*v).sum(-1)); f = -(v*N[i][:, None]).sum(-1) > .02; l_ = np.where(f, l, 1e9); o = np.argsort(l_, 1); m = o[:, :34]; more = o[np.arange(len(i))[:, None], r.integers(34, max(o.shape[1], 35), (len(i), 40)) % o.shape[1]]; m = np.concatenate([m, more], 1); g = np.take_along_axis(l_, m, 1); ok = (g < 1e8) & (g > .06); x, y = np.nonzero(ok); e = m[x, y]
            O.append(C[e].astype(np.float32)); L_.append(g[x, y]); D_.append((v[x, e]/g[x, y][:, None]).astype(np.float32)); I_.append(i[x])
        if sum(map(len, O)) > 1e6: ask()
    ask(); return near_, back, bn
def cull(): # of every face: the distance of the nearest eye, and of the nearest one that sees it from behind
    import multiprocessing as mp
    V = np.array(P, np.float32); T = np.array(IX, np.int32); far_ = np.array(FAR) == 1; eyes = np.array(json.load(open(OUT + 'eyes.json')), np.float32); no = np.full(len(T), -1); no[~far_] = np.arange((~far_).sum()); T_ = T[~far_]; two = np.zeros(len(T_), bool); two[:-1] = (T_[:-1, 0] == T_[1:, 0]) & (T_[:-1, 2] == T_[1:, 1]); mate = np.full(len(T_), -1); lead = []; i = 0
    while i < len(T_): # the two halves of a square share the answer
        lead.append(i)
        if two[i]: mate[i] = i + 1; mate[i + 1] = i; i += 1
        i += 1
    lead = np.array(lead); name = OUT + 'look.npz'; np.savez(name, V=V, T=T_, eyes=eyes, lead=lead, mate=mate); m = V[T_[lead]].mean(1); key = np.floor(m[:, [0, 2]]/8.).astype(int); o = np.lexsort((key[:, 1], key[:, 0])); lead, key = lead[o], key[o]; cut = np.nonzero(np.any(np.diff(key, axis=0) != 0, axis=1))[0] + 1; groups = [((float(k[0][0])*8 + 4, float(k[0][1])*8 + 4), l) for k, l in zip(np.split(key, cut), np.split(lead, cut))]; np.random.default_rng(2).shuffle(groups)
    with mp.get_context('spawn').Pool(4) as pool: o = pool.map(look, [(i, groups[i::4], name) for i in range(4)]); near_ = np.min([e[0] for e in o], 0); back = np.sum([e[1] for e in o], 0); bn = np.min([e[2] for e in o], 0)
    both = mate >= 0; near_[both] = np.minimum(near_[both], near_[mate[both]]); back[both] = np.maximum(back[both], back[mate[both]]); bn[both] = np.minimum(bn[both], bn[mate[both]]); bn[back < 8] = np.inf; out, behind = np.full(len(T), np.inf), np.full(len(T), np.inf); out[~far_] = near_; behind[~far_] = bn; os.remove(name); return out, behind

# ---------------------------------------------------------------- the light maps: one with all details for each of the 16 parts of the city (and one for the land around), one coarse one for everything far away
def shelves(size, width): # packs rectangles into rows. Returns their corners and the height
    q = sorted(range(len(size)), key=lambda i: (-size[i][1], -size[i][0])); x = y = row = 0; at = np.zeros((len(size), 2), int)
    for i in q:
        w, h = size[i]
        if x + w > width: x = 0; y += row; row = 0
        row = max(row, h); at[i] = (x, y); x += w
    return at, y + row
def pack(C, D, pad=1, width=2048): # charts [w, h] with points a metre D. Corner, turned?, size
    n = np.maximum(1, np.ceil(C*D[:, None] - 1e-6)).astype(int) + 1; turn = (n[:, 1] > n[:, 0]) & (n[:, 1] > 24); m = np.where(turn[:, None], n[:, ::-1], n) + 2*pad; at, high = shelves(m.tolist(), width); return at + pad, turn, n, high
SECTOR = lambda m: np.where(np.maximum(abs(m[:, 0]), abs(m[:, 1])) > HALF + .8, 16, np.clip(np.floor((m[:, 0] + HALF)/PART), 0, 3) + 4*np.clip(np.floor((m[:, 1] + HALF)/PART), 0, 3)).astype(int)

def once(E): # what was built twice in the same place and the same way round stays only once. Backs are marked: the same three corners the other way round
    P, T = E['pos'], E['idx'].astype(int); real = np.nonzero(E['cls'] > 0)[0]; m = P[T[real]]; n = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]; q = np.sort(np.round(m*1000).astype(np.int64)@np.array([4000037, 2003, 1]), 1); _, a, g = np.unique(q, axis=0, return_index=True, return_inverse=True); g = g.ravel(); way = ((n*n[a[g]]).sum(1) < 0).astype(int)
    _, b, h = np.unique(g*2 + way, return_index=True, return_inverse=True); no = np.arange(len(real)); extra = b[h.ravel()] != no; keep = np.ones(len(T), bool); keep[real[extra]] = False; back = np.zeros(len(T), bool); back[real] = (way == 1) & ~extra; front = np.full(len(T), -1); front[real] = np.where(way == 1, (np.cumsum(keep) - 1)[real[a[g]]], -1); E.update(idx=E['idx'][keep], cls=E['cls'][keep], back=back[keep], front=front[keep]); print('built twice', int((~keep).sum()), 'backs', int(back.sum())); return keep
def sides(E): # a back that is big enough gets light of its own, below the light of all the others. A small one shares the light of its front
    T, ch, back = E['idx'].astype(int), E['chart'].copy(), E['back']; at, size, turn, cat, cs, cturn, sec = [E[k] for k in ('at', 'size', 'turn', 'cat', 'cs', 'cturn', 'sec')]; c, area = ch[T[:, 0]], np.linalg.norm(np.cross(E['pos'][T[:, 1]] - E['pos'][T[:, 0]], E['pos'][T[:, 2]] - E['pos'][T[:, 0]]), axis=1)/2; big = np.bincount(c[back], area[back], len(at)) > .3; m = np.nonzero(big)[0]; no = np.full(len(at), -1); no[m] = len(at) + np.arange(len(m)); w = np.nonzero(back & big[c])[0]; v = T[w].ravel(); E['tint'][v] = E['tint'][T[E['front'][w]][:, [0, 2, 1]].ravel()] # a back lists its corners the other way round
    n_at, n_cat, high = at[m].copy(), cat[m].copy(), E['high'].copy(); rect = np.where(turn[m][:, None], size[m][:, ::-1], size[m]); crect = np.where(cturn[m][:, None], cs[m][:, ::-1], cs[m])
    for s in np.unique(sec[m]): i = np.nonzero(sec[m] == s)[0]; a, h = shelves((rect[i] + 2).tolist(), 2048); n_at[i] = a + 1 + (0, high[s]); high[s] += int(math.ceil(h/8)*8)
    a, h = shelves(crect.tolist(), 2048); n_cat = a + (0, int(E['chigh'])); old = ch[v]; k = no[old] - len(at); E['lm'][v] += (n_at[k] - at[old]); E['lc'][v] += (n_cat[k] - cat[old]); ch[v] = no[old]; grow = lambda a, b: np.concatenate([a, b])
    E.update(chart=ch, at=grow(at, n_at), size=grow(size, size[m]), turn=grow(turn, turn[m]), cat=grow(cat, n_cat), cs=grow(cs, cs[m]), cturn=grow(cturn, cturn[m]), sec=grow(sec, sec[m]), high=high, chigh=int(E['chigh']) + int(math.ceil(h/8)*8)); print('backs with light of their own', len(m), 'heights now', high.tolist(), E['chigh'])
def loans(E): # edges that stick out of a floor by a centimetre: the rest of them is in the ground and dark, so they borrow the light of the floor beside them
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh; import collections
    P, T = E['pos'], E['idx'].astype(int); real = np.nonzero(E['cls'] > 0)[0]; t = T[real]; m = P[t]; n = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]; sc = rs.EmbreeScene(robust=True); TriangleMesh(sc, P.astype(np.float32), t.astype(np.int32)); hi, lo = m[..., 1].max(1), m[..., 1].min(1); w = np.nonzero((abs(n[:, 1]) < .2) & (hi - lo > .03))[0]; q = m[w]; o = np.concatenate([q*.97 + q.mean(1, keepdims=True)*.03, (q + q[:, [1, 2, 0]])/2], 1); o[..., 1] = hi[w][:, None] + .25; o = (o + n[w][:, None]*(.025, 0, .025)).reshape(-1, 3).astype(np.float32); d = np.zeros_like(o); d[:, 1] = -1; h = sc.run(o, d, output=1); f, l = np.asarray(h['primID']), np.asarray(h['tfar']); ok = ((l > .2) & (l < .268) & (np.where(f >= 0, n[f][:, 1], 0) > .5)).reshape(-1, 6).all(1); b, at, f = w[ok], o.reshape(-1, 6, 3)[ok][:, :3], f.reshape(-1, 6)[ok][:, :3]
    eyes = np.array(json.load(open(OUT + 'eyes.json')), np.float32); near, own = collections.defaultdict(list), collections.defaultdict(list); [near[c].append(i) for i, c in enumerate(map(tuple, np.floor(eyes[:, [0, 2]]/6).astype(int).tolist()))]; [own[c].append(i) for i, c in enumerate(map(tuple, np.floor(m[b].mean(1)[:, [0, 2]]/6).astype(int).tolist()))]; r = np.random.default_rng(2); seen = np.zeros(len(b), bool); O, D_, L_, K = [], [], [], []; todo = list(own)
    for c in todo: # whoever is seen further down keeps its light
        e = [i for x in range(-2, 3) for z in range(-2, 3) for i in near.get((c[0] + x, c[1] + z), ())]; e = np.array(e, int) if len(e) < 260 else r.choice(e, 260, replace=False); e = np.r_[e, r.integers(0, len(eyes), 60)]
        for i in own[c]: v = r.dirichlet((1, 1, 1), 14)@m[b[i]]; v[:, 1] = np.minimum(v[:, 1], hi[b[i]] - .035); v += n[b[i]]*.01; a = np.repeat(eyes[e], 3, 0); d = (v[r.integers(0, 14, len(a))] - a).astype(np.float32); l = np.linalg.norm(d, axis=1); k = (d*n[b[i]]).sum(1) < -.02*l; O.append(a[k]); D_.append((d/l[:, None])[k].astype(np.float32)); L_.append((l - .03)[k].astype(np.float32)); K.append(np.full(int(k.sum()), i))
        if sum(map(len, K)) > 2e6 or c == todo[-1]: free = np.asarray(sc.run(np.concatenate(O), np.concatenate(D_), dists=np.concatenate(L_), query='OCCLUDED')) < 0; seen[np.unique(np.concatenate(K)[free])] = True; O, D_, L_, K = [], [], [], []
    s = E['sec'][E['chart']]; ok = ~seen & (s[t[f][..., 0]] == s[t[b][:, :1]]).all(1); b, at, f = b[ok], at[ok].reshape(-1, 3), f[ok].ravel(); c = t[f]; x, y, z = [P[c[:, i]][:, [0, 2]] for i in range(3)]; p = at[:, [0, 2]]; cross = lambda a, b: a[:, 0]*b[:, 1] - a[:, 1]*b[:, 0]; area = cross(y - x, z - x); u, v = cross(p - x, z - x)/area, cross(y - x, p - x)/area; k = np.stack([1 - u - v, u, v], 1).clip(0, 1); k /= k.sum(1, keepdims=True); old = t[b].ravel(); T[real[b]] = len(P) + np.arange(len(old)).reshape(-1, 3)
    for a in ('pos', 'uv', 'lm', 'lc', 'tint', 'layer', 'glow', 'chart'): E[a] = np.concatenate([E[a], (E[a][c]*k[..., None]).sum(1).astype(E[a].dtype) if a in ('lm', 'lc') else E[a][old]])
    E['idx'] = T.astype(np.uint32); E['loan'] = np.zeros(len(T), bool); E['loan'][real[b]] = True; print('edges with the light of the floor', len(b))
def sums(E): # a part whose sum is still the same needs no new light
    import hashlib; w = np.c_[E['pos'], E['lm'], E['tint'], E['layer'], E['glow']].astype(np.float32); s = E['sec'][E['chart'][E['idx'][:, 0]]]; E['sums'] = np.array([hashlib.md5(w[E['idx'][(s == k) & (E['cls'] > 0)].astype(int)].tobytes()).hexdigest() for k in range(17)])

if __name__ == '__main__':
    import time; t0 = time.time(); K = float(os.environ.get('DENSITY', '1')); build(); print('faces', len(IX), 'points', len(P), 'charts', len(CHART), 'leaves', len(LEAF), f'{time.time() - t0:.0f} s', flush=True)
    T = np.array(IX); size_ = np.array(SZ); far = np.array(FAR) == 1; own = np.array(OWN); dist, behind = cull() if '--all' not in sys.argv else (np.full(len(T), 5.), np.full(len(T), np.inf)); print('looked at', f'{time.time() - t0:.0f} s', flush=True)
    # thin things that somebody sees from behind get a back: the same face the other way round, darker if it is the underside of something that lies in the sun
    V = np.array(P); m = V[T]; n = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]; b = np.nonzero(np.isfinite(behind) & (m[..., 1].mean(1) > -11) & (own != 'beyond') & (own != 'around'))[0]; k0 = len(P)
    for i in b:
        for j in (0, 2, 1): q = T[i, j]; k = .5 if n[i, 1] > .5 else .92; pt(P[q], UV[q], ST[q], CH[q], shade(TI[q], k), LA[q], GL[q])
    T = np.concatenate([T, k0 + np.arange(3*len(b)).reshape(-1, 3)]); size_, far, own, dist = [np.concatenate([a, a[b] if a is not dist else behind[b]]) for a in (size_, far, own, dist)]; print('backs', len(b))
    ch_ = np.array(CH); tc = ch_[T[:, 0]]; seen = np.isfinite(dist) & (size_ > .0022*dist) # what is smaller than two points on the screen is left out
    cd = np.full(len(CHART), np.inf); np.minimum.at(cd, tc[seen], dist[seen]); prox = {i: (a, b) for i, a, b in PROXY}; alive = np.isfinite(cd); alive2 = alive.copy()
    for i, (a, b) in prox.items(): alive2[i] = alive[a:b].any() # a plain box lives as long as what it stands for
    keep = np.where(far, alive2[tc], seen); print('kept', int(keep.sum()), 'of', len(T), 'stand-ins', int((keep & far).sum())); own_ = own[keep]; IX = T; k_, n_ = np.unique(own_, return_counts=True); print('triangles by kind:', ', '.join(f'{a} {b}' for b, a in sorted(zip(n_, k_), reverse=True)[:40]))
    T = T[keep]; size_, far, tc = size_[keep], far[keep], tc[keep]; use = np.unique(T); new = np.full(len(P), -1); new[use] = np.arange(len(use)); T = new[T]; pos, uv, st, tint = [np.array(a, np.float64)[use] for a in (P, UV, ST, TI)]; ch = ch_[use]; lay = np.array(LA, np.uint8)[use]; gl = np.array(GL, np.uint8)[use]
    cu = np.unique(ch); cn = np.full(len(CHART), -1); cn[cu] = np.arange(len(cu)); ch = cn[ch]; C = np.array([CHART[i][:2] for i in cu]); D = np.array([CHART[i][2] for i in cu])*K; proxy_ = np.array([i in prox for i in cu]); cnt = np.bincount(ch, minlength=len(cu)); mid = np.stack([np.bincount(ch, pos[:, a], len(cu))/cnt for a in (0, 2)], 1); sec = SECTOR(mid); wide = np.zeros(len(cu)); np.maximum.at(wide, ch, np.abs(pos[:, [0, 2]]).max(1)); sec[wide > HALF + 4] = 16; d = cd[cu]; D = D*np.select([d < 10, d < 20, d < 35], [1, .76, .56], .42); D[sec == 16] = np.minimum(D[sec == 16], .5)
    at, turn, size, high = np.zeros((len(cu), 2), int), np.zeros(len(cu), bool), np.zeros((len(cu), 2), int), []
    for s in range(17): i = np.nonzero((sec == s) & ~proxy_)[0]; a, t, n, h = pack(C[i], D[i]); at[i], turn[i], size[i] = a, t, n; high.append(int(math.ceil(max(h, 8)/8)*8))
    f = st/np.maximum(C[ch], 1e-9)*(np.maximum(size[ch] - 1, 0)); q = np.where(turn[ch][:, None], f[:, ::-1], f); lm = at[ch] + .5 + np.clip(q, 0, np.where(turn[:, None], size[:, ::-1], size)[ch] - 1) # from the middle of the first point to the middle of the last one
    # the coarse one: no gaps, tiny things get a single point
    cs = np.maximum(1, np.round(C*1.6*np.where(sec == 16, .12, np.clip(D/6, .5, 1))[:, None])).astype(int) + 1; small_ = (C.max(1) < 1.3) | proxy_; cs[small_] = 1; cturn = cs[:, 1] > cs[:, 0]; cat, chigh = shelves(np.where(cturn[:, None], cs[:, ::-1], cs).tolist(), 2048); chigh = int(math.ceil(chigh/8)*8); f = st/np.maximum(C[ch], 1e-9)*(cs[ch] - 1); q = np.where(cturn[ch][:, None], f[:, ::-1], f); lc = cat[ch] + .5 + np.clip(q, 0, None)
    cls = np.where(far, 0, np.where(size_ < .12, 3, np.where(size_ < .25, 2, 1))); print('light maps 2048 x', high, 'sum', round(sum(high)*2048/1e6, 1), 'million points, coarse 2048 x', chigh); print('stand-in, big, mid, small:', np.bincount(cls), 'by part:', np.bincount(sec[ch[T[:, 0]]], minlength=17))
    E = dict(pos=pos.astype(np.float32), uv=uv.astype(np.float32), lm=lm.astype(np.float32), lc=lc.astype(np.float32), tint=tint.astype(np.float32), layer=lay, glow=gl, idx=T.astype(np.uint32), cls=cls.astype(np.uint8), chart=ch.astype(np.int32), sec=sec.astype(np.uint8), at=at, turn=turn, size=size, cat=cat, cturn=cturn, cs=cs, high=np.array(high), chigh=chigh, proxy=np.array([(cn[i], a, b) for i, a, b in PROXY if cn[i] >= 0]).reshape(-1, 3), cn=cn, leaf=np.array([[*p, *u, *v, l, kd] for p, u, v, l, kd in LEAF], np.float32)); np.save(OUT + 'own.npy', own_[once(E)]); sides(E); loans(E); sums(E); np.savez(OUT + 'city.npz', **E); json.dump(dict(cloth=CLOTHS, wires=WIRES, niche=NICHE), open(OUT + 'city.json', 'w'), separators=(',', ':')); print('points', len(pos), 'triangles', len(E['idx']), f'{time.time() - t0:.0f} s')
