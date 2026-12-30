# The finished pictures into the app and to the bot: python pack.py IN
import os, sys
from PIL import Image
IN, ROOT = os.path.abspath(sys.argv[1]), os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
app, bot = os.path.join(ROOT, 'public/img/ranks'), os.path.join(ROOT, 'server/art')
os.makedirs(app, exist_ok=True); os.makedirs(bot, exist_ok=True)
load = lambda n, mode='RGBA': Image.open(os.path.join(IN, n + '.png')).convert(mode)
if os.path.exists(os.path.join(IN, 'hall.png')): load('hall', 'RGB').save(os.path.join(app, 'hall.webp'), quality=82, method=6)
for n in range(1, 7): load(f'rank-{n}').resize((264, 264), Image.LANCZOS).save(os.path.join(app, f'rank{n}.webp'), quality=86, method=6)
for m in ('gold', 'silver', 'bronze'): load(f'trophy-{m}').resize((320, 400), Image.LANCZOS).save(os.path.join(app, f'{m}.webp'), quality=86, method=6)
for n in ('poster', 'card'): load(n, 'RGB').save(os.path.join(bot, n + '.jpg'), quality=90, optimize=True)
for d in (app, bot): print(d, {f: os.path.getsize(os.path.join(d, f)) // 1024 for f in sorted(os.listdir(d))})
