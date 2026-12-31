"""Everything that stands in the museum and everything that is carried around: OUT=folder python things.py [names]   -> OUT/things/<name>.npz
A model is a function here. Its name and its numbers make the name of the file: bench(2.6) -> bench:2.6"""
import hashlib, inspect, json, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
from kit import *
from clay import ell, ball as ball_, cone, rod, box, tor, cyl, half, spun, melt, both, cut, meet, grow, turned, moved, scaled, twin, wavy
OUT = os.environ.get('OUT', H + '/../out/gallery') + '/'
WOOD, WOODL, WOODD, STEEL, DARK, GOLD, WHITE, CREAM = [X(h) for h in ('#b87a42', '#dfae6c', '#7c4a2a', '#b7c0ca', '#2b303c', '#e3ab3d', '#f4f0e7', '#f3e4c3')]
NAVY, TEAL, GREEN, YEL, RED, BLUE, PINK, ORANGE, PURP, LIME, SKY, BLACK, BRONZE, MARBLE = [X(h) for h in ('#25407c', '#1f9490', '#3f9c58', '#f5c232', '#cc3431', '#3c78cf', '#f07fa6', '#ef8535', '#7d53ba', '#9ccb3b', '#8fd0ef', '#17191f', '#a06a35', '#f2eee6')]
GAY = [RED, YEL, BLUE, GREEN, PINK, ORANGE, PURP, TEAL, WHITE, NAVY, LIME, SKY]; ONE = (1., 1., 1.); M = {}
def rnd(s): return np.random.default_rng(s)
def shaded(c, y0, y1, k=.72): return lambda P, N: np.array(c)[None]*(k + (1 - k)*np.clip((P[:, 1] - y0)/(y1 - y0), 0, 1))[:, None]
def split(f): return lambda P, N: np.array([f(*p) for p in P]) # colour by place
def thing(f): M[f.__name__.rstrip('_')] = f; return f
# ================================================================ seats, tables, plants
@thing
def bench(long=2.6):
    n = max(2, round(long/.86)); w = (long - .02)/n
    for i in range(n): rb(-long/2 + .01 + i*w + .004, -long/2 + .01 + (i + 1)*w - .004, .29, .465, -.31, .31, (.97, .97, .97), .07, tint=1, m=6); ball(-long/2 + .01 + (i + .5)*w, .465, 0, .020, (.72, .72, .72), ry=.012, n=8, k=2, lo=.5, tint=1)
    bb(-long/2 + .05, long/2 - .05, .21, .30, -.26, .26, WOODD, .02, m=1)
    for x in ([-long/2 + .2, long/2 - .2] + ([0] if long > 3 else [])):
        for z in (-.19, .19): cy((x, .22, z), (x*1.0 + (.03 if x > 0 else -.03 if x < 0 else 0), 0, z*1.12), .045, GOLD, .026, n=9, m=3)
@thing
def chair():
    lathe([(0, .405), (.19, .405), (.222, .43), (.222, .445), (.19, .474), (0, .48)], (.96, .96, .96), 18, tint=1, m=6)
    lathe([(0, .375), (.185, .375), (.2, .39), (.2, .41), (0, .41)], WOODL, 16, m=1)
    for x in (-1, 1): cy((.125*x, .39, .12), (.17*x, 0, .175), .020, WOODL, .015, n=7, m=1); tube([(.18*x, 0, -.21), (.145*x, .39, -.145), (.155*x, .62, -.185), (.165*x, .80, -.235)], [.015, .020, .019, .016], WOODL, 7, m=1)
    P = [(math.sin(a)*.235, 0, -.235 - .0 + .055*(1 - math.cos(a*1.0))*2.2) for a in np.linspace(-.85, .85, 9)]
    for y, h in ((.62, .05), (.735, .085)): sheet(lambda u, v, y=y, h=h: (math.sin((u - .5)*1.75)*.235, y + (v - .5)*h*2*(1 - .25*abs(u*2 - 1)**3), -.262 + .12*(1 - math.cos((u - .5)*1.75))), 9, 2, WOODL, False, m=1); sheet(lambda u, v, y=y, h=h: (math.sin((u - .5)*1.75)*.215, y + (v - .5)*h*1.9*(1 - .25*abs(u*2 - 1)**3), -.240 + .11*(1 - math.cos((u - .5)*1.75))), 9, 2, lerp(WOODL, WHITE, .25), False, m=1)
@thing
def table(k=0):
    lathe([(0, .705), (.49, .705), (.52, .722), (.52, .742), (.50, .757), (0, .76)], split(lambda x, y, z: WOODL if y < .75 else (.97, .95, .90)), 26, m=2); cy((0, .03, 0), (0, .71, 0), .038, DARK, n=10, m=3); lathe([(0, 0), (.27, 0), (.28, .015), (.25, .03), (.07, .055), (.045, .10), (.04, .16)], DARK, 20, m=3); lathe([(.04, .60), (.06, .64), (.16, .70), (.16, .706)], DARK, 12, m=3)
    r = rnd(int(k) + 5)
    for i in range(2 + int(k) % 2):
        a = r.random()*6.28 + i*2.4; x, z = math.cos(a)*.31, math.sin(a)*.31; c = GAY[int(r.integers(0, 8))]; lathe([(0, .762), (.055, .762), (.085, .776), (.088, .782), (.05, .772), (0, .772)], WHITE, 14, x, z, m=2); lathe([(0, .775), (.03, .775), (.045, .80), (.048, .848), (.043, .848), (.040, .83), (0, .83)], split(lambda x_, y, z_, c=c, x=x, z=z: X('#5a3520') if y > .826 and math.hypot(x_ - x, z_ - z) < .042 else c), 12, x, z, m=2); ring(x + .056*math.cos(a), .812, z + .056*math.sin(a), .020, .007, c, 'z' if abs(math.cos(a)) > .7 else 'x', 8, 5, m=2)
    lathe([(0, .76), (.035, .76), (.05, .80), (.028, .86), (.024, .89), (.030, .90)], (TEAL, PINK, NAVY)[int(k) % 3], 12, m=2)
    for i in range(3): a = i*2.1 + int(k); x, z = math.cos(a)*.05, math.sin(a)*.05; tube([(0, .88, 0), (x*.5, .97, z*.5), (x, 1.03 + i*.02, z)], .005, GREEN, 4, m=5); ball(x, 1.045 + i*.02, z, .032, (YEL, PINK, RED, WHITE)[(i + int(k)) % 4], ry=.022, n=9, k=5); ball(x, 1.062 + i*.02, z, .013, ORANGE, n=6, k=4)
def leaf(x, y, z, a, l, w, up, fall, c, stem=.35, fold=.35, n=6): # one leaf on its stem: starts at x y z, leans to a
    dx, dz = math.cos(a), math.sin(a); r = lambda t: l*t*(1 - .28*fall*t); h = lambda t: up*t - fall*l*t*t*.9; f = lambda t: V(x + dx*r(t), y + h(t), z + dz*r(t)); side_ = V(-dz, 0, dx)
    tube([f(0), f(stem*.5), f(stem)], [.013, .011, .008], lerp(c, X('#6b4a2a'), .25), 4, m=5)
    def g(u, v): t = stem + (1 - stem)*u; k = w*math.sin(PI*min(1, .04 + .96*u)**.72)*(1 - .10*u); s = (v - .5)*2; return f(t) + side_*k*s*.5 + V(0, fold*k*(abs(s) - .4)*.55, 0)
    col = lambda P, N: np.array([lerp(c, (.98, 1., .62), .16 if j % 5 == 2 else .02 + .10*(i/n)) for i in range(n + 1) for j in range(5)]); sheet(g, n, 4, col, False, m=5)
def pot(r0, r1, h, c, **o): lathe([(0, 0), (r0, 0), (r0*1.03, .015), (r1*.97, h*.86), (r1*.97, h*.86), (r1*1.07, h*.87), (r1*1.09, h*.985), (r1*1.03, h), (r1*.90, h*.985), (r1*.88, h*.88)], c, 20, m=2, **o); lathe([(r1*.90, h*.88), (0, h*.92)], X('#4a3020'), 14)
@thing
def plant(k=0):
    r = rnd(int(k)*7 + 3); pot(.20, .27, .46, (.96, .96, .96), tint=1); lathe([(.235, .12), (.252, .15), (.258, .24), (.247, .27)], GOLD, 20, m=2)
    for i in range(12): t = i/11; a = i*2.399 + r.random()*.4; leaf(math.cos(a)*.05, .40, math.sin(a)*.05, a, .30 + .42*(1 - t) + .05*r.random(), .23 + .07*r.random(), 1.05*t**.7 + .42, .75 - .35*t, lerp(X('#2f8a4a'), X('#6cbf4e'), r.random()*.8), .42)
@thing
def plant2(k=0): # a cactus
    pot(.22, .29, .44, ORANGE); f = melt(.10, rod([(0, .3, 0), (0, 1.45, 0)], [.17, .155]), rod([(.05, .80, 0), (.33, .86, 0), (.36, 1.18, 0)], [.085, .09, .085]), rod([(-.05, .98, 0), (-.30, 1.02, .02), (-.33, 1.30, .02)], [.075, .08, .075])); g = lambda p: f(p) + .010*np.cos(np.arctan2(p[:, 2], np.where(np.abs(p[:, 0]) > .22, np.abs(p[:, 0]) - .35, p[:, 0]))*11)
    mold(g, (-.5, .36, -.25), (.5, 1.66, .25), .022, 1900, lambda P, N: np.array([lerp(X('#2f8f57'), X('#8fd06a'), float(np.clip(.5 + .5*math.cos(math.atan2(p[2], (abs(p[0]) - .35) if abs(p[0]) > .22 else p[0])*11 + PI), 0, 1))*.7) for p in P]))
    for x, y, z in ((.02, 1.61, .02), (-.33, 1.385, .02), (.36, 1.275, 0)):
        for i in range(6): a = i/6*2*PI; ball(x + math.cos(a)*.032, y + .010, z + math.sin(a)*.032, .028, PINK, ry=.014, n=7, k=4)
        ball(x, y + .022, z, .018, YEL, n=7, k=4)
@thing
def sofa(w=2.4, d=.9):
    c = (.95, .95, .95); rb(-w/2 + .04, w/2 - .04, .12, .34, -d/2 + .02, d/2 - .02, c, .06, tint=1, m=6); n = max(2, round((w - .4)/.8)); u = (w - .42)/n
    for i in range(n): rb(-w/2 + .21 + i*u + .005, -w/2 + .21 + (i + 1)*u - .005, .31, .475, -d/2 + .17, d/2, ONE, .07, tint=1, m=6); rb(-w/2 + .21 + i*u + .005, -w/2 + .21 + (i + 1)*u - .005, .45, .92, -d/2 + .03, -d/2 + .24, ONE, .08, tint=1, m=6)
    for s in (-1, 1): rb(s*(w/2 - .22), s*w/2, .12, .66, -d/2, d/2 - .02, c, .09, tint=1, m=6); [cy((s*(w/2 - .14), .13, z), (s*(w/2 - .11), 0, z), .032, GOLD, .022, n=8, m=3) for z in (-d/2 + .1, d/2 - .12)]
@thing
def bunk(w=2., d=.9):
    bb(-w/2, w/2, .20, .28, -d/2, d/2, STEEL, .015, m=3); rb(-w/2 + .02, w/2 - .02, .27, .44, -d/2 + .02, d/2 - .02, (.93, .94, .97), .06, m=6); rb(-w/2 + .60, w/2 - .01, .275, .468, -d/2 - .005, d/2 + .005, X('#4e79c4'), .065, 1, .010, m=6); rb(-w/2 + .53, -w/2 + .70, .28, .476, -d/2 + .0, d/2 - .0, (.95, .96, 1.), .06, m=6); rb(-w/2 + .06, -w/2 + .48, .42, .53, -d/2 + .12, d/2 - .12, (.98, .98, 1.), .055, 1, .02, m=6)
    for x in (-w/2 + .04, w/2 - .04): [cy((x, 0, z), (x, .60 if x < 0 else .46, z), .026, STEEL, n=8, m=3) for z in (-d/2 + .05, d/2 - .05)]; cy((x, .57 if x < 0 else .43, -d/2 + .05), (x, .57 if x < 0 else .43, d/2 - .05), .02, STEEL, n=8, m=3)
@thing
def easel(k=0):
    for x in (-1, 1): bb(-.018, .018, 0, 1.0, -.012, .012, WOODL, .005, m=1) if 0 else tube([(.36*x, 0, .22), (.05*x, 1.72, -.04)], .020, WOODL, 6, m=1)
    tube([(0, 0, -.42), (0, 1.62, -.06)], .020, WOODL, 6, m=1); tube([(-.27, .52, .155), (.27, .52, .155)], .016, WOODL, 6, m=1); bb(-.42, .42, .66, .70, .10, .20, WOODL, .008, m=1)
    with at(0, .70, .125, rx=-.145): bb(-.36, .36, 0, .86, -.012, .016, (.97, .95, .90), .004); z = .020; C = [(PINK, BLUE, YEL, GREEN), (ORANGE, TEAL, RED, NAVY)][int(k) % 2]; cutout([(-.36 + .02, .03), (.34, .03), (.34, .30), (.12, .38), (-.10, .28), (-.34, .36)], z, z + .004, C[3], .001); lathe([(0, z), (.14, z), (.14, z + .004), (0, z + .004)], C[2], 18) if 0 else None; ring(.12, .62, z + .003, .075, .035, C[2], 'z', 16, 5); cutout([(-.26, .30), (-.10, .28), (-.06, .56), (-.16, .70), (-.27, .58)], z + .003, z + .008, C[0], .001); bb(-.30, -.05, .74, .765, z, z + .006, C[1], .002)
    lathe([(0, .705), (.035, .705), (.035, .79), (.030, .79), (.030, .72)], (.6, .8, .9), 10, x=-.33, z=.155, m=2); [tube([(-.33 + .01*i, .73, .155), (-.35 + .03*i, .93, .150 + .01*i)], .005, (WOODL, RED, BLUE)[i], 4, m=1) for i in range(3)]
# ================================================================ restrooms
@thing
def toilet():
    W = (.97, .97, .98)
    with at(0, 0, .02, k=(.92, 1, 1.22)): lathe([(0, 0), (.13, 0), (.142, .02), (.115, .10), (.125, .20), (.185, .33), (.205, .385), (.2, .405), (0, .405)], W, 22, m=2); lathe([(0, .408), (.205, .408), (.215, .42), (.212, .437), (.18, .452), (0, .458)], (1, 1, 1), 22, m=2)
    rb(-.20, .20, .40, .82, -.33, -.155, W, .035, m=2); rb(-.212, .212, .81, .85, -.335, -.145, W, .018, m=2); bb(-.11, .11, .05, .42, -.32, -.12, W, .03, m=2); lathe([(0, .85), (.035, .85), (.033, .862), (0, .864)], STEEL, 12, z=-.24, m=3)
@thing
def panel(w=1.8, h=2.1):
    bb(-w/2, w/2, .13, h - .03, -.022, .022, (.97, .97, .97), .008, tint=1, m=2); bb(-w/2, w/2, h - .035, h, -.03, .03, STEEL, .008, m=3); n = 2 if w > .5 else 1
    for i in range(n): x = 0 if n == 1 else (-1, 1)[i]*(w/2 - .12); cy((x, 0, 0), (x, .14, 0), .018, STEEL, n=8, m=3); lathe([(0, 0), (.04, 0), (.036, .012), (0, .014)], STEEL, 10, x=x, m=3)
@thing
def sinks(w=4.2, d=.5, n=3):
    n = int(n); bb(-w/2, w/2, .70, .80, -d/2, d/2 + .03, (.97, .97, .97), .02, tint=1, m=2); bb(-w/2 + .06, w/2 - .06, .10, .70, -d/2, d/2 - .10, NAVY, .02, m=2); bb(-w/2 - .02, w/2 + .02, 1.16, 2.16, -d/2 - .005, -d/2 + .035, GOLD, .015, m=3); bb(-w/2 + .03, w/2 - .03, 1.21, 2.11, -d/2 + .02, -d/2 + .042, lambda P, N: np.array([lerp((.66, .84, .93), (.90, .97, 1.), float(np.clip((p[1] - 1.2)/.9 + .25*math.sin(p[0]*2.1), 0, 1))) for p in P]), .004, m=2, g=26)
    for i in range(n):
        x = (i - (n - 1)/2)*w/n
        with at(x, .80, .02, k=(1.15, 1, .92)): lathe([(0, 0), (.13, 0), (.19, .05), (.212, .115), (.205, .12), (.195, .115), (.165, .05), (.10, .022), (0, .018)], ONE, 24, m=2); lathe([(0, .019), (.022, .019), (.018, .025), (0, .025)], STEEL, 8, m=3)
        tube([(x, .80, -.17), (x, 1.02, -.17), (x, 1.055, -.14), (x, 1.055, -.06), (x, 1.02, -.045)], .015, STEEL, 8, m=3); [cy((x + s*.075, .80, -.17), (x + s*.075, .85, -.17), .018, STEEL, n=8, m=3) for s in (-1, 1)]
        if i < n - 1: rb(x + w/n/2 - .035, x + w/n/2 + .035, .80, .94, -.13, -.07, (PINK, LIME, SKY)[i % 3], .02, m=2); cy((x + w/n/2, .94, -.10), (x + w/n/2, .985, -.10), .010, WHITE, n=6); bb(x + w/n/2 - .012, x + w/n/2 + .012, .975, .99, -.10, -.05, WHITE, .003)
@thing
def dryer(): rb(-.15, .15, -.14, .14, 0, .16, (.97, .97, .98), .05, m=2); cy((0, -.10, .10), (0, -.16, .115), .028, STEEL, n=9, m=3); ball(.09, .07, .158, .012, X('#57e08a'), n=7, k=4, g=140)
# ================================================================ shop, lobby, café, kitchen
def goods(x0, x1, y, z, room, r, back=None): # wares on a shelf board
    x = x0 + .03
    while x < x1 - .12:
        k = int(r.integers(0, 7)); c = GAY[int(r.integers(0, len(GAY)))]; c2 = GAY[int(r.integers(0, len(GAY)))]
        if k == 0: # mugs
            for i in range(int(r.integers(2, 5))):
                if x > x1 - .1: break
                c = GAY[int(r.integers(0, len(GAY)))]; cy((x + .045, y, z), (x + .045, y + .095, z), .040, c, n=8, caps=2, m=2); ring(x + .045, y + .05, z + .046, .024, .008, c, 'x', 6, 3, m=2); x += .115
        elif k == 1: # books, standing
            for i in range(int(r.integers(4, 9))):
                w, h = .022 + .025*r.random(), .20 + .08*r.random()
                if x + w > x1 or y + h > room + y: break
                sb(x, x + w - .003, y, y + h, z - .09, z + .075, GAY[int(r.integers(0, len(GAY)))], 'tflr'); x += w
        elif k == 2: # a pile of shirts
            for i in range(4): bb(x, x + .24, y + i*.045, y + i*.045 + .043, z - .11, z + .11, GAY[int(r.integers(0, len(GAY)))], .016, m=6)
            x += .27
        elif k == 3: # a snow globe
            cy((x + .07, y, z), (x + .07, y + .05, z), .062, WOODD, .046, n=9, caps=2, m=1); ball(x + .07, y + .105, z, .062, (.80, .92, .98), n=9, k=6, m=2); x += .16
        elif k == 4 and room > .3: # a little bear
            cx = x + .10; ball(cx, y + .075, z, .075, c, n=8, k=5, m=6); ball(cx, y + .175, z, .055, c, n=8, k=5, m=6); [ball(cx + s*.042, y + .222, z, .020, c, n=5, k=3, m=6) for s in (-1, 1)]; ball(cx, y + .165, z + .045, .024, lerp(c, WHITE, .6), n=6, k=3); [ball(cx + s*.055, y + .03, z + .055, .032, c, n=5, k=3, m=6) for s in (-1, 1)]; x += .21
        elif k == 5: # a box
            w, h = .14 + .12*r.random(), min(room - .03, .14 + .14*r.random()); sb(x, x + w, y, y + h, z - .10, z + .09, c, 'tflr'); sb(x + w*.4, x + w*.6, y, y + h + .002, z - .102, z + .092, c2, 'tf'); x += w + .03
        else: # a small painting on a stand
            w = .15; bb(x, x + w, y, y + .20, z + .0, z + .018, GOLD, .005, m=2); sb(x + .015, x + w - .015, y + .015, y + .185, z + .015, z + .021, c, 'f'); cy((x + w/2, y + .11, z + .020), (x + w/2, y + .11, z + .024), .035, c2, n=9, caps=2, e=.001); x += .19
        x += .03
@thing
def shelfbay(h=1.9, k=0): # 1.3 wide, its left post with it. h 1.9: stands at a wall, 0.6 deep. h 1.5: half of a shelf that stands free, 0.35 deep
    r = rnd(int(k)*13 + int(h*10)); wall = h > 1.6; d = .6 if wall else .35; w = 1.3; F = X('#f2e6cf'); z0, z1 = -d/2, d/2; bb(-w/2 - .02, -w/2 + .02, 0, h, z0, z1, WOODL, .008, m=1); sb(-w/2, w/2, .1, h - .01, z0, z0 + .014, F, 'ft'); sb(-w/2, w/2, 0, .11, z0, z1 - .03, WOODD, 'f', m=1)
    L = [.12, .54, .92, 1.30, 1.66] if wall else [.12, .54, .92, 1.24]
    for j, y in enumerate(L): bb(-w/2 + .015, w/2 - .015, y - .025, y, z0, z1, WOODL, .006, m=1); goods(-w/2 + .04, w/2 - .03, y, .04 if wall else .03, (L[j + 1] if j + 1 < len(L) else h + .3) - y - .03, r)
@thing
def post(h=1.9, d=.6): bb(-.02, .02, 0, h, -d/2, d/2, WOODL, .008, m=1)
@thing
def reception(w=5.2, d=1.2, h=1.08):
    rb(-w/2 + .08, w/2 - .08, .0, h - .08, -d/2 + .06, d/2 - .06, NAVY, .22, 2, m=2)
    for i in range(26): x = -w/2 + .32 + i*(w - .64)/25; bb(x - .035, x + .035, .16, h - .16, d/2 - .075, d/2 - .045, lerp(NAVY, BLUE, .35), .012, m=2)
    rb(-w/2 + .06, w/2 - .06, .03, .11, -d/2 + .04, d/2 - .04, GOLD, .04, 2, m=3); rb(-w/2 + .06, w/2 - .06, h - .15, h - .10, -d/2 + .04, d/2 - .04, GOLD, .025, 2, m=3); rb(-w/2, w/2, h - .09, h, -d/2, d/2, (.98, .97, .94), .045, 2, m=4)
    for s, a in ((-1.5, .2), (.9, -.15)): # two screens, seen from behind
        with at(s, h, -.18, a): bb(-.27, .27, .12, .46, -.012, .022, DARK, .012, m=2); cy((0, 0, 0), (0, .16, 0), .022, DARK, n=8, m=3); lathe([(0, 0), (.12, 0), (.115, .012), (0, .016)], DARK, 14, m=3); ring(0, .29, .024, .045, .010, GOLD, 'z', 14, 5, m=3)
    lathe([(0, h), (.075, h), (.078, h + .012), (.06, h + .02)], WOODD, 16, x=-.2, z=.36, m=1); ball(-.2, h + .02, .36, .058, GOLD, n=14, k=5, lo=.5, m=3); cy((-.2, h + .075, .36), (-.2, h + .092, .36), .010, GOLD, n=7, m=3)
    with at(1.9, h, .25): bb(-.30, .30, 0, .03, -.10, .10, WHITE, .006); [sb(-.28 + i*.19, -.12 + i*.19, .03, .27, -.07, -.05, GAY[i + 1]) for i in range(3)]; [sb(-.28 + i*.19, -.12 + i*.19, .03, .20, .02, .045, GAY[i + 4]) for i in range(3)]
    with at(-2.15, h, .10): pot(.09, .12, .17, PINK); [leaf(0, .15, 0, i*2.4, .22, .11, .30 + .02*i, .6, X('#4fa858'), .4, n=4) for i in range(9)]; [ball(math.cos(i*2.2)*.10, .38 + .03*(i % 3), math.sin(i*2.2)*.10, .035, (WHITE, YEL, PINK)[i % 3], ry=.022, n=8, k=4) for i in range(6)]
@thing
def mapstand(w=2.2, d=.4, h=1.5): bb(-w/2 + .02, w/2 - .02, .44, h, -d/2, d/2, NAVY, .03, m=2); [bb(s*(w/2 - .30) - .07, s*(w/2 - .30) + .07, .04, .46, -.09, .09, NAVY, .02, m=2) or bb(s*(w/2 - .30) - .16, s*(w/2 - .30) + .16, 0, .05, -.27, .27, GOLD, .015, m=3) for s in (-1, 1)]; bb(-w/2 + .10, w/2 - .10, h - .012, h + .03, -d/2 + .05, d/2 - .05, GOLD, .01, m=3)
def machine(): # for espresso
    rb(-.42, .42, .10, .56, -.24, .22, RED, .06, m=2); rb(-.45, .45, .54, .60, -.27, .25, STEEL, .02, m=3); rb(-.42, .42, 0, .07, -.24, .28, STEEL, .02, m=3); bb(-.38, .38, .17, .40, .20, .235, STEEL, .01, m=3)
    for x in (-.2, .2): cy((x, .36, .27), (x, .30, .27), .045, STEEL, n=10, m=3); tube([(x, .32, .29), (x, .30, .42)], .014, BLACK, 6); lathe([(0, .075), (.03, .075), (.042, .10), (.045, .14), (.040, .14), (.036, .10), (0, .10)], WHITE, 10, x, .28, m=2)
    [ball(-.28 + i*.14, .475, .222, .020, (WHITE, YEL, X('#57e08a'), WHITE, ORANGE)[i], n=8, k=4, g=(0, 60, 120, 0, 60)[i]) for i in range(5)]; [lathe([(0, .60), (.034, .60), (.045, .66), (.040, .66), (.030, .61)], WHITE, 9, -.33 + i*.11, -.02 - .10*(i % 2), m=2) for i in range(7)]
@thing
def bar(w=7., d=.8, h=1.08):
    bb(-w/2, w/2, .06, h - .07, -d/2 + .05, d/2 - .06, TEAL, .02, m=2); bb(-w/2 + .05, w/2 - .05, 0, .07, -d/2 + .1, d/2 - .12, DARK, .01); n = round(w/.16)
    for i in range(n): x = -w/2 + .08 + i*(w - .16)/(n - 1); bb(x - .062, x + .062, .12, h - .13, d/2 - .085, d/2 - .025, lerp(TEAL, WHITE, .08 if i % 2 else 0), .024, m=2)
    rb(-w/2 - .04, w/2 + .04, h - .075, h, -d/2, d/2 + .04, WOODL, .025, 1, m=1); tube([(-w/2 + .1, .20, d/2 + .06), (w/2 - .1, .20, d/2 + .06)], .022, GOLD, 8, m=3); [tube([(x, .20, d/2 - .03), (x, .20, d/2 + .06)], .014, GOLD, 6, m=3) for x in np.linspace(-w/2 + .3, w/2 - .3, 5)]
    with at(-1.9, h, -.02, PI): machine()
    with at(1.0, h, .05): # cakes under a roof of glass (the panes are drawn with the other glass)
        bb(-.72, .72, 0, .05, -.26, .26, WOODD, .01, m=1); bb(-.72, .72, .46, .49, -.26, .26, GOLD, .008, m=3); [bb(sx*.71 - .012, sx*.71 + .012, .04, .47, sz*.25 - .012, sz*.25 + .012, GOLD, .004, m=3) for sx in (-1, 1) for sz in (-1, 1)]; bb(-.70, .70, .245, .255, -.24, .20, (.80, .90, .94), .003, m=2)
        for x, y, c, c2, k in ((-.45, .05, PINK, WHITE, 0), (.02, .05, X('#6b3e22'), PINK, 1), (.46, .05, YEL, WHITE, 2), (-.48, .255, WHITE, RED, 1), (0, .255, ORANGE, WHITE, 0), (.45, .255, LIME, WHITE, 1)):
            R = .16; lathe([(0, y), (R + .02, y), (R + .025, y + .008), (0, y + .008)], WHITE, 18, x, m=2); lathe([(0, y + .008), (R, y + .008), (R, y + .06), (R, y + .06), (R*1.03, y + .064), (R*1.03, y + .078), (R*.97, y + .078), (R*.97, y + .13), (R*.8, y + .14), (0, y + .14)], split(lambda a, b, e, c=c, c2=c2, y=y: c2 if b > y + .125 or y + .061 < b < y + .080 else c), 16, x); [ball(x + math.cos(i/6*6.283)*R*.68, y + .152, math.sin(i/6*6.283)*R*.68, .020, (RED if k != 1 else c2), n=6, k=3, m=2) for i in range(6)]
    for j in range(3): [lathe([(0, h + .0), (.032, h), (.048, h + .075), (.044, h + .075), (.028, h + .01)], (WHITE, YEL, TEAL)[j], 10, 2.35 + j*.16, .12 - .13*i, m=2) for i in range(3)]
    lathe([(0, h), (.07, h), (.075, h + .02), (.075, h + .15), (.06, h + .17), (.065, h + .185), (.058, h + .185)], (.80, .92, .95), 14, x=0.02, z=.22, m=2); [ball(.02 + .02*math.cos(i*2), h + .03 + .018*i, .22 + .02*math.sin(i*2), .018, GOLD, ry=.008, n=7, k=3, m=3) for i in range(5)]
    bb(2.95, 3.35, h, h + .02, -.15, .15, WOODD, .005, m=1); [rb(2.98 + .12*i, 3.08 + .12*i, h + .02, h + .09, -.12, .12, lerp(X('#d99a4e'), WOODL, .3*i), .035, m=0) for i in range(3)]
@thing
def stove(w=2.2, d=.7, h=.92):
    bb(-w/2, w/2, .08, h - .04, -d/2, d/2 - .03, STEEL, .015, m=3); bb(-w/2 + .04, w/2 - .04, 0, .09, -d/2, d/2 - .08, DARK, .01); bb(-w/2, w/2, h - .04, h, -d/2, d/2, X('#8f99a5'), .012, m=3)
    for s in (-1, 1): bb(s*w/4 - .44, s*w/4 + .44, .16, .62, d/2 - .04, d/2 - .005, X('#8f99a5'), .012, m=3); bb(s*w/4 - .33, s*w/4 + .33, .24, .50, d/2 - .02, d/2 + .004, X('#30201c'), .008, m=2, g=10); tube([(s*w/4 - .36, .57, d/2 + .035), (s*w/4 + .36, .57, d/2 + .035)], .014, WHITE, 7, m=3); [cy((s*w/4 - .33 + i*.165, .74, d/2 - .03), (s*w/4 - .33 + i*.165, .74, d/2 + .015), .030, (DARK, DARK, RED, DARK, DARK)[i], n=10) for i in range(5)]
    for i in range(4): x = -w/2 + .32 + i*(w - .64)/3; [lathe([(.05, h), (.13, h), (.135, h + .012), (.05, h + .014)], BLACK, 14, x, z, m=3) for z in (-.17, .15)]
    def pan(x, z, r, hh, c, lid=True): y = h + .014; lathe([(0, y), (r*.94, y), (r, y + .015), (r, y + hh), (r*1.05, y + hh + .004), (r*.95, y + hh + .006), (r*.93, y + .03), (0, y + .03)], c, 18, x, z, m=2); [ring(x + s*(r + .02), y + hh*.75, z, .032, .009, DARK, 'y', 10, 5) for s in (-1, 1)]; lid and (lathe([(r*1.04, y + hh + .004), (r*.7, y + hh + .045), (0, y + hh + .06)], c, 18, x, z, m=2), ball(x, y + hh + .078, z, .022, BLACK, n=8, k=5))
    pan(-.78, -.15, .145, .17, RED); pan(.26, -.16, .17, .22, X('#c9d1d8')); pan(-.26, .14, .12, .10, YEL, False); y = h + .014; lathe([(0, y), (.12, y), (.155, y + .045), (.150, y + .047), (.115, y + .01), (0, y + .01)], BLACK, 18, .78, .14, m=2); tube([(.90, y + .035, .17), (1.12, y + .06, .28)], .016, WOODD, 6, m=1); [ball(.76 + .045*i, y + .016, .13 + .03*(i % 2), .042, WHITE, ry=.006, n=10, k=4) or ball(.76 + .045*i, y + .022, .13 + .03*(i % 2), .015, YEL, ry=.010, n=8, k=4) for i in (-1, 1)]
    P = lambda x, y, z: (x, y, z); a, b, c_, e = -w/2 - .05, w/2 + .05, -d/2 - .02, d/2 + .10; y0, y1, y2 = 2.02, 2.14, 2.62; bb(a, b, y0, y1, c_, e, STEEL, .012, m=3); q = [(a, c_), (b, c_), (b, e), (a, e)]; t = [(-.34, c_), (.34, c_), (.34, -.02), (-.34, -.02)]
    for i in range(4): j = (i + 1) % 4; A, B_, C_, D_ = V(q[i][0], y1, q[i][1]), V(q[j][0], y1, q[j][1]), V(t[j][0], y2, t[j][1]), V(t[i][0], y2, t[i][1]); n = np.cross(B_ - A, D_ - A); n = n/np.linalg.norm(n); n = n*(1 if n @ ((A + C_)/2 - V(0, 2.3, 0)) > 0 else -1); add([A, B_, C_, D_], [n]*4, [(0, 1, 2), (0, 2, 3)], STEEL, m=3)
    bb(-.30, .30, 2.6, 5.2, c_, -.05, STEEL, .012, m=3)
@thing
def island(w=4., d=1.4, h=.92, kind=0):
    kind = int(kind); r = rnd(8 + kind)
    if kind == 0: # the kitchen's
        bb(-w/2, w/2, h - .05, h, -d/2, d/2, STEEL, .012, m=3); bb(-w/2 + .06, w/2 - .06, .26, .29, -d/2 + .06, d/2 - .06, STEEL, .008, m=3); [cy((x, 0, z), (x, h - .05, z), .03, STEEL, n=9, m=3) for x in (-w/2 + .09, 0, w/2 - .09) for z in (-d/2 + .09, d/2 - .09)]
        for i in range(5): x = -w/2 + .45 + i*.76; R = .16 + .03*(i % 2); lathe([(0, .295), (R*.95, .295), (R, .31), (R, .45), (R*.93, .45), (R*.90, .32), (0, .32)], (STEEL, RED, X('#c9d1d8'), YEL, STEEL)[i], 16, x, (-.25, .2)[i % 2], m=3)
        with at(-1.1, h, .15, .12): rb(-.30, .30, 0, .035, -.19, .19, WOODL, .015, m=1); [ball(-.16 + .10*i, .075, .02 - .06*(i % 2), .045, RED, ry=.040, n=9, k=6, m=2) for i in range(3)]; [ball(-.16 + .10*i, .116, .02 - .06*(i % 2), .014, GREEN, ry=.006, n=5, k=3) for i in range(3)]; bb(.02, .24, .036, .042, .09, .12, X('#dfe6ec'), .002, m=3); bb(.22, .34, .034, .050, .09, .118, BLACK, .005); [tube([(.08 + .035*i, .05, -.12), (.14 + .035*i, .05, .02)], [.016, .005], ORANGE, 6) for i in range(4)]
        with at(.35, h, -.2): lathe([(0, 0), (.12, 0), (.22, .09), (.23, .13), (.22, .13), (.11, .012), (0, .012)], SKY, 18, m=2); [ball(.09*math.cos(i*1.3), .10 + .03*(i % 2), .09*math.sin(i*1.3), .055, (LIME, ORANGE, RED, YEL)[i % 4], n=9, k=6, m=2) for i in range(6)]
        with at(1.35, h, .15, -.3): rb(-.17, .17, 0, .20, -.12, .12, (.96, .95, .92), .03, m=2); [bb(-.12 + .06*i, -.10 + .06*i, .16, .33, -.02, .02, BLACK, .006) for i in range(5)]
        with at(1.1, h, -.35): lathe([(0, 0), (.055, 0), (.06, .02), (.06, .17), (.025, .24), (.022, .29), (.028, .30), (0, .30)], X('#4f7a35'), 12, m=2); lathe([(0, 0), (.045, 0), (.05, .02), (.05, .14), (.03, .17), (0, .17)], WHITE, 12, .17, .05, m=2)
    else: # the workshop's
        rb(-w/2, w/2, h - .10, h, -d/2, d/2, WOODL, .02, m=1); [bb(x - .06, x + .06, 0, h - .1, z - .06, z + .06, WOOD, .012, m=1) for x in (-w/2 + .14, w/2 - .14) for z in (-d/2 + .14, d/2 - .14)]; bb(-w/2 + .1, w/2 - .1, .22, .26, -d/2 + .1, d/2 - .1, WOOD, .008, m=1)
        for i in range(9): c = GAY[i % 8]; x, z = -w/2 + .35 + .21*i + .04*r.random(), -.36 + .10*(i % 3); lathe([(0, h), (.06, h), (.062, h + .012), (.062, h + .115), (.055, h + .125), (0, h + .12)], split(lambda a, b, e, c=c: X('#c9d1d8') if b < h + .11 else c), 12, x, z, m=2)
        lathe([(0, h), (.055, h), (.055, h + .13), (.048, h + .13), (.048, h + .02)], (.70, .86, .92), 12, 1.25, .1, m=2); [tube([(1.25, h + .03, .1), (1.25 + .07*math.cos(i*1.3), h + .30 + .02*i, .1 + .07*math.sin(i*1.3))], [.006, .008], (WOODL, RED, BLUE, YEL, GREEN)[i], 5, m=1) or ball(1.25 + .072*math.cos(i*1.3), h + .325 + .02*i, .1 + .072*math.sin(i*1.3), .014, (WOODD, BLACK, WOODD, RED, BLUE)[i], ry=.028, n=6, k=4) for i in range(5)]
        with at(-.55, h, .22, .1): [bb(x, y, 0, .035, z, q, GOLD, .01, m=2) for x, y, z, q in ((-.42, .42, -.30, -.23), (-.42, .42, .23, .30), (-.42, -.35, -.24, .24), (.35, .42, -.24, .24))]
        with at(.55, h, .30, -.25): rb(-.10, .20, 0, .02, -.10, .10, WOOD, .008, m=1); [ball(-.06 + .07*i, .024, .03*(i % 2), .028, GAY[i], ry=.010, n=8, k=4) for i in range(4)]; tube([(-.3, .02, .16), (.05, .02, .20)], .012, WOODL, 5, m=1); bb(-.36, -.28, .005, .045, .13, .19, STEEL, .006, m=3)
        [cy((-w/2 + .5 + i*.13, .30, -.42), (-w/2 + .5 + i*.13, .30, .46), .05, (CREAM, WHITE, CREAM, (.9, .85, .75))[i % 4], n=10) for i in range(6)]; [bb(.35 + .05*i, .38 + .05*i, .27, .75, -.35, .35, (GOLD, WOODD, NAVY, GOLD, RED, WOODD, GOLD)[i], .005, m=1) for i in range(7)]
@thing
def fridge(w=1.6, d=.8, h=2.1):
    rb(-w/2, w/2, .06, h, -d/2, d/2 - .06, STEEL, .03, m=3); bb(-w/2 + .05, w/2 - .05, 0, .08, -d/2, d/2 - .12, DARK, .01)
    for s in (-1, 1): rb(s*.008, s*(w/2 - .005), .12, h - .03, d/2 - .07, d/2 - .005, lerp(STEEL, WHITE, .25), .025, m=3); tube([(s*.07, .75, d/2), (s*.07, .78, d/2 + .045), (s*.07, 1.42, d/2 + .045), (s*.07, 1.45, d/2)], .014, X('#8f99a5'), 7, m=3)
    for x, y, c, a in ((.42, 1.55, YEL, .1), (.60, 1.42, PINK, -.12), (.38, 1.30, SKY, .05)):
        with at(x, y, d/2 - .002, rz=a): bb(-.06, .06, -.06, .06, 0, .004, c, .001)
    [ball(-.35 - .08*i, 1.5 - .06*(i % 2), d/2, .018, GAY[i], rz=.010, n=7, k=4, m=2) for i in range(5)]
# ================================================================ things that open: the body stands still, the part with -m moves
@thing
def desk(): # drawer: 0.7 wide, in the middle, its floor at 0.53
    rb(-.80, .80, .73, .78, -.40, .40, WOODL, .018, m=1); bb(-.76, .76, .14, .73, -.38, -.35, WOOD, .008, m=1)
    for s in (-1, 1):
        bb(s*.38, s*.77, .06, .73, -.37, .36, WOOD, .012, m=1)
        for i, (a, b) in enumerate(((.09, .38), (.40, .56), (.58, .71))): rb(s*.40, s*.75, a, b, .35, .378, WOODL, .012, m=1); cy((s*.575, (a + b)/2, .37), (s*.575, (a + b)/2, .405), .016, GOLD, n=8, m=3)
        bb(s*.40, s*.75, 0, .07, -.34, .33, WOODD, .008, m=1)
    bb(-.38, .38, .505, .52, -.36, .33, WOODD, .003, m=1)
@thing
def deskm(): tray(.36, .53, .705, -.34, .345, WOODL)
def tray(hw, y0, y1, z0, z1, c, m=1, knob=1, t=.014): # a drawer, open above; its front at z1
    bb(-hw + t, hw - t, y0, y0 + .01, z0, z1, lerp(c, WHITE, .35), .002, m=m); [bb(s*(hw - t), s*hw, y0, y1 - .03, z0, z1, c, .003, m=m) for s in (-1, 1)]; bb(-hw, hw, y0, y1 - .03, z0, z0 + t, c, .003, m=m); rb(-hw - .004, hw + .004, y0 - .012, y1 + .008, z1, z1 + .028, c, .012, m=m)
    if knob == 1: [cy((s*hw*.5, (y0 + y1)/2, z1 + .02), (s*hw*.5, (y0 + y1)/2, z1 + .055), .016, GOLD, n=8, m=3) for s in (-1, 1)]
    if knob == 2: tube([(-.09, (y0 + y1)/2, z1 + .02), (-.08, (y0 + y1)/2, z1 + .055), (.08, (y0 + y1)/2, z1 + .055), (.09, (y0 + y1)/2, z1 + .02)], .010, STEEL, 6, m=3); bb(-.05, .05, (y0 + y1)/2 + .045, (y0 + y1)/2 + .085, z1 + .026, z1 + .032, WHITE, .002)
@thing
def desktop(k=0): # what lies on a desk
    k = int(k)
    if k % 2 == 0:
        with at(-.28, .78, -.12, .25): bb(-.27, .27, .11, .45, -.018, .018, DARK, .012, m=2); cy((0, 0, -.02), (0, .16, -.02), .02, DARK, n=8, m=3); lathe([(0, 0), (.12, 0), (.115, .012), (0, .016)], DARK, 14, m=3)
        with at(-.2, .78, .17, .2): bb(-.20, .20, 0, .018, -.065, .065, (.92, .92, .93), .006); [sb(-.185 + i*.0375, -.155 + i*.0375, .017, .024, -.05 + j*.034, -.022 + j*.034, (.75, .77, .80) if (i + j) % 7 else ORANGE, 'tf') for i in range(10) for j in range(3)]
        lathe([(0, .78), (.038, .78), (.042, .80), (.042, .87), (.036, .87), (.034, .80)], (RED, TEAL, YEL)[k % 3], 11, .22, .16, m=2)
    else:
        with at(-.45, .78, -.15): lathe([(0, 0), (.09, 0), (.085, .02), (0, .025)], RED, 14, m=2); tube([(0, .02, 0), (0, .20, 0), (.10, .38, .05), (.16, .41, .08)], .010, STEEL, 6, m=3); lathe([(.03, .44), (.09, .34), (.085, .34), (.02, .43)], RED, 14, .18, .09, m=2); ball(.18, .365, .09, .035, X('#fff0c0'), n=8, k=5, g=170)
        [rb(-.10 + .03*r_, .16 + .03*r_, .78 + .02*i, .798 + .02*i, -.16, .05, GAY[i + k], .006) for i, r_ in enumerate((0, 1, -1, .5))]
    for i, (x, z, a) in enumerate(((.42, .10, .2), (.46, .02, -.15), (.36, -.12, .5))):
        with at(x, .782 + .003*i, z, a): bb(-.10, .10, 0, .003, -.14, .14, (.98, .97, .93), .001); [sb(-.075, .06 - .02*j % .05, .0032, .0042, -.10 + .035*j, -.09 + .035*j, (.55, .58, .66), 't') for j in range(6)]
    lathe([(0, .78), (.036, .78), (.036, .88), (.031, .88), (.031, .79)], NAVY, 10, .62, -.22, m=2); [tube([(.62, .80, -.22), (.62 + .03*math.cos(i*1.6), .955 + .01*i, -.22 + .03*math.sin(i*1.6))], .0045, (YEL, RED, BLUE, GREEN)[i], 5) for i in range(4)]
@thing
def cabinet(): # four drawers; the one at 0.93 moves
    c = (.97, .97, .97); bb(-.475, -.455, .05, 1.33, -.25, .225, c, .006, tint=1, m=2); bb(.455, .475, .05, 1.33, -.25, .225, c, .006, tint=1, m=2); bb(-.475, .475, .05, 1.33, -.25, -.23, c, .006, tint=1, m=2); rb(-.485, .485, 1.32, 1.35, -.255, .25, c, .012, tint=1, m=2); bb(-.44, .44, 0, .06, -.22, .20, DARK, .006); bb(-.46, .46, .88, .90, -.24, .22, (.55, .55, .55), .003, tint=1); bb(-.46, .46, 1.19, 1.21, -.24, .22, (.7, .7, .7), .003, tint=1)
    for a, b in ((.07, .44), (.46, .88)): rb(-.45, .45, a, b, -.2, .245, c, .015, tint=1, m=2); tube([(-.09, (a + b)/2, .24), (-.08, (a + b)/2, .275), (.08, (a + b)/2, .275), (.09, (a + b)/2, .24)], .010, STEEL, 6, m=3); bb(-.06, .06, (a + b)/2 + .05, (a + b)/2 + .10, .244, .249, WHITE, .002)
    rb(-.45, .45, 1.215, 1.315, -.2, .245, c, .015, tint=1, m=2); cy((0, 1.265, .24), (0, 1.265, .27), .016, STEEL, n=8, m=3)
@thing
def cabinetm(): c = (.97, .97, .97); bb(-.43, .43, .915, .925, -.22, .215, STEEL, .002, m=3); [bb(s*.43, s*.443, .915, 1.12, -.22, .215, STEEL, .003, m=3) for s in (-1, 1)]; bb(-.43, .43, .915, 1.12, -.225, -.215, STEEL, .003, m=3); rb(-.45, .45, .905, 1.185, .215, .245, c, .013, tint=1, m=2); tube([(-.09, 1.045, .24), (-.08, 1.045, .275), (.08, 1.045, .275), (.09, 1.045, .24)], .010, STEEL, 6, m=3); bb(-.06, .06, 1.095, 1.145, .244, .249, WHITE, .002); [bb(-.40 + .05*i, -.385 + .05*i, .93, 1.10 + .02*(i % 3), -.20, -.02, GAY[i % 8], .002) for i in range(5)]
@thing
def chest(): # flat drawers for prints; the one at 0.68 moves
    bb(-.65, -.62, .08, 1.0, -.40, .37, WOOD, .008, m=1); bb(.62, .65, .08, 1.0, -.40, .37, WOOD, .008, m=1); bb(-.65, .65, .08, 1.0, -.40, -.375, WOOD, .008, m=1); rb(-.67, .67, .99, 1.05, -.41, .41, WOODD, .018, m=1); bb(-.60, .60, 0, .09, -.36, .33, WOODD, .008, m=1); bb(-.62, .62, .645, .655, -.38, .36, WOODD, .003, m=1); bb(-.62, .62, .82, .83, -.38, .36, WOODD, .003, m=1)
    for a, b in ((.10, .22), (.235, .355), (.37, .49), (.505, .64), (.835, .975)): rb(-.615, .615, a, b, -.3, .385, WOODL, .012, m=1); [tube([(x - .05, (a + b)/2, .38), (x - .045, (a + b)/2 - .015, .405), (x + .045, (a + b)/2 - .015, .405), (x + .05, (a + b)/2, .38)], .007, GOLD, 5, m=3) for x in (-.36, .36)]
@thing
def chestm(): tray(.61, .665, .80, -.36, .357, WOODL)
@thing
def till(): # a counter with a drawer behind; the machine for the money stands on it
    c = (.97, .97, .97); bb(-.70, -.66, .05, 1.0, -.35, .33, c, .012, tint=1, m=2); bb(.66, .70, .05, 1.0, -.35, .33, c, .012, tint=1, m=2); bb(-.70, .70, .05, 1.0, -.35, -.31, c, .012, tint=1, m=2); rb(-.73, .73, .99, 1.05, -.38, .37, WOODL, .02, m=1); bb(-.66, .66, 0, .06, -.30, .28, DARK, .006); bb(-.66, .66, .05, .685, -.31, .32, lerp(WOOD, WOODL, .3), .01, m=1); [rb(s*.02, s*.63, .10, .66, .315, .34, WOODL, .014, m=1) or cy((s*.09, .42, .33), (s*.09, .42, .365), .014, GOLD, n=8, m=3) for s in (-1, 1)]
    with at(-.22, 1.05, .02): rb(-.20, .20, 0, .10, -.20, .20, DARK, .02, m=2); rb(-.17, .17, .09, .17, -.16, .06, X('#3a4150'), .02, m=2); [bb(-.13 + i*.07, -.08 + i*.07, .098, .112, .09 + j*.034, .115 + j*.034, (WHITE, YEL, X('#57e08a'), WHITE)[(i + j) % 4], .004) for i in range(4) for j in range(3)]
    with at(.36, 1.05, -.05): [bb(-.12 + .012*i, .10 - .01*i, .02*i, .018 + .02*i, -.13, .13, GAY[i + 3], .004) for i in range(4)]
@thing
def tillm(): tray(.65, .70, .90, -.29, .325, WOODL)
@thing
def locker():
    c = (.97, .97, .97); [bb(s*.38, s*.40, .06, 1.93, -.275, .25, c, .006, tint=1, m=2) for s in (-1, 1)]; bb(-.40, .40, .06, 1.93, -.275, -.255, c, .006, tint=1, m=2); bb(-.40, .40, 1.91, 1.95, -.275, .27, c, .010, tint=1, m=2); bb(-.40, .40, .06, .10, -.275, .25, c, .006, tint=1, m=2); bb(-.38, .38, 1.06, 1.085, -.26, .235, (.8, .8, .8), .004, tint=1, m=2); bb(-.36, .36, 0, .07, -.24, .22, DARK, .006); [bb(-.38, .38, .11, 1.9, -.254, -.250, (.45, .45, .45), .001, tint=1)]
    tube([(-.37, 1.72, -.02), (.37, 1.72, -.02)], .012, STEEL, 6, m=3); [rb(-.26 + .2*i, -.20 + .2*i, 1.22, 1.69, -.15, .13, GAY[i + 4], .025, m=6) for i in (0, 2)]; [rb(x, x + .12, .10, .19, -.12, .16, (BLACK, RED)[i], .035) for i, x in enumerate((-.22, .04))]
@thing
def lockerm(): # hinge at the left: x from 0
    c = (.97, .97, .97); rb(0, .765, .085, 1.91, 0, .024, c, .010, tint=1, m=2); [bb(.24, .52, 1.62 + i*.045, 1.638 + i*.045, .022, .029, (.42, .42, .42), .002, tint=1) for i in range(5)]; [bb(.24, .52, .26 + i*.045, .278 + i*.045, .022, .029, (.42, .42, .42), .002, tint=1) for i in range(3)]; rb(.655, .70, .95, 1.12, .02, .055, STEEL, .012, m=3); bb(.30, .46, 1.42, 1.50, .022, .028, WHITE, .002)
@thing
def crate():
    for y in (.02, .24, .46, .68): [bb(-.55, .55, y, y + .20, s*.435, s*.41, lerp(WOODL, WOOD, (y*7) % 1*.6), .008, m=1) for s in (-1, 1)]; [bb(s*.55, s*.525, y, y + .20, -.41, .41, lerp(WOODL, WOOD, (y*5 + .3) % 1*.6), .008, m=1) for s in (-1, 1)]
    for sx in (-1, 1):
        for sz in (-1, 1): bb(sx*.56, sx*.47, 0, .885, sz*.45, sz*.40, WOOD, .01, m=1); bb(sx*.56, sx*.515, 0, .885, sz*.45, sz*.33, WOOD, .01, m=1)
    bb(-.53, .53, .70, .72, -.42, .42, lerp(WOODL, CREAM, .5), .004); r = rnd(4); [tube([(x, .72, z), (x + .06*math.cos(a), .75 + .02*r.random(), z + .06*math.sin(a)), (x + .13*math.cos(a + .6), .725, z + .13*math.sin(a + .6))], .008, lerp(YEL, CREAM, .5), 4) for x, z, a in zip(r.uniform(-.42, .42, 26), r.uniform(-.32, .32, 26), r.uniform(0, 6.3, 26))]
@thing
def cratem(): # the lid. Its hinge: the back edge, z from 0
    [rb(-.56, .56, 0, .028, .01 + i*.178, .178 + i*.178, lerp(WOODL, WOOD, (i*.37) % 1*.6), .008, m=1) for i in range(5)]; [bb(s*.45, s*.35, .026, .056, .01, .895, WOOD, .008, m=1) for s in (-1, 1)]
@thing
def cupboard():
    c = (.97, .97, .97); bb(-.60, -.58, .08, .88, -.31, .27, c, .006, m=2); bb(.0, .02, .08, .88, -.31, .27, c, .006, m=2); bb(-.60, .60, .08, .88, -.31, -.29, c, .006, m=2); bb(-.60, .60, .08, .10, -.31, .27, c, .006, m=2); bb(-.58, 0, .555, .575, -.30, .25, c, .004, m=2); bb(-.57, .57, 0, .09, -.26, .22, DARK, .006); rb(-.61, .61, .875, .92, -.315, .31, X('#3d4654'), .012, m=4); rb(.02, .59, .09, .87, -.2, .295, (.97, .97, .97), .012, tint=1, m=2); tube([(.07, .60, .29), (.07, .61, .325), (.07, .77, .325), (.07, .78, .29)], .008, GOLD, 5, m=3); bb(-.58, 0, .11, .87, -.289, -.285, (.72, .72, .72), .001)
    [lathe([(0, .10 + .016*i), (.09, .10 + .016*i), (.13, .118 + .016*i), (.125, .122 + .016*i), (0, .108 + .016*i)], WHITE, 14, -.40, .0, m=2) for i in range(6)]; [lathe([(0, .10), (.035, .10), (.045, .20), (.040, .20), (.030, .11)], SKY, 9, -.17 + .0*i, -.12 + .13*i, m=2) for i in range(3)]
@thing
def cupboardm(): rb(0, .575, .09, .87, 0, .022, (.97, .97, .97), .010, tint=1, m=2); tube([(.525, .60, .02), (.525, .61, .055), (.525, .77, .055), (.525, .78, .02)], .008, GOLD, 5, m=3)
@thing
def safe():
    c = X('#3f5a57'); [rb(s*.32, s*.40, .04, .95, -.35, .30, c, .02, m=2) for s in (-1, 1)]; rb(-.40, .40, .04, .95, -.35, -.26, c, .02, m=2); rb(-.40, .40, .86, .95, -.35, .30, c, .02, m=2); rb(-.40, .40, .04, .13, -.35, .30, c, .02, m=2); bb(-.32, .32, .505, .525, -.27, .22, STEEL, .004, m=3); [cy((x, 0, z), (x, .05, z), .05, DARK, n=9) for x in (-.3, .3) for z in (-.25, .2)]; [bb(-.26 + .13*i, -.16 + .13*i, .13 + .035*j, .162 + .035*j, -.18, -.02, GOLD, .006, m=3) for i in range(4) for j in range(3 - i % 2)]
@thing
def safem(): c = X('#4c6d69'); rb(0, .70, .10, .89, -.04, .05, c, .02, m=2); ring(.42, .47, .10, .085, .013, GOLD, 'z', 18, 6, m=3); [tube([(.42, .47, .10), (.42 + .085*math.cos(i*2.094), .47 + .085*math.sin(i*2.094), .10)], .010, GOLD, 5, m=3) for i in range(3)]; cy((.42, .47, .04), (.42, .47, .11), .022, GOLD, n=9, m=3); cy((.42, .70, .045), (.42, .70, .075), .05, STEEL, n=16, m=3); bb(.415, .425, .70, .745, .073, .078, RED, .001); [cy((.02, y, .03), (.02, y + .10, .03), .025, STEEL, n=8, m=3) for y in (.18, .70)]
# ================================================================ rooms at the back
@thing
def rackbay(k=0): # 1.4 wide, 0.76 deep, with the posts on its left
    w, d, h, n = 1.4, .76, 2.4, 1; r = rnd(int(k)*11 + 1); L = [.14, .82, 1.50, 2.14]
    for i in range(1): [bb(-w/2 - .025, -w/2 + .025, 0, h, z, z + .05, X('#5b6b86'), .006, m=3) for z in (-d/2, d/2 - .05)]
    for y in L: bb(-w/2, w/2, y - .05, y, -d/2, d/2, X('#7f90ac'), .01, m=3)
    for j, y in enumerate(L):
        room = (L[j + 1] - .05 if j + 1 < len(L) else h + .35) - y
        for i in range(n):
            x, e = -w/2 + .07 + i*(w - .05)/n, -w/2 + (i + 1)*(w - .05)/n - .02; k_ = int(r.integers(0, 5))
            while x < e - .16:
                if k_ == 0: q = min(.30 + .26*r.random(), e - x); hh = min(room - .06, .22 + .30*r.random()); dd = d*(.34 + .10*r.random()); bb(x, x + q - .02, y, y + hh, -dd, dd, lerp(X('#c8965a'), WOODL, r.random()*.6), .010, m=0); sb(x + q*.42, x + q*.58, y, y + hh + .002, -dd - .002, dd + .002, lerp(CREAM, WOODL, .3), 'tfb'); x += q + .02
                elif k_ == 1: [cy((x + .07 + .13*a, y + .068 + .115*b, -d*.44), (x + .07 + .13*a, y + .068 + .115*b, d*.46), .062, lerp(CREAM, WHITE, r.random()), n=9) for a in range(4) for b in range(3) if x + .14 + .13*a < e and (a + b) < 5]; x += .56
                elif k_ == 2:
                    for a in range(3):
                        c = GAY[int(r.integers(0, 9))]
                        if x + .2 < e: [cy((x + .09, y + b*.21, .10), (x + .09, y + b*.21 + .19, .10), .086, split(lambda p, q_, s, c=c, v=y + b*.21: X('#c3cbd3') if q_ - v < .16 else c), n=10, caps=2, e=.02, m=2) for b in range(2 if room > .5 else 1)]; x += .2
                elif k_ == 3: [sb(x + .045*a, x + .045*a + .03, y, y + min(room - .05, .42 + .10*r.random()), -d*.40, d*.42, (GOLD, WOODD, WHITE, WOOD, RED, NAVY)[int(r.integers(0, 6))], 'tfblr', m=1) for a in range(7) if x + .045*a + .03 < e]; x += .36
                else: bb(x, min(x + .42, e), y, y + .24, -d*.36, d*.40, GAY[int(r.integers(0, 8))], .03, m=2); bb(x - .008, min(x + .43, e + .008), y + .235, y + .27, -d*.37, d*.41, WHITE, .012, m=2); x += .46
                k_ = int(r.integers(0, 5)); x += .03
@thing
def rackpost(): [bb(-.025, .025, 0, 2.4, z, z + .05, X('#5b6b86'), .006, m=3) for z in (-.38, .33)]
@thing
def console(w=6.6, d=1., h=.8):
    bb(-w/2, w/2, h - .06, h, -d/2, d/2, X('#39455f'), .015, m=2); bb(-w/2 + .02, w/2 - .02, .05, h - .05, -d/2, -d/2 + .30, X('#2c3650'), .012, m=2); [bb(x - .04, x + .04, 0, h - .05, -d/2 + .05, d/2 - .10, X('#2c3650'), .012, m=2) for x in np.linspace(-w/2 + .06, w/2 - .06, 4)]
    for i in range(3): # three places: keys, sticks, lights
        x = (i - 1)*w/3
        with at(x, h, .16): bb(-.22, .22, 0, .018, -.07, .07, (.90, .91, .93), .006); [sb(-.205 + a*.0415, -.172 + a*.0415, .017, .024, -.055 + b*.037, -.026 + b*.037, (.72, .75, .80) if (a*3 + b) % 8 else X('#f5c232'), 'tf') for a in range(10) for b in range(3)]
        with at(x + .62, h, .05): bb(-.24, .24, 0, .06, -.17, .17, X('#222b40'), .012, m=2); [ball(-.18 + .072*a, .064, -.10 + .07*b, .017, c, ry=.012, n=6, k=2, lo=.5, g=130 if (a*2 + b) % 3 else 20) for a in range(6) for b, c in ((0, RED), (1, YEL), (2, X('#57e08a')))]; cy((.0, .06, .13), (0, .13, .13), .012, STEEL, n=7, m=3); ball(0, .145, .13, .026, RED, n=9, k=6, m=2)
        lathe([(0, h), (.038, h), (.042, h + .01), (.042, h + .09), (.036, h + .09), (.034, h + .02)], (WHITE, YEL, SKY)[i], 11, x - .42, .22, m=2)
    with at(-w/2 + .5, h, -.05): lathe([(0, 0), (.07, 0), (.065, .02), (0, .025)], BLACK, 12); tube([(0, .02, 0), (0, .20, .02), (0, .28, .08)], .008, STEEL, 6, m=3); ball(0, .295, .10, .026, BLACK, rz=.035, n=8, k=5)
    with at(w/2 - .55, h, .02): rb(-.16, .16, 0, .10, -.10, .10, X('#e8d9b8'), .012); [ring(-.07 + .10*a, .115, .0, .035, .018, (PINK, WHITE)[a], 'y', 12, 6) for a in range(2)]
@thing
def rackkeys(w=1.4, d=.3, h=1.9):
    rb(-w/2, w/2, 1.0, h, -d/2, -d/2 + .10, WOODD, .012, m=1); bb(-w/2 + .05, w/2 - .05, 1.05, h - .05, -d/2 + .09, -d/2 + .11, X('#2f6b52'), .003, m=6); bb(-w/2, w/2, 0, .80, -d/2, d/2, WOOD, .012, m=1); rb(-w/2 - .02, w/2 + .02, .79, .83, -d/2, d/2 + .02, WOODD, .012, m=1); [rb(s*.02, s*(w/2 - .03), .06, .76, d/2 - .02, d/2 + .005, WOODL, .012, m=1) for s in (-1, 1)]
    for i in range(7):
        for j in range(3):
            x, y = -w/2 + .15 + i*.183, 1.72 - j*.25; tube([(x, y, -d/2 + .10), (x, y, -d/2 + .14), (x, y + .015, -d/2 + .145)], .005, GOLD, 5, m=3)
            if (i*5 + j*3) % 7 < 5: ring(x, y - .035, -d/2 + .135, .022, .005, STEEL, 'z', 9, 3, m=3); sb(x - .006, x + .006, y - .14, y - .055, -d/2 + .13, -d/2 + .138, GOLD, 'flr', m=3); sb(x + .004, x + .024, y - .135, y - .12, -d/2 + .13, -d/2 + .138, GOLD, 'ftr', m=3); bb(x - .035, x - .008, y - .115, y - .06, -d/2 + .13, -d/2 + .140, GAY[(i + j) % 8], .004)
@thing
def bookbay(k=0): # 1.4 wide, 0.4 deep, 2.4 high
    r = rnd(int(k) + 21); w, d, h = 1.4, .4, 2.4; sb(-w/2, w/2, 0, h, -d/2, -d/2 + .03, WOODD, 'fb', m=1); [bb(x - .025, x + .025, 0, h, -d/2, d/2, WOODD, .01, m=1) for x in (-w/2 + .02, w/2 - .02)]; rb(-w/2 - .02, w/2 + .02, h - .05, h + .05, -d/2, d/2 + .04, WOODD, .02, m=1); bb(-w/2, w/2, 0, .12, -d/2, d/2 + .01, WOODD, .01, m=1)
    for j in range(6):
        y = .12 + j*.37; bb(-w/2 + .02, w/2 - .02, y - .02, y, -d/2 + .02, d/2 - .01, WOOD, .005, m=1); x = -w/2 + .06; e = w/2 - .06; stop = e - (.42 if r.random() < .55 else 0)
        while x < stop - .05:
            q = .03 + .04*r.random(); hh = .22 + .09*r.random(); sb(x, x + q - .003, y, y + hh, -.10, .11 - .03*r.random(), lerp(GAY[int(r.integers(0, 10))], WOODD, .25), 'tflr'); x += q
        if stop < e:
            k_ = int(r.integers(0, 3)); cx = e - .18
            if k_ == 0: lathe([(0, y), (.05, y), (.055, y + .02), (.012, y + .05), (.012, y + .09), (.06, y + .13), (.075, y + .20), (.068, y + .20)], GOLD, 12, cx, m=3); [ring(cx + q_*.078, y + .16, 0, .028, .007, GOLD, 'z', 8, 4, m=3) for q_ in (-1, 1)]
            elif k_ == 1: lathe([(0, y), (.06, y), (.05, y + .02), (.01, y + .03), (.01, y + .06)], GOLD, 10, cx, m=3); ball(cx, y + .16, 0, .09, split(lambda a, b, c_: GREEN if math.sin(a*40 + 1) + math.sin(b*47) + math.sin(c_*43) > .5 else BLUE), n=13, k=8, m=2)
            else: lathe([(0, y), (.045, y), (.07, y + .07), (.035, y + .16), (.045, y + .20), (.038, y + .20)], (WHITE, TEAL, RED)[j % 3], 12, cx, m=2)
@thing
def case(w=2.4, d=1., h=1.): # a show case; its panes are drawn with the other glass
    bb(-w/2, w/2, .58, .68, -d/2, d/2, WOODD, .015, m=1); bb(-w/2 + .05, w/2 - .05, .675, .69, -d/2 + .05, d/2 - .05, X('#8c2435'), .004, m=6); [cy((sx*(w/2 - .07), 0, sz*(d/2 - .07)), (sx*(w/2 - .07), .58, sz*(d/2 - .07)), .035, WOODD, .05, n=10, m=1) for sx in (-1, 1) for sz in (-1, 1)]
    for sx in (-1, 1): [bb(sx*(w/2) - sx*.02, sx*w/2, .67, h, sz*d/2 - sz*.02, sz*d/2, GOLD, .003, m=3) for sz in (-1, 1)]; bb(sx*w/2 - sx*.02, sx*w/2, h - .02, h, -d/2, d/2, GOLD, .003, m=3)
    [bb(-w/2, w/2, h - .02, h, sz*d/2 - sz*.02, sz*d/2, GOLD, .003, m=3) for sz in (-1, 1)]
    lathe([(0, .69), (.05, .69), (.10, .76), (.09, .83), (.04, .88), (.055, .91), (.045, .91)], split(lambda x, y, z: BLUE if math.sin(y*90) > .2 else WHITE), 18, -.8, m=2); ring(-.35, .72, .05, .09, .022, GOLD, 'y', 20, 7, m=3); [ball(-.35 + .09*math.cos(i*1.57), .745, .05 + .09*math.sin(i*1.57), .018, (RED, SKY)[i % 2], n=7, k=5, m=2) for i in range(4)]; ball(.12, .76, 0, .07, (.80, .92, .98), n=8, k=4, m=2, g=20); bb(.45, .70, .69, .71, -.16, .16, CREAM, .004); bb(.455, .575, .71, .725, -.15, .15, (.96, .92, .80), .003); bb(.585, .695, .71, .725, -.15, .15, (.96, .92, .80), .003); lathe([(0, .69), (.06, .69), (.055, .70), (.012, .72), (.012, .78), (.05, .82), (.055, .88), (.05, .88)], GOLD, 14, .95, .1, m=3); [cy((.98 + .10*i, .69, -.22), (.98 + .10*i, .70, -.22), .035, (GOLD, STEEL, BRONZE)[i % 3], n=12, m=3) for i in range(-3, 1)]
# ================================================================ the street
@thing
def skip(w=4., d=2.3, h=1.5):
    c = X('#e6a51e'); t = .07
    for s in (-1, 1): cutout([(-w/2, h), (-w/2 + .55, .12), (w/2 - .55, .12), (w/2, h)], s*(d/2 - .08) - .03, s*(d/2 - .08) + .03, c, .01); bb(-w/2 - .02, w/2 + .02, h - .09, h, s*(d/2 - .11), s*d/2, lerp(c, WHITE, .15), .02); [cutout([(x - .05, h - .05), (x - .05, .2), (x + .05, .2), (x + .05, h - .05)], s*(d/2 - .05) - .035*(s < 0), s*(d/2 - .05) + .035*(s > 0), lerp(c, BLACK, .12), .008) for x in (-1.1, -.35, .35, 1.1)]
    for s in (-1, 1): # the slanted ends
        a, b = V(s*w/2, h, 0), V(s*(w/2 - .55), .12, 0); n = V(s*(h - .12), -.55, 0); n = n/np.linalg.norm(n); q = [a + V(0, 0, -d/2 + .1), a + V(0, 0, d/2 - .1), b + V(0, 0, d/2 - .1), b + V(0, 0, -d/2 + .1)]; add(q, [n]*4, [(0, 1, 2), (0, 2, 3)], c); add([p - n*.05 for p in q], [-n]*4, [(0, 1, 2), (0, 2, 3)], lerp(c, BLACK, .3)); bb(s*(w/2 - .07), s*(w/2 + .03), h - .09, h, -d/2, d/2, lerp(c, WHITE, .15), .02)
    bb(-w/2 + .5, w/2 - .5, .08, .14, -d/2 + .08, d/2 - .08, lerp(c, BLACK, .3), .01); r = rnd(6)
    for i in range(16): # rubbish
        with at(r.uniform(-1.4, 1.4), 1.0 + .25*r.random(), r.uniform(-.75, .75), r.random()*6, r.random()*.6 - .3, r.random()*.6 - .3): (rb(-.28, .28, -.2, .22, -.22, .22, lerp(X('#c8965a'), WOODL, r.random()), .012) if i % 3 else rb(-.30, .30, -.2, .24, -.28, .28, X('#2d3444'), .15, 1, .04, m=2)) if i % 4 else bb(-.6, .6, -.04, .02, -.10, .10, WOOD, .01, m=1)
@thing
def bins(w=2.6, d=1.):
    for i, c in enumerate((X('#2f7a4a'), X('#2d5fae'), X('#e0ac22'))):
        with at((i - 1)*.82, 0, 0, (.06, -.04, .09)[i]): cutout([(-.27, .10), (.27, .10), (.33, 1.02), (-.33, 1.02)], -.33, .33, c, .03, m=2); rb(-.36, .36, 1.02, 1.12, -.40, .37, lerp(c, BLACK, .16), .035, m=2); rb(-.20, .20, 1.10, 1.14, -.2, .2, lerp(c, BLACK, .16), .018, m=2); [cy((s*.24, .10, -.30), (s*.33, .10, -.30), .10, BLACK, n=12) for s in (-1, 1)]; tube([(-.26, 1.04, -.42), (-.26, 1.10, -.47), (.26, 1.10, -.47), (.26, 1.04, -.42)], .018, lerp(c, BLACK, .3), 6); bb(-.13, .13, .55, .80, .325, .338, WHITE, .004); ring(0, .675, .338, .06, .014, c, 'z', 14, 5)
@thing
def crates(w=2.4, d=2., h=1.4):
    def one(x, y, z, a, s, c=0):
        with at(x, y, z, a, k=s):
            for j in range(4): [bb(-.5, .5, .02 + j*.24, .23 + j*.24, q*.46, q*.44, lerp(WOODL, WOOD, (j*.37 + x) % 1*.7), .008, m=1) or bb(q*.5, q*.48, .02 + j*.24, .23 + j*.24, -.44, .44, lerp(WOODL, WOOD, (j*.61 + z) % 1*.7), .008, m=1) for q in (-1, 1)]
            bb(-.5, .5, .95, .98, -.46, .46, WOODL, .008, m=1); [bb(sx*.51, sx*.42, 0, .985, sz*.475, sz*.43, WOOD, .01, m=1) for sx in (-1, 1) for sz in (-1, 1)]
    one(-.62, 0, .45, .05, 1.0); one(.52, 0, -.35, -.10, 1.1); one(-.55, 0, -.55, .15, .85); [bb(.0 + i*.02, .95 + i*.02, i*.13 + .0, i*.13 + .10, .45, .95, lerp(WOODL, WOOD, .2*i), .01, m=1) for i in range(2)]; one(.62, 1.09, -.35, .35, .55) if h > 1.5 else rb(.25, .95, 1.09, 1.38, -.62, -.10, X('#c8965a'), .015)
@thing
def lampost():
    lathe([(0, 0), (.17, 0), (.17, .10), (.13, .16), (.10, .40), (.06, .52), (.05, .60)], X('#26463f'), 14, m=3); cy((0, .55, 0), (0, 4.2, 0), .048, X('#26463f'), .036, n=10, m=3); ring(0, 1.3, 0, .058, .018, GOLD, 'y', 14, 6, m=3); tube([(-.36, 4.05, 0), (-.20, 4.16, 0), (0, 4.19, 0), (.20, 4.16, 0), (.36, 4.05, 0)], .024, X('#26463f'), 7, m=3)
    for x in (-.36, .36): lathe([(.02, 4.08), (.14, 4.02), (.15, 3.97), (.02, 3.99)], X('#26463f'), 14, x, m=3); ball(x, 3.86, 0, .125, X('#fff3d0'), n=14, k=9, g=60)
    ball(0, 4.26, 0, .055, GOLD, n=10, k=7, m=3)
@thing
def tree():
    k = 0; r = rnd(2); mold(melt(.12, rod([(0, -.1, 0), (.03, 1.2, 0), (0, 2.5, .03)], [.24, .17, .13]), cone((0, 1.9, 0), (.65, 2.9, .2), .10, .06), cone((0, 1.9, 0), (-.55, 2.8, -.25), .10, .06), *[cone((0, .12, 0), (math.cos(a)*.42, -.05, math.sin(a)*.42), .10, .05) for a in (0.3, 2.2, 4.1, 5.3)]), (-1, 0, -.8), (1, 3.1, .8), .06, 420, X('#8a5a38'), m=1)
    B = [(0, 3.7, 0, 1.15), (.85, 3.25, .3, .82), (-.80, 3.2, -.25, .85), (.15, 3.05, -.85, .78), (-.15, 3.1, .85, .80), (.2, 4.45, .1, .75)]; f = melt(.35, *[ball_((x, y, z), q) for x, y, z, q in B]); mold(wavy(f, .10, 5.2, k), (-2, 2.1, -2), (2, 5.6, 2), .13, 1300, lambda P, N: np.array([lerp(X('#2f8f4c'), X('#9bd257'), float(np.clip((p[1] - 2.6)/2.7 + .22*math.sin(p[0]*5)*math.sin(p[2]*5), 0, 1))) for p in P]), m=5)
@thing
def bench2():
    for s in (-1, 1): tube([(s*.72, 0, .24), (s*.72, .42, .22), (s*.72, .44, -.18), (s*.72, .90, -.30)], .03, X('#26463f'), 7, m=3); tube([(s*.72, .44, -.18), (s*.72, 0, -.28)], .03, X('#26463f'), 7, m=3)
    [rb(-.9, .9, .435, .47, -.17 + i*.105, -.08 + i*.105, WOODL, .012, m=1) for i in range(4)]; [rb(-.9, .9, .57 + i*.13, .67 + i*.13, -.275 - i*.028, -.24 - i*.028, WOODL, .012, m=1) for i in range(3)]
# ================================================================ lamps and what hangs on walls
@thing
def spot(): # looks to +z
    cy((0, 0, -.12), (0, 0, .10), .062, BLACK, .070, n=12, caps=1, m=2); cy((0, 0, .085), (0, 0, .105), .060, X('#fff4d8'), n=12, g=230, caps=2); sb(-.018, .018, 0, .16, -.05, -.02, BLACK, 'fblr')
@thing
def globe(): ball(0, 0, 0, .29, X('#fff3d6'), n=16, k=9, g=150); cy((0, .26, 0), (0, .36, 0), .10, GOLD, .04, n=10, caps=2, m=3)
@thing
def chandelier():
    ring(0, -.18, 0, .95, .040, GOLD, 'y', 28, 6, m=3); ring(0, .28, 0, .48, .032, GOLD, 'y', 20, 5, m=3); lathe([(0, -.42), (.06, -.38), (.10, -.28), (.05, -.16), (.07, .0), (.05, .2), (.09, .30), (.04, .42), (.02, .55)], GOLD, 14, m=3); [tube([(math.cos(a)*.06, -.2, math.sin(a)*.06), (math.cos(a)*.5, -.26, math.sin(a)*.5), (math.cos(a)*.95, -.18, math.sin(a)*.95)], .020, GOLD, 6, m=3) for a in np.arange(4)*PI/2]; [tube([(math.cos(a)*.05, .52, math.sin(a)*.05), (math.cos(a)*.95, -.16, math.sin(a)*.95)], .008, GOLD, 4, m=3) for a in np.arange(8)*PI/4 + .2]
    for i in range(12): a = i/12*2*PI; x, z = math.cos(a)*.95, math.sin(a)*.95; cy((x, -.17, z), (x, -.10, z), .024, GOLD, .050, n=8, m=3); ball(x, -.02, z, .085, X('#fff0c8'), n=9, k=6, g=190)
    for i in range(6): a = i/6*2*PI; ball(math.cos(a)*.48, .40, math.sin(a)*.48, .07, X('#fff0c8'), n=10, k=7, g=190)
@thing
def vent(cell=0): # a grid at the foot of a wall, 0.8 wide
    bb(-.44, .44, .06, .74, -.02, .03, (.80, .82, .84), .012, m=3); bb(-.36, .36, .14, .66, .02, .034, X('#1a1d26'), .002)
    for i in range(7):
        with at(0, .18 + i*.074, .04, rx=.6): bb(-.36, .36, -.02, .02, -.004, .004, (.74, .76, .79), .003, m=3)
    [ball(x, y, .034, .014, X('#8d949c'), rz=.006, n=7, k=3, m=3) for x in (-.40, .40) for y in (.10, .70)]
@thing
def extinguisher(): lathe([(0, 0), (.075, 0), (.085, .015), (.085, .38), (.06, .45), (.03, .47), (.03, .50)], RED, 16, m=2); bb(-.03, .03, .49, .53, -.03, .05, BLACK, .006); bb(-.015, .015, .53, .56, -.02, .10, BLACK, .005); tube([(0, .50, .04), (.08, .46, .06), (.10, .30, .05), (.09, .14, .05)], .010, BLACK, 6); lathe([(.0855, .14), (.0865, .14), (.0865, .29), (.0855, .29)], WHITE, 16)
@thing
def cctv(): # looks to +z and down
    bb(-.04, .04, -.02, .04, -.16, -.10, WHITE, .01, m=2); tube([(0, 0, -.12), (0, -.05, -.06), (0, -.05, 0)], .014, WHITE, 6, m=2)
    with at(0, -.09, .05, rx=.42): rb(-.055, .055, -.05, .05, -.13, .13, WHITE, .02, m=2); cy((0, 0, .12), (0, 0, .15), .040, BLACK, n=12, m=2); ball(0, 0, .145, .026, X('#2a4a78'), rz=.012, n=9, k=5, m=2); ball(.038, .032, .131, .008, X('#ff3b30'), n=6, k=3, g=230); bb(-.065, .065, .05, .062, -.14, .17, WHITE, .004, m=2)
# ================================================================ statues
def plinth(r, h, c=MARBLE, m=4, n=26, band=GOLD): lathe([(0, 0), (r, 0), (r, 0), (r, h*.16), (r*.97, h*.20), (r*.90, h*.24), (r*.90, h*.24), (r*.90, h*.78), (r*.90, h*.78), (r*.95, h*.82), (r*.99, h*.88), (r*.99, h*.98), (r*.97, h), (r*.97, h), (0, h)], c, n, m=m); band and lathe([(r*.902, h*.44), (r*.915, h*.45), (r*.915, h*.57), (r*.902, h*.58)], band, n, m=3)
def block_(r, h, c=MARBLE, m=4, band=GOLD): bb(-r, r, 0, h*.16, -r, r, c, .02, m=m); bb(-r*.88, r*.88, h*.15, h*.88, -r*.88, r*.88, c, .015, m=m); rb(-r*.97, r*.97, h*.86, h, -r*.97, r*.97, c, .025, m=m); band and [bb(-r*.40, r*.40, h*.42, h*.60, s*r*.88, s*(r*.88 + .012), band, .004, m=3) for s in (1,)]
@thing
def thinker(r=1.5, h=4.4): # a stout one, lost in thought
    plinth(r, 1.12); k = 1.62; y = 1.10
    body = melt(.10, ell((0, 1.02, -.06), (.40, .50, .34)), ell((0, .74, .0), (.42, .34, .38)), cone((-.40, 1.32, .0), (-.46, 1.02, .30), .15, .13), cone((.40, 1.32, 0), (.40, .98, .46), .15, .13))
    arms = melt(.05, cone((.40, .98, .46), (.10, 1.31, .44), .125, .10), ball_((.08, 1.36, .43), .115), cone((-.46, 1.02, .30), (-.20, .93, .58), .125, .10), ell((-.12, .92, .60), (.13, .075, .11)))
    legs = melt(.08, cone((-.20, .72, .10), (-.26, .84, .58), .20, .165), cone((.20, .72, .10), (.28, .80, .60), .20, .165), cone((-.26, .84, .58), (-.25, .14, .50), .155, .115), cone((.28, .80, .60), (.28, .14, .56), .155, .115), ell((-.26, .08, .60), (.115, .085, .20)), ell((.29, .08, .67), (.115, .085, .20)))
    head = melt(.045, ell((0, 1.72, .12), (.30, .31, .29)), ell((0, 1.60, .17), (.27, .20, .25)), ell((0, 1.67, .42), (.055, .060, .060)), ell((-.30, 1.68, .08), (.05, .07, .05)), ell((.30, 1.68, .08), (.05, .07, .05)), cone((-.17, 1.795, .375), (-.05, 1.775, .405), .022, .026), cone((.17, 1.815, .375), (.05, 1.775, .405), .022, .026))
    face = cut(.02, head, ell((-.105, 1.725, .405), (.045, .034, .04)), ell((.105, 1.725, .405), (.045, .034, .04)), cone((-.055, 1.535, .425), (.055, 1.535, .425), .012, .012)); hair = both(*[ball_((math.cos(a)*.24*q, 1.80 + .17*(1 - q*q*.55) + .05, .06 + math.sin(a)*.22*q), .088) for q, n in ((.25, 3), (.75, 7), (1.12, 9)) for a in (np.arange(n)/n*6.283 + q) if not (math.sin(a) > .55 and q > 1)])
    rock = wavy(box((0, .33, -.16), (.44, .34, .36), .10), .02, 9.); f = melt(.03, body, arms, legs, face, hair, rock); f = scaled(moved(f, (0, 0, -.12)), k); mold(moved(f, (0, y, 0)), (-1.15, y - .02, -1.15), (1.15, 4.65, 1.35), .036, 3800, MARBLE, m=4)
@thing
def horse(r=1.35, h=4.2): # very round
    plinth(r, 1.0, X('#5a2f36')); s = lambda a: moved(a, (0, 1.0, -.05))
    f = melt(.16, ell((0, 1.50, 0), (.56, .56, .88)), ball_((0, 1.60, .55), .54), ball_((0, 1.60, -.55), .56), cone((0, 1.85, .72), (0, 2.42, 1.02), .40, .28)); hd = melt(.07, cone((0, 2.58, 1.04), (0, 2.28, 1.46), .235, .165), ball_((0, 2.24, 1.50), .165), cone((-.12, 2.76, .98), (-.15, 2.97, .97), .065, .025), cone((.12, 2.76, .98), (.15, 2.97, .97), .065, .025), ell((-.20, 2.55, 1.18), (.04, .05, .06)), ell((.20, 2.55, 1.18), (.04, .05, .06)))
    lg = melt(.09, *[cone((x, 1.25, z), (x*1.05, .28, z + dz), .245, .150) for x in (-.30, .30) for z, dz in ((.58, .04), (-.58, -.04))]); hf = both(*[cone((x*1.05, .17, z + dz), (x*1.08, .05, z + dz + .02), .165, .205) for x in (-.30, .30) for z, dz in ((.58, .04), (-.58, -.04))]); mane = both(*[ell((0, 2.02 + .115*i, .52 + .078*i), (.085, .13, .15)) for i in range(8)]); tail = rod([(0, 1.95, -1.02), (0, 1.86, -1.32), (0, 1.35, -1.46), (.03, .85, -1.36)], [.10, .15, .19, .07])
    g = melt(.05, melt(.10, f, lg), hd, mane, tail, hf); mold(scaled(s(g), (.98, .98, .86), (0, 1, 0)), (-.95, .98, -1.5), (.95, 4.0, 1.6), .036, 3800, lambda P, N: np.array([lerp(BRONZE, X('#e0b36a'), float(np.clip(n[1]*.4 + .1, 0, .5))) for n in N]), m=3)
@thing
def soldier(r=.62, h=2.7): # like a toy
    block_(r*.9, .66, X('#4b3a34')); y = .66; f = [cone((s*.13, .10, 0), (s*.13, .72, 0), .115, .125) for s in (-1, 1)]; ft = [ell((s*.135, .06, .06), (.105, .075, .17)) for s in (-1, 1)]; coat = spun([(.24, .60), (.27, .70), (.25, .90), (.28, 1.10), (.27, 1.24), (.12, 1.32)], kz=.80); arms = [cone((s*.29, 1.18, 0), (s*.36, .92, .04), .088, .080) for s in (-1, 1)] + [cone((-.36, .92, .04), (-.30, .74, .16), .080, .072), cone((.36, .92, .04), (.30, 1.02, .28), .080, .072)]
    head = melt(.03, ell((0, 1.48, .02), (.19, .185, .185)), ell((0, 1.46, .205), (.035, .038, .04)), ell((0, 1.395, .165), (.095, .026, .05))); hat = melt(.03, spun([(.215, 1.56), (.245, 1.66), (.250, 1.82), (.20, 1.96), (.05, 2.02)], kz=1.), cyl((0, 1.565, .06), .235, .014, .012)); gun = both(rod([(.30, .62, .30), (.30, 1.00, .30)], [.055, .035]), rod([(.30, 1.0, .30), (.30, 1.98, .30)], .026)); belt = tor((0, .88, 0), .262, .026, 1, (1, 1, .82))
    mold(moved(melt(.022, melt(.05, both(*f), both(*ft)), melt(.05, coat, *arms), head, hat, gun, belt), (0, y, 0)), (-.55, y - .02, -.36), (.55, 2.74, .48), .022, 2200, lambda P, N: np.array([lerp(X('#8a5a30'), X('#d8a860'), float(np.clip(n[1]*.45 + n[2]*.12 + .12, 0, .55))) for n in N]), m=3)
def person_(face=0, wig=0): # a bust: y from 0 to 0.95
    sh = cut(.02, melt(.10, ell((0, .16, 0), (.40, .26, .24)), cone((0, .30, 0), (0, .48, .02), .13, .12)), half((0, 1, 0), 0) if 0 else ball_((0, -.30, 0), .30)); hd = melt(.035, ell((0, .66, .03), (.205, .225, .205)), ell((0, .575, .065), (.175, .14, .165)), ell((0, .635, .245), (.042, .055, .050)), ell((-.205, .64, .01), (.035, .05, .035)), ell((.205, .64, .01), (.035, .05, .035)), cone((-.115, .725, .205), (-.035, .715, .232), .016, .019), cone((.115, .725, .205), (.035, .715, .232), .016, .019)); hd = cut(.014, hd, ell((-.075, .675, .232), (.032, .024, .03)), ell((.075, .675, .232), (.032, .024, .03)))
    if face == 0: ex_ = [cone((-.11, .555, .235), (0, .585, .255), .018, .030), cone((.11, .555, .235), (0, .585, .255), .018, .030), ell((0, .46, .19), (.055, .09, .05))] # a moustache and a beard
    elif face == 1: ex_ = [ell((0, .535, .235), (.055, .022, .025))]
    else: ex_ = [ell((0, .545, .235), (.045, .020, .025))]
    if wig == 0: hr = [ball_((s*(.20 - .01*i), .74 - .075*i, -.02 - .01*i), .062) for s in (-1, 1) for i in range(5)] + [ell((0, .80, -.02), (.21, .12, .20))]
    elif wig == 1: hr = [ell((0, .80, -.03), (.215, .13, .21)), ball_((0, .97, -.06), .11), tor((0, .855, -.03), .175, .022, 1)]
    else: hr = [cone((-.17, .80, .10), (.17, .80, .10), .05, .05), ell((0, .845, -.01), (.225, .07, .215)), cyl((0, .80, .02), .21, .035, .02)]
    return melt(.018, melt(.05, sh, hd), both(*hr), *ex_)
@thing
def bust(k=0):
    k = int(k); block_(.40, 1.12, MARBLE if k != 1 else X('#46535f')); lathe([(0, 1.12), (.17, 1.12), (.17, 1.15), (.10, 1.18), (.09, 1.24), (.14, 1.28), (0, 1.29)], (GOLD, GOLD, X('#5a2f36'))[k], 18, m=3); c = (MARBLE, BRONZE, (.96, .94, .90))[k]; mold(moved(scaled(person_(k, k), .86), (0, 1.29, 0)), (-.40, 1.27, -.26), (.40, 2.25, .32), .015, 1900, c, m=(4, 3, 4)[k])
@thing
def armour():
    bb(-.44, .44, 0, .20, -.42, .42, WOODD, .03, m=1); y = .20; S_ = ONE; legs = [melt(.03, cone((s*.13, .62, 0), (s*.14, .36, .02), .105, .085), ball_((s*.14, .37, .04), .092), cone((s*.14, .34, .01), (s*.145, .10, 0), .082, .072), ell((s*.15, .06, .08), (.075, .065, .16))) for s in (-1, 1)]
    torso = melt(.03, ell((0, 1.04, 0), (.275, .29, .215)), spun([(.22, .58), (.30, .66), (.24, .80), (.21, .86)], kz=.8)); arms = [melt(.03, ball_((s*.32, 1.20, 0), .125), cone((s*.35, 1.12, .02), (s*.37, .92, .06), .080, .070), ball_((s*.37, .90, .07), .078), cone((s*.37, .90, .08), (s*.10, .90, .30), .068, .062), ell((s*.05, .90, .33), (.08, .065, .07))) for s in (-1, 1)]; helm = cut(.012, melt(.03, ell((0, 1.50, .01), (.185, .22, .20)), cone((0, 1.44, .13), (0, 1.43, .245), .13, .05), ell((0, 1.62, -.01), (.022, .13, .19))), box((0, 1.515, .24), (.135, .014, .10), .006), *[box((x, 1.40, .28), (.010, .035, .10), .004) for x in (-.05, 0, .05)]); neck = cyl((0, 1.30, 0), .15, .045, .02)
    mold(moved(melt(.012, torso, *legs, *arms, helm, neck), (0, y, 0)), (-.50, y - .02, -.30), (.50, 1.98, .46), .019, 2500, S_, tint=1, m=3); mold(moved(rod([(0, 1.74, -.02), (0, 1.90, -.06), (0, 1.93, -.20), (0, 1.80, -.32), (0, 1.62, -.34)], [.03, .055, .065, .05, .02]), (0, y - .02, 0)), (-.1, 1.6, -.45), (.1, 2.25, .1), .02, 200, RED, m=6)
    with at(0, y, .335): bb(-.022, .022, .10, .80, -.008, .008, (.86, .89, .93), .004, m=3); cutout([(-.022, .10), (.022, .10), (0, .02)], -.007, .007, (.86, .89, .93), .002, m=3); rb(-.12, .12, .79, .825, -.02, .02, GOLD, .012, m=3); cy((0, .82, 0), (0, .99, 0), .019, WOODD, n=8, m=1); ball(0, 1.01, 0, .030, GOLD, n=9, k=6, m=3)
@thing
def twist(r=.7, h=3.2): plinth(r, .50, X('#2f3947')); lathe([(.50, .50), (.52, .75), (.40, 1.25), (.46, 1.75), (.30, 2.35), (.26, 2.75), (.10, 3.08), (0, 3.2)], lambda P, N: np.array([lerp(BRONZE, X('#ffd98a'), float(np.clip(.25 + n[1]*.5 + .2*math.sin(p[1]*2), 0, 1))) for p, n in zip(P, N)]), 54, lobes=(3, .34), twist=1.75, m=3) if 0 else twisted()
def twisted():
    p = catm([(.44, .50), (.52, .80), (.40, 1.30), (.46, 1.80), (.32, 2.35), (.24, 2.75), (.10, 3.06), (0, 3.18)], 30); lathe(p, lambda P, N: np.array([lerp(BRONZE, X('#ffdc94'), float(np.clip(.20 + n[1]*.6, 0, .8))) for n in N]), 36, lobes=(3, .30), twist=1.9, m=3)
def catm(q, n): q = np.array(q, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; u = np.linspace(0, t[-1], n); return [(max(0, a), b) for a, b in zip(clay.catmull(t, q[:, 0], u), clay.catmull(t, q[:, 1], u))]
@thing
def balloon(r=1., h=2.8): # a snail of balloons
    plinth(r*.96, .42, (.98, .97, .95)); c = X('#f0508c'); T = np.linspace(0, 4.4*PI, 84); R = .74 - .135*T/PI; P = [(math.cos(t + 2.6)*q*.92 - .16, 1.62 + math.sin(t + 2.6)*q, .02) for t, q in zip(T, R)]; bump = .175 + .028*np.sin(T*3.5 + .5)**2*2 - .012*T/PI; tube(P, list(np.maximum(.06, bump)), c, 14, m=2)
    tube([(-.86, .60, 0), (-.60, .62, 0), (-.30, .60, 0), (0, .61, 0), (.32, .60, 0), (.60, .66, 0), (.76, .88, 0), (.80, 1.20, 0), (.80, 1.50, 0)], [.05, .14, .165, .17, .17, .165, .155, .150, .13], c, 14, m=2); ball(.84, 1.68, 0, .23, c, n=18, k=12, m=2); [tube([(.88, 1.84, s*.09), (.96, 2.08, s*.16), (.98, 2.22, s*.18)], [.028, .035, .03], c, 8, m=2) for s in (-1, 1)]; [ball(.99, 2.30, s*.185, .085, c, n=12, k=8, m=2) for s in (-1, 1)]; [ball(.99, 2.31, s*.262, .028, WHITE, n=8, k=5, m=2) for s in (-1, 1)]; lathe([(0, 0), (.05, .0), (.03, .05), (.02, .08)], c, 8, m=2) if 0 else None; ball(-.93, .60, 0, .055, c, n=9, k=6, m=2)
@thing
def spray(r=.62, h=2.4):
    bb(-.62, .62, 0, .16, -.62, .62, YEL, .02, m=2); y = .16; R = .46
    def col(x, b, z):
        a = math.atan2(x, z); w = 1.02 + .10*math.sin(a*5) + .05*math.sin(a*9 + 1)
        return WHITE if b < .34 else RED if b > w + .15 else YEL if b > w else BLUE
    lathe([(0, y), (R*.96, y), (R, y + .03), (R, y + .10), (R*.96, y + .12), (R*.96, y + .12)] + [(R*.96, y + .12 + i*.09) for i in range(1, 15)] + [(R*.96, y + 1.38), (R, y + 1.40), (R, y + 1.46), (R*.92, y + 1.52), (R*.62, y + 1.66), (R*.40, y + 1.70), (R*.40, y + 1.70), (R*.36, y + 1.74), (R*.20, y + 1.76)], split(lambda x, b, z: STEEL if b > y + 1.375 or b < y + .115 else col(x, b - y, z)), 40, m=2); rb(-.13, .13, y + 1.74, y + 2.02, -.13, .13, WHITE, .05, 1, m=2); cy((0, y + 1.93, .12), (0, y + 1.93, .16), .035, BLACK, n=10)
    for a, w, l in ((-.5, .055, .34), (.12, .07, .52), (.62, .05, .26)): # paint that runs down
        x, z = math.sin(a)*R*.985, math.cos(a)*R*.985; tube([(x, y + 1.36, z), (x*1.02, y + 1.36 - l*.6, z*1.02), (x*1.03, y + 1.36 - l, z*1.03)], [w*.8, w*.8, w], RED, 8, m=2); ball(x*1.03, y + 1.36 - l, z*1.03, w*1.05, RED, n=9, k=6, m=2)
    for s in (-1, 1): ball(s*.135, y + .80, R*.93, .075, WHITE, ry=.095, rz=.04, n=14, k=8, m=2); ball(s*.12, y + .79, R*.93 + .034, .034, BLACK, ry=.045, rz=.015, n=10, k=6, m=2)
    tube([(math.sin(a)*R*.975, y + .60 - .06*math.cos(a*5), math.cos(a)*R*.985) for a in np.linspace(-.32, .32, 9)], .018, BLACK, 6, m=2)
@thing
def cube(r=.85, h=2.3):
    plinth(.62, .34, X('#2f3947')); a = math.asin(math.tan(math.radians(30)))
    with at(0, 1.34, 0, .3, rx=PI/2 - (PI/2 - a) + 0, rz=PI/4):
        s = .55; rb(-s, s, -s, s, -s, s, lambda P, N: np.array([(RED, YEL, BLUE)[int(np.argmax(np.abs(n)))] if n[int(np.argmax(np.abs(n)))] > 0 else (PINK, ORANGE, TEAL)[int(np.argmax(np.abs(n)))] for n in N]), .05, 1, m=2)
        for i, ax in enumerate(('x', 'y', 'z')):
            for q in (-1, 1): e = [0, 0, 0]; e[i] = q*(s + .005); f = [0, 0, 0]; f[i] = q*(s + .03); cy(e, f, .30, WHITE, n=26, e=.012, m=2); f2 = [0, 0, 0]; f2[i] = q*(s + .045); cy(f, f2, .16, BLACK, n=20, e=.008, m=2)
    cy((0, .33, 0), (0, .50, 0), .05, STEEL, n=10, m=3)
@thing
def hoop(r=.9, h=2.7): plinth(.80, .30, (.97, .97, .96)); [ringed(x, y, z, a, rx, c) for x, y, z, a, rx, c in ((0, 1.05, 0, 0, 0, RED), (.05, 1.72, 0, 1.25, .25, YEL), (-.05, 2.20, .05, -.45, -.2, BLUE))]
def ringed(x, y, z, a, rx, c):
    with at(x, y, z, a, rx): ring(0, 0, 0, (.62, .52, .40)[(RED, YEL, BLUE).index(c)], .105, c, 'z', 32, 9, m=2)
@thing
def head(r=.75, h=2.5): # half of it white, half of it yellow
    bb(-.62, .62, 0, .34, -.52, .52, X('#2f3947'), .02, m=2); f = melt(.05, ell((0, 1.45, -.03), (.50, .80, .46)), ell((0, .92, .10), (.36, .42, .34)), cone((0, .34, 0), (0, .8, 0), .26, .22), cone((0, 1.72, .42), (0, 1.27, .60), .05, .115), ell((0, 1.98, .28), (.36, .07, .16)), ell((0, 1.02, .42), (.17, .045, .09)), ell((0, .94, .41), (.14, .045, .09)), ell((-.50, 1.42, -.03), (.06, .18, .11)), ell((.50, 1.42, -.03), (.06, .18, .11))); f = cut(.03, f, ell((-.20, 1.62, .46), (.14, .055, .10)), ell((.20, 1.62, .46), (.14, .055, .10)))
    mold(f, (-.6, .32, -.55), (.6, 2.3, .76), .03, 2600, lambda P, N: np.where(P[:, :1] < .0, np.array([WHITE]), np.array([YEL])), m=2); [ball(s*.20, 1.615, .375, .058, BLACK, ry=.045, n=10, k=6, m=2) for s in (-1, 1)]
@thing
def stack(r=.7, h=2.9): plinth(.58, .30, X('#2f3947')); y = .30; [ball(x, yy, z, rr, c, ry=q, n=20, k=11, m=2) for x, yy, z, rr, q, c in ((0, .56, 0, .56, .27, TEAL), (.08, 1.04, .03, .46, .25, PINK), (-.05, 1.50, -.02, .50, .24, YEL), (.06, 1.93, .03, .36, .22, X('#5c8df0')), (-.02, 2.30, 0, .28, .19, ORANGE), (.03, 2.60, 0, .17, .14, WHITE))]
@thing
def vase(r=.55, h=2.):
    block_(.36, .92); y = .92; p = catm([(.15, y), (.17, y + .03), (.13, y + .06), (.22, y + .20), (.33, y + .46), (.31, y + .68), (.17, y + .86), (.13, y + .94), (.20, y + 1.02)], 26)
    def c(x, b, z): a = math.atan2(x, z); q = b - y; return NAVY if q > .985 or .055 < q < .10 or .80 < q < .845 else (BLUE if math.cos(a*8)*.5 + math.sin(q*22)*.5 > .28 and .16 < q < .74 else NAVY if abs(q - .47 - .05*math.sin(a*8)) < .022 else WHITE)
    lathe(p + [(.17, y + 1.0), (.10, y + .92)], split(c), 40, m=2); [ring(s*.30, y + .74, 0, .10, .022, NAVY, 'z', 16, 7, m=2) for s in (-1, 1)]
@thing
def planet(r=1.25, h=3.2):
    plinth(.80, .36, X('#1c2547')); cy((0, .35, 0), (0, 1.0, 0), .05, GOLD, n=10, m=3); y = 1.95
    ball(0, y, 0, .80, split(lambda a, b, c: (ORANGE, X('#ffb765'), PINK, X('#ffd99a'), X('#e8643c'))[int((b - y + .85 + .035*math.sin(math.atan2(a, c)*5))*6) % 5]), n=30, k=18, m=2)
    with at(0, y, 0, .4, rz=.38): lathe([(1.0, -.012), (1.28, -.012), (1.28, .012), (1.0, .012), (1.0, -.012)], X('#7fe0e8'), 36, m=2); lathe([(1.33, -.010), (1.42, -.010), (1.42, .010), (1.33, .010), (1.33, -.010)], X('#f4c6ff'), 36, m=2)
    [tube([(math.cos(a)*.0, y + .7, 0), (math.cos(a)*.55, y + 1.0 + q, math.sin(a)*.5), (math.cos(a)*1.0, y + .85 + q, math.sin(a)*.9)], .012, GOLD, 5, m=3) or ball(math.cos(a)*1.0, y + .85 + q, math.sin(a)*.9, s, c, n=14, k=9, m=2) for a, q, s, c in ((.6, .1, .15, SKY), (2.9, -.02, .11, (.92, .92, .96)), (4.6, .22, .09, YEL))]
@thing
def wave(r=.8, h=2.4): # one big wave with foam
    bb(-.72, .72, 0, .26, -.40, .40, (.96, .96, .97), .02, m=2); q = np.array([(-.66, .26), (.64, .26), (.70, .60), (.66, 1.00), (.52, 1.45), (.28, 1.80), (-.04, 2.02), (-.36, 2.06), (-.60, 1.90), (-.70, 1.64), (-.62, 1.42), (-.48, 1.36), (-.46, 1.52), (-.36, 1.66), (-.14, 1.64), (.06, 1.44), (.14, 1.12), (.06, .80), (-.16, .58), (-.44, .46)], float); m = len(q); t = np.linspace(0, m, 60, endpoint=False); k = [[(lambda p0, p1, p2, p3, u: .5*(2*p1 + (p2 - p0)*u + (2*p0 - 5*p1 + 4*p2 - p3)*u*u + (3*p1 - p0 - 3*p2 + p3)*u**3))(*[q[(int(s) + d) % m] for d in (-1, 0, 1, 2)], s % 1)] for s in t]; q = np.array(k)[:, 0]
    for i, (z, c, e) in enumerate(((-.22, NAVY, 0), (-.07, BLUE, .02), (.08, X('#4fb3e8'), .04), (.23, X('#a6e3f5'), .06))): cutout(q*(1 - e, 1 - e*.9) + (0, .02*i), z - .07, z + .07, c, .02, smooth=True, m=2)
    [ball(x, y, z, s, WHITE, n=12, k=8, m=2) for x, y, z, s in ((-.60, 1.62, .10, .13), (-.70, 1.78, .0, .11), (-.52, 1.46, .02, .10), (-.62, 1.60, -.14, .11), (-.44, 1.98, .06, .12), (-.60, 1.90, .16, .10), (-.80, 1.52, .08, .06), (-.72, 1.34, .12, .05), (-.20, 2.10, .02, .10))]
# ================================================================ what moves
def leafs(c2=GOLD, win=True): # one half of a door, its hinge at x = 0, 0.9 wide, 2.5 high
    c = (.97, .97, .97); rb(.004, .893, .01, 2.485, -.026, .026, c, .012, tint=1, m=2)
    for s in (-1, 1):
        [rb(.10, .79, a, b, s*.022, s*.036, (.86, .86, .86), .010, tint=1, m=2) for a, b in (((.18, 1.02),) if win else ((.18, .98), (1.22, 2.30)))]; bb(.06, .83, .05, .14, s*.026, s*.032, c2, .003, m=3); rb(.74, .82, 1.0, 1.30, s*.026, s*.033, c2, .006, m=3); tube([(.78, 1.06, s*.03), (.78, 1.07, s*.075), (.78, 1.24, s*.075), (.78, 1.25, s*.03)], .012, c2, 7, m=3)
        if win: cy((.45, 1.74, s*.020), (.45, 1.74, s*.034), .215, c2, n=26, m=3); cy((.45, 1.74, s*.030), (.45, 1.74, s*.038), .165, lambda P, N: np.array([lerp((.36, .55, .68), (.80, .93, 1.), float(np.clip((p[1] - 1.58)/.33 + (p[0] - .45), 0, 1))) for p in P]), n=26, e=.003, m=2)
@thing
def leaf_(): leafs()
@thing
def leafwood(): leafs(win=False)
@thing
def leafbar(): leafs(STEEL); [rb(.08, .83, 1.00, 1.10, s*.03, s*.10, STEEL, .02, m=3) for s in (-1,)]; [rb(.10, .81, 1.02, 1.08, s*.095, s*.115, RED, .008, m=2) for s in (-1,)]
@thing
def stallleaf(): rb(.006, .794, .16, 1.98, -.018, .018, (.97, .97, .97), .008, tint=1, m=2); [cy((.70, 1.02, s*.016), (.70, 1.02, s*.034), .034, STEEL, n=12, m=3) or bb(.69, .71, .985, 1.055, s*.034, s*.042, RED if s > 0 else STEEL, .002) for s in (-1, 1)]; [cy((.012, y, 0), (.012, y + .10, 0), .022, STEEL, n=8, m=3) for y in (.35, 1.65)]
@thing
def slide(): # one half of the glass door, x from 0 to 1.2 (the pane is drawn with the other glass)
    F = (.93, .94, .95); bb(0, 1.2, 0, .12, -.03, .03, F, .008, m=3); bb(0, 1.2, 2.78, 2.88, -.03, .03, F, .008, m=3); bb(0, .06, 0, 2.88, -.03, .03, F, .008, m=3); bb(1.14, 1.2, 0, 2.88, -.03, .03, F, .008, m=3); [tube([(.12, .80, s*.03), (.12, .82, s*.07), (.12, 1.50, s*.07), (.12, 1.52, s*.03)], .014, STEEL, 7, m=3) for s in (-1, 1)]; bb(.06, 1.14, 1.30, 1.42, -.004, .004, (.55, .78, .95), .001)
@thing
def gate(): # 4 wide, 3.6 high; pressed flat from below when it rolls up
    n = 18
    for i in range(n): a = i*3.6/n; rb(-1.995, 1.995, a + .004, a + 3.6/n - .004, -.035, .035, X('#c8ced4') if i > 1 else (YEL if i else X('#8f98a3')), .030, 1, m=3)
    [bb(-1.9 + i*.42, -1.70 + i*.42, .205, .395, .030, .040, BLACK, .002) for i in range(10)] if 0 else None
@thing
def cellgate(): # slides; z along the bars: here x from 0 to 1.8
    c = X('#8b949f'); [rb(0, 1.8, a, b, -.03, .03, c, .010, m=3) for a, b in ((.03, .11), (1.02, 1.10), (2.56, 2.64))]; [cy((.06 + i*.12, .1, 0), (.06 + i*.12, 2.58, 0), .017, c, n=7, m=3, caps=0) for i in range(15)]; rb(1.50, 1.74, .86, 1.26, -.05, .05, X('#5f6b78'), .015, m=3); cy((1.62, 1.12, .045), (1.62, 1.12, .062), .035, GOLD, n=12, m=3)
@thing
def bars(w=4.2):
    c = X('#8b949f'); [rb(-w/2, w/2, a, b, -.03, .03, c, .010, m=3) for a, b in ((.0, .08), (1.02, 1.10), (2.62, 2.70))]; n = round(w/.125); [cy((-w/2 + (i + .5)*w/n, .06, 0), (-w/2 + (i + .5)*w/n, 2.64, 0), .017, c, n=6, m=3, caps=0) for i in range(n)]; [rb(s*w/2 - .035, s*w/2 + .035, 0, 2.7, -.035, .035, c, .010, m=3) for s in (-1, 1)]
@thing
def mobile(): # hangs in the atrium: arms with discs
    def arm(x, y, z, a, l, q, cl, cr, rl, rr):
        c, s = math.cos(a), math.sin(a); p = [(x - c*l*(1 - q), y - .10, z - s*l*(1 - q)), (x, y + .06, z), (x + c*l*q, y - .10, z + s*l*q)]; tube(p, .018, BLACK, 6, m=2)
        for e, col, r in ((p[0], cl, rl), (p[2], cr, rr)):
            if r: tube([e, (e[0], e[1] - .22 - r, e[2])], .006, BLACK, 4); [None for _ in ()]; lathe([(0, e[1] - .28 - r - .018), (r*.96, e[1] - .28 - r - .018), (r, e[1] - .28 - r), (r*.96, e[1] - .28 - r + .018), (0, e[1] - .28 - r + .018)], col, 26, e[0], e[2], m=2)
        return p
    tube([(0, 0, 0), (0, -.9, 0)], .010, BLACK, 5); a = arm(0, -.95, 0, .2, 4.2, .45, RED, None, .55, 0); tube([a[2], (a[2][0], a[2][1] - .5, a[2][2])], .008, BLACK, 4); b = arm(a[2][0], a[2][1] - .55, a[2][2], 1.4, 2.4, .5, YEL, None, .42, 0); tube([b[2], (b[2][0], b[2][1] - .35, b[2][2])], .008, BLACK, 4); arm(b[2][0], b[2][1] - .4, b[2][2], 2.6, 1.6, .5, BLUE, WHITE, .32, .26); tube([(a[0][0], a[0][1] - .28 - .55, a[0][2]), (a[0][0], a[0][1] - 1.35, a[0][2])], .008, BLACK, 4); arm(a[0][0], a[0][1] - 1.4, a[0][2], .9, 1.7, .5, TEAL, ORANGE, .30, .34)
# ================================================================ what people carry. In the hand: the middle of the grip is at 0 0 0
@thing
def camera(): rb(-.13, .13, -.08, .08, -.045, .045, X('#2c3140'), .022, m=2); rb(-.13, .13, .028, .082, -.047, .047, CREAM, .018, m=2); cy((0, -.012, .04), (0, -.012, .085), .058, BLACK, n=18, m=2); cy((0, -.012, .08), (0, -.012, .11), .050, STEEL, n=18, m=3); ball(0, -.012, .098, .040, X('#3f6fb5'), rz=.020, n=14, k=8, m=2); rb(-.05, .05, .075, .115, -.03, .035, X('#2c3140'), .012, m=2); bb(-.035, .035, .082, .108, .033, .040, X('#fff6d8'), .003, g=90); cy((.095, .078, 0), (.095, .096, 0), .018, RED, n=10, m=2); ball(-.10, .052, .048, .010, RED, n=7, k=4, g=160); tube([(-.13, .06, 0), (-.17, -.02, -.02), (-.10, -.16, -.03), (.10, -.16, -.03), (.17, -.02, -.02), (.13, .06, 0)], .008, WOODD, 5, m=6)
@thing
def paint(): # tubes of paint and a brush
    for i, (x, a, c) in enumerate(((-.075, .35, RED), (0, .05, YEL), (.078, -.28, BLUE))):
        with at(x, .01, .012*i, 0, .1, a): cutout([(-.034, -.10), (.034, -.10), (.030, .055), (.014, .070), (-.014, .070), (-.030, .055)], -.016, .016, (.95, .95, .96), .010, m=2); bb(-.034, .034, -.10, -.085, -.007, .007, STEEL, .002, m=3); bb(-.031, .031, -.065, .015, -.0175, .0175, c, .004, m=2); cy((0, .068, 0), (0, .105, 0), .016, c, n=9, m=2)
    with at(.02, .02, -.035, rz=.5): cy((0, -.16, 0), (0, .10, 0), .008, WOODL, .010, n=7, m=1); cy((0, .10, 0), (0, .135, 0), .013, STEEL, n=8, m=3); lathe([(.012, .135), (.019, .16), (.014, .19), (0, .215)], (PURP), 8)
@thing
def knife(): rb(-.024, .024, -.13, .07, -.016, .016, YEL, .012, m=2); rb(-.026, .026, -.05, .01, -.018, .018, BLACK, .008); bb(-.008, .008, -.02, .055, .014, .022, RED, .003, m=2); cutout([(-.017, .06), (.017, .06), (.017, .125), (-.017, .165)], -.003, .003, (.90, .93, .96), .001, m=3); [bb(-.016, .016, .085 + .02*i, .087 + .02*i, .0025, .0036, (.55, .58, .62), .0003) for i in range(2)]
@thing
def tape(): lathe([(.058, -.03), (.105, -.03), (.108, -.026), (.108, .026), (.105, .03), (.058, .03), (.058, -.03)], split(lambda x, y, z: X('#d9b27a') if math.hypot(x, z) > .07 else X('#b08a5a')), 26, m=2); lathe([(.053, -.031), (.060, -.031), (.060, .031), (.053, .031), (.053, -.031)], X('#a87f50'), 26); sheet(lambda u, v: (.108 + .002, (v - .5)*.052, -.09*u), 2, 1, X('#e6c48e'), m=2)
def roll_(l, r, c, inn, rib, n=18): # a rolled canvas along x
    with at(rz=PI/2): lathe([(r*.35, l/2 - .01), (r*.55, l/2 - .004), (r*.6, l/2), (r*.97, l/2), (r, l/2 - .01), (r, -l/2 + .01), (r*.97, -l/2), (r*.6, -l/2), (r*.55, -l/2 + .004), (r*.35, -l/2 + .01)][::-1], split(lambda x, y, z: inn if math.hypot(x, z) < r*.58 else lerp(c, inn, .35) if math.hypot(x, z) < r*.98 else c), n); [lathe([(r*.35, s*(l/2 - .01)), (0, s*(l/2 - .05))][::s], lerp(inn, BLACK, .5), n) for s in (-1, 1)]
    if rib: [ring(x, 0, 0, r + .004, max(.006, r*.06), rib, 'x', n, 5, m=6) for x in (-l*.27, l*.27)]
    a = .5; sheet(lambda u, v: ((v - .5)*(l - .01), math.cos(a - u*.9)*(r + .003 + .03*r*8*u*u*.35), math.sin(a - u*.9)*(r + .003 + .012*u)), 4, 1, c) if r > .1 else None
@thing
def canvas(): roll_(.46, .050, X('#f3ead6'), X('#ddcba8'), BLUE)
@thing
def fake(): roll_(.46, .054, X('#f3ead6'), PINK, RED); [ball(x, .054, .01, .012, c, ry=.004, n=7, k=3) for x, c in ((-.05, RED), (0, BLUE), (.05, YEL))]
@thing
def roll(): roll_(1.5, .16, X('#f4ecda'), X('#c98f3f'), X('#b03434'), 22)
@thing
def key(): ring(0, .055, 0, .042, .012, GOLD, 'z', 18, 7, m=3); cy((0, .015, 0), (0, -.115, 0), .012, GOLD, n=9, m=3); [rb(.006, .045, y, y + .020, -.008, .008, GOLD, .004, m=3) for y in (-.11, -.078)]; ring(0, .0, 0, .016, .006, GOLD, 'y', 10, 5, m=3); rb(-.055, -.018, -.05, .01, .012, .020, RED, .006, m=2)
@thing
def card(): rb(-.075, .075, -.05, .05, -.005, .005, (.97, .97, .98), .005, m=2); bb(-.074, .074, .022, .044, .0045, .006, BLUE, .001); bb(-.062, -.022, -.038, .012, .0045, .006, X('#8fd0ef'), .001); ball(-.042, -.004, .006, .010, X('#c98a5f'), rz=.002, n=8, k=4); bb(-.054, -.030, -.036, -.018, .0055, .007, NAVY, .001); [bb(-.010, .060 - .015*i, -.002 - .014*i, .004 - .014*i, .0045, .006, (.5, .55, .62), .0005) for i in range(3)]; tube([(0, .05, 0), (-.03, .12, 0), (0, .17, 0), (.03, .12, 0), (0, .05, 0)], .005, RED, 5, m=6)
@thing
def note(): sheet(lambda u, v: ((u - .5)*.15, (v - .5)*.15, .022*(1 - v)**2 + .004*math.sin(u*6)), 4, 5, X('#ffe066')); [bb(-.05 + .036*i, -.028 + .036*i, -.03, .035, .004, .012, X('#3a3a4a'), .001) for i in range(3)] if 0 else [ring(-.036 + .036*i, .0, .009, .012, .0026, X('#33405e'), 'z', 9, 4) for i in range(3)]
@thing
def van(): # its open back looks to +z. 2.2 wide, 5 long, 2.6 high
    K, K2 = X('#23263a'), X('#353a55'); arch = lambda z: [(z + .47*math.cos(a), .40 + .47*math.sin(a)) for a in np.linspace(PI, 0, 9)]
    side_ = [(-2.42, .34)] + arch(-1.62) + arch(1.42) + [(2.48, .34), (2.48, 2.48), (2.38, 2.56), (-.95, 2.56), (-1.20, 2.50), (-1.95, 1.52), (-2.40, 1.36), (-2.48, 1.15), (-2.48, .50)]
    for s in (-1, 1):
        with at(s*1.04, 0, 0, -PI/2): cutout(side_, -.04 if s < 0 else -.04, .04, K, .025, m=2) # x -> z
        with at(s*1.075, 0, 0, s*PI/2): pic('van', -.62, 1.38, .72, 1.295, .012) if s < 0 else pic('van', -1.38, .62, .72, 1.295, .012)
        cutz = [(-1.86, 1.52), (-1.22, 2.36), (-.72, 2.36), (-.72, 1.52)]
        with at(s*1.082, 0, 0, -PI/2): cutout(cutz, -.006, .006, (.42, .62, .76), .003, m=2)
        rb(s*1.07, s*1.20, 1.40, 1.68, -1.78, -1.66, K2, .03, m=2); bb(s*1.06, s*1.10, .34, .44, -1.10, .92, X('#8f98a3'), .012, m=3); rb(s*1.07, s*1.10, 1.30, 1.36, -.62, -.44, STEEL, .008, m=3)
        for z in (-1.62, 1.42): cy((s*.86, .40, z), (s*1.09, .40, z), .39, BLACK, n=22, e=.04); cy((s*1.07, .40, z), (s*1.105, .40, z), .22, STEEL, n=18, e=.02, m=3); [ball(s*1.105, .40 + .12*math.sin(i*1.2566), z + .12*math.cos(i*1.2566), .022, X('#7b8591'), n=6, k=4, m=3) for i in range(5)]
        with at(s*1.06, 0, 2.47, 0): # the doors stand open
            with at(a=s*-.12 + (0 if s > 0 else 0)): rb(0, s*1.0, .42, 2.44, -.02, .05, K, .02, m=2); rb(s*.18, s*.82, 1.55, 2.25, .046, .056, (.42, .62, .76), .02, m=2); bb(s*.10, s*.90, .52, 1.35, .046, .056, K2, .006, m=2)
        ball(s*.78, 1.0, -2.47, .13, X('#fff3cf'), rz=.05, n=14, k=8, m=2, g=90); ball(s*.78, .72, -2.48, .055, ORANGE, rz=.03, n=9, k=6, m=2, g=40); rb(s*.92, s*1.06, .62, .98, 2.46, 2.52, RED, .02, m=2, g=50)
    def strip(a, b, c, x0=-1.03, x1=1.03, m=2): (z0, y0), (z1, y1) = a, b; n = V(0, abs(z1 - z0), 0) + V(0, 0, (y1 - y0)*(-1 if z0 > z1 else 1)) ; n = np.cross(V(1, 0, 0), V(0, y1 - y0, z1 - z0)); n = n/np.linalg.norm(n); n = n*(1 if n @ (V(0, (y0 + y1)/2, (z0 + z1)/2) - V(0, 1.2, 0)) > 0 else -1); P = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z1), (x0, y1, z1)]; add(P, [n]*4, [(0, 1, 2), (0, 2, 3)], c, m=m); add([V(*p) - n*.05 for p in P], [-n]*4, [(0, 1, 2), (0, 2, 3)], lerp(c, BLACK, .2), m=m)
    q = side_[-9:]; q = [(2.48, 2.48), (2.38, 2.56), (-.95, 2.56), (-1.20, 2.50), (-1.95, 1.52), (-2.40, 1.36), (-2.48, 1.15), (-2.48, .50), (-2.42, .34)]; [strip(q[i], q[i + 1], K) for i in range(len(q) - 1)]; strip((-1.25, 2.44), (-1.90, 1.58), (.42, .62, .76), -.92, .92); 
    with at(0, 0, 0): a = V(0, .012*.8, -.012); add([V(-.92, 2.44, -1.262) + a, V(.92, 2.44, -1.262) + a, V(.92, 1.58, -1.915) + a, V(-.92, 1.58, -1.915) + a], [V(0, .6, -.8)]*4, [(0, 1, 2), (0, 2, 3)], (.50, .72, .86), m=2)
    bb(-1.0, 1.0, .40, .47, -.55, 2.46, WOODL, .01, m=1); [bb(-1.0 + i*.25 - .006, -1.0 + i*.25 + .006, .468, .474, -.55, 2.46, WOODD, .001) for i in range(1, 8)]; bb(-1.0, 1.0, .40, 2.5, -.60, -.55, X('#454b66'), .01); [bb(s*.985, s*1.0, .47, 2.48, -.55, 2.44, X('#6a7192'), .004) for s in (-1, 1)]; [bb(s*.93, s*.985, a, a + .09, -.5, 2.4, WOOD, .01, m=1) for s in (-1, 1) for a in (1.0, 1.65)]
    rb(-1.06, 1.06, .30, .50, 2.44, 2.62, X('#5c6470'), .03, m=3); rb(-1.10, 1.10, .28, .56, -2.60, -2.44, X('#5c6470'), .04, m=3); rb(-.55, .55, .62, .92, -2.52, -2.46, BLACK, .02, m=2); [bb(-.50, .50, .67 + i*.07, .69 + i*.07, -2.53, -2.515, STEEL, .002, m=3) for i in range(4)]
    with at(.62, .47, .1, .1): rb(-.28, .28, 0, .62, -.35, .35, X('#c8965a'), .02); bb(-.05, .05, 0, .625, -.352, .352, CREAM, .002)
    with at(-.60, .47, .0, -.1): rb(-.30, .30, 0, .24, -.45, .40, X('#7d53ba'), .10, 1, .02, m=6); rb(-.27, .27, .22, .42, -.40, .34, X('#5c8df0'), .09, 1, .02, m=6)
    with at(0, 0, 2.625): pic('numplate', -.26, .26, .345, .465, .0)
    pic('numplate', -.26, .26, .345, .465, .0) if 0 else None
    ball(0, 2.40, 1.2, .10, X('#fff0c8'), ry=.03, n=12, k=5, g=170)
# ================================================================ make them
def parse(name): k, *a = name.split(':'); return M[k], [float(x) for x in a[0].split('x')] if a else []
def make(name):
    f, a = parse(name); src = inspect.getsource(f) + open(H + '/kit.py').read() + open(H + '/clay.py').read() + name + ''.join(inspect.getsource(globals()[w]) for w in sorted(set(__import__('re').findall(r'\b([a-z_]+)\(', inspect.getsource(f)))) if inspect.isfunction(globals().get(w)) and globals()[w].__module__ == __name__); h = hashlib.md5(src.encode()).hexdigest(); to = OUT + 'things/' + name + '.npz'
    if os.path.exists(to) and str(np.load(to)['h']) == h: return name, None
    CUR.clear(); np.random.seed(1); f(*a); P, N, C, m, g, t, T, uv, big = model(); np.savez(to, big=min(big, len(T)), P=P, N=N, C=np.clip(C, 0, 1), m=m, g=g, t=t, T=T, uv=uv, h=h); return name, (len(P), len(T))
def fmt(*a): return 'x'.join(f'{float(x):g}' for x in a)
MOVES = ['leaf', 'leafwood', 'leafbar', 'stallleaf', 'slide', 'gate', 'cellgate', 'mobile', 'camera', 'paint', 'knife', 'tape', 'canvas', 'fake', 'roll', 'key', 'card', 'note', 'van'] + [k + 'm' for k in ('desk', 'cabinet', 'chest', 'till', 'locker', 'crate', 'cupboard', 'safe')]
if __name__ == '__main__':
    from multiprocessing import Pool; os.makedirs(OUT + 'things', exist_ok=True); import place; want = sys.argv[1:] or sorted({s[0] for s in place.scene()}) + MOVES
    with Pool(4) as p:
        for n, r in p.imap_unordered(make, want):
            if r: print(n, *r, flush=True)
