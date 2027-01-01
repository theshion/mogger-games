"""Things of the flats and of the entrance, one function for each, with the name it has in public/js/quiet/kinds.js. In the middle, on y = 0, the front looks to +z. name__tint: another shape for one of its colours."""
from shape import *
from props1 import edges
from props2 import cushion
KIT = {}
def kind(f): KIT[f.__name__.strip('_')] = f; return f
DK, GREY, CRM, GRAN, INK = (.20, .20, .21), (.46, .47, .48), (.90, .86, .76), (.17, .17, .19), (.07, .07, .08)
MIRROR = (.52, .58, .62)
def mirror(x, y, z, w, h):
    with shiny(2): bx(x, y, z, w, h, .004, 'plain', MIRROR, faces='+z')
def front(x, y, z, w, h, lay='grain', t=O_, pull='bar', d=.018, side=0, up=False): # a door or a drawer, its back at z
    bx(x, y, z + d/2, w - .007, h - .007, d, lay, t, .004, under=True, rot=1 if up else 0)
    with size(.06):
        if pull == 'bar': (bx(x + side*(w/2 - .045), y + h*.5 - .07, z + d + .008, .014, .14, .014, 'metal', STEEL, .004, under=True) if side else bx(x, y + h*.5, z + d + .008, min(.16, w*.4), .013, .014, 'metal', STEEL, .004, under=True))
        elif pull == 'knob': knob(x + side*(w/2 - .05), y + h*.52, z + d, .015, .022, 'metal', BRASS, 8)
def shoes_(x, y, z, t, a=0., k=1.): # a pair
    with at(x, y, z, a):
        for s in (-1, 1): round_(s*.055*k, 0, .035*k, .08*k, .045*k, .17*k, .02*k, 1, 'leather', t, False, 0, 0, 0); round_(s*.055*k, .0, -.075*k, .076*k, .075*k, .09*k, .02*k, 1, 'leather', shade(t, .85), False, 0, 0, 0)
def cup(x, y, z, t=WHITE, r=.036, h=.08): turn([(r*.72, y), (r, y + h)], 'plain', t, 10, x, z, cap=False); disc(x, y + h*.8, z, r*.94, 'plain', (.36, .20, .11), 10)
def steel_glass(x, y, z, h=.11): lathe(x, z, [(.026, y), (.034, y + h), (.0355, y + h)], 'metal', (.78, .80, .82), 10); disc(x, y + h*.35, z, .029, 'metal', (.5, .52, .54), 10)
def bookrow(x0, x1, y, z, h, d, seed, lean=True): # books side by side
    r = np.random.default_rng(seed); x = x0
    while x < x1 - .02:
        w = min(.018 + r.random()*.034, x1 - x); H = h*(.72 + .28*r.random()); c = [(.52, .15, .17), (.13, .30, .38), (.24, .18, .36), (.32, .30, .15), (.80, .74, .60), (.10, .16, .26), (.62, .36, .16), (.18, .36, .24)][r.integers(8)]
        if r.random() > .07: bx(x + w/2, y, z + (r.random() - .5)*.02, w - .002, H, d*(.86 + .14*r.random()), 'leather', c); bx(x + w/2, y + H*.72, z + d/2 + .004, w*.7, H*.1, .002, 'plain', (.90, .82, .60), faces='+z') if w > .03 else None
        x += w
# ---------------------------------------------------------------- bedrooms
@kind
def almirah(): # the steel cupboard every family has
    bx(0, .08, -.012, .94, 1.87, .48, 'metal', O_, .014); [bx(x, 0, z, .05, .09, .05, 'metal', DK) for x in (-.43, .43) for z in (-.21, .19)]; bx(0, .09, .229, .90, 1.84, .004, 'plain', (.06, .06, .07), faces='+z')
    for s in (-1, 1):
        bx(s*.2265, .10, .240, .446, 1.82, .020, 'metal', O_, .007, under=True); bx(s*.2265, .18, .2505, .35, .30, .006, 'metal', shade(O_, .96), .003, under=True)
        with size(.1): [bx(s*.2265, 1.70 + i*.035, .2512, .20, .010, .002, 'plain', (.05, .05, .06), faces='+z') for i in range(5)]
    bx(-.2265, .60, .2515, .30, .96, .010, 'metal', shade(STEEL, .9), .004, under=True); mirror(-.2265, .615, .2585, .27, .93)
    bx(.040, .98, .256, .052, .20, .012, 'metal', STEEL, .005, under=True); pipe([(.040, 1.10, .262), (.040, 1.10, .285), (.040, 1.01, .292)], .011, 'metal', STEEL, 6); knob(.040, 1.035, .262, .012, .008, 'metal', BRASS, 8); bx(0, 1.951, -.012, .955, .012, .495, 'metal', O_, .004)
@kind
def bed(): # its head stands at the wall: -z
    wd = O_; bx(0, 0, -.995, 1.62, .98, .05, 'grain', wd, .016, 2); [bx(x, .36, -.963, .46, .52, .020, 'grain', shade(wd, .88), .010, under=True) for x in (-.51, 0, .51)]; bx(0, .22, .995, 1.62, .34, .045, 'grain', wd, .012, under=True); [bx(s*.79, .24, 0, .035, .20, 1.96, 'grain', wd, .008, under=True) for s in (-1, 1)]; [bx(sx*.77, 0, z, .075, .42, .075, 'grain', shade(wd, .8), .008) for sx in (-1, 1) for z in (.975,)]; bx(0, .30, 0, 1.52, .03, 1.94, 'ply', (.8, .7, .55), faces='-y+y')
    round_(0, .33, .01, 1.54, .20, 1.93, .05, 2, 'quilt', (.95, .93, .88), True, 1, 0, .02); round_(0, .505, .14, 1.60, .045, 1.64, .020, 2, 'print1', (.90, .80, .80, ), True, 0, 0, .025)
    for s in (-1, 1): bx(s*.803, .30, .16, .012, .23, 1.56, 'print1', (.88, .78, .78), faces='+x-x')
    for s in (-1, 1): cushion(s*.38, .53, -.74, .62, .13, .38, (.93, .90, .84), r=.055, puff=.05)
    with at(.08, .552, .55, .06): round_(0, 0, 0, 1.44, .10, .52, .045, 2, 'fabric', (.30, .42, .52), False, 0, 0, .03); round_(0, .07, .10, 1.42, .06, .26, .028, 2, 'fabric', (.34, .47, .58), False, 0, 0, .01)
@kind
def charpai():
    wd = O_; hx, hz = .42, .93
    for sx in (-1, 1):
        for sz in (-1, 1): turn([(.026, 0), (.034, .02), (.024, .07), (.036, .13), (.026, .19), (.040, .27), (.040, .41), (.030, .44), (.036, .48), (.020, .50)], 'grain', wd, 10, sx*hx, sz*hz)
    [pipe([(s*hx, .36, -hz), (s*hx, .36, hz)], .027, 'grain', wd, 8, cap=False) for s in (-1, 1)]; [pipe([(-hx, .36, s*hz), (hx, .36, s*hz)], .027, 'grain', wd, 8, cap=False) for s in (-1, 1)]; round_(0, .345, -.10, .80, .034, 1.66, .012, 1, 'weave', (.94, .86, .70), True, 0, 0, -.015); [pipe([(-.38 + i*.085, .36, hz - .02), (-.36 + i*.082, .355, .72)], .006, 'plain', (.86, .78, .60), 4, cap=False) for i in range(10)]
    cushion(0, .385, -.72, .52, .10, .30, (.74, .30, .28), r=.045, puff=.04); round_(.02, .385, .36, .74, .09, .50, .04, 2, 'print3', (.50, .62, .74), False, 0, 0, .03)
@kind
def bunk():
    t = O_; X, Z = .44, .98
    for sx in (-1, 1):
        for sz in (-1, 1): bx(sx*X, 0, sz*Z, .05, 1.78, .05, 'metal', t, .008)
    for y in (.34, 1.22):
        [bx(s*X, y, 0, .035, .07, 1.92, 'metal', t, .006, under=True) for s in (-1, 1)]; [bx(0, y, s*Z, .84, .07, .035, 'metal', t, .006, under=True) for s in (-1, 1)]; bx(0, y + .03, 0, .84, .012, 1.92, 'metal', GREY, under=True); round_(0, y + .055, .0, .84, .11, 1.88, .035, 2, 'quilt', (.92, .92, .90), True, 1, 0, .01); cushion(0, y + .165, -.74, .56, .09, .32, (.86, .86, .84), r=.04, puff=.035)
    round_(.0, .505, .42, .80, .06, .80, .03, 2, 'fabric', (.44, .30, .34), False, 0, 0, .03); round_(.05, 1.385, .30, .78, .05, 1.0, .025, 2, 'print3', (.56, .66, .50), False, 0, 0, .02); [bx(s*X, 1.50, .15, .03, .03, 1.30, 'metal', t, .006, under=True) for s in (-1, 1)]; [bx(0, y, sz*Z, .84, .03, .03, 'metal', t, .006, under=True) for y in (.90, 1.70) for sz in (-1, 1)]; [bx(X + .012, .10 + i*.29, .76, .022, .026, .34, 'metal', t, .005, under=True) for i in range(5)]; bx(X + .012, .06, .60, .024, 1.52, .024, 'metal', t, .004)
@kind
def bedside(): # an old alarm clock lives on it
    bx(0, .07, -.01, .50, .46, .40, 'grain', O_, .010, under=True); legs(.47, .38, .08, .018, t=shade(O_, .7)); bx(0, .525, 0, .52, .025, .43, 'grain', O_, .010, under=True); [front(0, .09 + i*.215, .188, .46, .21, t=shade(O_, 1.05), pull='knob') for i in range(2)]; cy(.12, .55, -.02, .008, .03, 'metal', BRASS, 6)
    with at(-.10, .55, .02, .35): knob(0, .060, -.02, .055, .04, 'metal', (.74, .18, .15), 16); knob(0, .060, .02, .046, .003, 'plain', (.95, .93, .84), 16, g=60); bar((0, .060, .024), (0, .094, .024), .005, 'plain', INK); bar((0, .060, .024), (.022, .050, .024), .005, 'plain', INK); [ball(s*.030, .122, 0, .021, lay='metal', t=BRASS, n=8, m=5) for s in (-1, 1)]; [pipe([(s*.02, .02, 0), (s*.04, 0, 0)], .006, 'metal', BRASS, 5) for s in (-1, 1)]
    steel_glass(.14, .55, .08, .09)
@kind
def dresser():
    t = O_; bx(0, .72, 0, 1.10, .03, .46, 'grain', t, .010, under=True); [bx(s*.40, .06, -.01, .28, .66, .42, 'grain', shade(t, .9), .006, under=True) for s in (-1, 1)]; [front(s*.40, .08 + i*.21, .20, .27, .205, t=t, pull='knob') for s in (-1, 1) for i in range(3)]; front(0, .58, .18, .50, .13, t=t, pull='knob'); [bx(sx*.40 + sz*.0, 0, sz*.17, .24, .07, .04, 'grain', shade(t, .6)) for sx in (-1, 1) for sz in (-1, 1)]
    bx(0, .75, -.20, .84, .87, .035, 'grain', t, .014, 2); mirror(0, .80, -.1805, .72, .76); r = np.random.default_rng(41)
    with size(.1): [cy(-.42 + i*.075, .75, -.06 + .06*(i % 2), .018 + .008*r.random(), .07 + .07*r.random(), 'plain', [(.86, .30, .44), (.30, .56, .60), (.92, .84, .60), (.56, .30, .56)][i % 4], 8, .008) for i in range(5)]; bx(.34, .75, .06, .20, .035, .05, 'plain', (.20, .18, .18), .01)
@kind
def drawers():
    bx(0, .06, -.012, .90, .87, .42, 'grain', shade(O_, .92), .008, under=True); bx(0, 0, -.01, .84, .07, .38, 'grain', shade(O_, .6)); bx(0, .93, 0, .92, .03, .47, 'grain', O_, .010, under=True); [front(0, .075 + i*.213, .198, .88, .208, t=O_, pull='') for i in range(4)]
    with size(.07): [knob(s*.25, .175 + i*.213, .214, .017, .024, 'metal', BRASS, 8) for s in (-1, 1) for i in range(4)]
# ---------------------------------------------------------------- the living room
@kind
def tvunit(): # the television shows the test card of a station that closed years ago
    t = O_; bx(0, .07, 0, 1.50, .40, .44, 'grain', shade(t, .9), .008, under=True); bx(0, 0, 0, 1.40, .08, .36, 'grain', shade(t, .55)); bx(0, .465, 0, 1.52, .03, .46, 'grain', t, .010, under=True); [front(s*.50, .085, .212, .46, .37, t=t, side=-s) for s in (-1, 1)]; bx(0, .09, .215, .50, .36, .01, 'plain', (.05, .05, .05), faces='+z'); bx(0, .27, .10, .50, .016, .24, 'grain', t, under=True); bx(0, .287, .12, .34, .05, .20, 'plain', (.12, .12, .13), .006); bx(.10, .30, .2215, .05, .018, .001, 'plain', (.3, 1., .5), faces='+z', g=200)
    bx(0, .495, -.06, .34, .02, .20, 'plain', INK, .006); bx(0, .51, -.07, .09, .08, .04, 'plain', INK); bx(0, .57, -.06, 1.06, .625, .045, 'plain', INK, .010, under=True); pict('tvs', -.505, .505, .595, 1.17, -.0365, 150)
    with size(.1): bx(-.60, .495, .02, .13, .20, .16, 'plain', (.16, .16, .17), .012); knob(-.60, .575, .10, .045, .008, 'plain', (.28, .28, .30), 12); bx(.58, .495, .10, .05, .02, .16, 'plain', INK, .006)
@kind
def ctable():
    bx(0, .385, 0, 1.05, .035, .60, 'grain', O_, .012, 2, under=True); legs(.98, .53, .385, .024, t=shade(O_, .85)); bx(0, .14, 0, .88, .018, .44, 'grain', shade(O_, .9), under=True)
    with at(-.20, .421, .02, .3): bx(0, 0, 0, .30, .008, .40, 'plain', (.80, .78, .70)); art4('news', [(-.15, .0086, .20), (.15, .0086, .20), (.15, .0086, -.20), (-.15, .0086, -.20)], 0)
    cup(.26, .42, .10); cup(.36, .42, -.06, (.30, .46, .50)); turn([(.06, .42), (.085, .43), (.09, .445)], 'plain', (.82, .74, .60), 12, .10, -.14); [ball(.10 + .03*math.cos(a), .455, -.14 + .03*math.sin(a), .024, lay='plain', t=(.66, .44, .22), n=6, m=4) for a in (0, 2.1, 4.2)]
@kind
def dining():
    bx(0, .725, 0, 1.50, .035, .90, 'grain', O_, .012, 2, under=True); [bx(0, .645, s*.37, 1.26, .08, .03, 'grain', shade(O_, .85), under=True) for s in (-1, 1)]; [bx(s*.63, .645, 0, .03, .08, .74, 'grain', shade(O_, .85), under=True) for s in (-1, 1)]; legs(1.38, .78, .725, .035, t=shade(O_, .9)); bx(0, .7605, 0, .34, .004, .90, 'print3', (.78, .36, .32), faces='+y+x-x+z-z')
    turn([(.07, .765), (.13, .80), (.15, .835), (.146, .838), (.10, .79)], 'metal', (.78, .80, .82), 16, cap=False); [ball(x, .825 + y, z, .042, lay='plain', t=c, n=9, m=6) for x, y, z, c in ((-.05, 0, .03, (.90, .48, .14)), (.05, 0, .03, (.88, .72, .20)), (0, 0, -.06, (.70, .16, .12)), (0, .05, 0, (.92, .52, .16)))]
    for x, z in ((-.50, .24), (.50, .24), (-.50, -.24), (.50, -.24)): turn([(.08, .762), (.125, .768), (.135, .778)], 'metal', (.80, .82, .84), 16, x, z, cap=False); disc(x, .7665, z, .12, 'metal', (.74, .76, .78), 16); steel_glass(x + .20*(1 if x < 0 else -1), .762, z)
@kind
def plastic(): # the chair of every function, every balcony
    t = O_; th = .018
    for sx in (-1, 1):
        for sz in (-1, 1): a = (sx*.25, 0, sz*.25 - .01); b = (sx*.205, .42, sz*.19); frus(a[0] - .028, a[0] + .028, a[2] - .022, a[2] + .022, 0, b[0] - .034, b[0] + .034, b[2] - .03, b[2] + .03, .43, 'plain', t, faces='+x-x+z-z')
    round_(0, .405, .01, .47, .035, .44, .016, 2, 'plain', t, True, 0, 0, -.012); [pipe(bend((s*.225, .42, .17), (s*.27, .68, .20), (s*.262, .645, .02), 6) + [(s*.245, .64, -.19)], .022, 'plain', t, 6, flat_=1.5) for s in (-1, 1)]
    with at(0, .42, -.195, tilt=-.20): [bx(s*.205, 0, 0, .05, .44, th, 'plain', t, .008, under=True) for s in (-1, 1)]; bx(0, .33, 0, .45, .11, th, 'plain', t, .008, under=True); bx(0, 0, 0, .40, .045, th, 'plain', t, .006, under=True); [bx((i - 1.5)*.088, .03, 0, .050, .32, th*.8, 'plain', t, .005) for i in range(4)]
@kind
def frame(): # the family, as it was
    bx(0, 0, 0, .62, .46, .036, 'grain', O_, .010, under=True); bx(0, .035, .0185, .55, .39, .002, 'plain', (.93, .91, .85), faces='+z'); pict('family', -.235, .235, .065, .395, .0205, 0)
@kind
def frame__dark(): # grandfather sees everything
    bx(0, 0, 0, .44, .54, .036, 'grain', O_, .010, under=True); pict('elder', -.195, .195, .025, .515, .0205, 0); pipe(bend((-.20, .53, .03), (0, -.10, .06), (.20, .53, .03), 12), .017, 'plain', (.94, .60, .14), 6)
@kind
def wclock(): knob(0, .18, -.03, .18, .052, 'plain', (.10, .10, .11), 24); knob(0, .18, .02, .166, .003, 'plain', (.95, .94, .88), 24); pict('clock', -.168, .168, .012, .348, .0240, 30)
@kind
def books():
    t = O_; [bx(s*.465, 0, 0, .03, 1.90, .32, 'grain', t, .004) for s in (-1, 1)]; bx(0, 0, -.15, .90, 1.90, .012, 'grain', shade(t, .7), faces='+z-z'); [bx(0, y, 0, .90, .026, .30, 'grain', t, under=True) for y in (.05, .42, .79, 1.16, 1.53, 1.874)]
    with size(.16): [bookrow(-.44, .44 - .1*(i % 3), .076 + i*.37, .01, .30, .20, 50 + i) for i in range(5)]
@kind
def curtain(): # two sided cloth that hangs in folds
    pipe([(-.84, 2.44, 0), (.84, 2.44, 0)], .014, 'metal', BRASS, 8); [ball(s*.84, 2.44, 0, .028, lay='metal', t=BRASS, n=8, m=5) for s in (-1, 1)]; n = 34; q = lambda i, k: (-.80 + 1.6*i/n + .012*math.sin(i*2.1), (.055 + .035*k)*math.sin(i*1.42 + .5*math.sin(i*.5)) + .012*k*math.sin(i*.7)); Y = [2.43, 1.7, .9, .03]
    with twice():
        for i in range(n):
            for j in range(3):
                a, b = q(i, j/3), q(i + 1, j/3); c, d = q(i, (j + 1)/3), q(i + 1, (j + 1)/3); s = lambda m: .74 + .26*math.cos((m*1.42 + .5*math.sin(m*.5)) - 1.2)
                quad([(c[0], Y[j + 1], c[1]), (d[0], Y[j + 1], d[1]), (b[0], Y[j], b[1]), (a[0], Y[j], a[1])], [(c[0]*1.6, Y[j + 1]*1.2), (d[0]*1.6, Y[j + 1]*1.2), (b[0]*1.6, Y[j]*1.2), (a[0]*1.6, Y[j]*1.2)], [(0, 0), (.06, 0), (.06, .8), (0, .8)], chart(.06, .8, 6., .5), [(s(i),)*3 + (1.,), (s(i + 1),)*3 + (1.,), (s(i + 1),)*3 + (1.,), (s(i),)*3 + (1.,)], L['fabric'], 0)
@kind
def shoes():
    t = O_; [bx(s*.435, 0, 0, .03, 1.0, .33, 'grain', t, .004) for s in (-1, 1)]; [bx(0, y, 0, .85, .024, .32, 'grain', t, under=True) for y in (.05, .36, .67, .976)]; bx(0, 0, -.155, .86, 1.0, .01, 'grain', shade(t, .7), faces='+z-z'); r = np.random.default_rng(43)
    with size(.14): [shoes_(-.29 + i*.29 + (r.random() - .5)*.05, .075 + j*.31, .02, [(.16, .12, .10), (.62, .18, .16), (.20, .30, .46), (.80, .78, .74), (.38, .24, .14), (.10, .10, .11)][r.integers(6)], (r.random() - .5)*.3, 1.05) for j in range(3) for i in range(3) if r.random() > .18]; shoes_(.20, 1.0, .02, (.70, .34, .20), .3); cy(-.24, 1.0, -.02, .06, .16, 'plain', (.50, .30, .22), 12, .01)
# ---------------------------------------------------------------- the kitchen
def base(top=True): # a run of cupboards under a stone top
    bx(0, .09, -.02, 1.20, .78, .56, 'plain', shade(O_, .8), under=True); bx(0, 0, -.05, 1.16, .10, .48, 'plain', DK); [front(s*.30, .10, .262, .59, .755, 'plain', O_, side=-s) for s in (-1, 1)]
    if top:
        with shiny(1): bx(0, .875, 0, 1.22, .035, .62, 'marble', GRAN, .006, under=True)
    bx(0, .91, -.30, 1.22, .01, .02, 'marble', GRAN)
@kind
def counter():
    base()
    with size(.16): [turn([(.055, .91), (.065, .915), (.065, .99 + i*.02), (.058, 1.0 + i*.02)], 'metal', (.78, .80, .82), 12, -.44 + i*.15, -.16) for i in range(3)]; bx(.30, .91, -.02, .34, .022, .24, 'wood', (.80, .62, .44), .006); [ball(.24 + i*.07, .955, .0 + .03*(i % 2), .032, lay='plain', t=(.74, .26, .40), n=8, m=5) for i in range(3)]; bx(-.08, .91, .10, .16, .012, .03, 'metal', STEEL); [turn([(.035, .91), (.04, .915), (.04, 1.03), (.030, 1.05), (.030, 1.07)], 'plain', c, 10, .10 + i*.09, -.20) for i, c in enumerate(((.72, .22, .12), (.86, .62, .16), (.40, .26, .14)))]
@kind
def stovec():
    base(); bx(-.02, .915, -.02, .68, .055, .38, 'metal', (.72, .74, .76), .010); [(lathe(x, -.03, [(.10, .972), (.11, .985), (.09, .985)], 'metal', INK, 14), cy(x, .972, -.03, .035, .012, 'metal', BRASS, 10), [bar((x - .11*math.cos(a), .995, -.03 - .11*math.sin(a)), (x + .11*math.cos(a), .995, -.03 + .11*math.sin(a)), .008, 'metal', INK) for a in (.78, 2.35)]) for x in (-.19, .15)]; [knob(x, .942, .17, .020, .022, 'plain', INK, 10) for x in (-.19, .15)]
    turn([(.085, 1.0), (.105, 1.02), (.115, 1.07), (.095, 1.11), (.05, 1.125)], 'metal', (.60, .62, .64), 16, -.19, -.03); ball(-.19, 1.135, -.03, .012, lay='plain', t=INK, n=6, m=4); pipe([(-.10, 1.05, -.03), (-.04, 1.08, -.03), (-.02, 1.115, -.03)], .014, 'metal', (.60, .62, .64), 7); pipe(bend((-.28, 1.06, -.03), (-.19, 1.26, -.03), (-.10, 1.06, -.03), 8), .007, 'plain', INK, 5); pipe([(.34, .93, -.15), (.46, .90, -.28)], .012, 'plain', (.90, .50, .14), 6)
@kind
def sink():
    base(False)
    with shiny(1): [bx(x, .875, z, w, .035, d, 'marble', GRAN, .004, under=True) for x, z, w, d in ((-.50, 0, .22, .62), (.42, 0, .38, .62), (-.08, .26, .62, .10), (-.08, -.235, .62, .15))]
    st = (.74, .76, .78); [bx(x, .70, z, w, .205, d, 'metal', st) for x, z, w, d in ((-.385, .02, .01, .38), (.225, .02, .01, .38), (-.08, .205, .62, .01), (-.08, -.165, .62, .01))]; bx(-.08, .70, .02, .61, .008, .37, 'metal', shade(st, .8)); cy(-.08, .708, .02, .03, .004, 'metal', DK, 10); pipe([(-.08, .91, -.24), (-.08, 1.10, -.24)] + bend((-.08, 1.10, -.24), (-.08, 1.20, -.16), (-.08, 1.08, -.07), 7), .012, 'metal', STEEL, 7); [cy(-.08 + s*.10, .91, -.24, .018, .04, 'metal', STEEL, 8, .005) for s in (-1, 1)]; [turn([(.06, .712 + i*.02), (.10, .722 + i*.02), (.105, .735 + i*.02)], 'metal', (.82, .84, .86), 14, -.18, .06, cap=False) for i in range(3)]; bx(.42, .91, -.02, .32, .012, .40, 'metal', st); [bx(.32 + i*.05, .922, -.02, .008, .16, .18, 'metal', (.84, .86, .88)) for i in range(4)]
@kind
def uppers():
    bx(0, 0, -.01, 1.20, .62, .31, 'plain', shade(O_, .8), under=True); [front(-.40 + i*.40, .004, .146, .395, .612, 'plain', O_, side=-1 if i else 1) for i in range(3)]; bx(.40, .06, .1655, .27, .50, .002, 'plain', (.24, .28, .30), faces='+z')
@kind
def aircool():
    t = O_; bx(0, .07, 0, .64, .96, .48, 'plain', t, .03, 2, under=True); [castor(x, z, .035) for x in (-.26, .26) for z in (-.18, .18)]; bx(0, .42, .2405, .54, .50, .006, 'plain', (.10, .11, .12), .002); [bx(0, .44 + i*.055, .250, .54, .012, .022, 'plain', shade(t, .92), under=True) for i in range(9)]; [bx(x, .42, .250, .014, .50, .016, 'plain', shade(t, .92)) for x in (-.18, 0, .18)]; bx(0, .95, .242, .50, .05, .006, 'plain', shade(t, .7), .002); [knob(-.16 + i*.16, .975, .244, .020, .018, 'plain', WHITE, 10) for i in range(3)]; bx(0, .10, .2415, .46, .20, .004, 'plain', shade(t, .8), .002); [[bx(s*.3215, .40 + i*.05, 0, .004, .016, .38, 'plain', shade(t, .6), faces='+x-x') for i in range(10)] for s in (-1, 1)]; bx(0, .18, .2445, .03, .11, .002, 'plain', (.30, .55, .70), faces='+z')
# ---------------------------------------------------------------- the hall, the office of the guard, the corridors
@kind
def letters():
    t = O_; bx(0, 0, 0, 1.50, 1.50, .22, 'metal', shade(t, .7), .008, under=True)
    for i in range(5):
        for j in range(5):
            x, y = -.58 + i*.29, .04 + j*.288; bx(x, y, .111, .272, .262, .014, 'metal', shade(t, 1.02 - .1*((i*7 + j*3) % 5 == 0)), .005, under=True)
            with size(.07): bx(x, y + .19, .1185, .17, .014, .002, 'plain', INK, faces='+z'); pict('flats', x - .075, x + .075, y + .10, y + .147, .1190, 0); knob(x + .10, y + .05, .117, .009, .008, 'metal', BRASS, 6)
    bx(.29, .62, .125, .11, .006, .10, 'plain', (.94, .92, .86), faces='+y-y+x-x+z')
@kind
def desk(): # the guard has left his tea
    t = O_; bx(0, .02, .32, 1.70, 1.02, .06, 'grain', t, .010); [bx(x, .14, .353, .50, .74, .012, 'grain', shade(t, .86), .006, under=True) for x in (-.55, 0, .55)]; bx(0, 1.04, .26, 1.74, .035, .24, 'grain', shade(t, .8), .010, under=True); [bx(s*.83, .02, -.02, .04, 1.02, .66, 'grain', t, .006) for s in (-1, 1)]; bx(0, .74, -.06, 1.62, .03, .62, 'grain', shade(t, .95), .006, under=True); bx(-.54, .10, -.06, .44, .64, .52, 'grain', shade(t, .85))
    with at(.35, 1.077, .25, -.15): bx(0, 0, 0, .42, .018, .15, 'plain', (.93, .90, .80), .004); bar((.05, .022, -.02), (.16, .022, .04), .006, 'plain', (.14, .22, .50))
    cup(-.10, 1.076, .27); bx(-.50, 1.076, .25, .20, .05, .16, 'plain', (.70, .14, .12), .016, 2); pipe([(-.60, 1.14, .25), (-.50, 1.155, .25), (-.40, 1.14, .25)], .022, 'plain', (.74, .15, .13), 8); [round_(x, 1.115, .25, .06, .045, .07, .015, 1, 'plain', (.74, .15, .13), True, 0, 0, 0) for x in (-.59, -.41)]
@kind
def notice():
    bx(0, 0, -.006, 1.30, .90, .03, 'grain', O_, .008, under=True); pict('papers', -.60, .60, .05, .85, .0105, 0); bx(0, .90, .012, 1.30, .03, .045, 'grain', shade(O_, .8), .006, under=True)
@kind
def grill(): # the door of a flat behind its iron gate. A string of leaves hangs above it
    bx(0, 0, -.035, 1.06, 2.12, .03, 'grain', (.30, .18, .12), under=True); [bx(s*.51, 0, 0, .045, 2.12, .09, 'grain', (.24, .15, .10), .004) for s in (-1, 1)]; bx(0, 2.07, 0, 1.06, .05, .09, 'grain', (.24, .15, .10), .004, under=True); [bx(x, y, -.018, .36, h, .012, 'grain', (.36, .22, .14), .006, under=True, rot=1) for x in (-.21, .21) for y, h in ((.12, .74), (1.0, .96))]; knob(0, 1.50, -.018, .013, .008, 'metal', BRASS, 8)
    t = O_; z = .035; [bx(s*.465, .03, z, .028, 2.03, .028, 'metal', t, .003) for s in (-1, 1)]; [bx(0, y, z, .93, .028, .028, 'metal', t, .003, under=True) for y in (.03, .70, 1.02, 2.03)]; [pipe([(-.38 + i*.095, .05, z), (-.38 + i*.095, 2.04, z)], .0065, 'metal', t, 5, cap=False) for i in range(9)]; bx(.30, .74, z + .004, .24, .27, .010, 'metal', shade(t, .9), .002, under=True); knob(.36, .90, z + .01, .012, .010, 'metal', STEEL, 8); pipe([(.25, .80, z + .012), (.25, .90, z + .030), (.25, .98, z + .012)], .008, 'metal', STEEL, 5)
    for i in range(15): x = -.45 + i*.0645; y = 2.06 - .035*math.sin(i*math.pi/7); blade((x, y, .062), (0 if i % 2 else .2), -1.35, .15, .050, .15, [(.24, .42, .16), (.30, .48, .18)][i % 2], 2, .15); (i % 2 and ball(x, y - .01, .066, .024, lay='plain', t=(.95, .56, .12), n=6, m=4))
@kind
def lift(): # out of order since anybody can remember
    st = (.66, .68, .70); [bx(s*.69, 0, 0, .12, 2.30, .12, 'metal', shade(st, .8), .006) for s in (-1, 1)]; bx(0, 2.12, 0, 1.26, .18, .12, 'metal', shade(st, .8), .006, under=True); [bx(s*.305, .0, -.02, .606, 2.12, .03, 'metal', st, .003) for s in (-1, 1)]; bx(0, 0, .004, .006, 2.12, .018, 'plain', INK); bx(0, 2.155, .061, .24, .10, .004, 'plain', (.04, .04, .05)); bx(0, 2.18, .0635, .07, .05, .001, 'plain', (.95, .20, .12), faces='+z', g=190); bx(.69, .98, .062, .07, .20, .006, 'metal', shade(st, 1.2), .002); [knob(.69, 1.03 + i*.08, .065, .014, .008, 'plain', (.9, .84, .7), 10) for i in range(2)]
    with at(0, 1.12, .010, 0): [flat([(-.60, -.05 + s*.34, 0), (-.60, .06 + s*.34, 0), (.60, .06 - s*.34, .002), (.60, -.05 - s*.34, .002)][::-1], 'plain', (.92, .72, .14)) for s in (-1, 1)]
@kind
def mat(): bx(0, 0, 0, .80, .024, .50, 'weave', O_, .008); bx(0, .0245, 0, .66, .002, .36, 'weave', shade(O_, .72), faces='+y')
@kind
def slipper():
    for s, a, z in ((-1, .14, .02), (1, -.22, -.03)):
        with at(s*.075, 0, z, a): round_(0, 0, 0, .095, .018, .25, .008, 1, 'plain', O_, False, 0, 0, 0); [pipe([(0, .018, .075), (q*.03, .045, .03), (q*.042, .016, -.01)], .008, 'plain', shade(O_, .5), 5) for q in (-1, 1)]
@kind
def phonew(): # the intercom beside the door
    bx(0, .02, -.03, .20, .26, .05, 'plain', (.88, .86, .80), .014, 2, under=True); round_(-.045, .02, .020, .055, .27, .05, .018, 2, 'plain', O_, True, 1, 0, 0); [knob(.045 + .0*i, .07 + i*.045, -.005, .012, .008, 'plain', GREY, 8) for i in range(3)]; bx(.045, .21, -.004, .07, .035, .004, 'plain', (.05, .06, .05)); pipe([(-.045, .03, .02), (-.05, -.03, .02), (-.02, -.05, .01), (.02, -.01, -.02)], .005, 'plain', INK, 5)
@kind
def switchb(): bx(0, 0, 0, .30, .22, .03, 'plain', O_, .008, under=True); [bx(-.10 + i*.050, .12, .0175, .034, .06, .012, 'plain', shade(O_, 1.08), .004, under=True) for i in range(5)]; [knob(-.06, .055, .015, .024, .002, 'plain', INK, 10), knob(.07, .055, .015, .024, .004, 'plain', (.24, .24, .26), 12)]; bx(.125, .165, .0155, .012, .012, .003, 'plain', (1., .22, .12), faces='+z', g=220)
@kind
def hook(): bx(0, .24, -.014, .30, .16, .02, 'grain', O_, .006, under=True); [(pipe([(-.10 + i*.067, .30, 0), (-.10 + i*.067, .285, .03), (-.10 + i*.067, .30, .036)], .004, 'metal', BRASS, 5), pipe([(-.10 + i*.067, .285, .03), (-.10 + i*.067, .20, .030)], .003, 'plain', (.70, .20, .18), 4), bx(-.10 + i*.067, .12, .030, .020, .08, .004, 'metal', (.80, .66, .34), .002, under=True)) for i in (0, 1, 3)]
@kind
def pot(): turn([(.10, 0), (.15, .03), (.18, .11), (.165, .20), (.10, .255), (.085, .28), (.115, .315), (.12, .33)], 'metal', O_, 18, cap=False); disc(0, .29, 0, .088, 'plain', (.10, .14, .16), 14); [lathe(0, 0, [(.1785, y), (.182, y + .006), (.1785, y + .012)], 'metal', shade(O_, .8), 18) for y in (.10, .135)]
@kind
def steelg(): [steel_glass(x, 0, z, .10 + .02*(i % 2)) for i, (x, z) in enumerate(((-.09, .05), (0, -.05), (.08, .06)))]; turn([(.05, 0), (.08, .01), (.085, .06), (.080, .062)], 'metal', O_, 12, .03, -.09, cap=False)
@kind
def trash(): # two bags somebody never took down
    for x, z, r, h in ((-.08, .02, .17, .28), (.13, -.06, .13, .20)):
        turn([(r*.7, 0), (r, h*.25), (r*.98, h*.55), (r*.6, h*.85), (r*.18, h*.98), (r*.30, h*1.10)], 'plain', O_, 9, x, z); [pipe([(x + r*.95*math.cos(a), h*.3, z + r*.95*math.sin(a)), (x + r*.55*math.cos(a + .2), h*.85, z + r*.55*math.sin(a + .2))], .008, 'plain', shade(O_, 1.5), 4) for a in np.linspace(0, 6.28, 6)]
@kind
def paperp(): # papers that slid off a desk
    r = np.random.default_rng(47)
    for i in range(7):
        with at((r.random() - .5)*.36, .002 + i*.0035, (r.random() - .5)*.28, r.random()*3): flat([(-.105, 0, .148), (.105, 0, .148), (.105, .004*r.random(), -.148), (-.105, 0, -.148)], 'plain', shade(O_, .86 + .14*r.random())); [flat([(-.08, .0012, .10 - j*.036), (.08 - .05*r.random(), .0012, .10 - j*.036), (.08 - .05*r.random(), .0012, .094 - j*.036), (-.08, .0012, .094 - j*.036)], 'plain', (.50, .50, .54)) for j in range(6)] if i > 3 else None
@kind
def newsp(): [bx((i % 2)*.01, i*.018, 0, .36 - .01*(i % 3), .017, .27, 'plain', (.82, .80, .72)) for i in range(6)]; art4('news', [(-.175, .1086, .13), (.175, .1086, .13), (.175, .1086, -.13), (-.175, .1086, -.13)], 0); [bar((x, .109, -.136), (x, .109, .136), .004, 'plain', (.80, .70, .46)) for x in (-.05,)]
@kind
def bottleg(): turn([(.040, 0), (.046, .008), (.046, .17), (.018, .235), (.016, .285), (.019, .288), (.019, .30)], 'plain', O_, 12); lathe(0, 0, [(.0465, .05), (.0465, .13)], 'plain', (.86, .82, .70), 12)
