"""A drape as a picture in a second, on the clothed body, without the page: look.cpp draws it.

    python3.11 pipeline/cloth/look.py OUT.jpg NAME[+NAME][@frame] [views] [size]      NAME: $W/NAME.npz (hero_drape.py)

views: numbers of degrees (0 in front, 90 his left, 180 behind), with /pitch and :part (all, top, belt, hem, neck)
Never the body alone: without a tunic nothing is drawn.
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_drape import Body, W  # noqa: E402
HERE = os.path.dirname(os.path.abspath(__file__))
PART = dict(all=(.86, .92), top=(1.30, .32), belt=(1.02, .26), hem=(.52, .32), neck=(1.42, .17), hips=(.85, .34))
COLOUR = dict(sack=(.155, .085, .045), cream=(.68, .58, .44), madder=(.27, .045, .028))


def draw(out, meshes, views, size):
    f = W + 'look.in'; w, h = size
    with open(f, 'wb') as o:
        o.write(np.int32(len(meshes)).tobytes())
        for P, T, c in meshes: o.write(np.array([len(P), len(T)], '<i4').tobytes() + np.array(c, '<f4').tobytes() + np.asarray(P, '<f4').tobytes() + np.asarray(T, '<i4').tobytes())
        o.write(np.int32(len(views)).tobytes())
        for v in views:
            a, part = (v + ':all').split(':')[:2]; yaw, pitch = (a + '/0').split('/')[:2]; y, half = PART[part]; o.write(np.array([float(yaw), float(pitch), 0, y, 0, half], '<f4').tobytes())
        o.write(np.array([w, h], '<i4').tobytes())
    exe = W + 'look'; src = os.path.join(HERE, 'look.cpp')
    if not os.path.exists(exe) or os.path.getmtime(exe) < os.path.getmtime(src): subprocess.run(['clang++', '-O3', '-ffast-math', '-std=c++20', '-o', exe, src], check=True)
    subprocess.run(['taskpolicy', '-a', exe, f, f + '.ppm'], check=True); Image.open(f + '.ppm').save(out, quality=93); os.remove(f); os.remove(f + '.ppm')


def tile(sheets, out):
    """Pictures one below the other."""
    I = [Image.open(s) for s in sheets]; H = Image.new('RGB', (max(i.width for i in I), sum(i.height for i in I))); y = 0
    for i in I: H.paste(i, (0, y)); y += i.height
    H.save(out, quality=93)


if __name__ == '__main__':
    out, what = sys.argv[1:3]; views = (sys.argv[3] if len(sys.argv) > 3 else '0,-40,-90,180,90').split(','); size = [int(q) for q in (sys.argv[4] if len(sys.argv) > 4 else '420x900').split('x')]
    body = Body(); meshes = []; row = None; names = what.split('+')
    if not any(n.split('@')[0].split('-')[0] in ('sack', 'cream', 'work', 'fine', 'sea') for n in names): sys.exit('he is always dressed: name a tunic too')
    for n in names:
        n, _, k = n.partition('@'); d = np.load(W + n + '.npz'); X = d['frames'][int(k or -1)][d['to']]; T = d['tri'].astype(int); r = d["rows"][int(k or -1)]; row = r if row is None else row; meshes.append((X, T, COLOUR.get(n.split('-')[0], (.3, .3, .3))))
    A, B, k = int(row[0]), int(row[1]), float(row[2]); M = body.M; S = body.posed(A) * (1 - k) + body.posed(B) * k
    draw(out, [(S, body.T, (.42, .22, .13))] + meshes, views, size)
