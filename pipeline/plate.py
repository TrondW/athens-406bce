"""Render a single still from an existing, local Athens Cycles study.

Pass scene ID, camera ID, absolute scratch PNG, width and maximum samples
after Blender's -- separator. Changes live only in the render process.
"""
import math
from pathlib import Path
import re
import struct
import sys


# cart_study.py saves the blend at the first camera. Its sun direction is
# recorded per camera, but the earlier files lack per-camera exposure.
# Keep these exceptions aligned with shot() in agora-study.mjs (default .25).
MONUMENT_EXPOSURES = {
    'council': {'lobby': 4.3, 'portico': 2.16, 'room': 6.25},
    'erechtheion': {'grate': 1.4, 'light': .72},
    'hephaistos': {'porch': .5, 'hall': 3.0},
    'odeion': {'porch': .85, 'door': .8},
    'peripatos': {'porch': 1.2, 'room': 4.65, 'court': .5},
    'propylaea': {'aisle': 1., 'north': 1., 'nike-west': -.27, 'nike-north': -.12},
    'theatre': {'stage': .6, 'backstage': 1.45, 'rig': .5},
}


def parse_args(args):
    if len(args) != 5:
        raise ValueError('Expected scene ID, camera name, absolute PNG, width and max samples')
    scene_id, name, filename, width, samples = args
    for key in (scene_id, name):
        if len(key) > 63 or not re.fullmatch(r'[a-z][a-z0-9]*(?:-[a-z0-9]+)*', key):
            raise ValueError(f'Invalid study identifier {key!r}')
    path = Path(filename)
    if (not path.is_absolute() or filename.startswith('//') or '..' in path.parts
            or '#' in filename or path.suffix != '.png' or not path.parent.is_dir()
            or path.is_symlink() or (path.exists() and not path.is_file())):
        raise ValueError('Expected an absolute scratch PNG path in an existing directory')
    if not all(re.fullmatch(r'[0-9]+', n) for n in (width, samples)):
        raise ValueError('Width and samples must be positive integers')
    width, samples = int(width), int(samples)
    if width < 16 or width % 16 or samples < 8:
        raise ValueError('Width must be a multiple of 16 and max samples at least 8')
    return scene_id, name, path, width, samples


def set_lighting(scene, camera, scene_id):
    exposure = camera.get('exposure')
    if exposure is None and scene_id in MONUMENT_EXPOSURES:
        exposure = MONUMENT_EXPOSURES[scene_id].get(camera.name, .25)
    if exposure is None and (scene_id, camera.name) == ('bakery-of-kriton', 'detail'):
        exposure = 3.32  # room_study.py
    if exposure is not None:
        if not math.isfinite(exposure):
            raise ValueError('Invalid camera exposure')
        scene.view_settings.exposure = exposure

    # Room studies have one authored lighting rig, including window fill
    # and street bounce. Keep it intact for all four interior views.
    direction = camera.get('sun_xyz')
    if direction is None:
        return
    from mathutils import Vector
    x, y, z = direction
    if not all(map(math.isfinite, (x, y, z))) or math.hypot(x, y, z) < 1e-8:
        raise ValueError('Invalid camera sun direction')
    suns = [o for o in scene.objects if o.type == 'LIGHT' and o.data.type == 'SUN']
    if len(suns) != 1:
        raise ValueError('Expected one authored sun for an exterior camera')
    # Convert from the same local Y-up frame as room_study.xyz(). The site
    # rotation is already included in the saved camera vector.
    ray = Vector((x, -z, y)).normalized()
    sun = suns[0]
    sun.location = ray * 10
    sun.rotation_euler = (-ray).to_track_quat('-Z', 'Y').to_euler()
    if scene.world and scene.world.node_tree:
        for node in scene.world.node_tree.nodes:
            if node.type == 'TEX_SKY':
                node.sun_elevation = math.asin(max(-1., min(1., ray.z)))
                node.sun_rotation = math.atan2(ray.x, ray.y)


def main(args):
    scene_id, name, output, width, samples = parse_args(args)
    import bpy
    scene = bpy.context.scene
    blend = Path(bpy.data.filepath)
    if not blend.is_file() or blend.suffix != '.blend' or scene.render.engine != 'CYCLES':
        raise ValueError('Load the authored Cycles study before running plate.py')
    if output.exists() and output.samefile(blend):
        raise ValueError('The scratch output aliases the input blend')
    camera = scene.objects.get(name)
    if camera is None or camera.type != 'CAMERA':
        raise ValueError(f'No camera {name!r} in {blend.name}')
    scene.camera = camera
    set_lighting(scene, camera, scene_id)

    render = scene.render
    render.resolution_x, render.resolution_y = width, width // 16 * 9
    render.resolution_percentage = 100
    render.pixel_aspect_x = render.pixel_aspect_y = 1
    render.use_border = False
    render.image_settings.file_format = 'PNG'
    render.image_settings.color_mode = 'RGBA' if render.film_transparent else 'RGB'
    render.image_settings.color_depth = '8'
    render.filepath = str(output)
    cycles = scene.cycles
    cycles.samples = samples
    cycles.use_adaptive_sampling = True
    cycles.adaptive_threshold = .025
    cycles.adaptive_min_samples = 8
    cycles.use_denoising = True
    cycles.max_bounces = max(5, cycles.max_bounces)
    cycles.diffuse_bounces = 5
    if render.resolution_x != width or cycles.samples != samples:
        raise ValueError('Requested dimensions or samples exceed Blender limits')
    if 'FINISHED' not in bpy.ops.render.render(write_still=True):
        raise RuntimeError('Cycles did not complete the still')
    with output.open('rb') as stream:
        header = stream.read(26)
    if (header[:16] != b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR'
            or header[16:25] != struct.pack('>IIB', width, width // 16 * 9, 8)
            or header[25:] not in (b'\x02', b'\x06')):
        raise RuntimeError('Expected an 8-bit RGB or RGBA PNG at the requested size')


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:])
