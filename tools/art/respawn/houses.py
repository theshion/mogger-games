"""What houses are made of: steps, arches, windows, doors, balconies, columns, domes, trees, stalls and the stone caps on walls."""
from draw import *

# ---------------------------------------------------------------- steps
def stairs(s):
    ax = s['ax']; up = s['yb'] > s['ya']; run = (s['x1'] - s['x0']) if ax == 'x' else (s['z1'] - s['z0']); rise = abs(s['yb'] - s['ya']); n = max(2, round(rise/.2)); lay = MAT[s['m']]; t = shade(TINT[s['m']], jitter(s['x0'], s['z0'], .03)); lo = min(s['ya'], s['yb']); k = SIZE[lay]
    A, B = (s['x0'], s['x1']) if ax == 'x' else (s['z0'], s['z1']); C, D = (s['z0'], s['z1']) if ax == 'x' else (s['x0'], s['x1']); w = D - C; c = chart(w, run + rise, 6.); r, h = run/n, rise/n; q = 0.
    def at(l, y, v): a = A + l if up else B - l; return (a, y, v) if ax == 'x' else (v, y, a)
    flip = (ax == 'x') == up # which side is left when going up
    a, b = (C, D) if flip else (D, C)
    with size(9., 1): z_ = run + rise; quad([at(0, lo, a), at(0, lo, b), at(run, lo + rise, b), at(run, lo + rise, a)], [(0, 0), (w/k, 0), (w/k, z_/k), (0, z_/k)], [(0, 0), (w, 0), (w, z_), (0, z_)], c, shade(t, .95), L[lay]) # one slope for people who are far away
    NOW[0] = .2
    for i in range(n):
        y0, y1 = lo + i*h, lo + (i + 1)*h; l0, l1 = i*r, (i + 1)*r
        quad([at(l0, y0, a), at(l0, y0, b), at(l0, y1, b), at(l0, y1, a)], [(0, q/k), (w/k, q/k), (w/k, (q + h)/k), (0, (q + h)/k)], [(0, q), (w, q), (w, q + h), (0, q + h)], c, shade(t, .86), L[lay]); q += h
        quad([at(l0, y1, a), at(l0, y1, b), at(l1, y1, b), at(l1, y1, a)], [(0, q/k), (w/k, q/k), (w/k, (q + r)/k), (0, (q + r)/k)], [(0, q), (w, q), (w, q + r), (0, q + r)], c, t, L[lay]); q += r
    NOW[0] = None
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
        with size(.15): [face([((i + 1)*r, lo + (i + 1)*h), (i*r, lo + i*h), (i*r, lo + (i + 1)*h)]) for i in range(n)]
    ends(s, lay, t)
    if s.get('thin'): # from below
        c = chart(w, math.hypot(run, rise), 3.); z_ = math.hypot(run, rise); quad([at(0, lo - .3, b), at(0, lo - .3, a), at(run, lo + rise - .3, a), at(run, lo + rise - .3, b)], [(0, 0), (w/k, 0), (w/k, z_/k), (0, z_/k)], [(0, 0), (w, 0), (w, z_), (0, z_)], c, shade(t, .8), L[lay])
def ends(s, lay, t): # the two upright ends of stairs and ramps
    ax = s['ax']
    for w, y in (('-' + ax, s['ya']), ('+' + ax, s['yb'])):
        lo = y - .3 if s.get('thin') else s['y0']
        if y - lo > .03: [rect(*f, lay, shade(t, .93), 5.) for f in faces({**s, 'k': 'b', 'y0': lo, 'y1': y}, (w,)) if f[5] - f[4] > .02]
def slope(s): # a ramp without steps
    ax = s['ax']; lay = MAT[s['m']]; t = TINT[s['m']]; k = SIZE.get(lay, 1.8); x0, x1, z0, z1, ya, yb = s['x0'], s['x1'], s['z0'], s['z1'], s['ya'], s['yb']; y = lambda x, z: top(s, x, z); w, h = (x1 - x0, z1 - z0); c = chart(w, h*1.1, 5.); p = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]; thin = s.get('thin')
    quad([(a, y(a, b), b) for a, b in p], [(a/k, -b/k) for a, b in p] if ax == 'z' else [(b/k, a/k) for a, b in p], [(a - x0, z1 - b) for a, b in p], c, t, L[lay])
    if thin: c = chart(w, h, 3.); q = p[::-1]; quad([(a, y(a, b) - .3, b) for a, b in q], [(a/k, -b/k) for a, b in q], [(a - x0, z1 - b) for a, b in q], c, shade(t, .8), L[lay])
    for v, o in ((0, -.02), (1, .02)): # the sides, where they are open
        f = (lambda q, y_: (q, y_, (z0, z1)[v])) if ax == 'x' else (lambda q, y_: ((x0, x1)[v], y_, q)); a, b = (x0, x1) if ax == 'x' else (z0, z1); m = lambda e: (a + (b - a)*e, ya + (yb - ya)*e - .15)
        if all(full(*(np.array(f(*m(e))) + ((0, 0, o) if ax == 'x' else (o, 0, 0)))) for e in (.15, .5, .85)): continue
        lo = (ya - .3, yb - .3) if thin else (s['y0'], s['y0']); q = [(a, lo[0]), (b, lo[1]), (b, yb), (a, ya)]; q = [e for i, e in enumerate(q) if math.dist(e, q[i - 1]) > .02]; q = q if (v == 1) == (ax == 'x') else q[::-1]
        if len(q) > 2: flat([f(*e) for e in q], lay, shade(t, .93), 4.)
    ends(s, lay, t)
def curve(w, h, n=9): # half of a pointed arch from the wall to the top
    a = [(-w/2 + w/2*(1 - math.cos(q)), h*math.sin(q)**.92) for q in np.linspace(0, math.pi/2, n)]; return a + [(-x, y) for x, y in a[-2::-1]]
def arch(way, at, t, a, b, y1, lay, tint, rise=None, deep=None): # fills the corners of an opening; the opening goes from a to b and up to y1
    w = b - a; h = rise or min(w*.46, 1.5); m = (a + b)/2; k = SIZE[lay]; T = t/2; c0 = [chart(w, h, 7.) for _ in (0, 1)]; fine = curve(w, h, 7 if w < 3 else 9); l = sum(math.dist(p, q) for p, q in zip(fine, fine[1:])); c1 = chart(t, l, 7.)
    for C, s_, f_ in ((fine, .2, 0), (curve(w, h, 3), 9., 1)):
        with size(s_, f_):
            for sg, c in ((1, c0[0]), (-1, c0[1])):
                f = ('+z' if sg > 0 else '-z') if way == 'x' else ('+x' if sg > 0 else '-x'); du = WAYS[f][0]; d = du[0] or du[2]; fl = lambda u: m + u*d
                for (u0, v0), (u1, v1) in zip(C, C[1:]): q = [(u0, v0), (u1, v1), (u1, h), (u0, h)]; p = [((fl(u), y1 - h + v, at + sg*T) if way == 'x' else (at + sg*T, y1 - h + v, fl(u))) for u, v in q]; quad(p, [(u/k, v/k) for u, v in q], [(u + w/2, v) for u, v in q], c, tint, L[lay])
            s = 0; j = l/sum(math.dist(p, q) for p, q in zip(C, C[1:]))
            for (u0, v0), (u1, v1) in zip(C, C[1:]):
                e = math.dist((u0, v0), (u1, v1))*j; g = lambda u, v, z: (m + u, y1 - h + v, at + z) if way == 'x' else (at + z, y1 - h + v, m + u); p = [g(u0, v0, T), g(u0, v0, -T), g(u1, v1, -T), g(u1, v1, T)]
                if way == 'z': p = p[::-1]
                q = [(0, s), (t, s), (t, s + e), (0, s + e)]; q = q[::-1] if way == 'z' else q; quad(p, [(a_/k, b_/k) for a_, b_ in q], q, c1, shade(tint, .9), L[lay]); s += e
def small(k): return size(k if NOW[0] is None else min(k, NOW[0]))
class Wall: # draws on a wall: x to the right, y up, z out of it
    def __init__(self, w, at, u, v, wide, high, d=7.): self.w, self.at, self.u, self.v = w, at, u, v; self.c = chart(wide, high, d); self.o = (wide/2, 0.)
    def p(self, x, y, z): return spot(self.w, self.at, self.u + x, self.v + y, z)
    def face(self, x0, x1, y0, y1, z, lay, t, g=0, uv=None):
        k = SIZE.get(lay, 1.); q = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        with small(min(x1 - x0, y1 - y0)): quad([self.p(a, b, z) for a, b in q], uv or [(a/k, b/k) for a, b in q], [(a + self.o[0], b + self.o[1]) for a, b in q], self.c, t, L[lay], g)
    def bar(self, x0, x1, y0, y1, z, lay, t, z0=0., top=True, low=True, side=True): # a box standing out of the wall; its sides borrow the light of the front
        self.face(x0, x1, y0, y1, z, lay, t); k = SIZE.get(lay, 1.); st = lambda a, b: (a + self.o[0], b + self.o[1])
        def e(a, b, dark): quad([self.p(*a, z0), self.p(*b, z0), self.p(*b, z), self.p(*a, z)], [(0, 0), (math.dist(a, b)/k, 0), (math.dist(a, b)/k, (z - z0)/k), (0, (z - z0)/k)], [st(*a), st(*b), st(*b), st(*a)], self.c, shade(t, dark), L[lay])
        with small(min(z - z0, x1 - x0)):
            if low: e((x0, y0), (x1, y0), .6)
            if top: e((x1, y1), (x0, y1), 1.)
        with small(min(z - z0, y1 - y0, .2)):
            if side: e((x0, y1), (x0, y0), .85); e((x1, y0), (x1, y1), .85)
    def pane(self, w, h, y, z, lay, t, g=0, tip=.36, uv01=True): # the inside of an opening with a pointed top
        y1 = y + h - w*tip; q = lambda u, v: ((u/w + .5), (v - y)/h) if uv01 else (u/SIZE[lay], v/SIZE[lay]); st = lambda a, b: (a + self.o[0], b + self.o[1]); a = [(-w/2, y), (w/2, y), (w/2, y1), (-w/2, y1)]
        with small(w): quad([self.p(u, v, z) for u, v in a], [q(u, v) for u, v in a], [st(u, v) for u, v in a], self.c, t, L[lay], g)
        for C, s_, f_ in ((curve(w, w*tip, 5), .2, 0), (curve(w, w*tip*.92, 2), 9., 1)):
            with size(min(s_, w) if not f_ else w, f_): [tri([self.p(u, v, z) for u, v in a], [q(u, v) for u, v in a], [st(u, v) for u, v in a], self.c, t, L[lay], g) for (u0, v0), (u1, v1) in zip(C, C[1:]) for a in ([(0, y1), (u1, y1 + v1), (u0, y1 + v0)],)]
    def ring(self, w, h, y, z, e, lay, t, tip=.36): # the frame around it, from floor to floor
        r = w*tip; w -= .05; e += .025; C = [(-w/2, -h + r)] + curve(w, r - .02, 6 if w > 1.6 else 4) + [(w/2, -h + r)]; y1 = y + h - r; k = SIZE.get(lay, 1.); st = lambda a, b: (a + self.o[0], b + self.o[1]); s = 0
        def far(u, v): n = math.hypot(u, max(v, 0)) or 1; return (u + e*(u/n if v > 0 else math.copysign(1, u)), v + (e*max(v, 0)/n*1.25))
        for (u0, v0), (u1, v1) in zip(C, C[1:]):
            (a0, b0), (a1, b1) = far(u0, v0), far(u1, v1); l = math.dist((u0, v0), (u1, v1)); q = [(u0, v0), (u1, v1), (a1, b1), (a0, b0)]; uv = [(s/k, e/k), ((s + l)/k, e/k), ((s + l)/k, 0), (s/k, 0)]
            with small(e + .03): quad([self.p(u, y1 + v, z) for u, v in q], uv, [st(u, y1 + v) for u, v in q], self.c, t, L[lay])
            with small(z*.9):
                quad([self.p(a0, y1 + b0, 0), self.p(a0, y1 + b0, z), self.p(a1, y1 + b1, z), self.p(a1, y1 + b1, 0)], uv, [st(a0, y1 + b0), st(a0, y1 + b0), st(a1, y1 + b1), st(a1, y1 + b1)], self.c, shade(t, .8), L[lay])
                quad([self.p(u0, y1 + v0, z), self.p(u0, y1 + v0, -.05), self.p(u1, y1 + v1, -.05), self.p(u1, y1 + v1, z)], uv, [st(u0, y1 + v0), st(u0, y1 + v0), st(u1, y1 + v1), st(u1, y1 + v1)], self.c, shade(t, .7), L[lay])
            s += l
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
        if abs(q[0]) > 175.6 or abs(q[2]) > 175.6 or l < 2.5: continue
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
    NOW[0] = .2
    for i in range(6): # branches
        a = i*1.05 + rs.random()*.6; l = (1.3 + rs.random()*1.1)*big; up = .7 + rs.random()*.8; p0 = np.array([x + lx*.8, y + h*(.72 + .25*rs.random()), z + lz*.8]); p1 = p0 + np.array([math.cos(a)*l, up*big, math.sin(a)*l]); d = (p1 - p0)/np.linalg.norm(p1 - p0); u = np.cross(d, (0, 1, 0)); u /= np.linalg.norm(u); v = np.cross(u, d); c = chart(.4, l, 3.)
        for j in range(4): e = lambda q_, r, p: tuple(p + (u*math.cos(q_) + v*math.sin(q_))*r); m, n = j*math.pi/2, (j + 1)*math.pi/2; quad([e(n, .11*big, p0), e(m, .11*big, p0), e(m, .035*big, p1), e(n, .035*big, p1)], [(0, 0), (.3, 0), (.3, l), (0, l)], [(j*.1, 0), (j*.1 + .1, 0), (j*.1 + .1, l), (j*.1, l)], c, t, L['bark'])
        blobs.append((p1, 1.15*big*(.8 + rs.random()*.4)))
    NOW[0] = None; blobs.append((np.array([x + lx, y + h + 1.5*big, z + lz]), 1.5*big)); blobs.append((np.array([x + lx, y + h + .6*big, z + lz]), 1.3*big))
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
        with size(9., 1):
            for sg in (1, -1): at = (s['z1'] - e if sg > 0 else s['z0'] + e) if lx > lz else (s['x1'] - e if sg > 0 else s['x0'] + e); pr = [(-.42, 0), (.42, 0), (.28, .62), (-.28, .62)]; quad([((m + u*sg, y + v, at) if lx > lz else (at, y + v, m - u*sg)) for u, v in pr], [(u/k, v/k) for u, v in pr], [(u + .6, v) for u, v in pr], c, t, L['sand'])
        NOW[0] = .24
        for sg in (1, -1): # a rounded tooth: front and back
            at = (s['z1'] - e if sg > 0 else s['z0'] + e) if lx > lz else (s['x1'] - e if sg > 0 else s['x0'] + e); pr = [(-.42, 0), (.42, 0), (.42, .38), (0, .74), (-.42, .38)]; q = [((m + u*sg, y + v, at) if lx > lz else (at, y + v, m - u*sg)) for u, v in pr]; uv = [(u/k, v/k) for u, v in pr]; st = [(u + .6, v) for u, v in pr]
            quad([q[0], q[1], q[2], q[4]], [uv[i_] for i_ in (0, 1, 2, 4)], [st[i_] for i_ in (0, 1, 2, 4)], c, t, L['sand']); tri([q[4], q[2], q[3]], [uv[4], uv[2], uv[3]], [st[4], st[2], st[3]], c, t, L['sand'])
        A, B_ = ((s['z0'] + e, s['z1'] - e) if lx > lz else (s['x0'] + e, s['x1'] - e)); pr = [(-.42, 0), (-.42, .38), (0, .74), (.42, .38), (.42, 0)]
        for (u0, v0), (u1, v1) in zip(pr, pr[1:]): q = [(m + u0, y + v0, B_), (m + u1, y + v1, B_), (m + u1, y + v1, A), (m + u0, y + v0, A)] if lx > lz else [(A, y + v0, m + u0), (A, y + v1, m + u1), (B_, y + v1, m + u1), (B_, y + v0, m + u0)]; quad(q, [(0, 0), (.2, 0), (.2, .2), (0, .2)], [(u0 + .6, v0 + .02), (u1 + .6, v1 + .02), (u1 + .6, v1 + .02), (u0 + .6, v0 + .02)], c, shade(t, .95), L['sand'])
        NOW[0] = None
def mound(x, y, z, r, t): lathe(x, z, [(r*.8, y), (r, y + .16), (r*.94, y + .18)], 'cloth', (.72, .55, .36), 7, 4.); lathe(x, z, [(r*.93, y + .15), (r*.6, y + .30), (r*.25, y + .44), (0, y + .48)], 'goods', t, 7, 4.)
def stall(s):
    c = CLOTH[s['stall']]; x0, x1, z0, z1 = s['x0'], s['x1'], s['z0'], s['z1']; rs = np.random.default_rng(int(x0*13 + z0*7 + 5000)); block(x0, x1, 0, .97, z0, z1, 'cloth', tuple(q*.8 + .1 for q in c), 5., '+x-x+z-z'); block(x0 - .06, x1 + .06, .93, 1., z0 - .06, z1 + .06, 'wood', (.66, .49, .34), 5., '+x-x+z-z+y-y')
    lx, lz = x1 - x0, z1 - z0; nx, nz = max(1, round(lx/.62)), max(1, round(lz/.62)); kind = rs.integers(3)
    for i in range(nx):
        for j in range(nz):
            if rs.random() < .16: continue
            x, z = x0 + lx*(i + .5)/nx, z0 + lz*(j + .5)/nz; t = SPICE[rs.integers(len(SPICE))]
            with fine():
                if kind < 2: mound(x, 1., z, .25, t)
                else: h = .16 + .3*rs.random(); block(x - .2, x + .2, 1., 1. + h, z - .22, z + .22, 'cloth', t, 4.)
def awning(d):
    x, z = d['x'], d['z']; w, l = (1.35, 1.9) if d['a'] else (1.9, 1.35); t = CLOTH[d['c']]; lt = tuple(q*.75 + .2 for q in t); y = 2.75
    for a in (-1, 1):
        for b in (-1, 1): lathe(x + a*w, z + b*l, [(.05, 0), (.04, y - .1)], 'wood', (.5, .37, .26), 5, 3.)
    n = 6; c = chart(2*w, 2*l, 6.); c2 = chart(2*w, 2*l, 4.); f = lambda u, v: (x + w*u*1.08, y + .42*(1 - (u if not d['a'] else v)**2)**.5*.0 + .34*(1 - abs(u if d['a'] else v)) - .16*(1 - (v if d['a'] else u)**2)*.6, z + l*v*1.08); k = SIZE['awning']; NOW[0] = .2
    with size(9., 1): q = [(-1, 1), (1, 1), (1, -1), (-1, -1)]; st = [((u + 1)*w, (v + 1)*l) for u, v in q]; uv = [((v*l if d['a'] else u*w)/k, (u*w if d['a'] else v*l)/k) for u, v in q]; p = [(x + w*u*1.08, y + .1, z + l*v*1.08) for u, v in q]; quad(p, uv, st, c, lt, L['awning']); quad([(a, b - .02, e) for a, b, e in p[::-1]], uv[::-1], st[::-1], c2, shade(lt, .72), L['awning'])
    for i in range(n):
        for j in range(n):
            u0, u1, v0, v1 = [-1 + 2*q/n for q in (i, i + 1, j, j + 1)]; q = [(u0, v1), (u1, v1), (u1, v0), (u0, v0)]; st = [((u + 1)*w, (v + 1)*l) for u, v in q]; uv = [((v*l if d['a'] else u*w)/k, (u*w if d['a'] else v*l)/k) for u, v in q]; quad([f(*e) for e in q], uv, st, c, lt, L['awning']); q2 = [(p[0], p[1] - .015, p[2]) for p in (f(*e) for e in q[::-1])]; quad(q2, uv[::-1], st[::-1], c2, shade(lt, .72), L['awning'])
    for way, sg in (('x', 1), ('x', -1), ('z', 1), ('z', -1)): # the hanging edge
        for i in range(n):
            a, b = -1 + 2*i/n, -1 + 2*(i + 1)/n; p, q = (f(a, sg), f(b, sg)) if way == 'x' else (f(sg, a), f(sg, b)); m = ((p[0] + q[0])/2, (p[1] + q[1])/2 - .3, (p[2] + q[2])/2); o = [(0, 0), (.4, 0), (.4, .2), (0, .2)]; uv = [(0, 0), (.25, 0), (.25, .1), (0, .1)]
            for r in (0, 1): # two sides, a finger apart, so that each gets its own light
                gap = (-.007 if r else .007)*(1 if way == 'x' else -1); off = lambda k: (k[0], k[1], k[2] + gap) if way == 'x' else (k[0] + gap, k[1], k[2]); e = [off(k) for k in ((p[0], p[1] - .16, p[2]), (q[0], q[1] - .16, q[2]), q, p)]; c = chart(.4, .3, 5.); n_ = off(m)
                quad(e[::-1] if r else e, uv[::-1] if r else uv, o[::-1] if r else o, c, lt, L['awning']); tri([n_, e[0], e[1]] if r else [n_, e[1], e[0]], uv[:3], o[:3], c, lt, L['awning'])
    NOW[0] = None
