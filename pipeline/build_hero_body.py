#!/usr/bin/env python3.11
"""The body of Lykos below the neck: arms, hands, legs, feet and, under the cloth, a trunk.
python3.11 pipeline/build_hero_body.py   ->   generated/people/hero-body.bin   (then bake_hero_body.py for its pictures)

Source: MakeHuman's base mesh, muscle shapes and joint shares (CC0, external_assets/mpfb2), exactly the faces of it that
pipeline/build_hero_head.py leaves out, so the two skins share their rim point for point. It is laid on the 80 joints of
the people kit's man (Rocketbox, MIT), whose trunk and insteps it keeps: tunics and sandals are cut for those.
Arms, calves, hands and feet are his own: an oarsman of about twenty, in the measures of the owner's turnaround.

Stages, each a function: posed() lays it on the joints, measured() gives the limbs their girths, seated() lays trunk and
insteps on the kit's man, sculpt() models by strokes, slots() says how the skin moves over each muscle that works, jointed()
gives every point its joints, helpers among them (HELP; hero-hands.js moves them), layout() flattens it (Blender, kept in
hero-body-uv.npy: delete that when faces or CHARTS change), reduced() makes the lighter meshes."""
import json, os, sys, subprocess, tempfile
import numpy as np, scipy.sparse as sp, scipy.sparse.csgraph as cg
from scipy.spatial import cKDTree
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_cast as B, build_hands as H, clay as C, hero_head_fit as F, hero_flesh as M
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); OUT = ROOT + '/generated/people/hero-body.bin'
smooth, unit, frame = B.smooth, H.unit, H.frame; UP = np.array([0, 1., 0])
NAMES, REST, PARTS = B.read_glb(B.WEB + 'man_a.glb'); OLD = PARTS['body']; REST = {k: v.astype(float) for k, v in REST.items()}
WEIGHTS = H.WEIGHTS; NV = B.NV
head = {tuple(c[0] for c in f) for f in F.FACES}
FACES = [f for f in B.GROUPS['body'] if tuple(c[0] for c in f) not in head]
IDS = np.array(sorted({c[0] for f in FACES for c in f})); LOC = {v: i for i, v in enumerate(IDS)}; N0 = len(IDS)
Q0 = np.array([[LOC[c[0]] for c in f] for f in FACES]); TX0 = np.array([[B.UV[c[1]] for c in f] for f in FACES])

# ------------------------------------------------------------ the man out of the shapes, still in MakeHuman's own pose
def raw():
    P = B.BASE + B.macro(dict(sex='male', age=25, weight=.46, muscle=.82))
    for k, s in {'hands/{}-hand-fingers-diameter-incr': .35, 'hands/{}-hand-scale-incr': .10, 'arms/{}-lowerarm-muscle-incr': .55, 'arms/{}-upperarm-muscle-incr': .30, 'arms/{}-upperarm-shoulder-muscle-incr': .35, 'legs/{}-lowerleg-muscle-incr': .55, 'legs/{}-upperleg-muscle-incr': .35}.items():
        for q in 'lr': P = P + s * B.target(k.format(q))
    return P * .1
RAW = raw(); J = lambda k: RAW[B.joint[k]].mean(0)
def share(bones, side=''):
    s = np.zeros(NV)
    for b in bones:
        for v, w in WEIGHTS.get(b + side, []): s[v] += w
    return s

# ------------------------------------------------------------ on his joints
GIRTH = dict(upper0=1.16, upper1=1.18, fore0=1.18, fore1=1.03, thigh=1., calf=1.02)  # of the shape's own thickness
TOES = [f'toe{a}-{b}' for a in range(1, 6) for b in (1, 2, 3)]
def posed():
    """every joint's own way from MakeHuman's place to his, mixed by MakeHuman's shares"""
    out, total, tip = np.zeros((NV, 3)), np.zeros(NV), {}
    def give(name, side, way):
        s = share([name], side); m = s > 0; out[m] += s[m, None] * way(RAW[m]); total[m] += s[m]
    def bone(a, b, ref, a0, b0, ref0, g):
        k = np.linalg.norm(b0 - a0) / np.linalg.norm(b - a); G, G0 = frame(a, b, ref), frame(a0, b0, ref0)
        if not callable(g): return lambda v: a0 + ((v - a) @ G * [g, k, g]) @ G0.T
        def way(v): u = (v - a) @ G; t = np.clip(u[:, 1] / np.linalg.norm(b - a), -.2, 1.2); return a0 + (u * np.c_[g(t), 0 * t + k, g(t)]) @ G0.T
        return way
    # trunk: heights by joints, widths by the whole
    ys = [J('pelvis')[1], J('spine-3')[1], J('spine-2')[1], J('spine-1')[1], J('neck')[1]]; y0 = [REST['Pelvis'][1], REST['Spine1'][1] - .02, REST['Spine2'][1] - .05, REST['Spine2'][1] + .09, REST['Neck'][1]]; ys, y0 = np.sort(ys), np.sort(y0)
    line = np.poly1d(np.polyfit(ys, y0, 1)); wide = line.c[0]; mid = J('spine-2')[2]
    trunk = lambda v: np.c_[v[:, 0] * wide, line(v[:, 1]), (v[:, 2] - mid) * wide - .012]
    for b in ['spine01', 'spine02', 'spine03', 'spine04', 'spine05', 'neck01', 'neck02', 'neck03', 'root', 'head']: give(b, '', trunk)
    for q, S, sg in (('l', 'L_', 1), ('r', 'R_', -1)):
        D = '.' + q.upper(); r = lambda n: REST[S + n]
        for b in ['breast', 'pelvis', 'clavicle']: give(b, D, trunk)
        s, e, w = (J(f'{q}-{k}') for k in ('shoulder', 'elbow', 'hand')); s0, e0, w0 = r('UpperArm'), r('Forearm'), r('Hand')
        # ---- hand, as build_hands.py lays it: every grip in the game was found for that one
        kn = [J(f'{q}-finger-{k}-1') for k in range(2, 6)]; own = [r(f'Finger{k}') for k in range(1, 5)]; N, N0_ = unit(np.cross(kn[0] - w, kn[3] - w)), unit(np.cross(own[0] - w0, own[3] - w0)); mk, mk0 = np.mean(kn, 0), np.mean(own, 0); A, A0 = frame(w, mk, N), frame(w0, mk0, N0_)
        long = np.linalg.norm(mk0 - w0) / np.linalg.norm(mk - w); broad = np.linalg.norm(own[0] - own[3]) / np.linalg.norm(kn[0] - kn[3]); thick = (long + broad) / 2
        palm = lambda v: w0 + ((v - w) @ A * [broad, long, thick]) @ A0.T; give('wrist', D, palm)
        for k in range(4):
            a, b = w + (kn[k] - w) * .15, kn[k]; miss = own[k] - palm(b); give(f'metacarpal{k + 1}', D, lambda v, a=a, b=b, miss=miss: palm(v) + np.clip((v - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1.25)[:, None] ** 1.5 * miss)
        owner = np.array(NAMES)[OLD['j']]
        for f in range(1, 6):
            p = [J(f'{q}-finger-{f}-{i}') for i in (1, 2, 3)]; o = [r(f'Finger{f - 1}'), r(f'Finger{f - 1}1'), r(f'Finger{f - 1}2')]; ref, ref0 = (N, N0_) if f > 1 else (unit(kn[0] - p[0]), unit(own[0] - o[0]))
            def end(points, a, before): d = unit(unit(points.mean(0) - a) + unit(a - before)); return a + d * ((points - a) @ d).max()
            p.append(end(RAW[share([f'finger{f}-3'], D) > .6], p[2], p[1])); o.append(end(OLD['p'][((owner == f'{S}Finger{f - 1}2') * OLD['w']).sum(1) > .6], o[2], o[1]))
            for i in range(3): give(f'finger{f}-{i + 1}', D, bone(p[i], p[i + 1], ref, palm(p[i]) if f == 1 and i == 0 else o[i], o[i + 1], ref0, thick * (.97 if f > 1 else 1)))
            tip[S + str(f - 1)] = o[3]
        # ---- arm: the hinge of the elbow above, the hand below
        hinge, hinge0 = unit(np.cross(e - s, w - e)), unit(np.cross(e0 - s0, w0 - e0)); g = lambda t: thick * (GIRTH['fore0'] + (GIRTH['fore1'] - GIRTH['fore0']) * smooth(.25, .95, t))
        fa, fb = bone(e, w, hinge, e0, w0, hinge0, g), bone(e, w, N, e0, w0, N0_, g); t = share(['lowerarm01'], D); t2 = share(['lowerarm02'], D)
        along = lambda v: np.clip((v - e) @ (w - e) / ((w - e) @ (w - e)), 0, 1)[:, None]; mix = lambda v: fa(v) * (1 - smooth(.25, .85, along(v))) + fb(v) * smooth(.25, .85, along(v))
        give('lowerarm01', D, mix); give('lowerarm02', D, mix); print(S, 'elbow and hand frames differ by', np.degrees(np.arccos(np.clip(unit(frame(e0, w0, hinge0)[:, 2]) @ (frame(e0, w0, N0_) @ frame(e, w, N).T @ frame(e, w, hinge)[:, 2]), -1, 1))).round(1), 'deg; thick', thick.round(3))
        ua = bone(s, e, hinge, s0, e0, hinge0, lambda t: thick * (GIRTH['upper0'] + (GIRTH['upper1'] - GIRTH['upper0']) * smooth(.3, .95, t))); give('upperarm01', D, ua); give('upperarm02', D, ua)
        give('shoulder01', D, lambda v: .5 * trunk(v) + .5 * ua(v))
        # ---- leg
        h, k_, a_ = (J(f'{q}-{k}') for k in ('upper-leg', 'knee', 'ankle')); h0, k0, a0 = r('Thigh'), r('Calf'), r('Foot'); fw = np.array([0, 0, 1.])
        toe = np.mean([J(f'{q}-toe-{k}-1') for k in (2, 3)], 0); toe0 = r('Toe0'); flat = np.array([1, 0, 1.])
        th = bone(h, k_, fw, h0, k0, fw, wide * GIRTH['thigh']); cf = bone(k_, a_, unit((toe - a_) * flat), k0, a0, unit((toe0 - a0) * flat) * .5 + fw * .5, wide * GIRTH['calf'])
        for b in ('upperleg01', 'upperleg02'): give(b, D, th)
        for b in ('lowerleg01', 'lowerleg02'): give(b, D, cf)
        y, z = unit((toe - a_) * flat), unit((toe0 - a0) * flat); f1, f0 = (np.stack([np.cross(u, UP), u, UP], 1) for u in (y, z)); sole = share(['foot'] + TOES, D) > .5; was = (((owner == S + 'Foot') | (owner == S + 'Toe0')) * OLD['w']).sum(1) > .5
        L, L0 = (RAW[sole] - a_) @ f1, (OLD['p'][was] - a0) @ f0; (x0, x1), (m0, m1) = ((L[:, i].min(), L[:, i].max()) for i in (0, 1)); (z0, z1), (n0, n1) = ((L0[:, i].min(), L0[:, i].max()) for i in (0, 1)); lo, lo0 = RAW[sole][:, 1].min(), OLD['p'][was][:, 1].min()
        kx, ky, kz = (z1 - z0) / (x1 - x0), (n1 - n0) / (m1 - m0), (a0[1] - lo0) / (a_[1] - lo); print(S, 'foot wide long high', np.round([kx, ky, kz], 3))
        def foot(v, x0=x0, z0=z0, m0=m0, n0=n0):
            u = (v - a_) @ f1; c = np.stack([(u[:, 0] - x0) * kx + z0, (u[:, 1] - m0) * ky + n0, (v[:, 1] - lo) * kz], 1); p = a0 + c[:, :1] * f0[:, 0] + c[:, 1:2] * f0[:, 1]; p[:, 1] = lo0 + c[:, 2]; return p
        for b in ['foot'] + TOES: give(b, D, foot)
        BALL[S] = float(((toe0 - a0) * flat) @ z); AXIS[S] = (a0, z)
    rest = total < 1e-6; out[rest] = trunk(RAW[rest]); total[rest] = 1; return (out / total[:, None])[IDS], tip
BALL, AXIS = {}, {}

# ------------------------------------------------------------ in the measures of the picture
def matrix(Q, n):
    e = np.vstack([Q[:, [k, (k + 1) % 4]] for k in range(4)]); m = sp.csr_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)); m.data[:] = 1; return m
A0_ = matrix(Q0, N0); M0 = sp.diags(1 / np.maximum(np.asarray(A0_.sum(1)).ravel(), 1)) @ A0_
def calm(D, n, M=M0):
    for _ in range(n): D = .5 * D + .5 * (M @ D)
    return D
E0 = np.stack(sp.triu(A0_).nonzero(), 1); STEPS = np.linspace(0, 1, 7)[None]
part = {b: share([b])[IDS] for b in WEIGHTS}; own = lambda *l: np.minimum(1, sum(part[b] for b in l))
# along each bone, from 0 to 1: millimetres broad and deep, read off the turnaround (his 1.70 m are 1.80 m here).
# Broad of an arm is from thumb to little finger, broad of a leg from side to side.
MEASURE = {
  'UpperArm': [(.34, 103, 112), (.44, 99, 114), (.55, 95, 112), (.70, 89, 103), (.85, 90, 94), (1.0, 92, 88)],
  'Forearm': [(.0, 94, 88), (.10, 101, 90), (.20, 104, 88), (.32, 100, 82), (.45, 90, 74), (.60, 77, 64), (.75, 67, 53), (.88, 62, 46), (.97, 62, 45)],
  'Thigh': [(.55, 138, 158), (.70, 128, 148), (.82, 118, 138), (.92, 112, 130), (1.0, 109, 126)],
  'Calf': [(.0, 109, 126), (.06, 108, 123), (.15, 108, 122), (.25, 113, 127), (.34, 115, 129), (.43, 110, 125), (.52, 100, 117), (.61, 90, 106), (.75, 77, 91), (.86, 72, 86)]}
def ways(S):
    """a, b, u, v of each long bone. Arm: u to the thumb (upper arm: out from the ribs), v to the back of the hand (upper arm: to the biceps). Leg: u outwards, v forwards"""
    r = lambda n: REST[S + n]; kn = unit(r('Finger1') - r('Finger4')); d = lambda v, y: unit(v - y * (v @ y)); out = {}; sg = np.sign(r('Hand')[0])
    for n, a, b in (('UpperArm', 'UpperArm', 'Forearm'), ('Forearm', 'Forearm', 'Hand'), ('Thigh', 'Thigh', 'Calf'), ('Calf', 'Calf', 'Foot')):
        y = unit(r(b) - r(a))
        if n == 'Forearm': u = d(kn, y); v = np.cross(y, u) * sg
        elif n == 'UpperArm': v = d(r('Hand') - r('Forearm'), y); u = np.cross(v, y) * -sg
        else: v = d(np.array([0, 0, 1.]), y); u = np.cross(v, y) * -sg
        out[n] = (r(a), r(b), u, v)
    return out
EO = np.vstack([OLD['t'][:, [k, (k + 1) % 3]] for k in range(3)]); OWN = np.array(NAMES)[OLD['j']]
def middle(S, n, t_, a, u, v, y, L):
    """where the old limb lies about its bone: cloth, strap and every way of moving know him so"""
    j = {'UpperArm': ['UpperArm', 'Forearm'], 'Forearm': ['Forearm', 'Hand', 'UpperArm'], 'Thigh': ['Thigh', 'Calf'], 'Calf': ['Calf', 'Foot', 'Thigh']}[n]; mine = (np.isin(OWN, [S + i for i in j]) * OLD['w']).sum(1); q = OLD['p'] - a
    dense = lambda c: (c[EO[:, 0], None] * (1 - STEPS) + c[EO[:, 1], None] * STEPS).ravel(); m = (dense(mine) > .5) & (np.abs(dense(q @ y / L) - min(t_, .92 if n == 'Forearm' else 2)) < .025); X_, Z_ = dense(q @ u)[m], dense(q @ v)[m]
    return (X_.min() + X_.max()) / 2, (Z_.min() + Z_.max()) / 2
def measured(P):
    P = P.copy(); told = []
    for S, D in (('L_', '.L'), ('R_', '.R')):
        w = ways(S); mask = {'UpperArm': own('upperarm01' + D, 'upperarm02' + D), 'Forearm': own('lowerarm01' + D, 'lowerarm02' + D, 'wrist' + D), 'Thigh': own('upperleg01' + D, 'upperleg02' + D), 'Calf': own('lowerleg01' + D, 'lowerleg02' + D)}
        near = {'UpperArm': own('upperarm01' + D, 'upperarm02' + D, 'lowerarm01' + D), 'Forearm': own('lowerarm01' + D, 'lowerarm02' + D, 'wrist' + D, 'upperarm02' + D), 'Thigh': own('upperleg01' + D, 'upperleg02' + D, 'lowerleg01' + D), 'Calf': own('lowerleg01' + D, 'lowerleg02' + D, 'upperleg02' + D, 'foot' + D)}
        move = np.zeros_like(P)
        for n, (a, b, u, v) in w.items():
            q = P - a; L = np.linalg.norm(b - a); y = (b - a) / L; t = q @ y / L; x, z = q @ u, q @ v; dense = lambda c: (c[E0[:, 0], None] * (1 - STEPS) + c[E0[:, 1], None] * STEPS).ravel(); dt, dx, dz, dn = dense(t), dense(x), dense(z), dense(near[n]); ts = np.array([m[0] for m in MEASURE[n]]); k = []
            for t_, broad, deep in MEASURE[n]:
                m = (dn > .5) & (np.abs(dt - t_) < .02); X_, Z_ = dx[m], dz[m]; k.append([broad / 1e3 / np.ptp(X_), deep / 1e3 / np.ptp(Z_), (X_.min() + X_.max()) / 2, (Z_.min() + Z_.max()) / 2, *middle(S, n, t_, a, u, v, y, L)])
            k = np.array(k); told.append((S + n, k[:, :2].round(2).tolist())); f = [np.interp(t, ts, k[:, i]) for i in range(6)]; on = smooth(ts[0] - .22, ts[0], t) if n in ('UpperArm', 'Thigh') else 1; on = on * mask[n]
            move += ((x - f[2]) * (f[0] - 1) * on + (f[4] - f[2]) * on)[:, None] * u + ((z - f[3]) * (f[1] - 1) * on + (f[5] - f[3]) * on)[:, None] * v
        P += calm(move, 2)
    for t in told[:4]: print(*t)
    # the line of the leg: knee over the ankle, the calf behind it
    hs, zs = np.array(LINE).T; dense = lambda c: (c[E0[:, 0], None] * (1 - STEPS) + c[E0[:, 1], None] * STEPS).ravel()
    for sg in (1, -1):
        on = own(*[b + ('.L' if sg > 0 else '.R') for b in ('upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02')]); dy, dz, do = dense(P[:, 1]), dense(P[:, 2]), dense(on); now = []
        for h in hs: m = (do > .5) & (np.abs(dy - h) < .012); now.append((dz[m].min() + dz[m].max()) / 2)
        P[:, 2] += on * np.interp(P[:, 1], hs[::-1], (zs / 1e3 - now)[::-1]) * (1 - smooth(.70, .85, P[:, 1]))
    return P
LINE = [(.72, 27), (.66, 26), (.60, 25), (.54, 21), (.50, 17), (.47, 11), (.44, 4), (.40, -5), (.36, -11), (.33, -15), (.29, -19), (.25, -21), (.21, -22), (.17, -22)]  # height, millimetres before the hip

# ------------------------------------------------------------ the trunk, the insteps and the rim
def seated(P):
    """under cloth and strap he keeps the old outline, for which they are cut; at the rim he meets his own head"""
    o, t = OLD['p'], OLD['t']; x, y = np.abs(P[:, 0]), P[:, 1]; arm = np.maximum(own('lowerarm01.L', 'lowerarm02.L', 'wrist.L', 'lowerarm01.R', 'lowerarm02.R', 'wrist.R'), (x > .5)); hold = np.zeros(N0)
    for S in ('L_', 'R_'):
        a, b, *_ = ways(S)['UpperArm']; t_ = (P - a) @ (b - a) / ((b - a) @ (b - a)); side = P[:, 0] * a[0] >= 0; hold[side] = 1 - smooth(.04, .38, t_[side])
    hold *= smooth(.60, .80, y) * (1 - arm)
    # what of the old chest was cut away for the head belongs to the outline as well
    hp, ht = PARTS['head']['p'], PARTS['head']['t']; low = ht[hp[ht].mean(1)[:, 1] < 1.50]; ref, rt = np.vstack([o, hp]), np.vstack([t, low + len(o)]); by = rt[(ref[rt].mean(1)[:, 1] > .55) & (np.abs(ref[rt].mean(1)[:, 0]) < .42)]; i = np.where(hold > 0)[0]
    for turn in range(5):
        g, _, _ = H.nearest(P[i], ref, by); D = np.zeros_like(P); D[i] = g - P[i]; P = P + calm(D * hold[:, None], 10 if turn < 3 else 4) * np.where(hold > 0, 1, 0)[:, None]
    g, _, _ = H.nearest(P[i], ref, by); print('trunk off the old outline mm, mean', (np.linalg.norm(g - P[i], axis=1)[hold[i] > .95].mean() * 1e3).round(1))
    for S in ('L_', 'R_'):
        a0, z = AXIS[S]; h = P[:, 1]; along = (P - a0) @ z; side = (P[:, 0] * a0[0] > 0) & (h < .16); hold = np.where(side, .88 * (1 - smooth(BALL[S] - .035, BALL[S] + .004, along)) * (1 - smooth(.085, .135, h)), 0); m = o[t].mean(1); by = t[(m[:, 1] < .22) & (m[:, 0] * a0[0] > 0)]; i = np.where(hold > 0)[0]
        for turn in range(4): g, _, _ = H.nearest(P[i], o, by); D = np.zeros_like(P); D[i] = g - P[i]; P = P + calm(D * hold[:, None], 10) * side[:, None]
    return P
def rims():
    e = np.sort(np.vstack([Q0[:, [k, (k + 1) % 4]] for k in range(4)]), 1); u, c = np.unique(e, axis=0, return_counts=True); return u[c == 1]
RIM0 = rims()

# ------------------------------------------------------------ the rim of his head, point for point
import struct
def headfile():
    b = open(ROOT + '/generated/people/hero-head.bin', 'rb').read(); n = struct.unpack('<I', b[:4])[0]; m = json.loads(b[4:4 + n]); a = {k: np.frombuffer(b, '<' + t, l, 4 + n + o) for k, (o, l, t) in m['arrays'].items()}
    P = a['position'].reshape(-1, 3) / 32767 * m['scale']['position'] + np.array(m['origin']); N = a['normal'].reshape(-1, 3) / 32767.; return m, a, P, N / np.linalg.norm(N, axis=1, keepdims=True)
HM, HA, HP, HN = headfile()
def toward(P, at, D, reach, e):
    """D at the points `at`, fading over `reach` metres along the skin"""
    G = sp.csr_matrix((np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1), (e[:, 0], e[:, 1])), (len(P), len(P))); far = cg.dijkstra(G + G.T, indices=at, min_only=True); f = np.where((far > 0) & (far < reach))[0]
    d, i = cKDTree(P[at]).query(P[f], k=6); w = 1 / (d + .004) ** 2; w /= w.sum(1, keepdims=True); W = np.zeros_like(P); W[f] = (D[i] * w[..., None]).sum(1) * (1 - smooth(0, reach, far[f]))[:, None]; W[at] = D; return P + W
def ring(edges):
    nb = {}
    for a, b in edges: nb.setdefault(a, []).append(b); nb.setdefault(b, []).append(a)
    r = [edges[0][0]]; last = None
    while True:
        q = [v for v in nb[r[-1]] if v != last]; last = r[-1]
        if q[0] == r[0] or len(r) > len(nb): return np.array(r)
        r.append(q[0])
def headrim():
    """the edge of his head's fine mesh, in order; the first points of it are those of the plain one"""
    t = next(t for t in HM['tiers'] if t['name'] == 'near')['parts'][0]; f = HA['index'][t['start']:t['start'] + t['count']].astype(int); _, first, w = np.unique(np.round(HP * 2e5).astype(int), axis=0, return_index=True, return_inverse=True); f = first[w.ravel()][f].reshape(-1, 3)
    e = np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); u, c = np.unique(e, axis=0, return_counts=True); u = u[c == 1]; lab = cg.connected_components(sp.csr_matrix((np.ones(len(u)), (u[:, 0], u[:, 1])), (len(HP), len(HP))), directed=False)[1]; mine = lab[first[w.ravel()][HM['loops']['rim'][0]]]; return ring(u[lab[u[:, 0]] == mine])
RIM = headrim()
def matched(P, edges):
    """which of his head's rim points is which of mine: the same loop, begun and turned as it lies best"""
    r = ring(edges); assert len(r) == len(RIM), (len(r), len(RIM)); best = min(((np.linalg.norm(P[np.roll(r[::w], k)] - HP[RIM], axis=1).mean(), w, k) for w in (1, -1) for k in range(len(r)))); print('rim lies off mm, mean', round(best[0] * 1e3, 1)); return np.roll(r[::best[1]], best[2])

# ------------------------------------------------------------ finer, and modelled by strokes
S1, Q1 = F.subdivide(Q0, N0); N1 = S1.shape[0]; T1 = np.vstack([Q1[:, [0, 1, 2]], Q1[:, [0, 2, 3]]]); E1 = np.unique(np.sort(np.vstack([Q1[:, [k, (k + 1) % 4]] for k in range(4)]), 1), axis=0)
A1_ = matrix(Q1, N1); M1 = sp.diags(1 / np.maximum(np.asarray(A1_.sum(1)).ravel(), 1)) @ A1_
def rim_of(Q):
    e = np.sort(np.vstack([Q[:, [k, (k + 1) % 4]] for k in range(4)]), 1); u, c = np.unique(e, axis=0, return_counts=True); return u[c == 1]
part1 = {b: S1 @ part[b] for b in part if part[b].any()}; own1 = lambda *l: np.clip(sum(part1[b] for b in l if b in part1), 0, 1)
def limb(S, n):
    a, b, u, v = ways(S)[n]; return a, b, u, v
class Strokes:
    """a point of a limb: how far along the bone, and which way round it in degrees: 0 forwards (arm: back of the hand, biceps), 90 outwards (arm: thumb)"""
    def __init__(s, P): s.P = P; s.N = C.normals(P, T1); s.D = np.zeros(len(P)); s.told = {}
    def at(s, S, n, t, deg, on):
        a, b, u, v = limb(S, n); L = np.linalg.norm(b - a); y = (b - a) / L; c = a + (b - a) * t; d = v * np.cos(np.radians(deg)) + u * np.sin(np.radians(deg)); q = s.P - c; h = q @ y; m = on & (np.abs(h) < .022); r = q[m] @ d; off = np.linalg.norm(q[m] - r[:, None] * d - h[m, None] * y, axis=1); k = np.exp(-(off / .012) ** 2) * (r > 0); return c + d * ((r * k).sum() / max(k.sum(), 1e-9))
    def line(s, pts, amp, wide, side):
        """amp and wide in millimetres; over the points of a polyline"""
        p = np.array(pts); d = np.full(len(s.P), 1e9)
        if len(p) == 1: d = np.linalg.norm(s.P - p[0], axis=1); amp_ = amp
        else:
            for a, b in zip(p[:-1], p[1:]): t = np.clip((s.P - a) @ (b - a) / ((b - a) @ (b - a) + 1e-12), 0, 1); d = np.minimum(d, np.linalg.norm(a + t[:, None] * (b - a) - s.P, axis=1))
            e = np.minimum(np.linalg.norm(s.P - p[0], axis=1), np.linalg.norm(s.P - p[-1], axis=1)); amp_ = amp
        s.D += amp_ * 1e-3 * np.exp(-(d / (wide * 1e-3)) ** 2) * side
    def done(s, calmly=1): return s.P + s.N * calm(s.D, calmly, M1)[:, None]
# (bone, [(along, round)...], height mm, width mm)
ARM = [
  # the deltoid: a cap that ends in a point outside, a third of the way down, with a groove along both its edges
  ('UpperArm', [(.06, 82), (.16, 86), (.25, 88)], 4.5, 25), ('UpperArm', [(.12, 26), (.22, 46), (.32, 68), (.41, 84)], -5.4, 8.5), ('UpperArm', [(.12, 152), (.22, 132), (.32, 112), (.41, 94)], -5.0, 8.5),
  # the biceps, and the grooves that part it from the triceps, outside and inside
  ('UpperArm', [(.42, 4), (.55, 0), (.68, -4)], 6.0, 21), ('UpperArm', [(.44, 80), (.58, 84), (.74, 84), (.88, 78)], -5.6, 8.5), ('UpperArm', [(.30, -72), (.46, -82), (.64, -86), (.84, -78)], -4.6, 10),
  ('UpperArm', [(.86, 8), (.96, 10)], -2.6, 13), ('UpperArm', [(.60, 60), (.72, 58), (.82, 56)], 2.0, 9),
  # the triceps: outer head, long head, the furrow between them and the flat sinew they end in (a horseshoe)
  ('UpperArm', [(.24, 146), (.36, 138), (.50, 132)], 6.0, 15), ('UpperArm', [(.28, 208), (.42, 214), (.58, 214)], 5.0, 16), ('UpperArm', [(.28, 176), (.42, 174), (.52, 174)], -3.2, 7), ('UpperArm', [(.60, 172), (.74, 176), (.88, 180)], -5.4, 12), ('UpperArm', [(.62, 132), (.74, 140)], 2.2, 9), ('UpperArm', [(.64, 224), (.78, 214)], 2.6, 9),
  # the elbow: its point, and the two knobs beside it
  ('UpperArm', [(.985, 180)], 4.0, 9), ('UpperArm', [(.97, -88)], 3.2, 8), ('UpperArm', [(.955, 214), (1.0, 212)], -3.0, 6), ('UpperArm', [(.955, 146), (1.0, 148)], -3.0, 6),
  # the bundle over the outer elbow (brachioradialis, long stretcher of the wrist), and its two edges
  ('Forearm', [(-.14, 52), (.02, 54), (.16, 54), (.30, 48), (.42, 42)], 6.0, 12.5), ('Forearm', [(.03, 102), (.14, 98), (.28, 86), (.42, 74), (.54, 66)], -4.6, 7), ('Forearm', [(.04, 18), (.18, 22), (.32, 22), (.48, 22), (.60, 26)], -3.4, 6),
  ('Forearm', [(.08, -10), (.24, -6), (.40, 2), (.52, 8)], 4.0, 11),                # stretcher of the fingers
  ('Forearm', [(.02, -44), (.18, -52), (.42, -58), (.68, -58), (.86, -54)], -5.0, 6.5),  # the furrow along the elbow bone
  ('Forearm', [(.10, 206), (.24, 212), (.40, 206)], 5.2, 17), ('Forearm', [(.10, 158), (.26, 160), (.42, 162)], -2.4, 8),  # benders of the fingers
  ('Forearm', [(.955, -42)], 5.2, 7.5), ('Forearm', [(.90, -42)], -2.0, 8), ('Forearm', [(.985, 78)], 2.4, 8),              # ends of the two bones at the wrist
  ('Forearm', [(.72, 176), (.86, 177), (.99, 178)], 2.2, 3.8), ('Forearm', [(.78, 150), (.90, 150), (.99, 150)], 1.7, 3.8), ('Forearm', [(.80, 163), (.96, 164)], -1.6, 3.5)]
LEG = [
  # kneecap, the hollows round it, its sinew and where that ends
  ('Thigh', [(.985, -5), (.985, 5)], 6.0, 15), ('Thigh', [(.905, -14), (.905, 14)], -3.8, 9), ('Thigh', [(.93, -40), (.985, -46), (1.03, -40)], -5.0, 8), ('Thigh', [(.93, 40), (.985, 46), (1.03, 40)], -5.0, 8),
  ('Calf', [(.035, 0), (.075, 0)], 3.0, 6), ('Calf', [(.045, -30)], -3.4, 7), ('Calf', [(.045, 30)], -3.4, 7), ('Calf', [(.105, 0), (.135, -2)], 3.8, 8),
  ('Calf', [(.16, -28), (.34, -26), (.55, -22), (.76, -24)], -3.0, 9), ('Calf', [(.16, -8), (.34, -6), (.55, -4), (.76, -4)], 2.6, 5.5),  # inner face of the shin and its edge
  ('Calf', [(.18, 34), (.34, 32), (.52, 26)], 3.8, 11), ('Calf', [(.20, 62), (.36, 62), (.54, 60)], -2.8, 6.5), ('Calf', [(.18, 84), (.34, 86), (.50, 84)], 2.6, 10),  # muscles outside the shin
  # the calf: the inner head fuller and lower than the outer one, a furrow between them, a step under both, then the heel's sinew, free on both sides
  ('Calf', [(.15, 214), (.25, 216), (.36, 212)], 11.0, 17), ('Calf', [(.12, 146), (.21, 144), (.28, 146)], 9.6, 15), ('Calf', [(.07, 181), (.20, 180), (.33, 178), (.42, 177)], -9.0, 7),
  ('Calf', [(.49, 222), (.515, 208), (.50, 194), (.46, 181)], -7.2, 10), ('Calf', [(.44, 172), (.40, 158), (.375, 144)], -7.0, 9), ('Calf', [(.54, 150), (.60, 154)], 2.0, 10), ('Calf', [(.58, 214), (.64, 210)], 1.6, 10),
  ('Calf', [(.28, 102), (.46, 110), (.62, 118)], -2.8, 7), ('Calf', [(.28, 262), (.44, 260), (.58, 252), (.70, 242)], -2.2, 10),
  ('Calf', [(.64, 152), (.76, 148), (.88, 145), (.97, 143)], -7.6, 9), ('Calf', [(.64, 208), (.76, 212), (.88, 216), (.97, 220)], -7.6, 9), ('Calf', [(.56, 180), (.70, 180), (.84, 180), (.99, 180)], 5.4, 5.6),
  # over the knee: the inner drop, the outer muscle, the furrow between; the band outside
  ('Thigh', [(.74, -54), (.84, -48), (.91, -44)], 6.4, 15), ('Thigh', [(.62, 42), (.74, 40), (.85, 40)], 4.6, 16), ('Thigh', [(.66, -6), (.78, -2), (.87, 0)], -3.0, 9), ('Thigh', [(.78, 92), (.92, 92), (1.04, 88)], 2.6, 6.5), ('Thigh', [(.78, 116), (.94, 118)], -3.4, 8),
  # behind it: two sinews, the inner one double, that run past the joint to either side, and between them the hollow with its fold
  ('Thigh', [(.85, 211), (.92, 217), (.99, 222), (1.06, 230)], 7.2, 5.6), ('Thigh', [(.90, 230), (.97, 235), (1.03, 240)], 2.0, 5), ('Thigh', [(.85, 149), (.92, 143), (.99, 138), (1.05, 132)], 7.4, 5.4), ('Thigh', [(.88, 180), (.95, 180), (1.02, 180)], -7.4, 13), ('Thigh', [(.68, 180), (.78, 180)], -3.4, 7)]
# The foot, in its own axes: millimetres before the ankle joint along it, and to its outside; how high, how wide. Laid on from above, or from the side named.
FOOT = [
  # sinews: the strong one of the great toe, four that fan out to the others, and the hollows between them
  ('up', [(18, -4), (45, -12), (78, -19), (108, -24)], 2.7, 3.6), ('up', [(30, 5), (62, 3), (92, -1), (112, -2)], 1.7, 3.2), ('up', [(30, 8), (62, 12), (90, 15), (104, 16)], 1.6, 3.2), ('up', [(32, 11), (58, 21), (80, 28), (94, 31)], 1.5, 3.2), ('up', [(34, 14), (52, 27), (70, 38), (80, 43)], 1.3, 3.2),
  ('up', [(52, -4), (80, -10), (100, -13)], -1.7, 4), ('up', [(70, 8), (98, 7)], -1.3, 3.6), ('up', [(66, 17), (90, 23)], -1.2, 3.6), ('up', [(60, 25), (82, 35)], -1.1, 3.6),
  # the joint at the root of the great toe, and of the little one
  ('in', [(100, 21), (108, 20)], 2.6, 9), ('out', [(66, 17), (74, 16)], 2.0, 8),
  # ankle bones, the inner one higher and farther forward, and the hollows before and behind them
  ('in', [(3, 103), (2, 94)], 6.2, 11.5), ('in', [(-18, 90), (-12, 78)], -1.9, 10), ('out', [(-7, 100), (-8, 88)], 4.6, 9.5), ('out', [(-24, 124), (-22, 108), (-20, 94), (-16, 82), (-8, 74)], 4.4, 5.8), ('out', [(12, 88), (8, 74)], -1.4, 9),
  # over the pad of the heel the skin draws in; the edge of the arch
  ('in', [(-44, 47), (-28, 44)], -1.4, 8), ('in', [(20, 38), (48, 30), (72, 24)], -2.4, 11), ('out', [(-44, 47), (-28, 44)], -1.4, 8), ('out', [(18, 34), (34, 30)], 2.4, 9)]
def footed(s, S, D, sg):
    a0, z = AXIS[S]; x = np.cross(UP, z) * sg; on = (own1('foot' + D, *[t + D for t in TOES], 'lowerleg02' + D) > .3) & (s.P[:, 0] * sg > 0) & (s.P[:, 1] < .15); q = s.P - a0; a, b, y = q @ z, q @ x, s.P[:, 1]
    def onto(side, u, v):
        if side == 'up': d = np.hypot(a - u / 1e3, b - v / 1e3); m = on & (s.N[:, 1] > .15); d = d - d[m].min(); k = np.exp(-(d[m] / .004) ** 2); return a0 * [1, 0, 1] + z * u / 1e3 + x * v / 1e3 + UP * (y[m] * k).sum() / k.sum()
        way = x if side == 'out' else -x; d = np.hypot(a - u / 1e3, y - v / 1e3); m = on & (s.N @ way > .15); d = d - d[m].min(); k = np.exp(-(d[m] / .004) ** 2); return a0 * [1, 0, 1] + z * u / 1e3 + UP * v / 1e3 + x * (b[m] * k).sum() / k.sum()
    keep = smooth(.004, .016, y) * np.where(on, 1, 0)   # the sole itself stays
    for side, pts, amp, wide in FOOT: s.line([onto(side, u, v) for u, v in pts], amp * (1.4 if amp < 0 else 1.2), wide, keep * smooth(-.1, .3, s.N[:, 1] if side == 'up' else s.N @ (x if side == 'out' else -x)))
def handed(P):
    """the flesh of the hand on the same bones: narrower over the knuckles, fingers that taper to their tips, the ball of the thumb, bone and sinew on its back"""
    st = Strokes(P); P = P.copy()
    for S, D, sg in (('L_', '.L', 1), ('R_', '.R', -1)):
        r = lambda n: REST[S + n]; kn = [r(f'Finger{k}') for k in range(1, 5)]; w = r('Hand'); fwd = unit(np.mean(kn, 0) - w); back = unit(np.cross(kn[0] - w, kn[3] - w)) * sg; across = unit(kn[0] - kn[3] - fwd * ((kn[0] - kn[3]) @ fwd)); back = unit(back - across * (back @ across))
        hand = own1('wrist' + D, *[b + D for b in WEIGHTS_ARM]); side = (P[:, 0] * sg > 0) & (hand > .02); q = P - w; a, c = q @ fwd, q @ across; long = np.mean([(k - w) @ fwd for k in kn]); first, last = (kn[0] - w) @ across, (kn[3] - w) @ across; thumb = own1(*[f'finger1-{i}{D}' for i in (1, 2, 3)])
        # what lies outside the first and the last knuckle draws in by a fourth
        on = side * (1 - thumb) * smooth(.10 * long, .80 * long, a) * (1 - smooth(long - .002, long + .020, a)); over = np.maximum(0, c - first) + np.minimum(0, c - last); P -= (on * .24 * over)[:, None] * across
        for f in range(5):
            j = [r(f'Finger{f}'), r(f'Finger{f}1'), r(f'Finger{f}2')]; own_ = own1(*[f'finger{f + 1}-{i}{D}' for i in (1, 2, 3)]) * side; m = own_ > .02; X = P[m]; ax = unit(j[2] - j[1]); end = np.percentile((X[own_[m] > .8] - j[2]) @ ax, 99.5); j.append(j[2] + ax * end); s_ = np.cumsum([0] + [np.linalg.norm(j[i + 1] - j[i]) for i in range(3)]); best = np.full(len(X), 1e9); at = np.zeros(len(X)); foot_ = X.copy()
            for i in range(3):
                d = j[i + 1] - j[i]; t = (X - j[i]) @ d / (d @ d); t = np.clip(t, 0 if i else -.3, 1 if i < 2 else 1.3); c_ = j[i] + t[:, None] * d; e = np.linalg.norm(X - c_, axis=1); k = e < best; best[k], at[k], foot_[k] = e[k], s_[i] + t[k] * (s_[i + 1] - s_[i]), c_[k]
            u = at / s_[3]; u1, u2 = s_[1] / s_[3], s_[2] / s_[3]; thin = np.interp(u, [0, u1 * .55, u1, (u1 + u2) / 2, u2, (1 + u2) / 2, 1], [.97, .91, .965, .885, .915, .87, .82] if f else [1, .97, 1, .97, 1, 1, .92]); more = (.0036 if f else .0006) * smooth(u2, 1, u)
            P[m] = X + own_[m][:, None] * ((X - foot_) * (thin - 1)[:, None] + more[:, None] * ax)
        # strokes: knuckles that stand out with hollows between them, sinews that fan out and fade before they get there, the two balls of the palm
        on = side & (hand > .3); onto = lambda p, d: (lambda v, h, e: p + d * ((h * np.exp(-(e / .005) ** 2)).sum() / max(np.exp(-(e / .005) ** 2).sum(), 1e-9)))(*(lambda v: (v, (v - p) @ d, np.linalg.norm((v - p) - ((v - p) @ d)[:, None] * d, axis=1)))(st.P[on & (st.N @ d > .25)])); up_ = smooth(.0, .4, st.N @ back) * on; low_ = smooth(.0, .4, -st.N @ back) * on
        for i, k in enumerate(kn):
            st.line([onto(k - fwd * .002, back), onto(k + fwd * .002, back)], [1.7, 2.0, 1.8, 1.5][i], 5.8, up_); s0 = w + fwd * .008 + across * (.007 - .005 * i); st.line([onto(s0 * (1 - t) + k * t, back) for t in (0, .3, .55, .74)], [.9, 1.0, .85, .7][i], 2.8, up_)
            if i: m_ = (kn[i - 1] + k) / 2; st.line([onto(m_ - fwd * .008, back), onto(m_ + fwd * .006, back)], -2.6, 4.2, up_); st.line([onto(m_ - fwd * .040, back), onto(m_ - fwd * .018, back)], -.9, 4.5, up_)
        t0, t1 = r('Finger0'), r('Finger01'); st.line([onto(t0 * (1 - t) + t1 * t - across * .004, -back) for t in (-.25, .08, .36)], 1.7, 10, low_); st.line([onto(w + fwd * x + across * (last + .010), -back) for x in (.018, .036, .050)], .9, 10, low_); st.line([onto(w + fwd * x + across * ((first + last) / 2 + .003), -back) for x in (.034, .050)], -2.2, 9, low_)
    st.P = P; return st.done()
def sculpt(P, only=None):
    s = Strokes(P); x = P[:, 0]
    for S, D, sg in (('L_', '.L', 1), ('R_', '.R', -1)):
        side = smooth(-.01, .01, x * sg); onA = own1('upperarm01' + D, 'upperarm02' + D, 'lowerarm01' + D, 'lowerarm02' + D, 'wrist' + D) > .35; onL = own1('upperleg01' + D, 'upperleg02' + D, 'lowerleg01' + D, 'lowerleg02' + D, 'foot' + D) > .35
        for on, L in ((onA, ARM), (onL, LEG)):
            for n, pts, amp, wide in L: s.line([s.at(S, n, t, d, on) for t, d in pts], amp * (1.6 if amp < 0 else 1.25), wide, side * np.where(on, 1, 0))   # the finer mesh and calm() take a third of a furrow back
        footed(s, S, D, sg)
    return s.done()
# Each toe its own: how long, how broad, turned inwards by so many degrees, its tip lower by so many millimetres. The great toe is the longest: the length of the foot is his.
TOE = {1: (1.02, 1.0, -4, 0), 2: (1.0, 1.10, 1, .4), 3: (.96, 1.13, 3, .8), 4: (.94, 1.14, 7, 1.0), 5: (.94, 1.16, 13, 1.0)}
# and its form, from the web (0) to the tip (1): how broad beside what it is, and how much its back stands up, millimetres. The bone is narrow, joint and pad are broad.
FORM = {1: ((0, 1.02), (.25, 1.0), (.42, 1.10), (.58, 1.10), (.80, 1.16), (1, 1.04)), 2: ((0, 1.0), (.18, .90), (.40, 1.02), (.58, .90), (.80, 1.02), (1, .92))}
BACK = {1: ((0, 0), (.22, -.6), (.42, 1.4), (.58, 0), (1, 0)), 2: ((0, 0), (.16, -.4), (.38, 3.2), (.58, .4), (.80, .4), (1, -.6))}
def formed(P):
    P = P.copy()
    for S, D, sg in (('L_', '.L', 1), ('R_', '.R', -1)):
        for k in range(1, 6):
            t = own1(*[f'toe{k}-{j}{D}' for j in (1, 2, 3)]); m = (t > .02) & (P[:, 0] * sg > 0); q = P[m]; w = smooth(.02, .5, t[m]); full = t[m] > .5; base = q[(t[m] > .2) & (t[m] < .7)].mean(0); z = unit((q[full].mean(0) - base) * [1, 0, 1]); far = (q[full] - base) @ z; z = unit((q[full][far > np.percentile(far, 85)].mean(0) - base) * [1, 0, 1]); x = np.cross(UP, z); a, b = (q - base) @ z, (q - base) @ x; tip = a.max(); u = np.clip(a / tip, 0, 1)
            bins = np.linspace(0, 1, 9); mid = np.array([(b[full & (np.abs(u - c) < .1)].min() + b[full & (np.abs(u - c) < .1)].max()) / 2 if (full & (np.abs(u - c) < .1)).sum() > 6 else np.nan for c in bins]); ok = ~np.isnan(mid); mid = np.polyval(np.polyfit(bins[ok], mid[ok], 2), u); lo = q[:, 1].min(); high = smooth(.004, .013, q[:, 1] - lo); f = FORM[min(k, 2)]; g = BACK[min(k, 2)]
            broad = np.interp(u, *np.array(f).T); up = np.interp(u, *np.array(g).T) / 1e3 * (1 if k < 5 else .5)
            P[m] = q + w[:, None] * (((b - mid) * (broad - 1))[:, None] * x + (high * up * (1 - .5 * np.clip(np.abs(b - mid) / .010, 0, 1)))[:, None] * UP)
    return P
def toed(P):
    P = P.copy()
    for S, D, sg in (('L_', '.L', 1), ('R_', '.R', -1)):
        _, z = AXIS[S]; x = np.cross(UP, z); was = P.copy()
        for k, (long, broad, turn, low) in TOE.items():
            s = own(*[f'toe{k}-{j}{D}' for j in (1, 2, 3) if f'toe{k}-{j}{D}' in part]); m = s > .02; base = was[(s > .3) & (s < .8)].mean(0); q = was[m] - base; a, b, c = q @ z, q @ x, q[:, 1]; tip = a.max(); u = np.clip(a / tip, 0, 1); mid = np.median(b)
            b2 = mid + (b - mid) * (1 + (broad - 1) * (1 - .55 * u ** 2)); a2 = a * long; r = -np.radians(turn) * sg * u; P[m] += s[m, None] * (base + (a2 * np.cos(r))[:, None] * z + (b2 + a2 * np.sin(r))[:, None] * x + (c - low * 1e-3 * u ** 2 * (c > -.004))[:, None] * UP - was[m])
    return P
def shaped():
    """all of the above: the fine points, in rest"""
    P, tips = posed(); P = toed(seated(measured(P))); e0 = E0; keep = P.copy()
    for _ in range(2): P = P + .8 * (keep - (S1 @ P)[:N0])   # a finer mesh shrinks: give it back
    P = handed(formed(sculpt(S1 @ P))); r = matched(P, rim_of(Q1)); P = toward(P, r, HP[RIM] - P[r], .12, E1); near = np.abs(P[:, 0]) < .27; near &= P[:, 1] > 1.30; near[r] = False
    for k in range(6): P = P + (.5 if k % 2 == 0 else -.5) * near[:, None] * (M1 @ P - P)
    return P, r, tips

# ------------------------------------------------------------ muscles that work
# Each is a group of strokes: how the skin rises and sinks when it pulls with all its might. hero-skin.js says when.
PULL = [
  ('biceps', [('UpperArm', [(.46, 6), (.58, 2), (.70, -4)], 10.2, 26), ('UpperArm', [(.34, 80), (.60, 92), (.84, 80)], -3.2, 9), ('UpperArm', [(.34, -78), (.60, -92), (.84, -80)], -3.2, 9), ('UpperArm', [(.84, 4), (.94, 6)], -1.9, 12)]),
  ('triceps', [('UpperArm', [(.30, 136), (.42, 132), (.54, 138)], 7.2, 19), ('UpperArm', [(.36, 218), (.48, 224), (.60, 216)], 4.9, 18), ('UpperArm', [(.58, 174), (.72, 177), (.86, 180)], -3.8, 13)]),
  ('deltoid', [('UpperArm', [(.06, 84), (.18, 88), (.30, 88)], 6.1, 30), ('UpperArm', [(.30, 48), (.40, 84), (.30, 126)], -3.2, 10)]),
  ('grasp', [('Forearm', [(.10, 200), (.24, 206), (.40, 200)], 6.4, 20), ('Forearm', [(.50, 172), (.70, 174), (.90, 176)], 1.7, 5), ('Forearm', [(.06, -52), (.26, -58), (.50, -62)], -2.4, 7)]),
  ('lift', [('Forearm', [(-.04, 44), (.10, 52), (.26, 50), (.38, 44)], 6.1, 15), ('Forearm', [(.10, -10), (.26, -6), (.42, 2)], 4.3, 14), ('Forearm', [(.08, 22), (.24, 22), (.40, 24)], -2.6, 7)]),
  ('thigh', [('Thigh', [(.70, -54), (.82, -46), (.92, -38)], 7.2, 20), ('Thigh', [(.58, 44), (.70, 40), (.84, 40)], 6.1, 22), ('Thigh', [(.66, 0), (.80, 0), (.92, 0)], -2.6, 11)]),
  ('ham', [('Thigh', [(.78, 206), (.92, 214), (1.02, 220)], 4.9, 8), ('Thigh', [(.78, 154), (.92, 146), (1.02, 140)], 4.9, 8), ('Thigh', [(.90, 180), (1.02, 180)], -3.2, 14)]),
  ('calf', [('Calf', [(.18, 216), (.28, 217), (.36, 214)], 8.7, 24), ('Calf', [(.16, 144), (.25, 143), (.31, 146)], 7.2, 22), ('Calf', [(.44, 236), (.50, 214), (.52, 192), (.47, 178), (.43, 158), (.40, 134)], -5.4, 9), ('Calf', [(.14, 180), (.28, 180), (.42, 180)], -3.8, 7), ('Calf', [(.76, 146), (.92, 140)], -2.2, 8), ('Calf', [(.76, 214), (.92, 220)], -2.2, 8)]),
  ('shin', [('Calf', [(.18, 30), (.36, 28), (.56, 22)], 4.9, 13), ('Calf', [(.80, 4), (.96, 0)], 2.6, 5)])]
def pulls(P):
    """for each muscle of each side: how every point moves, metres"""
    out = {}
    for S, D, sg in (('L_', '.L', 1), ('R_', '.R', -1)):
        side = smooth(-.01, .01, P[:, 0] * sg); onA = own1('upperarm01' + D, 'upperarm02' + D, 'lowerarm01' + D, 'lowerarm02' + D, 'wrist' + D) > .35; onL = own1('upperleg01' + D, 'upperleg02' + D, 'lowerleg01' + D, 'lowerleg02' + D, 'foot' + D) > .35
        for name, L in PULL:
            s = Strokes(P)
            for n, pts, amp, wide in L:
                on = onA if 'arm' in n or 'Arm' in n else onL; s.line([s.at(S, n, t, d, on) for t, d in pts], amp * (1.3 if 'orearm' in n else 1.2 if 'Arm' in n else 1), wide, side * on)
            d = calm(s.D, 2, M1); d[np.abs(d) < 1.6e-4] = 0; out[S + name] = d
    return out
def slots(P, N, r):
    """two at most at any point: which muscle, how far along the normal, how the slope changes"""
    D = pulls(P); names = list(D); A = np.stack([D[n] for n in names], 1); A[r] = 0; top = np.argsort(-np.abs(A), 1)[:, :2]; lost = np.sort(np.abs(A), 1)[:, :-2].max(); id_ = np.where(np.take_along_axis(np.abs(A), top, 1) > 0, top + 1, 0); way = np.zeros((len(P), 2)); turn = np.zeros((len(P), 2, 3))
    T_ = {n: C.normals(P + N * D[n][:, None], T1) - C.normals(P, T1) for n in names}
    for k in range(2):
        for i, n in enumerate(names): m = id_[:, k] == i + 1; way[m, k] = D[n][m]; turn[m, k] = T_[n][m]
    print('muscles', len(names), 'left out at most mm', round(lost * 1e3, 2)); return names, id_, way, turn

# ------------------------------------------------------------ joints, and helpers between them
# A helper is a bone more, driven by hero-skin.js. half: turns half as far as joint b against a, about b's place; so an
# elbow bends over three bones and keeps its thickness. up0, up1: the upper arm without and with half of its turn about
# itself. turn0, turn1: the forearm with half and all of the turn of the hand.
def helpers():
    out = []
    for S in ('L_', 'R_'):
        out += [dict(name=S + 'up0', kind='up', parent=S + 'UpperArm', to=S + 'Forearm', part=0.), dict(name=S + 'up1', kind='up', parent=S + 'UpperArm', to=S + 'Forearm', part=.5), dict(name=S + 'shoulder', kind='swing', parent=S + 'Clavicle', at=S + 'UpperArm'),
          dict(name=S + 'turn0', kind='turn', parent=S + 'Forearm', to=S + 'Hand', part=.5), dict(name=S + 'turn1', kind='turn', parent=S + 'Forearm', to=S + 'Hand', part=1.), dict(name=S + 'wrist', kind='wrist', parent=S + 'Forearm', at=S + 'Hand')]
        out += [dict(name=S + n, kind='half', parent=S + a, at=S + b) for n, a, b in (('elbow', 'UpperArm', 'Forearm'), ('knee', 'Thigh', 'Calf'), ('ankle', 'Calf', 'Foot'), ('ball', 'Foot', 'Toe0'))] + [dict(name=S + 'hip', kind='half', parent='Pelvis', at=S + 'Thigh')]
        for f in range(5):
            for i in range(3): out.append(dict(name=f'{S}bend{f}{i}', kind='finger', parent=S + 'Hand' if i == 0 else f'{S}Finger{f}' + ('' if i == 1 else '1'), at=f'{S}Finger{f}' + ('' if i == 0 else str(i))))
    return out
HELP = helpers()
def jointed(P, fit=lambda name, S, w: w):
    """fit: better shares for the two bones that meet at a joint and the one between them (Flesh.fit)"""
    names = [n for n in NAMES if any(n == h.get(k) for h in HELP for k in ('parent', 'at', 'to'))] + ['Spine', 'Spine1', 'Spine2', 'Neck'] + [h['name'] for h in HELP]; names = list(dict.fromkeys(names)); col = {n: i for i, n in enumerate(names)}; W = np.zeros((len(P), len(names))); add = lambda n, w: W.__setitem__((slice(None), col[n]), W[:, col[n]] + w)
    # the old skin's joints, for the trunk: the cloth hangs on the same
    o = np.vstack([OLD['p'], PARTS['head']['p']]); oj, ow = np.vstack([OLD['j'], PARTS['head']['j']]), np.vstack([OLD['w'], PARTS['head']['w']]).astype(float); ow /= ow.sum(1, keepdims=True); d, i = cKDTree(o).query(P, k=8); k = 1 / (d + .004) ** 2; k /= k.sum(1, keepdims=True); full = np.zeros((len(P), len(NAMES)))
    for a in range(8):
        for b in range(4): np.add.at(full, (np.arange(len(P)), oj[i[:, a], b]), k[:, a] * ow[i[:, a], b])
    full = calm(full, 6, M1); nm = np.array(NAMES); get = lambda *l: full[:, np.isin(nm, l)].sum(1); left = np.ones(len(P)); hat = lambda t, a, b, c: np.minimum(smooth(a, b, t), 1 - smooth(b, c, t))
    bend = lambda r: ((1 - r) ** 2, 2 * r * (1 - r), r ** 2); limbs = 0
    for S, D, sg in (('L_', '.L', 1), ('R_', '.R', -1)):
        side = P[:, 0] * sg > 0; w = ways(S); al = lambda n: ((P - w[n][0]) @ (w[n][1] - w[n][0]) / ((w[n][1] - w[n][0]) @ (w[n][1] - w[n][0]))); armc = own1('upperarm01' + D, 'upperarm02' + D, 'lowerarm01' + D, 'lowerarm02' + D, 'wrist' + D, *[b + D for b in WEIGHTS_ARM]); tu = al('UpperArm')
        far = armc * smooth(.18, .40, tu) * (armc > .3); far = np.where(own1('lowerarm01' + D, 'lowerarm02' + D, 'wrist' + D, *[b + D for b in WEIGHTS_ARM]) > .3, 1, far)
        arm = np.where(side, np.maximum(np.clip(get(*[n for n in NAMES if n.startswith(S) and ('Arm' in n or 'Forearm' in n or 'Hand' in n or 'Finger' in n)]), 0, 1), far), 0); arm = np.where(tu < -.45, 0, arm)
        legc = own1('upperleg01' + D, 'upperleg02' + D, 'lowerleg01' + D, 'lowerleg02' + D, 'foot' + D, *[t + D for t in TOES]); leg = np.where(side, np.maximum(np.clip(get(S + 'Thigh', S + 'Calf', S + 'Foot', S + 'Toe0'), 0, 1), (legc > .5) * (1 - smooth(.68, .83, P[:, 1]))), 0)
        # ---- arm. a, h, b: before, in and after the shoulder
        a, h, b = fit('shoulder', S, np.stack(bend(arm), 1)).T; add(S + 'shoulder', h)
        yu, yf = unit(w['UpperArm'][1] - w['UpperArm'][0]), unit(w['Forearm'][1] - w['Forearm'][0]); e = (P - w['Forearm'][0]) @ unit(yu + yf); u, el, f = bend(smooth(-.052, .052, e)); f = np.where(tu < .4, 0, f); el = np.where(tu < .4, 0, el); u = 1 - f - el; u, el, f = fit('elbow', S, np.stack([u, el, f], 1)).T
        u0 = 1 - smooth(.02, .46, tu); u2 = smooth(.46, .86, tu); add(S + 'up0', b * u * u0); add(S + 'up1', b * u * (1 - u0 - u2)); add(S + 'UpperArm', b * u * u2); add(S + 'elbow', b * el)
        tf = al('Forearm'); hd = unit(REST[S + 'Finger2'] - REST[S + 'Hand']); wr = (P - w['Forearm'][1]) @ unit(yf + hd); f1, wh, g = bend(smooth(-.026, .026, wr) * (tf > .7)); f0 = 1 - smooth(.10, .55, tf); f2 = smooth(.50, .94, tf); add(S + 'Forearm', b * f * f1 * f0); add(S + 'turn0', b * f * f1 * (1 - f0 - f2)); add(S + 'turn1', b * f * f1 * f2); add(S + 'wrist', b * f * wh); g = b * f * g
        # ---- fingers, by MakeHuman's own shares
        fing = {(q, i): np.where(side, part1[f'finger{q + 1}-{i + 1}{D}'], 0) for q in range(5) for i in range(3)}; tot = np.zeros(len(P)); took = np.zeros(len(P))
        for q in range(5): tot += sum(fing[q, i] for i in range(3))
        over = np.maximum(tot, 1)
        for q in range(5):
            c = [fing[q, i] / over for i in range(3)]; r0 = sum(c); m0, m1, m2 = bend(r0); s1 = np.divide(c[1] + c[2], r0, out=np.zeros_like(r0), where=r0 > 1e-6); s2 = np.divide(c[2], c[1] + c[2], out=np.zeros_like(r0), where=c[1] + c[2] > 1e-6); p0, p1, p2 = bend(s1); q0, q1, q2 = bend(s2); F_ = f'{S}Finger{q}'
            add(f'{S}bend{q}0', g * m1); add(F_, g * m2 * p0); add(f'{S}bend{q}1', g * m2 * p1); add(F_ + '1', g * m2 * p2 * q0); add(f'{S}bend{q}2', g * m2 * p2 * q1); add(F_ + '2', g * m2 * p2 * q2); took += m1 + m2
        add(S + 'Hand', g * np.clip(1 - took, 0, 1))
        # ---- leg
        a_, h_, b_ = bend(leg); add(S + 'hip', h_); yt, yc = unit(w['Thigh'][1] - w['Thigh'][0]), unit(w['Calf'][1] - w['Calf'][0]); kn = (P - w['Calf'][0]) @ unit(yt + yc); t, k_, c = fit('knee', S, np.stack(bend(smooth(-.062, .062, kn)), 1)).T; add(S + 'Thigh', b_ * t); add(S + 'knee', b_ * k_)
        foot = own1('foot' + D, *[t_ + D for t_ in TOES]); an = np.where(P[:, 1] > .22, 0, np.where(P[:, 1] < .05, 1, foot)); c0, c1, c2 = bend(an); toe = np.divide(get(S + 'Toe0'), np.maximum(get(S + 'Toe0', S + 'Foot'), 1e-6)) * (P[:, 1] < .12); t0, t1, t2 = bend(np.clip(toe, 0, 1)); add(S + 'Calf', b_ * c * c0); add(S + 'ankle', b_ * c * c1); add(S + 'Foot', b_ * c * c2 * t0); add(S + 'ball', b_ * c * c2 * t1); add(S + 'Toe0', b_ * c * c2 * t2)
        left = left * np.where(side, a * a_, 1)
    core = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'L_Clavicle', 'R_Clavicle']; c = np.stack([get(n) for n in core], 1); c[:, 0] += 1e-6; c /= c.sum(1, keepdims=True); W /= np.maximum(1, W.sum(1, keepdims=True)); left = np.clip(1 - W.sum(1), 0, 1)
    for j, n in enumerate(core): add(n, left * c[:, j])
    W = np.maximum(calm(W, 1, M1), 0)
    # Six joints have a share in the fold of the armpit and a point can hang on four: neighbours that give up different ones
    # part when the arm swings. There the spine counts as one, and so does the upper end of the arm.
    soft = armpit(P)
    for S in ('L_', 'R_'):
        on = soft * (P[:, 0] * (1 if S == 'L_' else -1) > 0); body_ = on * smooth(.10, .45, W[:, [names.index(n) for n in ('Spine', 'Spine1', 'Spine2', S + 'Clavicle')]].sum(1))   # on the arm itself its turn goes on step by step
        for few, many in (('Spine1', 'Spine2'), ('Spine', 'Spine2'), (S + 'up1', S + 'up0'), (S + 'UpperArm', S + 'up0')): m = W[:, names.index(few)] * (on if few[:5] == 'Spine' else body_); W[:, names.index(few)] -= m; W[:, names.index(many)] += m
    top = np.argsort(-W, 1)[:, :4]; v = np.take_along_axis(W, top, 1); lost = 1 - v.sum(1); print('joints', len(names), 'most given up by four', lost.max().round(3)); return names, top, v / v.sum(1, keepdims=True)
WEIGHTS_ARM = [b[:-2] for b in WEIGHTS if b.endswith('.L') and (b.startswith('finger') or b.startswith('metacarpal'))]

def armpit(P): return 1 - smooth(1., 1.5, np.linalg.norm((np.abs(P) * [1, 0, 0] + P * [0, 1, 1] - [.186, 1.335, -.030]) / [.040, .050, .085], axis=1))

# ------------------------------------------------------------ flesh at the joints: solved in hero_flesh.py for some poses
MIR1 = cKDTree(S1 @ B.BASE[IDS] * [-1, 1, 1]).query(S1 @ B.BASE[IDS])[1]; FLIP = np.array([-1, 1, 1.])
CALM = 14
class Flesh:
    """his left side is worked out, the right one is its mirror. name -> idx, the poses, where the skin then is, and each pose's ways of the three bones"""
    KIND = dict(shoulder=('UpperArm', lambda n, S: n in (S + 'up0', S + 'up1', S + 'UpperArm', S + 'elbow', S + 'wrist', S + 'turn0', S + 'turn1', S + 'Forearm', S + 'Hand') or n.startswith((S + 'Finger', S + 'bend'))), elbow=('Forearm', lambda n, S: n in (S + 'wrist', S + 'turn0', S + 'turn1', S + 'Forearm', S + 'Hand') or n.startswith((S + 'Finger', S + 'bend'))), knee=('Calf', lambda n, S: n in (S + 'Calf', S + 'ankle', S + 'Foot', S + 'ball', S + 'Toe0')))
    def __init__(s, P, N, r):
        import hashlib
        mark = hashlib.md5(np.round(P, 6).tobytes() + open(HERE + '/hero_flesh.py', 'rb').read()).hexdigest()[:12]; path = f'{WORK}/flesh-{mark}.npz'; s.P, s.N, s.part = P, N, {}; D = '.L'; arms = own1('upperarm01' + D, 'upperarm02' + D, 'lowerarm01' + D, 'lowerarm02' + D, 'wrist' + D) > .35; legs = own1('upperleg01' + D, 'upperleg02' + D, 'lowerleg01' + D, 'lowerleg02' + D) > .5
        kept = np.load(path) if os.path.exists(path) else {}; new = {}
        for name in s.KIND:
            J = REST['L_' + s.KIND[name][0]]
            if name == 'shoulder': idx, box, pose, _, a, _ = M.shoulder(P, N, REST, 'L_', None); poses = list(M.ARM_WAYS.values())
            elif name == 'elbow': idx, box, pose = M.elbow(P, N, REST, 'L_', arms); poses = M.ELBOW
            else: idx, box, pose = M.knee(P, N, REST, 'L_', legs); poses = M.KNEE
            Q, W_ = [], []
            todo = [k for k in range(len(poses)) if f'{name}{k}' not in kept]; box.solver(np.zeros(box.n))
            with ThreadPoolExecutor(3) as pool: solved = dict(zip(todo, pool.map(lambda k: box.bend(*pose(poses[k])[:4]), todo)))
            for k, w in enumerate(poses):
                if name == 'shoulder': d = unit(np.array(w)); v = np.cross(a, d); g = np.arctan2(np.linalg.norm(v), a @ d); R = [np.eye(3), M.turn(v, g / 2), M.turn(v, g)]
                else: ax = np.array([1., 0, 0]) if name == 'knee' else unit(np.cross(REST['L_Forearm'] - REST['L_UpperArm'], REST['L_Hand'] - REST['L_Forearm'])); R = [np.eye(3), M.turn(ax, w / 2), M.turn(ax, w)]
                key = f'{name}{k}'; new[key] = kept[key] if key in kept else solved[k]; Q.append(new[key]); W_.append(R); print(key, end=' ', flush=True)
            inside = np.zeros(len(P), bool); inside[idx] = True; out = np.unique(E1[inside[E1].sum(1) == 1]); out = np.r_[out[inside[out]], r]; G = sp.csr_matrix((np.linalg.norm(P[E1[:, 0]] - P[E1[:, 1]], axis=1), (E1[:, 0], E1[:, 1])), (len(P), len(P))); far = cg.dijkstra(G + G.T, indices=out, min_only=True); s.part[name] = dict(idx=idx, J=J, poses=poses, Q=Q, R=W_, fade=smooth(0, .022, far[idx]))
        print(); np.savez(path, **new); s.sum = {}; s.keep = None
    def fit(s, name, S, w):
        """the shares that carry most of it, for his left; for his right the same in the mirror"""
        if S == 'L_':
            q = s.part[name]; i = q['idx']; J = q['J']; loc = np.full(len(s.P), -1); loc[i] = np.arange(len(i)); near = A1_[i][:, i]; near = sp.diags(1 / np.maximum(np.asarray(near.sum(1)).ravel(), 1)) @ near
            f = M.shares(s.P[i], [[(lambda X, R=R: J + (X - J) @ R.T) for R in way] for way in q['R']], q['Q'], w[i], lambda v: .5 * v + .5 * (near @ v)); f = w[i] + (f - w[i]) * q['fade'][:, None]; out = w.copy(); out[i] = f; s.sum[name] = out; return out
        side = s.P[:, 0] < 0; out = w.copy(); out[side] = s.sum[name][MIR1[side]]; return out
    def rest(s, names, joint, share):
        """what the bones leave over: for each joint of each side the points, and for each pose how they and their slopes move, at rest"""
        out = []
        for name, q in s.part.items():
            i, J = q['idx'], q['J']; b, inner = s.KIND[name]; H_ = np.array([n == 'L_' + name for n in names]); F_ = np.array([inner(n, 'L_') for n in names]); h, f = (np.where(m[joint], share, 0).sum(1) for m in (H_, F_)); a = 1 - h - f; dp, dn = [], []; worst = 0
            near = A1_[i][:, i]; near = sp.diags(1 / np.maximum(np.asarray(near.sum(1)).ravel(), 1)) @ near
            for R, Q in zip(q['R'], q['Q']):
                mix = lambda X, k: J * (h + f)[k][:, None] + a[k][:, None] * X + h[k][:, None] * ((X - J) @ R[1].T) + f[k][:, None] * ((X - J) @ R[2].T); every = np.arange(len(s.P)); L = mix(s.P, every); worst = max(worst, np.percentile(np.linalg.norm(Q - L[i], axis=1), 99)); T_ = L[i] + (Q - L[i]) * q['fade'][:, None]; L[i] = T_; A = a[i][:, None, None] * R[0] + h[i][:, None, None] * R[1] + f[i][:, None, None] * R[2]; inv = np.linalg.inv(A); at0 = J * (h + f)[i][:, None] - h[i][:, None] * (R[1] @ J) - f[i][:, None] * (R[2] @ J)
                if name == 'shoulder':   # breast and back do not swell out through the cloth that lies on them
                    way = T_ - s.P[i]; o_ = (way * s.N[i]).sum(1); over = np.maximum(0, o_ - .003) * smooth(.45, .85, a[i]) * smooth(1.44, 1.38, s.P[i][:, 1]); T_ = T_ - s.N[i] * over[:, None]
                if name == 'shoulder' and len(dp) == 4:   # drawn right across, the skin behind the shoulder lies tight: the bent surface itself is made calm
                    even = lambda X, m=(q['fade'] > .02)[:, None] * smooth(0, .4, q['fade'])[:, None]: __import__('functools').reduce(lambda Y, _: Y + m * .5 * (near @ Y - Y), range(16), X)
                    T_ = even(T_)
                # What is left over is broad: what is not is the grain of the cubes, or skin that was pressed together and had no way out.
                d = np.einsum('nij,nj->ni', inv, T_ - at0) - s.P[i]
                for _ in range(4 if name == 'shoulder' and len(dp) == 4 else CALM): d = .5 * d + .5 * (near @ d) * np.minimum(1, q['fade'] * 4)[:, None]
                dp.append(d); L[i] = np.einsum('nij,nj->ni', A, s.P[i] + d) + at0
                if s.keep is not None: s.keep.append((name, i, Q, L.copy()))
                n = np.einsum('nij,nj->ni', inv, C.normals(L, T1)[i]); dn.append((n / np.linalg.norm(n, axis=1, keepdims=True) - s.N[i]) * q['fade'][:, None])
            dp, dn = np.stack(dp), np.stack(dn); print(name, 'bones miss by mm (99 of 100)', round(worst * 1e3, 1), 'shapes at most mm', round(np.abs(dp).max() * 1e3, 1))
            for S in ('L_', 'R_'): out.append(dict(name=S + name, joint=S + b, idx=i if S == 'L_' else MIR1[i], poses=q['poses'], p=dp * (1 if S == 'L_' else FLIP), n=dn * (1 if S == 'L_' else FLIP)))
        return out

# ------------------------------------------------------------ flat layout: the left half of him, the right one is its mirror
BLENDER = '/Applications/Blender.app/Contents/MacOS/Blender'; SIZE = 2048
MIR0 = cKDTree(B.BASE[IDS] * [-1, 1, 1]).query(B.BASE[IDS])[1]; CHARTS = ['arm', 'leg', 'trunk', 'hand', 'foot', 'neck']; DENSE = dict(arm=1.92, leg=1.70, trunk=.50, hand=3.05, foot=2.25, neck=1.5)  # pixels a millimetre
def layout(P0):
    path = HERE + '/hero-body-uv.npy'; mid = P0[Q0].mean(1); left = np.where(B.BASE[IDS][Q0].mean(1)[:, 0] > 0)[0]; key = np.round(TX0 * 1e5).astype(int); lab = {}; root = list(range(len(Q0)))
    def find(i):
        while root[i] != i: root[i] = root[root[i]]; i = root[i]
        return i
    edge, cut = {}, []
    for f in left:
        for k in range(4):
            a, b = Q0[f, k], Q0[f, (k + 1) % 4]; u, v = tuple(key[f, k]), tuple(key[f, (k + 1) % 4]); e = (a, b) if a < b else (b, a); uv = (u, v) if a < b else (v, u)
            if e in edge:
                g, w = edge[e]
                if w == uv: root[find(f)] = find(g)
                else: cut.append(e)
            else: edge[e] = (f, uv)
    isle = np.array([find(f) for f in left]); chart = np.zeros(len(left), int); w = ways('L_'); a, b = w['UpperArm'][:2]; tu = (mid[left] - a) @ (b - a) / ((b - a) @ (b - a)); hands = part['wrist.L'] + sum(part[k] for k in part if k.endswith('.L') and (k.startswith('finger') or k.startswith('metacarpal')))
    for i in np.unique(isle):
        m = isle == i; q = mid[left][m].mean(0)
        if q[1] < .12: chart[m] = 4
        elif q[0] > .45: chart[m] = 3
        else: armed = own('shoulder01.L', 'upperarm01.L', 'upperarm02.L', 'lowerarm01.L', 'lowerarm02.L', 'wrist.L')[Q0[left][m]].mean(1); chart[m] = np.where((armed > .45) | (mid[left][m][:, 0] > .20) & (mid[left][m][:, 1] > 1.0), 0, np.where(mid[left][m][:, 1] < .72, 1, 2))
    # no crumbs: a piece that hangs on by nothing goes to the chart beside it
    L = {f: i for i, f in enumerate(left)}; by = {}
    for f in left:
        for k in range(4): by.setdefault(tuple(sorted((Q0[f, k], Q0[f, (k + 1) % 4]))), []).append(L[f])
    J2 = np.array([v for e, v in by.items() if len(v) == 2 and isle[v[0]] == isle[v[1]] and tuple(e) not in {tuple(sorted(c)) for c in cut}])
    for turn in range(4):
        same = chart[J2[:, 0]] == chart[J2[:, 1]]; k, comp = cg.connected_components(sp.csr_matrix((np.ones(same.sum()), (J2[same, 0], J2[same, 1])), (len(left), len(left))), directed=False); size = np.bincount(comp); big = {c: max((q for q in np.unique(comp[chart == c])), key=lambda q: size[q]) for c in range(3)}; moved = 0
        for a, b in J2[~same]:
            for u, v in ((a, b), (b, a)):
                if chart[u] < 3 and comp[u] != big[chart[u]] and comp[v] == big.get(chart[v], -1): chart[comp == comp[u]] = chart[v]; moved += 1; break
        if not moved: break
    chart[(chart == 0) & (mid[left][:, 0] < .16) & (mid[left][:, 1] > 1.40)] = 5
    print('charts', {c: int((chart == i).sum()) for i, c in enumerate(CHARTS)})
    if not os.path.exists(path):
        d = tempfile.mkdtemp(dir=WORK); np.savez(d + '/job.npz', v=P0, f=Q0[left], chart=chart, cut=np.array(cut), weight=np.ones(len(left)), uv=np.zeros((4 * len(left), 2)))
        subprocess.run(['taskpolicy', '-a', BLENDER, '-b', '--factory-startup', '-t', '4', '--python-exit-code', '1', '--python', HERE + '/hero_head_uv.py', '--', d + '/job.npz', path], check=True, stdout=open(d + '/log', 'w'))
    U = np.load(path).astype(float).reshape(-1, 4, 2); assert len(U) == len(left), 'layout belongs to another mesh: delete hero-body-uv.npy'
    area = lambda q: .5 * np.linalg.norm(np.cross(q[:, 2] - q[:, 0], q[:, 3] - q[:, 1]), axis=1); area2 = lambda q: .5 * ((q[:, 2] - q[:, 0])[:, 0] * (q[:, 3] - q[:, 1])[:, 1] - (q[:, 2] - q[:, 0])[:, 1] * (q[:, 3] - q[:, 1])[:, 0]); box = {}
    for i, c in enumerate(CHARTS):
        m = chart == i; q = U[m]; sg = np.sign(area2(q).sum()); q = q * [sg, 1]; r = area(P0[Q0[left][m]]) ; s2 = np.sqrt(r.sum() / np.abs(area2(q)).sum()) * 1e3 * DENSE[c]; q = q * s2; ax = {'arm': [.6, -.8, 0], 'leg': [0, -1, 0], 'trunk': [0, 1, 0], 'hand': [.6, -.8, 0], 'foot': [0, 0, 1], 'neck': [1, 0, 0]}[c]; g = q.reshape(-1, 2) - q.reshape(-1, 2).mean(0); h = P0[Q0[left][m]].reshape(-1, 3) @ np.array(ax); way = np.linalg.lstsq(g, h - h.mean(), rcond=None)[0]
        if c in ('hand', 'foot'):  # the tightest box
            hull = min(((np.ptp(g @ np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]]), axis=0).prod(), t) for t in np.linspace(0, np.pi / 2, 91))); t = hull[1]; R_ = np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])
        else: way = way / np.linalg.norm(way); R_ = np.stack([[way[1], -way[0]], way], 1)
        g = g @ R_; g -= g.min(0); g = g[:, ::-1] * [-1, 1] if c in ('hand', 'foot') and np.ptp(g[:, 1]) > np.ptp(g[:, 0]) else g; g -= g.min(0); box[c] = np.ptp(g, axis=0); U[m] = g.reshape(-1, 4, 2); print(c, box[c].round())
    gap = 7; at = {'arm': (gap, gap)}; at['leg'] = (box['arm'][0] + 2 * gap, gap); row = gap + max(box['arm'][1], box['leg'][1]) + gap; at['hand'] = (gap, row); at['foot'] = (box['hand'][0] + 2 * gap, row); x = at['leg'][0] + box['leg'][0] + gap; at['trunk'] = (x, gap); at['neck'] = (x, box['trunk'][1] + 2 * gap)
    for i, c in enumerate(CHARTS): assert at[c][0] + box[c][0] <= SIZE - 2 and at[c][1] + box[c][1] <= SIZE - 2, (c, at[c], box[c]); U[chart == i] += at[c]
    return U / SIZE, chart, left
WORK = os.environ.get('WORK', '/Volumes/Loadstar/Code/athens-work/hero10/body'); os.makedirs(WORK, exist_ok=True)

# ------------------------------------------------------------ the file
def reduced(points, uv, jobs):
    """the city's own reducer, through node. jobs: (triangles, wanted, keep)"""
    d = tempfile.mkdtemp(dir=WORK); put = lambda n, a: (a.tofile(d + '/' + n), d + '/' + n)[1]; json.dump(dict(points=put('p', points.astype('<f4')), uv=put('u', uv.astype('<f4')), jobs=[dict(index=put(f'i{k}', t.astype('<u4').ravel()), share=w / len(t), keep=put(f'k{k}', keep.astype('u1')), out=f'{d}/o{k}') for k, (t, w, keep) in enumerate(jobs)]), open(d + '/job', 'w'))
    print(subprocess.run(['node', HERE + '/kin_lod.mjs', d + '/job'], check=True, capture_output=True, text=True).stdout.strip()); return [np.fromfile(f'{d}/o{k}', '<u4').reshape(-1, 3).astype(int) for k in range(len(jobs))]
def plates():
    """nails, millimetres inside the edge, and the way along them"""
    d, a = H.nails(RAW, J); return S1 @ d[IDS], S1 @ a[IDS]
def regions(P, N):
    d, along = plates(); w = np.zeros(N1)
    for S, D, sg in (('L_', '.L', 1), ('R_', '.R', -1)):
        h = own1('wrist' + D, *[b + D for b in WEIGHTS_ARM]); m = (h > .3) & (P[:, 0] * sg > 0); r = lambda n: REST[S + n]; A0 = unit(np.cross(r('Finger1') - r('Hand'), r('Finger4') - r('Hand'))) * sg; w = np.where(m, smooth(-.15, .45, -(N @ A0) * 1.) * smooth(.3, .8, h), w)
    foot = own1(*['foot' + q for q in ('.L', '.R')], *[t + q for t in TOES for q in ('.L', '.R')]); w = np.maximum(w, smooth(.2, .8, -N[:, 1]) * smooth(.4, .9, foot) * (P[:, 1] < .05)); return d, along, calm(w, 2, M1)
def corners():
    """the picture's place of every corner of the fine quads"""
    P0 = np.load(WORK + '/P.npz')['P'][:N0]; U, chart, left = layout(P0); at = {tuple(sorted(Q0[f])): i for i, f in enumerate(left)}; out = np.zeros((len(Q0), 4, 2)); ch = np.zeros(len(Q0), int); mine = np.zeros(len(Q0), bool); mine[left] = True; out[left] = U; ch[left] = chart
    for f in np.where(~mine)[0]:
        q = MIR0[Q0[f]]; i = at[tuple(sorted(q))]; g = Q0[left[i]].tolist(); out[f] = [U[i][g.index(v)] for v in q]; ch[f] = chart[i]
    c = out.mean(1); return np.concatenate([np.stack([out[:, a], (out[:, a] + out[:, (a + 1) % 4]) / 2, c, (out[:, a] + out[:, a - 1]) / 2], 1) for a in range(4)]), np.tile(ch, 4)
def main():
    P, r, tips = shaped(); np.savez(WORK + '/P.npz', P=P, r=r); N = C.normals(P, T1); N[r] = HN[RIM]; flesh = Flesh(P, N, r); names, joint, share_ = jointed(P, flesh.fit); shapes = flesh.rest(names, joint, share_); UQ, chart = corners(); nail, along, palm = regions(P, N); open_ = calm(C.sky(P, N, T1, k=64), 2, M1)
    l = np.linalg.norm(P[E1[:, 0]] - P[E1[:, 1]], axis=1); c = np.linalg.norm(N[E1[:, 0]] - N[E1[:, 1]], axis=1) / np.maximum(l, 2e-4); round_ = np.bincount(E1.ravel(), np.repeat(c, 2), N1) / np.bincount(E1.ravel(), minlength=N1); round_ = np.clip(np.sqrt(.003 * calm(round_, 2, M1)), .12, .95)
    # one point for each pair of place and picture; every quad cut along its shorter diagonal
    d = np.linalg.norm(P[Q1[:, 0]] - P[Q1[:, 2]], axis=1) > np.linalg.norm(P[Q1[:, 1]] - P[Q1[:, 3]], axis=1); I = np.where(d[:, None, None], [[0, 1, 3], [1, 2, 3]], [[0, 1, 2], [0, 2, 3]]); k = np.arange(len(Q1))[:, None, None]; tri = Q1[k, I].reshape(-1, 3); tuv = UQ[k, I].reshape(-1, 3, 2)
    key = np.c_[tri.ravel(), np.round(tuv.reshape(-1, 2) * 65535).astype(int)]; u, inv = np.unique(key, axis=0, return_inverse=True); at, uv, tri = u[:, 0], u[:, 1:] / 65535, inv.reshape(-1, 3)
    y, x = P[at, 1], np.abs(P[at, 0]); hidden = (y > .74) & (y < 1.25) & (x < .20); hand = own1(*[b + q for b in WEIGHTS_ARM for q in ('.L', '.R')])[at]; foot = own1(*[b + q for b in ['foot'] + TOES for q in ('.L', '.R')])[at]; edge = np.isin(at, r)
    # each region has its own share, its edge stands
    mean = lambda v: v[tri].mean(1); left_ = P[at][tri].mean(1)[:, 0] > 0; kind = np.where(mean(hidden * 1.) > .5, 0, np.where(mean(hand) > .5, np.where(left_, 5, 6), np.where(mean(foot) > .5, np.where(left_, 7, 8), np.where(mean(y) < 1, np.where(left_, 3, 4), np.where(left_, 1, 2)))))
    # The cloth measures his limbs on the near points (hero-cloth-solver.js, limbTables): another count here shifts its folds by centimetres, for better in one test and worse in the next. Not a number to tune tests with.
    want = dict(near=[1800, 4200, 4200, 3000, 3000, 8600, 8600, 4600, 4600], walk=[1000, 1500, 1500, 1200, 1200, 2300, 2300, 1300, 1300], far=[400, 420, 420, 340, 340, 380, 380, 240, 240]); jobs = [(tri[kind == k], n, edge) for name in want for k, n in enumerate(want[name])]
    made = reduced(P[at], uv, jobs); near, walk, far = (np.vstack(made[9 * i:9 * i + 9]) for i in range(3))
    # under the edge of his head goes a lip: no crack at the neck, whichever mesh of the head is drawn
    first = {}
    for i, a in enumerate(at): first.setdefault(int(a), i)
    m = len(r); inside = np.zeros((m, 3)); nb = {int(v): [] for v in r}
    for a, b in E1:
        for p, q in ((a, b), (b, a)):
            if int(p) in nb and int(q) not in nb: nb[int(p)].append(q)
    for i, v in enumerate(r): inside[i] = unit(P[v] - P[nb[int(v)]].mean(0)) if nb[int(v)] else 0
    inside[(inside ** 2).sum(1) < .5] = [0, 1, 0]
    for _ in range(4): inside = (inside + np.roll(inside, 1, 0) + np.roll(inside, -1, 0)) / 3
    lipP = P[r] + inside * .010 - HN[RIM] * .0025; e = np.array([first[int(v)] for v in r]); q = len(at) + np.arange(m); lip = np.vstack([np.c_[e, np.roll(e, -1), q], np.c_[np.roll(e, -1), np.roll(q, -1), q]]); g = np.cross(P[at][lip[:m, 1]] - P[at][lip[:m, 0]], lipP - P[at][lip[:m, 0]]); lip = lip if (g * HN[RIM]).sum() > 0 else lip[:, [0, 2, 1]]
    put = lambda a, b=None: np.concatenate([a[at], a[r] if b is None else b]); pos, nor, uv = put(P, lipP), put(N), np.vstack([uv, uv[e]]); tiers = dict(near=np.vstack([near, lip]), walk=np.vstack([walk, lip]), far=np.vstack([far, lip]))
    rank = np.full(len(pos), 9)
    for i, n in ((2, 'near'), (1, 'walk'), (0, 'far')): rank[np.unique(tiers[n])] = i
    order = np.argsort(rank, kind='stable'); order = order[rank[order] < 9]; new = np.full(len(pos), -1); new[order] = np.arange(len(order)); n = len(order); assert n < 65536; index, tell, start = [], [], 0; src = np.r_[at, r][order]
    for k in ('near', 'walk', 'far'): t = new[tiers[k]].astype('<u2'); index.append(t.ravel()); tell.append(dict(name=k, start=start, count=int(t.size), points=int(t.max() + 1), triangles=len(t))); start += t.size
    sw = np.round(share_[src] * 255).astype(int); sw[:, 0] += 255 - sw.sum(1); b8 = lambda a: np.round(np.clip(a, 0, 1) * 255).astype('u1'); look = np.stack([b8(open_[src]), b8(round_[src]), b8(.5 + nail[src] / 6), b8(palm[src])], 1)
    muscles, mid_, mway, mturn = slots(P, N, r); PULL_, TURN_ = .014, 1.; pack = lambda k: np.round(np.clip(np.c_[mturn[:, k] / TURN_, mway[:, k] / PULL_], -1, 1) * 127)[src].astype('i1')
    # flesh: which points (ascending, so that a lighter mesh takes the first of them), and their moves, shape by shape
    at_, fp, fn, fl = [], [], [], []; begin = 0
    for sh in shapes:
        loc = np.full(len(P), -1); loc[sh['idx']] = np.arange(len(sh['idx'])); k = loc[src]; on = np.where((k >= 0) & (np.arange(n) < n))[0]; k = k[on]; most = np.abs(sh['p'][:, k]).max((0, 2)); on, k = on[most > 2e-4], k[most > 2e-4]; at_.append(on.astype('<u2')); fp.append(sh['p'][:, k].ravel()); fn.append(sh['n'][:, k].ravel())
        d = dict(name=sh['name'], joint=sh['joint'], at=begin, points=len(on), shapes=len(sh['poses']))
        if 'shoulder' in sh['name']: sg = 1 if sh['name'][0] == 'L' else -1; w_ = np.vstack([unit(REST[sh['name'][:2] + 'Forearm'] - REST[sh['name'][:2] + 'UpperArm']), [unit(np.array(v) * [sg, 1, 1.]) for v in sh['poses']]]); d |= dict(ways=np.round(w_, 4).tolist(), mix=np.round(M.rounds(w_), 5).tolist())
        else: d |= dict(bends=list(sh['poses']))
        fl.append(d); begin += len(on)
    FLESH_ = .12; fp, fn = np.concatenate(fp), np.concatenate(fn); assert np.abs(fp).max() < FLESH_, np.abs(fp).max(); print('flesh', [(d['name'], d['points']) for d in fl])
    meta = dict(flesh=fl, fleshScale=FLESH_, muscles=muscles, pull=PULL_, what='the body of Lykos below the neck; see pipeline/build_hero_body.py', points=n, scale=dict(position=1.6), joints=names, helpers=HELP, tiers=tell, rim=[int(v) for v in new[e]], lip=[int(v) for v in new[q]], sources='MakeHuman base mesh and targets (CC0), on the joints of Rocketbox man_a (MIT)')
    arrays = dict(position=B.i16(pos[order], 1.6), normal=B.i16(nor[order], 1), uv=np.round(uv[order] * 65535).astype('<u2'), index=np.concatenate(index), skinIndex=joint[src].astype('u1'), skinWeight=sw.astype('u1'), look=look, pullA=pack(0), pullB=pack(1), pullId=mid_[src].astype('u1'), fleshAt=np.concatenate(at_), fleshP=np.round(fp / FLESH_ * 32767).astype('<i2'), fleshN=np.round(np.clip(fn / 2, -1, 1) * 127).astype('i1'))
    np.savez(WORK + '/body.npz', P=P, N=N, T1=T1, Q1=Q1, UQ=UQ, chart=chart, nail=nail, along=along, palm=palm, open=open_, joint=joint, share=share_, src=src); B.pack(OUT, meta, arrays); print(OUT, round(os.path.getsize(OUT) / 1e6, 2), 'MB', n, 'points', [(t['name'], t['triangles'], t['points']) for t in tell])
if __name__ == '__main__': main()
