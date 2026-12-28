"""The surfaces of the city, painted from numbers: OUT=folder FONT=archivo.ttf python skins.py  ->  skins.png (6 across, 512 each) and look.jpg to check them.
Alpha says how much of the house colour a point takes; for leaves it says where there is a leaf."""
import os, sys, math; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from look import LAYERS, L
OUT = os.environ.get('OUT', H + '/../out/respawn/') + '/'; N = 512; FONT = os.environ.get('FONT', '')
Yy, Xx = np.mgrid[0:N, 0:N].astype(np.float32); U = (Xx + .5)/N; V = 1 - (Yy + .5)/N # v goes up, as on a wall
cl = lambda a, lo=0., hi=1.: np.clip(a, lo, hi); smooth = lambda a, b, x: (lambda t: t*t*(3 - 2*t))(cl((x - a)/(b - a))); mix = lambda a, b, k: a + (b - a)*(k[..., None] if np.ndim(k) == 2 and np.ndim(a - b if not isinstance(a, tuple) else np.zeros(3)) >= 1 else k)
fx, fy = np.meshgrid(np.fft.fftfreq(N)*N, np.fft.fftfreq(N)*N)
def fbm(beta=2., seed=0, lo=1., hi=1e9, sx=1., sy=1.): # noise without a seam, about 0 to 1
    f = np.sqrt((fx*sx)**2 + (fy*sy)**2); a = np.where((f >= lo) & (f <= hi), 1/np.maximum(f, 1e-6)**(beta/2 + .5), 0); w = np.fft.fft2(np.random.default_rng(seed).normal(size=(N, N))); r = np.fft.ifft2(w*a).real; return cl(.5 + r/(r.std()*4.6)).astype(np.float32)
def blur(a, r): k = np.exp(-(fx**2 + fy**2)*2*(math.pi*r/N)**2); return np.fft.ifft2(np.fft.fft2(a)*k).real.astype(np.float32)
def lit(h, k=1.): # light from above on a relief, and dark in the hollows
    return cl(1 + (np.roll(h, -1, 0) - np.roll(h, 1, 0))*-k*.5 - np.abs(np.roll(h, 1, 1) - np.roll(h, -1, 1))*k*.12 + (h - blur(h, 5))*k*.35, .25, 1.7)
def points(n, seed): # voronoi without a seam: nearest, second nearest, which one
    r = np.random.default_rng(seed); g = int(math.sqrt(n)); p = (np.stack(np.meshgrid(np.arange(g), np.arange(g)), -1).reshape(-1, 2) + .5 + (r.random((g*g, 2)) - .5)*.8)/g*N; a = np.full((N, N), 1e9, np.float32); b = a.copy(); w = np.zeros((N, N), np.int32)
    for i, (x, y) in enumerate(p):
        dx = np.abs(Xx - x); dy = np.abs(Yy - y); d = np.hypot(np.minimum(dx, N - dx), np.minimum(dy, N - dy)); m = d < a; b = np.where(m, a, np.minimum(b, d)); w = np.where(m, i, w); a = np.minimum(a, d)
    return a, b, w
def courses(rows, per, seed, wob=2.): # stones in rows: distance to the joint in points, which stone
    r = np.random.default_rng(seed); nx, ny = (fbm(2.2, seed + 1, 2) - .5)*wob*8, (fbm(2.2, seed + 2, 2) - .5)*wob*8; X, Y = (Xx + nx) % N, (Yy + ny) % N; h = N/rows; row = np.floor(Y/h).astype(int) % rows; d = np.minimum(Y % h, h - Y % h); idm = np.zeros((N, N), np.int32); k = 0
    for i in range(rows):
        n = per + r.integers(2); e = np.sort((np.arange(n) + .5 + (r.random(n) - .5)*.55)/n)*N; e = (e + r.random()*N) % N; e.sort(); m = row == i; x = X[m]; j = np.searchsorted(e, x) % n; lo = e[(j - 1) % n]; hi = e[j]; d[m] = np.minimum(d[m], np.minimum((x - lo) % N, (hi - x) % N)); idm[m] = k + j; k += n
    return d, idm, k
def tone(idm, k, seed, a=.1): return (1 + (np.random.default_rng(seed).random(k) - .5)*2*a)[idm]
def rgb(a, c): a = np.asarray(a, np.float32); return np.stack([a*q for q in c], -1)
T = {}
def put(n, c, alpha=1.): c = np.asarray(c, np.float32); c = np.repeat(c[..., None], 3, -1) if c.ndim == 2 else c; T[n] = np.dstack([cl(c), np.broadcast_to(np.asarray(alpha, np.float32), (N, N))])
g1, g2, g3 = fbm(1.0, 1, 20), fbm(1.2, 2, 14), fbm(.6, 3, 40); big = fbm(2.6, 4); big2 = fbm(2.4, 5, 1.5); mid = fbm(2., 6, 4)

def plaster():
    h = fbm(2.3, 11, 3)*.7 + fbm(1.4, 12, 40)*.16; streak = fbm(1.8, 13, 1, 1e9, .35, 3.); s = .93*(.90 + .16*big)*(.97 + .05*g1)*lit(h, 1.2); s *= 1 - .12*smooth(.56, .86, streak)*smooth(.3, .7, big2); c = np.abs(fbm(2.2, 14, 3) - .5); s *= 1 - .20*np.exp(-(c/.0035)**2)*smooth(.52, .7, fbm(2., 15, 2)); return put('plaster', rgb(s, (1, .99, .97)))
def old():
    f = fbm(2.1, 21, 2.2)*.72 + fbm(1.5, 22, 18)*.28; m = smooth(.662, .670, f); e = smooth(.61, .662, f)*(1 - m); d, i, k = courses(15, 5, 23, .8); br = cl((d - 1.5)/2.5); b = mix(rgb(.62*(.9 + .2*g1), (1, .86, .72)), rgb(tone(i, k, 24, .16)*(.86 + .28*g1), (.70, .50, .40)), br)*lit(br*1.2 + g2*.5, .8)[..., None]
    h = fbm(2., 25, 3) + (1 - m)*2.2; s = .92*(.86 + .2*big)*(.96 + .08*g1)*lit(h, .55)*(1 - .16*e); s *= 1 - .14*smooth(.55, .85, fbm(1.8, 26, 1, 1e9, .35, 3.)); sh = 1 - .45*(blur(np.roll(1 - m, 5, 0), 2.5))*m; put('old', mix(rgb(s, (1, .985, .96)), b*sh[..., None], m), 1 - m*.85)
def sand():
    d, i, k = courses(7, 3, 31, .5); e = cl((d - 1.2)/3.2); st = fbm(1.6, 32, 2, 1e9, 2.4, .26); pit = smooth(.70, .78, fbm(1., 33, 30)); s = tone(i, k, 34, .11)*(.84 + .22*st)*(.95 + .1*g1)*(1 - .22*pit)*lit(e*1.7 + st*.9 + g2*.5, 1.); c = mix(rgb(.62*(.9 + .2*g1), (1, .87, .73)), rgb(s*.96, (1, .955, .90)), e); warm = tone(i, k, 35, .06); c[..., 0] *= warm; put('sand', c*(1 - .1*smooth(.6, .9, big))[..., None], .85)
def carved(): # one row of small pointed arches with beads above, six rows in a tile, for bands of any height
    n, rows = 6, 6; u = (U*n*2) % 1; v = (V*rows) % 1; x = np.abs(u - .5); a = np.minimum(.40 - x*1.0, (.62 - v) - np.maximum(0, x - .02)**1.1*1.05); arch = smooth(-.01, .03, a); inner = smooth(.06, .10, a); leaf = smooth(.0, .03, .11 - np.hypot(x*1.1, (v - .27)*.62)); bead = smooth(0, .04, .058 - np.hypot(((U*n*4) % 1 - .5)*.5, v - .80)); line = smooth(0, .02, .028 - np.abs(v - .935)) + smooth(0, .02, .03 - np.abs(v - .03)); h = arch*1.5 - inner*1.6 + leaf*1.5 + bead*1.6 + line*1.3
    s = .90*(.9 + .14*big)*(.94 + .12*g1)*lit(h*1.25 + g2*.3, 1.15)*(1 - .30*inner*(1 - leaf)); put('carved', rgb(s, (1, .985, .96)))
def pave():
    d, i, k = courses(6, 3, 41, 1.6); e = cl((d - 1.5)/3.5); wear = fbm(1.8, 42, 3); s = tone(i, k, 43, .10)*(.86 + .2*wear)*(.95 + .1*g1)*lit(e*1.5 + wear*1.1 + g2*.4, .9); dust = smooth(.50, .78, big)*.55; c = mix(rgb(.68*(.93 + .14*g1), (1, .91, .79)), rgb(s*.95, (1, .97, .93)), e); put('pave', mix(c, rgb(.88*(.95 + .1*g1), (1, .93, .80)), dust), .9)
def step():
    d, i, k = courses(8, 3, 51, .7); e = cl((d - 1.)/3.); st = fbm(1.8, 52, 2, 1e9, .3, 2.2); run = smooth(.58, .88, fbm(1.9, 53, 1, 1e9, .3, 3.4)); s = tone(i, k, 54, .075)*(.91 + .13*st)*(.96 + .08*g1)*lit(e*1.0 + st*.6 + g2*.35, .8)*(1 - .11*run); put('step', mix(rgb(.70*(.94 + .12*g1), (1, .91, .80)), rgb(s*.97, (1, .97, .925)), e), .85)
def roof():
    d, i, k = courses(3, 2, 61, 1.4); e = cl((d - 1.)/2.4); s = (.84 + .16*fbm(1.7, 62, 2))*(.95 + .1*g1)*tone(i, k, 63, .05)*lit(fbm(1.8, 64, 4) + g2*.35 + e*.6, 1.); st = smooth(.62, .82, fbm(2.4, 65, 1.6)); s *= 1 - .22*st; c = np.abs(fbm(2.3, 66, 2) - .5); s *= 1 - .35*np.exp(-(c/.004)**2); put('roof', rgb(s*.95*(.8 + .2*e), (1, .975, .94)), .9)
def boards(n, seed, grain=1.): # planks from side to side
    r = np.random.default_rng(seed); v = V*n; i = np.floor(v).astype(int) % n; f = v % 1; d = np.minimum(f, 1 - f)*N/n; sh = r.random(n)[i]; wave = fbm(2., seed + 1, 1, 1e9, 1.6, .5)*7; g = np.sin((f*3.2 + wave + sh*9)*6.0*grain)*.5 + .5; fine = fbm(.9, seed + 2, 6, 1e9, 4., .25); e = cl((d - 1.)/2.2); s = (.80 + .30*sh)*(.84 + .16*g)*(.86 + .28*fine); return s, e, i, f
def wood():
    s, e, i, f = boards(7, 71); x = np.minimum(np.abs(U - .04), np.abs(U - .96))*N; nail = smooth(3.2, 2., np.hypot(x, (np.abs(f - .5) - .24)*N/7)); put('wood', rgb(s*lit(e*1.5 + s*.8, .9)*(.45 + .55*e)*(1 - .6*nail), (1, .90, .78)), .95)
def marble():
    d, i, k = courses(4, 2, 81, 0); e = cl((d - .4)/1.4); w = fbm(2.1, 82, 2); v = np.abs(fbm(2.2, 83, 2) + (w - .5)*.6 - .5); s = .95*(.95 + .06*big)*(.985 + .03*g1)*tone(i, k, 84, .03); c = rgb(s, (1, .99, .97)); c = mix(c, rgb(s*.70, (.97, .98, 1)), np.exp(-(v/.013)**2)*.5*smooth(.45, .7, big2)); put('marble', c*(.72 + .28*e)[..., None], .7)
def tile():
    n = 4; x, y = (U*n) % 1 - .5, (V*n) % 1 - .5; r = np.hypot(x, y); a = np.arctan2(y, x); d = .5 - np.maximum(np.abs(x), np.abs(y)); star = r*(1 + .28*np.cos(a*8)); p = smooth(.02, 0, np.abs(star - .30) - .022) + smooth(.02, 0, star - .12) + smooth(.02, 0, np.abs(np.hypot(np.abs(x) - .5, np.abs(y) - .5) - .22) - .02); e = cl((d*N/n - 1.)/1.6); gl = .92 + .10*fbm(1.8, 91, 3); c = mix(rgb(gl, (.90, .92, .90)), rgb(gl, (.10, .28, .58)), cl(p)); c = mix(c, rgb(gl, (.12, .50, .52)), smooth(.02, 0, star - .055)); put('tile', mix(rgb(.6*np.ones((N, N)), (1, .93, .82)), c*lit(e, .7)[..., None], e), .12)
def metal():
    f = (U*4) % 1; d = np.minimum(f, 1 - f)*N/4; seam = smooth(4, 1.5, np.abs(d - 5)); ru = smooth(.60, .72, fbm(1.9, 101, 3)*.8 + .2*smooth(12, 0, d)); s = .90*(.92 + .1*big)*(.97 + .05*g1)*lit(seam*1.2 + fbm(1.8, 102, 6)*.25, .9); drip = smooth(.6, .85, fbm(1.7, 103, 2, 1e9, .4, 3)); s *= 1 - .14*drip; put('metal', mix(rgb(s, (1, 1, .98)), rgb(.62*(.7 + .5*g1), (.86, .50, .30)), ru), 1 - ru*.8)
def leaves():
    r = np.random.default_rng(111); im = Image.new('RGB', (N*2, N*2), (38, 50, 26)); dr = ImageDraw.Draw(im)
    for q in range(2600):
        z = q/2600; x, y, a = r.random()*N*2, r.random()*N*2, r.random()*6.28; l = 26 + r.random()*18; w = l*.36; k = .34 + .66*z*(.8 + .3*r.random()); c = tuple(int(min(255, v*k)) for v in ((168 + r.random()*50, 200 + r.random()*36, 100)))
        for ox in (-N*2, 0, N*2):
            for oy in (-N*2, 0, N*2):
                if -50 < x + ox < N*2 + 50 and -50 < y + oy < N*2 + 50: p = [(x + ox + math.cos(a + t)*l*.5*math.cos(b) - math.sin(a)*0 + (-math.sin(a))*w*math.sin(b), y + oy + math.sin(a + t)*l*.5*math.cos(b) + math.cos(a)*w*math.sin(b)) for t in (0,) for b in np.linspace(0, 6.28, 9)]; dr.polygon(p, fill=c)
    put('leaves', np.asarray(im.resize((N, N), Image.LANCZOS), np.float32)/255, .8)
def bark():
    h = fbm(1.6, 121, 3, 1e9, .28, 1.) ; c = np.abs(h - .5)*2; s = (.55 + .6*cl(c*2.2))*(.86 + .28*g1)*lit(c*3, 1.); put('bark', rgb(s, (1, .93, .85)))
def clay():
    r = fbm(1.4, 131, 2, 1e9, 3., .06); s = .94*(.88 + .2*r)*(.94 + .12*g1)*lit(r*1.4 + g2*.4, .9); dust = smooth(.5, .8, big)*.35; put('clay', mix(rgb(s, (1, .985, .96)), rgb(.95*np.ones((N, N)), (1, .90, .78)), dust), 1 - .4*dust)
def crate():
    s, e, i, f = boards(5, 141); fr = np.minimum(np.minimum(U, 1 - U), np.minimum(V, 1 - V)); dg = np.abs((U - .5) - (V - .5)*1.0)/1.414; inner = fr > .125; br = (dg < .058) & inner; s2, e2, *_ = boards(1, 143, 2.2); s3 = np.rot90(s2); h = np.where(~inner, 1.6, np.where(br, 1.25, e*.45)); f_ = np.where((np.minimum(U, 1 - U) < .125), s3, np.where(np.minimum(V, 1 - V) < .125, s2, np.where(br, s2, s*.82*(.5 + .5*e)))); mit = smooth(.004, .001, np.abs(np.minimum(U, 1 - U) - .125))*(np.minimum(V, 1 - V) < .125); ao = 1 - .42*blur((h > 1).astype(np.float32), 6)*(h < 1); c = f_*lit(blur(h, .8)*2.4 + f_*.5, 1.)*ao*(1 - .45*mit)
    for x in (.0625, .9375):
        for y in (.0625, .9375, .3, .7): c = c*(1 - .65*smooth(.011, .006, np.hypot(U - x, V - y))); c = c*(1 - .65*smooth(.011, .006, np.hypot(V - x, U - y)))
    put('crate', rgb(cl(c*1.12), (1, .91, .78)), .9)
def lattice(): # a window: wooden frame, a screen of stars below, dark glass above
    fr = np.minimum(np.minimum(U, 1 - U), np.minimum(V, 1 - V)); w = fbm(1.2, 151, 4, 1e9, .4, 3); x, y = (U*8) % 1 - .5, (V*8*1.6) % 1 - .5; r = np.hypot(x, y); a = np.arctan2(y, x); star = r*(1 + .22*np.cos(a*6)); scr = 1 - smooth(.30, .27, star); low = V < .46; bar = (np.abs(U - .5) < .022) | (np.abs(V - .46) < .022) | (np.abs(V - .74) < .014); solid = (fr < .05) | bar | (low & (scr > .5)); glass = rgb(.10 + .10*smooth(.4, 1., V) + .05*big, (.62, .78, 1.)); h = solid.astype(np.float32); wd = rgb((.62 + .3*w)*lit(blur(h, .7)*2, 1.1), (.60, .46, .36)); put('lattice', np.where(solid[..., None], wd, glass*(1 - .5*blur(np.roll(h, 6, 0), 3))[..., None]), np.where(solid, .0, .0))
def door():
    s, e, i, f = boards(1, 161, 2.4); s = np.rot90(s); g = np.rot90(fbm(.9, 162, 6, 1e9, 4., .25)); x = np.abs(U - .5); half = np.abs((U % .5) - .25); px = half; py = np.abs((V*4) % 1 - .5)/4; pan = np.maximum(px - .165, py - .085); rim = smooth(.012, 0, np.abs(pan)); inp = smooth(0, -.012, pan); dia = np.maximum(px*1.0 + py*1.6 - .11, -1); boss = smooth(.01, -.004, dia); stud = smooth(.014, .006, np.hypot(half - .215, ((V*12) % 1 - .5)/12)); mid_ = smooth(.006, .002, x); h = rim*1.1 - inp*.5 + boss*1.1 + stud*1.4; c = (.70 + .22*s)*(.82 + .3*g)*lit(blur(h, .9)*2.4, 1.2)*(1 - .7*mid_)*(1 - .25*inp); c = rgb(c, (1, .95, .88)); c = mix(c, rgb(lit(blur(stud, .8)*3, 1.2), (.86, .66, .34)), cl(stud)); ring = smooth(.010, .005, np.abs(np.hypot(x - .06, V - .47) - .028)); c = mix(c, rgb(np.ones((N, N)), (.85, .66, .34)), ring); put('door', c, 1 - cl(stud + ring))
def shutter():
    v = (V*22) % 1; h = np.minimum(1, v*1.6); fr = np.minimum(np.minimum(U, 1 - U)*1., np.minimum(V, 1 - V)); f_ = fr < .06; g = fbm(1., 171, 5, 1e9, .4, 3); s = np.where(f_, .96, .62 + .42*v)*(.88 + .22*g)*(1 - .35*(~f_)*smooth(.12, .0, v)); ch = smooth(.62, .72, fbm(1.8, 172, 5)*.7 + .3*g1); c = rgb(s*lit(blur(f_.astype(np.float32), 1)*2, 1.), (1, .985, .96)); put('shutter', mix(c, rgb(.72*(.8 + .3*g), (.86, .74, .60)), ch*.75), 1 - ch*.6)
def jali():
    n = 6; s3 = math.sqrt(3); x, y = U*n, V*n; best = np.full((N, N), 9., np.float32)
    for ox, oy in ((0, 0), (.5, .5)): px, py = (x + ox) % 1 - .5, (y + oy) % 1 - .5; r = np.hypot(px, py); a = np.arctan2(py, px); best = np.minimum(best, r*(1 + .16*np.cos(a*8)))
    hole = smooth(.27, .24, best); rim = smooth(.30, .27, best)*(1 - hole); s = .95*(.94 + .08*g1)*lit((1 - hole)*2., 1.)*(1 + .05*rim); c = mix(rgb(s, (1, .99, .96)), rgb(np.full((N, N), .30), (1, .92, .84)), hole); put('jali', c, .8*(1 - hole))
def grass():
    r = fbm(.5, 181, 24); t = fbm(1.1, 182, 10, 1e9, 1., .6); p = smooth(.46, .74, fbm(2., 183, 2)); s = (.62 + .5*t)*(.8 + .4*r); c = mix(rgb(s, (.80, .92, .46)), rgb(.92*(.86 + .2*g1), (1, .86, .62)), p*.62); put('grass', c*(.92 + .14*big)[..., None], .75)
def earth():
    a, b, w = points(900, 191); peb = smooth(5.5, 3.5, a)*(np.random.default_rng(9).random(1000)[w] < .16); s = .92*(.88 + .16*big)*(.93 + .14*g1)*lit(fbm(1.7, 192, 3)*1.6 + peb*1.4 + g2*.5, 1.); c = rgb(s, (1, .95, .87)); trk = smooth(.62, .8, fbm(2., 193, 2)); put('earth', mix(c*(1 - .16*trk)[..., None], rgb(.8*np.ones((N, N)), (1, .95, .9)), peb*.7), .9)
def check(): # diamonds of two stones
    n = 3; x, y = U*n, V*n; a, b = (x + y) % 1, (x - y) % 1; d = np.minimum(np.minimum(a, 1 - a), np.minimum(b, 1 - b))*N/n/1.41; i = (np.floor(x + y).astype(int) + np.floor(x - y).astype(int)*7) % 13; q = (np.floor(x + y) % 2 == 0) & (np.floor(x - y) % 2 == 0); px, py = (x % 1) - .5, (y % 1) - .5; dot = smooth(.16, .15, np.abs(px) + np.abs(py)); e = cl((d - .8)/1.8); s = (1 + (np.random.default_rng(5).random(13)[i] - .5)*.12)*(.88 + .16*fbm(1.7, 201, 3))*(.95 + .1*g1); c = np.where(q[..., None], rgb(s*.80, (1, .72, .56)), rgb(s*.96, (1, .97, .90))); c = mix(c, rgb(s*.5, (.72, .86, 1.)), dot); put('check', mix(rgb(np.full((N, N), .55), (1, .92, .8)), c, e)*lit(e*.9 + g2*.3, .8)[..., None]*(1 - .14*smooth(.55, .8, big2))[..., None], .7)
def awning():
    f = (U*4) % 1; st = smooth(.24, .255, np.abs(f - .5)); w = (np.sin(Xx*math.pi*.5)*np.sin(Yy*math.pi*.5))*.05; s = (.93 + w)*(.9 + .14*fbm(1.8, 211, 2)); put('awning', rgb(s, (1, .97, .90)), .15 + .85*(1 - st))
def rug():
    fr = np.minimum(np.minimum(U, 1 - U), np.minimum(V, 1 - V)); x, y = U - .5, V - .5; r = np.abs(x)*1.25 + np.abs(y); w = 1 - .10*((Xx.astype(int) + Yy.astype(int)) % 2); base = np.ones((N, N, 3), np.float32); al = np.ones((N, N), np.float32)
    def lay(m, c, a=0.): nonlocal base, al; base = np.where(m[..., None], np.array(c, np.float32), base); al = np.where(m, a, al)
    lay((fr > .03) & (fr < .045), (.95, .88, .72)); lay((fr > .045) & (fr < .12), (.16, .20, .36)); t = np.where(np.minimum(U, 1 - U) < np.minimum(V, 1 - V), V, U); lay((fr > .06) & (fr < .105) & (np.abs((t*14) % 1 - .5) + np.abs((fr - .0825)*12) < .42), (.93, .70, .34)); lay((fr > .12) & (fr < .132), (.95, .88, .72))
    for a, c in ((.36, (.95, .88, .72)), (.34, (.14, .32, .36)), (.25, (.95, .86, .66)), (.235, (.80, .30, .22)), (.12, (.95, .88, .72)), (.105, (.16, .20, .36)), (.04, (.93, .70, .34))): lay(r + .018*np.cos(np.arctan2(y, x)*16) < a, c)
    q = np.abs(((U*9) % 1) - .5) + np.abs(((V*9) % 1) - .5); lay((fr > .145) & (r > .40) & (q < .17), (.95, .80, .52)); put('rug', base*(w*(.84 + .22*fbm(1.2, 221, 6)))[..., None], al)
def sprig(): # four cards: leaves, leaves, pink flowers, a tuft of grass
    im = Image.new('RGBA', (N*2, N*2), (90, 110, 50, 0)); r = np.random.default_rng(231)
    for k in range(4):
        cx, cy = (k % 2)*N, (k//2)*N; t = Image.new('RGBA', (N, N), ((96, 118, 52, 0), (96, 118, 52, 0), (190, 60, 110, 0), (120, 130, 60, 0))[k]); d = ImageDraw.Draw(t)
        if k < 3:
            for q in range(150 if k < 2 else 210):
                a = r.random()*6.28; R = N*.43*math.sqrt(r.random()); x, y = N/2 + math.cos(a)*R, N/2 + math.sin(a)*R; b = a + (r.random() - .5)*1.8; l = (62 + 34*r.random())*(1 - .32*R/N) if k < 2 else 38 + 20*r.random(); w = l*(.32 if k < 2 else .52); z = .52 + .48*q/150; c = (118, 146, 62) if k < 2 or q < 60 else (226, 70 + 40*r.random(), 138); c = tuple(int(min(255, v*z*(.86 + .3*r.random()))) for v in c); P_ = [(x + math.cos(b)*l*.5*math.cos(e) - math.sin(b)*w*.5*math.sin(e)*(1 if math.cos(e) < .2 else 1 - math.cos(e)*.7), y + math.sin(b)*l*.5*math.cos(e) + math.cos(b)*w*.5*math.sin(e)*(1 if math.cos(e) < .2 else 1 - math.cos(e)*.7)) for e in np.linspace(0, 6.28, 11)]; d.polygon(P_, fill=(*c, 255)); d.line([(x - math.cos(b)*l*.4, y - math.sin(b)*l*.4), (x + math.cos(b)*l*.4, y + math.sin(b)*l*.4)], fill=(*[int(min(255, v*1.16)) for v in c], 255), width=3)
        else:
            for q in range(46): x = N*(.5 + (r.random() - .5)*.5); e = N*(.5 + (x/N - .5)*2.2 + (r.random() - .5)*.3); h = N*(.05 + .5*r.random()); z = .55 + .5*r.random(); c = tuple(int(min(255, v*z)) for v in (170, 180, 88)); d.polygon([(x - 7, N), (x + 7, N), ((x*2 + e)/3 + 5, (N + h)/2), (e, h), ((x*2 + e)/3 - 5, (N + h)/2)], fill=(*c, 255))
        im.paste(t, (cx, cy))
    a = np.asarray(im, np.float32)/255; rgb_ = a[..., :3]; al = a[..., 3]; w = al.copy(); acc = rgb_*al[..., None]
    for s in (3, 9, 27): k = np.asarray(Image.fromarray((al*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(s)), np.float32)/255; c = np.stack([np.asarray(Image.fromarray((acc[..., i]*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(s)), np.float32)/255 for i in range(3)], -1); m = (w < .02) & (k > .02); rgb_ = np.where(m[..., None], c/np.maximum(k, .02)[..., None], rgb_); w = np.maximum(w, m)
    f = lambda q: np.asarray(Image.fromarray((cl(q)*255).astype(np.uint8)).resize((N, N), Image.BOX), np.float32)/255; T['sprig'] = np.dstack([f(rgb_[..., i]) for i in range(3)] + [f(al)])
def cobble():
    d, i, k = courses(17, 13, 241, 3.4); e = cl((d - .8)/4.6)**.7; s = tone(i, k, 242, .15)*(.88 + .16*g1)*lit(e*1.9 + g2*.35, .9); dust = smooth(.44, .72, big)*.7; c = mix(rgb(.66*(.92 + .16*g1), (1, .90, .77)), rgb(s*.95, (1, .965, .92)), cl(e*1.6)); w = tone(i, k, 243, .06); c[..., 2] *= w; put('cobble', mix(c, rgb(.86*(.93 + .14*g1), (1, .91, .76)), dust*(1 - .5*e)), .9)
def cloth(): f = fbm(1.9, 251, 1, 1e9, 2.2, .3); w = np.sin(Xx*math.pi*.5)*np.sin(Yy*math.pi*.5)*.06; put('cloth', rgb((.80 + .3*f + w)*(.96 + .06*g1), (1, .99, .97)))
def goods(): put('goods', rgb((.84 + .28*g3)*(.9 + .2*fbm(1.2, 261, 8)), (1, .99, .97)))
def flat(): put('plain', rgb(.94*(.94 + .1*big)*(.96 + .08*g1)*lit(fbm(1.7, 271, 6)*.5, 1.), (1, .99, .97)))
def signs():
    im = Image.new('RGB', (1024, 1024), (228, 214, 188)); d = ImageDraw.Draw(im); names = ['', 'Stepwell', 'Haveli', 'Bazaar', 'Garden', 'Dye yard', 'Cistern', 'Rooftops']; col = [(24, 30, 52), (18, 86, 92), (150, 52, 46), (196, 112, 24), (60, 92, 48), (118, 34, 74), (30, 58, 96), (172, 74, 34)]
    def font(s, w=800, x=100): f = ImageFont.truetype(FONT, s); f.set_variation_by_axes([w, x]) if FONT else None; return f
    def mark(x, y, s, c): d.polygon([(x - s, y + s*.9), (x - s, y - s*.3), (x, y - s*1.1), (x + s, y - s*.3), (x + s, y + s*.9), (x + s*.56, y + s*.9), (x + s*.56, y), (x, y - s*.5), (x - s*.56, y), (x - s*.56, y + s*.9)], fill=c); d.polygon([(x, y - s*.02), (x + s*.24, y + s*.32), (x, y + s*.9), (x - s*.24, y + s*.32)], fill=c)
    for i in range(16):
        x, y = i % 4*256, i//4*256
        if i == 0: d.rectangle((x, y, x + 256, y + 256), fill=col[0]); mark(x + 128, y + 136, 78, (240, 190, 90))
        elif i < 8:
            d.rectangle((x, y, x + 256, y + 256), fill=col[i]); d.rectangle((x + 8, y + 72, x + 248, y + 184), outline=(244, 226, 190), width=3); s = 60; f = font(s, 780, 84)
            while d.textlength(names[i], f) > 214: s -= 2; f = font(s, 780, 84)
            d.text((x + 128, y + 128), names[i], font=f, fill=(250, 236, 206), anchor='mm')
    d.rectangle((0, 512, 512, 768), fill=(20, 16, 34)); f = font(104, 860, 92); d.text((256, 610), 'Roof cafe', font=f, fill=(255, 126, 178), anchor='mm'); d.line((60, 690, 452, 690), fill=(110, 226, 236), width=9); d.line((120, 716, 392, 716), fill=(255, 190, 96), width=7)
    p = [((196, 58, 44), (250, 226, 180)), ((22, 62, 104), (246, 196, 96)), ((238, 178, 62), (40, 34, 60)), ((36, 96, 92), (250, 232, 196))]
    for i, q in enumerate((10, 11, 12, 13, 14, 15)): # posters of the evening
        x, y = q % 4*256, q//4*256; a, b = p[i % 4]; d.rectangle((x, y, x + 256, y + 256), fill=a); f = font(52, 900, 78)
        if i % 3 == 0: d.ellipse((x + 58, y + 28, x + 198, y + 168), fill=b); d.text((x + 128, y + 210), 'No respawn', font=font(44, 860, 80), fill=b, anchor='mm'); mark(x + 128, y + 104, 40, a)
        elif i % 3 == 1: d.text((x + 128, y + 66), 'One life', font=font(54, 900, 82), fill=b, anchor='mm'); [d.rectangle((x + 40 + k*46, y + 226 - (k*23) - 30, x + 80 + k*46, y + 226), fill=b) for k in range(4)]
        else: [d.polygon([(x + 128, y + 30 + k*34), (x + 220, y + 122 + k*34), (x + 220, y + 142 + k*34), (x + 128, y + 50 + k*34), (x + 36, y + 142 + k*34), (x + 36, y + 122 + k*34)], fill=b) for k in range(3)]
    c = np.asarray(im.resize((N, N), Image.LANCZOS), np.float32)/255; put('signs', c*(.9 + .14*fbm(1.6, 281, 4))[..., None], 0.)

if __name__ == '__main__':
    for f in (plaster, old, sand, carved, pave, step, roof, wood, marble, tile, metal, leaves, bark, clay, crate, lattice, door, shutter, jali, grass, earth, check, awning, rug, sprig, cobble, cloth, goods, flat, signs): f()
    assert set(T) == set(LAYERS), set(LAYERS) ^ set(T); c = 6; r = math.ceil(len(LAYERS)/c); A = np.zeros((r*N, c*N, 4), np.float32)
    for i, n in enumerate(LAYERS): A[i//c*N:i//c*N + N, i % c*N:i % c*N + N] = T[n]
    im = Image.fromarray((cl(A)*255 + .5).astype(np.uint8)); im.save(OUT + 'skins.png'); im.convert('RGB').resize((c*300, r*300), Image.LANCZOS).save(OUT + 'look.jpg', quality=88); np.save(OUT + 'mean.npy', np.array([(T[n][..., :3].reshape(-1, 3)*(T[n][..., 3:].reshape(-1, 1) if n == 'sprig' else 1)).sum(0)/(T[n][..., 3].sum() if n == 'sprig' else N*N) for n in LAYERS])); np.save(OUT + 'take.npy', np.array([T[n][..., 3].mean() for n in LAYERS])); print('painted', len(T))
