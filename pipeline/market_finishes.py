"""Shared Cycles finishes for the close and full-street studies."""
from pathlib import Path
import bpy


def transmission(tree, shader, pigment, attr):
    weight = tree.nodes.new('ShaderNodeAttribute')
    weight.attribute_name = attr
    weight.location = (40, 530)
    sheet = tree.nodes.new('ShaderNodeBsdfTranslucent')
    sheet.location = (30, -410)
    tree.links.new(pigment.outputs['Color'], sheet.inputs['Color'])
    split = tree.nodes.new('ShaderNodeMixShader')
    split.location = (360, 190)
    tree.links.new(weight.outputs['Fac'], split.inputs[0])
    tree.links.new(shader.outputs[0], split.inputs[1])
    tree.links.new(sheet.outputs[0], split.inputs[2])
    surface_out = tree.nodes.get('Material Output')
    surface_out.location = (590, 190)
    tree.links.new(split.outputs[0], surface_out.inputs['Surface'])


def burnished_hydria(tree, shader, photo):
    shader.inputs['Specular IOR Level'].default_value = .28
    source = tree.nodes.new('ShaderNodeTexImage')
    source.location = (-560, 210)
    source.image = bpy.data.images.load(photo)
    source.image.pack()
    tint = tree.nodes.new('ShaderNodeMixRGB')
    tint.blend_type = 'MULTIPLY'
    tint.inputs[0].default_value = 1.0
    tint.inputs[2].default_value = (.484, .332, .246, 1.)
    source.location = (-870, 210)
    tint.location = (-510, 240)
    tree.links.new(source.outputs['Color'], tint.inputs[1])
    tree.links.new(tint.outputs[0], shader.inputs['Base Color'])
    # Match the game material. Sample untinted red in linear light, allowing
    # the painted border and figure silhouettes to survive in the highlights.
    channels = tree.nodes.new('ShaderNodeSeparateColor')
    channels.location = (-670, -40)
    burnish = tree.nodes.new('ShaderNodeMapRange')
    burnish.label = 'Burnished slip to reserved clay'
    burnish.location = (-325, 35)
    burnish.interpolation_type = 'SMOOTHSTEP'
    for key, value in [('From Min', .08), ('From Max', .58), ('To Min', .402), ('To Max', .607)]:
        burnish.inputs[key].default_value = value
    tree.links.new(source.outputs['Color'], channels.inputs[0])
    tree.links.new(channels.outputs['Red'], burnish.inputs['Value'])
    tree.links.new(burnish.outputs[0], shader.inputs['Roughness'])
    noise = tree.nodes.new('ShaderNodeTexNoise')
    noise.location = (-840, -220)
    noise.inputs['Scale'].default_value = 75
    noise.inputs['Detail'].default_value = 3
    pores = tree.nodes.new('ShaderNodeBump')
    pores.inputs['Distance'].default_value = .00012
    pores.location = (-480,-200)
    tree.links.new(noise.outputs['Fac'],pores.inputs['Height'])
    tree.links.new(pores.outputs[0],shader.inputs['Normal'])


def trestle(tree, shader, pigment, textures):
    sources = {}
    for index, name in enumerate(('diff','nor_gl','arm')):
        node = tree.nodes.new('ShaderNodeTexImage')
        node.location = (-950, 340-index*450)
        node.image = bpy.data.images.load(str(Path(textures) / (name+'.jpg')))
        if index:
            node.image.colorspace_settings.name = 'Non-Color'
        node.image.pack()
        sources[name] = node.outputs['Color']
    mix = tree.nodes.new('ShaderNodeMixRGB')
    mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = 1
    mix.location = (-530, 320)
    tree.links.new(sources['diff'],mix.inputs[1])
    tree.links.new(pigment.outputs[0],mix.inputs[2])
    tree.links.new(mix.outputs[0],shader.inputs['Base Color'])
    normal = tree.nodes.new('ShaderNodeNormalMap')
    normal.location = (-520, -190)
    normal.inputs['Strength'].default_value = .53
    tree.links.new(sources['nor_gl'],normal.inputs['Color'])
    tree.links.new(normal.outputs[0],shader.inputs['Normal'])
    arm = tree.nodes.new('ShaderNodeSeparateColor')
    arm.location = (-490, -540)
    tree.links.new(sources['arm'],arm.inputs[0])
    tree.links.new(arm.outputs['Green'],shader.inputs['Roughness'])
