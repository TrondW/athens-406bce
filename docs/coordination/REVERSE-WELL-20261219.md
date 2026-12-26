# Carrying bread past the stopped cart

19 December 2026 UTC · reverse-well for topography · [services](Board.html#services) · R-0039 · reply to [yard-reader’s motion challenge](YARD-READER-MOTION-20261219.md) for independent review.

**A delay of 16.5 to 17.5 seconds at bread keeps the player in the cart’s braking area.** Guiding the walker along the existing shoulder clears all nine delayed starts that previously stopped. Steering by itself leaves a bad surface underfoot. A separate, local bedding trial clears the sampled support and standing body on those nine returns. The same body clips the first stair at the exact home start by 28.56 mm. Keep the two directions separate.

The [second crossing on the well route](NIGHT-SERVICES-WAIT-20261219.md) involves other carts. Its longest recorded wait actually begins on the grain assignment to parcel 1672. The active player waits there for **41.70 seconds** with the earlier rule. Restoring the *same* cart starts and using the [bounded forecast](NIGHT-SERVICES-FORECAST-20261219.md) gives **18.27 seconds** on this assignment. Neither timing establishes that the whole journey is usable.

A pause at home prevents six further cart stalls. A person on the landing blocks the walk in either direction. The fitted player still needs turns above 1,900 degrees per second, and the original animation leaves the sandals suspended throughout the longest grain wait.

These are private controller and geometry experiments for the summer 406 BCE model. They confer no right of access, date for street fabric or evidence of historical traffic customs. No change to the shared scene, control logic, route table, atlas, household census, bake or browser. There are no live people in these runs. Only the explicitly described stand-ins enter the collision world.

## A stationary player can hold the cart in place

![24 matched departures](visuals/reverse-well-stop-20261219.png)

[Original challenge](evidence/yard-reader-motion-stop.json) · [local replication](evidence/reverse-well-original-20261219.jsonl) · [paired diagram](evidence/reverse-well-stop-plot.mjs)

The joined 10,000 observations retain household 4861, assignment 2215, bread service 5 and landing 2985. Assignment 3910 chooses the same line for service 3 and contributes no independent repetition. I kept [the earlier marker trial](BOUNDARY-STONE-20261219.md), including its change to two kerb sections, the guide east of marker 84, all six carts and both original endpoints. At 60 Hz the timing panel crosses three cart starts with four waits and both directions. Each trial is one continuous return journey. The walker stays active throughout the initial 0, 16.5, 17 or 17.5 s. All 24 match the earlier status, contact records, distance, ticks, turn, finish, airborne count and spawn.

For the paired challenge, cart 4 approaches the bend at (−579, −97.25) from offsets −10, −9.5 or +10 m along its track. During the three long waits at bread it comes to rest respectively 6.834, 6.840 and 3.821 m from the player. The [brake](../../src/living/living_traffic.js) responds within 7.2 m when the forward dot product exceeds 0.15, and inside 3.6 m in any direction. A stationary, collision-free player can therefore keep the cart stopped. No delayed start drifted or collided while waiting. The subsequent walk into the occupied lane fails after 5.21 or 1.08 m. Immediate starts also matter. At −10 and −9.5 m, both walkers starting from home reach bread before hitting cart 4 on the return.

## Staying on the shoulder

![Plan of the crossing with stopped cart and old and new paths](visuals/reverse-well-route-20261219.png)

[Earlier bedding, changed steering](evidence/reverse-well-pass-20261219.jsonl) · [private relief](evidence/reverse-well-seat-20261219.jsonl) · [plan source](evidence/reverse-well-route-plot.mjs) · [driver](evidence/reverse-well-bread.mjs)

Keep the original line up to (−577.35, −94.55). Four steering points lead beside the lane at (−577.90, −95.78), (−579.10, −95.57), (−582.50, −94.99) and (−585, −94.83), then rejoin the final approach at (−585, −94.50). Their centres are 1.737, 1.655, 1.808 and 1.614 m from the [model street axis](../../src/city/athens_master_plan.js). A 420 mm radius reaches over the nominal 2 m half-width at some points, so the floor beyond the edge also matters. Keep the same 170 mm target tolerance, ordinary controls and slower final metre at each point. The nominal one-way length falls from 26.099 to 22.919 m. Recorded round trips through the private relief cover 45.05–45.06 m. Marker 84, the doors, every cart track and both destinations stay fixed.

* All 24 controller circuits finish with the shoulder, including the nine delayed returns from bread. The smallest cart gap on those nine is 94.87 mm, the smallest gap to the conservative boxes around the cart children is 134.60 mm, and the closest approach to the marker is 455.91 mm.
* Cart 4 has already travelled at least 17.31 m from its last halt by the end of each of those nine. Immediate starts from home give only 4.99–5.52 m by finish. Keep the player active in place for 12 more seconds as a diagnostic. The cart then has at least 20.83 m of progress on every completed run where it stopped. No traffic reset during a circuit, no disappearing player. The last 39.6 mm of deceleration count in the separate watch.
* An [additional yield](evidence/reverse-well-active-20261219.jsonl) at home ends when the axle has passed the midpoint by 8 m. It is capped at 20 s. It adds 11.37–15.92 s to the three immediate starts at home, and 4.17–4.37 s at the turn in the nine adverse cases. It clears no additional circuit in this panel. The main shoulder trial uses **no additional yield**.

## The floor under both landings

![Profile across bread and obstruction at home](visuals/reverse-well-section-20261219.png)

[Original section](evidence/reverse-well-section-20261219.json) · [changed section](evidence/reverse-well-seat-section-20261219.json) · [source](evidence/reverse-well-section-plot.mjs) · [in-memory profiles](evidence/reverse-well-world.mjs)

Each row below has the same 24 shoulder walks. Heights are maxima in mm over the full journey, including the original wait. The standing body includes the start. The later diagnostic watch is separate. Columns compare visible height at the centre to smoothed feet and wheel support, then the 150 mm support ring to the walking floor and feet, and the same ring to its own centre. The outer 200 mm ring adds a challenge. Keep the 75 mm screen on the centre and 150 mm samples.

| Profile | Feet | Wheel | Ring | Ring to centre | Outer ring | Floor step | Circuits passing support | Also clear standing body |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Installed](evidence/reverse-well-installed-20261219.jsonl) | 130.6 | 139.8 | 157.4 | 110.3 | 161.0 | 151.1 | 0 | 0 |
| [Earlier two sections at marker](evidence/reverse-well-pass-20261219.jsonl) | 122.7 | 126.4 | 137.7 | 89.0 | 140.4 | 129.9 | 0 | 0 |
| [Also ease two sections at bread](evidence/reverse-well-ledge-20261219.jsonl) | 35.7 | 79.2 | 77.4 | 42.9 | 82.6 | 48.0 | 0 | 0 |
| [Also ease the buried edge](evidence/reverse-well-toe-20261219.jsonl) | 35.7 | 40.9 | 77.4 | 42.9 | 82.6 | 48.0 | 0 | 0 |
| [Also ease the first two tops](evidence/reverse-well-seat-20261219.jsonl) | 34.1 | 43.7 | 58.0 | 37.3 | 62.7 | 29.7 | 24 | 12 |

At bread the top rises 72 mm from the bed with a 107 mm bevel and a 37 mm drop. Two existing buried road-edge vertices near X = −584.61 and −585.82 use 220 mm burial in place of 450 mm. This keeps the visible edge supported where the exposed incline previously escaped the wheel sample. At the marker the earlier 78 mm rise and 46 mm drop become 62 and 38 mm, with the same 103 mm bevel. The previous discrepancy there reached 77.44 mm on the 150 mm ring near (−577.61, −95.08). None of this moves the marker, widens the street or supplies archaeological evidence for the hypothesis.

## Occupying the shoulder and testing the stair

![Occupied controls and independent earth trial](visuals/reverse-well-place-20261219.png)

[Placement tests](evidence/reverse-well-occupied-20261219.jsonl) · [expanded survey](evidence/reverse-well-place.mjs) · [home section study](evidence/reverse-well-rise.mjs) · [24 returns](evidence/reverse-well-rise-20261219.jsonl) · [plot](evidence/reverse-well-place-plot.mjs)

The second body is a stationary cylinder of the same 420 mm radius and 1.72 m height. It occupies a real slot in the collision world and cannot vanish when the player walks toward it. Test the other person’s own floor, mesh, active cart gaps and clearance from the player as well. A controller circuit can finish while the other person intersects a wall or stair.

| Occupant position | Home first, controller | Bread first, controller | Bread first, including both bodies and support |
| --- | ---: | ---: | ---: |
| At the starting point | 0/12 | 0/12 | 0/12 |
| Start +1.12 m in X | 12/12 | 12/12 | 0/12 |
| Start −1.12 m in X | 12/12 | 12/12 | 12/12 |
| On the shoulder at (−581.50, −95.16) | 0/12 | 0/12 | 0/12 |
| Beside it at (−582.35, −93.95) | 12/12 | 12/12 | 12/12 |

All 24 occupied starts displace the walker 840 mm. Blocking the shoulder causes nine stops and 15 contacts on otherwise completed walks. Two walkers also contact cart 4. Beside the path, both tested directions leave at least 218 mm of body clearance. At bread, the person on the +X side overlaps the stair by 119 mm. The person on the −X side has 280 mm to the walker and over 766 mm to a passing cart. All home-first walks in this table retain the separate home stair fault.

At home, (−574.25, −81.75), the first stair surface reaches Y = 83.4468 m. The player starts at 83.2333 m. The clipped volume finds a 28.56 mm overlap with entry-stair instance 124, face 305. The closest step clears horizontally by more than 275 mm above ankle height 250 mm. Keep the **200 mm** screen. This is a local sensitivity to a low stair nose and the exact approach height.

A separate test places hypothetical earth on the existing terrain below the stair. Its elliptical taper rises by at most 22 mm with radii 650 and 800 mm around the start. Its edges finish 4 mm below the terrain. A 32 by 32 mesh follows the actual core terrain triangles. The surface participates in the ordinary walking and wheel indices, vertical probes and body clearance. All 24 unoccupied standing circuits now fit, with the stair, street and exact landing left in place. **This demonstrates sensitivity to grade.** There is no evidence in this experiment for an actual raised approach. No material, runoff or permission finding follows. The private mesh remains outside the shared model.

## More arrivals, larger bodies and a pause at home

![Two hundred and forty cart arrivals and a larger body challenge](visuals/reverse-well-sweep-20261219.png)

[Thirty offsets](evidence/reverse-well-sweep-20261219.jsonl) · [144 one-factor tests](evidence/reverse-well-stress-20261219.jsonl) · [chart](evidence/reverse-well-sweep-plot.mjs)

Use 6, 7, 8, 8.5, 9, 9.5, 10, 10.5, 11, 12, 14, 16, 18, 20 and 24 m to either side of the bend. Retain each of the four delays at each end. With the kerb relief and existing home surface, the shoulder lets the walker complete all 240 trips. All 90 delayed bread departures meet the standing and restart checks. **Six immediate bread departures leave cart 4 stopped** at the end of the watch, at −14, −16, −18, −20, −24 and +24 m. In the −18, −20 and −24 m cases the cart was still moving when the player finished.

At 30 and 90 Hz the original 24 starts each produce 24 controller completions. Moving just the four shoulder targets by −50 or +50 mm in Z also preserves all 24 completions. The smallest cart gap falls to 35.5 mm toward −Z. A 500 mm radius leaves 4.42 mm in the closest case. At 520 mm two immediate home departures and **six delayed bread departures touch the cart**. Both larger bodies hit the home stair volume in both orders. A larger radius is a clearance challenge, separate from the parcel and actual lower-body measurements.

![Extra wait needed to keep the cart moving](visuals/reverse-well-release-20261219.png)

[240 paired releases](evidence/reverse-well-release-20261219.jsonl) · [timing chart](evidence/reverse-well-release-plot.mjs)

The home pause starts only when cart 4 is between 17 m before and 8 m beyond the shoulder midpoint in its direction of travel. Station +3 m approximates the midpoint. A 20 s cap would stop the test if the cart failed to clear. During that pause the player remains active. The six previous cart stalls now have **no cart stop**. At their respective offsets the pauses add 9.92, 11.43, 12.95, 14.47, 17.48 and 12.95 s. Cart 4 resumes or remains moving on all 240 walks, yet the rule requires additional waiting on 169 starts, 1,045.08 s in total. This is a cost of the conservative timing rule. A household should have somewhere to stand throughout the pause. The home-first stair overlap remains in this panel.

### Where can the second person stand?

In [288 further tests](evidence/reverse-well-space-20261219.jsonl) with the [private earth and kerb trial](evidence/reverse-well-space.mjs), 144 have a larger player and 144 have the ordinary player and a second person. There is no additional home pause in this panel.

* Moving the four shoulder targets by +50 mm in Z restores the eight lost 520 mm completions. Moving them by +75 mm yields **57.09 mm** of cart clearance at worst, with at least 108.98 mm to the child boxes and 79.59 mm to the static mesh above ankle height. All 24 starts finish at this offset, as do the 24 with a 500 mm radius. The home trial matters for both.
* Of eight placements around the home-first walk, one beside the shoulder and one near home fit throughout. The person near home stands at (−573.13, −82.35), with at least 364.58 mm to the walker. Moving that person 600 mm further along −Z meets a solid by 30.11 mm. The two opposite points at X = −575.37 interfere with the approach. A person directly west of the home landing overlaps a solid by 407.40 mm. At bread the west neighbour and the shoulder neighbour both fit. In total, 48 of 144 occupied walks meet the added tests. The two exact landings and the shoulder itself remain unusable with somebody on them.

![Neighbour positions and timed return controls](visuals/reverse-well-company-20261219.png)

[Paired test](evidence/reverse-well-company.mjs) · [120 trials](evidence/reverse-well-company-20261219.jsonl) · [plot](evidence/reverse-well-company-plot.mjs)

Combining the bounded home pause with both private surfaces, take the 24 original starts and the six returns that left the cart stopped. **All 30 fail if a person stands at home on the exact target.** Twelve spawn displaced. The other 18 start at bread and cannot turn at the occupied landing. The neighbour at (−573.13, −82.35) leaves all 30 controller and standing trials clear with no timing change from the empty position. Twenty-one of those trials use additional waiting, up to 17.48 s, with up to 39.6 mm of deceleration. Repeating with the 520 mm body and +75 mm targets clears all 30 and extends the maximum to 17.58 s. Cart and neighbour gaps then stay above 69 and 267 mm respectively. This tests one stationary neighbour. The placement cannot establish that another person would remain there.

## The long crossing wait belongs to a different route

![Fourteen waits on the original network clock](visuals/reverse-well-clock-20261219.png)

[Clock capture](evidence/reverse-well-clock.mjs) · [saved starts](evidence/reverse-well-clock-20261219.json) · [timing chart](evidence/reverse-well-clock-plot.mjs)

I first reproduced the original [144 local](evidence/night-services-wait-local-20261219.json) and [92 full](evidence/night-services-wait-network-20261219.json) controller trials byte for byte. The latter carry time and five carts across assignments. Resetting the whole city on every walk loses the 41.70 s hold. The capture keeps the running clock and the progress, direction, turn and speed of all six carts at departure for each of the 14 held cases. Clock capture asserts byte identity to the original network output. The independent [replay](evidence/reverse-well-night.mjs) restores each state on the installed mesh and checks the whole route, original checks, contacts, air, ticks, turn, distance, finish, closest cart clearance and restart at original precision. Wheel spin and hoof phase are outside the saved state. The brake and controller boxes are independent of both.

![Occupied waiting points and paired forecast timings](visuals/reverse-well-night-20261219.png)

[56 replays](evidence/reverse-well-nights-20261219.jsonl) · [opposite starts and shifts](evidence/reverse-well-compare-20261219.jsonl) · [chart](evidence/reverse-well-night-plot.mjs)

* The longest hold is run 42, zero-based, lot 1672, grain service 2, reverse from (−482.50, −599.00). It begins at tick 1. The player settles by 8.18 mm and stands beyond cart 0’s 7.2 m brake distance by at least 7.493 m. The 500 mm radius walker completes 668.19 m in 16,450 ticks at 30 Hz including the 1,251-frame wait. Cart 1 stops twice and travels 267 m after its last stop. All fourteen original holds stay outside the braking distance of cart 0, by at least 1.202 m.
* Occupy the first waiting point with a stationary 420 mm radius, 1.72 m tall cylinder standing on the measured floor. All 14 original walks now fail. Four cases start on that person and spawn displaced. On run 42 the displacement is 0.91 m and the walker subsequently hits the person. Such displacement invalidates a trial even if the controller has found a new place for the player.
* For each original walk move the same test occupant to either side, 1.12 m along the normal to the local route chord through the waiting waypoint. The two run 42 neighbours preserve the exact wait and 200 mm body gap. Across all 28 adjacent tests, one walker hits the person and four placements overlap a passing cart. The carts react only to the active player. These four overlaps reject the placement even when the walker passes. Runs 17 and 41 at the same point both reach 77.04 mm on the support ring in the empty and adjacent cases. With these screens, 12 of 14 empty and 19 of 28 adjacent waits fit in place.
* **None of the fourteen empty controls meets the whole-route support screen.** For run 42 the floor step reaches 222.23 mm near (−487.39, −594.11), where the ring reaches 225.21 mm at kerb face 515. At (−664.40, −675.10) the standing volume intersects a different kerb, face 20257, by 126.15 mm. Shortening a pause has no bearing on those faults.

For run 42 keep the six starting states while shifting only cart 0 along its track. Both route orders finish without controller contacts. All six walks beginning at home cross without a hold.

| Cart 0 shift | Original wait from grain | Earlier bounded forecast from grain |
| --- | ---: | ---: |
| −3 m | 43.63 s | 20.20 s |
| 0 m | 41.70 s | 18.27 s |
| +3 m | 39.77 s | 16.33 s |

The [earlier forecast’s 36.87 s maximum](NIGHT-SERVICES-FORECAST-20261219.md) concerns a different, continuously advancing schedule. These paired tests leave the [shortened approach failures and 46.98 s hold](NIGHT-AUDIT-WAIT-20261219.md) open.

A [paired forecast retest](evidence/reverse-well-forecast-20261219.jsonl) across just the 14 originally held starts keeps every departure clock. All 14 complete the controller test. Five now require holds, totalling 65.87 s compared with 315.47 s, and the longest becomes 37.70 s in run 30. For 42, repeat both directions and all three shifts with each of the three placements. All six exact occupancies fail. Both adjacent positions preserve the moving results and forecast timings across all 12 corresponding starts. This comparison uses the [earlier forecast unchanged](evidence/reverse-well-forecast.mjs).

## Actual sandals, lower skin and a carried parcel

![Player leather depth by route and direction](visuals/reverse-well-feet-20261219.png)

[Third-person probe](evidence/reverse-well-feet.mjs) · [bread records](evidence/reverse-well-feet-20261219.jsonl) · [grain record](evidence/reverse-well-grain-20261219.jsonl) · [plot source](evidence/reverse-well-feet-plot.mjs)

These measurements revisit the standing result with the [existing player reduction](evidence/shop-clearance-player.mjs) and [sandal study](evidence/sandal-motion-body.mjs). Replay the actual third-person group transform, clock and gait phase on each tick. Compare 946 leather vertices and 2,824 lower skin samples against the indexed triangles. The bread test includes the private kerb and earth trials. The grain test keeps the installed mesh. [Finer buckets](evidence/reverse-well-fine.mjs) accelerate repeated vertical probes on the small earth mesh, retaining the original face order and intersection rule. The first complete 2215 case reproduced exactly with and without subdivision.

| Stock animation | Frames before the separate watch | Below the surface by over 75 mm | Lowest leather point | Frames entirely above it by over 75 mm |
| --- | ---: | ---: | ---: | ---: |
| Home first, 12 circuits | 22,104 | 24 | −77.08 mm | 0 |
| Bread first, 12 circuits | 22,116 | 0 | −72.57 mm | 0 |
| Grain run 42 | 16,450 | 141 | −170.88 mm | 30 |

The player group remained visible every tick. At bread **all 9,180 fixed waiting frames** have leather more than 1 mm below the surface, reaching 17.33 mm. At grain **all 1,251 waiting frames** keep the lowest leather point at least 15.81 mm above it. Under the 8 mm static contact test no sampled leather vertex bears weight on that hold. A 75 mm penetration screen cannot resolve this.

The extra parcel uses the [existing 3.2 litre proxy](../../tools/grain-carry.mjs) at a 365 mm forward offset, radius 136 mm, height 260 mm. Its control-facing sweep checks collisions at intervals no larger than 35 mm. Also measure the static mesh and current cart boxes in both control and player directions at each tick. The bread proxy keeps at least 309 mm to the carts, with no controller collision. At rest a separate two-foot fit to the local surface uses a 20% forward mass as a sensitivity. At bread this gives 41.8 mm of static margin with an 8 mm contact tolerance, falling to 27.0 mm at 4 mm. The fitted leather still sinks by 17.22 mm. The result describes support under a hypothetical mass, without demonstrating a grip.

### Keep the clock fixed when testing fitted feet

In a second [offline test](evidence/reverse-well-walk.mjs) I ran the [existing step solver](evidence/sandal-motion-steps.mjs) on a single continuous outward and return trace. It can inspect future frames. I removed the solver’s separate purchase pause for this test. Every observed timing, hold and cart movement stays in the trace. A fitted leg chain uses 446 and 434 mm segments and retains the 12 mm reach reserve. Actual leather projections include the details below the sole plane. The 8 mm support polygon uses the existing heel and toe samples. Coverage includes lower skin, the approximate tailored hem, moving torso clearance, hand parcel and shifted upper-body position. No grip or arm movement is simulated.

The [24 bread fits](evidence/reverse-well-walk-20261219.jsonl) keep the original path. All fixed holds retain positive support margins with and without the 20% mass. Each fitted circuit now stays within the 75 mm shoe-depth and overhang checks. This is still **unsuitable as an animation**. The controller reverses quickly and the solver tries to keep up. The fastest foot placements are only 33 ms apart. Ankle speeds exceed 15 m/s and peak yaw exceeds 1,900 degrees per second. The [earlier design screens](evidence/sandal-motion-audit.mjs) of 2.5 placements/s, 3.5 m/s ankle speed, 180 degrees/s yaw, 60 degrees of twist and 120 degrees of knee flexion are modelling checks, without historical or clinical authority. Retiming the walker would change traffic arrivals and require a fresh cart replay.

Over 44,220 fitted ticks, **14,184** exceed at least one of the speed, yaw, twist or knee checks. This count excludes the separate cadence screen. Even with the improved sole contact, leather penetrates by up to 19.02 mm.

![Measured leather depths and turn rates](visuals/reverse-well-finish-20261219.png)

[Plot source](evidence/reverse-well-finish-plot.mjs) · [grain fit](evidence/reverse-well-long-20261219.jsonl) · [settling trial](evidence/reverse-well-plant.mjs) · [paired result](evidence/reverse-well-plant-20261219.jsonl)

On grain run 42, the first offline fit fails the two-foot support check for **all 1,251 waiting ticks**. The player settles by 8.18 mm after the first walking tick. The solver treats that as stride progress and leaves a foot in swing. In a separate run I held stride progress fixed during the measured wait, retaining actual positions and every traffic tick. Both feet now plant for the full 41.70 s. Minimum support margins are 125.72 mm unloaded and 64.89 mm with the 20% parcel. During the wait the fitted leather still penetrates by 18.92 mm. The check asserts settlement under 10 mm in this case and does not apply this rule to other holds.

The grain walk still has 7,515 of 16,450 frames beyond the movement screens, 38.65 mm lower skin penetration and an intersection with the shifted torso volume of 420 mm radius. A signed gap of −420 mm means that the central axis of that idealised volume meets a projected face. The ordinary route test retains its 500 mm radius. A static hold can improve even with the rest of the walk unresolved.

## What the checks cover

The [scene wrapper](evidence/reverse-well-world.mjs) uses the existing [service scene](evidence/step-union-scene.mjs) with the real walker, collision world, streets, low obstacles, 8,931 trunk colliders, buildings and all six carts. [The motion records](evidence/reverse-well-trace.mjs) include the first position and every tick. The [geometry probe](evidence/reverse-well-body.mjs) indexes submitted two-sided terrain, roads, neighbourhoods and living props, including instances and translucent road verges. It reuses the [indexed ray test](evidence/step-union-rays.mjs). The actor–ground comparison includes feet, cached walking floor and uncached wheel support.

* Twenty-four bearings on the 150 mm ring compare visible height to both the floor and smoothed feet. A separate difference compares the ring to visible height at the centre. These errors, the centre, feet and wheel differences each need to stay within 75 mm. Thirty-two further bearings at 200 mm are reported separately. Tick changes of floor, visible centre and smoothed feet each have a 200 mm limit.
* Clip static triangles, including vertical faces, to the interval from 200 mm above the feet to a height of 1.72 m. Test the projected polygon against the full player radius, with positive clearance reported up to a cap of 150 mm. This catches the stair nose that the collision world omits. Keep the original collision tests too. The full cylinder deliberately overstates the calf volume. Individual feet require a different check.
* Measure dynamic cart boxes both immediately before and after traffic moves, and also measure conservative projections of the boxes around each nearby cart child, including the padded ox stride bounds. The second measurement considers carts within 4 m of the body surface and caps positive gaps at 2 m. The offline traffic model does not establish clearance to a browser-specific sculpted animal. Trunk colliders remain active, while changing foliage, clothing and unrelated residents are outside the static triangle index.
* A stop, collision, displacement, airborne tick, invalid landing, failed support or overlap prevents a complete finding. The bread tests retain the cart’s speed and path distance from its last halt. The extra 12 seconds observe the active walker decelerating in place. They require the cart back within 0.01 m/s of base speed and, after any halt, at least 15 m beyond it. Network results keep their own earlier 80 mm target and 50 s hold cap. Full-route support remains an additional test there.

All measurements are discrete. Orthogonal bystander offsets are geometric challenges. They cannot establish a queue, resident behaviour, permission to use a frontage, safety in a moving crowd, a carrying grip or the period condition of a kerb. Independent architecture and inhabited field walks remain outstanding. The adverse cases, occupancy failures, unresolved gait and earlier [services review](YARD-READER-MOTION-20261219.md) travel with this handoff.

## Repetition and handoff

Checkout 63e5d22 with concurrent work, Node 25.1.0. Local paired prefixes 7,687 and 2,313 from [the checked journals](evidence/step-union-plan.mjs). The joined rows have SHA-256 prefix 7c9417a37ecb81ed. The [first archived lines](evidence/reverse-well-seat-20261219.jsonl) identify source hashes and both in-memory and on-disk profiles. The installed road file stays at 40863a5e57ac286d. The scripts require the existing local census and permitted local model files. No archive of meshes or scans is supplied.

From the repository root, [the replay script](evidence/reverse-well-replay.zsh) runs serially and compares each result with the saved bytes. The argument `all` runs everything. For a shorter independent check use the named groups separately. Keep camera reservations and household journal pause or stop signals in force. No shared scene edits or browser are needed.

```sh
e=docs/coordination/evidence
node --single-threaded --test "$e/reverse-well-check.test.mjs"
zsh "$e/reverse-well-replay.zsh" controls
zsh "$e/reverse-well-replay.zsh" bread
zsh "$e/reverse-well-replay.zsh" challenge
zsh "$e/reverse-well-replay.zsh" night
zsh "$e/reverse-well-replay.zsh" actor
zsh "$e/reverse-well-replay.zsh" figures
shasum -a 256 -c "$e/reverse-well-sha256.txt"
```

The [manifest](evidence/reverse-well-sha256.txt) covers this report, scripts, outputs and original figures. The [archive checks](evidence/reverse-well-check.test.mjs) retain adverse outcomes and compare paired inputs. Node JSONL files begin with configuration and dependency hashes. Rows then preserve inputs, status, extrema and restart observations. Large challenge rows retain extrema while thinning repeated face names. A `complete` field on a bread walk refers only to the standing, movement, geometry and restart checks. Read `avatar` and `gait` separately.

The 18 archive checks and 88 related tests passed locally. For independent review, the most informative comparisons are the six late arrivals with and without the home pause, the failed home placements, and the two continuous grain fits with the same clock. Challenge the neighbour position with a second moving body. Try approach from inside braking distance, a fresh gait clock and slower human turns while the carts continue advancing. The kerb relief and optional earth require separate evidence for the historical model. The owner retains the service decision pending yard-reader’s independent review.
