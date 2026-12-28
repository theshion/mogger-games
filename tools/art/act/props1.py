"""Things that stand around on a film lot, in the prop house and in the old west. Each one is a function with the name it has in public/js/act/props.js."""
from shape import *
KIT = {}
def kind(f): KIT[f.__name__.strip('_')] = f; return f
CLOTHS = [(.62, .16, .18), (.16, .26, .42), (.82, .74, .58), (.20, .40, .36), (.52, .30, .46), (.86, .56, .20), (.24, .24, .27), (.88, .86, .80), (.44, .52, .34)]
def edges(x0, x1, y0, y1, z0, z1, w, lay='metal', t=STEEL): # bars along all edges of a case
    for x in (x0, x1):
        for z in (z0, z1): bx(x, y0, z, w, y1 - y0, w, lay, t)
    for y in (y0, y1):
        for z in (z0, z1): bx((x0 + x1)/2, y - w/2, z, x1 - x0, w, w, lay, t, under=True)
        for x in (x0, x1): bx(x, y - w/2, (z0 + z1)/2, w, w, z1 - z0, lay, t, under=True)
@kind
def case():
    bx(0, .11, 0, 1.16, .64, .56, 'plain', O_, under=True); edges(-.58, .58, .12, .74, -.28, .28, .035); bx(0, .52, 0, 1.175, .025, .575, 'metal', STEEL)
    with size(.1): [bx(x, .45, .285, .1, .13, .02, 'metal', shade(STEEL, .85), .006) for x in (-.36, .36)]; bx(0, .24, .284, .2, .12, .012, 'metal', shade(STEEL, .5)); [ball(x, y, z, .034, lay='metal', t=STEEL, n=6, m=4) for x in (-.58, .58) for y in (.12, .74) for z in (-.28, .28)]
    pict('njc', -.2, .2, .565, .705, .283, 0); wheels4(.98, .4, .055)
@kind
def case2():
    bx(0, .11, 0, .56, 1.02, .56, 'plain', O_, under=True); edges(-.28, .28, .12, 1.13, -.28, .28, .035); bx(0, .78, 0, .575, .025, .575, 'metal', STEEL)
    with size(.1): bx(0, .71, .285, .1, .13, .02, 'metal', shade(STEEL, .85), .006); [bx(s*.288, .42, 0, .012, .1, .2, 'metal', shade(STEEL, .45)) for s in (-1, 1)]; [ball(x, y, z, .034, lay='metal', t=STEEL, n=6, m=4) for x in (-.28, .28) for y in (.12, 1.13) for z in (-.28, .28)]
    pict('frag', -.16, .16, .30, .50, .283, 0, (.96, .96, .96)); wheels4(.42, .42, .055)
def tripod_(h, r, t=DARK, n=3, a0=PI/2, y=.62, w=.016): # legs that stand on a circle r and meet in the middle
    for i in range(n): a = a0 + 2*PI*i/n; c, s = math.cos(a), math.sin(a); pipe([(0, y, 0), (r*c, .012, r*s)], w, 'metal', t, 6); pipe([(0, y*.42, 0), (r*c*.55, y*.45, r*s*.55)], w*.55, 'metal', t, 5, cap=False); ball(r*c, .02, r*s, .026, lay='plain', t=RUB, n=6, m=4)
    pipe([(0, y*.35, 0), (0, h, 0)], w*1.15, 'metal', shade(STEEL, .8), 8); cy(0, y - .05, 0, w*2.1, .1, 'metal', t, 8, .01)
@kind
def lamp():
    tripod_(1.72, .43); pipe([(-.24, 1.94, 0), (-.24, 1.76, 0), (.24, 1.76, 0), (.24, 1.94, 0)], .014, 'metal', DARK, 6)
    with at(0, 1.94, 0, lie='z', tilt=.32):
        lathe(0, 0, [(.10, -.21), (.15, -.19), (.17, -.12), (.17, .13), (.195, .15), (.195, .19)], 'metal', O_, 16); lid(0, -.21, 0, .10, 'metal', O_); disc(0, .175, 0, .18, 'plain', (1., .90, .70), 16, g=255); [lathe(0, 0, [(.172, y), (.182, y + .005), (.182, y + .02), (.172, y + .025)], 'metal', shade(DARK, 1.2), 14) for y in (-.08, -.03, .02)]
        with twice(): [flat([(c*.19 - s*.15, .19, s*.19 + c*.15), (c*.19 + s*.15, .19, s*.19 - c*.15), (c*.30 + s*.19, .38, s*.30 - c*.19), (c*.30 - s*.19, .38, s*.30 + c*.19)], 'metal', shade(DARK, .8)) for c, s in ((1, 0), (0, 1), (-1, 0), (0, -1))]
    [knob(s*.25 - (.03 if s < 0 else 0), 1.94, -.02, .035, .04, 'plain', RUB, 8) for s in (-1, 1)]
@kind
def softbox():
    tripod_(1.62, .43)
    with at(0, 1.72, 0, tilt=.24):
        with size(.6): frus(-.10, .10, -.34, -.24, -.10, -.10, .10, -.34, -.24, .10, 'plain', DARK, faces=ALL)
        q = [[(-.1, -.1, -.24), (.1, -.1, -.24), (.1, .1, -.24), (-.1, .1, -.24)], [(-.46, -.33, .12), (.46, -.33, .12), (.46, .33, .12), (-.46, .33, .12)]]
        for i in range(4): j = (i + 1) % 4; flat([q[0][j], q[0][i], q[1][i], q[1][j]][::-1], 'fabric', (.13, .13, .14))
        c = chart(.92, .66, 6.); quad([(-.46, -.33, .125), (.46, -.33, .125), (.46, .33, .125), (-.46, .33, .125)], [(0, 0), (1.1, 0), (1.1, .8), (0, .8)], [(0, 0), (.92, 0), (.92, .66), (0, .66)], c, (1., .95, .84), L['fabric'], 235); [bx(0, y, .13, .96, .035, .03, 'fabric', DARK) for y in (-.345, .31)]; [bx(x, -.33, .13, .035, .66, .03, 'fabric', DARK) for x in (-.46, .46)]
@kind
def dirchair():
    for z in (-.21, .21): bar((-.25, .03, z), (.25, .47, z), .032); bar((.25, .03, z + .034), (-.25, .47, z + .034), .032)
    for x in (-.27, .27): bar((x, .47, -.24), (x, .47, .25), .035); bar((x, .02, -.26), (x, .02, .27), .035); bar((x, .47, -.21), (x, .98, -.21), .032); bar((x, .47, .22), (x, .70, .22), .032); bx(x, .69, .02, .055, .025, .52, 'grain', WOOD, .008)
    with twice(): quad_ = [(-.255, .475, .23), (.255, .475, .23), (.255, .475, -.22), (-.255, .475, -.22)]; loft([(-.22, [(-.255, .478), (-.13, .445), (.13, .445), (.255, .478), (.255, .47), (.13, .437), (-.13, .437), (-.255, .47)][::-1]), (.23, [(-.255, .478), (-.13, .445), (.13, .445), (.255, .478), (.255, .47), (.13, .437), (-.13, .437), (-.255, .47)][::-1])], 'fabric', O_)
    bx(0, .76, -.225, .54, .19, .012, 'fabric', O_, under=True); pict('njc', -.17, .17, .785, .905, -.2185, 0, (1, 1, 1))
@kind
def fchair():
    for x in (-.2, .2): pipe([(x, .015, .22), (x, .46, -.02), (x, .84, -.2)], .012, 'metal', STEEL, 6); pipe([(x*.93, .015, -.22), (x*.93, .44, .17)], .012, 'metal', STEEL, 6); [cy(x, 0, z, .018, .03, 'plain', RUB, 6) for z in (.22, -.22)]
    bx(0, .44, .03, .39, .03, .38, 'metal', O_, .014, 2, under=True)
    with at(0, .64, -.115, tilt=-.42): bx(0, 0, 0, .40, .21, .02, 'metal', O_, .009, under=True)
@kind
def apple(): bx(0, 0, 0, .5, .3, .32, 'grain', (.80, .63, .43), .008); pict('njc', -.14, .14, .10, .20, .1615, 0); [bx(s*.2505, .19, 0, .004, .035, .11, 'plain', (.12, .08, .06), under=True) for s in (-1, 1)]; [bx(0, y, 0, .504, .006, .324, 'grain', (.55, .40, .26)) for y in (.02, .275)]
@kind
def cabled():
    for x in (-.2, .2):
        with at(x - .025, .36, 0, lie='x'): cy(0, 0, 0, .36, .05, 'ply', (.86, .70, .48), 20, .008, under=True)
    with at(-.18, .36, 0, lie='x'): lathe(0, 0, [(.24, 0)] + [(.24 + .022*(i % 2), .018 + i*.027) for i in range(13)] + [(.24, .36)], 'plain', O_, 16)
    [knob(0, .36, z, .001, .001) for z in ()]; [pipe([(x, .36, 0), (x + .03*(1 if x > 0 else -1), .36, 0)], .05, 'metal', STEEL, 10) for x in (-.22, .22)]; pipe(bend((.02, .10, .245), (.03, .03, .30), (.10, .022, .20), 5) + [(.13, .022, .10)], .014, 'plain', O_, 6)
@kind
def sandbag(): # two halves joined by a strap, over the foot of a stand
    for x in (-.135, .135): ball(x, .082, 0, .128, .088, .18, 'fabric', shade(O_, 1.0 if x > 0 else .95), 14, 8); [ball(x, .075, sz*.165, .085, .035, .04, 'fabric', shade(O_, .72), 8, 4) for sz in (-1, 1)]
    bx(0, .10, 0, .10, .035, .24, 'fabric', shade(O_, .7), .012); pipe([(0, .13, -.07), (0, .20, -.05), (0, .20, .05), (0, .13, .07)], .012, 'fabric', (.1, .1, .1), 6)
@kind
def ladder():
    for x in (-1, 1): bar((x*.29, 0, .5), (x*.2, 1.86, .03), .045, 'metal', O_, .03); bar((x*.27, 0, -.5), (x*.2, 1.84, -.04), .035, 'metal', shade(O_, .85), .025)
    for i in range(6): f = (i + 1)/7; bx(0, 1.86*f, .5 - .47*f, 2*(.29 - .09*f), .025, .09, 'metal', STEEL, under=True)
    [bar((-(.27 - .07*f), 1.84*f, -.5 + .46*f), (.27 - .07*f, 1.84*f, -.5 + .46*f), .02, 'metal', shade(STEEL, .8)) for f in (.2, .5, .8)]; bx(0, 1.85, 0, .44, .05, .17, 'plain', O_, .012, under=True); [bar((s*.245, .92, .27), (s*.235, .92, -.27), .014, 'metal', STEEL) for s in (-1, 1)]
@kind
def cone(): bx(0, 0, 0, .38, .035, .38, 'plain', shade(O_, .8), .012); lathe(0, 0, [(.145, .035), (.12, .20)], 'plain', O_, 16); lathe(0, 0, [(.121, .20), (.083, .42)], 'plain', WHITE, 16); lathe(0, 0, [(.082, .42), (.063, .53)], 'plain', O_, 16); lathe(0, 0, [(.063, .53), (.046, .63)], 'plain', WHITE, 16); lathe(0, 0, [(.045, .63), (.03, .715), (.022, .72)], 'plain', O_, 16); disc(0, .70, 0, .024, 'plain', BLACK, 8)
def screen(x, y, z, w, h, name, d=.05, t=DARK): bx(x, y, z - d/2, w + .05, h + .05, d, 'plain', t, .008, under=True); pict(name, x - w/2, x + w/2, y + .025, y + .025 + h, z + .001)
@kind
def moncart():
    for x in (-.36, .36):
        for z in (-.26, .26): pipe([(x, .1, z), (x, .92, z)], .014, 'metal', O_, 6)
    [bx(0, y, 0, .76, .03, .56, 'metal', shade(DARK, 1.3), .008, under=True) for y in (.14, .52, .90)]; wheels4(.72, .52, .06); pipe([(-.36, .92, -.26), (-.44, 1.0, -.26), (-.44, 1.0, .26), (-.36, .92, .26)], .013, 'metal', O_, 6)
    screen(-.02, .99, .03, .62, .37, 'mon'); bx(-.02, .93, -.02, .1, .07, .1, 'metal', DARK); bx(-.18, .55, 0, .32, .2, .42, 'plain', shade(DARK, 1.2), .008); pict('cons', -.33, -.03, .57, .71, .2115); bx(.2, .55, .02, .26, .14, .34, 'plain', (.32, .33, .35), .008); pict('screenc', .11, .28, .60, .65, .191); bx(0, .17, 0, .5, .22, .4, 'plain', (.20, .24, .30), .01); pipe(bend((.3, .56, -.2), (.42, .3, -.3), (.36, .18, -.2)), .012, 'plain', BLACK, 5)
@kind
def camera():
    for i in range(3): a = PI/2 + 2*PI*i/3 + PI; c, s = math.cos(a), math.sin(a); [pipe([(.05*c + s*o, 1.06, .05*s - c*o), (.34*c + s*o, .36, .34*s - c*o)], .014, 'grain', WOOD, 6) for o in (-.035, .035)]; pipe([(.28*c, .5, .28*s), (.44*c, .02, .44*s)], .016, 'metal', STEEL, 6); ball(.44*c, .02, .44*s, .024, lay='plain', t=RUB, n=6, m=4)
    cy(0, 1.04, 0, .09, .05, 'metal', DARK, 12, .01); bx(0, 1.09, 0, .16, .08, .2, 'metal', DARK, .012); bx(0, 1.17, -.02, .16, .24, .40, 'metal', O_, .014); 
    for z in (.06, -.17):
        with at(-.05, 1.53, z, lie='x'): cy(0, 0, 0, .125, .1, 'metal', O_, 18, .012, under=True); disc(0, .101, 0, .05, 'metal', STEEL, 10)
    bx(0, 1.40, -.05, .09, .05, .30, 'metal', shade(DARK, 1.2)); 
    with at(0, 1.29, .18, lie='z'): turn([(.05, 0), (.05, .08), (.065, .09), (.065, .17), (.058, .18)], 'metal', DARK, 14); disc(0, .1805, 0, .05, 'plain', (.12, .16, .26), 12)
    frus(-.075, .075, .36, .37, 1.21, -.075, .075, .36, .37, 1.37, 'plain', BLACK); q = [(-.07, 1.215, .37), (.07, 1.215, .37), (.11, 1.18, .47), (-.11, 1.18, .47)]
    with twice(): flat([(-.07, 1.365, .37), (.07, 1.365, .37), (.13, 1.44, .47), (-.13, 1.44, .47)], 'plain', BLACK); flat([(-.07, 1.215, .37), (-.07, 1.365, .37), (-.13, 1.44, .47), (-.13, 1.15, .47)], 'plain', BLACK); flat([(.07, 1.215, .37), (.07, 1.365, .37), (.13, 1.44, .47), (.13, 1.15, .47)], 'plain', BLACK)
    pipe([(.10, 1.30, -.05), (.12, 1.30, -.24), (.12, 1.32, -.34)], .022, 'plain', DARK, 7); pipe([(-.05, 1.10, -.08), (-.16, 1.0, -.42)], .010, 'metal', STEEL, 6); pipe([(-.14, 1.02, -.36), (-.16, 1.0, -.44)], .017, 'plain', RUB, 6)
@kind
def cooler():
    bx(0, 0, 0, .33, .92, .33, 'plain', O_, .02, 2); bx(0, .50, .166, .27, .30, .012, 'plain', (.30, .33, .37)); bx(0, .50, .20, .24, .02, .08, 'plain', (.42, .45, .48)); [bx(x, .70, .19, .035, .05, .05, 'plain', c, .008, under=True) for x, c in ((-.055, (.20, .40, .76)), (.055, (.78, .22, .20)))]
    turn([(.06, .92), (.075, .95), (.135, .99), (.14, 1.02), (.14, 1.12), (.133, 1.13), (.14, 1.14), (.14, 1.25), (.12, 1.30), (.10, 1.31)], 'plain', (.42, .64, .84), 14, g=26); [cy(.185, .52 + i*.05, .05, .034, .07, 'plain', WHITE, 8, r2=.03) for i in range(3)]
@kind
def bin_():
    lathe(0, 0, [(.19, 0), (.20, .02), (.205, .62), (.215, .63), (.215, .65)], 'metal', O_, 18); [lathe(0, 0, [(.202 + y*.004, y), (.213 + y*.004, y + .012), (.202 + y*.004, y + .024)], 'metal', shade(O_, .9), 18) for y in (.2, .42)]; lathe(0, 0, [(.222, .64), (.222, .67), (.15, .72), (.05, .735)], 'metal', shade(O_, .95), 18); disc(0, .735, 0, .05, 'metal', O_, 10); pipe([(-.05, .73, 0), (-.04, .775, 0), (.04, .775, 0), (.05, .73, 0)], .01, 'metal', shade(STEEL, .7), 6); [pipe([(s*.21, .50, -.05), (s*.245, .49, -.045), (s*.245, .49, .045), (s*.21, .50, .05)], .008, 'metal', shade(STEEL, .7), 5) for s in (-1, 1)]
@kind
def wheelie():
    frus(-.22, .22, -.22, .24, .08, -.28, .28, -.31, .31, .96, 'plain', O_); bx(0, .94, 0, .6, .04, .66, 'plain', shade(O_, .85), .012, under=True)
    with at(0, .99, -.01, tilt=.05): bx(0, 0, .02, .59, .05, .66, 'plain', O_, .02, 2, under=True)
    pipe([(-.25, .98, -.34), (-.25, 1.0, -.38), (.25, 1.0, -.38), (.25, .98, -.34)], .014, 'plain', shade(O_, .8), 6); [tyre(s*.23, .1, -.24, .1, .06) for s in (-1, 1)]; [bx(s*.13, .12, .262, .05, .76, .02, 'plain', shade(O_, .9)) for s in (-1, 1)]; pict('up', -.09, .09, .55, .73, .294, 0, (.9, .9, .9))
@kind
def box1(): bx(0, 0, 0, .6, .45, .45, 'card', O_, .004); bx(0, .4505, 0, .602, .001, .06, 'plain', (.80, .68, .48)); bx(0, .36, .2255, .06, .09, .002, 'plain', (.80, .68, .48)); pict('up', .14, .26, .06, .18, .2262, 0); bx(0, .4502, 0, .004, .0015, .45, 'plain', (.3, .22, .15))
@kind
def box2(): bx(0, 0, 0, .82, .82, .82, 'card', shade(O_, .95), .005); bx(0, .8205, 0, .06, .001, .822, 'plain', (.80, .68, .48)); [bx(0, .70, s*.4105, .06, .12, .002, 'plain', (.80, .68, .48)) for s in (-1, 1)]; pict('frag', -.33, -.03, .10, .29, .4112, 0); pict('up', .16, .32, .10, .26, .4112, 0)
@kind
def crate():
    bx(0, .02, 0, .84, .86, .84, 'wood', O_); t = shade(O_, 1.12)
    for sx in (-1, 1):
        for sz in (-1, 1): bx(sx*.41, 0, sz*.41, .08, .9, .08, 'grain', t, .006)
    for y in (0, .81):
        for s in (-1, 1): bx(0, y, s*.43, .74, .09, .035, 'grain', t, .004, under=True); bx(s*.43, y, 0, .035, .09, .74, 'grain', t, .004, under=True)
    for a in range(4):
        with at(0, 0, 0, a*PI/2): bar((-.35, .12, .428), (.35, .78, .428), .075, 'grain', t, .03) if False else flat([(-.37, .15, .438), (-.31, .09, .438), (.37, .75, .438), (.31, .81, .438)], 'grain', t); flat([(-.37, .15, .42), (-.37, .15, .438), (.31, .81, .438), (.31, .81, .42)], 'grain', shade(t, .7))
@kind
def barrel():
    lathe(0, 0, [(.265, 0), (.30, .16), (.325, .36), (.33, .46), (.325, .56), (.30, .76), (.265, .92), (.245, .92), (.245, .89)], 'wood', O_, 20, wrap=2); disc(0, .89, 0, .246, 'wood', shade(O_, .85), 20)
    for y, r in ((.05, .278), (.24, .315), (.66, .317), (.85, .281)): lathe(0, 0, [(r, y - .024), (r + .007, y - .022), (r + .007 , y + .022), (r, y + .024)], 'metal', (.24, .23, .23), 20)
@kind
def oil():
    lathe(0, 0, [(.285, 0), (.297, .015), (.29, .03), (.29, .285), (.30, .30), (.29, .315), (.29, .585), (.30, .60), (.29, .615), (.29, .87), (.297, .885), (.285, .9), (.275, .885)], 'worn', O_, 22); disc(0, .885, 0, .276, 'worn', shade(O_, .92), 22); cy(.17, .885, .05, .035, .015, 'metal', STEEL, 10, .004); cy(-.12, .885, -.14, .022, .012, 'metal', STEEL, 8, .003)
@kind
def pallet():
    r = np.random.default_rng(3)
    for i in range(4):
        y = i*.15; o = (r.random() - .5)*.03; t = shade((.74, .60, .43), .86 + .24*r.random()); [bx(o, y, z, 1.2, .1, .09, 'grain', shade(t, .8), rot=0) for z in (-.44, 0, .44)]; [bx(-.54 + j*.216 + o, y + .1, 0, .15, .024, 1., 'grain', shade(t, .9 + .2*r.random()), under=True) for j in range(6)]
        if i: bx(o, y - .012, .44, 1.2, .012, .1, 'grain', shade(t, .7))
@kind
def exting(): turn([(.075, 0), (.08, .02), (.08, .42), (.065, .48), (.03, .51), (.025, .55)], 'metal', O_, 16); bx(0, .55, 0, .05, .03, .09, 'metal', DARK, .006); bx(0, .585, .02, .03, .014, .13, 'metal', DARK, .004, under=True); pipe(bend((.02, .56, -.02), (.14, .56, .02), (.092, .28, .03)), .009, 'plain', BLACK, 6); pipe([(.092, .28, .03), (.09, .14, .03)], .013, 'plain', BLACK, 6, taper=.02); label(0, 0, .081, .16, .36, 'quiet', 2, 16)
@kind
def mop():
    frus(-.16, .16, -.22, .2, .09, -.2, .2, -.27, .25, .40, 'plain', O_); 
    with twice(): frus(-.17, .17, -.24, .22, .36, -.2, .2, -.27, .25, .405, 'plain', shade(O_, .8))
    disc(0, .33, 0, .16, 'plain', (.40, .46, .44), 10); bx(0, .36, -.13, .36, .22, .2, 'plain', shade(O_, .9), .02, under=True); wheels4(.3, .4, .045); pipe([(.02, .30, .05), (-.05, 1.2, -.20)], .014, 'grain', (.78, .62, .42), 7); pipe([(.13, .55, -.13), (.18, .80, -.02)], .011, 'metal', STEEL, 6); r = np.random.default_rng(5); [pipe(bend((.02, .42, .04), (.02 + .10*math.cos(a), .46, .05 + .1*math.sin(a)), (.02 + .13*math.cos(a), .34, .05 + .12*math.sin(a)), 4), .014, 'fabric', (.84, .82, .74), 4) for a in np.arange(0, 6.28, .7)]
GREEN = (.30, .44, .20)
def potty(r, h, t, n=18, soil=True): lathe(0, 0, [(r*.72, 0), (r*.92, h*.82), (r, h*.83), (r, h), (r*.86, h), (r*.84, h*.9)], 'plain', t, n); disc(0, h*.9, 0, r*.86, 'sand', (.22, .16, .12), 12)
@kind
def plant():
    potty(.2, .36, O_); r = np.random.default_rng(11)
    with twice():
        for i in range(26): a = i*2.4; u = .35 + 1.05*r.random(); blade((.03*math.sin(a), .34 + .12*r.random(), .03*math.cos(a)), a, u + .2, .50 + .42*r.random(), .11 + .04*r.random(), 1.2*r.random() + .3, shade(GREEN, .8 + .6*r.random()), 3, .22)
    [pipe([(0, .33, 0), (.05*math.sin(a), .7, .05*math.cos(a))], .008, 'bark', (.4, .34, .22), 5) for a in (0, 2.1, 4.2)]
@kind
def palm():
    potty(.26, .44, O_, 20); lathe(0, 0, [(.075, .38), (.06, .6), (.066, .62), (.055, .85), (.06, .87), (.05, 1.1), (.055, 1.12), (.045, 1.32), (.03, 1.38)], 'bark', (.62, .46, .32), 9); r = np.random.default_rng(12)
    with twice():
        for i in range(11):
            a = i*2.4; u = .95 - .55*(i % 3)/2; ln = .72 + .12*r.random(); x, y, z = 0, 1.34, 0; q = u; pts = []
            for j in range(6): pts.append((x, y, z)); x += math.sin(a)*math.cos(q)*ln/5; z += math.cos(a)*math.cos(q)*ln/5; y += math.sin(q)*ln/5; q -= .42
            for j in range(1, 6): # pairs of small leaves along the rib
                w = .30*math.sin(PI*(j + .6)/7); t = shade(GREEN, .8 + .5*r.random())
                for s in (-1, 1): p = pts[j]; b = a + s*(1.15 - .12*j); e = (p[0] + math.sin(b)*w, p[1] - w*.35, p[2] + math.cos(b)*w); d = np.array(pts[j]) - pts[j - 1]; o = p - d*.62; tr = [tuple(o), tuple(p), e]; tr = tr if s > 0 else [tr[1], tr[0], tr[2]]; flat(tr, 'plain', [shade(t, .7), shade(t, .8), shade(t, 1.25)])
    [pipe([(0, 1.34, 0), (.18*math.sin(i*2.4), 1.34 + .20*(1 - (i % 3)*.3), .18*math.cos(i*2.4))], .008, 'plain', GREEN, 4, cap=False) for i in range(11)]
def garment(x, y, z, t, ln, w=.40, lay='fabric', seed=0): # hangs on a rail, seen from its thin side
    r = np.random.default_rng(seed); a = .028 + .012*r.random(); s = r.random()*.02; P4 = [(0, .0), (-w*.5, -.09), (-w*.52 - s, -.30), (-w*.42, -.33), (-w*.44 - s, -ln), (w*.44 + s, -ln), (w*.42, -.33), (w*.52 + s, -.30), (w*.5, -.09)]
    with at(x, y, z, PI/2 + (r.random() - .5)*.25): gon(P4, -a, a, lay, t, shade(t, .8))
    pipe([(x, y - .02, z), (x, y + .035, z), (x, y + .045, z + .02)], .005, 'metal', STEEL, 4, cap=False)
@kind
def rail():
    for x in (-.7, .7): pipe([(x, .07, 0), (x, 1.62, 0)], .016, 'metal', STEEL, 8); pipe([(x, .09, -.25), (x, .09, .25)], .016, 'metal', STEEL, 6); castor(x, -.24, .045); castor(x, .24, .045)
    pipe([(-.7, 1.62, 0), (.7, 1.62, 0)], .016, 'metal', STEEL, 8); pipe([(-.7, .16, 0), (.7, .16, 0)], .013, 'metal', STEEL, 6); r = np.random.default_rng(21)
    for i in range(13): garment(-.60 + i*.1 + .02*r.random(), 1.575, 0, O_ if i % 4 == 1 else CLOTHS[r.integers(9)], .72 + .5*r.random(), .40 + .06*r.random(), seed=i)
@kind
def dummy():
    cy(0, 0, 0, .2, .025, 'metal', DARK, 16, .008); pipe([(0, .02, 0), (0, .9, 0)], .018, 'metal', STEEL, 8); prof = [(.235, .52), (.225, .70), (.195, .88), (.150, .985), (.128, 1.05), (.135, 1.12), (.165, 1.25), (.172, 1.33), (.155, 1.42), (.09, 1.475), (.05, 1.50)]
    n = 16; ch = chart(1.4, 1.1, 6., .5); fold = lambda y, a: 1 + (.10*math.sin(a*8) if y < .9 else 0)*(1 - y/.98 if y < .98 else 0)*2.
    for j in range(len(prof) - 1):
        (r0, y0), (r1, y1) = prof[j], prof[j + 1]
        for i in range(n):
            a, b = -2*PI*i/n, -2*PI*(i + 1)/n; f = lambda r, y, q: (r*fold(y, q)*math.cos(q), y, r*fold(y, q)*.72*math.sin(q) + (.02 if 1.2 < y < 1.4 and math.sin(q) > 0 else 0)); st = [(1.4*i/n, y0 - .52), (1.4*(i + 1)/n, y0 - .52), (1.4*(i + 1)/n, y1 - .52), (1.4*i/n, y1 - .52)]; quad([f(r0, y0, a), f(r0, y0, b), f(r1, y1, b), f(r1, y1, a)], [(u/.8, v/.8) for u, v in st], st, ch, O_ if j < 8 else (.80, .70, .56), L['fabric'])
    turn([(.05, 1.50), (.045, 1.57), (.03, 1.585)], 'fabric', (.80, .70, .56), 12); turn([(.012, 1.585), (.03, 1.61), (.03, 1.64), (.014, 1.675)], 'grain', WOOD, 10); lathe(0, 0, [(.133, 1.03), (.137, 1.05), (.133, 1.075)], 'leather', (.12, .1, .1), 14); [ball(s*.165, 1.385, 0, .045, .055, .05, 'fabric', shade(O_, .92), 8, 5) for s in (-1, 1)]
@kind
def trunk():
    bx(0, .02, 0, .98, .40, .58, 'leather', O_); q = [(-.29, .42)] + [(.29*-math.cos(a), .42 + .20*math.sin(a)) for a in np.linspace(.25, PI - .25, 7)] + [(.29, .42)]; prof = [(-z, y) for z, y in q]
    with at(0, 0, 0, PI/2): loft([(-.49, prof), (.49, prof)], 'leather', shade(O_, 1.08), caps='+-')
    for x in (-.33, .33): bx(x, .0, 0, .055, .43, .605, 'grain', WOOD2, .006); pr = [(-z*1.045, .42 + (y - .42)*1.08) for z, y in q]; 
    for x in (-.33, .33):
        with at(x, 0, 0, PI/2): loft([(-.027, pr), (.027, pr)], 'grain', WOOD2, caps='+-')
    [bx(sx*.47, y, sz*.275, .09, .07, .06, 'metal', BRASS, .008) for sx in (-1, 1) for sz in (-1, 1) for y in (.0, .35)]; bx(0, .33, .293, .12, .15, .02, 'metal', BRASS, .006); [pipe([(s*.50, .30, -.09), (s*.535, .26, -.08), (s*.535, .26, .08), (s*.50, .30, .09)], .011, 'leather', (.2, .13, .1), 6) for s in (-1, 1)]
@kind
def ftable():
    bx(0, .70, 0, 1.5, .035, .7, 'plain', O_, .010, 2, under=True); bx(0, .672, 0, 1.42, .03, .62, 'metal', shade(DARK, 1.4), under=True)
    for x in (-.60, .60): pipe([(x, .015, -.27), (x*.98, .68, -.24)], .014, 'metal', STEEL, 6); pipe([(x, .015, .27), (x*.98, .68, .24)], .014, 'metal', STEEL, 6); pipe([(x, .08, -.27), (x, .08, .27)], .012, 'metal', STEEL, 6); pipe([(x*.98, .5, -.25), (x*.98, .5, .25)], .010, 'metal', STEEL, 5); pipe([(x*.98, .48, 0), (x*.55, .67, 0)], .009, 'metal', STEEL, 5)
@kind
def tv():
    bx(0, .035, -.02, .62, .45, .40, 'grain', O_, .02, 2, under=True, rot=0); [bx(sx*.24, 0, sz*.14 - .02, .035, .04, .035, 'plain', DARK) for sx in (-1, 1) for sz in (-1, 1)]; bx(-.07, .075, .185, .43, .37, .016, 'plain', (.16, .15, .15), .008, under=True); c = CELLS['tvs']
    with size(.4): # a curved glass
        n = 4; ch = chart(.38, .31, 6.); f = lambda i, j: (-.07 - .19 + .38*i/n, .105 + .31*j/n, .194 + .028*(1 - (2*i/n - 1)**2)*(1 - (2*j/n - 1)**2)); [quad([f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)], [(c[1] + (c[3] - c[1])*a/n, c[2] + (c[4] - c[2])*b/n) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))], [(.38*a/n, .31*b/n) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))], ch, (1, 1, 1), L[c[0]], 255) for i in range(n) for j in range(n)]
    [knob(.225, y, .18, .03, .025, 'metal', BRASS, 10) for y in (.39, .30)]; [bx(.225, .09 + i*.022, .182, .09, .010, .006, 'plain', DARK) for i in range(6)]; [pipe([(0, .485, -.05), (s*.17, .74 if False else .50, -.05)], .001, 'metal', STEEL, 3) for s in ()]
@kind
def radio(): bx(0, .015, 0, .5, .31, .25, 'grain', O_, .045, 3, under=True); pict('radio', -.215, .215, .04, .285, .1262, 200); [knob(x, .085, .126, .022, .02, 'plain', (.90, .84, .70), 10) for x in (.075, .165)]; [bx(x, 0, 0, .06, .02, .2, 'plain', DARK) for x in (-.17, .17)]; bx(0, .322, 0, .2, .018, .05, 'grain', shade(O_, .7), .008)
@kind
def lampf():
    cy(0, 0, 0, .16, .03, 'metal', BRASS, 18, .012); pipe([(0, .02, 0), (0, 1.30, 0)], .012, 'metal', BRASS, 8); ball(0, .5, 0, .025, lay='metal', t=BRASS, n=8, m=5); lathe(0, 0, [(.225, 1.24), (.14, 1.60)], 'fabric', O_, 20, g=120); lathe(0, 0, [(.23, 1.235), (.23, 1.255)], 'fabric', shade(O_, .7), 20); lathe(0, 0, [(.143, 1.585), (.143, 1.602)], 'fabric', shade(O_, .7), 20)
    with at(0, 0, 0): lid(0, 1.245, 0, .222, 'plain', (1., .86, .60), 16, 255); disc(0, 1.60, 0, .135, 'plain', (1., .80, .52), 14, g=190)
    pipe([(.06, 1.245, .1), (.06, 1.10, .1)], .003, 'metal', BRASS, 4); ball(.06, 1.095, .1, .012, lay='metal', t=BRASS, n=6, m=4)
def cushion(x, y, z, w, h, d, t, lay='fabric', r=.055, puff=.02, k=2, **o):
    with size(.4): round_(x, y, z, w, h, d, min(r, h*.48, d*.48, w*.48), k, lay, t, o.get('under', False), 0, 0, puff)
@kind
def armchair():
    cushion(0, .13, -.02, .92, .24, .80, shade(O_, .92), r=.05, puff=0, under=True); cushion(0, .33, .06, .58, .16, .66, O_, puff=.03); [cushion(s*.385, .28, .02, .18, .34, .80, O_, r=.075, puff=0) for s in (-1, 1)]
    with at(0, .34, -.30, tilt=-.14): cushion(0, 0, 0, .90, .56, .20, O_, r=.085, puff=0); cushion(0, .10, .11, .56, .40, .12, shade(O_, 1.05), r=.05, puff=0)
    [cy(sx*.37, 0, sz*.32, .022, .14, 'grain', WOOD2, 8, r2=.03) for sx in (-1, 1) for sz in (-1, 1)]
@kind
def sofa():
    cushion(0, .12, -.01, 1.9, .24, .80, shade(O_, .92), r=.05, puff=0, under=True); [cushion(s*.40, .32, .07, .79, .15, .66, O_, puff=.03) for s in (-1, 1)]; [cushion(s*.87, .27, .02, .18, .32, .82, O_, r=.075, puff=0) for s in (-1, 1)]
    with at(0, .32, -.30, tilt=-.14): cushion(0, 0, 0, 1.86, .52, .19, O_, r=.08, puff=0); [cushion(s*.40, .09, .11, .77, .38, .12, shade(O_, 1.05), r=.05, puff=0) for s in (-1, 1)]
    [cy(sx*.86, 0, sz*.32, .022, .13, 'grain', WOOD2, 8, r2=.03) for sx in (-1, 1) for sz in (-1, 1)]
@kind
def suitcase():
    round_(0, .015, 0, .62, .40, .20, .04, 2, 'leather', O_, True, 0, 0, 0); bx(0, .02, 0, .625, .39, .012, 'metal', BRASS, under=True); [bx(x, .015, 0, .035, .405, .206, 'leather', shade(O_, .6)) for x in (-.17, .17)]; pipe([(-.08, .415, 0), (-.07, .45, 0), (.07, .45, 0), (.08, .415, 0)], .013, 'leather', (.16, .11, .09), 6); [bx(sx*.285, y, sz*.075, .06, .06, .06, 'metal', BRASS, .012, under=True) for sx in (-1, 1) for sz in (-1, 1) for y in (.012, .36)]; pict('rec3', -.10, .02, .22, .34, .1008, 0); pict('rec2', .06, .15, .10, .19, .1008, 0)
@kind
def globe():
    ball(0, .76, 0, .235, cell='globe', n=20, m=12); lathe(0, 0, [(.27, .735), (.285, .73), (.285, .775), (.27, .77)], 'grain', O_, 24)
    with at(0, .76, 0, .5, lie='x'): lathe(0, 0, [(.25, -.012), (.262, -.012), (.262, .012), (.25, .012)], 'metal', BRASS, 24)
    for i in range(3): a = i*2*PI/3 + .5; c, s = math.sin(a), math.cos(a); pipe([(c*.275, .74, s*.275), (c*.20, .42, s*.20), (c*.13, .20, s*.13), (c*.25, .0, s*.25)], .018, 'grain', O_, 7)
    cy(0, .17, 0, .14, .025, 'grain', O_, 16, .008, under=True); cy(0, .49, 0, .02, .05, 'metal', BRASS, 8)
@kind
def bust():
    m = (.93, .92, .89); bx(0, 0, 0, .44, .07, .44, 'marble', m, .012); lathe(0, 0, [(.20, .07), (.205, .10), (.185, .13), (.17, .15), (.155, .86), (.175, .885), (.18, .91)], 'marble', m, 20); bx(0, .91, 0, .40, .06, .40, 'marble', m, .01, under=True); turn([(.09, .97), (.10, 1.0), (.07, 1.03), (.065, 1.06)], 'marble', m, 14)
    prof = [(.05, 1.05), (.16, 1.09), (.205, 1.16), (.19, 1.23), (.10, 1.275), (.066, 1.31), (.062, 1.37)]; n = 18; ch = chart(1.2, .4, 6., .4)
    for j in range(len(prof) - 1):
        (r0, y0), (r1, y1) = prof[j], prof[j + 1]
        for i in range(n): a, b = -2*PI*i/n, -2*PI*(i + 1)/n; f = lambda r, y, q: (r*math.cos(q), y, r*(.66 if y < 1.3 else 1)*math.sin(q)); st = [(1.2*i/n, y0 - 1.05), (1.2*(i + 1)/n, y0 - 1.05), (1.2*(i + 1)/n, y1 - 1.05), (1.2*i/n, y1 - 1.05)]; quad([f(r0, y0, a), f(r0, y0, b), f(r1, y1, b), f(r1, y1, a)], st, st, ch, m, L['marble'])
    with size(.3): ball(0, 1.50, .005, .092, .125, .108, 'marble', m, 16, 10); ball(0, 1.545, -.02, .108, .105, .112, 'marble', shade(m, .93), 14, 8); frus(-.013, .013, .09, .125, 1.455, -.008, .008, .09, .10, 1.525, 'marble', m); bx(0, 1.425, .085, .045, .014, .03, 'marble', shade(m, .88), .005, under=True); [ball(s*.036, 1.513, .088, .018, .011, .012, 'marble', shade(m, .74), 8, 5) for s in (-1, 1)]; bx(0, 1.53, .094, .10, .012, .02, 'marble', m, .005, under=True); [ball(s*.093, 1.495, 0, .014, .03, .02, 'marble', m, 6, 4) for s in (-1, 1)]; ball(0, 1.40, .07, .04, .03, .035, 'marble', m, 8, 5)
@kind
def vase(): lathe(0, 0, [(.08, 0), (.085, .02), (.075, .05), (.12, .16), (.175, .32), (.185, .42), (.16, .52), (.10, .60), (.075, .64), (.08, .68), (.105, .715), (.095, .72), (.07, .66)], 'plain', O_, 20); disc(0, .62, 0, .072, 'plain', BLACK, 10); [lathe(0, 0, [(r, y - .012), (r + .003, y - .010), (r + .003, y + .010), (r, y + .012)], 'plain', BRASS, 20) for y, r in ((.53, .155), (.17, .124))]
@kind
def clockg():
    bx(0, 0, 0, .52, .34, .32, 'grain', O_, .01); bx(0, 0, 0, .56, .08, .36, 'grain', shade(O_, .9), .012); bx(0, .34, 0, .40, 1.06, .26, 'grain', O_, .008); bx(0, 1.40, 0, .54, .54, .33, 'grain', O_, .01, under=True); bx(0, 1.93, 0, .58, .045, .37, 'grain', shade(O_, .9), .012, under=True); gon([(-.25, 1.97), (.25, 1.97), (.20, 2.03), (.06, 2.07), (0, 2.14), (-.06, 2.07), (-.20, 2.03)], -.05, .16, 'grain', O_)
    bx(0, .44, .131, .26, .86, .006, 'plain', (.06, .055, .05)); [bx(s*.14, .42, .137, .03, .90, .016, 'grain', shade(O_, 1.1)) for s in (-1, 1)]; [bx(0, y, .137, .31, .03, .016, 'grain', shade(O_, 1.1), under=True) for y in (.41, 1.30)]; bar((0, 1.28, .139), (0, .66, .139), .012, 'metal', BRASS); knob(0, .62, .137, .075, .012, 'metal', BRASS, 16); pict('clock', -.19, .19, 1.48, 1.86, .1668, 60); [pipe([(s*.225, 1.42, .16), (s*.225, 1.92, .16)], .018, 'grain', shade(O_, 1.1), 8) for s in (-1, 1)]
@kind
def typew():
    frus(-.19, .19, -.17, .19, .015, -.17, .17, -.17, -.02, .15, 'metal', O_); bx(0, 0, .01, .40, .03, .37, 'metal', shade(O_, .8), .008); art4('type', [(-.155, .062, .165), (.155, .062, .165), (.15, .122, .045), (-.15, .122, .045)], 0)
    with at(-.2, .175, -.11, lie='x'): cy(0, 0, 0, .026, .40, 'plain', BLACK, 10, .004, under=True)
    [pipe([(s*.2, .175, -.11), (s*.225, .175, -.11)], .032, 'plain', DARK, 10) for s in (-1, 1)]; flat([(-.11, .19, -.10), (.11, .19, -.10), (.11, .35, -.15), (-.11, .35, -.15)][::1], 'plain', (.94, .92, .86)); flat([(.11, .19, -.101), (-.11, .19, -.101), (-.11, .35, -.151), (.11, .35, -.151)], 'plain', (.94, .92, .86)); bx(0, .14, -.07, .32, .03, .09, 'metal', shade(O_, .9), .008); pipe([(-.21, .18, -.10), (-.23, .20, -.05)], .006, 'metal', STEEL, 5)
@kind
def phone():
    frus(-.11, .11, -.10, .11, 0, -.075, .075, -.075, .02, .105, 'plain', O_); 
    with at(0, .062, .072, tilt=.70): cy(0, 0, 0, .062, .014, 'plain', shade(O_, .8), 16, .004); disc(0, .0145, 0, .03, 'plain', WHITE, 12); [disc(.045*math.cos(a), .0146, .045*math.sin(a), .008, 'plain', (.95, .95, .92), 6) for a in np.linspace(.6, 5.4, 9)]
    [bx(s*.055, .10, -.03, .02, .03, .06, 'plain', O_, .005) for s in (-1, 1)]; pipe([(-.105, .145, -.03), (-.06, .15, -.03), (.06, .15, -.03), (.105, .145, -.03)], .015, 'plain', O_, 8); [cy(s*.105, .105, -.03, .028, .05, 'plain', O_, 10, .008, under=True, r2=.024) for s in (-1, 1)]; pipe(bend((.11, .12, -.04), (.17, .02, -.06), (.09, .02, -.08), 5), .006, 'plain', BLACK, 5)
@kind
def gramo():
    bx(0, 0, 0, .46, .06, .46, 'grain', WOOD, .012); bx(0, .06, 0, .40, .17, .40, 'grain', WOOD, .008); bx(0, .23, 0, .44, .03, .44, 'grain', WOOD, .01, under=True); cy(-.02, .26, .03, .165, .014, 'plain', BLACK, 22, .003); disc(-.02, .2745, .03, .05, 'plain', (.76, .20, .17), 12); pipe([(.12, .29, -.12), (.10, .33, -.10), (.02, .31, .02)], .012, 'metal', STEEL, 6); pipe([(.20, .16, .05), (.26, .16, .05), (.26, .09, .05), (.29, .09, .05)], .008, 'metal', STEEL, 5)
    pipe([(.10, .30, -.17), (.10, .44, -.20), (.07, .52, -.15)], .022, 'metal', BRASS, 8, taper=.03)
    with at(.07, .50, -.16, -.25, lie='z', tilt=-.62):
        with twice(): lathe(0, 0, [(.03, 0), (.04, .10), (.065, .22), (.12, .34), (.20, .42), (.285, .455)], 'metal', O_, 16)
@kind
def fan():
    cy(0, 0, 0, .19, .035, 'metal', shade(O_, .8), 18, .012); pipe([(0, .03, 0), (0, 1.0, 0)], .014, 'metal', STEEL, 8); cy(0, .55, 0, .022, .06, 'plain', DARK, 8); 
    with at(0, 1.05, -.12, lie='z'): turn([(.045, 0), (.06, .02), (.06, .12), (.03, .15)], 'metal', O_, 12); lid(0, 0, 0, .045, 'metal', O_)
    for z, r in ((.05, .20), (.09, .222), (.13, .20)): pipe([(r*math.cos(a), 1.05 + r*math.sin(a), z) for a in np.linspace(0, 2*PI, 19)[:-1]], .005, 'metal', STEEL, 4, close=True)
    for i in range(10): a = i*PI/5; c, s = math.cos(a), math.sin(a); pipe([(.03*c, 1.05 + .03*s, .165), (.13*c, 1.05 + .13*s, .16), (.20*c, 1.05 + .20*s, .13), (.222*c, 1.05 + .222*s, .09), (.2*c, 1.05 + .2*s, .05), (.05*c, 1.05 + .05*s, .02)], .0035, 'metal', STEEL, 3, cap=False)
    knob(0, 1.05, .155, .032, .015, 'metal', O_, 10)
    with twice():
        for i in range(4): a = i*PI/2 + .4; c, s = math.cos(a), math.sin(a); flat([(.03*c + .02*s, 1.05 + .03*s - .02*c, .11), (.17*c + .075*s, 1.05 + .17*s - .075*c, .125), (.18*c - .05*s, 1.05 + .18*s + .05*c, .07), (.03*c - .02*s, 1.05 + .03*s + .02*c, .08)], 'metal', shade(O_, 1.1))
@kind
def cage():
    cy(0, 0, 0, .2, .03, 'metal', O_, 18, .01); pipe([(0, .03, 0), (0, .80, 0)], .014, 'metal', O_, 8); ball(0, .42, 0, .03, lay='metal', t=O_, n=8, m=5); cy(0, .80, 0, .22, .04, 'metal', O_, 20, .01, under=True); n = 16
    for i in range(n): a = 2*PI*i/n; c, s = math.cos(a), math.sin(a); pipe([(.205*c, .84, .205*s), (.205*c, 1.32, .205*s), (.175*c, 1.46, .175*s), (.10*c, 1.56, .10*s), (.01*c, 1.60, .01*s)], .0045, 'metal', O_, 4, cap=False)
    [pipe(ring_(.206, y, 18), .005, 'metal', O_, 4, close=True) for y in (1.0, 1.17, 1.32)]; ball(0, 1.61, 0, .022, lay='metal', t=O_, n=8, m=5); pipe([(0, 1.62, 0), (.035, 1.67, 0), (0, 1.72, 0), (-.035, 1.67, 0), (0, 1.63, 0)], .006, 'metal', O_, 5); pipe([(-.13, 1.10, 0), (.13, 1.10, 0)], .008, 'grain', WOOD, 6); ball(.02, 1.165, 0, .035, .045, .06, 'plain', (.92, .72, .22), 8, 6); ball(.02, 1.215, .035, .028, lay='plain', t=(.92, .72, .22), n=8, m=5); pipe([(.02, 1.212, .06), (.02, 1.205, .078)], .007, 'plain', (.85, .35, .15), 4, taper=.002); pipe([(.02, 1.15, -.05), (.02, 1.10, -.12)], .016, 'plain', (.30, .50, .60), 4, taper=.006)
@kind
def sewing():
    bx(0, .72, 0, .95, .035, .48, 'grain', O_, .01, under=True); bx(.34, .60, .01, .2, .12, .38, 'grain', O_, .006, under=True); knob(.34, .66, .20, .015, .015, 'metal', BRASS, 8)
    for x in (-.36, .36): pipe([(x, .02, -.20), (x*.97, .36, -.05), (x, .72, -.18)], .014, 'metal', BLACK, 6); pipe([(x, .02, .20), (x*.97, .36, .05), (x, .72, .18)], .014, 'metal', BLACK, 6); pipe([(x, .02, -.22), (x, .02, .22)], .016, 'metal', BLACK, 6); pipe(ring_(0, 0, 3)[:0] or [(x, .36 + .07*math.cos(a), .07*math.sin(a)) for a in np.linspace(0, 2*PI, 11)[:-1]], .008, 'metal', BLACK, 4, close=True)
    [pipe([(-.36, y, 0), (.36, y, 0)], .011, 'metal', BLACK, 5) for y in (.10, .36)]; bx(0, .11, .02, .34, .02, .22, 'metal', DARK, .004, under=True); pipe([(.30, .36 + .16*math.cos(a), .16*math.sin(a)) for a in np.linspace(0, 2*PI, 17)[:-1]], .010, 'metal', BLACK, 5, close=True)
    bx(0, .755, 0, .42, .035, .17, 'metal', BLACK, .008); bx(.14, .79, 0, .075, .17, .09, 'metal', BLACK, .02, 2); round_(0, .93, 0, .36, .075, .08, .03, 2, 'metal', BLACK, True, 0, 0, 0); bx(-.15, .84, 0, .05, .12, .07, 'metal', BLACK, .012, under=True); pipe([(-.15, .84, 0), (-.15, .79, 0)], .005, 'metal', STEEL, 5); 
    with at(.185, .965, 0, lie='x'): cy(0, 0, 0, .06, .03, 'metal', STEEL, 14, .006, under=True)
    lathe(0, 0, [(.001, 0), (.001, 0.001)], 'metal', BRASS, 3); [bx(x, .966, .0405, .16, .006, .002, 'metal', BRASS) for x in (-.03,)]; cy(.06, 1.0, 0, .018, .05, 'plain', (.76, .2, .18), 8, .003); bx(-.24, .757, .05, .2, .01, .22, 'fabric', (.30, .50, .60), .004)
def flame(x, y, z, h=.07): ball(x, y + h*.45, z, h*.20, h*.55, h*.20, 'plain', (1., .80, .42), 7, 6, g=255)
@kind
def candel():
    turn([(.17, 0), (.175, .02), (.12, .05), (.05, .08), (.03, .13), (.045, .17), (.022, .22)], 'metal', O_, 16); turn([(.016, .2), (.016, .60), (.032, .63), (.032, .66), (.015, .69), (.015, 1.12), (.036, 1.16), (.02, 1.20), (.015, 1.36)], 'metal', O_, 10)
    for i in range(4): a = i*PI/2 + PI/4; c, s = math.cos(a), math.sin(a); pipe([(0, 1.13, 0), (.10*c, 1.03, .10*s), (.19*c, 1.06, .19*s), (.21*c, 1.20, .21*s)], .010, 'metal', O_, 6, cap=False)
    for x, y, z in [(0, 1.36, 0)] + [(.21*math.cos(i*PI/2 + PI/4), 1.20, .21*math.sin(i*PI/2 + PI/4)) for i in range(4)]: turn([(.012, y - .01), (.036, y + .01), (.036, y + .02)], 'metal', O_, 10, x, z); cy(x, y + .02, z, .014, .13, 'plain', (.95, .91, .80), 8, .004); flame(x, y + .15, z)
@kind
def mirror():
    with at(0, .10, 0, tilt=-.08):
        c = chart(.5, 1.5, 6.); t = [(.30, .34, .38), (.34, .38, .42), (.62, .68, .73), (.56, .62, .67)]; quad([(-.25, .05, .012), (.25, .05, .012), (.25, 1.55, .012), (-.25, 1.55, .012)], [(0, 0), (.3, 0), (.3, .9), (0, .9)], [(0, 0), (.5, 0), (.5, 1.5), (0, 1.5)], c, t, L['plain']); [bx(s*.275, 0, 0, .06, 1.6, .05, 'grain', O_, .014, 2, under=True) for s in (-1, 1)]; [bx(0, y, 0, .50, .06, .05, 'grain', O_, .014, 2, under=True) for y in (0, 1.54)]; bx(0, .03, -.02, .50, 1.54, .01, 'ply', (.8, .7, .55), under=True); gon([(-.18, 1.6), (.18, 1.6), (.10, 1.64), (0, 1.67), (-.10, 1.64)], -.02, .02, 'grain', O_)
    for s in (-1, 1): bar((s*.32, .02, -.23), (s*.32, .02, .23), .04, 'grain', O_); bar((s*.32, .02, 0), (s*.32, .95, 0), .036, 'grain', O_); [bar((s*.32, .30, 0), (s*.32, .03, z), .024, 'grain', O_) for z in (-.18, .18)]; knob(s*.32, .93, .015, .018, .02, 'metal', BRASS, 8)
@kind
def wardrobe():
    bx(0, .08, 0, 1.18, 1.92, .55, 'grain', O_, .008, rot=1); bx(0, 0, .01, 1.24, .10, .58, 'grain', shade(O_, .85), .012); bx(0, 1.99, .01, 1.25, .05, .60, 'grain', shade(O_, .9), .014, under=True); bx(0, 2.04, .0, 1.18, .05, .54, 'grain', shade(O_, .85), .012); bx(0, .30, .277, .012, 1.62, .004, 'plain', (.06, .05, .05))
    for s in (-1, 1): bx(s*.295, .32, .276, .54, 1.60, .02, 'grain', shade(O_, 1.05), .006, rot=1, under=True); [bx(s*.295, y, .287, .40, h, .012, 'grain', shade(O_, .92), .008, under=True, rot=1) for y, h in ((.42, .62), (1.14, .68))]; knob(s*.05, 1.08, .287, .016, .03, 'metal', BRASS, 8)
    bx(0, .115, .277, 1.08, .17, .02, 'grain', shade(O_, 1.05), .006, under=True); [knob(x, .20, .287, .016, .03, 'metal', BRASS, 8) for x in (-.3, .3)]
# ---------------------------------------------------------------- the old west
@kind
def hay():
    with size(.4): round_(0, 0, 0, 1.03, .54, .53, .045, 1, 'straw', O_, False, 0, 0, .02)
    [bx(x, -.004, 0, .018, .57, .545, 'fabric', (.45, .30, .20)) for x in (-.27, .27)]; r = np.random.default_rng(31)
    with twice(): [blade(((r.random() - .5)*.95, .06 + r.random()*.44, .26*s), PI/2*(1 - s) + (r.random() - .5)*2, .5*r.random() - .1, .10 + .05*r.random(), .012, .4, (.86, .72, .42), 2, 0) for s in (-1, 1) for _ in range(9)]
@kind
def wheel():
    with at(0, .6, 0, lie='z'): lathe(0, 0, [(.52, -.035), (.59, -.035), (.59, .035), (.52, .035), (.52, -.035)], 'grain', O_, 24); lathe(0, 0, [(.588, -.03), (.60, -.03), (.60, .03), (.588, .03)], 'metal', (.26, .25, .25), 24); turn([(.05, -.09), (.085, -.07), (.09, .05), (.06, .09)], 'grain', shade(O_, .9), 14); lid(0, -.09, 0, .05, 'metal', DARK); disc(0, .0905, 0, .035, 'metal', (.26, .25, .25), 10)
    for i in range(10): a = i*PI/5 + .3; c, s = math.cos(a), math.sin(a); pipe([(.07*c, .6 + .07*s, 0), (.53*c, .6 + .53*s, 0)], .021, 'grain', O_, 6, cap=False)
    [bx(0, 0, s*.10, .34, .07, .10, 'grain', WOOD2, .01) for s in (-1, 1)]; [bx(s*.2, 0, 0, .08, .1, .14, 'grain', WOOD2, .01) for s in (-1, 1)]
def ribbed(pts, r, t, n=14, tip=True): # a cactus arm along points
    m = len(pts); rings = []; P3 = [np.array(p, float) for p in pts]; ln = [0.]
    for i in range(m): d = P3[min(i + 1, m - 1)] - P3[max(i - 1, 0)]; d /= np.linalg.norm(d); s = np.cross(d, (0, .1, 1.)); s /= np.linalg.norm(s); o = np.cross(d, s); q = r*(math.sqrt(max(0, 1 - max(0, (i - (m - 3))/2.)**2)) if i > m - 3 else (.86 if i == 0 else 1)); rings.append([tuple(P3[i] + (s*math.cos(a) + o*math.sin(a))*q*(1 if j % 2 else .80)) for j, a in enumerate(np.linspace(0, 2*PI, n + 1)[:-1])]); ln.append(ln[-1] + (np.linalg.norm(P3[i] - P3[i - 1]) if i else 0))
    ln = ln[1:]; ch = chart(ln[-1], 2*PI*r, 6., 2*r)
    for i in range(m - 1):
        for j in range(n):
            e = (j + 1) % n; st = [(ln[i], 2*PI*r*j/n), (ln[i], 2*PI*r*(j + 1)/n), (ln[i + 1], 2*PI*r*(j + 1)/n), (ln[i + 1], 2*PI*r*j/n)]; c = [shade(t, 1.18 if q % 2 else .74) for q in (j, e, e, j)]; p = [rings[i][j], rings[i][e], rings[i + 1][e], rings[i + 1][j]]
            if i == m - 2: tri(p[:3], st[:3], st[:3], ch, c[:3], L['plain'])
            else: quad(p, st, st, ch, c, L['plain'])
@kind
def cactus():
    ribbed([(0, 0, 0), (0, .5, 0), (0, 1.0, 0), (0, 1.5, 0), (0, 1.80, 0), (0, 1.88, 0), (0, 1.9, 0)], .15, O_, 18); ribbed([(.10, .72, 0), (.22, .72, 0), (.30, .82, 0), (.31, 1.1, 0), (.31, 1.32, 0), (.31, 1.40, 0), (.31, 1.42, 0)], .085, O_, 12); ribbed([(-.10, .52, 0), (-.20, .52, 0), (-.28, .60, 0), (-.29, .80, 0), (-.29, .96, 0), (-.29, 1.04, 0), (-.29, 1.06, 0)], .08, O_, 12)
    lathe(0, 0, [(.30, 0), (.26, .03), (.15, .055)], 'sand', (.74, .56, .40), 12); [ball(x, y, z, .025, .03, .025, 'plain', (.92, .38, .50), 6, 4) for x, y, z in ((0, 1.91, .02), (.31, 1.43, .01), (.05, 1.88, -.05))]
@kind
def trough():
    for s in (-1, 1): bx(0, .08, s*.27, 1.66, .46, .05, 'plank', O_, .008); bx(s*.80, .04, 0, .06, .51, .56, 'plank', shade(O_, .9), .008); [bx(s*.55, 0, z, .09, .10, .09, 'grain', shade(O_, .7)) for z in (-.24, .24)]
    bx(0, .08, 0, 1.6, .03, .5, 'plank', O_); bx(0, .40, 0, 1.56, .02, .50, 'plain', (.16, .24, .26)); [bx(x, .10, 0, .05, .44, .61, 'metal', (.26, .25, .25)) for x in (-.45, .45)]; pipe([(.74, .5, -.2), (.74, .55, -.2), (.6, .5, .05)], .014, 'metal', STEEL, 6)
@kind
def rocker():
    for s in (-1, 1):
        pipe([(s*.25, .05 + .10*((z)/.42)**2, z) for z in np.linspace(-.42, .40, 8)], .018, 'grain', O_, 6); [pipe([(s*.25, .06, z), (s*.235, .43, z*.86)], .017, 'grain', O_, 7, cap=False) for z in (-.21, .21)]; pipe([(s*.235, .42, -.18), (s*.24, .75, -.25), (s*.235, 1.06, -.34)], .019, 'grain', O_, 7); pipe([(s*.25, .42, .18), (s*.27, .66, .19)], .016, 'grain', O_, 7); pipe([(s*.27, .665, .24), (s*.27, .67, 0), (s*.245, .66, -.23)], .021, 'grain', O_, 7); pipe([(s*.25, .22, -.2), (s*.25, .22, .2)], .012, 'grain', O_, 6)
    bx(0, .405, 0, .54, .035, .46, 'grain', O_, .012, 2, under=True); [pipe([(-.25, .2, z), (.25, .2, z)], .012, 'grain', O_, 6) for z in (-.2, .2)]; bx(0, .96, -.335, .46, .10, .024, 'grain', O_, .01, under=True); [pipe([(x, .44, -.19), (x, .72, -.255), (x, .98, -.33)], .010, 'grain', O_, 5, cap=False) for x in np.linspace(-.17, .17, 6)]
@kind
def staple():
    cy(0, .725, 0, .525, .035, 'plank', O_, 26, .008, under=True); lathe(0, 0, [(.50, .69), (.505, .725)], 'grain', shade(O_, .8), 26); turn([(.07, .08), (.10, .12), (.06, .20), (.05, .45), (.085, .55), (.09, .60), (.06, .69)], 'grain', shade(O_, .85), 14)
    for i in range(4): a = i*PI/2 + PI/4; pipe([(.05*math.cos(a), .20, .05*math.sin(a)), (.20*math.cos(a), .14, .20*math.sin(a)), (.34*math.cos(a), .02, .34*math.sin(a))], .030, 'grain', shade(O_, .85), 6)
@kind
def schair():
    cy(0, .43, .02, .205, .03, 'grain', O_, 18, .01, under=True); legs(.36, .36, .43, .017, 'grain', O_, False, lean=.02); pipe(ring_(.16, .22, 12, 0, .0), .010, 'grain', O_, 5, close=True)
    pipe([(-.18, .45, -.10), (-.19, .68, -.19), (-.17, .86, -.22), (-.07, .905, -.225), (.07, .905, -.225), (.17, .86, -.22), (.19, .68, -.19), (.18, .45, -.10)], .015, 'grain', O_, 6); pipe([(-.10, .45, -.15), (-.11, .66, -.19), (-.05, .78, -.21), (.05, .78, -.21), (.11, .66, -.19), (.10, .45, -.15)], .011, 'grain', O_, 5)
@kind
def bottle(): turn([(.040, 0), (.044, .012), (.044, .17), (.036, .205), (.016, .24), (.015, .29), (.019, .293), (.019, .315), (.013, .32)], 'plain', O_, 12); label(0, 0, .0447, .06, .15, 'spine3', 1, 12, 0, (1.3, 1.2, 1.)); cy(0, .315, 0, .011, .015, 'grain', PINE, 8)
@kind
def lantern():
    turn([(.075, 0), (.08, .01), (.08, .05), (.05, .075), (.04, .09)], 'metal', O_, 14); lathe(0, 0, [(.044, .09), (.066, .13), (.068, .17), (.05, .215)], 'plain', (1., .84, .56), 12, g=150); turn([(.055, .21), (.045, .235), (.05, .25), (.035, .275), (.03, .29)], 'metal', O_, 12); [pipe([(s*.072, .04, 0), (s*.092, .14, 0), (s*.08, .25, 0), (s*.03, .28, 0)], .005, 'metal', O_, 5, cap=False) for s in (-1, 1)]; pipe([(-.08, .23, 0), (-.06, .32, 0), (0, .355, 0), (.06, .32, 0), (.08, .23, 0)], .004, 'metal', STEEL, 4, cap=False); flame(0, .11, 0, .07)
@kind
def sack():
    r = [(0, .20, .15), (.06, .255, .19), (.22, .27, .205), (.40, .25, .19), (.54, .20, .15), (.60, .10, .075), (.63, .075, .055), (.68, .12, .09), (.72, .15, .10)]; n = 14; ch = chart(1.5, .8, 6., .4); k = .8
    for j in range(len(r) - 1):
        (y0, a0, b0), (y1, a1, b1) = r[j], r[j + 1]
        for i in range(n):
            f = lambda q, y, a, b, w: (a*(1 + w*math.sin(5*q))*math.cos(q), y + (.012*math.sin(3*q) if y > .3 else 0), b*(1 + w*math.sin(5*q + 1))*math.sin(q)); p0, p1 = -2*PI*i/n, -2*PI*(i + 1)/n; w0, w1 = (.02 if j < 4 else .10), (.02 if j < 3 else .10); st = [(1.5*i/n, y0), (1.5*(i + 1)/n, y0), (1.5*(i + 1)/n, y1), (1.5*i/n, y1)]; quad([f(p0, y0, a0, b0, w0), f(p1, y0, a0, b0, w0), f(p1, y1, a1, b1, w1), f(p0, y1, a1, b1, w1)], [(u/k, v/k) for u, v in st], st, ch, O_, L['fabric'])
    disc(0, .70, 0, .09, 'fabric', shade(O_, .5), 10); pipe(ring_(.082, .625, 10, k=.76), .012, 'fabric', (.45, .32, .2), 5, close=True)
@kind
def anvil():
    cy(0, 0, 0, .29, .50, 'bark', (.55, .42, .32), 16, .02); disc(0, .501, 0, .262, 'grain', (.80, .62, .42), 16); bx(0, .50, 0, .30, .07, .24, 'metal', O_, .012); frus(-.12, .12, -.10, .10, .57, -.075, .075, -.06, .06, .66, 'metal', O_); frus(-.075, .075, -.06, .06, .66, -.17, .15, -.075, .075, .76, 'metal', O_); bx(0, .76, 0, .34, .11, .16, 'metal', O_, .008, under=True)
    with at(.16, .825, 0, lie='x'): turn([(.062, 0), (.050, .07), (.028, .14), (.004, .19)], 'metal', O_, 12)
    bx(-.21, .79, 0, .1, .075, .14, 'metal', O_, .006, under=True); [lathe(0, 0, [(.292, y), (.298, y + .005), (.298, y + .035), (.292, y + .04)], 'metal', (.26, .24, .23), 16) for y in (.08, .38)]; pipe([(-.05, .89, .03), (.14, .89, -.07)], .013, 'grain', WOOD, 6); bx(.15, .865, -.075, .045, .05, .11, 'metal', DARK, .008)
@kind
def bucket():
    with twice(): lathe(0, 0, [(.13, 0), (.172, .30)], 'wood', O_, 16, wrap=1)
    disc(0, .20, 0, .155, 'plain', (.16, .24, .27), 14); [lathe(0, 0, [(r, y), (r + .006, y + .003), (r + .0085, y + .024), (r + .003, y + .027)], 'metal', (.28, .27, .26), 16) for y, r in ((.04, .137), (.23, .1645))]; pipe([(-.172, .27, 0), (-.13, .34, .0), (0, .36, 0), (.13, .34, 0), (.172, .27, 0)], .006, 'metal', DARK, 5)
@kind
def milk(): turn([(.165, 0), (.175, .015), (.175, .42), (.165, .45), (.10, .56), (.095, .62), (.12, .635), (.12, .66), (.10, .68), (.10, .70), (.05, .73), (.035, .75)], 'metal', O_, 18); [lathe(0, 0, [(.176, y), (.183, y + .01), (.176, y + .02)], 'metal', shade(O_, .85), 18) for y in (.06, .40)]; [pipe([(s*.12, .55, -.04), (s*.19, .53, -.035), (s*.19, .53, .035), (s*.12, .55, .04)], .010, 'metal', shade(O_, .8), 6) for s in (-1, 1)]
@kind
def piano():
    bx(0, .08, -.08, 1.46, 1.10, .46, 'grain', O_, .01, rot=0); bx(0, 1.18, -.07, 1.5, .035, .50, 'grain', shade(O_, .9), .012, under=True); bx(0, 0, -.06, 1.48, .10, .48, 'grain', shade(O_, .8), .008); bx(0, .60, .23, 1.46, .10, .20, 'grain', O_, .008, under=True); art4('keys', [(-.66, .725, .322), (.66, .725, .322), (.66, .725, .19), (-.66, .725, .19)], 0); bx(0, .70, .24, 1.33, .024, .17, 'plain', (.92, .90, .85)); [bx(s*.70, .70, .235, .07, .06, .20, 'grain', O_, .01) for s in (-1, 1)]; bx(0, .725, .155, 1.33, .05, .02, 'fabric', (.45, .10, .12))
    [lathe(s*.68, .27, [(.03, 0), (.036, .06), (.022, .10), (.036, .32), (.028, .55), (.036, .60)], 'grain', O_, 10) for s in (-1, 1)]; bx(0, .84, .158, .62, .24, .014, 'grain', shade(O_, 1.12), .004, under=True); bx(0, .83, .175, .64, .016, .05, 'grain', shade(O_, 1.1), .004, under=True)
    with at(0, .85, .185, tilt=-.12): bx(0, 0, 0, .36, .22, .004, 'plain', (.95, .93, .86)); [bx(-.09 + .18*(i % 2), .03 + .045*(i//2), .003, .15, .006, .001, 'plain', BLACK) for i in range(8)]
    [bx(s*.45, .84, .158, .20, .24, .012, 'grain', shade(O_, 1.1), .004, under=True) for s in (-1, 1)]; [pipe([(x, .05, .17), (x, .05, .27)], .013, 'metal', BRASS, 6) for x in (-.05, .05)]
@kind
def saddle():
    for z in (-.42, .42): bar((-.25, 0, z), (-.03, .80, z*.85), .06, 'grain', WOOD); bar((.25, 0, z), (.03, .80, z*.85), .06, 'grain', WOOD); bar((-.17, .30, z*.94), (.17, .30, z*.94), .04, 'grain', WOOD)
    with at(0, 0, 0): pipe([(0, .82, -.5), (0, .82, .5)], .09, 'grain', WOOD, 10)
    rings = []
    for z, y, w, h in ((-.34, 1.02, .20, .16), (-.30, 1.05, .23, .20), (-.20, .96, .25, .22), (0, .915, .20, .22), (.18, .93, .19, .22), (.28, .99, .15, .17)): rings.append((z, [(w*math.sin(a), y - h*(1 - math.cos(a))*1.15) for a in np.linspace(1.35, -1.35, 9)] + [(w*.9*math.sin(a), y - .03 - h*(1 - math.cos(a))*1.12) for a in np.linspace(-1.25, 1.25, 7)]))
    loft(rings, 'leather', O_, caps='+-'); pipe([(0, .98, .26), (0, 1.08, .30)], .022, 'leather', O_, 8); ball(0, 1.10, .305, .045, .022, .045, 'leather', O_, 10, 5)
    for s in (-1, 1): 
        with twice(): loft([(-.14, [(s*.21, .86), (s*.27, .58), (s*.265, .58), (s*.205, .86)] if s > 0 else [(s*.205, .86), (s*.265, .58), (s*.27, .58), (s*.21, .86)]), (.10, [(s*.21, .86), (s*.27, .58), (s*.265, .58), (s*.205, .86)] if s > 0 else [(s*.205, .86), (s*.265, .58), (s*.27, .58), (s*.21, .86)])], 'leather', shade(O_, .9))
        pipe([(s*.27, .60, -.02), (s*.275, .42, -.02)], .012, 'leather', shade(O_, .7), 5); pipe([(s*.275 + .0, .42, -.02), (s*.275, .30, -.09), (s*.275, .30, .05), (s*.275, .42, -.02)], .010, 'metal', STEEL, 5)
@kind
def wanted(): c = CELLS['wanted']; pict('wanted', -.25, .25, 0, .68, .012, 0); bx(0, 0, .004, .5, .68, .014, 'plain', (.70, .60, .42), faces='+x-x+y-y'); [knob(x, y, .012, .012, .008, 'metal', DARK, 6) for x, y in ((-.22, .65), (.22, .65))]
