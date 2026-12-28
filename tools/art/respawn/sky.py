"""The sky at three times of the evening, worked out from numbers. python sky.py -> sky-golden.png, sky-dusk.png, sky-night.png (stored as the root of light / 4)
sky(direction, time) also lights the city when it is baked."""
import os, sys, math; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import numpy as np
OUT = os.environ.get('OUT', H + '/../out/respawn/') + '/'; TIMES = ['golden', 'dusk', 'night']
def unit(v): v = np.array(v, float); return v/np.linalg.norm(v)
el = lambda az, e: unit((math.sin(math.radians(az))*math.cos(math.radians(e)), math.sin(math.radians(e)), -math.cos(math.radians(az))*math.cos(math.radians(e)))) # compass degrees and height
SUN = dict(golden=el(248, 23), dusk=el(256, -4), night=el(152, 38)) # at night this is the moon
smooth = lambda a, b, x: (lambda t: t*t*(3 - 2*t))(np.clip((x - a)/(b - a), 0, 1))
def lattice_noise(x, y, seed): # value noise on an endless plane
    i, j = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64); f, g = x - i, y - j; f = f*f*(3 - 2*f); g = g*g*(3 - 2*g)
    def h(a, b): v = (a*374761393 + b*668265263 + seed*1442695041) & 0xffffffff; v = ((v ^ (v >> 13))*1274126177) & 0xffffffff; return ((v ^ (v >> 16)) & 0xffff)/65535.
    return (h(i, j)*(1 - f) + h(i + 1, j)*f)*(1 - g) + (h(i, j + 1)*(1 - f) + h(i + 1, j + 1)*f)*g
def fbm(x, y, seed, n=6):
    s, a = 0., .5
    for k in range(n): s = s + a*lattice_noise(x, y, seed + k*17); x, y = x*2.03 + 11.3, y*2.03 - 7.1; a *= .5
    return s/(1 - .5**n)
def sky(d, time, disc=True, clouds=True):
    """d: (..., 3) directions, y up. Returns light, not colour on a screen."""
    d = np.asarray(d, float); y = d[..., 1]; h = np.clip(y, 0, 1); s = SUN[time]; c = d @ s; az = d[..., 0]*s[0] + d[..., 2]*s[2]; az = az/np.maximum(1e-6, np.hypot(d[..., 0], d[..., 2])*math.hypot(s[0], s[2])); west = (.5 + .5*az)[..., None]; m = lambda a, b, k: np.array(a)*(1 - k) + np.array(b)*k; t = h[..., None]; o = np.zeros(d.shape)
    if time == 'golden':
        hor = m((.92, .66, .60), (1.75, 1.02, .52), west**1.6); mid = m((.52, .54, .66), (.98, .80, .66), west**2); top = np.array((.22, .36, .60)); k = 1 - np.exp(-t*4.6); o = hor*(1 - k) + mid*k; k = smooth(.12, .85, t); o = o*(1 - k) + top*k
        ang = np.arccos(np.clip(c, -1, 1)); o = o + np.array((1., .62, .30))*(1.5*np.exp(-(ang/.16))[..., None] + .75*np.exp(-(ang/.5))[..., None])
        if disc: o = o + np.array((1., .86, .62))*(26*smooth(.030, .022, ang))[..., None]
    elif time == 'dusk':
        hor = m((.26, .20, .36), (1.70, .62, .24), west**2.2); mid = m((.15, .15, .34), (.66, .28, .38), west**2.4); top = np.array((.040, .062, .165)); k = 1 - np.exp(-t*6.5); o = hor*(1 - k) + mid*k; k = smooth(.05, .62, t); o = o*(1 - k) + top*k; ang = np.arccos(np.clip(c, -1, 1)); o = o + np.array((1.1, .42, .16))*(.9*np.exp(-(ang/.28)))[..., None]
    else:
        hor = m((.075, .095, .165), (.10, .125, .20), west); top = np.array((.012, .020, .056)); k = 1 - np.exp(-t*3.2); o = hor*(1 - k) + top*k; ang = np.arccos(np.clip(c, -1, 1)); o = o + np.array((.42, .52, .70))*(.55*np.exp(-(ang/.10)) + .14*np.exp(-(ang/.45)))[..., None]
        if disc: q = smooth(.036, .033, ang); sh = .82 + .18*fbm(d[..., 0]*60, d[..., 1]*60, 5, 4); o = o + np.array((1., .97, .88))*(3.6*q*sh)[..., None]
    if time != 'golden' and disc: # stars
        rs = np.random.default_rng(4); n = 1500 if time == 'night' else 360; p = rs.normal(size=(n, 3)); p[:, 1] = np.abs(p[:, 1]); p /= np.linalg.norm(p, axis=1, keepdims=True); st = np.zeros(y.shape)
        flat = d.reshape(-1, 3)
        if flat.shape[0] > 1e5: # only for the picture
            hh, ww = y.shape; W = STARS(d.shape[:2])
            for a, b in zip(p, rs.random(n)): i, j = W(a); st[i % hh, j % ww] += .25 + 2.2*b**6; 
            from PIL import Image; st = st + .4*(np.roll(st, 1, 0) + np.roll(st, 1, 1))*(st < .8)
        o = o + (st*smooth(.04, .3, h)*(1 if time == 'night' else .5))[..., None]*np.array((.92, .96, 1.))
    if clouds:
        q = np.maximum(y, .0) + .11; px, pz = d[..., 0]/q, d[..., 2]/q; w = fbm(px*.55, pz*.55, 40, 3); f = fbm(px*.75 + w*1.8, pz*1.9 + w*1.2, 41); g = fbm(px*2.1 + w, pz*5.2, 42); a = smooth(.50, .80, f*.72 + g*.28)*smooth(.0, .10, y)*(1 - .55*smooth(.5, 1., y)); up = fbm(px*.75 + w*1.8 + s[0]*.12, pz*1.9 + w*1.2 + s[2]*.2, 41); edge = np.clip((f - up)*3.2 + .5, 0, 1)
        lo, hi = {'golden': ((.62, .50, .56), (1.9, 1.24, .82)), 'dusk': ((.16, .12, .24), (1.35, .46, .32)), 'night': ((.035, .046, .085), (.17, .21, .31))}[time]; warm = (.35 + .65*(.5 + .5*c)**1.5); k = np.clip(edge*warm*1.25, 0, 1)[..., None]; col = np.array(lo)*(1 - k) + np.array(hi)*k; a = (a*{'golden': .85, 'dusk': .9, 'night': .75}[time])[..., None]; o = o*(1 - a) + col*a
    lowc = {'golden': (.80, .56, .42), 'dusk': (.17, .11, .13), 'night': (.030, .036, .055)}[time]; k = smooth(0., -.05, y)[..., None]; return o*(1 - k) + np.array(lowc)*k
LOW, HIGH = math.radians(-8), math.radians(90)
def grid(w, h): # the picture: once around, from a little below the horizon (last row) to straight up (first row)
    a = (np.arange(w) + .5)/w*2*math.pi; e = HIGH + (LOW - HIGH)*(np.arange(h) + .5)/h; A, E = np.meshgrid(a, e); return np.stack([np.sin(A)*np.cos(E), np.sin(E), -np.cos(A)*np.cos(E)], -1)
def STARS(shape): h, w = shape; return lambda p: (int((math.asin(max(-1, min(1, p[1]))) - HIGH)/(LOW - HIGH)*h), int((math.atan2(p[0], -p[2]) % (2*math.pi))/(2*math.pi)*w))
def store(l): return (np.sqrt(np.clip(l/4, 0, 1))*255 + .5).astype(np.uint8)
if __name__ == '__main__':
    from PIL import Image; rows = []
    for t in TIMES: q = sky(grid(2048, 768), t); Image.fromarray(store(q)).save(OUT + f'sky-{t}.png'); v = q*{'golden': .9, 'dusk': 1.3, 'night': 2.4}[t]; v = v*(2.51*v + .03)/(v*(2.43*v + .59) + .14); rows.append((np.clip(v, 0, 1)**(1/2.2)*255).astype(np.uint8)[::2, ::2])
    Image.fromarray(np.concatenate(rows)).save(OUT + 'sky.jpg', quality=85); print({t: [round(float(x), 3) for x in SUN[t]] for t in TIMES})
