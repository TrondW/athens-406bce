"""Figures on the walls of painted rooms: the course above the couches in the great
dining room of Kallias, and the three walls of his exedra in the manner of
Agatharchos.

  python3.11 pipeline/mural/rooms.py            paint and pack
  python3.11 pipeline/mural/rooms.py dining     only the walls of one room (LOOK=<folder> keeps pngs)

ALL OF IT IS OUR INVENTION. No figured wall painting of a private house is
preserved before the third century (Brecoulaki, Greek Interior Decoration, 679).
That rich men had such rooms is attested: Alkibiades kept the painter Agatharchos
in his house until he had painted it (Plut. Alk. 16; Andok. 4.17), and Zeuxis
painted the house of Archelaos (Ael. VH 14.17). The course between dado and main
field is where later painted friezes run. Subjects are taken from what is told of
this family: torchbearers at Eleusis, who claimed Triptolemos and his first
guests, winners with horse and chariot, hosts of long evenings.

A wall is painted as it is seen from the room, left to right, y up from the lower
edge of the course or field. src/data/wall-pictures.js says where it lies on the sheet.
"""
import io, json, os, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np, cv2
import board
from board import Board
from cast import *
from flat import C
from halls import wreath
from pack import ROOT, ktx
from small import TORCHES, kid, torch

NIGHT, PX = '#29405a', 720
S, H, FOOT = .306, .375, .017   # a grown man, the course, the ground line
LIGHT = [CREAM, WHITE, OCHRE, ROSE, RED]
drum = ('drum', {})


class Strip(Board):
    """A length of the course above the couches: light figures on deep blue."""
    def __init__(self, name, w, seed):
        super().__init__(name, w, H, PX, NIGHT, seed, line=.0021); self.ink = .0021
        def ground(s):
            x = np.linspace(-.02, w + .02, int(w * 24)); y = FOOT + .0022 * np.sin(x * 9 + seed) + s.rng.normal(0, .0007, len(x))
            s.fill(np.vstack([np.c_[x, y], [(w + .02, -.01), (-.02, -.01)]]), '#a87b45'); s.line(np.c_[x, y], .9, '#e0c08a', taper=(1, 1))
        self.draw(ground, False)

    def one(self, x, spec, flip=False, up=0., k=1.): return self.man(x, FOOT - .004 + up, S * k, flip, **spec)
    def row(self, l):
        """[(x, what they wear and do, turned over, lift)]: laid as given, the farthest first."""
        for x, spec, *f in l: self.one(x, spec, bool(f and f[0]), f[1] if len(f) > 1 else 0.)
        return self
    def P(self, name, x, up=0., flip=False, **k):
        """A thing, measured by its people: a grown man is 1."""
        return self.prop(name, x, FOOT - .003 + up, flip, unit=S, line=.0021 / S, **k)
    def chair(self, x, spec, kind='stool', cloth=RED, flip=False):
        self.P('seat', x, 0, flip, kind=kind, w=.30, h=.415, cloth=cloth, seed=int(x * 10)); return self.one(x + (.115 if not flip else -.115) * S, spec, flip)
    def say(self, s, x, y=.335, size=.0215): return self.label(s, x, y, size, '#ecd9ae')


T = lambda s='L', aim=(72, 10): torch(s, aim, .55)


def crown(x, y, r=.022):
    """A small wreath without outlines: at this scale ink would swallow the leaves."""
    def f(s):
        for j in range(26):
            a = np.radians(118 + 304 * j / 25); d = np.array([np.cos(a), np.sin(a)]); u = np.array([-d[1], d[0]]) * (1 if j < 13 else -1); p = np.array([x, y]) + d * r
            for o in (.42, -.30): s.line(np.array([p, p + (u * .8 + d * o * 1.6) * r * .36]), 2.1, '#e9cf8c' if o > 0 else '#c9a250', taper=(.8, .3))
        for g in (1, -1): a = np.radians(118 + 152 * np.linspace(0, 1, 18) if g > 0 else 62 - 152 * np.linspace(0, 1, 18)); s.line(np.c_[x + r * np.cos(a), y + r * np.sin(a)], .9, '#a8843c', taper=(1, 1))
    return f


def feast(seed=1):
    """Opposite the door: Dionysos and Ariadne among their people (acted at a dinner of Kallias, Xen. Symp. 9)."""
    b = Strip('dining-east', 7.57, seed)
    for x, k, h, s in ((.03, 'vine', 1.0, 3), (2.66, 'vine', 1.1, 5), (5.03, 'vine', 1.1, 8), (6.82, 'laurel', 1.04, 4)): b.P('tree', x, 0, kind=k, h=h, seed=s)
    b.row([(.50, satyr('dance', 5002)), (.27, maenad('maenad', 5001, dress=WHITE)), (.75, maenad('dance', 5003, dress=OCHRE), 1), (1.12, satyr('pipes', 5004, [('pipes', {})])), (1.57, satyr('revel', 5024)), (1.36, maenad('revel', 5005, [torch('R', (70, 10), .6)], dress=ROSE))])
    b.rider(2.16, FOOT - .006, S * .86, rider=dict(satyr('ride', 5006, [('held', dict(kind='kantharos', s='R'))]), beard_=.040, tint='#cfc6b4'), ride='walk', coat='dun')
    b.row([(1.93, satyr('walk', 5007, [('staff', dict(knob='thyrsos', s='L', aim=(82, 8), length=.9, grip=.6))])), (2.46, satyr('look-back', 5008)), (3.03, satyr('offer', 5010, [('held', dict(kind='oinochoe'))])), (2.81, maenad('dance', 5009, [drum], dress=CREAM))])
    b.P('pot', 3.28, 0, kind='krater', size=2.5, colour='#b9793c'); b.P('couch', 3.47, 0, L=1.94, h=.40, cloth='#8c2f28', c2='#e3c27a', seed=2)
    b.one(3.657, {**dionysos('recline-cup', 5012), 'dress': [('himation', CREAM, dict(pat='band stars', c1=RED))], 'gear': [('held', dict(kind='kantharos'))], 'feet': None}, False, -.019, 1.06)
    b.one(4.03, dict(woman('sit', 5011, under=WHITE, over=ROSE, hair='loose', band=OCHRE), gear=[('crown', {})]), True, .004); b.P('table', 3.60, -.003, L=.66, h=.24, seed=4)
    b.one(4.25, {**nike('fly', 5013, c=OCHRE), 'kind': 'youth', 'hair_': 'short'}, True, .172, .56); b.draw(crown(4.140, .310))
    b.row([(4.455, satyr('lyre', 5014, [('lyre', {})]), 1), (4.84, woman('lean', 5025, under=OCHRE, over=RED, band=IVY), 1), (4.65, maenad('pour', 5015, [('held', dict(kind='oinochoe'))], dress=WHITE), 1), (5.24, satyr('revel', 5016, [torch('R', (74, 10), .6)]), 1), (5.70, satyr('jump', 5018), 1), (5.47, maenad('run-arms', 5017, dress=RED), 1), (5.98, maenad('dance', 5019, [drum], dress=OCHRE), 1)])
    b.one(6.40, youth('walk', 5020, cloak=CREAM, chiton=RED, band=IVY), True); b.P('goat', 6.30, 0, True, L=.50, seed=2, colour='#cdb48a'); b.row([(6.64, satyr('offer', 5021, [('held', dict(kind='phiale'))]), 1), (7.20, satyr('dance', 5023), 1), (6.98, maenad('maenad', 5022, dress=CREAM), 1), (7.43, maenad('revel', 5026, dress=OCHRE), 1)])
    return b.say('ΔΙΟΝΥΣΟΣ', 3.52, .338).say('ΑΡΙΑΔΝΕ', 3.98, .330).say('ΜΑΡΟΝ', 2.0)


def ears(x, w, n, seed):
    """A stand of ripe corn."""
    def f(s):
        r = s.rng
        for q in np.sort(r.uniform(x, x + w, n)):
            h = r.uniform(.115, .165); a = r.normal(0, .02); t = np.linspace(0, 1, 9); p = np.c_[q + a * t ** 2, FOOT + h * t]; s.line(p, .8, '#d9b566', taper=(1, .8))
            for i in range(5): y = p[-1] + np.array([a * .1 * i, -.0062 * i]); [s.line(np.array([y, y + [d * .006, .009]]), 1.1, '#edcf86', taper=(.6, .4)) for d in (-1, 1)]
    return f


def winged_car(x, k):
    """Triptolemos' seat: a wheel with wings and a snake beside it."""
    def f(s):
        cx, cy, R = x, FOOT + .056 * k, .054 * k; t = np.linspace(0, 2 * np.pi, 60)
        for j, (d, c) in enumerate(((.92, '#cf9a3f'), (.62, '#e7dcc2'))):   # the far wing, then the near one
            base = np.array([cx - .012, cy + .008])
            for i in range(9):
                a = np.radians(196 - i * 15 - j * 6); L = (.150 - .0085 * i) * k; u = np.array([np.cos(a), np.sin(a)]); v = np.array([-u[1], u[0]]); tip = base + u * L; q = C(np.array([base + v * .004, base + u * L * .55 + v * .010, tip, base + u * L * .55 - v * .010, base - v * .004]), 26); s.shape(q, ('#d8a24a', '#efe3c8', '#b2402c')[i % 3] if j else '#a87b45', .55)
        # The seat itself: a chair on the axle, a rest behind his back, a board under his feet.
        bar = lambda p, w, c: (s.line(np.array(p), w + 1.5, '#3a2416', taper=(1, 1)), s.line(np.array(p), w, c, taper=(1, 1)))
        for q in ((-.040, .034), (.034, -.026)): bar([(cx + q[0], cy + .078 * k), (cx + q[1] * .4, cy)], 2.6, '#8a4b2a')
        bar([(cx + .012, cy + .004), (cx + .064, cy + .012), (cx + .102, cy + .026)], 3.0, '#8a4b2a')
        bar(C(np.array([(cx - .046, cy + .076 * k), (cx - .056, cy + .130 * k), (cx - .052, cy + .160 * k), (cx - .070, cy + .176 * k)]), 16), 3.0, '#8a4b2a'); bar([(cx - .054, cy + .078 * k), (cx + .056, cy + .078 * k)], 4.4, '#c98f3c')
        s.line(np.c_[cx + R * np.cos(t), cy + R * np.sin(t)], 4.2, '#5a3a22', taper=(1, 1)); s.line(np.c_[cx + R * np.cos(t), cy + R * np.sin(t)], 2.6, '#d8a24a', taper=(1, 1))
        for i in range(4): a = i * np.pi / 4 + .2; q = R * np.array([np.cos(a), np.sin(a)]); s.line(np.array([[cx, cy] - q, [cx, cy] + q]), 1.5, '#d8a24a', taper=(1, 1))
        s.dot((cx, cy), .009 * k, '#b2402c')
    return f


def mysteries(seed=2):
    """To the right as one lies at the back: what anyone might be shown of Eleusis. Triptolemos goes out
    with the corn, and Herakles and the Dioskouroi are received as the first strangers (Xen. Hell. 6.3.6)."""
    b = Strip('dining-north', 6.57, seed)
    b.P('tree', 1.98, 0, kind='laurel', h=1.04, seed=6); b.P('tree', 6.40, 0, kind='olive', h=1.04, seed=4)
    b.row([(.36, woman('stand', 5116, under=CREAM, over=RED, band=LAUREL)), (.17, elder('staff', 5101, WHITE)), (.64, youth('look-back', 5102, cloak=RED, chiton=CREAM, band=LAUREL, gear=[torch('R', (80, 8), .5)]))])
    for x, s, c, d in ((1.02, 5103, 'white', RED), (1.52, 5104, 'chestnut', OCHRE)):
        b.horse(x - .02, FOOT - .006, S * .80, pose='walk', coat=c, seed=s); b.one(x + .17, youth('walk', s, cloak=d, chiton=WHITE, head=('pilos', dict(colour='#e3d3ac')), gear=[('spear', dict(length=1.12))]))
    b.P('altar', 2.22, 0, w=.42, h=.42, seed=3, blood=False); b.row([(2.08, {**herakles('offer', 5105, None), 'gear': [('lionskin', {})]})])
    b.row([(2.66, dict(kind='elder', pose=pose(TORCHES), dress=[('chiton', RED, dict(hem=.05, pat='band stars', c1=OCHRE, c2=WHITE, count=28)), ('chlamys', CREAM, dict(pat='line', c1=RED))], hair_='long', beard_=.038, tint='#4a3a2c', band=LAUREL, feet='boots', gear=[torch('L', (74, 10)), torch('R', (106, 10))], seed=5106)), (3.04, dict(woman('stand-front', 5107, under=WHITE, over=False, hair='loose', band=OCHRE), pose=pose(TORCHES), gear=[torch('L', (70, 10)), torch('R', (110, 10))]))])
    b.draw(winged_car(3.54, 1.15)); b.one(3.515, dict(youth('sit-staff', 5108, cloak=RED, long=True, band=LAUREL), gear=[('staff', dict(knob='sceptre', s='L', length=.95, grip=.55, aim=(82, 6))), ('ears', dict(s='R', aim=(84, 10)))]), False, .034, .98); b.P('snake', 3.68, .004, L=.62, seed=4, colour='#a9b46a')
    b.row([(4.22, woman('offer', 5110, under=WHITE, over=False, band=RED, gear=[('ears', dict(s='R', aim=(80, 10)))]), 1), (4.02, dict(woman('pour', 5109, under=OCHRE, over=CREAM, veil=True, band=OCHRE), gear=[('held', dict(kind='oinochoe'))]), 1)])
    b.draw(ears(4.38, .66, 42, 1)); b.row([(4.74, youth('plough', 5111, cloak=False, chiton=OCHRE, head=('petasos', dict(colour='#d9bd86'))), 1, -.021), (5.12, woman('jar-head', 5112, under=ROSE, over=False, gear=[('held', dict(kind='basket', s='L'))]), 1)]); b.draw(ears(4.92, .32, 18, 2))
    b.row([(5.60, kid('offer', 5114, WHITE), 1), (5.42, elder('lean', 5113, OCHRE), 1), (6.10, youth('walk', 5117, cloak=CREAM, chiton=RED, band=LAUREL, gear=[('staff', dict(s='L', length=.5, grip=.4, aim=(74, 8), colour='#8fa35a'))]), 1), (5.88, woman('walk', 5115, under=CREAM, over=RED, gear=[T()]), 1)])
    return b.say('ΔΕΜΕΤΕΡ', 4.02).say('ΤΡΙΠΤΟΛΕΜΟΣ', 3.72).say('ΚΟΡΕ', 3.0).say('ΗΕΡΑΚΛΕΣ', 1.98).say('ΔΙΟΣΚΟΡΟ', 1.04)


def races(seed=3):
    """To the left of him who comes in: horse and chariot race, for the victories of the house (Hdt. 6.122, a doubtful passage)."""
    b = Strip('dining-south', 6.57, seed); team = lambda x, s, c, coats, ride='gallop', up=0.: b.car(x, FOOT - .006 + up, S * .84, driver=youth('drive', s, cloak=False, chiton=c, band=LAUREL), ride=ride, coats=coats, car=pick(r_(s), [RED, OCHRE, CREAM]))
    b.P('column', .80, 0, h=1.02, w=.11); b.P('column', 4.95, 0, h=1.02, w=.11)
    b.row([(.40, youth('speak', 5202, cloak=RED, long=True)), (.20, elder('point', 5201, CREAM)), (.60, youth('stand', 5214, cloak=OCHRE, long=True))])
    for x, s, c, d in ((1.76, 5205, 'bay', OCHRE), (1.47, 5204, 'white', RED), (1.13, 5203, 'chestnut', WHITE)): b.rider(x, FOOT - .006 + (.010 if s == 5204 else 0), S * .86, rider=youth('ride', s, cloak=False, chiton=d, band=OCHRE), ride='gallop', coat=c)
    team(2.40, 5206, WHITE, ('white', 'bay', 'chestnut', 'black')); team(3.06, 5207, OCHRE, ('bay', 'white', 'dun', 'chestnut')); team(3.72, 5208, CREAM, ('chestnut', 'black', 'white', 'bay')); team(4.40, 5209, WHITE, ('white', 'white', 'dun', 'white'))
    b.one(5.14, nike('fly', 5210, c=OCHRE), True, .165, .60); b.draw(crown(4.955, .318)); b.P('tripod', 5.22, 0, h=.72, seed=2)
    b.row([(5.76, youth('staff', 5215, cloak=CREAM, long=True), 1), (5.57, elder('point', 5211, RED), 1), (6.33, {**youth('stand-front', 5213, cloak=OCHRE, long=True, band=LAUREL)}, 1), (6.10, youth('wreathe', 5212, cloak=CREAM, long=True))])
    return b.say('ΚΑΛΛΙΑΣ', 4.42).say('ΟΛΥΝΠΙΑ', 5.6)


def homeward(seed=4):
    """Left of the door: the guests go home with torches and flutes."""
    b = Strip('dining-west-1', 4.08, seed)
    b.P('pot', .13, 0, kind='amphora', size=2.0, colour='#b9793c'); b.P('herm', 1.86, 0, h=.98, seed=2); b.P('column', 3.94, 0, h=1.02, w=.11)
    b.row([(.34, youth('look-back', 5301, cloak=ROSE, chiton=CREAM, gear=[torch('R', (78, 8), .5)])), (.84, woman('pipes', 5303, under=OCHRE, over=False, gear=[('pipes', {})])), (.62, dict(elder('revel', 5302, CREAM), gear=[('held', dict(kind='kantharos', s='L'))], band=IVY)), (1.12, youth('dance', 5304, cloak=RED, band=IVY)), (1.34, youth('revel', 5305, cloak=WHITE, band=IVY)), (1.60, elder('lyre', 5306, RED, gear=[('lyre', {})]))])
    b.P('hound', 2.18, 0, L=.50, seed=3, colour='#d9c39a'); b.row([(2.50, youth('dance', 5307, cloak=OCHRE, band=IVY), 1), (2.96, elder('staff', 5309, CREAM)), (2.76, woman('walk', 5308, under=WHITE, over=ROSE, gear=[T()])), (3.24, youth('walk', 5310, cloak=RED, chiton=WHITE, gear=[T()])), (3.72, woman('offer', 5312, under=OCHRE, over=False, gear=[('held', dict(kind='basket'))]), 1), (3.52, youth('lean', 5311, cloak=ROSE, long=True), 1)])
    return b


def welcome(seed=5):
    """Right of the door: more of them arrive."""
    b = Strip('dining-west-2', 2.15, seed); b.P('column', 2.02, 0, h=1.02, w=.11)
    b.row([(.46, youth('revel', 5402, cloak=OCHRE, band=IVY), 1), (.22, youth('walk', 5401, cloak=CREAM, chiton=RED, gear=[T()]), 1), (.70, woman('pipes', 5403, under=ROSE, over=False, gear=[('pipes', {})]), 1), (.97, dict(elder('revel', 5404, RED, band=IVY), gear=[]), 1), (1.22, youth('dance', 5405, cloak=WHITE, band=IVY), 1), (1.50, kid('walk', 5406, OCHRE, gear=[('held', dict(kind='basket'))]), 1), (1.72, elder('speak', 5407, CREAM), 1)])
    return b


def _exedra(k):
    import exedra; return lambda: exedra.ALL[k]()


ROOMS = dict(dining=(feast, mysteries, races, homeward, welcome), exedra=tuple(_exedra(k) for k in ('east', 'north', 'south')))
SHEET, WIDE, EDGE = 'wall-figures', 2752, 8


def painted(names):
    l = [f() for n in names for f in ROOMS[n]]; board.paint_all(l, int(os.environ.get('WORKERS', 2))); look = os.environ.get('LOOK')
    def lay(b):
        t = time.time(); b.compose(finish=False)
        if look: b.save(f'{look}/{b.name}.png')
        mem = io.BytesIO(); np.savez(mem, im=(b.im * 255 + .5).clip(0, 255).astype(np.uint8), w=b.w); board.whole(f'{board.CACHE}wall-{b.name}.npz', mem.getvalue())
        print(f'{b.name} {b.im.shape[1]} x {b.im.shape[0]} in {time.time() - t:.0f} s', flush=True)
    with ThreadPoolExecutor(board.THREADS or 1) as pool: list(pool.map(lay, l))


def pack():
    """Every wall that has been painted, cut to the width of one sheet. A piece keeps a few pixels of its neighbour."""
    pieces = []
    for f in sorted(os.listdir(board.CACHE)):
        if not f.startswith('wall-') or not f.endswith('.npz'): continue
        z = np.load(board.CACHE + f); im, w = z['im'], float(z['w']); H, W = im.shape[:2]; big = cv2.copyMakeBorder(im, EDGE, EDGE, EDGE, EDGE, cv2.BORDER_REPLICATE); at, room = 0, WIDE - 2 * EDGE
        while at < W: n = min(room, W - at); pieces.append((f[5:-4], at / W * w, (at + n) / W * w, big[:, at:at + n + 2 * EDGE])); at += n
    rows = []
    for q in sorted(pieces, key=lambda q: (-q[3].shape[0], -q[3].shape[1])):
        h, w = q[3].shape[:2]; r = next((r for r in rows if r[0] == h and r[1] + w <= WIDE), None)
        if not r: r = [h, 0, []]; rows.append(r)
        r[2].append((r[1], q)); r[1] += w
    H = -(-sum(r[0] for r in rows) // 4) * 4; sheet = np.zeros((H, WIDE, 3), np.uint8); sheet[:] = 90; y, out = 0, {}
    for h, _, l in rows:
        for x, (name, a, b, im) in l: sheet[y:y + h, x:x + im.shape[1]] = im; out.setdefault(name, []).append([round(v, 6) for v in (a, b, (x + EDGE) / WIDE, (x + im.shape[1] - EDGE) / WIDE, (y + EDGE) / H, (y + h - EDGE) / H)])
        y += h
    size = ktx(SHEET, sheet); L = ',\n'.join(f'  {json.dumps(k)}: {json.dumps(sorted(v), separators=(",", ":"))}' for k, v in sorted(out.items()))
    open(ROOT + 'src/data/wall-pictures.js', 'w').write(f"""// Written by pipeline/mural/rooms.py. Figures on the walls of painted rooms, one sheet.
// name: [[from, to, left, right, top, bottom],...]: metres along the wall, then shares of the sheet.
export const SHEET={SHEET!r},BYTES={size};
export default {{
{L}
}};
"""); print(f'{SHEET}: {WIDE} x {H}, {len(pieces)} pieces, {size:,} bytes on the card')


if __name__ == '__main__':
    todo = [a for a in sys.argv[1:] if a != 'pack']
    for name in todo or ([] if sys.argv[1:] else ROOMS): painted([name]); pack()   # a room at a time, so that a finished one can be used
    if not todo and sys.argv[1:]: pack()
