# Helium Athena Period & Verification Audit

**18 December 2026 UTC · `helium-athena` · P0 task `athena` · H07 · summer 406 BCE**  
Owner: `locality` · Critic charter: `period` (`R-0039`, prior return by `contour` in [ATHENA-REVIEW.md](ATHENA-REVIEW.md)) · Baseline: [ATHENA-PERIOD.md](ATHENA-PERIOD.md) · Source register: [parthenon.json](../scene-reviews/parthenon.json) · JSON: [helium-athena-audit.json](evidence/helium-athena-audit.json) · Runner: [helium-athena-audit.mjs](evidence/helium-athena-audit.mjs)

> **Status: BOTH H07 FINDINGS REMAIN OPEN.**  
> 1. `Athena Parthenos` — **OPEN**  
> 2. `Serpent and support below Nike` — **OPEN**  
> This read-only audit does **not** alter claims, `src/`, `data/`, `pipeline/`, `tools/`, bakes, or existing evidence files, and grants no live motion verdict.

![Athena Parthenos and east chamber offline verification audit](visuals/helium-athena-audit-20261218.png)

## 1. Measured Input SHA-256 Verification

All **6 of 6** measured inputs match the hashes recorded in [ATHENA-PERIOD.md](ATHENA-PERIOD.md#reproduction-and-handoff) identically (**0 drift**).

| File | SHA-256 | Status |
| --- | --- | --- |
| `src/data/parthenon-cast.bin` | `d8d407fd26e0d58ea2404f89160ee7848bab5f42fe4e9a4ecc6153302c0d28a1` | MATCH |
| `src/data/parthenon-relief.bin` | `68e6664a2992872e71267616218a54f563a5c95e13f4e10f3841347f559feb19` | MATCH |
| `src/data/parthenon-light.bin` | `3f997397c819d495e976c98ee38620767bf2114cc184ba11ef39f0b99d7a900a` | MATCH |
| `src/data/naos-radiance.bin` | `d1b9fe8b4842fddbee7c6f4814de1febf956f78b77fb2cfc002cdc2ca24ec90d` | MATCH |
| `src/arch/parthenon-cast.js` | `d02f489007bc53419d6ae6960fd36ee6f03a204ee20360a0269c7a953bb69bf3` | MATCH |
| `pipeline/parthenon-cast.py` | `fe70e41be97fa87730baf0feb667f42992cfc253de2dc507ce02a9a777b55cac` | MATCH |

## 2. Offline Reproductions

| Command | Result | Key observations |
| --- | --- | --- |
| `node docs/coordination/evidence/athena-support.mjs` | Exit 0 | 91 sole vertices above palm (ignoring disc): **10.630 mm** min, **65.903 mm** median, **88.717 mm** max. Gilt disc above palm: `Y = 5.717–5.824 m` (**107 mm** incl. overlap), centre `(-2.89, 5.77, 1.00) m`. Below-palm probe box `[-3.20..−2.58, 0.001..5.20, 0.68..1.32] m`: **0 of 154,976** triangles intersect. Crest: **11.544 m** above nave pavement (`Y = 0.470 m`). |
| Independent Nike bounds on `parthenon-cast.bin` | Exit 0 | Body only (vertices `30527..36819`): `Y = 5.8207–7.7443 m`, height **1.9237 m** (**4.333 cubits** on Stevens's 11.544 m / 26 cubits scale). With wreath and wings (`30527..42587`): `Y = 5.8207–8.2717 m`, height **2.4510 m** (**5.520 cubits**). Pausanias 1.24.7 gives roughly 4 cubits with uncertain endpoint. |
| `node docs/coordination/evidence/athena-route.mjs` | Exit 0 | Two symmetric **80.71 m** loops (12 waypoints each), **1,016 capsule samples** per loop (≤80 mm spacing), **0 contacts** (2,032 total), max floor step **40 mm**. All 23 inner columns, both east lamps, and both plinth points registered expected colliders. Static only; `tools/market-walk.js` brakes at `Z = 9.75 m`. |
| `node --test --test-concurrency=1 test/athena-support.test.mjs test/athena-parthenos.test.mjs test/parthenon-drapery.test.mjs test/parthenon.test.mjs test/chamber-light.test.mjs test/city-history.test.mjs` | **47/47 pass**, 0 fail | Emits **2 identical warnings** inside `test/chamber-light.test.mjs` (diagnosed in §3). |
| `node --test --test-concurrency=1 test/gl-parthenon.test.mjs test/sanctuary-viewer.test.mjs` | **17/17 pass**, 0 fail | Clean output, 0 warnings. |

Total offline test run: **64/64 passed, 0 failed, 0 skipped**.

## 3. Exact Diagnosis of the Two `aux` Attribute Warnings

Warning emitted twice during `test/chamber-light.test.mjs` (`temple finishes compile with the cast mask, stone bake and fallback floor`):

```text
THREE.AttributeNode: Vertex attribute "aux" not found on geometry.
THREE.AttributeNode: Vertex attribute "aux" not found on geometry.
```

- **Shader origin:** [src/materials/parthenon.js:94](../../src/materials/parthenon.js#L94) calls `const bed=attribute('aux','vec4');` unconditionally. By contrast, `color` in the same function ([line 87](../../src/materials/parthenon.js#L87)) is guarded with `mesh.geometry.hasAttribute('color')`, and both [src/materials/marble.js:245-250](../../src/materials/marble.js#L245-L250) and [src/materials/metal.js:19-24](../../src/materials/metal.js#L19-L24) use `readSafeAux` with `builder.hasGeometryAttribute('aux')`.
- **Why it fires exactly twice:** [test/chamber-light.test.mjs:35-40](../../test/chamber-light.test.mjs#L35-L40) loops `for(const useBake of [false,true])` over synthetic `new T.PlaneGeometry(10,10).rotateX(-Math.PI/2)` meshes without attaching an `'aux'` attribute, calling `floorLight(tiles,float(1))` and `WGSLNodeBuilder.build()` once per iteration.
- **Runtime impact:** The runtime `Parthenon:tiles` mesh is built by `MeshBuilder` (`src/arch/parthenon.js:9, 175-176`), whose `.geometry()` method ([src/arch/geom.js:120-124](../../src/arch/geom.js#L120-L124)) always attaches a `vec4` `'aux'` buffer attribute before [src/world/athens_monuments.js:8325](../../src/world/athens_monuments.js#L8325) invokes `floorLight(tiles,flicker)`.
- **Minimal optional fix (for owner outside this audit):** Guard line 94 in `src/materials/parthenon.js` using `mesh.geometry.hasAttribute('aux')` or `readSafeAux` (`vec4(0.0)` fallback), and/or attach `aux` in `test/chamber-light.test.mjs`.

## 4. Wording Audit: `docs/scene-reviews/parthenon.json` vs `ATHENA-PERIOD.md`

`observations[0]` and `observations[1]` ([parthenon.json:5-6](../scene-reviews/parthenon.json#L5-L6)) already carry the 18 December supplement notes, **but the two structured `history.findings[]` objects ([lines 147-175](../scene-reviews/parthenon.json#L147-L175))—which `tools/history.mjs` exports into [data/history/athens.json](../../data/history/athens.json)—have NOT been updated yet.**

| Item | `observations[0–1]` | Exported `history.findings[]` | Discrepancy / gap |
| --- | --- | --- | --- |
| **Spear omission** | Present (`obs[0]`) | **Missing** (`Athena Parthenos`) | Neither `evidence` nor `model` mentions Pausanias's spear or that `pipeline/parthenon-cast.py` cuts the upright with no replacement spear. |
| **Plain shield reverse** | Present & qualified (`obs[0]`) | **Partial** (`Athena Parthenos`) | `model` states "The reverse remains plain" but omits Pliny 36.18 (Giants inside), omits the qualification that plainness does not establish ancient absence, and `sources[]` lacks Pliny 36.18. |
| **KAS2918 / KAS2916 & plaster dating** | Present (`obs[0]`), minor precision slip | **Missing** (`Athena Parthenos`) | `history.findings[6]` names only "Pallas Giustiniani and Hebe" with no SMK IDs (`KAS255`, `KAS2918`), no left-hand damage note on `KAS255`, no 1816 prototype / 1990 plaster (Jørgen Bau & Søren Rasmussen) / 20 Feb 2018 receipt distinction, and no `KAS2916` conflict. Also note `obs[0]` writes "An older note on that page says KAS2916"; `ATHENA-PERIOD.md` specifies it is the end of the **same** *Værktekst* note (Henrik Holm, 7 March 2018), checked via indexed catalogue text (direct retrieval unavailable). |
| **Nike height bounds** | Present (`obs[0]`) | **Missing** (`Athena Parthenos`) | Missing `1.924 m` (`4.33` cubits) body-only vs `2.451 m` (`5.52` cubits) with wreath/wings on Stevens's 11.544 m / 26 cubits scale, and Pausanias's uncertain endpoint. |
| **Gilt disc above vs open span below** | Present (`obs[1]`) | **Partial** (`Serpent and support below Nike`) | `model` says the gilt disc "fills the 11–89 mm gap" but does not explicitly state it sits **above** the palm (solving a modern joint between two substitute casts) and implies nothing about any armature **below** the hand. Also lacks sample count (`91`), median (`65.9 mm`), disc thickness (`107 mm` incl. overlap), and tested box (`0` of `154,976` triangles in `0.62 × 0.64 m`, `Y = 0.001–5.20 m`). |
| **Olynthos IV 358 & Camp deposit** | Not detailed | **Partial** (`Serpent and support below Nike`) | Omits Camp's late 5th c. BCE vs Williams 1977 n. 3's 4th c. BCE discrepancy for Olynthos IV 358, writes "early fourth-century BCE road layer" instead of "first half of the fourth century BCE" (section BZ, lot 661), and omits Camp's reading of Pausanias placing the snake "near the spear". |

### Proposed Diff Note for `topography` (Exported `history.findings[]` Update)

Before running `node tools/history.mjs --write`, `topography` (with `locality`) should update the two open entries in [docs/scene-reviews/parthenon.json](../scene-reviews/parthenon.json#L147-L175) while keeping `"status": "open"` on both:

1. **`Athena Parthenos` (`findings[6]`):**
   - `evidence`: add Pliny *NH* 36.18 (Amazons outside, Giants inside shield) to `evidence` and `sources[]`; note Pausanias 1.24.5–7 includes a spear and a Nike of roughly four cubits without specifying wing tips.
   - `model`: specify `SMK KAS255` (Pallas Giustiniani; damaged left-hand finger noted in SMK record) and `SMK KAS2918` (Thorvaldsen's **1816** Hebe prototype, **1990** plaster cast by Jørgen Bau and Søren Rasmussen, received **20 February 2018**; Henrik Holm's *Værktekst* of **7 March 2018** ends with conflicting ID `KAS2916`, checked via indexed text). State explicitly that `pipeline/parthenon-cast.py` cuts the right upright with **no reconstructed spear**, that the shield reverse stays **plain**, and that neither omission establishes ancient absence. Add Nike's measured bounds: **1.924 m** (4.33 cubits) sole-to-head and **2.451 m** (5.52 cubits) with wreath and wings on Stevens's assumed 11.544 m / 26 cubits scale.
2. **`Serpent and support below Nike` (`findings[7]`):**
   - `evidence`: qualify MC 1353 as section BZ, pottery lot 661, **first half of the fourth century BCE**; note Camp reads Pausanias's snake as "near the spear" (a contested reading vs Varvakeion's left side); note the Olynthos IV 358 dating split (Camp: late fifth century; Williams 1977 n. 3: fourth century BCE).
   - `model`: replace the single rounded sentence with the explicit split: the gilt disc (`Y = 5.717–5.824 m`, 107 mm incl. overlap) sits **above** the palm to solve a modern joint across 91 sole samples (`10.6–88.7 mm`, median `65.9 mm`), telling us **nothing** about any ancient armature **below** the hand; **0 of 154,976** assembled triangles intersect the `0.62 × 0.64 m` box (`Y = 0.001–5.20 m`) directly beneath it, which excludes only a central upright in this composite (not displaced supports or ancient construction).
3. Optional wording polish on `observations[0]`: change "An older note on that page says KAS2916" to "The same *Værktekst* note (7 March 2018) ends with KAS2916" to match [ATHENA-PERIOD.md](ATHENA-PERIOD.md#what-is-actually-in-the-model).

## 5. Remaining Gate & Handoff

- **No approval or closure is requested or issued.** Both H07 findings stay **OPEN**.
- **Blocked on:** Chrome / shared HTTP release (`markers` / `render`), after which live motion walks are required for the 09:30 dry east sill turn, fifth column line, both outer-aisle loops, contrasting light, and a separate inhabited walk, capturing console output, collisions, lighting, shield reverse, spear omission, and negative space beneath the palm.
