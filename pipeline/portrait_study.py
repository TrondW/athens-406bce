"""Cycles fitting room and short-range contact transfer for Damon and Myrto.
Invoke through node pipeline/portrait-study.mjs.
"""
import json
import math
from pathlib import Path
import struct
import sys
import zlib

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

src,folder=map(Path,sys.argv[sys.argv.index('--')+1:][:2])
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.file_preview_type='NONE'
myrto='--myrto' in sys.argv
character='myrto' if myrto else 'copyist'
costume='mat_chiton' if myrto else 'mat_himation'
parts={}
for name,n,t in json.loads((src/'parts.json').read_text()):
    raw=(src/(name+'.bin')).read_bytes()
    def block(start,end,dim=3,dtype='<f4'):
        return np.frombuffer(raw,dtype,offset=start*4,count=end-start).reshape(-1,dim)
    parts[name]=(block(0,3*n),block(3*n,6*n),block(6*n,9*n),block(9*n,11*n,2),block(11*n,11*n+t*3,3,'<u4'))


def visibility():
    # Keep the separate mantle out of the receiver's occluder set when
    # the costume variant hides it. Its own folds still darken each other.
    base,base_tri,full,full_tri=[],[],[],[]
    for name,(p,n,c,tex,f) in parts.items():
        if name not in ('mat_skin',costume,'mat_hair','mat_beard','mat_prop_papyrus','mat_prop_wood','mat_prop_bronze'):
            continue
        subset=f[c[f[:,0],1]<.5] if name==costume else f
        base_tri.extend((subset+len(base)).tolist())
        base.extend(p.tolist())
        full_tri.extend((f+len(full)).tolist())
        full.extend(p.tolist())
    inner=BVHTree.FromPolygons(base,base_tri,all_triangles=True)
    all_layers=BVHTree.FromPolygons(full,full_tri,all_triangles=True)
    rays=[]
    samples=48
    for k in range(samples):
        a=k*2.399963
        r=math.sqrt((k+.5)/samples)
        rays.append(Vector((r*math.cos(a),r*math.sin(a),math.sqrt(1-r*r))))
    data=bytearray(b'FIT1')
    for name in ('mat_skin',costume):
        p,n,c,tex,f=parts[name]
        values=np.ones(len(p))
        for i,(v,no) in enumerate(zip(p,n)):
            if v[1]<.79:
                continue
            bvh=all_layers if name==costume and c[i,1]>.5 else inner
            nn=Vector(no)
            if nn.length<.1:
                continue
            origin=Vector(v)+nn*.0011
            rotation=nn.to_track_quat('Z','Y')
            # The jaw is several centimetres clear of the throat. Trace
            # far enough to pick it up, leaving fingers and cloth local.
            reach=.042
            if name=='mat_skin' and not myrto:
                throat=min(1,max(0,(v[1]-1.31)/.11),max(0,(1.58-v[1])/.075))
                reach+=.056*throat*min(1,max(0,(.15-abs(v[0]+.045))/.067))
            occ=0
            for ray in rays:
                d=bvh.ray_cast(origin,rotation@ray,reach*2.52)[3]
                if d is not None:
                    occ+=1/(1+(d/reach)**2)
            values[i]=1-occ/len(rays)
        # Blend only across connected triangles, never between the two
        # sides of a fold. Keep tight creases at the attachment points.
        avg=np.bincount(f.flatten(),np.repeat(values[f].mean(axis=1),3),minlength=len(p))
        avg/=np.maximum(1,np.bincount(f.flatten(),minlength=len(p)))
        values+=.42*np.clip(avg-values,-.13,.13)
        data+=struct.pack('<II',zlib.crc32(p.tobytes()),len(p))
        data+=np.round(values*255).astype('uint8').tobytes()
        print(name,len(p),np.round(np.percentile(values,[10,50,90]),3))
    (root/'src/data'/(character+'_contact.bin')).write_bytes(data)


def convert(coords):
    return np.column_stack((coords[:,0],-coords[:,2],coords[:,1])).tolist()


def studio():
    scene=bpy.context.scene
    # Keep the original skin, eye and brow textures on their actual UVs.
    model='hero_woman_hebe' if myrto else 'hero_demosthenes'
    bpy.ops.import_scene.gltf(filepath=str(root/'external_assets/scans/citizens'/(model+'.glb')))
    for ob in list(scene.objects):
        bpy.data.objects.remove(ob,do_unlink=True)
    for name,(pos,norm,c,uv,faces) in parts.items():
        data=bpy.data.meshes.new(name)
        data.from_pydata(convert(pos),[],faces.tolist())
        data.update()
        data.polygons.foreach_set('use_smooth',[True]*len(faces))
        data.normals_split_custom_set_from_vertices(convert(norm))
        ob=bpy.data.objects.new(name,data)
        scene.collection.objects.link(ob)
        layer=data.uv_layers.new(name='UVMap')
        loops=uv[faces.flatten()].copy()
        loops[:,1]=1-loops[:,1]
        layer.data.foreach_set('uv',loops.flatten())
        if not myrto and name in ('mat_prop_wood','mat_prop_papyrus'):
            paper=name=='mat_prop_papyrus'
            mat=bpy.data.materials.new('Cut papyrus' if paper else 'Turned spindle')
            mat.use_nodes=True
            nodes=mat.node_tree.nodes
            link=mat.node_tree.links.new
            shader=nodes.get('Principled BSDF')
            shader.inputs['Roughness'].default_value=.86 if paper else .51
            tint=data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
            tint.data.foreach_set('color',np.column_stack((c,np.ones(len(c)))).astype('float32').flatten())
            color=nodes.new('ShaderNodeVertexColor')
            color.layer_name=tint.name
            link(color.outputs[0],shader.inputs['Base Color'])
            grain=nodes.new('ShaderNodeVectorMath')
            grain.operation='MULTIPLY'
            grain.inputs[1].default_value=(152 if paper else 34,12,1)
            link(nodes.new('ShaderNodeTexCoord').outputs['UV'],grain.inputs[0])
            noise=nodes.new('ShaderNodeTexNoise')
            noise.inputs['Scale'].default_value=1
            link(grain.outputs[0],noise.inputs[0])
            bump=nodes.new('ShaderNodeBump')
            bump.inputs['Distance'].default_value=.00021
            link(noise.outputs['Fac'],bump.inputs['Height'])
            link(bump.outputs[0],shader.inputs['Normal'])
            data.materials.append(mat)
            continue
        if name not in ('mat_beard','mat_hair',costume):
            mat=bpy.data.materials[name]
            # The imported glTF multiplies the texture by COLOR_0. In
            # WebGPU this channel now encodes visibility, flush and stubble.
            nodes=mat.node_tree.nodes
            mix=nodes.get('Mix')
            bsdf=nodes.get('Principled BSDF')
            if mix and bsdf:
                slot=next(l.from_socket for l in mat.node_tree.links if l.to_node==mix and l.to_socket.name=='A')
                mat.node_tree.links.new(slot,bsdf.inputs['Base Color'])
            if name=='mat_skin':
                bsdf.inputs['Subsurface Weight'].default_value=.14
                bsdf.inputs['Subsurface Scale'].default_value=.004
                bsdf.inputs['Roughness'].default_value=.55
            data.materials.append(mat)
            continue
        mat=bpy.data.materials.new('Linen and bronze' if name==costume else 'Chestnut')
        if not mat.node_tree:
            mat.use_nodes=True
        nodes=mat.node_tree.nodes
        bsdf=nodes.get('Principled BSDF')
        bsdf.inputs['Roughness'].default_value=.76
        mask=data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
        if name==costume:
            palette=np.array([[.56,.49,.38],[.013,.084,.133],[.55,.294,.081],[.092,.042,.016],
                              [.009,.026,.034],[.66,.337,.105],[.094,.057,.024]])
            if myrto:
                palette[0]=(.33,.043,.025)
                palette[1]=(.61,.54,.42)
            col=palette[np.rint(c[:,2]).astype(int)]*c[:,0:1]
        else:
            col=np.array([[.034,.016,.008]])*c[:,0:1]
            if name=='mat_beard' and not myrto:
                col=col*c[:,2:3]+np.array([[.256,.139,.074]])*(1-c[:,2:3])
            if myrto and name=='mat_hair':
                col[c[:,1]==1]=(.275,.043,.024)
                col[c[:,1]==2]=(.65,.36,.09)
        mask.data.foreach_set('color',np.column_stack((col,np.ones(len(c)))).astype('float32').flatten())
        pigment=nodes.new('ShaderNodeVertexColor')
        pigment.layer_name='Pigment'
        mat.node_tree.links.new(pigment.outputs[0],bsdf.inputs['Base Color'])
        if name==costume:
            # The isolated clasps have a polished relief. The linen uses
            # object coordinates in metres so the nap runs across UV seams.
            link=mat.node_tree.links.new
            clasp=data.attributes.new(name='Clasp',type='FLOAT',domain='POINT')
            clasp.data.foreach_set('value',(c[:,2]>4.5).astype('float32'))
            metal=nodes.new('ShaderNodeAttribute')
            metal.attribute_name='Clasp'
            link(metal.outputs['Fac'],bsdf.inputs['Metallic'])
            def response(silk,bronze):
                node=nodes.new('ShaderNodeMapRange')
                node.inputs['To Min'].default_value=silk
                node.inputs['To Max'].default_value=bronze
                link(metal.outputs['Fac'],node.inputs['Value'])
                return node.outputs[0]
            link(response(.88,.34),bsdf.inputs['Roughness'])
            link(response(.18,0),bsdf.inputs['Sheen Weight'])
            nap=nodes.new('ShaderNodeTexNoise')
            nap.inputs['Scale'].default_value=740
            nap.inputs['Detail'].default_value=1.6
            link(nodes.new('ShaderNodeTexCoord').outputs['Object'],nap.inputs['Vector'])
            bump=nodes.new('ShaderNodeBump')
            bump.inputs['Distance'].default_value=.00067
            link(response(.38,.042),bump.inputs['Strength'])
            link(nap.outputs['Fac'],bump.inputs['Height'])
            link(bump.outputs[0],bsdf.inputs['Normal'])
        data.materials.append(mat)
    target=Vector((.059,.004,1.4) if myrto else (-.04,.004,1.451))
    def aim(ob):
        ob.rotation_euler=(target-ob.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add(location=(-.51,-1.52,1.67))
    scene.camera=bpy.context.object
    scene.camera.data.lens=78
    aim(scene.camera)
    scene.world=bpy.data.worlds.new('Sky')
    scene.world.color=(.28,.34,.40)
    for loc,power,size,color in [((-.8,-1.5,2.9),89,1.4,(1,.88,.74)),((1,.63,2.6),121,.85,(1,.71,.50))]:
        bpy.ops.object.light_add(type='AREA',location=loc)
        lamp=bpy.context.object
        lamp.data.energy=power
        lamp.data.color=color
        lamp.data.size=size
        aim(lamp)
    scene.render.engine='CYCLES'
    scene.cycles.samples=12 if '--draft' in sys.argv else 48
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1440
    scene.render.resolution_y=1370
    scene.render.resolution_percentage=50 if '--draft' in sys.argv else 100
    scene.render.filepath='//Myrto.png' if myrto else '//Damon.png'
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/('Athens-Myrto.blend' if myrto else 'Athens-Copyist.blend')))
    bpy.ops.render.render(write_still=True)
    if not myrto and '--grip' in sys.argv:
        target=Vector((-.112,-.292,1.015))
        scene.camera.location=(.306,-.918,1.260)
        scene.camera.data.lens=60
        aim(scene.camera)
        scene.render.resolution_y=1000
        scene.render.filepath='//Grip.png'
        bpy.ops.render.render(write_still=True)
        target=Vector((.153,-.236,.94))
        scene.camera.location=(-.055,-.869,.969)
        aim(scene.camera)
        scene.render.filepath='//Free.png'
        bpy.ops.render.render(write_still=True)


if '--bake' in sys.argv:
    visibility()
else:
    studio()
