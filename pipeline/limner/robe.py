"""The great robe of the Panathenaia, spread like a sail: the battle of gods and giants in four bands.

    python3.11 pipeline/limner/robe.py [--view PNG] [--band N]

The subject is attested (schol. Euripides, Hecuba 466-474; Plato, Euthyphro 6b-c; Republic 378c), so is a robe
in saffron and shellfish purple. How it was divided, who fights whom beyond Athena and Enkelados and Zeus, and
the ornament are OUR CONJECTURE, composed after Attic vases of about 440 to 400: pairs that lean into each other,
giants in hides who hurl rocks, transparent robes. Names in the Attic alphabet still official in 406."""
import sys
from pathlib import Path
import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brush import *

ROOT = Path(__file__).resolve().parents[2]
W, H = 3328, 3994; X0, X1 = 248, 3080; PX = 350
rng = np.random.default_rng(415)

# Attic letters on a grid 1 high, y down. Lambda stands on its foot like L, gamma is a roof, eta is the breath h.
A = {'Β': [[(-.22, .5), (-.22, -.5), (.12, -.46), (.18, -.26), (.08, -.04), (-.22, .0)], [(.08, -.04), (.26, .22), (.12, .46), (-.22, .48)]], 'Α': [[(-.32, .5), (0, -.5), (.32, .5)], [(-.2, .16), (.22, .12)]], 'Γ': [[(-.28, .5), (0, -.5), (.28, .5)]], 'Δ': [[(-.34, .48), (0, -.5), (.34, .48), (-.34, .48)]],
     'Ε': [[(.26, -.5), (-.22, -.48), (-.22, .5), (.27, .47)], [(-.22, 0), (.2, -.02)]], 'Ζ': [[(-.26, -.48), (.26, -.48), (-.26, .48), (.28, .48)]], 'Η': [[(-.26, -.5), (-.26, .5)], [(.26, -.5), (.26, .5)], [(-.26, 0), (.26, 0)]],
     'Θ': 'o.', 'Ι': [[(0, -.5), (0, .5)]], 'Κ': [[(-.22, -.5), (-.22, .5)], [(.26, -.48), (-.22, .02), (.28, .5)]], 'Λ': [[(-.2, -.5), (-.2, .48), (.24, .30)]], 'Μ': [[(-.38, .5), (-.28, -.5), (0, .16), (.28, -.5), (.38, .5)]],
     'Ν': [[(-.28, .5), (-.28, -.46), (.26, .34), (.26, -.5)]], 'Ο': 'o', 'Π': [[(-.26, .5), (-.26, -.48), (.24, -.48), (.24, .10)]], 'Ρ': [[(-.2, .5), (-.2, -.48), (.12, -.46), (.24, -.24), (.12, -.02), (-.2, 0)]],
     'Σ': [[(.26, -.5), (-.24, -.28), (.12, 0), (-.24, .26), (.27, .5)]], 'Τ': [[(-.32, -.48), (.32, -.48)], [(0, -.48), (0, .5)]], 'Υ': [[(-.28, -.5), (0, .04), (.28, -.5)], [(0, .04), (0, .5)]],
     'Φ': [[(0, -.56), (0, .56)]], 'Χ': [[(-.28, -.48), (.28, .48)], [(.28, -.48), (-.28, .48)]]}


def name(s, text, x, y, h=50, kind='pale', step=.92):
    """Written with the shuttle: uneven, stepped, no two alike."""
    was = s.line.copy(); wide = [(.36 if c == 'Ι' else .98 if c == 'Μ' else .84) * h * step for c in text]; x -= sum(wide) / 2
    for c, w in zip(text, wide):
        g = h * rng.uniform(.90, 1.06) * (.82 if c in 'ΟΘ' else 1); R = rot(rng.normal() * .045); o = np.array([x + w / 2, y + rng.normal() * h * .03]); shape = A[c]
        if isinstance(shape, str) or c == 'Φ':
            t = np.linspace(0, tau, 40); s.stroke(np.stack([np.cos(t) * .36, np.sin(t) * (.42 if c != 'Φ' else .27)], 1) * g @ R.T + o, h * .13, kind)
            if c == 'Θ':
                s.stroke(np.array([[-.05, 0], [.05, 0]]) * g + o, h * .13, kind)
        for p in shape if not isinstance(shape, str) else []:
            for a, b in zip(p[:-1], p[1:]):
                a, b = np.array(a), np.array(b); u = (b - a) / np.hypot(*(b - a)) * .045; s.stroke(np.linspace(a - u, b + u, 12) * g @ R.T + o, h * .13 * rng.uniform(.9, 1.15), kind)
        x += w
    m = s.line != was; s.line[:] = was; r = 3; yy = np.arange(s.h) // r * r + r // 2; xx = np.arange(s.w) // 4 * 4 + 2
    m = m[np.minimum(yy, s.h - 1)][:, np.minimum(xx, s.w - 1)]; s.line[m] = LN.index(kind)


LABELS = []                                  # written last, over everything


def label(s, f, text, dx=0, dy=0):
    """Beside or above the head it belongs to, never over the edge of the band."""
    q = f.at('Head'); w = len(text) * 21 + 10; LABELS.append((text, np.clip(q[0] + dx, X0 + w + 14, X1 - w - 14), q[1] - 128 + dy))


def star(s, x, y, r, dye='gold'):
    for i in range(8):
        a = i * tau / 8 + .1; q = rot(a) @ np.array([[1, .30, 0, .30], [0, .16, 0, -.16]]) * r * (1 if i % 2 == 0 else .72); s.fill(q.T + [x, y], dye, .8, 0, 0)


def ground(s, x0, x1, y, seed, dye='olive'):
    """Uneven earth with a few plants, as the painters after Polygnotos put it."""
    g = np.random.default_rng(seed); x = np.linspace(x0, x1, 120); h = 16 + 9 * np.sin(x * .006 + seed) + 5 * np.sin(x * .021 + seed * 2)
    s.fill(np.concatenate([np.stack([x, y - h], 1), [(x1, y + 4), (x0, y + 4)]]), dye, .42, 0, 2.4)
    for i in range(int((x1 - x0) / 95)):
        a = g.uniform(x0 + 20, x1 - 20); b = y - 16
        for k in range(g.integers(3, 6)):
            u = g.uniform(-.7, .7); l = g.uniform(20, 46); s.stroke(np.stack([a + u * l * np.linspace(0, 1, 9) ** 1.4, b - l * np.linspace(0, 1, 9)], 1), 3.4, 'pale' if g.random() < .25 else 'gold', .7)


def aegis(s, f):
    """Athena's scaly collar with snakes along its edge."""
    n = f.at('Neck'); c = n + [2 * f.face, 34]; t = np.linspace(-.35, np.pi + .35, 46); r = np.stack([np.cos(t) * 78, np.sin(t) * 78 + 4], 1)
    for i, a in enumerate(np.linspace(-.2, np.pi + .2, 13)):
        d = np.array([np.cos(a), np.sin(a)]); q = np.linspace(0, 1, 16); p = c + d * (74 + 34 * q)[:, None] + np.stack([-d[1] * np.sin(q * 8 + i) * 7, d[0] * np.sin(q * 8 + i) * 7], 1); s.stroke(p, 6.5, 'seam', .5); s.stroke(p, 3.5, 'gold', .5)
    s.fill(np.concatenate([c + r, [n + [-34, 0], n + [34, 0]]]), 'olive', .55, 20, 2.4)
    for j in range(4):
        for i in range(12):
            a = np.pi * (i + .5 * (j % 2)) / 11; q = c + np.array([np.cos(a), np.sin(a)]) * (28 + 13 * j); u = np.linspace(a - 1.3, a + 1.3, 9); s.stroke(q + np.stack([np.cos(u), np.sin(u)], 1) * 6.5, 2, 'gold', 0)
    device_gorgon(s, lambda p: np.asarray(p, float) * [22, -22] + c + [0, 30], 22)


def bow(s, f, dye='walnut'):
    h = f.grip('L'); g = f.grip('R'); t = np.linspace(-1, 1, 50); r = 118; d = 1 if h[0] > g[0] else -1
    p = np.stack([h[0] - d * (56 * np.abs(t) ** 1.3 - 24 * np.exp(-((np.abs(t) - 1) / .10) ** 2) - 6 * np.exp(-(t / .12) ** 2)), h[1] + r * t], 1)
    s.stroke(np.array([p[1], g]), 2, 'pale', 0); s.stroke(np.array([g, p[-2]]), 2, 'pale', 0); s.stroke(p, 10, 'seam', .5); s.stroke(p, 6, 'gold', .5)
    s.stroke(np.array([g, h + [d * 40, 0]]), 3.6, 'pale', 0); s.fill(np.array([h + [d * 66, 0], h + [d * 40, -8], h + [d * 46, 0], h + [d * 40, 8]]), 'grey', .9, 0, 1.2)


def bolt(s, c, ang, l=86):
    """The thunderbolt: two flowers of flame set back to back."""
    d = np.array([np.cos(ang), -np.sin(ang)]); n = np.array([-d[1], d[0]]); c = np.asarray(c)
    for e in (-1, 1):
        for u in (-.62, -.32, 0, .32, .62):
            p = curve([c + d * e * 10, c + d * e * l * .5 + n * u * l * .62, c + d * e * l * (1.12 - abs(u) * .4) + n * u * l * .42], False, 20); s.stroke(p, 12 - 5 * abs(u), 'seam', .5); s.stroke(p, 8 - 4 * abs(u), 'gold' if abs(u) > .1 else 'madder', .5)
    s.fill(oval(c, 13), 'gold', .7, 6, 1.8)


def eagle(s, q):
    """It stands on the god's hand, wings lifted, looking ahead."""
    q = np.asarray(q, float); f = lambda p: q + np.asarray(p, float) * [1, -1]
    for o, tone, n in ((np.array([-6, 52]), .40, 7), (np.array([10, 54]), .62, 7)):
        for i in range(n):
            a = np.radians(158 - i * 12 if tone < .5 else 128 - i * 11); l = 122 - i * 9; d = np.array([np.cos(a), np.sin(a)]); m = np.array([-d[1], d[0]])
            s.fill(f(curve([o, o + d * l * .55 + m * 9, o + d * l, o + d * l * .6 - m * 9])), 'walnut', tone + .10 * (i % 2), 5, 1.8)
    for i in (-1, 0, 1):
        s.fill(f(curve([(-18, 24), (-52 - 4 * i, 2 + i * 9), (-70, -4 + i * 13), (-44, -4 + i * 8)])), 'walnut', .5, 4, 1.6)
    s.fill(f(curve([(-26, 22), (-8, 58), (16, 74), (30, 60), (26, 34), (6, 12)])), 'walnut', .62, 14, 2.0)
    for u, v in ((-6, 34), (6, 46), (4, 28), (16, 40), (18, 54), (-2, 50)):
        s.stroke(f(np.array([(u, v), (u - 6, v - 5)])), 3, 'gold', .4)
    s.fill(f(curve([(14, 66), (20, 88), (38, 90), (44, 76), (34, 62)])), 'walnut', .75, 6, 1.8); s.fill(f(curve([(42, 86), (60, 78), (56, 68), (42, 74)])), 'gold', .8, 3, 1.6); s.fill(f(oval((35, 81), 3.4)), 'gold', .9, 0, 0)
    for x in (2, 14):
        s.stroke(f(np.array([(x, 16), (x + 3, 2)])), 5, 'gold', 0)


def wings(s, c, face, r=1.):
    for i in range(9):
        a = 2.35 + i * .115; l = r * (190 - i * 11); d = np.array([np.cos(a) * face, -np.sin(a)]); n = np.array([-d[1], d[0]]); o = np.asarray(c) + [0, i * 4]
        s.fill(curve([o, o + d * l * .6 + n * 13, o + d * l, o + d * l * .6 - n * 13]), 'white' if i % 2 else 'gold', .62, 8, 1.8)


FAIR, TAN, RUDDY = 'fair', 'tan', 'ruddy'


def goddess(s, x, y, pose, yaw, dress, head, **o):
    f = Figure(pose, yaw, PX, FAIR, dress, trim=[(0, .028, 'gold'), (.045, .062, 'madder' if dress != 'madder' else 'white')], under=o.pop('under', dress), **o).place(x, y); h = Head(s, f, skin=FAIR); return f, h


def man(s, x, y, pose, yaw, dress, skin=TAN, **o):
    f = Figure(pose, yaw, PX, skin, dress, trim=o.pop('trim', [(0, .024, 'gold'), (.040, .055, 'madder' if dress != 'madder' else 'white')]), **o).place(x, y); return f, Head(s, f, skin=skin)


def far_shield(s, f, dye='madder', r=112, sq=.62):
    shield(s, f.grip('L') * .45 + f.at('L Forearm') * .55, r, sq, .1 * f.face, dye, inside=True, grip=1)


def near_shield(s, f, dye, dev, r=112, sq=.80, turn=0., off=(0, 0)):
    shield(s, f.grip('L') * .45 + f.at('L Forearm') * .55 + off, r, sq, turn, dye, device=dev)


def giant(s, x, y, pose, yaw, dress='white', hide='walnut', hair='hair', seed=1, spots='hair', helm=None, sh=None, arm=None, skin=RUDDY, way=None, text=None, at=(0, 0)):
    """Bearded, long-haired, a hide at his throat; some of them armed like hoplites."""
    f, h = man(s, x, y, pose, yaw, dress, skin, bib='grey' if helm else None)
    if hide:
        cape(s, f.at('Neck') + [0, 26], way if way is not None else (np.radians(20) if f.face < 0 else np.radians(160)), 230, 62, hide, spots, seed)
    if arm == 'rock':
        rock(s, (f.grip('L') + f.grip('R')) / 2 + [0, -8], 50, seed)
    f.draw(s, h); h.face(look=-.01, open_=.05, old=True)
    if helm:
        h.beard(hair, .9, seed); h.corinthian('gold', helm)
    else:
        h.hair_long(hair, seed); h.beard(hair, 1.15, seed + 3)
    if sh:
        near_shield(s, f, *sh)
    if text:
        label(s, f, text, *at)
    return f


def band1(s, y):
    ground(s, X0, X1, y, 1)
    # Zeus with the bolt; Nike would be at his side on the vases.
    f, h = man(s, X0 + 390, y - 14, 'thunder', 80, 'white'); cape(s, f.at('Neck') + [0, 24], np.radians(168), 270, 76, 'madder', None, 3)
    q = f.grip('R'); f.draw(s, h); bolt(s, q + [6, -6], np.radians(24)); h.face(); h.hair_long(seed=2); h.beard(long=1.1); h.wreath()
    label(s, f, 'ΖΕΥΣ', 120, -20); eagle(s, f.grip('L') + [16, -8])
    giant(s, X0 + 880, y - 10, 'sinking', -70, 'olive', 'walnut', seed=4, text='ΠΟΡΦΥΡΙΟΝ', at=(-70, -96))
    # Athena over Enkelados.
    f2 = giant(s, X0 + 1760, y - 8, 'fallen', -62, 'purple', None, seed=7, helm='white', sh=('white', lambda *a: device_snake(*a, dye='madder'), 104, .84, -.25, (10, 30)), text='ΕΝΚΕΛΑΔΟΣ', at=(-110, -84))
    f, h = goddess(s, X0 + 1300, y - 12, 'goddess', 70, 'saffron', None, pattern=('madder', .085)); far_shield(s, f, 'madder', 122)
    q = f.grip('R'); spear(s, q, np.radians(-15), 560, 250, 6); f.draw(s, h); aegis(s, f); h.face(); h.attic('gold', 'madder', tail=1.15, stand=.20); h.earring(); label(s, f, 'ΑΘΕΝΑΙΑ', 70, -36)
    # Herakles, whom the gods needed, bends his bow at the giant with the rock.
    f, h = man(s, X0 + 2160, y - 14, 'archer', 82, 'madder', TAN); cape(s, f.at('Neck') + [0, 24], np.radians(195), 190, 60, 'saffron', None, 5); f.draw(s, h); bow(s, f)
    h.face(); h.beard(long=.7); h.curls([(.34, .40), (.30, .58), (.06, .72), (-.24, .64), (-.40, .40), (-.42, .10), (-.30, -.22), (-.16, -.12), (-.10, .14), (.04, .28), (.20, .34)], 'gold', 34, .060, 8, .55); h.fill([(.30, .46), (.42, .50), (.40, .60), (.26, .64)], 'saffron', .6, .04, .014); label(s, f, 'ΗΕΡΑΚΛΕΣ', -100, -12)
    giant(s, X0 + 2620, y - 10, 'rock', -75, 'white', 'saffron', seed=11, arm='rock', text='ΑΛΚΥΟΝΕΥΣ', at=(-246, -26))


def band2(s, y):
    ground(s, X0, X1, y, 2, 'walnut')
    f, h = man(s, X0 + 400, y - 14, 'lunge', 74, 'woad'); cape(s, f.at('L Forearm') + [-40, 10], np.radians(205), 180, 60, 'white', None, 9); f.draw(s, h)
    q = f.grip('R'); a = np.radians(-14); spear(s, q, a, 520, 170, 6, butt=False); d = np.array([np.cos(a), -np.sin(a)]); n = np.array([-d[1], d[0]]); t = q + d * 500
    for e in (-1, 1):
        s.stroke(curve([t, t + n * e * 30 + d * 10, t + n * e * 32 + d * 62], False, 16), 7, 'seam', .3); s.stroke(curve([t, t + n * e * 30 + d * 10, t + n * e * 32 + d * 62], False, 16), 4, 'pale', .3)
    h.face(); h.hair_short(seed=4); h.beard(long=1.05); h.band('gold'); label(s, f, 'ΠΟΣΕΙΔΟΝ', 90, -20)
    giant(s, X0 + 840, y - 8, 'fallen', -66, 'saffron', 'olive', hair='walnut', seed=13, text='ΠΟΛΥΒΟΤΕΣ', at=(66, 34))
    f = giant(s, X0 + 1700, y - 12, 'flight', 86, 'white', 'walnut', seed=15, way=np.radians(8))
    f, h = goddess(s, X0 + 1260, y - 12, 'goddess', 74, 'white', None, pattern=('madder', .10)); f.draw(s, h); q = f.grip('R'); spear(s, q, np.radians(-17), 420, 230, 5.5); h.face(); h.bun(); h.polos(); label(s, f, 'ΗΕΡΑ', 20, -40)
    giant(s, X0 + 2610, y - 10, 'sinking', -72, 'purple', None, seed=18, helm='madder', sh=('madder', device_star, 112, .80, .15, (14, 34)), text='ΜΙΜΑΣ', at=(60, -40))
    f, h = man(s, X0 + 2170, y - 14, 'lunge', 70, 'madder', TAN, bib='white'); far_shield(s, f, 'gold', 120, .60); q = f.grip('R'); f.draw(s, h); spear(s, q, np.radians(-20), 480, 210, 6); h.face(); h.beard(long=.55); h.corinthian('gold', 'white', tail=1.0); label(s, f, 'ΑΡΕΣ', 60, -40)


def band3(s, y):
    ground(s, X0, X1, y, 3)
    f, h = man(s, X0 + 330, y - 14, 'archer', 80, 'white'); cape(s, f.at('Neck') + [0, 24], np.radians(190), 200, 58, 'purple', None, 4); f.draw(s, h); bow(s, f); h.face(); h.hair_long(seed=9); h.wreath(); label(s, f, 'ΑΠΟΛΛΟΝ', 100, -20)
    giant(s, X0 + 1210, y - 8, 'fallen', -58, 'madder', 'saffron', seed=22, text='ΕΦΙΑΛΤΕΣ', at=(50, -10))
    f, h = goddess(s, X0 + 760, y - 12, 'torches', 76, 'woad', None, pattern=('white', .09)); q = f.grip('L'); torch(s, q, np.radians(-8), 120); f.draw(s, h); q = f.grip('R'); torch(s, q, np.radians(12), 150); h.face(); h.sakkos(); label(s, f, 'ΑΡΤΕΜΙΣ', 50, -10)
    giant(s, X0 + 1640, y - 10, 'rock', -78, 'olive', 'walnut', hair='walnut', seed=24, arm='rock', text='ΓΑΙΟΝ', at=(-196, -10))
    giant(s, X0 + 2600, y - 10, 'sinking', -68, 'white', 'saffron', seed=26, text='ΕΥΡΥΤΟΣ', at=(40, -30))
    f, h = man(s, X0 + 2140, y - 14, 'thunder', 78, 'saffron', TAN); cape(s, f.at('L Forearm') + [-60, 8], np.radians(230), 210, 70, 'saffron', 'hair', 6)
    f.draw(s, h); q = f.grip('R'); a = np.radians(-11); d = np.array([np.cos(a), -np.sin(a)]); s.fill(np.array([q - d * 190 + [3, 5], q + d * 330 + [3, 5], q + d * 330 - [3, 5], q - d * 190 - [3, 5]]), 'walnut', .8, 0, 1.2)
    s.fill(oval(q - d * 221, 25, .62, 11 * np.pi / 180), 'olive', .38, 0, 0)
    for i in range(16):                      # thyrsos: a staff with a head of ivy
        t = i / 15; g = q - d * (190 + 62 * t) + np.array([-d[1], d[0]]) * (18 * np.sin(np.pi * t ** .8)) * (1 if i % 2 else -1); s.fill(oval(g, 11, .8, i), 'olive', .5 + .2 * (i % 3 == 0), 5, 1.4)
    h.face(); h.hair_long(seed=12); h.beard(long=1.1); h.wreath(n=11); label(s, f, 'ΔΙΟΝΥΣΟΣ', 130, -26)


def band4(s, y):
    ground(s, X0, X1, y, 4, 'walnut')
    f, h = man(s, X0 + 370, y - 14, 'lunge', 76, 'saffron', TAN); f.draw(s, h); q = f.grip('R'); a = np.radians(-10); d = np.array([np.cos(a), -np.sin(a)]); n = np.array([-d[1], d[0]])
    for e in (-1, 1):                        # tongs with a lump from the forge
        s.stroke(curve([q - d * 40 + n * e * 9, q + d * 60 + n * e * 4, q + d * 130 + n * e * 16, q + d * 170 + n * e * 7], False, 20), 7, 'seam', 0); s.stroke(curve([q - d * 40 + n * e * 9, q + d * 60 + n * e * 4, q + d * 130 + n * e * 16, q + d * 170 + n * e * 7], False, 20), 3.6, 'soft', 0)
    s.fill(curve([q + d * 158 + n * 24, q + d * 210 + n * 16, q + d * 214 - n * 18, q + d * 160 - n * 24]), 'red', .85, 14, 2.2); s.stroke(np.stack([q + d * 175, q + d * 200]), 10, 'gold', .5)
    h.face(); h.beard(long=1.); h.pilos('white'); label(s, f, 'ΗΕΦΑΙΣΤΟΣ', 60, -52)
    giant(s, X0 + 800, y - 12, 'flight', 84, 'woad', 'walnut', hair='walnut', seed=31, way=np.radians(15), text='ΚΛΥΤΙΟΣ', at=(50, -10))
    giant(s, X0 + 1740, y - 10, 'sinking', -70, 'madder', None, seed=33, helm='white', sh=('white', lambda *a: device_bull(*a, dye='walnut'), 112, .82, .1, (14, 34)), text='ΗΙΠΠΟΛΥΤΟΣ', at=(-86, -50))
    f, h = man(s, X0 + 1270, y - 14, 'lunge', 72, 'white', TAN, boots='walnut'); cape(s, f.at('Neck') + [0, 24], np.radians(172), 240, 66, 'woad', None, 8); f.draw(s, h); q = f.grip('R'); sword(s, q, np.radians(-24), 190, 10); h.face(); h.hair_short(seed=6); h.petasos(); label(s, f, 'ΗΕΡΜΕΣ', 40, -36)
    q = f.grip('L'); s.stroke(np.array([q - [50, 6], q + [112, 14]]), 6, 'gold', 0); t = np.linspace(0, tau, 40); c = q + [140, 16]; s.stroke(np.stack([c[0] + 26 * np.cos(t), c[1] + 17 * np.sin(t)], 1), 5, 'gold', 0); s.stroke(np.stack([c[0] + 48 + 20 * np.cos(t[4:36] + np.pi), c[1] + 14 * np.sin(t[4:36] + np.pi)], 1), 5, 'gold', 0)
    giant(s, X0 + 2600, y - 8, 'fallen', -64, 'white', 'olive', hair='grey', seed=36, text='ΑΓΡΙΟΣ', at=(30, -10))
    f, h = goddess(s, X0 + 2120, y - 12, 'torches', 74, 'purple', None, pattern=('gold', .09), under='white'); q = f.grip('L'); torch(s, q, np.radians(-6), 125); f.draw(s, h); q = f.grip('R'); torch(s, q, np.radians(16), 150); h.face(); h.bun('gold'); label(s, f, 'ΔΕΜΕΤΕΡ', 90, -20)


# ---- ornament, straight on the sheet ----
def meander(s, x0, y0, x1, y1, dye, down=False):
    w = (x1 - x0) if down else (y1 - y0); L = (y1 - y0) if down else (x1 - x0); n = max(1, round(L / (w * 1.12))); u = L / n; b = w / 9
    path = [(0, 8), (0, 1), (7, 1), (7, 6), (3.4, 6), (3.4, 3.6)]
    for i in range(n):
        for (a0, b0), (a1, b1) in zip(path[:-1], path[1:]):
            a = sorted((a0, a1)); c = sorted((b0, b1)); r = [i * u + a[0] * u / 9.2, c[0] * b + .0, i * u + (a[1] + 1.2) * u / 9.2, (c[1] + 1.2) * b]
            q = (x0 + r[1], y0 + r[0], x0 + r[3], y0 + r[2]) if down else (x0 + r[0], y0 + r[1], x0 + r[2], y0 + r[3]); box(s, *q, dye)
        q = (i * u, 8 * b - .2 * b, (i + 1) * u + .2 * b, 9 * b); box(s, *((x0 + q[1], y0 + q[0], x0 + q[3], y0 + q[2]) if down else (x0 + q[0], y0 + q[1], x0 + q[2], y0 + q[3])), dye)


def box(s, x0, y0, x1, y1, dye, tone=.62):
    a = np.s_[max(0, int(round(y0))):int(round(y1)), max(0, int(round(x0))):int(round(x1))]; s.dye[a] = NAMES.index(dye); s.tone[a] = tone; s.line[a] = -1


def palmettes(s, x0, x1, y0, y1, dyes=('white', 'gold')):
    h = y1 - y0; n = max(1, round((x1 - x0) / (h * 1.15))); L = (x1 - x0) / n
    for i in range(n):
        for k in range(2):
            c = np.array([x0 + (i + .25 + .5 * k) * L, y1 - h * .12])
            if k == 0:
                for j in range(7):
                    a = np.radians(90 + (j - 3) * 25); l = h * (.80 - .055 * abs(j - 3) ** 1.4); d = np.array([np.cos(a), -np.sin(a)]); m = np.array([-d[1], d[0]]); s.fill(curve([c + d * h * .16, c + d * l * .7 + m * h * .052, c + d * l + m * h * .02 * np.sign(j - 3), c + d * l * .72 - m * h * .052]), dyes[0], .7, 6, 1.4)
                s.fill(oval(c - [0, h * .05], h * .11), 'madder', .6, 4, 1.4)
            else:
                for e in (-1, 1):
                    s.fill(curve([c + [0, 0], c + [e * h * .16, -h * .26], c + [e * h * .34, -h * .74], c + [e * h * .06, -h * .40]]), dyes[0], .66, 6, 1.4)
                s.fill(curve([c, c + [h * .07, -h * .34], c + [0, -h * .72], c + [-h * .07, -h * .34]]), dyes[1], .7, 5, 1.4)
        t = np.linspace(0, np.pi, 24); a = x0 + (i + .25) * L
        for q in (0, L / 2):
            s.stroke(np.stack([a + q + L / 4 - np.cos(t) * L / 4, y1 - h * .07 + np.sin(t) * h * .05], 1), 3, 'gold', 0)


def eggs(s, x0, x1, y0, y1, a='woad', b='madder', shell='white'):
    h = y1 - y0; n = round((x1 - x0) / (h * .74)); L = (x1 - x0) / n
    for i in range(n):
        c = x0 + (i + .5) * L; t = np.linspace(0, np.pi, 18); u = lambda k: np.concatenate([[(c + L * .43 * k, y0)], np.stack([c + np.cos(t) * L * .43 * k, y0 + h * (.45 + .47 * k * np.sin(t))], 1), [(c - L * .43 * k, y0)]])
        s.fill(u(1), shell, .72, 0, 1.4); s.fill(u(.66), a if i % 2 else b, .55, 8, 0)


def robe():
    s = Sheet(W, H, 'purple'); s.tone[:] = .52
    box(s, 0, 0, W, H, 'purple', .40)
    # Four bands of battle, saffron rules between them.
    top, tall, gap = 262, 726, 92; seen = [int(a) for a in sys.argv[sys.argv.index('--band') + 1].split(',')] if '--band' in sys.argv else range(4)
    for i, band in enumerate((band1, band2, band3, band4)):
        y = top + i * (tall + gap); box(s, X0, y, X1, y + tall, ('night', 'plum')[i % 2], .37); g = np.random.default_rng(70 + i)
        if i in seen:
            band(s, y + tall)
            while LABELS:
                t, a, b = LABELS.pop(); name(s, t, a, max(b, y + 44))
        free = (s.dye == NAMES.index(('night', 'plum')[i % 2])) & (s.line < 0); n = 0
        for k in range(900):
            a, b, r = g.uniform(X0 + 26, X1 - 26), y + 26 + (tall - 150) * g.random() ** 1.3, g.uniform(8, 15); q = int(r + 15)
            if n < 44 and free[int(b) - q:int(b) + q, int(a) - q:int(a) + q].all():
                star(s, a, b, r, 'gold' if n % 3 else 'white'); free[int(b) - 70:int(b) + 70, int(a) - 70:int(a) + 70] = False; n += 1
    box(s, 0, 0, X0, H, 'purple', .40); box(s, X1, 0, W, H, 'purple', .40); box(s, 0, 0, W, top, 'purple', .40)
    for i in range(4):
        y = top + i * (tall + gap) + tall; box(s, X0, y, X1, y + gap, 'purple', .4); box(s, X0, y, X1, y + 9, 'gold'); box(s, X0, y + 9, X1, y + 14, 'white', .62); eggs(s, X0 + 4, X1 - 4, y + 19, y + gap - 16); box(s, X0, y + gap - 11, X1, y + gap, 'gold')
    # Sides: the key between saffron rules. Above: palmettes. Below: key, madder, stars, a selvedge of undyed wool.
    foot = top + 4 * (tall + gap)
    for x in (0, W - X0):
        box(s, x, 0, x + X0, foot, 'purple', .4); out = x == 0
        for a, b, d in ((0, 22, 'white'), (22, 40, 'madder'), (54, 64, 'gold'), (196, 206, 'gold'), (222, 238, 'white'), (238, 248, 'gold')):
            q = (a, b) if out else (X0 - b, X0 - a); box(s, x + q[0], 0, x + q[1], foot, d, .62)
        q = (74, 186) if out else (X0 - 186, X0 - 74); meander(s, x + q[0], top + 6, x + q[1], foot - 6, 'saffron', True)
    box(s, 0, 0, W, 26, 'white', .62); box(s, 0, 26, W, 44, 'madder', .6); box(s, 0, 44, W, top - 14, 'purple', .4); palmettes(s, 20, W - 20, 62, top - 40); box(s, 0, top - 26, W, top - 14, 'gold'); box(s, X0, top - 14, X1, top, 'white', .62)
    y = foot; box(s, 0, y, W, H, 'purple', .4); box(s, 0, y, W, y + 12, 'gold'); meander(s, 16, y + 34, W - 16, y + 176, 'white'); box(s, 0, y + 196, W, y + 208, 'gold'); box(s, 0, y + 208, W, y + 262, 'madder', .55)
    for i in range(56):
        star(s, (i + .5) * W / 56, y + 235, 17, 'gold' if i % 2 else 'white')
    box(s, 0, y + 262, W, y + 274, 'gold'); eggs(s, 0, W, y + 286, y + 370, 'saffron', 'madder'); box(s, 0, H - 40, W, H - 22, 'madder', .6); box(s, 0, H - 22, W, H, 'white', .62)
    return s


if __name__ == '__main__':
    from PIL import Image
    c = robe().colours(566); c = cv2.resize(c, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    im = Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255).round().astype(np.uint8))
    if '--view' in sys.argv:
        im.save(sys.argv[sys.argv.index('--view') + 1])
    else:
        im.save(ROOT / 'src/data/textiles/peplos-sail.webp', quality=88, method=6)
