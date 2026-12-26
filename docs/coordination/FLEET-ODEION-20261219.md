# Odeion of Pericles — archival and continuous access audit

19 December 2026 UTC (18 December Pacific), fleet-summit; scene-odeion, D09/R-0039 evidence-only lane. Independent cinema review requested. **Not live field acceptance;** no shared architecture/history/terrain/score/bake changed. Parthenon is still first outstanding scene.

![Original diagram of CPU stair/porch and old camera measurements](visuals/fleet-odeion-20261219.png)

## Historical and source boundary

[Source history record](../scene-reviews/odeion.json) and generated stable [study-odeion](../../data/history/athens.json) agree. All three findings explicitly interpretation. Four tiled slopes and single summit follow the description; 14.5m rise, pitch and tiles are estimates, a central skylight is possible, and the fantasy collar, lantern and finial must remain excluded. Proposed 62.4 × 68.6m hall, nine Doric south porch columns at 6.15m, two paired south doors plus side doors are reconstructive choices, not certain recovered dimensions/order. Bronze rings, straps, grilles, paving and two stair lengths are conjectural. No new historical inference. The source says exterior only; prior observations explicitly leave movement through the hall/interior lighting open.

[Audit runner](evidence/fleet-odeion-audit-20261219.mjs), [full raw JSON](evidence/fleet-odeion-audit-20261219.json): 24 archival reports, 72 frames, 57 declared SHA-256 matches and 15 older valid-dimension images lacking hashes; zero missing, invalid or mismatched frames. 13 technical still pass reports. These are old archives, not proof of current geometry build or continuous motion. Actual native latest anemone-city v001/v002/v003 inspected 1:1: high oblique roof shows continuous tiled slopes and single summit, elevated south side view shows raised terrace/stairs, shaded porch shows closed timber doors, dark bronze fittings, aligned paving and fascia. The hall interior cannot be seen. No unseen visual failure invented.

| Latest old round (16 December UTC) | v001 fps / worst ms | v002 fps / worst ms | v003 fps / worst ms |
|---|---:|---:|---:|
| anemone-city | 53.50 / 33.6 | 44.99 / 33.5 | 42.50 / 50.0 |
| myrtle-city | 58.50 / 33.3 | 42.50 / 34.4 | 47.00 / 34.9 |

Exact current input SHA-256 values stored in raw JSON; key prefixes: odeion.js cd5e365a17a1, odeion-finish.js 7363adbd3f29, athens_monuments.js ec5a086049ed, collision_world.js 7e3b3fe55bdb, crowds.js e6306cfae6c2, athens_heightfield.js ebba32e3816e, monuments_406bce.js 65006a8f47a2, city-views.mjs 9cd67ef58c25, city-scenes.mjs f8ef31e907b9, scene source ab38d4041b33, terrain meta/core/macro 5a247c34ab35/7a2c4490a326/c53ed3ac9835. Current floor from production mesh and calculated terrain placement both 100.10607808076712m.

## Three release-critical discrepancies

1. **Elevated archives cannot prove both climbed flights; naive south midline hits the central column.** Project old actual archived camera positions onto current walk mesh: v001 eye local [-42.004,18.0023,−73.9989] is 5.5412m above current walk surface; v002 [−42.0015,−.2465,73.9972] is 15.185m above it; v003 [9.6107,1.6352,31.72] is 1.6369m above porch. Only last resembles a normal 1.68m eye, not actual input history. Current floor triangles and all monument/prop static collision populated with production functions; no simulated rendering. At ≤.04m spacing, six west lateral trajectories u=±2.75,±1,0,.1 (21m), six south u=±3.15,±1,0,.1 (33.2m) give 8,142 samples, zero capsule contact positions and zero >.203m vertical jumps. Max steps west .1912m, south .1914m, centre rises 8.7592m and 15.4381m respectively. The straight line from [0,69] to [0,29.8] meets intended central column (45/981 contact positions; first [0,34.72] monument:odeion-column). Do not remove historical interpretation to make direct access easy. Reproduce side-bay turn below. This is testable route diagnosis, not current live player proof.

2. **Exterior-only model vs unresolved through-hall scope.** Native v003 shows closed timber; source explicitly says exterior only, but archival observations leave hall movement/lighting open. Current plan backs all four door leaves with collision: 2.1m normal approach/crossing probes, each 33 colliding samples at jamb. A through-hall walkthrough would currently fail, by design, not a newly introduced door bug. Review and explicitly agree exterior-only acceptance with the responsible historical/cinema owner; if through-hall is intended, it requires a separate validated interpretation and build before any interior claim. Existing task criterion focuses on actual porch access, ring pulls, paving and tile/fascia, so first preserve the exterior. All four historical door placements remain conjectural.

3. **Partial historical contrast is not current complete contrast or motion.** 12 rounds have hour signature 16.2/16.4/9.8 (e.g. city-bedrock, city-terrain, city-attica), the other 12 including both newest have 16.2/16.4/16.2. This older contrast in v003 cannot establish an entire contrasting current walk, exact current hashes/lighting or two complete matching reviewed same-hour rounds. Marjoram v002 peaked 166.6ms, Daybreak v003 16.9fps/267.4ms. Do not attribute these old runtime peaks to a particular shader or assert today's scene failed merely because old static reports did. The two latest static reports are technically strong but not motion, console, populated or five-category independent same-hour reviews. Need current live matched passes.

## Proposed exact actual route

CPU-validated X/Z local coordinates relative to current Odeion mesh; connect in actual input, record terrain and pose rather than teleport. West toe [−54,0]→[−33,0]→[−33,35.5]→[−27.675,35.5]→[−27.675,31]→[−3.075,31]; reverse same. 90.925m each way, 2,276 samples each, no hit or >.203m rise. South toe [0,69]→[0,35.8]→[3.075,35.8]→[3.075,31]→[3.075,29.8]; reverse same. 42.275m each way, 1,058 samples each, no hit/vertical jump. Traverse porch from [−3.075,30.5] via [−3.075,31] and [3.075,31] to [3.075,30.5], reverse: 7.15m per direction, 181 samples per direction, .0102m maximum step, no hit. Look at closed ring pulls and threshold at actual eye height, down paving joints and along overhead fascia rather than attempting hall entry. Reopen scene criterion if historical owner requires an interior.

After coordinator explicitly hands off exclusive Chrome and first-gate priorities permit, capture cold and warm whole actual climbs and returns including adjacent path. Keep v001/v002/v003 authored comparisons at native 1440×810; separate quiet architecture and inhabited walkthrough. As corrected by independent critic, two complete current fixed-hour=16.2 all-view sets and one complete fixed-hour=9.8 all-view contrast (record actual hour getters); mixed authored 16.2/16.4/16.2 timing sets are diagnostic only plus matched human-eye route stops at 16.2 and 9.8. At every pose ≥2s, ≥30fps/≤100ms including actual moving legs, no GL/resource errors, missed input, collisions, floating/seams, or excessive repetition. Check real continuous ascent and descent, turn by the column rather than through it; assess stone contact, dark ring vs shade, repetitive tile/paving and fascia, roof silhouette and surrounding route. Independent critic reviews both pairs + contrast at ≥9/10 across lighting, material, composition, movement, rendering and motion/console. Save current revision, resource and profiler log, backend/power, device and screenshots. Current climb audit is CPU only: no live motion, full player controller, people, shader or real visibility guarantee.

Ownership handoff note only: coordinate terrain/path/collision and markers with topography/east/hills, finish with materials, runtime with render, history with register owner topography. Keep cinema independent. No shared owner artifacts touched.

## Reproduce

```sh
node docs/coordination/evidence/fleet-odeion-audit-20261219.mjs > /tmp/fleet-odeion-current.json
cmp /tmp/fleet-odeion-current.json docs/coordination/evidence/fleet-odeion-audit-20261219.json
python3 docs/coordination/evidence/fleet-odeion-plot-20261219.py
node --test --test-concurrency=1 test/odeion.test.mjs test/gl-odeion-porch.test.mjs test/city-gate.test.mjs test/city-archive.test.mjs test/peripatos.test.mjs
```

**45/45 targeted tests passed**, no skips. Independent cinema **return** required: missing exclusive live climbs, actual current visual rounds and contrasting-hour proof, deliberate exterior scope confirmation.

Independent review: [FLEET-CRITIC-ODEION-20261219.md](FLEET-CRITIC-ODEION-20261219.md) returned changes after exact independent audit replay, native frame inspection and 45/45 tests. Gate wording corrected above. No current motion/contrast or history-scope approval inferred.
