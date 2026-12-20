"""Run node pipeline/naos-basin.mjs, then use Blender with the packed temple."""
import bpy, json, math, sys
from pathlib import Path
from mathutils import Vector

out=Path(__file__).resolve().parents[1]/'out/city-loop/basin'
data=json.loads((out/'basin.json').read_text())
room=bpy.data.scenes['Study · sanctuary']
scene=room.copy()
scene.name='01 · Shallow water'
scene.use_fake_user=True
bpy.context.window.scene=scene
scene.camera=room.camera.copy()
scene.camera.data=room.camera.data.copy()
scene.collection.objects.link(scene.camera)
scene.camera.location=(.58,-18.40,2.14)
scene.camera.rotation_euler=(Vector((0,-1.7,4.04))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera.data.lens=20.9
opt=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
scene.render.resolution_x=int(opt[0]) if opt else 1360
scene.render.resolution_y=round(scene.render.resolution_x*9/16)
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.cycles.samples=int(opt[1]) if len(opt)>1 else 24
scene.cycles.use_denoising=True
scene.cycles.max_bounces=8
scene.cycles.transmission_bounces=5
scene.cycles.seed=36
scene.render.use_persistent_data=True
water=bpy.data.materials.new('Still water')
water.use_nodes=True
bs=water.node_tree.nodes.get('Principled BSDF')
bs.inputs['Base Color'].default_value=(.996,.999,1.,1.)
bs.inputs['Transmission Weight'].default_value=1.
bs.inputs['Roughness'].default_value=.025
bs.inputs['IOR'].default_value=1.333
study=bpy.data.collections.new('Shallow basin · comparison only')
scene.collection.children.link(study)
for name,part in data['parts'].items():
    p=part['pos']
    vertices=[(p[i],-p[i+2],p[i+1]) for i in range(0,len(p),3)]
    idx=part['indices'] or list(range(len(vertices)))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],[idx[i:i+3] for i in range(0,len(idx),3)])
    mesh.update()
    mesh.materials.append(water if name=='water' else bpy.data.materials['marble'])
    study.objects.link(bpy.data.objects.new(name,mesh))

for key in ([] if 'pack-only' in opt else ['dry','water']):
    study.hide_render=key=='dry'
    scene.render.filepath=str(out/(key+'.png'))
    bpy.ops.render.render(scene=scene.name,write_still=True)
if 'save' in opt:
    # Save an independent two-view comparison. The source temple file,
    # its full camera book and the original sanctuary scene stay untouched.
    scene.render.use_persistent_data=False
    dry=scene.copy()
    dry.name='02 · Dry pavement'
    dry.use_fake_user=True
    dry.collection.children.unlink(study)
    dry.render.filepath='//dry.png'
    scene.render.filepath='//water.png'
    bpy.context.window.scene=scene
    for other in list(bpy.data.scenes):
        if other not in (scene,dry):
            bpy.data.scenes.remove(other)
    bpy.context.window.scene=scene
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'Basin.blend'),compress=True)
