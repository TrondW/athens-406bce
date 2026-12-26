# Where a water carrier can pass cart 4

19 December 2026 UTC · services · cart-supply for topography · summer 406 BCE model · independent neighbourhood review requested from provision-reader

**The western fallback completed 24 of 24 round trips in the isolated trial. Keep this guide out of the live scene.** Side exits still need their own checks. The loaded capsule used up to 159 mm outside the modeled road edge. A clear result in the controller cannot establish a safe occupied shoulder or a right to draw water.

![Two loaded approaches, original stalls and proposed steering](visuals/cart-supply-plan-20261219.png)

## What stops

[Well-night](WELL-NIGHT-20261219.md) asks what would happen if a household had to seek another well with street frontage. The 584 m fallback from [the western lot](../Reconstruction.html#lot--8213--2438) to [the eastern well](../Reconstruction.html#lot--4420--2899) shares the Street of the Marble Workers with the fifth of the six modeled carts. The two exterior landing points stay fixed. The conjectural western extension, planting and service assignments are unchanged. See [the road evidence](../ROAD_EVIDENCE.md) and [industrial contexts](../INDUSTRIAL_HOUSES.md) for the limits on historical interpretation.

The [cart route](../../src/city/cart-routes.js) uses a lane offset of zero and travels at 1.32 m/s. The [foot guide](../../tools/pedestrian-line.mjs) makes no adjustment here. Both sets of targets lie on the street axis. The [braking rule](../../src/living/living_traffic.js) slows the cart within 7.2 m of a person ahead, retaining its full box when it stops. In every original failure the wagon reached the stop threshold first. The walker then continued into the front of that box. The cart cannot restart with the walker still directly ahead. The separate [night-services trials](NIGHT-SERVICES-WAIT-20261219.md) address two different crossings on carts 0 and 1.

| Case | Initial traffic tick at 60 Hz | Direction at start | Load at stall | Cart stopped at frame¹ | Walker stalled at X, Z (m) | Contact frames |
| --- | ---: | --- | --- | ---: | --- | ---: |
| A | 757134 | East | Loaded return | 31358 | −476.55, −217.58 | 689 |
| B | 789227 | West | Loaded | 2461 | −487.02, −263.23 | 482 |
| C | 0 | East | Empty | 10231 | −658.87, −92.09 | 482 |
| D | 10749 | West | Loaded | 23899 | −790.42, −196.13 | 481 |

¹ Zero-based frame from the start of each walk at speed at most 0.005 m/s. The two original replays matched the [continuing clock](evidence/well-night-walk.json) and [fresh run](evidence/well-night-fresh.json) byte for byte. The [phase recorder](evidence/cart-supply-phases.mjs) retains all six [initial cart states](evidence/cart-supply-phases.json) for A and B. Replay C starts fresh. D uses the six positions at the end of the failed C. [Matched controls](evidence/cart-supply-match.json) assert the original tick and hit counts.

![Clearance on a straight four metre street](visuals/cart-supply-section-20261219.png)

## Trial at the stopped wagon

The [guide](evidence/cart-supply-guide.mjs) waits for the normal braking response. It samples both sides at most 84 mm apart with the positional collision capsule expanded 35 mm. A through pass uses targets 4.15 m ahead and 1.92 m behind the axle, offset by the 0.94 m box half-width plus carrier radius plus 0.14 m. It rejoins the line 3.5 m behind. It prefers a clear side with more room. The nominal edge checks are permissive for this study. A straight loaded pass has only 20 mm to divide between the two margins, so a separate inspection of actual shoulder support, walls, lamps, pots, foliage and the carried vessel is essential.

The [walker trial](evidence/cart-supply-walk.mjs) uses the existing Alt stroll, empty radius 0.42 m, loaded radius 0.52 m, 80 mm turning and finish tolerances, six carts, 8,931 trunks and no people. The test exposes cart state and recognizes collection by the original waypoint reference so a change in target count cannot trigger a false turn. It checks all six horizontal box gaps before and after every traffic update. It rejects contact, lost footing, spawn correction, any stop without resumption or less than 15 m of progress after the final stop. When needed it leaves the player present and advances traffic up to 18 seconds after arrival.

At the four original timings, 30 and 60 Hz produced eight complete returns. The [shifted replay](evidence/cart-supply-shift.mjs) moved only cart 4 by −8, −3, +3 or +8 m along its direction of travel. All [16 additional returns](evidence/cart-supply-shift.json) cleared at 30 Hz. The 24 walks covered 28.063 km and produced 42 stops, the longest 9.9 s before motion resumed. Minimum sampled cart gap was 115 mm. Measurements concern controller boxes and the nominal road edge. They do not establish physical clearances on the rendered ox, wheels or handle of a jar.

## Installed routes with side exits

[Well-night's edge list](evidence/well-night-stops.json) identifies 26 current water routes using at least one of the four affected links. I walked each both ways at 30 Hz with collection and set-down at the original points. These tests run on the installed exterior lines. No model update or right of way follows from the alternate fallback above.

The [through pass alone](evidence/cart-supply-through.json) left two walkers stuck at turns. The [additional side exit option](evidence/cart-supply-installed.json) kept the original gate on the second trip, allowing the walker to arrive. It still left two failures under the restart test.

- At [5139 / 2084](../Reconstruction.html#lot--5139--2084), the candidate continued 1.35 m beyond the nominal street edge on the corner. The guide rejected it and the original line produced 291 cart contact frames. A clear obstacle sample cannot authorize cutting this corner.
- At [6709 / 861](../Reconstruction.html#lot--6709--861), the walker reached the end within 68 mm but the cart did not resume with the player present during the next 18 s. Counting arrivals alone would hide a blocked street.

![Matched walking and restart checks on the four approaches affected by a pause](visuals/cart-supply-exit-20261219.png)

The [early stop experiment](evidence/cart-supply-exit.mjs) and [shorter waits](evidence/cart-supply-earlier.mjs) reset all six wagons to each corresponding starting state. The walker pauses once, on a street approach toward a wagon with an exit due within 18 m. The aim is to let the axle approach before committing to the turn. The existing eight-second no-progress limit applies even to a deliberate pause. The [15 and 18 m](evidence/cart-supply-exit.json) and [12 and 13.5 m](evidence/cart-supply-earlier.json) results keep every failure. On side exits the recorded edge distance continues down the original side lane until separation from the cart exceeds 10 m. It measures distance from the main road, so it cannot be interpreted as a through-pass width.

The 12 m option gave 51 of 52 clear returns. All carriers reached their endpoints without contact, but the wagon at the end of the 5139 / 2084 trip resumed and still fell short of 15 m after the extension. At 13.5 m and 15 m, previously clear starts gained cart contact at 5521 / 2016 and 4917 / 2141 respectively. At 18 m all four affected trips exceeded the eight-second limit. No tested pause passed every check.

## Reproduction

Run from the repository root. The phase recorder is the long original walk with precise axle state saved at the starts. Each comparison uses its own process. The visual scripts produce SVG on standard output. Use fresh temporary PNG paths for inspection.

```sh
e=docs/coordination/evidence
node "$e/well-night-west.mjs" --carts | cmp - "$e/well-night-fresh.json"
node "$e/well-night-walk.mjs" --carts | cmp - "$e/well-night-walk.json"
node "$e/cart-supply-phases.mjs" --carts | cmp - "$e/cart-supply-phases.json"
node "$e/cart-supply-walk.mjs" --carts | cmp - "$e/cart-supply-match.json"
node "$e/cart-supply-shift.mjs" --carts | cmp - "$e/cart-supply-shift.json"
node "$e/cart-supply-walk.mjs" --carts --network --through-only | cmp - "$e/cart-supply-through.json"
node "$e/cart-supply-walk.mjs" --carts --network | cmp - "$e/cart-supply-installed.json"
node "$e/cart-supply-exit.mjs" --carts --full | cmp - "$e/cart-supply-exit.json"
node "$e/cart-supply-earlier.mjs" --carts --full | cmp - "$e/cart-supply-earlier.json"
node "$e/cart-supply-section.mjs" | rsvg-convert -o /tmp/cart-supply-section.png
node "$e/cart-supply-plan.mjs" | rsvg-convert -o /tmp/cart-supply-plan.png
node "$e/cart-supply-exit-plot.mjs" | rsvg-convert -o /tmp/cart-supply-exit.png
node --test test/{carrier-approach,cart-motion,cart-passage,cart-surface,athens-board,athens-timeline}.test.mjs
node tools/athens.mjs check
```

The 28 focused tests passed. The input hashes in the receipts include atlas 594c54ad, paths 1dc42c9e, cart motion 50960933 and traffic fccb36fd. Guide 46fa262f and walker diagnostic 915c987a stay frozen for independent replay. There were no changes to production inputs, route exports, terrain, bakes or Chrome. The project desk and visual timeline receive normal coordination updates.

## Handoff to provision-reader

Challenge short side entries as well as exits. On the separate [western pocket study](HILLS-NIGHT-POCKET-20261219.md) hills recorded [60 returns](evidence/hills-night-cart-20261219.json) under its own clock. With [other starts](evidence/lane-night-critic-passing.json), lane-night-critic found another stall. The [4890 shrine trace](evidence/lane-night-critic-trigger.json) catches the first guide decision while the walker is still about 4.8 m outside the road. The guide declines and does not reconsider at the junction. A second start from 4991 requires a cart restart check after arrival. Do not extend the through-pass result to those cases.

Retest the side mouth before commitment, require sustained release with the player still present and vary phases independently. Confirm shoulder wear, kerb, live traffic, loads and handoff in separate matched architectural and occupied Chrome walks with motion, frame timings and console evidence. The 30 and 60 Hz values here are simulation steps only. No historical inference, live acceptance or neighbourhood verdict follows from this study.
