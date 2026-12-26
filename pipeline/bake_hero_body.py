#!/usr/bin/env python3.11
"""The two pictures of the skin of Lykos below the neck: python3.11 pipeline/bake_hero_body.py
->  generated/people/hero-body.jpg       colour; as in hero-skin.jpg, .30 linear is the cheek, the tan is the material's
->  generated/people/hero-body-form.jpg  red and green: slope along u and v; blue: how deep a crease is

The colour comes from MakeHuman's two skins of a young man (CC0), the same two in the same shares as his face, and at the
rim it is brought to the very colour his head has there. Drawn on it: veins, tan, palms and soles, knuckles, nails, hair on
forearm and shin. The form is worked out where each point of the picture lies on him: a vein or a sinew is a line over the
skin with a height in millimetres. Run it after build_hero_body.py."""
import os, sys
import numpy as np, cv2
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_hero_body as K
B = K.B; S = K.SIZE; MID = .30; OUT = K.ROOT + '/generated/people/hero-body'; Z = np.load(K.WORK + '/body.npz'); smooth = K.smooth; unit = K.unit; rng = np.random.default_rng(7)
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).astype('f4'); srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 1e-9, None) ** (1 / 2.4) - .055)
load = lambda p: lin(np.asarray(Image.open(p).convert('RGB'), 'f4') / 255)
def draw(uv, tris, values):
    k = values.shape[2]; out = np.full((S, S, k), np.nan, 'f4'); q = np.stack([uv[tris][:, :, 0] * S - .5, (1 - uv[tris][:, :, 1]) * S - .5], 2); lo = np.maximum(np.floor(q.min(1)).astype(int) - 1, 0); hi = np.minimum(np.ceil(q.max(1)).astype(int) + 1, S - 1)
    for t in range(len(tris)):
        a, b, c = q[t]; d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        x, y = np.meshgrid(np.arange(lo[t, 0], hi[t, 0] + 1), np.arange(lo[t, 1], hi[t, 1] + 1)); v = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d; w = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; u = 1 - v - w
        e = 1.2 / np.sqrt(abs(d)) if abs(d) > 2 else .6; m = (u > -e) & (v > -e) & (w > -e); m &= (np.minimum(np.minimum(u, v), w) >= -1e-6) | np.isnan(out[y, x, 0]); out[y[m], x[m]] = u[m][:, None] * values[t, 0] + v[m][:, None] * values[t, 1] + w[m][:, None] * values[t, 2]
    return out
def fetch(img, uv): n = img.shape[0]; q = np.nan_to_num(uv).astype('f4'); return cv2.remap(img, q[..., 0] * n - .5, (1 - q[..., 1]) * n - .5, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
g = lambda a, s: cv2.GaussianBlur(a.astype('f4'), (0, 0), s)

# ---- every point of the picture: where it lies on him, and what MakeHuman painted there
P, N, Q1, UQ, chart = (Z[k] for k in ('P', 'N', 'Q1', 'UQ', 'chart')); mhuv = np.concatenate([np.stack([K.TX0[:, a], (K.TX0[:, a] + K.TX0[:, (a + 1) % 4]) / 2, K.TX0.mean(1), (K.TX0[:, a] + K.TX0[:, a - 1]) / 2], 1) for a in range(4)])
mine = np.where(B.BASE[K.IDS][K.Q0].mean(1)[:, 0] > 0)[0]; fine = np.concatenate([mine + a * len(K.Q0) for a in range(4)]); f = Q1[fine]; flat = UQ[fine].reshape(-1, 2); n = np.arange(len(flat)).reshape(-1, 4); tr = np.vstack([n[:, [0, 1, 2]], n[:, [0, 2, 3]]])
# how far a point lies in a hollow (positive) or on a ridge, millimetres against the skin a finger's breadth round it
dent = lambda n, _P=P: ((K.calm(_P, n, K.M1) - _P) * N).sum(1) * 1e3
over = lambda n, far: (lambda d: d - K.calm(d, far, K.M1))(dent(n))   # a limb is round: only what differs from the skin about it counts
hollow = K.calm(np.clip(over(10, 60) / .75, -1, 1) * .45 + np.clip(over(45, 160) / 2.6, -1, 1) * .60, 1, K.M1); hollow[Z['nail'] > -1] = 0; print('hollow', np.percentile(hollow, [5, 50, 95]).round(2))
F_ = np.concatenate([mhuv[fine].reshape(-1, 2), P[f].reshape(-1, 3), N[f].reshape(-1, 3), Z['nail'][f].reshape(-1, 1), Z['along'][f].reshape(-1, 1), Z['palm'][f].reshape(-1, 1), np.repeat(chart[fine], 4)[:, None], hollow[f].reshape(-1, 1)], 1).astype('f4')
A = draw(flat, tr, F_[tr]); ok = ~np.isnan(A[..., 0]); A = np.nan_to_num(A); X, NN, nail, along, palm, ch = A[..., 2:5], A[..., 5:8], A[..., 8], A[..., 9], A[..., 10], np.round(A[..., 11]).astype(int); hollow = A[..., 12]; NN = NN / np.maximum(np.linalg.norm(NN, axis=2, keepdims=True), 1e-6)
skin = 0
for name, k in (('young_caucasian_male2', .55), ('young_caucasian_male', .45)): skin = skin + k * fetch(load([q for q in B.glob.glob(f'{B.MH}data/skins/{name}/*.png') if 'thumb' not in q][0]), A[..., :2])

# ---- as the head was treated: the painted shadow out, less rouge; then the very colour of the head along the rim
grey = skin @ np.array([.3, .6, .1], 'f4'); m = ok.astype('f4'); soft = g(grey * m, 34) / np.maximum(g(m, 34), 1e-3); level = np.median(grey[ok & (ch == 0)]); skin = skin / (np.clip(soft / level, .3, 1.8) ** .72)[..., None]; tone = np.stack([g(skin[..., k] * m, 40) / np.maximum(g(m, 40), 1e-3) for k in range(3)], 2); mean = np.median(tone[ok & (ch == 0)], 0); skin = skin / np.clip(tone / mean, .4, 2) ** .8
L_ = (skin @ np.array([.3, .6, .1], 'f4'))[..., None]; skin = L_ * (skin / np.maximum(L_, 1e-3)) ** .62
pic = load(K.ROOT + '/generated/people/hero-skin.jpg'); pic = cv2.GaussianBlur(pic, (0, 0), 5); hu = K.HA['uv'].reshape(-1, 2)[K.RIM] / 65535; there = pic[np.clip(((1 - hu[:, 1]) * pic.shape[0]).astype(int), 0, pic.shape[0] - 1), np.clip((hu[:, 0] * pic.shape[1]).astype(int), 0, pic.shape[1] - 1)]; rimP = K.HP[K.RIM]
left = rimP[:, 0] > -.002; rimP, there = rimP[left], there[left]; ij = np.argwhere(ok); d, i = cKDTree(X[ok]).query(rimP, k=60); blur = np.stack([g(skin[..., k] * m, 5) / np.maximum(g(m, 5), 1e-3) for k in range(3)], 2); here = blur[ij[i][..., 0], ij[i][..., 1]].mean(1); ratio = there / here; print('head over body along the rim', ratio.mean(0).round(3), 'spread', ratio.std(0).round(3))
all_ = np.exp(np.log(ratio).mean(0)); skin = skin * all_; dd, ii = cKDTree(rimP).query(X.reshape(-1, 3), k=5, distance_upper_bound=.16); w = np.where(np.isfinite(dd), 1 / (dd + .006) ** 2, 0); rr = np.r_[np.log(ratio / all_), np.zeros((1, 3))][np.minimum(ii, len(ratio))]; local = (rr * w[..., None]).sum(1) / np.maximum(w.sum(1), 1e-9)[:, None]; skin = skin * np.exp(local * (1 - smooth(.01, .15, np.where(np.isfinite(dd[:, 0]), dd[:, 0], 9)))[:, None]).reshape(S, S, 3)

# where the flat layout is cut the broad colour runs on: averaged over what lies near on him, not in the picture
small = np.argwhere(ok[4::8, 4::8]) * 8 + 4; Xs = X[small[:, 0], small[:, 1]]; broad = np.stack([g(skin[..., k] * m, 14) / np.maximum(g(m, 14), 1e-3) for k in range(3)], 2); c = np.log(np.maximum(broad[small[:, 0], small[:, 1]], 1e-3)); nr = NN[small[:, 0], small[:, 1]]; tree = cKDTree(Xs); d, i = tree.query(Xs, k=160); w = np.exp(-(d / .011) ** 2) * np.maximum((nr[i] * nr[:, None]).sum(2), .02); even = (c[i] * w[..., None]).sum(1) / w.sum(1)[:, None] - c
R_ = np.zeros((S // 8, S // 8, 3), 'f4'); O_ = np.zeros((S // 8, S // 8), 'f4'); R_[small[:, 0] // 8, small[:, 1] // 8] = even; O_[small[:, 0] // 8, small[:, 1] // 8] = 1; f_ = distance_transform_edt(O_ < .5, return_distances=False, return_indices=True); R_ = R_[f_[0], f_[1]]; skin = skin * np.exp(cv2.resize(R_, (S, S), interpolation=cv2.INTER_LINEAR))

# the small toes are black with painted hair and dirt there: only their broad colour is kept. And a foot is as brown as the shin above it
soles = smooth(.35, .75, -NN[..., 1]) * (X[..., 1] < .05); toes_ = smooth(.080, .100, X[..., 2]) * (ch == 4) * (1 - soles); wide = np.stack([g(np.minimum(skin[..., k], np.percentile(skin[ok & (ch == 4)][:, k], 80)) * m, 9) / np.maximum(g(m, 9), 1e-3) for k in range(3)], 2); calm_ = np.maximum(.85 * toes_, .72 * (ch == 4) * (1 - soles))[..., None]; skin = skin * (1 - calm_) + wide * calm_
shin = np.median(skin[(ch == 1) & (X[..., 1] < .22) & ok], 0); top_ = np.median(skin[(ch == 4) & (soles < .1) & (X[..., 1] > .03) & ok], 0); print('shin', shin.round(3), 'foot', top_.round(3)); skin = np.where((ch == 4)[..., None], skin * (shin / top_) * np.array([1.0, .985, .97], 'f4'), skin)

# ---- lines over the skin
st = K.Strokes(P); SIDE = 'L_'; W = K.ways(SIDE); r = lambda k: K.REST[SIDE + k]; onA = K.own1('upperarm01.L', 'upperarm02.L', 'lowerarm01.L', 'lowerarm02.L', 'wrist.L') > .35; onL = K.own1('lowerleg01.L', 'lowerleg02.L', 'foot.L', 'upperleg02.L') > .35; fold = {}
hand_v = K.own1(*[b + '.L' for b in K.WEIGHTS_ARM + ['wrist']]) > .3; foot_v = K.own1('foot.L', *[t + '.L' for t in K.TOES]) > .3
back = unit(np.cross(r('Finger1') - r('Hand'), r('Finger4') - r('Hand'))); back = back if (N[hand_v & (Z['palm'] < .1)] @ back).mean() > 0 else -back
def onto(p, d, on, reach=.009):
    """down onto the skin from the side d"""
    v = P[on & (N @ d > .25)]; q = v - p; h = q @ d; t = np.linalg.norm(q - h[:, None] * d, axis=1); m = t < reach * 2.2; k = np.exp(-(t[m] / reach * 1.4) ** 2); return p + d * ((h[m] * k).sum() / max(k.sum(), 1e-9)) if m.any() else p
def spline(c, step=.0004):
    c = np.array(c); c = np.vstack([2 * c[0] - c[1], c, 2 * c[-1] - c[-2]]); out = []
    for i in range(1, len(c) - 2):
        k = max(2, int(np.linalg.norm(c[i + 1] - c[i]) / step)); t = np.linspace(0, 1, k, endpoint=False)[:, None]; a, b, d, e = c[i - 1:i + 3]; out.append(.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t ** 2 + (3 * b - a - 3 * d + e) * t ** 3))
    return np.vstack(out + [c[-2:-1]])
def add(kind, c, amp, wide, ends=.18):
    q = spline(c); t = np.linspace(0, 1, len(q)); a = amp * np.minimum(1, np.minimum(t, 1 - t) / max(ends, 1e-3)) ** .7 if ends else np.full(len(q), amp); fold.setdefault(kind, []).append(np.c_[q, a, np.full(len(q), wide)])
arm = lambda n, pts: [st.at(SIDE, n, t, d, onA) for t, d in pts]; leg = lambda n, pts: [st.at(SIDE, n, t, d, onL) for t, d in pts]; J_ = lambda *l: rng.normal(0, 3, 1)[0]
def vein(limb, n, pts, amp, wide): add('vein', limb(n, [(t, d + rng.normal(0, 3)) for t, d in pts]), amp, wide)
# the veins of the forearm: the long one on the thumb's side, the one of the little finger's side, the middle one and what joins them
vein(arm, 'Forearm', [(.98, 58), (.86, 50), (.74, 62), (.60, 66), (.46, 84), (.32, 92), (.18, 108), (.04, 118)], .62, 1.7); vein(arm, 'Forearm', [(.96, -30), (.82, -44), (.66, -62), (.50, -84), (.34, -100), (.18, -122), (.06, -140)], .55, 1.6)
vein(arm, 'Forearm', [(.90, 172), (.74, 164), (.58, 172), (.42, 162), (.28, 168), (.12, 150)], .45, 1.5); vein(arm, 'Forearm', [(.60, 66), (.54, 40), (.44, 26), (.36, 8)], .42, 1.3); vein(arm, 'Forearm', [(.50, -84), (.44, -60), (.34, -44), (.26, -20)], .38, 1.3); vein(arm, 'Forearm', [(.18, 108), (.10, 134), (.04, 158), (-.02, 196)], .45, 1.6); vein(arm, 'Forearm', [(.42, 162), (.36, 186), (.24, 204)], .34, 1.3)
vein(arm, 'UpperArm', [(.96, 44), (.84, 40), (.70, 46), (.56, 44), (.42, 52), (.30, 50)], .42, 1.9); vein(arm, 'UpperArm', [(.96, -30), (.84, -52), (.70, -70), (.56, -84)], .32, 1.8)
vein(leg, 'Calf', [(.98, -40), (.86, -62), (.70, -78), (.54, -96), (.38, -112), (.22, -128), (.08, -132)], .34, 2.0); vein(leg, 'Calf', [(.54, -96), (.46, -120), (.36, -150), (.28, -170)], .28, 1.6); vein(leg, 'Calf', [(.92, 130), (.76, 140), (.60, 158), (.44, 172)], .26, 1.7); vein(leg, 'Calf', [(.70, 40), (.56, 60), (.42, 66), (.30, 84)], .20, 1.5)
# ---- the back of the hand
hj = r('Hand'); kn = [r(f'Finger{k}') for k in range(1, 5)]; fwd = unit(np.mean(kn, 0) - hj); across = unit(np.cross(back, fwd)); across = across if across @ (kn[0] - kn[3]) > 0 else -across; hp = lambda a, t, d=back: onto(hj + fwd * a + across * t, d, hand_v)
knuckle = [onto(k + fwd * .002, back, hand_v) for k in kn]; wrist = hp(-.004, 0)
for i, k in enumerate(kn): s_ = np.linspace(0, 1, 5); c = [(hj + fwd * .004 + across * (.009 - .006 * i)) * (1 - t) + k * t for t in s_ * .78]; add('sinew', [onto(q, back, hand_v) for q in c], [.40, .46, .38, .30][i], 2.6, .40)
q0, q1 = r('Finger0'), r('Finger01'); add('sinew', [onto(q0 * (1 - t) + q1 * t + across * .000, unit(back + across * .9), hand_v) for t in (0, .5, 1)], .55, 2.6, .35)
for i in range(3):  # between the knuckles, and the net over the back
    a, b = kn[i], kn[i + 1]; mid = (a + b) / 2; c = [mid - fwd * .002, mid - fwd * .016 + across * rng.normal(0, .002), mid - fwd * .032 - across * .004 * (i - 1)]; add('vein', [onto(q, back, hand_v) for q in c], .46, 2.1, .2)
net = lambda pts, a, w_: add('vein', [hp(x / 1e3, y / 1e3) for x, y in pts], a * .72, w_ * 1.35, .22)
L0 = np.linalg.norm(np.mean(kn, 0) - hj) * 1e3; net([(-6, 17), (L0 - 74, 15), (L0 - 62, 10), (L0 - 50, 5), (L0 - 36, 6), (L0 - 20, 11)], 1.05, 1.9); net([(L0 - 50, 5), (L0 - 42, -4), (L0 - 31, -9), (L0 - 16, -10)], .90, 1.7); net([(L0 - 42, -4), (L0 - 52, -13), (L0 - 68, -17), (-4, -17)], .48, 1.5); net([(L0 - 31, -9), (L0 - 25, -17), (L0 - 14, -21)], .40, 1.4)   # one that branches, as in the picture
def ringed(c, ax, up, off, a0, a1, on, rad=.013, k=7):
    """a crease round a finger at c, `off` millimetres farther out; degrees from the back"""
    x = np.cross(ax, up); out = []
    for d in np.linspace(a0, a1, k): w_ = up * np.cos(np.radians(d)) + x * np.sin(np.radians(d)); out.append(onto(c + ax * off * 1e-3, w_, on, .0035))
    return out
for q in range(5):
    j = [r(f'Finger{q}'), r(f'Finger{q}1'), r(f'Finger{q}2')]; own = K.own1(*[f'finger{q + 1}-{i}.L' for i in (1, 2, 3)]) > .25
    for i in (1, 2):
        ax = unit(j[i] - j[i - 1]); up = back if q else unit(back * .5 + across * .8); up = unit(up - ax * (up @ ax)); own_i = own
        for off in ((-2.6, -1.2, .2, 1.6, 3.0) if i == 1 else (-1.4, 0, 1.3)): add('crease', ringed(j[i], ax, up, off + rng.normal(0, .15), -52 + abs(off) * 5, 52 - abs(off) * 5, own_i), -.17 if i == 1 else -.13, .42, .3)
        for off in ((-1.0, 1.4) if i == 1 else (.2,)): add('crease', ringed(j[i], ax, up, off, 118, 242, own_i, k=8), -.34, .5, .25)
    if q: ax = unit(j[1] - j[0]); up = unit(back - ax * (back @ ax)); add('crease', ringed(j[0] + (j[1] - j[0]) * .52, ax, up, 0, 124, 236, own, k=8), -.32, .5, .25)
    add('knuckle', [onto(j[1], up if q else unit(back + across), own), onto(j[1] + unit(j[1] - j[0]) * .001, up, own)], .55, 5.0, 0)
for i, k in enumerate(knuckle):
    add('knuckle', [k - fwd * .003, k + fwd * .002], [.55, .65, .55, .45][i], 5.0, 0)
    if i: m_ = (knuckle[i - 1] + k) / 2; add('knuckle', [onto(m_ - fwd * .002, back, hand_v), onto(m_ + fwd * .008, back, hand_v)], -.40, 3.6, 0)   # each stands for itself
pl = lambda x, y: onto(hj + fwd * x / 1e3 + across * y / 1e3, -back, hand_v & (Z['palm'] > .3)); W0 = np.linalg.norm(kn[0] - kn[3]) * 500
add('crease', [pl(L0 - 14, W0 + 2), pl(L0 - 24, W0 * .55), pl(L0 - 44, W0 * .20), pl(L0 - 64, W0 * .12), pl(L0 - 78, W0 * .25)], -.42, .75, .2); add('crease', [pl(L0 - 15, W0 + 1), pl(L0 - 22, W0 * .35), pl(L0 - 32, -W0 * .3), pl(L0 - 44, -W0 * .85)], -.38, .7, .2); add('crease', [pl(L0 - 4, W0 * .55), pl(L0 - 11, W0 * .1), pl(L0 - 16, -W0 * .5), pl(L0 - 17, -W0 - 2)], -.38, .7, .2)
for q in range(4): k = kn[q]; add('callus', [onto(k - fwd * .006, -back, hand_v), onto(k - fwd * .004, -back, hand_v)], .45, 5.0, 0); add('callus', [onto(r(f'Finger{q + 1}') * .62 + r(f'Finger{q + 1}1') * .38, -back, hand_v), onto(r(f'Finger{q + 1}') * .58 + r(f'Finger{q + 1}1') * .42, -back, hand_v)], .30, 4.0, 0)
for t, a in ((.985, -.22), (.960, -.15)): add('crease', arm('Forearm', [(t + rng.normal(0, .003), d) for d in np.linspace(146, 218, 7)]), a, .9, .4)
for t in (.945, .97, .99, 1.01, 1.035): add('crease', arm('UpperArm', [(t, d) for d in np.linspace(158, 204, 5)]), -.22, .9, .3)
for t, a in ((.975, -.20), (1.0, -.26)): add('crease', arm('UpperArm', [(t, d) for d in np.linspace(-34, 36, 6)]), a, .8, .3)
for t in (.955, .975, .995, 1.02): add('crease', leg('Thigh', [(t, d) for d in np.linspace(-26, 26, 6)]), -.20, 1.0, .3)
for t in (.985, 1.01): add('crease', leg('Thigh', [(t, d) for d in np.linspace(150, 210, 6)]), -.26, .9, .3)
# ---- the foot: sinews to the toes, veins over the instep
up = np.array([0, 1., 0]); fo = r('Foot'); toe = [K.RAW[B.joint[f'l-toe-{k}-1']].mean(0) for k in range(1, 6)]
tp = np.array([P[K.own1(f'toe{k}-1.L') > .5].mean(0) for k in range(1, 6)]); fu = lambda p: onto(np.array([p[0], .01, p[2]]), up, foot_v & (N[:, 1] > .2), .007)
for k in range(5): a = fo + np.array([-.004, 0, .030]); add('sinew', [fu(a * (1 - t) + tp[k] * t) for t in (0, .3, .6, .86, 1.02)], [.45, .30, .28, .25, .20][k], [2.8, 2.3, 2.3, 2.2, 2.2][k], .3)
for pts, a in (([(.18, 0), (.42, -.2), (.66, -.1), (.84, .25)], .62), ([(.10, .6), (.36, .75), (.60, .6), (.78, .62)], .50), ([(.66, -.1), (.70, .3), (.66, .62)], .55), ([(.42, -.2), (.44, .3), (.36, .75)], .42), ([(.06, -.4), (.30, -.62), (.52, -.5), (.66, -.1)], .46)):
    c = []
    for t, s_ in pts: base = fo * (1 - t) + tp[2] * t; wide_ = (tp[4] - tp[0]) * (.30 + .28 * t); c.append(fu(base + wide_ * s_ * np.array([1, 0, 1])))
    add('vein', c, a, 2.2, .2)
for k in range(5):
    tk = K.own1(*[f'toe{k + 1}-{i}.L' for i in (1, 2, 3)]) > .5; c = P[tk]; top = c[c[:, 1] > np.percentile(c[:, 1], 45)]; mid = fu(top.mean(0)); 
    for off in ((-1.4, 0, 1.4) if k == 0 else (-.8, .8)): add('crease', [fu(mid + np.array([s_ * (.0042 if k else .0075), 0, off * 1e-3])) for s_ in (-1, -.4, .4, 1)], -.12, .6, .25)

# ---- their heights, millimetres, at every point of the picture
flatX, flatN = X[ok], NN[ok]; h = np.zeros(ok.sum(), 'f4'); mask = {}
for kind, l in fold.items():
    q = np.vstack(l); q[:, :3] = q[:, :3]; tree = cKDTree(q[:, :3]); reach = q[:, 4].max() * 2.6e-3 + .003; d, i = tree.query(flatX, distance_upper_bound=reach); m = np.isfinite(d); o = flatX[m] - q[i[m], :3]; b = (o * flatN[m]).sum(1); t = np.linalg.norm(o - b[:, None] * flatN[m], axis=1) * 1e3; k = np.exp(-(t / q[i[m], 4]) ** 2) * (np.abs(b) < .006); a = np.zeros(len(h), 'f4'); a[m] = q[i[m], 3] * k; c = np.zeros(ok.shape, 'f4'); c[ok] = a; mask[kind] = c; mask[kind] = g(c, 2.2) * 1.12 if kind in ('vein', 'sinew') else c; print(kind, len(l), 'lines', round(float(np.abs(a).max()), 2), 'mm')
grey = (skin @ np.array([.3, .6, .1], 'f4')); fine_ = np.clip(grey / np.maximum(g(grey, 5), 1e-3) - 1, -.25, .25); H_ = mask['vein'] + mask['sinew'] + mask['knuckle'] + mask['callus'] + mask['crease'] + .16 * fine_ * (nail < .1)
# folds do not run dead straight, nor equally deep
cloud = g(rng.standard_normal((S, S)), 3); cloud /= cloud.std(); H_ += mask['crease'] * .35 * cloud; cloud2 = g(rng.standard_normal((S, S)), 1.3); cloud2 /= cloud2.std(); H_ += .012 * cloud2 * ok
plate = smooth(.05, .5, nail); H_ = H_ * (1 - plate) + plate * (np.where(ch == 4, .42, .25) + .10 * np.clip(nail, 0, 2)) - .20 * np.exp(-((nail - .05) / .5) ** 2) * (along < .93)  # the plate, and the fold of skin round it
dens = np.array([K.DENSE[c] for c in K.CHARTS], 'f4')[np.clip(ch, 0, len(K.CHARTS) - 1)]; H_ = np.where(ok, H_, 0); far = distance_transform_edt(~ok, return_distances=False, return_indices=True); Hx = H_[far[0], far[1]]; Hx = g(Hx, .7); gx = cv2.Sobel(Hx, cv2.CV_32F, 1, 0, ksize=3) / 8 * dens; gy = -cv2.Sobel(Hx, cv2.CV_32F, 0, 1, ksize=3) / 8 * dens
nx, ny = np.clip(-gx * 1.0, -.9, .9), np.clip(-gy * 1.0, -.9, .9); edge = ok & (g(ok.astype('f4'), 1.5) > .985); nx, ny = nx * edge, ny * edge; deep = np.clip(-(Hx - g(Hx, 4)) / .16, 0, 1) * (1 - plate)
form = np.stack([.5 + .5 * nx, .5 + .5 * ny, deep], 2); form[~ok] = form[far[0], far[1]][~ok]

# ---- what is drawn in colour
def tint(k, c): skin[...] = skin * (1 + np.clip(k, 0, 1)[..., None] * (np.array(c, 'f4') - 1))
tint(g(mask['vein'], 1.4) * np.where(ch == 3, 1.2, 1.3), [.82, .95, 1.0]); tint(g(np.clip(mask['sinew'], 0, 1), 3) * .8 * (ch == 3), [1.06, 1.05, 1.04]); tint(np.clip(g(mask['sinew'], 9) * 1.6 - mask['sinew'] * 1.4, 0, 1) * (ch == 3), [.93, .90, .89]); tint(np.clip(g(mask['knuckle'], 3) * 1.5, 0, 1), [1.03, .90, .865]); tint(np.clip(-mask['crease'] * 1.7, 0, 1), [.84, .72, .68]); tint(deep * .5, [.84, .70, .66])
tint(palm, [1.17, 1.04, .98]); tint(mask['callus'] * 1.5, [1.05, 1.03, .86])
skin_mid = lambda sel: np.median(skin[sel], 0); arm_ = skin_mid(ok & (ch == 0)); print('arm before', arm_.round(3)); far_ = smooth(.05, .16, np.where(np.isfinite(dd[:, 0]), dd[:, 0], 9)).reshape(S, S); skin = skin * np.where((ch != 4)[..., None], np.exp(np.log(MID / arm_) * far_[..., None]), MID / arm_)
t_up = ((X - W['UpperArm'][0]) @ (W['UpperArm'][1] - W['UpperArm'][0])) / ((W['UpperArm'][1] - W['UpperArm'][0]) @ (W['UpperArm'][1] - W['UpperArm'][0])); isarm = (ch == 0) | (ch == 5)
el = np.exp(-(np.linalg.norm(X - (r('Forearm') - W['UpperArm'][3] * .035), axis=2) / .030) ** 2); kc = np.exp(-(np.linalg.norm(X - (r('Calf') + np.array([0, .005, .06])), axis=2) / .036) ** 2); tint(el * .6, [1.0, .84, .78]); tint(kc * .5, [1.0, .87, .82])
under = np.where(ch == 1, smooth(.60, .68, X[..., 1]), np.where(ch == 2, 1 - smooth(1.10, 1.30, X[..., 1]) * smooth(-.06, .02, X[..., 2] + .05), 0)); tint(under, [1.16, 1.20, 1.22])   # where the sun does not come
dor = .55 + .45 * smooth(-.1, .5, NN @ W['Forearm'][3]); sun = np.where(ch == 0, dor * (.22 * smooth(-.05, .30, t_up) + .78 * smooth(.80, 1.25, t_up)), np.where(ch == 1, 1 - smooth(.56, .66, X[..., 1]), np.where(ch == 4, 1, np.where(ch == 3, dor + (1 - dor) * smooth(.0, .06, (X - r('Hand')) @ unit(r('Hand') - r('Forearm'))), 0)))) * (1 - palm); tint(sun, [.88, .825, .785])   # and where it does all summer
blotch = g(rng.standard_normal((S, S)), 26); blotch /= blotch.std(); tint(np.clip(.5 + .25 * blotch * np.where((ch == 1) | (ch == 4), .4, 1), 0, 1), [1.03, .965, .95]); 
# a few moles, small ones for the most part, in loose company: more on the shoulder and the outside of the forearm, none on palm and nail
spots = np.zeros((S, S), 'f4'); where_ = np.argwhere(ok & (palm < .1) & (nail < .05)); thick_ = np.clip(1 + .9 * blotch, .05, 3)[where_[:, 0], where_[:, 1]] * np.where(ch[where_[:, 0], where_[:, 1]] == 3, .25, np.where(ch[where_[:, 0], where_[:, 1]] == 4, .1, 1)); pick_ = rng.choice(len(where_), 150, replace=False, p=thick_ / thick_.sum())
for y_, x_ in where_[pick_]:
    s_ = float(np.clip(rng.lognormal(-.55, .55), .28, 1.7)) * dens[y_, x_]; k_ = int(3 * s_ + 3); yy, xx = np.mgrid[-k_:k_ + 1, -k_:k_ + 1]; ang_ = rng.uniform(0, np.pi); u_ = xx * np.cos(ang_) + yy * np.sin(ang_); v_ = (yy * np.cos(ang_) - xx * np.sin(ang_)) * rng.uniform(1, 1.5); y0, x0 = max(0, y_ - k_), max(0, x_ - k_); cut_ = spots[y0:y_ + k_ + 1, x0:x_ + k_ + 1]; m_ = np.exp(-((u_ ** 2 + v_ ** 2) / s_ ** 2) ** 1.5) * rng.uniform(.18, .75); m_ = m_[y0 - y_ + k_:, x0 - x_ + k_:][:cut_.shape[0], :cut_.shape[1]]; np.maximum(cut_, m_, out=cut_)
tint(spots, [.52, .37, .31])
# a foot that walks: red at the edge of the heel, over the joints of the toes and on the two knobs of the ankle
if (ch == 4).any():
    foot_ = (ch == 4) * (nail < .05); an = r('Foot'); hz = X[(ch == 4) & ok][:, 2].min(); heel_ = np.exp(-((X[..., 1] - .012) / .010) ** 2) * (1 - smooth(hz + .022, hz + .055, X[..., 2])); toej = np.exp(-(np.min([np.linalg.norm(X - (q_ + np.array([0, .010, .004])), axis=2) for q_ in tp], 0) / .010) ** 2) * smooth(.1, .6, NN[..., 1]); knob = np.exp(-((np.abs(X[..., 0] - an[0]) - .036) / .012) ** 2 - ((X[..., 1] - an[1]) / .014) ** 2 - ((X[..., 2] - an[2]) / .016) ** 2)
    tint(foot_ * heel_ * .8, [1.06, .86, .82]); tint(foot_ * toej * .7, [1.04, .87, .83]); tint(foot_ * knob * .5, [1.03, .90, .87])
# The photographed leg is blotched orange, and redder than the arm: its colour is drawn towards that of the back of the hand, and of its large light and dark clouds half goes.
lum = (skin @ np.array([.3, .6, .1], 'f4'))[..., None]; leg0 = ((ch == 1) | (ch == 4)) & ok; w_ = g(leg0.astype('f4'), 34); cloud_ = g(np.where(leg0, np.log(np.maximum(lum[..., 0], 1e-3)), 0).astype('f4'), 34) / np.maximum(w_, 1e-3); lum = np.where(leg0[..., None], lum * np.exp(-.55 * (cloud_ - np.median(cloud_[leg0])))[..., None], lum); ratio = skin / np.maximum(lum, 1e-4); hand_c = np.median(ratio[(ch == 3) & (palm < .1) & ok], 0); leg_ = (((ch == 1) * (1 - smooth(.62, .74, X[..., 1])) + (ch == 4) * 1.) * .86)[..., None]; print('leg colour', np.median(ratio[(ch == 1) & ok], 0).round(3), 'hand', hand_c.round(3)); skin = np.where(ok[..., None], lum * (ratio * (1 - leg_) + hand_c * leg_), skin)
# The form in the colour: in open shade a hollow is darker and redder, a ridge a little lighter. Most on the legs, which one sees from behind all day.
much = np.select([ch == 1, ch == 4, ch == 0, ch == 3], [.80, .75, .50, .45], 0.) * (1 - palm); print('hollows, 5 and 95 of 100', np.percentile(hollow[(ch == 1) & ok], [5, 95]).round(2)); tint(np.clip(hollow, 0, 1) * much, [.80, .72, .69]); tint(np.clip(-hollow, 0, 1) * much * (ch != 3), [1.09, 1.075, 1.06])
def seamless(skin, wide=.020, reach=.050):
    """arm, trunk, hand, leg and foot are painted each for itself: within `reach` of a neighbour the broad colour of both becomes one"""
    at, col, nn_, own_ = [], [], [], []; soft_ = {}
    for k in range(len(K.CHARTS)):
        on = ok & (ch == k)
        if not on.any(): continue
        d_ = K.DENSE[K.CHARTS[k]]; w = np.maximum(g(on.astype('f4'), 7 * d_), 1e-3); soft_[k] = np.log(np.maximum(np.stack([g(skin[..., c] * on, 7 * d_) for c in range(3)], 2) / w[..., None], 1e-3)); step = max(1, int(round(4 * d_))); ij_ = np.argwhere(on); ij_ = ij_[(ij_ % step == 0).all(1)]; at.append(X[ij_[:, 0], ij_[:, 1]]); nn_.append(NN[ij_[:, 0], ij_[:, 1]]); col.append(soft_[k][ij_[:, 0], ij_[:, 1]]); own_.append(np.full(len(ij_), k))
    at, col, nn_, own_ = map(np.concatenate, (at, col, nn_, own_)); out = skin.copy()
    for k in soft_:
        other = own_ != k; me = own_ == k; tree = cKDTree(at[other]); near_, _ = tree.query(at[me]); go = near_ < reach; p_, n_ = at[me][go], nn_[me][go]; d_, i_ = cKDTree(at).query(p_, k=700, distance_upper_bound=wide * 2.6); i_ = np.minimum(i_, len(at) - 1); w = np.where(np.isfinite(d_), np.exp(-(d_ / wide) ** 2), 0) * np.maximum((nn_[i_] * n_[:, None]).sum(2), 0); add_ = ((col[i_] * w[..., None]).sum(1) / np.maximum(w.sum(1), 1e-9)[:, None] - col[me][go]) * (1 - smooth(.008, reach, near_[go]))[:, None]
        ij_ = np.argwhere(ok & (ch == k)); q_ = X[ij_[:, 0], ij_[:, 1]]; d_, i_ = cKDTree(at[me]).query(q_, k=6); full = np.zeros((me.sum(), 3)); full[np.where(go)[0]] = add_; w = 1 / (d_ + .0015) ** 2; out[ij_[:, 0], ij_[:, 1]] *= np.exp((full[i_] * w[..., None]).sum(1) / w.sum(1)[:, None]).astype('f4'); print('seam', K.CHARTS[k], 'most', np.abs(add_).max().round(2) if go.any() else 0)
    return out
tint((ch == 0) * (1 - palm), [1.0, .975, .915])   # the arm as brown as the neck, not pinker
skin = seamless(seamless(skin))
# in the pit of the arm it is dark: hair, and folds that no sun reaches; a fold that turns out there when the arm goes up is not a pale crumb
pit = 1 - smooth(.012, .036, np.sqrt((np.abs(X[..., 0]) - .193) ** 2 + (X[..., 1] - 1.333) ** 2 + ((X[..., 2] + .022) * .45) ** 2)); tint(pit * ((ch == 0) | (ch == 2)), [.46, .36, .31])
# hair on forearm and shin
def hairs(where, along_, count, long, seed):
    q = np.random.default_rng(seed); ij_ = np.argwhere(where > q.random(where.shape) * where.max()); ij_ = ij_[q.choice(len(ij_), min(count, len(ij_)), replace=False)]; img = np.zeros((2 * S, 2 * S), 'u1'); gy_, gx_ = np.gradient(along_)
    for y, x in ij_:
        v = np.array([gx_[y, x], gy_[y, x]]); nrm = np.linalg.norm(v)
        if nrm < 1e-9: continue
        v = v / nrm; a = q.normal(0, .35); v = np.array([v[0] * np.cos(a) - v[1] * np.sin(a), v[0] * np.sin(a) + v[1] * np.cos(a)]); l = long * dens[y, x] * q.uniform(.5, 1.2); e = np.array([x, y]) + v * l; cv2.line(img, (int(2 * x), int(2 * y)), (int(2 * e[0]), int(2 * e[1])), int(q.uniform(90, 210)), 1, cv2.LINE_AA)
    return cv2.resize(img, (S, S), interpolation=cv2.INTER_AREA).astype('f4') / 255 * ok
tf = ((X - W['Forearm'][0]) @ unit(W['Forearm'][1] - W['Forearm'][0])) / np.linalg.norm(W['Forearm'][1] - W['Forearm'][0]); tc = ((X - W['Calf'][0]) @ unit(W['Calf'][1] - W['Calf'][0])) / np.linalg.norm(W['Calf'][1] - W['Calf'][0]); dorsal = smooth(-.3, .7, NN @ W['Forearm'][3])
hair = hairs(isarm * smooth(.02, .3, tf) * (1 - smooth(.88, 1.0, tf)) * (.10 + .9 * dorsal), tf, 5200, 8, 3) * .5 + hairs((ch == 1) * smooth(.02, .22, tc) * (1 - smooth(.82, .96, tc)) * (.35 + .65 * smooth(-.4, .5, NN[..., 2])), tc, 7800, 9, 4) * .62
c = np.clip(hair, 0, .7)[..., None]; skin = skin * (1 - c) + np.array([.165, .125, .105]) / MID * c * .8
# nails: skin seen through horn, a pale moon, a pale worn edge with some dirt under it
if plate.max() > 0:
    base = np.median(skin[(plate < .1) & (ch == 3) & (palm < .1)], 0); horn = base * np.array([1.10, 1.04, 1.07]); moon = np.exp(-((along - .02) / .13) ** 2)[..., None]; rim_ = np.where(ch == 4, smooth(.80, .90, along), smooth(.86, .95, along))[..., None]; pc = horn * (1 + .10 * moon) * (1 - rim_) + base * np.array([1.32, 1.36, 1.38]) * rim_; dirt = np.exp(-((along - .865) / .030) ** 2)[..., None]; pc = pc * (1 - .38 * dirt); skin = skin * (1 - plate[..., None]) + pc * plate[..., None]
    ringd = np.exp(-((nail + .1) / .5) ** 2)[..., None] * (along < .9)[..., None]; skin = skin * (1 - ringd * np.array([.10, .20, .22]) * np.where(ch == 4, 1.8, 1)[..., None])
img = np.clip(skin, 0, 1); img = np.where(ok[..., None], img, img[far[0], far[1]])
save = lambda a, p, q: (Image.fromarray(np.uint8(np.round(np.clip(a, 0, 1) * 255))).save(p, quality=q, subsampling=0, optimize=True), print(p, round(os.path.getsize(p) / 1e6, 2), 'MB'))
save(srgb(img), OUT + '.jpg', 86); save(form, OUT + '-form.jpg', 88); print('rim colour of the head', there.mean(0).round(3), 'arm', img[ok & (ch == 0)].mean(0).round(3), 'hand', img[ok & (ch == 3) & (palm < .1)].mean(0).round(3))
