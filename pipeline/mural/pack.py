"""Pictures into compressed sheets, and the list of them for the city (run by sheets.py).

A great board is cut into strips of its own, a sheet each; small pictures share
a sheet with a margin round each. src/data/paintings.js says where each lies.
Needs basisu (brew install basisu).
"""
import json, os, subprocess
import numpy as np, cv2
from body import CACHE

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')) + '/'
OUT, LIST, EDGE = ROOT + 'assets/paintings/', ROOT + 'src/data/paintings.js', 8


def ktx(name, im, quality=255):
    """im: float RGB 0..1 or 8 bit, sides a multiple of 4. Returns bytes on the card with mips, at half a byte a pixel."""
    if im.dtype != np.uint8: im = (im * 255 + np.random.default_rng(0).uniform(0, 1, im.shape)).clip(0, 255).astype(np.uint8)
    os.makedirs(OUT, exist_ok=True); png = CACHE + f'pack-{name}.png'; open(png, 'wb', buffering=0).write(cv2.imencode('.png', im[..., ::-1], [cv2.IMWRITE_PNG_COMPRESSION, 1])[1].tobytes())   # one write: the disk is shared
    subprocess.run(['basisu', png, '-max_threads', '4', '-ktx2', '-mipmap', '-mip_srgb', '-q', str(quality), '-comp_level', os.environ.get('COMP', '2'), '-output_file', OUT + name + '.ktx2'], check=True, stdout=subprocess.DEVNULL); os.remove(png); return round(im.shape[0] * im.shape[1] * .5 * 4 / 3)


def strips(name, im, metres, widest=2048):
    """One picture over several sheets, side by side. Each sheet runs a few pixels over its own part, so no seam shows."""
    H, W = im.shape[:2]; h = H // 4 * 4; n = -(-W // (widest - 12)); w = min(-(-(W // n + 10) // 4) * 4, W // 4 * 4); sheets, parts = {}, []; cut = [round(W * i / n) for i in range(n + 1)]
    for i in range(n):
        a = min(max(cut[i] - 4, 0), W - w); key = f'{name}-{i + 1}' if n > 1 else name; q = im[:h, a:a + w]; sheets[key] = dict(bytes=ktx(key, q), colour=mean(q))
        parts.append([key, r_((cut[i] - a) / w), 0, r_(min(1, (cut[i + 1] - a) / w)), 1, r_(cut[i] / W), r_(cut[i + 1] / W)])
    return sheets, {name: dict(w=metres[0], h=metres[1], parts=parts)}


r_ = lambda v: round(v, 6)
def mean(im): c = im.reshape(-1, 3)[::37].astype(float).mean(0) / (255 if im.dtype == np.uint8 else 1); return '#' + ''.join(f'{int(v * 255 + .5):02x}' for v in c)


def shelf(name, pictures, width=2048, px=None):
    """Small pictures in rows on one sheet. pictures: {name: (image, (w, h) metres)}."""
    rows, x, y, tall = {}, EDGE, EDGE, 0
    for k, (im, m) in sorted(pictures.items(), key=lambda q: -q[1][0].shape[0]):
        h, w = im.shape[:2]
        if x + w + EDGE > width: x = EDGE; y += tall + 2 * EDGE; tall = 0
        assert w + 2 * EDGE <= width, f'{k} is wider than its sheet'
        rows[k] = (x, y); x += w + 2 * EDGE; tall = max(tall, h)
    H = -(-(y + tall + EDGE) // 4) * 4; big = np.zeros((H, width, 3), np.float32); big[:] = .6
    for k, (x, y) in rows.items():
        im = pictures[k][0]; im = im.astype(np.float32) / 255 if im.dtype == np.uint8 else im; h, w = im.shape[:2]; p = cv2.copyMakeBorder(im, EDGE, EDGE, EDGE, EDGE, cv2.BORDER_REPLICATE); a, b = y - EDGE, x - EDGE; q = big[a:a + h + 2 * EDGE, b:b + w + 2 * EDGE]; q[:] = p[:q.shape[0], :q.shape[1]]
    used = sum(p[0].shape[0] * p[0].shape[1] for p in pictures.values()) / (H * width); print(f'{name}: {width} x {H}, {len(rows)} pictures, {used:.0%} used', flush=True)
    return {name: dict(bytes=ktx(name, big), colour=mean(big))}, {k: dict(w=pictures[k][1][0], h=pictures[k][1][1], parts=[[name, r_(x / width), r_(y / H), r_((x + pictures[k][0].shape[1]) / width), r_((y + pictures[k][0].shape[0]) / H), 0, 1]]) for k, (x, y) in rows.items()}


LITTLE = CACHE + 'little/'  # every picture small, for one sheet that shows them from afar and until their own sheets arrive


def keep_small(name, im, metres):
    os.makedirs(LITTLE, exist_ok=True); k = max(56, 26 / metres[1]); w, h = max(8, round(metres[0] * k)), max(8, round(metres[1] * k)); q = cv2.resize(im.astype(np.float32) * (1 / 255 if im.dtype == np.uint8 else 1), (w, h), interpolation=cv2.INTER_AREA); cv2.imwrite(LITTLE + name + '.png', (q[..., ::-1] * 255 + .5).clip(0, 255).astype(np.uint8))


def small(width=1024):
    old = _list(); pics = {}
    for k, v in old['pictures'].items():
        f = LITTLE + k + '.png'
        if os.path.exists(f): pics[k] = (cv2.imread(f)[..., ::-1], (v['w'], v['h']))
        else: print('no small copy of', k)
    global EDGE
    e, EDGE = EDGE, 4; s, p = shelf('small', pics, width); EDGE = e
    for k, v in old['pictures'].items(): v.pop('small', None); k in p and v.update(small=p[k]['parts'][0][1:5])
    old['small'] = s['small']; _write(old)


def _list():
    if not os.path.exists(LIST): return dict(sheets={}, pictures={})
    t = open(LIST).read(); return json.loads(t[t.index('{'):t.rindex('}') + 1])


def note(sheets, pictures):
    """Add to the list, leaving the rest of it as it was."""
    old = _list(); was = old['pictures']; old['pictures'] = {k: v for k, v in was.items() if not any(p[0] in sheets for p in v['parts'])}; old['sheets'].update(sheets)
    for k, v in pictures.items(): old['pictures'][k] = {**v, **({'small': was[k]['small']} if 'small' in was.get(k, {}) else {})}
    live = {p[0] for v in old['pictures'].values() for p in v['parts']}; old['sheets'] = {k: v for k, v in old['sheets'].items() if k in live}; _write(old)


def _write(old):
    L = lambda d: ',\n'.join(f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False, separators=(",", ":"))}' for k, v in sorted(d.items()))
    open(LIST, 'w').write('// Written by pipeline/mural/pack.py. Sheets: bytes on the card, middle colour.\n// Pictures: size in metres; parts: sheet, left, top, right, bottom, and from where to where across the picture;\n// small: left, top, right, bottom on the one sheet that holds them all at low size.\nexport default {"small":' + json.dumps(old.get('small'), separators=(',', ':')) + ',"sheets":{\n' + L(old['sheets']) + '\n},"pictures":{\n' + L(old['pictures']) + '\n}};\n')
