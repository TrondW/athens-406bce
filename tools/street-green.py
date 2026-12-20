#!/usr/bin/env python3
"""Measure visible green in the Athens street JPEGs. Requires Pillow and NumPy.

    python3 tools/street-green.py earlier latest --areas
    python3 tools/street-green.py earlier latest --views
    python3 tools/street-green.py earlier latest --json

Use names from out/street-review or paths to imported survey folders.
The foreground is the bottom 40% of each frame. The middle band spans
25–60% from the top and also catches climbing plants, paint and distant verges.
Both measure color, including shadows and reflections. Neither measures biomass.
"""

import argparse
from hashlib import sha256
from io import BytesIO
import json
import math
import re
import statistics
from collections import defaultdict
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image


ARCHIVE = Path(__file__).resolve().parent.parent / "out" / "street-review"


def survey(name):
    folder = Path(name)
    if not folder.is_dir():
        folder = ARCHIVE / name
    manifest = folder / "capture.json"
    data = json.loads(manifest.read_text())
    shots = {s["id"]: s for s in data["shots"]}
    if len(shots) != len(data["shots"]) or data.get("errors"):
        raise ValueError(f"Repeated IDs or capture errors in {manifest}")
    if data["expected"] != list(shots) or any(not re.fullmatch("[a-z0-9_-]+", k) for k in shots):
        raise ValueError(f"Incomplete or invalid capture in {manifest}")
    return folder.resolve(), data["hour"], shots


@lru_cache(maxsize=None)
def measure(path, digest):
    photo = path.read_bytes()
    if sha256(photo).hexdigest() != digest:
        raise ValueError(f"Changed since import: {path}")
    with Image.open(BytesIO(photo)) as image:
        rgb = np.asarray(image)
    height, width, channels = rgb.shape
    if channels != 3 or rgb.dtype != np.uint8:
        raise ValueError(f"Expected 8-bit RGB in {path}")
    # Signed differences avoid wrapping at 0 or 255.
    top, split = height // 4, height * 3 // 5
    red, green, blue = rgb[top:].astype(np.int16).transpose(2, 0, 1)
    mask = (green - red >= 3) & (green - blue >= 10)
    return (width, height), float(100 * mask[split-top:].mean()), float(100 * mask[:split-top].mean())


def category(name):
    if name == "shop":
        return "shop"
    if re.search(r"-q\d+$", name):
        return "extra heading"
    return "sector" if re.fullmatch(r"s\d+", name) else "road"


def summarize(rows):
    result = {"n": len(rows)}
    for key in ("foreground", "middle"):
        x = [r[key][0] for r in rows]
        y = [r[key][1] for r in rows]
        result[key] = {
            "mean_pct": [statistics.mean(x), statistics.mean(y)],
            "median_pct": [statistics.median(x), statistics.median(y)],
            "below_one_pct": [sum(v < 1 for v in x), sum(v < 1 for v in y)],
            "mean_change_pp": statistics.mean(y) - statistics.mean(x),
            "gained_one_pp": sum(b - a >= 1 for a, b in zip(x, y)),
            "lost_one_pp": sum(a - b >= 1 for a, b in zip(x, y)),
        }
    return result


def compare(base, trial):
    reference, hour, before = base
    current, trial_hour, after = trial
    if hour != trial_hour:
        raise ValueError(f"Different light hours {hour} and {trial_hour}, use a matched baseline")
    rows, moved = [], []
    groups, areas = defaultdict(list), defaultdict(list)
    for name, b in after.items():
        if name not in before:
            continue
        a = before[name]
        distance = math.dist([a[k] for k in "xyz"], [b[k] for k in "xyz"])
        if (not math.isfinite(distance) or distance > 0.01 or a["area"] != b["area"] or
                a["surface"] != b["surface"] or
                not all(abs(a[k]-b[k]) <= 1e-5 for k in ("yaw", "pitch"))):
            moved.append(name)
            continue
        sa, fa, ma = measure(reference / (name + ".jpg"), a["sha256"])
        sb, fb, mb = measure(current / (name + ".jpg"), b["sha256"])
        if sa != sb:
            raise ValueError(f"Image size changed for {name}")
        kind = category(name)
        row = dict(id=name, area=a["area"], kind=kind, shift_m=distance,
                   foreground=[fa, fb], middle=[ma, mb])
        rows.append(row)
        groups[kind].append(row)
        if kind in ("road", "sector"):
            areas[a["area"]].append(row)
    if not rows:
        raise ValueError("No matching camera views")
    return dict(baseline=str(reference), trial=str(current), hour=hour,
                baseline_n=len(before), trial_n=len(after), matched_n=len(rows),
                moved=moved, new_ids=sorted(after.keys() - before.keys()),
                groups={k: summarize(v) for k, v in groups.items()},
                areas={k: summarize(v) for k, v in sorted(areas.items())}, views=rows)


def display(report, args):
    print(f"{report['baseline']} -> {report['trial']} at hour {report['hour']}")
    print(f"{report['matched_n']} matched, {report['trial_n']} trial, {report['baseline_n']} baseline")
    for reason in ("moved", "new_ids"):
        if report[reason]:
            print(f"Excluded {reason}", *report[reason])
    print("Foreground green % before/after, change in percentage points. Middle band at right.")
    print(f"{'group':29}   n           mean         median      <1%    +1   -1       mid mean")
    for block in ([report["groups"], report["areas"]] if args.areas else [report["groups"]]):
        for key, group in block.items():
            f = group["foreground"]
            print(f"{key:29} {group['n']:3d} "
                  "%6.2f/%6.2f " % tuple(f["mean_pct"]) +
                  "%6.2f/%6.2f " % tuple(f["median_pct"]) +
                  "%3d/%3d " % tuple(f["below_one_pct"]) +
                  f"{f['gained_one_pp']:5} {f['lost_one_pp']:4} " +
                  "%6.2f/%6.2f" % tuple(group["middle"]["mean_pct"]))
    if args.views:
        print(f"{'view':35}    before    after    delta     mid before/after")
        for row in report["views"]:
            a, b = row["foreground"]
            print(f"{row['id']:35} {a:8.3f} {b:8.3f} {b-a:+8.3f}   " +
                  "%8.3f/%8.3f" % tuple(row["middle"]))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("before", help="Earlier street survey")
    parser.add_argument("after", help="Later street survey")
    parser.add_argument("--areas", action="store_true", help="Break down each road and district")
    parser.add_argument("--views", action="store_true", help="Include individual views")
    parser.add_argument("--json", action="store_true", help="Full results with [baseline, trial] pairs")
    args = parser.parse_args()
    try:
        report = compare(survey(args.before), survey(args.after))
    except (OSError, KeyError, ValueError, TypeError) as exc:
        parser.error(str(exc))
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        display(report, args)


if __name__ == "__main__":
    main()
