"""Glow, colour and grain for the pictures of photo.mjs, then into public/img. python photo.py folder"""
import sys, os, numpy as np
from PIL import Image, ImageFilter
D, H = sys.argv[1], os.environ.get('TO', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/img'))
def grade(n, size, glow=.5, vig=.5, dark=None, gain=1., deep=1.15, blur=0.):
    im = Image.open(f'{D}/{n}.png').convert('RGB').resize(size, Image.LANCZOS); im = im.filter(ImageFilter.GaussianBlur(blur)) if blur else im; a = np.asarray(im).astype(float)/255; w, h = size
    hot = Image.fromarray((np.clip(a - .60, 0, 1)*2.3*255).clip(0, 255).astype('uint8')); b = sum(np.asarray(hot.filter(ImageFilter.GaussianBlur(r*w/1280))).astype(float)/255*k for r, k in ((5, .4), (22, .4), (70, .5)))
    a = np.clip(a*gain, 0, 1)**deep; a = a*a*(3 - 2*a)*.45 + a*.55; g = a.mean(-1, keepdims=True); a = np.clip(g + (a - g)*1.02, 0, 1); a = 1 - (1 - a)*(1 - np.clip(b*glow, 0, 1)) # a little more contrast and colour, light that spreads
    y, x = np.mgrid[-1:1:h*1j, -1:1:w*1j]; a *= (1 - vig*np.clip((x*x*.7 + y*y*.8), 0, 1)**1.3)[..., None]
    if dark: a *= np.interp(np.linspace(0, 1, h), *zip(*dark))[:, None, None]
    return Image.fromarray((np.clip(a + np.random.default_rng(4).normal(0, .010, (h, w, 1)), 0, 1)*255).astype('uint8'))
for n, size, out, kw in (('cover', (1280, 720), 'respawn.jpg', dict(gain=1.12)), ('icon', (320, 320), 'respawn-t.jpg', dict(vig=.30, gain=1.22)), ('tile', (1040, 440), 'tile-respawn.jpg', dict(vig=.35, gain=1.10)), ('bg', (780, 1560), 'bg-respawn.webp', dict(dark=((0, .48), (.3, .56), (.62, .48), (1, .30)), gain=1.2, blur=1.2)), ('wide', (1600, 900), 'bg-respawn-wide.webp', dict(dark=((0, .62), (.3, .72), (.62, .62), (1, .40)), gain=1.2, blur=1.0))):
    if os.path.exists(f'{D}/{n}.png'): im = grade(n, size, **kw); im.save(f'{H}/{out}', quality=86 if out.endswith('jpg') else 72, **({'optimize': True} if out.endswith('jpg') else {'method': 6})); print(out, im.size, os.path.getsize(f'{H}/{out}')//1024, 'KB')
