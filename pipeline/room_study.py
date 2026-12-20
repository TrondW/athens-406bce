"""Furnished, eye-level Cycles studies. Called by facade_study.py --rooms.
Use the original scanned prop albedos and authored surface assignments.
Procedural finishes stand in for browser canvas/GLSL materials and decals.
"""
import json
import math
from pathlib import Path
import bpy
from mathutils import Vector
import numpy as np

# Linear reflectance. Moderate plaster/wood contrast retains readable mids in
# the colonnade. Ceramic tableware has a polished slip over the fired body.
PALETTE={
    'limewash':(.55,.47,.365), 'limestone':(.43,.36,.275),
    'marbleTrim':(.66,.60,.46), 'palePoros':(.38,.29,.18), 'eleusinian':(.058,.065,.068),
    'terracottaRoof':(.26,.083,.036), 'terracottaPot':(.31,.096,.036),
    'smoothTerracotta':(.30,.085,.023), 'unfiredClay':(.36,.26,.16),
    'hearthPoros':(.16,.115,.081), 'ashGray':(.18,.16,.14), 'hearthAsh':(.026,.023,.021),
    'atticBlackGloss':(.021,.015,.014), 'atticRedFigure':(.16,.041,.016),
    'dadoRed':(.195,.035,.019), 'fresco':(.46,.36,.255),
    'FrescoWall':(.56,.465,.34), 'MudbrickWall':(.39,.263,.158),
    'SootyLimewashWall':(.359,.281,.199), 'ashlar':(.425,.362,.276),
    'flagstone':(.38,.297,.207), 'MosaicFloor':(.27,.226,.17),
    'karst':(.365,.311,.243), 'hillside':(.168,.124,.071), 'sea':(.143,.249,.315),
    'earth':(.254,.171,.106), 'basaltMill':(.083,.076,.072),
    'kilnBrick':(.235,.079,.033), 'charredWood':(.019,.012,.009),
    'charredEmberLog':(.026,.014,.007), 'darkRecess':(.017,.011,.008),
    'bronze':(.334,.161,.046), 'gold':(.8,.53,.158), 'wroughtIron':(.046,.031,.021),
    'cedar':(.165,.078,.029), 'darkTimber':(.072,.029,.012),
    'sootTimber':(.044,.024,.014), 'vineStem':(.055,.03,.012),
    'wellWater':(.014,.044,.049), 'wineSurface':(.045,.006,.006),
    'crimsonCloth':(.19,.023,.017), 'saffronCloth':(.45,.243,.048),
    'oliveGreen':(.102,.135,.046), 'egyptianBlue':(.038,.097,.157), 'madderCloth':(.242,.052,.031),
    'mantleBlue':(.019,.058,.135),
    'tapestryBlueCloth':(.019,.058,.135), 'tapestryCloth':(.38,.063,.032),
    'oliveLeafFallen':(.116,.117,.048), 'hempRope':(.23,.159,.086),
    'woolThrow':(.264,.105,.048), 'strawDetritus':(.21,.137,.048),
    'bakedBread':(.38,.151,.041), 'rawDough':(.62,.50,.336),
    'pigmentRed':(.248,.032,.009), 'pigmentOchre':(.474,.284,.025),
    'pigmentBlack':(.025,.016,.011), 'linenSack':(.371,.295,.187),
}


ROOT=Path(__file__).resolve().parents[1]
FINISHES={'limestone':'stone','flagstone':'stone','ashlar':'stone','palePoros':'stone','hearthPoros':'stone','eleusinian':'stone',
          'limewash':'plaster','plasterWarm':'plaster','FrescoWall':'plaster','SootyLimewashWall':'plaster',
          'marbleTrim':'marble','wellheadWornRim':'marble','MudbrickWall':'earth','earth':'earth','atticSlope':'earth',
          'beatenEarthTavern':'earth','beatenEarthPottery':'earth','beatenEarthBakery':'earth'}


def material(entry,src,meta):
    name=entry['name']
    mat=bpy.data.materials.new(name)
    if not mat.node_tree:
        mat.use_nodes=True
    tree=mat.node_tree
    def node(kind,x,y):
        n=tree.nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        return n
    link=tree.links.new
    bsdf=tree.nodes.get('Principled BSDF')
    color=PALETTE.get('earth' if name=='atticSlope' else name,(.34,.24,.15))
    bsdf.inputs['Base Color'].default_value=(*color,1)
    bsdf.inputs['Roughness'].default_value=.79
    if name in ('bronze','gold','wroughtIron'):
        bsdf.inputs['Metallic'].default_value=.83
        bsdf.inputs['Roughness'].default_value=.32
    elif name=='cultFigure':
        # The cast stores continuous ivory weights and a separate inlay mask.
        ivory=node('Attribute',-720,210)
        ivory.attribute_name='Ivory'
        inlay=node('Attribute',-720,-140)
        inlay.attribute_name='Inlay'
        tone=node('MixRGB',-465,220)
        tone.inputs[1].default_value=(.82,.465,.108,1)
        tone.inputs[2].default_value=(.77,.682,.515,1)
        link(ivory.outputs['Fac'],tone.inputs[0])
        stone=node('MixRGB',-220,160)
        stone.inputs[2].default_value=(.135,.128,.094,1)
        link(tone.outputs[0],stone.inputs[1])
        link(inlay.outputs['Fac'],stone.inputs[0])
        link(stone.outputs[0],bsdf.inputs['Base Color'])
        for channel,m,b,y in [('Metallic',-.81,.845,-20),('Roughness',.171,.301,-190)]:
            value=node('Math',-445,y)
            value.operation='MULTIPLY_ADD'
            link(ivory.outputs['Fac'],value.inputs[0])
            value.inputs[1].default_value=m
            value.inputs[2].default_value=b
            link(value.outputs[0],bsdf.inputs[channel])
    elif entry.get('slip'):
        # Vitrified slip and reserved clay bands follow the vessel's turned
        # profile. The painted figures remain a browser-only canvas texture.
        uv=node('TexCoord',-950,220)
        split=node('SeparateXYZ',-710,220)
        link(uv.outputs['UV'],split.inputs[0])
        slip=node('ValToRGB',-450,245)
        slip.color_ramp.interpolation='CONSTANT'
        stops=slip.color_ramp.elements
        stops.remove(stops[1])
        for i,y in enumerate((0,.124,.137,.265,.279,.292,.306,.342,.56,.606,.62,.645,.66,.77,.79)):
            stop=stops.new(y) if i else stops[0]
            stop.color=(.42,.131,.041,1) if i%2 else (.019,.012,.008,1)
        link(split.outputs['Y'],slip.inputs['Fac'])
        link(slip.outputs['Color'],bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value=.25
    elif name=='MosaicFloor' and (src/'map.rgba').exists():
        for key in ('map','bumpMap'):
            w,h=json.loads((src/(key+'.json')).read_text())
            img=bpy.data.images.new('River pebbles · '+key,w,h,alpha=False)
            pixels=np.fromfile(src/(key+'.rgba'),dtype=np.uint8).astype(np.float32)/255
            if key=='bumpMap':
                img.colorspace_settings.name='Non-Color'
            img.pixels.foreach_set(pixels)
            img.pack()
            tex=node('TexImage',-770,180 if key=='map' else -110)
            tex.image=img
            if key=='map':
                link(tex.outputs['Color'],bsdf.inputs['Base Color'])
            else:
                bump=node('Bump',-365,-115)
                bump.inputs['Distance'].default_value=.0025
                link(tex.outputs['Color'],bump.inputs['Height'])
                link(bump.outputs['Normal'],bsdf.inputs['Normal'])
        bsdf.inputs['Roughness'].default_value=.92
    elif name=='wellWater':
        bsdf.inputs['IOR'].default_value=1.333
        bsdf.inputs['Roughness'].default_value=.082
        bsdf.inputs['Transmission Weight'].default_value=.48
    elif name in ('wineSurface','wetClay','atticRedFigure','atticBlackGloss'):
        bsdf.inputs['Roughness'].default_value=.21
    elif name in ('lampFlame','emberGlow','fireboxCoreGlow'):
        bsdf.inputs['Emission Color'].default_value=(1,.19,.018,1)
        bsdf.inputs['Emission Strength'].default_value=12
    elif 'image' in entry:
        texture=node('TexImage',-850,260)
        texture.image=bpy.data.images.load(str(src/entry['image']),check_existing=True)
        multiply=node('MixRGB',-500,230)
        multiply.blend_type='MULTIPLY'
        multiply.inputs[0].default_value=1
        multiply.inputs[2].default_value=(*entry['tint'],1)
        link(texture.outputs['Color'],multiply.inputs[1])
        link(multiply.outputs[0],bsdf.inputs['Base Color'])
    else:
        wood=name in ('cedar','darkTimber','sootTimber')
        coord=node('TexCoord',-1150,220)
        noise=node('TexNoise',-710,220)
        noise.inputs['Scale'].default_value=4.3 if wood else 2.3
        noise.inputs['Detail'].default_value=5
        noise.inputs['Roughness'].default_value=.64
        scale=node('VectorMath',-915,220)
        scale.operation='MULTIPLY'
        scale.inputs[1].default_value=(8,9,.7) if wood else (1,1,1)
        link(coord.outputs['Object'],scale.inputs[0])
        link(scale.outputs[0],noise.inputs['Vector'])
        ramp=node('ValToRGB',-465,300)
        lo,hi=ramp.color_ramp.elements
        lo.position=.235
        hi.position=.765
        lo.color=(*(x*(.48 if wood else .68) for x in color),1)
        hi.color=(*(x*1.24 for x in color),1)
        link(noise.outputs['Fac'],ramp.inputs['Fac'])
        tint=ramp.outputs['Color']
        height=noise.outputs['Fac']
        # Triplanar albedo in metre units. Re-use the runtime's actual
        # mineral fields and optional local timber map on cut edges.
        wood_path=ROOT/'external_assets/pbr/rough_wood/diff.jpg'
        if name in FINISHES or (wood and wood_path.exists()):
            path=wood_path if wood else ROOT/'src/data/finishes'/(FINISHES[name]+'.webp')
            detail=node('TexImage',-780,-260)
            detail.image=bpy.data.images.load(str(path),check_existing=True)
            detail.image.colorspace_settings.name='Non-Color'
            detail.projection='BOX'
            detail.projection_blend=.2
            freq=node('VectorMath',-990,-270)
            freq.operation='SCALE'
            freq.inputs['Scale'].default_value=.8 if wood else .47
            link(coord.outputs['Object'],freq.inputs[0])
            link(freq.outputs[0],detail.inputs[0])
            variation=node('MixRGB',-370,-325)
            variation.blend_type='MULTIPLY'
            variation.inputs[0].default_value=.75
            amplify=node('VectorMath',-535,-240)
            amplify.operation='SCALE'
            amplify.inputs['Scale'].default_value=2.05 if wood else 1.32
            link(detail.outputs['Color'],amplify.inputs[0])
            link(tint,variation.inputs[1])
            link(amplify.outputs[0],variation.inputs[2])
            tint=variation.outputs[0]
            height=detail.outputs['Color']
        if name in ('earth','beatenEarthTavern','MosaicFloor','karst','hillside','atticSlope'):
            # The same mineral aggregate as the live hardpan shader, in metres.
            pebbles=name=='MosaicFloor'
            source=ROOT/'external_assets/pbr'/('gravel_floor' if pebbles else 'marble_cliff_01' if name=='karst' else 'stony_dirt_path')/'diff.jpg'
            if source.exists():
                mineral=node('TexImage',-790,-825)
                mineral.image=bpy.data.images.load(str(source),check_existing=True)
                mineral.projection='BOX'
                mineral.projection_blend=.2
                frequency=node('VectorMath',-1110,-825)
                frequency.operation='SCALE'
                frequency.inputs['Scale'].default_value=.73 if pebbles else .166 if name=='karst' else .348
                link(coord.outputs['Object'],frequency.inputs[0])
                link(frequency.outputs[0],mineral.inputs[0])
                grain=node('MixRGB',-520,-785)
                grain.inputs[0].default_value=.82 if pebbles else .58 if name=='karst' else .46 if name=='beatenEarthTavern' else .29
                link(tint,grain.inputs[1])
                link(mineral.outputs['Color'],grain.inputs[2])
                tint=grain.outputs[0]
                height=mineral.outputs['Color']
        if name=='atticSlope':
            # Keep hill cover continuous across the cropped study tiles.
            # Position is in metres. The exported terrain has Z up.
            surface=node('NewGeometry',-1630,-1980)
            summer=node('TexNoise',-1390,-2080)
            summer.inputs['Scale'].default_value=.074
            summer.inputs['Detail'].default_value=6
            summer.inputs['Roughness'].default_value=.67
            link(surface.outputs['Position'],summer.inputs[0])
            dry=node('ValToRGB',-1150,-2100)
            dry.color_ramp.interpolation='EASE'
            low,high=dry.color_ramp.elements
            low.position=.325
            low.color=(.091,.104,.042,1)
            high.position=.658
            high.color=(.39,.259,.126,1)
            link(summer.outputs['Fac'],dry.inputs[0])
            broken=node('MixRGB',-800,-2090)
            broken.blend_type='OVERLAY'
            broken.inputs[0].default_value=.5
            link(tint,broken.inputs[1])
            link(dry.outputs[0],broken.inputs[2])
            tint=broken.outputs[0]
            # Continue the cliff texture onto steep triangles in the coarse
            # heightfield, using the live renderer's slope intervals.
            path=ROOT/'external_assets/pbr/marble_cliff_01/diff.jpg'
            if path.exists():
                cliff=node('TexImage',-765,-1270)
                cliff.image=bpy.data.images.load(str(path),check_existing=True)
                cliff.projection='BOX'
                cliff.projection_blend=.2
                scale=node('VectorMath',-1070,-1260)
                scale.operation='SCALE'
                scale.inputs['Scale'].default_value=.166
                link(coord.outputs['Object'],scale.inputs[0])
                link(scale.outputs[0],cliff.inputs[0])
                up=node('SeparateXYZ',-800,-1640)
                link(node('NewGeometry',-1060,-1640).outputs['Normal'],up.inputs[0])
                mask=node('MapRange',-580,-1600)
                mask.interpolation_type='SMOOTHSTEP'
                mask.inputs[1].default_value=.50
                mask.inputs[2].default_value=.92
                link(up.outputs['Z'],mask.inputs[0])
                cover=node('MixRGB',-285,-1130)
                link(mask.outputs[0],cover.inputs[0])
                link(cliff.outputs['Color'],cover.inputs[1])
                link(tint,cover.inputs[2])
                tint=height=cover.outputs[0]
        if name=='bakedBread':
            # Warm crust mottling at centimetre scale, finer pores and flour.
            noise.inputs['Scale'].default_value=19
            lo.color=(.125,.029,.006,1)
            hi.color=(.73,.441,.193,1)
            grain=node('TexNoise',-865,-585)
            grain.inputs['Scale'].default_value=255
            grain.inputs['Detail'].default_value=3.5
            link(coord.outputs['Object'],grain.inputs['Vector'])
            height=grain.outputs['Fac']
            powder=node('ValToRGB',-620,-575)
            light=powder.color_ramp.elements
            light[0].position=.53
            light[1].position=.74
            link(height,powder.inputs[0])
            flour=node('MixRGB',-205,-520)
            flour.inputs[2].default_value=(.81,.717,.555,1)
            link(powder.outputs['Color'],flour.inputs[0])
            link(tint,flour.inputs[1])
            tint=flour.outputs[0]
        if name in ('FrescoWall','tapestryBlueCloth','tapestryCloth'):
            # Match the dado height and the indigo/ochre hanging bands.
            wall=name=='FrescoWall'
            pigment=(.032,.092,.119) if meta['room']=='choragos-house-south' else (.205,.032,.022)
            split=node('SeparateXYZ',-780,-520)
            link(coord.outputs['Object' if wall else 'Generated'],split.inputs[0])
            trim=node('ValToRGB',-545,-525)
            trim.color_ramp.interpolation='CONSTANT'
            marks=[(0,pigment),(.205,(.60,.36,.14)),(.21,(1,1,1))] if wall else [
                (0,(1,1,1)),(.056,(8,3,1.6)),(.065,(1,1,1)),(.079,(8,3,1.6)),(.13,(1,1,1)),
                (.87,(8,3,1.6)),(.921,(1,1,1)),(.935,(8,3,1.6)),(.944,(1,1,1))]
            ramp_stops=trim.color_ramp.elements
            ramp_stops.remove(ramp_stops[1])
            for i,(fraction,rgb) in enumerate(marks):
                stop=ramp_stops.new(fraction) if i else ramp_stops[0]
                stop.position=fraction
                stop.color=(*rgb,1)
            if wall:
                metres=node('Math',-670,-675)
                metres.operation='DIVIDE'
                metres.inputs[1].default_value=5
                link(split.outputs['Z'],metres.inputs[0])
                link(metres.outputs[0],trim.inputs[0])
            else:
                link(split.outputs['Z'],trim.inputs[0])
            band=node('MixRGB',-205,-520)
            band.blend_type='MULTIPLY'
            band.inputs[0].default_value=.92
            link(tint,band.inputs[1])
            link(trim.outputs['Color'],band.inputs[2])
            tint=band.outputs[0]
        link(tint,bsdf.inputs['Base Color'])
        bump=node('Bump',-205,-85)
        bump.inputs['Strength'].default_value=.53
        bump.inputs['Distance'].default_value=.0012 if name=='bakedBread' else .003 if wood else .048 if name=='karst' else .017 if name=='atticSlope' else .007
        link(height,bump.inputs['Height'])
        link(bump.outputs['Normal'],bsdf.inputs['Normal'])
    return mat


def xyz(v):
    return Vector((v[0],-v[2],v[1]))


def study_room(src,folder,meta,parts):
    scene=bpy.context.scene
    scene['study']='People-free shell and furniture, scanned prop colours, procedural material studies. Neighbouring buildings and terrain only beyond the door.'
    scene['solar_hour']=meta['hour']
    scene['floor_m']=meta['floorY']
    scene['stairs']=meta['stair']
    materials={}
    for entry,p,norm,f in parts:
        name=entry['name']
        data=bpy.data.meshes.new(name)
        data.from_pydata(np.column_stack((p[:,0],-p[:,2],p[:,1])).tolist(),[],f.tolist())
        data.update()
        if 'uv' in entry:
            uv=entry['uv'][f.ravel()]
            if 'image' in entry:
                uv[:,1]=1-uv[:,1]
            data.uv_layers.new().data.foreach_set('uv',uv.ravel())
        normals=np.column_stack((norm[:,0],-norm[:,2],norm[:,1]))
        data.polygons.foreach_set('use_smooth',np.ones(len(f),dtype=bool))
        data.normals_split_custom_set_from_vertices(normals.tolist())
        ob=bpy.data.objects.new(name,data)
        scene.collection.objects.link(ob)
        key=(name,entry.get('image'))
        if key not in materials:
            materials[key]=material(entry,src,meta)
        data.materials.append(materials[key])

    scene.world=bpy.data.worlds.new('Attic sky')
    scene.world.color=(.53,.68,.92)
    bpy.ops.object.light_add(type='SUN',location=xyz(meta['sun'])*10)
    sun=bpy.context.object
    sun.data.energy=8.6
    sun.data.angle=.012
    sun.data.color=(1,.855,.675)
    sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
    if meta['intensity']>0:
        bpy.ops.object.light_add(type='POINT',location=xyz(meta['hearth']))
        light=bpy.context.object
        light.name='Hearth or lamp'
        light.data.energy=meta['intensity']*1.1
        light.data.color=meta['hearthColor']
        light.data.shadow_soft_size=.14
    # Low-sample interior previews need the light coming through these small
    # apertures explicitly sampled. Keep the grilles between emitters and room.
    for side,sign in [('left',-1),('right',1)]:
        for win in meta['windows'][side]:
            centre=xyz([sign*(meta['width']/2+.1),win['sill']+win['h']/2,win['z']])
            bpy.ops.object.light_add(type='AREA',location=centre)
            sky=bpy.context.object
            sky.name='Diffuse sky · '+side
            sky.data.shape='RECTANGLE'
            sky.data.size=win['w']
            sky.data.size_y=win['h']
            sky.data.color=(.765,.845,1)
            sky.data.energy=win['w']*win['h']*(41 if meta['court'] else 111)
            sky.rotation_euler=Vector((-sign,0,-.25)).to_track_quat('-Z','Y').to_euler()
    # Broad warm reflection of the sunlit street through the door.
    bpy.ops.object.light_add(type='AREA',location=xyz([0,1.23,meta['front']+1.1]))
    reflected=bpy.context.object
    reflected.name='Street bounce'
    reflected.data.shape='RECTANGLE'
    reflected.data.size=1.92
    reflected.data.size_y=2.44
    reflected.data.color=(1,.87,.72)
    reflected.data.energy=38 if meta['court'] else 75
    reflected.rotation_euler=Vector((0,1,.07)).to_track_quat('-Z','Y').to_euler()
    scene.render.engine='CYCLES'
    scene.render.resolution_x=896
    scene.render.resolution_y=504
    scene.render.resolution_percentage=100
    scene.cycles.samples=8
    scene.cycles.diffuse_bounces=5
    scene.cycles.use_denoising=True
    scene.cycles.sample_clamp_indirect=5
    scene.view_settings.view_transform='AgX'
    scene.view_settings.exposure=1.38 if meta['court'] else 2.46
    scene.render.use_persistent_data=True
    shots=[]
    for shot in meta['shots']:
        bpy.ops.object.camera_add(location=xyz(shot['eye']))
        camera=bpy.context.object
        camera.name=shot['id']
        camera['exposure']=3.32 if meta['room']=='bakery-of-kriton' and camera.name=='detail' else scene.view_settings.exposure
        camera.data.lens=36*504/(2*896*math.tan(math.radians(shot['vfov'])/2))
        camera.data.clip_start=.035
        if shot.get('focus'):
            camera.data.dof.use_dof=True
            camera.data.dof.focus_distance=shot['focus']
            camera.data.dof.aperture_fstop=8
            camera.data.dof.aperture_blades=9
        camera.rotation_euler=(xyz(shot['aim'])-camera.location).to_track_quat('-Z','Y').to_euler()
        shots.append(camera)
    scene.camera=shots[0]
    scene.render.filepath='//threshold.png'
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'room.blend'),compress=True)
    for camera in shots:
        scene.camera=camera
        scene.view_settings.exposure=camera['exposure']
        scene.cycles.samples=20 if camera.data.dof.use_dof else 8
        scene.render.filepath='//'+camera.name+'.png'
        bpy.ops.render.render(write_still=True)
