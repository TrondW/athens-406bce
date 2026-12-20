# From a household to a service

A well on the other side of a wall can be close on a map and a long walk away. The [route calculation](../tools/household-routes.mjs) estimates the shortest walk between two audited access points on the modeled street network. The household roles and lanes are hypotheses for the reconstruction. These distances cannot establish where anyone worked, where people could obtain water or which shops traded in 406 BCE.

## Reading the results

Each parcel gets five pairs in the order below. Each pair contains the destination’s zero-based parcel index and length rounded to the nearest metre. A service at the starting parcel can give zero. A pair of `[-1,null]` means that one of the required connections is absent. Parcels without an audited landing, including those beyond the routing area, always lack a result. A missing route says nothing about the actual accessibility of an ancient district.

The [19 December check](coordination/PROVISION-NIGHT-20261219.md) matches paths `1dc42c9e` to atlas `594c54ad`. Of 5,045 plots, 4,491 have entries on the network, 329 are isolated, 71 have blocked starts and 154 lie outside the audit. The table uses the 4,491 connected plots, including journeys of zero metres. It counts destinations reached within the model. A reached plot can still have a closed entrance or a private water supply.

| Destination class | Distinct destinations reached | Starting parcels | Median | 95th percentile | Maximum |
|---|---:|---:|---:|---:|---:|
| Water court | 42 | 4,491 | 195 m | 515 m | 940 m |
| Local shrine | 48 | 4,491 | 192 m | 527 m | 1,020 m |
| Grain seller | 25 | 4,491 | 268 m | 875 m | 1,327 m |
| Bread or produce seller | 63 | 4,491 | 180 m | 689 m | 1,206 m |
| Pottery, stone, smithing, leather or textile work | 640 | 4,491 | 47 m | 168 m | 312 m |
| Bread seller | 33 | 4,491 | 267 m | 794 m | 1,206 m |
| Produce seller | 30 | 4,491 | 227 m | 874 m | 1,370 m |

The atlas stores bread and produce separately in `network.goods`. Their route tables follow the original five in `starts` and `onward`. The combined row retains comparability with the earlier distribution.

The table uses nearest-rank percentiles. The two [bridge approaches](../tools/bridge-approaches.mjs) steer around the low ends of the ring-road ramp and the timber footbridge steps. At the [earlier eastern Eridanos ramp revision](coordination/FACING-APRONS.md#joining-the-eastern-ramp), changing the last leg shifted 1,410 distance estimates across 240 plots. A separate review of rear doors withdrew one grain seller from the candidate list and reassigned that sheltered bay to textile work.

The [earlier distribution chart](coordination/visuals/household-distances.png) predates the market connection. The four plots with no services and the three with shrine access alone now have onward routes. The [current access register](coordination/evidence/lanes-1dc42c9e.json) accounts for all 5,045 plots, including those outside the audit.

These destinations are parcels with the corresponding assigned roles. Monument fountains, freestanding public wells, temporary market stalls, personal altars and individual household water vessels are outside these counts. The model does not establish public access to a private workshop or water court.

## How the walk is measured

1. Match the plot centre at the precision of the [generated access register](../src/city/residential-paths.js). The centre identifies the parcel. A walk begins at a verified approach point near a landing. Both front and alternate entrances can qualify. A parcel with several entrances can use the closest accessible one, but nobody can cross its interior to reach another street.
2. Check the stored distances to the road against the routed chains and the direct starts. A direct start can lie partway along a neighbour’s lane. Keep the actual turns and branches, so that two people meeting at a fork do not have to walk to the main road and back.
3. Split the modeled road traces, district streets, local approaches and residential lanes at intersections, including T junctions and collinear overlaps. Project a terminal on the traveled surface to the nearest point of that street’s axis. Include this transverse distance. The projection must fall within that street’s local half-width. An arbitrary gap between parallel lanes remains open in the graph.
4. Test the complete segment against the 38 cm walker clearance at static footprints. At the Dipylon, use the two walking lines around the central pier. The atlas supplies the layout for checks against site bases, yards, houses, terraces and stairs. The model includes gates, curtain walls, monuments, kiln yards, burial plots and static street obstacles. It assumes at-grade intersections and usability of the modeled river crossings. At Tripods it reserves the loading bay and includes only the terminal segment of the upper walk at the actual landing.
5. Compute shortest paths from all reachable destinations of each class together using Dijkstra’s algorithm. Accumulate planar length before rounding. Exact ties use the lower parcel index.

The atlas reconstructs each path by following the chosen entrance and its shortest route to the destination entrance. The endpoints can differ between errands from a single parcel. Measure from the two door approaches. A parcel centre can lie far inside a courtyard or behind an external wall.

Distances omit climbing within a building, the step down to the first point of wear, and movement inside the destination. Lane generation separately limits grade and surface clearance. A longer detour on a crowded thoroughfare, the weight of carried goods, a closed gate or seasonal water levels could change a real journey. The estimate does not convert distance into walking time.

Run `node tools/household-routes.mjs` after a layout regeneration to inspect the original five classes. The last two rows above come from the saved atlas tables in `network.goods`. Run `node --test test/household-routes.test.mjs` to verify the forks, crossings, offsets, disconnected streets, walls and destination index. The citywide check also compares each reported distance with the straight-line lower bound between all eligible entrances of that pair.

## District travel on 19 December 2026 UTC

Median one-way distances in metres. Origins include workplaces. Food combines bread and produce. The [eight unresolved plots nearest the Peripatos](coordination/evidence/provision-night-map-20261219.json) need separate checks of access and grade. The other three districts contain the 154 excluded plots.

| District | Total | Served | Isolated | Blocked | Water | Shrine | Grain | Food | Work | Bread | Produce |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Melite and Koile | 575 | 453 | 106 | 16 | 255 | 261 | 322 | 260 | 100 | 270 | 578 |
| Kollytos | 1422 | 1311 | 94 | 17 | 196 | 181 | 349 | 172 | 55 | 265 | 213 |
| Industrial district | 462 | 409 | 45 | 8 | 154 | 120 | 186 | 112 | 20 | 213 | 131 |
| Kydathenaion | 893 | 843 | 38 | 12 | 151 | 144 | 218 | 192 | 61 | 435 | 194 |
| Skambonidai | 1029 | 995 | 25 | 9 | 248 | 236 | 451 | 222 | 45 | 242 | 317 |
| Inner Kerameikos | 510 | 480 | 21 | 9 | 205 | 256 | 182 | 146 | 11 | 221 | 171 |

The [Kollytos seller](Reconstruction.html#lot-2610-3982) attracts 703 modeled origins, including 600 homes. In the [withdrawal trial](coordination/evidence/service-alternatives-1dc42c9e.json), 143 origins travel over 500 m farther. The busiest well attracts 281 origins and the busiest combined food destination 401. Volumes describe choices of nearest address, without claims about trade or capacity.

## Earlier district comparison

18 December 2026 · Atlas `bce3226c` · [Access and trip comparison](coordination/LANES-ATLAS-BINDING.md)

Read each row as a group of modeled parcels, including shops and working places. The last four columns give median one-way distances in metres from connected starts. A workshop at its own address counts as zero. The food column combines bread and produce. The boundaries and proposed land uses are modern reconstruction decisions.

| Area | Plots | Connected | Unresolved | Outside | Water | Grain | Food | Work |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Melite and Koile | 575 | 451 | 124 | 0 | 255 | 320 | 260 | 100 |
| Kollytos | 1,422 | 1,307 | 115 | 0 | 196 | 349 | 171 | 55 |
| Industrial district | 462 | 409 | 53 | 0 | 154 | 186 | 112 | 20 |
| Kydathenaion | 893 | 843 | 50 | 0 | 151 | 218 | 192 | 61 |
| Skambonidai | 1,029 | 994 | 35 | 0 | 248 | 450 | 222 | 45 |
| Inner Kerameikos | 510 | 478 | 32 | 0 | 205 | 182 | 146 | 12 |
| Attica outskirts | 139 | 0 | 0 | 139 | — | — | — | — |
| Lyceum outskirts | 8 | 0 | 0 | 8 | — | — | — | — |
| Outer Kerameikos | 7 | 0 | 0 | 7 | — | — | — | — |

Melite and Koile together with Kollytos account for 239 of the 409 unresolved properties. In that earlier graph 700 plots select [one grain seller in Kollytos](Reconstruction.html#lot-2610-3982). The largest corresponding counts are 280 for [one water court](Reconstruction.html#lot-991-6004) and 399 for [one bread counter](Reconstruction.html#lot-1109-3654) when looking for the nearer of bread and produce. These are first choices in a shortest-path calculation. They cannot measure actual visits, market supply or queues. Check for missing suppliers, alternate entrances and excessively long detours before adding a new pitch.

- **Skambonidai.** Near the new 63 m² [household front](Reconstruction.html#lot-296--6945), three of the four nearest plot centres belong to other modeled homes. The fourth is an [oven plot](Reconstruction.html#lot-222--7064) with a rear approach. Keep it private. Its proximity alone cannot justify a public bakery. The route to bread crosses the deck, while the water journey turns west below the ramp.
- **Kollytos.** Four other homes surround the new 121 m² [front](Reconstruction.html#lot--303-5271) in the proximity list. The nearest assigned leather workspace lies 48 m away on foot. Treat the 826 m grain walk as a reason to review local commerce, not evidence about this household’s resources.
- **Kydathenaion.** A [wash bowl and jar](coordination/WATER-JOURNEY.md) sit inside a private wing. The well itinerary tests an exterior journey. The closed house volume prevents tracing a loaded walk to the bowl. Separate water for domestic use from speculative processes at the nearby leather workshop.
- **Inner Kerameikos.** The [bakery delivery study](coordination/GRAIN-DELIVERY.md) distinguishes the grain carrier’s approach, the end of the bread board and a rear oven position. A nearby potter or well cannot establish shared fuel, water rights, storage or sanitation.
