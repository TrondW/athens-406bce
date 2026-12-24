"""Contact sheet of the figures as flat drawings, to judge the lines before laying them."""
import sys
import cv2
import numpy as np
import figures as F
from lay import KINDS, NAMES, Drawing

def flat(d, k=1):
    mean = np.array([[np.mean([int(c[i:i + 2], 16) for c in v]) for i in (1, 3, 5)] for v in KINDS.values()], np.uint8)
    im = mean[d.kind].copy()
    for pts, kind, size, closed in d.rows:
        q = np.round(d.px(pts) * 16).astype(np.int32)
        cv2.polylines(im, [q], closed, tuple(int(x) for x in mean[NAMES.index(kind)]), max(2, int(size * 500 * .8)), cv2.LINE_AA, 4)
    return im

if __name__ == '__main__' and sys.argv[2:3] == ['--floors']:
    from designs import DESIGNS
    for n in sys.argv[3:] or DESIGNS:
        d = DESIGNS[n](); im = flat(d); k = min(1, 1500 / im.shape[1])
        cv2.imwrite(sys.argv[1] + '/' + n + '.png', cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)[..., ::-1])
elif __name__ == '__main__':
    names = sys.argv[2:] or ['centaur', 'leopard', 'lion', 'griffin', 'stag', 'hound', 'hare', 'boar', 'cock', 'dolphin', 'seahorse', 'kantharos', 'sphinx', 'swan', 'snake']
    tiles = []
    for n in names:
        d = Drawing(1.1, .86)
        s = {'centaur': .46, 'seahorse': .52, 'cock': .72, 'kantharos': .8, 'sphinx': .62, 'snake': .62, 'swan': .75, 'hare': .8, 'dolphin': .75}.get(n, .62)
        at = {'centaur': (0, .16), 'seahorse': (.05, .16), 'kantharos': (0, .16), 'cock': (.06, .1), 'swan': (0, .12), 'griffin': (0, .08), 'stag': (0, .08)}.get(n, (0, 0))
        getattr(F, n)(F.Fig(d, at, s))
        tiles.append(flat(d))
    while len(tiles) % 4:
        tiles.append(tiles[0] * 0)
    cv2.imwrite(sys.argv[1], np.vstack([np.hstack(tiles[i:i + 4]) for i in range(0, len(tiles), 4)])[..., ::-1])
