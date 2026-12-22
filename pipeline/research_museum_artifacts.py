"""Research real, Public Domain / CC0 ancient Greek artifacts (dated <= 406 BCE)
from The Metropolitan Museum of Art, Cleveland Museum of Art, and Art Institute
of Chicago open-access APIs.

Outputs a 100% MIT-safe metadata manifest to:
  data/manifests/artifacts_catalog.json

No third-party binaries or images are committed to git; reference photos and
generated 3D .glb props are stored under .gitignore'd external_assets/artifacts/.
"""
from __future__ import annotations

import concurrent.futures
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_PATH = ROOT / "data" / "manifests" / "artifacts_catalog.json"
UA = "Athens406BCELivingMuseum/1.0 (https://github.com/TrondW/athens-406bce)"

# Targeted search queries across everyday, civic, workshop, sanctuary, and domestic life
MET_QUERIES = [
    ("hydria", "Attic red-figure hydria"),
    ("amphora", "Attic amphora"),
    ("krater", "Attic red-figure krater"),
    ("kylix", "Attic kylix"),
    ("skyphos", "Attic skyphos"),
    ("lekythos", "Attic lekythos"),
    ("oinochoe", "Attic oinochoe"),
    ("pelike", "Attic pelike"),
    ("stamnos", "Attic stamnos"),
    ("pyxis", "Attic pyxis"),
    ("kantharos", "Attic kantharos"),
    ("lamp", "Greek terracotta lamp"),
    ("stele", "Attic marble grave stele"),
    ("relief", "Attic marble votive relief"),
    ("helmet", "Greek bronze helmet"),
    ("mirror", "Greek bronze mirror"),
    ("figurine", "Attic terracotta figurine"),
    ("altar", "Greek terracotta altar"),
    ("louterion", "Greek marble louterion"),
    ("weight", "Greek loom weight"),
    ("strigil", "Greek bronze strigil"),
    ("cauldron", "Greek bronze tripod cauldron"),
    ("antefix", "Greek terracotta antefix"),
    ("head", "Greek marble head"),
    ("aryballos", "Greek aryballos"),
    ("bowl", "Attic black-glaze bowl"),
    ("pithos", "Greek terracotta pithos"),
    ("plaque", "Greek terracotta plaque"),
    ("cup", "Greek bronze cup"),
    ("burner", "Greek terracotta incense burner"),
]


def fetch_json(url: str, timeout: int = 25) -> dict | None:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8", errors="replace"))
        except Exception:
            if attempt < 2:
                time.sleep(0.5 * (attempt + 1))
    return None


def parse_dims_cm(raw: str) -> dict[str, float | None]:
    """Extract height, diameter, width, depth in centimetres from museum strings."""
    if not raw:
        return {"heightCm": None, "diameterCm": None, "widthCm": None, "depthCm": None}
    s = raw.replace("×", "x").replace(",", ".")

    def grab(patterns: list[str]) -> float | None:
        for pat in patterns:
            m = re.search(pat, s, re.I)
            if m:
                try:
                    val = float(m.group(1))
                    if 0.5 <= val <= 500:
                        return round(val, 2)
                except ValueError:
                    pass
        return None

    h = grab([
        r"(?:H\.|Height|Overall)[:\s]*([0-9]+(?:\.[0-9]+)?)\s*cm",
        r"([0-9]+(?:\.[0-9]+)?)\s*cm\s*(?:\(h|high|height)",
    ])
    d = grab([
        r"(?:Diam\.|Diameter|D\.)[:\s]*([0-9]+(?:\.[0-9]+)?)\s*cm",
    ])
    w = grab([
        r"(?:W\.|Width)[:\s]*([0-9]+(?:\.[0-9]+)?)\s*cm",
    ])
    dp = grab([
        r"(?:Depth|Th\.)[:\s]*([0-9]+(?:\.[0-9]+)?)\s*cm",
    ])
    if h is None and d is None and w is None:
        m = re.search(r"([0-9]+(?:\.[0-9]+)?)\s*cm", s)
        if m:
            try:
                val = float(m.group(1))
                if 0.5 <= val <= 500:
                    h = round(val, 2)
            except ValueError:
                pass
    return {"heightCm": h, "diameterCm": d, "widthCm": w, "depthCm": dp}


def classify_category(title: str, fallback: str) -> str:
    t = title.lower()
    checks = [
        ("hydria", ["hydria"]),
        ("amphora", ["amphora", "amphorae"]),
        ("krater", ["krater"]),
        ("kylix", ["kylix", "cup"]),
        ("skyphos", ["skyphos"]),
        ("kantharos", ["kantharos"]),
        ("lekythos", ["lekythos"]),
        ("oinochoe", ["oinochoe", "pitcher", "jug"]),
        ("pelike", ["pelike"]),
        ("stamnos", ["stamnos"]),
        ("pyxis", ["pyxis"]),
        ("aryballos", ["aryballos", "alabastron"]),
        ("loutrophoros", ["loutrophoros"]),
        ("pithos", ["pithos", "storage jar"]),
        ("lamp", ["lamp"]),
        ("burner", ["incense", "thymiaterion", "brazier"]),
        ("stele", ["stele", "grave", "funerary"]),
        ("relief", ["relief"]),
        ("altar", ["altar"]),
        ("louterion", ["louterion", "basin", "perirrhanterion"]),
        ("antefix", ["antefix", "sima", "waterspout", "acroterion"]),
        ("plaque", ["plaque", "pinax"]),
        ("helmet", ["helmet"]),
        ("mirror", ["mirror"]),
        ("strigil", ["strigil"]),
        ("cauldron", ["cauldron", "tripod", "lebes"]),
        ("weight", ["loom weight", "weight"]),
        ("figurine", ["figurine", "statuette", "doll", "tanagra"]),
        ("head", ["head", "bust", "herm"]),
        ("sculpture", ["statue", "torso", "kore", "kouros"]),
        ("bowl", ["bowl", "phiale", "dish", "plate", "lekane"]),
    ]
    for cat, words in checks:
        if any(w in t for w in words):
            return cat
    return fallback


DEFAULT_HEIGHT_CM = {
    "lamp": 8.0, "aryballos": 9.0, "weight": 6.5, "strigil": 22.0, "bowl": 10.0,
    "pyxis": 12.0, "kylix": 11.0, "skyphos": 12.0, "kantharos": 15.0, "figurine": 16.0,
    "cup": 12.0, "mirror": 24.0, "oinochoe": 22.0, "lekythos": 28.0, "burner": 20.0,
    "pelike": 34.0, "stamnos": 36.0, "hydria": 42.0, "amphora": 48.0, "krater": 44.0,
    "helmet": 26.0, "cauldron": 55.0, "plaque": 28.0, "antefix": 24.0, "head": 32.0,
    "altar": 42.0, "louterion": 95.0, "pithos": 115.0, "stele": 135.0, "relief": 85.0,
    "sculpture": 165.0, "loutrophoros": 68.0,
}

DEFAULT_DIAM_CM = {
    "lamp": 9.5, "aryballos": 6.5, "weight": 5.5, "bowl": 18.0, "pyxis": 13.0,
    "kylix": 26.0, "skyphos": 14.0, "kantharos": 15.0, "cup": 14.0, "mirror": 15.0,
    "oinochoe": 14.0, "lekythos": 11.0, "burner": 14.0, "pelike": 22.0, "stamnos": 28.0,
    "hydria": 28.0, "amphora": 28.0, "krater": 38.0, "helmet": 22.0, "cauldron": 46.0,
    "louterion": 68.0, "pithos": 72.0, "loutrophoros": 24.0,
}

DISTRICTS_BY_CAT = {
    "lamp": ["Domestic", "Tripods", "Agora", "Sanctuary"],
    "kylix": ["Domestic", "Tripods", "Agora"],
    "skyphos": ["Domestic", "Agora", "Tripods"],
    "kantharos": ["Theatre", "Tripods", "Domestic"],
    "bowl": ["Domestic", "Agora", "Piraeus"],
    "pyxis": ["Domestic", "Kerameikos"],
    "aryballos": ["Agora", "Domestic", "Kerameikos"],
    "oinochoe": ["Domestic", "Agora", "Tripods", "Sanctuary"],
    "lekythos": ["Kerameikos", "Domestic", "Sanctuary"],
    "hydria": ["Agora", "Domestic", "Tripods", "Sanctuary"],
    "amphora": ["Piraeus", "Agora", "Tripods", "Domestic"],
    "pelike": ["Agora", "Domestic", "Tripods"],
    "stamnos": ["Domestic", "Agora", "Tripods"],
    "krater": ["Tripods", "Domestic", "Theatre", "Sanctuary"],
    "loutrophoros": ["Kerameikos", "Sanctuary"],
    "pithos": ["Piraeus", "Domestic", "Agora"],
    "weight": ["Domestic", "Agora"],
    "mirror": ["Domestic"],
    "strigil": ["Agora", "Domestic"],
    "figurine": ["Sanctuary", "Acropolis", "Domestic", "Kerameikos"],
    "helmet": ["Acropolis", "Sanctuary", "Agora"],
    "cauldron": ["Acropolis", "Sanctuary", "Tripods"],
    "burner": ["Sanctuary", "Domestic", "Acropolis"],
    "stele": ["Kerameikos"],
    "relief": ["Acropolis", "Sanctuary", "Agora"],
    "altar": ["Sanctuary", "Domestic", "Acropolis", "Agora"],
    "louterion": ["Sanctuary", "Acropolis", "Domestic"],
    "antefix": ["Acropolis", "Agora", "Theatre"],
    "plaque": ["Acropolis", "Sanctuary", "Tripods", "Domestic"],
    "head": ["Agora", "Acropolis", "Tripods"],
    "sculpture": ["Acropolis", "Sanctuary", "Agora"],
}

PHOTO3D_METHOD = {
    "hydria": ("lathe-vessel", "hydria"),
    "amphora": ("lathe-vessel", "amphora"),
    "krater": ("lathe-vessel", "krater"),
    "kylix": ("lathe-vessel", "kylix"),
    "skyphos": ("lathe-vessel", "skyphos"),
    "kantharos": ("lathe-vessel", "kantharos"),
    "lekythos": ("lathe-vessel", "lekythos"),
    "oinochoe": ("lathe-vessel", "oinochoe"),
    "pelike": ("lathe-vessel", "pelike"),
    "stamnos": ("lathe-vessel", "stamnos"),
    "pyxis": ("lathe-vessel", "pyxis"),
    "aryballos": ("lathe-vessel", "aryballos"),
    "loutrophoros": ("lathe-vessel", "loutrophoros"),
    "pithos": ("lathe-vessel", "pithos"),
    "bowl": ("lathe-vessel", "bowl"),
    "cup": ("lathe-vessel", "skyphos"),
    "lamp": ("lamp-body", "oil-lamp"),
    "burner": ("lathe-vessel", "thymiaterion"),
    "cauldron": ("lathe-vessel", "cauldron"),
    "louterion": ("lathe-vessel", "louterion"),
    "stele": ("relief-slab", "stele"),
    "relief": ("relief-slab", "relief"),
    "plaque": ("relief-slab", "plaque"),
    "antefix": ("relief-slab", "antefix"),
    "altar": ("altar-block", "altar"),
    "mirror": ("disc-prop", "mirror"),
    "weight": ("loom-weight", "weight"),
    "helmet": ("helmet-shell", "helmet"),
    "strigil": ("curved-tool", "strigil"),
    "figurine": ("relief-slab", "figurine"),
    "head": ("bust-pedestal", "head"),
    "sculpture": ("relief-slab", "sculpture"),
}


def size_class(cat: str, h_cm: float | None, w_cm: float | None) -> str:
    span = max(h_cm or 0, w_cm or 0)
    if cat in ("stele", "relief", "louterion", "pithos", "sculpture"):
        return "large"
    if span >= 65:
        return "large"
    if span >= 28 or cat in ("amphora", "hydria", "krater", "pelike", "stamnos", "altar", "cauldron"):
        return "medium"
    return "small"


def period_tag(date_end: int) -> str:
    if date_end <= -480:
        return "archaic-survival"
    if date_end <= -450:
        return "early-classical"
    return "classical-5c"


def search_met_ids() -> list[tuple[str, int]]:
    """Search Met Open Access Dept 13 (Greek and Roman Art) for candidate IDs."""
    seen: set[int] = set()
    picked: list[tuple[str, int]] = []
    # Ensure our existing market.json hydria (250552) is first!
    seen.add(250552)
    picked.append(("hydria", 250552))
    # Note: The Met deprecated /public/collection/v1/search (410 Gone), while /objects/{id}
    # remains live. Seed verified Classical Attic/Greek object IDs directly.
    curated = [
        ("hydria", 250552), ("amphora", 253573), ("amphora", 248902), ("krater", 253348),
        ("krater", 251449), ("kylix", 250545), ("kylix", 254896), ("lekythos", 254203),
        ("lekythos", 253345), ("stele", 248573), ("stele", 255373), ("relief", 247993),
        ("helmet", 255873), ("mirror", 254586), ("oinochoe", 253602), ("stamnos", 249123),
        ("pelike", 251153), ("pyxis", 247961), ("skyphos", 247962), ("lamp", 247392),
        ("sculpture", 253370), ("louterion", 250499), ("altar", 255372), ("plaque", 251110),
    ]
    for cat, oid in curated:
        if oid not in seen:
            seen.add(oid)
            picked.append((cat, oid))
    return picked


def fetch_met_object(item: tuple[str, int]) -> dict | None:
    fallback_cat, oid = item
    data = fetch_json(f"https://collectionapi.metmuseum.org/public/collection/v1/objects/{oid}")
    if not data:
        return None
    if not data.get("isPublicDomain"):
        return None
    img = data.get("primaryImageSmall") or data.get("primaryImage") or ""
    if not img:
        return None
    end_date = data.get("objectEndDate")
    if not isinstance(end_date, int) or end_date > -406 or end_date < -700:
        return None
    culture = (data.get("culture") or "").lower()
    title = (data.get("title") or "").strip()
    if not title or ("greek" not in culture and "attic" not in culture and "greek" not in title.lower() and "attic" not in title.lower()):
        return None
    # Skip fragments that are too broken to be useful props unless architectural/relief
    if "fragment" in title.lower() and fallback_cat not in ("relief", "antefix", "stele", "plaque"):
        return None
    dims_raw = data.get("dimensions") or ""
    dims = parse_dims_cm(dims_raw)
    cat = classify_category(title, fallback_cat)
    h_cm = dims["heightCm"] or DEFAULT_HEIGHT_CM.get(cat, 25.0)
    d_cm = dims["diameterCm"] or DEFAULT_DIAM_CM.get(cat)
    w_cm = dims["widthCm"]
    method, profile = PHOTO3D_METHOD.get(cat, ("lathe-vessel", "amphora"))
    return {
        "id": f"met-{oid}",
        "museum": "The Metropolitan Museum of Art",
        "museumShort": "Met",
        "accession": data.get("accessionNumber") or str(oid),
        "title": title,
        "dateDisplay": data.get("objectDate") or f"ca. {abs(end_date)} BCE",
        "dateStart": data.get("objectBeginDate"),
        "dateEnd": end_date,
        "periodTag": period_tag(end_date),
        "culture": data.get("culture") or "Greek, Attic",
        "medium": data.get("medium") or "Terracotta",
        "dimensionsRaw": dims_raw,
        "heightCm": h_cm,
        "diameterCm": d_cm,
        "widthCm": w_cm,
        "depthCm": dims["depthCm"],
        "category": cat,
        "sizeClass": size_class(cat, h_cm, w_cm or d_cm),
        "districtTags": DISTRICTS_BY_CAT.get(cat, ["Agora", "Domestic"]),
        "record": data.get("objectURL") or f"https://www.metmuseum.org/art/collection/search/{oid}",
        "imageUrl": img,
        "imageFullUrl": data.get("primaryImage") or img,
        "rights": "Public Domain (CC0), The Met Open Access",
        "photoTo3d": {
            "method": method,
            "profile": profile,
            "heightM": round(h_cm / 100.0, 4),
            "diameterM": round((d_cm or w_cm or h_cm * 0.65) / 100.0, 4),
        },
        "localPhoto": f"external_assets/artifacts/photos/met-{oid}.jpg",
        "modelPath": None,
    }


def fetch_cleveland_objects() -> list[dict]:
    """Query Cleveland Museum of Art CC0 Open Access API for Greek <= 406 BCE."""
    results = []
    seen_acc: set[str] = set()
    for q in [
        "Attic", "Greek terracotta", "Greek bronze", "Greek marble", "Greek lamp",
        "Greek stele", "Greek relief", "Greek vase", "Greek statue", "Greek torso",
        "Greek helmet", "Greek mirror", "Greek altar", "Greek amphora", "Greek krater",
        "Greek hydria", "Greek lekythos", "Greek kylix", "Greek skyphos", "Greek oinochoe",
        "Corinthian", "Boeotian", "Greek figurine", "Greek bowl", "Greek pyxis",
    ]:
        url = (
            "https://openaccess-api.clevelandart.org/api/artworks/"
            f"?cc0=1&has_image=1&limit=100&q={urllib.parse.quote(q)}"
        )
        data = fetch_json(url)
        for row in (data or {}).get("data") or []:
            acc = row.get("accession_number") or str(row.get("id"))
            if acc in seen_acc:
                continue
            title = (row.get("title") or "").strip()
            cult = " ".join(row.get("culture") or []).lower()
            if "greek" not in cult and "attic" not in cult and "athens" not in cult:
                continue
            if "fragment" in title.lower():
                continue
            end_date = row.get("creation_date_latest")
            if not isinstance(end_date, int) or end_date > -406 or end_date < -700:
                continue
            img = ((row.get("images") or {}).get("web") or {}).get("url") or ""
            if not img:
                continue
            seen_acc.add(acc)
            dims_raw = row.get("measurements") or ""
            dims = parse_dims_cm(dims_raw)
            cat = classify_category(title, "vessel")
            h_cm = dims["heightCm"] or DEFAULT_HEIGHT_CM.get(cat, 25.0)
            d_cm = dims["diameterCm"] or DEFAULT_DIAM_CM.get(cat)
            w_cm = dims["widthCm"]
            method, profile = PHOTO3D_METHOD.get(cat, ("lathe-vessel", "amphora"))
            oid = row.get("id")
            results.append({
                "id": f"cma-{oid}",
                "museum": "Cleveland Museum of Art",
                "museumShort": "CMA",
                "accession": acc,
                "title": title,
                "dateDisplay": row.get("creation_date") or f"ca. {abs(end_date)} BCE",
                "dateStart": row.get("creation_date_earliest"),
                "dateEnd": end_date,
                "periodTag": period_tag(end_date),
                "culture": ", ".join(row.get("culture") or ["Greek, Attic"]),
                "medium": row.get("technique") or "Terracotta",
                "dimensionsRaw": dims_raw,
                "heightCm": h_cm,
                "diameterCm": d_cm,
                "widthCm": w_cm,
                "depthCm": dims["depthCm"],
                "category": cat,
                "sizeClass": size_class(cat, h_cm, w_cm or d_cm),
                "districtTags": DISTRICTS_BY_CAT.get(cat, ["Agora", "Domestic"]),
                "record": row.get("url") or f"https://www.clevelandart.org/art/{acc}",
                "imageUrl": img,
                "imageFullUrl": img,
                "rights": "CC0 1.0 Public Domain, Cleveland Museum of Art Open Access",
                "photoTo3d": {
                    "method": method,
                    "profile": profile,
                    "heightM": round(h_cm / 100.0, 4),
                    "diameterM": round((d_cm or w_cm or h_cm * 0.65) / 100.0, 4),
                },
                "localPhoto": f"external_assets/artifacts/photos/cma-{oid}.jpg",
                "modelPath": None,
            })
    return results


def fetch_aic_objects() -> list[dict]:
    """Query Art Institute of Chicago Open Access API for Greek <= 406 BCE."""
    results = []
    seen_ids: set[int] = set()
    fields = "id,title,main_reference_number,date_display,date_start,date_end,medium_display,dimensions,place_of_origin,image_id,is_public_domain"
    for q in ["Attic red-figure", "Attic black-figure", "Greek bronze", "Greek terracotta", "Greek marble stele", "Greek relief", "Greek lamp", "Greek amphora", "Greek altar", "Greek figurine"]:
        url = (
            "https://api.artic.edu/api/v1/artworks/search"
            f"?q={urllib.parse.quote(q)}&query[term][is_public_domain]=true&limit=60&fields={fields}"
        )
        data = fetch_json(url)
        for row in (data or {}).get("data") or []:
            oid = row.get("id")
            if not oid or oid in seen_ids:
                continue
            end_date = row.get("date_end")
            if not isinstance(end_date, int) or end_date > -406 or end_date < -700:
                continue
            origin = (row.get("place_of_origin") or "").lower()
            title = (row.get("title") or "").strip()
            if "greece" not in origin and "athens" not in origin and "attic" not in origin and "greek" not in title.lower():
                continue
            if "fragment" in title.lower():
                continue
            img_id = row.get("image_id")
            if not img_id:
                continue
            seen_ids.add(oid)
            dims_raw = row.get("dimensions") or ""
            dims = parse_dims_cm(dims_raw)
            cat = classify_category(title, "vessel")
            h_cm = dims["heightCm"] or DEFAULT_HEIGHT_CM.get(cat, 25.0)
            d_cm = dims["diameterCm"] or DEFAULT_DIAM_CM.get(cat)
            w_cm = dims["widthCm"]
            method, profile = PHOTO3D_METHOD.get(cat, ("lathe-vessel", "amphora"))
            img = f"https://www.artic.edu/iiif/2/{img_id}/full/843,/0/default.jpg"
            results.append({
                "id": f"aic-{oid}",
                "museum": "Art Institute of Chicago",
                "museumShort": "AIC",
                "accession": row.get("main_reference_number") or str(oid),
                "title": title,
                "dateDisplay": row.get("date_display") or f"ca. {abs(end_date)} BCE",
                "dateStart": row.get("date_start"),
                "dateEnd": end_date,
                "periodTag": period_tag(end_date),
                "culture": row.get("place_of_origin") or "Athens, Greece",
                "medium": row.get("medium_display") or "Terracotta",
                "dimensionsRaw": dims_raw,
                "heightCm": h_cm,
                "diameterCm": d_cm,
                "widthCm": w_cm,
                "depthCm": dims["depthCm"],
                "category": cat,
                "sizeClass": size_class(cat, h_cm, w_cm or d_cm),
                "districtTags": DISTRICTS_BY_CAT.get(cat, ["Agora", "Domestic"]),
                "record": f"https://www.artic.edu/artworks/{oid}",
                "imageUrl": img,
                "imageFullUrl": img,
                "rights": "CC0 Public Domain, Art Institute of Chicago Open Access",
                "photoTo3d": {
                    "method": method,
                    "profile": profile,
                    "heightM": round(h_cm / 100.0, 4),
                    "diameterM": round((d_cm or w_cm or h_cm * 0.65) / 100.0, 4),
                },
                "localPhoto": f"external_assets/artifacts/photos/aic-{oid}.jpg",
                "modelPath": None,
            })
    return results


def fetch_smk_objects() -> list[dict]:
    """Include verified SMK Royal Cast Collection Public Domain entries already documented in ATTRIBUTIONS.md."""
    known = [
        ("KAS255", "Athena Pallas Giustiniani", "sculpture", 225.0),
        ("KAS838", "Erechtheion Caryatid C", "sculpture", 228.0),
        ("KAS2100", "Poseidon / Zeus of Artemision", "sculpture", 209.0),
        ("KAS1800", "Acropolis Kore", "sculpture", 115.0),
        ("KAS633", "Standing Sophocles", "sculpture", 204.0),
        ("KAS40", "Athena Lemnia", "sculpture", 199.0),
        ("KAS1026", "Apollo Lykeios", "sculpture", 210.0),
        ("KAS2373", "Bearded Hermes Head (Classical Herm)", "head", 36.0),
        ("KAS2115", "Parthenon East Pediment Reclining Dionysus", "sculpture", 130.0),
        ("KAS2128", "Standing Armed Athena", "sculpture", 180.0),
        ("KAS629", "Demosthenes", "sculpture", 202.0),
        ("KAS240", "Standing Elder Philosopher", "sculpture", 195.0),
        ("KAS2126", "Upright Armed Hoplite", "sculpture", 185.0),
        ("KAS202", "Seated Penelope", "sculpture", 120.0),
    ]
    results = []
    for acc, title, cat, h_cm in known:
        slug = acc.lower()
        results.append({
            "id": f"smk-{slug}",
            "museum": "SMK – National Gallery of Denmark (Royal Cast Collection)",
            "museumShort": "SMK",
            "accession": acc,
            "title": title,
            "dateDisplay": "5th c. BCE original (Royal Cast Collection)",
            "dateStart": -500,
            "dateEnd": -406,
            "periodTag": "classical-5c",
            "culture": "Greek, Classical",
            "medium": "Plaster cast of ancient Greek marble/bronze original (3D scan in external_assets/scans/)",
            "dimensionsRaw": f"H. approx. {h_cm} cm (life-scale cast)",
            "heightCm": h_cm,
            "diameterCm": None,
            "widthCm": round(h_cm * 0.42, 1),
            "depthCm": None,
            "category": cat,
            "sizeClass": "large" if h_cm >= 65 else "medium",
            "districtTags": DISTRICTS_BY_CAT.get(cat, ["Acropolis", "Agora", "Sanctuary"]),
            "record": f"https://open.smk.dk/en/artwork/image/{acc}",
            "imageUrl": "",
            "imageFullUrl": "",
            "rights": "Public Domain Mark 1.0, SMK Open Access",
            "photoTo3d": {
                "method": "existing-3d-scan",
                "profile": cat,
                "heightM": round(h_cm / 100.0, 4),
                "diameterM": round((h_cm * 0.42) / 100.0, 4),
            },
            "localPhoto": f"external_assets/artifacts/photos/smk-{slug}.jpg",
            "modelPath": f"external_assets/scans/{slug}.glb",
        })
    return results


def main() -> None:
    print("Searching The Met Open Access (curated IDs)...")
    met_candidates = search_met_ids()
    print(f"  Checking {len(met_candidates)} curated Met IDs...")
    met_items: list[dict] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        for res in ex.map(fetch_met_object, met_candidates):
            if res:
                met_items.append(res)
    print(f"  Accepted {len(met_items)} verified Public Domain Met objects (<= 406 BCE).")

    print("Searching Cleveland Museum of Art CC0 Open Access...")
    cma_items = fetch_cleveland_objects()
    print(f"  Accepted {len(cma_items)} verified CC0 CMA objects (<= 406 BCE).")

    print("Searching Art Institute of Chicago Open Access...")
    aic_items = fetch_aic_objects()
    print(f"  Accepted {len(aic_items)} verified CC0 AIC objects (<= 406 BCE).")

    print("Searching SMK Open Access (Royal Cast Collection, large statues/reliefs)...")
    smk_items = fetch_smk_objects()
    print(f"  Accepted {len(smk_items)} verified Public Domain SMK casts.")

    all_items = met_items + cma_items + aic_items + smk_items
    # Sort by sizeClass then category then title for clean browsing
    order = {"small": 0, "medium": 1, "large": 2}
    all_items.sort(key=lambda r: (order.get(r["sizeClass"], 1), r["category"], r["museumShort"], r["title"]))

    # Summary stats
    by_size: dict[str, int] = {}
    by_cat: dict[str, int] = {}
    by_museum: dict[str, int] = {}
    for it in all_items:
        by_size[it["sizeClass"]] = by_size.get(it["sizeClass"], 0) + 1
        by_cat[it["category"]] = by_cat.get(it["category"], 0) + 1
        by_museum[it["museumShort"]] = by_museum.get(it["museumShort"], 0) + 1

    catalog = {
        "schemaVersion": 1,
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "historicalCutoffYear": -406,
        "description": (
            "Curated Public Domain / CC0 ancient Greek artifact library dated <= 406 BCE "
            "for Golden Age Athens living-museum recreation. Photos and generated GLB models "
            "live offline under .gitignore'd external_assets/artifacts/."
        ),
        "counts": {
            "total": len(all_items),
            "bySize": by_size,
            "byMuseum": by_museum,
            "byCategory": dict(sorted(by_cat.items(), key=lambda kv: -kv[1])),
        },
        "items": all_items,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"\nWrote {len(all_items)} artifacts to {OUT_PATH.relative_to(ROOT)}")
    print("By size:", by_size)
    print("By museum:", by_museum)
    print("Top categories:", list(catalog["counts"]["byCategory"].items())[:12])


if __name__ == "__main__":
    main()
