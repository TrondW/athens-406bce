"""Convert the Microsoft Rocketbox bodies and clips (MIT) to browser GLBs.

Run: /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P pipeline/build_people.py
Source: external_assets/rocketbox (see ATTRIBUTIONS.md). Output: external_assets/people-web.
Clips are shared by every body of one sex. Bone rotations transfer directly
because all Rocketbox bodies use the same biped. Only the pelvis translates.
"""
import bmesh, bpy, glob, json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
from people_fix import dark_points, fit_face, head_triangles
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = ROOT + '/external_assets/rocketbox/Assets/', ROOT + '/external_assets/people-web/'
BODIES = {'man_a': 'Sports_Male_01', 'man_b': 'Sports_Male_03', 'man_c': 'Sports_Male_04', 'woman_a': 'Sports_Female_01'}
CLIPS = {
    'men': ('Sports_Male_01', {'walk': 'm_walk_neutral_01', 'stroll': 'm_walk_stroll_01'},
            {'talk': 'm_gestic_talk_neutral_01', 'listen': 'm_gestic_listen_neutral_01', 'idle': 'm_idle_neutral_01',
             'sit': 'm_sit_chair_idle_neutral_01', 'hold': 'm_hold_bag_idle'}),
    'women': ('Sports_Female_01', {'walk': 'f_walk_neutral_01'},
              {'talk': 'f_gestic_talk_neutral_01', 'listen': 'f_gestic_listen_neutral_01', 'idle': 'f_idle_neutral_01',
               'hold': 'f_hold_bag_idle_01'}),
}
os.makedirs(OUT, exist_ok=True)
folder = lambda b: f'{SRC}Avatars/Professions/{b}/'


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 30


def load(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    return next(o for o in new if o.type == 'ARMATURE'), new


def image(path, size, kind):
    im = bpy.data.images.load(path)
    im.scale(size, size)
    if 'f021_body_color' in path:
        # The swimsuit straps would show at the neck of a peplos. Fill saturated pink with skin.
        px = np.array(im.pixels[:], np.float32).reshape(size, size, -1)
        r, g, b = px[..., 0], px[..., 1], px[..., 2]
        pink = (r - g > .22) & (b > g + .04)
        for _ in range(7):
            pink = pink | np.roll(pink, 1, 0) | np.roll(pink, -1, 0) | np.roll(pink, 1, 1) | np.roll(pink, -1, 1)
        skin = (~pink) & (r > .45) & (r > g) & (g > b)
        px[pink, :3] = np.median(px[skin][:, :3], 0)
        print('SWIMSUIT', round(float(pink.mean()), 4))
        im.pixels.foreach_set(px.ravel())
    alpha = kind == 'opacity'
    im.file_format = 'PNG' if alpha else 'JPEG'
    im.filepath_raw = bpy.app.tempdir + os.path.basename(path)[:-4] + ('.png' if alpha else '.jpg')
    im.save(quality=88) if not alpha else im.save()
    im = bpy.data.images.load(im.filepath_raw)
    im.colorspace_settings.name = 'Non-Color' if kind == 'normal' else 'sRGB'
    return im


def dress(mesh, body):
    for slot in mesh.material_slots:
        m, part = slot.material, slot.material.name.split('.')[0].split('_')[-1]
        m.name = part
        m.use_nodes = True
        t = m.node_tree
        t.nodes.clear()
        out, bsdf = t.nodes.new('ShaderNodeOutputMaterial'), t.nodes.new('ShaderNodeBsdfPrincipled')
        t.links.new(bsdf.outputs[0], out.inputs[0])
        bsdf.inputs['Roughness'].default_value = .62
        find = lambda k: glob.glob(f'{folder(body)}Textures/*_{part}_{k}.tga')
        c = t.nodes.new('ShaderNodeTexImage')
        c.image = image(find('color')[0], 1024, part)
        t.links.new(c.outputs[0], bsdf.inputs['Base Color'])
        if part == 'opacity':
            t.links.new(c.outputs[1], bsdf.inputs['Alpha'])
        elif find('normal'):
            n, nm = t.nodes.new('ShaderNodeTexImage'), t.nodes.new('ShaderNodeNormalMap')
            n.image = image(find('normal')[0], 1024, 'normal')
            t.links.new(n.outputs[0], nm.inputs['Color'])
            t.links.new(nm.outputs[0], bsdf.inputs['Normal'])


def export(name, **kw):
    bpy.ops.export_scene.gltf(filepath=OUT + name + '.glb', export_format='GLB', use_selection=True, export_yup=True, **kw)


def tone(body):
    """Median linear skin colour of the face, for matching a swapped head to its body."""
    im = bpy.data.images.load(glob.glob(f'{folder(body)}Textures/*_head_color.tga')[0])
    im.scale(256, 256)
    px = np.array(im.pixels[:], np.float32).reshape(-1, im.channels)[:, :3]
    r, g, b = px.T
    skin = px[(r > g * 1.08) & (g > b * 1.02) & (r > .28)]
    return [round(float(x), 4) for x in np.median(skin, 0) ** 2.2]


# Name bodies after -- to rebuild those alone and keep the clips.
ONLY = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
report = json.load(open(OUT + 'people.json')) if ONLY else {}
for name, body in BODIES.items():
    if ONLY and name not in ONLY:
        continue
    fresh()
    arm, new = load(f'{folder(body)}Export/{body}.fbx')
    arm.animation_data_clear()
    if name == 'man_b':
        _, extra = load(f"{folder(BODIES['man_a'])}Export/{BODIES['man_a']}.fbx")
        place = lambda o: np.array([o.matrix_world @ p.co for p in o.data.vertices])
        o, ref = (next(q for q in objs if q.type == 'MESH') for objs in (new, extra))
        fixed, folds = fit_face(place(o), head_triangles(o.data), place(ref), head_triangles(ref.data),
                                dark_points(o.data, bpy.data.images.load(glob.glob(f'{folder(body)}Textures/*_head_color.tga')[0])))
        back = o.matrix_world.inverted()
        for p, q in zip(o.data.vertices, fixed):
            p.co = back @ Vector(q)
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bm.verts.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=list({f for i in folds for f in bm.verts[i].link_faces}), context='FACES_ONLY')
        bm.to_mesh(o.data)
        bm.free()
        for q in extra:
            bpy.data.objects.remove(q)
    bpy.ops.object.select_all(action='DESELECT')
    for o in new:
        if o.type == 'MESH':
            dress(o, body)
        o.select_set(o.type in ('MESH', 'ARMATURE'))
    export(name, export_animations=False, export_image_format='AUTO')
    report[name] = {'source': body, 'skin': tone(body), 'triangles': sum(len(p.vertices) - 2 for o in new if o.type == 'MESH' for p in o.data.polygons)}

for sex, (body, walks, stands) in ({} if ONLY else CLIPS).items():
    for group, clips, step in (('walk', walks, 1), ('stand', stands, 2)):
        fresh()
        scene = bpy.context.scene
        arm, new = load(f'{folder(body)}Export/{body}.fbx')
        arm.animation_data_clear()
        for o in new:
            if o.type == 'MESH':
                bpy.data.objects.remove(o)
        for label, clip in clips.items():
            ref, extra = load(glob.glob(f'{SRC}Animations/*/{clip}.max.fbx')[0])
            start, end = map(int, ref.animation_data.action.frame_range)
            for p in arm.pose.bones:
                kinds = ['COPY_ROTATION'] + (['COPY_LOCATION'] if p.name.endswith('Pelvis') else [])
                for k in kinds:
                    c = p.constraints.new(k)
                    c.target, c.subtarget = ref, p.name
            pelvis = next(p for p in arm.pose.bones if p.name.endswith('Pelvis'))
            pos = []
            for f in (start, end):
                scene.frame_set(f)
                bpy.context.view_layer.update()
                pos.append((arm.matrix_world @ pelvis.matrix).translation.copy())
            travel = pos[1] - pos[0]
            bpy.ops.object.select_all(action='DESELECT')
            arm.select_set(True)
            bpy.context.view_layer.objects.active = arm
            bpy.ops.object.mode_set(mode='POSE')
            bpy.ops.nla.bake(frame_start=start, frame_end=end, step=step, only_selected=False, visual_keying=True,
                             clear_constraints=True, use_current_action=False, bake_types={'POSE'})
            bpy.ops.object.mode_set(mode='OBJECT')
            act = arm.animation_data.action
            act.name = label
            curves = [f for l in act.layers for s in l.strips for b in s.channelbags for f in b.fcurves]
            for f in curves:
                # Keep walks in place. The game moves the person at the clip's own speed.
                if f.data_path == f'pose.bones["{pelvis.name}"].location' and group == 'walk':
                    a, b = f.keyframe_points[0].co.y, f.keyframe_points[-1].co.y
                    for k in f.keyframe_points:
                        k.co.y -= (b - a) * (k.co.x - start) / (end - start)
                    f.update()
            track = arm.animation_data.nla_tracks.new()
            track.name = label
            track.strips.new(label, start, act)
            track.mute = True
            arm.animation_data.action = None
            for o in extra:
                bpy.data.objects.remove(o)
            seconds = (end - start) / 30
            report[f'{sex}/{label}'] = {'source': clip, 'seconds': round(seconds, 2),
                                        'speed': round(travel.xy.length / seconds, 3) if group == 'walk' else 0}
        bpy.ops.object.select_all(action='DESELECT')
        arm.select_set(True)
        export(f'{sex}-{group}', export_animations=True, export_animation_mode='NLA_TRACKS', export_frame_step=step,
               export_optimize_animation_size=True, export_def_bones=False)
for f in os.listdir(OUT):
    if f.endswith('.glb'):
        report.setdefault('MB', {})[f] = round(os.path.getsize(OUT + f) / 1e6, 2)
json.dump(report, open(OUT + 'people.json', 'w'), indent=1)
print('REPORT', json.dumps(report))
