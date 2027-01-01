"""Puts the finished pictures into public/img: python pack.py [map] [people] [cards] [jobs] [cover]  (without a name: everything)"""
import os, sys
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('OUT', os.path.join(HERE, '../out')) + '/'; TO = os.path.join(HERE, '../../../public/img/'); BIG = Image.LANCZOS
def pic(n, mode='RGBA', size=None): a = Image.open(OUT + n + '.png').convert(mode); return a if size is None or a.size == size else a.resize(size, BIG)
def save(a, n, q=80): a.save(TO + n, quality=q, alpha_quality=35 if n.endswith('-m.webp') else 90, method=6) if n.endswith('webp') else a.save(TO + n, quality=q, optimize=True, progressive=True)
def mask(a): # white, as strong as the part that takes the colour of the player
    k = np.asarray(a).astype(float); k = k[..., 0] * k[..., 3] / 255; return Image.merge('RGBA', [Image.new('L', a.size, 255)] * 3 + [Image.fromarray(k.astype('uint8'))])
def grain(a, s=6): v = np.asarray(a).astype(float); return Image.fromarray(np.clip(v + np.random.default_rng(3).normal(0, s, v.shape[:2])[..., None], 0, 255).astype('uint8'))
def grade(a, dark=0., sat=.9, con=1.08, tint=(1.02, 1., .97)): # one look for all: a little less colour, deeper blacks
    v = np.asarray(ImageEnhance.Color(a.convert('RGB')).enhance(sat)).astype(float) / 255; v = np.clip((v - .02 - dark) * con, 0, 1) * tint; return Image.fromarray((np.clip(v, 0, 1) * 255).astype('uint8'))
def grade_a(a, **k): b = grade(a, **k).convert('RGBA'); b.putalpha(a.getchannel('A')); return b

def map(n=8, k=1.): # 36 pieces of 13 x 12 tiles with 96 pixels for a tile, each 4 pixels bigger on all sides, and a small picture of everything
    px = 64 * k; W, H = 77, 71; o = Image.new('RGB', (round(W * px), round(H * px)))
    for i in range(n):
        for j in range(n):
            pad = .35; a = pic(f'map-{i}-{j}', 'RGB', (round((W / n + 2 * pad) * px), round((H / n + 2 * pad) * px))); q = round(pad * px); o.paste(a.crop((q, q, q + round(W / n * px) + 1, q + round(H / n * px) + 1)), (round(i * W / n * px), round(j * H / n * px)))
    o = grade(o.resize((W * 64, H * 64), BIG), sat=.88, con=1.1); save(o.resize((W * 10, H * 10), BIG), 'hollow-map.webp', 60)
    o = o.resize((W * 96, H * 96), BIG).filter(ImageFilter.UnsharpMask(1.6, 105, 2)); big = Image.new('RGB', (o.width + 8, o.height + 8)); big.paste(o, (4, 4)) # bigger and crisper than the render: phones show a tile with up to 130 pixels
    for i in range(6):
        for j in range(6): x, y = i * 13 * 96, j * 12 * 96; save(big.crop((x, y, min(big.width, x + 13 * 96 + 8), min(big.height, y + 12 * 96 + 8))), f'hollow-map{i}{j}.webp', 74)
def sheet(name, w, h, rows=5, cols=9): o = Image.new('RGBA', (w * cols, h * rows)); [o.paste(pic(f'{name}-{r}-{c}', size=(w, h)), (c * w, r * h)) for r in range(rows) for c in range(cols)]; return o
def deep(a, g=1.5): # darker folds, so that the coats sit in the dark of the hotel
    v = np.asarray(a).astype(float); v[..., :3] = 255 * (v[..., :3] / 255) ** g; return Image.fromarray(v.astype('uint8'), 'RGBA')
def people():
    for k in range(4):
        save(deep(sheet(f'g{k}', 128, 176)), f'hollow-g{k}.webp', 76); save(mask(sheet(f'g{k}m', 128, 176)), f'hollow-g{k}-m.webp', 20)
        save(deep(pic(f'body{k}', size=(208, 144))), f'hollow-body{k}.webp', 84); save(mask(pic(f'body{k}m', size=(208, 144))), f'hollow-body{k}-m.webp', 60)
        save(deep(pic(f'bust{k}', size=(300, 380)), 1.25), f'hollow-bust{k}.webp', 86); save(mask(pic(f'bust{k}m', size=(300, 380))), f'hollow-bust{k}-m.webp', 60)
    save(sheet('foe', 176, 224), 'hollow-foe.webp', 84)
def cards():
    for n in ('guest', 'lamp', 'medium', 'hollow', 'ghost', 'taken'): a = pic('p-' + n, 'RGB'); save(grain(grade(a, .015), 5), f'hollow-p-{n}.webp', 78)
def jobs():
    o = Image.new('RGBA', (130 * 6, 560 * 2))
    for i in range(6): o.paste(pic(f'j-candle{i}', size=(130, 560)), (i * 130, 0)); o.paste(flame(pic(f'j-candle{i}b', size=(130, 560))), (i * 130, 560))
    save(o, 'hollow-j-candles.webp', 82); o = Image.new('RGBA', (400, 420)); [o.paste(pic(f'j-lever{u}', size=(200, 420)), (200 * u, 0)) for u in (0, 1)]; save(o, 'hollow-j-levers.webp', 82)
    for n in ('salt', 'piano', 'rack', 'box', 'window', 'garden'): save(grade(pic('j-' + n, 'RGB'), .02 if n in ('window', 'garden') else .01), f'hollow-j-{n}.webp', 78)
    for n in ('radio', 'glass', 'clock', 'gauge', 'key', 'wheel'): a = pic('j-' + n); a = a if n in ('radio', 'glass') else a.resize((a.width * 7 // 10, a.height * 7 // 10), BIG); save(grade_a(a), f'hollow-j-{n}.webp', 84)
def flame(a): # the fire is too bright for the camera: colour it from the outside in
    v = np.asarray(a).astype(float); hot = (v[..., :3].min(-1) > 205) & (v[..., 3] > 0); ys = np.where(hot.any(1))[0]
    if len(ys):
        top, end = ys[0], ys[-1] + 1; end = min(end, top + 90); y, x = np.mgrid[0:a.height, 0:a.width]; m = np.zeros(hot.shape); m[top:end] = hot[top:end]; soft = np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(5))).astype(float) / 255
        q = np.clip((soft - .35) / .6, 0, 1)[..., None]; col = np.array([255, 150, 40]) * (1 - q) + np.array([255, 236, 180]) * q; v[..., :3] = np.where(m[..., None] > 0, col, v[..., :3])
    return Image.fromarray(v.astype('uint8'), 'RGBA')
def cover():
    c = grade(pic('cover', 'RGB'), .012); save(grain(c, 6), 'hollow.jpg', 88); w, h = c.size
    save(grain(grade(pic('tile', 'RGB'), .012), 6), 'tile-hollow.jpg', 86); save(c.crop((round(w * .5 - h * .36), round(h * .04), round(w * .5 + h * .36), round(h * .76))).resize((320, 320), BIG), 'hollow-t.jpg', 88)
    b = np.asarray(grade(pic('tall', 'RGB'), .01).resize((780, 1560), BIG)).astype(float); y = np.linspace(0, 1, 1560)[:, None, None]; save(grain(Image.fromarray((b * (.62 - .3 * y)).astype('uint8')), 5), 'bg-hollow.webp', 66)
if __name__ == '__main__':
    for n in sys.argv[1:] or ('map', 'people', 'cards', 'jobs', 'cover'): globals()[n]()
    for f in sorted(os.listdir(TO)):
        if 'hollow' in f: print(f, os.path.getsize(TO + f) // 1024, 'KB', Image.open(TO + f).size)
