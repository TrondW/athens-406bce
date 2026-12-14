"""Local contact on petals and fruit. Run via node pipeline/garden-sun.mjs."""
import json
import math
import struct
import sys
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

folder = Path(sys.argv[sys.argv.index('--')+1])
spec = json.loads((folder/'manifest.json').read_text())
data = (folder/'mesh.bin').read_bytes()
n = spec['count']
positions = [Vector(p) for p in struct.iter_unpack('<3f', data[:12*n])]
faces = list(struct.iter_unpack('<3I', data[12*n:]))
tree = BVHTree.FromPolygons(positions, faces, all_triangles=True)
header = struct.pack('<4sII', b'SUN1', n, spec['signature'])
blocks = []
for j, direction in enumerate(spec['sun']):
    sun = Vector(direction).normalized()
    header += struct.pack('<3f', *sun)
    side = sun.orthogonal().normalized()
    cross = sun.cross(side)
    # Broaden the penumbra to cover the small excursions of a moving stem.
    rays = [sun]
    for k in range(5):
        angle = math.tau * k / 5 + .31 * j
        rays.append((sun + .058*(side*math.cos(angle)+cross*math.sin(angle))).normalized())
    values = bytearray()
    for p in positions:
        # Start clear of the originating petal. Weight near hits most and
        # blend out where larger shadows take over in the renderer.
        blocked = 0.
        for ray in rays:
            d = tree.ray_cast(p+.00045*ray,ray,.18)[3]
            if d is not None:
                blocked += min(1.,(.18-d)/.105)
        values.append(round(255*blocked/len(rays)))
    print('Sun',j,'mean occlusion',round(sum(values)/(255*n),3),flush=True)
    blocks.append(values)
assert len(blocks)==8
body = bytearray()
for group in [blocks[:4],blocks[4:]]:
    for sample in zip(*group):
        body.extend(sample)
(folder/'sun.bin').write_bytes(header+body)
