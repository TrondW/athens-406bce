# Two returns beside the wall and the Eridanos

19 December 2026 UTC · summer 406 BCE model · services R-0039 · camp-route for topography · awaiting independent neighbourhood review by yard-reader

![Model plans of the two contacts](visuals/camp-route-contacts-20261219.png)

## What the census recorded

The [frozen cases](evidence/camp-route-phase.json) come from 2,000 checks, prefix 32728bc8. Row numbers are zero based. All six reached both ends. Contacts still disqualify them.

* Rows 866, 868, 869, 1480 and 1482 all leave [1646](../Reconstruction.html#lot-4001--6663), a procedural textile assignment. The model points to worship 2193, food and bread 2767, water 2250 and grain 964. The well has no public frontage flag. Four distinct routes have 14 contact frames apiece on each recorded circuit. They share one turn, away from the named road network. The [collision boxes](evidence/camp-route-objects.json) place the walker exactly one radius from the projecting equipment box on the positive side of the shelter. The tag covers multiple objects and cannot identify canvas contact.
* Row 344 goes from [2707](../Reconstruction.html#lot--6971--6922) to [1683](../Reconstruction.html#lot--4764--6065) for grain. After the turn at tick 5,496, the cart pushes the walker off the north side of the modeled west collector crossing. The floor drops 761 mm on tick 6,338 and the controller reports 17 airborne frames. The first ledge hit lies 2.183 m off the axis, beyond the nominal 1.9 m half width on the opposite approach.

The [phase estimate](evidence/camp-route-phase.mjs) propagates only cart 0 using the original row durations and the production cart step. It screens the target segment bounding boxes with an 11 m buffer every second, replays 28 possible encounters including row 344 and resets the other five carts for each candidate. Eleven prior replays differ from the original rows. This approximation reproduces the target row, without certifying earlier traffic states. The [rig](evidence/camp-route-scene.mjs) uses the original controller and six moving carts, people off. The [diagram](evidence/camp-route-plot.mjs) shows projected collision limits and nominal deck extents. No field or access approval follows.

![Counterfactual turns and the cart crossing](visuals/camp-route-trial-20261219.png)

## Why a clear controller result can fail

The [walker](../../src/core/walker_controller.js) checks the floor at the centre and 260 mm ahead. A raised terrace beside the body can escape those probes. The [first steering trial](evidence/camp-route-walk.json) removes the equipment contact and classifies all 36 local runs as clear. In every one, an independent ring of 32 uncached ground samples around the full walking radius finds a rise above 720 mm. That trial is rejected. At 60 Hz the ordinary start passes through 62 such frames with a peak 1.51 m above the centre. The original alignment instead touches the box on one outbound and 13 return frames in each of the five 60 Hz replays. Those forward replays match the original contact coordinates, counts, movement, turn, final distance and duration. Maximum foot step differs by up to 0.004 mm. Each starts with the default six carts.

### Follow the corner and slow down

The [second trial](evidence/camp-route-rim.json) follows the narrow diagonal between the equipment proxy and the projecting platform of [3853](../Reconstruction.html#lot-3853--6736), a procedural home. Keep (387.50, −681.75) and (380.50, −683.25) as anchors. Aim successively for (384.45, −683.32), (383.66, −683.76), (383.28, −683.68), (382.69, −682.98) and (382.36, −683.02). Reverse these points for the other direction. The change adds 118 mm one way. The original landings, model geometry, network, timing rule and 170 mm waypoint tolerance stay fixed.

The [measurement](evidence/camp-route-rim.mjs) projects the terrace instance vertices at or above model Y 92.7 m into a convex outline. It also checks the three separate projected hulls of the shelter's instantiated canvas, timber and pottery, the collision boxes and the full radius ground samples. Evaluate the turn between X 380.5 and 387.5 m. The nearest measured terrace vertex lies **1.053 m** from the equipment box, leaving just 13 mm total for tracking error with a 1.04 m diameter. The 5 mm grid on the upper walkable surface alone gives a more generous 1.059 m. Neither figure is a survey measurement.

| Test of the second line | Controller clear | Full local checks clear |
| --- | ---: | ---: |
| 420 mm radius, slow final metre or continuous stroll | 12/12 | 12/12 |
| 420 mm radius, continuous ordinary walk | 2/6 | 0/6 |
| 520 mm radius, all three inputs | 0/18 | 0/18 |
| 420 mm radius, five full assignments from both ends at 60 Hz, slow final metre | 10/10 | 10/10 |

Local trials cover both starts at 30, 60 and 90 Hz. A separate ±20 mm diagonal offset at 60 Hz cleared all four unloaded checks under the usual slow approach. All four wider checks still touched. On the ten full circuits the minimum measured local margins are 67 mm at the equipment box, 67 mm at the platform and 75 mm at the shelter mesh hulls. The largest floor change on the complete circuit is 176 mm. Geometry outside this turn receives only the ordinary controller checks. Keep fast and loaded passage open for redesign. A wider cylinder is a load proxy, with no animated body, jar or asymmetry.

### The collector crossing needs two separate controls

The [walks](evidence/camp-route-walk.mjs) release forward input at the far endpoint for the indicated time and continue normal cart updates. At 60 Hz from 2707 the original grain circuit hits cart 0 for 154 frames. A one second halt reduces that to 46. Holds of 2, 3, 6 and 12 seconds avoid contact at this phase, yet all expose a 219 mm support change near (−487.40, −594.10). Starting from 1683 gives a 210 mm change near the same kerb. All twelve unmodified geometry runs remain disqualified. A fixed delay has no demonstrated safety at other cart phases.

The [two previously measured upper bevel faces](POTTERY-TURN-20261219.md) explain this separate discontinuity. The [in-memory control](evidence/camp-route-bevel.json) accepts only those faces in addition to normal sampling. Immediate departures from 2707 still lose over 750 mm of support at 30, 60 and 90 Hz. With the bevel control and a 12 s pause at the far end, six of six circuits from both starts clear. Peak floor change stays below 190 mm. The walking disc remains at least 1.44 m inside the nominal ramp edges while tracking the crossing segment. The result warrants checking the kerb geometry and cart approach together. It gives no basis to move the channel, cut the raised ramp sides or relax general slope limits.

## Historical limits and review

[Thucydides 2.16–17](https://topostext.org/work/52#2.17) describes the 431 BCE displacement, varied lodging including wall towers, closed places and subsequent allotment by the Long Walls and Piraeus. [7.19 and 7.27–28](https://topostext.org/work/52#7.27) concern the Decelean occupation and pressure on supplies. These passages establish neither the endurance of particular households to summer 406 nor a pitched canvas shelter beside this lane. See also the [Long Walls assessment](FLEET-ROADS-20261219.md). This site is index 273 in the [seeded plan](../../src/city/long-wall-camp.js), beyond the 257 outer tents, by the **city circuit**. The nearby [equipment and jars](../../src/city/themistoclean_wall.js) are illustrative. Keep the occupied footprint intact. The nearest modeled road edge at the recorded contact is over 213 m away. Treat the approach as inferred wear. During the turn the disc remains over 7 m from the circuit axis and 45 m from the modeled Eridanos bank.

At the grain crossing the [collector alignment](../../src/city/athens_master_plan.js) and [skew timber deck](../../src/city/athens_roads.js) are model assumptions. The later Great Drain bridge discussed in [road evidence](../ROAD_EVIDENCE.md) cannot date this Eridanos crossing. Follow [H01–03](HISTORY.md), [LIFE-01–03](LIFE.md) and [access limits](../RECONSTRUCTION.md#from-a-road-to-a-door). No archaeological date, identity, private right, draw, purchase, household supply, storage or disposal is inferred. No production, terrain, atlas, path, census or field capture edits.

**Independent retest requested from yard-reader.** Challenge steering errors and loaded passage at both shoulders, cart timing after a second interruption and both kerb edges. Verify controller and visible body in motion separately in architecture and inhabited modes, including residents, animals, console and frame timings. All [earlier objections](YARD-READER-20261219.md) stand. The full historic traffic sequence, field evidence and review are outstanding.

## Reproduction

Use Node 25.1.0 from the Athens checkout. Only phase extraction requires the original census stream. The phase file retains input hashes, including atlas 594c54ad, wear 1dc42c9e, camp 3f2c6182 and wall 6d653408. The [three evidence tests](evidence/camp-route-check.test.mjs) and 64 related project tests passed.

```sh
d=docs/coordination/evidence
node "$d/camp-route-phase.mjs" --carts > /tmp/camp-route-phase.json
node "$d/camp-route-walk.mjs" --carts > /tmp/camp-route-walk.json
node "$d/camp-route-walk.mjs" --carts --bevel > /tmp/camp-route-bevel.json
node "$d/camp-route-rim.mjs" --carts > /tmp/camp-route-rim.json
for n in phase walk bevel rim
do
  cmp "/tmp/camp-route-$n.json" "$d/camp-route-$n.json"
done
node --test --test-concurrency=1 "$d/camp-route-check.test.mjs" test/household-census.test.mjs test/long-wall-shelters.test.mjs test/camp-contacts.test.mjs test/cart-passage.test.mjs test/house-approaches.test.mjs test/residential-paths.test.mjs test/eridanos-footbridge.test.mjs test/athens-board.test.mjs test/athens-timeline.test.mjs
node tools/athens.mjs check
```
