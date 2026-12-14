"""Rebuild two camera views in the saved market study. Run via street-portrait.mjs."""
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Quaternion, Vector
import numpy as np

costume, out, mode = sys.argv[sys.argv.index('--') + 1:]
folder = Path(out)
frames = json.loads((folder / 'shots.json').read_text())
scene = bpy.context.scene
conversion = Quaternion((1, 0, 0), math.pi / 2)
sun = next(obj for obj in scene.objects if obj.type == 'LIGHT' and obj.data.type == 'SUN')
direction = sun.matrix_world.to_quaternion() @ Vector((0, 0, 1))
for shot in frames:
    if abs(shot['hour'] - scene['localSolarHour']) > .001 or (direction - conversion @ Vector(shot['sun'])).length > .0001:
        raise ValueError('Market sunlight does not match the selected portrait')

with bpy.data.libraries.load(costume, link=False) as (src, dst):
    dst.objects = [name for name in src.objects if name.startswith('mat_')]
parts = {}
for part in dst.objects:
    if part.type != 'MESH':
        continue
    scene.collection.objects.link(part)
    mesh = part.data
    xyz = np.empty(len(mesh.vertices) * 3, dtype=np.float32)
    mesh.vertices.foreach_get('co', xyz)
    normals = np.empty(len(mesh.loops) * 3, dtype=np.float32)
    mesh.corner_normals.foreach_get('vector', normals)
    indices = np.empty(len(mesh.loops), dtype=np.int32)
    mesh.loops.foreach_get('vertex_index', indices)
    parts[part.name] = part, xyz.reshape(-1, 3), normals.reshape(-1, 3), indices

if not {'mat_eyes','mat_skin','mat_beard','mat_himation','mat_hair'}.issubset(parts):
    raise ValueError('Missing fitted portrait meshes')
eyes = parts['mat_eyes'][1].mean(axis=0)
pivot = eyes - np.array([0, -.078, .084])


def smooth(a, b, v):
    t = np.clip((v-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def posed(actor, origin):
    """Static approximation of the gaze and shoulder twist. No phonemes or footfall."""
    position = conversion @ (Vector((actor['x'], actor['y'], actor['z'])) - origin)
    for part, xyz, normals, indices in parts.values():
        part.scale = (actor['scale'],) * 3
        part.rotation_mode = 'XYZ'
        part.rotation_euler = (0, 0, actor['yaw'])
        part.location = position
        z = xyz[:, 2:3]
        neck = smooth(-.20, -.10, z - eyes[2])
        body = smooth(.74, 1.38, z)
        idle = math.sin(actor['phase'] * 4.49) * .225
        turn = (idle + actor['lookYaw'] * .28) * body * (1-neck) + actor['lookYaw'] * neck
        pitch = actor['lookPitch'] * neck

        def rotate(values, a, b):
            x, y, h = np.split(values, 3, axis=1)
            u = np.cos(a)*x - np.sin(a)*y
            v = np.sin(a)*x + np.cos(a)*y
            return np.hstack((u, np.cos(b)*v - np.sin(b)*h, np.sin(b)*v + np.cos(b)*h))

        vertices = rotate(xyz - pivot*neck, turn, pitch) + pivot*neck
        n = rotate(normals, turn[indices], pitch[indices])
        part.data.vertices.foreach_set('co', vertices.astype('float32').ravel())
        part.data.update()
        part.data.normals_split_custom_set(n.tolist())
    return position + Quaternion((0, 0, 1),actor['yaw']) @ (Vector(eyes) * actor['scale'])


draft = mode == 'draft'
scene.render.resolution_x, scene.render.resolution_y = 1440, 810
scene.render.resolution_percentage = 50 if draft else 100
scene.cycles.samples = 6 if draft else 48
scene.render.use_border = False
scene['study'] = 'Measured camera, actor origin and sunlight. Approximate gestures. Proxy paving and plaster.'
bpy.context.preferences.filepaths.file_preview_type = 'NONE'
optics = []
for shot in frames:
    name = shot['id']
    origin = Vector(shot['origin'])
    target = posed(shot['actor'], origin)
    camera = scene.camera
    camera.name = 'Damon • ' + name
    camera.location = conversion @ (Vector(shot['eye']) - origin)
    x,y,z,w = shot['direction']
    camera.rotation_mode = 'QUATERNION'
    camera.rotation_quaternion = conversion @ Quaternion((w,x,y,z))
    camera.data.sensor_fit = 'HORIZONTAL'
    camera.data.sensor_width = 36
    camera.data.lens = 18 * 9/16 / math.tan(math.radians(shot['fov'])/2)
    camera.data.dof.focus_distance = (target - camera.location).dot(camera.rotation_quaternion @ Vector((0,0,-1)))
    camera.data.dof.aperture_fstop = 3.5 if name == 'conversation' else 5.6
    bpy.context.view_layer.update()
    if not .2 < camera.data.dof.focus_distance < 5:
        raise ValueError('Portrait outside focus range')
    # Verify the evaluated camera, including parent transforms, in game space.
    eye = conversion.inverted() @ camera.matrix_world.translation + origin
    orientation = conversion.inverted() @ camera.matrix_world.to_quaternion()
    if (eye - Vector(shot['eye'])).length > .0005 or abs(orientation.dot(Quaternion((w,x,y,z)))) < .999999:
        raise ValueError('Camera moved after evaluation')
    optics.append(dict(lens=camera.data.lens, aperture=round(camera.data.dof.aperture_fstop,1)))
    for bounces, label in [(0,'direct'),(3,'bounce')]:
        scene.cycles.diffuse_bounces = bounces
        scene.render.filepath = str(folder / (name + '-' + label + '.png'))
        bpy.ops.render.render(write_still=True)
    if not draft and name == 'conversation':
        scene.render.filepath = '//conversation-bounce.png'
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_as_mainfile(filepath=str(folder / 'Athens-Damon.blend'), compress=True, copy=True)
(folder / 'optics.json').write_text(json.dumps(optics))
