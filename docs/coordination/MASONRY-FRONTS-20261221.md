# Masonry Fronts — Close-Range P2 Audit (`masonry-fronts`)

- **Task:** `masonry-fronts` (P2, critic charter: `construction`)
- **Owner:** `helium-masonry` (zero edits to `D11` `auditor`-reserved files)
- **Date:** 2026-12-21
- **Revision:** `HEAD = 6e5ebd6` (`d41ddbf`, `dcdef6c`, `6e5ebd6` applied post-v1)
- **Capture conditions:** Live Chrome WebGL 2, `1440×810`, runtime `window.__ATHENS.getHour() = 16.5`, distance `~2.86 m` from doorway threshold, `fov = 48°`, **`0` console errors, `0` HTTP 404s**
- **Unit tests:** `test/house-socle.test.mjs` + `test/rafter-stock.test.mjs` — **`14/14` PASS** (`1.16 s`)

> **Correction after `frontcheck77` return ([frontcheck77.md](frontcheck77.md)):** The earlier `masonry-fronts-*-20261221.png` paths were inadvertently overwritten during subsequent `D15` (`084d7aa` / `d41ddbf` / `dcdef6c` / `6e5ebd6`) verification re-captures. Those original pre-D15 PNG bytes are no longer recoverable from disk. All eight current post-D15 captures below are stored at **unique, immutable `v2` paths** with full camera poses, runtime hour, and SHA-256 digests.

## 1. Fingerprinted `v2` Post-`D15` (`6e5ebd6`) Inventory — All 8 Bespoke Tripods Fronts

| Building ID | `floorY` (m) | Camera `pos` `[x, y, z]` | Target `tgt` `[x, y, z]` | Unique Frame (`1440×810`) | SHA-256 (prefix) | Status after `6e5ebd6` |
| --- | --- | --- | --- | --- | --- | --- |
| `choragos-house-south` | `95.310` | `[221.231, 96.460, 64.062]` | `[223.701, 96.560, 62.610]` | [masonry-fronts-v2-choragos-house-south-20261221.png](visuals/masonry-fronts-v2-choragos-house-south-20261221.png) | `291626f119a4` | Clean `OIK1` light fields (`choragos.bin`, `prize.bin`). Lintel top slightly cropped at `2.86 m`. |
| `house-of-nikias` | `96.136` | `[224.400, 97.286, 45.071]` | `[226.661, 97.386, 43.311]` | [masonry-fronts-v2-house-of-nikias-20261221.png](visuals/masonry-fronts-v2-house-of-nikias-20261221.png) | `891cda7a4e87` | Lintel soffit z-fighting **fixed** (`14 mm` drop); East cheek-wall coping **weathered** limestone. |
| `pottery-of-euphronios` | `96.737` | `[228.493, 97.887, 24.481]` | `[230.754, 97.987, 22.721]` | [masonry-fronts-v2-pottery-of-euphronios-20261221.png](visuals/masonry-fronts-v2-pottery-of-euphronios-20261221.png) | `ac05465e940a` | Lintel soffit clean; East cheek-wall coping **weathered** limestone. |
| `bakery-of-kriton` | `97.036` | `[231.741, 98.186, 3.086]` | `[233.967, 98.286, 1.282]` | [masonry-fronts-v2-bakery-of-kriton-20261221.png](visuals/masonry-fronts-v2-bakery-of-kriton-20261221.png) | `c64fab030ae2` | Lintel soffit z-fighting **fixed**; East cheek-wall coping **weathered** limestone. |
| `weavers-house` | `100.421` | `[218.610, 101.571, 23.516]` | `[216.346, 101.671, 25.272]` | [masonry-fronts-v2-weavers-house-20261221.png](visuals/masonry-fronts-v2-weavers-house-20261221.png) | `fa1b778e1f11` | Lintel soffit z-fighting **fixed**; West parapet coping/cap **weathered** limestone. |
| `tripods-kapeleion` | `101.064` | `[220.912, 102.214, 2.045]` | `[218.648, 102.314, 3.801]` | [masonry-fronts-v2-tripods-kapeleion-20261221.png](visuals/masonry-fronts-v2-tripods-kapeleion-20261221.png) | `f414a40fbd78` | Lintel soffit z-fighting **fixed**; West parapet coping/cap **weathered** limestone. |
| `olive-press-house` | `96.780` | `[234.098, 97.930, -19.241]` | `[236.287, 98.030, -21.090]` | [masonry-fronts-v2-olive-press-house-20261221.png](visuals/masonry-fronts-v2-olive-press-house-20261221.png) | `9288cd0ea706` | Clean timber post pads, lintel soffit & weathered limestone cheek-wall coping. |
| `sculptors-atelier` | `100.558` | `[224.460, 101.708, -21.109]` | `[222.231, 101.808, -19.308]` | [masonry-fronts-v2-sculptors-atelier-20261221.png](visuals/masonry-fronts-v2-sculptors-atelier-20261221.png) | `a663dd2db990` | Clean open courtyard view; West parapet coping/cap **weathered** limestone. |

## 2. Verified Source & Data SHA-256 Digests (`HEAD = 6e5ebd6`)
- `src/materials/marble.js`: `f0cc4888209ddea7118eca93be5240a0c1579a81ad7053c5b28ee21029b9e5c2`
- `src/streaming/interior_streamer.js`: `8d0b4084c5d1974d5410010a1e715fb725c04a1f278f72ecdf93df2943398f5c`
- `src/data/choragos.bin`: `04f80801f5682e78e3f3502843d3dcba81fa90fd2458b8c01194bcd4d2222db0`
- `src/data/prize.bin`: `3c1134d58ad4b57895ae28a84f4057b1eb72fd7eba8c19caa1f69e344ece75a1`
- `src/streaming/facade-light.js`: `996d105386230ca27123658f97def78593023a6fe43f848da06ebbb9dc0517ef`
- `src/streaming/hero-buildings.js`: `1758a4d5f8c248edb128b00f7f77a5a7f95c07fc5cfe81c8b0361426f4ec8b64`
- `src/materials/gl-finish-shader.js`: `c4ccf7d88ed0b2d59d4219807067e33462886b63dcc132dcffe95d5dfcc2c585`

## 3. Defects Fixed vs Remaining Open
- **Fixed in `dcdef6c` / `6e5ebd6` / `d41ddbf`:**
  1. Doorway lintel soffit z-fighting behind oil lamps on non-choragos facades (`14 mm` drop).
  2. Unweathered flat-white West-side parapet coping, closed-end caps, bollards & cheek curbs (switched to `stoneGeos`).
  3. Unweathered East-side cheek-wall coping caps & stoop plinth ledges (switched to `stoneGeos`).
- **Remaining open (tracked under `weathered-edges` and follow-up motion check):**
  1. Repeated identical doorway prop kit (olive-branch plaque, shutter angles, ring knockers, leaning broom) across the 7 non-choragos facades (`D13` opportunity).
  2. In-motion check of hanging oil lamps and coping edges on foot (this pass is fixed-camera stills at `16.5` h).
  3. Non-hero neighborhood templates (`athens_neighborhoods.js`) and distant LOD checks (`masonry-lod`).

## 4. Fix After `frontcheck77-v2` Return (`0df55c4`) — `5/5` Choragos Charts Restored

- **Root cause:** Commit `6e5ebd6` moved East-side cheek-wall coping caps and stoop plinth ledges from `trimGeos` to `stoneGeos` across all East-side facades, including charted `choragos-house-south`, which invalidated 2 of 5 baked `choragos.bin` light charts (`limestone` and one `marbleTrim`).
- **Fix (`0df55c4`):** Routed East-side cheek-wall coping, stoop ledge caps, and porch vessel pads via `const eastCoping = charted ? trimGeos : stoneGeos;` and `const padGeos = charted ? trimGeos : stoneGeos;` so `choragos-house-south` preserves exact `5/5` `choragos.bin` grouping while all non-charted Tripods facades keep weathered Attic limestone (`stoneGeos`).
- **Current SHA-256 digests (`HEAD = 0df55c4`):**
  - `src/streaming/interior_streamer.js`: `91f617c2e12d4e0848248b5ad6aba98d32a8a1034ff63529e9613b52a6968125`
  - `src/materials/marble.js`: `f0cc4888209ddea7118eca93be5240a0c1579a81ad7053c5b28ee21029b9e5c2`
  - `src/data/choragos.bin`: `04f80801f5682e78e3f3502843d3dcba81fa90fd2458b8c01194bcd4d2222db0`
  - `src/data/prize.bin`: `3c1134d58ad4b57895ae28a84f4057b1eb72fd7eba8c19caa1f69e344ece75a1`
- **Verification:** `node --test test/{house-socle,rafter-stock,doorway-herm,facade,workshop-craft}.test.mjs` — **`38/38` PASS** (`1.20 s`), including `test/doorway-herm.test.mjs:101` (`5/5` light charts).
- **Immutable `v4` Choragos Motion-Sweep Frames (`hour = 16.5`, `fov = 48°`, `1440×810`, `0` errors, `0` 404s):**

| Sweep Angle | `pos` `[x, y, z]` | `tgt` `[x, y, z]` | Unique Frame | SHA-256 (prefix) |
| --- | --- | --- | --- | --- |
| `left` | `[220.756, 96.660, 60.471]` | `[223.701, 96.660, 62.610]` | [masonry-fronts-v4-choragos-left-20261221.png](visuals/masonry-fronts-v4-choragos-left-20261221.png) | `38e7fa53dd08` |
| `center` | `[221.231, 96.460, 64.062]` | `[223.701, 96.560, 62.610]` | [masonry-fronts-v4-choragos-center-20261221.png](visuals/masonry-fronts-v4-choragos-center-20261221.png) | `ba6d7c9439a4` |
| `right` | `[220.956, 96.510, 65.268]` | `[223.605, 96.410, 62.812]` | [masonry-fronts-v4-choragos-right-20261221.png](visuals/masonry-fronts-v4-choragos-right-20261221.png) | `fc9f7a7a2821` |

Across all three sweep angles, the hanging bronze oil lamp clears the doorway lintel soffit with zero z-fighting, the stepped cheek-wall coping caps sit flush on the limestone base with clean contact AO, and all five baked `choragos.bin` light charts render cleanly.

## 5. Settled `v7` 8-Facade Set (`HEAD = 90aa64f`) — Post-`weatheredTrim`, `RoundedBoxGeometry` & *Cippus* Finials

Per [frontcheck77-v4.md](frontcheck77-v4.md), fresh matched close-range frames of all 8 bespoke Tripods fronts after `fd0b343` (`weatheredTrim` + stepped coping necking fillets) and `868802e` (`RoundedBoxGeometry` coping/treads/shoes, dentil modillions, pyramidal Attic *cippus* finials, `horizCalm: 0.58 → 0.32`), plus Choregic pedestal/plaque & bridge rounding (`93f4a4d`, `ad45750`, `67f87f8`, `90aa64f`):

- **Capture conditions:** Live Chrome WebGL 2, `1440×810`, `runtimeHour = 16.5`, `fov = 48°`, **`0` console errors, `0` HTTP 404s**
- **Current SHA-256 digests (`HEAD = 90aa64f`):**
  - `src/materials/marble.js`: `6b5b865ba7572e493028da71ca07b6704b313ccdfcb71d8487f881fec0178d5f`
  - `src/streaming/interior_streamer.js`: `dfd057408c8854f81c8bc8908ef5d58c54da0526b35209c17d0848893cd754d3`
  - `src/city/athens_roads.js`: `822bd99bb8167ed600fd59cafdeee36d9c9e0f359947a87de875b4b29f38eb2e`
  - `src/data/choragos.bin`: `04f80801f5682e78e3f3502843d3dcba81fa90fd2458b8c01194bcd4d2222db0`
  - `src/data/prize.bin`: `3c1134d58ad4b57895ae28a84f4057b1eb72fd7eba8c19caa1f69e344ece75a1`
  - `src/streaming/facade-light.js`: `996d105386230ca27123658f97def78593023a6fe43f848da06ebbb9dc0517ef`
  - `src/streaming/hero-buildings.js`: `1758a4d5f8c248edb128b00f7f77a5a7f95c07fc5cfe81c8b0361426f4ec8b64`
  - `src/materials/gl-finish-shader.js`: `58b19e4e7a131799f7365afd4f82dd9d9ad0145a431164efda4d19e2cbd17ef5`

| Building ID | `floorY` (m) | Camera `pos` `[x, y, z]` | Target `tgt` `[x, y, z]` | Unique `v7` Frame (`1440×810`) | SHA-256 (prefix) |
| --- | --- | --- | --- | --- | --- |
| `choragos-house-south` | `95.310` | `[221.231, 96.460, 64.062]` | `[223.701, 96.560, 62.610]` | [masonry-fronts-v7-choragos-house-south-20261221.png](visuals/masonry-fronts-v7-choragos-house-south-20261221.png) | `f9d2531e984d` |
| `house-of-nikias` | `96.136` | `[224.400, 97.286, 45.071]` | `[226.661, 97.386, 43.311]` | [masonry-fronts-v7-house-of-nikias-20261221.png](visuals/masonry-fronts-v7-house-of-nikias-20261221.png) | `b2a8c95e0d29` |
| `pottery-of-euphronios` | `96.737` | `[228.493, 97.887, 24.481]` | `[230.754, 97.987, 22.721]` | [masonry-fronts-v7-pottery-of-euphronios-20261221.png](visuals/masonry-fronts-v7-pottery-of-euphronios-20261221.png) | `5fe3ee0970de` |
| `bakery-of-kriton` | `97.036` | `[231.741, 98.186, 3.086]` | `[233.967, 98.286, 1.282]` | [masonry-fronts-v7-bakery-of-kriton-20261221.png](visuals/masonry-fronts-v7-bakery-of-kriton-20261221.png) | `a2b42c44c37b` |
| `weavers-house` | `100.421` | `[218.610, 101.571, 23.516]` | `[216.346, 101.671, 25.272]` | [masonry-fronts-v7-weavers-house-20261221.png](visuals/masonry-fronts-v7-weavers-house-20261221.png) | `04ade3ea3cdc` |
| `tripods-kapeleion` | `101.064` | `[220.912, 102.214, 2.045]` | `[218.648, 102.314, 3.801]` | [masonry-fronts-v7-tripods-kapeleion-20261221.png](visuals/masonry-fronts-v7-tripods-kapeleion-20261221.png) | `d3c2e258b823` |
| `olive-press-house` | `96.780` | `[234.098, 97.930, -19.241]` | `[236.287, 98.030, -21.090]` | [masonry-fronts-v7-olive-press-house-20261221.png](visuals/masonry-fronts-v7-olive-press-house-20261221.png) | `9ebe4f8526c5` |
| `sculptors-atelier` | `100.558` | `[224.460, 101.708, -21.109]` | `[222.231, 101.808, -19.308]` | [masonry-fronts-v7-sculptors-atelier-20261221.png](visuals/masonry-fronts-v7-sculptors-atelier-20261221.png) | `d3a8e855151f` |

- **Edge findings (settled):** All 7 non-choragos Tripods fronts now carry `RoundedBoxGeometry` bullnose coping caps, stepped necking fillets, chamfered stone shoes, and weathered limestone/marble edges (`weatheredTrim`), with West-side dentil modillions and pyramidal *cippus* finials. `choragos-house-south` keeps exact `5/5` `choragos.bin` chart grouping with subtle `weatheredTrim` arris wear. No unweathered 90° coping or repeated identical doorway prop kits remain across these 8 fronts.
- **Verification:** `house-socle`, `rafter-stock`, `doorway-herm`, `facade`, `workshop-craft` (`38/38` PASS); `tripods-ground`, `street-grid` (`46/46` PASS).
