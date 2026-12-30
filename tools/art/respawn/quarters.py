"""What only the ring of new places has: iron walks and station roofs, the clock tower, the arena, the instruments of the observatory, oven mouths, flags on strings.
SPECIAL says who draws a solid with a certain word on it. Who gives back False only added something: the plain shape is drawn too."""
from draw import *; from houses import *; from things import *
STATION = lambda x, z: abs(x) < 92 and z < -104
def run(s): # a thin wall: its two broad sides [way, plane, from, to], and which way it goes
    x0, x1, z0, z1, _, _ = box(s); long = x1 - x0 >= z1 - z0; return ([('+z', z1, x0, x1), ('-z', z0, -x1, -x0)] if long else [('+x', x1, -z1, -z0), ('-x', x0, z0, z1)]), long
def iron(s): # railings: sheets between posts with a pipe on top. Somebody who cannot shoot through them must see that
    if s['k'] == 'c': return post(s)
    x0, x1, z0, z1, y0, y1 = box(s)
    if y1 - y0 > 2: return mast(s)
    if y1 - y0 < .7 and x1 - x0 > 2 and y0 > 9: return mast(s)
    st = STATION(x0, z0); t = (.30, .46, .44) if st else (.56, .33, .25); w, long = run(s); lay = 'jali' if st else 'ribs'
    for f, a, u0, u1 in w:
        for p, q in split(u0, u1, 8.): rect(f, a, p, q, y0 + .05, y1 - .08, lay, lighter(t, .25) if st else t, 5., size=.9 if st else 1.1)
    e = .025; dark = shade(t, .7)
    with size(.16): block(x0 - (0 if long else e), x1 + (0 if long else e), y1 - .09, y1, z0 - (e if long else 0), z1 + (e if long else 0), 'metal', dark, 4., '+z-z+y+x-x-y'); block(x0 - (0 if long else e), x1 + (0 if long else e), y0, y0 + .06, z0 - (e if long else 0), z1 + (e if long else 0), 'metal', dark, 3., '+z-z' if long else '+x-x')
    a, b = (x0, x1) if long else (z0, z1); n = max(1, round((b - a)/2.2))
    with size(.08):
        for i in range(n + 1): m = cl(a + (b - a)*i/n, a + .04, b - .04); block(*((m - .035, m + .035) if long else (x0 - .02, x1 + .02)), y0, y1, *((z0 - .02, z1 + .02) if long else (m - .035, m + .035)), 'metal', dark, 3., '+z-z' if long else '+x-x')
def post(s): # a pillar of iron with a foot and four arms under the roof
    x, z, r, a, b = s['x'], s['z'], s['r'], s['y0'], s['y1']; t = (.30, .46, .44) if STATION(x, z) else (.46, .30, .25) if x > 100 and z < -100 else (.44, .48, .52); h = b - a
    lathe(x, z, [(r*1.7, a), (r*1.7, a + .14), (r*1.15, a + .26), (r, a + .5), (r*.86, b - .7), (r*1.3, b - .62), (r*.9, b - .52), (r*.95, b - .1), (r*1.5, b)] if h > 2 else [(r, a), (r, b)], 'metal', t, 8, 4.)
    if h > 2.4 and r > .14 and s.get('iron'):
        with size(.12): [beam((x + math.cos(q)*r*.8, b - .75, z + math.sin(q)*r*.8), (x + math.cos(q)*.75, b - .04, z + math.sin(q)*.75), .06, 'metal', t) for q in (0, math.pi/2, math.pi, 1.5*math.pi)]
def mast(s): # heavy steel in plates
    x0, x1, z0, z1, y0, y1 = box(s); t = PAINT['indigo'] if x0 > 90 and abs(z0) < 95 else (.40, .43, .46); long = x1 - x0 > y1 - y0 or z1 - z0 > y1 - y0; block(x0, x1, y0, y1, z0, z1, 'metal', t, 4., '+x-x+z-z+y-y')
    if not long: [block(x0 - .05, x1 + .05, y, y + .10, z0 - .05, z1 + .05, 'metal', shade(t, 1.3), 3., '+x-x+z-z+y-y') for y in np.arange(y0 + 1.6, y1 - .5, 2.4)]
def grate(s): # a walk of iron plates
    x0, x1, z0, z1, y0, y1 = box(s); t = (.52, .50, .48); long = x1 - x0 >= z1 - z0
    for f in faces(s):
        for a, b in split(f[2], f[3], 8.):
            for c, d in split(f[4], f[5], 8.): rect(f[0], f[1], a, b, c, d, 'ribs' if f[0] == '+y' else 'metal', t if f[0] == '+y' else (.40, .26, .21), 5. if f[0] != '-y' else 3.5, size=.8 if f[0] == '+y' else None)
    a, b = (x0, x1) if long else (z0, z1)
    with size(.12):
        for q in np.arange(a + .8, b - .3, 2.): block(*((q, q + .10) if long else (x0 + .05, x1 - .05)), y0 - .16, y0, *((z0 + .05, z1 - .05) if long else (q, q + .10)), 'metal', (.34, .24, .20), 3., '+x-x+z-z-y')
def shelter(s): # the roofs over the platforms, with a hem of pointed boards
    x0, x1, z0, z1, y0, y1 = box(s); green = (.26, .46, .42)
    for f in faces(s):
        w = f[0]
        for a, b in split(f[2], f[3], 8.):
            for c, d in split(f[4], f[5], 8.): rect(w, f[1], a, b, c, d, 'ribs' if w == '+y' else 'wood', (.78, .74, .70) if w == '+y' else (.86, .82, .70) if w == '-y' else green, 5. if w != '-y' else 4.)
        if w[1] != 'y' and f[3] - f[2] > 1.5: hem(w, f[1], f[2], f[3], y0 + .02, green)
def hem(w, a, u0, u1, y, t, deep=.34, wide=.42): # pointed boards under an edge
    n = max(1, round((u1 - u0)/wide)); sg = 1 if w[0] == '+' else -1; k = (u1 - u0)/n; cream = (.92, .87, .72); back = {'+x': '-x', '-x': '+x', '+z': '-z', '-z': '+z'}[w]
    with size(.10):
        for f, e, m in ((w, .02, 1), (back, -.02, -1)):
            c = chart(u1 - u0, deep, 4.)
            for i in range(n):
                a0, a1 = u0 + i*k, u0 + (i + 1)*k; a0, a1 = (a0, a1) if m > 0 else (-a1, -a0); q = [(a0, y - deep*.55), ((a0 + a1)/2, y - deep), (a1, y - deep*.55), (a1, y), (a0, y)]; p = [spot(f, a + sg*.0 + e*sg, u, v) for u, v in q]; o = (u0 if m > 0 else -u1); st = [(u - o, v - y + deep) for u, v in q]; uv = [(u, v) for u, v in q]
                for tr in ((0, 1, 2), (0, 2, 3), (0, 3, 4)): tri([p[j] for j in tr], [uv[j] for j in tr], [st[j] for j in tr], c, t if i % 2 else cream, L['wood'])
def girder(s): # the bridge over the rails
    if s['m'] != 'metal': return False
    x0, x1, z0, z1, y0, y1 = box(s); t = (.30, .46, .44)
    for f in faces(s):
        for a, b in split(f[2], f[3], 8.): rect(f[0], f[1], a, b, f[4], f[5], 'wood' if f[0] == '+y' else 'metal', (.60, .48, .37) if f[0] == '+y' else t, 5.)
    for x in (x0 + .06, x1 - .16): block(x, x + .10, y0 - .42, y0, z0, z1, 'metal', t, 4., '+x-x-y')
    with size(.12): [block(x0 + .1, x1 - .1, y0 - .24, y0 - .02, z, z + .09, 'metal', t, 3., '+z-z-y') for z in np.arange(z0 + .5, z1, 1.9)]
def tower(s): # the clock tower of the station
    x0, x1, z0, z1, y0, y1 = box(s); trim = (.94, .88, .78); e = .10
    for a in (x0 - e, x1 - .55 + e):
        for b in (z0 - e, z1 - .55 + e): block(a, a + .55, y0, y1, b, b + .55, 'carved', trim, 5., '+x-x+z-z')
    for y, h, o in ((y0 + 3.9, .25, .16), (y1 - .5, .5, .34)): block(x0 - o, x1 + o, y, y + h, z0 - o, z1 + o, 'carved', trim, 5., '+x-x+z-z+y-y')
    for w, a, u in (('+x', x1, -(z0 + z1)/2), ('-x', x0, (z0 + z1)/2), ('+z', z1, (x0 + x1)/2), ('-z', z0, -(x0 + x1)/2)): window(w, a, u, y0 + 1., None, 3, trim, WOODS[0], 180)
    for a in (x0, x1):
        for b in (z0, z1): lathe(a, b, [(.30, y1), (.34, y1 + .1), (.2, y1 + .2), (.28, y1 + .55), (.05, y1 + .95), (0, y1 + 1.2)], 'marble', TINT['marble'], 8, 4.)
    return False
def turret(s):
    x, z, r, y1 = s['x'], s['z'], s['r'], s['y1']; t, trim = TINT[s['m']], (.94, .88, .78); lathe(x, z, [(r + .06, 0), (r + .06, .9), (r, 1.)], 'carved', trim, 14, 5.); lathe(x, z, [(r, 1.), (r, y1)], 'plaster', t, 14, 5.)
    for y in (3.7, 7.2, y1 - .25): lathe(x, z, [(r, y), (r + .16, y + .08), (r + .16, y + .22), (r, y + .26)], 'carved', trim, 14, 4.)
    for q in range(4):
        for y in (4.4, 7.7):
            with at(x, 0, z, q*math.pi/2 + math.pi/4): window('+z', r - .03, 0, y - .2, None, 2, trim, WOODS[0], 160)
def pillar(s):
    x0, x1, z0, z1, y0, y1 = box(s); x, z = (x0 + x1)/2, (z0 + z1)/2
    if y1 < 6: # the gate of the fair
        for w, a, u0, u1 in (('+x', x1, -z1, -z0), ('-x', x0, z0, z1), ('+z', z1, x0, x1), ('-z', z0, -x1, -x0)): rect(w, a, u0, u1, y0, y0 + .8, 'plain', PAINT['indigo'], 5.); [rect(w, a, u0, u1, y0 + .8 + i*.9, y0 + 1.7 + i*.9, 'truck', (1, 1, 1), 6., uv=STRIPES if i % 2 else BAND(i//2 % 4)) for i in range(5)]
        block(x0 - .12, x1 + .12, y1 - .1, y1 + .12, z0 - .12, z1 + .12, 'plain', PAINT['saffron'], 5.); lathe(x, z, [(.12, y1 + .1), (.34, y1 + .3), (.36, y1 + .5), (.2, y1 + .75), (0, y1 + .82)], 'plain', PAINT['rose'], 10, 5.); return
    trim = (.95, .88, .74)
    for y, h, e in ((0, .5, .10), (F - .25, .3, .10), (2*F - .3, .3, .10), (y1 - .3, .3, .16)): block(x0 - e, x1 + e, y, y + h, z0 - e, z1 + e, 'carved', trim, 5., '+x-x+z-z+y-y')
    for y in (1., F + .9):
        for w, a, u in (('+x', x1, -z), ('-x', x0, z), ('+z', z1, x), ('-z', z0, -x)): W = Wall(w, a, u, y - .3, 1.6, 2.4); W.pane(.62, 1.7, .4, .02, 'jali', (.86, .60, .42)); W.ring(.62, 1.7, .4, .07, .12, 'carved', trim)
    for a in (-.55, .55):
        for b in (-.5, .5): lathe(x + a, z + b, [(.10, y1), (.07, y1 + .2), (.07, y1 + 1.2), (.11, y1 + 1.35)], 'marble', TINT['marble'], 6, 4.)
    block(x - .8, x + .8, y1 + 1.35, y1 + 1.5, z - .75, z + .75, 'carved', TINT['marble'], 4., '+x-x+z-z+y-y'); lathe(x, z, [(.62, y1 + 1.5), (.66, y1 + 1.75), (.5, y1 + 2.1), (.2, y1 + 2.4), (.04, y1 + 2.7), (0, y1 + 3.)], 'marble', TINT['marble'], 12, 4.); return False
def gatehead(s): # blue tiles over the gate of the caravan yard
    x0, x1, z0, z1, y0, y1 = box(s); out_ = '+z' if z1 > 50 else '-z'; a = z1 if out_ == '+z' else z0; u = (x0 + x1)/2*(1 if out_ == '+z' else -1); trim = (.95, .88, .74)
    for f in faces(s):
        for p, q in split(f[2], f[3], 8.): rect(f[0], f[1], p, q, f[4], f[5], 'tile' if f[0] == out_ else 'plaster', (1, 1, 1) if f[0] == out_ else TINT['ochre'] if f[0] != '-y' else (.86, .72, .52), 6.)
    W = Wall(out_, a, u, y0, 5.6, 5.2); W.bar(-2.8, 2.8, 0, .3, .12, 'carved', trim); W.bar(-2.8, 2.8, y1 - y0 - .3, y1 - y0, .16, 'carved', trim); W.pane(2.2, 2.9, 1.5, .04, 'lattice', (1, 1, 1), 210, .4); W.ring(2.2, 2.9, 1.5, .16, .22, 'carved', trim, .4); i = NAMES['Caravan yard']; uv = cell(i, 4, 4); v0, v1 = uv[0][1] + .055, uv[2][1] - .055; W.bar(-1.4, 1.4, .46, 1.24, .08, 'wood', (.40, .28, .20)); W.face(-1.34, 1.34, .52, 1.18, .09, 'names', (1, 1, 1), 60, [(uv[0][0], v0), (uv[1][0], v0), (uv[1][0], v1), (uv[0][0], v1)])
def bastion(s): # a round place to look over the lake
    x, z, r, y0, y1 = s['x'], s['z'], s['r'], s['y0'], s['y1']; t = TINT['sand']; lathe(x, z, [(r + .02, y0), (r, y1 - .62)], 'sand', t, 28, 4.5); lathe(x, z, [(r, y1 - .62), (r + .16, y1 - .5), (r + .16, y1 - .2), (r + .02, y1 - .12), (r + .02, y1 + .006)], 'carved', t, 28, 4.5); disc(x, y1 + .008, z, r + .02, 'pave', TINT['pave'], 28, 6.)
def drumhouse(s): # a round house with a dome
    x, z, r, y1 = s['x'], s['z'], s['r'], s['y1']; t, trim = TINT[s['m']], (.95, .90, .80); n = 24; lathe(x, z, [(r + .10, 0), (r + .10, .9), (r + .02, .98)], 'carved', trim, n, 5.); lathe(x, z, [(r + .02, .98), (r, y1 - .5)], 'plaster', t, n, 5.); lathe(x, z, [(r, y1 - .5), (r + .36, y1 - .36), (r + .36, y1 - .1), (r - .2, y1)], 'carved', trim, n, 5.)
    for i in range(8):
        with at(x, 0, z, i*math.pi/4 + math.pi/8): (doorway('+z', r + .02, 0, 0., 0, trim, WOODS[i % 5]) if i % 4 == 1 else window('+z', r + .02, 0, .9, None, 0, trim, WOODS[i % 5], 150 + i*12))
def rounddrum(s): # under the dome of the observatory
    x, z, r, y0, y1 = s['x'], s['z'], s['r'], s['y0'], s['y1']; trim = (.95, .90, .82); lathe(x, z, [(r + .12, y0), (r + .12, y0 + .15), (r, y0 + .2), (r, y1 - .2), (r + .2, y1 - .12), (r + .2, y1)], 'plaster', (.90, .66, .52), 28, 5.); disc(x, y1, z, r + .2, 'carved', trim, 28, 4., 4.4)
    for i in range(12):
        with at(x, 0, z, i*math.pi/6): W = Wall('+z', r, 0, y0, 1.6, 1.6); W.pane(.8, 1.05, .3, .02, 'lattice', (1, 1, 1), 170); W.ring(.8, 1.05, .3, .07, .1, 'carved', trim)
def slitdome(s): # the dome with an opening for the glass
    dome(s); x, z, r, a, b = s['x'], s['z'], s['r'], s['y0'], s['y1']; h = b - a
    with at(x, 0, z, -math.pi*.75):
        p = [(r*1.03*math.sin(math.pi*(.56 - .5*k))**.8*(1 - .12*k*k) + .05, a + .06*h + h*1.05*k**.92) for k in np.linspace(.06, .86, 7)]
        for (r0, y0), (r1, y1) in zip(p, p[1:]): flat([(-.55, y0, r0), (.55, y0, r0), (.55, y1, r1), (-.55, y1, r1)], 'plain', (.10, .11, .16), 4.); [flat([(sg*.55 - .08, y0, r0 + .05), (sg*.55 + .08, y0, r0 + .05), (sg*.55 + .08, y1, r1 + .05), (sg*.55 - .08, y1, r1 + .05)], 'metal', (.66, .50, .26), 3.) for sg in (-1, 1)]
def well_(s): # with a lid of boards
    x, z, r, y0, y1 = s['x'], s['z'], s['r'], s['y0'], s['y1']; t = TINT['step']; lathe(x, z, [(r + .08, y0), (r + .08, y0 + .12), (r, y0 + .16), (r, y1 - .16), (r + .06, y1 - .12), (r + .06, y1)], 'step', t, 18, 5.); disc(x, y1, z, r + .06, 'step', shade(t, 1.05), 18, 5., r - .35); disc(x, y1 - .02, z, r - .33, 'wood', TIMBER, 14, 5.); beam((x - r, y1 + .06, z), (x + r, y1 + .06, z), .10, 'wood', shade(TIMBER, .7))
def steeltank(s): # water for the engines, high up
    if s['k'] == 'b':
        x0, x1, z0, z1, y0, y1 = box(s); t = (.52, .64, .72)
        for w, *q in (('+x', x1, -z1, -z0), ('-x', x0, z0, z1), ('+z', z1, x0, x1), ('-z', z0, -x1, -x0)): rect(w, *q, y0, y1 - .1, 'ribs', t, 5., size=1.2)
        block(x0 - .06, x1 + .06, y1 - .12, y1, z0 - .06, z1 + .06, 'metal', shade(t, .8), 5., '+x-x+z-z+y-y'); x, z = (x0 + x1)/2, (z0 + z1)/2; lathe(x, z, [(.34, y1), (.34, y1 + .03)], 'metal', DARK, 10, 3.); disc(x, y1 + .03, z, .34, 'metal', DARK, 10, 3.); return
    x, z, r, y0, y1 = s['x'], s['z'], s['r'], s['y0'], s['y1']
    if r < 2: return False
    t = (.50, .30, .25); q = [(r*.2, y0 - .5), (r*.75, y0 - .15), (r, y0 + .1)]
    for k in range(3): a, b = y0 + .1 + (y1 - y0 - .2)*k/3, y0 + .1 + (y1 - y0 - .2)*(k + 1)/3; q += [(r, a), (r, b - .06), (r + .05, b - .05), (r + .05, b)]
    lathe(x, z, q + [(r + .14, y1 - .08), (r + .14, y1), (0, y1 + .5)], 'metal', t, 20, 5.); [beam((x + a, y0 - .1, z + b), (x + c, y0 - .1, z + d), .22, 'metal', shade(t, .7)) for a, b, c, d in ((-1.8, -1.5, 1.8, -1.5), (-1.8, 1.5, 1.8, 1.5), (-1.5, -1.8, -1.5, 1.8), (1.5, -1.8, 1.5, 1.8))]
    f = 0 if s['y0'] < 9 else y0
    for a, b, c, d in ((-1.5, -1.5, 1.5, -1.5), (1.5, -1.5, 1.5, 1.5), (1.5, 1.5, -1.5, 1.5), (-1.5, 1.5, -1.5, -1.5)): beam((x + a, 2.6, z + b), (x + c, y0 - .3, z + d), .07, 'metal', t); beam((x + c, 2.6, z + d), (x + a, y0 - .3, z + b), .07, 'metal', t)
def tandoor(s): # an oven with fire in two holes
    if s['m'] != 'clay': return ovenwall(s)
    x0, x1, z0, z1, y0, y1 = box(s); long = x1 - x0 > z1 - z0; block(x0, x1, y0, y1 - .06, z0, z1, 'clay', TINT['clay'], 5., '+x-x+z-z'); block(x0 - .06, x1 + .06, y1 - .10, y1, z0 - .06, z1 + .06, 'step', TINT['step'], 5., '+x-x+z-z+y-y')
    for q in (.28, .72): x, z = (x0 + (x1 - x0)*q, (z0 + z1)/2) if long else ((x0 + x1)/2, z0 + (z1 - z0)*q); lathe(x, z, [(.42, y1), (.40, y1 + .08), (.30, y1 + .10)], 'clay', shade(TINT['clay'], .9), 12, 4.); disc(x, y1 + .02, z, .32, 'plain', (.98, .40, .10), 10, 4., g=254)
def ovenwall(s): # burnt bricks with iron bands
    return False
def bench_(s): # a seat in the train, closed at its ends
    x0, x1, z0, z1, y0, y1 = box(s); m = (x0 + x1)/2; t = (.50, .33, .22); block(m - .05, m + .05, y0 + .1, y1, z0, z1, 'wood', t, 5., '+x-x+y'); [block(*q, y0 + .40, y0 + .47, z0, z1, 'wood', shade(t, 1.25), 5., '+x-x+y-y') for q in ((x0 + .02, m - .05), (m + .05, x1 - .02))]; [block(x0, x1, y0, y1 - .12, z, z + .05, 'wood', shade(t, .9), 5., '+x-x+z-z+y') for z in (z0, z1 - .05)]
def turned(s, lay, t, d=5., f='+x-x+z-z+y-y', g=None): # a box that stands at an angle
    with at(s['x'], 0, s['z'], s['a']): block(s['lx0'] - s['x'], s['lx1'] - s['x'], s['y0'], s['y1'], s['lz0'] - s['z'], s['lz1'] - s['z'], lay, t, d, f)
def arena(s): # boards painted in turns, one after the other
    i = int(round((s['a'] % 6.2832)/6.2832*16)) % 16; c = [PAINT['rose'], (.93, .86, .72), PAINT['saffron'], (.93, .86, .72)][i % 4]; w, d = s['lx1'] - s['x'], s['lz1'] - s['z']; y0, y1 = s['y0'], s['y1']
    with at(s['x'], 0, s['z'], s['a']):
        block(-w, w, y0, y1, -d, d, 'wood', c, 5., '+z'); block(-w, w, y0, y1, -d, d, 'wood', (.70, .55, .40), 5., '-z+y-y+x-x')
        if y1 - y0 > 2: rect('+z', d + .02, -w, w, 1.0, 1.6, 'truck', (1, 1, 1), 6., uv=BAND(i % 4)); [block(-w, w, y, y + .14, -d - .04, -d, 'metal', (.46, .30, .24), 4., '-z+y-y') for y in (.6, 2.2)]
        block(-w, w, y1 - .16, y1 + .02, -d - .05, d + .05, 'wood', (.44, .28, .20), 4., '+z-z+y')
def gallery(s):
    if s.get('a') is None: return False
    w, d = s['lx1'] - s['x'], s['lz1'] - s['z']
    with at(s['x'], 0, s['z'], s['a']): block(-w, w, s['y0'], s['y1'], -d, d, 'wood', (.74, .58, .42), 5.5, '+z+y+x-x'); block(-w, w, s['y0'], s['y1'], -d, d, 'wood', (.52, .38, .28), 4., '-y'); block(-w, w, s['y0'] - .16, s['y0'], d - .14, d - .02, 'wood', (.44, .28, .20), 4., '+z-z-y')
def mastpole(s): x, z, r, y1 = s['x'], s['z'], s['r'], s['y1']; lathe(x, z, [(r*2.2, 0), (r*2.2, .2), (r, .3), (r*.8, y1 - .1), (r*1.6, y1), (0, y1 + .3)], 'metal', PAINT['rose'], 8, 4.)
WHITE = (.96, .94, .90)
def dial(s): # the instruments: rose walls, edges and scales of marble
    k = s['dial']; lines = lambda x0, x1, z0, z1, y, along: [rect('+y', y + .012, *((q - .012, q + .012, -z1, -z0) if along == 'x' else (x0, x1, -q - .012, -q + .012)), 'plain', (.20, .18, .22), 3.) for q in (np.arange(x0 + .1, x1 - .05, .21) if along == 'x' else np.arange(z0 + .1, z1 - .05, .21))]
    if k in (1, 6): # stairs with smooth rails of marble
        stairs(s); ax = s['ax']; w = .26 if k == 1 else .14; e = .03
        A, B_ = (s['x0'], s['x1']) if ax == 'x' else (s['z0'], s['z1'])
        for v0, v1 in (((s['z0'] - e, s['z0'] + w), (s['z1'] - w, s['z1'] + e)) if ax == 'x' else ((s['x0'] - e, s['x0'] + w), (s['x1'] - w, s['x1'] + e))):
            f = lambda a, v, h: (a, (s['ya'] if a == A else s['yb']) + h, v) if ax == 'x' else (v, (s['ya'] if a == A else s['yb']) + h, a); lo, hi = -.02 if s['ya'] < s['yb'] else .16, .16 if s['ya'] < s['yb'] else -.02; h = .16; p = lambda a, v: f(a, v, h)
            top_ = [p(A, v1), p(B_, v1), p(B_, v0), p(A, v0)] if ax == 'x' else [p(B_, v0), p(B_, v1), p(A, v1), p(A, v0)]; flat(top_, 'marble', WHITE, 5.)
            for v, sg in ((v0, -1), (v1, 1)): q = [f(A, v, -.25), f(B_, v, -.25), f(B_, v, h), f(A, v, h)]; q = q if (sg > 0) == (ax == 'x') else q[::-1]; flat(q, 'marble', shade(WHITE, .95), 4.)
            for a, o in ((A, -1), (B_, 1)): q = [f(a, v0, -.3), f(a, v1, -.3), f(a, v1, h), f(a, v0, h)]; q = q if (o < 0) == (ax == 'x') else q[::-1]; flat(q, 'marble', shade(WHITE, .9), 4.)
        return
    if k == 2: # the tower at the end of the great stair
        x0, x1, z0, z1, y0, y1 = box(s); [block(x0 - .1, x1 + .1, y, y + .24, z0 - .1, z1 + .1, 'carved', WHITE, 5., '+x-x+z-z+y-y') for y in (3.3, 6.8, y1 - .26)]
        for w, a, u in (('+x', x1, -(z0 + z1)/2), ('-x', x0, (z0 + z1)/2), ('+z', z1, (x0 + x1)/2), ('-z', z0, -(x0 + x1)/2)):
            for y in (.5, 4., 7.4):
                if full(*spot(w, a, u, y + 1.2, .3)): continue
                W = Wall(w, a, u, y - .3, 2.2, 2.9); W.pane(1.1, 2., .4, .02, 'jali', (.96, .78, .68)); W.ring(1.1, 2., .4, .10, .16, 'carved', WHITE)
        return False
    if k == 3: # steps of a quarter circle, one for every hour
        x0, x1, z0, z1, y0, y1 = box(s); block(x0, x1, y0, max(y0 + .05, y1 - .16), z0, z1, 'plaster', TINT['rose'], 5., '+x-x+z-z'); block(x0, x1, y1 - .16, y1, z0 - .05, z1 + .05, 'marble', WHITE, 6., '+x-x+z-z+y-y'); return lines(x0, x1, z0 - .05, z0 + .30, y1, 'x') + lines(x0, x1, z1 - .30, z1 + .05, y1, 'x')
    w, d = s['lx1'] - s['x'], s['lz1'] - s['z']; y0, y1 = s['y0'], s['y1']
    with at(s['x'], 0, s['z'], s['a']):
        if k == 4:
            block(-w, w, y0, y1, -d, d, 'plaster', TINT['rose'], 5., '+x-x+z-z' + ('-y' if y0 > .5 else '')); block(-w - .04, w + .04, y1 - .12, y1 + .02, -d - .06, d + .06, 'marble', WHITE, 5., '+x-x+z-z+y-y'); [block(-w, w, y0 + .9, y0 + 1.02, sg*d, sg*d + sg*.0 + (.03 if sg > 0 else 0), 'marble', WHITE, 4., '+z' if sg > 0 else '-z') for sg in (1,)] if y0 < .1 else None
            if y0 < .1 and y1 > 3:
                for sg, f in ((1, '+z'), (-1, '-z')): W = Wall(f, sg*d, 0, 1., 1.6, 2.8); W.pane(.8, 1.7, .4, .02, 'jali', (.96, .78, .68)); W.ring(.8, 1.7, .4, .07, .12, 'carved', WHITE)
        else: block(-w, w, y0, y1 - .12, -d + .05, d - .05, 'plaster', TINT['rose'], 5., '+x-x+z-z'); block(-w, w, y1 - .12, y1, -d, d, 'marble', WHITE, 6., '+x-x+z-z+y-y'); lines(-w, w, -d, d, y1, 'z')
def tooth(s): # a round merlon
    x, z, r, a, b = s['x'], s['z'], s['r'], s['y0'], s['y1']; lathe(x, z, [(r, a), (r, b - .22), (r*.86, b - .06), (r*.5, b), (0, b + .02)], 'sand', TINT[s['m']], 9, 4.5)
def bowl(s): # a round bed for a tree
    x, z, r, y0, y1 = s['x'], s['z'], s['r'], s['y0'], s['y1']
    if y1 - y0 > .7: return False
    lathe(x, z, [(r + .06, y0), (r + .06, y0 + .1), (r, y0 + .14), (r, y1 - .14), (r + .07, y1 - .1), (r + .07, y1)], 'carved', TINT[s['m']], 22, 5.); disc(x, y1, z, r + .07, 'sand', TINT[s['m']], 22, 5., r - .3); disc(x, y1 - .01, z, r - .28, 'earth', (.55, .44, .33), 18, 5.)
SPECIAL = dict(saw=saw, iron=iron, grate=grate, tower=tower, turret=turret, pillar=pillar, gatehead=gatehead, bastion=bastion, drumhouse=drumhouse, slit=slitdome, well=well_, tank=steeltank, oven=tandoor, seat=bench_, arena=arena, gallery=gallery, mastpole=mastpole, mast=mast, dial=dial, bridge=girder)
def special(s): # True: nothing more to draw
    if s['k'] == 'c' and s.get('rail'): tooth(s); return True
    if s['k'] == 'c' and s.get('round') == 4: rounddrum(s); return True
    if s['k'] == 'c' and s.get('round') == 3: bowl(s); return True
    if s.get('canopy') and not s.get('roofing'): shelter(s); return True
    for T_ in (SPECIAL, ROUND if s['k'] == 'c' else BOX):
        for k in T_:
            if s.get(k) not in (None, 0, False):
                r = T_[k](s)
                if r is not False and not (k == 'sign' and r is None and s['sign'] in (1, True)): return True
    return False

# ---------------------------------------------------------------- openings that are only holes between boxes: arches in the ovens, under the bridges
def vaults():
    o = []; V_ = lambda way, at_, t, a, b, y1, m, rise, side=0: o.append(dict(n='hole', kind='a', way=way, at=at_, t=t, a=a, b=b, y0=y1 - 2.9, y1=y1, m=m, rise=rise, side=side))
    for sg in (1, -1): # the kilns
        Z = lambda z: -50 + sg*z
        for x in (-21, -13.4, -5.8, 1.8): V_('x', Z(12.5), 1., x - 138.5, x - 135.9, 2.9, 'brick', 1.05, -sg)
        for x in (-17.2, -9.6, -2, 5.6): V_('x', Z(23.5), 1., x - 138.5, x - 135.9, 2.9, 'brick', 1.05, sg)
        for x, s in ((-27.5, -1), (13.5, 1)): V_('z', x - 138.5, 1., *sorted((Z(16.4), Z(19.6))), 2.9, 'brick', 1.15, s)
    for a, b in ((106, 110), (111.2, 115.8), (117, 122)): V_('z', 40, 4.8, a, b, -.6, 'step', .95, 9)
    p = sorted([-44 + q*sg for q in (2.6, 8, 13.4, 18.8, 24.2) for sg in (-1, 1)])
    for a, b in zip(p, p[1:]): V_('x', 150, 4., a + .7, b - .7, .6, 'sand', 1.35, 9)
    return o

# ---------------------------------------------------------------- flags on strings, washing, cables
def flags(p, q, sag=.8, step=.46, colors=('rose', 'cream', 'saffron', 'teal', 'indigo')):
    p, q = np.array(p, float), np.array(q, float); l = np.linalg.norm(q - p); f = lambda k: p*(1 - k) + q*k - np.array((0, sag*4*k*(1 - k), 0)); WIRES.append([[round(float(v), 2) for v in f(k)] for k in np.linspace(0, 1, 9)]); n = int(l/step); d = (q - p)/l; d = d/np.linalg.norm(d[[0, 2]])
    with size(.12):
        for i in range(n):
            k = (i + .5)/n; m = f(k); w = d*.15; t = PAINT[colors[i % len(colors)]]; c = chart(.3, .36, 3.); e = [m - w, m + w, m + (0, -.36, 0)]; e = [tuple(v) for v in e]; s = [(0, .36), (.3, .36), (.15, 0)]; tri([e[0], e[2], e[1]], [s[0], s[2], s[1]], [s[0], s[2], s[1]], c, t, L['cloth']); tri([e[0], e[1], e[2]], s, s, c, shade(t, .9), L['cloth'])
def strings():
    for sg in (-1, 1): # the fair: from the masts of the arenas to the ground, and over the street with the stalls
        X, Z = 140.5, 50 + sg*26
        for i in range(8): a = i/8*6.2832 + .2; flags((X, 6.2, Z), (X + math.sin(a)*10.4, 3.9, Z + math.cos(a)*10.4), .45)
        for x0, z0, x1, z1, y in ((120.5, 3.4, 128.5, 15, 4.2), (128.5, 15, 148.5, 15, 4.2), (148.5, 15, 154.5, 10, 4.2), (128.5, 15, 128.5, 25, 4.2), (128.5, 25, 121.5, 35, 4.2), (148.5, 15, 154.5, 33, 4.2)): flags((x0, y, 50 + sg*z0), (x1, y, 50 + sg*z1), .9)
        flags((101.6, 5.3, 50 + sg*5.2), (120.5, 4.2, 50 + sg*3.4), 1.)
        flags((138.5 - 14.4, 6.8, -50 + sg*17), (138.5 - 30.2, 5.6, -50 + sg*22), 1.2); flags((138.5 - 14.4, 7.6, -50 + sg*12), (138.5 - 30.2, 5.8, -50 + sg*14.4), 1.4); flags((138.5 - 14.4, 6.2, -50 + sg*19.6), (138.5 - 30.2, 5.4, -50 + sg*33), 1.6) # over the street of the cinema
        flags((sg*12.4, 7.6, -106.4), (sg*31, 6.6, -99.8), 1.6); flags((sg*31.8, 6.6, -99.8), (sg*47, 4.2, -99.6), 1.2) # the square of the station
    for d in (0, 1): # the two roadside kitchens
        f = lambda x, y, z: (138.5 + (z if d else x), y, 138.5 + (x if d else z)); flags(f(-15, 6.6, 8.8), f(-5, 4., 24), 1.4); flags(f(-15, 6.6, 19.2), f(-12, 4., 4), 1.2); flags(f(-15.2, 3.7, 14), f(3.2, 5.3, 12), 1.)

# ---------------------------------------------------------------- walls that would be bare: windows, niches, caps, posters. SIGNAT: where name boards hang
SIGNAT = []; ADS = ('tyres', 'fans', 'cola', 'talkies', 'fair', 'dhaba')
def facing():
    rs = np.random.default_rng(21); n = [0, 0, 0]
    for s in SOLID:
        if s['k'] != 'b' or s.get('a') or s['m'] not in ('cream', 'blue', 'rose', 'ochre', 'brick', 'marble', 'saffron', 'teal') or any(s.get(k) for k in ('house', 'jag', 'rail', 'edge', 'oven', 'bricks', 'dial', 'sign', 'fort', 'kiosk', 'island', 'hut')): continue
        x0, x1, z0, z1, y0, y1 = box(s); lx, lz, h = x1 - x0, z1 - z0, y1 - y0
        if h < 1.9 or min(lx, lz) > 1.4 or max(lx, lz) < 1.6: continue
        long = lx >= lz; mx, mz = (x0 + x1)/2, (z0 + z1)/2; m = s['m']; t = TINT[m]; trim = dict(brick=(.86, .74, .62), marble=(.93, .90, .85)).get(m, (.94, .84, .70)); capped = s.get('cap')
        open_ = y1 > 2 and not any(full(*((x0 + lx*q, y1 + .06, mz) if long else (mx, y1 + .06, z0 + lz*q))) for q in (.15, .5, .85))
        if open_ and not capped and max(lx, lz) > 2.2: block(x0 - .07, x1 + .07, y1 - .10, y1 + .04, z0 - .07, z1 + .07, 'carved', trim, 5., '+x-x+z-z+y-y'); n[0] += 1
        if y0 > 5 and not open_: continue
        for w, a, u0, u1 in ((('+z', z1, x0, x1), ('-z', z0, -x1, -x0)) if long else (('+x', x1, -z1, -z0), ('-x', x0, z0, z1))):
            l = u1 - u0; q = spot(w, a, (u0 + u1)/2, y0 + 1.4, .25)
            if indoors(*q) or indoors(*spot(w, a, (u0 + u1)/2, y0 + 1.4, .9)) or max(abs(q[0]), abs(q[2])) > 175: continue
            g = floor(*spot(w, a, (u0 + u1)/2, y0 + 1.6, .5)); base = max(y0, g); free = lambda u, v, r, hh, e: not any(full(*spot(w, a, u + p, v + o, d)) for p in (-r, 0, r) for o in (.1, hh/2, hh) for d in (.1, e)) and not any(abs(b[0] - (c := spot(w, a, u, v + hh/2))[0]) + abs(b[2] - c[2]) < r + 1.1 and abs(b[1] - c[1]) < hh/2 + .5 for b in SIGNAT)
            k = max(1, int((l - .5)//(2.9 if m == 'brick' else 2.7))); pitch = l/k; tall = y1 - base
            if m in ('brick', 'marble') and l > 1.9 and tall > 2.7:
                for i in range(k):
                    u = u0 + pitch*(i + .5)
                    for v in ((base + .5, base + 3.5) if tall > 6.4 else (base + .5,)):
                        if not free(u, v + .4, .75, 1.7, .5): continue
                        W = Wall(w, a, u, v, 1.9, 2.8); n[1] += 1; lit = 0 if rs.random() < .6 else int(110 + rs.random()*130)
                        if m == 'marble': W.pane(.9, 1.75, .45, .02, 'jali', (.90, .84, .78)); W.ring(.9, 1.75, .45, .09, .13, 'carved', trim); W.bar(-.66, .66, .30, .43, .13, 'carved', trim)
                        else: W.pane(1.0, 1.8, .5, .02, 'lattice', (.92, .94, .96), lit); W.ring(1.0, 1.8, .5, .08, .15, 'carved', trim); W.bar(-.72, .72, .34, .48, .14, 'carved', trim)
                    if m == 'brick' and i and pitch > 2.4 and tall > 3 and free(u0 + pitch*i, base + .2, .24, tall - .7, .3): W = Wall(w, a, u0 + pitch*i, base, .6, tall); W.bar(-.24, .24, 0, tall - .14, .11, 'brick', (.98, .88, .80), low=False)
            elif m not in ('brick', 'marble') and not open_ and l > 1.7 and tall > 2.7: # a building
                for i in range(k):
                    u = u0 + pitch*(i + .5)
                    if rs.random() < .72 and free(u, base + .7, .8, 1.7, .5): window(w, a, u, base + .45, rs, [1, 3, 0][rs.integers(3)] if tall > 3.2 else 1, trim, WOODS[rs.integers(5)], 0 if rs.random() < .5 else int(120 + rs.random()*130)); n[1] += 1
            elif open_ and base < 1.2 and l > 2.2 and rs.random() < .6 and tall > 2.2 and not (abs(a - 124.2) < .1 and w == '-x'): # paper on a wall by the street
                if rs.random() < .6:
                    c = min(4, int((l - .4)//1.06)); u = u0 + .6 + rs.random()*max(0, l - 1.2 - (c - 1)*1.06); b = rs.integers(4)
                    if free(u + (c - 1)*.53, base + .7, c*.5, 1.4, .3):
                        for i in range(c): v = base + .72 + rs.random()*.08; rect(w, a + (.012 if w[0] == '+' else -.012), u + i*1.06 - .48, u + i*1.06 + .48, v, v + 1.3, 'bills', (1, 1, 1) if rs.random() < .8 else (.84, .80, .74), 5., uv=cell(12 + (b + i) % 4, 4, 4)); n[2] += 1
                elif free((u0 + u1)/2, base + .7, 1.05, 1.1, .3): bill(w, a + (.012 if w[0] == '+' else -.012), (u0 + u1)/2 - 1.05, (u0 + u1)/2 + 1.05, base + .78, base + 1.83, ADS[rs.integers(6)]); n[2] += 1
    print('caps, windows, posters', n)
def cinema(): # lines and fins like in the days when the picture house was new
    cream, teal, a = (.95, .89, .76), (.20, .46, .47), 124.2; W = Wall('-x', a, -50, 0, 41, 10.8, 5.)
    for sg in (-1, 1):
        for x in (8.4, 9.3, 10.2, 11.1): W.bar(*sorted((sg*x - .17, sg*x + .17)), 5.2, 10.0, .24, 'plain', cream, side=True)
        for y in (7.4, 7.86, 8.32): W.bar(*sorted((sg*11.5, sg*19.9)), y, y + .2, .10, 'plain', cream if y != 7.86 else teal)
        W.bar(*sorted((sg*12.2, sg*16.0)), 6.62, 6.78, .5, 'plain', cream); W.bar(*sorted((sg*12.2, sg*16.0)), 4.42, 4.58, .22, 'plain', cream)
        for i, x in enumerate((7.55, 8.95, 10.35, 11.75)): W.bar(*sorted((sg*x - .62, sg*x + .62)), .62, 2.62, .07, 'wood', (.42, .27, .18)); W.face(*sorted((sg*x - .54, sg*x + .54)), .70, 2.54, .08, 'bills', (1, 1, 1), 150, cell(12 + (i + (sg > 0)*2) % 4, 4, 4))
        W.bar(*sorted((sg*1.8, sg*3.3)), 5.2, 9.6, .10, 'plain', teal)
    W.bar(-20.0, 20.0, 9.98, 10.44, .34, 'carved', cream); W.bar(-20.0, 20.0, 0, .42, .07, 'plain', (.36, .17, .17), low=False)
