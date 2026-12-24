"""The floors of the city, each its own design. Sizes in metres; x right, y towards the door.

What the ground gives. Corinth, Centaur Bath, last quarter of the fifth century: a wheel with its
quarters in turn white and black, rings of triangles, meander and waves, and in the corners a centaur
after a spotted cat and a donkey, white on black, inner lines in black, a few red and tan pebbles
scattered in the ground (Williams and Fisher, Hesperia 45, 1976; Dunbabin 1999, 5-6). Olynthos and
Sikyon, about 400 and after: griffins, Nereids, Bellerophon, vine and palmette. In Athens itself such
floors are known only from the fourth century (Agora XIV, 1972, 180-182). That these rooms had them in
406, and every picture here, is OUR CONJECTURE.

A finished floor is put together in src/arch/floor-work.js: a picture (here), one or two borders
from the sheets BANDS, a plain field without end up to the platform or the wall (lay.py, TILES), and a
panel from the sheet PANELS in each doorway. So one set fits a room of any size.
"""
import os
import cv2
import numpy as np
import figures as F
from lay import Drawing, circle
from ornament import *

DESIGNS = {}


def floor(f):
    DESIGNS[f.__name__.replace('_', '-')] = f
    return f


def bands(d, x0, y0, x1, y1, w, fn, corner=None, **k):
    strips, corners = frame(x0, y0, x1, y1, w)
    for s in strips:
        fn(d, s, **k)
    if corner:
        for c in corners:
            corner(np.array(c), w)


def cornice(d, w, h, edge=.10, kind='plain', line='white'):
    """Coarse pebbles outside, then a broad pale line; returns the half sizes left inside."""
    d.rect(-w / 2, -h / 2, w / 2, h / 2, kind, .017)
    a, b = w / 2 - edge, h / 2 - edge
    d.rect(-a, -b, a, b, line, .0125)
    return a - .045, b - .045


def field(d, a, b, kind='dark', size=None):
    d.rect(-a, -b, a, b, kind, size)


def spatter(d, share=.010):
    """Corinth: a few red and tan pebbles scattered at random in the black ground."""
    d.scatter('dark', 'red', share); d.scatter('dark', 'tan', share)
    return d


def ground(d, pts, kind='tan', size=.011):
    d.row(spline(pts, n=10), kind, size)


# ---- the houses that can be entered ----
@floor
def nikias_griffins():
    """Two griffins and a stag, meander and waves about them. Dining portico of the rich house."""
    d = Drawing(4.8, 1.72)
    a, b = cornice(d, 4.8, 1.72, .07)
    field(d, a, b)
    bands(d, -a, -b, a, b, .165, meander, corner=lambda c, w: (d.disc(c, w * .40, 'white'), d.disc(c, w * .30, 'dark'), star(d, c, w * .30, 4, 'white', 'red', .42)))
    a, b = a - .185, b - .185
    d.rect(-a, -b, a, b, 'red', .0115); a, b = a - .026, b - .026; field(d, a, b)
    F.griffin(F.Fig(d, (-1.05, .10), .80))
    F.griffin(F.Fig(d, (1.12, .10), .80, flip=True))
    F.stag(F.Fig(d, (.06, .13), .70))
    for x in (-1.83, 1.86):
        palmette(d, (x, .30), -np.pi / 2, .40, 'white', 'red', 9)
        d.row(np.array([(x - .13, .36), (x + .13, .36)]), 'ochre', .011)
    ground(d, [(-1.60, .475), (-.9, .465), (-.2, .48), (.5, .465), (1.60, .475)])
    for x in (-.52, .60):
        leaf(d, (x, .47), (x - .05, .36), .016, 'grey'); leaf(d, (x + .01, .47), (x + .06, .35), .016, 'grey'); leaf(d, (x, .47), (x + .01, .32), .014, 'grey')
    return spatter(d)


@floor
def nikias_nereid():
    """Threshold: a daughter of Nereus on a sea-horse, dolphins before and behind."""
    d = Drawing(2.9, .92)
    a, b = cornice(d, 2.9, .92, .05)
    field(d, a, b)
    for s in (Strip((-a, -b), 0, 2 * a, .10, False), Strip((-a, b), 0, 2 * a, .10, True)):
        wave(d, s, 'white', 1.35)
    F.seahorse(F.Fig(d, (.0, .115), .46))
    F.dolphin(F.Fig(d, (-.93, .02), .56, turn=-.12)); F.dolphin(F.Fig(d, (.93, .02), .56, turn=.10))
    return spatter(d, .008)


@floor
def choregos_vine():
    """Dionysos' cup between vines, a leopard and an ivy border. House of the sponsor of a chorus."""
    d = Drawing(4.8, 1.72)
    a, b = cornice(d, 4.8, 1.72, .07)
    field(d, a, b)
    bands(d, -a, -b, a, b, .185, ivy, corner=lambda c, w: rosette(d, c, w * .42, 'white', 'red', 6))
    a, b = a - .20, b - .20
    d.rect(-a, -b, a, b, 'white', .0115); a, b = a - .022, b - .022; field(d, a, b)
    F.kantharos(F.Fig(d, (0, .16), .84))
    F.leopard(F.Fig(d, (-1.30, .16), .74)); F.leopard(F.Fig(d, (1.30, .16), .74, flip=True))
    for m in (-1, 1):
        vine(d, [(m * .36, .48), (m * .44, .16), (m * .52, -.16), (m * .80, -.34), (m * 1.15, -.26), (m * 1.50, -.36), (m * 1.98, -.28)],
             [(.16, -m, .10, .085), (.34, m, .10, .085), (.47, -m, .085, .080), (.60, m, .10, .085), (.80, -m, .075, .070), (.97, m, .11, .080)],
             [(.30, -m, .11, .075), (.70, m, .11, .060), (.88, m, .13, .070)])
    ground(d, [(-1.98, .50), (-1.0, .49), (0, .50), (1.0, .49), (1.98, .50)])
    return spatter(d)


def vineleaf(d, c, r, kind='white', ang=-np.pi / 2):
    """Five pointed lobes about a notch where the stalk comes in; ang: where the middle lobe points."""
    c = np.array(c, float)
    lobes = [(0, 1.0), (.42, .62), (.62, .60), (1.05, .94), (1.42, .60), (1.62, .56), (2.05, .80), (2.55, .62), (2.90, .22)]
    out = [(a, q) for a, q in lobes[::-1]] + [(-a, q) for a, q in lobes[1:]]
    p = []
    for k, (a, q) in enumerate(out):
        p.append((c[0] + np.cos(ang + a) * r * q, c[1] + np.sin(ang + a) * r * q, 1))
    d.fill(np.array([t[:2] for t in p]), kind, .0100)
    base = c - np.array([np.cos(ang), np.sin(ang)]) * r * .20
    for a, q in ((0, .72), (1.05, .62), (-1.05, .62)):
        d.row(np.array([base, c + np.array([np.cos(ang + a), np.sin(ang + a)]) * r * q]), 'line', .0075)


def vine(d, pts, leaves, fruit=(), kind='white', size=.0120):
    """A stem with its leaves on stalks. leaves: (place along the stem 0..1, side, distance, radius); fruit the same."""
    stem = spline(pts, n=16); d.row(stem, 'ochre', size)
    for kind_, items in (('leaf', leaves), ('grapes', fruit)):
        for t, side, far, r in items:
            i = min(len(stem) - 2, max(1, int(t * (len(stem) - 1)))); u = stem[i + 1] - stem[i - 1]; u /= np.hypot(*u); n = np.array([-u[1], u[0]]) * side
            c = stem[i] + n * far + u * far * .35
            if kind_ == 'leaf':
                g = c - stem[i]; g /= np.hypot(*g); d.row(np.array([stem[i], c - g * r * .2]), 'ochre', .0090); vineleaf(d, c, r, kind, np.arctan2(g[1], g[0]))
            else:
                d.row(np.array([stem[i], c + [0, -r * .3]]), 'ochre', .0090); grapes(d, c, r)


def grapes(d, c, r):
    for j, n in enumerate((3, 4, 3, 2, 1)):
        for i in range(n):
            d.row(np.array([(c[0] + (i - (n - 1) / 2) * r * .46 - .004, c[1] + j * r * .42), (c[0] + (i - (n - 1) / 2) * r * .46 + .008, c[1] + j * r * .42)]), 'red', .0125)


# ---- dining rooms of the healing sanctuary ----
def square(d, w, border=None):
    return cornice(d, w, w, .06)


@floor
def asklepios_snake():
    d = Drawing(2.9, 2.9)
    a, b = square(d, 2.9)
    field(d, a, b)
    bands(d, -a, -b, a, b, .20, wave, corner=lambda c, w: star(d, c, w * .42, 4, 'white', 'ochre'))
    d.disc((0, 0), 1.10, 'white'); d.disc((0, 0), 1.075, 'dark')
    laurel(d, Ring((0, 0), .86, 1.06), 'white', 'red')
    d.row(circle((0, 0), .845), 'white', .0125, True); d.row(circle((0, 0), .825), 'red', .0115, True)
    F.snake(F.Fig(d, (.25, .10), .92))
    for x in (-1, 1):
        for y in (-1, 1):
            palmette(d, (x * 1.06, y * 1.06), np.arctan2(-y, -x), .27, 'white', 'red', 7)
    return spatter(d)


@floor
def asklepios_hounds():
    """The hound that guarded the god as a child, twice about a hare, in a square turned on its point."""
    d = Drawing(2.9, 2.9)
    a, b = square(d, 2.9)
    field(d, a, b)
    bands(d, -a, -b, a, b, .19, meander, corner=lambda c, w: rosette(d, c, w * .44, 'white', 'ochre', 8))
    a -= .21
    d.rect(-a, -a, a, a, 'white', .012); a -= .024; field(d, a, a)
    r = a * .985
    d.fill([(0, -r), (r, 0), (0, r), (-r, 0)], 'white', .0115); r -= .036; d.fill([(0, -r), (r, 0), (0, r), (-r, 0)], 'dark')
    r -= .035; d.fill([(0, -r), (r, 0), (0, r), (-r, 0)], 'red', .0115); r -= .030; d.fill([(0, -r), (r, 0), (0, r), (-r, 0)], 'dark')
    F.hound(F.Fig(d, (-.02, -.25), .76)); F.hare(F.Fig(d, (.02, .11), .46, flip=True)); F.hound(F.Fig(d, (0, .43), .60, flip=True), 'ochre')
    for x in (-1, 1):
        for y in (-1, 1):
            lotus(d, (x * a * .93, y * a * .93), np.arctan2(-y, -x), .42, 'white', 'red')
            p = np.array([x * a * .80, y * a * .80])
            tendril(d, p, np.arctan2(-y, -x) + 1.2, .085, 1.2, 1, flower=('white', .034, 'red')); tendril(d, p, np.arctan2(-y, -x) - 1.2, .085, 1.2, -1, flower=('white', .034, 'red'))
    return spatter(d)


@floor
def asklepios_cock():
    """The cock that the healed owe the god (Plato, Phaedo 118a)."""
    d = Drawing(2.9, 2.9)
    a, b = square(d, 2.9)
    field(d, a, b)
    bands(d, -a, -b, a, b, .21, anthemion, corner=lambda c, w: rosette(d, c, w * .42, 'white', 'red', 6))
    d.disc((0, 0), 1.08, 'white'); d.disc((0, 0), 1.05, 'dark')
    guilloche(d, Ring((0, 0), .83, 1.03), 'white', 'ochre')
    d.disc((0, 0), .815, 'white'); d.disc((0, 0), .79, 'dark')
    F.cock(F.Fig(d, (.06, .12), 1.18))
    ground(d, [(-.66, .53), (0, .535), (.66, .53)])
    for x in (-1, 1):
        for y in (-1, 1):
            star(d, (x * .97, y * .97), .15, 8, 'white', 'red')
    return spatter(d)


@floor
def asklepios_star():
    d = Drawing(2.9, 2.9)
    a, b = square(d, 2.9)
    field(d, a, b)
    bands(d, -a, -b, a, b, .13, triangles, corner=lambda c, w: d.disc(c, w * .34, 'red'))
    d.disc((0, 0), 1.20, 'white'); d.disc((0, 0), 1.175, 'dark')
    wave(d, Ring((0, 0), .98, 1.16)); d.disc((0, 0), .965, 'red', .0115); d.disc((0, 0), .94, 'dark')
    tongues(d, Ring((0, 0), .77, .925), ('white', 'grey')); d.disc((0, 0), .765, 'white'); d.disc((0, 0), .74, 'dark')
    star(d, (0, 0), .72, 16, 'white', 'ochre', .52); star(d, (0, 0), .46, 8, 'white', 'red', .44, np.pi / 8)
    d.disc((0, 0), .13, 'dark'); rosette(d, (0, 0), .125, 'white', 'ochre', 8)
    for x in (-1, 1):
        for y in (-1, 1):
            palmette(d, (x * 1.13, y * 1.13), np.arctan2(-y, -x), .26, 'white', 'red', 7, False)
    return spatter(d)


# ---- public dining ----
# ---- houses about the market ----
@floor
def palaistra_cocks():
    """Two fighting cocks and the palm of victory, in the shaded walk of a wrestling ground."""
    d = Drawing(2.8, 1.5)
    a, b = cornice(d, 2.8, 1.5, .06)
    field(d, a, b)
    bands(d, -a, -b, a, b, .15, meander, corner=lambda c, w: d.disc(c, w * .32, 'red'))
    a, b = a - .165, b - .165
    d.rect(-a, -b, a, b, 'white', .0115); a, b = a - .022, b - .022; field(d, a, b)
    F.cock(F.Fig(d, (-.46, .12), .92)); F.cock(F.Fig(d, (.46, .12), .92, flip=True), 'white')
    d.row(np.array([(0, .44), (0, -.12)]), 'ochre', .0125)
    for i in range(6):
        for m in (-1, 1):
            leaf(d, (0, -.10 + .055 * i), (m * (.05 + .016 * i), -.36 + .085 * i), .012, 'grey')
    leaf(d, (0, -.10), (0, -.42), .013, 'grey')
    ground(d, [(-1.05, .445), (0, .44), (1.05, .445)])
    return spatter(d)


# ---- houses C and D by the market ----
def ring(d, r, w, kind='white', c=(0, 0), under='dark'):
    d.disc(c, r, kind, .0118); d.disc(c, r - w, under)


@floor
def house_sphinxes():
    """Two sphinxes on either side of a palmette, inside a plait."""
    W, H = 2.72, 1.94
    d = Drawing(W, H)
    d.rect(-W / 2, -H / 2, W / 2, H / 2, 'white', .0120); a, b = W / 2 - .032, H / 2 - .032; field(d, a, b)
    bands(d, -a, -b, a, b, .19, guilloche, corner=lambda c, w: star(d, c, w * .42, 4, 'white', 'red'))
    a, b = a - .205, b - .205
    d.rect(-a, -b, a, b, 'white', .0115); a, b = a - .022, b - .022; field(d, a, b)
    F.sphinx(F.Fig(d, (-.530, .262), .95)); F.sphinx(F.Fig(d, (.530, .262), .95, flip=True))
    palmette(d, (0, .16), -np.pi / 2, .44, 'white', 'red', 9)
    d.row(np.array([(0, .24), (0, .655)]), 'ochre', .013)
    for m in (-1, 1):
        for y, x, up, k in ((.40, .135, .085, 'white'), (.50, .165, .070, 'grey'), (.61, .175, .045, 'white')):
            leaf(d, (m * .012, y), (m * x, y - up), .022, k, 'line')
    ground(d, [(-1.06, .672), (0, .665), (1.06, .672)])
    for x in (-.80, 0, .80):
        rosette(d, (x, -b + .10), .070, 'white', ('ochre', 'red')[x == 0], 6)
    return spatter(d)


@floor
def corinth_wheel():
    """After the floor of the Centaur Bath at Corinth: wheel, triangles, meander, waves, and in the corners a
    centaur after a spotted cat, a hound after a stag."""
    d = Drawing(2.60, 2.60)
    d.rect(-1.3, -1.3, 1.3, 1.3, 'white', .0120); field(d, 1.268, 1.268)
    k = 1.02; c = (0., 0.)
    d.disc(c, 1.02 * k, 'white'); d.disc(c, .99 * k, 'dark'); wave(d, Ring(c, .81 * k, .975 * k))
    d.disc(c, .80 * k, 'dark'); meander(d, Ring(c, .59 * k, .775 * k)); d.disc(c, .575 * k, 'white'); d.disc(c, .55 * k, 'dark')
    triangles(d, Ring(c, .43 * k, .54 * k)); d.disc(c, .425 * k, 'dark'); wheel(d, c, .40 * k)
    F.centaur(F.Fig(d, (-.945, -.945), .325, turn=-.785, size=.0086)); F.leopard(F.Fig(d, (.970, -.970), .41, turn=.785, size=.0086))
    F.stag(F.Fig(d, (-.955, .955), .36, flip=True, turn=.785, size=.0086)); F.hound(F.Fig(d, (.965, .965), .41, flip=True, turn=-.785, size=.0086))
    return spatter(d, .016)


# ---- public dining ----
@floor
def stoa_wheel():
    """Dark on pale, plain and strong: the magistrates' dining room in the South Stoa."""
    d = Drawing(2.8, 2.8, 'white', .014)
    d.rect(-1.4, -1.4, 1.4, 1.4, 'dark', .0125); d.rect(-1.365, -1.365, 1.365, 1.365, 'white', .014)
    bands(d, -1.30, -1.30, 1.30, 1.30, .20, meander, corner=lambda c, w: wheel(d, c, w * .40, 4, 'dark', True, None), kind='dark')
    d.disc((0, 0), 1.02, 'dark', .0125); d.disc((0, 0), .99, 'white'); wave(d, Ring((0, 0), .80, .97), 'dark')
    d.disc((0, 0), .79, 'red', .0115); d.disc((0, 0), .765, 'white')
    triangles(d, Ring((0, 0), .61, .73), 'dark'); d.disc((0, 0), .60, 'dark', .0125); d.disc((0, 0), .57, 'white')
    for i in range(0, 8, 2):
        t = np.linspace(i * tau / 8, (i + 1) * tau / 8, 16)
        d.fill(np.concatenate([[(0, 0)], .57 * np.stack([np.cos(t), np.sin(t)], 1)]), 'dark')
    d.disc((0, 0), .15, 'white'); d.disc((0, 0), .125, 'red'); d.disc((0, 0), .05, 'ochre')
    d.scatter('white', 'tan', .02); d.scatter('white', 'rose', .015)
    return d


# ---- three sets for the large houses (src/city/floor-sets.js) ----
@floor
def grand_hunt():
    """Seven couches. Two hunters and a lion in the middle; round them, feet outward, the beasts that run and the hounds."""
    import posed as Q
    h = 1.50; d = Drawing(2 * h, 2 * h)
    d.rect(-h, -h, h, h, 'white', .0125); field(d, h - .028, h - .028)
    ring(d, h - .055, .030); ring(d, h - .100, .013, 'red')
    n = 8; r = 1.165
    for i in range(n):
        a = i * tau / n - np.pi / 2; q = r + (.040 if i in (0, 4) else 0); at = (np.cos(a) * q, np.sin(a) * q)
        fig, k = ((F.stag, .47), (F.hound, .58), (F.boar, .57), (F.hound, .58), (F.leopard, .54), (F.hare, .58), (F.griffin, .50), (F.hound, .58))[i]
        fig(F.Fig(d, at, k, turn=a - np.pi / 2, size=.0088), *(('ochre',) if i == 3 else ()))
    ring(d, .930, .026); ring(d, .896, .013, 'ochre')
    ground(d, [(-.74, .400), (-.2, .412), (.25, .406), (.74, .398)], 'tan')
    F.lion(F.Fig(d, (-.02, .168), .57, size=.0088))
    d.own = np.zeros((d.H, d.W), bool)
    for spec, x, flip in Q.hunters():
        Q.lay_figure(d, Q.FG.figure(**spec)[0], (x, .398), .70, flip=flip, size=.0088)
    for x, y in ((.0, -.64), (.0, .64), (-.24, -.50), (.24, -.50)):
        rosette(d, (x, y), .070, 'white', 'red', 6)
    for x in (-1, 1):
        for y in (-1, 1):
            palmette(d, (x * 1.20, y * 1.20), np.arctan2(y, x), .30, 'white', 'red', 7, False)
    return spatter(d)


@floor
def grand_stag():
    """Eleven couches. A stag at bay between two hounds, read from the door; a band of flowers; four strips of
    running beasts, each with its feet to the couches it is seen from."""
    d = Drawing(3.08, 3.08)
    d.rect(-1.54, -1.54, 1.54, 1.54, 'white', .0120); field(d, 1.508, 1.508)
    for i in range(4):
        a = i * tau / 4; c, s = np.cos(a), np.sin(a); T = lambda x, y: (x * c - y * s, x * s + y * c)
        line = [(F.hound, -.80, .50), (F.hare, .0, .50), (F.hound, .78, .50)] if i % 2 == 0 else [(F.leopard, -.80, .47), (F.boar, .0, .52), (F.stag, .80, .41)]
        for fig, x, k in line:
            fig(F.Fig(d, T(x, 1.29 + (.045 if fig is F.stag else 0)), k, turn=a, size=.0090), *(('ochre',) if (fig is F.hound and x > 0) else ()))
        rosette(d, T(-1.29, 1.29), .155, 'white', 'red', 8)
    a = 1.075
    d.rect(-a, -a, a, a, 'white', .0118); field(d, a - .024, a - .024)
    bands(d, -a + .03, -a + .03, a - .03, a - .03, .245, anthemion, corner=lambda c, w: star(d, c, w * .40, 8, 'white', 'ochre'))
    a = .775
    d.rect(-a, -a, a, a, 'red', .0115); field(d, a - .018, a - .018)
    F.stag(F.Fig(d, (.04, .215), .72)); F.hound(F.Fig(d, (-.34, .525), .46, size=.0088)); F.hound(F.Fig(d, (.40, .535), .43, flip=True, size=.0088), 'ochre')
    ground(d, [(-.70, .695), (0, .70), (.70, .695)])
    # A plane tree: trunk, two boughs, leaves in three colours.
    d.fill(thick(spline([(-.56, .69), (-.50, .30), (-.52, .02), (-.44, -.24), (-.50, -.46)], n=10), .040), 'ochre', .0105)
    d.fill(thick(spline([(-.47, -.20), (-.30, -.36), (-.06, -.42)], n=10), .024), 'ochre', .0100)
    d.fill(thick(spline([(-.47, -.34), (-.60, -.50), (-.66, -.62)], n=10), .022), 'ochre', .0100)
    for i, (x, y, t) in enumerate(((-.64, -.66, -2.2), (-.52, -.60, -1.4), (-.40, -.62, -1.2), (-.30, -.48, -1.9), (-.18, -.52, -1.3), (-.05, -.53, -1.6), (.03, -.40, -.2), (-.28, -.63, -1.0), (-.66, -.46, 2.6), (-.14, -.30, 1.2), (-.38, -.34, -.9), (-.60, -.32, 2.4))):
        vineleaf(d, (x, y), .074, ('white', 'grey', 'white')[i % 3], t)
    for x, y in ((.40, -.58), (.60, -.40)):
        star(d, (x, y), .06, 8, 'white', 'red')
    return spatter(d)


@floor
def grand_star():
    """Seven couches. The sun with sixteen rays, waves, four pairs of dolphins about a palmette in the corners."""
    d = Drawing(2.36, 2.36)
    d.rect(-1.18, -1.18, 1.18, 1.18, 'white', .0120); field(d, 1.148, 1.148)
    ring(d, 1.120, .028); wave(d, Ring((0, 0), .925, 1.082)); ring(d, .915, .014, 'red')
    tongues(d, Ring((0, 0), .745, .885), ('white', 'grey')); ring(d, .735, .026)
    star(d, (0, 0), .685, 16, 'white', 'ochre', .50); star(d, (0, 0), .43, 8, 'white', 'red', .44, np.pi / 8)
    d.disc((0, 0), .125, 'dark'); rosette(d, (0, 0), .118, 'white', 'ochre', 8)
    for i in range(16):
        t = (i + .5) * tau / 16; d.disc((np.cos(t) * .56, np.sin(t) * .56), .016, 'white')
    for x in (-1, 1):
        for y in (-1, 1):
            t = np.arctan2(y, x); u, v = np.array([np.cos(t), np.sin(t)]), np.array([-np.sin(t), np.cos(t)])
            palmette(d, u * 1.255, t, .30, 'white', 'red', 7, False)
    return spatter(d)


@floor
def grand_bellerophon():
    """Eleven couches, the house of Kallias. Bellerophon over the Chimaira in a round field, read from the door;
    about it a revel of sixteen, four to a side, each with the feet to the couches it is seen from."""
    import posed as Q
    h = 1.72; d = Drawing(2 * h, 2 * h)
    d.rect(-h, -h, h, h, 'white', .0125); field(d, h - .026, h - .026, size=.0145)
    d.rect(-h + .052, -h + .052, h - .052, h - .052, 'red', .0115); field(d, h - .068, h - .068, size=.0145)
    a = 1.035
    for i, side in enumerate(Q.company()):
        t = i * tau / 4; c, s = np.cos(t), np.sin(t); T = lambda x, y: (x * c - y * s, x * s + y * c)
        d.fill([T(-a - .02, h - .125), T(a + .02, h - .125), T(a + .02, h - .110), T(-a - .02, h - .110)], 'ochre', .0115)
        for j, (spec, hair) in enumerate(side):
            print('   ', i, j, flush=True); Q.lay_figure(d, Q.FG.figure(**spec)[0], T((j - 1.5) * .515, h - .135), .545, turn=t, hair=hair, gap=.0165, size=.0086, line=.0054)
        F.kantharos(F.Fig(d, T(-(h - .37), h - .37 + .06), .42, turn=t + tau / 8, kind='ochre'))
        ivy_ = [T(-(h - .37) + x, h - .37 + y) for x, y in ((-.24, -.16), (-.25, .10), (.16, .24), (-.10, .25))]
        for k, q in enumerate(ivy_): ivyleaf(d, q, t + k * 1.3, .045, 'white')
    d.rect(-a, -a, a, a, 'white', .0122); field(d, a - .024, a - .024)
    ring(d, 1.0, .018); wave(d, Ring((0, 0), .892, .972)); ring(d, .885, .016, 'red')
    for x in (-1, 1):
        for y in (-1, 1):
            palmette(d, (x * .775, y * .775), np.arctan2(y, x), .24, 'white', 'red', 7, False)
    ground(d, [(-.50, .700), (-.1, .712), (.2, .704), (.50, .696)], 'tan')
    F.chimaira(F.Fig(d, (.02, .415), .66, size=.0090))
    d.own = np.zeros((d.H, d.W), bool); Q.lay_figure(d, Q.bellerophon(), (.18, .185), .68, size=.0088)
    return spatter(d, .006)


@floor
def grand_dionysos():
    """DRAFT, laid nowhere. Eleven couches, the house of Kallias. Dionysos drives his car behind two leopards under a vine; about him his
    company of sixteen, four to a side, feet to the couches. After the Villa of Good Fortune at Olynthos, before 348 BCE
    (Robinson, Olynthus VIII, 1938), where the god drives so among maenads; for the Athens of 406 it is our conjecture."""
    import posed as Q
    h = 1.72; d = Drawing(2 * h, 2 * h)
    d.rect(-h, -h, h, h, 'white', .0125); field(d, h - .026, h - .026, size=.0145)
    d.rect(-h + .052, -h + .052, h - .052, h - .052, 'red', .0115); field(d, h - .068, h - .068, size=.0145)
    a = 1.035
    for i, side in enumerate([] if os.environ.get('CENTRE') else Q.thiasos()):
        t = i * tau / 4; c, s = np.cos(t), np.sin(t); T = lambda x, y: (x * c - y * s, x * s + y * c)
        d.fill([T(-a - .02, h - .125), T(a + .02, h - .125), T(a + .02, h - .110), T(-a - .02, h - .110)], 'ochre', .0115)
        for j, (spec, look) in enumerate(side):
            print('   ', i, j, flush=True); Q.lay_figure(d, Q.FG.figure(**spec)[0], T((j - 1.5) * .515, h - .135), .545, turn=t, gap=.0165, size=.0086, line=.0054, **look)
        q = np.array(T(-(h - .37), h - .37)); u = t + 3 * tau / 8
        for k, o in enumerate((-.9, 0, .9)): vineleaf(d, q + np.array([np.cos(u + o), np.sin(u + o)]) * .150, .118, ('white', 'ochre', 'white')[k], u + o)
        grapes(d, q + np.array([0, -.03]), .085)
    d.rect(-a, -a, a, a, 'white', .0122); field(d, a - .024, a - .024)
    b = a - .034; bands(d, -b, -b, b, b, .095, wave, corner=lambda c, w: rosette(d, c, w * .42, 'white', 'red', 6))
    b -= .105; d.rect(-b, -b, b, b, 'red', .0115); field(d, b - .016, b - .016)
    vine(d, [(-.86, .46), (-.83, .10), (-.80, -.28), (-.70, -.60), (-.42, -.70), (-.10, -.64), (.20, -.72), (.50, -.64), (.80, -.70)],
         [(.10, 1, .075, .062), (.22, -1, .070, .062), (.33, 1, .080, .070), (.45, -1, .085, .078), (.55, 1, .080, .074), (.64, -1, .080, .074), (.73, 1, .085, .078), (.82, -1, .080, .074), (.91, 1, .080, .074), (.985, -1, .070, .066)],
         [(.50, 1, .085, .068), (.68, 1, .085, .074), (.87, 1, .085, .070)], size=.0135)
    g = .490; ground(d, [(-.86, g), (-.3, g + .008), (.3, g), (.86, g + .004)], 'tan', .012)
    k = .62
    f = F.Fig(d, (.485, g - .278), k, size=.0088, kind='tan'); F.leopard(f)
    f = F.Fig(d, (.420, g - .238), k, size=.0088); F.leopard(f)
    for dx, dy in ((0, 0),):
        f.line((.345, .285), (.385, .215), (.440, .150), kind='red', size=.0105)
    d.own = np.zeros((d.H, d.W), bool); place = Q.lay_figure(d, Q.FG.figure(**Q.dionysos())[0], (-.445, g - .232), .70, size=.0088)['place']
    # The car: floor, curved breastwork with its rail, pole and yoke, wheel of four spokes.
    def put(p, kind, size=.0095, rim=True):
        m = d.mask(np.asarray(p, float)); k_ = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
        if rim: d.put((cv2.dilate(m.astype(np.uint8), k_) > 0) & ~m, 'line', .0085)
        d.put(m, kind, size)
    pole = spline([(-.26, g - .205), (-.10, g - .200), (.10, g - .30), (.30, g - .385), (.57, g - .375)], n=12); put(thick(pole, .011), 'ochre')
    body = spline([(-.655, g - .245), (-.640, g - .330), (-.560, g - .385), (-.440, g - .400), (-.315, g - .440), (-.245, g - .455), (-.225, g - .400), (-.235, g - .290), (-.260, g - .215), (-.450, g - .205), (-.640, g - .215)], True, n=8)
    put(body, 'red', .0092); d.row(np.vstack([body, body[:1]]), 'ochre', .0105)
    rosette(d, (-.415, g - .300), .058, 'white', 'ochre', 8)
    c = np.array([-.455, g - .165]); r = .160
    for i in range(4):
        t = i * tau / 8 + .32; e = np.array([np.cos(t), np.sin(t)]); put(thick(np.array([c - e * r, c + e * r]), .0095), 'ochre')
    ring_ = circle(c, r); d.row(np.vstack([ring_, ring_[:1]]), 'line', .032); d.row(np.vstack([ring_, ring_[:1]]), 'white', .0115); q = circle(c, r - .013); d.row(np.vstack([q, q[:1]]), 'ochre', .0105)
    d.disc(c, .030, 'line'); d.disc(c, .024, 'white'); d.disc(c, .010, 'red')
    return spatter(d, .006)


@floor
def exedra_swans():
    """Before the high chair of Kallias: two swans of Apollo about a lyre, in rings of waves, meander and rays. A great
    round of patterns in a plain pale floor, as in the bath at Corinth (Hesperia 45, 1976); the subject is our conjecture."""
    d = Drawing(3.0, 3.0, 'white', .0135)
    c = circle((0, 0), 1.47); d.fill(c, 'dark', .0130)
    tongues(d, Ring((0, 0), 1.285, 1.455), ('white', 'white')); ring(d, 1.262, .020); ring(d, 1.236, .012, 'red')
    meander(d, Ring((0, 0), 1.035, 1.210), 'white'); ring(d, 1.010, .018)
    wave(d, Ring((0, 0), .868, .982)); ring(d, .845, .014, 'ochre')
    ground(d, [(-.62, .395), (-.2, .408), (.2, .402), (.62, .394)], 'tan')
    for f in (False, True): F.swan(F.Fig(d, (.475 if f else -.475, .230), .64, flip=f, size=.0088))
    # A lyre of tortoise shell between them.
    for e in (-1, 1): d.fill(thick(spline([(e * .060, .245), (e * .125, .10), (e * .118, -.06), (e * .070, -.215), (e * .088, -.300)], n=10), .0135), 'ochre', .0088)
    d.fill(thick(np.array([(-.135, -.235), (.135, -.235)]), .0105), 'white', .0088)
    for k in range(5): d.row(np.array([(-.036 + .018 * k, -.222), (-.030 + .015 * k, .255)]), 'white', .0062)
    d.fill(spline([(-.105, .235), (0, .205), (.105, .235), (.118, .300), (.070, .365), (0, .385), (-.070, .365), (-.118, .300)], True, n=8), 'red', .0088)
    for x, y in ((0, .262), (-.052, .300), (.052, .300), (0, .335)): d.disc((x, y), .017, 'white')
    for x, y, r in ((0, -.52, .15), (-.27, -.62, .055), (.27, -.62, .055)): star(d, (x, y), r, 8, 'white', 'ochre')
    palmette(d, (0, .55), np.pi / 2, .20, 'white', 'red', 7)
    return spatter(d, .006)


@floor
def small_horsecock():
    """The small dining room of Kallias: the horse-cock at which Aristophanes laughs (Frogs 932-938), in a wreath of ivy.
    Seen on Attic cups of the sixth and fifth centuries; on a floor it is our conjecture."""
    h = 1.12; d = Drawing(2 * h, 2 * h)
    d.rect(-h, -h, h, h, 'white', .0125); field(d, h - .026, h - .026)
    ring(d, 1.05, .018); ivy(d, Ring((0, 0), .80, 1.02), 'white', 'ochre', 'red'); ring(d, .775, .016, 'ochre')
    for x in (-1, 1):
        for y in (-1, 1):
            palmette(d, (x * .86, y * .86), np.arctan2(y, x), .22, 'white', 'red', 5, False)
    ground(d, [(-.56, .470), (-.1, .482), (.2, .474), (.56, .466)], 'tan')
    F.horse_cock(F.Fig(d, (.0, .055), .97))
    return spatter(d, .008)


@floor
def bath_dolphins():
    """The washing room of a large house: laid to be sluiced down."""
    d = Drawing(2.2, 1.7, 'white', .014)
    d.rect(-1.1, -.85, 1.1, .85, 'white', .0135)
    for s in frame(-1.06, -.81, 1.06, .81, .15)[0]:
        wave(d, s, 'grey', 1.35)
    d.disc((0, 0), .57, 'grey', .012); d.disc((0, 0), .545, 'white', .0135)
    for i in range(3):
        a = i * tau / 3 - np.pi / 2
        F.dolphin(F.Fig(d, (np.cos(a) * .30, np.sin(a) * .30), .50, turn=a + np.pi / 2, kind='tan'), 'dark')
    rosette(d, (0, 0), .085, 'red', 'ochre', 6)
    d.scatter('white', 'tan', .03); d.scatter('white', 'rose', .02)
    return d


def entry(w, h, line='white'):
    d = Drawing(w, h)
    d.rect(-w / 2, -h / 2, w / 2, h / 2, line, .0120); a, b = w / 2 - .032, h / 2 - .032; field(d, a, b)
    return d, a, b


@floor
def entry_hare():
    """In the entrance: a hound after a hare, laurel about them."""
    d, a, b = entry(1.70, .92)
    bands(d, -a, -b, a, b, .13, laurel, corner=lambda c, w: d.disc(c, w * .30, 'red'))
    F.hound(F.Fig(d, (-.28, .005), .56, size=.0090)); F.hare(F.Fig(d, (.40, .05), .46, size=.0090))
    ground(d, [(-.68, .275), (0, .268), (.68, .275)])
    for x in (.09, .62, -.66):
        for u, v in ((-.045, .17), (.0, .21), (.045, .15)):
            leaf(d, (x, .268), (x + u, .268 - v * .7), .013, 'grey')
    return spatter(d)


@floor
def entry_owl():
    """In the entrance: the owl of the city between two sprays of olive."""
    d, a, b = entry(1.70, .92, 'white')
    F.owl(F.Fig(d, (.02, .01), .76))
    for m in (-1, 1):
        stem = spline([(m * .24, .30), (m * .40, .10), (m * .56, -.02), (m * .74, -.24)], n=12)
        d.row(stem, 'ochre', .0115)
        for i, q in enumerate(stem[4::4]):
            for s in (-1, 1):
                t = stem[min(len(stem) - 1, 4 + 4 * i + 1)] - q; t = t / np.hypot(*t); n = np.array([-t[1], t[0]]) * s
                leaf(d, q + n * .008, q + t * .085 + n * .085, .0165, ('white', 'grey')[(i + (s > 0)) % 2])
        for x, y in ((.36, .20), (.50, .085), (.66, -.04)):
            d.disc((m * x, y + .035), .0165, 'red', .0110)
    return spatter(d)


@floor
def entry_cup():
    """In the entrance: the cup of Dionysos and two vines."""
    d, a, b = entry(1.70, .92, 'white')
    for s in (Strip((-a, -b), 0, 2 * a, .075, False), Strip((-a, b), 0, 2 * a, .075, True)):
        triangles(d, s, 'white')
    F.kantharos(F.Fig(d, (0, .06), .56))
    for m in (-1, 1):
        vine(d, [(m * .20, .27), (m * .28, .05), (m * .40, -.10), (m * .54, -.04), (m * .66, -.12)],
             [(.22, m, .095, .075), (.46, m, .085, .075), (.66, -m, .095, .080), (.90, m, .085, .070)], [(.58, m, .15, .055), (.12, m, .10, .052)])
    return spatter(d)


# ---- carpets without end for anterooms: motif and ground repeat along both sides ----
@floor
def carpet_rosettes():
    d = Drawing(1.12, 1.12, wrap=(True, True))
    for i in range(2):
        for j in range(2):
            c = np.array([(i - .5) * .56, (j - .5) * .56])
            d.row(circle(c, .245), 'white', .0120, True)
            rosette(d, c, .195, 'white', ('red', 'ochre')[(i + j) % 2], (6, 8)[(i + j) % 2])
    for x in (-.56, 0, .56):
        for y in (-.56, 0, .56):
            star(d, (x, y), .082, 4, 'white', 'red')
    return spatter(d, .008)


@floor
def carpet_lozenges():
    d = Drawing(1.20, 1.08, wrap=(True, True))
    u, v = .40, .54
    for i in range(3):
        for j in range(2):
            c = np.array([(i - 1) * u, (j - .5) * v])
            for r, k in ((.93, 'white'), (.66, 'dark'), (.44, ('red', 'ochre')[(i + j) % 2])):
                d.fill(c + np.array([(-u / 2, 0), (0, -v / 2), (u / 2, 0), (0, v / 2)]) * r, k, .0115)
            d.disc(c, .012, 'white')
    for x in (-.6, -.2, .2, .6):
        for y in (-.54, 0, .54):
            rosette(d, (x, y), .060, 'white', 'red', 4, np.pi / 4)
    return spatter(d, .008)


@floor
def carpet_squares():
    """Dark and pale in turn, a star in every dark square, a cross of thin stones in the pale ones."""
    d = Drawing(1.12, 1.12, wrap=(True, True))
    for i in range(4):
        for j in range(4):
            c = np.array([(i - 1.5) * .28, (j - 1.5) * .28])
            if (i + j) % 2:
                d.rect(*(c - .140), *(c + .140), 'white', .0125)
                d.rect(*(c - .070), *(c + .070), ('red', 'ochre')[i % 2], .0110); d.rect(*(c - .050), *(c + .050), 'white', .0110)
            else:
                star(d, c, .108, 8, 'white', 'ochre', .40)
    return spatter(d, .008)


# ---- sheets: borders and door panels ----
BANDS, PANELS = {}, {}
T_ = 1.32                                  # length of a sheet of borders


def sheet(name, ground, line, rows):
    """rows: (name, width of the pattern, function, options, corner). Each border has a row of its own between two
    single lines, and a corner square on the shelf at the foot of the sheet."""
    m = .034                               # a line of stones and the joint beside it, on both sides
    H = sum(r[1] + 2 * m for r in rows)
    shelves, x, top = [], 0., 0.
    for r in rows:
        w = r[1] + 2 * m
        if x + w > T_:
            x, top = 0., top + max(q[2] for q in shelves if q[1] == top)
        shelves.append((x, top, w)); x += w
    foot = top + max(q[2] for q in shelves if q[1] == top)
    d = Drawing(T_, H + foot, ground, wrap=(True, False))
    y = -d.h / 2
    for (key, w, fn, opt, corner), (cx, cy, cw) in zip(rows, shelves):
        h = w + 2 * m
        d.rect(-T_ / 2, y, T_ / 2, y + h, ground)
        for q in (y + .008, y + h - .008):
            for k in (-1, 0, 1):
                d.row(np.array([(-T_ / 2 + k * T_, q), (T_ / 2 + k * T_, q)]), line, .0118)
        units = 0
        for k in (-1, 0, 1):
            S = Strip((-T_ / 2 + k * T_, y + h - m), 0, T_, w, True)
            units = fn(d, S, **opt)
        # Keep the neighbours clear of what reached over the edge.
        X, Y = -T_ / 2 + cx, -d.h / 2 + H + cy
        d.rect(X, Y, X + cw, Y + cw, ground)
        d.row(np.array([(X + .008, Y + cw), (X + .008, Y + .008), (X + cw, Y + .008)]), line, .0118)
        d.row(np.array([(X + cw - .008, Y + cw), (X + cw - .008, Y + cw - .008), (X + cw, Y + cw - .008)]), line, .0118)
        corner(d, np.array([X + cw / 2, Y + cw / 2]), w)
        BANDS[key] = [name, round(y + d.h / 2, 4), round(h, 4), round(T_ / units, 5), round(cx, 4), round(H + cy, 4)]
        y += h
    return spatter(d, .006) if ground == 'dark' else (d.scatter('white', 'tan', .05), d.scatter('white', 'rose', .02), d)[2]


@floor
def bands_dark():
    dot = lambda k: (lambda d, c, w: d.disc(c, w * .30, k))
    ros = lambda k, n=8: (lambda d, c, w: rosette(d, c, w * .44, 'white', k, n))
    st = lambda k: (lambda d, c, w: star(d, c, w * .44, 4, 'white', k))
    return sheet('bands-dark', 'dark', 'white', [
        ('meander', .175, meander, {}, st('red')), ('wave', .150, wave, {}, dot('red')), ('plait', .165, guilloche, {}, st('ochre')),
        ('ivy', .180, ivy, {}, ros('red', 6)), ('laurel', .140, laurel, {}, dot('ochre')), ('teeth', .095, triangles, {}, dot('red')),
        ('tongues', .130, tongues, {}, ros('ochre')), ('flowers', .220, anthemion, {}, ros('red'))])


@floor
def bands_pale():
    dot = lambda k: (lambda d, c, w: d.disc(c, w * .30, k))
    return sheet('bands-pale', 'white', 'dark', [
        ('meander-pale', .175, meander, {'kind': 'dark'}, lambda d, c, w: star(d, c, w * .44, 4, 'dark', 'red')), ('wave-pale', .150, wave, {'kind': 'dark'}, dot('red')),
        ('teeth-pale', .095, triangles, {'kind': 'dark'}, dot('ochre')), ('laurel-pale', .140, laurel, {'kind': 'dark'}, dot('red'))])


@floor
def panels():
    """A panel for each doorway, 94 by 34 cm, each its own."""
    w, h, nx, ny = .98, .38, 3, 4
    d = Drawing(w * nx, h * ny)
    def hare(c): F.hound(F.Fig(d, c + [-.185, .0], .35, size=.0085)); F.hare(F.Fig(d, c + [.25, .03], .32, size=.0085))
    def dolphins(c): F.dolphin(F.Fig(d, c + [-.215, .0], .33, size=.0085)); F.dolphin(F.Fig(d, c + [.215, .0], .33, flip=True, size=.0085)); rosette(d, c + [0, .07], .05, 'white', 'red', 6)
    def palms(c):
        palmette(d, c + [.05, 0], 0, .27, 'white', 'red', 9); palmette(d, c + [-.05, 0], np.pi, .27, 'white', 'red', 9)
        for m in (-1, 1): d.disc(c + [m * .385, 0], .022, 'ochre')
    def ivies(c):
        d.row(c + spline([(-.42, .06), (-.21, -.06), (0, .06), (.21, -.06), (.42, .06)], n=12), 'white', .0105)
        for i, x in enumerate((-.32, -.11, .10, .31)): ivyleaf(d, c + [x, (.055, -.055)[i % 2]], (-1.2, 1.2)[i % 2], .058, 'white')
        for x, y in ((-.42, -.05), (-.21, .06), (0, -.06), (.21, .06), (.42, -.05)):
            for j in range(3): d.disc(c + [x + .022 * (j - 1), y + .018 * (j % 2)], .0085, 'ochre', .011)
    def stars(c):
        for x in (-.30, 0, .30): star(d, c + [x, 0], .120, 8, 'white', ('red', 'ochre')[x == 0])
        for x in (-.15, .15): d.disc(c + [x, 0], .015, 'white')
    def roses(c):
        for i, x in enumerate((-.33, -.11, .11, .33)): d.row(circle(c + [x, 0], .098), ('white', 'ochre')[i % 2], .0110, True); rosette(d, c + [x, 0], .076, 'white', 'red', (6, 8)[i % 2])
    def loz(c):
        for i in range(5):
            q = c + [(i - 2) * .172, 0]
            for r, k in ((.95, 'white'), (.62, 'dark'), (.38, ('red', 'ochre')[i % 2])): d.fill(q + np.array([(-.086, 0), (0, -.13), (.086, 0), (0, .13)]) * r, k, .0110)
    def key(c): meander(d, Strip(c + [-.43, .085], 0, .86, .17, True))
    def cocks(c): F.cock(F.Fig(d, c + [-.19, .03], .30, size=.0082)); F.cock(F.Fig(d, c + [.19, .03], .30, flip=True, size=.0082), 'white')
    def wheels(c):
        wheel(d, c, .115)
        for m in (-1, 1): palmette(d, c + [m * .16, 0], 0 if m > 0 else np.pi, .23, 'white', 'ochre', 7, False)
    def serpent(c):
        t = np.linspace(-.40, .30, 60); p = c + np.stack([t, .055 * np.sin(t * 21)], 1)
        d.fill(thick(p, .034), 'white', .0088)
        for i in range(3, 58, 3): d.fill(circle(p[i], .0070), ('red', 'line')[i % 2], .009)
        e = p[-1]; d.fill(np.array(spline([e + [-.02, -.022], e + [.03, -.032], e + [.085, -.004, ], e + [.03, .024], e + [-.02, .020]], True)), 'white', .0088); d.fill(circle(e + [.028, -.008], .0055), 'line', .009)
        d.row(np.array([e + [.09, -.004], e + [.125, -.016]]), 'red', .008)
    def owl(c):
        F.owl(F.Fig(d, c + [0, .003], .31, size=.0085))
        for m in (-1, 1):
            for i in range(4): leaf(d, c + [m * (.12 + .075 * i), .05 - .02 * i], c + [m * (.19 + .075 * i), -.05 - .02 * i], .014, 'white'); leaf(d, c + [m * (.13 + .075 * i), .055 - .02 * i], c + [m * (.21 + .075 * i), .09 - .02 * i], .014, 'grey')
    names = ['hare', 'dolphins', 'palms', 'ivies', 'stars', 'roses', 'lozenges', 'key', 'cocks', 'wheel', 'snake', 'owl']
    for i, (n, fn) in enumerate(zip(names, (hare, dolphins, palms, ivies, stars, roses, loz, key, cocks, wheels, serpent, owl))):
        x, y = -d.w / 2 + (i % nx) * w, -d.h / 2 + (i // nx) * h
        d.rect(x, y, x + w, y + h, 'white', .0120); d.rect(x + .022, y + .022, x + w - .022, y + h - .022, 'dark', .0118)
        fn(np.array([x + w / 2, y + h / 2])); PANELS[n] = ['panels', round((i % nx) * w, 3), round((i // nx) * h, 3), w, h]
    return spatter(d, .006)


# The tables of BANDS and PANELS are wanted whichever floor is laid.
for _f in (bands_dark, bands_pale, panels):
    _f()
