"""Everything that is written or printed in the building. pages(): the small pictures on the things (four layers, 512 each). python signs.py -> signs.png (2048, what hangs on walls or is painted on the floor; the fourth channel says where there is something) and signs.json (place on the picture, size in metres)."""
import json, math, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = os.environ.get('OUT', H + '/../out/quiet/') + '/'
THING, SIGN = {}, {}; W, K, R, G, Y, B = (243, 239, 228), (22, 22, 26), (196, 44, 36), (30, 120, 72), (240, 186, 50), (34, 74, 150); INK, PAPER, CREAM = (38, 40, 52), (238, 232, 214), (244, 232, 200)
def thing(n, w, h):
    def f(fn): THING[n] = (w, h, fn); return fn
    return f
def sign(n, w, h, m, kind='paper', k=1.): # m: how many metres it is wide. kind: paper, plate, board, paint (only the strokes are there), cut (only what was drawn)
    def f(fn): SIGN[n] = (w, h, fn, m, kind, k); return fn
    return f
def rnd(s): return np.random.default_rng(s)
def lines(p, x, y, rows, f, size, c, gap, a='lm', **o): [p.text(x, y + i*gap, t, f, size, c, a=a, **o) for i, t in enumerate(rows)]
def scrawl(p, x0, x1, y, seed, c=(60, 62, 74), w=.9, amp=1.5): # a line of handwriting nobody can read
    r = rnd(seed); x = x0; pts = []
    while x < x1:
        ln = min(x1 - x, 5 + r.random()*12); n = max(3, int(ln/1.3)); pts = [(x + ln*i/n, y + (r.random() - .5)*2*amp*(1.6 if r.random() < .16 else 1)) for i in range(n + 1)]; p.line(pts, c, w); x += ln + 2.6
def person(p, x, y, s, c): p.oval(x - .24*s, y - .98*s, x + .24*s, y - .46*s, c); p.poly([(x - .52*s, y), (x - .48*s, y - .26*s), (x - .30*s, y - .40*s), (x + .30*s, y - .40*s), (x + .48*s, y - .26*s), (x + .52*s, y)], c)
def star(p, x, y, r, c, n=5, k=.42, a0=-math.pi/2): p.poly([(x + (r if i % 2 == 0 else r*k)*math.cos(a0 + math.pi*i/n), y + (r if i % 2 == 0 else r*k)*math.sin(a0 + math.pi*i/n)) for i in range(2*n)], c)
def rays(p, x, y, R_, n, c, a0=0.): [p.poly([(x, y), (x + R_*math.cos(a0 + 2*math.pi*i/n), y + R_*math.sin(a0 + 2*math.pi*i/n)), (x + R_*math.cos(a0 + 2*math.pi*(i + .5)/n), y + R_*math.sin(a0 + 2*math.pi*(i + .5)/n))], c) for i in range(n)]
def bolt(p, x, y, s, c): p.poly([(x + .10*s, y - .5*s), (x - .26*s, y + .06*s), (x - .03*s, y + .06*s), (x - .12*s, y + .5*s), (x + .26*s, y - .10*s), (x + .04*s, y - .10*s)], c)

# ---------------------------------------------------------------- enamel plates and painted boards
@sign('park1', 150, 92, .92, 'plate')
def _(p): p.rect(0, 0, 150, 92, B, 5); p.rect(3, 3, 147, 89, W, 4, o=1, w=1.4); p.rect(10, 11, 46, 47, W, 4); p.text(28, 29.5, 'P', 'archivo', 36, B, w=900, x_=115); p.text(54, 21, 'Parking for', 'archivo', 14.5, W, a='lm', w=700); p.text(54, 38, 'residents only', 'archivo', 14.5, W, a='lm', w=700, fit=88); p.text(75, 64, 'Visitors, please park outside', 'archivo', 9.2, W, w=500, fit=130); p.text(75, 78, 'By order of the Secretary', 'archivo', 8, (190, 208, 240), w=500)
@sign('park2', 150, 92, .92, 'plate')
def _(p): p.rect(0, 0, 150, 92, Y, 5); p.rect(3, 3, 147, 89, K, 4, o=1, w=1.6); p.oval(10, 16, 58, 64, R); p.oval(16, 22, 52, 58, Y); p.line([(18, 24), (50, 56)], R, 6); p.text(34, 40, 'P', 'archivo', 24, K, w=900); p.line([(18, 24), (50, 56)], R, 5); p.text(66, 26, 'Do not', 'archivo', 17, K, a='lm', w=900); p.text(66, 45, 'park here', 'archivo', 17, K, a='lm', w=900, fit=78); p.text(66, 62, 'Driveway', 'archivo', 11, K, a='lm', w=600); p.text(75, 80, 'Tyres will be locked. Fine 500', 'archivo', 8.6, K, w=600, fit=134)
@sign('arrow', 110, 110, .9, 'paint')
def _(p): c = (236, 178, 40); p.poly([(55, 8), (92, 48), (68, 48), (68, 78), (42, 78), (42, 48), (18, 48)], c); p.text(55, 96, 'Way out', 'archivo', 18, c, w=900)
@sign('storage', 160, 50, 1.3, 'plate')
def _(p): p.rect(0, 0, 160, 50, (52, 60, 62), 3); p.rect(2, 2, 158, 48, (200, 200, 190), 2, o=1, w=1.); p.text(80, 20, 'Storage cages', 'archivo', 17, W, w=800, fit=144); p.text(80, 37, 'Lock up. The society is not responsible', 'archivo', 7.4, (200, 200, 190), w=500, fit=146)
@sign('danger', 100, 124, .62, 'plate')
def _(p): p.rect(0, 0, 100, 124, W, 4); p.rect(3, 3, 97, 121, R, 3, o=1, w=2.2); p.rect(3, 3, 97, 30, R, 3); p.text(50, 17, 'Danger', 'archivo', 20, W, w=900, x_=112); p.poly([(50, 35), (84, 91), (16, 91)], R); p.poly([(50, 42), (77, 87), (23, 87)], W); bolt(p, 50, 69, 32, R); p.text(50, 101, '440 volts', 'archivo', 15, K, w=900); p.text(50, 114, 'Khatra. Haath mat lagana', 'archivo', 7, R, w=700, fit=86)
def plate(n, t, s, f, size, bg, c): # the name beside the door of a flat
    @sign(n, 96, 38, .46, 'plate')
    def _(p): p.ramp(bg, tuple(int(q*.72) for q in bg)); p.rect(1.5, 1.5, 94.5, 36.5, c, 2, o=1, w=.8); p.text(48, 16 if s else 19, t, f, size, c, fit=84); s and p.text(48, 29, s, 'archivo', 6.4, c, w=500, fit=82); [p.oval(x - 1.3, 17.6, x + 1.3, 20.2, tuple(int(q*.5) for q in c)) for x in (5, 91)]
plate('name1', 'Sharma niwas', 'Ring the bell only once', 'rye', 13.5, (116, 74, 42), (240, 206, 130)); plate('name2', 'The Kapoors', 'Beware of the aunty', 'limelight', 14, (170, 132, 66), (40, 26, 14)); plate('name3', 'D. Mehta', 'Chartered accountant', 'archivo', 15, (238, 234, 222), (36, 44, 70)); plate('name4', 'Khan villa', 'Shoes outside, please', 'pacifico', 13.5, (28, 62, 66), (232, 220, 186))
@sign('welcome', 300, 112, 2.1, 'board')
def _(p):
    p.ramp((20, 58, 46), (10, 34, 28)); p.rect(4, 4, 296, 108, (206, 164, 84), 3, o=1, w=2.); p.rect(8, 8, 292, 104, (206, 164, 84), 2, o=1, w=.7); p.text(151.4, 42.4, 'Shanti Heights', 'limelight', 36, (60, 40, 10), fit=264); p.text(150, 41, 'Shanti Heights', 'limelight', 36, (240, 204, 120), fit=264); p.line([(70, 65), (230, 65)], (206, 164, 84), .8); p.text(150, 77, 'Co-operative housing society', 'archivo', 12.5, (232, 222, 196), w=600); p.text(150, 93, 'Peace is our habit. Since 1987', 'archivo', 8.6, (190, 178, 140), w=500)
@sign('chairmen', 150, 200, 1.05, 'board')
def _(p):
    p.ramp((96, 56, 32), (62, 34, 20)); p.rect(4, 4, 146, 196, (214, 172, 92), 2, o=1, w=1.4); p.text(75, 22, 'Our Secretaries', 'limelight', 16, (240, 204, 120), fit=128); p.line([(24, 34), (126, 34)], (214, 172, 92), .7); q = [('1987', 'R. Bhalla'), ('1991', 'S. Iyer'), ('1994', 'P. D. Rane'), ('1999', 'V. Malhotra'), ('2003', 'K. Dsouza'), ('2004', 'K. Dsouza'), ('2008', 'H. C. Batra'), ('2012', 'H. C. Batra'), ('2016', 'H. C. Batra'), ('2020', 'H. C. Batra'), ('2024', 'H. C. Batra')]
    for i, (a, b) in enumerate(q): p.text(18, 47 + i*13, a, 'archivo', 9.4, (232, 200, 130), a='lm', w=600); p.text(50, 47 + i*13, b, 'archivo', 9.4, (236, 218, 180), a='lm', w=600)
    p.text(75, 190, 'No elections are planned', 'archivo', 6.6, (190, 150, 90), w=500)
@sign('beauty', 200, 84, 1.5, 'board')
def _(p): p.ramp((196, 54, 110), (120, 24, 84)); p.oval(-30, -60, 110, 80, (210, 84, 136)); p.text(106, 36, 'Glow up', 'pacifico', 34, W, fit=150); p.text(106, 63, 'Beauty parlour. Ladies only', 'archivo', 11, (252, 214, 228), w=600, fit=170); star(p, 24, 24, 9, (250, 210, 120), 4, .28); star(p, 180, 62, 7, (250, 210, 120), 4, .28); star(p, 176, 20, 5, W, 4, .28)
@sign('chemist', 200, 74, 1.6, 'board')
def _(p): p.ramp((20, 112, 72), (10, 76, 50)); p.rect(10, 12, 60, 62, W, 6); p.rect(29, 19, 41, 55, G, 1); p.rect(17, 31, 53, 43, G, 1); p.text(72, 29, 'Life line chemist', 'archivo', 18, W, a='lm', w=800, fit=120); p.text(72, 51, 'Open 24 hours. Cash only', 'archivo', 10.5, (206, 236, 216), a='lm', w=500)
@sign('works', 150, 104, 1.1, 'plate')
def _(p): p.rect(0, 0, 150, 104, Y, 3); [p.poly([(x, 16), (x + 12, 0), (x + 24, 0), (x + 12, 16)], K) for x in range(-20, 160, 24)]; [p.poly([(x, 104), (x + 12, 88), (x + 24, 88), (x + 12, 104)], K) for x in range(-20, 160, 24)]; p.text(75, 36, 'Work in progress', 'archivo', 16.5, K, w=900, fit=138); p.text(75, 55, 'Since March 2019', 'archivo', 10.5, K, w=600); p.text(75, 74, 'Helmet compulsory', 'archivo', 12.5, R, w=800)

# ---------------------------------------------------------------- notices on paper
def note(p, bg=PAPER): p.rect(0, 0, p.w, p.h, bg)
def letterhead(p, y=12): p.text(p.w/2, y, 'Shanti Heights society', 'archivo', min(9.4, p.w*.072), (30, 80, 62), w=800, fit=p.w - 16); p.line([(8, y + 7), (p.w - 8, y + 7)], (30, 80, 62), .8)
@sign('rules', 124, 164, .68)
def _(p):
    note(p); letterhead(p); p.text(62, 32, 'House rules', 'archivo', 16, K, w=900)
    for i, t in enumerate(('No noise after 11 pm.', 'No cricket in the corridor.', 'No running on the stairs.', 'Visitors sign the register.', 'Shoes stay outside the flat.', 'Pay your dues by the 10th.')): p.oval(9, 45.5 + i*14, 18, 54.5 + i*14, K); p.text(13.5, 50.2 + i*14, str(i + 1), 'archivo', 6.6, PAPER, w=800); p.text(23, 50 + i*14, t, 'archivo', 8.6, INK, a='lm', w=500, fit=95)
    p.rect(7, 130, 117, 156, R, 2); p.text(62, 138, 'After 11 pm stay in your flat.', 'archivo', 8, W, w=800, fit=100); p.text(62, 149, 'We will not say it twice.', 'archivo', 7.4, W, w=500)
@sign('dues', 120, 152, .62)
def _(p):
    note(p, (240, 236, 222)); letterhead(p); p.text(60, 31, 'Dues pending', 'archivo', 15, R, w=900); r = rnd(5)
    for i, f in enumerate((102, 204, 304, 307, 402, 405, 501, 603)): y = 46 + i*10; p.line([(10, y + 5), (110, y + 5)], (196, 190, 172), .5); p.text(12, y, f'Flat {f}', 'special-elite', 8, INK, a='lm'); p.text(108, y, f'{int(r.integers(12, 96))*100}', 'special-elite', 8, INK, a='rm')
    p.oval(5, 59, 62, 73, R, o=1, w=1.); p.text(60, 133, 'Pay by tonight, or we come', 'archivo', 7.6, K, w=700); p.text(60, 143, 'to your door to collect.', 'archivo', 7.6, K, w=700)
@sign('quiet', 156, 96, .92)
def _(p): p.rect(0, 0, 156, 96, (26, 34, 58)); p.rect(3, 3, 153, 93, (226, 206, 150), 2, o=1, w=.9); p.oval(12, 20, 54, 62, (238, 216, 150)); p.oval(24, 14, 62, 52, (26, 34, 58)); star(p, 46, 26, 4, (238, 216, 150)); star(p, 56, 40, 2.6, (238, 216, 150)); p.text(70, 27, 'Quiet hours', 'archivo', 15, W, a='lm', w=900, fit=78); p.text(70, 47, '11 pm to 6 am', 'archivo', 12, (238, 216, 150), a='lm', w=700, fit=78); p.text(78, 78, 'Everybody is asleep. Keep it that way.', 'archivo', 7.6, (200, 204, 216), w=500, fit=140)
@sign('norun', 140, 94, .84)
def _(p): note(p, (246, 242, 232)); p.oval(10, 20, 62, 72, R); p.oval(16, 26, 56, 66, (246, 242, 232)); p.oval(37, 29, 43, 35, K); [p.line(q, K, 3) for q in ([(39, 37), (34, 48), (40, 54), (38, 62)], [(34, 48), (27, 52), (22, 50)], [(38, 39), (46, 44), (50, 40)], [(38, 39), (30, 38), (27, 44)])]; p.line([(19, 29), (53, 63)], R, 4.4); p.text(70, 30, 'No running', 'archivo', 13.5, K, a='lm', w=900, fit=64); p.text(70, 46, 'in the', 'archivo', 11, K, a='lm', w=600); p.text(70, 61, 'corridor', 'archivo', 13.5, K, a='lm', w=900); p.text(70, 84, 'Somebody always hears you', 'archivo', 7.4, INK, w=500)
@sign('lost', 104, 138, .5)
def _(p):
    note(p); p.text(52, 16, 'Lost cat', 'archivo', 18, R, w=900); p.rect(14, 28, 90, 88, (196, 190, 170)); c = (52, 46, 44); p.oval(36, 44, 68, 74, c); p.poly([(37, 54), (36, 35), (50, 46)], c); p.poly([(67, 54), (68, 35), (54, 46)], c); p.poly([(34, 88), (40, 70), (64, 70), (70, 88)], c); p.oval(42, 54, 49, 61, (236, 200, 70)); p.oval(55, 54, 62, 61, (236, 200, 70)); p.oval(44.6, 54.5, 46.4, 60.5, K); p.oval(57.6, 54.5, 59.4, 60.5, K); p.poly([(50, 64), (54, 64), (52, 66.6)], (210, 130, 120)); [p.line([(x, 66), (x + s*12, 64 + d)], (150, 146, 140), .5) for x, s in ((46, -1), (58, 1)) for d in (0, 3)]
    p.text(52, 97, 'Answers to Billu', 'special-elite', 9, INK); p.text(52, 108, 'Last seen on the stairs', 'special-elite', 7.2, INK); [p.line([(8 + i*11, 118), (8 + i*11, 138)], (170, 164, 146), .5) for i in range(9)]; [p.rect(8 + i*11 + .4, 118, 19 + i*11, 138, (120, 116, 104)) for i in (2, 5, 6)]
@sign('water', 144, 104, .78)
def _(p): note(p, (236, 240, 238)); p.poly([(26, 18), (38, 40), (37, 52), (26, 58), (15, 52), (14, 40)], (60, 130, 180)); p.oval(13, 32, 39, 58, (60, 130, 180)); p.text(48, 24, 'Water supply', 'archivo', 15, K, a='lm', w=900, fit=88); p.text(48, 42, '6 to 7 am only', 'archivo', 12.5, (36, 96, 150), a='lm', w=800, fit=88); lines(p, 12, 70, ('The plumber is on floor B2.', 'If you hear him below the water,', 'he is still working.'), 'archivo', 7.8, INK, 10.5, w=500)
@sign('liftoff', 116, 84, .6)
def _(p): note(p, (248, 244, 226)); p.text(58, 24, 'Lift not working', 'special-elite', 12.5, (150, 30, 28), fit=102); p.line([(12, 33), (104, 34)], (150, 30, 28), 1.1); p.text(58, 46, 'Use the stairs', 'special-elite', 10.5, (30, 40, 90)); p.text(58, 59, 'Do not use the stairs at night', 'special-elite', 6.9, (30, 40, 90), fit=100); p.text(86, 74, 'Secretary', 'pacifico', 8.5, (30, 40, 90))
@sign('meeting', 122, 156, .66)
def _(p):
    note(p, (246, 236, 206)); letterhead(p); p.text(61, 36, 'General', 'archivo', 18, K, w=900); p.text(61, 54, 'body meeting', 'archivo', 15, K, w=900, fit=108); p.rect(8, 66, 114, 86, R, 1); p.text(61, 76.5, 'Tonight, 12 am, roof', 'archivo', 9.6, W, w=800, fit=98); lines(p, 61, 97, ('Attendance is compulsory.', 'Nobody leaves early.', 'Tea will be served.'), 'archivo', 8.2, INK, 12, 'mm', w=600); p.line([(64, 136), (112, 136)], INK, .6); scrawl(p, 68, 104, 131, 4, (30, 40, 110), 1.1, 3.4); p.text(88, 143, 'Secretary', 'archivo', 7, INK, w=500)
@sign('laundry', 144, 96, .84)
def _(p): note(p, (240, 240, 232)); [p.line([(8, 20), (136, 20)], K, .9)]; [(p.poly([(x, 20), (x + 20, 20), (x + 20, 42 + d), (x, 42 + d)], c), p.rect(x + 2, 17, x + 4, 23, (150, 110, 70)), p.rect(x + 16, 17, x + 18, 23, (150, 110, 70))) for x, d, c in ((14, 4, (88, 132, 164)), (40, 0, (206, 120, 110)), (66, 6, (220, 190, 120)), (100, 2, (120, 150, 110)))]; p.text(72, 62, 'No clothes on the line after 10 pm', 'archivo', 9, K, w=800, fit=128); p.text(72, 76, 'If a sheet moves without wind,', 'archivo', 7.6, INK, w=500); p.text(72, 86, 'do not turn your back on it.', 'archivo', 7.6, INK, w=500)
@sign('menu', 130, 158, .68)
def _(p):
    p.rect(0, 0, 130, 158, (36, 52, 46)); p.rect(2, 2, 128, 156, (150, 104, 62), 0, o=1, w=3.4); c = (226, 226, 214); p.text(65, 20, 'Mess menu', 'league', 17, c)
    for i, (a, b) in enumerate((('Mon', 'Dal, rice'), ('Tue', 'Dal, roti'), ('Wed', 'Same dal'), ('Thu', 'Rajma'), ('Fri', 'Aloo, roti'), ('Sat', 'Dal again'), ('Sun', 'Maggi'))): p.text(14, 42 + i*15, a, 'league', 10.5, (240, 206, 120), a='lm'); p.text(48, 42 + i*15, b, 'league', 10.5, c, a='lm')
    p.text(65, 148, 'Kitchen closes at 10', 'league', 8.5, (236, 150, 130))

# ---------------------------------------------------------------- posters and charts
@sign('formula', 130, 180, .85)
def _(p):
    note(p, (232, 240, 244)); p.rect(0, 0, 130, 22, (30, 66, 120)); p.text(65, 11.5, 'Physics at a glance', 'archivo', 11, W, w=800); q = ('v = u + at', 's = ut + ½ at²', 'v² = u² + 2as', 'F = ma', 'p = mv', 'W = F · d', 'E = mc²', 'V = IR')
    for i, t in enumerate(q): p.rect(6, 27 + i*13.4, 70, 38.4 + i*13.4, [(250, 232, 176), (216, 232, 206)][i % 2], 1); p.text(10, 33 + i*13.4, t, 'mono-bold', 7, INK, a='lm')
    p.line([(80, 74), (122, 74)], K, 1.2); p.line([(80, 74), (80, 30)], K, 1.2); p.line([(80 + 40*t, 74 - 130*t*(1 - t)) for t in np.linspace(0, 1, 20)], R, 1.6); p.poly([(82, 128), (120, 128), (120, 96)], (246, 200, 90)); p.rect(97, 100, 107, 110, B); p.line([(6, 138), (124, 138)], (150, 170, 190), .6); [p.oval(18 + i*20, 146, 30 + i*20, 158, c, o=1, w=1.6) for i, c in enumerate((R, G, B, Y, R))]; p.line([(12, 152), (118, 152)], K, .8); p.text(65, 170, 'Learn it. She will ask you tonight.', 'archivo', 6.4, INK, w=500, fit=118)
@sign('toppers', 260, 112, 1.8)
def _(p):
    p.ramp((250, 200, 60), (238, 120, 40)); rays(p, 130, 60, 260, 22, (252, 214, 96)); p.text(130, 17, 'Our toppers', 'archivo', 20, (120, 20, 30), w=900, x_=115)
    for i, (n, m) in enumerate((('Meher', '98.4'), ('Kabir', '97.2'), ('Zoya', '96.8'), ('Arjun', '95.0'))): x = 38 + i*61; p.rect(x - 24, 30, x + 24, 84, W, 2); p.rect(x - 21, 33, x + 21, 81, [(150, 190, 214), (214, 176, 150), (170, 200, 160), (196, 170, 206)][i]); person(p, x, 81, 42, (62, 48, 46)); p.text(x, 91, n, 'archivo', 8.6, K, w=800); p.text(x, 102, m + ' percent', 'archivo', 7.2, (120, 20, 30), w=700)
@sign('map', 210, 140, 1.5)
def _(p):
    p.ramp((12, 20, 46), (22, 34, 74)); r = rnd(8); [p.oval(x, y, x + s, y + s, (220, 226, 240)) for x, y, s in zip(r.random(90)*210, r.random(90)*140, .4 + r.random(90)*.9)]; p.text(105, 13, 'The solar system', 'archivo', 12, W, w=800); p.oval(-34, 34, 46, 114, (250, 190, 60)); p.oval(-26, 42, 38, 106, (254, 222, 120)); [p.oval(cx - q, 74 - q, cx + q, 74 + q, (92, 106, 148), o=1, w=.4) for cx, q in ((6, 54), (6, 72), (6, 92), (6, 120), (6, 150), (6, 178))]
    for x, q, c, n in ((58, 3, (190, 170, 150), 'Mercury'), (75, 5, (236, 196, 130), 'Venus'), (95, 5.6, (80, 150, 210), 'Earth'), (113, 4, (206, 96, 60), 'Mars'), (138, 13, (216, 170, 124), 'Jupiter'), (170, 10, (226, 200, 140), 'Saturn'), (192, 6.4, (140, 206, 214), 'Uranus')): p.oval(x - q, 74 - q, x + q, 74 + q, c); p.text(x, 74 + q + 8, n, 'archivo', 5.6, (214, 220, 236), w=600)
    p.oval(152, 70, 188, 78, (236, 214, 160), o=1, w=1.4); p.text(105, 130, 'Distances are not to scale', 'archivo', 5.6, (150, 160, 190), w=500)
@sign('film1', 110, 160, .74)
def _(p): p.ramp((16, 14, 34), (150, 36, 40)); p.oval(26, 26, 84, 84, (244, 214, 150)); [p.poly([(x, 160), (x, y), (x + 13, y), (x + 13, 160)], (20, 14, 26)) for x, y in ((0, 88), (13, 74), (26, 96), (39, 62), (52, 82), (65, 70), (78, 92), (91, 78), (104, 100))]; [p.rect(x, y, x + 2.4, y + 3.4, (250, 196, 90)) for x, y in ((4, 96), (17, 84), (43, 72), (47, 92), (56, 90), (69, 80), (70, 98), (82, 100), (95, 88))]; person(p, 55, 122, 42, (8, 6, 14)); p.rect(0, 120, 110, 160, (8, 6, 14)); p.text(55, 131, 'Raat baaki hai', 'limelight', 15, (250, 206, 110), fit=100); p.text(55, 145, 'The night is not over', 'archivo', 7, (220, 190, 170), w=500); p.text(55, 153, 'Now in cinemas', 'archivo', 5.4, (170, 130, 130), w=500)
@sign('film2', 110, 160, .74)
def _(p): p.ramp((244, 180, 190), (100, 170, 190)); p.oval(-20, 56, 130, 210, (250, 214, 120)); [p.oval(x - 14, 40 + d, x + 14, 68 + d, c) for x, d, c in ((38, 8, (92, 54, 44)), (72, 4, (60, 36, 34)))]; p.poly([(14, 120), (22, 82), (54, 78), (58, 120)], (196, 44, 70)); p.poly([(52, 120), (56, 78), (90, 74), (98, 120)], (40, 80, 120)); p.oval(44, 20, 66, 40, (214, 40, 70)); p.poly([(45, 33), (65, 33), (55, 48)], (214, 40, 70)); p.rect(0, 116, 110, 160, (250, 240, 220)); p.text(55, 131, 'Dil ka signal', 'pacifico', 15, (196, 44, 70), fit=98); p.text(55, 148, 'Full network this Friday', 'archivo', 7.2, INK, w=600)
@sign('cricket', 110, 150, .72)
def _(p): p.ramp((20, 84, 60), (10, 44, 34)); p.oval(-30, 60, 140, 170, (60, 140, 80)); p.poly([(44, 150), (50, 74), (60, 74), (66, 150)], (214, 186, 130)); p.line([(30, 100), (72, 46)], (226, 190, 130), 7); p.line([(72, 46), (80, 35)], (40, 30, 30), 4); p.oval(20, 26, 36, 42, (186, 36, 40)); p.line([(23, 29), (33, 39)], W, .8); p.text(55, 14, 'Corridor cup', 'archivo', 15, (250, 220, 110), w=900, x_=110, fit=100); p.text(55, 124, 'Final tonight', 'archivo', 11.5, W, w=800); p.text(55, 138, 'Floor 3 against floor 4', 'archivo', 7.4, (220, 236, 220), w=500)
@sign('hair', 126, 156, .74)
def _(p):
    p.rect(0, 0, 126, 156, (246, 226, 226)); p.text(63, 14, 'Pick your style', 'archivo', 12, (150, 30, 84), w=900, fit=112); sk = [(206, 158, 124), (176, 126, 92), (222, 178, 146)]
    for i in range(6):
        x, y = 34 + i % 2*58, 46 + i//2*40; h = (36, 24, 24); p.rect(x - 24, y - 18, x + 24, y + 18, [(214, 226, 230), (236, 210, 180), (222, 206, 232)][i % 3], 2); p.oval(x - 7, y - 11, x + 7, y + 8, sk[i % 3]); p.poly([(x - 12, y + 18), (x - 9, y + 10), (x + 9, y + 10), (x + 12, y + 18)], sk[i % 3])
        if i in (0, 3): p.poly([(x - 11, y + 14), (x - 11, y - 8), (x - 6, y - 15), (x + 6, y - 15), (x + 11, y - 8), (x + 11, y + 14), (x + 7, y + 12), (x + 6, y - 6), (x - 2, y - 9), (x - 7, y - 3), (x - 7, y + 12)], h)
        elif i in (1, 4): p.oval(x - 10, y - 17, x + 10, y - 1, h); p.oval(x - 7, y - 9, x + 7, y + 8, sk[i % 3]); p.oval(x - 5, y - 24, x + 5, y - 14, h)
        else: p.oval(x - 13, y - 17, x + 13, y + 7, h); p.oval(x - 6.4, y - 8, x + 6.4, y + 8, sk[i % 3])
    p.text(63, 148, 'No refund', 'archivo', 7.4, (150, 30, 84), w=600)
@sign('eyes', 92, 168, .5)
def _(p): note(p, (248, 246, 240)); [p.text(46, y, t, 'archivo', s, K, w=800, x_=112) for y, t, s in ((27, 'E', 40), (59, 'F P', 24), (83, 'T O Z', 17), (102, 'L P E D', 12), (117, 'P E C F D', 8.6), (129, 'R U N N O W', 6.2), (139, 'B E H I N D Y O U', 4.6))]; p.line([(10, 148), (82, 148)], R, 1.6); p.text(46, 158, 'Cover one eye', 'archivo', 7, INK, w=600)
@sign('hush', 104, 136, .56)
def _(p): p.ramp((214, 236, 236), (150, 196, 200)); sk = (206, 156, 124); p.poly([(16, 104), (28, 82), (76, 82), (88, 104)], W); p.oval(34, 30, 70, 80, sk); p.poly([(33, 52), (34, 34), (52, 22), (70, 34), (71, 52), (64, 42), (40, 42)], (34, 26, 28)); p.poly([(32, 33), (36, 14), (68, 14), (72, 33), (52, 26)], W); p.rect(49, 16, 55, 27, G); p.rect(46.5, 19, 57.5, 24, G); [p.line([(x, 53), (x + 7, 53)], (50, 34, 32), 1.6) for x in (41, 56)]; p.poly([(45, 68), (52, 65.6), (59, 68), (52, 71)], (176, 60, 60)); p.poly([(50, 96), (49, 60), (52, 56), (55.4, 60), (57, 78), (66, 84), (64, 100), (50, 100)], sk); p.line([(52.2, 60), (52.6, 74)], (160, 112, 86), .7); p.rect(0, 104, 104, 136, (20, 84, 92)); p.text(52, 115, 'Silence, please', 'archivo', 11.5, W, w=800, fit=94); p.text(52, 127, 'Patients are not sleeping', 'archivo', 6.8, (200, 230, 232), w=500)
@sign('wedding', 300, 128, 2.7, 'cut')
def _(p):
    c, c2 = (150, 24, 44), (244, 204, 110); [p.text(150 + dx, 46 + dy, 'Aarav weds Naina', 'pacifico', 33, (70, 10, 24)) for dx, dy in ((1.6, 1.8), (1, 1.2))]; p.text(150, 46, 'Aarav weds Naina', 'pacifico', 33, c2); p.text(150, 84, 'With the blessings of the whole society', 'archivo', 9.6, (250, 232, 190), w=600)
    for i in range(61): x = 6 + i*4.8; y = 100 + 16*abs(math.sin(i*math.pi/20)); q = 3.5; p.oval(x - q, y - q, x + q, y + q, [(246, 160, 30), (250, 196, 50), (226, 110, 24)][i % 3]); p.oval(x - q*.5, y - q*.6, x + q*.4, y + q*.3, [(252, 190, 70), (254, 222, 110), (246, 150, 60)][i % 3])
@sign('couple', 160, 150, 1.5, 'cut')
def _(p):
    h = lambda k, c, dx=0: p.poly([(80 + dx + k*16*math.sin(t)**3, 72 + dx - k*(13*math.cos(t) - 5*math.cos(2*t) - 2*math.cos(3*t) - math.cos(4*t))) for t in np.linspace(0, 6.283, 90)], c)
    h(4.3, (90, 12, 26), 2); h(4.3, (190, 30, 52)); h(3.9, (226, 52, 74)); p.text(80, 66, 'A & N', 'limelight', 30, (252, 232, 190)); [p.oval(80 + 4.1*16*math.sin(t)**3 - 2.6, 72 - 4.1*(13*math.cos(t) - 5*math.cos(2*t) - 2*math.cos(3*t) - math.cos(4*t)) - 2.6, 80 + 4.1*16*math.sin(t)**3 + 2.6, 72 - 4.1*(13*math.cos(t) - 5*math.cos(2*t) - 2*math.cos(3*t) - math.cos(4*t)) + 2.6, (250, 214, 120)) for t in np.linspace(0, 6.283, 46)]

# ---------------------------------------------------------------- numbers: painted in a hurry, and on the plates of doors and floors
for d in range(10):
    @sign(f'd{d}', 60, 84, .5, 'spray', .8)
    def _(p, d=d): p.text(30, 42, str(d), 'league', 74, (206, 34, 26))
for k in range(1, 4):
    @sign(f'o{k}', 60, 20, .5, 'spray', .8)
    def _(p, k=k): [p.oval(30 + (i - (k - 1)/2)*17 - 6, 4, 30 + (i - (k - 1)/2)*17 + 6, 16, (206, 34, 26)) for i in range(k)]
for d in range(10):
    @sign(f'n{d}', 34, 48, .17, 'num')
    def _(p, d=d): p.text(17, 24.5, str(d), 'archivo', 48, W, w=800, x_=100)
@sign('door', 110, 74, .36, 'plate')
def _(p): p.rect(0, 0, 110, 74, (22, 40, 78), 9); p.rect(3.5, 3.5, 106.5, 70.5, (226, 224, 210), 7, o=1, w=1.6); [p.oval(x - 2, 35, x + 2, 39, (150, 150, 146)) for x in (10, 100)]
@sign('floor', 130, 74, .78, 'plate')
def _(p): p.rect(0, 0, 130, 74, (120, 26, 30), 6); p.rect(3, 3, 127, 71, (238, 220, 180), 5, o=1, w=1.4); p.text(36, 38, 'Floor', 'archivo', 19, (244, 232, 206), w=700, fit=56)
@sign('up', 96, 96, .6, 'paint')
def _(p): c = (238, 232, 214); p.poly([(48, 6), (84, 42), (62, 42), (62, 66), (34, 66), (34, 42), (12, 42)], c); p.text(48, 83, 'Roof', 'archivo', 19, c, w=900)

# ---------------------------------------------------------------- on the floor
@sign('bay', 120, 240, 2.4, 'road', .7)
def _(p): c = (236, 232, 218); p.rect(2, 2, 7, 238, c); p.rect(113, 2, 118, 238, c); p.rect(2, 2, 118, 7, c)
@sign('way', 60, 130, 1.1, 'road', .8)
def _(p): c = (236, 232, 218); p.poly([(30, 4), (54, 46), (36, 46), (36, 126), (24, 126), (24, 46), (6, 46)], c)
@sign('leak', 120, 120, 2.2, 'pool', .7)
def _(p): r = rnd(21); [p.oval(60 + x - q, 60 + y - q*.8, 60 + x + q, 60 + y + q*.8, (30, 32, 34)) for x, y, q in [(0, 0, 30), (18, 10, 20), (-22, 8, 17), (6, -24, 15), (-8, 26, 14), (34, 20, 9), (-38, -6, 8), (28, -30, 7), (-30, 34, 6), (8, 46, 6)]]
@sign('rug', 210, 150, 2.1, 'cloth')
def _(p):
    p.rect(0, 0, 210, 150, (112, 24, 30)); cs = [(214, 172, 104), (28, 44, 74), (150, 40, 40), (224, 200, 150)]; [p.rect(5 + i*4.4, 5 + i*4.4, 205 - i*4.4, 145 - i*4.4, c) for i, c in enumerate(((28, 44, 74), (206, 164, 96), (112, 24, 30), (28, 44, 74), (128, 30, 34)))]
    [star(p, 27 + i*13, y, 4, (214, 172, 104), 4, .45) for i in range(13) for y in (11.6, 138.4)]; [star(p, x, 24 + i*12.8, 4, (214, 172, 104), 4, .45) for i in range(9) for x in (11.6, 198.4)]
    for k, c in ((52, cs[1]), (44, cs[0]), (39, cs[2]), (28, cs[3]), (22, cs[1]), (12, cs[0])): p.poly([(105 + k*1.45*math.cos(t)*(1 + .10*math.cos(8*t)), 75 + k*math.sin(t)*(1 + .10*math.cos(8*t))) for t in np.linspace(0, 6.283, 80)], c)
    for sx in (-1, 1):
        for sy in (-1, 1): [p.poly([(105 + sx*(78 - q*math.cos(t)*(t < 1.6)), 75 + sy*(48 - q*math.sin(t))) for t in np.linspace(0, 1.57, 12)] + [(105 + sx*78, 75 + sy*48)], c) for q, c in ((32, cs[1]), (25, cs[0]), (17, cs[2]))]
    [p.line([(x, 0), (x, 150)], (90, 18, 24), 1) for x in (0, 210)]
@sign('runner', 70, 200, 1.3, 'cloth', .8)
def _(p): p.rect(0, 0, 70, 200, (134, 20, 28)); p.rect(3, 0, 6, 200, (212, 168, 92)); p.rect(64, 0, 67, 200, (212, 168, 92)); p.rect(8.4, 0, 9.4, 200, (212, 168, 92)); p.rect(60.6, 0, 61.6, 200, (212, 168, 92))
@sign('dust', 120, 120, 2., 'powder', .7)
def _(p): p.rect(0, 0, 120, 120, (206, 200, 186))
@sign('helipad', 200, 200, 9., 'road', .9)
def _(p): c = (238, 228, 196); p.oval(3, 3, 197, 197, c); p.oval(11, 11, 189, 189, (0, 0, 0)); p.g.ellipse([0, 0, 1, 1], fill=0); p.rect(62, 52, 78, 148, c); p.rect(122, 52, 138, 148, c); p.rect(78, 92, 122, 108, c)

# ---------------------------------------------------------------- small pictures on the things
@thing('chalk', 300, 128)
def _(p):
    p.ramp((34, 62, 50), (26, 50, 42)); c = (226, 230, 220); p.text(74, 20, 'Test tomorrow', 'league', 19, c); p.line([(16, 31), (132, 33)], c, 1.2); [p.text(16, 48 + i*17, t, 'league', 13.5, (c, (240, 210, 130), c, c)[i], a='lm') for i, t in enumerate(('s = ut + ½ at²', 'Chapter 7: Waves', 'Roll no. 14, 21, 33 stay back', 'Nobody talks'))]; x0, y0 = 214, 96; p.line([(x0, y0), (x0 + 76, y0)], c, 1.2); p.line([(x0, y0), (x0, 18)], c, 1.2); p.line([(x0 + 74*t, 62 - 30*math.sin(t*12)) for t in np.linspace(0, 1, 50)], (240, 210, 130), 1.5); p.text(252, 110, 'Sit down', 'league', 14, (236, 150, 140)); r = rnd(3); [p.oval(x, y, x + 34, y + 11, (40, 70, 58)) for x, y in zip(150 + r.random(5)*40, 30 + r.random(5)*70)]
@thing('papers', 224, 156)
def _(p):
    p.rect(0, 0, 224, 156, (150, 108, 72)); r = rnd(9); im = p.arr(); im *= (.86 + .28*r.random(im.shape[:2]))[..., None]; p.set(im); q = [(8, 8, 46, 62, PAPER), (60, 12, 40, 50, (250, 236, 170)), (106, 6, 58, 42, (222, 234, 240)), (170, 10, 46, 64, (246, 244, 236)), (10, 78, 56, 68, (250, 224, 214)), (72, 70, 44, 60, (244, 244, 236)), (122, 56, 42, 54, (216, 236, 206)), (122, 116, 44, 34, (250, 236, 170)), (172, 82, 44, 64, PAPER)]
    for i, (x, y, w, h, c) in enumerate(q): p.rect(x + 1.4, y + 1.6, x + w + 1.4, y + h + 1.6, (96, 66, 42)); p.rect(x, y, x + w, y + h, c); p.text(x + w/2, y + 9, ('Notice', 'For sale', 'Yoga', 'Dues', 'Lost key', 'Tuition', 'Maid', 'To let', 'Rules')[i], 'archivo', 8, [R, K, B, K, R, G, K, B, K][i], w=900, fit=w - 6); [scrawl(p, x + 4, x + w - 4 - r.random()*12, y + 18 + j*6, i*20 + j, (110, 108, 104), .8, 1.) for j in range(int((h - 22)/6))]; p.oval(x + w/2 - 2, y + .2, x + w/2 + 2, y + 4.2, [R, B, G, Y][i % 4])
@thing('dial', 44, 44)
def _(p): p.rect(0, 0, 44, 44, (54, 56, 60)); p.oval(2, 2, 42, 42, (30, 31, 34)); p.oval(4, 4, 40, 40, (232, 230, 216)); p.rect(10, 15, 34, 23, K, 1); [p.text(13.4 + i*4.3, 19.2, str((i*7 + 3) % 10), 'mono-bold', 6, W) for i in range(5)]; p.text(22, 30, 'kWh', 'archivo', 5, K, w=700); p.line([(12, 35), (32, 35)], R, .8)
@thing('desk1', 120, 76)
def _(p): p.ramp((20, 40, 66), (10, 20, 38)); p.g.rectangle([0, 0, 9999, 9999], fill=190); p.rect(8, 8, 112, 60, (226, 230, 232), 2, 220); p.rect(8, 8, 112, 16, (40, 96, 76), 2, 200); p.text(12, 12.2, 'Member list', 'archivo', 5.6, W, a='lm', w=700); [(p.rect(12, 20 + i*6, 66 + (i*13 % 30), 22.4 + i*6, (150, 160, 166), 0, 200), p.rect(100, 20 + i*6, 108, 23 + i*6, (214, 60, 50) if i != 3 else (60, 160, 90), 0, 230)) for i in range(6)]; p.text(60, 68, 'All members are awake', 'archivo', 6, (150, 200, 220), 220, w=600)
@thing('desk2', 120, 76)
def _(p): p.ramp((14, 16, 20), (8, 8, 12)); p.g.rectangle([0, 0, 9999, 9999], fill=120); q = [(4, 4), (62, 4), (4, 40), (62, 40)]; [(p.rect(x, y, x + 54, y + 32, (54, 66, 62), 0, 150), p.poly([(x, y + 32), (x + 20, y + 12), (x + 34, y + 12), (x + 54, y + 32)], (92, 106, 98), 170), p.text(x + 3, y + 4.4, f'Cam {i + 1}', 'mono', 4.4, (200, 230, 210), 230, a='lm')) for i, (x, y) in enumerate(q)]; person(p, 90, 34, 15, (18, 22, 22)); p.rect(4, 40, 58, 72, (20, 22, 24), 0, 60); p.text(31, 56, 'No signal', 'mono', 5.6, (160, 170, 166), 190)
@thing('carrom', 148, 148)
def _(p):
    p.ramp((226, 186, 126), (214, 170, 108)); p.rect(20, 20, 128, 128, K, 0, o=1, w=1.); p.rect(27, 27, 121, 121, K, 0, o=1, w=.8); [p.oval(x - 4, y - 4, x + 4, y + 4, R) for x in (23.6, 124.4) for y in (23.6, 124.4)]; p.oval(56, 56, 92, 92, K, o=1, w=1.); p.oval(69, 69, 79, 79, R); star(p, 74, 74, 17, (150, 40, 34), 8, .5); [p.oval(x - 8, y - 8, x + 8, y + 8, (26, 20, 18)) for x in (8, 140) for y in (8, 140)]; r = rnd(4); [p.oval(x - 3.6, y - 3.6, x + 3.6, y + 3.6, c) for x, y, c in [(50, 60, K), (63, 92, W), (96, 84, K), (88, 50, W), (40, 100, W), (104, 110, K), (72, 74, (200, 40, 50)), (80, 79, W), (66, 70, K), (110, 64, W)]]
@thing('keypad', 48, 72)
def _(p): p.ramp((54, 58, 62), (34, 36, 40)); p.rect(5, 5, 43, 19, (16, 44, 30), 1, 120); p.text(24, 12.4, '- - -', 'mono-bold', 9, (120, 250, 160), 240); [(p.rect(5 + i*13, 24 + j*11.4, 16.6 + i*13, 33.6 + j*11.4, (196, 198, 194), 1.5, 40), p.text(10.9 + i*13, 29 + j*11.4, '123456789C0K'[j*3 + i], 'archivo', 7, K, w=800)) for i in range(3) for j in range(4)]
@thing('exitg', 92, 36)
def _(p): p.rect(0, 0, 92, 36, (16, 120, 64), 0, 200); p.rect(2, 2, 90, 34, (190, 240, 206), 1, 230, o=1, w=1.); p.text(57, 18.4, 'Exit', 'archivo', 21, (232, 255, 240), 255, w=900, x_=112); p.oval(15, 6, 20, 11, (232, 255, 240), 255); [p.line(q, (232, 255, 240), 2.4, 255) for q in ([(17.4, 12), (15, 20), (20, 24), (18, 31)], [(15, 20), (10, 25), (6, 24)], [(17, 13.4), (24, 17)], [(17, 13.4), (10, 14), (8, 19)])]
@thing('shelf', 220, 190)
def _(p):
    p.rect(0, 0, 220, 190, (206, 210, 208)); r = rnd(12); cs = [(240, 240, 236), (196, 60, 60), (60, 110, 170), (80, 150, 100), (236, 190, 80), (150, 90, 150), (236, 150, 90)]
    for j in range(4):
        y = 46 + j*47; p.rect(0, y - 46, 220, y, (150, 156, 156)); p.rect(0, y, 220, y + 1.6, (236, 238, 236)); x = 3.
        while x < 208:
            w, h = 8 + r.random()*20, 14 + r.random()*24; c = cs[r.integers(7)]; c2 = cs[r.integers(7)]
            if r.random() < .12: x += w; continue
            if r.random() < .3: w = 10; p.rect(x, y - h, x + w, y, (150, 84, 40), 2); p.rect(x + 2, y - h - 4, x + w - 2, y - h, W, 1); p.rect(x, y - h*.7, x + w, y - h*.25, W)
            else: p.rect(x, y - h, x + w, y, c, .6); p.rect(x, y - h*.45, x + w, y - h*.2, c2); p.rect(x + 2, y - h*.85, x + w*.7, y - h*.7, (40, 44, 60) if c == cs[0] else W)
            p.rect(x + w - .8, y - h, x + w, y, (70, 72, 72)); x += w + 1.2
@thing('file', 40, 60)
def _(p): p.rect(0, 0, 40, 60, (206, 180, 130)); p.rect(5, 6, 35, 26, W); p.text(20, 11, 'File', 'archivo', 6, K, w=700); scrawl(p, 8, 32, 17, 3, INK, .9, 1.); scrawl(p, 8, 28, 22, 4, INK, .9, 1.); p.line([(0, 40), (40, 40)], (150, 40, 40), 2)
@thing('news', 110, 150)
def _(p): p.rect(0, 0, 110, 150, (222, 216, 198)); p.text(55, 11, 'The Night Post', 'limelight', 13, K, fit=100); p.line([(5, 20), (105, 20)], K, .9); p.text(55, 30, 'Whole society awake', 'archivo', 10, K, w=900, fit=100); p.rect(6, 40, 60, 82, (120, 118, 112)); [person(p, x, 82, 24, (60, 58, 56)) for x in (18, 33, 48)]; r = rnd(6); [p.rect(x, y, x + w - r.random()*6, y + 1.5, (110, 108, 102)) for x, w, a, b in ((64, 42, 40, 142), (6, 30, 88, 142), (39, 24, 88, 142)) for y in np.arange(a, b, 3.6)]
@thing('wrap1', 52, 52)
def _(p): p.rect(0, 0, 52, 52, (190, 40, 56)); [star(p, 6.5 + i*13, 6.5 + j*13, 3.4, (246, 206, 110), 5) for i in range(4) for j in range(4)]
@thing('wrap2', 52, 52)
def _(p): p.rect(0, 0, 52, 52, (30, 92, 100)); [p.poly([(x, 52), (x + 52, 0), (x + 58, 0), (x + 6, 52)], (226, 196, 120)) for x in range(-52, 60, 15)]
@thing('wrap3', 52, 52)
def _(p): p.rect(0, 0, 52, 52, (226, 196, 120)); [p.oval(x - 3, y - 3, x + 3, y + 3, (150, 40, 90)) for x in range(0, 60, 13) for y in range(0, 60, 13)]
@thing('aid', 48, 40)
def _(p): p.rect(0, 0, 48, 40, (236, 238, 234)); p.rect(20, 6, 28, 34, G, 1); p.rect(10, 16, 38, 24, G, 1)
@thing('bomb', 60, 36)
def _(p): p.ramp((214, 40, 40), (236, 130, 40)); rays(p, 30, 18, 50, 14, (250, 206, 80)); p.oval(16, 5, 44, 31, (214, 40, 40)); p.text(30, 18.4, 'Dhamaka', 'bungee', 7, W, fit=27)
@thing('cell', 44, 28)
def _(p): p.rect(0, 0, 44, 28, (30, 34, 40)); p.rect(0, 0, 44, 8, (230, 170, 50)); p.text(22, 18, 'Power', 'archivo', 9, W, w=900, fit=38); bolt(p, 37, 4, 7, K)
@thing('hv', 40, 40)
def _(p): p.rect(0, 0, 40, 40, (200, 202, 200)); p.poly([(20, 5), (37, 34), (3, 34)], Y); p.poly([(20, 9), (33.4, 32), (6.6, 32)], K); p.poly([(20, 12), (31, 30.6), (9, 30.6)], Y); bolt(p, 20, 23.4, 14, K)
@thing('reg1', 76, 20)
def _(p): p.rect(0, 0, 76, 20, (240, 238, 226), 2); p.rect(1, 1, 75, 19, K, 1.5, o=1, w=.8); p.text(38, 10.6, 'SH 03 4127', 'mono-bold', 10.4, K, fit=66)
@thing('flats', 64, 20)
def _(p): p.rect(0, 0, 64, 20, (236, 228, 200)); p.text(32, 10.4, 'Flat 304', 'archivo', 10, K, w=700)
@thing('sew', 60, 90)
def _(p): p.ramp((206, 190, 160), (190, 172, 140)); p.oval(18, 10, 42, 40, (66, 52, 46)); p.oval(22, 16, 38, 38, (176, 134, 104)); p.poly([(10, 90), (14, 52), (30, 42), (46, 52), (50, 90)], (110, 46, 50)); p.rect(0, 0, 60, 90, (80, 54, 32), 0, o=1, w=3)
@thing('elder', 92, 116)
def _(p):
    p.ramp((132, 128, 118), (88, 84, 78)); c = (186, 178, 166); p.poly([(8, 116), (16, 84), (36, 76), (56, 76), (76, 84), (84, 116)], (52, 50, 48)); p.poly([(36, 76), (46, 90), (56, 76)], (206, 202, 194)); p.oval(29, 24, 63, 74, c); p.poly([(28, 46), (30, 28), (46, 18), (62, 28), (64, 46), (59, 34), (46, 29), (33, 34)], (214, 212, 206)); [p.oval(x - 7, 43, x + 7, 54, (70, 68, 64), o=1, w=1.3) for x in (38, 54)]; p.line([(45, 47), (47, 47)], (70, 68, 64), 1.2); [p.oval(x - 1.7, 46.6, x + 1.7, 50.4, (48, 46, 44)) for x in (38, 54)]; p.line([(46, 50), (44.6, 58), (47.6, 58.6)], (140, 132, 122), 1.); p.poly([(37, 62), (46, 58.6), (55, 62), (46, 65)], (224, 222, 216)); p.line([(40, 67), (52, 67)], (120, 108, 100), 1.2)
    for i in range(24): t = i/23; x = 6 + 80*t; y = 12 + 78*(1 - (2*t - 1)**2)**.5*.96; q = 4.; p.oval(x - q, y - q, x + q, y + q, [(246, 160, 30), (250, 196, 50), (226, 110, 24)][i % 3]); p.oval(x - q*.6, y - q*.6, x + q*.3, y + q*.3, (254, 214, 100))
@thing('family', 124, 92)
def _(p): p.ramp((176, 190, 196), (206, 196, 176)); p.rect(0, 66, 124, 92, (132, 112, 92)); [(p.oval(x - 7*s, 62 - 44*s, x + 7*s, 62 - 26*s, sk), p.oval(x - 7.6*s, 62 - 47*s, x + 7.6*s, 62 - 34*s, h), p.poly([(x - 14*s, 84), (x - 12*s, 62 - 22*s), (x - 4*s, 62 - 26*s), (x + 4*s, 62 - 26*s), (x + 12*s, 62 - 22*s), (x + 14*s, 84)], c)) for x, s, c, h, sk in ((30, 1., (60, 70, 96), (40, 32, 30), (170, 124, 94)), (54, .94, (170, 44, 60), (34, 26, 26), (190, 142, 110)), (78, .98, (90, 120, 90), (210, 208, 204), (176, 130, 100)), (100, .9, (206, 150, 70), (36, 28, 28), (186, 138, 104)))]
@thing('scope', 64, 40)
def _(p): p.rect(0, 0, 64, 40, (8, 26, 20), 1, 120); p.line([(2, 22), (14, 22), (17, 18), (20, 22), (24, 22), (26, 30), (30, 6), (34, 34), (37, 22), (44, 22), (48, 18), (52, 22), (62, 22)], (110, 255, 160), 1.5, 255); p.text(54, 7, '0', 'mono-bold', 8, (255, 120, 90), 240)
ACT_ = ['post3', 'washp', 'clock', 'spine1', 'spine2', 'spine3', 'spine4', 'rec2', 'rec3', 'tvs', 'quiet', 'up', 'frag', 'gauge', 'globe', 'pain3', 'pain4'] # pictures of the film lot that its things carry
def shelves(sizes, W_, pages_=1): # where everything goes: the highest first, each into the first row with room. sizes: {name: (w, h)}
    rows, at = [[] for _ in range(pages_)], {}
    for n in sorted(sizes, key=lambda n: (-sizes[n][1], -sizes[n][0])):
        w, h = sizes[n]; best = None
        for i in range(pages_):
            for s in rows[i]:
                if s[1] >= h and s[2] + w <= W_ and (best is None or s[1] < best[1][1]): best = (i, s)
        if best is None or best[1][1] > h*1.35:
            for i in range(pages_):
                top = sum(s[1] for s in rows[i])
                if top + h <= W_: rows[i].append([top, h, 0]); best = (i, rows[i][-1]); break
        if best is None: return None, None
        i, s = best; at[n] = (i, s[2], s[0]); s[2] += w
    return at, [sum(s[1] for s in r) for r in rows]
def pages(act, N):
    from look import LAYERS; P = {**{n: act.PICS[n] for n in ACT_}, **THING}; art = [n for n in LAYERS if n.startswith('art')]; k = 2.6
    while True:
        at, end = shelves({n: (round(w*k) + 4, round(h*k) + 4) for n, (w, h, _) in P.items()}, N, len(art))
        if at: break
        k *= .985
    C, A, cells = [np.zeros((N, N, 3), np.float32) for _ in art], [np.zeros((N, N), np.float32) for _ in art], {}
    for n, (w, h, f) in P.items():
        a, b = round(w*k), round(h*k); p = act.Pic(w, h); f(p); i, x, y = at[n]; C[i][y:y + b + 4, x:x + a + 4] = np.pad(np.asarray(p.im.resize((a, b), Image.LANCZOS), np.float32)/255, ((2, 2), (2, 2), (0, 0)), 'edge'); A[i][y:y + b + 4, x:x + a + 4] = np.pad(np.asarray(p.gl.resize((a, b), Image.LANCZOS), np.float32)/255, 2, 'edge'); cells[n] = [art[i], (x + 2)/N, 1 - (y + 2 + b)/N, (x + 2 + a)/N, 1 - (y + 2)/N]
    print('pictures', len(P), f'{k:.2f} points a unit, rows end at', end); return cells, {n: np.dstack([C[i], A[i]]) for i, n in enumerate(art)}
def worn(n, im, al, kind, seed): # paper gets folds and stains, enamel loses chips, paint is thin in places
    h, w = im.shape[:2]; r = rnd(seed); f = lambda s, k=3: np.asarray(Image.fromarray((r.random((max(2, h//s + 2), max(2, w//s + 2)))*255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32)/255; a = f(90)*.5 + f(36)*.3 + f(12)*.2; b = f(5)*.5 + f(2)*.5; y, x = np.mgrid[0:h, 0:w]; s = lambda p, q, v: (lambda t: t*t*(3 - 2*t))(np.clip((v - p)/(q - p), 0, 1)); ed = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y))
    if kind == 'paper': k = .90 + .16*(a - .5)*2 + .05*(b - .5); im = im*k[..., None]*np.array([1, .99, .955]); st = s(.60, .66, a); im = im*(1 - .16*st[..., None]*np.array([.4, .7, 1.])); fy, fx = h*.5 + 3*(f(30) - .5), w*.5 + 3*(f(30) - .5); im = im*(1 - .12*np.exp(-((y - fy)/1.4)**2) - .09*np.exp(-((x - fx)/1.4)**2) + .05*np.exp(-((y - fy - 3)/1.6)**2))[..., None]; im = im*(1 - .22*s(7, 0, ed)*(.5 + a))[..., None]; al = al*(1 - s(.70, .72, f(9)*.6 + f(20)*.4)*s(9, 3, ed))
    elif kind in ('plate', 'board'): im = im*(.90 + .18*(a - .5)*2 + .05*(b - .5))[..., None]; c = s(.72, .74, f(16)*.5 + f(7)*.5)*s(46, 10, ed) if kind == 'plate' else 0*a; im = im*(1 - c[..., None]) + np.array([.24, .15, .10])*c[..., None]*(.7 + .6*b[..., None]); im = im*(1 - .25*s(5, 0, ed))[..., None]
    elif kind in ('paint', 'road'): al = al*(1 - .9*s(.56, .66, f(10)*.45 + f(3)*.35 + a*.2)); im = im*(.86 + .2*b)[..., None]
    elif kind == 'spray': m = np.asarray(Image.fromarray((al*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3.2)), np.float32)/255; al = np.clip(m*1.7 - .25 + (b - .5)*.5*(m > .04), 0, 1); d = np.zeros_like(al); [d.__setitem__((slice(int(h*.5), int(h*(.72 + .26*q))), slice(int(w*c), int(w*c) + 3)), .8) for c, q in zip(.30 + .4*r.random(3), r.random(3))] if n[0] == 'd' else 0; al = np.maximum(al, d*(np.asarray(Image.fromarray((al*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)), np.float32).max(0, keepdims=True) > 90))
    elif kind == 'pool': m = np.asarray(Image.fromarray((al*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5)), np.float32)/255; al = s(.42, .58, m + (a - .5)*.35)*.78; im = np.ones_like(im)*np.array([.12, .125, .13])
    elif kind == 'powder': q = np.hypot((x - w/2)/w*2, (y - h/2)/h*2); al = s(.5, .78, a*.5 + b*.5 + .34*(1 - q))*s(1., .55, q)*.75
    elif kind == 'cloth': im = im*(.80 + .3*(a - .5) + .24*b)[..., None]; im = im*(.94 + .06*((x + y) % 3 > 0))[..., None]; al = al*(ed > 1)
    elif kind == 'cut': im = im*(.95 + .1*a)[..., None]
    return np.clip(im, 0, 1), np.clip(al, 0, 1)
def atlas(act, W_=2048):
    k0 = 3.
    while True:
        at, end = shelves({n: (round(SIGN[n][0]*k0*SIGN[n][5]) + 6, round(SIGN[n][1]*k0*SIGN[n][5]) + 6) for n in SIGN}, W_)
        if at: break
        k0 *= .985
    C, A, out = np.zeros((W_, W_, 3), np.float32), np.zeros((W_, W_), np.float32), {}
    for i, n in enumerate(SIGN):
        w, h, f, m, kind, k = SIGN[n]; a, b = round(w*k0*k), round(h*k0*k); p = act.Pic(w, h, (1, 2, 3)); f(p); im = np.asarray(p.im.resize((a, b), Image.LANCZOS), np.float32)/255; al = np.ones((b, a), np.float32); _, x, y = at[n]
        if kind in ('paint', 'cut', 'spray', 'num', 'road', 'pool'): # only the strokes stay, their colour goes on a little under the edge
            src = np.asarray(p.im, np.int32); mk = (np.abs(src - np.array([1, 2, 3])).sum(-1) > 6) & (src.sum(-1) > 0); m8 = Image.fromarray((mk*255).astype(np.uint8)); al = np.asarray(m8.resize((a, b), Image.LANCZOS), np.float32)/255; c = np.asarray(Image.fromarray((src*mk[..., None]).astype(np.uint8)).resize((a, b), Image.BOX).filter(ImageFilter.GaussianBlur(3)), np.float32); q = np.asarray(m8.resize((a, b), Image.BOX).filter(ImageFilter.GaussianBlur(3)), np.float32)/255; s0 = np.asarray(Image.fromarray((src*mk[..., None]).astype(np.uint8)).resize((a, b), Image.BOX), np.float32); q0 = np.asarray(m8.resize((a, b), Image.BOX), np.float32)/255; mean = src[mk].mean(0); im = np.where(q0[..., None] > .5, s0/np.maximum(q0, .02)[..., None], np.where(q[..., None] > .02, c/np.maximum(q, .02)[..., None], mean))/255
        elif kind == 'plate': mk = Image.new('L', (w*4, h*4), 0); ImageDraw.Draw(mk).rounded_rectangle([0, 0, w*4 - 1, h*4 - 1], 20, fill=255); al = np.asarray(mk.resize((a, b), Image.LANCZOS), np.float32)/255
        im, al = worn(n, im, al, kind, 300 + i); C[y:y + b + 6, x:x + a + 6] = np.pad(im, ((3, 3), (3, 3), (0, 0)), 'edge'); A[y:y + b + 6, x:x + a + 6] = np.pad(al, 3, 'edge' if kind in ('paper', 'board', 'cloth') else 'constant'); out[n] = [round((x + 3)/W_, 5), round(1 - (y + 3 + b)/W_, 5), round((x + 3 + a)/W_, 5), round(1 - (y + 3)/W_, 5), round(m, 3), round(m*h/w, 3)]
    print('signs', len(SIGN), f'{k0:.2f} points a unit, rows end at', end); return C, A, out
if __name__ == '__main__':
    import skins; C, A, at = atlas(skins.act); im = Image.fromarray((np.dstack([C, A])*255 + .5).astype(np.uint8)); im.save(OUT + 'signs.png'); json.dump(at, open(OUT + 'signs.json', 'w')); bg = Image.new('RGB', im.size, (120, 124, 120)); bg.paste(im.convert('RGB'), (0, 0), im.getchannel('A')); bg.save(OUT + 'signs.jpg', quality=90)
