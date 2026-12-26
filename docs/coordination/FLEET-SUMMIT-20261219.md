# Summit field-readiness dossier — 19 December 2026 UTC

**Task:** `scene-parthenon` · **Owner:** `fleet-summit` · **Independent critic:** `fleet-critic` (cinema) · **Result:** archived diagnostic only; the first location remains blocked pending fresh field evidence, not an acceptance pass. No Chrome, bakes, geometry, source, scene-study scores or shared-owner records were changed. This extends, rather than replaces, [PACING](PACING.md), [Athena period](ATHENA-PERIOD.md) and the [Helium Athena audit](HELIUM-ATHENA-AUDIT-20261218.md).

![New measurement of previous motion intervals and annotated coverage schematic; not a fresh rendering](visuals/fleet-summit-20261219.png)

## Evidence integrity and revision boundary

The [audit runner](evidence/fleet-summit-audit-20261219.mjs) read every existing Parthenon archive directory: **88** capture reports, **964** JPEG frame records. **946** images match their declared SHA-256; 18 older image records have no declared hash (validating the JPEG header, 1440×810 dimensions and present-file digest does not authenticate their installation-time identity). No image record was missing, truncated, dimension-mismatched or hash-mismatched. The latest six attest all 66 JPEGs, report hashes, eye, orientation, FOV, actual stored hour 9 and identical sun vector per view. Five old rounds alone satisfy today's *technical* checker: `west-centre`, `sun-vis-1`, `naosstone-3`, `marblecity`, `before-cast`. None are contemporary final evidence. This is a frozen archive inventory, not a chronology inference or visual scoring.

The complete [JSON](evidence/fleet-summit-audit-20261219.json) includes the 88 report hashes, per-report technical reasons and these current source/build-input hashes. For recent reports the separate report and JPEG digests can be verified from the archive. Current source identity is **not** evidence of historical capture build identity.

| Input (current, read-only) | SHA-256 prefix (full in JSON) |
|---|---|
| `tools/city-review.js` | `52ff9d5c1baa` |
| `tools/city-scenes.mjs` | `f8ef31e907b9` |
| `tools/city-views.mjs` | `9cd67ef58c25e` |
| `tools/market-walk.js` | `8a9c9077ca2a` |
| `src/world/parthenon-axis.js` | `1701b1cb246b` |
| `src/core/collision_world.js` | `7e3b3fe55bdb` |
| `src/arch/parthenon.js` | `8a53c74b6242` |
| `src/arch/parthenon-cast.js` | `d02f489007bc` |
| `pipeline/parthenon-cast.py` | `fe70e41be97f` |
| `src/data/parthenon-cast.bin` | `d8d407fd26e0` |
| `src/data/parthenon-relief.bin` | `68e6664a2992` |
| `src/data/parthenon-light.bin` | `3f997397c819` |
| `src/data/naos-radiance.bin` | `d1b9fe8b4842` |

The last six historical/cast inputs match the measurements in the [previous H07 audit](HELIUM-ATHENA-AUDIT-20261218.md). Do not infer that unrelated geometry, collision, renderer or terrain inputs in old archives matched current source; the capture format lacks a complete build fingerprint. All current hashes are for the moment of this audit; re-check at slot acquisition.

## Rank of the three release-critical defects

1. **Unacceptable approach pacing (render owner).** New localization uses the recorded per-motion `path[i][0]` timestamp differences, including the initial interval measured from zero, and transforms each end sample through the *current* local axis. For all 30 legs across the recent six records reconstructed duration, fps, p95 and worst match the reported values within 1e-6 in each recorded unit. Latest `attica-acanthus`: 242 intervals in 13,833.4 ms = 17.49 fps; **22** intervals >100 ms sum to **5,383.7 ms (38.9% of path time)**; 21 of 22 end before z = −52 m, i.e. before the marble stair notification at −49 m. The three largest samples end at local z **−62.776, −62.431, −53.311 m** (1300, 1050, 350.5 ms). Previous `attica-ridge` has 400/333.1 ms spikes in the same −64..−60 m bin. This permits precise reproduction of the forecourt portion that is not apparent from average FPS nor a static climb shot. It does not identify a specific shader or assign GPU time. None of the three largest latest event intervals contain an allocation observation; that is not proof that allocation, compilation, visibility, other processes or frame-boundary measurement cannot contribute. Before touching render code isolate foreground capture, log fresh/warm path and per-stage diagnostics, match hour/camera/settings, and measure the forecourt bins first. Target ≥30 fps and every interval ≤100 ms in every leg on fresh and warm runs.
2. **Door/cella coverage plus two open H07 findings (locality owner).** The latest motion reaches east station 9.474 m and returns to 29.255 m; all samples stay on the axis (absolute cross-track to 3 decimal places: 0). It never traces either flank, never sees the rear/left-hand/support hypotheses from their discriminating side angles, and is not a live proof of the two static rehearsal loops. Earlier legs remain intermittently unsafe on the performance gate: e.g. `attica-portico` west inward 150.2 ms, `attica-pediment` east inward 249.1 ms and outward 133.4 ms, `attica-high` west outward 29.62 fps/200.1 ms. At full-size `v014` one sees an intentionally mixed cast, gold clothing, pale flesh, shield, Nike and serpent on the plinth; the scene cannot establish ancient attributes by resemblance. H07 `Athena Parthenos` and `Serpent and support below Nike` remain open. The dry pavement is default (no hypothetical shallow basin as fact); retain uncertainty about modern cast substitutions, spear omission, shield reverse, Nike's four-cubit endpoint and arm support. See the prior measured cast audit and [source record](../scene-reviews/parthenon.json). Rehearse both east-chamber loops on the live controller, retaining each segment's timing, collisions, grounded pose, screenshots and independent period judgement. Existing capsule tests are nothing more than geometric preflight.
3. **High-key outer-light/readability and actual repeat evidence (cinema/lighting lane).** Inspected all 11 original native-size `attica-acanthus` JPEGs, not gallery thumbs. West facade/approach is blue-grey hazed and low-contrast compared with warm Pentelic/grounded shadow target; fine carved pediment figures become pale silhouettes against a dark blue recess, particularly `v011`. `paving` at native size shows a conspicuously homogenous pitted repeat/mortar grid; roughness and bedding should retain hand-dressed identity without flattening across paving. Quantified full-frame BT.709 sRGB 8-bit luminance (same code-value definition as the [look-dev bible](../LOOKDEV_BIBLE.md), integer-rounded Pillow values): **10/11** p02 exceed 45 and **8/11** p50 exceed 145; `paving` 87/158/185, `approach` 61/176/223, `parthenon` 62/175/213; more grounded `v014` 30/172/214, `v012` 54/117/227. Quantiles depend on framing; a ground-only detail need not match a sky/doorway view. Treat as targeted lighting/material flags, not global auto-exposure prescription or proof of shader bug. Preserve the interior bronze/gold vs shadow, then use matched source-frame same-pose before/after pairs at 9 and 15.25, target approximate p02 20–45 / p50 100–145 / p98 190–236 where applicable, and have critic score all five criteria in two consecutive rounds. Quiet archive has people=false/animals=false; flock/takeoff show architecture rather than animals. Preserve that architecture isolation; separately verify inhabited motion/sound, not an invented flock success.

### Motion interval recap (fps / peak ms)

| Round | West climb | West in | West out | East in | East out |
|---|---:|---:|---:|---:|---:|
| acanthus | 17.49 / 1300 | 48.88 / 66.7 | 47.41 / 66.7 | 40.90 / 66.7 | 45.43 / 66.7 |
| flutes | 24.87 / 250.1 | 43.01 / 133.4 | 41.68 / 66.7 | 41.50 / 66.6 | 43.79 / 83.4 |
| portico | 26.58 / 100 | 35.23 / 150.2 | 49.82 / 50 | 39.53 / 66.8 | 45.48 / 83.3 |
| pediment | 28.79 / 116.8 | 54.36 / 34.2 | 47.67 / 66.3 | 41.66 / 249.1 | 47.66 / 133.4 |
| ridge | 26.38 / 400 | 49.64 / 83.3 | 47.52 / 50.9 | 46.09 / 66.9 | 48.31 / 66.7 |
| high | 21.62 / 100 | 36.70 / 132.4 | 29.62 / 200.1 | 34.87 / 166.7 | 40.63 / 83.4 |

## Exact field itinerary and capture dependency

Do not reserve a second browser or redo another owner's capture. Once the coordinator confirms the exclusive foreground slot, jointly with `render` and `locality`:

1. Record UTC slot/process owners, machine/GPU, power/thermal and Chrome version, exact renderer/backend resolution and dynamic/post scales, repo/served asset manifest SHA, populated mode, actual hour getter and console/network history from **before** navigation. Keep the quiet mode dry/H07 and default no later monuments (Anachronisms manifest + H07). Start with WebGL 2 as comparator, no concurrent capture/bake. Capture cold boot from a genuinely fresh process/cache policy; log the policy, timed init/first-frame/settle separately.
2. **The current stock harness is not a cold-first ascent.** `captureViews` in [city-review.js](../../tools/city-review.js) times the 11 views *before* calling `ascendParthenon`, then `visitEast`. It sets the hour for each still; no arbitrary URL hour should substitute for observed state. Profile timing, dynamic scale and movement endpoint records are present; cold-vs-warm/build/hardware/console provenance are not established by the archive. A new bounded field harness or render-owner extension must run first ascent **immediately after ready, before camera warmup** and repeat after the same baseline. Capture legs with the same input path and log beginning/end hour. Separate instrumented diagnostics from bare acceptance. Current stock route is:
   - `summitPoint(westBay,-64)` (`westBay=0` current default), `westYaw`, west climb W up to 16.5 s, stop at z≥−27.55, pitch eases from .303 as z increases; porch then W to z≥−14.75 (6.5s), S back to z≤−26.93 (6.5s). Gate local station/offset, rise >6m, displacement >35m for climb, footsteps, path, no collisions/input loss, and both door legs. Check first −64..−52 m explicitly.
   - `summitPoint(0,34)`, face `westYaw+π`, W to z≤9.75 (11.5s), S back to z≥28.9 (9.8s); require east in/out each >18m, ≥8 footsteps and actual clearance. This is not the side visit below.
   - Both bilateral east loops from confirmed `athena-route.mjs`: local (x,z) metres `(0,28.9) → (0,24.894) → (0,9.559) → (0,5.4) → (±5.58,5.4) → (±5.58,−3.121) → (±8.335,−3.121) → (±8.335,2.514) → (±8.335,19.421) → (0,19.421) → (0,24.894) → (0,28.9)`. Use live input/turns and actual pose not point-teleport; maintain separate positive/negative local-X side evidence and time heading changes. Static offline route reran 2×80.713 m, 1016 samples each at ≤80 mm, zero contacts, ≤40 mm floor step; no field speed promise. Require both turns past statue/plinth and rear aisle, support/spear/shield discriminating views, unobstructed bronze-door returns and independently checked console.
3. Once root cause specific changes are owner-completed, timed production rounds with visible 1440×810 and **all 11** catalog IDs. Keep actual pose/hour/sun and dynamic setting matched. Suggested fresh unique round names (not executed): `fleet-summit-a1`, `fleet-summit-a2` with `/tools/city-review.html?scene=parthenon&round=ROUND&hour=9&profile=1` then `fleet-summit-contrast` at hour 15.25. No `retryHidden` for cold proof; a hidden retry is warm. Record actual backend and quiet mode explicitly. For each: ≥2s per static pose and ≥30fps/≤100ms, all timed legs at same budget, no contacts/input loss, zero console GL errors, warnings, 404s or missing resources; film west/east separately with `&motion=1&sound=1&film=east` (west default), not as performance evidence. Archive unique raw JSON/JPEGs and motion sound where required following [CITY_PLAN reproduction](../CITY_PLAN.md#reproduction). Compare against immutable archived images only as old baselines; actual current same-revision before/after is still required.
4. Independent cinema critic inspects both same-hour rounds and contrast at 1:1 in motion, signs five ≥9/10 criteria per accepted round and history findings resolved/explicitly bounded with period critic. No checklist, hash count, offline geometry report or isolated still can award this gate. Preserve earlier failures and route reports.

## Reproduction without a browser

```sh
node docs/coordination/evidence/fleet-summit-audit-20261219.mjs > /tmp/fleet-summit-audit-current.json
cmp /tmp/fleet-summit-audit-current.json docs/coordination/evidence/fleet-summit-audit-20261219.json
python3 docs/coordination/evidence/fleet-summit-plot-20261219.py
node docs/coordination/evidence/athena-route.mjs
node --test --test-concurrency=1 test/city-gate.test.mjs test/city-archive.test.mjs test/city-profile.test.mjs test/city-capture-metadata.test.mjs test/city-walk.test.mjs
```

Plot generator uses Pillow and creates original diagram plus [luminance values](evidence/fleet-summit-luminance-20261219.json); do not overwrite previous published timeline images when rerunning after source/archive drift. Tests **25/25** passed. Read-only independent checks validate motion statistics and file integrity; no live render, new timing, fresh console log or device verification was attempted. Await both existing owners' resolved changes, isolated slot and independent judgement.
