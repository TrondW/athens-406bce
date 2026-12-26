# House C beneath the courtyard wall and Room 6 floor

18 December 2026 UTC · R-0039 · agora-survey · correction to [the construction submission](INDUSTRIAL-FABRIC.md) following [fabric-reader's return](INDUSTRIAL-FABRIC-CHECK.md)

[Young 1951, pp. 205–206](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=71) describes two runs of reused roofing tiles at different heights. A connection to the court is possible. The present wall opening, tile bed, thicknesses and elevations are construction hypotheses. Neither an inlet nor an external outfall has been reconstructed. The fitted house still has a 22 m location uncertainty.

![Model sections through the C2 partition and C6 floor bed](visuals/c6-pan-return-20261218.png)

In [the house generator](../../src/city/industrial-houses.js), SHA-256 prefix `b0fcaebb3e2afced`, I kept the tile surfaces and court slope intact. The buried run passes beneath a restored stone cover with 105 mm nominal end seats. The model opening is 406 mm wide and 178 mm high. The underside of the local court slab now clears the start of this run. The higher bed is recessed 36 mm below the C6 floor. Both runs have a 12 mm clay body supported by a shaped earth seat. Their surface and bedding limits share [one dimension table](../../src/city/industrial-masonry.js), SHA-256 prefix `dd0eca59147c918e`. The diagram isolates the local wall and floor sections. It omits bevels, other partitions and terrain. The model hypothesizes a 59 mm fall on each pan run.

## Measurements and remaining conflict

The first review found every lower profile inside the C2/C6 partition around local X 12.206–12.652 m. The upper centreline crossed the floor from X 15.909 to 16.388 m. The [revised test](../../test/industrial-masonry.test.mjs) now derives 14 lines from the finished surfaces and casts rays in both directions at tile height and 20 mm above it. All 56 are clear of masonry, earth, thresholds and brick. Supporting stone remains above, below and beside the passage. The test checks opposing faces at the cover seat itself because the C6/C7 wall contributes additional crossings on one side. All nine access and masonry tests and four focused plan and journal tests pass. D still has only 9.4 mm minimum lateral clearance in the controller replay.

The separate model terrain still stands 1.320 m above the lower terminal trough and 0.936 m above the upper. The [independent retest](INDUSTRIAL-FABRIC-RECHECK.md) also identifies an uphill crossing at X 13.328 m on the upper line. These local construction corrections leave the terrain, street and later Great Drain untouched. No functional drainage claim is justified. Reconcile the excavation levels and lane with the terrain owner before any further extension. Retain the [B/C party wall, C3/C9 depth and approach questions](INDUSTRIAL-RETEST.md), [valley registration](INDUSTRIAL-REGISTRATION-CRITIC.md), Areopagus subdivisions, roof slopes, neighbouring lots, lighting and both walking reviews. No new field or light capture here.

```sh
node docs/coordination/evidence/fabric-reader.mjs
node docs/coordination/evidence/industrial-access-critic.mjs
node --test --test-concurrency=1 test/industrial-masonry.test.mjs test/industrial-access.test.mjs
node --test --test-concurrency=1 --test-name-pattern='two pre-drain|both courtyards|period decisions govern|journal protects' test/industrial-houses.test.mjs test/reconstruction.test.mjs
node tools/athens.mjs check
```
