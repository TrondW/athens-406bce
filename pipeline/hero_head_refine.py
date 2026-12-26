"""Second pass of the modelling by hand: python3.11 pipeline/hero_head_refine.py [out.npz]   (writes pipeline/hero-head-shape.npz)

Starts again from the fit (`full` in hero-head-shape.npz) and takes the strokes of hero_head_sculpt.py, but the nose is a
round bell between the knife of the fit and the flat board of the first pass, the lips are rolled and not cut, the cheeks
of a man of twenty are full, and the brow passes into the lid without a shelf. After it: build_hero_head.py, hero_face_tone.py
(needs the owner's pictures), bake_hero_face.py."""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hero_head_fit as F, hero_head_marks as M, hero_head_sculpt as S, clay as C
smooth, curve = S.smooth, S.curve; HERE = os.path.dirname(os.path.abspath(__file__))
def nose(b):
    """broad and round: half way between the fit, which is a knife, and the ridge with edges; then a light smoothing across"""
    keen = b.X.copy(); S.nose(b); q, n, w = b.see('front'); y = q[:, 1]; u = np.abs(q[:, 0] - S.Curve([470, 490, 510, 530, 550, 562, 575, 600], S.NOSE_X)(np.clip(y, 470, 600)))
    b.X = keen + (b.X - keen) * .55
    on = smooth(470, 486, y) * (1 - smooth(560, 572, y) * smooth(9, 13, u)) * (1 - smooth(574, 582, y)) * (1 - smooth(20, 30, u)) * (b.X[:, 2] > .008) * (w > .02); S.fair(b, 1 - .74 * on)
    # the wings keep to the nose: soft where they meet the cheek
    b.spot('front', (170.5, 566), .5, 6, 7); b.spot('front', (236.5, 566), .5, 6, 7); return b
def place(b, **at):
    """the point in space that stands at these points of the pictures"""
    from scipy.optimize import least_squares
    return least_squares(lambda c: np.concatenate([b.V.cam(n).see(c[None])[0, :2] - q for n, q in at.items()]) if at else c, np.array([0., -.04, .06]), x_scale=.01).x
def outside(b):
    """1 on the skin one can see from before, from the sides or from below; 0 in the nostrils and in the mouth"""
    n = C.normals(b.X, F.T1); s = C.sky(b.X, n, F.T1, k=64); return smooth(.10, .24, s)
def round_(b, c, r, on, soft=.0022):
    """the skin is carried out to a ball round c, r = (across, up, forward) of it: where it lies inside it goes to the surface, and the join is as soft as said"""
    v = (b.X - c) / r; l = np.linalg.norm(v, axis=1) + 1e-9; size = np.mean(r); d = (1 - l) * size; h = .5 * (d + np.sqrt(d * d + soft * soft)) - .5 * soft * np.exp(np.minimum(d, 0) / soft); h = np.where(d < -3 * soft, 0, np.maximum(h, 0)); b.X += (v / l[:, None]) * (h * on)[:, None]; return b
def tip(b):
    """the end of the nose is a ball that hangs a little lower than the wings; bridge, partition and wings run into it. The fit had cut it off flat below, with an edge all round"""
    open_ = outside(b); q, n, w = b.see('front'); c = place(b, front=(206.2, 561.5), right=(1171., 561.8)); d = b.X - c; near = np.linalg.norm(d, axis=1)
    # what the fit left there is let go first: the edge along the underside, the plane between the nostrils
    edge = open_ * smooth(.021, .013, near) * smooth(.004, -.002, d[:, 1]) * smooth(-.020, -.012, d[:, 2]); S.fair(b, 1 - .80 * edge)
    round_(b, c, np.array([.0108, .0103, .0104]), open_ * smooth(-.013, -.004, b.X[:, 2] - c[2]))
    # and in: before and below it is the ball and nothing else, so that no plane is left to catch the light as one piece
    d = b.X - c; near = np.linalg.norm(d, axis=1) + 1e-9; face = d @ np.array([0, -.42, .907]) / near; r = 1 / np.linalg.norm(d / near[:, None] / np.array([.0114, .0105, .0106]), axis=1)
    b.X += d / near[:, None] * ((r - near) * .92 * smooth(.30, .74, face) * open_ * smooth(.017, .013, near))[:, None]
    # the partition: a round post from the ball down to the lip
    for t in np.linspace(0, 1, 5): e = place(b, front=(205.9 - .4 * t, 571 + 7 * t), right=(1172 - 9 * t, 568 + 10 * t)); round_(b, e, np.array([.0040, .0036, .0046]) * (1 - .10 * t), open_ * .8, .0012)
    # the wings: lower, thick-edged
    for v, x, e in (('right34', 176.5, 0), ('left34', 231., 1)):
        k = b.V.cam('front'); s_ = -1 if e == 0 else 1; f = smooth(.008, .003, np.hypot(q[:, 0] - x, q[:, 1] - 569) * S.PX) * (b.X[:, 2] > .02) * open_; b.X[:, 1] -= f * .0011; b.X += n * (f * .0004)[:, None]
    open_ = outside(b); near = np.linalg.norm(b.X - c, axis=1); q, n, w = b.see('front'); rim = open_ * smooth(.026, .018, near) * smooth(.010, .003, b.X[:, 1] - c[1]) * smooth(-.026, -.018, b.X[:, 2] - c[2]); S.fair(b, 1 - .64 * rim)
    return b
def lips(b):
    """the red as two rolls: the lower one full and turned outward, the upper one flatter with a clear bow; both round in at the parting"""
    c = M.VIEWS['front']['curves']; top = curve(c['lipUpR'] + [M.VIEWS['front']['points']['cupidDip']] + c['lipUpL']); low = curve(c['lipLowR'] + c['lipLowL'][1:]); mid = curve(c['lipsUpperR'] + c['lipsUpperL'][1:]); x0, x1 = 153.8, 249.
    q, n, w = b.see('front'); w = np.maximum(w, (np.abs(q[:, 1] - 639) < 14) * .6); x, y = q[:, 0], q[:, 1]
    under = smooth(622, 630, y) * (1 - smooth(664, 674, y)) * (1 - smooth(34, 48, np.abs(x - 203))) * (w > .1) * (b.X[:, 2] > 0); S.fair(b, 1 - .90 * under)
    inside = smooth(x0 - 1, x0 + 16, x) * (1 - smooth(x1 - 16, x1 + 1, x)); s = (x - 202.7) / 47.6; arch = np.clip(1 - s * s, 0, 1); xx = np.clip(x, x0, x1)
    tl = (y - mid(xx)) / np.maximum(low(xx) - mid(xx), 1.5); tu = (mid(xx) - y) / np.maximum(mid(xx) - top(xx), 1.5); roll = lambda t, p, e: np.where(t < p, 1 - np.abs(np.clip((p - t) / (p + .35), 0, 1)) ** 2.2, 1 - np.clip((t - p) / (e - p), 0, 1) ** 2.2) * (t < e)
    a = 2.5 * roll(tl, .52, 1.16) * arch ** .62 * (1 + .10 * np.exp(-((np.abs(x - 202.7) - 13) / 9) ** 2)) + 1.25 * roll(tu, .52, 1.05) * arch ** .8 * (1 + .45 * np.exp(-((x - 202.5) / 8) ** 2))
    b.X[:, 2] += a * inside * w * 1e-3; return b
def soft_mouth(b):
    """no drawn line round the red: its upper edge goes over into the skin, the corners end in a shallow dimple and not in a bead"""
    c = M.VIEWS['front']['curves']; P = M.VIEWS['front']['points']; top = curve(c['lipUpR'] + [P['cupidDip']] + c['lipUpL']); q, n, w = b.see('front'); x, y = q[:, 0], q[:, 1]
    edge = np.exp(-((y - top(np.clip(x, 153.8, 249)) + .6) / 2.4) ** 2) * smooth(150, 160, x) * (1 - smooth(243, 253, x)) * w; S.fair(b, 1 - .62 * edge)
    q, n, w = b.see('front'); x, y = q[:, 0], q[:, 1]; end = sum(smooth(-3.5, 1, s_ * (x - cx)) * (1 - smooth(9, 14, np.abs(x - cx))) * np.exp(-((y - 618) / 6) ** 2) for s_, cx in ((-1, 153.2), (1, 249.8))) * w; S.fair(b, 1 - .90 * np.clip(end, 0, 1))
    for cx in (151.5, 252): b.spot('front', (cx, 619), -.45, 5, 4)
    return b
def chin(b):
    """broad, with two pads and a shallow hollow between them that goes under the edge; the hollow under the lip turns over softly"""
    for s_ in (-1, 1): b.spot('front', (203.5 + s_ * 17, 686), .9, 11, 12); b.spot('front', (203.5 + s_ * 34, 683), .7, 12, 12)
    b.line('front', [(204, 676), (204.3, 688), (204.6, 700), (204.6, 708)], [0, -.7, -1.2, -.7], 4.4, ends=.2); return b
def low_lid(b):
    """the edge that lies on the ball stands a little higher than the row of lashes the marks were read from: it touches the iris"""
    for right in (False, True):
        ring, d = S.socket(right); P = b.X[ring]; mid = P.mean(0); from scipy.spatial import cKDTree
        t = np.abs(P[:, 0] - mid[0]) / np.abs(P[:, 0] - mid[0]).max(); up = np.where(P[:, 1] < mid[1] - .001, .0007 * (1 - t ** 2.5), 0); dist, i = cKDTree(P).query(b.X, k=4); wt = 1 / (dist + 1e-4) ** 2
        near = (np.abs(d) < 12) * np.exp(-(dist[:, 0] / .0032) ** 2); b.X[:, 1] += (up[i] * wt).sum(1) / wt.sum(1) * near
    return b
def cheeks(b):
    """full, without a hollow under the bone and without a fold beside the nose"""
    for s in (-1, 1):
        c = 203.4 + s * 60; q, n, w = b.see('front'); on = np.exp(-((q[:, 0] - (203.4 + s * 62)) / 30) ** 2 - ((q[:, 1] - 604) / 44) ** 2) * w; b.X += np.c_[s * on * .0004, 0 * on, on * .0022]
        b.line('front', [(203 + s * 40, 566), (203 + s * 50, 592), (203 + s * 57, 622)], .8, 8, ends=.25)
    q, n, w = b.see('front'); x, y = np.abs(q[:, 0] - 203.4), q[:, 1]
    calm = smooth(34, 46, x) * (1 - smooth(86, 100, x)) * smooth(512, 528, y) * (1 - smooth(655, 675, y)) * (w > .02) * (b.X[:, 2] > -.02); return S.fair(b, 1 - .82 * calm)
def brow(b):
    """the ridge of the brow goes over into the lid in one swing"""
    q, n, w = b.see('front'); y, x = q[:, 1], np.abs(q[:, 0] - 203.4); on = smooth(12, 24, x) * (1 - smooth(78, 92, x)) * smooth(440, 452, y) * (1 - smooth(470, 477, y)) * (w > .02) * (b.X[:, 2] > -.02); S.fair(b, 1 - .72 * on)
    for s in (-1, 1): b.line('front', [(203 + s * 26, 459), (203 + s * 50, 455), (203 + s * 76, 459)], .7, 7, ends=.3)
    return b
def philtrum(b):
    """lighter than in the first pass: the light edge of the upper lip, the philtrum, the hollow under the lip"""
    before = b.X.copy(); S.rim(b); b.X = before + (b.X - before) * .75; return b
def fine(V, full):
    b = S.Block(V, F.S1 @ full[F.IDS]); S.forehead(b); nose(b); tip(b); cheeks(b); brow(b); lips(b); philtrum(b); soft_mouth(b); chin(b); S.shut(b, .00044); S.neck(b); low_lid(b); return S.eyes(b, full)
if __name__ == '__main__':
    z = dict(np.load(HERE + '/hero-head-shape.npz')); V = F.Views(F.picture(), float(z['far'])); F._MARKS = F.marks()
    for n, q in zip(z['views'], z['cams']): V.p[str(n)] = q
    b, E = fine(V, z['full']); d = np.linalg.norm(b.X - z['X1'], axis=1) * 1e3; print('moved mm: mean', d.mean().round(2), 'most', d.max().round(2)); z['X1'], z['eyes'] = b.X, E
    np.savez_compressed(sys.argv[1] if len(sys.argv) > 1 else HERE + '/hero-head-shape.npz', **z)
