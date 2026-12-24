"""What is in front at each point of the picture: which thing, which triangle, how deep."""
import numpy as np
from fast import raster  # points in pixels, x right, y down, z towards the viewer


def take(values, T, tri, U):
    """A quantity given at points, spread over the picture."""
    t = T[np.maximum(tri, 0)]; u, v = U[..., :1], U[..., 1:]; q = values if values.ndim > 1 else values[:, None]
    r = q[t[..., 0]] * (1 - u - v) + q[t[..., 1]] * u + q[t[..., 2]] * v
    return r if values.ndim > 1 else r[..., 0]
