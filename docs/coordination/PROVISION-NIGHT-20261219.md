# A household errand ends at a real approach

19 December 2026 UTC · R-0039 · topography · [services](Board.html#services) · summer 406 BCE model

![Peripatos layers and street connections by district](visuals/provision-night-map-20261219.png)

## Which line belongs on the map?

[The atlas](../Reconstruction.html#roads-f001) reproduces all 39 vertices of the modeled lower Peripatos, including the closing vertex, and its 4.5 m nominal width. This 1,272.26 m road is a reconstruction. The archaeological reference draws a separate 974.81 m line. Its marker has area precision and 42 m uncertainty. The 404.63 m walk between sanctuaries is a third modeled feature. The street graph takes its last segment as part of the eastern market approach. It does not treat every apparent crossing in plan as a connection between levels.

[Ficuciello, §2.1, pp. 65–66, fig. 5](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=66) treats the path as a gradual development and discusses a substantial change at the theatre around 333 BCE. [The later use of the circuit](https://www.cambridge.org/core/journals/annual-of-the-british-school-at-athens/article/abs/philosophers-path-or-cult-road-the-peripatos-on-the-slopes-of-the-akropolis-and-lykourgos-policy-of-renewal/D91718F75209BCDF3158B0F3BC9A5CED) and [the fourth-century inscription](https://www.ysma.gr/wp-content/uploads/2025/12/Acropolis_Peripatos-for-teachers.pdf) cannot settle the southern course in 406 BCE. Keep the three traces separate. The existing [upper western retaining interference](PERIPATOS-UPPER-CONTACT-20261218.md) remains open. No survey, marker or road has been moved.

The [street comparison](evidence/provision-night-map-20261219.json) lists eight unresolved plots among the 116 for which the Peripatos is the nearest street. Seven have an isolated landing, one a blocked start. The other 108 have a route, including ten rear approaches. Nearest-street labels describe proximity. They do not specify the first street a person actually joins.

## What the graph can establish

The [replay](evidence/provision-night-map.mjs) compares 5,304 wear traces, attaches 71 directly served entrances and checks the exact starting and ending plot for each of 31,437 route choices. All lengths agree with the saved whole metres within the rounding tolerance. All 554 unserved or excluded plots lack a route in every class. [District and service tables](../HOUSEHOLD_ROUTES.md) distinguish 400 unserved plots from 154 outside this exercise.

Among off-plot trips, 1,989 of 4,449 choices of well, 2,126 of 4,443 visits to shrines and 3,643 of 3,851 work trips end at lots without the public flag. The model cannot establish shared rights to water, cult or employment. Do not open private courts on that basis. A household member working on site and a visiting customer need different evidence.

## What changed in the tests

The original [700 starts](evidence/grain-alternatives.json) describe a previous layout. Current tools select a path-specific receipt, validate the entire route and atlas signatures against the lane register, reproduce the seller withdrawal, then compare all entries, vendor boards and selected entrance flags. An unsupported revision must produce a new reviewed receipt. The old evidence remains intact. The [current 703 starts](evidence/grain-alternatives-1dc42c9e.json) preserve every earlier row, as checked with grain-night and independently by provision-reader.

| Newly connected origin | Modeled activity | First choice | Alternate | Additional metres |
|---|---|---:|---:|---:|
| [Kollytos](../Reconstruction.html#lot-1375-3299) | leather working | 170 | 499 | 329 |
| [Melite and Koile](../Reconstruction.html#lot--4827-1892) | home | 795 | 842 | 47 |
| [Kollytos](../Reconstruction.html#lot--3377-5615) | home | 1,022 | 1,094 | 72 |

With the busiest modeled grain seller withdrawn, 143 origins travel over 500 m farther. Three homes leave by a different entrance. An assignment gives no measure of output, prices, wealth, footfall or household identity.

## In motion

The 06:17–06:19 UTC headless controller runs use six carts, animal collisions, 8,931 tree trunks and no human crowd. Each return follows the outward journey without respawning. The world remains unchanged.

- [Seven withdrawal scenarios](evidence/service-alternatives-1dc42c9e.json) give [26 complete round trips](evidence/provision-night-all-20261219.json), 27.02 km in aggregate. Each affected district example has an original and a replacement destination. No reported impacts, drops or air frames at those departure times.
- [The closed doors](evidence/provision-night-doors-20261219.json) give 13 clean and seven rejected returns. A capsule cannot stand within the door leaves at the upper targets for 9070 and 7428. All seven corresponding foot-of-stair trials clear. A turn at the stair foot does not prove entry.
- [An unstaffed purchase](evidence/provision-night-carry-20261219.json) from the court at 8190 to 6477 and back covers about 1,125 m at 30, 60 and 90 Hz. The swept 3.2 L hypothetical parcel returns with no impact. The test has no seller and does not establish a transaction.
- [The Peripatos supply study](evidence/provision-night-supply-20261219.json) gives 39 clean local returns and three reproducible failures. At all three rates a supplier trying to pass straight through the queue stops against the second waiting customer. Preserve a separate delivery approach.

## Reproduce

Run from the project root. The map command writes a comparison to stdout. For each controller command retain the JSON lines as a single ordered array and compare apart from UTC. Use [the plot script](evidence/provision-night-plot.mjs) with rsvg-convert for the plan.

```sh
node docs/coordination/evidence/provision-night-map.mjs | cmp - docs/coordination/evidence/provision-night-map-20261219.json
node tools/service-alternatives.mjs --grain | cmp - docs/coordination/evidence/grain-alternatives-1dc42c9e.json
node tools/service-alternatives.mjs | cmp - docs/coordination/evidence/service-alternatives-1dc42c9e.json
node tools/service-walk.mjs --alternatives --roadside --stroll-turns --carts
node tools/service-walk.mjs --grain-doors --foot --carts
node tools/service-walk.mjs --grain-carry --carts
node tools/service-walk.mjs --peripatos-supply --carts
node --test test/grain-live.test.mjs test/household-routes.test.mjs test/service-alternatives.test.mjs test/merchant-frontage.test.mjs
```

All 16 focused checks passed. The current results leave the [independent entrance failures](PROVISION-READER-APPROACHES-20261219.md), private interiors, waste disposal, sales, traffic phases and inhabited field walks open. The earlier bridge, steering and access reports keep their own dates.
