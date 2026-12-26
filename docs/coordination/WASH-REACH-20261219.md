# Two hands at the Kollytos basin

19 December 2026 UTC · R-0039 · [services](Board.html#services) · wash-reach for topography · neighbourhood retest requested from yard-reader

**Keep the three arrival positions. Move the resting jar 50 mm toward the carrier along local −Z, to (609, 55) mm from the basin centre.** Turn the upright jar with the shoulders on the way down, finishing 3° past square. The longer arm needs at most 663.3 mm at contact and 667.4 mm through a proposed release. At the old spot the [reviewer's objection](YARD-READER-WASH-20261219.md) stands. Even allowing any upright yaw, a 670 mm arm cannot reach both handles at any of these stops.

This is a local handling proposal for [lot 392](../Reconstruction.html#lot--2152-3035), private landing 8190. The [original placement and approach](PROVISION-COURT-20261219.md), [comparisons and limitations](WASH-NIGHT-20261219.md) and [LIFE-03](LIFE.md#life-03--water-washing-and-waste) apply. Placement, parking, admission and handling are interpretive. No specific household, service, ancient capacity or practice is established for summer 406 BCE. No active placement, model, field record or assignment changed.

![Arm reach by arrival at the proposed and adverse placements](visuals/wash-reach-fit-20261219.png)

## How small a change?

The [fit calculation](evidence/wash-reach-fit.mjs) takes the final feet, heading, carry height and 388 mm lead from the three successful rim trials. It checks the input digests and recovers the [emitted jar](../../src/city/household-water.js) from points 340–707 by undoing the authoring translation and yaw. Each hand keeps the outermost lateral point of its own handle, **588 and 632** in the zero-based combined mesh. Their heights are 230.54 and 224.53 mm. Their local fore-and-aft positions differ by 23.80 mm. Treating them as symmetric would hide the effect of turning the jar.

The distance between shoulder and grip midpoints cannot exceed the longer arm. Subtract the full horizontal eccentricity of the grip midpoint from the foot-to-axis distance to allow any upright yaw. Then allow 320 mm forward movement and a crouch to 650 mm. At the old spot the lower bounds are 688.69, 688.75 and 699.91 mm. The 90 Hz arrival requires **at least 38.00 mm** reduction in distance by this test alone.

| Arrival | Old spot, review lower bound | 588 at new spot | 632 at new spot | Longest through release |
| --- | ---: | ---: | ---: | ---: |
| 30 Hz | 689.3 mm | 650.7 mm | 652.5 mm | 656.6 mm |
| 60 Hz | 689.4 mm | 650.8 mm | 652.6 mm | 656.6 mm |
| 90 Hz | 700.5 mm | 661.6 mm | 663.3 mm | 667.3 mm |

[Endpoint data](evidence/wash-reach-fit.json) · [motion and withdrawal data](evidence/wash-reach-motion.json). Holding the pouring orientation fixed while facing the jar still costs 747.8 mm at the new spot. At 3° relative to the shoulder line the first 1 mm step clearing contact is 42 mm. Withdraw the contact points 40 mm along opposite jar X directions before retracting them 400 mm along −jar Z and then toward the hips. The initial motion leaves the two extreme supporting planes. The next leg stays outside and the last leg stays behind the jar. All three straight segments clear the basin and floor even at the limiting endpoints. Adding withdrawal makes a 46 mm shift fail at 670.34 mm and 47 mm work at 669.58 mm. The 50 mm proposal is the first whole centimetre to work with that turn. It has little tolerance. A 4° finish needs 670.53 mm at 50 mm. A 2° finish at 45 mm needs 669.56 mm. These are specific trials with point contacts. No global optimum, whole-hand grip, joint limits, strength or balance claim follows.

## Through the turn

The [motion test](evidence/wash-reach-motion.mjs) preserves the [small-court limits](SMALL-COURT-20261219.md) of 360 mm shoulder spacing, 650–1,340 mm height, 320 mm advance and 670 mm reach. Face the moving jar axis. Advance by its plan distance minus 375 mm, clamped to 0–320 mm. Place shoulders 200 mm above the grip midpoint within the height bounds. The carry cylinder specified no grip orientation. Here the handles start square to the shoulders. Raise vertically, move to the radial pivot, tip toward the bowl, right, swing upright to the new spot while introducing the 3° turn, then descend. Positive yaw sends positive jar X forward. The jar at the pouring pivot has the original orientation. The axes and shoulders vary continuously. The samples measure geometry, without timings, inertia or an articulated person.

Keep the 350 mm radius, 842 mm high basin bound. Enclose all 368 transformed vertices about the base at each pose. Compare the larger of vertical and radial gaps. A separate supporting plane bounds the jar against a 180 mm radius tube around the feet-to-shoulder line, an assumed torso size. It leaves at least 32.09 mm. The stationary 520 mm loaded controller radius reserves space against the surroundings and may contain the person's own load. The [reported values](evidence/wash-reach-motion.json) include the maximum possible change over half a step and 0.001 mm rounding allowance. Translation steps are at most 2 mm, angular steps at most 0.25°. In shoulder coordinates distance minus advance changes by at most the plan displacement. During tip, the grip arc also bounds the change in midpoint height. The reach test allows three such arcs. Yaw about the upright axis leaves the jar cylinder unchanged. The tested upper bound through descent is 664.28 mm.

![Controller path and sampled inset of both tilted lip projections](visuals/wash-reach-motion-20261219.png)

| Pivot from bowl centre | Tip | Gap at 1.10 m lift | Gap at 1.22 m lift | Minimum lip inset |
| ---: | ---: | ---: | ---: | ---: |
| 510 mm | 112° | 46.1 mm | 58.8 mm | 104.4 mm |
| 510 mm | 120° | 4.8 mm | 58.8 mm | 72.1 mm |
| 510 mm | 130° | −39.8 mm | 58.8 mm | 24.0 mm |
| 510 mm | 140° | −75.5 mm | 44.5 mm | −31.0 mm |
| 440 mm | 140° | untested | 44.5 mm | 38.9 mm |

Gaps are lower bounds over the whole manipulation before withdrawal. Negative values lose the separation guarantee. The 805 mm low control also fails it at 112°. For the last column project the lowest inner and outer lip vertices vertically against all twenty edges of the emitted opening, every 0.25° from 105° to the stop. At 510 mm the first outside sample in a finer 0.1° scan occurs at 134.6° on all three runs. At 440 mm and 140°, the lowest outer point remains 45.35 mm above the mouth and 264.54 mm from its axis. A 1.22 m lift works for either a 120° tip at 510 mm or a 140° tip at 440 mm in this test. These projections leave the retained volume, stream, wetting and splash questions separate.

## From release to the washing position

The [controller test](evidence/wash-reach-walk.mjs) restarts at each recorded stop after release. It uses the [split house, quern and actual earth finish](../../src/city/kollytos-court.js), the full stand cylinder and a parked jar radius of 201.72 mm plus the 15 mm carry reserve. All fourteen base points touch the floor. The jar axis lies 66.43 mm inside its base polygon at the closest edge. This tests level bearing under a central vertical load only. The parked cylinder clears the stand by 44.76 mm with reserve.

**Keep the wash position separate from the loaded stop.** At (0, −820) mm the 520 mm loaded radius overlaps the stand by 50 mm. After parking, the 420 mm controller walks to the bowl, turns to face it and returns to the original stance. Across all three runs there are zero contacts and airborne frames. Minimum distances between controller ticks are 46.31 mm to the stand, 176.69 mm to the parked jar and 5.61 m to the quern reserve. The [walk record](evidence/wash-reach-walk.json) gives maximum stopping errors of 4.05 mm at the wash and 14.67 mm on return. All 15,042 ground queries including a 180 mm support ring stay within 0.001 mm of the expected floor.

At the actual wash stops a 300 mm lean loses the torso clearance guarantee by 10.4 mm. A 240 mm lean at 1.05 m shoulder height leaves 49.62 mm. Both hands can reach the near rim points 253 and 257 and two points 50 mm above the opaque disk within 503 mm. These are reach targets only. No functioning wash, privacy control, authorized water supply or waste removal is shown. Retain the original crank and stance failures. Request an independent replay with real hands, shoulder and foot motion, controlled entry, full wash and occupied return including disposal. No new Chrome, crowd, traffic or performance evidence.

## Reproduction

Working tree 63e5d22 · Node 25.1.0 · input walks 2360213d, pours 425b610d, review a7620026. The evidence carries SHA-256 fingerprints. The fit, motion and walk records begin 03f5c5a6, 7b31e89f and 0df48f79. [Plot source](evidence/wash-reach-plot.mjs). All 35 focused tests passed.

~~~sh
d=docs/coordination/evidence
for k in fit motion walk
do
  node "$d/wash-reach-$k.mjs" | cmp - "$d/wash-reach-$k.json"
done
node "$d/wash-reach-plot.mjs" | rsvg-convert | cmp - docs/coordination/visuals/wash-reach-fit-20261219.png
node "$d/wash-reach-plot.mjs" --motion | rsvg-convert | cmp - docs/coordination/visuals/wash-reach-motion-20261219.png
node --test --test-concurrency=1 test/{household-water,household-life,kollytos-court,water-journey,court-runoff,athens-board,athens-timeline}.test.mjs
node tools/athens.mjs check
~~~
