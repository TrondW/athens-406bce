"""Render a walker's sphere from three surveyed points in the east room.
blender -b out/parthenon/Parthenon.blend -P pipeline/naos-panoramas.py
"""
from pathlib import Path
import bpy, json, math
from mathutils import Vector
folder=Path(bpy.data.filepath).parent/'nave'
folder.mkdir(exist_ok=True)
room=bpy.data.scenes['Study · sanctuary']
cam=bpy.data.cameras.new('Nave · eye level')
cam.type='PANO'
cam.panorama_type='EQUIRECTANGULAR'
cam.clip_start=.02
viewer=bpy.data.objects.new(cam.name,cam)
room.collection.objects.link(viewer)
viewer.rotation_euler=Vector((0,1,0)).to_track_quat('-Z','Y').to_euler()
room.camera=viewer
room.render.resolution_x=3200
room.render.resolution_y=1600
room.render.resolution_percentage=100
room.cycles.samples=20
room.cycles.use_denoising=True
room.render.image_settings.file_format='JPEG'
room.render.image_settings.quality=94
# All points stand on the lower pavement (0.47 m). Azimuth 0 faces
# the statue on the way in, with positive angles toward the north.
stations=[
    ('nave','Nave',.58,18.4,0,5.58,.6,44),
    ('relief','Pedestal',-.81,5.76,0,1.44,2.43,48),
    ('return','North aisle',5.58,-.72,-1,4.7,12,67),
]
info=[]
for key,title,x,z,tx,ty,tz,fov in stations:
    viewer.location=(x,-z,2.14)
    room.render.filepath=str(folder/(key+'.jpg'))
    bpy.ops.render.render(write_still=True,scene=room.name)
    info.append(dict(key=key,title=title,eye=[x,2.14,z],look=[tx,ty,tz],fov=fov))
    (folder/'stations.json').write_text(json.dumps(info,indent=2)+'\n')
