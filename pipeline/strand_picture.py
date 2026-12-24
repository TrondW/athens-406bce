"""The picture of combed hair that every ribbon of build_hair.py carries.

Run: python3.11 pipeline/strand_picture.py
Red   light on the hair: each has its own, neighbours in a wisp are alike.
Green sideways slope, .5 is straight along the ribbon.
Blue  how far out in the bundle: 0 is deep between the wisps.
Alpha cover.
Eight ribbons side by side, each 12 mm wide and 96 mm long at true scale: a hair is a tenth of a
millimetre, one texel. Three are full, two open into wisps, one is a single wisp, one a few stray
hairs, one is full and waved for curls and beards. From a pace away the eye sees soft streaks a
millimetre or two wide, so the wisps are many and close in tone; the older picture had few of them,
far apart in tone, and read as wet paint. Roots at v = 0, tips at 1.
Output: generated/people/strands.png
"""
import os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COLS, W, H, MM = 8, 128, 1024, 128 / 12.
rng = np.random.default_rng(4061)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
y = np.arange(H) + .5; x = np.arange(W) + .5; v = y / H


def wander(size, waves):
    """A slow drift along the hair, about -size to size texels."""
    return size * sum(np.sin(6.283 * (waves * rng.uniform(.5, 1.) * (i + 1) * v + rng.uniform())) / (1 + i) for i in range(3)) / 1.5


def ribbon(kind):
    light, slope, deep, cover = np.full((H, W), .5), np.full((H, W), .5), np.zeros((H, W)), np.zeros((H, W))
    hairs, wisps, broad, wave, ragged = dict(full=(196, 17, .94, 0, .44), open=(108, 11, .92, 0, .46), wisp=(36, 5, .40, 0, .30), stray=(6, 6, .80, 0, .45), curly=(176, 14, .92, 1, .38))[kind]
    # Wisps lie side by side, a little over one another, and close towards the tip.
    seat = (np.arange(wisps) + .5 + rng.uniform(-.35, .35, wisps)) / wisps; seat = (.5 + (seat - .5) * broad) * W; girth = broad * W / wisps * (.62 if kind in ('full', 'curly') else .46 if kind == 'open' else .55)
    tone = np.clip(rng.normal(.56, .095, wisps), .36, .80); height = rng.permutation(np.linspace(.45, 1, wisps)); reach = 1 - ragged * rng.uniform(0, 1, wisps) ** 1.6 * .8; drift = [wander(2.2, 1.3) for _ in range(wisps)]; phase, turns = rng.uniform(size=wisps) * .22, rng.uniform(5.2, 6.4, wisps)
    jobs = []
    for h in range(hairs):
        q = h % wisps; off = rng.normal(0, .5); jobs.append((height[q] * .6 + .4 * rng.uniform(), q, off))
    for z, q, off in sorted(jobs):
        end = reach[q] * rng.uniform(1 - ragged, 1.); close = 1 - .45 * smooth(.45, 1., v / max(end, .1))
        path = seat[q] + off * girth * close + drift[q] + wander(.9, 2.5) + (W / 2 - seat[q]) * (.10 if kind != 'stray' else 0) * smooth(.4, 1.1, v)
        if wave: path = path + 5.2 * np.sin(6.283 * (turns[q] * v + phase[q])) * (.6 + .5 * v)
        wide = rng.uniform(.62, 1.02) * (1.25 if kind == 'stray' else 1) * (1 - .6 * smooth(end - .16, end, v))
        c = np.clip(1.5 * np.exp(-((x[None] - path[:, None]) / wide[:, None]) ** 2), 0, 1) * (1 - smooth(end - .02, end, v))[:, None]
        # Along its length a hair turns its flank to the light and away again.
        own = tone[q] * rng.uniform(.80, 1.20) * (1 + .07 * np.sin(6.283 * (rng.uniform(1.5, 4) * v + rng.uniform())))
        if wave: own = own * (.90 + .14 * np.cos(6.283 * (turns[q] * v + phase[q])))
        on = c > .30; light = np.where(on, own[:, None] * (.86 + .14 * c), light); dx = np.gradient(gaussian_filter1d(path, 6)); slope = np.where(on, np.clip(.5 + dx * .9, 0, 1)[:, None], slope); deep = np.where(on, .38 + .62 * z, deep); cover = np.maximum(cover, c)
    # Between the hairs of a full ribbon one sees more hair, darker; at its edges nothing.
    if kind in ('full', 'curly'):
        body = gaussian_filter1d(gaussian_filter1d((cover > .3).astype(float), 3, axis=1), 6, axis=0); cover = np.maximum(cover, .92 * smooth(.55, .85, body))
    known = (cover > .30).astype(float); out = []
    for a in (light, slope, deep):
        fill, have = np.where(known > 0, a, 0), known > 0
        for r in (1., 2.5, 6, 18):
            ws, ss = gaussian_filter1d(known, r, axis=1, mode='nearest'), gaussian_filter1d(a * known, r, axis=1, mode='nearest'); ok = ~have & (ws > .02); fill[ok] = ss[ok] / ws[ok] * (.94 if a is not slope else 1); have |= ok
        fill[~have] = np.average(a, weights=known + 1e-9); out.append(fill)
    fringe = np.clip(np.minimum(x, W - x) / 15, 0, 1); few = rng.uniform(size=W); few = gaussian_filter1d(few, .8); few = (few - few.min()) / np.ptp(few); edge = np.where(few < .12 + 1.1 * fringe, 1, .12) * smooth(0, 3, x) * smooth(0, 3, W - x); return np.stack([*out, cover * edge[None]], -1)


KINDS = ['full', 'full', 'full', 'open', 'open', 'wisp', 'stray', 'curly']
img = np.concatenate([ribbon(k) for k in KINDS], 1)
print('cover', [round(float(img[100:600, k * W:(k + 1) * W, 3].mean()), 2) for k in range(COLS)], 'light', round(float(np.average(img[..., 0], weights=img[..., 3])), 3), 'depth', round(float(np.average(img[..., 2], weights=img[..., 3])), 3))
Image.fromarray(np.uint8(np.clip(img, 0, 1) * 255 + .5)[::-1], 'RGBA').save(ROOT + '/generated/people/strands.png', optimize=True)
print(os.path.getsize(ROOT + '/generated/people/strands.png') // 1024, 'KB')
