"""Colour and glow for the pictures of views.mjs, then into public/img: python cover.py folder [name ...]"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
D, ONE = sys.argv[1], sys.argv[2:]; TO = os.environ.get('TO', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/img'))
def blur(a, r): # smooth enough for long soft edges: worked out in rows, not with the 8 bits of a picture
    n = int(r*3) + 1; k = np.exp(-(np.arange(-n, n + 1)/r)**2/2); k /= k.sum(); q = max(1, int(r/6)); b = a[::q, ::q] if q > 1 else a; k = k if q == 1 else (lambda m: m/m.sum())(np.exp(-(np.arange(-(n//q + 1), n//q + 2)*q/r)**2/2))
    for ax in (0, 1): m = len(k)//2; p = np.pad(b, [(m, m) if i == ax else (0, 0) for i in range(3)], 'edge'); b = np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), ax, p)
    return b if q == 1 else np.stack([np.asarray(Image.fromarray((np.clip(b[..., i], 0, 1)*65535).astype('uint16')).resize(a.shape[1::-1], Image.BICUBIC)).astype(float)/65535 for i in range(3)], -1)
def load(n, size): return np.asarray(Image.open(f'{D}/{n}.png').convert('RGB').resize(size, Image.LANCZOS)).astype(float)/255
def day(n, size, gain=1.12, white=(.98, 1.11, 1.50), glow=.16, vig=.22, colour=1.02): # the lamps of the hall are yellow: here white is white again
    a = load(n, size); w, h = size; a = a*np.array(white)*gain; a = np.where(a > .72, .72 + .28*(1 - np.exp(-(a - .72)/.28)), a); g = a.mean(-1, keepdims=True); a = np.clip(g + (a - g)*colour, 0, 1); a = a*a*(3 - 2*a)*.35 + a*.65
    a = 1 - (1 - a)*(1 - glow*blur(np.clip(a - .55, 0, 1)*2, w/60)); y, x = np.mgrid[-1:1:h*1j, -1:1:w*1j]; return a*(1 - vig*np.clip(x*x*.55 + y*y*.55, 0, 1)**1.3)[..., None]
def night(n, size, soft=2.2, fall=((0, .62), (.35, .70), (.62, .56), (1, .34)), top=.40): # after closing time: violet, only the lamps are warm. top: words lie on it, so nothing gets brighter
    a = load(n, size); w, h = size; g = a @ np.array([.30, .56, .14]); a = a*.52 + g[..., None]*.48; c = a*np.array([.40, .31, .78]); lamp = np.clip((g - .93)/.07, 0, 1)[..., None]*np.array([1., .80, .46]); c = c + lamp*.55; c = blur(c, soft*w/780); c = c + blur(lamp, w/26)*.34 + blur(lamp, w/8)*.22
    c = c*np.interp(np.linspace(0, 1, h), *zip(*fall))[:, None, None]*.92; m = c.max(-1, keepdims=True); return c*(top*(1 - np.exp(-m/top))/np.maximum(m, 1e-6))
for n, size, out, f in (('cover', (1280, 720), 'gallery.jpg', day), ('tile', (1040, 440), 'tile-gallery.jpg', day), ('icon', (320, 320), 'gallery-t.jpg', day), ('bg', (780, 1560), 'bg-gallery.webp', night), ('wide', (1600, 900), 'bg-gallery-wide.webp', night)):
    if (ONE and n not in ONE) or not os.path.exists(f'{D}/{n}.png'): continue
    a = np.clip(f(n, size), 0, 1); a = np.clip(a + (np.random.default_rng(3).random(a.shape[:2])[..., None] - .5)/255, 0, 1); im = Image.fromarray((a*255 + .5).astype('uint8'))
    if n == 'cover': im = im.convert('RGBA'); im.alpha_composite(Image.open(f'{D}/cover-words.png').convert('RGBA').resize(size, Image.LANCZOS)); im = im.convert('RGB')
    im.save(f'{TO}/{out}', **(dict(quality=88, optimize=True) if out.endswith('jpg') else dict(quality=72, method=6))); print(out, im.size, os.path.getsize(f'{TO}/{out}')//1024, 'KB')
