"""The surfaces of the museum, painted from numbers: OUT=folder python skins.py -> skins.png (8 across, 512 each), look.jpg to check them, public/img/gallery/skins.webp and skins-a.webp (4 across).
The fourth channel says how much of the tint a point takes; on the signs how much a point glows. Clean and soft, as if the museum were made of clay."""
import importlib.util, math, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../act']
import look
import numpy as np
from PIL import Image, ImageDraw
from look import LAYERS, L
def load(n, f): s = importlib.util.spec_from_file_location(n, f); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
old = load('old', H + '/../respawn/skins.py'); act = load('actskins', H + '/../act/skins.py'); act.old.T is old.T
N, Yy, Xx, U, V, cl, smooth, mix, fbm, blur, lit, points, courses, tone, rgb, put, boards, g1, g2, g3, big, big2, mid = [getattr(act, k) for k in 'N Yy Xx U V cl smooth mix fbm blur lit points courses tone rgb put boards g1 g2 g3 big big2 mid'.split()]; T = act.T
OUT = os.environ.get('OUT', H + '/../out/gallery/') + '/'; TO = H + '/../../../public/img/gallery/'
def grid(n, m=None, off=0.): # tiles, n across and m up. Distance to the edge in points, a number for each tile, place in the tile 0..1
    m = m or n; y = V*m; r = np.floor(y); x = U*n + off*(r % 2); i = (np.floor(x) % n + n*(r % m)).astype(int); fx, fy = x % 1, y % 1; d = np.minimum(np.minimum(fx, 1 - fx)*N/n, np.minimum(fy, 1 - fy)*N/m); return d, i, fx, fy
def pick(i, seed, n=4096): return np.random.default_rng(seed).random(n)[i]
def bevel(d, a=.6, b=2.6): return cl((d - a)/(b - a))
def plain(): put('plain', rgb(.955*(.96 + .06*big)*(.985 + .03*g1), (1, .997, .99)))
def stucco(): h = fbm(1.9, 1401, 4)*1.1 + fbm(1., 1402, 26)*.16; put('stucco', rgb(.95*(.955 + .06*big)*(.988 + .02*g1)*lit(h, .22), (1, .997, .99)))
def damask(): # tone on tone: a net of curved lines, in every mesh a fruit between two scrolls
    K = 4; q = N*K; im = Image.new('L', (q, q), 0); d = ImageDraw.Draw(im)
    def motif(x, y): # around the middle of a mesh, sizes in parts of the tile
        P = lambda u, v: (x + u*q, y + v*q); dot = lambda u, v, r, c=255: d.ellipse((x + (u - r)*q, y + (v - r)*q, x + (u + r)*q, y + (v + r)*q), fill=c)
        def fruit(h, w, c, dy=0.): t = np.linspace(0, 1, 40); k = w*np.sin(np.pi*t**.80)**.85; d.polygon([P(k_, dy - h*(1 - 2*t_)) for k_, t_ in zip(k, t)] + [P(-k_, dy - h*(1 - 2*t_)) for k_, t_ in zip(k[::-1], t[::-1])], fill=c)
        def scroll(u0, v0, a, turn, l, r, sg): # a stroke that gets thinner and curls up, ends in a ball
            u, v = u0, v0; n = 90
            for i in range(n): t = i/n; b = a + turn*t**1.7; u += sg*math.sin(b)*l/n; v -= math.cos(b)*l/n; dot(u, v, r*(math.sin(math.pi*min(1, .16 + t*.84))**.7*.85 + .12))
            dot(u, v, r*.95)
        for sg in (1, -1): scroll(0, .094, .95, -3.9, .235, .0125, sg); scroll(0, .100, 1.75, 3.6, .120, .0085, sg); scroll(0, -.070, .55, 3.3, .088, .0075, sg)
        fruit(.076, .046, 255, .012); fruit(.060, .034, 95, .014); fruit(.047, .024, 255, .016); [dot(0, v, .0042, 60) for v in (-.012, .004, .020, .036)]; dot(0, -.086, .0115); dot(0, -.110, .0075); dot(0, -.126, .0045); dot(0, .106, .012); dot(0, .128, .007); dot(0, .142, .0045)
    for i in range(-1, 4):
        for j in range(-1, 5): motif((i*.5 + (.25 if j % 2 == 0 else 0))*q, j*.25*q)
    y = np.linspace(-.1, 1.1, 260)
    for i in range(-1, 3):
        for sg in (1, -1): d.line([((i*.5 + .25 + sg*.215*np.sign(math.cos(2*math.pi*v))*abs(math.cos(2*math.pi*v))**.75)*q, v*q) for v in y], fill=200, width=int(.0065*q), joint='curve')
    m = np.asarray(im.resize((N, N), Image.LANCZOS), np.float32)/255; put('damask', rgb((.88 + .04*big)*(.985 + .02*g1)*(1 + .13*m)*lit(blur(m, .8)*2., .5), (1, .985, .95)), 1 - .10*m)
def parquet(): act.parquet(); a = T['parquet']; g = a[..., :3].mean(-1, keepdims=True); a[..., :3] = cl((a[..., :3]*.55 + .45*g.mean()*a[..., :3]/np.maximum(g, .05))*1.22)
def planks(): # calm floor boards, a hand wide
    s, e, i, f = boards(11, 1411, 1.6); w = fbm(1.8, 1412, 1, 1e9, 3.4, .5); ln = np.sin((V*26 + w*7)*6.283)*.5 + .5; r = np.random.default_rng(1413).random(64)[i % 64]; k = (.86 + .14*r)*(.955 + .045*ln)*(.93 + .13*fbm(1., 1414, 5, 1e9, 6., .25)); put('planks', rgb(k*lit(e*1.5, .7)*(.52 + .48*e), (1, .965, .90)), .92)
def grain(): act.grain()
def slate(): d, i, x, y = grid(2, 2); e = bevel(d, .8, 4.); c = fbm(2.1, 1421, 2)*.6 + fbm(1.2, 1422, 9)*.4; r = pick(i, 1423); s = (.88 + .10*r)*(.84 + .28*c)*lit(e*2.2 + c*.7, .5); v = np.exp(-(np.abs(fbm(2.1, 1424, 2.4) - .5)/.006)**2)*.22; put('slate', mix(rgb(.60*(.9 + .2*g1), (1, .97, .92)), rgb(s*(1 + v), (1, .99, 1.02)), e), .30 + .70*e)
def pale(): d, i, x, y = grid(2, 2); e = bevel(d, .5, 3.); r = pick(i, 1431); w = fbm(2.3, 1432, 1.6); v = np.exp(-(np.abs(w - .5)/.016)**2)*.5*smooth(.4, .7, big2); s = (.965 + .03*r)*(.95 + .07*fbm(2., 1433, 2))*lit(e*1.4, .6); put('pale', mix(rgb(.74, (1, .98, .95)) if np.ndim(.74) else rgb(np.full((N, N), .74), (1, .98, .95)), mix(rgb(s, (1, .995, .985)), rgb(s*.86, (1, .99, .97)), v), e), .35 + .55*e)
def mosaic(): # a wall of little tiles, each of another green
    d, i, x, y = grid(16); e = bevel(d, .7, 2.2); r, q = pick(i, 1441), pick(i, 1442); a = mix(np.full((N, N, 3), (.30, .66, .62), np.float32), np.full((N, N, 3), (.50, .80, .60), np.float32), r); a = np.where((q > .84)[..., None], np.array((.86, .90, .80), np.float32), a); a = np.where((q < .13)[..., None], np.array((.16, .46, .50), np.float32), a); s = (.90 + .14*pick(i, 1443))*lit(e*1.6, .8); put('mosaic', mix(rgb(np.full((N, N), .82), (1, .98, .93)), cl(a*1.12)*s[..., None], e), .9)
def check(): d, i, x, y = grid(4); w = (np.floor(U*4) + np.floor(V*4)) % 2; e = bevel(d, .2, 1.8); s = (.955 + .03*pick(i, 1451))*(.965 + .05*big)*lit(e*1.2, .6); put('check', rgb(s*(.72 + .28*e), (1, .995, .98)), w)
def tiles(): d, i, x, y = grid(8); e = bevel(d, .7, 2.6); s = (.93 + .06*pick(i, 1461))*(.97 + .04*big)*lit(e*1.5, .7); put('tiles', mix(rgb(np.full((N, N), .80), (1, .985, .95)), rgb(s, (1, 1, 1)), e), .10 + .90*e)
def metro(): d, i, x, y = grid(4, 10, .5); e = bevel(d, .7, 3.4); s = (.93 + .06*pick(i, 1471))*(.97 + .04*big)*lit(e*2.2, .7); put('metro', mix(rgb(np.full((N, N), .78), (1, .985, .95)), rgb(s, (1, 1, 1)), e), .10 + .90*e)
def terrazzo():
    c = rgb(.945*(.97 + .04*big), (1, .99, .965)); al = np.ones((N, N))
    for seed, n, co, lo in ((1481, 460, (.92, .55, .42), .50), (1482, 460, (.30, .42, .62), .52), (1483, 420, (.95, .78, .44), .54), (1484, 420, (.46, .66, .58), .55), (1485, 620, (.60, .56, .52), .52), (1486, 620, (1., 1., .98), .46)): a, b, w = points(n, seed); r = np.random.default_rng(seed + 9).random(n)[w]; m = smooth(lo + .02, lo + .08, (b - a)/N*math.sqrt(n)*r*1.15); c = mix(c, rgb(np.ones((N, N)), co), m*.92); al = al*(1 - .85*m)
    put('terrazzo', c, al)
def carpet(): d, i, x, y = grid(2); w = (np.floor(U*2) + np.floor(V*2)) % 2; a = np.sin(Xx*math.pi/2.5), np.sin(Yy*math.pi/2.5); p = np.where(w > 0, a[0], a[1])*.5 + .5; s = (.84 + .10*p)*(.92 + .16*fbm(.6, 1491, 22))*(.985 + .015*w); put('carpet', rgb(s*(.93 + .07*bevel(d, .2, 1.4)), (1, 1, 1)))
def concrete(): h = fbm(2., 1501, 3); s = .93*(.90 + .14*big)*(.97 + .04*g1)*lit(h*.9, .5); d, i, x, y = grid(2); put('concrete', rgb(s*(1 - .25*smooth(1.8, .7, d)), (1, .995, .98)), .97)
def brick(): d, i, k = courses(10, 4, 1511, .08); e = bevel(d, 1.2, 4.); r = np.random.default_rng(1512).random(4096)[(i*97 + k*13).astype(int) % 4096]; s = (.80 + .24*r)*(.96 + .07*fbm(1.5, 1513, 5))*lit(e*2.6 + fbm(1.2, 1514, 12)*.5, .7); put('brick', mix(rgb(.86*(.93 + .1*g1), (1, .97, .92)), rgb(s, (1, .95 + 0*r, .92 + 0*r)), e), .12 + .85*e)
def asphalt(): a, b, w = points(5200, 1521); st = np.random.default_rng(1522).random(5200)[w]; s = .80*(.92 + .12*big)*(.95 + .05*g1)*(.94 + .10*st*cl((b - a)/2.)); put('asphalt', rgb(s, (.98, .99, 1.02)), 1)
def paving(): d, i, x, y = grid(4, 4, .5); e = bevel(d, 1., 4.); s = (.86 + .12*pick(i, 1531))*(.95 + .07*fbm(1.7, 1532, 4))*lit(e*2. + g1*.3, .5); put('paving', mix(rgb(np.full((N, N), .60), (1, .98, .95)), rgb(s, (1, .99, .97)), e), .30 + .65*e)
def marble(): act.marble(); a = T['marble']; a[..., :3] = cl(a[..., :3]*.55 + .45*.96)
def fabric(): a, b = np.sin(Xx*math.pi/2), np.sin(Yy*math.pi/2); w = np.where(((Xx//2 + Yy//2) % 2) == 0, a, b)*.035; put('fabric', rgb((.945 + .03*fbm(2.1, 1541, 1.2) + w)*(.98 + .03*g1), (1, .995, .985)))
def metal(): put('metal', rgb(.95*(.96 + .06*big)*(.985 + .03*g1), (.99, 1, 1)))
def ceiling(): d, i, x, y = grid(4); e = smooth(1.2, 2.6, d); a, b = (U*88) % 1 - .5, (V*88) % 1 - .5; dots = smooth(.24, .10, np.hypot(a, b))*smooth(9, 14, d); s = .97*(.985 + .02*pick(i, 1551))*(1 - .16*dots); put('ceiling', rgb(s*(.80 + .20*e)*(1 + .03*smooth(6, 3, d)), (1, .998, .99)))
def stars(): # the ceiling of the night room
    r = np.random.default_rng(1561); c = np.zeros((N, N, 3), np.float32); h = fbm(2.2, 1562, 1.6); q = np.exp(-(np.abs(V - .5 + .16*np.sin(U*6.283))/.16)**2)*(.35 + .9*h); c += np.array((.10, .16, .42), np.float32)*(.75 + .5*h[..., None]) + np.array((.16, .15, .36), np.float32)*(q*.55)[..., None]
    for k in range(330):
        x, y, m = r.random()*N, r.random()*N, r.random()**3; s = .7 + 1.7*m; dx, dy = np.abs(Xx - x), np.abs(Yy - y); d = np.hypot(np.minimum(dx, N - dx), np.minimum(dy, N - dy)); co = np.array(((1, .95, .80), (.85, .92, 1), (1, .85, .75))[r.integers(3)], np.float32); c += co*(cl(1 - d/s)*(.45 + .9*m) + np.exp(-(d/(s*3.2))**2)*.22*m)[..., None]
    put('stars', cl(c), 0)
def crate(): s, e, i, f = boards(5, 1571, 1.2); g = fbm(1., 1572, 6, 1e9, 7., .22); r = np.random.default_rng(1573).random(64)[i % 64]; nail = smooth(4., 2.4, np.hypot(np.minimum(np.abs(U - .05), np.abs(U - .55))*N, (np.abs(f - .5) - .27)*N/5)); put('crate', rgb((.86 + .14*r)*(.86 + .2*g)*lit(e*2., .7)*(.45 + .55*e)*(1 - .5*nail), (1, .95, .86)), .92)
def pop(): # the floor of the pop hall: large loud shapes that run on over the edges
    K = 4; im = Image.new('RGB', (N*K//2, N*K//2), (122, 74, 196)); q = N*K//2; d = ImageDraw.Draw(im); RED, YEL, PIN, TUR, INK, WHT = (232, 66, 58), (255, 200, 48), (250, 130, 172), (48, 186, 178), (44, 30, 84), (252, 246, 232)
    def all_(f): [f(a*q, b*q) for a in (-1, 0, 1) for b in (-1, 0, 1)]
    def blob(cx, cy, r, c, seed, k=.22): R = np.random.default_rng(seed); ph = R.random(3)*6.28; p = [(cx*q + (1 + k*math.sin(2*t + ph[0]) + k*.6*math.sin(3*t + ph[1]))*r*q*math.cos(t), cy*q + (1 + k*math.sin(2*t + ph[0]) + k*.6*math.sin(3*t + ph[1]))*r*q*math.sin(t)) for t in np.linspace(0, 6.283, 90)]; all_(lambda a, b: d.polygon([(x + a, y + b) for x, y in p], fill=c))
    blob(.24, .26, .23, RED, 1); blob(.76, .70, .25, YEL, 2); blob(.80, .20, .15, PIN, 3); blob(.27, .77, .15, TUR, 6)
    def ringo(cx, cy, r, w, c): all_(lambda a, b: d.ellipse((cx*q - r*q + a, cy*q - r*q + b, cx*q + r*q + a, cy*q + r*q + b), outline=c, width=int(w*q)))
    ringo(.26, .25, .10, .032, WHT); ringo(.53, .47, .072, .026, INK)
    for k in range(5): all_(lambda a, b: d.line([(.68*q + k*.040*q + a, .62*q + b), (.74*q + k*.040*q + a, .78*q + b)], fill=INK, width=int(.013*q)))
    for x, y in ((.52, .10), (.57, .15), (.62, .10), (.57, .05), (.03, .50), (.08, .55), (.13, .50), (.08, .45)): all_(lambda a, b: d.ellipse((x*q - .017*q + a, y*q - .017*q + b, x*q + .017*q + a, y*q + .017*q + b), fill=WHT))
    z = [((.42 + t*.030)*q, (.90 + (.024 if t % 2 else -.024))*q) for t in range(9)]; all_(lambda a, b: d.line([(x + a, y + b) for x, y in z], fill=YEL, width=int(.018*q), joint='curve')); all_(lambda a, b: d.polygon([(.90*q + a, .42*q + b), (.985*q + a, .46*q + b), (.905*q + a, .52*q + b)], fill=TUR))
    a = np.asarray(im.resize((N, N), Image.LANCZOS), np.float32)/255; put('pop', cl(a*(.97 + .05*big[..., None])*(.985 + .03*g1[..., None])), .0)
def books(): # two metres of shelves, four rows
    r = np.random.default_rng(1591); K = 4; im = Image.new('RGB', (N*K, N*K), (40, 26, 18)); d = ImageDraw.Draw(im); C = [(150, 48, 42), (44, 74, 120), (52, 100, 78), (196, 140, 60), (110, 70, 130), (224, 208, 176), (70, 60, 60), (178, 92, 54), (60, 120, 130), (206, 90, 100)]; h = N*K//4
    for row in range(4):
        x = 6; y1 = (row + 1)*h - 22
        while x < N*K - 10:
            w = int(r.integers(26, 66)); t = int(h*(.56 + .27*r.random())); c = C[r.integers(len(C))]; e = min(x + w, N*K - 6); lean = 0
            d.rectangle((x, y1 - t, e - 3, y1), fill=c); d.rectangle((x, y1 - t, x + 5, y1), fill=tuple(int(q*.72) for q in c)); d.rectangle((e - 10, y1 - t, e - 3, y1), fill=tuple(int(q*.80) for q in c)); d.rectangle((x + 4, y1 - t + 14, e - 5, y1 - t + 22), fill=(236, 204, 130)); d.rectangle((x + 4, y1 - 34, e - 5, y1 - 26), fill=(236, 204, 130)); x = e + (int(r.integers(30, 80)) if r.random() < .06 else 0)
        d.rectangle((0, y1, N*K, y1 + 22), fill=(120, 80, 50)); d.rectangle((0, y1, N*K, y1 + 5), fill=(160, 112, 72))
    put('books', np.asarray(im.resize((N, N), Image.LANCZOS), np.float32)/255*(.95 + .08*g1[..., None]), 0)
def town(): # two house fronts by day, side by side
    r = np.random.default_rng(1601); K = 3; q = N*K; im = Image.new('RGB', (q, q)); d = ImageDraw.Draw(im); h2 = q//2
    for o, wall, trim, nx, ny in ((0, (222, 134, 100), (250, 236, 214), 3, 3), (1, (120, 168, 176), (246, 240, 226), 3, 3)):
        x0 = o*h2; d.rectangle((x0, 0, x0 + h2, q), fill=wall); cx, cy = h2/nx, q/ny
        for j in range(ny):
            for i in range(nx):
                a, b = x0 + cx*(i + .24), cy*(j + .20); c, e = x0 + cx*(i + .76), cy*(j + .80); d.rounded_rectangle((a - 12, b - 12, c + 12, e + 12), 10, fill=trim); m = r.random(); g = (int(120 + 60*m), int(178 + 40*m), int(206 + 30*m)); d.rectangle((a, b, c, e), fill=g); d.polygon([(a, e), (a, b + (e - b)*.5), (a + (c - a)*.6, b), (c, b), (c, b + 20)], fill=tuple(min(255, v + 24) for v in g)); d.rectangle((a, (b + e)/2 - 5, c, (b + e)/2 + 5), fill=trim); d.rectangle(((a + c)/2 - 5, b, (a + c)/2 + 5, e), fill=trim); d.rectangle((a - 22, e + 10, c + 22, e + 28), fill=trim)
            d.rectangle((x0, cy*(j + 1) - 12, x0 + h2, cy*(j + 1) - 4), fill=tuple(int(v*.92) for v in wall))
    put('town', np.asarray(im.resize((N, N), Image.LANCZOS), np.float32)/255*(.96 + .06*big[..., None]), 0)
def dado(): # one moulded panel of a wall's lower part, as wide as it is high
    a, b = np.minimum(U, 1 - U)*1.2, np.minimum(V, 1 - V)*1.2; d = np.minimum(a - .10, b - .16); h = smooth(0, .018, d)*.9 - smooth(.030, .055, d)*.7 + smooth(.085, .115, d)*.8; e = smooth(.0, .004, a); s = .95*(.97 + .04*big)*(.99 + .015*g1)*lit(h*4., .8)*(1 - .10*np.exp(-((d - .012)/.012)**2) - .10*np.exp(-((d - .06)/.012)**2)); put('dado', rgb(s*(.86 + .14*e), (1, .997, .99)))
def coffer(): # a square of a coffered ceiling, looked at from below
    d = np.maximum(np.abs(U - .5), np.abs(V - .5))*2.4; h = smooth(1.00, .96, d)*-1.2 + smooth(.86, .84, d)*.5 - smooth(.80, .74, d)*.9; r = np.hypot(U - .5, V - .5)*2.4; h = h + smooth(.20, .15, r)*.7 - smooth(.10, .07, r)*.4; s = .95*(.97 + .04*big)*(1 - .16*smooth(1.0, .92, d) - .10*smooth(.80, .72, d))*lit(h*3.4, .7); put('coffer', rgb(s, (1, .995, .985)))
def signs():
    for i in (1, 2, 3): a = np.asarray(Image.open(OUT + f'signs-{i}.png').convert('RGBA'), np.float32)/255; put(f'signs{i}', a[..., :3], a[..., 3])
if __name__ == '__main__':
    def one(n): T.clear(); globals()[n](); return dict(T)
    import multiprocessing as mp
    R = {}
    with mp.get_context('fork').Pool(4) as pool: [R.update(t) for t in pool.imap_unordered(one, [n for n in LAYERS if not n.startswith('signs')] + ['signs'])]
    assert set(R) == set(LAYERS), set(R) ^ set(LAYERS); c = 8; r = math.ceil(len(LAYERS)/c); A = np.zeros((r*N, c*N, 4), np.float32); S = np.zeros((math.ceil(len(LAYERS)/4)*N, 4*N, 4), np.float32)
    for i, n in enumerate(LAYERS): A[i//c*N:i//c*N + N, i % c*N:i % c*N + N] = R[n]; S[i//4*N:i//4*N + N, i % 4*N:i % 4*N + N] = R[n]
    im = Image.fromarray((cl(A)*255 + .5).astype(np.uint8)); im.save(OUT + 'skins.png'); im.convert('RGB').resize((c*230, r*230), Image.LANCZOS).save(OUT + 'look.jpg', quality=88); os.makedirs(TO, exist_ok=True)
    S = (cl(S)*255 + .5).astype(np.uint8); Image.fromarray(S[..., :3]).save(TO + 'skins.webp', quality=82, method=5); Image.fromarray(S[..., 3]).resize((S.shape[1]//2, S.shape[0]//2), Image.BOX).save(TO + 'skins-a.webp', quality=84, method=5) # the fourth channel in a picture of its own, half as fine
    np.save(OUT + 'mean.npy', np.array([R[n][..., :3].reshape(-1, 3).mean(0) for n in LAYERS])); np.save(OUT + 'take.npy', np.array([R[n][..., 3].mean() for n in LAYERS])); print('layers', len(LAYERS), 'kB', os.path.getsize(TO + 'skins.webp')//1024)
