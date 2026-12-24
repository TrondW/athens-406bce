"""Household cloths of 406: couch covers, cushions, hangings, rugs and cloaks, drawn as woven.

    python3.11 pipeline/weaves.py [--view DIR]

Writes src/data/textiles/household-weaves.webp (one sheet for all) and household-weaves.js
(place and true size of each cloth). Patterns are cut with the same tools as the pebble floors.

What is attested. Tapestry with rows of ducks between bands and a border of stags' heads: Seven
Brothers barrow, Kuban, later fifth century (Hermitage). Linen with a lattice worked in gilt thread and
a lion in each lozenge: Koropi in Attica, late fifth century (London, V&A). Purple and gold tapestry with
birds among tendrils: Vergina, tomb of Philip, 336. Finely woven wool, linen and silk with stripes:
Kerameikos, grave of the Alkmaionidai, before 430. Couch covers and pillows with bands of zigzag, rays,
chequers, dots and waves: symposion scenes of the Brygos, Douris and Meidias workshops. Dyes: madder,
indigo from woad, weld, saffron, murex and orchil purple, walnut. That any one cloth looked like
these is OUR CONJECTURE.
"""
import sys
from pathlib import Path
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT / 'pipeline/pebbles'), str(ROOT / 'pipeline/limner')]
import figures as F
from lay import NAMES, R, Drawing, circle
from ornament import *

SHEET, SCALE = (2048, 2704), .76             # SCALE: sheet pixels per drawing pixel of 2 mm
rng = np.random.default_rng(406)
WOOL = dict(cream=(222, 208, 178), linen=(228, 218, 196), madder=(142, 52, 40), brick=(170, 82, 55), purple=(84, 38, 62), wine=(102, 36, 46), indigo=(46, 60, 88),
            blue=(78, 101, 128), saffron=(205, 148, 58), weld=(200, 170, 92), green=(98, 108, 66), walnut=(72, 50, 38), brown=(112, 80, 56), black=(42, 35, 33),
            rose=(188, 120, 98), gold=(196, 154, 78), grey=(150, 142, 128), straw=(188, 160, 104), rush=(158, 134, 82))
CLOTHS = {}


def cloth(w, h, wear=.5, rib=1., **dye):
    """w along the couch or wall, h down the drop, metres; dye: which wool each kind of the drawing is."""
    def add(f):
        CLOTHS[f.__name__.replace('_', '-')] = (f, w, h, wear, rib, dye)
        return f
    return add


class Band(Strip):
    """A strip across the whole cloth from x0 to x1 at height y, growing downwards (or up with flip)."""
    def __init__(s, x0, x1, y, width, flip=False):
        super().__init__((x0, y), 0, x1 - x0, width, flip)


def across(d, y, w, fn=None, ground=None, **k):
    """One woven band over the full width, its top at y, w high."""
    if ground:
        d.rect(-d.w / 2, y, d.w / 2, y + w, ground)
    if fn:
        fn(d, Strip((-d.w / 2, y + w * .92), 0, d.w, w * .84, True), **k)
    return y + w


def down(d, x, w, fn=None, ground=None, y0=None, y1=None, **k):
    """One band from top to bottom, its left side at x."""
    y0, y1 = -d.h / 2 if y0 is None else y0, d.h / 2 if y1 is None else y1
    if ground:
        d.rect(x, y0, x + w, y1, ground)
    if fn:
        fn(d, Strip((x + w * .08, y0), np.pi / 2, y1 - y0, w * .84, True), **k)
    return x + w


def ends(d, bands, mirror=True, y1=None):
    """Bands counted from each short side inwards: [(width, ground, fn, options)]."""
    x = -d.w / 2; low = d.h / 2 if y1 is None else y1
    for w, g, fn, *o in bands:
        down(d, x, w, fn, g, y1=low, **(o[0] if o else {}))
        a = -x - w
        if mirror:
            if g:
                d.rect(a, -d.h / 2, a + w, low, g)
            if fn:
                fn(d, Strip((a + w * .92, low), -np.pi / 2, low + d.h / 2, w * .84, True), **(o[0] if o else {}))
        x += w
    return x


def zigzag(d, S, kind='white', pitch=1.1, w=.22):
    h = S.width; n = 2 * max(1, round(S.length / (h * pitch))); u = np.linspace(0, S.length, n + 1)
    v = np.where(np.arange(n + 1) % 2, h * .88, h * .12)
    d.fill(S(thick(np.stack([u, v], 1), h * w)), kind)


def dots(d, S, kind='white', r=.28, pitch=1.35):
    h = S.width; n = max(1, round(S.length / (h * pitch))); L = S.length / n
    for i in range(n):
        d.fill(circle(S(np.array([(i + .5) * L, h / 2])), h * r), kind)


def chequer(d, S, kind='white', rows=3):
    h = S.width / rows; n = 2 * max(1, round(S.length / h / 2)); L = S.length / n
    for i in range(n):
        for j in range(rows):
            if (i + j) % 2:
                d.fill(S(np.array([(i * L, j * h), ((i + 1) * L, j * h), ((i + 1) * L, (j + 1) * h), (i * L, (j + 1) * h)])), kind)


def lozenges(d, S, kind='white', heart='red', pitch=1.15):
    h = S.width; n = max(1, round(S.length / (h * pitch))); L = S.length / n
    for i in range(n):
        for k, q in ((kind, 1.), ('dark', .66), (heart, .34)):
            c = np.array([(i + .5) * L, h / 2])
            d.fill(S(c + np.array([(-L / 2 * q, 0), (0, -h / 2 * q), (L / 2 * q, 0), (0, h / 2 * q)])), k)


def powder(d, x0, y0, x1, y1, step, draw, brick=True):
    ny = max(1, round((y1 - y0) / step)); nx = max(1, round((x1 - x0) / step))
    for j in range(ny):
        for i in range(nx + (1 if brick and j % 2 else 0)):
            draw(np.array([x0 + (i + (0 if brick and j % 2 else .5)) * (x1 - x0) / nx, y0 + (j + .5) * (y1 - y0) / ny]), i, j)


def frieze(d, S, names, scale=.80, gap=1.15, kinds=('white',), y=.5):
    """A row of beasts along a horizontal band, each drawn small."""
    h = S.width; n = max(1, round(S.length / (h * gap))); L = S.length / n; k = h * scale
    for i in range(n):
        c = S(np.array([(i + .5) * L, h * y]))
        nm = names[i % len(names)]
        getattr(F, nm)(F.Fig(d, c, k * {'swan': 1.05, 'cock': .95, 'lion': .74, 'griffin': .70, 'stag': .70, 'hound': .74, 'hare': .9}.get(nm, .8), kind=kinds[i % len(kinds)], joint=.004))


# ---- couch covers: the front border hangs before the rail ----
@cloth(1.5, 1.20, .45, dark='purple', white='cream', red='madder', ochre='saffron', line='purple', grey='rose')
def cover_ducks(d):
    """Rows of ducks between bands, after the Seven Brothers tapestry."""
    ends(d, [(.030, 'ochre', None), (.012, 'dark', None), (.055, 'red', wave), (.012, 'dark', None), (.012, 'ochre', None)])
    x = d.w / 2 - .125
    y = -d.h / 2 + .03
    for j in range(4):
        frieze(d, Strip((-x, y + .16), 0, 2 * x, .15, True), ['swan'], .80, 1.02, ('white', 'ochre', 'white', 'grey'), .40)
        y += .175
        d.rect(-x, y - .004, x, y + .006, 'red' if j % 2 else 'ochre')
    y = across(d, d.h / 2 - .40, .014, None, 'ochre'); y = across(d, y, .012, None, 'dark')
    y = across(d, y, .15, anthemion, 'red', kind='white', heart='ochre', other='ochre')
    y = across(d, y, .012, None, 'dark'); y = across(d, y, .05, tongues, 'dark', kinds=('white', 'ochre'))
    y = across(d, y, .014, None, 'ochre'); across(d, y, .15, None, 'dark')


@cloth(1.5, 1.20, .6, dark='madder', white='cream', red='walnut', ochre='saffron', line='walnut')
def cover_rays(d):
    """Madder red with bands of rays, zigzag and dots, as on the pillows and covers of symposion cups."""
    x = ends(d, [(.05, None, None), (.012, 'white', None), (.055, 'red', zigzag), (.012, 'white', None), (.075, None, triangles, dict(kind='ochre')), (.014, 'red', None)])
    for q in (-.27, 0, .27):
        down(d, q - .055, .110, dots, None, kind='white', r=.13, pitch=.8)
        for s in (-1, 1):
            d.rect(q + s * .062 - .004, -d.h / 2, q + s * .062 + .004, d.h / 2, 'ochre')
    y = d.h / 2 - .30
    y = across(d, y, .014, None, 'white'); y = across(d, y, .085, wave, 'red', kind='white'); y = across(d, y, .014, None, 'white')
    y = across(d, y, .075, triangles, 'dark', kind='ochre'); across(d, y, .02, None, 'red')


@cloth(1.5, 1.20, .4, dark='indigo', white='cream', red='brick', ochre='weld', line='indigo', grey='blue')
def cover_stars(d):
    """Dark blue strewn with stars, a key border: the star-worked cloth that poets give to rich houses."""
    d.rect(-d.w / 2, -d.h / 2, d.w / 2, d.h / 2, 'dark')
    ends(d, [(.02, 'ochre', None), (.085, 'dark', meander, dict(kind='white')), (.012, 'ochre', None)])
    powder(d, -.60, -.58, .60, .22, .135, lambda c, i, j: star(d, c, .034, 8, 'white', 'ochre' if (i + j) % 3 else 'red') if (i + j) % 2 else d.fill(circle(c, .010), 'ochre'))
    y = across(d, d.h / 2 - .32, .012, None, 'ochre'); y = across(d, y, .11, meander, 'dark', kind='white'); y = across(d, y, .012, None, 'ochre')
    y = across(d, y, .07, lozenges, 'red', kind='white', heart='ochre'); across(d, y, .02, None, 'ochre')


@cloth(1.5, 1.20, .6, dark='wine', white='cream', red='wine', ochre='saffron', line='walnut', plain='saffron')
def cover_chequers(d):
    """Saffron with chequered and lozenge bands in wine red."""
    d.rect(-d.w / 2, -d.h / 2, d.w / 2, d.h / 2, 'plain')
    ends(d, [(.03, 'red', None), (.016, 'white', None), (.075, 'red', chequer), (.016, 'white', None), (.03, 'red', None), (.02, None, None), (.008, 'red', None)])
    for q in (-.20, .20):
        down(d, q - .04, .08, lozenges, 'red', kind='white', heart='ochre')
        for s in (-1, 1):
            d.rect(q + s * .055 - .003, -d.h / 2, q + s * .055 + .003, d.h / 2, 'red')
    y = across(d, d.h / 2 - .24, .012, None, 'red'); y = across(d, y, .012, None, 'white'); y = across(d, y, .10, chequer, 'red', rows=4); y = across(d, y, .012, None, 'white'); across(d, y, .03, None, 'red')


@cloth(1.5, 1.20, .45, dark='cream', white='purple', red='madder', ochre='gold', line='cream', plain='cream')
def cover_beasts(d):
    """Undyed wool; a hunt in purple along the front, laurel at the ends."""
    ends(d, [(.04, 'white', None), (.014, 'dark', None), (.10, 'dark', laurel, dict(kind='white', berry='red')), (.010, 'white', None), (.012, 'dark', None), (.005, 'red', None)], y1=d.h / 2 - .36)
    for y in np.arange(-.52, .16, .115):
        d.rect(-.56, y, .56, y + .006, 'ochre' if round(y / .115) % 2 else 'white')
    y = across(d, d.h / 2 - .36, .012, None, 'white'); y = across(d, y, .010, None, 'dark')
    d.rect(-d.w / 2, y, d.w / 2, y + .20, 'dark')
    frieze(d, Strip((-d.w / 2, y + .19), 0, d.w, .18, True), ['hound', 'stag', 'lion', 'hound', 'hare'], 1.30, 1.62, ('white', 'white', 'red', 'white', 'white'), .47)
    y = across(d, y + .20, .010, None, 'white'); y = across(d, y, .055, tongues, 'dark', kinds=('white', 'red')); across(d, y, .03, None, 'white')


@cloth(1.5, 1.20, .9, dark='linen', white='madder', red='indigo', ochre='saffron', line='brown')
def cover_plain(d):
    """What most houses slept under: undyed wool with a few dyed stripes."""
    for s in (-1, 1):
        for x, w, k in ((.66, .035, 'red'), (.60, .010, 'white'), (.575, .010, 'white'), (.40, .022, 'red'), (.12, .010, 'white'), (.095, .006, 'red')):
            d.rect(min(s * x, s * (x + w)), -d.h / 2, max(s * x, s * (x + w)), d.h / 2, k)
    y = across(d, d.h / 2 - .11, .030, None, 'red'); y = across(d, y + .012, .008, None, 'white')


@cloth(1.5, 1.20, .9, dark='brown', white='cream', red='brick', ochre='weld', line='walnut', plain='brown')
def cover_brown(d):
    """Dark sheep's wool in its own colour, with light stripes and one row of zigzag."""
    for s in (-1, 1):
        for x, w, k in ((.68, .02, 'white'), (.62, .02, 'white'), (.30, .012, 'ochre'), (.27, .012, 'red'), (.24, .012, 'ochre')):
            d.rect(min(s * x, s * (x + w)), -d.h / 2, max(s * x, s * (x + w)), d.h / 2, k)
    y = across(d, d.h / 2 - .20, .010, None, 'white'); y = across(d, y, .06, zigzag, 'red'); across(d, y, .010, None, 'white')


# ---- cushion cases, both sides alike ----
@cloth(.60, .50, .5, dark='madder', white='cream', red='walnut', ochre='saffron')
def pillow_rays(d):
    for q in (-.17, .17):
        down(d, q - .045, .09, zigzag, 'red'); d.rect(q - .054, -.25, q - .045, .25, 'white'); d.rect(q + .045, -.25, q + .054, .25, 'white')
    down(d, -.045, .09, triangles, None, kind='ochre'); d.rect(-.27, -.25, -.26, .25, 'white'); d.rect(.26, -.25, .27, .25, 'white')


@cloth(.60, .50, .5, dark='indigo', white='cream', red='brick', ochre='weld', line='indigo')
def pillow_blue(d):
    down(d, -.05, .10, meander, None); d.rect(-.066, -.25, -.058, .25, 'ochre'); d.rect(.058, -.25, .066, .25, 'ochre')
    for q in (-.19, .19):
        down(d, q - .03, .06, chequer, None, rows=2)
        for s in (-1, 1):
            d.rect(q + s * .045 - .004, -.25, q + s * .045 + .004, .25, 'red')


@cloth(.60, .50, .5, dark='saffron', white='wine', red='wine', ochre='cream', line='wine')
def pillow_gold(d):
    for i, x in enumerate(np.linspace(-.27, .27, 10)):
        d.rect(x - .004, -.25, x + .004, .25, 'white' if i % 3 else 'ochre')
    down(d, -.045, .09, dots, 'white', kind='ochre', r=.26)


@cloth(.60, .50, .7, dark='linen', white='indigo', red='madder', ochre='weld')
def pillow_linen(d):
    for x, w, k in ((-.24, .02, 'white'), (-.205, .006, 'red'), (.185, .006, 'red'), (.22, .02, 'white'), (-.03, .014, 'red'), (.016, .014, 'red')):
        d.rect(x, -.25, x + w, .25, k)


@cloth(1.30, .55, .7, dark='linen', white='grey', red='blue', ochre='straw')
def ticking(d):
    """Mattress case: close stripes."""
    for i, x in enumerate(np.arange(-.65, .65, .042)):
        d.rect(x, -.3, x + (.012 if i % 3 else .020), .3, 'red' if i % 3 == 0 else 'ochre')


# ---- hangings for walls and doors ----
@cloth(1.40, 1.15, .3, dark='purple', white='cream', red='madder', ochre='gold', line='purple', grey='rose', tan='gold')
def hanging_griffins(d):
    a = .055
    for s in frame(-.70, -.575, .70, .575, a)[0]:
        wave(d, s)
    d.rect(-.63, -.505, .63, -.495, 'ochre'); d.rect(-.63, .495, .63, .505, 'ochre'); d.rect(-.63, -.505, -.62, .505, 'ochre'); d.rect(.62, -.505, .63, .505, 'ochre')
    for m in (False, True):
        F.griffin(F.Fig(d, (-.33 if not m else .33, .00), .40, flip=m, joint=.004))
    palmette(d, (0, .16), -np.pi / 2, .27, 'white', 'red', 9)
    d.rect(-.62, .295, .62, .303, 'ochre')
    anthemion(d, Strip((-.62, .485), 0, 1.24, .17, True), 'white', 'red', 'ochre')


@cloth(1.40, 1.15, .3, dark='linen', white='gold', red='purple', ochre='gold', line='purple', plain='linen')
def hanging_lions(d):
    """After the linen from Koropi: a lattice in gilt thread, in each lozenge a lion."""
    n, L = 7, 1.40 / 7
    for i in range(-n, 2 * n):
        for s in (-1, 1):
            x = -.70 + i * L
            d.fill(thick(np.array([(x, -.575), (x + s * 1.15, .575)]), .007), 'white')
    for k in range(12):
        for i in range(-1, n + 1):
            d.fill(circle(np.array([-.70 + (i + (.5 if k % 2 else 0)) * L, -.575 + k * L / 2]), .012), 'red')
            c = np.array([-.70 + (i + (0 if k % 2 else .5)) * L, -.575 + k * L / 2])
            if 0 < k and abs(c[0]) < .66 and c[1] < .44:
                F.lion(F.Fig(d, c + [0, .008], L * .42, flip=bool(k % 4 > 1), kind='red', joint=.003))
    across(d, .49, .085, meander, 'red', kind='white')


@cloth(1.40, 1.15, .5, dark='green', white='cream', red='madder', ochre='weld', line='green')
def hanging_ivy(d):
    for q in (-.47, 0, .47):
        down(d, q - .10, .20, ivy, None, y1=.575 - .17, kind='white', stem='ochre', berry='red')
    for q in (-.62, -.32, -.15, .15, .32, .62):
        d.rect(q - .010, -.6, q + .010, .6, 'red'); d.rect(q + .014, -.6, q + .018, .6, 'ochre')
    y = across(d, .575 - .16, .012, None, 'ochre'); y = across(d, y, .10, wave, 'red'); across(d, y, .012, None, 'ochre')


@cloth(1.40, 1.15, .4, dark='brick', white='cream', red='walnut', ochre='saffron', line='walnut', grey='rose')
def hanging_cocks(d):
    for m in (False, True):
        F.cock(F.Fig(d, (-.27 if not m else .27, .02), .46, flip=m, joint=.004))
    for s in (-1, 1):
        down(d, s * .62 - .05, .10, guilloche, 'red', a='white', b='ochre', eye='white')
    y = across(d, -.575, .02, None, 'red'); y = across(d, y, .08, tongues, 'dark', kinds=('white', 'red')); across(d, y, .012, None, 'red')
    y = across(d, .575 - .20, .012, None, 'red'); y = across(d, y, .012, None, 'white'); y = across(d, y, .12, laurel, 'red', kind='white', berry='ochre'); across(d, y, .012, None, 'white')


@cloth(1.40, 1.15, .4, dark='blue', white='cream', red='indigo', ochre='weld', line='indigo', grey='grey')
def hanging_dolphins(d):
    ends(d, [(.02, 'ochre', None), (.012, 'red', None), (.09, 'red', guilloche, dict(a='white', b='ochre', eye='white')), (.012, 'red', None)], y1=.40)
    for j, y in enumerate((-.42, -.17, .08)):
        for i, x in enumerate((-.32, 0, .32)):
            F.dolphin(F.Fig(d, (x + (.05 if j % 2 else -.05), y), .24, flip=bool(j % 2), joint=.003), back='ochre' if (i + j) % 3 == 0 else 'grey')
        d.rect(-.555, y + .125, .555, y + .131, 'white')
    y = across(d, .40, .012, None, 'ochre'); y = across(d, y, .11, wave, 'red', kind='white'); across(d, y, .012, None, 'ochre')


@cloth(1.40, 1.15, .4, dark='cream', white='wine', red='madder', ochre='saffron', line='cream', plain='wine')
def hanging_palmettes(d):
    """A plain pale cloth between a deep border of palmettes and a key."""
    d.rect(-.70, .10, .70, .575, 'white')
    across(d, .15, .26, anthemion, 'white', kind='dark', heart='ochre', other='ochre')
    y = across(d, .43, .010, None, 'ochre'); y = across(d, y, .085, meander, 'white', kind='dark'); across(d, y, .010, None, 'ochre')
    powder(d, -.62, -.52, .62, .06, .115, lambda c, i, j: d.fill(circle(c, .0085), 'red' if (i + j) % 2 else 'white'))
    d.rect(-.70, .075, .70, .083, 'white')


# ---- rugs and mats ----
@cloth(1.55, .95, .9, 1.7, dark='madder', white='cream', red='indigo', ochre='saffron', line='indigo')
def rug_lozenges(d):
    ends(d, [(.05, 'red', None), (.016, 'white', None), (.10, 'red', lozenges, dict(kind='white', heart='ochre')), (.016, 'white', None), (.03, 'ochre', None)])
    powder(d, -.52, -.42, .52, .42, .17, lambda c, i, j: [d.fill(c + q * np.array([(-1, 0), (0, -1), (1, 0), (0, 1)]), k) for q, k in ((.066, 'red'), (.045, 'white'), (.026, 'dark'), (.012, 'ochre'))])


@cloth(1.55, .95, 1., 3., dark='rush', white='straw', red='brown', ochre='straw')
def mat_rush(d):
    """Plaited rushes: a twill of strips, the ends bound with goat hair."""
    n = .034
    for j in range(int(.95 / n) + 1):
        for i in range(int(1.55 / n) + 1):
            if (i + 2 * j) % 4 < 2:
                d.rect(-.775 + i * n, -.475 + j * n, -.775 + (i + 1) * n, -.475 + (j + 1) * n, 'white')
    for x in np.arange(-.775, .775, n):
        d.rect(x, -.5, x + .003, .5, 'red')
    ends(d, [(.045, 'red', None)])


# ---- cloaks and folded clothes ----
def bordered(d, a, b=None):
    for y in (-d.h / 2, d.h / 2 - .075):
        d.rect(-d.w / 2, y + .015, d.w / 2, y + .055, a)
        if b:
            d.rect(-d.w / 2, y + .028, d.w / 2, y + .042, b)


@cloth(1.0, .75, .6, dark='madder', white='cream', red='walnut')
def cloak_red(d):
    bordered(d, 'red', 'white')


@cloth(1.0, .75, .6, dark='saffron', white='cream', red='purple')
def cloak_yellow(d):
    bordered(d, 'red')


@cloth(1.0, .75, .6, dark='blue', white='cream', red='indigo')
def cloak_blue(d):
    bordered(d, 'white', 'red')


@cloth(1.0, .75, .7, dark='cream', white='purple', red='madder')
def cloak_white(d):
    bordered(d, 'white')


@cloth(1.0, .75, .8, dark='brown', white='cream', red='walnut')
def cloak_brown(d):
    bordered(d, 'red')


# Three tall hangings with one figure each come from the robe's drawing tools.
from hangings import TALL
for n, (f, w, h) in TALL.items():
    CLOTHS[n] = (f, w, h, None, 1., None)


def woven(name):
    """The picture as wool: dye lots change along the weft, every pick is a little different, edges are worn."""
    f, w, h, wear, rib, dye = CLOTHS[name]
    if name in TALL:
        c = f().colours(len(name)); return cv2.resize(c, (round(w * R), round(h * R)), interpolation=cv2.INTER_AREA).clip(0, 1)
    d = Drawing(w, h, 'dark'); f(d)
    kind = d.kind.copy()
    for pts, k, size, closed in d.rows:
        q = np.round(d.px(pts) * 16).astype(np.int32)
        cv2.polylines(kind, [q], closed, NAMES.index(k), max(2, int(size * R * .62)), cv2.LINE_8, 4)
    first = next(iter(dye.values()))
    pal = np.array([WOOL[dye.get(k, first)] for k in NAMES], float)
    c = (pal[kind] / 255) ** 2.2
    H, W = kind.shape
    rows = gaussian_filter(rng.normal(size=(H, 1, len(NAMES))), (5, 0, 0)) * 3.2 * .035 + rng.normal(size=(H, 1, len(NAMES))) * .030
    lot = np.take_along_axis(np.repeat(rows, W, 1), kind[..., None].astype(int), 2)
    c *= 1 + lot + rng.normal(size=(H, W, 1)) * .045
    y, x = np.mgrid[0:H, 0:W]
    use = gaussian_filter(rng.normal(size=(H, W)), 42); use /= use.std()
    c *= (1 + .035 * use)[..., None]
    g = (c * [.3, .6, .1]).sum(2, keepdims=True)
    fade = (wear * (.10 + .05 * use))[..., None].clip(0, .4)
    c = c * (1 - fade) + (g * .7 + .10) * fade
    return c.clip(0, 1)


def main():
    names = list(CLOTHS); pics = {}
    for n in names:
        c = woven(n); H, W = c.shape[:2]
        k = SCALE * (.62 if n.startswith('cloak') or n == 'ticking' else 1)      # plain stuff needs less
        pics[n] = cv2.resize(c, (round(W * k), round(H * k)), interpolation=cv2.INTER_AREA)
    gap = 6; pick = np.random.default_rng(1)

    def pack(order):
        """Each cloth goes to the lowest place along the skyline."""
        sky = np.zeros(SHEET[0], int); at = {}
        for n in order:
            h, w = pics[n].shape[:2]
            tops = np.lib.stride_tricks.sliding_window_view(sky, w + gap).max(1)
            x = int(np.argmin(tops)); y = int(tops[x]); at[n] = [x + gap // 2, y + gap // 2, w, h]; sky[x:x + w + gap] = y + h + gap
        return sky.max(), at
    order = sorted(names, key=lambda n: (-pics[n].shape[0], -pics[n].shape[1])); best = pack(order)
    for _ in range(3000):
        o = order.copy(); i, j = pick.integers(0, len(o), 2); o[i], o[j] = o[j], o[i]; t = pack(o)
        if t[0] <= best[0]:
            best = t; order = o
    high, places = best; assert high <= SHEET[1], high
    sheet = np.full((SHEET[1], SHEET[0], 3), .16)
    for n, (x, y, w, h) in places.items():
        g = gap // 2; sheet[y - g:y + h + g, x - g:x + w + g] = cv2.copyMakeBorder(pics[n], g, g, g, g, cv2.BORDER_REPLICATE)
    print('used', high, 'of', SHEET[1])
    im = (sheet ** (1 / 2.2) * 255).round().astype(np.uint8)
    from PIL import Image
    Image.fromarray(im).save(ROOT / 'src/data/textiles/household-weaves.webp', quality=86, method=6)
    if '--view' in sys.argv:
        Image.fromarray(im).save(sys.argv[sys.argv.index('--view') + 1] + '/sheet.png')
    U = [(p[0] / SHEET[0], 1 - (p[1] + p[3]) / SHEET[1], p[2] / SHEET[0], p[3] / SHEET[1]) for p in places.values()]
    rows = ',\n  '.join(f"'{n}':{{at:[{','.join(f'{v:.5f}' for v in u)}],size:[{CLOTHS[n][1]},{CLOTHS[n][2]}],rib:{CLOTHS[n][4]:g}}}" for n, u in zip(places, U))
    (ROOT / 'src/data/textiles/household-weaves.js').write_text(
        "// Written by pipeline/weaves.py. at: u, v, width and height on the sheet; size in metres.\n"
        f"export const weaveSheet={{file:'household-weaves.webp',metres:[{SHEET[0] / SCALE / R:.4f},{SHEET[1] / SCALE / R:.4f}]}};\nexport const weaves={{\n  {rows},\n}};\n")


if __name__ == '__main__':
    main()
