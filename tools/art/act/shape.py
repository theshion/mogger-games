"""Small tools to build things from: rounded boxes, pipes, balls, leaves, cut-out boards, pictures. y is up, the front looks to +z, everything stands on y = 0."""
import json, math
import numpy as np
from draw import *
import draw as D
CELLS = json.load(open(OUT + 'cells.json')); PI = math.pi
O_ = (1., 1., 1., 1.) # takes the colour somebody chose for this one
DARK, STEEL, BRASS, GOLD, BLACK, WHITE, RUB = (.14, .145, .155), (.68, .70, .72), (.80, .60, .28), (.95, .70, .26), (.09, .09, .10), (.93, .93, .91), (.12, .12, .125)
WOOD, WOOD2, PINE = (.60, .42, .27), (.36, .24, .17), (.86, .68, .45)
ALL, SIDE = '+x-x+z-z+y-y', '+x-x+z-z'
def tint(t, k): return shade(t, k)
def bx(x, y, z, w, h, d, lay, t, e=0., k=1, under=False, rot=0, g=0, puff=0., faces=None): # a box in the middle of x, z that stands on y. e: how round its edges are, k: in how many steps, puff: how much its top swells, rot: 1 lets the grain run up
    x0, x1, y0, y1, z0, z1 = x - w/2, x + w/2, y, y + h, z - d/2, z + d/2; fs = faces or ('+x-x+z-z+y' + ('-y' if under else ''))
    def plain_():
        for f in [fs[i:i + 2] for i in range(0, len(fs), 2)]:
            a = {'+x': (x1, -z1, -z0, y0, y1), '-x': (x0, z0, z1, y0, y1), '+z': (z1, x0, x1, y0, y1), '-z': (z0, -x1, -x0, y0, y1), '+y': (y1, x0, x1, -z1, -z0), '-y': (y0, x0, x1, z0, z1)}[f]; q = SIZE.get(lay, 1.); u0, u1, v0, v1 = a[1:]; uv = [(u0/q, v0/q), (u1/q, v0/q), (u1/q, v1/q), (u0/q, v1/q)]; turn = rot if rot in (0, 1) else (v1 - v0 > (u1 - u0)*1.05)
            rect(f, *a, lay, t, 6., g, uv=[(b, a_) for a_, b in uv] if turn else uv)
    if not e: return plain_()
    e = min(e, w*.49, h*.49, d*.49)
    with size(.2): round_(x, y, z, w, h, d, e, k, lay, t, under, rot, g, puff)
    with size(9., 1): plain_()
def round_(x, y, z, w, h, d, r, k, lay, t, under, rot, g, puff):
    a, b, c = w/2 - r, h/2 - r, d/2 - r; cy_ = y + h/2; q = SIZE.get(lay, 1.); lay_ = L[lay]; an = [i/k*PI/2 for i in range(k + 1)]; C_, S_ = [math.cos(q_) for q_ in an], [math.sin(q_) for q_ in an]
    def V(px, py, pz): return (x + px, cy_ + py, z + pz)
    for ax in range(3): # the six flat sides
        for sg in (1, -1):
            if ax == 1 and sg < 0 and not under: continue
            i, j = [(2, 1), (0, 2), (0, 1)][ax]; A, B = (a, b, c)[i], (a, b, c)[j]; full = (w/2, h/2, d/2)[ax]; n = 3 if puff and ax == 1 and sg > 0 else 2; ch = chart(2*A, 2*B, 6.)
            P2 = np.linspace(-1, 1, n)
            def at_(u, v): p = [0, 0, 0]; p[ax] = sg*(full + (puff*(1 - u*u)*(1 - v*v) if ax == 1 and sg > 0 else 0)); p[i] = u*A; p[j] = v*B; return p
            flipw = (sg > 0) == (ax == 1 or ax == 0); tr = rot if rot in (0, 1) else (ax != 1 and B > A*1.05)
            for m in range(n - 1):
                for o in range(n - 1):
                    uv4 = [(P2[m], P2[o]), (P2[m + 1], P2[o]), (P2[m + 1], P2[o + 1]), (P2[m], P2[o + 1])]
                    if flipw: uv4 = uv4[::-1]
                    ps = [at_(*e_) for e_ in uv4]; uvs = [((e_[0]*A + x*(i == 0) + z*(i == 2))/q, (e_[1]*B + (cy_ if j == 1 else z))/q) for e_ in uv4]; quad([V(*p_) for p_ in ps], [(v_, u_) for u_, v_ in uvs] if tr else uvs, [(A + e_[0]*A, B + e_[1]*B) for e_ in uv4], ch, t, lay_, g)
    for ax in range(3): # twelve edges
        i, j = [(1, 2), (2, 0), (0, 1)][ax]; H_ = (a, b, c); ln = H_[ax]
        for si in (1, -1):
            for sj in (1, -1):
                if not under and ((i == 1 and si < 0) or (j == 1 and sj < 0)): pass
                ch = chart(2*ln, r*1.57, 6., r*1.4)
                for m in range(k):
                    def at_(s, n_): p = [0, 0, 0]; p[ax] = s*ln; p[i] = si*(H_[i] + r*C_[n_]); p[j] = sj*(H_[j] + r*S_[n_]); return V(*p)
                    ps = [at_(-1, m), at_(1, m), at_(1, m + 1), at_(-1, m + 1)]; st = [(0, r*an[m]), (2*ln, r*an[m]), (2*ln, r*an[m + 1]), (0, r*an[m + 1])]; uv = [(s_/q, v_/q) for s_, v_ in st]
                    if si*sj > 0: ps, st, uv = ps[::-1], st[::-1], uv[::-1]
                    quad(ps, uv, st, ch, t, lay_, g)
    for sx in (1, -1): # eight corners
        for sy in (1, -1):
            if sy < 0 and not under: continue
            for sz in (1, -1):
                ch = chart(r, r, 6., r*1.4); row = [[(sx*(a + r*C_[m]*math.cos(PI/2*n_/max(1, k - m))), sy*(b + r*S_[m]), sz*(c + r*C_[m]*math.sin(PI/2*n_/max(1, k - m)))) for n_ in range(k - m + 1)] if m < k else [(sx*a, sy*(b + r), sz*c)] for m in range(k + 1)]
                for m in range(k):
                    lo, hi = row[m], row[m + 1]
                    for n_ in range(len(lo) - 1):
                        T3 = [(lo[n_], lo[n_ + 1], hi[min(n_, len(hi) - 1)])] + ([(lo[n_ + 1], hi[n_ + 1], hi[n_])] if n_ + 1 < len(hi) else [])
                        for tr in T3:
                            tr = [V(*p_) for p_ in tr]; tr = tr if sx*sy*sz < 0 else tr[::-1]; tri(tr, [(p_[0]/q, p_[1]/q) for p_ in tr], [(r*.2*i_, r*.3*(i_ % 2)) for i_ in range(3)], ch, t, lay_, g)
def cy(x, y, z, r, h, lay, t, n=14, e=.0, top=True, under=False, r2=None, g=0, wrap=None): # an upright round one; r2: the radius at the top
    r2 = r if r2 is None else r2; e = min(e, h*.4, r2*.6); p = [(r, y), (r2, y + h - e)] + ([(r2 - e*.35, y + h - e*.3), (r2 - e, y + h)] if e else [])
    if under and e: p = [(r - e, y), (r, y + e)] + p[1:]
    lathe(x, z, p, lay, t, n, 6., wrap=wrap, g=g)
    if top: disc(x, y + h, z, r2 - e, lay, t, n, 6., g=g)
    if under: lid(x, y, z, r - (e if under else 0), lay, t, n, g)
def lid(x, y, z, r, lay, t, n=12, g=0): # a round piece that looks down
    with at(x, y, z, tilt=PI): disc(0, 0, 0, r, lay, t, n, 6., g=g)
def turn(prof, lay, t, n=16, x=0., z=0., cap=True, g=0): # turned on a lathe: [(radius, height)]
    lathe(x, z, prof, lay, t, n, 6., g=g)
    if cap and prof[-1][0] > .004: disc(x, prof[-1][1], z, prof[-1][0], lay, t, n, 6., g=g)
def knob(x, y, z, r, d, lay='metal', t=STEEL, n=10, g=0): # a round one that looks forward, its back at z
    with at(x, y, z, lie='z'): cy(0, 0, 0, r, d, lay, t, n, min(r, d)*.25, g=g)
def tyre(x, y, z, r, w, t=RUB, hub=STEEL, n=14): # a wheel that rolls forward: it turns around x
    with at(x - w/2, y, z, lie='x'): lathe(0, 0, [(r*.62, 0), (r*.92, 0), (r, w*.2), (r, w*.8), (r*.92, w), (r*.62, w)], 'plain', t, n, 6.); disc(0, w*.86, 0, r*.64, 'metal', hub, n, 6.); lid(0, w*.14, 0, r*.64, 'metal', hub, n)
def castor(x, z, r=.05): tyre(x, r, z, r, r*.8, n=8)
def pipe(pts, r, lay, t, n=6, close=False, g=0, flat_=1., spin=0., cap=True, taper=None): # a tube along a line of points. taper: how thick it is at the end
    P3 = [np.array(p, float) for p in pts]; m = len(P3); dirs = []
    for i in range(m):
        a, b = P3[(i - 1) % m] if (close or i) else P3[i], P3[(i + 1) % m] if (close or i < m - 1) else P3[i]; u = P3[i] - a; v = b - P3[i]; u = u/(np.linalg.norm(u) or 1); v = v/(np.linalg.norm(v) or 1); w = u + v; dirs.append((w/(np.linalg.norm(w) or 1), max(.35, math.sqrt(max(.02, (1 + float(u @ v))/2))) if (close or 0 < i < m - 1) else 1.))
    up = np.array([0, 1., 0]) if abs(dirs[0][0][1]) < .9 else np.array([0, 0, 1.]); s = np.cross(dirs[0][0], up); s /= np.linalg.norm(s); rings = []; ln = [0.]
    for i in range(m):
        d, k = dirs[i]; s = s - d*(s @ d); s /= np.linalg.norm(s) or 1; o = np.cross(d, s); q = r*(1 if taper is None else 1 + (taper/r - 1)*i/(m - 1)); rings.append([P3[i] + (s*math.cos(a)*flat_ + o*math.sin(a))*q/k*(1 if k > .99 else 1) for a in np.linspace(0, 2*PI, n + 1)[:-1] + spin]); 
        if i: ln.append(ln[-1] + float(np.linalg.norm(P3[i] - P3[i - 1])))
    if close: ln.append(ln[-1] + float(np.linalg.norm(P3[0] - P3[-1])))
    per = 2*PI*r; ch = chart(ln[-1], per, 6., 2*r); q = SIZE.get(lay, 1.)
    for i in range(m if close else m - 1):
        A, B = rings[i], rings[(i + 1) % m]
        for j in range(n): e = (j + 1) % n; st = [(ln[i], per*j/n), (ln[i], per*(j + 1)/n), (ln[i + 1], per*(j + 1)/n), (ln[i + 1], per*j/n)]; quad([tuple(A[j]), tuple(A[e]), tuple(B[e]), tuple(B[j])], [(a/q, b/q) for a, b in st], st, ch, t, L[lay], g)
    if cap and not close and r > .008: flat([tuple(p) for p in rings[0][::-1]], lay, t, 6., g=g); flat([tuple(p) for p in rings[-1]], lay, t, 6., g=g)
def bar(p, q, w, lay='grain', t=WOOD, d=None, g=0): # a square bar from one point to another
    pipe([p, q], w*.7071, lay, t, 4, flat_=1. if d is None else d/w, spin=PI/4, g=g)
def bend(p0, p1, p2, n=6): return [tuple((1 - s)**2*np.array(p0, float) + 2*s*(1 - s)*np.array(p1, float) + s*s*np.array(p2, float)) for s in np.linspace(0, 1, n)] # a curve towards p1
def ring_(r, y=0., n=16, x=0., z=0., k=1.): return [(x + r*math.cos(a), y, z + r*k*math.sin(a)) for a in np.linspace(0, 2*PI, n + 1)[:-1]]
def ball(x, y, z, rx, ry=None, rz=None, lay='plain', t=WHITE, n=12, m=7, v0=-1., v1=1., cell=None, g=0): # v0, v1: from which to which height, -1 to 1. cell: a picture around it
    ry, rz = rx if ry is None else ry, rx if rz is None else rz; a0, a1 = math.asin(v0), math.asin(v1); ch = chart(2*PI*max(rx, rz), (a1 - a0)*ry, 6., 1.6*min(rx, ry, rz)); q = SIZE.get(lay, 1.); W, HH = 2*PI*max(rx, rz), (a1 - a0)*ry
    if cell: lay_, u0, w0, u1, w1 = CELLS[cell]; lay_ = L[lay_]
    else: lay_ = L[lay]
    def P_(i, j): a = -2*PI*i/n; b = a0 + (a1 - a0)*j/m; return (x + rx*math.cos(b)*math.cos(a), y + ry*math.sin(b), z + rz*math.cos(b)*math.sin(a))
    def body(n, m, P_):
        for j in range(m):
            for i in range(n):
                p = [P_(i, j), P_(i + 1, j), P_(i + 1, j + 1), P_(i, j + 1)]; st = [(W*i/n, HH*j/m), (W*(i + 1)/n, HH*j/m), (W*(i + 1)/n, HH*(j + 1)/m), (W*i/n, HH*(j + 1)/m)]; uv = [(u0 + (u1 - u0)*a/W, w0 + (w1 - w0)*b/HH) for a, b in st] if cell else [(a/q, b/q) for a, b in st]
                if j == 0 and v0 <= -.999: tri([p[0], p[2], p[3]], [uv[0], uv[2], uv[3]], [st[0], st[2], st[3]], ch, t, lay_, g)
                elif j == m - 1 and v1 >= .999: tri(p[:3], uv[:3], st[:3], ch, t, lay_, g)
                else: quad(p, uv, st, ch, t, lay_, g)
    if n*m > 40 and NOW[0] is None and min(rx, ry, rz) > .05:
        n2, m2 = max(6, n//2), max(3, m//2)
        def Q_(i, j): a = -2*PI*i/n2; b = a0 + (a1 - a0)*j/m2; return (x + rx*math.cos(b)*math.cos(a), y + ry*math.sin(b), z + rz*math.cos(b)*math.sin(a))
        with size(.2): body(n, m, P_)
        with size(9., 1): body(n2, m2, Q_)
    else: body(n, m, P_)
def pict(name, x0, x1, y0, y1, z, g=255, t=(1., 1., 1.), part=None): # a picture that looks forward
    lay, u0, v0, u1, v1 = CELLS[name]
    if part: a, b, c, d = part; u0, u1, v0, v1 = u0 + (u1 - u0)*a, u0 + (u1 - u0)*b, v0 + (v1 - v0)*c, v0 + (v1 - v0)*d
    c = chart(x1 - x0, y1 - y0, 6.); quad([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], [(0, 0), (x1 - x0, 0), (x1 - x0, y1 - y0), (0, y1 - y0)], c, t, L[lay], g)
def art4(name, p, g=255, t=(1., 1., 1.)): # a picture on any four corners, from its bottom left, counter-clockwise
    lay, u0, v0, u1, v1 = CELLS[name]; p = [np.array(e, float) for e in p]; w, h = float(np.linalg.norm(p[1] - p[0])), float(np.linalg.norm(p[3] - p[0])); quad([tuple(e) for e in p], [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], [(0, 0), (w, 0), (w, h), (0, h)], chart(w, h, 6.), t, L[lay], g)
def label(x, z, r, y0, y1, name, reps=1, n=12, g=0, t=(1., 1., 1.), a0=0., a1=2*PI): # a picture wound around something round
    lay, u0, v0, u1, v1 = CELLS[name]; W = r*(a1 - a0); c = chart(W, y1 - y0, 6.); per = n//reps
    for i in range(n):
        a, b = PI/2 - (a0 + (a1 - a0)*i/n) + (a1 - a0)/2*0, PI/2 - (a0 + (a1 - a0)*(i + 1)/n); p = [(x + r*math.cos(a), y0, z + r*math.sin(a)), (x + r*math.cos(b), y0, z + r*math.sin(b)), (x + r*math.cos(b), y1, z + r*math.sin(b)), (x + r*math.cos(a), y1, z + r*math.sin(a))]; k = i % per; q0, q1 = u0 + (u1 - u0)*k/per, u0 + (u1 - u0)*(k + 1)/per
        quad(p, [(q0, v0), (q1, v0), (q1, v1), (q0, v1)], [(W*i/n, 0), (W*(i + 1)/n, 0), (W*(i + 1)/n, y1 - y0), (W*i/n, y1 - y0)], c, t, L[lay], g)
def ears(p): # a flat shape with any corners, cut into triangles
    ix = list(range(len(p))); out = []; ar = sum(p[i][0]*p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0]*p[i][1] for i in range(len(p)))
    if ar < 0: ix.reverse()
    cr = lambda a, b, c: (b[0] - a[0])*(c[1] - a[1]) - (b[1] - a[1])*(c[0] - a[0]); g = 0
    while len(ix) > 3 and g < 9999:
        for k in range(len(ix)):
            a, b, c = ix[k - 1], ix[k], ix[(k + 1) % len(ix)]; g += 1
            if cr(p[a], p[b], p[c]) <= 1e-12: continue
            if any(cr(p[a], p[b], p[i]) >= -1e-12 and cr(p[b], p[c], p[i]) >= -1e-12 and cr(p[c], p[a], p[i]) >= -1e-12 for i in ix if i not in (a, b, c)): continue
            out.append((a, b, c)); ix.pop(k); break
        else: break
    if len(ix) == 3: out.append(tuple(ix))
    return out
def gon(p, z0, z1, lay, t, side=None, back=True, g=0, sl=None): # a board cut out along these corners (x, y), from z0 to z1. side: colour of its edge
    n = len(p); xs, ys = [q[0] for q in p], [q[1] for q in p]; w, h = max(xs) - min(xs), max(ys) - min(ys); k = SIZE.get(lay, 1.); T3 = ears(p); ar = sum(p[i][0]*p[(i + 1) % n][1] - p[(i + 1) % n][0]*p[i][1] for i in range(n)); q = p if ar > 0 else p[::-1]
    for z, rev in ((z1, False), (z0, True)):
        if rev and not back: continue
        c = chart(w, h, 6.)
        for tr in T3: tr = tr[::-1] if rev else tr; tri([(p[i][0], p[i][1], z) for i in tr], [(p[i][0]/k, p[i][1]/k) for i in tr], [((p[i][0] - min(xs)) if not rev else max(xs) - p[i][0], p[i][1] - min(ys)) for i in tr], c, t, L[lay], g)
    s = [0.]
    for i in range(n): s.append(s[-1] + math.dist(q[i], q[(i + 1) % n]))
    c = chart(s[-1], z1 - z0, 6., min(z1 - z0, .3)*1.2); lay2 = sl or lay
    for i in range(n): a, b = q[i], q[(i + 1) % n]; quad([(a[0], a[1], z1), (a[0], a[1], z0), (b[0], b[1], z0), (b[0], b[1], z1)][::1], [(s[i]/k, z1/k), (s[i]/k, z0/k), (s[i + 1]/k, z0/k), (s[i + 1]/k, z1/k)], [(s[i], z1 - z0), (s[i], 0), (s[i + 1], 0), (s[i + 1], z1 - z0)], c, side or t, L[lay2], 0)
class twice: # what is drawn inside can be seen from both sides: leaves, thin cloth
    def __enter__(s): s.n = len(IX)
    def __exit__(s, *a):
        for i in range(s.n, len(IX)):
            q = [pt(P[j], UV[j], ST[j], CH[j], shade(TI[j], .82), LA[j], GL[j]) for j in (IX[i][0], IX[i][2], IX[i][1])]; IX.append(tuple(q)); SZ.append(SZ[i]); FAR.append(FAR[i])
def blade(p, yaw, up, ln, w, droop, t, n=3, fold=.25, lay='plain', wide=.45): # one leaf: starts at p, goes out to yaw, rises by up and hangs down by droop
    pts = []; a = up; x, y, z = p; d = ln/n
    for i in range(n + 1): pts.append((x, y, z)); x += math.sin(yaw)*math.cos(a)*d; z += math.cos(yaw)*math.cos(a)*d; y += math.sin(a)*d; a -= droop/n
    s = (math.cos(yaw), 0, -math.sin(yaw)); ch = chart(ln, w, 6., w); row = []
    for i, q in enumerate(pts): f = i/n; ww = w/2*(math.sin(PI*min(1, (f + .06)/(2*wide)*1.)) if f < wide else math.cos((f - wide)/(1 - wide)*PI/2)**.8 if f < 1 else 0.); row.append(((q[0] - s[0]*ww, q[1] + ww*fold, q[2] - s[2]*ww), q, (q[0] + s[0]*ww, q[1] + ww*fold, q[2] + s[2]*ww)))
    for i in range(n):
        A, B = row[i], row[i + 1]; c0, c1 = shade(t, .72 + .34*i/n), shade(t, .72 + .34*(i + 1)/n)
        for j in (0, 1):
            p4 = [A[j], A[j + 1], B[j + 1], B[j]]; st = [(ln*i/n, w/2*j), (ln*i/n, w/2*(j + 1)), (ln*(i + 1)/n, w/2*(j + 1)), (ln*(i + 1)/n, w/2*j)]
            if i == n - 1: tri([p4[0], p4[1], B[1]], [(e[0], e[1]) for e in st[:3]], st[:3], ch, [c0, c0, c1], L[lay])
            else: quad(p4, st, st, ch, [c0, c0, c1, c1], L[lay])
def rockball(x, y, z, rx, ry, rz, seed, amp, lay, t, sub=2, flat_=-.55): # a lump of stone, flat below
    f = (1 + 5**.5)/2; v = [np.array(q, float)/math.sqrt(1 + f*f) for q in ((-1, f, 0), (1, f, 0), (-1, -f, 0), (1, -f, 0), (0, -1, f), (0, 1, f), (0, -1, -f), (0, 1, -f), (f, 0, -1), (f, 0, 1), (-f, 0, -1), (-f, 0, 1))]; T3 = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]; r = np.random.default_rng(seed); W3 = r.normal(size=(9, 3))*1.9; ph = r.random(9)*6.28; bumps = r.normal(size=(7, 3)); bumps /= np.linalg.norm(bumps, axis=1)[:, None]
    def put(sub_, sz, far):
        vv, tt = list(v), list(T3)
        for _ in range(sub_):
            mid, new = {}, []
            def m_(a, b):
                k = (min(a, b), max(a, b))
                if k not in mid: q = vv[a] + vv[b]; vv.append(q/np.linalg.norm(q)); mid[k] = len(vv) - 1
                return mid[k]
            for a, b, c in tt: d, e, g_ = m_(a, b), m_(b, c), m_(c, a); new += [(a, d, g_), (b, e, d), (c, g_, e), (d, e, g_)]
            tt = new
        q = []
        for n_ in vv:
            k = 1 + amp*float(np.sin(W3 @ n_ + ph).sum())/4.; 
            for b_ in bumps: h = float(n_ @ b_); k = min(k, .86/max(h, .2)) if h > .86 else k # cut faces
            p = n_*k; q.append((x + p[0]*rx, y + max(flat_, p[1])*ry - flat_*ry, z + p[2]*rz))
        with size(sz, far):
            k = SIZE.get(lay, 1.)
            for w_ in range(6): # six charts, one for each way a face can look
                g_ = [t_ for t_ in tt if int(np.argmax([(n3 := np.cross(np.array(q[t_[1]]) - q[t_[0]], np.array(q[t_[2]]) - q[t_[0]]))[0], -n3[0], n3[1], -n3[1], n3[2], -n3[2]])) == w_]
                if not g_ or w_ == 3 and flat_ > -.99 and not g_: continue
                i_, j_ = [(2, 1), (0, 2), (0, 1)][w_//2]; pts_ = [q[a] for t_ in g_ for a in t_]; u0, v0 = min(p[i_] for p in pts_), min(p[j_] for p in pts_); ch = chart(max(p[i_] for p in pts_) - u0, max(p[j_] for p in pts_) - v0, 6.)
                for t_ in g_:
                    p3 = [q[a] for a in t_]
                    if max(p[1] for p in p3) < .01: continue
                    tri(p3, [(p[i_]/k, p[j_]/k) for p in p3], [(p[i_] - u0, p[j_] - v0) for p in p3], ch, t, L[lay])
    put(sub, .2, 0); put(max(0, sub - 1), 9., 1)
def wheels4(w, d, r=.05): [castor(x, z, r) for x in (-w/2, w/2) for z in (-d/2, d/2)]
def legs(w, d, h, r=.02, lay='grain', t=WOOD, sq=True, y=0., lean=0.): # four legs, their outer edges w and d apart at the top
    for sx in (-1, 1):
        for sz in (-1, 1): a, b = (sx*(w/2 - r + lean), y, sz*(d/2 - r + lean)), (sx*(w/2 - r), y + h, sz*(d/2 - r)); (bar(a, b, 2*r, lay, t) if sq else pipe([a, b], r, lay, t, 7, cap=False))
