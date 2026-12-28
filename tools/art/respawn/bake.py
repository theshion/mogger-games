"""The light of the city, worked out by Cycles for one time of the evening and kept as a picture.
OUT=folder  SAMPLES=192  python bake.py golden|dusk|night   ->  light-<time>.npy (light, not colour) and light-<time>.png to look at"""
import ctypes, glob, json, math, os, sys, time; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import bpy, numpy as np
from look import *; from sky import SUN, sky
OUT = os.environ.get('OUT', H + '/../out/respawn/') + '/'; TIME = sys.argv[-1] if sys.argv[-1] in SUN else 'golden'; N = int(os.environ.get('SAMPLES', '192')); t0 = time.time()
D = np.load(OUT + 'city.npz'); J = json.load(open(OUT + 'city.json')); M = json.load(open(OUT + 'map.json')); MEAN = np.load(OUT + 'mean.npy'); TAKE = np.load(OUT + 'take.npy'); W, HH = 4096, int(math.ceil(int(D['high'])/8)*8)
turn = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1) # y up -> z up
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = N; c.use_adaptive_sampling = False; c.max_bounces = 5; c.diffuse_bounces = 4; c.transparent_max_bounces = 12; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.use_light_tree = True
def lin(q): return np.clip(q, 0, 1)**2.2
def material(name, light=0., leaf=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial'); a = n.new('ShaderNodeVertexColor'); a.layer_name = 'col'; d = n.new('ShaderNodeBsdfDiffuse'); l.new(a.outputs[0], d.inputs[0]); last = d.outputs[0]
    if light: e = n.new('ShaderNodeEmission'); g = n.new('ShaderNodeVertexColor'); g.layer_name = 'glow'; l.new(g.outputs[0], e.inputs[0]); e.inputs[1].default_value = light; q = n.new('ShaderNodeAddShader'); l.new(last, q.inputs[0]); l.new(e.outputs[0], q.inputs[1]); last = q.outputs[0]
    if leaf: t = n.new('ShaderNodeBsdfTranslucent'); l.new(a.outputs[0], t.inputs[0]); q = n.new('ShaderNodeMixShader'); q.inputs[0].default_value = .35; l.new(last, q.inputs[1]); l.new(t.outputs[0], q.inputs[2]); i = n.new('ShaderNodeTexImage'); i.image = leaf; tr = n.new('ShaderNodeBsdfTransparent'); r = n.new('ShaderNodeMixShader'); l.new(i.outputs[1], r.inputs[0]); l.new(tr.outputs[0], r.inputs[1]); l.new(q.outputs[0], r.inputs[2]); last = r.outputs[0]
    l.new(last, o.inputs[0]); return m
def mesh(name, pos, tri, col, mat, glow=None, uv=None):
    m = bpy.data.meshes.new(name); n, k = len(pos), len(tri); m.vertices.add(n); m.vertices.foreach_set('co', turn(pos).astype(np.float32).ravel()); m.loops.add(k*3); m.loops.foreach_set('vertex_index', tri.astype(np.int32).ravel()); m.polygons.add(k); m.polygons.foreach_set('loop_start', np.arange(0, k*3, 3, dtype=np.int32)); m.update()
    a = m.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(n)].astype(np.float32).ravel())
    if glow is not None: a = m.color_attributes.new('glow', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[glow, np.ones(n)].astype(np.float32).ravel())
    if uv is not None: u = m.uv_layers.new(name='uv'); u.data.foreach_set('uv', uv[tri.ravel()].astype(np.float32).ravel())
    m.materials.append(mat); o = bpy.data.objects.new(name, m); sc.collection.objects.link(o); return o
lay, tint, glow = D['layer'], D['tint'], D['glow']; take = TAKE[lay][:, None]; col = lin(MEAN[lay]*(1 - take + take*tint)); col = np.minimum(col, .82)
shine = {'golden': 0., 'dusk': 1., 'night': 1.}[TIME]; g = np.where(glow[:, None] >= 100, (glow[:, None]/255.)**2*np.array([1., .60, .28]), 0.)*shine; g[(lay == L['signs']) & (glow == 255)] = (1., .22, .5); g[(lay == L['signs']) & (glow < 255)] = 0
city = mesh('city', D['pos'], D['idx'], col, material('city', 2.2 if shine else 0.), glow=g, uv=np.c_[D['lm'][:, 0]/W, D['lm'][:, 1]/HH])
if len(D['rest']): r = D['rest'].reshape(-1, 3); mesh('rest', r, np.arange(len(r)).reshape(-1, 3), np.full((len(r), 3), .35), material('rest'))
# leaves, cloth and water: they throw shade and colour
im = None
from PIL import Image
a = np.asarray(Image.open(OUT + 'skins.png')); i = L['sprig']; a = a[i//6*512:i//6*512 + 512, i % 6*512:i % 6*512 + 512]; im = bpy.data.images.new('sprig', 512, 512, alpha=True); im.pixels.foreach_set((a[::-1].astype(np.float32)/255).ravel()); q = D['leaf']
if len(q):
    p, u, v, l, k = q[:, :3], q[:, 3:6], q[:, 6:9], q[:, 9], q[:, 10].astype(int); P = np.stack([p - u - v, p + u - v, p + u + v, p - u + v], 1).reshape(-1, 3); T = (np.arange(len(q))[:, None]*4 + np.array([[0, 1, 2, 0, 2, 3]])).reshape(-1, 3); o = np.array([[0, .5], [.5, .5], [0, 0], [.5, 0]])[k][:, None]; U = (o + np.array([[0, 0], [.5, 0], [.5, .5], [0, .5]])[None]).reshape(-1, 2); C = np.repeat(lin(np.array([[.42, .50, .24], [.42, .50, .24], [.80, .34, .52], [.55, .58, .30]]))[k], 4, 0); mesh('leaves', P, T, C, material('leaves', leaf=im), uv=U)
P, T, C = [], [], []
for x0, z0, x1, z1, y0, y1, n, _ in J['cloth']: k = len(P); P += [(x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0)]; T += [(k, k + 1, k + 2), (k, k + 2, k + 3)]; C += [lin(np.array(CLOTH.get(n, (.9, .88, .84))))]*4
if P: m = material('cloth'); mesh('cloth', np.array(P), np.array(T), np.array(C), m)
P, T, C = [], [], []; dye = dict(teal=(.10, .34, .36), dark=(.03, .09, .11), indigo=(.05, .08, .40), saffron=(.85, .42, .05), rose=(.70, .08, .20))
for w in M['POOLS']:
    if w['c'] == 'dark': continue # shallow: the game draws it over the floor
    k = len(P); y = w['y']; t = lin(np.array(dye[w['c']])*(.9 if w['c'] in ('teal', 'dark') else 1))
    if 'r' in w: q = [(w['x'] + w['r']*math.cos(a), y, w['z'] - w['r']*math.sin(a)) for a in np.linspace(0, 2*math.pi, 17)[:-1]]; P += q; T += [(k, k + j, k + j + 1) for j in range(1, 15)]; C += [t]*16
    else: P += [(w['x0'], y, w['z1']), (w['x1'], y, w['z1']), (w['x1'], y, w['z0']), (w['x0'], y, w['z0'])]; T += [(k, k + 1, k + 2), (k, k + 2, k + 3)]; C += [t]*4
mesh('water', np.array(P), np.array(T), np.array(C), material('water'))
# the sky, the sun or the moon, the lamps
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; h_, w_ = 512, 1024; A, E = np.meshgrid((np.arange(w_) + .5)/w_*2*math.pi - math.pi, (np.arange(h_) + .5)/h_*math.pi - math.pi/2) # blender: u = .5 looks along -y... the direction is put together the way its picture nodes read it
d = np.stack([np.sin(A)*np.cos(E), np.sin(E), np.cos(A)*np.cos(E)], -1); d = np.stack([-d[..., 0], d[..., 1], d[..., 2]], -1); s = sky(d, TIME, disc=False).astype(np.float32); si = bpy.data.images.new('sky', w_, h_, float_buffer=True, is_data=True); si.pixels.foreach_set(np.dstack([s, np.ones((h_, w_))]).astype(np.float32).ravel()); e = n.new('ShaderNodeTexEnvironment'); e.image = si; l.new(e.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = {'golden': .85, 'dusk': .95, 'night': .8}[TIME]
SKYDIR = d
if TIME != 'dusk':
    v = SUN[TIME]; k = bpy.data.lights.new('sun', 'SUN'); k.energy = {'golden': 11.5, 'night': .42}[TIME]; k.color = {'golden': (1., .70, .40), 'night': (.62, .78, 1.)}[TIME]; k.angle = math.radians({'golden': 1.1, 'night': .8}[TIME]); o = bpy.data.objects.new('sun', k); from mathutils import Vector; o.rotation_euler = Vector((v[0], -v[2], v[1])).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(o)
if True: # by day only the lamps under a roof are on
    KIND = dict(warm=((1., .62, .30), 3.0), bulb=((1., .70, .40), 5.4), garden=((1., .72, .42), 9.), fire=((1., .46, .16), 5.), pool=((.25, .85, .80), 3.4), neon=((1., .24, .52), 1.6)); boost = {'golden': 1.9, 'dusk': 1., 'night': .95}[TIME]; roof = lambda q: q['c'] in ('warm', 'pool', 'fire')
    pts = [(q['x'], q['y'] - (.18 if q.get('hang') else 0), q['z'], *KIND[q['c']], q['p'], .12) for q in M['LAMPS'] if shine or roof(q)] + ([(x, y, z, (1., .55, .22), 1., 9., .05) for x, y, z in J['niche']] if shine else [])
    for x, y, z, co, k, p, r in pts: q = bpy.data.lights.new('l', 'POINT'); q.energy = p*k*boost; q.color = co; q.shadow_soft_size = r; o = bpy.data.objects.new('l', q); o.location = (x, -z, y); sc.collection.objects.link(o)
def denoise(a): # Intel's filter for light maps, which Blender brings along
    p = glob.glob(sys.prefix + '/lib/python*/site-packages/bpy/lib/libOpenImageDenoise.so*')
    if not p: print('no denoiser found'); return a
    [ctypes.CDLL(f, mode=ctypes.RTLD_GLOBAL) for f in sorted(glob.glob(os.path.dirname(p[0]) + '/libtbb.so*'))[:1]]; o = ctypes.CDLL(sorted(p)[0]); P_ = ctypes.c_void_p; S_ = ctypes.c_size_t
    for f, r, q in (('oidnNewDevice', P_, [ctypes.c_int]), ('oidnCommitDevice', None, [P_]), ('oidnNewFilter', P_, [P_, ctypes.c_char_p]), ('oidnSetSharedFilterImage', None, [P_, ctypes.c_char_p, P_, ctypes.c_int, S_, S_, S_, S_, S_]), ('oidnSetFilterBool', None, [P_, ctypes.c_char_p, ctypes.c_bool]), ('oidnCommitFilter', None, [P_]), ('oidnExecuteFilter', None, [P_]), ('oidnGetDeviceError', ctypes.c_int, [P_, ctypes.POINTER(ctypes.c_char_p)])): getattr(o, f).restype = r; getattr(o, f).argtypes = q
    dv = o.oidnNewDevice(1); o.oidnCommitDevice(dv); f = o.oidnNewFilter(dv, b'RT'); a = np.ascontiguousarray(a, np.float32); out = np.zeros_like(a); h, w = a.shape[:2]
    for n_, b in ((b'color', a), (b'output', out)): o.oidnSetSharedFilterImage(f, n_, b.ctypes.data, 3, w, h, 0, 0, 0)
    o.oidnSetFilterBool(f, b'hdr', True); o.oidnCommitFilter(f); o.oidnExecuteFilter(f); m = ctypes.c_char_p(); e = o.oidnGetDeviceError(dv, ctypes.byref(m)); print('denoised' if not e else ('denoiser says', m.value)); return a if e else out
def fill(a): # points behind a frame, a step or a crate get no light at all. Their neighbours lend them some, or dark blotches would grow around every arch
    def near(m, f): # the smallest or the biggest of a point and its eight neighbours
        for ax in (0, 1): m = f(f(m, np.roll(m, 1, ax)), np.roll(m, -1, ax))
        return m
    k = a.max(-1); hole = near(near(k <= np.median(k)*FLOOR, np.minimum), np.maximum); half = near(hole, np.maximum) & ~hole # the points at the edge of a hole are half dark: they go as well
    w = np.where(hole | half, 0., 1.).astype(np.float32); c = a*w[..., None]; up = [(c, w)] # weighted halves, down to a few points, and back up again
    while min(up[-1][1].shape) > 4:
        c, w = up[-1]; h, l = w.shape; h2, l2 = (h + 1)//2, (l + 1)//2; c = np.pad(c, ((0, h2*2 - h), (0, l2*2 - l), (0, 0))); w = np.pad(w, ((0, h2*2 - h), (0, l2*2 - l))); up.append((c.reshape(h2, 2, l2, 2, 3).sum((1, 3)), w.reshape(h2, 2, l2, 2).sum((1, 3))))
    c, w = up[-1]; v = c/np.maximum(w, 1e-6)[..., None]
    for c, w in up[-2::-1]: v = v.repeat(2, 0).repeat(2, 1)[:w.shape[0], :w.shape[1]]; v = np.where(w[..., None] > 0, c/np.maximum(w, 1e-6)[..., None], v)
    print('points without light', f'{hole.mean():.3f}', 'their edges', f'{half.mean():.3f}'); return v.astype(np.float32)
FLOOR = .001
if '--look' not in sys.argv:
    if '--again' in sys.argv: a = np.load(OUT + f'raw-{TIME}.npy').astype(np.float32) # only the last steps once more
    else:
        im = bpy.data.images.new('bake', W, HH, float_buffer=True, is_data=True); mat = city.data.materials[0]; nd = mat.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = im; mat.node_tree.nodes.active = nd; nd.select = True; bpy.context.view_layer.objects.active = city; city.select_set(True); print('scene', f'{time.time() - t0:.0f} s', flush=True)
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=14, margin_type='EXTEND', use_clear=True); a = np.zeros(W*HH*4, np.float32); im.pixels.foreach_get(a); a = a.reshape(HH, W, 4)[..., :3]; np.save(OUT + f'raw-{TIME}.npy', a.astype(np.float16)); print('baked', f'{time.time() - t0:.0f} s', 'middle', np.round(np.median(a.reshape(-1, 3), 0), 3), 'bright', np.round(np.percentile(a.reshape(-1, 3), 98, 0), 2), flush=True)
    a = denoise(fill(np.clip(a, 0, 30))); np.save(OUT + f'light-{TIME}.npy', a.astype(np.float16)); Image.fromarray((np.sqrt(np.clip(a[::-1]/{'golden': 4, 'dusk': 2, 'night': .7}[TIME], 0, 1))*255).astype(np.uint8)).save(OUT + f'light-{TIME}.png'); print('done', f'{time.time() - t0:.0f} s')
else: # a few plain pictures from the inside, to judge the light before the long bake
    c.samples = N; c.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 640, 400; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = {'golden': 0., 'dusk': .9, 'night': 1.4}[TIME]; cam = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o; from mathutils import Vector
    for i, (e, t, f) in enumerate([((-26, 1.7, 26), (4, -8, -6), 80), ((60, 1.7, 33), (60, 3.4, 0), 78), ((-58, 2.2, 28), (-58, 2.4, -20), 74), ((0, 1.7, -53), (8, 3.6, -78), 82)]):
        p, q = [Vector((a_[0], -a_[2], a_[1])) for a_ in (e, t)]; o.location = p; o.rotation_euler = (q - p).to_track_quat('-Z', 'Y').to_euler(); cam.angle = math.radians(f); sc.render.filepath = OUT + f'look-{TIME}-{i}.png'; bpy.ops.render.render(write_still=True); print(i, f'{time.time() - t0:.0f} s', flush=True)
