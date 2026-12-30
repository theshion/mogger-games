"""Looks at the lot: pictures from chosen places, drawn by Cycles with the real surfaces and lamps. view.py <place|x,y,z,X,Y,Z ...> [top] [dark] [bare]; needs lot.py --shape before, and things.json for the things."""
import sys, time, bpy; from sheet import *
from lot import LIGHT, PL
SPP = int(os.environ.get('SPP', '40')); W_, H_ = [int(v) for v in os.environ.get('SIZE', '960x540').split('x')]; SH = os.environ.get('SHOTS', OUT + '/../shots/lot/'); os.makedirs(SH, exist_ok=True)
args = [a for a in sys.argv[1:] if a not in ('top', 'dark', 'bare')]; TOP, DARK, BARE = [k in sys.argv for k in ('top', 'dark', 'bare')]
z = np.load(OUT + 'shape.npz'); V, T, LAY, FARS = z['pos'], z['idx'], z['layer'] & 63, z['far']
def find(place, n=2): # where one sees the most: points and directions
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    sc = rs.EmbreeScene(robust=True); t = T[FARS == 0]; TriangleMesh(sc, V.astype(np.float32), t.astype(np.int32)); eyes = np.array(json.load(open(OUT + 'eyes.json')), np.float32); p = M['PLACES'][PL.index(place)]; m = (abs(eyes[:, 0] - p['x']) < 20.5) & (abs(eyes[:, 2] - p['z']) < 19.5) & (eyes[:, 1] > 1.2) & (eyes[:, 1] < 3.2); e = eyes[m]; r = np.random.default_rng(4); e = e[r.choice(len(e), min(len(e), 260), replace=False)]; best = []
    a = np.arange(36)/36*2*np.pi; hs_ = (-.18, 0, .16); d = np.array([(math.sin(w), h, math.cos(w)) for w in a for h in hs_], np.float32); o = np.repeat(e, len(d), 0).astype(np.float32); l = np.asarray(sc.run(o, np.tile(d, (len(e), 1)), output=1)['tfar']); l = np.minimum(np.where(np.isfinite(l), l, 40.), 26.).reshape(len(e), 36, 3)
    for q, l_ in zip(e, l):
        s = l_.mean(1); lo = l_.min(1)
        for k in range(36): w = [(k + j) % 36 for j in range(-4, 5)]; best.append((float(s[w].mean() + .5*np.sort(s[w])[1] - (6 if lo[w].min() < 1.2 else 0)), tuple(q), k))
    best.sort(key=lambda b: -b[0]); out = []
    for v, q, k in best:
        if all(math.hypot(q[0] - c[0], q[2] - c[2]) > 9 or abs((k - j + 18) % 36 - 18) > 8 for c, j in out): out.append((q, k))
        if len(out) >= n: break
    return [(*q, q[0] + math.sin(a[k])*5, q[1] - .45, q[2] + math.cos(a[k])*5) for q, k in out]
shots = []
for a in args:
    if ',' in a: shots.append((a.replace(',', '_')[:40], [float(v) for v in a.split(',')]))
    elif TOP: p = M['PLACES'][PL.index(a)]; shots.append((a + '-top', [p['x'], 60, p['z'], p['x'], 0, p['z']]))
    else: shots += [(f'{a}-{i}', c) for i, c in enumerate(find(a, int(os.environ.get('N', '2'))))]
sc, key = scene(W_, H_, SPP); sc.render.use_persistent_data = True; bpy.data.objects.remove(key); sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 4; sc.cycles.transparent_max_bounces = 16; sc.cycles.use_light_tree = True; sc.cycles.sample_clamp_indirect = 6; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.16, .24, .46, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = .28 if not TOP else 1.2; sc.view_settings.exposure = float(os.environ.get('EXP', '.9')); mat = material()
def plain(name, col, rough, alpha): m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Alpha'].default_value = alpha; return m
def put(name, p, uv, lay, glow, tint, ix, mt):
    me = bpy.data.meshes.new(name); n, k = len(p), len(ix); me.vertices.add(n); me.vertices.foreach_set('co', np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1).astype(np.float32).ravel()); me.loops.add(k*3); me.loops.foreach_set('vertex_index', ix.astype(np.int32).ravel()); me.polygons.add(k); me.polygons.foreach_set('loop_start', np.arange(0, k*3, 3, dtype=np.int32)); me.update()
    for a, t, v in (('map', 'FLOAT_VECTOR', np.c_[uv, np.zeros(n)]), ('lay', 'FLOAT', lay), ('glow', 'FLOAT', glow/255.), ('tint', 'FLOAT_COLOR', np.c_[tint, np.ones(n)])): q = me.attributes.new(a, t, 'POINT'); q.data.foreach_set({'FLOAT': 'value', 'FLOAT_VECTOR': 'vector', 'FLOAT_COLOR': 'color'}[t], np.asarray(v, np.float32).ravel())
    me.materials.append(mt); return me
def part(name, keep, mt): t = T[keep]; use, inv = np.unique(t, return_inverse=True); me = put(name, V[use], z['uv'][use], LAY[use].astype(float), z['glow'][use].astype(float), z['tint'][use], inv.reshape(-1, 3), mt); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
l3 = LAY[T[:, 0]]; near_ = FARS == 0
if TOP: near_ &= ~((V[T][..., 1].min(1) > 3.4) & (np.abs(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])[:, 1]) > .3)) & (V[T][..., 1].min(1) < 9.3)
part('lot', near_ & (l3 < 61), mat); part('glass', near_ & (l3 == 62), plain('glass', (.5, .6, .66), .05, .10)); part('water', near_ & (l3 == 61), plain('water', (.03, .12, .15), .04, 1.))
if os.path.exists(OUT + 'things.json') and not BARE: # the things of one round
    import made; seen = {}; TH = json.load(open(OUT + 'things.json')); ctr = [s[1] for s in shots]
    for k, t, x, y, zz, a in TH:
        if min(math.hypot(x - c[0], zz - c[2]) for c in ctr) > (42 if not TOP else 34): continue
        if (k, t) not in seen: me, n = mesh(CAT[k]['k'], TINT[CAT[k]['tints'][t % len(CAT[k]['tints'])]]); me.materials.append(mat); seen[k, t] = me
        o = bpy.data.objects.new('t', seen[k, t]); o.location = (x, -zz, y); o.rotation_euler = (0, 0, a); sc.collection.objects.link(o)
for l in M['LAMPS']:
    if DARK and not l.get('safe') or min(math.hypot(l['x'] - q[1][0], l['z'] - q[1][2]) for q in shots) > 62: continue
    c = [v**2.2 for v in LIGHT.get(l['c'], (1, 1, 1))]; to = l.get('to')
    if l.get('w') or to: k = bpy.data.lights.new('l', 'SPOT'); k.spot_size = math.radians(l.get('w', 100)); k.spot_blend = .5; k.shadow_soft_size = l.get('s', .3)
    else: k = bpy.data.lights.new('l', 'POINT'); k.shadow_soft_size = l.get('s', .3)
    k.energy = l['p']*float(os.environ.get('LIGHT', '1')); k.color = c; o = bpy.data.objects.new('l', k); o.location = (l['x'], -l['z'], l['y'] - (.12 if l.get('panel') or l.get('hang') else 0)); sc.collection.objects.link(o)
    if to: from mathutils import Vector; o.rotation_euler = Vector((to[0] - l['x'], -(to[2] - l['z']), to[1] - l['y'])).to_track_quat('-Z', 'Y').to_euler()
from mathutils import Vector
for name, c in shots:
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; co.location = (c[0], -c[2], c[1]); cam.clip_end = 400
    if TOP: cam.type = 'ORTHO'; cam.ortho_scale = 56; co.rotation_euler = (0, 0, 0)
    else: cam.angle = math.radians(float(os.environ.get('FOV', '84'))); co.rotation_euler = Vector((c[3] - c[0], -(c[5] - c[2]), c[4] - c[1])).to_track_quat('-Z', 'Y').to_euler()
    t = time.time(); sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 90; sc.render.filepath = SH + name + ('-dark' if DARK else '') + '.jpg'; bpy.ops.render.render(write_still=True); print('SHOT', name, [round(v, 1) for v in c], f'{time.time() - t:.0f} s', flush=True)
