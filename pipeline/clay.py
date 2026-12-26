"""Grey clay pictures of a mesh, without a graphics card: for judging shape.

A small rasteriser in C (compiled on first use into the temp folder), light with
cast shadows, and shade from 48 directions of sky. Views are cameras with a long lens."""
import ctypes, hashlib, os, subprocess, tempfile
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
def _lib():
    src = HERE + '/clay.c'; h = hashlib.md5(open(src, 'rb').read()).hexdigest()[:10]; so = f'{tempfile.gettempdir()}/clay-{h}.dylib'
    if not os.path.exists(so): subprocess.check_call(['cc', '-O3', '-ffast-math', '-shared', '-fPIC', '-o', so + str(os.getpid()), src]); os.replace(so + str(os.getpid()), so)
    return ctypes.CDLL(so)
_L = None
def raster(scr, tris, W, H):
    """scr: x right, y down in pixels, z = distance. Gives distance, triangle (-1 none) and two weights."""
    global _L
    if _L is None: _L = _lib()
    p = np.ascontiguousarray(scr, 'f4'); t = np.ascontiguousarray(tris, 'i4'); z = np.empty((H, W), 'f4'); i = np.empty((H, W), 'i4'); b = np.zeros((H, W, 2), 'f4')
    P = lambda a, c: a.ctypes.data_as(ctypes.POINTER(c))
    _L.raster(P(p, ctypes.c_float), P(t, ctypes.c_int), len(t), W, H, P(z, ctypes.c_float), P(i, ctypes.c_int), P(b, ctypes.c_float))
    return z, i, b

def turn(yaw, pitch=0., roll=0.):
    """World to camera: x right, y down, z away. yaw 0 looks at the face, + shows his left side."""
    y, p, r = yaw, pitch, roll
    Ry = np.array([[np.cos(y), 0, -np.sin(y)], [0, 1, 0], [np.sin(y), 0, np.cos(y)]])
    Rx = np.array([[1, 0, 0], [0, np.cos(p), -np.sin(p)], [0, np.sin(p), np.cos(p)]])
    Rz = np.array([[np.cos(r), -np.sin(r), 0], [np.sin(r), np.cos(r), 0], [0, 0, 1]])
    return np.diag([1., -1., -1.]) @ Rz @ Rx @ Ry

class Camera:
    """A point X is seen at c + f*(R X + t)xy / depth; f in pixels at the distance `far`."""
    def __init__(s, R, scale, centre, size, far=2.6, at=(0, 0, 0)): s.R, s.scale, s.centre, s.size, s.far, s.at = np.asarray(R, float), scale, np.asarray(centre, float), size, far, np.asarray(at, float)
    def see(s, X):
        q = (X - s.at) @ s.R.T; d = q[:, 2] + s.far; k = s.scale * s.far / d
        return np.c_[s.centre[0] + q[:, 0] * k, s.centre[1] + q[:, 1] * k, d]
    def eye(s): return s.at - s.R[2] * s.far

def normals(v, t, merge=None):
    f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); ids = t if merge is None else merge[t]; n = np.zeros((len(v) if merge is None else merge.max() + 1, 3))
    for k in range(3):
        for c in range(3): n[:, c] += np.bincount(ids[:, k], f[:, c], len(n))
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); return n if merge is None else n[merge]

_SKY = {}
def sky(v, n, t, k=48, size=420, bias=.0012):
    """How open every point is to the sky dome (1 free)."""
    i = np.arange(k) + .5; ph = np.pi * (1 + 5 ** .5) * i; y = 1 - 1.35 * i / k; r = np.sqrt(np.maximum(1 - y * y, 0)); D = np.c_[np.cos(ph) * r, y, np.sin(ph) * r]
    mid = (v.max(0) + v.min(0)) / 2; rad = np.linalg.norm(v - mid, axis=1).max(); a, w = np.zeros(len(v)), np.zeros(len(v)) + 1e-9
    for d in D:
        lit = _lit(v, n, t, d, mid, rad, size, bias); c = np.clip(n @ d, 0, 1); a += lit * c; w += c
    return a / w
def _lit(v, n, t, d, mid, rad, size, bias):
    up = np.array([0, 1., 0]) if abs(d[1]) < .9 else np.array([1., 0, 0]); x = np.cross(up, d); x /= np.linalg.norm(x); y = np.cross(d, x)
    q = (v + n * bias - mid); s = size / 2 / rad * .98; scr = np.c_[q @ x * s + size / 2, q @ y * s + size / 2, -(q @ d)]
    z, _, _ = raster(np.c_[(v - mid) @ x * s + size / 2, (v - mid) @ y * s + size / 2, -((v - mid) @ d)], t, size, size)
    ix = np.clip(scr[:, 0].astype(int), 0, size - 1); iy = np.clip(scr[:, 1].astype(int), 0, size - 1); return (scr[:, 2] < z[iy, ix] + bias * .6).astype(float)

def shade(cam, v, t, n, light=(-.5, .55, .75), key=.62, fill=.30, tone=(.52, .50, .48), open_=None, over=2, back=1., rim=0., colour=None, soft=6):
    """Clay picture. light: direction towards the sun in the camera's own frame (x right, y up, z to the viewer)."""
    W, H = cam.size; o = over; c2 = Camera(cam.R, cam.scale * o, cam.centre * o, (W * o, H * o), cam.far, cam.at); scr = c2.see(v); z, i, b = raster(scr, t, W * o, H * o)
    m = i >= 0; k = t[i[m]]; w = np.c_[1 - b[m].sum(1), b[m]]; mix = lambda a: np.einsum('ij,ij...->i...', w, a[k])
    N = mix(n); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; X = mix(v); L = np.asarray(light, float); L = L / np.linalg.norm(L); Lw = cam.R.T @ (L * [1, -1, -1]); view = cam.eye() - X; view /= np.linalg.norm(view, axis=1, keepdims=True)
    side = np.einsum('ij,ij->i', N, view); N = np.where((side < 0)[:, None] & (side < -.15)[:, None], -N, N)
    mid = (v.max(0) + v.min(0)) / 2; rad = np.linalg.norm(v - mid, axis=1).max(); s = np.zeros(len(X)); rng = np.random.RandomState(1)
    for _ in range(soft):  # a sun with some width
        d = Lw + rng.normal(0, .045, 3); d /= np.linalg.norm(d); s += _hit(X, N, v, t, d, mid, rad, 2400) / soft
    diff = np.clip(N @ Lw, 0, 1) * s; O = np.ones(len(X)) if open_ is None else mix(open_); up = .5 + .5 * N[:, 1]; h = Lw + view; h /= np.linalg.norm(h, axis=1, keepdims=True); spec = np.clip(np.einsum('ij,ij->i', N, h), 0, 1) ** 28 * .10 * s
    base = np.asarray(tone)[None] if colour is None else mix(colour)
    col = base * (key * 1.5 * diff[:, None] * [1.02, 1., .97] + fill * (O ** 1.25 * (.55 + .45 * up))[:, None] * [.97, 1., 1.04]) + spec[:, None]
    img = np.full((H * o, W * o, 3), back); img[m] = col; img = img.reshape(H, o, W, o, 3).mean((1, 3)); return (np.clip(img, 0, 1) ** (1 / 2.2) * 255).astype('u1')
def _hit(X, N, v, t, d, mid, rad, size):
    up = np.array([0, 1., 0]) if abs(d[1]) < .9 else np.array([1., 0, 0]); x = np.cross(up, d); x /= np.linalg.norm(x); y = np.cross(d, x); s = size / 2 / rad * .98
    f = lambda p: np.c_[(p - mid) @ x * s + size / 2, (p - mid) @ y * s + size / 2, -((p - mid) @ d)]
    z, _, _ = raster(f(v), t, size, size); q = f(X + N * .0008); a = np.clip(q[:, 0].astype(int), 0, size - 1); b = np.clip(q[:, 1].astype(int), 0, size - 1); return q[:, 2] < z[b, a] + .0006
