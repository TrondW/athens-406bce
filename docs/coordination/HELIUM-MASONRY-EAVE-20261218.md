# Skambonidai Pilot Wing, Eave Drip & Bypass Diagnostic

18 December 2026 UTC · `helium-masonry` (specialist diagnostic under coordinator `helium`) · Task `masonry` (P1, owner: `materials`, critic charter: [construction](CRITICS.md#construction), R-0039)

![Annotated plan and sections of lot--2273--7542 showing the solid 3.842 m front wing, clay eave drip path, trapped basin, dogleg vestibule option, and exterior bypass routes](visuals/helium-masonry-eave-20261218.png)

**Read-only diagnostic — no model, collision, atlas, bake, browser, or claim changes.** This report maps the exact geometry behind the open circulation and overflow findings in [MASONRY-EAVE-CHECK.md](MASONRY-EAVE-CHECK.md) using the live checkout at `git 63e5d223b9a8`. All figures come from [helium-masonry-wing.mjs](evidence/helium-masonry-wing.mjs) and [helium-masonry-wing.json](evidence/helium-masonry-wing.json).

## 1. Reproduced Eave & Open-Sky Baseline

Running `node docs/coordination/evidence/eave-reader.mjs` reproduced the current review findings verbatim:

| Check | Result | Source / Scope |
| --- | --- | --- |
| Rear eave at local `X = 3.35 m` (plain structural roof) | `Z = −1.26000 m` | `arch.roof`, Y > 7, Z < 0 |
| Rear eave at local `X = 3.35 m` (near clay cover, seed 418) | `Z = −1.19766 m` | `clayCourses(arch.roof, 418)` |
| Clay projection beyond plain roof at `X = 3.35 m` | **`59.873 mm`** | Scaled by `scaleZ = 0.9604` |
| 81 rear sections (`X = 2.95–3.75 m`) | **`51.479 – 72.860 mm`** | Local pan variation |
| Open sky projection (detailed shell / plain roof) | **`16.50 m²` / `16.66 m²`** | `eave-reader.mjs` (`3371×1931` = `16.499` / `16.659 m²`) |
| Screened sightlines from `residentialPaths[270]` | **`12 / 12` blocked** | Both near and far LOD (`socle` + `wall`) |

Additional court-facing overhangs sampled in `helium-masonry-wing.mjs` (to inform the remaining-roof-faces hold):

- **West shed roof (`Z ∈ [−0.8, 1.4]`, central bay):** plain edge `X = −1.84500 m` (`0.3315 m` over court past wall inner face `X = −2.20`); near clay edge `X = −1.81112 m` (`0.3632 m` over court; clay extends **`31.636 mm`** past the plain shed edge).
- **Rear wooden balcony:** local `X ∈ [−2.00, 2.80]`, `Z ∈ [−1.70, −0.45]`, `Y = 5.40` (`73.3401 m` scene), projecting **`1.2005 m`** over the north edge of the court.
- **East court wall coping:** inner lip at `X = 4.43 m`, projecting **`0.1027 m`** into the court past the wall inner face `X = 4.54 m`.

## 2. Exact Wing Bounds, Lot Collider & Doorways

Pose of `lot--2273--7542` (archetype `12`, split-level hillside): world centre `(−227.255, 68.46342, −754.161)`, `rotY = 1.09077 rad`, `scale = (0.9339, 0.903083, 0.9604)`. The single `plan.houseColliders` entry spans the full unpierced lot rectangle (`halfW = 4.6695 m`, `halfD = 6.0505 m`, `minY = 67.9216 m`, `maxY = 75.6429 m`, `hasCollisionParts: false`, `hasFixtures: false`).

| Component | Local X (m) | Local Z (m) | Local Y (m) | Scene W × D × H (m) | Court Openings |
| --- | --- | --- | --- | --- | --- |
| **Front downhill wing (`+Z`)** | `−5.00 … +5.00` | **`+2.30 … +6.30`** | `0.60 … 4.20` | `9.339 ×` **`3.8416`** `× 3.251` | **0** |
| Rear uphill wing (`−Z`, +1.92 m plinth) | `−5.00 … +5.00` | `−6.30 … −1.70` | `2.55 … 7.95` | `9.339 × 4.418 × 4.877` | **0** |
| West side wing (`−X`) | `−5.00 … −2.20` | `−1.90 … +2.50` | `0.60 … 5.00` | `2.615 × 4.226 × 3.974` | **0** |
| East court wall (`+X`) | `+4.54 … +5.00` | `−1.85 … +2.45` | `0.60 … 3.10` | `0.430 × 4.130 × 2.258` | **0** |
| Open court interior | `−2.20 … +4.54` | `−1.70 … +2.30` | `0.707 … 0.82` | `6.295 × 3.842` (sample `3.707`) | enclosed on 4 sides |

Direct ray checks through the dressed `wall` mesh at `(X = 0.1, Y = 2.35)` hit `minZ = 2.30000`, `maxZ = 6.30000` (`depthM = 3.8416 m`) at **both near and far LOD**, matching the `3.842 m` solid wing finding.

| Doorway | Local XYZ (m) | World XYZ (m) | Width (carved / spec) | Terrain at Outside Sill | Sill Height Above Ground |
| --- | --- | --- | --- | --- | --- |
| Front street (`+Z`) | `(−2.00, 0.72, +6.30)` | `(−222.7508, 69.1136, −749.7101)` | `1.52 m` / `1.88 m` | `68.9690 m` | **`+0.1447 m`** |
| Rear uphill (`−Z`) | `(+1.80, 2.62, −6.30)` | `(−231.8454, 70.8295, −758.4462)` | `1.44 m` / `1.74 m` | `68.4667 m` | **`+2.3628 m`** |

Matched public approach: `residentialPaths[270]` (`width = 1.08 m`) starts at world `(−222.25, −749.50)` / local `(−1.95193, 2.32418, 6.86361)` at `terrainStartY = 68.9824 m`, **`0.541 m`** outside the front lot collider.

## 3. Screened Route Polyline & Solid Wing Intersections

| Segment (`local XZ`) | Length (m) | Inside Front Wing (m) | `r = 0.42 m` | `r = 0.50 m` |
| --- | ---: | ---: | --- | --- |
| `public_arrival (−1.95, 6.86) → front_door (−2.00, 6.30)` | `0.543` | `0.001` (sill touch) | blocked (at face) | blocked (at face) |
| `front_door (−2.00, 6.30) → bend_corner (−2.00, 4.40)` | `1.825` | **`1.825` (100%)** | **BLOCKED** | **BLOCKED** |
| `bend_corner (−2.00, 4.40) → bend_exit_x (0.10, 4.40)` | `1.961` | **`1.961` (100%)** | **BLOCKED** | **BLOCKED** |
| `bend_exit_x (0.10, 4.40) → court_entry (0.10, 1.75)` | `2.545` | **`2.012` (79.1%)** | **BLOCKED** | **BLOCKED** |
| `court_entry (0.10, 1.75) → strip_mid (1.31, 1.06)` | `1.310` | `0.000` | CLEAR | CLEAR |
| `strip_mid (1.31, 1.06) → strip_stand (2.52, 0.37)` | `1.310` | `0.000` | CLEAR | CLEAR |
| `strip_stand (2.52, 0.37) → hollow_shoulder (2.94, 0.37)` | `0.392` | `0.000` | CLEAR | CLEAR |
| `hollow_shoulder (2.94, 0.37) → hollow_center (3.35, 0.37)` | `0.383` | `0.000` | CLEAR | CLEAR |

**Total speculative path inside the solid front wing: `5.799 m`.** Inside the court itself, the entire working strip `(0.10, 1.75) → (2.52, 0.37)` is clear at both `r = 0.42 m` and `r = 0.50 m` (`264 / 264` radial probes clear, open sky headroom `> 4.5 m`, east clearance `1.466 / 1.386 m`, front wall clearance `0.108 / 0.028 m`).

## 4. Eave Drip Overflow Path & Trapped Basin

- **Drop from rear clay lip:** `Z = −1.19766 m` (`Y = 75.500 m`) falls vertically `6.34 m` to the earth court (`69.156 m`) and descends continuously down `X = 3.35 m` to the hollow centre `(3.35, 0.37)` at `Y = 0.707` local / **`69.102 m`** scene.
- **Hollow capacity below rim (`Y = 0.753` local / `69.1435 m` scene):** **`9.126 L`** (matches `9.129 L` in `COURT-RUNOFF-CHECK.md`).
- **Lowest court perimeter edge:** `eastWallBase_X454` at `Z = 0.37`, `Y = 0.76158` local (**`69.1512 m`** scene) — only **`7.7 mm`** above the hollow rim.
- **Trapped basin:** Because all four enclosing walls have zero drain openings, water above the hollow rim pools against the wall bases up to **`~22.873 L`** (theoretical level at lowest wall edge, zero seepage/infiltration modeled) before having any geometric relief line.
- **Exterior gravity drop (potential relief):** Immediately outside the thin `0.4296 m` east court wall, modeled terrain falls to `68.5884 m` at `Z = 0.37` (**`0.5135 m` below the hollow low point**; `0.5570 m` below at `Z = −1.0`, `0.4663 m` below at `Z = +1.8`). Front sill exterior drops `0.1329 m`; rear uphill face drops `0.6352 m`; west wing exterior drops `0.2954 m`.

## 5. Bypass Route Search (`r = 0.42 m` and `r = 0.50 m`)

Dijkstra search over local `X, Z ∈ [−16, +16] m` (`step = 0.25` local m) against all nearby `plan.houseColliders` (and separately against the 4 actual Archetype 12 wall boxes). Nearest neighbours: `lot--2314--7693` (`1.853 m` gap), `lot--2449--7574` (`2.982 m` gap), `lot--2170--7753` (`12.595 m` gap), `lot--2038--7467` (`13.164 m` gap). All four cardinal exterior corridors around `lot--2273--7542` exceed `12 m` of open space.

| Target | `r = 0.42 m` (player capsule) | `r = 0.50 m` (margin capsule) | Notes |
| --- | --- | --- | --- |
| Court hollow `(3.35, 0.37)` vs `houseColliders` | **BLOCKED** | **BLOCKED** | Goal buried `−1.634 m` inside lot collider |
| Court hollow `(3.35, 0.37)` vs actual 4 walls | **BLOCKED** | **BLOCKED** | Zero openings in any enclosing wall |
| Exterior east court wall `(6.0, 0.37)` | **CLEAR · `13.436 m`** (`minClr 0.432 m`, max grade `4.27%`) | **CLEAR · `13.677 m`** (`minClr 0.636 m`, max grade `4.80%`) | Runs beside thin `0.430 m` east wall; no gate exists |
| Exterior west wing `(−6.0, 0.37)` | **CLEAR · `9.701 m`** (`minClr 0.432 m`, max grade `4.07%`) | **CLEAR · `9.941 m`** (`minClr 0.636 m`, max grade `4.33%`) | Faces thick `2.615 m` solid side wing |
| Exterior rear door `(1.8, −7.2)` | **CLEAR · `23.208 m`** (`minClr 0.432 m`, max grade `4.07%`) | **CLEAR · `23.776 m`** (`minClr 0.636 m`, max grade `4.33%`) | Rear sill `+2.363 m` above ground; separate facade |

Secondary verification from a clear street start `local (−2.0, 7.2)` (`0.864 m` from collider) yields the same connectivity (`east = 13.639 / 13.778 m`, `west = 9.904 / 10.042 m`, `rear = 23.411 / 23.877 m`, court hollow still **BLOCKED**).

## 6. Repair Options for `materials` & `construction-reader`

1. **Option A — Cut a screened dogleg vestibule inside the solid front wing (preserves single-entrance pattern).**
   - **`r = 0.42 m` (`1.05 m` clear corridor):** west leg `X ∈ [−2.562, −1.438]`, lateral cross leg `Z ∈ [3.853, 4.947]`, court leg `X ∈ [−0.462, +0.662]`. Central baffle overlap is **`0.911 m`**; exact geometric ray sampling across the entire `1.52 m` front door opening confirms **`straightLineLeakThroughDogleg = false`** (zero straight sightlines reach the court exit).
   - **`r = 0.50 m` (`1.20 m` clear corridor) warning:** keeping the same leg centres narrows the baffle overlap to **`0.761 m`**, which opens a diagonal sightline leak (`straightLineLeakThroughDogleg = true`). If `r = 0.50 m` margin is required, shift the court exit east (past `X ≈ +0.40`) or narrow the street doorway leaf and re-verify.
   - Requires replacing the solid front box collider with split `collisionParts` so the player capsule can walk the dogleg.

2. **Option B — East court wall side gate (`+X`, `0.430 m` thick) from exterior bypass.**
   - Clear exterior terrain already links the street arrival to `(6.0, 0.37)` at both `r = 0.42 m` (`13.436 m`) and `r = 0.50 m` (`13.677 m`).
   - Requires addressing the **`0.5628 m` grade step** (`court 69.1512 m` vs `exterior 68.5884 m`) with steps/threshold, and explicitly flagging the historical tension with [Nevett 2023](https://doi.org/10.1017/9780511979262.005) (adding a second lower-court door alters the single-controlled-entrance premise).

3. **Option C — Gravity overflow outlet through the east court wall base.**
   - Cutting a low stone weep/scupper or inverted-tile outlet near `(X = 4.54, Z = 0.37)` taps the **`0.5135 m`** natural terrain drop immediately outside the wall, resolving the `22.873 L` trapped-basin geometry without cutting a pipe through the street facade or connecting to a conjectural fourth-century cistern.

4. **Follow-up note on rear uphill doorway:** `(1.80, 2.62, −6.30)` currently sits `2.3628 m` above modeled terrain (`68.4667 m`). Any future two-facade check should verify its landing/stair connection separately from the lower court.

## 7. Source SHA-256 Prefixes & Reproduce

`git HEAD` prefix: `63e5d223b9a8`

| File | SHA-256 (16-char) |
| --- | --- |
| `src/city/athens_neighborhoods.js` | `a5b6b12f15f5c125` |
| `src/city/house-tiles.js` | `39d5a330eb63aa48` |
| `src/city/court-runoff.js` | `78aba3ae6d35ed20` |
| `src/city/hewn-house.js` | `9d60d90c3a50c04d` |
| `src/city/residential-paths.js` | `1dc42c9e1be69f0e` |
| `docs/coordination/evidence/eave-reader.mjs` | `bc6f979a3430d423` |
| `docs/coordination/evidence/court-reader.mjs` | `95e14402b690c182` |
| `docs/coordination/evidence/court-sky.mjs` | `0ff42bf5868d817c` |
| `test/court-runoff.test.mjs` | `0462134f8a6ae723` |

```sh
node docs/coordination/evidence/eave-reader.mjs
node docs/coordination/evidence/helium-masonry-wing.mjs --write
```

## 8. Honest Limits

- Diagnostic geometry only; **no Chrome run, field walk, lighting capture, LOD transition check, or edit to production/shared files** was performed.
- Archetype 12, the Skambonidai plot bounds, hollow shape, and drainage slope are inferred model hypotheses with no excavated identity for `lot--2273--7542`.
- The Dijkstra bypass search checks `plan.houseColliders` (OBBs) and terrain grade; it does not check fences, props, shrubs, or moving NPCs outside the lot.
- `masonry` remains **open (`changes`)** under `materials` and independent critic `construction` (`R-0039`). All prior holds on other templates, Choragos frontage, precision monument controls, seams, grazing light, and separate architecture/inhabited walking trials remain open.
