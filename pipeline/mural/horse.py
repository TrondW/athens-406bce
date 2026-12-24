"""Horses for the wall painter: the city's scanned horse (CC0, the same bones as
src/game/horse-body.js), with the arched neck, clipped mane, long tail and lean
head of the Parthenon frieze. In the resting horse z runs to the nose, y up,
x to its left; in the picture it looks to the right (side=-1: we see its right)
or to the left. Unit here: a man's height; a horse stands about .80 at the
withers, small beside its rider, as Greek painters drew it.
"""
import json, struct
import numpy as np
from scipy.spatial import cKDTree
import scipy.sparse as sp
from body import CACHE, rot, unit, tris, normals, dir_
from cloth import smooth
from draw import Thing, hexa, INK, THIN, smooth_line
import inner, os

GLB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../external_assets/pbr/models/animals/horse_standing.glb')
S0 = .695  # scan metres to man heights
J = dict(fore=dict(S=(1.02, .20), E=(.69, .165), K=(.43, .232), F=(.135, .240), H=(0, .295)), hind=dict(S=(.93, -.43), E=(.70, -.335), K=(.47, -.575), F=(.135, -.555), H=(0, -.505)))
POLL, N1, N2 = (1.44, .52), (1.00, .24), (1.22, .39)


def _load():
    b = open(GLB, 'rb').read(); n, = struct.unpack('<I', b[12:16]); j = json.loads(b[20:20 + n]); raw = b[28 + n:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]; c = {'VEC3': 3, 'SCALAR': 1, 'VEC2': 2}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride')
        if st and st != c * int(t[2]): return np.stack([np.frombuffer(raw, t, a['count'] and c, o + st * k) for k in range(a['count'])])
        return np.frombuffer(raw, t, a['count'] * c, o).reshape(-1, c)
    out = {}
    for p in j['meshes'][0]['primitives']:
        P = acc(p['attributes']['POSITION']).astype(float); T = acc(p['indices']).reshape(-1, 3).astype(int); name = j['materials'][p['material']]['name']; u, i = np.unique(np.round(P, 5), axis=0, return_inverse=True); T = i.ravel()[T]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; out['eye' if 'eye' in name else 'lid' if 'lid' in name else 'mane' if 'mane' in name else 'body'] = (u, T)
    return out


def loop(P, T):
    """One step of Loop's smoothing: four triangles for one."""
    E = np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); u, inv, cnt = np.unique(E, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); n, m = len(P), len(u); k = len(T); opp = np.r_[T[:, 2], T[:, 0], T[:, 1]]; so = np.zeros((m, 3)); np.add.at(so, inv, P[opp]); mid = np.where((cnt == 2)[:, None], (P[u[:, 0]] + P[u[:, 1]]) * 3 / 8 + so / 8, (P[u[:, 0]] + P[u[:, 1]]) / 2)
    A = sp.coo_matrix((np.ones(2 * m), (np.r_[u[:, 0], u[:, 1]], np.r_[u[:, 1], u[:, 0]])), (n, n)).tocsr(); deg = np.asarray(A.sum(1)).ravel(); be = u[cnt == 1]; onb = np.zeros(n, bool); onb[be.ravel()] = True; beta = np.where(deg > 3, 3 / (8 * np.maximum(deg, 1)), 3 / 16); Q = P * (1 - deg * beta)[:, None] + (A @ P) * beta[:, None]; Q[onb] = P[onb]; e = n + inv.reshape(3, k)
    return np.vstack([Q, mid]), np.vstack([np.c_[T[:, 0], e[0], e[2]], np.c_[T[:, 1], e[1], e[0]], np.c_[T[:, 2], e[2], e[1]], e.T])


def shares(P):
    """How much of each bone a point takes; after sharesAt() in src/game/horse-body.js."""
    x, y, z = P.T; sm = lambda v, a, b: smooth(a, b, v); W = np.zeros((len(P), 24)); headed = np.maximum(sm((z - .50) + (1.36 - y) * .35, -.035, .055), np.where(z > .47, sm(y, 1.44, 1.49), 0)); s = (y - 1.0) * .857 + (z - .24) * .51; front = sm(z, .13, .30) * sm(y, .86, 1.02); n1, n2, h = sm(s, -.10, .17) * front, sm(s, .13, .36) * front, headed * front; neck = [n1 * (1 - n2), n2 * (1 - h), h]
    tail = sm(-z, .655, .70) * (1 - sm(y, .96, 1.02)) * ((y < .74) | (z < -.685)); side = abs(x); on = (tail == 0) & (y < 1.02); fore = z > -.10
    leg = np.where(fore, (1 - sm(y, .60, 1.0)) * np.maximum(sm(side, .03, .10), 1 - sm(y, .56, .64)) * sm(z, -.03, .11) * (1 - sm(z, .36, .46) * sm(y, .6, .7)), (1 - sm(y, .58, .97)) * np.maximum(sm(side, .02, .09), 1 - sm(y, .54, .64)) * (1 - sm(z, -.32, -.15))) * on
    j = lambda k: np.where(fore, J['fore'][k][0], J['hind'][k][0]); e, k, f = sm(j('E') - y, -.10, .09), sm(j('K') - y, -.055, .055), sm(j('F') + .012 - y, -.035, .035); own = [1 - e, e * (1 - k), k * (1 - f), f]; trunk = (1 - n1) * (1 - leg) * (1 - tail); fw = sm(z, -.34, .10); W[:, 0] = trunk * (1 - fw) + tail; W[:, 1] = trunk * fw
    for i, w in enumerate(neck): W[:, 2 + i] += w * (1 - leg)
    base = 8 + 4 * (np.where(x > 0, 0, 2) + fore)
    for i, w in enumerate(own): np.add.at(W, (np.arange(len(P)), base + i), w * leg)
    return W / W.sum(1, keepdims=True)


def build():
    path = CACHE + 'horse4.npz'
    if os.path.exists(path): z = np.load(path); return z['P'], z['T'], z['W'], z['E']
    m = _load(); P, T = m['body']; eye = m['eye'][0]
    # The scan looks aside and down; the head comes straight and the neck fuller along the crest.
    s = lambda Q: smooth(-.02, .42, (Q[:, 1] - 1.0) * .75 + (Q[:, 2] - .24) * .62); mid = eye[:, 0].mean()
    def straight(Q): Q = Q.copy(); Q[:, 0] -= mid * s(Q) ** 1.3; return Q
    P, eye = straight(P), straight(eye); P, T = loop(P, T); W = shares(P); np.savez_compressed(path, P=P, T=T, W=W, E=eye); return P, T, W, eye


HP, HT, HW, HE = build()

# Lines on the flank, (z, y) at rest: weight, tone (1 dark, 0 thinned), points.
MARKS = {
    'jaw': (.8, 1, [(.560, 1.395), (.545, 1.352), (.548, 1.305), (.572, 1.275), (.612, 1.262)]),
    'cheek': (.45, .4, [(.628, 1.345), (.660, 1.300), (.700, 1.245)]),
    'nostril': (.75, 1, [(.775, 1.168), (.790, 1.182), (.792, 1.200), (.778, 1.206), (.768, 1.194)]),
    'mouth': (.65, 1, [(.782, 1.118), (.758, 1.126), (.732, 1.140), (.712, 1.156)]),
    'throat': (.6, 1, [(.500, 1.330), (.470, 1.270), (.440, 1.200)]),
    'neck': (.5, .4, [(.455, 1.255), (.410, 1.160), (.370, 1.080), (.345, 1.010)]),
    'shoulder': (.7, 1, [(.165, 1.085), (.215, 1.000), (.290, .915), (.345, .845), (.338, .775)]),
    'blade': (.45, .4, [(.120, 1.090), (.110, 1.000), (.120, .900), (.150, .820)]),
    'elbow': (.75, 1, [(.100, .760), (.085, .705), (.110, .668), (.150, .650)]),
    'forearm': (.5, .4, [(.200, .720), (.215, .640), (.225, .560), (.232, .500)]),
    'forearm2': (.45, .4, [(.262, .700), (.268, .610), (.262, .530)]),
    'rib1': (.35, .3, [(.010, .950), (-.020, .860), (-.030, .770), (-.015, .700)]),
    'rib2': (.35, .3, [(-.070, .940), (-.100, .850), (-.110, .760), (-.095, .700)]),
    'rib3': (.35, .3, [(-.150, .930), (-.180, .850), (-.190, .770)]),
    'flank': (.75, 1, [(-.225, .905), (-.262, .840), (-.272, .770), (-.255, .705), (-.232, .665)]),
    'haunch': (.55, .4, [(-.330, 1.060), (-.385, .990), (-.400, .910), (-.375, .830)]),
    'thigh': (.6, 1, [(-.575, .850), (-.545, .760), (-.505, .690), (-.500, .620), (-.520, .560)]),
    'gaskin': (.5, .4, [(-.430, .690), (-.470, .610), (-.510, .540)]),
    'hock': (.55, 1, [(-.610, .480), (-.588, .450), (-.592, .415)]),
    'knee': (.5, .4, [(.205, .455), (.232, .440), (.258, .455)]),
    'cannon': (.4, .4, [(.232, .390), (.232, .300), (.232, .190)]),
    'cannon2': (.4, .4, [(-.575, .390), (-.570, .300), (-.562, .190)]),
    'coronet': (.7, 1, [(.248, .062), (.285, .072), (.318, .062)]),
    'coronet2': (.7, 1, [(-.552, .062), (-.515, .072), (-.482, .062)]),
}


def _project(q, side):
    """Lay a line of (z, y) on the flank that lies at x of this sign: triangle and weights."""
    P, T = HP, HT; A = P[T]; zy = A[:, :, [2, 1]]; lo, hi = zy.min(1), zy.max(1); tri = []; wt = []
    for z, y in q:
        c = np.where((lo[:, 0] <= z) & (hi[:, 0] >= z) & (lo[:, 1] <= y) & (hi[:, 1] >= y))[0]; best = None
        for i in c:
            a, b, d = zy[i]; m = np.array([b - a, d - a]).T; det = np.linalg.det(m)
            if abs(det) < 1e-12: continue
            u, v = np.linalg.solve(m, np.array([z, y]) - a)
            if u < -1e-6 or v < -1e-6 or u + v > 1 + 1e-6: continue
            x = A[i, 0, 0] * (1 - u - v) + A[i, 1, 0] * u + A[i, 2, 0] * v
            if best is None or x * side > best[0]: best = (x * side, i, (1 - u - v, u, v))
        if best: tri.append(best[1]); wt.append(best[2])
    return np.array(tri, int), np.array(wt)


_M = {}
def marks(side):
    if side not in _M:
        path = CACHE + f'horse-marks4{side}.npz'
        if os.path.exists(path): z = np.load(path); _M[side] = {n: (z[n + '_t'], z[n + '_w']) for n in MARKS}
        else:
            _M[side] = {n: _project(inner.curve(v[2], step=.008), side) for n, v in MARKS.items()}; np.savez(path, **{n + '_t': v[0] for n, v in _M[side].items()}, **{n + '_w': v[1] for n, v in _M[side].items()})
    return _M[side]


ang = lambda a, b: np.degrees(np.arctan2(b[0] - a[0], b[1] - a[1]))  # direction in the picture of (y, z) points
REST = {k: [ang(j['S'], j['E']), ang(j['E'], j['K']), ang(j['K'], j['F']), ang(j['F'], j['H'])] for k, j in J.items()}
# Legs: directions of upper bone, forearm, cannon, pastern, in degrees; near side first. Neck and head: added turns, up is +.
H = {
    'stand': dict(pitch=0, neck=(12, 8), head=-24, fore=[(-96, -88, -90, -58), (-92, -84, -92, -58)], hind=[(-68, -124, -88, -60), (-64, -116, -86, -58)], tail=(-104, -92, -88)),
    'walk': dict(pitch=0, neck=(14, 8), head=-26, fore=[(-84, -52, -112, -70), (-104, -98, -104, -74)], hind=[(-58, -108, -78, -52), (-78, -138, -104, -80)], tail=(-112, -98, -90)),
    'prance': dict(pitch=6, neck=(18, 12), head=-38, fore=[(-70, -10, -112, -130), (-98, -88, -90, -58)], hind=[(-54, -112, -72, -44), (-74, -134, -98, -70)], tail=(-120, -104, -92)),
    'canter': dict(pitch=16, neck=(12, 10), head=-36, fore=[(-60, -4, -96, -124), (-72, -26, -122, -140)], hind=[(-52, -104, -64, -34), (-68, -122, -84, -54)], tail=(-150, -128, -104)),
    'gallop': dict(pitch=9, neck=(2, 4), head=-18, fore=[(-46, 8, -34, -52), (-56, -18, -70, -84)], hind=[(-92, -140, -128, -120), (-82, -126, -112, -96)], tail=(-172, -160, -140)),
    'rear': dict(pitch=38, neck=(6, 8), head=-52, fore=[(-34, 24, -78, -104), (-50, -4, -112, -128)], hind=[(-30, -84, -46, -20), (-46, -100, -62, -34)], tail=(-128, -112, -98)),
    'fall': dict(pitch=-24, neck=(16, 6), head=-20, fore=[(-60, -6, -166, 178), (-76, -44, -178, 176)], hind=[(-80, -132, -104, -80), (-70, -120, -96, -70)], tail=(-132, -112, -98)),
    'down': dict(pitch=8, neck=(-22, -26), head=-34, fore=[(-30, 24, -160, -172), (-60, -8, -172, 176)], hind=[(4, -168, -2, 4), (-12, 180, -10, -4)], tail=(-172, -166, -158)),
    'graze': dict(pitch=-3, neck=(-46, -34), head=-22, fore=[(-84, -76, -84, -52), (-104, -98, -98, -66)], hind=[(-64, -120, -86, -58), (-76, -132, -98, -70)], tail=(-104, -92, -88)),
    'pull': dict(pitch=5, neck=(20, 12), head=-44, fore=[(-66, -8, -106, -124), (-94, -78, -100, -66)], hind=[(-50, -108, -68, -40), (-76, -136, -100, -74)], tail=(-140, -118, -100)),
}
COATS = dict(bay=('#8a4b28', '#2a1c17'), white=('#ebe2cd', '#b9a27a'), black=('#3a2c27', '#1d1613'), chestnut=('#a65a2e', '#d3a05a'), dun=('#c89a5c', '#4a3020'), red=('#9c3a26', '#3a1c16'))


class Horse:
    """pose: a name from H or a dict like them. right: does it look to the right."""
    def __init__(self, pose='stand', right=True, size=1., at=(0, 0, 0), yaw=0):
        q = dict(H[pose]) if isinstance(pose, str) else pose; self.q = q; self.right = right; self.size = size; R2 = lambda a: np.array([[np.cos(np.radians(a)), np.sin(np.radians(a))], [-np.sin(np.radians(a)), np.cos(np.radians(a))]])  # turns (y, z), nose up is +
        o = np.array([.80, -.12]); tr = R2(q['pitch']); trunk = lambda p: o + tr @ (np.asarray(p) - o); piv = np.zeros((24, 2)); now = np.zeros((24, 2)); turn = np.zeros(24); piv[0] = piv[1] = o; now[0] = now[1] = o; turn[0] = turn[1] = q['pitch']
        a1 = q['pitch'] + q['neck'][0] - q['pitch'] * .45; a2 = a1 + q['neck'][1]; a3 = a2 + q['head']; prev = 1
        for i, (p, a) in enumerate(((N1, a1), (N2, a2), (POLL, a3))): piv[2 + i] = p; now[2 + i] = now[prev] + R2(turn[prev]) @ (piv[2 + i] - piv[prev]); turn[2 + i] = a; prev = 2 + i
        for i, p in enumerate(((.98, -.69), (.76, -.775), (.50, -.80))): piv[5 + i] = p; now[5 + i] = trunk(p); turn[5 + i] = q['pitch']
        near = 1 if not right else -1  # x of the side we see; right-looking horses show their right
        for l, (part, x) in enumerate((('hind', 1), ('fore', 1), ('hind', -1), ('fore', -1))):
            d = q[part][0 if x == near else 1]; j = J[part]; pts = [j['S'], j['E'], j['K'], j['F']]; c = trunk(pts[0])
            for i in range(4):
                b = 8 + 4 * l + i; a = (d[i] - REST[part][i] + 180) % 360 - 180; piv[b] = pts[i]; now[b] = c; turn[b] = a
                if i < 3: c = c + R2(a) @ (np.array(pts[i + 1]) - pts[i])
        self.piv, self.now, self.turn = piv, now, turn; self.raw = HP; X = self.carry(HP, HW); low = X[:, 1].min(); self.drop = low; self.at = np.array(at, float); self.yaw = yaw; self.near = near
        self.P = self.world(X); self.T = HT if right else HT; self.N = normals(self.P, self.T); self.k = S0 * size

    def carry(self, P, W):
        """Blend of planar turns; lengths are kept by blending angle and place apart."""
        a = np.radians(self.turn); c, s = W @ np.cos(a), W @ np.sin(a); n = np.hypot(c, s); c, s = c / n, s / n; y, z = P[:, 1], P[:, 2]; yy = np.zeros(len(P)); zz = np.zeros(len(P))
        for b in range(24):
            w = W[:, b]; m = w > 0
            if not m.any(): continue
            ca, sa = np.cos(a[b]), np.sin(a[b]); dy, dz = y[m] - self.piv[b, 0], z[m] - self.piv[b, 1]; yy[m] += w[m] * (self.now[b, 0] + ca * dy + sa * dz); zz[m] += w[m] * (self.now[b, 1] - sa * dy + ca * dz)
        return np.c_[P[:, 0], yy, zz]

    def world(self, X):
        """Scan to picture: x right, y up, z to us."""
        X = np.atleast_2d(np.asarray(X, float)); k = S0 * self.size; s = 1 if self.right else -1; Q = np.c_[s * (X[:, 2] + .02), X[:, 1] - self.drop, -s * X[:, 0] * 1.0] * k; return Q @ rot((0, 1, 0), self.yaw).T + self.at

    def on(self, part, p):
        """A point given on the resting horse, carried by one bone: trunk 0/1, neck 2/3, head 4."""
        p = np.atleast_2d(np.asarray(p, float)); W = np.zeros((len(p), 24)); W[:, part] = 1; return self.world(self.carry(p, W))

    def seat(self):
        """Where a rider's crotch rests."""
        return self.on(1, [0, 1.135, .02])[0]


def horse(pose='stand', right=True, coat='bay', size=1., at=(0, 0, 0), yaw=0, bridle='#a63a26', mane='crest', tail=1., seed=0, blaze=None, cloth=None):
    h = Horse(pose, right, size, at, yaw); rng = np.random.default_rng(seed); c, dark = COATS[coat] if isinstance(coat, str) else coat; k = h.k; side = h.near; X = HP; x, y, z = X.T
    # Tail hair of the scan goes: a drawn one takes its place.
    keep = ~((z < -.690) & (y < .955)); t = HT[keep[HT].all(1)]; soft = lambda uv, col, b: col
    uv = np.c_[z, y]; dk = hexa(dark); base = hexa(c)
    def paint(uv, col, b):
        o = col.copy(); zz, yy = uv[:, 0], uv[:, 1]; hoof = (yy < .062 - .10 * np.where(zz > 0, zz - .285, zz + .515)); leg = smooth(.42, .20, yy)[:, None] * (.0 if coat in ('white',) else .55); o = o * (1 - leg) + dk * leg; o[hoof] = hexa('#5a4636') if coat != 'black' else hexa('#8a7a60'); m = smooth(1.235, 1.19, yy) * smooth(.70, .74, zz); o = o * (1 - .45 * m[:, None]) + dk * .45 * m[:, None]
        if blaze: o[(zz > .60) & ((yy - 1.375) * .55 + (zz - .655) * .83 > .030)] = hexa(blaze)
        return o
    L = []
    for n, (tr, w) in marks(side).items():
        v = MARKS[n]
        if len(tr) < 2: continue
        q = (h.P[HT[tr]] * w[..., None]).sum(1) + h.N[HT[tr, 0]] * .0008; L.append(dict(p=q, w=v[0], tone=v[1] if coat != 'black' else 1, ink=None if coat != 'black' else '#c9b28c' if v[1] < .5 else '#e0cda6', deep=.02, least=3, soft=2.5, alpha=1 if coat != 'black' else .75))
    body = Thing(h.P, t, c, 'horse', uv=uv, paint=paint, lines=L, shade=.80, dark=hexa(c) * np.array([.74, .70, .70]) if coat != 'white' else '#a9b0ad'); out = [body]; body.sort = 'horse'
    # Eye: large, almond, dark, with a lid.
    e = HE[HE[:, 0] * side > np.median(HE[:, 0] * side)]; ec = e.mean(0) + [side * .004, 0, 0]; eye = lambda q: h.on(4, [(ec[0] + side * .010, ec[1] + b * .036, ec[2] + a * .036) for a, b in q]); al = inner.curve([(-.60, -.16), (-.25, .36), (.25, .40), (.66, .10), (.25, -.36), (-.25, -.38), (-.60, -.16)], 40); body.fills = [dict(poly=eye(al), colour='#f2e8d4', free=True, at=eye([(0, 0)])[0]), dict(poly=eye([(np.cos(a) * .32 + .03, np.sin(a) * .34) for a in np.linspace(0, 6.28, 24)]), colour='#1c1210', free=True, clip=eye(al), at=eye([(0, 0)])[0])]
    body.lines += [dict(p=eye(al[:21]), w=.8, tone=1, free=True, deep=.05, soft=1.2), dict(p=eye(al[20:]), w=.45, tone=1, free=True, deep=.05, soft=1.2), dict(p=eye(inner.curve([(-.8, .30), (-.2, .82), (.5, .74), (.9, .40)], 18)), w=.45, tone=1, free=True, deep=.05, soft=1.2)]
    # Mane: clipped to a standing brush, or locks that fall on our side.
    tree = cKDTree(X[:, 1:]); up = []; T0 = np.linspace(0, 1, 46)
    crest = np.array([(y_, z_) for y_, z_ in ((np.interp(u, [0, .25, .5, .75, 1], [1.108, 1.185, 1.285, 1.395, 1.475]), np.interp(u, [0, .25, .5, .75, 1], [.105, .185, .285, .385, .485])) for u in T0)]); mid = abs(X[:, 0]) < .035; near = X[mid]; pts = []
    for (y_, z_) in crest: d = np.array([.80, -.60]); s_ = (near[:, 1:] - [y_, z_]) @ d; off = abs((near[:, 1:] - [y_, z_]) @ np.array([.60, .80])); ok = off < .022; i = np.argmax(np.where(ok, s_, -9)); pts.append(near[i])
    pts = np.array(pts); pts[:, 0] = 0; pts = smooth_line(pts, 3); wt = shares(np.c_[pts[:, 0], pts[:, 1] - .01, pts[:, 2]]); wt[:, 8:] = 0; wt[:, 0] *= 0; wt /= wt.sum(1, keepdims=True); root = h.world(h.carry(pts, wt)); g = np.gradient(root, axis=0); g[:, 2] = 0; g = unit(g); upv = np.c_[-g[:, 1], g[:, 0], 0 * g[:, 0]] * (1 if right else -1); high = np.interp(T0, [0, .08, .5, .92, 1], [.012, .034, .052, .050, .040]) * k / S0 * .80
    lines = []
    if mane == 'crest':
        for zoff in (-.012, .012): up.append(np.vstack([root - upv * .012 + [0, 0, zoff * k], root + upv * high[:, None] + [0, 0, zoff * k * 1.1]]))
        n = len(T0); i = np.arange(n - 1); f = np.vstack([np.stack([i, i + 1, i + 1 + n, i + n], 1), np.stack([i, i + 1, i + 1 + n, i + n], 1) + 2 * n, np.stack([i + n, i + 1 + n, i + 1 + 3 * n, i + 3 * n], 1)]); light = '#7c5a3a' if coat != 'white' else '#8a7450'
        for i in range(1, n - 1): lines.append(dict(p=np.linspace(root[i] - upv[i] * .008, root[min(i + 1, n - 1)] + upv[i] * high[i] * .92, 6) + [0, 0, .016 * k], w=.30, ink=light, deep=.03, taper=(.6, .1)))
        out.append(Thing(np.vstack(up), tris(f), dark, 'mane', shade=.9, lines=lines, bias=.004))
    else:
        locks(out, root, upv, dark, k, rng, right)
    # Forelock between the ears.
    fo = h.on(4, [(side * .01, 1.475, .505), (side * .02, 1.455, .555), (side * .025, 1.415, .600), (side * .02, 1.385, .625)]); out.append(_lock(inner.curve(fo, 12), .013 * k / S0 * .7, dark, 1))
    # Tail: a long fall of hair in several strands.
    a0, a1, a2 = q_tail(h); rt = h.on(0, [0, 1.005, -.675])[0]; s = 1 if right else -1; L_ = .86 * k / S0 * .70 * tail
    for j, (d, w, zz) in enumerate(((0, .046, .012), (-6, .036, .004), (7, .034, -.004), (-11, .024, .016))):
        pth = [rt]; m = 22; 
        for i in range(m): u = i / m; a = np.radians(np.interp(u, [0, .45, 1], [a0, a1, a2]) + d * u * 1.6 + 5 * np.sin(u * 7 + j * 1.7) * u); pth.append(pth[-1] + np.array([np.cos(a) * s, np.sin(a), 0]) * L_ / m * (1 - .06 * j))
        pth = np.array(pth) + [0, 0, zz]; out.append(_lock(pth, np.interp(np.linspace(0, 1, m + 1), [0, .12, .5, .85, 1], [.4, .8, 1.15, .7, .05]) * w * k / S0 * .74, dark, 3, bias=.002 * (4 - j)))
    # Bridle: cheek strap, noseband, browband, bit and reins.
    if bridle:
        bl = []
        for q, w in (([(.565, 1.432), (.600, 1.360), (.650, 1.270), (.700, 1.178)], .9), ([(.735, 1.300), (.715, 1.240), (.690, 1.205), (.655, 1.190)], .9), ([(.600, 1.470), (.590, 1.430), (.560, 1.410)], .8), ([(.560, 1.425), (.535, 1.370), (.540, 1.320), (.575, 1.275)], .6)): tr, w2 = _project(inner.curve(q, step=.012), side); bl.append(dict(p=(h.P[HT[tr]] * w2[..., None]).sum(1) + [0, 0, .002], w=w * 1.1, ink=bridle, deep=.03, taper=(1, 1)))
        body.lines += bl
    if cloth:
        tr = [];
        for u in np.linspace(0, 1, 14):
            row = []
            for v in np.linspace(0, 1, 18): zz = -.20 + .30 * v; a = u * 1.0; row.append((zz, 1.13 - .30 * u))
            tr.append(row)
        G = np.array(tr); tq, wq = _project(G.reshape(-1, 2), side)
        if len(tq) == G.shape[0] * G.shape[1]: Pq = (h.P[HT[tq]] * wq[..., None]).sum(1) + [0, 0, .006]; i = np.arange(len(tq)).reshape(G.shape[:2]); f = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); U = G.reshape(-1, 2); out.append(Thing(Pq, tris(f), cloth, 'cloth', shade=.85, uv=np.c_[(U[:, 0] + .2) / .3, (1.13 - U[:, 1]) / .3], paint=lambda uv, c, b: np.where(((uv[:, 1:] > .86) | (uv[:, :1] < .07) | (uv[:, :1] > .93)), hexa('#cf9a3f'), c), bias=.003))
    h.things = out; return out, h


def q_tail(h):
    return h.q['tail']


def _lock(path, width, colour, strands, bias=.003):
    """Hair as a flat ribbon towards us, with strand lines."""
    path = np.asarray(path, float); g = np.gradient(path, axis=0); g[:, 2] = 0; g = unit(g); m = np.c_[-g[:, 1], g[:, 0], 0 * g[:, 0]]; w = np.broadcast_to(width, len(path))[:, None] if np.ndim(width) else (width * np.interp(np.linspace(0, 1, len(path)), [0, .4, 1], [.7, 1, .05]))[:, None]; P = np.vstack([path - m * w, path + m * w]); n = len(path); i = np.arange(n - 1); f = np.stack([i, i + 1, i + 1 + n, i + n], 1); L = [dict(p=path + m * w * u + [0, 0, .002], w=.30, ink='#8a6a44', deep=.03, taper=(.3, .2)) for u in np.linspace(-.7, .7, strands + 2)[1:-1]]; return Thing(P, tris(f), colour, 'lock', shade=1, lines=L, bias=bias, w=.7)


def locks(out, root, upv, dark, k, rng, right):
    for i in range(2, len(root) - 1, 3): L = .13 * k / S0 * rng.uniform(.8, 1.15); a = np.radians(-100 + rng.uniform(-14, 14)); s = -1 if right else 1; p = [root[i] + upv[i] * .010]; [p.append(p[-1] + np.array([np.cos(a + .3 * np.sin(u * 5 + i)) * -s * -1, np.sin(a + .3 * np.sin(u * 5 + i)), 0]) * L / 9) for u in np.linspace(0, 1, 9)]; out.append(_lock(np.array(p) + [0, 0, .075], .014 * k / S0 * .8, dark, 1, bias=.02))


def reins(h, hand, colour='#a63a26', sag=.03):
    """From the bit to a hand."""
    b = h.on(4, [h.near * .045, 1.165, .705])[0]; e = np.asarray(hand, float); u = np.linspace(0, 1, 16)[:, None]; p = b * (1 - u) + e * u; p[:, 1] -= sag * 4 * (u * (1 - u))[:, 0]; p[:, 2] = np.maximum(p[:, 2], max(b[2], 0) + .01); return p
