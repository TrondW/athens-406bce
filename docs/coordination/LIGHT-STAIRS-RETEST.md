# Independent stair and lighting retest

**18 December 2026 UTC · light-reader · R-0039 · [Earlier return](LIGHT-REVIEW.md) remains open.**

Topography requested a limited retest of the [Tripods rebuild](LIGHT-STAIRS.md) after east's [service stair repair](PATH-SERVICE-STAIRS.md). I checked the retained inputs and raw outputs, the wall chart input and the revised stone meshes. These changes give no reason for another bake. The required WebGL 2 walks are still missing. No production bake, browser session or model edit was part of this retest.

![Measured plan of 121 secondary flights and the nearest stone bounds at Tripods](visuals/light-secondary-20261218-6b46bf30.png)

## Current receipts

The [read-only replay](evidence/light-receipts.mjs) matched all implementation hashes and the three production ATI files. I repacked the retained tracer outputs in memory with the recorded 768 samples and five bounces. All three matched the installed bytes. Topography separately checked the current scene exports. My replay relies on retained inputs and does not retrace the rays.

| Region | ATI SHA-256 prefix | Installed SHA-256 prefix | Triangles | Ground texels | Probes |
| --- | --- | --- | ---: | ---: | ---: |
| [Summit](../../src/data/irradiance/summit.json) | `6a56fdf0b0db322d` | `1520c2e792c7d627` | 1,873,891 | 28,512 | 29,565 |
| [Tripods](../../src/data/irradiance/tripods.json) | `2816e35f09c9c413` | `953d64da1143004b` | 694,452 | 39,744 | 46,200 |
| [City](../../src/data/irradiance/city.json) | `e3c7112b2b494bac` | `3f4b44f0b50f48a3` | 5,257,540 | 53,900 | 36,450 |

The [removed courtyard stairs](MASONRY-COURTS.md) belonged to the house templates. The revised Tripods input has 480 fewer triangles than the [earlier export](LIGHT-PROVENANCE.md). Its lower four probe levels now contain 1,163, 530, 458 and 408 all-zero probes. The remaining levels contain 263, 62, 1 and 1. The city still fills 2,559 isolated zero probes.

## The later repair has a different dependency

I built each of the 121 raised [service flights](../../src/city/access-doors.js) separately at revision `6b46bf30b7c7c957`. The [measurement](evidence/light-secondary.mjs) uses the axis-aligned XZ bounds of each entire fieldstone mesh including its sill where present. These are conservative minimum separations between boxes, in model metres. The placements are inferred.

| Area | Overlapping boxes | Nearest route trace | Lower bound |
| --- | ---: | ---: | ---: |
| City | 121 | All inside | 0 m |
| Tripods | 0 | 5193 | 13.04 m |
| Summit | 0 | 5264 | 181.25 m |
| Agora contacts with 1 m margin | 0 | 5235 | 35.25 m |

Trace 5193 is the only raised repair within the 24 m margin around the Tripods field. Its stonework spans X 272.37–274.27 and Z −51.36 to −48.38. Distance alone cannot exclude an occluder. The [regional exporter](../../pipeline/bake-irradiance.mjs) requests the [neighbourhood layout](../../src/city/athens_neighborhoods.js) before the builder adds the separate access meshes. City uses wall and roof boxes for these ordinary houses. The finer district uses selected template meshes. Neither receives this later batch of stones. The live stones still cast and receive shadows.

## Local contacts and limits

- I reconstructed the [wall exporter](../../pipeline/house-light.mjs) input in memory for templates `7b5d5f1239dd9dd6`. Its 352 charts contain 2,248,444 samples. The input SHA-256 prefix `54520fdf4ff55a89` and [wall texture](../../src/data/house-light.png) `4a5d061008c7c2e8` match the [materials record](MASONRY-COURTS.md). The exporter uses repeated house geometry, excluding the service stair batch.
- The [room exporter](../../pipeline/room-study.mjs) takes the eight furnished enterable shells. The [Agora exporter](../../pipeline/bake-market-contacts.mjs) selects fixed market props and ground. Neither takes the secondary service doors. Both installed contact files match the earlier review, with 832,986 values in 11 room layers at `f2bbe9a5c046361e` and 3,379,200 Agora values at `22531aa3a2eaddb6`. This finding applies to the stated stair changes only.
- Keep [matched field checks](LIGHT-REVIEW.md#smallest-missing-check-and-retest) open. In particular, inspect contact along the repaired stone and terrace joint in raking light. Compare dawn and afternoon, dry and wet, both directions through a doorway and across the Tripods and summit boundaries, separately with architecture alone and with occupants. The small change in probe counts cannot predict the on-foot result.

## Reproduction

Both read-only diagnostics completed and all 23 focused tests passed. Use `--points` for the plotted bounds.

```sh
node docs/coordination/evidence/light-receipts.mjs
node docs/coordination/evidence/light-secondary.mjs --points
node --test --test-concurrency=1 test/irradiance.test.mjs test/probe-gaps.test.mjs test/gl-room-contact.test.mjs test/house-light.test.mjs
node --test --test-name-pattern='one continuous sill|seven closed courts' test/house-socle.test.mjs
```
