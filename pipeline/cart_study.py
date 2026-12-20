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
from street_vegetation import tree_material
from street_finishes import olive_materials, goat_coat, scan_surface, road_shoulder
meta=json.loads((src/'street.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.file_preview_type='NONE'
scene=bpy.context.scene
scene['study']=meta.get('study','Clipped street geometry and procedural finishes. No residents or live timing.')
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
        if name in meta.get('scans',{}):
            base=scan_surface(tree,shader,base,meta['scans'][name],src)
        if name=='vineLeaf':
            w,h,cutoff=json.loads((src/'vine.json').read_text())
            pixels=np.fromfile(src/'vine.rgba',dtype=np.uint8).astype(np.float32)/255
            leaf=bpy.data.images.new('Vine shoots',w,h,alpha=True)
            leaf.colorspace_settings.name='Non-Color'
            leaf.pixels.foreach_set(pixels)
            leaf.pack()
            tex=node('TexImage',-740,90)
            tex.image=leaf
            mix=node('MixRGB',-235,350)
            mix.blend_type='MULTIPLY'
            mix.inputs[0].default_value=1
            link(base,mix.inputs[1])
            link(tex.outputs['Color'],mix.inputs[2])
            base=mix.outputs[0]
            threshold=node('Math',-290,80)
            threshold.operation='GREATER_THAN'
            threshold.inputs[1].default_value=cutoff
            link(tex.outputs['Alpha'],threshold.inputs[0])
            link(threshold.outputs[0],shader.inputs['Alpha'])
        if name=='goat':
            goat_coat(tree,shader)
        if name=='charcoal':
            heat=node('Attribute',-440,-40)
            heat.attribute_name='Ember heat'
            shader.inputs['Emission Color'].default_value=(1.75,.25,.02,1)
            link(heat.outputs['Fac'],shader.inputs['Emission Strength'])
            shader.inputs['Roughness'].default_value=.91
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
    name='atticSlope' if entry['label']=='Attica terrain' else entry['material']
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
        if entry.get('finish'):
            data=read(n,2)
            for layer,values in [('Ivory',data[:,0]),('Inlay',data[:,1]==0)]:
                attr=mesh.attributes.new(layer,'FLOAT','POINT')
                attr.data.foreach_set('value',np.ascontiguousarray(values,dtype=np.float32))
        if entry.get('tissue'):
            tissue=read(n,1).ravel()
            if not 0<tissue.max()<=.35 or tissue.min()<0:
                raise ValueError('Invalid flower transmission')
            attr=mesh.attributes.new('Petal transmission','FLOAT','POINT')
            attr.data.foreach_set('value',tissue)
        if entry.get('coat'):
            finish=read(n,1).ravel()
            if not 0<finish.min()<=finish.max()<=1:
                raise ValueError('Invalid goat roughness')
            attr=mesh.attributes.new('Coat roughness','FLOAT','POINT')
            attr.data.foreach_set('value',finish)
        if entry.get('heat'):
            heat=read(n,1).ravel()
            if not 0<=heat.min()<heat.max()<=1:
                raise ValueError('Invalid ember heat')
            attr=mesh.attributes.new('Ember heat','FLOAT','POINT')
            attr.data.foreach_set('value',heat)
        if entry.get('uv'):
            tex=read(n,2)[f.ravel()]
            mesh.uv_layers.new().data.foreach_set('uv',tex.ravel())
        if entry.get('slip'):
            add_paint(mesh,'slip',n)
        if handle.read(1):
            raise ValueError('Unexpected vertex attributes on '+mesh.name)
    mesh.polygons.foreach_set('use_smooth',np.ones(len(f),dtype=bool))
    mesh.normals_split_custom_set_from_vertices(np.column_stack((no[:,0],-no[:,2],no[:,1])).tolist())
    if name=='olive':
        # The olive uses one draw in the game. The three UV domains
        # identify bark, blades and twigs without guessing from colour.
        v=tex[:,1].reshape(-1,3)
        if not ((v<0).all(axis=1)|(v>0).all(axis=1)|(v==0).all(axis=1)).all():
            raise ValueError('Mixed surface on olive triangle')
        for finish in olive_materials(ROOT):
            mesh.materials.append(finish)
        mesh.polygons.foreach_set('material_index',np.where(v[:,0]<0,0,np.where(v[:,0]>0,1,2)).astype(np.int32))
    elif name not in mats:
        if name.startswith('tree-'):
            mats[name]=tree_material(name,src)
        elif name=='roadShoulder':
            mats[name]=road_shoulder(material({'name':'earth'},src,{}))
        elif name in meta.get('scans',{}) or name in ('pigment','hydria','offering','trestle','garden','goat','vineLeaf','charcoal'):
            mats[name]=painted(name)
        else:
            mats[name]=material({'name':'beatenEarthTavern' if name=='road' else name,
                                 'slip':name=='atticRedFigure' and entry.get('uv')},src,{'room':'copyist'})
    if name!='olive':
        mesh.materials.append(mats[name])
    obj=bpy.data.objects.new(mesh.name,mesh)
    if name=='roadShoulder':
        obj.visible_shadow=False
    scene.collection.objects.link(obj)

if meta.get('temple'):
    for centre,power in meta['temple']['lamps']:
        bpy.ops.object.light_add(type='POINT',location=xyz(centre))
        lamp=bpy.context.object.data
        lamp.name='Chamber lamp'
        lamp.energy=power
        lamp.color=(1,.44,.145)
        lamp.shadow_soft_size=.14
    for loc,aim,power,rgb,width,height in meta['temple']['panels']:
        bpy.ops.object.light_add(type='AREA',location=xyz(loc))
        panel=bpy.context.object
        panel.rotation_euler=(xyz(aim)-panel.location).to_track_quat('-Z','Y').to_euler()
        panel.data.name='Court spill'
        panel.data.shape='RECTANGLE'
        panel.data.energy=power
        panel.data.color=rgb
        panel.data.size=width
        panel.data.size_y=height
scene.world=bpy.data.worlds.new('Attic sky')
if not scene.world.node_tree:
    scene.world.use_nodes=True
sky=scene.world.node_tree.nodes['Background']
dome=scene.world.node_tree.nodes.new('ShaderNodeTexSky')
dome.sun_disc=False
if hasattr(dome,'dust_density'):
    dome.dust_density=1.65
scene.world.node_tree.links.new(dome.outputs[0],sky.inputs['Color'])
sky.inputs['Strength'].default_value=.12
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
scene.cycles.transparent_max_bounces=24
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
    camera['exposure']=view.get('exposure',.24)
    camera.data.lens=36*9/(2*16*math.tan(math.radians(view['vfov'])/2))
    if view.get('focus'):
        camera.data.dof.use_dof=True
        camera.data.dof.focus_distance=view['focus']
        camera.data.dof.aperture_fstop=5.6
        camera.data.dof.aperture_blades=9
    camera.data.clip_start=.035
    camera.data.clip_end=35000
    camera.rotation_euler=(xyz(view['aim'])-camera.location).to_track_quat('-Z','Y').to_euler()
    shots.append(camera)
bpy.ops.file.pack_all()
for i,camera in enumerate(shots):
    scene.camera=camera
    scene.view_settings.exposure=camera['exposure']
    sun.location=xyz(camera['sun_xyz'])*10
    sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
    direction=sun.location.normalized()
    dome.sun_elevation=math.asin(direction.z)
    dome.sun_rotation=math.atan2(direction.x,direction.y)
    scene.render.filepath='//'+camera.name+'.png'
    if not draft:
        scene.cycles.samples=28 if camera.data.dof.use_dof else meta['shots'][i].get('samples',12)
    if i==0:
        label='Cart' if meta['sceneId']=='copyist' else meta['sceneId'].title()
        bpy.ops.wm.save_as_mainfile(filepath=str(folder/(label+'.blend')),compress=True)
    bpy.ops.render.render(write_still=True)
