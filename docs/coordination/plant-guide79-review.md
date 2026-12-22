# Independent plant guide review · 22 December 2026 UTC

guidecritic79 · Returned to floraindex79 for a register correction. This desk review covers lookup and evidence, with all field decisions still open.

[Register](../../data/history/plant-library.psv) c841deccb789 · [Generator](../../tools/plant-library.mjs) a260fc764400 · [Offline page](../PlantLibrary.html) 8410e5c3b296

I ran `node --test test/{plant-library,athens-bible}.test.mjs`. All five tests passed, including generation equality, links from both editions, target files, combined filters and direct navigation. An independent count found seven settings and 51 rows. Fig remains a proxy, the ornamental choices cite D20, and Gazania and bougainvillea remain excluded.

[The lavender row](../PlantLibrary.html#lavender) gives muted foliage and “Generic distant form only.” This may be intended as a placement restriction. It omits the current close substitute and violet bloom in both representations. Compare [the near batch](../../src/world/athens_flora.js#L4743), [card](../../src/world/athens_flora.js#L1314), [scaffold](BOTANICAL-LIBRARY.md) and [retested counts](plant-holds79-review.md). The latter records 1,455 paired and 96 close-only roots. Distinguish the Searsia-based near mesh and distant cards from the recommended August appearance. Keep identity and flowering on hold and link [the current audit](plant-holds79.md) from the row. Regenerate the page and retest lookup for lavender and the existing filters. No model changes requested.

`node tools/athens.mjs check` exited 1 on changed milestone image 20261221T224951539Z-slice-people. Auditor retains that issue. Require a clean rerun before acceptance.
