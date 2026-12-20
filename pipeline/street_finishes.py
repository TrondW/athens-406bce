"""The market olive and goats, lit with the same sky and sun as the cart."""
import bpy


def road_shoulder(mat):
    """Fade the gravel into the road and soil on either bank."""
    mat.name='Roadside gravel'
    tree=mat.node_tree
    link=tree.links.new

    def node(kind,x,y):
        n=tree.nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        return n

    coord=node('TexCoord',-1400,-1250)
    split=node('SeparateXYZ',-1190,-1210)
    link(coord.outputs['UV'],split.inputs[0])
    across=split.outputs['X']
    dust=node('TexNoise',-1180,-1500)
    dust.inputs['Scale'].default_value=2.55
    dust.inputs['Detail'].default_value=5
    dust.inputs['Roughness'].default_value=.67
    link(coord.outputs['Object'],dust.inputs['Vector'])
    # Multiply the noise by u(1-u) to hold both margins at zero opacity.
    width=node('Math',-951,-1200)
    width.operation='MULTIPLY_ADD'
    width.inputs[1].default_value=-1
    width.inputs[2].default_value=1
    link(across,width.inputs[0])
    weight=node('Math',-760,-1200)
    weight.operation='MULTIPLY'
    link(across,weight.inputs[0])
    link(width.outputs[0],weight.inputs[1])
    shift=node('Math',-784,-1450)
    shift.operation='MULTIPLY_ADD'
    link(dust.outputs['Fac'],shift.inputs[0])
    shift.inputs[1].default_value=1.35
    shift.inputs[2].default_value=-.675
    spread=node('Math',-532,-1240)
    spread.operation='MULTIPLY_ADD'
    link(weight.outputs[0],spread.inputs[0])
    link(shift.outputs[0],spread.inputs[1])
    link(across,spread.inputs[2])
    fade=node('ValToRGB',-320,-1260)
    ramp=fade.color_ramp
    ramp.interpolation='EASE'
    for end in ramp.elements:
        end.color=(0,0,0,1)
    for u in (.235,.32):
        ramp.elements.new(u).color=(.81,.81,.81,1)
    link(spread.outputs[0],fade.inputs['Fac'])
    link(fade.outputs['Color'],tree.nodes.get('Principled BSDF').inputs['Alpha'])
    return mat


def scan_surface(tree, shader, base, info, folder):
    """Keep the embedded glTF maps and the per-placement tint."""
    link=tree.links.new

    def texture(channel, row):
        node=tree.nodes.new('ShaderNodeTexImage')
        node.location=(-815,row)
        node.image=bpy.data.images.load(str(folder/info[channel]))
        if channel!='base':
            node.image.colorspace_settings.name='Non-Color'
        node.image.pack()
        return node.outputs['Color']

    shader.inputs['Roughness'].default_value=info['roughness']
    shader.inputs['Metallic'].default_value=info['metalness']
    if 'base' in info:
        color=tree.nodes.new('ShaderNodeMixRGB')
        color.location=(-210,320)
        color.blend_type='MULTIPLY'
        color.inputs[0].default_value=1
        link(base,color.inputs[1])
        link(texture('base',530),color.inputs[2])
        base=color.outputs[0]
    if 'packed' in info:
        channels=tree.nodes.new('ShaderNodeSeparateColor')
        channels.location=(-340,25)
        link(texture('packed',170),channels.inputs[0])
        link(channels.outputs['Green'],shader.inputs['Roughness'])
        if info['metalness']>0:
            link(channels.outputs['Blue'],shader.inputs['Metallic'])
    if 'normal' in info:
        normal=tree.nodes.new('ShaderNodeNormalMap')
        normal.location=(-340,-240)
        normal.inputs['Strength'].default_value=info['normalScale']
        link(texture('normal',-180),normal.inputs['Color'])
        link(normal.outputs['Normal'],shader.inputs['Normal'])
    return base


def goat_coat(tree,shader):
    link=tree.links.new
    roughness=tree.nodes.new('ShaderNodeAttribute')
    roughness.attribute_name='Coat roughness'
    link(roughness.outputs['Fac'],shader.inputs['Roughness'])
    fleece=tree.nodes.new('ShaderNodeMapRange')
    fleece.inputs['From Min'].default_value=.53
    fleece.inputs['From Max'].default_value=.80
    fleece.clamp=True
    link(roughness.outputs['Fac'],fleece.inputs['Value'])
    coords=tree.nodes.new('ShaderNodeTexCoord')
    fine=tree.nodes.new('ShaderNodeTexNoise')
    fine.inputs['Scale'].default_value=194
    fine.inputs['Detail'].default_value=2
    link(coords.outputs['Object'],fine.inputs['Vector'])
    nap=tree.nodes.new('ShaderNodeBump')
    nap.inputs['Distance'].default_value=.0012
    link(fleece.outputs['Result'],nap.inputs['Strength'])
    link(fine.outputs['Fac'],nap.inputs['Height'])
    link(nap.outputs['Normal'],shader.inputs['Normal'])
    sheen=tree.nodes.new('ShaderNodeMath')
    sheen.operation='MULTIPLY'
    sheen.inputs[1].default_value=.12
    link(fleece.outputs['Result'],sheen.inputs[0])
    link(sheen.outputs[0],shader.inputs['Sheen Weight'])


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
