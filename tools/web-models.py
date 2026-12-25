"""Packs the pictures inside .glb models for the web: python3.11 tools/web-models.py OUT ROOT < list of paths

Every picture gets the smallest form whose error stays out of sight. For a
relief picture that is the angle between the slopes before and after, for the
others the difference of the tones. The models themselves are not touched:
tools/dist.mjs asks for these copies when it builds the hosted game."""
import io, json, os, struct, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

FORMS = [('image/webp', 'WEBP', dict(quality=q, method=4)) for q in (86, 92, 96)] + \
        [('image/jpeg', 'JPEG', dict(quality=q, subsampling=0, optimize=True)) for q in (86, 90, 94)]


def slopes(picture):
    a = np.asarray(picture.convert('RGB')).astype(np.float32) / 127.5 - 1
    return a / np.maximum(np.linalg.norm(a, axis=2, keepdims=True), 1e-6)


def fits(kind, before, after):
    if kind == 'relief':
        e = np.degrees(np.arccos(np.clip((slopes(before) * slopes(after)).sum(2), -1, 1)))
        return e.mean() < 2.6 and np.percentile(e, 95) < 5.6
    mode = 'RGBA' if 'A' in before.mode else 'RGB'
    a, b = (np.asarray(p.convert(mode)).astype(np.float32) for p in (before, after))
    if mode == 'RGBA':  # What is clear has no tone.
        a, b = a * a[..., 3:] / 255, b * b[..., 3:] / 255
    return np.abs(a - b).mean() < 3.2


def smaller(data, kind):
    before = Image.open(io.BytesIO(data))
    before.load()
    if before.mode not in ('RGB', 'RGBA'):
        before = before.convert('RGBA' if 'transparency' in before.info or 'A' in before.mode else 'RGB')
    best = None
    for mime, form, how in FORMS:
        if form == 'JPEG' and before.mode == 'RGBA':
            continue
        file = io.BytesIO()
        before.save(file, form, **how)
        if (best is None or file.tell() < len(best[1])) and file.tell() < .9 * len(data) and fits(kind, before, Image.open(io.BytesIO(file.getvalue()))):
            best = (mime, file.getvalue())
    return best


def pack(data):
    length = struct.unpack('<I', data[12:16])[0]
    model, start = json.loads(data[20:20 + length]), 28 + length
    if data[start - 4:start] != b'BIN\0':
        return data
    relief = {m['normalTexture']['index'] for m in model.get('materials', []) if 'normalTexture' in m}
    reliefs = {model['textures'][t].get('source') for t in relief}
    views, new = model.get('bufferViews', []), {}
    for i, image in enumerate(model.get('images', [])):
        if 'bufferView' not in image:
            continue
        v = views[image['bufferView']]
        at = start + v.get('byteOffset', 0)
        found = smaller(data[at:at + v['byteLength']], 'relief' if i in reliefs else 'tone')
        if found:
            image['mimeType'], new[image['bufferView']] = found
            if found[0] == 'image/webp':
                for t in model['textures']:
                    if t.get('source') == i:
                        t.setdefault('extensions', {})['EXT_texture_webp'] = {'source': i}
                        for k in ('extensionsUsed', 'extensionsRequired'):
                            if 'EXT_texture_webp' not in model.setdefault(k, []):
                                model[k].append('EXT_texture_webp')
    if not new:
        return data
    body = bytearray()
    for i, v in enumerate(views):
        at = start + v.get('byteOffset', 0)
        part = new.get(i, data[at:at + v['byteLength']])
        body += b'\0' * (-len(body) % 8)
        v['byteOffset'], v['byteLength'] = len(body), len(part)
        body += part
    body += b'\0' * (-len(body) % 4)
    model['buffers'][0]['byteLength'] = len(body)
    head = json.dumps(model, separators=(',', ':'), ensure_ascii=False).encode()
    head += b' ' * (-len(head) % 4)
    return b'glTF' + struct.pack('<III', 2, 28 + len(head) + len(body), len(head)) + b'JSON' + head + struct.pack('<I', len(body)) + b'BIN\0' + body


def one(job):
    path, out, root = job
    with open(os.path.join(root, path), 'rb') as f:
        data = f.read()
    small = pack(data)
    to = os.path.join(out, path)
    os.makedirs(os.path.dirname(to), exist_ok=True)
    with open(to, 'wb') as f:
        f.write(small if len(small) < len(data) else data)
    return len(data), min(len(small), len(data))


if __name__ == '__main__':
    out, root = sys.argv[1:3]
    jobs = [(line.strip(), out, root) for line in sys.stdin if line.strip()]
    with ProcessPoolExecutor() as many:
        sizes = list(many.map(one, jobs))
    print(f'{len(jobs)} models: {sum(a for a, b in sizes) / 1e6:.1f} -> {sum(b for a, b in sizes) / 1e6:.1f} MB')
