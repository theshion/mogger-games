"""A quick look at a map before the light is baked: MAP=park OUT=folder SAMPLES=24 python view.py neon name x,y,z tx,ty,tz [name x,y,z tx,ty,tz ...]   ->  view-<name>.png"""
import os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); os.environ['BOTH'] = '1'
from bake import *; from mathutils import Vector
sc.render.resolution_x, sc.render.resolution_y = 900, 560; sc.render.film_transparent = False; c.samples = int(os.environ.get('SAMPLES', '24')); c.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = float(os.environ.get('EV', '.6'))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 22; cam.data.clip_end = 2000; A_ = [a for a in sys.argv[1:] if a != TIME]; p3 = lambda s: Vector((lambda x, y, z: (x, -z, y))(*map(float, s.split(','))))
for n_, a, b in zip(A_[::3], A_[1::3], A_[2::3]): a, b = p3(a), p3(b); cam.location = a; cam.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = OUT + f'view-{n_}.png'; bpy.ops.render.render(write_still=True)
