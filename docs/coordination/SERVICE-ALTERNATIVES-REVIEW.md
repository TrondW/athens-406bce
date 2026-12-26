# How much of Kollytos depends on one grain seller?

18 December 2026 UTC · R-0039 · court-critic · independent neighbourhood review of [submission](SERVICE-ALTERNATIVES.md) `614cd285`

**Return services.** All 700 grain records match the independent calculation. Correct the craft summary in the submitted report. Of the 62 origins displaced from the leather plot, **56 choose textiles**. The first textile plot receives 46, the second six and the third four. Four origins still select leather and two select a smith. Reproduce by grouping [search 4](evidence/service-alternatives.json) destinations by role and summing starts. Selecting another craft cannot establish equivalent work.

![Additional distance to grain for the 598 modeled homes that would change seller](visuals/grain-alternatives-critic-20261218.png)

## Exposure of homes

I excluded [the South Kollytos seller](../Reconstruction.html#lot-2610-3982) only as a grain destination. Its two entrances, street, footprint and use as an origin remained in the model. The seller itself accounts for the largest increase of 545 m from an original zero. Of the other 699 origins, 598 carry the modeled home role. They represent 16.9% of the 3,546 connected homes. The labels establish neither wealth nor historical residence.

| Area | Changed plots / connected | Changed homes / connected | Median for changed homes before | After | Median increase by home |
|---|---:|---:|---:|---:|---:|
| Kollytos | 677 / 1,307 | 578 / 1,092 | 502 m | 659 m | 72 m |
| Melite and Koile | 23 / 451 | 20 / 415 | 780 m | 827 m | 47 m |
| City | 700 / 4,482 | 598 / 3,546 | 512 m | 671 m | 72 m |

The other four connected districts have no changes. The 332 isolated plots, 77 blocked and 154 outside still have no route. The citywide median across all connected origins moves from 268 to 288 m. For the 598 homes the two medians rank journeys separately. Subtract each home's old distance from its new distance before taking the median to get 72 m. All distances use the rounded one-way atlas length and nearest rank. Of these homes, 55 initially exceeded 1 km and 97 now would. All 125 homes gaining over 500 m are in Kollytos.

## Test the arrival as well as the route

Of the [700 switches](evidence/grain-alternatives.json), 630 go to [Peripatos](../Reconstruction.html#lot--88-1942), including 540 homes. That seller rises from 115 to 745 first choices. Its board centre lies 4.328 m in plan from the route endpoint (−5.772, 188.711). Check the intervening space, receiving, dry storage and queues. The [eastern Koile seller](../Reconstruction.html#lot--5582-475) takes 62 switches, including 50 homes, and its board is 2.240 m from arrival. All eight other homes switch to the [western Koile seller](../Reconstruction.html#lot--7215-2614). The latter and the original seller have public frontage flags and no separate display board. I confirmed 18 displays among 25 proposed grain sellers. The access records establish no sale, supply or capacity.

Nine starts change entrances, including [one home](../Reconstruction.html#lot-2505-3786) where the start moves from (251, 386.5) to (244.75, 386) and the journey rises from 13 to 532 m. Check both directions, privacy, loading and the connection from inside that home. Repeat for [the second](../Reconstruction.html#lot-350-3146) and [third home](../Reconstruction.html#lot--3635-5870). Preserve the [earlier operating and field holds](WATER-GRAIN-REVIEW.md) and [well limits](CRANK-STATION-REVIEW.md), including washing, disposal, the industrial yard and separate architecture and inhabited walks.

## Independent reproduction

The [read-only probe](evidence/service-alternatives-review.mjs) first reconstructed the full [route tables](../../tools/household-routes.mjs) on atlas `f5279fab`, then suppressed only the grain destination in a temporary search list. All 23,775 node coordinates, six other searches and every unaffected grain route matched. I also solved the seven searches separately using only the union of the saved atlas links and audited entrances, repeatedly updating the distance to each neighbour until stable. That subset of links reproduced all 35,315 original pairs and all seven withdrawal digests here. Other revisions could require edges absent from the saved tables.

I checked the [26 controller records](evidence/service-alternative-walks.json) against independent provider choices, lengths and maximum-increase selections for 13 comparisons from 11 homes. The four grain returns from [Kollytos](../Reconstruction.html#lot-5031-2962) and [Melite and Koile](../Reconstruction.html#lot--4263-6129) used 143,201 frames over 7,099.52 m. Both alternatives end at Peripatos. Neither Koile alternative nor the three changed home entrances has a corresponding grain walk here. Six carts and 8,931 tree trunks were present. People were off. The archive reports no contact, unsupported frame or forced start. These selected unladen walks end at wear points. I ran no fresh city assembly or Chrome field review.

All 24 focused tests and the register check passed. The probe prints district totals, endpoint coordinates, alternate doors, craft counts and the recorded motion totals.

```sh
node docs/coordination/evidence/service-alternatives-review.mjs
node --test --test-concurrency=1 test/service-alternatives.test.mjs test/service-paths.test.mjs test/household-routes.test.mjs test/service-lanes.test.mjs
node tools/athens.mjs check
```
