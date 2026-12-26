# Bread and produce in one outing

19 December 2026 UTC · R-0039 · topography · [services](Board.html#services) · [model distances](evidence/provision-neighbours-20261219.json)

![Two seller approaches combined without crossing a courtyard](visuals/provision-neighbours-20261219.png)

## The neighbour matters as much as the nearest seller

In Kollytos [plot 874](CityWalks-20261219.html#plot-874) faces a short piece of path shared by the start of both journeys. On the two prescribed routes to bread and produce it would be possible to walk 4,575 m to go out twice and come back twice. Joining the sellers by an existing set of street segments brings that to 3,042 m in a single outing. Only about 265 m of the difference is the repeated walk out of the immediate neighbourhood and back. The rest comes from connecting two parts of the street network. This still leaves an exceptionally long food circuit. At the bread end [3092](CityWalks-20261219.html#plot-3092) is assigned frontage with no exterior display flag. The produce end [1376](CityWalks-20261219.html#plot-1376) has both. Keep a landing distinct from a sale.

A different pattern is more common. At 4,177 of 4,383 plots, the distance saved is fully explained to the millimetre by leaving out a repeated stretch at the start and end. The other 206 benefit from a further connection between existing streets. Double use of the same path matters for grain deliveries, customers and the walk home even if a door is easy to reach in isolation.

| Model district of origin | Plots in trial | Both display flags | Median circuit, m | Median saving, m | Extra connection |
| --- | ---: | ---: | ---: | ---: | ---: |
| Inner Kerameikos | 467 | 433 | 578 | 249 | 1 |
| Industrial district | 390 | 101 | 612 | 130 | 44 |
| Kollytos | 1,271 | 837 | 707 | 269 | 41 |
| Skambonidai | 981 | 811 | 769 | 382 | 0 |
| Kydathenaion | 828 | 350 | 923 | 353 | 84 |
| Melite and Koile | 446 | 22 | 1,247 | 374 | 36 |

The trial includes 3,521 model homes and 862 other plots. The nearest-rank median is 735 m with a median reduction of 299 m. Each difference is calculated before ranking. A shorter trip says nothing about how often anyone shopped, whether a household could buy both products, or whether a shop was open. Only 22 of the 446 Melite and Koile starts lead to two flagged street displays. Never move an excavated shop or install an invented bakery to shorten a model route. First check the access and service point at each seller.

## Evidence for the question

The women called into action in Aristophanes, [Lysistrata 456–459](https://topostext.org/work/63#452), include vendors of vegetables and bread. Compare the [Greek compounds and interpretive question about fresh produce](https://classicalstudies.org/annual-meeting/154/abstract/women-stems-produce-vendors-athenian-agora) and [Wasps 1388–1392, Greek text](https://classics.andrewgadsden.com/library/aristophanes/wasps/13), where a bread seller complains of loaves knocked away. Read the numbered Greek in the latter source because the English alongside it is out of sequence. These pre-406 comic scenes support representing both kinds of seller and the possibility of women selling. Neither establishes the sex or status of any model occupant, the form of a counter, stall coordinates, the use of a house frontage or this shopping sequence. No assignment to an excavated address follows. Here the two visits and brief pauses are tests of the layout.

## Accounting and controls

The two searches use separate bread and produce assignments. The broader food category would duplicate one. Keep the two seller landings and the paths between home and each of them fixed. Form an undirected graph using only consecutive node IDs on the 30,556 assigned lines in the [atlas](../Reconstruction.html#bible). Do not snap any nearby points or substitute one entrance for another. Endpoints at the same coordinates already share the original model's topology, including its uncertainties. The [planner](evidence/provision-neighbours.mjs) finds the shortest middle leg within this subset. There are 69 pairs of seller plots and 81 pairs of landings. The [verification](evidence/provision-neighbours-table.mjs) repeats the search from the other end and checks edge inequalities and decreasing predecessors. No middle leg crosses its home node and neither trip passes the other seller's assigned landing on the way. Test physical clearance separately.

Of 5,045 plots, omit 154 outside the path audit, 71 blocked and 329 isolated. Hold 63 where one stop would be on site and 45 whose two paths start at different landings. Among the rest 3,728 start at the front, 475 at the rear and 180 at the side. None has a demonstrated right of entry from that count. Each row gives plot index, zero-based connection index, separate distance, combined distance and distance retraced on the initial section in metres rounded to 0.001. Floating-point tolerances protect the calculation and imply no ancient surveying precision.

```sh
node docs/coordination/evidence/provision-neighbours-table.mjs | cmp - docs/coordination/evidence/provision-neighbours-20261219.json
node --test docs/coordination/evidence/provision-neighbours-check.test.mjs
node docs/coordination/evidence/provision-neighbours-plot.mjs | rsvg-convert | cmp - docs/coordination/visuals/provision-neighbours-20261219.png
```

Five [tests](evidence/provision-neighbours-check.test.mjs) pass. SHA-256 prefixes for the planner, verification, data, tests, [plot](evidence/provision-neighbours-plot.mjs) and PNG are df16ab91, eb3608dc, b1958401, 68dffaa3, 283b3680 and 36071d0e. [Continuous motion](evidence/provision-neighbours-walk.mjs) and its [second clock](evidence/provision-neighbours-tail.mjs) run separately over both orders, preserving all 25 census inputs, no people, six carts, two six-second rests, no sale or load. The distance checks above have no reliance on motion results. No scene, register, survey or road edits. Independent yard-reader to challenge the 45 exclusions, common nodes, waits, shorter links and rights at sellers. D09 remains open.
