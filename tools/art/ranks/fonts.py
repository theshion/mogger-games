# Fonts for the names in the bot's pictures: python -I fonts.py IN
# IN holds the unpacked @fontsource/noto-sans* packages (SIL Open Font License), one folder each.
# Writes server/fonts: one woff2 per script, and cover.json, which font has which characters.
import glob, json, os, shutil, sys
from fontTools.ttLib import TTFont
IN, ROOT = os.path.abspath(sys.argv[1]), os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
OUT = os.path.join(ROOT, 'server/fonts'); os.makedirs(OUT, exist_ok=True)
PARTS = {'latin': 'noto-sans/latin', 'more': 'noto-sans/latin-ext', 'viet': 'noto-sans/vietnamese', 'cyrillic': 'noto-sans/cyrillic', 'cyrillic2': 'noto-sans/cyrillic-ext', 'greek': 'noto-sans/greek', 'hindi': 'noto-sans-devanagari/devanagari',
         'arabic': 'noto-sans-arabic/arabic', 'bengali': 'noto-sans-bengali/bengali', 'gurmukhi': 'noto-sans-gurmukhi/gurmukhi', 'gujarati': 'noto-sans-gujarati/gujarati', 'tamil': 'noto-sans-tamil/tamil', 'telugu': 'noto-sans-telugu/telugu',
         'kannada': 'noto-sans-kannada/kannada', 'malayalam': 'noto-sans-malayalam/malayalam', 'oriya': 'noto-sans-oriya/oriya', 'cherokee': 'noto-sans-cherokee/cherokee', 'syllabics': 'noto-sans-canadian-aboriginal/canadian-aboriginal'}
def ranges(codes): # [first, how many more, ...]: short and quick to look up
    out = []
    for c in sorted(codes):
        if out and c == out[-2] + out[-1] + 1: out[-1] += 1
        else: out += [c, 0]
    return out
cover = {}
for name, where in PARTS.items():
    pack, part = where.split('/'); src = os.path.join(IN, pack, 'package/files', f'{pack}-{part}-600-normal.woff2')
    shutil.copyfile(src, os.path.join(OUT, name + '.woff2'))
    cover[name] = ranges(c for c in TTFont(src).getBestCmap() if c > 32 and c not in (0xa0, 0xad) and not 0x2000 <= c <= 0x206f and c != 0x25cc)
main = TTFont(os.path.join(ROOT, 'public/fonts/onest.woff2')); cover = {'onest': ranges(c for c in main.getBestCmap() if c > 32 and c != 0xa0), **cover}
json.dump(cover, open(os.path.join(OUT, 'cover.json'), 'w'), separators=(',', ':'))
shutil.copyfile(os.path.join(IN, 'noto-sans/package/LICENSE'), os.path.join(OUT, 'LICENSE.txt'))
print({f: os.path.getsize(os.path.join(OUT, f)) for f in sorted(os.listdir(OUT))}, sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) // 1024, 'KB')
