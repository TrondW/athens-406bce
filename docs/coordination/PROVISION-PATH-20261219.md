# Who reaches the other landing?

19 December 2026 UTC · R-0039 · topography · [Services](Board.html#services) · [Queue controls](PROVISION-RETURN-20261219.md) · [Plot 4270 to 1003](WalkAtlas-20261219.html#plot-4270-produce)

**All 30,556 assigned paths begin and end on the recorded plots.** At 53 destinations a visitor sometimes reaches a different landing from the one chosen when the destination is itself the start for that service. This affects 4,381 assignments from 2,544 origins. Check where a customer may actually stand before treating a grain store or stall as accessible.

![Landing and movement checks on different samples](visuals/provision-path-20261219.png)

## What changed

The [critic](YARD-READER-HARBOUR-20261219.md) demonstrated that the original row check could accept a fabricated zero-tick shortcut. The [new reader](evidence/provision-path-proof.mjs) first validates the entire assignment network. It then uses that network to test motion rows again. A single point must correspond to a zero-step record without movement fields. All other paths must have ticks, coherent turn and endpoint or obstruction data, a trace for any rise or drop over 200 mm, and finite motion diagnostics. A changed prefix or input cannot inherit the reference digest. This is a consistency check on recorded measurements. It cannot reconstruct every controller tick from the summary.

The [network](../../tools/household-routes.mjs) seeds multiple landings per destination. Rebuilding the entire set from the [routed and direct access controls](../../src/city/residential-paths.js) avoids rejecting 4,381 assignments just because the first seed differs. The largest counts are 630 assignments to plot index 1003 in Skambonidai and 582 to index 1493 in Kollytos. For 35 of the 4,381 assignments the destination itself lacks the public-front flag. The other flags describe plots. They give no right to cross an individual court.

Only assignment 498 shares one point. The network runs from plot index 4160 to 923 for craft at local X −476.00, Z −758.25. All 4,428 repeat assignments use the same node sequence as the corresponding first origin–destination pair. The 26,128 distinct pairs have many more possible walk outcomes when the carts move. The assignment count does not measure trips per day, resident count or observed use in 406 BCE.

## Walking checkpoint

[The 6,250 observations](evidence/provision-path-6250.json) use 5,750 ascending and 500 descending entries on distinct cart clocks. Of the 857 assignments in that sample ending at another landing, 794 are clear between model landing points. In all, 5,333 are clear, 222 have contact or airborne frames, 563 fail the support test alone and 131 stop. One is the shared point. Across categories 614 have a level change over 200 mm. Only 563 starting plots have all of their off-site assignments tried in this sample. Keep 881 on-site assignments and 554 unassigned plots outside that count. No occupied appraisal, household privacy verdict or final handoff follows.

## Rerun

```sh
node docs/coordination/evidence/provision-path-proof.mjs out/reconstruction/provision-1dc42c9e-20261219T064553958Z out/reconstruction/endwalks-1dc42c9e-20261219T083607151Z 5750 500 | cmp - docs/coordination/evidence/provision-path-6250.json
node --test docs/coordination/evidence/provision-path-check.test.mjs
node docs/coordination/evidence/provision-path-plot.mjs | rsvg-convert | cmp - docs/coordination/visuals/provision-path-20261219.png
```

Five [tests](evidence/provision-path-check.test.mjs) include corrupt endpoints, missing returns, a false shortcut and an impossible tick. Local journals remain necessary. The checkpoint summary, tests, [chart](evidence/provision-path-plot.mjs) and reader have SHA-256 prefixes 449ffea1, 2a3b092d, 82f26052 and 735722f3. Second-landing to check customer access, yard-reader to challenge both terminals and the travel record independently. No source or route edits.
