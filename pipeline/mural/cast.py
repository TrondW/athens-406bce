"""Kinds of people for the great pictures: who wears what. Each call gives one description for figure()."""
import numpy as np
from figure import RED, OCHRE, WHITE, BLACK, BLUE, GREEN, WINE, ROSE, BROWN, PALE
from poses import P, turned

CREAM, CLAY = '#e9dcbf', '#b5663a'
r_ = lambda s: np.random.default_rng(s)
SIGNS = ['star', 'triskeles', 'snake', 'owl', 'cock', 'lion', 'bull', 'gorgon', 'dolphin', 'crescent', 'whirl', 'tripod', 'hound']
pick = lambda r, l: l[int(r.integers(len(l)))]


def pose(n, r=None, bend=4):
    """A pose from the library, moved a little so that no two are the same."""
    p = {k: v for k, v in (P[n] if isinstance(n, str) else n).items()}
    if r is not None:
        for k, v in p.items():
            if isinstance(v, tuple): p[k] = tuple(round(float(x + r.normal(0, bend * .5 if k in ('pelvis', 'thL', 'thR', 'caL', 'caR') else bend)), 1) for x in v)
    return p


def face(p, left): return (188, 46) if left else (-8, 34)


def hoplite(n, seed, dev=None, field=None, weapon='spear', shield=True, armour=True, cloak=None, helm=None, up=False, dress=None, c1=None, beard=None, crest=None, greaves=True, corslet=None, **k):
    """Greek man at arms: short chiton, linen corslet, round shield, Attic or Corinthian helmet."""
    r = r_(seed); left = isinstance(n, str) and n.endswith('_l'); f = field or pick(r, [RED, BLACK, WINE, OCHRE, BLUE, WHITE]); d = dev or pick(r, SIGNS); ink = {BLACK: WHITE, RED: WHITE, WINE: OCHRE, OCHRE: BLACK, BLUE: WHITE, WHITE: BLACK}[f]; helm = helm or pick(r, ['attic', 'attic', 'corinthian']); cr = crest or pick(r, [RED, BLACK, WHITE, RED, BLUE]); dress = dress or pick(r, [WHITE, CREAM, RED, OCHRE, WHITE])
    g = []
    if weapon == 'spear': g.append(('spear', dict(length=1.30, grip=.46)))
    elif weapon == 'sword': g.append(('sword',))
    if shield: g.append(('shield', dict(face=k.pop('face', face(None, left)), colour=f, device=d, dev=ink, rim=OCHRE if f != OCHRE else BROWN, radius=.255)))
    clothes = [('chiton', dress, dict(hem=.385, pat=pick(r, ['line', 'line lines', 'band', 'wave']), c1=c1 or (RED if dress in (WHITE, CREAM, OCHRE) else WINE if dress == RED else RED), c2=OCHRE, count=22))]
    if cloak: clothes.append(('chlamys', cloak, dict(blow=(-8 if not left else 8, 2, -1), pat='line', c1=OCHRE)))
    out = dict(kind=k.pop('kind', 'man'), pose=pose(n, r), dress=clothes, head=(helm, dict(plume=cr, plume2=pick(r, [WHITE, BLACK]), colour=pick(r, [OCHRE, OCHRE, '#b9a98a']), **(dict(up=True) if up else {}))), gear=g + k.pop('gear', []), seed=seed, beard_=(.016 if r.uniform() < .65 else None) if beard is None else beard, **k)
    if armour: out['armour'] = corslet or dict(colour=pick(r, [WHITE, WHITE, CREAM, OCHRE]), c1=RED, c2=pick(r, [BLUE, BLACK, GREEN]), scales=bool(r.uniform() < .35))
    if greaves: out['greave'] = pick(r, [OCHRE, OCHRE, '#b9a98a'])
    return out


def persian(n, seed, weapon='bow', shield=None, **k):
    """Mede or Persian as Athenians drew them: soft cap, sleeves and trousers woven in zigzag, akinakes, bow."""
    r = r_(seed); left = isinstance(n, str) and n.endswith('_l'); c = pick(r, [RED, OCHRE, BLUE, WINE, GREEN, CLAY]); p = pick(r, ['zigzag', 'zigzag', 'stars', 'check', 'stripe']); under = pick(r, ['#e6d2a6', WHITE, OCHRE, '#d9b48a']); g = []
    if weapon == 'bow': g.append(('bow', dict(drawn=1 if 'bow' in str(n) else 0, arrow='bow' in str(n))))
    if weapon == 'spear': g.append(('spear', dict(length=1.18)))
    if weapon == 'sword': g.append(('sword', dict(length=.25)))
    if weapon == 'axe': g.append(('axe',))
    if shield: g.append((shield, dict(face=face(None, left))))
    return dict(kind=k.pop('kind', 'man'), pose=pose(n, r), dress=[('chiton', c, dict(hem=.36, pat=pick(r, ['band dots', 'band stars', 'wide', 'band']), c1=OCHRE if c != OCHRE else RED, c2=WHITE, count=20))] + k.pop('over', []), trousers=(under, p), sleeves=(under, p), head=('tiara', dict(colour=pick(r, [OCHRE, '#e6d2a6', CLAY]), plume=RED)), beard_=k.pop('beard_', .024), feet=pick(r, ['#3a2a22', '#8a4a2a', '#a63a26']), gear=g + k.pop('gear', []), seed=seed, **k)


def amazon(n, seed, weapon='axe', shield='pelta', greek=False, **k):
    r = r_(seed); left = isinstance(n, str) and n.endswith('_l'); c = pick(r, [RED, OCHRE, BLUE, WINE, WHITE, GREEN]); under = pick(r, ['#e6d2a6', WHITE, '#d9b48a']); p = pick(r, ['zigzag', 'zigzag', 'stars', 'check', 'stripe']); g = []
    if weapon == 'bow': g.append(('bow', dict(drawn=1 if 'bow' in str(n) else 0, arrow='bow' in str(n))))
    elif weapon == 'spear': g.append(('spear', dict(length=1.18)))
    elif weapon == 'sword': g.append(('sword',))
    elif weapon == 'axe': g.append(('axe', dict(double=bool(r.uniform() < .4), grip=.26)))
    if shield: g.append((shield, dict(face=face(None, left), **(dict(colour=pick(r, [OCHRE, RED, WHITE]), dev=pick(r, [BLACK, WINE]), device=pick(r, ['star', 'snake', 'whirl', 'crescent'])) if shield == 'pelta' else dict(colour=pick(r, [RED, OCHRE, BLACK]), device=pick(r, SIGNS))))))
    o = dict(kind='woman', pose=pose(n, r), dress=[('chiton', c, dict(hem=.40, pat=pick(r, ['band dots', 'band stars', 'line lines', 'band']), c1=OCHRE if c not in (OCHRE,) else RED, c2=WHITE, count=20))], seed=seed, gear=g + k.pop('gear', []), feet=pick(r, ['boots', '#8a4a2a', 'boots']), **k)
    if greek: o['head'] = ('attic', dict(plume=pick(r, [RED, WHITE, BLACK]))); o['armour'] = dict(colour=WHITE, scales=True); o['feet'] = 'sandals'
    else: o['trousers'] = (under, p); o['sleeves'] = (under, p); o['head'] = ('tiara', dict(colour=pick(r, [OCHRE, RED, '#e6d2a6', BLUE]), plume=pick(r, [RED, BLACK])))
    return o


def woman(n, seed, under=None, over=None, hair='bun', veil=None, peplos=False, **k):
    r = r_(seed); u = under or pick(r, [CREAM, WHITE, '#e6c9a4', OCHRE, ROSE]); d = [('chiton', u, dict(hem=.035, pat=pick(r, ['line', 'line lines', 'wave', 'dots line']), c1=pick(r, [RED, WINE, BLUE]), c2=RED, count=30))]
    if peplos: d = [('chiton', u, dict(hem=.035, pat=pick(r, ['band', 'key', 'wave']), c1=pick(r, [RED, WINE, BLUE]), c2=OCHRE, count=24, belt=True)), ('overfold', u, dict(pat='line', c1=RED))]
    elif over is not False: d.append(('himation', over or pick(r, [RED, WINE, BLUE, OCHRE, GREEN]), dict(pat=pick(r, ['band', 'band teeth', 'line lines']), c1=pick(r, [OCHRE, WHITE]), c2=RED)))
    return dict(kind=k.pop('kind', 'woman'), pose=pose(n, r), dress=d, hair_=hair, band=k.pop('band', pick(r, [RED, OCHRE, WHITE])), feet='sandals', seed=seed, **k)


def elder(n, seed, cloak=None, tint='#d8d0c0', beard=.034, gear=None, **k):
    r = r_(seed); return dict(kind='elder', pose=pose(n, r), dress=[('himation', cloak or pick(r, [WHITE, CREAM, RED, WINE, OCHRE]), dict(pat=pick(r, ['band', 'line lines', 'line']), c1=pick(r, [RED, WINE, BLUE]), c2=OCHRE))], hair_='short', beard_=beard, tint=tint, feet='sandals', gear=gear if gear is not None else [('staff', {})], seed=seed, **k)


def youth(n, seed, cloak=None, kind='youth', gear=(), chiton=None, **k):
    r = r_(seed); d = [('chiton', chiton, dict(hem=.42, pat='line', c1=RED))] if chiton else []
    return dict(kind=kind, pose=pose(n, r), dress=d + ([('himation' if k.pop('long', False) else 'chlamys', cloak or pick(r, [RED, WINE, BLUE, OCHRE]), dict(pat='line', c1=pick(r, [OCHRE, WHITE])))] if cloak is not False else []), hair_=k.pop('hair_', 'short'), gear=list(gear), feet=k.pop('feet', 'sandals'), seed=seed, **k)


# ---------------------------------------------------------------- gods, heroes and their company
IVY, LAUREL = dict(c='#4f7a4c', leaves=1), dict(c='#5f7f57', leaves=1)


def dionysos(n, seed, cup='kantharos', young=False, gear=(), **k):
    r = r_(seed); c = pick(r, [WINE, RED, BLUE]); long = [('chiton', pick(r, [WHITE, OCHRE, CREAM]), dict(hem=.05, pat='line lines', c1=RED, count=30)), ('himation', c, dict(pat='band stars', c1=OCHRE))]
    return dict(kind='youth' if young else 'man', pose=pose(n, r), dress=k.pop('dress', long), hair_='long', beard_=None if young else .036, band=IVY, feet='boots', gear=[('staff', dict(knob='thyrsos', s=k.pop('staff', 'L'), aim=k.pop('aim', (80, 8)), length=1.0, grip=.62))] + ([('held', dict(kind=cup, s='R'))] if cup else []) + list(gear), seed=seed, **k)


def satyr(n, seed, gear=(), **k):
    r = r_(seed); return dict(kind='man', pose=pose(n, r), hair_=pick(r, ['short', 'long']), beard_=pick(r, [.026, .032]), band=IVY if r.uniform() < .6 else None, gear=[('grown', {})] + list(gear), skin='#ad6538', tint=pick(r, ['#33201a', '#5a3320']), seed=seed, **k)


def maenad(n, seed, gear=None, dress=None, **k):
    r = r_(seed); c = dress or pick(r, [WHITE, OCHRE, ROSE, CREAM, RED]); return dict(kind='woman', pose=pose(n, r), dress=[('chiton', c, dict(hem=.05, pat=pick(r, ['line lines', 'dots line', 'band', 'stars line']), c1=RED if c != RED else OCHRE, c2=WINE, count=32, lead=40, settle=60, blow=k.pop('blow', (-1.3, 0, .25))))], hair_=pick(r, ['loose', 'loose', 'bun']), band=IVY, gear=[('staff', dict(knob='thyrsos', length=.95, grip=.55))] if gear is None else list(gear), seed=seed, **k)


def athena(n, seed, shield=False, **k):
    g = [('aegis', {}), ('spear', dict(length=1.32, grip=.6, **({} if 'aim' not in k else dict(aim=k.pop('aim')))))] + ([('shield', dict(face=(-8, 36), colour=BLACK, device='gorgon', dev=OCHRE, rim=OCHRE))] if shield else [])
    return dict(kind='woman', pose=pose(n), dress=[('chiton', k.pop('c', RED), dict(hem=.035, pat='key', c1=OCHRE, c2=WHITE, count=26))], head=('attic', dict(plume=k.pop('plume', BLUE))), hair_='long', gear=g + k.pop('gear', []), feet='sandals', seed=seed, **k)


def herakles(n, seed, weapon='club', **k):
    g = [('lionskin', {})] + ([(weapon, {})] if weapon else []); return dict(kind='man', pose=pose(n), dress=[('chiton', k.pop('c', WHITE), dict(hem=.42, pat='line', c1=RED))], beard_=.026, gear=g + k.pop('gear', []), seed=seed, **k)


def nike(n, seed, gear=(), c=WHITE, **k): return dict(kind='woman', pose=pose(n), dress=[('chiton', c, dict(hem=.03, pat='line lines', c1=RED, c2=OCHRE, count=32, blow=k.pop('blow', (-8, -2, 0))))], hair_='bun', band=OCHRE, gear=[('wings', {})] + list(gear), seed=seed, **k)


def king(n, seed, c=WINE, tint='#5a4a3a', knob='sceptre', s='L', **k): return dict(kind='elder', pose=pose(n), dress=[('chiton', WHITE, dict(hem=.06, pat='line lines', c1=RED)), ('himation', c, dict(pat='band key', c1=OCHRE, c2=WHITE))], hair_='long', beard_=.040, tint=tint, band=OCHRE, feet='sandals', gear=[('staff', dict(knob=knob, s=s, length=1.05, grip=.6, aim=(86, 6)))] + k.pop('gear', []), seed=seed, **k)


def lapith(n, seed, weapon='sword', cloak=None, chiton=None, gear=(), **k):
    r = r_(seed); g = [(weapon, {})] if weapon in ('sword', 'club', 'axe') else [('spear', dict(length=1.15))] if weapon == 'spear' else []
    return dict(kind=pick(r, ['youth', 'man', 'youth']), pose=pose(n, r), dress=([('chiton', chiton, dict(hem=.42, pat='line', c1=RED if chiton != RED else OCHRE))] if chiton else []) + [('chlamys', cloak or pick(r, [RED, WINE, BLUE, OCHRE]), dict(pat='line', c1=OCHRE, blow=(-6, 1, 0)))], hair_='short', band=pick(r, [None, RED, OCHRE]), gear=g + list(gear), seed=seed, **k)


def horseman(n, seed, weapon='club', gear=(), **k):
    r = r_(seed); return dict(kind='man', pose=pose(n, r), hair_=pick(r, ['long', 'loose']), beard_=pick(r, [.034, .040]), tint=pick(r, ['#33201a', '#6a3a20', '#8a7a68']), skin=pick(r, ['#a5623a', '#b06c40']), gear=([(weapon, {})] if weapon else []) + list(gear), seed=seed, bare=True, **k)
