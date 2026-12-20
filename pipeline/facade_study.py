"""Permanent indirect occlusion from the actual house construction.
Launch via node pipeline/facade-study.mjs. Moving door leaves, street
props and street light are excluded from both sets of receiver data.
"""
import json
import math
from pathlib import Path
import struct
import sys
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

src,folder=map(Path,sys.argv[sys.argv.index('--')+1:][:2])
root=Path(__file__).resolve().parents[1]
meta=json.loads((src/'parts.json').read_text())
front=meta['front']
prize='--prize' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.file_preview_type='NONE'
parts=[]
for i,entry in enumerate(meta['entries']):
    n=entry['vertices']
    raw=(src/(str(i)+'.bin')).read_bytes()
    p,no=np.frombuffer(raw,'<f4',count=n*6).reshape(2,n,3)
    f=np.frombuffer(raw,'<u4',offset=n*24,count=entry['faces']*3).reshape(-1,3)
    if entry.get('image') or entry.get('slip'):
        entry['uv']=np.frombuffer(raw,'<f4',offset=n*24+f.nbytes).reshape(n,2)
    parts.append((entry,p,no,f))


def bake():
    vertices,indices=[],[]
    for entry,p,no,f in parts:
        indices.extend((f+len(vertices)).tolist())
        vertices.extend(p.tolist())
    field=BVHTree.FromPolygons(vertices,indices,all_triangles=True)
    rays=[]
    for i in range(64):
        angle=i*2.39996323
        r=math.sqrt((i+.5)/64)
        rays.append(Vector((r*math.cos(angle),r*math.sin(angle),math.sqrt(1-r*r))))
    data=bytearray(b'OIK1')
    for entry,p,norm,f in parts:
        if entry['key'] is None:
            continue
        light=np.ones((len(p),2))
        # Reuse coincident face samples along rounded edges.
        cache={}
        for i,(pt,no) in enumerate(zip(p,norm)):
            if (not prize and (pt[2]<front-.48 or no[2]<-.96)) or (prize and pt[1]<-.01):
                continue
            if prize:
                key=(pt.tobytes(),no.tobytes())
                if key in cache:
                    light[i]=light[cache[key]]
                    continue
                cache[key]=i
            normal=Vector(no).normalized()
            rotation=normal.to_track_quat('Z','Y')
            start=Vector(pt)+.0021*normal
            contact=ambient=0
            for ray in rays:
                d=field.ray_cast(start,rotation@ray,2.6)[3]
                if d is not None:
                    contact+=1/(1+(d/.155)**2)
                    ambient+=1/(1+(d/1.10)**2)
            light[i]=[1-contact/64,1-ambient/64]
        data+=struct.pack('<II',entry['key'],len(p))
        data+=np.rint(light*255).astype('uint8').tobytes()
        print(entry['name'],len(p),'mean visibility',light.mean(axis=0))
    (root/'src/data'/('prize.bin' if prize else 'choragos.bin')).write_bytes(data)


def study():
    palette={'pentelic':(.66,.57,.425),'trim':(.49,.41,.3),'gold':(.86,.52,.135),'limewash':(.48,.39,.28),'limestone':(.54,.46,.34),
             'marbleTrim':(.68,.61,.49),'palePoros':(.38,.29,.18),
             'terracottaRoof':(.27,.083,.034),'terracottaPot':(.29,.075,.026),
             'bronze':(.33,.166,.041),'wroughtIron':(.046,.031,.021),
             'cedar':(.21,.095,.035),'darkTimber':(.082,.036,.017)}
    scene=bpy.context.scene
    for entry,p,norm,f in parts:
        name=entry['name']
        data=bpy.data.meshes.new(name)
        data.from_pydata(np.column_stack((p[:,0],-p[:,2],p[:,1])).tolist(),[],f.tolist())
        data.update()
        ob=bpy.data.objects.new(name,data)
        scene.collection.objects.link(ob)
        mat=bpy.data.materials.new(name)
        if not mat.node_tree:
            mat.use_nodes=True
        shader=mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value=(*palette.get(name,(.45,.36,.26)),1)
        shader.inputs['Roughness'].default_value=.78
        if name in ('bronze','gold'):
            shader.inputs['Metallic'].default_value=.81
            shader.inputs['Roughness'].default_value=.29
        data.materials.append(mat)
    scene.world=bpy.data.worlds.new('Attic sky')
    scene.world.color=(.49,.63,.83)
    bpy.ops.object.light_add(type='SUN',location=(-5,-8,9))
    sun=bpy.context.object
    sun.data.energy=3.8
    sun.data.angle=.011
    sun.data.color=(1,.84,.64)
    sun.rotation_euler=Vector((.67,-.51,-.55) if prize else (.7,.41,-.64)).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add(location=(-4.55,-12.8,1.38))
    scene.camera=bpy.context.object
    scene.camera.data.lens=33
    scene.camera.rotation_euler=(Vector((-1.68,-5.6,1.63))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    if prize:
        scene.camera.location=Vector((1.21,3.78,1.66))
        scene.camera.data.lens=50
        scene.camera.rotation_euler=(Vector((0,0,1.48))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.engine='CYCLES'
    scene.cycles.samples=36
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1440
    scene.render.resolution_y=900
    scene.render.resolution_percentage=100
    scene.render.filepath='//Threshold.png'
    scene['study']='Shell alone with flat material swatches. Door, awning, stall, garden, ground and moving people omitted.'
    if prize:
        scene.render.filepath='//Wreath.png'
        scene['study']='Original lyre and wreath, looking back from the market. Clay study, no surrounding city.'
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/('Athens-Wreath.blend' if prize else 'Athens-Choragos.blend')))
    bpy.ops.render.render(write_still=True)


if '--rooms' in sys.argv:
    if '--bake' in sys.argv or prize or not meta.get('room'):
        raise ValueError('Room previews are separate from permanent receiver data')
    sys.path.insert(0,str(root/'pipeline'))
    from room_study import study_room
    study_room(src,folder,meta,parts)
elif '--bake' in sys.argv:
    bake()
else:
    study()
