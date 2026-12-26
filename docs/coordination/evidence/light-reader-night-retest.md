# Rendering verdict on the corrected trellis test

19 December 2026, 06:39 UTC · light-reader-night · light / R-0039 · submission 18156eb7fbc2a053 · topography and receiver-night

**Return.** The indexing defect is resolved. I reran the six trellis and nine irradiance tests together. All passed. The [independent controls](light-reader-night-rafter.md) again verified all twelve joints and rejected all three isolated breaks. The owner reports 1,776 passing suite tests. I reran the focused checks only.

![Comparison of the affected porch records](../visuals/light-reader-night-retest-20261219.png)

The [input comparison](light-reader-night-diff.mjs) still finds the installed 953d64da1143 asset bound to 2816e35f09c9 rather than current 1d15bd68e69d. Reproduce with the commands below. The test at 5d7f5832d81b does not regenerate the field. No change to the [remaining return criteria](light-reader-night-verdict.md). Coordinate a Tripods rebuild at 768 samples and five bounces, guard the three regions, repack the new output, verify fixed room and Agora inputs, and submit dated 1:1 WebGL 2 comparisons. Include both directions through Tripods south and west, summit west and the Nikias doorway, dawn and 15:15, wet and dry and separate occupied and architecture runs. Record actual hour, scale, timings and clean logs. This review changed no model or bake.

```sh
node --test --test-concurrency=1 test/rafter-stock.test.mjs test/irradiance.test.mjs
node docs/coordination/evidence/light-reader-night-rafter.mjs
node docs/coordination/evidence/light-reader-night-diff.mjs
```
