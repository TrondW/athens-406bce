"""Read a saved Cycles reference in game coordinates. No changes to the file."""
from mathutils import Quaternion, Vector
import bpy
import json
import math

scene = bpy.context.scene
camera = scene.camera
# The export applies +90 degrees around X. Return to Y-up before comparing.
convert = Quaternion((1, 0, 0), -math.pi / 2)
eye = convert @ camera.matrix_world.translation
q = convert @ camera.matrix_world.to_quaternion()
sun = next(o for o in scene.objects if o.type == 'LIGHT' and o.data.type == 'SUN')
direction = convert @ (sun.matrix_world.to_quaternion() @ Vector((0, 0, 1)))
print('MARKET_CAMERA ' + json.dumps(dict(
    hour=scene['localSolarHour'], eye=list(eye), direction=[q.x,q.y,q.z,q.w],
    sun=list(direction), lens=camera.data.lens, sensor=camera.data.sensor_width,
    width=scene.render.resolution_x, height=scene.render.resolution_y,
    aperture=camera.data.dof.aperture_fstop,
    packed=all(i.packed_file for i in bpy.data.images if i.source == 'FILE'),
)))
