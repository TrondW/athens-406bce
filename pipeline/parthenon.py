"""Run after node pipeline/parthenon.mjs. Blender -b -P pipeline/parthenon.py -- west 1600 48"""
import sys, json, math
from pathlib import Path
import bpy
import numpy as np
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
view = args[0] if args else 'west'
width = int(args[1]) if len(args)>1 else 1600
samples = int(args[2]) if len(args)>2 else 48
out = Path(__file__).resolve().parents[1]/'out'/'parthenon'
data = json.loads((out/'stone.json').read_text())
raw = (out/'stone.bin').read_bytes()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = samples
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.cycles.diffuse_bounces = 4
scene.cycles.sample_clamp_indirect = 5
scene.render.resolution_x = width
scene.render.resolution_y = round(width/2.15)
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_depth = '16'
scene.render.film_transparent = False
scene.world = bpy.data.worlds.new('Attic sky')
scene.world.use_nodes=True
nodes = scene.world.node_tree.nodes
link = scene.world.node_tree.links.new
sky = nodes.new('ShaderNodeTexSky')
sky.sun_elevation = math.radians(23)
sky.sun_rotation = math.radians(131)
sky.sun_disc = False
if hasattr(sky,'dust_density'): sky.dust_density = 1.55
link(sky.outputs[0], nodes['Background'].inputs[0])
nodes['Background'].inputs[1].default_value = .077
sun = bpy.data.lights.new('Late afternoon','SUN')
sun.energy = 5.65
sun.color = (1,.747,.49)
sun.angle = math.radians(.73)
light = bpy.data.objects.new(sun.name,sun)
scene.collection.objects.link(light)
light.rotation_euler = Vector((-.84,-.54,-.425)).to_track_quat('-Z','Y').to_euler()

palette = {
    'cast':(.82,.465,.108), 'timber':(.215,.074,.023), 'tiles':(.253,.227,.197),
    'wick':(1,.4,.15), 'distance':(.104,.136,.148), 'marble':(.65,.586,.483), 'roof':(.585,.515,.43), 'parian':(.769,.731,.652),
    'interior':(.33,.282,.211), 'gold':(.82,.48,.15), 'dome':(.34,.204,.091),
    'bronze':(.127,.093,.055), 'paving':(.485,.401,.296), 'madder':(.283,.046,.02),
    'blue':(.021,.073,.162), 'ochre':(.64,.45,.249), 'redstone':(.632,.48,.402),
}
def material(key):
    mat=bpy.data.materials.new(key)
    mat.use_nodes=True
    N=mat.node_tree.nodes
    wire=mat.node_tree.links.new
    def node(name,x,y):
        n=N.new('ShaderNode'+name)
        n.location=(x,y)
        return n
    surface=N.get('Principled BSDF')
    metal=key in ('bronze','dome','gold','cast')
    surface.inputs['Metallic'].default_value = .88 if metal else 0
    surface.inputs['Roughness'].default_value = .34 if metal else .56
    xyz=node('NewGeometry',-1180,220).outputs['Position']
    def grain(scale,x,y):
        n=node('TexNoise',x,y)
        wire(xyz,n.inputs[0])
        n.inputs['Scale'].default_value=scale
        n.inputs['Detail'].default_value=5
        n.inputs['Roughness'].default_value=.68
        return n.outputs[0]
    wide=grain(.74,-930,450)
    grainy=grain(64,-930,-45)
    fac=node('Math',-685,480)
    fac.operation='MULTIPLY_ADD'
    wire(wide,fac.inputs[0])
    fac.inputs[1].default_value=.88
    fac.inputs[2].default_value=.06
    color=node('ValToRGB',-470,400)
    wire(fac.outputs[0],color.inputs[0])
    rgb=palette[key]
    for at,power,tint in [(.29,.51,(1,.94,.875)),(.459,.92,(1,.99,.98)),(.53,1.04,(1,1,1)),(.555,.94,(.95,.98,1)),(.574,1.07,(1,1,1)),(.69,1.18,(.95,.98,1))]:
        el=color.color_ramp.elements.new(at)
        el.color=(*(q*power*t for q,t in zip(rgb,tint)),1)
    color.color_ramp.elements[0].color=(*[q*.32 for q in rgb],1)
    color.color_ramp.elements[-1].color=(*[q*1.19 for q in rgb],1)
    wire(color.outputs[0],surface.inputs['Base Color'])
    bump=node('Bump',-420,-110)
    bump.inputs['Strength'].default_value=.34
    bump.inputs['Distance'].default_value=.003 if not metal else .001
    wire(grainy,bump.inputs['Height'])
    wire(bump.outputs[0],surface.inputs['Normal'])
    # World-metre projection keeps grain fixed across instanced shafts.
    if not metal and key!='distance':
        image=node('TexImage',-850,850)
        asset={'paving':'marble_01','tiles':'marble_01','timber':'rough_wood'}.get(key,'rock_boulder_dry')
        source=out.parents[1]/'external_assets'/'pbr'/asset/'diff.jpg'
        image.image=bpy.data.images.load(str(source),check_existing=True)
        image.projection='BOX'
        image.projection_blend=.27
        scale=node('VectorMath',-1170,850)
        scale.operation='SCALE'
        wire(xyz,scale.inputs[0])
        scale.inputs['Scale'].default_value={'paving':.19,'tiles':.31,'timber':.82}.get(key,.69)
        wire(scale.outputs[0],image.inputs[0])
        tint=node('MixRGB',-270,680)
        tint.blend_type='OVERLAY'
        tint.inputs[0].default_value=.76 if key in ('paving','timber') else .26
        wire(color.outputs[0],tint.inputs[1])
        wire(image.outputs[0],tint.inputs[2])
        wire(tint.outputs[0],surface.inputs['Base Color'])
        pores=node('Bump',-235,-330)
        pores.inputs['Distance'].default_value=.023 if key=='paving' else .0032
        pores.inputs['Strength'].default_value=.42
        wire(image.outputs[0],pores.inputs['Height'])
        wire(bump.outputs[0],pores.inputs['Normal'])
        wire(pores.outputs[0],surface.inputs['Normal'])
    if key=='cast':
        mask=node('Attribute',-320,1000)
        mask.attribute_name='Ivory'
        mix=node('MixRGB',-80,875)
        wire(mask.outputs['Fac'],mix.inputs[0])
        wire(color.outputs[0],mix.inputs[1])
        mix.inputs[2].default_value=(.77,.682,.515,1)
        stone=node('Attribute',-340,1660)
        stone.attribute_name='Inlay'
        colour=node('MixRGB',130,880)
        wire(stone.outputs['Fac'],colour.inputs[0])
        wire(mix.outputs[0],colour.inputs[1])
        colour.inputs[2].default_value=(.135,.128,.094,1)
        wire(colour.outputs[0],surface.inputs['Base Color'])
        metalness=node('Math',-80,1125)
        metalness.operation='MULTIPLY_ADD'
        wire(mask.outputs['Fac'],metalness.inputs[0])
        metalness.inputs[1].default_value=-.81
        metalness.inputs[2].default_value=.845
        wire(metalness.outputs[0],surface.inputs['Metallic'])
        # Burnished gold and carved ivory break up highlights differently.
        tool=node('Math',-325,1380)
        tool.operation='MULTIPLY_ADD'
        wire(grain(8.1,-615,1360),tool.inputs[0])
        tool.inputs[1].default_value=.128
        tool.inputs[2].default_value=.239
        finish=node('Math',-70,1380)
        finish.operation='MULTIPLY_ADD'
        wire(mask.outputs['Fac'],finish.inputs[0])
        finish.inputs[1].default_value=.171
        wire(tool.outputs[0],finish.inputs[2])
        wire(finish.outputs[0],surface.inputs['Roughness'])
    if key=='tiles':
        surface.inputs['Roughness'].default_value=.287
        if any('stoneFinish' in item for item in data['meshes']):
            block=node('Attribute',-265,1080)
            block.attribute_name='Stone tint'
            tint_mix=node('MixRGB',-60,675)
            tint_mix.blend_type='MULTIPLY'
            tint_mix.inputs[0].default_value=1
            wire(tint.outputs[0],tint_mix.inputs[1])
            wire(block.outputs['Color'],tint_mix.inputs[2])
            wire(tint_mix.outputs[0],surface.inputs['Base Color'])
            wire(block.outputs['Alpha'],surface.inputs['Roughness'])
    if key=='distance':
        surface.inputs['Emission Color'].default_value=(.29,.405,.565,1)
        surface.inputs['Emission Strength'].default_value=.7
    if key=='wick':
        surface.inputs['Emission Color'].default_value=(1,.35,.066,1)
        surface.inputs['Emission Strength'].default_value=16
    mat.diffuse_color=(*rgb,1)
    return mat

materials={name:material(name) for name in palette}
def arr(pair,kind='<f4'):
    return np.frombuffer(raw,dtype=kind,count=pair[1],offset=pair[0]).reshape(-1,3)
# Rotate the full basis, preserving the local coordinates of each shared mesh.
basis = Matrix.Rotation(math.pi/2,4,'X')
# Each setup uses the same architecture, cameras and small point lights.
# Keep the primary sun outside these shared collections.
def collection(name):
    group=bpy.data.collections.new(name)
    scene.collection.children.link(group)
    return group
structure=collection('01 · Stone and roof')
shafts=collection('02 · Columns')
carving=collection('03 · Sculpture and paint')
chambers=collection('04 · Chambers and bronze')
surround=collection('05 · Attica')
studies=collection('06 · Architectural cameras')
gameplay=collection('07 · Game cameras')
def layer(label):
    if label in ('Forecourt','Attica'): return surround
    if label in ('columns','porchColumns','eastUpper','eastLower','westIonic'): return shafts
    if label in ('marble','dressed','roof','dome'): return structure
    if label in ('interior','timber','tiles','bronze','gold','wick','East chamber · Athena'): return chambers
    return carving
objects={}
for centre in data['chamberLamps']:
    lamp=bpy.data.lights.new('Oil lamp','POINT')
    lamp.energy=36 if centre[2]>0 else 40
    lamp.color=(1,.44,.145)
    lamp.shadow_soft_size=.14
    stand=bpy.data.objects.new(lamp.name,lamp)
    stand.location=basis.to_3x3()@Vector(centre)
    chambers.objects.link(stand)
# Large soft sources model the spill from the bright court and its return
# off the paving. No point source in the middle of the statue.
for name,loc,focus,power,rgb,w,h in [
    ('East portal',(-.7,-23.9,6.7),(0,0,5),340,(.58,.77,1),3.15,5.7),
    ('Marble return',(-5.18,-3.8,6.35),(0,0,6),74,(1,.82,.623),1.5,3.95),
]:
    src=bpy.data.lights.new(name,'AREA')
    src.shape='RECTANGLE'
    src.energy=power
    src.color=rgb
    src.size=w
    src.size_y=h
    panel=bpy.data.objects.new(name,src)
    panel.location=loc
    panel.rotation_euler=(Vector(focus)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    chambers.objects.link(panel)
for entry in data['meshes']:
    name=entry['label']
    # Unnamed stone on the pediment figures is previewed as the plain marble.
    mat=materials[entry['material'] or next(m['material'] for m in data['meshes'] if m['label']=='dressed')]
    verts=arr(entry['verts'])
    faces=arr(entry['tris'],'<i4')
    normals=arr(entry['normals'])
    me=bpy.data.meshes.new(name)
    me.vertices.add(len(verts))
    me.vertices.foreach_set('co',verts.ravel())
    me.loops.add(faces.size)
    me.loops.foreach_set('vertex_index',faces.ravel())
    me.polygons.add(len(faces))
    me.polygons.foreach_set('loop_start',np.arange(0,faces.size,3,dtype=np.int32))
    me.update()
    if 'finish' in entry:
        offset,count=entry['finish']
        weights=np.frombuffer(raw,dtype='<f4',count=count,offset=offset).reshape(-1,2)
        attr=me.attributes.new('Ivory','FLOAT','POINT')
        attr.data.foreach_set('value',weights[:,0].copy())
        inlay=me.attributes.new('Inlay','FLOAT','POINT')
        inlay.data.foreach_set('value',(weights[:,1]==0).astype(np.float32))
    if 'stoneFinish' in entry:
        offset,count=entry['stoneFinish']
        aux=np.frombuffer(raw,dtype='<f4',count=count,offset=offset).reshape(-1,4)
        if len(aux)!=len(verts): raise ValueError('Mismatched chamber finish')
        # Cycles already traces contact occlusion. Transfer the stone colour
        # and roughness only, so the physical shadow is counted once.
        rgba=np.empty_like(aux)
        rgba[:,:3]=1+aux[:,3:4]*np.array([.82,1.,1.19])
        rgba[:,3]=.287+.15*aux[:,2]
        attr=me.attributes.new('Stone tint','FLOAT_COLOR','POINT')
        attr.data.foreach_set('color',rgba.ravel())
    me.shade_smooth()
    me.normals_split_custom_set_from_vertices(normals.tolist())
    me.materials.append(mat)
    for trs in entry['instances']:
        obj=bpy.data.objects.new('Sculpture · frieze' if name=='frieze' else name,me)
        obj.matrix_world=basis@Matrix(np.asarray(trs).reshape(4,4).T.tolist())
        layer(name).objects.link(obj)
        objects.setdefault(name,[]).append(obj)
cameras={}
west_axis=data['profile']['flights'][0]['axis']
shots={
    'corner':((33,57,.6),(7.2,31,10.6),30),
    'bearing':((5.21,-16.22,1.34),(5.48,-12.51,1.04),27),
    'attic':((.12,21.16,1.31),(3.47,19.74,.824),31),
    'sanctuary':((.58,-18.40,2.14),(0,-.5,5.45),20.9),
    'victory':((-3.86,-6.65,8.03),(-1.43,-1.2,9.12),20.7),
    'pandora':((-1.969,-5.06,1.95),(-.07,-2.4,1.326),41),
    'aisle':((4.91,-9.65,2.14),(-.71,-.6,5.58),13.9),
    'treasury':((.1,27.8,2.04),(0,17,3.5),28),
    'west':((32,82,-3.0),(1,31,6.95),30),
    'frieze':((-17,51,4.3),(-2,34,12.6),43),
    'porch':((11.89,31.9,1.66),(12.42,4,2.95),28),
    'ascent':((west_axis,63,-4.9),(west_axis,34,7.35),23),
}
for name,(position,target,lens) in shots.items():
    cam=bpy.data.cameras.new(name)
    cam.clip_end=25000
    cam.lens=lens
    cam.dof.use_dof=True
    cam.dof.focus_distance=(Vector(target)-Vector(position)).length
    cam.dof.aperture_fstop=5.6
    obj=bpy.data.objects.new(name,cam)
    obj.location=position
    obj.rotation_euler=(Vector(target)-Vector(position)).to_track_quat('-Z','Y').to_euler()
    studies.objects.link(obj)
    cameras[name]=obj
# Browser cameras are vertical FOV. Both renderers look along local -Z.
for name,shot in data.get('views',{}).items():
    cam=bpy.data.cameras.new('Game '+name)
    cam.clip_end=25000
    cam.sensor_fit='HORIZONTAL'
    cam.lens=18/(math.tan(math.radians(shot['fov'])/2)*16/9)
    obj=bpy.data.objects.new(cam.name,cam)
    obj.matrix_world=basis@Matrix(np.asarray(shot['matrix']).reshape(4,4).T.tolist())
    obj['solar_hour']=shot['hour']
    gameplay.objects.link(obj)
    cameras[name]=obj

def setup(target, key, lamp, size):
    # A linked scene for each camera preserves aspect, exposure, sky and
    # solar position when switching between shots directly in Blender.
    matched=key in data.get('views',{})
    target.name=('Game · ' if matched else 'Study · ')+key
    target.camera=cameras.get(key)
    if target.camera is None: raise ValueError('Unknown Parthenon camera '+key)
    if 'assemble' in args:
        size={'bearing':1600,'attic':1600,'frieze':1920,'sanctuary':1920,'victory':1720,'pandora':1680,'aisle':1720,'treasury':1660,'porch':1720}.get(key,size)
        target.cycles.samples={'bearing':48,'attic':48,'frieze':36,'sanctuary':64,'victory':48,'pandora':48,'aisle':52,'treasury':48,'porch':32,'approach':24}.get(key,samples)
    target.render.resolution_x=size
    target.render.resolution_y=round(size*9/16 if matched else size/2.15)
    target.render.filepath='//'+key+'.png'
    target.view_settings.exposure={'attic':4.45,'bearing':2.48,'treasury':3.15,'sanctuary':1.44,'victory':1.67,'pandora':2.04,'aisle':1.53}.get(key,0)
    env=target.world.node_tree.nodes
    dome=env.get(sky.name)
    dome.sun_elevation=math.radians(23)
    dome.sun_rotation=math.radians(131)
    front=key in ('west','corner')
    lamp.data.color=(1,.754,.526) if front else (1,.747,.49)
    lamp.data.energy=5.23 if front else 5.65
    env['Background'].inputs[1].default_value=.095 if front else .077
    ray=Vector((.46,-.88,-.535) if front else (-.84,-.54,-.425))
    if key in ('sanctuary','bearing','victory','pandora','aisle'):
        ray=Vector((.17,1,-.35)).normalized()
        dome.sun_elevation=math.asin(-ray.z)
        dome.sun_rotation=math.atan2(-ray.x,-ray.y)
    if matched:
        direction=basis.to_3x3()@Vector(data['views'][key]['sun'])
        ray=-direction
        dome.sun_elevation=math.asin(direction.z)
        dome.sun_rotation=math.atan2(direction.x,direction.y)
    lamp.rotation_euler=ray.to_track_quat('-Z','Y').to_euler()

setup(scene,view,light,width)
bpy.context.view_layer.update()
if 'save' in args:
    for key in [*shots,*data.get('views',{})]:
        if key==view: continue
        target=scene.copy()
        target.use_fake_user=True
        target.world=scene.world.copy()
        target.world.name='Sky · '+key
        target.collection.objects.unlink(light)
        source=light.copy()
        source.data=light.data.copy()
        source.name='Sun · '+key
        target.collection.objects.link(source)
        setup(target,key,source,1440 if key in data.get('views',{}) else width)
    bpy.context.preferences.filepaths.save_version=0
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_perspective='CAMERA'
            area.spaces.active.clip_end=25000
            area.spaces.active.overlay.show_overlays=False
            area.spaces.active.shading.color_type='MATERIAL'
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'Parthenon.blend'),compress=True)
scene.render.filepath=str(out/(view+'.png'))
def bake():
    # Visibility only. No fixed sunlight in the game's time-of-day loop.
    from mathutils.bvhtree import BVHTree
    import struct
    verts,faces=[],[]
    count=0
    for item in data['meshes']:
        if item['label'] not in ('marble','dressed','columns','porchColumns','westIonic','eastLower','eastUpper','interior','timber','bronze','tiles','Forecourt','roof','East chamber · Athena'):
            continue
        V,F=arr(item['verts']),arr(item['tris'],'<i4')
        for trs in item['instances']:
            M=np.asarray(trs).reshape(4,4).T
            verts.append(V@M[:3,:3].T+M[:3,3])
            faces.append(F+count)
            count+=len(V)
    tree=BVHTree.FromPolygons(np.vstack(verts).tolist(),np.vstack(faces).tolist(),all_triangles=True)
    blocks=[]
    for name in ('dressed','columns','porchColumns','tiles'):
        item=next(it for it in data['meshes'] if it['label']==name)
        V,N=arr(item['verts']),arr(item['normals'])
        # One ordinary bay per instanced shaft type. Local occlusion at
        # the neck and foot is shared, independent of the facade azimuth.
        M=np.asarray(item['instances'][0 if name in ('dressed','tiles') else 3]).reshape(4,4).T
        P=V@M[:3,:3].T+M[:3,3]
        normals=N@M[:3,:3].T
        samples=40 if name in ('dressed','tiles') else 80
        directions=[]
        for j in range(samples):
            r=math.sqrt((j+.5)/samples)
            theta=j*2.39996323
            directions.append((r*math.cos(theta),r*math.sin(theta),math.sqrt(1-r*r)))
        result=np.zeros(len(V),dtype=np.uint8)
        up=Vector((0,1,0))
        side=Vector((0,0,1))
        for i,(pos,normal) in enumerate(zip(P,normals)):
            if pos[1]<-6.45 or (name=='dressed' and normal[1]<-.4): continue
            n=Vector(normal).normalized()
            u=n.cross(side if abs(n.y)>.95 else up).normalized()
            v=n.cross(u)
            origin=Vector(pos)+n*.012
            total=0
            for a,b,c in directions:
                dist=tree.ray_cast(origin,u*a+v*b+n*c,8)[3]
                if dist is not None:
                    total+=(1-dist/8)*(.6+.4/(1+dist*5))
            result[i]=round(255*total/samples)
        print('Occlusion',name,len(result),float(result.mean()),flush=True)
        blocks.append(result.tobytes())
    target=out.parents[1]/'src'/'data'/'parthenon-light.bin'
    target.write_bytes(struct.pack('<4s4I',b'PAR2',*[len(b) for b in blocks])+b''.join(blocks))
if 'bake' in args:
    bake()
def reliefs():
    """Small reliefs use reductions of existing statuary, kept in object metres."""
    import struct
    blocks=[]
    for name in ('pedStride','pedKneel','pedSeated','koreStraps','oratorScroll','pedRecline'):
        template=next(v[0] for k,v in objects.items() if k.startswith('parthenon-ped:'+name+'|'))
        # Blender's collapse modifier needs welded seams. Work on copies.
        import bmesh
        mesh=template.data.copy()
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.0002)
        if name=='oratorScroll':
            # KAS633 includes a separate rectangular display base. Cut the
            # figure clear of this support before using it as a wall relief.
            cut=bmesh.ops.bisect_plane(bm,geom=[*bm.verts,*bm.edges,*bm.faces],
                plane_co=(0,.117,0),plane_no=(0,1,0),clear_inner=True,dist=.00001)
            boundary=[e for e in cut['geom_cut'] if isinstance(e,bmesh.types.BMEdge) and e.is_boundary]
            if boundary: bmesh.ops.holes_fill(bm,edges=boundary)
        bm.to_mesh(mesh)
        bm.free()
        obj=bpy.data.objects.new('Carving',mesh)
        layer(name).objects.link(obj)
        mod=obj.modifiers.new('Small relief','DECIMATE')
        mod.ratio=min(1,1050/max(1,len(mesh.polygons)))
        dep=bpy.context.evaluated_depsgraph_get()
        model=obj.evaluated_get(dep)
        prepared=model.to_mesh()
        prepared.calc_loop_triangles()
        V=np.array([v.co[:] for v in prepared.vertices],dtype='<f4')
        F=np.array([t.vertices[:] for t in prepared.loop_triangles],dtype='<u2')
        print(name,len(V),len(F),V.min(0),V.max(0))
        blocks.extend([struct.pack('<II',len(V),len(F)),V.tobytes(),F.tobytes()])
        model.to_mesh_clear()
        bpy.data.objects.remove(obj,do_unlink=True)
        bpy.data.meshes.remove(mesh)
    # Write the complete nine-cast library including the equestrian scenes.
    import runpy
    casts = runpy.run_path(str(Path(__file__).with_name('metope_casts.py')))
    casts['write_casts'](b''.join(blocks))
if 'reliefs' in args:
    reliefs()
if 'assemble' not in args:
    bpy.ops.render.render(write_still=True)
