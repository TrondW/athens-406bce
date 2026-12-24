"""Running ornament for painted house walls, one sheet for the whole city.

Every band is laid stroke by stroke, so no two leaves and no two keys agree. The
sheet holds no colours but three inks: red, green and blue say where the first,
second and third colour of a scheme lie and how thick (src/materials/wall-paint.js
mixes them). So one drawing serves a red room and a blue one.

  python3.11 pipeline/mural/bands.py           paint and pack
  LOOK=folder python3.11 pipeline/mural/bands.py   also a picture for judging

What is old about them: a floral frieze stood on the wall of the House of Many
Colours at Olynthos and a painted garland in House B iv (H. Brecoulaki, "Greek
Interior Decoration", in G. L. Irby ed., A Companion to Science, Technology, and
Medicine in Ancient Greece and Rome, 2016, 679). Key, wave, ivy, laurel, palmette
and lotus, egg and leaf are the borders of Attic vases, mosaics and painted
mouldings of 440-400 BC. Which of them ran on house walls at Athens: conjectural.
Drawn from general knowledge of such borders; no single piece is copied.
"""
import json, os, subprocess, sys
import numpy as np, cv2
from flat import Flat, C, ribbon
from draw import even, noise2

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')) + '/'
A, B, D = '#ff0000', '#00ff00', '#0000ff'
PX, L, GAP = 1000, 2.048, 8
P = lambda *q: np.array(q, float)


class Band(Flat):
    """A strip that runs round: what is drawn near one end is drawn at the other too."""
    def __init__(self, h, seed): super().__init__(L + .6, h, PX, seed, -.3, 0.); self.high = h; self.n = np.random.default_rng(seed + 100)

    def each(self, n, draw, jitter=.0012):
        """n equal places; the same hand slips the same way at both ends of the strip."""
        self.units = getattr(self, 'units', n); w = L / n; slips = self.n.normal(0, 1, (n, 12))
        for i in range(-int(.3 / w) - 1, n + int(.3 / w) + 2):
            s = slips[i % n]; self.rng = np.random.default_rng(1000 + i % n); draw(i * w + s[0] * jitter, w, s, i % n)

    def bar(self, a, b, t, ink=A, blunt=.0011):
        """A straight stroke of a flat brush, a little long or short."""
        a, b = P(*a), P(*b); d = (b - a) / max(np.linalg.norm(b - a), 1e-9); r = self.rng.normal(0, blunt, 6); m = P(-d[1], d[0]) * t / 2; a, b = a - d * (t / 2 + r[0]), b + d * (t / 2 + r[1]); c = (a + b) / 2 + P(-d[1], d[0]) * r[2] * .7
        self.fill(np.vstack([C([a + m * (1 + r[3] * 40), c + m, b + m * (1 + r[4] * 40)], 9), C([b - m * (1 - r[4] * 40), c - m, a - m * (1 - r[3] * 40)], 9)]), ink)

    def rule(self, y, t, ink=A, wob=.0010):
        """A line along the whole strip, drawn with a loaded brush against a string."""
        x = np.linspace(-.3, L + .3, 420); f = sum(self.n.normal(0, 1) * np.sin(2 * np.pi * k * x / L + self.n.uniform(0, 6)) / k ** .6 for k in (2, 3, 5, 9, 14, 23)) / 3; g = sum(self.n.normal(0, 1) * np.sin(2 * np.pi * k * x / L + self.n.uniform(0, 6)) / k ** .5 for k in (3, 7, 12, 29)) / 3
        self.fill(np.vstack([np.c_[x, y + f * wob + t / 2 * (1 + .16 * g)], np.c_[x, y + f * wob - t / 2 * (1 - .12 * g)][::-1]]), ink)

    def blade(self, x, y, a, l, w, ink=A, bend=0., fat=.42, tip=1.):
        """A leaf in one stroke: broad where the brush is pressed, sharp where it is lifted."""
        c, s = np.cos(a), np.sin(a); t = np.linspace(0, 1, 15); k = np.sin(np.pi * np.clip(t ** (np.log(.5) / np.log(fat)), 0, 1)) ** (.86 * tip); k[0] = max(k[0], .12); v = bend * l * t * t
        o = np.vstack([np.c_[t * l, v + k * w / 2], np.c_[t * l, v - k * w / 2][::-1]]); self.fill(np.c_[x + o[:, 0] * c - o[:, 1] * s, y + o[:, 0] * s + o[:, 1] * c], ink)

    def blob(self, x, y, r, ink=B): t = np.linspace(0, 2 * np.pi, 20)[:-1]; e = 1 + .07 * np.sin(2 * t + self.rng.uniform(0, 6)) + .04 * np.sin(3 * t + self.rng.uniform(0, 6)); self.fill(np.c_[x + r * e * np.cos(t), y + r * e * np.sin(t)], ink)

    def stroke(self, p, t, ink=A, taper=(.7, .5), swell=.10):
        r = ribbon(self.px(np.asarray(p, float)), max(t * self.s, .7), self.rng, taper, swell)
        if r is not None: self._put([r], ink)

    def spiral(self, x, y, r, turns, a0, way, t, ink=A, ends=(.9, .55)):
        """In to the eye; returns where it begins."""
        k = np.linspace(0, 1, int(34 * turns) + 6); a = a0 + way * 2 * np.pi * turns * k; q = r * (1 - k * .86); p = np.c_[x + q * np.cos(a), y + q * np.sin(a)]; self.stroke(p, t, ink, ends); self.blob(*p[-1], t * .62, ink); return p[0]


def key(f):
    """The meander that never breaks off: in to the middle and out again."""
    h = f.high; u = (h - .024) / 4.5; path = [(0, 0), (0, 4), (5, 4), (5, 1), (2, 1), (2, 2), (4, 2), (4, 3), (1, 3), (1, 0), (6, 0)]; n = round(L / (6 * u)); y0 = .012 + u * .25
    def one(x, w, s, i):
        k = w / 6
        for a, b in zip(path, path[1:]): f.bar((x + a[0] * k, y0 + a[1] * u), (x + b[0] * k, y0 + b[1] * u), .0125 * h / .12)
    f.each(n, one, .0006)


def stopt(f):
    """Key and chequered square by turns, between two lines."""
    h = f.high; f.rule(.006, .006); f.rule(h - .006, .006); n = 9; m = (h - .034) / 4
    def one(x, w, s, i):
        y = .017; hooks = [(0, 0), (0, 4), (4, 4), (4, 1), (1.5, 1), (1.5, 2.6), (2.7, 2.6)]
        for a, b in zip(hooks, hooks[1:]): f.bar((x + .010 + a[0] * m, y + a[1] * m), (x + .010 + b[0] * m, y + b[1] * m), .0088)
        q = 4 * m; c = x + w - q / 2 - .009; f.fill(np.array([(c - q / 2, y), (c + q / 2, y), (c + q / 2, y + q), (c - q / 2, y + q)]) + f.rng.normal(0, .0009, (4, 2)), B); g = q / 4
        for a in range(4):
            for b in range(4):
                if (a + b) % 2 == i % 2: f.fill(np.array([(0, 0), (g, 0), (g, g), (0, g)]) + [c - q / 2 + a * g, y + b * g] + f.rng.normal(0, .0007, (4, 2)), A)
    f.each(n, one)


def wave(f):
    """The running wave."""
    h = f.high; f.rule(.008, .016); n = 15
    def one(x, w, s, i):
        g = 1 + s[1] * .025; y = lambda v: .010 + v * (h - .020) * (g if v > .5 else 1); X = lambda u: x + u * w
        back = C([(X(-.62), y(.0)), (X(-.30), y(.10)), (X(-.02), y(.34)), (X(.20), y(.70)), (X(.46), y(.97)), (X(.78), y(.94)), (X(.97), y(.66)), (X(.88), y(.36)), (X(.66), y(.30)), (X(.53), y(.45)), (X(.60), y(.60)), (X(.72), y(.57))], 70)
        inner = C([(X(.70), y(.50)), (X(.645), y(.51)), (X(.62), y(.445)), (X(.69), y(.40)), (X(.80), y(.46)), (X(.83), y(.63)), (X(.72), y(.78)), (X(.54), y(.76)), (X(.38), y(.52)), (X(.36), y(.24)), (X(.52), y(.03)), (X(.60), y(.0))], 60)
        f.fill(np.vstack([back, inner]), A)
    f.each(n, one)


def palmette(f, x, y, r, up=1, leaves=9, ink=A, heart=B, wide=1.):
    """Leaves from a heart, the middle one tallest."""
    for k in range(leaves):
        t = (k - (leaves - 1) / 2) / ((leaves - 1) / 2); a = np.pi / 2 - t * 1.50; l = r * (1 - .44 * abs(t) ** 1.4) * f.rng.normal(1, .03); b = r * .17
        f.blade(x + b * np.cos(a) * .9, y + up * b * np.sin(a) * .8, up * (a + f.rng.normal(0, .025)), l - b, r * .185 * wide * f.rng.normal(1, .06), ink, up * -.26 * t * abs(t), .74)
    t = np.linspace(0, np.pi, 15); f.fill(np.c_[x + r * .155 * np.cos(t), y + up * r * .15 * np.sin(t) - up * r * .03], heart)


def lotus(f, x, y, r, up=1):
    """Three sharp sepals and the bud between."""
    for a, l, w, b in ((0, .98, .20, 0), (.34, .86, .13, -.10), (-.34, .86, .13, .10)): f.blade(x + np.sin(a) * r * .10, y + up * r * .10, up * (np.pi / 2 - a), r * l, r * w, B if a else D, up * b, .45)
    for s in (-1, 1): p = C([(x, y - up * r * .02), (x + s * r * .20, y + up * r * .20), (x + s * r * .34, y + up * r * .58), (x + s * r * .60, y + up * r * .90)], 24); q = C([(x + s * r * .60, y + up * r * .90), (x + s * r * .24, y + up * r * .66), (x + s * r * .10, y + up * r * .34), (x, y + up * r * .10)], 24); f.fill(np.vstack([p, q]), A)


def anthemion(f):
    """Palmette and lotus on one running tendril."""
    h = f.high; n = 6
    def one(x, w, s, i):
        y, r = .050, h - .070; g = .0062
        for c, d in ((x + w * .25, 1), (x + w * .75, -1)):
            for e in (-1, 1):
                b = f.spiral(c + e * w * .135, y - .014, .021, 1.25, np.pi / 2 + e * .35, -e, g); f.stroke(C([b, (c + e * w * .070, y + .006), (c + e * .010, y - .006)], 14), g, A, (.9, .6))
        for c in (x, x + w * .5): f.stroke(C([(c - w * .118, y - .034), (c - w * .05, y - .0275), (c, y - .0255), (c + w * .05, y - .0275), (c + w * .118, y - .034)], 20), g * .9); f.blob(c, y - .014, .0046, D)
        palmette(f, x + w * .25, y + .004, r, 1, 9); lotus(f, x + w * .75, y - .002, r * .98)
        for c in (x, x + w * .5): f.blade(c, y - .004, np.pi / 2, r * .52, .017, B, 0, .5); f.blob(c, y + r * .60, .0036, D)
    f.each(n, one); f.rule(.004, .0045); f.rule(h - .0045, .0045)


def heartleaf(f, x, y, a, r, ink=A):
    """An ivy leaf: two round lobes and a tip, with the rib left bare."""
    k = C([(0, 0), (-.20, .30), (.02, .60), (.40, .52), (.74, .20), (1.20, 0)], 24); o = np.vstack([k, k[::-1] * [1, -1]]) * r * f.rng.normal(1, .04); c, s = np.cos(a), np.sin(a); f.fill(np.c_[x + o[:, 0] * c - o[:, 1] * s, y + o[:, 0] * s + o[:, 1] * c], ink)


def ivy(f):
    h = f.high; n = 10; m = h / 2; amp = h * .17; x = np.linspace(-.3, L + .3, 600); k = 2 * np.pi * n / L; f.stroke(np.c_[x, m + amp * np.sin(k * x)], .0052, B, (1, 1), .2)
    def one(x, w, s, i):
        for c, d in ((x + w * .25, 1), (x + w * .75, -1)):
            top = m + d * amp; p = C([(c - w * .10, top - d * .004), (c - w * .02, top + d * h * .06), (c + w * .05, top + d * h * .10)], 9); f.stroke(p, .0036, B); heartleaf(f, *p[-1], d * (.55 + s[2] * .08), h * .27)
            # Berries in the hollow of the bough.
            q = P(c + w * .02, m - d * h * .20 + s[3] * .002); f.stroke(C([(c - w * .13, m + d * amp * .72), (c - w * .05, m + d * h * .02), q], 9), .0032, B)
            for a in np.linspace(0, 2 * np.pi, 7)[:-1] + s[4]: f.blob(q[0] + .0118 * np.cos(a), q[1] + .0118 * np.sin(a), .0054, D)
            f.blob(*q, .0056, D); g = P(c + w * .235, m + d * amp * .2); heartleaf(f, g[0], g[1] - d * .006, -d * (1.0 + s[5] * .08), h * .19)
    f.each(n, one)


def laurel(f):
    h = f.high; f.rule(h / 2, .0045, B); n = 30
    def one(x, w, s, i):
        for d in (1, -1):
            f.blade(x + (.012 if d < 0 else 0), h / 2 + d * .002, d * (.50 + s[1] * .05), h * .60 * (1 + s[2] * .04), h * .20, A, -d * .10, .48)
            if (i + (d > 0)) % 3 == 0: f.stroke([(x + w * .72, h / 2 + d * .003), (x + w * .86, h / 2 + d * h * .16)], .0026, B); f.blob(x + w * .88, h / 2 + d * h * .20, .0055, D)
    f.each(n, one)


def olive(f):
    """A bough, more loosely drawn than the laurel."""
    h = f.high; x = np.linspace(-.3, L + .3, 600); g = h * .08; k = 2 * np.pi / L; bend = lambda x: h / 2 + g * (np.sin(5 * k * x) + .5 * np.sin(8 * k * x + 1)); f.stroke(np.c_[x, bend(x)], .0050, B, (1, 1), .25); n = 26
    def one(x, w, s, i):
        for j, d in enumerate((1, -1)):
            c = x + j * w * .45 + s[1] * .003; y = bend(np.array(c)); a = d * (.62 + s[2 + j] * .12); f.blade(c, y + d * .0015, a, h * (.50 + .05 * s[4 + j]), h * .105, A, -d * .12, .5)
            if (i * 2 + j) % 5 == 1: f.stroke([(c + .016, bend(np.array(c + .016))), (c + .022, y - d * h * .14)], .0024, B); f.blob(c + .024, y - d * h * .20, .0072, D)
    f.units = 0; f.each(n, one)


def myrtle(f):
    """Small paired leaves and white flowers: a wreath laid along the wall."""
    h = f.high; f.rule(h / 2, .0040, B); n = 34
    def one(x, w, s, i):
        for d in (1, -1): f.blade(x, h / 2 + d * .0015, d * (.80 + s[1] * .07), h * .44, h * .15, A, 0, .45)
        if i % 4 == 2:
            for d in (1, -1):
                c = P(x + w * .5, h / 2 + d * h * .30)
                for a in np.linspace(0, 2 * np.pi, 6)[:-1] + s[2]: f.blade(c[0], c[1], a, .0118, .0085, D, 0, .6)
                f.blob(*c, .0034, B)
    f.each(n, one)


def egg(f):
    """Egg and dart, painted flat as on a wooden moulding."""
    h = f.high; n = 30; f.rule(h - .008, .008); f.rule(.006, .004)
    def one(x, w, s, i):
        c = x + w / 2; t = np.linspace(np.pi, 2 * np.pi, 22); top = h - .014
        for k, ink in ((1., A), (.76, B), (.54, D)): r = w * .40 * k; e = np.vstack([[(c - r, top)], np.c_[c + r * np.cos(t), .030 + (h - .046) * (1 - k) * .55 + (h - .046) * .55 * k * (1 + np.sin(t)) * .9 + (1 - k) * .010], [(c + r, top)]]); f.fill(e, ink)
        f.fill(np.array([(x - .0052, top), (x + .0052, top), (x + .0022, .024), (x, .012), (x - .0022, .024)]) + f.rng.normal(0, .0005, (5, 2)), A)
    f.each(n, one)


def leafmould(f):
    """Heart-shaped leaves with a dart between, the Lesbian moulding."""
    h = f.high; n = 22; f.rule(h - .005, .007)
    def one(x, w, s, i):
        c = x + w / 2; top = h - .010; H = top - .008; e = lambda k: np.vstack([C([(c, top - H * (1 - k) * .30), (c - w * .30 * k, top - H * (1 - k) * .18 - .001), (c - w * .46 * k, top - H * .26), (c - w * .34 * k, top - H * .62), (c, top - H * (.99 - (1 - k) * .55))], 24), C([(c, top - H * (.99 - (1 - k) * .55)), (c + w * .34 * k, top - H * .62), (c + w * .46 * k, top - H * .26), (c + w * .30 * k, top - H * (1 - k) * .18 - .001), (c, top - H * (1 - k) * .30)], 24)])
        f.fill(e(1.), A); f.fill(e(.70), B); f.stroke([(c, top - H * .16), (c, top - H * .72)], .0038, D); f.blade(x, top - H * .20, -np.pi / 2, H * .74, w * .13, D, 0, .35)
    f.each(n, one)


def tongue(f):
    h = f.high; n = 44; f.rule(h - .004, .006)
    def one(x, w, s, i): c = x + w / 2; t = np.linspace(np.pi, 2 * np.pi, 14); r = w * .37; f.fill(np.vstack([[(c - r, h - .007)], np.c_[c + r * np.cos(t), .006 + r * (1 + np.sin(t))], [(c + r, h - .007)]]), (A, D, B, D)[i % 4])
    f.each(n, one)


def beads(f):
    h = f.high; n = 26
    def one(x, w, s, i):
        t = np.linspace(0, 2 * np.pi, 24)[:-1]; f.fill(np.c_[x + w * .5 + w * .30 * np.cos(t), h / 2 + h * .36 * np.sin(t)], A)
        for d in (-1, 1): f.blade(x + d * w * .055, h * .12, np.pi / 2, h * .76, w * .085, B, 0, .5)
    f.each(n, one, .0004)


def plait(f):
    """Two strands plaited, an eye in each opening."""
    h = f.high; n = 24; k = np.pi * n / L; r = h * .24; t = h * .20; f.rule(.006, .0045); f.rule(h - .006, .0045)
    def strand(a, b, way, ink):
        x = np.linspace(a, b, max(12, int((b - a) * 700))); p = np.c_[x, h / 2 + way * r * np.sin(k * x)]; f.stroke(p, t + .0055, '#000000', (1, 1), 0.); f.stroke(p, t, ink, (1, 1), .05); f.stroke(p, .0030, D, (1, 1), .2)
    strand(-.3, L + .3, 1, A); strand(-.3, L + .3, -1, B)
    for i in range(-4, n + 5):
        # Each strand passes over at every second crossing.
        if i % 2 == 0: strand((i - .36) * L / n, (i + .36) * L / n, 1, A)
    f.each(n, lambda x, w, s, i: f.blob(x + w * .5, h / 2, h * .052, D), .0003)


def flower(f, x, y, r, a=0., ink=D, eye=B):
    for k in np.linspace(0, 2 * np.pi, 7)[:-1] + a: f.blade(x, y, k, r, r * .62, ink, 0, .62)
    f.blob(x, y, r * .28, eye)


def garland(f):
    """Leaves, flowers and fruit bound to a cord and hung from nails, with ribbons."""
    h = f.high; n = 3; sag = h * .52; top = h - .045
    def one(x, w, s, i):
        t = np.linspace(0, 1, 60); c = np.cosh((t - .5) * 3.2); y = top - sag * (1 - (c - 1) / (np.cosh(1.6) - 1)); p = np.c_[x + t * w, y]; f.stroke(p, .006, B, (1, 1)); q = even(p, .0105); d = np.gradient(q, axis=0); rng = np.random.default_rng(40 + i)
        for j, (a, b) in enumerate(zip(q, d)):
            g = np.arctan2(b[1], b[0]); fat = .55 + .45 * np.sin(np.pi * j / len(q))
            for e in (1, -1): f.blade(*(a + rng.normal(0, .002, 2)), g + e * rng.uniform(.45, 1.15), .040 * fat * rng.uniform(.85, 1.15), .0125, A, e * -.1, .5)
            if j % 5 == 2: k = a + P(rng.normal(0, .004), rng.uniform(-.010, .010)); (flower(f, *k, .0150, rng.uniform(0, 1)) if (j // 5) % 2 else [f.blob(k[0] + u, k[1] + v, .0078, B) for u, v in ((0, 0), (.011, .004), (.004, -.010))])
        # The nail, a knot and two ribbons that end in a tuft.
        f.blob(x, top + .010, .0075, A)
        for e in (-1, 1):
            z = C([(x, top + .004), (x + e * .020, top - .040), (x + e * .010, top - .085), (x + e * .026, top - .135 + s[1] * .006)], 26); f.stroke(z, .0105, D, (.6, 1)); f.stroke(np.array([z[-1], z[-1] + (e * .004, -.018)]), .006, B)
            f.stroke(C([(x, top + .006), (x + e * .022, top + .022), (x + e * .034, top + .006), (x + e * .008, top + .002)], 18), .007, D)
    f.each(n, one)


def vine(f):
    """Vine with grapes, for rooms where wine is drunk."""
    h = f.high; n = 8; m = h * .55; amp = h * .15; x = np.linspace(-.3, L + .3, 600); k = 2 * np.pi * n / L; f.stroke(np.c_[x, m + amp * np.sin(k * x)], .0066, B, (1, 1), .25)
    def one(x, w, s, i):
        for c, d in ((x + w * .25, 1), (x + w * .75, -1)):
            top = m + d * amp; p = P(c + w * .07, top + d * h * .085); f.stroke([(c, top), p], .0040, B); a0 = d * .75 + s[2] * .1; r = h * .235
            for a, l, b in ((0, 1.08, .56), (.86, .94, .50), (-.86, .94, .50), (1.75, .66, .46), (-1.75, .66, .46), (.42, .74, .34), (-.42, .74, .34)): f.blade(*p, a0 + a, r * l, r * b, A, 0, .52, .8)
            if d > 0:
                # A bunch hangs from every upper bend.
                b = P(c - w * .02, m - h * .015); f.stroke([(c - w * .06, m + amp * .9), b], .0036, B)
                for row, k_ in enumerate((3, 4, 3, 2, 1)): [f.blob(b[0] + (j - (k_ - 1) / 2) * .0150 + f.rng.normal(0, .0008), b[1] - .009 - row * .0128, .0079, D) for j in range(k_)]
            else: q = P(c - w * .02, m - amp * .95); f.stroke(np.c_[q[0] + .012 * np.linspace(0, 1, 40) * np.cos(np.linspace(0, 9, 40)) + np.linspace(0, .03, 40), q[1] + h * .10 + .012 * np.linspace(0, 1, 40) * np.sin(np.linspace(0, 9, 40)) + np.linspace(0, .05, 40)], .0028, B)
    f.each(n, one)


def dolphins(f):
    """Dolphins over waves, for rooms with water in them."""
    h = f.high; n = 7
    def one(x, w, s, i):
        g = w * .84; a = .07 * s[1] + (.10 if i % 2 else -.16); c, t = np.cos(a), np.sin(a); T = lambda o: np.c_[x + w / 2 + g * (np.asarray(o)[:, 0] * c - np.asarray(o)[:, 1] * t), h * .56 + g * (np.asarray(o)[:, 0] * t + np.asarray(o)[:, 1] * c)]
        back = C([(-.40, -.10), (-.33, .02), (-.18, .13), (.04, .165), (.22, .12), (.31, .055)], 40); beak = C([(.31, .055), (.38, .035), (.47, .025)], 8); low = C([(.47, .010), (.38, .005), (.30, -.005), (.14, -.045), (-.08, -.050), (-.26, -.045), (-.36, -.115)], 40)
        f.fill(T(np.vstack([back, beak, low])), A); f.fill(T(np.vstack([C([(-.36, -.09), (-.40, -.02), (-.50, .045)], 9), C([(-.50, .045), (-.47, -.06), (-.39, -.115)], 9), C([(-.39, -.115), (-.44, -.18), (-.42, -.25)], 9), C([(-.42, -.25), (-.34, -.19), (-.34, -.10)], 9)])), A)
        f.fill(T(np.vstack([C([(-.02, .155), (-.05, .22), (-.13, .265)], 9), C([(-.13, .265), (-.13, .19), (-.17, .13)], 9)])), A); f.fill(T(np.vstack([C([(.13, -.035), (.08, -.10), (.0, -.135)], 9), C([(.0, -.135), (.02, -.08), (.03, -.045)], 9)])), A)
        f.fill(T(np.vstack([C([(.33, .010), (.14, -.020), (-.08, -.018), (-.26, -.020)], 24), C([(-.26, -.020), (-.08, -.038), (.14, -.036), (.33, .002)], 24)])), D); f.blob(*T([(.255, .058)])[0], .0040, D)
    f.each(n, one)
    def crest(x, w, s, i): f.stroke(C([(x, .030), (x + w * .25, .016), (x + w * .55, .018), (x + w * .82, .038), (x + w * .72, .050), (x + w * .64, .041)], 24), .0052, B)
    f.each(14, crest)


# name: height in metres and who draws it
ROWS = dict(key=(.120, key), stopt=(.130, stopt), wave=(.110, wave), anthemion=(.200, anthemion), ivy=(.140, ivy), laurel=(.090, laurel), olive=(.110, olive), myrtle=(.100, myrtle), egg=(.084, egg), leaf=(.084, leafmould),
            tongue=(.056, tongue), beads=(.032, beads), plait=(.090, plait), garland=(.320, garland), vine=(.220, vine), dolphins=(.200, dolphins))


def rows():
    out = {}
    for i, (name, (h, draw)) in enumerate(ROWS.items()):
        f = Band(h, 7 + 13 * i); draw(f); a = int(round(.3 * PX)); im = f.im[:, a:a + 2048, :3].copy()
        # Colour is thinner where the brush runs dry. The sheet runs round, so the unevenness must too.
        w = im.shape[1]; r = np.random.default_rng(i); n = noise2(im.shape[0], w, 60, r, 3) * .10 + noise2(im.shape[0], w, 9, r, 2) * .08; e = 160; k = np.linspace(0, 1, e)[None]; n[:, -e:] = n[:, -e:] * (1 - k) + n[:, :e][:, ::-1] * k; out[name] = np.clip(im * np.clip(.94 + n, .6, 1)[..., None], 0, 1)
        UNITS[name] = f.units
    return out


UNITS = {}   # how often the pattern repeats on the sheet; 0: it does not


def pack():
    r = rows(); y = GAP; at = {}; H = sum(im.shape[0] + 2 * GAP for im in r.values()); H = -(-H // 4) * 4; big = np.zeros((H, 2048, 3), np.float32)
    for k, im in r.items():
        h = im.shape[0]; big[y:y + h] = im
        for e, to in ((2, slice(y - GAP, y + 2)), (-3, slice(y + h - 2, y + h + GAP))): big[to] = im[e] if im[e].sum(-1).mean() > .8 else 0
        at[k] = [round(y / H, 6), round((y + h) / H, 6), ROWS[k][0], UNITS[k]]; y += h + 2 * GAP
    look = os.environ.get('LOOK')
    if look:
        os.makedirs(look, exist_ok=True); g, a, b, c = [np.array(v) for v in ((.90, .84, .70), (.16, .13, .12), (.60, .20, .14), (.22, .33, .42))]; m = big; cv2.imwrite(look + '/bands.png', ((g * (1 - m.sum(-1, keepdims=True).clip(0, 1)) + m[..., :1] * a + m[..., 1:2] * b + m[..., 2:] * c).clip(0, 1) * 255).astype(np.uint8)[..., ::-1]); print(look + '/bands.png', H)
        if 'only' in sys.argv: return
    from body import CACHE
    png = CACHE + 'bands.png'; cv2.imwrite(png, (big * 255 + .5).astype(np.uint8)[..., ::-1]); out = ROOT + 'assets/paintings/bands.ktx2'
    # Three separate inks do not survive the coarser coding of the pictures.
    subprocess.run(['basisu', png, '-ktx2', '-uastc', '-uastc_level', '2', '-uastc_rdo_l', '1.2', '-mipmap', '-linear', '-output_file', out], check=True, stdout=subprocess.DEVNULL); os.remove(png)
    open(ROOT + 'src/data/wall-bands.js', 'w').write('// Written by pipeline/mural/bands.py. Rows of assets/paintings/bands.ktx2: top, bottom (0..1), height in metres, units along the sheet.\nexport const LENGTH=%s,BYTES=%d;\nexport default %s;\n' % (L, round(2048 * H * 4 / 3), json.dumps(at, separators=(',', ':'))))
    print('bands', 2048, H, os.path.getsize(out))


if __name__ == '__main__': pack()
