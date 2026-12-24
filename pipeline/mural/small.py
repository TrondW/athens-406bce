"""Small painted boards: gifts in shrines, at springs and on trees, pictures over a hearth or a door.

Attested: painted wooden boards given to gods (Pitsa near Sikyon, about 540-530 BC: a sacrifice to
the Nymphs, flat colours on a white ground, with names); clay plaques with potters at the kiln
(Penteskouphia near Corinth); boards of thanks for a voyage survived (Diog. Laert. 6.59 has
Diogenes joke about them on Samothrace). The scenes below follow such subjects and those of Attic
vases and votive reliefs; drawing, pairing and place in the city are ours (conjectural).

Measures are in heights of a grown man; "unit" says how many metres a man is high on the board.
"""
import numpy as np
from board import Board
from cast import *
from figure import mix
from flat import C
from halls import mound, wreath

PX = 900  # points in a metre of board
CHALK = '#efe6d0'
LINE = .0076


class Small(Board):
    def __init__(self, name, w, h, seed, unit=.20, ground=CHALK, edge=RED):
        super().__init__(name, w, h, PX * unit, ground, seed, line=LINE); self.unit = unit; self.edge = edge; self.ink = LINE

    def prop(self, name, x, y, flip=False, fade=1., **spec): return super().prop(name, x, y, flip, fade, **{'line': LINE, **spec})
    def floor(self, y=.09, c='#d9c398'): self.y = y; return self.draw(lambda s: (s.fill([(0, 0), (self.w, 0), (self.w, y), (0, y)], c), s.line([(0, y), (self.w, y)], 1.1, '#5a3a26', taper=(1, 1)), [s.line([(x, y * q), (x + .10, y * q)], .5, '#8a6a42') for x, q in zip(s.rng.uniform(0, self.w, 9), s.rng.uniform(.25, .75, 9))]))
    def sit(self, x, y, s, spec, kind='stool', cl=RED, flip=False): self.prop('seat', x, y, flip=flip, kind=kind, w=.30 * s, h=.415 * s, cloth=cl, seed=int(x * 10)); return self.man(x + (.115 if not flip else -.115) * s, y, s, flip, **spec)
    def rocky(self, x, y, s, spec, seed=1, flip=False, w=.62): self.prop('rock', x - w * s * .48 if not flip else x + w * s * .48, y, flip=flip, w=w * s, h=.40 * s, seed=seed); return self.man(x + (.02 if not flip else -.02) * s, y, s, flip, **spec)
    def say(self, s, x=None, y=None, size=.075, c='#8a2f1e'): x = self.w / 2 - len(s) * size * .43 if x is None else x; return self.text(s, x, self.h - .055 - size if y is None else y, size, c)

    def close(self):
        """The painted line round the edge."""
        w, h, m = self.w, self.h, .022 / self.unit * .5
        def f(s): [s.line(np.array(p), .012 / self.unit * .5 / LINE, self.edge, .92, taper=(1, 1)) for p in ([(m, m), (w - m, m)], [(w - m, m), (w - m, h - m)], [(w - m, h - m), (m, h - m)], [(m, h - m), (m, m)])]
        return self.draw(f)


def cave(b, c='#b9a27c'):
    def f(s):
        r = s.rng; w, h = b.w, b.h; t = np.linspace(0, 1, 26); d = .10 + .05 * np.sin(t * 19) + r.uniform(0, .05, 26); left = np.c_[d[:9], np.linspace(.06, h - .10, 9)]; top = np.c_[np.linspace(.10, w - .10, 14), h - d[9:23] * .9]; right = np.c_[w - d[17:26], np.linspace(h - .10, .06, 9)]; q = C(np.vstack([left, top, right]), 160); s.fill(np.vstack([q, [(w, .06), (w, h), (0, h), (0, .06)]]), c); s.line(q, 1.2, '#5a4228', taper=(1, 1)); [s.line(C([(x, h - .02), (x + .02, h - .06), (x + .07, h - .05)], 8), .6, '#7a6040') for x in r.uniform(.1, w - .1, 12)]
    return b.draw(f)


kid = lambda n, s, c=None, girl=False, **k: dict(woman(n, s, over=False, under=c or ROSE, **k), kind='girl') if girl else youth(n, s, kind='boy', cloak=False, chiton=c, **k)
TORCHES = {**P['stand-front'], 'uaR': (-148, 26), 'faR': (118, 20), 'uaL': (-32, 26), 'faL': (62, 20), 'gripR': (100, 8), 'gripL': (80, 8)}
torch = lambda s='R', aim=(84, 8), length=.62: ('staff', dict(knob='torch', length=length, grip=.34, s=s, aim=aim))


def sacrifice():
    b = Small('sacrifice', 3.4, 1.42, 1, .185); b.floor(); y = .08; b.prop('altar', 2.74, y, w=.42, h=.42, seed=2); b.man(2.30, y, 1., **woman('pour', 3001, under=WHITE, over=BLUE, gear=[('held', dict(kind='oinochoe'))])); b.man(1.72, y + .01, .72, **kid('walk', 3002, OCHRE)); b.prop('sheep', 1.66, y - .01, L=.46, seed=3); b.man(1.18, y, .84, **youth('pipes', 3003, cloak=False, chiton=RED, kind='youth', gear=[('pipes', {})], band=LAUREL)); b.man(.74, y, .98, **woman('walk', 3004, under=OCHRE, over=WINE, gear=[('sprig', {})])); b.man(.30, y, .96, **woman('walk', 3005, under=WHITE, over=GREEN, gear=[('sprig', {})])); return b.say('ΤΑΙΣ ΝΥΜΦΑΙΣ ΑΝΕΘΕΚΕΝ', .5).close()


def nymphs():
    b = Small('nymphs', 2.8, 1.46, 2, .185); b.floor(); cave(b); y = .08
    for x, s, c in ((.52, 3011, OCHRE), (1.08, 3012, WHITE), (1.64, 3013, ROSE)): b.man(x, y, .96, **woman('dance', s, under=c, over=False, band=LAUREL))
    b.man(2.22, y, 1., **youth('walk', 3014, cloak=RED, chiton=WHITE, feet='boots', head=('petasos', dict(colour='#c9a46a')), gear=[('staff', dict(knob='kerykeion', length=.62, grip=.4, aim=(66, 14)))])); return b.close()


def athena_potter():
    b = Small('athena-potter', 2.05, 1.5, 3, .20); b.floor(); y = .08; b.man(.50, y, 1.04, **athena('offer', 3021, c=RED)); b.prop('wheel', 1.10, y, size=.62, seed=4); b.sit(1.68, y, 1., dict(youth('sit', 3022, cloak=False, kind='man', beard_=.026), pose=pose({**P['sit'], 'uaR': (-38, 22), 'faR': (4, 10), 'uaL': (-46, 8), 'faL': (6, 4)})), 'stool', OCHRE, True)
    b.draw(lambda s: (s.line([(1.18, 1.10), (1.94, 1.10)], 3.4, INK_, taper=(1, 1)), s.line([(1.18, 1.10), (1.94, 1.10)], 2.0, '#8a5a30', taper=(1, 1)))); [b.prop('pot', x, 1.112, kind=k, size=.9, seed=i) for i, (x, k) in enumerate(((1.32, 'kylix'), (1.52, 'oinochoe'), (1.72, 'skyphos')))]; b.draw(wreath(.94, 1.02, .052)); return b.say('ΑΘΕΝΑΑΙ', .75, size=.08).close()


INK_ = '#2a1d18'


def kiln():
    b = Small('potter-kiln', 2.4, 1.42, 4, .19); b.floor(); y = .08; b.prop('kiln', 1.30, y, w=.84, h=.82, seed=3); b.man(.46, y, 1., **youth('thrust', 3031, kind='man', cloak=False, beard_=.024, gear=[('rod', dict(length=.86, grip=.42, fork=True))])); b.prop('pot', 2.28, y, kind='hydria', size=1.1, seed=1); b.prop('pot', .95, y, kind='amphora', size=.8, seed=2); return b.say('ΕΠΟΙΕΣΕΝ', .7, .98 + .16, .07).close()


def hermes_ram():
    b = Small('hermes-ram', 1.4, 1.5, 5, .20); b.floor(); y = .08; b.prop('tree', .20, y, kind='olive', h=1.0, seed=6); b.man(.64, y, 1.02, **youth('walk', 3041, kind='man', beard_=.030, cloak=RED, chiton=WHITE, feet='boots', head=('petasos', dict(colour='#c9a46a')), gear=[('staff', dict(knob='kerykeion', length=.62, grip=.4, aim=(70, 16)))])); b.prop('sheep', .72, y - .01, L=.50, seed=7); return b.say('ΗΕΡΜΕΙ', .7).close()


def hekate():
    b = Small('hekate', 1.4, 1.5, 6, .20); b.floor(); y = .08; b.prop('altar', .08, y, w=.24, h=.32, seed=3); b.man(.68, y, 1.04, **dict(woman('stand-front', 3051, under=WINE, over=False, hair='loose', band=OCHRE), pose=pose(TORCHES), gear=[torch('L', (74, 10)), torch('R', (106, 10))])); b.prop('hound', .98, y, L=.32, kind='sit', seed=2, colour='#2e2622', belly='#5a4a40'); return b.say('ΗΕΚΑΤΕΙ', .16, .30 + .62, .07).close()


def herakles_gift():
    b = Small('herakles-gift', 2.3, 1.5, 7, .20); b.floor(); y = .08; b.man(1.86, y, 1.10, True, **herakles('lean', 3061)); b.prop('altar', 1.12, y, w=.34, h=.38, seed=4); b.man(.80, y, .84, **elder('offer', 3062, WHITE, tint='#5a4a3a', gear=[('held', dict(kind='phiale'))])); b.man(.34, y, .60, **kid('walk', 3063, OCHRE)); b.prop('goat', .34, y - .01, L=.40, seed=8); return b.say('ΗΕΡΑΚΛΕΙ', .4).close()


def dionysos_vine():
    b = Small('dionysos-vine', 2.2, 1.5, 8, .20); b.floor(); y = .08; b.prop('tree', 1.86, y, kind='vine', h=1.18, seed=12); b.sit(1.44, y, 1.08, dict(dionysos('sit-staff', 3071)), 'folding', WINE, True); b.man(.52, y, .98, **satyr('pipes', 3072, [('pipes', {})])); b.prop('pot', .98, y, kind='krater', size=1.5, seed=2); return b.say('ΔΙΟΝΥΣΟΙ', .55).close()


def demeter():
    b = Small('demeter', 2.6, 1.5, 9, .19); b.floor(); y = .08; b.man(2.26, y, 1.02, True, **woman('stand', 3082, under=WHITE, over=BLUE, band=OCHRE, gear=[torch('R', (80, 10), .8)])); b.sit(1.66, y, 1.06, dict(woman('sit', 3081, under=OCHRE, over=WINE, veil=True, band=OCHRE), gear=[('ears', dict(s='R', aim=(84, 10)))]), 'throne', RED, True); b.prop('altar', .92, y, w=.28, h=.34, seed=5, blood=False); b.man(.62, y, .84, **woman('offer', 3083, under=ROSE, over=False, gear=[('held', dict(kind='basket'))])); b.man(.26, y, .56, **kid('walk', 3084, WHITE, True)); return b.say('ΔΕΜΕΤΡΙ ΚΑΙ ΚΟΡΕΙ', .28).close()


def asklepios():
    b = Small('asklepios', 3.0, 1.48, 10, .19); b.floor(); y = .08; b.prop('column', .10, y, h=1.24, w=.10); b.prop('column', 2.90, y, h=1.24, w=.10); b.man(2.62, y, 1., True, **woman('stand', 3092, under=OCHRE, over=GREEN)); b.sit(2.06, y, 1.08, dict(elder('sit-staff', 3091, WHITE, tint='#5a4030', beard=.036), gear=[('staff', dict(length=.98, grip=.6, aim=(94, 6)))]), 'throne', RED, True); b.prop('snake', 1.36, y, L=.44, seed=1); b.man(1.00, y, .84, **elder('offer', 3093, OCHRE, tint='#33201a', beard=.024, gear=[])); b.man(.62, y, .82, **woman('speak', 3094, under=WHITE, over=RED)); b.man(.32, y, .54, **kid('walk', 3095, OCHRE)); return b.say('ΑΣΚΛΕΠΙΟΙ', 1.0, .98 + .14, .075).close()


def artemis():
    b = Small('artemis', 2.2, 1.46, 11, .19); b.floor(); y = .08; b.prop('tree', .14, y, kind='laurel', h=.98, seed=8); b.man(.66, y, 1.04, kind='woman', pose=pose('bowman'), dress=[('chiton', OCHRE, dict(hem=.40, pat='band dots', c1=RED, c2=WHITE, count=22))], hair_='bun', band=RED, feet='boots', gear=[('bow', dict(drawn=1, arrow=True))], seed=3101); b.prop('deer', 1.38, y + .02, L=.56, seed=2); return b.say('ΑΡΤΕΜΙΔΙ', .95).close()


def apollo():
    b = Small('apollo', 1.8, 1.5, 12, .20); b.floor(); y = .08; b.prop('tripod', .28, y, h=.84, seed=1); b.prop('tree', 1.60, y, kind='laurel', h=1.10, seed=9); b.man(.92, y, 1.06, **youth('lyre', 3111, cloak=RED, long=True, chiton=WHITE, hair_='long', band=LAUREL, gear=[('lyre', dict(kithara=True))])); return b.say('ΑΠΟΛΛΟΝΙ', .7).close()


def ship():
    b = Small('ship-saved', 3.0, 1.42, 13, .185); b.prop('sea', -.05, .52, w=3.1, h=.56, seed=5, fish=4, colour='#4f8296'); b.prop('ship', .22, .30, L=2.4, seed=4, view='whole', sail=True, band=RED); b.man(1.92, .60, .52, **youth('plead', 3121, kind='man', cloak=False, beard_=.02)); b.draw(lambda s: [star(s, x, 1.18, .085) for x in (.36, 2.62)]); return b.say('ΔΙΟΣΚΟΡΟΙΝ', .56, 1.24, .07).close()


def star(s, x, y, r, c='#cf9a3f'): a = np.arange(16) * np.pi / 8 + np.pi / 2; q = np.where(np.arange(16) % 2, r * .36, r); s.shape(np.c_[x + q * np.cos(a), y + q * np.sin(a)], c, .8)


def rider():
    b = Small('hero-rider', 2.4, 1.72, 14, .18); b.floor(); y = .08; b.prop('tree', 2.18, y, kind='olive', h=1.24, seed=13); b.prop('snake', 1.98, y, L=.40, seed=3, flip=True); b.rider(1.18, y - .03, .98, rider=youth('ride', 3131, cloak=RED, chiton=WHITE, band=OCHRE), ride='prance', coat='white'); b.man(.26, y, .58, **elder('offer', 3132, OCHRE, tint='#33201a', beard=.022, gear=[])); return b.say('ΗΕΡΟΙ', .30, 1.52, .08).close()


def weaver():
    b = Small('weavers', 2.4, 1.44, 15, .19); b.floor(); y = .08; b.prop('loom', 1.16, y, w=.86, h=1.14, seed=4); b.man(.98, y, .98, **dict(woman('offer', 3141, under=WHITE, over=False, band=RED), pose=pose({**P['offer'], 'uaR': (6, 20), 'faR': (38, 14), 'uaL': (18, 6), 'faL': (46, 6)}))); b.sit(.36, y, .98, dict(woman('sit', 3142, under=OCHRE, over=WINE), pose=pose({**P['sit'], 'uaL': (20, 10), 'faL': (66, 10), 'uaR': (-30, 16), 'faR': (14, 10)}), gear=[('spindle', {})]), 'chair', BLUE); b.prop('pot', .84, y, kind='basket', size=1.5, colour='#c9a46a', dark='#8a5a30', wreath=False, seed=3); return b.close()


def child():
    b = Small('jug-child', 1.3, 1.06, 16, .24); b.floor(); y = .08; b.man(.56, y, .78, **dict(kid('walk', 3151), band=LAUREL, gear=[('held', dict(kind='oinochoe', s='R'))])); b.prop('cart', 1.06, y, L=.26, flip=False, seed=2); b.prop('hound', .16, y, L=.24, kind='stand', seed=3, colour='#efe3cb', belly='#fff7e6'); b.draw(lambda s: bunch(s, .98, .88, .034)); return b.close()


def bunch(s, x, y, r):
    s.line([(x, y + r), (x - .01, y + r * 3)], 1.4, '#6a4326')
    for a in range(4): [s.shape(np.c_[x + (i - (3 - a) / 2) * r * 1.7 + r * np.cos(np.linspace(0, 6.3, 14)), y - a * r * 1.5 + r * np.sin(np.linspace(0, 6.3, 14))], '#6e2a4a', .7) for i in range(4 - a)]


def torches():
    b = Small('torch-race', 2.7, 1.44, 17, .19); b.floor(); y = .08; b.prop('altar', 2.18, y, w=.36, h=.42, seed=7); b.man(1.40, y, 1., **youth('charge', 3161, cloak=False, band=OCHRE, feet=None, gear=[torch('R', (70, 12), .46)])); b.man(.52, y, .98, **youth('charge', 3162, cloak=False, band=RED, feet=None, gear=[torch('R', (62, 12), .46)])); return b.say('ΠΡΟΜΕΘΕΙ', .9, 1.24, .08).close()


def wrestlers():
    b = Small('wrestlers', 2.4, 1.42, 18, .19); b.floor(); y = .08; b.man(.72, y, 1., **youth('wrestle', 3171, cloak=False, feet=None, band=RED)); b.man(1.30, y, 1., True, **youth('wrestle', 3172, cloak=False, feet=None, kind='man', beard_=.018)); b.man(2.02, y, 1.02, True, **elder('point', 3173, WINE, tint='#4a3a30', beard=.026, gear=[('rod', dict(length=.6, grip=.1, aim=(140, 12)))])); b.prop('basin', .20, y, w=.30, h=.50, seed=2); return b.say('ΗΕΡΜΕΙ', .95).close()


def poseidon():
    b = Small('poseidon', 1.9, 1.5, 19, .20); b.prop('sea', -.05, .30, w=2.0, h=.34, seed=7, fish=2, colour='#4f8296'); y = .10; b.prop('rock', .10, -.06, w=.9, h=.24, seed=9); b.man(.58, y, 1.06, **{**king('strike', 3181, WINE, tint='#4a3a30'), 'gear': [('trident', dict(length=1.05, grip=.5))]}); b.draw(lambda s: __import__('flat').dolphin(s, 1.48, .52, .52, -1, .3)); return b.say('ΠΟΣΕΙΔΟΝΙ', .9, 1.32, .07).close()


def tomb():
    b = Small('at-the-tomb', 1.9, 1.62, 20, .20, '#f2ead8'); b.floor(c='#e2d3b2'); y = .08; b.draw(mound(.98, y)); b.man(1.56, y, 1., True, **youth('staff', 3191, cloak=WINE, feet='boots', head=('petasos', dict(colour='#c9a46a')), gear=[('spear', dict(length=1.24, grip=.6, aim=(88, 6)))])); b.man(.38, y, .98, **woman('offer', 3192, under=WHITE, over=RED, gear=[('ribbon', dict(s='R')), ('held', dict(kind='lekythos', s='L'))])); return b.close()


def feast():
    b = Small('hero-feast', 2.7, 1.46, 21, .19); b.floor(); y = .08; b.prop('couch', .84, y, L=1.18, h=.40, cloth=WINE, seed=2, flip=True); b.man(1.42, y + .02, 1.04, True, **dict(kind='man', pose=pose('recline-cup'), dress=[('himation', WHITE, dict(pat='band', c1=RED))], hair_='long', beard_=.030, band=OCHRE, gear=[('held', dict(kind='phiale'))], seed=3201)); b.prop('table', 1.06, y - .02, L=.62, h=.22, seed=4); b.sit(.42, y, .98, dict(woman('sit', 3202, under=OCHRE, over=BLUE)), 'stool', RED); b.man(2.44, y, .72, True, **kid('offer', 3203, None, gear=[('held', dict(kind='oinochoe'))])); b.prop('snake', 2.10, .92, L=.34, seed=5, flip=True); return b.say('ΗΕΡΟΙ', .26, 1.26, .08).close()


def farewell():
    b = Small('farewell', 2.3, 1.56, 22, .20); b.floor(); y = .08; b.man(1.14, y, 1.02, **hoplite('stand', 3211, dev='owl', field=BLACK, beard=False, helm='attic')); b.man(1.66, y, .98, True, **woman('pour', 3212, under=WHITE, over=RED, gear=[('held', dict(kind='oinochoe'))])); b.man(.42, y, .98, **elder('staff', 3213, WHITE)); return b.say('ΧΑΙΡΕ', 1.48, 1.36, .08).close()


def herd():
    b = Small('herdsman', 2.7, 1.40, 23, .19); b.floor(); y = .08; b.prop('tree', .22, y, kind='plane', h=1.08, seed=7); a = P['pipes']; b.rocky(.72, y, .98, youth('sit', 3221, cloak='#8a5a34', head=('cap', dict(colour='#c9a46a')), gear=[('pipes', {})]) | dict(pose=pose({**P['sit'], **{k: v for k, v in a.items() if k[:2] in ('ua', 'fa') or k[:4] in ('palm', 'fing', 'grip') or k in ('head', 'neck')}})), 5); b.prop('goat', 1.34, y, L=.44, seed=3); b.prop('sheep', 1.98, y, L=.46, seed=4, horns=False); b.prop('hound', 1.72, .62, L=.0001) if False else None; return b.say('ΠΑΝΙ', 1.6, 1.18, .08).close()


def olives():
    b = Small('olive-harvest', 2.8, 1.52, 24, .185); b.floor(); y = .08; b.prop('tree', 1.38, y, kind='olive', h=1.30, seed=21); b.man(.52, y, 1., **youth('strike', 3231, cloak=False, chiton=OCHRE, gear=[('rod', dict(length=1.0, grip=.12))])); b.man(2.30, y, 1., True, **youth('strike', 3232, cloak=False, chiton=WHITE, kind='man', beard_=.022, gear=[('rod', dict(length=1.0, grip=.12))])); b.man(1.66, y, .92, **woman('sink', 3233, under=ROSE, over=False, hair='sakkos')); b.prop('pot', 1.16, y, kind='basket', size=1.7, colour='#c9a46a', dark='#8a5a30', wreath=False, seed=4); return b.close()


ALL = {f.__name__: f for f in (sacrifice, nymphs, athena_potter, kiln, hermes_ram, hekate, herakles_gift, dionysos_vine, demeter, asklepios, artemis, apollo, ship, rider, weaver, child, torches, wrestlers, poseidon, tomb, feast, farewell, herd, olives)}


def finish(b): return b.compose(joints=False, craze=0, wear=.8)
