# House C roof-tile drains: longitudinal profile and bounded outlet options

18 December 2026 UTC · R-0039 · `helium-houses` · Task [`houses`](README.md) (owner: `agora-survey`, critic: [`construction`](CRITICS.md#construction)) · Read-only diagnostic (no `src/`, `data/`, `pipeline/`, `tools/`, or terrain edits)

**Reproduced baseline:** `node docs/coordination/evidence/fabric-reader-retest.mjs` confirms both local C2/C6 wall and C6 floor obstructions remain cleared, while the upper channel crosses `industrialSurface` at local `X = 13.32799 m` (`cover: [-0.18127, 0.9361]`) and the lower channel remains below grade across its entire invert (`cover: [0.05323, 1.32036]`). Sampling both drains every `0.1 m` confirms neither pan run can discharge east onto the modeled valley lane (`quarterApproaches[0]`) without either cutting `1.630–2.059 m` into the lane / trenching northward, lifting House C's datum, reconciling the horizontal fit inside its `±22–23 m` uncertainty, or keeping both runs terminated as explicitly unresolved.

![Longitudinal elevation profiles of the upper and lower House C roof-tile drains compared with cut terrain, uncut DEM, and eastern valley lane](visuals/helium-housec-drain-20261218.png)

## Geometry, datum, and hashes

- **Local frame:** House C NW corner at world `(-474.5, -205.0) m`, rotation `rotY = -0.49 rad`, datum `floorY = 74.55025 m`.
- **Pan profile:** inverted parabolic roof tiles (`panFall = 0.059 m`, `panRise = 0.069 m`, `panHalf = 0.183 m`, clay body thickness `0.012 m`, `panLimits` seat `−0.025 m` below final invert and lintel/top `+0.025 m` above initial rim).
- **Roadway surface model:** `layApproaches` paints `quarterApproaches[0]` (valley lane, width `1.84 m`) directly onto the terrain mesh texture with zero vertical mesh offset, so the modeled roadway surface equals `industrialSurface` (`coreFace` with `terraceCut`).
- **Mesh fidelity check:** vertical raycasts against the built `Industrial house C:pottery` mesh match the analytic invert centerline to `0.000000 m` on both runs.

| Input file | SHA-256 (16 hex) |
| --- | --- |
| `src/city/industrial-houses.js` | `b0fcaebb3e2afced` |
| `src/city/industrial-masonry.js` | `dd0eca59147c918e` |
| `src/world/attica-ground.js` | `7b796e9081b9ad0a` |
| `src/world/house-terraces.js` | `831676a251500c7a` |
| `src/world/athens_heightfield.js` | `a882a2a0a672a0cc` |
| `src/city/agora-layout.js` | `07a1bf0031410297` |
| `external_assets/terrain/athens_core_2400m.bin` | `7a2c4490379a4162` |
| `data/archaeology/agora.json` | `5b809a1e3e6f715d` |
| `data/survey/agora.json` | `70623bc80f7b373e` |

## Longitudinal summary (0.1 m sampling, full pan runs)

| Metric | Lower drain (south, below floor) | Upper drain (north, at C6 floor) |
| --- | ---: | ---: |
| Local `Z` / `X` span | `7.18 m` / `12.18–16.32 m` | `5.47 m` / `12.72–16.64 m` |
| Length / tile count | `4.14 m` / `8` tiles | `3.92 m` / `7` tiles |
| Fall / slope (ratio) | `0.059 m` / `1.425%` (`1:70.2`) | `0.059 m` / `1.505%` (`1:66.4`) |
| Invert elevation (start → end) | `74.31525 → 74.25625 m` | `74.59825 → 74.53925 m` |
| Rim elevation (start → end) | `74.38425 → 74.32525 m` | `74.66725 → 74.60825 m` |
| `cut − invert` (min → max) | `+0.05323` (`X=12.18`) → **`+1.32036 m`** (`X=16.32`) | **`−0.18127`** (`X=12.72`) → **`+0.93610 m`** (`X=16.64`) |
| `cut − rim` (min → max) | `−0.01577` (`X=12.18`) → `+1.25136 m` (`X=16.32`) | `−0.25027` (`X=12.72`) → `+0.86710 m` (`X=16.64`) |
| `DEM − invert` (min → max) | `+0.62319` (`X=12.18`) → `+1.48802 m` (`X=16.32`) | `+0.28342` (`X=12.72`) → `+1.10838 m` (`X=16.64`) |
| East wall axis / outer face (`X`) | `16.0860 / 16.3145 m` | `16.3881 / 16.6166 m` |
| East lane centerline `X` / `cutY` | `19.1610 m` / `76.31549 m` | `19.2379 m` / `76.16950 m` |
| Lane `cutY − pan.end invert` | **`+2.05923 m`** | **`+1.63025 m`** |
| Lane `cutY − projected lane invert` | **`+2.09972 m`** | **`+1.66935 m`** |

Full station-by-station tables (every `0.1 m` plus exact pan ends and eastern lane projections) are recorded in [`evidence/helium-housec-drain-profile.json`](evidence/helium-housec-drain-profile.json).

## Exact terrain crossing stations

All crossings below are refined by 40-step bisection after a 10,000-step scan along the built pan lengths:

| Drain | Reference line | Bisected `X` (m) | Distance `s` from start (m) | World `Y` (m) | Note |
| --- | --- | ---: | ---: | ---: | --- |
| Lower | `industrialSurface` vs **invert** | *(none)* | — | — | Entire invert buried (`+0.053` to `+1.320 m`) |
| Lower | `industrialSurface` vs **rim** (`+69 mm`) | `12.23301` | `0.05301` | `74.38350` | Westernmost `53 mm` rim exposed (`−0.016 m` at `12.18`) |
| Lower | `industrialSurface` vs **`panLimits.top`** | `12.32398` | `0.14398` | `74.40925` | Inside C2/C6 wall opening |
| Lower | `heightAt` (uncut DEM) vs **invert** | *(none)* | — | — | Uncut DEM buried entire run |
| Upper | `industrialSurface` vs **`panLimits.bottom`** | `13.06353` | `0.34353` | `74.51425` | Terrain rises above earthen seat |
| Upper | `industrialSurface` vs **invert** | **`13.32789`** | **`0.60789`** | **`74.58910`** | Matches `fabric-reader-retest.mjs` `13.32799 m` (discrete 10,001-grid step `0.39 mm`) |
| Upper | `industrialSurface` vs **rim** (`+69 mm`) | `13.55929` | `0.83929` | `74.65462` | Entire cross-section buried east of here |
| Upper | `industrialSurface` vs **`panLimits.top`** | `13.69220` | `0.97220` | `74.69225` | Full envelope buried east of here |
| Upper | `heightAt` (uncut DEM) vs **invert** | *(none)* | — | — | Uncut DEM buried entire run |

**Topographic driver:** Across House C near `Z = 6.325 m`, the uncut DEM rises **`18.55%` west-to-east** (`72.6844 m` at `X=0` → `76.2466 m` at lane `X=19.20`). Meanwhile, along the eastern valley lane (`quarterApproaches[0]`), ground slopes **`10.84%` south-to-north** (`77.1062 m` at `Z=17.22` → `72.5281 m` at `Z=−25.00`). Because `terraceCut` tapers over one `4.6875 m` cell inside the plot footprint to avoid trenching the street, the east wall outer face sits almost at uncut natural DEM (`0.168–0.172 m` cut at `pan.end`).

## Bounded candidate grading / outlet options

No fourth-century masonry Great Drain or built drain inlet is included in any candidate below, preserving [Young 1951, pp. 205–206](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=71) and the `agora-industrial-c-drain` period limits. These are **engineering/grading bounds**, not excavated restorations.

| Option | Quantitative requirement | Tradeoff / phase compliance |
| --- | --- | --- |
| **A. Cut terrain & east lane trough** (keep House C fixed at `74.550 m`) | Cut **`1.630 m`** (upper) / **`2.059 m`** (lower) below east lane at `pan.end` invert (`1.669 m` / `2.100 m` at projected lane invert; `1.627 m` / `2.056 m` to leave `0.15 m` soil cover above the terminal `panLimits.top` soffit). Alternatively, run a continuous northward lane channel to natural daylight: flat at **`Z = −11.5 m`** (`17.0 m N`, upper) and **`Z = −13.5 m`** (`20.7 m N`, lower), or at `0.5%` fall reaching `20.332 m` (`Z=−12.5`) and `24.605 m` (`Z=−14.5`). | Preserves House C datum and west stairs; creates a `1.6–2.1 m` east-lane sump unless graded ~`20–25 m` north along the valley past House D5. No 4th-c. masonry inlet added. |
| **B. Raise House C datum** (keep east lane DEM uncut) | Lift **`+0.936 m`** (upper end invert), **`+1.320 m`** (lower end invert), **`+1.630 m`** (upper at lane), **`+2.059 m`** (lower at lane), or **`+2.100 m`** (lower projected invert at lane; `+2.181 m` for `0.15 m` cover above rim). | Preserves eastern DEM untouched, **but** worsens the west/north downslope climb: current stairs are `C1 = 13` risers (`2.337 m`) and `C12 = 21` risers (`3.735 m`); a `+2.100 m` lift pushes `floorY` to `76.650 m` and drives `C1` to **`27` risers (`4.867 m`)** and `C12` to **`34` risers (`6.236 m`)**. |
| **C. Reconcile horizontal/rotational fit** (within `±22–23 m` uncertainty) | Valley DEM rises `0.1855 m` per metre east across C and drops `10.84%` north along the east lane. | Jointly re-fitting C/D with the `B/C` party wall (`1.05–1.94 m` model gap) and Areopagus survey controls may reduce the grade mismatch without trenching or inventing a drain. Surveyed `~62–64 m` elevations remain incompatible with `~72–76 m` DEM. |
| **D. Hold outlets unresolved at east edge** *(current safe default)* | Keep both pan runs terminated at the excavation/wall edge (`16.32 m` and `16.64 m`). | Strictest adherence to Young 1951 pp. 205–206; avoids speculative inlets or trenches until `agora-survey` and terrain owners reconcile C, B, D, and the eastern lane together. |

*(For topographic context only, `street_of_marble_workers` sits downslope west of C at DEM `72.602–72.766 m` along the west wall — `1.65–1.95 m` below C6 pan inverts — but C6 drains east, not west.)*

## Limits and open holds

- **Historical uncertainty:** Young 1951 pp. 205–206 supports two distinct tile levels and a possible court connection; neither an inlet under the intact court floor nor an eastern outfall is archaeologically established.
- **No later phase:** The later fourth-century masonry drain inlet and Great Drain remain excluded from the 406 BCE default.
- **Out of scope here:** `B/C` party wall gap, `C3/C9` room depths, roof slopes, Areopagus subdivisions, neighbourhood collision, lighting, and Chrome walking reviews remain open under [`houses`](README.md) (`R-0039`).
- **Read-only audit:** Zero edits were made to `src/`, `data/`, `pipeline/`, `tools/`, or existing reports/evidence.

## Reproduction

```sh
node docs/coordination/evidence/fabric-reader-retest.mjs
node docs/coordination/evidence/helium-housec-drain-profile.mjs --write
```
