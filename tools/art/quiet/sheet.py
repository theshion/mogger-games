"""Looks at the things: a sheet with 28 of them on it, drawn by Cycles with the real surfaces. sheet.py <number of the sheet | names...>"""
import os, sys, time, bpy; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from made import *
TIN, cat = TINT, CAT
def material():
    m = bpy.data.materials.new('skin'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear()
    def node(k, **a): q = n.new('ShaderNode' + k); [setattr(q, x, y) for x, y in a.items()]; return q
    def math_(op, a, b=None, c=None):
        q = node('Math', operation=op)
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: l.new(v, q.inputs[i])
        return q.outputs[0]
    if not os.path.exists(OUT + 'skins-a.png') or os.path.getmtime(OUT + 'skins-a.png') < os.path.getmtime(OUT + 'skins.png'):
        from PIL import Image; q = Image.open(OUT + 'skins.png'); q.convert('RGB').save(OUT + 'skins-rgb.png'); q.getchannel('A').save(OUT + 'skins-a.png')
    img, im2 = bpy.data.images.load(OUT + 'skins-rgb.png'), bpy.data.images.load(OUT + 'skins-a.png'); img.colorspace_settings.name = im2.colorspace_settings.name = 'Non-Color'; rows = round(img.size[1]/512)
    uv = node('Attribute', attribute_name='map'); s = node('SeparateXYZ'); l.new(uv.outputs['Vector'], s.inputs[0]); la = node('Attribute', attribute_name='lay').outputs['Fac']; gl = node('Attribute', attribute_name='glow').outputs['Fac']; ti = node('Attribute', attribute_name='tint').outputs['Color']; tk = node('Attribute', attribute_name='take').outputs['Fac']
    lr = math_('ROUND', la); col = math_('MODULO', lr, 6); row = math_('FLOOR', math_('DIVIDE', lr, 6)); U = math_('DIVIDE', math_('ADD', col, math_('MAXIMUM', .002, math_('MINIMUM', .998, math_('FRACT', s.outputs[0])))), 6); V = math_('SUBTRACT', 1., math_('DIVIDE', math_('SUBTRACT', math_('ADD', row, 1), math_('MAXIMUM', .002, math_('MINIMUM', .998, math_('FRACT', s.outputs[1])))), rows))
    c = node('CombineXYZ'); l.new(U, c.inputs[0]); l.new(V, c.inputs[1]); t = node('TexImage', image=img, interpolation='Linear'); l.new(c.outputs[0], t.inputs[0]); t2 = node('TexImage', image=im2, interpolation='Linear'); l.new(c.outputs[0], t2.inputs[0]); art = math_('GREATER_THAN', lr, ART - .5)
    mx = node('Mix', data_type='RGBA', blend_type='MULTIPLY'); l.new(t.outputs['Color'], mx.inputs[6]); l.new(ti, mx.inputs[7]); a_ = math_('ADD', math_('MULTIPLY', t2.outputs['Color'], math_('SUBTRACT', 1, art)), art); l.new(a_, mx.inputs[0]); g = node('Gamma'); l.new(mx.outputs[2], g.inputs[0]); g.inputs[1].default_value = 2.
    b = node('BsdfPrincipled'); l.new(g.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .5; e = math_('MULTIPLY', gl, math_('ADD', math_('MULTIPLY', t2.outputs['Color'], art), math_('SUBTRACT', 1, art))); l.new(g.outputs[0], b.inputs['Emission Color']); l.new(math_('MULTIPLY', e, 2.2), b.inputs['Emission Strength'])
    tr = node('BsdfTransparent'); ms = node('MixShader'); cut = math_('MULTIPLY', math_('MULTIPLY', math_('GREATER_THAN', lr, L['cut'] - .5), math_('LESS_THAN', lr, L['cut'] + .5)), math_('LESS_THAN', t2.outputs['Color'], .5)); l.new(cut, ms.inputs[0]); l.new(b.outputs[0], ms.inputs[1]); l.new(tr.outputs[0], ms.inputs[2]); o = node('OutputMaterial'); l.new(ms.outputs[0], o.inputs[0]); return m
def mesh(k, tint, near=True):
    make(k); f = np.array(FAR); s = np.array(SZ); keep = (f == 0) if near else ((f == 1) | (s > .23)); ix = np.array(IX)[keep]; p = np.array(P, float); me = bpy.data.meshes.new(k); v = np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1); me.from_pydata(v.tolist(), [], ix.tolist())
    def attr(n, t, a): q = me.attributes.new(n, t, 'POINT'); q.data.foreach_set({'FLOAT': 'value', 'FLOAT_VECTOR': 'vector', 'FLOAT_COLOR': 'color'}[t], np.asarray(a, np.float32).ravel())
    col = np.array([(tuple(tint) + (1,)) if len(c) == 4 else tuple(c) + (1,) for c in TI], np.float32); attr('map', 'FLOAT_VECTOR', np.concatenate([np.array(UV), np.zeros((len(P), 1))], 1)); attr('lay', 'FLOAT', LA); attr('glow', 'FLOAT', np.array(GL)/255.); attr('tint', 'FLOAT_COLOR', col); return me, len(ix)
def scene(w, h, spp=24):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4; sc.render.resolution_x, sc.render.resolution_y = w, h; sc.view_settings.view_transform = 'Standard'; sc.render.threads_mode = 'AUTO'
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.55, .62, .75, 1); wd.node_tree.nodes['Background'].inputs[1].default_value = .55
    a = bpy.data.lights.new('key', 'AREA'); a.energy = 1500; a.size = 5; a.color = (1, .93, .82); o = bpy.data.objects.new('key', a); sc.collection.objects.link(o); return sc, o
if __name__ == '__main__':
    from PIL import Image, ImageDraw, ImageFont; args = sys.argv[1:]; per = 28; near = 'far' not in args; args = [a for a in args if a != 'far']
    names = NAMES if args and args[0].isdigit() else args; pages = [int(args[0])] if args and args[0].isdigit() else [0]
    BYK = {c['k']: c for c in cat}; BYK = {k.split('__')[0]: v for k, v in BYK.items()}; BYK.update({k: BYK[k.split('__')[0]] for k in VAR})
    for k in EXTRA: make(k); lo, hi = bounds(); d = hi - lo; BYK[k] = dict(k=k, w=float(d[0]), h=float(d[1]), d=float(d[2]), tints=['white'], lo=float(lo[1]), mx=float(lo[0] + hi[0])/2)
    for pg in pages:
        part = names[pg*per:(pg + 1)*per] if args[0].isdigit() else names; nx = 7 if len(part) > 12 else min(len(part), 4); ny = math.ceil(len(part)/nx); W, HH = 1680, int(1680/nx*ny*1.02)
        sc, key = scene(W, HH, 14 if len(part) > 12 else 24); mat = material(); fl = bpy.data.materials.new('floor'); fl.use_nodes = True; fl.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.16, .17, .19, 1); info = []
        for i, k in enumerate(part):
            c = BYK[k]; tint = TIN[(c['tints'] or ['white'])[0]]; me, n = mesh(k, tint, near); me.materials.append(mat); o = bpy.data.objects.new(k, me); sc.collection.objects.link(o); q = 1/max(c['w'], c['h'], c['d'])*.86; o.scale = (q, q, q); X, Y = (i % nx)*1.5, -(i//nx)*1.5; o.location = (X - c.get('mx', 0)*q, 0, Y - c.get('lo', 0)*q); o.rotation_euler = (0, 0, math.radians(-28)); info.append((k, n, c))
            pm = bpy.data.meshes.new('f'); pm.from_pydata([(X - .74, -.8, Y - .001), (X + .74, -.8, Y - .001), (X + .74, .8, Y - .001), (X - .74, .8, Y - .001), (X + .74, .8, Y + 1.4), (X - .74, .8, Y + 1.4)], [], [(0, 1, 2, 3), (3, 2, 4, 5)]); pm.materials.append(fl); fo = bpy.data.objects.new('f', pm); sc.collection.objects.link(fo)
        cx, cz = (nx - 1)*.75, -(ny - 1)*.75 + .44; cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = nx*1.5; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); el = math.radians(20); co.location = (cx, -20*math.cos(el), cz + 20*math.sin(el)); co.rotation_euler = (math.pi/2 - el, 0, 0); sc.camera = co
        if max(cam.ortho_scale, 0) and HH > W: cam.ortho_scale = nx*1.5*HH/W
        key.location = (cx - 6, -11, cz + 7); key.rotation_euler = (math.radians(58), 0, math.radians(-30)); f = '%s/../shots/sheet/%s' % (OUT, ('s%d' % pg if args[0].isdigit() else 'x-' + part[0]) + ('' if near else '-far')); sc.render.filepath = f + '.png'; t = time.time(); bpy.ops.render.render(write_still=True)
        im = Image.open(f + '.png').convert('RGB'); d = ImageDraw.Draw(im); ft = ImageFont.truetype(os.environ['FONT'], 19); px = W/(nx*1.5) if HH <= W else HH/cam.ortho_scale
        for i, (k, n, c) in enumerate(info): d.text((W/2 + ((i % nx)*1.5 - cx)*px - .7*px, HH/2 - ((-(i//nx)*1.5 - cz)*math.cos(el))*px + .16*px), '%s %d' % (k, n), font=ft, fill=(140, 255, 170))
        im.save(f + '.jpg', quality=88); print(f, '%.0f s' % (time.time() - t))
