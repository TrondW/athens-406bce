# The current Eridanos portal can return the underside of a stone

20 December 2026 Pacific · alley33 for path-clearance · local 87fd175 · diagnostic with no production edits

**No downward support selected in 874,144 current road, lane, door and path samples.** The [raised-block finding](ALLEY33ROAD.md) remains specific to the proposed lift. A broader check found a separate defect at the eastern Eridanos portal. Keep the existing [bakery return](PATHFRESH19.md), grade, approach and occupied tests open.

![The current support versus top ray at two portal probes](visuals/alley34.png)

## What was sampled

The [diagnostic](evidence/alley34.mjs) loads a second copy of the [production sampler](../../src/living/crowds.js) with instrumentation to label the highest accepted triangle's winding. It does not change either the height tests or the selected height. It uses roads, living props and neighborhoods with people and animals off. Single-point wheel queries avoid the follower's cache and ankle offsets.

- 562,557 samples on the six [returned paths](PATH-SIX-RETURNS.md) from their upper flights to the final directed path vertex. Segment centres and ±120 mm offsets, 10 mm or finer. Counts include duplicate ends and shared paths. This excludes the final street-axis extension.
- 64,024 flight samples on the four north-block entrances, 10 mm pitch from the wall to 1.05 m and ±0.75 m across. South Road U −40 to +38, V 10 to 16, and two adjacent lanes from V 16 to 40 supplied 188,881 and 58,682 further samples at 50 mm pitch.
- A separate stress test queried 15,109 retained downward triangle centroids within ±1,100 m on both axes. 157 chose a downward coping face and 297 chose downward bridge stone. These are targeted samples, not a failure rate for ordinary travel.

## Reproduce the two hits

The [independent ray test](evidence/alley34-bridge.mjs) uses the uninstrumented sampler with roads alone. At (−415.279806, −552.898783), standard foot and wheel calls give Y 57.976074 m on a downward coping face. At (−414.420827, −547.199117), both give Y 57.673890 m on a downward stone bevel. The upward-facing top is 58.112076 m at both. Neither static 0.42 × 1.72 m capsule resolves against a solid in the prepared world. This does not establish an accessible approach.

The sampler tests squared slope and only rejects downward faces for tagged instanced climbs. Both [masonry meshes](../../src/city/athens_roads.js) are merged and the default 1.55 m limit rejects the upper surface. Simply filtering winding cannot restore that height. The coping's highest sampled vertex is 1.923 m over the DEM. The isolated trial sets only that mesh's existing support metadata to `walkable=true` and `walkableMaxLift=1.95`. Both top rays match, and none of the 15,109 centroid queries selects a downward face. No universal change to the lift cap. This option also admits other coping tops in the same batch. Inspect parapets and bank transitions for unintended climbing before adoption, or separate the portal caps. Validate bank approaches, both directions and occupied movement in Chrome. No live motion approval.

Reproduce in the repository with installed terrain. [Hashes](evidence/alley34.sha256) · [plot](evidence/alley34-plot.py). All 22 related tests passed.

```sh
shasum -a 256 -c docs/coordination/evidence/alley34.sha256
node docs/coordination/evidence/alley34.mjs
node docs/coordination/evidence/alley34.mjs --coping
node docs/coordination/evidence/alley34-bridge.mjs
node --test --test-concurrency=1 test/{eridanos-footbridge,agora-quarters,residential-paths}.test.mjs
```
