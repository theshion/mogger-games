"""The light of the museum, worked out by Cycles: OUT=folder SAMPLES=64 python bake.py 0|1|air ... -> raw-0.npy (ground floor and outside), raw-1.npy (upper floor), raw-air.npy (light in the air, for people and things: [height, z, x, side, colour])"""
import json, math, os, sys, time; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import bpy, numpy as np
from mathutils import Vector
from look import *
OUT = os.environ.get('OUT', H + '/../out/gallery/') + '/'; N = int(os.environ.get('SAMPLES', '64')); K = float(os.environ.get('SMALL', '1')); t0 = time.time(); POWER = 3.
SUN, SUNP, SKYP = (-.52, .60, .61), 6.5, .85 # where it stands, how strong, how bright the sky is
LIGHT = dict(warm=(1., .88, .70), gold=(1., .78, .48), white=(1., .97, .92), cool=(.80, .90, 1.), sky=(.86, .94, 1.), blue=(.42, .56, 1.), pink=(1., .56, .78))
D = dict(np.load(OUT + 'hall.npz')); J = json.load(open(OUT + 'hall.json')); MEAN = np.load(OUT + 'mean.npy'); TAKE = np.load(OUT + 'take.npy'); W, HIGH = 2048, D['high']
turn = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1) # y up -> z up
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.render.use_persistent_data = True; c = sc.cycles; c.device = 'CPU'; c.samples = N; c.use_adaptive_sampling = False; c.max_bounces = 5; c.diffuse_bounces = 5; c.transparent_max_bounces = 8; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.use_light_tree = True
def material(name, light=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial'); a = n.new('ShaderNodeVertexColor'); a.layer_name = 'col'; d = n.new('ShaderNodeBsdfDiffuse'); l.new(a.outputs[0], d.inputs[0]); last = d.outputs[0]
    if light: e = n.new('ShaderNodeEmission'); l.new(a.outputs[0], e.inputs[0]); e.inputs[1].default_value = light; last = e.outputs[0]
    m.cycles.emission_sampling = 'NONE'; l.new(last, o.inputs[0]); return m
def mesh(name, pos, tri, col, mat, uv=None):
    m = bpy.data.meshes.new(name); n, k = len(pos), len(tri); m.vertices.add(n); m.vertices.foreach_set('co', turn(pos).astype(np.float32).ravel()); m.loops.add(k*3); m.loops.foreach_set('vertex_index', tri.astype(np.int32).ravel()); m.polygons.add(k); m.polygons.foreach_set('loop_start', np.arange(0, k*3, 3, dtype=np.int32)); m.update(); a = m.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(n)].astype(np.float32).ravel())
    if uv is not None: u = m.uv_layers.new(name='uv'); u.data.foreach_set('uv', uv[tri.ravel()].astype(np.float32).ravel())
    m.materials.append(mat); o = bpy.data.objects.new(name, m); sc.collection.objects.link(o); return o
def part(T, i): use, inv = np.unique(T[i], return_inverse=True); return use, inv.reshape(-1, 3)
lay = D['layer'].astype(int); take = TAKE[lay][:, None]; col = np.clip(MEAN[lay]*(1 - take + take*D['tint']), 0, 1)**2.; col = np.minimum(col, .82); T3 = D['idx'].astype(int); glow = D['glow'].astype(int)[T3[:, 0]]; l3 = lay[T3[:, 0]]; shine = (l3 == L['stars']) & (glow > 100); mp = D['map'][T3[:, 0]].astype(int); HALL = []
for k in (0, 1): use, t = part(T3, (mp == k) & ~shine); HALL.append(mesh(f'hall{k}', D['pos'][use], t, col[use], material(f'hall{k}'), D['lm'][use]/np.array([W, HIGH[k]])))
use, t = part(T3, shine); mesh('stars', D['pos'][use], t, np.tile((.10, .15, .42), (len(use), 1)), material('stars', .55))
f = OUT + 'things.npz'
if os.path.exists(f): # furniture, statues, plants: they are not in the picture, but they throw shade and lend their colour
    q = np.load(f); use, t = part(q['idx'].astype(int), ~q['lamp']); mesh('things', q['pos'][use], t, q['col'][use], material('things')) # without the lamps: they would stand in their own light
else:
    M = json.load(open(OUT + 'map.json')); P, T = [], []; hard = ('wall', 'panel', 'slab', 'roof', 'ground', 'brick', 'glass', 'rail', 'stairs', 'cheek', 'balcony', 'tree')
    for s in M['S']:
        if s['m'] in hard: continue
        n = len(P); x0, x1, y0, y1, z0, z1 = [s[k] for k in ('x0', 'x1', 'y0', 'y1', 'z0', 'z1')]; P += [(x, y, z) for y in (y0 + .02, y1) for z in (z0, z1) for x in (x0, x1)]; T += [(n + a, n + b, n + c_) for a, b, c_ in ((0, 1, 5), (0, 5, 4), (2, 6, 7), (2, 7, 3), (0, 4, 6), (0, 6, 2), (1, 3, 7), (1, 7, 5), (4, 5, 7), (4, 7, 6))]
    mesh('boxes', np.array(P), np.array(T), np.full((len(P), 3), .4), material('boxes'))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.62, .80, 1., 1); bg.inputs[1].default_value = SKYP
k = bpy.data.lights.new('sun', 'SUN'); k.energy = SUNP; k.color = (1., .93, .80); k.angle = math.radians(1.6); o = bpy.data.objects.new('sun', k); o.rotation_euler = Vector((SUN[0], -SUN[2], SUN[1])).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(o)
for l in J['lamps']:
    if l['k'] == 'area': q = bpy.data.lights.new('l', 'AREA'); q.shape = 'RECTANGLE'; q.size, q.size_y = l['w'], l['d']
    elif l['k'] == 'spot': q = bpy.data.lights.new('l', 'SPOT'); q.spot_size = math.radians(l['cone']); q.spot_blend = .7; q.shadow_soft_size = l['r']
    else: q = bpy.data.lights.new('l', 'POINT'); q.shadow_soft_size = l['r']
    q.energy = l['p']*POWER; q.color = [v**2. for v in LIGHT[l['c']]]; o = bpy.data.objects.new('l', q); o.location = (l['x'], -l['z'], l['y']); sc.collection.objects.link(o); to = l.get('to')
    if to: o.rotation_euler = Vector((to[0] - l['x'], -(to[2] - l['z']), to[1] - l['y'])).to_track_quat('-Z', 'Y').to_euler()
STEP, AX, AZ, AY = 1.6, np.arange(66)*1.6 - 44.2, np.arange(51)*1.6 - 46.2, np.array((.6, 1.7, 3.6, 6.2, 7.3, 9.4)); WAY6 = np.array(((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)), float)
def go(o, im, samples):
    for m in o.data.materials: tree = m.node_tree; nd = tree.nodes.new('ShaderNodeTexImage'); nd.image = im; tree.nodes.active = nd; nd.select = True
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); c.samples = samples; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=0 if o.name == 'air' else 6, margin_type='EXTEND', use_clear=True); a = np.zeros(im.size[0]*im.size[1]*4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)[..., :3]
def air(): # at every point a cube as small as a pea; each of its sides is one point of a picture
    g = np.stack(np.meshgrid(np.arange(len(AY)), np.arange(len(AZ)), np.arange(len(AX)), indexing='ij'), -1).reshape(-1, 3); p = np.stack([AX[g[:, 2]], AY[g[:, 0]], AZ[g[:, 1]]], 1); n = len(p)*6; w_ = 512; h_ = -(-n//w_); e = .012; P = []
    for a in WAY6: u = np.roll(a, 1)*1.; v = np.cross(a, u); P.append(np.stack([a*e - u*e - v*e, a*e + u*e - v*e, a*e + u*e + v*e, a*e - u*e + v*e]))
    pos = (p[:, None, None] + np.stack(P)[None]).reshape(-1, 3); T = (np.arange(n)[:, None]*4 + np.array([[0, 1, 2, 0, 2, 3]])).reshape(-1, 3); i = np.arange(n); U = np.stack([(i % w_)[:, None] + np.array([0, 1, 1, 0])[None], (i//w_)[:, None] + np.array([0, 0, 1, 1])[None]], -1).reshape(-1, 2)/np.array([w_, h_]); o = mesh('air', pos, T, np.full((len(pos), 3), .5), material('air'), U); o.visible_diffuse = o.visible_shadow = o.visible_glossy = o.visible_transmission = False
    a = go(o, bpy.data.images.new('air', w_, h_, float_buffer=True, is_data=True), max(48, N)); out = np.zeros((len(AY), len(AZ), len(AX), 6, 3), np.float32); out[g[:, 0], g[:, 1], g[:, 2]] = a.reshape(-1, 3)[:n].reshape(-1, 6, 3); np.savez(OUT + 'raw-air.npz', a=np.clip(out, 0, 60).astype(np.float16), x=AX, y=AY, z=AZ); print('air', out.shape, f'{time.time() - t0:.0f} s')
def things(): # the light at every point of everything that stands around: tiny squares that look where the surface looks
    q = np.load(OUT + 'things.npz'); p, nn = q['pos'], q['nor']; n = len(p); u = np.cross(nn, np.where(np.abs(nn[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]])); u /= np.maximum(np.linalg.norm(u, axis=1), 1e-9)[:, None]; v = np.cross(nn, u); e = .003; c_ = p + nn*.010; pos = np.stack([c_ - u*e - v*e, c_ + u*e - v*e, c_ + u*e + v*e, c_ - u*e + v*e], 1).reshape(-1, 3); w_ = 640; h_ = -(-n//w_); T = (np.arange(n)[:, None]*4 + np.array([[0, 1, 2, 0, 2, 3]])).reshape(-1, 3); i = np.arange(n); U = np.stack([(i % w_)[:, None] + np.array([0, 1, 1, 0])[None], (i//w_)[:, None] + np.array([0, 0, 1, 1])[None]], -1).reshape(-1, 2)/np.array([w_, h_]); fl = np.cross(pos[T[::2, 1]] - pos[T[::2, 0]], pos[T[::2, 2]] - pos[T[::2, 0]]); print('looks right', float(((fl*nn).sum(1) > 0).mean())); o = mesh('air', pos, T, np.full((len(pos), 3), .5), material('dots'), U); o.visible_diffuse = o.visible_shadow = o.visible_glossy = o.visible_transmission = False
    a = go(o, bpy.data.images.new('dots', w_, h_, float_buffer=True, is_data=True), N).reshape(-1, 3)[:n]; np.save(OUT + 'raw-things.npy', np.clip(a, 0, 60).astype(np.float16)); print('things', n, 'middle', np.round(np.median(a, 0), 3), f'{time.time() - t0:.0f} s')
if __name__ == '__main__':
    print('scene', f'{time.time() - t0:.0f} s', len(T3), 'faces', len(J['lamps']), 'lamps', flush=True)
    for a in sys.argv[1:]:
        if a in ('air', 'things'): globals()[a](); continue
        k = int(a); t1 = time.time(); im = bpy.data.images.new(f'bake{k}', int(W*K), int(HIGH[k]*K), float_buffer=True, is_data=True); q = go(HALL[k], im, N); np.save(OUT + f'raw-{k}.npy', np.clip(q, 0, 60).astype(np.float16)); print(k, q.shape, f'{time.time() - t1:.0f} s', 'middle', np.round(np.median(q.reshape(-1, 3), 0), 3), 'bright', np.round(np.percentile(q.reshape(-1, 3), 98, 0), 2), flush=True)
