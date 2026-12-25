"""Paints the bark of the oriental plane and the white poplar as tiles that repeat.

Plane: thin plates come off in a jigsaw; the fresh bark beneath is cream, then
olive green, then grey, and the oldest scales are brown. The patches melt into
each other without outlines.
Poplar: pale grey with dark diamond pores in rows. Drawn from general knowledge
of the living trees; no photograph is used.

    python3.11 pipeline/plane_bark.py assets/bark

Not with Python 3.14 and an older numpy: age + 1 there changes age itself.
"""
import sys, numpy as np
from pathlib import Path
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, map_coordinates, distance_transform_edt
from scipy.spatial import cKDTree

N = 1024
rng = np.random.default_rng(406)
yy, xx = np.mgrid[0:N, 0:N] / N

def noise(fx, fy, octaves=4):
    out, amp, total = np.zeros((N, N)), 1., 0.
    for _ in range(octaves):
        g = rng.random((fy, fx))
        out += amp * map_coordinates(g, [yy * fy, xx * fx], order=3, mode='grid-wrap')
        total += amp; amp *= .5; fx *= 2; fy *= 2
    out /= total
    return (out - out.min()) / (out.max() - out.min())

def cells(count, tall, warp):
    """Periodic cells: index of the nearest seed, for a warped plane."""
    p = rng.random((count, 2))
    near = np.concatenate([p + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)])
    u = xx + warp * (noise(5, 5, 5) - .5); v = yy + warp * (noise(5, 5, 5) - .5)
    tree = cKDTree(near * [1, 1 / tall])
    _, k = tree.query(np.stack([u, v / tall], -1).reshape(-1, 2), workers=4)
    return (k % count).reshape(N, N)

def normal(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    n = np.stack([-dx, dy, np.ones_like(h)], -1)  # OpenGL: green points up the image
    return n / np.linalg.norm(n, axis=-1, keepdims=True)

def save(out, name, rgb, h, strength):
    Image.fromarray((np.clip(rgb, 0, 1) * 255).astype('uint8')).save(out / f'{name}-bark.jpg', quality=90)
    Image.fromarray(((normal(h, strength) * .5 + .5) * 255).astype('uint8')).save(out / f'{name}-bark-relief.jpg', quality=92)

def plane(out):
    # 0 fresh and cream .. 4 old brown scale. Broad drifts decide what has come off.
    broad = noise(3, 2, 3)
    age = np.zeros((N, N))
    for count, tall, warp, share in ((26, 1.7, .13, .62), (60, 1.5, .10, .55), (150, 1.3, .07, .45)):
        k = cells(count, tall, warp)
        pick = rng.random(count)[k] * .75 + broad * .5
        age = np.where(pick > 1 - share * .62, age + 1, age)
    k = cells(90, 1.4, .08)
    old = (rng.random(90)[k] * .6 + broad * .75 > 1.04)
    age = np.where(old, 4, age)
    # Plates have round outlines: smooth every kind and let the strongest win.
    share = np.stack([blur((age == q).astype(float), N * (.0085 if q < 4 else .017), mode='wrap') * (1 if q < 4 else 1.25) for q in range(5)], -1)
    age = np.argmax(share, -1).astype(float)
    # Fresh and older bark melt into each other over a finger's breadth, without an outline.
    share = share ** 2.4; share /= share.sum(-1, keepdims=True)
    tones = np.array([[.745, .705, .585], [.64, .615, .485], [.535, .53, .435], [.565, .54, .48], [.455, .405, .345]])
    level = age.astype(int)
    rgb = share @ tones
    fine, mid = noise(48, 30, 4)[..., None], noise(9, 6, 4)[..., None]
    rgb = rgb * (.90 + .20 * fine) * (.88 + .24 * mid)
    rgb = rgb * (1 + .05 * (noise(4, 5, 3)[..., None] - .5) * np.array([.8, 0, -.9]))
    # A plate is thinner than a coin: only its oldest edge is felt, and no line is drawn round it.
    h = .30 * blur(age.astype(float), N * .004, mode='wrap')
    # Fine pores, and cracks in the oldest scales only.
    pore = noise(150, 120, 2); rgb = rgb * (1 - .16 * (pore > .74))[..., None]
    crack = np.abs(noise(26, 14, 4) - .5) < .022
    rgb = np.where((crack & (level == 4))[..., None], rgb * .62, rgb)
    h = h * .9 + .25 * noise(20, 14, 5) + .5 * noise(4, 3, 2) - .5 * blur((crack & (level == 4)).astype(float), 1, mode='wrap')
    save(out, 'plane', rgb, h, 2.2)

def poplar(out):
    base = np.array([.69, .70, .63])
    rgb = base * (.84 + .30 * noise(5, 4, 5)[..., None]) * (.93 + .14 * noise(60, 18, 3)[..., None])
    rgb = rgb * (1 + .10 * (noise(3, 3, 3)[..., None] - .5) * np.array([-.6, .8, -.9]))
    mark = np.zeros((N, N))
    for _ in range(150):
        x, y = rng.random() , (rng.integers(0, 22) + .22 * rng.random()) / 22
        w, t = rng.uniform(.008, .021), rng.uniform(.006, .015)
        dx, dy = np.abs((xx - x + .5) % 1 - .5), np.abs((yy - y + .5) % 1 - .5)
        mark = np.maximum(mark, np.clip(1.25 - (dx / w + dy / t), 0, 1))
    mark = np.clip(mark * (.6 + .9 * noise(70, 70, 2)), 0, 1)
    rgb = rgb * (1 - .66 * mark[..., None])
    h = -1.6 * blur(mark, 1.2, mode='wrap') + .35 * noise(12, 9, 5)
    save(out, 'poplar', rgb, h, 2.4)

out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
plane(out); poplar(out)
