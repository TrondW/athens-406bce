"""The broad colour of Lykos' skin, read off the owner's five pictures: python3.11 pipeline/hero_face_tone.py
->  hero-face-tone.png beside the pictures (F.REF; not in the repository, as they are not)   512 x 512 in the flat layout of the head, first row is v = 1, square root of (tone / 4)

Needs the pictures, which are not in the repository; bake_hero_face.py needs only what this writes. For every picture:
the white sheen is taken off (what is left lies along the skin's own colour), the light is found as nine spherical
harmonics over the known shape and divided out, marks and optical flow lay the picture exactly on the layout. The five
are joined in two bands, the light that is still in them is taken out by comparing left with right. Eyes, brows, hair and
cloth are left out and grown over from the skin beside them. No pore, no hair and no line comes from here: all that is
finer than about a millimetre and a half is smoothed away, bake_hero_face.py makes its own."""
import os, sys
import numpy as np, cv2, scipy.sparse as sp, scipy.sparse.linalg as sl
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_hero_head as H
F, S, C, M = H.F, H.S, H.C, H.M; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = F.REF + 'hero-face-tone.png'; SEE = os.environ.get('SEE'); N = 1024
np.seterr(all='ignore'); smooth = H.smooth
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 1e-9, None) ** (1 / 2.4) - .055)
blur = lambda a, s: cv2.GaussianBlur(a.astype('f4'), (0, 0), s)
def fill(a, w, s): b = blur(w, s); return blur(a * (w if a.ndim == 2 else w[..., None]), s) / np.maximum(b if a.ndim == 2 else b[..., None], 1e-4)
def grown(a, w):
    """what is missing is grown over from its edge, soft: coarse to fine"""
    out = None
    for s in (96, 64, 40, 24, 14, 8, 4, 2):
        f = fill(a, w, s); k = np.clip(blur(w, s) * 6, 0, 1)[..., None]; out = f if out is None else out * (1 - k) + f * k
    return a * w[..., None] + out * (1 - w[..., None])
PIC = lin(cv2.imread(F.REF + 'lykos-face-five-views.jpg')[:, :, ::-1].astype(float) / 255).astype('f4'); RAW = cv2.imread(F.REF + 'lykos-face-five-views.jpg'); HSV = cv2.cvtColor(RAW, cv2.COLOR_BGR2HSV)
Z = H.Z; V = F.Views(F.picture(), float(Z['far'])); [V.p.__setitem__(str(n), q) for n, q in zip(Z['views'], Z['cams'])]
X = Z['X1'].astype(float); T1 = F.T1; Nm = C.normals(X, T1); NAMES = ['front', 'left34', 'right34', 'right', 'back34']; AO = C.sky(X, Nm, T1, k=64)

# ---- the layout: which point of the shape lies under every point of the picture
_, _, tri, uv, _, _ = H.meshes(); isl = np.repeat(np.concatenate([H.chart0[H.keep0]] * 4), 2) == 0; tri, uv = tri[isl], uv[isl]
flat = np.c_[uv.reshape(-1, 2)[:, 0] * N - .5, (1 - uv.reshape(-1, 2)[:, 1]) * N - .5, np.ones(len(uv) * 3)]; _, ti, b = C.raster(flat, np.arange(len(uv) * 3).reshape(-1, 3), N, N); on = ti >= 0; w = np.stack([1 - b.sum(-1), b[..., 0], b[..., 1]], -1); tt = tri[np.maximum(ti, 0)]
over = lambda a: np.einsum('hwk,hwk...->hw...', w, a[tt]); P, Q = over(X), over(Nm); Q /= np.linalg.norm(Q, axis=-1, keepdims=True) + 1e-9; ao = np.clip(over(AO), .02, 1) ** .8

def sh(n): x, y, z = n[..., 0], n[..., 1], n[..., 2]; return np.stack([np.ones_like(x), x, y, z, x * y, y * z, x * z, x * x - y * y, 3 * z * z - 1], -1)
def nudge(n):
    """how far picture and shape differ at the marks: a smooth field over the picture"""
    pic = V.pic[n]; cam = V.cam(n); at, d = [], []
    pt = lambda v, r: X[F.MIR[F.LOC[v]] if r else F.LOC[v]]
    for k, p in pic['points'].items():
        if k.startswith('iris'): continue
        base = k[:-1] if k[-1] in 'LR' and k[:-1] in M.POINT else k; vs = M.POINT.get(base) if base in M.POINT and k[-1] in 'LR' else M.MID.get(k)
        if vs is None: continue
        q = cam.see(np.mean([pt(v, k[-1] == 'R' and base != k) for v in vs], 0)[None])[0, :2]; at.append(q); d.append(np.array(p) - q)
    for k, c in pic['curves'].items():
        q = cam.see(np.array([pt(v, k[-1] == 'R') for v in M.CHAIN[k[:-1]]]))[:, :2]; i = np.linalg.norm(c[None] - q[:, None], axis=2).argmin(1); at += list(q); d += list(c[i] - q)
    at, d = np.array(at), np.clip(np.array(d), -5, 5); f = lambda q: (lambda k: (k @ d) / (k.sum(1, keepdims=True) + .35))(np.exp(-((q[:, None] - at[None]) ** 2).sum(2) / (2 * 7. ** 2))); return f
views = {}
for n in NAMES:
    cam = V.cam(n); x0, x1 = M.VIEWS[n]['box']; q = cam.see(P[on]); z, _, _ = C.raster(cam.see(X), T1, 2000, 1125); iy, ix = np.clip(q[:, 1].astype(int), 0, 1124), np.clip(q[:, 0].astype(int), 0, 1999); f = nudge(n); p = q[:, :2] + np.concatenate([f(a) for a in np.array_split(q[:, :2], 40)])
    eye = cam.eye() - P[on]; eye /= np.linalg.norm(eye, axis=1, keepdims=True); face = np.sum(eye * Q[on], 1); near = np.stack([z[np.clip(iy + a, 0, 1124), np.clip(ix + c_, 0, 1999)] for a in (-1, 0, 1) for c_ in (-1, 0, 1)]).max(0); seen = (q[:, 2] < near + .0025) & (p[:, 0] > x0 + 2) & (p[:, 0] < x1 - 2)
    mp = np.full((N, N, 2), -9, 'f4'); mp[on] = p - .5
    smap = lambda im: cv2.remap(im, mp[..., 0], mp[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE) * (on if im.ndim == 2 else on[..., None])
    # skin or not: hair and cloth and the white ground
    hs = HSV; skin = ((hs[..., 1] > 62) & (hs[..., 2] > 60) & ((hs[..., 0] < 21) | (hs[..., 0] > 170))).astype('u1'); skin = cv2.erode(cv2.morphologyEx(skin, cv2.MORPH_OPEN, np.ones((3, 3))), np.ones((3, 3)))
    dark = ((hs[..., 2] < 118) & (np.arange(1125)[:, None] < 452)).astype('u1'); skin = (skin * (1 - cv2.dilate(dark, np.ones((9, 9))))).astype('f4')  # strands over the forehead
    fw = np.zeros((N, N), 'f4'); fw[on] = seen * smooth(.12, .55, face); views[n] = dict(raw=smap(PIC), w=fw * (smap(skin) > .6), f=fw)
# ---- left out: eyes, brows, hair over the forehead, the ground beyond the cloth
reg, ear = H.regions(); R = {k: over(v) for k, v in reg.items()}; DEEP = over(np.maximum(S.socket(False)[1], S.socket(True)[1]).astype(float)); y, xa, zc = P[..., 1], np.abs(P[..., 0]), P[..., 2]
cam = V.cam('front'); q = cam.see(P[on]); brow = np.zeros((N, N), bool); lids = np.zeros((N, N), bool)
def poly(p, grow): im = np.zeros((1125 * 2, 4000), 'u1'); cv2.fillPoly(im, [np.round(np.array(p) * 16).astype(int)], 255, shift=3); d = cv2.distanceTransform(255 - im, cv2.DIST_L2, 5) <= grow * 2; return d[np.clip((q[:, 1] * 2).astype(int), 0, 2249), np.clip((q[:, 0] * 2).astype(int), 0, 3999)]
fr = zc[on] > 0
for k in ('browR', 'browL'): brow[on] |= poly(M.VIEWS['front'][k], 2.6) & fr
cu = M.VIEWS['front']['curves']
for s in 'RL': lids[on] |= poly(cu['lidUp' + s] + cu['lidLow' + s][::-1], 1.6) & fr
hair = (R['scalp'] > .02) | (y > .062) & (zc > -.03); bad = on & (brow | lids | (DEEP > 0) | hair)
lip = np.clip(R['lip'], 0, 1); plain = on & ~bad & (lip < .02)
# ---- sheen off, light out
tone = np.ones((N, N), 'f4')
for n, v in views.items():
    k = v['w'] * plain; I = v['raw']; lum = I.sum(-1); m = k > .3; lo = m & (lum < np.percentile(lum[m], 70)) & (lum > np.percentile(lum[m], 15)); ch = np.median(I[lo] / lum[lo][:, None], 0); A = np.c_[ch, np.ones(3) / 3]; s = np.linalg.lstsq(A, I.reshape(-1, 3).T, rcond=None)[0]; sheen = np.clip(s[1].reshape(N, N), 0, None); sheen = np.minimum(blur(sheen, 1.2), sheen + .02)
    # only what stands out above the slow change of colour is sheen
    base = fill(sheen, k + 1e-4, 26); v['d'] = np.clip(I - (np.clip(sheen - .55 * base, 0, None) * .8)[..., None] / 3 * [1., 1., 1.], .004, None); v['sheen'] = sheen; v['chroma'] = ch
for again in range(5):
    top = np.zeros((N, N)); sw = np.zeros((N, N))
    for n, v in views.items():
        m = plain & (v['w'] > .15); g = v['d'][..., 0] * .6 + v['d'][..., 1] * .4; Hs = sh(Q[m]) * ao[m][:, None]; a = tone[m]; k = v['w'][m].astype(float)
        for _ in range(4): AA = Hs * a[:, None]; reg_ = np.diag([0, .01, .01, .01, .06, .06, .06, .06, .06]) * len(a) * .02; l = np.linalg.solve(AA.T @ (AA * k[:, None]) + reg_, AA.T @ (g[m] * k)); r = g[m] - AA @ l; sg = 1.5 * np.median(np.abs(r)) + 1e-4; k = v['w'][m] / (1 + (r / (2.5 * sg)) ** 2)
        lit = np.maximum(sh(Q) @ l, .02 * np.abs(l[0]) + .02) * ao; v['lit'] = np.where(on, lit, 1); t = g / v['lit']; top += v['w'] ** 2 * t; sw += v['w'] ** 2
    t = np.where(sw > .01, top / np.maximum(sw, 1e-4), 1); k = ((sw > .01) & on & ~bad).astype('f4'); tone = np.clip(fill(t, k + 1e-5, 9), .15, 3); tone /= np.median(tone[plain & (sw > .01)])
for n, v in views.items():
    a = v['d'] / v['lit'][..., None]; m = plain & (v['w'] > .4); v['a'] = a / np.median(a[m], 0); print(n, 'light', np.round(v['chroma'], 3), 'over', int(m.sum()))
# ---- laid on each other: every other picture is moved over the front one by optical flow in the layout itself
def grey(a, k): g = np.log(np.clip(a.mean(-1), .02, 5)); mu = fill(g, k + 1e-4, 14); return np.clip((g - mu) * 230 + 128, 0, 255) * (k > .05) + 128 * (k <= .05)
order = ['front', 'left34', 'right34', 'right', 'back34']; acc = views['front']; ref, kr = acc['a'].copy(), acc['w'] * ~brow
yy, xx = np.mgrid[0:N, 0:N].astype('f4')
for n in order[1:]:
    v = views[n]; k = np.minimum(kr, v['w']); both = cv2.erode((k > .12).astype('u1'), np.ones((9, 9))) > 0
    if both.sum() > 4000:
        D = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); D.setFinestScale(1); D.setPatchSize(16); D.setPatchStride(4); fl = D.calc(grey(ref, both * 1.).astype('u1'), grey(v['a'], both * 1.).astype('u1'), None); ok = (both & (np.linalg.norm(fl, axis=-1) < 14)).astype('f4'); fl = fill(fl, ok * k + 1e-5, 12) * np.clip(blur(ok, 12) * 3, 0, 1)[..., None]
        for key in ('a', 'w', 'raw'): v[key] = cv2.remap(v[key].astype('f4'), xx + fl[..., 0], yy + fl[..., 1], cv2.INTER_LINEAR)
        print(n, 'moved', np.linalg.norm(fl[both], axis=1).mean().round(2), 'points of', N)
    new = v['w'] > kr * 1.3; ref = np.where(new[..., None], v['a'], ref); kr = np.maximum(kr, v['w'])
# ---- joined in two bands; the first says how bright and what hue, the finer one what is drawn there
prior = dict(front=1.25, left34=1., right34=1., right=.9, back34=.5); ks = {n: v['w'] * prior[n] for n, v in views.items()}; good = ~(brow | lids | (DEEP > 0) | hair)
low = {n: fill(np.log(np.clip(v['a'], .03, 6)), (ks[n] * good) ** 2 + 1e-6, 12) for n, v in views.items()}; sl_ = sum(blur((ks[n] * good) ** 2, 12) for n in views); L = sum(low[n] * blur((ks[n] * good) ** 2, 12)[..., None] for n in views) / np.maximum(sl_, 1e-6)[..., None]
hw = {n: ks[n] ** 9 for n in views}; sh_ = sum(hw.values()); Hi = sum((np.log(np.clip(v['a'], .03, 6)) - low[n]) * hw[n][..., None] for n, v in views.items()) / np.maximum(sh_, 1e-9)[..., None]
# where the light had to be guessed (hollows, under the chin, seen flat, hard by the hair) the skin beside it knows better
open_ = over(AO); under = smooth(.30, -.25, -Q[..., 1]) ; trust = smooth(.28, .55, open_) * (.12 + .88 * np.clip(under, 0, 1)); edge = cv2.erode((((sum(ks.values()) > .12) & on & good)).astype('u1'), np.ones((9, 9))).astype('f4')
nostril = np.minimum.reduce([np.linalg.norm(P - X[F.MIR[F.LOC[7114]] if r else F.LOC[7114]], axis=-1) for r in (0, 1)]); trust *= smooth(.004, .010, nostril); lipz = np.clip(blur(lip, 2) * 1.4, 0, 1)
have = edge * np.maximum(trust, .7 * lipz * (R['lip'] > .4)); A = np.where((edge > 0)[..., None], L + np.clip(Hi, -1.2, .7), 0)
A = grown(A, np.clip(have, 0, 1))
# ---- what is left of the light: compare left with right
mir = np.zeros((N, N, 2), 'f4'); from scipy.spatial import cKDTree
ys, xs = np.where(on); tree = cKDTree(P[on]); d, i = tree.query(P[on] * [-1, 1, 1]); mir[on] = np.c_[xs[i], ys[i]]; flipd = lambda a: cv2.remap(a.astype('f4'), mir[..., 0], mir[..., 1], cv2.INTER_LINEAR)
ink = on * 1. + 1e-5; even = lambda a, s, k: a + k * (.5 * (lambda w: w + flipd(w))(fill(a, ink, s)) - fill(a, ink, s)) * on[..., None]
A = even(A, 22, .9)
# folds and rims come from the shape and from the light of the game: here they are only hinted at. Beard and lips are colour, they stay
beard = np.clip(blur(R['beard'], 6), 0, 1); stay = np.clip(np.maximum(lipz, 1. * beard), 0, 1)[..., None]; g_ = A @ np.array([.4, .45, .15], 'f4'); wide = fill(g_, ink, 9); A = A - (.62 * (1 - stay[..., 0]) * (g_ - wide))[..., None]
far = fill(g_, ink, 40); drop = (1 - stay[..., 0]) * (1 - np.clip(blur(R['lid'], 3), 0, 1)); A = A - (.45 * drop * np.clip(wide - far, -.8, .8))[..., None]
c_ = A - (A @ np.array([.4, .45, .15], 'f4'))[..., None]; A = A - c_ + np.clip(c_, -.42, .30)
# only beard, lips and lids are drawn; the rest is broad, and nearly alike on both sides: what one side has alone is light or a hair of his head
A = np.where(on[..., None], A, 0); front_ = smooth(-.035, -.005, zc) * smooth(-.112, -.100, y); hairy = beard * smooth(-.075, -.050, zc) * smooth(-.146, -.122, y); keep = np.clip(np.maximum.reduce([lipz, .95 * hairy, .55 * np.clip(blur(R['lid'], 3), 0, 1), .30 * front_]), 0, 1)
fill1 = lambda a: a * on[..., None] + grown(a, on.astype('f4')) * ~on[..., None]
A = A + .72 * (.5 * (A + flipd(A)) - A) * on[..., None]; wide = fill(A, ink, 26); A = wide * (1 - keep[..., None]) + A * keep[..., None]
side_ = np.clip(1 - np.maximum.reduce([front_, hairy, over(ear.astype(float))]), 0, 1)[..., None]; calm = np.median(A[on & (xa < .05) & (y < -.125) & (zc > -.03)], 0); A = A * (1 - .85 * side_) + calm * .85 * side_
T = np.exp(A); T = fill(T, ink, 2.6)
if SEE:
    for n, v in views.items(): cv2.imwrite(f'{SEE}/tone-{n}.jpg', np.uint8(255 * np.clip(srgb(v['a'] * v['w'][..., None] * [.36, .17, .10]), 0, 1))[:, :, ::-1])
    cv2.imwrite(f'{SEE}/tone-have.jpg', np.uint8(have * 255))
cheek = on & (np.abs(xa - .040) < .012) & (np.abs(y + .035) < .012) & (zc > -.02); T = T / np.median(T[cheek], 0); T = grown(np.where(on[..., None], T, 0), on.astype('f4'))
hue = sum(v['chroma'] / v['chroma'][0] for v in views.values()) / len(views); print('his tan in the pictures, red = 1:', hue.round(3))
cv2.imwrite(OUT, np.round(np.clip(cv2.resize(np.sqrt(np.clip(T, 0, 4) / 4), (512, 512), interpolation=cv2.INTER_AREA), 0, 1) * 255).astype('u1')[:, :, ::-1]); print(OUT, os.path.getsize(OUT) // 1024, 'KB')
if SEE: cv2.imwrite(f'{SEE}/tone.jpg', np.uint8(255 * np.clip(srgb(T * [.40, .185, .11]), 0, 1))[:, :, ::-1])
