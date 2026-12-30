"""The pictures around Act Natural: a line-up in front of the green cloth, in the light of one torch, and the traffic cone has the shadow of a person.
OUT=folder with skins.png and props.json  MH=folder of the figure  FONTS=folder with league.ttf and mono.ttf  python poster.py cover|icon|tile folder [samples]"""
import sys, time, bpy; from sheet import *; from mathutils import Vector; from PIL import Image, ImageDraw, ImageFont, ImageFilter
WHAT, TO, SPP = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 48; FONTS = os.environ['FONTS']; K_ = float(os.environ.get('SCALE', '1'))
#         size         the eye                 looks at             width of the view in degrees
SHOTS = dict(cover=(1280, 720, (-1.15, -8.6, 1.40), (-1.15, 0, 1.40), 45.5), icon=(640, 640, (.30, -8.6, 1.22), (.30, 0, 1.22), 20.5), tile=(1560, 660, (-1.55, -8.6, 1.22), (-1.55, 0, 1.22), 46.))
W_, H_, EYE, AT, FOV = SHOTS[WHAT]
sc, key = scene(int(W_*K_), int(H_*K_), SPP); bpy.data.objects.remove(key); sc.cycles.max_bounces = 6; sc.cycles.sample_clamp_indirect = 4; sc.cycles.blur_glossy = .6; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(os.environ.get('EXP', '0'))
wd = sc.world.node_tree.nodes['Background']; wd.inputs[0].default_value = (.10, .22, .30, 1); wd.inputs[1].default_value = .035
def link(o): sc.collection.objects.link(o); return o
def aim(o, at): o.rotation_euler = (Vector(at) - o.location).to_track_quat('-Z', 'Y').to_euler(); return o
def lamp(kind, at, to, watt, col, **a): l = bpy.data.lights.new('l', kind); l.energy = watt; l.color = col; [setattr(l, k, v) for k, v in a.items()]; o = link(bpy.data.objects.new('l', l)); o.location = at; return aim(o, to)

# ---------------------------------------------------------------- the cloth: it hangs, bends and lies on the floor. White lines tell how tall somebody is
X0, X1, TOP, R_, FRONT, PX = -5.8, 4.4, 3.4, .55, 3.6, 560
WAY = [(0, TOP - (TOP - R_)*i/40) for i in range(41)] + [(-R_*(1 - math.cos(a)), R_*(1 - math.sin(a))) for a in np.linspace(0, math.pi/2, 15)[1:]] + [(-R_ - (FRONT - R_)*i/18, 0.) for i in range(1, 19)]
LEN = np.concatenate([[0], np.cumsum([math.dist(a, b) for a, b in zip(WAY, WAY[1:])])])
def cloth():
    im = Image.new('RGB', (int((X1 - X0)*PX), int(LEN[-1]*PX)), (6, 150, 62)); d = ImageDraw.Draw(im); x = lambda v: (v - X0)*PX; y = lambda z: (TOP - z)*PX; f = ImageFont.truetype(FONTS + '/league.ttf', int(.27*PX)); r = np.random.default_rng(3); mask = Image.new('L', im.size, 0); m = ImageDraw.Draw(mask)
    for cm in range(60, 331, 10): t = .008 if cm % 50 == 0 else .0028; m.rectangle((0, y(cm/100 + t), im.size[0], y(cm/100 - t)), fill=235 if cm % 50 == 0 else 96)
    for cm in (100, 150, 200, 250, 300):
        for v in (-.98, 3.05): m.text((x(v), y(cm/100 + .022)), str(cm), font=f, fill=240, anchor='lb')
    n = Image.fromarray((r.random((im.size[1]//7, im.size[0]//7))*255).astype('uint8')).resize(im.size, Image.BILINEAR).filter(ImageFilter.GaussianBlur(3)); a = np.asarray(mask).astype(float)/255*np.clip((np.asarray(n).astype(float) - 88)/26, .25, 1)*np.interp(np.arange(im.size[0])/PX + X0, [-2.4, -1.3], [.30, 1.])[None] # the paint is worn here and there, and paler where the title stands
    im = Image.fromarray((np.asarray(im)*(1 - a[..., None]) + np.array([236, 240, 232])*a[..., None]).astype('uint8')); im.save(TO + '/cloth.png'); xs = np.linspace(X0, X1, 260); v, uv = [], []
    for i, (yy, z) in enumerate(WAY):
        for u in xs: hang = min(1, LEN[i]/1.2)*(1 if z > .02 else .35); q = .034*math.sin(u*2.3 + .6*math.sin(u*.9)) + .021*math.sin(u*6.1 + 1.3*math.sin(LEN[i]*.8 + u)) + .010*math.sin(u*13. + LEN[i]*2.2); k = min(1, max(0, (z - 0)/R_)) if z < R_ else 1; v.append((u, yy - q*hang*k, z + abs(q)*hang*(1 - k)*.5)); uv.append(((u - X0)/(X1 - X0), 1 - LEN[i]/LEN[-1]))
    n = len(xs); f = [(i*n + j, i*n + j + 1, (i + 1)*n + j + 1, (i + 1)*n + j) for i in range(len(WAY) - 1) for j in range(n - 1)]; me = bpy.data.meshes.new('cloth'); me.from_pydata(v, [], f); me.polygons.foreach_set('use_smooth', [True]*len(f)); l = me.uv_layers.new(name='UVMap'); ix = np.array(f).ravel(); l.data.foreach_set('uv', np.array(uv)[ix].ravel().astype(np.float32))
    mt = bpy.data.materials.new('cloth'); mt.use_nodes = True; nt = mt.node_tree; b = nt.nodes['Principled BSDF']; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(TO + '/cloth.png'); nt.links.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .92; b.inputs['Sheen Weight'].default_value = .04; b.inputs['Sheen Roughness'].default_value = .5; b.inputs['Specular IOR Level'].default_value = .15
    co = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (2.2, 2.2, .7); nt.links.new(co.outputs['Object'], mp.inputs[0]); no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 3.; no.inputs['Detail'].default_value = 5; no.inputs['Distortion'].default_value = 1.1; nt.links.new(mp.outputs[0], no.inputs['Vector']); bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .6; bp.inputs['Distance'].default_value = .035; nt.links.new(no.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal']); me.materials.append(mt); link(bpy.data.objects.new('cloth', me))
cloth()

# ---------------------------------------------------------------- the suspects
mat = material(); NAMED = {c['k']: c for c in CAT}
def put(k, x, y, turn=0., tint=0): c = NAMED[k]; me, _ = mesh(k, TINT[c['tints'][tint % len(c['tints'])]]); me.materials.append(mat); o = link(bpy.data.objects.new(k, me)); o.location = (x, y, .002); o.rotation_euler = (0, 0, math.radians(turn)); return o
HERO = (0., -1.10); cone = put('cone', *HERO, 14); cone.visible_shadow = False
put('cactus', -1.42, -.86, 20); put('fridge', 1.90, -.84, -24, 2); put('dirchair', -2.62, -.95, 32, 0); put('arcA', 3.02, -.90, -34); put('lampf', -3.62, -.80, 0, 0)
def bit(size, at, col=None, turn=0., cam=True): # a small box
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=(0, 0, math.radians(turn))); o = bpy.context.active_object; o.scale = size; m = bpy.data.materials.new('b'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*(col or (.5, .5, .5)), 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .7; o.data.materials.append(m); o.visible_camera = cam; return o
bit((.38, .38, .012), (*HERO, .006), turn=14, cam=False) # the cone stands on the floor, its own shadow is that of somebody else
for x, y in ((0, -1.72), (-1.42, -1.62), (1.90, -1.62), (-2.62, -1.62), (3.02, -1.62)): [bit((.20, .026, .001), (x, y, .0015), (.90, .88, .80), a) for a in (45, -45)] # tape on the floor: everybody has a mark

# ---------------------------------------------------------------- the person nobody sees. Hands together over the head, legs apart: the best cone they could think of
import people; Y_ = (0, 1, 0); X_ = (1, 0, 0); POSE = os.environ.get('POSE', 'cone'); people.Suit.curl = lambda self: None; s = people.Suit(); h = s.h # open hands
def both(b, deg, extra=()): return {b + '.L': [(Y_, -deg), *extra], b + '.R': [(Y_, deg), *extra]}
if POSE == 'cone': turn = {**both('clavicle', 17), **both('upperarm01', 107), **both('lowerarm01', 74), **both('wrist', -20), **both('upperleg01', 15), **both('foot', -15)}
else: turn = {'clavicle.L': [(Y_, -12)], 'upperarm01.L': [(Y_, -96)], 'lowerarm01.L': [(Y_, -78)], 'upperarm01.R': [(Y_, -8)], 'lowerarm01.R': [(Y_, -74)], **both('upperleg01', 9), **both('foot', -9)}
Z_ = -(1 - math.cos(math.radians(15 if POSE == 'cone' else 9)))*.86
f = [g for g in h.groups['body'] if h.v[g].mean(0)[2] > 1.33 and abs(h.v[g].mean(0)[0]) < .14]; me = bpy.data.meshes.new('head'); me.from_pydata(h.v.tolist(), [], f); s.parts.append((link(bpy.data.objects.new('head', me)), h.v, h.w)) # a head with ears
for o, q, w in s.parts:
    if not o.name.startswith(('suit', 'gloves', 'boots', 'sole', 'head')): bpy.data.objects.remove(o); continue
    v = h.pose(turn, v=q, w=w) + np.array([HERO[0], HERO[1] + .34, Z_ + .004]); o.data.vertices.foreach_set('co', v.astype(np.float32).ravel()); o.data.update(); o.visible_camera = o.visible_glossy = o.visible_diffuse = False

# ---------------------------------------------------------------- light: a torch from the left, a little blue from the hall, an amber lamp far away
T_ = (-2.55, -5.9, .82); C_ = (.42, 0, 1.24); warm = (1., .90, .74); lamp('SPOT', T_, C_, 1500, warm, spot_size=math.radians(31), spot_blend=.10, shadow_soft_size=.020); lamp('SPOT', T_, C_, 1500, warm, spot_size=math.radians(24), spot_blend=1., shadow_soft_size=.020)
lamp('AREA', (4.9, -2.6, 3.3), (0, -.8, .9), 34, (.36, .60, 1.), size=1.1); lamp('AREA', (-6.0, -2.4, 2.4), (-2.6, -.8, .8), 26, (1., .58, .22), size=.9)
cam = bpy.data.cameras.new('c'); co = link(bpy.data.objects.new('c', cam)); sc.camera = co; co.location = EYE; cam.angle = math.radians(FOV); aim(co, AT)
t = time.time(); sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = f'{TO}/{WHAT}.png'; bpy.ops.render.render(write_still=True); print('SHOT', WHAT, f'{time.time() - t:.0f} s')
