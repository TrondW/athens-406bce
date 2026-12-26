# Tripods to Agora · revised register · 21 December 2026

[Current register](evidence/props76-r2.csv) and [generator](evidence/props76-r2.mjs) replace the first inventory after [propscritic76's return](propscritic76.md). The [original rationale, ranked twelve, camera method and limits](props76.md) still apply. All 218 earlier rows match field for field. The 11 additions bring the total to **229** within 200 m, **167** motion candidates and **140** with a projected saved shot. Across all rows, 26 keep, 145 thin and 58 remove. These totals include 62 unprojected precautions. The image checks below add two individual confirmations to the twelve earlier crops. Visibility elsewhere remains an estimate.

## Missing fixture and related batches

I had counted the district watering troughs in living props and overlooked the independently instanced stone and water in [bread-oven.js](../../src/city/bread-oven.js#L175). Replaying all four [street-supply sites](../../src/city/street-supplies.js#L17) gave the following results. All four positions are conjectural.

| Site | Check | Recommendation |
|---|---|---|
| WT01 | 171.5 m nearest, zero projections | Thin duplicate supply points only after checking local animal use. |
| WT02 | (235.66, 49.65), 10.5 m nearest, 16 motion hits | Keep as a distinct watering point. The [original quiet frame](visuals/props76-r2-trough-20261221.jpg) at 17:45 outward 28 shows the blue surface and stone behind the marker, projected centre (314,343). Preserve the approach and check the stone collider if moved. |
| WT03 | 128.9 m nearest, zero projections | Thin discretionary repetitions, subject to a theatre view. |
| Fourth site | (−730.38, −820.68), outside radius | No route proposal. |

I rechecked all nine sanctuary washing sites in [living props](../../src/city/athens_living_props.js#L2212). Q01 retains its ID. Q02 and Q03 at (94,144) and (110,152) are added as conjectural surplus bowls, neither projecting here. Removal requires direct inspection from that precinct. The other six lie outside the radius. The open industrial court F trough in [Agora layout](../../src/city/agora-layout.js#L42) also lies outside the radius at (−449.47, −224.62). Its plastered form has a separate [excavation rationale](../AGORA_QUARTERS.md). The test excludes private court fittings and shop counters as before.

## Daylight and work

The [17:45 return frame 313](visuals/props76-r2-oven-20261221.jpg) shows the low domed OV04 at (670,228) immediately right of the wreath pedestal. Smoke also rises from separate bowls at X02 and X05. The [oven batch](../../src/city/bread-oven.js#L166) supplies coals and smoke to all six ovens. Four fall within this register. Keep OV04 with OB01, its associated bread board. Thin repetitive placement of OV01, OV02 and OV05. Keep the separate BS01 bread stand if serving a transaction. OB01 and BS01 are additional work surfaces for context, outside the original seating count.

**Baking** in the CSV is a conjectural activity rule. Show daylight heat only during a firing or baking cycle. Let the coals recede as the oven cools and omit sustained smoke while idle. A nearby oven cannot justify lighting adjacent street bowls. X02 needs its own active process and X05 remains a removal candidate. The quiet view alone cannot establish that anyone is baking. No changes made to runtime, lighting or collision.

## Checks

The [archived shot hashes and poses](evidence/props76-cameras.json) and [source manifest](evidence/walk76-a-inputs.json) are unchanged. Reproduction matched exactly, all 88 tests passed and reconstruction checks passed. The shared desk still flags coordination, civic, timeline and fire-smoke. Independent period recheck requested.

```sh
node docs/coordination/evidence/props76-r2.mjs | cmp - docs/coordination/evidence/props76-r2.csv
node --test --test-concurrency=1 test/{agora-quarters,hearth-masonry,street-supplies,agora-stoa,choregic-sites,choregic-sprays,civic-water,doorway-herm,gl-brazier,peripatos-herm,tripods-ground}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```
