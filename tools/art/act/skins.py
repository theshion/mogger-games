"""The surfaces of the film lot, painted from numbers: OUT=folder FONTS=folder python skins.py -> skins.png (8 across, 512 each), cells.json (where the pictures are) and look.jpg to check them.
Alpha says how much of the tint a point takes; on the pictures it says how much a point glows; on leaves and lattices where there is something at all."""
import importlib.util, json, math, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import numpy as np
from PIL import Image, ImageDraw
import look
from look import LAYERS, L
_s = importlib.util.spec_from_file_location('old', H + '/../respawn/skins.py'); old = importlib.util.module_from_spec(_s); _s.loader.exec_module(old) # noise, relief, stones and a few surfaces that both games share
N, Yy, Xx, U, V, cl, smooth, mix, fbm, blur, lit, points, courses, tone, rgb, T, put, boards, g1, g2, g3, big, big2, mid = [getattr(old, k) for k in 'N Yy Xx U V cl smooth mix fbm blur lit points courses tone rgb T put boards g1 g2 g3 big big2 mid'.split()]
OUT = os.environ.get('OUT', H + '/../out/act/') + '/'
def take(a, b): getattr(old, a)(); T[b] = T.pop(a) if a != b else T[a]
def plain(): put('plain', rgb(.95*(.95 + .08*big)*(.965 + .07*g1), (1, .995, .985)))
def wood(): take('wood', 'wood')
def grain(): # furniture: one long piece, the lines run from side to side
    w = fbm(2., 401, 1, 1e9, 2.2, .35); ln = np.sin((V*9 + w*5.5)*6.283)*.5 + .5; f = fbm(.9, 402, 6, 1e9, 6., .16); p = smooth(.60, .80, fbm(.7, 403, 20, 1e9, 9., .3)); s = (.80 + .15*ln)*(.82 + .34*f)*(1 - .22*p)*(.94 + .1*big); put('grain', rgb(s*1.03, (1, .93, .84)), .95)
def ply(): # sheets with the seam in the middle, a stamp, a knot that was patched
    w = fbm(2.1, 411, 1, 1e9, 2.6, .5); ln = np.sin((V*5 + w*9)*6.283)*.5 + .5; f = fbm(1., 412, 5, 1e9, 5., .2); s = (.86 + .09*ln)*(.88 + .22*f)*(.95 + .08*big); seam = np.minimum(np.abs(V - .5), np.minimum(V, 1 - V))*N; s *= 1 - .55*smooth(2.2, .8, seam); c = rgb(s*1.02, (1, .86, .66))
    for x, y in ((.21, .27), (.63, .81), (.80, .18), (.40, .66)): r = np.hypot((U - x)*1., (V - y)*2.1)/.026; c = c*(1 - .35*smooth(1.15, 1., r)*smooth(.86, 1., r))[..., None]*(1 - .10*smooth(1., .9, r))[..., None]
    im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im); [d.text((x*N, (1 - y)*N), t, font=font('special-elite', 22), fill=190, anchor='mm') for x, y, t in ((.30, .39, 'NJ 18 MM'), (.72, .60, 'STAGE USE'), (.86, .90, 'NJ 18 MM'))]; k = np.asarray(im, np.float32)/255*smooth(.3, .6, fbm(1.2, 413, 10)); c = mix(c, rgb(np.full((N, N), .34), (1, .5, .4)), k*.7); put('ply', c, .55)
def metal(): # painted sheet: soft, a few fine scratches
    sc = fbm(.7, 421, 12, 1e9, .12, 5.); sc2 = fbm(.7, 422, 12, 1e9, 5., .12); s = .92*(.94 + .08*big)*(.97 + .05*g1)*(1 + .10*smooth(.72, .85, sc) - .08*smooth(.75, .9, sc2)); put('metal', rgb(s, (.99, 1, 1)))
def worn(): # paint that has seen things
    f = fbm(1.6, 431, 4)*.6 + fbm(.9, 432, 24)*.4; ch = smooth(.655, .675, f); ed = smooth(.625, .655, f)*(1 - ch); sc = smooth(.74, .84, fbm(.6, 433, 14, 1e9, .15, 4.)); s = .92*(.90 + .14*big)*(.95 + .08*g1)*(1 + .10*ed + .10*sc); ru = rgb(.50*(.7 + .6*g1), (.92, .60, .42)); sh = 1 - .3*blur(np.roll(1 - ch, 3, 0), 2)*ch; put('worn', mix(rgb(s, (1, 1, .99)), ru*sh[..., None], ch), 1 - ch)
def fabric():
    a, b = np.sin(Xx*math.pi/2), np.sin(Yy*math.pi/2); w = np.where(((Xx//2 + Yy//2) % 2) == 0, a, b)*.05; f = fbm(1.9, 441, 1, 1e9, 1.4, .8); put('fabric', rgb((.86 + .2*f + w)*(.94 + .1*g1)*lit(fbm(1.8, 442, 5)*1.3, .5), (1, .99, .97)))
def leather():
    a, b, w = points(1500, 451); e = cl((b - a)/5.); s = .90*(.92 + .1*big)*(.80 + .20*e)*lit(blur(e, .7)*1.2 + fbm(2.2, 452, 3)*2.2, .7); put('leather', rgb(s, (1, .98, .96)))
def card(): # corrugated cardboard
    r = np.sin(Yy*math.pi/4)*.5 + .5; f = fbm(1.2, 461, 8, 1e9, 2., .6); s = (.80 + .05*r)*(.90 + .18*f)*(.95 + .08*g1); fl = smooth(.70, .78, fbm(.4, 462, 40)); put('card', rgb(s*(1 - .12*fl), (1, .80, .56)), .35)
def concrete(): # poured in panels of two metres, with the holes of the ties
    h = fbm(1.9, 471, 3); s = .86*(.86 + .22*big)*(.93 + .08*g1)*lit(h*1.1, .8); x, y = np.abs(((U*2) % 1) - .5), np.abs(((V*2) % 1) - .5); j = np.maximum(smooth(.4935, .4975, x), smooth(.4935, .4975, y)); s *= 1 - .45*j; t = np.hypot(((U*2) % 1) - .5, 0*V); hole = np.hypot(np.abs(((U*4) % 1) - .5), np.abs(((V*4) % 1) - .5)); s *= 1 - .45*smooth(.03, .02, hole); st = smooth(.55, .85, fbm(1.8, 473, 1, 1e9, .4, 3.)); s *= 1 - .18*st; put('concrete', rgb(s, (1, .99, .965)), .95)
def asphalt(): # wet: the fourth channel is where the water stands
    a, b, w = points(6400, 481); st = np.random.default_rng(482).random(6400)[w]; gr = cl((b - a)/2.); s = .52*(.88 + .24*big)*(.88 + .2*g1)*(.90 + .2*st*gr); ck = np.exp(-(np.abs(fbm(2., 483, 4) - .5)/.0045)**2)*smooth(.5, .7, big2); s *= 1 - .5*ck; x, y = np.minimum(np.abs(U - .30), 1 - np.abs(U - .30)), np.abs(V - .62); pt_ = np.maximum(x/.13, y/.085); s = np.where(pt_ < 1, s*.78, s)*(1 - .3*smooth(.045, .0, np.abs(pt_ - 1))); wet = smooth(.44, .60, fbm(2.3, 485, 1.6)*.75 + .25*mid); s *= 1 - .24*wet; put('asphalt', rgb(s, (.95, .98, 1.05)), .25 + .75*wet)
def brick(): take('brick', 'brick'); a = T['brick']; a[..., :3] = cl(a[..., :3].mean(-1, keepdims=True)*.6 + a[..., :3]*.75); a[..., 3] = .8
def block(): # painted blocks
    d, i, k = courses(12, 5, 491, .1); e = cl((d - .8)/2.2); s = tone(i, k, 492, .05)*(.90 + .1*big)*(.95 + .08*g1)*lit(e*1.5 + fbm(1., 493, 20)*.7, .8); put('block', rgb(s*.95*(.62 + .38*e), (1, 1, .985)))
def quilt(): # what the walls of a sound stage wear: padded blankets, large soft diamonds
    a, b = np.abs(((U + V)*3) % 1 - .5), np.abs(((U - V)*3) % 1 - .5); h = np.sqrt(cl((.5 - a)*2))*np.sqrt(cl((.5 - b)*2)); st = smooth(.478, .5, np.maximum(a, b)); seam = smooth(.4935, .4975, np.abs(((U*2) % 1) - .5)); f = fbm(1.9, 501, 2); fold = fbm(1.8, 502, 3, 1e9, .7, 1.6); s = .80*(.74 + .28*h)*(.90 + .20*f)*(.96 + .07*g1)*lit(h*4 + fold*3, .32)*(1 - .16*st)*(1 - .4*seam); put('quilt', rgb(s, (1, .99, 1.)))
def ribs(): take('ribs', 'ribs'); t = T['ribs']; t[..., 3] = 1 - (1 - t[..., 3])*.30 # the rust takes most of the tint as well, or it would shine under a dark roof
def check(): # white takes no tint, the other squares take all of it
    n = 4; x, y = U*n, V*n; w = (np.floor(x) + np.floor(y)) % 2; d = np.minimum(np.minimum(x % 1, 1 - x % 1), np.minimum(y % 1, 1 - y % 1))*N/n; e = cl((d - .3)/1.2); v = np.exp(-(np.abs(fbm(2.1, 511, 3) - .5)/.010)**2); s = (.93 + .05*big)*(.97 + .04*g1)*(1 - .10*v); put('check', rgb(s*(.55 + .45*e), (1, .99, .97)), w)
def tile(): # small glazed tiles
    n = 8; x, y = (U*n) % 1, (V*n) % 1; i = (np.floor(U*n) + n*np.floor(V*n)).astype(int); d = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y))*N/n; e = cl((d - 1.)/2.); r = np.random.default_rng(521).random(n*n)[i]; s = (.90 + .10*r)*(.96 + .05*big)*lit(e*1.6, .8); put('tile', mix(rgb(.74*(.9 + .15*g1), (1, .97, .92)), rgb(s, (1, 1, 1)), e), .15 + .85*e)
def lino(): # terrazzo
    c = rgb(.88*(.94 + .08*big)*(.97 + .04*g1), (1, .985, .95)); al = np.ones((N, N))
    for seed, n, co, lo in ((531, 700, (.93, .90, .84), .40), (532, 700, (.36, .33, .32), .46), (533, 500, (.76, .46, .34), .52), (534, 500, (.52, .60, .58), .54)): a, b, w = points(n, seed); r = np.random.default_rng(seed + 9).random(n)[w]; m = smooth(lo + .02, lo + .10, (b - a)/N*math.sqrt(n)*r*1.15); c = mix(c, rgb(np.ones((N, N)), co), m*.9); al = al*(1 - .8*m)
    put('lino', c, al)
def carpet(): # scales that lie over each other: the tint is the ground, the lines are pale
    x, y = U*5, V*10; m = np.zeros((N, N)); done = np.zeros((N, N), bool); tn = np.ones((N, N))
    for k in (-1, 0, 1, 2): # the lowest row that covers a point is the one on top
        row = np.floor(y) - 1 + k; fx = (x + .5*(row % 2)) % 1 - .5; r = np.hypot(fx, (y - row)*.5); inn = (r < .5) & ~done; q = np.maximum.reduce([smooth(w, w*.5, np.abs(r - a)) for a, w in ((.485, .026), (.36, .022), (.235, .020), (.10, .035))]); m = np.where(inn, q, m); tn = np.where(inn, .86 + .3*r, tn); done |= inn
    pile = .84 + .28*fbm(.5, 541, 30); put('carpet', mix(rgb(pile*.94*tn*(.95 + .08*big), (1, 1, 1)), rgb(pile*.9, (.93, .78, .54)), m*.8), 1 - .9*m)
def paper(): # damask
    x, y = (U*3) % 1 - .5, (V*3) % 1 - .5; row = np.floor(V*3) % 2
    def leafy(x, y): x = np.abs(x); w = .235*np.cos(cl(y*2.2, -1.57, 1.57))**.8; o = smooth(.022, .010, np.abs(x - w)); f = smooth(.03, .0, x - .11*np.cos(y*7.)*np.exp(-(y*3.4)**2) - .008); v = smooth(.02, .008, np.abs(np.hypot(x - .12, y - .23) - .055)) + smooth(.02, .008, np.abs(np.hypot(x - .12, y + .23) - .055)); return cl(o + f*.9 + v*.8)
    m = np.maximum(leafy(x, y), leafy(((U*3 + .5) % 1) - .5, ((V*3 + .5) % 1) - .5)*.85); s = (.93 + .06*big)*(.97 + .04*g1); st = smooth(.6, .9, fbm(1.8, 551, 1, 1e9, .4, 3.)); put('paper', rgb(s*(.80 + .20*m)*(1 - .10*st), (1, .985, .95)), 1 - .28*m)
def parquet(): # herringbone
    n = 8; x, y = U*n, V*n; k = 4; a = np.floor(x); b = np.floor(y); z = (a - b) % (2*k); hor = z < k; u0 = np.where(hor, (x - (a - z)), (y - (b - ((b - a - 1) % (2*k))))); w0 = np.where(hor, y - b, x - a); idm = np.where(hor, (b*7 + np.floor((a - z))*3), (a*11 + np.floor(b - ((b - a - 1) % (2*k)))*5 + 97)).astype(int) % 61
    ln = np.minimum(np.minimum(w0, 1 - w0), np.minimum(u0 % k, k - u0 % k))*N/n; e = cl((ln - .4)/1.6); r = np.random.default_rng(561).random(61)[idm]; f = np.where(hor, fbm(.9, 562, 6, 1e9, 5., .2), fbm(.9, 563, 6, 1e9, .2, 5.)); s = (.70 + .30*r)*(.80 + .34*f)*(.55 + .45*e)*(.95 + .1*big); put('parquet', rgb(s*1.05, (1, .90, .76)), .95)
def stone(): take('sand', 'stone'); a = T['stone']; g = a[..., :3].mean(-1, keepdims=True); a[..., :3] = cl(g*(1, .985, .95)); a[..., 3] = 1
def moss(): # old blocks that the forest has begun to eat
    old.sand(); a = T.pop('sand')[..., :3].mean(-1); f = fbm(2.1, 571, 2)*.62 + fbm(1.1, 572, 14)*.38; d, i, k = courses(7, 3, 31, .5); m = smooth(.50, .60, f + .10*smooth(6, 0, d)); r = fbm(1., 573, 12); g = rgb((.40 + .5*r)*(.8 + .35*g1)*lit(fbm(1.2, 574, 14)*2.2, .9), (.62, .80, .34)); w = smooth(.62, .8, fbm(1.7, 575, 1, 1e9, .4, 3.)); put('moss', mix(rgb(a*.92*(1 - .3*w), (.96, .95, .86)), g, m), 1 - m)
def moon(): # grey dust, small craters
    h = fbm(2.2, 581, 2)*2.4 + fbm(1.2, 582, 20)*.5; r = np.random.default_rng(583)
    for _ in range(70):
        x, y, q = r.random()*N, r.random()*N, 4 + 34*r.random()**4; dx = np.abs(Xx - x); dy = np.abs(Yy - y); d = np.hypot(np.minimum(dx, N - dx), np.minimum(dy, N - dy))/q; h = h - q*.11*np.exp(-(d*1.25)**4) + q*.055*np.exp(-((d - 1.08)/.20)**2)
    s = .78*(.90 + .14*big)*(.93 + .1*g1)*lit(h*1.1, .8); a, b, w = points(1100, 584); s = s*(1 + .25*smooth(.86, .95, np.random.default_rng(585).random(1100)[w])*smooth(3.5, 2., a)); put('moon', rgb(s, (1, .99, .97)), .9)
def sand(): take('earth', 'sand')
def plank(): # boards that stood in the sun for forty years
    s, e, i, f = boards(9, 591, 1.4); c = fbm(.8, 592, 8, 1e9, 9., .3); s = s*(.86 + .25*c)*(1 - .55*smooth(.80, .90, fbm(1.1, 593, 4, 1e9, 6., .5))); x = np.minimum(np.abs(U - .03), np.abs(U - .53))*N; nail = smooth(3., 1.8, np.hypot(x, (np.abs(f - .5) - .26)*N/9)); st = smooth(.62, .8, np.roll(nail, 6, 0)*0 + fbm(1.7, 594, 2, 1e9, .3, 3.)); put('plank', rgb(s*lit(e*1.5 + s, .9)*(.30 + .70*e)*(1 - .6*nail)*(1 - .14*st), (1, .93, .85)), .95)
def deck(): # narrow planks with tar between them
    n = 10; v = V*n; f = v % 1; i = np.floor(v).astype(int) % n; d = np.minimum(f, 1 - f)*N/n; sh = np.random.default_rng(601).random(n)[i]; off = np.random.default_rng(602).random(n)[i]; bt = np.abs(((U + off) % 1) - .5)*N; e = cl((np.minimum(d, bt) - 1.4)/1.6); g = fbm(.9, 603, 6, 1e9, 6., .2); s = (.80 + .22*sh)*(.80 + .36*g)*lit(e*1.3 + g*.8, .8); put('deck', mix(rgb(.13*(.8 + .4*g1), (1, 1, 1)), rgb(s, (1, .91, .78)), e), .3 + .6*e)
def leaves(): take('leaves', 'leaves')
def grass(): take('grass', 'grass')
def panel(): # a wall in a space ship: plates of different sizes, slots, small marks
    r = np.random.default_rng(611); h = np.zeros((N, N)); d = np.full((N, N), 99., np.float32); tn = np.ones((N, N)); g = [(0, 0, 4, 3), (4, 0, 4, 2), (4, 2, 2, 3), (6, 2, 2, 3), (0, 3, 2, 3), (2, 3, 2, 2), (2, 5, 4, 3), (0, 6, 2, 2), (6, 5, 2, 3)]; c = N/8
    for i, (x, y, w, q) in enumerate(g): m = (Xx >= x*c) & (Xx < (x + w)*c) & (Yy >= y*c) & (Yy < (y + q)*c); e = np.minimum(np.minimum(Xx - x*c, (x + w)*c - Xx), np.minimum(Yy - y*c, (y + q)*c - Yy)); d = np.where(m, e, d); tn = np.where(m, .90 + .12*r.random(), tn)
    e = cl((d - 1.5)/2.5); s = .93*tn*(.95 + .07*big)*(.98 + .03*g1); slot = np.zeros((N, N))
    for x, y, w, q in ((4.4, .5, 3.2, 1.), (2.4, 6.6, 2.2, .9), (.35, 3.5, 1.3, .8)): m = (Xx >= x*c) & (Xx < (x + w)*c) & (Yy >= y*c) & (Yy < (y + q)*c); slot = np.where(m, smooth(.25, .4, np.abs((Yy/8) % 1 - .5)*1.6 - .1), slot)
    s = s*(.45 + .55*e)*lit(e*2.2, .8)*(1 - .55*slot); al = np.ones((N, N)); im = Image.new('L', (N, N), 0); q = ImageDraw.Draw(im); [q.rectangle((x*c, y*c, x*c + w, y*c + 5), fill=255) for x, y, w in ((.4, 1.5, 60), (.4, 1.68, 34), (4.3, 3.0, 40), (6.4, 6.0, 70), (2.5, 3.6, 30))]; m = np.asarray(im, np.float32)/255; put('panel', mix(rgb(s, (.99, 1, 1)), rgb(np.ones((N, N)), (.82, .30, .12)), m*.8), al*(1 - m))
def wicker():
    n = 8; x, y = U*n*2, V*n*2; w = (np.floor(x) + np.floor(y)) % 2; a = np.where(w > 0, np.sin((x % 1)*math.pi), np.sin((y % 1)*math.pi)); b = np.where(w > 0, (y*3) % 1, (x*3) % 1); s = (.42 + .62*a)*(.80 + .25*np.sin(b*math.pi))*(.9 + .15*g1); put('wicker', rgb(s*1.05, (1, .86, .62)), .9)
def straw(): take('straw', 'straw')
def bark(): take('bark', 'bark')
def marble(): # one piece, no joints
    v = np.abs(fbm(2.3, 621, 1.5) + (fbm(2., 622, 4) - .5)*.35 - .5); v2 = np.abs(fbm(2.1, 623, 3) - .5); s = .95*(.95 + .06*big)*(.99 + .02*g1); c = rgb(s, (1, .99, .97)); c = mix(c, rgb(s*.60, (.96, .98, 1)), np.exp(-(v/.012)**2)*.6*smooth(.42, .7, big2)); put('marble', mix(c, rgb(s*.78, (1, .98, .95)), np.exp(-(v2/.007)**2)*.35), .8)
def leafcards(): take('sprig', 'sprig')
def cut(): # four lattices: a girder, a fence of wire, a net, a grating
    def bars(p, w): return smooth(w, w - 1.2, p)
    a = np.zeros((N, N)); c = np.zeros((N, N)); h = N//2; x, y = Xx % h, Yy % h; q = (Xx//h + 2*(Yy//h)).astype(int)
    dg = np.abs(((x + y) % (h/2)) - h/4)/1.414; dg2 = np.abs(((x - y) % (h/2)) - h/4)/1.414; m = np.maximum(bars(dg, 9), bars(dg2, 9)*0); m = np.maximum(m, bars(np.minimum(y, h - y), 15)); m = np.maximum(m, bars(np.abs((x % (h/2)) - h/4 + h/4), 8)); a = np.where(q == 0, m, a); c = np.where(q == 0, .86*(.9 + .1*g1), c)
    w = 32; f1, f2 = np.abs(((x + y) % w) - w/2)/1.414, np.abs(((x - y) % w) - w/2)/1.414; m = np.maximum(bars(f1, 2.2), bars(f2, 2.2)); a = np.where(q == 1, m, a); c = np.where(q == 1, .82, c)
    w = 42; f1, f2 = np.abs(((x*.7 + y + 5*np.sin(x*.049)) % w) - w/2), np.abs(((x*.7 - y + 5*np.sin(x*.049)) % w) - w/2); m = np.maximum(bars(f1, 3.), bars(f2, 3.)); m = np.maximum(m, smooth(6.5, 5., np.hypot(f1, f2))); a = np.where(q == 2, m, a); c = np.where(q == 2, .72, c)
    m = np.maximum(bars(np.abs((x % 16) - 8), 2.6), bars(np.abs((y % 64) - 32), 3.2)); a = np.where(q == 3, m, a); c = np.where(q == 3, .7, c); put('cut', rgb(c, (1, 1, 1)), a)
def city(): # four fronts of small houses. What glows are rooms where somebody is still up
    C, A = np.zeros((N, N, 3), np.float32), np.zeros((N, N), np.float32); h = N//2; r = np.random.default_rng(631); warm = [(1., .74, .42), (1., .86, .62), (.80, .92, 1.), (1., .62, .30)]
    def front(qx, qy, wall, nx, ny, fw, fh, share, band=None, glass=(.10, .13, .18)):
        c = np.ones((h, h, 3), np.float32)*np.array(wall, np.float32)*(.90 + .16*big[:h, :h, None])*(.95 + .08*g1[:h, :h, None]); a = np.zeros((h, h), np.float32); y, x = np.mgrid[0:h, 0:h]; cx, cy = h/nx, h/ny
        for j in range(ny):
            for i in range(nx):
                x0, y0 = int(i*cx + cx*(1 - fw)/2), int(j*cy + cy*(1 - fh)/2); x1, y1 = int(x0 + cx*fw), int(y0 + cy*fh); on = r.random() < share; k = .55 + .45*r.random(); s = c[y0:y1, x0:x1]
                if on: s[:] = np.array(warm[r.integers(4)])*k; a[y0:y1, x0:x1] = .55 + .45*k; b = r.random(); s[:int((y1 - y0)*b*.6)] *= .55
                else: s[:] = np.array(glass)*(.7 + .8*np.linspace(1, .3, y1 - y0)[:, None, None])
                c[y1:y1 + 1, x0:x1] *= 1.25; c[max(0, y0 - 1):y0, x0:x1] *= .6
        if band: band(c)
        C[qy*h:qy*h + h, qx*h:qx*h + h] = c; A[qy*h:qy*h + h, qx*h:qx*h + h] = a
    front(0, 0, (.52, .54, .58), 10, 12, .82, .74, .30); front(1, 0, (.70, .60, .50), 7, 8, .46, .58, .34)
    def bal(c): [c.__setitem__((slice(int(j*h/7) + h//7 - 6, int(j*h/7) + h//7 - 1),), c[int(j*h/7) + h//7 - 6:int(j*h/7) + h//7 - 1]*1.35) for j in range(7)]
    front(0, 1, (.78, .74, .70), 6, 7, .62, .60, .38, bal); front(1, 1, (.16, .20, .26), 14, 16, .88, .80, .24, None, (.09, .15, .21)); put('city', C, A)

# ---------------------------------------------------------------- pictures with their own place on a layer
FONTS = os.environ.get('FONTS', '') + '/'; K = 4; CELLS = {}; _f = {}
def font(n, s, w=800, x=100): # archivo changes its weight and its width
    k = (n, s, w, x)
    if k not in _f:
        from PIL import ImageFont
        f = ImageFont.truetype(FONTS + n + '.ttf', s)
        if n == 'archivo': f.set_variation_by_axes([w, x] if f.get_variation_axes()[0]['name'] in (b'Weight', 'Weight') else [x, w])
        _f[k] = f
    return _f[k]
class Pic: # draws in small units, four points each. glow: a second picture that says what shines
    def __init__(s, w, h, bg=(20, 20, 24)): s.w, s.h = w, h; s.im = Image.new('RGB', (w*K, h*K), bg); s.gl = Image.new('L', (w*K, h*K), 0); s.d = ImageDraw.Draw(s.im); s.g = ImageDraw.Draw(s.gl)
    def _k(s, p): return [(x*K, y*K) for x, y in p] if isinstance(p[0], (tuple, list)) else [q*K for q in p]
    def rect(s, x0, y0, x1, y1, c, r=0, g=None, o=None, w=1): f = lambda d, c: d.rounded_rectangle([x0*K, y0*K, x1*K - 1, y1*K - 1], r*K, fill=c if o is None else None, outline=o and c, width=int(w*K)); f(s.d, c); g is not None and f(s.g, g)
    def oval(s, x0, y0, x1, y1, c, g=None, o=None, w=1): f = lambda d, c: d.ellipse([x0*K, y0*K, x1*K - 1, y1*K - 1], fill=c if o is None else None, outline=o and c, width=int(w*K)); f(s.d, c); g is not None and f(s.g, g)
    def poly(s, p, c, g=None): s.d.polygon(s._k(p), fill=c); g is not None and s.g.polygon(s._k(p), fill=g)
    def line(s, p, c, w=1, g=None): s.d.line(s._k(p), fill=c, width=int(w*K), joint='curve'); g is not None and s.g.line(s._k(p), fill=g, width=int(w*K), joint='curve')
    def text(s, x, y, t, f, size, c, g=None, a='mm', w=800, x_=100, fit=None):
        q = font(f, int(size*K), w, x_)
        if fit:
            while q.getlength(t) > fit*K: size *= .95; q = font(f, int(size*K), w, x_)
        s.d.text((x*K, y*K), t, font=q, fill=c, anchor=a); g is not None and s.g.text((x*K, y*K), t, font=q, fill=g, anchor=a)
    def arr(s): return np.asarray(s.im, np.float32)/255
    def set(s, a): s.im = Image.fromarray((cl(a)*255).astype(np.uint8)); s.d = ImageDraw.Draw(s.im)
    def core(s, k=.6): # the middle of a tube is nearly white
        from PIL import ImageFilter
        m = np.asarray(s.gl.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(2)), np.float32)/255; s.set(s.arr()*(1 - m[..., None]*k) + m[..., None]*k)
    def halo(s, r, k=1.): # what shines lights up what is around it
        from PIL import ImageFilter
        c = s.arr()*(np.asarray(s.gl, np.float32)/255)[..., None]; b = np.asarray(Image.fromarray((cl(c)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r*K)), np.float32)/255; s.set(cl(s.arr() + b*k)); s.gl = Image.fromarray(np.maximum(np.asarray(s.gl), (cl(b.max(-1)*k)*150).astype(np.uint8))); s.g = ImageDraw.Draw(s.gl)
    def ramp(s, a, b, y0=0, y1=None): # from colour a at the top to b
        y1 = y1 or s.h; q = np.linspace(0, 1, int((y1 - y0)*K))[:, None, None]; m = s.arr().copy(); m[int(y0*K):int(y1*K)] = (np.array(a)*(1 - q) + np.array(b)*q)/255; s.set(m)
from pictures import PICS
def pictures(): # all of them on as few layers as possible
    art = [n for n in LAYERS if n.startswith('art')]; q = sorted(PICS, key=lambda n: (-PICS[n][1], -PICS[n][0])); at, k, x, y, row = {}, 0, 0, 0, 0
    lay = [[] for _ in art]; shelf = [[] for _ in art] # rows of the same height, filled from the left; every picture goes to the first row with room
    for n in q:
        w, h = PICS[n][:2]; w2, h2 = w + 4, h + 4; done = False
        for i in range(len(art)):
            for s in shelf[i]:
                if s[1] >= h2 and s[2] + w2 <= N: at[n] = (i, s[2], s[0]); s[2] += w2; done = True; break
            if done: break
            top = sum(s[1] for s in shelf[i])
            if top + h2 <= N: shelf[i].append([top, h2, w2]); at[n] = (i, 0, top); done = True; break
        assert done, ('no room for', n, [(i, sum(s[1] for s in shelf[i])) for i in range(len(art))])
    C = [np.zeros((N, N, 3), np.float32) for _ in art]; A = [np.zeros((N, N), np.float32) for _ in art]
    for n in q:
        w, h, f = PICS[n]; p = Pic(w, h); f(p); i, x, y = at[n]; c = np.asarray(p.im.resize((w, h), Image.LANCZOS), np.float32)/255; g = np.asarray(p.gl.resize((w, h), Image.LANCZOS), np.float32)/255
        C[i][y:y + h + 4, x:x + w + 4] = np.pad(c, ((2, 2), (2, 2), (0, 0)), 'edge'); A[i][y:y + h + 4, x:x + w + 4] = np.pad(g, 2, 'edge'); CELLS[n] = [art[i], (x + 2)/N, 1 - (y + 2 + h)/N, (x + 2 + w)/N, 1 - (y + 2)/N]
    for i, n in enumerate(art): put(n, C[i], A[i])
    json.dump(CELLS, open(OUT + 'cells.json', 'w')); print('pictures', len(q), 'rows end at', [sum(s[1] for s in shelf[i]) for i in range(len(art))])
def goods(): from pictures import goods as f; put('goods', *f(Pic, N))
def sky(): from pictures import sky as f; put('sky', *f(N, fbm, smooth, mix, U, V))
def books(): from pictures import books as f; put('books', *f(Pic, N))
def space(): from pictures import space as f; put('space', *f(N, fbm, smooth, mix))
def jungle(): from pictures import jungle as f; put('jungle', *f(Pic, N))
def one(n): T.clear(); globals()[n](); return dict(T)
if __name__ == '__main__':
    import multiprocessing as mp
    pictures(); P_ = dict(T); names = [n for n in LAYERS if not n.startswith('art') and n != 'sprig'] + ['leafcards']
    with mp.get_context('fork').Pool(4) as pool: R = {}; [R.update(t) for t in pool.imap_unordered(one, names)]
    T.clear(); T.update(P_); T.update(R); assert set(T) == set(LAYERS), set(LAYERS) ^ set(T); c = 8; r = math.ceil(len(LAYERS)/c); A = np.zeros((r*N, c*N, 4), np.float32)
    for i, n in enumerate(LAYERS): A[i//c*N:i//c*N + N, i % c*N:i % c*N + N] = T[n]
    im = Image.fromarray((cl(A)*255 + .5).astype(np.uint8)); im.save(OUT + 'skins.png'); im.convert('RGB').resize((c*250, r*250), Image.LANCZOS).save(OUT + 'look.jpg', quality=88)
    np.save(OUT + 'mean.npy', np.array([(T[n][..., :3].reshape(-1, 3)*(T[n][..., 3:].reshape(-1, 1) if n in ('sprig', 'cut') else 1)).sum(0)/max(1., (T[n][..., 3].sum() if n in ('sprig', 'cut') else N*N)) for n in LAYERS])); np.save(OUT + 'take.npy', np.array([T[n][..., 3].mean() for n in LAYERS])); print('layers', len(LAYERS))
