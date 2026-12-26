"""How the flesh of Lykos lies when shoulder, elbow and knee bend: worked out once on this desk, played back in the game.

A joint and what is round it is filled with small cubes. The cubes round the bones go with the bones, the others would like
to keep shape and volume, and two limbs that meet press each other flat instead of going through each other. So the folds of
the armpit, the round cap of the shoulder, the calf against the thigh come out by themselves. build_hero_body.py takes from
it which joint each point follows (fit) and what is left over as shapes (hero-body.bin, `flesh`).

  block(P, N, on, bones, h) -> Block     .bend(pose) -> the skin in that pose
Solver: projective dynamics (Bouaziz et al. 2014), corners of cubes, one factorised matrix for all poses of a joint."""
import numpy as np, scipy.sparse as sp
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree

def turn(axis, a):
    x, y, z = np.asarray(axis, float) / np.linalg.norm(axis); c, s = np.cos(a), np.sin(a); K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + s * K + (1 - c) * K @ K
def between(a, b):
    """the shortest turn from a to b, unit vectors"""
    v = np.cross(a, b); s = np.linalg.norm(v); return np.eye(3) if s < 1e-9 else turn(v / s, np.arctan2(s, a @ b))

class Block:
    """P, N: the skin near the joint. held: list of (name, function of places -> share 0..1): cubes that go with a bone.
    touch: None or (which, at): places before and behind a plane that may not cross it."""
    def __init__(s, P, N, held, h=.009, stiff=1., full=5., skin=None):
        tree = cKDTree(P); lo = P.min(0) - h * 1.01; dim = np.ceil((P.max(0) + h * 1.01 - lo) / h).astype(int); g = np.stack(np.meshgrid(*[np.arange(d) for d in dim], indexing='ij'), -1).reshape(-1, 3); c = lo + (g + .5) * h
        d, i = tree.query(c, k=4); inside = (((c[:, None] - P[i]) * N[i]).sum(2) / (d + .001)).sum(1) < 0; inside &= d[:, 0] < .16
        cell = np.floor((P - lo) / h).astype(int); key = lambda a: (a[:, 0] * dim[1] + a[:, 1]) * dim[2] + a[:, 2]; use = inside; use[np.unique(key(cell))] = True; cells = g[use]
        corner = np.array([[x, y, z] for x in (0, 1) for y in (0, 1) for z in (0, 1)]); ck = (cells[:, None] + corner).reshape(-1, 3); K = (ck[:, 0] * (dim[1] + 1) + ck[:, 1]) * (dim[2] + 1) + ck[:, 2]; u, first, inv = np.unique(K, return_index=True, return_inverse=True)
        s.X = lo + ck[first] * h; s.C = inv.reshape(-1, 8); s.n = len(s.X); s.h = h
        # each point of the skin in its cube
        at = np.full(dim.prod(), -1); at[key(cells)] = np.arange(len(cells)); q = at[key(cell)]; f = (P - lo) / h - cell; w = np.prod(np.where(corner[None], f[:, None], 1 - f[:, None]), 2); s.embed = sp.csr_matrix((w.ravel(), (np.repeat(np.arange(len(P)), 8), s.C[q].ravel())), (len(P), s.n))
        m = len(s.C); r = np.arange(8 * m); s.mean = sp.csr_matrix((np.full(8 * m, 1 / 8), (np.repeat(np.arange(m), 8), s.C.ravel())), (m, s.n)); pick = sp.csr_matrix((np.ones(8 * m), (r, s.C.ravel())), (8 * m, s.n)); s.D = (pick - sp.kron(sp.identity(m), np.ones((8, 1))) @ s.mean).tocsr()
        s.R0 = (corner - .5) * h; s.stiff, s.full = stiff, full; s.held = [(n, np.clip(f_(s.X), 0, 1)) for n, f_ in held]; hold = sum(w for _, w in s.held); k = np.maximum(1, hold); s.held = [(n, w / k) for n, w in s.held]
        s.hold = 60 * np.minimum(1, hold); s.touch_w = 6.; A = (stiff + full) * (s.D.T @ s.D) + sp.diags(s.hold); s.A = A; s.lu = {}
    def solver(s, near):
        k = near.tobytes()
        if k not in s.lu: s.lu[k] = splu((s.A + sp.diags(near * s.touch_w + 1e-6)).tocsc(), permc_spec='MMD_AT_PLUS_A', options=dict(SymmetricMode=True))
        return s.lu[k]
    def bend(s, place, start, near=None, wall=None, turns=120, steps=5):
        """place(name, X, t): where a held cube is when t of the pose is done; start(X, t): a first guess; wall(x, t): the nearest place allowed"""
        near = np.zeros(s.n) if near is None else near; lu = s.solver(near); x = s.X.copy(); W = s.held
        for k in range(steps):
            t = (k + 1) / steps; goal = sum(w[:, None] * place(n, s.X, t) for n, w in W); x = x + start(s.X, t) - start(s.X, k / steps)
            for _ in range(turns if k == steps - 1 else turns // 4):
                d = (s.D @ x).reshape(-1, 8, 3); F = np.einsum('cij,ik->cjk', d, s.R0) / (2 * s.h ** 2); U, S, Vt = np.linalg.svd(F); neg = np.linalg.det(U) * np.linalg.det(Vt) < 0; U[neg, :, 2] *= -1; S = S.copy(); S[neg, 2] *= -1
                R = U @ Vt; V_ = np.clip(S, .35, 2.2); V_ = V_ / np.cbrt(np.prod(V_, 1))[:, None]; V_ = np.clip(V_, .4, 2.2); G = (U * V_[:, None]) @ Vt; T = s.stiff * R + s.full * G; want = np.einsum('cjk,ik->cij', T, s.R0).reshape(-1, 3)
                b = s.D.T @ want + 60 * goal + 1e-6 * x
                if near.any(): b += (near * s.touch_w)[:, None] * wall(x, t)
                x = lu.solve(b)
        return s.embed @ x

# ------------------------------------------------------------ his joints
cap = lambda a, b, r, soft=.004: (lambda X: np.clip((r + soft - away(X, a, b)) / soft, 0, 1))
def away(X, a, b):
    t = np.clip((X - a) @ (b - a) / max((b - a) @ (b - a), 1e-12), 0, 1); return np.linalg.norm(X - a - t[:, None] * (b - a), axis=1)
UP = np.array([0, 1., 0])
# which way the arm points (his left one, +x out, seen from the collarbone): the first is how he lies in the file
ARM_WAYS = dict(hang=(.20, -.975, -.08), back=(.10, -.85, -.52), fore=(.20, -.72, .66), front=(.10, .05, 1.), across=(-.42, -.30, .84), side=(1., .0, .10), high=(.50, .60, .62), up=(.15, .98, .12), behind=(.60, -.22, -.76), brow=(.05, .55, .83))
def shoulder(P, N, REST, S, armed):
    """armed: 1 on the arm. Gives a function of the way of the arm (left hand's, mirrored for the right one)"""
    sg = 1 if S == 'L_' else -1; M = np.array([sg, 1, 1.]); J, E = REST[S + 'UpperArm'] * 1., REST[S + 'Forearm'] * 1.; a = (E - J) / np.linalg.norm(E - J); L = np.linalg.norm(E - J)
    x = P[:, 0] * sg; t = (P - J) @ a / L; on = (x > .055) & (t < .80) & (P[:, 1] > 1.13) & (x < .40); idx = np.where(on)[0]
    ribs = lambda X: np.clip((1 - np.sqrt((X[:, 0] / (.128 * np.sqrt(np.clip(1 - (np.maximum(X[:, 1] - 1.22, 0) / .27) ** 2, .02, 1)))) ** 2 + ((X[:, 2] + .012) / (.086 * np.sqrt(np.clip(1 - (np.maximum(X[:, 1] - 1.22, 0) / .27) ** 2, .02, 1)))) ** 2)) / .08 + .5, 0, 1)
    edge = lambda X: np.maximum(np.maximum(1 - np.clip((X[:, 0] * sg - .058) / .014, 0, 1), 1 - np.clip((X[:, 1] - 1.133) / .014, 0, 1)), np.clip((X[:, 1] - 1.500) / .01, 0, 1))
    collar = cap(REST[S + 'Clavicle'] + [0, .012, .006], J + [-.022 * sg, .020, .002], .011)
    bone = lambda X: np.maximum(np.maximum(cap(J + a * .02, E, .013)(X), cap(J, J, .023)(X)), np.clip(((X - J) @ a / L - .70) / .05, 0, 1) * (away(X, J, E) < .09))
    tip = cap(J + [.004 * sg, .030, -.004], J + [-.012 * sg, .032, -.018], .009)
    B = Block(P[idx], N[idx], [('trunk', lambda X: np.maximum(np.maximum(ribs(X), edge(X)), collar(X)) * (1 - bone(X))), ('arm', bone), ('blade', lambda X: tip(X) * (1 - bone(X)))])
    onarm = np.interp((B.X - J) @ a / L, [.10, .30], [0, 1]) * (away(B.X, J, E) < .085)
    def pose(way):
        d = np.asarray(way, float) * M; d /= np.linalg.norm(d); v = np.cross(a, d); ang = np.arctan2(np.linalg.norm(v), a @ d); v = v / max(np.linalg.norm(v), 1e-9); lift = np.arccos(np.clip(-d[1], -1, 1)); rest_lift = np.arccos(np.clip(-a[1], -1, 1)); blade = np.clip((lift - rest_lift), -.5, 2.2) * .36
        R = lambda t: turn(v, ang * t); Q = lambda t: turn([0, 0, 1.], sg * blade * t)
        def place(n, X, t): return X if n == 'trunk' else J + (X - J) @ (R(t) if n == 'arm' else Q(t)).T
        half = np.clip(((B.X - J) @ a / L + .10) / .42, 0, 1); half = half ** 2 * (3 - 2 * half); half = np.where(away(B.X, J, E) < .085, half, half * .2)
        def start(X, t):
            q = np.stack([J + (X - J) @ turn(v, ang * t * k).T for k in (0, .25, .5, .75, 1)], 1); k = half * 4; i = np.minimum(k.astype(int), 3); f = (k - i)[:, None]; r = np.arange(len(X)); return q[r, i] * (1 - f) + q[r, i + 1] * f
        near = wall = None
        if lift < 1.15:   # the arm lies on the ribs: a plane between them
            trunkside = (1 - onarm) * (B.X[:, 0] * sg < .235) * (B.X[:, 1] < 1.375) * (B.hold < 30); armside = onarm * (B.hold < 30); near = ((trunkside > .5) | (armside > .5)).astype(float)
            def wall(x, t):
                n = np.array([sg * .993, .12, 0]); c = J - n * .040; k = (x - c) @ n; return x - np.where(armside > .5, np.minimum(k, 0), np.where(trunkside > .5, np.maximum(k, 0), 0))[:, None] * n
        return place, start, near, wall, R(1.)
    return idx, B, pose, J, a, L

def hinged(P, N, on, J, A, E, axis, wide, back, bones, plate, ends):
    """an elbow or a knee: A before, J the joint, E after it; axis: turning about it by a positive angle bends it; wide: half the
    width of the bone's end; back: the side on which the two limbs meet; bones: how thick; plate: a bone that goes a share of
    the way (kneecap), or None: (place, radius, share); ends: how far from J all goes with the bone"""
    idx = np.where(on)[0]; up, dn = (A - J) / np.linalg.norm(A - J), (E - J) / np.linalg.norm(E - J); axis = axis / np.linalg.norm(axis); far = lambda X, d: np.clip(((X - J) @ d - ends) / .012, 0, 1)
    first = lambda X: np.maximum(np.maximum(cap(A, J + up * .004, bones[0])(X), cap(J - axis * wide, J + axis * wide, bones[1])(X)), far(X, up)); second = lambda X: np.maximum(np.maximum(cap(J + dn * bones[3], E, bones[2])(X), 0), far(X, dn)); held = [('first', first), ('second', lambda X: second(X) * (1 - first(X)))]
    if plate: held.append(('plate', lambda X: cap(plate[0] - axis * plate[3], plate[0] + axis * plate[3], plate[1])(X) * (1 - first(X)) * (1 - second(X))))
    B = Block(P[idx], N[idx], held, h=.0072)
    def pose(angle):
        share = dict(first=0, second=1, plate=plate[2] if plate else 0); s = (B.X - J) @ (dn - up) / 2; half = np.clip(s / .11 + .5, 0, 1); half = half ** 2 * (3 - 2 * half)
        place = lambda n, X, t: J + (X - J) @ turn(axis, angle * t * share[n]).T
        def start(X, t):
            q = np.stack([J + (X - J) @ turn(axis, angle * t * k).T for k in (0, .25, .5, .75, 1)], 1); k = half * 4; i = np.minimum(k.astype(int), 3); f = (k - i)[:, None]; r = np.arange(len(X)); return q[r, i] * (1 - f) + q[r, i + 1] * f
        soft = (B.hold < 30) & ((B.X - J) @ back > -.005); near = (soft & (np.abs(s) > .004)).astype(float); low = s > 0
        def wall(x, t):
            b = up + turn(axis, angle * t) @ dn; n = np.cross(axis, b); n = n / max(np.linalg.norm(n), 1e-6); n = n if n @ (turn(axis, angle * t) @ dn) > 0 else -n; k = (x - J) @ n; return x - np.where(low, np.minimum(k, 0), np.maximum(k, 0))[:, None] * n
        return place, start, near, wall
    return idx, B, pose
KNEE, ELBOW = (.9, 1.65, 2.4), (.8, 1.5, 2.1)   # how far each is bent, beyond how he lies in the file
def knee(P, N, REST, S, legs):
    J, A, E = REST[S + 'Calf'], REST[S + 'Thigh'], REST[S + 'Foot']; on = legs & (P[:, 1] > J[1] - .20) & (P[:, 1] < J[1] + .19) & (P[:, 0] * J[0] > 0)
    front = P[on & (np.abs(P[:, 1] - J[1]) < .02)][:, 2].max(); return hinged(P, N, on, J, A, E, np.array([1., 0, 0]), .033, np.array([0, 0, -1.]), (.016, .023, .015, .030), (np.array([J[0], J[1] + .012, front - .016]), .018, .60, .010), .150)
def elbow(P, N, REST, S, arms):
    J, A, E = REST[S + 'Forearm'], REST[S + 'UpperArm'], REST[S + 'Hand']; u, d = (J - A) / np.linalg.norm(J - A), (E - J) / np.linalg.norm(E - J); ax = np.cross(u, d); ax /= np.linalg.norm(ax); back = np.cross(ax, (u + d) / np.linalg.norm(u + d))
    on = arms & (np.abs((P - J) @ ((d + u) / np.linalg.norm(u + d))) < .150); tip = J - back * .021 + u * .006
    return hinged(P, N, on, J, A, E, ax, .018, back, (.009, .012, .009, .018), (tip, .009, 1., 0.), .110)

# ------------------------------------------------------------ what the game gets of it
def shares(P, ways, target, prior, smooth_, trust=.006):
    """which part of a point goes with which bone (three at most here), so that the bones alone come as near to `target` as they
    can. ways: for each pose a list of functions X -> X; prior: (n, 3)"""
    A = np.stack([np.stack([f(P) for f in w], 2) for w in ways], 0); A0 = A[..., :1]; A_ = A - A0; b = np.stack(target, 0) - A0[..., 0]   # pose, point, xyz, bone
    G = np.einsum('pixa,pixb->iab', A_, A_); g = np.einsum('pixa,pix->ia', A_, b); k = trust ** 2 * len(ways); w = prior.copy()
    for turn_ in range(60):   # projected steps onto shares that are positive and together one
        far = np.trace(G, axis1=1, axis2=2)[:, None] + k; w = w - (np.einsum('iab,ib->ia', G, w) - g + k * (w - prior)) / far; w = simplex(w)
        if turn_ % 6 == 5 and turn_ < 50: w = simplex(smooth_(w))
    return simplex(smooth_(w))
def simplex(w):
    s = -np.sort(-w, 1); c = np.cumsum(s, 1) - 1; k = np.arange(1, w.shape[1] + 1); r = (s - c / k > 0).sum(1); t = c[np.arange(len(w)), r - 1] / r; return np.maximum(w - t[:, None], 0)
def rounds(d, sigma=.62):
    """how much each example has to say for the direction d: for hero-hands.js. (matrix, the raw nearness of all to all)"""
    d = d / np.linalg.norm(d, axis=1, keepdims=True); f = np.exp(-(np.arccos(np.clip(d @ d.T, -1, 1)) / sigma) ** 2); return np.linalg.inv(f / f.sum(1, keepdims=True))
