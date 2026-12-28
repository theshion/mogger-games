"""One thing after the other: make('sofa') draws it into the lists of draw.py, in the middle and on the floor."""
from shape import *
import props1, props2
KIT = {**props1.KIT, **props2.KIT}; CAT = json.load(open(OUT + 'props.json')); TINT, CAT = CAT['TINTS'], CAT['KINDS']; BYK = {c['k']: c for c in CAT}; GREEN = {'plant', 'palm', 'fern', 'bigleaf', 'planter'}
def clear():
    for a in (P, UV, ST, CH, TI, LA, GL, IX, CHART, PROXY, SZ, FAR, CS, LEAF): a.clear()
    NOW[:] = [None, 0, 99., 0]
def bounds(): p = np.array(P); return p.min(0), p.max(0)
def make(k):
    clear(); KIT[k](); lo, hi = bounds(); wall = BYK[k]['wall']; dx = 0 if k in GREEN else -(lo[0] + hi[0])/2; dz = -lo[2] if wall else 0 if k in GREEN else -(lo[2] + hi[2])/2; dy = -lo[1]
    if abs(dx) + abs(dz) + abs(dy) > .004: P[:] = [(x + dx, y + dy, z + dz) for x, y, z in P]
