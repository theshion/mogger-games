"""The film lot as one big shape: walls that are only boards from behind, floors, doors, windows, roofs, streets; sets.py draws the furniture of every set. OUT=folder python lot.py  ->  lot.npz, lot.json"""
from sets import *
import sets as SETS

# ---------------------------------------------------------------- what the walls and floors are made of: layer and colour
G = {'dark': (.36, .25, .19), 'brown': (.60, .43, .31), 'red': (.76, .28, .24), 'teal': (.18, .56, .56), 'yellow': (.96, .76, .26), 'green': (.34, .54, .34), 'navy': (.20, .28, .46), 'white': (.96, .95, .92)}
MAT = {
    'ply': dict(_=(1., .97, .92), pine=(1., .95, .84), paint=(.86, .86, .88)),
    'plank': dict(_=(.8, .8, .8), grey=(.78, .77, .76), sand=(.98, .88, .72), rust=(.78, .46, .32), brown=(.72, .54, .40), cream=(.98, .94, .84), blue=(.50, .66, .76), green=(.56, .68, .52), red=(.74, .34, .28), dark=(.46, .37, .31), white=(1., 1., .98)),
    'grain': dict(_=PINE, brown=(.62, .44, .30), pine=(.95, .80, .58), yellow=(.98, .80, .36)), 'wood': dict(_=(.6, .43, .31), **G),
    'metal': dict(_=(.7, .7, .7), black=(.16, .165, .18), steel=(.66, .68, .70), roof=(.34, .36, .38), green=(.20, .46, .36), brass=(.82, .62, .28), yellow=(.96, .74, .20), white=(.94, .94, .92), red=(.80, .22, .18), navy=(.16, .22, .38), silver=(.86, .88, .90), car=(.5, .5, .5)),
    'panel': dict(_=(.9, .9, .9), green=(.36, .58, .46), white=(.96, .96, .95), teal=(.30, .62, .62), navy=(.20, .26, .40), wine=(.46, .18, .24), dark=(.26, .28, .32)),
    'brick': dict(_=(1., .92, .86), red=(1., .92, .86), dark=(.62, .54, .52)), 'block': dict(_=(.9, .9, .88), white=(.98, .97, .94), lot=(.70, .66, .60)),
    'stone': dict(_=(.7, .7, .7), dark=(.44, .44, .47), grey=(.72, .72, .72), sand=(.94, .82, .62), path=(.78, .72, .60), wet=(.40, .42, .46), pave=(.74, .71, .68), star=(.86, .78, .66)),
    'fabric': dict(_=(.9, .9, .9), cream=(.96, .90, .78), wine=(.50, .13, .20), red=(.80, .18, .18), teal=(.12, .50, .52), mustard=(.90, .66, .20), white=(.97, .97, .96), violet=(.38, .22, .56), blue=(.22, .38, .66), green=(.22, .46, .32), rust=(.74, .36, .20), sand=(.84, .74, .58), stripe=(.12, .50, .52)),
    'ribs': dict(_=(.7, .7, .7), hall=(.74, .71, .66), red=(.80, .26, .20), teal=(.16, .56, .56), mustard=(.92, .68, .24)), 'quilt': dict(_=(.66, .66, .70)),
    'paper': dict(_=(.96, .90, .78), teal=(.30, .60, .60), cream=(.96, .90, .78), rose=(.90, .62, .62), gold=(.90, .74, .42), blue=(.42, .56, .76), green=(.46, .64, .46), rust=(.82, .48, .32), mint=(.68, .88, .78), violet=(.56, .44, .72), stars=(.26, .30, .54)),
    'plain': dict(_=(.8, .8, .8), cream=(.95, .89, .77), violet=(.36, .22, .54), indigo=(.17, .15, .36), rust=(.72, .37, .24), chroma=(.10, .86, .36), sky=(.36, .62, .90), river=(.10, .30, .36), sea=(.07, .22, .28), gloss=(.10, .10, .13), black=(.05, .05, .07), navy=(.10, .12, .26), storm=(.26, .30, .34)),
    'tile': dict(_=(.97, .97, .96), white=(.97, .97, .96), clay=(.80, .50, .38), night=(.16, .20, .34), mint=(.66, .92, .84)), 'parquet': dict(_=(.66, .46, .32)), 'marble': dict(_=(.95, .93, .90), check=(.12, .12, .13)),
    'moon': dict(_=(.86, .86, .90)), 'leaves': dict(_=(.55, .68, .50), dark=(.55, .68, .50)), 'moss': dict(_=(.94, 1., .86)), 'sand': dict(_=(1., .92, .80)), 'grass': dict(_=(.56, .74, .42), fake=(.46, .78, .40)),
    'carpet': dict(_=(.6, .5, .5), red=(.66, .17, .17), arcade=(.34, .22, .62), rust=(.68, .34, .20), gold=(.80, .60, .28), wine=(.46, .13, .20), green=(.22, .42, .32), blue=(.24, .36, .58), grey=(.46, .47, .50)),
    'lino': dict(_=(.9, .9, .9), white=(.94, .95, .96), mint=(.70, .88, .80), light=(.90, .88, .82), dark=(.30, .31, .35), green=(.40, .56, .46)), 'check': dict(_=(.6, .6, .6), red=(.78, .16, .15), mint=(.34, .62, .55), white=(.40, .42, .46), grey=(.56, .55, .53)),
    'concrete': dict(_=(.75, .75, .75), light=(.88, .87, .84), oil=(.62, .61, .60), dusty=(.84, .80, .74), pave=(.80, .79, .77), grey=(.62, .62, .64)), 'asphalt': dict(_=(.86, .86, .88), lot=(.86, .86, .90), road=(.78, .78, .82), wet=(.56, .60, .72), old=(.92, .90, .88)), 'deck': dict(_=(.86, .70, .52), dark=(.42, .33, .28)),
    'bark': dict(_=(.62, .52, .40)), 'leather': dict(_=(.62, .16, .16)), 'straw': dict(_=(1., .9, .6)), 'wicker': dict(_=(.8, .62, .4)),
}
SWAP = {'wood': 'grain', 'metal.roof': 'ribs', 'stone.moss': 'moss', 'plank.deck': 'deck', 'marble.check': 'check'}
def mat(m):
    b, _, c = m.partition('.'); T_ = MAT[b]; lay = SWAP.get(m) or SWAP.get(b) or b
    if m == 'stone.moss': return 'moss', MAT['moss']['_']
    if m == 'plank.deck': return 'deck', MAT['deck']['_']
    return lay, T_.get(c, T_['_'])
UP = {'+x': '-x', '-x': '+x', '+z': '-z', '-z': '+z'}
def sidem(s, w_): # what this side of a wall is made of
    a, _, b = s['m'].partition('/'); return (b if w_[0] == '+' else a) if b else a

# ---------------------------------------------------------------- walls
TRIM = (.93, .91, .86)
DADO = {'teal': (.90, .90, .84), 'cream': (.62, .42, .29), 'rose': (.93, .89, .84), 'gold': (.46, .29, .20), 'blue': (.92, .92, .90), 'green': (.93, .92, .84), 'rust': (.44, .28, .20), 'mint': (.95, .95, .92), 'violet': (.90, .88, .90), 'stars': (.86, .82, .74)}
def studs(w_, a, u0, u1, v0, v1, d=5.): # the back of a set: thin boards on a frame of timber
    sg = 1 if w_[0] == '+' else -1; e = .08; b = a - sg*e; W_, H_ = u1 - u0, v1 - v0; t = (1., .97, .92)
    n = max(1, math.ceil(W_/2.44 - .02)); m = max(1, math.ceil(H_/2.44 - .02))
    for i in range(n):
        for j in range(m): p, q = u0 + W_*i/n, v0 + H_*j/m; k = .90 + .16*hs(p, q, a); rect(w_, b, p, p + W_/n, q, q + H_/m, 'ply', shade(t, k), d)
    if W_ < .12 or H_ < .12: return
    with size(.13):
        k = max(1, round(W_/1.22)); us = [u0 + .035 + (W_ - .07)*i/k for i in range(k + 1)]
        for i, u in enumerate(us): brd(w_, b, u - .035, u + .035, v0, v1, 0, e, 'grain', shade(PINE, .88 + .2*hs(u, a)), ('l' if i else '') + ('r' if i < k else ''))
        rows = [v0 + .035, v1 - .035] + [v0 + H_*j/m for j in range(1, m)]
        for v in rows:
            for p, q in zip(us, us[1:]): brd(w_, b, p + .035, q - .035, v - .035, v + .035, 0, e*.94, 'grain', shade(PINE, .84 + .2*hs(p, v)), ('t' if v < v1 - .04 else '') + ('b' if v > v0 + .04 else ''))
        if W_ > 3 and H_ > 2.4: # one long brace
            h = min(H_, 4.8); p, q = (us[0], us[min(k, max(2, round(h/1.22)))]); c = chart(6, .09, 4.); s3 = lambda u, v, x: spot(w_, b, u, v, x); L3 = [(p, v0 + .1), (q, v0 + h - .1)]; dx, dy = L3[1][0] - L3[0][0], L3[1][1] - L3[0][1]; l = math.hypot(dx, dy); nx, ny = -dy/l*.045, dx/l*.045
            for x0, x1 in ((e, e + .035),):
                f = [(L3[0][0] - nx, L3[0][1] - ny), (L3[1][0] - nx, L3[1][1] - ny), (L3[1][0] + nx, L3[1][1] + ny), (L3[0][0] + nx, L3[0][1] + ny)]; f = f if nx*0 + (dx*1. > 0) else f[::-1]; st = [(0, 0), (l, 0), (l, .09), (0, .09)]; quad([s3(*g, x1) for g in f], [(a_/1.1, b_/1.1) for a_, b_ in st], st, c, shade(PINE, 1.04), L['grain'])
                for g, h_ in ((f[0], f[1]), (f[2], f[3])): quad([s3(*g, x0), s3(*h_, x0), s3(*h_, x1), s3(*g, x1)], [(0, 0), (l, 0), (l, .03), (0, .03)], [(0, 0), (l, 0), (l, .035), (0, .035)], chart(l, .035, 3.), shade(PINE, .9), L['grain'])
SKY_ = {'dusk': (2, 17.), 'night': (3, 17.), 'city': (3, 17.), 'storm': (1, 18.), 'halfsky': (0, 17.), 'noon': (0, 17.)}
def scene_(w_, a, u0, u1, v0, v1, pic, h, d=4.): # a painted sky. Its picture is continuous along the whole wall
    if pic == 'space': k = 9.4; [rect(w_, a, p, q, v0, v1, 'space', (1., 1., 1.), d, 220, uv=[(p/k, v0/k), (q/k, v0/k), (q/k, v1/k), (p/k, v1/k)]) for p, q in split(u0, u1, 8.)]; return
    if pic == 'jungle': k = 10.; [rect(w_, a, p, q, v0, v1, 'jungle', (1., 1., 1.), d, 40, uv=[(p/k, .004 + v0/h*.99), (q/k, .004 + v0/h*.99), (q/k, .004 + v1/h*.99), (p/k, .004 + v1/h*.99)]) for p, q in split(u0, u1, 8.)]; return
    q, sw = SKY_[pic]; ox, oy = .5*(q % 2), .5 if q < 2 else 0.; b = .6/512; g = {'dusk': 90, 'night': 200, 'city': 200, 'storm': 40}.get(pic, 40); p = u0
    while p < u1 - .001:
        n = math.floor(p/sw + 1e-6); e = min(u1, (n + 1)*sw, p + 9.); f0, f1 = p/sw - n, e/sw - n; f0, f1 = (1 - f0, 1 - f1) if n % 2 else (f0, f1); U_, V_ = lambda f: ox + b + f*(.5 - 2*b), lambda v: oy + b + cl(v/h, 0, 1)*(.5 - 2*b); rect(w_, a, p, e, v0, v1, 'sky', (1., 1., 1.), d, g, uv=[(U_(f0), V_(v0)), (U_(f1), V_(v0)), (U_(f1), V_(v1)), (U_(f0), V_(v1))]); p = e
def clad(s, w_, a, u0, u1, v0, v1): # one visible piece of one side of a wall
    m = sidem(s, w_); base, _, col = m.partition('.'); sg = 1 if w_[0] == '+' else -1; lay, t = mat(m); pic = s.get('pic'); y = v0 + .02; H_ = v1 - v0
    if base == 'ply': return studs(w_, a, u0, u1, v0, v1)
    if pic and pic != 'quiz':
        if pic == 'halfsky': # somebody has painted only half of it
            e = 9.5; cut = lambda u: cl(6.6 + 1.2*math.sin(u*1.3) + .6*math.sin(u*3.1), 0, 8.4); rect(w_, a, u0, u1, v0, v1, 'plain', (.94, .93, .90), 4.)
            for p, q in split(u0, u1, .8):
                k = cl((q - u0)/(u1 - u0), 0, 1); lo = 8.4*max(0., 1 - 1.55*k)*(.8 + .3*hs(p)); 
                if lo < 8.2: scene_(w_, a + sg*.004, p, q, max(v0, lo), v1, 'halfsky', 8.4)
            return
        return scene_(w_, a, u0, u1, v0, v1, pic, {'storm': 9.4, 'space': 9.4, 'jungle': 9.2}.get(pic, 8.6))
    if base == 'quilt': # sound blankets in frames
        for p, q in split(u0, u1, 6.2): rect(w_, a, p, q, v0, v1, 'quilt', t, 4.)
        if v0 < .1: brd(w_, a, u0, u1, .02, .30, 0, .04, 'grain', (.30, .27, .25), 't')
        return
    if s.get('hall') and base == 'ribs': # outside: a dark foot, one line of colour
        c = HALL.get(s['hall'], (.5, .5, .5))
        for p, q in split(u0, u1, 7.):
            for y0, y1, k, l2 in ((0, 1.15, (.30, .31, .33), 'concrete'), (1.15, 8.0, t, 'ribs'), (8.0, 8.55, c, 'ribs'), (8.55, 10.6, t, 'ribs')):
                a0, a1 = max(v0, y0), min(v1, y1)
                if a1 > a0 + .01: rect(w_, a, p, q, a0, a1, l2, k, 4.)
        if v1 > 10.5: brd(w_, a, u0, u1, 10.42, 10.6, 0, .16, 'metal', (.30, .31, .33), 'b')
        if v0 < .1 < u1 - u0: brd(w_, a, u0, u1, 1.10, 1.18, 0, .05, 'metal', (.30, .31, .33), 'tb')
        return
    if base == 'paper' and not s.get('flat') and not s.get('camper') and s.get('trim') != 'skirt' and of(s) not in ('creek',):
        dd = DADO.get(col, TRIM); f = v0 if v0 > .3 and v0 != 4.2 else v0; fy = s['y0'] if s['y0'] in (0, 3.2, 4.2) else (0 if v1 <= 4.6 else 4.2 if v0 >= 4.19 else 0); lo = fy + .95
        for p, q in split(u0, u1, 7.):
            if v0 < lo - .02: rect(w_, a, p, q, v0, min(v1, lo), 'plain' if sum(dd) > 1.8 else 'grain', dd, 5.)
            if v1 > lo + .02: rect(w_, a, p, q, max(v0, lo), v1, 'paper', t, 5.)
        dk = shade(dd, .92)
        if v0 < fy + .02 and v1 > fy + .2: brd(w_, a, u0, u1, fy, fy + .15, 0, .022, 'grain' if sum(dd) < 1.8 else 'plain', dk, 't')
        if v0 < lo and v1 > lo + .06: brd(w_, a, u0, u1, lo - .02, lo + .05, 0, .035, 'grain' if sum(dd) < 1.8 else 'plain', shade(dd, 1.02), 'tb')
        if v1 > s['y1'] - .02 and H_ > .1: brd(w_, a, u0, u1, v1 - .10, v1, 0, .05, 'plain', TRIM, 'b')
        return
    if s.get('trim') == 'skirt': # the wall of a giant: his skirting board is taller than a child
        for p, q in split(u0, u1, 7.): rect(w_, a, p, q, v0, v1, 'paper', t, 4., size=5.2)
        if v0 < .1 and v1 > .9: brd(w_, a, u0, u1, 0, .78, 0, .16, 'plain', TRIM, 'lrt'); brd(w_, a, u0, u1, .78, .92, 0, .09, 'plain', TRIM, 'lrt')
        return
    if s.get('lotwall'): return lotside(s, w_, a, u0, u1, v0, v1, lay, t)
    if s.get('camper'):
        if base == 'paper': rect(w_, a, u0, u1, v0, v1, 'paper', t, 5.); return
        c = CAMP[s['camper']][0]; rect(w_, a, u0, u1, v0, v1, 'metal', c, 5.); n = max(1, round((u1 - u0)/1.5))
        with size(.14): [brd(w_, a, u0 + (u1 - u0)*i/n - .012, u0 + (u1 - u0)*i/n + .012, v0, v1, 0, .012, 'metal', shade(c, .86), 'lr') for i in range(1, n)]
        return
    if base == 'panel' and of(s) != 'moon': return panels(s, w_, a, u0, u1, v0, v1, t, col)
    big = lay in ('plain', 'fabric', 'panel', 'tile', 'block', 'brick', 'concrete', 'ribs'); k = 7. if big else 6.
    if s.get('gable') and w_ == '-z' and v1 > 7.1: pass
    for p, q in split(u0, u1, k): rect(w_, a, p, q, v0, v1, lay, t if s.get('pic') != 'quiz' else (.24, .13, .38), 5.)
    if s.get('pic') == 'quiz' and w_ == '+z': # a wall of light: tubes and bulbs behind the wheel
        for u in np.arange(math.ceil(u0/.9)*.9, u1 - .05, .9): brd(w_, a, u - .035, u + .035, max(v0, .4), v1 - .3, 0, .06, 'plain', [(1., .42, .72), (.44, .84, 1.), (1., .80, .40)][int(round(u/.9)) % 3], 'lr', g=200)
        return
    if base in ('panel', 'block', 'lino') or m in ('tile.white', 'tile.mint', 'plain.indigo', 'plain.rust', 'plain.cream', 'plain.violet'): # a dark foot where people kick it
        if s['y0'] in (0, 3.2) and v0 < s['y0'] + .02 and v1 > v0 + .3 and not s.get('flat'): brd(w_, a, u0, u1, v0, v0 + .12, 0, .018, 'plain', (.16, .16, .18) if base != 'tile' else (.22, .36, .36), 't')
    if base == 'brick' and v1 > 4 and s['y0'] + 0 >= 0 and v1 >= s['y1'] - .01 and of(s) in ('diner', 'cinema') and u1 - u0 > 2: brd(w_, a, u0, u1, v1 - .16, v1, 0, .06, 'concrete', (.66, .65, .63), 'b')
def panels(s, w_, a, u0, u1, v0, v1, t, col): # painted wood in frames, white tiles with a coloured line, or the padded walls of a control room
    o, fy = of(s), (4.2 if v0 >= 4.19 and of(s) == 'manor' else 3.2 if v0 >= 3.19 and of(s) != 'manor' else 0.); w, h = u1 - u0, v1 - v0; end = v1 > s['y1'] - .02
    if o in ('market', 'canteen'):
        c = (.16, .52, .50) if o == 'canteen' else (.86, .30, .20) if col != 'teal' else (.16, .52, .50); n = 0
        for p, q in split(u0, u1, 7.):
            for y0, y1, k, l2, sz in ((0, 1.2, (.96, .96, .94) if col == 'white' else shade(t, 1.0), 'tile', 1.6), (1.2, 1.42, c if col == 'white' else (.95, .93, .86), 'tile', 1.76), (1.42, 99, (.96, .95, .92) if col == 'white' else (.93, .91, .84), 'plain', None)):
                a0, a1 = max(v0, y0), min(v1, y1)
                if a1 > a0 + .01: rect(w_, a, p, q, a0, a1, l2, k, 5., size=sz)
        if v0 < .05 and h > .3: brd(w_, a, u0, u1, 0, .12, 0, .02, 'plain', (.17, .19, .20), 't')
        if v0 < 1.42 < v1: brd(w_, a, u0, u1, 1.42, 1.46, 0, .02, 'grain', PINE, 'tb')
        return
    if o == 'tv': # padded cloth in frames of thin steel
        n = max(1, round(w/1.24)); g = w/n
        for p, q in split(u0, u1, 6.2): rect(w_, a, p, q, v0, v1, 'fabric', shade(t, .82), 5.)
        with size(.14): [brd(w_, a, u0 + g*i - .014, u0 + g*i + .014, v0 + .1 if v0 < fy + .1 else v0, v1, 0, .02, 'metal', (.62, .66, .68), 'lr') for i in range(1, n)]
        if v0 < fy + .05 and h > .3: brd(w_, a, u0, u1, fy, fy + .12, 0, .03, 'grain', (.42, .30, .23), 't')
        if v0 < fy + 1.0 < v1: brd(w_, a, u0, u1, fy + .98, fy + 1.04, 0, .035, 'grain', (.56, .40, .29), 'tb')
        return
    for p, q in split(u0, u1, 7.): rect(w_, a, p, q, v0, v1, 'plain', t, 5.)
    if v0 < fy + .05 and h > .3: brd(w_, a, u0, u1, fy, fy + .16, 0, .03, 'plain', shade(t, .78), 't')
    if end and h > .3: brd(w_, a, u0, u1, v1 - .12, v1, 0, .06, 'plain', shade(t, 1.18), 'b')
    if h < 1.2 or w < .5: return
    n = max(1, round(w/1.05)); g = w/n; rows = [(v0 + .28, v0 + .94), (v0 + 1.16, min(v1 - .3, v0 + 3.0))] + ([(v0 + 3.24, v1 - .3)] if v1 - v0 > 4 else [])
    for i in range(n):
        for p, q in rows:
            if q > p + .2 and g > .4: frame_(w_, a, u0 + g*i + .11, u0 + g*(i + 1) - .11, p, q, .035, 0, .018, 'plain', shade(t, 1.16))
    brd(w_, a, u0, u1, v0 + 1.00, v0 + 1.08, 0, .04, 'plain', shade(t, 1.22), 'tb')
    if len(rows) > 2: brd(w_, a, u0, u1, v0 + 3.08, v0 + 3.14, 0, .03, 'plain', shade(t, 1.22), 'tb')
def lotside(s, w_, a, u0, u1, v0, v1, lay, t): # the wall around everything: pillars, a line of green, wire on top
    out = abs(spot(w_, a, 0, 0, 1)['xyz'.index(w_[1])]) > 110
    if out: return
    for p, q in split(u0, u1, 6.9):
        for y0, y1, c, l2 in ((0, .8, (.34, .35, .36), 'concrete'), (.8, 3.55, t, lay), (3.55, 3.95, (.20, .46, .38), lay), (3.95, 4.6, t, lay)): rect(w_, a, p, q, y0, y1, l2, c, 3.5)
        brd(w_, a, p - .22, p + .22, 0, 4.5, 0, .12, 'block', shade(t, .92), 'lrt')
    with fine(): net([spot(w_, a, u0, 4.6, -.1), spot(w_, a, u1, 4.6, -.1), spot(w_, a, u1, 5.3, .16), spot(w_, a, u0, 5.3, .16)], 1, max(1, round((u1 - u0)/.9)), 1, (.6, .62, .64))
HALL = {1: (.22, .50, .38), 2: (.42, .34, .66), 3: (.24, .34, .62), 4: (.42, .54, .26), 5: (.78, .24, .20), 6: (.16, .50, .54), 'Props': (.88, .64, .20), 7: (.80, .34, .54), 8: (.50, .18, .24), 'Workshop': (.84, .52, .18)}
def endc(s): # the colour of its ends and its top
    a, _, b = s['m'].partition('/'); b = b or a
    if 'ply' in (a.split('.')[0], b.split('.')[0]): return 'grain', shade(PINE, .9)
    for m in (a, b):
        k = m.split('.')[0]
        if k in ('stone', 'moss', 'brick', 'metal', 'concrete', 'block', 'plank', 'tile'): lay, t = mat(m); return ('plain' if k == 'tile' else 'grain' if k == 'plank' else lay), shade(t, .84)
    return 'plain', shade(mat(a)[1], .9)
def walls(s):
    way = s.get('way') or ('x' if s['x1'] - s['x0'] >= s['z1'] - s['z0'] else 'z'); fronts = ('+z', '-z') if way == 'x' else ('+x', '-x')
    if s.get('art') == 0: return # part of the ship: drawn there, but its inner sides are planks
    for w_, a, u0, u1, v0, v1 in faces(s):
        if w_ in fronts: clad(s, w_, a, u0, u1, v0, v1)
        else:
            lay, t = endc(s)
            if w_ == '+y' and s['y1'] > 9 and s.get('hall'): continue
            if w_ == '-y' and s['y0'] <= 0: continue
            for p, q in split(u0, u1, 7.): rect(w_, a, p, q, v0, v1, lay, t, 4.)
def shipwalls(s): # the inside of the hull and of its cabin
    if s['m'] == 'glass': return
    x, z = s['x0'], (s['z0'] + s['z1'])/2; cz = 19.5
    for w_, a, u0, u1, v0, v1 in faces(s):
        n = NORM[w_]; q = spot(w_, a, (u0 + u1)/2, (v0 + v1)/2, .2)
        if abs(q[2] - cz) < 4.02 and -99.85 < q[0] < -77.4 and w_[1] != 'y': [rect(w_, a, p, r, v0, v1, 'plank', shade(OAK, 1.15), 5.) for p, r in split(u0, u1, 6.)]
        elif w_ == '+y' and s['y1'] in (3.1, 4.9): rect(w_, a, u0, u1, v0, v1, 'grain', OAK2, 5.)

# ---------------------------------------------------------------- everything that is a plain box
UNDER = dict(manor=('plain', (.94, .91, .84)), tv=('plain', (.86, .87, .88)), props=('ply', (.94, .90, .82)), creek=('plank', (.58, .44, .33)), ship=('plank', (.50, .38, .29)))
LIDS = dict(diner=(.93, .89, .80), cinema=(.90, .82, .72), camp=(.93, .92, .88), gate=(.90, .90, .86), canteen=(.95, .94, .90))
def boxes(s):
    lay, t = mat(s['m'].split('/')[0]); o = of(s)
    if s.get('a'):
        A, w, d = turned_(s)
        with A: bx(0, 0, 0, w, s['y1'] - s['y0'], d, lay, t, .03)
        return
    j = 1 if s['y1'] - s['y0'] > .5 else 1.
    for w_, a, u0, u1, v0, v1 in faces(s, cuts=[('x', x) for x in np.arange(s['x0'] + 7, s['x1'] - 1, 7)] + [('z', z) for z in np.arange(s['z0'] + 7, s['z1'] - 1, 7)]):
        l2, t2 = (lay, t)
        if w_ == '-y' and s['y0'] > 1.5: l2, t2 = UNDER.get(o, (lay, shade(t, .8)))
        if w_ == '+y' and o == 'manor' and s['m'] == 'plank.brown': l2, t2 = 'parquet', (.58, .40, .28)
        rect(w_, a, u0, u1, v0, v1, l2, t2, 5.)
    if o in ('manor',) and s['m'] == 'plank.brown':
        for w_, a, u0, u1, v0, v1 in faces(s, ('+x', '-x', '+z', '-z')): brd(w_, a, u0, u1, v0 - .05, v1, 0, .05, 'plain', TRIM, 'tb')
def walk(s): # a pavement of boards: they lie across
    x0, x1, y1, z0, z1 = s['x0'], s['x1'], s['y1'], s['z0'], s['z1']; t = mat(s['m'])[1]
    for a, b in split(x0, x1, 6.): rect('+y', y1, a, b, -z1, -z0, 'plank', t, 5., uv=[(-z1/2.2, a/2.2), (-z1/2.2, b/2.2), (-z0/2.2, b/2.2), (-z0/2.2, a/2.2)])
    for w_, a, u0, u1, v0, v1 in faces(s, ('+x', '-x', '+z', '-z')): brd(w_, a, u0, u1, v0, v1, 0, .03, 'plank', shade(t, .8), 't')
def roof(s): # of boards, over a pavement
    x0, x1, y0, y1, z0, z1 = [s[k] for k in ('x0', 'x1', 'y0', 'y1', 'z0', 'z1')]; t = (.62, .50, .40)
    for a, b in split(x0, x1, 6.): rect('+y', y1, a, b, -z1, -z0, 'plank', shade(t, .9), 4., uv=[(-z1/2.2, a/2.2), (-z1/2.2, b/2.2), (-z0/2.2, b/2.2), (-z0/2.2, a/2.2)]); rect('-y', y0, a, b, z0, z1, 'plank', shade(t, .7), 4., uv=[(z0/2.2, a/2.2), (z0/2.2, b/2.2), (z1/2.2, b/2.2), (z1/2.2, a/2.2)])
    for w_, a, u0, u1 in (('+z', z1, x0, x1), ('-z', z0, -x1, -x0), ('+x', x1, -z1, -z0), ('-x', x0, z0, z1)): brd(w_, a, u0, u1, y0 - .08, y1 + .03, -.01, .05, 'grain', shade(t, 1.05), 'tb')
    long = x1 - x0 > z1 - z0; n = round((x1 - x0 if long else z1 - z0)/1.2)
    with size(.13):
        for i in range(1, n): q = i/n; bx(x0 + (x1 - x0)*q if long else (x0 + x1)/2, y0 - .12, (z0 + z1)/2 if long else z0 + (z1 - z0)*q, .10 if long else x1 - x0, .12, z1 - z0 if long else .10, 'grain', shade(t, .85), 0, under=True)
def kerb(s):
    t = (.80, .79, .77)
    for w_, a, u0, u1, v0, v1 in faces(s, cuts=[('x', x) for x in np.arange(s['x0'] + 6, s['x1'] - 1, 6)]):
        if w_ == '+y': rect(w_, a, u0, u1, v0, v1, 'concrete', t, 5., size=2.4)
        else: brd(w_, a, u0, u1, v0, v1 + .006, -.16, .012, 'concrete', (.66, .66, .66), 't')
def pave(s): # a raised square of the tiny city: a dark edge and light slabs
    x0, x1, z0, z1, y1 = s['x0'], s['x1'], s['z0'], s['z1'], s['y1']; rect('+y', y1, x0 + .16, x1 - .16, -z1 + .16, -z0 - .16, 'tile', (.70, .70, .72), 5., size=2.2)
    for a, b, c, d in ((x0, x1, z0, z0 + .16), (x0, x1, z1 - .16, z1), (x0, x0 + .16, z0 + .16, z1 - .16), (x1 - .16, x1, z0 + .16, z1 - .16)): rect('+y', y1, a, b, -d, -c, 'concrete', (.62, .62, .64), 5.)
    for f in faces(s, ('+x', '-x', '+z', '-z')): rect(*f, 'concrete', (.52, .52, .55), 5.)
def lids(s): # a flat roof: a ceiling below, gravel and an edge above
    x0, x1, y0, y1, z0, z1 = [s[k] for k in ('x0', 'x1', 'y0', 'y1', 'z0', 'z1')]; o = of(s); hall = y1 > 10.9
    if s.get('truckside'): block(x0, x1, y0, y1, z0, z1, 'panel', (.93, .92, .89), 4., ALL); return
    if hall: # the roof of a hall: ribs, seen from below. Trusses carry it
        for a, b in split(x0 + .5, x1 - .5, 7.4):
            for c, d in split(z0 + .5, z1 - .5, 7.1): rect('-y', y0, a, b, c, d, 'ribs', (.30, .31, .34), 2.5)
        for f in (('+x', x1, -z1, -z0), ('-x', x0, z0, z1), ('+z', z1, x0, x1), ('-z', z0, -x1, -x0)): [rect(f[0], f[1], p, q, y0, y1, 'metal', (.30, .31, .33), 3.) for p, q in split(f[2], f[3], 8.)]
        return trusses(x0, x1, z0, z1)
    p = (x0 + x1)/2 - M['PLACES'][s['of']]['x'], (z0 + z1)/2 - M['PLACES'][s['of']]['z']; c = LIDS.get(o, (.9, .9, .88))
    if o == 'diner': c = {(-14, -15): c, (4, -15): (.13, .11, .22), (18, -12): (.44, .32, .25), (-16, 14): (.20, .13, .12)}.get((round(p[0]), -15 if p[1] < -14 else round(p[1]) if p[1] < 0 else 14 if p[0] < -10 else 13), c)
    if o == 'cinema': c = (.28, .10, .13) if p[1] < 0 else c if p[0] < 0 else (.64, .64, .62)
    for a, b in split(x0, x1, 6.):
        for e, d in split(z0, z1, 6.): rect('-y', y0, a, b, e, d, 'tile' if o in ('canteen', 'gate') else 'plain', c, 4., size=4.8 if o in ('canteen', 'gate') else None); rect('+y', y1, a, b, -d, -e, 'concrete', (.46, .46, .48), 1.5)
    for w_, a, u0, u1 in (('+z', z1, x0, x1), ('-z', z0, -x1, -x0), ('+x', x1, -z1, -z0), ('-x', x0, z0, z1)): [brd(w_, a, p, q, y0 + .012, y1 + .16, -.14, .05, 'metal', (.42, .43, .46), 'tb') for p, q in split(u0, u1, 8.)]
def trusses(x0, x1, z0, z1):
    t = (.24, .25, .28); n = 7; m = 10
    with size(.16):
        for i in range(1, n + 1):
            x = x0 + (x1 - x0)*i/(n + 1); [bx(x, y, (z0 + z1)/2, .14, .14, z1 - z0 - 1, 'metal', t, 0, faces='+x-x-y') for y in (9.46, 10.42)]
            for j in range(m):
                a, b = z0 + .6 + (z1 - z0 - 1.2)*j/m, z0 + .6 + (z1 - z0 - 1.2)*(j + 1)/m; c = (a + b)/2; [pipe([(x, 9.52, p), (x, 10.44, q)], .036, 'metal', t, 4, cap=False) for p, q in ((a, c), (b, c))]
        for z in np.linspace(z0 + 6, z1 - 6, 4): pipe([(x0 + .6, 9.36, z), (x1 - .6, 9.36, z)], .035, 'metal', (.4, .41, .44), 5, cap=False)
def posts(s):
    lay, t = mat(s['m']); h = s['y1'] - s['y0']
    if s['k'] == 'b':
        x, z, w, d = mid(s)
        with size(.11 if s.get('thinly') else None) if s.get('thinly') else size(NOW[0]): bx(x, s['y0'], z, w + (.012 if s.get('thinly') else 0), h, d + (.012 if s.get('thinly') else 0), lay, t if not s.get('thinly') else (.50, .52, .55), 0, faces=SIDE + '+y')
        return
    r = s['r']
    with at(s['x'], s['y0'], s['z']):
        if s['m'].startswith('grain'): j = shade((.60, .45, .33), .85 + .3*hs(s['x'], s['z'])); turn([(r*1.1, 0), (r, .1), (r*.94, h)], 'bark', j, 8)
        elif s['m'].startswith('marble'): turn([(r*1.3, 0), (r*1.3, .1), (r, .2), (r*.9, h - .15), (r*1.2, h)], 'marble', t, 12)
        else: cy(0, 0, 0, r, h, 'metal', t if s['m'] != 'metal.black' else (.20, .22, .24), 8 if r < .2 else 14)
def boards(s): # one shelf of a rack
    x, z, w, d = mid(s); white = s['m'] == 'metal.white'; bx(x, s['y0'], z, w, s['y1'] - s['y0'], d, 'metal' if white else 'ply', (.86, .87, .88) if white else (.96, .92, .84), 0, under=True)
    for w_, a, u0, u1 in (('+z', s['z1'], s['x0'], s['x1']), ('-z', s['z0'], -s['x1'], -s['x0'])) if w >= d else (('+x', s['x1'], -s['z1'], -s['z0']), ('-x', s['x0'], s['z0'], s['z1'])): brd(w_, a, u0, u1, s['y0'] - .03, s['y1'], 0, .012, 'metal', (.86, .40, .20) if not white else (.80, .82, .84), 'b')
def rails(s):
    k = s['rail']; A, w, d = fr(s, long_(s)); h = s['y1'] - s['y0']
    with A:
        if k == 'pipe':
            t = (.94, .74, .22) if of(s) in ('tv', 'work', 'camp', 'props') else (.24, .26, .29); n = max(1, round(w/1.5)); pipe([(-w/2, h - .03, 0), (w/2, h - .03, 0)], .028, 'metal', t, 6); pipe([(-w/2, h*.52, 0), (w/2, h*.52, 0)], .02, 'metal', t, 5); [pipe([(-w/2 + .03 + (w - .06)*i/n, 0, 0), (-w/2 + .03 + (w - .06)*i/n, h - .03, 0)], .024, 'metal', t, 5, cap=False) for i in range(n + 1)]; bx(0, 0, 0, w, .09, .02, 'metal', shade(t, .8), 0)
        elif k == 'stone':
            t = (.92, .90, .86); n = max(2, round(w/.26)); bx(0, 0, 0, w, .07, .14, 'marble', t, 0); bx(0, h - .11, 0, w, .11, .17, 'marble', t, .03); [balus(-w/2 + w*(i + .5)/n, .07, 0, h - .18) for i in range(n)]
        else:
            t = (.56, .40, .28) if of(s) != 'ship' else OAK; m = max(1, round(w/2.)); n = max(2, round(w/.24)); bx(0, h - .08, 0, w, .08, .11, 'grain', shade(t, 1.1), .015); bx(0, .10, 0, w, .06, .06, 'grain', t, 0, under=True); [bx(-w/2 + .06 + (w - .12)*i/m, 0, 0, .11, h + .05, .11, 'grain', shade(t, .9), .015) for i in range(m + 1)]
            with size(.12): [bx(-w/2 + w*(i + .5)/n, .16, 0, .035, h - .24, .035, 'grain', shade(t, .95), 0, faces=SIDE) for i in range(n)]
def ramps(s): # stairs and slopes
    x0, x1, z0, z1, ya, yb = [s[k] for k in ('x0', 'x1', 'z0', 'z1', 'ya', 'yb')]; ax = s['ax']; lo, hi = min(ya, yb), max(ya, yb); up = yb > ya; lay, t = mat(s['m']); long = (x1 - x0) if ax == 'x' else (z1 - z0); wide = (z1 - z0) if ax == 'x' else (x1 - x0)
    # drawn as if it went up towards -z and then turned to its place: its lower end is at +long/2
    a = {('x', True): -PI/2, ('x', False): PI/2, ('z', True): PI, ('z', False): 0.}[(ax, up)]
    with at((x0 + x1)/2, 0, (z0 + z1)/2, a):
        w, l, r = wide, long, hi - lo; Z = lambda k: l/2 - l*k; Y = lambda k: lo + r*k
        if not s.get('steps'): # smooth
            flat([(-w/2, lo, l/2), (w/2, lo, l/2), (w/2, hi, -l/2), (-w/2, hi, -l/2)], lay, t, 5.); b = s['y0'] if not s.get('thin') else lo - .2; [flat(p, lay, shade(t, .84), 5.) for p in ([(w/2, lo, l/2), (w/2, b, l/2), (w/2, b, -l/2), (w/2, hi, -l/2)], [(-w/2, b, l/2), (-w/2, lo, l/2), (-w/2, hi, -l/2), (-w/2, b, -l/2)])]; return
        n = max(2, round(r/.20)) if not s.get('broad') else max(3, round(r/.32)); g, e = l/n, r/n; metal = lay == 'metal'; solid = not s.get('thin')
        for i in range(n):
            y = lo + e*(i + 1) - (.004 if i == n - 1 else 0); z = l/2 - g*i; tt = shade(t, .94 + .12*hs(i, x0))
            if metal: block(-w/2 + .05, w/2 - .05, y - .035, y, z - g - .02, z, 'worn', (.66, .68, .70), 5., '+z+y-y')
            else:
                nose = .03 if not s.get('broad') else 0; rect('+y', y, -w/2, w/2, -(z + nose), -(z - g), lay if not s.get('broad') else lay, tt, 5.); rect('+z', z, -w/2, w/2, y - e, y - (.05 if nose else 0), lay, shade(t, .82), 5.)
                if nose: rect('+z', z + nose, -w/2, w/2, y - .05, y, lay, shade(t, 1.05), 5.); rect('-y', y - .05, -w/2, w/2, z, z + nose, lay, shade(t, .6), 3.)
        for sx in (-1, 1): # the sides
            x = sx*w/2
            if solid:
                b = s['y0']
                for i in range(n): u0, u1 = l/2 - g*(i + 1), l/2 - g*i; rect('+x' if sx > 0 else '-x', x, *((-u1, -u0) if sx > 0 else (u0, u1)), b, lo + e*(i + 1), lay, shade(t, .9), 5.)
            else: bar((x - sx*.03, lo - .10, l/2 + .02), (x - sx*.03, hi - .12, -l/2), .06, 'metal' if metal else 'grain', (.94, .74, .22) if metal else shade(t if lay in ('plank', 'deck') else (.9, .88, .84), .9), .26)
        if not solid and not metal: flat([(-w/2, lo - .2, l/2 - .05), (-w/2, hi - .22, -l/2), (w/2, hi - .22, -l/2), (w/2, lo - .2, l/2 - .05)][::1], 'plank' if lay != 'marble' else 'plain', shade((.62, .48, .36), .8) if lay != 'marble' else (.9, .87, .82), 4.)
        if s.get('broad') and o_jungle(s): pass
def o_jungle(s): return of(s) == 'temple'

# ---------------------------------------------------------------- floors: the last piece that lies on a place counts
FLOORS = dict(grass=.3, moss=.35)
def cutout(r, q): # a rectangle without another one: up to four pieces
    x0, x1, z0, z1 = r; a, b, c, d = q; a, b, c, d = max(a, x0), min(b, x1), max(c, z0), min(d, z1)
    if a >= b - .001 or c >= d - .001: return [r]
    return [p for p in ((x0, x1, z0, c), (x0, x1, d, z1), (x0, a, c, d), (b, x1, c, d)) if p[1] - p[0] > .003 and p[3] - p[2] > .003]
BASIN = [] # where the floor lies deeper: the river of the tiny city and the harbour
def cellsof(r, m=8.): # along lines that are the same for the whole lot, so that neighbours meet
    x0, x1, z0, z1 = r; f = lambda a, b: [a] + [v for v in np.arange(math.ceil((a + 1.2)/m)*m, b - 1.2, m)] + [b]; X, Z = f(x0, x1), f(z0, z1); return [(X[i], X[i + 1], Z[j], Z[j + 1]) for i in range(len(X) - 1) for j in range(len(Z) - 1)]
def floors():
    G_ = M['GROUND']; holes = [(s['x0'], s['x1'], s['z0'], s['z1']) for s in S if s.get('basinrim') is None and s.get('hollow')]
    for i, g in enumerate(G_):
        r = [(g['x0'], g['x1'], g['z0'], g['z1'])]
        for q in G_[i + 1:]: r = [p for e in r for p in cutout(e, (q['x0'], q['x1'], q['z0'], q['z1']))]
        lay, t = mat(g['m']); size_ = None; d = 5.; o = of(g) if 'of' in g else ''; sh = 0
        if g['m'] == 'parquet.brown' and g['z0'] < -60 and g['x0'] < -40: size_ = 11. # the floor of a giant
        if g['m'] == 'carpet.red' and g['z1'] < -60: size_ = 9.
        if g['m'].startswith('asphalt.wet') or g['m'] == 'stone.wet': sh = 3
        elif lay in ('parquet', 'marble', 'check', 'lino', 'tile'): sh = 2 if lay in ('marble', 'check') else 1
        for p in r:
            for x0, x1, z0, z1 in cellsof(p):
                mx, mz = (x0 + x1)/2, (z0 + z1)/2; k = 1 + .05*(hs(round(mx/8), round(mz/8)) - .5) if lay in ('asphalt', 'concrete') else 1.
                with shiny(sh): rect('+y', 0., x0, x1, -z1, -z0, lay, shade(t, k), 5. if i else 3.6, size=size_)
        if g.get('fringe'): fringe(g)
def fringe(g): # the tassels of the giant's carpet
    with fine(most=.24):
        for x0, x1, z, sg in ((g['x0'], g['x1'], g['z0'], -1), (g['x0'], g['x1'], g['z1'], 1)):
            n = 84
            for i in range(n): x = x0 + (x1 - x0)*(i + .5)/n; e = .5 + .12*hs(i, sg); a = .06*(hs(i, 3) - .5); flat([(x - .10, .012, z), (x + .10, .012, z), (x + .07 + a, .012, z + sg*e), (x - .07 + a, .012, z + sg*e)][::sg if sg > 0 else -1] if sg < 0 else [(x + .10, .012, z), (x - .10, .012, z), (x - .07 + a, .012, z + e), (x + .07 + a, .012, z + e)], 'fabric', (.94, .86, .66), 4.)
PAINT_ = (.90, .89, .84); GELB = (.95, .72, .16)
def stripe(x0, x1, z0, z1, t=PAINT_, e=.007, lay='concrete'): rect('+y', e, x0, x1, -z1, -z0, lay, t, 4.)
def dashes(ax, c, a, b, l=2.2, gap=2.2, w=.13, t=PAINT_):
    q = a
    while q < b - .3: e = min(q + l, b); (stripe(q, e, c - w/2, c + w/2, t) if ax == 'x' else stripe(c - w/2, c + w/2, q, e, t)); q = e + gap
def hatch(x0, x1, z0, z1, t=GELB): # keep this place free
    for a, b, c, d in ((x0, x1, z0, z0 + .12), (x0, x1, z1 - .12, z1), (x0, x0 + .12, z0, z1), (x1 - .12, x1, z0, z1)): stripe(a, b, c, d, t, .008)
    W_, H_ = x1 - x0, z1 - z0; n = max(2, round((W_ + H_)/1.5))
    for i in range(1, n):
        q = (W_ + H_)*i/n; f = lambda s: (x0 + min(s, W_), z1 - max(0, s - W_)) if True else None; a, b = (x0 + min(q, W_), z0 + max(0, q - W_)), (x0 + max(0, q - H_), z0 + min(q, H_)); l = math.hypot(a[0] - b[0], a[1] - b[1]) or 1; nx, nz = -(b[1] - a[1])/l*.06, (b[0] - a[0])/l*.06; flat([(a[0] - nx, .007, a[1] - nz), (b[0] - nx, .007, b[1] - nz), (b[0] + nx, .007, b[1] + nz), (a[0] + nx, .007, a[1] + nz)][::-1], 'concrete', t, 3.)
def zebra(x0, x1, z0, z1, along='x'): # a crossing
    n = round((x1 - x0 if along == 'x' else z1 - z0)/1.0)
    for i in range(n): a = i/n; b = a + .55/n; (stripe(x0 + (x1 - x0)*a, x0 + (x1 - x0)*b, z0, z1) if along == 'x' else stripe(x0, x1, z0 + (z1 - z0)*a, z0 + (z1 - z0)*b))
def streets():
    # between the halls
    with size(.3):
        for c in (-55., 0., 55.):
            for a, b in ((-107, -58), (-52, -3), (3, 52), (58, 107)):
                if not (c == 0. and a > 55) and not (c == 55. and False): dashes('z', c, a, b, 3., 3., .14, GELB) if not (c != -55. and a == 58 and c == 0.) else None
                dashes('x', c, a, b, 3., 3., .14, GELB)
        for x in (-59.2, -50.8, 50.8, 59.2): [stripe(x - .06, x + .06, a, b) for a, b in ((-107, -58), (-52, -3), (3, 52)) if not (abs(x) < 55 and abs(a + 52) < 1 and x > 0 and False)]
        for x, z in ((-55, -55), (0, -55), (55, -55), (-55, 0), (0, 0), (55, 0), (-55, 55), (0, 55), (55, 55)):
            for a in (-1, 1): zebra(x - 4.2, x + 4.2, z + a*5.6 - .9, z + a*5.6 + .9) if abs(z + a*5.6) < 100 else None
    # before the big doors
    for d in M['DECOR']:
        if d['n'] == 'hole' and d['kind'] == 'b':
            m = (d['a'] + d['b'])/2; out = outside(d); a = d['at'] + out*d['t']/2; q = sorted((a + out*.3, a + out*3.4)); hatch(*((m - 3.1, m + 3.1, *q) if d['way'] == 'x' else (*q, m - 3.1, m + 3.1)))
    # two streets of the backlot
    for x0, x1 in ((-50, -5), (5, 50)):
        dashes('x', -27.5, x0 + 1.5, x1 - 1, 1.8, 1.8, .13, GELB); [zebra(x - 1.1, x + 1.1, -32.2, -22.8, 'z') for x in (x0 + 2.4, x1 - 2.4)]
        for z, s in ((-30.6, 1), (-24.4, -1)):
            for x in np.arange(x0 + 8, x1 - 6, 5.6): stripe(x - .05, x + .05, *sorted((z, z - s*1.9)))
    tinyroads()
    # the gate: a car on every side of the booth
    dashes('z', -27.5, 88.5, 101, 1.6, 1.6, .12); stripe(-31.2, -27.8, 99.8, 100.2); stripe(-27.2, -23.8, 88.4, 88.8); dashes('x', 106.2, -49, -6, 2.2, 2.2, .13)
    arrows(-29.5, 97., PI); arrows(-25.5, 92., 0.)
    # parking bays of the trailers
    for x in np.arange(87.5, 109, 3.4): stripe(x - .05, x + .05, 98.6, 103.2)
def arrows(x, z, a): # an arrow of paint, its tip along a
    with at(x, .007, z, a):
        for p in ([(-.09, 0, -1.2), (-.09, 0, .3), (.09, 0, .3), (.09, 0, -1.2)], [(-.34, 0, .3), (0, 0, 1.2), (.34, 0, .3)]): flat(p, 'concrete', PAINT_, 4.)
def tinyroads(): # the city of a monster: lines on all streets between the pavements
    P_ = [(s['x0'], s['x1'], s['z0'], s['z1']) for s in S if s.get('pave')]; xs = sorted({(p[0], p[1]) for p in P_}); zs = sorted({(p[2], p[3]) for p in P_}); cx = [(a[1] + b[0])/2 for a, b in zip(xs, xs[1:])] ; cz = [(a[1] + b[0])/2 for a, b in zip(zs, zs[1:])]; k = dict(l=.9, gap=.8, w=.07)
    with size(.2):
        for x in cx:
            for a, b in zs: dashes('z', x, a + .3, b - .3, **k, t=(.93, .93, .9)); [zebra(x - 1.05, x + 1.05, z - .22, z + .22) for z in (a - .1, b + .1)]
        for z in cz:
            if -83 < z < -76: continue
            for a, b in xs: dashes('x', z, a + .3, b - .3, **k, t=GELB); [zebra(x - .22, x + .22, z - 1.05, z + 1.05, 'z') for x in (a - .1, b + .1)]
def starpave(): # the round place in front of the gate: stars of brass in it
    for i in range(16):
        a = i/16*2*PI; r = 7.3; x, z = -27.5 + r*math.sin(a), 80.5 + r*math.cos(a); p = []
        for j in range(10): q = a + PI + j*PI/5; k = .46 if j % 2 == 0 else .19; p.append((x + k*math.sin(q), .009, z + k*math.cos(q)))
        c = chart(1., 1., 4.); [tri([(x, .009, z), p[j], p[(j + 1) % 10]], [(0, 0), (.3, 0), (0, .3)], [(.5, .5), (0, 0), (1, 0)], c, (.90, .70, .32) if j % 2 else (.74, .55, .24), L['metal']) for j in range(10)]
    for r in (8.6, 5.2): ringflat(-27.5, 80.5, r, .16, .008, 'metal', (.80, .62, .32), 48)
def ringflat(x, z, r, w, y, lay, t, n):
    c = chart(2, 2, 2.)
    for i in range(n):
        a, b = 2*PI*i/n, 2*PI*(i + 1)/n; f = lambda q, k: (x + k*math.sin(q), y, z + k*math.cos(q)); p = [f(a, r), f(b, r), f(b, r - w), f(a, r - w)]; quad(p, [(e[0]/2, e[2]/2) for e in p], [(e[0] - x + r, e[2] - z + r) for e in p] if False else [(0, 0), (1, 0), (1, .2), (0, .2)], c, t, L[lay])
def waters(): # the surface of river, pond, harbour and fountain
    C_ = dict(river=(.12, .36, .42), pond=(.12, .34, .26), sea=(.06, .22, .30), fountain=(.16, .46, .56))
    for p in M['POOLS']:
        t = C_[p['c']]
        if 'r' in p: disc(p['x'], p['y'], p['z'], p['r'], 'plain', t, 24, 2.); [LA.__setitem__(i, L['water']) for i in range(len(LA) - 72, len(LA))]; continue
        for x0, x1, z0, z1 in cellsof((p['x0'], p['x1'], p['z0'], p['z1']), 6.): rect('+y', p['y'], x0, x1, -z1, -z0, 'water', t, 2.)

# ---------------------------------------------------------------- openings
HAZ = (.96, .74, .14)
def outside(d): # on which side of a hall's wall is the street?
    a, _, b = d['m'].partition('/'); return -1 if a == 'ribs.hall' else 1
def jamb(d, w_, e=0.): sg = 1 if w_[0] == '+' else -1; return d['at'] + sg*(d['t']/2 + e)
def uu(w_, a, b): return (a, b) if w_ in ('+z', '-x') else (-b, -a) # world to face
def fro(d): return ('+z', '-z') if d['way'] == 'x' else ('+x', '-x')
def inframe(d, y=0.): # a frame in the middle of the opening: u along it, front +z
    m = (d['a'] + d['b'])/2; return at(m, y, d['at'], 0.) if d['way'] == 'x' else at(d['at'], y, m, PI/2)
def lined(d, lay, t, k=.03): # a lining of boards or steel inside
    W_ = d['b'] - d['a']; T_ = d['t']; h = d['y1'] - d['y0']
    with inframe(d, d['y0']):
        bx(-W_/2 + k/2, 0, 0, k, h, T_ + .02, lay, t, 0, rot=1); bx(W_/2 - k/2, 0, 0, k, h, T_ + .02, lay, t, 0, rot=1); bx(0, h - k, 0, W_ - 2*k, k, T_ + .02, lay, t, 0, under=True)
def sidecol(d, w_): a, _, b = d['m'].partition('/'); return (b or a) if w_[0] == '+' else a
def holes(d):
    k, o = d['kind'], of(d); W_ = d['b'] - d['a']; y0, y1, T_ = d['y0'], d['y1'], d['t']; H_ = y1 - y0
    if d.get('art') == 0 or d.get('camper'):
        if d.get('camper') and k == 'w': glazing(d, (.72, .74, .76), 1); [frame_(w_, jamb(d, w_), *uu(w_, d['a'], d['b']), y0, y1, .06, 0, .03, 'metal', (.86, .87, .88)) for w_ in fro(d)]
        return
    if k == 'b': return bigdoor(d)
    if d.get('crew'): lined(d, 'metal', (.94, .74, .22), .05); return
    if k == 'e':
        hall = d.get('hall'); t = (.94, .72, .16) if hall else (.42, .46, .50); lined(d, 'metal', t, .05)
        for w_ in fro(d):
            u = uu(w_, d['a'], d['b']); a = jamb(d, w_); frame_(w_, a, *u, 0, y1, .08, 0, .035, 'metal', t, False)
            if hall and sidecol(d, w_).startswith('ribs'): m = sum(u)/2; brd(w_, a, m - .5, m + .5, y1 + .42, y1 + .52, 0, .5, 'metal', (.30, .31, .33), 'lrtb')
            elif hall: m = sum(u)/2; brd(w_, a, m - .36, m + .36, y1 + .16, y1 + .44, 0, .09, 'metal', (.18, .20, .19), 'lrtb'); art(w_, a + (.092 if w_[0] == '+' else -.092), m - .33, m + .33, y1 + .18, y1 + .42, 'exit', .002, 255)
        return
    if k == 'd':
        if d.get('glass'): # the door of a shop: metal, a pane above, the leaf stands open inside
            t = (.72, .74, .76) if o == 'diner' else (.80, .62, .32); lined(d, 'metal', t, .05)
            for w_ in fro(d): frame_(w_, jamb(d, w_), *uu(w_, d['a'], d['b']), y0, y1, .05, .012, .022, 'metal', t, False)
            return
        for w_ in fro(d):
            m = sidecol(d, w_); b = m.split('.')[0]; u = uu(w_, d['a'], d['b'])
            if b == 'ply': continue
            t = TRIM if b == 'paper' else (.50, .36, .26) if b == 'plank' else shade(mat(m)[1], .72); lay = 'plain' if b == 'paper' else 'grain'; frame_(w_, jamb(d, w_), *u, y0, y1, .10, 0, .03, lay, t, False)
        lined(d, 'grain', (.86, .72, .54) if 'ply' in d['m'] else (.52, .38, .28)); return
    if k in 'ws':
        green, sun = d.get('green'), d.get('sun')
        if k == 'w':
            t = (.24, .42, .34) if green else (.95, .94, .90) if 'ply' in d['m'] or 'paper' in d['m'] else (.50, .36, .26) if 'plank' in d['m'] else (.93, .92, .88); glazing(d, t, 2 if d.get('sash') else 1)
            for w_ in fro(d):
                m = sidecol(d, w_).split('.')[0]; u = uu(w_, d['a'], d['b']); a = jamb(d, w_)
                if m == 'ply': continue
                frame_(w_, a, *u, y0, y1, .10 if W_ < 4 else .12, 0, .035, 'plain' if sum(t) > 2 else 'grain', t, False); brd(w_, a, u[0] - .14, u[1] + .14, y0 - .10, y0 - .02, 0, .12, 'plain' if sum(t) > 2 else 'grain', t, 'lrtb')
                if d.get('sash') and m in ('plank',): [shutter(w_, a, x, x + W_*.42, y0, y1) for x in (u[0] - .12 - W_*.42, u[1] + .12)]
            return
        t = {'diner': (.80, .82, .84), 'cinema': (.80, .62, .32), 'market': (.86, .87, .88), 'canteen': (.70, .73, .74)}.get(o, (.72, .74, .76)); glazing(d, t, 0)
        for w_ in fro(d): frame_(w_, jamb(d, w_), *uu(w_, d['a'], d['b']), y0, y1, .07, 0, .03, 'metal', t)
        return
    if k == 'a': return arch(d)
    if d.get('swing'): # the two small doors of a saloon, half open
        lined(d, 'grain', (.44, .30, .21))
        for w_ in fro(d): frame_(w_, jamb(d, w_), *uu(w_, d['a'], d['b']), y0, y1, .14, 0, .04, 'grain', (.44, .30, .21), False)
        with inframe(d):
            for sg in (-1, 1):
                with at(sg*(W_/2 - .04), .62, 0, sg*-.9):
                    w = W_/2 - .12; x = -sg*w/2; frame_('+z', .02, x - w/2 + .09, x + w/2 - .09, .1, 1.05, .09, -.045, 0, 'grain', (.56, .38, .26)); frame_('-z', -.02, -x - w/2 + .09, -x + w/2 - .09, .1, 1.05, .09, -.045, 0, 'grain', (.56, .38, .26)); [bx(x, .12 + i*.115, 0, w - .18, .10, .02, 'grain', (.62, .43, .30), 0) for i in range(8)]
        return
    if d.get('vault'): # a round door of steel, wide open
        for w_ in fro(d): u = uu(w_, d['a'], d['b']); frame_(w_, jamb(d, w_), *u, y0, y1, .24, 0, .09, 'metal', (.52, .55, .58), False); [bulbless(w_, jamb(d, w_), u, y1, .24)]
        with inframe(d):
            with at(W_/2 + .16, 1.28, .34, -1.9):
                with at(-1.05, 0, 0, 0, 'z'): lathe(0, 0, [(1.18, -.20), (1.18, -.06), (1.02, .0), (1.02, .10), (.86, .16)], 'metal', (.62, .65, .68), 20, 5.); disc(0, .16, 0, .86, 'metal', (.74, .77, .80), 20); lathe(0, 0, [(.16, .16), (.13, .34), (0, .36)], 'metal', BRASS, 10)
        return
    if d.get('barn'): # two big doors of planks, folded back against the wall
        t = (.62, .24, .20) if d.get('gable') else (.46, .34, .25)
        for w_ in fro(d):
            u = uu(w_, d['a'], d['b']); a = jamb(d, w_); m = sidecol(d, w_); frame_(w_, a, *u, y0, y1, .16, 0, .05, 'grain', shade(t, .8), False)
            if d.get('gable') and w_ == '-z' or not d.get('gable') and o == 'ship' and w_ == '-z':
                for x in (u[0] - .2 - W_/2, u[1] + .2): barnleaf(w_, a, x, x + W_/2, .05, y1 - .05, t)
        return
    if d.get('lock'): # the round doors of the moon base
        t = (.90, .91, .92)
        for w_ in fro(d):
            u = uu(w_, d['a'], d['b']); a = jamb(d, w_); m = sum(u)/2; frame_(w_, a, *u, 0, y1, .20, 0, .10, 'panel', t, False); n = 8
            for i in range(n): brd(w_, a, u[0] - .20 + (W_ + .4)*i/n, u[0] - .20 + (W_ + .4)*(i + 1)/n, y1 + .20, y1 + .30, 0, .115, 'metal', HAZ if i % 2 else (.12, .12, .13), 'tb')
            for x in (u[0] - .10, u[1] + .10): brd(w_, a, x - .025, x + .025, .9, 1.6, .10, .125, 'plain', (.45, .95, 1.), 'lrtb', g=230)
            for sg, x in ((1, u[0]), (-1, u[1])): c = .42; ds = .06; P3 = [spot(w_, a, x, y1, ds), spot(w_, a, x, y1 - c, ds), spot(w_, a, x + sg*c, y1, ds)]; flat(P3 if sg > 0 else P3[::-1], 'panel', shade(t, .9), 5.); P4 = [spot(w_, a, x, y1 - c, ds), spot(w_, a, x, y1 - c, -d['t']/2), spot(w_, a, x + sg*c, y1, -d['t']/2), spot(w_, a, x + sg*c, y1, ds)]; flat(P4 if sg > 0 else P4[::-1], 'panel', shade(t, .8), 5.)
        lined(d, 'panel', shade(t, .85), .03); return
    if d.get('curtain'):
        with inframe(d):
            c = (.52, .12, .19) if o == 'cinema' else (.40, .20, .58); pipe([(-W_/2 - .1, y1 - .06, .0), (W_/2 + .1, y1 - .06, .0)], .025, 'metal', BRASS, 6)
            for a, b in ((-W_/2, -W_/2 + .30), (W_/2 - .30, W_/2)): curtain(a, b, .03, y1 - .05, 0., c, .05, .13)
        return
    if d.get('roller'): # the shutter of the garage, rolled up
        out = fro(d)[1] if d['way'] == 'x' and d['at'] < 0 and False else None
        for w_ in fro(d): u = uu(w_, d['a'], d['b']); frame_(w_, jamb(d, w_), *u, 0, y1, .14, 0, .06, 'metal', (.92, .72, .20) if 'yellow' in sidecol(d, w_) else (.36, .38, .42), False)
        with inframe(d): bx(0, y1 - .34, 0, W_ - .04, .34, .12, 'ribs', (.74, .76, .78), 0, under=True); bx(0, y1 - .40, 0, W_ - .06, .07, .16, 'rubber' if False else 'plain', (.14, .14, .15), .02, under=True)
        return
    if d.get('strips'): # a curtain of clear strips into the cold store
        lined(d, 'metal', (.80, .82, .84), .04)
        with inframe(d):
            n = round(W_/.22)
            for i in range(n):
                x = -W_/2 + W_*(i + .5)/n
                if abs(x) < W_*.24: continue
                z = .02*(i % 2); pane([(x - .11, .08, z), (x + .11, .08, z), (x + .11, y1 - .06, z), (x - .11, y1 - .06, z)], (.72, .80, .82)); pane([(x + .11, .08, z), (x - .11, .08, z), (x - .11, y1 - .06, z), (x + .11, y1 - .06, z)], (.72, .80, .82))
            pipe([(-W_/2, y1 - .07, 0), (W_/2, y1 - .07, 0)], .03, 'metal', (.8, .82, .84), 6)
        return
    if d.get('trim') == 'skirt' or d.get('pic') or d.get('flat'): return # sawn out of the wall
    if o in ('giant',): lined(d, 'grain', shade(OAK, 1.1), .06); return
    if o == 'temple':
        for w_ in fro(d): u = uu(w_, d['a'], d['b']); a = jamb(d, w_); [brd(w_, a, x, x + .34, y0, y1 + .02, 0, .10, 'stone', (.88, .78, .58), 'lrt') for x in (u[0] - .34, u[1])]; brd(w_, a, u[0] - .50, u[1] + .50, y1, y1 + .36, 0, .16, 'stone', (.90, .80, .60), 'lrtb')
        return
    for w_ in fro(d):
        m = sidecol(d, w_); b = m.split('.')[0]; u = uu(w_, d['a'], d['b'])
        if b in ('ply',) or W_ > 7: continue
        t = TRIM if b == 'paper' else (.60, .44, .32) if b in ('grain', 'plank', 'wood') else shade(mat(m)[1], .74) if b != 'plain' else (.80, .30, .52) if o == 'diner' else (.5, .5, .5); frame_(w_, jamb(d, w_), *u, y0, y1, .10, 0, .03, 'plain' if b != 'grain' else 'grain', t, y0 > .3)
def bulbless(w_, a, u, y1, b): # bolts around a door of steel
    with size(.1):
        for x in (u[0] - b/2, u[1] + b/2): [brd(w_, a, x - .035, x + .035, y - .035, y + .035, .09, .115, 'metal', (.80, .82, .84), 'lrtb') for y in np.linspace(.3, y1 + b/2, 6)]
def barnleaf(w_, a, u0, u1, v0, v1, t):
    n = max(3, round((u1 - u0)/.24))
    for i in range(n): p = u0 + (u1 - u0)*i/n; brd(w_, a, p + .006, p + (u1 - u0)/n - .006, v0, v1, 0, .05, 'plank', shade(t, .92 + .16*hs(p, v1)), 'lrt')
    for v in (v0 + .1, (v0 + v1)/2 - .1, v1 - .3): brd(w_, a, u0 + .03, u1 - .03, v, v + .2, .05, .09, 'grain', (.93, .90, .84), 'lrtb')
def shutter(w_, a, u0, u1, v0, v1):
    t = (.24, .40, .36); frame_(w_, a, u0 + .05, u1 - .05, v0 + .05, v1 - .05, .05, 0, .045, 'grain', t); rect(w_, a + (.012 if w_[0] == '+' else -.012), u0 + .05, u1 - .05, v0 + .05, v1 - .05, 'grain', shade(t, .7), 5.)
    with size(.1): [brd(w_, a, u0 + .05, u1 - .05, v, v + .05, .012, .035, 'grain', t, 'tb') for v in np.arange(v0 + .1, v1 - .1, .10)]
def glazing(d, t, kind): # the pane, and the bars in front of it. 0: a shop, 1: a cross, 2: two sashes with six panes
    W_, H_ = d['b'] - d['a'], d['y1'] - d['y0']; lay = 'plain' if sum(t) > 2.2 else 'metal' if kind == 0 else 'grain'
    with inframe(d, d['y0']):
        c = (.50, .60, .66); pane([(-W_/2, 0, .012), (W_/2, 0, .012), (W_/2, H_, .012), (-W_/2, H_, .012)], c); pane([(W_/2, 0, -.012), (-W_/2, 0, -.012), (-W_/2, H_, -.012), (W_/2, H_, -.012)], c); b = .045
        for x in (-W_/2 + b/2, W_/2 - b/2): bx(x, 0, 0, b, H_, .07, lay, t, 0, rot=1)
        for y in (0, H_ - b): bx(0, y, 0, W_ - 2*b, b, .07, lay, t, 0, under=True)
        if kind == 0:
            n = max(1, round(W_/2.0)); [bx(-W_/2 + W_*i/n, b, 0, .05, H_ - 2*b, .07, lay, t, 0, rot=1) for i in range(1, n)]; 
            if H_ > 1.9: bx(0, H_ - .5, 0, W_ - 2*b, .04, .06, lay, t, 0, under=True)
        elif kind == 1:
            n = max(1, round(W_/1.0)); m = max(1, round(H_/1.0)); [bx(-W_/2 + W_*i/n, b, 0, .035, H_ - 2*b, .05, lay, t, 0, rot=1) for i in range(1, n)]; [bx(0, H_*i/m - .018, 0, W_ - 2*b, .035, .05, lay, t, 0, under=True) for i in range(1, m)]
        else:
            bx(0, H_/2 - .03, 0, W_ - 2*b, .06, .08, lay, t, 0, under=True); n = max(2, round(W_/.6)); [bx(-W_/2 + W_*i/n, b, 0, .028, H_ - 2*b, .045, lay, t, 0, rot=1) for i in range(1, n)]; [bx(0, H_*q - .014, 0, W_ - 2*b, .028, .045, lay, t, 0, under=True) for q in (.25, .75)]
def arch(d): # its upper corners are round
    W_, y1, T_ = d['b'] - d['a'], d['y1'], d['t']; r = W_/2; n = 10; o = of(d); t = TRIM if o != 'giant' else (.60, .43, .31); lay = 'plain' if o != 'giant' else 'grain'; h = min(r, y1*.42); yc = y1 - h; m = d['m']; pts = [(-r*math.cos(PI*i/n), yc + h*math.sin(PI*i/n)) for i in range(n + 1)]
    with inframe(d):
        for sg, w_ in ((1, fro(d)[0] if d['way'] == 'x' else '+x'), (-1, '-')):
            z = sg*T_/2; side_ = ('+z' if sg > 0 else '-z') if d['way'] == 'x' else ('+x' if sg > 0 else '-x'); lay2, t2 = mat(sidecol(d, side_)); q = [p if sg > 0 else (-p[0], p[1]) for p in (pts if sg > 0 else pts)]
            for i in range(n):
                (xa, ya), (xb, yb) = pts[i], pts[i + 1]; e = [(xa, ya, z), (xb, yb, z), (xb, y1, z), (xa, y1, z)]; flat(e if sg > 0 else e[::-1], lay2, t2, 5.) # the corner above the arch
                k = 1.0 + .11/r; A, B = [(x*k, yc + (y - yc)*(1 + .11/h)) for x, y in ((xa, ya), (xb, yb))]; f = z + sg*.03; e = [(xa, ya, f), (xb, yb, f), (*B, f), (*A, f)]; flat(e if sg > 0 else e[::-1], lay, t, 5.); e = [(*A, f), (*B, f), (*B, z), (*A, z)]; flat(e if sg > 0 else e[::-1], lay, shade(t, .9), 4.)
            for x in (-r - .055, r + .055): bx(x, 0, z + sg*.015, .11, yc, .03, lay, t, 0)
        for i in range(n): (xa, ya), (xb, yb) = pts[i], pts[i + 1]; flat([(xa, ya, -T_/2 - .03), (xb, yb, -T_/2 - .03), (xb, yb, T_/2 + .03), (xa, ya, T_/2 + .03)][::-1], lay, shade(t, .92), 5.)
def bigdoor(d): # the way in for lorries: a frame of steel, the leaf stands beside it on rails
    W_, y1, T_ = d['b'] - d['a'], d['y1'], d['t']; out = outside(d); w_ = [w for w in fro(d) if (1 if w[0] == '+' else -1) == out][0]; in_ = UP[w_]; u = uu(w_, d['a'], d['b']); a = jamb(d, w_); c = HALL.get(d.get('hall'), (.4, .4, .4)); lined(d, 'metal', (.30, .31, .33), .06)
    for q, e in ((w_, .10), (in_, .06)):
        v = uu(q, d['a'], d['b']); b = jamb(d, q); n = 11
        for x0, x1 in ((v[0] - .26, v[0]), (v[1], v[1] + .26)):
            for i in range(n): brd(q, b, x0, x1, y1*i/n, y1*(i + 1)/n, 0, e, 'metal', HAZ if i % 2 else (.13, .13, .14), 'lr' + ('t' if i == n - 1 else ''))
        brd(q, b, v[0] - .26, v[1] + .26, y1, y1 + .26, 0, e, 'metal', (.30, .31, .33), 'lrtb')
    # which side has room for the leaf? The one that is not near the corner of the hall
    H0, H1 = [(h['x0'], h['x1']) if d['way'] == 'x' else (h['z0'], h['z1']) for h in M['DECOR'] if h['n'] == 'hall' and h['of'] == d['of']][0]; L_ = W_ + .5; left = d['a'] - .3 - L_ > H0 + .2; right = d['b'] + .3 + L_ < H1 - .2; free = lambda p, q_: not any(h['n'] == 'hole' and h['of'] == d['of'] and h['way'] == d['way'] and abs(h['at'] - d['at']) < .1 and h is not d and h['a'] < q_ and h['b'] > p for h in M['DECOR'])
    side_ = 'l' if left and free(d['a'] - .3 - L_, d['a'] - .3) else 'r' if right and free(d['b'] + .3, d['b'] + .3 + L_) else 'l' if left else 'r'; lo, hi = (d['a'] - .3 - L_, d['a'] - .3) if side_ == 'l' else (d['b'] + .3, d['b'] + .3 + L_); v = uu(w_, lo, hi); rail = uu(w_, min(lo, d['a'] - .3), max(hi, d['b'] + .3))
    brd(w_, a, rail[0], rail[1], y1 + .34, y1 + .50, .06, .32, 'metal', (.26, .27, .29), 'lrtb'); n = 5; m = 4; hh = y1 + .10
    for i in range(n):
        for q0, q1, cc, l2 in ((.12, 1.2, (.30, .31, .33), 'panel'), (1.2, hh - .9, c, 'panel'), (hh - .9, hh, shade(c, .86), 'panel')): p0, p1 = v[0] + (v[1] - v[0])*i/n, v[0] + (v[1] - v[0])*(i + 1)/n; rect(w_, a + (.24 if w_[0] == '+' else -.24), p0, p1, q0, q1, l2, cc, 4.)
    for x in np.linspace(v[0], v[1] - .12, n + 1): brd(w_, a, x, x + .12, .12, hh, .24, .29, 'metal', shade(c, .8), 'lr')
    for y in (.12, 1.2, hh - .9, hh - .12): brd(w_, a, v[0], v[1], y, y + .12, .24, .30, 'metal', shade(c, .8), 'tb')
    brd(w_, a, v[0], v[1], .12, hh, .10, .24, 'metal', shade(c, .6), 'lrtb', front=False)
    for x in (v[0] + .7, v[1] - .7): brd(w_, a, x - .09, x + .09, hh - .06, y1 + .44, .16, .30, 'metal', (.62, .64, .66), 'lrtb')
    # a lamp that says whether they are filming
    x = sum(u)/2; brd(w_, a, x - .30, x + .30, y1 + .62, y1 + 1.12, 0, .16, 'metal', (.20, .21, .22), 'lrtb'); brd(w_, a, x - .22, x + .22, y1 + .70, y1 + 1.04, .16, .26, 'plain', (1., .22, .16), 'lrtb', g=255)

# ---------------------------------------------------------------- the halls themselves
def halls(d):
    x0, x1, z0, z1, no = d['x0'], d['x1'], d['z0'], d['z1'], d['no']; name = {'Props': 'prophouse', 'Workshop': 'workshop'}.get(no, f'num{no}'); c = HALL.get(no, (.4, .4, .4)); word = isinstance(no, str)
    for way, w_, a, lo, hi in (('n', '-z', z0, -x1, -x0), ('s', '+z', z1, x0, x1), ('w', '-x', x0, z0, z1), ('e', '+x', x1, -z1, -z0)):
        big = [e for e in d.get('big', ()) if e[0] == way]; mid_ = (lo + hi)/2; doors = [(uu(w_, h['a'], h['b'])) for h in M['DECOR'] if h['n'] == 'hole' and h['of'] == d['of'] and h.get('hall') and h['way'] == ('x' if way in 'ns' else 'z') and abs(h['at'] - a) < .6]
        for p in ([mid_ + k*(hi - lo)*.29 for k in (-1, 1)] if not word else [mid_]):
            w, h = (4.4, 4.4) if not word else (15., 2.3); y = 6.1 if not word else 6.2
            if y - h/2 < 6.1 and any(e[0] - 6.3 < p + w/2 and e[1] + 6.3 > p - w/2 and e[1] - e[0] > 3 for e in doors): h *= .5; w *= .5 if not word else .66; y = 7.
            brd(w_, a, p - w/2, p + w/2, y - h/2, y + h/2, 0, .05, 'plain', c if not word else (.96, .94, .88), 'lrtb'); art(w_, a, p - w/2 + .08, p + w/2 - .08, y - h/2 + .08, y + h/2 - .08, name, .055, 30)
        with size(.2): # downpipes and a ladder
            for p in (lo + .5, hi - .5): S3 = [spot(w_, a, p, y, .14) for y in (.2, 10.3)]; pipe(S3, .07, 'metal', (.36, .37, .40), 6)
        # a ledge of light along the wall: boxes for cables
        for p in (lo + 3.4, hi - 3.4):
            if all(not (e[0] - .8 < p < e[1] + .8) for e in doors): brd(w_, a, p - .4, p + .4, 1.3, 2.2, 0, .22, 'metal', (.50, .52, .50), 'lrtb')
    # the gable: the name of the firm nowhere, only vents on the roof
    for i in range(3): x = x0 + (x1 - x0)*(i + 1)/4; bx(x, 11., (z0 + z1)/2, 2.2, 1.1, 2.2, 'metal', (.42, .43, .46), .08)
def backdrops(d): # painted cloth on a frame, in front of its boards
    d = {**d, **{'e': dict(x1=d['x1'] + .03), 'w': dict(x0=d['x0'] - .03), 's': dict(z1=d['z1'] + .03), 'n': dict(z0=d['z0'] - .03)}[d['look']]}
    b = dict(x0=d['x0'], x1=d['x1'], y0=d['y0'], y1=d['y1'], z0=d['z0'], z1=d['z1']); w_ = {'e': '+x', 'w': '-x', 's': '+z', 'n': '-z'}[d['look']]; a = {'e': d['x1'], 'w': d['x0'], 's': d['z1'], 'n': d['z0']}[d['look']]; u = uu(w_, *((d['z0'], d['z1']) if w_[1] == 'x' else (d['x0'], d['x1']))); scene_(w_, a, u[0], u[1], d['y0'], d['y1'], d['pic'], d['y1'] - d['y0']); brd(w_, a, u[0] - .1, u[1] + .1, d['y1'], d['y1'] + .14, -.1, .06, 'metal', (.2, .2, .22), 'lrtb')

# ---------------------------------------------------------------- the lamps themselves: only the housing, the light is made in bake.py
def lampbodies():
    for l in M['LAMPS']:
        x, y, z = l['x'], l['y'], l['z']; k = l['c']; c = LIGHT.get(k, WARM); o = PL[l['of']]
        if l.get('rig') or l.get('look') in ('sun', 'desk'):
            if l.get('look') == 'desk': continue
            tx, ty, tz = l['to']; a = math.atan2(tx - x, tz - z); p = math.atan2(ty - y, math.hypot(tx - x, tz - z)); big = l.get('look') == 'sun'; r = .62 if big else .30
            if y < 9.4: pipe([(x, y, z), (x, 9.4, z)], .03, 'metal', (.2, .2, .22), 5, cap=False)
            with at(x, y, z, a):
                with at(0, 0, 0, 0, None, 1., -p): 
                    with at(0, 0, -.1, 0, 'z'): lathe(0, 0, [(r*.5, -r*.8), (r, 0), (r*1.04, r*.35)], 'metal', (.16, .16, .18), 14, 5.); disc(0, r*.32, 0, r*.98, 'plain', c, 14, g=255)
                    for sg in (-1, 1): bx(sg*(r + .05), -.08, -.05, .03, .5, .16, 'metal', (.3, .3, .32), 0)
        elif l.get('panel'):
            w = min(l.get('s', 1.), 1.6); w = max(w, .5)*1.0; top_ = floorabove(x, y, z); lie = top_ is not None and top_ - y < .8; y1 = top_ if lie else y + .1
            bx(x, y1 - .07, z, w + .1, .07, max(.3, w*.36) + .1, 'metal', (.86, .87, .88), 0, under=True); glow(x, y1 - .075, z, w, .012, max(.3, w*.36), c, 255)
        elif l.get('hang'):
            top_ = floorabove(x, y, z); r = .17 if o not in ('tv', 'work', 'canteen') else .24; pipe([(x, y + .22, z), (x, min(top_ or y + 2.6, y + 6.), z)], .009, 'plain', (.08, .08, .09), 4, cap=False); t = {'creek': (.30, .24, .20), 'diner': (.82, .24, .20), 'cinema': (.86, .66, .34), 'ship': (.32, .26, .20), 'manor': (.86, .66, .34), 'work': (.22, .42, .36), 'props': (.22, .42, .36), 'camp': (.90, .62, .30)}.get(o, (.24, .25, .28))
            with at(x, y, z): lathe(0, 0, [(r, -.02), (r*.86, .08), (r*.30, .18), (.03, .24)], 'metal', t, 12, 5.); lathe(0, 0, [(r*.30, .17), (r*.84, .075), (r*.97, -.02)][::1], 'plain', (.95, .92, .86), 12, 4., g=60); bulb(0, .02, 0, .06, c)
        elif l.get('film'):
            a = math.atan2(l['to'][0] - x, l['to'][2] - z)
            with at(x, y, z, a): bx(0, -.24, -.35, .44, .48, .8, 'metal', (.18, .19, .21), .04, under=True); glow(0, 0, .07, .16, .16, .03, c)
        elif l.get('street') and not l.get('pole'): pass # d_streetlamp and its likes draw it
        elif l.get('safe'): # a small lamp on the wall that never goes out
            n = nearwall(x, y, z)
            if n:
                w_, a = n; u = {'x': -z if w_[0] == '+' else z, 'z': x if w_[0] == '+' else -x}[w_[1]]; brd(w_, a, u - .14, u + .14, y - .10, y + .10, 0, .10, 'metal', (.24, .26, .28), 'lrtb'); brd(w_, a, u - .10, u + .10, y - .07, y + .05, .10, .15, 'plain', c, 'lrtb', g=255)
        else: # a bulb somewhere: a small globe
            n = nearwall(x, y, z, .7)
            if n and l.get('s', 1) < .5: w_, a = n; u = {'x': -z if w_[0] == '+' else z, 'z': x if w_[0] == '+' else -x}[w_[1]]; brd(w_, a, u - .05, u + .05, y - .10, y + .06, 0, .06, 'metal', BRASS, 'lrtb'); lathe(*[spot(w_, a, u, y, .16)[i] for i in (0, 2)], [(.05, y - .07), (.12, y + .10)], 'fabric', (.98, .90, .74), 10, 5., g=150)
def floorabove(x, y, z): # the ceiling above a lamp
    b = None
    for s in GRID.get((int((x + 200)//CELL), int((z + 200)//CELL)), ()):
        if s['x0'] - .01 <= x <= s['x1'] + .01 and s['z0'] - .01 <= z <= s['z1'] + .01 and s['k'] == 'b' and s['y0'] > y - .05 and not s.get('thinly'): b = s['y0'] if b is None else min(b, s['y0'])
    return b
def nearwall(x, y, z, e=.6):
    best = None
    for s in near(x - e, x + e, z - e, z + e):
        if s['k'] != 'b' or not s['y0'] <= y <= s['y1'] or s.get('a') or s['soft']: continue
        for w_, a, d_, ok in (('+x', s['x1'], x - s['x1'], s['z0'] <= z <= s['z1']), ('-x', s['x0'], s['x0'] - x, s['z0'] <= z <= s['z1']), ('+z', s['z1'], z - s['z1'], s['x0'] <= x <= s['x1']), ('-z', s['z0'], s['z0'] - z, s['x0'] <= x <= s['x1'])):
            if ok and -.05 <= d_ < e and (best is None or d_ < best[0]): best = (d_, w_, a)
    return best and best[1:]
LIGHT = dict(gold=(1., .74, .38), warm=(1., .82, .56), fire=(1., .56, .22), safe=(1., .92, .78), cool=(.72, .88, 1.), moon=(.66, .78, 1.), violet=(.70, .40, 1.), pink=(1., .40, .72), day=(1., .97, .92), orange=(1., .58, .20), leaf=(.62, 1., .52), cyan=(.36, .92, 1.), sodium=(1., .66, .28), amber=(1., .70, .26), green=(.40, 1., .56), red=(1., .24, .18), wine=(.86, .16, .30), fluo=(.86, 1., .94))

# ---------------------------------------------------------------- the town around the lot, and the hill with the name of the studio
STROKES = dict(N=((0, 0, 0, 1), (.7, 0, .7, 1), (0, 1, .7, 0)), I=((.35, 0, .35, 1),), G=((0, 0, 0, 1), (0, 1, .7, 1), (0, 0, .7, 0), (.7, 0, .7, .5), (.38, .5, .7, .5)), H=((0, 0, 0, 1), (.7, 0, .7, 1), (0, .5, .7, .5)), T=((0, 1, .7, 1), (.35, 0, .35, 1)), J=((.7, 0, .7, 1), (0, 0, .7, 0), (0, 0, 0, .34)), A=((0, 0, 0, 1), (.7, 0, .7, 1), (0, 1, .7, 1), (0, .48, .7, .48)), R=((0, 0, 0, 1), (0, 1, .7, 1), (.7, .52, .7, 1), (0, .52, .7, .52), (.3, .52, .7, 0)))
def beyond():
    r = np.random.default_rng(31); dark = (.36, .37, .44)
    for x0, x1, z0, z1 in ((-420, 420, -300, -110.6), (-420, 420, 110.6, 300), (-420, -110.6, -110.6, 110.6), (110.6, 420, -110.6, 110.6)): rect('+y', -.06, x0, x1, -z1, -z0, 'concrete', dark, .3, size=30.)
    for side, w_ in enumerate(('+z', '-z', '+x', '-x')): # north, south, west and east of it. They look towards the lot
        for row, (d0, d1, hs2) in enumerate(((124, 134, (7, 9, 9, 12, 14)), (150, 168, (15, 20, 26, 33, 42)))):
            u = -178. - 10*row
            while u < 178 + 10*row:
                w = r.uniform(13, 27); h = float(r.choice(hs2)); a = -r.uniform(d0, d1); dp = r.uniform(12, 18); q = int(r.integers(0, 4)); j = r.uniform(.42, .72); sg = 1 if w_[0] == '+' else -1; gap = r.uniform(.5, 5) if r.random() < .7 else r.uniform(9, 16)
                if side == 0 and row == 1 and -70 < u < 60: h = min(h, 14.) # the hill behind them is to be seen
                f = sorted((sg*u, sg*(u + w))) if w_[1] == 'z' else sorted((-sg*u, -sg*(u + w))); t = (j, j, j*1.08); sh = {0: 30., 1: 24., 2: 21., 3: 34.}[q]
                quarter_(w_, sg*a, f[0], f[1], 0, h, 'city', q, 17., sh, t, 120, .4, f[0]); W2 = {'z': ('+x', '-x'), 'x': ('+z', '-z')}[w_[1]]; c0, c1 = (sg*a, sg*(a - dp)); lo, hi = sorted((c0, c1)); u0, u1 = u, u + w
                for ww in W2:
                    s2 = 1 if ww[0] == '+' else -1; at_ = u1 if s2 > 0 else u0
                    v = (lo, hi) if ww in ('+z', '-x') else (-hi, -lo); quarter_(ww, at_, v[0], v[1], 0, h, 'city', q, 17., sh, shade(t, .8), 120, .3, v[0])
                X = (u0, u1, lo, hi) if w_[1] == 'z' else (lo, hi, u0, u1); rect('+y', h, X[0], X[1], -X[3], -X[2], 'concrete', shade(dark, .8), .3, size=10.)
                if r.random() < .55: k = r.uniform(2, 4); mx, mz = X[0] + (X[1] - X[0])*r.uniform(.3, .7), X[2] + (X[3] - X[2])*r.uniform(.3, .7); block(mx - k, mx + k, h, h + r.uniform(2, 4), mz - k*.7, mz + k*.7, 'concrete', shade(dark, 1.2), .3, '+x-x+z-z+y')
                if h > 30: glow(X[0] + 2, h + .8, X[2] + 2, .9, .9, .9, (1., .16, .12), 254)
                u += w + gap
    # the hill, far behind the first hall
    n = 40; H_ = [8 + 40*math.exp(-((i - 18)/9.)**2) + 9*math.sin(i*.9) + 5*math.sin(i*2.3 + 1) for i in range(n + 1)]; X = lambda i: -330 + 660*i/n; g = (.17, .21, .22)
    for i in range(n):
        for (z0, k0), (z1, k1) in (((-196, 0), (-232, .45)), ((-232, .45), (-262, 1.))): flat([(X(i), max(-1, H_[i]*k0 - 1), z0), (X(i + 1), max(-1, H_[i + 1]*k0 - 1), z0), (X(i + 1), H_[i + 1]*k1, z1), (X(i), H_[i]*k1, z1)], 'moss', shade(g, .85 + .3*hs(i, k0)), .3, size=26.)
    x = -58.; k = 10.5
    for ch in 'NIGHTJAR': # letters as high as a house, with lamps at their feet
        b = 25 + 2.4*math.sin(x*.11); z = -231.5; wd = .7 if ch != 'I' else .3; e = .085
        for a0, b0, a1, b1 in STROKES[ch]:
            if ch == 'I': a0 = a1 = .15
            p0, p1 = np.array([x + a0*k, b + b0*k]), np.array([x + a1*k, b + b1*k]); d = p1 - p0; l = np.linalg.norm(d); d /= l; o = np.array([-d[1], d[0]])*e*k; p0 -= d*e*k; p1 += d*e*k; q = [p0 - o, p1 - o, p1 + o, p0 + o]; flat([(float(v[0]), float(v[1]), z) for v in q], 'plain', (.98, .95, .88), .4, g=150)
        x += (wd + .34)*k

# ---------------------------------------------------------------- everything, one after the other
FUN = 'shelf counter kitchen vanity fire fridge deli till stand bench paintbench judges news diningtable bed bath bars fence gable forge tank edge tray bigbook ruler lampfoot mug toyblock tent tower viaduct bridge hill rim boulder leg lander ladder tube tier inn cliff ropebridge column lintel trunk awning stall marquee lift podium mast gang quay lighthouse grate mesh pillar basin grand basinrim pylon gatesign arm towerleg container truckbed ramp buffet firering camperlid'.split()
OWN_ = dict(rail=rails, walk=walk, roof=roof, kerb=kerb, pave=pave, lid=lids, board=boards, post=posts)
WHO, OWN, BAD = {}, [], []
STAY = {'beyond', 'd_streetlamp', 'd_lantern', 'd_harbourlamp', 'd_beacon', 'lighthouse', 'd_guard', 'd_brazier', 'd_campfire', 'firering'} # their light never goes out
def draw_solid(s):
    if s['m'] in ('none', 'glass') or s.get('art') == 0 or s.get('wagon') or s.get('cover') or s.get('base'): return None
    if s.get('top') and not s.get('wall'): top_(s); return 'top'
    if s.get('round'): round__(s); return 'round'
    if s.get('booth') not in (None, 0): booth(s); return 'booth'
    for k in FUN:
        if s.get(k) not in (None, 0, False) or (k in ('tower', 'bigbook') and s.get(k) == 0): globals()[k](s); return k
    for k, f in OWN_.items():
        if s.get(k) not in (None, 0, False): f(s); return k
    if s['k'] == 'r': ramps(s); return 'ramps'
    if s.get('wall') or s.get('way') or s.get('hall'):
        if s['k'] == 'c': posts(s); return 'post'
        walls(s); return 'wall'
    if s['k'] == 'c': posts(s); return 'post'
    boxes(s); return 'box'
def step(kind, f, *a): # draws one thing, remembers whose triangles they are; a mistake is told but does not stop everything
    n0, p0, q = len(IX), len(P), list(NOW)
    try: kind = f(*a) or kind
    except Exception as e:
        import traceback; BAD.append((kind, repr(e), traceback.extract_tb(e.__traceback__)[-1].lineno, traceback.extract_tb(e.__traceback__)[-1].name, str(a)[:160])); NOW[:] = q
    WHO[kind] = WHO.get(kind, 0) + len(IX) - n0; OWN.extend([kind]*(len(IX) - n0)); on = kind in STAY
    for i in range(p0, len(P)):
        if GL[i]: GL[i] = (GL[i] & 254) if on else (GL[i] | 1) # an odd number: this light goes out when the place closes
def only(d): # PLACES=diner,cinema: only these, for a quick look
    w = os.environ.get('PLACES'); return not w or of(d) in w.split(',')
def build():
    for s in S:
        if only(s): step(s['m'], draw_solid, s)
    for d in M['DECOR']:
        if not only(d): continue
        n = d['n']
        if n == 'hole': step('hole', holes, d)
        elif n == 'hall': step('hall', halls, d)
        elif n == 'backdrop': step(n, backdrops, d)
        elif 'd_' + n in globals(): step('d_' + n, globals()['d_' + n], d)
        else: BAD.append(('no drawing for ' + n,))
    step('floor', floors); step('streets', streets); step('stars', starpave); step('water', waters); step('lamps', lampbodies)
    if not os.environ.get('PLACES'): step('beyond', beyond)

# ---------------------------------------------------------------- only what somebody can ever see: rays from many places in all directions, and rays to every face from the places next to it (as in the city of No Respawn)
def look(job): # how far is the nearest eye that sees each face? (inf: nobody)
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    seed, cells, name = job; z = np.load(name); V, T, eyes, lead, mate = [z[k] for k in ('V', 'T', 'eyes', 'lead', 'mate')]; sc = rs.EmbreeScene(robust=True); TriangleMesh(sc, V, T); r = np.random.default_rng(seed); near_ = np.full(len(T), np.inf, np.float32); back, bn = np.zeros(len(T), np.int32), np.full(len(T), np.inf, np.float32); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; N = np.cross(b - a, c - a); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
    for _ in range(int(os.environ.get('RAYS', '22'))): # a million rays each time
        o = np.repeat(eyes[r.integers(0, len(eyes), 20000)], 50, 0); d = r.normal(size=o.shape).astype(np.float32)*(1, .6, 1); d = (d/np.linalg.norm(d, axis=1)[:, None]).astype(np.float32); h = sc.run(o, d, output=1); p, t = h['primID'], h['tfar']; ok = p >= 0; p, t = p[ok], t[ok]; f = (N[p]*d[h['primID'] >= 0]).sum(1); ok = f < 0; np.minimum.at(near_, p[ok], t[ok]); ok = (f > .03) & (t < 50); np.add.at(back, p[ok], 1); np.minimum.at(bn, p[ok], t[ok])
    W = np.array([[.34, .33, .33], [.8, .1, .1], [.1, .8, .1], [.1, .1, .8], [.45, .45, .1], [.1, .45, .45]], np.float32); high = eyes[np.argsort(-eyes[:, 1])[:3000]]; O, D_, L_, I_ = [], [], [], []
    def ask():
        if not O: return
        o, d, l, i = np.concatenate(O), np.concatenate(D_), np.concatenate(L_), np.concatenate(I_); free = sc.run(o, d, dists=np.maximum(l - .05, .01).astype(np.float32), query='OCCLUDED') < 0; np.minimum.at(near_, i[free], l[free]); O.clear(); D_.clear(); L_.clear(); I_.clear()
    for (cx, cz), part in cells:
        q = np.hypot(eyes[:, 0] - cx, eyes[:, 2] - cz); C = []
        if max(abs(cx), abs(cz)) > 112: C = [eyes[r.integers(0, len(eyes), 600)], high[r.integers(0, len(high), 400)]]
        else:
            for e, f, n in ((0, 9, 700), (9, 20, 450), (20, 38, 260), (38, 70, 120), (70, 130, 60)): i = np.nonzero((q >= e) & (q < f))[0]; C.append(eyes[r.choice(i, n, replace=False)] if len(i) > n else eyes[i])
        C = np.concatenate(C)
        for i in np.array_split(part, max(1, len(part)//400)):
            i = np.concatenate([i, mate[i][mate[i] >= 0]]); k = r.integers(0, 6, (len(i), len(C))); w = W[k]; p = w[..., :1]*a[i][:, None] + w[..., 1:2]*b[i][:, None] + w[..., 2:]*c[i][:, None] + N[i][:, None]*.03; v = p - C[None]; l = np.sqrt((v*v).sum(-1)); f = -(v*N[i][:, None]).sum(-1) > .02; l_ = np.where(f, l, 1e9); o = np.argsort(l_, 1); m = o[:, :30]; more = o[np.arange(len(i))[:, None], r.integers(30, max(o.shape[1], 31), (len(i), 34)) % o.shape[1]]; m = np.concatenate([m, more], 1); g = np.take_along_axis(l_, m, 1); ok = (g < 1e8) & (g > .06); x, y = np.nonzero(ok); e = m[x, y]
            O.append(C[e].astype(np.float32)); L_.append(g[x, y]); D_.append((v[x, e]/g[x, y][:, None]).astype(np.float32)); I_.append(i[x])
        if sum(map(len, O)) > 1e6: ask()
    ask(); return near_, back, bn
def cull(ok_): # of every face: the distance of the nearest eye, and of the nearest one that sees it from behind. ok_: these are solid for the eye (no glass, no lattice)
    import multiprocessing as mp
    V = np.array(P, np.float32); T = np.array(IX, np.int32); far_ = (np.array(FAR) == 1) | ~ok_; eyes = np.array(json.load(open(OUT + 'eyes.json')), np.float32); no = np.full(len(T), -1); no[~far_] = np.arange((~far_).sum()); T_ = T[~far_]; two = np.zeros(len(T_), bool); two[:-1] = (T_[:-1, 0] == T_[1:, 0]) & (T_[:-1, 2] == T_[1:, 1]); mate = np.full(len(T_), -1); lead = []; i = 0
    while i < len(T_): # the two halves of a square share the answer
        lead.append(i)
        if two[i]: mate[i] = i + 1; mate[i + 1] = i; i += 1
        i += 1
    lead = np.array(lead); name = OUT + 'look.npz'; np.savez(name, V=V, T=T_, eyes=eyes, lead=lead, mate=mate); m = V[T_[lead]].mean(1); key = np.floor(m[:, [0, 2]]/6.).astype(int); o = np.lexsort((key[:, 1], key[:, 0])); lead, key = lead[o], key[o]; cut = np.nonzero(np.any(np.diff(key, axis=0) != 0, axis=1))[0] + 1; groups = [((float(k[0][0])*6 + 3, float(k[0][1])*6 + 3), l) for k, l in zip(np.split(key, cut), np.split(lead, cut))]; np.random.default_rng(2).shuffle(groups)
    with mp.get_context('spawn').Pool(4) as pool: o = pool.map(look, [(i, groups[i::4], name) for i in range(4)]); near_ = np.min([e[0] for e in o], 0); back = np.sum([e[1] for e in o], 0); bn = np.min([e[2] for e in o], 0)
    both = mate >= 0; near_[both] = np.minimum(near_[both], near_[mate[both]]); back[both] = np.maximum(back[both], back[mate[both]]); bn[both] = np.minimum(bn[both], bn[mate[both]]); bn[back < 8] = np.inf; out, behind = np.full(len(T), np.inf), np.full(len(T), np.inf); out[~far_] = near_; behind[~far_] = bn; out[~ok_] = 5.; os.remove(name); return out, behind

# ---------------------------------------------------------------- the maps of light: one with all details for each of the 16 places (and one for what lies outside), one coarse one for everything far away
def shelves(size, width): # packs rectangles into rows. Returns their corners and the height
    q = sorted(range(len(size)), key=lambda i: (-size[i][1], -size[i][0])); x = y = row = 0; at_ = np.zeros((len(size), 2), int)
    for i in q:
        w, h = size[i]
        if x + w > width: x = 0; y += row; row = 0
        row = max(row, h); at_[i] = (x, y); x += w
    return at_, y + row
def pack(C, D, pad=1, width=2048): # charts [w, h] with points a metre D. Corner, turned?, size
    n = np.maximum(1, np.ceil(C*D[:, None] - 1e-6)).astype(int) + 1; turn = (n[:, 1] > n[:, 0]) & (n[:, 1] > 24); m = np.where(turn[:, None], n[:, ::-1], n) + 2*pad; at_, high = shelves(m.tolist(), width); return at_ + pad, turn, n, high
SECTOR = lambda m: np.where(np.maximum(abs(m[:, 0]), abs(m[:, 1])) > 111.5, 16, np.clip(np.floor((m[:, 0] + 110)/55), 0, 3) + 4*np.clip(np.floor((m[:, 1] + 110)/55), 0, 3)).astype(int)
def once(E): # what was built twice in the same place and the same way round stays only once. Backs are marked: the same three corners the other way round
    P, T = E['pos'], E['idx'].astype(int); real = np.nonzero(E['cls'] > 0)[0]; m = P[T[real]]; n = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]; q = np.sort(np.round(m*1000).astype(np.int64)@np.array([4000037, 2003, 1]), 1); _, a, g = np.unique(q, axis=0, return_index=True, return_inverse=True); g = g.ravel(); way = ((n*n[a[g]]).sum(1) < 0).astype(int)
    _, b, h = np.unique(g*2 + way, return_index=True, return_inverse=True); no = np.arange(len(real)); extra = b[h.ravel()] != no; keep = np.ones(len(T), bool); keep[real[extra]] = False; back = np.zeros(len(T), bool); back[real] = (way == 1) & ~extra; front = np.full(len(T), -1); front[real] = np.where(way == 1, (np.cumsum(keep) - 1)[real[a[g]]], -1); E.update(idx=E['idx'][keep], cls=E['cls'][keep], back=back[keep], front=front[keep]); print('built twice', int((~keep).sum()), 'backs', int(back.sum())); return keep
def sides(E): # a back that is big enough gets light of its own, below the light of all the others. A small one shares the light of its front
    T, ch, back = E['idx'].astype(int), E['chart'].copy(), E['back']; at_, size, turn, cat, cs, cturn, sec = [E[k] for k in ('at', 'size', 'turn', 'cat', 'cs', 'cturn', 'sec')]; c, area = ch[T[:, 0]], np.linalg.norm(np.cross(E['pos'][T[:, 1]] - E['pos'][T[:, 0]], E['pos'][T[:, 2]] - E['pos'][T[:, 0]]), axis=1)/2; big = np.bincount(c[back], area[back], len(at_)) > .3; m = np.nonzero(big)[0]; no = np.full(len(at_), -1); no[m] = len(at_) + np.arange(len(m)); w = np.nonzero(back & big[c])[0]; v = T[w].ravel(); E['tint'][v] = E['tint'][T[E['front'][w]][:, [0, 2, 1]].ravel()] # a back lists its corners the other way round
    n_at, n_cat, high = at_[m].copy(), cat[m].copy(), E['high'].copy(); rect_ = np.where(turn[m][:, None], size[m][:, ::-1], size[m]); crect = np.where(cturn[m][:, None], cs[m][:, ::-1], cs[m])
    for s in np.unique(sec[m]): i = np.nonzero(sec[m] == s)[0]; a, h = shelves((rect_[i] + 2).tolist(), 2048); n_at[i] = a + 1 + (0, high[s]); high[s] += int(math.ceil(h/8)*8)
    a, h = shelves(crect.tolist(), 2048); n_cat = a + (0, int(E['chigh'])); old = ch[v]; k = no[old] - len(at_); E['lm'][v] += (n_at[k] - at_[old]); E['lc'][v] += (n_cat[k] - cat[old]); ch[v] = no[old]; grow = lambda a, b: np.concatenate([a, b])
    E.update(chart=ch, at=grow(at_, n_at), size=grow(size, size[m]), turn=grow(turn, turn[m]), cat=grow(cat, n_cat), cs=grow(cs, cs[m]), cturn=grow(cturn, cturn[m]), sec=grow(sec, sec[m]), high=high, chigh=int(E['chigh']) + int(math.ceil(h/8)*8)); print('backs with light of their own', len(m), 'heights now', high.tolist(), E['chigh'])
def loans(E): # edges that stick out of a floor by a centimetre: the rest of them is in the ground and dark, so they borrow the light of the floor beside them
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh; import collections
    P, T = E['pos'], E['idx'].astype(int); real = np.nonzero(E['cls'] > 0)[0]; t = T[real]; m = P[t]; n = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]; sc = rs.EmbreeScene(robust=True); TriangleMesh(sc, P.astype(np.float32), t.astype(np.int32)); hi, lo = m[..., 1].max(1), m[..., 1].min(1); w = np.nonzero((abs(n[:, 1]) < .2) & (hi - lo > .03))[0]; q = m[w]; o = np.concatenate([q*.97 + q.mean(1, keepdims=True)*.03, (q + q[:, [1, 2, 0]])/2], 1); o[..., 1] = hi[w][:, None] + .25; o = (o + n[w][:, None]*(.025, 0, .025)).reshape(-1, 3).astype(np.float32); d = np.zeros_like(o); d[:, 1] = -1; h = sc.run(o, d, output=1); f, l = np.asarray(h['primID']), np.asarray(h['tfar']); ok = ((l > .2) & (l < .268) & (np.where(f >= 0, n[f][:, 1], 0) > .5)).reshape(-1, 6).all(1); b, at_, f = w[ok], o.reshape(-1, 6, 3)[ok][:, :3], f.reshape(-1, 6)[ok][:, :3]
    if not len(b): E['loan'] = np.zeros(len(T), bool); return
    eyes = np.array(json.load(open(OUT + 'eyes.json')), np.float32); near_, own = collections.defaultdict(list), collections.defaultdict(list); [near_[c].append(i) for i, c in enumerate(map(tuple, np.floor(eyes[:, [0, 2]]/6).astype(int).tolist()))]; [own[c].append(i) for i, c in enumerate(map(tuple, np.floor(m[b].mean(1)[:, [0, 2]]/6).astype(int).tolist()))]; r = np.random.default_rng(2); seen = np.zeros(len(b), bool); O, D_, L_, K = [], [], [], []; todo = list(own)
    for c in todo: # whoever is seen further down keeps its light
        e = [i for x in range(-2, 3) for z in range(-2, 3) for i in near_.get((c[0] + x, c[1] + z), ())]; e = np.array(e, int) if len(e) < 260 else r.choice(e, 260, replace=False); e = np.r_[e, r.integers(0, len(eyes), 60)]
        for i in own[c]: v = r.dirichlet((1, 1, 1), 14)@m[b[i]]; v[:, 1] = np.minimum(v[:, 1], hi[b[i]] - .035); v += n[b[i]]*.01; a = np.repeat(eyes[e], 3, 0); d = (v[r.integers(0, 14, len(a))] - a).astype(np.float32); l = np.linalg.norm(d, axis=1); k = (d*n[b[i]]).sum(1) < -.02*l; O.append(a[k]); D_.append((d/l[:, None])[k].astype(np.float32)); L_.append((l - .03)[k].astype(np.float32)); K.append(np.full(int(k.sum()), i))
        if sum(map(len, K)) > 2e6 or c == todo[-1]: free = np.asarray(sc.run(np.concatenate(O), np.concatenate(D_), dists=np.concatenate(L_), query='OCCLUDED')) < 0; seen[np.unique(np.concatenate(K)[free])] = True; O, D_, L_, K = [], [], [], []
    s = E['sec'][E['chart']]; ok = ~seen & (s[t[f][..., 0]] == s[t[b][:, :1]]).all(1); b, at_, f = b[ok], at_[ok].reshape(-1, 3), f[ok].ravel(); c = t[f]; x, y, z = [P[c[:, i]][:, [0, 2]] for i in range(3)]; p = at_[:, [0, 2]]; cross = lambda a, b: a[:, 0]*b[:, 1] - a[:, 1]*b[:, 0]; area = cross(y - x, z - x); u, v = cross(p - x, z - x)/area, cross(y - x, p - x)/area; k = np.stack([1 - u - v, u, v], 1).clip(0, 1); k /= k.sum(1, keepdims=True); old = t[b].ravel(); T[real[b]] = len(P) + np.arange(len(old)).reshape(-1, 3)
    for a in ('pos', 'uv', 'lm', 'lc', 'tint', 'layer', 'glow', 'chart'): E[a] = np.concatenate([E[a], (E[a][c]*k[..., None]).sum(1).astype(E[a].dtype) if a in ('lm', 'lc') else E[a][old]])
    E['idx'] = T.astype(np.uint32); E['loan'] = np.zeros(len(T), bool); E['loan'][real[b]] = True; print('edges with the light of the floor', len(b))
def sums(E): # a part whose sum is still the same needs no new light
    import hashlib; w = np.c_[E['pos'], E['lm'], E['tint'], E['layer'], E['glow']].astype(np.float32); s = E['sec'][E['chart'][E['idx'][:, 0]]]; E['sums'] = np.array([hashlib.md5(w[E['idx'][(s == k) & (E['cls'] > 0)].astype(int)].tobytes()).hexdigest() for k in range(17)])

def report():
    if BAD:
        print('PROBLEMS', len(BAD)); seen = set()
        for b in BAD:
            if b[:4] in seen: continue
            seen.add(b[:4]); print('  ', b)
if __name__ == '__main__':
    import time; t0 = time.time(); K = float(os.environ.get('DENSITY', '1')); build(); report(); print('faces', len(IX), 'points', len(P), 'charts', len(CHART), 'leaves', len(LEAF), f'{time.time() - t0:.0f} s', flush=True); print('drawn:', ', '.join(f'{a} {b}' for a, b in sorted(WHO.items(), key=lambda e: -e[1])[:60]))
    if '--shape' in sys.argv: np.save(OUT + 'own-all.npy', np.array(OWN)); np.savez(OUT + 'shape.npz', pos=np.array(P, np.float32), uv=np.array(UV, np.float32), tint=np.array(TI, np.float32), layer=np.array(LA, np.uint8), glow=np.array(GL, np.uint8), idx=np.array(IX, np.uint32), far=np.array(FAR, np.uint8), size=np.array(SZ, np.float32), leaf=np.array([[*p, *u, *v, l, kd] for p, u, v, l, kd in LEAF], np.float32)); sys.exit()
    T = np.array(IX); size_ = np.array(SZ); far = np.array(FAR) == 1; own = np.array(OWN); lay6 = np.array(LA, np.uint8) & 63; solid = lay6[T[:, 0]] < 60; hard = solid & (lay6[T[:, 0]] != L['cut']); dist, behind = cull(hard) if '--all' not in sys.argv else (np.full(len(T), 5.), np.full(len(T), np.inf)); print('looked at', f'{time.time() - t0:.0f} s', flush=True)
    # thin things that somebody sees from behind get a back: the same face the other way round
    V = np.array(P); b = np.nonzero(np.isfinite(behind) | (lay6[T[:, 0]] == L['cut']))[0]; k0 = len(P); hold = NOW[3]; NOW[3] = 0
    for i in b:
        for j in (0, 2, 1): q = T[i, j]; pt(P[q], UV[q], ST[q], CH[q], shade(TI[q], .92), LA[q], GL[q])
    T = np.concatenate([T, k0 + np.arange(3*len(b)).reshape(-1, 3)]); behind[lay6[T[:len(behind), 0]] == L['cut']] = 5.; size_, far, own, dist = [np.concatenate([a, a[b] if a is not dist else behind[b]]) for a in (size_, far, own, dist)]; k_, n_ = np.unique(own[len(own) - len(b):], return_counts=True); print('backs', len(b), ', '.join(f'{a} {c}' for c, a in sorted(zip(n_, k_), reverse=True)[:20]))
    ch_ = np.array(CH); tc = ch_[T[:, 0]]; seen = np.isfinite(dist) & (size_ > .0024*dist) # what is smaller than two points on the screen is left out
    cd = np.full(len(CHART), np.inf); np.minimum.at(cd, tc[seen], dist[seen]); prox = {i: (a, b) for i, a, b in PROXY}; alive = np.isfinite(cd); alive2 = alive.copy()
    for i, (a, b) in prox.items(): alive2[i] = alive[a:b].any() # a plain box lives as long as what it stands for
    keep = np.where(far, alive2[tc], seen); print('kept', int(keep.sum()), 'of', len(T), 'stand-ins', int((keep & far).sum())); own_ = own[keep]; IX = T; k_, n_ = np.unique(own_, return_counts=True); print('triangles by kind:', ', '.join(f'{a} {b}' for b, a in sorted(zip(n_, k_), reverse=True)[:70]))
    T = T[keep]; size_, far, tc = size_[keep], far[keep], tc[keep]; use = np.unique(T); new = np.full(len(P), -1); new[use] = np.arange(len(use)); T = new[T]; pos, uv, st, tint = [np.array(a, np.float64)[use] for a in (P, UV, ST, TI)]; ch = ch_[use]; lay = np.array(LA, np.uint8)[use]; gl = np.array(GL, np.uint8)[use]
    cu = np.unique(ch); cn = np.full(len(CHART), -1); cn[cu] = np.arange(len(cu)); ch = cn[ch]; C = np.array([CHART[i][:2] for i in cu]); D = np.array([CHART[i][2] for i in cu])*K; proxy_ = np.array([i in prox for i in cu]); cnt = np.bincount(ch, minlength=len(cu)); mid_ = np.stack([np.bincount(ch, pos[:, a], len(cu))/cnt for a in (0, 2)], 1); sec = SECTOR(mid_); d = cd[cu]; D = D*np.select([d < 6, d < 12, d < 24], [1, .8, .6], .42); D[sec == 16] = np.minimum(D[sec == 16], .5)
    gw = np.zeros(len(cu)); np.maximum.at(gw, ch, gl.astype(float)); D[(gw > 200) | (np.isin(np.bincount(ch, lay & 63, len(cu))/cnt, (61, 62)))] = .5 # what glows needs no light
    at_, turn, size, high = np.zeros((len(cu), 2), int), np.zeros(len(cu), bool), np.zeros((len(cu), 2), int), []
    for s in range(17): i = np.nonzero((sec == s) & ~proxy_)[0]; a, t, n, h = pack(C[i], D[i]) if len(i) else ([], [], [], 8); at_[i], turn[i], size[i] = a if len(i) else at_[i], t if len(i) else turn[i], n if len(i) else size[i]; high.append(int(math.ceil(max(h, 8)/8)*8))
    f = st/np.maximum(C[ch], 1e-9)*(np.maximum(size[ch] - 1, 0)); q = np.where(turn[ch][:, None], f[:, ::-1], f); lm = at_[ch] + .5 + np.clip(q, 0, np.where(turn[:, None], size[:, ::-1], size)[ch] - 1) # from the middle of the first point to the middle of the last one
    # the coarse one: no gaps, tiny things get a single point
    cs = np.maximum(1, np.round(C*1.6*np.where(sec == 16, .12, np.clip(D/6, .5, 1))[:, None])).astype(int) + 1; small_ = (C.max(1) < 1.3) | proxy_; cs[small_] = 1; cturn = cs[:, 1] > cs[:, 0]; cat, chigh = shelves(np.where(cturn[:, None], cs[:, ::-1], cs).tolist(), 2048); chigh = int(math.ceil(chigh/8)*8); f = st/np.maximum(C[ch], 1e-9)*(cs[ch] - 1); q = np.where(cturn[ch][:, None], f[:, ::-1], f); lc = cat[ch] + .5 + np.clip(q, 0, None)
    cls = np.where(far, 0, np.where(size_ < .12, 3, np.where(size_ < .25, 2, 1))); print('light maps 2048 x', high, 'sum', round(sum(high)*2048/1e6, 1), 'million points, coarse 2048 x', chigh); print('stand-in, big, mid, small:', np.bincount(cls), 'by part:', np.bincount(sec[ch[T[:, 0]]], minlength=17))
    E = dict(pos=pos.astype(np.float32), uv=uv.astype(np.float32), lm=lm.astype(np.float32), lc=lc.astype(np.float32), tint=tint.astype(np.float32), layer=lay, glow=gl, idx=T.astype(np.uint32), cls=cls.astype(np.uint8), chart=ch.astype(np.int32), sec=sec.astype(np.uint8), at=at_, turn=turn, size=size, cat=cat, cturn=cturn, cs=cs, high=np.array(high), chigh=chigh, proxy=np.array([(cn[i], a, b) for i, a, b in PROXY if cn[i] >= 0]).reshape(-1, 3), cn=cn, leaf=np.array([[*p, *u, *v, l, kd] for p, u, v, l, kd in LEAF], np.float32)); np.save(OUT + 'own.npy', own_[once(E)]); sides(E); loans(E); sums(E); np.savez(OUT + 'lot.npz', **E); json.dump(dict(cloth=CLOTHS, wires=WIRES, niche=NICHE), open(OUT + 'lot.json', 'w'), separators=(',', ':')); print('points', len(pos), 'triangles', len(E['idx']), f'{time.time() - t0:.0f} s')
