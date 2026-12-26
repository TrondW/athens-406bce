"""Reads from the owner's five pictures of Lykos how his hair lies, hair by hair, and lays it round his own head.
Used by pipeline/build_hero_hair.py. The pictures are the owner's: they stay outside the repository (REF), and nothing that is
worked out here is written down but the hairs themselves.

  1. The five lenses are known from the fit of his head to the pictures (tools/hero-stage-page.js, the views `like-…`).
  2. Shell: how thick the hair is over each place of the skull. At the rim of the head each picture says it directly: there
     the hair has to reach its outline, and where a picture shows skin there is none. Between these places it is evened out.
  3. Lie: which way the hairs run at each point of a picture, from the slopes of its light and dark. Root and tip a picture
     does not tell; that is taken from the locks laid by hand (hero_hair_locks.py).
  4. Hairs: from places evenly spread over the shell each hair is followed through the picture that sees the place best, back
     towards its root and on to its tip, and lifted onto the shell. What is darker than its surroundings lies deeper.
     Each point keeps how light it was there beside what lies round it, finely and by tufts.
  5. The one side that no picture shows (behind his left ear) gets the hairs of the other one, a little higher and turned."""
import os, sys
import numpy as np, cv2
from scipy import ndimage as nd, sparse as sp
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
import hero_hair_locks as H
REF = os.environ.get('HERO_PICTURES', '/Volumes/Loadstar/Code/athens-work/hero10/reference/'); PICTURE = REF + '/lykos-face-five-views.jpg'
if not os.path.exists(PICTURE): sys.exit("The owner's pictures of Lykos are not here (" + PICTURE + '). They are not in the repository; say where they are with HERO_PICTURES. hero-hair.bin stays as it is.')
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
MID = np.array([0, 1.70, .005]); AT = np.array([0, 1.641, .02]); Z = 2; CX, CY = 200, 340   # Z points of work for one of the picture: 0.22 mm; where AT lies in the crop, in points of the picture
# lens, up, field of view, where AT lies in the picture, from where to where this view goes, corner of the crop the locks were laid on
VIEWS = dict(front=([-.0131, 1.6651, 2.5180], [.0001, .9999, .0141], 8.183, (202.2, 571.9), 0), left=([1.2055, 1.6434, 2.1970], [.0272, .9996, .0109], 8.180, (1798.1, 573.9), 1600),
    right=([-1.2187, 1.6153, 2.1890], [-.0286, .9993, .0234], 8.210, (600.3, 573.9), 400), side=([-2.2878, 1.6342, .9032], [-.0315, .9995, -.0087], 8.455, (994.6, 570.4), 800), back=([-1.9221, 1.7112, -1.3952], [.0218, .9996, -.0202], 8.698, (1404.5, 571.5), 1200))
SHEET = cv2.imread(PICTURE)
class View:
    def __init__(s, name):
        eye, up, fov, s.at, s.x0 = VIEWS[name]; s.name = name; s.eye = np.array(eye); s.f = unit(AT - s.eye); s.r = unit(np.cross(s.f, up)); s.u = np.cross(s.r, s.f); s.F = 306 * Z / np.tan(np.radians(fov) / 2)
        im = np.full_like(SHEET, 255); im[:, s.x0:s.x0 + 400] = SHEET[:, s.x0:s.x0 + 400]; x, y = s.at
        s.im = cv2.warpAffine(im, np.array([[Z, 0, -(x - CX) * Z + (Z - 1) / 2], [0, Z, -(y - CY) * Z + (Z - 1) / 2]], float), (400 * Z, 640 * Z), flags=cv2.INTER_CUBIC, borderValue=(255, 255, 255)).astype(np.float32); s.h, s.w = s.im.shape[:2]
    def see(s, p): d = p - s.eye; z = d @ s.f; return np.stack([CX * Z + s.F * (d @ s.r) / z, CY * Z - s.F * (d @ s.u) / z], -1), z
    def ray(s, q): return s.f + ((q[..., 0] - CX * Z) / s.F)[..., None] * s.r - ((q[..., 1] - CY * Z) / s.F)[..., None] * s.u      # a step of 1 along the axis of the lens
    def laid(s, p): """a point of the old frames the locks were drawn in -> a point of this one"""; p = np.asarray(p, float); return np.stack([(s.x0 + p[..., 0] / 1.5 - s.at[0] + CX) * Z, (258 + (p[..., 1] + 6) / 1.5 - s.at[1] + CY) * Z], -1)
    def read(s, m, q, fill=0.): return nd.map_coordinates(m, [q[..., 1], q[..., 0]], order=1, mode='constant', cval=fill)
def look(v, head, bare):
    """what is hair, what is he at all, how it lies and how light it is"""
    im = cv2.GaussianBlur(v.im, (0, 0), 1.4); B, G, R = im[..., 0], im[..., 1], im[..., 2]; v.lum = .114 * v.im[..., 0] + .587 * v.im[..., 1] + .299 * v.im[..., 2]; lum = .114 * B + .587 * G + .299 * R
    person = (B < 205).astype('u1'); person = cv2.morphologyEx(cv2.morphologyEx(person, cv2.MORPH_CLOSE, np.ones((9, 9), 'u1')), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))); v.he = person
    pale = smooth(118, 150, R) * smooth(38, 62, R - B); h = (1 - pale) * (1 - smooth(165, 200, B)) * (1 - smooth(.50, .60, (R - B) / np.maximum(R, 1)) * smooth(70, 90, R))
    # Brows, eyes and beard are dark too: the bare face of his head stands before them.
    q, _ = v.see(head); f = np.zeros(v.lum.shape, 'u1'); [cv2.fillConvexPoly(f, np.round(q[t]).astype(int), 1) for t in bare[np.einsum('ij,ij->i', np.cross(head[bare[:, 1]] - head[bare[:, 0]], head[bare[:, 2]] - head[bare[:, 0]]), head[bare[:, 0]] - v.eye) < 0]]; f = cv2.erode(f, np.ones((5, 5), 'u1'))
    # Lit strands on the brow are nearly as light as skin in shade, but always darker than the skin beside them.
    light = cv2.GaussianBlur(cv2.dilate(cv2.GaussianBlur(lum, (0, 0), 1.2), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))), (0, 0), 6); brow = v.see(np.array([[0, 1.716, .10]]))[0][0, 1]; yy_ = yy = np.mgrid[0:v.h, 0:v.w][0]; h = np.where((yy < brow) & (B < 190) & (lum < .70 * light), 1., h)
    m = cv2.morphologyEx(((h > .5) & (f == 0)).astype('u1'), cv2.MORPH_OPEN, np.ones((2, 2), 'u1')); _, l, st, _ = cv2.connectedComponentsWithStats(m); m = ((l > 0) & (st[l, 4] > 160) & (yy < brow) | (l == 1 + np.argmax(st[1:, 4]))).astype('u1'); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), 'u1')); v.hair = m; v.solid = cv2.GaussianBlur(cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31))).astype(np.float32), (0, 0), 2.); v.soft = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.5)
    # Two outlines: the whole one, with the loops and tufts that stand off, and that of the thick hair under them (what covers more than half of a finger-tip).
    far = lambda m: cv2.distanceTransform(m, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - m, cv2.DIST_L2, 5); v.whole = far(person); full = (cv2.GaussianBlur((B < 205).astype(np.float32), (0, 0), 7.) > .62).astype('u1'); full = cv2.morphologyEx(full, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31))); v.inside = far(np.where((yy < brow + 60) & (v.whole < 40), full & person, person).astype('u1'))
    # Light and dark beside what lies round it, only among the hair.
    lg = np.log(np.clip(v.lum, 6, 250)); w = cv2.erode(m, np.ones((5, 5), 'u1')).astype(np.float32); blur = lambda s: cv2.GaussianBlur(lg * w, (0, 0), s) / np.maximum(cv2.GaussianBlur(w, (0, 0), s), 1e-3)
    wide = blur(38.); v.fine = np.where(w > 0, np.minimum(blur(.6) - wide, .75), -.12).astype(np.float32); v.tuft = np.where(w > 0, np.minimum(blur(6.) - wide, .40), -.12).astype(np.float32); v.broad = wide
    # The lie of the hair: across it the light changes most. Twice the angle, so that both ways along a hair are one.
    g = cv2.GaussianBlur(np.where(m > 0, lg, wide), (0, 0), 1.1); gx, gy = cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1); a, b = gy * gy - gx * gx, -2 * gx * gy; e = gx * gx + gy * gy + 1e-7; w = cv2.erode(m, np.ones((3, 3), 'u1')).astype(np.float32); k = e ** -.6 * w; bl = lambda x, s: cv2.GaussianBlur(x * k, (0, 0), s)
    f1 = np.stack([bl(a, 3.2), bl(b, 3.2)]) / (bl(e, 3.2) + 1e-6); f2 = np.stack([bl(a, 9.), bl(b, 9.)]) / (bl(e, 9.) + 1e-6); f3 = np.stack([bl(a, 24.), bl(b, 24.)]) / (bl(e, 24.) + 1e-6); back_ = 0. if v.name in ('front', 'left') else smooth(v.see(np.array([[-.05, 1.775, -.03]]))[0][0, 1], v.see(np.array([[-.05, 1.755, -.03]]))[0][0, 1], yy_.astype(float)) * (1. if v.name == 'back' else smooth(v.see(np.array([[-.06, 1.74, .045]]))[0][0, 0], v.see(np.array([[-.06, 1.74, .025]]))[0][0, 0], np.mgrid[0:v.h, 0:v.w][1].astype(float))); v.two = f1 * (1 - .55 * back_) + (.45 + .9 * back_) * f2 + (.2 + .8 * back_) * f3; v.sure = np.hypot(*f1)
    # Root and tip: from the locks laid by hand.
    P, D = [], []
    for name, deg in H.VIEWS.items():
        if name != v.name: continue
        for l in H.locks() + [(d, 0, 0, p, True) for d, p in H.singles()]:
            if l[0] == deg: p = v.laid(l[3]); n = np.maximum(2, (np.linalg.norm(np.diff(p, axis=0), axis=1) / 6).astype(int)); [(P.extend(p[i] + np.linspace(0, 1, k)[:, None] * (p[i + 1] - p[i])), D.extend([unit(p[i + 1] - p[i])] * k)) for i, k in enumerate(n)]
    P, D = np.array(P), np.array(D); yy, xx = np.mgrid[0:v.h:4, 0:v.w:4]; d, i = cKDTree(P).query(np.c_[xx.ravel(), yy.ravel()], k=24); w = np.exp(-(d / 26) ** 2) + 1e-3 / (1 + d); way = (D[i] * w[..., None]).sum(1).reshape(*xx.shape, 2); v.way = np.stack([cv2.resize(way[..., k].astype(np.float32), (v.w, v.h)) for k in range(2)])
    # Where hair ends over skin the edge itself is the strongest line of all, and no hair runs along it: there the hand is asked.
    skin_ = ((v.he > 0) & (m == 0) & (yy_ < v.see(np.array([[0, 1.66, .1]]))[0][0, 1])).astype('u1'); rand = np.exp(-(cv2.distanceTransform(1 - skin_, cv2.DIST_L2, 5) / 13) ** 2); near = cv2.resize(np.exp(-(d[:, 0].reshape(xx.shape) / 30) ** 2).astype(np.float32), (v.w, v.h)); e = unit(np.moveaxis(v.way, 0, -1)); v.two = v.two + (1.6 * rand * near) * np.stack([e[..., 0] ** 2 - e[..., 1] ** 2, 2 * e[..., 0] * e[..., 1]])
    return v
def shell(views, SK, SN, prior):
    """height of the hair over places spread evenly on the skull"""
    pick = np.unique(np.round(SK / .0034).astype(int), axis=0, return_index=True)[1]; pick = pick[SK[pick, 1] > 1.572]; c, n = SK[pick], SN[pick]; m = len(c); _, nb = cKDTree(c).query(c, k=10); ij = np.repeat(np.arange(m), 9); L = sp.csr_matrix((np.full(9 * m, -1 / 9), (ij, nb[:, 1:].ravel())), (m, m)) + sp.eye(m); L2 = (L.T @ L) * 9.; h = prior(c) * .75; pr = h.copy()
    for turn in range(9):
        w, t = np.full(m, .004), np.full(m, .004) * pr
        for v in views:
            p = c + n * h[:, None]; q, z = v.see(p); to = unit(v.eye - p); face = np.sum(n * to, 1); mm = z / v.F; s = v.read(v.inside.astype(np.float32), q, -60.) * mm; plane = np.sqrt(np.maximum(1 - face ** 2, .09)); head_ = smooth(1.585, 1.61, c[:, 1])
            rim = smooth(.24, .05, np.abs(face)) * (np.abs(s) < .018) * head_; w += rim; t += rim * (h + s)
            out = (s < -.0004) & (s > -.03) * (head_ > .5); w += 3. * out; t += 3. * out * np.maximum(h + s / plane, 0)      # nothing of it may stand outside his outline
            q0, _ = v.see(c); skin = (v.read(v.soft, q0) < .15) & (v.read(v.he.astype(np.float32), q0) > .9) & (face > .3) & (c[:, 1] < 1.76); w += .7 * skin
        h = np.clip(spsolve((sp.diags(w) + L2 * .012).tocsc(), t), 0, .034)
    return cKDTree(c), c, n, h
def depth(v, SK, SN, high, skin, G=8):
    """how far away the shell is for each point of the picture"""
    p = SK + SN * high(SK)[:, None]; q, z = v.see(p); face = np.sum(SN * unit(v.eye - p), 1); k = face > -.1; H_, W_ = v.h // G, v.w // G; i = np.clip((q[k] / G).astype(int), 0, [W_ - 1, H_ - 1]); m = np.full(H_ * W_, 9.); np.minimum.at(m, i[:, 1] * W_ + i[:, 0], z[k]); m = m.reshape(H_, W_)
    bad = m > 8; j = nd.distance_transform_edt(bad, return_distances=False, return_indices=True); m = m[tuple(j)]; m = nd.gaussian_filter(nd.median_filter(m, 3), .8); far = nd.distance_transform_edt(bad); v.z = cv2.resize(m.astype(np.float32), (v.w, v.h), interpolation=cv2.INTER_LINEAR); v.hits = cv2.resize((far < 4).astype(np.float32), (v.w, v.h))
    yy, xx = np.mgrid[0:H_, 0:W_]; c = np.stack([(xx + .5) * G, (yy + .5) * G], -1).reshape(-1, 2); p = v.eye + v.ray(c) * m.ravel()[:, None]; n = skin(p, 6)[1]; v.face = cv2.resize(np.sum(n * unit(v.eye - p), 1).reshape(H_, W_).astype(np.float32), (v.w, v.h), interpolation=cv2.INTER_LINEAR)
    return v
GRAZE = .27      # where a lens only grazes the hair its picture is squeezed together: nothing is taken from there
def follow(v, q0, sign, steps=80, ds=2.4, turn=.34, free=False):
    """from q0 along the lie of the hair, forwards (sign 1) or back: (hairs, steps, 2) and how many of the steps count"""
    q = q0.copy(); n = len(q); line = [q.copy()]; alive = np.ones(n, bool); many = np.ones(n, int); d = None
    for k in range(steps):
        a, b = v.read(v.two[0], q), v.read(v.two[1], q); t = .5 * np.arctan2(b, a); e = np.stack([np.cos(t), np.sin(t)], -1); w = np.stack([v.read(v.way[0], q), v.read(v.way[1], q)], -1) * sign; d0 = unit(w) if d is None else d; e *= np.where(np.sum(e * d0, 1) < 0, -1, 1)[:, None]
        if d is None: d = e
        else: c = np.clip(np.sum(e * d, 1), -1, 1); alive &= c > np.cos(turn * 2.6); d = unit(d + e * .8)
        q = q + d * ds; alive &= (v.read(v.soft, q) > (.12 if free else .42)) & (free | (v.read(v.hits, q) > .5) & (v.read(v.face, q) > GRAZE)); many += alive; line.append(q.copy())
    return np.stack(line, 1), many

STEPS = 21      # points of a hair while it is worked on: the first six rise out of the skin, the others are seen
def along(X, k):
    """each curve again with k points, evenly along it. X: hairs x points x 3 or more (the first three are the place)"""
    d = np.linalg.norm(np.diff(X[..., :3], axis=1), axis=2) + 1e-7; run = np.c_[np.zeros(len(X)), np.cumsum(d, 1)]; want = np.linspace(0, 1, k)[None] * run[:, -1:]; i = np.clip((run[:, None, :] <= want[..., None] + 1e-9).sum(2) - 1, 0, X.shape[1] - 2); j = np.arange(len(X))[:, None]; f = ((want - run[j, i]) / d[j, i])[..., None]; return X[j, i] * (1 - f) + X[j, i + 1] * f
def rise(line, skin, rng, isscalp):
    """from the first seen point back and down to the root: the hidden part of a hair, eight points"""
    p = line[:, 0]; t = unit(line[:, 3] - line[:, 0]); back = rng.uniform(.007, .015, len(p)); root = None
    for k in range(5):
        c, n, h = skin(p - t * back[:, None]); bad = isscalp(c) < .5; root = c if root is None else np.where(done[:, None], root, c); nn = n if k == 0 else np.where(done[:, None], nn, n); done = ~bad if k == 0 else done | ~bad; back = np.where(done, back, back + .007)
    # A smooth way: out of the skin half across, half up, and into the seen part in its own direction.
    L_ = np.linalg.norm(p - root, axis=1)[:, None]; m0 = unit(nn * .55 + t) * L_ * 1.1; m1 = t * L_ * 1.1; u = np.linspace(0, 1, 8)[None, :-1, None]; a, b, c_, d = 2 * u ** 3 - 3 * u ** 2 + 1, u ** 3 - 2 * u ** 2 + u, -2 * u ** 3 + 3 * u ** 2, u ** 3 - u ** 2
    return root[:, None] * a + m0[:, None] * b + p[:, None] * c_ + m1[:, None] * d, done
def grow(views, SK, SN, skin, high, isscalp, habit, n, rng):
    """n hairs of the pictures. Gives place (hairs, STEPS, 3), light and dark finely and by tufts (hairs, STEPS), how well a place was seen"""
    p = SK + SN * high(SK)[:, None]; seen = []
    for v in views: q, z = v.see(p); f = np.sum(SN * unit(v.eye - p), 1); seen.append(np.clip(f, 0, 1) * (v.read(v.soft, q) > .55) * (np.abs(z - v.read(v.z, q)) < .008 + .0022 / np.maximum(f, .08)))
    seen = np.array(seen); best = seen.max(0); chance = smooth(.26, .34, best) * (high(SK) > .0012) * (1 + 1.6 * smooth(.055, .080, SK[:, 2]) * smooth(1.71, 1.74, SK[:, 1])); i = rng.choice(len(SK), n, p=chance / chance.sum()); w = (seen[:, i] * np.array([1.5 if v.name == 'front' else 1. for v in views])[:, None]) ** 26; w /= w.sum(0); of = (rng.random(n) > np.cumsum(w, 0)).sum(0).clip(0, len(views) - 1); out = []
    for k, v in enumerate(views):
        j = i[of == k]
        if not len(j): continue
        q0 = v.see(p[j])[0]; fw, kf = follow(v, q0, 1); bw, kb = follow(v, q0, -1); S = fw.shape[1]; path = np.concatenate([bw[:, :0:-1], fw], 1); at0 = S - 1; zz = v.read(v.z, path); X = v.eye + v.ray(path) * zz[..., None]; X = nd.gaussian_filter1d(X, 2.2, axis=1, mode='nearest')
        fine, tuft = v.read(v.fine, path), v.read(v.tuft, path); run = np.c_[np.zeros(len(j)), np.cumsum(np.linalg.norm(np.diff(X, axis=1), axis=2), 1)]; run -= run[:, at0:at0 + 1]; idx = np.arange(path.shape[1])[None]
        # Behind and at the sides long strands lie close; on top it is short and tousled.
        hh, ll = habit(SK[j])[:2]; back_ = smooth(.045, .020, SK[j, 2]) * smooth(1.780, 1.755, SK[j, 1]); long_ = np.clip(ll, .014, .050) * rng.uniform(.55, 1.05, len(j)) * (1 + 1.1 * back_); ahead = long_ * rng.random(len(j)); behind = long_ - ahead
        # A tuft ends where its light ends: what lies beyond belongs to the next one.
        t0 = tuft[:, at0:at0 + 1]; drop = (rng.uniform(.20, .46, len(j)) * (1 + 1.8 * back_))[:, None]; low = tuft < np.maximum.accumulate(np.where(idx >= at0, tuft, -9), 1) - drop; stop = np.where((low & (idx > at0)).any(1), (low & (idx > at0)).argmax(1) + rng.integers(0, 5, len(j)), 999); low = tuft < t0 - drop - .05; back = low & (idx < at0); start = np.where(back.any(1), path.shape[1] - 1 - back[:, ::-1].argmax(1), 0)
        last = np.minimum(np.minimum(at0 + kf - 1, stop), at0 + (run[:, at0:] < ahead[:, None]).sum(1)); first = np.maximum(np.maximum(at0 - kb + 1, start), at0 - (run[:, :at0 + 1] > -behind[:, None]).sum(1) + 1); ok = (last - first >= 6) & (run[np.arange(len(j)), np.minimum(last, 2 * S - 2)] - run[np.arange(len(j)), first] > .006)
        u = first[:, None] + (last - first)[:, None] * np.linspace(0, 1, 15)[None]; a = np.minimum(u.astype(int), path.shape[1] - 2); f = u - a; r = np.arange(len(j))[:, None]; pick = lambda V: V[r, a] * (1 - f) + V[r, a + 1] * f; Y = X[r, a] * (1 - f)[..., None] + X[r, a + 1] * f[..., None]; fine, tuft = pick(fine), pick(tuft)
        c, nn, h = (g.reshape(len(j), 15, -1) for g in skin(Y.reshape(-1, 3), 8)); own = rng.normal(0, .0007, len(j))[:, None]; deep = np.clip(.0022 - .0068 * nd.gaussian_filter1d(tuft, 1.5, axis=1, mode='nearest'), 0, .0055) + own; deep = np.minimum(deep, h[..., 0] * .62); to = unit(v.eye - Y); face = np.maximum(np.sum(nn * to, 2), .05); Y = Y - to * np.minimum(deep / face, .0075)[..., None]      # along the look of the lens: so each hair stays where the picture has it
        s_, good = rise(Y, skin, rng, isscalp); ok &= good; out.append((np.concatenate([s_, Y], 1)[ok], np.c_[np.repeat(fine[:, :1], 7, 1), fine][ok], np.c_[np.repeat(tuft[:, :1], 7, 1), tuft][ok], np.full(ok.sum(), k)))
    X, fine, tuft, of = (np.concatenate(c) for c in zip(*out)); Y = along(np.concatenate([X, fine[..., None], tuft[..., None]], 2), STEPS); return Y[..., :3], Y[..., 3], Y[..., 4], of
def other_side(X, skin, high, best, rng):
    """the hairs behind his right ear, laid behind the left one: turned over, a little higher or lower and further round"""
    p = X * [-1, 1, 1]; m = p.mean(1, keepdims=True); y = m[..., 1]; p = p + np.stack([0 * y, .013 * smooth(1.655, 1.70, y) * smooth(1.80, 1.76, y), 0 * y], -1); a = -.13; q = p - MID; q = np.stack([q[..., 0] * np.cos(a) + q[..., 2] * np.sin(a), q[..., 1], -q[..., 0] * np.sin(a) + q[..., 2] * np.cos(a)], -1) + MID
    s = X.shape; c0, _, h0 = skin(X.reshape(-1, 3)); c1, n1, _ = skin(q.reshape(-1, 3)); h1 = np.clip(h0 / np.maximum(high(c0), .002), -.2, 1.5) * high(c1); return (c1 + n1 * h1[:, None]).reshape(s)
def how_seen(views, q, n):
    """how well the pictures show the places q, 0 to 1"""
    best = np.zeros(len(q))
    for v in views: xy, z = v.see(q); f = np.clip(np.sum(n * unit(v.eye - q), 1), 0, 1); best = np.maximum(best, f * (v.read(v.soft, xy) > .5) * (np.abs(z - v.read(v.z, xy)) < .008 + .0022 / np.maximum(f, .08)))
    return best
def drawn(view, points, skin, high):
    """points of a lock laid by hand -> places on him, as high over the skin as asked"""
    return place(view, view.laid(points), skin, high)
def place(view, q, skin, high):
    ray = view.ray(q); z0 = (MID - view.eye) @ view.f; zs = np.linspace(z0 - .135, z0 + .02, 150); c, n, h = skin((view.eye + ray[:, None] * zs[None, :, None]).reshape(-1, 3), 6); h = h.reshape(len(q), -1); hit = h <= np.asarray(high)[:, None]; i = np.where(hit.any(1), hit.argmax(1), h.argmin(1)); return view.eye + ray * zs[i][:, None], h[np.arange(len(q)), i]

# ---- the forelock: laid by hand, lock by lock (FORELOCK in hero_hair_locks.py) ----
def forelock(views, skin, isscalp, hairline, many_, rng):
    """the hairs of FORELOCK: places (hairs, STEPS, 3), light and dark finely and by tufts, thickness in mm, how far it may stand
    out of the round of his head as the pictures show it: each lock to another height, or all of them end in one smooth line.
    A lock is a bundle: its hairs stand on a patch of the scalp, rise, run together and end in a point or two. Two in three come out of the head where the lock begins,
    the others under it, from there down to the line of the hair, and join it from below: so it stands off the brow and no short hair is needed under it."""
    X, fine, tuft, wide, out = [], [], [], [], []; u = np.linspace(0, 1, STEPS)
    for v, turn_over in [(v, s) for v in views for s in (1, -1)]:
        for l in H.FORELOCK.get(v.name, '').strip().splitlines():
            if turn_over < 0 and v.name != 'back' and '~~' not in l: continue
            flat, flick = l.strip()[0] == '~', l.strip()[0] == '^'; w = l.replace('~', ' ').replace('^', ' ').split(); stands = rng.uniform(.009, .013) if flick else rng.uniform(-.0045, .0065); many = max(1, round(float(w[0]) * (many_ if float(w[0]) > 12 and not flat else 1))); w0, w1, w2 = (float(x) * Z / v.F * 2.45 / 2 for x in w[1:4]); lit = [float(x) for x in w[4].split(':')]; thick = float(w[5]); p = np.array([[float(x) for x in q.split(',')] for q in w[6:]])
            P_, _ = place(v, p[:, :2], skin, p[:, 2] * 1e-3); P_ = P_ * [turn_over, 1, 1]; P_ = along(P_[None], 5 * len(p))[0]; P_ = nd.gaussian_filter1d(P_, 2.6, axis=0, mode='nearest'); G = along(P_[None], 61)[0]; T_ = unit(np.gradient(G, axis=0)); c, n, h = skin(G, 24); n = unit(nd.gaussian_filter1d(n, 6., axis=0, mode='nearest')); B_ = unit(np.cross(n, T_)); N_ = np.cross(T_, B_)
            length = np.linalg.norm(np.diff(G, axis=0), axis=1).sum(); at_ = lambda A, t: np.stack([np.interp(t, np.linspace(0, 1, 61), A[:, k]) for k in range(3)], -1)
            # A broad lock is several strands side by side: each has its own way, its own length and its own point, and between the points one looks through.
            K = 1 if flat else int(np.clip(round(float(w[2]) / 4.4), 1, 7)); own_ = [(rng.normal(0, .0013) if K > 1 else 0, rng.normal(.0004, .0021) if K > 1 else 0, rng.uniform(0, 6.3), (rng.uniform(.72, 1.) if k_ else 1.), rng.normal(0, .17) if K > 1 else 0.) for k_ in range(K)]
            for i in range(many):
                k = i % K; ac = (2 * k + 1) / K - 1; da = rng.normal(0, .72) / K; b = rng.normal(0, .6); a = ac + da; a0, b0 = a + rng.normal(0, .25), rng.normal(0, .5); sx, sy, sp_, sl, st = own_[k]; stray = many > 5 and rng.random() < .17; lift = rng.uniform(.0005, .0060) if stray and v.name != 'back' else 0.; end = 1 if many < 4 else sl - .38 * rng.random() ** 1.3 * (1 if K > 1 else .6)
                below = many > 9 and not flat and rng.random() < .34; begin = rng.uniform(.06, .36) if below else rng.uniform(0, .5) if flat else 0.; s_ = begin + (end - begin) * u; m = np.where(s_ < .42, w0 + (w1 - w0) * smooth(0, .42, s_), w1 + (w2 - w1) * smooth(.42, 1, s_)); point = smooth(.45, 1., s_ / end) if K > 1 else 0.
                turn = rng.uniform(0, 6.3); wave = rng.uniform(.0003, .0015) * np.sin(rng.uniform(3.2, 6.5) * s_ + turn) * smooth(0, .5, s_) + (rng.normal(0, .0042) * smooth(.35, 1, s_) ** 1.6 if stray else rng.normal(0, .0019) * s_) + (.0011 * np.sin(5.2 * s_ + sp_) + sx * s_) * smooth(.1, .6, s_)
                A = at_(G, s_); across = .5 * m * (a0 + (ac + da * (1 - .82 * point) - a0) * smooth(0, .3, s_)) + wave; deep = .5 * m * .55 * (b0 + (b * (1 - .7 * point) - b0) * smooth(0, .3, s_)) + .5 * wave + sy * smooth(.15, .7, s_) + lift * smooth(.25, .8, s_) - (.0025 if below else 0) * (1 - smooth(0, .5, u))
                line = A + at_(B_, s_) * across[:, None] + at_(N_, s_) * deep[:, None]
                # Down to its root: backwards from where the lock begins, or under the lock, and never below the line of the hair.
                d0 = unit(line[2] - line[0])
                for turn_ in range(6):
                    foot = line[0] - d0 * (rng.uniform(.006, .014) if not below else rng.uniform(-.004, .006)) + at_(B_, begin) * rng.normal(0, .0028) + np.array([0, .004 * turn_, -.003 * turn_]); r_, rn, _ = skin(foot[None]); r_, rn = r_[0], rn[0]
                    if flat: foot = line[0] + rng.normal(0, .0015, 3); r_, rn, _ = skin(foot[None]); r_, rn = r_[0], rn[0] * .3; break
                    if v.name == 'back' or isscalp(r_[None])[0] > .6 and r_[1] > hairline(r_[0]) + abs(rng.normal(0, .0035)): break
                L_ = np.linalg.norm(line[0] - r_); m0, m1 = unit(rn * 1.1 + d0 * .5) * L_ * 1.25, d0 * L_ * 1.1; t = np.linspace(0, 1, 8)[:-1, None]; Y = np.concatenate([r_ * (2 * t ** 3 - 3 * t ** 2 + 1) + m0 * (t ** 3 - 2 * t ** 2 + t) + line[0] * (3 * t ** 2 - 2 * t ** 3) + m1 * (t ** 3 - t ** 2), line]); Y = along(Y[None], STEPS)[0]
                q, _ = v.see(Y * [turn_over, 1, 1]); run = np.linspace(0, 1, STEPS); hand = lit[0] + (lit[-1] - lit[0]) * smooth(.45, .95, run) + st - .10 * min(1, abs(da) * K) - .22 * smooth(.30, .05, run) - (.10 if below else 0); own = rng.normal(0, .33)
                hair_ = v.read(v.soft, q) > .6; seen = np.where(hair_, v.read(v.tuft, q), hand); f_ = np.where(hair_, v.read(v.fine, q), hand)
                up = 0. if v.name == 'back' else .20; X.append(Y); tuft.append(.5 * seen + .5 * hand + up); fine.append(.55 * f_ + .45 * hand + own + up); wide.append(thick * rng.uniform(.62, 1.08)); out.append(stands + rng.normal(0, .0012))
    return np.array(X), np.array(fine), np.array(tuft), np.array(wide), np.array(out)
def rim(views, SK, SN, skin, high, isscalp, n, rng):
    """the tufts that stand in his outline: at the rim each picture shows from the side how far they reach"""
    out = []; p = SK + SN * high(SK)[:, None]
    for v in views:
        q, z = v.see(p); f = np.sum(SN * unit(v.eye - p), 1); k = (np.abs(f) < .14) & (SK[:, 1] > 1.64); tree = cKDTree(q[k]); zk = z[k]; low = v.see(np.array([[0, 1.655, -.05]]))[0][0, 1]
        ok = (v.whole > 1) & (v.inside < 22) & (v.hair > 0) & (np.arange(v.h)[:, None] < low) & (np.arange(v.h)[:, None] > 4); y, x = np.nonzero(ok); w = np.exp(-np.maximum(v.inside[ok], 0) / 9.) * np.where(v.inside[ok] < 0, 2.5, 1.);     # most of them where thin points stand out of the mass
        g = rng.choice(len(x), n, p=w / w.sum()); q0 = np.c_[x[g], y[g]].astype(float); d, i = tree.query(q0, k=8); good = d[:, 0] < 40; q0 = q0[good]; m = len(q0); deep = zk[i[good]].mean(1) + rng.normal(0, .0025, m)
        # What a lens sees at the rim lies on this side of the head or on the other: a tuft goes one way. All in one plane they were a comb of straight lines for any other lens.
        _, tuft_ = np.unique((q0 / 15).astype(int) @ [1000, 1], return_inverse=True); goes = (rng.choice([-1, 1], tuft_.max() + 1) * rng.uniform(.55, 1., tuft_.max() + 1))[tuft_] * rng.uniform(.85, 1.1, m)
        fw, kf = follow(v, q0, 1, steps=46, free=True); bw, kb = follow(v, q0, -1, steps=46, free=True); S = fw.shape[1]; path = np.concatenate([bw[:, :0:-1], fw], 1); path = nd.gaussian_filter1d(path, 1.8, axis=1, mode='nearest'); first = np.maximum(S - 1 - rng.integers(8, 26, m), S - kb); last = np.minimum(S - 1 + rng.integers(14, 45, m), S - 2 + kf); good = last - first > 9
        u = first[:, None] + (last - first)[:, None] * np.linspace(0, 1, 15)[None]; a = np.minimum(u.astype(int), path.shape[1] - 2); e = (u - a)[..., None]; r = np.arange(m)[:, None]; at_ = path[r, a] * (1 - e) + path[r, a + 1] * e; inner = np.maximum(v.read(v.inside.astype(np.float32), at_), 0) * deep[:, None] / v.F; round_ = nd.gaussian_filter1d(goes[:, None] * np.sqrt(2 * .085 * inner + 1e-9), 1.5, axis=1, mode='nearest'); run = np.linalg.norm(np.diff(at_, axis=1), axis=2).sum(1) * deep / v.F; round_ *= np.minimum(1, .85 * run / np.maximum(np.ptp(round_, axis=1), 1e-6))[:, None]      # and none runs farther away from the lens than across it
        X = v.eye + v.ray(at_) * (deep[:, None] + round_)[..., None]; fine, tuft = v.read(v.fine, at_), v.read(v.tuft, at_); c, nn, h = (t.reshape(m, 15, -1) for t in skin(X.reshape(-1, 3), 6)); good &= (h[..., 0].min(1) > .001) & (h[:, 0, 0] < .024); s_, fine_ = rise(X, skin, rng, isscalp); good &= fine_; out.append((np.concatenate([s_, X], 1)[good], np.c_[np.repeat(fine[:, :1], 7, 1), fine][good], np.c_[np.repeat(tuft[:, :1], 7, 1), tuft][good]))
    X, fine, tuft = (np.concatenate(c) for c in zip(*out)); Y = along(np.concatenate([X, fine[..., None], tuft[..., None]], 2), STEPS); return Y[..., :3], Y[..., 3], Y[..., 4]

def stubble(views, p, n):
    """how thick the stubble stands at each place, 0 to 1: how much dark fine grain there is round it in the pictures, seen as squarely as possible"""
    top, all_ = np.zeros(len(p)), np.full(len(p), 1e-9)
    for v in views:
        if v.name == 'back': continue
        g = lambda s, x=v.lum: cv2.GaussianBlur(x, (0, 0), s); grain = g(7., np.maximum(g(3.) - g(.7), 0) / np.maximum(g(6.), 20)); q, _ = v.see(p); w = np.clip(np.sum(n * unit(v.eye - p), 1) - .30, 0, 1) ** 4; top += w * v.read(grain, q); all_ += w
    return smooth(.0085, .023, top / all_) * smooth(1e-7, 1e-4, all_)
