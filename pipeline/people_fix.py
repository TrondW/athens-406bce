"""Shape fixes shared by build_people.py and greek_kit.py."""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

CENTRE = np.array([0, .0, 1.690])
# Hairline height above the eyes by angle from the face. src/living/greek-dress.js has the same numbers.
LINE = ((0, .078), (.5, .076), (.8, .058), (1.05, .0), (1.25, .0), (1.4, .034), (1.75, .02), (2.1, -.045), (3.2, -.07))


def head_triangles(me):
    head = [i for i, m in enumerate(me.materials) if m.name.split('.')[0].split('_')[-1] == 'head']
    return [p.vertices[:] for p in me.polygons if p.material_index in head]


def above_line(v, eye=1.686, mid=-.005):
    return v[:, 2] - eye - np.interp(np.arctan2(abs(v[:, 0]), -(v[:, 1] - mid)), *zip(*LINE))


def dark_points(me, image):
    """Points of a mesh whose texture is much darker than its skin: hair and brows."""
    w, h = image.size
    px = np.array(image.pixels[:]).reshape(h, w, -1)[..., :3] @ [.3, .6, .1]
    uv, out = me.uv_layers[0].data, np.zeros(len(me.vertices), bool)
    for l in me.loops:
        x, y = uv[l.index].uv
        out[l.vertex_index] |= px[int(y % 1 * h) % h, int(x % 1 * w) % w] < .22
    return out


def fit_face(v, faces, skull, skull_faces, dark):
    """Sports_Male_03 has a modern hairstyle modelled into the head, so only the face is used, on another body's
    skull and ears. Returns the points, drawn to that skull near the join, and the vertices of hair folds to delete."""
    v = v.copy()
    tree = BVHTree.FromPolygons([Vector(p) for p in skull], skull_faces)
    head = np.unique(np.concatenate([list(f) for f in faces]))
    line, folds = above_line(v), set()
    for i in head:
        if v[i, 2] < 1.60 or v[i, 1] > .03:
            continue
        d = v[i] - CENTRE
        r = np.linalg.norm(d)
        hit = tree.ray_cast(Vector(CENTRE + d / r * .5), Vector(-d / r))
        if line[i] > -.045 and hit[0] is not None and r > .5 - hit[3] + (.001 if dark[i] and v[i, 2] > 1.674 else .006):
            folds.add(int(i))
        q, n, _, far = tree.find_nearest(Vector(v[i]))
        if abs(v[i, 0]) > .05 and far > .008 and (Vector(v[i]) - q).dot(n) > 0:
            folds.add(int(i))
    # Scraps cut off from the face by that are hair too.
    group = {int(i): int(i) for i in head}

    def top(i):
        while group[i] != i:
            i = group[i]
        return i
    left = [f for f in faces if not folds & set(f)]
    for f in left:
        for i in f[1:]:
            group[top(i)] = top(f[0])
    size = {}
    for f in left:
        size[top(f[0])] = size.get(top(f[0]), 0) + 1
    # Seams split the mesh, so only small pieces at the hairline count.
    folds |= {int(i) for f in left if size[top(f[0])] < 12 for i in f if line[i] > -.06}
    for i in head:
        inside = min(.012 - line[i], -v[i, 1] - .030)
        # At the temples the skull runs 30 mm under the face, to back the gaps left by the folds.
        start = .032 * np.clip(min((abs(v[i, 0]) - .045) / .01, (1.725 - v[i, 2]) / .01), 0, 1)
        if int(i) in folds or not -.03 < inside < start + .02 or v[i, 2] < 1.55:
            continue
        q, n, _, far = tree.find_nearest(Vector(v[i]))
        if far < .02:
            t = np.clip((inside - start) / .02, 0, 1)
            v[i] += (np.array(q) + np.array(n) * .0008 - v[i]) * (1 - t * t * (3 - 2 * t))
    return v, folds
