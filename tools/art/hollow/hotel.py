"""The hotel, seen from above. python hotel.py part <i> <j> [scale]   needs out/map.json (made by map.mjs from public/js/hollowmap.js)
One tile is one metre. X goes right, Y goes up the picture (so y of the map is -Y), walls are 1.3 m high."""
import json, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
OUT = os.environ.get('OUT', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../out/')) + '/'
M = json.load(open(OUT + 'map.json')); W, H, TALL = M['W'], M['H'], 1.3; R = random.Random(7); rr = R.uniform
RM = {r['id']: (r['x'], r['y'], r['w'], r['h']) for r in M['rooms']}

# ---------------------------------------------------------------- many boxes in one mesh, each with its own colour
class Batch:
    def __init__(self, mat, bevel=.012): self.m, self.b, self.v, self.f, self.c = mat, bevel, [], [], []
    def box(self, x, y, z, w, d, h, c=(1, 1, 1), rz=0., tilt=0.): # x, y: the corner on the map (y goes down), z: the lower side
        cx, cy = x + w/2, y + d/2; a, b = math.cos(rz), math.sin(rz); n = len(self.v)
        for i in (-1, 1):
            for j in (-1, 1):
                for k in (0, 1): px, py = i*w/2, j*d/2 + tilt*k*h; self.v.append((cx + px*a - py*b, -(cy + px*b + py*a), z + k*h))
        for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): self.f.append(tuple(n + t for t in q[::-1])); self.c.append(c)
    def done(self):
        if not self.v: return
        o = mesh('batch', self.v, self.f, self.m, smooth=False); a = o.data.color_attributes.new('paint', 'FLOAT_COLOR', 'CORNER'); k = 0
        for p, c in zip(o.data.polygons, self.c):
            for i in p.loop_indices: a.data[i].color = (*c, 1)
        o.data.update()
        if self.b: x = o.modifiers.new('b', 'BEVEL'); x.width = self.b; x.segments = 2; x.limit_method = 'ANGLE'
B = {}
def bx(kind, *a, **k): B.setdefault(kind, Batch(MAT[kind], BEV.get(kind, .012))).box(*a, **k)
def P(x, y, z=0.): return (x, -y, z)
def turned(kind, x, y, z, prof, n=28, scale=(1, 1, 1), rot=(0, 0, 0)): o = lathe(kind, prof, MAT[kind] if isinstance(kind, str) else kind, n); o.location = P(x, y, z); o.scale = scale; o.rotation_euler = rot; return o
def pipe(kind, pts, r, n=10): return tube(kind, [P(*p) for p in pts], r, MAT[kind], n)
def orb(kind, x, y, z, r, s=(1, 1, 1)): return ball(kind, r, P(x, y, z), MAT[kind] if isinstance(kind, str) else kind, s, n=20)

# ---------------------------------------------------------------- materials
def painted(name, rough=.6, grime=.5, metal=0., bump=.15, sheen=0., scale=3., coat=0.):
    n = N(name); co = n.co('World'); a = n.noise(co, scale, 8, .65); f = n.noise(co, 90, 3); p = n.n('VertexColor', layer_name='paint'); d = n.mix(n.ramp(a, (.34, grime), (.66, 0.)), p.outputs[0], (.012, .009, .007))
    n.set(Base_Color=d, Roughness=n.ramp(a, (.3, min(1, rough + .25)), (.7, rough)), Metallic=metal, Sheen_Weight=sheen, Coat_Weight=coat, Coat_Roughness=.15); return n.bump(n.math('ADD', n.math('MULTIPLY', a, .6), n.math('MULTIPLY', f, .3)), bump, .01).m
def wood(name, c, along='x', rough=.5, coat=.08, use_paint=True):
    n = N(name); co = n.co('World', (1.2, 14, 14) if along == 'x' else (14, 14, 1.4)); g = n.noise(co, 1.6, 8, .6, 1.2); d = n.noise(n.co('World'), 2.2, 8, .7); col = n.mix(n.ramp(g, (.35, 0.), (.65, 1.)), tuple(q*.34 for q in c), c)
    if use_paint: p = n.n('VertexColor', layer_name='paint'); col = n.mix(1., col, p.outputs[0], 'MULTIPLY')
    col = n.mix(n.ramp(d, (.32, .7), (.6, 0.)), col, (.01, .007, .005)); n.set(Base_Color=col, Roughness=n.ramp(d, (.35, .75), (.65, rough)), Coat_Weight=coat, Coat_Roughness=.2); return n.bump(g, .2, .006).m
def planks(name, c, w=.16, l=1.5, gap=.004, rough=.35, turn=0., weave=False, dirt=.75, var=.55):
    n = N(name); base = n.co('World'); m = n.n('Mapping'); m.inputs['Rotation'].default_value = (0, 0, turn); n.l(base, m.inputs[0]); co = m.outputs[0]
    def bricks(vec):
        b = n.n('TexBrick', i_Scale=1., i_Mortar_Size=gap, i_Brick_Width=l, i_Row_Height=w, i_Mortar_Smooth=.3, i_Bias=0., offset=.37, offset_frequency=1); b.inputs['Color1'].default_value = (0, 0, 0, 1); b.inputs['Color2'].default_value = (1, 1, 1, 1); b.inputs['Mortar'].default_value = (0, 0, 0, 1); n.l(vec, b.inputs['Vector'])
        g = n.n('Mapping'); g.inputs['Scale'].default_value = (1.4, 22, 1); n.l(vec, g.inputs[0]); s = n.n('VectorMath', operation='ADD'); n.l(g.outputs[0], s.inputs[0]); n.l(b.outputs['Color'], s.inputs[1]); return b.outputs['Color'], b.outputs['Fac'], n.noise(s.outputs[0], 1.5, 7, .62, .8)
    a, f, g = bricks(co)
    if weave: # blocks of planks, every second one turned
        r = n.n('Mapping'); r.inputs['Rotation'].default_value = (0, 0, math.pi/2); n.l(co, r.inputs[0]); a2, f2, g2 = bricks(r.outputs[0]); k = n.n('TexChecker', i_Scale=1/l); n.l(co, k.inputs['Vector']); k = k.outputs['Fac']; a, f, g = n.mix(k, a, a2), n.mix(k, f, f2), n.mix(k, g, g2)
    dn = n.noise(base, .7, 9, .68); fine = n.noise(base, 7, 8, .7); col = n.mix(n.ramp(g, (.3, 0.), (.7, 1.)), tuple(q*.42 for q in c), c); col = n.mix(1., col, n.ramp(a, (0., 1 - var), (1., 1.12)), 'MULTIPLY'); col = n.mix(n.ramp(dn, (.36, dirt), (.62, 0.)), col, (.014, .01, .008)); col = n.mix(n.ramp(fine, (.3, .5), (.5, 0.)), col, (.02, .015, .012)); col = n.mix(f, col, (.004, .003, .002))
    n.set(Base_Color=col, Roughness=n.ramp(dn, (.35, .8), (.62, rough)), Coat_Weight=.15); return n.bump(n.math('SUBTRACT', n.math('MULTIPLY', g, .25), f), .5, .008).m
def tiles(name, a, b, s=1., gap=.012, rough=.18, dirt=.7, veins=.5, chip=.5):
    n = N(name); co = n.co('World'); k = n.n('TexChecker', i_Scale=1/s); n.l(co, k.inputs['Vector']); br = n.n('TexBrick', i_Scale=1., i_Mortar_Size=gap, i_Brick_Width=s, i_Row_Height=s, i_Mortar_Smooth=.2, offset=0.); br.inputs['Color1'].default_value = (0, 0, 0, 1); br.inputs['Color2'].default_value = (1, 1, 1, 1); n.l(co, br.inputs['Vector'])
    v = n.noise(co, 1.8, 10, .62, 2.6); vein = n.ramp(v, (.47, 0.), (.5, 1.), (.53, 0.)); col = n.mix(k.outputs['Fac'], a, b); col = n.mix(n.math('MULTIPLY', vein, veins), col, n.mix(k.outputs['Fac'], tuple(q*.45 for q in a), tuple(min(1, q*2.5 + .1) for q in b))); col = n.mix(1., col, n.ramp(br.outputs['Color'], (0., .75), (1., 1.05)), 'MULTIPLY')
    dn = n.noise(co, .6, 9, .7); fine = n.noise(co, 5, 9, .72); col = n.mix(n.ramp(dn, (.35, dirt), (.62, 0.)), col, (.03, .022, .015)); col = n.mix(n.ramp(fine, (.33, chip), (.42, 0.)), col, (.03, .026, .02)); f = br.outputs['Fac']; col = n.mix(f, col, (.012, .01, .009))
    n.set(Base_Color=col, Roughness=n.ramp(dn, (.35, .7), (.62, rough))); return n.bump(n.math('SUBTRACT', 0., n.math('ADD', f, n.ramp(fine, (.33, .7), (.42, 0.)))), .45, .008).m
def carpet(name, a, b, c, s=1.6):
    """the runner of the long halls: our own pattern of arches and drops"""
    n = N(name); co = n.co('World', s); wav = n.n('TexVoronoi', i_Scale=1., i_Randomness=0.); n.l(co, wav.inputs['Vector']); d = wav.outputs['Distance']; sh = n.n('Mapping'); sh.inputs['Location'].default_value = (.5, .5, 0); n.l(co, sh.inputs[0]); w2 = n.n('TexVoronoi', i_Scale=1., i_Randomness=0.); n.l(sh.outputs[0], w2.inputs['Vector']); d2 = w2.outputs['Distance']
    rings = n.ramp(d, (0., 1.), (.09, 1.), (.1, 0.), (.2, 0.), (.21, 1.), (.26, 1.), (.27, 0.), (.4, 0.), (.41, .6), (.45, .6), (.46, 0.)); dots = n.ramp(d2, (0., 1.), (.07, 1.), (.08, 0.), (.13, 0.), (.14, 1.), (.16, 1.), (.17, 0.)); wear = n.noise(n.co('World'), .9, 9, .7); fine = n.noise(n.co('World'), 160, 2)
    col = n.mix(rings, a, b); col = n.mix(dots, col, c); col = n.mix(n.ramp(wear, (.38, .78), (.62, 0.)), col, (.022, .012, .01)); col = n.mix(1., col, n.ramp(fine, (.3, .6), (.7, 1.15)), 'MULTIPLY'); n.set(Base_Color=col, Roughness=.95, Sheen_Weight=.35, Sheen_Roughness=.5); return n.bump(n.math('ADD', fine, n.math('MULTIPLY', rings, .4)), .5, .01).m
def paper(name, a, b, s=5.):
    n = N(name); co = n.co('World', (s, s, s)); v = n.n('TexVoronoi', i_Scale=1., i_Randomness=0.); n.l(co, v.inputs['Vector']); d = n.ramp(v.outputs['Distance'], (0., .9), (.16, .9), (.18, 0.), (.3, 0.), (.32, .7), (.38, .7), (.4, 0.)); w = n.n('Mapping'); w.inputs['Location'].default_value = (.5, .5, .5); n.l(co, w.inputs[0]); q = n.n('TexVoronoi', i_Scale=1., i_Randomness=0.); n.l(w.outputs[0], q.inputs['Vector']); e = n.ramp(q.outputs['Distance'], (0., .8), (.1, .8), (.12, 0.)); st = n.noise(n.co('World', (2.4, 2.4, .7)), 1.4, 9, .7); col = n.mix(n.math('MAXIMUM', d, e), a, b); col = n.mix(n.ramp(st, (.36, .85), (.6, 0.)), col, (.018, .013, .009)); n.set(Base_Color=col, Roughness=.8); return n.bump(st, .25, .01).m
def brick(name, a, b, s=.32, h=.12, gap=.012, rough=.9):
    n = N(name); g = n.n('NewGeometry'); x = n.n('SeparateXYZ'); n.l(g.outputs['Position'], x.inputs[0]); c = n.n('CombineXYZ'); n.l(n.math('ADD', x.outputs[0], x.outputs[1]), c.inputs[0]); n.l(x.outputs[2], c.inputs[1]); br = n.n('TexBrick', i_Scale=1., i_Mortar_Size=gap, i_Brick_Width=s, i_Row_Height=h); br.inputs['Color1'].default_value = (*a, 1); br.inputs['Color2'].default_value = (*b, 1); br.inputs['Mortar'].default_value = (.02, .018, .016, 1); n.l(c.outputs[0], br.inputs['Vector']); d = n.noise(n.co('World'), 1.6, 9, .7); n.set(Base_Color=n.mix(n.ramp(d, (.34, .85), (.62, 0.)), br.outputs['Color'], (.012, .01, .009)), Roughness=rough); return n.bump(n.math('SUBTRACT', n.math('MULTIPLY', d, .5), br.outputs['Fac']), .6, .012).m
def ground(name, a, b, rough=.8, scale=.8, bump=.5, cracks=.6, wet=.25):
    n = N(name); co = n.co('World'); d = n.noise(co, scale, 10, .68); f = n.noise(co, 14, 8, .7); v = n.n('TexVoronoi', feature='DISTANCE_TO_EDGE', i_Scale=.45); w = n.n('VectorMath', operation='ADD'); q = n.n('TexNoise', i_Scale=1.6, i_Detail=8.); n.l(co, q.inputs['Vector']); n.l(co, w.inputs[0]); n.l(q.outputs[1], w.inputs[1]); n.l(w.outputs[0], v.inputs['Vector']); cr = n.math('MULTIPLY', n.ramp(v.outputs[0], (0., 1.), (.008, 0.)), n.ramp(d, (.4, cracks), (.6, 0.))); col = n.mix(n.ramp(d, (.3, 0.), (.7, 1.)), a, b); col = n.mix(1., col, n.ramp(f, (.3, .6), (.7, 1.15)), 'MULTIPLY'); col = n.mix(cr, col, (.004, .004, .004)); n.set(Base_Color=col, Roughness=n.ramp(d, (.36, wet), (.5, rough))); return n.bump(n.math('SUBTRACT', n.math('MULTIPLY', f, .4), cr), bump, .012).m
def glassy(name, c, k=0., rough=.08): return N(name).set(Base_Color=c, Roughness=rough, Specular_IOR_Level=.8, Coat_Weight=.6, Emission_Color=c, Emission_Strength=k).m

WARM, COLD, RED, GREEN = (1, .56, .24), (.45, .68, 1), (1, .2, .1), (.35, 1, .62)
MAT, BEV = {}, dict(wood=.012, dark=.014, soft=.06, paper=.004, iron=.012, brass=.01, enamel=.03, stone=.02, trim=.012, books=.004)
def materials():
    MAT.update(wood=wood('wood', (.2, .085, .034)), dark=wood('dark', (.075, .032, .017)), trim=wood('trim', (.13, .058, .026)), soft=painted('soft', .95, .5, sheen=.5, bump=.3), paper=painted('paper', .9, .35), books=painted('books', .7, .35), iron=painted('iron', .5, .6, .85, .35), rust=ground('rust', (.045, .03, .022), (.2, .075, .03), .75, 2.2, .7, 0., .5), brass=brass(c=(.62, .41, .16)), steel=painted('steel', .28, .5, 1.), enamel=painted('enamel', .22, .6, coat=.4, scale=1.8), stone=ground('stone', (.2, .18, .15), (.42, .38, .31), .5, 1.6, .3, .9, .3), black=plain('black', (.008, .008, .009), .25), lacquer=plain('lacquer', (.008, .008, .01), .08, Coat_Weight=1.), wax=N('wax').set(Base_Color=(.72, .62, .44), Roughness=.45, Subsurface_Weight=.4, Emission_Color=(1, .5, .2), Emission_Strength=.12).m, flame=glow('flame', (1, .52, .18), 42.), bulb=glow('bulb', (1, .6, .28), 14.), shade=N('shade').set(Base_Color=(.6, .32, .14), Roughness=.9, Emission_Color=(1, .42, .14), Emission_Strength=1.5).m, moon=glow('moon', (.36, .6, 1), 3.2), ember=glow('ember', (1, .16, .02), 16.), dial=glow('dial', (1, .5, .16), 5.), green=glow('green', (.2, 1, .5), 7.), redlamp=glow('redlamp', (1, .05, .03), 12.), leaf=painted('leaf', .5, .45, scale=5.), earth=ground('earth', (.012, .008, .005), (.06, .035, .02), .95, 5, .9, 0., .8), top=ground('top', (.0045, .005, .006), (.013, .013, .015), .9, .8, .5, .8, .75), plaster=ground('plaster', (.05, .045, .04), (.13, .12, .105), .9, 1.2, .4, .9, .8), silver=N('silver').set(Base_Color=(.35, .42, .46), Metallic=1., Roughness=.06).m, water=None, coal=N('coal').set(Base_Color=(.012, .012, .014), Roughness=.35).m, copper=brass('copper', (.6, .22, .1), .3), cloth=painted('cloth', .95, .45, sheen=.4, bump=.4))
C = dict(red=(.15, .012, .014), wine=(.09, .008, .016), blue=(.018, .035, .07), green=(.02, .06, .045), gold=(.42, .24, .06), cream=(.5, .43, .32), grey=(.16, .16, .16), black=(.01, .01, .012), teal=(.02, .075, .08), white=(.62, .58, .5), brown=(.12, .06, .03), rose=(.3, .1, .1))
LAMPS = []
def lamp(x, y, z=1.1, e=26., c=WARM, r=.09): light('POINT', P(x, y, z), e*1.45, c, r); LAMPS.append((x, y))
def candle(x, y, z=0., s=1., lit=True):
    h = rr(.08, .24)*s; turned('wax', x, y, z, [(1e-4, 0), (.05*s, 0), (.036*s, .015), (.031*s, h*.9), (.024*s, h), (1e-4, h - .012)], 12)
    if lit: orb('flame', x, y, z + h + .035*s, .013*s, (1, 1, 2.4))
def candles(x, y, z, n, spread=.3, s=1., e=9.):
    for i in range(n): a = rr(0, 6.3); q = spread*rr(.2, 1); candle(x + q*math.cos(a), y + q*math.sin(a)*.8, z, s*rr(.8, 1.4), rr(0, 1) < .85)
    if e: lamp(x, y, z + .4, e, (1, .5, .18), .05)
def books(x, y, w, z, d=.2, back=False):
    q = x
    while q < x + w - .05:
        t, h = rr(.025, .07), rr(.17, .27); c = R.choice([C['red'], C['blue'], C['green'], C['brown'], C['black'], (.2, .15, .09), C['wine']])
        if rr(0, 1) < .06: q += rr(.05, .22); continue
        bx('books', q, y + rr(0, .03), z, t, d, h, c); q += t + .003
def papers(x, y, n, s=1.2, z=.004):
    for i in range(n): bx('paper', x + rr(-s, s), y + rr(-s, s)*.7, z + i*.0006, .15, .21, .0015, tuple(q*rr(.6, 1.) for q in C['cream']), rr(0, 6.3))
def bottle(x, y, z, c=None, s=1.):
    c = c or R.choice([(.01, .05, .02), (.08, .03, .006), (.02, .03, .05), (.09, .06, .03)]); k = '%s' % (c,); MAT.setdefault(k, glassy(k, c, .02)); r = rr(.028, .04)*s; h = rr(.2, .3)*s; turned(k, x, y, z, [(1e-4, 0), (r, 0), (r, h*.6), (r*.35, h*.76), (r*.35, h), (1e-4, h)], 14)
def leaves(x, y, z, n, s, c=(.03, .085, .03), droop=.6):
    v, f, col = [], [], []
    for i in range(n):
        a = rr(0, 6.3); up = rr(.1, .9); L = s*rr(.6, 1.1); w = L*rr(.1, .17); k = len(v); ca, sa = math.cos(a), math.sin(a)
        for j in range(6): t = j/5; r = L*t*(1 - up*.45); hh = z + L*up*t - droop*L*t*t*(1.1 - up*.5); ww = w*math.sin(min(math.pi, t*2.9 + .16)); v += [P(x + ca*r - sa*ww, y + sa*r*.95 + ca*ww, hh + .01), P(x + ca*r, y + sa*r*.95, hh - .008), P(x + ca*r + sa*ww, y + sa*r*.95 - ca*ww, hh + .01)]
        q = tuple(b*rr(.5, 1.5) for b in c)
        for j in range(5):
            for t in (0, 1): f.append((k + j*3 + t, k + j*3 + t + 1, k + j*3 + t + 4, k + j*3 + t + 3)); col.append(q)
    o = mesh('leaf', v, f, MAT['leaf']); a = o.data.color_attributes.new('paint', 'FLOAT_COLOR', 'CORNER')
    for p, c in zip(o.data.polygons, col):
        for i in p.loop_indices: a.data[i].color = (*c, 1)
def cushion(kind, x, y, z, w, d, h, c, puff=.25, rz=0.):
    n = 14; u = np.linspace(-1, 1, n); rows = []; g = np.array([[(a*w/2*(1 - .03*b*b), b*d/2*(1 - .03*a*a), h*((1 - a**6)*(1 - b**6))**puff*(1 - .1*math.sin(3*a + 2)*math.cos(4*b))) for a in u] for b in u]); ca, sa = math.cos(rz), math.sin(rz); X = g[..., 0]*ca - g[..., 1]*sa; Yy = g[..., 0]*sa + g[..., 1]*ca; o = grid('cushion', np.stack([x + w/2 + X, -(y + d/2 + Yy), z + g[..., 2]], -1), MAT[kind], sub=1); a = o.data.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT')
    for q in a.data: q.color = (*c, 1)
    return o
def bulge(x, y, z, r): return z

# ---------------------------------------------------------------- furniture: x, y, w, h as in hollowmap.js
def shelf(x, y, w, d):
    for i in range(int(w) + 1): bx('dark', x + min(i, w - .06) - (0 if i == 0 else 0), y, 0, .06, d, 1.42)
    bx('dark', x, y, 0, w, .06, 1.42); bx('trim', x - .03, y - .02, 1.42, w + .06, d + .05, .07); bx('trim', x - .02, y, 0, w + .04, d + .02, .09); bx('trim', x, y + d - .02, 1.34, w, .04, .08)
    for z in (.09, .43, .76, 1.08): bx('dark', x, y, z - .025, w, d - .04, .03); [books(x + i + .08, y + d - .36, .86, z + .005, .26) for i in range(int(w)) if rr(0, 1) < .93]
    for i in range(int(w)):
        if rr(0, 1) < .7: z = 1.49; [bx('books', x + i + .2 + rr(-.03, .03), y + .3 + rr(-.03, .03), z + j*.045, .34, .24, .04, R.choice([C['red'], C['blue'], C['brown'], C['black']]), rr(-.3, .3)) for j in range(R.randint(1, 5))]
        elif rr(0, 1) < .5: candles(x + i + .5, y + .55, 1.49, 3, .12, .9, 5)
def desk(x, y, w, d):
    bx('dark', x + .05, y + .05, 0, .7, d - .1, .7); bx('dark', x + w - .75, y + .05, 0, .7, d - .1, .7); bx('wood', x, y, .7, w, d, .055); bx('soft', x + .3, y + .2, .756, w - .6, d - .4, .004, C['green'])
    for s in (.1, w - .7): [bx('trim', x + s, y + d - .06, z, .6, .03, .18) or orb('brass', x + s + .3, y + d - .01, z + .09, .02) for z in (.06, .27, .48)]
    bx('paper', x + 1.05, y + .5, .76, .36, .5, .02, C['cream'], .1); bx('paper', x + 1.42, y + .52, .76, .36, .5, .02, C['cream'], .1); papers(x + 1.5, y + .7, 6, .5, .77); candles(x + .55, y + .6, .76, 5, .2, 1.2, 14); candles(x + w - .5, y + .4, .76, 3, .15, 1., 0); bottle(x + 2.1, y + .35, .76, (.01, .01, .02), .5)
def globe(x, y, w, d):
    turned('brass', x + .5, y + .5, 0, [(1e-4, 0), (.26, 0), (.24, .03), (.05, .07), (.035, .4), (1e-4, .42)]); n = N('globe'); a = n.noise(n.co('Object'), 5, 9, .6); n.set(Base_Color=n.ramp(a, (.45, (.02, .05, .055)), (.5, (.2, .14, .07)), (.6, (.3, .2, .1))), Roughness=.3, Coat_Weight=.5); orb(n.m, x + .5, y + .5, .68, .29); pipe('brass', [(x + .5 + .33*math.cos(a), y + .5, .68 + .33*math.sin(a)) for a in np.linspace(-1.9, 1.9, 22)], .013)
def plant(x, y, w, d): turned('copper', x + w/2, y + d/2, 0, [(1e-4, 0), (.24, 0), (.32, .12), (.34, .36), (.38, .42), (.36, .44), (.3, .38), (1e-4, .37)]); turned('earth', x + w/2, y + d/2, .36, [(1e-4, .03), (.31, .0)]); leaves(x + w/2, y + d/2, .42, 46, .78, (.035, .06, .02))
def bed(x, y, w, d):
    bx('dark', x, y + .1, .08, w, d - .1, .28); bx('wood', x, y, 0, w, .12, 1.25); bx('trim', x + .25, y + .1, .4, w - .5, .06, .7); bx('trim', x - .03, y - .03, 1.25, w + .06, .17, .07); bx('wood', x, y + d - .12, 0, w, .12, .62)
    for a in (x + .02, x + w - .14):
        for b in (y, y + d - .12): turned('brass', a + .06, b + .06, 1.3 if b == y else .62, [(1e-4, 0), (.05, 0), (.03, .03), (.055, .08), (.04, .13), (1e-4, .15)])
    cushion('cloth', x + .06, y + .14, .34, w - .12, d - .3, .3, C['white'], .12); cushion('cloth', x + .02, y + 1.35, .37, w - .02, d - 1.55, .36, C['wine'], .16, .03); cushion('cloth', x + .2, y + 1.1, .42, w - .3, .55, .3, C['white'], .3, -.05)
    for a, q in ((.2, .1), (w - 1.35, -.14)): cushion('cloth', x + a, y + .25, .58, 1.1, .62, .24, (.5, .46, .4), .4, q)
def night(x, y, w, d): bx('wood', x + .08, y + .08, .08, w - .16, d - .2, .5); bx('trim', x + .04, y + .04, .58, w - .08, d - .12, .04); bx('trim', x + .14, y + d - .13, .3, w - .28, .03, .2); orb('brass', x + .5, y + d - .09, .4, .022); turned('brass', x + .5, y + .45, .62, [(1e-4, 0), (.09, 0), (.08, .02), (.025, .05), (.02, .26)]); turned('shade', x + .5, y + .45, .84, [(.19, 0), (.1, .22)]); lamp(x + .5, y + .5, 1.25, 26, WARM, .1); lamp(x + .5, y + 1.1, .8, 8, WARM, .1)
def wardrobe(x, y, w, d):
    bx('wood', x + .02, y + .05, .06, w - .04, d - .15, 1.5); bx('trim', x - .03, y, 1.56, w + .06, d - .05, .1); bx('trim', x, y + .03, 0, w, d - .1, .08)
    for i in (0, 1): bx('dark', x + .1 + i*(w/2 - .04), y + d - .12, .14, w/2 - .16, .03, 1.34); bx('trim', x + .2 + i*(w/2 - .04), y + d - .1, .24, w/2 - .36, .025, .5); bx('trim', x + .2 + i*(w/2 - .04), y + d - .1, .84, w/2 - .36, .025, .54); orb('brass', x + w/2 + (.06 if i else -.06), y + d - .05, .8, .025)
    for i in range(3): bx('dark', x + .3 + i*.05, y + .15, 1.66 + i*.17, 1.1 - i*.2, .55, .16, (1.5, 1.2, 1.), rr(-.08, .08))
def musicbox(x, y, w, d): bx('dark', x + .05, y + .1, 0, w - .1, d - .25, .6); bx('trim', x, y + .05, .6, w, d - .15, .05); bx('wood', x + .4, y + .25, .65, .8, .5, .2); bx('brass', x + .42, y + .27, .85, .76, .46, .015); bx('wood', x + .4, y + .2, .85, .8, .05, .45); bx('silver', x + .46, y + .245, .9, .68, .02, .34); turned('wax', x + .8, y + .5, .87, [(1e-4, 0), (.05, 0), (.012, .02), (.02, .08), (.05, .1), (.02, .16), (.028, .2), (1e-4, .24)], 14); candles(x + .22, y + .45, .65, 2, .06, .9, 0); candles(x + w - .2, y + .5, .65, 3, .08, .9, 10)
def chair(x, y, w, d): c = C['green']; bx('dark', x + .08, y + .08, 0, w - .16, d - .16, .2); cushion('soft', x + .12, y + .2, .2, w - .24, d - .2, .28, c); bx('soft', x + .05, y, .12, w - .1, .22, .85, c); [bx('soft', a, y + .04, .12, .2, d - .08, .5, c) for a in (x, x + w - .2)]
def bottles(x, y, w, d):
    bx('dark', x, y, 0, w, d - .1, .72); bx('stone', x - .02, y, .72, w + .04, d - .06, .05); bx('dark', x, y, .77, w, .12, .68); bx('trim', x - .03, y, 1.45, w + .06, .5, .06); bx('silver', x + .1, y + .13, .82, w - .2, .02, .58)
    for z in (.77, 1.0, 1.23):
        if z > .8: bx('dark', x + .05, y + .12, z - .02, w - .1, .3, .02)
        q = x + .15
        while q < x + w - .1: (bottle(q, y + .28, z, s=.72) if rr(0, 1) < .85 else 0); q += rr(.08, .13)
    for i in range(int(w)): bx('trim', x + .08 + i*(w/int(w)), y + d - .13, .08, w/int(w) - .16, .03, .56)
    lamp(x + 1.2, y + 1.05, 1.15, 14, (1, .4, .14)); lamp(x + 3.5, y + 1.05, 1.15, 14, (1, .3, .12))
def counter(x, y, w, d):
    bx('dark', x, y + .1, 0, w, d - .3, .8); bx('wood', x - .06, y, .8, w + .12, d - .05, .06); pipe('brass', [(x, y + d - .08, .16), (x + w, y + d - .08, .16)], .022)
    for i in range(int(w)): bx('trim', x + .08 + i, y + d - .21, .1, .84, .04, .6); bx('dark', x + .2 + i, y + d - .18, .2, .6, .03, .4)
    for i in range(5): u = x + .7 + i*1.15 + rr(-.06, .06); v = y + d + .3; turned('brass', u, v, 0, [(1e-4, 0), (.17, 0), (.16, .02), (.03, .04), (.03, .5)], 20); turned(sets('stool', C['wine']), u, v, .48, [(1e-4, 0), (.18, 0), (.2, .04), (.19, .09), (.1, .11), (1e-4, .11)], 24)
    for i in range(7): q = x + rr(.2, w - .2); (bottle(q, y + rr(.2, .6), .86) if i % 2 else turned(MAT.setdefault('tumbler', glassy('tumbler', (.12, .06, .02), .1)), q, y + rr(.2, .6), .86, [(1e-4, 0), (.035, 0), (.04, .09)], 14))
    candles(x + w - .4, y + .4, .86, 4, .16, 1., 13); candles(x + 1.5, y + .4, .86, 3, .12, 1., 11)
def sets(k, c, rough=.6): return MAT.setdefault(k, painted_flat(k, c, rough))
def painted_flat(k, c, rough): n = N(k); a = n.noise(n.co('World'), 4, 8, .65); return n.set(Base_Color=n.mix(n.ramp(a, (.35, .6), (.65, 0.)), c, tuple(q*.2 for q in c)), Roughness=rough, Sheen_Weight=.3).bump(a, .2, .01).m
def radio(x, y, w, d): bx('dark', x, y + .1, 0, w, d - .2, .5); bx('wood', x + .15, y + .25, .5, w - .3, .5, .62); bx('trim', x + .12, y + .22, 1.12, w - .24, .56, .05); bx('cloth', x + .25, y + .73, .84, w - .5, .03, .24, (.2, .13, .06)); bx('dial', x + .3, y + .74, .62, w - .6, .025, .13); [turned('brass', x + a, y + .74, .56 + .05, [(1e-4, .03), (.035, .03), (.035, 0)], 14, rot=(math.pi/2, 0, 0)) for a in (.22, w - .22)]; lamp(x + w/2, y + 1.2, .8, 9, (1, .5, .16)); pipe('steel', [(x + w - .3, y + .4, 1.15), (x + w + .1, y + .2, 1.7)], .006)
def table(x, y, w, d):
    c = w/2; turned('dark', x + c, y + c, 0, [(1e-4, 0), (.4, 0), (.38, .04), (.07, .09), (.05, .5), (.12, .58)], 28); turned('wood', x + c, y + c, .58, [(1e-4, 0), (c*.95, 0), (c*.98, .02), (c*.95, .05), (1e-4, .05)], 48); candles(x + c, y + c, .63, 3, .13, 1.1, 14); bottle(x + c + .3, y + c - .1, .63)
    for i in range(5): bx('paper', x + c - .35 + rr(-.1, .1), y + c + .15 + rr(-.1, .1), .632 + i*.002, .09, .13, .002, C['white'] if i % 2 else C['red'], rr(0, 3))
    for a in (.2, 3.4): u, v = x + c + math.cos(a)*c*1.02, y + c + math.sin(a)*c*1.0; turned('dark', u, v, 0, [(.13, 0), (.15, .4)], 4); turned(sets('stool', C['wine']), u, v, .38, [(1e-4, 0), (.2, 0), (.21, .05), (1e-4, .08)], 24)
def stove(x, y, w, d):
    bx('iron', x, y, .1, w, d - .1, .75, C['black']); bx('iron', x - .03, y, .85, w + .06, d - .04, .05, (.02, .02, .022)); bx('iron', x, y, .9, w, .08, .4, C['black']); [bx('iron', x + .12 + i*.95, y + d - .12, .2, .8, .04, .5, (.025, .025, .028)) or pipe('brass', [(x + .22 + i*.95, y + d - .04, .64), (x + .82 + i*.95, y + d - .04, .64)], .014) for i in range(3)]
    for i in range(4): turned('iron', x + .45 + i*.7, y + .5, .9, [(.2, 0), (.21, .015), (.14, .015), (.13, .003)], 24)
    turned('copper', x + .5, y + .5, .92, [(1e-4, 0), (.2, 0), (.22, .05), (.22, .26), (.23, .27), (.2, .27), (.2, .1), (1e-4, .09)]); turned('copper', x + 1.85, y + .48, .92, [(1e-4, 0), (.15, 0), (.17, .08), (.1, .2), (.05, .22), (1e-4, .25)]); turned('ember', x + 1.15, y + .5, .905, [(.1, 0), (.17, .006), (.1, .012)]); bx('ember', x + 1.2, y + d - .085, .28, .6, .02, .12); lamp(x + 1.5, y + 1.3, .6, 12, (1, .3, .08))
def sink(x, y, w, d): bx('enamel', x, y, .1, w, d - .1, .7, C['cream']); bx('stone', x - .02, y, .8, w + .04, d - .06, .05); bx('steel', x + .3, y + .25, .82, w - .8, .5, .034, (.05, .05, .055)); pipe('steel', [(x + .9, y + .15, .85), (x + .9, y + .15, 1.12), (x + .9, y + .3, 1.18), (x + .9, y + .4, 1.08)], .02); [turned('enamel', x + w - .25, y + .5, .85 + i*.02, [(1e-4, 0), (.08, 0), (.14, .02)], 24) for i in range(5)]
def oven(x, y, w, d): bx('enamel', x, y, .08, w, d - .1, 1.1, (.09, .12, .11)); bx('iron', x + .2, y + d - .12, .2, w - .4, .04, .45, C['black']); bx('dial', x + .35, y + d - .09, .3, w - .7, .02, .22); pipe('steel', [(x + .3, y + d - .03, .7), (x + w - .3, y + d - .03, .7)], .016); turned('stone', x + w/2, y + d - .1, .92, [(1e-4, .03), (.13, .03), (.14, 0)], 28, rot=(math.pi/2, 0, 0)); bx('black', x + w/2 - .006, y + d - .05, .92, .012, .01, .1); bx('black', x + w/2, y + d - .05, .915, .07, .01, .012); lamp(x + w/2, y + d + .3, .5, 7, (1, .4, .12))
def fridge(x, y, w, d): bx('enamel', x + .02, y + .05, .06, w - .04, d - .15, 1.6, (.34, .33, .28)); bx('black', x + w/2 - .008, y + d - .11, .1, .016, .02, 1.5); [bx('steel', x + w/2 + a, y + d - .07, .7, .04, .05, .42) for a in (-.12, .08)]
def island(x, y, w, d):
    bx('enamel', x + .08, y + .08, 0, w - .16, d - .16, .76, (.05, .075, .07)); bx('wood', x, y, .76, w, d, .08, (1.8, 1.6, 1.4)); [bx('trim', x + .2 + i*1.2, y + d - .1, .12, 1., .03, .52, (.5, .8, .8)) for i in range(4)]
    bx('wood', x + .5, y + .6, .84, 1., .65, .04, (2.4, 2.2, 2.)); bx('steel', x + .75, y + .85, .885, .5, .06, .006, rz=.5); bx('dark', x + 1.15, y + 1.1, .882, .18, .05, .03, rz=.5); turned('iron', x + 2.3, y + .9, .84, [(1e-4, 0), (.26, 0), (.3, .06), (.31, .07), (.27, .06), (1e-4, .03)]); bx('cloth', x + 3.2, y + .5, .84, .8, .6, .012, C['white'], .3)
    for i in range(7): orb(sets('apple', (.16, .02, .015), .3), x + 4.1 + rr(-.18, .18), y + 1.1 + rr(-.18, .18), .9, .05)
    candles(x + 3.1, y + 1.3, .84, 4, .16, 1.1, 16); [bottle(x + rr(1.7, 4.8), y + rr(.2, .5), .84) for _ in range(4)]
def crate(x, y, w, d):
    for a, b, z, s, r in ((.08, .75, 0, 1.05, .05), (.95, .1, 0, .95, -.08), (.2, .85, .82, .7, .3)):
        bx('wood', x + a, y + b, z, s, s, s*.76, (.8, .75, .7), r)
        for t in (0, .5, 1): bx('wood', x + a + s*.45 - .5*s*.94 + 0, y + b + s - .015, z + t*(s*.76 - .1), s, .035, .1, (1.4, 1.3, 1.2), r)
def pillar(x, y, w, d): bx('stone', x + .02, y + .02, 0, .96, .96, .16); turned('stone', x + .5, y + .5, .16, [(.44, 0), (.45, .05), (.38, .08), (.36, .12), (.33, .2), (.32, 1.3), (.36, 1.42), (.44, 1.5)], 40); bx('stone', x + .04, y + .04, 1.66, .92, .92, .12); turned('brass', x + .5, y + .5, .3, [(.36, 0), (.375, .02), (.36, .04)], 40); lamp(x + .5, y + 1.25, .9, 5)
def piano(x, y, w, d):
    o = [(0, 0), (w, 0), (w, .85)] + [(w - (w - 1.35)*t, .85 + (d - .85)*(t**2.2*.95)) for t in np.linspace(.1, .95, 12)] + [(1.3, d), (0, d)]; n = len(o)
    for z0, z1, mat, k in ((.62, .92, 'lacquer', 1.), (.93, .95, 'lacquer', 1.01)): v = [P(x + a, y + b, z0) for a, b in o] + [P(x + a, y + b, z1) for a, b in o]; q = mesh('piano', v, [tuple(range(n))] + [tuple(range(2*n - 1, n - 1, -1))] + [(i, n + i, n + (i+1) % n, (i+1) % n) for i in range(n)], MAT[mat], smooth=False); b = q.modifiers.new('b', 'BEVEL'); b.width = .02; b.segments = 3; b.limit_method = 'ANGLE'
    bx('paper', x + .08, y + d - .34, .86, 1.16, .3, .08, C['white']); [bx('black', x + .1 + i*.0335*1.0, y + d - .345, .935, .014, .19, .02) for i in range(34) if i % 7 not in (2, 6)]; [bx('black', x + .08 + i*.0336, y + d - .33, .9405, .0022, .3, .0012) for i in range(35)]
    for a, b in ((.15, .2), (w - .25, .25), (.18, d - .4)): turned('lacquer', x + a, y + b, 0, [(.04, 0), (.05, .05), (.06, .6)], 12)
    bx('lacquer', x + .2, y + d + .22, .36, .85, .38, .06); cushion('soft', x + .2, y + d + .22, .42, .85, .38, .06, C['wine']); [turned('lacquer', x + a, y + d + b, 0, [(.02, 0), (.03, .36)], 8) for a in (.26, .98) for b in (.28, .54)]; candles(x + 1.9, y + .4, .96, 5, .2, 1.1, 18); bx('paper', x + .5, y + d - .5, .96, .4, .28, .004, C['cream'])
def candlering(x, y, w, d): # the chandelier that came down
    cx, cy = x + w/2, y + d/2
    for r, z in ((.62, .26), (.36, .46)): pipe('brass', [(cx + r*math.cos(a), cy + r*.86*math.sin(a), z + .06*math.sin(a)) for a in np.linspace(0, 6.3, 40)], .022)
    turned('brass', cx, cy, 0, [(1e-4, 0), (.16, .02), (.2, .1), (.08, .2), (.05, .5), (.09, .56), (.03, .7), (1e-4, .72)])
    for i in range(9): a = i/9*6.283; u, v = cx + .62*math.cos(a), cy + .53*math.sin(a); pipe('brass', [(cx, cy, .3), (cx + .3*math.cos(a), cy + .26*math.sin(a), .16), (u, v, .27)], .012); candle(u, v, .29, 1.15, i % 4 != 1)
    for i in range(60): a, q = rr(0, 6.3), rr(.5, 1.5); orb(MAT.setdefault('crystal', N('crystal').set(Base_Color=(.8, .9, 1.), Roughness=.02, Metallic=.6).m), cx + q*math.cos(a), cy + q*.8*math.sin(a), .015, rr(.01, .028))
    lamp(cx, cy, .75, 60, WARM, .2)
def bell(x, y, w, d):
    cx, cy = x + w/2, y + d/2; bx('dark', x + .05, y + .08, 0, w - .1, d - .16, .66); bx('trim', x, y + .02, 0, w, d - .04, .08); bx('stone', x - .04, y, .66, w + .08, d, .06); [bx('trim', x + .15 + i*.7, y + d - .09, .15, .6, .03, .44) for i in range(4)]; turned('dark', cx, cy, .72, [(1e-4, 0), (.52, 0), (.52, .05), (.46, .08), (1e-4, .08)], 40); turned('brass', cx, cy, .8, [(.42, 0), (.41, .03), (.36, .08), (.31, .22), (.19, .34), (.05, .37), (.05, .42), (1e-4, .45)], 48)
    bx('paper', x + .3, y + .55, .72, .4, .55, .03, C['cream'], .06); bx('paper', x + .7, y + .57, .72, .4, .55, .03, C['cream'], .06); candles(x + w - .5, y + .75, .72, 5, .2, 1.1, 0); lamp(cx + .8, cy + .6, 1.5, 55, WARM, .3); lamp(cx - .8, cy - .2, 1.4, 22, WARM, .3)
def keyboard(x, y, w, d):
    bx('dark', x, y, 0, w, d - .05, .5); bx('trim', x - .02, y, .5, w + .04, d - .02, .05); bx('wood', x, y, .55, w, .1, .82); bx('trim', x - .03, y, 1.37, w + .06, .16, .06)
    for j in range(3):
        for i in range(10): u, v = x + .12 + i*.28, .64 + j*.24; bx('dark', u, y + .09, v, .24, .04, .2, (.4, .4, .4)); (pipe('brass', [(u + .12, y + .16, v + .16), (u + .12, y + .16, v + .05)], .008, 6) if rr(0, 1) < .6 else 0)
    bx('paper', x + .4, y + .2, .55, .5, .3, .06, C['wine'], .1); lamp(x + 2.5, y + 1., 1.1, 12); turned('brass', x + 2.6, y + .32, .55, [(1e-4, 0), (.08, 0), (.02, .03), (.02, .2)]); turned('shade', x + 2.6, y + .32, .72, [(.14, 0), (.08, .14)])
def bigclock(x, y, w, d): bx('dark', x + .15, y + .1, 0, w - .3, d - .3, 1.55); bx('trim', x + .08, y + .05, 1.55, w - .16, d - .2, .2); bx('trim', x + .1, y + .06, 0, w - .2, d - .22, .16); turned('bulb' if False else 'stone', x + w/2, y + d - .19, 1.26, [(1e-4, .03), (.27, .03), (.29, 0)], 40, rot=(math.pi/2, 0, 0)); turned('brass', x + w/2, y + d - .18, 1.26, [(.28, .04), (.31, .02), (.31, 0)], 40, rot=(math.pi/2, 0, 0)); bx('black', x + w/2 - .008, y + d - .14, 1.26, .016, .01, .22); bx('black', x + w/2, y + d - .14, 1.255, .14, .01, .016); bx('black', x + w/2 - .22, y + d - .205, .25, .44, .02, .7); turned('brass', x + w/2 + .05, y + d - .17, .42, [(1e-4, .02), (.09, .02), (.09, 0)], 24, rot=(math.pi/2, 0, 0)); bx('brass', x + w/2 + .042, y + d - .185, .5, .014, .01, .45); lamp(x + w/2, y + 1.6, 1.2, 9)
def sofa(x, y, w, d):
    c = C['wine']; bx('dark', x + .06, y + .06, 0, w - .12, d - .12, .16); left = x < 28; b = x if left else x + w - .26; bx('soft', b, y, .1, .26, d, .8, c); [bx('soft', x + .04, a, .1, w - .08, .24, .52, c) for a in (y, y + d - .24)]; [cushion('soft', x + (.24 if left else .02), y + .24 + i*(d - .48)/2, .16, w - .26, (d - .48)/2, .32, c) for i in (0, 1)]; cushion('soft', x + .4, y + .35, .42, .42, .42, .16, (.16, .11, .05), .4, .5)
def furnace(x, y, w, d):
    bx('rust', x, y, 0, w, d - .35, 1.6); bx('iron', x - .05, y, 1.6, w + .1, d - .3, .08, (.05, .045, .04)); bx('iron', x + .7, y + d - .38, .12, 2.2, .12, .95, (.04, .036, .034)); bx('ember', x + 1.05, y + d - .27, .3, 1.5, .03, .55); [bx('iron', x + 1.1 + i*.2, y + d - .25, .28, .05, .05, .6, (.03, .03, .03)) for i in range(8)]
    for i in range(12): [orb('iron2', x + .12 + i*(w - .24)/11, y + d - .34, z, .028) for z in (.06, 1.5)]
    for a in (.6, w - .6): turned('rust', x + a, y + .7, 1.6, [(.36, 0), (.38, .04), (.32, .08), (.32, .9)], 28)
    pipe('copper', [(x + .3, y + d - .28, 1.5), (x + .3, y + d - .24, .9), (x - .3, y + d - .24, .9), (x - .3, y + .1, .9)], .06, 14); lamp(x + w/2, y + d + .35, .6, 85, (1, .24, .05), .35); lamp(x + w/2, y + d + 1.8, .8, 14, (1, .3, .08), .4)
def gauge(x, y, w, d):
    bx('iron', x, y, .1, w, d*.55, 1., (.1, .11, .11)); pipe('copper', [(x + .1, y + d*.62, 0), (x + .1, y + d*.62, .5), (x + w - .1, y + d*.62, .5), (x + w - .1, y + d*.62, 0)], .045, 12)
    for a in (.5, 1.5): turned('stone', x + a, y + d*.56, .84, [(1e-4, .03), (.24, .03), (.25, 0)], 36, rot=(math.pi/2, 0, 0)); turned('brass', x + a, y + d*.56, .84, [(.24, .06), (.28, .04), (.28, 0)], 36, rot=(math.pi/2, 0, 0)); bx('redlamp' if a > 1 else 'black', x + a - .006, y + d*.56 + .045, .84, .014, .008, .18)
    lamp(x + 1, y + 1.3, 1., 9, WARM)
def tank(x, y, w, d):
    o = lathe('rust', [(1e-4, 0), (.4, .02), (.7, .14), (.84, .4), (.84, d - .4), (.7, d - .14), (.4, d - .02), (1e-4, d)], MAT['rust'], 48); o.rotation_euler = (math.pi/2, 0, 0); o.location = P(x + w/2, y, .9); [setattr(q, 'location', P(x + w/2, y + b, .9)) or setattr(q, 'rotation_euler', (math.pi/2, 0, 0)) for b in (.55, d - .6) for q in [lathe('iron2', [(.84, 0), (.88, .01), (.88, .09), (.84, .1)], MAT['iron2'], 48)]]; [bx('iron', x + .3, y + b, 0, w - .6, .2, .35, (.05, .05, .05)) for b in (.5, d - .7)]; pipe('copper', [(x + w/2, y + d/2, 1.7), (x + w/2, y + d/2, 1.95), (x - .1, y + d/2, 1.95), (x - .1, y + d/2, 0)], .05, 12); turned('stone', x + w/2 - .3, y + d/2 + .5, 1.72, [(1e-4, .02), (.14, .02), (.15, 0)], 24)
def coal(x, y, w, d):
    v, f = [], []; ico = [(math.cos(a)*math.cos(b), math.sin(a)*math.cos(b), math.sin(b)) for b in (-1.2, -.3, .5, 1.3) for a in np.linspace(0, 6.283, 6)[:-1]]
    for i in range(420):
        a, q = rr(0, 6.3), 1.28*math.sqrt(rr(0, 1)); s = rr(.05, .15); hh = max(0, 1 - (q/1.3)**1.4)*.75*rr(.7, 1.05); k = len(v); t = rr(0, 6); v += [P(x + w/2 + math.cos(a)*q + s*(p[0]*math.cos(t) - p[1]*math.sin(t))*rr(.7, 1.2), y + d/2 + math.sin(a)*q + s*p[1]*rr(.7, 1.2), max(0, hh + s*p[2]*.8)) for p in ico]
        for r in range(3): f += [(k + r*5 + j, k + r*5 + (j+1) % 5, k + r*5 + 5 + (j+1) % 5, k + r*5 + 5 + j) for j in range(5)]
        f.append(tuple(k + 15 + j for j in range(5)))
    mesh('coal', v, f, MAT['coal'], smooth=False); pipe('dark', [(x + w + .1, y + .5, 0), (x + w - .5, y + .8, 1.05)], .02); bx('iron', x + w - .1, y + .3, .01, .28, .34, .03, (.08, .08, .08), .4)
def valve(x, y, w, d):
    pipe('copper', [(x + w/2, y + .15, 0), (x + w/2, y + .15, 1.25)], .08, 16); pipe('copper', [(x, y + .15, .3), (x + w, y + .15, .3)], .055, 14); pipe('iron2', [(x + w/2, y + .15, .8), (x + w/2, y + .5, .8)], .03); m = MAT.setdefault('wheel', painted_flat('wheel', (.34, .012, .01), .35)); cy = y + .52
    pipe('wheel', [(x + w/2 + .3*math.cos(a), cy, .8 + .3*math.sin(a)) for a in np.linspace(0, 6.4, 34)], .035, 10); [pipe('wheel', [(x + w/2 - .3*math.cos(a), cy, .8 - .3*math.sin(a)), (x + w/2 + .3*math.cos(a), cy, .8 + .3*math.sin(a))], .02, 8) for a in (.4, 1.45, 2.5)]; lamp(x + w/2, y + 1.2, 1.1, 8, (1, .35, .2))
def water(x, y, w, d):
    bx('stone', x - .02, y - .02, 0, w + .04, .32, .1); bx('stone', x - .02, y + d - .3, 0, w + .04, .32, .1); bx('stone', x - .02, y, 0, .32, d, .1); bx('stone', x + w - .3, y, 0, .32, d, .1)
    n = N('water'); a = n.noise(n.co('World'), 2.2, 5, .5, .6); dd = n.noise(n.co('World'), .5, 4); n.set(Base_Color=n.ramp(dd, (.35, (.002, .012, .014)), (.65, (.004, .04, .042))), Roughness=.03, Specular_IOR_Level=.9, Emission_Color=(.05, .5, .5), Emission_Strength=.05); n.bump(a, .22, .06); mesh('pool', [P(x + .3, y + .3, .05), P(x + w - .3, y + .3, .05), P(x + w - .3, y + d - .3, .05), P(x + .3, y + d - .3, .05)], [(3, 2, 1, 0)], n.m)
    for a in (.7, 1.2): pipe('steel', [(x + a, y - .15, 0), (x + a, y - .15, .5), (x + a, y + .1, .62), (x + a, y + .38, .5), (x + a, y + .42, .05)], .022)
    for i in range(14): a, b = x + rr(.7, w - .7), y + rr(.7, d - .7); turned('leaf0', a, b, .056, [(1e-4, 0), (rr(.05, .13), .002)], 9)
    cushion('cloth', x + 3.4, y + 3.2, .045, 1., .5, .05, (.35, .33, .3), .5, .7)
    light('AREA', P(x + w/2, y + d/2, 3.2), 26, (.3, .8, .85), 3., rot=(0, 0, 0)).visible_glossy = False; lamp(x + 1.2, y + d - 1., .5, 14, (.2, .9, .85)); lamp(x + w - 1.2, y + 1.2, .5, 14, (.2, .9, .85))
def lounger(x, y, w, d): bx('wood', x + .05, y + .1, .22, w - .1, d - .1, .06, (1.6, 1.5, 1.4)); [bx('wood', x + a, y + b, 0, .07, .07, .24) for a in (.08, w - .15) for b in (.2, d - .2)]; cushion('cloth', x + .1, y + .8, .27, w - .2, d - .95, .12, (.35, .3, .22)); cushion('cloth', x + .1, y + .1, .35, w - .2, .75, .3, (.35, .3, .22), .3)
def pump(x, y, w, d): bx('iron', x, y, 0, w, d, .16, (.06, .07, .075)); turned('rust', x + w/2, y + d/2, .16, [(.42, 0), (.44, .08), (.44, .75), (.36, .92), (.14, .98), (.12, 1.1), (1e-4, 1.1)], 36); pipe('iron2', [(x + .2, y + d - .2, .16), (x + .2, y + d - .2, .7), (x + w/2, y + d - .15, .7)], .05, 12); turned('stone', x + w/2, y + d - .25, .75, [(1e-4, .04), (.15, .04), (.16, 0)], 28, rot=(math.pi/2, 0, 0)); bx('black', x + w/2 - .005, y + d - .2, .75, .01, .01, .11); lamp(x + w/2, y + d + .5, .9, 9, (.6, 1, .9))
def panes(x, y, w, z=.3, h=.85, n=None, e=60):
    n = n or max(1, round(w/.75)); bx('trim', x - .08, y - .02, z - .08, w + .16, .1, .08); bx('trim', x - .08, y - .02, z + h, w + .16, .1, .08); bx('moon', x, y + .005, z, w, .02, h)
    for i in range(n + 1): bx('trim', x + i*w/n - .03, y, z, .06, .06, h)
    bx('trim', x, y, z + h*.5, w, .05, .04); light('AREA', P(x + w/2, y + .25, 1.15), e, (.4, .62, 1), .8, look=P(x + w/2 + .8, y + 3.2, 0)).data.size = max(.5, w*.7)
def window(x, y, w, d): panes(x, y, w)
def planter(x, y, w, d):
    bx('wood', x, y, 0, w, d, .46, (.6, .6, .55)); bx('earth', x + .08, y + .08, .4, w - .16, d - .16, .08); q = x + .35
    while q < x + w - .2:
        leaves(q, y + d/2 + rr(-.15, .15), .46, 15, rr(.45, .75), R.choice([(.03, .08, .03), (.05, .07, .02), (.07, .05, .025)]))
        if rr(0, 1) < .6: orb(sets('bloom', (.2, .008, .015), .7), q + rr(-.2, .2), y + d/2 + rr(-.2, .2), rr(.7, .95), rr(.04, .07), (1, 1, .7))
        q += rr(.4, .6)
def tree(x, y, w, d):
    c = w/2; turned('stone', x + c, y + c, 0, [(1e-4, 0), (.36, 0), (.45, .4), (.48, .46), (.4, .46), (1e-4, .42)]); 
    for i in range(7): a = rr(0, 6.3); p = [(x + c, y + c, .4)]; r = 0; [p.append((p[-1][0] + math.cos(a + j*.4)*.09*j, p[-1][1] + math.sin(a + j*.4)*.07*j, p[-1][2] + .24 - j*.02)) for j in range(1, 6)]; pipe('dark', p, .03, 7); leaves(*p[-1][:2], p[-1][2], 9, .34, (.05, .05, .02)); leaves(*p[-3][:2], p[-3][2], 5, .3, (.05, .05, .02))
def palm(x, y, w, d): turned('copper', x + w/2, y + d/2, 0, [(1e-4, 0), (.34, 0), (.44, .4), (.46, .44), (.4, .44), (1e-4, .4)]); leaves(x + w/2, y + d/2, .5, 44, 1.1, (.03, .075, .035), .7)
def panel(x, y, w, d):
    bx('iron', x, y, .08, w, d*.6, 1.4, (.09, .1, .1)); bx('iron', x + .12, y + d*.6 - .02, .2, w - .24, .03, 1.16, (.02, .022, .024)); cs = [(.4, .02, .015), (.35, .22, .02), (.03, .1, .25), (.05, .05, .05), (.3, .3, .28)]
    for i in range(9): m = MAT.setdefault(f'wire{i % 5}', plain(f'wire{i % 5}', cs[i % 5], .4)); a = x + .35 + i*.24; b = x + rr(.4, w - .4); pipe(f'wire{i % 5}', [(a, y + d*.62, 1.3), (a + rr(-.1, .1), y + d*.8, 1.0), (b, y + d*.85, .7), (b, y + d*.62, .3)], .013, 7)
    [bx('redlamp' if i % 3 else 'green', x + .25 + i*.35, y + d*.6 + .01, 1.26, .05, .02, .05) for i in range(7)]; lamp(x + w/2, y + 1.3, 1., 9, (.7, .85, 1))
def switches(x, y, w, d): bx('iron', x, y, .08, w, d*.6, 1.3, (.16, .11, .02)); bx('iron', x + .1, y + d*.6 - .02, .18, w - .2, .03, 1.1, (.02, .02, .02)); [bx('steel', x + .22 + i*.38, y + d*.6, .4, .2, .05, .45) or bx('wheel2', x + .27 + i*.38, y + d*.62, .72 if i % 2 else .42, .1, .14, .08) for i in range(4)]; bx('redlamp', x + w/2 - .04, y + d*.62, 1.18, .08, .03, .06); lamp(x + w/2, y + 1.3, 1., 10, (1, .55, .3))
def mast(x, y, w, d): bx('iron', x, y, 0, w, d*.8, .7, (.05, .055, .06)); bx('dial', x + .2, y + d*.8, .34, .7, .02, .16); [turned('brass', x + 1.1 + i*.22, y + d*.8, .42, [(1e-4, .04), (.05, .04), (.05, 0)], 14, rot=(math.pi/2, 0, 0)) for i in range(3)]; bx('green', x + .3, y + d*.8, .58, .06, .02, .04); turned('steel', x + w/2, y + d*.4, .7, [(.03, 0), (.02, 1.)], 10); pipe('steel', [(x + w/2 + .36*math.cos(a), y + d*.45, 1.4 + .3*math.sin(a)) for a in np.linspace(0, 6.3, 28)], .014); lamp(x + w/2, y + 1.3, .8, 8, (.7, 1, .8))
def generator(x, y, w, d):
    bx('iron', x, y + .1, 0, w, d - .2, .14, (.03, .03, .03)); bx('rust', x + .1, y + .25, .14, 1.5, d - .5, .72); o = lathe('iron2', [(1e-4, 0), (.5, 0), (.56, .05), (.56, 1.), (.48, 1.1), (1e-4, 1.1)], MAT['gen'], 40); o.rotation_euler = (0, math.pi/2, 0); o.location = P(x + 1.6, y + d/2, .72); [bx('iron', x + .2 + i*.16, y + .2, .84, .06, d - .4, .1, (.04, .04, .04)) for i in range(8)]; pipe('rust', [(x + .5, y + .5, .8), (x + .5, y + .5, 1.3), (x + .1, y + .3, 1.5)], .07, 12); bx('dial', x + .3, y + d - .24, .4, .4, .03, .16); bx('redlamp', x + .9, y + d - .24, .46, .06, .03, .06); pipe('coal', [(x + w, y + d - .4, .3), (x + w + .4, y + d, .02), (x + w - .2, y + d + .6, .02), (x + w - 1.5, y + d + .3, .02), (x + w - 2.4, y + d + .8, .02)], .03, 8); lamp(x + 1, y + d + .5, .8, 16, WARM)
def washer(x, y, w, d):
    for a in (0, w/2): bx('enamel', x + a + .03, y + .04, .05, w/2 - .06, d - .14, .92, (.36, .37, .33)); c = x + a + w/4; turned('steel', c, y + d - .1, .46, [(.27, .05), (.3, .03), (.3, 0)], 36, rot=(math.pi/2, 0, 0)); turned('black', c, y + d - .1, .46, [(1e-4, .02), (.27, .025)], 36, rot=(math.pi/2, 0, 0)); bx('iron', x + a + .1, y + d - .1, .82, w/2 - .2, .02, .1, (.04, .04, .045))
def basin(x, y, w, d): bx('stone', x, y + .05, 0, w, d - .1, .7); bx('black', x + .2, y + .25, .68, w - .4, d - .5, .03); pipe('brass', [(x + w/2, y + .1, .7), (x + w/2, y + .1, 1.), (x + w/2, y + .35, .98)], .025); panes(x + .1, y, w - .2, .95, .45, 2, 30); cushion('cloth', x + .4, y + .3, .68, .8, .5, .16, C['white'], .4, .3)
def dryer(x, y, w, d): washer(x, y, w, d); cushion('cloth', x + .2, y + .2, .97, .7, .6, .2, C['white'], .3); cushion('cloth', x + .25, y + .22, 1.15, .6, .5, .16, C['rose'], .3); lamp(x + 1., y + 1.4, 1., 10)
def linen(x, y, w, d): bx('wood', x, y, .1, w, .06, .5); bx('wood', x, y + d - .06, .1, w, .06, .5); bx('wood', x, y, .1, .06, d, .5); bx('wood', x + w - .06, y, .1, .06, d, .5); [cushion('cloth', x + rr(.05, w - 1.1), y + rr(.05, d - .95), .25 + i*.05, rr(.8, 1.05), rr(.6, .9), .3, R.choice([C['white'], (.45, .42, .36), (.3, .28, .25)]), .35, rr(-.6, .6)) for i in range(9)]
def keycart(x, y, w, d): bx('dark', x, y + .05, .12, w, d - .1, .6); bx('trim', x - .02, y + .02, .72, w + .04, d - .04, .04); [turned('coal', x + a, y + b, 0, [(1e-4, 0), (.05, 0), (.05, .12)], 12) for a in (.12, w - .12) for b in (.15, d - .15)]; [pipe('brass', [(x + .3 + i*.3, y + .35 + j*.42, .775), (x + .42 + i*.3, y + .5 + j*.42, .775)], .012, 6) for i in range(5) for j in range(2)]; bx('paper', x + 1.2, y + .3, .765, .3, .42, .02, C['cream'], .2); candles(x + .2, y + .9, .76, 2, .05, 1., 10)

# the new wing: theatre, chapel, infirmary, wine cellar, crypt, garage and star tower
STONE = dict(k='tombstone', c=(.17, .165, .155))
def slab(): return MAT.setdefault('tombstone', ground('tombstone', (.07, .068, .062), (.24, .23, .21), .85, 2.4, .6, .9, .7))
def lightbox(x, y, w, d): switches(x, y, w, d)
def stage(x, y, w, d):
    bx('dark', x, y, 0, w, d, .42); bx('wood', x - .04, y, .42, w + .08, d + .04, .06, (1.5, 1.3, 1.2)); [bx('trim', x + .1 + i*(w - .2)/9, y + d - .02, .06, (w - .2)/9 - .08, .05, .3) for i in range(9)]
    m = N('velvet'); a = m.noise(m.co('World', (9, 1, 1)), 1.2, 5); m.set(Base_Color=m.ramp(a, (.3, (.05, .002, .005)), (.7, (.24, .012, .018))), Roughness=.85, Sheen_Weight=.8, Sheen_Roughness=.4)
    for x0, x1, dep in ((x + .05, x + 2.5, .5), (x + w - 2.5, x + w - .05, .5), (x + 2.5, x + w - 2.5, .16)): # two halves and the back
        n = int((x1 - x0)*26); q = np.linspace(x0, x1, n); G = np.array([[P(a, y + dep + .09*math.sin(a*15 + .5*math.sin(a*3)) + (.12*t if dep > .3 else 0), .47 + 1.25*t) for a in q] for t in np.linspace(0, 1, 6)]); grid('curtain', G, m.m, solid=.02)
    bx('trim', x - .05, y + .3, 1.66, w + .1, .34, .16, (1.3, 1., .6)); G = np.array([[P(a, y + .66 + .05*math.sin(a*11), 1.72 - t*(.2 + .16*abs(math.sin((a - x)*math.pi/1.2)))) for a in np.linspace(x, x + w, 200)] for t in (0, .5, 1)]); grid('valance', G, m.m, solid=.02); pipe('brass', [(a, y + .7, 1.52 - .16*abs(math.sin((a - x)*math.pi/1.2))) for a in np.linspace(x, x + w, 160)], .014, 6)
    for i in range(9): u = x + .5 + i*(w - 1)/8; turned('brass', u, y + d - .22, .48, [(1e-4, 0), (.1, 0), (.12, .06), (.09, .13), (1e-4, .13)], 16); orb('bulb', u, y + d - .32, .56, .035)
    bx('dark', x + w/2 - .22, y + 1.45, .48, .44, .42, .05); [bx('dark', x + w/2 + a, y + 1.45 + b, .48, .05, .05, .42 if b else .9) for a in (-.22, .17) for b in (0, .37)]; bx('wood', x + w/2 - .24, y + 1.43, .88, .48, .46, .05); bx('dark', x + w/2 - .22, y + 1.45, 1.15, .44, .05, .2) # one chair, alone in the light
    light('SPOT', P(x + w/2, y + 3.4, 5.), 420, (1, .82, .6), .12, look=P(x + w/2, y + 1.7, .5)).data.spot_size = .42
    lamp(x + 1.4, y + d + .5, .9, 12, (1, .4, .2)); lamp(x + w - 1.4, y + d + .5, .9, 12, (1, .4, .2))
def seats(x, y, w, d):
    n = 5; q = w/n
    for i in range(n): c = tuple(k*rr(.7, 1.1) for k in C['red']); cushion('soft', x + i*q + .08, y + .06, .3, q - .16, .5, .2, c); cushion('soft', x + i*q + .06, y + .5, .3, q - .12, .26, .72, c, .16); bx('dark', x + i*q - .03, y + .05, 0, .08, .75, .56)
    bx('dark', x + w - .05, y + .05, 0, .08, .75, .56); [bx('wood', x + i*q + .1, y + .78, .2, q - .2, .05, .72) for i in range(n)]; [bx('brass', x + i*q + q/2 - .05, y + .83, .74, .1, .012, .05) for i in range(n)]
def projector(x, y, w, d):
    bx('dark', x + .2, y + .3, 0, w - .4, d - .5, .62); bx('iron', x + .35, y + .4, .62, w - .8, .55, .5, (.09, .1, .1)); m = MAT['iron2']
    for a in (.5, 1.25): turned(m, x + a, y + .72, 1.32, [(1e-4, 0), (.05, 0), (.05, .02), (.3, .02), (.32, 0), (.32, .07), (.3, .05), (1e-4, .05)], 36, rot=(math.pi/2 - .25, 0, 0))
    turned('brass', x + .72, y + .42, .9, [(1e-4, 0), (.1, 0), (.1, .22), (.13, .24), (.13, .32), (1e-4, .3)], 20, rot=(-math.pi/2, 0, 0)); bx('dial', x + .7, y + .96, .74, .5, .015, .12); light('SPOT', P(x + .75, y, 1.3), 150, (.75, .85, 1), .05, look=P(x + 4.6, 5., .8)).data.spot_size = .5
    [turned('steel', x + w - .28 + rr(-.02, .02), y + d - .3, i*.05, [(1e-4, 0), (.24, 0), (.24, .04), (1e-4, .04)], 28) for i in range(4)]; lamp(x + w/2, y + d + .1, 1., 8)
def stained(x, y, w, z=.62, h=.95, e=60): # a church window: small panes in lead
    cs = [(.8, .004, .01), (.01, .05, .9), (.9, .3, .005), (.005, .4, .1), (.4, .005, .6), (.005, .25, .7)]; n, r = round(w/.2), round(h/.2); [MAT.setdefault(f'pane{i}', glow(f'pane{i}', c, 1.1)) for i, c in enumerate(cs)]
    for i in range(n):
        for j in range(r):
            u, v = (i + .5)/n - .5, (j + .5)/r - .45; k = int(math.hypot(u*w/h, v)*9 + (math.atan2(v, u)*3/math.pi if math.hypot(u, v) > .12 else 0)) % 6; bx(f'pane{k}', x + i*w/n + .012, y + .01, z + j*h/r + .012, w/n - .024, .02, h/r - .024)
    bx('black', x - .03, y, z - .03, w + .06, .012, h + .06); bx('stone', x - .14, y, z - .1, w + .28, .12, .09); [bx('stone', x + a, y, z, .1, .1, h + .08) for a in (-.12, w + .02)]; light('AREA', P(x + w/2, y + .3, 1.6), e, (.9, .45, .6), .8, look=P(x + w/2 + .3, y + 4, 0)).data.size = w
def altar(x, y, w, d):
    stained(x + .5, y, w - 1); bx('stone', x, y + .12, 0, w, d - .12, .1); bx('stone', x + .2, y + .35, .1, w - .4, d - .6, .62); bx('stone', x + .1, y + .28, .72, w - .2, d - .46, .07); bx('cloth', x + w/2 - .6, y + .26, .792, 1.2, d - .42, .012, C['white']); bx('cloth', x + w/2 - .6, y + d - .19, .34, 1.2, .012, .46, C['white']); bx('brass', x + w/2 - .6, y + d - .183, .34, 1.2, .01, .03)
    bx('paper', x + w/2 - .3, y + .62, .81, .3, .42, .04, C['cream'], .04); bx('paper', x + w/2, y + .62, .81, .3, .42, .04, C['cream'], -.04); candles(x + .5, y + .7, .79, 6, .24, 1.4, 14); candles(x + w - .5, y + .7, .79, 6, .24, 1.4, 14)
def organ(x, y, w, d):
    bx('dark', x, y + .05, 0, w, d - .5, .8); bx('trim', x - .03, y + .05, .8, w + .06, d - .46, .05); bx('wood', x + .55, y + .6, .6, w - 1.1, .72, .06); bx('paper', x + .7, y + 1.05, .66, w - 1.4, .24, .03, C['white']); bx('paper', x + .7, y + .82, .74, w - 1.4, .2, .03, C['white']); [bx('black', x + .74 + i*.07, y + a, z, .03, .12, .02) for i in range(int((w - 1.4)/.07)) if i % 7 not in (2, 6) for a, z in ((1.05, .69), (.82, .77))]
    n = 17
    for i in range(n): u = abs(i - (n - 1)/2)/(n/2); r = .052 + .022*u; h = 1.25 - .5*(1 - u) if i % 2 else 1.1 - .45*(1 - u); turned('tin', x + .12 + i*(w - .24)/(n - 1), y + .28 + (.14 if i % 2 else 0), .85, [(1e-4, 0), (r*.5, 0), (r, .16), (r, h), (r*.9, h), (r*.85, h - .1), (1e-4, h - .1)], 14)
    bx('dark', x + .8, y + d - .05, .0, w - 1.6, .32, .4); lamp(x + w/2, y + d + .3, 1., 12); candles(x + .3, y + .7, .85, 3, .1, 1., 0); candles(x + w - .3, y + .7, .85, 3, .1, 1., 8)
def pew(x, y, w, d):
    bx('wood', x, y + .1, .34, w, .5, .05); bx('wood', x, y + d - .28, .1, w, .07, .78); bx('trim', x - .02, y + d - .32, .86, w + .04, .15, .05); [bx('dark', x + a, y + .06, 0, .09, d - .22, .72) for a in (0, w/2 - .04, w - .09)]; [bx('trim', x + .2 + i*w/5, y + d - .21, .2, w/5 - .3, .03, .5) for i in range(5)]
    for i in range(R.randint(0, 2)): bx('books', x + rr(.3, w - .5), y + rr(.15, .3), .39, .2, .28, .045, R.choice([C['red'], C['black'], C['brown']]), rr(-.5, .5))
    if rr(0, 1) < .5: candle(x + rr(.2, w - .2), y + d - .2, .91, .8)
def angel(x, y, w, d):
    m = slab(); u, v = x + w/2, y + d/2; bx('tombstone', x + .1, y + .1, 0, w - .2, d - .2, .3); bx('tombstone', x + .18, y + .18, .3, w - .36, d - .36, .08); turned(m, u, v, .38, [(1e-4, 0), (.27, 0), (.24, .1), (.17, .5), (.15, .62), (.2, .8), (.17, .92), (.07, 1.), (1e-4, 1.01)], 28, (1, .8, 1)); orb(m, u, v + .05, 1.47, .11, (1, 1, 1.15))
    for k in (-1, 1):
        G = np.array([[P(u + k*(.08 + .42*a**.8), v - .16 - .1*a, .62 + .95*b*(1 - .35*a) + .35*a*(1 - a*.3) + .03*math.sin(b*24)*a) for a in np.linspace(0, 1, 12)] for b in np.linspace(0, 1, 24)]); grid('wing', G, m, solid=.05); pipe('tombstone', [(u + k*.18, v, 1.2), (u + k*.2, v + .17, 1.05), (u + k*.03, v + .24, 1.2)], .045, 10)
def cot(x, y, w, d):
    for a in (x + .05, x + w - .1): [bx('steel', a, b, 0, .05, .05, z, (.3, .32, .32)) for b, z in ((y + .08, 1.05), (y + d - .12, .75))]
    for b, z in ((y + .08, 1.05), (y + d - .12, .75)): pipe('chrome', [(x + .07, b + .025, z), (x + w - .07, b + .025, z)], .026); pipe('chrome', [(x + .07, b + .025, z - .3), (x + w - .07, b + .025, z - .3)], .018); [pipe('chrome', [(x + .07 + i*(w - .14)/5, b + .025, z), (x + .07 + i*(w - .14)/5, b + .025, z - .3)], .012, 6) for i in range(1, 5)]
    cushion('cloth', x + .1, y + .16, .36, w - .2, d - .34, .2, (.4, .4, .36), .12); q = rr(-.1, .1); cushion('cloth', x + .3, y + .24, .52, w - .6, .5, .2, (.52, .5, .46), .4, q); cushion('cloth', x + .06, y + 1. + rr(0, .4), .4, w - .1, d - 1.6, .24, R.choice([(.2, .26, .26), (.3, .32, .3), (.24, .2, .17)]), .16, rr(-.08, .08))
    if rr(0, 1) < .6: orb('paper', x + w/2, y + d*.6, .5, .001)
def medicine(x, y, w, d):
    bx('enamel', x, y + .02, .05, w, d - .22, 1.5, (.34, .37, .34)); bx('black', x + .1, y + d - .21, .62, w - .2, .02, .82); [bx('steel', x + .1, y + d - .2, z, w - .2, .1, .02, (.3, .32, .32)) for z in (.62, .9, 1.16)]
    for z in (.64, .92, 1.18): [bottle(x + a, y + d - .13, z, R.choice([(.1, .04, .01), (.02, .06, .05), (.3, .32, .3), (.02, .03, .08)]), .62) for a in np.arange(.2, w - .15, .13) if rr(0, 1) < .85]
    [bx('enamel', x + .08 + i*(w - .1)/3, y + d - .21, .14, (w - .1)/3 - .06, .03, .4, (.42, .45, .42)) for i in range(3)]; bx('redcross', x + w/2 - .05, y + d - .2, .24, .1, .03, .26); bx('redcross', x + w/2 - .13, y + d - .2, .32, .26, .03, .1); lamp(x + w/2, y + 1.6, 1.1, 14, (.75, .95, 1))
def optable(x, y, w, d):
    bx('steel', x + w/2 - .3, y + d/2 - .3, 0, .6, .6, .1, (.12, .13, .13)); turned('chrome', x + w/2, y + d/2, .1, [(.14, 0), (.12, .5)], 24); bx('steel', x + .4, y + .3, .62, w - .8, d - .6, .07, (.32, .34, .34)); cushion('soft', x + .45, y + .34, .68, w - .9, d - .68, .12, (.03, .05, .05), .14); cushion('cloth', x + 1.1, y + .28, .74, 1.6, d - .5, .1, (.5, .5, .46), .2, .06); [bx('dark', x + a, y + .2, .72, .1, d - .4, .1, (.7, .4, .3)) for a in (1., 2.3)]
    turned('chrome', x + .2, y + .2, 0, [(1e-4, 0), (.2, 0), (.2, .03), (.03, .05), (.025, 1.9), (1e-4, 1.9)], 20); pipe('chrome', [(x + .2, y + .2, 1.9), (x + .7, y + .3, 2.15), (x + 1.1, y + .4, 2.05)], .025); turned('enamel2', x + 1.1, y + .4, 1.9, [(.34, 0), (.36, .03), (.2, .13), (1e-4, .16)], 36); [orb('surgery', x + 1.1 + .2*math.cos(a), y + .4 + .2*math.sin(a), 1.9, .05) for a in np.linspace(0, 6.283, 6)[:-1]]
    light('SPOT', P(x + w/2, y + d/2 + .1, 3.4), 260, (.8, .95, 1), .1, look=P(x + w/2, y + d/2, 0)).data.spot_size = 1.; bx('steel', x + w - .35, y + .1, .7, .5, .36, .02, (.3, .32, .32)); [bx('chrome', x + w - .3 + i*.08, y + .16, .725, .015, .22, .008, rz=rr(-.2, .2)) for i in range(5)]
def heart(x, y, w, d):
    bx('enamel', x + .1, y + .1, .16, w - .5, d - .3, .95, (.2, .24, .22)); [turned('black', x + a, y + b, 0, [(1e-4, 0), (.08, 0), (.08, .16), (1e-4, .16)], 14) for a in (.2, w - .5) for b in (.2, d - .3)]; bx('black', x + .18, y + d - .21, .66, .6, .03, .36); pipe('trace', [(x + .22 + t*.52, y + d - .165, .84 + (.12*math.exp(-((t*3 % 1) - .5)**2*300) - .05*math.exp(-((t*3 % 1) - .58)**2*300))) for t in np.linspace(0, 1, 90)], .007, 6)
    [turned('chrome', x + .92 + .16*(i % 2), y + d - .2, .72 + .14*(i//2), [(1e-4, .04), (.04, .04), (.045, 0)], 14, rot=(math.pi/2, 0, 0)) for i in range(4)]; bx('redlamp', x + .3, y + d - .2, .5, .06, .02, .05); bx('green', x + .42, y + d - .2, .5, .06, .02, .05); turned('chrome', x + w - .18, y + .5, 0, [(1e-4, 0), (.2, 0), (.2, .02), (.02, .05), (.016, 1.6)], 16); cushion('cloth', x + w - .3, y + .42, 1.3, .24, .14, .32, (.3, .06, .05), .3); pipe('coal', [(x + .9, y + d - .2, .3), (x + 1.3, y + d, .02), (x + .9, y + d + .5, .02), (x + .2, y + d + .3, .02)], .014, 6); lamp(x + .6, y + d + .4, .8, 9, (.5, 1, .7))
def wheelchair(x, y, w, d):
    u, v = x + w/2, y + d/2
    for k in (-1, 1):
        a = u + k*.36; pipe('coal', [(a, v + .36*math.cos(t), .38 + .36*math.sin(t)) for t in np.linspace(0, 6.4, 40)], .03, 8); pipe('chrome', [(a - k*.03, v + .3*math.cos(t), .38 + .3*math.sin(t)) for t in np.linspace(0, 6.4, 36)], .012, 6); [pipe('chrome', [(a, v, .38), (a, v + .33*math.cos(t), .38 + .33*math.sin(t))], .006, 5) for t in np.linspace(0, 6.283, 13)[:-1]]
        pipe('chrome', [(a - k*.07, v - .5, 1.05), (a - k*.07, v - .36, 1.), (a - k*.07, v - .3, .5), (a - k*.07, v + .3, .5), (a - k*.07, v + .5, .1)], .018, 8); cushion('soft', a - k*.07 - .05, v - .25, .66, .1, .5, .05, C['black'])
    cushion('soft', u - .28, v - .3, .46, .56, .6, .08, (.09, .035, .02), .2); cushion('soft', u - .28, v - .4, .5, .56, .1, .5, (.09, .035, .02), .2); cushion('cloth', u - .3, v - .02, .52, .6, .42, .1, C['wine'], .3, .2)
def barrel(u, v, z, r=.42, l=1.15, axis='y'): # lies on its side, the lid looks at you
    o = lathe('cask', [(1e-4, .05), (r*.84, .05), (r*.84, 0), (r*.88, 0), (r*.97, l*.25), (r, l*.5), (r*.97, l*.75), (r*.88, l), (r*.84, l), (r*.84, l - .05), (1e-4, l - .05)], MAT['caskwood'], 40); o.rotation_euler = (math.pi/2, 0, 0); o.location = P(u, v, z)
    for t in (.06, .24, .7, .9): q = lathe('hoop', [(r*(.885 + .115*math.sin(math.pi*t)) + .004, 0), (r*(.885 + .115*math.sin(math.pi*t)) + .012, .03), (r*(.885 + .115*math.sin(math.pi*t)) + .004, .06)], MAT['iron2'], 40); q.rotation_euler = (math.pi/2, 0, 0); q.location = P(u, v + t*l - .03, z)
def barrels(x, y, w, d):
    [barrel(x + .5 + i*.92 + .14, y + .15, .5) for i in range(4)]; [barrel(x + .96 + i*.92 + .14, y + .15, 1.25, .4) for i in range(3)]; [bx('dark', x, y + a, 0, w, .14, .14) for a in (.3, 1.1)]; [bx('brass', x + .62 + i*.92, y + 1.3, .28, .05, .16, .05) or bx('brass', x + .6 + i*.92, y + 1.42, .33, .09, .02, .07) for i in range(4)]
    turned('dark', x + 2.5, y + 1.5, 0, [(1e-4, 0), (.16, 0), (.19, .2), (.17, .2), (.15, .03), (1e-4, .03)], 20); lamp(x + 1.2, y + 2.3, 1.1, 14, (1, .5, .2)); lamp(x + 3.3, y + 2.3, 1.1, 10, (1, .5, .2))
def rack(x, y, w, d):
    [bx('dark', x + i*w/4 - (.06 if i == 4 else 0), y, 0, .07, d - .1, 1.18) for i in range(5)]; bx('wood', x - .04, y - .02, 1.18, w + .08, d - .04, .06); [bx('dark', x, y, z, w, d - .12, .03) for z in (.06, .34, .62, .9)]
    for z in (.1, .38, .66, .94):
        for u in np.arange(x + .16, x + w - .1, .135):
            if rr(0, 1) < .86: c = R.choice([(.012, .04, .02), (.05, .02, .01), (.02, .025, .02)]); k = '%s' % (c,); MAT.setdefault(k, glassy(k, c, .02)); turned(k, u, y + .3, z + .05, [(1e-4, 0), (.045, 0), (.045, .34), (.018, .44), (.018, .56), (1e-4, .56)], 12, rot=(math.pi/2 + math.pi, 0, 0) if False else (-math.pi/2 + math.pi, 0, 0)); (orb(R.choice(['redcap', 'brass']), u, y + .87, z + .05, .02) if rr(0, 1) < .8 else 0)
    [bottle(x + rr(.3, w - .3), y + rr(.2, .7), 1.24) for i in range(5)]; candles(x + rr(.6, w - .6), y + .45, 1.24, 4, .16, 1., 9); lamp(x + 1.2, y + d + .75, .9, 13, (1, .55, .24)); lamp(x + w - 1.1, y + d + .75, .9, 13, (1, .55, .24))
def tomb(x, y, w, d):
    m = slab(); bx('tombstone', x, y, 0, w, d, .12); bx('tombstone', x + .1, y + .1, .12, w - .2, d - .2, .46); wide = w > d; q = rr(.03, .07) * R.choice([-1, 1]); bx('tombstone', x + .02, y + .02, .58, w - .04, d - .04, .12, rz=q if wide else 0); bx('tombstone', x + .16, y + .14, .7, w - .32, d - .28, .05, rz=q if wide else 0)
    if wide: [bx('tombstone', x + .24 + i*(w - .4)/4, y + d - .1, .2, (w - .4)/4 - .12, .035, .3) for i in range(4)]
    else: bx('tombstone', x + .3, y + d - .1, .18, w - .6, .035, .32)
    u, v = x + w/2, y + d/2; a, b = (.62, .13) if wide else (.13, .62); bx('tombstone', u - a, v - b, .75, 2*a, 2*b, .05); (bx('tombstone', u + .2, v - .32, .75, .13, .64, .05) if wide else bx('tombstone', u - .32, v - .36, .75, .64, .13, .05))
    [candle(x + rr(.15, w - .15), y + d - rr(.1, .3), .7, rr(.7, 1.2), rr(0, 1) < .8) for i in range(5)]; lamp(u, y + d + .35, .8, 13, (1, .5, .2))
    for i in range(16): a = rr(0, 6.3); bx('petal', u + rr(-.5, .5)*w, v + rr(-.5, .5)*d, .752, .07, .05, .004, C['wine'], a)
def car(x, y, w, d):
    paint = N('carpaint'); a = paint.noise(paint.co('Object'), 3, 9, .7); paint.set(Base_Color=paint.ramp(a, (.36, (.05, .022, .012)), (.46, (.012, .022, .03)), (.7, (.02, .042, .055))), Roughness=paint.ramp(a, (.36, .85), (.5, .3)), Metallic=.3, Coat_Weight=.5, Coat_Roughness=.2); paint.bump(a, .12, .01); m = paint.m; gl = MAT.setdefault('carglass', plain('carglass', (.006, .009, .012), .06, Coat_Weight=1.)); cy = y + d/2
    def loft(name, st, mat, n=26): # stations: x, half width, floor, height, how boxy
        rows = []
        for sx, hw, z0, z1, k in st: rows.append([P(x + sx, cy + hw*math.copysign(abs(math.cos(t))**k, math.cos(t)), z0 + (z1 - z0)*max(0, math.sin(t))**k) for t in np.linspace(0, math.pi, n)])
        return grid(name, np.array(rows), mat, sub=1)
    loft('body', [(.1, .3, .3, .5, .6), (.16, .62, .28, .74, .5), (.5, .78, .26, .86, .42), (1.2, .84, .26, .9, .36), (2.4, .86, .26, .9, .34), (3.2, .8, .26, .92, .36), (3.6, .62, .28, .94, .4), (4.5, .48, .3, .9, .42), (4.95, .42, .32, .86, .4), (5., .2, .34, .7, .6)], m)
    loft('cabin', [(.75, .4, .8, .9, .5), (.95, .66, .82, 1.2, .45), (1.4, .72, .82, 1.4, .4), (2.4, .72, .82, 1.42, .4), (2.95, .68, .82, 1.32, .42), (3.3, .56, .82, .92, .5)], gl); loft('roof', [(1.0, .5, 1.16, 1.26, .5), (1.35, .66, 1.24, 1.43, .4), (2.4, .67, 1.26, 1.45, .4), (2.8, .6, 1.24, 1.37, .5)], m)
    [bx('carp', x + a, cy + k*.71 - .03, .86, .08, .06, .46) for a in (1.9, 2.82) for k in (-1, 1)]
    for a, r in ((1., .4), (4.25, .4)):
        for k in (-1, 1):
            v = cy + k*.86; t = lathe('tyre', [(.2, -.09), (.33, -.1), (.375, -.05), (.375, .05), (.33, .1), (.2, .09)], MAT['coal'], 36); t.rotation_euler = (math.pi/2, 0, 0); t.location = P(x + a, v, .375); q = lathe('hub', [(1e-4, .1), (.07, .1), (.09, .05), (.2, .03), (.22, 0), (.2, -.05), (1e-4, -.05)], MAT['chrome'], 28); q.rotation_euler = (math.pi/2 if k > 0 else -math.pi/2, 0, 0); q.location = P(x + a, v + k*.06, .375)
            rows = [[P(x + a + rr_*math.cos(t), v + b, .36 + rr_*math.sin(t)*.98) for b in (-.2, -.17, 0, .15, .19)] for t in np.linspace(-.1, math.pi + .15, 22) for rr_ in (.47,)]; grid('fender', np.array(rows), m, sub=1, solid=.03)
    for k in (-1, 1):
        turned('chrome', x + 4.9, cy + k*.56, .74, [(1e-4, -.2), (.08, -.14), (.13, 0), (.14, .02), (.12, .03)], 24, rot=(0, math.pi/2, 0)); orb('bulb' if k > 0 else 'black', x + 4.92, cy + k*.56, .74, .1, (.35, 1, 1)); bx('chrome', x + 1.5, cy + k*.98 - .1, .28, 2.2, .2, .04)
    [bx('chrome', x + 5.0, cy - .3 + i*.075, .4, .03, .03, .42) for i in range(9)]; pipe('chrome', [(x + 5.2, cy - .85, .36), (x + 5.26, cy, .36), (x + 5.2, cy + .85, .36)], .035); pipe('chrome', [(x + .02, cy - .7, .36), (x - .04 + .05, cy, .36), (x + .02, cy + .7, .36)], .035); bx('carp', x + 3.7, cy - .86, .92, 1.1, .5, .03, rz=.12, tilt=-.5) # one side of the bonnet stands open
    bx('iron', x + 3.75, cy - .32, .84, .95, .5, .1, (.04, .04, .04)); [turned('copper', x + 3.9 + i*.18, cy - .08, .92, [(1e-4, 0), (.035, 0), (.035, .1), (1e-4, .1)], 12) for i in range(5)]; [pipe('coal', [(x + 3.9 + i*.18, cy - .08, 1.02), (x + 4 + i*.12, cy + .2, 1.1), (x + 4.3, cy + .3, .95)], .012, 6) for i in range(5)]
    light('SPOT', P(x + 5.0, cy + .56, .74), 160, (1, .75, .42), .06, look=P(x + 8.5, cy + .8, 0)).data.spot_size = .9; lamp(x + 4.2, y + d + .4, 1.2, 18); lamp(x + 1.2, y + d + .6, 1.3, 12)
def workbench(x, y, w, d):
    bx('wood', x, y, .72, w, d, .08, (1.2, 1.1, 1.)); [bx('dark', x + a, y + b, 0, .12, .12, .72) for a in (.04, w - .16) for b in (.06, d - .18)]; bx('dark', x + .1, y + .1, .22, w - .2, d - .24, .04); bx('wood', x, y, .8, w, .06, .72, (.7, .7, .7))
    for i in range(11): u = x + .25 + i*(w - .5)/10; h = rr(.2, .42); bx('chrome' if i % 3 else 'iron2', u, y + .07, 1.42 - h, .035, .03, h, rz=0); (bx('chrome', u - .035, y + .07, 1.42 - h - .05, .1, .03, .07) if i % 2 else turned('chrome', u + .017, y + .09, 1.42 - h, [(.03, 0), (.05, .01), (.05, .03), (.03, .04)], 12, rot=(math.pi/2, 0, 0)))
    bx('iron', x + .3, y + .35, .8, .7, .36, .22, (.28, .02, .015)); pipe('chrome', [(x + .4, y + .5, 1.02), (x + .4, y + .5, 1.1), (x + .9, y + .5, 1.1), (x + .9, y + .5, 1.02)], .014, 6); bx('iron', x + 2.9, y + .4, .8, .36, .4, .16, (.05, .06, .065)); bx('iron', x + 2.95, y + .42, .96, .1, .36, .1, (.05, .06, .065)); pipe('chrome', [(x + 3.25, y + .62, .92), (x + 3.5, y + .62, .92)], .02); [turned('iron2', x + rr(1.3, 2.7), y + rr(.3, .7), .8, [(1e-4, 0), (.05, 0), (.05, rr(.05, .14)), (1e-4, .05)], 12) for i in range(6)]
    pipe('coal', [(x + 1.9, y + .1, 1.75), (x + 1.9, y + .5, 1.7)], .01, 5); turned('shade2', x + 1.9, y + .5, 1.5, [(.2, 0), (.06, .16), (.03, .2)], 24); orb('bulb', x + 1.9, y + .5, 1.52, .05); lamp(x + 1.9, y + 1.1, 1.2, 26)
    [turned('iron2' if i else 'redcap', x + 1. + i*.5, y + .45, .26, [(1e-4, 0), (.13, 0), (.13, .3), (.03, .33), (1e-4, .33)], 18) for i in range(4)]
def tyres(x, y, w, d):
    for u, v, n in ((.5, .55, 4), (1.38, .8, 3), (.65, 1.4, 2)): [turned('coal', x + u + rr(-.04, .04), y + v + rr(-.04, .04), i*.2, [(.23, .02), (.38, 0), (.43, .05), (.43, .15), (.38, .2), (.23, .18)], 36) for i in range(n)]
def scope(x, y, w, d): # the great telescope looks up through the roof
    u, v = x + 1.7, y + 1.5; turned('dark', u, v, 0, [(1e-4, 0), (1.3, 0), (1.3, .1), (1.22, .14), (1e-4, .14)], 56); turned('brass', u, v, .14, [(1.12, 0), (1.12, .03), (1.05, .03), (1.05, 0)], 56); [bx('brass', u + 1.08*math.cos(a) - .01, v + 1.08*math.sin(a) - .04, .17, .02, .09, .01, rz=a + math.pi/2) for a in np.linspace(0, 6.283, 49)[:-1]]
    turned('iron2', u, v, .14, [(1e-4, 0), (.42, 0), (.36, .08), (.18, .2), (.15, .72), (.24, .78), (.24, .86), (1e-4, .86)], 36)
    A = np.array([-1.35, .55, .78]); D = np.array([1.35, -.62, 1.02]); D = D/np.linalg.norm(D); L = 3.0; o0 = Vector((u - 1.15, -(v + .5), .72)); dv = Vector((D[0], -D[1], D[2]))
    def tube_at(kind, a, prof, n=40): o = lathe('scope', prof, MAT[kind], n); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = dv.to_track_quat('Z', 'Y'); o.location = o0 + dv*a; return o
    tube_at('brass', .0, [(1e-4, 0), (.07, 0), (.08, .06), (.06, .1), (.06, .3), (.11, .34), (.11, .62), (.17, .68), (.17, 1.1)]); tube_at('scopeblue', 1.1, [(.18, 0), (.2, .02), (.2, 1.), (.18, 1.02)]); tube_at('brass', 2.1, [(.21, 0), (.24, .02), (.24, .12), (.22, .14), (.22, .62), (.27, .66), (.27, .8), (.23, .8), (.22, .72), (1e-4, .7)]); [tube_at('brass', a, [(.2, 0), (.225, .01), (.225, .05), (.2, .06)]) for a in (1.12, 1.6, 2.04)]
    pipe('brass', [(u - .6, v + .75, .5 + .0) if False else (u + .0, v + .28, .95), (u + .3*0, v + .5, 1.0)], .03); [pipe('wheelb', [(u + .26*math.cos(a), v + .5, 1. + .26*math.sin(a)) for a in np.linspace(0, 6.4, 30)], .022, 8)]; [pipe('wheelb', [(u, v + .5, 1.), (u + .26*math.cos(a), v + .5, 1. + .26*math.sin(a))], .012, 6) for a in (.3, 2.4, 4.5)]
    lamp(u - 1.6, v + 1.5, .9, 16); lamp(u + 1.3, v + 1.5, .7, 10, (.5, .7, 1)); light('SPOT', P(u + .8, v - .6, 6.), 520, (.5, .7, 1), .6, look=P(u, v, 0)).data.spot_size = .8

# ---------------------------------------------------------------- floors, walls and the small things
def plane(x, y, w, h, mat, z=0.): return mesh('floor', [P(x, y, z), P(x + w, y, z), P(x + w, y + h, z), P(x, y + h, z)], [(3, 2, 1, 0)], mat, smooth=False)
def rug(x, y, w, h, a, b, c, round=False):
    n = N('rug'); u = n.n('TexCoord'); s = n.n('SeparateXYZ'); n.l(u.outputs['Object'], s.inputs[0]); ax, ay = n.math('ABSOLUTE', s.outputs[0]), n.math('ABSOLUTE', s.outputs[1])
    if round: v = n.n('VectorMath', operation='LENGTH'); m = n.n('Mapping'); m.inputs['Scale'].default_value = (2/w, 2/h, 0); n.l(u.outputs['Object'], m.inputs[0]); n.l(m.outputs[0], v.inputs[0]); e = n.math('MULTIPLY', n.math('SUBTRACT', 1., v.outputs['Value']), min(w, h)/2)
    else: e = n.math('MINIMUM', n.math('SUBTRACT', w/2, ax), n.math('SUBTRACT', h/2, ay))
    vor = n.n('TexVoronoi', i_Scale=2.6, i_Randomness=0.); n.l(u.outputs['Object'], vor.inputs['Vector']); vo2 = n.n('TexVoronoi', i_Scale=6.5, i_Randomness=0.); n.l(u.outputs['Object'], vo2.inputs['Vector']); star = n.n('VectorMath', operation='LENGTH'); m2 = n.n('Mapping'); m2.inputs['Scale'].default_value = (2.4/w, 2.4/h, 0); n.l(u.outputs['Object'], m2.inputs[0]); n.l(m2.outputs[0], star.inputs[0])
    field = n.mix(n.ramp(vor.outputs['Distance'], (0., 1.), (.12, 1.), (.14, 0.), (.3, 0.), (.32, .8), (.37, .8), (.39, 0.)), a, b); med = n.ramp(star.outputs['Value'], (.0, 1.), (.1, 1.), (.12, 0.), (.3, 0.), (.32, 1.), (.36, 1.), (.38, 0.), (.52, 0.), (.54, 1.), (.57, 1.), (.59, 0.)); field = n.mix(med, field, c); edge = n.mix(n.ramp(vo2.outputs['Distance'], (0., 1.), (.18, 1.), (.2, 0.)), c, a)
    col = n.mix(n.ramp(n.math('MULTIPLY', e, .5), (0., 1.), (.02, 1.), (.024, 0.), (.17, 0.), (.174, 1.), (.19, 1.), (.194, 0.)), n.mix(n.ramp(n.math('MULTIPLY', e, .5), (.18, 1.), (.182, 0.)), field, edge), b); wear = n.noise(n.co('World'), 1.1, 9, .72); fine = n.noise(n.co('World'), 150, 2); col = n.mix(n.ramp(wear, (.36, .75), (.6, 0.)), col, (.03, .02, .015)); n.set(Base_Color=n.mix(1., col, n.ramp(fine, (.3, .6), (.7, 1.1)), 'MULTIPLY'), Roughness=.95, Sheen_Weight=.3); n.bump(fine, .5, .01)
    if round: o = lathe('rug', [(1e-4, .02), (.985, .02), (1., .004)], n.m, 64); 
    if round: o.data.transform(__import__('mathutils').Matrix.Diagonal((w/2, h/2, 1, 1))); o.location = P(x + w/2, y + h/2, .002)
    else:
        G = np.array([[(w*(i/30 - .5), h*(j/24 - .5), .012 + .012*noise.noise(Vector((i*.4 + x, j*.4 + y, 0))) + (.02 if False else 0)) for i in range(31)] for j in range(25)]); o = grid('rug', G, n.m, solid=.01); o.location = P(x + w/2, y + h/2, .004)
def build():
    materials(); MAT['petal'] = painted('petal', .8, .3); BEV['petal'] = 0; MAT['iron2'] = plain('iron2', (.05, .048, .045), .45, .9); MAT['wheel2'] = plain('wheel2', (.3, .012, .01), .35); MAT['leaf0'] = plain('leaf0', (.03, .06, .02), .5); MAT['gen'] = plain('gen', (.03, .06, .055), .4, .5)
    slab(); BEV['tombstone'] = .02; BEV['chrome'] = .003; MAT['chrome'] = N('chrome').set(Base_Color=(.42, .44, .45), Metallic=1., Roughness=.24).m; MAT['tin'] = N('tin').set(Base_Color=(.42, .38, .3), Metallic=1., Roughness=.34).m; MAT['enamel2'] = plain('enamel2', (.4, .42, .4), .3); MAT['surgery'] = glow('surgery', (.8, .95, 1), 9.); MAT['trace'] = glow('trace', (.15, 1, .4), 9.); MAT['redcross'] = plain('redcross', (.4, .012, .012), .5); MAT['redcap'] = plain('redcap', (.2, .012, .012), .4); MAT['caskwood'] = wood('caskwood', (.2, .095, .042), 'y', .6, .05, False); MAT['carp'] = plain('carp', (.016, .034, .045), .3, .3); MAT['shade2'] = plain('shade2', (.02, .045, .035), .4); MAT['scopeblue'] = plain('scopeblue', (.012, .022, .05), .3, .4); MAT['wheelb'] = MAT['brass']
    F = dict(library=planks('f-lib', (.2, .09, .04), .13, .78, weave=True), suite=planks('f-suite', (.13, .062, .032), .2, 2.2), bar=planks('f-bar', (.085, .04, .024), .15, 1.8), kitchen=tiles('f-kit', (.34, .31, .25), (.025, .03, .03), .5), ballroom=planks('f-ball', (.25, .125, .052), .125, 1., weave=True, rough=.14, dirt=.6), lobby=tiles('f-lob', (.42, .38, .31), (.018, .018, .02), 1., veins=.8, rough=.1, dirt=.6), boiler=ground('f-boil', (.022, .02, .019), (.1, .088, .078)), pool=tiles('f-pool', (.09, .2, .19), (.06, .15, .15), .25, .012, .1, .65, .1), green=tiles('f-green', (.12, .115, .09), (.075, .08, .065), .9, .035, .7, .95, .4, .7), power=ground('f-pow', (.03, .032, .035), (.115, .115, .115), cracks=.9), laundry=tiles('f-lau', (.3, .31, .26), (.22, .24, .2), .33, .012, .2, .75, .1),
        theatre=planks('f-the', (.1, .045, .024), .16, 2.), chapel=tiles('f-cha', (.2, .185, .155), (.1, .092, .08), 1., .02, .45, .85, .5, .8), infirmary=tiles('f-inf', (.34, .37, .33), (.16, .23, .21), .5, .01, .16, .8, .15), cellar=tiles('f-cel', (.1, .085, .07), (.075, .064, .054), .45, .04, .8, .9, .2, .8), crypt=ground('f-cry', (.04, .038, .036), (.13, .125, .115), .8, 1.1, .7, 1., .25), garage=ground('f-gar', (.03, .03, .03), (.13, .125, .115), .75, .6, .4, .8, .15), star=planks('f-sta', (.06, .035, .028), .14, 1.1, weave=True, rough=.2))
    for k, m in F.items(): plane(*RM[k], m)
    hall = carpet('hall', (.13, .008, .012), (.27, .13, .03), (.012, .012, .014)); edge = planks('hall-edge', (.075, .036, .02), .12, 1.4)
    for x, y, w, h in M['halls']:
        plane(x, y, w, h, edge, .0006 if w > h else 0.); q = .32
        if h > w: plane(x + q, y + q, w - 2*q, h - 2*q, hall, .008); [bx('brass', a, y + q, 0, .025, h - 2*q, .012) for a in (x + q - .05, x + w - q + .025)]
        else: plane(x - 2 + q*2.4, y + q, w + 4 - q*4.8, h - 2*q, hall, .0085); [bx('brass', x + .35, b, 0, w - .7, .025, .012) for b in (y + q - .05, y + h - q + .025)]
    sill = planks('sill', (.07, .032, .018), .16, 1.2)
    for d in M['doors']:
        x, y, w, h = d['x'], d['y'], d['w'], d['h']; plane(x, y, w, h, sill, .001); up = M['cells'][y][x - 1] == 1 and M['cells'][y][x + w] == 1 # walls left and right: one walks up and down
        if up:
            for a in (x, x + w - .12): [bx('trim', a, b, 0, .12, .16, 1.36) for b in (y + .02, y + h - .18)]
            [bx('brass', x, b, 0, w, .05, .014) for b in (y + .02, y + h - .07)]
            bx('dark', x + .02, y + .3, .02, .07, 1.0, 1.24, (1.6, 1.4, 1.3)); orb('brass', x + .13, y + 1.15, .6, .04)
        else:
            for b in (y, y + h - .12): [bx('trim', a, b, 0, .16, .12, 1.36) for a in (x + .02, x + w - .18)]
            [bx('brass', a, y, 0, .05, h, .014) for a in (x + .02, x + w - .07)]
            bx('dark', x + .3, y + .02, .02, 1.0, .07, 1.24, (1.6, 1.4, 1.3)); orb('brass', x + 1.15, y + .13, .6, .04)
    # walls
    pap = dict(library=paper('w-lib', (.018, .04, .034), (.075, .06, .025)), suite=paper('w-suite', (.1, .014, .018), (.2, .09, .035)), bar=paper('w-bar', (.03, .012, .022), (.12, .06, .02)), ballroom=paper('w-ball', (.03, .038, .05), (.2, .13, .05), 4.), lobby=paper('w-lobby', (.07, .012, .014), (.24, .13, .04), 4.5), green=ground('w-green', (.05, .065, .05), (.17, .18, .14), .9, 1.5), hall=paper('w-hall', (.055, .038, .024), (.12, .075, .035)), boiler=brick('w-boil', (.1, .04, .026), (.055, .026, .02)), power=brick('w-pow', (.09, .088, .082), (.06, .058, .055), .4, .2), kitchen=brick('w-kit', (.33, .31, .25), (.27, .25, .2), .16, .16, .008, .25), pool=brick('w-pool', (.12, .24, .23), (.09, .19, .19), .16, .16, .008, .2), laundry=brick('w-lau', (.24, .27, .23), (.19, .22, .19), .16, .16, .008, .25),
        theatre=paper('w-the', (.085, .01, .014), (.26, .15, .04), 3.4), chapel=ground('w-cha', (.07, .065, .055), (.21, .195, .17), .9, 1.4), infirmary=brick('w-inf', (.3, .34, .3), (.25, .3, .27), .16, .16, .008, .25), cellar=brick('w-cel', (.1, .055, .036), (.06, .036, .027), .34, .14, .02), crypt=brick('w-cry', (.12, .115, .105), (.075, .072, .066), .5, .24, .02), garage=brick('w-gar', (.1, .094, .085), (.075, .07, .064), .4, .2), star=paper('w-sta', (.014, .02, .05), (.26, .19, .07), 3.))
    cell = lambda x, y: x < 0 or y < 0 or x >= W or y >= H or M['cells'][y][x] == 1
    near = lambda x, y, r=2: any(not cell(x + a, y + b) for a in range(-r, r + 1) for b in range(-r, r + 1))
    room = lambda x, y: next((k for k, (a, b, w, h) in RM.items() if a <= x < a + w and b <= y < b + h), 'hall'); tv, tf, sides = [], [], {}
    mesh('under', [P(-3, -3, -.3), P(W + 3, -3, -.3), P(W + 3, H + 3, -.3), P(-3, H + 3, -.3)], [(3, 2, 1, 0)], MAT['black'], smooth=False)
    for y in range(-1, H + 1):
        for x in range(-1, W + 1):
            if not cell(x, y): continue
            n = len(tv); tv += [P(x, y, TALL), P(x + 1, y, TALL), P(x + 1, y + 1, TALL), P(x, y + 1, TALL)]; tf.append((n + 3, n + 2, n + 1, n))
            for dx, dy, a, b in ((0, 1, (0, 1), (1, 1)), (0, -1, (1, 0), (0, 0)), (1, 0, (1, 1), (1, 0)), (-1, 0, (0, 0), (0, 1))):
                if cell(x + dx, y + dy): continue
                k = room(x + dx, y + dy); v, f = sides.setdefault(k, ([], [])); n = len(v); v += [P(x + a[0], y + a[1], 0), P(x + b[0], y + b[1], 0), P(x + b[0], y + b[1], TALL), P(x + a[0], y + a[1], TALL)]; f.append((n, n + 1, n + 2, n + 3)); e = .07 # and the rim along the top
                if dy == 1: bx('trim', x - .001, y + 1 - e, TALL - .02, 1.002, e + .03, .05); bx('trim', x, y + 1, 0, 1, .035, .15); fancy = k in ('library', 'suite', 'bar', 'ballroom', 'lobby', 'hall', 'theatre', 'star'); (bx('trim', x, y + 1, .52, 1, .035, .045), bx('trim', x, y + 1, .15, 1, .014, .37, (.75, .75, .75)), bx('trim', x + .1, y + 1, .22, .8, .032, .24)) if fancy else 0
                elif dy == -1: bx('trim', x - .001, y - .03, TALL - .02, 1.002, e + .03, .05)
                elif dx == 1: bx('trim', x + 1 - e, y - .001, TALL - .02, e + .03, 1.002, .05)
                else: bx('trim', x - .03, y - .001, TALL - .02, e + .03, 1.002, .05)
    mesh('top', tv, tf, MAT['top'], smooth=False); [mesh('wall', v, f, pap[k], smooth=False) for k, (v, f) in sides.items()]
    for t in M['things']: globals()[t['kind']](t['x'], t['y'], t['w'], t['h'])
    # rugs and what lies around
    rug(3.4, 7.05, 6.9, 5.5, (.012, .035, .032), (.2, .12, .04), (.09, .012, .014)); rug(6.6, 19.8, 6.2, 4.4, (.075, .008, .012), (.2, .11, .04), (.012, .014, .025)); rug(7.6, 32, 4.2, 3.2, (.05, .007, .014), (.17, .09, .03), (.012, .012, .014), True); rug(23.7, 25., 10.6, 7.6, (.07, .007, .011), (.24, .135, .045), (.012, .012, .016), True); rug(25.2, 5.6, 7.6, 7.2, (.014, .02, .035), (.24, .14, .05), (.07, .008, .012), True)
    [plane(68, y, 2, h, hall, .009) and [bx('brass', a, y, 0, .025, h, .014) for a in (67.98, 69.995)] for y, h in ((6.6, 11.4), (21.2, 13.8))]; rug(62.9, 60.6, 11.2, 7.6, (.008, .014, .04), (.3, .2, .07), (.05, .06, .12), True)
    for x, y in ((3, 8), (10, 22.4), (51, 24.6), (25, 67)): # salt circles
        v = []; [bx('paper', x + .62*math.cos(a) + rr(-.02, .02), y + .2 + .56*math.sin(a) + rr(-.02, .02), .03, rr(.03, .07), rr(.03, .06), .008, (.8, .8, .76), rr(0, 3)) for a in np.linspace(0, 6.28, 90) if not 1.2 < a < 2.2]; [candle(x + .82*math.cos(a), y + .2 + .72*math.sin(a), .02, .9, i != 2) for i, a in enumerate(np.linspace(.4, 6.6, 6)[:-1])]; lamp(x, y + .2, .45, 11, (1, .5, .18), .05)
    for m in M['mirrors']: # tall old mirrors
        x, y = m['x'], math.floor(m['y']); bx('brass', x - .52, y, .06, 1.04, .07, 1.2); bx('trim', x - .47, y + .04, .11, .94, .05, 1.1); bx('silver', x - .4, y + .08, .17, .8, .015, .98); [orb('brass', x + a, y + .06, z, .05) for a in (-.5, .5) for z in (.08, 1.24)]; turned('brass', x, y + .05, 1.24, [(1e-4, 0), (.16, 0), (.12, .06), (.05, .1), (.06, .14), (1e-4, .18)], 20, (1, .3, 1)); light('AREA', P(x, y + .3, .7), 7, (.4, .75, 1), .5, look=P(x, y + 2, 0))
    taken = lambda x, y, r=.4: any(t['x'] - r < x < t['x'] + t['w'] + r and abs(t['y'] - y) < 1.1 for t in M['things']) or any(abs(m['x'] - x) < 1.1 and abs(m['y'] - y) < 1.5 for m in M['mirrors'])
    for x0, w in ((7.4, 2.2), ): panes(x0 - .2, 3, .8, .35, .8, 1, 40) if False else None
    for x, y, w in ((23.2, 3, 2.2), (4.6, 28 - 12 + 0, 0), (53, 18, 1.4), (47.5, 18, 2.6), (45, 18, 1.6), (70.6, 59, .7)): (panes(x, y, w, .3, .88, None, 70) if w else 0)
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            if not cell(x, y) or cell(x, y + 1) or taken(x + .5, y + 1) or (23 <= x <= 25 and y == 2) or (y == 17 and 44 <= x <= 54): continue
            k = room(x, y + 1)
            if x % 4 == 1: # a wall lamp
                bx('brass', x + .47, y + 1, .7, .06, .04, .2); pipe('brass', [(x + .5, y + 1.02, .74), (x + .5, y + 1.14, .72), (x + .5, y + 1.15, .84)], .012, 8); turned('shade', x + .5, y + 1.15, .84, [(.1, 0), (.065, .17)], 20); broken = rr(0, 1) < .12; (lamp(x + .5, y + 1.55, 1.05, 15 if k == 'hall' else 12) if not broken else 0)
            elif x % 4 == 3 and rr(0, 1) < .8 and k not in ('boiler', 'power', 'pool', 'laundry', 'kitchen', 'infirmary', 'cellar', 'crypt', 'garage', 'chapel'): # a dark portrait
                q = rr(-.06, .06); w, h = R.choice([(.7, .56), (.5, .6), (.8, .5)]); bx('brass', x + .5 - w/2, y + 1, .64, w, .05, h); n = N('portrait'); a = n.noise(n.co('World', loc=(x, y, 0)), 5, 6, .6); n.set(Base_Color=n.ramp(a, (.4, (.008, .006, .005)), (.6, (.06, .035, .018)), (.75, (.16, .1, .06))), Roughness=.25); MAT['p%d-%d' % (x, y)] = n.m; bx('p%d-%d' % (x, y), x + .5 - w/2 + .06, y + 1.03, .7, w - .12, .03, h - .12); orb(sets('face', (.24, .17, .12), .5), x + .5, y + 1.062, .64 + h*.6, .062, (1, .12, 1.3)); turned('black', x + .5, y + 1.062, .7, [(.17, 0), (.12, h*.3), (1e-4, h*.42)], 16, (1, .06, 1))
    for x, y in ((18.6, 12), (18.4, 26), (18.6, 34), (39.4, 12), (39.6, 26), (39.4, 42), (58.4, 12), (58.6, 26), (58.4, 42), (10, 55.4), (24, 55.6), (35, 55.4), (46, 55.6), (63, 55.4), (71, 55.6)): lamp(x, y, 1.6, 16, WARM, .3)
    for x, y, e in ((29, 19.5, 18), (23, 38.5, 16), (34, 38.5, 16), (8, 11.6, 14), (11, 37, 12), (32, 49, 12), (26, 47, 12), (52, 36, 14), (49, 48, 14), (7, 48.6, 14), (46, 22.8, 10), (51, 21, 10), (25, 14, 14), (33, 14, 14), (69, 8, 12), (69, 14, 10), (65, 17, 10), (69, 25, 12), (69, 33, 10), (65, 42.4, 14), (72, 44, 12), (65, 51, 10), (70.6, 50, 10), (5, 65, 10), (13, 62, 10), (13.4, 68, 8), (29, 67, 12), (35, 62, 10), (45, 61.6, 12), (50, 67.6, 14), (65, 67, 12), (73, 63.4, 12)): lamp(x, y, 1.8, e, WARM, .4)
    # things people left
    for x, y, n, s in ((12, 11.6, 14, 1.4), (6, 8, 8, 1.3), (18.5, 24, 6, 1.), (39.5, 30, 6, 1.), (8.6, 23.6, 8, 1.2), (24, 33.6, 7, 1.), (34, 46.4, 5, .8), (52, 37.6, 9, 1.1), (27, 14.4, 7, 1.4), (69, 7.6, 12, 1.6), (66, 45.6, 7, 1.), (71.6, 65.4, 10, 1.3), (58.5, 20, 6, 1.), (30, 55.4, 6, 1.2), (52, 55.6, 6, 1.2), (73, 24.6, 6, .8)): papers(x, y, n, s)
    for x, y, r in ((21.2 - 3.9, 23.2, .1), (20 - .75, 41.2, .2), (38.2, 20.9 + 8, .1), (40.1, 38.1 + 4, -.1)): bx('dark', x + .05, y, 0, .5, .75, .2, (1.8, 1.4, 1.2), r); bx('dark', x + .1, y + .1, .2, .42, .55, .17, (1.1, 1.3, 1.6), -r); bx('brass', x + .24, y + .74, .08, .1, .02, .04)
    for x, y in ((17.3, 14.8), (19.6, 31.), (38.35, 16.9), (40.6, 24.8), (24.3, 20.6), (34.6, 18.3), (24.4, 39.6), (33.4, 37.3), (22.6, 15.2), (35.2, 34.3), (14.2, 27 - 3), (43.6, 14.3), (2.5, 38.4), (53, 38.3), (57.4, 16.8), (59.6, 33.4), (57.4, 41), (4.5, 54.4), (21.6, 56.6), (37, 54.4), (56, 56.6), (72.4, 54.5), (16.6, 64.6), (19.4, 63.4), (37.4, 63.4), (41, 64.6), (56.6, 64.6), (59.8, 63.4), (62.5, 25), (74.5, 27), (74.5, 8), (22.5, 68), (30, 62), (35.4, 60.2), (66.8, 68.3)): candles(x, y, .012, 5, .2, 1.1, 11)
    for x, y in ((5, 24), (14.4, 37.6), (18, 9), (40.4, 45), (23, 44), (44, 40.6 + 1.8), (30, 34.2), (47, 27.2)): [bottle(x + rr(-.3, .3), y + rr(-.2, .2), 0) for _ in range(R.randint(1, 3))]
    for x, y, n, s, cs in ((29, 10, 150, 4.6, [(.16, .008, .014), (.09, .005, .01)]), (50, 23, 170, 4.6, [(.09, .05, .012), (.05, .045, .015), (.1, .03, .008)]), (9, 22, 26, 2., [(.4, .38, .33)]), (49, 9, 26, 5., [(.07, .05, .015)]), (46, 41.6, 10, 1.5, [(.4, .38, .33)]), (69, 28, 120, 6., [(.16, .008, .014), (.3, .28, .24), (.09, .005, .01)]), (29, 64, 90, 6., [(.09, .05, .012), (.05, .045, .015)])): # petals, leaves and feathers
        for i in range(n):
            a, q = rr(0, 6.3), s*math.sqrt(rr(.02, 1)); u, v = x + q*math.cos(a), y + q*math.sin(a)*.85
            if 0 <= v < H and 0 <= u < W and M['cells'][int(v)][int(u)] == 0: bx('petal', u, v, .036 if x == 29 else .012, rr(.035, .075), rr(.03, .05), .003, tuple(k*rr(.6, 1.3) for k in R.choice(cs)), rr(0, 3))
    for pts in ([(46.5, 32), (46.8, 33.6), (45.4, 34.3), (45.9, 35.1)], [(49, 32), (49.4, 33.4), (51.4, 34.2), (52.6, 36.8), (50.6, 38.4)], [(52, 32.2), (51.4, 33.4), (48.6, 35.3), (47.9, 36.2)], [(23.6, 43.2), (24.4, 45.4), (27.6, 46.6), (31, 45.6)], [(62.9, 3.9), (62.6, 6.4), (64.8, 7.2), (67, 6.4)], [(47, 60), (47.6, 61.2), (50.4, 61.6), (52.4, 61)]): # cables on the floor
        q = np.array(pts, float); t = np.linspace(0, len(q) - 1, 40); c = [np.interp(t, range(len(q)), q[:, k]) for k in (0, 1)]; ker = np.ones(7)/7; c = [np.convolve(np.pad(k, 3, 'edge'), ker, 'valid') for k in c]; pipe('black', [(a, b, .025) for a, b in zip(*c)], .024, 8)
    st = N('stain'); a = st.noise(st.co('Object'), 2.6, 9, .72, .4); g = st.n('TexGradient', gradient_type='SPHERICAL'); st.l(st.n('TexCoord').outputs['Object'], g.inputs[0]); st.set(Base_Color=(.012, .0016, .0016), Roughness=.75, Specular_IOR_Level=.15, Alpha=st.ramp(st.math('MULTIPLY', a, g.outputs[0]), (.16, 0.), (.24, .82)))
    for x, y, s in ((18.4, 21.8, 1.2), (39.6, 34, 1.1), (30.4, 37.9, 1.2), (10.6, 11.7, 1.), (47, 47, 1.3), (33.2, 25.5, .9), (8.6, 45, 1.1), (27, 48, 1.4), (58.4, 30, 1.2), (69, 45.8, 1.), (40, 55.4, 1.2), (30, 66.6, 1.3), (66, 8, .9), (18.4, 64, 1.)): o = plane(-1, -1, 2, 2, st.m); o.location = P(x, y, .03); o.scale = (s, s*.8, 1); o.rotation_euler[2] = rr(0, 6)
    for i in range(26): # broken glass and plaster
        x, y = R.choice([(24.5, 5), (47, 19.6), (54, 19.4), (18.4, 40), (39, 20), (13, 44), (65, 23.6), (71.6, 40), (58, 48)]); bx('silver', x + rr(-.8, .8), y + rr(-.3, .6), .012, rr(.03, .1), rr(.02, .07), .004, rz=rr(0, 3))
    for b in B.values(): b.done()
    world((.045, .06, .085), .75); light('SUN', (0, 0, 9), .36, (.62, .74, 1), .6, rot=(-.45, -.35, 0))
    print('lamps', len(LAMPS))

TH = math.atan(.62) # the camera looks this far from straight down, so that one metre of height is .62 tiles in the picture
def part(i, j, n=8, px=64, k=1.2, pad=.35, samples=56):
    """tiles of the picture; every part is a little bigger than needed and cut afterwards"""
    s = bpy.context.scene; s.cycles.samples = samples; w, h = W/n, H/n; cx, cy = (i + .5)*w, (j + .5)*h; aim = Vector(P(cx, cy)); back = Vector((0, -math.sin(TH), math.cos(TH))); ww, hh = w + 2*pad, (h + 2*pad)*math.cos(TH); a, b = round(ww*px*k), round(hh*px*k); camera(aim + back*30, aim, a, b, ortho=max(ww, hh)); s.camera.data.clip_end = 80; s.render.film_transparent = False; s.view_settings.exposure = 1.75; shoot(OUT + f'map-{i}-{j}.png')
if __name__ == '__main__' and sys.argv[1] == 'part':
    fresh(); bpy.context.scene.view_settings.look = 'AgX - Medium High Contrast'; build(); n = int(sys.argv[4]) if len(sys.argv) > 4 else 8; k = float(sys.argv[5]) if len(sys.argv) > 5 else 1.2; q = int(sys.argv[6]) if len(sys.argv) > 6 else 56
    for a in sys.argv[2].split(','):
        for b in sys.argv[3].split(','):
            if not os.path.exists(OUT + f'map-{a}-{b}.png') or os.environ.get('AGAIN'): part(int(a), int(b), n, k=k, samples=q)
