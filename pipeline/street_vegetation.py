"""Load street vegetation maps exported from the game's botanical GLBs."""
import json
import bpy


def tree_material(name, src):
    meta = json.loads((src / (name + '.json')).read_text())
    mat = bpy.data.materials.new(name)
    if not mat.node_tree:
        mat.use_nodes = True
    tree = mat.node_tree
    link = tree.links.new
    shader = tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = .86
    tex = tree.nodes.new('ShaderNodeTexImage')
    tex.location = (-770, 320)
    tex.image = bpy.data.images.load(str(src / meta['file']), check_existing=True)
    tint = tree.nodes.new('ShaderNodeVectorMath')
    tint.location = (-490, 320)
    tint.operation = 'MULTIPLY'
    tint.inputs[1].default_value = meta['tint']
    link(tex.outputs['Color'], tint.inputs[0])
    link(tint.outputs[0], shader.inputs['Base Color'])
    if meta['alphaTest']:
        mask = tree.nodes.new('ShaderNodeMath')
        mask.location = (-490, 90)
        mask.operation = 'GREATER_THAN'
        mask.inputs[1].default_value = meta['alphaTest']
        link(tex.outputs['Alpha'], mask.inputs[0])
        link(mask.outputs[0], shader.inputs['Alpha'])
    return mat
