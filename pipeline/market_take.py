"""An animated Cycles detail from the packed, measured market study."""
import bpy
from mathutils import Vector
from pathlib import Path
import math
import numpy as np
import sys

out, mode = sys.argv[sys.argv.index('--')+1:]
out = Path(out)
scene = bpy.context.scene
assert scene['supportHeights'] != 'level ground'
camera = scene.camera
stall = next(o for o in scene.objects if o.name.startswith('Tripods • vendor'))
mesh = stall.data
n = len(mesh.vertices)
travel = np.empty(n, dtype=np.float32)
phase = np.empty_like(travel)
mesh.attributes['Stem phase'].data.foreach_get('value', phase)
mesh.attributes['Stem travel'].data.foreach_get('value', travel)
if not .005 < np.max(travel) < .025:
    raise ValueError('Unexpected stem displacement')
rest = np.empty(3*n, dtype=np.float32)
mesh.vertices.foreach_get('co',rest)
# Express sin(1.3 t + phase) as two shape keys. Stems and flowers move as
# one with the original renderer weights. The boards and fruit stay fixed.
stall.shape_key_add(name='Basis')
waves = []
for name, weight, at in [
        ('East breeze', .42*np.cos(phase), lambda t: math.sin(1.3*t)),
        ('Across the table', .42*np.sin(phase), lambda t: math.cos(1.3*t)),
        ('Gust', .58, lambda t: math.sin(2.2*t))]:
    shape = stall.shape_key_add(name=name, from_mix=False)
    delta = (weight*travel)[:, None] * np.array([.42,-1,.12],dtype=np.float32)
    shape.data.foreach_set('co', rest+delta.ravel())
    shape.slider_min = -1
    waves.append((shape,at))

def smooth(t):
    t = max(0, min(1, t))
    return t*t*(3-2*t)

scene.render.fps = 24
scene.frame_start,scene.frame_end = 1,120
scene.render.resolution_x, scene.render.resolution_y = 1536,768
scene.render.resolution_percentage = 50 if mode == 'check' else 100
scene.cycles.samples = 5 if mode == 'check' else 14
scene.cycles.use_denoising = True
scene.cycles.use_animated_seed = False
scene.cycles.diffuse_bounces = 3
scene.render.use_motion_blur = True
scene.render.motion_blur_shutter = .5
scene.render.use_persistent_data = True
camera.data.lens = 34
camera.data.sensor_fit = 'HORIZONTAL'
camera.data.dof.aperture_fstop = 3.25
camera.data.dof.aperture_blades = 9
camera.rotation_mode='QUATERNION'
for frame in range(0,122):
    u=(frame-1)/119
    k=.24*u+.76*smooth(u)
    focus=smooth((u-.17)/.46)
    eye=Vector((-.123-.562*k,-.548-.292*k-.048*math.sin(k*math.pi),.564-.182*k))
    target=Vector((.407-.281*smooth(u),.014,.352-.115*smooth(u)))
    forward=(target-eye).normalized()
    camera.location=eye
    camera.rotation_quaternion=forward.to_track_quat('-Z','Y')
    camera.keyframe_insert('location',frame=frame)
    camera.keyframe_insert('rotation_quaternion',frame=frame)
    flower=Vector((.385,-.057,.401))
    bride=Vector((-.090,-.105,.212))
    camera.data.dof.focus_distance=(flower.lerp(bride,focus)-eye).dot(forward)
    camera.data.dof.keyframe_insert('focus_distance',frame=frame)
    for key, at in waves:
        key.value = at(frame/24+1.64)
        key.keyframe_insert('value',frame=frame)
scene['study']='Tripods flower stall at 15:15. Five seconds at 24 fps. Camera and focus animated in Cycles, moving stems from game weights. Static proxy floor and wall.'
scene.frame_set(1)
if mode == 'check':
    for frame in [1,30,60,90,120]:
        scene.frame_set(frame)
        scene.render.filepath=str(out/f'check-{frame:03d}.png')
        bpy.ops.render.render(write_still=True)
else:
    scene.render.filepath='//frames/market-'
    bpy.context.preferences.filepaths.file_preview_type = 'NONE'
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'Tripods.blend'),compress=True)
    scene.render.filepath=str(out/'frames'/'market-')
    bpy.ops.render.render(animation=True)
