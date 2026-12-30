"""Glow, colour and grain for the pictures of photo.cjs, then into public/img. python photo.py folder"""
import sys, os, numpy as np
from PIL import Image, ImageFilter
D, H = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/img')
def grade(n, size, glow=.55, vig=.5, dark=None, gain=1.):
    im = Image.open(f'{D}/{n}.png').convert('RGB').resize(size, Image.LANCZOS); a = np.asarray(im).astype(float)/255; w, h = size
    hot = Image.fromarray((np.clip(a - .52, 0, 1)*2.05*255).clip(0, 255).astype('uint8')); b = sum(np.asarray(hot.filter(ImageFilter.GaussianBlur(r*w/1280))).astype(float)/255*k for r, k in ((6, .5), (24, .5), (80, .7)))
    a = 1 - (1 - np.clip(a*gain, 0, 1))*(1 - np.clip(b*glow, 0, 1)); y, x = np.mgrid[-1:1:h*1j, -1:1:w*1j]; a *= (1 - vig*np.clip((x*x*.75 + y*y*.8), 0, 1)**1.3)[..., None]
    if dark: a *= np.interp(np.linspace(0, 1, h), *zip(*dark))[:, None, None]
    return Image.fromarray((np.clip(a + np.random.default_rng(4).normal(0, .013, (h, w, 1)), 0, 1)*255).astype('uint8'))
for n, size, out, kw in (('cover', (1280, 720), 'last.jpg', dict(gain=1.1)), ('icon', (320, 320), 'last-t.jpg', dict(vig=.35, gain=1.15)), ('tile', (1040, 440), 'tile-last.jpg', dict(vig=.35, gain=1.15)), ('bg', (780, 1560), 'bg-last.webp', dict(dark=((0, .3), (.3, .42), (.6, .34), (1, .22)), gain=.9))):
    if os.path.exists(f'{D}/{n}.png'): im = grade(n, size, **kw); im.save(f'{H}/{out}', quality=86 if out.endswith('jpg') else 74, **({'optimize': True} if out.endswith('jpg') else {'method': 6})); print(out, im.size, os.path.getsize(f'{H}/{out}')//1024, 'KB')
