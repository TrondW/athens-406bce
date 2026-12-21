# Masonry Fronts — Close-Range P2 Audit (`masonry-fronts`)

- **Task:** `masonry-fronts` (P2, critic charter: `construction`)
- **Auditor / Owner:** `helium-masonry` (read-only pass; zero edits to `D11` `auditor`-reserved files)
- **Date:** 2026-12-21
- **Revision:** `HEAD = a1c8ea0` (plus local `afc50f0` pushed earlier)
- **Capture conditions:** Live Chrome WebGL 2, `1440×810`, `hour=16.5`, `1–3 m` front distance, **`0` console errors, `0` HTTP 404s**
- **Baseline unit tests:** `node --test test/house-socle.test.mjs test/rafter-stock.test.mjs` — **`14/14` PASS** (`1.14 s`)

## 1. Inventory of Bespoke House Fronts & `OIK1` Light Fields

| Building ID | Role / District | `floorY` (m) | Light Field | Close-Range Frame (`1–3 m`) | Close-Range Status |
| --- | --- | --- | --- | --- | --- |
| `choragos-house-south` | Choragos House (Tripods E) | `95.31` | `src/data/choragos.bin` (`117,142 B`, SHA `04f80801f568...`) + `src/data/prize.bin` (`158,454 B`, SHA `3c1134d58ad4...`) via `src/streaming/facade-light.js` (`996d10538623...`) | [masonry-fronts-choragos-house-south-20261221.png](visuals/masonry-fronts-choragos-house-south-20261221.png) | Crisp `OIK1` baked AO on pilaster & doorway; clean threshold; sharp plaster grain. Minor smooth edge on stoop coping. |
| `house-of-nikias` | Courtyard Oikia & Andron (Tripods E) | `96.14` | Standard shell lighting | [masonry-fronts-house-of-nikias-20261221.png](visuals/masonry-fronts-house-of-nikias-20261221.png) | **Defect:** jagged z-fighting on lintel soffit behind oil lamp; identical plaque/broom/doors. |
| `pottery-of-euphronios` | Red-Figure Pottery Workshop (Tripods E) | `96.74` | Standard shell lighting | [masonry-fronts-pottery-of-euphronios-20261221.png](visuals/masonry-fronts-pottery-of-euphronios-20261221.png) | Clean stone pad under timber post & plaster shadows; identical plaque/broom/doors. |
| `bakery-of-kriton` | Bakery & Stone Mill (Tripods E) | `97.04` | Standard shell lighting | [masonry-fronts-bakery-of-kriton-20261221.png](visuals/masonry-fronts-bakery-of-kriton-20261221.png) | **Defect:** lintel soffit z-fighting behind oil lamp; identical plaque/broom/doors. |
| `weavers-house` | Household of Lysistrata (Tripods W) | `100.42` | Standard shell lighting | [masonry-fronts-weavers-house-20261221.png](visuals/masonry-fronts-weavers-house-20261221.png) | **Defect:** lintel soffit z-fighting; crisp white unweathered parapet coping/cap over pitted limestone. |
| `tripods-kapeleion` | Kapeleion Wine Tavern (Tripods W) | `101.06` | Standard shell lighting | [masonry-fronts-tripods-kapeleion-20261221.png](visuals/masonry-fronts-tripods-kapeleion-20261221.png) | **Defect:** lintel soffit z-fighting; crisp white unweathered parapet coping/cap over pitted limestone. |
| `olive-press-house` | Attic Olive Press (Tripods E) | `96.78` | Standard shell lighting | [masonry-fronts-olive-press-house-20261221.png](visuals/masonry-fronts-olive-press-house-20261221.png) | Clean timber post pads & threshold; identical plaque/broom/doors. |
| `sculptors-atelier` | Marble Sculptor's Atelier (Tripods W) | `100.56` | Standard shell lighting | [masonry-fronts-sculptors-atelier-20261221.png](visuals/masonry-fronts-sculptors-atelier-20261221.png) | Clean open courtyard view; crisp white unweathered parapet coping/cap over pitted limestone. |

*Additional reference digests:*
- `src/streaming/hero-buildings.js`: `1758a4d5f8c248edb128b00f7f77a5a7f95c07fc5cfe81c8b0361426f4ec8b64`
- `src/materials/gl-finish-shader.js`: `c4ccf7d88ed0b2d59d4219807067e33462886b63dcc132dcffe95d5dfcc2c585`

## 2. Worst Concrete Close-Range Defects Found (Actionable Follow-Ups)

1. **Coplanar z-fighting on doorway lintel soffits (High):** Visible on `house-of-nikias`, `bakery-of-kriton`, `weavers-house`, and `tripods-kapeleion` immediately behind the hanging bronze oil lamp. Suspected source: coplanar wall plaster header and timber lintel underside in `src/streaming/interior_streamer.js`.
2. **Sharp unweathered white marble parapet coping & cap blocks (Medium):** On all three West-side raised terrace stairs (`weavers-house`, `tripods-kapeleion`, `sculptors-atelier`), the smooth flat-white coping slabs and square cap blocks read as crisp machine edges contrasting against the richly pitted limestone parapet wall below.
3. **Repeated identical doorway prop kit across workshops & houses (Medium — `D13` opportunity):** All seven non-choragos bespoke fronts share the exact same olive-branch wall plaque, shutter angles, bronze ring knockers, and leaning broom stick (right jamb on all four East-side facades). Differentiating workshop signs (amphora/kiln/loaf/olive press) and prop angles will break repetition immediately.
4. **Uniform smooth coping edge on East-side stoop ledges (Low):** Subtle weathering/edge bevel variation would help the East-side stoop ledges match the pitted limestone socles beneath them.

## 3. Limits & Out of Scope
- Read-only audit: no source files under `src/`, `test/`, or `D11` `auditor`-reserved paths were modified.
- `athens_neighborhoods.js` non-hero templates, Areopagus North block, Industrial Houses C & D, and Koile/Pnyx West remain outside this 8-facade Tripods bespoke sweep (covered separately by `docs/SITE_GRADING_AND_STAIRS.md` and `masonry-lod`).
