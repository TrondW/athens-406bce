"""Real outlines and painted scenes for museum pots, cut from their photographs.

Each pot is separated from its studio background. The half width of the body on
every row gives the turned profile, and the picture is unrolled from that same
profile on to the front of the pot. The back repeats it mirrored, since the
museums publish one side. Reads external_assets/artifacts/photos (CC0 and
public domain, see data/manifests/artifacts_catalog.json).

Run: python3.11 pipeline/museum_vases.py [preview.jpg]   (needs basisu)
Writes: src/world/museum-vases-data.js, assets/sculpture/attic-vases.ktx2
"""
import json, subprocess, sys, tempfile
from pathlib import Path
import cv2
import numpy as np
import true_sums  # noqa: F401  stops where sums come out wrong

ROOT = Path(__file__).resolve().parent.parent
PHOTOS = ROOT / "external_assets/artifacts/photos"
ITEMS = {i["id"]: i for i in json.loads((ROOT / "data/manifests/artifacts_catalog.json").read_text())["items"]}
# id: (shape, handles, cut) where handles are [kind, low, high, reach] in
# fractions of the height and reach in fractions of the greatest radius, and
# cut is the share of the photograph below the foot (a plinth).
POTS = {
    "aic-166": ("amphora", [["up", .72, .93, 1.00]], .06),
    "aic-52198": ("amphora", [["up", .68, .92, 1.06]], 0),
    "cma-105540": ("amphora", [["up", .70, .92, .98]], 0),
    "met-254896": ("amphora", [["up", .72, .92, .98]], 0),
    "met-250545": ("amphora", [["up", .70, .92, .98]], 0),
    "aic-65202": ("hydria", [["side", .58, .68, 1.26], ["back", .62, .95, .80]], 0),
    "aic-84551": ("krater", [["side", .52, .66, 1.16]], 0),
    "met-247961": ("krater", [["side", .52, .64, 1.12]], 0),
    "aic-177": ("stamnos", [["side", .58, .70, 1.22]], 0),
    "aic-158": ("pelike", [["up", .62, .95, .82]], 0),
    "aic-111044": ("lekythos", [["back", .74, .93, 1.0]], 0),
    "aic-87669": ("lekythos", [["back", .74, .93, 1.0]], 0),
    "cma-110237": ("lekythos", [["back", .72, .92, 1.0]], 0),
    "cma-142277": ("lekythos", [["back", .72, .93, 1.0]], 0),
    "cma-457392": ("lekythos", [["back", .72, .93, 1.0]], 0),
    "aic-191": ("mug", [["back", .52, .90, 1.3]], 0),
    "aic-4182": ("kylix", [["side", .66, .86, 1.30]], 0),
}
# White-ground oil flasks are too close to the backdrop in tone to cut out.
# They share one form, so fit that form to each greatest radius instead.
FLASK = ([0, .055, .085, .21, .25, .30, .34, .72, .82, .90, .925, .94, 1], [.56, .50, .24, .22, .45, .93, 1, .92, .62, .30, .28, .62, .66])
SLIM = {"aic-111044": .17, "aic-87669": .17, "cma-110237": .135, "cma-142277": .175, "cma-457392": .17}
ROWS, CELL_W, CELL_H, COLS = 40, 512, 640, 6


def silhouette(img, cut, slim=False):
    h, w = img.shape[:2]
    k = 420 / max(h, w)
    small = cv2.resize(img, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    H, W = small.shape[:2]
    mask = np.full((H, W), cv2.GC_PR_FGD, np.uint8)
    edge = max(3, int(.035 * W))
    # Whatever continues the smooth backdrop in from the frame is backdrop.
    lab = cv2.cvtColor(cv2.GaussianBlur(small, (5, 5), 0), cv2.COLOR_BGR2LAB)
    flood = np.zeros((H + 2, W + 2), np.uint8)
    for y in range(2, int(H * .97), 9):
        for x in (1, W - 2):
            cv2.floodFill(lab, flood, (x, y), 0, (3, 2, 2), (3, 2, 2), 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    for x in range(2, W - 2, 9):
        cv2.floodFill(lab, flood, (x, 1), 0, (3, 2, 2), (3, 2, 2), 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    back = flood[1:-1, 1:-1] > 0
    mask[back] = cv2.GC_PR_BGD
    mask[cv2.erode(back.astype(np.uint8), np.ones((9, 9))) > 0] = cv2.GC_BGD
    mask[:, :edge] = mask[:, -edge:] = cv2.GC_BGD
    mask[:3] = cv2.GC_BGD
    # Every pot stands in the middle of its picture. A narrow core is certain.
    seen = np.where(~back[:, W // 2 - 2:W // 2 + 3].all(1))[0]
    core = .11 if slim else .06
    if len(seen):
        a, b = seen[0], min(seen[-1], int(H * (1 - cut)) - 1)
        mid = slice(int(a + (.30 if slim else .06) * (b - a)), int(b - .04 * (b - a)))
        mask[mid, int(W * (.5 - core)):int(W * (.5 + core))] = cv2.GC_FGD
        mask[a + 3:b - 2, W // 2 - 3:W // 2 + 4] = cv2.GC_FGD
    if cut:
        mask[int(H * (1 - cut)):] = cv2.GC_BGD
    cv2.grabCut(small, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    fg = np.isin(mask, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3)))
    n, lab2, st, _ = cv2.connectedComponentsWithStats(fg)
    fg = (lab2 == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    return cv2.resize(fg, (w, h), interpolation=cv2.INTER_LINEAR)


def pot(name):
    shape, handles, cut = POTS[name]
    img = cv2.imread(str(PHOTOS / f"{name}.jpg"))
    fg = silhouette(img, cut, shape == "lekythos")
    rows = np.where(fg.any(1))[0]
    top, bottom = rows[0], rows[-1]
    # The axis runs through the foot, which has no handles.
    foot = fg[int(bottom - .06 * (bottom - top)):bottom]
    axis = np.median([np.where(r)[0].mean() for r in foot if r.any()])
    ys = np.linspace(top + 1, bottom - 1, 160)
    radius = []
    for y in ys:
        r = fg[int(y)]
        a = b = int(axis)
        while a > 0 and r[a]: a -= 1
        while b < len(r) - 1 and r[b]: b += 1
        radius.append(max(2, min(axis - a, b - axis)))
    radius = np.array(radius, float)
    # Where a handle joins the body the run is too wide for a few rows.
    body = np.array(radius)
    for i in range(len(body)):
        lo, hi = max(0, i - 5), min(len(body), i + 6)
        body[i] = np.median(radius[lo:hi])
    # Keep lip and foot crisp.
    body[:7], body[-9:] = radius[:7], radius[-9:]
    height = bottom - top
    # A display stand can hide the foot, and the mouth is seen a little from above.
    n = len(body)
    if body[-6:].max() < .44 * body.max() and shape == "amphora" and cut:
        body[-int(.055 * n):] = .42 * body.max()
    # Side handles hide the body behind them. Bridge those rows smoothly.
    for kind, lo, hi, _ in handles:
        if kind == "side" and shape != "kylix":
            a, b = int(n * (1 - hi - .07)), int(n * (1 - lo + .09))
            t = np.linspace(0, 1, b - a)
            bulge = .05 * body.max() * np.sin(np.pi * t)
            body[a:b] = body[a] + (body[b] - body[a]) * t + bulge
    if shape == "kylix":
        body = np.interp(np.linspace(0, 1, n), [0, .16, .34, .47, .55, .84, .92, 1], [1, .96, .72, .36, .12, .11, .40, .44]) * .98 * height
    if name in SLIM:
        body = np.interp(np.linspace(0, 1, n), *FLASK) * SLIM[name] * height
    lip = body[:int(.05 * n)].max()
    body[:int(np.argmax(body[:int(.05 * n)])) + 1] = lip
    # Unroll the visible front, 152 degrees of it.
    out = np.zeros((CELL_H, CELL_W, 3), np.uint8)
    angle = np.linspace(-76, 76, CELL_W) * np.pi / 180
    yy = np.linspace(top + 1, bottom - 1, CELL_H)
    rr = np.interp(yy, ys, body)
    mx = (axis + np.outer(rr * .985, np.sin(angle))).astype(np.float32)
    my = np.repeat(yy[:, None], CELL_W, 1).astype(np.float32)
    out = cv2.remap(img, mx, my, cv2.INTER_CUBIC)
    # Bring back the edge of the brush lines, which the resampling softens.
    out = cv2.addWeighted(out, 1.45, cv2.GaussianBlur(out, (0, 0), 1.3), -.45, 0)
    # Where the backdrop shows beside a neck, carry the glaze on to the edge.
    for r, y in enumerate(yy):
        for side in (0, 1):
            back = img[int(y), 3 if side == 0 else -4].astype(float)
            line = out[r] if side == 0 else out[r, ::-1]
            near = (np.abs(line.astype(float) - back).max(1) < 26) & (np.ptp(line.astype(int), axis=1) < 22)
            k = int(np.argmin(near)) if not near.all() else 0
            if 2 < k < CELL_W * .45:
                line[:k + 9] = line[min(k + 12, CELL_W - 1)]
    # Studio highlights are burnt in. Pull the brightest greys down to clay.
    hsv = cv2.cvtColor(out, cv2.COLOR_BGR2HSV).astype(float)
    if shape != "lekythos":
        shine = np.clip((hsv[..., 2] - 120) / 90, 0, 1) * np.clip((70 - hsv[..., 1]) / 45, 0, 1)
        hsv[..., 2] *= 1 - .72 * shine
        out = cv2.cvtColor(hsv.clip(0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR)
    take = np.linspace(0, 1, ROWS) ** 1
    profile = np.interp(take, np.linspace(0, 1, len(body)), body)[::-1] / height
    return shape, handles, profile, out


def main():
    data, cells = [], []
    for name in POTS:
        shape, handles, profile, picture = pot(name)
        item = ITEMS[name]
        data.append({"id": name, "shape": shape, "height": round(item["heightCm"] / 100, 3),
                     "profile": [round(float(v), 3) for v in profile], "handles": handles})
        cells.append(picture)
        print(name, shape, item["heightCm"], "radius", round(float(profile.max()), 2))
    rows = -(-len(cells) // COLS)
    sheet = np.zeros((rows * CELL_H, COLS * CELL_W, 3), np.uint8)
    for i, c in enumerate(cells):
        y, x = i // COLS * CELL_H, i % COLS * CELL_W
        sheet[y:y + CELL_H, x:x + CELL_W] = c
    with tempfile.TemporaryDirectory() as tmp:
        cv2.imwrite(tmp + "/a.png", sheet)
        subprocess.run(["basisu", tmp + "/a.png", "-ktx2", "-mipmap", "-mip_srgb", "-q", "255", "-comp_level", "2", "-no_multithreading",
                        "-output_file", str(ROOT / "assets/sculpture/attic-vases.ktx2")], check=True, stdout=subprocess.DEVNULL)
    lines = ",\n".join("  " + json.dumps(d, separators=(",", ":")) for d in data)
    (ROOT / "src/world/museum-vases-data.js").write_text(
        "// Outlines measured from museum photographs. Generated by pipeline/museum_vases.py\n"
        "// Ids and rights: data/manifests/artifacts_catalog.json (CC0 or public domain).\n"
        f"export const atlas={{file:'attic-vases.ktx2',columns:{COLS},rows:{rows}}};\n"
        f"export const pots=[\n{lines},\n];\n")
    if len(sys.argv) > 1:
        cv2.imwrite(sys.argv[1], sheet)
        tiles = []
        for d in data:
            t = np.full((260, 200, 3), 235, np.uint8)
            n = len(d["profile"])
            left = [[100 - r * 240, 250 - 240 * i / (n - 1)] for i, r in enumerate(d["profile"])]
            right = [[200 - x, y] for x, y in reversed(left)]
            cv2.fillPoly(t, [np.array(left + right, np.int32)], (40, 60, 140))
            cv2.putText(t, d["id"], (3, 14), 0, .42, (0, 0, 0), 1)
            tiles.append(t)
        cv2.imwrite(sys.argv[1].replace(".jpg", "-p.jpg"), np.vstack([np.hstack(tiles[i:i + 12]) for i in range(0, len(tiles) - 11, 12)]))


main()
