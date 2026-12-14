"""Blender --background --factory-startup --python pipeline/bake_citizen_light.py

Bake short-range, cosine-weighted sky visibility at skin vertices. One byte per
vertex, no geometry or textures. The loader ignores entries for different meshes.
"""
from pathlib import Path
import json
import math
import struct
import zlib

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[1]
MODEL_DIR = ROOT / "external_assets/scans/citizens"
SAMPLES = 48


def read_mesh(path):
    with path.open("rb") as src:
        src.seek(12)
        length, kind = struct.unpack("<II", src.read(8))
        doc = json.loads(src.read(length))
        src.read(8)
        data = src.read()

    def array(index, width):
        acc = doc["accessors"][index]
        view = doc["bufferViews"][acc["bufferView"]]
        dtype = {5126: "<f4", 5125: "<u4", 5123: "<u2", 5121: "u1"}[acc["componentType"]]
        start = view.get("byteOffset", 0) + acc.get("byteOffset", 0)
        a = np.frombuffer(data, dtype=dtype, count=acc["count"] * width, offset=start)
        assert view.get("byteStride", width * a.itemsize) == width * a.itemsize
        return a.reshape(-1, width)

    for mesh in doc["meshes"]:
        for part in mesh["primitives"]:
            mat = doc["materials"][part["material"]]["name"]
            attr = part["attributes"]
            yield mat, array(attr["POSITION"], 3), array(attr["NORMAL"], 3), array(part["indices"], 1).reshape(-1, 3)


def bake(parts):
    points, faces = [], []
    for name, pos, _, ids in parts:
        # Ignore thin alpha cards and beard shell. Otherwise they black out the surface.
        if name in ("mat_brows", "mat_beard", "mat_eyes"):
            continue
        faces.extend((ids.astype(np.int32) + len(points)).tolist())
        points.extend(pos.tolist())
    bvh = BVHTree.FromPolygons(points, faces, all_triangles=True)
    _, pos, normals, triangles = next(p for p in parts if p[0] == "mat_skin")
    directions = []
    for i in range(SAMPLES):
        angle = i * 2.39996322973
        r = math.sqrt((i + 0.5) / SAMPLES)
        directions.append(Vector((r * math.cos(angle), r * math.sin(angle), math.sqrt(1 - r*r))))
    values = np.empty(len(pos))
    for i, (v, n) in enumerate(zip(pos, normals)):
        normal = Vector(n).normalized()
        origin = Vector(v) + normal * 0.0012
        orient = normal.to_track_quat("Z", "Y")
        blocked = 0
        for direction in directions:
            dist = bvh.ray_cast(origin, orient @ direction, 0.22)[3]
            if dist is not None:
                blocked += 1 / (1 + (dist / 0.085)**2)
        values[i] = 1.0 - blocked / SAMPLES
    # One edge-aware diffusion step keeps nostril, eyelid and finger creases.
    ids = triangles.reshape(-1)
    adj = np.repeat(values[triangles].mean(axis=1), 3)
    local = np.bincount(ids, adj, len(pos)) / np.maximum(np.bincount(ids, minlength=len(pos)), 1)
    values += 0.48 * np.clip(local - values, -0.1, 0.1)
    return zlib.crc32(pos.tobytes()), np.rint(values * 255).astype(np.uint8).tobytes()


if __name__ == "__main__":
    packed = bytearray()
    for path in sorted(MODEL_DIR.glob("hero_*.glb")):
        signature, visibility = bake(list(read_mesh(path)))
        print(path.name, len(visibility), flush=True)
        packed.extend(struct.pack("<II", signature, len(visibility)))
        packed.extend(visibility)
    if not packed:
        raise RuntimeError("No hero models found")
    (ROOT / "src/data/portrait_light.bin").write_bytes(packed)
