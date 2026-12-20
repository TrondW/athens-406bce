# Water and ports · isolated re-audit (`helium-water-port`)

19 December 2026 UTC (file date `20261218`) · `helium-water-port` · task `water-port` (P0, owner `flora`, critic `survey` charter, R-0039) · [prior retest](WATER-RETEST.md) · [submitted study](../HYDROLOGY.md) · [annotated audit chart](visuals/helium-water-port-audit-20261218.png) · [diagnostic script](evidence/helium-water-port-audit.mjs) · [raw JSON](evidence/helium-water-port-audit.json)

**Audit only — task remains open for Chrome walking-height review.** I did not alter claims, source files, data, or prior reports. Six of the seven SHA-256 prefixes reviewed in [WATER-RETEST.md](WATER-RETEST.md) match the current working tree; **`src/core/collision_world.js` has drifted** from `81f527697fac` to `7e3b3fe55bdb`. All 15 targeted unit tests and all 223,630 frames of `water-port-walk.mjs` pass on the current tree (Node `v25.1.0`) with **8,931** tree trunks (`+1` vs the earlier `8,930` walk log).

## 1. SHA-256 prefix check vs `WATER-RETEST.md`

| Role | Path | Expected | Current (12-char) | Full SHA-256 prefix status |
| --- | --- | --- | --- | --- |
| startup | `src/athens_main.js` | `d4395d1abaf9` | `d4395d1abaf9` | Match |
| cuts | `src/geo/wall-channels.js` | `c44f9e759639` | `c44f9e759639` | Match |
| city wall | `src/city/themistoclean_wall.js` | `6d65340853d7` | `6d65340853d7` | Match |
| study | `src/city/survey-fortifications.js` | `bae1b804da8d` | `bae1b804da8d` | Match |
| collision | `src/core/collision_world.js` | `81f527697fac` | **`7e3b3fe55bdb`** | **Drift** (`7e3b3fe55bdba89801fdd99ab4402c9c7025bbccf1fa5bc065c27945cf0b61e4`) |
| roads | `src/city/athens_roads.js` | `40863a5e57ac` | `40863a5e57ac` | Match |
| replay | `docs/coordination/evidence/water-port-walk.mjs` | `0eb52bb421fd` | `0eb52bb421fd` | Match |

`populateFortificationWalls()` in `src/core/collision_world.js` still routes through `dryWallSpans(pts, gates)` from `src/geo/wall-channels.js`. The file also includes non-wall hooks added by concurrent city/lane/service work (`portObstacles`, `agraiCrossing`, `koileLoad`, `streetSupplyObstacles`, `peripatosObstacles`, `shelterObstacles`). Because `git HEAD` predates `81f527697fac`, this audit reports the hash drift factually without attributing an exact line-by-line delta since `WATER-RETEST.md`.

## 2. Targeted tests, controller replay, and tree trunk count

- **Unit tests:** `node --test --test-concurrency=2 test/long-wall-channels.test.mjs test/attic-hydrology.test.mjs` — **15/15 passed, 0 failed** (`9966.4 ms`).
- **Controller replay:** `node docs/coordination/evidence/water-port-walk.mjs` — **all 4 legs passed, 223,630 frames total, 0 hits, 0 missed, 0 airborne frames** (runtime `18 s`):
  - `phaleron-approach` outward (`dir: 1`): 84,287 frames, max foot step `8.379 cm`, end `(-2874.975, 4336.934)`.
  - `phaleron-approach` return (`dir: -1`): 84,287 frames, max foot step `6.695 cm`, end `(136.027, 655.062)`.
  - `eleonas-approach` outward (`dir: 1`): 27,528 frames, max foot step `1.396 cm`, end `(-2879.896, -1819.949)`.
  - `eleonas-approach` return (`dir: -1`): 27,528 frames, max foot step `1.386 cm`, end `(-1519.176, -1033.202)`.
- **Tree trunk count:** Current `buildAtticaFlora(soil)` consistently reports **8,931** trees across `test/attic-hydrology.test.mjs`, `water-port-walk.mjs`, and `helium-water-port-audit.mjs` (trunk collider digest `ca243aea24ff4a8a`; 276 primary + 8,655 distance LOD, incl. 2,479 courtyard trees; 5,983 olives, 952 cypresses, 1,257 plane/fig, 739 stone pines). This matches the `8,931` reported in `WATER-RETEST.md` (corridor suite) and `flora`'s 09:12 UTC note, and is **+1** over the earlier `8,930` logged in `HYDROLOGY.md` and `WATER-RETEST.md`'s initial replay run.

## 3. Seven river / wall intersections (city vs study)

Solved independently via planar segment-segment intersection on `THEMISTOCLEAN_WALL_RING` + `LONG_WALLS` (city) and `fortificationRing` + `surveyLongWalls` (study) against `ATTIC_RIVERS[*].pts`. Both modes return 7 intersections, and all 7 clear both an overhead vertical wall raycast and 5× `0.4 m` radius capsule probes (`[0,0], [±0.85,0], [0,±0.85]`).

| Crossing | City X, Z (m) | Study X, Z (m) | Δ (m) | Overhead hit (C/S) | 5×0.4 m capsules (C/S) |
| --- | --- | --- | ---: | --- | --- |
| Eastern circuit (inlet) · `eridanos` | `441.084, -647.028` | `520.833, -673.611` | `84.063` | Clear / Clear | Clear / Clear |
| Sacred Gate (outlet) · `eridanos` | `-712.713, -744.810` | `-707.547, -740.049` | `7.025` | Clear / Clear | Clear / Clear |
| North Long Wall · `eridanos` | `-2473.133, 964.767` | `-2473.133, 964.767` | `0.000` | Clear / Clear | Clear / Clear |
| North Long Wall · `kephisos` | `-3591.689, 1428.075` | `-3591.689, 1428.075` | `0.000` | Clear / Clear | Clear / Clear |
| Phaleric Wall · `ilissos` | `-1235.613, 1782.890` | `-1235.613, 1782.890` | `0.000` | Clear / Clear | Clear / Clear |
| South Long Wall · `eridanos` | `-2636.517, 1230.517` | `-2636.517, 1230.517` | `0.000` | Clear / Clear | Clear / Clear |
| South Long Wall · `kephisos` | `-3676.945, 1661.461` | `-3676.945, 1661.461` | `0.000` | Clear / Clear | Clear / Clear |

*Note:* Exact unrounded planar intersection yields `0.000 m` for all five outer Long Wall crossings. In `test/attic-hydrology.test.mjs`, `south · kephisos` prints `0.001 m` because the fixed city probe coordinates are rounded to 3 decimal places from the earlier review table.

## 4. Coast landing heights, river mouths, Phaleron, and Eleonas

| Port | Viewpoint X, Z (m) | Basin Y (m) | Mouth Y (m) | Landing Y above sea zero (m) | Margin note |
| --- | --- | ---: | ---: | ---: | --- |
| Kantharos | `-7293, 3035` | `-10.371` | `-7.229` | **`0.165`** | Low margin (`< 0.50 m`) — check edge in motion |
| Zea | `-6661, 3850` | `-8.983` | `-3.694` | **`0.316`** | Low margin (`< 0.50 m`) — check edge in motion |
| Mounichia | `-5931, 3985` | `-7.664` | `-7.642` | `5.750` | Adequate |
| Phaleron | `-2875, 4337` | `-6.282` | `-11.505` | `0.769` | Adequate |

- **River mouths to rendered shoreline (`Y = 0.000 m`):** Kephisos `(-3550, 3910)` is `0.006 m` from the shoreline contour at `Y = 0.000 m` (`3.990 m` to gravel); Ilissos `(-3100, 3960)` is `4.078 m` inland at `Y = 0.064 m` (`3.989 m` to gravel).
- **Eleonas bank offset:** WGS84 locator `(37.9879° N, 23.694° E)` projects via tangent ENU to `(-2872.593, -1820.840)`, ground `Y = 30.978 m`. Distance is **`0.000 m`** to Kephisos gravel, **`46.714 m`** to the nearest open pool, **`12.505 m`** to the city road (`road-(sacred_way|eleonas-approach)`), and **`12.654 m`** to the survey road (`road-survey-sacred_way`), a city-minus-study difference of `-0.149 m`.
- **Phaleron viewpoint gaps:** From `(-2875, 4337)`, the default city road (`road-itonian_road`) stops **`4,577.536 m`** away, the optional footpath (`road-phaleron-approach`) reaches **`0.000 m`**, and the study dashed corridor (`survey:hypothesis-phaleron_road`) stops **`196.895 m`** away.

## 5. Reproduction & remaining open requirements

```sh
node --test --test-concurrency=2 test/long-wall-channels.test.mjs test/attic-hydrology.test.mjs
node docs/coordination/evidence/water-port-walk.mjs
node docs/coordination/evidence/helium-water-port-audit.mjs
```

This re-audit is offline and headless only; it does **not** certify manual steering, sightlines, seepage, wave clearance, or inhabited traffic. All four owner retest requirements in [WATER-RETEST.md](WATER-RETEST.md#required-owner-retest) (separate empty city, empty `survey=1`, and inhabited Chrome walks across Eleonas, Sacred Gate, Agrai, both Piraeus quays, Zea, and Phaleron) remain open, and the owner/critic should record the current `src/core/collision_world.js` hash (`7e3b3fe55bdb`) and `8,931` trunk count with the resubmission.
