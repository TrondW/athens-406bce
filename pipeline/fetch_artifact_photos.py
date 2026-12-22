"""Download Public Domain / CC0 museum reference photographs listed in
data/manifests/artifacts_catalog.json into .gitignore'd external_assets/artifacts/photos/.

Supports resume (skips existing files), parallel downloads, and writes a local
SHA-256 index to external_assets/artifacts/photos_index.json.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import hashlib
import json
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG_PATH = ROOT / "data" / "manifests" / "artifacts_catalog.json"
PHOTO_DIR = ROOT / "external_assets" / "artifacts" / "photos"
INDEX_PATH = ROOT / "external_assets" / "artifacts" / "photos_index.json"
UA = "Athens406BCELivingMuseum/1.0 (https://github.com/TrondW/athens-406bce)"


def download_one(item: dict) -> tuple[str, dict | None]:
    aid = item["id"]
    url = item.get("imageUrl") or ""
    dest = PHOTO_DIR / f"{aid}.jpg"
    if not url:
        return aid, None
    if dest.exists() and dest.stat().st_size > 1000:
        data = dest.read_bytes()
        return aid, {
            "file": str(dest.relative_to(ROOT)),
            "bytes": len(data),
            "sha256": hashlib.sha256(data).hexdigest(),
            "cached": True,
        }
    headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept": "image/avif,image/webp,image/apng,image/jpeg,*/*;q=0.8",
    }
    if "artic.edu" in url:
        headers["Referer"] = "https://www.artic.edu/"
    req = urllib.request.Request(url, headers=headers)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = resp.read()
            if len(data) > 500:
                dest.write_bytes(data)
                return aid, {
                    "file": str(dest.relative_to(ROOT)),
                    "bytes": len(data),
                    "sha256": hashlib.sha256(data).hexdigest(),
                    "cached": False,
                }
        except Exception:
            if attempt < 2:
                time.sleep(0.5 * (attempt + 1))
    return aid, None


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=0, help="Download at most N photos (0 = all)")
    parser.add_argument("--ids", nargs="*", help="Only download specific artifact IDs")
    parser.add_argument("--workers", type=int, default=8)
    args = parser.parse_args()

    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    items = catalog["items"]
    if args.ids:
        wanted = set(args.ids)
        items = [it for it in items if it["id"] in wanted]
    if args.limit > 0:
        items = items[: args.limit]

    PHOTO_DIR.mkdir(parents=True, exist_ok=True)
    index: dict[str, dict] = {}
    if INDEX_PATH.exists():
        index = json.loads(INDEX_PATH.read_text(encoding="utf-8"))

    ok = fail = cached = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
        for aid, info in ex.map(download_one, items):
            if info:
                index[aid] = info
                ok += 1
                if info["cached"]:
                    cached += 1
            else:
                fail += 1

    INDEX_PATH.write_text(json.dumps(index, indent=2) + "\n", encoding="utf-8")
    print(f"Downloaded/verified {ok} photos ({cached} cached, {fail} failed) -> {PHOTO_DIR.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
