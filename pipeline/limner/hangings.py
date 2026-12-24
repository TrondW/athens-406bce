"""Four tall wall hangings for the dining rooms of rich houses, drawn with the tools of the great robe.

Tapestries with figures hung in Athenian houses and theatres (Aristophanes, Frogs 938 and Wasps 1215; Euripides,
Ion 1141-65). None survives. These four are OUR CONJECTURE: one figure in a field, as on white-ground oil
flasks and small red-figure jars of about 440 to 410, between bands known from vase paintings of cloth."""
from robe import *

K = 760                                   # drawing pixels to the metre, twice the sheet


def cloth(w, h, ground, rim):
    s = Sheet(round(w * K), round(h * K), rim); s.tone[:] = .42
    return s, round(w * K), round(h * K)


def bands(s, w, h, field, rim, a, b, line='gold'):
    """Bands above and below; returns the field between them."""
    y = 0
    box(s, 0, 0, w, 16, line, .6); eggs(s, 0, w, 24, 74, a, b); box(s, 0, 82, w, 92, line, .62); y0 = 92
    y1 = h - 330; box(s, 0, y0, w, y1, field, .40)
    for x in (0, w - 34):
        box(s, x, y0, x + 34, y1, rim, .45); box(s, x + (24 if x == 0 else 0), y0, x + (34 if x == 0 else 10), y1, line, .62)
        for k in range(int((y1 - y0) / 46)):
            s.fill(oval((x + (12 if x == 0 else 22), y0 + 26 + 46 * k), 6.5), 'white', .7, 0, 0)
    box(s, 0, y1, w, y1 + 10, line, .62); palmettes(s, 0, w, y1 + 18, y1 + 122); box(s, 0, y1 + 130, w, y1 + 140, line, .62)
    box(s, 0, y1 + 140, w, y1 + 220, a, .5); meander(s, 0, y1 + 150, w, y1 + 210, 'white'); box(s, 0, y1 + 220, w, y1 + 230, line, .62)
    box(s, 0, y1 + 230, w, h, rim, .45); eggs(s, 0, w, y1 + 240, y1 + 296, b, a); box(s, 0, h - 26, w, h - 12, line, .6)
    return y0, y1


def vine(s, x0, x1, y, seed, dye='olive'):
    g = np.random.default_rng(seed); x = np.linspace(x0, x1, 90); c = y + 26 * np.sin((x - x0) / (x1 - x0) * 9 + seed); s.stroke(np.stack([x, c], 1), 6, 'gold', 0)
    for i in range(8, 86, 11):
        e = 1 if (i // 11) % 2 else -1; p = np.array([x[i], c[i]]); q = p + [0, e * 30]; s.stroke(np.array([p, q]), 4, 'gold', 0)
        if e > 0:
            for u, v in ((-9, 0), (0, 0), (9, 0), (-5, 11), (5, 11), (0, 21)):
                s.fill(oval(q + [u, v + 4], 6.8), 'purple' if s.dye[int(y), int(x0 + 4)] != NAMES.index('purple') else 'madder', .66, 4, 1.4)
        else:
            t = np.linspace(0, tau, 60, endpoint=False); l = 25 * (.74 + .26 * np.cos(5 * t)) * (1 - .55 * np.exp(-((np.minimum(t, tau - t)) / .30) ** 2)); c_ = q + [0, -12]
            s.fill(np.stack([c_[0] + l * np.sin(t), c_[1] + l * np.cos(t)], 1), dye, .62, 8, 1.8)
            for a in (0, 1.25, -1.25):
                s.stroke(np.array([c_ + [0, 8], c_ + [18 * np.sin(a), 4 - 18 * np.cos(a)]]), 1.6, 'gold', .4)


def dionysos():
    s, w, h = cloth(.72, 1.88, 'saffron', 'purple'); y0, y1 = bands(s, w, h, 'saffron', 'purple', 'purple', 'madder', 'white')
    vine(s, 40, w - 40, y0 + 74, 3); ground(s, 34, w - 34, y1, 8)
    f = Figure('driver', 80, 425, 'tan', 'purple', trim=[(0, .03, 'gold'), (.045, .065, 'white')], pattern=('gold', .10), under='purple').place(w * .33, y1 - 14); h_ = Head(s, f, skin='tan')
    q = f.grip('R'); a = np.radians(93); d = np.array([np.cos(a), -np.sin(a)]); n = np.array([-d[1], d[0]]); s.fill(np.array([q - d * 400 + n * 4, q + d * 300 + n * 4, q + d * 300 - n * 4, q - d * 400 - n * 4]), 'walnut', .8, 0, 1.4); s.fill(oval(q + d * 338, 40, .56, np.pi / 2), 'olive', .42, 0, 0)
    for i in range(18):
        t = i / 17; g = q + d * (296 + 84 * t) + n * (24 * np.sin(np.pi * t ** .8)) * (1 if i % 2 else -1); s.fill(oval(g, 14, .8, i), 'olive', .5 + .2 * (i % 3 == 0), 5, 1.6)
    f.draw(s, h_); h_.face(); h_.hair_long(seed=5); h_.beard(long=1.15); h_.wreath(n=12)
    c = f.grip('L') + [14, -20]                # his two-handled cup
    s.fill(curve([c + [-30, -40], c + [30, -40], c + [24, 0], c + [8, 16], c + [14, 34], c + [-14, 34], c + [-8, 16], c + [-24, 0]]), 'umber' if 'umber' in NAMES else 'hair', .4, 8, 1.6)
    for e in (-1, 1):
        s.stroke(curve([c + [e * 29, -38], c + [e * 50, -52], c + [e * 46, -14], c + [e * 20, 2]], False, 24), 6, 'seam', 0)
    name(s, 'ΔΙΟΝΥΣΟΣ', w * .31, y0 + 172, 36, 'seam'); return s


def maenad():
    s, w, h = cloth(.72, 1.88, 'plum', 'madder'); y0, y1 = bands(s, w, h, 'plum', 'madder', 'madder', 'purple')
    vine(s, 40, w - 40, y0 + 74, 6); ground(s, 34, w - 34, y1, 9)
    f = Figure('goddess', -72, 405, 'rose', 'saffron', trim=[(0, .03, 'madder'), (.045, .065, 'white')], pattern=('white', .085), under='woad').place(w * .55, y1 - 14); h_ = Head(s, f, skin='rose')  # a fawn skin over a long blue dress
    cape(s, f.at('Neck') + [0, 30], np.radians(20), 170, 62, 'walnut', 'hair', 4)
    q = f.grip('R'); f.draw(s, h_); torch(s, q, np.radians(150), 150); h_.face(open_=.03); h_.sakkos('madder', 'white'); h_.earring()
    for k in range(40):
        x, y = np.random.default_rng(k).uniform([60, y0 + 190], [w - 60, y1 - 330])
        q = 26
        if (s.dye[int(y) - q:int(y) + q, int(x) - q:int(x) + q] == NAMES.index('plum')).all() and (s.line[int(y) - q:int(y) + q, int(x) - q:int(x) + q] < 0).all():
            star(s, x, y, 11, 'gold')
    return s


def torches():
    s, w, h = cloth(.90, 1.76, 'night', 'woad'); y0, y1 = bands(s, w, h, 'night', 'woad', 'woad', 'madder')
    ground(s, 34, w - 34, y1, 11); f = Figure('torches', 74, 440, 'rose', 'madder', trim=[(0, .03, 'gold'), (.045, .065, 'white')], pattern=('gold', .10), under='saffron').place(w * .405, y1 - 14); h_ = Head(s, f, skin='rose')
    q = f.grip('L'); torch(s, q, np.radians(24), 104); f.draw(s, h_); q = f.grip('R'); torch(s, q, np.radians(18), 175); h_.face(); h_.bun('gold'); h_.earring()
    g = np.random.default_rng(5); n = 0
    for k in range(400):
        x, y = g.uniform([60, y0 + 30], [w - 60, y1 - 200]); q = 30
        if n < 22 and (s.dye[int(y) - q:int(y) + q, int(x) - q:int(x) + q] == NAMES.index('night')).all() and (s.line[int(y) - q:int(y) + q, int(x) - q:int(x) + q] < 0).all():
            star(s, x, y, g.uniform(9, 15), 'gold' if n % 3 else 'white'); s.line[int(y) - 1:int(y) + 1, int(x) - 1:int(x) + 1] = 0; n += 1
    return s


def horse(s, x, y, k, dye, mane, near=True, step=0.):
    """A stepping horse to the right; x, y: the ground under its hind feet, k: pixels to a unit of about 1 cm."""
    P = lambda *q: np.array([[x + a * k, y - b * k] for a, b in q])
    def leg(q, tone):
        s.fill(curve(P(*q)), dye, tone, 9 * k, 2.2)
    e = step
    # Far legs first.
    leg([(-46, 84), (-28, 80), (-31, 58), (-40, 42), (-37, 22), (-30, 5), (-22, 0), (-39, 0), (-45, 20), (-51, 42), (-54, 60)], .40)
    leg([(44, 86), (62, 84), (78, 70 + e), (86, 52 + e), (80, 34 + e), (90, 28 + e), (82, 24 + e), (72, 34 + e), (74, 52 + e), (62, 64 + e), (46, 70)], .40)
    # Tail, trunk with neck, near legs.
    s.fill(curve(P((-68, 108), (-84, 104), (-94, 82), (-90, 52), (-98, 26), (-84, 34), (-76, 56), (-78, 80), (-66, 94))), mane, .45, 6 * k, 2)
    s.fill(curve(P((-70, 104), (-52, 114), (-26, 110), (4, 108), (24, 118), (38, 142), (56, 164), (72, 170), (84, 162), (74, 150), (66, 134), (70, 112), (72, 94), (60, 78), (30, 74), (-6, 70), (-34, 74), (-58, 74), (-72, 86))), dye, .62, 16 * k, 2.4)
    leg([(-70, 96), (-44, 86), (-44, 66), (-58, 48), (-60, 24), (-52, 6), (-43, 0), (-62, 0), (-68, 22), (-70, 46), (-72, 62), (-78, 82)], .62)
    leg([(38, 92), (60, 92), (76, 84 + e), (96, 76 + e), (98, 54 + e), (108, 47 + e), (99, 43 + e), (89, 53 + e), (87, 68 + e), (66, 70), (44, 72)], .66)
    # Head.
    s.fill(curve(P((56, 160), (66, 176), (74, 173), (92, 156), (108, 138), (108, 128), (99, 125), (88, 133), (74, 141), (64, 146))), dye, .66, 6 * k, 2.2)
    s.fill(curve(P((64, 174), (66, 188), (73, 175))), dye, .6, 0, 1.8); s.fill(oval(P((80, 158))[0], 2.3 * k), 'hair', .1, 0, 0)
    s.stroke(P((101, 130), (92, 137)), 1.8, 'seam', 0); s.fill(oval(P((104, 135))[0], 1.4 * k), 'hair', .1, 0, 0)
    # Upright cropped mane, harness with a breast band.
    m = P((22, 118), (36, 142), (54, 164), (66, 176)); c = curve(m, False, 40); d = np.gradient(c, axis=0); d /= np.hypot(*d.T)[:, None]; n = np.stack([d[:, 1], -d[:, 0]], 1)
    t = np.array([1. if i % 4 < 2 else .72 for i in range(len(c))])[:, None]; s.fill(np.concatenate([c, (c + n * 11 * k * t)[::-1]]), mane, .5, 3, 1.8)
    s.stroke(curve(P((20, 112), (40, 104), (62, 104), (72, 104)), False), 5, 'madder', 0); s.stroke(curve(P((18, 112), (14, 92), (16, 73)), False), 5, 'madder', 0)
    s.stroke(P((76, 171), (88, 143)), 3, 'madder', 0); s.stroke(P((101, 138), (90, 134), (70, 148)), 3, 'madder', 0)
    return P((96, 134))[0], P((16, 110))[0]


def night():
    """Night in her chariot, the stars about her, the full moon overhead: a hanging described in Euripides, Ion 1150-1155."""
    s, w, h = cloth(1.52, 1.92, 'night', 'plum'); y0, y1 = bands(s, w, h, 'night', 'plum', 'madder', 'woad'); g = np.random.default_rng(11)
    ground(s, 34, w - 34, y1, 12); base = y1 - 18
    # Full moon and the Pleiades.
    m = (w * .70, y0 + 150); s.fill(oval(m, 62), 'gold', .74, 14, 2.4); s.fill(oval(m, 46), 'white', .74, 10, 1.6)
    for a, b in ((0, 0), (34, -20), (62, 4), (30, 26), (70, 40), (4, 44), (98, 18)):
        star(s, w * .22 + a, y0 + 110 + b, 9, 'white')
    # Chariot: far wheel, two horses, near wheel, driver.
    k = 2.95; far, _ = horse(s, w * .640, base - 30, k, 'woad', 'plum', False, 7); bit, pad = horse(s, w * .600, base, k, 'hair', 'walnut', True)
    c = np.array([w * .235, base - 92.]); s.stroke(curve([c + [30, -20], c + [170, -10], c + [270, -90], pad + [0, 6]], False), 10, 'gold', 0)
    f = Figure('driver', 78, 400, 'fair', 'plum', trim=[(0, .03, 'gold'), (.045, .065, 'white')], pattern=('gold', .07), under='plum').place(w * .235, base - 100); h_ = Head(s, f, skin='fair')
    cape(s, f.at('Neck') + [-6, 20], np.radians(168), 210, 70, 'purple', None, 7, 'woad')
    f.draw(s, h_); h_.face(); h_.hair_long(seed=9); h_.band('gold'); h_.earring()
    for hand, end in ((f.grip('L'), bit), (f.grip('R'), far)):
        s.stroke(curve([hand, (hand + end) / 2 + [0, 26], end], False), 3.4, 'gold', 0)
    # Car: a rail and a low woven front, over the feet.
    s.fill(curve([c + [-66, -14], c + [-70, -78], c + [-20, -92], c + [52, -128], c + [82, -118], c + [84, -60], c + [70, -10], c + [0, -6]]), 'madder', .56, 12, 2.6)
    for t in range(5):
        star(s, c[0] - 44 + 27 * t, c[1] - 46 - 9 * t, 9, 'gold')
    s.stroke(curve([c + [-70, -78], c + [-20, -92], c + [52, -128], c + [84, -118]], False), 9, 'gold', 0)
    t = np.linspace(0, tau, 121); ring = lambda r: np.stack([c[0] + r * np.cos(t), c[1] + r * np.sin(t)], 1)
    for a in range(4):
        d = np.array([np.cos(a * tau / 4 + .5), np.sin(a * tau / 4 + .5)]); n = np.array([-d[1], d[0]])
        s.fill(np.array([c + n * 5, c + d * 40 + n * 5, c + d * 80 + n * 12, c + d * 80 - n * 12, c + d * 40 - n * 5, c - n * 5]), 'gold', .62, 4, 1.8)
    s.stroke(ring(82), 15, 'gold', 0); s.stroke(ring(91), 2.4, 'seam', 0); s.stroke(ring(74), 2.4, 'seam', 0); s.fill(oval(c, 15), 'gold', .7, 6, 2)
    name(s, 'ΝΥΧΣ', w * .47, y0 + 250, 44, 'pale'); n = 0
    for _ in range(900):
        x, y = g.uniform([60, y0 + 24], [w - 60, y1 - 60]); q = 32; r = slice(int(y) - q, int(y) + q), slice(int(x) - q, int(x) + q)
        if n < 46 and (s.dye[r] == NAMES.index('night')).all() and (s.line[r] < 0).all():
            star(s, x, y, g.uniform(8, 16), 'gold' if n % 3 else 'white'); n += 1
    return s


TALL = {'tall-dionysos': (dionysos, .72, 1.88), 'tall-maenad': (maenad, .72, 1.88), 'tall-torches': (torches, .90, 1.76), 'wide-night': (night, 1.52, 1.92)}

if __name__ == '__main__':
    from PIL import Image
    ims = [np.clip(f().colours(7 + i), 0, 1) ** (1 / 2.2) for i, (n, (f, *_)) in enumerate(TALL.items()) if len(sys.argv) < 3 or n in sys.argv[2:]]
    out = np.full((max(i.shape[0] for i in ims), sum(i.shape[1] + 30 for i in ims), 3), .4); x = 0
    for i in ims:
        out[:i.shape[0], x:x + i.shape[1]] = i; x += i.shape[1] + 30
    Image.fromarray((out * 255).round().astype(np.uint8)).save(sys.argv[1])
