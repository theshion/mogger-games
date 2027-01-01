"""make('sofa') draws one thing into the lists of draw.py, in the middle and on the floor. Things of the film lot next door that fit into this building are taken from there."""
import importlib, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:] = [H, H + '/../act'] + [p for p in sys.path if os.path.abspath(p or '.') not in (H, os.path.abspath(H + '/../act'))]
import look # first: the layers of this building, not those of the film lot
from shape import *
import props1, props2, home, house, hand
CAT = json.load(open(OUT + 'props.json')); TINT, CAT = CAT['TINTS'], CAT['KINDS']; BYK = {c['k']: c for c in CAT}; OLD = {**props1.KIT, **props2.KIT}; OLD['watercan'] = OLD['cooler']; KIT = {**OLD, **house.KIT, **home.KIT, **hand.KIT}; EXTRA = house.EXTRA + list(hand.KIT); GREEN, HIGH = {'plant', 'palm', 'fusebox'}, {'basin'} # leaves and an open flap do not count for the middle; these do not reach the floor
SAME = [k for k in BYK if k in OLD and k not in house.KIT and k not in home.KIT]; VAR = sorted(k for k in {**house.KIT, **home.KIT} if '__' in k); NAMES = [c['k'] for c in CAT if c['k'] in KIT] + VAR + EXTRA
def clear():
    for a in (P, UV, ST, CH, TI, LA, GL, IX, CHART, PROXY, SZ, FAR, CS, LEAF): a.clear()
    NOW[:] = [None, 0, 99., 0]
def bounds(): p = np.array(P); return p.min(0), p.max(0)
def make(k):
    clear(); KIT[k](); lo, hi = bounds()
    if k in EXTRA: return
    dx, dz = (0, 0) if k in GREEN else (-(lo[0] + hi[0])/2, -(lo[2] + hi[2])/2); dy = 0 if k in HIGH else -lo[1]; P[:] = [(x + dx, y + dy, z + dz) for x, y, z in P]
    if k in SAME and k not in GREEN: # a little smaller or larger than over there
        b = BYK[k]; f = [q/max(.01, w) for q, w in zip((b['w'], b['h'], b['d']), hi - lo)]; f = [1. if abs(q - 1) < .03 else max(.6, min(1.25, q)) for q in f]; P[:] = [(x*f[0], y*f[1], z*f[2]) for x, y, z in P]
