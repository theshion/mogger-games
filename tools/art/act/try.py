"""How big is every shape, and does it fit the box the game thinks it is? try.py [fix]: writes the real sizes into props.js"""
import sys, re; from made import *
tot = [0, 0]; fix = 'fix' in sys.argv; src = open(H + '/../../../public/js/act/props.js').read()
for c in CAT:
    k = c['k']
    try: make(k)
    except Exception as e: print('!!', k, type(e).__name__, e); continue
    lo, hi = bounds(); f, s = np.array(FAR), np.array(SZ); n0, n1 = int((f == 0).sum()), int(((f == 1) | (s > .23)).sum()); tot[0] += n0; tot[1] += n1; w, h, d = hi - lo
    if k in GREEN - {'planter'}: w = d = {'plant': .74, 'palm': .7, 'fern': .8, 'bigleaf': .9}[k]
    elif c['round']: w = d = max(w, d)
    new = [round(float(v)/.02 + .2)*.02 for v in (w, h, d)] if not c['wall'] else [round(float(v), 2) for v in (w, h, d)]; old = [c['w'], c['h'], c['d']]
    if max(abs(a - b) for a, b in zip(new, old)) > .045:
        print('%-9s %5d %5d  %s -> %s' % (k, n0, n1, ' '.join('%.2f' % v for v in old), ' '.join('%.2f' % v for v in new)))
        if fix: src, n = re.subn(r'(?m)^(%s\|[^|]*\|[bc]\|)[^|]*' % k, lambda m: m[1] + ' '.join(('%.2f' % v).rstrip('0').rstrip('.').replace('0.', '.', 1) if v < 1 else ('%.2f' % v).rstrip('0').rstrip('.') for v in new), src); assert n == 1
print(len(CAT), 'shapes', tot)
if fix: open(H + '/../../../public/js/act/props.js', 'w').write(src)
