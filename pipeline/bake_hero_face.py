#!/usr/bin/env python3.11
"""The three pictures of the hero's face in its own flat layout: python3.11 pipeline/bake_hero_face.py
->  generated/people/hero-skin.jpg      2048  colour
    generated/people/hero-relief.jpg    2048  grey: height of the skin, .5 is the mesh, black and white are HIGH below and above
    generated/people/hero-fields.jpg    1024  red: how oily or moist, green: how thin (light comes through), blue: how open the small hollows lie

First row is v = 1. Broad colour: hero-face-tone.png, which hero_face_tone.py reads off the owner's pictures; it lies beside them,
outside the repository (HERO_REF, or REF in hero_head_fit.py), and without it this script stops: the three finished pictures are in git. Small spots of colour between a
millimetre and five: MakeHuman's two skins of a young man (CC0), read through the base mesh. All that is finer is made here by rule:
pores at the crossings of the fine net of lines, their size and number by region; folds of the lips, freckles, moles, veins,
stubble and the ground of the brows along `grow` of hero-head.bin. The middle of the cheek measures MID in the file, linear: the
material's colour is his tan divided by MID (hero-head.js), so another tan is another number and no other picture. Scalp is bare
skin here; hero-face-skin.js darkens it with the colour of his hair. Teeth, tongue and the lining of the mouth lie below.
Run it again after build_hero_head.py."""
import os, sys
import numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_hero_head as H, hero_head_look as L
B = H.B; TONE = os.path.join(os.environ.get('HERO_REF', H.F.REF), 'hero-face-tone.png'); S = int(os.environ.get('SIZE', 2048)); GEN = H.ROOT + '/generated/people/'; OUT = GEN + 'hero-skin.jpg'; HIGH = .16; MID = .30; W = 4096  # HIGH in mm
if not os.path.exists(TONE): sys.exit(f'{TONE} is missing. It is computed from the owner\'s pictures of Lykos by pipeline/hero_face_tone.py and is not in the repository, as they are not.')
rng = np.random.default_rng(41); smooth = H.smooth
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).astype('f4')
srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 1e-9, None) ** (1 / 2.4) - .055)
load = lambda p: lin(np.asarray(Image.open(p).convert('RGB'), 'f4') / 255)

def draw(uv, tris, values):
    """values of the corners (n x 3 x k) over the layout; NaN where nothing is"""
    k = values.shape[2]; out = np.full((S, S, k), np.nan, 'f4'); q = np.stack([uv[tris][:, :, 0] * S - .5, (1 - uv[tris][:, :, 1]) * S - .5], 2)
    lo = np.maximum(np.floor(q.min(1)).astype(int) - 1, 0); hi = np.minimum(np.ceil(q.max(1)).astype(int) + 1, S - 1)
    for t in range(len(tris)):
        a, b, c = q[t]; d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        x, y = np.meshgrid(np.arange(lo[t, 0], hi[t, 0] + 1), np.arange(lo[t, 1], hi[t, 1] + 1)); v = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d; w = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; u = 1 - v - w
        e = 1.2 / np.sqrt(abs(d)) if abs(d) > 2 else .6; m = (u > -e) & (v > -e) & (w > -e); m &= (np.minimum(np.minimum(u, v), w) >= -1e-6) | np.isnan(out[y, x, 0])
        out[y[m], x[m]] = u[m][:, None] * values[t, 0] + v[m][:, None] * values[t, 1] + w[m][:, None] * values[t, 2]
    return out
def fetch(img, uv):
    n = img.shape[0]; ok = ~np.isnan(uv[..., 0]); q = np.nan_to_num(uv).astype('f4'); return cv2.remap(img, q[..., 0] * n - .5, (1 - q[..., 1]) * n - .5, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), ok

# ---- MakeHuman's skins, through the base mesh
U, UT, UG = H.layout(); f0 = np.where(H.keep0)[0]; old = np.array([[B.UV[c[1]] for c in H.F.FACES[i]] for i in f0]); print('layout', U.shape, old.shape)
flat, src = U.reshape(-1, 2), old.reshape(-1, 2); n = np.arange(len(flat)).reshape(-1, 4); tr = np.vstack([n[:, [0, 1, 2]], n[:, [0, 2, 3]]])
where = draw(flat, tr, src[tr]); skin = 0
for name, k in (('young_caucasian_male2', .55), ('young_caucasian_male', .45)):
    p = [q for q in B.glob.glob(f'{B.MH}data/skins/{name}/*.png') if 'thumb' not in q][0]; a, ok = fetch(load(p), where); skin = skin + k * a

# ---- what the head says of itself: place, regions, how open a point lies
near = L.tier('near'); part = next(t for t in L.m['tiers'] if t['name'] == 'near')['parts']; skin_t = near[:part[0]['count'] // 3]; uv = L.UV; P = L.P; names = ['scalp', 'beard', 'brow', 'lip', 'lid']
reg = np.stack([L.a[k] / 255. for k in names], 1); field = np.nan_to_num(draw(uv, skin_t, np.concatenate([P, reg], 1)[skin_t].astype('f4'))); X = field[..., :3]; scalp, beard, brow, lip, lid = (np.clip(field[..., 3 + i], 0, 1) for i in range(5)); face_ = ok & (np.abs(field).sum(2) > 0)
isl = draw(flat, tr, np.repeat((H.chart0[f0] == 0).astype('f4'), 4)[tr][..., None])[..., 0] > .5
cheek = face_ & isl & (np.abs(np.abs(X[..., 0]) - .040) < .014) & (np.abs(X[..., 1] + .035) < .016) & (X[..., 2] > -.02); skin = skin / skin[cheek].mean(0)
bare = np.clip(scalp * 1.2, 0, 1); on = isl & face_; keep = on.astype('f4'); g = lambda a, s: cv2.GaussianBlur(a.astype('f4'), (0, 0), s * S / 2048); lum = lambda a: a @ np.array([.3, .6, .1], 'f4')
x, y, z = np.abs(X[..., 0]), X[..., 1], X[..., 2]; at = lambda k: L.P[L.m['marks'][k]]; bell = lambda c, r: np.exp(-((x - abs(c[0])) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) / r ** 2)
# metres to a texel, and the points of the skin as one list
mm = np.sqrt(np.abs(np.linalg.norm(np.cross(np.gradient(X, axis=1), np.gradient(X, axis=0)), axis=2))) * 1e3; mm = np.where(on, np.clip(g(mm * keep, 6) / np.maximum(g(keep, 6), 1e-3), .08, .6), .25)
iy, ix = np.where(on); Q = X[iy, ix].astype('f8') * 1e3; print('skin texels', len(Q), 'mm', np.percentile(mm[on], [5, 50, 95]).round(3))
def put(v): o = np.zeros((S, S), 'f4'); o[iy, ix] = v; return o
from scipy.spatial import cKDTree
def scatter(per, seed, apart=.6):
    """points on the skin, `per` of them to a square millimetre (a map), not nearer to each other than they would lie in a loose heap"""
    r = np.random.default_rng(seed); w = per[iy, ix] * mm[iy, ix] ** 2; n = r.poisson(w * 1.9).astype(int); i = np.repeat(np.arange(len(w)), n); r.shuffle(i); q = Q[i]; d = apart / np.sqrt(np.maximum(per[iy, ix][i], 1e-3)); t = cKDTree(q)
    alive = np.ones(len(i), bool); a, k = t.query(q, k=7); first = np.arange(len(i))[:, None]; alive &= ~((a[:, 1:] < d[:, None]) & (k[:, 1:] < first)).any(1); return i[alive], r
def region(*spots): return np.clip(sum(k * bell(c, r) for c, r, k in spots), 0, 1)
nose_, wing, part_, dip = at('tip'), at('alaOutL'), at('stomion'), at('labiomental'); YN, ZN = nose_[1], nose_[2]
nose = np.clip(region((nose_, .017, 1.), (nose_ + [0, .014, -.008], .015, .9), (wing, .010, .9)), 0, 1); inner = region((wing + [.014, .008, -.006], .020, 1.)); fore = smooth(YN + .066, YN + .080, y) * smooth(ZN - .085, ZN - .045, z) * (1 - bare); chin = region((dip + [0, -.014, .004], .018, 1.)); neck = smooth(YN - .062, YN - .078, y); lidk = np.clip(lid, 0, 1)
# what lies on the ball is lid, also the part that is folded away while the eye is open: it is stretched when he blinks, so nothing fine is drawn there
folded = np.min([np.linalg.norm(X - (np.array(e['centre']) - L.m['origin']), axis=2) for e in L.m['eyes']], 0); print('lid', np.percentile(folded[lid > .9], [1, 10, 50, 90, 99]).round(4)); folded = smooth(.0168, .0150, folded) * on; lidk = np.maximum(lidk, folded)
# ---- height, in millimetres
# the net of fine lines: cells of the skin, their borders are furrows. Long and level on brow and neck, small beside the eye
def net(cell, stretch, seed, wide):
    r = np.random.default_rng(seed); q = Q * stretch; lo, hi = q.min(0) - 2, q.max(0) + 2; n = int(len(Q) * np.mean(mm[on] ** 2) / cell ** 2 * 1.35); c = q[r.integers(0, len(q), n)] + r.normal(0, cell * .3, (n, 3)); d, _ = cKDTree(c).query(q, k=2, workers=4); return np.exp(-((d[:, 1] - d[:, 0]) / (cell * wide)) ** 2)
fine = put(net(.62, np.array([1., 1., 1.]), 1, .20)); long = put(net(1.05, np.array([.42, 1.25, .8]), 2, .17)); flat_ = np.clip(neck + .8 * fore, 0, 1); lines = (1 - .85 * lidk) * -(.024 * fine * (1 - .5 * flat_) + (.036 - .012 * neck) * long * (.25 + .75 * flat_)) * (1 - .55 * nose) * (1 - bare * .6)
# pores: wide and deep on the nose and beside it, small on the forehead, few on the temple, none on lids and lips
per = (.55 + 1.3 * nose + .75 * inner + .55 * fore + .6 * chin) * (1 - lip) * (1 - lidk) * (1 - .8 * bare) * (1 - .55 * neck) + 1e-4; i, r = scatter(per, 5); n = len(i); at_ = lambda m: m[iy, ix][i]
size = (.105 + .070 * at_(nose) + .060 * at_(inner) + .02 * at_(chin)) * r.lognormal(0, .22, n); deep_ = (.030 + .036 * at_(nose) + .030 * at_(inner) + .012 * at_(fore)) * r.lognormal(0, .35, n); print('pores', n)
pores = np.zeros((S, S), 'f4'); R = 4; oy, ox = np.mgrid[-R:R + 1, -R:R + 1]; fx, fy = r.uniform(-.5, .5, n), r.uniform(-.5, .5, n); s = np.maximum(size / at_(mm), .42); lean, ang = 1 + .5 * r.random(n), r.uniform(0, np.pi, n)
for a_, b_ in zip(oy.ravel(), ox.ravel()):
    u, v = b_ - fx, a_ - fy; p, q = u * np.cos(ang) + v * np.sin(ang), (-u * np.sin(ang) + v * np.cos(ang)) * lean; np.add.at(pores, (np.clip(iy[i] + a_, 0, S - 1), np.clip(ix[i] + b_, 0, S - 1)), -deep_ * np.minimum(1, size / at_(mm) / s) * (np.exp(-(p * p + q * q) / (2 * s * s)) - .16 * np.exp(-(p * p + q * q) / (2 * (2.1 * s) ** 2))))
# the soft swell between them, a few millimetres wide; more over the beard and on the nose
def swell(wave, seed): r = np.random.default_rng(seed); c = Q[r.integers(0, len(Q), int(len(Q) * np.mean(mm[on] ** 2) / wave ** 2 * 1.5))]; v = r.normal(0, 1, len(c)); d, k = cKDTree(c).query(Q, k=6, workers=4); w = np.exp(-(d / wave) ** 2); f = (w * v[k]).sum(1) / w.sum(1); return put(f / f.std())
# A face three hundred pixels high shows half a millimetre in one pixel: pores drown in it, and what is left of the skin is what lies between one millimetre and eight.
# There the pictures have three parts in a hundred of light and dark on brow, nose and cheekbone; without it he is wax. `rough` says where it lies thickest.
bone = region((np.array([.046, YN + .018, ZN - .037]), .021, 1.)); rough = np.clip(.75 + .45 * fore + .55 * nose + .55 * inner + .50 * bone + .25 * chin - .35 * neck, 0, 1.6)
# it runs out towards the rim, where the skin of the body goes on (hero-skin.js) and has its own
rim_ = P[L.m['loops']['rim']]; rough = rough * smooth(.004, .040, cKDTree(np.concatenate([rim_ + (np.roll(rim_, -1, 0) - rim_) * f_ for f_ in np.linspace(0, 1, 12, endpoint=False)])).query(X, workers=4)[0])
s1, s2, s4, s8 = swell(.9, 11), swell(1.9, 12), swell(4.5, 13), swell(7.5, 16); soft = .030 * s1 * (rough + .1 * beard) + .026 * s2 * (rough + .2 * chin) ; soft = soft * (1 - .9 * lidk) * (1 - lip)
# lips: folds across the red, deeper in the lower lip, running together at the parting; between them it is plump
xl, yl = X[..., 0] * 1e3, X[..., 1] * 1e3; ym = part_[1] * 1e3; fan = xl * (1 - .018 * np.abs(yl - ym)) + .35 * s2
def ridge(wave, seed): r = np.random.default_rng(seed); k = np.cumsum(r.uniform(.55, 1.45, 160) * wave); k -= k[80]; j = np.clip(np.searchsorted(k, fan), 1, 159); near = np.minimum(fan - k[j - 1], k[j] - fan); w = np.where(fan - k[j - 1] < k[j] - fan, j - 1, j); return np.exp(-(near / (.17 * wave + .06)) ** 2) * r.uniform(.3, 1., 160)[w]
folds = -(.066 * ridge(1.35, 21) + .036 * ridge(.62, 22)) * smooth(.25, .9, lip) * (.75 + .35 * (yl < ym)) + .012 * s1 * lip
# lines that a young face has at rest: two under the eye, two hardly seen on the forehead, two round the neck
dense = lambda *names: np.concatenate([np.concatenate([L.P[a[:-1]] + (L.P[a[1:]] - L.P[a[:-1]]) * t for t in np.arange(0, 1, .1)]) for a in (np.array(L.m['loops'][k]) for k in names)])
loops = dense('lidLowL', 'lidLowR'); dl, kl = cKDTree(loops * 1e3).query(Q, workers=4); under = put(((Q[:, 1] < loops[kl][:, 1] * 1e3) & (np.abs(Q[:, 0]) > 16)).astype('f4')); dl = put(dl) + 100 * ~on
crease = lambda d, wide, high: -high * np.exp(-(d / wide) ** 2); wave_ = .9 * s4; old = under * (crease(dl - 3.4 - .5 * s4, .35, .035) + crease(dl - 5.4 - .8 * s4, .45, .025)) * (1 - lip)
fy_ = (y - YN) * 1e3; old = old + sum(crease(fy_ - h_ - 3.2 * np.cos(X[..., 0] * 62) - 1.2 * s4, .5, k) for h_, k in ((83, .020), (92, .016))) * fore * (1 - smooth(.032, .046, x)) + sum(crease(fy_ - h_ + 26 * smooth(0, .07, x) - 1.5 * s4, .7, k) for h_, k in ((-90, .028), (-104, .024))) * neck * smooth(ZN - .14, ZN - .10, z)
# ---- hairs, drawn at 4096 and brought down
G = L.a['grow'].reshape(-1, 3) / 127.; A, E, F = P[skin_t[:, 0]], P[skin_t[:, 1]] - P[skin_t[:, 0]], P[skin_t[:, 2]] - P[skin_t[:, 0]]; area = np.linalg.norm(np.cross(E, F), axis=1) / 2
ua, ue, uf = uv[skin_t[:, 0]], uv[skin_t[:, 1]] - uv[skin_t[:, 0]], uv[skin_t[:, 2]] - uv[skin_t[:, 0]]
per_mm = np.sqrt(np.abs(ue[:, 0] * uf[:, 1] - ue[:, 1] * uf[:, 0]) / 2 / np.maximum(area, 1e-12)) * 1e-3  # how much of the picture's width one millimetre of skin gets: near the ear a third of what the lip gets
def hairs(weight, count, long, wide, jitter, seed, turn=None):
    """wide: mm (below 1) or points of a picture 4096 wide"""
    W = 8192 if wide < 1 else 4096
    r = np.random.default_rng(seed); w = weight[skin_t].mean(1) * area; t = r.choice(len(w), count, p=w / w.sum()); b = r.random((count, 2)); over = b.sum(1) > 1; b[over] = 1 - b[over]
    at = ua[t] + ue[t] * b[:, :1] + uf[t] * b[:, 1:]; d = G[skin_t[t, 0]] if turn is None else turn(t, b); d = d + r.normal(0, jitter, d.shape); d /= np.linalg.norm(d, axis=1, keepdims=True); d = d * (long * r.uniform(.6, 1.25, count))[:, None]
    # the way over the skin, in the triangle's own two directions
    e, f = E[t], F[t]; ee, ef, ff = (e * e).sum(1), (e * f).sum(1), (f * f).sum(1); de, df = (d * e).sum(1), (d * f).sum(1); det = np.maximum(ee * ff - ef ** 2, 1e-16); to = at + ue[t] * ((de * ff - df * ef) / det)[:, None] + uf[t] * ((df * ee - de * ef) / det)[:, None]
    img = np.zeros((W, W), 'u1'); far = np.linalg.norm(to - at, axis=1) < .06; sh = 4
    for p, q, o, u in zip(at[far], to[far], r.uniform(.55, 1, far.sum()), wide * per_mm[t][far] * W if wide < 1 else np.full(far.sum(), wide)):
        a_, b_ = ([int(round((v[0] * W - .5) * 2 ** sh)), int(round(((1 - v[1]) * W - .5) * 2 ** sh))] for v in (p, q)); lay = 255 * o * min(1, u); cv2.line(img, a_, b_, float(lay), max(1, int(round(u))), cv2.LINE_AA, sh)
    return cv2.resize(img, (S, S), interpolation=cv2.INTER_AREA).astype('f4') / 255
# How dense the shaven beard stands, 0 to 1: full on chin, upper lip and along the edge of the jaw, gone two centimetres up the cheek, up again before the ear where it meets the hair.
# The hairs one can count are grown with his hair (hero-hair.js); here lies what is finer, and the shade of what has been cut under the skin
def shaven(x, y, z, beard, lip): jaw = np.exp(-((y - (YN - .062 + .55 * np.maximum(x - .030, 0))) / .020) ** 2); up = smooth(YN + .010, YN - .020, y); return np.clip(beard * np.clip(.16 + .84 * up + .25 * jaw, 0, 1) * (.80 + .20 * np.maximum(jaw, np.exp(-(x / .020) ** 2))), 0, 1) * smooth(.30, .02, lip)
dens = shaven(x, y, z, np.clip(g(beard, 14), 0, 1), g(lip, 3)) * on
px, py, pz = np.abs(P[:, 0]), P[:, 1], P[:, 2]; full = shaven(px, py, pz, np.maximum(.75 * reg[:, 1], cv2.remap(g(beard, 14), (L.UV[:, 0] * S - .5).astype('f4'), ((1 - L.UV[:, 1]) * S - .5).astype('f4'), cv2.INTER_LINEAR).ravel()), reg[:, 3]) * (reg[:, 0] < .6) * (L.UV[:, 1] > .182)
stub = .75 * hairs(full, 42000, .0009, .060, .22, 7) + .75 * hairs(full, 34000, .0013, .070, .26, 8); roots, r = scatter(np.where(dens > .03, 1.7 * dens, 0) + 1e-6, 9); dot = np.zeros((S, S), 'f4'); np.add.at(dot, (iy[roots], ix[roots]), r.uniform(.4, 1, len(roots))); dot = np.clip(g(dot, .8) * 4.4, 0, 1)
brows = np.clip(hairs(reg[:, 2] ** 1.3, 5200, .0058, .07, .13, 11), 0, 1)
high = lines + pores + soft + folds + old + .016 * g(dot, 1.3) * dens + .03 * s2 * bare * .4
high = np.where(on, high, 0); relief = np.where(on, high, 0) - g(high, 40); relief = np.clip(.5 + relief / HIGH / 2, 0, 1)

# ---- colour
T_ = cv2.resize(cv2.imread(TONE)[:, :, ::-1].astype('f4') / 255, (S, S), interpolation=cv2.INTER_CUBIC) ** 2 * 4; T_ /= T_[cheek].mean(0)
# In the pictures' tone the shaven beard is uneven, for light and hair could not be parted there: it gets one tone, greyer and darker than the cheek, and keeps a third of what was
# seen. Beside the nose and before the ear a patch that is far from its surroundings goes half the way back to them.
broad = g(T_ * keep[..., None], 70) / np.maximum(g(keep, 70), 1e-3)[..., None]; dense_ = g(dens, 9); b_ = np.clip(g(beard, 22) * 1.05, 0, 1)[..., None]; bag = region((np.array([.030, at('eyeOutL')[1] - .013, at('eyeOutL')[2] + .006]), .015, 1.)); far_ = np.clip(1.1 * inner + .8 * bag + .7 * folded + 1.6 * smooth(.050, .058, x) * (1 - bare) * smooth(YN + .035, YN + .02, y), 0, 1)[..., None]; T_ = T_ + (broad - T_) * far_ * (1 - lip[..., None])
seen_ = lum(T_) / np.maximum(lum(broad), .05); T_ = T_ * (1 - b_) + b_ * (np.array([.97, .95, .94]) + (np.array([.77, .82, .82]) - np.array([.97, .95, .94])) * dense_[..., None]) * np.clip(seen_, .7, 1.3)[..., None] ** .6 * np.exp(.022 * (s4 + .7 * s2))[..., None]
paint = lum(skin); m = keep * (1 - bare); low = g(paint * m, 9) / np.maximum(g(m, 9), 1e-3); spots = np.clip(paint / np.maximum(low, .05), .6, 1.5); spots = 1 + (g(spots - 1, .8)) * m   # what a painter saw between a millimetre and five
hue = np.array([.35, 1.0, 1.25])  # blood takes green and blue
calm = ((1 - .92 * lidk) * (1 - .55 * bag))[..., None]; col = T_ * spots[..., None] ** (.45 * np.array([.7, 1., 1.15]) * calm) * (1 + .020 * s4[..., None] * np.array([1., .8, .7])) * np.exp(-((.020 * s2 + .050 * s1) * rough)[..., None] * hue * calm) * np.exp(-(.013 * s8 * (.4 * smooth(0, .3, rough) + rough * (1 - .6 * neck)))[..., None] * np.array([-.25, 1., 1.1]) * calm)  # blood does not stand evenly under it: patches a finger's breadth wide, redder and paler
ears = np.array([at('earTopL'), at('earLobeL'), at('earBackL')]).mean(0); blood = np.clip(.66 * region((nose_, .014, 1.), (wing, .007, .6)) + .46 * region((np.array([.043, YN + .020, ZN - .035]), .024, 1.)) + .85 * region((ears, .030, 1.)) + .22 * region((dip + [0, -.013, .004], .012, 1.)) + .30 * lidk, 0, 1) * (1 - lip)
col *= np.exp(-(blood * (1 + (.25 * s2 + .2 * s1) * calm[..., 0]))[..., None] * np.array([-.01, .13, .16]))
# the fold over the open eye: a line, and between it and the lashes the lid is a little paler, as the pictures have it
fold_l, lid_l = np.zeros((S, S), 'f4'), np.zeros((S, S), 'f4')
for s_ in 'LR':
    fold_, edge_ = (P[L.m['loops'][n_ + s_]] for n_ in ('crease', 'lidUp')); d_f, d_e = (cKDTree(np.concatenate([u_ + (v_ - u_) * np.linspace(0, 1, 24, endpoint=False)[:, None] for u_, v_ in zip(q_[:-1], q_[1:])])).query(X, workers=4)[0] for q_ in (fold_, edge_))
    here = (X[..., 0] * (1 if s_ == 'L' else -1) > 0) * on * smooth(.0, .005, np.minimum(np.abs(X[..., 0] - fold_[0, 0]), np.abs(X[..., 0] - fold_[-1, 0]))); fold_l += here * np.exp(-(d_f / .00055) ** 2); lid_l += here * np.exp(-((d_e - .0016) / .0011) ** 2) * (X[..., 1] > edge_[:, 1].min()) * (d_e < d_f + .002)
col *= np.exp(-.42 * fold_l[..., None] * np.array([.75, 1., 1.05]) + .10 * lid_l[..., None] * np.array([.9, 1., 1.]))
# little veins, hardly there: beside the wings of the nose and on the cheek
vein = put(net(2.6, np.array([1., 1., 1.]), 31, .035)) * np.clip(region((wing + [.006, .0, 0], .010, 1.), (np.array([.046, YN + .016, ZN - .04]), .016, .5)), 0, 1) * smooth(.2, 1.2, s4); col *= np.exp(-.16 * g(vein, .7)[..., None] * np.array([.2, 1., .9]))
# pores are darker at the bottom, on the nose most; furrows a little
pit = np.clip(-g(pores, .6) / .05, 0, 1.6); col *= np.exp(-pit[..., None] * (.14 + .06 * nose + .04 * inner)[..., None] * np.array([.7, 1., 1.2])) * np.exp(-np.clip(-lines, 0, .06)[..., None] * 1.6 * hue)
# freckles where the sun meets him, faint, and seven moles; where they are is chance, the same every time
r = np.random.default_rng(77); fre = np.zeros((S, S), 'f4'); w = (region((nose_ + [0, .016, -.008], .018, 1.), (np.array([.034, YN + .018, ZN - .03]), .020, .9)) + .10 * fore + .06 * (1 - bare) + .10 * smooth(YN - .10, YN - .14, y)) * on * (1 - lip) * (1 - lidk) * (1 - beard); q = (w[iy, ix] * mm[iy, ix] ** 2).astype('f8'); spot = r.choice(len(q), 330, p=q / q.sum())
tree = cKDTree(Q)
def dab(i, rad, dark):
    k = np.array(tree.query_ball_point(Q[i], rad * 2.2)); d = np.linalg.norm((Q[k] - Q[i]) * r.uniform(.8, 1.2, 3), axis=1) / rad; return k, dark * np.exp(-d ** 3)
flat1 = np.zeros(len(Q), 'f4'); mole = np.zeros(len(Q), 'f4'); bump = np.zeros(len(Q), 'f4')
for i in spot: k, v = dab(i, r.uniform(.35, .85), r.uniform(.05, .26)); flat1[k] = np.maximum(flat1[k], v)
for (mx, my, mz), rad, dark in (((.047, YN - .012, ZN - .045), .75, .75), ((-.031, YN + .026, ZN - .030), .55, .6), ((-.058, YN + .012, ZN - .062), .85, .55), ((.024, YN + .082, ZN - .030), .5, .45), ((-.022, YN - .047, ZN - .022), .6, .5), ((.050, YN - .085, ZN - .085), 1.0, .7), ((-.036, YN - .100, ZN - .070), .8, .55)):
    i = tree.query(np.array([mx, my, mz]) * 1e3)[1]; k, v = dab(i, rad, dark); mole[k] = np.maximum(mole[k], v); bump[k] = np.maximum(bump[k], .10 * v * (rad > .7))
fre = np.clip(put(flat1) + 0, 0, 1)[..., None]; mole = put(mole)[..., None]; col = col * (1 - fre * np.array([.55, .85, .95])) * (1 - mole * np.array([.72, .86, .88])); relief = np.clip(relief + put(bump) / HIGH / 2, 0, 1)
# under the hair the skin is paler; the eyelid thin and darker, its edge red
col = col * (1 - bare[..., None] * np.array([.02, .0, -.03])); rimd = g(np.exp(-(dl / .75) ** 2) * on, .8); shut = L.pose(eyeBlinkLeft=1, eyeBlinkRight=1); shut = shut[0] if isinstance(shut, tuple) else shut; was, L.P = L.P, shut; uprim = dense('lidUpL', 'lidUpR'); L.P = was  # measured on the closed lid, or it is drawn out into stripes when he blinks
Xs = np.nan_to_num(draw(uv, skin_t, shut[skin_t].astype('f4'))); du = put(cKDTree(uprim * 1e3).query(Xs[iy, ix] * 1e3, workers=4)[0]) + 100 * ~on
col = col * np.exp(-(rimd * .52)[..., None] * np.array([.36, .78, .76])) * np.exp(-(.30 * np.exp(-(du / 4.5) ** 2) * (1 - bare))[..., None] * np.array([.8, 1., 1.05]))
# lips: the tone of the pictures, evened; paler on the ridge of a fold, darker in it and towards the parting; a soft edge
if (lip > .8).any(): mean_ = np.median(col[lip > .8], 0); print('lip against cheek', mean_.round(3))
ink_lip = np.where((yl < ym)[..., None], [.74, .475, .585], [.69, .425, .485]); inner_ = np.exp(-((yl - ym) / 1.3) ** 2); l_ = (smooth(.06, .94, g(lip, 3.5)) * .74)[..., None]; col = col * (1 - l_) + l_ * g(ink_lip, 2) * (1 + .05 * s2 + .04 * s1)[..., None]
col = np.where((lip > .02)[..., None], col * np.exp(lip[..., None] * (np.clip(folds, -.12, 0) * 1.7 - .55 * inner_)[..., None] * np.array([.8, 1.15, 1.05])), col)
# Where the lip turns in to the teeth it is wet and dark red, no longer lip and never skin
turned = np.nan_to_num(draw(uv, skin_t, np.c_[H.INSIDE[cKDTree(H.P - H.O).query(P)[1]], L.a['open'][:len(P)] / 255.][skin_t].astype('f4'))) * on[..., None]
turned = np.maximum(smooth(.02, .26, turned[..., 0]), smooth(.16, .04, turned[..., 1]) * (np.abs(yl - ym) < 9) * (np.abs(xl) < 34) * on * smooth(.1, .4, g(lip, 9))); 
# The very corner is folded skin without a lip: where it opens it shows the lining, and that runs out into the skin over three millimetres
folded_ = bell(at('mouthCornerL') - [.001, 0, .001], .0100) * smooth(.62, .30, np.nan_to_num(draw(uv, skin_t, (L.a['open'][:len(P)] / 255.)[skin_t][..., None].astype('f4')))[..., 0]); corner_ = bell(at('mouthCornerL') - [.0006, .0002, .0004], .0021)
turned = np.maximum(turned, np.maximum(1.6 * folded_ * bell(at('mouthCornerL'), .0060), .80 * corner_) * on); turned = np.clip(g(turned, 1.4), 0, 1)
col = col * (1 - turned[..., None]) + turned[..., None] * np.array([.40, .118, .128]) * (1 + .06 * s2)[..., None]
skin = np.where(on[..., None], col, skin * [.62, .42, .44])
# hairs: grey-brown under the skin where they are cut, dark where they stand. The tone of the pictures holds the shade of the beard already
ink = np.array([.115, .062, .040]); under_ = g(brow * isl, 4); cover = np.clip(.52 * under_ ** 1.1 + brows * .55, 0, .84)[..., None]; skin = skin * (1 - cover) + ink * cover
c = (np.clip(.74 * stub + .20 * dot * (1 - stub), 0, .74) * (1 - lip))[..., None]; skin = skin * (1 - c) + np.array([.165, .108, .082]) * c
line = (.86 * g(np.exp(-(du / .72) ** 2) * on, 1.) * smooth(at('eyeInL')[0] + .002, at('eyeInL')[0] + .009, x))[..., None]; skin = skin * (1 - line) + np.array([.13, .070, .055]) * line

# ---- the fields: oil and moisture, thinness, small hollows
import clay as C
N_ = L.a['normal'].reshape(-1, 3) / 32767.; pick = np.unique(skin_t); outer = pick[(L.UV[pick, 1] > .182)]; tq = cKDTree(P[outer]); d, k = tq.query(P[outer], k=600, distance_upper_bound=.016, workers=4); far_ = np.isfinite(d); k = np.where(far_, k, 0); v = P[outer][k] - P[outer][:, None]; l_ = np.maximum(np.linalg.norm(v, axis=2), 1e-6)
through = far_ & (l_ > .0008) & (np.sum(v * -N_[outer][:, None], 2) / l_ > .80) & (np.sum(N_[outer][k] * N_[outer][:, None], 2) < -.35); thick = np.where(through, l_, .02).min(1) * 1e3; print('thickness mm', np.percentile(thick, [1, 5, 10, 50]).round(1))
# bent inwards or outwards over two millimetres: the hollows between lip and lip, at the wings, in the ear, at the fold of the lid
flatw = np.zeros(len(P)); near_ = tq.query(P[outer], k=26, workers=4)[1]; hollow = np.mean(np.sum((P[outer][near_] - P[outer][:, None]) * N_[outer][:, None], 2), 1) / np.maximum(np.mean(np.linalg.norm(P[outer][near_] - P[outer][:, None], axis=2), 1), 1e-6)
per_v = np.zeros((len(P), 2), 'f4'); per_v[outer, 0] = np.exp(-np.maximum(thick - .6, 0) / 3.2); per_v[outer, 1] = np.clip(1 - 2.6 * np.maximum(hollow, 0), .2, 1); more = np.nan_to_num(draw(uv, skin_t, per_v[skin_t])); thin = np.maximum(more[..., 0] * on * (1 - lidk) * (1 - smooth(.036, .030, x) * smooth(.017, .012, np.abs(y - part_[1])) * (z > ZN - .06)), .07 * lidk * on * (y > YN)); openly = np.where(on, more[..., 1], 1) * (1 - .75 * bell(at('tragusL') + [.002, 0, -.004], .0075))
moist = smooth(.35, .9, lip) * (.45 + .55 * smooth(.026, .017, x)); oil = .30 + .26 * nose + .16 * fore * (1 - smooth(.03, .05, x)) + .09 * chin - .10 * inner - .13 * dens * (1 - moist) - .22 * neck - .03 * fore + (.045 * s4 + .045 * s2 + .030 * s1) * rough; thin = np.maximum(g(np.where(x > .064, thin, 0), 9) * on, np.where(x > .064, 0, g(thin, 7) * on)); oil = np.clip(np.where(moist > 0, oil * (1 - moist) + moist * (.70 + .05 * s1 + .18 * inner_), oil) - .10 * bare, 0, 1); oil = np.maximum(oil, .84 * turned); oil = np.maximum(oil, .62 * np.exp(-(np.minimum(dl, du) / .7) ** 2)); rough_pore = 1 - .5 * np.clip(pit, 0, 1)
fields = np.stack([oil * rough_pore, thin, openly], -1)

# ---- teeth and tongue, from their own pictures
img = np.clip(skin * MID, 0, 1); done = ok.copy()
q, s = UG.reshape(-1, 2), np.asarray(H.guv[H.gt]).reshape(-1, 2); t = np.arange(len(q)).reshape(-1, 3); a, k = fetch(load(B.MH + 'data/tongue/tongue01/tongue01_diffuse.png'), draw(q, t, s[t])); img[k] = np.clip(a[k] * [.62, .42, .42], 0, 1); done |= k
# Each tooth by rule: ivory, warmer and darker towards the gum, a little clear at the biting edge, darker where it meets its neighbour, the canine and those behind it yellower
isle, gum, low = H.teeth_parts(); TP = H.TP; v = np.zeros((len(TP), 3), 'f4')
for a in np.unique(isle[~gum]):
    m = isle == a; p = TP[m]; up = (p[:, 1] - p[:, 1].min()) / np.ptp(p[:, 1]); up = 1 - up if low[m][0] else up; way = np.array([p[:, 2].mean() - .055, -p[:, 0].mean()]); way /= np.linalg.norm(way); w_ = (p[:, [0, 2]] - p[:, [0, 2]].mean(0)) @ way
    v[m] = np.c_[up, np.abs(w_) / np.abs(w_).max(), np.full(m.sum(), smooth(.100, .088, p[:, 2].mean()))]
q = draw(UT.reshape(-1, 2), np.arange(len(tt_ := H.tt) * 3).reshape(-1, 3), np.c_[v, gum][tt_]); k = ~np.isnan(q[..., 0]); up, side_, back_, gum_ = np.moveaxis(np.nan_to_num(q), -1, 0)[:, k]
ivory = np.array([.700, .560, .400]) * np.exp(-(.45 * up ** 2)[:, None] * [.5, .9, 1.5]) * np.exp(-(.26 * back_)[:, None] * [.6, .9, 1.5]) * (1 - .10 * smooth(.14, 0, up))[:, None] * np.exp(-(.55 * smooth(.62, 1., side_))[:, None] * [.8, 1., 1.15])
img[k] = np.where(gum_[:, None] > .5, np.array([.430, .165, .150]), ivory); done |= k
flesh_ = ok & ~on & ~k; w_ = lum(img); w_ = w_ / np.maximum(w_[flesh_].mean(), 1e-3); img[flesh_] = (np.array([.400, .118, .104]) * np.clip(.62 + .38 * w_[..., None], .6, 1.3))[flesh_]  # the lining of the lips and cheeks, wet and dark red up to the edge of the lip
img[ok & isl] *= MID / img[cheek].mean(0).mean()  # the cheek is the measure of his colour in hero-head.js
# The zones of a sunburnt face, measured in the owner's pictures beside this head in the same light: cheeks, nose and chin redder, the forehead paler but not greener, the ear lighter and pink, the corners of the mouth in shade
zones = ((np.array([.041, YN + .004, ZN - .028]), .024, (.03, -.15, -.17)), (np.array([.050, YN - .040, ZN - .050]), .022, (-.02, .015, .05)), (np.array([.052, YN + .026, ZN - .045]), .018, (.02, -.09, -.12)), (nose_ + [0, .006, -.004], .016, (.02, -.16, -.20)), (nose_ + [0, .030, -.012], .016, (.01, -.11, -.13)), (wing + [.007, .001, -.004], .009, (.00, -.14, -.22)),
         (np.array([.0, YN + .088, ZN - .030]), .034, (-.03, -.16, -.16)), (np.array([.036, YN + .080, ZN - .045]), .024, (-.02, -.12, -.12)), (dip + [0, -.016, .006], .012, (.00, -.10, -.08)), (ears, .030, (.12, .08, .13)), (at('mouthCornerL') + [.002, -.001, 0], .0050, (-.24, -.34, -.33)), (dip + [0, .002, 0], .0070, (-.20, -.26, -.28)))
tint = sum(bell(c, r)[..., None] * np.array(k) for c, r, k in zones) * ((1 - .85 * smooth(.05, .8, lip)) * on)[..., None]; 
# the neck is darker and redder than the face, most under the jaw; towards the breast it takes the tone of the body again
throat = smooth(YN - .058, YN - .080, y) * smooth(YN - .165, YN - .115, y); under_jaw = throat * smooth(YN - .118, YN - .085, y) * smooth(ZN - .125, ZN - .075, z); behind = throat * smooth(ZN - .095, ZN - .160, z)  # at the sides and behind the pictures have it paler again
tint = tint + ((.55 * throat + .55 * under_jaw) * on)[..., None] * np.array([-.26, -.29, -.24]) + (behind * on)[..., None] * np.array([-.01, .11, .13])
# where no beard grows the skin of the pictures is a little less yellow than the first bake had it
clear = smooth(YN - .030, YN + .004, y) * on; tint = tint + (clear * (1 - .85 * smooth(.05, .8, lip)))[..., None] * np.array([.0, .008, .055])
img = np.where((ok & isl)[..., None], img * np.exp(tint), img)
# beyond every edge the nearest colour goes on, so that no far view mixes the ground in
from scipy.ndimage import distance_transform_edt
i, j = distance_transform_edt(~done, return_distances=False, return_indices=True); img = img[i, j]; i, j = distance_transform_edt(~on, return_distances=False, return_indices=True)
relief = relief[i, j]; fields = cv2.resize(np.clip(g(fields[i, j], .8), 0, 1), (S // 2, S // 2), interpolation=cv2.INTER_AREA)
def save(a, name, q, **k): Image.fromarray(np.uint8(np.round(np.clip(a, 0, 1) * 255))).save(GEN + name, quality=q, optimize=True, **k); print(name, a.shape, round(os.path.getsize(GEN + name) / 1e6, 2), 'MB')
save(srgb(img), 'hero-skin.jpg', 91, subsampling=0); save(relief, 'hero-relief.jpg', 88); save(fields, 'hero-fields.jpg', 88, subsampling=0); print('cheek', img[cheek].mean(0).round(3))
