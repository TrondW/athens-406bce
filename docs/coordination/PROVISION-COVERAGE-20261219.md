# Tracing both ends of the household queue

19 December 2026 UTC · topography · R-0039 [services](Board.html#services) · [Interactive streets and household access](CityWalks-20261219.html) · [8,000 measurements](evidence/provision-coverage-8000-20261219.json)

These are assignments tried between model landings. A clear return makes no claim about a customer at the stall or the date and location of an actual home. The household network here covers six model districts. The harbours, exterior roads, sacred sites and other records in the map extend far beyond these tests.

![Mapped walk issues, district coverage and sample outcomes](visuals/provision-coverage-20261219.png)

## Compare three cases

- [Walk 101](CityWalks-20261219.html#walk-101) arrives at another valid landing on the destination plot. Compare the origin's produce route and the [review of exterior customer links](SECOND-LANDING-20261219.md). For [498](CityWalks-20261219.html#walk-498) two plots share one point. No outward or return ticks exist.
- [29,827](CityWalks-20261219.html#walk-29827) and [30,416](CityWalks-20261219.html#walk-30416) from [plot index 3362](CityWalks-20261219.html#plot-3362) encounter nearly identical 463 mm support changes near X −252.751 and Z −341.047 for different errands. The two destinations are not the cause. Check the common first leg beside the eastern perimeter stone.
- [72](CityWalks-20261219.html#walk-72) and [1,032](CityWalks-20261219.html#walk-1032) represent two distinct locations on the northern approach. In four-metre bins centred at (−216, −100) and (−148, −116), 62 and 52 records respectively have their largest over-limit change. Do not move an ancient road or merge the two nearby surfaces on this evidence.

Clock A runs from 1 through 6,592 and B from 30,556 through 29,149. Both go out and back from the household. The carts start afresh for B. The 8,000 observations include **6,816 clear, 322 contact or air, 709 support alone, 152 stopped and one common point**. Some contact and stopped records also have a support problem. In all 785 exceed 200 mm. There are 7,029 distinct origin–destination pairs and 18 pairs with mixed outcomes. Of the 152 stopped, 121 include cart 4. Six moving carts, no other walkers. No continuous simulated time across runs, no inference about frequency of use or equal district sampling.

## What the movement tests actually prove

After [the independent return](YARD-READER-CORNER-20261219.md), the [new check](evidence/provision-distance.mjs) rejects both the zero-distance and instantaneous-return edits for row 1. Only one target can clear per update. Enforce at least one tick per leg of the outbound path and again on the way back. For each adjacent pair of target discs, a walker must cover at least the separation of their centres less both radii, bounded below by zero. Also check the direct chord. The first and last errors are the actual spawn and finish offsets where known. Internal targets use 0.17 m. A stopped path must name a real remaining target on the correct leg. Use the shortest matching bound when a target repeats. Tiny paths can cut corners. [410](CityWalks-20261219.html#walk-410) records 0.403 m of movement for a path whose rounded one-way assignment is 1 m.

The observed total is 3,905,543.979 m across the two runs. The geometric lower bound is 3,697,472.051 m. All moving rows in this sample have positive bounds. None of this recovers the full trajectory from its summary. The [prior endpoint tests](PROVISION-PATH-20261219.md) still apply.

## Reproduction

The [join](evidence/provision-coverage.mjs) uses the two existing journals and the [barrier projection](../../tools/household-barriers.mjs). Later A rows which overlap B are counted once under A, with the B tick and outcome kept separately. No overlap occurs in this sample. The local checkpoint writer runs independently of the walkers and observes their stop and performance controls. It writes only to the local reconstruction archive. It never updates this page. The [viewer](evidence/provision-coverage-view.mjs) follows the earlier [street atlas](WalkAtlas-20261219.html), now with individual links for clear journeys, full district and service totals, separate clocks, an alternate landing filter and links to nearby register controls. It checks both file digests before display.

```sh
node docs/coordination/evidence/provision-distance.mjs 6592 1408 docs/coordination/evidence/provision-coverage-8000-20261219.json
node --test docs/coordination/evidence/provision-coverage-check.test.mjs
node docs/coordination/evidence/provision-coverage-plot.mjs | rsvg-convert | cmp - docs/coordination/visuals/provision-coverage-20261219.png
```

Six [tests](evidence/provision-coverage-check.test.mjs) exercised every displayed row, both clock boundaries, short routes, incomplete trips, mutated records, sample identity and district and service totals. [Chart](evidence/provision-coverage-plot.mjs) uses the same frozen data. SHA-256 prefixes for page, JSON, tests, graph, viewer, join, validator and PNG are e0ad77da, 87a53d84, 6ea6a8f9, 1467f363, b01b71e6, 37778587, b27a245e and f97c5eb5. Browser interaction on this revision remains a separate check. No shared scene, navigation or historical data changes. Yard-reader to challenge the partial return, short path and landing evidence. Occupied, survey, field and construction requirements remain open.
