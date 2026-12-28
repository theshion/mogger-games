"""Everything on the film lot that is printed, painted or lit from behind: signs, screens, posters, boxes, paintings. All of it made up here. PICS: name -> width, height, how it is drawn."""
import math
import numpy as np
from PIL import Image, ImageDraw
PICS = {}; W_, K_, R_, G_, Y_, B_ = (244, 240, 230), (18, 18, 22), (214, 58, 48), (36, 168, 92), (246, 196, 62), (44, 92, 190)
def pic(n, w, h):
    def f(fn): PICS[n] = (w, h, fn); return fn
    return f
def rnd(s): return np.random.default_rng(s)

# ---------------------------------------------------------------- machines
@pic('vend', 168, 328)
def _(p):
    p.ramp((24, 70, 190), (12, 26, 92)); p.g.rectangle([0, 0, 999, 9999], fill=70); p.text(84, 24, 'Fizz', 'pacifico', 34, W_, 230); p.rect(10, 46, 126, 280, (10, 14, 24), 5, 0); cols = [(230, 60, 52), (250, 190, 50), (60, 180, 110), (240, 240, 240), (250, 120, 40), (90, 150, 240)]; r = rnd(3)
    for j in range(5):
        p.rect(12, 90 + j*46, 124, 93 + j*46, (120, 130, 150), 0, 60)
        for i in range(6): c = cols[r.integers(6)]; x = 17 + i*18; y = 58 + j*46; p.rect(x, y, x + 13, y + 32, c, 3, 150); p.rect(x + 2, y + 12, x + 11, y + 20, (250, 250, 250), 1, 160); p.rect(x + 2, y, x + 5, y + 32, tuple(min(255, int(q*1.3 + 20)) for q in c), 1, 150)
    p.rect(132, 60, 160, 78, (6, 30, 20), 2, 0); p.text(146, 69, '1.50', 'archivo', 11, (90, 255, 160), 255); [p.rect(133 + (i % 3)*9, 86 + i//3*11, 140 + (i % 3)*9, 95 + i//3*11, (190, 196, 206), 1.5, 40) for i in range(12)]; p.rect(136, 142, 156, 148, (8, 8, 10), 1, 0); p.rect(134, 158, 158, 200, (40, 50, 80), 2, 0); p.rect(24, 292, 112, 316, (6, 8, 14), 3, 0); p.text(146, 230, 'Ice cold', 'archivo', 7, W_, 120)
def arcade(p, a, b, c, kind):
    p.ramp(a, b); r = rnd(kind + 5); h = p.h
    if kind == 0:
        for i in range(7): y = 20 + i*30; p.poly([(0, y + 26), (p.w, y - 24), (p.w, y - 14), (0, y + 36)], c if i % 2 else (250, 90, 160))
        p.oval(20, 60, 84, 124, (255, 214, 90)); [p.rect(18, 92 + i*8, 86, 95 + i*8, a) for i in range(5)]
    else:
        [p.oval(x, y, x + q, y + q, (250, 250, 240)) for x, y, q in ((r.random()*p.w, r.random()*h, .6 + 1.6*r.random()) for _ in range(60))]; p.oval(26, 40, 96, 110, (80, 210, 200)); p.oval(16, 34, 86, 104, a); p.poly([(20, 200), (52, 118), (84, 200), (52, 182)], c); p.poly([(44, 200), (52, 186), (60, 200), (52, 214)], (255, 120, 60))
@pic('arcA', 104, 216)
def _(p): arcade(p, (66, 20, 120), (20, 12, 60), (60, 210, 230), 0)
@pic('arcB', 104, 216)
def _(p): arcade(p, (12, 26, 54), (6, 10, 24), (240, 240, 240), 1)
@pic('marqA', 168, 44)
def _(p): p.ramp((250, 90, 160), (120, 30, 160)); p.g.rectangle([0, 0, 9999, 9999], fill=170); p.text(84, 23, 'Night Run', 'bungee', 24, (255, 240, 200), 255)
@pic('marqB', 168, 44)
def _(p): p.ramp((20, 120, 150), (10, 40, 80)); p.g.rectangle([0, 0, 9999, 9999], fill=160); p.text(84, 23, 'Starfall', 'bungee', 25, (240, 255, 250), 255)
@pic('scrA', 92, 68)
def _(p):
    p.ramp((30, 8, 60), (240, 90, 140), 0, 40); p.g.rectangle([0, 0, 9999, 9999], fill=235); p.oval(30, 12, 62, 44, (255, 220, 110)); p.rect(0, 40, 92, 68, (20, 10, 44)); [p.line([(46 + (i - 5)*4, 40), (46 + (i - 5)*22, 68)], (255, 90, 190), .8) for i in range(11)]; [p.line([(0, y), (92, y)], (255, 90, 190), .8) for y in (42, 45, 50, 58)]; p.poly([(38, 62), (54, 62), (50, 54), (42, 54)], (90, 240, 250)); p.text(14, 7, '042100', 'archivo', 7, W_)
@pic('scrB', 92, 68)
def _(p):
    p.ramp((4, 6, 20), (8, 16, 40)); p.g.rectangle([0, 0, 9999, 9999], fill=235); r = rnd(8); [p.rect(x, y, x + 1, y + 1, (200, 220, 255)) for x, y in zip(r.random(40)*92, r.random(40)*68)]; cs = [(90, 255, 170), (255, 210, 80), (255, 100, 110)]
    for j in range(3):
        for i in range(7): x, y = 10 + i*11, 10 + j*10; p.rect(x, y + 2, x + 7, y + 6, cs[j]); p.rect(x + 2, y, x + 5, y + 2, cs[j]); p.rect(x, y + 6, x + 2, y + 8, cs[j]); p.rect(x + 5, y + 6, x + 7, y + 8, cs[j])
    p.poly([(40, 62), (52, 62), (46, 53)], (240, 240, 250)); p.rect(45.4, 42, 46.8, 48, (255, 255, 160))
@pic('juke', 128, 200)
def _(p):
    p.ramp((96, 30, 20), (50, 14, 16)); 
    for q, c in ((0, (255, 120, 40)), (8, (255, 214, 90)), (16, (90, 230, 190))): p.oval(4 + q, 4 + q, 124 - q, 124 - q, c, 230, 1, 6); p.line([(7 + q, 64), (7 + q, 196)], c, 6, 230); p.line([(121 - q, 64), (121 - q, 196)], c, 6, 230)
    p.oval(28, 28, 100, 100, (20, 16, 24), 40); p.oval(38, 38, 90, 90, (8, 8, 10), 0); p.oval(56, 56, 72, 72, (240, 90, 60), 200); p.rect(28, 84, 100, 122, (250, 236, 200), 3, 200); [p.rect(31 + (i % 2)*35, 88 + i//2*8, 62 + (i % 2)*35, 93 + i//2*8, (255, 255, 250), .5, 210) for i in range(8)]; [p.rect(33 + (i % 2)*35, 90 + i//2*8, 52 + (i*7 % 5) + (i % 2)*35, 91.4 + i//2*8, (120, 40, 40), 0, 100) for i in range(8)]; [p.rect(28 + i*9, 127, 35 + i*9, 133, (255, 250, 240), 1, 230) for i in range(8)]; [p.line([(34 + i*7, 142), (34 + i*7, 194)], (190, 150, 90), 2, 0) for i in range(9)]; p.line([(30, 168), (98, 168)], (214, 176, 110), 2.5, 0)
@pic('pinf', 84, 168)
def _(p):
    p.ramp((16, 60, 96), (120, 30, 80)); p.g.rectangle([0, 0, 9999, 9999], fill=70); [p.oval(x - 8, y - 8, x + 8, y + 8, c, 220) for x, y, c in ((28, 44, R_), (56, 44, Y_), (42, 66, (60, 210, 220)))]; [p.oval(x - 4, y - 4, x + 4, y + 4, W_, 240) for x, y in ((28, 44), (56, 44), (42, 66))]; [p.oval(12 + i*10, 88 + abs(i - 3)*4, 18 + i*10, 94 + abs(i - 3)*4, Y_, 220) for i in range(7)]; p.poly([(20, 140), (40, 150), (39, 154), (20, 146)], W_, 90); p.poly([(64, 140), (44, 150), (45, 154), (64, 146)], W_, 90); p.line([(10, 110), (10, 138), (22, 146)], (220, 220, 230), 2, 60); p.line([(74, 110), (74, 138), (62, 146)], (220, 220, 230), 2, 60); p.text(42, 116, 'x2', 'bungee', 14, (255, 230, 120), 200)
@pic('pinb', 92, 84)
def _(p): p.ramp((240, 120, 40), (150, 20, 60)); p.g.rectangle([0, 0, 9999, 9999], fill=150); p.poly([(0, 84), (24, 40), (40, 60), (60, 30), (92, 84)], (50, 14, 40), 60); p.oval(58, 8, 78, 28, (255, 236, 170), 230); p.text(46, 24, 'Canyon', 'bungee', 16, W_, 240); p.rect(16, 66, 76, 78, (20, 8, 12), 1, 0); p.text(46, 72, '1 208 500', 'archivo', 9, (255, 150, 60), 255)
@pic('tvs', 92, 68)
def _(p): p.g.rectangle([0, 0, 9999, 9999], fill=225); cs = [(200, 200, 196), (206, 196, 60), (70, 196, 200), (76, 190, 82), (196, 78, 186), (196, 70, 62), (60, 74, 190)]; [p.rect(i*13.2, 0, i*13.2 + 13.4, 46, c) for i, c in enumerate(cs)]; [p.rect(i*13.2, 46, i*13.2 + 13.4, 52, cs[6 - i]) for i in range(7)]; p.rect(0, 52, 92, 68, (26, 26, 34)); p.rect(18, 52, 36, 68, W_); p.rect(28, 20, 64, 34, (12, 12, 16)); p.text(46, 27, 'Night 14', 'archivo', 9, W_)
@pic('mon', 128, 76)
def _(p):
    p.ramp((30, 40, 66), (196, 120, 90), 0, 50); p.g.rectangle([0, 0, 9999, 9999], fill=230); p.poly([(0, 50), (30, 34), (52, 46), (80, 28), (128, 50), (128, 76), (0, 76)], (20, 18, 30)); p.oval(82, 12, 98, 28, (255, 230, 190)); p.poly([(60, 70), (62, 48), (66, 44), (70, 48), (72, 70)], (8, 8, 12)); p.oval(63, 38, 69, 45, (8, 8, 12))
    for x, y, a, b in ((8, 8, 1, 1), (120, 8, -1, 1), (8, 68, 1, -1), (120, 68, -1, -1)): p.line([(x, y + 9*b), (x, y), (x + 12*a, y)], W_, 1.2)
    p.oval(14, 13, 19, 18, (255, 60, 50)); p.text(22, 16, 'Take 7', 'archivo', 7, W_, a='lm'); p.text(116, 62, '24 fps', 'archivo', 6, W_, a='rm')
@pic('cons', 128, 60)
def _(p):
    p.ramp((44, 50, 60), (26, 30, 38)); r = rnd(12); p.rect(6, 6, 46, 34, (4, 30, 26), 2, 120); [p.line([(8 + i*2, 20 + 9*math.sin(i*.7)*math.exp(-abs(i - 9)*.12)), (10 + i*2, 20 + 9*math.sin((i + 1)*.7)*math.exp(-abs(i - 8)*.12))], (90, 255, 190), 1, 255) for i in range(18)]
    for j in range(4):
        for i in range(8): c = [(255, 90, 70), (255, 200, 80), (90, 230, 140), (240, 240, 240)][r.integers(4)]; on = r.random() < .6; p.rect(53 + i*9, 7 + j*8, 59 + i*9, 12 + j*8, c if on else tuple(q//4 for q in c), 1, 230 if on else 20)
    [p.oval(8 + i*20, 40, 22 + i*20, 54, (150, 156, 166), 0) or p.line([(15 + i*20, 47), (15 + i*20 + 5*math.cos(i), 47 - 5*abs(math.sin(i + .6)))], K_, 1.4) for i in range(6)]
@pic('radio', 96, 56)
def _(p): p.ramp((150, 96, 52), (110, 66, 34)); [p.line([(6, 8 + i*4), (46, 8 + i*4)], (60, 40, 26), 1.6) for i in range(11)]; p.rect(52, 8, 90, 26, (250, 224, 160), 2, 190); [p.line([(56 + i*5, 12), (56 + i*5, 15 + 3*(i % 2))], (90, 50, 30), .8, 90) for i in range(7)]; p.line([(74, 10), (74, 24)], R_, 1.2, 200); [p.oval(x, 34, x + 13, 47, (235, 224, 200)) for x in (54, 76)]; [p.oval(x + 4, 38, x + 9, 43, (150, 120, 90)) for x in (54, 76)]
@pic('washp', 88, 26)
def _(p): p.ramp((236, 238, 240), (214, 218, 222)); p.oval(64, 4, 82, 22, (60, 66, 76)); p.line([(73, 13), (79, 8)], W_, 1.6); p.rect(6, 7, 34, 19, (20, 40, 36), 1.5, 60); p.text(20, 13, '0:42', 'archivo', 9, (120, 255, 190), 255); [p.oval(40 + i*7, 10, 45 + i*7, 15, (90, 150, 220) if i else (240, 90, 70), 160 if i == 1 else 0) for i in range(3)]

# ---------------------------------------------------------------- boxes, tins, books
def cereal(p, a, b, name, k):
    p.ramp(a, b); p.text(28, 17, name, 'bungee', 13, W_, fit=50); p.oval(8, 34, 48, 74, (250, 246, 236)); p.oval(12, 38, 44, 70, (244, 226, 190)); r = rnd(k); [p.oval(x - 3, y - 3, x + 3, y + 3, c, o=k % 2, w=1.6) for x, y, c in ((28 + 11*math.cos(q)*s, 54 + 11*math.sin(q)*s, [(226, 150, 50), (200, 80, 60), (150, 90, 40)][i % 3]) for i, (q, s) in enumerate(zip(r.random(16)*6.28, r.random(16)**.5)))]
for i, (a, b, n) in enumerate((((214, 56, 60), (150, 24, 50), 'Loops'), ((40, 130, 200), (16, 70, 150), 'Crunch'), ((246, 176, 40), (226, 120, 20), 'Suns'), ((60, 160, 100), (20, 100, 80), 'Oaty'))): pic(f'cer{i + 1}', 56, 78)(lambda p, a=a, b=b, n=n, i=i: cereal(p, a, b, n, i))
def tin(p, c, t, d): p.ramp(c, tuple(int(q*.7) for q in c)); p.rect(0, 0, 96, 3, (220, 220, 214)); p.rect(0, 33, 96, 36, (220, 220, 214)); [p.oval(x - 15, 6, x + 15, 30, W_) or p.text(x, 18, t, 'archivo', 8, d, w=900, x_=75, fit=26) for x in (24, 72)]
for i, (c, t) in enumerate((((196, 40, 40), 'Tomato'), ((60, 130, 70), 'Peas'), ((236, 180, 50), 'Corn'), ((40, 100, 160), 'Tuna'))): pic(f'tin{i + 1}', 96, 36)(lambda p, c=c, t=t: tin(p, c, t, c))
@pic('disp', 92, 220)
def _(p): p.ramp((255, 214, 60), (250, 120, 40)); [p.poly([(46, 90), (46 + 200*math.cos(a), 90 + 200*math.sin(a)), (46 + 200*math.cos(a + .2), 90 + 200*math.sin(a + .2))], (255, 232, 130)) for a in np.arange(0, 6.28, .4)]; p.text(46, 34, 'Big', 'bungee', 32, (190, 30, 40)); p.text(46, 60, 'Fizz', 'pacifico', 28, (30, 60, 170)); p.rect(32, 92, 60, 196, (24, 70, 190), 9); p.rect(37, 84, 55, 96, (210, 214, 220), 3); p.rect(32, 122, 60, 154, W_); p.text(46, 138, 'Fizz', 'pacifico', 13, (24, 70, 190)); p.text(46, 208, '2 for 1', 'archivo', 13, W_, w=900)
@pic('clock', 84, 84)
def _(p):
    p.rect(0, 0, 84, 84, (30, 28, 30)); p.oval(2, 2, 82, 82, (60, 52, 44)); p.oval(6, 6, 78, 78, (246, 238, 216)); [p.line([(42 + math.sin(q)*r, 42 - math.cos(q)*r) for r in ((27 if j % 3 else 24), 32)], (30, 26, 28), 1.4 if j % 3 else 2.6) for j, q in enumerate(np.arange(12)*math.pi/6)]; a, b = math.pi*2*(23.72/12), math.pi*2*.72; p.line([(42, 42), (42 + 18*math.sin(a), 42 - 18*math.cos(a))], K_, 3); p.line([(42, 42), (42 + 27*math.sin(b), 42 - 27*math.cos(b))], K_, 2); p.oval(39, 39, 45, 45, K_)
@pic('keys', 200, 26)
def _(p): p.rect(0, 0, 200, 26, (246, 242, 230)); [p.line([(i*200/35, 0), (i*200/35, 26)], (120, 112, 104), .5) for i in range(36)]; [p.rect(i*200/35 - 1.7, 0, i*200/35 + 1.7, 16, (16, 14, 16), .5) for i in range(1, 35) if i % 7 not in (0, 3)]
@pic('type', 60, 36)
def _(p): p.rect(0, 0, 60, 36, (26, 28, 32)); [p.oval(3 + i*5.6 + j*1.2, 4 + j*8, 7.4 + i*5.6 + j*1.2, 8.4 + j*8, (232, 226, 208)) for j in range(4) for i in range(9)]
for i, (c, t) in enumerate((((120, 30, 34), 'The lost reel'), ((24, 62, 74), 'Northern light'), ((60, 66, 38), 'A field of static'), ((58, 40, 74), 'Quiet on set'))): pic(f'spine{i + 1}', 112, 20)(lambda p, c=c, t=t: (p.rect(0, 0, 112, 20, c), p.rect(5, 0, 7, 20, (214, 180, 100)), p.rect(105, 0, 107, 20, (214, 180, 100)), p.text(56, 10, t, 'limelight', 10, (232, 206, 140), fit=90)))
@pic('globe', 160, 80)
def _(p):
    p.rect(0, 0, 160, 80, (92, 140, 150)); r = rnd(77)
    for cx, cy, s in ((26, 26, 13), (40, 54, 10), (82, 24, 14), (90, 48, 12), (122, 28, 17), (138, 58, 8)): p.poly([(cx + s*(1 + .5*r.random())*math.cos(a), cy + s*(.7 + .5*r.random())*math.sin(a)) for a in np.linspace(0, 6.1, 13)], (208, 184, 126))
    [p.line([(x, 0), (x, 80)], (66, 108, 120), .5) for x in range(0, 160, 16)]; [p.line([(0, y), (160, y)], (66, 108, 120), .5) for y in range(8, 80, 16)]; p.rect(0, 0, 160, 4, (230, 226, 210)); p.rect(0, 76, 160, 80, (230, 226, 210))
for i, (a, b, k) in enumerate((((232, 86, 60), (30, 34, 60), 0), ((40, 60, 120), (240, 190, 90), 1), ((230, 220, 200), (30, 120, 110), 2), ((40, 30, 40), (230, 90, 150), 3))):
    @pic(f'rec{i + 1}', 40, 40)
    def _(p, a=a, b=b, k=k): p.rect(0, 0, 40, 40, a); (p.oval(8, 8, 32, 32, b) if k == 0 else [p.rect(0, 6 + j*7, 40, 9 + j*7, b) for j in range(5)] if k == 1 else p.poly([(4, 36), (20, 6), (36, 36)], b) if k == 2 else [p.oval(20 - q, 20 - q, 20 + q, 20 + q, b if j % 2 else a) for j, q in enumerate((17, 13, 9, 5))])
@pic('frag', 64, 40)
def _(p): p.rect(0, 0, 64, 40, (206, 160, 108)); p.rect(2, 2, 62, 38, R_, 2, o=1, w=1.6); p.text(32, 20, 'Fragile', 'archivo', 14, R_, w=900)
@pic('up', 36, 36)
def _(p): p.rect(0, 0, 36, 36, (206, 160, 108)); [p.poly([(x, 24), (x, 12), (x - 4, 12), (x + 3, 4), (x + 10, 12), (x + 6, 12), (x + 6, 24)], (60, 44, 34)) for x in (7, 22)]; p.rect(4, 28, 32, 30, (60, 44, 34))
@pic('slate', 96, 16)
def _(p): p.rect(0, 0, 96, 16, K_); [p.poly([(x, 16), (x + 8, 0), (x + 16, 0), (x + 8, 16)], W_) for x in range(-16, 100, 16)]
@pic('hazard', 96, 16)
def _(p): p.rect(0, 0, 96, 16, (246, 190, 40)); [p.poly([(x, 16), (x + 10, 0), (x + 20, 0), (x + 10, 16)], K_) for x in range(-20, 100, 20)]
def bird(p, x, y, s, c, g=None): # the sign of the studio: a nightjar with its wings up, cut out of a circle
    p.poly([(x - 1.0*s, y - .30*s), (x - .30*s, y + .02*s), (x, y - .20*s), (x + .30*s, y + .02*s), (x + 1.0*s, y - .30*s), (x + .55*s, y + .30*s), (x + .16*s, y + .34*s), (x, y + .72*s), (x - .16*s, y + .34*s), (x - .55*s, y + .30*s)], c, g)
@pic('njc', 84, 30)
def _(p): p.rect(0, 0, 84, 30, (24, 25, 28)); bird(p, 15, 14, 10, (230, 230, 226)); p.text(28, 11, 'Nightjar', 'archivo', 11, (230, 230, 226), a='lm', w=800, x_=110); p.text(28, 21, 'Camera dept.', 'archivo', 6.5, (170, 172, 176), a='lm', w=600)
@pic('screenc', 48, 16)
def _(p): p.rect(0, 0, 48, 16, (8, 30, 20), 1, 40); p.text(24, 8, '7 26.50', 'archivo', 10, (110, 255, 170), 255)

# ---------------------------------------------------------------- posters, paintings
def frame(p, c=(236, 226, 204)): p.rect(0, 0, p.w, p.h, c)
@pic('post1', 100, 140)
def _(p): p.ramp((236, 110, 60), (250, 206, 120)); p.oval(22, 26, 78, 82, (250, 236, 190)); p.poly([(50, 40), (22, 62), (36, 66), (30, 88), (50, 72), (70, 88), (64, 66), (78, 62)], (70, 26, 50)); p.rect(0, 104, 100, 140, (70, 26, 50)); p.text(50, 116, 'Moth season', 'limelight', 14, (250, 226, 170), fit=90); p.text(50, 131, 'Every light is a promise', 'archivo', 6, (240, 190, 150), w=500)
@pic('post2', 100, 140)
def _(p): p.ramp((10, 22, 50), (20, 90, 110)); [p.oval(50 - r, 58 - r, 50 + r, 58 + r, c, o=1, w=2.4) for r, c in ((40, (40, 130, 140)), (31, (70, 170, 170)), (22, (130, 210, 200)), (13, (230, 240, 220)))]; p.poly([(46, 62), (54, 62), (56, 100), (44, 100)], (6, 10, 24)); p.oval(46, 50, 54, 60, (6, 10, 24)); p.text(50, 113, 'The ninth', 'archivo', 15, W_, w=900, x_=120, fit=90); p.text(50, 128, 'take', 'archivo', 15, W_, w=900, x_=120)
@pic('post3', 100, 140)
def _(p): p.rect(0, 0, 100, 140, (238, 226, 200)); [p.poly([(50, 76), (50 + 110*math.cos(a), 76 + 110*math.sin(a)), (50 + 110*math.cos(a + .16), 76 + 110*math.sin(a + .16))], (214, 60, 50)) for a in np.arange(0, 6.28, .32)]; p.oval(20, 46, 80, 106, (238, 226, 200)); p.poly([(28, 88), (72, 88), (66, 70), (52, 70), (52, 60), (34, 60), (34, 74)], (30, 32, 40)); [p.oval(x, 82, x + 12, 94, (30, 32, 40)) for x in (32, 56)]; p.rect(0, 0, 100, 24, (30, 32, 40)); p.text(50, 12, 'Midnight cargo', 'archivo', 12, (250, 220, 130), w=900, x_=85, fit=92)
@pic('post4', 100, 140)
def _(p): p.ramp((60, 16, 60), (200, 40, 90)); p.poly([(0, 140), (0, 90), (30, 60), (48, 84), (70, 46), (100, 92), (100, 140)], (30, 8, 36)); p.oval(56, 14, 84, 42, (255, 200, 150)); p.rect(47.6, 62, 49.4, 84, (255, 230, 200)); p.poly([(49, 62), (66, 78), (49, 78)], (255, 120, 120)); p.text(50, 106, 'Salt', 'monoton', 25, (255, 190, 170)); p.text(50, 127, 'and static', 'archivo', 11, (255, 220, 200), w=600)
@pic('post5', 100, 140)
def _(p): p.rect(0, 0, 100, 140, (246, 200, 60)); p.poly([(14, 20), (86, 20), (74, 118), (26, 118)], (28, 60, 70)); [p.oval(32 + i*14, 44 + j*18, 40 + i*14, 52 + j*18, (246, 200, 60)) for i in range(3) for j in range(3)]; p.text(50, 31, 'Glass orchard', 'archivo', 9, W_, w=900, x_=80); p.text(50, 130, 'Pick one. Never two.', 'archivo', 7, (28, 60, 70), w=700)
@pic('post6', 100, 140)
def _(p): p.ramp((14, 40, 30), (30, 110, 60)); [p.poly([(x, 140), (x + 7*math.sin(q), 140 - h), (x + 5, 140)], (6, 22, 16)) for x, h, q in ((r*100, 40 + 80*s, t*6) for r, s, t in rnd(5).random((26, 3)))]; [p.oval(x - 3, y - 2, x + 3, y + 2, (250, 240, 120)) for x, y in ((40, 74), (52, 74))]; p.text(50, 22, 'Slow thunder', 'rye', 14, (240, 240, 200), fit=90)
@pic('pain1', 128, 96)
def _(p): p.ramp((120, 150, 170), (214, 196, 160), 0, 52); p.rect(0, 50, 128, 96, (84, 96, 64)); [p.poly([(x, 52), (x + 12, 26 + y), (x + 24, 52)], (70, 88, 84)) for x, y in ((4, 6), (20, 0), (40, 10), (70, 2), (92, 8))]; p.poly([(50, 96), (60, 60), (66, 60), (90, 96)], (180, 160, 120)); [p.oval(x - 7, 40, x + 7, 62, (44, 62, 40)) for x in (18, 30, 104)]; p.arr
@pic('pain2', 128, 96)
def _(p): p.ramp((60, 44, 34), (30, 22, 20)); p.oval(40, 58, 90, 110, (44, 30, 40)); p.oval(48, 20, 80, 60, (206, 164, 130)); p.poly([(44, 40), (50, 14), (80, 14), (86, 44), (78, 28), (52, 28)], (50, 30, 22)); p.poly([(54, 66), (64, 76), (74, 66), (70, 62), (58, 62)], (230, 224, 210)); p.oval(55, 38, 59, 41, (40, 26, 20)); p.oval(69, 38, 73, 41, (40, 26, 20)); p.line([(59, 51), (69, 51)], (140, 70, 60), 1.4)
@pic('pain3', 128, 96)
def _(p): p.ramp((44, 60, 80), (150, 150, 140), 0, 60); [p.poly([(0, y), (32, y - 5), (64, y + 3), (96, y - 5), (128, y), (128, 96), (0, 96)], c) for y, c in ((58, (40, 76, 86)), (68, (30, 60, 72)), (80, (22, 46, 58)))]; p.poly([(40, 60), (84, 60), (78, 70), (46, 70)], (70, 44, 30)); p.line([(62, 60), (62, 20)], (60, 40, 30), 2); p.poly([(64, 22), (64, 54), (84, 52)], (230, 220, 196)); p.poly([(60, 26), (60, 54), (44, 52)], (214, 200, 176))
@pic('pain4', 128, 96)
def _(p): p.rect(0, 0, 128, 96, (34, 30, 28)); p.rect(0, 70, 128, 96, (90, 60, 40)); p.oval(30, 38, 62, 74, (150, 60, 40)); p.poly([(40, 40), (52, 40), (50, 22), (42, 22)], (120, 46, 34)); [p.oval(x, y, x + 15, y + 15, c) for x, y, c in ((66, 60, (200, 120, 40)), (78, 62, (170, 40, 40)), (90, 58, (210, 170, 60)), (76, 50, (110, 130, 50)))]
@pic('wanted', 70, 96)
def _(p): p.rect(0, 0, 70, 96, (220, 194, 146)); p.text(35, 13, 'Wanted', 'rye', 15, (60, 36, 24)); p.rect(12, 24, 58, 70, (196, 166, 118)); p.oval(25, 38, 45, 62, (120, 86, 60)); p.poly([(16, 42), (54, 42), (45, 36), (43, 27), (27, 27), (25, 36)], (60, 36, 24)); p.poly([(24, 53), (46, 53), (42, 66), (28, 66)], (110, 40, 36)); p.text(35, 80, 'Reward 500', 'special-elite', 9, (60, 36, 24)); p.text(35, 90, 'Last seen as a chair', 'special-elite', 5.4, (60, 36, 24))

# ---------------------------------------------------------------- signs
for i in range(8):
    @pic(f'num{i + 1}', 84, 112)
    def _(p, i=i): p.rect(0, 0, 84, 112, (32, 35, 42)); p.text(42, 60, str(i + 1), 'archivo', 116, (232, 228, 214), w=900, x_=112); p.im = Image.blend(p.im, Image.fromarray((np.asarray(p.im)*(.72 + .28*np.clip(np.random.default_rng(i).normal(1, .25, (p.im.size[1]//16, p.im.size[0]//16, 1)).repeat(16, 0).repeat(16, 1)[:p.im.size[1], :p.im.size[0]], 0, 1))).astype(np.uint8)), .5)
def lit_(p, t, bg, c, f='archivo', s=20, **o): p.ramp(bg, tuple(int(q*.6) for q in bg)); p.g.rectangle([0, 0, 9999, 9999], fill=150); p.text(p.w/2, p.h/2 + 1, t, f, s, c, 255, fit=p.w - 10, **o)
PICS['exit'] = (72, 30, lambda p: lit_(p, 'Exit', (20, 130, 70), W_, w=900, x_=115)); PICS['onair'] = (84, 30, lambda p: lit_(p, 'On air', (190, 30, 30), W_, w=900, x_=115))
PICS['crewn'] = (150, 30, lambda p: (p.rect(0, 0, 150, 30, (16, 20, 18)), p.rect(2, 2, 148, 28, (120, 255, 170), 3, 200, o=1, w=1.6), p.text(75, 16, 'Night crew', 'archivo', 18, (150, 255, 190), 255, w=900, x_=115, fit=134)))
def neon(p, parts, bg=(16, 16, 22), r=7, k=1.35): # tubes on a dark board
    p.rect(0, 0, p.w, p.h, bg)
    for f in parts: f(p)
    p.halo(r, k); p.halo(1.4, .5); p.core()
def tube(x, y, t, f, s, c, **o): return lambda p: (p.text(x, y, t, f, s, c, 255, **o),)
def pipe(pts, c, w=2): return lambda p: p.line(pts, c, w, 255)
def hoop(b, c, w=2): return lambda p: p.oval(*b, c, 255, 1, w)
P_, C_, A_, V_, M_ = (255, 50, 130), (40, 230, 255), (255, 150, 30), (170, 80, 255), (60, 255, 150)
def box_(w, h, c, e=4): return pipe([(e, e), (w - e, e), (w - e, h - e), (e, h - e), (e, e - 1)], c, 1.8)
NEON = dict(diner=(176, 72, [tube(82, 36, 'Comet', 'pacifico', 36, P_), pipe([(150, 14), (166, 30)], C_), pipe([(146, 22), (160, 36)], C_), pipe([(154, 8), (170, 22)], C_), pipe([(18, 62), (150, 62)], C_)]),
    arcade=(168, 52, [tube(84, 27, 'Arcade', 'monoton', 31, C_, fit=150), box_(168, 52, P_)]), records=(168, 48, [tube(92, 25, 'Side B', 'tilt-neon', 29, A_), hoop((10, 8, 42, 40), M_), hoop((20, 18, 32, 30), M_)]),
    laundry=(168, 48, [tube(96, 25, 'Suds', 'pacifico', 28, C_), hoop((12, 10, 40, 38), C_), hoop((44, 8, 54, 18), P_), hoop((46, 26, 58, 38), P_)]), hotel=(48, 188, [tube(24, 24 + i*28, c, 'tilt-neon', 27, P_) for i, c in enumerate('HOTEL')] + [pipe([(8, 158), (24, 176), (40, 158)], A_), box_(48, 188, V_, 3)]),
    open=(84, 40, [tube(42, 21, 'Open', 'tilt-neon', 22, M_), box_(84, 40, C_)]), cocktail=(64, 96, [pipe([(10, 16), (54, 16), (32, 46), (10, 16)], P_), pipe([(32, 46), (32, 80)], P_), pipe([(18, 82), (46, 82)], P_), hoop((36, 20, 46, 30), M_), pipe([(26, 38), (52, 8)], A_, 1.6)]), arrow=(64, 88, [pipe([(32, 10), (32, 62)], A_, 3), pipe([(12, 46), (32, 76), (52, 46)], A_, 3)]))
for n, (w, h, parts) in NEON.items(): PICS[n] = (w, h, lambda p, parts=parts: neon(p, parts))
@pic('cinema', 208, 60)
def _(p): p.rect(0, 0, 208, 60, (120, 20, 30)); p.rect(6, 6, 202, 54, (250, 240, 214), 2, 200); [p.line([(8, y), (200, y)], (180, 170, 150), .6, 150) for y in (22, 38)]; p.text(104, 15, 'Tonight  Moth season', 'archivo', 13, (30, 24, 28), 40, w=900, x_=75, fit=184); p.text(104, 31, 'Late  The ninth take', 'archivo', 13, (190, 30, 40), 40, w=900, x_=75, fit=184); p.text(104, 46, 'Find your seat, or be one', 'archivo', 10, (30, 24, 28), 40, w=700, x_=80, fit=180)
@pic('astor', 48, 176)
def _(p): neon(p, [tube(24, 22 + i*27, c, 'limelight', 25, A_) for i, c in enumerate('MOTHS')] + [pipe([(4, 4), (44, 4), (44, 172), (4, 172), (4, 3)], P_)], (60, 12, 22))
def west(p, t, a=(92, 60, 38), c=(236, 214, 160)): p.rect(0, 0, p.w, p.h, a); r = rnd(len(t)); [p.line([(0, y), (p.w, y + 1)], tuple(int(q*(.7 + .5*s)) for q in a), .8) for y, s in zip(r.random(30)*p.h, r.random(30))]; p.rect(3, 3, p.w - 3, p.h - 3, c, 1, o=1, w=1.4); p.text(p.w/2, p.h/2 + 1, t, 'rye', 26, c, fit=p.w - 22)
for n, t, w, a in (('saloon', 'Dusty Creek Saloon', 208, (110, 34, 30)), ('store', 'General store', 168, (44, 70, 60)), ('sheriff', 'Sheriff', 112, (70, 56, 40)), ('livery', 'Livery stable', 168, (92, 60, 38)), ('bank', 'Bank', 96, (50, 52, 60))): PICS[n] = (w, 40, lambda p, t=t, a=a: west(p, t, a))
def board(p, t, a, c=W_, s=20): p.rect(0, 0, p.w, p.h, a); p.g.rectangle([0, 0, 9999, 9999], fill=110); p.text(p.w/2, p.h/2 + 1, t, 'archivo', s, c, 170, w=900, x_=110, fit=p.w - 12)
for n, t, a in (('fresh', 'Fresh', (40, 140, 70)), ('frozen', 'Frozen', (40, 120, 190)), ('tinned', 'Tins and jars', (200, 90, 30)), ('bakery', 'Bakery', (170, 110, 50)), ('corner', 'Corner market', (196, 36, 44)), ('canteen', 'Canteen', (30, 90, 90)), ('wardrobe', 'Wardrobe', (130, 40, 90)), ('prophouse', 'Prop house', (40, 44, 54)), ('workshop', 'Workshop', (200, 140, 30)), ('trailers', 'Base camp', (50, 70, 110))): PICS[n] = (128, 34, lambda p, t=t, a=a: board(p, t, a))
@pic('show', 208, 88)
def _(p): p.ramp((40, 16, 100), (120, 20, 120)); p.g.rectangle([0, 0, 9999, 9999], fill=130); [p.poly([(104, 44), (104 + 200*math.cos(a), 44 + 200*math.sin(a)), (104 + 200*math.cos(a + .13), 44 + 200*math.sin(a + .13))], (90, 30, 150)) for a in np.arange(0, 6.28, .26)]; p.text(104, 34, 'Double', 'bungee', 34, (255, 220, 90), 255); p.text(104, 64, 'or nothing', 'bungee', 21, W_, 255)
@pic('gate', 336, 60)
def _(p): neon(p, [tube(182, 31, 'Nightjar Studios', 'limelight', 35, (255, 190, 90), fit=276), lambda p: bird(p, 26, 28, 19, (255, 232, 190), 255)], (14, 15, 20), 9, 1.2)
@pic('pirate', 80, 56)
def _(p): p.rect(0, 0, 80, 56, (16, 15, 18)); p.oval(28, 8, 52, 32, W_); p.rect(33, 28, 47, 37, W_, 2); [p.oval(x, 17, x + 6, 24, (16, 15, 18)) for x in (32, 42)]; p.poly([(40, 24), (37.6, 28), (42.4, 28)], (16, 15, 18)); [p.line([(16, a), (64, b)], W_, 3.4) for a, b in ((38, 50), (50, 38))]
@pic('earth', 124, 124)
def _(p):
    p.rect(0, 0, 124, 124, (6, 6, 10)); n = 124*4; y, x = np.mgrid[0:n, 0:n]/n*2 - 1; r = np.hypot(x, y)/.94; z = np.sqrt(np.clip(1 - r*r, 0, 1)); q = rnd(9); f = sum(np.sin(x*a*3 + b*6)*np.cos(y*c*4 + d*6)*e for a, b, c, d, e in q.random((14, 5))); land = np.clip((f - .2)*3, 0, 1)[..., None]; w = sum(np.sin((x + y*.4)*a*9 + b*6 + np.sin(y*c*8)*2)*d for a, b, c, d in q.random((9, 4))); cl_ = np.clip(w - .9, 0, 1)[..., None]; sh = np.clip(.12 + 1.2*(x*-.62 + y*-.35 + z*.70), .02, 1)[..., None]
    c = (np.array([.10, .28, .58])*(1 - land) + np.array([.34, .42, .22])*land)*(1 - cl_) + .95*cl_; c = c*sh + np.array([.2, .45, .9])*np.clip(r[..., None] - .78, 0, 1)*sh*1.4; m = (r < 1)[..., None]; p.set(np.where(m, c, .02)); p.gl = Image.fromarray(np.where(m[..., 0], 235, 0).astype(np.uint8)); p.g = ImageDraw.Draw(p.gl)
@pic('menu', 128, 88)
def _(p): p.rect(0, 0, 128, 88, (28, 34, 32)); p.rect(0, 0, 128, 88, (120, 84, 50), 0, o=1, w=3); p.text(64, 14, 'Tonight', 'pacifico', 15, (250, 240, 210)); [p.text(12, 32 + i*13, t, 'special-elite', 9, (226, 226, 214), a='lm') or p.text(116, 32 + i*13, c, 'special-elite', 9, (246, 200, 100), a='rm') for i, (t, c) in enumerate((('Noodle soup', '4'), ('Toast, any', '2'), ('Cold pizza', '3'), ('Night coffee', '1')))]
@pic('lcd', 48, 14)
def _(p): p.rect(0, 0, 48, 14, (30, 6, 6), 1, 40); p.text(24, 7.4, '10:00', 'archivo', 10, (255, 90, 70), 255, x_=120)
@pic('quiet', 96, 40)
def _(p): p.rect(0, 0, 96, 40, W_); p.rect(2, 2, 94, 38, R_, 1, o=1, w=2); p.text(48, 14, 'Quiet please', 'archivo', 11, R_, w=900); p.text(48, 28, 'Somebody here is a chair', 'archivo', 6.5, K_, w=600)
@pic('gauge', 40, 40)
def _(p): p.rect(0, 0, 40, 40, (40, 42, 46)); p.oval(2, 2, 38, 38, (180, 160, 110)); p.oval(4, 4, 36, 36, (246, 242, 230)); [p.line([(20 + 12*math.cos(a), 20 - 12*math.sin(a)), (20 + 15*math.cos(a), 20 - 15*math.sin(a))], K_, 1) for a in np.linspace(-.7, 3.84, 10)]; p.line([(20, 20), (28, 11)], R_, 1.6)
@pic('coffee', 40, 40)
def _(p): p.ramp((70, 74, 80), (30, 32, 36)); p.rect(6, 5, 34, 14, (20, 50, 70), 1, 160); p.text(20, 9.6, 'Espresso', 'archivo', 5.5, W_, 255); [p.oval(6 + i*10, 18, 13 + i*10, 25, c, 200) for i, c in enumerate(((250, 180, 60), (90, 220, 140), (240, 90, 70)))]; p.rect(8, 29, 32, 36, (8, 8, 10), 1, 0)

# ---------------------------------------------------------------- shelves in the shop, painted skies
def goods(Pic, N): # four rows of things for sale, as somebody sees them in a shelf
    p = Pic(N, N, (22, 20, 22)); r = rnd(21); cols = [(206, 50, 46), (240, 180, 50), (50, 130, 80), (40, 90, 170), (236, 232, 220), (230, 110, 40), (110, 60, 130), (60, 170, 180), (150, 90, 50)]
    for row in range(4):
        y1 = (row + 1)*128 - 6; x = 2; p.rect(0, y1, 512, y1 + 6, (190, 192, 196))
        while x < 508:
            k = [0, 1, 2, 3][(row + (r.random() < .25)) % 4]; n = r.integers(3, 7); c = cols[r.integers(9)]; c2 = cols[r.integers(9)]; w, h = ((22, 84), (17, 46), (15, 74), (26, 58))[k]; h = h*(.86 + .3*r.random())
            for _ in range(n):
                if x + w > 511: x = 600; break
                s = .84 + .24*r.random(); q = tuple(int(min(255, e*s)) for e in c)
                if k == 0: p.rect(x, y1 - h, x + w - 1.4, y1, q, 1); p.rect(x + 3, y1 - h + 12, x + w - 5, y1 - h + 30, c2, 1); p.oval(x + 5, y1 - 40, x + w - 6, y1 - 24, (244, 236, 214))
                elif k == 1: [(p.rect(x, y1 - h*(j + 1)/2*1.0 - 1, x + w - 1.2, y1 - h*j/2 - 1, q, 1.5), p.rect(x, y1 - h*(j + .72)/2*1.0 - 1, x + w - 1.2, y1 - h*(j + .28)/2 - 1, (240, 236, 224)), p.rect(x, y1 - h*(j + 1)/2 - 1, x + w - 1.2, y1 - h*(j + 1)/2 + 1, (200, 202, 206))) for j in (0, 1)]
                elif k == 2: p.rect(x + 1, y1 - h*.72, x + w - 2, y1, q, 3); p.rect(x + w*.33, y1 - h, x + w*.6, y1 - h*.68, q, 1); p.rect(x + w*.30, y1 - h - 3, x + w*.64, y1 - h + 2, (240, 240, 236), 1); p.rect(x + 1, y1 - h*.5, x + w - 2, y1 - h*.2, c2)
                else: p.rect(x, y1 - h*.8, x + w - 1.4, y1, q, 5); p.rect(x + 1, y1 - h*.8 - 4, x + w - 2.4, y1 - h*.8 + 3, (214, 190, 120), 1); p.rect(x + 3, y1 - h*.56, x + w - 4.4, y1 - h*.24, (246, 240, 226), 1)
                x += w
            x += r.random()*5
    a = np.asarray(p.im.resize((N, N), Image.LANCZOS), np.float32)/255; y = (np.arange(N) % 128)/128; return a*(.55 + .45*np.clip(y*2.6, 0, 1))[:, None, None], 0.
def books(Pic, N): # four boards full of old books
    p = Pic(N, N, (30, 22, 18)); r = rnd(22); cols = [(124, 40, 36), (44, 66, 92), (52, 84, 62), (156, 116, 62), (88, 56, 40), (196, 178, 140), (70, 44, 74), (40, 44, 50), (150, 78, 40)]
    for row in range(4):
        y1 = (row + 1)*128 - 8; x = 0; p.rect(0, y1, 512, y1 + 8, (104, 70, 44)); p.rect(0, y1, 512, y1 + 1.5, (150, 106, 68))
        while x < 511:
            if r.random() < .05: x += r.integers(5, 16)
            c = cols[r.integers(9)]; h0 = 84 + 26*r.random()
            for _ in range(r.integers(1, 7)):
                w = 7 + 13*r.random(); h = h0*(.93 + .1*r.random()); s_ = .75 + .4*r.random(); q = tuple(int(min(255, e*s_)) for e in c)
                if x + w > 511: x = 600; break
                p.rect(x, y1 - h, x + w - .8, y1, q, 1.2); p.rect(x + w*.3, y1 - h, x + w*.55, y1, tuple(int(min(255, e*1.16 + 5)) for e in q)); g = (214, 176, 96) if r.random() < .7 else (230, 222, 204)
                if r.random() < .8: p.rect(x + .6, y1 - h + 9, x + w - 1.4, y1 - h + 11, g); p.rect(x + .6, y1 - 15, x + w - 1.4, y1 - 13, g)
                if w > 10 and r.random() < .7: p.rect(x + w*.22, y1 - h*.68, x + w*.74, y1 - h*.40, g if r.random() < .5 else (36, 28, 26), 1)
                x += w
    a = np.asarray(p.im.resize((N, N), Image.LANCZOS), np.float32)/255; y = (np.arange(N) % 128)/128; return a*(.42 + .58*np.clip(y*2.2, 0, 1))[:, None, None], 0.
def space(N, fbm, smooth, mix): # stars and clouds of gas on black cloth. Wraps around both ways
    a, b, d = fbm(2.3, 721, 1.6), fbm(2.0, 722, 3.), fbm(1.6, 723, 7.); c = np.ones((N, N, 3), np.float32)*np.array([.016, .018, .038], np.float32); k = smooth(.48, .80, a)*smooth(.30, .72, b); c = c + k[..., None]*np.array([.20, .10, .34], np.float32) + (smooth(.52, .82, 1 - a)*smooth(.4, .8, d))[..., None]*np.array([.03, .16, .22], np.float32); g = k*.30
    r = rnd(724); yy, xx = np.mgrid[-6:7, -6:7]
    for i in range(1500):
        x, y = r.integers(0, N, 2); m = r.random()**7; q = .35 + .65*m; col = np.array([(1, .93, .84), (.84, .92, 1), (1, 1, 1)][r.integers(3)], np.float32); w = .42 + 1.5*m; f = np.exp(-(xx*xx + yy*yy)/(2*w*w))*q
        if m > .5: f = f + (np.exp(-np.abs(xx)*.9 - np.abs(yy)*4) + np.exp(-np.abs(yy)*.9 - np.abs(xx)*4))*.4*m
        ix = np.ix_((y + np.arange(-6, 7)) % N, (x + np.arange(-6, 7)) % N); c[ix] += f[..., None]*col; g[ix] += f
    return np.clip(c, 0, 1), np.clip(g*.9 + .06, 0, 1)
def jungle(Pic, N): # layers of big leaves in the mist, the front ones dark. Wraps around from side to side
    p = Pic(N, N, (92, 128, 100)); r = rnd(731); p.ramp((150, 180, 138), (40, 70, 52))
    for d, (n, c, y0, y1, L0) in enumerate(((60, (96, 138, 104), 60, 420, 90), (64, (62, 106, 70), 120, 470, 120), (60, (36, 78, 46), 210, 512, 150), (46, (18, 48, 30), 330, 560, 190))):
        for i in range(n):
            x, y, a, ln = r.random()*N, y0 + (y1 - y0)*r.random(), -math.pi/2 + (r.random() - .5)*2.7, L0*(.55 + .7*r.random()); w = ln*(.09 + .16*r.random()); cv = (r.random() - .5)*1.5; s_ = .84 + .34*r.random(); q = tuple(int(min(255, e*s_)) for e in c); hi = tuple(int(min(255, e*1.28 + 8)) for e in q)
            for ox in (-N, 0, N):
                mid = [(x + ox + math.cos(a + cv*t)*ln*t, y + math.sin(a + cv*t)*ln*t) for t in np.linspace(0, 1, 9)]; wd = [w*math.sin(math.pi*min(1, t*.92 + .08))**.8 for t in np.linspace(0, 1, 9)]; nx, ny = -math.sin(a + cv*.5), math.cos(a + cv*.5); p.poly([(u + nx*k, v + ny*k) for (u, v), k in zip(mid, wd)] + [(u - nx*k, v - ny*k) for (u, v), k in zip(mid[::-1], wd[::-1])], q); p.poly([(u + nx*k*.9, v + ny*k*.9) for (u, v), k in zip(mid, wd)] + mid[::-1], hi); p.line(mid, tuple(int(e*.72) for e in q), 1.4)
    return np.asarray(p.im.resize((N, N), Image.LANCZOS), np.float32)/255, 0.
def sky(N, fbm, smooth, mix, U, V): # four painted skies, each half as wide: noon in the desert, a storm, evening, the city from far away. They wrap around from side to side
    h = N//2; out = np.zeros((N, N, 3), np.float32); u, v = np.meshgrid((np.arange(h) + .5)/h, 1 - (np.arange(h) + .5)/h); f = lambda b, s, sx, sy: fbm(b, s, 1, 1e9, sx, sy)[::2, ::2]; br = fbm(1.1, 709, 8, 1e9, .5, 2.)[::2, ::2]
    def put(x, y, c): out[y*h:y*h + h, x*h:x*h + h] = c*(.95 + .1*br[..., None])
    lerp = lambda a, b, k: np.array(a, np.float32)*(1 - k[..., None]) + np.array(b, np.float32)*k[..., None]
    c = lerp((.96, .84, .64), (.34, .58, .78), smooth(0, .8, v)); w = smooth(.50, .72, f(2.2, 701, 2.6, .8)); c = mix(c, np.ones((h, h, 3), np.float32)*np.array([.99, .95, .88], np.float32), w*.8*smooth(.15, .4, v)); m = .16 + .07*np.sin(u*12.566) + .05*np.round(np.sin(u*25.13 + 1)*1.2)/1.2; c = np.where((v < m)[..., None], lerp((.74, .42, .28), (.86, .58, .40), v/np.maximum(m, .01)), c); put(0, 0, c)
    a = f(2.0, 702, 2.4, .9); c = lerp((.10, .14, .18), (.46, .52, .54), smooth(.35, .75, a))*(.55 + .6*(1 - v))[..., None]; put(1, 0, c)
    c = lerp((.96, .52, .30), (.18, .14, .36), smooth(0, .75, v)); w = smooth(.50, .68, f(2.1, 703, 3.4, .7)); c = mix(c, lerp((1., .70, .46), (.46, .26, .46), smooth(0, .7, v)), w*.85); put(0, 1, c)
    c = lerp((.42, .30, .34), (.05, .07, .15), smooth(0, .6, v)); r = rnd(704); 
    for d in range(3):
        x = 0
        while x < h: w = int(8 + r.random()*20); t = (.12 + .30*r.random()**1.6)*(1.15 - d*.25); y0 = int(h*(1 - t)); k = (.13, .09, .05)[d]; c[y0:, x:x + w] = np.array([k, k*1.05, k*1.5]); [c.__setitem__((slice(j, j + 2), slice(i, i + 2)), np.array([.95, .74, .42])*(.5 + .5*r.random())) for j in range(y0 + 4, h - 3, 6) for i in range(x + 2, min(h, x + w) - 3, 5) if r.random() < .22 + .1*d]; x += w
    put(1, 1, c); return np.clip(out, 0, 1), 0.
