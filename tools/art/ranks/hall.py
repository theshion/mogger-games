# The hall of the ranks: three black plinths with a window for a picture, and a dice head in gold, silver and bronze on top.
#   python hall.py hall|poster|card OUT [quality]                 quality .1 is a rough look, 1 the finished picture
#   python hall.py trophy OUT quality gold|silver|bronze
#   python hall.py rank OUT quality 1..6                      the six ranks, one for each side of a dice
import bpy, bmesh, json, math, os, sys
from mathutils import Vector
WHAT, OUT, Q = sys.argv[1], os.path.abspath(sys.argv[2]), float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; D = bpy.data
METAL = {'gold': ((1.0, .56, .16), .17), 'silver': ((.80, .84, .90), .15), 'bronze': ((.78, .33, .13), .22), 'black': ((.045, .046, .05), .13)}

# ------------------------------------------------------------ materials
def mat(name, color, rough=.4, metal=0., glow=0., coat=0., bump=0., scale=60.):
    if name in D.materials: return D.materials[name]
    m = D.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    if glow: b.inputs['Emission Color'].default_value = (*color, 1); b.inputs['Emission Strength'].default_value = glow
    if bump: # fine unevenness, so that the light does not lie on it like on plastic
        t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 8
        r = n.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = rough * .75; r.inputs['To Max'].default_value = rough * 1.35
        u = n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .004
        n.links.new(t.outputs['Fac'], r.inputs['Value']); n.links.new(r.outputs['Result'], b.inputs['Roughness']); n.links.new(t.outputs['Fac'], u.inputs['Height']); n.links.new(u.outputs['Normal'], b.inputs['Normal'])
    return m
metal = lambda k, soft=0.: mat(f'{k}{soft}', METAL[k][0], METAL[k][1] + soft, 1., bump=.05 + soft * .2, scale=240)

# ------------------------------------------------------------ shapes
def put(name, mesh, m, parent=None):
    o = D.objects.new(name, mesh); S.collection.objects.link(o)
    if m: o.data.materials.append(m)
    if parent: o.parent = parent
    return o
def box(x, y, z, w, d, h, m, bevel=.01, parent=None): # middle of the bottom at x y z
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=(w, d, h), verts=b.verts); me = D.meshes.new('box'); b.to_mesh(me); b.free()
    o = put('box', me, m, parent); o.location = (x, y, z + h / 2)
    if bevel: v = o.modifiers.new('b', 'BEVEL'); v.width = bevel; v.segments = 4; v.harden_normals = True; me.shade_smooth()
    return o
def plate(points, depth, m, y=0., bevel=.0, parent=None, smooth=False): # a flat shape seen from the front, with a thickness
    c = D.curves.new('plate', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = depth / 2; c.bevel_depth = bevel; c.bevel_resolution = 5; c.resolution_u = 24
    s = c.splines.new('BEZIER' if smooth else 'POLY')
    if smooth:
        s.bezier_points.add(len(points) - 1)
        for p, (x, z) in zip(s.bezier_points, points): p.co = (x, z, 0); p.handle_left_type = p.handle_right_type = 'AUTO'
    else:
        s.points.add(len(points) - 1)
        for p, (x, z) in zip(s.points, points): p.co = (x, z, 0, 1)
    s.use_cyclic_u = True; o = put('plate', c, m, parent); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, y, 0)
    return o

def tube(parent, r, a, b, m):
    k = bmesh.new(); bmesh.ops.create_cone(k, segments=64, radius1=r * 1.12, radius2=r, depth=b - a, cap_ends=True); me = D.meshes.new('tube'); k.to_mesh(me); k.free(); me.shade_smooth(); o = put('tube', me, m, parent); o.location = (0, 0, (a + b) / 2); return o
def bust(parent, side, m): # rings from the neck down to the cut, flatter than they are wide
    k = bmesh.new(); rows = []; n = 72
    for i, (x, z) in enumerate(side):
        d = .13 + (.235 - .13) * min(1, i / 2.2) if i < 3 else .235 + .012 * (i - 3); p = 2 + min(1.1, i * .3) # rounder at the neck, squarer at the shoulders
        rows.append([k.verts.new((math.copysign(abs(math.cos(t)) ** (2 / p), math.cos(t)) * x, math.copysign(abs(math.sin(t)) ** (2 / p), math.sin(t)) * d, z)) for t in (j / n * math.tau for j in range(n))])
    for a, b in zip(rows, rows[1:]):
        for j in range(n): k.faces.new((a[j], b[j], b[(j + 1) % n], a[(j + 1) % n]))
    k.faces.new(rows[0]); k.faces.new(rows[-1][::-1]); bmesh.ops.recalc_face_normals(k, faces=k.faces); me = D.meshes.new('bust'); k.to_mesh(me); k.free(); me.shade_smooth()
    o = put('bust', me, m, parent); v = o.modifiers.new('s', 'SUBSURF'); v.levels = v.render_levels = 2; return o
FACE = {1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 4: [(-1, 1), (1, 1), (-1, -1), (1, -1)], 5: [(-1, 1), (1, 1), (0, 0), (-1, -1), (1, -1)], 6: [(-1, 1.12), (1, 1.12), (-1, 0), (1, 0), (-1, -1.12), (1, -1.12)]}
def ranked(n, parent): # the head of a rank: a colour of its own, the hollows filled with the second colour
    look = {1: ((.23, .23, .235), .78, 0, 0, (.02, .02, .022), 0), 2: ((.80, .77, .70), .3, 0, .6, (.02, .02, .022), 0), 3: ((.012, .075, .62), .22, 0, 1, (.85, .87, .9), 0), 4: ((.50, .008, .012), .2, 0, 1, (.012, .012, .014), 0), 5: ((.01, .01, .011), .12, 0, 1, (1, .004, .012), .55), 6: ((.93, .93, .95), .13, 1, 0, (.006, .006, .007), 0)}[n]
    m = mat('rank', look[0], look[1], look[2], coat=look[3], bump=.25 if n == 1 else .03, scale=60 if n == 1 else 200); p = mat('hollow', look[4], .3, glow=look[5], coat=.5)
    if n == 6: # chrome with a film like oil on it, another colour at every place and from every side
        k = m.node_tree; f = k.nodes['Principled BSDF']; t = k.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1.05; t.inputs['Detail'].default_value = 1.2; t.inputs['Distortion'].default_value = 1.6; co = k.nodes.new('ShaderNodeTexCoord'); k.links.new(co.outputs['Object'], t.inputs['Vector'])
        w = k.nodes.new('ShaderNodeLayerWeight'); w.inputs[0].default_value = .35; a = k.nodes.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = 1.9; k.links.new(t.outputs['Fac'], a.inputs[0]); k.links.new(w.outputs['Facing'], a.inputs[2]); fr = k.nodes.new('ShaderNodeMath'); fr.operation = 'FRACT'; k.links.new(a.outputs[0], fr.inputs[0])
        c = k.nodes.new('ShaderNodeValToRGB'); stops = [(0, (.95, .30, .62)), (.18, (.52, .34, .98)), (.38, (.20, .66, 1)), (.56, (.40, .98, .78)), (.74, (1, .92, .52)), (.88, (1, .56, .42)), (1, (.95, .30, .62))]; r = c.color_ramp
        while len(r.elements) < len(stops): r.elements.new(.5)
        for e, (at, v) in zip(r.elements, stops): e.position = at; e.color = (*v, 1)
        k.links.new(fr.outputs[0], c.inputs[0]); k.links.new(c.outputs[0], f.inputs['Base Color'])
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.bevel(b, geom=b.edges[:] + b.verts[:], offset=.15, segments=10, profile=.5, affect='EDGES'); me = D.meshes.new('head'); b.to_mesh(me); b.free(); me.shade_smooth(); o = put('head', me, m, parent)
    from mathutils import Matrix
    cut = bmesh.new(); g = .235; r = .112 if n < 6 else .1; side = {1: 2, 2: 3, 3: 1, 4: 5, 5: 4, 6: 5}[n]; top = next(k for k in (1, 2, 3, 4, 5, 6) if k not in (n, 7 - n, side, 7 - side))
    for k, ax in ((n, 'y'), (side, 'x'), (top, 'z')):
        for u, v in FACE[k]:
            at = {'y': (u * g, -.5, v * g), 'x': (.5, u * g, v * g), 'z': (u * g, v * g, .5)}[ax]; s = {'x': (.45, 1, 1), 'y': (1, .45, 1), 'z': (1, 1, .45)}[ax]
            bmesh.ops.create_uvsphere(cut, u_segments=48, v_segments=28, radius=r, matrix=Matrix.Translation(at) @ Matrix.Diagonal((*s, 1)))
    cm = D.meshes.new('cut'); cut.to_mesh(cm); cut.free(); cm.shade_smooth(); c = put('cut', cm, p, parent); c.hide_render = True
    v = o.modifiers.new('pips', 'BOOLEAN'); v.operation = 'DIFFERENCE'; v.object = c; v.solver = 'EXACT'; v.material_mode = 'TRANSFER'
    bpy.context.view_layer.update(); done = D.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = done; done.set_sharp_from_angle(angle=math.radians(28)); return o
def dice(m, pips, parent):
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.bevel(b, geom=b.edges[:] + b.verts[:], offset=.15, segments=10, profile=.5, affect='EDGES'); me = D.meshes.new('head'); b.to_mesh(me); b.free(); me.shade_smooth()
    o = put('head', me, m, parent); cut = bmesh.new(); g = .245
    face = {'front': [(-g, g), (g, g), (0, 0), (-g, -g), (g, -g)], 'side': [(-g, g), (0, 0), (g, -g)], 'other': [(-g, -g), (g, g)], 'top': [(0, 0)]}
    spots = [((x, -.5, z), (x, -.452, z), 'y') for x, z in face['front']] + [((.5, y, z), (.452, y, z), 'x') for y, z in face['side']] + [((-.5, y, z), (-.452, y, z), 'x') for y, z in face['other']] + [((x, y, .5), (x, y, .452), 'z') for x, y in face['top']]
    from mathutils import Matrix
    for at, _, ax in spots:
        s = {'x': (.42, 1, 1), 'y': (1, .42, 1), 'z': (1, 1, .42)}[ax]
        bmesh.ops.create_uvsphere(cut, u_segments=40, v_segments=24, radius=.118, matrix=Matrix.Translation(at) @ Matrix.Diagonal((*s, 1)))
    cm = D.meshes.new('cut'); cut.to_mesh(cm); cut.free(); c = put('cut', cm, None, parent); c.hide_render = True
    v = o.modifiers.new('pips', 'BOOLEAN'); v.operation = 'DIFFERENCE'; v.object = c; v.solver = 'EXACT'
    for _, at, ax in spots:
        me = D.meshes.new('pip'); b = bmesh.new(); s = {'x': (.05, 1, 1), 'y': (1, .05, 1), 'z': (1, 1, .05)}[ax]
        bmesh.ops.create_uvsphere(b, u_segments=40, v_segments=16, radius=.096, matrix=Matrix.Translation(at) @ Matrix.Diagonal((*s, 1))); b.to_mesh(me); b.free(); me.shade_smooth(); put('pip', me, pips, parent)
    return o
def trophy(kind, at, size, turn=-.3): # about 1.86 high before it is scaled
    e = D.objects.new('trophy', None); S.collection.objects.link(e)
    m, soft = metal(kind), metal(kind, .2); stone = mat('stone', (.008, .008, .009), .16, bump=.08, scale=14)
    pips = mat('pips-red', (1, .02, .04), .4, glow=9) if kind == 'black' else mat('pips', (.004, .004, .005), .12, coat=1)
    box(0, 0, 0, 1.12, .62, .17, stone, .014, e); box(0, 0, .17, .98, .5, .05, m, .01, e); plate([(-.24, .055), (.24, .055), (.24, .115), (-.24, .115)], .006, m, -.313, parent=e)
    # a bust in a black suit; the head, the shirt, the edges of the lapels and the tie are metal
    suit = mat('suit', (.012, .012, .014), .3, bump=.05, scale=180, coat=.6); shoulder = [(.13, .80), (.23, .745), (.40, .70), (.555, .635), (.64, .55), (.67, .42), (.685, .262), (.686, .25), (.686, .235)]
    bust(e, shoulder, suit)
    plate([(-.15, .80), (.15, .80), (.235, .70), (0, .245), (-.235, .70)], .02, soft, -.232, .004, e)
    for f in (-1, 1):
        lapel = [(f * .13, .83), (f * .20, .80), (f * .335, .665), (f * .285, .625), (f * .335, .575), (f * .035, .225), (f * .006, .27), (f * .215, .69)]
        plate([((x - f * .1) * 1.07 + f * .1, (z - .5) * 1.035 + .5) for x, z in lapel], .02, m, -.236, .003, e); plate(lapel, .02, suit, -.25, .004, e)
    plate([(-.062, .775), (.062, .775), (.04, .70), (-.04, .70)], .03, m, -.262, .008, e); plate([(-.036, .692), (.036, .692), (.082, .385), (0, .29), (-.082, .385)], .02, m, -.256, .008, e)
    tube(e, .15, .72, .95, m)
    h = D.objects.new('neck', None); S.collection.objects.link(h); h.parent = e; h.location = (0, 0, 1.4); h.rotation_euler = (math.radians(4), 0, turn)
    dice(m, pips, h)
    e.location = at; e.scale = (size,) * 3
    return e

# ------------------------------------------------------------ light and camera
def lamp(at, to, size, power, color=(1, 1, 1), tall=None):
    l = D.lights.new('lamp', 'AREA'); l.energy = power; l.color = color; l.shape = 'RECTANGLE'; l.size = size; l.size_y = tall or size
    o = D.objects.new('lamp', l); S.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False
    return o
def spot(at, to, power, angle, color=(1, 1, 1), soft=.08):
    l = D.lights.new('spot', 'SPOT'); l.energy = power; l.color = color; l.spot_size = math.radians(angle); l.spot_blend = .55; l.shadow_soft_size = soft
    o = D.objects.new('spot', l); S.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
def camera(x, z, dist, wide, w, h): # straight ahead, so that upright things stay upright. wide: how much of the scene fits across at y 0
    c = D.cameras.new('cam'); o = D.objects.new('cam', c); S.collection.objects.link(o); S.camera = o
    o.location = (x, -dist, z); o.rotation_euler = (math.pi / 2, 0, 0); c.sensor_width = 36; c.sensor_fit = 'HORIZONTAL'; c.lens = 36 * dist / wide
    S.render.resolution_x, S.render.resolution_y = w, h
    return o
def world(v): w = D.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (v, v, v * 1.05, 1)
def shoot(name, clear=False, samples=260):
    S.render.engine = 'CYCLES'; c = S.cycles; c.device = 'CPU'; c.samples = max(12, int(samples * Q)); c.use_adaptive_sampling = True; c.adaptive_threshold = .015; c.use_denoising = True; c.max_bounces = 8; c.volume_bounces = 0; c.sample_clamp_indirect = 6
    S.render.film_transparent = clear; S.view_settings.view_transform = 'Standard' if WHAT == 'rank' else 'AgX'; S.view_settings.look = 'None' if WHAT == 'rank' else 'AgX - Medium High Contrast'; S.view_settings.exposure = -.55 if WHAT == 'rank' else 0; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA' if clear else 'RGB'
    S.render.resolution_percentage = 100 if Q >= .5 else 50; S.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)

# ------------------------------------------------------------ the hall
PLINTH = {1: ('gold', 0., 1.72, 1.12, 1.03, 1.12), 2: ('silver', -1.17, 1.50, 1.04, .94, .98), 3: ('bronze', 1.17, 1.36, 1.04, .94, .98)} # metal, x, height, width, then the window: width and height
GLOW = {'gold': (1, .62, .25), 'silver': (.78, .88, 1), 'bronze': (1, .42, .2)}
def plinth(n, y=0.):
    kind, x, h, w, pw, ph = PLINTH[n]; d = .9; stone = marble(); top = h - .05
    box(x, y + d / 2, 0, w, d, h, stone, .012)
    glass = mat('window', (.012, .013, .015), .08, coat=1); line = mat('line-' + kind, GLOW[kind], .5, glow=2.6); rim = metal(kind)
    box(x, y - .004, top - ph, pw, .012, ph, glass, 0)
    t = .008 # a thin line of light around the window
    for a in ((x, top, pw + 2 * t, t), (x, top - ph - t, pw + 2 * t, t)): box(a[0], y - .006, a[1], a[2], .012, a[3], line, 0)
    for s in (-1, 1): box(x + s * (pw / 2 + t / 2), y - .006, top - ph, t, .012, ph, line, 0)
    box(x, y + d / 2, h, w * .9, d * .8, .02, rim, .006)
    trophy(kind, (x, y + d / 2 - .05, h + .02), .385 if n == 1 else .33, {1: -.12, 2: .3, 3: -.34}[n])
    c = tuple(.45 + .55 * v for v in GLOW[kind]); spot((x, y - 1.5, 5.2), (x, y + .35, h + .35), 230 if n == 1 else 150, 17, c, .1); cone((x, y + d / 2, h), 6.2, .16, .62, c, .11 if n == 1 else .06)
    return [x - pw / 2, x + pw / 2, top - ph, top]
def marble(pale=.30): # black stone with a few pale veins
    if 'marble' in D.materials: return D.materials['marble']
    m = mat('marble', (.012, .012, .0135), .17, coat=.4); n = m.node_tree; b = n.nodes['Principled BSDF']; at = n.nodes.new('ShaderNodeNewGeometry')
    warp = n.nodes.new('ShaderNodeTexNoise'); warp.inputs['Scale'].default_value = 1.7; warp.inputs['Detail'].default_value = 9; warp.inputs['Roughness'].default_value = .62; n.links.new(at.outputs['Position'], warp.inputs['Vector'])
    off = n.nodes.new('ShaderNodeMath'); off.operation = 'SUBTRACT'; off.inputs[1].default_value = .5; n.links.new(warp.outputs['Fac'], off.inputs[0]); flat = n.nodes.new('ShaderNodeMath'); flat.operation = 'ABSOLUTE'; n.links.new(off.outputs[0], flat.inputs[0])
    vein = n.nodes.new('ShaderNodeMapRange'); vein.inputs['From Min'].default_value = 0; vein.inputs['From Max'].default_value = .011; vein.inputs['To Min'].default_value = 1; vein.inputs['To Max'].default_value = 0; n.links.new(flat.outputs[0], vein.inputs['Value'])
    some = n.nodes.new('ShaderNodeTexNoise'); some.inputs['Scale'].default_value = 1.1; n.links.new(at.outputs['Position'], some.inputs['Vector']); few = n.nodes.new('ShaderNodeMapRange'); few.inputs['From Min'].default_value = .46; few.inputs['From Max'].default_value = .66; n.links.new(some.outputs['Fac'], few.inputs['Value'])
    both = n.nodes.new('ShaderNodeMath'); both.operation = 'MULTIPLY'; n.links.new(vein.outputs['Result'], both.inputs[0]); n.links.new(few.outputs['Result'], both.inputs[1])
    mix = n.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.inputs[6].default_value = (.012, .012, .0135, 1); mix.inputs[7].default_value = (pale, pale, pale * 1.07, 1); n.links.new(both.outputs[0], mix.inputs[0]); n.links.new(mix.outputs[2], b.inputs['Base Color'])
    return m
def cone(at, top, r1, r2, color, much): # light one can see in the air, falling on a trophy
    k = bmesh.new(); bmesh.ops.create_cone(k, segments=96, radius1=r2, radius2=r1, depth=top - at[2], cap_ends=False); me = D.meshes.new('cone'); k.to_mesh(me); k.free(); me.shade_smooth()
    m = D.materials.new('beam'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); out = n.nodes.new('ShaderNodeOutputMaterial'); add = n.nodes.new('ShaderNodeAddShader'); em = n.nodes.new('ShaderNodeEmission'); tr = n.nodes.new('ShaderNodeBsdfTransparent'); em.inputs[0].default_value = (*color, 1)
    co = n.nodes.new('ShaderNodeTexCoord'); sep = n.nodes.new('ShaderNodeSeparateXYZ'); n.links.new(co.outputs['Generated'], sep.inputs[0]); fall = n.nodes.new('ShaderNodeMapRange'); fall.inputs['From Min'].default_value = 0; fall.inputs['From Max'].default_value = .5; fall.inputs['To Min'].default_value = .12; n.links.new(sep.outputs['Z'], fall.inputs['Value'])
    lw = n.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .5; edge = n.nodes.new('ShaderNodeMath'); edge.operation = 'SUBTRACT'; edge.inputs[0].default_value = 1; n.links.new(lw.outputs['Facing'], edge.inputs[1]); soft = n.nodes.new('ShaderNodeMath'); soft.operation = 'POWER'; soft.inputs[1].default_value = 2.4; n.links.new(edge.outputs[0], soft.inputs[0])
    a = n.nodes.new('ShaderNodeMath'); a.operation = 'MULTIPLY'; n.links.new(fall.outputs['Result'], a.inputs[0]); n.links.new(soft.outputs[0], a.inputs[1]); p = n.nodes.new('ShaderNodeMath'); p.operation = 'MULTIPLY'; p.inputs[1].default_value = much; n.links.new(a.outputs[0], p.inputs[0]); n.links.new(p.outputs[0], em.inputs[1])
    n.links.new(em.outputs[0], add.inputs[0]); n.links.new(tr.outputs[0], add.inputs[1]); n.links.new(add.outputs[0], out.inputs[0]); o = put('cone', me, m); o.location = (at[0], at[1], (top + at[2]) / 2); o.visible_shadow = False; o.visible_diffuse = False
def hall(back=2.6):
    world(.006); floor = mat('floor', (.014, .014, .016), .1, bump=.12, scale=5); box(0, 0, -.1, 40, 30, .1, floor, 0)
    wall = mat('wall', (.075, .078, .088), .42, bump=.2, scale=20)
    box(0, back + .5, 0, 40, .1, 12, wall, 0)
    for i in range(-22, 23): box(i * .36, back + .3, 0, .13, .34, 12, wall, .012) # ribs
    lamp((0, back - .5, 6.4), (0, back + .5, .4), 10, 900, (.66, .78, 1), .25) # light runs down the ribs
    for x, c in ((-3.4, (.6, .75, 1)), (3.4, (1, .62, .45))): lamp((x, -1.2, 2.3), (0, .3, 1.3), .5, 62, c, 3.4)
    lamp((0, -3.4, 4.6), (0, .3, 1.7), 3.2, 60, (1, .97, .92), .8)
if WHAT in ('hall', 'poster'):
    hall(); frames = {n: plinth(n) for n in PLINTH}
    if WHAT == 'hall': W, H, wide, mid = 1300, 1000, 3.62, 1.17
    else: W, H, wide, mid = 1080, 1350, 3.75, .54
    dist = 9.; camera(0, 1.5, dist, wide, W, H).data.shift_y = (mid - 1.5) / wide
    k = W / wide; rect = {n: [round(v, 2) for v in ((W / 2 + a * k) / W * 100, (H / 2 - (t - mid) * k) / H * 100, (b - a) * k / W * 100, (t - bo) * k / H * 100)] for n, (a, b, bo, t) in frames.items()}
    json.dump(rect, open(os.path.join(OUT, WHAT + '.json'), 'w')); print(rect); shoot(WHAT, samples=420)
elif WHAT == 'card': # one tall slab for a single person
    hall(); w, h, pw, ph, top = 2.5, 3.0, 1.12, 1.12, 2.72; x0 = -.52; box(0, .45, 0, w, .9, h, marble(.10), .014); box(0, .45, h, w * .97, .8, .02, metal('silver'), .006)
    line = mat('line', (.86, .92, 1), .5, glow=2.6); glass = mat('window', (.012, .013, .015), .08, coat=1); t = .008; box(x0, -.004, top - ph, pw, .012, ph, glass, 0)
    for z in (top, top - ph - t): box(x0, -.006, z, pw + 2 * t, .012, t, line, 0)
    for s in (-1, 1): box(x0 + s * (pw / 2 + t / 2), -.006, top - ph, t, .012, ph, line, 0)
    W, H, wide, mid = 1080, 1350, 2.72, 1.5; camera(0, 1.5, 9., wide, W, H).data.shift_y = (mid - 1.5) / wide; k = W / wide
    json.dump({'1': [round(v, 2) for v in ((W / 2 + (x0 - pw / 2) * k) / W * 100, (H / 2 - (top - mid) * k) / H * 100, pw * k / W * 100, ph * k / H * 100)]}, open(os.path.join(OUT, 'card.json'), 'w')); spot((0, -1.5, 5.2), (0, .35, h), 200, 30, (.9, .95, 1), .1); shoot(WHAT, samples=420)
else:
    world(.02); one = sys.argv[4]
    lamp((-2.6, -2.2, 2.4), (0, 0, 1), .5, 60, (1, 1, 1), 3.2); lamp((2.7, -1.6, 1.8), (0, 0, 1), .45, 48, (1, .95, .9), 3.); lamp((0, -3, 4.2), (0, 0, 1.2), 2.2, 50, (1, 1, 1), .7); lamp((0, 2.2, 3.2), (0, 0, 1.2), 2.4, 90, (1, 1, 1), .5); lamp((0, -5, .6), (0, 0, 1), 3, 12, (.8, .88, 1), .4)
    if WHAT == 'trophy': trophy(one, (0, 0, 0), 1, -.36); camera(0, 1.02, 9, 1.6, 480, 600).data.shift_y = -.035
    else:
        e = D.objects.new('neck', None); S.collection.objects.link(e); e.location = (0, 0, 1); e.rotation_euler = (math.radians(9), 0, -.42); ranked(int(one), e); camera(.03, 1.0, 9, 1.42, 320, 320)
    if WHAT == 'rank':
        lamp((-.4, -4.4, 3.4), (0, 0, 1), 3.4, 70, (1, 1, 1), 1.6); lamp((3.4, -.2, .4), (0, 0, 1), 1.2, 40, (.9, .95, 1), 1.8)
        if one == '6': lamp((-3.8, -3.3, 2.1), (0, 0, 1), 3.6, 46, (1, 1, 1), 1.5); lamp((-3.4, -3.8, .1), (0, 0, 1), 3.4, 28, (1, 1, 1), 1.7); lamp((4.4, 1.2, 1.4), (0, 0, 1), 3, 90, (1, 1, 1), 3)
    shoot(f'{WHAT}-{one}', True, 320)
