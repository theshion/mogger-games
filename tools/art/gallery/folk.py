"""The people of the museum: eight kinds of visitors and two of security. OUT=folder python folk.py [number ...]  -> folk-<n>.npz (fine and plain shape, with bones), folk.json
All of them hang on the same sixteen bones. They stand with their arms a little away from the body, the left arm is at x > 0."""
import json, math, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import numpy as np
from clay import *
OUT = os.environ.get('OUT', H + '/../out/gallery') + '/'
BONES = ['hips', 'spine', 'head', 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'brow']
A = math.radians(55); SH, UP, FO = V(.258, 1.040, 0.), .245, .215 # the shoulder, how long the two halves of the arm are
D = V(math.sin(A), -math.cos(A), 0); EL = SH + D*UP; WR = EL + D*FO; HIP, KNEE, ANK = V(.142, .565, 0), V(.152, .335, .008), V(.158, .105, -.012)
JOINTS = dict(hips=(0, .60, 0), spine=(0, .70, 0), head=(0, 1.19, 0), armL=SH, foreL=EL, handL=WR, thighL=HIP, shinL=KNEE, footL=ANK, brow=(0, 1.5, .2))
EYE = V(.097, 1.410, .168); ER = V(.075, .083, .062)
# slots of colour
SKIN, HAIR, TOP, LOW, SHOE, SOLE, AC1, AC2, DARK, TRIM, SOCK, LENS, AC3, LIP, EYES, MOUTH = range(16)
st = lambda a, b, x: (lambda t: t*t*(3 - 2*t))(cl((x - a)/(b - a), 0, 1))
arm = lambda f: turned(f, A, SH, 'z') # drawn hanging straight down from the shoulder, then turned out
def down(y): return (SH[0], SH[1] - y, 0) # a point that far down the hanging arm
# ---------------------------------------------------------------- who moves what: two bones and how much of the second
def wide_(p): return np.where(p[:, 0] >= 0, 0, 1) # 0: left, 1: right
def w_one(b): return lambda p: (np.full(len(p), b), np.full(len(p), b), np.zeros(len(p)))
def w_side(b): return lambda p: (b + wide_(p), b + wide_(p), np.zeros(len(p)))
def along(p): q = np.c_[np.abs(p[:, 0]), p[:, 1:]] - SH; s = q @ D; return s, np.linalg.norm(q - s[:, None]*D, axis=1)
def pull(p): return .5*st(.19, .33, np.abs(p[:, 0]))*st(.70, .87, p[:, 1])*st(1.12, .98, p[:, 1]) # a raised arm pulls the shirt up from the waist on
def w_top(p, near=-.002, far=.055): # near, far: from which distance to the body on the arm pulls
    s, r = along(p); arm_ = (r < .19) & (np.abs(p[:, 0]) > .20) & (p[:, 1] > .60); side = pull(p); k = side + (1 - side)*st(-.05, .13, s)*st(near, far, BD(p))*arm_; low = st(.76, .58, p[:, 1]); f = st(UP - .055, UP + .055, s)*arm_*(BD(p) > .02); a = np.where(f > 0, 3 + wide_(p), 1); b = np.where(f > 0, 5 + wide_(p), np.where(k > 0, 3 + wide_(p), 0)); return a, b, np.where(f > 0, f, np.where(k > 0, k, low))
def w_arm(p): s, r = along(p); f = st(UP - .055, UP + .055, s); g = st(UP + FO - .02, UP + FO + .035, s); return np.where(g > 0, 5, 3) + wide_(p), np.where(g > 0, 7, 5) + wide_(p), np.where(g > 0, g, f)
def w_low(p): t = st(.60, .45, p[:, 1])*st(.0, .07, np.abs(p[:, 0])); k = st(.395, .275, p[:, 1]); return np.where(k > 0, 9 + wide_(p), 0), np.where(k > 0, 11, 9) + wide_(p), np.where(k > 0, k, t)
def w_skirt(p): return np.zeros(len(p), int), 9 + wide_(p), .62*st(.58, .30, p[:, 1])*st(-.02, .16, np.abs(p[:, 0]))
def w_head(p): return np.full(len(p), 2), np.full(len(p), 1), st(1.235, 1.16, p[:, 1])
def w_bib(p): return np.full(len(p), 1), np.zeros(len(p), int), st(.76, .58, p[:, 1])
def w_vest(p): k = pull(p); return np.full(len(p), 1), np.where(k > 0, 3 + wide_(p), 0), np.where(k > 0, k, st(.76, .58, p[:, 1]))
# ---------------------------------------------------------------- the body
def body(k=1., b=1., s=1.): # k: how broad, b: how much belly, s: how broad above
    q = [(.20, .43), (.295*k, .50), (.336*k*b**.5, .58), (.356*k*b, .68), (.360*k*b, .78), (.342*k*b**.7, .88), (.308*s, .98), (.270*s, 1.06), (.234*s, 1.13), (.208, 1.19), (.17, 1.25)]; return spun(q, kz=.86, bulge=.03*b)
BD = body(1.02, 1.03, 1.02)
def head(jaw=1., top=1., long=1.): return melt(.075, ell((0, 1.292, .008), (.252*jaw, .162, .220*jaw)), ell((0, 1.455, 0), (.208*top, .205*long, .205*top)), cone((0, 1.10, 0), (0, 1.26, 0), .185, .20))
def ears(x=.236, y=1.372): return twin(ell((x, y, -.012), (.030, .054, .040)))
def nose(r=.031, z=.232, y=1.330): return ell((0, y, z), (r, r*.86, r*.92))
def sleeve(l, r0=.108, r1=.094, cuff=0.): # l: how long. cuff: thicker at its end
    f = melt(.03, cone(down(-.01), down(min(l, UP)), r0, (r0 + r1)/2), cone(down(min(l, UP)), down(l), (r0 + r1)/2, r1)); f = meet(.012, f, half((0, -1, 0), -(SH[1] - l))); return twin(arm(both(f, meet(.01, cone(down(l - .035), down(l), r1 + cuff, r1 + cuff), half((0, -1, 0), -(SH[1] - l)), half((0, 1, 0), SH[1] - l + .042))) if cuff else f))
def hand(): # three fingers and a thumb, a little bent
    w = SH[1] - UP - FO; x = SH[0]; f = [ell((x, w - .050, .002), (.036, .058, .056))]; f += [rod([(x + .002, w - .080, z), (x - .003, w - .124, z*1.10), (x - .021, w - .155, z*1.12)], [.0225, .0220, .0195]) for z in (-.040, .001, .042)]; f.append(rod([(x - .008, w - .035, .040), (x - .012, w - .070, .070), (x - .018, w - .098, .076)], [.024, .0215, .019])); return twin(arm(melt(.0085, *f)))
def forearm(r0=.078, r1=.052): return twin(arm(rod([down(.165), down(UP), down(UP + FO + .02)], [r0*.82, r0*.94, r1])))
def legs(r=(.160, .128, .110), end=.085, hips=.332, k=1., low=.0): # trousers. low: how deep the crotch hangs
    q = [(.12, .39 - low), (hips*.82, .44), (hips*.98, .505), (hips*.93, .57), (hips*.78, .64), (hips*.4, .70)]; f = melt(.055, spun(q, kz=.86, bulge=.015), twin(rod([HIP - (.0, .02, 0), KNEE, ANK], [r[0]*k, r[1]*k, r[2]*k]))); return meet(.012, f, half((0, -1, 0), -end))
def shoe(long=1., high=1., r=1.): return meet(.012, twin(melt(.05, ell((.160, .058, .050), (.084*r, .066*high, .150*long)), ell((.160, .10, -.030), (.074*r, .070*high, .078)))), half((0, -1, 0), -.018))
def sole(long=1., r=1.): return twin(box((.160, .019, .048), (.083*r, .019, .146*long), .019))
def neck(r=.226, y=1.166, t=.027, z=.93, tilt=.10): return turned(tor((0, y, .006), r, t, 1, (1, 1, z)), tilt, (0, y, 0), 'x')
def flap(): return twin(turned(turned(box((.075, 1.118, .232), (.052, .030, .008), .008), -.45, (.075, 1.118, .232), 'z'), -.40, (.075, 1.118, .232), 'x')) # the points of a collar
def rim_(q, t): # a thin round thing: turned from a line of (radius, height)
    def f(p): a = np.c_[np.hypot(p[:, 0], p[:, 2]/.98), p[:, 1], np.zeros(len(p))]; return rod([(x, y, 0) for x, y in q], t)(a)
    return f
def front(z=.30): return half((0, 0, -1), -z)
HD = head()
def skin(f, a, b): return meet(.008, f, half((0, 1, 0), b), half((0, -1, 0), -a)) # a piece of something between two heights
# ---------------------------------------------------------------- hair, hats, faces
def cap_(f, r=.022, line=1.50, back=1.30, side=1.40): # short hair: a skin over the head above a line that runs down at the back
    def g(p): z = p[:, 2]; y0 = np.where(z > 0, side + (line - side)*st(.02, .16, z), side + (back - side)*st(.0, .15, -z)); return -smin(-(f(p) - r), p[:, 1] - y0, .02)
    return g
def brows(w=.050, t=.0125, y=1.503, slope=.0, z=.196, x=.098): return twin(rod([(x - w, y + slope*.6, z + .012), (x, y + .013, z + .006), (x + w, y - slope, z - .030)], [t, t*1.15, t*.8]))
def tash(w=.085, t=.026, y=1.302): return twin(rod([(.004, y + .004, .243), (w*.55, y - .004, .232), (w, y - .020, .200)], [t, t*.95, t*.35]))
R = {} # what everybody is made of: [slot, shape, box, triangles fine, plain, bones, how fine to look]
BX = dict(top=((-.62, .5, -.42), (.62, 1.28, .44)), long=((-.80, .5, -.42), (.80, 1.28, .44)), low=((-.42, .02, -.38), (.42, .80, .42)), head=((-.30, 1.08, -.27), (.30, 1.70, .30)), hand=((-.92, .52, -.12), (.92, 1.06, .14)), shoe=((-.28, -.01, -.14), (.28, .2, .24)), hair=((-.40, 1.02, -.44), (.40, 1.92, .40)), face=((-.24, 1.18, .05), (.24, 1.62, .34)), all=((-.62, .0, -.5), (.62, 1.95, .6)))
def folk(n, *parts): R[n] = parts
def base(skin_=None, hands=True, short=True, shoes=(1., 1., 1.), nose_=None, nf=560): # head, hands and shoes
    o = [[SKIN, melt(.012, melt(.022, skin_ or HD, ears()), nose_ or nose()), 'head', nf, 170, w_head, .010]]; o.append([SKIN, both(melt(.02, forearm(), hand())) if short else hand(), 'hand', 620 if short else 520, 110 if short else 64, w_arm, .0075]); o += [[SHOE, shoe(*shoes), 'shoe', 190, 56, w_side(13), .009], [SOLE, sole(shoes[0], shoes[2]), 'shoe', 100, 28, w_side(13), .009]]; return o
def mouth_(): return [] # drawn by the phone
# 0 the one with the headphones: hoodie, joggers
def milo():
    t = melt(.055, body(1.02, 1.02, 1.03), sleeve(.435, .116, .080)); t = meet(.018, t, half((0, 1, .10), 1.205), half((0, -1, 0), -.535)); hem = skin(grow(body(1.02, 1.02, 1.03), .010), .520, .585); hood = both(melt(.03, turned(tor((0, 1.175, -.045), .205, .052, 1, (1, 1, .92)), -.16, (0, 1.175, 0), 'x'), ell((0, 1.10, -.235), (.150, .135, .075)))); pocket = meet(.012, grow(body(1.02, 1.02, 1.03), .016), box((0, .70, .33), (.165, .080, .14), .02)); cuffs = twin(arm(meet(.008, cone(down(.40), down(.46), .078, .072), half((0, -1, 0), -(SH[1] - .455)), half((0, 1, 0), SH[1] - .405))))
    curls = melt(.03, *[ball((math.sin(a)*r*.96, y, math.cos(a)*r*.96 - .02), q) for a, r, y, q in [(i*PI/4.5 + .35, .165, 1.545 + .020*math.sin(i*2.3), .068) for i in range(9)] + [(i*PI/3 + .2, .095, 1.632 + .012*math.cos(i*3), .066) for i in range(6)] + [(0, 0, 1.668, .062)] + [(PI + (i - 1.5)*.42, .195, 1.44, .050) for i in range(4)]]); hp = turned(tor((0, 1.415, -.005), .262, .0165, 2, (1, .98, 1)), 0); hp = meet(.01, hp, half((0, -1, 0), -1.40)); cups = twin(cyl((.262, 1.375, -.005), .062, .024, .018, 0)); pads = twin(cyl((.238, 1.375, -.005), .056, .018, .014, 0)); strings = twin(rod([(.052, 1.150, .212), (.058, 1.10, .262), (.055, 1.02, .300)], .0085))
    return base(short=False) + [[TOP, t, 'long', 700, 190, w_top, .011], [TRIM, both(hem), 'top', 150, 48, w_top, .011], [TOP, hood, 'top', 240, 64, w_one(1), .011], [TRIM, pocket, 'top', 90, 20, w_bib, .010], [TRIM, cuffs, 'long', 130, 32, w_arm, .010], [LOW, legs((.158, .134, .110), .10), 'low', 420, 130, w_low, .011], [HAIR, curls, 'hair', 420, 90, w_one(2), .010], [HAIR, brows(), 'face', 90, 24, w_one(15), .007], [AC1, both(hp, cups), 'hair', 240, 60, w_one(2), .007], [DARK, pads, 'hair', 90, 20, w_one(2), .008], [SOLE, strings, 'top', 70, 0, w_one(1), .006]]
# 1 the one with the bun and the round glasses: jumper, long skirt
def greta():
    t = melt(.055, body(.95, .93, .95), sleeve(.425, .108, .082, .006)); t = meet(.015, t, half((0, 1, .06), 1.215), half((0, -1, 0), -.60)); col = neck(.205, 1.195, .034, .93, .06); sk = spun([(.05, .20), (.318, .215), (.330, .25), (.318, .36), (.305, .48), (.306, .58), (.290, .66), (.24, .74)], kz=.88, bulge=.02); sk0 = sk; sk = lambda p: sk0(p) - .012*np.cos(np.arctan2(p[:, 0], p[:, 2])*13)*st(.62, .26, p[:, 1]); leg = twin(rod([KNEE, ANK], [.085, .070]))
    h = melt(.03, cap_(grow(HD, .004), .024, 1.555, 1.27, 1.40), twin(ell((.165, 1.545, .088), (.092, .060, .092)))); bun = wavy(ball((0, 1.755, -.045), .098), .006, 60); tie_ = tor((0, 1.672, -.040), .066, .020); gl = twin(tor((.097, 1.404, .248), .087, .0085, 2, (1, .97, 1))); br = both(rod([(-.014, 1.414, .252), (.014, 1.414, .252)], .0075), twin(rod([(.182, 1.414, .238), (.236, 1.402, .10), (.242, 1.387, .0)], .0068))); beads = lambda p: tor((0, 1.118, .055), .205, .016, 1, (1, 1, .95))(p @ np.array([[1, 0, 0], [0, math.cos(.5), -math.sin(.5)], [0, math.sin(.5), math.cos(.5)]]) - V(0, 0, 0)) if False else ball((0, 5, 0), .01)(p)
    lobes = twin(ball((.246, 1.312, -.004), .020)); return base(short=False, shoes=(.93, .92, .90)) + [[TOP, t, 'long', 640, 180, w_top, .011], [TRIM, col, 'top', 150, 44, w_one(1), .010], [LOW, sk, ((-.40, .16, -.36), (.40, .78, .40)), 420, 120, w_skirt, .012], [SOCK, leg, 'low', 110, 36, w_side(11), .010], [HAIR, h, 'hair', 380, 100, w_one(2), .011], [HAIR, bun, 'hair', 170, 40, w_one(2), .010], [AC1, both(tie_, lobes), 'hair', 130, 24, w_one(2), .008], [HAIR, brows(.040, .0095, 1.508), 'face', 80, 20, w_one(15), .006], [DARK, both(gl, br), ((-.26, 1.28, -.03), (.26, 1.52, .28)), 330, 110, w_one(2), .0055]]
# 2 the old one with the beret and the moustache: jacket with patches, check shirt
def otto():
    B = body(1., 1.06, .97); t = melt(.055, B, sleeve(.42, .112, .086, .004)); t = meet(.015, t, half((0, 1, .10), 1.195), half((0, -1, 0), -.50)); vee = lambda p: np.maximum(np.abs(p[:, 0]) - (.022 + .135*st(.72, 1.18, p[:, 1])), -p[:, 2] + .02); jacket = cut(.012, grow(t, .008), lambda p: np.maximum(vee(p), -(p[:, 1] - .60))); shirt = meet(.01, grow(B, -.002), lambda p: vee(p) - .05, half((0, 1, 0), 1.20), half((0, -1, 0), -.54)); lap = twin(turned(meet(.01, grow(B, .020), box((.118, 1.03, .30), (.034, .125, .20), .012)), -.24, (.118, 1.03, .3), 'z')); but = both(*[ball((.0, y, z), .017) for y, z in ((.71, .345), (.62, .335))]); el = twin(arm(ell((SH[0] + .004, SH[1] - UP, -.072), (.050, .062, .036))))
    bh = head(1.03, .97, .96); hair = meet(.012, cap_(grow(bh, .002), .026, 1.60, 1.24, 1.36), half((0, 0, 1), .06)); ber = both(melt(.05, turned(ell((-.030, 1.625, -.018), (.262, .070, .250)), .14, (0, 1.62, 0), 'z')), rod([(-.045, 1.68, -.02), (-.040, 1.735, -.022)], .013)); band = turned(tor((0, 1.568, -.002), .196, .022), .06, (0, 1.57, 0), 'z'); return base(bh, short=False, nose_=nose(.043, .238, 1.338), shoes=(1., .95, 1.)) + [[TOP, jacket, 'long', 760, 200, w_top, .010], [TRIM, shirt, 'top', 170, 44, w_bib, .010], [TOP, lap, 'top', 150, 30, w_bib, .009], [DARK, but, 'top', 60, 0, w_bib, .007], [AC1, el, 'long', 90, 0, w_arm, .009], [TRIM, neck(.212, 1.176, .024), 'top', 130, 36, w_one(1), .010], [LOW, legs((.156, .126, .108), .08), 'low', 400, 130, w_low, .011], [HAIR, hair, 'hair', 230, 60, w_one(2), .011], [HAIR, melt(.02, tash(.105, .034, 1.296)), 'face', 200, 56, w_one(2), .008], [HAIR, brows(.056, .0185, 1.506, .004), 'face', 110, 28, w_one(15), .007], [AC2, melt(.02, ber, band), 'hair', 330, 90, w_one(2), .010]]
# 3 the one with two buns and dungarees
def pia():
    B = body(1.0, 1.03, .98); t = melt(.05, B, sleeve(.185, .112, .104, .006)); t = meet(.014, t, half((0, 1, .10), 1.195), half((0, -1, 0), -.52)); L_ = legs((.162, .138, .126), .115, .345); up_ = meet(.012, grow(B, .012), half((0, 1, 0), .735), half((0, -1, 0), -.50)); bib = meet(.014, grow(B, .014), box((0, .84, .30), (.158, .155, .20), .03)); den = both(L_, up_); turnup = twin(meet(.008, cone((.156, .09, -.012), (.156, .165, -.010), .138, .136), half((0, -1, 0), -.108), half((0, 1, 0), .160))); pk = meet(.010, grow(B, .024), box((0, .875, .32), (.072, .056, .20), .018)); strap = twin(lambda p: np.maximum(np.abs(B(p) - .014) - .010, np.maximum(np.abs(p[:, 0] - (.125 + .02*st(.95, 1.1, p[:, 1]))) - .030, np.maximum(.95 - p[:, 1], p[:, 1] - 1.21)))); butt = twin(cyl((.128, .955, .318), .023, .010, .007, 2))
    h = melt(.028, cap_(grow(HD, .004), .024, 1.548, 1.28, 1.40), twin(ell((.150, 1.548, .110), (.100, .052, .070)))); buns = twin(wavy(ball((.170, 1.700, -.020), .088), .007, 55)); bands = twin(turned(tor((.150, 1.640, -.018), .058, .018), -.35, (.150, 1.640, 0), 'z')); lash = ball((0, 9, 0), .01); return base(shoes=(.98, 1., 1.)) + [[TOP, t, 'top', 560, 170, w_top, .011], [LOW, den, 'low', 480, 140, w_low, .011], [LOW, bib, 'top', 130, 30, w_bib, .010], [LOW, strap, ((-.24, .92, -.32), (.24, 1.22, .36)), 150, 28, w_one(1), .009], [TRIM, pk, 'top', 60, 14, w_bib, .009], [TRIM, turnup, 'low', 150, 36, w_side(11), .010], [AC2, butt, 'top', 64, 0, w_bib, .006], [HAIR, h, 'hair', 380, 100, w_one(2), .011], [HAIR, buns, 'hair', 260, 60, w_one(2), .010], [AC1, bands, 'hair', 130, 28, w_one(2), .008], [HAIR, brows(.040, .010, 1.510), 'face', 80, 20, w_one(15), .006]]
# 4 the critic: bald, black polo neck, a long scarf
def hugo():
    B = body(.97, 1., .97); t = melt(.055, B, sleeve(.43, .108, .080, .004)); t = meet(.014, t, half((0, 1, .02), 1.235), half((0, -1, 0), -.545)); roll = neck(.206, 1.205, .036, .93, .04); sc = both(melt(.03, turned(tor((0, 1.150, .012), .236, .050, 1, (1, 1, .92)), .12, (0, 1.15, 0), 'x'), wavy(ell((.098, 1.110, .235), (.062, .058, .050)), .004, 60)), wavy(rod([(.106, 1.09, .262), (.120, .96, .316), (.128, .80, .345)], [.040, .046, .052]), .006, 45)); fr = both(*[rod([(.128 + dx, .785, .347), (.130 + dx*1.35, .735, .345)], .0085) for dx in (-.036, -.012, .012, .036)]); hh = head(.98, 1.0, 1.05); goat = melt(.02, ell((0, 1.172, .196), (.040, .050, .040)), ell((0, 1.205, .216), (.030, .022, .022))); return base(hh, short=False, nose_=ell((0, 1.342, .236), (.027, .040, .034)), nf=600) + [[TOP, t, 'long', 660, 190, w_top, .011], [TOP, roll, 'top', 150, 44, w_one(1), .010], [AC1, sc, 'top', 420, 90, w_bib, .010], [AC1, fr, 'top', 80, 0, w_bib, .006], [LOW, legs((.150, .118, .098), .08), 'low', 400, 120, w_low, .011], [HAIR, goat, 'face', 110, 28, w_one(2), .008], [HAIR, tash(.062, .0125, 1.300), 'face', 90, 20, w_one(2), .006], [HAIR, brows(.050, .012, 1.522, -.010), 'face', 90, 24, w_one(15), .006]]
# 5 the auntie: big curls, blouse with flowers, a handbag on her arm
def rosa():
    B = body(1.04, 1.03, .98); t = melt(.055, B, sleeve(.215, .122, .118, .006)); t = meet(.014, t, half((0, 1, .16), 1.185), half((0, -1, 0), -.49)); frill = lambda p: tor((0, .510, .012), .325, .030, 1, (1, 1, .88))(p) - .008*np.cos(np.arctan2(p[:, 0], p[:, 2])*12); curls = melt(.035, *[ball((math.sin(a)*r, y, math.cos(a)*r - .035), q) for a, r, y, q in [(i*2*PI/11 + .28, .205, 1.50 + .018*math.sin(i*2.1), .086) for i in range(11)] + [(i*2*PI/8, .135, 1.625 + .012*math.cos(i*3), .092) for i in range(8)] + [(0, 0, 1.70, .100)] + [(PI + (i - 3)*.40, .215, 1.375 + .010*math.sin(i*2), .082) for i in range(7)]]); curls = cut(.02, curls, ell((0, 1.36, .20), (.180, .175, .15))); X0, Y0 = SH[0] + .075, SH[1] - UP - .20; bag = arm(both(box((X0, Y0 - .165, .030), (.050, .088, .118), .035), box((X0, Y0 - .105, .030), (.056, .030, .122), .022))); hdl = arm(meet(.008, tor((X0 - .020, Y0 - .070, .030), .092, .013, 0, (1, 1.35, 1)), half((0, -1, 0), -(Y0 - .090)))); clasp = arm(ball((X0 + .060, Y0 - .123, .030), .017))
    pearls = both(*[ball((math.sin(a)*.222, 1.150 - .035*math.cos(a), math.cos(a)*.205 + .018), .0215) for a in np.linspace(-1.5, 1.5, 12)]); lobes = twin(ball((.246, 1.312, -.004), .023)); return base(shoes=(.92, .90, .92)) + [[TOP, t, 'top', 560, 170, w_top, .011], [TOP, frill, ((-.42, .45, -.38), (.42, .57, .40)), 380, 70, w_one(0), .010], [LOW, legs((.158, .130, .116), .09), 'low', 400, 120, w_low, .011], [HAIR, curls, 'hair', 620, 130, w_one(2), .011], [HAIR, brows(.044, .0085, 1.516), 'face', 80, 20, w_one(15), .006], [AC2, both(pearls, lobes), 'top2', 330, 60, w_one(1), .008], [AC1, bag, ((.45, .30, -.14), (1.05, .95, .20)), 170, 48, w_one(5), .009], [DARK, hdl, ((.45, .30, -.12), (1.05, 1.0, .18)), 110, 24, w_one(5), .007], [AC2, clasp, ((.45, .30, 0), (1.05, .95, .06)), 40, 0, w_one(5), .006]]
# 6 the tourist: bucket hat, a shirt full of leaves, shorts, socks in sandals, a belt bag
def bob():
    B = body(1.05, 1.08, 1.0); t = melt(.05, B, sleeve(.20, .122, .122, .004)); t = meet(.014, t, half((0, 1, .16), 1.185), half((0, -1, 0), -.515)); line = lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) - .006, -p[:, 2]), np.maximum(.50 - p[:, 1], p[:, 1] - 1.12)); t = cut(.012, t, lambda p: np.maximum(line(p), -(B(p) + .012))); but = both(*[cyl((.022, y, z), .012, .008, .005, 2) for y, z in ((1.02, .300), (.90, .334), (.78, .350), (.66, .345))]); sh = legs((.160, .148, .150), .325, .345); calf = twin(rod([(.152, .36, .006), (.156, .22, -.006), ANK], [.086, .084, .062])); sock = twin(both(meet(.008, cone((.156, .25, -.006), (.158, .06, -.012), .098, .080), half((0, 1, 0), .225)), tor((.156, .220, -.006), .094, .012))); belt = skin(grow(B, .012), .600, .640); pouch = melt(.02, box((.03, .615, .385), (.112, .058, .045), .035)); hat = melt(.02, rim_([(.02, 1.722), (.150, 1.716), (.205, 1.600), (.222, 1.545)], .016), rim_([(.222, 1.545), (.318, 1.488)], .013)); ribbon = rim_([(.224, 1.590), (.232, 1.556)], .010); hair = meet(.01, cap_(grow(HD, .002), .022, 1.52, 1.27, 1.38), half((0, 1, 0), 1.54), half((0, 0, 1), .05)); strap = twin(rod([(.095, .070, .150), (.160, .118, .080), (.225, .070, .070)], .020)); return base(shoes=(1., .92, 1.02), nose_=nose(.040, .236, 1.332)) + [[TOP, t, 'top', 560, 170, w_top, .010], [SOLE, but, 'top', 70, 0, w_bib, .006], [TOP, flap(), 'top', 60, 20, w_one(1), .009], [LOW, sh, 'low', 360, 110, w_low, .011], [SKIN, calf, 'low', 160, 44, w_side(11), .010], [SOCK, sock, 'low', 130, 36, w_side(11), .010], [AC1, both(pouch, belt), 'top', 260, 56, w_one(0), .010], [AC2, hat, 'hair', 330, 90, w_one(2), .009], [TRIM, ribbon, 'hair', 130, 28, w_one(2), .009], [HAIR, hair, 'hair', 150, 36, w_one(2), .010], [HAIR, brows(.050, .0135, 1.500), 'face', 80, 20, w_one(15), .006]]
# 7 the skater: beanie, a wide shirt over long sleeves, wide shorts
def kai():
    B = body(.98, .98, 1.02); t = melt(.045, grow(B, .012), sleeve(.215, .128, .134, .004)); t = meet(.014, t, half((0, 1, .10), 1.198), half((0, -1, 0), -.44)); t = lambda p, t=t: t(p) - .006*np.sin(np.arctan2(p[:, 0], p[:, 2])*7)*st(.62, .46, p[:, 1])*st(.45, .36, np.abs(p[:, 0])); under = meet(.01, sleeve(.435, .092, .074, .004), twin(arm(half((0, 1, 0), SH[1] - .11)))); sh = legs((.164, .152, .158), .265, .340, low=.012); calf = twin(rod([(.152, .33, .006), (.156, .22, -.006), ANK], [.076, .078, .058])); sock = twin(both(meet(.008, cone((.156, .22, -.006), (.158, .06, -.012), .092, .077), half((0, 1, 0), .190)), tor((.156, .186, -.006), .088, .011))); be = both(melt(.03, meet(.02, grow(HD, .034), half((0, -1, -.10), -1.525)), ell((0, 1.645, -.040), (.150, .105, .150))), turned(tor((0, 1.545, -.004), .208, .036, 1, (1, 1.15, 1)), -.07, (0, 1.545, 0), 'x')); be0 = be; be = lambda p: be0(p) - .0035*np.cos(np.arctan2(p[:, 0], p[:, 2])*34); fringe = both(*[rod([(x, 1.545, .185 - abs(x)*.5), (x*1.12 + .012, 1.490, .212 - abs(x)*.55), (x*1.2 + .030, 1.455, .205 - abs(x)*.6)], [.036, .032, .012]) for x in (-.145, -.085, -.025)], twin(rod([(.205, 1.50, .06), (.232, 1.41, .075), (.225, 1.33, .070)], [.036, .034, .014])), rod([(-.12, 1.42, -.17), (0, 1.38, -.215), (.12, 1.42, -.17)], .060)); chain = both(*[ball((math.sin(a)*.215, 1.148 - .060*math.cos(a), math.cos(a)*.205 + .030), .0125) for a in np.linspace(-1.35, 1.35, 19)]); return base(shoes=(1.08, 1.05, 1.10), short=False) + [[TOP, t, ((-.62, .40, -.42), (.62, 1.28, .44)), 600, 180, w_top, .011], [TRIM, under, 'long', 260, 70, w_arm, .010], [LOW, sh, 'low', 360, 110, w_low, .011], [SKIN, calf, 'low', 130, 36, w_side(11), .010], [SOCK, sock, 'low', 130, 36, w_side(11), .010], [AC1, be, 'hair', 420, 100, w_one(2), .010], [HAIR, fringe, 'hair', 330, 70, w_one(2), .009], [AC2, chain, 'top2', 240, 0, w_one(1), .006], [HAIR, brows(.044, .011, 1.505, .0), 'face', 80, 20, w_one(15), .006]]
# 8 and 9 security: navy, a cap, a vest one can see from far away
def guard(k):
    B = body(1.05, 1.05, 1.03) if k == 0 else body(1., .98, .98); under = lambda p: np.minimum.reduce([p[:, 1] - .60, 1.17 - p[:, 1], np.where(p[:, 2] > 0, np.abs(p[:, 0]) - (.014 + .085*st(.80, 1.16, p[:, 1])), 1.), np.where(along(p)[0] > -.10, along(p)[1] - .118, 1.)]); t = melt(.055, lambda p: B(p) + .016 + .045*st(.012, .070, under(p)), sleeve(.43, .118, .090, .005) if k == 0 else sleeve(.20, .118, .112, .006)); t = meet(.014, t, half((0, 1, .10), 1.195), half((0, -1, 0), -.545)); belt = skin(grow(B, .010), .548, .592); bk = box((0, .570, .352), (.040, .026, .014), .008); G_ = grow(B, .023); open_ = lambda p: np.maximum(np.abs(p[:, 0]) - (.014 + .085*st(.80, 1.16, p[:, 1])), -p[:, 2]); hole = twin(arm(cone(down(-.10), down(.25), .118, .118))); vest = cut(.014, meet(.012, G_, half((0, 1, 0), 1.170), half((0, -1, 0), -.600)), open_, hole, lambda p: tor((0, 1.18, .02), .0, .185)(p))
    crown = melt(.03, meet(.02, grow(HD, .030), half((0, -1, 0), -1.545)), ell((0, 1.625, -.012), (.212, .105, .212))); peak = meet(.010, turned(ell((0, 1.548, .150), (.180, .020, .205)), -.16, (0, 1.548, .15), 'x'), half((0, 0, -1), -.10)); bandc = tor((0, 1.556, -.002), .212, .022, 1, (1, 1.1, 1)); badge = melt(.01, ell((0, 1.628, .196), (.036, .042, .020))); radio = both(box((-.200, 1.045, .238), (.028, .044, .020), .010), rod([(-.215, 1.08, .238), (-.218, 1.150, .228)], .0062)); tieg = both(ell((0, 1.105, .262), (.026, .024, .018)), rod([(0, 1.085, .272), (0, .98, .318), (0, .87, .345)], [.017, .028, .034]))
    p = base(short=(k == 1), shoes=(1.04, 1.02, 1.04), nose_=nose(.040, .238, 1.334) if k == 0 else None) + [[TOP, t, 'long', 660, 190, lambda p: w_top(p, .030, .085), .011], [TRIM, both(neck(.214, 1.176, .024), flap()), 'top', 200, 50, w_one(1), .010], [AC1, vest, 'top', 560, 150, w_vest, .009], [LOW, legs((.164, .136, .116), .08, .340), 'low', 420, 130, w_low, .011], [DARK, both(belt, radio), 'top', 260, 60, w_bib, .009], [AC2, both(bk, badge), 'all2', 90, 24, None, .008], [TOP, both(melt(.012, crown, peak)), 'hair', 380, 110, w_one(2), .010], [AC3, bandc, 'hair', 130, 30, w_one(2), .009]]
    if k == 0: p += [[DARK, tieg, 'top', 110, 28, w_bib, .009], [HAIR, meet(.01, cap_(grow(HD, .002), .020, 1.54, 1.27, 1.36), half((0, 1, 0), 1.56), half((0, 0, 1), .07)), 'hair', 170, 40, w_one(2), .010], [HAIR, tash(.098, .032, 1.300), 'face', 170, 50, w_one(2), .008], [HAIR, brows(.056, .018, 1.498, -.012), 'face', 110, 28, w_one(15), .007]]
    else: p += [[HAIR, both(meet(.01, cap_(grow(HD, .002), .024, 1.54, 1.25, 1.34), half((0, 1, 0), 1.56)), twin(ell((.150, 1.520, .120), (.085, .040, .060)))), 'hair', 260, 60, w_one(2), .010], [HAIR, melt(.03, ell((0, 1.42, -.255), (.062, .062, .062)), rod([(0, 1.40, -.285), (0, 1.27, -.340), (.015, 1.12, -.330)], [.062, .066, .022])), 'hair', 200, 48, w_one(2), .010], [AC3, tor((0, 1.425, -.235), .046, .018, 2), 'hair', 70, 16, w_one(2), .008], [HAIR, brows(.044, .011, 1.500, -.006), 'face', 80, 20, w_one(15), .006]]
    return p
BX['top2'] = ((-.30, 1.02, -.10), (.30, 1.36, .34)); BX['all2'] = ((-.08, .5, .1), (.08, 1.70, .42))
MAKE = [milo, greta, otto, pia, hugo, rosa, bob, kai, lambda: guard(0), lambda: guard(1)]; NAMES = ['Milo', 'Greta', 'Otto', 'Pia', 'Hugo', 'Rosa', 'Bob', 'Kai', 'Frank', 'Wanda']
def sphere(n, m, v0=-1., v1=1.): # a grid on a ball: points, triangles
    P, T = [], []
    for j in range(m + 1):
        b = math.asin(v0) + (math.asin(v1) - math.asin(v0))*j/m
        for i in range(n): a = 2*PI*i/n; P.append((math.cos(b)*math.sin(a), math.sin(b), math.cos(b)*math.cos(a)))
    for j in range(m):
        for i in range(n): a, b, c, d = j*n + i, j*n + (i + 1) % n, (j + 1)*n + (i + 1) % n, (j + 1)*n + i; T += [(a, b, c), (a, c, d)]
    return np.array(P), np.array(T)
def eyes(n, m): # half balls that look forward
    P, T = sphere(n, m, .12, .9999); P = np.c_[P[:, 0], -P[:, 2], P[:, 1]]; o = []
    for s in (1, -1): q = P*ER + EYE; g = P/ER; g /= np.linalg.norm(g, axis=1)[:, None]; t = T; a = V(s, 1, 1); q, g = q*a, g*a; t = t if s > 0 else t[:, ::-1]; o.append((q, t, g))
    return np.concatenate([o[0][0], o[1][0]]), np.concatenate([o[0][1], o[1][1] + len(P)]), np.concatenate([o[0][2], o[1][2]])
def lips(f, nx, ny): # a patch on the face where the phone draws the mouth
    u, v = np.meshgrid(np.linspace(-1, 1, nx + 1), np.linspace(-1, 1, ny + 1)); P = np.stack([u.ravel()*.118, 1.262 + v.ravel()*.058, np.full(u.size, .34)], 1)
    for _ in range(40): P[:, 2] -= cl(f(P), -.05, .05)*.9
    g = grad(f, P); P += g*.0035; T = []; w = nx + 1
    for j in range(ny):
        for i in range(nx): a = j*w + i; T += [(a, a + 1, a + w + 1), (a, a + w + 1, a + w)]
    return P, np.array(T), g
def build(n):
    parts = MAKE[n](); out = []
    for lod in (0, 1):
        P, T, N, S, B0, B1, W, o = [], [], [], [], [], [], [], 0
        def put(p, t, g, slot, w):
            nonlocal o
            a, b, k = w(p); P.append(p); T.append(t + o); N.append(g); S.append(np.full(len(p), slot)); B0.append(a); B1.append(b); W.append(k); o += len(p)
        for slot, f, bx, n0, n1, w, s in parts:
            k = (n0, n1)[lod]
            if not k: continue
            lo, hi = BX[bx] if isinstance(bx, str) else bx; p, t, g = solid(f, lo, hi, s if lod == 0 else max(s, .012), k)
            if w is None: w = lambda p: (np.where(p[:, 1] > 1.2, 2, 0), np.where(p[:, 1] > 1.2, 2, 0), np.zeros(len(p)))
            put(p, t, g, slot, w)
        put(*eyes(*((16, 5) if lod == 0 else (8, 2))), EYES, w_one(2)); hd = parts[0][1]; put(*lips(hd, *((8, 4) if lod == 0 else (4, 1))), MOUTH, w_one(2))
        P, T, N, S, B0, B1, W = [np.concatenate(x) for x in (P, T, N, S, B0, B1, W)]; ao = shade([(P, T)], P, N, 96, .45); out.append(dict(P=P, T=T, N=N, S=S, B0=B0, B1=B1, W=W, ao=ao))
    np.savez(OUT + f'folk-{n}.npz', **{f'{k}{i}': v for i, o in enumerate(out) for k, v in o.items()}); return n, [(len(o['P']), len(o['T'])) for o in out]
if __name__ == '__main__':
    import multiprocessing as mp; l = [int(a) for a in sys.argv[1:]] or list(range(10))
    with mp.get_context('fork').Pool(4) as pool:
        for r in pool.imap_unordered(build, l): print(NAMES[r[0]], r, flush=True)
    J = {}
    for k, v in JOINTS.items():
        v = [round(float(x), 4) for x in v]; J[k] = v
        if k.endswith('L'): J[k[:-1] + 'R'] = [-v[0], v[1], v[2]]
    json.dump(dict(bones=BONES, at=[J[b] for b in BONES], eye=[*map(float, EYE)], er=[*map(float, ER)], names=NAMES), open(OUT + 'folk.json', 'w'))
