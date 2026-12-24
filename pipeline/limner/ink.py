"""From a posed model to a drawing: depth, surfaces and the lines a vase painter would put.

`shoot` looks at the model from one side and returns fields in pixels. `folds` finds the
valleys and ridges of the cloth as long even strokes; `contour` the outer line and every
edge where one form passes before another."""
import ctypes, subprocess
from pathlib import Path
import numpy as np
from scipy.ndimage import binary_dilation, gaussian_filter, label, map_coordinates

HERE = Path(__file__).resolve().parent
TMP = HERE.parent.parent.parent / 'tmp/limner'
_lib = None


def lib():
    global _lib
    if _lib is None:
        so = TMP / 'raster.dylib'
        if not so.exists():
            subprocess.check_call(['clang++', '-O3', '-shared', '-fPIC', '-o', str(so), str(HERE / 'raster.cpp')])
        _lib = ctypes.CDLL(str(so))
    return _lib


def tris(q):
    q = np.asarray(q)
    if q.shape[1] == 3:
        return q.astype(np.int32)
    t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    return t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 2] != t[:, 0]) & (t.min(1) >= 0)].astype(np.int32)


def turnabout(yaw, pitch=0):
    """World (z up, figure faces -y) to view: x right, y down, z away. yaw 90: looks to the right."""
    a, e = np.radians(yaw), np.radians(pitch)
    Rz = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])
    Rx = np.array([[1, 0, 0], [0, np.cos(e), -np.sin(e)], [0, np.sin(e), np.cos(e)]])
    V = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)
    return V @ Rx @ Rz


class Shot:
    """`parts`: list of (name, vertices, faces, rest) drawn with `px` pixels to the metre."""
    def __init__(s, parts, yaw, px, pitch=0, pad=.35, bounds=None):
        s.M, s.px = turnabout(yaw, pitch), px
        P = [np.asarray(p[1], float) @ s.M.T for p in parts]
        lo = np.min([p[:, :2].min(0) for p in P], 0) - pad; hi = np.max([p[:, :2].max(0) for p in P], 0) + pad
        if bounds is not None:
            lo, hi = np.array(bounds[0], float), np.array(bounds[1], float)
        s.lo = lo; s.w, s.h = [int(np.ceil(v * px)) for v in hi - lo]
        s.depth = np.full((s.h, s.w), 1e9, np.float32); s.part = np.full((s.h, s.w), -1, np.int16)
        s.rest = np.zeros((s.h, s.w, 3), np.float32); s.normal = np.zeros((s.h, s.w, 3), np.float32)
        s.names = [p[0] for p in parts]
        for k, (p, v) in enumerate(zip(parts, P)):
            f = tris(p[2])
            q = np.concatenate([(v[:, :2] - lo) * px, v[:, 2:]], 1).astype(np.float32)
            d = np.full((s.h, s.w), 1e9, np.float32); i = np.full((s.h, s.w), -1, np.int32); b = np.zeros((s.h, s.w, 2), np.float32)
            lib().raster(q.ctypes.data_as(ctypes.c_void_p), f.ctypes.data_as(ctypes.c_void_p), len(f), s.w, s.h, d.ctypes.data_as(ctypes.c_void_p), i.ctypes.data_as(ctypes.c_void_p), b.ctypes.data_as(ctypes.c_void_p))
            near = (i >= 0) & (d < s.depth)
            t = f[i[near]]; u = b[near]; u = np.concatenate([u, 1 - u.sum(1, keepdims=True)], 1)[..., None]
            n = np.zeros_like(v); fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
            for j in range(3):
                np.add.at(n, f[:, j], fn)
            nn = (n[t] * u).sum(1); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); nn[nn[:, 2] > 0] *= -1
            s.normal[near] = nn; s.depth[near] = d[near]; s.part[near] = k
            if p[3] is not None:
                s.rest[near] = (np.asarray(p[3])[t] * u).sum(1)

    def at(s, p):
        """A point of the world in pixels, and its depth."""
        q = np.asarray(p, float) @ s.M.T
        return np.array([(q[0] - s.lo[0]) * s.px, (q[1] - s.lo[1]) * s.px, q[2]])

    def isin(s, *names):
        return np.isin(s.part, [s.names.index(n) for n in names if n in s.names])


def smooth_in(z, m, sigma):
    """Blur that does not reach over the edge of the mask."""
    w = gaussian_filter(m.astype(np.float32), sigma)
    return np.where(m, gaussian_filter(np.where(m, z, 0).astype(np.float32), sigma) / np.maximum(w, 1e-4), 0)


def follow(strength, lo, hi, least):
    """Keep the weak parts of a line that hang on a strong one; drop short bits."""
    l, n = label(strength > lo, np.ones((3, 3)))
    if not n:
        return np.zeros(strength.shape, bool)
    top = np.bincount(l.ravel(), (strength > hi).ravel(), n + 1); size = np.bincount(l.ravel(), minlength=n + 1)
    keep = (top > 0) & (size >= least); keep[0] = False
    return keep[l]


def folds(s, m, width, lo, hi, least, split=.02):
    """Valleys (positive) and ridges (negative) of the surface under the mask, one pixel wide."""
    z = s.depth.astype(np.float32)
    zz = smooth_in(z, m, width)
    gy, gx = np.gradient(zz); gyy, gyx = np.gradient(gy); gxy, gxx = np.gradient(gx)
    # Greatest curvature and its direction; units: slope change per pixel.
    tr, det = (gxx + gyy) / 2, np.sqrt(((gxx - gyy) / 2) ** 2 + ((gxy + gyx) / 2) ** 2)
    out = []
    jump = np.zeros_like(m)
    for a in (0, 1):
        d = np.abs(np.diff(z, axis=a)) > split
        jump |= np.pad(d, [(0, 1), (0, 0)] if a == 0 else [(0, 0), (0, 1)])
    inner = m & ~binary_dilation(jump | ~m, iterations=max(1, int(width * 1.1)))
    for sign in (1, -1):
        # A valley as seen: the surface lies further away along the line than beside it.
        k = -(tr - det) if sign > 0 else tr + det
        ang = .5 * np.arctan2((gxy + gyx), (gxx - gyy)) + (np.pi / 2 if sign > 0 else 0)
        nx, ny = np.cos(ang), np.sin(ang)
        Y, X = np.mgrid[0:s.h, 0:s.w]
        a = map_coordinates(k, [Y + ny, X + nx], order=1); b = map_coordinates(k, [Y - ny, X - nx], order=1)
        # Slope foreshortens curvature; weigh it back a little.
        slope = np.hypot(gx, gy) * s.px
        q = np.where((k >= a) & (k > b) & inner, k * s.px / (1 + slope * slope) ** .75, 0)
        out.append(follow(q, lo, hi, least))
    return out


def contour(s, split=.03):
    """Edges between parts, against the empty ground, and where one form lies before another."""
    e = np.zeros((s.h, s.w), bool)
    p = s.part
    z = np.where(p < 0, 50., s.depth)
    for a in (0, 1):
        A, B = (p[1:], p[:-1]) if a == 0 else (p[:, 1:], p[:, :-1]); Z = np.diff(z, axis=a)
        d = (A != B) | (np.abs(Z) > split)
        # The line belongs to the nearer form.
        hi = d & (Z > 0); lo = d & (Z <= 0)
        if a == 0:
            e[:-1] |= hi; e[1:] |= lo
        else:
            e[:, :-1] |= hi; e[:, 1:] |= lo
    return e
