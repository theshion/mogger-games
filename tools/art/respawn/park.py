"""The statues of the meme park (public/js/respawn/park.js says where they stand). All of them are our own. Everything looks to +z and is turned afterwards.
MAP=park makes the other tools use this file."""
from draw import *; from things import *; from houses import bush, coping, TINT as _T
INK, GOLD, WHITE, PINK, AQUA, LILAC, AMBER, SKIN = (.11, .10, .15), (.98, .74, .20), (.95, .94, .93), (.96, .22, .50), (.08, .68, .68), (.48, .34, .92), (.99, .66, .16), (.95, .55, .48)
COL = dict(rose=PINK, teal=AQUA, blue=(.26, .40, .95), saffron=AMBER, mint=(.28, .62, .20), ketchup=(.86, .10, .08), indigo=LILAC)
GLOW = dict(neon=255, garden=254, bulb=254, fire=254, warm=254, pool=253, violet=252, white=251); SHINE = dict(neon=(1., .32, .62), garden=(1., .74, .40), bulb=(1., .78, .46), fire=(1., .56, .28), warm=(1., .7, .4), pool=(.36, 1., .92), violet=(.68, .48, 1.), white=(1., .96, 1.))
V = lambda *a: np.array(a, float); mixc = lambda a, b, k: tuple(p + (q - p)*cl(k, 0, 1) for p, q in zip(a, b)); DECO_ = {}
def thing(f): DECO_[f.__name__.rstrip('_')] = lambda d: placed(f, d); return f
def placed(f, d):
    with at(d['x'], d['y'], d['z'], d.get('a') or 0): f(d)

# ---------------------------------------------------------------- round shapes
def skin(R, lay, t, d=4., caps='', g=0, big=None): # a skin over rings of points; each ring runs counter-clockwise for somebody who looks back from where the rings lead to. t: a colour, or a function of (point, ring)
    k = SIZE.get(lay, 1.); R = [np.array(r, float) for r in R]; n = len(R[0]); per = max(np.linalg.norm(r - np.roll(r, -1, 0), axis=1).sum() for r in R); s = [0.]
    for a, b in zip(R, R[1:]): s.append(s[-1] + max(.01, float(np.median(np.linalg.norm(b - a, axis=1)))))
    c = chart(per, s[-1], d, big or max(.05, min(per/3, s[-1]))); m = R[len(R)//2]; q = np.r_[0., np.cumsum(np.linalg.norm(m - np.roll(m, -1, 0), axis=1))]; q = q*per/q[-1]; f = max(1, round(per/k))/per; col = t if callable(t) else lambda j, i: t
    for i in range(len(R) - 1):
        for j in range(n):
            e = (j + 1) % n; quad([tuple(R[i + 1][j]), tuple(R[i][j]), tuple(R[i][e]), tuple(R[i + 1][e])], [(a*f, b/k) for a, b in ((q[j], s[i + 1]), (q[j], s[i]), (q[j + 1], s[i]), (q[j + 1], s[i + 1]))], [(q[j], s[i + 1]), (q[j], s[i]), (q[j + 1], s[i]), (q[j + 1], s[i + 1])], c, [col(j, i + 1), col(j, i), col(e, i), col(e, i + 1)], L[lay], g)
    for e in caps: r = R[-1] if e == '+' else R[0][::-1]; flat(r, lay, col(0, len(R) - 1 if e == '+' else 0), d, g=g)
def ball(x, y, z, rx, ry, rz, lay, t, n=16, m=9, d=4., g=0): skin([[(x + rx*s*math.cos(a), y + ry*s*math.sin(a), z - rz*math.cos(math.pi*i/m)) for a in np.linspace(0, 2*math.pi, n + 1)[:-1]] for i in range(m + 1) for s in (max(.03, math.sin(math.pi*i/m)),)], lay, t, d, g=g, big=min(2*rx, 2*ry, 2*rz))
def curve(p, n=3): # a smooth line through points (any numbers a point)
    p = [np.array(q, float) for q in p]; o = []
    for i in range(len(p) - 1):
        a, b, c, e = p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]
        for k in range(n): t = k/n; o.append(.5*(2*b + (c - a)*t + (2*a - 5*b + 4*c - e)*t*t + (3*b - a - 3*c + e)*t**3))
    return o + [p[-1]]
def tube(p, r, lay, t, n=8, d=4., caps='+-', g=0, turn=(0, 1, 0), big=None): # along a line; r: one number, one for each point, or pairs (across, up)
    p = [V(*q) for q in p]; m = len(p); r = [r]*m if np.isscalar(r) else list(r); r = [(q, q) if np.isscalar(q) else q for q in r]; R = []; S = None
    for i in range(m):
        T = p[min(i + 1, m - 1)] - p[max(i - 1, 0)]; T /= np.linalg.norm(T) or 1; q = np.cross(turn, T); l = np.linalg.norm(q)
        if l < .15 and S is not None: q = S - T*(S @ T); l = np.linalg.norm(q)
        elif l < .15: q = np.cross((0, 0, 1) if abs(T[2]) < .9 else (1, 0, 0), T); l = np.linalg.norm(q)
        S = q/l; U = np.cross(T, S); R.append([p[i] + S*math.cos(a)*r[i][0] + U*math.sin(a)*r[i][1] for a in np.linspace(0, 2*math.pi, n + 1)[:-1]])
    skin(R, lay, t, d, caps, g, big)
def worm(p, lay, t, n=16, k=3, **o): q = curve(p, k); tube([e[:3] for e in q], [(e[3], e[4]) for e in q], lay, t, n, **o) # points (x, y, z, across, up)
def sup(a, b, n=20, p=3., x=0., y=0.): return [(x + a*math.copysign(abs(math.cos(q))**(2/p), math.cos(q)), y + b*math.copysign(abs(math.sin(q))**(2/p), math.sin(q))) for q in np.linspace(0, 2*math.pi, n + 1)[:-1]] # something between an oval and a box
def rbox(x0, x1, y0, y1, z0, z1, lay, t, c=.15, d=5., g=0): # a box with soft edges
    f = lambda e: [(x0 + e + c, y0 + e), (x1 - e - c, y0 + e), (x1 - e, y0 + e + c), (x1 - e, y1 - e - c), (x1 - e - c, y1 - e), (x0 + e + c, y1 - e), (x0 + e, y1 - e - c), (x0 + e, y0 + e + c)]; e = c*.5
    skin([[(x, y, z) for x, y in f(i)] for z, i in ((z0, e), (z0 + e, 0), (z1 - e, 0), (z1, e))], lay, t, d, '+-', g, min(x1 - x0, y1 - y0, z1 - z0))
def patch(f, nu, nv, lay, t, d=4., g=0, uv=None): # a curved face: f(a, b) for a to the right and b up, both 0..1
    p = [[V(*f(i/nu, j/nv)) for i in range(nu + 1)] for j in range(nv + 1)]; W = sum(np.linalg.norm(p[nv//2][i + 1] - p[nv//2][i]) for i in range(nu)); H_ = sum(np.linalg.norm(p[j + 1][nu//2] - p[j][nu//2]) for j in range(nv)); c = chart(W, H_, d); k = SIZE.get(lay, 1.)
    for j in range(nv):
        for i in range(nu): q = ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)); quad([tuple(p[b][a]) for a, b in q], [uv(a/nu, b/nv) if uv else (W*a/nu/k, H_*b/nv/k) for a, b in q], [(W*a/nu, H_*b/nv) for a, b in q], c, [t(a/nu, b/nv) for a, b in q] if callable(t) else t, L[lay], g)
def arc(r, a0, a1, y0, y1, lay, t, n=12, inner=False, d=4., nv=1, bulge=0., **o): # a piece of a round wall. Angles as in the game: 0 looks to +z, a quarter to +x
    def f(u, v): a = a0 + (a1 - a0)*(1 - u if inner else u); q = r + bulge*math.sin(v*math.pi); return q*math.sin(a), y0 + (y1 - y0)*v, q*math.cos(a)
    patch(f, n, nv, lay, t, d, **o)
def dot(x, y, z, r, lay, t, n=14, d=5., g=0, ry=None): flat([(x + r*math.cos(a), y + (ry or r)*math.sin(a), z) for a in np.linspace(0, 2*math.pi, n + 1)[:-1]], lay, t, d, g=g) # a round spot that looks to +z
def eye(x, y, z, r, lid, a=0., iris=None, drop=.42, look=(0, 0)): # half closed: nothing here surprises them any more
    with at(x, y, z, a):
        ball(0, 0, 0, r, r, r*.42, 'plain', WHITE, 16, 8, 5.); q = r*.40
        if iris: dot(look[0]*r, look[1]*r, q + .01, r*.62, 'plain', iris)
        dot(look[0]*r, look[1]*r, q + .03, r*(.34 if iris else .42), 'plain', (.04, .03, .05)); dot((look[0] + .14)*r, (look[1] + .1)*r, q + .045, r*.11, 'plain', WHITE, 8)
        R = r*1.10; f = lambda u, v: (-math.cos(u*math.pi)*math.cos(w(v))*R, math.sin(w(v))*R, math.sin(u*math.pi)*math.cos(w(v))*R*.62); w = lambda v: math.asin(.55 - drop) + (math.pi/2 - math.asin(.55 - drop))*v; patch(f, 12, 5, 'plain', lid, 5.); tube([(-math.cos(u*math.pi)*math.cos(w(0))*R, math.sin(w(0))*R, math.sin(u*math.pi)*math.cos(w(0))*R*.64) for u in np.linspace(0, 1, 9)], r*.07, 'plain', shade(lid, .35), 5)
def mouth(x, y, z, w, h=.1, t=INK, bow=0.): tube([(x + w*q, y + bow*(1 - q*q) , z) for q in np.linspace(-1, 1, 5)], (h), 'plain', t, 6)
def neon(p, c, r=.05, n=5): tube(p, r, 'plain', SHINE[c], n, 1., '', GLOW[c], big=.3)
def circle(r, y, n=40, a0=0., a1=2*math.pi): return [(r*math.sin(a), y, r*math.cos(a)) for a in np.linspace(a0, a1, n + 1)]
def turned(p, lay, t, n=16, d=4., **o): lathe(0, 0, p, lay, t, n, d, **o)

def shoe(c, c2): # a sneaker that is far too big: 7 long, 2.8 wide, 2.5 high
    f = lambda z, w, b, t: [(x, y, z) for x, y in sup(w, (t - b)/2, 14, 2.9, 0, (b + t)/2)]
    skin([f(z, w, 0, h) for z, w, h in ((-2.62, .7, .5), (-2.5, 1.2, .62), (0, 1.3, .6), (2.4, 1.42, .6), (4.0, 1.3, .62), (4.5, .7, .55))], 'plain', WHITE, 5., '+-'); q = ((-2.45, .7, 1.7), (-2.3, 1.08, 2.45), (-1, 1.14, 2.5), (.5, 1.18, 2.44), (1.5, 1.24, 1.85), (2.8, 1.28, 1.38), (3.8, 1.10, 1.1), (4.3, .6, .8)); skin([f(z, w, .45, h) for z, w, h in q], 'plain', lambda j, i: c if i < 5 else c2, 5., '+-')
    for s in (-1, 1): tube([(s*1.20, .9, -2), (s*1.27, 1.15, -.2), (s*1.30, .95, 1.6)], (.09), 'plain', c2, 5); tube([(s*1.2, 1.45, -2), (s*1.26, 1.6, -.4), (s*1.29, 1.25, 1.5)], (.09), 'plain', c2, 5)
    for i in range(4): z = .7 + i*.42; y = 2.36 - i*.27; tube([(-.72, y - .04, z), (0, y + .1, z), (.72, y - .04, z)], .09, 'plain', WHITE, 5)
    tube([(0, 2.3, -.9), (0, 2.72, -.9)], .86, 'plain', c2, 12); dot_up(0, 2.73, -.9, .7, INK)
def dot_up(x, y, z, r, t, lay='plain', n=14, d=5., g=0): disc(x, y, z, r, lay, t, n, d, g=g)
def sandal(w, h, e, c, strap=1.): # a slipper standing on its heel: w wide, h high, e thick
    o = lambda k, y=0.: [(x*(1 - .12*math.exp(-((v/h - .42)/.16)**2)), v) for x, v in sup(w/2*k, h/2*(1 - (1 - k)*w/h), 24, 2.7, 0, h/2)]; q = e/2
    skin([[(x, y, z) for x, y in o(k)] for z, k in ((-q, .9), (-q*.7, 1.), (q*.2, 1.))], 'plain', c, 4., '-'); skin([[(x, y, z) for x, y in o(k)] for z, k in ((q*.2, 1.), (q*.8, 1.), (q, .92))], 'plain', WHITE, 4., '+')
    for r in range(4): [dot((i - 1)*w*.2, h*(.14 + r*.07), q + .01, w*.035, 'plain', shade(c, .8), 6) for i in range(3)]
    for s in (-1, 1): tube(curve([(0, h*.74, q), (s*w*.16, h*.68, q + w*.26*strap), (s*w*.36, h*.52, q + w*.30*strap), (s*w*.49, h*.36, q*.6)], 3), [(w*.085, w*.04)]*10, 'plain', c, 7)
    ball(0, h*.74, q + .02, w*.07, w*.07, w*.07, 'plain', c, 8, 5)

# ---------------------------------------------------------------- pigeon square
@thing
def pigeon(d):
    for s, c in ((-1, PINK), (1, PINK)):
        with at(s*2.3, 0, 0): shoe(WHITE if s else 0, c)
        tube([(s*2.3, 2.6, -.8), (s*2.3, 3.5, -.75)], (.6), 'plain', WHITE, 10); tube(curve([(s*2.3, 3.4, -.7), (s*2.32, 4.6, -.5), (s*2.2, 6.2, -.8)]), .40, 'plain', SKIN, 9); tube([(s*2.3, 3.28, -.75), (s*2.3, 3.44, -.75)], .64, 'plain', AQUA, 10)
    a, b, gr, vi = (.42, .46, .62), (.58, .62, .76), (.06, .58, .46), (.58, .22, .72)
    def fur(j, i): k = i/21; n = .5 + .5*math.sin(j*1.57 + i*1.3); return mixc(a, b, k*2) if k < .58 else mixc(mixc(b, vi, (k - .58)*7), mixc(gr, vi, n*.6), (k - .66)*6)
    worm([(0, 7.3, -6.2, .7, .4), (0, 7.5, -4.6, 1.8, 1.4), (0, 7.8, -2.2, 3.0, 2.6), (0, 8.0, .4, 3.5, 3.1), (0, 8.7, 2.3, 3.3, 2.9), (0, 10.0, 3.3, 2.6, 2.35), (0, 11.5, 3.6, 2.0, 1.95), (0, 12.7, 3.7, 1.72, 1.75)], 'plain', fur, 20); ball(0, 13.3, 3.85, 1.8, 1.7, 1.9, 'plain', b, 20, 12)
    for s in (-1, 1):
        with at(s*3.0, 8.3, -1.2, s*-.10, tilt=.16): ball(0, 0, 0, .95, 2.15, 4.4, 'plain', lambda j, i: (.20, .22, .32) if i in (3, 5) else (.52, .56, .70), 14, 13)
        eye(s*1.02, 13.65, 5.25, .74, b, s*.46, (1., .48, .10), .40, (-s*.12, -.05))
    for i in range(5):
        with at(0, 7.3, -5.0, (i - 2)*.15): rbox(-.62, .62, -.1 - abs(i - 2)*.04, .14 - abs(i - 2)*.04, -4.4, 0, 'plain', (.36, .39, .54) if i % 2 else (.48, .52, .66), .1)
    tube([(0, 13.0, 5.5), (0, 12.85, 6.3), (0, 12.45, 7.1)], [(.5, .36), (.34, .26), (.06, .05)], 'plain', (.30, .27, .32), 8); [ball(s*.24, 13.32, 5.75, .32, .26, .42, 'plain', WHITE, 8, 5) for s in (-1, 1)]
    for i in range(24): q = i/24*2*math.pi; c, n = math.cos(q), math.sin(q); ball(2.95*c, 9.55 - 1.35*n, 3.25 + 2.85*n, .36, .30, .36, 'plain', GOLD if i % 2 else (1., .84, .42), 7, 4, 3.)
    with at(0, 6.1, 6.25, tilt=-.14, k=1.05): loaf(1.9, .36, 1.9, GOLD, (1., .86, .46)); mouth(0, .72, .2, .34, .05, (.5, .32, .05)); [dot(s*.36, 1.12, .2, .12, 'plain', (.5, .32, .05), 10) for s in (-1, 1)]
def loaf(w, e, h, c, c2): # a slice of toast
    a = w/2; o = lambda k: [(x*k, h*.45 + (y - h*.45)*k) for x, y in ((-a*.84, 0), (a*.84, 0), (a*.88, h*.08), (a*.88, h*.55), (a*1.0, h*.68), (a*.96, h*.86), (a*.66, h*.98), (a*.2, h*1.0), (-a*.2, h*1.0), (-a*.66, h*.98), (-a*.96, h*.86), (-a*1.0, h*.68), (-a*.88, h*.55), (-a*.88, h*.08))]
    skin([[(x, y, z) for x, y in o(k)] for z, k in ((-e/2, .93), (-e*.36, 1.), (e*.36, 1.), (e/2, .93))], 'crust', c, 5.); f = [(x, y, e/2) for x, y in o(.93)]; flat(f, 'crust', c, 5.); flat([(x, y, -z) for x, y, z in f[::-1]], 'crust', c, 5.); f = [(x, y, e/2 + .012) for x, y in o(.84)]; flat(f, 'crust', c2, 5.); flat([(x, y, -z) for x, y, z in f[::-1]], 'crust', c2, 5.)
@thing
def bread(d):
    loaf(d['w'], d['d'], d['h'], (.66, .36, .14), (1., .88, .62))
    if int(abs(d['x']*3 + d['z']*5)) % 2 == 0: z = d['d']/2 + .05; [eye(s*.42, 1.2, z, .24, (.96, .82, .56), 0, None, .40) for s in (-1, 1)]; mouth(0, .72, z, .26, .045)

# ---------------------------------------------------------------- the chai docks
@thing
def glass_(d):
    n = 44; hi, lo = (.90, .58, .30), (.58, .27, .10); R = [[(r*(1 if j % 2 else .962)*math.cos(q), y, -r*(1 if j % 2 else .962)*math.sin(q)) for j, q in enumerate(np.linspace(0, 2*math.pi, n + 1)[:-1])] for y, r in ((0, 5.1), (.5, 5.28), (4.5, 5.28), (9.0, 5.28), (9.04, 5.28), (9.7, 5.28))]; skin(R, 'plain', lambda j, i: mixc(lo, hi, i/3) if i < 4 else (.72, .88, .92), 3.); tube(circle(5.15, 9.8), .18, 'plain', (.82, .94, .97), 6, caps='')
    arc(4.98, 0, 2*math.pi, 9.0, 9.75, 'plain', (.70, .86, .90), 32, True); dot_up(0, 9.005, 0, 4.98, (.74, .44, .20), n=32); disc(0, 9.015, 0, 4.98, 'plain', (.96, .80, .58), 32, 5., 4.5); [disc(x, 9.02, z, r, 'plain', (.94, .76, .52), 12, 5., r*.55) for x, z, r in ((1.6, 2.2, .7), (-2.2, 1, .5), (-1, -2.6, .8), (2.8, -1.4, .45), (.4, -.6, .35))]
    with at(a=-.38):
        for s in (-1, 1): eye(s*1.35, 6.2, 5.05, .95, (.80, .50, .25), s*.25, None, .30, (0, -.1)); arc(5.33, s*.27 - .17, s*.27 + .17, 4.75, 4.95, 'plain', (.50, .24, .10), 5); tube([(s*.5, 7.5, 5.3), (s*1.4, 7.62, 5.12), (s*2.2, 7.4, 4.9)], .13, 'plain', INK, 6)
        mouth(0, 3.9, 5.34, .8, .12, (.25, .1, .05), -.12)
@thing
def biscuit(d):
    w, e, h = d['w']/2, d['d']/2, d['h']; c, k = (.90, .62, .30), shade((.90, .62, .30), .72); rbox(-w, w, 0, h, -e, e, 'crust', c, .1)
    if d.get('up') == 1: [dot((i - 2)*w*.36, h*(.28 + j*.44), e + .01, .09, 'plain', k, 8) for i in range(5) for j in (0, 1)]; [eye(s*.5, h*.56, e + .03, .26, c, 0, None, .36) for s in (-1, 1)]; mouth(0, h*.28, e + .03, .3, .05)
    elif d.get('up') != 2:
        [dot_up((i - 2)*w*.38, h + .012, (j - .5)*e*1.0, .10, k, n=8) for i in range(5) for j in (0, 1)]
        if (d.get('leg') or 0) > .3: [tube([(x, -d['leg'], 0), (x, 0, 0)], .11, 'plain', p, 6) for x, p in ((-w*.5, PINK), (w*.5, AQUA))]
@thing
def kettle(d):
    turned([(2.5, 0), (3.05, .5), (3.05, 1.7), (2.45, 2.8), (1.6, 3.25), (1.6, 3.45), (1.1, 3.75), (.4, 3.95), (.3, 4.1), (.42, 4.3), (.3, 4.5), (0, 4.55)], 'metal', (.92, .92, .96), 24); tube(curve([(2.5, 1.2, 0), (3.9, 1.7, 0), (4.4, 2.9, 0), (5.1, 3.4, 0)]), [.62, .58, .54, .5, .46, .42, .38, .36, .34, .34], 'metal', (.9, .9, .95), 10); tube(curve([(0, 2.5, -2.55), (0, 4.9, -2.3), (0, 6.0, 0), (0, 4.9, 2.3), (0, 2.5, 2.55)]), .17, 'plain', INK, 7)
@thing
def sugar(d): s = d['s']; rbox(-s/2, s/2, 0, s, -s/2, s/2, 'marble', (1., .98, 1.), .13)

# ---------------------------------------------------------------- the feed
POST = ['violet', 'neon', 'garden', 'pool', 'neon', 'violet', 'garden', 'pool', 'white', 'garden', 'neon', 'pool'] # the light that every post throws on the ground
def shot_(i): q = cell(i % 6, 3, 2); w = .045; return [(q[0][0] + w, q[0][1]), (q[1][0] - w, q[1][1]), (q[2][0] - w, q[2][1]), (q[3][0] + w, q[3][1])]
def screen(p, i): flat(p, 'feed1' if i % 12 < 6 else 'feed2', (1, 1, 1), 4., shot_(i), GLOW[POST[i % 12]])
@thing
def phone(d):
    w, h, i = d['w']/2, d['h'], int(d['i']); back = [PINK, LILAC, AQUA, (.9, .88, .94), AMBER, (.24, .26, .40)][i % 6]; rbox(-w, w, 0, h, -.2, .17, 'plain', INK, .16); e = .13; screen([(-w + e, e, .19), (w - e, e, .19), (w - e, h - e, .19), (-w + e, h - e, .19)], i); rbox(-.34, .34, h - .42, h - .26, .17, .21, 'plain', (.02, .02, .03), .05)
    with at(a=math.pi):
        flat([(-w + .1, .1, .215), (w - .1, .1, .215), (w - .1, h - .1, .215), (-w + .1, h - .1, .215)], 'plain', back, 5.); rbox(-w + .25, -w + 1.35, h - 1.5, h - .25, .2, .32, 'plain', shade(back, .7), .12)
        for x, y in ((.52, .55), (1.06, .55), (.52, 1.1)): dot(-w + x + .02, h - y - .05, .33, .21, 'plain', (.04, .04, .07), 12); dot(-w + x + .06, h - y, .34, .06, 'plain', (.5, .6, .9), 8)
        dot(-w + 1.08, h - 1.15, .33, .09, 'plain', WHITE, 8)
@thing
def tablets(d):
    for r, y0, y1, i, c in ((4.4, 0, 2.9, 4, 'violet'), (2.2, 2.9, 4.9, 9, 'neon')):
        rbox(-r, r, y0, y1, -r, r, 'plain', INK, .18); q = r - .22; screen([(-q, y1 + .012, q), (q, y1 + .012, q), (q, y1 + .012, -q), (-q, y1 + .012, -q)], i)
        for y in (y0 + .7, y1 - .6): e = r + .05; neon([(-e, y, e), (e, y, e), (e, y, -e), (-e, y, -e), (-e, y, e)], c)
@thing
def ramp(d): # a phone to walk up
    w, y, l = 1.7, 2.9, 4.1; f = lambda x, z, o: (x, y*(l - z)/(2*l) + o, z); p = [f(-w, l, 0), f(w, l, 0), f(w, -l, 0), f(-w, -l, 0)]; q = [f(-w + .14, l - .2, .012), f(w - .14, l - .2, .012), f(w - .14, -l + .2, .012), f(-w + .14, -l + .2, .012)]; flat(p, 'plain', INK, 5.); screen(q, int(d['i'])); b = [(a, c - .28, e) for a, c, e in p]; flat(b[::-1], 'plain', INK, 4.)
    for i in range(4): j = (i + 1) % 4; flat([b[i], b[j], p[j], p[i]], 'plain', (.2, .2, .28), 4.)
    for s in (-1, 1): neon([f(s*(w + .03), l, -.1), f(s*(w + .03), -l, -.1)], 'pool')

# ---------------------------------------------------------------- the pressure cooker
@thing
def cooker(d):
    st, r, h = (.84, .86, .94), d['r'], .121
    for k in range(4):
        a, b = k*math.pi/2 + h, (k + 1)*math.pi/2 - h; arc(r + .25, a, b, 0, 7.2, 'metal', st, 14, bulge=.22, nv=5); arc(r - .25, a, b, 0, 7.2, 'metal', shade(st, .9), 14, True, nv=2); c = k*math.pi/2; y = 3.9 if k % 2 else 3.1; arc(r + .25, c - h, c + h, y, 7.2, 'metal', st, 3, bulge=.1, nv=2); arc(r - .25, c - h, c + h, y, 7.2, 'metal', shade(st, .9), 3, True)
        with at(a=c):
            w = math.sin(h)*r
            for s in (-1, 1): flat([(s*w, 0, r - .32), (s*w, 0, r + .22), (s*w, y, r + .22), (s*w, y, r - .32)][::-s], 'metal', PINK if k % 2 else AQUA, 5.)
            flat([(-w, y, r - .32), (w, y, r - .32), (w, y, r + .3), (-w, y, r + .3)], 'metal', st, 5.); neon([(-w - .1, 0, r + .34), (-w - .1, y + .1, r + .36), (w + .1, y + .1, r + .36), (w + .1, 0, r + .34)], 'neon' if k % 2 else 'pool', .08)
    tube(circle(r, 7.24), (.34), 'metal', (.96, .97, 1.), 7, caps=''); tube(circle(r + .38, 6.1), .1, 'plain', PINK, 5, caps=''); disc(0, 3.9, 0, r - .24, 'step', (.72, .66, .86), 32, 5., r - 2.8); arc(r - 2.8, 0, 2*math.pi, 3.55, 3.9, 'metal', st, 32, True); lathe(0, 0, [(r - 2.8, 3.55), (r - .24, 3.55)], 'metal', shade(st, .8), 32)
    for k in range(4): a = math.pi/4 + k*math.pi/2; tube([(r*math.sin(a), 7.3, r*math.cos(a)), (r*math.sin(a), 10.7, r*math.cos(a))], .28, 'metal', st, 8)
    turned([(0, 10.6), (11.9, 10.6), (12.15, 10.9), (11.7, 11.25), (8.2, 11.8), (6, 12.6), (4, 13.0), (0, 13.05)], 'metal', (.93, .94, 1.), 32); turned([(1.3, 13), (1.3, 13.5), (.8, 13.8), (.8, 14.2), (1.45, 14.5), (1.5, 16.0), (.9, 16.7), (0, 16.8)], 'plain', INK, 16); tube([(5, 12.9, 0), (5, 13.8, 0)], .4, 'plain', PINK, 10); [ball(x, y, z, q, q, q, 'plain', WHITE, 10, 6) for x, y, z, q in ((.2, 17.6, 0, .6), (.7, 18.5, .2, .8), (.1, 19.7, -.1, 1.05), (1., 21., .1, 1.3))]
    with at(a=-math.pi/4): # it has seen everything
        for s in (-1, 1): eye(s*1.9, 5.15, 11.25, .95, shade(st, .9), s*.16, (.34, .62, .95), .44, (-s*.1, -.05)); tube([(s*.8, 6.5, 11.55), (s*1.9, 6.75, 11.5), (s*3.1, 6.45, 11.25)], [(.2, .16), (.24, .2), (.1, .08)], 'plain', INK, 7); tube(curve([(0, 3.55, 11.75), (s*.9, 3.75, 11.85), (s*2.2, 3.1, 11.75), (s*3.3, 3.2, 11.4), (s*3.9, 4.1, 11.1), (s*3.4, 4.5, 11.25)], 3), [.42, .5, .55, .6, .58, .52, .48, .42, .36, .3, .26, .22, .18, .15, .12, .07], 'plain', INK, 9)
        mouth(0, 2.45, 11.65, .6, .09, (.3, .1, .14))
@thing
def handle(d): rbox(-1.3, 1.3, 0, .5, -6, 5.7, 'plain', INK, .16); [neon([(s*1.33, .25, -5.8), (s*1.33, .25, 5.4)], 'neon') for s in (-1, 1)]; [dot_up(0, .512, z, .5, (.3, .3, .36)) for z in (-4.6, 4.2)]

# ---------------------------------------------------------------- golgappa lake
@thing
def puri(d):
    r, h = d['r'], d['h']; b = d.get('bean'); c = shade((.86, .58, .30) if b else (.98, .70, .30), jitter(d['x'], d['z'], .10)); n = 12 if b else 22 if r > 3 else 16; turned([(r*.55, 0), (r*.88, h*.2), (r, h*.5), (r*.96, h*.78), (r*.82, h*.95), (r*.66, h), (0, h + .01)], 'plain' if b else 'crust', lambda_(c), n, 4.)
    if b: tube([(-r*.2, h*.3, r*1.0), (0, h*.72, r*.98), (r*.1, h*.97, r*.6)], .05, 'plain', shade(c, .6), 5)
    elif not d.get('face') and r > 1.85: disc(0, h + .03, 0, r*.40, 'plain', (.22, .40, .10), 14, 5.); disc(0, h + .035, 0, r*.50, 'crust', shade(c, .6), 14, 5., r*.38)
    if d.get('face'): [eye(s*1.1, 2.75, 3.42, .72, c, s*.22, None, .34) for s in (-1, 1)]; mouth(0, 1.72, 3.66, .5, .09, (.3, .14, .05)); tube([(s_, y, z) for s_, y, z in ((-1.9, 3.6, 3.2), (-1.0, 3.72, 3.55))], .1, 'plain', INK, 5); tube([(1.0, 3.62, 3.55), (1.9, 3.9, 3.15)], .1, 'plain', INK, 5)
lambda_ = lambda c: c
@thing
def matka(d): turned([(1.1, 0), (1.9, .7), (2.15, 1.6), (1.9, 2.5), (1.25, 3.0), (1.2, 3.15), (1.55, 3.35), (1.5, 3.45), (1.1, 3.4), (1.0, 3.0)], 'clay', (.92, .46, .30), 20); [tube(circle(q, y, 24), .07, 'plain', c, 5, caps='') for q, y, c in ((2.16, 1.6, WHITE), (2.02, 2.2, AMBER), (2.02, 1.0, AQUA))]

# ---------------------------------------------------------------- slipper hill
@thing
def slipper(d): # lies on a slope: its toes are up at +z
    l, w, y, c = d['l']/2, d['w']/2, d['up'], COL[d['c']]; f = lambda x, z, o: (x, y*(z + l)/(2*l) + o, z); o = [(x, -v) for x, v in sup(w, l, 28, 4.2)]; o = o[::-1]
    T_ = lambda k, h: [f(x*k, z*(1 - (1 - k)*w/l), h) for x, z in o]; skin([T_(.94, -.62), T_(1., -.5), T_(1., -.22)], 'plain', c, 4.); skin([T_(1., -.22), T_(1., -.06), T_(.97, 0)], 'plain', WHITE, 4.); flat(T_(.97, 0), 'plain', WHITE, 5.); flat(T_(.94, -.62)[::-1], 'plain', c, 3.); flat(T_(.84, .012), 'plain', shade(c, .9), 5.)
    for i in range(6):
        for j in range(3): x, z = (j - 1)*.9, -4.6 + i*.8; e = .16; flat([f(x - e, z + e, .02), f(x + e, z + e, .02), f(x + e, z - e, .02), f(x - e, z - e, .02)], 'plain', WHITE, 3.)
    for s in (-1, 1): tube(curve([f(0, 4.3, 0), f(s*.7, 3.3, 1.9), f(s*1.7, 1.2, 2.5), f(s*2.25, -.9, 1.3), f(s*2.2, -1.6, -.2)], 3), [(.46, .17)]*13, 'plain', shade(c, 1.1), 7)
    ball(*f(0, 4.3, .1), .3, .3, .3, 'plain', c, 8, 5)
@thing
def chappal(d):
    sandal(3.6, 8.8, 1.1, PINK); [eye(s*.66, 7.55, .56, .46, WHITE, 0, None, .36) for s in (-1, 1)]; mouth(0, 3.2, .6, .5, .08); tube([(-1.1, 8.25, .6), (-.35, 8.02, .66)], .1, 'plain', INK, 6); tube([(1.1, 8.25, .6), (.35, 8.02, .66)], .1, 'plain', INK, 6)
    for s in (-1, 1):
        for i, (l, u) in enumerate(((3.4, 1.9), (2.9, .9), (2.3, .1))): tube(curve([(s*1.5, 5.3 - i*.5, -.1), (s*(1.5 + l*.5), 5.6 - i*.5 + u*.7, -.3), (s*(1.5 + l), 5.3 - i*.5 + u, -.7)]), [(.10, .42), (.11, .5), (.11, .54), (.11, .54), (.1, .46), (.09, .32), (.05, .1)], 'plain', WHITE, 7)
@thing
def stuck(d): sandal(d['w'], d['h'], d['d'], COL[d['c']])

# ---------------------------------------------------------------- the bass buffalo
@thing
def buffalo(d):
    a, b = (.20, .17, .26), (.34, .29, .42); q = lambda j, i: mixc(a, b, .5 + .5*math.sin(j/16*2*math.pi + math.pi))
    worm([(0, 5.5, -5.5, .6, .6), (0, 5.5, -4.7, 2.0, 1.9), (0, 5.5, -2.4, 2.65, 2.5), (0, 5.4, .6, 2.7, 2.45), (0, 5.9, 3.2, 2.5, 2.5), (0, 6.6, 5.0, 1.8, 1.95), (0, 7.0, 6.3, 1.4, 1.5)], 'plain', q, 16); ball(0, 7.0, 7.1, 1.5, 1.5, 1.7, 'plain', b, 16, 10); ball(0, 6.2, 8.3, 1.2, .95, 1.1, 'plain', (.50, .42, .50), 14, 8); [dot(s*.42, 6.45, 9.42, .17, 'plain', INK, 10, ry=.24) for s in (-1, 1)]; mouth(0, 5.85, 9.3, .6, .06)
    for x in (-1.6, 1.6):
        for z in (-3.4, 3.4): tube([(x, .5, z), (x, 1.8, z), (x*.95, 3.6, z*.97)], [.62, .64, .95], 'plain', a, 10); tube([(x, 0, z), (x, .55, z)], (.74), 'plain', INK, 10)
    for s in (-1, 1):
        tube(curve([(s*1.0, 8.1, 6.7), (s*2.9, 8.3, 6.0), (s*4.2, 9.4, 5.7), (s*4.0, 10.8, 6.2), (s*3.2, 11.5, 6.8)], 3), [.62, .6, .58, .55, .52, .48, .44, .4, .34, .28, .2, .13, .05], 'plain', lambda j, i: mixc((.16, .14, .18), (.92, .84, .70), i/12), 9); eye(s*1.02, 7.5, 8.15, .5, b, s*.45, (.55, .26, .08), .46, (0, -.1)); tube([(s*1.3, 7.3, 6.5), (s*2.5, 7.0, 6.2), (s*3.0, 6.5, 6.1)], [(.3, .2), (.5, .16), (.12, .08)], 'plain', b, 7)
        with at(s*1.62, 7.5, 7.15, s*math.pi/2): ball(0, 0, 0, .95, 1.0, .5, 'plain', PINK, 14, 7); tube([(.62*math.cos(q_), .62*math.sin(q_), .46) for q_ in np.linspace(0, 2*math.pi, 17)], .07, 'plain', SHINE['pool'], 5, 1., '', GLOW['pool'], big=.3)
        with at(s*1.5, 8.5, -1.4, s*math.pi/2, tilt=-.15): h = [(.28, 0), (.42, .8), (.8, 1.6), (1.55, 2.3)]; tr(h, GOLD) # two horns on its back
        rbox(-.5, .5, 7.7, 8.7, -2 - s*1.2 + .2, -1 - s*1.2 + .2, 'plain', INK, .1)
    tube(curve([(-1.65, 7.7, 7.0), (-1.3, 9.0, 6.7), (0, 9.5, 6.6), (1.3, 9.0, 6.7), (1.65, 7.7, 7.0)]), (.2), 'plain', WHITE, 7); tube(curve([(0, 6.6, -5.6), (0, 5.2, -6.5), (.2, 3.4, -6.3)]), .13, 'plain', a, 6); ball(.2, 3.1, -6.3, .3, .55, .3, 'plain', INK, 8, 5)
    for i in range(20): q_ = i/20*2*math.pi; ball(2.3*math.cos(q_), 6.3 - .35*math.sin(q_)*-1 + 2.2*math.sin(q_), 4.3 - .9*math.sin(q_), .42, .42, .42, 'plain', AMBER if i % 2 else (1., .46, .10), 8, 5)
def tr(h, c): # a trumpet that looks to +z, seen from both sides
    R = lambda e: [[(r*math.cos(q), r*math.sin(q), z + e) for q in np.linspace(0, 2*math.pi, 17)[:-1]] for r, z in h]; skin(R(0), 'metal', c, 4.); skin([r[::-1] for r in R(.03)], 'metal', shade(c, .7), 4.); ball(0, 0, h[1][1], .3, .3, .4, 'plain', INK, 8, 5)
@thing
def speaker(d):
    s = d['s']; c = ['neon', 'pool', 'violet', 'garden'][int(abs(d['x'] + d['z']*1.7 + d['y'])) % 4]; rbox(-s/2, s/2, 0, s, -s/2, s/2, 'plain', (.17, .15, .23), .08)
    for k in range(4):
        with at(a=k*math.pi/2):
            z = s/2 + .01; dot(0, s*.40, z, s*.37, 'plain', SHINE[c], 16, 2., GLOW[c]); dot(0, s*.40, z + .008, s*.34, 'plain', (.32, .30, .40), 16); dot(0, s*.40, z + .016, s*.28, 'plain', (.07, .06, .10), 16); dot(0, s*.40, z + .03, s*.12, 'plain', (.50, .48, .62), 10); [dot(q*s*.22, s*.84, z, s*.10, 'plain', (.07, .06, .10), 10) for q in (-1, 1)]
@thing
def desk(d): rbox(-2.4, 2.4, 0, 1.1, -.7, .7, 'plain', INK, .1); [neon([(-2.3, y, .74), (2.3, y, .74)], c) for y, c in ((.3, 'neon'), (.6, 'violet'), (.9, 'pool'))]; [(disc(x, 1.14, 0, .56, 'plain', (.05, .05, .07), 18, 5.), disc(x, 1.15, 0, .2, 'plain', c, 12, 5.)) for x, c in ((-1.4, PINK), (1.4, AQUA))]; rbox(-.5, .5, 1.1, 1.18, -.5, .5, 'plain', (.4, .4, .5), .03)
@thing
def wallscreen(d): # a wall of light that dances
    w, h = d['w']/2, d['h']; block(-w, w, 0, h, -1, 0, 'plain', INK, 3.)
    for i in range(24):
        x = -w + .45 + i*(2*w - .9)/23; t = 1.4 + 5.6*abs(math.sin(i*.9 + .6))*(.55 + .45*math.cos(i*.37)); y = .35
        for c, k in (('pool', .45), ('violet', .75), ('neon', 1.)):
            if t*k > y + .1: rect('+z', .03, x - .22, x + .22, y, t*k, 'plain', SHINE[c], 1., GLOW[c]); y = t*k + .08

# ---------------------------------------------------------------- the samosa pyramids
DOUGH = (.96, .66, .28)
@thing
def samosa(d):
    b, h, n = d['b'], d['h'], int(d['lvl'])
    for i in range(n): k = b*(1 - i/n)*.86; y0, y1 = h/n*i, h/n*(i + 1); c = shade(DOUGH, .86 + .05*i); skin([[(x, y, z) for x, z in [(p, -q) for p, q in sup(e, e, 24, 6.)]] for y, e in ((y0, k*1.02), (y1 - .22, k*1.03), (y1, k*.97))], 'crust', c, 5.); flat([(p, y1, -q) for p, q in sup(k*.97, k*.97, 24, 6.)], 'crust', shade(c, 1.06), 5.)
@thing
def shades(d):
    for s in (-1, 1):
        with at(s*1.9, 0, -.05, k=.47): shoe(AMBER, INK)
        tube(curve([(s*1.9, .9, -.4), (s*2.0, 1.9, -.2), (s*1.9, 3.3, -.2)]), (.34), 'plain', (.28, .18, .14), 8); tube(curve([(s*3.5, 5.0, .2), (s*5.3, 4.5, .4), (s*4.5, 3.2, 1.2), (s*3.3, 3.5, 1.7)]), .26, 'plain', (.28, .18, .14), 8); ball(s*3.25, 3.5, 1.8, .42, .42, .42, 'plain', WHITE, 10, 6)
    A, B_, C_ = V(-4.5, 2.7), V(4.5, 2.7), V(0, 11.6); o = [] # a soft triangle
    for p, q, r in ((A, B_, C_), (B_, C_, A), (C_, A, B_)):
        for k in (.10, .3, .5, .7): o.append(p + (q - p)*k)
        o.append(q*.9 + (p + r)*.05)
    o = np.array(o); m = V(0, 5.4); skin([[(*(m + (e - m)*k), z) for e in o] for z, k in ((-2.7, .2), (-2.45, .55), (-1.7, .84), (-.6, .98), (0, 1.), (.6, .98), (1.7, .84), (2.45, .55), (2.7, .2))], 'crust', lambda j, i: shade(DOUGH, .86 + .16*(i/8)), 4., '+-')
    for p, q in ((A, B_), (B_, C_), (C_, A)):
        for k in np.linspace(.04, .96, 13): e = p + (q - p)*k; ball(e[0], e[1], 0, .40, .40, .52, 'crust', shade(DOUGH, 1.06), 8, 5)
    for s in (-1, 1): skin([[(x, y, z) for x, y in sup(.98*k, .66*k, 14, 3., s*1.12, 6.1)] for z, k in ((2.45, 1.), (2.9, 1.), (2.98, .9))], 'plain', (.05, .04, .08), 5., '+'); flat([(s*1.12 - .5, 5.75, 2.995), (s*1.12 - .2, 5.75, 2.995), (s*1.12 + .35, 6.5, 2.995), (s*1.12 + .05, 6.5, 2.995)], 'plain', PINK, 5.); tube([(s*2.0, 6.3, 2.7), (s*2.55, 6.35, 1.2)], .09, 'plain', INK, 5)
    tube([(-.3, 6.35, 2.95), (.3, 6.35, 2.95)], .1, 'plain', INK, 5); mouth(.1, 4.55, 2.62, .62, .09, (.35, .13, .06))
@thing
def dip(d): turned([(2.4, 0), (3.05, .35), (3.2, .9), (3.24, .98), (3.1, .98), (2.95, .9), (2.7, .15)], 'metal', (.90, .91, .97), 24)
@thing
def bottle(d):
    c = COL[d['c']]; turned([(.96, 0), (1.04, .2), (1.04, 3.3), (.86, 3.9), (.5, 4.25), (.5, 4.45)], 'plain', c, 18); turned([(.62, 4.4), (.62, 4.9), (.3, 5.1), (.12, 5.75), (0, 5.76)], 'plain', WHITE, 14); q = math.atan2(-d['x'] - 62, 62 - d['z'])
    with at(a=q): arc(1.07, -1., 1., .9, 2.9, 'plain', (.98, .95, .86), 8); [eye(s*.36, 2.1, 1.02, .24, (.98, .95, .86), s*.3, None, .36) for s in (-1, 1)]; mouth(0, 1.45, 1.09, .24, .045)

# ---------------------------------------------------------------- nani's sofa
@thing
def sofa(d):
    c, k = (.74, .10, .34), (.58, .06, .26); rbox(-11, 11, 0, 1.35, -3, 4, 'cloth', c, .3); rbox(-11.2, 11.2, 0, 6, -5, -3, 'cloth', k, .55)
    for s in (-1, 1): rbox(*sorted((s*11, s*13.4)), 0, 3.2, -5, 4, 'cloth', k, .6); [dot(s*12.2 + a*.0, 2.3, 4.02, .5, 'plain', GOLD, 12) for a in (0,)]; rbox(s*7.2 - 3.5, s*7.2 + 3.5, 1.35, 1.9, -2.6, 3.9, 'cloth', AQUA if s > 0 else AMBER, .24); tube([(s*7.2 + x, 1.62, z) for x, z in ((-3.52, -2.5), (-3.52, 3.92), (3.52, 3.92), (3.52, -2.5))], .07, 'plain', WHITE, 5)
    for x in np.arange(-9, 9.1, 3.0): [dot(x + (1.5 if y > 4 else 0), y, -2.985, .13, 'plain', GOLD, 8) for y in (3.4, 4.6)]
    for x in (-7, 0, 7): flat([(x - 1.9, 3.9, -2.96), (x + 1.9, 3.9, -2.96), (x + 1.9, 6.0, -2.96), (x - 1.9, 6.0, -2.96)], 'jali', WHITE, 5.); flat([(x - 1.9, 6.02, -2.96), (x + 1.9, 6.02, -2.96), (x + 1.9, 6.02, -4.6), (x - 1.9, 6.02, -4.6)], 'jali', WHITE, 5.)
@thing
def cat(d):
    a, b = (.97, .56, .20), (.74, .32, .08); q = lambda j, i: b if i % 3 == 1 and 2 < j < 11 else a; worm([(-3.4, .8, 0, .5, .5), (-2.9, 1.0, 0, 1.4, .95), (-1.2, 1.15, 0, 1.75, 1.15), (1.0, 1.15, .1, 1.7, 1.15), (2.6, 1.3, .5, 1.3, 1.1), (3.6, 1.6, .9, .9, .9)], 'plain', q, 14); ball(4, 1.95, 1.2, 1.32, 1.18, 1.1, 'plain', a, 18, 10); ball(4, 1.55, 2.05, .62, .42, .42, 'plain', WHITE, 12, 6); dot(4, 1.78, 2.46, .13, 'plain', PINK, 8); mouth(4, 1.45, 2.47, .2, .03)
    for s in (-1, 1): tube([(4 + s*.75, 2.75, 1.0), (4 + s*1.0, 3.75, .9)], [(.44, .26), (.05, .04)], 'plain', a, 7); eye(4 + s*.52, 2.2, 2.02, .38, a, s*.3, (.56, .80, .20), .46, (0, -.1)); [tube([(4 + s*.5, 1.6 + k*.12, 2.35), (4 + s*1.9, 1.55 + k*.34, 2.2)], .022, 'plain', WHITE, 4) for k in (-1, 0, 1)]
    for x in (2.6, 3.6): worm([(x, .32, .8, .4, .32), (x, .32, 2.0, .44, .32), (x, .3, 2.5, .3, .24)], 'plain', WHITE, 8, 2)
    tube(curve([(-3.2, .7, .2), (-4.3, .5, 1.2), (-3.0, .42, 2.1), (-1.2, .4, 2.0)]), .34, 'plain', lambda j, i: b if i % 3 == 1 else a, 8)
@thing
def table(d): rbox(-6.4, 6.4, 2.9, 3.3, -3, 3, 'wood', (.66, .40, .26), .1); [rbox(x - .35, x + .35, 0, 2.9, z - .35, z + .35, 'wood', (.56, .33, .22), .1) for x in (-5.6, 5.6) for z in (-2.3, 2.3)]; flat([(-2.6, 3.312, 3), (2.6, 3.312, 3), (2.6, 3.312, -3), (-2.6, 3.312, -3)], 'jali', WHITE, 5.); [flat([(-2.6, 2.5, s*3.02), (2.6, 2.5, s*3.02), (2.6, 3.3, s*3.02), (-2.6, 3.3, s*3.02)][::s], 'jali', WHITE, 5.) for s in (-1, 1)]
@thing
def cup(d): turned([(1.5, 0), (1.9, .3), (1.86, .36), (1.3, .2)], 'metal', (.9, .9, .96), 18); turned([(.95, .1), (1.05, 1.0), (1.28, 1.7), (1.2, 1.7), (1.14, 1.52)], 'metal', (.94, .94, 1.), 18); disc(0, 1.56, 0, 1.18, 'plain', (.76, .46, .22), 18, 5.); [eye(s*.36, .95, 1.03, .24, (.84, .84, .9), s*.3, None, .30) for s in (-1, 1)]
@thing
def books(d):
    w, e, h = d['w']/2, d['d']/2, d['h']; n = max(1, round(h/.55)); k = [PINK, AQUA, AMBER, LILAC, (.30, .46, .96), (.24, .62, .36)]; r = dice(d['x'], d['z'])
    for i in range(n): y0, y1 = h*i/n, h*(i + 1)/n; c = k[(i + int(d.get('i') or 0)*2 + int(abs(d['x']))) % 6]; q = .05; block(-w + .1, w - .1, y0 + q, y1 - q, -e + .1, e - .1, 'plain', (.97, .93, .82), 4., '+x-x+z-z'); [block(-w, w, a, a + q, -e, e, 'plain', c, 5., '+x-x+z-z+y-y') for a in (y0, y1 - q)]; (block(-w, -w + .06, y0, y1, -e, e, 'plain', c, 5., '+x-x+z-z') if r.random() < .5 else block(w - .06, w, y0, y1, -e, e, 'plain', c, 5., '+x-x+z-z'))
@thing
def tv(d): rbox(-5.6, 5.6, 0, 6.3, -.9, 0, 'plain', INK, .3); flat([(-5.1, .5, .015), (5.1, .5, .015), (5.1, 5.8, .015), (-5.1, 5.8, .015)], 'signs', (1, 1, 1), 3., FULL, GLOW['white']); [tube([(0, 6.2, -.45), (s*2.2, 9.0, -.6)], .06, 'metal', (.8, .8, .86), 5) for s in (-1, 1)]; [ball(s*2.2, 9.05, -.6, .16, .16, .16, 'plain', PINK, 8, 5) for s in (-1, 1)]
@thing
def lampshade(d): turned([(1.5, 0), (1.5, .2), (.3, .34), (.13, .5), (.13, 7.6)], 'metal', GOLD, 14); lathe(0, 0, [(2.6, 7.4), (1.55, 10.4)], 'plain', SHINE['garden'], 20, 3., g=150); arc(2.56, 0, 2*math.pi, 7.4, 7.6, 'plain', SHINE['garden'], 20, True, g=200); disc(0, 10.35, 0, 1.55, 'plain', SHINE['garden'], 16, 3., g=150); [tube(circle(q, y, 24), .07, 'plain', GOLD, 5, caps='') for q, y in ((2.62, 7.42), (1.57, 10.4))]
@thing
def yarn(d):
    r = d['r']; c = COL[d['c']]; ball(0, r, 0, r, r, r, 'plain', c, 18, 11); g_ = dice(d['x'], d['z'])
    for i in range(9): u = unit_(g_.normal(size=3)); a = unit_(np.cross(u, (0, 1, .3))); b = np.cross(u, a); o = u*r*(g_.random()*.9 - .45); q = math.sqrt(max(.1, r*r - float(o @ o))) + .02; tube([tuple(V(0, r, 0) + o + (a*math.cos(t) + b*math.sin(t))*q) for t in np.linspace(0, 2*math.pi, 21)], .05, 'plain', shade(c, 1.25 if i % 2 else .72), 4, caps='')
unit_ = lambda v: np.array(v, float)/(np.linalg.norm(v) or 1)
@thing
def remote(d): w, e, h = d['w']/2, d['d']/2, d['h']; rbox(-w, w, 0, h, -e, e, 'plain', (.16, .15, .22), .2); disc(-w + .6, h + .012, 0, .26, 'plain', (.95, .14, .16), 12, 5.); [disc(-w + 1.3 + i*.55, h + .012, (j - 1)*.42, .15, 'plain', [WHITE, WHITE, PINK, AQUA, AMBER][i % 5], 8, 5.) for i in range(5) for j in range(3)]

# ---------------------------------------------------------------- between the places
def ahead(x, z, a): # the place that lies behind a gate for somebody who walks towards the side that looks to a
    X, Z = x - math.sin(a)*31, z - math.cos(a)*31; return min(range(len(M['PLACES'])), key=lambda i: math.hypot(M['PLACES'][i]['x'] - X, M['PLACES'][i]['z'] - Z))
@thing
def gate(d):
    c = d['c']
    for s in (-1, 1): rbox(s*4.6 - .45, s*4.6 + .45, 0, 5.4, -.45, .45, 'plain', INK, .1); [neon([(s*4.6 + x, .2, z), (s*4.6 + x, 5.4, z)], c) for x in (-.47, .47) for z in (-.47, .47)]
    rbox(-5.05, 5.05, 5.4, 6.4, -.45, .45, 'plain', INK, .1)
    for k in (0, 1):
        with at(a=k*math.pi): i = ahead(d['x'], d['z'], (d['a'] or 0) + k*math.pi); y = 1 - i/10; flat([(-4.9, 5.47, .47), (4.9, 5.47, .47), (4.9, 6.33, .47), (-4.9, 6.33, .47)], 'names', SHINE[c], 5., [(0, y - .1), (1, y - .1), (1, y), (0, y)], GLOW[c]); neon([(-5.0, 5.42, .49), (5.0, 5.42, .49)], c); neon([(-5.0, 6.4, .49), (5.0, 6.4, .49)], c)
def lights(): # a post with a tube of light
    for l in M['LAMPS']:
        if l.get('post') != 2: continue
        with at(l['x'], 0, l['z']): turned([(.26, 0), (.26, .12), (.07, .2), (.07, 1.5)], 'metal', (.3, .28, .36), 6, 3.); neon([(0, 1.5, 0), (0, 3.55, 0)], l['c'], .075, 6); turned([(.1, 3.5), (.14, 3.6), (0, 3.72)], 'metal', (.3, .28, .36), 6, 3.)
def edges(): # light along the fence and on the paths, garlands, banners
    H_ = M['HALF'] - 1.03
    for i, c in enumerate(('neon', 'pool', 'violet', 'garden')):
        with at(a=i*math.pi/2): [neon([(x, 3.5, -H_), (x + 23.3, 3.5, -H_)], c if k % 2 else ('violet', 'neon', 'pool', 'neon')[i], .07) for k, x in enumerate(np.arange(-H_, H_ - 20, 24.))]
    with size(.3):
        for s in (-1, 1):
            for q, c in ((27.2, 'violet'), (34.8, 'neon')):
                for a, b in ((-94, -36), (-26, -5), (5, 26), (36, 94)):
                    for p, r in split(a, b, 10.): rect('+y', .012, *sorted((s*q - .07, s*q + .07)), p + .3, r - .3, 'plain', SHINE[c], 1., GLOW[c]); rect('+y', .012, p + .3, r - .3, *sorted((s*q - .07, s*q + .07)), 'plain', SHINE[c], 1., GLOW[c])
    def line(p, q, sag=1.): WIRES.append([[round(float(p[i] + (q[i] - p[i])*k - (sag*4*k*(1 - k) if i == 1 else 0)), 2) for i in range(3)] for k in np.linspace(0, 1, 9)])
    for s in (-1, 1):
        for t in (-1, 1):
            line((s*5, 6.3, t*31), (s*26.6, 3.7, t*26.6)); line((t*31, 6.3, s*5), (t*26.6, 3.7, s*26.6)); line((s*57, 6.3, t*31), (s*35.4, 3.7, t*35.4)); line((s*31, 6.3, t*57), (s*35.4, 3.7, t*35.4)); line((s*67, 6.3, t*31), (s*84, 4.4, t*36), 1.2); line((s*31, 6.3, t*67), (s*36, 4.4, t*84), 1.2); line((s*26.6, 3.7, t*26.6), (s*35.4, 3.7, t*35.4), .5)
            for x, c in ((s*18, 'saffron'), (s*46, 'rose'), (s*74, 'teal')): CLOTHS.append([x - .9, t*94.8, x + .9, t*94.8, 1.2, 4.3, c, 1]); CLOTHS.append([t*94.8, x - .9, t*94.8, x + .9, 1.2, 4.3, c, 1])
def around(): # a town that never sleeps, and somebody who looks over its roofs
    rs = np.random.default_rng(5); E = M['HALF'] + 8.; c = [(.30, .22, .44), (.22, .20, .42), (.38, .22, .40), (.20, .26, .44)]
    for side in range(4):
        with at(a=side*math.pi/2):
            u = -150.
            while u < 150:
                w = 8 + rs.random()*12; z = -E - rs.random()*26; h = 7 + rs.random()*9 + (-E - z)*.55 + (rs.random() < .14)*12; l = 9 + rs.random()*8; block(u, u + w, -.5, h, z - l, z, 'plain', shade(c[rs.integers(4)], .8 + rs.random()*.5), .5, '+x-x+z+y'); g_ = ['neon', 'pool', 'violet', 'garden'][rs.integers(4)]
                for y in np.arange(h - 2.2, 4.5, -2.6):
                    for i in range(int(w//2.2)):
                        if rs.random() < .45: q = u + 1.1 + i*2.2; rect('+z', z + .05, q - .5, q + .5, y - .7, y + .6, 'lattice', (1, 1, 1), .8, int(120 + rs.random()*120), uv=FULL)
                if rs.random() < .55: neon([(u, h, z + .1), (u + w, h, z + .1), (u + w, h, z - l)], g_, .16, 4)
                if rs.random() < .3: q = u + w/2; neon([(q, h, z - 3), (q, h + 5 + rs.random()*6, z - 3)], g_, .14, 4)
                u += w + 1 + rs.random()*3
    with at(-118, -12, 118, math.pi*.75, k=3.6): pigeon({})
    n = 40; R_ = [M['HALF'] + 2., 130., 200., 360., 620.]; ch = chart(1300, 1300, .2)
    for i in range(len(R_) - 1):
        f = lambda r, a: (max(-r, min(r, 1.4143*r*math.cos(a))), max(-r, min(r, 1.4143*r*math.sin(a))))
        for j in range(n): a, b = 2*math.pi*j/n, 2*math.pi*(j + 1)/n; q = [f(R_[i], a), f(R_[i], b), f(R_[i + 1], b), f(R_[i + 1], a)]; quad([(x, -.5, z) for x, z in q], [(x/30, -z/30) for x, z in q], [(x + 650, 650 - z) for x, z in q], ch, (.34, .26, .44), L['plain'])

# ---------------------------------------------------------------- floors: every place has its own, [x0, x1, z0, z1, layer, tint]. The first that fits counts
def place_(cx, cz, *l): return [(cx + a, cx + b, cz + c, cz + e, lay, t) for a, b, c, e, lay, t in l]
FLOORS = place_(0, 0, (-27, 27, -27, 27, 'check', (.84, .70, .94))) + place_(-62, 0, (-27, 27, -27, 27, 'wood', (.74, .54, .46))) + place_(62, 0, (-27, 27, -27, 27, 'tile', (.44, .42, .66))) \
    + place_(62, -62, (-11, 11, -11, 11, 'tile', (.80, .84, .96)), (-27, 27, -27, 27, 'check', (.60, .78, .88))) + place_(0, 62, (-27, 27, -27, 27, 'step', (.90, .74, .60))) + place_(-62, -62, (-27, 27, -27, 27, 'grass', (.46, .78, .52))) \
    + place_(62, 62, (-11, 11, -11, 11, 'plain', (.50, .30, .62)), (-27, 27, -27, 27, 'plain', (.40, .34, .56))) + place_(-62, 62, (-27, 27, -27, 27, 'sand', (1., .78, .48))) \
    + place_(0, -62, (-13, 13, -9.2, 9.2, 'cloth', (.90, .30, .46)), (-14, 14, -10.2, 10.2, 'cloth', (.98, .84, .60)), (-27, 27, -27, 27, 'wood', (.80, .52, .36))) + [(-200, 200, -200, 200, 'pave', (.62, .54, .78))]
