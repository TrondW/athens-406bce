"""The fine relief of living skin, as one small picture that repeats every 48 mm.

Run: python3.11 pipeline/skin_relief.py
Red   height of a cheek or forehead: pores and the soft unevenness between them.
Green height of the skin of hands, arms and legs: the net of fine furrows.
Blue  how oily: a slow drift with a small brighter ring round each pore.
Alpha blotches: freckles and small spots of colour, dark is a spot.
Heights: 0 to 1 stands for 0.20 mm. Sizes after published measurements of
skin micro-relief (pores 0.1-0.4 mm wide, furrows 0.4-1.2 mm apart); the
pattern itself is drawn by chance. Output: generated/people/skin-relief.png
"""
import os
import numpy as np
import true_sums  # noqa: F401
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N, SPAN = 512, 48.0  # pixels, millimetres
rng = np.random.default_rng(406)
mm = SPAN / N
y, x = np.meshgrid((np.arange(N) + .5) * mm, (np.arange(N) + .5) * mm, indexing='ij')
P = np.stack([x.ravel(), y.ravel()], 1)


def scatter(step, jitter=.42):
    """Points about `step` millimetres apart that join over the edges."""
    n = round(SPAN / step); s = SPAN / n
    g = np.stack(np.meshgrid(np.arange(n), np.arange(n)), -1).reshape(-1, 2).astype(float)
    g[:, 0] += .5 * (g[:, 1] % 2)
    return ((g + .5 + rng.uniform(-jitter, jitter, g.shape)) * s) % SPAN


def noise(size):
    """Smooth noise about `size` millimetres across, from -1 to 1, that repeats."""
    a = gaussian_filter(rng.standard_normal((N, N)), size / mm * .42, mode='wrap')
    return a / (np.abs(a).max() + 1e-9)


def pits(points, r0, r1, power=2.0):
    """Round pits of chance width; 1 in the middle, 0 outside."""
    d, i = cKDTree(points, boxsize=SPAN).query(P, k=3)
    r = rng.uniform(r0, r1, len(points))[i]
    deep = rng.uniform(.45, 1, len(points))[i]
    return (deep * np.clip(1 - (d / r) ** power, 0, 1) ** 1.5).max(1).reshape(N, N)


def net(points, width):
    """Furrows between cells: 1 on the line, 0 inside a cell."""
    d, _ = cKDTree(points, boxsize=SPAN).query(P, k=2)
    return np.exp(-((d[:, 1] - d[:, 0]) / width) ** 2).reshape(N, N)


# A cheek: rises of 2-5 mm, pores of two sizes, faint lines between them.
swell = .55 * noise(5.0) + .45 * noise(2.2)
big, small = scatter(2.05), scatter(.98)
pores = np.maximum(pits(big, .26, .46), .55 * pits(small, .16, .30))
face = .62 + .20 * swell + .10 * noise(1.0) - .34 * pores - .07 * net(small, .10)
# An arm: cells of two sizes, stretched one way, with hair pits here and there.

cells = scatter(1.15, .46)
fine = scatter(.62, .46)
limb = .60 + .16 * swell + .12 * noise(1.4) - .30 * net(cells, .16) - .15 * net(fine, .11) - .25 * pits(scatter(4.3, .5), .20, .34)
oil = np.clip(.5 + .30 * noise(7.) + .16 * noise(2.6) + .16 * gaussian_filter(pores, 3, mode='wrap') + .08 * noise(.8), 0, 1)
# Freckles: soft-edged, 1-3 mm, crowded in some places and rare in others.
crowd = noise(16.)
spots = np.zeros((N, N))
for step, r0, r1, k in ((2.6, .35, .85, .9), (4.8, .6, 1.35, 1.0)):
    pts = scatter(step, .5); keep = rng.uniform(size=len(pts)) < .62
    spots = np.maximum(spots, k * pits(pts[keep], r0, r1, 1.6) * np.clip(.65 + .9 * crowd, .1, 1))
spots = gaussian_filter(spots, 1.1, mode='wrap')
out = np.stack([face, limb, oil, 1 - .75 * spots / spots.max()], -1)
print('ranges', [(round(float(out[..., k].min()), 3), round(float(out[..., k].max()), 3), round(float(out[..., k].std()), 3)) for k in range(4)])
os.makedirs(ROOT + '/generated/people', exist_ok=True)
Image.fromarray(np.uint8(np.clip(out, 0, 1) * 255 + .5), 'RGBA').save(ROOT + '/generated/people/skin-relief.png', optimize=True)
print(os.path.getsize(ROOT + '/generated/people/skin-relief.png') // 1024, 'KB')
