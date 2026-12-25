"""The contestant of Last Alive: a hooded suit on a human figure, baked down to about 3000 triangles for the phones.
MH=folder of the figure (see ../hollow/human.py)  OUT=folder  python contestant.py bake|still"""
import os, sys, json, struct; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '../hollow'))
from kit import *
from human import Human, X, Y, Z
from guest import Guest
OUT = os.environ.get('OUT', H + '/../out/') + '/'
BONES = ['hips', 'spine', 'chest', 'head', 'uarmL', 'larmL', 'handL', 'uarmR', 'larmR', 'handR', 'ulegL', 'llegL', 'footL', 'ulegR', 'llegR', 'footR']
PARENT = [-1, 0, 1, 2, 2, 4, 5, 2, 7, 8, 0, 10, 11, 0, 13, 14]
def group(b):
    s = b[-1] if b[-2:] in ('.L', '.R') else ''
    for n, k in (('upperarm', 'uarm'), ('lowerarm', 'larm'), ('wrist', 'hand'), ('finger', 'hand'), ('metacarpal', 'hand'), ('upperleg', 'uleg'), ('lowerleg', 'lleg'), ('foot', 'foot'), ('toe', 'foot')):
        if b.startswith(n): return k + s
    if b in ('root', 'spine05', 'spine04') or b.startswith('pelvis'): return 'hips'
    if b == 'spine03': return 'spine'
    if b.startswith(('spine', 'clavicle', 'shoulder', 'breast')): return 'chest'
    return 'head'

def suit_cloth(name, c, rough=.85, fold=1., stripe=None):
    n = N(name); co = n.co('Object'); st = n.co('Object', (1, 1, 3.2)); big = n.noise(st, 3.6, 2, .45, .9); mid = n.noise(st, 9, 3, .5, .7); fine = n.noise(co, 600, 2); dirt = n.noise(co, 4, 6, .65)
    col = n.mix(n.ramp(dirt, (.38, .55), (.62, 0.)), c, tuple(q*.62 for q in c))
    if stripe is not None: # a line down the outside of the leg, painted on
        g = n.n('NewGeometry'); x = n.n('SeparateXYZ'); n.l(g.outputs['Position'], x.inputs[0]); X_, Y_, Z_ = x.outputs; near = lambda q, a, b: n.math('MULTIPLY', n.math('GREATER_THAN', q, a), n.math('LESS_THAN', q, b))
        f = n.math('MULTIPLY', n.math('MULTIPLY', near(Y_, stripe - .021, stripe + .021), near(Z_, .27, .97)), n.math('GREATER_THAN', n.math('ABSOLUTE', X_), .135)); n.stripe = f; col = n.mix(f, col, (1., 1., 1.))
    n.set(Base_Color=col, Roughness=rough)
    h = n.math('ADD', n.math('ADD', n.math('MULTIPLY', n.ramp(big, (.35, 0.), (.65, 1.)), .8), n.math('MULTIPLY', mid, .45)), n.math('MULTIPLY', fine, .035))
    n.bump(h, .5*fold, .02); STRIPE[name] = getattr(n, 'stripe', None); return n.m
STRIPE = {}
class Contestant(Guest):
    def __init__(self):
        self.h = Human('male'); self.parts = []; h = self.h
        bone = suit_cloth('bone', (.53, .505, .455), stripe=h.head['upperleg01.L'][1] + .004); black = suit_cloth('gear', (.02, .021, .024), .6, .45); rubber = N('rubber').set(Base_Color=(.012, .012, .013), Roughness=.55); rubber = rubber.bump(rubber.noise(rubber.co(), 90, 3), .25, .004).m
        gloss = plain('gloss', (.006, .006, .008), .12, 0., Coat_Weight=1.); self.accent = suit_cloth('accent', (1., 1., 1.), .6, .3); lamp = glow('lamp', (1, 1, 1), 1.); panel = plain('panel', (.62, .6, .55), .6); steel = plain('steel', (.25, .25, .26), .35, 1.)
        body = lambda *n: h.bone_of(*n); tw = body('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal')
        # the suit: loose, with room at the knees, elbows and seat
        def loose(v):
            z, x = v[:, 2], np.abs(v[:, 0]); r = np.full(len(v), .018); r += .016*np.exp(-((z - .52)/.09)**2)*(x < .35) + .02*np.exp(-((z - .2)/.07)**2)*(x < .35) + .012*np.exp(-((z - 1.02)/.07)**2)*(x < .3) + .012*np.clip((x - .3)/.1, 0, 1); return r
        self.surface('helper-tights', lambda p: p[2] < 1.53 and p[2] > .13, loose, bone, 'suit', 3)
        self.surface('body', lambda p: p[2] < .17, lambda v: np.where(v[:, 2] < .05, .034, .03), rubber, 'boots', 26)
        for s in (1, -1): # a round toe and a sole
            q = h.v[h.ids('body')]; q = q[(q[:, 2] < .09) & (q[:, 0]*s > 0)]; m = q[q[:, 1] < q[:, 1].min() + .09].mean(0); b = ball('toe', .06, (m[0], m[1] + .035, .038), rubber, (1.0, 1.75, .82), n=32); self.bake_in(b, 'foot.L' if s*h.head['foot.L'][0] > 0 else 'foot.R')
            c = (q.max(0) + q.min(0))/2; b = box('sole', (.112, q[:, 1].max() - q[:, 1].min() + .015, .024), (c[0], c[1], .008), rubber, .01); self.bake_in(b, 'foot.L' if s*h.head['foot.L'][0] > 0 else 'foot.R')
        self.surface('helper-tights', lambda p: .1 < p[2] < .24 and abs(p[0]) < .4, .036, rubber, 'shafts', 3, solid=.01)
        self.surface('body', lambda p: abs(p[0]) > .47 and .6 < p[2] < 1.2, .007, black, 'gloves', 2)
        # gear: a vest with straps, belt, knees, elbows
        vest = lambda p: (1.1 < p[2] < 1.4 and abs(p[0]) < .175) or (1.38 < p[2] < 1.52 and .07 < abs(p[0]) < .135)
        self.surface('helper-tights', vest, .042, black, 'vest', 3, solid=.014)
        self.surface('helper-tights', lambda p: .985 < p[2] < 1.035 and abs(p[0]) < .24, .047, black, 'belt', 3, solid=.012)
        self.surface('helper-tights', lambda p: .46 < p[2] < .59 and abs(p[0]) < .3 and p[1] < h.head['lowerleg01.L'][1] - .0, .058, rubber, 'knees', 2, solid=.012)
        a0, a1 = h.head['lowerarm01.L'], h.head['wrist.L']; ax = (a1 - a0)/np.linalg.norm(a1 - a0); along = lambda p: float((np.array([abs(p[0]), p[1], p[2]]) - a0) @ ax)/np.linalg.norm(a1 - a0)
        arm = lambda p: abs(p[0]) > .3 and p[2] > .75
        self.surface('helper-tights', lambda p: arm(p) and .42 < along(p) < .72, .034, self.accent, 'bands', 2, solid=.006)
        u0 = h.head['upperarm01.L']; ux = (a0 - u0)/np.linalg.norm(a0 - u0); up = lambda p: float((np.array([abs(p[0]), p[1], p[2]]) - u0) @ ux)/np.linalg.norm(a0 - u0)
        self.surface('helper-tights', lambda p: abs(p[0]) > .17 and p[2] > 1.05 and .28 < up(p) < .5, .036, self.accent, 'sleeve', 2, solid=.006)
        self.hood(black, black); self.visor(gloss, lamp); self.patch(panel)
        for s in (1, -1): # two small pouches and buckles on the front
            P = np.array([[[s*(.075 + .045*(u - .5)*2*.8), 0, 1.17 + .05*q] for u in (0, 1)] for q in (0, 1)]); self.on(P, .068); b = box('pouch', (.075, .03, .085), P.mean((0, 1)), black, .008); self.bake_in(b, 'chest')
            b = box('buckle', (.03, .012, .022), [s*.1, P.mean((0, 1))[1] + .012, 1.35], steel, .003); self.bake_in(b, 'chest')
    def bake_in(self, o, bone): # a loose piece that follows one bone
        bpy.context.view_layer.update(); d = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); v = np.array([o.matrix_world @ q.co for q in d.vertices]); f = [list(q.vertices) for q in d.polygons]; mat = o.data.materials[0]; n = o.name; bpy.data.objects.remove(o)
        self.add(n, v, f, mat, {'chest': 'spine01'}.get(bone, bone), smooth=n.startswith('toe'))
    def on(self, P, push): # lay points on the front of the chest
        h = self.h; b = h.v[h.ids('helper-tights')]; b = b[(abs(b[:, 0]) < .25) & (b[:, 1] < h.head['spine01'][1])]
        for i in np.ndindex(P.shape[:2]): d = (b[:, 0] - P[i][0])**2 + (b[:, 2] - P[i][2])**2; j = np.argsort(d)[:5]; P[i][1] = (b[j, 1]/(d[j] + 1e-4)).sum()/(1/(d[j] + 1e-4)).sum() - push
    def hood(self, cloth_, black):
        h = self.h; hd = h.v[h.ids('body')]; hd = hd[hd[:, 2] > 1.5]; c = (hd.max(0) + hd.min(0))/2; top = hd[:, 2].max(); self.c, self.top = c, top; m = 40; rows = []; zs = np.linspace(0, 1, 22)
        for q in zs:
            z = top + .035 - q*.335; r = .128*math.sin(min(1, q*2.3)*math.pi/2)**.6 + (.0 if q < .6 else -.004*((q - .6)/.4))
            rows.append([(c[0] + r*.98*math.cos(a)*(1 + .16*max(0, (q - .6)/.4)), c[1] + .012 + r*(1.12 if math.sin(a) > 0 else 1.02)*math.sin(a) + (.02 if math.sin(a) > 0 else 0)*q, z + (.018*math.sin(a)*(q > .5))) for a in np.linspace(0, 2*math.pi, m, endpoint=False)])
        P = np.array(rows); f = []
        for i in range(len(rows) - 1):
            for j in range(m):
                a = 2*math.pi*(j + .5)/m; front = abs((a - 1.5*math.pi + math.pi) % (2*math.pi) - math.pi); q = zs[i]
                if front < math.radians(56 - 30*max(0, (q - .55)/.3)) and .13 < q < .74: continue
                f.append([i*m + j, i*m + (j+1) % m, (i+1)*m + (j+1) % m, (i+1)*m + j])
        v = P.reshape(-1, 3); w = np.zeros((len(v), len(h.order)), np.float32); k = np.clip((zs - .66)/.3, 0, 1).repeat(m); w[:, h.order.index('head')] = 1 - k; w[:, h.order.index('spine01')] = k; self.add('hood', v, f, cloth_, w, sub=1, solid=.011)
    def visor(self, gloss, lamp):
        c, top = self.c, self.top; rows = []
        for q in np.linspace(0, 1, 14): # a smooth plate over the whole face
            z = top - .035 - q*.235; b = math.sin(math.pi*(.12 + .8*q))**.5; rows.append([(c[0] + .108*b*math.sin(a), c[1] + .012 - (.122*b + .008)*math.cos(a), z) for a in np.linspace(-1.25, 1.25, 20)])
        P = np.array(rows); r, m = P.shape[:2]; f = [(i*m + j, (i+1)*m + j, (i+1)*m + j + 1, i*m + j + 1) for i in range(r-1) for j in range(m-1)]; self.add('visor', P.reshape(-1, 3), f, gloss, 'head', sub=1, solid=.004)
        line = lambda a0, a1, z, t: self.add('line', *self.strip([(c[0] + .1105*math.sin(a), c[1] + .012 - .1335*math.cos(a), z) for a in np.linspace(a0, a1, 14)], t), lamp, 'head')
        z = top - .118; line(-.82, .18, z, .0085); line(.34, .82, z, .0085); line(.18, .34, z - .026, .0085)  # one broken line of light instead of a face
    def strip(self, pts, t): v = [(x, y, z + s*t) for s in (-1, 1) for x, y, z in pts]; n = len(pts); return v, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
    def patch(self, mat): # the plate for the number, on the back
        h = self.h; b = h.v[h.ids('helper-tights')]; b = b[(abs(b[:, 0]) < .25) & (b[:, 1] > h.head['spine01'][1])]; P = np.array([[(x, 0., z) for x in np.linspace(-.135, .135, 9)] for z in np.linspace(1.17, 1.375, 7)])
        for i in np.ndindex(P.shape[:2]): d = (b[:, 0] - P[i][0])**2 + (b[:, 2] - P[i][2])**2; j = np.argsort(d)[:6]; P[i][1] = (b[j, 1]/(d[j] + 1e-3)).sum()/(1/(d[j] + 1e-3)).sum() + .062
        self.P = P; r, m = P.shape[:2]; f = [(i*m + j, i*m + j + 1, (i+1)*m + j + 1, (i+1)*m + j) for i in range(r-1) for j in range(m-1)]; self.panel = self.add('panel', P.reshape(-1, 3), [q[::-1] for q in f], mat, 'spine01', solid=.006)

def low(c, tris): # one light mesh from all pieces
    dg = bpy.context.evaluated_depsgraph_get(); V, F, W = [], [], []; n = 0
    for o, v0, w in c.parts:
        if o.name.startswith(('line', 'buckle')): continue
        keep = [(m.name, m.show_viewport) for m in o.modifiers]
        for m in o.modifiers: m.show_viewport = m.type != 'SUBSURF' and not (m.type == 'SOLIDIFY' and o.name.startswith(('panel', 'visor', 'sleeve', 'bands', 'stripe', 'hood')))
        bpy.context.view_layer.update(); d = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); v = np.array([q.co[:] for q in d.vertices]); V.append(v); F += [[n + i for i in q.vertices] for q in d.polygons]; n += len(v)
        for m, s in keep: o.modifiers[m].show_viewport = s
    o = mesh('low', np.concatenate(V), F, plain('bake', (.5, .5, .5))); bpy.context.view_layer.objects.active = o; o.select_set(True)
    m = o.modifiers.new('t', 'TRIANGULATE'); m = o.modifiers.new('d', 'DECIMATE'); bpy.context.view_layer.update(); have = len(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons); m.ratio = 1; full = sum(len(q) - 2 for q in F); m.ratio = tris/full
    for x in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=x.name)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.006, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT'); print('triangles', full, '->', len(o.data.polygons)); return o

def bake(c, size=1024):
    o = low(c, 3300); s = bpy.context.scene; s.cycles.samples = 48; n = o.data.materials[0].node_tree; tex = n.nodes.new('ShaderNodeTexImage'); n.nodes.active = tex; b = s.render.bake; b.use_selected_to_active = True; b.cage_extrusion = .022; b.max_ray_distance = .05; b.margin = 6
    def go(kind, name, prep=None, **k):
        i = bpy.data.images.new(name, size, size, float_buffer=False, is_data=kind != 'DIFFUSE'); tex.image = i; undo = prep() if prep else None
        for q, *_ in c.parts: q.select_set(True)
        o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type=kind, **k); i.filepath_raw = OUT + name + '.png'; i.file_format = 'PNG'; i.save(); print('baked', name)
    go('NORMAL', 'suit-n'); go('DIFFUSE', 'suit-c', pass_filter={'COLOR'}); s.world.light_settings.distance = .25; go('AO', 'suit-o')
    def flat(col): # masks: which part takes the colour of the player, which one glows
        def f():
            for q, *_ in c.parts:
                k = STRIPE.get(q.data.materials[0].name)
                if k is None: q.data.materials[0] = glow('m', col(q), 1.); continue
                t = q.data.materials[0].node_tree; b = t.nodes['Principled BSDF']; x = t.nodes.new('ShaderNodeCombineXYZ'); t.links.new(k, x.inputs[0]); t.links.new(x.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.
        return f
    go('EMIT', 'suit-m', flat(lambda q: (1. if q.name.startswith(('bands', 'sleeve', 'stripe')) else 0., 1. if q.name.startswith(('visor', 'line')) else 0., 1. if q.name.startswith('line') else 0.)))
    return o

def pack(c, o): # suit.bin: a short JSON head, then the arrays
    h = c.h; me = o.data; me.calc_loop_triangles(); uv = me.uv_layers[0].data; HV = np.concatenate([v for _, v, _ in c.parts]); G = np.array([BONES.index(group(b)) for b in h.order]); HW = []
    for _, v, w in c.parts:
        q = h.w[:0] if w is None else w; k = np.zeros((len(v), 16), np.float32); np.add.at(k.T, G, q.T); HW.append(k)
    HW = np.concatenate(HW); from mathutils.kdtree import KDTree; t = KDTree(len(HV)); [t.insert(p, i) for i, p in enumerate(HV)]; t.balance()
    verts, seen, idx = [], {}, []; nm = [l.normal[:] for l in me.corner_normals] if False else [n.vector[:] for n in me.corner_normals]
    for tri in me.loop_triangles:
        for l in tri.loops:
            vi = me.loops[l].vertex_index; key = (vi, tuple(round(q, 5) for q in uv[l].uv), tuple(round(q, 2) for q in nm[l]))
            if key not in seen: seen[key] = len(verts); verts.append((me.vertices[vi].co[:], nm[l], uv[l].uv[:]))
            idx.append(seen[key])
    pt = c.P; r, m = pt.shape[:2]; base = len(verts) # the number, with its own corner of the texture: u above 1
    for i in range(r):
        for j in range(m): p = pt[i, j] + (0, .0085, 0); verts.append((p, (0, 1, 0), (2 + (m - 1 - j)/(m - 1), i/(r - 1))))
    for i in range(r - 1):
        for j in range(m - 1): a, b, d, e = [base + q for q in (i*m + j, i*m + j + 1, (i+1)*m + j + 1, (i+1)*m + j)]; idx += [a, e, d, a, d, b]
    to = lambda p: (p[0], p[2], -p[1]) # z up to y up; the figure looks along +z
    pos = np.array([to(v[0]) for v in verts], np.float32); nor = np.array([to(v[1]) for v in verts], np.float32); uvs = np.array([v[2] for v in verts], np.float32); w = np.zeros((len(verts), 16), np.float32)
    for i, v in enumerate(verts):
        if i >= base: w[i, 2] = 1; continue
        for _, k, d in t.find_n(v[0], 5): w[i] += HW[k]/(d + 1e-4)
    si = np.argsort(-w, 1)[:, :4]; sw = np.take_along_axis(w, si, 1); sw /= sw.sum(1, keepdims=True)
    J = {'hips': 'root', 'spine': 'spine03', 'chest': 'spine02', 'head': 'neck01'}; J.update({a + s: b + '.' + s for s in 'LR' for a, b in (('uarm', 'upperarm01'), ('larm', 'lowerarm01'), ('hand', 'wrist'), ('uleg', 'upperleg01'), ('lleg', 'lowerleg01'), ('foot', 'foot'))})
    head = dict(v=len(verts), i=len(idx), bones=BONES, parent=PARENT, at=[[round(float(q), 4) for q in to(h.head[J[b]])] for b in BONES]); j = json.dumps(head, separators=(',', ':')).encode(); j += b' '*((4 - len(j) % 4) % 4)
    data = struct.pack('<I', len(j)) + j + (np.clip(pos/3*32767, -32767, 32767)).astype('<i2').tobytes() + (np.clip(uvs/4*65535, 0, 65535)).astype('<u2').tobytes() + np.array(idx, '<u2').tobytes() + (np.clip(nor*127, -127, 127)).astype('i1').tobytes() + si.astype('u1').tobytes() + np.round(sw*255).astype('u1').tobytes()
    open(OUT + 'suit.bin', 'wb').write(data); print('suit.bin', len(data), 'points', len(verts))

if __name__ == '__main__':
    fresh(samples=48); what = sys.argv[1]; c = Contestant()
    if what == 'bake': o = bake(c); pack(c, o); bpy.ops.wm.save_as_mainfile(filepath=OUT + 'suit.blend')
    else:
        world((.05, .055, .065), 1.); c.accent.node_tree.nodes['Principled BSDF'].inputs['Base Color'].links and c.accent.node_tree.links.remove(c.accent.node_tree.nodes['Principled BSDF'].inputs['Base Color'].links[0]); c.accent.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.9, .16, .02, 1)
        light('AREA', (1.6, -2.4, 2.8), 130, (1, .95, .88), .8, look=(0, 0, 1)); light('AREA', (-2.2, 1.2, 2.2), 180, (.5, .75, 1), 1, look=(0, 0, 1.1)); light('AREA', (2.2, 1.6, 2.4), 90, (1, .6, .3), 1, look=(0, 0, 1.1))
        for n, a in (('front', -.5), ('back', 2.6)): camera((5*math.sin(a), -5*math.cos(a), 1.5), (0, 0, .93), 700, 1150, lens=85); shoot(OUT + f'suit-{n}.png')
