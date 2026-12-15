"""Cycles study of the people-free market street from the current review angles.
The city here is a clipped street set. No live frame measurements are emitted.
"""
import json
import math
from pathlib import Path
import sys
import bpy
import numpy as np

src,folder=map(Path,sys.argv[sys.argv.index('--')+1:][:2])
draft='--draft' in sys.argv
sys.path.insert(0,str(Path(__file__).resolve().parent))
from room_study import xyz,material,ROOT
from market_finishes import burnished_hydria, transmission, trestle
meta=json.loads((src/'street.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.file_preview_type='NONE'
scene=bpy.context.scene
scene['study']='Street geometry only. Procedural finishes and local context. No residents, distant skyline, audio, or live timing.'
scene['origin_x_y_z']=meta['center']


def painted(name):
    mat=bpy.data.materials.new(name)
    if not mat.node_tree:
        mat.use_nodes=True
    tree=mat.node_tree
    link=tree.links.new
    shader=tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.79
    def node(kind,x,y):
        n=tree.nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        return n
    if name=='hydria':
        burnished_hydria(tree,shader,str(ROOT/'external_assets/market/hydria-250552.jpg'))
    else:
        pigment=node('VertexColor',-480,280)
        pigment.layer_name='earth'
        base=pigment.outputs['Color']
        if name=='trestle':
            trestle(tree,shader,pigment,ROOT/'external_assets/pbr/rough_wood')
            return mat
        if name=='garden':
            transmission(tree,shader,pigment,'Petal transmission')
        if name=='offering':
            w,h=meta['motif']
            field=np.fromfile(src/'motif.bin',dtype='uint8').astype(np.float32)/255
            image=bpy.data.images.new('Slip · painted offerings',w,h,alpha=False)
            image.colorspace_settings.name='Non-Color'
            image.pixels.foreach_set(np.repeat(field,4))
            image.pack()
            tex=node('TexImage',-785,400)
            tex.image=image
            slip=node('VertexColor',-470,95)
            slip.layer_name='slip'
            mix=node('MixRGB',-215,300)
            link(tex.outputs[0],mix.inputs[0])
            link(base,mix.inputs[1])
            link(slip.outputs['Color'],mix.inputs[2])
            base=mix.outputs[0]
            shader.inputs['Roughness'].default_value=.41
        link(base,shader.inputs['Base Color'])
    return mat


def add_paint(mesh,field,n):
    layer=mesh.color_attributes.new(name=field,type='FLOAT_COLOR',domain='POINT')
    rgba=np.empty((n,4),dtype=np.float32)
    rgba[:,:3]=read(n,3)
    rgba[:,3]=1
    layer.data.foreach_set('color',rgba.ravel())


mats={}
for i,entry in enumerate(meta['parts']):
    name=entry['material']
    n=entry['vertices']
    with open(src/(str(i)+'.bin'),'rb') as handle:
        def read(rows,cols,dtype='<f4'):
            return np.fromfile(handle,dtype=dtype,count=rows*cols).reshape(rows,cols)
        p,no=read(n,3),read(n,3)
        f=read(entry['faces'],3,'<u4')
        mesh=bpy.data.meshes.new(entry['label'] or name)
        mesh.from_pydata(np.column_stack((p[:,0],-p[:,2],p[:,1])).tolist(),[],f.tolist())
        mesh.update()
        if entry.get('paint'):
            add_paint(mesh,'earth',n)
        if entry.get('tissue'):
            tissue=read(n,1).ravel()
            if not 0<tissue.max()<=.35 or tissue.min()<0:
                raise ValueError('Invalid flower transmission')
            attr=mesh.attributes.new('Petal transmission','FLOAT','POINT')
            attr.data.foreach_set('value',tissue)
        if entry.get('uv'):
            tex=read(n,2)[f.ravel()]
            mesh.uv_layers.new().data.foreach_set('uv',tex.ravel())
        if entry.get('slip'):
            add_paint(mesh,'slip',n)
        if handle.read(1):
            raise ValueError('Unexpected vertex attributes on '+mesh.name)
    mesh.polygons.foreach_set('use_smooth',np.ones(len(f),dtype=bool))
    mesh.normals_split_custom_set_from_vertices(np.column_stack((no[:,0],-no[:,2],no[:,1])).tolist())
    if name not in mats:
        if name in ('pigment','hydria','offering','trestle','garden'):
            mats[name]=painted(name)
        else:
            mats[name]=material({'name':'beatenEarthTavern' if name=='road' else name,
                                 'slip':name=='atticRedFigure' and entry.get('uv')},src,{'room':'copyist'})
    mesh.materials.append(mats[name])
    obj=bpy.data.objects.new(mesh.name,mesh)
    scene.collection.objects.link(obj)

scene.world=bpy.data.worlds.new('Attic sky')
if not scene.world.node_tree:
    scene.world.use_nodes=True
sky=scene.world.node_tree.nodes['Background']
sky.inputs['Color'].default_value=(.52,.715,1,1)
sky.inputs['Strength'].default_value=.86
bpy.ops.object.light_add(type='SUN')
sun=bpy.context.object
sun.data.energy=7.8
sun.data.angle=.011
sun.data.color=(1,.865,.69)
scene.render.engine='CYCLES'
scene.render.resolution_x=704 if draft else 1152
scene.render.resolution_y=396 if draft else 648
scene.render.resolution_percentage=100
scene.cycles.samples=4 if draft else 12
scene.cycles.diffuse_bounces=5
scene.cycles.use_denoising=True
scene.cycles.sample_clamp_indirect=5
scene.view_settings.view_transform='AgX'
scene.view_settings.exposure=.24
scene.render.use_persistent_data=True
scene.render.image_settings.file_format='PNG'
shots=[]
for view in meta['shots']:
    bpy.ops.object.camera_add(location=xyz(view['eye']))
    camera=bpy.context.object
    camera.name=view['id']
    camera['subject']=view['subject']
    camera['hour']=view['hour']
    camera['sun_xyz']=view['sun']
    camera.data.lens=36*9/(2*16*math.tan(math.radians(view['vfov'])/2))
    if view.get('focus'):
        camera.data.dof.use_dof=True
        camera.data.dof.focus_distance=view['focus']
        camera.data.dof.aperture_fstop=5.6
        camera.data.dof.aperture_blades=9
    camera.data.clip_start=.035
    camera.rotation_euler=(xyz(view['aim'])-camera.location).to_track_quat('-Z','Y').to_euler()
    shots.append(camera)
bpy.ops.file.pack_all()
for i,camera in enumerate(shots):
    scene.camera=camera
    sun.location=xyz(camera['sun_xyz'])*10
    sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath='//'+camera.name+'.png'
    if not draft and camera.data.dof.use_dof:
        scene.cycles.samples=28
    if i==0:
        bpy.ops.wm.save_as_mainfile(filepath=str(folder/('Market.blend' if meta['sceneId']=='market' else 'Cart.blend')),compress=True)
    bpy.ops.render.render(write_still=True)
