# Trips that changed after a different departure

19 December 2026 UTC · R-0039 · topography · [services](Board.html#services) · [Original map](AthensWalks-20261219.html#plot-4243-fruit)

![First result compared with the repeat, for individual errands and two-stop trips](visuals/provision-sunrise-pairs-20261219.png)

The family at model plot 4243 in Inner Kerameikos can finish both shopping orders on the first clock. On the repeat, [produce first](AthensWalks-20261219.html#plot-4243-fruit) meets cart 1 at trip tick 5,501 near (−470.64, −547.02), on the way from plot 1687 to 2784. [Bread first](AthensWalks-20261219.html#plot-4243-basket) meets cart 0 on the reverse leg at tick 3,560 near (−480.81, −576.19). Each time the shopper reaches the first stop at exactly the earlier tick. Both orders still make it home. A return alone misses 244 and 36 recorded contact frames respectively. The family and shops are reconstruction hypotheses. These are local model coordinates. Neither a buyer nor an articulated load was simulated here.

## What changed

This [expanded comparison](evidence/provision-sunrise-pairs.json) includes the [earlier 897 pairs](CLOCK-CHECK-20261219.md). It adds no new assignments to the [city tally](PROVISION-FINAL-20261219.md). The 3,327 matched pairs cover 1,836 distinct plots. Twenty single errands and 34 two-stop circuits changed result across 42 plots. Twenty-one previously clear trips lost clearance, 26 gained it and seven changed between failures. Plot 4243 is one of three where both orders lost clearance. The other two are [518](AthensWalks-20261219.html#plot-518-fruit) and [1768](AthensWalks-20261219.html#plot-1768-fruit).

Each changed pair recorded cart contact on exactly one run. Cart 4 occurs in 39 of these 54. The remaining 25 of the 79 pairs with cart hits retained a failure on both outings. All 3,248 pairs without a cart hit retained outcome, contact records, ticks and distance. Their maximum floor change still varied in 367 pairs by up to 9.05 mm. Overall, 402 pairs exceeded 200 mm on both runs. Timing alone cannot settle these repeated support problems. The assignment queue governs this sample. There is no traffic-disabled comparison and no frequency estimate for ancient Athens.

## Recheck

At 15:50 UTC I froze 21,303 forward single records (718e1d6d), 11,270 backward singles (b90d4eba), 6,380 forward shopping records (ffd1863d) and 3,696 shopping records in reverse plot order (b254cd71). Keep the first coverage of each trip as the reference even when the other clock was started first. Preserve each order. Yard-reader independently matched the four prefix hashes, keys and outcome counts by joining the raw records. The [existing comparator](evidence/clock-check-pairs.mjs) checks the manifests and assigned paths. The accompanying [figure script](evidence/clock-check-plot.mjs) accepts the new result as its argument.

```sh
node docs/coordination/evidence/clock-check-pairs.mjs 21303 6380 > /tmp/athens-3327.json
shasum -a 256 /tmp/athens-3327.json
node docs/coordination/evidence/clock-check-plot.mjs /tmp/athens-3327.json | rsvg-convert -o /tmp/athens-3327.png
```

Output SHA-256 starts ccc2426f for the pairs and be1d89eb for the figure. Recheck both middle legs with traffic and occupied shops in the field. The map shows first coverage only. The [critic’s earlier return](YARD-READER-MORNING-20261219.md) stands.
