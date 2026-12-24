"""Compiles fast.c once and offers its loops to numpy."""
import ctypes, hashlib, os, subprocess
import numpy as np
from body import CACHE

_src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fast.c')
_lib = CACHE + 'fast-' + hashlib.md5(open(_src, 'rb').read()).hexdigest()[:10] + '.dylib'
if not os.path.exists(_lib):
    os.makedirs(CACHE, exist_ok=True); tmp = _lib + f'.{os.getpid()}'
    subprocess.run(['cc', '-O3', '-fno-math-errno', '-fno-trapping-math', '-shared', '-fPIC', '-o', tmp, _src, '-lm'], check=True); os.replace(tmp, _lib)
_c = ctypes.CDLL(_lib); _p = lambda a: a.ctypes.data_as(ctypes.c_void_p); _d = lambda a: np.ascontiguousarray(a, np.float64)


def relax(P, w, closed, rest, stiff, iters):
    """Changes P in place."""
    r = [_d(rest[k]) for k in ('v', 'h', 'd', 'e', 'vv', 'hh')]; w = _d(w)
    _c.relax(_p(P), _p(w), P.shape[0], P.shape[1], int(closed), *[_p(a) for a in r], ctypes.c_double(stiff), int(iters))


def raster(P, T, w, h):
    P, T = _d(P), np.ascontiguousarray(T, np.int64); tri = np.full((h, w), -1, np.int64); U = np.zeros((h, w, 2)); Z = np.full((h, w), -np.inf)
    _c.raster(_p(P), _p(T), ctypes.c_long(len(T)), int(w), int(h), _p(tri), _p(U), _p(Z)); return tri, U, Z
