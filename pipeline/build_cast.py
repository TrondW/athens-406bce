"""Faces for the named people of the story.

Run: python3.11 pipeline/build_cast.py [head] [id ...]
(numpy 2.2 under Python 3.14 overwrites large arrays in the middle of a sum.)
Source: MakeHuman base mesh, shapes, skins, brows, lashes and teeth (CC0, in
external_assets/mpfb2). Only the head is used. Each face is a mix of shapes,
seated on the neck of a Rocketbox body so that every movement still fits.
Output: generated/cast/head.bin (what all faces share), <id>.bin, <id>.jpg.
The faces are inventions. Sokrates follows the ancient portrait type.
"""
import glob, gzip, json, os, struct, sys
import warnings
import numpy as np
import true_sums  # noqa: F401  stops where sums come out wrong
import scipy.sparse as sp
from scipy.ndimage import gaussian_filter
from PIL import Image
warnings.filterwarnings('ignore', message='.*matmul')  # Apple's BLAS cries wolf
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MH = ROOT + '/external_assets/mpfb2/unpacked/'
D = MH + 'mpfb2_src/mpfb2-2.0.18/src/mpfb/data/'
WEB, OUT = ROOT + '/external_assets/people-web/', ROOT + '/generated/cast/'
os.makedirs(OUT, exist_ok=True)
MORPHS = {'blink': ['eye-left-closure', 'eye-right-closure'], 'open': ['mouth-open'], 'smile': ['mouth-corner-puller'],
          'round': ['mouth-pursing'], 'worry': ['eyebrows-left-inner-up', 'eyebrows-right-inner-up'],
          'knit': ['eyebrows-left-down', 'eyebrows-right-down']}

both = lambda k, v: {f'eyes/l-{k}': v, f'eyes/r-{k}': v}
cheek = lambda k, v: {f'cheek/l-{k}': v, f'cheek/r-{k}': v}
ears = lambda k, v: {f'ears/l-{k}': v, f'ears/r-{k}': v}
# age in years; weight and muscle 0..1; hair and beard name the Rocketbox head whose locks are fitted.
CAST = {
 'mikon': dict(sex='male', age=9, weight=.25, skin=[('young_caucasian_male', 1)], brow='eyebrow004', hair='man_c', beard=None, size=.97,
   shape={'eyebrows/eyebrows-angle-up': 0.8, **ears('ear-wing-incr', .8), 'chin/chin-triangle': .3, 'nose/nose-point-up': .45, 'nose/nose-scale-vert-decr': .4, 'head/head-round': .35, **cheek('cheek-volume-incr', .3), **both('eye-scale-incr', .6)}),
 'zea-woman': dict(sex='female', age=47, weight=.15, skin=[('middleage_caucasian_female', .65), ('old_caucasian_female', .35)], brow='eyebrow010', hair='woman_a', beard=None, size=.985,
   shape={**cheek('cheek-volume-decr', .7), **cheek('cheek-bones-incr', .4), **both('eye-bag-incr', .6), 'head/head-oval': .4, 'nose/nose-scale-vert-incr': .3, 'nose/nose-hump-incr': .25, 'mouth/mouth-angles-down': .5, 'eyebrows/eyebrows-angle-up': .3}),
 'myrto': dict(sex='female', age=36, weight=.45, skin=[('middleage_caucasian_female', .6), ('young_caucasian_female', .4)], brow='eyebrow008', hair='woman_a', beard=None, size=1,
   shape={'head/head-oval': .55, 'head/head-square': .12, 'head/head-scale-horiz-decr': .35, **cheek('cheek-bones-incr', .45), 'nose/nose-greek-incr': .4, 'mouth/mouth-lowerlip-volume-incr': .5, 'mouth/mouth-scale-horiz-incr': .2, **both('eye-scale-incr', .35), 'eyebrows/eyebrows-angle-up': .45}),
 'philinna': dict(sex='female', age=52, weight=.8, skin=[('middleage_caucasian_female', .45), ('old_caucasian_female', .55)], brow='eyebrow002', hair='woman_a', beard=None, size=.985,
   shape={'head/head-round': .7, **cheek('cheek-volume-incr', .5), 'nose/nose-width3-incr': .5, 'nose/nose-point-up': .3, 'nose/nose-scale-vert-decr': .3, 'mouth/mouth-scale-horiz-incr': .5, 'mouth/mouth-laugh-lines-in': .6, 'chin/chin-height-decr': .3, 'eyebrows/eyebrows-angle-up': .7, 'eyebrows/eyebrows-trans-up': .4, **both('eye-scale-incr', .4)}),
 'clerk': dict(sex='male', age=51, weight=.7, skin=[('middleage_caucasian_male', .7), ('old_caucasian_male', .3)], brow='eyebrow011', hair='man_a', beard='man_a', size=1,
   shape={'eyebrows/eyebrows-angle-up': 0.7, 'head/head-fat-incr': .4, 'nose/nose-point-down': .5, 'nose/nose-scale-vert-incr': .35, **both('eye-height2-decr', .5), **both('eye-bag-incr', .5), 'mouth/mouth-upperlip-volume-decr': .5, 'chin/chin-prominent-decr': .4}),
 'pamphilos': dict(sex='male', age=64, weight=.2, skin=[('old_caucasian_male', .85), ('middleage_caucasian_male', .15)], brow='eyebrow009', hair='man_a', beard='man_a', size=1.02,
   shape={'head/head-rectangular': .5, 'head/head-scale-vert-incr': .5, 'head/head-scale-horiz-decr': .3, 'nose/nose-hump-incr': .6, 'nose/nose-scale-vert-incr': .5, 'nose/nose-width2-decr': .4, **cheek('cheek-bones-incr', .5), **cheek('cheek-volume-decr', .5), 'forehead/forehead-scale-vert-incr': .3, 'eyebrows/eyebrows-angle-down': .2}),
 'simias': dict(sex='male', age=46, weight=.75, muscle=.8, skin=[('middleage_caucasian_male', 1)], brow='eyebrow012', hair='man_c', beard='man_c', size=1.03,
   shape={'eyebrows/eyebrows-angle-up': 0.45, 'head/head-square': .7, 'nose/nose-width2-incr': .6, 'nose/nose-width3-incr': .6, 'nose/nose-compression-compress': .3, 'forehead/forehead-trans-backward': .3, 'eyebrows/eyebrows-trans-down': .6, 'eyebrows/eyebrows-trans-forward': .4, 'chin/chin-width-incr': .6, 'neck/neck-double-incr': .3}),
 'kerdon': dict(sex='male', age=30, weight=.2, muscle=.6, skin=[('young_caucasian_male', .6), ('middleage_caucasian_male', .4)], brow='eyebrow001', hair='man_c', beard='man_b', size=.99,
   shape={'eyebrows/eyebrows-angle-up': 0.4, 'head/head-triangular': .2, 'head/head-oval': .4, **cheek('cheek-volume-decr', .5), **cheek('cheek-bones-incr', .3), 'nose/nose-scale-depth-incr': .3, 'nose/nose-greek-incr': .4, **both('eye-scale-incr', .25), 'mouth/mouth-lowerlip-volume-incr': .3}),
 'sokrates': dict(sex='male', age=66, weight=.8, skin=[('old_caucasian_male', 1)], brow='eyebrow010', hair='man_a', beard='man_a', size=1.03,
   shape={'head/head-round': .8, 'nose/nose-point-up': .9, 'nose/nose-curve-concave': .7, 'nose/nose-width3-incr': 1, 'nose/nose-nostrils-width-incr': .7, 'nose/nose-scale-vert-decr': .5, **both('eye-push1-out', .4), **both('eye-trans-out', .2), 'mouth/mouth-lowerlip-volume-incr': .8, 'mouth/mouth-upperlip-volume-incr': .5, 'mouth/mouth-scale-horiz-incr': .4, 'forehead/forehead-nubian-incr': .5, 'forehead/forehead-scale-vert-incr': .5}),
}

# ------------------------------------------------------------ reading
def target(name):
    v = np.zeros((NV, 3))
    for line in gzip.open(f'{D}targets/{name}.target.gz', 'rt'):
        if line.strip() and line[0] != '#':
            i, *d = line.split(); v[int(i)] = [float(x) for x in d]
    return v

def read_obj(path):
    v, vt, faces, group = [], [], {}, None
    for line in open(path):
        k = line.split()
        if not k: continue
        if k[0] == 'v': v.append([float(x) for x in k[1:4]])
        elif k[0] == 'vt': vt.append([float(x) for x in k[1:3]])
        elif k[0] == 'g': group = k[1]
        elif k[0] == 'f': faces.setdefault(group, []).append([[int(a) - 1 for a in c.split('/')[:2]] for c in k[1:]])
    return np.array(v), np.array(vt), faces

def read_glb(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); data = b[28 + n:]
    size = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}; kind = {5126: 'f4', 5121: 'u1', 5123: 'u2', 5125: 'u4'}
    def get(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; w = size[a['type']]; t = np.dtype(kind[a['componentType']])
        at = v.get('byteOffset', 0) + a.get('byteOffset', 0); step = v.get('byteStride', t.itemsize * w)
        raw = np.frombuffer(data, 'u1', step * (a['count'] - 1) + t.itemsize * w, at)
        return np.lib.stride_tricks.as_strided(raw, (a['count'], t.itemsize * w), (step, 1)).copy().view(t).reshape(-1, w)
    skin = j['skins'][0]; names = [j['nodes'][i]['name'].replace('Bip01 ', '').replace('Bip01_', '').replace(' ', '_') for i in skin['joints']]
    bind = get(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); rest = {n: np.linalg.inv(m)[:3, 3] for n, m in zip(names, bind)}
    parts = {}
    for p in j['meshes'][0]['primitives']:
        a = p['attributes']; parts[j['materials'][p['material']]['name']] = dict(p=get(a['POSITION']).astype(float), n=get(a['NORMAL']).astype(float), uv=get(a['TEXCOORD_0']), j=get(a['JOINTS_0']), w=get(a['WEIGHTS_0']), t=get(p['indices']).reshape(-1, 3))
    return names, rest, parts

def cast_rays(origin, way, p, t, far=True):
    """Distance along each ray to the surface, and the triangle and weights there."""
    a, e, f = p[t[:, 0]], p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]
    best, tri, bary = np.full(len(way), np.nan), np.zeros(len(way), int), np.zeros((len(way), 2))
    for i, (o, d) in enumerate(zip(np.broadcast_to(origin, way.shape), way)):
        h = np.cross(d, f); det = np.einsum('ij,ij->i', e, h); ok = np.abs(det) > 1e-14; k = np.where(ok, 1 / np.where(ok, det, 1), 0)
        s = o - a; u = k * np.einsum('ij,ij->i', s, h); q = np.cross(s, e); v = k * (q @ d); r = k * np.einsum('ij,ij->i', f, q)
        ok &= (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (r > 1e-5)
        if ok.any():
            c = np.where(ok)[0]; m = c[np.argmax(r[c]) if far else np.argmin(r[c])]; best[i], tri[i], bary[i] = r[m], m, (u[m], v[m])
    return best, tri, bary

smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ------------------------------------------------------------ topology
BASE, UV, GROUPS = read_obj(D + '3dobjs/base.obj'); NV = len(BASE)
joint = {k[6:]: sorted({c[0] for f in v for c in f}) for k, v in GROUPS.items() if k.startswith('joint-')}
eyeball = {s: sorted({c[0] for f in GROUPS[f'helper-{s}-eye'] for c in f}) for s in 'lr'}
neck_y = BASE[joint['neck']].mean(0)[1]; low = neck_y - .75
faces = [f for f in GROUPS['body'] if min(BASE[c[0]][1] for c in f) > low and max(abs(BASE[c[0]][0]) for c in f) < 1.35]
head_ids = sorted({c[0] for f in faces for c in f}); local = {v: i for i, v in enumerate(head_ids)}
# The skin's own island; mouth and eye sockets keep a flat colour.
par = {}
def find(x):
    while par.setdefault(x, x) != x: par[x] = par[par[x]]; x = par[x]
    return x
for f in faces:
    for c in f[1:]: par[find(c[1])] = find(f[0][1])
isle = {}
for f in faces: isle.setdefault(find(f[0][1]), []).append(f)
main = max(isle, key=lambda k: len(isle[k])); throat = min(isle, key=lambda k: min(BASE[c[0]][1] for f in isle[k] for c in f))

def catmull(faces):
    """One Catmull-Clark step as a matrix on points, with split texture points beside it."""
    n, edges, F = len(head_ids), {}, [[local[c[0]] for c in f] for f in faces]
    for i, f in enumerate(F):
        for a, b in zip(f, f[1:] + f[:1]): edges.setdefault((min(a, b), max(a, b)), []).append(i)
    ei = {e: n + len(F) + k for k, e in enumerate(edges)}; rows = [{} for _ in range(n + len(F) + len(edges))]
    def add(r, src, k):
        for i, w in src.items(): rows[r][i] = rows[r].get(i, 0) + w * k
    fp = [{v: 1 / len(f) for v in f} for f in F]
    for i, s in enumerate(fp): add(n + i, s, 1)
    around, rim, spokes = [[] for _ in range(n)], [[] for _ in range(n)], [[] for _ in range(n)]
    for i, f in enumerate(F):
        for v in f: around[v].append(i)
    for (a, b), fs in edges.items():
        r = ei[a, b]
        if len(fs) == 2: add(r, {a: .25, b: .25}, 1); add(r, fp[fs[0]], .25); add(r, fp[fs[1]], .25)
        else: add(r, {a: .5, b: .5}, 1); rim[a].append(b); rim[b].append(a)
        spokes[a].append(b); spokes[b].append(a)
    for v in range(n):
        if len(rim[v]) == 2: add(v, {v: .75, rim[v][0]: .125, rim[v][1]: .125}, 1); continue
        if rim[v] or not around[v]: add(v, {v: 1}, 1); continue
        # (mean of faces + 2 * mean of edge middles + (k-3) * itself) / k
        k = len(around[v]); add(v, {v: (k - 3) / k + 1 / k}, 1)
        for o in spokes[v]: add(v, {o: 1 / k / k}, 1)
        for i in around[v]: add(v, fp[i], 1 / k / k)
    I, J, V = zip(*[(r, c, w) for r, d in enumerate(rows) for c, w in d.items()])
    S = sp.csr_matrix((V, (I, J)), (len(rows), n))
    corner, points, tris = {}, [], []
    def pt(p, uv):
        k = (p, kind, round(uv[0], 6), round(uv[1], 6))
        if k not in corner: corner[k] = len(points); points.append(k)
        return corner[k]
    for i, f in enumerate(faces):
        own = find(f[0][1]); kind = 0 if own == main else 2 if own == throat else 1; uv = [UV[c[1]] for c in f]; m = len(f); mid = sum(uv) / m
        e = lambda x, y: ei[min(F[i][x], F[i][y]), max(F[i][x], F[i][y])]
        for a in range(m):
            b, z = (a + 1) % m, (a - 1) % m
            q = [pt(F[i][a], uv[a]), pt(e(a, b), (uv[a] + uv[b]) / 2), pt(n + i, mid), pt(e(z, a), (uv[z] + uv[a]) / 2)]
            tris += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
    return S, np.array([p[0] for p in points]), np.array([p[2:] for p in points]), np.array([p[1] for p in points]), np.array(tris)
SUB, AT, SKIN_UV, KIND, TRIS = catmull(faces)  # KIND: 0 face, 1 inside of mouth and sockets, 2 neck; print('head', len(AT), 'points', len(TRIS), 'triangles')
assert np.allclose(SUB.sum(1), 1)
is_skin = KIND == 0; lo, hi = SKIN_UV[is_skin].min(0) - .002, SKIN_UV[is_skin].max(0) + .002; print('uv', lo, hi)

def fitted(folder, name):
    """MakeHuman's own rule for things worn on the skin: three points and an offset."""
    path = glob.glob(f'{MH}data/{folder}/{name}/*.mhclo')[0]; ref, scale, on, obj = [], {}, False, None
    for line in open(path):
        k = line.split()
        if not k or k[0].startswith('#'): continue
        if k[0] == 'obj_file': obj = k[1]
        elif k[0][1:] == '_scale': scale[k[0][0]] = (int(k[1]), int(k[2]), float(k[3]))
        elif k[0] == 'verts': on = True
        elif on and k[0].isdigit() and len(k) in (1, 9): ref.append(([int(k[0])] * 3, [1, 0, 0], [0, 0, 0]) if len(k) == 1 else ([int(x) for x in k[:3]], [float(x) for x in k[3:6]], [float(x) for x in k[6:]]))
        elif on: break
    _, uv, g = read_obj(os.path.dirname(path) + '/' + obj); fs = [f for v in g.values() for f in v]
    corner, pts, tris = {}, [], []
    for f in fs:
        q = []
        for a, b in f:
            if (a, b) not in corner: corner[a, b] = len(pts); pts.append((a, b))
            q.append(corner[a, b])
        for i in range(2, len(q)): tris.append([q[0], q[i - 1], q[i]])
    ids, w, off = (np.array(x) for x in zip(*ref)); a = np.array([p[0] for p in pts])
    png = glob.glob(os.path.dirname(path) + '/*.png')[0]
    def place(P, delta=False):
        v = np.einsum('ijk,ij->ik', P[ids], w)
        if not delta: v = v + off * [abs(P[scale[c][0]]['xyz'.index(c)] - P[scale[c][1]]['xyz'.index(c)]) / scale[c][2] for c in 'xyz']
        return v[a]
    return place, uv[[p[1] for p in pts]], np.array(tris), png

RB = {}
for n in ('man_a', 'man_b', 'man_c', 'woman_a'):
    names, rest, parts = read_glb(WEB + n + '.glb')
    p = np.vstack([parts['head']['p'], parts['body']['p']]); t = np.vstack([parts['head']['t'], parts['body']['t'] + len(parts['head']['p'])])
    RB[n] = dict(names=names, rest=rest, head=parts['head'], p=p, t=t, eye=(rest['LEye'] + rest['REye']) / 2, mask=np.asarray(Image.open(WEB + n + '-hair.png').convert('RGB')) / 255.)

def macro(c):
    g, a = c['sex'], c['age']
    W = {'baby': (10 - a) / 9, 'child': 1 - (10 - a) / 9} if a < 10 else {'child': (25 - a) / 15, 'young': (a - 10) / 15} if a < 25 else {'young': 1 - (a - 25) / 65, 'old': (a - 25) / 65}
    v = np.zeros((NV, 3)); w, m = c.get('weight', .5), c.get('muscle', .5)
    wl = {'minweight': max(0, 1 - 2 * w), 'averageweight': 1 - abs(2 * w - 1), 'maxweight': max(0, 2 * w - 1)}; ml = {'minmuscle': max(0, 1 - 2 * m), 'averagemuscle': 1 - abs(2 * m - 1), 'maxmuscle': max(0, 2 * m - 1)}
    for k, s in W.items():
        v += s * target(f'macrodetails/caucasian-{g}-{k}')
        for wn, ws in wl.items():
            for mn, ms in ml.items():
                if s * ws * ms > 0: v += s * ws * ms * target(f'macrodetails/universal-{g}-{k}-{mn}-{wn}')
    return v
morph = {k: sum(target('expression/units/caucasian/' + n) for n in l) for k, l in MORPHS.items()}
lash_place, lash_uv, lash_t, lash_png = fitted('eyelashes', 'eyelashes01'); teeth_place, teeth_uv, teeth_t, teeth_png = fitted('teeth', 'teeth_base')
print('lashes', len(lash_uv), 'teeth', len(teeth_uv))

def pack(path, meta, arrays):
    at, blob = 0, []; meta = {**meta, 'arrays': {}}
    for k, a in arrays.items():
        a = np.ascontiguousarray(a); raw = a.tobytes(); meta['arrays'][k] = [at, a.size, a.dtype.str[1:]]; raw += b'\0' * (-len(raw) % 4); blob.append(raw); at += len(raw)
    j = json.dumps(meta, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<I', len(j)) + j + b''.join(blob))
i16 = lambda v, s: np.round(np.clip(v / s, -1, 1) * 32767).astype('<i2')
def normals(p, t, at, n):
    f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); o = np.zeros((n, 3))
    for k in range(3): np.add.at(o, at[t[:, k]], f)
    return (o / np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-12))[at]
linear = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
step = lambda d: float(np.abs(d[head_ids]).max()) * 1.2

def shared():
    a = {'uv': np.where(is_skin[:, None], (SKIN_UV - lo) / (hi - lo), -KIND[:, None]).astype('<f4'),
         'lashIndex': lash_t.astype('<u2'), 'lashUv': lash_uv.astype('<f4'), 'teethIndex': teeth_t.astype('<u2')}
    tp = np.asarray(Image.open(teeth_png).convert('RGB')); h, w = tp.shape[:2]
    a['teethTone'] = tp[np.clip(((1 - teeth_uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((teeth_uv[:, 0] * w).astype(int), 0, w - 1)].astype('u1')
    scale = {}
    for k, d in morph.items():
        d = d * .1; s = scale[k] = step(d); a['m_' + k] = i16((SUB @ d[head_ids])[AT], s); a['l_' + k] = i16(lash_place(d, True), s); a['t_' + k] = i16(teeth_place(d, True), s)
    pack(OUT + 'head.bin', {'points': len(AT), 'scale': scale}, a)

def face(name):
    c = CAST[name]; P = BASE + macro(c)
    for k, s in c['shape'].items(): P = P + s * target(k)
    sex = 'woman_a' if c['sex'] == 'female' else 'man_a'; R = RB[sex]
    eyes = [P[joint[f'{s}-eye']].mean(0) for s in 'lr']; H = P[head_ids]
    # Child and grown-up heads are brought to one size here. The body's own scale makes the child small.
    face = H[(np.abs(H[:, 0]) < .12) & (H[:, 2] > eyes[0][2])]; chin = face[face[:, 1] > eyes[0][1] - 1.6][:, 1].min(); crown = H[:, 1].max()
    scale = c['size'] * .228 / (crown - chin)
    P = (P - (eyes[0] + eyes[1]) / 2) * scale + R['eye']
    neck, top = R['rest']['Neck'], R['rest']['Head']
    above = lambda p: p[:, 1] - neck[1] - .061 + .55 * (p[:, 2] - neck[2])
    # Seat the neck on the body's own, a hair outside it.
    H = P[head_ids]; h = above(H); near = np.where(h < .040)[0]; k = np.clip((H[near, 1] - neck[1]) / (top[1] - neck[1]), -.6, 1.2)[:, None]; axis = neck + (top - neck) * k
    way = H[near] - axis; way[:, 1] = 0; way /= np.linalg.norm(way, axis=1, keepdims=True); d, _, _ = cast_rays(axis, way, R['p'], R['t'])
    d = np.where(np.isnan(d) | (d > .16), np.linalg.norm((H[near] - axis)[:, [0, 2]], axis=1), d); s = 1 - smooth(.004, .040, h[near]); goal = axis + way * (d + .0007)[:, None]
    H[near] += (goal - H[near]) * s[:, None]; P[head_ids] = H
    v = (SUB @ H)[AT]; n = normals(v, TRIS, AT, SUB.shape[0]); hh = above(v)
    used = TRIS[(hh[TRIS] > -.020).all(1)]
    # Joints: the neck as the body has it, everything above on the head.
    q = R['head']; mixed = np.zeros((len(v), 3)); close = np.concatenate([np.argmin(((v[i:i + 500, None] - q['p'][None]) ** 2).sum(-1), 1) for i in range(0, len(v), 500)])
    kinds = {'Neck': 0, 'Spine2': 1, 'Spine1': 1, 'L_Clavicle': 1, 'R_Clavicle': 1}; which = np.array([kinds.get(x, 2) for x in R['names']])
    for a in range(4): mixed[np.arange(len(v)), which[q['j'][close, a]]] += q['w'][close, a]
    up = smooth(.012, .050, hh)[:, None]; mixed = mixed * (1 - up) + np.array([0, 0, 1]) * up; mixed /= mixed.sum(1, keepdims=True)
    # Where hair and beard grow, and how far this skull stands from the one the locks were cut for.
    grown = np.zeros((len(v), 2)); centre = R['eye'] + np.array([0, .012, -.088]); ga, gb = 40, 80; warp = {}
    th, ph = np.meshgrid((np.arange(ga) + .5) / ga * np.pi, (np.arange(gb) + .5) / gb * 2 * np.pi, indexing='ij'); rays = np.stack([np.sin(th) * np.sin(ph), np.cos(th), np.sin(th) * np.cos(ph)], -1).reshape(-1, 3)
    mine, _, _ = cast_rays(centre, rays, v, used); w = v - centre; w /= np.linalg.norm(w, axis=1, keepdims=True)
    for ch, donor in ((0, c['hair']), (1, c['beard'])):
        if not donor: continue
        S = RB[donor]; q, st = S['head']['p'] + (top - S['rest']['Head']), S['head']['t']  # as swapHead() seats it
        r, tri, b = cast_rays(centre, w, q, st); uv = S['head']['uv'][st[tri]]; uv = uv[:, 0] * (1 - b.sum(1))[:, None] + uv[:, 1] * b[:, :1] + uv[:, 2] * b[:, 1:]
        g = gaussian_filter(S['mask'][..., ch], 3); grown[:, ch] = np.where(np.isnan(r), 0, g[np.clip((uv[:, 1] * g.shape[0]).astype(int), 0, g.shape[0] - 1), np.clip((uv[:, 0] * g.shape[1]).astype(int), 0, g.shape[1] - 1)])
        r, _, _ = cast_rays(centre, rays, q, st); d = mine - r; ok = ~np.isnan(d); d = np.clip(np.where(ok, d, 0), -.03, .06).reshape(ga, gb); ok = ok.astype(float).reshape(ga, gb)
        blur = lambda x: gaussian_filter(x, 1.0, mode=['nearest', 'wrap']); warp['hairWarp' if ch == 0 else 'beardWarp'] = (blur(d * ok) / np.maximum(blur(ok), .05)).astype('<f4')
    seen = ~np.isnan(mine); assert seen.mean() > .8, 'the skull was not found'
    far = np.where(seen, mine, 0).reshape(ga, gb); seen = seen.astype(float).reshape(ga, gb); near_by = [gaussian_filter(x, 2.5, mode=['nearest', 'wrap']) for x in (far, seen)]
    warp['skull'] = np.where(seen > 0, far, near_by[0] / np.maximum(near_by[1], 1e-3)).astype('<f4')
    brow_place, buv, bt, bpng = fitted('eyebrows', c['brow'])
    # Skin picture: only the head's rectangle of the atlas.
    img = 0
    for skin, k in c['skin']: img = img + k * np.asarray(Image.open(glob.glob(f'{MH}data/skins/{skin}/*.png')[0]).convert('RGB').resize((2048, 2048), Image.LANCZOS), float)
    skin = img[np.clip(((1 - SKIN_UV[:, 1]) * 2048).astype(int), 0, 2047), np.clip((SKIN_UV[:, 0] * 2048).astype(int), 0, 2047)]
    x0, x1, y0, y1 = (int(round(k * 2048)) for k in (lo[0], hi[0], 1 - hi[1], 1 - lo[1])); img = np.pad(img, ((64, 64), (64, 64), (0, 0)), 'edge')[y0 + 64:y1 + 64, x0 + 64:x1 + 64]
    W, Hh = 768, 1408; pic = Image.fromarray(np.uint8(np.clip(img, 0, 255))).resize((W, Hh), Image.LANCZOS); pic.save(OUT + name + '.jpg', quality=90)
    # The colour of the cheeks, to be divided out.
    uv = (SKIN_UV - lo) / (hi - lo); e = v - R['eye']; sel = is_skin & (np.abs(np.abs(e[:, 0]) - .040) < .014) & (np.abs(e[:, 1] + .035) < .016) & (e[:, 2] > -.02)
    tone = linear(np.asarray(pic)[np.clip(((1 - uv[sel, 1]) * Hh).astype(int), 0, Hh - 1), np.clip((uv[sel, 0] * W).astype(int), 0, W - 1)] / 255.).mean(0)
    move = {'b_' + k: i16(brow_place(d * .1, True), step(d * .1)) for k, d in morph.items()}
    balls = [(P[joint[f'{s}-eye']].mean(0), P[eyeball[s]]) for s in 'lr']; o = R['eye']
    # Lashes in the left half, brows in the right. Only how much they cover is kept; the colour is the person's own.
    sheet = Image.new('L', (1024, 512)); [sheet.paste(Image.open(p).convert('RGBA').getchannel('A').resize((512, 512), Image.LANCZOS), (x, 0)) for p, x in ((lash_png, 0), (bpng, 512))]
    sheet.save(OUT + name + '-brow.png', optimize=True)
    pack(OUT + name + '.bin', {'id': name, 'sex': sex, 'origin': o.tolist(), 'centre': centre.tolist(), 'tone': tone.tolist(), 'warp': [ga, gb], 'hair': c['hair'], 'beard': c['beard'],
        'eyes': [[*ce.tolist(), float((b[:, 0].max() - b[:, 0].min()) / 2)] for ce, b in balls]},
        {'position': i16(v - o, .4), 'normal': i16(n, 1), 'joints': np.round(mixed * 255).astype('u1'), 'plain': skin.astype('u1'), 'grown': np.round(np.clip(grown, 0, 1) * 255).astype('u1'), 'index': used.astype('<u2'),
         'lash': i16(lash_place(P) - o, .4), 'teeth': i16(teeth_place(P) - o, .4), 'brow': i16(brow_place(P) - o, .4), 'browUv': buv.astype('<f4'), 'browIndex': bt.astype('<u2'), **move, **warp})
    print(name, 'scale', round(scale, 4), 'tone', tone.round(3), 'brow', len(buv), 'eyes', [np.round(b[0] - o, 4).tolist() for b in balls], os.path.getsize(OUT + name + '.bin') // 1024, 'KB')

if __name__ == '__main__':
    pick = sys.argv[1:] or ['head', *CAST]
    if 'head' in pick: shared()
    for n in pick:
        if n in CAST: face(n)
