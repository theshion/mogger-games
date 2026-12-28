"""The rest of what somebody can become: the giant's room, the tiny city, the moon, the temple, the neon street, the market, the ship, the TV studios, the manor, the workshop, the gate and the trailers."""
from shape import *
from props1 import garment, flame, ribbed, cushion, tripod_, edges, potty, screen, CLOTHS, GREEN
KIT = {}
def kind(f): KIT[f.__name__.strip('_')] = f; return f
INK, IVORY = (.13, .12, .13), (.93, .89, .80)
# ---------------------------------------------------------------- the giant's room
@kind
def dice():
    round_(0, 0, 0, .82, .82, .82, .11, 3, 'plain', O_, True, 0, 0, 0); q = .20; F_ = {1: [(0, 0)], 2: [(-q, -q), (q, q)], 3: [(-q, -q), (0, 0), (q, q)], 4: [(-q, -q), (-q, q), (q, -q), (q, q)], 5: [(-q, -q), (-q, q), (q, -q), (q, q), (0, 0)], 6: [(-q, -q), (-q, 0), (-q, q), (q, -q), (q, 0), (q, q)]}
    for n, a in ((3, 0), (2, PI/2), (4, PI), (5, -PI/2)):
        with at(0, .41, 0, a):
            for u, v in F_[n]: 
                with at(u, v, .4085, lie='z'): disc(0, 0, 0, .072, 'plain', (.50, .50, .52), 14); lathe(0, 0, [(.076, -.004), (.072, .001)], 'plain', (.36, .36, .38), 14)
    for u, v in F_[6]: disc(u, .8215, v, .072, 'plain', (.50, .50, .52), 14)
CH0 = [(.33, 0), (.365, .03), (.365, .09), (.32, .13), (.33, .17), (.29, .21)]
@kind
def pawn(): turn(CH0 + [(.21, .30), (.155, .46), (.125, .66), (.12, .84), (.17, .89), (.215, .92), (.215, .95), (.13, .985)], 'grain', O_, 22, cap=False); ball(0, 1.165, 0, .225, lay='grain', t=O_, n=20, m=12)
@kind
def rook():
    turn([(r*1.08, y) for r, y in CH0] + [(.25, .30), (.21, .50), (.20, .86), (.20, 1.02), (.26, 1.07), (.29, 1.11), (.29, 1.16), (.27, 1.18), (.29, 1.36)], 'grain', O_, 22); disc(0, 1.362, 0, .20, 'grain', shade(O_, .55), 16)
    for i in range(6): lathe(0, 0, [(.20, 1.36), (.20, 1.36)][:0] or [(.29, 1.36), (.30, 1.58), (.215, 1.58), (.205, 1.36)], 'grain', O_, 5, a0=i*PI/3 + .12, a1=(i + 1)*PI/3 - .12); a0, a1 = i*PI/3 + .12, (i + 1)*PI/3 - .12; [flat((lambda c, s: [(.205*c, 1.36, .205*s), (.29*c, 1.36, .29*s), (.30*c, 1.58, .30*s), (.215*c, 1.58, .215*s)][::sg])(math.cos(-a), math.sin(-a)), 'grain', shade(O_, .85)) for a, sg in ((a0, -1), (a1, 1))]
@kind
def knight():
    turn([(r*1.08, y) for r, y in CH0] + [(.27, .27), (.255, .33), (.29, .37), (.29, .41), (.24, .44)], 'grain', O_, 22)
    side = [(-.22, .44), (.20, .44), (.22, .62), (.17, .80), (.10, .94), (.12, 1.02), (.24, 1.02), (.355, 1.08), (.385, 1.18), (.36, 1.27), (.24, 1.42), (.15, 1.60), (.10, 1.74), (.05, 1.90), (.0, 1.76), (-.08, 1.72), (-.20, 1.56), (-.29, 1.32), (-.32, 1.05), (-.29, .76)]
    with at(0, 0, 0, -PI/2): gon(side, -.13, .13, 'grain', O_); inner = [(x*.82 - .005, .44 + (y - .44)*.93 + .03) for x, y in side]; gon(inner, -.165, .165, 'grain', shade(O_, 1.03))
    for s in (-1, 1): knob(0, 0, 0, .001, .001) if False else ball(s*.168, 1.42, .11, .022, .035, .035, 'plain', shade(DARK, .7), 8, 6); ball(s*.13, 1.13, .345, .02, .02, .02, 'plain', shade(DARK, .7), 6, 4); [ball(s*.10, 1.62 - i*.155, -.155 - .045*math.sin(i*.55) - (i < 5)*.02*i, .055, .085, .06, 'grain', shade(O_, .93), 8, 5) for i in range(6)]
@kind
def spool():
    turn([(.40, 0), (.45, .03), (.45, .10), (.38, .14), (.20, .20)], 'grain', PINE, 24, cap=False); lathe(0, 0, [(.20, .19)] + [(.33 + (.018 if i % 2 else 0) + .02*math.sin(i/14*PI), .20 + i*.05) for i in range(15)] + [(.2, .91)], 'fabric', O_, 22)
    lathe(0, 0, [(.20, .90), (.38, .96), (.45, 1.0), (.45, 1.07), (.40, 1.10), (.16, 1.10), (.14, 1.05)], 'grain', PINE, 24); disc(0, 1.02, 0, .15, 'plain', BLACK, 12); pipe([(.345, .62, .10), (.40, .45, .16), (.42, .20, .10), (.43, .02, -.02)], .009, 'fabric', O_, 5)
@kind
def book():
    bx(.02, .035, 0, 1.42, .33, .97, 'plain', (.92, .87, .74)); [bx(.02, .055 + i*.036, 0, 1.424, .003, .974, 'plain', (.74, .68, .54), under=True) for i in range(9)]; [bx(0, y, 0, 1.5, .035, 1.05, 'leather', O_, .012, 2, under=True) for y in (0, .365)]; q = [(-.72, .012), (-.752, .08), (-.765, .20), (-.752, .32), (-.72, .388), (-.68, .388), (-.68, .012)]
    loft([(-.52, q), (.52, q)], 'leather', O_, caps='+-'); [loft([(z - .012, [(x*1.012, y) for x, y in q]), (z + .012, [(x*1.012, y) for x, y in q])], 'metal', BRASS, caps='+-') for z in (-.36, -.12, .12, .36)]; bx(.02, .4005, 0, .92, .004, .56, 'metal', BRASS); bx(.02, .403, 0, .88, .004, .52, 'leather', shade(O_, 1.1)); pipe([(.30, .37, .50), (.31, .22, .525), (.29, .06, .535)], .02, 'fabric', (.78, .18, .20), 4, flat_=1.)
@kind
def matchbox():
    bx(-.05, .02, 0, 1.36, .40, .84, 'card', O_, .008, under=True); [bx(-.05, .06, s*.421, 1.32, .30, .006, 'worn', (.28, .20, .19)) for s in (-1, 1)]; bx(.12, .045, 0, 1.24, .02, .76, 'ply', (.90, .78, .58)); [bx(.735, .045, 0, .02, .33, .76, 'ply', (.88, .76, .56))]; [bx(.68, .045, s*.375, .13, .33, .02, 'ply', (.9, .78, .58)) for s in (-1, 1)]
    r = np.random.default_rng(2)
    for i in range(9): z = -.31 + i*.077; x = .68 + .05*r.random(); pipe([(.55, .28 + .04*(i % 3), z), (x, .29 + .04*(i % 3), z)], .017, 'grain', PINE, 4); ball(x + .012, .292 + .04*(i % 3), z, .034, .028, .028, 'plain', (.80, .24, .18), 7, 5)
    art4('post5', [(-.60, .4215, .30), (-.60, .4215, -.30), (.42, .4215, -.30), (.42, .4215, .30)][::-1][0:0] or [(-.62, .4215, -.30), (-.62, .4215, .32), (.44, .4215, .32), (.44, .4215, -.30)][::1], 0)
@kind
def coins():
    r = np.random.default_rng(8)
    for i in range(6): o = (r.random() - .5)*.05, (r.random() - .5)*.05; y = i*.082; t = shade(O_, 1 - .09*(i % 2)); lathe(o[0], o[1], [(.42, y), (.435, y + .012), (.435, y + .068), (.42, y + .08), (.375, y + .08), (.37, y + .072)], 'metal', t, 26); disc(o[0], y + .072, o[1], .37, 'metal', shade(t, .92), 26)
    s = [(.20*math.cos(a + PI/2)*(1 if i % 2 == 0 else .45), .20*math.sin(a + PI/2)*(1 if i % 2 == 0 else .45)) for i, a in enumerate(np.linspace(0, 2*PI, 11)[:-1])]
    with at(o[0], .478, o[1], lie='z', tilt=-PI/2): 
        with at(0, 0, 0): gon(s, 0, .014, 'metal', shade(O_, 1.15), back=False)
@kind
def pencil():
    with at(0, .16, 0): pipe([(-1.03, 0, 0), (-.95, 0, 0)], .150, 'plain', (.86, .46, .46), 14); pipe([(-.95, 0, 0), (-.74, 0, 0)], .165, 'metal', STEEL, 14); [pipe([(x, 0, 0), (x + .025, 0, 0)], .171, 'metal', shade(STEEL, .8), 14) for x in (-.93, -.86, -.80)]; pipe([(-.74, 0, 0), (.60, 0, 0)], .170, 'plain', O_, 6, spin=PI/6); pipe([(.60, 0, 0), (.93, 0, 0)], .150, 'grain', PINE, 12, taper=.052); pipe([(.93, 0, 0), (1.05, 0, 0)], .052, 'plain', INK, 10, taper=.008)
@kind
def eraser(): round_(-.10, 0, 0, .75, .42, .48, .05, 2, 'plain', (.96, .95, .92), True, 0, 0, 0); round_(.26, 0, 0, .40, .42, .48, .07, 3, 'plain', (.96, .95, .92), True, 0, 0, 0); bx(-.14, -.004, 0, .56, .432, .492, 'card', O_, .012, under=True); bx(-.14, .16, .2475, .565, .10, .002, 'plain', WHITE); bx(-.14, .4285, 0, .564, .002, .12, 'plain', WHITE)
@kind
def thimble():
    lathe(0, 0, [(.345, 0), (.36, .02), (.36, .07), (.345, .09), (.335, .17), (.325, .19), (.265, .62), (.24, .72), (.17, .785), (.06, .80)], 'metal', O_, 24); disc(0, .80, 0, .062, 'metal', O_, 12)
    for j in range(7):
        y = .24 + j*.066; r = .325 - .06*(y - .19)/.43; n = 14
        for i in range(n): a = 2*PI*(i + .5*(j % 2))/n; ball(r*math.cos(a), y, r*math.sin(a), .019, .019, .019, 'metal', shade(O_, .52), 5, 4)
@kind
def battery(): turn([(.255, 0), (.27, .015), (.275, .04)], 'metal', STEEL, 22, cap=False); cy(0, .04, 0, .275, .92, 'plain', O_, 22, top=False); cy(0, .96, 0, .275, .42, 'metal', (.80, .52, .26), 22, .02); turn([(.22, 1.38), (.22, 1.395), (.09, 1.40), (.09, 1.48), (.075, 1.50)], 'metal', STEEL, 18); [lathe(0, 0, [(.2765, y), (.2765, y + .012)], 'plain', WHITE, 22) for y in (.10, .86)]; [bx(0, .60, .275, .16, .045, .006, 'plain', WHITE), bx(0, .5425, .275, .045, .16, .006, 'plain', WHITE)]; bx(0, .28, .275, .16, .045, .006, 'plain', WHITE)
@kind
def domino():
    round_(0, 0, 0, .8, 1.55, .26, .05, 2, 'plain', O_, True, 0, 0, 0); g = (.5, .5, .5); bx(0, .765, .1305, .66, .022, .004, 'plain', g, under=True)
    for x, y in [(-.2, .20), (.2, .56), (0, .38)] + [(x, y) for x in (-.2, .2) for y in (.98, 1.165, 1.35)]:
        with at(x, y, .1315, lie='z'): disc(0, 0, 0, .066, 'plain', g, 14)
@kind
def ink(): round_(0, 0, 0, .9, .60, .9, .10, 3, 'plain', O_, True, 0, 0, 0); turn([(.30, .585), (.24, .64), (.22, .66), (.22, .70)], 'plain', O_, 18, cap=False); cy(0, .70, 0, .27, .25, 'plain', BLACK, 20, .03, under=True); [lathe(0, 0, [(.272, y), (.276, y + .01), (.272, y + .02)], 'plain', (.2, .2, .22), 20) for y in (.76, .82, .88)]; bx(0, .13, .4505, .56, .33, .006, 'card', (.95, .90, .78)); bx(0, .30, .4545, .40, .03, .003, 'plain', INK); bx(0, .22, .4545, .28, .02, .003, 'plain', INK)
# ---------------------------------------------------------------- the tiny city
def windows(w, h, d, y0, nx, ny, nz, t=(.12, .16, .24), seed=0, inset=.2, base=0.): # bands of little windows on all four sides, some of them lit
    r = np.random.default_rng(seed)
    for a, W, D_, n in ((0, w, d, nx), (PI/2, d, w, nz), (PI, w, d, nx), (-PI/2, d, w, nz)):
        with at(0, 0, 0, a):
            for j in range(ny):
                q = (h - y0)/ny; yy = y0 + q*(j + inset*.6)
                for i in range(n):
                    p = W/n; x = -W/2 + p*(i + .5); lit = r.random() < .42; c = ((1., .84, .54) if r.random() < .75 else (.70, .88, 1.)) if lit else t; e = p*(1 - inset)/2; flat([(x - e, yy, D_/2 + .0025), (x + e, yy, D_/2 + .0025), (x + e, yy + q*(1 - inset*1.2), D_/2 + .0025), (x - e, yy + q*(1 - inset*1.2), D_/2 + .0025)], 'plain', c, g=205 if lit else 0)
@kind
def tower1(): bx(0, 0, 0, .9, .10, .9, 'concrete', (.60, .60, .60), .01); bx(0, .10, 0, .74, 1.72, .74, 'concrete', (.66, .68, .72)); windows(.74, 1.80, .74, .16, 7, 14, 7, seed=1); bx(0, 1.82, 0, .58, .38, .58, 'concrete', (.60, .62, .67)); 
@kind
def tower2():
    bx(0, 0, 0, 1.3, .06, .9, 'concrete', (.5, .5, .52)); bx(-.2, .06, 0, .82, 1.26, .78, 'concrete', (.74, .66, .58)); bx(.42, .06, .02, .38, .86, .72, 'concrete', (.62, .56, .52))
    with at(-.2, 0, 0): windows(.82, 1.30, .78, .16, 7, 9, 6, seed=2)
    with at(.42, 0, .02): windows(.38, .90, .72, .16, 3, 6, 6, seed=3)
    bx(-.32, 1.32, -.1, .3, .12, .26, 'metal', (.5, .52, .55)); bx(-.0, 1.32, .16, .16, .09, .2, 'metal', (.6, .62, .64)); bx(-.2, 1.34, .36, .60, .14, .02, 'metal', DARK); pict('neon' if 'neon' in CELLS else 'hotel', -.49, -.44, 1.34, 1.34) if False else pict('cinema', -.48, .08, 1.35, 1.47, .3715); bx(.42, .92, 0, .20, .10, .2, 'metal', (.5, .5, .52)); bx(-.2, 1.315, 0, .84, .03, .80, 'concrete', (.55, .50, .46)); bx(.42, .915, .02, .40, .025, .74, 'concrete', (.5, .46, .43))
@kind
def flats():
    bx(0, 0, 0, 1.1, .05, .7, 'concrete', (.5, .5, .5)); bx(0, .05, -.03, 1.0, 1.10, .54, 'concrete', O_); windows(1., 1.12, .48, .10, 8, 6, 3, seed=4)
    for j in range(6):
        for i in range(4): x = -.375 + i*.25; y = .10 + j*.17; bx(x, y - .012, .275, .19, .012, .085, 'concrete', shade(O_, .9), under=True); bx(x, y, .314, .19, .05, .006, 'metal', shade(O_, .72))
    bx(0, 1.15, -.03, 1.03, .03, .57, 'concrete', shade(O_, .8)); [bx(x, 1.18, -.05, .09, .07, .1, 'concrete', shade(O_, .85)) for x in (-.3, .28)]; pipe([(.05, 1.18, 0), (.05, 1.25, 0)], .005, 'metal', DARK, 4)
@kind
def house():
    bx(0, 0, 0, .8, .03, .72, 'grass', (.36, .48, .26)); bx(0, .03, -.03, .60, .36, .46, 'plain', O_); h = .39; ridge = .70
    for s in (-1, 1): flat([(-.36, h - .03, .27 if s > 0 else -.33), (.36, h - .03, .27 if s > 0 else -.33), (.36, ridge, -.03), (-.36, ridge, -.03)][::s], 'ribs', (.56, .26, .20)); flat([(s*.30, h, .20), (s*.30, h, -.26), (s*.30, ridge - .03, -.03)][::s], 'plain', O_)
    with twice(): [flat([(-.36, h - .036, .27 if s > 0 else -.33), (.36, h - .036, .27 if s > 0 else -.33), (.36, ridge - .006, -.03), (-.36, ridge - .006, -.03)][::-s], 'plain', (.4, .3, .25)) for s in (-1, 1)]
    bx(.17, .55, -.12, .08, .21, .08, 'brick', (.62, .36, .28)); bx(-.12, .03, .202, .10, .22, .012, 'grain', (.42, .20, .16)); 
    for x in (.05, .20): bx(x, .13, .202, .11, .13, .01, 'plain', WHITE); flat([(x - .045, .14, .2085), (x + .045, .14, .2085), (x + .045, .25, .2085), (x - .045, .25, .2085)], 'plain', (1., .84, .54), g=210)
    [bx(.302, .13, z, .01, .13, .11, 'plain', (.94, .82, .56), g=160) for z in (-.14, .06)]; [bx(-.302, .13, z, .01, .13, .11, 'plain', (.2, .24, .32)) for z in (-.14, .06)]; [bx(x, .03, .33, .03, .09, .015, 'plain', WHITE) for x in np.linspace(-.37, .37, 11) if abs(x + .12) > .05]; bx(.13, .085, .33, .5, .015, .01, 'plain', WHITE, under=True); ball(-.31, .10, .20, .07, .08, .07, 'leaves', (.34, .50, .24), 8, 6)
@kind
def lbus():
    round_(0, .07, 0, .92, .34, .30, .04, 2, 'plain', O_, True, 0, 0, 0); bx(0, .215, 0, .86, .105, .304, 'plain', (.10, .13, .18), under=True); [bx(x, .21, 0, .018, .115, .308, 'plain', O_, under=True) for x in np.linspace(-.40, .30, 7)]; bx(-.4585, .20, 0, .008, .14, .25, 'plain', (.10, .13, .18), under=True); bx(.4585, .20, 0, .008, .14, .25, 'plain', (.10, .13, .18), under=True); bx(0, .16, 0, .925, .02, .306, 'plain', WHITE, under=True)
    for x in (-.27, .27):
        with at(x, .075, 0): [knob(0, 0, s*.135 - (.02 if s < 0 else 0), .075, .03, 'plain', RUB, 12) for s in (-1, 1)]; pipe([(0, 0, .152), (0, 0, .170)], .035, 'metal', STEEL, 8); pipe([(0, 0, -.152), (0, 0, -.170)], .035, 'metal', STEEL, 8)
    [ball(.462, .13, s*.10, .012, .02, .02, 'plain', (1., .92, .70), 6, 4, g=240) for s in (-1, 1)]; [ball(-.462, .13, s*.10, .012, .016, .016, 'plain', (.92, .16, .12), 6, 4, g=200) for s in (-1, 1)]
@kind
def lwater():
    for i in range(4): a = i*PI/2 + PI/4; c, s = math.cos(a), math.sin(a); pipe([(.33*c, 0, .33*s), (.22*c, .85, .22*s)], .014, 'metal', STEEL, 6); b = a + PI/2; [pipe([((.33 - .13*y)*c, y, (.33 - .13*y)*s), ((.33 - .13*z)*math.cos(b), z, (.33 - .13*z)*math.sin(b))], .006, 'metal', STEEL, 4, cap=False) for y, z in ((.12, .46), (.46, .12), (.46, .80), (.80, .46))]
    [pipe(ring_((.33 - .13*y), y, 4)[:0] or [((.33 - .13*y)*math.cos(i*PI/2 + PI/4), y, (.33 - .13*y)*math.sin(i*PI/2 + PI/4)) for i in range(4)], .009, 'metal', STEEL, 5, close=True) for y in (.12, .46)]
    cy(0, .84, 0, .35, .02, 'metal', shade(STEEL, .8), 18, under=True); turn([(.29, .86), (.30, .88), (.30, 1.20), (.29, 1.22), (.33, 1.22), (.02, 1.42), (.015, 1.45)], 'worn', O_, 20); [lathe(0, 0, [(.301, y), (.307, y + .008), (.301, y + .016)], 'metal', shade(O_, .7), 20) for y in (.95, 1.10)]; pipe([(0, .02, 0), (0, .86, 0)], .035, 'metal', shade(STEEL, .8), 8)
@kind
def mast():
    bx(0, 0, 0, .56, .05, .56, 'concrete', (.6, .6, .6), .006); w = lambda y: .20 - .17*(y - .05)/1.95; ys = [.05, .35, .62, .88, 1.12, 1.34, 1.54, 1.73, 1.90]
    for j, (y, z) in enumerate(zip(ys, ys[1:])):
        t = O_ if j % 2 == 0 else WHITE
        for i in range(4):
            a, b = i*PI/2 + PI/4, (i + 1)*PI/2 + PI/4; f = lambda q, h: (w(h)*1.41*math.cos(q), h, w(h)*1.41*math.sin(q)); pipe([f(a, y), f(a, z)], .012, 'metal', t, 5, cap=False); pipe([f(a, y), f(b, z)], .006, 'metal', t, 4, cap=False); pipe([f(b, y), f(a, z)], .006, 'metal', t, 4, cap=False); pipe([f(a, z), f(b, z)], .007, 'metal', t, 4, cap=False)
    pipe([(0, 1.88, 0), (0, 2.24, 0)], .012, 'metal', STEEL, 6); ball(0, 2.265, 0, .034, .038, .034, 'plain', (1., .28, .20), 8, 6, g=255); [knob(s*.09, 1.60, .0, .05, .03, 'plain', WHITE, 10) for s in (-1, 1)]; bx(0, 1.44, 0, .2, .015, .2, 'metal', STEEL, under=True)
@kind
def station():
    bx(0, 0, 0, 1.35, .03, .95, 'concrete', (.62, .62, .62)); [cy(x, .03, .18, .022, .44, 'metal', WHITE, 8, top=False) for x in (-.40, .40)]; bx(0, .46, .16, 1.22, .10, .58, 'plain', O_, .014, under=True); bx(0, .485, .16, 1.226, .03, .586, 'plain', WHITE, under=True); [flat([(x - .10, .4585, .06), (x + .10, .4585, .06), (x + .10, .4585, .26), (x - .10, .4585, .26)], 'plain', (1., .96, .86), g=255) for x in (-.3, .3)]
    for x in (-.22, .22): bx(x, .03, .18, .13, .035, .24, 'concrete', (.8, .8, .8), .006); bx(x, .065, .18, .085, .21, .13, 'plain', O_, .01); [flat([(x - .03, .19, z), (x + .03, .19, z), (x + .03, .245, z), (x - .03, .245, z)][::s], 'plain', (.70, .95, .80), g=190) for z, s in ((.2465, 1), (.1135, -1))]
    bx(0, .03, -.30, .95, .30, .30, 'plain', (.92, .90, .84), .006); bx(0, .33, -.30, 1.0, .03, .34, 'plain', O_, .006, under=True); [flat([(x - .10, .10, -.1485), (x + .10, .10, -.1485), (x + .10, .27, -.1485), (x - .10, .27, -.1485)], 'plain', (1., .90, .66), g=200) for x in (-.33, -.09, .32)]; bx(.12, .03, -.148, .10, .24, .008, 'plain', (.2, .25, .32)); bx(.60, .03, .35, .03, .55, .03, 'metal', STEEL); bx(.585, .44, .35, .15, .16, .04, 'plain', O_, .01, under=True); flat([(.525, .46, .3715), (.645, .46, .3715), (.645, .58, .3715), (.525, .58, .3715)], 'plain', WHITE, g=170)
@kind
def train():
    [bx(0, 0, s*.10, 1.4, .022, .02, 'metal', STEEL) for s in (-1, 1)]; [bx(x, 0, 0, .05, .016, .32, 'grain', WOOD2) for x in np.linspace(-.65, .65, 10)]; q = [(-.14, .09), (.14, .09), (.155, .13), (.155, .34), (.12, .41), (.05, .43), (-.05, .43), (-.12, .41), (-.155, .34), (-.155, .13)]
    with at(0, 0, 0, PI/2): loft([(-.67, [(x*.88, y*.94 + .01) for x, y in q]), (-.62, q), (.60, q), (.67, [(x*.88, y*.94 + .01) for x, y in q])], 'metal', O_, caps='+-', dark=[1, 1, 1, .95, .9, .9, .9, .95, 1, 1])
    bx(0, .245, 0, 1.18, .085, .316, 'plain', (.10, .13, .19), under=True); [bx(x, .235, 0, .022, .105, .319, 'metal', O_, under=True) for x in (-.55, -.33, -.29, -.05, .05, .29, .33, .55)]; bx(0, .17, 0, 1.26, .028, .3165, 'plain', (.86, .32, .16), under=True); [bx(s*.6715, .24, 0, .006, .10, .22, 'plain', (.10, .13, .19), under=True) for s in (-1, 1)]; [knob(x, .055, s*.105 - .012, .035, .024, 'plain', RUB, 8) for x in (-.5, -.38, .38, .5) for s in (-1, 1)]; [bx(x, .05, 0, .26, .035, .2, 'metal', DARK, under=True) for x in (-.44, .44)]; [ball(s*.672, .14, z, .01, .018, .018, 'plain', (1., .94, .76) if s > 0 else (.9, .15, .1), 6, 4, g=230) for s in (-1, 1) for z in (-.08, .08)]
@kind
def crane():
    bx(-.28, 0, 0, .5, .09, .5, 'concrete', (.62, .62, .60), .008); w = .055; f = lambda i, y: (-.28 + w*(1 if i in (0, 3) else -1), y, w*(1 if i < 2 else -1))
    for j in range(12):
        y, z = .09 + j*.145, .09 + (j + 1)*.145
        for i in range(4): k = (i + 1) % 4; pipe([f(i, y), f(i, z)], .009, 'metal', O_, 4, cap=False); pipe([f(i, y) if j % 2 else f(k, y), f(k, z) if j % 2 else f(i, z)], .005, 'metal', O_, 4, cap=False)
    bx(-.28, 1.83, 0, .16, .03, .16, 'metal', DARK, under=True); bx(-.18, 1.86, .10, .12, .14, .10, 'plain', O_, .01, under=True); bx(-.18, 1.90, .153, .09, .07, .004, 'plain', (.12, .16, .22)); q = lambda i, x: (x, 1.88 + (.10 if i == 2 else 0), (-.045, .045, 0)[i])
    for j in range(11):
        x, z = -.60 + j*.12, -.60 + (j + 1)*.12
        for i in range(3): k = (i + 1) % 3; pipe([q(i, x), q(i, z)], .008, 'metal', O_, 4, cap=False); pipe([q(i, x), q(k, z)], .0045, 'metal', O_, 4, cap=False)
    pipe([(-.28, 1.98, 0), (-.28, 2.23, 0)], .012, 'metal', O_, 5); pipe([(-.28, 2.22, 0), (.45, 1.98, 0)], .004, 'metal', DARK, 4); pipe([(-.28, 2.22, 0), (-.56, 1.98, 0)], .004, 'metal', DARK, 4); bx(-.55, 1.70, 0, .12, .19, .10, 'concrete', (.6, .6, .6), under=True); pipe([(.50, 1.88, 0), (.50, 1.15, 0)], .004, 'metal', DARK, 4); bx(.50, 1.08, 0, .05, .07, .04, 'metal', DARK, .008, under=True); bx(.50, .86, 0, .22, .10, .16, 'worn', (.72, .30, .22), .004, under=True); [pipe([(.50, 1.08, 0), (.50 + sx*.10, .96, sz*.07)], .003, 'metal', DARK, 3, cap=False) for sx in (-1, 1) for sz in (-1, 1)]
# ---------------------------------------------------------------- the moon base
@kind
def rock(): rockball(0, 0, 0, .55, .50, .48, 5, .17, 'moon', O_, 2, -.52)
@kind
def rock2(): rockball(-.05, 0, .02, .76, .86, .70, 9, .15, 'moon', O_, 2, -.50); rockball(.52, 0, .42, .24, .22, .22, 12, .16, 'moon', shade(O_, .95), 1, -.5)
@kind
def tank(): turn([(.12, 0), (.19, .03), (.215, .10), (.215, 1.0), (.19, 1.08), (.10, 1.13), (.06, 1.14), (.06, 1.19)], 'metal', O_, 20); [lathe(0, 0, [(.216, y), (.222, y + .01), (.222, y + .04), (.216, y + .05)], 'metal', DARK, 20) for y in (.18, .86)]; cy(0, 1.18, 0, .04, .05, 'metal', BRASS, 10, .008); pipe([(-.06, 1.25, 0), (.06, 1.25, 0)], .016, 'metal', (.8, .2, .16), 8); label(0, 0, .2165, .40, .62, 'screenc', 1, 20, 0); [pipe([(s*.15, 1.09, 0), (s*.15, 1.28, 0)], .011, 'metal', STEEL, 6) for s in (-1, 1)]; pipe([(-.15, 1.28, 0), (.15, 1.28, 0)], .011, 'metal', STEEL, 6)
@kind
def dish():
    for i in range(3): a = i*2*PI/3 + PI/2; c, s = math.cos(a), math.sin(a); pipe([(.36*c, .015, .36*s), (.05*c, .55, .05*s)], .02, 'metal', STEEL, 7); cy(.36*c, 0, .36*s, .05, .02, 'metal', DARK, 8)
    pipe([(0, .5, 0), (0, .78, 0)], .035, 'metal', STEEL, 8); bx(0, .72, -.03, .12, .14, .12, 'metal', DARK, .01, under=True)
    with at(0, .86, 0, lie='z', tilt=-.75):
        prof = [(.03, -.03), (.16, -.015), (.30, .04), (.42, .115), (.50, .19)]; lathe(0, 0, prof, 'metal', O_, 22); lathe(0, 0, [(r, y + .012) for r, y in prof[::-1]] , 'metal', shade(O_, .92), 22); lathe(0, 0, [(.50, .19), (.508, .196), (.50, .202)], 'metal', DARK, 22); [pipe([(.40*math.cos(a), .10, .40*math.sin(a)), (0, .42, 0)], .008, 'metal', STEEL, 4, cap=False) for a in (.5, 2.6, 4.7)]; cy(0, .38, 0, .04, .08, 'metal', (.86, .40, .16), 10, .01, under=True)
@kind
def scicase(): round_(0, .04, 0, 1., .62, .70, .06, 2, 'metal', O_, True, 0, 0, 0); bx(0, .46, 0, 1.006, .02, .706, 'metal', DARK, under=True); [bx(x, .0, 0, .12, .67, .715, 'metal', shade(O_, .78), .02) for x in (-.33, .33)]; [bx(x, .38, .362, .09, .14, .02, 'metal', STEEL, .006) for x in (-.33, .33)]; pict('screenc', -.16, .16, .18, .28, .3515, 200); bx(0, .53, .352, .20, .035, .02, 'metal', DARK, .006, under=True); [pipe([(s*.50, .34, -.12), (s*.525, .31, -.1), (s*.525, .31, .1), (s*.50, .34, .12)], .011, 'metal', DARK, 6) for s in (-1, 1)]
@kind
def console():
    q = [(-.34, 0), (.24, 0), (.30, .10), (.32, .62), (.02, .80), (-.10, 1.13), (-.30, 1.13), (-.34, 1.08)]
    with at(0, 0, 0, PI/2): gon([(-z, y) for z, y in q], -.60, .60, 'metal', O_)
    [bx(s*.612, 0, 0, .024, 1.13, .70, 'metal', shade(O_, .7), .008) for s in ()]; art4('cons', [(-.54, .645, .305), (.54, .645, .305), (.54, .79, .05), (-.54, .79, .05)]); art4('scrB', [(-.54, .83, .012), (-.02, .83, .012), (-.02, 1.09, -.082), (-.54, 1.09, -.082)]); art4('mon', [(.03, .83, .012), (.54, .83, .012), (.54, 1.09, -.082), (.03, 1.09, -.082)]); [bx(x, .16, .30, .50, .40, .03, 'metal', shade(O_, .85), .008) for x in (-.29, .29)]; bx(0, .02, .02, 1.16, .06, .60, 'metal', DARK); [knob(x, .36, .312, .018, .02, 'metal', DARK, 8) for x in (-.09, .09)]; bx(0, 1.13, -.2, 1.14, .02, .16, 'metal', DARK, .006)
@kind
def suit():
    t = O_; s_ = shade(O_, .86)
    for s in (-1, 1): pipe([(s*.13, .10, 0), (s*.125, .45, .02), (s*.10, .84, 0)], .098, 'fabric', t, 10, taper=.115); [lathe(s*.127, .012, [(.108, y), (.118, y + .02), (.108, y + .04)], 'fabric', s_, 10) for y in (.42, .50)]; round_(s*.13, 0, .035, .16, .13, .30, .045, 2, 'plain', (.32, .33, .35), True, 0, 0, 0); pipe([(s*.22, 1.36, 0), (s*.33, 1.12, .03), (s*.315, .90, .13)], .083, 'fabric', t, 10, taper=.068); ball(s*.225, 1.35, 0, .11, .11, .115, 'fabric', t, 10, 6); ball(s*.31, .83, .16, .062, .075, .062, 'plain', (.36, .37, .4), 8, 6); lathe(s*.312, .142, [(.070, .885), (.076, .895), (.076, .915), (.070, .925)], 'metal', (.86, .42, .16), 10)
    round_(0, .80, 0, .46, .62, .32, .11, 3, 'fabric', t, True, 0, 0, 0); bx(0, 1.02, .165, .26, .19, .07, 'plain', (.82, .82, .80), .015, under=True); pict('screenc', -.10, .03, 1.14, 1.185, .2015, 200); [knob(x, 1.08, .195, .016, .016, 'plain', c, 8) for x, c in ((-.07, (.82, .22, .18)), (0, (.95, .74, .2)), (.07, (.3, .6, .4)))]; round_(0, .86, -.21, .42, .60, .17, .05, 2, 'plain', shade(O_, .9), True, 0, 0, 0); lathe(0, 0, [(.15, 1.39), (.165, 1.41), (.165, 1.45), (.15, 1.47)], 'metal', STEEL, 16); ball(0, 1.62, 0, .195, .21, .20, 'plain', t, 18, 11); ball(0, 1.63, .055, .165, .145, .165, 'plain', (.86, .52, .16), 16, 10, v0=-.8, v1=.8); pipe(bend((-.10, 1.10, .2), (-.24, 1.0, .22), (-.2, 1.2, -.14)), .018, 'plain', DARK, 6); lathe(0, 0, [(.19, .80), (.2, .82), (.2, .86), (.19, .88)], 'metal', (.86, .42, .16), 14)
@kind
def pod():
    bx(0, 0, 0, .95, .12, .9, 'metal', DARK, .02); round_(0, .12, -.05, .92, 2.02, .72, .20, 3, 'metal', O_, True, 1, 0, 0); round_(0, .24, .20, .66, 1.74, .30, .13, 3, 'plain', (.16, .32, .40), True, 1, 60, 0); [lathe(0, 0, [(.0, 0), (.001, 0)], 'metal', STEEL, 3) for _ in ()]; [bx(s*.37, .3, .30, .04, 1.62, .06, 'metal', STEEL, .012, under=True) for s in (-1, 1)]; bx(0, 1.90, .30, .74, .05, .07, 'metal', STEEL, .012, under=True); bx(0, .28, .30, .74, .05, .07, 'metal', STEEL, .012, under=True); bx(.0, 1.0, .355, .60, .03, .016, 'metal', STEEL, .005, under=True); pict('lcd', -.16, .16, .15, .235, .3125, 255); [pipe([(s*.40, .10, -.34), (s*.47, .5, -.34), (s*.44, 1.4, -.30), (s*.30, 2.0, -.25)], .03, 'plain', (.86, .42, .16), 7) for s in (-1, 1)]; frus(-.24, .24, .30, .32, .55, -.24, .24, .30, .32, .56, 'plain', DARK) if False else None
@kind
def mflag():
    cy(0, 0, 0, .15, .05, 'metal', DARK, 14, .015); pipe([(0, .04, 0), (0, 1.88, 0)], .014, 'metal', STEEL, 8); ball(0, 1.885, 0, .022, lay='metal', t=STEEL, n=8, m=5); pipe([(0, 1.84, 0), (.40, 1.84, 0)], .007, 'metal', STEEL, 5); n = 8; f = lambda i, y: (i*.05, y, .035*math.sin(i*1.1)*(1.3 - (y - 1.3)))
    with at(-.0, 0, 0):
        for sg in (1, -1):
            c = chart(.4, .54, 6., .4)
            for i in range(n): st = [(i*.05, 0), (i*.05 + .05, 0), (i*.05 + .05, .54), (i*.05, .54)]; p = [f(i, 1.30), f(i + 1, 1.30), f(i + 1, 1.84), f(i, 1.84)]; p, st = (p, st) if sg > 0 else ([(x, y, z - .002) for x, y, z in p[::-1]], st[::-1]); quad(p, [(a/.8, b/.8) for a, b in st], st, c, O_, L['fabric'])
    [pipe([(s*.40, 1.0, 0), (s*.40, 1.01, 0)], .001, 'metal', STEEL, 3) for s in ()]; bx(-.32, 0, 0, .16, .012, .1, 'metal', DARK) if False else None
@kind
def solar():
    bx(0, 0, -.05, .7, .05, .55, 'metal', DARK, .01); pipe([(0, .04, -.05), (0, .70, -.05)], .035, 'metal', STEEL, 8); [pipe([(s*.25, .05, .1), (s*.03, .55, -.02)], .014, 'metal', STEEL, 6) for s in (-1, 1)]
    with at(0, .76, 0, 0, tilt=-.62):
        bx(0, -.62, 0, 1.33, 1.24, .035, 'metal', STEEL, .01, under=True)
        for i in range(4):
            for j in range(4): x, y = -.485 + i*.3235, -.455 + j*.303; t = (.07, .11, .27); flat([(x - .152, y - .142, .0195), (x + .152, y - .142, .0195), (x + .152, y + .142, .0195), (x - .152, y + .142, .0195)], 'plain', [t, t, shade(t, 1.8), shade(t, 1.8)]); [bx(x, y + k*.09, .0195, .30, .004, .001, 'metal', STEEL, faces='+z') for k in (-1, 0, 1)]
@kind
def rover():
    for x in (-.48, .48):
        for z in (-.52, 0, .52): tyre(x, .17, z, .17, .16, (.36, .36, .38), (.72, .72, .74), 12); 
        pipe([(x*.8, .17, -.52), (x*.8, .36, -.26), (x*.8, .17, 0)], .02, 'metal', STEEL, 6); pipe([(x*.8, .36, -.26), (x*.8, .42, .1), (x*.8, .17, .52)], .02, 'metal', STEEL, 6)
    bx(0, .34, 0, .66, .22, 1.22, 'metal', O_, .03, 2, under=True); bx(0, .56, -.18, .78, .03, .80, 'plain', (.07, .11, .27), .006, under=True); [bx(x, .5905, -.18, .006, .001, .8, 'metal', STEEL) for x in (-.26, 0, .26)]; [bx(0, .5905, z, .78, .001, .006, 'metal', STEEL) for z in (-.45, -.18, .09)]; pipe([(.12, .55, .42), (.12, .98, .42)], .02, 'metal', STEEL, 8); bx(.12, .96, .42, .24, .13, .12, 'plain', O_, .015, under=True); [knob(.12 + s*.06, 1.025, .48, .032, .03, 'plain', DARK, 10) for s in (-1, 1)]; bx(-.14, .56, .45, .20, .14, .20, 'metal', (.86, .52, .18), .01); pipe([(-.22, .60, -.50), (-.22, .90, -.55)], .008, 'metal', STEEL, 5)
    with at(-.22, .90, -.55, lie='z', tilt=-.9): lathe(0, 0, [(.02, 0), (.09, .02), (.13, .06)], 'metal', WHITE, 12); lathe(0, 0, [(.13, .063), (.09, .026), (.02, .006)], 'metal', WHITE, 12)
    bx(0, .40, .62, .4, .1, .05, 'metal', DARK, .01, under=True); [ball(s*.13, .45, .645, .035, .03, .015, 'plain', (1., .95, .8), 8, 5, g=240) for s in (-1, 1)]
# ---------------------------------------------------------------- the temple
@kind
def idol():
    t = O_; d = shade(O_, .62); round_(0, 0, 0, .70, .18, .60, .03, 1, 'stone', shade(t, .9), False, 0, 0, 0); round_(0, .18, 0, .56, .52, .46, .07, 2, 'stone', t, True, 0, 0, 0); round_(0, .68, 0, .66, .68, .52, .09, 2, 'stone', t, True, 0, 0, 0); round_(0, 1.36, 0, .72, .10, .54, .03, 1, 'stone', shade(t, .92), True, 0, 0, 0); round_(0, 1.44, 0, .44, .10, .36, .03, 1, 'stone', t, False, 0, 0, 0)
    round_(0, 1.12, .24, .54, .10, .10, .035, 2, 'stone', t, True, 0, 0, 0); frus(-.06, .06, .25, .37, .92, -.035, .035, .25, .29, 1.18, 'stone', t); round_(0, .75, .255, .38, .12, .03, .012, 1, 'stone', d, True, 0, 0, 0); [bx(x, .755, .272, .045, .11, .012, 'stone', shade(t, 1.12), under=True) for x in (-.12, -.04, .04, .12)]
    for s in (-1, 1): ball(s*.16, 1.045, .255, .072, .055, .03, 'stone', d, 10, 6); ball(s*.16, 1.045, .275, .03, .03, .02, 'plain', (.98, .62, .16), 8, 5, g=120); bx(s*.345, .86, 0, .05, .30, .20, 'stone', t, .015, under=True); lathe(0, 0, [(.0001, 0), (.0001, .0001)], 'stone', t, 3) if False else None; pipe([(s*.27, .60, .06), (s*.33, .40, .18), (s*.14, .34, .27)], .065, 'stone', t, 7); ball(s*.12, .34, .27, .065, .05, .05, 'stone', t, 7, 5)
    bx(0, .20, .235, .30, .05, .06, 'stone', shade(t, .85), .015, under=True); bx(0, 1.36, .272, .5, .03, .01, 'stone', d, under=True)
@kind
def pot():
    lathe(0, 0, [(.13, 0), (.15, .02), (.24, .20), (.305, .42), (.30, .54), (.22, .66), (.155, .71), (.15, .75), (.185, .80), (.18, .82), (.14, .80), (.125, .72)], 'plain', O_, 22); disc(0, .70, 0, .13, 'plain', BLACK, 12); [pipe([(s*.17, .74, 0), (s*.27, .74, 0), (s*.30, .62, 0), (s*.27, .57, 0)], .021, 'plain', O_, 7) for s in (-1, 1)]; lathe(0, 0, [(.3065, .44), (.3085, .45), (.3065, .53)], 'plain', shade(O_, .55), 22); n = 14
    for i in range(n): a = 2*PI*i/n; b = 2*PI*(i + 1)/n; m = (a + b)/2; f = lambda q, y: ((.244 + (y - .20)*.29)*math.cos(q), y, (.244 + (y - .20)*.29)*math.sin(q)); flat([f(b, .27), f(a, .27), f(m, .37)], 'plain', shade(O_, .5))
def fernleaf(a, up, ln, t, w=.17, n=8, y=.04, r=None):
    pts = []; x, z = 0., 0.; q = up
    for i in range(n + 1): pts.append((x, y, z)); d = ln/n; x += math.sin(a)*math.cos(q)*d; z += math.cos(a)*math.cos(q)*d; y += math.sin(q)*d; q -= (up + .75)/n
    pipe(pts, .006, 'plain', shade(t, .8), 3, cap=False, taper=.002)
    for i in range(1, n + 1):
        p, o = np.array(pts[i]), np.array(pts[i - 1]); W = w*math.sin(PI*(i + .8)/(n + 1.6))
        for s in (-1, 1): b = a + s*1.2; e = (p[0] + math.sin(b)*W, p[1] - W*.28, p[2] + math.cos(b)*W); m = tuple(o + (p - o)*.12); tr = [m, tuple(p), e] if s > 0 else [tuple(p), m, e]; flat(tr, 'plain', [shade(t, .62), shade(t, .7), shade(t, 1.3)])
@kind
def fern():
    r = np.random.default_rng(41)
    with twice(): [fernleaf(i*2.4, 1.25 - .9*(i % 5)/4, .66 + .12*r.random() - .08*(i % 5 == 4), shade((.25, .46, .17), .8 + .5*r.random()), .16) for i in range(17)]
    ball(0, .02, 0, .10, .07, .10, 'sand', (.25, .19, .13), 8, 4, v0=0)
@kind
def bigleaf():
    r = np.random.default_rng(42); pipe([(0, 0, 0), (.01, .5, 0), (0, .95, .01)], .065, 'bark', (.46, .50, .28), 9, taper=.04)
    with twice():
        for i in range(10):
            a = i*2.4; u = 1.32 - .95*(i % 4)/3; ln = .98 + .12*r.random(); x, y, z = 0., .78 + .03*i, 0.; q = u; pts = []; n = 7; t = shade((.30, .50, .18), .82 + .5*r.random())
            for j in range(n + 1): pts.append(np.array((x, y, z))); d = ln/n; x += math.sin(a)*math.cos(q)*d*.86; z += math.cos(a)*math.cos(q)*d*.86; y += math.sin(q)*d; q -= (u + .95)/n
            pipe([tuple(p) for p in pts], .014, 'plain', shade(t, 1.25), 4, cap=False, taper=.004); s = np.array((math.cos(a), 0, -math.sin(a))); W = [.0, .05, .12, .155, .16, .14, .095, .01]; c = chart(ln, .32, 6., .3)
            for j in range(1, n):
                for g in (-1, 1):
                    A, B = pts[j], pts[j + 1]; p = [A, B, B + s*g*W[j + 1] + (0, W[j + 1]*.32, 0), A + s*g*W[j] + (0, W[j]*.32, 0)]; st = [(ln*j/n, .16), (ln*(j + 1)/n, .16), (ln*(j + 1)/n, .16 + g*W[j + 1]), (ln*j/n, .16 + g*W[j])]; k = 1 if j % 2 else .93; col = [shade(t, .72*k), shade(t, .8*k), shade(t, 1.2*k), shade(t, 1.1*k)]; o = (0, 3, 2, 1) if g < 0 else (0, 1, 2, 3); quad([tuple(p[e]) for e in o], [st[e] for e in o], [st[e] for e in o], c, [col[e] for e in o], L['plain'])
@kind
def chest():
    bx(0, .02, 0, .96, .40, .58, 'wood', O_, .006); q = [(-.29, .42)] + [(-.29*math.cos(a), .42 + .28*math.sin(a)) for a in np.linspace(.2, PI - .2, 8)] + [(.29, .42)]; pr = [(-z, y) for z, y in q]
    with at(0, 0, 0, PI/2): loft([(-.48, pr), (.48, pr)], 'wood', O_, caps='+-', wrap=2); [loft([(x - .03, [(z*1.035, .42 + (y - .42)*1.045) for z, y in pr]), (x + .03, [(z*1.035, .42 + (y - .42)*1.045) for z, y in pr])], 'metal', BRASS, caps='+-') for x in (-.42, 0, .42)]
    for x in (-.42, 0, .42): bx(x, 0, 0, .06, .425, .60, 'metal', BRASS, .004)
    bx(0, .405, 0, .97, .03, .59, 'metal', shade(BRASS, .8), under=True); bx(0, .32, .30, .14, .16, .03, 'metal', BRASS, .008, under=True); bx(0, .36, .3155, .025, .05, .002, 'plain', BLACK); [pipe([(s*.48, .28, -.1), (s*.51, .24, -.08), (s*.51, .24, .08), (s*.48, .28, .1)], .011, 'metal', BRASS, 6) for s in (-1, 1)]
@kind
def stoneb():
    round_(0, 0, 0, .9, .9, .9, .03, 1, 'stone', O_, False, 0, 0, 0); d = shade(O_, .55)
    for a in range(4):
        with at(0, 0, 0, a*PI/2):
            for x, y, w, h in ((0, .10, .66, .035), (0, .765, .66, .035), (-.3125, .135, .035, .63), (.3125, .135, .035, .63)): bx(x, y, .4505, w, h, .004, 'stone', d, faces='+z')
            for x, y, w, h in (((-.05, .57, .36, .05), (.13, .32, .05, .25), (-.05, .27, .36, .05), (-.23, .32, .05, .14), (-.10, .41, .21, .05)) if a % 2 == 0 else ((0, .22, .05, .46), (-.17, .43, .34, .05), (.17, .22, .05, .25), (-.17, .43, .05, .25))): bx(x, y, .4505, w, h, .004, 'stone', d, faces='+z')
@kind
def column():
    bx(0, 0, 0, .72, .12, .72, 'stone', O_, .02); lathe(0, 0, [(.33, .12), (.345, .15), (.33, .19), (.29, .21)], 'stone', O_, 24); n = 20; ch = chart(1.7, .95, 6., .5); top_ = [1.10 + .11*math.sin(i/n*6.28 + .8) + .05*math.sin(i*2.7) for i in range(n)]; R = lambda i: .27 if i % 2 else .245
    for i in range(n):
        a, b = -2*PI*i/n, -2*PI*(i + 1)/n; j = (i + 1) % n; p = [(R(i)*math.cos(a), .21, R(i)*math.sin(a)), (R(j)*math.cos(b), .21, R(j)*math.sin(b)), (R(j)*.97*math.cos(b), top_[j], R(j)*.97*math.sin(b)), (R(i)*.97*math.cos(a), top_[i], R(i)*.97*math.sin(a))]; st = [(1.7*i/n, 0), (1.7*(i + 1)/n, 0), (1.7*(i + 1)/n, top_[j] - .21), (1.7*i/n, top_[i] - .21)]; quad(p, [(u/2.8, v/2.8) for u, v in st], st, ch, O_, L['stone']); flat([p[3], p[2], (.03, 1.13, 0)], 'stone', shade(O_, 1.06))
    rockball(.24, .10, .26, .10, .09, .09, 3, .2, 'stone', O_, 1, -.5)
@kind
def torch():
    for i in range(3): a = i*2*PI/3 + PI/2; c, s = math.cos(a), math.sin(a); pipe([(.17*c, .015, .17*s), (.03*c, .62, .03*s), (.075*c, 1.24, .075*s)], .018, 'bark', O_, 6)
    lathe(0, 0, [(.045, .58), (.05, .60), (.05, .66), (.045, .68)], 'fabric', (.62, .46, .28), 8); lathe(0, 0, [(.05, 1.14), (.12, 1.20), (.155, 1.29), (.16, 1.31), (.14, 1.31), (.11, 1.24)], 'metal', (.30, .26, .24), 14); disc(0, 1.27, 0, .13, 'plain', (.95, .42, .14), 10, g=230); [ball(.045*math.cos(a), 1.33 + .02*(i % 2), .045*math.sin(a), .055, .12 + .02*i, .055, 'plain', ((1., .70, .26), (1., .52, .16), (1., .86, .5))[i], 8, 6, g=255) for i, a in enumerate((0, 2.1, 4.2))]; ball(0, 1.45, 0, .035, .19, .035, 'plain', (1., .78, .36), 7, 6, g=255)
@kind
def gold():
    t = O_; bx(0, 0, 0, .50, .10, .60, 'stone', (.42, .40, .42), .012); round_(0, .10, -.04, .30, .42, .40, .12, 3, 'metal', t, False, 0, 0, 0); 
    for s in (-1, 1): ball(s*.13, .23, -.06, .085, .13, .16, 'metal', t, 10, 7); round_(s*.08, .10, .16, .10, .07, .19, .03, 2, 'metal', t, False, 0, 0, 0); pipe([(s*.075, .13, .15), (s*.075, .45, .10)], .045, 'metal', t, 8, taper=.055)
    ball(0, .50, .02, .15, .20, .14, 'metal', t, 14, 9); lathe(0, .0, [(.10, .665), (.118, .68), (.118, .70), (.10, .715)], 'metal', (.18, .40, .42), 14); ball(0, .84, .05, .135, .125, .125, 'metal', t, 16, 10); ball(0, .80, .155, .06, .042, .05, 'metal', t, 10, 6)
    for s in (-1, 1): flat([(s*.02, .93, .06), (s*.125, .90, .05), (s*.105, 1.13, .04)][::s], 'metal', t); flat([(s*.125, .90, .03), (s*.02, .93, .0), (s*.105, 1.13, .04)][::s], 'metal', t); flat([(s*.125, .90, .05), (s*.125, .90, .03), (s*.105, 1.13, .04)][::s], 'metal', t); ball(s*.055, .865, .155, .024, .017, .012, 'plain', (.14, .62, .52), 8, 5, g=90)
    pipe(bend((.10, .16, -.22), (.30, .12, -.20), (.20, .15, .14), 7), .03, 'metal', t, 8, taper=.02)
@kind
def drumj():
    lathe(0, 0, [(.20, 0), (.215, .02), (.26, .40), (.265, .60), (.25, .82)], 'plain', O_, 20); disc(0, .852, 0, .235, 'leather', (.93, .84, .66), 20); lathe(0, 0, [(.25, .80), (.272, .81), (.272, .85), (.25, .86), (.235, .852)], 'grain', WOOD, 20); lathe(0, 0, [(.263, .44), (.27, .455), (.27, .495), (.265, .51)], 'plain', BRASS, 20); n = 10
    for i in range(n): a, b, c = 2*PI*i/n, 2*PI*(i + .5)/n, 2*PI*(i + 1)/n; pipe([(.274*math.cos(a), .81, .274*math.sin(a)), (.277*math.cos(b), .47, .277*math.sin(b)), (.274*math.cos(c), .81, .274*math.sin(c))], .008, 'fabric', (.90, .84, .66), 4, cap=False)
# ---------------------------------------------------------------- the neon street
@kind
def stool(): turn([(.19, 0), (.20, .012), (.19, .03), (.06, .06), (.035, .10), (.035, .62)], 'metal', STEEL, 18, cap=False); lathe(0, 0, [(.06, .60), (.17, .66), (.205, .67), (.205, .70)], 'metal', STEEL, 20); turn([(.207, .695), (.21, .72), (.20, .755), (.16, .775)], 'leather', O_, 20); pipe(ring_(.125, .26, 14), .010, 'metal', STEEL, 5, close=True); [pipe([(.03*c, .26, .03*s), (.12*c, .26, .12*s)], .008, 'metal', STEEL, 5, cap=False) for c, s in ((1, 0), (0, 1), (-1, 0), (0, -1))]
@kind
def dtable(): bx(0, .715, 0, .90, .035, .70, 'plain', O_, .014, 2, under=True); bx(0, .722, 0, .912, .020, .712, 'metal', STEEL, .008, under=True); turn([(.23, 0), (.24, .015), (.10, .05), (.045, .09), (.04, .60), (.08, .69), (.14, .712)], 'metal', STEEL, 18); [turn([(.028, .75), (.03, .76), (.022, .82), (.018, .825)], 'plain', c, 8, x, -.26) for x, c in ((-.05, (.80, .18, .14)), (.03, (.94, .74, .18)))]; bx(.13, .75, -.26, .10, .09, .05, 'metal', STEEL, .006)
@kind
def juke():
    n = 18; W, HH = .40, 1.48; arch = [(-W, 0), (W, 0)] + [(W*math.cos(a), HH - W + W*math.sin(a)) for a in np.linspace(0, PI, n)]
    gon(arch, -.29, .24, 'grain', (.42, .20, .14)); fr = [(x*.94, .03 + (y - .03)*.965) for x, y in arch]; gon(fr, .24, .275, 'metal', STEEL, back=False)
    lay, u0, v0, u1, v1 = CELLS['juke']; c = chart(.74, 1.4, 6., .7); q = [(x*.90, .05 + (y - .05)*.945) for x, y in arch]; T3 = ears(q)
    for t in T3: tri([(q[i][0], q[i][1], .279) for i in t], [(u0 + (u1 - u0)*(q[i][0] + .36)/.72, v0 + (v1 - v0)*(q[i][1] - .05)/(1.40)) for i in t], [(q[i][0] + .37, q[i][1]) for i in t], c, (1., 1., 1.), L[lay], 255)
    for k, col, g in ((.985, (1., .52, .20), 235), (.90, (.98, .22, .42), 235)): pts = [(-W*k, .06, .262 + (1 - k)*.2), (-W*k, HH - W, .262 + (1 - k)*.2)] + [(-W*k*math.cos(a), HH - W + W*k*math.sin(a), .262 + (1 - k)*.2) for a in np.linspace(.2, PI - .2, 11)] + [(W*k, HH - W, .262 + (1 - k)*.2), (W*k, .06, .262 + (1 - k)*.2)]; pipe(pts, .026 if k > .95 else .014, 'plain', col, 7, g=g)
    bx(0, 0, .01, .86, .09, .60, 'metal', shade(STEEL, .75), .02)
def cabinet(w, d, h, name, marq, scr, t=(.10, .10, .13)):
    q = [(-d/2, 0), (d/2 - .10, 0), (d/2 - .06, .80), (d/2, .84), (d/2, .90), (d/2 - .30, 1.00), (d/2 - .42, 1.42), (d/2 - .22, 1.50), (d/2 - .20, h - .02), (d/2 - .24, h), (-d/2 + .10, h), (-d/2, h - .12)] # from the side: z, y
    with at(0, 0, 0, PI/2): pr = [(-z, y) for z, y in q]; gon(pr, -w/2 + .03, w/2 - .03, 'plain', t)
    for s in (-1, 1): # the painted sides
        with at(0, 0, 0, PI/2): gon(pr, (w/2 - .03) if s > 0 else -w/2, w/2 if s > 0 else -(w/2 - .03), 'plain', shade(t, 1.3), (.9, .9, .92))
    lay, u0, v0, u1, v1 = CELLS[name]; T3 = ears(q); c0, c1 = chart(d, h, 6.), chart(d, h, 6.)
    for s, c in ((1, c0), (-1, c1)):
        for t3 in T3:
            f = lambda i: q[i]; t3 = t3 if s < 0 else t3[::-1]; tri([(s*(w/2 + .0015), f(i)[1]*.985 + .012, f(i)[0]*.97) for i in t3], [(u0 + (u1 - u0)*(.5 - s*f(i)[0]/d), v0 + (v1 - v0)*f(i)[1]/h) for i in t3], [(d/2 - s*f(i)[0], f(i)[1]) for i in t3], c, (1., 1., 1.), L[lay], 60)
    a = w/2 - .035; D0 = d/2; art4(marq, [(-a, 1.515, D0 - .2175), (a, 1.515, D0 - .2175), (a, h - .035, D0 - .1985), (-a, h - .035, D0 - .1985)], 255); art4(scr, [(-a, 1.015, D0 - .302), (a, 1.015, D0 - .302), (a, 1.41, D0 - .414), (-a, 1.41, D0 - .414)], 255); flat([(-a, .905, D0 + .002), (a, .905, D0 + .002), (a, 1.0, D0 - .297), (-a, 1.0, D0 - .297)], 'metal', (.24, .24, .28)); pipe([(-.17, .955, D0 - .14), (-.17, 1.06, D0 - .13)], .009, 'metal', STEEL, 6); ball(-.17, 1.075, D0 - .13, .028, lay='plain', t=(.90, .16, .14), n=8, m=6); [cy(.02 + (i % 3)*.08, .945 + (i//3)*.024, D0 - .12 - (i//3)*.075, .021, .022, 'plain', c, 10, .004, g=80) for i, c in enumerate(((.95, .75, .15), (.2, .7, .9), (.9, .2, .5), (.3, .8, .4), (.95, .5, .15), (.6, .35, .9)))]; bx(0, .42, D0 - .09, .30, .28, .03, 'metal', (.22, .22, .25), .008); [bx(s*.06, .56, D0 - .073, .035, .06, .012, 'plain', (.95, .35, .15), .004, g=140) for s in (-1, 1)]
@kind
def arcA(): cabinet(.70, .84, 1.80, 'arcA', 'marqA', 'scrA')
@kind
def arcB(): cabinet(.70, .84, 1.80, 'arcB', 'marqB', 'scrB', (.05, .07, .16))
@kind
def pinball():
    for sx in (-1, 1): [bar((sx*.32, .0, z), (sx*.31, h, z), .045, 'metal', STEEL) for z, h in ((.62, .62), (-.56, .70))]
    with at(0, .0, 0, PI/2): q = [(-.66, .58), (.62, .68), (.62, .98), (-.66, .88)]; gon(q, -.33, .33, 'plain', O_)
    c = CELLS['pinf']; art4('pinf', [(-.30, .889, .64), (.30, .889, .64), (.30, .984, -.60), (-.30, .984, -.60)], 190); [bar((s*.325, .892, .66), (s*.325, .994, -.60), .03, 'metal', STEEL) for s in (-1, 1)]; bx(0, .60, .665, .68, .29, .03, 'metal', STEEL, .01, under=True); pipe([(.24, .72, .68), (.24, .72, .72)], .016, 'metal', DARK, 8); bx(-.05, .64, .683, .2, .15, .008, 'plain', (.15, .15, .17)); bx(0, 1.0, -.50, .72, .74, .24, 'plain', O_, .014, under=True); pict('pinb', -.33, .33, 1.09, 1.69, -.3785, 255); bx(0, .94, -.52, .60, .08, .2, 'plain', shade(O_, .7), under=True)
    [cy(x, .93 + .02*i, z, .035, .05, 'plain', col, 10, .008, g=150) for i, (x, z, col) in enumerate(((-.12, .10, (.95, .3, .25)), (.12, .02, (.95, .75, .2)), (0, -.18, (.2, .75, .9))))]
@kind
def gumball():
    turn([(.15, 0), (.165, .015), (.15, .04), (.05, .07), (.03, .10), (.03, .52), (.06, .56), (.15, .60)], 'metal', O_, 18); turn([(.15, .60), (.165, .62), (.13, .86), (.14, .89)], 'metal', O_, 18); ball(0, 1.03, 0, .19, .185, .19, 'plain', (.66, .74, .78), 18, 11, g=20); r = np.random.default_rng(6); C5 = [(.90, .2, .22), (.95, .75, .15), (.2, .55, .85), (.3, .7, .35), (.95, .5, .15), (.95, .95, .92)]
    for i in range(46): a = i*2.4; y = -.75 + 1.05*i/46; q = math.sqrt(max(0, 1 - y*y))*.192; ball(q*math.cos(a), 1.03 + y*.187, q*math.sin(a), .026, lay='plain', t=C5[int(r.integers(6))], n=6, m=4)
    turn([(.14, 1.17), (.15, 1.19), (.12, 1.24), (.03, 1.265), (.02, 1.28)], 'metal', O_, 16); knob(0, .74, .13, .05, .03, 'metal', STEEL, 12); bx(0, .73, .165, .07, .02, .02, 'metal', STEEL, .004, under=True); frus(-.04, .04, .14, .20, .62, -.04, .04, .14, .15, .68, 'metal', STEEL)
@kind
def washer():
    bx(0, .02, 0, .62, .86, .60, 'metal', O_, .02, 2); bx(0, 0, 0, .56, .03, .54, 'plain', DARK); bx(0, .875, 0, .624, .025, .61, 'plain', shade(O_, .96), .008, under=True); pict('washp', -.29, .29, .70, .865, .3015, 190)
    with at(0, .40, .30, lie='z'): lathe(0, 0, [(.235, 0), (.235, .02), (.215, .035), (.185, .03), (.18, .01)], 'metal', STEEL, 26); f = [(.18, .012), (.12, .035), (0.0005, .045)]; lathe(0, 0, f, 'plain', (.12, .17, .24), 22)
    ball(-.04, .37, .305, .10, .07, .02, 'fabric', (.78, .28, .24), 8, 5); ball(.06, .44, .305, .08, .06, .02, 'fabric', (.28, .44, .62), 8, 5); bx(.215, .37, .325, .03, .08, .03, 'metal', STEEL, .008, under=True); bx(-.22, .06, .3015, .12, .09, .004, 'plain', shade(O_, .85))
@kind
def basket(): round_(0, 0, 0, .52, .36, .36, .06, 2, 'wicker', O_, False, 0, 0, 0); pipe([(x, .355, z) for x, z in ((-.27, -.13), (-.21, -.19), (.21, -.19), (.27, -.13), (.27, .13), (.21, .19), (-.21, .19), (-.27, .13))], .022, 'wicker', shade(O_, .9), 6, close=True); [pipe([(s*.27, .33, -.06), (s*.295, .36, -.04), (s*.295, .36, .04), (s*.27, .33, .06)], .012, 'wicker', O_, 5) for s in (-1, 1)]; ball(-.09, .37, .0, .13, .055, .12, 'fabric', (.30, .46, .62), 9, 5); ball(.10, .375, .03, .13, .05, .10, 'fabric', (.86, .84, .78), 9, 5); ball(.02, .385, -.08, .10, .045, .07, 'fabric', (.78, .30, .26), 8, 5)
@kind
def recbin():
    [bx(sx*.45, 0, sz*.32, .05, .66, .05, 'grain', O_, .006) for sx in (-1, 1) for sz in (-1, 1)]; bx(0, .56, 0, .92, .03, .66, 'ply', O_, under=True); [bx(0, .56, s*.335, .95, .24, .025, 'ply', O_, .004, under=True) for s in (-1, 1)]; [bx(x, .56, 0, .025, .24, .66, 'ply', O_, .004, under=True) for x in (-.4625, 0, .4625)]; bx(0, .14, 0, .92, .025, .62, 'ply', O_, under=True); r = np.random.default_rng(9)
    for s in (-1, 1):
        for i in range(11):
            z = -.29 + i*.052; t = CLOTHS[int(r.integers(9))]; h = .90 + .025*r.random()
            with at(s*.232, .59, z, tilt=.10): bx(0, 0, 0, .40, h - .60, .012, 'card', shade(t, 1.1), under=True)
        with at(s*.232, .59, -.29 + 11*.052, tilt=.10): bx(0, 0, 0, .40, .33, .012, 'card', (.9, .9, .9), under=True); pict(('rec1', 'rec4')[s > 0], -.18, .18, -.01, .32, .0075, 0)
        for i in range(8): bx(s*.232 + (i - 3.5)*.045, .165, 0, .035, .32, .34, 'card', CLOTHS[(i*3 + (s > 0)) % 9])
@kind
def speaker():
    bx(0, .03, 0, .56, 1.12, .46, 'grain', O_, .014); [bx(sx*.22, 0, sz*.17, .06, .04, .06, 'plain', RUB) for sx in (-1, 1) for sz in (-1, 1)]; bx(0, .06, .2305, .50, 1.06, .008, 'fabric', (.12, .12, .13))
    for y, r in ((.34, .20), (.80, .13), (1.03, .055)):
        with at(0, y, .236, lie='z'): lathe(0, 0, [(r, 0), (r, .012), (r*.90, .016), (r*.86, .004)], 'metal', (.32, .32, .34), 20); lathe(0, 0, [(r*.86, .004), (r*.36, -.03 if False else .0045)], 'plain', (.17, .17, .18), 18); ball(0, .004, 0, r*.36, r*.14, r*.36, 'plain', (.30, .30, .32), 12, 5, v0=0)
    bx(.17, 1.07, .236, .08, .025, .006, 'metal', BRASS)
@kind
def guitar():
    [pipe([(s*.17, .015, .16), (s*.05, .30, .0), (0, .62, -.13)], .010, 'metal', DARK, 5) for s in (-1, 1)]; pipe([(0, .015, -.18), (0, .62, -.13)], .010, 'metal', DARK, 5); [pipe([(s*.10, .20, .06), (s*.10, .20, .15), (s*.10, .24, .16)], .009, 'metal', DARK, 5) for s in (-1, 1)]; pipe([(-.10, .20, .06), (.10, .20, .06)], .009, 'metal', DARK, 5)
    with at(0, .19, .09, tilt=-.23):
        out = [(0, .0), (.10, .012), (.17, .06), (.195, .14), (.175, .22), (.135, .29), (.14, .345), (.15, .40), (.13, .45), (.08, .475), (0, .48)]; sh = [(-x, y) for x, y in out[::-1]][:-1] + out[:-1]; gon(sh, -.05, .05, 'grain', O_, shade(O_, .55)); gon([(x*.97, .24 + (y - .24)*.97) for x, y in sh], .05, .0515, 'grain', (.86, .62, .34), back=False)
        with at(0, .31, .052, lie='z'): disc(0, 0, 0, .055, 'plain', (.10, .07, .05), 16); lathe(0, 0, [(.066, 0), (.066, .002), (.054, .002)], 'plain', (.30, .16, .10), 16)
        bx(0, .12, .052, .13, .022, .012, 'grain', (.22, .13, .09), .004, under=True); bx(0, .34, .052, .045, .52, .014, 'grain', (.22, .13, .09), under=True); bx(0, .47, .02, .05, .40, .035, 'grain', (.46, .28, .17), .01, under=True); bx(0, .86, .02, .075, .13, .025, 'grain', (.22, .13, .09), .008, under=True); [knob(sx*.05, .885 + i*.035, .012, .010, .012, 'metal', STEEL, 6) for sx in (-1, 1) for i in range(3)]; [pipe([(x, .13, .068), (x*.8, .87, .072)], .0014, 'metal', STEEL, 3, cap=False) for x in np.linspace(-.018, .018, 5)]; [bx(0, y, .0665, .046, .004, .001, 'metal', BRASS, faces='+z') for y in (.44, .50, .555, .605, .65, .69, .73, .765)]
@kind
def news():
    cy(0, 0, 0, .17, .03, 'metal', DARK, 12, .008); bx(0, .03, 0, .12, .30, .12, 'metal', DARK); bx(0, .32, 0, .48, .74, .42, 'metal', O_, .02, 2, under=True); frus(-.24, .24, -.21, .21, 1.05, -.22, .22, -.19, .12, 1.10, 'metal', shade(O_, .9)); bx(0, .60, .2105, .36, .34, .006, 'plain', (.10, .12, .15)); flat([(-.15, .62, .2145), (.15, .62, .2145), (.15, .91, .2145), (-.15, .91, .2145)], 'plain', (.88, .86, .80)); [bx(-.075 if i % 2 else .07, .64 + .028*(i//2), .2145, .12, .008, .001, 'plain', (.4, .4, .4), faces='+z') for i in range(12)]; bx(0, .845, .2145, .27, .045, .0012, 'plain', INK, faces='+z'); bx(0, .52, .22, .20, .025, .03, 'metal', STEEL, .008, under=True); bx(.15, .98, .2105, .09, .06, .02, 'metal', STEEL, .005, under=True); flat([(-.20, .36, .2115), (.20, .36, .2115), (.20, .48, .2115), (-.20, .48, .2115)], 'plain', WHITE); bx(0, .395, .2125, .30, .05, .001, 'plain', shade(O_, .8), faces='+z')
@kind
def mail():
    [bx(sx*.21, 0, sz*.17, .06, .12, .06, 'metal', shade(O_, .7)) for sx in (-1, 1) for sz in (-1, 1)]; n = 9; q = [(-.24, .10), (.24, .10)] + [(.24*math.cos(a), 1.06 + .24*math.sin(a)) for a in np.linspace(0, PI, n)]
    with at(0, 0, 0, PI/2): loft([(-.27, q), (.27, q)], 'metal', O_, caps='+-', big=.5); [loft([(x - .012, [(z*1.03, .1 + (y - .1)*1.012) for z, y in q]), (x + .012, [(z*1.03, .1 + (y - .1)*1.012) for z, y in q])], 'metal', shade(O_, .8), caps='+-') for x in (-.26, .26)]
    bx(0, 1.03, .225, .40, .10, .03, 'metal', shade(O_, .75), .012, under=True); pipe([(-.12, 1.05, .25), (-.12, 1.05, .27), (.12, 1.05, .27), (.12, 1.05, .25)], .009, 'metal', STEEL, 6); flat([(-.17, .62, .2425), (.17, .62, .2425), (.17, .86, .2425), (-.17, .86, .2425)], 'plain', WHITE); [bx(0, .66 + i*.05, .2435, .26 - .04*(i == 0), .014, .001, 'plain', (.35, .38, .45), faces='+z') for i in range(4)]; bx(0, .24, .2405, .36, .30, .006, 'metal', shade(O_, .9), .003); knob(.12, .40, .244, .018, .012, 'metal', STEEL, 8)
@kind
def hydrant():
    turn([(.15, 0), (.16, .02), (.16, .05), (.115, .06), (.115, .52), (.135, .53), (.135, .57), (.11, .58), (.10, .66), (.06, .72), (.035, .735), (.035, .79), (.02, .80)], 'metal', O_, 18); [(pipe([(s*.10, .42, 0), (s*.165, .42, 0)], .048, 'metal', O_, 10), pipe([(s*.165, .42, 0), (s*.185, .42, 0)], .058, 'metal', shade(O_, .8), 6)) for s in (-1, 1)]; pipe([(0, .36, .10), (0, .36, .17)], .062, 'metal', O_, 12); pipe([(0, .36, .17), (0, .36, .19)], .072, 'metal', shade(O_, .8), 6); [cy(.145*math.cos(a), .05, .145*math.sin(a), .012, .018, 'metal', STEEL, 6) for a in np.arange(.4, 6.3, 1.05)]; pipe([(.08, .50, .10), (.11, .42, .15), (.06, .37, .20)], .006, 'metal', DARK, 4)
@kind
def meter():
    cy(0, 0, 0, .10, .02, 'metal', DARK, 12, .006); pipe([(0, .02, 0), (0, 1.05, 0)], .025, 'metal', shade(O_, .7), 8); q = [(-.07, 1.03), (.07, 1.03), (.095, 1.16)] + [(.095*math.cos(a), 1.28 + .105*math.sin(a)) for a in np.linspace(0, PI, 8)] + [(-.095, 1.16)]
    with size(.4): gon(q, -.06, .06, 'metal', O_)
    n = 7; g_ = [(-.065, 1.235), (.065, 1.235)] + [(.065*math.cos(a), 1.29 + .07*math.sin(a)) for a in np.linspace(.1, PI - .1, n)]; gon(g_, .06, .0635, 'plain', (.86, .88, .82), back=False); bx(.01, 1.25, .064, .05, .06, .001, 'plain', (.80, .16, .12), faces='+z'); bx(0, 1.14, .062, .06, .05, .012, 'metal', DARK, .004, under=True); knob(0, 1.09, .06, .02, .02, 'metal', DARK, 8)
@kind
def bench():
    for x in (-.68, .68): pipe([(x, .02, .26), (x, .24, .20), (x, .40, .24), (x, .42, -.14), (x, .82, -.27)], .022, 'metal', DARK, 6); pipe([(x, .02, -.28), (x, .26, -.18), (x, .42, -.14)], .022, 'metal', DARK, 6); pipe([(x, .41, .23), (x, .60, .25), (x, .62, .10), (x, .60, -.19)], .018, 'metal', DARK, 6); bx(x, 0, 0, .06, .03, .60, 'metal', DARK, .008)
    [bx(0, .425, z, 1.62, .032, .088, 'grain', O_, .008, under=True) for z in (.20, .10, 0, -.10)]
    for y, z in ((.52, -.175), (.63, -.21), (.74, -.245)):
        with at(0, y, z, tilt=-.32): bx(0, 0, .02, 1.62, .088, .030, 'grain', O_, .008, under=True)
@kind
def phoneb():
    t = O_; bx(0, 0, 0, .95, .08, .95, 'metal', shade(t, .7), .012); [bx(sx*.425, .08, sz*.425, .09, 2.02, .09, 'metal', t, .012) for sx in (-1, 1) for sz in (-1, 1)]; bx(0, 2.08, 0, .95, .17, .95, 'metal', t, .016, under=True); round_(0, 2.25, 0, .86, .10, .86, .05, 2, 'metal', shade(t, .9), False, 0, 0, 0); 
    for a in range(4):
        with at(0, 0, 0, a*PI/2):
            flat([(-.36, 2.105, .4765), (.36, 2.105, .4765), (.36, 2.225, .4765), (-.36, 2.225, .4765)], 'plain', (1., .94, .80), g=255)
            if a == 0: bx(0, 2.125, .4785, .46, .075, .001, 'plain', INK, faces='+z')
            if a == 2: bx(0, .08, .40, .76, 2.0, .04, 'metal', t); continue
            bx(0, .08, .42, .76, .28, .04, 'metal', t); [bx(0, y, .42, .76, .03, .03, 'metal', t, under=True) for y in np.linspace(.64, 1.80, 5)]; [bx(x, .36, .42, .025, 1.72, .03, 'metal', t) for x in (-.13, .13)]
            c = (.42, .46, .42); flat([(-.38, .36, .418), (.38, .36, .418), (.38, 2.08, .418), (-.38, 2.08, .418)], 'plain', [shade(c, .55), shade(c, .55), (1., .92, .74), (1., .92, .74)], g=70)
    bx(.355, .98, .455, .03, .14, .03, 'metal', BRASS, .008, under=True)
@kind
def vend():
    bx(0, .06, 0, .94, 1.82, .78, 'metal', O_, .02, 2); bx(0, 0, 0, .86, .07, .70, 'metal', DARK); pict('vend', -.445, .445, .10, 1.85, .3915, 235); bx(0, .085, .392, .92, .018, .012, 'metal', STEEL, under=True); [bx(s*.452, .10, .392, .018, 1.75, .016, 'metal', STEEL, .004, under=True) for s in (-1, 1)]; bx(-.10, .22, .392, .50, .16, .014, 'plain', (.07, .07, .09), .004, under=True)
@kind
def scooter():
    t = O_; tyre(0, .22, .58, .22, .10, n=16); tyre(0, .22, -.52, .22, .10, n=16); q = [(-.80, .42), (-.76, .56), (-.60, .68), (-.20, .70), (-.10, .62), (-.12, .36), (-.30, .26), (-.42, .40), (-.58, .44), (-.70, .36)]
    with at(0, 0, 0, PI/2): gon([(-z, y) for z, y in q], -.15, .15, 'plain', t); gon([(-z*1.0, y*.97 + .012) for z, y in q], -.185, .185, 'plain', shade(t, 1.02))
    bx(0, .22, .10, .28, .05, .52, 'plain', shade(t, .85), .014, under=True); round_(0, .69, -.42, .26, .10, .66, .04, 2, 'leather', (.16, .13, .12), True, 0, 0, .012)
    with at(0, .26, .36, tilt=-.20): bx(0, 0, 0, .36, .66, .05, 'plain', t, .02, 2, under=True); bx(0, .40, -.045, .28, .20, .07, 'plain', shade(t, .9), .016, under=True)
    pipe([(0, .88, .26), (0, .22, .56)], .025, 'metal', STEEL, 8); q2 = [(.42, .30), (.44, .42), (.56, .475), (.70, .44), (.80, .32), (.79, .26), (.70, .37), (.56, .42), (.47, .37), (.46, .30)]
    with at(0, 0, 0, PI/2): gon([(-z, y) for z, y in q2], -.075, .075, 'plain', t)
    round_(0, .90, .26, .16, .14, .18, .05, 2, 'plain', t, True, 0, 0, 0); pipe([(-.32, 1.0, .16), (-.12, 1.0, .25), (.12, 1.0, .25), (.32, 1.0, .16)], .014, 'metal', STEEL, 6); [pipe([(s*.23, 1.0, .205), (s*.33, 1.0, .155)], .021, 'plain', RUB, 7) for s in (-1, 1)]; knob(0, .97, .345, .062, .03, 'metal', STEEL, 14); knob(0, .97, .375, .052, .006, 'plain', (1., .95, .80), 14, g=190); [(pipe([(s*.20, 1.0, .22), (s*.24, 1.13, .20)], .006, 'metal', STEEL, 4), knob(s*.245, 1.13, .19, .038, .012, 'metal', DARK, 10)) for s in (-1, 1)]; bx(0, .50, -.815, .10, .06, .03, 'plain', (.9, .14, .12), .008, g=130, under=True); pipe([(.14, .18, -.30), (.15, .20, -.74)], .034, 'metal', STEEL, 8); pipe([(-.10, .22, .02), (-.18, .02, .06)], .010, 'metal', DARK, 5)
@kind
def popcorn():
    t = O_; [bx(sx*.33, 0, sz*.22, .05, .74, .05, 'plain', t, .008) for sx in (-1, 1) for sz in (-1, 1)]; bx(0, .30, 0, .66, .02, .46, 'plain', t, under=True); bx(0, .70, 0, .76, .10, .56, 'plain', t, .012, under=True); [bx(sx*.355, .80, sz*.255, .03, .72, .03, 'metal', BRASS) for sx in (-1, 1) for sz in (-1, 1)]; bx(0, 1.50, 0, .76, .10, .56, 'plain', t, .012, under=True); frus(-.36, .36, -.26, .26, 1.60, -.10, .10, -.07, .07, 1.72, 'plain', t); ball(0, 1.735, 0, .035, lay='metal', t=BRASS, n=8, m=5)
    r = np.random.default_rng(13); bx(0, .80, 0, .66, .16, .46, 'plain', (.93, .84, .58), .05, 1, g=70); [ball((r.random() - .5)*.60, .955 + .05*r.random(), (r.random() - .5)*.40, .035, .03, .035, 'plain', (.98, .92, .70), 5, 4, g=90) for _ in range(38)]; cy(0, 1.22, 0, .12, .16, 'metal', STEEL, 14, .01, under=True); pipe([(0, 1.36, 0), (0, 1.5, 0)], .012, 'metal', STEEL, 5); flat([(-.33, .81, -.24), (.33, .81, -.24), (.33, 1.50, -.24), (-.33, 1.50, -.24)], 'plain', (.95, .62, .36), g=60)
    for i in range(9): x = -.36 + i*.08; bx(x + .04, 1.505, .2815, .04, .09, .003, 'plain', WHITE, faces='+z')
    flat([(-.28, .715, .2815), (.28, .715, .2815), (.28, .785, .2815), (-.28, .785, .2815)], 'plain', (.98, .84, .40)); [tyre(s*.36, .16, -.20, .16, .03, (.75, .18, .16), BRASS, 14) for s in (-1, 1)]
@kind
def cseat():
    for s in (-1, 1): bx(s*.285, .0, -.05, .05, .62, .10, 'metal', DARK, .01); bx(s*.285, .60, .02, .07, .045, .42, 'grain', WOOD2, .014, 2, under=True); bx(s*.285, 0, 0, .07, .02, .34, 'metal', DARK)
    cushion(0, .38, .07, .50, .13, .50, O_, r=.05, puff=.03, under=True)
    with at(0, .42, -.20, tilt=-.16): cushion(0, 0, 0, .52, .56, .13, O_, r=.055, puff=0, under=True); bx(0, -.02, -.075, .48, .54, .02, 'plain', DARK, .008, under=True); [bx(x, .06, .066, .010, .42, .004, 'fabric', shade(O_, .7), under=True) for x in (-.12, 0, .12)]
    bx(0, .84, -.24, .07, .035, .02, 'metal', BRASS, under=True) if False else None
@kind
def rope(): turn([(.15, 0), (.16, .015), (.15, .04), (.05, .065), (.022, .09), (.022, .86), (.036, .88), (.036, .91), (.022, .925)], 'metal', O_, 18); ball(0, .962, 0, .038, lay='metal', t=O_, n=12, m=8); pipe(ring_(.044, .895, 10), .007, 'metal', O_, 5, close=True)
@kind
def luggage():
    t = O_; bx(0, .17, 0, 1.06, .06, .60, 'metal', t, .02, 2, under=True); bx(0, .23, 0, .98, .02, .54, 'carpet', (.62, .16, .18)); [castor(x, z, .085) for x in (-.43, .43) for z in (-.22, .22)]; [bx(x, .10, z, .03, .08, .03, 'metal', DARK) for x in (-.43, .43) for z in (-.22, .22)]
    for z in (-.26, .26): pipe([(-.50, .22, z), (-.50, 1.45, z), (-.42, 1.68, z), (-.22, 1.80, z), (.22, 1.80, z), (.42, 1.68, z), (.50, 1.45, z), (.50, .22, z)], .020, 'metal', t, 8)
    [pipe([(x, 1.80, -.26), (x, 1.80, .26)], .016, 'metal', t, 6) for x in (-.2, .2)]; [pipe([(s*.5, y, -.26), (s*.5, y, .26)], .014, 'metal', t, 6) for s in (-1, 1) for y in (.7, 1.2)]
    round_(-.16, .25, -.02, .60, .44, .24, .035, 2, 'leather', (.50, .28, .18), False, 0, 0, 0); round_(.28, .25, .0, .30, .62, .42, .035, 2, 'leather', (.20, .32, .40), False, 0, 0, 0); round_(-.18, .69, -.02, .46, .30, .22, .035, 2, 'leather', (.64, .52, .34), False, 0, 0, 0); [pipe([(x - .06, y, -.02), (x - .05, y + .035, -.02), (x + .05, y + .035, -.02), (x + .06, y, -.02)], .010, 'leather', DARK, 5) for x, y in ((-.18, .985), (.28, .865))]
@kind
def tyre_(): pass
del KIT['tyre']
def tyres():
    r = np.random.default_rng(4)
    for i in range(4): o = ((r.random() - .5)*.05, (r.random() - .5)*.05); y = i*.178; lathe(*o, [(.20, y + .03), (.235, y), (.30, y), (.33, y + .035), (.335, y + .09), (.33, y + .145), (.30, y + .178), (.235, y + .178), (.20, y + .148)], 'plain', shade((.15, .15, .155), .9 + .25*r.random()), 20); [lathe(*o, [(.334, y + q), (.338, y + q + .012), (.334, y + q + .024)], 'plain', (.09, .09, .09), 20) for q in (.05, .10)]
    disc(o[0], .66, o[1], .21, 'plain', (.04, .04, .04), 14)
KIT['tyre'] = tyres
@kind
def aboard():
    for s in (-1, 1):
        with at(0, 0, s*.26, 0, tilt=-s*.27): 
            bx(0, 0, 0, .62, .98, .03, 'grain', O_, .010, 2, under=True)
            if s > 0: pict('menu', -.27, .27, .30, .90, .0165, 0, part=(.18, .82, 0, 1)); bx(0, .06, .0165, .52, .2, .002, 'plain', (.13, .17, .16), faces='+z')
            else:
                with at(0, 0, 0, PI): pict('menu', -.27, .27, .30, .90, .0165, 0, part=(.18, .82, 0, 1))
    [pipe([(s*.30, .42, -.15), (s*.30, .42, .15)], .005, 'metal', STEEL, 4) for s in (-1, 1)]
# ---------------------------------------------------------------- the market
def wires(p0, p1, q0, q1, n, m, r, t): # a grid of wires on the four corners p0 p1 (below), q0 q1 (above)
    p0, p1, q0, q1 = [np.array(e, float) for e in (p0, p1, q0, q1)]; [pipe([tuple(p0 + (p1 - p0)*i/n), tuple(q0 + (q1 - q0)*i/n)], r, 'metal', t, 3, cap=False) for i in range(1, n)]; [pipe([tuple(p0 + (q0 - p0)*j/m), tuple(p1 + (q1 - p1)*j/m)], r, 'metal', t, 3, cap=False) for j in range(1, m)]
@kind
def strolley():
    t = STEEL; [castor(sx*.22, sz*.38, .06) for sx in (-1, 1) for sz in (-1, 1)]; [bx(sx*.22, .10, sz*.38, .03, .04, .05, 'metal', DARK) for sx in (-1, 1) for sz in (-1, 1)]
    for s in (-1, 1): pipe([(s*.22, .14, .40), (s*.23, .16, -.38), (s*.25, .45, -.42), (s*.27, .98, -.47)], .013, 'metal', t, 6); pipe([(s*.22, .14, .36), (s*.24, .44, .10)], .010, 'metal', t, 5)
    a, b = [(-.22, .46, -.36), (.22, .46, -.36), (.18, .50, .40), (-.18, .50, .40)], [(-.27, .96, -.44), (.27, .96, -.44), (.24, .90, .48), (-.24, .90, .48)]
    [pipe([a[i], b[i]], .008, 'metal', t, 5) for i in range(4)]; pipe(a, .008, 'metal', t, 5, close=True); pipe(b, .010, 'metal', t, 5, close=True); [wires(a[i], a[(i + 1) % 4], b[i], b[(i + 1) % 4], 9 if i % 2 else 6, 5, .0032, t) for i in range(4)]; wires(a[0], a[1], a[3], a[2], 6, 8, .0032, t)
    pipe([(-.27, .99, -.47), (.27, .99, -.47)], .021, 'plain', O_, 8); bx(0, 1.0, -.46, .20, .05, .025, 'plain', O_, .008, under=True); [bx(x, .505, z, w, h, d, 'card', c) for x, z, w, h, d, c in ()]
def carton(name, w, h, d, t): bx(0, 0, 0, w, h, d, 'plain', t); pict(name, -w/2, w/2, 0, h, d/2 + .0006, 0); 
@kind
def cer():
    carton('cer1', .295, .41, .10, (.78, .18, .17))
    with at(0, 0, 0, PI): pict('cer1', -.1475, .1475, 0, .41, .0506, 0)
@kind
def cer2():
    carton('cer4', .295, .41, .10, (.20, .55, .34))
    with at(0, 0, 0, PI): pict('cer4', -.1475, .1475, 0, .41, .0506, 0)
@kind
def tins():
    k = 0
    for j, n in enumerate((10, 9, 7, 5, 3, 1)):
        y = j*.166; r = .27*(n/10)**1.05 if n > 1 else 0
        for i in range(n): a = 2*PI*i/n + j*.3; x, z = r*math.cos(a), r*math.sin(a); cy(x, y, z, .062, .16, 'metal', STEEL, 10, .006, top=True); label(x, z, .0628, y + .018, y + .142, 'tin1' if j % 2 == 0 else 'tin3', 1, 10, a0=-a + PI/2 - PI if False else 0)
        if n > 3: disc(0, y + .158, 0, r, 'card', (.80, .74, .62), 14)
@kind
def melon():
    ball(0, .14, 0, .17, .142, .165, 'plain', O_, 18, 10); n = 9
    for i in range(n): a = 2*PI*i/n; pts = [(.1705*math.cos(b)*math.cos(a + .06*math.sin(b*9)), .14 + .1425*math.sin(b), .1655*math.cos(b)*math.sin(a + .06*math.sin(b*9))) for b in np.linspace(-1.2, 1.4, 9)]; pipe(pts, .006, 'plain', shade(O_, .5), 3, cap=False)
    pipe([(0, .275, 0), (.02, .30, .01)], .008, 'bark', (.5, .42, .24), 5)
@kind
def freezer():
    bx(0, .06, 0, 1.62, .80, .78, 'metal', O_, .03, 2); bx(0, 0, 0, 1.5, .08, .68, 'plain', DARK); bx(0, .84, 0, 1.65, .05, .80, 'plain', (.30, .33, .38), .016, 2, under=True); [flat([(s*.39 - .37, .892, .34), (s*.39 + .37, .892, .34), (s*.39 + .37, .892, -.34), (s*.39 - .37, .892, -.34)], 'plain', [(.36, .56, .68), (.36, .56, .68), (.62, .82, .92), (.62, .82, .92)], g=120) for s in (-1, 1)]; [bx(s*.39, .892, .30, .30, .022, .03, 'metal', STEEL, .008) for s in (-1, 1)]; bx(0, .892, 0, .03, .01, .70, 'metal', STEEL); pict('frozen', -.52, .52, .36, .64, .3915, 60); bx(0, .20, .3905, 1.5, .02, .008, 'metal', STEEL, under=True)
@kind
def water():
    for i in range(3):
        for j in range(2): x, z = -.135 + i*.135, -.065 + j*.13; turn([(.05, 0), (.062, .015), (.062, .20), (.055, .235), (.022, .28), (.02, .295)], 'plain', (.62, .80, .92), 10, x, z); cy(x, .295, z, .024, .03, 'plain', O_, 8, .004); cy(x, .09, z, .0628, .07, 'plain', O_, 10, top=False)
    bx(0, .10, 0, .405, .006, .262, 'plain', (.84, .90, .94), under=True) if False else pipe([(-.16, .30, 0), (-.08, .33, 0), (.08, .33, 0), (.16, .30, 0)], .010, 'plain', WHITE, 5)
def slats(w, h, d, t, lay='grain'): # an open crate of slats
    [bx(sx*(w/2 - .02), 0, sz*(d/2 - .02), .035, h, .035, lay, shade(t, .85)) for sx in (-1, 1) for sz in (-1, 1)]
    for i in range(3): y = .015 + i*(h - .02)/3; q = (h - .02)/3 - .02; [bx(0, y, s*(d/2 - .003), w, q, .012, lay, t, .003, under=True) for s in (-1, 1)]; [bx(s*(w/2 - .003), y, 0, .012, q, d - .02, lay, t, .003, under=True) for s in (-1, 1)]
    bx(0, .01, 0, w - .03, .012, d - .03, lay, shade(t, .7))
@kind
def fruit(): slats(.62, .24, .42, O_); r = np.random.default_rng(15); [ball(-.23 + (i % 5)*.115 + .02*(j % 2) + .01*r.random(), .225 + .012*r.random() + (.075 if k else 0), -.13 + j*.088 + (.04 if k else 0), .058, .055, .058, 'plain', shade((.95, .52, .12), .88 + .2*r.random()), 8, 6) for k in (0, 1) for j in range(4 - k) for i in range(5 - k)]
@kind
def disp():
    bx(0, 0, 0, .60, .10, .40, 'card', shade(O_, .9)); [bx(s*.295, .10, 0, .01, .90, .40, 'card', O_) for s in (-1, 1)]; bx(0, .10, -.195, .60, 1.05, .01, 'card', O_); pict('disp', -.30, .30, 1.0, 1.55, -.1895, 40, part=(0, 1, .55, 1)); 
    with at(0, 0, 0, PI): bx(0, 1.0, .195, .60, .55, .004, 'card', (.85, .75, .55))
    for y in (.10, .40, .70):
        bx(0, y - .004, 0, .58, .014, .38, 'card', shade(O_, .8), under=True); bx(0, y + .0, .1965, .60, .045, .006, 'plain', (.80, .20, .16), under=True)
        for i in range(5):
            for j in range(3): x, z = -.225 + i*.1125, -.12 + j*.11; cy(x, y + .010, z, .045, .19, 'plain', ((.16, .30, .66), (.85, .22, .18), (.95, .70, .16))[(i + (y > .3) + (y > .6)) % 3], 8, .012); lathe(x, z, [(.0456, y + .07), (.0456, y + .13)], 'plain', WHITE, 8)
@kind
def bigbot(): turn([(.24, 0), (.29, .02), (.305, .08), (.305, .22), (.285, .27), (.285, .33), (.305, .38), (.305, .98), (.27, 1.14), (.16, 1.42), (.10, 1.60), (.095, 1.74)], 'plain', O_, 24); label(0, 0, .3065, .50, .90, 'disp', 2, 24, 0) if False else lathe(0, 0, [(.3065, .48), (.3075, .50), (.3075, .90), (.3065, .92)], 'plain', WHITE, 24); [bx(0, 0, 0, .001, .001, .001, 'plain', WHITE) for _ in ()]; cy(0, 1.74, 0, .12, .18, 'plain', (.90, .26, .20), 18, .015, under=True); [lathe(0, 0, [(.1205, 1.77 + i*.04), (.1235, 1.78 + i*.04), (.1205, 1.79 + i*.04)], 'plain', (.75, .2, .16), 18) for i in range(3)]; lathe(0, 0, [(.309, .60), (.309, .80)], 'plain', (.93, .44, .16), 24); [lathe(0, 0, [(.3095, y), (.3095, y + .02)], 'plain', (.98, .85, .5), 24) for y in (.62, .76)]
@kind
def baskets():
    for i in range(6):
        y = i*.085; k = 1 - .0*i; frus(-.21, .21, -.13, .13, y, -.25, .25, -.17, .17, y + .20, 'plain', shade(O_, .92 + .1*(i % 2))); 
        with twice(): frus(-.205, .205, -.125, .125, y + .012, -.243, .243, -.163, .163, y + .20, 'plain', shade(O_, .72), faces='+x-x+z-z')
        pipe([(-.25, y + .20, -.17), (.25, y + .20, -.17), (.25, y + .20, .17), (-.25, y + .20, .17)], .009, 'plain', O_, 4, close=True)
    [pipe([(s*.25, .60, .0), (s*.18, .62, .165 if s > 0 else -.165)], .008, 'metal', STEEL, 5) for s in ()]
# ---------------------------------------------------------------- the ship
@kind
def cannon():
    for s in (-1, 1): 
        with at(0, 0, 0, PI/2): gon([(.62, .12), (.62, .40), (.36, .46), (.30, .60), (-.02, .64), (-.10, .74), (-.42, .74), (-.42, .12)], s*.235 - .045, s*.235 + .045, 'grain', WOOD)
        for z in (.30, -.48): knob(0, 0, 0, .001, .001) if False else tyre(s*.32, .15 if z > 0 else .13, z, .15 if z > 0 else .13, .10, WOOD2, (.3, .28, .27), 14)
    [pipe([(-.36, y, z), (.36, y, z)], .028, 'grain', WOOD2, 6) for y, z in ((.15, .30), (.13, -.48))]; bx(0, .22, -.10, .40, .06, .80, 'grain', WOOD, .008, under=True); bx(0, .28, -.42, .22, .20, .16, 'grain', WOOD2, .008, under=True)
    with at(0, .66, -.62, lie='z', tilt=-.06): turn([(.001, -.17), (.05, -.16), (.055, -.11), (.03, -.07), (.10, -.03), (.165, 0), (.18, .02), (.18, .07), (.165, .09), (.155, .50), (.17, .52), (.17, .57), (.15, .59), (.125, 1.16), (.15, 1.22), (.155, 1.28), (.135, 1.31), (.09, 1.315)], 'metal', O_, 20, cap=False); disc(0, 1.31, 0, .092, 'plain', BLACK, 14)
    pipe([(-.27, .66, .02), (.27, .66, .02)], .05, 'metal', O_, 10)
@kind
def balls():
    r = .125; d = 2*r*.985; k = 0; h = d*.8165
    for lv, n in enumerate((3, 2, 1)):
        for i in range(n):
            for j in range(n - i): x = (i + j/2 - (n - 1)/2*.0 - (n - 1)/2 + 0)*d + (0 if True else 0); z = j*d*.866 - (n - 1)*d*.866/3; ball(x, .09 + r*.55 + lv*h*.62, z, r, lay='metal', t=shade(O_, .95 + .1*(k % 2)), n=14, m=9); k += 1
    bx(0, 0, 0, .76, .05, .74, 'grain', WOOD, .008); [bx(0, .05, s*.35, .76, .06, .04, 'grain', WOOD, .006) for s in (-1, 1)]; [bx(s*.36, .05, 0, .04, .06, .74, 'grain', WOOD, .006) for s in (-1, 1)]
@kind
def anchor():
    pipe([(0, .10, 0), (0, 1.28, 0)], .055, 'worn', O_, 8, taper=.04); pipe([(.09*math.cos(a), 1.42 + .09*math.sin(a), 0) for a in np.linspace(0, 2*PI, 15)[:-1]], .024, 'worn', O_, 7, close=True); pipe([(-.30, 1.22, 0), (.30, 1.22, 0)], .035, 'worn', O_, 8); [ball(s*.31, 1.22, 0, .05, lay='worn', t=O_, n=8, m=6) for s in (-1, 1)]
    for s in (-1, 1): pipe(bend((0, .07, 0), (s*.40, .06, 0), (s*.47, .44, 0), 7), .055, 'worn', O_, 8, taper=.035); gon([(s*.34, .36), (s*.545, .42), (s*.50, .62)][::s], -.075, .075, 'worn', O_)
    bx(0, 0, 0, .34, .06, .36, 'grain', WOOD, .008); [bar((0, .04, s*.16), (0, .60, s*.05), .05, 'grain', WOOD) for s in (-1, 1)]; pipe([(0, 1.45, .02), (.05, 1.2, .07), (-.04, .8, .07), (.10, .30, .10), (.16, .07, .12)], .018, 'bark', (.76, .62, .42), 6)
@kind
def ropec():
    for i in range(7): a = [(.32, 0), (.32, .062), (.315, .124), (.31, .186), (.25, .02), (.24, .20), (.30, .25)][i]; pipe(ring_(a[0], a[1] + .034, 20, .01*math.sin(i*2.), .01*math.cos(i*2.)), .036, 'bark', shade(O_, .9 + .05*(i % 3)), 7, close=True)
    pipe([(.28, .30, .10), (.36, .20, .16), (.37, .04, .10), (.30, .03, -.10)], .03, 'bark', O_, 7); lathe(0, 0, [(.21, .24), (.20, .02)], 'bark', shade(O_, .5), 16)
@kind
def shipw():
    for s in (-1, 1): bar((s*.30, 0, -.14), (s*.11, .92, -.14), .09, 'grain', WOOD2)
    bx(0, 0, -.12, .80, .07, .26, 'grain', WOOD2, .01); bx(0, .84, -.14, .26, .20, .16, 'grain', WOOD2, .01, under=True); pipe([(0, .95, -.12), (0, .95, .12)], .05, 'metal', BRASS, 10); n = 8
    with at(0, .95, .06, lie='z'): lathe(0, 0, [(.33, -.028), (.40, -.028), (.40, .028), (.33, .028), (.33, -.028)], 'grain', O_, 28); lathe(0, 0, [(.355, .0285), (.375, .031), (.38, .0285)][::-1], 'metal', BRASS, 28); turn([(.09, -.04), (.10, 0), (.09, .045)], 'grain', O_, 16)
    for i in range(n): a = i*2*PI/n + PI/8; c, s = math.cos(a), math.sin(a); f = lambda r: (r*c, .95 + r*s, .06); pipe([f(.08), f(.20), f(.34)], .017, 'grain', O_, 7); pipe([f(.39), f(.44), f(.50), f(.565)], .020, 'grain', O_, 7, taper=.026)
@kind
def fishc():
    slats(.80, .22, .50, O_, 'plain'); r = np.random.default_rng(16); bx(0, .02, 0, .74, .15, .44, 'plain', (.80, .86, .90), .02, 1)
    for i in range(9): x = -.30 + i*.075; a = (r.random() - .5)*.5; y = .20 + .02*(i % 3); t = shade((.60, .68, .74), .85 + .3*r.random()); 
    for i in range(9):
        with at(-.30 + i*.075, .19 + .018*(i % 3), (r.random() - .5)*.05, (r.random() - .5)*.6): ball(0, 0, 0, .034, .045, .17, 'metal', shade((.62, .70, .76), .85 + .3*r.random()), 8, 7); flat([(0, .0, -.15), (0, .06, -.23), (0, -.03, -.23)], 'metal', (.5, .56, .62)); flat([(0, .0, -.15), (0, -.03, -.23), (0, .06, -.23)], 'metal', (.5, .56, .62)); ball(.028, .012, .125, .008, lay='plain', t=BLACK, n=5, m=4)
@kind
def lifer():
    n = 20
    with at(0, .36, .055, lie='z'):
        for k in range(4): lathe(0, 0, [(.36 - .075 + .075*math.cos(b), .055*math.sin(b)) for b in np.linspace(-PI/2, PI/2, 6)][::1], 'plain', O_, 6, a0=k*PI/2 + .25, a1=(k + 1)*PI/2 - .25); lathe(0, 0, [(.36 - .075 + .075*math.cos(b), .055*math.sin(b)) for b in np.linspace(PI/2, PI*1.5, 6)], 'plain', O_, 6, a0=k*PI/2 + .25, a1=(k + 1)*PI/2 - .25); lathe(0, 0, [(.36 - .075 + .079*math.cos(b), .059*math.sin(b)) for b in np.linspace(-PI/2, PI/2, 6)], 'plain', WHITE, 3, a0=k*PI/2 - .25, a1=k*PI/2 + .25); lathe(0, 0, [(.36 - .075 + .079*math.cos(b), .059*math.sin(b)) for b in np.linspace(PI/2, PI*1.5, 6)], 'plain', WHITE, 3, a0=k*PI/2 - .25, a1=k*PI/2 + .25)
    pipe([(.355*math.cos(a)*(1.0 if i % 2 == 0 else 1.0), .36 + .355*math.sin(a), .06 + (.0 if i % 2 == 0 else .03)) for i, a in enumerate(np.linspace(0, 2*PI, 17)[:-1])], .008, 'fabric', (.86, .80, .66), 4, close=True)
# ---------------------------------------------------------------- the TV studios
@kind
def scam():
    cy(0, .10, 0, .34, .06, 'metal', DARK, 16, .015, under=True); [castor(.28*math.cos(a), .28*math.sin(a), .055) for a in (PI/2, PI/2 + 2.094, PI/2 + 4.189)]; turn([(.17, .16), (.15, .22), (.11, .30), (.11, .86), (.09, .90), (.09, 1.02)], 'metal', shade(DARK, 1.4), 16); pipe(ring_(.27, .72, 18), .014, 'plain', DARK, 6, close=True); [pipe([(.10*c, .72, .10*s), (.27*c, .72, .27*s)], .010, 'metal', DARK, 5) for c, s in ((1, 0), (0, 1), (-1, 0), (0, -1))]; bx(0, 1.02, 0, .20, .06, .26, 'metal', DARK, .01, under=True)
    bx(0, 1.08, .0, .34, .34, .52, 'metal', O_, .02, 2, under=True); bx(0, 1.12, .38, .26, .26, .28, 'metal', shade(O_, 1.25), .02, 2, under=True); bx(0, 1.13, .53, .28, .24, .05, 'plain', BLACK, .01, under=True); flat([(-.11, 1.15, .5565), (.11, 1.15, .5565), (.11, 1.35, .5565), (-.11, 1.35, .5565)], 'plain', [(.05, .07, .12), (.05, .07, .12), (.22, .30, .46), (.16, .20, .34)]); bx(0, 1.42, -.02, .10, .06, .34, 'metal', DARK, .01, under=True); bx(0, 1.44, -.20, .30, .18, .16, 'plain', O_, .014, under=True)
    with at(0, 1.44, -.2, PI): pict('mon', -.13, .13, .02, .16, .0815)
    bx(0, 1.425, .20, .07, .03, .05, 'plain', (1., .16, .12), .008, g=255, under=True); [(pipe([(s*.14, 1.10, -.22), (s*.27, 1.0, -.50)], .014, 'metal', DARK, 6), pipe([(s*.25, 1.015, -.46), (s*.275, .995, -.53)], .021, 'plain', RUB, 7)) for s in (-1, 1)]; pict('quiet', .0, .0001, .0, .0001, 0) if False else None; pipe(bend((.10, 1.10, -.26), (.36, .30, -.34), (.20, .13, -.26)), .013, 'plain', BLACK, 5)
@kind
def qdesk():
    q = [(-.30, 0), (.20, 0), (.27, .95), (.27, 1.02), (-.02, 1.10), (-.30, 1.10)]
    with at(0, 0, 0, PI/2): gon([(-z, y) for z, y in q], -.39, .39, 'plain', O_)
    [bx(s*.405, 0, -.01, .03, 1.02, .52, 'plain', shade(O_, .7), .010) for s in (-1, 1)]; art4('lcd', [(-.25, .66, .2505), (.25, .66, .2505), (.25, .82, .2622), (-.25, .82, .2622)]); [bar((-.36, y, .205 + y*.0737), (.36, y, .205 + y*.0737), .022, 'plain', (1., .80, .35), g=235) for y in (.10, .56, .92)]; art4('show', [(-.33, .16, .2168), (.33, .16, .2168), (.33, .46, .2389), (-.33, .46, .2389)], 170); cy(0, 1.055, .13, .062, .022, 'metal', STEEL, 16, .006); 
    ball(0, 1.075, .13, .052, .038, .052, 'plain', (.95, .20, .16), 14, 6, v0=0, g=190); pipe([(.22, 1.05, .10), (.22, 1.16, .16), (.21, 1.20, .19)] if False else [(.22, 1.05, .08), (.22, 1.10, .10)], .007, 'metal', DARK, 5)
@kind
def trophy(): bx(0, 0, 0, .20, .10, .20, 'marble', (.20, .20, .22), .010); bx(0, .035, .1005, .11, .035, .002, 'metal', O_, faces='+z'); turn([(.07, .10), (.075, .115), (.03, .14), (.02, .19), (.032, .21), (.02, .235), (.06, .27), (.115, .34), (.14, .44), (.145, .56), (.152, .575), (.14, .575), (.12, .50)], 'metal', O_, 20, cap=False); disc(0, .52, 0, .125, 'metal', shade(O_, .5), 14); [pipe([(s*.125, .36, 0), (s*.165, .40, 0), (s*.175, .49, 0), (s*.14, .54, 0)], .011, 'metal', O_, 6) for s in (-1, 1)]; ball(0, .56, 0, .001, lay='metal', t=O_, n=3, m=3) if False else None; s5 = [(.045*math.cos(a + PI/2)*(1 if i % 2 == 0 else .45), .45 + .045*math.sin(a + PI/2)*(1 if i % 2 == 0 else .45)) for i, a in enumerate(np.linspace(0, 2*PI, 11)[:-1])]; gon(s5, .135, .150, 'metal', shade(O_, 1.2), back=False)
@kind
def prize():
    t = (.96, .88, .62); bx(0, 0, 0, .68, .54, .68, 'paper', O_, .008); bx(0, .54, 0, .72, .10, .72, 'paper', shade(O_, 1.06), .008, under=True); [bx(0, 0, 0, w, .642, d, 'fabric', t, .0) for w, d in ((.085, .725), (.725, .085))]
    with twice():
        for a in (0, 1.57, 3.14, 4.71): b = a + .4; c, s = math.cos(b), math.sin(b); pts = [np.array(p) for p in ((0, .645, 0), (.10*c, .72, .10*s), (.19*c, .735, .19*s), (.20*c, .68, .20*s), (.10*c, .65, .10*s), (0, .648, 0))]; n = np.array((-s, 0, c))*.034; ch = chart(.5, .07, 6., .1); [quad([tuple(p - n), tuple(q - n), tuple(q + n), tuple(p + n)], [(i*.1, 0), (i*.1 + .1, 0), (i*.1 + .1, .07), (i*.1, .07)], [(i*.1, 0), (i*.1 + .1, 0), (i*.1 + .1, .07), (i*.1, .07)], ch, t, L['fabric']) for i, (p, q) in enumerate(zip(pts, pts[1:]))]
    ball(0, .665, 0, .035, .025, .035, 'fabric', shade(t, .9), 8, 5)
@kind
def letter():
    n_ = [(-.46, .06), (-.24, .06), (-.24, .72), (.22, .06), (.46, .06), (.46, 1.22), (.24, 1.22), (.24, .56), (-.22, 1.22), (-.46, 1.22)]; gon(n_, -.10, .10, 'plain', O_); gon([(x*.93, .64 + (y - .64)*.955) for x, y in n_], .10, .102, 'plain', shade(O_, .55), back=False); bx(0, 0, 0, .95, .06, .30, 'plain', DARK, .01)
    pts = [(-.35, y) for y in np.linspace(.13, 1.15, 8)] + [(-.35 + .70*k, 1.15 - 1.02*k) for k in np.linspace(.13, .87, 6)] + [(.35, y) for y in np.linspace(.13, 1.15, 8)]; [ball(x, y, .108, .026, .026, .024, 'plain', (1., .88, .58), 7, 5, g=255) for x, y in pts]
@kind
def fridge():
    round_(0, .06, 0, .74, 1.68, .64, .09, 3, 'plain', O_, True, 1, 0, 0); bx(0, 0, 0, .64, .08, .54, 'plain', DARK); bx(0, 1.24, .02, .744, .014, .61, 'plain', shade(O_, .5), under=True); round_(0, .10, .30, .69, 1.12, .07, .032, 2, 'plain', shade(O_, 1.04), True, 1, 0, 0); round_(0, 1.27, .30, .69, .42, .07, .032, 2, 'plain', shade(O_, 1.04), True, 0, 0, 0); [pipe([(-.28, y, .335), (-.28, y + .03, .365), (-.28, y + h - .03, .365), (-.28, y + h, .335)], .014, 'metal', STEEL, 7) for y, h in ((.78, .34), (1.32, .22))]; bx(.13, 1.45, .3365, .24, .035, .006, 'metal', STEEL, .002, under=True); pict('rec2', .05, .17, .92, 1.04, .3365, 0); pict('post3', -.08, .02, .86, 1.0, .3365, 0)
@kind
def stove():
    bx(0, .05, 0, .66, .84, .60, 'plain', O_, .012); bx(0, 0, 0, .60, .06, .54, 'plain', DARK); bx(0, .885, 0, .665, .018, .62, 'metal', (.16, .16, .17), .005); [lathe(x, z, [(r, .903), (r - .004, .912), (r - .02, .912), (r - .024, .904)], 'metal', (.30, .30, .31), 14) for x, z, r in ((-.16, .13, .10), (.16, .13, .085), (-.16, -.14, .085), (.16, -.14, .10))]; [pipe([(x - .09, .918, z), (x + .09, .918, z)], .006, 'metal', DARK, 4) for x, z in ((-.16, .13), (.16, .13), (-.16, -.14), (.16, -.14))]; bx(0, .22, .30, .58, .46, .02, 'plain', shade(O_, .96), .008, under=True); bx(0, .30, .3115, .42, .27, .004, 'plain', (.10, .09, .09), .001, under=True); pipe([(-.23, .635, .31), (-.23, .635, .35), (.23, .635, .35), (.23, .635, .31)], .012, 'metal', STEEL, 6); [knob(x, .79, .30, .026, .025, 'plain', DARK, 10) for x in (-.24, -.12, 0, .12, .24)]; flat([(-.18, .32, .3145), (.18, .32, .3145), (.18, .40, .3145), (-.18, .40, .3145)], 'plain', [(.9, .42, .12), (.9, .42, .12), (.28, .12, .07), (.28, .12, .07)], g=110)
@kind
def mixer(): round_(0, 0, .02, .20, .05, .34, .022, 2, 'plain', O_, False, 0, 0, 0); round_(0, .04, -.11, .10, .24, .10, .035, 2, 'plain', O_, True, 1, 0, 0); round_(0, .24, .01, .125, .125, .34, .055, 3, 'plain', O_, True, 0, 0, 0); turn([(.05, .05), (.07, .055), (.10, .10), (.112, .18), (.116, .185)], 'metal', STEEL, 16, 0, .08, cap=False); disc(0, .165, .08, .105, 'plain', (.95, .86, .70), 14); pipe([(0, .25, .09), (0, .15, .09)], .012, 'metal', STEEL, 6); bx(0, .30, .0, .128, .012, .30, 'metal', STEEL, under=True); knob(.0, .30, .18, .022, .012, 'metal', STEEL, 10); knob(-.055, .13, -.075, .014, .01, 'metal', DARK, 8) if False else None
@kind
def cake():
    turn([(.10, 0), (.11, .01), (.035, .03), (.03, .08), (.20, .10), (.205, .115)], 'plain', WHITE, 20); turn([(.17, .115), (.175, .125), (.175, .205), (.165, .22)], 'plain', O_, 20); turn([(.115, .22), (.12, .23), (.12, .305), (.11, .32)], 'plain', (.97, .94, .88), 18); [ball(.172*math.cos(a), .212, .172*math.sin(a), .022, .017, .022, 'plain', (.97, .94, .88), 6, 4) for a in np.linspace(0, 2*PI, 17)[:-1]]; [ball(.113*math.cos(a), .312, .113*math.sin(a), .017, .014, .017, 'plain', O_, 6, 4) for a in np.linspace(0, 2*PI, 13)[:-1]]; [ball(.06*math.cos(a), .33, .06*math.sin(a), .02, lay='plain', t=(.80, .14, .18), n=7, m=5) for a in (.3, 1.6, 2.8, 4.1, 5.3)]; cy(0, .32, 0, .008, .05, 'plain', (.4, .7, .8), 6); flame(0, .37, 0, .035)
@kind
def cpot(): turn([(.13, 0), (.14, .015), (.145, .16), (.152, .17)], 'metal', O_, 20, cap=False); turn([(.153, .17), (.15, .185), (.10, .21), (.04, .22)], 'metal', shade(O_, .94), 20); cy(0, .22, 0, .012, .02, 'metal', STEEL, 6); ball(0, .25, 0, .026, .018, .026, 'plain', BLACK, 8, 5); [pipe([(s*.14, .145, -.035), (s*.195, .15, -.03), (s*.195, .15, .03), (s*.14, .145, .035)], .011, 'plain', BLACK, 6) for s in (-1, 1)]
# ---------------------------------------------------------------- the manor
@kind
def armour():
    t = O_; d = shade(O_, .68); bx(0, 0, 0, .68, .08, .50, 'grain', WOOD2, .014)
    for s in (-1, 1): round_(s*.115, .08, .05, .12, .09, .28, .035, 2, 'metal', t, True, 0, 0, 0); lathe(s*.115, 0, [(.058, .13), (.075, .30), (.062, .45), (.075, .50), (.078, .56), (.070, .60), (.095, .74), (.10, .86)], 'metal', t, 12); ball(s*.115, .53, .03, .075, .07, .07, 'metal', shade(t, 1.05), 10, 6); ball(s*.25, 1.40, 0, .125, .10, .115, 'metal', t, 12, 7); pipe([(s*.27, 1.36, 0), (s*.315, 1.12, .03), (s*.27, .90, .14)], .062, 'metal', t, 9, taper=.05); ball(s*.315, 1.12, .02, .072, .07, .072, 'metal', shade(t, 1.05), 9, 6); ball(s*.262, .86, .165, .052, .06, .055, 'metal', d, 8, 6)
    lathe(0, 0, [(.19, .80), (.225, .84), (.17, 1.0)], 'metal', t, 16); r = [(.86, .155, .125), (1.02, .155, .125), (1.18, .205, .165), (1.34, .22, .165), (1.44, .16, .12), (1.49, .08, .075)]; loft_ = []; n = 16; ch = chart(1.2, .7, 6., .4)
    for (y0, a0, b0), (y1, a1, b1) in zip(r, r[1:]):
        for i in range(n): p, q = -2*PI*i/n, -2*PI*(i + 1)/n; f = lambda a, b, y, e: (a*math.cos(e), y, b*math.sin(e)*(1.15 if math.sin(e) > .7 else 1)); st = [(1.2*i/n, y0 - .86), (1.2*(i + 1)/n, y0 - .86), (1.2*(i + 1)/n, y1 - .86), (1.2*i/n, y1 - .86)]; quad([f(a0, b0, y0, p), f(a0, b0, y0, q), f(a1, b1, y1, q), f(a1, b1, y1, p)], st, st, ch, t, L['metal'])
    lathe(0, 0, [(.158, .985), (.168, 1.0), (.168, 1.04), (.158, 1.055)], 'leather', (.30, .18, .12), 14); turn([(.085, 1.49), (.115, 1.53), (.12, 1.66), (.10, 1.76), (.05, 1.81), (.015, 1.825)], 'metal', t, 16); bx(0, 1.655, .108, .17, .018, .03, 'plain', BLACK, .005, under=True); frus(-.05, .05, .06, .10, 1.50, -.012, .012, .10, .15, 1.65, 'metal', t); bx(0, 1.68, 0, .014, .16, .22, 'metal', BRASS, .006, under=True); pipe([(0, 1.82, -.02), (0, 1.90, -.06), (0, 1.86, -.16), (0, 1.74, -.20)], .030, 'fabric', (.72, .16, .16), 7, taper=.012)
    pipe([(.265, .08, .175), (.265, 1.78, .175)], .014, 'grain', WOOD2, 7); gon([(.225, 1.62), (.265, 1.60), (.305, 1.62), (.275, 1.70), (.265, 1.92), (.255, 1.70)], .168, .182, 'metal', STEEL)
def framed(name):
    pict(name, -.44, .44, .09, .71, .034, 0); [bx(0, y, .03, 1.05, .10, .06, 'metal', O_, .02, 2, under=True) for y in (0, .70)]; [bx(s*.475, .05, .03, .10, .70, .06, 'metal', O_, .02, 2, under=True) for s in (-1, 1)]; [bx(0, y, .036, .90, .018, .028, 'metal', shade(O_, .6), under=True) for y in (.094, .688)]; bx(0, .02, .006, 1.0, .76, .012, 'ply', WOOD, faces='+x-x+y-y')
@kind
def paintA(): framed('pain4')
@kind
def paintB(): framed('pain1')
@kind
def paintC(): framed('pain2')
@kind
def wclock():
    with at(0, .25, 0, lie='z'): lathe(0, 0, [(.235, 0), (.25, .012), (.25, .06), (.235, .075), (.215, .07), (.21, .045)], 'plain', O_, 26)
    lay, u0, v0, u1, v1 = CELLS['clock']; n = 24; c = chart(.42, .42, 6.); f = lambda a: ((.21*math.cos(a), .25 + .21*math.sin(a), .046), (u0 + (u1 - u0)*(.5 + .49*math.cos(a)), v0 + (v1 - v0)*(.5 + .49*math.sin(a))), (.21 + .21*math.cos(a), .21 + .21*math.sin(a)))
    for i in range(n): A, B = f(2*PI*i/n), f(2*PI*(i + 1)/n); tri([(0, .25, .046), A[0], B[0]], [((u0 + u1)/2, (v0 + v1)/2), A[1], B[1]], [(.21, .21), A[2], B[2]], c, (1., 1., 1.), L[lay], 40)
@kind
def books():
    r = np.random.default_rng(18); y = 0
    for i, (n, h) in enumerate((('spine1', .075), ('spine2', .06), ('spine4', .085), ('spine3', .055), ('spine1', .06))):
        w, d = .33 - .015*i, .25 - .008*i
        with at((r.random() - .5)*.025, y, (r.random() - .5)*.02, (r.random() - .5)*.35): bx(0, .006, -.006, w - .01, h - .012, d - .012, 'plain', (.93, .88, .76), under=True); t = {'spine1': (.52, .15, .17), 'spine2': (.13, .30, .38), 'spine4': (.24, .18, .36), 'spine3': (.32, .30, .15)}[n]; [bx(0, q, 0, w, .007, d, 'leather', t, under=True) for q in (0, h - .007)]; bx(0, 0, d/2 - .004, w, h, .010, 'leather', t, .003, under=True); pict(n, -w/2 + .004, w/2 - .004, .004, h - .004, d/2 + .0015, 0)
        y += h
@kind
def sidet(): cy(0, .63, 0, .25, .025, 'grain', O_, 24, .01, under=True); lathe(0, 0, [(.23, .59), (.235, .63)], 'grain', shade(O_, .9), 24); turn([(.03, .16), (.055, .20), (.035, .26), (.025, .40), (.045, .50), (.03, .56), (.09, .60)], 'grain', O_, 14, cap=False); [pipe([(.03*math.cos(a), .24, .03*math.sin(a)), (.13*math.cos(a), .20, .13*math.sin(a)), (.20*math.cos(a), .05, .20*math.sin(a)), (.245*math.cos(a), .02, .245*math.sin(a))], .020, 'grain', O_, 7) for a in (PI/2, PI/2 + 2.094, PI/2 + 4.189)]
@kind
def umbr():
    lathe(0, 0, [(.115, 0), (.125, .01), (.125, .03), (.115, .04), (.12, .50), (.135, .52), (.135, .54), (.118, .54), (.105, .48)], 'metal', O_, 18); disc(0, .10, 0, .11, 'plain', BLACK, 10)
    for i, (a, t) in enumerate(((.4, (.62, .16, .18)), (2.4, (.16, .24, .36)), (4.3, (.20, .36, .28)))): c, s = math.cos(a), math.sin(a); f = lambda r, y: (r*c, y, r*s); pipe([f(.03, .06), f(.055, .40), f(.095, .68)], .012, 'fabric', t, 7, taper=.036); pipe([f(.095, .68), f(.105, .74)], .030, 'fabric', shade(t, .8), 7, taper=.008); pipe([f(.105, .74), f(.115, .83), (.115*c - .03*s, .87, .115*s + .03*c), (.115*c - .06*s, .85, .115*s + .06*c), (.115*c - .065*s, .81, .115*s + .065*c)], .010, 'grain', WOOD2, 6)
@kind
def dchair():
    t = (.34, .20, .13); [pipe([(s*.20, .0, .21), (s*.205, .25, .215), (s*.20, .44, .20)], .020, 'grain', t, 7, taper=.026) for s in (-1, 1)]; [bar((s*.20, 0, -.23), (s*.205, .46, -.19), .038, 'grain', t) for s in (-1, 1)]; bx(0, .40, .01, .46, .06, .44, 'grain', t, .010, under=True); cushion(0, .45, .015, .44, .07, .42, O_, r=.03, puff=.018); [bar((s*.205, .44, -.19), (s*.19, 1.06, -.24), .036, 'grain', t) for s in (-1, 1)]
    with at(0, .58, -.205, tilt=-.075): cushion(0, 0, .005, .33, .42, .05, O_, r=.022, puff=0, under=True); gon([(-.21, .42), (.21, .42), (.21, .47), (.10, .52), (0, .545), (-.10, .52), (-.21, .47)], -.02, .02, 'grain', t)
@kind
def cello():
    [pipe([(s*.18, .015, .15), (s*.05, .26, -.05)], .010, 'metal', DARK, 5) for s in (-1, 1)]; pipe([(0, .015, -.19), (0, .62, -.13)], .010, 'metal', DARK, 5); [pipe([(-.05, .26, -.05), (0, .30, -.16)], .009, 'metal', DARK, 5), pipe([(.05, .26, -.05), (0, .30, -.16)], .009, 'metal', DARK, 5)]
    with at(0, .13, .08, tilt=-.17):
        h = [(0, .0), (.12, .015), (.205, .07), (.235, .16), (.215, .25), (.165, .31), (.145, .37), (.165, .43), (.195, .49), (.19, .58), (.14, .65), (.06, .68), (0, .685)]; sh = [(-x, y) for x, y in h[::-1]][:-1] + h[:-1]; gon(sh, -.06, .06, 'grain', O_, shade(O_, .6)); gon([(x*.95, .34 + (y - .34)*.965) for x, y in sh], .06, .072, 'grain', shade(O_, 1.12), back=False); [gon([(s*.075, .25), (s*.090, .26), (s*.080, .33), (s*.095, .40), (s*.082, .41), (s*.067, .33)], .0722, .0735, 'plain', (.07, .04, .03), back=False) for s in (-1, 1)]; bx(0, .30, .074, .10, .05, .035, 'grain', (.70, .46, .26), .004, under=True); bx(0, .08, .074, .055, .18, .014, 'grain', (.12, .09, .08), .004, under=True); bx(0, .50, .072, .05, .44, .020, 'grain', (.12, .09, .08), .005, under=True); bx(0, .68, .04, .04, .36, .035, 'grain', shade(O_, .9), .010, under=True); ball(0, 1.09, .055, .035, .05, .045, 'grain', shade(O_, .9), 10, 7); [pipe([(-.07 if s < 0 else .02, y, .055), (-.02 if s < 0 else .07, y, .055)], .008, 'grain', (.12, .09, .08), 6) for s, y in ((-1, 1.0), (1, 1.02), (-1, .95), (1, .97))]; [pipe([(x, .10, .092), (x, .34, .112), (x*.7, 1.0, .078)], .0016, 'metal', STEEL, 3, cap=False) for x in (-.018, -.006, .006, .018)]; pipe([(0, .0, 0), (0, -.10, .0)], .008, 'metal', STEEL, 5)
# ---------------------------------------------------------------- the workshop
@kind
def paint():
    turn([(.145, 0), (.15, .008), (.147, .02), (.147, .30), (.152, .31), (.152, .325), (.142, .33)], 'metal', STEEL, 20, cap=False); disc(0, .312, 0, .143, 'plain', O_, 18); lathe(0, 0, [(.1485, .07), (.1485, .25)], 'plain', WHITE, 20); lathe(0, 0, [(.1492, .11), (.1492, .17)], 'plain', O_, 20); pipe([(-.152, .27, 0), (-.155, .30, .03), (-.10, .345, .06), (0, .36, .07), (.10, .345, .06), (.155, .30, .03), (.152, .27, 0)], .004, 'metal', STEEL, 4); r = np.random.default_rng(23)
    for i in range(5): a = .4 + i*1.1; w = .012 + .01*r.random(); y = .18 + .10*r.random(); lathe(0, 0, [(.1495, y), (.1515, y + .012), (.150, .31)], 'plain', O_, 2, a0=a, a1=a + w/.15)
@kind
def toolb(): bx(0, 0, 0, .54, .20, .27, 'metal', O_, .010); frus(-.27, .27, -.135, .135, .20, -.27, .27, -.05, .05, .285, 'metal', shade(O_, .95)); bx(0, .195, 0, .546, .010, .276, 'metal', shade(O_, .6), under=True); pipe([(-.13, .28, 0), (-.13, .325, 0), (.13, .325, 0), (.13, .28, 0)], .011, 'metal', STEEL, 6); [bx(x, .165, .137, .05, .06, .012, 'metal', STEEL, .004, under=True) for x in (-.16, .16)]
@kind
def wbench():
    legs(1.5, .62, .82, .045, 'grain', shade(O_, .9)); bx(0, .82, 0, 1.65, .075, .72, 'plank', O_, .010, under=True); bx(0, .20, 0, 1.44, .03, .56, 'ply', O_, under=True); [bx(0, .70, s*.28, 1.44, .10, .035, 'grain', shade(O_, .9), under=True) for s in (-1, 1)]; bx(-.58, .76, .40, .20, .17, .05, 'metal', (.24, .32, .42), .010, under=True); pipe([(-.58, .84, .35), (-.58, .84, .46)], .016, 'metal', STEEL, 7); pipe([(-.66, .84, .455), (-.50, .84, .455)], .009, 'metal', STEEL, 5); bx(.42, .23, .0, .40, .20, .30, 'card', (1, 1, 1), .003); cy(-.30, .23, 0, .11, .24, 'metal', STEEL, 14, .008); cy(-.05, .23, .04, .11, .24, 'metal', (.76, .3, .2), 14, .008); bx(.30, .895, -.12, .30, .025, .035, 'grain', WOOD, .006); bx(.30, .90, -.12, .06, .045, .12, 'metal', DARK, .008) if False else bx(.17, .895, -.12, .05, .04, .13, 'metal', DARK, .008); [bx(-.1 + .05*i, .895, .14, .025, .012, .2 - .02*i, 'metal', STEEL, .003) for i in range(4)]
@kind
def sawh():
    bx(0, .70, 0, 1.05, .10, .09, 'grain', O_, .006, under=True)
    for x in (-.42, .42): [bar((x*1.02, 0, s*.24), (x*.96, .76, s*.045), .055, 'grain', O_) for s in (-1, 1)]; bar((x*.99, .32, -.17), (x*.99, .32, .17), .045, 'grain', shade(O_, .9)); [bx(x*.97, .62, s*.062, .16, .12, .012, 'ply', O_, under=True) for s in (-1, 1)]
    [bar((-.42, .33, s*.165), (.42, .33, s*.165), .035, 'grain', shade(O_, .9)) for s in (-1, 1)]
@kind
def barrow():
    t = O_; tyre(0, .19, .56, .19, .09, n=16)
    for s in (-1, 1): pipe([(s*.05, .19, .56), (s*.17, .30, .20), (s*.23, .42, -.30), (s*.27, .56, -.70)], .018, 'metal', DARK, 7); pipe([(s*.26, .535, -.62), (s*.275, .57, -.73)], .024, 'plain', RUB, 7); pipe([(s*.22, .40, -.22), (s*.24, .02, -.30), (s*.24, .02, -.14), (s*.19, .34, .02)], .014, 'metal', DARK, 6)
    q0, q1 = [(-.17, .30, .34), (.17, .30, .34), (.21, .38, -.30), (-.21, .38, -.30)], [(-.29, .64, .52), (.29, .64, .52), (.34, .64, -.42), (-.34, .64, -.42)]
    for i in range(4):
        j = (i + 1) % 4
        with twice(): flat([q0[i], q0[j], q1[j], q1[i]], 'metal', t)
    with twice(): flat([q0[3], q0[2], q0[1], q0[0]][::-1], 'metal', shade(t, .85))
    pipe(q1, .013, 'metal', t, 6, close=True); rockball(-.02, .36, .02, .24, .15, .32, 7, .14, 'sand', (.62, .50, .36), 2, -.4)
@kind
def gasb(): turn([(.13, 0), (.14, .01), (.14, .05), (.155, .06), (.165, .10), (.165, 1.02), (.14, 1.10), (.07, 1.15), (.055, 1.17)], 'metal', O_, 18); cy(0, 1.17, 0, .035, .06, 'metal', BRASS, 8, .006); pipe([(-.05, 1.25, 0), (.05, 1.25, 0)], .012, 'metal', BRASS, 6); lathe(0, 0, [(.075, 1.13), (.085, 1.15), (.085, 1.31), (.075, 1.33), (.07, 1.33), (.075, 1.15)], 'metal', shade(O_, .8), 12, a0=.5, a1=5.8); cy(0, .02, 0, .1405, .0001, 'metal', O_, 3) if False else None; lathe(0, 0, [(.1658, .62), (.1658, .80)], 'plain', WHITE, 18, a0=.6, a1=2.5); pipe([(0, 1.22, .03), (0, 1.22, .08)], .014, 'metal', BRASS, 6)
@kind
def gen():
    fr = (.18, .18, .19); [pipe([(-.52, .05, z), (.52, .05, z), (.52, .80, z), (-.52, .80, z)], .020, 'metal', fr, 7, close=True) for z in (-.29, .29)]; [pipe([(x, y, -.29), (x, y, .29)], .020, 'metal', fr, 7) for x in (-.52, .52) for y in (.05, .80)]; bx(-.18, .10, 0, .56, .34, .46, 'metal', DARK, .02, 2, under=True); [bx(-.18, .16 + i*.055, .2305, .44, .02, .01, 'metal', shade(DARK, 1.6), under=True) for i in range(4)]; round_(-.12, .50, 0, .62, .24, .50, .06, 2, 'metal', O_, True, 0, 0, .01); cy(-.12, .74, 0, .045, .035, 'plain', DARK, 12, .008); bx(.34, .12, 0, .26, .56, .46, 'metal', O_, .014, under=True); bx(.34, .30, .2315, .22, .34, .006, 'plain', (.14, .14, .15)); [knob(x, y, .235, .032, .014, 'plain', (.85, .85, .83), 10) for x in (.285, .395) for y in (.38, .48)]; pict('gauge', .30, .38, .545, .625, .2355, 60); pipe([(-.42, .30, -.20), (-.50, .30, -.20), (-.50, .30, -.10)], .035, 'metal', (.5, .42, .36), 8); [bx(x, 0, z, .07, .05, .07, 'plain', RUB) for x in (-.4, .4) for z in (-.24, .24)]
@kind
def timber():
    r = np.random.default_rng(24); [bx(x, 0, 0, .09, .08, .60, 'grain', WOOD2) for x in (-.75, .75)]
    for j in range(4):
        n = 6 - (j == 3)*2; w = .56/6
        for i in range(n): o = (r.random() - .5)*.12; t = shade(O_, .86 + .34*r.random()); bx(o, .08 + j*.103, -.28 + w*(i + .5 + (j == 3)*.7), 2.12 + .06*r.random(), .097, w - .006, 'grain', t, .003, under=j == 0)
    [bx(x, .075, 0, .035, .345 if True else 0, .575, 'fabric', (.85, .55, .16)) for x in ()]
# ---------------------------------------------------------------- the gate and the trailers
@kind
def golf():
    t = O_; [tyre(sx*.52, .20, z, .20, .16, n=16) for sx in (-1, 1) for z in (-.76, .76)]; bx(0, .24, 0, .98, .08, 1.95, 'metal', DARK, .02, under=True); round_(0, .30, .92, 1.08, .34, .38, .11, 3, 'plain', t, True, 0, 0, 0)
    with at(0, .40, .74, tilt=-.35): bx(0, 0, 0, 1.06, .50, .06, 'plain', t, .02, 2, under=True)
    [round_(sx*.50, .38, .76, .20, .10, .50, .045, 2, 'plain', shade(t, .94), True, 0, 0, 0) for sx in (-1, 1)]; round_(0, .30, -.68, 1.14, .36, .80, .10, 3, 'plain', t, True, 0, 0, 0); cushion(0, .62, -.28, 1.0, .12, .46, (.80, .70, .54), 'leather', .04, .02)
    with at(0, .74, -.52, tilt=-.14): cushion(0, 0, 0, 1.0, .40, .10, (.80, .70, .54), 'leather', .04, 0, under=True)
    bx(0, .66, -.86, .98, .06, .40, 'plain', DARK, .012)
    for s in (-1, 1): pipe([(s*.50, .82, .66), (s*.52, 1.74, .36)], .018, 'metal', DARK, 6); pipe([(s*.52, .66, -.60), (s*.52, 1.74, -.66)], .018, 'metal', DARK, 6)
    round_(0, 1.73, -.14, 1.22, .09, 1.50, .04, 2, 'plain', t, True, 0, 0, .025); c = (.46, .54, .58); flat([(-.47, .88, .652), (.47, .88, .652), (.49, 1.70, .385), (-.49, 1.70, .385)], 'plain', [shade(c, .7), shade(c, .7), shade(c, 1.2), shade(c, 1.2)]); flat([(.47, .88, .646), (-.47, .88, .646), (-.49, 1.70, .379), (.49, 1.70, .379)], 'plain', shade(c, .8)); pipe([(-.24, .70, .62), (-.24, .92, .38)], .016, 'metal', DARK, 6)
    with at(-.24, .93, .37, 0, lie='z', tilt=-.8): pipe(ring_(.16, 0, 16), .014, 'plain', RUB, 6, close=True); [pipe([(0, 0, 0), (.16*math.cos(a), 0, .16*math.sin(a))], .010, 'plain', RUB, 4, cap=False) for a in (1.57, 3.7, 5.7)]
    [ball(s*.38, .50, 1.075, .075, .05, .04, 'plain', (1., .96, .82), 10, 6, g=170) for s in (-1, 1)]; [bx(s*.45, .46, -1.082, .14, .05, .016, 'plain', (.86, .15, .12), .005, g=90, under=True) for s in (-1, 1)]; bx(0, .24, 1.11, .96, .08, .04, 'plain', DARK, .012, under=True); pict('njc', -.18, .18, .37, .50, 1.1115, 0)
@kind
def planter():
    bx(0, 0, 0, 1.28, .42, .50, 'plank', O_, .010); [bx(sx*.61, 0, sz*.225, .07, .45, .07, 'grain', shade(O_, .9), .008) for sx in (-1, 1) for sz in (-1, 1)]; bx(0, .40, 0, 1.22, .02, .44, 'sand', (.2, .15, .1)); r = np.random.default_rng(25)
    with size(.6): round_(0, .42, 0, 1.14, .52, .40, .09, 2, 'leaves', (.36, .50, .22), False, 0, 0, .0)
    with twice():
        for i in range(150):
            s = int(r.integers(5)); u, v = r.random() - .5, r.random(); p = [(u*1.12, .46 + v*.46, .20), (u*1.12, .46 + v*.46, -.20), (.57, .46 + v*.46, u*.36), (-.57, .46 + v*.46, u*.36), (u*1.1, .94, (v - .5)*.36)][s]; n = [(0, 0, 1), (0, 0, -1), (1, 0, 0), (-1, 0, 0), (0, 1, 0)][s]; a = r.random()*6.28; t = shade((.34, .50, .20), .7 + .8*r.random()); q = .035 + .02*r.random(); d1 = np.array([math.cos(a), math.sin(a)]); e1 = [(1, 0, 0), (1, 0, 0), (0, 0, 1), (0, 0, 1), (1, 0, 0)][s]; e2 = [(0, 1, 0), (0, 1, 0), (0, 1, 0), (0, 1, 0), (0, 0, 1)][s]; e1, e2, n, p = [np.array(e, float) for e in (e1, e2, n, p)]; w1 = e1*d1[0] + e2*d1[1]; w2 = -e1*d1[1] + e2*d1[0]; flat([tuple(p + w1*q + n*.02), tuple(p + w2*q*.55 + n*.045), tuple(p - w1*q + n*.02), tuple(p - w2*q*.55 + n*.01)], 'plain', [shade(t, .8), shade(t, 1.1), shade(t, 1.25), t])
@kind
def bbq():
    [pipe([(.25*math.cos(a), .02, .25*math.sin(a)), (.12*math.cos(a), .62, .12*math.sin(a))], .013, 'metal', STEEL, 6) for a in (PI/2, PI/2 + 2.094, PI/2 + 4.189)]; pipe(ring_(.18, .28, 14), .008, 'metal', STEEL, 4, close=True); prof = [(.05, .58), (.18, .62), (.26, .70), (.285, .79)]; lathe(0, 0, prof, 'metal', O_, 20); lathe(0, 0, [(.29, .79), (.295, .80), (.29, .815)], 'metal', STEEL, 20); lathe(0, 0, [(.285, .815), (.25, .91), (.15, .975), (.03, .99)], 'metal', shade(O_, 1.05), 20); disc(0, .99, 0, .032, 'metal', O_, 8); pipe([(-.05, .97, 0), (-.05, 1.015, 0), (.05, 1.015, 0), (.05, .97, 0)], .009, 'grain', WOOD, 6); [pipe([(s*.28, .74, -.06), (s*.31, .74, -.05), (s*.31, .74, .05), (s*.28, .74, .06)], .010, 'grain', WOOD, 6) for s in (-1, 1)]
@kind
def picnic():
    [bx(0, .73, -.31 + i*.155, 1.7, .04, .145, 'grain', shade(O_, .92 + .06*(i % 3)), .008, under=True) for i in range(5)]; [bx(0, .42, s*(.60 + .12*k - .06), 1.7, .04, .115, 'grain', shade(O_, .95), .008, under=True) for s in (-1, 1) for k in (0, 1)]
    for x in (-.58, .58): [bar((x, 0, s*.66), (x, .73, s*.22), .08, 'grain', shade(O_, .85), .05) for s in (-1, 1)]; bar((x + .05, .39, -.70), (x + .05, .39, .70), .08, 'grain', shade(O_, .85), .05); bar((x + .05, .70, -.36), (x + .05, .70, .36), .07, 'grain', shade(O_, .85), .045)
    bar((-.56, .42, 0), (-.05, .71, 0), .05, 'grain', shade(O_, .85)); bar((.56, .42, 0), (.05, .71, 0), .05, 'grain', shade(O_, .85))
@kind
def icebox(): round_(0, 0, 0, .62, .32, .38, .035, 2, 'plain', O_, False, 0, 0, 0); round_(0, .315, 0, .65, .10, .41, .035, 2, 'plain', WHITE, True, 0, 0, 0); pipe([(-.31, .34, .0), (-.335, .20, .10), (-.335, .16, .205), (.335, .16, .205), (.335, .20, .10), (.31, .34, .0)], .011, 'plain', WHITE, 6); bx(.0, .30, .20, .06, .06, .02, 'plain', WHITE, .006, under=True); bx(.24, .03, .192, .05, .05, .02, 'plain', WHITE, .006)
@kind
def parasol():
    turn([(.24, 0), (.25, .02), (.24, .07), (.06, .10), (.04, .14)], 'concrete', (.62, .60, .57), 16); pipe([(0, .1, 0), (0, 2.2, 0)], .019, 'grain', WOOD, 8); cy(0, .70, 0, .48, .03, 'plain', WHITE, 22, .010, under=True); n = 8; R = .54; hub = (0, 2.24, 0)
    with twice():
        for i in range(n): a, b = 2*PI*i/n, 2*PI*(i + 1)/n; A, B = (R*math.cos(a), 1.84, R*math.sin(a)), (R*math.cos(b), 1.84, R*math.sin(b)); t = O_ if i % 2 == 0 else (.95, .92, .86); m = lambda p, k, h: (p[0]*k, h, p[2]*k); c = chart(.42, .60, 6., .45); f = [(m(B, .5, 2.115), m(A, .5, 2.115))]; tri([hub, m(B, .5, 2.10), m(A, .5, 2.10)], [(0, .6), (.12, .3), (-.12, .3)], [(.2, .6), (.3, .3), (.1, .3)], c, t, L['fabric']); quad([m(A, .5, 2.10), m(B, .5, 2.10), B, A], [(-.12, .3), (.12, .3), (.25, 0), (-.25, 0)], [(.1, .3), (.3, .3), (.4, .02), (0, .02)], c, t, L['fabric']); C, D_ = (A[0]*1.01, 1.75, A[2]*1.01), (B[0]*1.01, 1.75, B[2]*1.01); flat([A, B, D_, C], 'fabric', shade(t, .85))
    ball(0, 2.265, 0, .028, .035, .028, 'grain', WOOD, 8, 5); [pipe([(0, 1.80, 0), (R*.55*math.cos(a), 2.07, R*.55*math.sin(a))], .005, 'metal', STEEL, 4, cap=False) for a in np.arange(0, 6.2, PI/4)]
@kind
def barrier():
    for x in (-.52, .52): [bar((x, 0, s*.24), (x, .98, s*.03), .045, 'metal', STEEL, .035) for s in (-1, 1)]; bx(x, 0, 0, .06, .025, .50, 'metal', DARK, .006)
    for y in (.72, .36): 
        bx(0, y, .075 if y > .5 else .125, 1.55, .20, .028, 'plain', WHITE, .006, under=True)
        for i in range(6): x = -.70 + i*.26; z = (.0905 if y > .5 else .1405); q = [(x, y + .004, z), (x + .13, y + .004, z), (x + .13 + .14, y + .196, z), (x + .14, y + .196, z)]; q = [(min(e[0], .772), e[1], e[2]) for e in q]; flat(q, 'plain', O_)
    [ball(s*.52, 1.0, 0, .035, .03, .03, 'plain', (1., .62, .16), 10, 6, g=230) for s in (-1, 1)]
@kind
def mchair():
    turn([(.26, 0), (.27, .015), (.25, .04), (.07, .07), (.05, .10), (.05, .42)], 'metal', STEEL, 20, cap=False); cushion(0, .44, .03, .52, .12, .50, O_, 'leather', .04, .02, under=True); 
    with at(0, .55, -.20, tilt=-.12): cushion(0, 0, 0, .50, .42, .10, O_, 'leather', .04, 0, under=True); cushion(0, .47, .01, .28, .15, .09, O_, 'leather', .04, 0, under=True); [pipe([(s*.05, .40, -.01), (s*.05, .50, -.01)], .009, 'metal', STEEL, 5) for s in (-1, 1)]
    for s in (-1, 1): pipe([(s*.27, .50, -.16), (s*.29, .70, -.14), (s*.29, .70, .16)], .015, 'metal', STEEL, 7); bx(s*.29, .705, .02, .06, .04, .32, 'leather', O_, .015, 2, under=True); pipe([(s*.14, .46, .24), (s*.14, .18, .33)], .012, 'metal', STEEL, 6)
    pipe([(-.17, .18, .33), (.17, .18, .33)], .020, 'plain', RUB, 8)
@kind
def iron():
    q = [(-.64, -.17), (.18, -.17), (.42, -.12), (.58, -.05), (.62, 0), (.58, .05), (.42, .12), (.18, .17), (-.64, .17)]
    with at(0, .88, 0, lie='z', tilt=-PI/2):
        with size(.4): gon([(x, y) for x, y in q], -.018, .018, 'fabric', O_)
    [pipe([(-.42, .015, s*.15), (.22, .86, s*.10)], .011, 'metal', STEEL, 6) for s in (-1, 1)]; [pipe([(.42, .015, s*.13), (-.26, .86, s*.08)], .011, 'metal', STEEL, 6) for s in (-1, 1)]; pipe([(-.42, .02, -.18), (-.42, .02, .18)], .013, 'plain', DARK, 6); pipe([(.42, .02, -.16), (.42, .02, .16)], .013, 'plain', DARK, 6); round_(-.48, .90, 0, .26, .05, .13, .02, 2, 'metal', STEEL, False, 0, 0, 0) if False else None; frus(-.56, -.34, -.055, .055, .898, -.55, -.40, -.05, .05, .955, 'plain', (.26, .38, .58)); pipe([(-.53, .955, 0), (-.53, 1.0, 0), (-.42, 1.0, 0), (-.41, .955, 0)], .012, 'plain', DARK, 6) if False else None
@kind
def hatbox(): lathe(0, 0, [(.195, 0), (.195, .19)], 'paper', O_, 24); turn([(.205, .175), (.208, .18), (.208, .25), (.20, .255)], 'paper', shade(O_, .85), 24); [bx(0, 0, 0, w, .2575, d, 'fabric', (.94, .90, .80)) for w, d in ((.035, .418), (.418, .035))]; ball(0, .258, 0, .035, .018, .035, 'fabric', (.94, .90, .80), 8, 4)
@kind
def coffee():
    bx(0, .02, 0, .46, .06, .40, 'metal', O_, .012, under=True); [bx(sx*.19, 0, sz*.15, .04, .03, .04, 'plain', RUB) for sx in (-1, 1) for sz in (-1, 1)]; bx(0, .08, -.10, .44, .20, .18, 'metal', O_, .010, under=True); bx(0, .27, -.0, .46, .22, .40, 'metal', O_, .016, 2, under=True); pict('coffee', -.075, .075, .30, .45, .2015, 120); [knob(s*.16, .37, .20, .026, .02, 'plain', DARK, 10) for s in (-1, 1)]; [(cy(s*.10, .225, .09, .034, .05, 'metal', DARK, 10, under=True), pipe([(s*.10, .245, .11), (s*.10, .235, .23)], .013, 'plain', DARK, 6), turn([(.025, .085), (.036, .09), (.04, .14)], 'plain', WHITE, 10, s*.10, .09)) for s in (-1, 1)]; bx(0, .08, .08, .40, .006, .22, 'metal', DARK); [turn([(.022, .49), (.03, .495), (.034, .53)], 'plain', WHITE, 8, -.15 + i*.075, -.06) for i in range(5)]; pipe([(-.21, .30, .18), (-.225, .20, .20), (-.215, .12, .22)], .007, 'metal', STEEL, 5)
