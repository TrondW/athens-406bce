# F085 · Mint bend shoulder clearance diagnostic

18 December 2026 UTC · `helium-south-road` (supporting diagnostic for `roads-f085/build`, owner `roads-survey`, critic `city-life` / [neighbourhood charter](CRITICS.md#neighbourhood), R-0039) · native revision `2642c8cc6fb36d3f2a77d8236e69215bb613ff7c7ffd8f3b175e5a9a7cdb9501`

This is a **read-only geometric and collision diagnostic**. It makes no claim, verdict, or edit to `src/`, `data/`, `pipeline/`, `tools/`, or any existing report.

[Annotated plan & cross-section](visuals/helium-mint-shoulder-20261218.png) · [diagnostic script](evidence/helium-mint-clearance.mjs) · [full 57-station JSON](evidence/helium-mint-clearance.json) · [prior build review](SOUTH-ROAD-BUILD.md) · [approved plan](SOUTH-ROAD-PLAN.md)

## Baseline verification (18 Dec 2026 UTC)

1. The six adjacent tests listed in [SOUTH-ROAD-BUILD.md](SOUTH-ROAD-BUILD.md) (`agora-drain-approaches`, `agora-quarters`, `agora-footfall`, `south-stoa`, `southern-roads`, `cart-motion`) passed **58 / 58** (`exit 0`).
2. `node docs/coordination/evidence/south-road-build.mjs` reproduced all 18 legs grounded (`air = 0`, `miss = null`), 8,931 trees, 6 moving ox carts, `cornerWear = 82`, `offset 2.40 m` max delta `6.46 mm` (`15` static hits, `4 / 4` controller frames), and `offset 2.60 m` max delta `206.45 mm` (`145` static hits, `27 / 53` controller frames).

### Current SHA-256 prefixes (16 hex) & drift since SOUTH-ROAD-BUILD.md

| File | Current SHA-256 | `SOUTH-ROAD-BUILD.md` | Status |
| --- | --- | --- | --- |
| `src/city/district-streets.js` | `da086c589e9d08d9` | `da086c589e9d08d9` | Match |
| `src/city/athens_roads.js` | `40863a5e57ac286d` | `40863a5e57ac286d` | Match |
| `src/arch/south-agora-terrace.js` | `29335b7824588c35` | `29335b7824588c35` | Match |
| `src/city/house-approaches.js` | `8af2f45d3ba9ca34` | `3c875e676e2cddf5` | **Shifted** |
| `src/arch/civic-courts.js` | `30a4bb6accc61f51` | `81f527697fac7b21` | **Shifted** |
| `src/data/monuments_406bce.js` | `65006a8f47a26b4f` | `ec5a086049edc451` | **Shifted** |
| `src/world/athens_flora.js` | `2227d1537094e8ff` | `a281015a7159098e` | **Shifted** |
| `src/city/areopagus-block.js` | `6e183f58a1c31555` | — | Reference |
| `src/core/walker_controller.js` | `0acd3ae9ed21c9ab` | — | Reference |
| `src/living/living_traffic.js` | `fccb36fd4a20c343` | — | Cart collider ref |

All four shifted files keep the Mint clearance and wear values identical to the prior review, but `roads-survey` and `city-life` should cite the current hashes when resubmitting/re-reviewing.

## Exact geometry across `x = −258` to `x = −230` (57 stations, 0.5 m step)

Signed lateral offset is positive **north** (toward the Agora / Mint / SE Fountain House) and negative **south** (uphill toward Areopagus). Full per-station table lives in [helium-mint-clearance.json](evidence/helium-mint-clearance.json).

- **Bend vertices inside window:** `v6 (−253, −263)`, `v7 (−236, −258.5)`, `v8 (−221.8, −258)`.
- **Closest Mint boundaries on segment 6–7** (projected along the segment normal):
  - **Collision plinth** (`monument:mint`, `courtObstacles` box): **`2.813528 m`** at axis **`(−247.2239, −261.4710)`**, segment station **`s = 5.975 m`**, full road station **`143.9253 m`**.
  - **Platform vertex** (`pairedGrounds.platform`): **`2.816230 m`** at `(−246.4898, −264.1899)`, `0.882 m` above local terrain (`y = 71.684`, `h = 70.802`).
  - **Terrace wall vertex** (`pairedGrounds.wall`): **`2.818225 m`** at `(−246.4995, −264.1946)`, `0.239 m` above local terrain.
  - **Recessed court wall** (`civicCourt.parts.wall`): **`3.350711 m`** at `(−246.4310, −264.7273)` — set **`0.537 m`** back from the plinth toe.
- **Why the plinth triggers collision:** `colliderMinY = 67.100 m`, `colliderMaxY = 71.494 m`. Axis `feetY = 71.173 m`, so the plinth rises **`0.321 m`** above the road axis (exceeding the `0.20 m` step tolerance in `resolveCapsule`).
- **Extent of intrusion into nominal `±3.0 m` road:** Only **~1.1 m** long (`x ≈ −247.22` to `−246.31`). By `x = −247.5` the Mint sits at `4.163 m`; by `x = −246.0` it sits at `3.063 m`.
- **SE Fountain House** (`monument:se_fountain_house`): `7.115 m` to `7.907 m` north across `x = −258 .. −250` (never enters the nominal road).
- **Opposite (south) edge:** Open beyond **`15 m`** at 56 of 57 stations. The only collider detected within 15 m south is a single **`tree` at `x = −235.5`, lateral `−5.079 m`**.
- **Terrain crossfall:** **`−12.6%` to `−8.9%`** (`−10.7%` at `x = −247.0`), sloping **downward northward** from Areopagus toward the Mint retaining plinth (south is uphill).
- **Isolated wear mask overrun (`drawApproaches`, raw G channel `0–255`, `0.5833 m` texel):** Because the lane brush uses radius `width × (0.77 ± 0.072) = 4.19–5.05 m`, the isolated `south_road` wear field extends **`3.80–5.14 m` north** and **`3.86–5.20 m` south** across the bend — **`1.4–2.2 m` beyond the Mint plinth toe**. At the Mint corner it reads **`82/255`**; at the deepest `+2.60 m` / `+2.40 m` contacts it reads **`113/255`**; on the nominal `+3.00 m` line at `x = −247.0` it still reads **`70/255`**.

### Selected station profile

| `x` (m) | Seg | Axis `y` (m) | Crossfall | North limit (tag) | South limit | Wear A / N2.6 / N3.0 / S2.6 | Wear N0 / S0 (m) | Safe N (`0.42`/`0.50`) | Nominal W (m) |
| ---: | :---: | ---: | ---: | ---: | ---: | :---: | :---: | :---: | ---: |
| −258.0 | 5 | 69.94 | −12.6% | 7.115 (fountain) | <−15 | 183 / 99 / 56 / 84 | 4.64 / 4.80 | 6.70 / 6.62 | 6.00 |
| −253.0 | 6 | 70.60 | — | (bend `v6`) | <−15 | — | — | — | 6.00 |
| −247.5 | 6 | 71.09 | −10.9% | 4.163 (mint) | <−15 | 188 / 113 / 82 / 107 | 5.04 / 5.20 | 3.74 / 3.66 | 6.00 |
| −247.0 | 6 | 71.12 | −10.7% | **2.859** (mint) | <−15 | 185 / 101 / 70 / 111 | 4.56 / 5.08 | **2.44 / 2.36** | **5.86** |
| −246.5 | 6 | 71.16 | −10.5% | **2.961** (mint) | <−15 | 181 / 86 / 56 / 78 | 4.70 / 4.94 | **2.54 / 2.46** | **5.96** |
| −246.0 | 6 | 71.19 | −10.3% | 3.063 (mint) | <−15 | 180 / 86 / 70 / 79 | 4.84 / 4.80 | 2.64 / 2.56 | 6.00 |
| −236.0 | 6 | 71.75 | −8.9% | 5.327 (mint) | <−15 | 185 / 95 / 60 / 82 | 4.56 / 3.86 | 4.91 / 4.83 | 6.00 |
| −235.5 | 7 | 71.77 | — | (mint) | **−5.079** (tree) | — | — | — | 6.00 |
| −230.0 | 7 | 71.98 | −9.3% | 5.317 (mint) | <−15 | 187 / 82 / 47 / 75 | 4.62 / 4.12 | 4.90 / 4.82 | 6.00 |

## Sub-metre contact localization & clearance capacities

Static 5 mm scans along segment 6–7 (`[−253, −263] → [−236, −258.5]`):

| Line & radius | Hits | Contact span | Start axis `x` (`s`) | Peak axis `x` (`s`) | Peak overlap | End axis `x` (`s`) | Wear at start / peak / end |
| --- | ---: | ---: | --- | --- | ---: | --- | :---: |
| `+2.60 m`, `r = 0.42 m` | 291 | **1.450 m** | −247.572 (`5.615`) | −247.224 (`5.975`) | **0.20647 m** | −246.170 (`7.065`) | 113 / 113 / 86 |
| `+2.40 m`, `r = 0.42 m` | 29 | 0.140 m | −247.292 (`5.905`) | −247.224 (`5.975`) | 0.00647 m | −247.156 (`6.045`) | 113 / 113 / 113 |
| `+2.39 m`, `r = 0.42 m` | 0 | 0 | — | — | 0 | — | — |
| `+2.60 m`, `r = 0.50 m` | 392 | **1.955 m** | −247.659 (`5.525`) | −247.224 (`5.975`) | **0.28647 m** | −245.769 (`7.480`) | 82 / 113 / 70 |
| `+2.40 m`, `r = 0.50 m` | 154 | 0.765 m | −247.495 (`5.695`) | −247.224 (`5.975`) | 0.08647 m | −246.755 (`6.460`) | 113 / 113 / 101 |
| `+2.31 m`, `r = 0.50 m` | 0 | 0 | — | — | 0 | — | — |
| `−2.60 m`, `0.42` / `0.50` | 0 | 0 | — | — | 0 | — | — |

Dynamic `StreetWalkerController` replay at 60 Hz (stroll, `r = 0.42 m`):
- **Eastbound `+2.60 m`:** 27 contact frames; first `(−246.9060, −264.0699)` (frame 258, drift `6.3 mm`); peak drift **`206.43 mm`** at `(−246.6171, −263.7864)` (frame 283, lateral `2.3936 m`); last `(−246.5957, −263.7810)` (frame 284).
- **Westbound `+2.60 m`:** 53 contact frames; first `(−245.5177, −263.7062)` (frame 481, drift `2.7 mm`); peak drift **`206.47 mm`** at `(−246.6129, −263.7853)` (frame 532, lateral `2.3935 m`); last `(−246.6340, −263.7915)` (frame 533).
- **East/West `+2.40 m`:** 4 / 4 contact frames; peak drift **`6.46 / 6.47 mm`**.

**Ox-cart clearance estimate** (`src/living/living_traffic.js` collider `halfW = 0.94 m`, full width **`1.88 m`**, length `4.90 m`; `src/city/cart-routes.js` `HALF_TRACK = 0.88 m`, axle track `1.76 m`):
- Tightest usable nominal corridor width at `s = 5.975 m`: **`5.814 m`** (`2.814 + 3.000 m`); physical corridor to nearest south collider is **`≥ 7.89 m`** (and `> 17.8 m` directly opposite the pinch).
- **Cart + ordinary `0.42 m` walker (`2.72 m`):** passes cleanly (`+3.09 m` spare inside nominal width).
- **Cart + wide-load `0.50 m` walker (`2.88 m`):** passes cleanly (`+2.93 m` spare).
- **Two passing carts (`3.76 m`):** passes cleanly (`+2.05 m` spare).
- **Limit:** No ox-cart route in `CART_ROUTES` currently runs along `south_road`, and this diagnostic does not prove cart access over the western Great Drain or slope traction on the `16.9%` longitudinal grade elsewhere on `south_road`.

## Concrete geometric options for `roads-survey`

| Option | Change | Key numbers | Historical fit & tradeoff |
| --- | --- | --- | --- |
| **A — Narrowed eastern bend shoulder** | Keep Mint footing/collider; taper north road edge & wear locally around `s ≈ 5–7 m` | North half-width **`≤ 2.38 m`** (`0.42 m` safe) or **`≤ 2.30 m`** (`0.50 m` wide-load safe); total width `5.38 m` | Fits Thompson 1968 pp. 44–46, 56–58 (variable `5–10 m` gravel section, avg ~`6 m`). Needs per-station width support in `roadWidthAt` / ribbon builder + wear clip. |
| **B — Retain 6 m nominal + documented deflection** | Leave `district-streets.js` and Mint unchanged; document natural constriction | `206 mm` slide at `+2.60 m` (`6 mm` at `+2.40 m`), clear at `+2.39 m` (`+2.31 m` wide); `5.814 m` nominal pinch | Explicitly allowed by `SOUTH-ROAD-BUILD.md` if justified and demonstrated. Wear brush still paints `82–113/255` onto the corner; requires ground-level Chrome visual proof. |
| **C — Shift bend south (or wear brush only)** | Move `v6–v7` axis south by `0.21–0.29 m` (or `0.19 m` to put Mint toe at `3.00 m`) | South side open **`≥ 5.08 m`** (single tree at `x = −235.5`); `0.29 m` is **`2%`** of the `14 m` survey uncertainty | Clears Mint completely for both `0.42` & `0.50 m` walkers without hitting south obstacles, but edits `district-streets.js` (re-triggers plan/build review). **Shifting the wear brush alone hides contact and is discouraged unless paired with Option A.** |

## Limits & retest notes for `roads-survey` / `city-life`

- **Offline only:** Geometry, collision, and isolated raw wear mask (`drawApproaches` with `south_road` only, before material blending, terrain occlusion, or neighboring lanes). No Chrome ground-level capture, lighting check, or ambient people were run here.
- **No claim or verdict:** Task `roads-f085/build` remains `changes` under owner `roads-survey` and critic `city-life` (R-0039). Whichever option `roads-survey` selects, retest requires: (1) all 18 controller legs + 6 adjacent tests, (2) updated SHA-256 prefixes (noting the 4 drifted files above), (3) ground-level Chrome views of the Mint shoulder, closed house doors, planting, and lighting in both directions, keeping architecture and inhabited checks separate.

## Reproduce

```sh
node docs/coordination/evidence/helium-mint-clearance.mjs
node docs/coordination/evidence/south-road-build.mjs
node --test --test-concurrency=2 --test-reporter=dot test/agora-drain-approaches.test.mjs test/agora-quarters.test.mjs test/agora-footfall.test.mjs test/south-stoa.test.mjs test/southern-roads.test.mjs test/cart-motion.test.mjs
```
