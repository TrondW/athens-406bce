"""Isolated Cycles material study. Run via node pipeline/offerings-study.mjs."""
import bpy
from mathutils import Vector
import numpy as np
import json
import math
from pathlib import Path
import sys

src, out = map(Path, sys.argv[sys.argv.index('--')+1:][:2])
draft = '--draft' in sys.argv
meta = json.loads((src/'scene.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.file_preview_type = 'NONE'
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 6 if draft else 56
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.cycles.seed = 406
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.resolution_x = 1920
scene.render.resolution_y = 960
scene.render.resolution_percentage = 45 if draft else 100
scene.render.filepath = '//Offerings.png'
scene.world = bpy.data.worlds.new('Attic sky')
scene.world.color = (.36, .485, .73)
scene['solarHour'] = meta['hour']
scene['study'] = 'Game meshes and painted masks. Isolated on a terrain patch. Replaces street paving with gravel. Other buildings, people and trees omitted.'

def convert(p):
    return np.column_stack((p[:,0], -p[:,2], p[:,1]))

images = {}
for item in meta['parts']:
    name, n, size = item['name'], item['n'], item['count']
    buf = (src/(name+'.bin')).read_bytes()
    f = np.frombuffer(buf, '<u4', count=size).reshape(-1,3)
    a = np.frombuffer(buf, '<f4', offset=size*4)
    p, normal = a[:6*n].reshape(2,n,3)
    uv = a[6*n:8*n].reshape(n,2)
    m = bpy.data.meshes.new(name)
    m.from_pydata(convert(p).tolist(), [], f.tolist())
    m.update()
    m.uv_layers.new(name='Wheel').data.foreach_set('uv',uv[f.ravel()].ravel())
    for i,attr in enumerate(item['attributes']):
        values = a[(8+3*i)*n:(11+3*i)*n].reshape(n,3)
        m.color_attributes.new(name=attr,type='FLOAT_COLOR',domain='POINT').data.foreach_set(
            'color',np.column_stack((values,np.ones(n,dtype='f'))).ravel())
    obj = bpy.data.objects.new(name,m)
    scene.collection.objects.link(obj)
    for face in m.polygons:
        face.use_smooth = True
    m.normals_split_custom_set_from_vertices(convert(normal).tolist())
    mat = bpy.data.materials.new(name)
    if not mat.node_tree:
        mat.use_nodes = True
    m.materials.append(mat)
    tree = mat.node_tree
    shader = tree.nodes.get('Principled BSDF')

    def node(kind,x,y):
        obj = tree.nodes.new('ShaderNode'+kind)
        obj.location = (x,y)
        return obj

    def link(value,target):
        if isinstance(value,bpy.types.NodeSocket):
            tree.links.new(value,target)
        else:
            target.default_value = value

    def input(name,value):
        link(value,shader.inputs[name])

    def texture(path,x,y,linear=False):
        key = str(path)
        if key not in images:
            img = bpy.data.images.load(key)
            if linear:
                img.colorspace_settings.name = 'Non-Color'
            img.pack()
            images[key] = img
        tex = node('TexImage',x,y)
        tex.image = images[key]
        return tex

    def pigment(label,x,y):
        a = node('VertexColor',x,y)
        a.layer_name = label
        return a.outputs['Color']

    def blend(a,b,factor,x,y,operation='MIX'):
        mix = node('MixRGB',x,y)
        mix.blend_type = operation
        for i,value in enumerate([factor,a,b]):
            link(value,mix.inputs[i])
        return mix.outputs[0]

    coord = node('TexCoord',-1740,120)
    if name in ('Attic ware','Fresh stems'):
        noise = node('TexNoise',-1220,-520)
        link(coord.outputs['Object'],noise.inputs['Vector'])
        noise.inputs['Scale'].default_value = 390 if name=='Attic ware' else 196
        noise.inputs['Detail'].default_value = 4
        bump = node('Bump',-535,-425)
        link(noise.outputs[0],bump.inputs['Height'])
        bump.inputs['Distance'].default_value = .00016
        bump.inputs['Strength'].default_value = .32
        input('Normal',bump.outputs['Normal'])
        if name=='Attic ware':
            mask = texture(src/'mask.png',-1270,665,True)
            link(coord.outputs['UV'],mask.inputs['Vector'])
            slip = mask.outputs['Color']
            body = blend(pigment('earth',-1220,335),pigment('slip',-1220,110),slip,-845,500)
            input('Base Color',blend(body,noise.outputs['Color'],.26,-480,440,'MULTIPLY'))
            input('Roughness',blend((.7,.7,.7,1),(.34,.34,.34,1),slip,-490,80))
            bevel = obj.modifiers.new('Soft clay edge','BEVEL')
            bevel.width = .0008
            bevel.segments = 2
            bevel.angle_limit = .65
        else:
            base = pigment('color',-1180,390)
            input('Base Color',base)
            input('Roughness',.62)
            translucent = node('BsdfTranslucent',-116,-640)
            link(base,translucent.inputs['Color'])
            mix = node('MixShader',255,210)
            link(.20,mix.inputs[0])
            link(shader.outputs[0],mix.inputs[1])
            link(translucent.outputs[0],mix.inputs[2])
            output = tree.nodes.get('Material Output')
            output.location = (545,160)
            link(mix.outputs[0],output.inputs['Surface'])
    elif name in ('Bronze','Gilding'):
        input('Metallic',.83)
        input('Roughness',.31)
        input('Base Color',(.53,.241,.058,1) if name=='Bronze' else (.86,.49,.11,1))
    else:
        gravel = name=='Gravel'
        folder = Path(meta['assets'])/('gravel_floor' if gravel else 'marble_01')
        scale = node('VectorMath',-1460,120)
        scale.operation = 'SCALE'
        link(coord.outputs['UV'],scale.inputs[0])
        link(6.6 if gravel else 1.1,scale.inputs['Scale'])
        diffuse = texture(folder/'diff.jpg',-1140,430)
        detail = texture(folder/'nor_gl.jpg',-1140,-80,True)
        for tex in [diffuse,detail]:
            link(scale.outputs[0],tex.inputs['Vector'])
        norm = node('NormalMap',-600,-160)
        link(.95 if gravel else .37,norm.inputs['Strength'])
        link(detail.outputs[0],norm.inputs['Color'])
        input('Normal',norm.outputs[0])
        input('Roughness',.88 if gravel else .62)
        input('Base Color',blend(diffuse.outputs[0],(.77,.63,.44,1),.47,-580,390,'MULTIPLY'))
        if not gravel:
            bevel = obj.modifiers.new('Worn arris','BEVEL')
            bevel.width = .003
            bevel.segments = 2
            bevel.angle_limit = .63

x,y,z = meta['sun']
bpy.ops.object.light_add(type='SUN',location=(-4,-2,5))
sun = bpy.context.object
sun.rotation_euler = Vector((-x,z,-y)).to_track_quat('-Z','Y').to_euler()
sun.data.energy = 7.5
sun.data.color = (1,.817,.58)
sun.data.angle = math.radians(.72)
focus = Vector((.19,.005,.364))
bpy.ops.object.camera_add(location=(.84,-3.64,1.33))
cam = bpy.context.object
cam.name = 'Market • painted offerings'
cam.rotation_euler = (focus-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens = 43
cam.data.dof.use_dof = True
cam.data.dof.focus_distance = (focus-cam.location).length
cam.data.dof.aperture_fstop = 2.8
scene.camera = cam
if draft:
    scene.render.filepath = str(out/'Draft.png')
else:
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                area.spaces.active.region_3d.view_perspective = 'CAMERA'
                area.spaces.active.overlay.show_overlays = False
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'Athens-Offerings.blend'),compress=True)
bpy.ops.render.render(write_still=True)
