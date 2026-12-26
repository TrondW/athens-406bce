#!/usr/bin/env python3.11
"""The hair and the stubble of Lykos, hair by hair, grown on his own head.   python3.11 pipeline/build_hero_hair.py
generated/people/hero-head.bin (regions, directions, shape) -> generated/people/hero-hair.bin, read by src/game/hero-hair.js

How it grows, after the owner's pictures of him (they stay outside the repository; HERO_PICTURES says where):
  1. Hairs of the pictures. hero_hair_trace.py follows some 7,500 hairs through the five pictures and lays them round his head,
     each point as light or dark as it was there. The tufts of his outline are followed one by one.
     The forelock is laid by hand, lock by lock, after the front picture and the two half ones (FORELOCK in hero_hair_locks.py), and so
     are the flicks over the brow, the sideburns and the long strands at the nape. No other hair grows where the forelock does: its locks carry the
     fringe alone, and one sees skin between them.
  2. What no picture shows: tufts on the top of the head, where every lens looked along it, and the side behind the left ear.
  3. Under them short dense hair, most of it where the pictures left little, so that no gap goes down to the skin.
  4. Loose hairs, down along the hairline, the sideburn, the short hairs round the ears: so the hair begins nowhere.
No hair but the loose ones stands farther out than his outline in any of the pictures; no hair is bent like a wire.
What is drawn is a ribbon about half a millimetre wide for every one of these hairs: some four to nine real ones.

Stubble: single short hairs, as thick as the pictures show them at each place, each held by three points of the head, so that
it goes along when he speaks.

FORMAT  u32 length of the JSON, JSON, arrays (as hero-head.bin). JSON: strands, points, locks, origin, scale, beard, slots, head {points}
arrays
  at       i16x3 per point of a strand: x scale + origin, metres in the rest pose. Strands lie inside first, outside last
  tone     u1 per point of a strand: how light the hair is there in the pictures: its tuft in the upper four bits, itself beside the tuft in the lower
  look     u1x4 per strand: rank (the first ones to stay when he is far away, 0 to 255), width (255 = 1 mm), tone, looseness
  lock     u2 per strand: the strand of hairs it sticks to when wet (runs over all locks)
  root     u2x3, share u1x2 per strand: the corners of the triangle of the head it stands on, and the first two shares
  chin     u2x3, chinShare u1x2, chinWay i1x3, chinLook u1x4 (length 255 = 5 mm, width 255 = .2 mm, tone, rank) per hair of the beard
  slot     u2: points of the head whose movement the stubble follows;  chinSlot u2x3, chinHold u1x2: three of them for each hair, shares"""
import json, os, struct, sys
import numpy as np
import scipy.ndimage as nd
from scipy.spatial import cKDTree
from scipy.interpolate import CubicSpline
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hero_head_look as L
import hero_hair_locks as H
np.seterr(all='ignore'); ROOT = L.ROOT; OUT = ROOT + '/generated/people/hero-hair.bin'; TONE = .8; rng = np.random.default_rng(406)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12); smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, t: a + (b - a) * t
P = L.P + L.O; N = unit(L.N); a = L.a; mark = {k: P[v] for k, v in L.m['marks'].items()}
near = next(t for t in L.m['tiers'] if t['name'] == 'near')['parts'][0]; T = a['index'][near['start']:near['start'] + near['count']].reshape(-1, 3).astype(int); mid = next(t for t in L.m['tiers'] if t['name'] == 'middle')['parts'][0]; TM = a['index'][mid['start']:mid['start'] + mid['count']].reshape(-1, 3).astype(int)
SCALP, BEARD, BROW, LIP = (a[k] / 255. for k in ('scalp', 'beard', 'brow', 'lip'))
POINTS = 9; SEEN = 7650; UNDER = 2450; LOOSE = 260; RIM = 400; WISPS = 84; LOCKS_MANY = 2.3; DOWN = 1300; BURN = 480; ROUND = 700; TEMPLE = 520; STUBBLE = 17500

# ---- the skull without its ears, as many points with their normals ----
ears = [(mark['earTop' + s] + mark['earLobe' + s]) / 2 for s in 'LR']; isear = np.min([np.linalg.norm((P - e) / [.030, .040, .032], axis=1) for e in ears], axis=0) < 1; isear &= np.abs(P[:, 0]) > .0745
def scatter(tri, weight, n, r=rng):
    """n points, evenly spread over the triangles by area times weight: corners, shares"""
    e = np.linalg.norm(np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]), axis=1) / 2; k = e * weight[tri].mean(1); i = r.choice(len(tri), n, p=k / k.sum()); u = r.random((n, 2)); u = np.where(u.sum(1, keepdims=True) > 1, 1 - u, u); w = np.c_[1 - u.sum(1), u]
    keep = r.random(n) < (w * weight[tri[i]]).sum(1) / np.maximum(weight[tri[i]].max(1), 1e-6) ; return tri[i][keep], w[keep]
at = lambda c, w, V=P: np.einsum('ij,ijk->ik', w, V[c])
c_, w_ = scatter(T, np.where(isear, 0, 1) * (P[:, 1] > 1.56) + 1e-9, 90000); SK = at(c_, w_); SN = unit(at(c_, w_, N)); outer = np.sum(SN * unit(SK - [0, 1.70, .01]), 1) > .25; SK, SN = SK[outer], SN[outer]; skull = cKDTree(SK)
def skin(q, k=10):
    """nearest place on the skull, the normal there, height over it"""
    d, i = skull.query(q, k=k, workers=4); w = 1 / (d + .0012) ** 2; w /= w.sum(1, keepdims=True); n = unit((SN[i] * w[..., None]).sum(1)); c = (SK[i] * w[..., None]).sum(1); return c, n, np.sum((q - c) * n, 1)
# The ear itself, without the skin above and behind it.
flap = isear & (np.abs(skin(P, 6)[2]) > .0018) & (P[:, 1] < mark['earTopL'][1] + .0025)
head = cKDTree(P[np.unique(T)]); HN = N[np.unique(T)]; HE = flap[np.unique(T)]

# ---- how the hair is at a place: read off the pictures ----
# place on his left side (x>0) or in the middle; height of the hair mm; length mm; width of a lock mm; how far locks turn from the way, degrees; how steep it leaves the skin
PLACES = [((0, 1.752, .108), 7.5, 27, 8.0, 24, .45), ((.035, 1.750, .105), 7, 25, 8.0, 24, .45), ((.055, 1.735, .086), 5.5, 19, 6.5, 14, .40), ((0, 1.772, .101), 13, 38, 11, 30, .9), ((.035, 1.770, .094), 12, 36, 11, 30, .85), ((0, 1.785, .092), 17, 47, 12, 34, 1.25), ((.035, 1.785, .080), 16, 45, 12, 34, 1.1), ((.048, 1.765, .078), 12, 36, 10, 24, .8),
    ((0, 1.807, .035), 17, 58, 14, 40, 1.1), ((.040, 1.796, .035), 16.5, 54, 14, 38, 1.0), ((0, 1.803, -.015), 16.5, 56, 13, 36, 1.0), ((.040, 1.790, -.015), 15.5, 52, 13, 34, .9), ((0, 1.785, -.050), 15, 52, 12.5, 30, .85),
    ((.066, 1.755, .040), 12, 42, 11, 24, .65), ((.070, 1.745, -.010), 12., 46, 11, 22, .65), ((.060, 1.745, -.045), 14, 48, 11, 22, .6), ((0, 1.745, -.074), 14.5, 50, 11, 22, .6), ((.068, 1.725, .058), 6, 20, 6.5, 12, .42),
    ((.078, 1.712, .030), 6.5, 27, 8, 15, .5), ((.080, 1.710, 0), 7, 33, 9, 16, .5), ((.070, 1.700, -.040), 10, 42, 10, 18, .5), ((0, 1.700, -.080), 13, 48, 10, 19, .5), ((.040, 1.700, -.070), 13, 46, 10, 19, .5),
    ((.074, 1.685, .048), 3., 12, 5, 9, .36), ((.073, 1.662, .044), 2.6, 9, 4, 9, .30), ((.066, 1.670, -.025), 6.5, 30, 8, 14, .45), ((.050, 1.655, -.050), 10, 36, 8.5, 16, .45), ((0, 1.655, -.068), 11, 38, 8.5, 17, .45), ((.055, 1.630, -.030), 4.5, 20, 6, 13, .36),
    ((.035, 1.628, -.048), 7, 27, 7, 15, .38), ((0, 1.630, -.056), 8, 29, 7, 15, .38), ((0, 1.612, -.050), 4, 17, 5.5, 14, .32), ((.040, 1.612, -.040), 3.4, 15, 5.5, 14, .32)]
PA = np.array([p for p, *_ in PLACES] + [(-p[0], p[1], p[2]) for p, *_ in PLACES if p[0] > 0]); PV = np.array([v for _, *v in PLACES] + [v for p, *v in PLACES if p[0] > 0], float)
def habit(q): d2 = ((q[:, None] - PA) ** 2).sum(-1); w = 1 / (d2 + .00004) ** 2; w /= w.sum(1, keepdims=True); return (w @ PV).T * np.array([1e-3, 1e-3, 1e-3, np.pi / 180, 1])[:, None]
CROWN = SK[skull.query([-.024, 1.785, -.052])[1]]
def way(c, n):
    """which way the hair lies on the skin at c"""
    x, y, z = c.T; from_ = c - CROWN; r = np.linalg.norm(from_, axis=1); radial = unit(from_) + .55 * np.exp(-(r / .030) ** 2)[:, None] * unit(np.cross(n, from_)) + np.outer(smooth(-.03, .05, z), [0, 0, .55])
    down = np.c_[-.10 * np.sign(x) * smooth(.0, .05, np.abs(x)) * smooth(-.02, -.05, z) - .10 * smooth(-.03, -.07, z), np.full(len(c), -1.), .30 * smooth(.012, .045, z) * smooth(1.68, 1.73, y) * (1 - .6 * smooth(.050, .075, z)) - .22 * smooth(.02, -.03, z) * smooth(.045, .07, np.abs(x)) + .10 * smooth(-.05, -.07, z)]
    top = smooth(1.735, 1.785, y); brow = smooth(.085, .108, z) * smooth(.075, .05, np.abs(x)); d = unit(radial) * top[:, None] + unit(down) * (1 - top)[:, None] + brow[:, None] * np.c_[.30 * x / .05 + .22, np.full(len(c), -.05), np.full(len(c), .35)]
    return unit(d - n * np.sum(d * n, 1, keepdims=True))
def turned(v, n, angle): c, s = np.cos(angle)[:, None], np.sin(angle)[:, None]; return v * c + np.cross(n, v) * s
def march(root, normal, length, high, angle, bend, steep, steps=26, wander=0., flick=0.):
    """pushes curves over the head; gives (curves, steps, 3)"""
    q = root.copy(); d = None; line = [q.copy()]; ds = length / (steps - 1)
    for k in range(1, steps):
        s = k / (steps - 1); c, n, h = skin(q); t = turned(way(c, n), n, angle + bend * (s - .35) + wander * np.sin(2.2 * np.pi * s + 7 * angle)); goal = high * (1 - np.exp(-4.6 * s * length / .030)) * (1 + flick * smooth(.6, 1, s)); v = np.clip((goal - h) / .0075, -1.1, 1.6)
        # Beyond the hairline no skin holds the hair: it goes on forward and falls by its own weight.
        open_ = .85 * smooth(.006, .012, high) * smooth(.100, .114, q[:, 2]) * smooth(1.735, 1.755, q[:, 1]) * smooth(.062, .045, np.abs(q[:, 0])); t = unit(t * (1 - open_)[:, None] + open_[:, None] * turned(np.tile([0., -.62, .62], (len(q), 1)), np.tile([0., 1., 0.], (len(q), 1)), angle * .8)); v = v * (1 - .8 * open_)
        want = unit(t + n * (v + steep * np.exp(-s * length / .006))[:, None]); d = unit(normal * steep[:, None] + t) if d is None else unit(d * .58 + want * .42); q = q + d * ds[:, None]; c, n, h = skin(q); q += n * np.maximum(.0005 - h, 0)[:, None]; line.append(q.copy())
    return np.stack(line, 1)

# ---- the hairs that the pictures show (hero_hair_trace.py) ----
import hero_hair_trace as X_
mids = P[T].mean(1); FACE = T[(SCALP[T].max(1) < .25) & ((mids[:, 1] < 1.712) & (mids[:, 2] > .045) | (mids[:, 1] < 1.660) & (mids[:, 2] > .005) | (mids[:, 1] < 1.670) & (mids[:, 2] > .036))]
VIEW = [X_.look(X_.View(k), P, FACE) for k in X_.VIEWS]; nodes, NC, NN_, NH = X_.shell(VIEW, SK, SN, lambda c: habit(c)[0])
def tall(q): d, i = nodes.query(q, k=6, workers=4); w = 1 / (d + .001) ** 2; return (NH[i] * w).sum(1) / w.sum(1)
for v in VIEW: X_.depth(v, SK, SN, tall, skin)
v = VIEW[-1]; q = np.array([341., 245.]); CROWN = skin((v.eye + v.ray(q) * v.read(v.z, q[None])[0])[None])[0][0]; print('whorl', CROWN.round(4))     # where the back view shows it
allp = cKDTree(P); scalp_at = lambda c: SCALP[allp.query(c)[1]]
seen, light, tufts, of = X_.grow(VIEW, SK, SN, skin, tall, scalp_at, habit, SEEN, rng); print('hairs out of the pictures', len(seen), np.bincount(of))
# Behind his left ear no picture shows him: there lies what lies on the right, turned over and moved, so that nobody sees it twice.
m_ = seen.mean(1); right_ = np.where((m_[:, 0] < -.012) & (m_[:, 2] < .012))[0]; other = X_.other_side(seen[right_], skin, tall, None, rng); mo = other[:, 8:].mean(1); cm, nm, _ = skin(mo); take = (X_.how_seen(VIEW, mo, nm) < .40) & (mo[:, 2] < .02) & (mo[:, 1] < 1.752) & (mo[:, 0] > -.01); other = other[take]; print('laid over from the other side', len(other))
edge, efine, etuft = X_.rim(VIEW, SK, SN, skin, tall, scalp_at, RIM, rng); print('tufts in the outline', len(edge))
allseen = np.concatenate([seen, other]); fine = np.concatenate([light, light[right_][take] + .06 * rng.normal(0, 1, (take.sum(), 1))]); tuft = np.concatenate([tufts, tufts[right_][take]])

# ---- between and under them the hair lies as they do ----
fp = skin(allseen[:, 6::3].reshape(-1, 3))[0]; ft = unit(np.gradient(allseen, axis=1))[:, 6::3].reshape(-1, 3); field = cKDTree(fp); base_way = way
def way(c, n): d, i = field.query(c, k=30, workers=4); w = np.exp(-(d / .007) ** 2); t = (ft[i] * w[..., None]).sum(1); t -= n * np.sum(t * n, 1, keepdims=True); sure = np.minimum(1, np.linalg.norm(t, axis=1, keepdims=True) / 4); return unit(base_way(c, n) * (1 - .85 * sure) + unit(t) * 1.4 * sure)
inside = (np.abs(P[:, 0]) < .045) & (P[:, 1] < 1.70) & (P[:, 2] > -.035); W = np.where(isear | inside, 0, SCALP); STEP = X_.STEPS
# The top of his head: every lens looked along it. Tufts of a finger's breadth, each with its own turn, some of them standing up.
fold = np.where((SCALP > .5) & ~isear & (P[:, 1] > 1.742) & ((P[:, 2] < .070) | (P[:, 1] > 1.775)), 1 - smooth(.27, .40, X_.how_seen(VIEW, P + N * tall(P)[:, None], N)), 0); ct, wt = scatter(T, fold + 1e-9, 4000); cand = at(ct, wt); taken = []
for i in range(len(cand)):
    if not taken or np.min(np.linalg.norm(cand[taken] - cand[i], axis=1)) > .0070: taken.append(i)
R0 = cand[taken]; RN = unit(at(ct, wt, N))[taken]; m = len(taken); slow = np.sin(R0 @ np.array([41., 57, 37]) + 1.3) * .5 + np.sin(R0 @ np.array([-63., 29, 51]) + .4) * .5; stand = rng.random(m) < .34
F = march(R0, RN, rng.uniform(.032, .052, m), tall(R0) * np.where(stand, rng.uniform(1.0, 1.4, m), rng.uniform(.58, .90, m)), .38 * slow + rng.normal(0, .24, m), rng.normal(0, .38, m), np.full(m, .9), steps=STEP, wander=.07 * rng.normal(0, 1, m), flick=np.where(stand, rng.uniform(.35, .85, m), rng.uniform(-.3, .1, m)))
FT = unit(np.gradient(F, axis=1)); fc, fn, _ = (v.reshape(m, STEP, -1) for v in skin(F.reshape(-1, 3))); FB = unit(np.cross(fn, FT)); FN = np.cross(FT, FB); MANY = 24; j = j_top = np.repeat(np.arange(m), MANY); u = np.linspace(0, 1, STEP)[None]; side = rng.uniform(-1, 1, len(j)); part = np.clip(np.floor((side + 1) * 1.5), 0, 2) - 1; wide_ = rng.uniform(.0034, .0054, m)[j]
aim = (part * .42 + rng.normal(0, .16, len(j)))[:, None]; over_ = mix(side[:, None], aim, smooth(.15, .95, u)) * mix(1, .75, smooth(.4, 1, u)); top_ = F[j] + FB[j] * (over_ * wide_[:, None])[..., None] + FN[j] * (rng.normal(0, .0009, (len(j), 1)) + .0012 * (1 - side[:, None] ** 2) + rng.normal(0, .0011, (len(j), 1)) * smooth(.3, 1, u))[..., None]
top_ = X_.along(top_, 60)[:, :, :]; cutat = rng.uniform(.66, 1, len(j)); top_ = np.stack([np.stack([np.interp(np.linspace(0, e, STEP), np.linspace(0, 1, 60), h[:, k]) for k in range(3)], 1) for h, e in zip(top_, cutat)]) if len(j) else np.zeros((0, STEP, 3))
ttop = (rng.normal(0, .20, m)[j] + .16 - .42 * np.abs(side) ** 1.6)[:, None] * np.ones((1, STEP)); ftop = ttop + rng.normal(0, .20, (len(j), 1)) + .10 * smooth(.5, 1, u) - .30 * smooth(.35, .05, u); print('tufts on top', m, 'hairs', len(j))
# Under all of it short dense hair, so that no gap goes down to the skin: most of it where the pictures left little.
lies = cKDTree(skin(np.concatenate([allseen, top_])[:, 1::3].reshape(-1, 3))[0]); cp, np_, _ = skin(P); down8 = cp + way(cp, np_) * .006; near_, _ = lies.query(down8, k=60, distance_upper_bound=.012, workers=4); amount = np.exp(-(np.where(np.isfinite(near_), near_, 1) / .0042) ** 2).sum(1)
usual = np.median(amount[W > .8]); thin = smooth(.60 * usual, .12 * usual, amount); print('hair over a place, middle', usual.round(1), 'thin', (thin[W > .8] > .5).mean().round(3))
_, _, off_ = skin(P, 6); to_ear = np.where(np.abs(P[:, 0]) > .055, cKDTree(P[flap]).query(P)[0], 9); topz = mark['earTopL'][2]; round_ear = ~flap & (np.abs(off_) < .0018) & (to_ear < .014) & ((P[:, 1] > 1.6865) & (P[:, 2] < topz + .018) | (P[:, 2] < topz - .010) & (P[:, 1] > 1.650)); print('points of the skin round the ears', round_ear.sum()); cu, wu = scatter(T, W ** .8 * (P[:, 1] > 1.60) * (.32 + thin), int(UNDER * 1.4)); cu, wu = cu[:UNDER], wu[:UNDER]; ru, nu = at(cu, wu), unit(at(cu, wu, N)); hh, ll, ww, tt, uu = habit(ru); k_ = len(ru); high_ = tall(ru)
under_ = march(ru, nu, ll * rng.uniform(.5, .85, k_), high_ * rng.uniform(.22, .66, k_), tt * rng.normal(0, .8, k_), rng.normal(0, .7, k_), uu, steps=STEP, wander=.15 * rng.normal(0, 1, k_)); tunder = np.full((k_, STEP), -.22) + rng.normal(0, .10, (k_, 1)); funder = tunder + rng.normal(0, .14, (k_, 1))
# Loose hairs that belong to nothing.
ci, wi = scatter(T, W * (tall(P) > .0065), LOOSE * 2); ci, wi = ci[:LOOSE], wi[:LOOSE]; ri, ni = at(ci, wi), unit(at(ci, wi, N)); hh, ll, ww, tt, uu = habit(ri); k_ = len(ri)
stray = march(ri, ni, ll * rng.uniform(.7, 1.1, k_), tall(ri) * rng.uniform(.95, 1.32, k_), tt * rng.normal(0, 1.5, k_), rng.normal(0, 1.4, k_), uu * 1.3, steps=STEP, wander=.5 * rng.normal(0, 1, k_), flick=rng.uniform(-.4, .7, k_)); tstray = np.full((k_, STEP), .05); fstray = tstray + rng.normal(0, .25, (k_, 1))
# Broken tufts and loose hairs that stand out of the round of his head, as in every one of the pictures: single ones all over crown, sides, back and the corner of the forehead.
cw, ww_ = scatter(T, np.where(isear | inside, 0, SCALP) * smooth(.0045, .0075, tall(P)) * smooth(1.70, 1.74, P[:, 1]) * np.where((P[:, 2] > .062) & (P[:, 1] < 1.785) & (np.abs(P[:, 0]) < .042), 0, 1) * (1 + 1.2 * smooth(1.74, 1.78, P[:, 1])) + 1e-9, 4000); cand = at(cw, ww_); taken = []
for i in range(len(cand)):
    if len(taken) < WISPS and (not taken or np.min(np.linalg.norm(cand[taken] - cand[i], axis=1)) > .0150): taken.append(i)
W0 = cand[taken]; WN = unit(at(cw, ww_, N))[taken]; m = len(taken); big = rng.random(m); WH = march(W0, WN, rng.uniform(.032, .052, m), tall(W0) * rng.uniform(1.20, 1.70, m), rng.normal(0, .55, m), rng.normal(0, .8, m), np.full(m, 1.1), steps=STEP, wander=.25 * rng.normal(0, 1, m), flick=rng.uniform(.7, 1.6, m))
WT = unit(np.gradient(WH, axis=1)); wc, wn, _ = (v.reshape(m, STEP, -1) for v in skin(WH.reshape(-1, 3))); WB = unit(np.cross(wn, WT)); WU = np.cross(WT, WB); j = j_wisp = np.repeat(np.arange(m), np.where(big > .30, 14, 3)); u = np.linspace(0, 1, STEP)[None]; k_ = len(j); side = rng.normal(0, .5, k_); aim = np.round(side * 1.3) * .5 + rng.normal(0, .22, k_)
wisp = WH[j] + WB[j] * ((side[:, None] * (1 - smooth(.2, 1, u)) + aim[:, None] * smooth(.2, 1, u)) * rng.uniform(.0030, .0046, m)[j][:, None])[..., None] + WU[j] * (rng.normal(0, .0007, (k_, 1)) + rng.normal(0, .0016, (k_, 1)) * smooth(.35, 1, u))[..., None]
wisp = X_.along(wisp, 60); wisp = np.stack([np.stack([np.interp(np.linspace(0, e, STEP), np.linspace(0, 1, 60), h[:, k]) for k in range(3)], 1) for h, e in zip(wisp, rng.uniform(.72, 1, k_))]); reach_w = np.where(big > .30, rng.uniform(.0060, .0150, m), rng.uniform(.009, .016, m)) * np.where((W0[:, 1] < 1.735) & (np.abs(W0[:, 0]) > .055), .62, 1); reach_w = reach_w[j]; twisp = (rng.normal(-.04, .10, m)[j])[:, None] * np.ones((1, STEP)); fwisp = twisp + rng.normal(0, .16, (k_, 1)); print('tufts that stand out', m, 'hairs', k_)
# Loops and flicks that stand off in the pictures, and the single curved hairs on the brow.
byname = {v.name: v for v in VIEW}; which = {deg: byname[k] for k, deg in H.VIEWS.items()}; flick = []
def spline(points, n):
    """one smooth curve through the points, n places evenly along it"""
    d = np.r_[0, np.cumsum(np.maximum(np.linalg.norm(np.diff(points, axis=0), axis=1), 1e-4))]; f = CubicSpline(d, points, bc_type='natural'); fine_ = f(np.linspace(0, d[-1], 160)); r = np.r_[0, np.cumsum(np.linalg.norm(np.diff(fine_, axis=0), axis=1))]; return np.stack([np.interp(np.linspace(0, r[-1], n), r, fine_[:, k]) for k in range(3)], 1)
def from_root(q, back):
    d = unit(q[1] - q[0]); c, nn, h = skin((q[0] - d * back)[None]); return np.vstack([c, q])
for deg, high_f, wide_f, p, off in H.locks():
    if not off: continue
    q, h = X_.drawn(which[deg], p, skin, np.full(len(p), .010)); base = spline(from_root(q, .009), STEP); t_ = unit(np.gradient(base, axis=0)); b_ = unit(np.cross(t_, base - [0, 1.70, .005]))
    for _ in range(int(rng.integers(6, 10))): g = rng.normal(0, .0015); flick.append(X_.along((base + b_ * (g * np.linspace(1.3, .5, STEP) + rng.normal(0, .0012) * np.linspace(0, 1, STEP) ** 2)[:, None] + rng.normal(0, .0005, 3))[None], STEP)[0])
flick = np.array(flick)
# The forelock: every lock over the brow is laid by hand. The line his hair begins at lies under it, in the pictures a finger's breadth higher than the head has it painted.
hairline = lambda x: 1.7575 - .9 * max(abs(x) - .028, 0); single, fsingle, tsingle, wsingle, outsingle = X_.forelock(VIEW, skin, scalp_at, hairline, LOCKS_MANY, rng); print('forelock', len(single))
# Down: along the hairline and beyond it, fine short hairs, fewer and fewer.
hairy = X_.how_seen(VIEW, P + N * tall(P)[:, None], N); rim = cKDTree(P[(SCALP > .6)]); line, _ = rim.query(P); nape = smooth(-.010, -.035, P[:, 2]) * smooth(1.650, 1.632, P[:, 1]); front_ = smooth(.050, .075, P[:, 2]) * smooth(1.71, 1.73, P[:, 1])
bare = tall(P) < .0035; fine_w = np.where(~isear & ~inside & (P[:, 1] > 1.59) & (np.abs(P[:, 0]) < .079) & (SCALP < .85) , np.exp(-(line / mix(.0042, .0085, np.maximum(nape, front_))) ** 2) * (line < mix(.013, .022, nape)) * mix(1, 1.6, nape) * mix(1, .035, front_), 0)
cd, wd = scatter(T, fine_w, DOWN * 3); cd, wd = cd[:DOWN], wd[:DOWN]; rd, nd_ = at(cd, wd), unit(at(cd, wd, N)); hh, ll, ww, tt, uu = habit(rd); k_ = len(rd); down = march(rd, nd_, rng.uniform(.0035, .0095, k_) * mix(1, 1.25, smooth(.06, .09, rd[:, 2])), np.maximum(hh * rng.uniform(.10, .30, k_), .0008), tt * rng.normal(0, 1.5, k_), rng.normal(0, 1., k_), uu * .6, steps=STEP, wander=.25 * rng.normal(0, 1, k_)); tdown = np.full((k_, STEP), -.14) + .10 * (rd[:, 1] < 1.66)[:, None]; fdown = tdown + rng.normal(0, .15, (k_, 1))
# The sideburn: short hairs lying down, fading out into the stubble.
burnw = np.where((np.abs(P[:, 0]) > .055) & (P[:, 2] > .012) & (P[:, 2] < .050) & ~isear, np.where(SCALP > .2, 1, 0) * (.03 + .97 * smooth(1.640, 1.690, P[:, 1]) ** 1.5) * (P[:, 1] > 1.636) * smooth(1.708, 1.695, P[:, 1]), 0); cb0, wb0 = scatter(T, burnw + 1e-9 * (P[:, 1] > 1.6), BURN); rb, nb_ = at(cb0, wb0), unit(at(cb0, wb0, N)); ok_ = burnw[cb0].max(1) > .02; rb, nb_ = rb[ok_], nb_[ok_]; k_ = len(rb)
ce, we = scatter(T, round_ear + 1e-9, 1500); ok_ = round_ear[ce].max(1); ce, we = ce[ok_][:ROUND], we[ok_][:ROUND]; many_burn = k_; rb, nb_ = np.concatenate([rb, at(ce, we)]), np.concatenate([nb_, unit(at(ce, we, N))]); k_ = len(rb)     # and the short ones right down to the ear, above it and behind it
low_ = smooth(1.648, 1.690, rb[:, 1]); burn_ = march(rb, nb_, rng.uniform(.006, .011, k_) * mix(.7, 1.4, low_), rng.uniform(.0010, .0024, k_) * mix(.8, 1.5, low_), rng.normal(0, .16, k_), rng.normal(0, .3, k_), np.full(k_, .3), steps=STEP); tburn = np.full((k_, STEP), .06); tburn[many_burn:] = -.17; fburn = tburn + rng.normal(0, .20, (k_, 1))
# The temples up to the corner of the brow: as far as the head has its scalp painted fine brown hairs lie on it, combed back. Painted skin without a hair on it is a dark patch with a hard edge.
skinny = cKDTree(P[SCALP < .35]).query(P)[0]; temple = np.where(~isear, 1, 0) * smooth(.036, .046, np.abs(P[:, 0])) * smooth(.022, .034, P[:, 2]) * smooth(1.690, 1.700, P[:, 1]) * smooth(1.775, 1.762, P[:, 1]) * smooth(.30, .62, SCALP) * smooth(.034, .016, skinny)
cv_, wv_ = scatter(T, temple + 1e-9, TEMPLE * 3); ok_ = temple[cv_].max(1) > .05; cv_, wv_ = cv_[ok_][:TEMPLE], wv_[ok_][:TEMPLE]; rt_, nt_ = at(cv_, wv_), unit(at(cv_, wv_, N)); k_ = len(rt_); far_in = smooth(.0, .020, at(cv_, wv_, skinny[:, None])[:, 0])
temple_ = march(rt_, nt_, rng.uniform(.010, .017, k_) * mix(.8, 1.7, far_in), rng.uniform(.0010, .0024, k_) * mix(.7, 2.2, far_in), rng.normal(0, .22, k_), rng.normal(0, .5, k_), np.full(k_, .35), steps=STEP, wander=.15 * rng.normal(0, 1, k_)); burn_ = np.concatenate([burn_, temple_]); tburn = np.concatenate([tburn, np.full((k_, STEP), .06) + rng.normal(0, .07, (k_, 1))]); fburn = np.concatenate([fburn, tburn[-k_:] + rng.normal(0, .24, (k_, 1))]); print('on the temples', k_)
print('under', len(under_), 'loose', len(stray), 'flicks', len(flick), 'single', len(single), 'down', len(down), 'sideburn', len(burn_))
KINDS = ('seen', 'top', 'under', 'loose', 'down', 'single', 'burn', 'edge', 'wisp'); parts_ = [(allseen, fine, tuft, 0), (top_, ftop, ttop, 1), (under_, funder, tunder, 2), (np.concatenate([stray, flick]), np.concatenate([fstray, np.full((len(flick), STEP), -.05) + rng.normal(0, .18, (len(flick), 1))]), np.concatenate([tstray, np.full((len(flick), STEP), 0.)]), 3), (down, fdown, tdown, 4), (single, fsingle, tsingle, 5), (burn_, fburn, tburn, 6), (edge, efine, etuft, 7), (wisp, fwisp, twisp, 8)]
X, fine, tuft = (np.concatenate([p[k] for p in parts_]) for k in range(3)); kind = np.concatenate([np.full(len(p[0]), p[3]) for p in parts_]); n = len(X); low0 = tall(X[:, -1])
width = np.select([kind == 0, kind == 1, kind == 2, kind == 3, kind == 4, kind == 5], [rng.uniform(.32, .56, n), rng.uniform(.34, .58, n), rng.uniform(.75, 1.0, n), rng.uniform(.24, .40, n), rng.uniform(.13, .26, n), rng.uniform(.24, .38, n)], rng.uniform(.26, .42, n)); width[kind == 5] = wsingle; isflick = np.zeros(n, bool); isflick[np.where(kind == 3)[0][len(stray):]] = True; width[isflick] = rng.uniform(.26, .40, isflick.sum()); width[kind == 7] = rng.uniform(.34, .56, (kind == 7).sum()); width[kind == 8] = rng.uniform(.38, .58, (kind == 8).sum())
# Where the forelock hangs no other hair is needed, and none may lie on the border: a carpet of short hairs under the locks was the rim of a cap. What begins there goes, what comes in from above ends under the locks;
# only high up, where one looks between the locks into the depth, short hair stays on the scalp.
FRONT = VIEW[0]; assert FRONT.name == 'front'; AREA = np.array([(150, 420), (158, 300), (166, 230), (190, 176), (240, 132), (300, 122), (400, 118), (480, 122), (540, 118), (600, 160), (636, 220), (648, 300), (660, 420)], np.int32)
def before(q):
    """which places lie in the front picture where the forelock is, on this side of his head"""
    m = np.zeros(FRONT.lum.shape, 'u1'); X_.cv2.fillPoly(m, [AREA], 1); xy, _ = FRONT.see(q); return (FRONT.read(m.astype(np.float32), xy) > .5) & (skin(q, 3)[0][:, 2] > .074), xy[:, 1]
in_, low_y = (v.reshape(n, STEP) for v in before(X.reshape(-1, 3))); free_ = np.isin(kind, (5, 6)); base_ = (kind == 2) & (low_y.max(1) < 222); fallen = in_[:, 0] & ~free_ & ~base_; enters = np.where(in_.any(1) & ~free_ & ~base_, np.clip(in_.argmax(1) + rng.integers(0, 4, n), 3, STEP - 1), STEP - 1); print('taken away for the forelock', fallen.sum(), 'ending under it', (enters < STEP - 1).sum())
# What hangs out over brow and temples in thin points is FRINGE. All other hair ends where in the pictures the skin begins.
q = X.reshape(-1, 3); c = skin(q, 6)[0]; bare_ = (scalp_at(c) < .60) & (c[:, 1] > 1.675) & (c[:, 2] > .022); gone = np.zeros(len(q), bool)
for v in VIEW:
    if v.name == 'back': continue
    xy, _ = v.see(q); gone |= bare_ & (np.sum(skin(q, 4)[1] * unit(v.eye - q), 1) > .45) & (v.read(v.solid, xy) < .5)
gone = gone.reshape(n, -1); gone[:, :4] = False; gone[(kind == 5) | (kind == 4) | (kind == 6)] = False; SHORT = np.where(gone.any(1), np.clip(gone.argmax(1) + rng.integers(-3, 3, n), 4, STEP - 1), STEP - 1); SHORT = np.minimum(SHORT, enters) / (STEP - 1)
# Nor does short hair lie along the border on temples and nape: there too it is made of the ends of long ones.
rand_ = np.full(n, 9.)
for v in VIEW:
    d_in = X_.cv2.distanceTransform((v.solid > .5).astype('u1'), X_.cv2.DIST_L2, 5) * 2.45 / v.F; q = X[:, 5::5].reshape(-1, 3); c, nn, _ = skin(q, 4); f_ = np.sum(nn * unit(v.eye - q), 1) > .35; r_ = np.where(f_ & ((c[:, 1] > 1.69) & (c[:, 2] > .020) | (c[:, 1] < 1.650) & (c[:, 2] < 0)), v.read(d_in, v.see(q)[0], 9.), 9.).reshape(n, -1).min(1); rand_ = np.minimum(rand_, r_)
carpet = np.isin(kind, (2, 4)) & (rand_ < rng.uniform(.004, .018, n)) & ((X[:, 0, 1] > 1.66) | (rng.random(n) < smooth(.012, .034, np.abs(X[:, 0, 0])))); print('short hair along the border', carpet.sum())
# Before the ear no light lock runs down, but it is the brown of the rest.
q = X.reshape(-1, 3); dark = smooth(.050, .058, np.abs(q[:, 0])) * smooth(.018, .028, q[:, 2]) * smooth(1.722, 1.706, q[:, 1]); dark[np.repeat(kind == 6, STEP)] = 0; tuft = mix(tuft, np.minimum(tuft, -.04), dark.reshape(n, -1)); fine = mix(fine, np.minimum(fine, .02 + .14 * rng.normal(0, 1, (n, 1))), dark.reshape(n, -1))
# Before the ear and on the temple it lies close.
c, nn, h = skin(X.reshape(-1, 3), 6); q = c; top_h = mix(.0022, .0090, smooth(1.662, 1.712, q[:, 1])); flat_ = smooth(.058, .066, np.abs(q[:, 0])) * smooth(.004, .016, q[:, 2]) * smooth(.070, .058, q[:, 2]); X = (X.reshape(-1, 3) - nn * (np.maximum(h - top_h, 0) * .92 * flat_)[:, None]).reshape(X.shape)

# Behind, where no lens of the pictures but one sees him and the player nearly always does, the light and dark of a hair may not change along it: read point by point out of the picture
# they were short dabs. There the hair lies in locks a finger's breadth wide that run with it from the crown to the nape: each of one quiet tone, darker where it meets the next, drawn together to a point at its end.
def locks_behind(X, fine, tuft, kind, wide=.0105):
    """X and the tones with the locks laid into them; for each hair which lock, how far from its middle (-1 to 1), how much it is behind"""
    from scipy import sparse; r_ = np.random.default_rng(71); q = X.reshape(-1, 3); U, V = np.arctan2(q[:, 0], -q[:, 2]) * .085, q[:, 1]; b = smooth(.034, .008, q[:, 2]) * smooth(1.784, 1.757, V)
    # A line across the hair: a number that stays the same along every hair and grows by a millimetre for a millimetre across.
    nu, nv = 72, 48; gu, gv = (U + .17) / .34 * (nu - 1), (V - 1.572) / .232 * (nv - 1); shape = (n, STEP); du, dv = np.diff(U.reshape(shape), axis=1), np.diff(V.reshape(shape), axis=1); use = (np.isin(kind, (0, 2))[:, None] & (b.reshape(shape)[:, 1:] > .02) & (np.hypot(du, dv) > 1e-6) & (np.hypot(du, dv) < .01)); iu, iv = (np.clip(g.reshape(shape)[:, 1:][use].astype(int), 0, m - 2) for g, m in ((gu, nu), (gv, nv))); l_ = np.hypot(du[use], dv[use]); eu, ev = du[use] / l_, dv[use] / l_; cell = iv * (nu - 1) + iu; m_ = (nu - 1) * (nv - 1); many = np.bincount(cell, l_, m_) + 1e-9
    tt = [nd.gaussian_filter((np.bincount(cell, l_ * k, m_)).reshape(nv - 1, nu - 1), 1.2).ravel() for k in (eu * eu, eu * ev, ev * ev, 1.)]; tt = [k / (tt[3] + 1e-6) for k in tt[:3]]; hu, hv = .34 / (nu - 1), .232 / (nv - 1); node = lambda y, x: y * nu + x; y_, x_ = np.divmod(np.arange(m_), nu - 1); c4 = np.stack([node(y_, x_), node(y_, x_ + 1), node(y_ + 1, x_), node(y_ + 1, x_ + 1)], 1); Gu, Gv = np.array([-1, 1, -1, 1]) / 2 / hu, np.array([-1, -1, 1, 1]) / 2 / hv
    ang = .5 * np.arctan2(2 * tt[1], tt[0] - tt[2]); rows, want = [], []
    for a_, w_, goal in ((np.cos(ang)[:, None] * Gu + np.sin(ang)[:, None] * Gv, 1., 0.), (np.tile(Gu, (m_, 1)), .22, 1.)): rows.append(sparse.csr_matrix((w_ * a_.ravel(), (np.repeat(np.arange(m_), 4), c4.ravel())), (m_, nu * nv))); want.append(np.full(m_, w_ * goal))
    for ax_n in ((1, 0), (0, 1)):
        g_ = np.arange(nu * nv).reshape(nv, nu); a0, a1, a2 = (g_[:-2], g_[1:-1], g_[2:]) if ax_n[0] else (g_[:, :-2], g_[:, 1:-1], g_[:, 2:]); k = a0.size; rows.append(sparse.csr_matrix((np.tile([1., -2., 1.], k) * 60., (np.repeat(np.arange(k), 3), np.stack([a0, a1, a2], 2).ravel())), (k, nu * nv))); want.append(np.zeros(k))
    A_ = sparse.vstack(rows).tocsr(); psi = sparse.linalg.spsolve((A_.T @ A_ + 1e-6 * sparse.eye(nu * nv)).tocsc(), A_.T @ np.concatenate(want)).reshape(nv, nu); read = lambda F: nd.map_coordinates(F, [gv, gu], order=1, mode='nearest'); Y = read(psi); slope = np.clip(read(np.gradient(psi, hu, axis=1)), .45, 2.2)
    # Which lock: by where its lower half lies. Their borders wander, and none runs from top to bottom. At the nape they are broader and fewer: there one sees each of their points against the skin.
    at_ = np.arange(n) * STEP + int(.62 * STEP); wander = lambda v, s, k: np.interp(v, np.linspace(1.56, 1.81, k), r_.normal(0, s, k)); y0 = Y[at_] + wander(V[at_], .0016, 7); nape_ = V[at_] < 1.648; w_ = np.where(nape_, wide * 1.55, wide); k_ = np.floor(y0 / w_).astype(int) + np.where(nape_, 96, 32); K = 128; long_ = r_.uniform(.046, .075, K); phase = r_.random(K); s_ = (1.80 - V[at_]) / long_[k_] + phase[k_]; m0 = np.clip(np.floor(s_), 0, 7).astype(int)
    m0[nape_] = 7; lock_ = k_ * 8 + m0; middle = (np.floor(y0 / w_) + .5) * w_ + r_.normal(0, .0011, K * 8)[lock_] - (y0 - Y[at_]); off = (Y[at_] - middle) / (w_ / 2)
    down_ = np.where(np.repeat(nape_, STEP), (1.668 - V) / .070, (1.80 - V) / np.repeat(long_[k_], STEP) + np.repeat(phase[k_] - m0, STEP)).clip(0, 1.3); bs = b.reshape(shape)[:, int(.62 * STEP)] * np.isin(kind, (0, 1, 2)); pull = np.repeat(np.where(nape_, .84, .74), STEP) * smooth(.22, 1.02, down_) * np.repeat(bs, STEP) * b; th = U / .085; move = np.clip(-(Y - np.repeat(middle, STEP)) * pull / slope, -.0072, .0072); move = nd.gaussian_filter1d(move.reshape(shape), 2.4, axis=1, mode='nearest').ravel()
    _, _, h0 = skin(q, 6); q2 = q + np.stack([np.cos(th), 0 * th, np.sin(th)], 1) * move[:, None]; _, nn2, h2 = skin(q2, 6); X2 = np.where((np.abs(move) > 1e-5)[:, None], q2 + nn2 * (h0 - h2)[:, None], q).reshape(X.shape)
    # The tone: of the lock, of a third of it, of the hair itself; the same from root to tip but for a little more light where the lock turns outward.
    own = np.clip((fine - tuft).mean(1), -.30, .17); base = np.average(tuft[bs > .5]); third = np.floor(Y[at_] / (wide / 3.1)).astype(int); third -= third.min(); tone_ = base + LEVEL + .30 * (tuft.mean(1) - base) + r_.normal(0, .125, K * 8)[lock_] + r_.normal(0, .085, third.max() + 1)[third]; lie = down_.reshape(shape); t_ = tone_[:, None] - .24 * smooth(.40, 1.05, np.abs(off))[:, None] * smooth(.15, .7, lie) + .24 * np.sin(np.pi * np.clip(lie * 1.15 - .08, 0, 1)) ** 1.5 - .08
    # No three locks side by side are all dark by chance: over three centimetres the head behind is of one brown.
    g2 = (np.clip((V[at_] - 1.56) / .004, 0, 61).astype(int), np.clip((U[at_] + .18) / .004, 0, 89).astype(int)); sum_ = np.zeros((62, 90)); many2 = np.zeros((62, 90)); np.add.at(sum_, g2, (t_.mean(1) - base) * bs); np.add.at(many2, g2, bs); t_ = t_ - .85 * (nd.gaussian_filter(sum_, 3.6) / (nd.gaussian_filter(many2, 3.6) + 1e-3))[g2][:, None] + LEVEL
    # Where it comes out of the skin and bends over, a hair lies in the depth: light, these bends were small hooks between the locks.
    t_ = t_ - .30 * smooth(.34, .10, np.linspace(0, 1, STEP))
    # Hairs of the outline and loose ones only take the quiet, not the lock.
    bt = b.reshape(shape) * np.where(np.isin(kind, (0, 1, 2, 3, 7)), 1, 0)[:, None]; print('behind: hairs', int((bs > .5).sum()), 'locks', len(np.unique(lock_[bs > .5])), 'moved mm', np.percentile(np.abs(move[b * np.repeat(bs, STEP) > .5]) * 1e3, [50, 95]).round(1), 'tone before', tuft[bs > .5].std().round(3), 'after', t_[bs > .5].std().round(3)); t2 = mix(tuft, t_, bt); return X2, mix(fine, t2 + own[:, None], bt), t2, lock_, off, bs
LEVEL = .075
X, fine, tuft, LOCK, OFF, BEHIND = locks_behind(X, fine, tuft, kind)
# At the nape the ends lie on the neck. In its middle it runs out dark: a light tuft there stood off like a small tail.
c, nn, h = skin(X.reshape(-1, 3), 6); tail = smooth(1.642, 1.618, c[:, 1]) * smooth(-.020, -.034, c[:, 2]); top_h = mix(.0016, .0085, smooth(1.590, 1.636, c[:, 1])); X = (X.reshape(-1, 3) - nn * (np.maximum(h - top_h, 0) * .92 * smooth(1.650, 1.632, c[:, 1]) * smooth(.004, -.012, c[:, 2]))[:, None]).reshape(X.shape); tail = tail.reshape(n, -1); tuft = mix(tuft, np.minimum(tuft, -.08), tail); fine = mix(fine, np.minimum(fine, .02 + .10 * rng.normal(0, 1, (n, 1))), tail)

# No tuft stands farther out than his outline in any of the pictures, but for the loose hairs and those of the outline itself.
# No tuft is lighter than the lightest in the pictures: a single one on the crown would show as a scratch from five metres off.
fine = np.minimum(fine - tuft, .30); tuft = np.minimum(tuft, np.where(kind == 1, .26, .36)[:, None]); fine = tuft + fine
# The tufts that stand up on the top of his head reach as far as the farthest points of that outline.
stands = np.zeros(n, bool); stands[np.where(kind == 1)[0]] = stand[j_top]; whole_ = (kind == 3) | (kind == 5) | (kind >= 7) | stands; free = np.where(kind == 3, .0045, np.where(kind == 7, .0025, np.where(stands, .0040, 0.))); free[kind == 5] = outsingle; free[np.where(kind == 1)[0]] = np.where(stand, rng.uniform(.0025, .0080, len(stand)), 0)[j_top]; free[kind == 8] = reach_w
for _ in range(3):
    for v in VIEW:
        q = X.reshape(-1, 3); xy, z = v.see(q); s_ = np.where(np.repeat(whole_, STEP), v.read(v.whole.astype(np.float32), xy, -20.), v.read(v.inside.astype(np.float32), xy, -20.)) * z / v.F + np.repeat(free, STEP) - .0002; c, nn, h = skin(q, 6); plane = np.sqrt(np.maximum(1 - np.sum(nn * unit(v.eye - q), 1) ** 2, .16)); far_ = (s_ < 0) & (c[:, 1] > 1.61); X = (q - nn * np.where(far_, np.minimum(-s_ / plane, np.maximum(h - .001, 0)), 0)[:, None]).reshape(X.shape)

# ---- not into the skin, not through the ears; cut where a barber would cut ----
def length_to(X, end):
    """each hair again, but only its first share `end`"""
    k = X.shape[1]; s = np.linspace(0, 1, k)[None] * end[:, None] * (k - 1); i = np.minimum(s.astype(int), k - 2); f = (s - i)[..., None]; j = np.arange(len(X))[:, None]; return X[j, i] * (1 - f) + X[j, i + 1] * f
def clear(X, low):
    c, nn, h = (v.reshape(n, -1, *v.shape[1:]) for v in skin(X.reshape(-1, 3), 6)); X = X + nn * np.maximum(low * smooth(0, .25, np.linspace(0, 1, X.shape[1]))[None] - h, 0)[..., None]; return X, h
X = length_to(X, SHORT); stub = fallen | carpet; X, h = clear(X, .0009); q = X.reshape(-1, 3); topy = np.where(q[:, 0] > 0, mark['earTopL'][1], mark['earTopR'][1]); lob = np.where(q[:, 0] > 0, mark['earLobeL'][1], mark['earLobeR'][1]); ze = mark['earTopL'][2]
cut_ = np.repeat(rng.uniform(-.0035, .005, n), X.shape[1]); d, i = head.query(q, workers=4); touch = HE[i] & ((np.sum((q - head.data[i]) * HN[i], 1) < .0012) | (d < .0015)); over = (np.abs(q[:, 0]) > .066) & (q[:, 1] < topy - cut_) & (q[:, 1] > lob - .01) & np.repeat((np.arange(n) >= len(seen)) & (kind != 6), X.shape[1]) & (np.abs(q[:, 2] - (ze + .005 - .10 * (topy - q[:, 1]))) < .0155 + .25 * cut_)
bad = (touch | over).reshape(n, -1); bad[:, :2] = False; end = np.where(bad.any(1), np.maximum(bad.argmax(1) - 1, 2) / (X.shape[1] - 1), 1.); X = length_to(X, end)
X, h = clear(X, .0007); dead = (np.linalg.norm(X[:, -1] - X[:, 0], axis=1) < .0025) | stub
# What comes down before the ear ends where the sideburn does.
q = X.reshape(-1, 3); low_ = ((np.abs(q[:, 0]) > .055) & (q[:, 2] > .006) & (q[:, 1] < np.repeat(rng.uniform(1.660, 1.674, n), X.shape[1]))).reshape(n, -1); low_[:, :2] = False; low_[(kind == 6) | (kind == 5)] = False; end = np.where(low_.any(1), np.maximum(low_.argmax(1) - 1, 2) / (X.shape[1] - 1), 1.); X = length_to(X, end); dead |= np.linalg.norm(X[:, -1] - X[:, 0], axis=1) < .0025
# The sideburn has no lower line: over the last twelve millimetres one hair after the other ends, down into the stubble. They lie four deep: so most of them end early.
r_ = np.random.default_rng(73); q = X.reshape(-1, 3); burn_end = np.isin(kind, (5, 6)) & (np.abs(X[:, -1, 0]) > .052) & (X[:, -1, 2] > .028) & (X[:, -1, 1] < 1.668); shift = np.repeat(np.where(burn_end, r_.normal(0, .0021, n), 0), X.shape[1]) * smooth(1.676, 1.652, q[:, 1]); _, _, h0 = skin(q, 6); q2 = q + np.c_[0 * shift, 0 * shift, shift]; _, nn, h2 = skin(q2, 6); X = np.where((shift != 0)[:, None], q2 + nn * (h0 - h2)[:, None], q).reshape(X.shape); width[burn_end] *= .8
q = X.reshape(-1, 3); down_to = r_.random(n); down_to = 1.6470 + .0155 * down_to ** .45; low_ = ((np.abs(q[:, 0]) > .052) & (q[:, 2] > .028) & (q[:, 1] < np.repeat(down_to, X.shape[1]))).reshape(n, -1) & np.isin(kind, (5, 6))[:, None]; low_[:, :2] = False; end = np.where(low_.any(1), np.maximum(low_.argmax(1) - 1, 2) / (X.shape[1] - 1), 1.); X = length_to(X, end); print('sideburn hairs that end sooner', low_.any(1).sum())
# At the nape the hair runs out unevenly, some of it lower, none of it in one point.
q = X.reshape(-1, 3); groups = np.random.default_rng(72).random(LOCK.max() + 1); ends_ = 1.5865 + .012 * rng.random(n) ** 1.7; ends_ = mix(ends_, 1.5865 + .010 * groups[LOCK] + .019 * np.clip(np.abs(OFF), 0, 1.4) ** 1.3 + .003 * (ends_ - 1.5865) / .012, BEHIND); low_ = ((q[:, 2] < -.01) & (q[:, 1] < np.repeat(ends_, X.shape[1]))).reshape(n, -1); low_[:, :2] = False; end = np.where(low_.any(1), np.maximum(low_.argmax(1) - 1, 2) / (X.shape[1] - 1), 1.); X = length_to(X, end)
# No single hair in the ear or on the cheek before it.
# A hair of the outline that runs across the hair it lies on is a ladder on his head: it goes, unless it stands out free.
mid_ = X[:, STEP // 2]; way = unit(X[:, -1] - X[:, 0]); lies = np.isin(kind, (0, 1)); near_ = cKDTree(mid_[lies]).query(mid_[kind == 7], k=14)[1]; along_ = np.median(np.abs(np.einsum('ijk,ik->ij', way[lies][near_], way[kind == 7])), 1); across_ = np.zeros(n, bool); across_[kind == 7] = along_ < .72; dead |= across_; print('across the others', across_.sum())
r_ = X[:, 0]; d_ear = cKDTree(P[flap]).query(r_)[0]; ax_ = np.abs(r_[:, 0]) > .058; dead |= (kind == 3) & ~isflick & (r_[:, 1] < 1.70); dead |= (kind == 7) & (np.abs(X[:, :, 0]) > .064).any(1) & (r_[:, 1] < 1.712) & (cKDTree(P[flap]).query(X.reshape(-1, 3))[0].reshape(n, -1).min(1) < .006); dead |= ax_ & (r_[:, 2] > -.006) & (r_[:, 1] < 1.6860) & (r_[:, 2] < .024) | ax_ & (d_ear < .0012) | ax_ & (kind != 6) & (r_[:, 1] < 1.660) & (r_[:, 2] > .0)

# Nor in the shell of the ear: what lies outside the ear as one looks at it from the side (behind it no one sees them).
tri_ = T[isear[T].any(1)]; q = X.reshape(-1, 3); at_ear = np.where((np.abs(q[:, 0]) > .058) & (q[:, 1] > 1.61) & (q[:, 1] < mark['earTopL'][1] - .003) & (np.abs(q[:, 2]) < .05))[0]; before = np.zeros(len(q), bool)
for side_ in (1, -1):
    k = at_ear[q[at_ear, 0] * side_ > 0]; t3 = P[tri_[P[tri_[:, 0], 0] * side_ > 0]]; a_, b_, c3 = t3[:, 0, 1:], t3[:, 1, 1:], t3[:, 2, 1:]; den = (b_ - a_)[:, 0] * (c3 - a_)[:, 1] - (b_ - a_)[:, 1] * (c3 - a_)[:, 0]; den = np.where(np.abs(den) < 1e-14, 1e-14, den); e = q[k][:, None, 1:] - a_[None]
    v_ = (e[..., 0] * (c3 - a_)[:, 1] - e[..., 1] * (c3 - a_)[:, 0]) / den; w_ = ((b_ - a_)[:, 0] * e[..., 1] - (b_ - a_)[:, 1] * e[..., 0]) / den; hit = (v_ >= 0) & (w_ >= 0) & (v_ + w_ <= 1); x_ = (t3[:, 0, 0] + v_ * (t3[:, 1, 0] - t3[:, 0, 0]) + w_ * (t3[:, 2, 0] - t3[:, 0, 0])) * side_
    before[k] = hit.any(1) & (np.where(hit, x_, -1).max(1) < q[k][:, 0] * side_ + .0005)
in_ear = before.reshape(n, -1).any(1) & (kind != 6); print('in the shell of the ear', in_ear.sum()); dead |= in_ear

# ---- nine points on each, evenly; root on a triangle of the head ----
Q = X_.along(np.concatenate([X, fine[..., None], tuft[..., None]], 2), POINTS); Z, fine, tuft = Q[..., :3], Q[..., 3], Q[..., 4]
# No hair is bent like a wire: where one turns by more than 34 degrees from point to point it is drawn smooth.
for _ in range(40):
    d = X_.unit(np.diff(Z, axis=1)); sharp = np.sum(d[:, 1:] * d[:, :-1], 2) < np.cos(np.radians(34)); sharp &= (np.linalg.norm(np.diff(Z, axis=1), axis=2).sum(1) > .006)[:, None]
    Z[:, 1:-1] = np.where(sharp[..., None], .5 * Z[:, 1:-1] + .25 * (Z[:, 2:] + Z[:, :-2]), Z[:, 1:-1])
long2 = np.linalg.norm(np.diff(Z, axis=1), axis=2).sum(1)
def seat(q, tri):
    """each place on its nearest triangle: corners, shares, how far off"""
    _, cand = cKDTree(P[tri].mean(1)).query(q, k=8); k = len(q); best = np.full(k, 1e9); hold = np.zeros((k, 3)); which = np.zeros((k, 3), int)
    for j in range(cand.shape[1]):
        A, B, C_ = (P[tri[cand[:, j], e]] for e in range(3)); e0, e1, e2 = B - A, C_ - A, q - A; d00, d01, d11, d20, d21 = (np.sum(x * y, 1) for x, y in ((e0, e0), (e0, e1), (e1, e1), (e2, e0), (e2, e1))); den = d00 * d11 - d01 ** 2 + 1e-18; v = (d11 * d20 - d01 * d21) / den; w = (d00 * d21 - d01 * d20) / den; b = np.c_[1 - v - w, v, w].clip(0); b /= b.sum(1, keepdims=True); dd = np.linalg.norm(np.einsum('ij,ijk->ik', b, P[tri[cand[:, j]]]) - q, axis=1); g = dd < best; best[g] = dd[g]; hold[g] = b[g]; which[g] = tri[cand[g, j]]
    return which, hold, best
cs, ws, offby = seat(Z[:, 0], T); c, nn, h = skin(Z.reshape(-1, 3)); h = h.reshape(n, -1); out = h[:, POINTS // 2:].mean(1) + .004 * (kind == 3); keep = ~dead & (offby < .0035); seq = np.argsort(out); seq = seq[keep[seq]]; print('off by', np.percentile(offby * 1e3, [50, 95, 100]).round(2))
# Who stays when he goes away: first the hairs one sees, the short dense ones under them last. The wisps and the flicks laid by hand stay longest:
# they are what breaks his outline at the three metres the player sees him from.
key = rng.random(n); key = np.select([kind == 2, kind == 4, kind == 3, kind == 6, kind == 8], [.42 + .58 * key, .55 + .45 * key, .12 + .88 * key, .30 + .70 * key, .40 * key], key); key[(kind == 5) & (free > .0075)] *= .40; rank = np.empty(n); rank[np.argsort(key)] = np.arange(n) / n
# What sticks together when it is wet: hairs that lie side by side and run the same way.
body_ = np.c_[Z[:, 5] / .0065, unit(Z[:, -1] - Z[:, 3]) * 1.3]; lock = cKDTree(body_[rng.permutation(n)[:1700]]).query(body_)[1]
swing = np.clip(smooth(.006, .055, long2) * np.select([kind == 2, kind == 3], [.45, 1.2], .95), 0, 1); print('hairs', len(seq), 'length mm', np.percentile(long2[seq] * 1e3, [2, 25, 50, 75, 98]).round(), 'height mm', np.percentile(h[seq] * 1e3, [5, 50, 90, 99]).round(1), {k: int((kind[seq] == i).sum()) for i, k in enumerate(KINDS)})

if __name__ == '__main__':
    # ---- stubble ----
    dip = .85 * smooth(.014, .007, np.abs(P[:, 0])) * smooth(1.6235, 1.6255, P[:, 1]) * smooth(1.6355, 1.6325, P[:, 1]) * (P[:, 2] > .10); outb = np.maximum(np.where(np.abs(P[:, 0]) < .08, BEARD, 0), dip) * (1 - LIP);  # the groove under the nose has its hairs too
    # Where it stands, thick or thin, the pictures say; it goes on over the edge of the jaw down the upper throat.
    under_jaw = smooth(1.540, 1.552, P[:, 1]) * smooth(1.606, 1.590, P[:, 1]) * smooth(-.004, .012, P[:, 2]) * smooth(.066, .056, np.abs(P[:, 0])); thick = X_.stubble(VIEW, P, N); outb = np.maximum(outb, under_jaw * np.minimum(1, 1.7 * thick))
    # The moustache reaches the corners of the mouth.
    must = smooth(.037, .029, np.abs(P[:, 0])) * smooth(1.620, 1.625, P[:, 1]) * smooth(.0030, -.0010, P[:, 1] - 1.6390 + .45 * np.maximum(np.abs(P[:, 0]) - .013, 0)) * (P[:, 2] > .085) * (1 - LIP); outb = np.maximum(outb, .95 * must)
    cb, wb = scatter(T, outb, STUBBLE * 3); pb = at(cb, wb); g = a['grow'].reshape(-1, 3) / 127.; gb = unit(at(cb, wb, g)); nb = unit(at(cb, wb, N)); x, y, z = pb.T; ax = np.abs(x)
    chin = smooth(.052, .030, ax) * smooth(1.612, 1.600, y) * smooth(1.555, 1.572, y); lip = smooth(1.620, 1.625, y) * smooth(.037, .029, ax) * smooth(.085, .092, z); jaw = smooth(1.628, 1.606, y) * smooth(1.562, 1.585, y); cheek = smooth(1.606, 1.640, y) * smooth(.030, .048, ax); burn = smooth(1.628, 1.652, y) * smooth(.05, .066, ax); throat = smooth(1.590, 1.572, y)
    seen_ = np.minimum(1, at(cb, wb, thick[:, None])[:, 0] * (1 + .7 * throat)); dense = np.clip(np.maximum(seen_ * np.maximum(1 - .25 * cheek, .5), np.max([.55 * chin, .95 * lip, .30 * jaw, .60 * burn], 0)) , .04, 1) * smooth(.03, .40, at(cb, wb, outb[:, None])[:, 0]); k = np.where(rng.random(len(cb)) < dense)[0][:STUBBLE]; cb, wb, pb, gb, nb = cb[k], wb[k], pb[k], gb[k], nb[k]; k_ = len(k)
    wayb = unit(gb + nb * rng.uniform(.25, 1.0, k_)[:, None] + rng.normal(0, .40, (k_, 3))); lookb = np.c_[np.clip(rng.lognormal(np.log(1.28), .30, k_), .5, 2.2) / 5, rng.uniform(.080, .135, k_) / .2, np.clip(.5 + .2 * rng.normal(0, 1, k_), 0, 1), rng.random(k_)]
    used = np.unique(TM[(P[TM][:, :, 1].mean(1) < 1.68) & (outb[TM].max(1) > .003)]); tri = TM[np.isin(TM, used).all(1)]; cen = cKDTree(P[tri].mean(1)); _, cand = cen.query(pb, k=6); best = np.full(k_, 1e9); hold = np.zeros((k_, 3)); which = np.zeros((k_, 3), int)
    for j in range(cand.shape[1]):
        A, B, C_ = (P[tri[cand[:, j], q]] for q in range(3)); e0, e1, e2 = B - A, C_ - A, pb - A; d00, d01, d11, d20, d21 = (np.sum(p * q, 1) for p, q in ((e0, e0), (e0, e1), (e1, e1), (e2, e0), (e2, e1))); den = d00 * d11 - d01 ** 2; v = (d11 * d20 - d01 * d21) / den; w = (d00 * d21 - d01 * d20) / den; b = np.c_[1 - v - w, v, w].clip(0); b /= b.sum(1, keepdims=True); dd = np.linalg.norm(np.einsum('ij,ijk->ik', b, P[tri[cand[:, j]]]) - pb, axis=1); q = dd < best; best[q] = dd[q]; hold[q] = b[q]; which[q] = tri[cand[q, j]]
    slots = np.unique(which); print('stubble', k_, 'moved by', len(slots), 'points of the head, off by at most mm', (best.max() * 1e3).round(2))
    # ---- the file ----
    A = Z[seq]; mid_ = (A.min((0, 1)) + A.max((0, 1))) / 2; scale = float(np.abs(A - mid_).max() * 1.0001); names, renum = np.unique(lock[seq], return_inverse=True); q8 = lambda v: np.clip(np.round(np.asarray(v) * 255), 0, 255).astype('u1')
    arrays = dict(at=np.round((A - mid_) / scale * 32767).astype('<i2'), look=q8(np.c_[rank[seq], width[seq], rng.random(len(seq)), swing[seq]]), tone=(np.clip(np.round((tuft[seq] / TONE + 1) * 7.5), 0, 15) * 16 + np.clip(np.round(((fine - tuft)[seq] / TONE + 1) * 7.5), 0, 15)).astype('u1'), lock=renum.astype('<u2'), root=cs[seq].astype('<u2'), share=q8(ws[seq][:, :2]),
        chin=cb.astype('<u2'), chinShare=q8(wb[:, :2]), chinWay=np.round(wayb * 127).astype('i1'), chinLook=q8(lookb), slot=slots.astype('<u2'), chinSlot=np.searchsorted(slots, which).astype('<u2'), chinHold=q8(hold[:, :2]))
    blob, table = b'', {}
    for key, v in arrays.items(): blob += b'\0' * (-len(blob) % 4); table[key] = [len(blob), int(v.size), v.dtype.str[-2:]]; blob += v.tobytes()
    j = json.dumps(dict(tone=TONE, strands=len(seq), points=POINTS, locks=len(names), origin=mid_.tolist(), scale=scale, beard=k_, slots=len(slots), head=dict(points=len(P)), arrays=table)).encode(); j += b' ' * (-len(j) % 4)
    if os.environ.get('HAIR_KINDS'): np.save(os.environ['HAIR_KINDS'], kind[seq])     # which hair came from where, for a look at a single one
    open(OUT, 'wb').write(struct.pack('<I', len(j)) + j + blob); print(OUT, len(blob) + len(j) + 4)
