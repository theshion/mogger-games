"""How big is every shape, and does it fit the box the game thinks it is?"""
import sys, time, importlib; from shape import *
import props1; K = dict(props1.KIT)
try: import props2; K.update(props2.KIT)
except ModuleNotFoundError: pass
cat = json.load(open(OUT + 'props.json'))['KINDS']; only = sys.argv[1:]; tot = [0, 0]; miss = []
def clear():
    for a in (P, UV, ST, CH, TI, LA, GL, IX, CHART, PROXY, SZ, FAR, CS, LEAF): a.clear()
    NOW[:] = [None, 0, 99.]
for c in cat:
    if only and c['k'] not in only: continue
    if c['k'] not in K: miss.append(c['k']); continue
    clear()
    try: K[c['k']]()
    except Exception as e: print('!!', c['k'], type(e).__name__, e); import traceback; traceback.print_exc(limit=-3); continue
    p = np.array(P); f = np.array(FAR); s = np.array(SZ); lo, hi = p.min(0), p.max(0); n0, n1 = int((f == 0).sum()), int(((f == 1) | (s > .23)).sum()); tot[0] += n0; tot[1] += n1; w, h, d = c['w'], c['h'], c['d']; bad = []
    if lo[1] < -.012: bad.append('under %.3f' % lo[1])
    if abs(hi[1] - h) > .06*max(h, .5) + .01: bad.append('high %.2f not %.2f' % (hi[1], h))
    for i, q, nm in ((0, w, 'x'), (2, d, 'z')):
        a = hi[i] - lo[i]
        if a > q*1.08 + .02 or a < q*.86 - .02: bad.append('%s %.2f not %.2f' % (nm, a, q))
        if not c['wall'] and abs(hi[i] + lo[i])/2 > .05*max(q, .4) + .01: bad.append('%s off %.2f' % (nm, (hi[i] + lo[i])/2))
    if bad or only: print('%-9s %5d %5d' % (c['k'], n0, n1), ' '.join(bad))
print(len(cat) - len(miss), 'shapes', tot, 'missing', len(miss), ' '.join(miss)[:900])
