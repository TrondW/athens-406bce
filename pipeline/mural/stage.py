"""Stage buildings for a painted room in the manner of Agatharchos.

Attested: Agatharchos painted a stage building for Aeschylus and wrote about it, and
Demokritos and Anaxagoras after him on how lines answer to the eye when a centre is
chosen, so that buildings on a painted stage seem partly to recede, partly to stand
out (Vitr. 7 pr. 11). Ours is a guess at that: no common horizon, but each building
with a centre of its own; flat colour, and shade by a second tone and by hatching.
Forms are those of Attic buildings and of buildings on vases of the time.
x to the right, y up, z away from the viewer, in metres on the wall.
"""
import numpy as np
from flat import C

INK, WALL, SIDE, DEEP, DARK = '#3a2419', '#ead9b4', '#cfb587', '#9c7c50', '#33211a'
RED, OCHRE, BLUE, CREAM, WOOD = '#9a3423', '#cf9a3f', '#4a6a86', '#f2e8cd', '#8a5a30'


class House:
    """One building and its own centre (cx, cy); reach: how far off the eye is."""
    def __init__(self, s, cx, cy, reach=2.4, light=1): self.s, self.cx, self.cy, self.D, self.light = s, cx, cy, reach, light
    def p(self, x, y, z=0.): k = 1 / (1 + z / self.D); return (self.cx + (x - self.cx) * k, self.cy + (y - self.cy) * k)
    def q(self, pts, c, w=.8): o = np.array([self.p(*a) for a in pts]); self.s.shape(o, c, w, INK); return o
    def l(self, a, b, w=.6, c=INK, alpha=.9): self.s.line(np.array([self.p(*a), self.p(*b)]), w, c, alpha, taper=(1, 1))

    def shade(self, o, k=1., c='#6d5230', gap=.022, w=.55):
        """Second tone and strokes, all one way, as a painter shades with a dry brush."""
        o = np.asarray(o, float); self.s.fill(o, c, .20 * k); x0, y0, x1, y1 = *o.min(0), *o.max(0); h = y1 - y0; n = int((x1 - x0 + h) / gap)
        self.s.hatch(o, c, [np.array([(x0 - h + i * gap + self.s.rng.normal(0, .002), y0), (x0 + i * gap, y1)]) for i in range(n + 1)], w, .42 * k)

    def front(self, x0, x1, y0, y1, z=0., c=WALL, courses=0.):
        o = self.q([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], c, .9)
        if courses:
            n = max(1, round((y1 - y0) / courses)); h = (y1 - y0) / n
            for j in range(n):
                if j: self.l((x0, y0 + j * h, z), (x1, y0 + j * h, z), .45, '#a98d60')
                for x in np.arange(x0 + h * 2.4 * (.5 if j % 2 else 1), x1 - .02, h * 2.4): self.l((x, y0 + j * h, z), (x, y0 + j * h + h, z), .4, '#a98d60')
        return o
    def side(self, x, y0, y1, z0, z1, c=SIDE, k=1.):
        o = self.q([(x, y0, z0), (x, y0, z1), (x, y1, z1), (x, y1, z0)], c, .9); k and self.shade(o, k); return o

    def coffers(self, x0, x1, y, z0, z1, nx=4, nz=3, c=BLUE):
        """The ceiling seen from below: its lines run together."""
        self.q([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], '#d8bf8c', .8); dx, dz = (x1 - x0) / nx, (z1 - z0) / nz
        for i in range(nx):
            for j in range(nz):
                a, b, e, f = x0 + dx * (i + .16), x0 + dx * (i + .84), z0 + dz * (j + .16), z0 + dz * (j + .84); o = self.q([(a, y, e), (b, y, e), (b, y, f), (a, y, f)], c, .6); m = o.mean(0); self.s.dot(m, .24 * min(np.ptp(o[:, 0]), np.ptp(o[:, 1]) * 1.6), OCHRE)

    def door(self, x0, x1, y0, y1, z=0., open_=50, c=RED):
        """Double door, the leaves turned inwards."""
        f = .035; self.q([(x0 - f, y0, z), (x1 + f, y0, z), (x1 + f, y1 + f, z), (x0 - f, y1 + f, z)], '#d9b878', .9); self.q([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], DARK, .8); w = (x1 - x0) / 2; a = np.radians(open_)
        for h, d in ((x0, 1), (x1, -1)):
            P = lambda u, v: (h + d * w * u * np.cos(a), y0 + (y1 - y0) * v, z + w * u * np.sin(a)); o = self.q([P(0, 0), P(1, 0), P(1, 1), P(0, 1)], c, .8)
            for v0, v1 in ((.06, .30), (.36, .60), (.66, .94)): self.q([P(.14, v0), P(.86, v0), P(.86, v1), P(.14, v1)], '#7c281b', .5)
            for v in (.03, .33, .63, .97): [self.s.dot(self.p(*P(u, v)), .0062, OCHRE) for u in np.linspace(.12, .88, 5)]
            if d * self.light < 0: self.shade(o, 1.1, '#3a1a12')
        self.q([(x0 - f * 2, y1 + f, z), (x1 + f * 2, y1 + f, z), (x1 + f * 2.6, y1 + f * 2.2, z), (x0 - f * 2.6, y1 + f * 2.2, z)], CREAM, .8)

    def window(self, x0, x1, y0, y1, z=0., open_=62, c='#8a4a2a', shutters=True):
        self.q([(x0 - .02, y0 - .02, z), (x1 + .02, y0 - .02, z), (x1 + .02, y1 + .02, z), (x0 - .02, y1 + .02, z)], '#d9b878', .8); self.q([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], DARK, .7); w = (x1 - x0) / 2; a = np.radians(open_)
        if shutters:
            for h, d in ((x0, -1), (x1, 1)):
                P = lambda u, v: (h + d * w * u * np.cos(a), y0 + (y1 - y0) * v, z - w * u * np.sin(a)); o = self.q([P(0, 0), P(1, 0), P(1, 1), P(0, 1)], c, .7); [self.l(P(.1, v), P(.9, v), .5, '#e0c08a') for v in (.12, .5, .88)]
                if d * self.light > 0: self.shade(o, 1., '#3a1a12')

    def column(self, x, z, y0, y1, r, order='ionic', c='#f1e6ca'):
        (bx, by), (_, ty) = self.p(x, y0, z), self.p(x, y1, z); k = 1 / (1 + z / self.D); r *= k; h = ty - by; s = self.s; cap = (.075 if order == 'ionic' else .06) * h; foot = .030 * h if order == 'ionic' else 0; a, b = by + foot, ty - cap
        t = np.linspace(0, 1, 14); w = r * (1 - .15 * t - .02 * np.sin(np.pi * t) * -1); L = np.vstack([np.c_[bx - w, a + (b - a) * t], np.c_[bx + w, a + (b - a) * t][::-1]]); s.shape(L, c, .9, INK); g = -self.light
        for lo, al in ((.10, .16), (.42, .20), (.72, .24)): q = np.vstack([np.c_[bx + g * w * lo, a + (b - a) * t], np.c_[bx + g * w * .97, a + (b - a) * t][::-1]]); s.fill(q, '#7a5a34', al)
        for u in np.linspace(-.72, .72, 6): s.line(np.array([(bx + u * w[0], a), (bx + u * w[-1], b)]), .42, '#8f7347', .8, taper=(1, 1))
        if order == 'ionic':
            for i, (e, f) in enumerate(((1.42, .010), (1.26, .012), (1.12, .008))): y = by + sum((.010, .012, .008)[:i]) * h; s.shape([(bx - r * e, y), (bx + r * e, y), (bx + r * e, y + f * h), (bx - r * e, y + f * h)], c, .6, INK)
            e = r * 1.62; s.shape([(bx - e, b + cap * .30), (bx + e, b + cap * .30), (bx + e, b + cap * .72), (bx - e, b + cap * .72)], c, .7, INK); s.shape([(bx - e * .92, b + cap * .72), (bx + e * .92, b + cap * .72), (bx + e * .92, ty), (bx - e * .92, ty)], c, .7, INK)
            for d in (-1, 1): q = np.array([bx + d * e * .86, b + cap * .34]); s.dot(q, cap * .40, INK); s.dot(q, cap * .34, c); u = np.linspace(0, 9.5, 40); s.line(np.c_[q[0] + d * cap * .30 * (1 - u / 11) * np.cos(u), q[1] + cap * .30 * (1 - u / 11) * np.sin(u)], .5, INK)
        else: s.shape(C([(bx - w[-1], b), (bx - r * 1.5, b + cap * .45), (bx + r * 1.5, b + cap * .45), (bx + w[-1], b), (bx - w[-1], b)], 24), c, .8, INK); s.shape([(bx - r * 1.6, b + cap * .45), (bx + r * 1.6, b + cap * .45), (bx + r * 1.6, ty), (bx - r * 1.6, ty)], c, .8, INK)

    def beam(self, x0, x1, y, z, h, out=.03, teeth=True, frieze=BLUE, end=None):
        """Architrave, painted band, dentils and cornice; end: the depth of a side that shows (x, z1)."""
        for i, (a, b, c, o) in enumerate(((0, .34, CREAM, 0), (.34, .62, frieze, 0), (.62, .76, CREAM, .3), (.76, 1., CREAM, 1.))):
            if end: x, z1 = end; q = self.q([(x + np.sign(x - (x0 + x1) / 2) * out * o, y + a * h, z - out * o), (x, y + a * h, z1), (x, y + b * h, z1), (x + np.sign(x - (x0 + x1) / 2) * out * o, y + b * h, z - out * o)], c, .7); self.shade(q, .9)
            self.q([(x0 - out * o, y + a * h, z - out * o), (x1 + out * o, y + a * h, z - out * o), (x1 + out * o, y + b * h, z - out * o), (x0 - out * o, y + b * h, z - out * o)], c, .8)
        self.l((x0, y + .17 * h, z), (x1, y + .17 * h, z), .4, '#a98d60')
        if teeth: [self.q([(x, y + .64 * h, z), (x + .016, y + .64 * h, z), (x + .016, y + .75 * h, z), (x, y + .75 * h, z)], RED, .3) for x in np.arange(x0 + .01, x1 - .016, .036)]
        for x in np.arange(x0 + .05, x1 - .02, .10): m = np.array(self.p(x, y + .48 * h, z)); self.s.dot(m, .085 * h, OCHRE)

    def gable(self, x0, x1, y, z, rise, tiles='#b5603a', out=.05, field=BLUE):
        m = (x0 + x1) / 2; self.q([(x0 - out, y, z), (x1 + out, y, z), (m, y + rise, z)], CREAM, 1.); self.q([(x0 + .09, y + .022, z), (x1 - .09, y + .022, z), (m, y + rise - .042, z)], field, .6)
        for a, b in (((x0 - out, y, z), (m, y + rise, z)), ((m, y + rise, z), (x1 + out, y, z))): self.l(a, b, 3.2, INK); self.l(a, b, 2.0, tiles)
        for x, yy, k in ((m, y + rise, 1.3), (x0 - out, y, 1.), (x1 + out, y, 1.)): X, Y = self.p(x, yy, z); self.palmette(X, Y, .045 * k)
    def palmette(self, x, y, h, c=RED):
        for a in np.radians([90, 58, 122, 28, 152]): u = np.array([np.cos(a), np.sin(a)]); v = np.array([-u[1], u[0]]); b = np.array([x, y + h * .18]); L = h * (1. - .16 * abs(np.cos(a))); self.s.shape(C(np.array([b, b + u * L * .6 + v * h * .15, b + u * L, b + u * L * .6 - v * h * .15, b]), 18), c, .45, INK)

    def steps(self, x0, x1, y1, n=3, dz=.10, c=CREAM):
        """Steps towards the viewer, from y1 down to the ground."""
        for i in range(n): a, b = y1 * (n - i) / n, y1 * (n - 1 - i) / n; z = -dz * i; self.q([(x0, a, z), (x1, a, z), (x1, a, z - dz * 0.02), (x0, a, z - dz * .02)], c, .5); self.q([(x0, b, z), (x1, b, z), (x1, a, z), (x0, a, z)], c, .7); self.q([(x0, b, z), (x1, b, z), (x1, b, z - dz), (x0, b, z - dz)], '#dcc697', .6)


def boards(s, w, y, c='#c79a5e'):
    """The stage floor: planks that run away from the viewer."""
    s.fill(np.array([(-.02, -.02), (w + .02, -.02), (w + .02, y), (-.02, y)]), c)
    for i in range(int(w / .11) + 1): x = i * .11; s.line(np.array([(x + (x - w / 2) * .16, -.02), (x, y)]), .5, '#7d5732', .8, taper=(1, 1))
    s.line(np.array([(-.02, y), (w + .02, y)]), 1., INK, taper=(1, 1))
