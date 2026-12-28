"""One thing after the other: make('sofa') draws it into the lists of draw.py, in the middle and on the floor."""
from shape import *
import props1, props2
KIT = {**props1.KIT, **props2.KIT}; CAT = json.load(open(OUT + 'props.json')); TINT, CAT = CAT['TINTS'], CAT['KINDS']; BYK = {c['k']: c for c in CAT}; GREEN = {'plant', 'palm', 'fern', 'bigleaf', 'planter'}
def xcam(): # held in the right hand, its grip at the middle: a press camera with a round flash beside it. It looks forward
    bx(.02, -.062, 0, .172, .122, .066, 'leather', (.115, .115, .125), .010, 2, under=True); bx(.02, .058, 0, .172, .022, .060, 'metal', STEEL, .006); bx(.02, -.066, 0, .174, .010, .068, 'metal', STEEL, .003, under=True); bx(.028, .080, -.004, .052, .030, .044, 'metal', (.30, .30, .32), .006); bx(.028, .084, .0185, .034, .018, .002, 'plain', (.16, .22, .34), faces='+z')
    with at(.028, -.004, .032, lie='z'): turn([(.050, 0), (.050, .010), (.043, .014), (.043, .036), (.048, .040), (.048, .058), (.043, .061)], 'metal', (.20, .20, .215), 20, cap=False); disc(0, .050, 0, .043, 'plain', (.07, .09, .17), 18); lathe(0, 0, [(.043, .061), (.036, .052)], 'metal', STEEL, 20); disc(0, .0512, 0, .022, 'plain', (.22, .30, .52), 14)
    cy(-.036, .080, 0, .011, .012, 'metal', STEEL, 10, .003); cy(.082, .080, 0, .015, .010, 'metal', (.30, .30, .32), 12, .003); bx(-.052, -.02, .034, .030, .052, .010, 'leather', (.07, .07, .075), .004)
    pipe([(-.098, -.105, .004), (-.098, .112, .004)], .0165, 'metal', (.80, .82, .84), 12); pipe([(-.098, -.050, .004), (-.098, .040, .004)], .0185, 'leather', (.09, .09, .095), 12); bar((-.098, -.075, .004), (-.01, -.068, .0), .012, 'metal', STEEL)
    with at(-.098, .150, -.014, lie='z'): lathe(0, 0, [(.016, -.004), (.030, .004), (.056, .024), (.072, .046), (.074, .050)], 'metal', (.62, .64, .66), 24); lathe(0, 0, [(.074, .050), (.070, .048), (.050, .024), (.018, .010)], 'metal', (.97, .98, 1.), 24, g=0); disc(0, .012, 0, .020, 'metal', (.97, .98, 1.), 16); ball(0, .030, 0, .013, .018, .013, 'plain', (1., .97, .90), 10, 6, g=250)
    pipe(bend((-.098, -.10, .004), (-.085, -.15, .03), (-.03, -.07, .034), 7), .0035, 'plain', (.07, .07, .075), 5)
def xlamp(): # held in the left hand: a long torch, its beam goes forward
    with at(0, 0, -.115, lie='z'):
        turn([(.0165, 0), (.0185, .006), (.0185, .150), (.0205, .154), (.0205, .166), (.0185, .170), (.0185, .186), (.0300, .214), (.0325, .222), (.0325, .246), (.0300, .249)], 'metal', (.115, .118, .125), 20, cap=False); disc(0, .242, 0, .030, 'plain', (1., .96, .86), 18, g=254); lathe(0, 0, [(.0300, .249), (.0290, .242)], 'metal', STEEL, 20)
        for y in (.03, .055, .08, .105, .13): lathe(0, 0, [(.0186, y), (.0196, y + .002), (.0196, y + .010), (.0186, y + .012)], 'metal', (.16, .162, .17), 16)
    bx(0, .0185, .058, .010, .005, .022, 'plain', (.80, .20, .14), .002)
EXTRA = ['xcam', 'xlamp']; KIT.update(xcam=xcam, xlamp=xlamp); BYK.update({k: dict(k=k, wall=True, held=True) for k in EXTRA}) # nobody can turn into these
def clear():
    for a in (P, UV, ST, CH, TI, LA, GL, IX, CHART, PROXY, SZ, FAR, CS, LEAF): a.clear()
    NOW[:] = [None, 0, 99., 0]
def bounds(): p = np.array(P); return p.min(0), p.max(0)
def make(k):
    clear(); KIT[k](); lo, hi = bounds()
    if BYK[k].get('held'): return
    wall = BYK[k]['wall']; dx = 0 if k in GREEN else -(lo[0] + hi[0])/2; dz = -lo[2] if wall else 0 if k in GREEN else -(lo[2] + hi[2])/2; dy = -lo[1]
    if abs(dx) + abs(dz) + abs(dy) > .004: P[:] = [(x + dx, y + dy, z + dz) for x, y, z in P]
