"""The Hollow itself: too tall, too thin, in black rags. python foe.py still | sheet"""
from guest import *

class Foe(Guest):
    def __init__(self):
        self.kind = 9; self.h = h = Human('male'); self.parts = []; self.tint = (.02, .02, .02)
        for b, k in (('neck01', 1.3), ('neck02', 1.3), ('upperarm01', 1.2), ('upperarm02', 1.2), ('lowerarm01', 1.3), ('lowerarm02', 1.3), ('upperleg01', 1.12), ('upperleg02', 1.12), ('lowerleg01', 1.16), ('lowerleg02', 1.16), *[(f'finger{i}-{j}', 2.7) for i in range(1, 6) for j in (1, 2, 3)]):
            for q in ([b] if b in h.order else [b + '.L', b + '.R']): self.longer(q, k)
        low = h.v[h.ids('body')][:, 2].min(); up = np.array([0, 0, -low]); h.v += up; [t.__setitem__(b, t[b] + up) for t in (h.head, h.tail) for b in t]
        self.skin = self.dead(); self.wool = self.rag(); self.porc = self.face(); self.body()
    def longer(self, b, k):
        h = self.h; kids = {b}; [kids.add(q) for q in h.order if h.parent[q] in kids]; a, z = h.head[b].copy(), h.tail[b].copy(); u = z - a; L2 = u @ u; own = h.w[:, h.order.index(b)]; rest = h.w[:, [h.order.index(q) for q in kids if q != b]].sum(1) if len(kids) > 1 else 0*own
        t = np.clip(((h.v - a) @ u)/L2, 0, 1); h.v += ((k-1)*(own*t + rest))[:, None]*u; h.tail[b] = a + u*k
        for q in kids - {b}: h.head[q] = h.head[q] + u*(k-1); h.tail[q] = h.tail[q] + u*(k-1)
    def dead(self): n = N('dead'); co = n.co('Object'); a = n.noise(co, 24, 8, .7); return n.set(Base_Color=n.ramp(a, (.3, (.02, .018, .019)), (.6, (.11, .1, .095)), (.8, (.24, .21, .19))), Roughness=.42).bump(a, .6, .006).m
    def rag(self):
        n = N('rag'); co = n.co('Object'); a = n.noise(co, 8, 8, .7); s = n.noise(n.co('Object', (26, 26, 1.6)), 1., 5, .7); z = n.n('SeparateXYZ'); n.l(co, z.inputs[0]); hem = n.math('SUBTRACT', n.math('MULTIPLY', n.math('SUBTRACT', .66, z.outputs[2]), 1.35), 0.); cut = n.math('GREATER_THAN', n.math('ADD', s, n.math('MULTIPLY', a, .12)), n.math('ADD', hem, .1)); n.set(Base_Color=n.ramp(a, (.3, (.004, .004, .005)), (.8, (.022, .02, .022))), Roughness=.7, Sheen_Weight=.3, Alpha=cut); return n.bump(a, .5, .01).m
    def face(self):
        n = N('face'); co = n.co('Object'); a = n.noise(co, 9, 8, .7); paint = n.n('VertexColor', layer_name='paint'); base = n.mix(n.ramp(a, (.38, 0.), (.7, .8)), (.82, .79, .72), (.3, .27, .23)); base = n.mix(paint.outputs[1], base, paint.outputs[0])
        v = n.n('TexVoronoi', feature='DISTANCE_TO_EDGE', i_Scale=13.); w = n.n('VectorMath', operation='ADD'); q = n.n('TexNoise', i_Scale=11.); n.l(co, q.inputs['Vector']); n.l(co, w.inputs[0]); s = n.n('VectorMath', operation='SCALE'); s.inputs['Scale'].default_value = .08; n.l(q.outputs[1], s.inputs[0]); n.l(s.outputs[0], w.inputs[1]); n.l(w.outputs[0], v.inputs['Vector']); crack = n.ramp(v.outputs[0], (0., 1.), (.02, 0.))
        n.set(Base_Color=n.mix(crack, base, (.01, .005, .005)), Roughness=.3, Coat_Weight=.4, Emission_Color=(1, .06, .02), Emission_Strength=0.); return n.bump(n.math('SUBTRACT', 0., crack), .7, .003).m
    def body(self):
        h = self.h
        self.surface('body', lambda p: True, -.004, self.skin, 'skin', 1)
        low = h.head['spine05'][2] - .06
        self.surface('helper-tights', lambda p: p[2] > low and abs(p[0]) < .42, lambda v: .012 + .01*np.sin(v[:, 0]*70)*np.sin(v[:, 2]*40), self.wool, 'coat', 2, solid=.004)
        z0 = self.waist = h.head['spine05'][2] + .13; self.skirt(z0); self.shawl(); self.mask(cut=lambda x, z: not (x > .02 + .018*math.sin(z*70) and z > self.eye + .012 - (x - .03)*.9)); e = (h.head['eye.L'] + h.head['eye.R'])/2
        for s in (1, -1): v, f = self.raw(ball('spark', .0034, (0, 0, 0), None, n=12)); self.add('spark', v + np.array([s*abs(h.head['eye.L'][0]), e[1] - .008, e[2]]), f, glow('spark', (1, .1, .03), 45.), 'head')
        rnd = random.Random(4) # strands of hair, or something like it
        for i in range(46):
            a = rnd.uniform(-.35, math.pi + .35); top = h.v[h.ids('body')][:, 2].max(); L = rnd.uniform(.28, .62); q = np.linspace(0, 1, 14); r = .02 + .085*np.sin(np.minimum(q*2.4, math.pi/2)); p = np.stack([np.cos(a)*r*(1 + .2*np.sin(q*7 + i)*q), h.head['head'][1] - .01 + np.sin(a)*r*1.15, top + .012 - .02*q - L*q**1.4 + .0*q], 1); v, f = self.raw(tube('hair', p, rnd.uniform(.004, .011), None, 5, taper=(1 - q)**.5 + .05)); k = np.clip((v[:, 2] - (top - .34))/.12, 0, 1)[:, None]; self.add('hair', v, f, self.skin, self.one('head', len(v))*k + self.one('spine01', len(v))*(1-k))
    @property
    def eye(self): return (self.h.head['eye.L'][2] + self.h.head['eye.R'][2])/2
    def ring(self, z, grow=.03): return super().ring(z, grow)
    def skirt(self, top, n=80, rows=30):
        c, a, b = self.ring(top, .03); P = []; hem = .02
        for i in range(rows):
            q = i/(rows-1); z = top + .03 + (hem - top)*q
            P.append([(c[0] + math.cos(t)*(a + .27*q**.75)*(1 + (.07*math.sin(8*t) + .04*math.sin(19*t))*q), c[1] + math.sin(t)*(b + .32*q**.75)*(1 + (.07*math.sin(8*t) + .04*math.sin(19*t))*q), z) for t in np.linspace(-math.pi/2 + .1 + .12*q, 1.5*math.pi - .1 - .12*q, n)])
        P = np.array(P); f = [(i*n + j, i*n + j + 1, (i+1)*n + j + 1, (i+1)*n + j) for i in range(rows-1) for j in range(n-1)]; v = P.reshape(-1, 3); w = self.near(v); fall = np.clip((top - v[:, 2])/.5, 0, 1)[:, None]*.35; w = w*(1 - fall) + self.one('root', len(v))*fall
        self.sk = self.add('skirt', v, f, self.wool, w); g = self.sk.vertex_groups.new(name='pin'); g.add(list(range(n*2)), 1., 'REPLACE')
    def shawl(self):
        nk = self.h.head['neck01']; rows = [[(math.cos(t)*(.075 + .19*q**.6)*(1 + .06*math.sin(9*t + 4*q)*q), nk[1] + .01 + math.sin(t)*(.075 + .11*q**.6)*(1 + .06*math.sin(9*t)*q), nk[2] + .05 - .05*q**.5 - (.46 + .12*math.sin(5*t) + .07*math.sin(13*t))*q**1.8) for t in np.linspace(-math.pi/2 + .02, 1.5*math.pi - .02, 90)] for q in np.linspace(0, 1, 14)]; P = np.array(rows); n = 90; f = [(i*n + j, i*n + j + 1, (i+1)*n + j + 1, (i+1)*n + j) for i in range(13) for j in range(n-1)]; v = P.reshape(-1, 3); m = cloth('shawl', (.008, .008, .009), .75, .4); self.add('shawl', v, f, m, self.near(v)*.4 + self.one('spine01', len(v))*.6, sub=1, solid=.004)

def prowl(p, idle=False):
    t = {'spine05': [(X, 5)], 'spine03': [(X, 10)], 'spine01': [(X, 10)], 'neck01': [(X, 10)], 'head': [(X, -34), (Y, 11)]}; k = 0 if idle else 1
    for s, sg, q in (('L', 1, p), ('R', -1, p + .5)):
        a = -24*S(q)*k; t['upperleg01.' + s] = [(Y, sg*6), (X, a - 9)]; t['lowerleg01.' + s] = [(X, 12 + 34*k*max(0, S(q + .22))**1.5)]; t['foot.' + s] = [(X, -a*.35)]
        t['upperarm01.' + s] = [(Y, sg*20), (X, -30 + 9*S(q)*k)]; t['lowerarm01.' + s] = [(X, -46 - 7*S(q)*k)]; t['wrist.' + s] = [(X, 38)]
        for i in range(2, 6): t[f'finger{i}-1.{s}'] = [(X, -12 - 5*i)]; t[f'finger{i}-2.{s}'] = [(X, 26)]
    t['root'] = [(Z, 7*S(p + .25)*k)]; t['spine02'] = [(Z, -10*S(p + .25)*k)]; return t, (0, .06, -.05 + .03*abs(S(p + .25))*k)
def foe_cycle(g): P = [prowl(i/8) for i in range(8)]; I = [prowl(0, True)]; return list(zip(P + I, simulate(g, P, name='foe-walk-b', wind=.35) + simulate(g, I, 14, name='foe-stand-b', wind=.1)))

if __name__ == '__main__' and sys.argv[1] == 'still':
    s = fresh(samples=48); world((.02, .025, .035), .8); g = Foe(); C = foe_cycle(g); t, c = C[2]; g.set(*t); skirt_to(g, c)
    light('AREA', (-1.6, -2.6, 3.6), 90, (.9, .95, 1), 1., look=(0, 0, 1.4)); light('AREA', (2.4, 2.2, 3), 260, (.5, .72, 1), 1., look=(0, 0, 1.4)); light('AREA', (-2.4, 2, 1.8), 160, (1, .16, .08), .8, look=(0, 0, 1.3)); mesh('floor', [(-4, -4, 0), (4, -4, 0), (4, 4, 0), (-4, 4, 0)], [(0, 1, 2, 3)], plain('fl', (.03, .03, .032), .35)); s.render.film_transparent = False
    camera((1.1, -4.8, 1.4), (0.0, -.1, 1.02), 560, 860, lens=58); shoot(OUT + 'still-foe.png'); camera((.3, -2.1, 1.95), (0, -.15, 1.78), 560, 560, lens=80); shoot(OUT + 'face-foe.png')
if __name__ == '__main__' and sys.argv[1] == 'sheet':
    rows = [int(q) for q in (sys.argv[2] if len(sys.argv) > 2 else '01234')]; cols = [int(q) for q in (sys.argv[3] if len(sys.argv) > 3 else '012345678')]
    s = fresh(samples=40); g = Foe(); C = foe_cycle(g); studio(); world((.07, .08, .1), 1.); light('AREA', (0, 3.5, 2.4), 200, (.6, .75, 1), 1.5, look=(0, 0, 1.2)); sprite_camera(176, 224, 190, 78); man = link(bpy.data.objects.new('man', None))
    for o, v, w in g.parts: o.parent = man
    for i in cols:
        t, c = C[i]; g.set(*t); skirt_to(g, c)
        for r in rows: man.rotation_euler[2] = math.radians(45*r); shoot(OUT + f'foe-{r}-{i}.png')
