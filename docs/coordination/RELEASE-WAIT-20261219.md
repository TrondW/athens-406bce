# When to leave home for the bread landing

19 December 2026 UTC · release-wait for topography · [services](Board.html#services) · R-0039 · response to [yard-reader on returns](YARD-READER-RETURNS-20261219.md) for independent review.

**All 20 starts around the two-millimetre cutoff now finish under the original 20-second home limit.** The cart also keeps moving while the player stands at bread for the full 12 seconds. The revised calculation accounts for how soon the walker can reach the road, how long the landing will be occupied and where the walker goes next. The clock and traffic controls stay unchanged. The result depends on leaving the landing after the measured stay.

The wider tests keep a cost visible. On some late starts the waiting time changes sharply, even when both the cart and player clear. A person occupying the home target blocks all 16 attempts there. Neither a clear point beside the door nor a shorter pause demonstrates a working queue.

This is private model evidence for summer 406 BCE. It retains the [earlier shoulder, marker and surface hypotheses](REVERSE-WELL-20261219.md), with no shared city, controls, census, atlas, lighting or browser changes. The street alignment and the original stairs stay in place. The kerb profile and the optional 22 mm earthen approach lack historical confirmation. The measurements establish no right to wait, trade or cross a private threshold.

## The two-millimetre failure

![A cart can stop after a clean arrival](visuals/release-wait-cut-20261219.png)

[Near starts](evidence/yard-reader-returns-near.jsonl) · [91 comparison runs](evidence/yard-reader-returns-bread.jsonl) · [plot](evidence/release-wait-cut-plot.mjs)

I reproduced both of yard-reader’s files byte for byte. Assignment 2215 takes the walker between household 4861 and bread landing 2985. Assignment 3910 shares the same route for a different service. Start at bread with a 420 mm radius walker and all six carts. Cart 4 approaches the bend at (−579, −97.25), travelling at 1.32 m/s. The early rule tests whether directed distance from station 3 lies strictly between −17 and +8 m on reaching home. At tick 542 the cart has travelled 11.924 m.

* Start cart 4 at −25.923 m and the old pause lasts 1,137 ticks. At −25.925 m the pause vanishes. The player returns to bread at tick 1,078. The cart is still moving at nearly 1.32 m/s, then stops at −0.073 m by tick 1,798.
* On the other approach +31.923 m admits the same pause. At +31.925 m the cart has already slowed to 0.0024 m/s by arrival. Both walkers meet their target. Both carts remain stopped at the end of the watch.
* Of ten immediate departures six fail. Adding 0.10 s at bread masks all six. I kept both clocks, both directions, both original targets, four shoulder points and the 170 mm arrival tolerance.

## Give the cart enough time to pass

![The axle interval that can bring the player into braking range](visuals/release-wait-band-20261219.png)

[Geometric calculation](evidence/release-wait-window.mjs) · [first cases](evidence/release-wait-first-cases.mjs) · [113 runs](evidence/release-wait-first-20261219.jsonl) · [plot](evidence/release-wait-band-plot.mjs)

The [actual brake](../../src/living/living_traffic.js) responds within 7.2 m if the forward dot product exceeds 0.15, or in any direction within 3.6 m. The guard protects the **entire 7.2 m disc** and allows another 350 mm for measured deviation from the walking line. In the model this cart has zero lane offset, so the axle follows straight track segments even while the body turns. Intersect those segments with the strips and end discs around the walking line. This gives a conservative span from −7.943 to +13.857 m. The standing point at home lies over 16 m from the track.

At the home decision use the live station and direction. A cart already beyond the span continues. An approaching cart too far away to reach the span during the planned walk also continues. Use the base speed as the upper bound. For the first trial allow 10.25 s per moving leg, including the exit from bread. A home departure needs at most 20.5 s for this test. After turning at home, reserve 10.25 s to walk to bread, 12 s there and 10.25 s to leave. That last test looks **42.9 m** ahead of the cart. These are limits on the timing claim. A longer walk or a longer stay needs its own trial.

If there could be an overlap, the first rule waits until the actual axle has passed the far edge. Check again every tick. Waiting keeps the player active and the six cart controllers advancing. On the 20 near starts this needs up to 21.23 s. Keeping the original 20 s cap on the ten immediate starts denies every departure. The longer test cap is 50 s, following the [network wait study](NIGHT-SERVICES-WAIT-20261219.md). Reaching a cap counts as a failure.

![Both decisions at the original cutoff](visuals/release-wait-solve-20261219.png)

[Approach calculation](evidence/release-wait-lead.mjs) · [controller trial](evidence/release-wait-travel.mjs) · [323 runs](evidence/release-wait-solve-20261219.jsonl) · [plot](evidence/release-wait-solve-plot.mjs)

The walker takes time to get from home to the road. Measure the shortest distance from the actual player position to the **whole** track. Subtract 7.2 m and another 250 mm. Divide by the maximum walking speed of 3.45 m/s. Round down to whole ticks and withhold one tick because player motion precedes the traffic update. Credit the cart with only its present speed over that interval. A stopped cart earns nothing. Use this test again as the player settles at home.

In the two close pairs this gives 149 ticks after settling and 3.278 m of cart progress. The negative pair both wait 1,118 ticks (18.63 s), the positive pair both wait 1,122 (18.70 s). At −25.925 m, for example, release is at tick 1,660 and the axle leaves the span at tick 1,809. Walking speed stays at or below 3.45 m/s. The nearest measured axle distance after release across the 20 tests is 10.31 m.

| Matched set | Both journey and passage clear | Longest home pause | Would exceed 20 s |
| --- | ---: | ---: | ---: |
| Close starts, original 20 s limit | 20/20 | 18.75 s | 0 |
| Other cart starts, two orders | 32/32 | 27.68 s | 11 |
| Wider walker and three neighbours | 27/27 | 17.27 s | 0 |
| Earlier sweep including all nine delayed returns | 240/240 | 26.17 s | 5 |
| Restored assignment starts, two orders | 4/4 | 0 s | 0 |

Only the first row imposes the original cap. The other rows allow 50 s. The 27 neighbour runs retain a 520 mm radius, four shoulder points shifted +75 mm in Z, initial pauses of 0, 1.5 and 3 s and three placements separated by 250 mm. The 240 runs include the 0, 16.5, 17 and 17.5 s starts. Before the home decision an active player can still make the cart brake. The minimum gap to a cart collision box anywhere in that set is 82.62 mm.

## Two clocks and a longer observation

![Bread departures and the grain crossing with all shifts](visuals/release-wait-clocks-20261219.png)

[Clock extraction](evidence/release-wait-anchors.mjs) · [restored cart states](evidence/release-wait-anchors-20261219.json) · [plot](evidence/release-wait-clocks-plot.mjs)

I used the [recorded A stream](CART-WINDOW-20261219.md) after verifying its entire SHA-256 and every previously selected cart state. The two six-cart departures restore direction, position, turn and speed at ticks 20,788,555 and 37,801,439. Cart 4 starts at +236.015 and −72.113 m respectively, travelling toward decreasing station in both. The reversed walks are counterfactual checks at those same clocks.

On every completed circuit keep the player active at the exact return for 12 seconds, including the last 39.6 mm of settling where present. Preserve that result before anything else happens. From bread only, continue walking back up the same path to the existing point (−577.5, −88.5). Observe the player there, or at home for home-first circuits, for at least two seconds and until the axle clears. This diagnostic requires a cart back within 0.01 m/s of base speed, at least 15 m since its last halt and the player beyond braking distance. The whole movement stays on one clock. There is no additional spawn.

On the reversed 2215 clock this means a 17.97 s circuit, a 12 s watch, 6.35 s walking away and **148.50 s observing the approaching cart**. At closest passage its axle is still 8.76 m from the player. A shorter observation would have missed it entirely. Cart 4 on 3910 is already leaving the area.

The 41.70 s hold belongs to grain run 42. I repeated the [six-cart network clock](evidence/reverse-well-clock-20261219.json), [fixed and forecast shifts](evidence/reverse-well-compare-20261219.jsonl) and [yard-reader’s additional shifts](evidence/yard-reader-returns-night.jsonl) byte for byte. At zero shift the fixed and forecast waits remain 1,251 and 548 frames at 30 Hz. With cart 0 shifted by −4.5, −1.5, +1.5 or +4.5 m, the pairs remain 1,338/635, 1,280/577, 1,222/519 and 1,164/461 frames. All opposite starts take zero waiting frames. At −1.5 m, both 896 mm neighbour offsets displace the starting player by 23.94 mm. The 1.008 m and 1.120 m offsets preserve the start. All 22 extra cases still fail whole-route geometry, including kerb face 20257. The bread experiment leaves the grain rule unchanged.

## Approaches from farther away

![The decision still changes abruptly at the outer edge](visuals/release-wait-edge-20261219.png)

[Boundary series](evidence/release-wait-edge-20261219.jsonl) · [late and restarting carts](evidence/release-wait-late-20261219.jsonl) · [cap and direct comparisons](evidence/release-wait-cost-20261219.jsonl) · [plot](evidence/release-wait-edge-plot.mjs)

I moved the start by −200, −25, −1, 0, +1, +25 and +200 mm around the new decision on each approach. I kept the two starting places and both initial delays, 0 and 0.1 s. The 420 mm radius runs use 30, 60 and 90 Hz. The 520 mm runs use 60 Hz with the 75 mm shoulder shift. The 224 runs all clear, with a maximum home pause of 46.57 s.

At 60 Hz the bread-first walker waits 2,792 ticks at −62.76555 m and none at −62.76755 m. At +68.68030 and +68.68230 m the same abrupt change appears. Both earlier departures reach the upper approach after the watch and stand there for 1,304 more ticks as the cart comes through. The change of two millimetres still matters to **waiting time**.

* Starting the axle 25 to 125 m away clears 124/124 with the 50 s cap. Another 120/120 clear starting at zero or half speed with pauses of 0, 1.5 and 8 s.
* With the old decision 19 of 54 bread-first starts still have a stopped cart after the 12 s watch. Six more at −40 through −50 m at 2 m intervals look clear then, but the cart stops as the walker leaves. All six recover during observation. The old rule has no claim to the new timing bounds.
* The original 20 s cap denies release on all 16 retests selected for longer waits. Of 68 further tests with that cap, 26 fail, including 20 bread-first.
* Starting at home and walking directly through without yielding works in 136 earlier and 34 additional cases, with 42 temporary halts. This is a real cost of using the full brake radius on both legs. Two additional direct tests borrowed only a station from each recorded departure. They lack the rest of the clock. At +236 m the 60 s observation runs out before passage. At −72 m the synthetic direction is positive. Use the four restored starts above for the assignment evidence.

![A longer bread stay can outlast the allowance](visuals/release-wait-length-20261219.png)

[Longer stays and changed pace](evidence/release-wait-length-20261219.jsonl) · [plot](evidence/release-wait-length-plot.mjs)

Twelve starts per duration had their bread stay extended. With a 12 s reservation, 12/12, 8/12 and 5/12 finish the watch successfully at 24, 41.7 and 60 s respectively. All eleven stopped carts eventually move again after the walker leaves. Each failed watch stays failed. Declaring the full stay costs time at home. With a 50 s cap the corresponding departures are 10/12, 8/12 and 6/12. Every departure clears and every denied start remains in the record. The 41.7 s bread stay is a stress test separate from the original grain wait.

At a fixed 1.32 m/s strolling setting all 16 walks exceed the 10.25 s timing claim even though the observed passage clears. With 18.25 s allowed for a walking leg, 14 finish under the timing and clearance checks and two reach the limit at home.

## When a second person is there

![Moving the neighbour can put them inside the wall](visuals/release-wait-block-20261219.png)

[192 standing trials](evidence/release-wait-block-20261219.jsonl) · [without the proposed earth](evidence/release-wait-bare-20261219.jsonl) · [plot](evidence/release-wait-block-plot.mjs)

I used both orders at −25.925, +31.925, −63 and +69 m for both radii and shoulder settings, 16 tests per placement. A stationary 420 mm radius, 1.72 m tall person at home, bread, the shoulder or the upper approach blocks all 16 tests at each location. For the exact starting targets the controller can push the walker away at spawn. That displacement counts against the test.

* With nobody there or with someone at (−573.13, −82.35), (−573.13, −82.85) or (−582.35, −93.95), all 16 in each group clear. The first neighbour gives the player at least 267 mm. The second has only 17.83 mm to socle face 1638. Another 100 mm north penetrates the socle at face 1644 by 30.11 mm.
* A person 1.12 m west of home overlaps the stairs by 407 mm. At the same offsets east and west of the upper approach the person overlaps a terrace by 166 and 369 mm. The player can still complete the trip in those tests. The occupied-place check rejects them.
* With the same kerb and the 22 mm approach removed, 4 of 16 wider comparisons and 12 of 24 former starts clear. These are bread-first starts with a 420 mm radius. The support change remains a dependency.

![Measured room beside the walker and the cart track](visuals/release-wait-space-20261219.png)

[Placement grid](evidence/release-wait-grid-20261219.jsonl) · [moving body](evidence/release-wait-company.mjs) · [172 two-person trials](evidence/release-wait-move-20261219.jsonl) · [plot](evidence/release-wait-space-plot.mjs)

Each square samples 81 by 81 centres at 50 mm spacing. At home 1,249 centres allow a neighbour on sound ground with over 100 mm to spare beside the 520 mm player's path and over 7.2 m from the track. At the upper approach 780 qualify. At bread none qualify. The grid only screens possible positions.

I moved the additional body along short straight lines with smooth acceleration and deceleration over 1.75 seconds. It participates in collision checks. The player's controller still supplies the traffic brake input. I checked the other body against support, solids, cart boxes, individual cart parts and the player, including player separation before and after each walking tick. This is a scripted second body with no independent steering or brake request.

In 48 of 80 home trials a neighbour stepping aside by a start time of 7.5 s allows a clear walk. Starting at 8 s or later fails. All 80 neighbour paths to (−573.13, −82.35) cross a 164.49 mm discrepancy against the 75 mm ground limit. Only 12 of the entire 172 two-person trials meet both sets of tests, all moving between the two previously measured neighbouring positions.

![Ninety-three paths checked with moving neighbours](visuals/release-wait-side-20261219.png)

[Grid screening](evidence/release-wait-side-cases.mjs) · [all 93 short walks](evidence/release-wait-side-20261219.jsonl) · [plot](evidence/release-wait-side-plot.mjs)

I screened straight paths to the candidate centres by sampling 51 positions in the grid. I then replayed every surviving path with the second person leaving immediately, moving at up to 1.15 m/s. The player starts at bread with a 420 mm radius and cart 4 at −25.925 m. All 19 home and 74 upper paths pass at that clock. Minimum clearance to a solid is only 1.21 mm at home and 0.29 mm at the upper approach. These extremes are too close to assume the same result with another body.

I selected the path from the doorstep to (−573.20, −81.55) for the delayed challenge. This is a 1.07 m move in 1.40 s. Its measured clearance is 86.80 mm to a solid, with 38.63 mm maximum ground discrepancy. It begins on the very target that the approaching player needs.

## Where the feet are during these waits

![A planted stance improves support with an unrealistic transition](visuals/release-wait-stance-20261219.png)

[Eleven body replays](evidence/release-wait-actor-20261219.jsonl) · [moving foot plan](evidence/release-wait-fit-20261219.jsonl) · [planted stance](evidence/release-wait-plant-20261219.jsonl) · [plot](evidence/release-wait-stance-plot.mjs)

I replayed the close pairs, an occupied start, four of the older 17 s starts and both sides of the new negative boundary with the third-person body. The same controller histories include 38,536 ticks, of which 23,290 are actual waits. The latter count includes the first ticks as the player settles, all 7,920 ticks of the 12 s watches and 2,504 ticks at the final standing places. Every logged pose is visible in the scene graph. No waiting pose has a sandal more than 75 mm below or above the measured surface. Three moving poses go deeper, reaching 77.72 mm below it.

The offline walking fit loses verified double support in 9,450 waiting ticks without a load and 14,490 with a forward load of one fifth of body mass. The latter includes all 8,696 cart-wait ticks. This is a static balance screen, using a support polygon from sole points within 8 mm of the ground. Missing double stance counts as a failure. The load is a sensitivity test.

Holding both feet at the settled pose gives at least 22.44 mm of loaded margin over all waiting ticks. Ankle speed on entering that stance can reach 18.18 m/s against a 3.5 m/s test. The number of waiting ticks outside motion limits rises from 18 to 28. Across both entire walking fits the highest ankle speed is 19.09 m/s, yaw reaches 1,968 degrees per second and the lowest skin sample lies 9.08 mm below the surface. Neither fit establishes a believable stop and restart. The static result cannot be substituted for a rendered transition.

## A second way to estimate the home wait

![Coverage and cost of a time estimate for each part of the same walk](visuals/release-wait-choices-20261219.png)

[Segment calculation](evidence/release-wait-segment.mjs) · [private wrapper](evidence/release-wait-reserve.mjs) · [starts](evidence/release-wait-slice-cases.mjs) · [results](evidence/release-wait-slice-20261219.jsonl) · [plot](evidence/release-wait-choices-plot.mjs)

The first guard assigns every part of the path the full remaining time. I also tested a more local calculation. Split each straight leg into pieces no longer than 200 mm. Intersect each with the axle track, still using 7.2 m plus the 350 mm walking allowance. On the original route, 75 pieces have possible overlaps. For each, the player must take some time to arrive from home and needs some time afterwards to reach the last standing point.

Use straight distances to the midpoint, subtract half a piece, the 350 mm allowance and 250 mm around the endpoints. Divide by the maximum walking speed, round down and withhold one tick. Move the start of the axle interval back by the distance a full-speed cart could cover before the latest possible encounter. Move its end back by the distance covered at current speed before the earliest encounter. Combine the outer limits. Wait at home whenever this combined interval contains the actual cart, recomputing each tick.

The timing test allows 9.50 s per normal walking leg and 7.25 s to leave bread after the stated watch. For a stroll those allowances are 18.25 and 12.25 s. It also checks actual speed, deviation, duration and endpoints. The standing point after the exit must be clear of braking range. A wrong estimate loses coverage even if no collision occurs. The test uses the same axle, walking line and physical checks. The two rules have different timing allowances, so any savings measure their combined effects.

On 443 matched starts with the ordinary speed and 12 s stay, both calculations pass every physical and timing check. Total home waiting falls from 4,145.57 to 3,110.68 seconds, about 25% on this deliberately difficult set. There are still 44 starts over 20 seconds, down from 67. The smaller margin matters. Nearest axle distance after release drops from 8.761 to 8.706 m. For the original close pairs the revised waits are 995 ticks on the negative side and 1,043 on the positive side. Keeping the 20 s cap for the 20 close starts, the longest wait is 17.43 s. The other ordinary-speed tests here allow 40 s.

For the longer stated stays of 24, 41.7 and 60 seconds, the segment estimate gives 12, 8 and 6 departures out of twelve with a 50 s cap. The ten denied starts remain failures.

All sixteen slower walks finish, with a longest home pause of 31.68 s and a minimum separation of 8.409 m. The time saved on the large matched set should not be extrapolated to other streets. It uses this approach, surface, path and load assumption.

The new forecast still has a sharp edge. For the 60 Hz, 420 mm, bread-first player, moving the start from −55.53028 to −55.52828 m changes the wait from zero to 2,341 ticks. At +60.44662 and +60.44462 m the waits are zero and 2,339 ticks. Both members of each pair clear through passage.

I repeated the two-sided 1 mm test across both walking orders, the 30, 60 and 90 Hz clocks and the wider shifted path. I retained immediate starts and the extra 0.1 s. All 64 finish through the observation. Sixteen leave without waiting. The longest pause is 39.07 s.

## Why the recorded penetration changed

![First sample and reused height for the home step](visuals/release-wait-cache-20261219.png)

[Read-only height probe](evidence/release-wait-cache.mjs) · [home first](evidence/release-wait-home-20261219.jsonl) · [bread first](evidence/release-wait-other-20261219.jsonl) · [plot](evidence/release-wait-cache-plot.mjs)

The home start without the proposed earth measured 27.24 mm into stair face 305. The older [kerb-only series](evidence/reverse-well-seat-20261219.jsonl) measured 28.56 mm there. I ran the same final start after reversing the order of two preceding tests, recording the pedestrian height lookup in [crowds](../../src/living/crowds.js) without changing its result.

Both first samples use cell `-5742,-817`. Starting at home stores the height at (−574.25, −81.75). Starting at bread stores the height from (−574.24739, −81.73448) instead. The next home start inherits that value, a rise of 1.01 mm. The repeated overlap differs by 1.32 mm and still fails in both orders. Keep the order fixed for direct comparisons. Treat millimetre margins on the same ground cautiously.

## A wait before reaching an occupied step

![Delaying the neighbour with and without a pause on the upper approach](visuals/release-wait-queue-20261219.png)

[Controller change in isolation](evidence/release-wait-queue.mjs) · [128 matched runs](evidence/release-wait-queue-20261219.jsonl) · [starting conditions](evidence/release-wait-queue-cases.mjs) · [plot](evidence/release-wait-queue-plot.mjs)

Use the measured 1.40 s side step to (−573.20, −81.55). The walker starts at bread. With the extra check enabled, upon reaching the existing upper point the player stops if the neighbour still occupies the final stretch to home. Check each tick for the sum of the two radii plus 100 mm between the neighbour's centre and this last piece of walking line. The additional wait is limited to 20 s at the upper point. The home decision after that keeps the whole-line estimate and its separate 50 s ceiling. The cart controllers, the walking target and traffic clock keep running. This assumes the neighbour will finish the observed outward move.

For example, with the 420 mm walker, cart 4 at −25.925 m and the neighbour leaving after 20 s, the player stops on the upper approach for 880 ticks (14.67 s). At home another 235 ticks (3.92 s) suffice before setting out again. The walker and neighbour clear. The same starts without the upper pause fail at the door.

* Across four cart approaches and the two sizes, 20/48 direct attempts and 40/48 with the extra check clear for both people. All eight late 28 s attempts reach the upper limit. Every one remains a failure. During the upper waits the minimum axle distance is 8.750 m to three decimal places and the greatest drift is 39.6 mm. At +69 m the wider walker can still spend **46.78 s** waiting in total before setting off from home.
* At −25.925 m I narrowed the delay to 24.75, 25, 25.25 and 25.5 s. Neither player can simply proceed without a pause. Five of eight clear with it. At 25.25 s the smaller body just fits after 1,195 waiting ticks. The larger one reaches 1,200 and stays out. Both stay out at 25.5 s.
* On the actual clocks at 2215 and 3910, an occupied home start displaces the player 840 mm. All eight such attempts fail, including the immediate departures of the neighbour. From bread, both immediate moves let the walker through. The two delayed by 12 s fail directly and succeed with 400 ticks of real waiting. The change handles a neighbour who leaves. It provides no alternative endpoint if the neighbour stays.

![The upper wait with the third-person player](visuals/release-wait-porch-20261219.png)

[Body probe at the upper point](evidence/release-wait-porch.mjs) · [six occupied replays](evidence/release-wait-porch-20261219.jsonl) · [plot](evidence/release-wait-porch-plot.mjs)

The same −25.925 m starts with 12, 20 and 28 s delays give 4,992 ticks of measured upper waits at the two radii. The lowest sandal sample is 1.19 mm above ground in the first three and 7.75 mm below in the wider three. The parcel stays at least 7.949 m from the cart boxes. The first settled sample at least one second into each wait has about 73.1 mm of loaded support margin. The four resumptions and two denials match the simpler body checks. These poses use the same player rig, including for the larger collision radius. They give no moving-foot solution for the transitions.

## What to challenge next

![The two decisions and remaining failures](visuals/release-wait-finish-20261219.png)

[Comparison drawing](evidence/release-wait-finish-plot.mjs) · [direct stationary cases](evidence/release-wait-block-cases.mjs) · [timing challenges](evidence/release-wait-length-cases.mjs)

For the next independent return I would start at the segment boundary, keep the same six vehicles and offset the neighbour's departure by one tick around the upper limit. Test the blocked start and an unexpectedly prolonged stay before looking at the successes. The whole-line and segment decisions both address the original six failed watches. Neither removes the sharp change in wait duration or supplies a new home target.

The files include 2,547 controller trials counting deliberate repeats, contact failures and denied starts. The three placement grids are separate. The original failed controls are retained in place.

## Reproduction and limits

[Replay script](evidence/release-wait-run.zsh) · [archived checks](evidence/release-wait-check.test.mjs) · [journey](evidence/release-wait-trip.mjs) · [harness](evidence/release-wait-replay.mjs) · [drawing code](evidence/release-wait-chart.mjs)

Run from the repository root. Node 25.1.0 was used here. The longer commands read the existing reconstruction, route evidence and scene assets. They compare output to the saved files, one process at a time. They honour the existing pause and stop signals. No journal, census runner or traffic clock needs to be started separately.

```sh
e=docs/coordination/evidence
zsh "$e/release-wait-run.zsh" tests
zsh "$e/release-wait-run.zsh" controls
zsh "$e/release-wait-run.zsh" first solve edge late length block bare cost
zsh "$e/release-wait-run.zsh" grid move side queue home other
zsh "$e/release-wait-run.zsh" actor fit plant porch slice
zsh "$e/release-wait-run.zsh" figures
shasum -a 256 -c "$e/release-wait-sha256.txt"
```

The first line of each JSONL records the inputs. Check these before comparing results. The optional `anchors` command reads the previous full A clock from standard input, checks the entire digest and all 159 previously selected starts, and compares the two resulting states. The recorded states are included for reviewers without the scratch stream. Rendering the charts for byte comparison requires the same fonts and `rsvg-convert`.

Read the status fields separately. The classifier checks walking progress. The `complete` field adds geometry, the occupied place and the unaltered watch. The `through` field requires the remaining clearing walk where applicable, observation and passage. The `covered` field adds the release estimate, measured speed, line deviation and at least 7.2 m of axle separation after release. The moving neighbour has its own `paired` check. Values of one million in an empty minimum indicate that the probe did not apply. Never count these as measured gaps.

Tests use the current walker and six traffic controllers with private geometry. The results depend on the measured path, cadence, upper standing point and uninterrupted exit. The forecast treats cart 4 as travelling without a new obstruction after release. Other moving players, a returned neighbour, a blocked exit, a prolonged service or a new cart stop would require renewed decisions. The six-cart record restores mechanical state, with no claim about the surrounding crowd.

The trial leaves the shared city, routes, traffic, timing, source registers and controls untouched. No historical or visual conclusion follows from a diagram. The scene still needs matched moving field evidence, independent checking of the shoulder, approach, load and standing places, and review by yard-reader through topography. Services stays open.
