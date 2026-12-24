"""Pictures of the other halls.

Attested by Pausanias: in the Theseion the Amazons, the Centaurs with Theseus,
who has already killed one while the rest fight on even terms, and Mikon's
Theseus with the ring and Amphitrite's crown (1.17.2-3); among the Dioskouroi
the brides from Leukippos' house, by Polygnotos, and Mikon's Argonauts, with most
care given to Akastos and his horses (1.18.1); on the Akropolis the pictures of
1.22.6-7; at the temple of Dionysos those of 1.20.3, whose date and building are
not certain. Their composition is ours throughout.
"""
from board import Board
from cast import *
from stoa import arrows, litter, image, spoils

CREAMY = '#ebe1c9'


def start(name, w, h, px, seed, ground=CREAMY):
    b = Board(name, w, h, px, ground, seed); b.g = lambda x, y, w_, s, ends=(0, 0), c='#dcc79d', amp=.035, depth=.13: b.prop('ground', x, y, w=w_, seed=s, colour=c, depth=depth, amp=amp, ends=ends)
    def sit(x, y, s, spec, kind='stool', cl=RED, flip=False): b.prop('seat', x, y, flip=flip, kind=kind, w=.30 * s, h=.415 * s, cloth=cl, seed=int(x * 10)); b.man(x + (.115 if not flip else -.115) * s, y, s, flip, **spec)
    def rocky(x, y, s, spec, seed=1, flip=False, w=.62): b.prop('rock', x - w * s * .48 if not flip else x + w * s * .48, y, flip=flip, w=w * s, h=.40 * s, seed=seed); b.man(x + (.02 if not flip else -.02) * s, y, s, flip, **spec)
    b.sit, b.rocky = sit, rocky; return b


# ---------------------------------------------------------------- Theseion
def theseus_amazons(px=600):
    b = start('theseus-amazons', 4.2, 1.7, px, 21); S = .80; b.g(-.05, .74, 4.4, 1); b.prop('tree', 3.72, .76, kind='laurel', h=.88, seed=4)
    b.crowd(.75, S, [(.36, .01, hoplite('strike', 401, dev='star', field=RED)), (1.08, 0, amazon('thrust_l', 402, 'spear')), (1.72, .02, amazon('bowman', 403, 'bow', None)), (2.50, 0, hoplite('charge', 404, dev='cock', field=WHITE)), (3.10, .01, amazon('fall-back', 405, None, None), 1)])
    b.g(-.05, .10, 4.4, 2); b.crowd(.09, S, [(.40, 0, hoplite('thrust', 410, dev='bull', field=BLACK)), (1.06, .01, amazon('sink', 411, 'axe', 'pelta'), 1), (1.76, 0, youth('slash', 412, cloak=RED, chiton=WHITE, band=OCHRE, gear=[('sword',), ('shield', dict(face=(-8, 34), colour=OCHRE, device='triskeles', dev=BLACK, rim=BROWN))]))]); b.rider(2.94, .06, S, True, rider=amazon('ride-spear', 413, 'spear', None), ride='rear', coat='white'); b.man(3.84, .09, S, **amazon('slash_l', 414, 'axe', 'pelta'))
    for s, x, y, k in (('ΘΕΣΕΥΣ', 1.80, .98, .040), ('ΑΜΑΖΟΝΕΣ', 2.7, 1.58, .042), ('ΑΘΕΝΑΙΟΙ', .3, 1.58, .042)): b.label(s, x, y, k)
    return b


def centaurs(px=600):
    b = start('centaurs', 7.4, 1.7, px, 22); S = .755; C_ = lambda x, y, n, s, ride='gallop', coat='bay', flip=False, w='club', **k: b.centaur(x, y, S, flip, man=horseman(n, s, w, **k), ride=ride, right=True, coat=coat)
    b.g(-.05, .57, 7.6, 1); b.prop('column', .22, .59, h=1.09, w=.10); b.prop('column', 7.18, .59, h=1.09, w=.10); b.prop('garland', 2.3, 1.60, w=1.1, drop=.10); b.prop('garland', 4.4, 1.60, w=1.1, drop=.10)
    b.prop('couch', .46, .57, L=.98, h=.30, cloth=WINE); b.man(1.16, .59, S, **woman('flee', 501, hair='loose', over=False)); C_(2.06, .57, 'strike', 502, 'rear', 'chestnut', True, None); b.man(2.86, .59, S, True, **lapith('thrust', 503, 'spear', chiton=WHITE)); b.man(3.70, .59, S, **lapith('slash', 504, 'axe', OCHRE)); C_(4.56, .57, 'plead', 505, 'pull', 'bay', True, None); b.man(5.30, .59, S, True, **lapith('strike', 506, 'sword', BLUE)); C_(6.20, .57, 'offer', 507, 'canter', 'dun', False, None); b.man(6.84, .61, S * .98, **woman('fall-back', 508, over=False, hair='loose', under=OCHRE), flip=True)
    b.g(-.05, .08, 7.6, 2); C_(.66, .05, 'club', 510, 'gallop', 'black'); b.man(1.62, .09, S, **hoplite('strike_l', 511, dev='lion', field=RED, armour=False, greaves=False)); b.prop('pot', 2.10, .09, kind='krater', size=.42); C_(2.98, .06, 'sink', 512, 'fall', 'chestnut', False, None); b.man(3.62, .09, S * 1.08, True, **youth('slash', 513, cloak=RED, band=OCHRE, gear=[('sword',)]))
    C_(4.52, .07, 'club', 514, 'rear', 'white', False, 'club'); b.man(5.16, -.26, S, **hoplite('kneel', 515, dev='snake', field=BLACK)); b.prop('rock', 4.84, -.03, w=.72, h=.16, seed=3); C_(5.98, .07, 'club', 516, 'rear', 'bay', True, 'club'); b.man(6.92, .09, S, True, **lapith('thrust', 517, 'spear', WINE))
    for s, x, y, k in (('ΘΕΣΕΥΣ', 3.50, 1.06, .042), ('ΚΑΙΝΕΥΣ', 5.0, .66, .040), ('ΠΕΙΡΙΘΟΣ', 3.6, 1.58, .040), ('ΚΕΝΤΑΥΡΟΙ', 1.5, 1.60, .040)): b.label(s, x, y, k)
    return b


def ring(px=600):
    b = start('ring', 4.2, 1.7, px, 23); S = .78; b.prop('sea', -.05, 1.06, w=4.3, h=1.1, seed=2, fish=9, colour='#5a8a9c'); b.prop('ship', -.30, .86, L=2.9, seed=5, view='whole', band=OCHRE, right=True); b.man(.72, 1.10, S * .72, **king('point', 601, WINE, gear=[])); b.man(1.28, 1.10, S * .72, **woman('grieve', 602, hair='loose')); b.man(1.68, 1.10, S * .72, **youth('look-back', 603, cloak=OCHRE)); b.man(.28, 1.10, S * .72, **woman('veil', 604)); b.g(2.8, .10, 1.5, 3, (.3, 0), '#cdbb8e')
    b.man(2.44, .40, S, **{**youth('climb', 605, cloak=RED, hair_='long', band=LAUREL)}); b.sit(3.30, .12, S * 1.04, dict(woman('offer', 606, under=WHITE, over=RED), pose=pose({**P['sit'], 'uaR': (20, 24), 'faR': (40, 16), 'uaL': (16, 6), 'faL': (36, 6)}), gear=[]), 'throne', WINE, True); b.draw(wreath(2.86, 1.0, .055)); b.man(3.94, .12, S * 1.05, **king('staff', 607, BLUE, tint='#33201a', s='R', knob=None), flip=True); b.man(1.34, -.08, S * .9, **{**woman('fly', 608, over=False, hair='loose')})
    for s, x, y, k in (('ΜΙΝΟΣ', .5, 1.58, .042), ('ΘΕΣΕΥΣ', 2.36, 1.42, .042), ('ΑΜΦΙΤΡΙΤΕ', 3.0, 1.12, .038), ('ΠΟΣΕΙΔΟΝ', 3.7, 1.24, .038)): b.label(s, x, y, k, '#efe0c0' if y < 1.02 else '#8a2f1e')
    return b


def wreath(x, y, r, c='#cf9a3f'):
    def f(s):
        t = np.linspace(.5, 2 * np.pi - .1, 40) - np.pi / 2; s.line(np.c_[x + r * np.cos(t), y + r * np.sin(t)], 1.3, '#4a2f1d')
        for a in np.linspace(.5, 5.9, 17) - np.pi / 2: p = np.array([x + r * np.cos(a), y + r * np.sin(a)]); [s.shape(np.array([p, p + r * .34 * np.array([np.cos(a + q * .9 + 1.2), np.sin(a + q * .9 + 1.2)]) + r * .10 * np.array([np.cos(a), np.sin(a)]) * q, p + r * .52 * np.array([np.cos(a + q * .7 + 1.4), np.sin(a + q * .7 + 1.4)])]), c, .35) for q in (1, -1)]
    return f


# ---------------------------------------------------------------- the Dioskouroi
def leukippos(px=600):
    b = start('leukippos', 5.76, 1.7, px, 24); S = .82; b.g(-.05, .72, 5.9, 1); b.prop('altar', 2.72, .74, w=.36, h=.38, seed=1); b.prop('tree', 4.7, .74, kind='laurel', h=.9, seed=8); b.prop('front', 0.05, .74, w=.86, h=.92, seed=4)
    b.crowd(.74, S, [(1.24, 0, king('speak', 701, RED)), (1.86, .01, woman('flee', 702, over=False)), (2.42, 0, woman('run-arms', 703, over=False, hair='loose')), (3.34, 0, woman('veil', 704, over=BLUE)), (3.92, .01, woman('look-back', 705, over=False)), (5.36, 0, youth('stand', 707, cloak=WINE, head=('petasos', dict(colour='#c9a46a')), gear=[('spear', dict(length=1.2, aim=(86, 6)))]), 1)])
    b.g(-.05, .10, 5.9, 2); hero = lambda s, c: youth('drive', s, cloak=c, chiton=WHITE, head=('pilos', dict(colour=WHITE)))
    b.car(1.10, .07, S, driver=hero(710, RED), second=woman('look-back', 711, over=False, hair='loose', under=OCHRE), ride='gallop', coats=('white', 'bay', 'white', 'black')); b.man(3.02, .09, S, **youth('wrestle', 712, cloak=BLUE, head=('pilos', dict(colour=WHITE)))); b.man(3.36, .10, S * .98, **woman('fall-back', 713, over=False, under=ROSE, hair='loose')); b.car(4.14, .07, S, driver=youth('drive', 714, cloak=False, chiton=RED), ride='stand', coats=('chestnut', 'white', 'black', 'bay'), car='#3f6797')
    for s, x, y, k in (('ΛΕΥΚΙΠΟΣ', 1.0, 1.60, .040), ('ΠΟΛΥΔΕΥΚΕΣ', .5, 1.04, .040), ('ΚΑΣΤΟΡ', 2.8, 1.02, .040), ('ΗΙΛΑΕΙΡΑ', .9, .98, .036), ('ΦΟΙΒΕ', 3.4, .98, .036)): b.label(s, x, y, k)
    return b


def argonauts(px=600):
    b = start('argonauts', 5.76, 1.7, px, 25); S = .82; b.prop('sea', 3.3, .98, w=2.6, h=.9, seed=5, fish=4, shore=(.5, 0)); b.prop('ship', 3.55, .70, L=3.9, seed=7, view='stern', band=RED); b.prop('rock', 1.74, .72, w=1.3, h=.34, seed=5); b.g(-.05, .72, 3.7, 1, (0, .5)); b.prop('tree', .16, .74, kind='pine', h=.92, seed=3)
    b.crowd(.74, S, [(.62, 0, youth('stand', 801, cloak=WINE, gear=[('spear', dict(length=1.2, aim=(87, 6)))])), (1.18, .01, herakles('staff', 802, None, gear=[('staff', dict(length=.7, grip=.9))])), (2.94, .0, athena('staff', 803))]); b.rocky(2.12, .90, S * .96, dict(youth('sit-lyre', 804, cloak=RED, long=True, hair_='long', band=LAUREL, gear=[('lyre', {})])), 9)
    b.man(4.34, 1.015, S * .78, **youth('offer', 805, cloak=False, chiton=WHITE)); b.man(4.94, 1.015, S * .78, **youth('stand', 806, cloak=OCHRE), flip=True)
    b.g(-.05, .10, 5.1, 2, (0, .7)); b.horse(.98, .07, S, pose='prance', coat='white', seed=3); b.horse(1.28, .05, S, pose='stand', coat='black', seed=4); b.man(1.98, .09, S * 1.04, True, **youth('point', 810, cloak=RED, chiton=WHITE, band=OCHRE)); b.man(2.66, .09, S * 1.04, **youth('speak', 811, cloak=OCHRE, chiton=RED, gear=[], hair_='long')); b.man(3.34, .09, S, True, **hoplite('staff', 812, shield=False, cloak=WINE, helm='corinthian', up=True, hair_='short')); b.man(4.04, .09, S, **youth('jar-head', 813, cloak=False, chiton=OCHRE)); b.draw(jars([(4.62, .10), (4.86, .08)])); b.man(5.28, .10, S, True, **youth('walk', 814, cloak=False, chiton=CREAM))
    for s, x, y, k in (('ΑΚΑΣΤΟΣ', 1.7, 1.04, .042), ('ΙΑΣΟΝ', 2.6, 1.04, .042), ('ΟΡΦΕΥΣ', 1.9, 1.62, .038), ('ΗΕΡΑΚΛΕΣ', 1.0, 1.62, .038), ('ΑΡΓΟ', 4.6, .70, .050)): b.label(s, x, y, k, '#efe0c0' if s == 'ΑΡΓΟ' else '#8a2f1e')
    return b


def jars(l):
    def f(s):
        from flat import C
        for x, y in l:
            o = C([(x - .035, y), (x - .10, y + .18), (x - .085, y + .27), (x - .03, y + .31), (x - .03, y + .39), (x + .03, y + .39), (x + .03, y + .31), (x + .085, y + .27), (x + .10, y + .18), (x + .035, y), (x - .035, y)], 60); s.shape(o, '#b9713f', .9); [s.line(C([(x + e * .03, y + .375), (x + e * .085, y + .36), (x + e * .080, y + .27)], 14), 2.4, '#7d4522') for e in (1, -1)]; s.line([(x - .098, y + .20), (x + .098, y + .20)], .7, '#6e2233')
    return f


# ---------------------------------------------------------------- the hall by the gate of the Akropolis
def diomedes(px=600):
    b = start('diomedes', 1.8, 1.4, px, 31); S = 1.06; b.prop('front', 1.02, .13, w=.92, h=1.18, seed=3); b.prop('altar', .10, .13, w=.34, h=.38, seed=6); b.g(-.05, .13, 1.95, 1); b.man(.78, .11, S, **youth('look-back', 1001, cloak=WINE, chiton=WHITE, gear=[('sword', {})], head=('pilos', dict(colour=WHITE)))); b.man(1.42, .11, S * .98, True, **elder('point', 1002, OCHRE, tint='#33201a', beard=.026, gear=[], head=('pilos', dict(colour=WHITE))))
    b.draw(small_image(1.06, .62)); b.label('ΔΙΟΜΕΔΕΣ', .3, 1.30, .042); b.label('ΟΔΥΣΕΥΣ', 1.2, 1.30, .042); return b


def small_image(x, y, k=.62):
    f0 = image(0, 0)
    def f(s):
        from flat import Flat
        q = Flat(.5, 1.0, s.s * k, 3, -.25, -.06, s.b / k); f0(q); h, w = q.im.shape[:2]; X, Y = int((x - s.x0) * s.s - w / 2), int((s.y0 + s.h - y) * s.s - h); r = s.im[max(Y, 0):Y + h, X:X + w]; a = q.im[max(-Y, 0):][:r.shape[0], :r.shape[1]]; r[:] = r * (1 - a[..., 3:]) + a
    return f


def philoktetes(px=600):
    b = start('philoktetes', 1.8, 1.4, px, 32); S = 1.04; b.prop('rock', -.10, .13, w=1.02, h=1.12, seed=11); b.prop('tree', 1.30, .13, kind='plane', h=1.16, seed=6); b.g(-.05, .13, 1.95, 2); b.rocky(.52, .12, S, dict(elder('sit-grieve', 1011, '#c9a46a', tint='#5a3a24', beard=.046, gear=[])), 12); b.man(1.26, .11, S, True, **elder('offer', 1012, WHITE, tint='#33201a', beard=.028, gear=[], head=('pilos', dict(colour=WHITE)))); b.draw(bowcase(.98, .52)); b.label('ΦΙΛΟΚΤΕΤΕΣ', .1, 1.30, .040); b.label('ΟΔΥΣΕΥΣ', 1.1, 1.30, .042); return b


def bowcase(x, y):
    from flat import C
    def f(s): s.line(C([(x - .20, y - .20), (x - .10, y - .04), (x, y + .03), (x + .13, y + .10), (x + .24, y + .30)], 40), 2.6, '#33201a', taper=(.5, .5)); s.line(C([(x - .20, y - .20), (x - .10, y - .04), (x, y + .03), (x + .13, y + .10), (x + .24, y + .30)], 40), 1.6, '#b5663a', taper=(.5, .5)); s.line([(x - .20, y - .20), (x + .24, y + .30)], .4, '#5a3a22')
    return f


def orestes(px=600):
    b = start('orestes', 2.0, 1.4, px, 33); S = 1.04; b.prop('column', .12, .13, h=1.24, w=.11, order='ionic'); b.prop('column', 1.90, .13, h=1.24, w=.11, order='ionic'); b.g(-.05, .13, 2.1, 3, amp=.0); b.man(.34, .12, S, **woman('run-arms', 1023, over=False, under=OCHRE)); b.sit(1.12, .12, S, dict(king('sit-back', 1021, WINE, tint='#33201a'), gear=[]), 'throne', BLUE); b.man(.78, .11, S * 1.02, **hoplite('thrust', 1022, weapon='sword', shield=False, helm='attic', beard=False)); b.man(1.62, .12, S, True, **{**woman('slash', 1024, over=False, under=RED, hair='loose'), 'gear': [('axe', dict(double=True))]}); b.label('ΟΡΕΣΤΕΣ', .5, 1.32, .040); b.label('ΑΙΓΙΣΘΟΣ', 1.1, 1.32, .040); return b


def pylades(px=600):
    b = start('pylades', 1.8, 1.4, px, 34); S = 1.04; b.g(-.05, .13, 1.95, 4); b.crowd(.11, S, [(.56, 0, hoplite('strike', 1031, dev='hound', field=OCHRE, cloak=RED)), (1.28, .02, hoplite('fall-back', 1032, dev='star', field=BLACK, weapon=None), 1), (1.52, .0, hoplite('strike_l', 1033, dev='dolphin', field=RED))]); b.label('ΠΥΛΑΔΕΣ', .2, 1.32, .040); return b


def polyxena(px=600):
    b = start('polyxena', 1.8, 1.4, px, 35); S = 1.04; b.draw(mound(1.42, .12)); b.g(-.05, .13, 1.95, 5); b.man(.34, .11, S, **elder('grieve', 1041, WINE, tint='#8a7a68', gear=[])); b.man(1.06, .11, S, **woman('stand', 1042, under=WHITE, over=OCHRE, hair='loose', band=RED)); b.man(.72, .11, S * 1.04, **hoplite('walk', 1043, weapon='sword', shield=False, helm='attic', beard=False, cloak=RED)); b.label('ΠΟΛΥΧΣΕΝΕ', 1.0, 1.32, .038); b.label('ΝΕΟΠΤΟΛΕΜΟΣ', .1, 1.32, .038); return b


def mound(x, y):
    from flat import C
    def f(s):
        s.shape(C([(x - .46, y), (x - .36, y + .28), (x - .12, y + .48), (x + .14, y + .48), (x + .36, y + .30), (x + .48, y), (x - .46, y)], 80), '#e6dabf', 1); s.shape([(x - .055, y + .46), (x + .055, y + .46), (x + .045, y + 1.0), (x - .045, y + 1.0)], '#efe6d2', .9); s.shape(C([(x - .07, y + 1.0), (x - .05, y + 1.09), (x, y + 1.14), (x + .05, y + 1.09), (x + .07, y + 1.0), (x - .07, y + 1.0)], 30), '#a63a26', .8)
        for v, c in ((.62, '#a63a26'), (.74, '#3f6797'), (.86, '#a63a26')): s.fill([(x - .056, y + v), (x + .056, y + v), (x + .056, y + v + .018), (x - .056, y + v + .018)], c); s.line(C([(x + .045, y + v), (x + .085, y + v - .05), (x + .075, y + v - .12)], 12), .8, c)
    return f


def skyros(px=600):
    b = start('skyros', 2.4, 1.5, px, 36); S = 1.05; b.prop('column', .10, .13, h=1.34, w=.11, order='ionic'); b.g(-.05, .13, 2.5, 6, amp=0.); b.sit(.42, .12, S, dict(woman('sit', 1051, under=WHITE, over=BLUE), gear=[('held', dict(kind='basket', s='L'))]), 'chair', RED); b.man(1.62, .11, S, **woman('flee', 1052, over=False, under=OCHRE)); b.man(1.12, .11, S * 1.06, **{**woman('strike', 1053, over=False, under=RED, hair='long'), 'gear': [('spear', dict(length=1.2)), ('shield', dict(face=(-8, 34), colour=BLACK, device='lion', dev=WHITE, rim=OCHRE))]}); b.man(2.12, .11, S, True, **elder('point', 1054, WHITE, tint='#33201a', beard=.028, gear=[], head=('pilos', dict(colour='#c9a46a')))); b.draw(litter([(.86, .10, 'helmet')])); b.label('ΑΧΙΛΛΕΥΣ', .9, 1.42, .040); b.label('ΟΔΥΣΕΥΣ', 1.9, 1.42, .040); return b


def nausikaa(px=600):
    b = start('nausikaa', 2.4, 1.5, px, 37); S = 1.03; b.prop('tree', .14, .30, kind='olive', h=1.1, seed=15); b.prop('sea', .70, .20, w=.62, h=.26, seed=6, fish=1, shore=(.16, .16)); b.g(-.05, .13, 1.0, 7, (0, .15)); b.g(1.16, .13, 1.3, 8, (.12, 0)); b.man(.48, .11, S, **{**youth('offer', 1061, cloak=GREEN, kind='man', beard_=.034, hair_='loose')}); b.man(1.90, .11, S * 1.02, True, **woman('stand', 1062, under=WHITE, over=WINE, band=OCHRE)); b.man(1.30, .12, S * .98, **woman('flee', 1063, over=False, under=OCHRE)); b.man(2.24, .11, S, True, **woman('offer', 1064, over=False, under=ROSE, hair='sakkos')); b.label('ΝΑΥΣΙΚΑΑ', 1.6, 1.42, .040); b.label('ΟΔΥΣΕΥΣ', .4, 1.42, .040); return b


def alkibiades(px=600):
    b = start('alkibiades', 2.4, 1.6, px, 38); S = .90; b.g(-.05, .13, 2.5, 9); b.car(1.02, .11, S, driver=youth('drive', 1071, cloak=False, chiton=WHITE, band=LAUREL), ride='canter', coats=('white', 'black', 'chestnut', 'bay')); b.man(1.98, .86, S * .66, True, **nike('fly', 1072)); b.draw(wreath(1.57, 1.17, .055)); b.prop('column', 2.24, .13, h=.80, w=.10); b.label('ΑΛΚΙΒΙΑΔΕΣ', .2, 1.50, .040); b.label('ΝΕΜΕΑ', 1.8, 1.46, .040); return b


def perseus(px=600):
    b = start('perseus', 1.8, 1.4, px, 39); S = 1.04; b.g(-.05, .13, 1.95, 10); b.sit(1.30, .12, S, king('sit-staff', 1081, WINE, tint='#6a5a4a', s='L', skin='#c9c2b0'), 'throne', RED, True); b.man(.52, .11, S, **{**youth('point', 1082, cloak=BLUE, chiton=WHITE, feet='boots', head=('petasos', dict(colour='#c9a46a'))), 'pose': {**pose('point'), 'fingersR': 'fist'}}); b.draw(gorgon(.865, .745, .078)); b.label('ΠΕΡΣΕΥΣ', .2, 1.32, .040); b.label('ΠΟΛΥΔΕΚΤΕΣ', 1.0, 1.32, .038); return b


def gorgon(x, y, r=.085):
    from flat import C
    def f(s):
        for i, a in enumerate(np.linspace(0, 2 * np.pi, 12)[:-1]): t = np.linspace(0, 1, 16); q = np.c_[x + (r * .9 + t * r * .75) * np.cos(a + .28 * np.sin(t * 6 + i)), y + (r * .9 + t * r * .75) * np.sin(a + .28 * np.sin(t * 6 + i))]; s.line(q, 2.0, '#33201a', taper=(1, .7)); s.line(q, 1.1, '#5f7f57', taper=(1, .7)); s.dot(q[-1], r * .10, '#33201a')
        t = np.linspace(0, 2 * np.pi, 50); s.shape(np.c_[x + r * np.cos(t), y + r * .95 * np.sin(t)], '#e6cfae', .9)
        for e in (1, -1): s.shape(C([(x + e * r * .15, y + r * .18), (x + e * r * .40, y + r * .36), (x + e * r * .68, y + r * .18), (x + e * r * .40, y + r * .06), (x + e * r * .15, y + r * .18)], 20), '#f0e7d2', .5); s.dot((x + e * r * .40, y + r * .20), r * .10); s.line(C([(x + e * r * .08, y + r * .34), (x + e * r * .42, y + r * .54), (x + e * r * .80, y + r * .30)], 12), .8)
        s.line([(x - r * .10, y + r * .25), (x - r * .20, y - r * .14), (x + r * .20, y - r * .14), (x + r * .10, y + r * .25)], .6); o = C([(x - r * .62, y - r * .32), (x, y - r * .24), (x + r * .62, y - r * .32), (x + r * .30, y - r * .62), (x - r * .30, y - r * .62), (x - r * .62, y - r * .32)], 40); s.shape(o, '#6e2233', .7); s.fill([(x - r * .5, y - r * .36), (x + r * .5, y - r * .36), (x + r * .45, y - r * .44), (x - r * .45, y - r * .44)], '#f0e7d2'); s.shape(C([(x - r * .16, y - r * .46), (x - r * .13, y - r * .86), (x + r * .13, y - r * .86), (x + r * .16, y - r * .46)], 20), '#a63a26', .5)
    return f


def boy_jars(px=600):
    b = start('boy-jars', 1.0, 1.3, px, 40); b.g(-.05, .13, 1.1, 11); b.prop('column', .12, .13, h=1.05, w=.10); b.man(.50, .11, 1.02, **youth('jar-head', 1091, cloak=False, chiton=OCHRE, kind='boy')); b.prop('pot', .575, .895, kind='hydria', size=1.0); b.draw(jars([(.86, .10)])); return b


def wrestler(px=600):
    b = start('wrestler', 1.0, 1.3, px, 41); b.g(-.05, .13, 1.1, 12); b.prop('pot', .86, .13, kind='amphora', size=1.0); b.man(.38, .11, 1.0, **youth('wrestle', 1101, cloak=False, gear=[], feet=None)); b.text('ΤΙΜΑΙΝΕΤΟΣ ΕΓΡΑΦΣΕΝ', .10, 1.18, .036); return b


def mousaios(px=600):
    b = start('mousaios', 1.4, 1.3, px, 42); S = 1.02; b.prop('tree', 1.14, .13, kind='laurel', h=1.06, seed=17); b.g(-.05, .13, 1.5, 13); b.rocky(.42, .12, S, dict(youth('sit-lyre', 1111, cloak=RED, long=True, hair_='long', band=LAUREL, gear=[('lyre', {})])), 14); b.man(1.02, .11, S, True, **{**woman('stand', 1112, under=WHITE, over=BLUE)}); b.label('ΜΟΣΑΙΟΣ', .1, 1.22, .040); b.label('ΜΟΣΑ', .95, 1.22, .040); return b


# ---------------------------------------------------------------- Dionysos
def hephaistos(px=600):
    b = start('hephaistos-return', 3.4, 1.4, px, 51); S = 1.0; b.g(-.05, .12, 3.5, 1); b.man(.36, .10, S, **satyr('pipes', 1201, [('pipes', {})])); b.rider(1.12, .08, S * .90, rider=dict(kind='man', pose=pose('ride'), dress=[('chiton', OCHRE, dict(hem=.42, pat='line', c1=RED))], head=('pilos', dict(colour='#c9a46a')), beard_=.034, gear=[('club', dict(length=.30))], seed=1202), ride='walk', coat='dun'); b.man(1.94, .10, S * 1.04, **dionysos('look-back', 1203)); b.man(2.44, .11, S, **maenad('dance', 1204)); b.sit(2.92, .11, S * 1.05, dict(woman('sit', 1205, under=WHITE, over=WINE, band=OCHRE), gear=[('crown', {})]), 'throne', RED, True)
    for s, x, y, k in (('ΗΕΦΑΙΣΤΟΣ', .9, 1.32, .038), ('ΔΙΟΝΥΣΟΣ', 1.7, 1.32, .038), ('ΗΕΡΑ', 2.9, 1.32, .038)): b.label(s, x, y, k)
    return b


def pentheus(px=600):
    b = start('pentheus', 2.0, 1.4, px, 52); S = 1.0; b.prop('rock', -.1, .12, w=2.2, h=.62, seed=21); b.prop('tree', 1.02, .30, kind='pine', h=1.0, seed=8); b.g(-.05, .12, 2.1, 2); b.man(1.02, .11, S, **youth('fall-back', 1211, cloak=RED, chiton=WHITE)); b.man(.46, .10, S, **maenad('wrestle', 1212, gear=[])); b.man(1.62, .10, S, True, **maenad('slash', 1213)); b.label('ΠΕΝΘΕΥΣ', .8, 1.32, .040); return b


def lykourgos(px=600):
    b = start('lykourgos', 2.0, 1.4, px, 53); S = 1.0; b.prop('tree', 1.10, .12, kind='vine', h=1.1, seed=3); b.g(-.05, .12, 2.1, 3); b.man(.52, .10, S, **{**king('slash', 1221, WINE, tint='#33201a'), 'gear': [('axe', dict(double=True))]}); b.man(1.16, .11, S * .98, **maenad('sink', 1222, gear=[], blow=None)); b.man(1.70, .10, S * 1.04, True, **dionysos('point', 1223, cup=None)); b.label('ΛΥΚΟΡΓΟΣ', .3, 1.32, .040); b.label('ΔΙΟΝΥΣΟΣ', 1.4, 1.32, .038); return b


def ariadne(px=600):
    b = start('ariadne', 3.4, 1.4, px, 54); S = 1.0; b.prop('sea', -.05, .70, w=1.4, h=.7, seed=9, fish=3, shore=(0, .5)); b.prop('ship', -1.0, .52, L=2.4, seed=9, view='whole', sail=True, band=OCHRE); b.man(.36, .74, S * .72, **youth('look-back', 1231, cloak=RED, chiton=WHITE)); b.prop('rock', 1.02, .12, w=1.3, h=.46, seed=23); b.prop('tree', 1.06, .40, kind='vine', h=.94, seed=5); b.g(.7, .12, 2.8, 4, (.3, 0)); b.man(1.62, .12, S, **{**woman('sleep', 1232, under=WHITE, over=ROSE, hair='loose', band=None)}); b.man(2.38, .10, S * 1.05, True, **dionysos('offer', 1233, young=True)); b.man(2.86, .10, S, True, **satyr('dance', 1234)); b.man(3.20, .12, S, True, **maenad('maenad', 1235))
    for s, x, y, k in (('ΘΕΣΕΥΣ', .1, 1.32, .038), ('ΑΡΙΑΔΝΕ', 1.3, 1.32, .038), ('ΔΙΟΝΥΣΟΣ', 2.1, 1.32, .038)): b.label(s, x, y, k)
    return b


def queen_wedding(px=600):
    b = start('queen-wedding', 2.6, 1.35, px, 55); S = .98; b.prop('tree', .1, .12, kind='vine', h=1.1, seed=9); b.prop('column', 2.48, .12, h=1.12, w=.10); b.g(-.05, .12, 2.7, 5, amp=0.); b.man(1.46, .10, S, True, **woman('veil', 1242, under=WHITE, over=OCHRE, band=OCHRE)); b.man(.98, .10, S * 1.05, **dionysos('offer', 1241, cup=None)); b.man(.36, .10, S, **satyr('walk', 1243, [('staff', dict(knob='torch', length=.7, grip=.4, s='L', aim=(80, 10)))])); b.man(2.08, .10, S, True, **{**elder('staff', 1244, WHITE, band=LAUREL)}); b.label('ΔΙΟΝΥΣΟΣ', .7, 1.26, .038); b.label('ΒΑΣΙΛΙΝΝΑ', 1.4, 1.26, .038); return b


ALL = dict(zip(('theseus-amazons', 'centaurs', 'ring', 'leukippos', 'argonauts', 'diomedes', 'philoktetes', 'orestes', 'pylades', 'polyxena', 'skyros', 'nausikaa', 'alkibiades', 'perseus', 'boy-jars', 'wrestler', 'mousaios', 'hephaistos-return', 'pentheus', 'lykourgos', 'ariadne', 'queen-wedding'),
    (theseus_amazons, centaurs, ring, leukippos, argonauts, diomedes, philoktetes, orestes, pylades, polyxena, skyros, nausikaa, alkibiades, perseus, boy_jars, wrestler, mousaios, hephaistos, pentheus, lykourgos, ariadne, queen_wedding)))
