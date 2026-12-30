"""The light of the lot, worked out by Cycles: one picture for each of the 16 places and one for the town around.
OUT=folder  SAMPLES=64  python bake.py base|lamps [part ...]   ->  raw-<what>-<part>.npy (light, not colour). A part that has not changed since is not done again.
python bake.py base|lamps air   ->  raw-<what>-air.npy: the light in the air, for people and for things that stand around: [height, z, x, side, colour].
base: the night sky, the moon and the lamps that never go out. lamps: all the others, which go out when a place closes. light.py adds them up."""
import json, math, os, sys, time; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import bpy, numpy as np
from look import *
OUT = os.environ.get('OUT', H + '/../out/act/') + '/'; WHAT = next((a for a in sys.argv[1:] if a in ('base', 'lamps')), 'lamps'); BASE = WHAT == 'base'; PARTS = [int(a) for a in sys.argv[1:] if a.isdigit()]; N = int(os.environ.get('SAMPLES', '64')); t0 = time.time()
MOON = (-.46, .66, .60); FAR_ = 36.
LIGHT = dict(gold=(1., .74, .38), warm=(1., .82, .56), fire=(1., .56, .22), safe=(1., .92, .78), cool=(.72, .88, 1.), moon=(.66, .78, 1.), violet=(.70, .40, 1.), pink=(1., .40, .72), day=(1., .97, .92), orange=(1., .58, .20), leaf=(.62, 1., .52), cyan=(.36, .92, 1.), sodium=(1., .66, .28), amber=(1., .70, .26), green=(.40, 1., .56), red=(1., .24, .18), wine=(.86, .16, .30), fluo=(.86, 1., .94))
D = dict(np.load(OUT + 'lot.npz')); M = json.load(open(OUT + 'map.json')); MEAN = np.load(OUT + 'mean.npy'); TAKE = np.load(OUT + 'take.npy'); W, HIGH = 2048, D['high']
turn = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1) # y up -> z up
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.render.use_persistent_data = True; c = sc.cycles; c.device = 'CPU'; c.samples = N; c.use_adaptive_sampling = False; c.max_bounces = 5; c.diffuse_bounces = 4; c.transparent_max_bounces = 12; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 5; c.use_light_tree = True
def material(name, light=0., leaf=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial'); a = n.new('ShaderNodeVertexColor'); a.layer_name = 'col'; d = n.new('ShaderNodeBsdfDiffuse'); l.new(a.outputs[0], d.inputs[0]); last = d.outputs[0]
    if light: e = n.new('ShaderNodeEmission'); g = n.new('ShaderNodeVertexColor'); g.layer_name = 'glow'; l.new(g.outputs[0], e.inputs[0]); e.inputs[1].default_value = light; q = n.new('ShaderNodeAddShader'); l.new(last, q.inputs[0]); l.new(e.outputs[0], q.inputs[1]); last = q.outputs[0]
    if leaf: t = n.new('ShaderNodeBsdfTranslucent'); l.new(a.outputs[0], t.inputs[0]); q = n.new('ShaderNodeMixShader'); q.inputs[0].default_value = .35; l.new(last, q.inputs[1]); l.new(t.outputs[0], q.inputs[2]); i = n.new('ShaderNodeTexImage'); i.image = leaf; tr = n.new('ShaderNodeBsdfTransparent'); r = n.new('ShaderNodeMixShader'); l.new(i.outputs[1], r.inputs[0]); l.new(tr.outputs[0], r.inputs[1]); l.new(q.outputs[0], r.inputs[2]); last = r.outputs[0]
    m.cycles.emission_sampling = 'NONE'; l.new(last, o.inputs[0]); return m
def mesh(name, pos, tri, col, mat, glow=None, uv=None, lit=None):
    m = bpy.data.meshes.new(name); n, k = len(pos), len(tri); m.vertices.add(n); m.vertices.foreach_set('co', turn(pos).astype(np.float32).ravel()); m.loops.add(k*3); m.loops.foreach_set('vertex_index', tri.astype(np.int32).ravel()); m.polygons.add(k); m.polygons.foreach_set('loop_start', np.arange(0, k*3, 3, dtype=np.int32)); m.update()
    a = m.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(n)].astype(np.float32).ravel())
    if glow is not None: a = m.color_attributes.new('glow', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[glow, np.ones(n)].astype(np.float32).ravel())
    if uv is not None: u = m.uv_layers.new(name='uv'); u.data.foreach_set('uv', uv[tri.ravel()].astype(np.float32).ravel())
    m.materials.append(mat)
    if lit is not None and lit.any(): m.materials.append(material(name + 'lit', 1.6)); m.polygons.foreach_set('material_index', lit.astype(np.int32)) # only what glows counts as a lamp
    o = bpy.data.objects.new(name, m); sc.collection.objects.link(o); return o
from PIL import Image
SK = np.asarray(Image.open(OUT + 'skins.png')); lay = D['layer'].astype(int) & 63; tint, glow = D['tint'], D['glow'].astype(int); lay_ = np.minimum(lay, len(MEAN) - 1); take = TAKE[lay_][:, None]; col = np.clip(MEAN[lay_]*(1 - take + take*tint), 0, 1)**2.; col = np.minimum(col, .80); col[lay == 61] = (.02, .07, .09); see = D['cls'] > 0; T3 = D['idx']; l3 = lay[T3[:, 0]]
real = see & (l3 != 62) & (l3 != L['cut']); T_ = T3[real] # glass and lattices let the light through
# what glows sends out the colour of its own picture
g3 = glow[T3[real][:, 0]]; on = (g3 > 20) & ((g3 % 2 == 0) == BASE); G_ = np.zeros((len(T_), 3)); w = np.nonzero(on)[0]
if len(w):
    r = np.random.default_rng(1); q = np.zeros((len(w), 3)); k3 = l3[real][w]; art = (k3 >= L['art1']) & (k3 != L['sprig'])
    for _ in range(12): b = r.dirichlet((1, 1, 1), len(w)); uv = (D['uv'][T_[w]]*b[..., None]).sum(1) % 1; x = (k3 % 8*512 + uv[:, 0]*511).astype(int); y = (k3//8*512 + (1 - uv[:, 1])*511).astype(int); p = SK[np.clip(y, 0, SK.shape[0] - 1), np.clip(x, 0, SK.shape[1] - 1)]/255.; q += (p[:, :3]*np.where(art[:, None], 1, tint[T_[w][:, 0]]))**2*np.where(art, p[:, 3], 1.)[:, None]/12
    G_[w] = q*(g3[w]/255.)[:, None]
real_ix = np.nonzero(real)[0]; back = D['back'][real]; own_light = D['chart'][T_[:, 0]] != D['chart'][T3[D['front'][real]][:, 0]]; m = D['pos'][T_[back]]; n = np.cross(m[:, 1] - m[:, 0], m[:, 2] - m[:, 0]); D['pos'][T_[back].ravel()] += np.repeat(n/np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]*.002, 3, 0) # two millimetres between a front and its back, or one would throw its shade on the other
keep = (~back | own_light) & ~D['loan'][real]; T_, G_ = T_[keep], G_[keep]; part = D['sec'][D['chart'][T_[:, 0]]]; LOT = []
for k in range(17): # every place is an object of its own with its own picture of light
    t = T_[part == k]; g = G_[part == k]; lit = g.max(1) > .01; pos = D['pos'][t].reshape(-1, 3); use, inv = np.unique(t, return_inverse=True)
    if lit.any(): gv = np.zeros((len(use), 3)); np.maximum.at(gv, inv.reshape(-1, 3)[lit].ravel(), np.repeat(g[lit], 3, 0))
    else: gv = np.zeros((len(use), 3))
    LOT.append(mesh(f'lot{k}', D['pos'][use], inv.reshape(-1, 3), col[use], material(f'lot{k}'), glow=gv, lit=lit, uv=np.c_[D['lm'][use, 0]/W, D['lm'][use, 1]/HIGH[k]]))
i = L['sprig']; a = SK[i//8*512:i//8*512 + 512, i % 8*512:i % 8*512 + 512]; im = bpy.data.images.new('sprig', 512, 512, alpha=True); im.pixels.foreach_set((a[::-1].astype(np.float32)/255).ravel()); q = D['leaf']
if len(q): p, u, v, l, k = q[:, :3], q[:, 3:6], q[:, 6:9], q[:, 9], q[:, 10].astype(int); P = np.stack([p - u - v, p + u - v, p + u + v, p - u + v], 1).reshape(-1, 3); T = (np.arange(len(q))[:, None]*4 + np.array([[0, 1, 2, 0, 2, 3]])).reshape(-1, 3); o = np.array([[0, .5], [.5, .5], [0, 0], [.5, 0]])[k][:, None]; U = (o + np.array([[0, 0], [.5, 0], [.5, .5], [0, .5]])[None]).reshape(-1, 2); mesh('leaves', P, T, np.tile((.16, .24, .08), (len(P), 1)), material('leaves', leaf=im), uv=U)
# the sky, the moon, the lamps
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; LAMPS_ = []; from mathutils import Vector
if BASE:
    nn, ll = w.node_tree.nodes, w.node_tree.links; h_, w_ = 64, 128; E = (np.arange(h_) + .5)/h_*math.pi - math.pi/2; e = np.clip(E/(math.pi/2), -1, 1); s = np.where(e[:, None] > 0, np.array([.30, .32, .52])*np.exp(-e[:, None]*7) + np.array([.10, .15, .32]), np.array([.05, .06, .09])); s = np.repeat(s[:, None], w_, 1).astype(np.float32); si = bpy.data.images.new('sky', w_, h_, float_buffer=True, is_data=True); si.pixels.foreach_set(np.dstack([s, np.ones((h_, w_))]).astype(np.float32).ravel()); en = nn.new('ShaderNodeTexEnvironment'); en.image = si; ll.new(en.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .62
    k = bpy.data.lights.new('moon', 'SUN'); k.energy = .55; k.color = (.62, .76, 1.); k.angle = math.radians(1.2); o = bpy.data.objects.new('moon', k); o.rotation_euler = Vector((MOON[0], -MOON[2], MOON[1])).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(o)
else: bg.inputs[1].default_value = 0.; w.cycles.sampling_method = 'NONE'
POWER = 3.
for l in M['LAMPS']:
    if bool(l.get('safe')) != BASE: continue
    to = l.get('to')
    if to or l.get('w'): q = bpy.data.lights.new('l', 'SPOT'); q.spot_size = math.radians(l.get('w', 100)); q.spot_blend = .55
    else: q = bpy.data.lights.new('l', 'POINT')
    q.shadow_soft_size = min(l.get('s', .3), .9); q.energy = l['p']*POWER; q.color = [v**2. for v in LIGHT[l['c']]]; o = bpy.data.objects.new('l', q); o.location = (l['x'], -l['z'], l['y'] - (.14 if l.get('panel') or l.get('hang') else 0)); sc.collection.objects.link(o); LAMPS_.append((l['x'], l['z'], o))
    if to: o.rotation_euler = Vector((to[0] - l['x'], -(to[2] - l['z']), to[1] - l['y'])).to_track_quat('-Z', 'Y').to_euler()
def cells(k): return (-900, 900, -900, 900) if k == 16 else (-110 + k % 4*55, -55 + k % 4*55, -110 + k//4*55, -55 + k//4*55) # the box of a part: x from, to, z from, to
AIR0, STEP, AIRY = -109., 2., (.6, 1.8, 3.9, 5.7); NA = 110; WAY6 = np.array(((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)), float) # points in the air, and the six ways in which light can come
def air(): # at every point a cube as small as a pea. Each of its sides is one point of a picture
    q = np.arange(NA)*STEP + AIR0; out = np.zeros((len(AIRY), NA, NA, 6, 3), np.float32); e = .012; bpy.data.objects['lot0'] # the lot stands there already
    for k in range(16):
        t1 = time.time(); x0, x1, z0, z1 = cells(k); ix, iz = np.nonzero((q > x0) & (q <= x1))[0], np.nonzero((q > z0) & (q <= z1))[0]; g = np.stack(np.meshgrid(np.arange(len(AIRY)), iz, ix, indexing='ij'), -1).reshape(-1, 3); c_ = np.stack([q[g[:, 2]], np.array(AIRY)[g[:, 0]], q[g[:, 1]]], 1); n = len(c_)*6; w_ = 256; h_ = -(-n//w_); P = []
        for a in WAY6: u = np.roll(a, 1)*1.; v = np.cross(a, u); P.append(np.stack([a*e - u*e - v*e, a*e + u*e - v*e, a*e + u*e + v*e, a*e - u*e + v*e]))
        P = np.stack(P); pos = (c_[:, None, None] + P[None]).reshape(-1, 3); T = (np.arange(n)[:, None]*4 + np.array([[0, 1, 2, 0, 2, 3]])).reshape(-1, 3); i = np.arange(n); U = np.stack([(i % w_)[:, None] + np.array([0, 1, 1, 0])[None], (i//w_)[:, None] + np.array([0, 0, 1, 1])[None]], -1).reshape(-1, 2)/np.array([w_, h_]); mt = material(f'air{k}'); o = mesh(f'air{k}', pos, T, np.full((len(pos), 3), .5), mt, uv=U); o.visible_diffuse = o.visible_shadow = o.visible_glossy = o.visible_transmission = False
        for x, z, l in LAMPS_: l.hide_render = max(x0 - x, x - x1, z0 - z, z - z1) > FAR_
        im = bpy.data.images.new(f'air{k}', w_, h_, float_buffer=True, is_data=True); nd = mt.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = im; mt.node_tree.nodes.active = nd; nd.select = True
        bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); c.samples = 160; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=0, use_clear=True); a = np.zeros(w_*h_*4, np.float32); im.pixels.foreach_get(a); a = a.reshape(-1, 4)[:n, :3].reshape(-1, 6, 3); out[g[:, 0], g[:, 1], g[:, 2]] = a; bpy.data.objects.remove(o); bpy.data.images.remove(im); print(WHAT, 'air', k, f'{time.time() - t1:.0f} s', 'middle', np.round(np.median(a.reshape(-1, 3), 0), 3), flush=True)
    np.save(OUT + f'raw-{WHAT}-air.npy', np.clip(out, 0, 60).astype(np.float16))
if __name__ == '__main__':
    print('scene', f'{time.time() - t0:.0f} s', len(T_), 'faces', len(LAMPS_), 'lamps', flush=True)
    if 'air' in sys.argv: air(); print('done', f'{time.time() - t0:.0f} s'); sys.exit()
    for k in PARTS or range(17):
        f = OUT + f'raw-{WHAT}-{k}.npy'; sum_, note = f'{D["sums"][k]} {N} {POWER} v1', f.replace('.npy', '.sum')
        if not PARTS and os.path.exists(f) and os.path.exists(note) and open(note).read() == sum_: continue
        t1 = time.time(); HH = int(HIGH[k]); o = LOT[k]; x0, x1, z0, z1 = cells(k)
        for x, z, q in LAMPS_: q.hide_render = max(x0 - x, x - x1, z0 - z, z - z1) > (FAR_ if k < 16 else -9e9) # far lamps do not matter here
        im = bpy.data.images.new(f'bake{k}', W, HH, float_buffer=True, is_data=True)
        for m in o.data.materials: tree = m.node_tree; nd = tree.nodes.new('ShaderNodeTexImage'); nd.image = im; tree.nodes.active = nd; nd.select = True
        bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); c.samples = N if k < 16 else 32
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, margin_type='EXTEND', use_clear=True); a = np.zeros(W*HH*4, np.float32); im.pixels.foreach_get(a); a = a.reshape(HH, W, 4)[..., :3]; np.save(f, np.clip(a, 0, 60).astype(np.float16)); open(note, 'w').write(sum_); bpy.data.images.remove(im); print(WHAT, k, f'{time.time() - t1:.0f} s', 'middle', np.round(np.median(a.reshape(-1, 3), 0), 3), 'bright', np.round(np.percentile(a.reshape(-1, 3), 98, 0), 2), flush=True)
    print('done', f'{time.time() - t0:.0f} s')
