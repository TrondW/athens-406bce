"""Strands for the hair and beard cards of greek_hair.py, drawn as twisted wisps.

Run: python3.11 pipeline/hair_atlas.py
Red   light on the strand: every wisp and every hair in it has its own.
Green sideways slope, .5 is straight up the card.
Blue  how far out in the bundle: 0 is deep between the wisps.
Alpha cover.
Hair hangs together in wisps of ten or twenty strands, and wisps in locks two
or three millimetres across. From a few paces the eye sees only these, so the
picture is built from them; single hairs are the finest step. Eight columns, as greek_hair.py lays
them out: three full, thin edge hair, two curly for beards, thin beard, stray.
Output: generated/people/locks.png
"""
import os
import numpy as np
import true_sums  # noqa: F401
from PIL import Image
from scipy.ndimage import gaussian_filter1d
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COLS, W, H = 8, 128, 1024
rng = np.random.default_rng(406)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
v = (np.arange(H) + .5) / H
u = (np.arange(W) + .5)[None] / W


def wander(size, cycles):
    """A slow drift along the card, about -size to size."""
    k = rng.uniform(.5, 1, 3) * cycles
    return size * sum(np.sin(6.283 * (k[i] * v + rng.uniform())) / (1 + i) for i in range(3)) / 1.6


def column(kind):
    light, slope, depth, cover = np.zeros((H, W)), np.full((H, W), .5), np.zeros((H, W)), np.zeros((H, W))
    curly, thin, stray = kind in ('curly', 'sparse'), kind in ('thin', 'sparse'), kind == 'stray'
    wisps = 2 if stray else 5 if thin else 16
    locks = 2 if stray else 5 if thin else 4
    # Each lock has its place, its length, its share of light and its own way to lean.
    middle = (np.arange(locks) + .5 + rng.uniform(-.18, .18, locks)) / locks * .86 + .07
    reach = rng.uniform(.70, 1., locks) if not thin else rng.uniform(.5, .95, locks)
    lamp = rng.permutation(np.linspace(.50, 1.06, locks))
    lean = [wander(.030, 1.2) + rng.uniform(-.10, .10) * v ** 1.6 for _ in range(locks)]
    phases, winds = rng.uniform(size=locks), rng.uniform(2.6, 4.4, locks)
    order = rng.permutation(wisps)
    for n in range(wisps):
        z = (n + 1) / wisps  # later wisps lie on top
        q = order[n] % locks
        at = middle[q] + rng.uniform(-.45, .45) * .86 / locks
        end = reach[q] * rng.uniform(.80, 1.)
        # Wisps close in on their lock towards the tip, and locks a little on the card.
        path = at + (middle[q] - at) * .86 * smooth(.12, .80, v) + (.5 - middle[q]) * .22 * smooth(.3, 1.1, v) + lean[q] + wander(.008, 2.2)
        turns, phase = winds[q], phases[q] + rng.uniform(-.06, .06)
        if curly:  # wound like a spring: it swings and thickens in turn
            path = path + rng.uniform(.045, .080) * (.5 + .7 * v) * np.sin(6.283 * (turns * v + phase))
        tone, girth = lamp[q] * rng.uniform(.66, 1.12), (rng.uniform(.026, .050) if not thin else rng.uniform(.018, .034)) * (1.15 if curly else 1)
        hairs = 1 if stray else int(rng.integers(3, 6)) if thin else int(rng.integers(11, 18))
        twist, spin = rng.uniform(-1.3, 1.3), rng.uniform()
        lines = []
        for i in range(hairs):
            r, a = np.sqrt(rng.uniform()), rng.uniform()
            ang = 6.283 * (a + spin + twist * v)
            lines.append((r * np.cos(ang), r * np.sin(ang), rng.uniform(end - .30, end), rng.uniform(0, .05)))
        for off, near, stop, start in sorted(lines, key=lambda l: l[1].mean()):
            taper = girth * (1 - .55 * smooth(.35, 1., v / end))
            x = path + off * taper + wander(.0030, 5) + (.006 * np.sin(6.283 * (v * rng.uniform(5, 9) + rng.uniform())) if curly else 0)
            wide = rng.uniform(.0062, .0098) * (1 - .55 * smooth(stop - .35, stop, v)) * (1.15 if thin or stray else 1)
            c = np.clip(1.6 * np.exp(-((u - x[:, None]) / wide[:, None]) ** 2), 0, 1) * ((1 - smooth(stop - .07, stop, v)) * smooth(start, start + .035, v))[:, None]
            # A wisp is round: hairs on its flank turn away from the light.
            own = tone * rng.uniform(.80, 1.20) * (.62 + .38 * np.clip(.5 + .5 * near, 0, 1)) * (.80 + .20 * np.clip(1 - np.abs(off), 0, 1))
            if curly:
                own = own * (.80 + .28 * np.cos(6.283 * (turns * v + phase)))
            dx = np.gradient(gaussian_filter1d(x, 5), v)
            on = c > .22
            light = np.where(on, (own[:, None] * (.72 + .28 * c)), light)
            slope = np.where(on, np.clip(.5 + dx * .5, 0, 1)[:, None], slope)
            depth = np.where(on, (.25 + .75 * z) * (.70 + .30 * np.clip(.5 + .5 * near, 0, 1))[:, None], depth)
            cover = np.maximum(cover, c)
    # Between the hairs the picture keeps the colours of its neighbours, or smaller copies would grey out.
    known = (cover > .22).astype(float)
    out = []
    for a in (light, slope, depth * .55):
        w, s = known.copy(), a * known
        fill, have = np.where(known > 0, a, 0), known > 0
        for reach in (1.2, 3, 8, 24):
            ws, ss = gaussian_filter1d(known, reach, axis=1, mode='nearest'), gaussian_filter1d(s, reach, axis=1, mode='nearest')
            ok = ~have & (ws > .02)
            fill[ok] = ss[ok] / ws[ok]
            have |= ok
        fill[~have] = np.average(a, weights=known)
        out.append(fill)
    out[2] = np.where(known > 0, depth, out[2])
    return np.stack([*out, cover], -1)


KINDS = ['full', 'full', 'full', 'thin', 'curly', 'curly', 'sparse', 'stray']
img = np.concatenate([column(k) for k in KINDS], 1)
print('cover by column', [round(float(img[100:600, k * W:(k + 1) * W, 3].mean()), 2) for k in range(COLS)], 'light', round(float(np.average(img[..., 0], weights=img[..., 3])), 3), 'depth', round(float(np.average(img[..., 2], weights=img[..., 3])), 3))
os.makedirs(ROOT + '/generated/people', exist_ok=True)
# Blender's pictures start at the bottom, so roots (v = 0) are the last row.
Image.fromarray(np.uint8(np.clip(img, 0, 1) * 255 + .5)[::-1], 'RGBA').save(ROOT + '/generated/people/locks.png', optimize=True)
print(os.path.getsize(ROOT + '/generated/people/locks.png') // 1024, 'KB')
