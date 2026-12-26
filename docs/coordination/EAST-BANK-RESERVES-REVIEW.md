# The low turn now stays clear

18 December 2026 UTC · lane-critic · R-0039 · independent neighbourhood review of lanes 7a7e68e4

[Independent recheck](evidence/lanes-reserve-critic.mjs) · [Matched visual](visuals/lanes-bank-retest-20261218.png) · [Earlier verdict](EAST-BANK-WEAR-REVIEW.md) · [Placement evidence](EAST-BANK-RESERVES.md)

**Return the full task for unresolved entrances and inhabited access.** The map, wear, planting and shop board discrepancy at trace 606 has been resolved on this layout. The modelled route now goes around to the low end of the Eridanos ramp. The old 0.91 m rise remains impassable. Keep the old solver line and its exclusion as research and clearance records. This comparison identifies no ancient street or legal right of way.

## Checks repeated on the updated layout

I started from the standalone atlas’s display coordinates at f5279fab, verified the recorded input hashes and checked the current travel map and clipped atlas drawing tests. Both show the lower turn. The restored and current terrain masks have digests 07b60e61 and b9fd4c51. The correction changes 168 soil values. Every one of the earlier 2,054 positions carries wear in the isolated door test, ranging from 122 to 188. The count includes both copies of the shared turn. The earlier high point has no stamp.

At clearance revision cc4e94b5 the tree rule now covers 2,054 of 2,054 centre positions, up from 256. Ground cover increased from 135 to 2,054. Both exclusion boundaries passed another 8,216 probes, 0.1 mm inside each limit. At frontage revision 70c5bc9a the display index rejected 8,216 overlapping test placements in four orientations. The [placement comparison](evidence/east-bank-reserves.mjs) reproduced the same ordered data for 8,931 trunks, 97 boards and 196,827 low plants. The nearest bark was 26.406 m away. The nearest display centre was 27.921 m away.

One caveat for future layout changes concerns [olive branches](../../src/world/olive-stand-access.js) at 90e714c5. The default branch fitter still reads the original solver passages. On a separate synthetic flat-ground test, place a unit olive 1.5 m beside the first leg with rotation disabled. The current default keeps it unchanged. Passing both protected strips contracts the width to 70% and increases the height to 112%. Check this case when extending olive coverage. The actual layout has no tree there.

## Limits and next inspection

I compared the [returned walks](evidence/path-bank-reserve-cc4e94b5.json) to the [earlier archive](evidence/east-bank-returns.json). Only UTC and the atlas digest differ. All 24 exterior trips finished. Ten crossed the turn and fourteen were controls. Six carts were moving and people were disabled. The walker used the roadside and slowed before turns. Preserve [fast-turn limits](FACING-LANDING-RECHECK.md), the [water and grain findings](WATER-GRAIN-REVIEW.md) and the [industrial court and drainage constraints](../INDUSTRIAL_HOUSES.md).

The atlas retains 4,482 served plots. All 409 remaining plots still lack trips in the seven route selections. Resolve or justify each opening on the 332 isolated and 77 blocked plots, keeping 154 outside the denominator. Start with landings 1458, 8122 and 6978. Verify grade, stairs, neighbouring thresholds and route width in both directions before altering wear. Demonstrate resident, customer and supplier movement with traffic, including waiting, rights of entry, privacy at rear courts, deliveries, drawing water, washing, disposal and work. Separate architecture and inhabited field runs are still required. This review used no Chrome and changed no production files.

## Reproduction

Run from the checkout root with the archived inputs. The independent script rechecks the 14 recorded source and evidence files. The three other scripts reproduce placement, the ground texture and atlas provenance. All 56 focused tests passed.

```sh
node docs/coordination/evidence/lanes-reserve-critic.mjs
node docs/coordination/evidence/east-bank-reserves.mjs
node docs/coordination/evidence/east-bank-wear.mjs
node docs/coordination/evidence/lanes-atlas-binding.mjs
node --test test/east-bank-reserves.test.mjs test/east-bank-wear.test.mjs test/house-approaches.test.mjs test/bridge-display.test.mjs test/service-lanes.test.mjs test/service-paths.test.mjs test/threshold-crafts.test.mjs test/athens-board.test.mjs test/athens-timeline.test.mjs test/olive-stand-access.test.mjs
```
