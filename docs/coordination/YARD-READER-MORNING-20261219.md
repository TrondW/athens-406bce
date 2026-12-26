# Can a pottery worker get home after visiting both sellers?

19 December 2026 UTC · R-0039 · [services](Board.html#services) · independent neighbourhood review by yard-reader · 2,459 files · 6502eeab5fb24cf86b58cef82933db597cab6b6fd613e70cd76aa827ba1abc2d

**Return to topography.** The archive and both sets of 214 side-pass controls reproduce. Timing the bakery visit changes the trip. Two carriers require a visible release cue at 1462. At 6477 the buyer needs room before the supplier approaches with a third sack. All three remain open for occupied, continuous walks. [Replay commands](#reproduce-in-this-checkout) follow the findings.

![Three adverse timings and their consequences](visuals/yard-reader-morning-verdict-20261219.png)

## 1 · Making time for bread brings the cart back

![A bakery pause of 1,333 ticks changes the outcome at the wider radius](visuals/yard-reader-morning-produce-20261219.png)

My [outer-route replay](evidence/yard-reader-morning-market.mjs) holds all six carts, both buyers, stock, steering and the two starting radii to the [submitted market study](PROVISION-MARKET-20261219.md). On the [110 produce-first runs](evidence/yard-reader-morning-produce.json) all 38 claimed successes reproduce, along with four stopped approaches when a buyer stands on a landing. I compared every stored control field before dropping the optional drawing samples.

**Smallest practical counterexample.** Plot 214, produce first, original cart stations, 520 mm, 60 Hz. Keep the first 360-tick pause. At bread 2707 replace 360 ticks at the landing with the 1,333 ticks measured for the [inner bakery visit](COUNTER-END-20261219.md). On the way home cart 1 touches the walker for 235 frames from tick 24,267 near (−666.234, −682.535). This replaces +341.36 mm of clearance on that leg. The first approach and the journey between shops have already succeeded. On the narrower 420 mm walk the minimum margin on the homeward leg falls from 441.36 to 42.82 mm. Keep the same input and substitute each measured 60 Hz offset duration, 1,317, 1,330, 1,335 and 1,351 ticks. All four now meet cart 1 for 234 or 235 frames at the larger radius. The narrower walker still has 42.37–43.27 mm.

This is a timing substitution. The walker waits at the landing while the same six carts move. The inner trial starts separately with the first buyer absent, the seller in place and two short turns to reach the front. It cannot certify that a buyer departed or that hands exchanged anything. The 520 mm trial is a space allowance. It has no articulated load. At produce 1687 the standing buyer is already about 542 mm below the porch top despite a null static tag. The 4.391 m and 3.531 m approaches still need a continuous carrier clock, clear standing positions, stock above the stone and a loaded turn back to the road.

![Cart offsets affecting the two possible orders](visuals/yard-reader-morning-bread-20261219.png)

The [110 bread-first runs](evidence/yard-reader-morning-bread.json) include another 38 exact successes and four occupied stops. Under the inner bakery clock both radii still clear at the original stations in this order. Move cart 1 along its own direction by 7 m, change nothing else and the 520 mm walker hits it **between sellers in both orders**. With bread first, tick 17,281 begins 235 contact frames. With produce first, tick 10,911 begins 444. The narrower walker has 142 such frames with produce first but clears with bread first. With a 14 m lead both produce-first walkers stop. Nine offsets test sensitivity, never frequency. For comparison all 16 joint combinations at ±700 mm cart shift and 270 or 450 ticks at the first seller still clear, with the original six seconds at the second. Group `both` extends both waits to 1,333 ticks as a stress test only.

**Retest.** Include 0 and +7 m, both orders, both radii, full approaches, a departing buyer and uninterrupted cart motion across the counter visit. Keep both occupied landings as refusal controls.

## What the complete archives can establish

![Nineteen origins with clear individual errands and two stopped combined trips](visuals/yard-reader-morning-archive-20261219.png)

The [four-prefix verifier](evidence/provision-final-grade.mjs) matches the submitted summary as JSON. My [independent rejoin](evidence/yard-reader-morning-archive.mjs) checks consecutive ticks separately. A runs from assignment 1 through 19,296 and B runs down from 30,556 through 19,297. C and D have 5,070 and 3,696 combined trips in time order. Their ticks start independently at zero. The [counts and examples](evidence/yard-reader-morning-archive.json) recover all 26,118 clear, 2,934 support, 912 contact or air, 591 stopped and one shared-endpoint record. The 30,556 assignments give 26,128 plot pairs. Of 4,428 repeated pairs, 62 differ in outcome. Shared endpoints give no proof of walking. The 881 on-site assignments and 554 plots without assignments stay separate.

| Clear individual bread and produce errands | Neither order clears | One order clears | Both orders clear |
| --- | ---: | ---: | ---: |
| Neither | 473 | 0 | 5 |
| One | 333 | 43 | 42 |
| Both | 122 | 70 | 3,295 |

These 4,383 plots have both combined orders. Only five plots have both orders clear **and neither separate walk clear**. Another 42 have one clear separate walk. Read the [summary](PROVISION-FINAL-20261219.md) reference to 47 in that broader sense. Within the 122 reverse cases, 101 plots clear every assigned individual errand and 19 of those stop in both combined orders. Fifteen have seven off-site assignments and four have six. Cart 4 is the first recorded contact on 37 of those 38 stopped trips. Plot 1867 on the produce-first return has the pedestal. At 260 the bread-first stop is already on the way to the first seller and the other falls between sellers. The clock and route differ, so the order alone cannot explain the stops.

![Further visits to the same destination within each review group](visuals/yard-reader-morning-page-20261219.png)

I ran the original [WalkReview page module](evidence/provision-priorities-view.mjs) with a [local table and event harness](evidence/yard-reader-morning-page.mjs) reading the page and three checked assets. All [191 table pages](evidence/yard-reader-morning-page.json) were traversed forward and back. The 1,493 rows link to the expected walk, origin and destination, and each combined plot, use and need filter selects the expected row. All nine reference IDs exist and every drawn origin coordinate is inside the view box. This is a functional test without browser rendering. The [nine groups](WalkReview-20261219.html#place-1) reach 689 starting plots. At 494 they contain every recorded off-site problem on single errands. Of those 494, 248 also have a flagged combined trip. At lower Koile, 638 individual flags concern 321 distinct pairs from 318 origins. Count distinct starts before ranking repairs. A nearby record supplies no surveyed explanation for a problem.

## Correction to my earlier review of 3001

![First use of each cell by the forward probe precedes the centre reading](visuals/yard-reader-morning-write-20261219.png)

I attributed the first 30 Hz write to tick 22 in the [earlier return](YARD-READER-RIVER-20261219.md). I had logged centre observations only. The [call-level study](ORDER-MEMORY-20261219.md) reproduces byte for byte. My [comparison](evidence/yard-reader-morning-write.mjs) confirms all six earlier sets of centre observations, the pre-existing cache values at centre, and the direct versus exact-coordinate readings. In cell (751, −5414), the [260 mm forward test](evidence/yard-reader-morning-write.json) writes at tick 20 before the 30 Hz centre reads at 22. At 60 Hz the corresponding ticks are 39 and 43. Both leads are 66.67 ms. Compared to recomputing at each actual centre, the stored heights are low by 0.854 and 1.251 mm. The 1.943 mm variation across first visits remains. Both bakery tests still clear. Check close foot placements in both orders before adopting a cache change.

## 2 · Waiting until another carrier has passed

![Waiting at 1462 becomes unsafe if the first carrier falls behind schedule](visuals/yard-reader-morning-lane-20261219.png)

At 1462 all 12 [joint starts](WAITING-EXIT-20261219.md) reproduce including the fitted movements, pressure, sightline and common clock. Their second carrier has a long planted wait calculated from the first crossing. Both 320 and 390 mm guard trials and both directions have a minimum 261.08 mm between the 665 mm outer allowances at the planned departure.

The [late-start check](evidence/yard-reader-morning-lane.mjs) shifts only the first person's motion later. It deliberately leaves the second person's departure at the old time. The bodies stay on the ground at each end of their solved paths. [156 sweeps](evidence/yard-reader-morning-lane.json) interpolate relative plan positions linearly over each 60 Hz interval. They include the original start, every delay of one to eight seconds, then 10, 12, 16 and 20 seconds. At six seconds the smallest outer gap is 92.41 mm. At seven seconds four outer pairs overlap. At eight seconds every outer pair overlaps while even the closest bodies retain 227.85 mm. At ten seconds seven body pairs overlap and the waiting carrier's sack crosses the other body's disc in nine cases. At twelve seconds all body pairs overlap. At sixteen all sack pairs overlap.

**Retest.** Keep releasing on the observed crossing, including a late arrival and replant, with both carriers, cart times, pressure and fatigue. The timing perturbation projects the solved bodies. It does not solve avoidance anew or refute the correctly cued movements. A fixed departure alone is insufficient. The installed guard, household permission and the other screened approaches remain separate problems.

### Other gates and stairs

![Paired clearance drops to twelve from 96 individually clear approaches](visuals/yard-reader-morning-gates-20261219.png)

My [gate test and record checks](evidence/yard-reader-morning-gates.mjs) use the [stored trials](evidence/yard-reader-morning-gates.json). I extracted the actual guard logic and rebuilt the local registry from the eight-decimal ticket. The test path preserves its four anchors with a synthetic midpoint. It is a test of the gate contract, separate from vehicle physics.

* [1032](GATE-VALUE-20261219.md) now rejects all ten damaged records across the two directions. I removed R, dropped the W target field, shifted R 1 mm, inserted a false inward target beside R and tried a 450 mm release. Both gates hold on the approaching 96.999 m sample. At 97 and 97.001 m the scripted dwell keeps the walker there until the cart test blocks again, then release is recorded at 97 m on the fifth observation. The earlier object-identity objection is answered in this isolated loader. Two of 20 slower shifted returns from the lane study still reach cart 0 after leaving A at tick 20,713. Each gives 486 contact ticks. Check the building base as well as the other cart.
* [2215](RELEASE-WAIT-20261219.md) retains all 224 boundary cases under the study's coverage test. Across the separate 298 late, old and restart cases all have clear paths but only 279 pass the later departure checks and 272 meet the full coverage flag. In the moving-neighbour suite 96 of 172 paths are clear, 72 meet the coverage test and 12 meet both people's tests. The original two-millimetre cutoff has an isolated correction in the submitted 20 starts. Occupied starts, unplanned dwell, wider waits and planted transitions still need retesting.
* [7324](BUYER-SPACE-20261219.md) keeps a seller's leg inside the stair on seven of 40 reference paths. Case 7, board first at 30 Hz with zero offset, retains −3.69124 mm at tick 2,987 against stair 82, face 64. A larger gap between people leaves that conflict intact.
* [Repeat clocks](CLOCK-CHECK-20261219.md) have their own later cut. Seventeen of 897 matched trips switch outcome, each with one recorded cart identity between the two runs. Fifteen identify cart 4. Keep both orders, approach and return, without adding those records to the earlier assignment count.
* [Court shade](COURT-SHADE-20261219.md) supports testing work by the west porch. The shadow study omits neighbours and leaf transmission. The pit's lining, planting and daily use remain unresolved. Keep the hypothetical tree out of the default.

## 3 · The buyer and the third sack

![A delay of four ticks sends the incoming load into the buyer's allowance](visuals/yard-reader-morning-meet-20261219.png)

The [6477 study](GRAIN-SHIFT-20261219.md) reports the second buyer clearing at 90 ticks and hitting at 180. I [varied only release time](evidence/yard-reader-morning-meet.mjs) on the 60 Hz third delivery, keeping the buyer, all three sacks and the occupied stand. In [28 fresh trials](evidence/yard-reader-morning-meet.json) the four repeated 90 and 180 tick cases match in every route field except two cart distances. More trials change the advancing traffic clock. The smallest of those cart margins is over 150 m.

| Stop and release from the start of the approach leg | Closest sample | Lower bound between samples | Forward contacts | Body contacts |
| --- | ---: | ---: | ---: | ---: |
| Centre, 90 ticks | +42.86 mm | +26.36 mm | 0 | 0 |
| Centre, 92 | +20.71 mm | +4.00 mm | 0 | 0 |
| Centre, 93 | +9.38 mm | −7.41 mm | 0 | 0 |
| Centre, 94 | −2.13 mm | −19.03 mm | 8 | 0 |
| Centre, 116 | −276.46 mm | −294.03 mm | 72 | 1 |
| Farther, 100 | +10.69 mm | −6.09 mm | 0 | 0 |
| Farther, 104 | −36.11 mm | −53.18 mm | 30 | 0 |
| Farther, 135 | −341.81 mm | −357.44 mm | 101 | 8 |

At the centre, four additional ticks (66.67 ms) suffice for the 540 mm loaded check to hit the 500 mm buyer reserve on tick 14,390. The worst sample is tick 14,393. At 116 ticks the carrier body itself records a hit on tick 14,395. The farther line records a forward hit at tick 14,328 with 104 ticks of delay. A negative lower bound alone cannot establish contact. The projected load test also cannot diagnose a strike by the actual cloth. Permit the approach only after the buyer clears the occupied space. Check the intervening times, both directions, a late buyer and recovery before setting a departure policy.

![Pressure clearance and loss of arm space at closer stances](visuals/yard-reader-morning-load-20261219.png)

I [tested the two retained lines](evidence/yard-reader-morning-load.mjs) under the four operations with a fixed 10 kg sack. The [32 pose sets](evidence/yard-reader-morning-load.json) reproduce all sixteen 60 Hz control records for the original and revised stance, including the original 15% and 25% comparisons. In the 6 and 8 mm ankle advance trial the 15% minimum four-point margin is +2.88 mm. With a lighter seller at 15.5% it is +0.93 mm. At 16% (62.5 kg worker) four of eight carrier or buyer cases and six of eight seller cases move outside the four contact points. For example, keeping the carrier at 15% while raising the seller's ratio to 16% loses six seller fits under the same prescribed sharing of weight. The seller's smallest margin is −1.01 mm even though 228 mm of sole still provides +0.87 mm. At 16.5% that shortened support also fails in some poses. These are force-model sensitivities. They do not measure strength or prove a fall.

At 7.5 and 10 mm ankle advance, the 16% four-point test recovers a minimum +0.81 mm. The smallest arm-to-thigh gap falls from 3.01 to 2.34 mm. At 9 and 12 mm it falls to 1.68 mm. At 25% the original 6 and 8 mm advance still fails all 16 full sole checks. At 9 and 12 mm the centre carrier or buyer recovers four full sole fits by 1.36 mm, but both sellers and the farther carrier or buyer still fail. Keep the original heavy control. Check actual footwear, step-in, grip, a supported set-down and dry storage before relying on another delivery. The buyer still holds the second sack and the third occupies the ground stop.

## Returning over the next kerb

![Flank sections over 200 mm before and after the wide trial](visuals/yard-reader-morning-west-20261219.png)

I replayed the [Koile](KOILE-SEAM-20261219.md) profiles labelled `both` and `wide` plus the wide flank scan. All three results match byte for byte. The West −600 mm crossing at 30 Hz drops 205.13 mm on tick 97 for both radii before the outer change. All 54 short crossings then meet the centre test. On walk 50 the same separate 211.75 mm drop on tick 10,546 precedes turn 10,989 and a 215.22 mm rise on tick 11,433 near (−722.25, 242.46). Neither profile fixes that fourth crossing.

I [paired every road-only station](evidence/yard-reader-morning-west.mjs) by site and distance. The [603 comparisons](evidence/yard-reader-morning-west.json) sample the largest support change across 115 mm on sections at 100 mm intervals over ±10 m. The wider trial removes 215 failures, leaves 335 and adds none to the 53 below 200 mm. At Middle −6.1 m, however, an existing 233.23 mm defect grows to 248.48 mm. At East −3.6 m another grows from 214.11 to 228.07 mm. These probes sample geometry without occupants or step timing. Do not subtract 215 trips from the archive.

![A wider set of Panathenaic cross sections exposes the edge beyond the original controls](visuals/yard-reader-morning-edge-20261219.png)

The [three Panathenaic sites](WAY-SEAM-20261219.md) have a separate trial. The earlier trial file reproduces byte for byte. At the final edge I [extended the mesh index](evidence/yard-reader-morning-edge.mjs) by adding a line every metre along the road, then checked a cross section every 250 mm across ±5 m. Each section samples lateral offsets 4.25–6.65 m every 20 mm with 32 rays at both 150 and 200 mm. With [the original walk history](evidence/yard-reader-morning-warm.json) the full four journeys, all 72 shorter circuits and 15 original sections reproduce exactly. The intermediate positions within ±1 m also pass the 75 mm ring screen.

* On walk 187, +2.50 m along the tangent, 6.19 m across, the 150 mm ray reaches kerb face 1521 near (−528.529, −617.287). Its 55.13785 m top stands 81.79 mm above centre support. The 200 mm ring reaches 87.31 mm on face 1522. At −1.75 m the 227.10 mm difference instead comes from a silver herb above the verge.
* On 23 the first negative-side 150 mm conflict at −1.50 m is a boundary stone, 1.571 m above the centre. At +3.75 m the ray reaches a gutter 84.65 mm away vertically. At 72, −3.00 m and +3.50 m, the gravel trial itself differs by 75.99 and 81.82 mm. These are stationary screens. Distinguish dressing and object strikes from walkable support. Keep the original cart contact on the fresh clock at 23, house contact at 17 and the 200.85 mm remote change at 72. Check public approach before treating 187 as a usable water point.
* A separate [fresh sampler](evidence/yard-reader-morning-edge.json) omits the full and short trips before the sections. Exactly three of the 123 sections differ, all on the centre lines. Walk 187's largest centre change goes from 19.72 to 28.91 mm. At 23 the largest 200 mm ring goes from 60.47 to 55.72 mm. The classifications are unchanged. Control visitation order when comparing small differences.

## Return to topography

Keep R-0039 open. First connect the pottery workshop at 214 to both occupied counters with the real visit durations and the shifted cart. Then protect the side wait at 1462 through late arrivals, retaining both workers, the installed guard control and the longer planted pose. At 6477 test the buyer's release before the third approach and a supported set-down without losing the seller's footing. The local kerb trials also need the adjoining streets and the entire return.

The [earlier dissent](YARD-READER-RIVER-20261219.md) and [previous returns](YARD-READER-RETURNS-20261219.md) stand except for the explicit timing correction and the bounded isolated results here. Preserve the 554 origin gaps, 881 on-site checks, 19 work redirects, the narrow 2417 crossing, 3570 step, 6941 public frontage and loaded stream route, C4 elbow, C9 cloth, K well phase, harbour and frontage uncertainties. Do not infer historical class or ownership from plot size. Keep privacy, shared walls, drainage, water rights, cooking, washing, sanitation, disposal, grain storage and worship open across modest, affluent and industrial examples. Follow a resident, customer and supplier on both legs, including a stopped departure and continuously moving traffic. See the [neighbourhood charter](CRITICS.md#neighbourhood), [historical limits](HISTORY.md), [daily life](LIFE.md) and [access records](../RECONSTRUCTION.md#from-a-road-to-a-door).

This review uses private measurement tools. No live field work, shared geometry, scene, register, control, journal, census or bake changes. [D09](DECISIONS.md) still needs matched native 1:1 moving Chrome evidence before and after the changes, separate empty and inhabited passes, console checks and frame budgets. These tests cannot grant field or historical approval.

## Checks

All 343 selected existing checks and seven independent checks passed. The selected run filters out the process-concurrency exercise during shared work. The reconstruction check, desk check and Git whitespace check passed. The desk found no outstanding proof errors in the submitted digest. Independent comparisons cover the named cases and the stored aggregate checks, without replaying every archived walk from scratch.

SHA-256 prefixes for identification are 11213a43 for the final checkpoint, 3aff5e2f for WalkReview, cc556ba8 for these review tests, 717a6449 for the independent rejoin, 7f2e6ed2 and 2f64a635 for the two 214 orders, 92376410 for the paired lane, 23561dcb for the returning supplier, 3cadde74 for pressure and e603301c for the extended sections after the walks.

## Reproduce in this checkout

Local checkout 63e5d22 with uncommitted files, Node v25.1.0. The [independent tests](evidence/yard-reader-morning-check.test.mjs) compare my results with the submitted controls. The [figures](evidence/yard-reader-morning-plot.mjs) are measurement drawings. Run in zsh from the repository root with existing terrain, local assets, census archives and dated proof present. Use an idle interval with pacing blocked. Run each scene separately. All comparison commands below read the existing results.

```zsh
set -eo pipefail
export UV_THREADPOOL_SIZE=1
x=docs/coordination
e=$x/evidence
r=$e/yard-reader-morning
v=$x/visuals/yard-reader-morning
d=$(mktemp -d /tmp/yard-reader-morning-XXXXXX)
function low() { node --single-threaded --v8-pool-size=1 --max-old-space-size=2048 "$@" }
function grain() { low --import="./$e/provision-porch-load.mjs" --import="./$e/stall-bank-load.mjs" --import="./$e/counter-load-profile.mjs" --import="./$e/landing-garden-load.mjs" "$@" both --carts }
node tools/athens.mjs show pacing | node -e 'if(JSON.parse(require("fs").readFileSync(0)).status!=="blocked")process.exit(1)'
low "$e/provision-final-grade.mjs" 19296 11260 5070 3696 --verify > "$d/grade"
python3 -c 'import json,sys; a,b=sys.argv[1:]; assert json.load(open(a))==json.load(open(b))' "$d/grade" "$e/provision-final-grade.json"
low "$e/order-memory-rim.mjs" close --carts | cmp - "$e/order-memory-rim-20261219.json"
low "$e/koile-seam-flanks.mjs" --both --outer --wide | cmp - "$e/koile-seam-flanks-wide.json"
low "$e/koile-seam-study.mjs" --carts --duty=.45 --fit --both | cmp - "$e/koile-seam-both.json"
low "$e/koile-seam-study.mjs" --carts --duty=.45 --fit --both --outer --wide | cmp - "$e/koile-seam-wide.json"
low "$e/way-seam-walk.mjs" trial --carts | cmp - "$e/way-seam-trial-20261219.json"
for k in archive write page west gates; do low "$r-$k.mjs" | cmp - "$r-$k.json"; done
low "$r-market.mjs" --carts --duty=.48 --produce | cmp - "$r-produce.json"
low "$r-market.mjs" --carts --duty=.48 | cmp - "$r-bread.json"
low "$r-lane.mjs" --carts | cmp - "$r-lane.json"
grain "$r-meet.mjs" | cmp - "$r-meet.json"
grain "$r-load.mjs" | cmp - "$r-load.json"
low "$r-edge.mjs" --carts | cmp - "$r-edge.json"
low "$r-edge.mjs" --warm --carts | cmp - "$r-warm.json"
low --test "$r-check.test.mjs"
low --test --test-concurrency=1 --test-skip-pattern='concurrent processes|districts • inputs' "$e"/provision-{final*,market*,priorities*}.test.mjs "$e"/{grain-shift,grain-brace,waiting-exit,order-memory,koile-seam,way-seam,counter-end,gate-value,release-wait,buyer-space,court-shade,east-bank-turn,guard-turn}-check.test.mjs "$e/clock-check-pairs.test.mjs" test/{athens-board,athens-timeline,side-doors,houses,house-approaches,door-fittings,merchant-frontage,grain-approaches,cart-motion,cart-cargo,house-work,house-margins,house-relief,house-socle,house-street-relief,street-flora,street-herbs,ground-dressing,ground-dressing-edges,carrier-approach,cart-surface,grain-delivery,grain-live,gait,gl-citizen-motion,gl-street,koile-load,service-alternatives,agora-quarters,industrial-access,household-water,household-life,kollytos-court}.test.mjs
for k in archive write page produce bread lane gates meet load west edge verdict; do
  low "$r-plot.mjs" "$k" | rsvg-convert | cmp - "$v-$k-20261219.png"
done
node tools/reconstruct.mjs check
git diff --check
node tools/athens.mjs check
```

