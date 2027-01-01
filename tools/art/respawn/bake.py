"""The light of the city, worked out by Cycles: one picture for each of the 16 parts of the city and one for the land around.
OUT=folder  SAMPLES=64  python bake.py golden|dusk|night|lamps|roofs [part ...]   ->  raw-<what>-<part>.npy (light, not colour). A part that has not changed since is not done again.
golden, dusk and night are the sky with its sun or moon. lamps is everything that shines once it is dark, roofs the lamps that are on by day. light.py adds them up: next to a sun the lamps would hardly ever be asked."""
import json, math, os, sys, time; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import bpy, numpy as np
from look import *; from sky import SUN, sky
OUT = os.environ.get('OUT', H + '/../out/respawn/') + '/'; KINDS = (*SUN, 'lamps', 'roofs'); TIME = next((a for a in sys.argv[1:] if a in KINDS), 'golden'); LAMP = TIME not in SUN; BOTH = bool(os.environ.get('BOTH')); PARTS = [int(a) for a in sys.argv[1:] if a.isdigit()]; N = int(os.environ.get('SAMPLES', '64')); t0 = time.time()
D = dict(np.load(OUT + 'city.npz')); J = json.load(open(OUT + 'city.json')); M = json.load(open(OUT + 'map.json')); MEAN = np.load(OUT + 'mean.npy'); TAKE = np.load(OUT + 'take.npy'); W, HIGH = 2048, D['high']
turn = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1) # y up -> z up
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.render.use_persistent_data = True; c = sc.cycles; c.device = 'CPU'; c.samples = N; c.use_adaptive_sampling = False; c.max_bounces = 5; c.diffuse_bounces = 4; c.transparent_max_bounces = 12; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.use_light_tree = True
def lin(q): return np.clip(q, 0, 1)**2.2
def material(name, light=0., leaf=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial'); a = n.new('ShaderNodeVertexColor'); a.layer_name = 'col'; d = n.new('ShaderNodeBsdfDiffuse'); l.new(a.outputs[0], d.inputs[0]); last = d.outputs[0]
    if light: e = n.new('ShaderNodeEmission'); g = n.new('ShaderNodeVertexColor'); g.layer_name = 'glow'; l.new(g.outputs[0], e.inputs[0]); e.inputs[1].default_value = light; q = n.new('ShaderNodeAddShader'); l.new(last, q.inputs[0]); l.new(e.outputs[0], q.inputs[1]); last = q.outputs[0]
    if leaf: t = n.new('ShaderNodeBsdfTranslucent'); l.new(a.outputs[0], t.inputs[0]); q = n.new('ShaderNodeMixShader'); q.inputs[0].default_value = .35; l.new(last, q.inputs[1]); l.new(t.outputs[0], q.inputs[2]); i = n.new('ShaderNodeTexImage'); i.image = leaf; tr = n.new('ShaderNodeBsdfTransparent'); r = n.new('ShaderNodeMixShader'); l.new(i.outputs[1], r.inputs[0]); l.new(tr.outputs[0], r.inputs[1]); l.new(q.outputs[0], r.inputs[2]); last = r.outputs[0]
    m.cycles.emission_sampling = 'NONE' # glowing windows are found by chance: they are big and not very bright
    l.new(last, o.inputs[0]); return m
def mesh(name, pos, tri, col, mat, glow=None, uv=None, lit=None, nor=None):
    m = bpy.data.meshes.new(name); n, k = len(pos), len(tri); m.vertices.add(n); m.vertices.foreach_set('co', turn(pos).astype(np.float32).ravel()); m.loops.add(k*3); m.loops.foreach_set('vertex_index', tri.astype(np.int32).ravel()); m.polygons.add(k); m.polygons.foreach_set('loop_start', np.arange(0, k*3, 3, dtype=np.int32)); m.update()
    a = m.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(n)].astype(np.float32).ravel())
    if glow is not None: a = m.color_attributes.new('glow', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[glow, np.ones(n)].astype(np.float32).ravel())
    if uv is not None: u = m.uv_layers.new(name='uv'); u.data.foreach_set('uv', uv[tri.ravel()].astype(np.float32).ravel())
    m.materials.append(mat)
    if lit is not None and lit.any(): m.materials.append(material(name + 'lit', 2.2)); m.polygons.foreach_set('material_index', lit.astype(np.int32)) # only what glows counts as a lamp: with the whole city among the lamps the real ones were hardly ever asked
    if nor is not None: m.shade_smooth(); m.normals_split_custom_set(turn(nor.reshape(-1, 3)).tolist())
    o = bpy.data.objects.new(name, m); sc.collection.objects.link(o); return o
lay, tint, glow = D['layer'], D['tint'], D['glow']; take = TAKE[lay][:, None]; col = lin(MEAN[lay]*(1 - take + take*tint)); col = np.minimum(col, .82)
shine = float(BOTH or TIME == 'lamps'); g = np.where((lay == L['lattice'])[:, None], (glow[:, None]/255.)**2*np.array([1., .60, .28]), 0.)
for v, q in ((255, (1., .22, .5)), (254, (1., .56, .24)), (253, (.16, .85, .78)), (252, (.40, .20, 1.)), (251, (.80, .80, 1.))): g[(glow == v) & (lay != L['lattice'])] = q # pink, amber, blue-green, violet and white light
g = g*shine; real = D['cls'] > 0; T_ = D['idx'][real]
back = D['back'][real]; own_light = D['chart'][T_[:, 0]] != D['chart'][D['idx'][D['front'][real]][:, 0]]; m = D['pos'][T_[back]]; n = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); D['pos'][T_[back].ravel()] += np.repeat(n/np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]*.002, 3, 0) # two millimetres between a front and its back, or one would throw its shade on the other
T_ = T_[(~back | own_light) & ~D['loan'][real]]; part = D['sec'][D['chart'][T_[:, 0]]]; CITY = []
NOR = None
if PARK: # round things are lit as round: a corner takes the mean of the faces around it on the same piece, unless there is an edge
    m = D['pos'][T_]; fn = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); q = np.c_[np.repeat(D['chart'][T_[:, 0]], 3), np.round(m.reshape(-1, 3)*500)].astype(np.int64); _, inv = np.unique(q, axis=0, return_inverse=True); s_ = np.zeros((inv.max() + 1, 3)); np.add.at(s_, inv.ravel(), np.repeat(fn, 3, 0)); unit_ = lambda v: v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12); NOR = unit_(s_)[inv.ravel()]; fn = np.repeat(unit_(fn), 3, 0); NOR = np.where(((NOR*fn).sum(1) < .66)[:, None], fn, NOR).reshape(-1, 3, 3)
for k in range(17): # every part is an object of its own with its own picture of light
    t = T_[part == k]; use, inv = np.unique(t, return_inverse=True); CITY.append(mesh(f'city{k}', D['pos'][use], inv.reshape(-1, 3), col[use], material(f'city{k}'), glow=g[use], lit=(g[t] > 0).any((1, 2)), uv=np.c_[D['lm'][use, 0]/W, D['lm'][use, 1]/HIGH[k]], nor=None if NOR is None else NOR[part == k]))
# leaves, cloth and water: they throw shade and colour
im = None
from PIL import Image
a = np.asarray(Image.open(OUT + 'skins.png')); i = L['sprig']; a = a[i//6*512:i//6*512 + 512, i % 6*512:i % 6*512 + 512]; im = bpy.data.images.new('sprig', 512, 512, alpha=True); im.pixels.foreach_set((a[::-1].astype(np.float32)/255).ravel()); q = D['leaf']
if len(q):
    p, u, v, l, k = q[:, :3], q[:, 3:6], q[:, 6:9], q[:, 9], q[:, 10].astype(int); P = np.stack([p - u - v, p + u - v, p + u + v, p - u + v], 1).reshape(-1, 3); T = (np.arange(len(q))[:, None]*4 + np.array([[0, 1, 2, 0, 2, 3]])).reshape(-1, 3); o = np.array([[0, .5], [.5, .5], [0, 0], [.5, 0]])[k][:, None]; U = (o + np.array([[0, 0], [.5, 0], [.5, .5], [0, .5]])[None]).reshape(-1, 2); C = np.repeat(lin(np.array([[.42, .50, .24], [.42, .50, .24], [.80, .34, .52], [.55, .58, .30]]))[k], 4, 0); mesh('leaves', P, T, C, material('leaves', leaf=im), uv=U)
P, T, C = [], [], []
for x0, z0, x1, z1, y0, y1, n, _ in J['cloth']: k = len(P); P += [(x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0)]; T += [(k, k + 1, k + 2), (k, k + 2, k + 3)]; C += [lin(np.array(CLOTH.get(n, (.9, .88, .84))))]*4
if P: m = material('cloth'); mesh('cloth', np.array(P), np.array(T), np.array(C), m)
P, T, C = [], [], []; dye = dict(teal=(.10, .34, .36), dark=(.03, .09, .11), indigo=(.05, .08, .40), saffron=(.85, .42, .05), rose=(.70, .08, .20), lake=(.07, .26, .30), mud=(.30, .22, .15), chai=(.66, .36, .16), mint=(.30, .56, .12), ketchup=(.80, .10, .07))
for w in M['POOLS']:
    if w['c'] in ('dark', 'lake'): continue # shallow or full of boats: the game draws it over the floor
    k = len(P); y = w['y']; t = lin(np.array(dye[w['c']])*(.9 if w['c'] in ('teal', 'dark') else 1))
    if 'r' in w: q = [(w['x'] + w['r']*math.cos(a), y, w['z'] - w['r']*math.sin(a)) for a in np.linspace(0, 2*math.pi, 17)[:-1]]; P += q; T += [(k, k + j, k + j + 1) for j in range(1, 15)]; C += [t]*16
    else: P += [(w['x0'], y, w['z1']), (w['x1'], y, w['z1']), (w['x1'], y, w['z0']), (w['x0'], y, w['z0'])]; T += [(k, k + 1, k + 2), (k, k + 2, k + 3)]; C += [t]*4
mesh('water', np.array(P), np.array(T), np.array(C), material('water'))
# the sky, the sun or the moon, the lamps
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; LAMPS_ = []
if LAMP: w.node_tree.nodes['Background'].inputs[1].default_value = 0.; w.cycles.sampling_method = 'NONE'
else:
    n, l = w.node_tree.nodes, w.node_tree.links; h_, w_ = 512, 1024; A, E = np.meshgrid((np.arange(w_) + .5)/w_*2*math.pi - math.pi, (np.arange(h_) + .5)/h_*math.pi - math.pi/2) # blender: u = .5 looks along -y... the direction is put together the way its picture nodes read it
    d = np.stack([np.sin(A)*np.cos(E), np.sin(E), np.cos(A)*np.cos(E)], -1); d = np.stack([-d[..., 0], d[..., 1], d[..., 2]], -1); s = sky(d, TIME, disc=False).astype(np.float32); si = bpy.data.images.new('sky', w_, h_, float_buffer=True, is_data=True); si.pixels.foreach_set(np.dstack([s, np.ones((h_, w_))]).astype(np.float32).ravel()); e = n.new('ShaderNodeTexEnvironment'); e.image = si; l.new(e.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = {'golden': .85, 'dusk': .95, 'night': .8, 'neon': .62}[TIME]
if not LAMP and TIME != 'dusk':
    v = SUN[TIME]; k = bpy.data.lights.new('sun', 'SUN'); k.energy = {'golden': 11.5, 'night': .42, 'neon': .9}[TIME]; k.color = {'golden': (1., .70, .40), 'night': (.62, .78, 1.), 'neon': (.80, .74, 1.)}[TIME]; k.angle = math.radians({'golden': 1.1, 'night': .8, 'neon': 3.}[TIME]); o = bpy.data.objects.new('sun', k); from mathutils import Vector; o.rotation_euler = Vector((v[0], -v[2], v[1])).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(o)
if LAMP or BOTH: # by day only the lamps under a roof are on
    KIND = LIGHT; roof = lambda q: q['c'] in ('warm', 'pool', 'fire', 'film')
    pts = [(q['x'], q['y'] - (.18 if q.get('hang') else 0), q['z'], *KIND[q['c']], q['p'], 1.6 if q['c'] == 'film' else .5 if q.get('soft') else .12) for q in M['LAMPS'] if shine or roof(q)] + ([(x, y, z, (1., .55, .22), 1., 9., .05) for x, y, z in J['niche']] if shine else [])
    for x, y, z, co, k, p, r in pts: q = bpy.data.lights.new('l', 'POINT'); q.energy = p*k; q.color = co; q.shadow_soft_size = r; o = bpy.data.objects.new('l', q); o.location = (x, -z, y); sc.collection.objects.link(o); LAMPS_.append((x, z, o))
E = M['HALF']
def cells(k): # the box of a part: x from, to, z from, to
    return (-900, 900, -900, 900) if k == 16 else (-E + k % 4*E/2, -E/2 + k % 4*E/2, -E + k//4*E/2, -E/2 + k//4*E/2)
if __name__ == '__main__':
    print('scene', f'{time.time() - t0:.0f} s', len(T_), 'faces', len(LAMPS_), 'lamps', flush=True)
    for k in PARTS or range(17):
        f = OUT + f'raw-{TIME}-{k}.npy'
        sum_, note = f'{D["sums"][k]} {N} apart', f.replace('.npy', '.sum')
        if not PARTS and os.path.exists(f) and os.path.exists(note) and open(note).read() == sum_: continue
        t1 = time.time(); HH = int(HIGH[k]); o = CITY[k]; x0, x1, z0, z1 = cells(k)
        for x, z, q in LAMPS_: q.hide_render = max(x0 - x, x - x1, z0 - z, z - z1) > (34 if k < 16 else -9e9) # far lamps do not matter here
        im = bpy.data.images.new(f'bake{k}', W, HH, float_buffer=True, is_data=True)
        for m in o.data.materials: tree = m.node_tree; nd = tree.nodes.new('ShaderNodeTexImage'); nd.image = im; tree.nodes.active = nd; nd.select = True
        bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); c.samples = N if k < 16 else 48
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, margin_type='EXTEND', use_clear=True); a = np.zeros(W*HH*4, np.float32); im.pixels.foreach_get(a); a = a.reshape(HH, W, 4)[..., :3]; np.save(f, np.clip(a, 0, 60).astype(np.float16)); open(note, 'w').write(sum_); bpy.data.images.remove(im); print(TIME, k, f'{time.time() - t1:.0f} s', 'middle', np.round(np.median(a.reshape(-1, 3), 0), 3), 'bright', np.round(np.percentile(a.reshape(-1, 3), 98, 0), 2), flush=True)
    print('done', f'{time.time() - t0:.0f} s')
