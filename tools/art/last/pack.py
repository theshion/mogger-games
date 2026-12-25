"""Textures of Last Alive, made from numbers, and the baked suit made small. SUIT=folder of contestant.py bake  python pack.py"""
import os, numpy as np
from PIL import Image, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)); IMG = os.path.join(H, '../../../public/img/last/'); os.makedirs(IMG, exist_ok=True); S = 512; rng = np.random.default_rng(7)
def fbm(beta=1.8, lo=1, hi=200, sx=1., sy=1.): # noise that tiles
    f = np.fft.fft2(rng.standard_normal((S, S))); x = np.fft.fftfreq(S)*S; k = np.hypot(x[None]*sx, x[:, None]*sy); k[0, 0] = 1; f *= (k**-beta)*((k >= lo) & (k <= hi)); a = np.fft.ifft2(f).real; return (a - a.mean())/a.std()
def blur(a, r): k = np.fft.fftfreq(S); g = np.exp(-2*(np.pi*r)**2*(k[None]**2 + k[:, None]**2)); return np.fft.ifft2(np.fft.fft2(a)*g).real
def normal(h, k): dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1))*k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0))*k; n = np.stack([-dx, dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return Image.fromarray(((n*.5 + .5)*255).astype('u1'))
def save(name, c, h, k): Image.fromarray((np.clip(c, 0, 1)*255).astype('u1')).convert('RGB').save(IMG + name + '.webp', quality=80); normal(h, k).save(IMG + name + '-n.webp', quality=82)
y, x = np.mgrid[0:S, 0:S]/S
def concrete(): # poured between boards, with holes, stains and pits
    big, mid, fine = fbm(1.7, 1, 40), fbm(1.2, 6, 200), fbm(.4, 60, 256); run = fbm(1.6, 1, 120, .25, 3.); seam = np.minimum(np.abs((x*2) % 1 - 0), 1 - (x*2) % 1)*S/2; seamy = np.minimum(y, 1 - y)*S; g = np.exp(-(seam/1.6)**2) + np.exp(-(seamy/1.6)**2); board = np.floor(y*8); tone = rng.uniform(-.03, .03, 8)[board.astype(int) % 8]; lines = np.exp(-((((y*8) % 1) - .0)*S/8/1.1)**2)*.3
    hole = np.zeros((S, S)); [hole.__iadd__(np.exp(-((np.hypot((x - cx + .5) % 1 - .5, (y - cy + .5) % 1 - .5)*S/5.5)**4))) for cx in (.12, .38, .62, .88) for cy in (.25, .75)]
    pits = np.clip(fbm(.6, 20, 160) - 2.3, 0, 1); c = .56 + .05*big + .035*mid + .02*fine + .045*np.clip(run, -2, 1) + tone - .16*np.clip(g, 0, 1) - .3*hole - .2*pits - .06*lines
    save('concrete', c, blur(.25*big + .35*mid + .3*fine - 4*np.clip(g, 0, 1) - 7*hole - 4*pits - lines, .7), .22)
def ground(): # wet, dark ground with cracks
    big, mid, fine = fbm(1.8, 1, 30), fbm(1., 8, 200), fbm(.2, 90, 256); w = fbm(1.9, 2, 90); crack = np.exp(-(np.abs(w)/.018)**1.2)*(fbm(1.7, 1, 8) > .1); save('ground', .5 + .07*big + .05*mid + .05*fine - .22*crack, blur(.3*mid + .8*fine - 5*crack, .8), .2)
def metal(): # worn plates
    big, fine = fbm(1.8, 1, 40), fbm(.5, 40, 256); sc = fbm(.9, 10, 256, .08, 3.); seam = np.minimum(np.minimum((x*2) % 1, 1 - (x*2) % 1), np.minimum((y*2) % 1, 1 - (y*2) % 1))*S/2; g = np.exp(-(seam/1.8)**2); bolt = np.zeros((S, S)); [bolt.__iadd__(np.exp(-((np.hypot((x - cx + .5) % 1 - .5, (y - cy + .5) % 1 - .5)*S/4)**4))) for cx in (.035, .465, .535, .965) for cy in (.035, .465, .535, .965)]
    edge = np.exp(-(seam/9)**2)*np.clip(big + .6, 0, 1); save('metal', .55 + .05*big + .025*fine + .05*np.clip(sc, -1, 2) - .3*g + .12*edge + .06*bolt, blur(-5*g + 4*bolt + .3*fine + .2*sc, .7), .22)
concrete(); ground(); metal()
D = os.environ.get('SUIT')
if D:
    c, o, m, n = [np.asarray(Image.open(f'{D}/suit-{k}.png').convert('RGB')).astype(float)/255 for k in 'comn']; ao = .28 + .72*np.clip(o, 0, 1)**.8; c = c*ao; c[m[..., 0] > .4] = ao[m[..., 0] > .4]*.9
    bad = n[..., 2] < .55; n[bad] = (.5, .5, 1); sh = lambda a: Image.fromarray((np.clip(a, 0, 1)*255).astype('u1'))
    sh(c).resize((768, 768), Image.LANCZOS).save(IMG + 'suit.webp', quality=86); sh(n).resize((768, 768), Image.LANCZOS).save(IMG + 'suit-n.webp', quality=84); sh(m).resize((512, 512), Image.LANCZOS).save(IMG + 'suit-m.webp', quality=88)
    open(IMG + 'suit.bin', 'wb').write(open(D + '/suit.bin', 'rb').read())
for f in sorted(os.listdir(IMG)): print(f, os.path.getsize(IMG + f)//1024, 'KB')
