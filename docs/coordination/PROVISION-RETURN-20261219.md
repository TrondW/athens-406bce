# Walking the untested end of the queue

19 December 2026 UTC · R-0039 · topography · [services](Board.html#services) · [forward monitor](HouseholdWalks-20261219.html)

**5,050 different off-site assignments tested.** In this fixed comparison 445 starting plots have had all their assigned off-site journeys tried. The outcome of a journey is a separate question. The remaining 25,506 assignments are still open in this sample. The 881 on-site assignments and the 554 plots with no service assignments are excluded from both totals. The latter need an access or use decision. A complete set of assignments would still leave sanitation, washing, private thresholds and occupied walking open.

![Progress by district and outcome by service](visuals/provision-return-20261219.png)

## Two traffic histories

The original [forward census](../../tools/household-census.mjs) prioritises district, trade and purpose groups. Its first [5,000 assignments](evidence/provision-return-5000-20261219.json) cover 4,333 ordered origin and destination pairs. Of these, 667 were used for more than one purpose. Fourteen pairs changed outcome between visits. A stop occurs at one of the two visits in all fourteen. Keep both results for retesting. A changed result alone does not identify the cause. The 740 alert rows with positions contain 890 event markers. The maximum ground change is 473.45 mm at visit 1012. The earlier [2,000-visit atlas](WalkAtlas-20261219.html) retains its own time horizon.

The last part of the schedule remained untested. A [second worker](evidence/provision-return-load.mjs) starts with a fresh traffic clock at assignment 30,556 and reads the same queue in descending order. Only the order of errands changes. All walks still go to the assigned destination first, then back. This first checkpoint includes its first 50 assignments. The [comparison](evidence/provision-return-first-20261219.json) counts each original assignment once and keeps both time series separate.

| Sample | Clear | Contact or air | Floor change | Stopped | Shared end |
|---|---:|---:|---:|---:|---:|
| First 5,000 in order | 4,259 | 162 | 463 | 115 | 1 |
| Last 50 in reverse order | 35 | 8 | 7 | 0 | 0 |
| Distinct assignments | 4,294 | 170 | 470 | 115 | 1 |

Stops take precedence over contact, then floor change. In all, 504 assignments exceeded 200 mm somewhere, including those with a higher-priority outcome. There were 118 with recorded cart contact. The 2,461.98 km of measured motion includes incomplete journeys. Neither the tested share nor the order is representative of traffic demand. See the [porch](PORCH-PATHS-20261219.md) and [harbour approach](HARBOUR-SUPPLY-20261219.md) examples of apparently successful returns intersecting visible stone.

Both workers retain 25 input signatures, six carts, 8,931 tree colliders, no people, a 420 mm player radius and 60 Hz updates. The original uses a target duty of 35% of a single worker. The second uses 22.5% and observes both sets of stop and pause files as well as the board pacing gate. It stops when it sees the forward range. If the forward series later reaches a previously sampled assignment, prefer its observation in the unique count and keep the reverse result for comparison. Do not splice clocks, durations or cart positions. Any changed input invalidates the live comparison.

## Verify the fixed point

The [reader](evidence/provision-return-check.mjs) checks every original queue field, running tick position, signature and classification against the two local journals. The [four tests](evidence/provision-return-check.test.mjs) include wrong order, denominator, overlap, changed contact, tick splice, changed destination and earlier alert equivalence. All four passed. The [plot generator](evidence/provision-return-plot.mjs) takes the paired JSON as its argument. To measure a later point leave the two counts off the reader command and use a new filename.

~~~sh
set -eo pipefail
d=docs/coordination/evidence
a=out/reconstruction/provision-1dc42c9e-20261219T064553958Z
b=out/reconstruction/endwalks-1dc42c9e-20261219T083607151Z
node tools/household-barriers.mjs "$a" 5000 | cmp - "$d/provision-return-5000-20261219.json"
node "$d/provision-return-check.mjs" "$a" "$b" 5000 50 | cmp - "$d/provision-return-first-20261219.json"
node "$d/provision-return-check.test.mjs"
~~~

First forward hash 431858bf, reverse ac89002e, queue 1ef523b4, loader 5d56cab2. Both retain atlas 594c54ad and lanes 1dc42c9e. No changed production meshes or field clearance. Independent review pending.
