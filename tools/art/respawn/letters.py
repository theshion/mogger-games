# The words on the cover as outlines, so that they can stand in the city as real letters. FONT=archivo.ttf python letters.py out.json "No Respawn"
import json, os, sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.recordingPen import DecomposingRecordingPen
out, text = sys.argv[1], sys.argv[2]
f = TTFont(os.environ['FONT']); print({a.axisTag: (a.minValue, a.maxValue) for a in f['fvar'].axes})
f = instancer.instantiateVariableFont(f, {'wdth': 118, 'wght': 860}, overlap=instancer.OverlapMode.KEEP_AND_SET_FLAGS)
try: from fontTools.ttLib.removeOverlaps import removeOverlaps; removeOverlaps(f)
except Exception as e: print('overlaps stay:', e)
g, m, upm, x, res = f.getGlyphSet(), f.getBestCmap(), f['head'].unitsPerEm, 0, []
for ch in text:
    n = m[ord(ch)]; pen = DecomposingRecordingPen(g); g[n].draw(pen); cmd = []
    for op, a in pen.value:
        if op == 'moveTo': cmd.append(['M', *a[0]]); last = a[0]
        elif op == 'lineTo': cmd.append(['L', *a[0]]); last = a[0]
        elif op == 'qCurveTo':
            p = list(a)
            if p[-1] is None: # a contour without a point on the curve
                p = p[:-1]; s = ((p[-1][0] + p[0][0]) / 2, (p[-1][1] + p[0][1]) / 2); cmd.append(['M', *s]); p.append(s)
            for i in range(len(p) - 1):
                c, e = p[i], p[i + 1] if i == len(p) - 2 else ((p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); cmd.append(['Q', *c, *e])
        elif op == 'curveTo': cmd.append(['C', *[v for q in a for v in q]])
        elif op in ('closePath', 'endPath'): cmd.append(['Z'])
    if cmd: res.append({'c': ch, 'x': x / upm, 'd': [[k[0], *[round(v / upm, 5) for v in k[1:]]] for k in cmd]})
    x += f['hmtx'][n][0]
json.dump({'w': x / upm, 'cap': f['OS/2'].sCapHeight / upm, 'x': f['OS/2'].sxHeight / upm, 'l': res}, open(out, 'w')); print(out, 'width', round(x / upm, 3), 'capital', f['OS/2'].sCapHeight / upm)
