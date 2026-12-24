# Packs what hollow.cjs rendered into public/img: python3 hollow.py
from PIL import Image, ImageEnhance, ImageFilter
import numpy as np, os
O = '../../public/img/'
def rgb(n): return Image.open(f'out/{n}.png').convert('RGB')
def rgba(n): return Image.open(f'out/{n}.png').convert('RGBA')
# the hotel, 64 pixels a tile
P = 64; m = Image.new('RGB', (57 * P, 54 * P))
for i in range(6):
    for j in range(6): m.paste(rgb(f'map-{i}-{j}'), (int(i * 9.5 * P), j * 9 * P))
m = ImageEnhance.Contrast(m).enhance(1.05); m.save(O + 'hollow-map.webp', quality=74, method=6)
# guests: the second picture says which parts take the colour of the player
for n in ['guest', 'ghost', 'body']:
    a = rgba(n); a.save(O + f'hollow-{n}.webp', quality=86, method=6)
    k = np.asarray(rgba(n + '-m')).astype(float); k = k[..., 0] * k[..., 3] / 255
    Image.merge('RGBA', [Image.new('L', a.size, 255)] * 3 + [Image.fromarray(k.astype('uint8'))]).save(O + f'hollow-{n}-m.webp', quality=60, method=6)
rgba('hollow').save(O + 'hollow-foe.webp', quality=86, method=6)
for n in ['guest', 'hollow', 'ghost', 'lamp', 'medium']:
    a = rgba('p-' + n); a = a.crop(a.getbbox()); a.thumbnail((520, 640)); a.save(O + f'hollow-p-{n}.webp', quality=84, method=6)
a = rgba('p-guest'); box = a.getbbox(); k = np.asarray(rgba('p-guest-m')).astype(float); k = k[..., 0] * k[..., 3] / 255
k = Image.merge('RGBA', [Image.new('L', a.size, 255)] * 3 + [Image.fromarray(k.astype('uint8'))]).crop(box); k.thumbnail((520, 640)); k.save(O + 'hollow-p-guest-m.webp', quality=60, method=6)
def grain(im, s=9):
    a = np.asarray(im).astype(float); r = np.random.default_rng(3).normal(0, s, a.shape[:2])[..., None]; return Image.fromarray(np.clip(a + r, 0, 255).astype('uint8'))
def dim(im, f): # f(x, y) = brightness, 0 to 1
    a = np.asarray(im).astype(float); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; return Image.fromarray(np.clip(a * f(x / w, y / h)[..., None], 0, 255).astype('uint8'))
c = rgb('cover').resize((1280, 720), Image.LANCZOS); grain(c, 7).save(O + 'hollow.jpg', quality=88)
t = rgb('tile').resize((1040, 440), Image.LANCZOS); grain(dim(t, lambda x, y: np.clip(.32 + x * 1.5, 0, 1)), 7).save(O + 'tile-hollow.jpg', quality=86)
rgb('thumb').resize((320, 320), Image.LANCZOS).save(O + 'hollow-t.jpg', quality=86)
b = rgb('tall').resize((780, 1560), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5)); grain(dim(b, lambda x, y: .34 - .12 * y + 0 * x), 5).save(O + 'bg-hollow.webp', quality=62, method=6)
for f in sorted(os.listdir(O)):
    if 'hollow' in f: print(f, os.path.getsize(O + f) // 1024, 'KB', Image.open(O + f).size)
