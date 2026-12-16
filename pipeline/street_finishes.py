"""The market olive and goats, lit with the same sky and sun as the cart."""
import bpy


def goat_coat(tree,shader):
    link=tree.links.new
    coords=tree.nodes.new('ShaderNodeTexCoord')
    fine=tree.nodes.new('ShaderNodeTexNoise')
    fine.inputs['Scale'].default_value=194
    fine.inputs['Detail'].default_value=2
    link(coords.outputs['Object'],fine.inputs['Vector'])
    nap=tree.nodes.new('ShaderNodeBump')
    nap.inputs['Distance'].default_value=.0012
    link(fine.outputs['Fac'],nap.inputs['Height'])
    link(nap.outputs['Normal'],shader.inputs['Normal'])
    shader.inputs['Sheen Weight'].default_value=.12
    shader.inputs['Roughness'].default_value=.87


def olive_materials(root):
    for kind in ('Bark','Blade','Twig'):
        mat=bpy.data.materials.new('Street olive · '+kind)
        if not mat.node_tree:
            mat.use_nodes=True
        tree=mat.node_tree
        link=tree.links.new
        def node(kind,x,y):
            n=tree.nodes.new('ShaderNode'+kind)
            n.location=(x,y)
            return n
        shader=tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value=.88
        pigment=node('VertexColor',-1040,220)
        pigment.layer_name='earth'
        base=pigment.outputs['Color']
        if kind=='Bark':
            def bark(name,y):
                t=node('TexImage',-1080,y)
                t.image=bpy.data.images.load(str(root/'external_assets/pbr/bark_brown_02'/(name+'.jpg')),check_existing=True)
                if name!='diff':
                    t.image.colorspace_settings.name='Non-Color'
                return t.outputs['Color']
            tint=node('VectorMath',-700,75)
            tint.operation='MULTIPLY_ADD'
            tint.inputs[1].default_value=(6.7,8.,10.)
            tint.inputs[2].default_value=(.23,.23,.23)
            link(bark('diff',-50),tint.inputs[0])
            maximum=node('VectorMath',-490,75)
            maximum.operation='MINIMUM'
            maximum.inputs[1].default_value=(2.15,)*3
            link(tint.outputs[0],maximum.inputs[0])
            mix=node('MixRGB',-250,190)
            mix.blend_type='MULTIPLY'
            mix.inputs[0].default_value=1.
            link(base,mix.inputs[1])
            link(maximum.outputs[0],mix.inputs[2])
            base=mix.outputs[0]
            normal=node('NormalMap',-400,-360)
            normal.inputs['Strength'].default_value=.76
            link(bark('nor_gl',-540),normal.inputs['Color'])
            link(normal.outputs[0],shader.inputs['Normal'])
        elif kind=='Blade':
            shader.inputs['Roughness'].default_value=.61
            back=node('NewGeometry',-1060,-190)
            factor=node('Math',-800,100)
            factor.operation='MULTIPLY'
            factor.inputs[1].default_value=.31
            link(back.outputs['Backfacing'],factor.inputs[0])
            mix=node('MixRGB',-450,180)
            link(factor.outputs[0],mix.inputs[0])
            link(base,mix.inputs[1])
            mix.inputs[2].default_value=(.44,.46,.35,1.)
            base=mix.outputs[0]
            transmission=node('BsdfTranslucent',-90,-540)
            link(base,transmission.inputs['Color'])
            split=node('MixShader',340,110)
            split.inputs[0].default_value=.25
            link(shader.outputs[0],split.inputs[1])
            link(transmission.outputs[0],split.inputs[2])
            output=tree.nodes.get('Material Output')
            output.location=(560,110)
            link(split.outputs[0],output.inputs['Surface'])
        link(base,shader.inputs['Base Color'])
        yield mat
