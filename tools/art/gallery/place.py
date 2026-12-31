"""Where everything stands that never moves: scene() -> [(model, x, y, z, turn, tilt, size, colour)]. OUT=folder python place.py -> OUT/things.npz, the whole scene as one, for the light (bake.py)"""
import json, math, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import numpy as np
OUT = os.environ.get('OUT', H + '/../out/gallery') + '/'; PI = math.pi; X = lambda h: tuple(int(h[i:i + 2], 16)/255 for i in (1, 3, 5)); ONE = (1., 1., 1.)
C = {k: X(v) for k, v in dict(navy='#2c4a94', teal='#239a94', green='#47a862', yel='#f6c63a', red='#d23a36', blue='#4383d8', pink='#f285ab', orange='#f08c3e', purp='#8259c0', lime='#9ccb3b', white='#f5f2ea', wine='#8c2f45', cream='#f2e2c0', grey='#8d9aa8', mint='#8fd3b6', wood='#a86d3a', slate='#51607a', forest='#2f6d55').items()}
def fmt(*a): return 'x'.join(f'{float(x):.4g}' for x in a)
BENCH = dict(lobby='yel', atrium='green', ring='green', pop='yel', white='blue', grand='forest', red='navy', night='purp', print='teal'); POT = dict(lobby='white', atrium='navy', ring='white', pop='pink', white='yel', cafe='teal', office='orange', director='wine', red='navy'); CHAIR = ['red', 'yel', 'teal', 'blue', 'orange', 'pink']; LOCK = dict(lobby=['red', 'yel', 'blue'], storage=['blue', 'teal'], security=['navy', 'navy'], closet=['teal', 'orange'])
KIND = dict(cabinet=dict(workshop='red', office='teal', archive='slate', director='wood')); BOXT = {}
def tint(b): # the colour of something that opens
    n, r = b['n'], b['r']
    if n == 'locker': l = LOCK.get(r, ['blue']); return C[l[sum(1 for q in BOXT.get('all', []) if q['n'] == n and q['r'] == r and q['i'] < b['i']) % len(l)]]
    if n == 'cabinet': return C[KIND['cabinet'].get(r, 'grey')]
    return C['navy'] if n == 'till' and r == 'lobby' else C['pink'] if n == 'till' else C['mint'] if n == 'cupboard' else ONE
def scene():
    M = json.load(open(OUT + 'map.json')); J = json.load(open(OUT + 'hall.json')); BOXT['all'] = M['BOXES']; O = []; put = lambda n, x, y, z, a=0., t=ONE, p=0., k=1., kx=1.: O.append((n, x, y, z, a, p, k, t, kx)); room = lambda x, y, z: next((r['k'] for r in M['ROOMS'] if r['l'] == (1 if y > M['UP'] - .3 else 0) and r['x0'] <= x <= r['x1'] and r['z0'] <= z <= r['z1']), 'yard'); cnt = {}
    def turn(d): s = abs(math.sin(d['a'])) > .7; return (d['d'], d['w']) if s else (d['w'], d['d']) # how wide and how deep, seen from its front
    for d in M['DECOR']:
        n, x, y, z, a, r = d['n'], d['x'], d['y'], d['z'], d['a'], room(d['x'], d['y'] + .1, d['z']); i = cnt[n] = cnt.get(n, -1) + 1
        if n == 'cheek': continue
        if n == 'bench': put(f'bench:{d["long"]:g}', x, y, z, a, C[BENCH.get(r, 'green')])
        elif n == 'plant': put('plant', x, y, z, i*1.3, C[POT.get(r, 'white')])
        elif n == 'plant2': put('plant2', x, y, z, .4 + i*2)
        elif n == 'chair': put('chair', x, y, z, a, C[CHAIR[i*5 % 6]])
        elif n == 'table': put(f'table:{i % 2}', x, y, z, i*.7)
        elif n in ('bust', 'easel'): put(f'{n}:{i % 3}', x, y, z, a)
        elif n == 'armour': put(n, x, y, z, a, (X('#aab4bf'), X('#c9a052'), X('#8791a0'))[i])
        elif n == 'tree': put(n, x, y, z, i*2.1, ONE, 0., 1 + .12*(i % 2))
        elif n in ('skip', 'bins', 'crates', 'lampost', 'bench2', 'toilet', 'bunk'): put(n, x, y, z, a)
        elif d.get('statue'): put(n if n != 'bishop' else 'horse', x, y, z, a)
        elif n == 'sinks': w, q = turn(d); wall = {'wc': PI if z > 22 else 0}.get(r); a = wall if wall is not None else PI/2; put(f'sinks:{fmt(max(d["w"], d["d"]), min(d["w"], d["d"]))}', x, y, z, a, C['yel'] if r == 'wc2' else C['white'])
        elif n == 'shelf': w, q = turn(d); row(put, w, 1.3, lambda j, u, kx, a_, s: put(f'shelfbay:{fmt(1.9 if d["h"] > 1.6 else 1.5, (j + s) % 3)}', *u, a_, ONE, 0., 1., kx), x, y, z, a, 0 if d['h'] > 1.6 else .175, lambda u: put(f'post:{fmt(d["h"], q)}', *u, a))
        elif n in ('reception', 'mapstand', 'bar', 'stove', 'fridge', 'console', 'rackkeys', 'case'): w, q = turn(d); put(f'{n}:{fmt(w, q, d["h"])}', x, y, z, a)
        elif n == 'island': w, q = turn(d); put(f'island:{fmt(w, q, d["h"], 0 if r == "kitchen" else 1)}', x, y, z, a)
        elif n == 'rack': w, q = turn(d); row(put, w - .05, 1.4, lambda j, u, kx, a_, s, i=i: put(f'rackbay:{(j + i*2) % 4}', *u, a_, ONE, 0., 1., kx), x, y, z, a, 0, lambda u: put('rackpost', *u, a))
        elif n == 'bookcase': [put(f'bookbay:{(i + j) % 2}', x + (j - .5)*1.4, y, z, a) for j in (0, 1)]
        elif n == 'sofa': w, q = turn(d); put(f'sofa:{fmt(w, q)}', x, y, z, a, C[dict(office='orange', security='blue', director='wine').get(r, 'teal')])
        else: raise KeyError(n)
    for s in M['S']:
        w, q = s['x1'] - s['x0'], s['z1'] - s['z0']; a = 0 if w >= q else PI/2; x, z = (s['x0'] + s['x1'])/2, (s['z0'] + s['z1'])/2
        if s['m'] == 'stall': put(f'panel:{fmt(max(w, q), s["y1"] - s["y0"])}', x, s['y0'], z, a, C['navy'] if z < 22 and s['y0'] < 1 else C['red'] if s['y0'] > 1 else C['teal'])
        if s['m'] == 'bars': put(f'bars:{fmt(max(w, q))}', x, s['y0'], z, a)
    for b in M['BOXES']:
        put(b['n'], b['x'], b['y'], b['z'], b['a'], tint(b))
        if b['n'] == 'desk': put(f'desktop:{b["i"] % 2}', b['x'], b['y'], b['z'], b['a'])
    for v in M['VENTS']: x, z = v['x'] - .28*math.sin(v['a'])*(0 if v['x'] % 1 else 0), v['z']; put('vent', *onwall(v), v['a'])
    for l in J['inst']:
        if l['n'] == 'spot': dx, dy, dz = [p - q for p, q in zip(l['to'], (l['x'], l['y'], l['z']))]; put('spot', l['x'], l['y'], l['z'], math.atan2(dx, dz), ONE, math.atan2(-dy, math.hypot(dx, dz)), l['k'])
        else: put(l['n'], l['x'], l['y'], l['z'], l['a'], ONE, 0., l['k'])
    U = M['UP']; Q = PI/2
    for x, y, z, a in ((-41.7, 4.5, -15.7, .8), (-14.4, 4.5, 13.7, 4.0), (41.7, 4.5, -15.7, -.8), (14.4, 4.5, 13.7, 2.4), (-13.7, 4.6, 14.4, .8), (13.7, 4.4, 29.6, -2.4), (-41.7, U + 5.2, -19.7, .8), (-14.4, U + 5.2, 19.7, -2.4), (33.7, U + 4.6, 29.6, -2.4), (-13.7, U + 4.6, 14.4, .8), (41.7, U + 4.6, 13.7, -2.4), (14.4, U + 4.6, -29.6, .8), (-13.6, U + 4.4, 13.6, 2.4), (13.6, 4.5, -15.7, -.8), (31.6, 4.5, 29.6, -2.4), (-28.4, 4.5, 14.4, -.8)): put('cctv', x + .16*math.sin(a), y, z + .16*math.cos(a), a)
    for x, y, z, a in ((-13.68, .95, 17.2, Q), (13.68, .95, 13.2, -Q), (-41.78, .95, 3.4, Q), (41.78, .95, -13.6, -Q), (-10.2, .95, -17.2, -Q), (10.2, .95, -17.2, Q), (-31.0, .95, -20.22, PI), (24.2, .95, -20.22, PI), (31.78, .95, 15.4, -Q), (-13.68, U + .95, -15.0, Q), (13.68, U + .95, 7.4, -Q), (-41.78, U + .95, -17.6, Q), (33.78, U + .95, 17.6, -Q), (14.22, U + .95, -17.4, Q)): put('extinguisher', x + .06*math.sin(a), y - .25, z + .06*math.cos(a), a)
    for x, y, z, a in ((-31.2, 1.25, 15.2, -Q), (-31.2, 1.25, 28.9, -Q), (.2, U + 1.25, -20.2, Q)): put('dryer', x, y, z, a)
    return O
def sector(x, y, z): # as in hall.py: which piece of the building it is drawn with
    M = json.load(open(OUT + 'map.json')) if 'M' not in BOXT else BOXT['M']; BOXT['M'] = M; k = next((r['k'] for r in M['ROOMS'] if r['l'] == (1 if y > M['UP'] - .3 else 0) and r['x0'] <= x <= r['x1'] and r['z0'] <= z <= r['z1']), 'yard'); return 'pop2' if k == 'pop' and z > -1 else 'grand3' if k == 'grand' and z >= 7 else 'grand2' if k == 'grand' and z > -7 else k
def row(put, w, bay, f, x, y, z, a, off, end): # bays side by side along the front; off: two rows back to back
    n = round(w/bay); kx = w/n/bay; c, s = math.cos(a), math.sin(a); at = lambda u, v: (x + u*c + v*s, y, z - u*s + v*c)
    for j in range(n):
        u = -w/2 + (j + .5)*w/n
        if off: f(j, at(u, off), kx, a, 0); f(j, at(-u, -off), kx, a + PI, 1)
        else: f(j, at(u, 0), kx, a, 0)
    end(at(w/2, 0))
    if off: end(at(-w/2, 0))
def onwall(v): a = v['a']; return v['x'] - .09*math.sin(a), v['y'], v['z'] - .09*math.cos(a)
def matrix(a, p, k): c, s = math.cos(a), math.sin(a); d, e = math.cos(p), math.sin(p); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]) @ np.array([[1, 0, 0], [0, d, -e], [0, e, d]])*k
if __name__ == '__main__':
    S = scene(); K = {}; P, N, L, T, o, G, I = [], [], [], [], 0, [], []
    for n, x, y, z, a, p, k, t, kx in S:
        if n not in K: K[n] = dict(np.load(OUT + f'things/{n}.npz'))
        q = K[n]; R = matrix(a, p, k); c = q['C'].copy(); c[q['t'] == 1] *= t; c = np.where((q['m'] == 7)[:, None], .6, c); P.append((q['P']*(kx, 1, 1)) @ R.T + (x, y, z)); J = (q['N']/(kx, 1, 1)) @ R.T; N.append(J/np.maximum(np.linalg.norm(J, axis=1), 1e-9)[:, None]); L.append(np.minimum(c**2, .80)); G.append(q['g']); T.append(q['T'] + o); o += len(q['P']); I += [n in ('spot', 'globe', 'chandelier')]*len(q['T'])
    np.savez(OUT + 'things.npz', pos=np.concatenate(P), nor=np.concatenate(N), col=np.concatenate(L), glow=np.concatenate(G), idx=np.concatenate(T), lamp=np.array(I)); print('things', len(S), 'models', len(K), 'points', o, 'triangles', sum(len(t) for t in T), 'points in the models', sum(len(q['P']) for q in K.values()))
    big = sorted(((sum(len(K[n]['T']) for s in S if s[0] == n), n, len(K[n]['T'])) for n in K), reverse=True)[:int(os.environ.get('TOP', '14'))]; print(' '.join(f'{n}:{b}({one})' for b, n, one in big))
