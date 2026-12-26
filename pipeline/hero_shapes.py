#!/usr/bin/env python3.11
"""What the face of Lykos can do, muscle by muscle:   python3.11 pipeline/hero_shapes.py [--shapes] [--lines]
Run it after every build_hero_head.py: it reads generated/people/hero-head.bin (shape, marks, loops, regions) and
  1. writes the brow, cheek, nose and mouth shapes of the 52 ARKit names in it anew (MINE below). The lids, the gaze, the
     sideways jaw and the tongue stay as build_hero_head.py made them. The rest face, the layout and the numbering are not touched;
  2. draws generated/people/hero-lines.png and .json: the lines that come and go with the shapes (src/game/hero-lines.js).
  3. calls hero_head_mouth.py, which finishes lips, teeth, tongue and shut lids. After that the shapes cannot be written again without build_hero_head.py.

A shape is a field over the resting skin, in millimetres: which way the skin is drawn by the muscle, how far that reaches, where
it bunches up before a fold and where the fold sinks in. The two lips touch at rest; whatever moves both of them is one
field without a break, so that they cannot cross, and only what parts them asks on which lip a point hangs.
Directions and extents after Hjortsjö, Man's Face and Mimic Language (1969) and Ekman and Friesen's action units (FACS, 1978):
the unit is named at each shape. The sizes are ours, set by eye for a man of twenty-two with firm skin."""
import json, os, struct, sys
import numpy as np, scipy.sparse as sp, scipy.sparse.csgraph as cg
from scipy.spatial import cKDTree
np.seterr(all='ignore')  # Accelerate's matmul raises flags that mean nothing
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); BIN = ROOT + '/generated/people/hero-head.bin'; LINES = ROOT + '/generated/people/hero-lines.png'
SIDES = ('Left', 'Right')
MINE = ['browInnerUp', 'jawOpen', 'mouthClose', 'mouthFunnel', 'mouthPucker', 'mouthRollLower', 'mouthRollUpper', 'mouthShrugLower', 'mouthShrugUpper', 'cheekPuff', 'mouthLeft', 'mouthRight'] + [n + s for n in ('browDown', 'browOuterUp', 'cheekSquint', 'noseSneer', 'mouthSmile', 'mouthFrown', 'mouthDimple', 'mouthStretch', 'mouthPress', 'mouthLowerDown', 'mouthUpperUp') for s in SIDES]

def smooth(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def read(path=BIN):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; m = json.loads(b[4:4 + n]); return m, {k: np.frombuffer(b, '<' + t, c, 4 + n + at).copy() for k, (at, c, t) in m['arrays'].items()}

m, a = read(); O = np.array(m['origin']); ALL = a['position'].reshape(-1, 3) / 32767. * m['scale']['position'] * 1000  # mm, 0 between the eyes
NEAR = next(t for t in m['tiers'] if t['name'] == 'near'); part = {p['name']: a['index'][p['start']:p['start'] + p['count']].reshape(-1, 3).astype(int) for p in NEAR['parts']}
# one point where the flat layout has several
SKIN = np.unique(part['skin']); _, first, back = np.unique(np.round(ALL[SKIN] * 500).astype(int), axis=0, return_index=True, return_inverse=True); back = back.ravel(); W = np.full(len(ALL), -1); W[SKIN] = back; X = ALL[SKIN[first]]; T = W[part['skin']]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 2] != T[:, 0])]; n = len(X)
E = np.unique(np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); A = sp.csr_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)); L = sp.diags(1 / np.asarray(A.sum(1)).ravel()) @ A
def normals(p, t): f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); r = np.zeros_like(p); [np.add.at(r, t[:, k], f) for k in range(3)]; return unit(r)
def soften(d, k, hold=None):
    for _ in range(k): v = .5 * d + .5 * (L @ d); d = v if hold is None else v + (d - v) * (hold if d.ndim == 1 else hold[:, None])
    return d
N = normals(X, T); NS = unit(soften(N, 12)); x, y, z = X.T; ax = np.abs(x); sg = np.sign(x); pick = lambda k: a[k][SKIN[first]] / 255.
at = lambda k: ALL[m['marks'][k]]; loop = lambda k: W[np.array(m['loops'][k])]
INSIDE = (a['uv'].reshape(-1, 2)[SKIN[first], 1] / 65535. < .182)  # the lining of the mouth lies below this line of the layout
C = (at('mouthCornerL') + at('mouthCornerR') * [-1, 1, 1]) / 2; S = at('stomion'); CX, CY = C[0], C[1]; ALA = (at('alaOutL') + at('alaOutR') * [-1, 1, 1]) / 2; EYE = np.array(m['eyes'][0]['centre']) * 1000 - O * 1000
up_, lo_ = (np.r_[loop(k + 'L'), loop(k + 'R')] for k in ('lipsUpper', 'lipsLower'))
LOWER = smooth(-1.2, 1.2, cg.dijkstra(A, indices=up_, unweighted=True, min_only=True) - cg.dijkstra(A, indices=lo_, unweighted=True, min_only=True))  # 1 on whatever hangs on the lower lip
JAW = pick('jaw'); FRONT = smooth(-34, -14, z)  # nothing of all this reaches the back of the head
_b = a['brow'][SKIN[first]] > 90; _k = np.arange(8, 56, 4); BROW = np.array([np.average(y[_b & (np.abs(ax - k) < 4)]) if (_b & (np.abs(ax - k) < 4)).sum() > 2 else np.nan for k in _k]); BROW = np.interp(_k, _k[~np.isnan(BROW)], BROW[~np.isnan(BROW)]); brow = np.interp(ax, _k, BROW)
TOP = X[pick('scalp') > .5]; HAIR = np.interp(ax, [0, 30, 50], [TOP[np.abs(TOP[:, 0]) < 12][:, 1].min(), TOP[(np.abs(np.abs(TOP[:, 0]) - 30) < 8) & (TOP[:, 2] > -40)][:, 1].min(), 45])

# ---- fields. v3(out, up, forward): out is away from the middle of the face
def bell(cx, cy, rx, ry=None, cz=None, rz=30): r = ((ax - cx) / rx) ** 2 + ((y - cy) / (ry or rx)) ** 2 + (0 if cz is None else ((z - cz) / rz) ** 2); return np.exp(-r)
def v3(o=0., u=0., f=0.): return np.c_[o * sg * smooth(0, 3, ax), u * np.ones(n), f * np.ones(n)]
def along(d): return d - np.sum(d * NS, 1, keepdims=True) * NS  # skin slides on the bone, it does not leave it
def puff(w): return NS * np.asarray(w)[:, None]
def line(pts):
    """distance to a line drawn on the right half of the face (mm, beyond it from the middle: more than 0) and how far along it a point lies, 0 to 1"""
    p = np.array(pts, float); q = np.c_[ax, y]; best = np.full(n, 1e9); s = np.zeros(n); d = np.zeros(n); ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    for i in range(len(p) - 1):
        e = p[i + 1] - p[i]; l = np.linalg.norm(e); t = np.clip(((q - p[i]) @ e) / l ** 2, 0, 1); r = q - p[i] - t[:, None] * e; g = np.linalg.norm(r, axis=1); f = g < best; best[f] = g[f]; s[f] = (ln[i] + t[f] * l) / ln[-1]; d[f] = (np.sign(e[0] * r[:, 1] - e[1] * r[:, 0]) * g)[f]
    return d, s
FOLD = [(ALA[0] + 2.5, ALA[1] + 1), (ALA[0] + 8, ALA[1] - 9), (CX + 5.5, CY + 14), (CX + 9, CY + 3), (CX + 9.5, CY - 6)]; fd, fs = line(FOLD); fd = -fd if np.mean(fd[(ax > 45) & (y < -40) & (y > -70)]) < 0 else fd
def fold(deep, high, a_=.05, b_=.95): e = smooth(a_ - .12, a_ + .22, fs) * (1 - smooth(b_ - .28, b_ + .05, fs)); return (-deep * np.exp(-(fd / 2.6) ** 2) + high * np.exp(-((fd - 7.5) / 6.5) ** 2)) * e * (z > -14) * (np.abs(fd) < 24)
lipy = S[1] + (CY - S[1]) * np.clip(ax / CX, 0, 1.3) ** 2  # the line where the lips meet
k_ = np.clip(ax / CX, 0, None)
def reach(up, down, out):
    """1 on the lips up to the corner, fading above, below and beyond it"""
    dy = y - lipy; v = np.where(dy > 0, 1 - smooth(2, up, dy), 1 - smooth(2, down, -dy)); return v * (1 - smooth(CX + 1, CX + out, ax)) * FRONT
RED = pick('lip') * ~INSIDE; RED = np.maximum(RED, INSIDE * smooth(8, 16, z) * (np.abs(y - lipy) < 9))
# The joint of the jaw lies a finger's breadth before the opening of the ear, and its head slides forward and a little down while it turns: so the chin goes
# down much more than back. In the middle the edges of the teeth part by 21 mm at 1; plain talk uses 5 to 12 of them (Gray's Anatomy; sizes of the turn ours).
PIVOT = np.array([0, at('tragusL')[1] + 4, at('tragusL')[2] + 12]); OPEN, SLIDE = 15.5, np.array([0, -1.2, 7.0])
def turn(p, deg): r = np.radians(deg); q = p - PIVOT; c_, s_ = np.cos(r), np.sin(r); return PIVOT + np.c_[q[:, 0], q[:, 1] * c_ - q[:, 2] * s_, q[:, 1] * s_ + q[:, 2] * c_] + SLIDE * deg / OPEN

def shapes():
    r = {}; u = y - brow; lidside = smooth(-8.5, -1.5, u); fore = 1 - smooth(3, 1, np.zeros(n)); height = np.maximum(HAIR - brow, 30.)
    rise = np.where(u < 0, lidside, 1 - smooth(.10, .98, u / height)) * FRONT  # the brow is carried whole; the forehead above it gathers, up to the hair
    # AU 1, the inner part of the frontalis: the inner ends of the brows go up and a little together, the tails give way a little: they stand like a roof
    inn = np.interp(ax, [0, 9, 16, 26, 36, 50, 66], [.80, 1, .92, .34, -.06, -.24, 0]); r['browInnerUp'] = along(v3(0, 7.8)) * (inn * rise)[:, None] + along(v3(-1.0, 0)) * (bell(13, brow, 9, 9))[:, None] + puff(.9 * inn * np.exp(-((u - 13) / 11) ** 2) * FRONT)
    # AU 2, its outer part: the arch of the brow
    out = np.interp(ax, [0, 14, 24, 36, 48, 60, 70], [0, .06, .55, 1, .80, .25, 0]); r['browOuterUp'] = along(v3(.3, 6.4)) * (out * rise)[:, None] + puff(.7 * out * np.exp(-((u - 13) / 11) ** 2) * FRONT)
    # AU 4, corrugator and procerus: down and together, the skin between stands up, the fold over the lid comes forward
    dn = np.interp(ax, [0, 8, 20, 34, 50, 62], [.85, .95, .85, .60, .30, 0]); fall = np.where(u < 0, smooth(0, 1, 1 + (u + 1) / np.interp(ax, [0, 8, 15, 22], [27, 24, 14, 9.5])), 1 - smooth(2, 34, u)) * FRONT  # at the root of the nose it is drawn down a long way, over the eye only to the lid
    r['browDown'] = along(v3(0, -6.0)) * (dn * fall)[:, None] + v3(-4.2, 0) * (np.interp(ax, [0, 5, 13, 26, 40], [0, .75, 1, .45, 0]) * fall)[:, None] + puff(1.7 * bell(7, brow - 1, 8, 8) + 1.1 * bell(22, brow - 3, 14, 5) - .5 * bell(0, brow + 1, 2.4, 9))
    # AU 6, the outer ring of the orbicularis: the cheek rises to the eye
    lid = 1 - smooth(EYE[1] - 12.5, EYE[1] - 8.5, y) * (ax < 50); r['cheekSquint'] = along(v3(-.6, 4.8)) * (bell(39, -30, 19, 13) * lid * FRONT)[:, None] + puff((2.9 * bell(40, -26, 15, 10) + 1.0 * bell(33, -15.5, 12, 3.6) - .7 * bell(34, -20.5, 12, 2.4)) * lid * FRONT) + v3(-1.6, -.2) * (bell(55, -3, 9, 12) * FRONT)[:, None]
    # AU 9, levator labii superioris alaeque nasi: the wing of the nose and the lip beside it go up, the root of the nose creases
    r['noseSneer'] = along(v3(1.5, 3.2)) * (bell(ALA[0] - 1, ALA[1] - 2, 9, 9) * (1 - LOWER))[:, None] + along(v3(0, 1.8)) * (bell(9, -18, 9, 13) * FRONT)[:, None] + puff(.8 * bell(10, -15, 7, 9) + 1.3 * bell(27, -36, 9, 9)) + v3(.2, 2.6) * (reach(22, 4, 6) * (1 - LOWER) * np.interp(k_, [0, .25, .6, 1], [.35, .9, 1, .0]))[:, None] + puff(fold(1.0, .5, .0, .55))
    # AU 12, zygomaticus major: the corner goes back and up to the cheekbone, the lips stretch over the teeth, the cheek bunches before the fold
    w = reach(34, 30, 34); q = np.minimum(k_, 1); r['mouthSmile'] = np.c_[sg * smooth(0, 3, ax) * 6.8 * q ** 1.1, 7.8 * q ** 2.1 - .5 * (1 - q), -3.9 * q ** 1.7 - .9 * (1 - q)] * w[:, None] + along(v3(1.4, 4.2)) * (bell(42, -42, 16, 15) * FRONT)[:, None] + puff(3.8 * bell(43, -39, 13, 13) * FRONT + fold(2.1, 1.5)) + np.c_[0 * x, -(y - lipy) * .17 * RED, 0 * x]
    # AU 15, depressor anguli oris
    w = reach(17, 28, 17); d, s = line([(CX + 2, CY - 3), (CX + 5, CY - 12), (CX + 5.5, CY - 23)]); d = d if np.mean(d[(ax > 45) & (np.abs(y + 82) < 8)]) > 0 else -d
    r['mouthFrown'] = np.c_[sg * smooth(0, 3, ax) * 1.1 * q, -7.0 * q ** 2.2 + .9 * (1 - q), -.7 * q ** 2] * w[:, None] + puff((-1.3 * np.exp(-(d / 2.4) ** 2) + 1.2 * np.exp(-((d - 6) / 5) ** 2)) * smooth(-.05, .3, s) * (1 - smooth(.55, 1, s)) * FRONT * (y < CY + 2))
    # AU 14, buccinator: the corner is drawn in
    w = reach(16, 16, 17); r['mouthDimple'] = np.c_[sg * smooth(0, 3, ax) * 3.0 * q ** 1.6, .6 * q ** 3, -2.6 * q ** 2.6] * w[:, None] + puff(-1.9 * bell(CX + 5, CY + 1, 3.6, 5.5) + 1.3 * bell(CX + 13, CY + 1, 6, 10)) * FRONT[:, None]
    # AU 20, risorius and platysma: wide and flat
    w = reach(26, 28, 30); r['mouthStretch'] = np.c_[sg * smooth(0, 3, ax) * 6.6 * q ** 1.1, -1.5 * q ** 2, -3.6 * q ** 1.8 - .6] * w[:, None] + puff(fold(.9, .8, .3, .98)) + np.c_[0 * x, -(y - lipy) * .22 * RED, 0 * x] + puff(.9 * bell(26, -128, 9, 22) * FRONT)
    # AU 24 and 23: the lips pressed on each other, thin, the skin round them full
    dy = y - lipy; w = reach(14, 15, 8); r['mouthPress'] = np.c_[0 * x, -dy * .42 * np.exp(-(dy / 9) ** 2), -1.5 * np.exp(-(dy / 6) ** 2)] * w[:, None] + puff((.9 * np.exp(-((dy - 12) / 4.5) ** 2) + 1.2 * np.exp(-((dy + 13) / 4.5) ** 2)) * (1 - smooth(10, CX + 4, ax)) * FRONT) + puff(-.9 * bell(CX + 4, CY, 3.5, 5) + .8 * bell(CX + 10, CY - 2, 5, 9)) * FRONT[:, None]
    # AU 16 and 10: one lip leaves the other
    arch = np.interp(k_, [0, .3, .62, .86, 1.02], [.86, 1, .82, .36, 0]); low = np.interp(-dy, [-8, 0, 9, 17, 27], [1, 1, .85, .34, 0]) * FRONT; high = np.interp(dy, [-8, 0, 8, 15, 23], [1, 1, .85, .38, 0]) * FRONT
    r['mouthLowerDown'] = np.c_[0 * x, -5.6 * arch, .5 * arch] * (LOWER * low)[:, None] + puff(1.0 * bell(9, S[1] - 21, 13, 4.5) * LOWER) + np.c_[sg * .8 * smooth(0, 6, ax) * arch, 0 * x, 0 * x] * (LOWER * low)[:, None]
    r['mouthUpperUp'] = np.c_[0 * x, 4.6 * np.interp(k_, [0, .3, .6, .86, 1.02], [.72, .96, 1, .42, 0]), .9 * arch] * ((1 - LOWER) * high)[:, None] + puff(fold(.9, .7, .0, .75)) + along(v3(.2, 1.7)) * (bell(27, -48, 9, 11) * (1 - LOWER))[:, None]
    # both sides in one
    two = {k: r.pop(k) for k in list(r) if k != 'browInnerUp'}
    # AU 22: a funnel, open. AU 18: drawn together and forward, the lips stay on each other
    w = reach(26, 26, 27); o_ = np.interp(k_, [0, .35, .7, 1.0], [1, .92, .55, .12]); part_ = np.interp(np.abs(dy), [0, 8, 16, 25], [1, .8, .28, 0]) * FRONT
    r['mouthFunnel'] = np.c_[-x * .235, 0 * x, 5.6 - 1.4 * np.minimum(k_, 1.2)] * w[:, None] + np.c_[0 * x, np.where(LOWER > .5, -4.4, 3.4) * np.abs(2 * LOWER - 1) * o_, .8 * o_] * part_[:, None]
    r['mouthPucker'] = np.c_[-x * .37, dy * .10 * RED, 7.0 - 2.3 * np.minimum(k_, 1.2) ** 2] * w[:, None] + puff(-1.3 * bell(CX + 12, CY + 2, 8, 12) * FRONT)
    tuck = np.exp(-((dy + 3.5) / 5.5) ** 2) * (1 - smooth(.62, 1.0, k_)) * FRONT; r['mouthRollLower'] = np.c_[0 * x, 1.6 * tuck, -4.2 * tuck] * LOWER[:, None] + puff(1.0 * bell(0, S[1] - 14, 15, 4) * LOWER)
    tuck = np.exp(-((dy - 3.0) / 5.0) ** 2) * (1 - smooth(.62, 1.0, k_)) * FRONT; r['mouthRollUpper'] = np.c_[0 * x, -1.5 * tuck, -3.4 * tuck] * (1 - LOWER)[:, None] + puff(.6 * bell(0, S[1] + 13, 14, 4) * (1 - LOWER))
    # AU 17, mentalis: the ball of the chin goes up and pushes both lips before it
    lift = np.interp(dy, [-34, -24, -12, 0, 8, 17], [0, 1, .95, .62, .28, 0]) * (1 - smooth(10, CX + 3, ax)) * FRONT; r['mouthShrugLower'] = np.c_[0 * x, 4.3 * lift, 1.6 * lift * np.exp(-((dy + 5) / 8) ** 2)] + puff(1.4 * bell(0, S[1] - 24, 15, 7) - 1.1 * bell(0, S[1] - 13.5, 14, 2.8)) * FRONT[:, None]
    lift = np.interp(dy, [-14, -5, 0, 8, 18], [0, .55, .9, 1, 0]) * (1 - smooth(8, CX + 2, ax)) * FRONT; r['mouthShrugUpper'] = np.c_[0 * x, 2.7 * lift, 1.5 * lift]
    r['cheekPuff'] = puff((8.5 * bell(42, CY + 7, 18, 19) + 2.4 * bell(0, S[1] + 11, 24, 8) + 1.6 * bell(0, S[1] - 13, 22, 7)) * FRONT)
    for s, k in ((1, 'mouthLeft'), (-1, 'mouthRight')): w = reach(24, 26, 26); far = smooth(-CX, CX, x * s); r[k] = np.c_[s * 6.0 * np.ones(n), 1.1 * far - .3, -1.2 * far] * w[:, None]
    # The jaw turns before the ear. The lower lip goes with it in the middle; the corners hang between the two jaws, go down by a little less than
    # half of it and are drawn in. The edges leave the corner upright, as on an oval, not in a point: that is what tells a mouth from a cut.
    fall = turn(X, OPEN) - X; fall[:, 2] *= 1 - .34 * smooth(9, 30, -(y - lipy)) * FRONT * (y > -118)  # the skin of the chin slides forward on the bone: no step under the lip
    k1 = np.minimum(k_, 1); corner = .43; round_ = np.sqrt(np.maximum(0, 1 - k1 ** 2.3)); low_, top_ = corner + (.955 - corner) * round_, .085 + (corner - .085) * (1 - round_)
    past = np.interp(ax - CX, [0, 9, 26], [1, .72, 0]); body_ = LOWER * low_ * past + (1 - LOWER) * top_ * past * (1 - smooth(1, 30, dy)) + JAW * (1 - past)
    near_ = np.where(dy > 0, 1 - smooth(20, 36, dy), 1 - smooth(4, 32, -dy)) * (1 - smooth(CX + 6, CX + 26, ax)) * smooth(-34, -14, z); sink = JAW * (1 - near_) + body_ * near_; sink = soften(sink, 6, np.clip(1.5 * np.exp(-(dy / 5) ** 2) * (k_ < 1.0), 0, 1))
    r['jawOpen'] = fall * sink[:, None] + np.c_[-sg * smooth(0, 3, ax) * 6.8 * k1 ** 1.2, 0 * x, 2.6 * k1 ** 2] * reach(22, 22, 26)[:, None] + puff((3.4 * bell(0, S[1] - 14.5, 21, 7.5) - 2.2 * bell(47, CY + 4, 12, 18)) * FRONT)  # the lip is drawn tight over the lower teeth, the hollow under it flattens
    # With mouthClose the lips stay on each other while the jaw goes down: how far a point falls is asked of its place alone, not of
    # the lip it hangs on, so nothing that touches at rest can part or cross.
    near = np.sqrt((x / 50) ** 2 + ((y - S[1] - 1.8) / 32) ** 2); b_ = (1 - smooth(.62, 1., near)) * smooth(-36, -20, z); f_ = np.interp(y - S[1], [-27, -19, -11, -3.7, 4.3, 12.8, 20.8], [1., .84, .46, .255, .205, .13, 0]) * (1 - .25 * smooth(12, 36, ax)); JAWD = soften(r['jawOpen'], 4, np.clip(1.4 * np.exp(-(dy / 4) ** 2) * (k_ < 1.06) * (z > 0), 0, 1)); r['mouthClose'] = (fall * f_[:, None] - JAWD) * b_[:, None]
    seam = np.exp(-(dy / 4) ** 2) * (k_ < 1.06) * (z > 0); hold = np.clip(1.4 * seam, 0, 1)
    done = {k: d if k == 'mouthClose' else soften(d, 4, hold) for k, d in r.items()}
    for k, d in two.items():
        d = soften(d, 4, hold)
        for s, w in (('Left', smooth(-7, 7, x)), ('Right', smooth(-7, 7, -x))): done[k + s] = d * w[:, None]
    return done

ARCH = 21.0
def arch_forward(teeth, tongue):
    """The rows as they come stand seven millimetres behind the lips: from the side one looks past them into an empty mouth. The front of the arch is brought up
    to ARCH, the side teeth stay clear of the cheek. Asked of the teeth as they are, so that it does nothing the second time."""
    P = ALL[teeth]; go = ARCH - P[(a['jaw'][teeth] < 127) & (np.abs(P[:, 0]) < 7) & (P[:, 1] < -66), 2].max()
    if go < .3: return
    j = np.r_[teeth, tongue]; ALL[j, 2] += go * np.r_[smooth(-16, 3, P[:, 2]), smooth(-30, 4, ALL[tongue, 2])]
    raw = a['position'].reshape(-1, 3); raw[j] = np.round(ALL[j] / 1000 / m['scale']['position'] * 32767); print('teeth forward by', round(float(go), 1), 'mm')

def main_shapes():
    teeth = np.unique(part['teeth']); tongue = np.unique(part['tongue']); arch_forward(teeth, tongue); arch = ALL[teeth]; ks = np.arange(0, 30, 3.); bow = np.array([arch[np.abs(np.abs(arch[:, 0]) - k) < 2.2][:, 2].max() if (np.abs(np.abs(arch[:, 0]) - k) < 2.2).any() else -99. for k in ks]); D = shapes(); full = {}
    for k, d in D.items():
        # Lips and lining never sink into the teeth: no deeper than they lay at rest, or than a millimetre before them.
        if k.startswith(('mouth', 'jaw')):
            p = X + d; room = p[:, 2] - np.interp(np.abs(p[:, 0]), ks, bow, right=-99) - np.where(INSIDE, .3, 1.6); was = z - np.interp(ax, ks, bow, right=-99) - np.where(INSIDE, .3, 1.6); bad = np.maximum(0, np.minimum(was, 0) - room) * (np.abs(y - lipy) < 22) * (z > 0) * (ax < CX + 4); d = d + np.c_[0 * x, 0 * x, soften(bad, 2)]
        e = np.zeros_like(ALL); e[SKIN] = d[back]
        if k == 'jawOpen': e[teeth] = (turn(ALL[teeth], OPEN) - ALL[teeth]) * (a['jaw'][teeth, None] > 127); e[tongue] = turn(ALL[tongue], OPEN) - ALL[tongue]
        full[k] = e
    lay = {k: v for k, v in part.items()}; light0 = a['normal'].reshape(-1, 3) / 32767.
    def slopes(e):
        r = light0.copy(); d = normals(X + e[SKIN[first]], T) - N; r[SKIN] += d[back]
        for k in ('teeth', 'tongue'): i = np.unique(lay[k]); r[i] += (normals(ALL + e, lay[k]) - normals(ALL, lay[k]))[i]
        return r
    old = {s['name']: s for s in m['shapes']}; dA, dP, dN = a['dAt'], a['dPos'].reshape(-1, 3), a['dNor'].reshape(-1, 3); shp, da, dp, dn, start, scale = [], [], [], [], 0, {}
    for s in m['shapes']:
        k = s['name']
        if k in full:
            e = full[k]; nn = slopes(full['jawOpen'] + e) - slopes(full['jawOpen']) if k == 'mouthClose' else slopes(e) - light0; size = np.linalg.norm(e, axis=1); hit = np.where((size > .06) | (np.abs(nn).max(1) > .035) & (cKDTree(ALL[size > .06]).query(ALL)[0] < 4))[0]; q = float(np.abs(e[hit]).max()) / 1000; rows = hit.astype('<u2'), np.round(e[hit] / 1000 / q * 32767).astype('<i2'), np.round(np.clip(nn[hit] / 2, -1, 1) * 32767).astype('<i2')
        else: c = slice(s['start'], s['start'] + s['count']); q = m['scale']['shapes'][k]; rows = dA[c], dP[c], dN[c]
        shp.append({**s, 'start': start, 'count': len(rows[0])}); scale[k] = q; start += len(rows[0]); da.append(rows[0]); dp.append(rows[1]); dn.append(rows[2])
    m['shapes'] = shp; m['scale']['shapes'] = scale; arrays = {**a, 'dAt': np.concatenate(da), 'dPos': np.vstack(dp), 'dNor': np.vstack(dn)}; pack(BIN, m, arrays); print(BIN, round(os.path.getsize(BIN) / 1e6, 2), 'MB', len(shp), 'shapes', start, 'rows'); assert set(MINE) == set(full), set(MINE) ^ set(full)
def pack(path, meta, arrays):
    out, blobs, off = {}, [], 0; code = {'i1': 'i1', 'u1': 'u1', 'u2': 'u2', 'i2': 'i2', 'u4': 'u4', 'f4': 'f4'}
    for k, v in arrays.items(): b = np.ascontiguousarray(v).tobytes(); out[k] = [off, int(np.asarray(v).size), code[np.asarray(v).dtype.str[1:]]]; b += b'\0' * (-len(b) % 4); blobs.append(b); off += len(b)
    j = json.dumps({**meta, 'arrays': out}, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(path, 'wb').write(struct.pack('<I', len(j)) + j + b''.join(blobs))

# ---- the lines ----
def lip_points():
    """where the opening of the mouth is, read by the shader of hero-lines.js: points that the middle mesh has too"""
    top = next(t for t in m['tiers'] if t['name'] == 'middle')['points']; few = SKIN[SKIN < top]; w = W[few]; edge = np.abs(X[w][:, 1] - lipy[w]) < 1.6
    near_ = lambda q, on: int(few[on][np.argmin(np.linalg.norm(X[w][on] - q, axis=1))])
    return [near_(S, edge & (LOWER[w] < .1)), near_(S, edge & (LOWER[w] > .9)), near_(at('mouthCornerL'), edge), near_(at('mouthCornerR'), edge)]
def main_lines():
    """Two layers of relief, 128 where nothing is, 1 mm from 0 to 255: red what frontalis, zygomaticus, orbicularis and mentalis gather, green what corrugator, procerus, nasalis and
    orbicularis oris do. Where layers meet they never belong to the same muscle; how much of each shows is asked by place (hero-lines.js)."""
    import cv2
    uv = a['uv'].reshape(-1, 2) / 65535.; tris = part['skin']; p = ALL[tris]; mid = p.mean(1); use = tris[(np.abs(mid[:, 0]) < 72) & (mid[:, 1] > -112) & (mid[:, 1] < 72) & (mid[:, 2] > -34) & (uv[tris][:, :, 1].min(1) > .182)]
    q = uv[use]; lo = q.reshape(-1, 2).min(0) - .004; hi = q.reshape(-1, 2).max(0) + .004; wide, high = 1024, int(round(1024 * (hi[1] - lo[1]) / (hi[0] - lo[0]) / 64)) * 64; at_ = np.stack([(q[:, :, 0] - lo[0]) / (hi[0] - lo[0]) * wide - .5, (1 - (q[:, :, 1] - lo[1]) / (hi[1] - lo[1])) * high - .5], 2); place = np.full((high, wide, 3), np.nan)
    for t, i in enumerate(use):
        A_, B_, C_ = at_[t]; det = (B_[0] - A_[0]) * (C_[1] - A_[1]) - (C_[0] - A_[0]) * (B_[1] - A_[1])
        if abs(det) < 1e-9: continue
        x0, y0 = np.maximum(np.floor(at_[t].min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(at_[t].max(0)).astype(int) + 1, [wide - 1, high - 1]); u, w = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); b1 = ((u - A_[0]) * (C_[1] - A_[1]) - (C_[0] - A_[0]) * (w - A_[1])) / det; b2 = ((B_[0] - A_[0]) * (w - A_[1]) - (u - A_[0]) * (B_[1] - A_[1])) / det; b0 = 1 - b1 - b2; k = np.minimum(np.minimum(b0, b1), b2) > -.03
        place[w[k], u[k]] = b0[k][:, None] * ALL[i[0]] + b1[k][:, None] * ALL[i[1]] + b2[k][:, None] * ALL[i[2]]
    ok = ~np.isnan(place[..., 0]); P = np.nan_to_num(place); x_, y_, z_ = P[..., 0], P[..., 1], P[..., 2]; ax_ = np.abs(x_); rng = np.random.default_rng(406)
    def noise(size, seed):
        g = np.random.default_rng(seed).normal(size=(64, 64)).astype('f4'); u = (x_ / size + 32) % 63; w = (y_ / size + 32) % 63; f = cv2.remap(g, u.astype('f4'), w.astype('f4'), cv2.INTER_CUBIC); return np.clip(f, -2, 2)
    # A line: a sharp floor between two soft lips; its strength comes and goes along it.
    crease = lambda d, w: -np.exp(-(d / w) ** 2) + .38 * np.exp(-((np.abs(d) - 2.3 * w) / (1.25 * w)) ** 2); fade = lambda t, a1, a2, b1, b2: smooth(a1, a2, t) * (1 - smooth(b1, b2, t)); some = lambda seed, size=9: np.clip(.72 + .30 * noise(size, seed), .15, 1.2)
    R, G = np.zeros_like(x_), np.zeros_like(x_); br = np.interp(ax_, _k, BROW)
    # Forehead: long furrows, higher in the middle, none reaches the temples; broken where the two halves of the muscle part.
    for i, (h, d, r) in enumerate([(12.5, .20, 34), (20, .30, 40), (28.5, .26, 37), (37, .16, 30)]): R += d * crease(y_ - (br.mean() * 0 + 13.5 + h + 1.7 * noise(17, 10 + i) - .0016 * x_ ** 2 * (1 + .2 * i)), .85) * (1 - smooth(r - 14, r, ax_)) * some(20 + i) * (y_ > br + 6)
    # Crow's feet: three or four rays from the outer corner of the eye, late and short at his age.
    ox, oy = 47.5, -2.6
    for i, (deg, d, l) in enumerate([(33, .12, 11), (12, .17, 14), (-10, .18, 15), (-33, .13, 12)]):
        for s in (1, -1): dx, dy_ = x_ * s - ox, y_ - oy; t_ = np.hypot(dx, dy_); R += d * crease((np.arctan2(dy_, dx) - np.radians(deg + 3 * s) - .012 * (t_ - 8)) * t_ + .5 * noise(6, 40 + i), .62) * fade(t_, 3.5, 6.5, l * .55, l) * (dx > 0) * some(50 + i, 5)
    # The fold from the wing of the nose past the corner of the mouth, and a second one behind it when he smiles widely.
    def path(pts):
        p_ = np.array(pts, float); q_ = np.stack([ax_, y_], -1); best = np.full(x_.shape, 1e9); sg_ = np.zeros_like(x_); al = np.zeros_like(x_); ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p_, axis=0), axis=1))]
        for i in range(len(p_) - 1): e = p_[i + 1] - p_[i]; l = np.linalg.norm(e); r_ = q_ - p_[i]; t_ = np.clip((r_[..., 0] * e[0] + r_[..., 1] * e[1]) / l ** 2, 0, 1); d_ = r_ - t_[..., None] * e; g_ = np.hypot(d_[..., 0], d_[..., 1]); f_ = g_ < best; best[f_] = g_[f_]; al[f_] = ((ln[i] + t_ * l) / ln[-1])[f_]; sg_[f_] = np.sign(e[0] * d_[..., 1] - e[1] * d_[..., 0])[f_]
        return best * sg_, al
    d_, t_ = path(FOLD); R += .34 * crease(d_ + .5 * noise(11, 60), .95) * fade(t_, .02, .22, .66, .97) * some(61, 12); d_, t_ = path([(CX + 13, CY + 13), (CX + 15.5, CY + 3), (CX + 14, CY - 8)]); G += .20 * crease(d_ + .4 * noise(9, 62), .8) * fade(t_, 0, .35, .6, 1) * some(63)
    # The chin puckers like the skin of an orange; under the lip a groove.
    ball = np.exp(-(x_ / 14) ** 2 - ((y_ - S[1] + 25) / 8.5) ** 2); R += .15 * ball * np.minimum(0, noise(2.6, 70) + .1) ; R += .22 * crease(y_ - (S[1] - 14.2 - .006 * x_ ** 2), 1.1) * (1 - smooth(9, 17, ax_)) * some(71)
    # Between the brows: two furrows, never alike, and one across the root of the nose.
    for s, d, h in ((1, .34, 0), (-1, .25, 2.5)): G += d * crease(x_ * s - (5.6 + h * .25 + .10 * (y_ - 9)) + .4 * noise(8, 80 + s), .85) * fade(y_, 1, 6, 15 - h, 25 - h) * (x_ * s > 0)
    G += .24 * crease(y_ - (1.5 - .035 * x_ ** 2) + .3 * noise(7, 83), .8) * (1 - smooth(4, 10, ax_)) * (z_ > 8)
    # On the sides of the nose, when it is drawn up.
    for i in range(3): G += .15 * crease((y_ + 9 + 5 * i) - .55 * (ax_ - 9) + .4 * noise(6, 90 + i), .6) * fade(ax_, 3.5, 6, 10.5, 14.5) * (z_ > 8)
    # Under the lower lid.
    low = np.array(sorted([(abs(c[0]), c[1]) for c in X[np.r_[loop('lidLowL')]]])); ly = np.interp(ax_, low[:, 0], low[:, 1])
    for i, (h, d) in enumerate([(3.4, .11), (6.4, .15), (9.6, .10)]): G += d * crease(y_ - (ly - h - .045 * i * np.maximum(0, 30 - ax_)) + .3 * noise(6, 100 + i), .6) * fade(ax_, 19 + i, 26, 40, 48) * some(101 + i, 6)
    # Round the lips, across them, when they are pursed.
    dy_ = y_ - (S[1] + (CY - S[1]) * np.clip(ax_ / CX, 0, 1.3) ** 2); ray = x_ * (1 - .012 * np.abs(dy_)); G += .10 * np.minimum(0, np.cos(2 * np.pi * (ray + .7 * noise(5, 110)) / 3.4)) * (fade(dy_, 7.5, 10, 13, 17) + .8 * fade(-dy_, 10, 12, 14, 18)) * (1 - smooth(14, 25, ax_))
    img = np.full((high, wide, 3), 128, 'u1')
    for k, f in ((0, R), (1, G)): f = np.where(ok, f, 0); f = cv2.GaussianBlur(f.astype('f4'), (0, 0), .7); img[..., k] = np.clip(np.round(128 + 255 * f), 0, 255)
    cv2.imwrite(LINES, img[..., ::-1], [cv2.IMWRITE_PNG_COMPRESSION, 9]); box = [round(float(v), 6) for v in (*lo, *(hi - lo))]; json.dump({'box': box, 'lips': lip_points(), 'what': 'box: left, low, width, height of hero-lines.png in the flat layout of hero-head.bin; lips: numbers of the points in the middle of the upper and the lower lip and at the corners left and right, where they touch'}, open(LINES[:-3] + 'json', 'w')); mm = np.median(np.linalg.norm(np.diff(P[high // 2], axis=0), axis=1)[ok[high // 2][1:] & ok[high // 2][:-1]]); print(LINES, wide, 'x', high, os.path.getsize(LINES) // 1024, 'kB', box, round(float(mm), 3), 'mm a point')

if __name__ == '__main__':
    if '--lines' not in sys.argv and 'mouth-1' in m.get('touched', []): sys.exit('The mouth of this head is finished (hero_head_mouth.py) and its lips have another form now: run build_hero_head.py first, then this.')
    if '--lines' not in sys.argv: main_shapes(); m, a = read()
    if '--shapes' not in sys.argv: main_lines()
    if '--lines' not in sys.argv: import hero_head_mouth; hero_head_mouth.main()  # lips, teeth, tongue and shut lids, on the shapes as they are now
