# Which water routes depend on a well without street frontage?

19 December 2026 UTC · summer 406 BCE · services · well-night for topography · Independent neighbourhood review pending

**1,989 visits to another property change destination** when only street-facing wells qualify. Another 22 switch from their own well. The longer walks are most pronounced in inner Kerameikos, where the median rises by 97 m. This is a sensitivity test of the model. A road-facing door establishes neither a right to draw water nor a working supply.

![Comparison of median one-way distances for the six routed districts, food sellers and craft plots](visuals/well-night-network-20261219.png)

## What changed in the test

The [frontage rule](../../src/city/household-plan.js) scores road distance and facing for front doors. The selected frontage gets the public flag when the gap is at most 14 m and the facing score exceeds 0.18. Keep the model's geometry, closed courts, separate entrances, 5,045 origins, roles and private fixtures in every trial. Filter **destinations only**. Do not add fountains, grant entry, open through-routes or use a private draw assembly as a service. For the excavated comparisons and unresolved disposal questions see [wash-night](WASH-NIGHT-20261219.md).

The [replay](evidence/well-night-network.mjs) reads the full 23,794-node [household graph](../../tools/household-routes.mjs) through a process-local module hook. The saved atlas provides only the chosen onward links. First compare every saved water chain to a fresh build. Next, independently propagate distances from the landing set of each well with a first-in, first-out worklist. Choose the lowest cost across all of an origin's landings, breaking provider ties by parcel index before rounding. This reuses the graph construction and tests the solver independently. All original provider and rounded length pairs agree with atlas 594c54ad on routes 1dc42c9e. The [table](evidence/well-night-network.json) keeps all rows in atlas order. Provider indices start at zero. A pair of −1 and null indicates no route. Summary arrays give median, 95th percentile and maximum, by nearest rank.

- **Allow self visits.** 44 well plots include two without graph entrances, [one in Kollytos](../Reconstruction.html#lot--2674--3738) and [one in Kydathenaion](../Reconstruction.html#lot-6254--1298). Of 42 connected wells, 20 qualify. The same 4,491 origins have routes and the same 554 have none. Median / 95th percentile / maximum rise from 195 / 515 / 940 m to 248 / 616 / 1,038 m. Of 2,011 switches, three tie at whole-metre precision. The median extra distance among switches is 110 m.
- **Exclude self on both sides.** Comparing the nearest *other* well to the nearest *other* qualifying well changes 2,010 assignments. This includes 21 of the 42 well origins alongside the same 1,989 non-well switches. No origin loses network coverage. At [the western well](../Reconstruction.html#lot--8213--2438), a zero-distance result in both self-allowed trials hides a 147 m versus 584 m external fallback.
- **Repeated assignments.** With self visits allowed the largest count moves from 281 at [the southern court](../Reconstruction.html#lot-991-6004) to 461 at [the Melite and Koile court](../Reconstruction.html#lot--6257-1873), up from 195 there. These are origin counts. They cannot determine users, daily journeys, queues, labour, capacity or summer yield.

## Which activities change?

These are one-way water journeys **from** the listed plots. Food follows the grain, bread and produce categories. The model distinguishes private ovens, wine and retail. Craft activity and district geography overlap. A leather role suggests no specific wet process. Do not infer household status, occupation or ownership from area.

| Origin role | Changed / routed | Median before → filtered (m) | No route |
| --- | ---: | ---: | ---: |
| Home | 1,552 / 3,552 | 201 → 248 | 502 |
| Grain | 14 / 25 | 65 → 156 | 0 |
| Bread | 17 / 33 | 129 → 174 | 0 |
| Produce | 12 / 30 | 87 → 172 | 0 |
| Private oven | 48 / 107 | 185 → 248 | 8 |
| Pottery | 87 / 169 | 221 → 302 | 12 |
| Leather | 76 / 176 | 190 → 251 | 10 |
| Textiles | 108 / 223 | 232 → 276 | 10 |
| Stone | 29 / 53 | 166 → 232 | 5 |
| Smith | 15 / 19 | 109 → 242 | 0 |

The district plot above includes every routed district. Three additional groups lack any starts in this graph, comprising 139 Attica suburb plots, eight Lyceum suburb plots and seven outer Kerameikos plots. Absence from this graph gives no evidence of historical water scarcity.

## Can the walker get back?

![Measured road plan and the four positions where cart 4 stopped the walker](visuals/well-night-stops-20261219.png)

**22 of 24 filtered round trips cleared.** Select the largest increases, the longest filtered trip, the longest fallback from a qualifying well, and the six [wash-night cases](WASH-NIGHT-20261219.md). The [controller replay](evidence/well-night-walk.mjs) uses the nearest other qualifying well. It repeats each distinct non-zero saved route as a control, yielding 12 clean control round trips. The [main log](evidence/well-night-walk.json) preserves the continuous schedule, starts, turns, contacts, stops and finishes. Each row below covers two attempts on the filtered route. Distance moved is for the plot-first attempt and includes the controller's steering and turn tolerance.

| Origin | One-way graph m before → filtered | Walker m round trip | Clear from each end |
| --- | ---: | ---: | ---: |
| [Kollytos home](../Reconstruction.html#lot--2402--1188) | 12 → 492 | 983.88 | 2/2 |
| [Produce](../Reconstruction.html#lot--7304--4252) | 56 → 366 | 730.70 | 2/2 |
| [Leather](../Reconstruction.html#lot--3912--903) | 185 → 603 | 1,204.30 | 2/2 |
| [Longest filtered home](../Reconstruction.html#lot--3789-3389) | 920 → 1,038 | 2,072.54 | 2/2 |
| [Western well, other providers only](../Reconstruction.html#lot--8213--2438) | 147 → 584 | Stopped at 691.66 | 0/2 |

Use the [service world](../../tools/service-walk.mjs), [carrier steering](../../tools/carrier-approach.mjs), 8,931 tree colliders, six carts, no people, ordinary Alt stroll at 60 Hz. One spawn per round trip. Start at the origin with a 0.42 m radius, widen to 0.52 m at the far end as a [clearance proxy](WATER-JOURNEY.md), then walk back without repositioning. Reverse starts at the well, wide first. A clean run requires zero spawn shift, no recorded contact or airborne frame, and both turn and finish within 0.08 m. Stop after eight seconds without 0.01 m progress on a target or at the route time limit. The clock continues between attempts. The saved self journeys do not move, so the 147 m external control above is a network comparison only.

**The western failure repeats.** Between the western well and [its fallback](../Reconstruction.html#lot--4420--2899), A reached the provider, then stopped on the loaded return. B started at that provider and stopped on the first leg. The [isolated repeat](evidence/well-night-west.mjs) starts this pair with the clock reset. Both [quiet attempts](evidence/well-night-quiet.json) completed with animals absent. The [fresh six-cart run](evidence/well-night-fresh.json) recorded C on the empty approach and D on the loaded leg. All four attempts reported only traffic:ox-cart-4, the [Street of the Marble Workers cart](../../src/city/cart-routes.js). Different encounters on the same road argue against fixing only one bend.

The [edge check](evidence/well-night-stops.mjs) matches consecutive graph points of each blocked leg, in either direction. [26 original routes share at least one such edge](evidence/well-night-stops.json). All 26 plus 201 more share one after filtering. Requiring a different qualifying well raises the count to 230. The counts flag routes to retest. They give no collision rate. Preserve the four failures for comparison with the cart team's yielding tests. No steering, route or scene changes here.

The trials start and finish at exterior graph points. They omit the final threshold, wellhead, collecting and setting down a vessel, washing, waste removal and privacy. A future inhabited walk must check these with actual users, multiple traffic phases, stable support and live D09 captures. No Chrome, frame-time or historical acceptance claim follows. Independent review by provision-reader remains open.

## Reproduce

From the checkout with Node 25.1.0 and local assets, compare each temporary JSON with its namesake in [evidence](evidence/). The stop check verifies input hashes, network results and archived controls.

```sh
node docs/coordination/evidence/well-night-network.mjs --check
node docs/coordination/evidence/well-night-network.mjs --walks > /tmp/well-night-paths.json
node docs/coordination/evidence/well-night-walk.mjs --carts > /tmp/well-night-walk.json
node docs/coordination/evidence/well-night-west.mjs > /tmp/well-night-quiet.json
node docs/coordination/evidence/well-night-west.mjs --carts > /tmp/well-night-fresh.json
node docs/coordination/evidence/well-night-stops.mjs > /tmp/well-night-stops.json
node docs/coordination/evidence/well-night-plot.mjs | rsvg-convert -o /tmp/well-night-network.png
node docs/coordination/evidence/well-night-stops.mjs --plot | rsvg-convert -o /tmp/well-night-stops.png
node --test --test-concurrency=2 test/{household-water,household-life,household-routes,water-journey,carrier-approach,athens-board,athens-timeline}.test.mjs
node tools/athens.mjs check
```

34 focused tests passed. The desk check flagged changed scene tasks for separate review. Shared code, archaeology, atlas, lanes and bakes untouched. The recorded manifest includes cart motion 50960933, carrier approach 30532a0c, walker 0acd3ae9 and collision 7e3b3fe5.
