#!/usr/bin/env python3.11
"""Bake the running mouldings of the Acropolis temples into one atlas.

python3.11 pipeline/ornament_bands.py -> src/data/finishes/ornament-{colour,normal,arm}.webp
With --relief also ornament-relief.bin, the heights of one repeat of every row.
(numpy 2.2 under Python 3.14 reuses arrays that are still in use: the drawing breaks up.)

Every band is drawn as a height field in its own proportions, so the relief,
the shading in the hollows and the paint come from one drawing. The drawings
are ours. Motifs follow the Erechtheion (Paton et al. 1927, pls. 36-39: lotus
and palmette, egg and dart, bead and reel, Lesbian leaf, plait with glass
beads) and the painted Doric leaf, key and lotus-palmette of the Parthenon
(Penrose 1888, pls. 1, 23). The paint scheme itself is conjectural.
"""
import sys
import numpy as np
import true_sums  # noqa: F401  stops where sums come out wrong
from pathlib import Path
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom

N = 2048
TALL = 2560
SS = 2
GAP = 12
# name, height px, repeats across the sheet. Keep in step with src/arch/ornament-bands.js
ROWS = [('anthemion', 512, 3), ('sima', 288, 6), ('egg', 256, 12), ('star', 256, 8),
        ('kyma', 160, 16), ('guilloche', 160, 8), ('leaf', 112, 32), ('key', 112, 16), ('bead', 80, 16),
        # The egg and dart inside a coffer stood on blue (Penrose 1888, p. 56, on the Propylaia).
        ('eggblue', 256, 12),
        # Lids for coffers, a star and a flower in turn with a fine green line round
        # each (the same page), then flat colours for the parts between the mouldings.
        ('heaven', 128, 8), ('plain', 96, 1)]
MARBLE = np.array([226, 214, 190]) / 255
BLUE = np.array([33, 78, 138]) / 255
RED = np.array([152, 42, 30]) / 255
GREEN = np.array([62, 104, 70]) / 255
GOLD = np.array([222, 168, 74]) / 255
DARK = np.array([30, 24, 30]) / 255
AMBER = np.array([214, 150, 34]) / 255


class Tile:
    def __init__(self, px, repeats):
        self.h, self.w = px * SS, N * SS // repeats
        self.W = self.w / self.h  # width of one repeat when the band is one unit high
        y, x = np.mgrid[0:self.h, 0:self.w]
        self.x = (x + .5) / self.h
        self.y = 1 - (y + .5) / self.h
        self.z = np.zeros((self.h, self.w))
        self.c = np.broadcast_to(MARBLE, (self.h, self.w, 3)).copy()
        self.gold = np.zeros((self.h, self.w))
        self.glass = np.zeros((self.h, self.w))

    def wrap(self, cx):
        return (self.x - cx + self.W / 2) % self.W - self.W / 2

    def paint(self, mask, colour, gold=False, glass=False):
        m = np.clip(mask, 0, 1)
        self.c = self.c * (1 - m[..., None]) + np.asarray(colour) * m[..., None]
        self.gold = self.gold * (1 - m) + m * gold
        self.glass = self.glass * (1 - m) + m * glass

    def soft(self, d):  # signed distance (positive inside) to coverage
        return np.clip(d * self.h + .5, 0, 1)

    def stroke(self, pts, radii, cx=0., n=26):
        """Tapered curved stroke. Returns signed distance and 0..1 dome."""
        pts = np.asarray(pts, float)
        t = np.linspace(0, 1, n)
        k = len(pts) - 1
        from math import comb
        curve = sum(comb(k, i) * ((1 - t) ** (k - i) * t ** i)[:, None] * pts[i] for i in range(k + 1))
        rr = np.interp(t, np.linspace(0, 1, len(radii)), radii)
        X, Y = self.wrap(cx), self.y
        best = np.full(X.shape, -9.)
        dome = np.zeros(X.shape)
        for a, b, ra, rb in zip(curve[:-1], curve[1:], rr[:-1], rr[1:]):
            d = b - a
            q = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1]) / max(1e-9, d @ d), 0, 1)
            dist = np.hypot(X - a[0] - q * d[0], Y - a[1] - q * d[1])
            r = ra + (rb - ra) * q
            s = r - dist
            up = s > best
            best = np.where(up, s, best)
            dome = np.where(up, np.clip(1 - (dist / np.maximum(r, 1e-6)) ** 2, 0, 1), dome)
        return best, np.sqrt(dome)

    def carve(self, s, dome, height, base=0.):
        self.z = np.maximum(self.z, np.where(s > 0, base + height * dome, 0))


def spiral(cx, cy, r, turns, start, hand, n=60):
    t = np.linspace(0, 1, n)
    a = start + hand * turns * 2 * np.pi * t
    k = r * (1 - t) ** .9
    return np.stack([cx + k * np.cos(a), cy + k * np.sin(a)], 1)


def polyline(T, pts, radius, cx):
    X, Y = T.wrap(cx), T.y
    best = np.full(X.shape, 9.)
    for a, b in zip(pts[:-1], pts[1:]):
        d = b - a
        q = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1]) / max(1e-12, d @ d), 0, 1)
        best = np.minimum(best, np.hypot(X - a[0] - q * d[0], Y - a[1] - q * d[1]))
    return radius - best, np.sqrt(np.clip(1 - (best / radius) ** 2, 0, 1))


def bezier(p, n=24):
    p = np.asarray(p, float); t = np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t ** 2 * p[2] + t ** 3 * p[3]


def flowers(T, y0, scale, relief, painted):
    """Alternating palmette and lotus on linked scrolls."""
    half = T.W / 2
    parts = []

    def petal(pts, radii, cx, h, tag, i=0):
        s, d = T.stroke(pts, radii, cx)
        parts.append((s, d, h, tag, i))

    # palmette
    for i in range(-5, 6):
        a = i * .285
        L = scale * (.585 - .021 * abs(i) ** 1.55)
        s, c = np.sin(a), np.cos(a)
        hook = .10 * np.sign(i) * (abs(i) / 5) ** 1.4 * scale
        p0 = (.035 * s * scale, y0 + .03 * scale)
        p1 = (s * L * .45, y0 + .03 * scale + c * L * .55)
        p2 = (s * L * .93 + hook * .1, y0 + .03 * scale + c * L * .92 + .02 * scale)
        p3 = (s * L + hook, y0 + .03 * scale + c * L - abs(hook) * .45)
        r = scale * (.040 - .0016 * abs(i))
        petal([p0, p1, p2, p3], [.010 * scale, r * .62, r, r * .93], 0, 1, 'petal', i)
    petal([(0, y0 - .015 * scale), (0, y0 + .10 * scale)], [.052 * scale, .012 * scale], 0, 1.25, 'heart')
    # lotus: two flaring sepals, three pointed petals, narrow ones between
    for s in (-1, 1):
        petal([(s * .012, y0), (s * .06 * scale, y0 + .33 * scale), (s * .20 * scale, y0 + .42 * scale), (s * .285 * scale, y0 + .60 * scale)],
              [.030 * scale, .042 * scale, .036 * scale, .006 * scale], half, 1.05, 'sepal')
        petal([(s * .01, y0 + .03), (s * .05 * scale, y0 + .30 * scale), (s * .105 * scale, y0 + .48 * scale), (s * .125 * scale, y0 + .635 * scale)],
              [.018 * scale, .036 * scale, .034 * scale, .005 * scale], half, .85, 'inner')
    petal([(0, y0), (0, y0 + .30 * scale), (0, y0 + .45 * scale), (0, y0 + .67 * scale)],
          [.020 * scale, .040 * scale, .046 * scale, .004 * scale], half, 1.0, 'inner')
    petal([(0, y0 - .03 * scale), (0, y0 + .09 * scale)], [.055 * scale, .03 * scale], half, 1.2, 'calyx')
    # scrolls: from the volute under the palmette to the one under the lotus
    v = .062 * scale
    for s in (-1, 1):
        a = spiral(s * .105 * scale, y0 - .075 * scale, v, 1.35, np.pi / 2 if s > 0 else np.pi / 2, s)
        # stem leaves the top of this volute, dips and rises into the other
        b = spiral(s * (half - .085 * scale), y0 - .070 * scale, v * .9, 1.35, -np.pi / 2, s)
        link = bezier([(s * .105 * scale, y0 - .075 * scale + v), (s * (.105 * scale + .10 * scale), y0 - .075 * scale + v),
                       (s * (half - .085 * scale - .12 * scale), y0 - .070 * scale - v * .9), (s * (half - .085 * scale), y0 - .070 * scale - v * .9)])
        for pts in (a, b, link):
            S, D = polyline(T, pts, .0165 * scale, 0)
            parts.append((S, D, .8, 'scroll', 0))
        for q in (a[-1], b[-1]):
            petal([tuple(q), (q[0] + 1e-4, q[1])], [.020 * scale, .020 * scale], 0, 1.0, 'eye')
        # a small bud where the stem turns
        petal([(s * half * .5, y0 - .07 * scale), (s * half * .53, y0 + .16 * scale)], [.010 * scale, .026 * scale, .004 * scale], 0, .7, 'bud')
    for S, D, h, tag, i in parts:
        cover = T.soft(S)
        if relief:
            shape = D
            if tag in ('petal', 'sepal', 'inner'):  # hollowed petals with a raised lip
                shape = np.clip(D * 1.9, 0, 1) * (1 - .42 * np.clip((D - .55) / .45, 0, 1))
            old = T.z
            T.z = np.where(S > 0, np.maximum(relief * h * (.22 + .78 * shape), 0), old)
        if painted:
            col = {'petal': RED if i % 2 else BLUE, 'heart': GOLD, 'sepal': BLUE, 'inner': RED, 'calyx': GOLD,
                   'scroll': GREEN, 'eye': GOLD, 'bud': RED}[tag]
            T.paint(cover, col, tag in ('heart', 'calyx', 'eye'))
        else:
            gilt = tag in ('heart', 'eye', 'calyx')
            T.paint(cover, GOLD if gilt else MARBLE * 1.03, gilt)


def rails(T, lo, hi, height, colour=None, gold=False):
    for a, b in (lo, hi):
        if b <= a: continue
        s = np.minimum(T.y - a, b - T.y)
        T.z = np.where(s > 0, height * np.clip(s / .012, 0, 1) ** .5, T.z)
        T.paint(T.soft(s), MARBLE if colour is None else colour, gold)


def anthemion(T):
    T.paint(np.ones_like(T.x), BLUE)
    flowers(T, .235, 1.06, .060, False)
    rails(T, (0, .045), (.955, 1), .05)


def sima(T):
    # Painted, not carved: brush edges only
    flowers(T, .28, .98, 0, True)
    rails(T, (0, .05), (.95, 1), 0, RED)
    rails(T, (.05, .066), (.934, .95), 0, GOLD, True)


def eggblue(T):
    egg(T, BLUE)


def egg(T, ground=RED):
    c = T.wrap(T.W / 2); W = T.W
    T.paint(np.ones_like(T.x), ground)
    # egg, wide above and drawn to a rounded point below
    k = np.clip((T.y - .07) / .86, 0, 1)
    half = .205 * np.sin(np.pi * np.clip(k, 0, 1) ** .72 * .80) ** .62 * (k > 0)
    e = half - np.abs(c)
    D = np.sqrt(np.clip(1 - (c / np.maximum(half, 1e-4)) ** 2, 0, 1)) * np.clip((T.y - .06) * 7, 0, 1) ** .5
    inside = np.minimum(e, .955 - T.y)
    # shell: a raised rim round the egg
    kk = np.clip((T.y - .015) / .93, 0, 1)
    outer = .285 * np.sin(np.pi * kk ** .70 * .80) ** .60
    ring = np.minimum(outer - np.abs(c), np.abs(c) - (outer - .042))
    ring = np.where(T.y < .10, np.minimum(outer - np.abs(c), .055 - np.abs(T.y - .055)), ring)
    ring = np.where(kk > .003, ring, -1)
    T.z = np.where(ring > 0, .085 * np.sqrt(np.clip(ring / .021, 0, 1)), T.z); T.paint(T.soft(ring), MARBLE)
    T.z = np.where(inside > 0, .02 + .20 * D, T.z); T.paint(T.soft(inside), MARBLE * 1.03)
    # dart
    q = T.wrap(0.)
    w = np.interp(T.y, [.02, .16, .30, .34, .95], [.0, .034, .012, .016, .024])
    dart = np.minimum(w - np.abs(q), T.y - .02)
    T.z = np.where(dart > 0, .13 * (1 - np.abs(q) / np.maximum(w, 1e-4) * .6), T.z); T.paint(T.soft(dart), GOLD, True)
    rails(T, (0, 0), (.945, 1), .09)


def star(T):
    c, y = T.wrap(T.W / 2), T.y - .5
    T.paint(np.ones_like(T.x), BLUE)
    r, a = np.hypot(c, y), np.arctan2(y, c)
    m = np.abs((a / (np.pi / 4) + .5) % 1 - .5) * (np.pi / 4)
    ray = .052 * np.clip(1 - r / .335, 0, 1) ** .55 * np.clip(r / .06, 0, 1) - r * np.sin(m)
    ray = np.where(r < .325, ray, -1)
    T.z = np.where(ray > 0, .010 + .5 * ray, T.z); T.paint(T.soft(ray), GOLD, True)
    s = .062 - r
    T.z = np.where(s > 0, .04 * np.sqrt(np.clip(s / .062, 0, 1)), T.z); T.paint(T.soft(s), GOLD, True)
    b = np.maximum(np.abs(c), np.abs(y))
    for lo, hi, col, g in ((.468, .5, MARBLE, 0), (.440, .468, RED, 0), (.428, .440, GOLD, 1)):
        s = np.minimum(b - lo, hi - b)
        T.paint(T.soft(s), col, g)
    T.z = np.where(b > .428, .03 + (b - .428) * .35, T.z)


def heaven(T):
    T.paint(np.ones_like(T.x), BLUE)
    y = T.y - .5
    for k in (0, 1):
        c = T.wrap(.5 + k)
        near = np.abs(c) <= .5
        r, a = np.hypot(c, y), np.arctan2(y, c)
        n = 8
        m = np.abs((a / (2 * np.pi / n) + .5) % 1 - .5) * (2 * np.pi / n)
        if k == 0:
            s = .062 * np.clip(1 - r / .36, 0, 1) ** .6 * np.clip(r / .06, 0, 1) - r * np.sin(m)
        else:
            u = np.clip((r - .07) / .26, 0, 1)
            s = .070 * np.sin(np.pi * u ** .8) ** .75 * (r > .07) * (r < .33) - r * np.sin(m)
        s = np.where(near & (r < .345), s, -1)
        T.z = np.where(s > 0, .012 + .42 * s, T.z); T.paint(T.soft(s), GOLD, True)
        s = np.where(near, .058 - r, -1)
        T.z = np.where(s > 0, .045 * np.sqrt(np.clip(s / .058, 0, 1)), T.z); T.paint(T.soft(s), GOLD, True)
        b = np.maximum(np.abs(c), np.abs(y))
        s = np.where(near, np.minimum(b - .435, .462 - b), -1)
        T.paint(T.soft(s), GREEN)


def plain(T):
    colours = (MARBLE, RED, BLUE, GREEN, GOLD, np.array([70, 80, 88]) / 255, np.array([190, 134, 58]) / 255, np.array([120, 84, 46]) / 255)
    for i, c in enumerate(colours):
        m = ((T.x >= T.W * i / 8) & (T.x < T.W * (i + 1) / 8)).astype(float)
        T.paint(m, c, i in (4, 7))


def kyma(T):
    # Lesbian leaf: a broad heart-shaped leaf with midrib, a pointed tongue between
    c = T.wrap(T.W / 2); W = T.W
    T.paint(np.ones_like(T.x), RED)
    q = T.wrap(0.)
    w = np.interp(T.y, [.05, .22, .55, .92], [.0, .060, .085, .10])
    tongue = np.minimum(w - np.abs(q), T.y - .05)
    T.z = np.where(tongue > 0, .05 + .06 * (1 - np.abs(q) / np.maximum(w, 1e-4)), T.z); T.paint(T.soft(tongue), GREEN)
    k = np.clip((T.y - .06) / .86, 0, 1)
    from scipy.interpolate import PchipInterpolator
    half = PchipInterpolator([0, .04, .2, .42, .62, .80, .92, 1], [.0, .045, .16, .255, .30, .285, .225, .15])(k)
    s = np.minimum(half - np.abs(c), np.minimum(T.y - .06, .92 - T.y))
    rim = s < .042
    z = np.where(rim, .13, .075 + .20 * np.clip(.055 - np.abs(c), 0, 1))
    T.z = np.where(s > 0, z * np.clip(s / .012, 0, 1) ** .5, T.z)
    T.paint(T.soft(s), MARBLE); T.paint(T.soft(s - .042) * (1 - T.soft(.022 - np.abs(c))), BLUE)
    rails(T, (0, .05), (.93, 1), .10)


def guilloche(T):
    W = T.W
    T.paint(np.ones_like(T.x), RED)
    ph = 2 * np.pi * T.x / W
    for k, sg in ((0, 1), (1, -1)):
        yc = .5 + sg * .255 * np.sin(ph)
        slope = sg * .255 * 2 * np.pi / W * np.cos(ph)
        d = np.abs(T.y - yc) / np.sqrt(1 + slope ** 2)
        s = .150 - d
        ridges = .75 + .25 * np.cos(d / .150 * np.pi * 3)
        over = np.cos(ph) * sg > 0 if True else 0
        lift = .07 + .05 * np.where(np.cos(ph) * sg * np.sin(ph * .5 + .3) ** 0 > 0, np.abs(np.cos(ph)), -np.abs(np.cos(ph)))
        z = (lift + .06 * ridges) * np.sqrt(np.clip(s / .03, 0, 1))
        top = (s > 0) & (z >= T.z)
        T.z = np.where(top, z, T.z); m = T.soft(s) * (top | (T.z < 1e-4)); T.paint(m, MARBLE)
        for g in (.05,):
            T.paint(T.soft(.010 - np.abs(d - g)) * top, GOLD, True)
    # beads of coloured glass in the eyes of the plait
    for i, col in ((.25, np.array([26, 74, 150]) / 255), (.75, AMBER)):
        c = T.wrap(i * W)
        for off in (0,):
            r = np.hypot(c, T.y - .5 - off); s = .085 - r
            T.z = np.where(s > -.022, np.where(s > 0, .06 + .10 * np.sqrt(np.clip(1 - (r / .085) ** 2, 0, 1)), .10), T.z)
            T.paint(T.soft(s + .022), GOLD, True); T.paint(T.soft(s), col, False, True)
    rails(T, (0, .055), (.945, 1), .12)


def leaf(T):
    # The painted Doric leaf of the hawk's beak. Alternating blue and red.
    c = T.wrap(T.W / 2)
    T.paint(np.ones_like(T.x), GREEN)
    half = T.W * .46 * np.where(T.y > .34, 1, np.sqrt(np.clip(1 - ((.34 - T.y) / .30) ** 2, 0, 1)))
    s = np.minimum(half - np.abs(c), T.y - .03)
    T.paint(T.soft(s), MARBLE); T.paint(T.soft(s - .055), BLUE)
    T.paint(T.soft(.012 - np.abs(s - .085)), GOLD, True)
    rails(T, (0, 0), (.93, 1), 0, GOLD, True)


def key(T):
    T.paint(np.ones_like(T.x), RED)
    u = (T.x / T.W) % 1 * 8
    v = (1 - T.y) * 8
    art = ["........", "########", "#......#", "#.####.#", "#.#..#.#", "#.##.#.#", "#....#.#", "######.#"]
    art = ["########", ".......#", ".#####.#", ".#...#.#", ".#.###.#", ".#.....#", ".#######", "........"]
    art = np.array([[ch == '#' for ch in r] for r in art])
    m = art[np.clip(v.astype(int), 0, 7), np.clip(u.astype(int), 0, 7)]
    line = gaussian_filter(m.astype(float), 1.1, mode=('nearest', 'wrap'))
    T.paint(np.clip((line - .5) * 3 + .5, 0, 1), GOLD, True)
    rails(T, (0, .06), (.94, 1), 0, BLUE)


def bead(T):
    c = T.wrap(T.W * .36)
    T.paint(np.ones_like(T.x), RED)
    a, b = T.W * .295, .43
    q = 1 - (c / a) ** 2 - ((T.y - .5) / b) ** 2
    T.z = np.where(q > 0, .40 * np.sqrt(np.clip(q, 0, 1)), 0); T.paint(np.clip(q * 14, 0, 1), MARBLE * 1.03)
    for o in (.76, .90):
        c = np.abs(T.wrap(T.W * o)); w = T.W * .050
        d = np.clip(1 - ((T.y - .5) / .43) ** 2, 0, 1)
        T.z = np.where((c < w) & (d > 0), .34 * np.sqrt(d) * np.clip((w - c) / (w * .5), 0, 1) ** .5, T.z)
        T.paint(T.soft(w - c) * (d > 0), GOLD, True)


def heights(z, h, rep):
    """One repeat, at a quarter of the drawing, as bytes of its greatest height."""
    lines, cols = h // 2, max(8, round(N / rep / 2))
    a = zoom(gaussian_filter(z, 1.2, mode=('nearest', 'wrap')), (lines / z.shape[0], cols / z.shape[1]), order=1, grid_mode=True, mode='grid-wrap')
    top = max(1e-6, float(a.max()))
    return (np.clip(a / top, 0, 1) * 255 + .5).astype('uint8'), top


def main():
    rng = np.random.default_rng(406)
    S = N * SS
    colour, normal, arm = (np.zeros((TALL, N, 3)) for _ in range(3))
    fine = gaussian_filter(rng.normal(size=(N, N)), 1.1, mode='wrap'); fine /= fine.std()
    broad = gaussian_filter(rng.normal(size=(N, N)), 26, mode='wrap'); broad /= broad.std()
    brush = gaussian_filter(rng.normal(size=(N, N)), (1.2, 14), mode='wrap'); brush /= brush.std()
    # The rows added later share the grain of the first ones.
    fine, broad, brush = (np.vstack([a, a[:TALL - N]]) for a in (fine, broad, brush))
    y = 0
    relief = []
    down = lambda a: a.reshape(a.shape[0] // SS, SS, a.shape[1] // SS, SS, *a.shape[2:]).mean((1, 3))
    for name, h, rep in ROWS:
        T = Tile(h, rep) if N * SS % rep == 0 else None
        if T is None:  # three repeats do not divide the sheet: draw at 2049/3 and resample
            T = Tile(h, 1); T.w = int(round(S / rep)); T.W = (S / rep) / T.h
            yy, xx = np.mgrid[0:T.h, 0:T.w]; T.x = (xx + .5) / T.w * T.W; T.y = 1 - (yy + .5) / T.h
            T.z = np.zeros((T.h, T.w)); T.c = np.broadcast_to(MARBLE, (T.h, T.w, 3)).copy(); T.gold = np.zeros((T.h, T.w)); T.glass = np.zeros((T.h, T.w))
        globals()[name](T)
        z = gaussian_filter(T.z, .9, mode=('nearest', 'wrap'))
        relief.append((name, heights(z, h, rep)))
        deep = gaussian_filter(z, T.h * .022, mode=('nearest', 'wrap')) - z
        wide = gaussian_filter(z, T.h * .06, mode=('nearest', 'wrap')) - z
        ao = np.clip(1 - 5.5 * np.clip(deep, 0, 1) - 3.2 * np.clip(wide, 0, 1), .30, 1)
        gy = np.gradient(z, axis=0) * T.h; gx = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) * .5 * T.h
        maps = np.dstack([T.c, T.gold, T.glass, ao, gx, gy])
        want = T.w if T.w % SS == 0 and (T.w * rep == S) else None
        full = np.tile(maps, (1, rep, 1))
        if full.shape[1] != S:
            idx = np.linspace(0, full.shape[1] - 1, S).round().astype(int); full = full[:, idx]
        full = down(full)
        row = slice(y, y + h)
        c, gold, glass, ao, gx, gy = full[..., :3], full[..., 3], full[..., 4], full[..., 5], full[..., 6], full[..., 7]
        stone = 1 - np.clip(gold + glass, 0, 1)
        white = np.clip((c.min(-1) - .45) / .2, 0, 1)
        tone = 1 + stone * (.018 * fine[row] + .030 * broad[row] + (1 - white) * .055 * brush[row]) + gold * .035 * broad[row]
        lift = ao ** .85
        c = c * tone[..., None] * (lift[..., None] ** np.array([.80, .95, 1.10]))
        gx = gx - gold * .05 * fine[row] - stone * .022 * fine[row]
        n = np.dstack([-gx, gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=-1, keepdims=True)
        rough = .52 * white + .74 * (1 - white); rough = rough * stone + .30 * gold + .13 * glass
        rough = rough + .035 * fine[row] * (1 - glass)
        a = np.dstack([ao, np.clip(rough, .06, 1), gold * .88])
        for sheet, v in ((colour, c), (normal, n * .5 + .5), (arm, a)):
            sheet[row] = v; sheet[y + h:y + h + GAP // 2] = v[-1:]
            if y: sheet[y - GAP // 2:y] = v[:1]
        print(name, y, h, rep)
        y += h + GAP
    for sheet in (colour, normal, arm): sheet[y - GAP // 2:] = sheet[y - GAP // 2 - 1]
    out = Path(__file__).resolve().parent.parent / 'src/data/finishes'
    for name, sheet, q in (('colour', colour, 90), ('normal', normal, 92), ('arm', arm, 84)):
        Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype('uint8')).save(out / f'ornament-{name}.webp', quality=q, method=6)
    # Head: 'ORN1', rows; for each row columns, lines and the top height in 1/10000 of the band. Then the bytes.
    if '--relief' in sys.argv:
        head = [0x314e524f, len(relief)]
        for _, (a, top) in relief: head += [a.shape[1], a.shape[0], round(top * 1e4)]
        (out / 'ornament-relief.bin').write_bytes(np.array(head, '<u4').tobytes() + b''.join(a.tobytes() for _, (a, _) in relief))
        print('relief', [(n, a.shape, round(t, 3)) for n, (a, t) in relief])


main()
