# Wild herbs of the two riverbanks · 21 December 2026

The summer crossing discussed in [Urban flora](../URBAN_FLORA.md) supports a damp margin. Exact species, positions and flowering stages here remain conjectural for 406 BCE. Modern Greek range comes from Kew for [Lythrum salicaria](https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:147990-2) and [Juncus inflexus](https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:443065-1).

- [Loosestrife morphology, p. 116](https://resources.ipmcenters.org/resource.cfm?rid=14521&vid=14900#page=116) informs two quadrangular stems with opposite lanceolate leaves, interrupted tiers of six-petalled flowers, spent calyces and terminal buds. Three crossed masked faces per spike share an original 512 px procedural texture. 108 triangles.
- [Hard rush morphology](https://www.worldfloraonline.org/taxon/wfo-0000776625) informs nine glaucous stems with brown bases. Three carry lateral fruits below an upright bract. Triangular sections approximate cylindrical culms within 108 triangles. Fine fruits fade against gravel at distance.

## Matched Chrome walk

[Before](visuals/bank79-before.png) and [after](visuals/bank79-after.png) at the Ilissos bridge, 16:12. Compare the [Eridanos before](evidence/bank79-before-p0-bend.png) and [after](evidence/bank79-after-p0-bend.png) at 17:45. Leaves now run up stems, flowers stay on spikes and slender rushes open views through to the bank. Existing rotations, sizes, path exclusion and distribution remain in force. No garden edits.

[Harness](evidence/bank79.mjs) used Chrome on M4 Max, 1024 × 576, 20 forward and turning frames from each of six starts. Compare starts at 1:1. Endpoints depend on frame time. Both bookings released, 0bc02033-8f12-4e8a-9ca9-0b2b7bf7211d and cc75b057-1cf1-43bc-b22e-bdcf860407fd. No hidden events, warnings, errors or failed resources.

| Walk | Before median / p95 ms | After median / p95 ms |
|---|---|---|
| Architecture | [66.6 / 100](evidence/bank79-before-p0-report.json) | [65 / 149.2](evidence/bank79-after-p0-report.json) |
| Inhabited | [66.7 / 133.3](evidence/bank79-before-p1-report.json) | [67 / 200.4](evidence/bank79-after-p1-report.json) |

Tail times worsened, including the inhabited shade control. This shared-host run cannot establish the cause or certify performance. Recheck in isolation before a performance verdict. Plant and bake owners should compare [before](evidence/bank79-before.json) with [after](evidence/bank79-after.json). Only riparian-growth.js (324e6119 → 101de83d) and new bank-herbs.js (21bb99d5) changed in the source manifests.

All 26 tests passed with `node --test test/{bank-herbs,riparian-growth,gl-finish,ilissos-shore}.test.mjs`. Global check reports changed tasks and changed slice-people milestone 20261221T224951539Z. Keep open. Shared Git index read-only. [Verified portable commit](evidence/bank79.bundle) 7c51c3a contains the two modules and new tests.
