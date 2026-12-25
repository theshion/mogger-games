"""Blender helpers: scenes, materials and simple shapes. Everything here is made from numbers, no files from anywhere."""
import bpy, math, os, sys, random
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

def fresh(engine='CYCLES', samples=48):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = engine
    c = s.cycles; c.samples = max(6, int(samples*float(os.environ.get('Q', 1)))); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.use_adaptive_sampling = True; c.adaptive_threshold = float(os.environ.get('NOISE', .02)); c.max_bounces = 6; c.sample_clamp_indirect = 4
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'; s.render.use_persistent_data = True
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; return s
def world(c=(.02, .025, .03), k=1.):
    b = bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value = (*c, 1); b.inputs[1].default_value = k
def link(o, parent=None): bpy.context.scene.collection.objects.link(o); o.parent = parent; return o
def mesh(name, v, f, mat=None, smooth=True, sub=0, solid=0., parent=None):
    name = getattr(name, 'name', name); m = bpy.data.meshes.new(name); m.from_pydata([tuple(map(float, p)) for p in v], [], [tuple(map(int, q)) for q in f]); m.update(); o = link(bpy.data.objects.new(name, m), parent)
    if smooth: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    if mat: m.materials.append(mat)
    if solid: x = o.modifiers.new('solid', 'SOLIDIFY'); x.thickness = solid; x.offset = -1
    if sub: x = o.modifiers.new('sub', 'SUBSURF'); x.levels = x.render_levels = sub
    return o
def grid(name, P, mat=None, loop=False, **k):
    """P: rows x columns x 3"""
    P = np.asarray(P, float); r, c = P.shape[:2]; f = [(i*c + j, i*c + (j+1) % c, (i+1)*c + (j+1) % c, (i+1)*c + j) for i in range(r-1) for j in range(c if loop else c-1)]
    return mesh(name, P.reshape(-1, 3), f, mat, **k)
def lathe(name, prof, mat=None, n=48, at=(0, 0, 0), f=None, **k):
    a = np.linspace(0, 2*math.pi, n, endpoint=False); P = np.array([[(r*math.cos(t), r*math.sin(t), z) for t in a] for r, z in prof])
    if f: P = f(P, a)
    return grid(name, P + np.array(at), mat, loop=True, **k)
def box(name, size, at, mat=None, bevel=.01, rot=(0, 0, 0), parent=None, seg=2):
    x, y, z = [q/2 for q in size]; v = [(a*x, b*y, c*z) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]; f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = mesh(name, v, f, mat, smooth=False, parent=parent); o.location = at; o.rotation_euler = rot
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = min(bevel, min(x, y, z)*.95); b.segments = seg; b.harden_normals = False
    return o
def tube(name, pts, r, mat=None, n=12, parent=None, taper=None, cap=True):
    pts = np.array(pts, float); T = np.gradient(pts, axis=0); T[[0, -1]] = pts[1] - pts[-2] if np.allclose(pts[0], pts[-1]) else T[[0, -1]]; T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; u = np.cross(T[0], (0, 0, 1) if abs(T[0][2]) < .9 else (1, 0, 0)); rows = []
    for i, p in enumerate(pts):
        u = u - T[i]*(u @ T[i]); u /= np.linalg.norm(u) + 1e-9; w = np.cross(T[i], u); q = r*(taper[i] if taper is not None else 1); rows.append([p + q*(math.cos(a)*u + math.sin(a)*w) for a in np.linspace(0, 2*math.pi, n, endpoint=False)])
    if cap: rows = [[pts[0]]*n] + rows + [[pts[-1]]*n]
    return grid(name, rows, mat, loop=True, parent=parent)
def ball(name, r, at, mat=None, scale=(1, 1, 1), parent=None, n=24):
    a = np.linspace(0, math.pi, n//2 + 1); o = lathe(name, [(r*math.sin(t) + 1e-5, -r*math.cos(t)) for t in a], mat, n, parent=parent); o.location = at; o.scale = scale; return o

# ---------------------------------------------------------------- materials
class N:
    """small node builder"""
    def __init__(self, name):
        self.m = bpy.data.materials.new(name); self.m.use_nodes = True; self.t = self.m.node_tree; self.b = self.t.nodes['Principled BSDF']; self.out = self.t.nodes['Material Output']
    def n(self, kind, **k):
        x = self.t.nodes.new('ShaderNode' + kind)
        for a, b in k.items():
            if a.startswith('i_'): x.inputs[a[2:].replace('_', ' ')].default_value = b
            else: setattr(x, a, b)
        return x
    def l(self, a, b): self.t.links.new(a, b)
    def set(self, **k):
        for a, b in k.items(): i = self.b.inputs[a.replace('_', ' ')]; (self.l(b, i) if hasattr(b, 'is_output') else setattr(i, 'default_value', (*b, 1) if isinstance(b, tuple) and len(b) == 3 and i.type == 'RGBA' else b))
        return self
    def co(self, kind='Object', scale=1., loc=(0, 0, 0)):
        c = self.n('TexCoord'); m = self.n('Mapping'); m.inputs['Scale'].default_value = scale if isinstance(scale, tuple) else (scale,)*3; m.inputs['Location'].default_value = loc
        if kind == 'World': g = self.n('NewGeometry'); self.l(g.outputs['Position'], m.inputs[0])
        else: self.l(c.outputs[kind], m.inputs[0])
        return m.outputs[0]
    def noise(self, co, scale=5., detail=6., rough=.55, dist=0.):
        x = self.n('TexNoise', i_Scale=scale, i_Detail=detail, i_Roughness=rough, i_Distortion=dist); self.l(co, x.inputs['Vector']); return x.outputs['Fac'] if 'Fac' in x.outputs else x.outputs[0]
    def ramp(self, f, *stops):
        x = self.n('ValToRGB'); e = x.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (p, c) in zip(e, stops): q.position = p; q.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        self.l(f, x.inputs[0]); return x.outputs[0]
    def mix(self, f, a, b, mode='MIX'):
        x = self.n('MixRGB', blend_type=mode)
        for i, q in enumerate((f, a, b)): (self.l(q, x.inputs[i]) if hasattr(q, 'is_output') else setattr(x.inputs[i], 'default_value', (*q, 1) if isinstance(q, tuple) else q))
        return x.outputs[0]
    def math(self, op, a, b=0.):
        x = self.n('Math', operation=op)
        for i, q in enumerate((a, b)): (self.l(q, x.inputs[i]) if hasattr(q, 'is_output') else setattr(x.inputs[i], 'default_value', q))
        return x.outputs[0]
    def bump(self, h, k=.3, d=.01):
        x = self.n('Bump', i_Strength=k, i_Distance=d); self.l(h, x.inputs['Height']); self.l(x.outputs[0], self.b.inputs['Normal']); return self
def plain(name, c, rough=.5, metal=0., **k): return N(name).set(Base_Color=c, Roughness=rough, Metallic=metal, **k).m
def glow(name, c, k): return N(name).set(Base_Color=(0, 0, 0), Emission_Color=c, Emission_Strength=k).m
def cloth(name, c, rough=.9, sheen=.4, scale=1.):
    n = N(name); co = n.co('Object', scale); a = n.noise(co, 9, 5); b = n.noise(co, 420, 2)
    n.set(Base_Color=n.mix(n.ramp(a, (.3, .72), (.7, 1.)), (0, 0, 0), c), Roughness=rough, Sheen_Weight=sheen, Sheen_Roughness=.45)
    return n.bump(n.math('ADD', n.math('MULTIPLY', a, .5), n.math('MULTIPLY', b, .35)), .35, .004).m
def brass(name='brass', c=(.55, .36, .13), rough=.32):
    n = N(name); a = n.noise(n.co('Object'), 14, 6); return n.set(Base_Color=n.mix(n.ramp(a, (.35, 0.), (.7, 1.)), tuple(q*.45 for q in c), c), Metallic=1., Roughness=n.ramp(a, (.3, rough + .25), (.7, rough))).bump(a, .08, .004).m
def light(kind, at, energy, c=(1, 1, 1), size=.3, rot=None, look=None, **k):
    l = bpy.data.lights.new('l', kind); l.energy = energy; l.color = c; o = link(bpy.data.objects.new('l', l)); o.location = at
    if kind == 'AREA': l.size = size
    elif kind != 'SUN': l.shadow_soft_size = size
    else: l.angle = size
    if rot: o.rotation_euler = rot
    if look is not None: o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    if kind == "AREA": o.visible_camera = False
    for a, b in k.items(): setattr(l, a, b)
    return o
def camera(at, look, w, h, ortho=None, lens=50., dof=None, fstop=2.8, shift=(0, 0)):
    c = bpy.data.cameras.new('c'); o = link(bpy.data.objects.new('c', c)); o.location = at; o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); s = bpy.context.scene; s.camera = o; c.lens = lens; c.shift_x, c.shift_y = shift
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    if dof: c.dof.use_dof = True; c.dof.focus_distance = dof; c.dof.aperture_fstop = fstop
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.resolution_percentage = int(100*float(os.environ.get('SIZE', 1))); return o
def shoot(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
