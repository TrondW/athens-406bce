"""Make close inspection frames from the packed Parthenon study or after assembly.
Run Blender -b out/parthenon/Parthenon.blend -P pipeline/metope_study.py
or select a range with -- east 4 7 1400 24.
"""
from pathlib import Path
import bpy, json, math, sys
from mathutils import Vector

out = Path(__file__).resolve().parents[1]/'out'/'parthenon'
data = json.loads((out/'stone.json').read_text())
frames = next(m['instances'] for m in data['meshes'] if m['material']=='madder' and len(m['instances'])==92)
scene = bpy.context.scene
camera = scene.camera
lamp, = [o for o in scene.objects if o.type=='LIGHT' and o.data.type=='SUN']
sides = dict(east=(0,-1,0), west=(0,1,0), north=(1,0,0), south=(-1,0,0))
up = Vector((0,0,1))

def study(wall, first, last, width, samples):
    normal = Vector(sides[wall])
    right = up.cross(normal)
    positions = [Vector((m[12],-m[14],m[13])) for m in frames if normal.dot(Vector((m[8],-m[10],m[9])))>.99]
    positions.sort(key=right.dot)
    if not 1 <= first <= last <= len(positions):
        raise ValueError('No such panels')
    start,end = positions[first-1],positions[last-1]
    center = (start+end)*.5
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = (end-start).length+1.95
    camera.data.dof.use_dof = False
    camera.location = center + normal*8 - up*1.98
    camera.rotation_euler = (center-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x = width
    scene.render.resolution_y = round(width*1.96/camera.data.ortho_scale)
    scene.render.resolution_percentage = 100
    scene.cycles.samples = samples
    scene.view_settings.exposure = .1
    lamp.rotation_euler = (-normal + right*.94 - up*.42).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath = str(out/f'{wall}-{first}-{last}.png')
    bpy.ops.render.render(write_still=True, scene=scene.name)

args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if len(args)==5 and args[0] in sides:
    study(args[0],*map(int,args[1:]))
else:
    for side,begin,end in [('east',4,7),('west',9,12),('south',7,10),('north',28,31)]:
        study(side,begin,end,1480,18)
