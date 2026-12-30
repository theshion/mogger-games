"""What stands still in the film lot: furniture, vehicles and the big pieces of every set. Every function draws one of the boxes the game plays with (s) or one of its decorations (d)."""
from shape import *
import draw as D
L['glass'], L['water'] = 62, 61 # two surfaces that are not pictures: the game draws them last
PL = [p['k'] for p in M['PLACES']]; of = lambda s: PL[s['of']] if 'of' in s else ''
CREAM, NAVY, TEAL, RED, MUST, ROSE, LEAF_, NIGHT_ = (.96, .91, .80), (.16, .20, .36), (.14, .50, .52), (.80, .20, .18), (.92, .68, .24), (.92, .50, .50), (.28, .52, .34), (.10, .11, .17)
WARM, COOL_ = (1., .80, .52), (.78, .90, 1.)
WAYA = dict(s=0., e=PI/2, n=PI, w=-PI/2)
def mid(s): return (s['x0'] + s['x1'])/2, (s['z0'] + s['z1'])/2, s['x1'] - s['x0'], s['z1'] - s['z0']
def fr(s, way='s', y=None): # a frame for one piece: its front looks along +z in there. Returns it with its width and its depth
    x, z, w, d = mid(s); return at(x, s['y0'] if y is None else y, z, WAYA[way]), w if way in 'sn' else d, d if way in 'sn' else w
def turned_(s): return at(s['x'], s['y0'], s['z'], s['a']), s['lx1'] - s['lx0'], s['lz1'] - s['lz0'] # a box that stands at an angle
def long_(s): return 's' if s['x1'] - s['x0'] >= s['z1'] - s['z0'] else 'e' # its long side becomes the front
def hs(*a): r = math.sin(sum(v*k for v, k in zip(a, (12.9898, 78.233, 37.719, 4.581))))*43758.5453; return r - math.floor(r) # a number from 0 to 1 that is always the same for the same place

# ---------------------------------------------------------------- boards on a plane: w = at, from e0 to e1 metres in front of it
def brd(w, at_, u0, u1, v0, v1, e0, e1, lay, t, sides='lrtb', d=5., g=0, up=None, front=True):
    if u1 - u0 < .004 or v1 - v0 < .004: return
    k = SIZE.get(lay, 1.); up = (v1 - v0) > (u1 - u0)*1.05 if up is None else up; S3 = lambda u, v, e: spot(w, at_, u, v, e)
    def face(p, a0, a1, b0, b1, along): # along: does the long way of the wood run with a?
        W_, H_ = a1 - a0, b1 - b0; uv = [(a0/k, b0/k), (a1/k, b0/k), (a1/k, b1/k), (a0/k, b1/k)]; quad(p, uv if along else [(b, a) for a, b in uv], [(0, 0), (W_, 0), (W_, H_), (0, H_)], chart(W_, H_, d, min(u1 - u0, v1 - v0)), t, L[lay], g)
    if front: face([S3(u0, v0, e1), S3(u1, v0, e1), S3(u1, v1, e1), S3(u0, v1, e1)], u0, u1, v0, v1, not up)
    if 'l' in sides: face([S3(u0, v0, e0), S3(u0, v0, e1), S3(u0, v1, e1), S3(u0, v1, e0)], e0, e1, v0, v1, not up)
    if 'r' in sides: face([S3(u1, v0, e1), S3(u1, v0, e0), S3(u1, v1, e0), S3(u1, v1, e1)], e0, e1, v0, v1, not up)
    if 't' in sides: face([S3(u0, v1, e1), S3(u1, v1, e1), S3(u1, v1, e0), S3(u0, v1, e0)], u0, u1, e0, e1, not up)
    if 'b' in sides: face([S3(u0, v0, e0), S3(u1, v0, e0), S3(u1, v0, e1), S3(u0, v0, e1)], u0, u1, e0, e1, not up)
def frame_(w, at_, u0, u1, v0, v1, b, e0, e1, lay, t, bottom=True, d=5., g=0): # four boards around an opening, b wide, outside of it
    brd(w, at_, u0 - b, u0, v0 - (b if bottom else 0), v1 + b, e0, e1, lay, t, 'lrt' + ('b' if bottom else ''), d, g); brd(w, at_, u1, u1 + b, v0 - (b if bottom else 0), v1 + b, e0, e1, lay, t, 'lrt' + ('b' if bottom else ''), d, g); brd(w, at_, u0, u1, v1, v1 + b, e0, e1, lay, t, 'tb', d, g)
    if bottom: brd(w, at_, u0, u1, v0 - b, v0, e0, e1, lay, t, 'tb', d, g)
def cellq(name): # where a picture is: layer and corners
    lay, u0, v0, u1, v1 = CELLS[name]; return lay, u0, v0, u1, v1
def art(w, at_, u0, u1, v0, v1, name, e=.01, g=255, t=(1., 1., 1.), d=5.): lay, a, b, c, f = CELLS[name]; rect(w, at_ + (e if w[0] == '+' else -e), u0, u1, v0, v1, lay, t, d, g, uv=[(a, b), (c, b), (c, f), (a, f)])
def quarter_(w, at_, u0, u1, v0, v1, lay, q, sw, sh, t=(1., 1., 1.), g=0, d=4., u00=None, flip_=False): # a quarter of a layer (0 1 above, 2 3 below), sw x sh metres big, again and again along u. flip_: every second one is turned over so that its edges meet
    ox, oy = .5*(q % 2), .5 if q < 2 else 0.; b = .5/512; u00 = u0 if u00 is None else u00; a = u0
    while a < u1 - .001:
        n = math.floor((a - u00)/sw + 1e-6); e = min(u1, u00 + (n + 1)*sw); c0 = v0
        while c0 < v1 - .001:
            m = math.floor((c0 - v0)/sh + 1e-6); c1 = min(v1, v0 + (m + 1)*sh); f0, f1 = (a - u00)/sw - n, (e - u00)/sw - n; h0, h1 = (c0 - v0)/sh - m, (c1 - v0)/sh - m
            if flip_ and n % 2: f0, f1 = 1 - f0, 1 - f1
            U_ = lambda f: ox + b + f*(.5 - 2*b); V_ = lambda h: oy + b + h*(.5 - 2*b); rect(w, at_, a, e, c0, c1, lay, t, d, g, uv=[(U_(f0), V_(h0)), (U_(f1), V_(h0)), (U_(f1), V_(h1)), (U_(f0), V_(h1))]); c0 = c1
        a = e
def net(p, q, nu, nv, t, lay='cut'): # four corners, filled with a lattice: girder 0, wire 1, rope 2, grating 3; nu x nv squares of it
    p = [np.array(e, float) for e in p]; ox, oy = .5*(q % 2), .5 if q < 2 else 0.; b = 1/512
    for i in range(nu):
        for j in range(nv):
            f = lambda a, c: tuple((p[0]*(1 - a) + p[1]*a)*(1 - c) + (p[3]*(1 - a) + p[2]*a)*c); c4 = [f(i/nu, j/nv), f((i + 1)/nu, j/nv), f((i + 1)/nu, (j + 1)/nv), f(i/nu, (j + 1)/nv)]; W_, H_ = math.dist(c4[0], c4[1]), math.dist(c4[0], c4[3]); quad(c4, [(ox + b, oy + b), (ox + .5 - b, oy + b), (ox + .5 - b, oy + .5 - b), (ox + b, oy + .5 - b)], [(0, 0), (W_, 0), (W_, H_), (0, H_)], chart(W_, H_, 2.), t, L[lay])
def pane(p, t=(.5, .6, .66)): # clear glass
    W_, H_ = math.dist(p[0], p[1]), math.dist(p[0], p[3]); quad([tuple(e) for e in p], [(0, 0), (W_, 0), (W_, H_), (0, H_)], [(0, 0), (W_, 0), (W_, H_), (0, H_)], chart(W_, H_, 1.), t, L['glass'])
def glow(x, y, z, w, h, d, c, g=255): block(x - w/2, x + w/2, y - h/2, y + h/2, z - d/2, z + d/2, 'plain', c, 4., '+x-x+z-z+y-y', g)
def bulb(x, y, z, r=.045, c=WARM, g=255): # eight faces are enough
    with size(.12):
        p = [(x + r, y, z), (x, y, z - r), (x - r, y, z), (x, y, z + r)]; ch = chart(r*3, r*3, 4.)
        for i in range(4): a, b = p[i], p[(i + 1) % 4]; tri([a, b, (x, y + r, z)], [(0, 0)]*3, [(0, 0)]*3, ch, c, L['plain'], g); tri([b, a, (x, y - r*1.2, z)], [(0, 0)]*3, [(0, 0)]*3, ch, c, L['plain'], g)
def oval(cx, cy_, rx, ry, n=16, a0=0., a1=2*PI): return [(cx + rx*math.cos(a0 + (a1 - a0)*i/n), cy_ + ry*math.sin(a0 + (a1 - a0)*i/n)) for i in range(n if a1 - a0 > 6.28 else n + 1)]
def rope(p, q, r=.02, sag=.0, t=(.62, .52, .38), n=5, lay='wicker'): pipe([(p[0] + (q[0] - p[0])*k, p[1] + (q[1] - p[1])*k - sag*4*k*(1 - k), p[2] + (q[2] - p[2])*k) for k in np.linspace(0, 1, n)], r, lay, t, 4, cap=False)
def wall_near(s, e=.35): # which side of a box has a wall right behind it?
    x, z, w, d = mid(s); y = s['y0'] + .5
    for way, p in (('n', (x, z - d/2 - e)), ('s', (x, z + d/2 + e)), ('w', (x - w/2 - e, z)), ('e', (x + w/2 + e, z))):
        if full(p[0], y, p[1], s): return way
    return None
BACKW = dict(n='s', s='n', w='e', e='w')

# ---------------------------------------------------------------- shelves, counters, kitchens
def shelf(s):
    way = s['shelf']; both = way == 'both'; A, w, d = fr(s, long_(s) if both else way); h = s['y1'] - s['y0']; book = s['m'] == 'books'; west = of(s) in ('creek',); c = s.get('c') or 0; c = 1 if c is True else c
    lay, t = ('grain', (.40, .26, .18) if of(s) == 'manor' else (.62, .44, .30)) if book or west else ('metal', (.88, .88, .86)); n = max(1, round((h - .1)/(.42 if not book else .40))); y0 = .1; gap = (h - y0 - .04)/n; tag = [RED, (.95, .78, .2), LEAF_, NAVY, (.9, .5, .2)][c % 5]
    with A:
        for x in np.linspace(-w/2, w/2, max(2, round(w/1.35) + 1)): X = cl(x, -w/2 + .02, w/2 - .02); bx(X, 0, 0, .04, h, d, lay, t, 0)
        bx(0, 0, 0, w - .02, y0, d - .06, lay, shade(t, .5 if not book else .8), 0)
        if both: bx(0, y0, 0, w - .02, h - y0 - .02, .05, lay, shade(t, .9), 0)
        else: bx(0, y0, -d/2 + .025, w - .02, h - y0 - .02, .04, lay, shade(t, .7), 0)
        for sd in ((1, -1) if both else (1,)):
            zf = d/2 if sd > 0 else -d/2; w_ = '+z' if sd > 0 else '-z'
            for i in range(n + 1):
                y = y0 + i*gap
                if i < n:
                    r = (i + 2*c + (sd < 0)) % 4; v0, v1 = 1 - (r + 1)*.25 + (8 if book else 6)/512, 1 - r*.25 - 2/512; per = (gap - .03)*512/118; q = c*.37 + (.5 if sd < 0 else 0) + s['x0']*.31; rect(w_, zf - sd*.07, -w/2 + .03, w/2 - .03, y + .02, y + gap, 'books' if book else 'goods', (1., 1., 1.), 5., uv=[(q - w/2/per, v0), (q + w/2/per, v0), (q + w/2/per, v1), (q - w/2/per, v1)])
                brd(w_, zf - sd*.10, -w/2 + .03, w/2 - .03, y - .02, y + .02, 0, .095, lay, t, 'tb')
                if not book and not west and i < n: brd(w_, zf, -w/2 + .03, w/2 - .03, y - .025, y + .02, -.005, .012, 'plain', tag, '')
        if book or west: bx(0, h - .05, 0, w + .06, .09, d + .06, lay, shade(t, 1.1), .02)
        elif both: brd('+z', d/2 - .12, -w/2, w/2, h - .02, h + .26, 0, .04, 'plain', tag, 'lrtb'); brd('-z', -d/2 + .12, -w/2, w/2, h - .02, h + .26, 0, .04, 'plain', tag, 'lrtb')
def counter(s):
    k = s['counter']; A, w, d = fr(s, long_(s)); h = s['y1'] - s['y0']
    if s['y0'] > .5: # only a board: the hatch of the kiosk
        with A: bx(0, 0, 0, w, h + .014, d + .1, 'grain', (.70, .50, .34), .03, under=True)
        return
    with A:
        if k == 2: # the diner: chrome and red
            bx(0, 0, 0, w, .14, d - .16, 'plain', (.16, .16, .18), 0); bx(0, .14, 0, w, h - .22, d - .06, 'ribs', (.92, .95, .97), 0); bx(0, .46, 0, w + .01, .12, d - .04, 'plain', RED, 0); bx(0, h - .08, 0, w + .08, .08, d + .1, 'metal', (.92, .94, .95), .03); bx(0, h - .002, 0, w + .02, .012, d + .04, 'plain', (.93, .30, .27), 0)
        elif k == 3: # the canteen: steel, a rail for the trays, a hood of glass with lamps
            bx(0, 0, 0, w, .12, d - .2, 'plain', (.14, .14, .15), 0); bx(0, .12, 0, w, h - .12, d - .06, 'panel', (.84, .87, .88), 0); bx(0, h - .04, 0, w + .02, .05, d, 'metal', (.86, .88, .89), .015)
            for i in range(3): pipe([(-w/2, h - .22, d/2 + .06 + i*.09), (w/2, h - .22, d/2 + .06 + i*.09)], .016, 'metal', STEEL, 5)
            for i in range(7): x = -w/2 + .8 + i*(w - 1.6)/6; bx(x, h + .005, .28, 1.24, .02, .5, 'metal', (.36, .37, .39), 0); bx(x, h + .012, .28, 1.12, .02, .40, 'plain', [(.80, .42, .20), (.42, .60, .24), (.88, .74, .36), (.60, .26, .18), (.92, .86, .70), (.74, .30, .22), (.36, .50, .22)][i], .008)
            for x in np.linspace(-w/2 + .1, w/2 - .1, 6): pipe([(x, h, .56), (x, h + .5, .62), (x, h + .56, .1)], .014, 'metal', STEEL, 5)
            bx(0, h + .55, .32, w - .1, .05, .62, 'metal', (.8, .82, .84), .02); glow(0, h + .54, .32, w - .4, .02, .10, (1., .84, .58)); pane([(-w/2 + .1, h + .16, .64), (w/2 - .1, h + .16, .64), (w/2 - .1, h + .52, .63), (-w/2 + .1, h + .52, .63)])
        else: # a bar of wood
            t = {'wood.dark': (.42, .27, .19), 'wood.brown': (.62, .43, .29)}.get(s['m'], (.5, .33, .22)); bx(0, 0, 0, w - .06, .12, d - .1, 'grain', shade(t, .6), 0); bx(0, .12, 0, w - .02, h - .2, d - .08, 'grain', shade(t, .85), 0, rot=1); bx(0, h - .08, 0, w + .08, .08, d + .10, 'grain', shade(t, 1.15), .025); bx(0, h - .16, 0, w + .03, .06, d + .02, 'grain', shade(t, 1.05), .015); n = max(1, round(w/.95))
            for sd, w_ in ((1, '+z'), (-1, '-z')):
                for i in range(n): a = -w/2 + .08 + i*(w - .1)/n; frame_(w_, sd*(d/2 - .04), a + .09, a + (w - .1)/n - .09, .27, h - .30, .045, 0, .02, 'grain', shade(t, 1.1))
            if of(s) in ('creek', 'ship', 'diner'): pipe([(-w/2 + .06, .2, d/2 + .10), (w/2 - .06, .2, d/2 + .10)], .022, 'metal', BRASS, 6)
def kitchen(s):
    way = s['kitchen']; both = way == 'both'; A, w, d = fr(s, 's' if both else way); h = .92; t = (.40, .64, .60) if of(s) == 'tv' else (.90, .87, .79); n = max(2, round(w/.62)); g = w/n
    with A:
        bx(0, 0, 0, w - .06, .1, d - .12, 'plain', (.13, .13, .14), 0); bx(0, .1, 0, w, h - .14, d - .04, 'plain', t, 0); bx(0, h - .04, 0, w + .04, .05, d + .04, 'marble' if of(s) == 'tv' else 'grain', (.96, .95, .92) if of(s) == 'tv' else (.70, .48, .30), .012)
        for sd, w_ in (((1, '+z'), (-1, '-z')) if both else ((1, '+z'),)):
            for i in range(n):
                a = -w/2 + i*g; dr = (i + (sd < 0)) % 3 == 0
                for y0, y1 in (((.13, .36), (.38, .61), (.63, .85)) if dr else ((.13, .85),)): brd(w_, sd*(d/2 - .02), a + .015, a + g - .015, y0, y1, 0, .022, 'plain', shade(t, 1.06), 'lrtb'); u = a + g/2 if dr else a + (.09 if i % 2 else g - .09); brd(w_, sd*(d/2 - .02), u - (.07 if dr else .012), u + (.07 if dr else .012), (y0 + y1)/2 - (.012 if dr else .07), (y0 + y1)/2 + (.012 if dr else .07), .022, .045, 'metal', BRASS, 'tb')
def vanity(s): # a table with mirrors and bulbs all around them
    A, w, d = fr(s, s['vanity']); h = .82; n = max(1, round(w/1.5)); g = w/n
    with A:
        bx(0, h - .06, 0, w, .06, d, 'grain', (.95, .93, .90), .015); [bx(x, 0, 0, .05, h - .06, d - .06, 'plain', (.92, .90, .87), 0) for x in np.linspace(-w/2 + .03, w/2 - .03, n + 1)]; [bx(-w/2 + g*(i + .5), h - .22, .02, g - .1, .16, d - .08, 'plain', (.88, .86, .84), 0) for i in range(n)]
        for i in range(n):
            x = -w/2 + g*(i + .5); z = -d/2 - .06; brd('+z', z, x - g/2 + .08, x + g/2 - .08, h + .04, h + 1.18, 0, .05, 'grain', (.94, .92, .88)); c = chart(g, 1.1, 5.); rect('+z', z + .053, x - g/2 + .20, x + g/2 - .20, h + .14, h + 1.08, 'plain', (.40, .46, .50), 5., 24)
            for a in np.linspace(h + .16, h + 1.06, 5): bulb(x - g/2 + .14, a, z + .08, .042); bulb(x + g/2 - .14, a, z + .08, .042)
            for a in np.linspace(x - g/2 + .3, x + g/2 - .3, 4): bulb(a, h + 1.13, z + .08, .042)
def fire(s): # a fireplace, its fire is on
    A, w, d = fr(s, s['fire']); t = (.78, .75, .70)
    with A:
        bx(-w/2 + .24, 0, 0, .48, 1.22, d, 'marble', t, .03); bx(w/2 - .24, 0, 0, .48, 1.22, d, 'marble', t, .03); bx(0, .98, 0, w - .9, .24, d, 'marble', t, 0); bx(0, 1.22, .03, w + .24, .12, d + .14, 'marble', shade(t, 1.08), .04); bx(0, 1.34, -d/2 + .16, w - .1, 2.4, .3, 'plain', (.58, .36, .30), 0); brd('+z', -d/2 + .31, -.72, .72, 1.72, 2.9, 0, .06, 'grain', (.86, .66, .32)); art('+z', -d/2 + .31, -.62, .62, 1.82, 2.8, 'pain1', .065, 0)
        rect('+z', -d/2 + .05, -w/2 + .48, w/2 - .48, 0, .98, 'brick', (.30, .24, .22)); bx(0, 0, d/2 + .16, w + .1, .05, .5, 'stone', (.42, .40, .40), .01); fs = np.random.default_rng(5)
        for i in range(5): a = -.42 + i*.2; pipe([(a - .2, .16 + .05*(i % 2), -.12 + .06*i % .2), (a + .26, .14 + .07*((i + 1) % 2), .02)], .055, 'bark', (.34, .22, .16), 6)
        for i in range(16): bulb(-.5 + fs.random(), .08 + .06*fs.random(), -.2 + .3*fs.random(), .05, (1., .42 + .2*fs.random(), .12))
def fridge(s): # glass doors with light behind them
    A, w, d = fr(s, s['fridge']); h = s['y1'] - s['y0']; n = round(w/.8); g = w/n
    with A:
        bx(0, .3, -.1, w - .01, h - .6, d - .2, 'plain', (.90, .92, .93), 0); bx(0, h - .3, 0, w, .3, d, 'plain', (.20, .34, .60), 0, under=True); bx(0, 0, 0, w, .3, d, 'metal', (.4, .42, .45), 0)
        for i in range(n):
            x = -w/2 + g*(i + .5); r = (i*3) % 4
            for j in range(4): y = .34 + j*.41; v0, v1 = 1 - ((r + j) % 4 + 1)*.25 + 6/512, 1 - ((r + j) % 4)*.25 - 2/512; q = i*.21; rect('+z', d/2 - .16, x - g/2, x + g/2, y, y + .40, 'goods', (1., 1., 1.), 5., 105, uv=[(q, v0), (q + g/1.7, v0), (q + g/1.7, v1), (q, v1)])
            frame_('+z', d/2 - .03, x - g/2 + .045, x + g/2 - .045, .34, h - .34, .045, 0, .03, 'metal', (.80, .82, .84)); brd('+z', d/2, x + g/2 - .13, x + g/2 - .10, .8, 1.5, 0, .04, 'metal', (.3, .3, .32)); pane([(x - g/2 + .04, .34, d/2 - .02), (x + g/2 - .04, .34, d/2 - .02), (x + g/2 - .04, h - .34, d/2 - .02), (x - g/2 + .04, h - .34, d/2 - .02)], (.6, .76, .86))
def deli(s): # the counter for cheese and cakes
    A, w, d = fr(s, 's'); n = 10
    with A:
        bx(0, 0, -.02, w, .55, d - .1, 'panel', (.92, .93, .92), 0); bx(0, .12, d/2 - .06, w, .14, .03, 'plain', RED, 0); bx(0, .55, 0, w, .05, d - .04, 'metal', (.86, .88, .89), 0); bx(0, 1.14, -.12, w, .06, d - .28, 'metal', (.9, .92, .92), .02); [bx(x, .6, 0, .04, .56, d - .1, 'metal', STEEL, 0) for x in np.linspace(-w/2 + .02, w/2 - .02, 5)]; pane([(-w/2, .6, d/2 - .03), (w/2, .6, d/2 - .03), (w/2, 1.14, d/2 - .28), (-w/2, 1.14, d/2 - .28)]); glow(0, 1.12, d/2 - .32, w - .1, .02, .05, (1., .92, .78)); r = np.random.default_rng(9)
        for i in range(22):
            x = -w/2 + .3 + i*(w - .6)/21; c = [(.95, .80, .36), (.86, .46, .36), (.93, .88, .76), (.66, .30, .20), (.96, .70, .72), (.54, .70, .36)][r.integers(6)]; k = r.integers(3)
            if k == 0: cy(x, .6, .05, .16, .10 + .06*r.random(), 'plain', c, 9, .02)
            elif k == 1: bx(x, .6, .05, .34, .09, .3, 'plain', c, .03)
            else: [ball(x + a, .65, .05 + b, .062, None, None, 'plain', c, 6, 4) for a in (-.1, .06) for b in (-.09, .09)]
def till(s):
    A, w, d = fr(s, long_(s))
    with A:
        bx(0, 0, 0, w, .84, d - .04, 'panel', (.86, .30, .26), 0); bx(0, 0, 0, w + .01, .12, d - .02, 'plain', (.14, .14, .15), 0); bx(0, .84, 0, w, .05, d, 'metal', (.8, .82, .84), .015); bx(-.35, .885, .05, w*.62, .012, d*.62, 'plain', (.10, .10, .11), 0); bx(w/2 - .42, .88, -.12, .42, .3, .36, 'plain', (.18, .19, .21), .03); brd('+z', .06, w/2 - .58, w/2 - .28, .98, 1.14, 0, .01, 'plain', (.4, .9, .7), '', g=170); pipe([(-w/2 + .2, .88, -d/2 + .08), (-w/2 + .2, 2.1, -d/2 + .08)], .018, 'metal', STEEL, 5); bx(-w/2 + .2, 2.1, -d/2 + .08, .34, .34, .08, 'plain', (.98, .84, .3), .03, g=180)
def stand(s): # fruit in slanted boxes
    A, w, d = fr(s, 's'); r = np.random.default_rng(int(abs(s['x0']*13 + s['z0']*7))); C = [(.86, .20, .16), (.96, .62, .16), (.60, .76, .24), (.96, .82, .24), (.46, .20, .40), (.30, .54, .24), (.86, .36, .30)]
    with A:
        [bx(x, 0, z, .07, .62, .07, 'grain', (.36, .56, .38), 0) for x in (-w/2 + .05, w/2 - .05) for z in (-d/2 + .05, d/2 - .05)]; bx(0, .30, 0, w - .06, .05, d - .08, 'grain', (.42, .62, .42), 0); bx(0, .5, 0, w, .12, d, 'grain', (.36, .56, .38), .015); n = max(2, round(w/.62)); g = w/n
        for i in range(n):
            for j in range(2):
                x, z = -w/2 + g*(i + .5), (-.25 + .5*j)*d*.96; c = C[r.integers(7)]; bx(x, .60, z, g - .05, .10, d*.46, 'grain', (.82, .64, .42), 0); q = .062 + .02*r.random()
                with size(.1): [ball(x + (a - 1.5)*q*2, .70 + .03*((a + b) % 2), z + (b - 1)*q*2, q, None, None, 'plain', shade(c, .85 + .3*r.random()), 6, 4, -.3) for a in range(4) for b in range(3)]
                bx(x, .66, z, g - .1, .055, d*.42, 'plain', shade(c, .55), 0)
        bx(0, .62, -d/2 - .02, w, .5, .04, 'grain', (.42, .62, .42), 0); art('+z', -d/2 + .002, -w/2 + .1, w/2 - .1, .92, 1.10, 'fresh', .001, 60)
def bench(s): # a table of steel to work on
    A, w, d = fr(s, long_(s)); h = s['y1'] - s['y0']; shop = of(s) == 'work'
    with A:
        bx(0, h - .06, 0, w, .06, d, 'metal', (.60, .62, .64) if shop else (.86, .88, .89), .015); [bx(x, 0, z, .06, h - .06, .06, 'metal', STEEL, 0) for x in (-w/2 + .06, w/2 - .06) for z in (-d/2 + .06, d/2 - .06)]; bx(0, .22, 0, w - .1, .04, d - .1, 'metal', (.7, .72, .74), 0)
        if shop: # a vice, a drill, a grid on the wall
            bx(-w/2 + .5, h, d/2 - .2, .2, .16, .34, 'metal', (.20, .36, .48), .03); pipe([(-w/2 + .5, h + .1, d/2 - .1), (-w/2 + .5, h + .1, d/2 + .22)], .02, 'metal', STEEL, 6); bx(w/2 - .5, h, -.2, .36, .06, .5, 'metal', (.3, .32, .34), .02); cy(w/2 - .5, h, -.36, .04, 1., 'metal', STEEL, 8); bx(w/2 - .5, h + .72, -.24, .26, .3, .46, 'metal', (.24, .46, .36), .05); cy(w/2 - .5, h + .42, -.06, .025, .3, 'metal', STEEL, 6)
        else: bx(-.6, .28, 0, .5, .24, .4, 'metal', (.8, .82, .84), .03); bx(.3, .28, .02, .7, .16, .42, 'metal', (.72, .74, .76), .03)
def paintbench(s):
    A, w, d = fr(s, long_(s)); h = .8; r = np.random.default_rng(int(abs(s['z0']*31)))
    with A:
        bx(0, h - .05, 0, w, .05, d, 'ply', (.96, .94, .9), 0); [bx(x, 0, z, .08, h - .05, .08, 'grain', PINE, 0) for x in (-w/2 + .1, w/2 - .1) for z in (-d/2 + .1, d/2 - .1)]; bx(0, .2, 0, w - .2, .03, d - .1, 'ply', (.9, .88, .84), 0)
        for i in range(26): x, z = (r.random() - .5)*(w - .1), (r.random() - .5)*(d - .08); c = [(.85, .28, .22), (.20, .44, .72), (.94, .74, .22), (.24, .56, .40), (.94, .92, .88), (.36, .24, .5)][r.integers(6)]; q = .03 + .07*r.random()**2; disc(x, h + .002 + i*.0003, z, q, 'plain', c, 7)
        for i in range(6): x = -w/2 + .3 + i*.32; cy(x, .23, .1*(-1)**i, .085, .2, 'metal', [(.8, .3, .24), (.3, .5, .74), (.9, .74, .3), (.34, .6, .44), (.9, .9, .88), (.5, .36, .62)][i], 9)
def judges(s): # the table of the jury
    A, w, d = fr(s, 'n')
    with A:
        bx(0, 0, 0, w, .7, d - .16, 'plain', (.74, .14, .18), 0); bx(0, .7, 0, w + .06, .08, d + .04, 'plain', (.95, .94, .92), .02); [star(x, .36, d/2 - .075, .2, (.98, .80, .30), 120) for x in np.linspace(-w/2 + 1.2, w/2 - 1.2, 3)]; brd('+z', d/2 - .08, -w/2 + .05, w/2 - .05, .04, .07, 0, .01, 'plain', (1., .72, .4), '', g=255)
def star(x, y, z, r, c, g=0): gon([(x + (r if i % 2 == 0 else r*.42)*math.cos(PI/2 + i*PI/5), y + (r if i % 2 == 0 else r*.42)*math.sin(PI/2 + i*PI/5)) for i in range(10)], z, z + .02, 'plain', c, back=False, g=g)
def news(s): # the desk of the news, bent around whoever reads them
    A, w, d = fr(s, 'n'); h = s['y1'] - s['y0']; n = 9
    with A:
        def zz(x): return d/2 - .34*(2*x/w)**2
        for i in range(n):
            a, b = -w/2 + i*w/n, -w/2 + (i + 1)*w/n
            for y0, y1, e, c, g in ((0, .1, -.06, (.10, .11, .14), 0), (.1, .16, .0, (.45, .85, 1.), 255), (.16, h - .14, 0., (.16, .24, .42), 0), (h - .14, h - .1, .01, (.45, .85, 1.), 255)): flat([(a, y0, zz(a) + e), (b, y0, zz(b) + e), (b, y1, zz(b) + e), (a, y1, zz(a) + e)], 'panel' if not g and y0 > .1 else 'plain', c, 5., g=g)
            flat([(a, h - .1, zz(a) + .05), (b, h - .1, zz(b) + .05), (b, h, zz(b) + .05), (a, h, zz(a) + .05)], 'plain', (.92, .94, .95)); flat([(a, h, zz(a) + .05), (b, h, zz(b) + .05), (b, h, -d/2), (a, h, -d/2)], 'plain', (.90, .92, .94))
        for x in (-w/2, w/2): bx(x*.985, 0, -d/2 + .3, .04, h, .62, 'panel', (.2, .28, .46), 0)
        art('+z', d/2, -.85, .85, .30, .72, 'njc', .012, 200)
def diningtable(s):
    A, w, d = fr(s, 's'); h = .78; t = (.44, .27, .18)
    with A:
        bx(0, h - .06, 0, w, .06, d, 'grain', t, .02); bx(0, h - .16, 0, w - .3, .10, d - .26, 'grain', shade(t, .8), 0)
        for x in (-w/2 + .9, w/2 - .9): turn([(.09, .1), (.14, .24), (.07, .34), (.11, .5), (.10, h - .14)], 'grain', shade(t, .9), 10, x=x); [bar((x, .16, 0), (x + a*.0, .04, b*.42), .08, 'grain', shade(t, .8)) for a, b in ((0, 1), (0, -1))]; [bar((x, .16, 0), (x + a*.42, .04, 0), .08, 'grain', shade(t, .8)) for a in (1, -1)]
        bx(0, h, 0, w*.86, .006, .42, 'fabric', (.60, .14, .20), 0)
def bed(s):
    way = wall_near(s) or 'n'; A, w, d = fr(s, BACKW[way]); t = dict(wine=(.50, .14, .22), blue=(.24, .36, .60), green=(.26, .46, .36), rust=(.72, .38, .22), sand=(.82, .72, .56), white=(.80, .84, .88)).get(s['m'].split('.')[1], (.8, .8, .8)); hotel = of(s) == 'cinema'; wd = (.42, .27, .18) if not hotel else (.62, .46, .34)
    with A:
        bx(0, .08, 0, w, .2, d, 'grain', wd, .02); [bx(x, 0, z, .09, .1, .09, 'grain', shade(wd, .8), 0) for x in (-w/2 + .06, w/2 - .06) for z in (-d/2 + .06, d/2 - .06)]; bx(0, .28, .02, w - .06, .24, d - .08, 'fabric', (.94, .93, .90), .08, 2); bx(0, .40, .26, w + .01, .17, d - .52, 'fabric', t, .07, 2, puff=.02); bx(0, .555, -d/2 + .78, w - .02, .03, .26, 'fabric', (.95, .94, .91), .012); [bx(x, .50, -d/2 + .36, w*.4, .15, .42, 'fabric', (.96, .95, .93), .07, 2, puff=.03) for x in ((-w*.23, w*.23) if w > 1.6 else (0,))]
        bx(0, 0, -d/2 + .03, w + .06, 1.16, .08, 'grain', wd, .03); [bx(x, .62, -d/2 + .08, w*.40, .40, .04, 'leather' if hotel else 'grain', (.70, .30, .26) if hotel else shade(wd, 1.2), .02) for x in (-w*.24, w*.24)]
        if not hotel: bx(0, 0, d/2 - .02, w + .04, .66, .07, 'grain', wd, .03)
def bath(s):
    A, w, d = fr(s, long_(s))
    with A:
        r = [(1., .10, .16), (1.02, .22, .30), (1.05, .44, .50), (1.08, .60, .62)]
        def sh(k, y, inn=False): return [(math.copysign(abs(math.cos(a))**.7, math.cos(a))*(w/2)*k, y, math.copysign(abs(math.sin(a))**.7, math.sin(a))*(d/2)*k) for a in np.linspace(0, 2*PI, 21)[:-1]]
        rings = [sh(.70, .10), sh(.86, .22), sh(.95, .46), sh(1., .60), sh(.97, .63), sh(.90, .60), sh(.84, .36), sh(.70, .20)]
        for A_, B_ in zip(rings, rings[1:]):
            for i in range(20): j = (i + 1) % 20; flat([A_[j], A_[i], B_[i], B_[j]], 'plain', (.95, .95, .94))
        flat(sh(.70, .20)[::-1], 'plain', (.95, .95, .94)); flat([(x, .46, z) for x, _, z in sh(.88, 0)][::-1], 'plain', (.62, .84, .88)); [ball(x*w*.36, .07, z*d*.28, .07, .08, .07, 'metal', BRASS, 7, 5) for x in (-1, 1) for z in (-1, 1)]; pipe([(-w/2 + .02, .62, 0), (-w/2 + .02, .84, 0), (-w/2 + .2, .84, 0), (-w/2 + .22, .76, 0)], .02, 'metal', BRASS, 6)
def booth(s): # half of a table for four in the diner
    if s['booth'] == 'guard': return
    A, w, d = fr(s, 'e' if s['booth'] == -1 else 'w'); red, cr = (.80, .16, .15), (.95, .90, .80)
    with A:
        bx(0, 0, .02, w, .14, d - .1, 'plain', (.12, .12, .13), 0); bx(0, .14, .06, w, .22, d - .02, 'leather', red, .02); bx(0, .36, .10, w, .12, d, 'leather', shade(red, 1.1), .05, 2, puff=.02); bx(0, .14, -d/2 + .09, w, .96, .17, 'leather', shade(red, .92), .05); n = 6
        for i in range(n): x = -w/2 + w*(i + .5)/n; bx(x, .50, -d/2 + .16, w/n - .01, .52, .10, 'leather', cr if i % 2 else red, .04)
        pipe([(-w/2, 1.1, -d/2 + .09), (w/2, 1.1, -d/2 + .09)], .03, 'metal', (.92, .94, .95), 6)

# ---------------------------------------------------------------- Dusty Creek
def bars(s): # of a cell, or of the gate
    A, w, d = fr(s, long_(s)); h = s['y1'] - s['y0']; big = h > 4; n = max(2, round(w/(.14 if not big else .22)))
    with A:
        [bx(0, y, 0, w, .06 if not big else .12, .05 if not big else .1, 'metal', (.24, .25, .27), 0) for y in ((.1, h*.5, h - .1) if not big else (.12, 2.2, h - .24))]
        for i in range(n + 1): pipe([(-w/2 + .02 + (w - .04)*i/n, 0, 0), (-w/2 + .02 + (w - .04)*i/n, h, 0)], .014 if not big else .024, 'metal', (.30, .31, .33), 4, cap=False)
        if big: [cy(x, h, 0, .05, .12, 'metal', BRASS, 6, r2=.004, top=False) for x in np.linspace(-w/2 + .02, w/2 - .02, n + 1)]
def fence(s):
    A, w, d = fr(s, long_(s)); y0 = s['y0']; h = s['y1']; n = max(1, round(w/1.7)); t = (.62, .47, .34)
    with A:
        with at(0, -y0, 0):
            for i in range(n + 1): X = -w/2 + .06 + (w - .12)*i/n; bx(X, 0, 0, .13, h + .08 + .05*hs(X, s['x0']), .13, 'grain', shade(t, .85 + .3*hs(X)), .02)
            for y in ((y0 + .08, h - .16) if h - y0 > .7 else (h - .22,)): bx(0, y, 0, w, .13, .05, 'grain', shade(t, .95 + .1*hs(y)), .012)
def gable(s): pass
def forge(s):
    A, w, d = fr(s, 's'); h = s['y1'] - s['y0']; r = np.random.default_rng(4)
    with A:
        bx(0, 0, 0, w, h, d, 'stone', (.52, .50, .50), .03); bx(0, h, -.1, w*.62, .10, d*.5, 'plain', (.10, .09, .09), .02); fs = [bulb((r.random() - .5)*w*.5, h + .10 + .05*r.random(), -.1 + (r.random() - .5)*d*.38, .07, (1., .36 + .24*r.random(), .10)) for _ in range(26)]
        for sx in (-1, 1): bx(sx*(w/2 - .12), h, -d/2 + .2, .16, 1.0, .16, 'metal', (.26, .27, .29), 0)
        frus(-w/2, w/2, -d/2, d/2*.6, h + .9, -.34, .34, -d/2 + .1, -d/2 + .72, h + 1.8, 'metal', (.30, .31, .33)); bx(0, h + 1.78, -d/2 + .41, .6, 2.2, .56, 'metal', (.27, .28, .30), 0)
def tank(s): # the water tower of the railway
    x, z, r, y0, y1 = s['x'], s['z'], s['r'], s['y0'], s['y1']
    with at(x, y0, z):
        cy(0, -.14, 0, r + .16, .16, 'plank', (.60, .46, .34), 18, 0, under=True); h = y1 - y0; lathe(0, 0, [(r*.96, 0), (r, .3), (r*.97, h)], 'plank', (.70, .52, .38), 20, wrap=6); [lathe(0, 0, [(r*1.0, y - .04), (r*1.012, y - .04), (r*1.012, y + .04), (r*1.0, y + .04)], 'metal', (.32, .30, .29), 20) for y in (.35, h*.5, h - .3)]
        lathe(0, 0, [(r*1.14, h - .06), (0.001, h + 1.2)], 'plank', (.44, .36, .30), 16, wrap=5); lathe(0, 0, [(.001, h - .04), (r*1.14, h - .06)], 'plank', (.34, .28, .24), 16, wrap=5); ball(0, h + 1.24, 0, .1, None, None, 'metal', BRASS, 8, 5)
        pipe([(0, .2, r), (0, -.2, r + .5), (0, -.9, r + .72)], .11, 'metal', (.34, .33, .33), 7); [pipe([(a, -3.4, r - .3), (a, h - .1, r + .06)], .025, 'grain', WOOD, 4, cap=False) for a in (-1.3, -.92)]; [bar((-1.3, y, r - .3 + (y + 3.4)/(h + 3.3)*.36), (-.92, y, r - .3 + (y + 3.4)/(h + 3.3)*.36), .03) for y in np.arange(-3.1, h, .42)]
        for a, b in ((1, 1), (1, -1), (-1, 1), (-1, -1)): bar((a*1.4, -4.4, b*1.4), (a*1.4, -.3, -b*1.4), .07, 'grain', WOOD); bar((a*1.4, -4.4, b*1.4), (-a*1.4, -.3, b*1.4), .07, 'grain', WOOD)
def d_wagon(d): # a covered wagon. Its front looks along a
    w, l = 1.8, 3.6; t = (.60, .42, .28)
    with at(d['x'], d['y'], d['z'], d['a']):
        bx(0, .62, 0, w - .5, .10, l, 'grain', shade(t, .7), 0); bx(0, .72, 0, w - .3, .06, l, 'plank', t, 0); [bx(sx*(w/2 - .2), .74, 0, .06, .62, l, 'plank', (.40, .56, .52), 0) for sx in (-1, 1)]; [bx(0, .74, sz*(l/2 - .03), w - .4, .5, .06, 'plank', (.40, .56, .52), 0) for sz in (-1, 1)]
        for z, r in ((-l/2 + .62, .62), (l/2 - .5, .52)):
            for sx in (-1, 1): cart(sx*(w/2 + .02), r, z, r)
        n = 9; cs = [(z, .06*math.sin(i*2.1)) for i, z in enumerate(np.linspace(-l/2 - .12, l/2 + .12, n))]; arc = lambda q: [(math.cos(a)*(w/2 - .12 + q), 1.30 + math.sin(a)*(1.30 + q)) for a in np.linspace(0, PI, 11)]
        ch = chart(3.8, l, 5.)
        for (z0, q0), (z1, q1) in zip(cs, cs[1:]):
            A_, B_ = arc(q0), arc(q1)
            for i in range(10): quad([(*A_[i], z0), (*A_[i + 1], z0), (*B_[i + 1], z1), (*B_[i], z1)][::-1], [(z1/.8, i*.4), (z1/.8, i*.4 + .4), (z0/.8, i*.4 + .4), (z0/.8, i*.4)], [(i*.38, z1 + l/2), (i*.38 + .38, z1 + l/2), (i*.38 + .38, z0 + l/2), (i*.38, z0 + l/2)], ch, (.93, .87, .74), L['fabric'])
        bar((0, .62, l/2), (0, .5, l/2 + 1.5), .07, 'grain', shade(t, .8)); bar((-.3, .48, l/2 + 1.4), (.3, .48, l/2 + 1.4), .06, 'grain', shade(t, .8))
def cart(x, y, z, r, n=10, t=(.56, .38, .25)): # a wheel with spokes
    with at(x, y, z, PI/2):
        pipe([(math.cos(a)*(r - .04), math.sin(a)*(r - .04), 0) for a in np.linspace(0, 2*PI, 17)[:-1]], .045, 'grain', t, 4, close=True, spin=PI/4); cy_ = [bar((0, 0, 0), (math.cos(a)*(r - .06), math.sin(a)*(r - .06), 0), .035, 'grain', shade(t, 1.1)) for a in np.linspace(0, 2*PI, n + 1)[:-1]]; knob(0, 0, -.09, .09, .18, 'grain', shade(t, .8), 8)

# ---------------------------------------------------------------- the giant's study
def edge(s): # the top of the desk
    A, w, d = fr(s, 's'); h = s['y1'] - s['y0']; t = (.56, .37, .25)
    with A:
        for u0, u1 in split(-w/2, w/2, 7.): rect('+y', h, u0, u1, -d/2, d/2, 'grain', t, 6., size=4.)
        rect('-y', 0, -w/2, w/2, -d/2, d/2, 'grain', shade(t, .7), 2., size=4.)
        for w_, a, u in (('+z', d/2, w/2), ('-z', -d/2, w/2), ('+x', w/2, d/2), ('-x', -w/2, d/2)):
            for u0, u1 in split(-u, u, 7.): rect(w_, a, u0, u1, 0, h, 'grain', shade(t, 1.08), 5., size=3.)
            brd(w_, a, -u, u, h*.30, h*.52, 0, .05, 'grain', shade(t, .9)); brd(w_, a, -u, u, h*.86, h*1.0, 0, .035, 'grain', shade(t, 1.15), 'b')
def tray(s):
    A, w, d = fr(s, 's'); t = (.84, .68, .47)
    with A: bx(0, 0, -.1, w - .02, .1, d - .2, 'grain', t, 0); bx(0, 0, d/2 - .1, w + .1, .42, .2, 'grain', (.56, .37, .25), .05); [bx(sx*(w/2 - .08), 0, -.1, .16, .34, d - .2, 'grain', t, .03) for sx in (-1, 1)]; ball(0, .26, d/2 + .22, .2, None, None, 'metal', BRASS, 12, 8)
def bigbook(s):
    A, w, d = fr(s, 's'); h = s['y1'] - s['y0']; t = {'red': (.62, .16, .16), 'navy': (.16, .23, .42), 'green': (.17, .37, .28), 'mustard': (.80, .56, .20)}[s['m'].split('.')[1]]; i = s['bigbook']; c = min(.05, h*.12)
    with A:
        bx(0, 0, 0, w, c, d, 'leather', t, .015); bx(0, h - c, 0, w, c, d, 'leather', t, .015); bx(0, c, -.03, w - .16, h - 2*c, d - .14, 'plain', (.93, .89, .78), 0); [bx(0, c + (h - 2*c)*k, -.03, w - .15, .012, d - .13, 'plain', (.74, .69, .58), 0) for k in (.2, .4, .6, .8)]; bx(0, 0, d/2 - .06, w, h, .12, 'leather', shade(t, 1.08), .05); [bx(x, .012, d/2 - .05, .10, h, .134, 'plain', (.86, .68, .32), .03) for x in (-w*.36, w*.36)]
        if h > .4: a, b = 2.6*h, .37*h; art('+z', d/2, -a/2, a/2, h/2 - b/2, h/2 + b/2, 'spine%d' % (i % 4 + 1), .012, 0)
def ruler(s): # a slope of wood with marks: a bridge from the floor to the desk
    x0, x1, z0, z1 = s['x0'], s['x1'], s['z0'], s['z1']; ya, yb = s['ya'], s['yb']; y = lambda z: ya + (yb - ya)*(z - z0)/(z1 - z0); t = (.94, .78, .42); e = .16
    for a, b in split(z0, z1, 3.): flat([(x0, y(b), b), (x1, y(b), b), (x1, y(a), a), (x0, y(a), a)], 'grain', t, 6., uv=[(b/1.6, x0), (b/1.6, x1), (a/1.6, x1), (a/1.6, x0)]); flat([(x0, y(a) - e, a), (x1, y(a) - e, a), (x1, y(b) - e, b), (x0, y(b) - e, b)], 'grain', shade(t, .7), 3.); flat([(x0, y(a) - e, a), (x0, y(b) - e, b), (x0, y(b), b), (x0, y(a), a)], 'grain', shade(t, .9)); flat([(x1, y(b) - e, b), (x1, y(a) - e, a), (x1, y(a), a), (x1, y(b), b)], 'grain', shade(t, .9))
    n = int((z1 - z0)/.2)
    for i in range(1, n): z = z0 + (z1 - z0)*i/n; l = .62 if i % 10 == 0 else .42 if i % 5 == 0 else .24; flat([(x1 - l, y(z + .018) + .008, z + .018), (x1 - .02, y(z + .018) + .008, z + .018), (x1 - .02, y(z - .018) + .008, z - .018), (x1 - l, y(z - .018) + .008, z - .018)], 'plain', (.16, .12, .10), 4.)
def lampfoot(s):
    with at(s['x'], s['y0'], s['z']): r, h = s['r'], s['y1'] - s['y0']; t = (.16, .42, .34); turn([(r, 0), (r, h*.4), (r*.94, h*.7), (r*.6, h), (r*.2, h + .03)], 'metal', t, 24)
def d_desklamp(d):
    t = (.16, .42, .34)
    with at(d['x'], d['y'], d['z'], d['a']):
        pipe([(0, 0, 0), (0, 3.1, -.9)], .11, 'metal', STEEL, 8); pipe([(.3, .1, 0), (.3, 3.0, -.87)], .05, 'metal', STEEL, 5); ball(0, 3.1, -.9, .24, None, None, 'metal', t, 12, 8); pipe([(0, 3.1, -.9), (0, 5.3, 3.3)], .11, 'metal', STEEL, 8); pipe([(-.3, 3.2, -.8), (-.3, 5.2, 3.0)], .05, 'metal', STEEL, 5); pipe([(0, 5.3, 3.3), (0, 5.36, 3.7)], .16, 'metal', t, 8)
        with at(0, 4.95, 4.0, tilt=.12): turn([(1.45, -.55), (1.42, -.50), (.62, .34), (.4, .46), (.36, .82), (.22, .92)], 'metal', t, 24); lathe(0, 0, [(.60, .33), (1.42, -.55)], 'plain', (1., .95, .84), 24, g=150); ball(0, -.12, 0, .36, .44, .36, 'plain', (1., .92, .74), 12, 8, g=255)
def mug(s):
    x, z, r, h = s['x'], s['z'], s['r'], s['y1'] - s['y0']; t = (.94, .90, .80)
    with at(x, s['y0'], z):
        turn([(r*.86, 0), (r*.98, .12), (r, .4), (r, h - .06), (r*.985, h), (r*.93, h), (r*.92, h - .1), (r*.92, h - .5)], 'plain', t, 28, cap=False); disc(0, h - .5, 0, r*.92, 'plain', (.24, .14, .09), 24); [lathe(0, 0, [(r + .006, y), (r + .006, y + .22)], 'plain', c, 28) for y, c in ((.62, (.80, .30, .24)), (.96, (.16, .44, .44)))]; pipe([(-r*.95, h*.78, 0), (-r*1.42, h*.80, 0), (-r*1.6, h*.52, 0), (-r*1.4, h*.26, 0), (-r*.95, h*.24, 0)], .15, 'plain', t, 8)
def d_knob(d):
    with at(d['x'], d['y'], d['z'], d['a']): knob(0, 0, 0, .34, .06, 'metal', BRASS, 18); knob(0, 0, .05, .12, .14, 'metal', BRASS, 12); ball(0, 0, .30, .23, None, None, 'metal', BRASS, 14, 9)
def d_chess(d): # the board is on top of a box of wood
    x, y, z = d['x'], d['y'], d['z']; rect('+y', y + .002, x - 4., x + 4., -z - 4., -z + 4., 'check', (.20, .13, .10), 8., size=4., uv=[(0, 0), (2, 0), (2, 2), (0, 2)]); [rect('+y', y + .004, a, b, c, e, 'plain', (.86, .66, .34), 3.) for a, b, c, e in ((x - 4.06, x + 4.06, -z + 4., -z + 4.05), (x - 4.06, x + 4.06, -z - 4.05, -z - 4.), (x - 4.05, x - 4., -z - 4., -z + 4.), (x + 4., x + 4.05, -z - 4., -z + 4.))]
def toyblock(s):
    A, w, d = turned_(s); h = s['y1'] - s['y0']; t = {'red': (.82, .25, .20), 'teal': (.16, .54, .54), 'yellow': (.96, .76, .28), 'green': (.36, .60, .36), 'navy': (.20, .30, .52)}[s['m'].split('.')[1]]; i = int(hs(s['x'], s['z'])*8)
    with A:
        bx(0, 0, 0, w, h, d, 'grain', t, .12, 2, under=True)
        for w_, a in (('+z', d/2), ('-z', -d/2), ('+x', w/2), ('-x', -w/2)): frame_(w_, a, -w/2 + .34, w/2 - .34, .34, h - .34, .10, -.01, .03, 'grain', (.96, .90, .78)); lay, u0, v0, u1, v1 = CELLS['num%d' % ((i + ord(w_[0]) + ord(w_[1])) % 8 + 1)]; b = (u1 - u0)*.06; rect(w_, a + (.012 if w_[0] == '+' else -.012), -w/2 + .34, w/2 - .34, .34, h - .34, lay, (1, 1, 1), 5., 0, uv=[(u0 + b, v0 + b), (u1 - b, v0 + b), (u1 - b, v1 - b), (u0 + b, v1 - b)])
def tent(s): # one half of an open book that stands like a tent
    x0, x1, z0, z1 = s['x0'], s['x1'], s['z0'], s['z1']; ya, yb = s['ya'], s['yb']; t = (.17, .37, .28); lo, hi = ((x0, 0.), (x1, yb)) if yb > ya else ((x1, 0.), (x0, ya)); n = np.array([hi[1] - lo[1], -(hi[0] - lo[0])]); n = n/np.linalg.norm(n); n = -n if n[1] < 0 else n
    def slab_(a, b, z0, z1, lay, t, u=0.): # between a and b metres above the physical slope
        p = [(q[0] + n[0]*e, q[1] + n[1]*e + (0 if e >= 0 else 0)) for q, e in ((lo, a), (hi, a), (hi, b), (lo, b))]; p = [(e[0], max(.0, e[1])) for e in p]; p = p if hi[0] > lo[0] else [p[1], p[0], p[3], p[2]]; gon(p, z0, z1, lay, t)
    slab_(-.06, .0, z0, z1, 'leather', t); slab_(-.44, -.06, z0 + .12, z1 - .12, 'plain', (.93, .89, .78)); slab_(-.50, -.44, z0 + .02, z1 - .02, 'plain', (.86, .80, .66))
def d_pane(d): # a window as big as a house, with the city behind it
    x0, x1, y0, y1, z = d['x0'], d['x1'], d['y0'], d['y1'], d['z1']; t = (.95, .92, .86)
    quarter_('+z', z, x0, x1, y0, y1, 'sky', 3, (x1 - x0)/2, y1 - y0, (1, 1, 1), 150, flip_=True); frame_('+z', z, x0, x1, y0, y1, .34, -.05, .16, 'grain', t); [brd('+z', z, x - .07, x + .07, y0, y1, 0, .10, 'grain', t) for x in np.linspace(x0, x1, 5)[1:-1]]; [brd('+z', z, x0, x1, y - .06, y + .06, 0, .09, 'grain', t) for y in np.linspace(y0, y1, 4)[1:-1]]; bx((x0 + x1)/2, y0 - .56, z + .22, x1 - x0 + 1., .16, .5, 'grain', t, .04)
    pipe([(x0 - 1.5, y1 + .46, z + .36), (x1 + 1.5, y1 + .46, z + .36)], .07, 'metal', BRASS, 8)
    for a, b in ((x0 - 1.4, x0 + .5), (x1 - .5, x1 + 1.4)): curtain(a, b, .3, y1 + .42, z + .30, (.62, .18, .20), .13)
def curtain(x0, x1, y0, y1, z, t, amp=.06, per=.42, lay='fabric'): # cloth in folds, seen from +z
    n = max(4, int((x1 - x0)/per*4)); c = chart((x1 - x0)*1.4, y1 - y0, 4.); k = SIZE.get(lay, 1.); f = lambda i: (x0 + (x1 - x0)*i/n, z + amp*math.sin(i*PI/2 + .3*math.sin(i*1.7)))
    with size(min(1., per)):
        for i in range(n): (a, p), (b, q) = f(i), f(i + 1); s = [(i*1.4*(x1 - x0)/n, 0), ((i + 1)*1.4*(x1 - x0)/n, 0), ((i + 1)*1.4*(x1 - x0)/n, y1 - y0), (i*1.4*(x1 - x0)/n, y1 - y0)]; quad([(a, y0, p), (b, y0, q), (b, y1, q), (a, y1, p)], [(u/k, v/k) for u, v in s], s, c, t, L[lay])

# ---------------------------------------------------------------- the tiny city
def tower(s):
    A, w, d = fr(s, 's'); h = s['y1'] - s['y0']; q = s.get('tower') or 0; q = 0 if q is True else q; j = .86 + .2*hs(s['x0'], s['z0'])
    for w_, a, u0, u1 in (('+z', s['z1'], s['x0'], s['x1']), ('-z', s['z0'], -s['x1'], -s['x0']), ('+x', s['x1'], -s['z1'], -s['z0']), ('-x', s['x0'], s['z0'], s['z1'])): W_ = u1 - u0; quarter_(w_, a, u0, u1, s['y0'], s['y1'], 'city', q, W_, 2.1, (1, 1, 1), 210, 6.)
    x, z, w, d = mid(s); bx(x, s['y1'], z, w + .06, .07, d + .06, 'concrete', (.62*j, .62*j, .64*j), 0); bx(x, s['y0'], z, w + .05, .26, d + .05, 'plain', (.24, .25, .30), 0)
    for w_, a, u in (('+z', s['z1'], x), ('-z', s['z0'], -x)): brd(w_, a, u - .28, u + .28, s['y0'], s['y0'] + .42, 0, .04, 'plain', (1., .78, .48), g=170); brd(w_, a, u - .36, u + .36, s['y0'] + .42, s['y0'] + .50, 0, .16, 'plain', [(.80, .28, .24), (.20, .52, .52), (.92, .7, .3)][q % 3])
    if s['y1'] <= 5: mast_(x + w*.2, s['y1'], z, .9)
def mast_(x, y, z, h): pipe([(x, y, z), (x, y + h, z)], .022, 'metal', (.7, .3, .26), 4, taper=.008); bulb(x, y + h, z, .045, (1., .2, .14))
def top_(s):
    x, z, w, d = mid(s); y = s['y0']; h = s['y1'] - y; bx(x, y, z, w, h, d, 'concrete', (.60, .60, .63), 0); [brd(w_, a, u - w*.3, u + w*.3, y + .14, y + h - .14, 0, .02, 'plain', (.20, .21, .24), '') for w_, a, u in (('+z', s['z1'], x), ('-z', s['z0'], -x))]; mast_(x + w*.3, y + h, z - d*.2, 1.3); cy(x - w*.2, y + h, z + d*.15, .24, .34, 'grain', (.56, .42, .32), 9); cy(x - w*.2, y + h + .34, z + d*.15, .28, .2, 'metal', (.4, .4, .42), 9, r2=.02, top=False)
def viaduct(s):
    x0, x1, z0, z1, h = s['x0'], s['x1'], s['z0'], s['z1'], s['y1']; t = (.66, .62, .58); n = round((x1 - x0)/2.02); g = (x1 - x0)/n
    for u0, u1 in split(x0, x1, 8.): rect('+y', h, u0, u1, -z1, -z0, 'stone', t, 5.)
    for w_, a, sg in (('+z', z1, 1), ('-z', z0, -1)):
        for i in range(n):
            u = (x0 + g*i) if sg > 0 else (-x1 + g*i); arc = [(u + g/2 + .72*math.cos(q), .28 + .62*math.sin(q)) for q in np.linspace(0, PI, 9)]; c = chart(g, h, 5.); f = lambda a_, b_: spot(w_, a, a_, b_)
            P_ = [(u, 0), (arc[-1][0], 0)] + arc[::-1] + [(arc[0][0], 0), (u + g, 0), (u + g, h), (u, h)]
            for p in [(P_[0], P_[1], arc[-1], (u, .28)), ((arc[0][0], 0), (u + g, 0), (u + g, .28), arc[0])]: quad([f(*e) for e in p], [(e[0]/2.8, e[1]/2.8) for e in p], [(e[0] - u, e[1]) for e in p], c, t, L['stone'])
            for j in range(8): b, e = arc[8 - j], arc[7 - j]; p = (b, e, (u + g*(j + 1)/8, h), (u + g*j/8, h)); quad([f(*q) for q in p], [(q[0]/2.8, q[1]/2.8) for q in p], [(q[0] - u, q[1]) for q in p], c, t, L['stone'])
            for a_, b_ in ((u, u + g/2 - .72), (u + g/2 + .72, u + g)): pass
            q = [(u, .28), arc[-1], (u, h)]; p = [(u, .28), arc[8], (u, h)]
            rect(w_, a - sg*.34, u + g/2 - .72, u + g/2 + .72, 0, .92, 'plain', (.13, .13, .17), 4.)
            for j in range(8): b, e = arc[j], arc[j + 1]; quad([spot(w_, a, *b), spot(w_, a, *e), spot(w_, a - sg*.34, *e), spot(w_, a - sg*.34, *b)], [(0, 0), (.1, 0), (.1, .1), (0, .1)], [(0, 0), (.2, 0), (.2, .3), (0, .3)], chart(.2, .3, 4.), shade(t, .8), L['stone'])
            [quad([spot(w_, a, *p_) for p_ in ()] or q_, [(0, 0), (.1, 0), (.1, .1), (0, .1)], [(0, 0), (.3, 0), (.3, .3), (0, .3)], chart(.3, .3, 4.), shade(t, .8), L['stone']) for q_ in ([spot(w_, a - sg*.34, arc[8][0], 0), spot(w_, a, arc[8][0], 0), spot(w_, a, arc[8][0], .28), spot(w_, a - sg*.34, arc[8][0], .28)][::-1], [spot(w_, a - sg*.34, arc[0][0], 0), spot(w_, a, arc[0][0], 0), spot(w_, a, arc[0][0], .28), spot(w_, a - sg*.34, arc[0][0], .28)])]
        brd(w_, a, x0 if sg > 0 else -x1, x1 if sg > 0 else -x0, h - .10, h + .03, 0, .05, 'stone', shade(t, 1.1))
def d_rails(d): # a track on top of the viaduct
    x, y, z, l = d['x'], d['y'], d['z'], d['l']
    with size(.12): [block(x - l/2 + .2 + i*.62, x - l/2 + .44 + i*.62, y, y + .05, z - .62, z + .62, 'grain', (.34, .26, .21), 3.) for i in range(int((l - .3)/.62))]
    [block(x - l/2, x + l/2, y + .05, y + .13, z + s_*.40 - .03, z + s_*.40 + .03, 'metal', (.66, .66, .68), 3.) for s_ in (-1, 1)]
def bridge(s):
    x0, x1, z0, z1, y0, y1 = [s[k] for k in ('x0', 'x1', 'z0', 'z1', 'y0', 'y1')]; block(x0, x1, y0, y1, z0, z1, 'concrete', (.74, .74, .76), 5., '+x-x+z-z+y'); [block(x - .05, x + .05, y1, y1 + .16, z0, z1, 'concrete', (.66, .66, .70), 4., '+x-x+z-z+y') for x in (x0 + .05, x1 - .05)]
    for z in (z0 + .3, (z0 + z1)/2, z1 - .3): [(pipe([(x, y1 + .1, z), (x, y1 + .62, z)], .018, 'metal', (.3, .32, .36), 4), bulb(x, y1 + .66, z, .05, WARM)) for x in (x0 + .05, x1 - .05)]
def hill(s): # grass that swells over its edge
    x0, x1, z0, z1, y0, y1 = [s[k] for k in ('x0', 'x1', 'z0', 'z1', 'y0', 'y1')]; e = .34; frus(x0 - e, x1 + e, z0 - e, z1 + .02, y0, x0 + .10, x1 - .10, z0 + .10, z1, y1, 'grass', (.60, .80, .44), 5.)
def d_moth(d): # the monster of the city: a moth of cloth and wire, hanging under the roof
    br, cr, dk = (.62, .43, .30), (.94, .84, .64), (.30, .20, .17)
    with at(d['x'], d['y'], d['z'], d['a'], k=1.12):
        with fine(-.5, .5, -.4, .5, -1.7, 1.5, 'fabric', br):
            ball(0, .05, .55, .46, .44, .56, 'fabric', cr, 14, 9); ball(0, -.02, 1.22, .32, .30, .30, 'fabric', br, 12, 8); [ball(x*.2, .06, 1.42, .13, None, None, 'plain', (1., .36, .16), 10, 7, g=255) for x in (-1, 1)]
            for i in range(6): r = .40 - .045*i; ball(0, -.04 - .035*i, .10 - .33*i, r, r*.94, .24, 'fabric', cr if i % 2 else br, 12, 7)
            for x in (-1, 1):
                p = [(x*.1, .24, 1.4), (x*.4, .62, 1.9), (x*.9, .74, 2.3)]; pipe(p, .03, 'plain', dk, 5, taper=.012); [bar(tuple(np.array(p[1])*(1 - k) + np.array(p[2])*k), tuple(np.array(p[1])*(1 - k) + np.array(p[2])*k + np.array([x*b*.26, -.02, .2])), .016, 'plain', dk) for k in np.linspace(-.4, 1, 8) for b in (-1, 1)]
                for z, l in ((.9, .9), (.6, 1.1), (.3, 1.2)): pipe([(x*.3, -.2, z), (x*.75, -.45, z + .2), (x*.8, -l, z + .3)], .035, 'fabric', dk, 5, taper=.015)
        for x in (-1, 1): # wings of painted cloth: from the shoulder out, a big one in front and a small one behind
            for pts, z0, lift, cs in (([(.2, 0), (1.3, 1.5), (3.0, 2.3), (4.4, 2.2), (4.7, 1.4), (4.1, .1), (3.0, -.7), (1.4, -.8)], .7, .52, (br, cr, (.86, .46, .26), dk)), ([(.2, 0), (1.8, -.1), (3.0, -.6), (3.3, -1.7), (2.6, -2.6), (1.5, -2.5), (.6, -1.5)], .1, .28, (cr, br, (.90, .60, .34), dk))):
                p = np.array(pts); c = p.mean(0)
                def W3(q, dy=0.): return (x*q[0], .12 + lift*q[0]**1.25*.55 + dy, z0 + q[1])
                m = len(p); rings = [p, c + (p - c)*.90, c + (p - c)*.62, c + (p - c)*.34, c + (p - c)*.16]; ch = chart(4.5, 3.4, 5.)
                for side in (1, -1):
                    for k in range(4):
                        for i in range(m):
                            j = (i + 1) % m; q4 = [rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]]; q4 = q4[::-1] if (x*side > 0) else q4; quad([W3(e, .012*side) for e in q4], [(e[0]*.9, e[1]*.9) for e in q4], [(abs(e[0]), e[1] + 2.7) for e in q4], ch, [dk, cs[0], cs[1], cs[2]][k], L['fabric'])
                    e5 = rings[4] if x*side < 0 else rings[4][::-1]; flat([W3(e, .014*side) for e in e5], 'plain', dk)
                [pipe([W3((.2, 0), .02), W3(tuple(q*.97), .02)], .022, 'plain', dk, 4, taper=.01, cap=False) for q in p[1:-1]]
        [pipe([(a, .3 + .3*abs(a), b), (a*.8, 3.4, b*.6)], .008, 'plain', (.6, .6, .62), 3, cap=False) for a, b in ((0, .6), (0, -1.), (2.6, 1.6), (-2.6, 1.6), (2.4, -1.4), (-2.4, -1.4))]

# ---------------------------------------------------------------- the moon
MOON = (.86, .86, .90); FOIL = (.93, .68, .28)
def rim(s): # the edge of a crater, of a pond, of the water in the harbour
    if s['m'].startswith('moon'):
        A, w, d = turned_(s); h = s['y1'] - s['y0']; q = hs(s['x0'], s['z0'])
        with A: rockball(0, -.06, 0, w*.62, h*.86 + .05, d*.62, int(q*900) + 3, .10, 'moon', MOON, 1, -.2)
    else:
        lay, t = ('moss', (.94, 1., .86)) if 'moss' in s['m'] else ('stone', (.70, .70, .72)); x, z, w, d = mid(s); h = s['y1'] - s['y0']; long = w >= d; l = max(w, d); n = max(1, round(l/1.1)); e = [0.]
        for i in range(n): e.append(e[-1] + .7 + .6*hs(i, s['x0'], s['z0']))
        for i in range(n):
            a, b = -l/2 + l*e[i]/e[-1] + .006, -l/2 + l*e[i + 1]/e[-1] - .006; k = .9 + .2*hs(i*3.3, s['z0']); H_ = h - .03*hs(i, 7.)
            bx(x + (a + b)/2 if long else x, s['y0'], z if long else z + (a + b)/2, b - a if long else w, H_, d if long else b - a, lay, shade(t, k), .03)
def boulder(s):
    lay, t = ('moon', shade(MOON, .96)) if s['m'].startswith('moon') else ('stone', (.36, .38, .42)); r, h = s['r'], s['y1'] - s['y0']; q = int(hs(s['x'], s['z'])*900) + 11
    rockball(s['x'], s['y0'] - .1, s['z'], r*.98, h*.74, r*.98, q, .13, lay, t, 2, -.45)
def leg(s): pass # d_lander draws them
def lander(s): pass
def ladder(s): # the way up to the ship
    x0, x1, z0, z1 = s['x0'], s['x1'], s['z0'], s['z1']; ya, yb = s['ya'], s['yb']; y = lambda z: ya + (yb - ya)*(z - z0)/(z1 - z0); n = 11
    for x in (x0 + .05, x1 - .05): bar((x, y(z0), z0), (x, y(z1) + .02, z1), .09, 'metal', STEEL, .12)
    for i in range(n): z = z1 + (z0 - z1)*(i + .5)/n; block(x0 + .08, x1 - .08, y(z) - .05, y(z), z - .15, z + .15, 'worn', (.72, .73, .75), 5., '+z-z+y-y')
    for x in (x0 + .02, x1 - .02): pipe([(x, y(z1) + .9, z1), (x, y(z0) + .9, z0), (x, y(z0), z0)], .022, 'metal', (.92, .74, .24), 6); [pipe([(x, y(z), z), (x, y(z) + .9, z)], .016, 'metal', STEEL, 5, cap=False) for z in np.linspace(z1, z0, 4)[:-1]]
def d_lander(d): # a ship in gold foil on four legs. The floor of its cabin is at y
    with at(d['x'], d['y'], d['z'], d['a']):
        o = lambda r, c, a=1.: [(r - c, -r), (r, -r + c), (r, r - c), (r - c, r), (-r + c, r), (-r, r - c), (-r, -r + c), (-r + c, -r)] # from above: corners x z
        def belt(r0, c0, y0, r1, c1, y1, lay, t): A_, B_ = o(r0, c0), o(r1, c1); [flat([(A_[(i + 1) % 8][0], y0, A_[(i + 1) % 8][1]), (A_[i][0], y0, A_[i][1]), (B_[i][0], y1, B_[i][1]), (B_[(i + 1) % 8][0], y1, B_[(i + 1) % 8][1])], lay, t, 5.) for i in range(8)]
        def cap_(r, c, y, lay, t, up=True): p = [(a, y, b) for a, b in o(r, c)]; flat(p[::-1] if up else p, lay, t, 4.)
        with shiny(3):
            belt(2.02, .6, -.06, 2.16, .72, .16, 'metal', shade(FOIL, .8)); belt(2.16, .72, .16, 2.16, .72, 1.30, 'fabric', FOIL); belt(2.16, .72, 1.30, 2.02, .7, 1.44, 'metal', shade(FOIL, .8)); cap_(2.02, .6, -.06, 'fabric', shade(FOIL, .7), False); cap_(2.02, .7, 1.44, 'metal', (.6, .61, .63))
        for a in range(4): # seams of the foil and boxes on it
            with at(0, 0, 0, a*PI/2): [bx(x, .18, 2.165, .03, 1.1, .02, 'metal', shade(FOIL, .62), 0, faces='+x-x+z') for x in (-.72, 0, .72)]; bx(-1.0, .34, 2.2, .5, .56, .1, 'panel', (.86, .87, .88), .03) if a % 2 else bx(.95, .5, 2.2, .62, .34, .1, 'plain', (.22, .23, .26), .03)
        belt(1.30, .5, 1.44, 1.56, .62, 1.86, 'panel', (.90, .90, .91)); belt(1.56, .62, 1.86, 1.56, .62, 2.56, 'panel', (.94, .94, .95)); belt(1.56, .62, 2.56, .92, .36, 3.02, 'panel', (.86, .86, .88)); cap_(.92, .36, 3.02, 'metal', (.7, .7, .72))
        for sx in (-1, 1): flat([(sx*.18, 1.98, 1.575), (sx*1.02 if sx > 0 else -.18, 1.98, 1.575), (sx*.94 if sx > 0 else -.18, 2.44, 1.575), (.18, 2.44, 1.575)] if sx > 0 else [(-1.02, 1.98, 1.575), (-.18, 1.98, 1.575), (-.18, 2.44, 1.575), (-.94, 2.44, 1.575)], 'plain', (1., .80, .46), g=200)
        art('+z', 1.568, -.42, .42, 1.90 - .02, 1.96, 'hazard', .004, 0); bx(0, .0, 2.2, 1.0, 1.24, .06, 'panel', (.90, .91, .92), .03); brd('+z', 2.24, -.30, .30, .3, 1.0, 0, .02, 'plain', (.16, .17, .2)); art('+z', 2.24, -.26, .26, .62, .94, 'num3', .024, 40)
        pipe([(.6, 3.0, -.3), (.6, 3.9, -.3)], .03, 'metal', STEEL, 5); bulb(.6, 3.94, -.3, .07, (1., .3, .16))
        with at(-.4, 3.0, .1, .7, tilt=-.8): turn([(.05, 0), (.10, .16), (.44, .30), (.56, .46)], 'metal', (.88, .88, .9), 16, cap=False); lathe(0, 0, [(.545, .455), (.42, .31), (.02, .2)], 'plain', (.8, .8, .82), 16); pipe([(0, .2, 0), (0, .52, 0)], .02, 'metal', DARK, 5)
        with at(0, 0, 0, tilt=PI): turn([(.34, .02), (.36, .3), (.56, .66), (.70, .92)], 'metal', (.34, .32, .33), 18, cap=False); lathe(0, 0, [(.68, .92), (.52, .62), (.02, .4)], 'plain', (.11, .10, .11), 18)
        for sx, sz in ((-1, -1), (1, -1), (-1, 1), (1, 1)): # the legs of the game are at 2.6 and 2.6
            f = (sx*2.6, -2.2, sz*2.6); pipe([(sx*1.75, .9, sz*1.75), (sx*2.55, -1.5, sz*2.55), (f[0], f[1] + .14, f[2])], .11, 'metal', FOIL, 8); [pipe([(sx*(1.95 if q else 1.0), .05, sz*(1.0 if q else 1.95)), (sx*2.5, -1.32, sz*2.5)], .05, 'metal', STEEL, 6) for q in (0, 1)]; turn_at(f[0], f[1], f[2], [(.42, .0), (.46, .06), (.30, .14), (.12, .2)], 'metal', shade(FOIL, .9), 14)
def turn_at(x, y, z, prof, lay, t, n=14):
    with at(x, y, z): turn(prof, lay, t, n)
def tube(s): # the roof of a corridor between two rooms: ribs outside
    x, z, w, d = mid(s); block(s['x0'], s['x1'], s['y0'], s['y1'], s['z0'], s['z1'], 'panel', (.93, .93, .94), 5., '+z-z+y-y'); [bx(a, 0, z, .16, s['y1'] + .10, d + .24, 'panel', (.72, .74, .77), .03) for a in np.linspace(s['x0'] + .3, s['x1'] - .3, 3)[1:2]]
def d_earth(d): # above the edge of the moon
    x0, x1, y0, y1, z = d['x0'], d['x1'], d['y0'], d['y1'], d['z1']; art('+z', z, x0, x1, y0, y1, 'earth', .03, 235, d=4.); cx, cy__, r = (x0 + x1)/2, (y0 + y1)/2, (x1 - x0)/2; [pipe([(cx + a, cy__ + r*.8, z), (cx + a*.6, 9.9, z)], .008, 'plain', (.5, .5, .55), 3, cap=False) for a in (-1.1, 1.1)]

# ---------------------------------------------------------------- the temple in the jungle
SAND_, MOSS_ = (.94, .82, .62), (.94, 1., .86)
def tier(s):
    if s['tier'] == 'seats': return seats(s)
    x0, x1, y0, y1, z0, z1 = [s[k] for k in ('x0', 'x1', 'y0', 'y1', 'z0', 'z1')]; big = s['tier'] == 1 # a carved band runs around the outer edge: only where nothing stands beside it
    for w_, a, u0, u1, v0, v1 in faces(s, cuts=[('x', x) for x in np.arange(x0 + 4, x1 - 1, 4)] + [('z', z) for z in np.arange(z0 + 4, z1 - 1, 4)]):
        if w_[1] == 'y': rect(w_, a, u0, u1, v0, v1, 'moss' if w_ == '+y' else 'stone', MOSS_ if w_ == '+y' else (.62, .60, .52), 5.); continue
        rect(w_, a, u0, u1, v0, v1, 'moss' if big else 'stone', MOSS_ if big else (.84, .80, .66), 5.)
        out = not any(full(*spot(w_, a, q, y0 + .1, .3), s) for q in (u0 + .15, u1 - .15))
        if not out: continue
        if big: brd(w_, a, u0, u1, y1 - .17, y1, 0, .16, 'stone', shade(SAND_, .92), 'tb'); relief(w_, a, u0, u1, y0 + .02, y1 - .17, .06)
        else: brd(w_, a, u0, u1, y1 - .16, y1, 0, .10, 'moss', MOSS_, 'tb'); relief(w_, a, u0, u1, y0 + .38, y0 + 1.06, .07); brd(w_, a, u0, u1, y0, y0 + .2, 0, .08, 'stone', shade(SAND_, .8), 't')
def relief(w_, a, u0, u1, v0, v1, e): # faces, steps and suns cut into the stone, again and again
    h = v1 - v0; n = max(1, round((u1 - u0)/(h*1.5))); g = (u1 - u0)/n; t = SAND_
    for i in range(n):
        u = u0 + g*i; m = int(hs(u*1.7, a, v0)*4)
        with fine():
            if h < .35: brd(w_, a, u + g*.08, u + g*.92, v0 + h*.2, v0 + h*.8, 0, e*.6, 'stone', shade(t, .86 + .2*hs(u, a)), 'lrtb'); continue
            c = u + g/2; R = lambda a0, a1, b0, b1, q, k=1.: brd(w_, a, c + a0*h, c + a1*h, v0 + b0*h, v0 + b1*h, 0, e*q, 'stone', shade(t, k), 'lrtb')
            if m == 0: R(-.42, .42, .04, .96, .5, .9); R(-.32, -.10, .52, .74, 1.3, .8); R(.10, .32, .52, .74, 1.3, .8); R(-.07, .07, .30, .70, 1.5); R(-.24, .24, .12, .24, 1.2, .7); R(-.5, -.42, .3, .8, .8); R(.42, .5, .3, .8, .8) # a face
            elif m == 1: [R(-.5 + .1*j, .5 - .1*j, .06 + .17*j, .06 + .17*(j + 1), .4 + .25*j, .8 + .06*j) for j in range(5)] # a small temple
            elif m == 2: R(-.2, .2, .3, .7, 1.2); [R(p - .06, p + .06, q - .06, q + .06, .8, .85) for p, q in ((-.4, .5), (.4, .5), (0, .1), (0, .9), (-.3, .8), (.3, .8), (-.3, .2), (.3, .2))] # the sun
            else: R(-.45, .25, .74, .90, .8); R(.12, .28, .30, .90, .8); R(-.25, .28, .26, .42, .8); R(-.28, -.12, .26, .62, .8); R(-.28, .02, .50, .62, .8) # a snake
def inn(s): # a corner of the lowest step: moss outside, sand inside the passages. Two rows of big stones
    x0, x1, z0, z1, y1 = s['x0'], s['x1'], s['z0'], s['z1'], s['y1']; cx, cz = -85.5, -30.5 # the middle of the temple
    for w_, a, u0, u1, v0, v1 in faces(s, cuts=[('v', .94), ('v', 1.88)] + [('x', x) for x in (x0 + 3,)]):
        if w_[1] == 'y': continue
        g = 2.; n = NORM[w_]; q = spot(w_, a, (u0 + u1)/2, v0, .3); inner = abs(q[0] - cx) < 1.2 or abs(q[2] - cz) < 1.8; lay, t = ('stone', (.92, .80, .60)) if inner else ('moss', MOSS_); rect(w_, a, u0, u1, v0, v1, lay, shade(t, .94 + .12*hs(u0, v0, a)), 5.)
        if not inner and v0 < .1: brd(w_, a, u0, u1, 0, .24, 0, .14, 'moss', shade(MOSS_, .9), 't')
        if inner and .9 < v0 < 1.0 and u1 - u0 > 1.2: relief(w_, a, u0 + .1, u1 - .1, 1.0, 1.82, .035)
def cliff(s): # a wall of rock with a path on it
    x0, x1, z0, z1, y1 = s['x0'], s['x1'], s['z0'], s['z1'], s['y1']; rect('+y', y1, x0, x1, -z1, -z0, 'moss', MOSS_, 5.); r = np.random.default_rng(31); xs, zs = np.linspace(x0, x1, 4), np.linspace(z0, z1, 7)
    for w_, a, us in (('+x', x1, -zs[::-1]), ('-x', x0, zs), ('+z', z1, xs), ('-z', z0, -xs[::-1])):
        vs = np.linspace(0, y1, 5); m = len(us); q = [[spot(w_, a, u, v, 0 if (j == 4 or i in (0, m - 1)) else -.02 + .26*r.random() - (.1 if (i + j) % 2 else 0)) for i, u in enumerate(us)] for j, v in enumerate(vs)]
        c = chart(us[-1] - us[0], y1, 5.)
        for j in range(4):
            for i in range(m - 1): p = [q[j][i], q[j][i + 1], q[j + 1][i + 1], q[j + 1][i]]; st = [(us[i] - us[0], vs[j]), (us[i + 1] - us[0], vs[j]), (us[i + 1] - us[0], vs[j + 1]), (us[i] - us[0], vs[j + 1])]; quad(p, [(e/3., f/3.) for e, f in st], st, c, shade(MOSS_, .8 + .25*r.random()), L['moss'])
def ropebridge(s):
    x0, x1, z0, z1, y = s['x0'], s['x1'], s['z0'], s['z1'], s['y1']; n = int((x1 - x0)/.24); zc = (z0 + z1)/2
    for i in range(n): k = (i + .5)/n; x = x0 + (x1 - x0)*k; bx(x, y - .07, zc + .03*(hs(i) - .5), .19, .065, z1 - z0 - .06*hs(i, 2), 'plank', shade((.72, .58, .42), .8 + .35*hs(i, 5)), 0, under=True)
    for z in (z0 + .03, z1 - .03):
        rope((x0 - .2, y + .95, z), (x1 + .2, y + .95, z), .035, .16, n=9); rope((x0 - .1, y - .02, z), (x1 + .1, y - .02, z), .03, .0, n=2)
        for x in np.linspace(x0 + .1, x1 - .1, 8): k = (x - x0)/(x1 - x0); rope((x, y - .02, z), (x, y + .95 - .16*4*k*(1 - k), z), .014, n=2)
        for x in (x0 - .24, x1 + .24): bx(x, y - .1, z, .17, 1.2, .17, 'bark', (.62, .48, .34), .02)
def column(s):
    x, z, r, y0, h = s['x'], s['z'], s['r'], s['y0'], s['y1'] - s['y0']; t = (.92, .82, .62)
    with at(x, y0, z):
        bx(0, 0, 0, r*2.5, .22, r*2.5, 'stone', shade(t, .9), .03); bx(0, h - .24, 0, r*2.5, .24, r*2.5, 'stone', shade(t, .95), .03); k = h - .46; n = 3
        for i in range(n): turn([(r*.94, .22 + k*i/n), (r*.98, .25 + k*i/n), (r*.96, .22 + k*(i + 1)/n - .03), (r*.90, .22 + k*(i + 1)/n)], 'moss' if (i + int(x)) % 2 else 'stone', shade(t, .9 + .1*i), 14, cap=False)
        [lathe(0, 0, [(r*1.0, y), (r*1.06, y + .03), (r*1.06, y + .11), (r*1.0, y + .14)], 'stone', shade(t, .84), 14) for y in (.8, h - .8)]
def lintel(s): # it broke long ago: a part is missing on top
    x, z, w, d = mid(s); h = s['y1'] - s['y0']; long = w > d; l = max(w, d); n = 5
    for i in range(n): a = -l/2 + l*(i + .5)/n; q = h*(1 - .30*hs(i, w)); bx(x + (a if long else 0), s['y0'], z + (0 if long else a), l/n - .02 if long else w, q, d if long else l/n - .02, 'moss', shade(MOSS_, .85 + .2*hs(i, 3)), .04, under=True)
def trunk(s): # a tree of the set: its crown hangs under the roof
    x, z, r, h = s['x'], s['z'], s['r'], s['y1']; q = np.random.default_rng(int(abs(x*17 + z*5))); t = (.62, .52, .40)
    with at(x, 0, z, q.random()*6):
        turn([(r*1.55, 0), (r*1.12, .5), (r*.92, 1.4), (r*.82, 3.4), (r*.74, h*.72), (r*.60, h)], 'bark', t, 12, cap=False)
        for i in range(5): a = i*1.257 + q.random()*.5; pipe([(math.cos(a)*r*.7, .95, math.sin(a)*r*.7), (math.cos(a)*r*1.5, .34, math.sin(a)*r*1.5), (math.cos(a)*r*2.5, .02, math.sin(a)*r*2.5)], r*.34, 'bark', shade(t, .95), 6, taper=r*.12)
        tips = []
        for i in range(6): a = i*1.05 + q.random()*.7; l = 1.5 + 1.3*q.random(); y0 = h*(.70 + .3*q.random()); p = [(math.cos(a)*r*.4, y0, math.sin(a)*r*.4), (math.cos(a)*l*.55, y0 + .75, math.sin(a)*l*.55), (math.cos(a)*l, y0 + 1.1 + .5*q.random(), math.sin(a)*l)]; pipe(p, r*.30, 'bark', shade(t, .9), 5, taper=.03); tips.append(p[2]); tips.append(tuple(np.array(p[1]) + (.2, .3, 0)))
        crown(tips, q, 15, 1.5, .40)
        for i in range(4): a = q.random()*6.28; l = .6 + 1.6*q.random(); X, Z = math.cos(a)*l, math.sin(a)*l; e = h*(.35 + .4*q.random()); rope((X, h + .6, Z), (X + .2*q.random(), h - e*.8, Z), .022, .0, (.34, .44, .22), 3)
def crown(tips, q, per, spread, k, kind=0, lo=8.2):
    for x, y, z in tips:
        for _ in range(per):
            v = q.normal(size=3); v /= np.linalg.norm(v) or 1; g = spread*(.35 + .65*q.random()); c = np.array([x, y, z]) + v*np.array([g, g*.55, g]); f = v + q.normal(size=3)*.6 + np.array([0, .7, 0]); f /= np.linalg.norm(f); u = np.cross(f, [0, 1., 0]); u /= np.linalg.norm(u) or 1; w = np.cross(u, f); b = q.random()*6.28; e = k*(.7 + .6*q.random()); LEAF.append((c, (u*math.cos(b) + w*math.sin(b))*e, (w*math.cos(b) - u*math.sin(b))*e, .55 + .45*q.random(), kind + (1 if q.random() < .4 else 0)))
def d_brazier(d): # a bowl of fire
    with at(d['x'], d['y'], d['z']):
        turn([(.05, -.5), (.06, -.12), (.22, -.04), (.30, .12), (.31, .18)], 'metal', (.36, .27, .20), 12, cap=False); lathe(0, 0, [(.30, .18), (.27, .12), (.02, .06)], 'metal', (.26, .20, .16), 12); bx(0, -.52, 0, .12, .12, .24, 'metal', (.30, .23, .18), 0); flame(0, .10, 0, .20, .44)
def flame(x, y, z, r, h, n=7, seed=3):
    q = np.random.default_rng(seed + int(abs(x*7 + z*13)))
    with size(.16):
        for i in range(n): a = i*2.4; k = r*(.2 + .8*(i/n)); X, Z = x + math.cos(a)*k, z + math.sin(a)*k; l = h*(1 - .55*i/n)*(.8 + .4*q.random()); b = r*(.62 - .3*i/n); c = [(1., .84, .36), (1., .62, .18), (1., .42, .10)][min(2, i//2)]; p = [(X + b*math.cos(e), y + l*.22, Z + b*math.sin(e)) for e in (0, 2.09, 4.19)]; ch = chart(b*2, l, 3.); [(tri([p[j], (X + .05*math.sin(a*3), y + l, Z), p[(j + 1) % 3]][::-1][::-1], [(0, 0)]*3, [(0, 0)]*3, ch, c, L['plain'], 255), tri([p[(j + 1) % 3], (X, y, Z), p[j]], [(0, 0)]*3, [(0, 0)]*3, ch, c, L['plain'], 255)) for j in range(3)]

# ---------------------------------------------------------------- two streets of the city, the cinema, the market
STRIPE = dict(red=((.80, .20, .17), (.95, .90, .80)), teal=((.13, .50, .50), (.95, .90, .80)), mustard=((.92, .66, .20), (.95, .90, .80)))
def awning(s): # cloth in stripes on four poles
    x, z, w, d = mid(s); y = s['y1']; c = STRIPE[s['awning'] if s['awning'] in STRIPE else 'red']; n = 2*round(w/.8) + 1; g = w/n; z0, z1 = s['z0'], s['z1']; zm = z0 + d*.42; e = .42
    for i in range(n):
        a, b = s['x0'] + g*i, s['x0'] + g*(i + 1); t = c[i % 2]
        with twice(): flat([(a, y + e, zm), (b, y + e, zm), (b, y + e*1.02, zm - .02), (a, y + e*1.02, zm - .02)], 'fabric', t); flat([(a, y, z1), (b, y, z1), (b, y + e, zm), (a, y + e, zm)], 'fabric', t); flat([(b, y, z0), (a, y, z0), (a, y + e, zm), (b, y + e, zm)], 'fabric', t); [flat([(a, y - .22, q), (b, y - .22, q), (b, y, q), (a, y, q)] if q == z1 else [(b, y - .22, q), (a, y - .22, q), (a, y, q), (b, y, q)], 'fabric', shade(t, .94)) for q in (z0, z1)]
    with twice(): [flat([(q, y, z0), (q, y, z1), (q, y + e, zm)], 'fabric', c[0]) for q in (s['x0'], s['x1'])]
    pipe([(s['x0'], y + e, zm), (s['x1'], y + e, zm)], .025, 'metal', STEEL, 5); [pipe([(s['x0'], y - .01, q), (s['x1'], y - .01, q)], .022, 'metal', STEEL, 5) for q in (z0, z1)]
    fy = floor((s['x0'] + s['x1'])/2, y - .3, z0 + .1); fy = max(0., fy) if fy > -1 else 0.
    [pipe([(a, .0, b), (a, y, b)], .03, 'metal', (.86, .86, .84), 6) for a in (s['x0'] + .06, s['x1'] - .06) for b in (z0 + .06, z1 - .06)]
def stall(s):
    A, w, d = fr(s, 's'); h = s['y1'] - s['y0']; c = STRIPE[s['stall']]; n = 2*round(w/.7) + 1; g = w/n
    with A:
        bx(0, h - .06, 0, w + .06, .06, d + .08, 'grain', (.72, .52, .34), .015); bx(0, .1, 0, w - .1, h - .16, d - .1, 'plank', (.58, .44, .33), 0); [bx(x, 0, z, .08, h - .06, .08, 'grain', (.46, .34, .25), 0) for x in (-w/2 + .05, w/2 - .05) for z in (-d/2 + .05, d/2 - .05)]
        for w_, e, sg in (('+z', d/2 - .03, 1), ('-z', -d/2 + .03, -1)): [rect(w_, e, -w/2 + g*i, -w/2 + g*(i + 1), .22, h - .06, 'fabric', c[i % 2], 5.) for i in range(n)]
def marquee(s): # the roof over the doors of the cinema: bulbs along its edge and a board with letters
    x, z, w, d = mid(s); y0, y1 = s['y0'], s['y1']; block(s['x0'], s['x1'], y0, y1, s['z0'], s['z1'], 'metal', (.13, .13, .15), 5., '+x-x+z+y-y'); T_ = .5
    for i, (a, b) in enumerate(split(s['x0'] + .3, s['x1'] - .3, 1.3)):
        for q in (s['z0'] + .5, z, s['z1'] - .5): bulb((a + b)/2, y0 - .03, q, .06, WARM)
    for w_, a, u0, u1 in (('+z', s['z1'], s['x0'], s['x1']), ('+x', s['x1'], -s['z1'], -s['z0']), ('-x', s['x0'], s['z0'], s['z1'])):
        brd(w_, a, u0, u1, y0 - .05, y0 + 1.25, -.12, .06, 'plain', (.70, .15, .17), 'lrtb'); art(w_, a, u0 + .16, u1 - .16, y0 + .12, y0 + 1.06, 'cinema' if w_ == '+z' else 'show', .07, 235) if w_ == '+z' else rect(w_, a + .07*(1 if w_[0] == '+' else -1), u0 + .16, u1 - .16, y0 + .12, y0 + 1.06, 'plain', (1., .93, .76), 5., 160)
        for u in np.arange(u0 + .1, u1, .30): [bulb(*spot(w_, a, u, v, .09), .042) for v in (y0 + .02, y0 + 1.16)]
def lift(s): # the platform of a scissor lift in the garage: a car stands on it
    x, z, w, d = mid(s); y0, y1 = s['y0'], s['y1']; t = (.95, .73, .20)
    for q in (-1, 1): bx(x + q*(w/2 - .28), y0, z, .5, y1 - y0, d, 'worn', t, .02, under=True)
    for q in (-1, 1):
        for a, b in ((1, 1), (1, -1)): bar((x + q*(w/2 - .28), .08, z - a*b*1.7), (x + q*(w/2 - .28), y0, z + a*b*1.7), .10, 'metal', shade(t, .9), .06)
        bx(x + q*(w/2 - .28), 0, z, .5, .08, d - .2, 'worn', (.4, .4, .42), 0); knob(x + q*(w/2 - .28), y0/2 - .06, z, .09, .12, 'metal', STEEL)
def podium(s):
    if s['m'].startswith('plain'): return edged(s, 'plain', (.11, .11, .14), (.42, .86, 1.))
    edged(s, 'deck', (.36, .25, .20), (1., .74, .42))
def edged(s, lay, t, c, g=255): # a low stage with a line of light around its edge
    x0, x1, y0, y1, z0, z1 = [s[k] for k in ('x0', 'x1', 'y0', 'y1', 'z0', 'z1')]
    with shiny(3 if lay == 'plain' else 1): [rect(*f, lay, t, 5.) for f in faces(s, ('+y',))]
    for w_, a, u0, u1, v0, v1 in faces(s, ('+x', '-x', '+z', '-z')): rect(w_, a, u0, u1, v0, v1, 'plain', (.08, .08, .10), 4.); brd(w_, a, u0, u1, y1 - .05, y1 - .02, 0, .012, 'plain', c, '', g=g)
def d_screen(d): # of the cinema: it looks west
    x, z0, z1, y0, y1 = d['x0'], d['z0'], d['z1'], d['y0'], d['y1']; bx(x + .1, y0 - .1, (z0 + z1)/2, .16, y1 - y0 + .2, z1 - z0 + .3, 'plain', (.05, .05, .06), 0); art('-x', x, z0, z1, y0, y1, 'screenc', .03, 215, d=4.)
    for a, b in ((z0 - 1.4, z0 + .3), (z1 - .3, z1 + 1.4)):
        with at(x - .16, 0, 0, -PI/2): curtain(a, b, y0 - .7, y1 + .5, 0, (.62, .10, .14), .09, .36)
def d_poster(d): # in a case with bulbs, 1.5 m high
    n = {'postera': 'post1', 'posterb': 'post2', 'posterc': 'post3', 'posterd': 'post4', 'postere': 'post5'}[d['pic']]; W_, H_ = 1.16, 1.64
    with at(d['x'], d['y'], d['z'], d['a']): bx(0, -.08, .02, W_ + .2, H_ + .2, .10, 'metal', (.16, .15, .16), .015); art('+z', .07, -W_/2, W_/2, 0, H_, n, .012, 130); [bulb(a, H_ + .05, .09, .028) for a in np.linspace(-W_/2, W_/2, 7)]; [bulb(q*(W_/2 + .05), b, .09, .028) for q in (-1, 1) for b in np.linspace(.02, H_ - .14, 8)]

# ---------------------------------------------------------------- the harbour: a ship cut open for the camera, a quay, a lighthouse
OAK, OAK2, GILT = (.50, .33, .23), (.34, .23, .17), (.92, .70, .30)
def d_ship(d): # drawn around the boxes of the game: the skin bulges up to a third of a metre
    x0, zc = d['x'] + 4.5, d['z']; X = lambda x: x0 + x # x as in the map file, z from the middle of the ship
    def bulge(x, y): e = cl((x + 17.6)/3., 0, 1)*cl((5.6 - x)/2.6, 0, 1); return .16 + .24*math.sin(PI*cl((y + .5)/3.7, 0, 1))*(.4 + .6*e)
    ys = [0, .50, 1.0, 1.5, 1.95, 2.2, 2.62, 3.1]; k = SIZE['plank']
    def skin(sg, holes, xs): # one side of the hull. sg: 1 south, -1 north
        c = chart(23, 5, 5.)
        for a, b in zip(xs, xs[1:]):
            for i, (p, q) in enumerate(zip(ys, ys[1:])):
                if any(h[0] - .01 <= a and b <= h[1] + .01 and h[2] - .01 <= p and q <= h[3] + .01 for h in holes): continue
                P_ = lambda x, y: (X(x), y, zc + sg*(4.0 + bulge(x, y))); t = OAK if 1 < i < 5 else shade(OAK, .8) if i < 2 else shade(OAK, 1.12); v = [P_(a, p), P_(b, p), P_(b, q), P_(a, q)]; st = [(a + 18, p), (b + 18, p), (b + 18, q), (a + 18, q)]; uv = [(e/k, f/k) for e, f in st]
                if sg < 0: v, st, uv = v[::-1], st[::-1], uv[::-1]
                quad(v, uv, st, c, t, L['plank'])
        for a, b in zip(xs, xs[1:]): # the upper edge, and bands of thicker wood
            for y, h_, w_, t in ((3.06, .12, .16, OAK2), (2.22, .13, .07, OAK2), (2.92, .05, .05, GILT), (1.02, .10, .06, OAK2)):
                if any(h[0] - .01 <= a and b <= h[1] + .01 and h[2] < y + h_ and y < h[3] for h in holes): continue
                bar((X(a), y + h_/2, zc + sg*(4.02 + bulge(a, y + h_/2))), (X(b), y + h_/2, zc + sg*(4.02 + bulge(b, y + h_/2))), h_, 'grain' if t is not GILT else 'metal', t, w_*2)
        for h in holes: # the cut shows how thick the wood is
            a, b, y0, y1 = h
            for x in (a, b): m = bulge(x, 1.); bx(X(x) + (.05 if x == b else -.05)*0, y0, zc + sg*(4.0 + m/2), .10, y1 - y0, m + .10, 'grain', PINE, 0)
            if y0 < .1: bx((X(a) + X(b))/2, y1 - .02, zc + sg*4.18, b - a + .1, .10, .46, 'grain', PINE, 0, under=True)
    xs = [-17.6, -15.4, -13.2, -10.9, -10.4, -8.4, -6.6, -4.8, -3.2, -1.6, .4, 2.4, 3.7, 5.]
    skin(1, [(-1.6, 2.4, 0, 1.95), (-6.6, -4.8, 2.2, 3.1)], xs); skin(-1, [(-10.4, -8.4, 0, 1.95)], xs)
    # the bow: planks bend together to the stem
    prof = [(5., 4.16), (6.1, 3.62), (7.2, 2.70), (8.2, 1.62), (9.0, .62), (9.35, .0)]; f = lambda y: .80 + .20*cl(y/3.1, 0, 1)**.6
    for sg in (1, -1):
        c = chart(7, 3.4, 5.)
        for (a, p), (b, q) in zip(prof, prof[1:]):
            for i, (y0, y1) in enumerate(zip(ys, ys[1:])):
                g = lambda x, z, y: (X(5 + (x - 5)*(.94 + .06*y/3.1)), y, zc + sg*(z*f(y) if x > 5.01 else 4.0 + bulge(5., y))); v = [g(a, p, y0), g(b, q, y0), g(b, q, y1), g(a, p, y1)]; st = [(a - 5, y0), (b - 5, y0), (b - 5, y1), (a - 5, y1)]; uv = [(e/k, h/k) for e, h in st]; t = OAK if 1 < i < 5 else shade(OAK, .8) if i < 2 else shade(OAK, 1.12)
                if sg < 0: v, st, uv = v[::-1], st[::-1], uv[::-1]
                quad(v, uv, st, c, t, L['plank'])
            for y, h_, w_, t in ((3.06, .12, .16, OAK2), (2.22, .13, .07, OAK2), (2.92, .05, .05, GILT)): bar((X(a), y + h_/2, zc + sg*(p*f(y) + .02)), (X(b), y + h_/2, zc + sg*(q*f(y) + .02)), h_, 'grain' if t is not GILT else 'metal', t, w_*2)
        for u in (5.6, 7.4): z_ = float(np.interp(u, [e[0] for e in prof], [e[1] for e in prof])); pipe([(X(u), 3.16, zc + sg*z_), (X(u), 3.62, zc + sg*z_)], .04, 'grain', OAK2, 5)
    p = [(5., 4.16), (6.1, 3.62), (7.2, 2.70), (8.2, 1.62), (9., .62), (9.35, 0)]; deck = [(X(a), 3.1, zc + b - .1) for a, b in p[:-1]] + [(X(9.2), 3.1, zc)] + [(X(a), 3.1, zc - b + .1) for a, b in p[:-1]][::-1]; flat(deck, 'deck', (.86, .70, .52), 5.)
    bar((X(9.38), 0, zc), (X(9.42), 3.3, zc), .22, 'grain', OAK2)
    with at(X(9.4), 2.9, zc, PI/2): ball(0, .1, .16, .17, .22, .17, 'metal', GILT, 9, 6); [blade((x*.08, .12, .1), x*1.9, .7, 1.0, .34, .5, GILT, 3, .1, 'metal') for x in (-1, 1)] # a moth of gold under the bowsprit
    pipe([(X(8.3), 2.9, zc), (X(12.6), 4.9, zc)], .13, 'grain', OAK, 8, taper=.07)
    # the stern, with the windows of the captain
    for w_, a, u, sg in (('-x', X(-17.6), zc, 1),):
        for z0, z1, y0, y1 in ((-4.2, 4.2, 0, 2.86), (-4.2, -2.62, 2.86, 4.25), (2.62, 4.2, 2.86, 4.25), (-4.2, 4.2, 4.25, 4.98)): brd(w_, a, u + z0, u + z1, y0, y1, 0, .12, 'plank', shade(OAK, .95 if y0 else .85), 'lrtb')
        for y in (2.74, 4.22, 4.9): brd(w_, a + 0, u - 4.3, u + 4.3, y, y + .12, .1, .26, 'metal' if y > 4 else 'grain', GILT if y > 4 else OAK2)
        for i in range(5): z = -2.1 + i*1.05; frame_(w_, a, u + z - .44, u + z + .44, 2.98, 4.12, .08, .0, .16, 'grain', GILT); brd(w_, a, u + z - .02, u + z + .02, 2.98, 4.12, .02, .10, 'grain', GILT); brd(w_, a, u + z - .44, u + z + .44, 3.53, 3.57, .02, .10, 'grain', GILT)
        art(w_, a, u - 1.7, u + 1.7, 1.75, 2.35, 'spine4', .13, 0)
    for q in (-1, 1): z = zc + q*3.4; pipe([(X(-17.6), 4.9, z), (X(-18.1), 5.3, z), (X(-18.1), 5.8, z)], .035, 'metal', BRASS, 5); d_lamp(X(-18.1), 5.8, z, .8, (1., .72, .36))
    # masts, yards, sails and ropes
    for mx, ys_, wd in ((-8.6, (9.4, 7.0), (4.4, 6.2)), (-.9, (9.6, 6.9), (4.8, 6.8))):
        for y, w in zip(ys_, wd): pipe([(X(mx) + .34, y, zc - w/2), (X(mx) + .34, y, zc + w/2)], .10, 'grain', OAK, 7)
        turn_at(X(mx), 8.1, zc, [(.30, -.1), (.62, .04), (.66, .10), (.70, .36), (.66, .36), (.6, .12)], 'plank', OAK, 12)
        sail(X(mx) + .42, zc, ys_[1] + 2.25, ys_[1] + .08, wd[0]*.92, wd[1]*.92, .42, (.95, .90, .78)); furled(X(mx) + .38, ys_[0] + .02, zc, wd[0]*.9)
        sail(X(mx) + .42, zc, ys_[1] - .04, ys_[1] - 2.1, wd[1]*.9, wd[1]*.80, .55, (.95, .90, .78), 'pirate' if mx > -5 else None)
        for q in (-1, 1): # ladders of rope
            for a, b in ((-.75, -.12), (0, 0), (.75, .12)): rope((X(mx) + a, 3.1, zc + q*4.15), (X(mx) + b, 8.1, zc + q*.55), .022, 0, (.30, .25, .20), 2)
            for i in range(1, 11): f_ = i/11; w = .75*(1 - f_) + .12*f_; y = 3.1 + 5*f_; z = zc + q*(4.15*(1 - f_) + .55*f_); rope((X(mx) - w, y, z), (X(mx) + w, y, z), .012, .0, (.42, .36, .28), 2)
    for a, b in (((-.9, 9.9), (12.4, 4.8)), ((-.9, 7.9), (10.6, 4.0)), ((-8.6, 9.9), (-.9, 9.6)), ((-8.6, 9.9), (-17.4, 5.8))): rope((X(a[0]), a[1], zc), (X(b[0]), b[1], zc), .02, .25, (.30, .25, .20), 7)
    pipe([(X(-.9), 10.05, zc), (X(-.9), 10.5, zc)], .06, 'grain', OAK, 6)
def sail(x, zc, yt, yb, wt, wb, puff_, t, pic=None): # cloth between two yards, full of wind that blows to +x
    n, m = 8, 6; c = chart((wt + wb)/2, yt - yb, 5.); k = SIZE['fabric']
    f = lambda i, j: (x + puff_*math.sin(PI*(j/m)**.8)*(1 - (2*i/n - 1)**2)*.95 + .02, yt + (yb - yt)*j/m - .16*math.sin(PI*i/n)*(j/m)**3*-1, zc + ((i/n) - .5)*(wt + (wb - wt)*j/m))
    with twice():
        for j in range(m):
            for i in range(n): p = [f(i, j + 1), f(i, j), f(i + 1, j), f(i + 1, j + 1)][::-1]; st = [((i + 1)*wt/n, (m - j - 1)*(yt - yb)/m), ((i + 1)*wt/n, (m - j)*(yt - yb)/m), (i*wt/n, (m - j)*(yt - yb)/m), (i*wt/n, (m - j - 1)*(yt - yb)/m)]; quad(p, [(a/k, b/k) for a, b in st], st, c, shade(t, 1 if i % 2 else .95), L['fabric'])
    if pic:
        lay, u0, v0, u1, v1 = CELLS[pic]; c = chart(1.6, 1.4, 5.)
        for i in range(2, 6):
            for j in range(1, 5): g = lambda a, b: (f(a, b)[0] + .02, f(a, b)[1], f(a, b)[2]); q = [g(i + 1, j + 1), g(i, j + 1), g(i, j), g(i + 1, j)]; U = lambda a: u1 + (u0 - u1)*(a - 2)/4; V = lambda b: v1 + (v0 - v1)*(b - 1)/4; quad(q, [(U(i + 1), V(j + 1)), (U(i), V(j + 1)), (U(i), V(j)), (U(i + 1), V(j))], [(0, 0), (.4, 0), (.4, .4), (0, .4)], c, (.95, .90, .78), L[lay])
def furled(x, y, z, w): [ball(x, y - .1, z + w*(i/4 - .5), .17, .19, w*.15, 'fabric', (.90, .85, .74), 8, 5) for i in range(5)]
def d_lamp(x, y, z, k, c): # a small ship's lantern
    with at(x, y, z, k=k): turn([(.05, 0), (.15, .03), (.15, .07)], 'metal', BRASS, 8); cy(0, .07, 0, .11, .26, 'plain', c, 8, g=255); turn([(.15, .33), (.13, .38), (.04, .48), (.03, .54)], 'metal', BRASS, 8); [pipe([(.13*math.cos(a), .07, .13*math.sin(a)), (.13*math.cos(a), .34, .13*math.sin(a))], .011, 'metal', BRASS, 4, cap=False) for a in (0, PI/2, PI, 3*PI/2)]
def mast(s):
    x, z, r, y0, y1 = s['x'], s['z'], s['r'], s['y0'], s['y1']; turn_at(x, y0, z, [(r*1.25, 0), (r*1.25, .16), (r, .22), (r*.95, 3.), (r*.72, y1 - y0)], 'grain', OAK, 12); [turn_at(x, y, z, [(r*.98, 0), (r*1.05, .02), (r*1.05, .12), (r*.98, .14)], 'metal', (.30, .30, .31), 12) for y in (y0 + 1.2, y0 + 2.4, y0 + 3.6)]
def gang(s): # planks from the quay to the deck
    x0, x1, z0, z1 = s['x0'], s['x1'], s['z0'], s['z1']; ya, yb = s['ya'], s['yb']; y = lambda z: ya + (yb - ya)*(z - z0)/(z1 - z0); n = 4; g = (x1 - x0)/n
    for i in range(n): a = x0 + g*i + .01; b = a + g - .02; flat([(a, y(z1), z1), (b, y(z1), z1), (b, y(z0), z0), (a, y(z0), z0)], 'plank', shade((.72, .58, .44), .85 + .3*hs(i)), 5., uv=[(z1/2.2, a), (z1/2.2, b), (z0/2.2, b), (z0/2.2, a)]); [flat(q, 'plank', (.42, .33, .26), 4.) for q in ([(a, y(z0) - .09, z0), (b, y(z0) - .09, z0), (b, y(z1) - .09, z1), (a, y(z1) - .09, z1)], [(a, y(z1) - .09, z1), (b, y(z1) - .09, z1), (b, y(z1), z1), (a, y(z1), z1)], [(a, y(z0) - .09, z0), (a, y(z1) - .09, z1), (a, y(z1), z1), (a, y(z0), z0)], [(b, y(z1) - .09, z1), (b, y(z0) - .09, z0), (b, y(z0), z0), (b, y(z1), z1)])]
    for z in np.linspace(z0 + .5, z1 - .3, 8): block(x0 + .1, x1 - .1, y(z) - .01, y(z) + .035, z - .05, z + .05, 'grain', PINE, 4.)
    for x in (x0 + .03, x1 - .03): pts = [z0 + .15, (z0 + z1)/2, z1 - .15]; [pipe([(x, y(z), z), (x, y(z) + .95, z)], .035, 'grain', OAK, 5) for z in pts]; [rope((x, y(a) + .92, a), (x, y(b) + .92, b), .024, .10) for a, b in zip(pts, pts[1:])]
def quay(s):
    x0, x1, z0, z1, y1 = s['x0'], s['x1'], s['z0'], s['z1'], s['y1']; t = (.66, .66, .68)
    for a, b in split(x0, x1, 7.): rect('+y', y1, a, b, -z1 + .32, -z0 - .32, 'stone', t, 5.)
    for w_, a, u0, u1, v0, v1 in faces(s, ('+x', '-x', '+z', '-z')): [rect(w_, a, p, q, v0, v1, 'stone', shade(t, .82), 5.) for p, q in split(u0, u1, 6.)]
    n = round((x1 - x0)/1.4)
    for i in range(n): # big stones along the edges
        for z in (z0 + .14, z1 - .14): bx(x0 + (x1 - x0)*(i + .5)/n, y1 - .22, z, (x1 - x0)/n - .012, .245, .38, 'stone', shade(t, .96 + .16*hs(i, z)), .02)
    with fine(): [(tyre_flat(x, .60, z0 - .10, .36)) for x in np.arange(x0 + 2, x1 - 1, 4.2)]
def tyre_flat(x, y, z, r): # an old tyre that hangs at the wall
    pipe([(x + math.cos(a)*r*.76, y + math.sin(a)*r*.76, z) for a in np.linspace(0, 2*PI, 15)[:-1]], r*.24, 'plain', RUB, 6, close=True); rope((x, y + r, z), (x, y + r + .3, z + .14), .02, n=2)
def lighthouse(s):
    r, y0, h = s['r'], s['y0'], s['y1'] - s['y0']; W_, R_ = (.93, .92, .88), (.78, .20, .17)
    with at(s['x'], y0, s['z']):
        n = 5; f = lambda y: r*(1.0 - .20*y/h); [lathe(0, 0, [(f(h*i/n), h*i/n), (f(h*(i + 1)/n), h*(i + 1)/n)], 'plank', R_ if i % 2 else W_, 20, wrap=5) for i in range(n)]; turn([(r*1.08, 0), (r*1.08, .3), (r*1.0, .36)], 'stone', (.5, .5, .53), 20, cap=False)
        with at(0, 0, 0, .35): bx(0, .02, r*.96, 1.0, 2.05, .16, 'grain', (.18, .36, .42), .02); brd('+z', r*1.045, -.44, .44, .06, 1.98, 0, .01, 'plank', (.24, .46, .52)); [bx(x, .02, r*.98, .12, 2.12, .22, 'grain', W_, 0) for x in (-.56, .56)]; bx(0, 2.10, r*.98, 1.36, .14, .28, 'grain', W_, 0); ball(.32, 1.04, r*1.06 + .02, .045, None, None, 'metal', BRASS, 7, 5)
        for a, y in ((.35, 3.5), (.35, 5.4), (2.4, 2.4), (4.3, 4.4)):
            with at(0, y, 0, a): q = f(y); bx(0, -.05, q - .03, .56, .84, .1, 'grain', W_, .02); brd('+z', q + .02, -.20, .20, .06, .68, 0, .012, 'plain', (1., .78, .44), '', g=235); brd('+z', q + .03, -.02, .02, .06, .68, 0, .02, 'grain', W_, '')
def d_beacon(d): # the lamp on top of it
    with at(d['x'], d['y'], d['z']):
        r = 1.36; cy(0, -.02, 0, r + .62, .16, 'metal', (.22, .23, .26), 20, .03, under=True); [pipe([(math.cos(a)*(r + .54), .14, math.sin(a)*(r + .54)), (math.cos(a)*(r + .54), 1.02, math.sin(a)*(r + .54))], .018, 'metal', (.2, .21, .24), 4, cap=False) for a in np.linspace(0, 2*PI, 21)[:-1]]; [pipe(ring_(r + .54, y, 24), .022, 'metal', (.2, .21, .24), 5, close=True) for y in (.58, 1.02)]
        q = 1.0; cy(0, .14, 0, q, .34, 'metal', (.78, .20, .17), 12, 0); [pipe([(math.cos(a)*q, .46, math.sin(a)*q), (math.cos(a)*q, 1.62, math.sin(a)*q)], .03, 'metal', (.2, .21, .24), 5, cap=False) for a in np.linspace(0, 2*PI, 13)[:-1]]; ball(0, 1.02, 0, .46, .5, .46, 'plain', (1., .95, .78), 14, 9, g=255); turn([(q*1.16, 1.60), (q*1.12, 1.68), (q*.6, 2.06), (.12, 2.28), (.10, 2.44)], 'metal', (.78, .20, .17), 16); ball(0, 2.5, 0, .11, None, None, 'metal', BRASS, 8, 6)
def d_rowboat(d): # its front looks along a
    t = (.30, .50, .52)
    with at(d['x'], d['y'], d['z'], d['a']):
        L_ = 4.0; st = []; out = [(-1., .52, .10), (-.8, .66, .03), (-.3, .80, .0), (.25, .78, .0), (.7, .56, .05), (.93, .24, .18), (1., .03, .28)]
        def rib(z, w, b, e=0.): return [(w - e, .66 + .10*abs(z)**3), (w*.86 - e, .34), (w*.50 - e*.5, b + e), (-w*.50 + e*.5, b + e), (-w*.86 + e, .34), (-w + e, .66 + .10*abs(z)**3)]
        A_ = [[(x, y, z*L_/2) for x, y in rib(z, w, b)][::-1] for z, w, b in out]; B_ = [[(x, y, z*L_/2 - (.05 if z > .9 else 0)) for x, y in rib(z, max(.02, w - .04), b, .0)] for z, w, b in out]; c1, c2 = chart(3, L_, 5.), chart(3, L_, 5.)
        for R_, c, col, k in ((A_, c1, t, 0), (B_, c2, (.70, .54, .38), 1)):
            for i in range(len(R_) - 1):
                for j in range(5): p = [R_[i][j], R_[i][j + 1], R_[i + 1][j + 1], R_[i + 1][j]]; p = p[::-1] if k == 0 else p[::-1]; s4 = [(j*.5, i*.6), (j*.5 + .5, i*.6), (j*.5 + .5, i*.6 + .6), (j*.5, i*.6 + .6)]; quad(p, [(b/2.2, a/2.2) for a, b in s4], s4, c, col if j not in (0, 4) or k else (.92, .90, .84), L['plank'])
        flat([(x, y, -L_/2) for x, y in rib(-1., .52, .10)], 'plank', t); flat([(x, y, -L_/2 + .05) for x, y in rib(-1., .50, .12)][::-1], 'plank', (.7, .54, .38))
        for sg in (-1, 1): pipe([(sg*w, .67 + .10*abs(z)**3, z*L_/2) for z, w, b in out], .035, 'grain', OAK, 5)
        for z, w in ((-1.1, .62), (-.1, .76), (.95, .60)): bx(0, .42, z, w*2, .05, .26, 'grain', (.66, .48, .33), .01, under=True)
        pipe([(-.9, .72, -.3), (.4, .50, .9)], .03, 'grain', PINE, 6); bx(.48, .47, 1.0, .5, .03, .16, 'grain', PINE, .01)
def d_harbourlamp(d):
    with at(d['x'], d['y'], d['z']): pipe([(0, -.2, 0), (0, .1, 0), (0, .28, .2), (0, .22, .42)], .03, 'metal', DARK, 6); d_lamp(0, -.36, .42, 1., (1., .70, .30))

# ---------------------------------------------------------------- television
def round__(s):
    if s['round'] == 'fountain':
        with at(s['x'], s['y0'], s['z']): turn([(1.1, 0), (1.1, .2), (.8, .3), (.62, .7), (.72, .86), (1.1, .94), (1.12, 1.0)], 'marble', (.90, .88, .84), 20)
        return
    x, z, r, y0, y1 = s['x'], s['z'], s['r'], s['y0'], s['y1']; low = y0 < .1
    with shiny(3): lathe(x, z, [(r, y0), (r, y1)], 'plain', (.10, .10, .14), 40); disc(x, y1, z, r, 'plain', (.13, .11, .19), 40, 5., r0=4.4 if low else 0)
    [lathe(x, z, [(q, y1 + .004), (q - .06, y1 + .006)], 'plain', c, 40, g=255) for q, c in ((r - .05, (1., .44, .70) if low else (.42, .86, 1.)), *(((2.2, (1., .82, .42)),) if not low else ()))]; lathe(x, z, [(r + .005, y0 + .05), (r + .005, y0 + .11)], 'plain', (1., .82, .42) if low else (.42, .86, 1.), 40, g=255)
def d_wheelshow(d): # the wheel of the quiz: it stands on a foot of violet wood
    C_ = [(.86, .24, .26), (.95, .72, .24), (.22, .56, .56), (.42, .28, .60), (.94, .90, .82), (.90, .46, .28)]
    with at(d['x'], d['y'], d['z'], d['a']):
        turn([(.52, 0), (.52, .10), (.40, .2), (.34, .9), (.40, 1.0)], 'plain', (.36, .22, .52), 16); bx(0, .9, -.12, .34, 1.3, .24, 'plain', (.36, .22, .52), .04); y, r, n = 2.35, 1.42, 12
        with at(0, y, .10, 0, lie='z'):
            lid(0, -.04, 0, r, 'plain', (.2, .14, .3), 24); lathe(0, 0, [(r, -.04), (r, .10)], 'plain', (.2, .14, .3), 24)
            for i in range(n):
                a, b = 2*PI*i/n, 2*PI*(i + 1)/n; m = (a + b)/2; ch = chart(1.4, .8, 5.); f = lambda q, e: (q*math.cos(e), .10, -q*math.sin(e)); tri([(0, .10, 0), f(r*.92, a), f(r*.92, m)], [(0, 0)]*3, [(0, 0), (1.3, 0), (1.3, .4)], ch, C_[i % 6], L['plain']); tri([(0, .10, 0), f(r*.92, m), f(r*.92, b)], [(0, 0)]*3, [(0, 0), (1.3, .4), (1.3, .8)], ch, C_[i % 6], L['plain'])
            lathe(0, 0, [(r, .10), (r*.92, .101)], 'metal', GOLD, 24); turn([(.24, .10), (.20, .17), (.06, .2)], 'metal', GOLD, 16)
        [bulb(math.cos(a)*r*.96, y + math.sin(a)*r*.96, .24, .045) for a in np.linspace(0, 2*PI, 25)[:-1]]; gon([(-.10, y + r + .22), (.10, y + r + .22), (0, y + r - .12)], .20, .28, 'plain', (.95, .92, .86))
def seats(s): # steps for the audience, with a line of light at every edge
    x0, x1, y0, y1, z0, z1 = [s[k] for k in ('x0', 'x1', 'y0', 'y1', 'z0', 'z1')]
    for f in faces(s): rect(*f, 'carpet' if f[0] == '+y' else 'panel', (.36, .22, .46) if f[0] == '+y' else (.20, .18, .24), 5.)
    for f in faces(s, ('-z',)): brd('-z', f[1], f[2], f[3], y1 - .07, y1 - .035, 0, .015, 'plain', (1., .60, .36), '', g=220)
def grate(s): # a floor of steel that somebody can see through
    x0, x1, y0, y1, z0, z1 = [s[k] for k in ('x0', 'x1', 'y0', 'y1', 'z0', 'z1')]; w, d = x1 - x0, z1 - z0; t = (.60, .62, .65); nu, nv = max(1, round(w/.7)), max(1, round(d/.7))
    net([(x0, y1 - .01, z1), (x1, y1 - .01, z1), (x1, y1 - .01, z0), (x0, y1 - .01, z0)], 3, nu, nv, t); net([(x0, y1 - .02, z0), (x1, y1 - .02, z0), (x1, y1 - .02, z1), (x0, y1 - .02, z1)], 3, nu, nv, shade(t, .7))
    for a, b, c, e in ((x0, x1, z0, z0 + .06), (x0, x1, z1 - .06, z1), (x0, x0 + .06, z0, z1), (x1 - .06, x1, z0, z1)): block(a, b, y0, y1 + .005, c, e, 'metal', (.48, .50, .53), 5., ALL)
    [block(x0, x1, y0, y1 - .03, z - .03, z + .03, 'metal', (.40, .42, .45), 3., '+z-z-y') if d > w else block(x - .03, x + .03, y0, y1 - .03, z0, z1, 'metal', (.40, .42, .45), 3., '+x-x-y') for x, z in (((0, q) for q in np.arange(z0 + 1.2, z1 - .4, 1.4)) if d > w else ((q, 0) for q in np.arange(x0 + 1.2, x1 - .4, 1.4)))]
def mesh(s): # a wall of wire
    A, w, d = fr(s, long_(s)); h = s['y1'] - s['y0']; n = max(1, round(w/2.4)); t = (.62, .64, .67)
    with A:
        for i in range(n + 1): bx(-w/2 + w*i/n + (.03 if i == 0 else -.03 if i == n else 0), 0, 0, .06, h, .06, 'metal', t, 0)
        [bx(0, y, 0, w, .05, .05, 'metal', t, 0, under=True) for y in (.04, h*.5, h - .05)]; nu, nv = round(w/.62), round(h/.62); net([(-w/2, 0, .01), (w/2, 0, .01), (w/2, h, .01), (-w/2, h, .01)], 1, nu, nv, t); net([(w/2, 0, -.01), (-w/2, 0, -.01), (-w/2, h, -.01), (w/2, h, -.01)], 1, nu, nv, t)

# ---------------------------------------------------------------- the old manor
def pillar(s):
    r, h = s['r'], s['y1'] - s['y0']; t = (.92, .90, .86)
    with at(s['x'], s['y0'], s['z']): bx(0, 0, 0, r*2.9, .14, r*2.9, 'marble', t, .02); turn([(r*1.32, .14), (r*1.36, .22), (r*1.1, .30), (r*.98, .36), (r*1.02, 1.4), (r*.86, h - .42), (r*.98, h - .36), (r*.98, h - .30), (r*1.3, h - .16)], 'marble', t, 20, cap=False); bx(0, h - .16, 0, r*2.9, .16, r*2.9, 'marble', t, .02); turn([(r*1.03, h - .40), (r*1.1, h - .38), (r*1.03, h - .36)], 'metal', GILT, 20, cap=False)
def basin(s): # water with a stone boy? no: three bowls, one above the other
    r, h = s['r'], s['y1'] - s['y0']; t = (.88, .87, .82)
    with at(s['x'], s['y0'], s['z']):
        turn([(r, 0), (r*1.0, .10), (r*.95, .16), (r*.95, h - .12), (r*1.03, h - .06), (r*1.03, h), (r*.86, h), (r*.86, h - .16)], 'marble', t, 28, cap=False); disc(0, h - .13, 0, r*.87, 'plain', (.16, .40, .40), 28); turn([(.34, h - .14), (.30, h + .1), (.13, h + .3), (.13, h + .5), (.66, h + .72), (.70, h + .78), (.62, h + .76), (.1, h + .66)], 'marble', t, 18, cap=False); disc(0, h + .73, 0, .6, 'plain', (.30, .56, .54), 18); turn([(.10, h + .7), (.09, h + 1.0), (.34, h + 1.14), (.36, h + 1.18), (.05, h + 1.14), (.05, h + 1.34), (.001, h + 1.42)], 'marble', t, 14)
def grand(s): # the big stairs of the hall, with a red runner and brass rods
    x0, x1, z0, z1 = s['x0'], s['x1'], s['z0'], s['z1']; ya, yb = s['ya'], s['yb']; n = 12; g = (x1 - x0)/n; e = (yb - ya)/n; t = (.90, .88, .84); zc = (z0 + z1)/2
    for i in range(n): a = x0 + g*i; y = ya + e*(i + 1); block(a, x1 if i == n - 1 else a + g, y - e, y, z0, z1, 'marble', shade(t, .94 + .08*(i % 2)), 5., '-x+y'); block(a - .02, a + g, y - .03, y + .002, z0 - .02, z1 + .02, 'marble', t, 5., '-x+y+z-z'); block(a - .024, a + g, y - e, y + .008, zc - .9, zc + .9, 'fabric', (.62, .11, .16), 5., '-x+y'); pipe([(a - .03, y - e + .02, zc - .95), (a - .03, y - e + .02, zc + .95)], .012, 'metal', BRASS, 5)
    for w_, a, sg in (('+z', z1, 1), ('-z', z0, -1)):
        p = [(x0, 0)] + [(x1, 0), (x1, yb)] + [(x0, .0)]; q = [(e_, f) for e_, f in ((x0, 0.), (x1, 0.), (x1, yb), (x0, .18))]; flat([(a_, b, a) for a_, b in (q if sg > 0 else q[::-1])], 'panel', (.88, .85, .79), 5.)
    flat([(x0, 0, z1), (x0, 0, z0), (x1, yb - .2, z0), (x1, yb - .2, z1)], 'plain', (.5, .46, .42), 2.)
    for z in (z0 + .06, z1 - .06):
        turn_at(x0 - .02, 0, z, [(.13, 0), (.13, .12), (.08, .2), (.10, .6), (.07, .95), (.13, 1.05), (.13, 1.12)], 'marble', t, 12); ball(x0 - .02, 1.26, z, .13, None, None, 'metal', GILT, 10, 7)
        for i in range(n): balus(x0 + g*(i + .5), ya + e*(i + 1), z, .84)
        bar((x0, 1.06, z), (x1, yb + 1.0, z), .13, 'grain', (.46, .28, .19), .08)
def balus(x, y, z, h, t=(.92, .90, .86)): turn_at(x, y, z, [(.055, 0), (.055, .06), (.03, .10), (.06, h*.34), (.035, h*.62), (.045, h - .08), (.055, h)], 'marble', t, 7)
def d_chandelier(d):
    with at(d['x'], d['y'], d['z']):
        for y, r, n in ((0, 1.35, 12), (.62, .82, 8)):
            pipe(ring_(r, y, 24), .03, 'metal', GILT, 5, close=True); [pipe([(0, y + .5, 0), (math.cos(a)*r*.6, y + .1, math.sin(a)*r*.6), (math.cos(a)*r, y, math.sin(a)*r)], .018, 'metal', GILT, 4, cap=False) for a in np.linspace(0, 2*PI, n + 1)[:-1]]
            for a in np.linspace(0, 2*PI, n + 1)[:-1]: X, Z = math.cos(a)*r, math.sin(a)*r; cy(X, y + .02, Z, .028, .16, 'plain', (.96, .93, .84), 6); bulb(X, y + .23, Z, .045, (1., .80, .48)); [bulb(X, y - .10 - .08*i, Z, .022, (.92, .95, 1.), 40) for i in range(2)]
        turn([(.02, -.5), (.10, -.4), (.14, -.2), (.05, 0), (.07, .5), (.12, .7), (.04, .9), (.03, 1.3)], 'metal', GILT, 10); pipe([(0, 1.2, 0), (0, 10.5 - d['y'], 0)], .025, 'metal', GILT, 5)

# ---------------------------------------------------------------- the main gate
def basinrim(s):
    A, w, d = turned_(s); h = s['y1'] - s['y0']; t = (.88, .86, .81)
    with A: bx(0, 0, 0, w - .02, h - .10, d - .10, 'marble', shade(t, .92), 0); bx(0, h - .12, 0, w + .02, .13, d + .08, 'marble', t, .04); brd('+z', d/2 - .05, -w/2 + .24, w/2 - .24, .10, h - .20, 0, .03, 'marble', shade(t, 1.06))
def d_nightjar(d): # a bird of bronze that has just opened its wings, on a pillar
    br, dk, hi = (.52, .40, .27), (.36, .28, .20), (.72, .56, .34)
    with at(d['x'], d['y'], d['z']):
        turn([(.34, 0), (.30, .08), (.22, .2), (.20, .72), (.28, .84), (.34, .90)], 'marble', (.88, .86, .81), 16)
        with at(0, .92, 0, .0, tilt=-.35):
            ball(0, .52, 0, .21, .40, .25, 'metal', br, 12, 9); ball(0, .98, .06, .18, .16, .19, 'metal', br, 12, 8); [ball(q*.10, 1.02, .19, .045, None, None, 'plain', (1., .80, .40), 8, 5, g=255) for q in (-1, 1)]; cy_ = [tri(p, [(0, 0)]*3, [(0, 0)]*3, chart(.1, .1), hi, L['metal']) for p in ([(-.05, .96, .22), (.05, .96, .22), (0, .93, .31)], [(.05, .96, .22), (-.05, .96, .22), (0, .99, .24)])]
            [blade((q*.05, .20, -.10), PI + q*.16, -.5, .95, .22, .1, dk, 3, .1, 'metal') for q in (-1, 0, 1)]; [pipe([(q*.08, .16, .04), (q*.10, -.02, .08)], .03, 'metal', dk, 5) for q in (-1, 1)]
            for q in (-1, 1): # wings: three rows of feathers
                for row_, (n, l, w, y, t) in enumerate(((8, 1.45, .24, .0, dk), (7, .98, .22, .05, br), (5, .58, .22, .09, hi))):
                    with twice(): [blade((q*(.12 + .10*i), .66 + .10*i + y, -.02 + .03*row_), q*(PI/2) - q*(-.55 + .16*i), .95 - .06*i, l*(1 - .035*abs(i - 2)), w, .75, t, 3, .06, 'metal') for i in range(n)]
                pipe([(q*.10, .62, .02), (q*.5, 1.05, .0), (q*1.0, 1.42, -.04), (q*1.35, 1.40, -.05)], .07, 'metal', br, 7, taper=.02)
def pylon(s): # a tower beside the gate, like at an old cinema
    x, z, w, d = mid(s); y1 = s['y1']; t = (.92, .84, .68)
    bx(x, 0, z, w, .9, d, 'stone', (.44, .43, .46), .04); bx(x, .9, z, w - .16, y1 - 2.1, d - .16, 'plain', t, 0); [bx(x, y, z, w - .10 + e, .10, d - .10 + e, 'plain', (.20, .50, .46), .01) for y, e in ((y1 - 1.9, .1), (y1 - 1.65, .16), (y1 - 1.4, .22))]
    for i, k in enumerate((1.02, .86, .66)): bx(x, y1 - 1.2 + .42*i, z, w*k, .42, d*k, 'plain', shade(t, 1.02 + .02*i), .03)
    for w_, a, u in (('+z', s['z1'], x), ('-z', s['z0'], -x)):
        for q in (-.55, 0, .55): e = a - .08 if w_[0] == '+' else a + .08; brd(w_, e, u + q - .12, u + q + .12, 1.1, y1 - 2.2, 0, .07, 'plain', shade(t, .86), 'lrt'); brd(w_, e, u + q - .035, u + q + .035, 1.4, y1 - 2.4, .07, .10, 'plain', (.40, 1., .62), 'lrtb', g=255)
def gatesign(s): # the beam that carries the name
    x, z, w, d = mid(s); y0, y1 = s['y0'], s['y1']
    for y in (y0 + .06, y1 - .06):
        for q in (z - d/2 + .06, z + d/2 - .06): bx(x, y - .06, q, w, .12, .12, 'metal', (.20, .22, .25), 0, under=True)
    n = 12
    for i in range(n):
        a, b = x - w/2 + w*i/n, x - w/2 + w*(i + 1)/n
        for q in (z - d/2 + .06, z + d/2 - .06): bar((a, y0 + .1 if i % 2 else y1 - .1, q), (b, y1 - .1 if i % 2 else y0 + .1, q), .06, 'metal', (.26, .28, .31))
    bx(x, y0 + .14, z, w - .4, y1 - y0 - .28, .10, 'plain', (.07, .08, .10), 0)
def d_guard(d): # the box of the guard, all windows, with light inside
    with at(d['x'], d['y'], d['z'], d['a']):
        w, l, h = 2.8, 3.2, 3.0; g = (.22, .46, .38); bx(0, 0, 0, w + .1, .12, l + .1, 'concrete', (.6, .6, .6), .02); bx(0, .12, 0, w, .98, l, 'panel', g, 0); bx(0, 1.06, 0, w + .10, .08, l + .10, 'metal', (.90, .88, .82), .01)
        [bx(x, 1.1, z, .12, 1.36, .12, 'metal', (.92, .90, .85), 0) for x in (-w/2 + .06, w/2 - .06) for z in (-l/2 + .06, 0, l/2 - .06)]; bx(0, 2.46, 0, w, .22, l, 'panel', g, 0); bx(0, 2.66, 0, w + .7, .16, l + .7, 'metal', (.92, .90, .85), .05, under=True); bx(0, 2.80, 0, w + .2, .14, l + .2, 'metal', (.30, .32, .35), .03)
        for w_, a, u in (('+z', l/2 - .06, w/2), ('-z', -l/2 + .06, w/2), ('+x', w/2 - .06, l/2), ('-x', -w/2 + .06, l/2)): rect(w_, a, -u + .1, u - .1, 1.14, 2.46, 'plain', (1., .86, .58), 5., 150); [brd(w_, a, q - .02, q + .02, 1.14, 2.46, 0, .04, 'metal', (.92, .90, .85), '') for q in (-u/2, u/2)]
        bx(-.5, 1.14, .9, .42, .5, .3, 'plain', (.12, .14, .16), .03); bx(.45, 1.14, .2, .5, .62, .36, 'plain', (.20, .16, .15), .1); ball(.45, 1.92, .2, .15, .17, .16, 'plain', (.22, .17, .15), 9, 6); art('+z', l/2, -.62, .62, .50, .86, 'njc', .012, 60); [bulb(q, 2.63, l/2 + .2, .06) for q in (-1, 0, 1)]
def arm(s): # a barrier that is up a little: people walk through below it
    x, z, w, d = mid(s); y = s['y0'] + .07; n = 9
    for i in range(n): a, b = s['x0'] + w*i/n, s['x0'] + w*(i + 1)/n; block(a, b, y - .05, y + .05, z - .035, z + .035, 'plain', (.86, .18, .15) if i % 2 == 0 else (.94, .93, .90), 4., '+z-z+y-y')
    q = s['x1'] - .1 if x < -27.5 else s['x0'] + .1; bx(q, 0, z, .34, 1.12, .34, 'panel', (.94, .72, .20), .04); bulb(q, 1.18, z, .06, (1., .3, .16))
def towerleg(s): turn_at(s['x'], s['y0'], s['z'], [(.40, 0), (.40, .30), (.22, .36), (.20, s['y1'])], 'metal', (.86, .88, .88), 10)
def d_watertower(d): # with the bird of the studio on it
    t = (.90, .90, .87); r = 3.86
    with at(d['x'], d['y'], d['z']):
        lathe(0, 0, [(.5, -1.25), (1.6, -1.0), (2.9, -.45), (r, .4), (r, 3.9), (r*.98, 4.1)], 'panel', t, 28, wrap=9); lathe(0, 0, [(r*1.03, 4.02), (r*.62, 5.1), (.3, 5.46), (.001, 5.5)], 'metal', (.24, .50, .48), 28); [lathe(0, 0, [(r + .02, y), (r + .02, y + .16)], 'plain', (.24, .50, .48), 28) for y in (.55, 3.55)]; ball(0, 5.6, 0, .22, None, None, 'metal', (.24, .5, .48), 10, 6); pipe([(0, 5.6, 0), (0, 7.0, 0)], .03, 'metal', STEEL, 5); bulb(0, 7.05, 0, .13, (1., .22, .16))
        for a in (0, PI): label(0, 0, r + .03, .95, 3.35, 'gate', 1, 14, 200, (1., 1., 1.), a - .95, a + .95)
        cy(0, .30, 0, r + .75, .07, 'worn', (.55, .57, .6), 28, 0, under=True); [pipe(ring_(r + .70, y, 28), .025, 'metal', (.86, .88, .88), 5, close=True) for y in (.85, 1.35)]; [pipe([(math.cos(a)*(r + .70), .36, math.sin(a)*(r + .70)), (math.cos(a)*(r + .70), 1.35, math.sin(a)*(r + .70))], .02, 'metal', (.86, .88, .88), 4, cap=False) for a in np.linspace(0, 2*PI, 29)[:-1]]
        q = 2.7 # the frame between its four legs
        for y0, y1 in ((-10.6, -7.2), (-7.2, -3.8), (-3.8, -.5)):
            for i in range(4):
                a, b = i*PI/2 + PI/4, (i + 1)*PI/2 + PI/4; p, e = [(math.cos(v)*q*1.4142, math.sin(v)*q*1.4142) for v in (a, b)]; bar((p[0], y1, p[1]), (e[0], y1, e[1]), .13, 'metal', (.82, .84, .85)); pipe([(p[0], y0, p[1]), (e[0], y1, e[1])], .03, 'metal', (.72, .74, .76), 4, cap=False); pipe([(e[0], y0, e[1]), (p[0], y1, p[1])], .03, 'metal', (.72, .74, .76), 4, cap=False)
        [pipe([(2.7 + .12, -10.8, 2.7 - q_), (2.7 + .12, .3, 2.7 - q_)], .022, 'metal', (.86, .88, .88), 4, cap=False) for q_ in (.3, .72)]; [pipe([(2.82, y, 2.4), (2.82, y, 1.98)], .013, 'metal', (.86, .88, .88), 4, cap=False) for y in np.arange(-10.5, .2, .42)]
def d_lantern(d): # on its post
    with at(d['x'], d['y'], d['z']): turn([(.10, -.1), (.16, .0), (.20, .05)], 'metal', DARK, 10); cy(0, .05, 0, .17, .42, 'plain', (1., .80, .48), 8, r2=.23, g=255); [pipe([(.18*math.cos(a), .05, .18*math.sin(a)), (.24*math.cos(a), .48, .24*math.sin(a))], .013, 'metal', DARK, 4, cap=False) for a in np.linspace(0, 2*PI, 9)[:-1]]; turn([(.29, .47), (.24, .56), (.09, .68), (.05, .76)], 'metal', DARK, 12); turn_at(0, -d['y'] + .0, 0, [(.17, 0), (.15, .3), (.08, .5)], 'metal', DARK, 10)
def d_streetlamp(d):
    y = 5.2 - d['y']
    with at(d['x'], d['y'], d['z'], d['a']):
        turn([(.20, 0), (.20, .10), (.15, .5), (.10, .6)], 'metal', (.20, .22, .24), 10); pipe([(0, y - .5, 0), (0, y, .10), (0, y + .10, .5), (0, y + .02, 1.25)], .05, 'metal', (.20, .22, .24), 7); bx(0, y - .14, 1.42, .30, .14, .72, 'metal', (.24, .26, .28), .05, under=False); glow(0, y - .15, 1.42, .22, .03, .56, (1., .78, .44))
def d_signpost(d): # where is what? Boards that point along the streets
    P_ = {p['k']: p for p in M['PLACES']}; x, z = d['x'], d['z']; W_ = [('canteen', 'canteen', (.12, .36, .35)), ('camp', 'trailers', (.20, .28, .44)), ('work', 'workshop', (.79, .55, .12)), ('props', 'prophouse', (.15, .17, .21))]
    turn_at(x, 0, z, [(.13, 0), (.13, .16), (.06, .24), (.06, 3.42)], 'metal', DARK, 8); ball(x, 3.5, z, .10, None, None, 'metal', BRASS, 8, 5)
    for i, (k, pic, t) in enumerate(W_): # an arrow of wood with its name on both sides
        p = P_[k]; dx, dz = p['x'] - x, p['z'] - z; a = math.atan2(dx, dz) if abs(dx) + abs(dz) > 8 else 0.; a = round(a/(PI/2))*PI/2 if abs(dx) + abs(dz) > 60 else a
        with at(x, 3.05 - .40*i, z, a - PI/2): # its point is at +x
            gon([(-.24, 0), (1.12, 0), (1.32, .16), (1.12, .32), (-.24, .32)], -.03, .03, 'plain', t); art('+z', .03, -.12, 1.08, .0 + .015, .32 - .015, pic, .006, 60); art('-z', -.03, -1.08, .12, .015, .305, pic, .006, 60)

# ---------------------------------------------------------------- trailers, tent, fire
def container(s):
    x, z, w, d = mid(s); y0, y1 = s['y0'], s['y1']; t = {'red': (.72, .22, .17), 'teal': (.14, .48, .49), 'mustard': (.86, .62, .20)}[s['m'].split('.')[1]]; e = .035
    for f in faces(dict(s, x0=s['x0'] + e, x1=s['x1'] - e, z0=s['z0'] + e, z1=s['z1'] - e, y1=y1 - e), ('+x', '-x', '+z', '-z', '+y')): rect(*f, 'ribs' if f[0] != '+y' else 'worn', t if f[0] != '+y' else shade(t, .7), 5., size=1.3 if f[0] != '+y' else None)
    for a in (s['x0'] + .06, s['x1'] - .06):
        for b in (s['z0'] + .06, s['z1'] - .06): bx(a, y0, b, .12, y1 - y0, .12, 'metal', shade(t, .82), 0)
        [bx(a, y, z, .12, .12, d, 'metal', shade(t, .82), 0, under=True) for y in (y0, y1 - .12)]
    for b in (s['z0'] + .06, s['z1'] - .06): [bx(x, y, b, w, .12, .12, 'metal', shade(t, .82), 0, under=True) for y in (y0, y1 - .12)]
    for q in (-.62, -.22, .22, .62): pipe([(s['x0'] - .02, y0 + .2, z + q), (s['x0'] - .02, y1 - .2, z + q)], .022, 'metal', STEEL, 5); bx(s['x0'] - .03, y0 + 1.0, z + q + .07, .04, .05, .24, 'metal', STEEL, 0)
def truckbed(s): x, z, w, d = mid(s); block(s['x0'], s['x1'], s['y0'], s['y1'], s['z0'], s['z1'], 'plank', (.46, .36, .28), 5., ALL); bx(x, s['y0'] - .22, z, .5, .22, d - .4, 'metal', DARK, 0, under=True)
def ramp(s):
    x0, x1, z0, z1 = s['x0'], s['x1'], s['z0'], s['z1']; ya, yb = s['ya'], s['yb']; y = lambda z: ya + (yb - ya)*(z - z0)/(z1 - z0); g = SIZE['worn']; p = lambda e, d_=0.: [(x0, y(z1) + d_, z1), (x1, y(z1) + d_, z1), (x1, y(z0) + d_, z0), (x0, y(z0) + d_, z0)]; flat(p(0), 'worn', (.66, .68, .70), 5.); flat(p(0, -.08)[::-1], 'metal', (.4, .41, .43), 3.)
    for x in (x0 + .03, x1 - .03): bar((x, y(z0) - .02, z0), (x, y(z1) + .03, z1), .10, 'metal', (.95, .73, .20), .08)
    [block(x0 + .1, x1 - .1, y(z) - .01, y(z) + .02, z - .02, z + .02, 'metal', (.80, .82, .84), 3.) for z in np.linspace(z0 + .3, z1 - .3, 12)]
def buffet(s): # a long table under a white cloth
    A, w, d = fr(s, 's'); h = s['y1'] - s['y0']
    with A: bx(0, h - .02, 0, w + .02, .025, d + .02, 'fabric', (.95, .94, .91), .008); [curtain(-w/2, w/2, .02, h - .01, d/2, (.93, .92, .89), .03, .5)]; [rect(q, e, -d/2, d/2, .02, h, 'fabric', (.90, .89, .86)) for q, e in (('+x', w/2), ('-x', -w/2))]; rect('-z', -d/2, -w/2, w/2, .02, h, 'fabric', (.90, .89, .86))
def firering(s):
    A, w, d = turned_(s); q = int(hs(s['x0'], s['z0'])*900)
    with A: rockball(0, -.05, 0, w*.60, .30, d*.66, q + 5, .10, 'stone', shade((.50, .49, .50), .8 + .4*hs(q)), 1, -.4)
def d_campfire(d):
    with at(d['x'], d['y'], d['z']): [bar((math.cos(a)*.48, .05, math.sin(a)*.48), (math.cos(a)*-.05, .34, math.sin(a)*-.05), .11, 'bark', shade((.40, .28, .20), .7 + .1*i)) for i, a in enumerate(np.linspace(0, 2*PI, 7)[:-1])]; disc(0, .02, 0, .55, 'plain', (.12, .10, .09), 12); [bulb(math.cos(i*2.4)*.05*i, .06, math.sin(i*2.4)*.05*i, .06, (1., .40, .12)) for i in range(8)]; flame(0, .12, 0, .30, .82, 9, 5)
def d_steps(d):
    with at(d['x'], d['y'], d['z'], d['a']): [bx(0, 0, .15 - .3*i + .3, .9, .2*(i + 1), .3, 'worn', (.62, .64, .67), .01) for i in range(2)]
def d_lights(d): # a string of bulbs from pole to pole
    p = [np.array([a, d['y'], b]) for a, b in d['to']]
    for a, b in zip(p, p[1:]):
        l = float(np.linalg.norm(b - a)); n = max(6, int(l/.95)); f = lambda k: tuple(a + (b - a)*k + np.array([0, -4*k*(1 - k)*min(.75, l*.045), 0])); pipe([f(k) for k in np.linspace(0, 1, n//2 + 1)], .012, 'plain', (.08, .08, .09), 3, cap=False)
        for i in range(n): x, y, z = f((i + .5)/n); bulb(x, y - .09, z, .055, (1., .78, .46)); cy(x, y - .06, z, .022, .06, 'plain', (.08, .08, .09), 5, top=False)
def d_tent(d): # white cloth on six poles, three peaks
    x0, x1, z0, z1, y0, y1 = d['x0'], d['x1'], d['z0'], d['z1'], d['y0'], d['y1']; n = 2; g = (x1 - x0)/n; t = (.95, .94, .90); zc = (z0 + z1)/2; e = .46
    for i in range(n):
        a, b = x0 + g*i, x0 + g*(i + 1); xc = (a + b)/2; top_ = (xc, y1 + .5, zc); m = 6
        with twice():
            for p, q in (((a, z1), (b, z1)), ((b, z1), (b, z0)), ((b, z0), (a, z0)), ((a, z0), (a, z1))):
                c = chart(g, 5., 5.)
                for j in range(m): # the cloth hangs a little between its edge and the top
                    k0, k1 = j/m, (j + 1)/m; f = lambda s_, k: (p[0] + (q[0] - p[0])*s_ + (xc - p[0] - (q[0] - p[0])*s_)*k, y0 + (top_[1] - y0)*(k**1.45), p[1] + (q[1] - p[1])*s_ + (zc - p[1] - (q[1] - p[1])*s_)*k); v = [f(0, k0), f(1, k0), f(1, k1), f(0, k1)]; st = [(0, k0*4), (g, k0*4), (g*(1 - k1*.4), k1*4), (g*k1*.4, k1*4)]; quad(v, [(u/.8, w/.8) for u, w in st], st, c, shade(t, .96 if (p[0] == q[0]) else 1.), L['fabric']) if j < m - 1 else tri([v[0], v[1], top_], [(0, 0), (g, 0), (g/2, 1)], st[:3], c, t, L['fabric'])
    for (a, b), (c, e_) in (((x0, z1), (x1, z1)), ((x1, z1), (x1, z0)), ((x1, z0), (x0, z0)), ((x0, z0), (x0, z1))): # its edge hangs down in waves
        l = math.hypot(c - a, e_ - b); m = round(l/.8); ux, uz = (c - a)/l, (e_ - b)/l
        with twice():
            for j in range(m): p = lambda s_, y: (a + ux*s_*l, y, b + uz*s_*l); flat([p((j + .08)/m, y0 - .22), p((j + .5)/m, y0 - .34), p((j + .92)/m, y0 - .22), p((j + 1)/m, y0), p(j/m, y0)], 'fabric', t if j % 2 else (.16, .46, .46))
def camperlid(s): # a round roof
    x, z, w, d = mid(s); t = {'navy': (.20, .28, .46), 'silver': (.84, .86, .88)}[s['camperlid']]; n = 8; y0, y1 = s['y0'], s['y1']; r = [(d/2 + .05, y0 - .02), (d/2 + .05, y0 + .05), (d/2 - .06, y0 + .17), (d/2 - .3, y0 + .26), (0, y0 + .32), (-d/2 + .3, y0 + .26), (-d/2 + .06, y0 + .17), (-d/2 - .05, y0 + .05), (-d/2 - .05, y0 - .02)]
    with at(x, 0, z, PI/2): loft([(-w/2 - .05, [(-a, b) for a, b in r][::-1][::-1]), (w/2 + .05, [(-a, b) for a, b in r][::-1][::-1])], 'panel', t, caps='+-')
    rect('-y', y0 - .001, s['x0'] + .14, s['x1'] - .14, s['z0'] + .14, s['z1'] - .14, 'plain', (.94, .92, .86), 5.); bx(x + 1.6, y0 + .28, z, .8, .24, .8, 'plain', (.86, .86, .84), .06); pipe([(x - 3., y0 + .3, z), (x - 3., y0 + 1.1, z)], .02, 'metal', STEEL, 4)
CAMP = dict(cream=((.95, .90, .78), (.80, .28, .20)), teal=((.20, .54, .54), (.95, .90, .80)), rust=((.80, .42, .24), (.96, .90, .78)), navy=((.20, .28, .46), (.94, .74, .28)), silver=((.84, .86, .88), (.86, .30, .40)))
def tyres_(l, w, zs, r=.34): [tyre(sx*(w/2 - .13), r, z, r, .22, n=12) for sx in (-1, 1) for z in zs]
def d_camper(d): # what a trailer has outside: wheels, a stripe, a star. Its walls and its floor are drawn as walls. Long along x
    a, b = CAMP[d['c']]; w, l = 3.2, 9.
    with at(d['x'], 0, d['z'], d['a']):
        for z, w_, e in ((w/2, '+z', 1), (-w/2, '-z', -1)):
            for u0, u1 in (((-4.5, -.9), (.2, 4.5)) if e > 0 else ((-4.5, 4.5),)): brd(w_, z, u0, u1, .62, .80, 0, .02, 'plain', b); brd(w_, z, u0, u1, .50, .55, 0, .02, 'plain', b); brd(w_, z, u0, u1, 2.84, 2.90, 0, .03, 'metal', (.86, .87, .88))
        for x in (1.3, 2.1):
            for z in (-w/2 + .1, w/2 - .1):
                with at(x, .33, z, PI/2): tyre(0, 0, 0, .33, .22, n=12)
        [bx(x, 0, z, .10, .14, .10, 'metal', DARK, 0) for x in (-4.2, 4.2) for z in (-1.3, 1.3)]; bx(-5.0, .20, 0, 1.0, .10, .12, 'metal', DARK, 0, under=True); bx(-5.2, 0, 0, .16, .24, .16, 'metal', DARK, 0); star(-.32, 2.62, w/2 + .012, .13, (.98, .80, .34), 90)
        [bx(-.35, 0, w/2 + .16 + .3*(1 - i), .95, .15*(i + 1), .3, 'worn', (.62, .64, .67), .01) for i in range(2)]; ax, aw = -.35, 1.7; pts = [(w/2 + .02, 2.66), (w/2 + 1.15, 2.30)]
        for i in range(6): q0, q1 = ax - aw/2 + aw*i/6, ax - aw/2 + aw*(i + 1)/6; [flat(p, 'fabric', (b, (.95, .92, .85))[i % 2]) for p in ([(q0, pts[1][1], pts[1][0]), (q1, pts[1][1], pts[1][0]), (q1, pts[0][1], pts[0][0]), (q0, pts[0][1], pts[0][0])], [(q1, pts[1][1] - .01, pts[1][0]), (q0, pts[1][1] - .01, pts[1][0]), (q0, pts[0][1] - .01, pts[0][0]), (q1, pts[0][1] - .01, pts[0][0])])]
        [pipe([(ax + q*aw/2, 1.7, w/2 + .02), (ax + q*aw/2, pts[1][1], pts[1][0])], .014, 'metal', STEEL, 4) for q in (-1, 1)]
def d_trailer(d): # one that is locked: long along x when a = 0, its door on the south side
    a, b = CAMP[d['c']]; w, l, h = 2.6, 8.2, 3.05
    with at(d['x'], 0, d['z'], d['a']):
        r = lambda e, up: [(-w/2 + e, .34 + up), (w/2 - e, .34 + up), (w/2, .62), (w/2, h - .42), (w/2 - .12 - e*.4, h - .16 - e*.3), (w/2 - .46, h - e*.4), (-w/2 + .46, h - e*.4), (-w/2 + .12 + e*.4, h - .16 - e*.3), (-w/2, h - .42), (-w/2, .62)]
        with at(0, 0, 0, PI/2): loft([(-l/2, [(x*.90, .5 + (y - .5)*.90) for x, y in r(.1, .06)]), (-l/2 + .30, r(.06, 0)), (l/2 - .30, r(.06, 0)), (l/2, [(x*.90, .5 + (y - .5)*.90) for x, y in r(.1, .06)])], 'panel', lambda j, i: a if j not in (1, 9, 0) else b, caps='+-')
        for z, w_ in ((w/2, '+z'), (-w/2, '-z')):
            brd(w_, z, -l/2 + .3, l/2 - .3, .66, .84, 0, .015, 'plain', b); brd(w_, z, -l/2 + .3, l/2 - .3, .92, .96, 0, .015, 'plain', b); s = 1 if w_ == '+z' else -1
            for u in ((-2.9, 1.1, 2.9) if s > 0 else (-2.6, -.4, 1.8)): lit = hs(u, d['x']) > .45; frame_(w_, z, u - .52, u + .52, 1.42, 2.12, .05, -.01, .04, 'metal', (.90, .90, .88)); rect(w_, z + .012*s, u - .52, u + .52, 1.42, 2.12, 'plain', (1., .80, .48) if lit else (.16, .22, .28), 5., 190 if lit else 0); [brd(w_, z, u + q, u + q + .2, 1.42, 2.12, .012, .03, 'fabric', shade(b, 1.1), '') for q in (-.52, .32)]
        brd('+z', w/2, -1.42, -.62, .42, 2.36, 0, .03, 'panel', shade(a, 1.06)); star(-1.02, 1.92, w/2 + .03, .17, (.98, .80, .34), 90); brd('+z', w/2, -.76, -.70, 1.2, 1.4, .03, .07, 'metal', BRASS); [bx(-1.02, 0, w/2 + .15 + .28*(1 - i), .9, .18*(i + 1), .28, 'worn', (.62, .64, .67), .01) for i in range(2)]; bx(-1.02, 2.46, w/2 + .10, .26, .10, .16, 'metal', DARK, .02); bulb(-1.02, 2.44, w/2 + .12, .05)
        for x in (.9, 1.7):
            for z in (-w/2 + .06, w/2 - .06):
                with at(x, .33, z, PI/2): tyre(0, 0, 0, .33, .22, n=12)
            [brd(w_, z, x - .42, x + .42, .30, .72, -.02, .02, 'plain', (.10, .10, .11), 't') for z, w_ in ((w/2, '+z'), (-w/2, '-z'))]
        [bx(x, 0, z, .10, .38, .10, 'metal', DARK, 0) for x in (-3.6, 3.6) for z in (-1., 1.)]; bx(-4.6, .34, 0, 1.0, .10, .12, 'metal', DARK, 0, under=True); bx(1.6, h - .02, 0, .8, .2, .7, 'plain', (.86, .86, .84), .06)

# ---------------------------------------------------------------- cars and trucks. Their front looks along a
PAINT = dict(rust=(.74, .34, .20), cream=(.94, .88, .72), mint=(.56, .80, .68), navy=(.15, .21, .38), mustard=(.90, .66, .20), red=(.74, .14, .13), teal=(.12, .46, .48), white=(.92, .91, .88))
CHROME = (.84, .86, .88)
def d_car(d): # 4.3 m long, from the time when cars had fins
    t = PAINT[d['c']]; t2 = (.94, .91, .84) if d['c'] in ('mint', 'red', 'teal', 'navy') else shade(t, .92)
    with at(d['x'], d['y'], d['z'], d['a']), shiny(2):
        with fine(-.86, .86, .2, .9, -2.1, 2.1, 'plain', t):
            st = [(-2.13, .70, .42, .66, .10), (-2.06, .82, .32, .80, .10), (-1.60, .87, .26, .86, .09), (-.6, .88, .24, .88, .07), (.7, .88, .24, .87, .07), (1.5, .86, .26, .83, .10), (1.98, .80, .32, .76, .12), (2.10, .68, .42, .64, .12)]
            loft([(z, ring(w, b, h, c, .08)) for z, w, b, h, c in st], 'plain', lambda j, i: t if j not in (0,) else (.08, .08, .09), caps='+-')
            for sx in (-1, 1): # fins, a line of chrome, doors, handles
                w_ = '+x' if sx > 0 else '-x'; f = lambda z: -z if sx > 0 else z; frus(sx*.80 - .05, sx*.80 + .05, -2.04, -.7, .82, sx*.82 - .015, sx*.82 + .015, -2.10, -1.7, 1.0, 'plain', t); a, b = sorted((f(-1.9), f(1.86))); brd(w_, sx*.876, a, b, .60, .635, 0, .016, 'metal', CHROME)
                a, b = sorted((f(-1.95), f(-.4))); brd(w_, sx*.872, a, b, .64, .80, 0, .0115, 'plain', t2, '')
                for z in (.62, -.36): a, b = sorted((f(z - .006), f(z + .006))); brd(w_, sx*.878, a, b, .30, .86, 0, .004, 'plain', shade(t, .4), '')
                a, b = sorted((f(-.28), f(-.12))); brd(w_, sx*.878, a, b, .72, .75, 0, .03, 'metal', CHROME)
                for z in (-1.36, 1.32): # the wheel in its dark arch
                    q = [(z*(-1 if sx > 0 else 1)*0 + math.cos(e)*.40, .33 + math.sin(e)*.40) for e in np.linspace(-.25, PI + .25, 12)]; c = chart(.8, .5, 3.); p = [(sx*.885, y, z + (u if sx < 0 else -u)) for u, y in q]; [tri([p[0], p[i], p[i + 1]], [(0, 0)]*3, [(0, 0)]*3, c, (.05, .05, .055), L['plain']) for i in range(1, 11)]; tyre(sx*.80, .32, z, .32, .19, hub=CHROME, n=14); disc_x(sx*.905, .32, z, .10, t2, sx)
            for z, sg in ((2.10, 1), (-2.10, -1)): bx(0, .34, z, 1.72, .11, .10, 'metal', CHROME, .04, under=True); [bx(q, .30, z + .05*sg, .08, .20, .07, 'metal', CHROME, .02) for q in (-.4, .4)]
            bx(0, .50, 2.07, .96, .16, .05, 'metal', (.34, .35, .37), .01); [bx(q, .50, 2.095, .025, .16, .03, 'metal', CHROME, 0) for q in np.linspace(-.42, .42, 8)]
            for q in (-1, 1): knob(q*.62, .60, 2.02, .105, .10, 'metal', CHROME, 12); knob(q*.62, .60, 2.10, .085, .03, 'plain', (1., .95, .82), 12, 170); bx(q*.66, .60, -2.12, .24, .11, .05, 'plain', (.86, .10, .08), .02, g=130)
            bx(0, .44, -2.12, .40, .14, .02, 'plain', (.92, .90, .84), 0); [bar((-.3 + .5*q, .885, .92), (.10 + .5*q, .93, 1.02 - .12), .02, 'plain', (.1, .1, .1)) for q in (0, 1)]
        with fine(-.7, .7, .86, 1.4, -1.0, .8, 'plain', shade(t2, .6)): # the cabin: glass all around, a light roof
            B0, B1, y0, y1 = (.76, -1.16, .90), (.62, -.80, .36), .86, 1.38; g = (.10, .15, .19)
            pb = [(-B0[0], B0[2]), (B0[0], B0[2]), (B0[0], B0[1]), (-B0[0], B0[1])]; pt_ = [(-B1[0], B1[2]), (B1[0], B1[2]), (B1[0], B1[1]), (-B1[0], B1[1])]
            for i in range(4): a, b = pb[i], pb[(i + 1) % 4]; c_, e = pt_[(i + 1) % 4], pt_[i]; q = [(a[0], y0, a[1]), (b[0], y0, b[1]), (c_[0], y1, c_[1]), (e[0], y1, e[1])]; flat(q, 'plain', t2); glass(q, g, .012, .07 if i % 2 == 0 else .10)
            for sx in (-1, 1): bar((sx*.765, .87, -.16), (sx*.645, 1.37, -.16), .045, 'metal', CHROME)
            loft([(-.86, ring(.60, 1.36, 1.40, .03)), (-.72, ring(.64, 1.36, 1.45, .05)), (.22, ring(.64, 1.36, 1.45, .05)), (.40, ring(.60, 1.35, 1.39, .03))], 'plain', t2, caps='+-')
def disc_x(x, y, z, r, t, sx, n=10): # a round spot that looks to the side
    c = chart(2*r, 2*r, 3.)
    for i in range(n): a, b = 2*PI*i/n, 2*PI*(i + 1)/n; p = [(x, y, z), (x, y + r*math.sin(a), z - sx*r*math.cos(a)), (x, y + r*math.sin(b), z - sx*r*math.cos(b))]; tri(p, [(0, 0)]*3, [(r, r), (r + r*math.cos(a), r + r*math.sin(a)), (r + r*math.cos(b), r + r*math.sin(b))], c, t, L['plain'])
def cab(t, w, z0, z1, h, y0=.0): # the front of a truck, its nose at z1
    zc = (z0 + z1)/2; l = z1 - z0
    with fine(-w, w, .3, h - .1, z0, z1, 'plain', t):
        loft([(z0, ring(w, .42, h, .10)), (z1 - .62, ring(w, .42, h, .12)), (z1 - .16, ring(w - .02, .42, h - .62, .10)), (z1, ring(w - .08, .46, 1.20, .10))], 'plain', lambda j, i: t if j else (.1, .1, .11), caps='+-')
        n = np.array([0, .46, 1.]); a, b = (z1 - .155, 1.32), (z1 - .60, h - .22); glass([(-w + .14, a[1], a[0] + .03), (w - .14, a[1], a[0] + .03), (w - .20, b[1], b[0] + .02), (-w + .20, b[1], b[0] + .02)], (.10, .15, .19), .03)
        for sx in (-1, 1):
            w_ = '+x' if sx > 0 else '-x'; f = lambda q: -q if sx > 0 else q; u0, u1 = sorted((f(z0 + .52), f(z1 - .72))); brd(w_, sx*w, u0, u1, 1.42, h - .34, 0, .02, 'plain', (.12, .17, .21), 'lrtb'); u0, u1 = sorted((f(z0 + .42), f(z1 - .62))); [brd(w_, sx*w, u, u + .015, .62, h - .2, 0, .006, 'plain', shade(t, .4), '') for u in (u0, u1)]; u0, u1 = sorted((f(z0 + .5), f(z0 + .68))); brd(w_, sx*w, u0, u1, 1.18, 1.22, 0, .04, 'metal', CHROME)
            pipe([(sx*(w - .02), 2.2, z1 - .66), (sx*(w + .20), 2.2, z1 - .52), (sx*(w + .20), 1.75, z1 - .52)], .016, 'metal', DARK, 4); bx(sx*(w + .20), 1.62, z1 - .52, .22, .40, .07, 'plain', (.10, .10, .11), .03, under=True); bx(sx*(w - .34), .62, z1 - .02, .34, .22, .08, 'metal', CHROME, .03); bx(sx*(w - .34), .65, z1 + .03, .28, .16, .04, 'plain', (1., .94, .80), .02, g=170); bx(sx*(w - .34), .88, z1 - .03, .26, .06, .07, 'plain', (1., .58, .16), .01, g=110)
        bx(0, .34, z1 - .02, 2*w - .02, .24, .22, 'metal', (.26, .27, .29), .05, under=True); [bx(0, .70 + .11*i, z1 - .02, 2*w - 1.3, .05, .06, 'metal', (.16, .16, .18), 0) for i in range(4)]; bx(0, h - .02, zc - .3, 1.5, .10, .5, 'plain', shade(t, .9), .04); [bulb(q, h + .10, z1 - .72, .04, (1., .62, .2)) for q in (-.6, 0, .6)]
def d_truck(d, l=9.2): # the box is 6.6 m long
    t = PAINT[d['c']]; b = (.93, .92, .89) if d['c'] != 'white' else (.90, .89, .86); big = 'lp' in d; st = t if d['c'] != 'white' else (.14, .46, .46)
    with at(d['x'], d['y'], d['z'], d['a']), shiny(1):
        cab(t, 1.10, 2.25, 4.56, 2.78); z0, z1, w, y0, y1 = -4.58, 1.98, 1.22, .92, 3.88
        with fine(-w, w, y0, y1, z0, z1, 'ribs', b):
            block(-w, w, y0, y1, z0, z1, 'panel', b, 5., ALL)
            for sx in (-1, 1):
                w_ = '+x' if sx > 0 else '-x'; f = lambda q: -q if sx > 0 else q; u0, u1 = sorted((f(z0), f(z1))); brd(w_, sx*w, u0, u1, y0, y0 + .12, 0, .03, 'metal', (.55, .57, .6), 'tb'); brd(w_, sx*w, u0, u1, y1 - .10, y1, 0, .03, 'metal', (.55, .57, .6), 'b'); [brd(w_, sx*w, q, q + .08, y0, y1, 0, .03, 'metal', (.55, .57, .6)) for q in (u0, u1 - .08)]
                brd(w_, sx*w, u0 + .1, u1 - .1, 1.30, 1.62, 0, .008, 'plain', st, ''); brd(w_, sx*w, u0 + .1, u1 - .1, 1.70, 1.76, 0, .008, 'plain', st, ''); m = (u0 + u1)/2; art(w_, sx*w, m - 1.75, m + 1.75, 2.02, 3.28, 'njc', .012, 0)
            for q in (-.6, .6): brd('-z', z0, q - .58, q + .58, y0 + .14, y1 - .12, 0, .02, 'panel', shade(b, .96)); pipe([(q*.35, y0 + .1, z0 - .05), (q*.35, y1 - .1, z0 - .05)], .02, 'metal', STEEL, 5)
        bx(0, .56, -1.1, 1.5, .34, 6.6, 'metal', (.15, .16, .17), 0, under=True); [bx(sx*.92, .42, -.9, .34, .44, 1.2, 'metal', (.42, .43, .46), .04, under=True) for sx in (-1, 1)]; bx(0, .48, -4.52, 2.3, .16, .12, 'metal', (.80, .24, .18), 0, under=True); [bx(sx*.95, .68, -4.6, .26, .10, .05, 'plain', (.9, .1, .08), .01, g=130) for sx in (-1, 1)]
        [tyre(sx*.98, .46, z, .46, .28, hub=(.80, .80, .78), n=14) for sx in (-1, 1) for z in (3.35, -2.5, -3.5)]
def d_truckcab(d):
    with at(d['x'], d['y'], d['z'], d['a']), shiny(1): cab(PAINT[d['c']], 1.14, -1.05, 1.10, 2.74); [tyre(sx*.98, .46, .15, .46, .28, hub=(.80, .80, .78), n=14) for sx in (-1, 1)]; bx(0, .56, -5., 1.4, .285, 9.6, 'metal', (.15, .16, .17), 0, under=True); [tyre(sx*.98, .43, z, .43, .28, hub=(.80, .80, .78), n=14) for sx in (-1, 1) for z in (-7.2, -8.2)]
def d_tourbus(d): # for the guests of the studio
    a, b = (.93, .90, .80), (.16, .50, .48); w, l, h = 1.25, 9.0, 3.25
    with at(d['x'], 0, d['z'], d['a']), shiny(1), fine(-w, w, .3, h, -l/2, l/2, 'panel', a):
        r = lambda k=1., e=.0: [(-w*k + .1, .36), (w*k - .1, .36), (w*k, .5), (w*k, 1.3), (w*k - .03 - e, h - .42), (w*k - .22 - e, h - .10), (w*k - .5 - e, h), (-w*k + .5 + e, h), (-w*k + .22 + e, h - .10), (-w*k + .03 + e, h - .42), (-w*k, 1.3), (-w*k, .5)]
        loft([(-l/2, r(.93, .05)), (-l/2 + .25, r()), (l/2 - .45, r()), (l/2, r(.92, .08))], 'panel', lambda j, i: b if j in (1, 2, 10, 11, 0) else a, caps='+-')
        for sx in (-1, 1):
            w_ = '+x' if sx > 0 else '-x'; f = lambda q: -q if sx > 0 else q
            for i in range(7): u0, u1 = sorted((f(-l/2 + .5 + i*1.14), f(-l/2 + 1.52 + i*1.14))); lit = 0; brd(w_, sx*(w - .015), u0, u1, 1.52, 2.62, 0, .02, 'plain', (.13, .19, .22) if i % 3 else (.86, .70, .44), 'lrtb', g=0 if i % 3 else 90)
            u0, u1 = sorted((f(-l/2 + .3), f(l/2 - .5))); brd(w_, sx*w, u0, u1, 1.30, 1.36, 0, .02, 'metal', CHROME); m = (u0 + u1)/2; art(w_, sx*w, m - 1.1, m + 1.1, .62, 1.20, 'njc', .012, 0)
            [tyre(sx*(w - .16), .46, z, .46, .26, hub=CHROME, n=14) for z in (2.9, -2.7)]; bx(sx*.80, .70, l/2 + .0, .34, .26, .06, 'plain', (1., .94, .80), .02, g=170); bx(sx*.9, .8, -l/2, .2, .3, .05, 'plain', (.9, .1, .08), .02, g=130)
        glass([(-w*.84, 1.42, l/2 + .02), (w*.84, 1.42, l/2 + .02), (w*.80, h - .5, l/2 + .02), (-w*.80, h - .5, l/2 + .02)], (.10, .15, .18), .02); art('+z', l/2, -.7, .7, h - .42, h - .14, 'gate', .035, 200); bx(0, .36, l/2, 2*w - .1, .20, .16, 'metal', CHROME, .05, under=True); bx(0, .36, -l/2, 2*w - .1, .20, .16, 'metal', CHROME, .05, under=True)

# ---------------------------------------------------------------- signs
SIGNS = dict(saloon='saloon', sheriff='sheriff', bank='bank', store='store', livery='livery', comet='diner', open='open', arcade='arcade', martini='cocktail', sideb='records', suds='laundry', screenn='tvs', mothsv='astor', marquee='cinema', hotelv='hotel', arrow='arrow', fresh='fresh', frozen='frozen', tinsj='tinned', bakery='bakery', corner='corner', exit='exit', nightjar='gate', crew='crewn', canteen='canteen')
def d_sign(d): # y is its middle
    n, w, h = SIGNS[d['pic']], d['w'], d['h']; neon = d.get('neon'); two = d.get('both'); wood = n in ('saloon', 'sheriff', 'bank', 'store', 'livery'); g = 255 if neon else 0; lay, u0, v0, u1, v1 = CELLS[n]; ratio = (u1 - u0)/(v1 - v0); W_ = min(w, h*ratio) if neon else w; H_ = W_/ratio if neon and W_ < w - .01 else h
    if n in ('canteen', 'corner'): g = 150
    with at(d['x'], d['y'], d['z'], d['a']):
        t = .10 if not wood else .07
        with fine(-w/2, w/2, -h/2, h/2, -t if two else 0, t, 'plain', (.10, .10, .12)): bx(0, -h/2 - .04, 0 if two else t/2, w + .08, h + .08, t*2 if two else t, 'grain' if wood else 'metal', (.34, .23, .17) if wood else (.12, .12, .14), .02, under=True)
        for w_, a in ((('+z', t),) + ((('-z', -t),) if two else ())): e = a + (.012 if a > 0 else -.012); rect(w_, e, -W_/2, W_/2, -H_/2, H_/2, lay, (1., 1., 1.), 5., g, uv=[(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
        if d.get('hang'): [pipe([(q*w*.4, h/2, 0), (q*w*.4, 10.4 - d['y'], 0)], .012, 'metal', DARK, 4, cap=False) for q in (-1, 1)]
        elif not two and not wood and w > 3: [pipe([(q*w*.4, h/2, t/2), (q*w*.4, h/2 + .35, -.25)], .025, 'metal', DARK, 5) for q in (-1, 1)]
        if n in ('astor', 'hotel'): [pipe([(-w/2 - .30, q, 0), (w/2, q, 0)], .05, 'metal', DARK, 5) for q in (-h/2 + .2, h/2 - .2)]
        if n in ('saloon', 'livery', 'store'): [pipe([(q, h/2, .05), (q, h/2 + .14, .30), (q, h/2 + .05, .52)], .016, 'metal', DARK, 5) for q in np.linspace(-w/2 + .8, w/2 - .8, 3)]; [(turn_dn(q, h/2 + .08, .52)) for q in np.linspace(-w/2 + .8, w/2 - .8, 3)]
def turn_dn(x, y, z): lathe(x, z, [(.13, y - .12), (.06, y), (.02, y + .04)], 'metal', (.18, .30, .28), 9); bulb(x, y - .09, z, .05)
