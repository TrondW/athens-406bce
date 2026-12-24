"""The four pictures of the Painted Stoa, about 460 BC, here some fifty years old.

Attested: the four subjects and their order, the lines at Oinoe before they
close, Theseus against the Amazons, the kings met over Ajax's outrage with
Kassandra and captive women; at Marathon the even fight, the rout into the
marsh, the Phoenician ships, the hero Marathon, Theseus rising from the earth,
Athena, Herakles, Kallimachos, Miltiades and Echetlos (Pausanias 1.15). Boards,
not plaster (Synesios, Letters 54 and 135). Miltiades foremost, urging on his
men (Aischines 3.186). Plataians in Boeotian caps ([Demosthenes] 59.94). Laodike
(Plutarch, Kimon 4). Kynegeiros and a dog that fought (Aelian, On Animals 7.38).
Several ground lines and names beside the figures as told of Polygnotos'
pictures at Delphi (Pausanias 10.25-31). All else, above all who stands where,
is invented.
"""
from board import Board
from cast import *


def plataian(n, seed, dev, field=WHITE, **k):
    h = hoplite(n, seed, dev=dev, field=field, **k); h['head'] = ('pilos', dict(colour='#c08a4a')); return h


def marathon(px=700):
    b = Board('marathon', 9.4, 2.6, px, '#ebe1c9', 4); S = .90
    g = lambda x, y, w, s, ends=(0, 0), c='#dcc79d': b.prop('ground', x, y, w=w, seed=s, colour=c, depth=.17, amp=.045, ends=ends)
    H, M = hoplite, persian
    # ---- far ground: gods and heroes, and the lines still even
    b.prop('tree', 2.36, 1.47, kind='olive', h=1.04, seed=3); g(-.05, 1.45, 2.9, 1, (0, .3)); g(2.7, 1.40, 4.2, 2, (.3, .5))
    b.man(.36, 1.46, S, **youth('staff', 1, cloak=OCHRE, chiton=WHITE, head=('petasos', dict(colour='#d9c49a')), gear=[('spear', dict(length=1.25, grip=.6, aim=(88, 6)))]))
    b.man(1.02, 1.48, S * 1.08, kind='woman', pose=pose('staff'), dress=[('chiton', RED, dict(hem=.035, pat='key', c1=OCHRE, c2=WHITE))], head=('attic', dict(plume=BLUE)), gear=[('aegis',), ('spear', dict(length=1.35, grip=.62, aim=(86, 6)))], feet='sandals', seed=2)
    b.man(1.74, 1.46, S * 1.05, **youth('point', 3, cloak=False, chiton=WHITE, kind='man', beard_=.026, gear=[('lionskin',)]))
    b.man(2.78, 1.02, S * 1.05, **youth('strike', 4, cloak=RED, hair_='short', band=OCHRE, gear=[('sword',)])); b.prop('rock', 2.36, 1.32, w=.92, h=.24, seed=6)
    b.crowd(1.42, S, [(3.56, .03, H('march', 11, dev='bull', field=WINE)), (3.86, .015, H('march', 13, dev='snake', field=WHITE)), (4.22, 0, H('strike', 12, dev='owl', field=BLACK)), (4.98, .02, M('fall-back', 12, 'bow'), 1), (5.42, 0, H('charge', 13, dev='star', field=RED)), (6.02, .02, M('bowman_l', 14)), (6.34, 0, M('flee', 15, None))])
    # ---- the ships on the right
    b.prop('sea', 6.86, 1.40, w=2.6, h=1.6, seed=1, fish=5, shore=(.75, 0)); b.prop('ship', 7.14, 1.20, L=4.3, seed=1, view='stern', band=RED); b.man(7.98, 1.62, S * .92, **M('bowman_l', 16)); b.man(8.50, 1.62, S * .92, **M('thrust_l', 17, 'spear', 'gerrhon')); b.man(9.10, 1.62, S * .92, **M('point', 18, None))
    # ---- middle ground
    g(-.05, .79, 5.7, 3, (0, .6))
    b.crowd(.80, S, [(.22, .03, plataian('march', 20, 'star', BLACK)), (.56, .02, plataian('march', 21, 'triskeles')), (.90, .01, plataian('march', 22, 'crescent', RED)), (1.24, 0, plataian('march', 25, 'whirl', OCHRE)),
        (1.90, 0, H('point', 23, weapon=None, shield=False, cloak=RED, helm='corinthian', up=True, beard=.026, hair_='short')), (2.62, .02, H('charge', 24, dev='lion', field=RED)), (3.10, 0, H('thrust', 35, dev='hound', field=OCHRE)), (3.40, .03, M('thrust_l', 25, 'spear', 'gerrhon')),
        (4.20, 0, H('slash', 26, weapon='sword', dev='gorgon', field=OCHRE, helm='attic', beard=.03, crest=RED, cloak=WINE)), (4.98, 0, M('sink', 27, 'sword'), 1), (5.36, .03, M('flee', 28, None)), (5.78, .01, M('run-arms', 29, None)), (6.16, .03, M('look-back', 36, None)), (6.50, 0, M('plead', 30, None))])
    b.draw(arrows([(4.10, 1.42, 200), (4.28, 1.36, 158), (4.02, 1.22, 215), (4.32, 1.18, 140), (4.14, 1.10, 190), (3.90, 1.52, 230)]))
    b.prop('ship', 7.30, .54, L=4.6, seed=2, view='stern', band=OCHRE, hull='#5a2a1e'); b.man(8.28, .99, S * .92, **M('strike_l', 31, 'spear', 'gerrhon')); b.man(8.84, .99, S * .92, **M('bowman_l', 32)); b.man(7.86, .98, S * .9, True, **M('offer', 33, None))
    b.man(7.42, .22, S * .95, **M('climb', 37, None)); b.man(6.98, .62, S * 1.02, **H('wrestle', 34, weapon=None, shield=False, helm='attic', beard=.024, cloak=None))
    # ---- near ground, marsh and beach
    g(-.05, .13, 5.0, 6, (0, .4)); b.prop('pool', 4.72, .42, w=2.5, h=.66, seed=9, fish=2)
    b.crowd(.10, S, [(.36, 0, H('strike', 41, dev='cock', field=RED)), (1.02, .03, M('lie-dead', 38, None)), (1.36, 0, M('bow-kneel_l', 42)), (2.06, 0, H('slash', 43, weapon='sword', dev='dolphin', field=BLACK)), (2.80, .02, M('lie-elbow', 44, None), 1),
        (3.62, 0, {**youth('plough', 45, cloak=False, chiton='#c9a46a', kind='man', beard_=.03, head=('cap', dict(colour='#8a5a38')), gear=[('ploughshare',)])}), (4.36, 0, M('plead', 46, None), 1), (4.72, .06, M('flee', 39, None))])
    b.prop('hound', 3.16, .11, L=.50, kind='run', seed=1)
    b.crowd(-.20, S, [(5.18, .10, M('flee', 47, None)), (5.56, .02, M('run-arms', 48, None)), (6.02, -.08, M('fall-back', 49, None), 1), (6.40, .06, M('look-back', 50, None)), (6.72, .0, M('sink', 40, None))])
    b.prop('pool', 4.90, .10, w=2.2, h=.24, seed=12, fish=0, fade=.9); b.prop('reeds', 4.74, -.03, w=1.1, h=.46, seed=1); b.prop('reeds', 5.88, -.04, w=1.35, h=.52, seed=2)
    b.prop('ship', 8.16, -.08, L=4.4, seed=3, view='stern', band=BLUE); g(6.9, .10, 1.9, 7, (.4, .5)); b.man(7.62, .10, S * 1.02, **H('thrust', 51, dev='bull', field=WINE)); b.man(8.30, .14, S * .96, True, **M('fall-back', 52, None)); b.man(8.98, .37, S * .92, **M('slash_l', 53, 'axe'))
    for s, x, y, k in (('ΜΑΡΑΘΟΝ', .10, 2.47, .05), ('ΑΘΕΝΑΙΑ', .82, 2.52, .05), ('ΗΕΡΑΚΛΕΣ', 1.74, 2.47, .05), ('ΘΕΣΕΥΣ', 2.84, 2.20, .05), ('ΚΑΛΛΙΜΑΧΟΣ', 4.32, 1.50, .046), ('ΕΧΕΤΛΟΣ', 3.70, 1.12, .046), ('ΚΥΝΕΓΕΙΡΟΣ', 6.66, 1.62, .044), ('ΠΛΑΤΑΙΕΣ', .16, 1.76, .044)): b.label(s, x, y, k)
    b.text('ΜΙΛΤΙΑΔΕΣ', 2.10, 1.35, .042, '#8a2f1e'); return b


def arrows(l):
    import numpy as np
    def f(s):
        for x, y, a in l: d = np.array([np.cos(np.radians(a)), np.sin(np.radians(a))]); p = np.array([x, y]); s.line([p, p + d * .17], .8, '#5a3a22', taper=(1, 1)); [s.line([p + d * .17 * u, p + d * .17 * (u - .10) + np.array([-d[1], d[0]]) * .014 * q], .6, '#efe3cb') for u in (1, .94, .88, .82) for q in (1, -1)]; s.line([p, p + np.array([.004, -.05])], 1.1, '#9c2a1c', .9, taper=(1, .3))
    return f


def amazons(px=700):
    b = Board('amazons', 7.4, 2.6, px, '#ebe1c9', 5); S = .92
    g = lambda x, y, w, s, c='#dcc79d': b.prop('ground', x, y, w=w, seed=s, colour=c, depth=.17, amp=.045)
    b.prop('rock', 2.62, 1.46, w=2.2, h=.48, seed=3); g(-.05, 1.44, 7.5, 1); b.prop('tree', .30, 1.44, kind='olive', h=1.08, seed=11); b.prop('tree', 6.98, 1.42, kind='laurel', h=1.0, seed=12)
    b.man(.92, 1.44, S, **hoplite('strike', 101, dev='triskeles', field=BLACK, armour=True)); b.man(1.62, 1.44, S, **amazon('thrust_l', 102, 'spear'))
    b.man(2.42, 1.44, S, **amazon('bowman', 103, 'bow', None)); b.man(3.40, 1.88, S * .74, **amazon('stand-front', 104, 'axe')); b.man(3.98, 1.86, S * .74, **amazon('point', 105, None, None, greek=True))
    b.man(4.98, 1.42, S, **hoplite('thrust', 106, dev='dolphin', field=RED)); b.man(5.72, 1.42, S, True, **amazon('fall-back', 107, None, None)); b.man(6.52, 1.42, S, **amazon('bowman_l', 108, 'bow', None))
    g(-.1, .80, 7.6, 3)
    b.rider(.98, .78, S, rider=amazon('ride-spear', 110, 'spear', None), ride='canter', coat='white'); b.man(2.10, .80, S, **hoplite('kneel', 111, dev='snake', field=WHITE))
    b.man(3.04, .80, S * 1.08, **youth('slash', 112, cloak=RED, kind='youth', chiton=WHITE, band=OCHRE, gear=[('sword',), ('shield', dict(face=(-8, 34), colour=OCHRE, device='bull', dev=BLACK, rim=BROWN))]))
    b.man(3.92, .80, S * 1.02, **amazon('strike_l', 113, 'spear', 'shield', greek=True)); b.man(4.70, .80, S, **hoplite('charge', 114, dev='star', field=BLACK))
    b.rider(6.10, .76, S, True, rider=amazon('ride-spear', 115, 'spear', None), ride='rear', coat='black')
    g(-.1, .13, 7.6, 4)
    b.man(.46, .11, S, **hoplite('march', 120, dev='cock', field=OCHRE)); b.man(1.26, .11, S, **hoplite('strike', 121, dev='triskeles', field=RED)); b.man(2.04, .11, S, **amazon('kneel', 122, 'axe'), flip=True); b.man(2.92, .10, S, **amazon('lie-elbow', 123, None, None))
    b.man(3.80, .11, S, **hoplite('thrust', 124, dev='gorgon', field=WINE)); b.man(4.56, .11, S, **amazon('slash_l', 125, 'axe', 'pelta')); b.horse(5.55, .08, S, pose='fall', coat='chestnut', right=False, seed=2); b.man(6.30, .11, S, **amazon('sink', 126, None, None)); b.man(6.92, .11, S, **hoplite('strike_l', 127, dev='lion', field=BLACK))
    b.draw(litter([(1.62, .10, 'pelta'), (3.35, .07, 'axe'), (5.0, .08, 'bow')]))
    for s, x, y, k in (('ΘΕΣΕΥΣ', 3.06, 1.96, .052), ('ΑΝΤΙΟΠΕ', 3.98, 1.80, .046), ('ΑΜΑΖΟΝΕΣ', 4.62, 2.44, .055), ('ΑΘΕΝΑΙΟΙ', .60, 2.46, .055), ('ΦΟΡΒΑΣ', 4.80, 1.80, .042)): b.label(s, x, y, k)
    return b


def litter(l):
    import numpy as np
    from flat import C
    def f(s):
        for x, y, k in l:
            if k == 'pelta': t = np.linspace(.35, np.pi * 2 - .35 + .0, 30) + np.pi / 2; o = np.vstack([np.c_[x + .13 * np.cos(t), y + .055 + .045 * np.sin(t)]]); s.shape(o, '#cf9a3f', .9)
            if k == 'axe': s.line([(x - .22, y), (x + .22, y + .02)], 1.9, '#33201a', taper=(1, 1)); s.line([(x - .22, y), (x + .22, y + .02)], 1.1, '#8a5a30', taper=(1, 1)); s.shape(C([(x + .18, y + .015), (x + .165, y + .06), (x + .245, y + .062), (x + .215, y + .018), (x + .18, y + .015)], 20), '#b9b3a2', .7)
            if k == 'bow': s.line(C([(x - .24, y), (x - .16, y + .035), (x, y + .005), (x + .16, y + .035), (x + .24, y)], 40), 1.9, '#4a2f1d', taper=(.5, .5))
            if k == 'helmet': s.shape(C([(x - .075, y), (x - .08, y + .07), (x - .02, y + .13), (x + .055, y + .11), (x + .08, y + .05), (x + .05, y + .02), (x + .02, y + .045), (x - .02, y + .01), (x - .075, y)], 50), '#cf9a3f', .9)
    return f


def troy(px=700):
    b = Board('troy', 7.4, 2.6, px, '#ebe1c9', 6); S = .92
    g = lambda x, y, w, s, c='#dcc79d': b.prop('ground', x, y, w=w, seed=s, colour=c, depth=.17, amp=.045)
    b.prop('wall', -.1, 1.47, w=2.3, h=.84, seed=2, gate=None); b.prop('wall', 5.3, 1.47, w=2.2, h=.74, seed=3, gate=(.75, 1.30, .56)); b.prop('front', 3.02, 1.46, w=1.32, h=1.12, seed=1); g(-.1, 1.42, 7.6, 1)
    sit = lambda x, y, s, spec, kind='stool', cl=RED, flip=False: (b.prop('seat', x, y, flip=flip, kind=kind, w=.30 * s, h=.415 * s, cloth=cl, seed=int(x * 10)), b.man(x + (.115 if not flip else -.115) * s, y, s, flip, **spec))
    rk = lambda x, y, w, h, s: b.prop('rock', x, y, w=w, h=h, seed=s)
    # far row: the kings and their men
    b.man(.42, 1.42, S, **hoplite('staff', 201, shield=False, helm='attic', gear=[], weapon=None)); b.man(1.10, 1.42, S, **elder('speak', 202, WHITE, beard=.045, gear=[])); b.man(1.76, 1.42, S, **youth('look-back', 203, cloak=OCHRE, chiton=WHITE, head=('petasos', dict(colour='#c9a46a')))); b.man(2.42, 1.42, S, **elder('staff', 204, RED, tint='#33201a', beard=.03, band=OCHRE))
    b.man(4.72, 1.42, S, **woman('grieve', 205)); b.man(5.32, 1.42, S, **woman('veil', 206), flip=True); b.man(5.98, 1.42, S, **woman('stand', 207, hair='loose')); b.man(6.62, 1.42, S, **woman('grieve', 208, hair='sakkos'), flip=True); b.man(7.14, 1.42, S, **hoplite('staff', 209, weapon=None, shield=False), flip=True)
    g(-.1, .78, 7.6, 2)
    sit(.42, .78, S * 1.02, elder('sit-staff', 210, WINE, tint='#33201a', beard=.034, band=OCHRE, gear=[('staff', dict(s='L', knob='sceptre', grip=.55, length=1.05, aim=(86, 4)))]), 'throne', RED); b.man(1.34, .78, S, **elder('speak', 211, WHITE, tint='#5a3a24', beard=.028, gear=[], head=('pilos', dict(colour=WHITE)))); b.man(2.06, .78, S, **hoplite('staff', 212, weapon=None, shield=False, cloak=RED, helm='corinthian', up=True, hair_='short', beard=.024))
    b.prop('altar', 2.86, .78, w=.42, h=.42, seed=2, fire=False); b.man(2.72, .78, S * 1.05, **hoplite('point', 213, weapon=None, shield=False, cloak=BLACK, helm='attic', beard=.03, crest=BLACK, dress=WHITE), flip=False)
    b.draw(image(3.92, .80)); b.man(4.30, .76, S, True, **woman('plead', 214, under=WHITE, over=OCHRE, hair='loose', band=None)); b.man(5.10, .78, S, **woman('stand', 215, under=OCHRE, over=WINE)); b.man(5.74, .78, S * 1.0, **woman('veil', 216, under=WHITE, over=RED, hair='bun')); b.man(6.36, .78, S, **woman('offer', 217, hair='sakkos'), flip=True); b.man(6.98, .78, S, **woman('grieve', 218, over=BLUE), flip=True)
    g(-.1, .12, 7.6, 3)
    rk(.10, .10, .62, .36, 4); b.man(.50, .12, S, **elder('sit', 220, CREAM, beard=.05)); b.man(1.18, .10, S, **hoplite('staff', 221, weapon='spear', shield=False, helm='attic')); b.man(1.86, .10, S, **youth('lean', 222, cloak=BLUE, long=True, gear=[('staff', dict(length=.8, grip=.95, aim=(82, 10)))])); b.man(2.58, .10, S, **hoplite('march_l', 223, dev='star', field=RED))
    b.draw(litter([(3.22, .10, 'helmet')])); b.draw(spoils(3.52, .10)); rk(4.36, .10, .60, .36, 7); b.man(4.70, .12, S, **woman('sit-grieve', 225, under=CREAM, over=WINE, hair='loose', band=None)); b.man(5.42, .10, S * .74, **{**youth('stand', 226, cloak=False, kind='boy', chiton=WHITE)}, flip=True)
    b.man(5.76, .10, S, **woman('stand', 227, under=ROSE, over=GREEN), flip=True); rk(6.16, .10, .62, .36, 8); b.man(6.52, .12, S, **woman('sit-back', 228, under=WHITE, over=OCHRE)); b.man(7.10, .10, S, **woman('veil', 229, under=OCHRE, over=RED), flip=True)
    for s, x, y, k in (('ΝΕΣΤΟΡ', .84, 2.44, .042), ('ΑΓΑΜΕΜΝΟΝ', .14, 1.76, .044), ('ΟΔΥΣΕΥΣ', 1.18, 1.80, .042), ('ΜΕΝΕΛΑΟΣ', 1.88, 1.80, .042), ('ΑΙΑΣ', 2.80, 1.84, .050), ('ΚΑΣΑΝΔΡΑ', 4.22, 1.42, .042), ('ΛΑΟΔΙΚΕ', 5.52, 1.80, .042), ('ΑΝΔΡΟΜΑΧΕ', 4.42, .92, .040), ('ΠΟΛΥΧΣΕΝΕ', 5.66, 2.42, .040), ('ΔΙΟΜΕΔΕΣ', .98, 1.10, .040), ('ΙΛΙΟΝ', 6.26, 2.36, .055)): b.label(s, x, y, k)
    return b


def image(x, y):
    """The old wooden Athena that Kassandra clung to."""
    from flat import C
    def f(s):
        s.shape([(x - .11, y), (x + .11, y), (x + .11, y + .10), (x - .11, y + .10)], '#efe6d2', .9); s.shape([(x - .065, y + .10), (x + .065, y + .10), (x + .055, y + .52), (x - .055, y + .52)], '#8a5a30', .9); [s.line([(x + u, y + .11), (x + u * .9, y + .40)], .5, '#5a3a22') for u in (-.04, -.02, 0, .02, .04)]; s.fill([(x - .062, y + .30), (x + .062, y + .30), (x + .061, y + .34), (x - .061, y + .34)], '#a63a26')
        s.shape(C([(x - .045, y + .60), (x, y + .66), (x + .045, y + .60), (x + .035, y + .52), (x - .035, y + .52), (x - .045, y + .60)], 30), '#a5703f', .9); s.shape(C([(x - .06, y + .60), (x - .04, y + .69), (x + .02, y + .71), (x + .06, y + .62), (x - .06, y + .60)], 24), '#cf9a3f', .9); s.line(C([(x + .06, y + .70), (x, y + .77), (x - .09, y + .70), (x - .10, y + .56)], 20), 3.2, '#a63a26')
        s.shape([(x - .055, y + .46), (x - .16, y + .56), (x - .15, y + .60), (x - .04, y + .50)], '#a5703f', .8); s.line([(x - .155, y + .10), (x - .155, y + .86)], 1.4, '#5a3a22', taper=(1, .5)); s.dot((x + .10, y + .42), .105, '#33201a'); s.dot((x + .10, y + .42), .098, '#cf9a3f'); s.dot((x + .10, y + .42), .060, '#a63a26')
    return f


def spoils(x, y):
    """Taken arms, thrown on a heap."""
    import numpy as np
    from flat import C
    def f(s):
        for i, (dx, dy, r, c, c2) in enumerate(((.0, .15, .16, '#a63a26', '#cf9a3f'), (.24, .13, .15, '#2b2320', '#cf9a3f'), (.13, .22, .13, '#3f6797', '#cf9a3f'))): t = np.linspace(0, 6.28, 50); s.shape(np.c_[x + dx + r * np.cos(t), y + dy + r * .86 * np.sin(t)], c2, 1); s.shape(np.c_[x + dx + r * .85 * np.cos(t), y + dy + r * .73 * np.sin(t)], c, .6)
        s.shape(C([(x + .34, y), (x + .33, y + .10), (x + .40, y + .17), (x + .50, y + .13), (x + .52, y + .06), (x + .47, y + .03), (x + .44, y + .07), (x + .40, y + .02), (x + .34, y)], 40), '#cf9a3f', .9); s.line([(x - .1, y + .02), (x + .48, y + .26)], 1.4, '#8a5a30', taper=(1, 1))
    return f


def oinoe(px=700):
    b = Board('oinoe', 6.4, 2.6, px, '#ebe1c9', 7); S = .92
    g = lambda x, y, w, s, c='#dcc79d': b.prop('ground', x, y, w=w, seed=s, colour=c, depth=.17, amp=.045)
    b.prop('rock', 2.05, 1.46, w=2.3, h=.36, seed=5); b.prop('wall', 2.58, 1.62, w=1.22, h=.62, seed=4, gate=(.42, .78, .42)); b.prop('tree', 2.28, 1.44, kind='cypress', h=1.0, seed=2); b.prop('tree', 4.12, 1.44, kind='olive', h=.95, seed=4); g(-.1, 1.42, 6.6, 1)
    lak = lambda n, s, **k: hoplite(n, s, dress=RED, c1=WINE, helm='pilos', **k)
    def spartan(n, s, dev, field=RED, **k): h = hoplite(n, s, dev=dev, field=field, dress=RED, c1=WINE, **k); h['head'] = ('pilos', dict(colour=OCHRE)); h['beard_'] = .03; h['armour'] = None if s % 2 else dict(colour=OCHRE, c1=WINE, c2=BLACK); return {k_: v for k_, v in h.items() if v is not None}
    b.man(.36, 1.42, S, **hoplite('march', 301, dev='star', field=RED)); b.man(.94, 1.42, S, **hoplite('march', 302, dev='snake', field=BLACK)); b.man(1.58, 1.42, S, **hoplite('staff', 303, weapon='spear', shield=False, helm='corinthian', up=True, cloak=BLUE, hair_='short', beard=.024))
    b.man(4.80, 1.42, S, **spartan('march_l', 304, 'whirl', WHITE)); b.man(5.40, 1.42, S, **spartan('march_l', 305, 'gorgon', BLACK)); b.man(6.02, 1.42, S, **spartan('march_l', 306, 'bull', RED))
    g(-.1, .78, 6.6, 2)
    b.man(.40, .78, S, **hoplite('march', 310, dev='triskeles', field=WINE)); b.man(1.02, .78, S, **hoplite('march', 311, dev='owl', field=WHITE)); b.man(1.70, .78, S, **hoplite('march', 312, dev='lion', field=RED)); b.man(2.46, .78, S * 1.02, **hoplite('point', 313, weapon=None, shield=False, cloak=RED, helm='attic', beard=.03), flip=True)
    b.man(3.30, .78, S, **youth('stand', 314, cloak=OCHRE, chiton=WHITE, head=('petasos', dict(colour='#c9a46a')), gear=[('staff', dict(knob='kerykeion', length=.62, grip=.4, aim=(70, 20)))])); b.man(4.06, .78, S * 1.02, **spartan('point', 315, 'star', weapon=None, shield=False, cloak=WINE)); b.man(4.78, .78, S, **spartan('march_l', 316, 'snake', OCHRE)); b.man(5.42, .78, S, **spartan('march_l', 317, 'cock', RED)); b.man(6.04, .78, S, **spartan('march_l', 318, 'dolphin', BLACK))
    g(-.1, .13, 6.6, 3)
    b.man(.48, .11, S, **hoplite('kneel', 320, dev='gorgon', field=OCHRE)); b.man(1.28, .11, S, **hoplite('march', 321, dev='bull', field=BLACK)); b.man(2.00, .11, S, **hoplite('thrust', 322, dev='cock', field=BLUE)); b.man(2.74, .11, S * .78, **youth('stand', 323, cloak=False, kind='boy', chiton=CREAM), flip=True); b.prop('altar', 2.98, .11, w=.36, h=.36, seed=3); b.man(3.78, .11, S, **elder('pour', 324, WHITE, band=dict(c=GREEN, leaves=1), gear=[('held', dict(kind='phiale', s='L', dy=.01))]), flip=True)
    b.man(4.50, .11, S, **spartan('thrust_l', 325, 'hound', RED)); b.man(5.28, .11, S, **spartan('march_l', 326, 'crescent', BLACK)); b.man(5.96, .11, S, **spartan('kneel', 327, 'star', WHITE), flip=True)
    for s, x, y, k in (('ΟΙΝΟΕ', 2.98, 2.42, .055), ('ΑΘΕΝΑΙΟΙ', .92, 2.44, .055), ('ΛΑΚΕΔΑΙΜΟΝΙΟΙ', 4.72, 2.47, .046)): b.label(s, x, y, k)
    return b


ALL = dict(oinoe=oinoe, amazons=amazons, troy=troy, marathon=marathon)
