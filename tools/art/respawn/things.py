"""Everything in the city that is not a wall: cars, trucks, boats, trains, sacks, seats, machines, tents, signs. All of it is our own design.
BOX, ROUND and DECO say who draws a solid with a certain word on it, or a thing from the list DECOR. Who gives back False only added something: the plain shape is drawn too."""
from draw import *
PAINT = dict(cream=(.93, .88, .78), black=(.15, .15, .16), rose=(.76, .22, .28), saffron=(.94, .60, .15), teal=(.12, .48, .48), indigo=(.16, .24, .54), red=(.68, .16, .13), blue=(.15, .29, .54), green=(.16, .42, .28), white=(.93, .92, .88), ochre=(.86, .62, .28))
DARK, CHROME, STEEL, TIMBER, RUBBER, GLASS = (.15, .14, .14), (.82, .80, .76), (.50, .52, .53), (.62, .46, .32), (.11, .11, .11), (.10, .13, .17)
dice = lambda *q: np.random.default_rng(int(abs(sum(v*k for v, k in zip(q, (31.7, 17.3, 7.1, 3.3))) + 9000)*10)); lighter = lambda t, k=.35: tuple(q + (1 - q)*k for q in t)
FULL = [(0, 0), (1, 0), (1, 1), (0, 1)]; cell = lambda i, nx, ny: [(i % nx/nx, 1 - (i//nx + 1)/ny), ((i % nx + 1)/nx, 1 - (i//nx + 1)/ny), ((i % nx + 1)/nx, 1 - i//nx/ny), (i % nx/nx, 1 - i//nx/ny)] # one picture out of a sheet
BAND = lambda j: [(.5, .4375 - j*.0625), (1., .4375 - j*.0625), (1., .5 - j*.0625), (.5, .5 - j*.0625)]; SIDE, BACK, FRONT, STRIPES = cell(0, 2, 2), cell(1, 2, 2), cell(2, 2, 2), [(.5, 0), (1, 0), (1, .25), (.5, .25)]
BILL = dict(tyres=0, fans=1, cola=2, talkies=3, fair=4, dhaba=5); FILMS = [cell(12 + i, 4, 4) for i in range(4)]
NAMES = {n: i for i, n in enumerate(['Fort', 'Station', 'Mill', 'Talkies', 'Fair', 'Truck stop', 'Lake palace', 'Ghats', 'Observatory', 'Caravan yard', 'Kilns', '1', '2', '3', '4', 'clock'])}
def part(p, u0, u1, v0, v1): # a piece of a four-cornered face, from its bottom left corner
    a, b, c, d = [np.array(q, float) for q in p]; f = lambda u, v: (a*(1 - u) + b*u)*(1 - v) + (d*(1 - u) + c*u)*v; return [f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)]
def out(p, e): n = np.cross(np.array(p[1]) - p[0], np.array(p[2]) - p[0]); n = n/(np.linalg.norm(n) or 1)*e; return [np.array(q) + n for q in p]
def sides(x0, x1, z0, z1, y0, X0, X1, Z0, Z1, y1): return {'+x': [(x1, y0, z1), (x1, y0, z0), (X1, y1, Z0), (X1, y1, Z1)], '-x': [(x0, y0, z0), (x0, y0, z1), (X0, y1, Z1), (X0, y1, Z0)], '+z': [(x0, y0, z1), (x1, y0, z1), (X1, y1, Z1), (X0, y1, Z1)], '-z': [(x1, y0, z0), (x0, y0, z0), (X0, y1, Z0), (X1, y1, Z0)]}
def beam(p, q, w, lay, t, d=3., big=None): # a square bar from one point to another
    p, q = np.array(p, float), np.array(q, float); f = q - p; l = np.linalg.norm(f); f /= l; u = np.cross(f, (0, 1, 0) if abs(f[1]) < .95 else (1, 0, 0)); u /= np.linalg.norm(u); v = np.cross(u, f); c = chart(w*4, l, d, big or w); k = SIZE.get(lay, 1.); r = [(-u - v), (u - v), (u + v), (-u + v)]
    for j in range(4):
        a, b = r[j]*w/2, r[(j + 1) % 4]*w/2; s = [(j*w, 0), (j*w + w, 0), (j*w + w, l), (j*w, l)]; e = [p + b, p + a, q + a, q + b]; e = e if np.dot(np.cross(e[1] - e[0], e[2] - e[0]), a + b) > 0 else e[::-1]; quad([tuple(x) for x in e], [(a_/k, b_/k) for a_, b_ in s], s, c, t, L[lay])
def up(rings, lay, t, d=5., cap=True, **o): # like loft, but standing: [(height, [(x, z), ...])], counter-clockwise from above when z points down the page is handled here
    with at(0, 0, 0): n = len(P); loft([(y, [(x, -z) for x, z in r]) for y, r in rings], lay, t, d, '+' if cap else '', **o)
    for i in range(n, len(P)): x, y, z = P[i]; P[i] = (x, z, -y)
square = lambda a, b: [(-a, b), (a, b), (a, -b), (-a, -b)]
def oval(a, b, n=8, turn=0.): return [(a*math.cos(q), -b*math.sin(q)) for q in np.linspace(0, 2*math.pi, n + 1)[:-1] + turn]
def lampion(x, y, z, r=.1, t=(1., .95, .80), g=0): # a round light that looks to +z
    with at(x, y, z, lie='z'): disc(0, 0, 0, r, 'plain', t, 8, 6., g=g)

# ---------------------------------------------------------------- on wheels
def car(d):
    c = PAINT[d['c']]
    with at(d['x'], d['y'], d['z'], d['a']):
        loft([(-2.1, ring(.68, .42, .70, .08)), (-1.96, ring(.79, .33, .85, .13)), (-1.3, ring(.84, .28, .92, .15)), (.9, ring(.84, .26, .94, .15)), (1.5, ring(.81, .28, .92, .18)), (1.96, ring(.74, .33, .82, .17)), (2.1, ring(.62, .42, .68, .08))], 'plain', c, 6., '+-', dark=[.4, .8, 1, 1, 1, 1, 1, .8])
        b = (-.75, .75, -1.36, .86, .88, -.60, .60, -.98, .36, 1.42); frus(*b, 'plain', shade(c, .97), 6., '+x-x+z-z'); frus(-.60, .60, -.98, .36, 1.42, -.48, .48, -.84, .22, 1.5, 'plain', c, 6.); f = sides(*b)
        glass(part(f['+z'], .08, .92, .10, .90)); glass(part(f['-z'], .10, .90, .12, .88))
        for w in ('+x', '-x'): glass(part(f[w], .10, .49, .14, .88)); glass(part(f[w], .53, .90, .14, .88))
        for sg in (-1, 1):
            for z in (-1.28, 1.36):
                wheel(sg*.70, .31, z, .31, sg*.18, CHROME, 10)
                with at(sg*.852, .33, z, sg*math.pi/2): flat([(.37*math.cos(q), .37*math.sin(q), 0) for q in np.linspace(0, math.pi, 7)], 'plain', RUBBER, 4.) # the arch over the wheel
            lampion(sg*.50, .66, 2.09, .12, (1., .97, .86)); block(*sorted((sg*.44, sg*.60)), .60, .74, -2.125, -2.08, 'plain', (.72, .10, .08), 5., '-z+x-x+y')
            block(*sorted((sg*.842, sg*.862)), .60, .635, -1.7, 1.7, 'plain', CHROME, 3., ('+x' if sg > 0 else '-x') + '+y')
        block(-.36, .36, .46, .74, 2.02, 2.12, 'metal', (.34, .34, .34), 6., '+z+x-x+y'); block(-.80, .80, .34, .45, 2.02, 2.2, 'metal', CHROME, 5., '+z+x-x+y-y-z'); block(-.80, .80, .34, .45, -2.2, -2.02, 'metal', CHROME, 5., '-z+x-x+y-y+z')
def rick(d): # three wheels, a hood of canvas
    c = PAINT[d['c']]; canvas = (.17, .16, .15) if d['c'] != 'cream' else (.80, .74, .60)
    with at(d['x'], d['y'], d['z'], d['a']):
        block(-.60, .60, .30, .44, -1.2, .95, 'plain', DARK, 4., '+x-x+z-z-y'); block(-.57, .57, .44, 1.44, -1.12, .52, 'plain', (.085, .075, .075), 3., '+x-x+z+y')
        up([(.40, [(-.66, -.42), (.66, -.42), (.66, -1.24), (-.66, -1.24)]), (.98, [(-.67, -.50), (.67, -.50), (.67, -1.22), (-.67, -1.22)]), (1.05, [(-.64, -.55), (.64, -.55), (.64, -1.18), (-.64, -1.18)])], 'plain', c, 6.) # over the engine
        up([(.36, [(-.42, 1.24), (.42, 1.24), (.56, .52), (-.56, .52)]), (.92, [(-.40, 1.12), (.40, 1.12), (.60, .60), (-.60, .60)]), (1.0, [(-.34, 1.04), (.34, 1.04), (.56, .62), (-.56, .62)])], 'plain', c, 6.) # the nose
        for sg in (-1, 1):
            block(*sorted((sg*.60, sg*.665)), .44, .84, -.52, .06, 'plain', c, 5., '+x-x+z+y')
            beam((sg*.57, .98, .66), (sg*.55, 1.5, .58), .045, 'plain', canvas); beam((sg*.64, .84, .04), (sg*.62, 1.48, .04), .035, 'plain', canvas); wheel(sg*.46, .24, -.86, .24, sg*.16, (.55, .52, .48), 8); lampion(sg*.24, .72, 1.175, .07, (1., .97, .86))
        frus(-.66, .66, -1.24, .74, 1.42, -.50, .50, -1.05, .56, 1.72, 'cloth', canvas, 6.); frus(-.645, .645, -1.235, -1.17, 1.0, -.655, .655, -1.235, -1.12, 1.44, 'cloth', canvas, 6., '-z+x-x'); glass([(-.52, 1.02, .68), (.52, 1.02, .68), (.52, 1.42, .60), (-.52, 1.42, .60)], (.20, .25, .28))
        flat([(.40, 1.08, -1.262), (-.40, 1.08, -1.262), (-.40, 1.26, -1.262), (.40, 1.26, -1.262)], 'truck', (1, 1, 1), 5., BAND(0)); wheel(-.07, .24, 1.0, .24, .14, (.55, .52, .48), 8, True); block(-.30, .30, .40, .50, -1.32, -1.22, 'metal', CHROME, 4., '-z+x-x+y')
def truck(d): # painted all over, as they are out there
    c, load, rs = PAINT[d['c']], d['load'], dice(d['x'], d['z']); wood = shade(TIMBER, .92)
    with at(d['x'], d['y'], d['z'], d['a']):
        block(-.48, .48, .50, .96, -3.9, 3.7, 'metal', DARK, 2.5, '+x-x+z-z-y'); block(.50, 1.10, .46, .90, .1, 1.4, 'metal', (.36, .36, .36), 4., '+x+z-z+y-y'); block(-1.10, -.50, .46, .90, .1, 1.4, 'metal', (.36, .36, .36), 4., '-x+z-z+y-y')
        b = (-1.2, 1.2, 2.04, 3.92, .60, -1.15, 1.15, 2.08, 3.74, 2.50); f = sides(*b); flat(f['+z'], 'truck', c, 7., FRONT); [flat(f[w], 'plain', c, 6.) for w in ('+x', '-x', '-z')]
        for w in ('+x', '-x'): glass(part(f[w], *((.12, .60) if w == '+x' else (.40, .88)), .50, .88)); flat(out(part(f[w], .06, .94, .06, .16), .012), 'truck', (1, 1, 1), 5., BAND(1)); flat(out(part(f[w], .10, .90, .20, .44), .012), 'truck', c, 5., STRIPES)
        g = sides(-1.17, 1.17, 2.04, 3.80, 2.50, -1.20, 1.20, 2.02, 4.0, 2.74); [flat(g[w], 'truck', (1, 1, 1), 5., BAND(j)) for w, j in (('+z', 0), ('+x', 2), ('-x', 2), ('-z', 1))]; rect('+y', 2.74, -1.20, 1.20, -4.0, -2.02, 'plain', c, 5.)
        block(-1.22, 1.22, .44, .72, 3.84, 4.04, 'plain', PAINT['saffron'], 5., '+z+x-x+y-y'); [flat([(x, .46, 4.045), (x + .24, .46, 4.045), (x + .40, .70, 4.045), (x + .16, .70, 4.045)], 'plain', DARK, 4.) for x in (-1.12, -.56, 0., .56)]; [lampion(sg*.98, 1.02, 3.92, .15, (1., .96, .82)) for sg in (-1, 1)]
        H = 2.6 if load else 1.95; y0 = .96; z = [-4., -2.07, -.14, 1.8]
        for w, x in (('+x', 1.22), ('-x', -1.22)):
            for a, e in zip(z, z[1:]):
                q = [(x, y0, e), (x, y0, a), (x, H - .16, a), (x, H - .16, e)] if x > 0 else [(x, y0, a), (x, y0, e), (x, H - .16, e), (x, H - .16, a)]; flat(q, 'truck', c, 7., SIDE if load else STRIPES); q = [(p[0], H - .16 if i < 2 else H, p[2]) for i, p in enumerate(q)]; flat(q, 'truck', (1, 1, 1), 5., BAND(0 if load else 3))
            for a in z: block(*sorted((x*.985, x*1.022)), y0, H, a - .05 if a > -4 else a, a + .05 if a < 1.7 else a, 'plain', shade(c, .8), 3., ('+x' if x > 0 else '-x') + '+z-z')
        flat([(1.22, y0, -4.), (-1.22, y0, -4.), (-1.22, H, -4.), (1.22, H, -4.)], 'truck', c, 7., BACK if load else STRIPES); flat([(-1.22, y0, 1.8), (1.22, y0, 1.8), (1.22, H, 1.8), (-1.22, H, 1.8)], 'wood', wood, 4.)
        if load:
            rect('+y', 2.6, -1.22, 1.22, -1.8, 4., 'cloth', [(.42, .46, .36), (.58, .46, .30), (.30, .38, .46)][rs.integers(3)], 5.)
            for a in (-3.2, -1.6, 0., 1.2): block(-1.235, 1.235, 2.58, 2.615, a - .03, a + .03, 'plain', (.80, .70, .50), 2., '+y+x-x+z-z')
        else:
            rect('+y', 1.15, -1.08, 1.08, -1.66, 4., 'wood', wood, 5.)
            for x in (1.08, -1.08): rect('-x' if x > 0 else '+x', x, *((-4., 1.66) if x > 0 else (-1.66, 4.)), 1.15, 1.95, 'wood', wood, 5.); rect('+y', 1.95, *sorted((x, x*1.13)), -1.8, 4., 'wood', shade(wood, 1.1), 4.)
            rect('-z', 1.66, -1.08, 1.08, 1.15, 1.95, 'wood', wood, 5.); rect('+y', 1.95, -1.08, 1.08, -1.8, -1.66, 'wood', shade(wood, 1.1), 4.)
        for sg in (-1, 1): [wheel(sg*.80, .5, a, .5, sg*.36, PAINT['saffron'], 12) for a in (3.02, -1.75, -2.95)]; block(*sorted((sg*.76, sg*1.18)), .30, .92, -3.62, -3.56, 'plain', RUBBER, 3., '+x-x+z-z')
def bus(d):
    c = PAINT[d['c']]; cream = PAINT['cream']; R_ = [(-1.05, .52), (1.05, .52), (1.25, .66), (1.25, 1.44), (1.22, 2.72), (1.0, 3.03), (-1.0, 3.03), (-1.22, 2.72), (-1.25, 1.44), (-1.25, .66)]; small = lambda k, e: [(x*k, .52 + (y - .52)*(1 - e) + e*.2) for x, y in R_]; skin = lambda j, i: DARK if j == 0 else c if j in (1, 2, 8, 9) else cream
    with at(d['x'], d['y'], d['z'], d['a']):
        loft([(-4.8, small(.93, .05)), (-4.62, R_), (0., R_), (4.62, R_), (4.8, small(.93, .05))], 'plain', skin, 6., '', big=2.); [flat([(x*sg, y, 4.8*sg) for x, y in small(.93, .05)], 'plain', cream if sg > 0 else c, 6.) for sg in (1, -1)]
        glass([(-1.02, 1.42, 4.805), (1.02, 1.42, 4.805), (.98, 2.40, 4.805), (-.98, 2.40, 4.805)]); glass([(.95, 1.60, -4.805), (-.95, 1.60, -4.805), (-.95, 2.35, -4.805), (.95, 2.35, -4.805)]); flat([(-.90, 2.50, 4.815), (.90, 2.50, 4.815), (.90, 2.80, 4.815), (-.90, 2.80, 4.815)], 'truck', (1, 1, 1), 6., BAND(0)); flat([(-1.10, .68, 4.815), (1.10, .68, 4.815), (1.10, 1.30, 4.815), (-1.10, 1.30, 4.815)], 'plain', c, 6.)
        for sg in (-1, 1):
            f = '+x' if sg > 0 else '-x'; place_ = lambda a, b: (-b, -a) if sg > 0 else (a, b)
            for i in range(8): a = -4.35 + i*1.08; p = [(sg*1.248, 1.60, a), (sg*1.248, 1.60, a + .96), (sg*1.232, 2.42, a + .96), (sg*1.232, 2.42, a)]; glass(p if sg < 0 else p[::-1][2:] + p[::-1][:2], out=.014)
            for i in range(9): rect(f, sg*1.258, *place_(-4.6 + i*1.02, -3.58 + i*1.02), 1.36, 1.50, 'truck', (1, 1, 1), 4., uv=BAND(1))
            if sg < 0: rect(f, -1.262, 3.62, 4.42, .60, 2.44, 'plain', (.13, .15, .18), 4.); rect(f, -1.27, 3.70, 4.34, 1.30, 2.30, 'plain', (.24, .30, .34), 4.)
            [wheel(sg*.98, .48, a, .48, sg*.29, CHROME, 12) for a in (3.05, -2.75)]; lampion(sg*.82, 1.0, 4.83, .13, (1., .96, .84)); rect('-z', -4.83, *sorted((sg*.70, sg*.95)), .90, 1.10, 'plain', (.75, .12, .08), 4.)
        block(-1.2, 1.2, .46, .66, 4.72, 4.92, 'metal', CHROME, 4., '+z+x-x+y-y'); block(-1.2, 1.2, .46, .66, -4.92, -4.72, 'metal', CHROME, 4., '-z+x-x+y-y')
FRUIT = [(.95, .58, .12), (.80, .18, .12), (.93, .78, .22), (.46, .58, .18), (.66, .16, .26), (.90, .42, .14)]
def cart(d): # a flat cart with something to sell
    c, rs = PAINT[d['c']], dice(d['x'], d['z'])
    with at(d['x'], d['y'], d['z'], d['a']), fine(-.7, .7, .45, .95, -1.2, 1.2, 'wood', c):
        block(-.72, .72, .70, .82, -1.2, 1.2, 'wood', shade(TIMBER, 1.1), 5., '+x-x+z-z+y-y'); block(-.74, .74, .66, .74, -1.22, 1.22, 'plain', c, 4., '+x-x+z-z')
        for sg in (-1, 1):
            [wheel(sg*.60, .34, z, .34, sg*.07, STEEL, 9, True) for z in (-.78, .78)]; beam((sg*.5, .72, 1.15), (sg*.46, .92, 1.62), .05, 'wood', TIMBER)
        beam((-.5, .92, 1.62), (.5, .92, 1.62), .05, 'wood', TIMBER); k = rs.integers(4)
        if k < 2: # fruit
            for x in (-.36, .36):
                for z in (-.8, -.26, .28, .82): t = FRUIT[rs.integers(6)]; lathe(x, z, [(.30, .82), (.27, .92), (.14, 1.02), (0, 1.06)], 'goods', t, 6, 4.)
        elif k == 2: # rolls of cloth
            for i in range(7):
                with at(-.02, .90 + (.14 if i > 4 else 0), -.9 + i*.30 if i < 5 else -.6 + (i - 5)*.6, 0, 'x'): lathe(0, 0, [(.085, -.62), (.085, .62)], 'cloth', PAINT[['rose', 'saffron', 'teal', 'indigo', 'cream'][rs.integers(5)]], 6, 4.)
        else: # clay pots
            for x in (-.36, .36):
                for z in (-.75, 0., .75): lathe(x, z, [(.16, .82), (.27, .96), (.24, 1.08), (.14, 1.12), (.17, 1.17)], 'clay', shade(TINT['clay'], .85 + rs.random()*.3), 8, 4.)
def boat(d): # a wooden boat with a deck
    c = PAINT[d['c']]; f = lambda z: max(.10, 1 - abs(z/2.72)**2.6)
    with at(d['x'], d['y'], d['z'], d['a']):
        zs = [-2.6, -2.2, -1.5, -.6, .4, 1.3, 2.0, 2.6]; r = []
        for z in zs: k = f(z); h = .56 + .20*(z/2.6)**2; b = -.40 + .22*(z/2.6)**4; w = .95*k; r.append((z, [(-w*.45, b), (w*.45, b), (w*.86, .02), (w, h - .16), (w, h), (-w, h), (-w, h - .16), (-w*.86, .02)]))
        loft(r, 'wood', lambda j, i: shade(TIMBER, .62) if j in (0, 1, 7) else shade(TIMBER, .82) if j in (2, 6) else c if j in (3, 5) else (.70, .55, .38), 5., '+-', big=1.5); block(-.62, .62, .585, .62, -1.2, 1.2, 'wood', (.74, .58, .40), 4., '+x-x+z-z+y')
        for z in (2.35, -2.35): block(-.06, .06, .60, .95, z - .06, z + .06, 'wood', c, 3., '+x-x+z-z+y')
        beam((.72, .66, -1.7), (.80, .68, 1.5), .06, 'wood', TIMBER); beam((-.72, .66, -1.5), (-.80, .68, 1.7), .06, 'wood', TIMBER)
def dodgem(d): # a little car to bump into others
    c = PAINT[d['c']]
    with at(d['x'], d['y'], d['z'], d['a']):
        up([(.06, oval(.74, .88, 10)), (.12, oval(.80, .94, 10)), (.30, oval(.80, .94, 10)), (.36, oval(.72, .86, 10))], 'plain', RUBBER, 5.); up([(.34, oval(.68, .82, 10)), (.60, oval(.66, .80, 10)), (.70, oval(.56, .72, 10))], 'plain', c, 6., big=1.); block(-.44, .44, .66, 1.04, -.62, -.36, 'plain', shade(c, .75), 5., '+x-x+z-z+y'); block(-.40, .40, .70, .78, -.36, .06, 'cloth', (.2, .16, .16), 4., '+z+y+x-x'); frus(-.42, .42, .18, .62, .68, -.34, .34, .22, .44, .92, 'plain', lighter(c, .5), 5.); beam((0, .72, -.7), (0, 3.4, -.78), .05, 'metal', STEEL); lampion(-.28, .60, .80, .08, (1., .95, .8)); lampion(.28, .60, .80, .08, (1., .95, .8))

# ---------------------------------------------------------------- the railway
def rails(d): # sleepers and two rails from x to d.to
    a, b, y, z = d['x'], d['to'], d['y'], d['z']
    for x in np.arange(a + .4, b, .78): block(x, x + .26, y, y + .11, z - 1.25, z + 1.25, 'wood', shade((.40, .31, .25), jitter(x, z, .14)), 3., '+x-x+z-z+y')
    for s in (-.72, .72):
        for p, q in split(a, b, 12.): rect('+y', y + .24, p, q, -z - s - .045, -z - s + .045, 'metal', (.80, .80, .80), 4.); rect('+z', z + s + .035, p, q, y + .08, y + .24, 'metal', (.44, .32, .26), 3.); rect('-z', z + s - .035, -q, -p, y + .08, y + .24, 'metal', (.44, .32, .26), 3.)
def bogie(s, t=(.20, .19, .19)): # what a coach stands on
    x0, x1, z0, z1, y0, y1 = [s[k] for k in ('x0', 'x1', 'z0', 'z1', 'y0', 'y1')]; m = (z0 + z1)/2; y = y0 + .26
    for z, sg in ((m - .82, -1), (m + .82, 1)):
        block(x0 + .15, x1 - .15, y0 + .52, y1 - .02, z - .06, z + .06, 'metal', t, 3., '+x-x+z-z-y+y')
        for x in ((x0 + .75, x1 - .75) if x1 - x0 < 5 else np.arange(x0 + 1., x1 - .5, (x1 - x0 - 2)/3)):
            with at(x, y + .22, z, -math.pi/2 if sg > 0 else math.pi/2): wheel(0, 0, 0, .46, .13, (.46, .42, .40), 10)
    for x in (x0 + .75, x1 - .75):
        with at(x, y + .2, m, lie='z'): lathe(0, 0, [(.07, -.8), (.07, .8)], 'metal', t, 5, 2.)
def under(s): block(s['x0'], s['x1'], s['y0'], s['y1'], s['z0'], s['z1'], 'metal', (.23, .22, .22), 3., '+x-x+z-z-y+y')
LIVERY = dict(blue=((.17, .31, .53), (.92, .86, .72)), red=((.60, .15, .13), (.94, .87, .72)))
def coach(s): # the side of a coach: a light band where the windows are
    c, cream = LIVERY[s['train']]
    for f in faces(s, ('+x', '-x', '+z', '-z', '+y', '-y'), [('v', .90), ('v', .99), ('v', 2.24), ('v', 2.33)]):
        for v0, v1 in zip([f[4]] + [q for q in (.90, .99, 2.24, 2.33) if f[4] < q < f[5]], [q for q in (.90, .99, 2.24, 2.33) if f[4] < q < f[5]] + [f[5]]) if f[0][1] != 'y' else [(f[4], f[5])]:
            for a, b in split(f[2], f[3], 8.):
                m = spot(f[0], f[1], (a + b)/2, (v0 + v1)/2, .3); h = (v0 + v1)/2; inner = full(m[0], 2.95, m[2]); t = (.86, .80, .66) if inner or f[0][1] == 'y' else cream if .99 < h < 2.24 else (.90, .66, .26) if .90 < h < .99 or 2.24 < h < 2.33 else c; rect(f[0], f[1], a, b, v0, v1, 'plain', t, 5.)
def roofing(s): # painted sheets of steel
    c = s['roofing']; t = lighter(PAINT.get(c, STEEL), .18) if s.get('canopy') else (.60, .60, .60)
    for f in faces(s):
        for a, b in split(f[2], f[3], 8.):
            for e, g in split(f[4], f[5], 8.): w = f[0]; rect(w, f[1], a, b, e, g, 'ribs' if w[1] == 'y' else 'plain', shade(t, .85) if w == '-y' else t if w[1] == 'y' else shade(PAINT.get(c, STEEL), .9), 4.)
def frame_(x0, x1, z0, z1, y0, y1, t, n): # a goods wagon: two buffers at each end and its wheels
    for x, sg in ((x0, -1), (x1, 1)):
        for z in (z0 + .55, z1 - .55):
            with at(x, y0 + .8, z, 0, 'x'): lathe(0, 0, [(.07, 0), (.07, sg*.22), (.19, sg*.22), (.19, sg*.28)] if sg > 0 else [(.19, -.28), (.19, -.22), (.07, -.22), (.07, 0)], 'metal', DARK, 8, 3.); disc(0, sg*.28, 0, .19, 'metal', DARK, 8, 3.) if sg > 0 else None
    bogie(dict(x0=x0 + .6, x1=x0 + 3.6, z0=z0, z1=z1, y0=y0 - .1, y1=y0 + .62)); bogie(dict(x0=x1 - 3.6, x1=x1 - .6, z0=z0, z1=z1, y0=y0 - .1, y1=y0 + .62))
RUST = (.52, .27, .20)
def flatwagon(s): x0, x1, z0, z1, y0, y1 = box(s); frame_(x0, x1, z0, z1, y0, y1, RUST, 2); block(x0, x1, y1 - .38, y1 - .08, z0, z1, 'metal', RUST, 4., '+x-x+z-z-y'); block(x0 - .04, x1 + .04, y1 - .08, y1, z0 - .04, z1 + .04, 'wood', (.56, .44, .33), 5., '+x-x+z-z+y')
def coalwagon(s):
    x0, x1, z0, z1, y0, y1 = box(s); t = (.42, .30, .26); frame_(x0, x1, z0, z1, y0, y1, t, 2); block(x0, x1, y0 + .5, y1, z0, z1, 'ribs', t, 5., '+x-x+z-z-y'); block(x0 - .05, x1 + .05, y1 - .12, y1, z0 - .05, z1 + .05, 'metal', shade(t, .8), 4., '+x-x+z-z'); rect('+y', y1, x0, x1, -z1, -z0, 'gravel', (.17, .17, .19), 5.); rs = dice(x0, z0)
    for _ in range(26): x, z, r = x0 + .4 + rs.random()*(x1 - x0 - .8), z0 + .4 + rs.random()*(z1 - z0 - .8), .10 + .13*rs.random(); up_ = [(y1 - .02, r), (y1 + r*.55, r*.55)]; lathe(x, z, [(q, h) for h, q in up_] + [(0, y1 + r*.62)], 'plain', (.13, .13, .15), 5, 3.)
def tankwagon(s):
    x0, x1, z0, z1, y0, y1 = box(s); m = (z0 + z1)/2; t = (.86, .82, .74); frame_(x0, x1, z0, z1, y0, y1, DARK, 2); block(x0, x1, y0 + .55, y0 + .80, z0 + .3, z1 - .3, 'metal', RUST, 4., '+x-x+z-z-y+y'); r = (y1 - y0 - .86)/2; y = y0 + .80 + r
    with at((x0 + x1)/2, y, m, 0, 'x'): l = (x1 - x0)/2 - .25; lathe(0, 0, [(0, -l - .02), (r*.6, -l + .06), (r, -l + .32), (r, -1.2)], 'metal', t, 16, 5.); lathe(0, 0, [(r, -1.2), (r, 1.2)], 'metal', PAINT['rose'], 16, 5.); lathe(0, 0, [(r, 1.2), (r, l - .32), (r*.6, l - .06), (0, l + .02)], 'metal', t, 16, 5.)
    block(x0 + .6, x1 - .6, y1 - .07, y1, m - .36, m + .36, 'metal', (.36, .36, .36), 4., '+x-x+z-z+y-y'); lathe((x0 + x1)/2 - 1.6, m, [(.34, y1 - .1), (.34, y1 + .03)], 'metal', STEEL, 10, 4.); [beam((x0 + 1.4 + q, y0 + .7, z1 - .1), (x0 + 1.4 + q, y1, m + .4), .05, 'metal', DARK) for q in (0, .45)]
    block(x0 + .2, x1 - .2, y1 - .5, y1 - .01, m - .30, m + .30, 'metal', shade(t, .7), 3., '+x-x+z-z')
def wagon(s): # an open side of a goods wagon
    x0, x1, z0, z1, y0, y1 = box(s); t = (.55, .24, .18)
    for f in faces(s, ('+x', '-x', '+z', '-z', '+y')):
        for a, b in split(f[2], f[3], 8.): rect(f[0], f[1], a, b, f[4], f[5], 'ribs' if f[0][1] == 'z' else 'metal', t, 5.)
    for x in np.arange(x0 + .1, x1, 2.28): block(x, x + .12, y0, y1 + .02, z0 - .05, z1 + .05, 'metal', shade(t, .8), 3., '+x-x+z-z+y')
def steam(d): # an old engine: a round boiler, a cab, big wheels
    with at(d['x'], d['y'], d['z'], d['a']): # f from -5.5 to 5.5: the smokestack is in front
        g, r = (.13, .24, .20), PAINT['red']; loft([(-.2, oval2(.74, 2.24, 14)), (4.3, oval2(.74, 2.24, 14))], 'metal', g, 5., big=1.4); loft([(4.3, oval2(.80, 2.24, 14)), (5.3, oval2(.80, 2.24, 14)), (5.42, oval2(.70, 2.24, 14))], 'metal', DARK, 5., '+', big=1.4)
        for z in (.2, 1.5, 2.8): loft([(z - .05, oval2(.765, 2.24, 14)), (z + .05, oval2(.765, 2.24, 14))], 'metal', (.86, .66, .30), 4., '+-', big=.3)
        lathe(0, 4.3, [(.24, 2.9), (.20, 3.4), (.34, 3.72), (.34, 3.80), (.22, 3.80)], 'metal', DARK, 12, 4.); lathe(0, 2.1, [(.34, 2.9), (.34, 3.16), (.2, 3.34), (0, 3.38)], 'metal', (.86, .66, .30), 10, 4.); block(-1.3, 1.3, 1.88, 2.0, -5.5, 5.4, 'metal', r, 4., '+x-x+z-z+y-y'); block(-1.3, 1.3, 1.1, 1.88, 5.32, 5.5, 'metal', r, 4., '+x-x+z-z-y'); [with_buffer(sg*.8, 1.55, 5.5) for sg in (-1, 1)]
        for w, x in (('+x', 1.35), ('-x', -1.35)): block(*sorted((x, x*.93)), 2.0, 2.86, -5.4, -2.2, 'metal', g, 5., '+x-x+z-z+y'); [block(*sorted((x, x*.93)), 2.86, 3.98, z, z + .22, 'metal', g, 4., '+x-x+z-z') for z in (-5.4, -3.9, -2.42)]
        block(-1.35, 1.35, 2.0, 3.98, -2.34, -2.2, 'metal', g, 5., '+z-z'); glass([(-1.1, 3.1, -2.19), (-.5, 3.1, -2.19), (-.5, 3.7, -2.19), (-1.1, 3.7, -2.19)]); glass([(.5, 3.1, -2.19), (1.1, 3.1, -2.19), (1.1, 3.7, -2.19), (.5, 3.7, -2.19)]); loft([(-5.55, [(-1.48, 3.94), (1.48, 3.94), (1.48, 4.0), (.8, 4.14), (-.8, 4.14), (-1.48, 4.0)]), (-1.95, [(-1.48, 3.94), (1.48, 3.94), (1.48, 4.0), (.8, 4.14), (-.8, 4.14), (-1.48, 4.0)])], 'metal', DARK, 4., '+-', big=2.); block(-1.0, 1.0, 2.0, 3.2, -2.9, -2.34, 'metal', DARK, 4., '-z+y+x-x')
        for sg in (-1, 1):
            for z in (-3.6, -1.4, .8): wheel(sg*.80, .98, z, .84, sg*.14, r, 14)
            for z in (3.0, 4.4): wheel(sg*.80, .62, z, .48, sg*.13, r, 12)
            beam((sg*1.0, .92, -3.6), (sg*1.0, .92, .8), .13, 'metal', (.74, .74, .72)); beam((sg*1.06, .96, -1.4), (sg*1.06, 1.24, 3.5), .10, 'metal', (.74, .74, .72)); block(*sorted((sg*.86, sg*1.22)), 1.02, 1.5, 3.3, 4.7, 'metal', g, 5., '+x-x+z-z+y-y'); block(*sorted((sg*.62, sg*.70)), .7, 1.9, -5.3, 5.2, 'metal', DARK, 2., '+x-x-y+z-z')
        with at(0, 3.42, 5.0): block(-.16, .16, -.02, .34, -.12, .2, 'metal', DARK, 4., '+x-x+z-z+y'); lampion(0, .16, .21, .13, (1., .95, .75), 200)
def oval2(r, y, n): return [(r*math.cos(q), y + r*math.sin(q)) for q in np.linspace(0, 2*math.pi, n + 1)[:-1]]
def with_buffer(x, y, z):
    with at(x, y, z, lie='z'): lathe(0, 0, [(.08, 0), (.08, .22), (.22, .22), (.22, .28)], 'metal', DARK, 10, 3.); disc(0, .28, 0, .22, 'metal', (.4, .4, .4), 10, 3.)
def engine(s):
    if s['engine'] == 1: return # the steam engine is in DECOR
    x0, x1, z0, z1, y0, y1 = box(s); long = z1 - z0 > x1 - x0; a = 0 if long else math.pi/2; l, w, h = max(x1 - x0, z1 - z0)/2, min(x1 - x0, z1 - z0)/2, y1 - y0
    with at((x0 + x1)/2, y0, (z0 + z1)/2, a): # a heavy one with a flat nose
        c, cr = (.14, .34, .40), PAINT['cream']; block(-w, w, .52, .82, -l, l, 'plain', PAINT['saffron'], 4., '+x-x+z-z-y'); w2 = min(w, 1.5); block(-w2, w2, .82, h, -l + .3, l - .3, 'plain', c, 5.); block(-w2 - .012, w2 + .012, 1.24, 1.42, -l + .29, l - .29, 'plain', cr, 4., '+x-x+z-z')
        for sg in (-1, 1): [rect('+x' if sg > 0 else '-x', sg*(w2 + .015), *(sorted((-z*1., -(z + 1.1)*1.)) if sg > 0 else (z, z + 1.1)), 1.5, h - .12, 'ribs', shade(c, .85), 4., size=.7) for z in np.arange(-l + .8, l - 2., 1.35)]
        glass([(-w2*.8, 1.5, l - .29), (w2*.8, 1.5, l - .29), (w2*.8, h - .1, l - .29), (-w2*.8, h - .1, l - .29)]); [lampion(x, 1.12, l - .28, .12, (1., .95, .8)) for x in (-w2*.7, w2*.7)]
        for z in (-l + 1.4, -l + 2.8, l - 2.8, l - 1.4):
            for sg in (-1, 1): wheel(sg*.75, .42, z, .42, sg*.13, (.46, .42, .40), 10)
def box(s): return [s[k] for k in ('x0', 'x1', 'z0', 'z1', 'y0', 'y1')]
def crossing(s): # planks over the rails
    x0, x1, z0, z1, y0, y1 = box(s); n = round((z1 - z0)/.5)
    for i in range(n): a, b = z0 + (z1 - z0)*i/n, z0 + (z1 - z0)*(i + 1)/n - .03; rect('+y', y1, x0, x1, -b, -a, 'wood', shade((.55, .43, .33), jitter(x0 + i, z0, .16)), 5.)
    block(x0, x1, y0, y1 - .01, z0, z1, 'wood', (.34, .27, .22), 3., '+x-x')
def clock(d):
    with at(d['x'], d['y'], d['z'], d['a']):
        with at(0, 0, 0, lie='z'): lathe(0, 0, [(1.52, 0), (1.52, .16), (1.32, .2), (1.32, .1)], 'carved', TINT['marble'], 24, 5.); c = chart(2.7, 2.7, 7.); u, v = cell(NAMES['clock'], 4, 4)[0]
        n = 24; f = lambda q, r: ((r*math.cos(q), r*math.sin(q), .12), (u + .125 + .122*r/1.34*math.cos(q), v + .125 + .122*r/1.34*math.sin(q)), (1.34 + r*math.cos(q), 1.34 + r*math.sin(q)))
        for i in range(n): a, b, e = f(0, 0), f(i/n*2*math.pi, 1.34), f((i + 1)/n*2*math.pi, 1.34); tri([a[0], b[0], e[0]], [a[1], b[1], e[1]], [a[2], b[2], e[2]], c, (1, 1, 1), L['names'], 150)

# ---------------------------------------------------------------- piles, bales, beds, tents
def sack(x, y, z, l, w, h, a, t):
    r = lambda k, m: [(-l/2*k, w/2*m), (l/2*k, w/2*m), (l/2*k, -w/2*m), (-l/2*k, -w/2*m)]
    with at(x, y, z, a): up([(0, r(.86, .80)), (h*.45, r(1.0, 1.02)), (h, r(.80, .72))], 'cloth', t, 5., big=.45)
def sacks(s):
    x0, x1, z0, z1, y0, y1 = box(s); rs = dice(x0, z0, y0); long = x1 - x0 >= z1 - z0; l, w = (x1 - x0, z1 - z0) if long else (z1 - z0, x1 - x0); nl, nw, nh = max(1, round(l/.80)), max(1, round(w/.52)), max(1, round((y1 - y0)/.29)); base = [(.80, .66, .46), (.74, .60, .42), (.84, .74, .56)][rs.integers(3)]; NOW[2] = .2; first = len(CHART)
    for k in range(nh):
        for i in range(nl):
            for j in range(nw):
                if k < nh - 1 and 0 < i < nl - 1 and 0 < j < nw - 1: continue
                u, v = (i + .5)/nl*l - l/2 + (.05 if k % 2 else -.05)*(0 < i < nl - 1), (j + .5)/nw*w - w/2; u += (rs.random() - .5)*.05; v += (rs.random() - .5)*.04; t = shade(base, .86 + .26*rs.random()); a = (rs.random() - .5)*.10; h = (y1 - y0)/nh; X, Z = (u, v) if long else (v, u); sack((x0 + x1)/2 + X, y0 + k*h, (z0 + z1)/2 + Z, l/nl*1.04, w/nw*1.06, h*1.04, a + (0 if long else math.pi/2), t)
    NOW[2] = 99.; e = .05
    proxy(first, x0 + e, x1 - e, y0, y1 - e, z0 + e, z1 - e, 'cloth', base)
def bale(s): # pressed cotton in cloth, with straps
    x0, x1, z0, z1, y0, y1 = box(s); n = [1, 1, 1] if s['bale'] == 1 else [max(1, round((x1 - x0)/1.8)), max(1, round((z1 - z0)/1.8)), max(1, round((y1 - y0)/1.05))]; dx, dz, dy = (x1 - x0)/n[0], (z1 - z0)/n[1], (y1 - y0)/n[2]
    for i in range(n[0]):
        for j in range(n[1]):
            for k in range(n[2]):
                a, b, c = x0 + i*dx, z0 + j*dz, y0 + k*dy; t = shade((.90, .84, .73), jitter(a, b + c, .10)); e = .035; up2 = [(c, square2(a + e, a + dx - e, b + e, b + dz - e)), (c + .1, square2(a, a + dx, b, b + dz)), (c + dy - .1, square2(a, a + dx, b, b + dz)), (c + dy, square2(a + e, a + dx - e, b + e, b + dz - e))]; up(up2, 'cloth', t, 5., big=.8); long = dx > dz
                for m in (.25, .5, .75): q = a + dx*m if long else b + dz*m; block(*((q - .025, q + .025) if long else (a - .012, a + dx + .012)), c + .02, c + dy + .012, *((b - .012, b + dz + .012) if long else (q - .025, q + .025)), 'plain', (.36, .28, .22), 3., '+z-z+y' if long else '+x-x+y')
def square2(a, b, c, d): return [(a, d), (b, d), (b, c), (a, c)]
def cot(s): # a bed of rope
    x0, x1, z0, z1, y0, y1 = box(s); t = shade(TIMBER, .8); w = .07; [block(*sorted((x, x + sx*.09)), y0, y1 + .04, *sorted((z, z + sz*.09)), 'wood', t, 4., '+x-x+z-z+y') for x, sx in ((x0, 1), (x1, -1)) for z, sz in ((z0, 1), (z1, -1))]
    block(x0, x1, y1 - .12, y1 - .02, z0, z0 + w, 'wood', t, 4., '+x-x+z-z+y-y'); block(x0, x1, y1 - .12, y1 - .02, z1 - w, z1, 'wood', t, 4., '+x-x+z-z+y-y'); block(x0, x0 + w, y1 - .12, y1 - .02, z0, z1, 'wood', t, 4., '+x-x+y-y'); block(x1 - w, x1, y1 - .12, y1 - .02, z0, z1, 'wood', t, 4., '+x-x+y-y'); rect('+y', y1 - .03, x0 + w, x1 - w, -z1 + w, -z0 - w, 'jali', (.90, .80, .62), 5., size=.8); rect('-y', y1 - .06, x0 + w, x1 - w, z0 + w, z1 - w, 'cloth', (.60, .52, .40), 4.)
    if jitter(x0, z0, 1) > .8: long = z1 - z0 > x1 - x0; block(*((x0 + .05, x1 - .05, y1 - .03, y1 + .01, z0 + .55, z1 - .12) if long else (x0 + .55, x1 - .12, y1 - .03, y1 + .01, z0 + .05, z1 - .05)), 'rug', PAINT[['rose', 'teal', 'indigo', 'saffron'][int(abs(x0*3 + z0)) % 4]], 5., '+x-x+z-z+y', uv01=True)
def canopy(x0, x1, z0, z1, y, c, drop=.34, sag=.07, n=4): # stretched cloth in stripes with a hanging edge; it throws people up
    t = lighter(CLOTH[c], .10); w, l = x1 - x0, z1 - z0; nx, nz = max(2, min(n*2, round(w/1.2))), max(2, min(n*2, round(l/1.2))); k = SIZE['awning']; c1, c2 = chart(w, l, 6.), chart(w, l, 4.); f = lambda u, v: (x0 + w*u, y - .01 - sag*16*u*(1 - u)*v*(1 - v), z0 + l*v); NOW[2] = .2
    for i in range(nx):
        for j in range(nz):
            u0, u1, v0, v1 = i/nx, (i + 1)/nx, j/nz, (j + 1)/nz; q = [(u0, v1), (u1, v1), (u1, v0), (u0, v0)]; st = [(u*w, v*l) for u, v in q]; uv = [(u*w/k, v*l/k) for u, v in q]; quad([f(*e) for e in q], uv, st, c1, t, L['awning']); quad([(p[0], p[1] - .03, p[2]) for p in (f(*e) for e in q[::-1])], uv[::-1], st[::-1], c2, shade(t, .72), L['awning'])
    NOW[2] = 99.
    with size(9., 1): q = [(0, 1), (1, 1), (1, 0), (0, 0)]; uv = [(u*w/k, v*l/k) for u, v in q]; st = [(u*w, v*l) for u, v in q]; p = [(x0 + w*u, y - .02, z0 + l*v) for u, v in q]; quad(p, uv, st, c1, t, L['awning']); quad(p[::-1], uv[::-1], st[::-1], c2, shade(t, .72), L['awning'])
    NOW[2] = .2
    for way, sg in (('x', 1), ('x', 0), ('z', 1), ('z', 0)):
        m = max(3, round((w if way == 'x' else l)/.42)); ch = chart(w if way == 'x' else l, drop, 5., .3)
        for r in (0, 1):
            for i in range(m):
                a, b = i/m, (i + 1)/m; e = (.008 if r else -.008); p = lambda u, d: (x0 + w*u, y - d, (z1 if sg else z0) + (e if sg else -e)) if way == 'x' else ((x1 if sg else x0) + (e if sg else -e), y - d, z0 + l*u); L_ = w if way == 'x' else l; o = [(a, drop*.62), ((a + b)/2, drop), (b, drop*.62), (b, 0), (a, 0)]; q = [p(*e_) for e_ in o]; st = [(e_[0]*L_, drop - e_[1]) for e_ in o]; uv = [(e_[0]*L_/k, e_[1]/k) for e_ in o]
                front = (r == 1) == (sg == 1); flip = front if way == 'x' else not front
                for tr in ((0, 1, 2), (0, 2, 3), (0, 3, 4)): tr = tr if flip else tr[::-1]; tri([q[e_] for e_ in tr], [uv[e_] for e_ in tr], [st[e_] for e_ in tr], ch, t, L['awning'])
    NOW[2] = 99.
def tent(s): x0, x1, z0, z1, y0, y1 = box(s); canopy(x0, x1, z0, z1, y1, s['tent'], .5 if s.get('big') else .34)
def cone(s): # the round roof of the merry-go-round
    x, z, r, y0, y1 = s['x'], s['z'], s['r'], s['y0'], s['y1']; t = CLOTH[s['cone']]; n = 20; c = chart(2*r, 2*r, 5.); cl2 = (.94, .88, .76); f = lambda q, a, y: (x + q*math.cos(a), y, z - q*math.sin(a))
    for i in range(n):
        a, b = 2*math.pi*i/n, 2*math.pi*(i + 1)/n; k = lighter(t, .08) if i % 2 else cl2; p = [f(0, 0, y1 + .02), f(r, a, y1 - .04), f(r, b, y1 - .04)]; tri(p, [(0, 0), (1, 0), (1, .3)], [(r + q[0] - x, r + q[2] - z) for q in p], c, k, L['cloth']); m = (a + b)/2; c3 = chart(r*.32, y1 - y0 + .2, 5., .5); q = [f(r, a, y0 - .02), f(r, m, y0 - .20), f(r, b, y0 - .02), f(r, b, y1 - .04), f(r, a, y1 - .04)]; st = [(0, .2), (r*.16, 0), (r*.32, .2), (r*.32, .5), (0, .5)]
        for tr in ((0, 1, 2), (0, 2, 3), (0, 3, 4)): tri([q[e] for e in tr], [st[e] for e in tr], [st[e] for e in tr], c3, k, L['cloth'])
    disc(x, y0 + .01, z, r, 'plain', (.40, .30, .28), 20, 3.); n0 = len(IX) # from below
    for i in range(len(IX) - 20, len(IX)): IX[i] = IX[i][::-1]
    lathe(x, z, [(.16, y1), (.10, y1 + .3), (.14, y1 + .5), (.02, y1 + .75)], 'plain', PAINT['saffron'], 8, 3.); [lathe(x + (r - .05)*math.cos(q), z + (r - .05)*math.sin(q), [(.0, y0 - .10), (.06, y0 - .04), (.05, y0 + .02)], 'plain', (1., .86, .55), 5, 3., g=254) for q in np.linspace(0, 6.283, 21)[:-1]]
def hay(s): x0, x1, z0, z1, y0, y1 = box(s); e = .06; up([(y0, square2(x0, x1, z0, z1)), (y1 - .08, square2(x0, x1, z0, z1)), (y1, square2(x0 + e, x1 - e, z0 + e, z1 - e))], 'straw', TINT['hay'], 5.); [block(x, x + .03, y0, y1 + .01, z0 - .01, z1 + .01, 'plain', (.45, .33, .20), 2., '+z-z+y') for x in (x0 + (x1 - x0)*.3, x0 + (x1 - x0)*.7)]
def thatch(s):
    x0, x1, z0, z1, y0, y1 = box(s); e = .35; up([(y0 - .28, square2(x0 - e, x1 + e, z0 - e, z1 + e)), (y1 - .06, square2(x0 - .05, x1 + .05, z0 - .05, z1 + .05)), (y1, square2(x0 + .1, x1 - .1, z0 + .1, z1 - .1))], 'straw', TINT['hay'], 5.); rect('-y', y0, x0 - e, x1 + e, z0 - e, z1 + e, 'straw', shade(TINT['hay'], .55), 4.)
    for x in np.arange(x0 + .5, x1, 1.5): block(x - .04, x + .04, y0 - .10, y0, z0, z1, 'wood', shade(TIMBER, .8), 3., '+x-x-y')
def bricks(s): # rows of bricks, a few loose ones on top
    x0, x1, z0, z1, y0, y1 = box(s); rs = dice(x0, z0); t = [(1.0, .84, .72), (1.0, .92, .80), (.92, .74, .64)][rs.integers(3)]
    for w, *q in ((w, *a) for w, a in {'+x': (x1, -z1, -z0, y0, y1), '-x': (x0, z0, z1, y0, y1), '+z': (z1, x0, x1, y0, y1), '-z': (z0, -x1, -x0, y0, y1), '+y': (y1, x0, x1, -z1, -z0)}.items()): rect(w, *q, 'brick', t, 6., size=1.7)
    for _ in range(int((x1 - x0)*(z1 - z0)*1.6)): x, z = x0 + .15 + rs.random()*(x1 - x0 - .3), z0 + .15 + rs.random()*(z1 - z0 - .3); a = rs.random()*3
    for i in range(int((x1 - x0 + z1 - z0)*1.2)):
        x, z = x0 + .2 + rs.random()*(x1 - x0 - .4), z0 + .2 + rs.random()*(z1 - z0 - .4)
        with at(x, y1, z, rs.random()*3.1): block(-.12, .12, 0, .075, -.06, .06, 'plain', shade((.80, .42, .30), .8 + .4*rs.random()), 4.)
def heap(s): # earth: the box between two slopes
    x0, x1, z0, z1, y0, y1 = box(s)
    if s['k'] == 'b': [rect(w, *q, 'earth', shade(TINT['earth'], .95), 5.) for w, q in (('+x', (x1, -z1, -z0, y0, y1)), ('-x', (x0, z0, z1, y0, y1)), ('+z', (z1, x0, x1, y0, y1)), ('-z', (z0, -x1, -x0, y0, y1)), ('+y', (y1, x0, x1, -z1, -z0)))]; return
    return False
def drum(s): x, z, r, y0, y1 = s['x'], s['z'], s['r'], s['y0'], s['y1']; h = y1 - y0; t = shade(PAINT[s['drum']], jitter(x, z, .1)); lathe(x, z, [(r - .02, y0), (r, y0 + .03)] + [q for k in (.33, .66) for q in ((r, y0 + h*k - .03), (r + .02, y0 + h*k), (r, y0 + h*k + .03))] + [(r, y1 - .03), (r + .01, y1), (r - .03, y1), (r - .035, y1 - .04)], 'metal', t, 12, 5.); disc(x, y1 - .04, z, r - .034, 'metal', shade(t, .85), 12, 5.); disc(x + .16, y1 - .03, z, .05, 'metal', DARK, 6, 4.)
def tyres(s):
    x, z, r, y0 = s['x'], s['z'], s['r'], s['y0']; n = s['tyres']; h = (s['y1'] - y0)/n
    for i in range(n): dx, dz = (jitter(x + i, z, .02) - 1)*2, (jitter(x, z + i, .02) - 1)*2; y = y0 + i*h; lathe(x + dx, z + dz, [(r*.60, y + .02), (r*.92, y), (r, y + h*.28), (r, y + h*.72), (r*.92, y + h), (r*.62, y + h - .02), (r*.60, y + h*.7)], 'plain', (.14, .14, .15), 12, 4.)
    disc(x, s['y1'] - .14, z, r*.62, 'plain', (.05, .05, .05), 10, 3.)
def loom(s): # it weaves cloth
    x0, x1, z0, z1, y0, y1 = box(s); long = x1 - x0 >= z1 - z0; l, w, h = max(x1 - x0, z1 - z0)/2, min(x1 - x0, z1 - z0)/2, y1 - y0; c = PAINT[['rose', 'indigo', 'saffron', 'teal', 'white'][int(abs(x0*3 + z0*5)) % 5]]; g = (.16, .32, .28)
    with at((x0 + x1)/2, y0, (z0 + z1)/2, 0 if long else math.pi/2):
        for sg in (-1, 1): block(*sorted((sg*l, sg*(l - .16))), 0, h - .06, -w, w, 'metal', g, 5.); block(*sorted((sg*(l + .02), sg*(l - .22))), 0, .1, -w - .06, w + .06, 'metal', shade(g, .7), 4., '+x-x+z-z+y')
        block(-l + .16, l - .16, .06, .62, -w + .20, w - .26, 'metal', (.13, .14, .14), 3., '+z-z+y'); block(-l, l, h - .16, h, -.16, .02, 'metal', shade(g, 1.2), 4., '+z-z+y-y'); block(-l, l, h - .30, h - .16, -.12, -.02, 'wood', TIMBER, 4., '+z-z-y')
        for z, y, r, t in ((w - .16, .50, .15, c), (-w + .20, .72, .19, lighter(c, .6)), (w - .10, .86, .05, STEEL)):
            with at(0, y, z, 0, 'x'): lathe(0, 0, [(r, -l + .16), (r, l - .16)], 'cloth' if r > .1 else 'metal', t, 8, 4.)
        flat([(-l + .18, .90, w - .10), (l - .18, .90, w - .10), (l - .18, .94, -.05), (-l + .18, .94, -.05)], 'cloth', c, 5.); flat([(-l + .18, .94, -.05), (l - .18, .94, -.05), (l - .18, .92, -w + .2), (-l + .18, .92, -w + .2)], 'cloth', lighter(c, .7), 5.)
        with at(l - .02, .62, .05, 0, 'x'): lathe(0, 0, [(.30, 0), (.30, .08)], 'metal', PAINT['red'], 10, 3.); disc(0, .08, 0, .30, 'metal', PAINT['red'], 10, 3.)

# ---------------------------------------------------------------- the cinema and the fair
def seats(s): # they look to the east, where the screen is
    x0, x1, z0, z1, y0, y1 = box(s); n = max(1, round((z1 - z0)/.58)); w = (z1 - z0)/n; f = y1 - 1.0; red = (.50, .10, .13); back = .15
    block(x0, x1 - .04, y0, f + .30, z0, z1, 'plain', (.13, .10, .10), 2.5, '+x-x+z-z')
    with fine(x0 - .02, x0 + .12, f + .3, f + .98, z0, z1, 'cloth', red): seats_(s, x0, z0, n, w, f, red, back)
def seats_(s, x0, z0, n, w, f, red, back):
    for i in range(n):
        a = z0 + i*w; t = shade(red, jitter(x0, a, .08)); c = chart(1.6, w, 5., .5); prof = [(0., .30), (-.03, .92), (.03, 1.0), (.10, .97), (back, .48), (.46, .50), (.50, .42), (.50, .28)]; q = [0.]
        for p, e in zip(prof, prof[1:]): q.append(q[-1] + math.dist(p, e))
        for (p, e, g, h) in zip(prof, prof[1:], q, q[1:]): quad([(x0 + p[0], f + p[1], a + .03), (x0 + p[0], f + p[1], a + w - .03), (x0 + e[0], f + e[1], a + w - .03), (x0 + e[0], f + e[1], a + .03)], [(0, g), (w, g), (w, h), (0, h)], [(g, 0), (g, w), (h, w), (h, 0)], c, t if p[0] > -.01 or 1 else t, L['cloth'])
    for i in range(n + 1): a = z0 + i*w; block(x0 + .02, x0 + .46, f + .56, f + .64, a - .03, a + .03, 'wood', (.40, .28, .20), 4., '+x-x+z-z+y'); block(x0 + .04, x0 + .40, f + .2, f + .56, a - .02, a + .02, 'plain', DARK, 3., '+z-z+x')
def carpet(s): # the floor of the cinema: a red runner between the seats
    for f in faces(s, ('+x', '-x', '+z', '-z')): rect(f[0], f[1], f[2], f[3], f[4], f[5], 'wood', TIMBER, 4.) if s['k'] == 'b' else None
    x0, x1, z0, z1 = [s[k] for k in ('x0', 'x1', 'z0', 'z1')]; y = lambda x: top(s, x, (z0 + z1)/2)
    for a, b in split(x0, x1, 7.):
        for c, d, t, lay in [(e, g, 2 if abs((e + g)/2 - (z0 + z1)/2) < 1.4 else 1, 'cloth' if abs((e + g)/2 - (z0 + z1)/2) < 1.4 else 'wood') for e, g in [(z0, z0 + 9.), (z0 + 9., (z0 + z1)/2 - 1.45), ((z0 + z1)/2 - 1.45, (z0 + z1)/2 + 1.45), ((z0 + z1)/2 + 1.45, z1 - 9.), (z1 - 9., z1)]]: flat([(a, y(a), d), (b, y(b), d), (b, y(b), c), (a, y(a), c)], lay, (.52, .12, .15) if t == 2 else (.46, .34, .26), 5.)
def stage(s):
    for f in faces(s, ('+x', '-x', '+z', '-z', '+y')):
        for a, b in split(f[2], f[3], 8.):
            for c, d in split(f[4], f[5], 8.): rect(f[0], f[1], a, b, c, d, 'wood', (.60, .42, .30) if f[0] == '+y' else (.36, .22, .18), 5.)
def flat_(s): # a painted board that belongs to a play
    x0, x1, z0, z1, y0, y1 = box(s); block(x0, x1, y0, y1, z0, z1, 'wood', TIMBER, 4.); [rect(w, at_, *u, y0 + .1, y1 - .1, 'bills', (1, 1, 1), 5., uv=FILMS[1]) for w, at_, u in (('+x', x1 + .01, (-z1 + .15, -z0 - .15)), ('-x', x0 - .01, (z0 + .15, z1 - .15)))]
def posters(s): # a wall for the films of the week
    x0, x1, z0, z1, y0, y1 = box(s)
    for w, a, u0, u1 in (('+x', x1, -z1, -z0), ('-x', x0, z0, z1)):
        for i, (p, q) in enumerate(split(u0 + .25, u1 - .25, 1.5)): W_ = q - p - .18; e = a + (.03 if w == '+x' else -.03); rect(w, e, p + .02, q - .02, .82, 2.86, 'wood', (.30, .22, .18), 4.); rect(w, e + (.015 if w == '+x' else -.015), p + .09, q - .09, .90, .90 + W_*1.32, 'bills', (1, 1, 1), 7., uv=FILMS[(i + (w == '+x')) % 4])
    return False
def bill(w, a, u0, u1, v0, v1, name, g=0, turn=False): uv = cell(BILL[name], 2, 4); rect(w, a, u0, u1, v0, v1, 'bills', (1, 1, 1), 5., g, uv=[uv[1], uv[2], uv[3], uv[0]] if turn else uv)
def sign(s): # boards with light, each at its own place
    k = s['sign']
    if k == 1 or k is True: return None
    x0, x1, z0, z1, y0, y1 = box(s); thin_x = x1 - x0 < z1 - z0; m = (z0 + z1)/2 if thin_x else (x0 + x1)/2; both_ = (('+x', x1, -m), ('-x', x0, m)) if thin_x else (('+z', z1, m), ('-z', z0, -m)); l = (z1 - z0) if thin_x else (x1 - x0); e = .03; amber = (1., .80, .46)
    if k in ('tyres', 'fans', 'cola'):
        block(x0, x1, y0, y1, z0, z1, 'metal', (.36, .38, .40), 3.); h = min(y1 - y0 - .2, (l - .2)/2); c = (y0 + y1)/2
        for w, a, u in both_: bill(w, a + (e if w[0] == '+' else -e), u - h, u + h, c - h/2, c + h/2, k)
        return
    if k == 'dhaba':
        block(x0, x1, y0, y1, z0, z1, 'plain', (.10, .24, .25), 4.); h = y1 - y0 - .5; c = (y0 + y1)/2
        for w, a, u in both_:
            a += e if w[0] == '+' else -e; bill(w, a, u - h, u + h, c - h/2, c + h/2, k, 253)
            for q in (y0 + .1, y1 - .16): rect(w, a, u - l/2 + .1, u + l/2 - .1, q, q + .06, 'plain', amber, 2., 254)
            for q in (-1, 1): [rect(w, a, *sorted((u + q*(h + .3 + i*.35), u + q*(h + .42 + i*.35))), y0 + .4, y1 - .4 - i*.25, 'plain', (.95, .45, .52), 2., 255) for i in range(3) if h + .42 + i*.35 < l/2 - .1]
        return
    if k == 'fair':
        block(x0, x1, y0, y1, z0, z1, 'plain', (.14, .10, .28), 4.); h = y1 - y0 - .1
        for w, a, u in both_: a += e if w[0] == '+' else -e; bill(w, a, u - h, u + h, y0 + .05, y1 - .05, k, 254); [rect(w, a, u + q - .05, u + q + .05, y0 + .2, y1 - .2, 'plain', amber, 2., 254) for q in np.arange(-l/2 + .3, l/2, .5) if abs(q) > h + .1]
        return
    if k == 'talkies': # a tall fin over the entrance
        c = (.36, .08, .14); block(x0, x1, y0, y1, z0, z1, 'plain', c, 4.); [block(x0 - .10, x1, y0, y1 + .5 - i*.35, z, z + .10, 'plain', PAINT['saffron'], 4., '+x-x+z-z+y') for i, q in enumerate((0, .28)) for z in (z0 + q, z1 - q - .10)]; W = (z1 - z0) - .84
        for w, a, u in (('-x', x0, m), ('+x', x1, -m)): a += e if w[0] == '+' else -e; hh = min((y1 - y0) - 3.2, W*2); y = y0 + .6; bill(w, a, u - W/2, u + W/2, y, y + hh, k, 255, True); rect(w, a, u - .5, u + .5, y + hh + .3, y + hh + 1.3, 'bills', (1, 1, 1), 5., 0, FILMS[1])
        return
def marquee(s): # the roof over the entrance with its bulbs
    x0, x1, z0, z1, y0, y1 = box(s); block(x0 - .1, x1, y0 - .1, y1 - .04, z0 - .1, z1 + .1, 'plain', (.36, .08, .14), 5., '-x+z-z-y'); rect('+y', y1, x0 - .1, x1, -z1 - .1, -z0 + .1, 'roof', TINT['roof'], 5.)
    rect('-x', x0 - .13, z0 + .3, z1 - .3, y0 + .02, y1 - .14, 'plain', (.98, .93, .80), 5., 200)
    for z in np.arange(z0, z1 + .01, .5): block(x0 - .19, x0 - .13, y0 - .06, y0 + .02, z - .04, z + .04, 'plain', (1., .86, .55), 3., '-x+z-z-y+y', 254); block(x0 - .19, x0 - .13, y1 - .12, y1 - .04, z - .04, z + .04, 'plain', (1., .86, .55), 3., '-x+z-z-y+y', 254)
    for x in np.arange(x0 + .4, x1 - .2, .9):
        for z in np.arange(z0 + .5, z1, 1.2): block(x - .05, x + .05, y0 - .16, y0 - .1, z - .05, z + .05, 'plain', (1., .88, .60), 3., '-y+x-x+z-z', 254)
def horse(s): # one of the merry-go-round
    x, z = s['x'], s['z']; a = s['horse'] + math.pi/2; rs = dice(x, z); c = [(.94, .90, .82), (.30, .20, .16), (.62, .38, .22), (.86, .84, .82)][rs.integers(4)]; m = PAINT[['rose', 'saffron', 'teal', 'indigo'][rs.integers(4)]]
    with at(x, s['y0'] - .1, z, a):
        r = lambda w, h, y: [(w*math.cos(q), y + h*math.sin(q)) for q in np.linspace(0, 2*math.pi, 9)[:-1]]; loft([(-.52, r(.08, .10, .62)), (-.42, r(.17, .20, .60)), (0., r(.16, .19, .56)), (.34, r(.17, .22, .62)), (.46, r(.10, .14, .70))], 'plain', c, 6., '+-', big=.5)
        with at(0, .72, .38, 0, None, 1., -.95): loft([(0., r(.10, .16, 0.)), (.38, r(.07, .11, 0.))], 'plain', c, 5., big=.4)
        with at(0, 1.04, .56, 0, None, 1., .55): loft([(-.10, r(.07, .09, 0.)), (.12, r(.07, .09, .0)), (.32, r(.045, .055, -.02))], 'plain', c, 5., '+-', big=.3); [block(q - .02, q + .02, .07, .17, -.08, -.04, 'plain', c, 4.) for q in (-.05, .05)]
        for sg in (-1, 1): beam((sg*.09, .48, .34), (sg*.10, .24, .62), .075, 'plain', c); beam((sg*.10, .24, .62), (sg*.10, .06, .46), .055, 'plain', c); beam((sg*.09, .46, -.38), (sg*.10, .22, -.56), .085, 'plain', c); beam((sg*.10, .22, -.56), (sg*.10, .02, -.72), .055, 'plain', c)
        beam((0, .70, -.52), (0, .36, -.74), .09, 'plain', m); block(-.03, .03, .86, 1.12, .30, .46, 'plain', m, 4., '+x-x+z-z+y'); loft([(-.16, r(.185, .215, .57)), (.14, r(.185, .215, .57))], 'plain', m, 5., '+-', big=.4); lathe(0, 0, [(.028, -.26), (.028, 3.0)], 'metal', (.90, .74, .40), 6, 3.)
def round_(s): # wooden platforms, drums
    x, z, r, y0, y1 = s['x'], s['z'], s['r'], s['y0'], s['y1']; k = s['round']
    if k == 1: lathe(x, z, [(r - .06, y0), (r, y0 + .06), (r, y1 - .05), (r - .04, y1)], 'plain', PAINT['rose'], 28, 5.); disc(x, y1, z, r - .04, 'wood', (.72, .54, .38), 28, 5.); [lathe(x + (r + .01)*math.cos(q), z + (r + .01)*math.sin(q), [(0, y1 - .24), (.05, y1 - .18), (0, y1 - .12)], 'plain', (1., .86, .55), 5, 3., g=254) for q in np.linspace(0, 6.283, 25)[:-1]]; return
    if k == 2 and y1 > 2: # the middle of the merry-go-round, in panels
        n = 10; f = lambda q, y: (x + r*math.cos(q), y, z - r*math.sin(q))
        for i in range(n): a, b = 2*math.pi*i/n, 2*math.pi*(i + 1)/n; flat([f(a, y0), f(b, y0), f(b, y0 + .7), f(a, y0 + .7)], 'truck', (1, 1, 1), 5., STRIPES); flat([f(a, y0 + .7), f(b, y0 + .7), f(b, y1 - .5), f(a, y1 - .5)], 'truck' if i % 2 else 'plain', PAINT['cream'] if i % 2 else (.52, .62, .66), 5., SIDE); flat([f(a, y1 - .5), f(b, y1 - .5), f(b, y1), f(a, y1)], 'truck', (1, 1, 1), 5., BAND(0))
        return
    return False
def ship(s): # a ship that swings
    x0, x1, z0, z1, y0, y1 = box(s); l, w = (x1 - x0)/2, (z1 - z0)/2; long = l > w; l, w = max(l, w), min(l, w); c = PAINT['rose']
    with at((x0 + x1)/2, y0, (z0 + z1)/2, math.pi/2 if long else 0):
        h = y1 - y0; r = []
        for z in (-l, -l*.86, -l*.5, 0, l*.5, l*.86, l): k = max(.34, 1 - abs(z/l)**3*.62); b = .55*abs(z/l)**2.2*h; e = h + .5*abs(z/l)**4; r.append((z, [(-w*.5*k, b), (w*.5*k, b), (w*k, b + (e - b)*.55), (w*k, e), (-w*k, e), (-w*k, b + (e - b)*.55)]))
        loft(r, 'wood', lambda j, i: c if j in (2, 4) else (.70, .54, .38) if j == 3 else shade(c, .6), 5., '+-', big=2.); [block(*sorted((sg*(w + .01), sg*(w + .05))), h*.62, h*.80, -l*.6, l*.6, 'plain', PAINT['saffron'], 4., ('+x' if sg > 0 else '-x') + '+y-y') for sg in (-1, 1)]
        for sg in (-1, 1): beam((0, h + .2, sg*(l - .1)), (0, h + 1.2, sg*(l + .5)), .22, 'wood', PAINT['saffron']); lathe(0, sg*(l + .5), [(.05, h + 1.1), (.24, h + 1.25), (.24, h + 1.4), (.05, h + 1.55)], 'plain', PAINT['saffron'], 8, 4.)
def shipframe(d):
    with at(d['x'], d['y'], d['z'], d['a']):
        for z in (-3, 3): [beam((sg*2.6, 0, z), (0, 7.2, z), .20, 'metal', PAINT['indigo'], big=.3) for sg in (-1, 1)]; beam((-1.3, 3.6, z), (1.3, 3.6, z), .12, 'metal', PAINT['indigo'])
        beam((0, 7.1, -3.2), (0, 7.1, 3.2), .26, 'metal', PAINT['saffron'], big=.3); [beam((0, 7.1, sg*.5), (e*3.2, 2.7, sg*.9), .10, 'metal', STEEL) for sg in (-1, 1) for e in (-1, 1)]
def legs(d): # what the giant wheel hangs on
    with at(d['x'], d['y'], d['z'], d['a']):
        h, w, t = d['top'] - d['y'], d['w'], PAINT['indigo']
        for x in (-2, 2):
            for sg in (-1, 1):
                p, q = np.array((x, 0, sg*w)), np.array((x, h, sg*.25)); [beam(p + (e, 0, 0), q + (e*.4, 0, 0), .20, 'metal', t, big=.5) for e in (-.24, .24)]; n = 9
                for i in range(n): a, b = p + (q - p)*(i/n), p + (q - p)*((i + 1)/n); beam(a + (-.22, 0, 0), b + (.22, 0, 0), .07, 'metal', shade(t, 1.2)); beam(a + (.22, 0, 0), b + (-.22, 0, 0), .07, 'metal', shade(t, 1.2))
            beam((x, h*.33, -w*.66), (x, h*.33, w*.66), .12, 'metal', t); beam((x, h*.62, -w*.38), (x, h*.62, w*.38), .12, 'metal', t)
        with at(0, h, 0, 0, 'x'): lathe(0, 0, [(.42, -2.2), (.42, 2.2)], 'metal', PAINT['saffron'], 10, 3.)
def bumper(s): x0, x1, z0, z1, y0, y1 = box(s); block(x0, x1, y0, y1 - .08, z0, z1, 'plain', PAINT['rose'], 4., '+x-x+z-z'); block(x0 - .06, x1 + .06, y1 - .10, y1, z0 - .06, z1 + .06, 'plain', PAINT['saffron'], 4., '+x-x+z-z'); [rect('+y', y1, a, b, -d, -c, 'metal', (.46, .48, .52), 5.) for a, b in split(x0 - .06, x1 + .06, 8.) for c, d in split(z0 - .06, z1 + .06, 8.)]
def fence(s): # boards of different heights
    x0, x1, z0, z1, y0, y1 = box(s); long = x1 - x0 > z1 - z0; n = round((max(x1 - x0, z1 - z0))/.62)
    for i in range(n):
        a, b = i/n, (i + 1)/n; t = shade([(.60, .74, .74), (.86, .74, .58), (.80, .52, .44)][i % 3], jitter(x0 + i, z0, .12)); h = y1 - (.0 if i % 2 else .10); q = (x0 + (x1 - x0)*a, x0 + (x1 - x0)*b, z0, z1) if long else (x0, x1, z0 + (z1 - z0)*a, z0 + (z1 - z0)*b); block(q[0], q[1] - (.03 if long else 0), y0, h, q[2], q[3] - (0 if long else .03), 'wood', t, 4., '+z-z+y' if long else '+x-x+y')

# ---------------------------------------------------------------- by the road, in the mill, at the kilns
def pump(s):
    x0, x1, z0, z1, y0, y1 = box(s); c = PAINT['red']; block(x0, x1, y0, y0 + 1.15, z0, z1, 'plain', c, 6., '+x-x+z-z'); block(x0 - .03, x1 + .03, y0 + 1.15, y1, z0 - .03, z1 + .03, 'plain', PAINT['cream'], 6.)
    for w, a, m, l in (('+z', z1, (x0 + x1)/2, x1 - x0), ('-z', z0, -(x0 + x1)/2, x1 - x0), ('+x', x1, -(z0 + z1)/2, z1 - z0), ('-x', x0, (z0 + z1)/2, z1 - z0)): e = a + (.045 if w[0] == '+' else -.045); rect(w, e, m - l*.36, m + l*.36, y0 + 1.24, y1 - .08, 'plain', (.10, .13, .15), 5.); [rect(w, e + (.01 if w[0] == '+' else -.01), m - l*.26, m + l*.26, y0 + 1.30 + i*.16, y0 + 1.39 + i*.16, 'plain', (1., .78, .36), 4., 254) for i in range(2)]; rect(w, a + (.01 if w[0] == '+' else -.01), m - l*.3, m + l*.3, y0 + .3, y0 + .9, 'truck', (1, 1, 1), 5., uv=STRIPES)
    beam((x1 + .06, y0 + 1.1, z1 - .1), (x1 + .10, y0 + .35, z1 + .05), .05, 'plain', DARK); beam((x1 + .10, y0 + .35, z1 + .05), (x1 + .06, y0 + .95, z1 - .2), .05, 'plain', DARK)
def shop(s): # the little shop under the roof of the petrol station
    x0, x1, z0, z1, y0, y1 = box(s); block(x0, x1, y0, y0 + .55, z0, z1, 'tile', (.95, .90, .82), 5., '+x-x+z-z'); block(x0, x1, y1 - .5, y1, z0, z1, 'plain', PAINT['red'], 5., '+x-x+z-z')
    for w, a, u0, u1 in (('+x', x1, -z1, -z0), ('-x', x0, z0, z1), ('+z', z1, x0, x1), ('-z', z0, -x1, -x0)):
        n = 4; l = (u1 - u0)/n; sg = 1 if w[0] == '+' else -1; rect(w, a, u0, u1, y0 + .55, y1 - .5, 'plain', PAINT['cream'], 5.)
        for i in range(n):
            p, q = u0 + i*l + .12, u0 + (i + 1)*l - .12
            if i == 1: rect(w, a + sg*.02, p, q, y0 + .02, y1 - .56, 'door', (.24, .42, .50), 5., uv=FULL); continue
            rect(w, a + sg*.02, p, q, y0 + .66, y1 - .60, 'goods', (.95, .72, .46), 5., 130, size=1.4); [rect(w, a + sg*.03, p, q, y, y + .05, 'wood', TIMBER, 3.) for y in (y0 + .98, y0 + 1.36, y0 + 1.72)]
        [rect(w, a + sg*.02, u0 + .3 + i*(u1 - u0 - .6)/3, u0 + .3 + (i + 1)*(u1 - u0 - .6)/3, y1 - .44, y1 - .08, 'truck', (1, 1, 1), 4., uv=BAND(1)) for i in range(3)]
def board(s): # a ring of light high over the crossing
    x0, x1, z0, z1, y0, y1 = box(s); block(x0, x1, y0, y1, z0, z1, 'metal', (.20, .22, .24), 3.); [rect(w, a, u0 + .1, u1 - .1, y0 + .14, y1 - .14, 'plain', (1., .80, .42), 2., 254) for w, a, u0, u1 in (('+x', x1 + .03, -z1, -z0), ('-x', x0 - .03, z0, z1), ('+z', z1 + .03, x0, x1), ('-z', z0 - .03, -x1, -x0))]
def container(s):
    x0, x1, z0, z1, y0, y1 = box(s); t = lighter(PAINT[s['container']], .06); long = z1 - z0 > x1 - x0
    for w, a, u0, u1 in (('+x', x1, -z1, -z0), ('-x', x0, z0, z1), ('+z', z1, x0, x1), ('-z', z0, -x1, -x0)):
        end = (w[1] == 'z') == long; sg = 1 if w[0] == '+' else -1; rect(w, a - sg*.04, u0, u1, y0 + .1, y1 - .1, 'plain' if end else 'ribs', t, 5., size=1.3)
        for p, q in ((u0, u0 + .12), (u1 - .12, u1)): rect(w, a, p, q, y0, y1, 'plain', shade(t, .85), 4.)
        for p, q in ((y0, y0 + .14), (y1 - .14, y1)): rect(w, a, u0 + .12, u1 - .12, p, q, 'plain', shade(t, .85), 4.)
        if end and sg > 0: m = (u0 + u1)/2; rect(w, a - .02, m - .02, m + .02, y0 + .14, y1 - .14, 'plain', DARK, 3.); [rect(w, a + .02, m + q - .025, m + q + .025, y0 + .1, y1 - .1, 'metal', CHROME, 3.) for q in (-.75, -.35, .35, .75)]
    rect('+y', y1, x0, x1, -z1, -z0, 'ribs', shade(t, .95), 4., size=1.3); rect('-y', y0, x0, x1, z0, z1, 'plain', DARK, 2.)
def crash(s): # concrete in red and white
    x0, x1, z0, z1, y0, y1 = box(s); long = z1 - z0 > x1 - x0; l, w = max(x1 - x0, z1 - z0)/2, min(x1 - x0, z1 - z0)/2; n = max(1, round(l*2/1.1)); h = y1 - y0
    with at((x0 + x1)/2, y0, (z0 + z1)/2, 0 if long else math.pi/2):
        for i in range(n): a, b = -l + 2*l*i/n, -l + 2*l*(i + 1)/n; t = (.78, .22, .16) if i % 2 else (.93, .90, .84); [flat(p, 'plain', t, 4., size=2.) for p in ([(w, 0, b), (w, 0, a), (w, .3, a), (w, .3, b)], [(-w, 0, a), (-w, 0, b), (-w, .3, b), (-w, .3, a)], [(w, .3, b), (w, .3, a), (w*.6, h, a), (w*.6, h, b)], [(-w, .3, a), (-w, .3, b), (-w*.6, h, b), (-w*.6, h, a)], [(-w*.6, h, b), (w*.6, h, b), (w*.6, h, a), (-w*.6, h, a)])]
        for sg in (-1, 1): p = [(-w, 0, sg*l), (w, 0, sg*l), (w, .3, sg*l), (w*.6, h, sg*l), (-w*.6, h, sg*l), (-w, .3, sg*l)]; flat(p if sg > 0 else p[::-1], 'plain', (.86, .82, .76), 4.)
def saw(s): # a roof like the teeth of a saw: one steep side is glass
    ax = s['ax']; x0, x1, z0, z1, ya, yb = [s[k] for k in ('x0', 'x1', 'z0', 'z1', 'ya', 'yb')]; hi = max(ya, yb); lo = min(ya, yb); t = (.72, .66, .60); y = lambda x, z: top(s, x, z)
    A, B_ = (z0, z1) if ax == 'x' else (x0, x1)
    for a, b in split(A, B_, 7.): p = [(x0, b), (x1, b), (x1, a), (x0, a)] if ax == 'x' else [(a, z1), (b, z1), (b, z0), (a, z0)]; flat([(u, y(u, v), v) for u, v in p], 'ribs', t, 4.)
    for f in faces(s, ('-y',)): [[rect('-y', f[1], p, q, c, d, 'wood', (.46, .40, .36), 3.) for c, d in split(f[4], f[5], 8.)] for p, q in split(f[2], f[3], 8.)] # its ceiling
    end = '+' if yb > ya else '-'; w = end + ax; at_ = {'+x': x1, '-x': x0, '+z': z1, '-z': z0}[w]; u0, u1 = {'+x': (-z1, -z0), '-x': (z0, z1), '+z': (x0, x1), '-z': (-x1, -x0)}[w]; sg = 1 if end == '+' else -1
    rect(w, at_, u0, u1, lo, hi, 'plain', (.34, .30, .28), 4.)
    for a, b in split(u0 + .2, u1 - .2, 1.7): rect(w, at_ + sg*.02, a + .05, b - .05, lo + .15, hi - .2, 'lattice', (1, 1, 1), 4., 90 + int(jitter(a, at_, 1)*60), uv=FULL)
    for sg2 in (-1, 1): # the two ends
        v = (z1 if sg2 > 0 else z0) if ax == 'x' else (x1 if sg2 > 0 else x0); p = [(x0, lo, v), (x1, lo, v), (x1 if yb > ya else x0, hi, v)] if ax == 'x' else [(v, lo, z1), (v, lo, z0), (v, hi, z1 if yb > ya else z0)]; flat(p if sg2 > 0 else p[::-1], 'brick', TINT['brick'], 4.)
def lantern(s): # glass on top of the engine house
    x0, x1, z0, z1, y0, y1 = box(s)
    for w, a, u0, u1 in (('+x', x1, -z1, -z0), ('-x', x0, z0, z1), ('+z', z1, x0, x1), ('-z', z0, -x1, -x0)):
        rect(w, a, u0, u1, y0, y1, 'plain', (.30, .28, .27), 4.); sg = 1 if w[0] == '+' else -1; [rect(w, a + sg*.02, p + .06, q - .06, y0 + .25, y1 - .3, 'lattice', (1, 1, 1), 4., 120 + int(jitter(p, a, 1)*60), uv=FULL) for p, q in split(u0 + .2, u1 - .2, 1.6)]
    block(x0 - .3, x1 + .3, y1 - .16, y1 - .02, z0 - .3, z1 + .3, 'metal', (.40, .38, .36), 4., '+x-x+z-z-y'); [rect('+y', y1, a, b, -d, -c, 'ribs', (.70, .66, .60), 4.) for a, b in split(x0 - .3, x1 + .3, 8.) for c, d in split(z0 - .3, z1 + .3, 8.)]
def flywheel(s): # it turns the whole mill
    x0, x1, z0, z1, y0, y1 = box(s); long = z1 - z0 > x1 - x0; r = (y1 - y0)/2; w = min(x1 - x0, z1 - z0); c = PAINT['red']
    with at((x0 + x1)/2, y0 + r, (z0 + z1)/2, 0 if long else math.pi/2):
        with at(0, 0, 0, lie='x'): lathe(0, 0, [(r - .28, -w*.30), (r, -w*.30), (r, w*.30), (r - .28, w*.30), (r - .28, -w*.30)], 'metal', c, 22, 5.); lathe(0, 0, [(0, -w*.5), (.34, -w*.5), (.34, w*.5), (0, w*.5)], 'metal', (.86, .66, .30), 12, 4.)
        for i in range(6): a = i/6*2*math.pi; beam((0, math.cos(a)*.3, math.sin(a)*.3), (0, math.cos(a)*(r - .2), math.sin(a)*(r - .2)), .20, 'metal', c)
        l = max(x1 - x0, z1 - z0)/2; block(-w*.42, w*.42, -r, -r + .55, -l, l, 'step', TINT['step'], 4.); [block(*sorted((sg*w*.30, sg*w*.48)), -r + .55, .1, -.32, .32, 'metal', DARK, 4., '+x-x+z-z+y') for sg in (-1, 1)]
def boiler(s): x, z, r, b = s['x'], s['z'], s['r'], s['y1']; lathe(x, z, [(r + .1, 0), (r + .1, .35), (r, .4), (r, b - .4), (r*.8, b - .08), (r*.4, b)], 'metal', (.62, .40, .28), 22, 5.); [lathe(x, z, [(r + .03, y - .05), (r + .03, y + .05)], 'metal', (.30, .22, .20), 22, 3.) for y in (.9, 1.7, 2.4)]; disc(x, b, z, r*.4, 'metal', (.34, .30, .28), 14, 4.); lathe(x, z, [(.34, b - .05), (.30, 8.6)], 'metal', (.34, .30, .28), 10, 3.); lathe(x + r*.72, z, [(.12, b - .3), (.12, 5.)], 'metal', (.80, .56, .30), 6, 3.)
def chimney(s): # tall, round, with iron rings
    x, z, r, y0, y1 = s['x'], s['z'], s['r'], s['y0'], s['y1']; q = lambda y: r*(1 - .34*(y - y0)/(y1 - y0)); ys = [y0, y0 + 3, y0 + 9, y0 + 15, y0 + 21, y1 - 1.4]; lathe(x, z, [(q(y), y) for y in ys] + [(q(y1)*1.16, y1 - 1.1), (q(y1)*1.16, y1 - .3), (q(y1)*1.04, y1), (q(y1)*.76, y1)], 'brick', TINT['brick'], 20, 5.); disc(x, y1 - .3, z, q(y1)*.80, 'plain', (.05, .05, .05), 14, 2.); [lathe(x, z, [(q(y) + .03, y - .09), (q(y) + .03, y + .09)], 'metal', (.30, .24, .22), 20, 3.) for y in ys[1:]]
def vent(s): x, z, r, y0, y1 = s['x'], s['z'], s['r'], s['y0'], s['y1']; lathe(x, z, [(r + .18, y0), (r + .16, y0 + .16), (r, y0 + .2), (r, y1 - .2), (r + .10, y1 - .16), (r + .10, y1), (r - .04, y1)], 'metal', (.44, .32, .27), 10, 4.); disc(x, y1 - .06, z, r, 'plain', (.95, .36, .10), 8, 3., g=150)
def trough(s): x0, x1, z0, z1, y0, y1 = box(s); e = .16; block(x0, x1, y0, y1, z0, z1, 'step', TINT['step'], 5., '+x-x+z-z'); [block(*q, y1 - .12, y1, *p, 'step', shade(TINT['step'], 1.05), 5., '+y+x-x+z-z') for q, p in (((x0, x1), (z0, z0 + e)), ((x0, x1), (z1 - e, z1)), ((x0, x0 + e), (z0 + e, z1 - e)), ((x1 - e, x1), (z0 + e, z1 - e)))]; rect('+y', y1 - .06, x0 + e, x1 - e, -z1 + e, -z0 - e, 'plain', (.14, .30, .32), 5.)
def fire(s): # stones around a small fire
    x, z, r = s['x'], s['z'], s['r']
    for i in range(9): q = i/9*6.283; X, Z = x + math.cos(q)*(r - .16), z + math.sin(q)*(r - .16); lathe(X, Z, [(.19, 0), (.21, .16), (.12, .30), (0, .33)], 'step', shade((.60, .54, .50), jitter(X, Z, .2)), 5, 4.)
    disc(x, .10, z, r - .22, 'plain', (.95, .34, .08), 9, 4., g=254); [beam((x + math.cos(q)*.42, .08, z + math.sin(q)*.42), (x - math.cos(q)*.05, .42, z - math.sin(q)*.05), .09, 'bark', (.26, .18, .14)) for q in (.4, 1.9, 3.3, 4.8)]
def cannon(d):
    with at(d['x'], d['y'], d['z'], d['a']):
        with at(0, .86, -.1, 0, 'z', 1.): lathe(0, 0, [(0, -1.05), (.10, -1.0), (.10, -.9), (.26, -.86), (.25, -.2), (.21, .9), (.24, .98), (.24, 1.1), (.13, 1.1), (.12, .7)], 'metal', (.40, .36, .30), 12, 5.)
        [wheel(sg*.40, .50, -.15, .50, sg*.12, (.50, .36, .24), 12, True) for sg in (-1, 1)]; [block(*sorted((sg*.24, sg*.36)), .30, .72, -1.5, .5, 'wood', shade(TIMBER, .75), 4.) for sg in (-1, 1)]; [lathe(.9 + .26*(i % 2), -.6 + .26*(i//2), [(0, 0), (.11, .05), (.13, .13), (.08, .23), (0, .26)], 'metal', (.24, .24, .25), 7, 3.) for i in range(4)]
def scope(s): x, z, y0, y1 = s['x'], s['z'], s['y0'], s['y1']; lathe(x, z, [(.62, y0), (.55, y0 + .12), (.16, y0 + .2), (.12, y1 - .5), (.2, y1 - .4), (.2, y1 - .2)], 'metal', (.34, .30, .26), 10, 4.); q = np.array((.55, .62, -.56)); q /= np.linalg.norm(q); c = np.array((x, y1 + .1, z)); [beam(c + q*a, c + q*b, w, 'metal', t, 5.) for a, b, w, t in ((-1.2, .9, .30, (.80, .60, .28)), (.9, 1.8, .38, (.24, .28, .34)), (-1.5, -1.2, .16, DARK))]

BOX = dict(train=coach, roofing=roofing, bogie=bogie, under=under, flatwagon=flatwagon, coalwagon=coalwagon, tankwagon=tankwagon, wagon=wagon, engine=engine, crossing=crossing, sacks=sacks, bale=bale, cot=cot, tent=tent, hay=hay, thatch=thatch, bricks=bricks, heap=heap, loom=loom, seats=seats, carpet=carpet, stage=stage, flat=flat_, posters=posters, sign=sign, marquee=marquee, ship=ship, bumper=bumper, fence=fence, pump=pump, shop=shop, board=board, container=container, crash=crash, lantern=lantern, flywheel=flywheel, trough=trough)
ROUND = dict(drum=drum, tyres=tyres, cone=cone, horse=horse, round=round_, boiler=boiler, chimney=chimney, vent=vent, fire=fire, scope=scope)
DECO = dict(car=car, rick=rick, truck=truck, bus=bus, cart=cart, boat=boat, dodgem=dodgem, rails=rails, engine=steam, clock=clock, cannon=cannon, legs=legs, shipframe=shipframe)
