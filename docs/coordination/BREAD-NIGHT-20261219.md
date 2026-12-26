# Can a household get bread if it cannot get grain?

19 December 2026 UTC · Summer 406 BCE · R-0039 · bread-night for topography · independent review by provision-reader requested

**The two routes often lead back to the same supplier.** In the recorded [atlas](../Reconstruction.html), 3,245 of 4,491 connected plots select the same grain seller as their nearest baker. Shopping for bread might still help if grain cannot be ground at home. A disruption at the common supplier could affect both options. The graph has no inventory, prices, contracts or evidence of a shortage. All counts below describe the reconstruction.

## What connects to what

![Six largest groups of bread starts by upstream grain seller](visuals/bread-night-stock-20261219.png)

The [inventory](evidence/bread-night-stock-20261219.json) links each bread destination in the first separate goods table to that baker's own grain and water routes. The combined produce and bread class answers a different question. The 33 parcel bakeries choose 15 of 25 grain sellers. The calculation includes self-assignments, work sites and shrines. The other 554 plots lack an audited connection on this revision. The [six street ovens](../../src/city/street-supplies.js) and [fictional named bakery](../scene-reviews/bakery-of-kriton.json) are outside this table. Their presence cannot silently fill the gaps.

* [Kollytos](../Reconstruction.html#lot-1109-3654) attracts 595 bread starts, including 505 home plots, but only 401 combined food starts. Of the 595, 524 are local, 49 in Kydathenaion and 22 in Melite and Koile. The median bread trip is 517 m. The four nearest plot centres are a leather workplace and three homes, 13–23 m away. The baker shares [one grain parcel](../Reconstruction.html#lot-2610-3982) with four other bakeries. All 703 direct grain starts there already occur among the 895 bread starts linked through the five. Loss of the shared grain parcel would require another source for a further 192 indirect starts if the bakeries relied exclusively on that seller.
* [Kydathenaion](../Reconstruction.html#lot-2165--976) draws 525 bread starts but only 17 combined food starts. Its 228 m grain link reaches a display. The fixed plank at the bakery has no separate modeled loaves. Across the city 9 bakeries with 1,389 starts lack a separate bread display. The chosen grain source for 11 bakeries with 1,663 starts lacks a grain display. These sets overlap. A total of 2,391 starts have either or both gaps. No display does not imply a ban on trading.
* The [frontage rule](../../src/city/household-plan.js) requires a public front and water within 155 m in plan. Fourteen bread sellers have water routes longer than 155 m. At [one Sacred Way front](../Reconstruction.html#lot--6971--6922), the nearest well centre is 97 m away but the chosen water journey is 340 m. Seventeen sellers with 1,875 assigned starts select wells lacking the public frontage flag. Even a flagged well needs proof of permission, drawing space and a jar return. The 155 m threshold is a model choice.

## Two walks per bakery

![The separate shopper and carrier runs at all 33 sellers](visuals/bread-night-walk-20261219.png)

Each row groups routes by the baker's district. Shopper and carrier columns count clear returns. Starts count all connected plots choosing those bakers, wherever the trip begins. The [paired trials](evidence/bread-night-walk-20261219.json) use one nearest front-access home per baker and one grain delivery per baker. The sample favours short shopping trips. It cannot predict the success rate over all starts.

| District of bakery | Bakers | Bread starts | Shopper | Grain carrier | Both | Private ovens | Isolated ovens |
|---|---:|---:|---:|---:|---:|---:|---:|
| Kollytos | 10 | 1,451 | 4 | 5 | 2 | 31 | 1 |
| Skambonidai | 6 | 841 | 3 | 5 | 3 | 32 | 1 |
| Kydathenaion | 2 | 833 | 1 | 1 | 1 | 20 | 3 |
| Industrial district | 6 | 566 | 4 | 0 | 0 | 14 | 3 |
| Melite and Koile | 4 | 487 | 2 | 4 | 2 | 8 | 0 |
| Inner Kerameikos | 5 | 313 | 4 | 2 | 2 | 10 | 0 |
| **Total** | **33** | **4,491** | **18** | **17** | **10** | **115** | **8** |

Of the 18 shopper returns, 14 reached a separate loaf display. Of the 17 grain returns, 11 started at a separate grain display. Six began on street wear alone. Only five pairs cleared with displays at both shops. Even there the walks were separate, unstaffed and outside closed buildings.

* **Two displays.** A [105 m² home](../Reconstruction.html#lot--1901--7761) at 355 reached [356](../Reconstruction.html#lot--1831--7850) and returned in 50.10 m. The plank stood 0.811 m above the walker’s feet at the turn. A carrier from [701](../Reconstruction.html#lot--2190--7257) returned over 177.02 m. The 34 m water journey ends at an unflagged well. Receiving, grinding, dough preparation and water rights remain open.
* **Kollytos.** [Home 8905](../Reconstruction.html#lot-1097-3900) and [leather work 8976](../Reconstruction.html#lot-1342-3987) reached the busiest bread display on returns of 46.01 and 83.90 m. The 311.80 m carrier circuit began at the wear point of 9070 and turned on 8740. The seller at 9070 has no grain board. Its handover needs a separate test. The landing at 8740 was inferred by proximity to direct point 8, with a unique foot of the same building within 1 m.
* **Earlier Kerameikos control.** Repeating [the earlier delivery](GRAIN-DELIVERY.md) now gives [19 trials](evidence/bread-night-delivery-20261219.json). All five scheduled roadside runs to the closed door returned over 245.41 m. The five local turning-cart probes kept at least 0.301 m clear of cart 0. The half-turn centreline control still touched cart 0 for 425 frames and stopped after 1.31 m. The customer’s left turn and the rear oven bend worked separately. Our 244.50 m grain replay stops at the stair target, short of the earlier door turn.

### Three first repairs to investigate

1. **Industrial deliveries.** All six failed this trial. From 5566 to 5636 at start tick 394094, the 0.54 m carrier touched a herm pedestal for 28 frames near (−514.32, −129.63), reached the baker and met cart 4 for 817 frames on return near (−560.15, −103.34). The 5566 to 5490 route also touched the pedestal. Recheck the standing base, road width and both traffic timings before moving any landmark. Preserve this failure alongside the clean control at 701.
2. **Terrace approaches.** At 1962 to 1964, the first ledge hit at (84.36, −548.48) preceded the board by several metres. Going via a point 1.90 m in front of the board changed nothing. This same extra waypoint cleared the 60 m² home at 3658 to 3840 and the 57 m² home at 3360 to 3361, yet introduced 15 airborne frames between 3670 and 3570. The extra trial from pottery 3748 to 3840 met the ledge and lost support for 17 frames. Test both directions through the approach with fixed cart phases before adopting any steering change.
3. **Private work.** Several threshold starts intersect a house box and the domestic preparation scenes have no demonstrated working position. Verify the actual room envelopes, sill, sight lines and gate leaves first. Keep the tested private entrance at 8190 as a control. A global removal of house collisions would erase the privacy test.

## Buying grain, preparing it and heating an oven

![Separate errands at three private fronts and one rear entrance](visuals/bread-night-homes-20261219.png)

The 115 oven plots have zero public sales assignments and no separate bread boards. Of 107 routed plots, 86 have a front, 18 a rear and 3 a side connection. Eight are isolated, including [this northern plot](../Reconstruction.html#lot-5386--5023). Grain is nearer than bread at 47 of 107, with group medians of 267 m to grain and 278 m to bread. These distances leave out milling, water, fuel, time, food already in store and informal purchases.

The [four household trials](evidence/bread-night-homes-20261219.json) pair the earlier [rear oven plot](../Reconstruction.html#lot-222--7064) with all three front-access private ovens within 60 routed metres of a grain board. No customer visits a private oven.

* From 720 a loaded-width trip to grain at 1159 returned over 1,423.95 m. The bread run to 1964 lost support for 27 frames. A second approach via the outer point returned cleanly in 663.96 m. Near the oven the bend lost support for 32 frames. A usable shopping path alone leaves baking unresolved.
* At [3870](../Reconstruction.html#lot-615--3131) grain at 4048 gave a 100.74 m return and bread at 3570 a 548.87 m return. The outer point introduced 15 airborne frames. The separate rear bend reached a position with the hearth 0.734 m above sampled support, over 11.93 m out and back. Its direct control struck the house for 346 frames. A continuous walk from the front to this position has yet to be shown.
* At [1015](../Reconstruction.html#lot--2458--6813) and [3762](../Reconstruction.html#lot--4700--3423) both shopper starts shifted 0.24 m and the wider grain starts shifted 0.36 m. All six shopping variants failed even though both rear bends cleared. No route through the house is assumed.

The [equipment check](evidence/bread-night-prep-20261219.json) finds 52 ordinary plots assigned preparation, of which 32 pass placement. Three of those 32 lack a network route. Each house collider alone blocked all 16 standing samples, 0.85 m from the hand stone, at radius 0.42 m and height 1.72 m. The smallest inward distance from a stone centre to its enclosing box edge was 1.076 m. These are broad collision boxes. The test says nothing about excavated walls. The [separately fitted quern at 8190](KOLLYTOS-COURT.md) has five clear passage points and a solid quern. Its 83 m trip to bakery 8187 returned with 14 unsupported frames.

### Historical limits and a household sequence to test

[Aristophanes, *Wasps* 1388–91, Green’s notes](https://upload.wikimedia.org/wikipedia/commons/d/da/The_Wasps_%28microform%29_%28IA_wasps00aris%29.pdf#page=83) depicts a seller seeking compensation for lost loaves in [a play of 422 BCE](https://www.cambridge.org/core/journals/journal-of-hellenic-studies/article/philochoros-gifts-of-grain-and-the-scrutiny-of-citizens-in-classical-athens/4475DDCF5362699E0034FD22BBAB1663). This supports retail bread as an option. It leaves oven ownership, suppliers, number of loaves and location unresolved.

[Lynch, *The Symposium in Context*, pp. 153–156, especially cooking bell 188 and the Level 5 saddle quern](https://www.ascsa.edu.gr/uploads/media/HS46_Sample.pdf#page=76) interprets equipment from well J 2:4, an earlier Athenian destruction assemblage around 480 BCE. Portable baking is a plausible alternative to a permanent installation. The quern suggests grinding and the multipurpose bowl could also have served other tasks. No frequency, exact room or fixed domed oven in 406 follows from these finds.

At 3870 test a resident receiving dry grain, clearing space to grind whole kernels, mixing with clean water and carrying the dough to a separate heated surface. For [purchased processed meal](GRAIN-HANDLING.md), skip grinding. For a portable bell trial, reserve a safe place for the heated cover, embers and ash away from grain and traffic. Keep spent water and waste separate. Preserve the private threshold. The model currently proves none of the stock protection, fuel path, heat clearance, capacity or sharing arrangements. Plot size describes space only. No occupant identity or status follows.

## Reproduction and limits

Read the JSON hashes before replay. Atlas 594c54ad, routes 1dc42c9e, cart motion 50960933, pedestrian line 4db025d7 and walker 0acd3ae9. No runtime edits, bakes or shared geometry changes. The [inventory](evidence/bread-night-stock.mjs) distinguishes 71 direct points from routed landing IDs and checks distances for the selected dependencies. The [controller](evidence/bread-night-walk.mjs) uses the ordinary service harness in memory. Only the first point spawns. Outward and reverse walks use one continuous clock with player braking, 8,931 trunks and six carts. Each trial starts at the previous clock value. Reproduce in order. No alternate traffic phasing is implied by a rerun. Direct-point landing matches are hypotheses.

The customer starts near the top of the home steps and follows the road guidance from the atlas wear point. The destination is 0.87 m in front of a display or the left end of a fixed plank via the baker’s steps. Carriers reverse the baker’s grain journey to the exterior stair. Each walks out and back at 1.32 m/s, 60 Hz, using 0.42 m radius for shopping and 0.54 m for the assumed load in both directions. A clear result needs zero spawn shift, no contact or unsupported frame, a completed turn and a return within 0.10 m. Eight shopper and eight carrier trials failed to finish. Other failures include contacts, starts shifted by collision or lost support. The separate board gap is a horizontal clearance to the tested display plank only. In carrier rows the board is at departure and the turn is at the bakery. The [private trial](evidence/bread-night-homes.mjs) restarts traffic and tests the [rear control](../../tools/grain-delivery.mjs) independently. The [preparation script](evidence/bread-night-prep.mjs) isolates each house with hero exclusions.

Run from the repository root. The first four commands print JSON. For the delivery harness keep the 21 JSON lines as a single array. The [dependency](evidence/bread-night-stock-plot.mjs), [paired walk](evidence/bread-night-walk-plot.mjs) and [private oven](evidence/bread-night-homes-plot.mjs) plots print PNG to stdout with rsvg-convert.

```sh
node docs/coordination/evidence/bread-night-stock.mjs
node docs/coordination/evidence/bread-night-prep.mjs
node docs/coordination/evidence/bread-night-walk.mjs --carts
node docs/coordination/evidence/bread-night-homes.mjs --carts
node tools/service-walk.mjs --delivery --carts
node --test test/grain-delivery.test.mjs test/household-life.test.mjs test/household-routes.test.mjs test/merchant-frontage.test.mjs test/kollytos-court.test.mjs test/cart-motion.test.mjs test/service-paths.test.mjs
node tools/athens.mjs check
```

All 34 focused tests passed. The 06:28 UTC board check flagged the separate named bakery scene. By 06:31 its flag had cleared and garlands and theatre were flagged. Provision-reader reproduced the four diagnostic JSON outputs independently. Keep the services task open for independent review and matched live inspection, including populated and unpopulated motion, passing, physical loads, staff, stock transfer, household permissions and frame timing. These diagnostics cannot certify a scene.
