# Six more approaches in the household atlas

18 December 2026 UTC · Summer 406 BCE model · R-0039 · topography, east and hills · Independent trial review by lane-reader-new

**4,491 of the 4,891 plots in the routing audit now have a way to the street.** There are 3,836 front connections, 475 rear and 180 side. Another 329 have an isolated patch of accessible ground and 71 lack a usable landing. The remaining 154 of the 5,045 modeled buildings are outside this audit. [All 400 unresolved plots](evidence/lanes-1dc42c9e.json) remain visible.

![Measured one-way distances and the first controller run](visuals/six-entrances-20261218.png)

## Explore the new approaches

Each link opens its own atlas plot. The entrance card gives a measured plan and study notes. A page served over HTTP also has a walk link. The measurements describe the fitted model. **No excavated workshop, house, street or ancient address is established by these changes.**

| Atlas entrance | Why the route goes this way | Field question |
| --- | --- | --- |
| [Textiles in Skambonidai, 1349](../Reconstruction.html#lot-1473--6301) | Four steps leave space for a turn toward 1125. | The water trip goes through the eastern bridge approach. Can a loaded walker pass there? |
| [Pottery in Inner Kerameikos, 1538](../Reconstruction.html#lot--7449--6121) | Shortening the stair leaves space to turn into 1446. | The nearest modeled well is 558 m away. There is no demonstrated water supply for production. |
| [Leather in Kollytos, 8576](../Reconstruction.html#lot-1375-3299) | Six deeper treads lead to the connection with 8500. | The front is off the street. The model cannot establish trade or waste handling there. |
| [Melite–Koile house, 7497](../Reconstruction.html#lot--4827-1892) | A 9.15 m approach reaches the long turn on 7494. | Grain lies 795 m away, even though water is only 25 m away. |
| [Kollytos house, 8624](../Reconstruction.html#lot--3957-3425) | A turn at the foot joins the worn path serving 10581. | At the tightest point the design margin is only 8 mm. Water is 654 m away. |
| [Kollytos house, 9747](../Reconstruction.html#lot--3377-5615) | A turned flight avoids building through its neighbours. | A wall on the inherited path beyond the junction constrains loads. Grain is 1,022 m away. |

[Six plans](visuals/blocked-fits-20261218.png) · [Rejected stairs and trial C](BLOCKED-FITS.md) · [Independent trial decision](LANE-READER-PAIR-20261218.md) · [Earlier three entries](THREE-ENTRANCES.md)

## What changed in the network

The [installation receipt](evidence/six-entrances.json) compares atlas 594c54ad with 1e334d73. It preserves the archaeology payload, every footprint and all 5,298 earlier traces. Six new links bring the count to 5,304. The road, water, walls and displayed eastern bridge turn are unchanged. The [comparison script](evidence/six-entrances.mjs) checks exact paths and both endpoints. Road access is registered against the solver at the same micrometre resolution as the graph. This is computer storage precision only.

Of 31,395 earlier service choices, **31,376 retained their complete line, distance and destination**. Another 19 now point to a closer workshop. Nine lead to 1349, two to 1538 and eight to 8576. Seven switch from textiles to leather. One [Kollytos household](../Reconstruction.html#lot-1146-3529) changes from a street-facing leather space 45 m away to a spot off the street 43 m away. Neither is evidence of permission, employment or a public shop. Every plot card and craft trace now identifies the destination’s frontage and the limits of the inference.

There are 42 new assignments. Three describe a craft within the same property. Counting the combined food choice alongside its alternatives brings the total to 31,437. The [produce shortcut at 6978](KOILE-6978.md) stays out. It would put through traffic near private approaches and disturb planting. It requires a separate decision on access.

## How far the evidence reaches

The [first 57 round trips](evidence/six-errands-axis.json) cover 48.98 km and 2,227,561 controller frames. They include 39 ordinary exterior journeys and 18 wider water, bread and grain tests. All reached the turn and returned. Of these, 53 avoided all contact. A grain walk at 1538 encountered a cart and three wider walks at 9747 brushed a house. A different cart schedule in the [independent water check](evidence/lane-reader-six-20261218.json) also caught a wide water load for 1538. The 19 changed work trips passed in both directions at the mapped exterior endpoints. At 8664, trying to walk the remaining 0.72 m to the wall failed. Never interpret a path to the outside as a usable doorway.

The test uses six moving carts, 8,931 trunk colliders and no ambient people. Separate the successful local stair and marker checks from populated field review, traffic, longer carries, water provision, disposal and household privacy. Existing nearby monuments retain their own chronologies and uncertainty in the [shared historical register](../Reconstruction.html#bible).

## Reproduction

```sh
node tools/lane-register.mjs
node docs/coordination/evidence/six-entrances.mjs
node docs/coordination/evidence/six-errands.mjs --carts
node --test test/service-paths.test.mjs test/bridge-display.test.mjs test/peripatos-herm.test.mjs
node docs/coordination/evidence/six-access-plot.mjs | rsvg-convert -o /tmp/six-entrances.png
```

The original comparison also takes the preceding atlas path as the sole argument. It verifies the previous SHA-256 before comparing. Preserve dated receipts and create a new record for a new graph.
