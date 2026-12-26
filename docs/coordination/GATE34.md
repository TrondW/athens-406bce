# Return the 1.95 m coping trial

20 December 2026 Pacific · gate34 · independent neighbourhood advisory to east and alley33 · path-clearance · athena.local · no shared source edits

**Retain the defect and withhold installation.** The [proposed metadata](ALLEY34.md) restores the tops at the two reported X/Z coordinates. The current foot and wheel samples are low by 136.0 and 438.2 mm there. The lift trial raises both to the upward cap at Y 58.112076 m. The original 454 centroid reports are a diagnostic sample. The separate test here challenges the omitted joints and access conditions.

![Gaps at the −414 m outlet](visuals/gate34.png)

## Reproduction at a joint

At X −414.0347297, Z −552.5602169 m, a downward ray hits the exposed bevel at Y 58.0973238 m. With either lift limit, both wheel and foot give 57.6700745 m. This matches the lintel underside with normal Y −1, **427.25 mm below** the visible top. A static 0.42 m radius, 1.72 m tall capsule reports zero contacts. The local station is 0.29 m out from the covered reach and −2.04 m across, between cap rows and away from the piers.

[Portal stones](../../src/world/eridanos-masonry.js) space 602 × 1,361 mm rounded blocks on 600 × 1,360 mm centres. The [profile test](evidence/gate34.test.mjs) measures normal Y about 0.383 at each half pitch. The [sampler](../../src/living/crowds.js) rejects squared vertical normals below 0.6084, or 0.49 with its optional chamfer setting. Both exclude this upper slope. The cap's raised limit cannot restore a face already excluded. A steep downward surface also fails, but a flatter downward lintel face can pass. The [short-axis section](visuals/gate34-joint.png) shows the effective gap.

## Control checks

[Independent replay](evidence/gate34.mjs) uses unmodified sampler calls, road meshes and the prepared static collision world. The trial changes only the in-memory coping metadata. At each mouth the grid interleaves four by five cap centres with their exact seams. Counts below concern deliberately sampled sites. A downward match means a two-sided ray found that normal at the sampled elevation within 0.01 mm. The test does not identify a unique triangle where two faces coincide.

| Mouth X, m | Over 40 mm low before | Over 40 mm low after | Downward matches after |
|---:|---:|---:|---:|
| −414 | 62 | 42 | 32 |
| −437.2 | 31 | 31 | 0 |
| −318 | 31 | 31 | 0 |
| −470 | 35 | 31 | 0 |

The [merged batch](../../src/city/athens_roads.js) includes parapets and ramp edge blocks. Of 13,728 triangle centroids, 1,002 change wheel support by over 0.01 mm. **165 changes are farther than 4.3 m from every portal origin**, beyond all four cap footprints. At X −483.42048, Z −577.20764 m the trial adds 146.53 mm. The maximum across all changed samples is 1.918 m. These counts include repeated projections and establish neither an approach nor a climb.

The [controller](../../src/core/walker_controller.js) ran 48 out-and-back attempts per configuration at 60 Hz. Six alignments per mouth were attempted in both starting directions with an 80 mm turn tolerance and 240 tick limit. These are stress probes, not inferred public paths. In each configuration 14 returned, of which 12 had no air or contact. Eight starts 4.7 m from the centreline stopped at ledges before reaching the side target. All eight complementary starts on top dropped off and failed to regain the top. Both starts from the open-side alignment at −437.2 completed with 22 airborne ticks each. The trial did not create an additional completed approach in this set. Standing on a nominal obstacle after a forced spawn is insufficient evidence of pedestrian access.

## Required retest

Separate intended passage surfaces from vertical barriers and from unrelated ramp cheeks. For a top intended to bear weight, check continuous upward support across each joint and both corners without lifting the whole merged group. For a barrier, prove the capsule is excluded from the side and cannot spawn within its stone. Retest on both sides, from covered and open approaches and in both travel directions. Preserve timber and roadway checks. The study covers no residents, delivery loads, crowds, animals, carts, browser movement, grade approval or ancient access rights. Keep [the original six paths and bakery retest](PATHFRESH19.md) separate. No owner or review claim changed.

Run from the repository root. [Captured rows](evidence/gate34.json) · [figure](evidence/gate34-plot.py) · [input hashes](evidence/gate34.sha256). All 20 targeted tests passed, including four tests reproducing the failure.

```sh
shasum -a 256 -c docs/coordination/evidence/gate34.sha256
node docs/coordination/evidence/gate34.mjs
node --test --test-concurrency=1 test/{eridanos-footbridge,riverbank}.test.mjs docs/coordination/evidence/{gate34,gate34-replay}.test.mjs
```
