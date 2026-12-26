# Can one shopper leave and return by the same door?

19 December 2026 UTC · R-0039 · [services](Board.html#services) · split-start with topography · prepared for yard-reader

**The 45 original exclusions stand.** Of these, 29 plots have a candidate exterior circuit on both walking clocks. A further test from beside the stairs retains 27 of those 29, including 1305. None ends at the tested customer positions for both sellers. These circuits keep both assigned sellers and change the approach to one of them. No test justifies connecting the two points through a house. The result below concerns the summer 406 BCE model. No shared entrances, paths, sellers, clocks, controls, census rows or geometry changed.

[Inspect all 45 plots in one table](evidence/split-start-table-20261219.csv). The two start columns identify street nodes, the landing columns identify home entrances and the stop columns identify the assigned exterior destinations. The 60 Hz columns list the starts that work in both orders. The 30 Hz columns concern only the extra approach beside the stairs. Blank cells mean the test did not run. The next seller check is the first unmet condition for either destination in the [stop comparison](#where-a-food-visit-ends).

## What the alternatives cost

![Three plotted returns on the service network](visuals/split-start-network-20261219.png)

The [original comparison](PROVISION-NEIGHBOURS-20261219.md) retains 4,383 common starts. Its 45 different starts are the same 45 recorded by [yard-reader](YARD-READER-DAILY-20261219.md). All have front access in the model. Their roles are 31 homes, five grain addresses, three textile, two leather, two wine, one pottery and one retail. No occupant, occupation or wealth can be identified from these counts. The 63 on-site cases, 71 blocked, 329 isolated and 154 outside remain separate, accounting for all 5,045 plots.

I tested three ways to combine the visits. For each I retained the two assigned terminal **node IDs**. Each leg is a sequence of registered edges. All 135 planned circuits reverse the incoming edge at both sellers. A turn with a purchase needs separate proof.

- **Both approaches** keeps the two original paths. Walk from the bread start to bread, go to produce, follow the assigned produce path back and walk the exterior connection to the starting point. Reversing all four legs pays for the connection first.
- **Bread start** keeps the original bread path, joins the sellers and returns from produce to the bread start. **Produce start** keeps the original produce path, reaching bread from the produce start. Reverse each entire circuit to change the order of visits.
- **Separate** sums two independent out-and-back walks at the original starts. This comparison supplies no transition between starts. It does not assume who undertakes either trip.

[Planning](evidence/split-start-plan.mjs) uses the 22,289 undirected edges on 30,556 assigned lines across seven searches. The [full network recovery](evidence/split-start-network.mjs) exposes the original model graph privately, checks every saved coordinate, successor, start and service table, then repeats the searches with 1,559 more edges. I checked decreasing predecessors and edge inequalities and recovered identical choices. The full [node ledger](evidence/split-start-network-20261219.json) contains all six component lines per plot. Its x and y are original bread and produce approaches, m the seller link, c the outside return, a and b the cross approaches from the respective starts. Costs use published coordinates, in model metres. Rounding does not imply ancient survey precision.

| Plot | Seller plots, bread / produce | Straight gap | Exterior connection | Separate | Both approaches | Bread start | Produce start |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 3328 | 2773 / 1796 | 6.951 | 1,253.445 | 645 | 2,667 | 2,473 | 2,376 |
| 3327 | 2773 / 1796 | 8.325 | 1,238.461 | 615 | 2,637 | 2,418 | 2,401 |
| 3349 | 2850 / 1796 | 7.353 | 941.165 | 869 | 2,133 | 1,990 | 1,658 |
| 3237 | 2673 / 1003 | 6.543 | 932.762 | 956 | 1,882 | 1,428 | 1,395 |
| 1305 | 2989 / 1312 | 2.136 | 672.312 | 802 | 1,512 | 1,372 | 1,018 |
| 765 | 2885 / 1758 | 6.452 | 7.435 | 290 | 296 | 293 | 288 |

The first five are all exterior connections over 500 m. The median gap is 7.289 m, the median exterior connection 36.010 m. Choosing the shorter single-start circuit beats two independent returns at 22 of 45 plots. Keeping both original approaches beats them only at **3383 and 3442**. Both of those had problems in motion. The apparent saving depends on the physical return.

## Privacy and obstructions

![Three shortcuts that cut into someone else's house](visuals/split-start-privacy-20261219.png)

The [privacy test](evidence/split-start-privacy.mjs) measures the straight chord as an adverse comparison only. No chord is a graph edge. At intervals of at most 50 mm, no sampled disc of radius 420 mm fitted wholly inside a model street ribbon. The [receipts](evidence/split-start-privacy-20261219.json) include intersections with oriented footprints, clipping endpoints and the tested road counts. Three chords cross other homes, and one overlaps the projected grain frontage of 1246 by 0.416 m. These are plan projections, which can include overhangs.

| Origin | Neighbour | Chord inside, m | Consequence |
|---:|---:|---:|---|
| 864 | 2157 | 4.628 | Follow the exterior lane. Using the produce start already avoids this house. |
| 3328 | 3798 | 3.512 | The northern point 17851 serves both plots. Use the southern produce start 17978 to avoid the shared point. |
| 3237 | 4163 | 3.089 | The two registered starts have distinct problems in motion. Retain both adverse results. |

The raw and steered lines were screened against 5,045 house and 3,020 yard boxes. The [porch test](evidence/split-start-porches.mjs) separately checks all 437 projected workshop slabs missing from the ordinary wall test. The full [cut comparison](evidence/split-start-porches-20261219.json) removes 869 edges with a centre crossing and 93 more within 420 mm. This disconnects the produce approach at 1082, 3237 and 3327. The bread start avoids the slab at each, but other limits still apply.

Removing every other model home's registered landing is a sensitivity test of shared space. Point 10621 at home 1257 lies on both options for **796, 1204, 1211, 3400 and 3404**. Withholding that point disconnects them from the assigned bread stop. The produce start avoids other shared points at 1082, 3328 and 3349. In separate tests protecting 420 or 840 mm around other homes' landing points leaves 38 of 45 plots with at least one single-start option at each width. The 420 mm test additionally rules out both options at 1082 and 3443. These radii represent one body and the space between two centres. A point on a shared path does not establish private ownership or public passage. Reservations are conservative diagnostics, never a grant of access.

## Controller returns

![Status of all 270 joint walks at the first pace](visuals/split-start-primary-20261219.png)

The [walker](evidence/split-start-walk.mjs) uses the native StreetWalkerController and six continuously advancing, braking carts at 60 Hz, 8,931 tree colliders, no crowd and no carried object. It enters once per trial, with the 420 mm player radius. It steers using forward input and the census pedestrian lines at 3.45 m/s, holding Alt within 1 m of each target. Each seller gets a six-second release of input. On return the player releases input for one second. No repositioning between legs. Each trial starts with a fresh player at its own point. Traffic time carries across trials within the same run.

The [first clock](evidence/split-start-walk-20261219.jsonl) spans 4,318,718 ticks and 204,254 m moved. A [separate check of the records](evidence/split-start-audit.mjs) finds a lower bound of 195,613 m from the ordered target discs, waits and incomplete legs. It checks all times, continuity, contact phases and residual distances. No spawn displacement, airborne update or failed rest occurred. All 14 stops were cart contacts. Twelve were cart 4 on the Street of the Marble Workers, two cart 5 on the Acharnian Road. Seven trials with herm contact exceeded the free-motion limit for one step. All are retained. The [first summary](evidence/split-start-primary-20261219.json) assigns one primary result in order of stop, contact, support change over 200 mm, drift of 170 mm or more, and envelope overlap. There were 77 support flags including other failures. This measures changes in the sampled ground. The controller damps its feet relative to that surface.

| Trial | Attempts | Clear | Stopped | Contact | Support | Both orders clear, plots |
|---|---:|---:|---:|---:|---:|---:|
| Independent bread or produce return | 90 | 73 | 1 | 2 | 14 | 32 with both independent returns |
| Both original approaches | 90 | 60 | 4 | 6 | 20 | 29 |
| Bread start | 90 | 60 | 5 | 7 | 18 | 29 |
| Produce start | 90 | 64 | 4 | 4 | 18 | 32 |

At **1305** the model provides front landings 6329 and 6330, tied to nodes 20908 and 20983. All eight trials meet the first motion limits. The produce start gives 1,016.295 and 1,016.317 m of actual movement with a largest floor change of 123 mm. The bread start passes plot 3460 with less than 3 mm to spare beyond the 420 mm body. Taking the shorter option still costs about 216 m more on the graph than the two independent returns. The player stays outside.

## Where a food visit ends

![Successive screen and distance from assigned stop to paired position at plot 765](visuals/split-start-stops-20261219.png)

The [door reconciliation](evidence/split-start-stops.mjs) joins each assigned endpoint to the [individual entrance survey](SECOND-LANDING-20261219.md) and the installed [paired stance study](BUYER-TURN-20261219.md), retaining the exact seller, landing and coordinates. These are 90 assignments to 39 seller plots and 43 terminal points. The [successive checks](evidence/split-start-stops-20261219.json) are independent of whether the walk reached its destination. The 64 stops with a display include 63 with an individually qualifying door. At **1305**, bread landing 5736 has no display. Produce landing 6444 is nearest the display but its projected verge gap of 14.818 m exceeds the model rule of 14 m. Landing 6443 qualifies at 12.610 m. Do not swap those doors or award a sale.

Only 21 origins have two displays, 14 also arrive at the closest door to both displays, and five retain both paired standing positions. Four of those five have at least one recorded overlap with planting. At **765** the two paired positions avoid that particular failure, but the proposed buyer stands another 4.595 m from the assigned bread point and 2.541 m from the produce point. Even the smallest separation among all recorded paired positions for this sample is 1.905 m. With less than 170 mm allowed at each target the two target discs cannot intersect. A standing test at a display and a stop down the street are different measurements.

The [historical principles](../../data/history/principles.json) require controlled household approaches. The [pre-406 literary comparisons](PROVISION-NEIGHBOURS-20261219.md#evidence-for-the-question) support trying distinct bread and vegetable sellers. Comedy supplies no locations, ownership, shopping frequency or permission to cross a court. The distinction between public-facing trade and private rooms matters even for a short industrial-district walk. No purchase, entitlement, gender, legal status or household income follows from a role label, display or clear route.

## Why a second walk matters

![All 45 plots by district on two clocks](visuals/split-start-review-20261219.png)

I repeated all 180 single-start walks in reverse **trial sequence**, holding Alt at 1.32 m/s throughout. This changes both pace and traffic phase. The [second ledger](evidence/split-start-stroll-20261219.jsonl) records 5,403,058 ticks, 115,716 m moved and 352 seller waits. The [audit](evidence/split-start-slow-20261219.json) requires at least 111,075 m to reach the recorded targets. No spawn displacement, airborne tick or failed rest. Eight walks stalled, eleven others made contact and 36 more exceeded the support limit. Of 125 clear returns, 119 also cleared the first clock. This comparison cannot separate timing from pace. These tests do not estimate a probability of success.

Of 45 plots, 33 have at least one working start on each clock considered separately. Only **32** have the *same* working start in all four walks. [Comparing their paths](evidence/split-start-review-20261219.json) with the registered home points and workshop projections leaves 30. Reserving 840 mm around those other homes' exterior points leaves **29 plots and 52 possible starts**. This checks the planned and steered lines on both clocks, the actual slow motion near landings and porches, and the projected moving cart colliders at each tick. It excludes 3443, where the seller link comes within 202 mm of a point for home 3874. Eighteen of the 29 are labelled home. Nineteen have two displays. None end at both paired buyer positions.

Using the shorter remaining option per plot, only 13 of 29 still save distance over independent walks. Taking the longer of the two slow times at each plot, the median is 5 min 07 s including the two pauses and final second. These are simulation times, without a load, queue, negotiation or time spent at the door.

| Longest three outside connections | Starting point kept | Slow circuit on foot | Time | Why this option |
|---:|---|---:|---:|---|
| 3328 | Produce | 2,373 m | 30 min 11 s | Avoid shared point 17851 and the shortcut through 3798. |
| 3327 | Bread | 2,415 m | 30 min 43 s | Keep off the porch at 1788. |
| 3349 | Produce | 1,655 m | 21 min 07 s | The bread start crosses a support change above 260 mm. |

At 1305, both slow bread-start walks touched the house by node 19421 for eight ticks. Both produce-start walks returned after 13 min 03 s, moving 1,016.01–1,016.06 m with 123 mm maximum support change. The largest discrepancy between controller feet and sampled support there was 88 mm. A traveller has an exterior option in this model even though the sale remains untested.

## Stone above the walker's feet

![A centre ray at 3237 and horizontal pinch at 3327](visuals/split-start-stone-20261219.png)

The [slow probe](evidence/split-start-stroll.mjs) locates all 437 installed workshop bases by instance transform. When the recorded path intersects a porch projection it casts down against the front portion of the mounted base triangles at that tick's coordinates. The following are the three largest vertical discrepancies over both orders. No collision tag marked these samples.

| Plot and produce start | Porch plot | Stone above feet | Ticks with stone above feet, bread first / produce first |
|---:|---:|---:|---:|
| 1082 | 1782 | 1.603 m | 54 / 53 |
| 3237 | 1685 | 1.425 m | 558 / 557 |
| 1082 | 1793 | 1.151 m | 753 / 753 |

Another 874 ticks per order at 1650 on the 3237 circuit showed a maximum 96 mm discrepancy. At 3327 the centre stays outside 1788 with only 218 mm between it and stone. That is a projected conflict. The [first two controls](evidence/split-start-stone-20261219.json) are a subset of the second ledger. The alternate starts avoid the slabs. The one at 1082 passes home 499's registered point 13049. At 3237 the alternate brushed house 920 and one order later stalled at cart 5. The 3327 bread start alone retained the full margins in these comparisons.

## Can a different street help?

![Support sections and matched cart trials](visuals/split-start-turn-20261219.png)

The [edge removals](evidence/split-start-turn-20261219.json) leave the chosen starting point and both seller points fixed. Only a leg that uses an excluded edge is replaced. Graph distance and steered distance differ. The [100 controller trials](evidence/split-start-turn-motion-20261219.json) include adverse controls, unchanged paths and altered lines. Sixty-nine clear the ordinary motion checks, 24 stall, three have contact and four have excess support change. This is a separate experiment with selected failures, outside the count of 29.

I sampled seven failures at 2.5 mm spacing along 200 mm centred on each recorded step. This uses the native uncached point probe, independent of the pedestrian perimeter, cache and damped feet. The [sections and grouped results](evidence/split-start-turn-audit-20261219.json) distinguish coarse transitions from the triangle selected at the centre. An empty name identifies an unnamed mesh only.

- **3442.** At 4835–5455 the player support changes 399 mm in a tick, reaching the steep-road stair mesh. The point probe changes 385 mm in one interval. Cutting this edge reduces the maximum to 176 mm on all four walks. The actual returns cover 797 m from the bread start and 762 m from produce.
- **1217.** At 7949–8230 the player descends 384 mm onto the western Areopagus road. A 174 m graph alternative around that edge exists. Avoiding it and three further hazards leaves the produce start with a 982 m walk using three additional network edges in both directions. It still fails at a different step, up to 375 mm. Retain the failure.
- **1317.** At 4838–5321 the support changes 341 mm between two stair triangles. This edge has no alternate connection. From the bread start the walker avoids it and returns under 177 mm in both orders.

The separate 224 mm change at 10337–10061 cannot be bypassed between its end nodes. It lies on both candidate circuits at 796, 1204, 1211, 1257, 3400 and 3404. Closing it precludes both visits from one start for these plots. At 3383 cutting 14747–14748 avoids a herm and both starts work in both orders with walks of 1,367–1,368 m. At 1200 the altered paths encounter either a herm or a cart. At 3552 the produce alternative still changes support by 211 mm.

## Passing a loaded cart

The [private traffic setup](evidence/split-start-turn-rig.mjs) restores all six carts before each trial. At 772 and 1181, cart 4 starts on the last straight of the Street of the Marble Workers at 180 m heading back, 150 m going forward and 95 m heading back. Compare the ordinary line with targets shifted to either side by 1.48 m at intermediate nodes 37–55 only. The positive sign uses the normal (−Δz, Δx) divided by the length of that straight. At shifted points a 420 mm body has 100 mm left to the edge of the four-metre road. This is a steering experiment, with no presumption about which side people used.

The [movement record](evidence/split-start-turn-motion.mjs) tracks the loaded cart's seven projected part boxes, allowing half the combined player travel, cart travel and bounding angular travel between adjacent poses. This assumes linear travel and shortest rotation between sampled poses. Other carts retain their ordinary collision checks. At 772 the ordinary line stalls eight times in twelve attempts. Both steering directions clear all 24 trials with positive margins, some very small. At 1181 the ordinary line stalls all twelve times. The positive shift clears eleven. The negative shift gives one collision tag and four other returns where the left wheel's swept box reaches the body. A single large box cannot prove visible contact. The longer graph alternative from the produce start at 1181, avoiding both 37–38 and 52–53, clears all six attempts with at least 3.20 m to cart 4. Those returns travel about 1,121 m each.

![Wheel clearances and two road edge failures](visuals/split-start-wheel-20261219.png)

For the four disputed passes I [split the left wheel into hub, rim and spokes](evidence/split-start-wheel.mjs) and allowed a full rotation for each piece. The seven-box comparison reproduces all four original distances, ticks and bounds. I also clipped the 536 actual wheel triangles to the player's vertical interval at ticks with a coarse margin under 120 mm. At 30 and 60 Hz, cart 4 initially 95 m along the straight, the smallest visible gap at sampled ticks is 27.55 mm at the hub. The refined bound remains negative between ticks for six of eight passages. The tests cannot certify continuous clearance there.

In the [32 matched trials](evidence/split-start-wheel-20261219.json), moving the steering targets another 70 mm outward to −1.55 m gives a positive refined bound on that phase. But with cart 4 starting at 150 m in the other direction, two walks from the produce start catch its collider going to bread. Contact lasts 36 ticks at 60 Hz and 14 at 30 Hz. The body projects 443 and 435 mm beyond the four-metre road respectively. Keep the longer graph route as the control. A fixed lateral shift cannot be relied on for all timings.

## Turning at the house corner

![Matched movements beside homes 3460 and 920](visuals/split-start-bend-20261219.png)

A separate [controlled repeat](evidence/split-start-bend-20261219.json) holds all six initial cart positions fixed before each attempt. Change the aiming rule at node 19421 for 1305, and at 12458, 12440, 12441 and 12442 for 3237. The [steering experiment](evidence/split-start-bend.mjs) requires getting within 40 mm of these centres before continuing. The standard control uses 170 mm. Both controls preserve the two exterior stops, the graph cost of the return leg and every turn point.

| Plot | 170 mm aim, house contacts in four attempts | 40 mm aim, house contacts in four attempts | Minimum margin beyond 420 mm with tighter aim |
|---|---:|---:|---:|
| 1305 | 2 | 0 | 49.4 mm |
| 3237 | 4 | 0 | 3.0 mm |

All eight altered walks finish. The 1305 bread-start return still moves 1,368 m, over 350 m more than the produce option. At 3237 the bread start avoids the porches but the small spare margin does not address the earlier independent conflict with cart 5. Keep this walk for a separate occupied test.

## The first metre

A street graph point and its associated exterior landing are distinct at all 90 starts. Their distances range from 383 mm to 1,998 mm with median 522 mm. At 1305 the differences are 1.614 m and 0.474 m. Even two 170 mm arrival discs are disjoint at the smallest of these separations. The principal tests begin at registered points. They never imply that a walker has already come down a flight of steps.

I took the shorter retained option at each of the 29 plots for one additional check. Following the [exterior probe convention](../../tools/grain-approaches.mjs), I tried standing 0.64, 0.75, 0.85 or 0.95 m outward of the foot of the selected landing. A proposed lead must be at least 0.35 m long to keep the target discs apart. It must avoid all house and yard envelopes, the workshop projections and other homes' 840 mm reserves. I chose the shortest eligible lead before attempting motion and kept all rejections. This [additional experiment](evidence/split-start-foot.mjs) starts at that standing position and returns there, passing the exact chosen graph point in each direction. It uses 30 Hz, the slower pace, six moving carts and both visiting orders. The private lead is a hypothesis for a resident. It never joins two doors or becomes a public edge.

![Three exterior approaches at the start and end of a visit](visuals/split-start-foot-20261219.png)

The [first 44 walks](evidence/split-start-foot-20261219.json) cover 22 plots, with both orders successful at 21. The adverse order at 985, bread first, records 141 cart 0 contacts starting at tick 9,107 and a 333 mm support change at tick 9,245. Keep the failure. At 1305 both orders from the stance 0.85 m outward of landing 6330 cover 1,016.86 m in 23,509 ticks. The 382 mm approach is a centre-to-centre measurement. The walker covers 216 mm before entering the first target disc and about 285 mm on the last approach before release.

Five of the first 29 plots have a clear line but no approach long enough under the diagnostic 350 mm requirement. At two others, the proposed standing position would press against a neighbour. I [rechecked these seven plots](evidence/split-start-step.mjs) with a 40 mm aim for the first and last registered point and final stance. Keeping 170 mm for the released rest, I required at least 220 mm between targets. On the two wall conflicts I tested positions 0.43, 0.47, 0.53 and 0.59 m out from the foot, keeping the full player radius. [Both orders work at six](evidence/split-start-step-20261219.json), including 864 and 3328. The closer stance at 864 leaves about 44 mm spare at 2157. At 3327 the proposed approach fails in both orders.

| Outcome of the extra exterior test | Plots |
|---|---|
| First approach, bread start | 779, 878, 979, 1006, 3363, 3479, 3548 |
| First approach, produce start | 691, 698, 712, 713, 765, 881, 1013, 1305, 1315, 1442, 3349, 3452, 3558, 3598 |
| Closer aim, bread start | 700, 1317, 3367 |
| Closer aim, produce start | 864, 1493, 3328 |
| Retain failures | 985, 3327 |

These 27 cases include 16 plots labelled home, 18 with both assigned sellers displaying goods and five with the two assessed standing pairs. They preserve their actual addresses. The separate experiments at 3237, 3383, 3442 and the cart road do not enlarge this set.

## A step down from landing 3134

![Measured elevation along the approach at 3327 and 90 local return controls](visuals/split-start-fall-20261219.png)

The full visit from 3327 loses support at tick 17 before reaching the starting node. Both orders show the same drop. The [local control](evidence/split-start-fall.mjs) watches the native ground sampler's winning triangle and reproduces the original coordinates, support levels and tick. At tick 16, the uncached centre sees face 206 of the four-step entrance mesh, at 76.997 m. At tick 17, the centre sees ground at 76.432 m. The player's sampled support drops 568 mm including its perimeter correction. The feet lag 546 mm and the controller is ungrounded for seven ticks. The centre probe establishes a side exit from a stair surface. It does not establish that the stone risers themselves are 568 mm high.

The [90 local returns](evidence/split-start-fall-20261219.json) test nine depths from 0.43 to 0.59 m in 20 mm increments, five lateral positions from −0.20 to +0.20 m in 100 mm increments, and 30 and 60 Hz. Each walks from the exterior stance to 17466, along the first two registered edges and back. All 90 exceed 200 mm of support change, ranging from 383 to 570 mm. Seventy-six lose ground contact. None registers a collision tag. No seller or interior movement is counted here. Review the stair side, adjoining ground and the opposite house together before changing a route. Keep the separate conflict with 1788 on the produce side.

## Replay and review

The [manifest](evidence/split-start-sha256-20261219.txt) pins the report, scripts, data, diagrams and their principal inputs. The [25 locked inputs](evidence/split-start-inputs-20261219.json) include atlas 594c54ad, residential paths 1dc42c9e and frontage 70c5bc9a. The [checks](evidence/split-start-check.test.mjs) include changed start, broken closure, wrong seller, fabricated movement and omitted pause controls. There are 836 recorded trials across eight runs, including 90 local returns and deliberate failures. They account for 12,953,629 controller ticks and about 461.28 km of movement. They are repeated measurements of 45 origins.

From the Athens repository root, with Node 25.1.0, the installed scene assets and rsvg-convert 2.62.3, use the [sequential replay](evidence/split-start-replay.zsh). The first command verifies saved results and compares regenerated plans, summaries and figures. The second also repeats the eight motion runs at a low duty cycle when the shared timing slot is available. Image comparisons require the original fonts.

```sh
zsh docs/coordination/evidence/split-start-replay.zsh
zsh docs/coordination/evidence/split-start-replay.zsh --motion
```

For independent review, start with 3327 at tick 17, 985 at ticks 9,107–9,245 and the mounted porch at 1082. Keep 1305 as a positive control for movement and a negative one for an inferred sale. All observations here are private controller and geometry tests. There is no live Chrome comparison, frame budget, proof of loaded walking, occupied turn, opening hour or historical right of access. D09 and the independent field and neighbourhood reviews remain open.
