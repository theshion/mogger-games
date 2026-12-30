"""One thing after the other: make('sofa') draws it into the lists of draw.py, in the middle and on the floor."""
from shape import *
from hands import right_hand, left_hand
import props1, props2
KIT = {**props1.KIT, **props2.KIT}; CAT = json.load(open(OUT + 'props.json')); TINT, CAT = CAT['TINTS'], CAT['KINDS']; BYK = {c['k']: c for c in CAT}; GREEN = {'plant', 'palm', 'fern', 'bigleaf', 'planter'}
def xlamp(): # held in the left hand: a long torch, its beam goes forward
    with at(0, 0, -.115, lie='z'):
        turn([(.0165, 0), (.0185, .006), (.0185, .150), (.0205, .154), (.0205, .166), (.0185, .170), (.0185, .186), (.0300, .214), (.0325, .222), (.0325, .246), (.0300, .249)], 'metal', (.115, .118, .125), 20, cap=False); disc(0, .242, 0, .030, 'plain', (1., .96, .86), 18, g=254); lathe(0, 0, [(.0300, .249), (.0290, .242)], 'metal', STEEL, 20)
        for y in (.03, .055, .08, .105, .13): lathe(0, 0, [(.0186, y), (.0196, y + .002), (.0196, y + .010), (.0186, y + .012)], 'metal', (.16, .162, .17), 16)
    bx(0, .0185, .058, .010, .005, .022, 'plain', (.80, .20, .14), .002)
def xgun(): # held in the right hand, its grip at the middle: the air gun of the effects people. It looks forward. Glow 1 to 7 marks what turns with the drum: 1 the drum, 2 to 7 the six cartridges, body.js reads it
    G, G2, IR, WORN, AC, y0, yd = (.165, .17, .185), (.25, .255, .27), (.105, .108, .118), (.42, .425, .44), (.86, .43, .09), .082, .050
    # grip, trigger, guard
    with at(0, -.022, -.012, tilt=.24): bx(0, -.062, 0, .033, .112, .046, 'leather', (.115, .10, .092), .012, 2, under=True); bx(0, -.068, 0, .036, .010, .050, 'metal', WORN, .003, under=True); bx(.0168, -.036, 0, .002, .060, .030, 'plain', (.075, .07, .068), faces='+x'); bx(-.0168, -.036, 0, .002, .060, .030, 'plain', (.075, .07, .068), faces='-x')
    pipe(bend((0, .014, .030), (0, .006, .038), (0, -.016, .034), 6), .0042, 'metal', STEEL, 6); pipe([(0, .012, .064), (0, -.012, .066), (0, -.030, .056), (0, -.034, .034), (0, -.028, .012)], .0044, 'metal', G, 6)
    # the frame: a slim block behind the drum, a bar above it, a foot in front of it
    bx(0, .012, -.028, .036, .092, .052, 'metal', G, .009, 2, under=True); bx(0, .098, .066, .026, .016, .220, 'metal', G, .004, under=True); bx(0, .010, .140, .030, .090, .026, 'metal', G, .006, under=True); bx(0, .006, .062, .022, .010, .150, 'metal', G, .003, under=True)
    for i in range(7): bx(0, .114, .012 + i*.020, .022, .005, .011, 'metal', IR, .0015)
    bx(.0185, .034, -.028, .003, .034, .034, 'metal', WORN, .001, faces='+x+y-y+z-z'); bx(-.0185, .034, -.028, .003, .034, .034, 'metal', WORN, .001, faces='-x+y-y+z-z')
    # the drum with six cartridges, their brass looks back at whoever holds it
    with at(0, yd, .010, lie='z'):
        turn([(.0525, 0), (.0555, .004), (.0555, .052), (.0555, .092), (.0520, .098)], 'metal', G2, 24, g=1); lid(0, 0, 0, .0525, 'metal', IR, 24, g=1)
        for i in range(6):
            a = PI/6 + i*PI/3; x, z = .0345*math.cos(a), .0345*math.sin(a); k = i + 2
            with at(x, 0, z): lathe(0, 0, [(.0125, -.0050), (.0150, -.0045), (.0150, -.0010), (.0132, 0)], 'metal', BRASS, 14, 6., g=k); lid(0, -.0050, 0, .0125, 'metal', (.90, .70, .34), 14, g=k); lid(0, -.0055, 0, .0048, 'metal', (.56, .36, .18), 8, g=k); disc(0, .0985, 0, .0128, 'plain', (.03, .03, .034), 12, g=1); disc(0, .0990, 0, .0100, 'metal', (.88, .66, .30), 12, g=k)
            b = i*PI/3; x, z = .0555*math.cos(b), .0555*math.sin(b)
            with at(x*.985, .036, z*.985, a=PI/2 - b): bx(0, 0, 0, .011, .050, .003, 'metal', IR, .001, g=1)
    # the barrel: a wide tube, a worn ring around it and a mouth with slots
    with at(0, y0, .150, lie='z'):
        turn([(.0330, 0), (.0330, .008), (.0285, .012), (.0285, .112), (.0310, .116), (.0310, .124)], 'metal', G, 22, cap=False)
        turn([(.0310, .124), (.0395, .130), (.0395, .176), (.0365, .182)], 'metal', G2, 22, cap=False); lathe(0, 0, [(.0365, .182), (.0270, .180)], 'metal', WORN, 22); lathe(0, 0, [(.0270, .180), (.0250, .090)], 'metal', (.06, .06, .066), 22); disc(0, .090, 0, .0252, 'plain', (.012, .012, .014), 18)
        for r, y, h, t in ((.0292, .034, .020, AC), (.0292, .060, .007, AC)): lathe(0, 0, [(r - .0006, y), (r + .0008, y + .001), (r + .0008, y + h - .001), (r - .0006, y + h)], 'worn', t, 22)
        for i in range(8):
            b = (i + .5)*PI/4; x, z = .0396*math.cos(b), .0396*math.sin(b)
            with at(x, .139, z, a=PI/2 - b): bx(0, 0, 0, .012, .029, .002, 'plain', (.02, .02, .023), faces='+z')
    # the bottle of air below it, a pipe back to the frame
    with at(0, .030, .148, lie='z'): turn([(.0060, 0), (.0165, .008), (.0195, .016), (.0195, .098), (.0165, .106), (.0085, .110), (.0085, .118)], 'worn', AC, 18); lathe(0, 0, [(.0199, .024), (.0204, .025), (.0204, .031), (.0199, .032)], 'metal', STEEL, 18); lathe(0, 0, [(.0199, .080), (.0204, .081), (.0204, .087), (.0199, .088)], 'metal', STEEL, 18)
    pipe(bend((.012, .030, .262), (.034, .030, .286), (.034, .062, .250), 7) + [(.034, .070, .190)] + bend((.034, .074, .160), (.034, .092, .140), (.020, .106, .118), 6), .0036, 'metal', (.80, .47, .28), 7)
    # the gauge on top looks at the player, its needle stands high
    with at(.004, .1235, -.034): cy(0, -.010, .010, .007, .014, 'metal', G, 10, 0)
    with at(.004, .1425, -.030, a=PI, tilt=0.):
        with at(0, 0, 0, tilt=-.30):
            knob(0, 0, -.006, .0190, .012, 'metal', BRASS, 20)
            with at(0, 0, .0063, lie='z'): lathe(0, 0, [(.0190, 0), (.0190, .0022), (.0168, .0022), (.0160, .0004)], 'metal', BRASS, 20); disc(0, .0004, 0, .0162, 'plain', (.98, .93, .80), 20, g=96)
            for i in range(9): a = PI*(1.25 - i*1.5/8); bar((.0118*math.cos(a), .0118*math.sin(a), .0070), (.0150*math.cos(a), .0150*math.sin(a), .0070), .0011, 'plain', (.10, .10, .11) if i < 6 else (.78, .10, .06))
            bar((0, 0, .0076), (.0105, .0082, .0076), .0017, 'plain', (.82, .11, .05)); knob(0, 0, .0068, .0028, .0022, 'metal', STEEL, 8)
    bx(0, .114, .160, .005, .017, .012, 'metal', IR, .001); bx(0, .1285, .1545, .0034, .0034, .001, 'plain', (1., .55, .12), faces='-z', g=220)
def xown(): xgun(); right_hand() # the same two as the own eyes see them: with a hand and a sleeve
def xownl(): xlamp(); left_hand()
EXTRA = ['xlamp', 'xgun', 'xown', 'xownl']; KIT.update(xlamp=xlamp, xgun=xgun, xown=xown, xownl=xownl); BYK.update({k: dict(k=k, wall=True, held=True) for k in EXTRA}) # nobody can turn into these
def clear():
    for a in (P, UV, ST, CH, TI, LA, GL, IX, CHART, PROXY, SZ, FAR, CS, LEAF): a.clear()
    NOW[:] = [None, 0, 99., 0]
def bounds(): p = np.array(P); return p.min(0), p.max(0)
def make(k):
    clear(); KIT[k](); lo, hi = bounds()
    if BYK[k].get('held'): return
    wall = BYK[k]['wall']; dx = 0 if k in GREEN else -(lo[0] + hi[0])/2; dz = -lo[2] if wall else 0 if k in GREEN else -(lo[2] + hi[2])/2; dy = -lo[1]
    if abs(dx) + abs(dz) + abs(dy) > .004: P[:] = [(x + dx, y + dy, z + dz) for x, y, z in P]
