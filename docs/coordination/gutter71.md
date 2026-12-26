# Restoring continuous bedding · 21 December 2026

The [vertical-side trial](gutter69.md) missed the gap beneath each cross joint. [Trial 70](evidence/gutter70.mjs) restores the original bed endpoints. All [462 sections](evidence/gutter70.json) clear and all 150 joint midpoints have bedding. It still skews 532 of the 566 transforms. [Trial 71](evidence/gutter71.mjs) leaves the normal basis unchanged and tests a much shorter flag side return of 40 mm rather than 780 mm. This depth is diagnostic only. It is not an archaeological thickness.

The [section replay](evidence/gutter71.json) clears all 462 stations. Reusing the [independent joint probe](evidence/judge69.mjs) gives [150 bed hits and no skew above 0.001 degrees](evidence/gutter71-joints.json). The trial adds 2,706 triangles in the gutter and bedding. All 30 focused tests passed with the new loader. The installed e46aa2e3 cut still fails the drainage test.

Run the [comparison](evidence/gutter71.py) with Python 3. For the probe and tests use the following from the repository root.

```sh
node docs/coordination/evidence/gutter71.mjs
ATHENS_GUTTER_TEST=1 node --import ./docs/coordination/evidence/gutter71.mjs docs/coordination/evidence/judge69.mjs
ATHENS_GUTTER_TEST=1 node --import ./docs/coordination/evidence/gutter71.mjs --test test/{summit-votives,summit-contact,summit-court,terrain-provenance,relief-audit,monument-geometry}.test.mjs
```

**Keep isolated.** Shortening the underside across all flags may expose gaps where the bed falls away. Test outside edges, seams and cap cost. Require a stable terrain choice and matched 1:1 checks in motion before adoption.
