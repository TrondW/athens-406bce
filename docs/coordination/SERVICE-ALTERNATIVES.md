# If the nearest grain seller were unavailable

18 December 2026 UTC · R-0039 · topography · [Household route method](../HOUSEHOLD_ROUTES.md) · [Seven searches](evidence/service-alternatives.json) · [700 grain origins](evidence/grain-alternatives.json) · [26 returns](evidence/service-alternative-walks.json)

The [grain seller on South Kollytos Street](../Reconstruction.html#lot-2610-3982) is the first choice of 700 plots on the modeled network, including its own plot. Of the other 699, **598 are homes**. An alternative is available from every start in the graph. The burden falls unevenly. For 125 homes the next seller would add over a kilometre to the round trip. All 125 are in Kollytos.

![Affected origins and new destinations, with the largest detours east of the first seller](visuals/grain-alternatives-20261218.png)

Each coloured point marks a plot centre. The cross replaces the first seller’s point. Badges count reassigned starts. The backdrop shows other modeled plots and selected principal streets. The model gives no evidence for historical addresses, sales, capacity or the right to use a particular entrance.

## Where the grain journeys lead

| Seller in the model | Existing choices | Additional choices | New total | Exterior display board |
|---|---:|---:|---:|---|
| [Peripatos](../Reconstruction.html#lot--88-1942) | 115 | 630 | 745 | Yes |
| [Koile Road, eastern seller](../Reconstruction.html#lot--5582-475) | 202 | 62 | 264 | Yes |
| [Koile Road, western seller](../Reconstruction.html#lot--7215-2614) | 365 | 8 | 373 | No |

Peripatos absorbs 90% of the changed choices. All four sellers have a public frontage flag. The first seller and the western seller have no separate board in the [display plan](../../src/city/frontage-life.js). A board is a display surface. Neither its presence nor its absence establishes where grain could be received, stored dry and dispensed.

Among the affected homes, 578 are in Kollytos and 20 in Melite and Koile. Their median one-way distance rises from 512 to 671 m. Counting the difference for each home first gives a median increase of 72 m. The count beyond a kilometre each way changes from 55 to 97. Nine plots switch their starting entrance, including three homes. At [one of these homes](../Reconstruction.html#lot-2505-3786) the walk changes from 13 to 532 m. A route beginning at a new door requires its own privacy and access check.

**Check the eastern cluster first.** The 143 increases above 500 m include 125 homes, five leather plots, three textile plots, two shrines, three bread plots, four oven plots and the withdrawn seller. The [eastern sample home](../Reconstruction.html#lot-5031-2962) changes from 335 to 875 m. The first shop needs a receiving position clear of the pedestrian lane. At Peripatos trace a delivery past the existing board to storage and keep queue space clear of the slope walk. The present model cannot establish either capability. Do not turn a nearby oven into a public grain shop to reduce the distances.

## Other routines

In each row, remove only the single most frequently selected destination for that search. Keep every footprint, door and road fixed. Try one search at a time. These are overlapping sets. A home can appear in several rows. Added metres are differences of rounded one-way lengths. The percentiles include the withdrawn plot itself and use nearest rank.

| Search | Affected plots | Homes | Median added | 95th percentile added | Maximum added |
|---|---:|---:|---:|---:|---:|
| Water court | 280 | 243 | 164 | 165 | 189 |
| Shrine | 364 | 303 | 102 | 102 | 161 |
| Grain | 700 | 598 | 72 | 540 | 545 |
| Bread or produce | 399 | 344 | 87 | 87 | 97 |
| Any listed craft | 62 | 57 | 48 | 48 | 51 |
| Bread | 592 | 503 | 243 | 244 | 257 |
| Produce | 536 | 444 | 194 | 210 | 214 |

A combined food search hides the longer trip to buy bread. It can substitute produce. The [independent correction](SERVICE-ALTERNATIVES-REVIEW.md) counts 56 of 62 changes from leather to textiles across three plots (46, 6 and 4). Four choices stay with leather and two go to a smith. The [original calculation note](evidence/service-alternatives-original.txt) counted only the largest textile destination. Craft proximity cannot demonstrate a skilled worker’s employment or access to supplies. Water access is subject to the [drawing and handling review](CRANK-STATION-REVIEW.md).

## Reproduction

The [offline diagnostic](../../tools/service-alternatives.mjs) first reconstructs all seven baseline lookups for all 5,045 plots and compares the results with atlas f5279fab. Affected origins are the ones that previously selected the withdrawn destination. Other selections must remain identical, including 409 unresolved and 154 excluded starts. Each group retains a digest of all changed rows. In the detailed grain export the first line's columns field identifies the position of each value, including whether the chosen start changes. Coordinates use the project's local X east and Z south axes.

The [controller](../../tools/service-walk.mjs) selects the home with the largest paired increase in each affected district per search, breaking ties by first parcel index. That produces 13 pairs from 11 distinct homes. All 13 original trips returned over 11,397.46 m in 232,222 frames. All 13 alternatives returned over 15,619.90 m in 314,565 frames. No contacts, forced starts or lost footing were recorded. The test steers beside cart tracks on selected streets and slows over the last metre of each leg. The tolerance is 17 cm at 60 Hz. Six carts with braking and 8,931 trunks were present, people off. The actor carried no load. Routes run between points of wear, with no entry into a shop or a private home. This tests selected trips only. Keep the [prior holds](WATER-GRAIN-REVIEW.md) on storage, sanitation, delivery, privacy, actual work and inhabited movement.

```sh
node tools/service-alternatives.mjs
node tools/service-alternatives.mjs --grain
node tools/service-walk.mjs --alternatives --roadside --stroll-turns --carts
node tools/atlas-evidence.mjs supply /tmp/athens-supply-check.png
node --test test/service-alternatives.test.mjs test/household-routes.test.mjs test/service-paths.test.mjs
```
