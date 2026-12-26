# Nine places to recheck on foot

19 December 2026 UTC · R-0039 · topography · [Household access](Board.html#services) · [Walking map](AthensWalks-20261219.html) · [First complete measurement](PROVISION-FINAL-20261219.md)

![Nine places and the distinct household and work plots whose routes report problems there](visuals/provision-priorities-20261219.png)

**Start where a single approach serves many households.** The three leading locations in each of three classes account for 1,493 flagged errands from 689 plots. At 494 of those plots, every recorded off-site problem is in this set. A repair could expose a different obstacle farther along. The 554 plots without assignments and the 881 on-site assignments still need other tests.

## What to inspect

Use the numbered walk links to see both ends of the trip, distances, the recorded point, other problems and nearby register entries. Household counts include other plot functions. The 108 contacts at the shrine turn, for instance, include routes from 84 model homes and 14 other plots.

| Map | Example | Starting plots | Trips | Check before changing a building |
| ---: | --- | ---: | ---: | --- |
| 1 | [Koile 53](AthensWalks-20261219.html#walk-53) | 318 | 638 | Height changes of 236–238 mm. Of 638 assignments, 317 are food and 317 bread. Inspect the kerb surface and what supports the foot beneath it. |
| 2 | [Panathenaic Way 23](AthensWalks-20261219.html#walk-23) | 130 | 134 | 129 grain errands. Check the bevel at the edge of the street, even where the measured change is only 10 mm beyond the limit. |
| 3 | [Koile 9233](AthensWalks-20261219.html#walk-9233) | 120 | 162 | 107 grain errands. All 120 starting plots also have problems elsewhere. Preserve the [road survey qualifications](KOILE-LOCATE.md). |
| 4 | [Kydathenaion 737](AthensWalks-20261219.html#walk-737) | 98 | 108 | 96 trips to worship. Plot 2221 and the opposing flight leave almost no room. Compare the [detailed house test](DOOR-PRIVACY-20261219.md) before diverting worshippers through another household. |
| 5 | [West Melite 2474](AthensWalks-20261219.html#walk-2474) | 44 | 62 | A [pedestal](HERM-ROUTE-20261219.md) affects several errands, including grain, bread and water. Try the passing side with a load, in both directions. |
| 6 | [Areopagus 85](AthensWalks-20261219.html#walk-85) | 37 | 107 | A market stall intercepts four services. Retest with both the trader and a customer occupying space. |
| 7 | [Northern street 15892](AthensWalks-20261219.html#walk-15892) | 31 | 186 | Every origin loses six errands at this ledge. Check the [river approach](EAST-BANK-TURN-20261219.md) with someone waiting and the [critic’s ground history](YARD-READER-RIVER-20261219.md). |
| 8 | [Panathenaic Way 2897](AthensWalks-20261219.html#walk-2897) | 15 | 90 | A boundary stone blocks six services from each plot. Keep the marker. Check its surveyed context, loaded turning room and a public approach around it. |
| 9 | [Acharnian Road 1554](AthensWalks-20261219.html#walk-1554) | 6 | 6 | Cart 5 appears in all six. Vary the time of arrival before considering a change to the street. |

A dwelling and a workshop can share an access problem while needing different space to pass. Do not move an excavated wall, place a shop, or identify an owner from these tests. The nearest marker in the [index](evidence/provision-priorities.json) is the nearest **reference point** by model distance. The source geometry could extend well beyond the point and the phase can be different. A pin supplies a lead for checking the [historical bible](../Reconstruction.html#bible), never a causal attribution.

## Start in each district

These are the largest groups within each district of origin after grouping again on its own records. Each link gives a representative trip. The count is distinct starting plots. A blank class has no matching marked trip in that district. The Melite and Koile blank does not rule out contact during a stopped walk.

| District | Footing alone | First contact on a returned walk | Stopped |
| --- | ---: | ---: | ---: |
| Kydathenaion | [26](AthensWalks-20261219.html#walk-3881) | [98](AthensWalks-20261219.html#walk-737) | [1](AthensWalks-20261219.html#walk-239) |
| Inner Kerameikos | [119](AthensWalks-20261219.html#walk-23) | [30](AthensWalks-20261219.html#walk-773) | [1](AthensWalks-20261219.html#walk-10579) |
| Industrial district | [16](AthensWalks-20261219.html#walk-65) | [39](AthensWalks-20261219.html#walk-2474) | [4](AthensWalks-20261219.html#walk-9792) |
| Kollytos | [66](AthensWalks-20261219.html#walk-278) | [37](AthensWalks-20261219.html#walk-85) | [2](AthensWalks-20261219.html#walk-9823) |
| Melite and Koile | [266](AthensWalks-20261219.html#walk-233) | — | [3](AthensWalks-20261219.html#walk-20332) |
| Skambonidai | [12](AthensWalks-20261219.html#walk-18917) | [8](AthensWalks-20261219.html#walk-28263) | [31](AthensWalks-20261219.html#walk-15892) |

## Method and sensitivity

Use one recorded position per single trip. For the 591 stops use the final position. For 901 trips in the contact class use the first touch mark in the export. For 2,934 footing-only trips use their largest vertical change. Eleven contact or air results had no recorded touch point. The shared endpoint involved no motion. All 12 remain individually listed outside the grouping. This accounts for all 4,438 non-clear outcomes. A stop with several other issues counts once. Other observations at the same location can therefore outnumber this table.

Within a class, sort east, then south, then by walk number. Append to the group with the smallest resulting bounding diagonal, capped at one metre. This prevents a line of nearby points from joining two distant doors. Rank by distinct origins, then trips and position. These are deterministic review groups. The same physical feature can occupy more than one group. With a half-metre cap the leading counts are unchanged. At two metres the first three footing groups are unchanged but the second contact group changes and an extra stop joins the second stopped group. Retain that sensitivity.

In the independent two-shop sample, 442 footing-only observations from 222 origins fall within 200 mm of the position box at 1. The supplementary counts in the index use the analogous mark per circuit and may overlap. No circuit is added to a single-trip total.

```sh
e=docs/coordination/evidence
node "$e/provision-priorities.mjs" | cmp - "$e/provision-priorities.json"
node --test "$e/provision-priorities-check.test.mjs"
node "$e/provision-priorities-plot.mjs" | rsvg-convert | cmp - docs/coordination/visuals/provision-priorities-20261219.png
```

SHA-256 prefixes for the [ranking](evidence/provision-priorities.mjs), index, [tests](evidence/provision-priorities-check.test.mjs), [chart](evidence/provision-priorities-plot.mjs) and PNG are 3711a971, 4c34f089, afe36a67, 57b3d7ba and 1b746131. No changes to shared placement, source geometry or clocks. Yard-reader to challenge the grouping, order, exclusions and household counts. D09 review remains outstanding.
