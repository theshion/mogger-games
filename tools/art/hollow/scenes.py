"""Pictures for the cover, the cards and the small games. python scenes.py <name> ... (see the bottom for the names)"""
import hotel as T
from hotel import *
from foe import Foe, prowl, foe_cycle
from guest import Guest, walk, cycle, skirt_to, masked, X, Y, Z, FW, FH
PC = dict(red=(.21, .012, .014), blue=(.03, .06, .19), gold=(.33, .17, .025), plum=(.1, .025, .13), green=(.02, .1, .07), rose=(.28, .06, .1), olive=(.12, .13, .025), rust=(.3, .085, .015), ice=(.12, .22, .3), brown=(.12, .065, .03), bone=(.42, .39, .32), slate=(.07, .08, .1))

def corridor(length=30, half=1.55, high=2.9, seed=3, dead=(), ceil=True, blue=60.):
    """a long hall going away along +Y"""
    r = random.Random(seed); wall = paper('w-cor', (.05, .012, .012), (.17, .085, .03), 4.6); floor = planks('cor-floor', (.07, .034, .02), .12, 1.5); run = carpet('cor-run', (.12, .006, .01), (.25, .12, .03), (.01, .01, .012), 2.)
    T.plane(-half, -length, 2*half, length + 4, floor); T.plane(-half + .38, -length, 2*half - .76, length + 4, run, .008); [bx('brass', s*(half - .4) - .015, -length, 0, .03, length + 4, .014) for s in (1, -1)]
    if ceil: mesh('ceil', [(-half, -4, high), (half, -4, high), (half, length, high), (-half, length, high)], [(0, 1, 2, 3)], MAT['plaster'], smooth=False)
    for s in (1, -1):
        x = s*half; mesh('wall', [(x, -4, 0), (x, length, 0), (x, length, high), (x, -4, high)], [(0, 1, 2, 3)], wall, smooth=False); f = lambda y, z, l, d, hh, k='trim', c=(1, 1, 1): bx(k, x - (d if s > 0 else 0), -y - l, z, d, l, hh, c)
        f(-4, 0, length + 4, .05, .2); f(-4, .98, length + 4, .06, .07); f(-4, .2, length + 4, .02, .78, 'trim', (.8, .8, .8)); f(-4, high - .16, length + 4, .09, .16)
        for i in range(int((length + 3)/3.2)):
            y = i*3.2 - 2.4 + (0 if s > 0 else 1.6); f(y - .62, 0, 1.24, .1, 2.24); f(y - .5, 0, 1., .13, 2.1, 'dark', (2.2, 1.6, 1.3)); [f(y + a, z, .36, .155, hh, 'trim', (1.2, 1, .9)) for a in (-.42, .06) for z, hh in ((.2, .7), (1.05, .85))]; orb('brass', x - s*.17, -(y + (.4 if s > 0 else -.4)), 1., .035); f(y - .12, 1.98 - .3, .24, .165, .1, 'brass')
            for a in range(3): f(y + .72 + a*.6 if a < 2 else y - .66, .3, .46, .035, .56, 'trim', (1.25, 1.1, 1.)) if a < 2 else None
            yl = y + 1.6; k = (i, s)
            f(yl - .05, 1.62, .1, .04, .3, 'brass'); pipe('brass', [(x - s*.03, -yl, 1.66), (x - s*.16, -yl, 1.64), (x - s*.17, -yl, 1.76)], .014, 8)
            on = r.random() > .3 and k not in dead; turned('shade' if on else 'cold', x - s*.17, -yl, 1.76, [(.11, 0), (.075, .2)], 24)
            if on: light('POINT', (x - s*.32, yl, 1.95), r.uniform(9, 17), WARM, .07)
            f(yl + .42, 1.35, .5, .04, .62, 'brass') if r.random() < .5 else None
    mesh('end', [(-half, length, 0), (half, length, 0), (half, length, high), (-half, length, high)], [(0, 1, 2, 3)], wall, smooth=False)
    if blue: bx('moon', -.42, -length + .05, .9, .84, .03, 1.5); [bx('dark', a, -length + .08, .9, .04, .03, 1.5) for a in (-.44, -.02, .4)]; [bx('dark', -.44, -length + .08, z, .88, .03, .04) for z in (.88, 1.62, 2.38)]; light('AREA', (0, length - .3, 1.7), blue, (.4, .62, 1), 1., look=(0, 0, .4))
def ready(samples=90, exposure=1.2):
    s = fresh(samples=samples); T.materials(); BEV.update(petal=0); MAT['cold'] = plain('cold', (.1, .08, .06), .8); MAT['iron2'] = plain('iron2', (.05, .048, .045), .45, .9); MAT['petal'] = painted('petal', .8, .3); B.clear(); world((.02, .028, .04), .5); s.render.film_transparent = False; s.view_settings.exposure = exposure; s.cycles.max_bounces = 7; return s
def finish(): [b.done() for b in B.values()]
def haze(d=.03, c=(.6, .7, .85), box_=((-1.6, -4, 0), (1.6, 30, 2.9))):
    n = N('haze'); v = n.n('VolumePrincipled'); v.inputs['Density'].default_value = d; v.inputs['Color'].default_value = (*c, 1); n.l(v.outputs[0], n.out.inputs['Volume']); n.t.nodes.remove(n.b); (a, b, e), (f, g, h) = box_; o = mesh('haze', [(x, y, z) for x in (a, f) for y in (b, g) for z in (e, h)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], n.m, smooth=False); bpy.context.scene.cycles.volume_step_rate = 4; bpy.context.scene.cycles.volume_bounces = 0
def person(k, at, turn=0., color=None, frame=8, lit=11., head=(-6, 0), scale=1., change=None):
    g = Guest(k, tint=PC[color] if color else (.62, .62, .63)); C = cycle(g, k); (t, m), c = C[frame]; t = dict(t); t['head'] = [(X, head[0]), (Z, head[1])]; t.update(change or {}); g.set(t, m); skirt_to(g, c); man = link(bpy.data.objects.new('man', None)); man.location = at; man.rotation_euler[2] = math.radians(turn); man.scale = (scale,)*3
    for o, v, w in g.parts: o.parent = man
    if lit:
        old = bpy.data.objects.get('lamp')
        if old: old.name = 'lamp-old'
        g.lantern(lit).parent = man
    return g, man
def worn(m): # the robe from near: black, without a shine, full of folds
    t = m.node_tree; b = next(q for q in t.nodes if q.type == 'BSDF_PRINCIPLED'); b.inputs['Sheen Weight'].default_value = .04; b.inputs['Specular IOR Level'].default_value = .18; b.inputs['Roughness'].default_value = .85
    co = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (13, 13, 1.7); nz = t.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.; nz.inputs['Detail'].default_value = 7; nz.inputs['Roughness'].default_value = .62; nz.inputs['Distortion'].default_value = .7
    bp = t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 1.; bp.inputs['Distance'].default_value = .035; t.links.new(co.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], nz.inputs[0]); t.links.new(nz.outputs[0], bp.inputs['Height'])
    old = b.inputs['Normal'].links
    if old: t.links.new(old[0].from_socket, bp.inputs['Normal'])
    t.links.new(bp.outputs[0], b.inputs['Normal'])
def foe(at, turn=0., frame=2, scale=1., change=None):
    g = Foe(); worn(bpy.data.materials['rag']); C = foe_cycle(g); (t, m), c = C[frame]; t = dict(t); t.update(change or {}); g.set(t, m); skirt_to(g, c); man = link(bpy.data.objects.new('foe', None)); man.location = at; man.rotation_euler[2] = math.radians(turn); man.scale = (scale,)*3
    for o, v, w in g.parts: o.parent = man
    return g, man

REACH = {'upperarm01.L': [(Y, 6), (X, -62)], 'lowerarm01.L': [(X, -28)], 'upperarm01.R': [(Y, -2), (X, -78)], 'lowerarm01.R': [(X, -22)], 'wrist.L': [(X, 10)], 'wrist.R': [(X, 4)], 'head': [(X, -30), (Y, 16)]}
def cover(): # four guests have found it
    ready(110, 1.05); corridor(34, dead={(1, 1), (2, 1), (2, -1), (3, 1), (3, -1), (5, 1), (5, -1), (6, 1), (6, -1), (4, -1)}, blue=20); [person(*a, **k) for a, k in ((((0), (-.98, .35, 0), 196), dict(color='red', frame=8, lit=9)), ((1, (-.36, 1.25, 0), 186), dict(color='gold', frame=8, lit=9)), ((2, (.98, .15, 0), 164), dict(color='blue', frame=8, lit=9)), ((3, (.5, 1.5, 0), 172), dict(color='olive', frame=8, lit=9)))]
    foe((.04, 4.7, 0), 0, 8, 1.34, {'upperarm01.L': [(Y, 16), (X, -34)], 'upperarm01.R': [(Y, -16), (X, -26)], 'head': [(X, -34), (Y, 15)]}); light('AREA', (0, 7.4, 2.6), 190, (1, .07, .035), 1.2, look=(0, 4.7, 1.7)); light('AREA', (-.5, 3.1, 2.8), 26, (.85, .92, 1), .3, look=(.04, 4.6, 2.15)); light('AREA', (0, -2.2, 2.6), 9, (1, .74, .5), 1.4, look=(0, .8, 1.1)); haze(.02); finish()
    camera((-.04, -3.1, 1.34), (.02, 4, 1.5), 1280, 720, lens=36, dof=6.6, fstop=2.8); shoot(OUT + 'cover.png')
def tile():
    ready(110, 1.15); corridor(30, dead={(0, 1), (0, -1), (1, 1), (2, -1)}); foe((.62, .9, 0), -14, 8, 1.1, {'head': [(X, -30), (Y, 12)]}); person(0, (-.55, 6.2, 0), 6, 'red', 8, 14); light('AREA', (-.4, -.9, 2.6), 26, (.85, .92, 1), .35, look=(.62, .8, 1.85)); light('AREA', (1.4, 2.2, 2.4), 55, (1, .06, .03), .4, look=(.62, .9, 1.8)); haze(.014); finish(); camera((-.2, -2.3, 1.6), (.05, 1., 1.66), 1040, 440, lens=50, dof=3., fstop=2.); shoot(OUT + 'tile.png')
def tall():
    ready(80, 1.2); corridor(34, dead={(1, 1), (2, 1), (3, -1), (5, 1), (5, -1)}); foe((0, 13, 0), 0, 8, 1.15); light('AREA', (0, 17, 2.7), 160, (1, .2, .12), 1.6, look=(0, 13, 1.4)); haze(.035); finish(); camera((0, -3.4, 1.35), (0, 13, 1.5), 585, 1170, lens=42); shoot(OUT + 'tall.png')
def busts(ks=(0, 1, 2, 3)): # the four kinds of guests, cut out, with a mask for the colour of the player
    for k in ks:
        s = ready(110, .55); s.render.film_transparent = True; g, man = person(k, (0, 0, 0), [16, -14, 12, 24][k], None, 8, 0, (-5 if k != 1 else -10, [6, -8, 4, 0][k])); light('AREA', (-1.5, -1.9, 2.5), 95, (1, .82, .62), .7, look=(0, 0, 1.55)); light('AREA', (1.7, .9, 2.2), 130, (.5, .7, 1), .6, look=(0, 0, 1.5)); light('AREA', (1.2, -1.8, .7), 13, (1, .3, .15), .8, look=(0, 0, 1.4)); finish(); top = [1.86, 1.76, 1.98, 1.86][k]
        camera((0, -3.6, 1.62), (0, 0, top - .33), 600, 760, lens=172 if k != 1 else 160); shoot(OUT + f'bust{k}.png'); masked(None, g.wool, OUT + f'bust{k}m.png')
def role_hollow():
    ready(130, 1.); corridor(20, dead={(0, 1), (0, -1), (1, -1), (1, 1), (2, 1), (2, -1), (4, 1)}); foe((0, 1., 0), 8, 8, 1.1, {'head': [(X, -30), (Y, 13)]}); light('AREA', (-1.1, -.6, 2.7), 34, (.85, .92, 1), .35, look=(0, .8, 1.9)); light('AREA', (1.15, 2.2, 2.4), 60, (1, .06, .03), .4, look=(0, 1, 1.8)); haze(.009); finish(); camera((.14, -2.1, 1.66), (.02, 1, 1.66), 720, 900, lens=92, dof=2.75, fstop=2.); shoot(OUT + 'p-hollow.png')
def taken():
    ready(130, 1.); corridor(20, dead={(0, 1), (0, -1), (1, -1), (1, 1), (2, 1), (2, -1), (3, 1)}); foe((0, .15, 0), 0, 2, 1.15, REACH); light('AREA', (.45, -1.9, 2.5), 17, (.9, .95, 1), .25, look=(0, 0, 1.8)); light('AREA', (-1.1, 1.6, 2.4), 70, (1, .05, .03), .4, look=(0, .1, 1.7)); haze(.008); finish(); camera((.05, -1.12, 1.66), (.0, .1, 1.79), 720, 1280, lens=38, dof=.95, fstop=2.4); shoot(OUT + 'p-taken.png')
def role_guest():
    ready(130, 1.35); corridor(24, dead={(1, 1), (3, -1), (2, 1)}); person(0, (-.1, 0, 0), 14, 'slate', 1, 16, (-4, 14)); foe((.75, 8.6, 0), 0, 8, 1.1); light('AREA', (.6, 11, 2.6), 60, (1, .14, .08), .8, look=(.7, 8.6, 1.5)); light('AREA', (-1.2, -1.8, 2.6), 34, (1, .8, .6), .5, look=(0, 0, 1.4)); haze(.03); finish(); camera((.18, -2.75, 1.42), (.06, 0, 1.32), 720, 900, lens=52, dof=2.75, fstop=1.8); shoot(OUT + 'p-guest.png')
def role_lamp():
    ready(130, 1.3); corridor(24, dead={(0, 1), (0, -1), (1, 1), (1, -1), (2, 1), (2, -1), (3, 1), (3, -1), (4, 1), (4, -1)}, blue=30); person(2, (.1, 0, 0), -10, 'brown', 8, 42, (-2, -10), change={'upperarm01.L': [(Y, 22), (X, -66)], 'lowerarm01.L': [(X, -58)], 'wrist.L': [(X, 34)]}); light('AREA', (-1.3, 1.6, 2.4), 40, (.45, .65, 1), .5, look=(0, 0, 1.5)); light('AREA', (.75, -.95, 1.45), 11, (1, .66, .34), .25, look=(.08, 0, 1.58)); haze(.026); finish(); camera((.1, -2.6, 1.5), (.12, 0, 1.44), 720, 900, lens=56, dof=2.5, fstop=1.8); shoot(OUT + 'p-lamp.png')
def ghostly(objs, c=(.55, .8, 1.), k=.9):
    n = N('spirit'); lw = n.n('LayerWeight', i_Blend=.35); g = n.n('NewGeometry'); s = n.n('SeparateXYZ'); n.l(g.outputs['Position'], s.inputs[0]); fade = n.ramp(n.math('MULTIPLY', s.outputs[2], .6), (.12, 0.), (.62, 1.)); a = n.math('MULTIPLY', n.ramp(lw.outputs['Facing'], (.0, .06), (1., .75)), fade); n.set(Base_Color=(0, 0, 0), Emission_Color=c, Emission_Strength=k, Alpha=a, Roughness=1.)
    for o in objs:
        if o.name.split('.')[0] not in ('mask', 'beak'): o.data.materials[0] = n.m # only the mask stays solid
def role_medium():
    ready(130, 1.35); corridor(24, dead={(0, 1), (1, -1), (2, 1), (2, -1)}); person(1, (-.24, 0, 0), 12, 'plum', 8, 14, (-8, 4)); g, m = person(0, (.52, 1.3, .06), -10, None, 8, 0, (4, 10)); ghostly([o for o, v, w in g.parts], k=.34); light('POINT', (.5, .9, 1.4), 7, (.5, .78, 1), .3); light('AREA', (-1.2, -1.8, 2.3), 26, (1, .8, .6), .5, look=(-.2, 0, 1.3)); haze(.03); finish(); camera((.1, -2.7, 1.46), (.08, 0, 1.34), 720, 900, lens=54, dof=2.9, fstop=2.4); shoot(OUT + 'p-medium.png')
def role_ghost():
    ready(130, 1.4); corridor(24, dead={(0, 1), (1, 1), (1, -1), (2, 1)}); g, m = person(1, (0, 0, .1), 10, None, 8, 0, (-8, 8)); ghostly([o for o, v, w in g.parts], k=.3); light('POINT', (0, -.2, 1.2), 7, (.5, .78, 1), .4); light('AREA', (-.8, -1.6, 2.3), 16, (.7, .85, 1), .4, look=(0, 0, 1.6)); haze(.02); finish(); camera((.1, -2.9, 1.42), (0, 0, 1.3), 720, 900, lens=52, dof=2.9, fstop=2.4); shoot(OUT + 'p-ghost.png')
def bodies(ks=(0, 1, 2, 3)):
    from guest import simulate, studio, TILT, PPM
    for k in ks:
        s = fresh(samples=48); g = Guest(k); t, m = walk(0, True); t = dict(t); t.update({'upperarm01.L': [(Y, 4), (X, -8)], 'lowerarm01.L': [(Z, 40)], 'wrist.L': [], 'upperarm01.R': [(Y, 34), (X, 4)], 'lowerarm01.R': [(Z, -20)], 'head': [(Z, 34 if k % 2 else -30), (X, 4)], 'neck01': [(Y, 8)], 'upperleg01.L': [(Y, -8)], 'upperleg01.R': [(Y, -12), (X, -10)], 'lowerleg01.R': [(X, 46)], 'lowerleg01.L': [(X, 6)], 'spine03': [], 'spine02': [(Y, 7)]}); s.gravity = (0, 9.81, 0); c = simulate(g, [(t, (0, 0, 0))], 16, name=f'fallen{k}', wind=0, wall=.17)[0]; s.gravity = (0, 0, -9.81); g.set(t); skirt_to(g, c); man = link(bpy.data.objects.new('man', None)); hat = [o for o, v, w in g.parts if o.name.split('.')[0] in ('hat', 'band', 'feather')]
        for o, v, w in g.parts: o.parent = man
        man.rotation_euler = (-math.pi/2, 0, math.radians([68, 112, 76, 104][k])); man.location = (0, 0, .17); off = {68: (-.86, .1, 0)}
        if hat: # the hat lies beside
            z = np.mean([v.mean(0) for o, v, w in g.parts if o in hat], 0)
            for o, v, w in g.parts:
                if o in hat: o.parent = None; o.data.vertices.foreach_set('co', (v - z).astype(np.float32).ravel()); o.data.update(); a = math.radians([68, 112, 76, 104][k]); o.location = (-math.sin(a)*1.2 + .25, math.cos(a)*.6 + .46, .1); o.rotation_euler = (.5, .35, .8)
        bpy.context.view_layer.update(); q = np.concatenate([np.array([o.matrix_world @ u.co for u in o.data.vertices]) for o, v, w in g.parts if o not in hat]); mid = (q.min(0) + q.max(0))/2; man.location.x -= mid[0]; man.location.y -= mid[1] # the body in the middle of the picture
        for o in hat: o.location.x, o.location.y = [(.72, .42), (.7, -.4), (.74, .4), (0, 0)][k]
        n = N('pool'); a = n.noise(n.co('Object'), 1.6, 8, .65, .5); gr = n.n('TexGradient', gradient_type='SPHERICAL'); n.l(n.n('TexCoord').outputs['Object'], gr.inputs[0]); n.set(Base_Color=(.004, .0006, .0008), Roughness=.9, Specular_IOR_Level=.1, Alpha=n.ramp(n.math('MULTIPLY', a, gr.outputs[0]), (.1, 0.), (.2, .9))); o = mesh('pool', [(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [(0, 1, 2, 3)], n.m, smooth=False); o.scale = (1.15, .8, 1); o.location = (0, 0, .003)
        studio(); tl = math.radians(50); w, h = 208, 144; aim = Vector((0, 0, .1)); camera(aim + Vector((0, -math.cos(tl), math.sin(tl)))*8, aim, w*2, h*2, ortho=w/PPM); shoot(OUT + f'body{k}.png'); masked(None, g.wool, OUT + f'body{k}m.png')

# ---------------------------------------------------------------- the small games: seen from the front or from above, cut out or on their own ground
def board(w, h, ortho, at=(0, -6, 0), samples=90, exposure=.9, clear=True):
    s = ready(samples, exposure); s.render.film_transparent = clear; camera(at, (at[0], 0, at[2]) if at[1] < -1 else (0, 0, 0), w, h, ortho=ortho); return s
def lights(k=1., warm=(1, .78, .52), cold=(.45, .66, 1)): light('AREA', (-2.2, -2.6, 2.6), 170*k, warm, 1.1, look=(0, 0, 0)); light('AREA', (2.6, -1.2, 1.6), 60*k, cold, .8, look=(0, 0, 0)); light('AREA', (0, 1.8, 2.4), 60*k, warm, .6, look=(0, 0, 0))
def g_candles():
    for i, t in enumerate((.26, .36, .46, .56, .66, .76)): # height is a part of a 1 m tall picture, 130 x 560
        for lit in (0, 1):
            R.seed(20 + i); s = board(130, 560, 1., (0, -6, .5), 70, .7); a = np.linspace(0, 6.283, 40, endpoint=False); rows = []
            for z in np.linspace(0, 1, 26): rows.append([(math.cos(q)*(.072 + .012*(1 - z)**3 + .006*noise.noise(Vector((q*1.4 + i*7, z*5, 0)))), math.sin(q)*(.072 + .012*(1 - z)**3 + .006*noise.noise(Vector((q*1.4 + i*7, z*5, 0)))), z*t + .012 + (.02*noise.noise(Vector((math.cos(q)*2, math.sin(q)*2, i*3))) if z > .97 else 0)) for q in a])
            rows += [[(math.cos(q)*.05, math.sin(q)*.05, t - .004) for q in a], [(0, 0, t - .02)]*40]; grid('candle', rows, MAT['wax'], loop=True, sub=1)
            for q in range(7): u = R.uniform(0, 6.28); L = R.uniform(.1, .7)*t; tube('drip', [(math.cos(u)*(.074 + .004*math.sin(v*3)), math.sin(u)*(.074 + .004*math.sin(v*3)), t + .004 - v*L) for v in np.linspace(0, 1, 12)], .0095, MAT['wax'], 8, taper=[.7]*10 + [1.3, 1.2])
            tube('wick', [(0, 0, t - .02), (.002, 0, t + .02), (.008, 0, t + .042)], .0045, MAT['black'], 8); lathe('plate', [(1e-4, 0), (.1, 0), (.115, .012), (.105, .014), (1e-4, .012)], MAT['brass'], 40)
            if lit:
                n = N('fire'); z = n.n('SeparateXYZ'); n.l(n.n('TexCoord').outputs['Generated'], z.inputs[0]); c = n.ramp(z.outputs[2], (0., (.05, .12, .6)), (.2, (1, .4, .06)), (.55, (1, .62, .2)), (1., (1, .3, .04))); n.set(Base_Color=(0, 0, 0), Emission_Color=c, Emission_Strength=7.); f = lathe('fire', [(1e-4, 0), (.016, .012), (.024, .035), (.02, .07), (.009, .115), (1e-4, .14)], n.m, 24); f.location = (.006, 0, t + .022); light('POINT', (0, 0, t + .075), 2.2, (1, .5, .16), .02); light('POINT', (0, -.02, t - .05), .25, (1, .5, .16), .02)
            lights(.32 if lit else .5); finish(); shoot(OUT + f'j-candle{i}{"b" if lit else ""}.png')
def g_salt():
    ready(80, 1.1); T.plane(-2, -2, 4, 4, planks('salt-floor', (.13, .06, .032), .2, 2.2)); o = [(1.12*math.cos(a), 1.12*math.sin(a)) for a in np.linspace(math.pi/2, math.pi/2 + 6.283, 6)[:-1]]
    for i in range(5): a, b = o[i], o[(i + 2) % 5]; [bx('paper', a[0] + (b[0] - a[0])*t + rr(-.012, .012), -(a[1] + (b[1] - a[1])*t) + rr(-.012, .012), .002, rr(.008, .024), rr(.008, .02), .002, (.35, .3, .26), rr(0, 3)) for t in np.linspace(.03, .97, 90)]
    for i, (a, b) in enumerate(o): candle(a*1.42, -b*1.42, .0, 1.7); light('POINT', (a*1.42, b*1.42, .34), 3.4, (1, .5, .17), .03)
    light('AREA', (0, 0, 4), 34, (.6, .74, 1), 2.).visible_glossy = False; finish(); camera((0, 0, 9), (0, .0001, 0), 700, 700, ortho=3.7); bpy.context.scene.camera.rotation_euler = (0, 0, 0); shoot(OUT + 'j-salt.png')
def g_piano():
    ready(90, .8); w = .5
    for i in range(5): o = box('key', (w - .014, 2.5, .22), (i*w - 1., 0, -.11), N('ivory%d' % i).set(Base_Color=tuple(q*(.9 + .1*(i % 2)) for q in (.62, .54, .4)), Roughness=.2, Coat_Weight=.5).m, .03, seg=4)
    for i in (0, 1, 3): box('sharp', (.27, 1.5, .22), (i*w - .75, .5, .1), MAT['lacquer'], .045, seg=4)
    box('felt', (3, .12, .3), (0, 1.22, .02), painted_flat('felt2', (.2, .01, .015), .95), .02); box('fall', (3, .5, .6), (0, 1.5, .2), MAT['lacquer'], .04); light('AREA', (-1.8, 1.4, 3), 120, (1, .78, .5), 1.2, look=(0, 0, 0)); light('AREA', (2.4, -2.2, 2), 40, (.45, .66, 1), 1., look=(0, 0, 0)); finish(); camera((0, -2.2, 8), (0, .02, 0), 750, 720, ortho=2.5); shoot(OUT + 'j-piano.png')
def g_radio():
    ready(90, .9); box('body', (2.6, .8, 1.9), (0, .4, 0), wood('radio-wood', (.24, .1, .04), 'x', .3, .6, False), .16, seg=6); box('face', (2.3, .1, 1.62), (0, .02, 0), MAT['black'], .06); g = N('grill'); w = g.n('TexWave', i_Scale=16., bands_direction='X'); g.l(g.co('Object'), w.inputs['Vector']); g.set(Base_Color=g.mix(w.outputs[1], (.05, .028, .012), (.24, .15, .06)), Roughness=.9); g.bump(w.outputs[1], .6, .01); box('cloth', (2.06, .06, .68), (0, -.03, .36), g.m, .03); [box('bar', (.03, .05, .68), (a, -.07, .36), MAT['brass'], .008) for a in (-.7, -.35, 0, .35, .7)]
    d = N('dialglass').set(Base_Color=(.9, .62, .28), Roughness=.3, Emission_Color=(1, .48, .14), Emission_Strength=1.1).m; box('dial', (2.06, .05, .42), (0, -.03, -.27), d, .02); [box('frame', s, p, MAT['brass'], .01) for s, p in (((2.14, .08, .035), (0, -.05, -.05)), ((2.14, .08, .035), (0, -.05, -.49)), ((.035, .08, .47), (-1.05, -.05, -.27)), ((.035, .08, .47), (1.05, -.05, -.27)))]
    for i in range(41): box('tick', (.007, .01, .16 if i % 5 == 0 else .08), (-.96 + i*.048, -.058, -.4 + (.08 if i % 5 == 0 else .04)), MAT['black'], 0)
    for a in (-.8, .8): o = lathe('knob', [(1e-4, .16), (.1, .16), (.125, .13), (.13, .02), (.16, 0)], MAT['brass'], 40); o.rotation_euler = (math.pi/2, 0, 0); o.location = (a, -.03, -.65)
    lights(.9); finish(); s = bpy.context.scene; s.render.film_transparent = True; camera((0, -6, 0), (0, 0, 0), 760, 556, ortho=2.66); shoot(OUT + 'j-radio.png')
def g_glass():
    s = board(420, 640, 1.6, (0, -6, .72), 160, .6); g = N('cryst'); g.set(Base_Color=(1, 1, 1), Roughness=.02, Transmission_Weight=1., IOR=1.45); s.cycles.max_bounces = 14; s.render.film_transparent = True; s.cycles.film_transparent_glass = True
    a = np.linspace(0, 6.283, 96, endpoint=False); rows = []
    for r, z, c in ((1e-4, 0, 0), (.36, 0, 0), (.4, .02, 0), (.41, .1, 1), (.43, .5, 1), (.45, .62, 0), (.47, 1.4, 0), (.462, 1.41, 0), (.45, 1.4, 0), (.42, .5, 0), (.39, .16, 0), (1e-4, .13, 0)): rows.append([(math.cos(q)*r*(1 - c*.035*abs(math.sin(q*9))), math.sin(q)*r*(1 - c*.035*abs(math.sin(q*9))), z) for q in a])
    grid('glass', rows, g.m, loop=True); light('AREA', (-2.4, -1.2, 1.4), 90, (1, .85, .65), .5, look=(0, 0, .7)); light('AREA', (2.2, .6, 1.2), 90, (.6, .8, 1), .35, look=(0, 0, .7)); light('AREA', (0, 1.6, 2.6), 60, (1, .8, .6), .5, look=(0, 0, .7)); finish(); shoot(OUT + 'j-glass.png')
def front(o, at): o.rotation_euler = (math.pi/2, 0, 0); o.location = at; return o
def g_clock():
    s = board(640, 640, 2.24); f = N('face2'); a = f.noise(f.co('Object'), 2.2, 9, .68); f.set(Base_Color=f.mix(f.ramp(a, (.36, .7), (.62, 0.)), (.56, .47, .32), (.13, .08, .04)), Roughness=.45); front(lathe('face', [(1e-4, .02), (.92, .02)], f.m, 96), (0, 0, 0)); front(lathe('rim', [(.9, .02), (.92, .12), (1., .16), (1.08, .12), (1.1, 0)], MAT['brass'], 96), (0, 0, 0))
    for i in range(60): a = i/60*6.2832; big = i % 5 == 0; o = box('tick', (.028 if i % 15 == 0 else .018 if big else .008, .01, .2 if i % 15 == 0 else .14 if big else .05), ((.86 - (.1 if i % 15 == 0 else .07 if big else .025))*math.sin(a), -.025, (.86 - (.1 if i % 15 == 0 else .07 if big else .025))*math.cos(a)), MAT['black'], 0, (0, a, 0))
    lights(.7); finish(); shoot(OUT + 'j-clock.png')
def g_gauge():
    s = board(640, 640, 2.24); f = N('face3'); a = f.noise(f.co('Object'), 3, 9, .68); f.set(Base_Color=f.mix(f.ramp(a, (.36, .65), (.62, 0.)), (.42, .38, .3), (.12, .06, .025)), Roughness=.4); front(lathe('face', [(1e-4, .02), (.9, .02)], f.m, 96), (0, 0, 0)); front(lathe('rim', [(.88, .02), (.9, .16), (.97, .2), (1.08, .17), (1.1, 0)], MAT['iron2'], 96), (0, 0, 0)); [front(lathe('bolt', [(1e-4, .05), (.03, .045), (.045, .02), (.045, 0)], MAT['steel'], 8), (.99*math.cos(a), -.17, .99*math.sin(a))) for a in np.linspace(.26, 6.54, 13)[:-1]]
    for i in range(41): a = math.radians(-135 + i*270/40); L = .15 if i % 5 == 0 else .07; box('tick', (.016 if i % 5 == 0 else .008, .01, L), ((.62 - L/2)*math.sin(a), -.025, (.62 - L/2)*math.cos(a)), MAT['black'], 0, (0, a, 0))
    lights(.75); finish(); shoot(OUT + 'j-gauge.png')
def g_key():
    s = board(200, 420, 1.05, (0, -6, 0), 90, .7); m = brass('key', (.5, .3, .1), .38); tube('stem', [(0, 0, .08), (0, 0, -.42)], .026, m, 16); tube('bow', [(.13*math.cos(a), 0, .24 + .15*math.sin(a)) for a in np.linspace(0, 2*math.pi, 49)], .03, m, 14, cap=False); [box('tooth', q, p, m, .008) for q, p in (((.12, .035, .05), (.07, 0, -.38)), ((.09, .035, .05), (.055, 0, -.28)), ((.05, .035, .035), (.14, 0, -.355)))]; lathe('collar', [(.026, .02), (.045, .03), (.045, .06), (.03, .07)], m, 24); lathe('c2', [(.026, -.06), (.04, -.05), (.026, -.04)], m, 24); lights(.6); finish(); shoot(OUT + 'j-key.png')
def g_rack():
    ready(80, 1.); box('back', (3, .1, 2), (0, .1, 0), wood('rack-wood', (.17, .075, .035), 'x', .45, .2, False), .02); [box('rail', (3, .1, .07), (0, 0, z), wood('rack-rail', (.1, .045, .022), 'x', .45, .2, False), .015) for z in (.93, -.93)]
    for i in range(4): x = -1.08 + i*.72; tube('hook', [(x, .04, .42), (x, -.1, .42), (x, -.17, .38), (x, -.19, .3), (x, -.15, .24)], .022, MAT['brass'], 12); front(lathe('rose', [(1e-4, .03), (.05, .025), (.06, 0)], MAT['brass'], 28), (x, .05, .42)); box('plate', (.3, .02, .17), (x, .04, .66), MAT['brass'], .01)
    lights(.8); finish(); camera((0, -6, 0), (0, 0, 0), 760, 500, ortho=2.9); shoot(OUT + 'j-rack.png')
def g_box():
    ready(80, 1.1); box('back', (3.2, .1, 2.6), (0, .1, 0), MAT['rust'], .02)
    for s in (1, -1):
        box('strip', (.36, .14, 2.3), (s*1.3, 0, 0), MAT['black'], .03)
        for i in range(4): z = .84 - i*.56; front(lathe('post', [(1e-4, .14), (.08, .13), (.1, .08), (.12, .07), (.12, 0)], MAT['brass'], 32), (s*1.3, -.06, z))
    [front(lathe('screw', [(1e-4, .02), (.05, .015), (.055, 0)], MAT['steel'], 20), (a, .05, b)) for a in (-.95, .95) for b in (-1.15, 1.15)]; lights(.75); finish(); camera((0, -6, 0), (0, 0, 0), 760, 608, ortho=3.1); shoot(OUT + 'j-box.png')
def g_garden(): g_window(False)
def g_window(there=True): # what waits outside
    ready(150, 1.05); there and foe((.12, 2.2, -.1), -4, 8, 1.1, {'upperarm01.L': [(Y, 34), (X, -8)], 'upperarm01.R': [(Y, -34), (X, -6)], 'lowerarm01.L': [(X, -12)], 'lowerarm01.R': [(X, -12)], 'head': [(X, -26), (Y, 14)]}); mesh('yard', [(-9, 1, 0), (9, 1, 0), (9, 22, 0), (-9, 22, 0)], [(0, 1, 2, 3)], MAT['earth'])
    for i in range(16): x, y = rr(-7, 7), rr(6, 17); q = [(x, y, 0)]; [q.append((q[-1][0] + rr(-.16, .16), q[-1][1], q[-1][2] + .55)) for _ in range(9)]; tube('trunk', q, .13, MAT['dark'], 8, taper=np.linspace(1, .4, 10)); [tube('twig', [q[j], (q[j][0] + s*.5, y, q[j][2] + .4), (q[j][0] + s*rr(.9, 1.4), y, q[j][2] + rr(.6, 1.1))], .035, MAT['dark'], 6, taper=[1, .6, .2]) for j in range(3, 9) for s in (R.choice((1, -1)),)]
    light('AREA', (3.2, 13, 6), 900, (.4, .56, .8), 2.5, look=(0, 3, 1)); light('AREA', (-1.4, -.6, 2.4), 16, (.8, .9, 1), .5, look=(0, 2.2, 1.8)); light('AREA', (1.6, 3.4, 2.2), 60, (1, .1, .05), .4, look=(.1, 2.2, 1.7)); haze(.03, (.5, .65, .9), ((-9, 1, 0), (9, 22, 8))); finish(); camera((0, -2.2, 1.55), (0, 2.2, 1.52), 620, 720, lens=66); shoot(OUT + ('j-window.png' if there else 'j-garden.png'))
def g_lever():
    for up in (1, 0): s = board(200, 420, 2.1, (0, -6, 0), 80, .8); box('plate', (.9, .1, 1.9), (0, .1, 0), MAT['iron2'], .04); box('slot', (.2, .06, 1.1), (0, .04, 0), MAT['black'], .02); a = .62*(1 if up else -1); tube('arm', [(0, 0, 0), (0, -.35, a)], .06, MAT['steel'], 16); tube('grip', [(-.24, -.36, a), (.24, -.36, a)], .085, plain('grip', (.3, .012, .01), .35), 20); [front(lathe('post', [(1e-4, .09), (.07, .08), (.09, 0)], MAT['copper'], 24), (b, 0, z)) for b in (-.3, .3) for z in (.76, -.76)]; [front(lathe('bulb', [(1e-4, .08), (.05, .07), (.075, .03), (.075, 0)], MAT['green' if up else 'redlamp'], 24), (0, 0, .76))]; lights(.7); finish(); shoot(OUT + f'j-lever{up}.png')
def g_wheel():
    s = board(640, 640, 2.3); m = N('redpaint'); a = m.noise(m.co('Object'), 5, 9, .7); m.set(Base_Color=m.mix(m.ramp(a, (.42, 1.), (.5, 0.)), (.33, .012, .01), (.05, .028, .02)), Roughness=m.ramp(a, (.42, .85), (.5, .35))); m.bump(a, .4, .01); m = m.m; tube('ring', [(.92*math.cos(a), 0, .92*math.sin(a)) for a in np.linspace(0, 2*math.pi, 97)], .1, m, 24, cap=False); [tube('spoke', [(0, 0, 0), (.45*math.cos(a), .05, .45*math.sin(a)), (.9*math.cos(a), 0, .9*math.sin(a))], .062, m, 14) for a in np.linspace(.3, .3 + 6.283, 6)[:-1]]; front(lathe('hub', [(1e-4, .16), (.12, .15), (.2, .08), (.22, -.05), (.18, -.1)], m, 40), (0, 0, 0)); front(lathe('nut', [(1e-4, .24), (.07, .24), (.08, .16)], MAT['brass'], 6), (0, 0, 0)); lights(.8); finish(); shoot(OUT + 'j-wheel.png')

if __name__ == '__main__':
    for n in sys.argv[1:]: f, _, a = n.partition(':'); globals()[f](*([[int(q) for q in a]] if a else []))
