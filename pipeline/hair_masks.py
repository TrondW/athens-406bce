"""Where hair grows on the photographed woman's head, down to her temples.

The mask that came with the head stops some way behind the hair in the
picture, so a strip of her own fair hair was tinted as skin and looked like
grey paint. The picture itself tells hair from skin: it is far darker than the
forehead. Run: python3.11 pipeline/hair_masks.py
"""
import io, json, struct
import numpy as np
from PIL import Image, ImageFilter
from build_cast import WEB, read_glb

OUT = 'generated/people/'
EYE = np.array([0., 1.6121, .0294])  # the middle between her eyes, metres


def head_picture(name):
    raw = open(WEB + name + '.glb', 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; j = json.loads(raw[20:20 + n]); data = raw[28 + n:]
    mat = next(m for m in j['materials'] if m['name'] == 'head')
    view = j['bufferViews'][j['images'][j['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']]
    at = view.get('byteOffset', 0)
    return Image.open(io.BytesIO(data[at:at + view['byteLength']])).convert('RGB')


def places(head, n):
    """The point of the head that each of n x n pixels of its map shows."""
    p, uv, t = head['p'], head['uv'], np.asarray(head['t']).reshape(-1, 3); P = np.full((n, n, 3), np.nan)
    for a, b, c in t:
        q = uv[[a, b, c]] * n - .5; lo = np.floor(q.min(0)).astype(int) - 1; hi = np.ceil(q.max(0)).astype(int) + 2
        y, x = np.mgrid[lo[1]:hi[1], lo[0]:hi[0]]; e1, e2 = q[1] - q[0], q[2] - q[0]; d = e1[0] * e2[1] - e1[1] * e2[0]
        if abs(d) < 1e-9: continue
        u = ((x - q[0, 0]) * e2[1] - (y - q[0, 1]) * e2[0]) / d; v = ((y - q[0, 1]) * e1[0] - (x - q[0, 0]) * e1[1]) / d
        s = (u >= -.1) & (v >= -.1) & (u + v <= 1.1) & (x >= 0) & (y >= 0) & (x < n) & (y < n)
        P[y[s], x[s]] = p[a] + u[s, None] * (p[b] - p[a]) + v[s, None] * (p[c] - p[a])
    return P


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def main():
    head = read_glb(WEB + 'woman_a.glb')[2]['head']; mask = np.asarray(Image.open(WEB + 'woman_a-hair.png').convert('RGB'), float) / 255; n = mask.shape[0]
    c = np.asarray(head_picture('woman_a').resize((n, n), Image.BOX), float) / 255
    c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) @ [.3, .6, .1]; e = places(head, n) - EYE; x, y, z = np.abs(e[..., 0]), e[..., 1], e[..., 2]
    skin = np.nanmedian(c[(x < .03) & (y > .035) & (y < .05) & (z > 0)])
    # From the brow's end round behind the ear, but not the ear with its dark hollows.
    v, u = np.mgrid[0:n, 0:n] / n; u = abs(u - .5)
    ear = smooth(u, .218, .228) * smooth(u, .306, .298) * smooth(v, .294, .302) * smooth(v, .430, .420)
    side = np.where(y > .040, smooth(x, .050, .058), smooth(x, .0615, .0650))  # below, the brow ends at 61 mm
    place = np.nan_to_num(side * np.maximum(smooth(y, -.026, .000), smooth(u, .296, .306) * smooth(y, -.055, -.035)) * (1 - ear))
    more = place * smooth(c / skin, .74, .40)
    out = mask.copy()
    for k in (0, 2): out[..., k] = np.maximum(mask[..., k], more)
    im = Image.fromarray((out * 255).round().astype('uint8')); im.save(OUT + 'woman_a-hair.png', optimize=True)
    print('woman_a-hair.png', n, 'skin', round(float(skin), 3), 'pixels won', int((more > mask[..., 0] + .5).sum()))


if __name__ == '__main__': main()
