"""Things of the car park, the school, the hostel, the banquet hall, the clinic, the building site, the roof and the office; lamps, doors, what one can pick up, what the neighbours carry. The same rules as in home.py."""
from shape import *
from props1 import edges
from props2 import cushion
from home import DK, GREY, CRM, GRAN, INK, mirror, front, shoes_, cup, steel_glass, bookrow
KIT = {}
def kind(f): KIT[f.__name__.strip('_')] = f; return f
GREY2 = (.56, .58, .60); RUST = (.46, .28, .20); RED = (.66, .13, .10)
def hull(rows, lay, t, tip=(True, True), d=6., g=0): # a skin over rings of points that follow each other, counter-clockwise when one looks back at their start. t: a colour or a function of the two numbers of a field
    n = len(rows[0]); k = SIZE.get(lay, 1.); ln = [0.]
    for a, b in zip(rows, rows[1:]): ln.append(ln[-1] + float(np.mean([math.dist(p, q) for p, q in zip(a, b)])))
    per = [0.]; m = rows[len(rows)//2]; [per.append(per[-1] + math.dist(m[i], m[(i + 1) % n])) for i in range(n)]; c = chart(ln[-1], per[-1], d, min(ln[-1], per[-1]))
    for i in range(len(rows) - 1):
        for j in range(n):
            e = (j + 1) % n; lay_, tt, gg = (lay, t, g) if not callable(t) else t(i, j); p = [rows[i][j], rows[i][e], rows[i + 1][e], rows[i + 1][j]]; st = [(ln[i], per[j]), (ln[i], per[j + 1]), (ln[i + 1], per[j + 1]), (ln[i + 1], per[j])]
            if math.dist(p[0], p[1]) < 1e-5 and math.dist(p[2], p[3]) < 1e-5: continue
            quad(p, [(a/k, b/k) for a, b in st], st, c, tt, L[lay_], gg)
    base = (lay, t, g) if not callable(t) else t(0, 0)
    if tip[0]: flat(rows[0][::-1], base[0], base[1], d)
    if tip[1]: flat(rows[-1], base[0], base[1], d)
def smooth_(v): return v*v*(3 - 2*v)
# ---------------------------------------------------------------- the car park
@kind
def car(): # a small family car, its nose to +z
    GL, TRIM = (.07, .09, .11), (.10, .10, .11); hw = .80
    prof = [(1.80, .30, .50, .62, .50), (1.74, .24, .62, .62, .74), (1.52, .20, .76, .76, .79), (.86, .18, .90, .90, .80), (.80, .18, .91, .93, .80), (.18, .18, .93, 1.38, .80), (-.05, .18, .935, 1.46, .80), (-.72, .18, .945, 1.47, .80), (-1.20, .18, .95, 1.44, .80), (-1.66, .20, .95, 1.06, .79), (-1.72, .22, .93, .97, .78), (-1.80, .30, .86, .88, .70)] # z, bottom, belt, roof, half width
    rows = []
    for z, y0, yb, yt, w in prof: wt = w*(.76 if yt - yb > .2 else .90 if yt - yb > .01 else .86); ym = y0 + (yb - y0)*.55; rows.append([(w*.90, y0, z), (w, y0 + .10, z), (w*1.005, ym, z), (w*.965, yb, z), (wt, yt - .03, z), (wt*.84, yt, z), (-wt*.84, yt, z), (-wt, yt - .03, z), (-w*.965, yb, z), (-w*1.005, ym, z), (-w, y0 + .10, z), (-w*.90, y0, z)])
    def skin(i, j): side = j in (3, 7); ws = i in (4, 5) and j in (4, 5, 6); rs = i == 8 and j in (4, 5, 6); glass = (side and 4 <= i <= 8) or ws or rs; return ('plain', GL, 0) if glass else ('plain', shade(O_, .55) if j == 11 else O_, 0)
    with shiny(2): hull(rows, 'plain', skin)
    for s in (-1, 1):
        for z in (1.18, -1.14): tyre(s*.735, .29, z, .29, .17, (.07, .07, .075), (.56, .58, .60), 18); lathe_ = None
        with at(s*.806, .29, 0, lie='x' if s > 0 else None) if False else at(0, 0, 0): [gon([(z*1. + .36*math.cos(a), .29 + .36*math.sin(a)) for a in np.linspace(0, PI, 11)] + [(z - .30*math.cos(a), .29 + .30*math.sin(a)) for a in np.linspace(0, PI, 11)], 0, .001, 'plain', TRIM) for z in ()]
        pipe([(s*.79, .80, .74), (s*.91, .96, .70)], .014, 'plain', TRIM, 5); round_(s*.93, .93, .70, .17, .12, .07, .025, 2, 'plain', O_, True, 0, 0, 0); bx(s*.93, .945, .662, .13, .09, .004, 'plain', (.40, .46, .50), faces='-z')
        [bx(s*.806, .80, z, .016, .025, .13, 'plain', shade(O_, .8), .006, under=True) for z in (.20, -.74)]; [bar((s*.790, .30, z), (s*.772, .93, z), .006, 'plain', INK) for z in (.78, -.28)]; bar((s*.800, .52, 1.48), (s*.804, .54, -1.58), .030, 'plain', TRIM)
        bar((s*.768, .945, -.28), (s*.628, 1.40, -.28), .05, 'plain', INK)
    with shiny(2): [hull([[(s*.50, .56, 1.79), (s*.77, .58, 1.60), (s*.77, .72, 1.56), (s*.50, .70, 1.72)], [(s*.50, .565, 1.805), (s*.775, .585, 1.615), (s*.775, .715, 1.575), (s*.50, .695, 1.735)]][::1] if s < 0 else [[(s*.50, .70, 1.72), (s*.77, .72, 1.56), (s*.77, .58, 1.60), (s*.50, .56, 1.79)], [(s*.50, .695, 1.735), (s*.775, .715, 1.575), (s*.775, .585, 1.615), (s*.50, .565, 1.805)]], 'plain', (.90, .92, .90), (False, True)) for s in (-1, 1)]; [bx(s*.66, .66, -1.795, .17, .18, .03, 'plain', (.62, .06, .05), .01, under=True) for s in (-1, 1)]
    bx(0, .40, 1.79, .84, .13, .04, 'plain', TRIM, .01, under=True); [bx(0, .43 + i*.03, 1.812, .80, .008, .004, 'plain', (.5, .5, .5), faces='+z') for i in range(3)]; bx(0, .24, 1.755, 1.44, .11, .12, 'plain', shade(O_, .9), .03, 2, under=True); bx(0, .24, -1.76, 1.44, .12, .12, 'plain', shade(O_, .9), .03, 2, under=True); pict('reg1', -.23, .23, .26, .36, 1.8225, 0)
    with at(0, 0, 0, PI): pict('reg1', -.23, .23, .46, .56, 1.806, 0)
    [pipe([(x, .94, .84), (x - .30, 1.0, .74)], .007, 'plain', INK, 4) for x in (.02, .48)]; bx(0, .10, 0, 1.30, .12, 3.1, 'plain', INK)
@kind
def auto(): # yellow above, its own colour below, three wheels. Two people fit into the back
    t = O_; Y_ = (.86, .62, .14); tyre(0, .21, .98, .21, .09, n=16); [tyre(s*.50, .21, -.78, .21, .10, n=16) for s in (-1, 1)]; bx(0, .24, -.25, 1.18, .05, 1.75, 'metal', INK, under=True)
    hull([[(.14, .22, 1.27), (.16, .62, 1.31), (.10, .86, 1.24), (-.10, .86, 1.24), (-.16, .62, 1.31), (-.14, .22, 1.27)], [(.30, .20, 1.14), (.34, .62, 1.16), (.24, .94, 1.10), (-.24, .94, 1.10), (-.34, .62, 1.16), (-.30, .20, 1.14)], [(.52, .24, .74), (.56, .62, .74), (.52, .96, .82), (-.52, .96, .82), (-.56, .62, .74), (-.52, .24, .74)]], 'plain', t, (True, False)); pipe([(0, .60, 1.02), (0, .22, .98)], .03, 'metal', GREY, 7); knob(0, .70, 1.30, .075, .05, 'metal', STEEL, 14); knob(0, .70, 1.35, .062, .006, 'plain', (.96, .93, .80), 14); round_(0, .40, .98, .18, .10, .42, .045, 2, 'plain', t, True, 0, 0, 0)
    for s in (-1, 1): bx(s*.61, .24, -.72, .05, .62, 1.10, 'plain', t, .016, under=True); bx(s*.60, .24, .46, .04, .36, .62, 'plain', t, .012, under=True); pipe([(s*.53, .94, .82), (s*.50, 1.62, .46)], .020, 'metal', INK, 6); pipe([(s*.60, .84, -.20), (s*.58, 1.62, -.18)], .018, 'metal', INK, 6); pipe([(s*.36, 1.02, .86), (s*.62, 1.14, .84)], .007, 'metal', STEEL, 4); round_(s*.66, 1.08, .84, .05, .16, .03, .012, 1, 'plain', INK, True, 1, 0, 0)
    with shiny(2): flat([(-.50, .97, .825), (.50, .97, .825), (.47, 1.55, .505), (-.47, 1.55, .505)], 'plain', (.22, .27, .29), g=0)
    hull([[(.60, 1.54, .56), (.50, 1.70, .58), (0, 1.75, .59), (-.50, 1.70, .58), (-.60, 1.54, .56), (0, 1.52, .55)], [(.63, 1.56, -.20), (.53, 1.72, -.20), (0, 1.765, -.20), (-.53, 1.72, -.20), (-.63, 1.56, -.20), (0, 1.56, -.20)], [(.64, 1.50, -1.16), (.55, 1.66, -1.18), (0, 1.70, -1.19), (-.55, 1.66, -1.18), (-.64, 1.50, -1.16), (0, 1.50, -1.16)]], 'fabric', Y_); bx(0, .80, -1.22, 1.20, .76, .03, 'fabric', Y_, .012, under=True); bx(0, 1.20, -1.24, .62, .26, .012, 'plain', (.20, .24, .26), .004, under=True); bx(0, .28, -1.24, 1.18, .54, .05, 'plain', t, .018, under=True); pict('reg1', -.01, .01, .01, .03, 0) if False else None
    with at(0, 0, 0, PI): pict('reg1', -.20, .20, .42, .51, 1.267, 0)
    [bx(s*.48, .46, -1.27, .10, .14, .02, 'plain', (.66, .07, .05), .006, under=True) for s in (-1, 1)]; cushion(0, .52, -.86, 1.10, .15, .48, (.20, .10, .10), r=.05, puff=.03); cushion(0, .66, -1.13, 1.08, .52, .13, (.22, .11, .11), r=.05); bx(0, .30, -.86, 1.06, .22, .44, 'plain', INK); cushion(0, .60, .18, .62, .12, .34, (.18, .10, .10), r=.045, puff=.02); bx(0, .30, .18, .50, .30, .30, 'plain', INK); pipe([(-.30, .98, .58), (-.14, .96, .66), (.14, .96, .66), (.30, .98, .58)], .014, 'metal', STEEL, 6); bx(.34, 1.0, .74, .12, .16, .09, 'plain', (.84, .82, .74), .01); pipe([(s_*.58 if False else .58, 1.52, -1.05) for s_ in (1,)] + [(.58, 1.52, -.25)], .012, 'metal', INK, 5)
    for i in range(7): x = -.42 + i*.14; ball(x, 1.50 - .035*math.sin(i*PI/6), .55, .022, lay='plain', t=[(.95, .56, .12), (.90, .20, .16)][i % 2], n=6, m=4)
@kind
def drum(): turn([(.285, 0), (.30, .015), (.30, .30), (.315, .315), (.30, .33), (.30, .60), (.315, .615), (.30, .63), (.30, .90), (.285, .93)], 'plain', O_, 22); [cy(x, .93, z, .035, .018, 'plain', shade(O_, .6), 8) for x, z in ((.16, .10), (-.17, -.08))]; lathe(0, 0, [(.292, .925), (.31, .93), (.31, .955), (.286, .96)], 'metal', GREY2, 22)
@kind
def tank(): # water for three flats
    turn([(.57, 0), (.58, .02), (.58, .17), (.565, .19), (.565, .23), (.58, .25), (.58, .47), (.565, .49), (.565, .53), (.58, .55), (.58, .77), (.565, .79), (.565, .83), (.58, .85), (.58, 1.02), (.50, 1.14), (.30, 1.22), (.24, 1.24), (.24, 1.29), (.27, 1.30), (.27, 1.33), (.20, 1.36)], 'plain', O_, 26); pipe([(.50, .10, .28), (.56, .10, .32)] + bend((.56, .10, .32), (.63, .10, .36), (.63, .02, .36), 5), .022, 'plain', (.84, .84, .80), 7)
@kind
def rack():
    t = O_; r = np.random.default_rng(61)
    for sx in (-1, 1):
        for sz in (-1, 1): bx(sx*.735, 0, sz*.235, .034, 1.96, .034, 'metal', t, .003)
    for y in (.10, .56, 1.02, 1.48, 1.93): bx(0, y, 0, 1.50, .030, .50, 'metal', t, .004, under=True)
    with size(.18):
        for j, y in enumerate((.13, .59, 1.05, 1.51)):
            x = -.66
            while x < .50:
                w = .16 + r.random()*.28; h = .14 + r.random()*.24; k = r.integers(5)
                if k < 3: bx(x + w/2, y, (r.random() - .5)*.08, w, h, .34, 'card', shade((.78, .60, .41), .8 + .3*r.random()), .004)
                elif k == 3: turn([(w*.42, y), (w*.48, y + .01), (w*.5, y + h*.8), (w*.46, y + h*.84)], 'plain', [(.20, .36, .56), (.62, .20, .16), (.84, .82, .76)][r.integers(3)], 12, x + w/2, 0)
                x += w + .05
@kind
def meters(): # the electricity of sixteen flats
    bx(0, .18, -.05, 1.60, .97, .06, 'wood', (.56, .44, .34), .006, under=True); [(bx(-.66 + i*.22 + (j*.0), .28 + j*.46, .005, .165, .25, .09, 'plain', INK, .012, under=True), pict('dial', -.66 + i*.22 - .066, -.66 + i*.22 + .066, .37 + j*.46, .502 + j*.46, .0515, 20), bx(-.66 + i*.22, .30 + j*.46, .0515, .05, .016, .001, 'plain', (.95, .24, .14), faces='+z', g=200 if (i + j) % 3 else 0), pipe([(-.66 + i*.22, .28 + j*.46, .0), (-.66 + i*.22 + .01*(i % 3), .20 + j*.46, .01), (-.66 + i*.22 + .02, .15 + j*.46, -.01)], .009, 'plain', [(.66, .12, .10), (.12, .12, .13), (.74, .60, .14)][i % 3], 4)) for i in range(7) for j in range(2)]
    bx(-.40, 0, -.03, .50, .16, .10, 'metal', GREY2, .006, under=True); pict('hv', -.62, -.52, .03, .13, .0215, 0); pipe([(.50, .18, -.03), (.50, 0, -.03)], .022, 'plain', (.80, .80, .76), 7); pipe([(.60, .18, -.03), (.60, 0, -.03)], .022, 'plain', (.80, .80, .76), 7); bx(.14, .02, .0, .26, .13, .10, 'metal', (.30, .32, .34), .006, under=True); pipe([(.20, .08, .05), (.20, .08, .09), (.20, .13, .10)], .010, 'plain', RED, 6)
@kind
def pump(): # a motor with fins, the pump before it, pipes up
    t = O_; [bx(x, 0, 0, .10, .07, .60, 'metal', DK, .006) for x in (-.40, .22)]; bx(-.08, .07, 0, 1.10, .035, .46, 'metal', DK, .006, under=True)
    with at(-.52, .36, 0, lie='x'): turn([(.15, 0), (.19, .02), (.19, .10), (.20, .12), (.20, .56), (.19, .58), (.15, .62)], 'metal', t, 20); lid(0, 0, 0, .15, 'metal', shade(t, .7), 20)
    for i in range(10): a = PI*(i/9); bx_ = (-.18, .36 + .205*math.sin(a), .205*math.cos(a)); bar((bx_[0] - .22, bx_[1], bx_[2]), (bx_[0] + .22, bx_[1], bx_[2]), .016, 'metal', shade(t, .9))
    [bx(x, .10, 0, .06, .10, .30, 'metal', t, .006) for x in (-.36, -.02)]; bx(-.18, .55, 0, .20, .10, .14, 'metal', shade(t, .8), .01); pipe([(.08, .36, 0), (.24, .36, 0)], .045, 'metal', STEEL, 10)
    with at(.24, .36, 0, lie='x'): turn([(.10, 0), (.21, .02), (.22, .05), (.22, .11), (.21, .14), (.08, .17)], 'metal', shade(t, .85), 20); lid(0, 0, 0, .10, 'metal', t, 12)
    pipe([(.34, .50, .08), (.34, .95, .08)], .045, 'metal', RUST, 10); [lathe(.34, .08, [(.045, y), (.085, y), (.085, y + .035), (.045, y + .035)], 'metal', RUST, 12) for y in (.58, .78)]; pipe([(.40, .36, 0), (.64, .36, 0)], .045, 'metal', RUST, 10)
    with at(.50, .36, 0, lie='x'): lathe(0, 0, [(.045, 0), (.085, 0), (.085, .035), (.045, .035)], 'metal', RUST, 12)
    knob(.34, .88, .125, .04, .03, 'metal', BRASS, 12); knob(.34, .88, .156, .034, .003, 'plain', WHITE, 12)
# ---------------------------------------------------------------- lessons
@kind
def sdesk(): # a desk and a bench in one
    t = O_; fr = (.20, .24, .28)
    with at(0, .70, .20, tilt=.10): bx(0, 0, 0, 1.10, .025, .40, 'grain', t, .008, under=True); bx(0, -.10, -.03, 1.02, .012, .30, 'grain', shade(t, .7), under=True)
    bx(0, .42, -.28, 1.10, .025, .22, 'grain', t, .008, under=True); [(pipe([(s*.48, .02, .34), (s*.48, .70, .18)], .016, 'metal', fr, 6), pipe([(s*.48, .02, .34), (s*.48, .02, -.37)], .016, 'metal', fr, 6), pipe([(s*.48, .02, -.34), (s*.48, .42, -.28), (s*.48, .42, .24)], .016, 'metal', fr, 6)) for s in (-1, 1)]
    with size(.1), at(-.20, .728, .20, .1, tilt=.10): bx(0, 0, 0, .22, .012, .28, 'plain', (.90, .88, .80)); bx(0, .012, 0, .21, .002, .27, 'plain', (.96, .95, .90), faces='+y'); bar((.14, .008, .08), (.15, .008, -.07), .008, 'plain', (.86, .66, .14))
@kind
def board(): bx(0, .06, -.02, 3.0, 1.24, .05, 'grain', (.50, .32, .20), .008, under=True); pict('chalk', -1.45, 1.45, .11, 1.25, .0060, 0); bx(0, .03, .02, 2.7, .025, .09, 'grain', (.46, .30, .19), .006, under=True); [pipe([(x, .062, .03), (x + .06, .062, .035)], .006, 'plain', WHITE, 5) for x in (-.6, -.3, .5)]; bx(.90, .055, .02, .16, .05, .06, 'wood', (.62, .46, .32), .006); bx(.90, .045, .02, .15, .014, .055, 'fabric', INK)
@kind
def tdesk():
    t = O_; bx(0, .745, 0, 1.30, .035, .66, 'grain', t, .010, 2, under=True); bx(0, .16, .28, 1.16, .58, .02, 'grain', shade(t, .88), .004, under=True); [bx(s*.42, .08, -.02, .34, .665, .56, 'grain', shade(t, .92), .006, under=True) for s in (-1, 1)]; [bx(s*.42, 0, 0, .30, .09, .50, 'grain', shade(t, .6)) for s in (-1, 1)]
    with at(0, 0, 0, PI): [front(s*.42, .10 + i*.215, .30, .33, .205, t=t, pull='knob') for s in (-1, 1) for i in range(3)]
    with size(.12): bookrow(.20, .42, .78, -.12, .24, .17, 71); [bx(-.30, .78 + i*.022, .05, .22, .020, .29, 'plain', shade((.92, .90, .82), 1 - .06*(i % 2)), faces='+x-x+z-z+y') for i in range(6)]; cup(.02, .78, -.10, (.28, .40, .52)); bar((-.02, .785, .18), (.34, .785, .14), .008, 'wood', (.80, .62, .40))
@kind
def locker():
    t = O_; bx(0, .06, -.014, .94, 1.80, .44, 'metal', shade(t, .7), .006, under=True); bx(0, 0, -.02, .90, .07, .40, 'metal', DK); mk = [(.42, .44, .50), (.74, .72, .66)]
    for i in range(3):
        x = -.313 + i*.313; bx(x, .075, .212, .305, 1.77, .020, 'metal', t, .006, under=True)
        with size(.1): [bx(x, y + k*.035, .2235, .16, .012, .002, 'plain', INK, faces='+z') for y in (1.58, .22) for k in range(4)]; bx(x + .11, .92, .226, .020, .11, .012, 'metal', STEEL, .004, under=True); bx(x - .07, 1.44, .2235, .09, .05, .002, 'plain', CRM, faces='+z'); [bx(x - .085 + q*.028, 1.452, .2250, .012, .026, .001, 'plain', INK, faces='+z') for q in range(1 + i)]
@kind
def study():
    t = O_; bx(0, .73, 0, 1.05, .028, .58, 'grain', t, .008, under=True); [bx(s*.505, 0, 0, .030, 1.30, .56 if False else .26, 'grain', t, .004) for s in ()]; [bx(s*.505, 0, .0, .028, .73, .54, 'grain', shade(t, .92), .004) for s in (-1, 1)]; [bx(s*.505, .758, -.16, .028, .542, .24, 'grain', t, .004) for s in (-1, 1)]; bx(0, 1.05, -.16, .98, .022, .24, 'grain', t, under=True); bx(0, 1.276, -.16, 1.05, .024, .25, 'grain', t, .004, under=True); bx(0, .758, -.275, .98, .53, .008, 'grain', shade(t, .7), faces='+z-z'); front(.28, .56, .255, .40, .16, t=t, pull='knob'); bx(.28, .56, .0, .40, .16, .50, 'grain', shade(t, .8), under=True)
    with size(.13): bookrow(-.46, .30, .758, -.16, .25, .17, 72); bookrow(-.20, .46, 1.072, -.16, .19, .16, 73); bx(-.22, .758, .10, .30, .010, .22, 'plain', (.94, .93, .88))
    cy(.36, .758, .06, .065, .018, 'metal', RED, 14, .006); pipe([(.36, .77, .06), (.38, .95, .02), (.30, 1.0, .10)], .009, 'metal', GREY, 6)
    with at(.30, 1.0, .10, 0, tilt=.5): lathe(0, 0, [(.085, -.07), (.045, .01), (.02, .04)], 'metal', RED, 14); disc(0, .039, 0, .02, 'metal', RED, 8)
@kind
def carrom(): bx(0, .69, 0, .82, .05, .82, 'grain', shade(O_, .55), .012, under=True); flat([(-.375, .7405, .375), (.375, .7405, .375), (.375, .7405, -.375), (-.375, .7405, -.375)], 'plain', (.2, .2, .2)); art4('carrom', [(-.375, .7412, .375), (.375, .7412, .375), (.375, .7412, -.375), (-.375, .7412, -.375)], 0); [bx(x, .74, z, w, .018, d, 'grain', shade(O_, .55), .005) for x, z, w, d in ((0, .395, .82, .03), (0, -.395, .82, .03), (.395, 0, .03, .78), (-.395, 0, .03, .78))]; [bar((sx*.30, 0, -sz*.28), (sx*.30, .69, sz*.28), .032, 'grain', shade(O_, .8)) for sx in (-1, 1) for sz in (-1, 1)]; [bx(0, .10, s*.25, .58, .03, .025, 'grain', shade(O_, .8), under=True) for s in (-1, 1)]
@kind
def globe_(): pass
KIT.pop('globe')
# ---------------------------------------------------------------- the hostel
@kind
def mess():
    st = (.72, .74, .76); bx(0, .735, 0, 2.40, .025, .74, 'metal', st, .006, under=True); [bx(x, 0, z, .04, .74, .04, 'metal', shade(st, .7), .004) for x in (-1.08, 1.08) for z in (-.30, .30)]; [bx(0, .14, z, 2.12, .03, .03, 'metal', shade(st, .7), under=True) for z in (-.30, .30)]; r = np.random.default_rng(81)
    with size(.2):
        for i in range(4):
            for s in (-1, 1):
                if r.random() < .25: continue
                x, z = -.90 + i*.60 + (r.random() - .5)*.12, s*.20
                with at(x, .762, z, (r.random() - .5)*.4): bx(0, 0, 0, .34, .012, .26, 'metal', (.80, .82, .84), .004); [bx(a, .012, b, w, .003, d, 'metal', (.60, .62, .64), faces='+y') for a, b, w, d in ((-.08, .05, .14, .12), (.08, .05, .14, .12), (-.11, -.07, .09, .09), (0, -.07, .09, .09), (.11, -.07, .09, .09))]; ball(-.08, .018, .05, .05, .02, .05, 'plain', (.80, .62, .22), 8, 4, v0=0.)
                steel_glass(x + .22, .76, z)
@kind
def bench2(): bx(0, .42, 0, 2.30, .03, .30, 'metal', (.70, .72, .74), .008, under=True); [(bx(x, 0, 0, .04, .42, .26, 'metal', GREY, .004)) for x in (-.95, .95)]; bx(0, .18, 0, 1.90, .03, .03, 'metal', GREY, under=True)
@kind
def basin(): # a row of three, one of them drips
    bx(0, 1.02, -.19, 1.90, .46, .02, 'plain', (.88, .90, .90), .004, under=True); mirror(0, 1.05, -.1795, 1.82, .40); bx(0, .78, 0, 1.90, .05, .46, 'plain', O_, .014, 2, under=True)
    for i in range(3):
        x = -.62 + i*.62; turn([(.03, .62), (.10, .64), (.17, .74), (.185, .80)], 'plain', O_, 16, x, .02, cap=False); lathe(x, .02, [(.185, .832), (.16, .80), (.06, .745), (.03, .74)], 'plain', shade(O_, .92), 16); lathe(x, .02, [(.20, .828), (.21, .836), (.185, .838)], 'plain', O_, 16); cy(x, .741, .02, .028, .003, 'metal', DK, 8); pipe([(x, .83, -.16), (x, .96, -.16), (x, .99, -.10), (x, .95, -.05)], .013, 'metal', STEEL, 7); cy(x, .99, -.16, .020, .03, 'metal', STEEL, 8, .005); pipe([(x, .64, .02), (x, .46, .02), (x, .42, -.08), (x, .42, -.21)], .018, 'plain', (.80, .80, .78), 7)
    bx(.31, .832, .10, .07, .025, .05, 'plain', (.84, .50, .56), .01)
@kind
def cubicle(): # a toilet with walls around it, its door is open a little
    t = O_; [bx(s*.485, .15, 0, .03, 1.85, 1.48, 'plain', t, .006, under=True) for s in (-1, 1)]; bx(0, .15, -.735, .94, 1.85, .03, 'plain', shade(t, .96), under=True); [bx(s*.40, .15, .735, .18, 1.85, .03, 'plain', t, .006, under=True) for s in (-1, 1)]; [bx(s*.47, 0, z, .03, .16, .03, 'metal', STEEL) for s in (-1, 1) for z in (-.72, .72)]; bx(0, 1.97, .735, .98, .03, .034, 'metal', STEEL, .004, under=True)
    with at(-.305, .15, .735, -.16): bx(.305, 0, 0, .60, 1.80, .026, 'plain', shade(t, 1.03), .006, under=True); knob(.55, .85, .013, .024, .03, 'metal', STEEL, 10); bx(.55, .93, .016, .05, .03, .004, 'plain', (.72, .16, .12), .002)
    bx(0, .0, -.40, .44, .16, .56, 'plain', (.86, .86, .84), .05, 2); lathe(0, -.34, [(.17, .16), (.14, .165), (.06, .07)], 'plain', (.78, .78, .76), 14); round_(0, .40, -.66, .40, .30, .14, .03, 2, 'plain', (.90, .90, .88), True, 0, 0, .01)
# ---------------------------------------------------------------- the wedding
GOLD2, MAR = (.90, .68, .28), (.46, .08, .12)
@kind
def throne(): # where the couple should sit
    t = (.60, .10, .14); cushion(0, .30, .06, 1.56, .20, .62, t, r=.07, puff=.03); bx(0, .14, .04, 1.62, .18, .70, 'grain', GOLD2, .02, 2, under=True); [turn([(.03, 0), (.05, .03), (.03, .07), (.055, .12), (.04, .15)], 'metal', GOLD2, 10, s*.72, z) for s in (-1, 1) for z in (-.24, .32)]
    p = [(-.86, .46), (.86, .46), (.90, .80), (.84, 1.10), (.62, 1.20), (.42, 1.22), (.28, 1.36), (.12, 1.50), (0, 1.55), (-.12, 1.50), (-.28, 1.36), (-.42, 1.22), (-.62, 1.20), (-.84, 1.10), (-.90, .80)]; gon(p, -.36, -.27, 'grain', GOLD2); gon([(x*.90, .46 + (y - .46)*.90) for x, y in p], -.28, -.235, 'fabric', t); [knob(x, y, -.237, .016, .010, 'metal', GOLD2, 8) for x in (-.60, -.36, -.12, .12, .36, .60) for y in (.72, .98)]; knob(0, 1.22, -.237, .016, .010, 'metal', GOLD2, 8)
    for s in (-1, 1): pipe([(s*.80, .48, -.26), (s*.84, .74, -.20), (s*.84, .76, .22)] + bend((s*.84, .76, .22), (s*.84, .76, .38), (s*.84, .60, .36), 6) + [(s*.82, .30, .34)], .045, 'grain', GOLD2, 8); cushion(s*.80, .30, .05, .10, .36, .52, t, r=.04); ball(s*.84, .70, .36, .055, lay='metal', t=GOLD2, n=10, m=6); ball(s*.87, 1.12, -.31, .05, lay='metal', t=GOLD2, n=10, m=6)
    ball(0, 1.53, -.315, .05, lay='metal', t=GOLD2, n=10, m=6); [cushion(s*.50, .50, -.10, .36, .32, .12, (.84, .62, .22), r=.05, puff=0) for s in (-1, 1)]
@kind
def rtable():
    n = 26; r0, r1 = .70, .72; disc(0, .775, 0, r0, 'fabric', shade(O_, 1.02), 24)
    def P_(i, y): a = -2*PI*i/n; k = (.775 - y)/.775; r = r0 + .03*k*math.sin(i*2*PI/n*13*.5*2) + .02*k; return (r*math.cos(a), y, r*math.sin(a))
    for i in range(n): a, b = P_(i, .02), P_(i + 1, .02); c, d = P_(i + 1, .775), P_(i, .775); s0, s1 = (.80, .98) if i % 2 else (.98, .80); quad([a, b, c, d], [(i*.17, 0), (i*.17 + .17, 0), (i*.17 + .17, .9), (i*.17, .9)], [(0, 0), (.17, 0), (.17, .75), (0, .75)], chart(.17, .75, 6., .6), [shade(O_, s0)[:3] + (1.,), shade(O_, s1)[:3] + (1.,), (1., 1., 1., 1.), (1., 1., 1., 1.)], L['fabric'])
    disc(0, .7765, 0, .42, 'fabric', (.62, .14, .18), 20); turn([(.05, .777), (.06, .79), (.03, .85), (.055, .93), (.06, .95)], 'metal', GOLD2, 12); r = np.random.default_rng(83); [ball(.085*math.cos(a)*(1 - .4*(i % 3 == 0)), .97 + .05*(i % 3 == 0) + .02*r.random(), .085*math.sin(a)*(1 - .4*(i % 3 == 0)), .042, lay='plain', t=[(.95, .58, .14), (.92, .90, .84), (.86, .22, .26)][i % 3], n=7, m=5) for i, a in enumerate(np.linspace(0, 6.283, 10)[:-1])]
    with size(.14): [(turn([(.07, .777), (.115, .781), (.125, .790)], 'plain', WHITE, 14, .52*math.cos(a), .52*math.sin(a), cap=False), disc(.52*math.cos(a), .7805, .52*math.sin(a), .11, 'plain', (.90, .90, .88), 14), lathe(.50*math.cos(a + .32), .50*math.sin(a + .32), [(.026, .777), (.032, .87)], 'plain', (.70, .78, .82), 8)) for a in np.linspace(0, 6.283, 7)[:-1]]
@kind
def buffet():
    hx, hz, n = 1.24, .40, 40; bx(0, .84, 0, 2.48, .012, .80, 'fabric', shade(O_, 1.02), faces='+y'); per = [(-hx, hz)] + [(-hx + 2*hx*i/n, hz + .012*(i % 2)) for i in range(1, n)] + [(hx, hz)] + [(hx + .012*(i % 2), hz - 2*hz*i/12) for i in range(1, 12)] + [(hx, -hz)] + [(hx - 2*hx*i/12, -hz) for i in range(1, 12)] + [(-hx, -hz)] + [(-hx - .012*(i % 2), -hz + 2*hz*i/12) for i in range(1, 12)]
    for i in range(len(per)): a, b = per[i], per[(i + 1) % len(per)]; w = math.dist(a, b); k0, k1 = (.82, 1.) if i % 2 else (1., .82); quad([(a[0], .01, a[1]), (b[0], .01, b[1]), (b[0], .852, b[1]), (a[0], .852, a[1])], [(i*.06, 0), (i*.06 + .06, 0), (i*.06 + .06, 1.), (i*.06, 1.)], [(0, 0), (w, 0), (w, .84), (0, .84)], chart(w, .84, 6., .7), [shade(O_, k0)[:3] + (1.,), shade(O_, k1)[:3] + (1.,), shade(O_, k1)[:3] + (1.,), shade(O_, k0)[:3] + (1.,)], L['fabric'])
    for i in range(5): x = -1.0 + i*.5; pipe(bend((x - .22, .84, .42), (x, .62, .44), (x + .22, .84, .42), 7), .020, 'fabric', GOLD2, 5)
    st = (.80, .82, .84)
    for i in range(4):
        x = -.90 + i*.60; bx(x, .935, -.04, .46, .05, .34, 'metal', st, .012, 2, under=True); [pipe([(x + sx*.20, .85, -.04 + sz*.14), (x + sx*.20, .935, -.04 + sz*.14)], .010, 'metal', GOLD2, 5) for sx in (-1, 1) for sz in (-1, 1)]; cy(x, .852, -.04, .04, .05, 'metal', GREY, 10)
        if i == 2: bx(x, .972, -.04, .40, .012, .28, 'plain', (.80, .46, .14)); [ball(x - .12 + .08*j, .985, -.04 + .06*(j % 2), .04, .025, .04, 'plain', (.86, .54, .18), 7, 4, v0=0.) for j in range(4)]
        else: loft([(-.21, [(x - .22, .985), (x + .22, .985), (x + .20, .995), (x - .20, .995)]), (-.10, [(x - .22, .985), (x + .22, .985), (x + .20, 1.12), (x - .20, 1.12)]), (.02, [(x - .22, .985), (x + .22, .985), (x + .20, 1.12), (x - .20, 1.12)]), (.13, [(x - .22, .985), (x + .22, .985), (x + .20, .995), (x - .20, .995)])], 'metal', st); pipe([(x - .06, 1.12, -.04), (x - .05, 1.155, -.04), (x + .05, 1.155, -.04), (x + .06, 1.12, -.04)], .008, 'metal', GOLD2, 5)
    with size(.12): [turn([(.08, .853 + i*.012), (.12, .858 + i*.012), (.125, .866 + i*.012)], 'plain', WHITE, 14, 1.12, .20, cap=False) for i in range(6)]
@kind
def chairb(): # a chair in its Sunday dress
    t = O_; frus(-.235, .235, -.20, .26, .01, -.215, .215, -.18, .235, .46, 'fabric', shade(t, .94)); round_(0, .44, .025, .45, .05, .43, .022, 2, 'fabric', t, True, 0, 0, .015)
    with at(0, .46, -.185, tilt=-.10): round_(0, 0, 0, .43, .52, .06, .028, 2, 'fabric', t, True, 1, 0, 0); bx(0, .17, 0, .445, .12, .072, 'fabric', GOLD2, .01, under=True); [blade((0, .24, -.04), a, .3, .17, .11, 1.4, GOLD2, 2, .2, 'fabric') for a in (PI + .9, PI - .9)]; ball(0, .235, -.045, .035, lay='fabric', t=GOLD2, n=7, m=5)
@kind
def stackc():
    for i in range(9):
        y, z = i*.088, .17 - i*.026
        if i == 0: [pipe([(s*.22, 0, z + sz*.22), (s*.20, .44, z + sz*.18)], .013, 'metal', GOLD2, 6) for s in (-1, 1) for sz in (-1, 1)]
        round_(0, .43 + y, z, .44, .055, .42, .02, 1, 'fabric', O_ if i % 2 else shade(O_, .9), True, 0, 0, 0); [pipe([(s*.205, .44 + y, z - .19), (s*.195, .93 + y, z - .27)], .012, 'metal', GOLD2, 5, cap=False) for s in (-1, 1)]; [pipe([(s*.215, .36 + y, z + .20), (s*.205, .44 + y, z + .18)], .012, 'metal', GOLD2, 5, cap=False) for s in (-1, 1)] if i else None
        with at(0, .68 + y, z - .23, tilt=-.16): round_(0, 0, 0, .40, .25, .035, .015, 1, 'fabric', O_ if i % 2 else shade(O_, .9), True, 0, 0, 0)
@kind
def arch(): # flowers from wall to wall, two days old
    r = np.random.default_rng(85); cs = [(.94, .56, .12), (.96, .74, .22), (.80, .16, .20), (.92, .88, .80)]; path = [(-1.16, 0), (-1.18, .5), (-1.16, 1.0), (-1.12, 1.5), (-1.02, 1.95), (-.78, 2.28), (-.42, 2.46), (0, 2.52), (.42, 2.46), (.78, 2.28), (1.02, 1.95), (1.12, 1.5), (1.16, 1.0), (1.18, .5), (1.16, 0)]; pipe([(x, y, 0) for x, y in path], .07, 'plain', (.16, .30, .14), 7)
    s = np.linspace(0, 1, 92); xs, ys = np.interp(s, np.linspace(0, 1, 15), [p[0] for p in path]), np.interp(s, np.linspace(0, 1, 15), [p[1] for p in path])
    for i, (x, y) in enumerate(zip(xs, ys)):
        a = r.random()*6.28; q = .05 + .045*r.random(); R = .09; c = cs[(i//5) % 4 if r.random() < .8 else r.integers(4)]; ball(x + R*math.cos(a), max(.07, y + R*.5*math.sin(a*1.7)), R*math.sin(a), q, q*.8, q, 'plain', shade(c, .82 + .2*r.random()), 7, 5)
        if i % 4 == 0: blade((x, max(.1, y), .05), r.random()*6.28, .4, .18, .07, .8, (.20, .36, .15), 2)
    for s_ in (-1, 1): bx(s_*1.12, 0, 0, .34, .12, .40, 'grain', GOLD2, .02); [pipe([(s_*(.50 + .13*k), 2.38 - .05*k, .06), (s_*(.50 + .13*k), 2.02 - .10*(k % 2), .06)], .010, 'plain', (.95, .62, .16), 5) for k in range(3)]
@kind
def degh(): # food for four hundred, still warm
    st = (.66, .58, .50); [pipe([(.34*math.cos(a), 0, .34*math.sin(a)), (.30*math.cos(a), .20, .30*math.sin(a))], .018, 'metal', INK, 6) for a in (.5, 2.6, 4.7)]; pipe(ring_(.31, .20, 18), .018, 'metal', INK, 6, close=True); cy(0, .04, 0, .10, .07, 'metal', INK, 12); turn([(.10, .20), (.26, .22), (.38, .30), (.42, .42), (.40, .56), (.33, .64), (.33, .68), (.38, .70)], 'metal', st, 26, cap=False); turn([(.37, .702), (.34, .72), (.12, .755), (.04, .76)], 'metal', shade(st, 1.1), 26); pipe([(-.05, .76, 0), (-.03, .782, 0), (.03, .782, 0), (.05, .76, 0)], .009, 'metal', DK, 5); [pipe([(s*.37, .55, -.06), (s*.45, .56, -.05), (s*.45, .56, .05), (s*.37, .55, .06)], .013, 'metal', DK, 6) for s in (-1, 1)]
@kind
def gifts():
    bx(0, .44, 0, 1.0, .02, .64, 'fabric', (.60, .14, .18)); [bx(0, .02, s*.315, 1.0, .43, .012, 'fabric', (.60, .14, .18)) for s in (-1, 1)]; [bx(s*.495, .02, 0, .012, .43, .63, 'fabric', (.60, .14, .18)) for s in (-1, 1)]
    for x, y, z, w, h, d, n, rb in ((-.28, .46, .02, .38, .20, .40, 'wrap1', (.90, .74, .34)), (.16, .46, -.06, .40, .15, .38, 'wrap2', (.82, .20, .22)), (-.22, .66, .0, .28, .14, .28, 'wrap3', (.56, .16, .36)), (.20, .61, -.04, .26, .17, .26, 'wrap1', (.92, .90, .84)), (.38, .46, .22, .18, .10, .16, 'wrap3', (.20, .44, .46))):
        for w_, p in (('+z', [(x - w/2, y, z + d/2), (x + w/2, y, z + d/2), (x + w/2, y + h, z + d/2), (x - w/2, y + h, z + d/2)]), ('-z', [(x + w/2, y, z - d/2), (x - w/2, y, z - d/2), (x - w/2, y + h, z - d/2), (x + w/2, y + h, z - d/2)]), ('+x', [(x + w/2, y, z + d/2), (x + w/2, y, z - d/2), (x + w/2, y + h, z - d/2), (x + w/2, y + h, z + d/2)]), ('-x', [(x - w/2, y, z - d/2), (x - w/2, y, z + d/2), (x - w/2, y + h, z + d/2), (x - w/2, y + h, z - d/2)]), ('+y', [(x - w/2, y + h, z + d/2), (x + w/2, y + h, z + d/2), (x + w/2, y + h, z - d/2), (x - w/2, y + h, z - d/2)])): art4(n, p, 0)
        bx(x, y - .001, z, w + .006, h + .004, .035, 'fabric', rb); bx(x, y - .001, z, .035, h + .004, d + .006, 'fabric', rb); [ball(x + s*.035, y + h + .018, z, .032, .018, .020, 'fabric', rb, 7, 4) for s in (-1, 1)]
# ---------------------------------------------------------------- the parlour, the clinic
@kind
def station():
    t = O_; bx(0, .74, .02, 1.24, .04, .42, 'plain', t, .010, 2, under=True); [bx(s*.55, 0, 0, .10, .74, .38, 'plain', shade(t, .9), .006) for s in (-1, 1)]; [front(s*.28, .56, .215, .44, .17, 'plain', shade(t, .94), 'knob') for s in (-1, 1)]; bx(0, .56, 0, 1.02, .18, .40, 'plain', shade(t, .8), under=True); bx(0, .86, -.20, 1.14, 1.10, .05, 'plain', (.14, .12, .13), .014, under=True); mirror(0, .93, -.1735, .94, .96); [knob(x, y, -.175, .030, .035, 'plain', (1., .92, .76), 10, g=255) for x in (-.52, .52) for y in (.98, 1.17, 1.36, 1.55, 1.74)]; r = np.random.default_rng(87)
    with size(.11): [cy(-.50 + i*.085, .78, -.05 + .07*(i % 2), .016 + .012*r.random(), .07 + .09*r.random(), 'plain', [(.90, .40, .50), (.92, .88, .80), (.24, .22, .24), (.56, .34, .60)][i % 4], 8, .008) for i in range(7)]; bx(.36, .78, .08, .22, .03, .05, 'plain', INK, .01); pipe([(.44, .80, .04), (.50, .82, -.02), (.46, .82, -.10)], .016, 'plain', (.30, .28, .30), 6)
@kind
def hood(): # one sits under it, and waits
    t = O_; [pipe([(0, .07, 0), (.25*math.cos(a), .05, .25*math.sin(a))], .018, 'metal', STEEL, 6) for a in np.linspace(0, 6.283, 6)[:-1]]; [ball(.25*math.cos(a), .028, .25*math.sin(a), .026, lay='plain', t=INK, n=6, m=4) for a in np.linspace(0, 6.283, 6)[:-1]]; pipe([(0, .06, 0), (0, 1.10, 0)], .018, 'metal', STEEL, 8); pipe(bend((0, 1.10, 0), (0, 1.32, -.02), (0, 1.36, .10), 6), .018, 'metal', STEEL, 8); lathe(0, .12, [(.20, 1.16), (.215, 1.20), (.20, 1.40), (.13, 1.52), (.04, 1.56)], 'plain', t, 20); disc(0, 1.56, .12, .04, 'plain', t, 10); lathe(0, .12, [(.20, 1.16), (.18, 1.20), (.17, 1.38), (.02, 1.48)][::-1], 'plain', INK, 16); bx(0, 1.40, -.07, .12, .10, .08, 'plain', (.16, .16, .18), .02); knob(.0, 1.60 if False else 1.45, -.03, .001, .001, 'plain', INK, 3)
@kind
def wait3():
    st = (.66, .69, .72); [pipe([(x, .02, -.26), (x, .02, .28)], .020, 'metal', DK, 6) for x in (-.62, .62)]; [pipe([(x, .02, 0), (x, .38, -.02)], .022, 'metal', DK, 6) for x in (-.62, .62)]; bx(0, .37, -.02, 1.56, .045, .05, 'metal', DK, .006, under=True)
    for i in range(3):
        x = -.54 + i*.54; round_(x, .415, .04, .50, .018, .46, .008, 1, 'metal', st, True, 0, 0, -.012)
        with at(x, .44, -.20, tilt=-.20): round_(0, 0, 0, .50, .38, .018, .008, 1, 'metal', st, True, 0, 0, 0)
        with size(.05): [bx(x + (a - 3)*.062, .4335, .04 + (b - 3)*.055, .018, .0008, .018, 'plain', INK, faces='+y') for a in range(7) for b in range(7)]
    for x in (-.81, -.27, .27, .81): pipe([(x, .40, -.14), (x, .62, -.12), (x, .62, .18), (x, .46, .20)], .014, 'metal', DK, 6)
@kind
def cbed(): # its head stands at the wall
    w = O_; [pipe([(sx*.42, .03, sz*.90), (sx*.42, .52, sz*.90)], .020, 'metal', w, 7) for sx in (-1, 1) for sz in (-1, 1)]; [tyre(sx*.42, .045, sz*.90, .045, .03, n=10) for sx in (-1, 1) for sz in (-1, 1)]; [bx(s*.43, .48, 0, .035, .06, 1.92, 'metal', w, .008, under=True) for s in (-1, 1)]; bx(0, .50, 0, .84, .02, 1.90, 'metal', GREY, under=True)
    for z, h in ((-.985, .94), (.985, .80)): pipe([(-.42, .48, z), (-.42, h, z), (.42, h, z), (.42, .48, z)], .020, 'metal', w, 7); [pipe([(x, .54, z), (x, h, z)], .010, 'metal', w, 5, cap=False) for x in (-.25, -.08, .08, .25)]
    round_(0, .52, 0, .86, .12, 1.90, .04, 2, 'plain', (.40, .56, .58), True, 0, 0, .01); round_(0, .625, .22, .89, .035, 1.36, .016, 2, 'fabric', (.92, .93, .92), True, 0, 0, .02); cushion(0, .64, -.72, .58, .10, .34, (.93, .94, .93), r=.045, puff=.04); round_(0, .655, .58, .90, .05, .62, .024, 2, 'fabric', (.42, .60, .56), True, 0, 0, .02); [pipe([(s*.455, .54, -.30), (s*.455, .80, -.28), (s*.455, .80, .22), (s*.455, .54, .24)], .012, 'metal', STEEL, 6) for s in (-1, 1)]; bx(0, .60, 1.012, .24, .17, .006, 'plain', (.90, .88, .80), .002, under=True)
@kind
def screen(): # a folding screen: three frames with cloth
    t = O_; P2 = [(-.79, .11), (-.27, -.12), (.27, .12), (.79, -.11)]
    for (x0, z0), (x1, z1) in zip(P2, P2[1:]):
        pipe([(x0, .04, z0), (x0, 1.78, z0), (x1, 1.78, z1), (x1, .04, z1)], .016, 'metal', STEEL, 6, cap=False); n = 9
        with twice():
            for i in range(n):
                q = lambda m: (x0 + (x1 - x0)*(.05 + .90*m/n), z0 + (z1 - z0)*(.05 + .90*m/n) + .018*math.sin(m*2.3)); a, b = q(i), q(i + 1); k0, k1 = .86 + .14*math.sin(i*2.3 + 1), .86 + .14*math.sin(i*2.3 + 3.3); quad([(a[0], .28, a[1]), (b[0], .28, b[1]), (b[0], 1.72, b[1]), (a[0], 1.72, a[1])], [(i*.07, 0), (i*.07 + .07, 0), (i*.07 + .07, 1.7), (i*.07, 1.7)], [(0, 0), (.06, 0), (.06, 1.44), (0, 1.44)], chart(.06, 1.44, 6., .5), [(k0,)*3 + (1.,), (k1,)*3 + (1.,), (k1,)*3 + (1.,), (k0,)*3 + (1.,)], L['fabric'])
    [ball(x, .03, z, .03, lay='plain', t=INK, n=6, m=4) for x, z in P2]
@kind
def drip():
    [pipe([(0, .10, 0), (.21*math.cos(a), .05, .21*math.sin(a))], .013, 'metal', STEEL, 6) for a in np.linspace(.3, 6.583, 6)[:-1]]; [ball(.21*math.cos(a), .026, .21*math.sin(a), .024, lay='plain', t=INK, n=6, m=4) for a in np.linspace(.3, 6.583, 6)[:-1]]; pipe([(0, .09, 0), (0, 1.80, 0)], .012, 'metal', STEEL, 7); [pipe([(0, 1.80, 0), (s*.10, 1.85, 0), (s*.12, 1.80, 0)], .007, 'metal', STEEL, 5) for s in (-1, 1)]; round_(.12, 1.52, 0, .12, .24, .035, .016, 2, 'plain', (.80, .86, .88), True, 1, 0, 0); bx(.12, 1.58, .019, .08, .10, .001, 'plain', (.94, .94, .92), faces='+z'); pipe([(.12, 1.52, 0), (.11, 1.30, .02), (.06, .95, .05), (.10, .72, .10), (.16, .60, .12)], .004, 'plain', (.84, .88, .90), 4); cy(.118, 1.40, .005, .012, .06, 'plain', (.84, .90, .92), 7)
@kind
def medic():
    t = O_; bx(0, .06, -.01, .92, 1.80, .40, 'metal', t, .010, under=True); bx(0, 0, -.01, .86, .07, .36, 'metal', DK); pict('shelf', -.425, .425, .78, 1.80, .1925, 0); [(bx(s*.437, .76, .205, .034, 1.07, .03, 'metal', t, .004, under=True), ) for s in (-1, 1)]; [bx(0, y, .205, .90, .034, .03, 'metal', t, .004, under=True) for y in (.745, 1.80)]; bx(0, .76, .206, .05, 1.07, .03, 'metal', t, .004, under=True); [bx(s*.022, 1.20, .224, .012, .14, .016, 'metal', STEEL, .004, under=True) for s in (-1, 1)]; [front(s*.228, .08, .19, .452, .655, 'metal', t, side=-s) for s in (-1, 1)]; bx(0, .40, .212, .0, .0, .0, 'plain', G_) if False else None; [bx(-.228, .36, .2105, w, h, .002, 'plain', (.16, .50, .32), faces='+z') for w, h in ((.05, .16),)]; bx(-.228, .415, .2106, .16, .05, .002, 'plain', (.16, .50, .32), faces='+z')
@kind
def trolley():
    st = (.74, .76, .78); [pipe([(sx*.33, .06, sz*.20), (sx*.33, .90, sz*.20)], .012, 'metal', st, 6) for sx in (-1, 1) for sz in (-1, 1)]; [tyre(sx*.33, .04, sz*.20, .04, .025, n=10) for sx in (-1, 1) for sz in (-1, 1)]; [(bx(0, y, 0, .70, .012, .44, 'metal', st, .004, under=True), [bx(0, y + .012, s*.215, .70, .04, .008, 'metal', st) for s in (-1, 1)], [bx(s*.345, y + .012, 0, .008, .04, .43, 'metal', st) for s in (-1, 1)]) for y in (.24, .78)]; r = np.random.default_rng(89)
    with size(.12): [cy(-.26 + i*.10, .792, (r.random() - .5)*.20, .022, .07 + .06*r.random(), 'plain', [(.54, .30, .14), (.90, .90, .88), (.30, .52, .62)][i % 3], 8, .008) for i in range(4)]; bx(.18, .792, 0, .24, .035, .16, 'metal', (.84, .86, .88), .006); [bx(-.16 + i*.22, .252, 0, .18, .14, .26, 'plain', [(.90, .90, .88), (.30, .50, .58)][i % 2], .008) for i in range(3)]
# ---------------------------------------------------------------- water
@kind
def valve(): # a red wheel on a thick pipe
    pipe([(0, 0, -.06), (0, .74, -.06)], .085, 'metal', RUST, 14); [lathe(0, -.06, [(.085, y), (.15, y), (.15, y + .05), (.085, y + .05)], 'metal', shade(RUST, .8), 14) for y in (.03, .46, .80)]; pipe([(0, .85, -.06), (0, 1.14, -.06)] + bend((0, 1.14, -.06), (0, 1.20, -.06), (0, 1.20, -.24), 4), .085, 'metal', RUST, 14); bx(0, .56, -.06, .26, .24, .24, 'metal', shade(RUST, .7), .03, 2, under=True); pipe([(0, .68, .06), (0, .68, .20)], .022, 'metal', STEEL, 8)
    with at(0, .68, .20, lie='z'): pipe(ring_(.20, 0, 20), .019, 'metal', O_, 7, close=True); [pipe([(0, 0, 0), (.20*math.cos(a), 0, .20*math.sin(a))], .013, 'metal', O_, 6) for a in np.linspace(0, 6.283, 6)[:-1]]; cy(0, -.02, 0, .035, .05, 'metal', O_, 10, .008)
# ---------------------------------------------------------------- the building site
@kind
def cement():
    r = np.random.default_rng(91)
    for j in range(6):
        for i in range(2 if j < 5 else 1): w, d = (.58, .76) if j % 2 == 0 else (.58, .74); x = (-.30 + i*.60) if j < 5 else .12; round_(x + (r.random() - .5)*.05, j*.140, (r.random() - .5)*.05, w, .148, d, .055, 2, 'fabric', shade(O_, .84 + .2*r.random()), j == 0, 0, 0, .012); bx(x, j*.140 + .05, d/2 + .002, .30, .05, .002, 'plain', (.20, .36, .50), faces='+z') if j < 5 else None
@kind
def bricks():
    r = np.random.default_rng(93)
    for j in range(8):
        for i in range(5):
            for k in range(3):
                if j == 7 and (i + k) % 3: continue
                if j == 6 and r.random() < .25: continue
                if 0 < k < 2 and 0 < i < 4 and j < 5: continue
                with at(-.48 + i*.24 + (r.random() - .5)*.02, j*.10, -.235 + k*.235 + (r.random() - .5)*.02, (r.random() - .5)*.10): bx(0, 0, 0, .222, .094, .215, 'concrete', shade((.78, .42, .30), .74 + .46*r.random()), faces='+x-x+z-z+y')
@kind
def mixer():
    t = O_; [tyre(-.28, .22, s*.36, .22, .07, n=14) for s in (-1, 1)]; pipe([(-.28, .22, -.36), (-.28, .22, .36)], .02, 'metal', DK, 6); [pipe([(-.28, .22, s*.22), (.50, .05, s*.22), (.50, .02, s*.22)], .025, 'metal', shade(t, .8), 6) for s in (-1, 1)]; [pipe([(-.10, .20, s*.30), (0, .86, s*.36)], .03, 'metal', shade(t, .8), 7) for s in (-1, 1)]; [pipe([(.24, .12, s*.24), (0, .86, s*.36)], .025, 'metal', shade(t, .8), 7) for s in (-1, 1)]; bx(-.36, .42, 0, .26, .32, .30, 'metal', shade(t, .9), .02, under=True)
    with at(.02, .86, 0, PI/2, tilt=.95): turn([(.10, -.36), (.24, -.32), (.34, -.14), (.345, .08), (.24, .34), (.22, .40), (.235, .41)], 'metal', t, 22, cap=False); lathe(0, 0, [(.235, .41), (.21, .38), (.30, .06), (.20, -.20), (.02, -.24)][::1], 'metal', (.42, .41, .39), 18); lathe(0, 0, [(.345, -.06), (.375, -.05), (.375, .0), (.345, .01)], 'metal', DK, 24); lid(0, -.36, 0, .10, 'metal', t, 10)
@kind
def scaff():
    t = O_
    for x in (-1.16, 1.16):
        for z in (-.48, .48): pipe([(x, 0, z), (x, 2.02, z)], .022, 'metal', t, 7); cy(x, 0, z, .05, .012, 'metal', DK, 8)
        [pipe([(x, y, -.48), (x, y, .48)], .018, 'metal', t, 6, cap=False) for y in (.45, .95, 1.45, 1.90)]
    for z in (-.48, .48): pipe([(-1.16, .25, z), (1.16, 1.55, z)], .014, 'metal', GREY, 5); pipe([(-1.16, 1.55, z), (1.16, .25, z)], .014, 'metal', GREY, 5); pipe([(-1.16, 1.62, z), (1.16, 1.62, z)], .018, 'metal', t, 6)
    [bx(0, 1.64, -.34 + i*.23, 2.40, .035, .21, 'plank', shade((.72, .56, .40), .84 + .2*((i*7) % 3)/2), under=True) for i in range(4)]; turn([(.10, 1.675), (.14, 1.69), (.15, 1.93)], 'plain', (.16, .16, .17), 14, .70, .10, cap=False); disc(.70, 1.90, .10, .145, 'concrete', (.60, .59, .56), 14)
# ---------------------------------------------------------------- the roof with the washing
def washing(lay, t, seed):
    r = np.random.default_rng(seed); [pipe([(s*1.38, 0, 0), (s*1.38, 2.08, 0)], .022, 'metal', GREY, 7) for s in (-1, 1)]; line = lambda x: 2.02 - .05*(1 - (x/1.38)**2); pipe([(x, line(x), 0) for x in np.linspace(-1.38, 1.38, 9)], .004, 'plain', (.84, .84, .78), 4)
    for x0, x1, h in ((-1.22, -.04, 1.72), (.10, 1.24, 1.60)):
        n = 15; ys = [0, .33, .70, 1.]; ph = r.random()*6
        def q(i, j): x = x0 + (x1 - x0)*i/n; k = ys[j]; return (x + .01*math.sin(i*1.7 + ph), line(x) - h*k + .02*k*math.sin(i*.9), (.02 + .075*k)*math.sin(i*1.05 + ph) + .03*k*math.sin(i*.37 + 2*ph))
        with twice():
            for i in range(n):
                for j in range(3): s0, s1 = [.80 + .20*math.cos(m*1.05 + ph - 1.1) for m in (i, i + 1)]; p = [q(i, j + 1), q(i + 1, j + 1), q(i + 1, j), q(i, j)]; u0, u1, v0, v1 = (x1 - x0)*i/n, (x1 - x0)*(i + 1)/n, -h*ys[j + 1], -h*ys[j]; quad(p, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], [(0, 0), (.08, 0), (.08, .6), (0, .6)], chart(.08, .6, 6., .6), [shade(t, s0)[:3] + t[3:], shade(t, s1)[:3] + t[3:], shade(t, s1)[:3] + t[3:], shade(t, s0)[:3] + t[3:]], L[lay])
        [bx(x, line(x) - .03, 0, .012, .06, .024, 'plain', [(.20, .44, .70), (.86, .30, .20), (.90, .74, .20)][k % 3], under=True) for k, x in enumerate(np.linspace(x0 + .05, x1 - .05, 4))]
@kind
def sheets(): washing('print1', (.96, .90, .90), 95)
@kind
def sheets__stripe(): washing('print2', (.42, .56, .74), 96)
@kind
def sheets__check(): washing('print3', (.74, .40, .34), 97)
@kind
def sheets__plain(): washing('fabric', (.93, .92, .88), 98)
@kind
def acunit():
    t = O_; bx(0, .04, 0, .86, .66, .36, 'metal', t, .016, 2, under=True); [bx(x, 0, 0, .05, .05, .38, 'metal', DK) for x in (-.32, .32)]; knob(-.12, .37, .175, .27, .006, 'plain', INK, 24)
    with at(-.12, .37, .190, lie='z'): [pipe(ring_(r, 0, 20), .004, 'metal', shade(t, .8), 4, close=True) for r in (.07, .13, .19, .25)]; [blade((0, -.006, 0), a, 0, .20, .10, 0, (.34, .36, .38), 2, .1) for a in (0, 2.1, 4.2)]; cy(0, -.01, 0, .035, .02, 'metal', DK, 10)
    [bx(.31, .14 + i*.05, .181, .18, .014, .006, 'metal', shade(t, .8), under=True) for i in range(10)]; pipe([(.43, .16, -.06), (.47, .16, -.06), (.47, .02, -.06)], .014, 'plain', INK, 6)
# ---------------------------------------------------------------- the office
@kind
def odesk():
    t = O_; bx(0, .72, 0, 1.50, .035, .76, 'grain', t, .010, under=True); bx(0, .18, .30, 1.38, .54, .02, 'grain', shade(t, .88), under=True); [bx(s*.72, 0, 0, .035, .72, .70, 'grain', shade(t, .95), .004) for s in (-1, 1)]; bx(-.48, .10, -.04, .42, .62, .58, 'grain', shade(t, .9), under=True)
    with at(0, 0, 0, PI): [front(.48, .11 + i*.20, .33, .41, .195, t=t, pull='bar') for i in range(3)]; bx(-.05, .755, .05, .22, .014, .16, 'plain', INK, .006); bx(-.05, .765, .05, .05, .12, .03, 'plain', INK); bx(-.05, .86, .06, .54, .34, .035, 'plain', INK, .010, under=True); pict('desk1', -.31, .21, .875, 1.185, .0785, 210); bx(-.05, .756, .24, .42, .018, .13, 'plain', (.18, .18, .19), .006); round_(.24, .756, .24, .06, .028, .10, .012, 1, 'plain', (.18, .18, .19), False, 0, 0, 0)
    with size(.14): [bx(.48, .755 + i*.032, .02 + .01*(i % 2), .24, .030, .32, 'card', [(.74, .58, .40), (.60, .30, .24), (.36, .46, .42)][i % 3], .004) for i in range(6)]; cup(-.52, .755, .12, (.70, .22, .18))
@kind
def files():
    t = O_; bx(0, .02, -.012, .50, 1.34, .58, 'metal', shade(t, .8), .008, under=True)
    for i in range(4): bx(0, .035 + i*.328, .285, .475, .315, .022, 'metal', t, .006, under=True); bx(0, .22 + i*.328, .300, .15, .022, .016, 'metal', STEEL, .004, under=True); bx(0, .27 + i*.328, .2975, .12, .045, .002, 'plain', CRM, faces='+z')
    with size(.1): [bx(-.08 + k*.01, 1.36 + k*.03, -.03, .30, .028, .36, 'card', [(.76, .60, .42), (.60, .30, .24)][k % 2], .004) for k in range(3)]
@kind
def meet():
    t = O_; round_(0, .715, 0, 3.0, .045, 1.16, .02, 2, 'grain', t, True, 0, 0, 0); [bx(s*.95, .06, 0, .10, .66, .70, 'grain', shade(t, .85), .010) for s in (-1, 1)]; [bx(s*.95, 0, 0, .18, .06, .86, 'grain', shade(t, .7), .008) for s in (-1, 1)]; bx(0, .34, 0, 1.9, .16, .03, 'grain', shade(t, .85), under=True); r = np.random.default_rng(99)
    with size(.13): [(bx(-1.10 + i*.73, .76, s*.36, .21, .004, .29, 'plain', (.94, .93, .89)), turn([(.030, .76), (.033, .77), (.033, .92), (.014, .96), (.014, .985)], 'plain', (.66, .78, .84), 9, -1.10 + i*.73 + .22, s*.34)) for i in range(4) for s in (-1, 1) if r.random() > .15]; bx(1.28, .76, 0, .20, .09, .14, 'plain', INK, .02)
@kind
def speakerh(): # a horn on the wall that never stops talking
    bx(0, .18, -.22, .12, .16, .03, 'metal', DK, .004, under=True); pipe([(0, .25, -.21), (0, .25, -.10)], .016, 'metal', DK, 6)
    with at(0, .25, -.12, lie='z'): turn([(.060, 0), (.065, .01), (.065, .08), (.050, .09), (.055, .12), (.10, .20), (.17, .27), (.25, .32), (.255, .33)], 'metal', O_, 22, cap=False); lathe(0, 0, [(.255, .33), (.23, .315), (.15, .25), (.08, .17), (.03, .12)], 'metal', shade(O_, .7), 22); lid(0, 0, 0, .06, 'metal', O_, 12); turn([(.02, .12), (.045, .14), (.05, .20), (.03, .24)], 'metal', shade(O_, .9), 12)
@kind
def sideboard_(): pass
KIT.pop('sideboard')
# ---------------------------------------------------------------- lamps. What shines has glow 255 and goes out with its lamp
TUBE, WARM = (.96, 1., .97), (1., .84, .56)
@kind
def tubel(): # hangs with its back to the ceiling
    bx(0, .045, 0, 1.24, .055, .07, 'metal', (.86, .87, .86), .006, under=True)
    with at(-.585, .028, 0, lie='x'): lathe(0, 0, [(.017, 0), (.017, 1.17)], 'plain', TUBE, 8, g=255)
    [bx(s*.60, .004, 0, .03, .05, .045, 'plain', (.84, .85, .84), .004, under=True) for s in (-1, 1)]; bx(.30, .035, .036, .05, .02, .012, 'plain', (.80, .80, .78))
@kind
def strip(): # a flat lamp of an office: two tubes behind a pane
    bx(0, .02, 0, 1.24, .08, .30, 'metal', (.88, .89, .88), .008, under=True); flat([(-.58, .0185, -.115), (.58, .0185, -.115), (.58, .0185, .115), (-.58, .0185, .115)], 'plain', TUBE, g=235); [bx(-.5 + i*.10, .006, 0, .004, .012, .23, 'plain', (.80, .82, .82), under=True) for i in range(11)]; [bx(0, .004, z, 1.18, .016, .01, 'metal', (.86, .87, .86), under=True) for z in (-.12, 0, .12)]
@kind
def bulb(): pipe([(0, .50, 0), (.006, .30, 0), (0, .135, 0)], .005, 'plain', INK, 5, cap=False); cy(0, .475, 0, .04, .025, 'plain', (.84, .82, .76), 10, .006, under=True); turn([(.021, .085), (.021, .135), (.012, .145)], 'plain', INK, 10); ball(0, .050, 0, .038, .042, .038, 'plain', WARM, 12, 8, g=255); lathe(0, 0, [(.022, .080), (.020, .088)], 'metal', BRASS, 10)
@kind
def cfan(): # turns slowly when there is power
    t = O_; pipe([(0, .10, 0), (0, .42, 0)], .014, 'metal', shade(t, .8), 7); turn([(.03, .36), (.07, .40), (.075, .42)], 'metal', t, 14); turn([(.04, 0), (.10, .015), (.12, .05), (.115, .09), (.05, .115)], 'metal', t, 18); lid(0, 0, 0, .04, 'metal', BRASS, 12)
    for a in (0, 2.0944, 4.1888):
        with at(0, .045, 0, a): bx(.15, 0, 0, .12, .010, .04, 'metal', shade(t, .7), under=True); flat([(.19, .006, .06), (.64, .010, .075), (.64, -.006, -.065), (.19, .0, -.05)], 'metal', t); flat([(.19, -.001, -.05), (.64, -.007, -.065), (.64, .009, .075), (.19, .005, .06)], 'metal', shade(t, .8))
@kind
def redl(): # the lamp that stays when all others are gone
    bx(0, 0, -.06, .18, .25, .035, 'metal', GREY, .008, under=True); lathe(0, 0, [(.0, 0)], 'plain', DK, 3) if False else None
    with at(0, .125, -.045, lie='z'): turn([(.062, 0), (.064, .05), (.050, .085), (.02, .10)], 'plain', (1., .16, .10), 14, g=255); [pipe([(.072*math.cos(a), 0, .072*math.sin(a)), (.072*math.cos(a), .06, .072*math.sin(a)), (.03*math.cos(a), .115, .03*math.sin(a)), (0, .118, 0)], .004, 'metal', DK, 4) for a in np.linspace(0, 6.283, 7)[:-1]]; pipe(ring_(.072, .05, 14), .004, 'metal', DK, 4, close=True)
@kind
def sodium(): bx(0, .12, 0, .36, .12, .20, 'metal', GREY2, .02, 2, under=True); frus(-.14, .14, -.09, .09, .05, -.17, .17, -.11, .11, .12, 'metal', (.34, .35, .36)); flat([(-.125, .049, -.08), (.125, .049, -.08), (.125, .049, .08), (-.125, .049, .08)], 'plain', (1., .72, .34), g=255); pipe([(0, .24, 0), (0, .30, 0)], .02, 'metal', DK, 6)
@kind
def fairy(): # a string of small lamps, half of them still work
    pts = [(-1.5 + 3*i/18, .36 - .20*math.sin(PI*(i % 6)/6), .0) for i in range(19)]; pipe(pts, .004, 'plain', (.10, .22, .12), 4); cs = [(1., .30, .20), (1., .78, .30), (.36, .86, .46), (.40, .62, 1.), (1., .44, .72)]; [(cy(x, y - .030, z, .007, .028, 'plain', (.10, .22, .12), 5), ball(x, y - .045, z, .014, .020, .014, 'plain', cs[i % 5], 6, 4, g=255 if (i*7) % 5 else 0)) for i, (x, y, z) in enumerate(pts)]
@kind
def chand():
    pipe([(0, .55, 0), (0, 1.0, 0)], .010, 'metal', GOLD2, 6); turn([(.02, .14), (.06, .20), (.03, .28), (.09, .36), (.04, .46), (.05, .54), (.02, .58)], 'metal', GOLD2, 14); ball(0, .12, 0, .035, lay='metal', t=GOLD2, n=8, m=5); r = np.random.default_rng(101)
    for i in range(8): a = i*PI/4; c, s = math.cos(a), math.sin(a); pipe(bend((.06*c, .36, .06*s), (.34*c, .16, .34*s), (.48*c, .42, .48*s), 7), .010, 'metal', GOLD2, 5); turn([(.03, .42), (.05, .435), (.05, .445)], 'metal', GOLD2, 8, .48*c, .48*s); cy(.48*c, .445, .48*s, .013, .07, 'plain', (.96, .93, .84), 7); ball(.48*c, .545, .48*s, .020, .036, .020, 'plain', WARM, 7, 5, g=255); [ball(q*c, .36 - .18*math.sin(PI*(q - .08)/.42), q*s, .012, .018, .012, 'plain', (.94, .95, .96), 5, 3, g=60) for q in (.18, .28, .38)]; [ball(.48*c, .40 - k*.035, .48*s, .010, .015, .010, 'plain', (.94, .95, .96), 5, 3, g=60) for k in range(3)]
@kind
def exitl(): bx(0, 0, 0, .50, .20, .05, 'plain', (.84, .86, .84), .006, under=True); pict('exitg', -.235, .235, .010, .190, .0262, 240)
# ---------------------------------------------------------------- locks
@kind
def fusebox():
    bx(0, 0, -.05, .72, 1.0, .10, 'metal', O_, .008, under=True); bx(0, .04, .002, .64, .92, .004, 'plain', (.13, .14, .15), faces='+z')
    with at(-.36, 0, .0, -1.9): bx(.36, .0, 0, .72, 1.0, .018, 'metal', O_, .006, under=True); pict('hv', .26, .46, .55, .75, .0105, 0)
    for i in range(2): x = -.15 + i*.30; bx(x, .40, .012, .14, .30, .02, 'plain', (.88, .86, .78), .008, under=True); [bx(x, y, .035, .05, .045, .03, 'metal', BRASS, .004, under=True) for y in (.42, .635)]
    [bx(-.22 + i*.11, .80, .014, .06, .10, .024, 'plain', INK, .006, under=True) for i in range(5)]; [bx(-.22 + i*.11, .85, .030, .03, .035, .014, 'plain', (.20, .44, .70), .003, under=True) for i in range(5)]; [pipe([(-.15 + i*.30, .40, .01), (-.15 + i*.28, .22, .02), (-.05 + i*.10, .10, .01), (-.05 + i*.10, .04, 0)], .012, 'plain', [(.70, .14, .10), (.12, .12, .13)][i], 5) for i in range(2)]
@kind
def keypad(): bx(0, 0, -.008, .16, .24, .044, 'metal', DK, .010, 2, under=True); pict('keypad', -.070, .070, .012, .228, .0145, 200)
@kind
def lever(): bx(0, .05, -.06, .24, .40, .08, 'metal', GREY2, .010, under=True); bx(0, .10, -.018, .05, .30, .006, 'plain', INK, faces='+z'); pict('hv', -.10, -.05, .36, .41, -.0175, 0)
@kind
def leverh(): # the arm of it: turns around its foot
    pipe([(0, 0, 0), (0, .02, .07), (0, .20, .10)], .014, 'metal', STEEL, 7); pipe([(0, .18, .098), (0, .30, .114)], .022, 'plain', (.76, .14, .10), 9)
    with at(-.03, 0, 0, lie='x'): cy(0, 0, 0, .030, .06, 'metal', DK, 12, .006)
@kind
def pipes():
    for y, z, r, t in ((.22, -.06, .085, O_), (.30, .12, .045, GREY), (.14, .13, .030, (.20, .34, .50))):
        with at(-1.5, y, z, lie='x'): lathe(0, 0, [(r, 0), (r, 3.0)], 'metal', t, 12); [lathe(0, 0, [(r, q), (r*1.35, q), (r*1.35, q + .05), (r, q + .05)], 'metal', shade(t, .8), 12) for q in (.72, 2.2)] if r > .06 else None
    [pipe([(x, .40, -.16), (x, .09, -.16), (x, .09, .18), (x, .40, .18)], .010, 'metal', DK, 5) for x in (-.95, .95)]
# ---------------------------------------------------------------- doors: the hinge at x = 0, the leaf goes to +x, its front looks to +z. 1.2 wide, 2.15 high
def handle(x, t=STEEL):
    for s in (-1, 1):
        with at(0, 0, 0, 0 if s > 0 else PI): X = x if s > 0 else -x; bx(X, .98, .026, .045, .20, .008, 'metal', t, .003, under=True); pipe([(X, 1.08, .028), (X, 1.08, .065), (X - .12*(1 if x > 0 else -1)*s, 1.08, .068)], .010, 'metal', t, 6)
@kind
def dwood():
    t = (.50, .31, .20); bx(.6, .01, 0, 1.18, 2.13, .045, 'grain', t, .004, under=True, rot=1)
    for s in (-1, 1):
        with at(.6, 0, 0, 0 if s > 0 else PI): [bx(x, y, .0235, .42, h, .010, 'grain', shade(t, 1.12), .005, under=True, rot=1) for x in (-.27, .27) for y, h in ((.16, .62), (.90, .36), (1.38, .60))]
    handle(1.10); [cy(-.004, y, .016, .012, .10, 'metal', BRASS, 7) for y in (.25, 1.05, 1.80)]
@kind
def dsteel():
    t = (.40, .47, .45); bx(.6, .01, 0, 1.18, 2.13, .050, 'worn', t, .005, under=True); [[bx(.6, y, s*.027, 1.06, .05, .010, 'metal', shade(t, .85), .003, under=True) for y in (.12, 1.16, 1.98)] for s in (-1, 1)]
    for s in (-1, 1):
        with at(.6, 0, 0, 0 if s > 0 else PI): bx(0, 1.36, .026, .34, .44, .006, 'plain', (.10, .12, .12), .002, under=True); [bx(-.12 + i*.08, 1.36, .032, .008, .44, .004, 'metal', GREY) for i in range(4)]; [bx(-.40 + i*.20, .30 + .06*(i % 2), .0262, .002, .001, .001, 'plain', INK) for i in range(0)]
    for s in (-1, 1): pipe([(1.08, .90, s*.028), (1.08, .90, s*.07), (1.08, 1.14, s*.07), (1.08, 1.14, s*.028)], .012, 'metal', STEEL, 6)
@kind
def dglass(): # layer 62 is drawn as glass: see things.js
    t = (.20, .22, .24); [bx(x, .01, 0, .07, 2.13, .045, 'metal', t, .004, under=True) for x in (.045, 1.155)]; [bx(.6, y, 0, 1.06, h, .045, 'metal', t, .004, under=True) for y, h in ((.01, .20), (1.00, .05), (2.05, .09))]
    for s in (-1, 1): rect('+z' if s > 0 else '-z', s*.006, *( (.08, 1.12) if s > 0 else (-1.12, -.08)), .21, 2.05, 'cut', (.34, .44, .44)); pipe([(1.08, .84, s*.022), (1.08, .84, s*.07), (1.08, 1.30, s*.07), (1.08, 1.30, s*.022)], .013, 'metal', STEEL, 7)
@kind
def ddouble(): # one half of a pair, one metre wide
    t = (.44, .12, .14); bx(.5, .01, 0, .985, 2.13, .050, 'leather', t, .005, under=True)
    for s in (-1, 1):
        with at(.5, 0, 0, 0 if s > 0 else PI): [knob(-.36 + i*.18, .30 + j*.30, .025, .015, .008, 'metal', GOLD2, 4) for i in range(5) for j in range(6) if not (i == 2 and j == 4)]; bx(0, .02, .0255, .96, .20, .004, 'metal', GOLD2, .001, under=True); knob(0, 1.62, .025, .13, .012, 'metal', GOLD2, 18); knob(0, 1.62, .037, .105, .002, 'plain', (.12, .14, .14), 18); pipe([((.40 if s > 0 else -.40), .86, .026), ((.40 if s > 0 else -.40), .86, .075), ((.40 if s > 0 else -.40), 1.26, .075), ((.40 if s > 0 else -.40), 1.26, .026)], .014, 'metal', GOLD2, 7)
@kind
def dshutter(): # rolls up: a curtain of steel laths
    t = (.58, .60, .60); n = 24
    for i in range(n):
        y0, y1 = 2.15*i/n, 2.15*(i + 1)/n; ym = (y0 + y1)/2
        for s in (-1, 1):
            X = (0., 1.2) if s > 0 else (1.2, 0.); flat([(X[0], y0, s*.008), (X[1], y0, s*.008), (X[1], ym, s*.030), (X[0], ym, s*.030)], 'metal', t); flat([(X[0], ym, s*.030), (X[1], ym, s*.030), (X[1], y1, s*.008), (X[0], y1, s*.008)], 'metal', shade(t, .86))
    bx(.6, 0, 0, 1.2, .07, .06, 'metal', shade(t, .7), .006, under=True); [bx(.6 + s*.0, .05, s*.034, .16, .06, .012, 'metal', DK, .004, under=True) for s in (-1, 1)]
@kind
def droof(): # the last one
    t = (.60, .18, .12); bx(.6, .01, 0, 1.18, 2.13, .055, 'worn', t, .005, under=True)
    for s in (-1, 1):
        with at(.6, 0, 0, 0 if s > 0 else PI): bx(0, .96, .034, 1.02, .09, .05, 'metal', GREY2, .010, under=True); [bx(x, .94, .045, .10, .13, .06, 'metal', DK, .008, under=True) for x in (-.46, .46)]; bx(0, 1.40, .0285, .80, .34, .003, 'plain', (.90, .87, .78), .001, under=True); [bar((-.30 + i*.15, 1.45, .031), (-.22 + i*.15, 1.69, .031), .05, 'plain', (.82, .60, .12)) for i in range(5)]
def frame_(w, t, lay='grain', d=.24): # around a door: the opening is w wide and 2.15 high, in the middle
    [bx(s*(w/2 + .045), 0, 0, .10, 2.20, d, lay, t, .006, under=True, rot=1) for s in (-1, 1)]; bx(0, 2.145, 0, w + .19, .10, d, lay, t, .006, under=True)
@kind
def fwood(): frame_(1.2, (.38, .23, .15))
@kind
def fsteel(): frame_(1.2, (.34, .38, .37), 'metal')
@kind
def fdouble(): frame_(2.0, (.50, .36, .18))
@kind
def fshutter(): frame_(1.2, (.44, .46, .46), 'metal'); [(bx(0, 2.15, s*.20, 1.40, .30, .22, 'metal', (.48, .50, .50), .02, 2, under=True)) for s in (-1,)]
# ---------------------------------------------------------------- what one can pick up
@kind
def ibattery():
    for i in range(2):
        with at(-.032 + i*.066, 0, 0): turn([(.027, 0), (.029, .004), (.029, .098), (.027, .102)], 'plain', (.14, .15, .17), 14); lathe(0, 0, [(.0295, .070), (.0295, .100)], 'plain', (.90, .66, .18), 14); cy(0, .102, 0, .010, .010, 'metal', STEEL, 8, .002); label(0, 0, .0297, .012, .066, 'cell', 2, 12)
@kind
def itea(): turn([(.046, 0), (.050, .005), (.050, .20), (.040, .215), (.040, .225)], 'metal', (.60, .18, .15), 18); turn([(.043, .222), (.046, .228), (.046, .285), (.040, .295)], 'plain', (.84, .82, .76), 18); lathe(0, 0, [(.0505, .02), (.0515, .022), (.0515, .034), (.0505, .036)], 'metal', STEEL, 18); pipe([(.046, .19, 0), (.082, .18, 0), (.084, .08, 0), (.048, .06, 0)], .008, 'plain', INK, 6)
@kind
def icracker(): bx(0, 0, 0, .17, .10, .11, 'plain', (.84, .20, .14), .003, under=True); pict('bomb', -.083, .083, .004, .096, .0558, 0); [cy(-.055 + i*.022, .10, -.02 + .018*(i % 2), .008, .05, 'plain', [(.84, .16, .12), (.90, .60, .12), (.16, .46, .26)][i % 3], 7, .002) for i in range(6)]; [pipe([(-.055 + i*.022, .15, -.02 + .018*(i % 2)), (-.05 + i*.022, .172, -.01 + .018*(i % 2))], .0016, 'plain', (.60, .56, .46), 3) for i in range(6)]
@kind
def iaid(): bx(0, 0, 0, .28, .19, .09, 'plain', (.92, .93, .91), .012, 2, under=True); pict('aid', -.09, .09, .022, .168, .0458, 0); pipe([(-.05, .19, 0), (-.045, .216, 0), (.045, .216, 0), (.05, .19, 0)], .007, 'plain', INK, 6); [bx(s*.09, .168, .047, .035, .026, .008, 'metal', STEEL, .003, under=True) for s in (-1, 1)]
@kind
def ikey(): # with a wooden tag
    g = (.88, .66, .26)
    with at(0, .008, 0, lie='z'): pipe(ring_(.026, 0, 14, 0, -.05), .006, 'metal', g, 6, close=True); pipe([(0, 0, -.024), (0, 0, .070)], .006, 'metal', g, 7); [bx(.012, -.004, z, .020, .008, .010, 'metal', g, under=True) for z in (.046, .062)]; pipe(ring_(.016, 0, 10, 0, -.088), .0025, 'metal', STEEL, 4, close=True)
    bx(.018, .004, -.0, .0, .0, .0, 'plain', g) if False else None; bx(0, .002, .125 if False else 0, .001, .001, .001, 'plain', g)
    with at(-.03, .004, .115, .4): bx(0, 0, 0, .045, .010, .085, 'grain', (.70, .46, .28), .003)
@kind
def ifuse():
    with at(-.065, .026, 0, lie='x'): turn([(.018, 0), (.022, .003), (.022, .028)], 'metal', BRASS, 12, cap=False); turn([(.018, .026), (.018, .104)], 'plain', (.90, .88, .80), 12, cap=False); turn([(.022, .102), (.022, .127), (.018, .130)], 'metal', BRASS, 12); lid(0, 0, 0, .018, 'metal', BRASS, 12); lathe(0, 0, [(.0183, .050), (.0183, .080)], 'plain', (.74, .16, .12), 12)
# ---------------------------------------------------------------- what the neighbours carry
@kind
def stick(): pipe([(0, -.55, 0), (0, .05, 0), (0, .55, 0)], .016, 'grain', (.62, .42, .24), 8); cy(0, .50, 0, .0175, .055, 'metal', BRASS, 8, under=True); cy(0, -.56, 0, .0175, .04, 'metal', BRASS, 8, under=True)
@kind
def mega(): # the bell of a loudspeaker, its grip at the middle
    with at(0, .06, -.10, lie='z'): turn([(.040, 0), (.046, .01), (.046, .10), (.040, .12), (.050, .18), (.085, .28), (.125, .36), (.130, .37)], 'plain', (.88, .88, .84), 20, cap=False); lathe(0, 0, [(.130, .37), (.115, .35), (.05, .20), (.02, .14)], 'plain', (.24, .24, .25), 20); lathe(0, 0, [(.131, .345), (.134, .350), (.134, .372), (.131, .376)], 'plain', (.74, .14, .10), 20); lid(0, 0, 0, .040, 'plain', INK, 12)
    bx(0, -.06, -.02, .030, .11, .036, 'plain', INK, .010, 2, under=True)
@kind
def ghanti(): turn([(.050, -.10), (.052, -.095), (.036, -.07), (.030, -.045), (.012, -.028)], 'metal', BRASS, 16); lid(0, -.098, 0, .046, 'metal', shade(BRASS, .5), 12); pipe([(0, -.03, 0), (0, .07, 0)], .012, 'grain', WOOD2, 8); ball(0, .078, 0, .016, lay='metal', t=BRASS, n=8, m=5)
@kind
def receipt(): bx(0, 0, 0, .16, .018, .24, 'plain', (.84, .80, .66), .002, under=True); bx(0, .018, -.10, .162, .003, .05, 'plain', (.24, .30, .52)); [bx(-.01, .0184, -.04 + i*.03, .11, .0006, .006, 'plain', (.40, .40, .46), faces='+y') for i in range(5)]
@kind
def trumpet(): # looks forward, held at the valves
    with at(0, 0, -.22, lie='z'): turn([(.010, 0), (.012, .006), (.006, .03), (.007, .32), (.012, .40), (.028, .46), (.055, .495), (.062, .50)], 'metal', (.90, .68, .28), 16, cap=False); lathe(0, 0, [(.062, .50), (.05, .488), (.02, .44), (.008, .38)], 'metal', (.60, .42, .16), 16)
    pipe([(0, 0, .0), (0, -.07, .02)] + bend((0, -.07, .02), (0, -.10, .02), (0, -.10, -.02), 5)[1:] + [(0, -.10, -.10)] + bend((0, -.10, -.10), (0, -.10, -.15), (0, -.05, -.15), 5)[1:] + [(0, -.02, -.12)], .006, 'metal', (.90, .68, .28), 6); [cy(0, -.085, -.05 + i*.032, .013, .115, 'metal', (.92, .72, .32), 9, .003, under=True) for i in range(3)]
@kind
def bassd(): # the big drum hangs in front of its player and looks to the side
    with at(-.17, 0, 0, lie='x'): lathe(0, 0, [(.31, 0), (.315, .01), (.315, .33), (.31, .34)], 'plain', (.58, .10, .12), 24); lid(0, .004, 0, .30, 'leather', (.90, .86, .76), 24); disc(0, .336, 0, .30, 'leather', (.90, .86, .76), 24); [lathe(0, 0, [(.316, y), (.328, y + .004), (.328, y + .026), (.316, y + .03)], 'metal', GOLD2, 24) for y in (0, .31)]; [pipe([(.325*math.cos(a), .03, .325*math.sin(a)), (.325*math.cos(a + .2), .31, .325*math.sin(a + .2))], .005, 'plain', CRM, 4) for a in np.linspace(0, 6.283, 13)[:-1]]
@kind
def saxo():
    g = (.90, .68, .28); pipe(bend((0, .30, -.10), (0, .28, .0), (0, .22, .0), 5), .009, 'metal', g, 7); pipe([(0, .22, 0), (0, -.16, .03)], .018, 'metal', g, 9, taper=.030, cap=False); pipe(bend((0, -.16, .03), (0, -.28, .05), (0, -.20, .13), 7), .031, 'metal', g, 9, taper=.042, cap=False)
    with at(0, -.20, .13, tilt=.30): turn([(.042, 0), (.050, .06), (.078, .13), (.082, .135)], 'metal', g, 16, cap=False); lathe(0, 0, [(.082, .135), (.045, .05), (.02, .01)], 'metal', shade(g, .6), 14)
    [knob(.0, .14 - i*.05, .022, .011, .010, 'metal', (.94, .80, .46), 8) for i in range(6)]
@kind
def rag(): bx(0, 0, 0, .30, .004, .22, 'fabric', (.70, .30, .26))
# ---------------------------------------------------------------- the way out
@kind
def heli(): # a small rescue helicopter, its nose to +z, the rotor apart
    W2, R2, GL = (.90, .90, .88), (.78, .16, .10), (.08, .11, .13); ring = lambda z, w, y0, y1, k=.7: [(w*k, y0, z), (w, y0 + (y1 - y0)*.25, z), (w, y0 + (y1 - y0)*.55, z), (w*.82, y0 + (y1 - y0)*.85, z), (w*.4, y1, z), (-w*.4, y1, z), (-w*.82, y0 + (y1 - y0)*.85, z), (-w, y0 + (y1 - y0)*.55, z), (-w, y0 + (y1 - y0)*.25, z), (-w*k, y0, z)]; rows = [ring(2.05, .12, .95, 1.15), ring(1.90, .45, .70, 1.45), ring(1.50, .72, .58, 1.85), ring(.95, .86, .52, 2.12), ring(.30, .90, .50, 2.22), ring(-.60, .88, .52, 2.22), ring(-1.25, .60, .80, 2.12), ring(-1.80, .24, 1.35, 1.95), ring(-3.6, .12, 1.62, 1.90), ring(-3.9, .07, 1.68, 1.86)]
    def skin(i, j): glass = (i <= 2 and j in (2, 3, 4, 5, 6)) or (i == 3 and j in (2, 6)) or (i == 4 and j in (2, 6)); return ('plain', GL, 0) if glass else ('plain', R2 if j in (0, 1, 7, 8, 9) or i > 6 else W2, 0)
    with shiny(2): hull(rows, 'plain', skin)
    for s in (-1, 1): pipe(bend((s*.92, .12, 1.7), (s*.92, .02, 1.5), (s*.92, .02, 1.2), 4) + [(s*.92, .02, -1.2)], .035, 'metal', GREY2, 7); [pipe([(s*.50, .60, z), (s*.92, .03, z)], .026, 'metal', GREY2, 6) for z in (.8, -.7)]
    cy(0, 2.20, -.10, .16, .18, 'metal', GREY, 12, .03); cy(0, 2.36, -.10, .05, .22, 'metal', STEEL, 10); bx(0, 2.05, -.75, .5, .22, .9, 'plain', W2, .08, 2, under=True); loft([(-3.95, [(-.03, 1.70), (.03, 1.70), (.03, 2.60), (-.03, 2.60)]), (-3.45, [(-.03, 1.70), (.03, 1.70), (.03, 1.95), (-.03, 1.95)])], 'plain', R2); bx(0, 1.72, -3.55, 1.1, .03, .28, 'plain', W2, .01, under=True); knob(.0, .92, 1.98, .07, .05, 'plain', (1., .97, .86), 12, g=255); ball(0, .48, 0, .05, lay='plain', t=(1., .12, .08), n=8, m=5, g=255)
    with at(.09, 2.10, -3.85, PI/2): knob(0, 0, 0, .05, .06, 'metal', STEEL, 8); [bar((0, 0, .05), (.42*math.cos(a), .42*math.sin(a), .05), .06, 'metal', DK, d=.012) for a in (.4, 3.54)]
@kind
def rotor(): cy(0, 0, 0, .09, .10, 'metal', STEEL, 12, .02, under=True); [bx_ for bx_ in ()]; [(lambda a: (flat([(.10*math.cos(a) + .06*math.sin(a), .06, .10*math.sin(a) - .06*math.cos(a)), (.10*math.cos(a) - .06*math.sin(a), .05, .10*math.sin(a) + .06*math.cos(a)), (4.2*math.cos(a) - .12*math.sin(a), .03, 4.2*math.sin(a) + .12*math.cos(a)), (4.2*math.cos(a) + .12*math.sin(a), .06, 4.2*math.sin(a) - .12*math.cos(a))], 'plain', (.16, .16, .17)), flat([(.10*math.cos(a) + .06*math.sin(a), .058, .10*math.sin(a) - .06*math.cos(a)), (.10*math.cos(a) - .06*math.sin(a), .048, .10*math.sin(a) + .06*math.cos(a)), (4.2*math.cos(a) - .12*math.sin(a), .028, 4.2*math.sin(a) + .12*math.cos(a)), (4.2*math.cos(a) + .12*math.sin(a), .058, 4.2*math.sin(a) - .12*math.cos(a))][::-1], 'plain', (.16, .16, .17))))(a) for a in (0, 2.0944, 4.1888)]
EXTRA = [k for k in KIT if k[0] in 'dfi' and k not in ('drip', 'dresser', 'drawers', 'dining', 'dish', 'degh', 'drum', 'dchair', 'files', 'frame', 'fairy', 'fusebox', 'iron', 'desk', 'fridge', 'fan')] + ['leverh', 'stick', 'mega', 'ghanti', 'receipt', 'trumpet', 'bassd', 'saxo', 'heli', 'rotor'] # not in the list of things that stand around: they keep their own middle
