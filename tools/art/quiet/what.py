"""Does every thing fit into the box the game knows? python what.py [names]"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from made import *
miss = [c['k'] for c in CAT if c['k'] not in KIT]; print('missing:', miss or 'none'); tot = [0, 0]
for k in sys.argv[1:] or NAMES:
    try: make(k)
    except Exception as e: import traceback; print('ERR', k, repr(e), traceback.extract_tb(e.__traceback__)[-2:]); continue
    lo, hi = bounds(); n = sum(f == 0 for f in FAR); m = sum(1 for f, s in zip(FAR, SZ) if f == 1 or s > .23); b = BYK.get(k.split('__')[0]); tot[0] += n; tot[1] += m; d = hi - lo; bad = b and any(abs(a - q) > max(.05, q*.09) for a, q in zip((d[0], d[2], d[1]), (b['w'], b['d'], b['h']))); print(f"{'!!' if bad else '  '} {k:16} {n:5} {m:5}  {d[0]:.2f} {d[2]:.2f} {d[1]:.2f}" + (f"   wants {b['w']} {b['d']} {b['h']}" if bad else ''))
print('all', tot)
