"""The exedra of Kallias: three painted stages, one for each kind of play.

Vitruvius (5.6.9) knows three kinds of scene: tragic with columns, gables and statues,
comic with private houses, balconies and windows, satyric with trees, caves and hills.
He writes four centuries later; that a painter of about 406 divided them so is our
invention, and so are all three pictures. Behind them: the homecoming of Agamemnon, for
the poet for whom Agatharchos painted (Aeschylus, Agamemnon); a song at a closed
door (compare Aristophanes, Ekklesiazousai 960 ff.); Odysseus before the cave with
Silenos and the satyrs (Euripides, Cyclops).
"""
import numpy as np
from board import Board
from cast import *
from flat import C
from small import kid, torch
from stage import *

W, HIGH, PX, S = dict(east=5.64, north=5.57, south=5.57), 2.095, 480, .60
SKY, NAME = '#efe2c0', '#7a2a1c'


class Stage(Board):
    def __init__(self, name, w, seed):
        super().__init__(name, w, HIGH, PX, SKY, seed, line=.0030); self.ink = .0030; self.floor = .16
        def back(s):
            for j in range(18): y = HIGH - 1.0 + .055 * j; s.fill(np.array([(-.02, HIGH + .02), (w + .02, HIGH + .02), (w + .02, y), (-.02, y)]), '#c9d8cf', .04)   # the sky deepens upwards
            boards(s, w, self.floor)
        self.draw(back, False)
    def one(self, x, spec, flip=False, y=None, k=1.): return self.man(x, self.floor - .055 if y is None else y, S * k, flip, **spec)
    def P(self, name, x, y=None, flip=False, **k): return self.prop(name, x, self.floor - .05 if y is None else y, flip, line=.0032, **k)
    def say(self, s, x, y, size=.040): return self.label(s, x, y, size, '#7a2a1c')


# ---------------------------------------------------------------- tragedy: the palace
def palace(seed=11):
    w = W['east']; b = Stage('exedra-east', w, seed); F = b.floor; c = w / 2; win = (c - .40, c + .40, 1.215, 1.915)   # the real window
    b.P('tree', 1.72, F, kind='laurel', h=1.35, seed=4); b.P('tree', 3.98, F, kind='laurel', h=1.30, seed=7)
    def middle(s):
        h = House(s, c, 1.02, 2.4, 1); h.front(c - 1.02, c + 1.02, F, 1.98, 0, WALL, .22); h.front(c - 1.02, c + 1.02, F, F + .20, 0, '#b9793c'); h.beam(c - 1.02, c + 1.02, 1.955, 0, .15)
        for d in (-1, 1): x = c + d * .80; h.front(x - .085, x + .085, F, 1.955, -.03, '#f1e6ca'); h.shade([h.p(x - .085, F, -.03), h.p(x - .02, F, -.03), h.p(x - .02, 1.955, -.03), h.p(x - .085, 1.955, -.03)], .8)
        # A painted frame round the real window, and a painted shutter either side of it.
        a, e, l, u = win; h.q([(a - .07, l - .07, 0), (e + .07, l - .07, 0), (e + .07, u + .05, 0), (a - .07, u + .05, 0)], '#d9b878', .9); h.q([(a - .015, l - .015, 0), (e + .015, l - .015, 0), (e + .015, u + .015, 0), (a - .015, u + .015, 0)], DARK, .7)
        for x in np.linspace(a - .035, e + .035, 9): s.dot((x, l - .043), .011, RED)
        h.door(c - .31, c + .31, F + .12, 1.02, 0, 52); h.steps(c - .52, c + .52, F + .12, 3, .11)
    b.draw(middle)
    def wing(x0, x1, cx, light, far):
        def f(s):
            h = House(s, cx, .98, 2.0, light); y0, y1, z0, z1 = F, 1.42, 0., .95
            h.q([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], '#d8c08e', .7); h.front(x0, x1, y0, y1, z1, WALL, .2); m = (x0 + x1) / 2; h.door(m - .19, m + .19, y0, .98, z1, 40)
            for x in (x0, x1): (h.side(x, y0, y1, z0 + .18, z1, SIDE, .7 if (x < cx) == (light < 0) else 1.15))
            h.coffers(x0, x1, y1, z0, z1, 4, 3)
            for x in (x0 + .055, x1 - .055): h.column(x, z0, y0, y1, .050)
            h.beam(x0 - .02, x1 + .02, y1, z0, .20, frieze='#9a3423', end=(x1 + .02, z1) if far > 0 else (x0 - .02, z1)); h.gable(x0 - .02, x1 + .02, y1 + .20, z0, .30)
        return f
    b.draw(wing(.22, 1.42, 1.85, 1, 1)); b.draw(wing(4.22, 5.42, 3.79, -1, -1))
    # The crimson cloth from the car to the door.
    def cloth(s): s.shape(C([(c - .16, F + .10), (c - .24, F - .015), (c - .62, F - .055), (1.98, F - .085), (1.98, F - .135), (c - .50, F - .115), (c + .04, F - .045), (c + .16, F + .10), (c - .16, F + .10)], 60), '#8e2433', .9); [s.line(C([(2.02 + k * .2, F - .13 + k * .004), (2.08 + k * .2, F - .10 + k * .004)], 6), .5, '#d9a04a', taper=(1, 1)) for k in range(4)]
    b.draw(cloth)
    b.car(1.10, F - .095, S * .92, driver=youth('drive', 6001, cloak=False, chiton=OCHRE, band=RED), ride='stand', coats=('white', 'bay', 'chestnut', 'black'), car=RED)
    b.one(.40, woman('grieve', 6002, under=WHITE, over=OCHRE, hair='loose', band=LAUREL), False, F - .06)
    b.one(2.10, king('speak', 6003, RED, tint='#4a3526', knob='sceptre'), False, F - .105, 1.05); b.one(2.76, woman('offer', 6004, under=OCHRE, over=WINE, band=OCHRE, gear=[('crown', {})]), True, F + .045, 1.02)
    b.one(3.20, woman('sink', 6005, under=ROSE, over=False), True, F - .07, .94)
    for x, s, n, d in ((3.92, 6006, 'staff', WHITE), (4.40, 6007, 'speak', CREAM), (4.80, 6008, 'lean', OCHRE), (5.24, 6009, 'staff', RED)): b.one(x, elder(n, s, d), True, F - .10 + .03 * (s % 2))
    b.P('altar', 3.52, F - .09, w=.24, h=.25, seed=2, blood=False, fire=False)
    # Names beside their people, where the painter left room for them.
    return b.text('ΑΓΑΜΕΜΝΟΝ', 1.95, .775, .038, NAME).text('ΚΛΥΤΑΙΜΕΣΤΡΑ', 3.235, .93, .030, NAME).text('ΚΑΣΣΑΝΔΡΑ', .385, .755, .036, NAME)


# ---------------------------------------------------------------- comedy: a street of houses
def street(seed=12):
    w = W['north']; b = Stage('exedra-north', w, seed); F = b.floor
    b.P('tree', 2.72, F + .10, kind='olive', h=1.45, seed=3); b.P('tree', 3.30, F + .10, kind='vine', h=1.20, seed=6)
    def wall_(s): h = House(s, 2.9, 1.0, 2.4, 1); h.front(1.75, 3.75, F, .92, .10, '#e2cda0', .16); h.front(1.75, 3.75, .92, .97, .08, '#b5603a'); h.door(2.52, 2.90, F, .78, .10, 30, '#6b7d5a')
    b.draw(wall_)
    def left(s):
        h = House(s, 2.35, 1.12, 2.0, 1); h.side(1.62, F, 1.80, 0, .9); h.front(.12, 1.62, F, 1.80, 0, '#ecd8ad', 0); h.front(.12, 1.62, F, F + .24, 0, RED); h.door(.52, .92, F, .86, 0, 46); h.window(1.24, 1.42, .66, .88, 0, 60, '#54708a')
        # The upper floor stands out over the street on beams.
        x0, x1, z = .30, 1.36, -.42
        for x in np.linspace(x0 + .04, x1 - .10, 7): h.q([(x, 1.03, z - .04), (x + .06, 1.03, z - .04), (x + .06, 1.075, z - .04), (x, 1.075, z - .04)], '#a87440', .6)
        h.q([(x1, 1.075, z), (x1, 1.075, 0), (x1, 1.72, 0), (x1, 1.72, z)], SIDE, .8); h.shade([h.p(x1, 1.075, z), h.p(x1, 1.075, 0), h.p(x1, 1.72, 0), h.p(x1, 1.72, z)], 1.); h.q([(x0, 1.075, z), (x1, 1.075, z), (x1, 1.72, z), (x0, 1.72, z)], '#d9b27a', .9); h.q([(x0 + .20, 1.24, z), (x1 - .20, 1.24, z), (x1 - .20, 1.64, z), (x0 + .20, 1.64, z)], DARK, .8)
    b.draw(left); b.one(.42, woman('veil', 6101, under=WHITE, over=ROSE, band=OCHRE), False, 1.10, .98); b.one(.80, woman('speak', 6102, under=OCHRE, over=False), True, 1.10, .90)
    def rail(s):
        h = House(s, 2.35, 1.12, 2.0, 1); x0, x1, z = .30, 1.36, -.42; h.q([(x0, 1.075, z), (x1, 1.075, z), (x1, 1.30, z), (x0, 1.30, z)], '#c98d4b', .9)
        for i in range(8): u = x0 + .03 + i * (x1 - x0 - .06) / 8; v = u + (x1 - x0 - .06) / 8; h.l((u, 1.09, z), (v, 1.285, z), .8, '#6d3f1e'); h.l((v, 1.09, z), (u, 1.285, z), .8, '#6d3f1e')
        h.l((x0, 1.30, z), (x1, 1.30, z), 2.2); h.l((x0, 1.30, z), (x1, 1.30, z), 1.2, '#d8a862'); h.q([(x0 - .06, 1.72, z - .06), (x1 + .06, 1.72, z - .06), (x1 - .04, 1.86, 0), (x0 + .04, 1.86, 0)], '#b5603a', .9)
        for x in np.linspace(x0 - .02, x1 + .02, 13): h.l((x, 1.72, z - .06), (x * .94 + .05, 1.86, 0), .6, '#7a3a22')
        h.q([(x1 + .06, 1.72, z - .06), (x1 + .04, 1.80, 0), (x1 - .04, 1.86, 0)], '#8c4427', .7)
    b.draw(rail)
    def right(s):
        h = House(s, 3.10, .92, 1.9, 1); h.side(3.72, F, 1.62, 0, .9, SIDE, 1.2); h.front(3.72, 5.40, F, 1.62, 0, '#e6cd9c', .24); h.front(3.72, 5.40, F, F + .22, 0, '#54708a'); h.door(4.10, 4.52, F, .88, 0, 56); h.window(3.86, 4.10, 1.08, 1.40, 0, 66); h.window(4.66, 4.94, 1.08, 1.40, 0, 66, '#54708a')
        # The eaves, and a dovecote above them.
        h.front(4.98, 5.44, 1.66, 2.02, .02, '#ecd8ad'); h.window(5.10, 5.30, 1.76, 1.94, .02, 60); h.front(4.93, 5.49, 2.01, 2.06, -.03, '#b5603a')
        h.front(3.64, 5.48, 1.60, 1.69, -.08, '#b5603a')
        for x in np.linspace(3.70, 5.42, 24): u, v = h.p(x, 1.645, -.08); s.dot((u, v), .013, '#7a3a22'); s.dot((u, v), .006, '#d9a04a')
    b.draw(right); b.P('altar', 1.80, F - .02, w=.17, h=.22, seed=6, blood=False, fire=False)
    b.one(1.56, youth('lyre', 6103, cloak=RED, band=IVY, gear=[('lyre', {})]), True, F - .10, 1.04); b.one(2.02, kid('walk', 6104, OCHRE, gear=[torch('R', (74, 10), .5)]), True, F - .08); b.one(2.40, youth('revel', 6105, cloak=OCHRE, band=IVY), True, F - .115)
    b.one(.46, elder('lean', 6106, WHITE), False, F - .03, .98); b.one(4.28, elder('speak', 6107, WINE), True, F - .06); b.one(4.86, woman('jar-head', 6108, under=ROSE, over=False, gear=[('held', dict(kind='hydria', s='L'))]), True, F - .10); b.P('hound', 3.10, F - .10, L=.30, seed=5, colour='#d9c39a')
    return b.say('ΚΑΛΟΣ', 1.98, 1.10)


# ---------------------------------------------------------------- satyr play: rocks and a cave
def cave(seed=13):
    w = W['south']; b = Stage('exedra-south', w, seed); F = b.floor
    b.prop('sea', -.05, .62, w=2.1, h=.42, seed=3, fish=3, line=.0032); b.prop('ship', -.25, .60, L=1.75, seed=4, view='whole', sail=True, band=OCHRE, line=.0032)
    def hills(s):
        r = s.rng; far = C([(1.55, .60), (1.9, 1.10), (2.35, 1.30), (2.8, 1.62), (3.3, 1.58), (3.7, 1.86), (4.3, 1.80), (4.8, 1.96), (5.7, 1.84), (5.7, .3), (1.5, .3), (1.55, .60)], 160); s.shape(far, '#c9b98e', .9); by = np.array([(1.9, .3), (2.2, .9), (2.62, 1.16), (3.0, 1.46), (3.5, 1.50), (3.9, 1.66), (4.5, 1.60), (4.9, 1.40), (5.7, 1.46), (5.7, F - .02), (1.72, F - .02), (1.9, .3)]); q = C(by, 200); s.shape(q, '#b99b68', 1.1)
        # Ledges: a crack, and the shade that lies under it.
        for _ in range(44):
            x, y, L, a = r.uniform(1.9, 5.5), r.uniform(.22, 1.52), r.uniform(.10, .34), r.uniform(.25, 1.15); o = C([(x, y), (x + L * .45 * np.cos(a * 1.25), y + L * .45 * np.sin(a * 1.25)), (x + L * np.cos(a * .7), y + L * np.sin(a * .7))], 16)
            for k in range(3): s.line(o + [.010 + .012 * k, -.010 - .012 * k], 4.2 - k, '#8e6f42', .20, clip=q, taper=(.3, .3))
            s.line(o, r.uniform(.6, 1.3), '#6d5030', .8, clip=q, taper=(.4, .2))
        m = C([(3.18, F), (3.14, .62), (3.34, 1.02), (3.72, 1.20), (4.12, 1.10), (4.38, .78), (4.42, F), (3.18, F)], 120); s.shape(m, '#4a3524', 1.3); n = C([(3.36, F), (3.34, .60), (3.50, .90), (3.76, 1.02), (4.04, .94), (4.22, .66), (4.26, F), (3.36, F)], 100); s.fill(n, DARK)
    b.draw(hills); b.prop('tree', 3.02, 1.44, kind='pine', h=.62, seed=5, line=.0032); b.prop('tree', 5.10, F, kind='olive', h=1.55, seed=9, line=.0032); b.prop('tree', 4.55, 1.52, kind='laurel', h=.44, seed=8, line=.0032)
    b.one(3.80, dict(kind='elder', pose=pose('look-back'), dress=[('chlamys', '#8a6a3c', dict(pat='line', c1=CREAM))], hair_='long', beard_=.05, tint='#3a2a1c', skin='#a5623a', seed=6201), True, F - .02, 1.52)
    b.draw(lambda s: s.shape(C([(3.10, F - .06), (3.16, .34), (3.34, .43), (3.52, .30), (3.62, F - .06), (3.10, F - .06)], 50), '#b99b68', 1.1))
    b.one(.52, youth('staff', 6202, cloak=OCHRE, chiton=WHITE, gear=[('spear', dict(length=1.12))]), False, F - .08, .98)
    b.one(1.02, youth('walk', 6203, cloak=RED, chiton=CREAM, kind='man', beard_=.022, head=('pilos', dict(colour='#e3d3ac')), gear=[('held', dict(kind='kantharos'))]), False, F - .11, 1.04)
    b.one(1.66, dict(satyr('offer', 6204), tint='#cfc6b4', beard_=.042), True, F - .09); b.one(2.14, satyr('dance', 6205), True, F - .06); b.one(2.86, satyr('pipes', 6206, [('pipes', {})]), True, F - .11); b.one(4.74, satyr('jump', 6207), True, F - .06); b.one(5.30, satyr('staff', 6208, [('staff', dict(length=.95, grip=.6))]), True, F - .10)
    for x, s, k, y in ((4.30, 'goat', '#cdb48a', -.105), (4.62, 'sheep', None, -.12), (2.48, 'sheep', None, -.13)): b.P(s, x, F + y, True, L=.30, seed=int(x * 7), **(dict(colour=k) if k else {}))
    return b.say('ΟΔΥΣΕΥΣ', .96, 1.02).say('ΣΙΛΕΝΟΣ', 1.70, 1.0).text('ΠΟΛΥΦΕΜΟΣ', 3.55, 1.045, .040, '#e6d3a6')


ALL = dict(east=palace, north=street, south=cave)
