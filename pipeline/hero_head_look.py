"""Clay pictures of generated/people/hero-head.bin: python3.11 pipeline/hero_head_look.py WHAT OUT.jpg
WHAT: rake (eight directions of light), turn (round the head), faces (expressions), parts (regions, hair directions), flat (texture layout), tiers"""
import json, struct, sys, os
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import clay as C
np.seterr(all='ignore')  # Accelerate's matmul raises flags that mean nothing
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(path=ROOT + '/generated/people/hero-head.bin'):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; m = json.loads(b[4:4 + n]); a = {k: np.frombuffer(b, '<' + t, c, 4 + n + at) for k, (at, c, t) in m['arrays'].items()}; return m, a
m, a = read(); P = a['position'].reshape(-1, 3) / 32767. * m['scale']['position']; N = a['normal'].reshape(-1, 3) / 32767.; UV = a['uv'].reshape(-1, 2) / 65535.; BV, BT = a['ballPosition'].reshape(-1, 3), a['ballIndex'].reshape(-1, 3).astype(int); O = np.array(m['origin'])
def tier(k): t = next(x for x in m['tiers'] if x['name'] == k); return a['index'][t['start']:t['start'] + t['count']].reshape(-1, 3).astype(int)
def pose(**face):
    p, n = P.copy(), N.copy()
    for s in m['shapes']:
        w = face.get(s['name'], 0) if 'between' not in s else 4 * face.get(s['between'], 0) * (1 - face.get(s['between'], 0))
        if w: r = slice(s['start'], s['start'] + s['count']); at = a['dAt'][r]; p[at] += w * a['dPos'].reshape(-1, 3)[r] / 32767. * m['scale']['shapes'][s['name']]; n[at] += w * a['dNor'].reshape(-1, 3)[r] / 32767. * 2
    return p, n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
def model(face={}, kind='near', look=(0, 0)):
    p, n = pose(**face); t = tier(kind); col = np.tile([.52, .50, .48], (len(p), 1)); V, T, K, NN = [p], [t], [col], [n]; at = len(p)
    for e in m['eyes']:
        Rz = C.turn(look[0], look[1], 0) * 1.; q = BV; r = np.hypot(q[:, 0], q[:, 1]); f = q[:, 2] > 0; k = np.full((len(q), 3), .66); k[f & (r < e['iris'] + 1e-4)] = .13; k[f & (r < e['pupil'] + 3e-4)] = .04; y, x = np.radians(look); M = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]]) @ np.array([[1, 0, 0], [0, np.cos(x), -np.sin(x)], [0, np.sin(x), np.cos(x)]]); v = q @ M.T + np.array(e['centre']) - O; V.append(v); T.append(BT + at); K.append(k); NN.append(C.normals(v, BT)); at += len(q)
    return np.vstack(V), np.vstack(T), np.vstack(K), np.vstack(NN)
def shot(mod, yaw=0, pitch=0, light=(.55, .55, .65), size=(420, 520), mid=(0, -.012, 0), high=.30, sky=None, far=2.6, colour=None, over=2, key=.62, fill=.30):
    v, t, k, n = mod; c = C.Camera(C.turn(yaw, pitch, 0), size[1] / high, np.array(size) / 2., size, far, np.array(mid)); return C.shade(c, v, t, n, light=light, colour=k if colour is None else colour, open_=sky, over=over, soft=5, key=key, fill=fill)[:, :, ::-1].copy()
def sky(mod): s = C.sky(mod[0], mod[3], mod[1], k=40); s[len(P):] = .65; return s
def label(im, s): cv2.putText(im, s, (8, 18), cv2.FONT_HERSHEY_SIMPLEX, .48, (40, 40, 40), 1, cv2.LINE_AA); return im
def grid(ims, w): h = [np.hstack(ims[i:i + w]) for i in range(0, len(ims), w)]; return np.vstack([np.pad(r, ((0, 0), (0, h[0].shape[1] - r.shape[1]), (0, 0)), constant_values=255) for r in h])
if __name__ == '__main__':
    what, out = sys.argv[1:3]; ims = []
    if what == 'rake':
        mod = model(); s = sky(mod)
        for yaw in (0, .75):
            for k in range(8): b = k * np.pi / 4; ims.append(label(shot(mod, yaw, light=(np.sin(b), np.cos(b), .28), sky=s, size=(400, 500), high=.26, fill=.20, key=.75), f'light from {["above", "above right", "right", "below right", "below", "below left", "left", "above left"][k]}'))
        im = grid(ims, 8 if len(sys.argv) > 3 else 4)
    elif what == 'turn':
        mod = model(); s = sky(mod); im = grid([label(shot(mod, np.radians(d), sky=s, high=.40, mid=(0, -.04, -.03)), f'{d} deg') for d in (0, 45, 90, 135, 180, 225, 270, 315)], 4)
    elif what == 'faces':
        names = sys.argv[3].split(',') if len(sys.argv) > 3 else [s['name'] for s in m['shapes'] if 'between' not in s]; combos = {'closeTalk': dict(jawOpen=.35, mouthClose=.0, mouthFunnel=.4), 'jawOpen+mouthClose': dict(jawOpen=1, mouthClose=1), 'smile': dict(mouthSmileLeft=1, mouthSmileRight=1, cheekSquintLeft=.6, cheekSquintRight=.6, eyeSquintLeft=.4, eyeSquintRight=.4), 'blink': dict(eyeBlinkLeft=1, eyeBlinkRight=1), 'half blink': dict(eyeBlinkLeft=.5, eyeBlinkRight=.5), 'angry': dict(browDownLeft=1, browDownRight=1, noseSneerLeft=.6, noseSneerRight=.6, mouthPressLeft=.7, mouthPressRight=.7)}; s0 = sky(model())
        combos['tongueOut'] = dict(tongueOut=1, jawOpen=.6)
        for nme in names: f = model(combos.get(nme, {nme: 1}), look=(0, 22 if 'LookDown' in nme else -20 if 'LookUp' in nme else 0)); ims.append(label(shot(f, .30, size=(300, 340), high=.20, mid=(0, -.035, .02), sky=np.maximum(sky(f), .22), over=1), nme))
        im = grid(ims, 9)
    elif what == 'tiers': im = grid([label(shot(model(kind=k), .5, high=.40, mid=(0, -.04, -.03)), f"{k} {next(t['triangles'] for t in m['tiers'] if t['name'] == k)}") for k in ('near', 'middle', 'light')], 3)
    elif what == 'parts':
        mod = model()
        for yaw in (0, .9, 1.6, 3.1):
            c = mod[2].copy()
            for k, col in zip(m['regions'], ([.10, .16, .5], [.10, .45, .20], [.5, .05, .4], [.55, .08, .06], [.6, .45, .05])): w = a[k][:, None] / 255.; c[:len(P)] = c[:len(P)] * (1 - .8 * w) + np.array(col) * .8 * w
            im = shot((mod[0], mod[1], c, mod[3]), yaw, size=(520, 640), high=.36, mid=(0, -.03, -.03)); cam = C.Camera(C.turn(yaw, 0, 0), 640 / .36, np.array((520, 640)) / 2., (520, 640), 2.6, np.array((0, -.03, -.03))); g = a['grow'].reshape(-1, 3) / 127.; q, e = cam.see(P), cam.see(P + g * .008); zb, _, _ = C.raster(cam.see(mod[0]), mod[1], 520, 640); hair = np.maximum(a['scalp'], np.maximum(a['beard'], a['brow'])) > 100
            for i in np.where(hair)[0][::3]:
                x, y = int(q[i, 0]), int(q[i, 1])
                if 0 <= x < 520 and 0 <= y < 640 and q[i, 2] < zb[y, x] + .003: cv2.line(im, (x, y), (int(e[i, 0]), int(e[i, 1])), (250, 250, 250), 1, cv2.LINE_AA)
            ims.append(im)
        im = grid(ims, 4)
    elif what == 'flat':
        im = np.full((1600, 1600, 3), 255, 'u1'); t = tier('middle'); q = np.c_[UV[:, 0], 1 - UV[:, 1]] * 1600; t = tier('near')
        for tri in t: cv2.polylines(im, [q[tri].astype(int)], True, (90, 60, 30), 1, cv2.LINE_AA)
    cv2.imwrite(out, im, [cv2.IMWRITE_JPEG_QUALITY, 90]); print(out, im.shape)
