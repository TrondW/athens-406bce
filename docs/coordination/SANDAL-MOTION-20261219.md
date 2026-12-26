# Where the player can put a foot

19 December 2026 UTC · summer 406 BCE · R-0039 · sandal-motion for topography · [services](Board.html#services) · for independent neighbourhood review by yard-reader

**The player can reach the stop while a sandal cuts through two steps.** The live motion follows one smoothed ground height. Giving each foot a fixed world contact reduces the original 42 of 54 centre returns with visible leather more than 75 mm below stone to zero. The clock remains too fast. Slower movement and a choice of lead foot remove most centre conflicts, with 35 of 54 returns meeting the measured movement checks. The separate balance model raises further objections.

Across the full perturbation grid the first placement trial still has three deep returns at the original speed and five at the slower speed. All five occur at 3570. The most useful adversarial controls are [shifted approaches](#perturbing-stop-bend-and-approach), [turns](#turning-with-a-different-lead-foot) and [weight transfer](#how-much-space-a-transfer-of-weight-could-need). The controller, camera, shader, scene and traffic code remain unchanged on disk. All images are measurement diagrams of a private trial.

## How the sandal reaches the wrong tread

![A gap of 383.2 mm at the upper edge of a tread](visuals/sandal-motion-cut-20261219.png)

The [shop study](SHOP-CLEARANCE-20261219.md#the-moving-sandal) reports 42 of 54 nominal returns with visible leather more than 75 mm below hard ground. Seven of the nine routes contribute all six returns. On level ground at 901 the deepest nominal point reaches 6.54 mm. At 7324 it reaches 72.81 mm. That leaves only 2.19 mm before the limit, and the [independent review](YARD-READER-ACCESS-20261219.md) shows a 154.015 mm deficit on a shifted start.

At 1966 on the way up from the display, 90 Hz tick 471, the player centre is 990.818 mm out from the stair origin. Leather vertex 511 reaches 660.328 mm. Its ray meets face 58 on the six-step instance 139 at elevation 77.708790 m. The player centre is still on support at 77.312462 m. The surface difference is 396.328 mm. Damping adds 1.891 mm and the vertex stands 15.050 mm above the controller’s foot height. This leaves 383.169 mm below the upper face. The [section](evidence/sandal-motion-cut.mjs) uses the centreline for the drawing and the off-axis contact for the measurement.

[Controller](../../src/core/walker_controller.js) and [camera](../../src/core/walking-camera.js) share a distance clock. At a steady 1.32 m/s the footfall spacing is 520 + 180 × 1.32 = 757.6 mm. At that speed one footfall per 310 mm tread would demand 4.26 per second. The player has speed easing, bob, roll, forward lean and yaw. The [WebGL vertex function](../../src/living/gl-citizen-motion.js) uses the player phase and speed for 337 mm nominal fore-aft amplitude and 88 mm lift at full gait. The optional crowd lookup and paired ground offsets for conversation actors do not run on the player. Resting sway also shifts the feet. Smoothing the controller height alone leaves the main cause intact.

## What this experiment can tell us

The routes are hypotheses for the [seller](SHOP-CLEARANCE-20261219.md) in the [garden overlay](LANDING-GARDEN-20261219.md) with the retained porch, stair, shoulder and marble settings. The test uses the actual third-person player in the seller’s place. Eight entries have a flight. Door 901 supplies the level control. Terrain is the generated surface. The [phase rules](HISTORY.md), [movement checks](LIFE.md#life-07--people-animals-and-motion), [historical register](../RECONSTRUCTION.md) and [principles](../../data/history/principles.json) apply. These results identify no ancient shop, gait, actor, delivery or geometric measurement.

The [recorder](evidence/sandal-motion-track.mjs) runs the same cart clock, stock controller, key release and original thresholds. It checks the unchanged inventory, effective stair and planting source, then logs position, sampled support, controller feet, camera yaw, avatar transform, enabled flag, phase, gait weight and parcel state. It keeps the 2 s turn pause, requires arrival, hold and finish within 40 mm, and retains the 200 mm maximum support jump, 75 mm support tolerance, 35 mm standing gap and 800 mm reach. Each shift is the exact original case at its original clock, including both starts. The local scan remains excluded. Only derived measurements and code are included here.

In third person the camera queries the same [100 mm pedestrian cache](../../src/living/crowds.js) as the walker. At 901 in the first 30 Hz departure, the maximum central support change is 4.767 mm against 3.214 mm in the garden run. Feet height and support can differ even where the route, turn and contact records agree. The camera cache is a possible explanation. A controlled cache isolation run is needed to establish causation. The independent hard-ground ray bypasses that cache.

![Nine entrance checks including both margins at 7324](visuals/sandal-motion-gates-20261219.png)

Across [461 cases](evidence/sandal-motion-tracks-20261219.json), the comparisons with two starts at each of three rates reproduce all six seller records byte for byte in 358 cases. The exceptions are the 25 at 901, 25 at 7256 and 53 at 7324. At 901 the largest change in a case’s peak raw support jump is 1.909 mm. At 7256 and 7324 the nominal changes in the pause foot height are below 0.001 mm. In this receipt cart gaps cap at one metre, so the cart delta against the uncapped garden record reflects truncation. All 54 buyer records reproduce exactly. All 2,766 seller circuits meet the same operational limits. The continuous clock advances through 2,131,595 controller ticks, with 2,088,232 seller ticks and 782,180 seller frames in the entrance windows. [Plot](evidence/sandal-motion-gates.mjs).

The largest support jump is 199.500 mm at 5492. Arrival reaches 39.9991 mm, hold 28.3915 mm and finish 39.9904 mm. The largest support-ring disagreement at the upper stop is 66.017 mm. Minimum clearances in the original projections are 18.62 mm for the torso, 4.69 mm for the lower body outside the flight, 271.05 mm for the parcel and 189.03 mm for planting. Including the stairs, the full lower cylinder still overlaps by up to 348.71 mm. The 76.06 mm kerb discrepancy at 1966 is unchanged. The [Koile experiment](STAIR-FOOT-20261219.md) also distinguishes controller grounding from visible limb movement.

## Rehearsal on the generated surfaces

The [planner](evidence/sandal-motion-steps.mjs) looks ahead on each recorded leg. It counts translation and rotation, splits the line where central support changes by more than 75 mm, places an anchor on each interval and subdivides longer or sharply turning intervals. It aims for 390 mm spacing. A short tread can require a different yaw or leave part of a foot unsupported. The test still reports these cases. The full-speed study keeps the recorded player orientation and motions through the stop, departure and return. A separate slower replay interpolates measured positions by distance and yaw. Its different elapsed time cannot inherit clearance from moving traffic.

For each landing, the search uses a nominal 113 mm stance each side, up to 42 mm lateral and 110 mm fore-aft adjustment, and a set of yaw variants through 65°. It fits a rigid plane through 18 underside perimeter samples and three interior points on the generated terrain and indexed faces. When a step interrupts the plane it prefers a level fit. It scores height relative to the central support, bearing, heel and forefoot, overhang and displacement. Swing lift uses a smooth envelope of 29 sampled cross sections along the moving outline. Planting is fixed in world space while the opposite foot swings, with double support between movements.

The [body calculation](evidence/sandal-motion-body.mjs) reads all 946 local leather vertices and retains 720 distinct positions. The two 268.19 mm soles are at different heights within the original model. On each sandal 52 distinct leather vertices project below the flat underside, by up to 18.871 mm. The main reading retains these vertices. A secondary reading seats only those protruding details flush against the sole in the test. Both keep the 75 mm limit. A separate contact check requires heel and forefoot samples within 8 mm of hard ground. It records the largest unsupported part of the planted perimeter independently.

Each leg uses the [local carrying study](evidence/quay-hands-rig.mjs) lengths of 446 and 434 mm with an 85 mm ankle, 94 mm hip offset and 12 mm reach reserve. Both hips follow a common height with anticipatory lowering, up to 18 mm lateral transfer that reduces near the buyer and a 720 mm/s vertical target limit. A two-link solve bends the knee forward. The trial leaves the upper animation on its original turn and phase. It tests the translated upper body as an envelope, so it cannot measure the breathing, leaning or hand motion of individual vertices. Lower skin follows the fitted feet, shins and thighs with joint blends. A weighted approximation tests the actual tailored garment near the hem. Its folds, the concealed thigh seam, skin against cloth and contact with hands remain open. No vertices of the local scan are redistributed.

The first fit had 105 mm half stance and searched up to 26 mm laterally. It used the bearing outline alone. In the revised fit a separate outline samples 36 support directions over the lower skin and leather, 6 mm beyond the farthest point in each direction. It discourages landing beside a protruding edge, penalises contact with the other shoe and adds a 30 mm outward arc to the swing. The underside points still supply the bearing evidence. At reduced speed the model resamples each planned motion at the original 30, 60 or 90 Hz, with at least 530 ms per swing interval and two seconds of double stance. It allows more time for longer moves, rotations and high predicted ankle speed. The movement can use future samples and has no live input response.

The [audit](evidence/sandal-motion-audit.mjs) separates depth, support, sliding, maximum leg extension, joint bend, foot yaw, ankle speed and cadence. A possible shoe overlap uses projected outlines with centres less than 100 mm apart vertically. This is a conservative warning. Static balance uses the hull of measured support samples around the player centre and a hypothetical forward load at 20% of body mass, 365 mm out. It does not model momentum or validate a grip. A 2.5 steps/s cadence, 3.5 m/s ankle speed, 180°/s yaw, 60° foot twist and 120° knee flexion serve as explicit design screens, with no claim about historical or clinical limits.

## A miss at touchdown

![The six missed landings on the reviewer's paths](visuals/sandal-motion-edge-20261219.png)

The [witness replay](evidence/sandal-motion-witness.mjs) reproduced the independent [48 trials](evidence/yard-reader-access-seller.json) at 45, 72 and 120 Hz, both starts. It matched every original leather and skin minimum, torso and lower gap, parcel and planting witness. At 8414 shift the stop by (+a, −a) and the bend by (−a, −a) millimetres. At 7324 shift both by (+a, −a). Use 0, 48, 50 and 55 for a. The 55 mm cases deliberately exceed the original 50 mm square.

At **8414** from the display, nominal 72 Hz tick 548, the original gap is −356.868 mm. At **7324** from the door, 50 mm shift at 120 Hz, it is −154.129 mm before the first update and −154.015 mm on tick 1. The revised placements give −18.871 mm on both marked ticks. At the latter start the revised underside gaps are within 0.03 mm of zero, even though a projecting leather detail remains below the surface.

The [dense comparison](evidence/sandal-motion-witness-20261219.json) examines all 819 swings with their central support in the window. Each fit has 197,379 samples including both ends. Six trips on the first fit exceed 75 mm. The deepest point each time occurs at touchdown. At 8414 from the display, 55 mm shift, 72 Hz tick 527, vertex 138 reaches 129.582 mm below four-step face 130. At 7324 from the door, 55 mm shift, 45 Hz tick 15, vertex 673 reaches 87.890 mm below two-step instance 82 face 70. Vertices 138, 151 and 673 lie along a strip about 47 mm ahead of the centre. These points lie farther to the side than the nearest part of the sole perimeter. [Plot](evidence/sandal-motion-edge.mjs).

On the revised search the worst raw depth falls to 18.903 mm. The alternative flush reading stays within 0.296 mm below the surface. No trial crosses 75 mm in this retest. The unchanged clock still demands up to 17.49 m/s at the ankle and shows adjacent planted poses with a changed foot position on eight trips. At reduced speed those jumps disappear, with peak ankle speed 3.05 m/s. Three of 24 slower returns at 8414 still show overlapping foot outlines, up to 63.04 mm, and relative foot yaw reaches 73.15°. The 7324 check detects no outline overlap but the planted gap approaches 73 mm. This leaves little tolerance for an intermediate trajectory.

## The unchanged routes and the cost of slowing down

![Two planted feet and a trace through the worst nominal tick](visuals/sandal-motion-scene-20261219.png)

The [nominal comparison](evidence/sandal-motion-nominal-20261219.json) holds the recorded camera, visibility, actor, route, movement and traffic clock fixed for the direct comparison. The [full garden schedule](evidence/shop-clearance-garden-20261219.json) differs from the shorter prior [player schedule](evidence/shop-clearance-after-20261219.json). Resting sway uses the traffic clock, so even a matching step can give a slightly different depth. At 1966 the same tick now gives 384.93 mm below stone against 383.17 mm previously. The [diagram](evidence/sandal-motion-scene.mjs) separates the earlier marker from the matched traces.

The original player equations put visible leather over 75 mm below stone on 42 of 54 returns. Including hidden poses, it exceeds the threshold on 2,396 of 14,577 frames. The placement trial with unchanged timing reduces these to zero. The worst depth with the original leather retained is still 20.64 mm. At the marked tick both soles bear, one tread apart. The timeline title about bringing the sandals above the stone refers to reducing the depth below 75 mm. The leather still cuts the surface. Even the separate flush estimate reaches 15.35 mm below ground at 3570.

| Screen across the 54 nominal returns | Recorded timing | Slower replay |
| --- | ---: | ---: |
| Doorway frames | 14,577 | 39,432 |
| Returns with leather over 75 mm below stone | 0 | 0 |
| Returns missing heel or forefoot bearing on a plant | 2 | 2 |
| Returns with adjacent fixed poses at different foot positions | 18 | 0 |
| Returns with projected shoe overlap | 9 | 10 |
| Returns with a height difference above 200 mm between neighbouring foot targets | 6 | 6 |
| Returns with foot yaw over 60° relative to the body | 10 | 11 |
| Returns with knee flexion over 120° | 6 | 0 |
| Returns with upper-body projection into solid faces | 24 | 2 |
| Returns with some hem below the surface | 22 | 6 |
| Peak ankle speed | 15.54 m/s | 3.04 m/s |
| Peak change of body yaw | 2,099.73°/s | 156.08°/s |
| Maximum downward change of the hip from the original pose | 322.93 mm | 207.02 mm |

In both schedules at least one foot is in stance on every tested tick. The longest hip-to-ankle distance is 868 mm. Independent rays repeat the lowest raw leather height to within 0.001 mm on every nominal frame. The average time within the measurement windows grows from 4.50 to 12.19 s per circuit. This includes repeated directions and the hold where it falls in the window. The peak cadence in 849 consecutive intervals falls to 1.96 steps/s. The ordinary controller phase crosses 313 sound markers in these windows. The trial detects 970 landing transitions at the original sampling rate, so existing footstep audio needs a separate event clock if the trial is adopted.

The slower condition removes the collapsed swings. The original schedule occasionally steps from one planted pose straight to the next between samples, including a 245.26 mm change at 747. The alternative still shows a skin point 65.65 mm below a face at 3570, 60 Hz door first, and an outline overlap of 85.96 mm at the same entrance from the door, 90 Hz. Its deepest hem is 79.24 mm below at 5492, display first, 60 Hz replay tick 994. At 8414 the translated torso cylinder reaches 31.09 mm into solid geometry, display first, 90 Hz replay tick 1,784. This projected volume cannot identify the shoulder or show whether it clips on screen.

The largest change between adjacent planned foot heights is 202.30 mm at 5492, distinct from 199.50 mm under the original controller. This includes the bevel under the shoe. At 1966 three further trials also exceed 200 mm between planned contacts. At 7324 the largest gap across the planted perimeter is 73.00 mm. Those two kinds of failure require different remedies.

The upper-body and load checks in the [replay](evidence/sandal-motion-replay.mjs) use the original 420 mm torso radius from 450 to 1,720 mm, translated with the common pelvis. They keep the buyer fixed. The parcel is tested along both the control yaw and the avatar yaw. On the slower nominal trajectories the minimum buyer gap is 10.55 mm and the minimum rigid parcel gap is 51.89 mm when following the avatar. No parcel or buyer projection fails. The smallest static support margin on the slowed trajectory is 43.57 mm at 7324. This test does not address dynamic balance, grip, cloth response or permission to enter.

## Perturbing stop, bend and approach

![Warnings on the shifted approaches](visuals/sandal-motion-map-20261219.png)

The [shifted replay](evidence/sandal-motion-grid-20261219.json) uses the same 461 waypoint sets as the [controller record](evidence/sandal-motion-tracks-20261219.json), with six trajectories per set. They include the nine unchanged paths. In each offset triple the first item selects the waypoint, followed by the two local millimetre shifts. The [path builder](evidence/shop-clearance-lines.mjs) defines the axes. The [plot](evidence/sandal-motion-map.mjs) counts returns with a warning. Several warnings can apply to the same return.

All trial frames in the entrance window use both fitted legs, the raw leather, the bearing outline, the pair test and the gait clock. The entrance window covers local depth −0.70 m to the larger of 1 m and the flight run plus 0.65 m, within half the entrance width plus 0.58 m of centre. The complete circuit is still used for computing steps. On the slower clock a new frame inherits the window, visibility and carrying state of the earlier of its two bracketing recorded ticks. The traffic simulation does not advance in the slower replay.

The [sampling change](evidence/sandal-motion-grid.mjs) follows an aborted run at 901. One short visit missed every integral second, leaving no independent ray to compare. The replacement process repeated the entire grid, including the first in-window frame, each integral second that falls inside and any raw defect over 75 mm. These are also the frames for the skin, cloth, buyer, torso and parcel calculations on this grid. Exit and re-entry within a second can still be missed. The full-centre comparison above retains all frames.

Of 2,766 returns, 2,392 have a visible depth above 75 mm in the original actor equations. This includes 94 of 318 at 7324 and none of the 150 at 901. The deepest original point is 402.91 mm below at 5492 with third point (−50, +50) mm, display first, 60 Hz tick 383. The placement study at the same timing leaves three affected returns. The slower trial has five. The six rate and start combinations each cover 461 returns.

| Rate and start | Original depth failures | Trial at original time | Trial at slower time | Overlapping outlines at slower time | Missed heel or forefoot bearing |
| --- | ---: | ---: | ---: | ---: | ---: |
| 30 Hz door | 407 | 0 | 0 | 109 | 16 |
| 30 Hz display | 391 | 0 | 1 | 103 | 9 |
| 60 Hz door | 403 | 0 | 0 | 110 | 19 |
| 60 Hz display | 394 | 1 | 2 | 165 | 12 |
| 90 Hz door | 405 | 1 | 1 | 107 | 15 |
| 90 Hz display | 392 | 1 | 1 | 145 | 8 |

At full speed 52 frames retain a deep contact out of 782,180. At reduced speed the number grows to 127 of 2,130,063. The count of returns with a discontinuity between planted positions falls from 926 to zero. Peak ankle speed falls from 21.04 to 3.05 m/s. The greater number of samples exposes brief misses. The ray comparisons cover 14,776 and 37,731 frames respectively. All differences are below 0.001 mm. Skin, hem and torso results for the shifted set are lower bounds on the number of failures.

The strongest objections for review are distinct.

- **3570, case 39.** Shift stop (+50, +50) mm and bend (−50, +50) mm. Start at the door at 90 Hz. At tick 444, slower tick 1,112, vertex 53 is **101.378 mm below** three-step face 171 at X −181.94619, Z −350.18366. Lowering the protruding leather details flush has the same reading. At case 54, third point (0, +50) mm, door first, the slowed skin approximation reaches 101.23 mm below at 90 Hz tick 450.
- **5492, cases 39 and 49.** The same 39 offsets as above and their (+49, +48), (−48, +49) mm neighbours produce a **199.50 mm unsupported gap** across the planted footprint, display first at 60 and 90 Hz. Case 54 has 204.54 mm between adjacent planned targets at 30 Hz from the door. At both speeds 204 returns here and 141 at 1966 exceed 200 mm between targets. The controller still meets the original grade check.
- **7324, cases 7 and 44.** The (−50, +50) mm stop at 30 Hz from the display permits a relative foot rotation of **176.56°** on slower tick 709. Reject this pose on anatomical grounds. At 90 Hz from the display, stop (0, +50) mm and bend (0, −50) mm, the support hull at rest misses the centre by 12.84 mm and the hypothetical forward load by 46.70 mm. All 79 missing heel or forefoot bearings occur at this entrance. Cases 4 and 47 also have 76.08 and 75.61 mm gaps across the sole at 60 Hz from the display.

There are 25 static support warnings without load and 14 with the assumed forward load. Moving the centre forward can either help or hurt, depending on which edge is nearest. At reduced speed, 16 sampled returns at 8414 put the torso envelope through a face, by up to 41.66 mm on case 18. The held parcel following body yaw clips in four slower returns, by 15.90 mm at 5492 case 31, 30 Hz from the display on replay tick 630. The nominal trials alone missed that issue.

## Turning with a different lead foot

![Warnings on each turn before and after anticipating the support interval](visuals/sandal-motion-pivot-20261219.png)

The [turn experiment](evidence/sandal-motion-turn.mjs) tests both lead choices separately for each leg of the errand. It estimates the full range of body yaw while the foot will have to stay still. The fitter penalises extreme twist and adjacent heights above 199.8 mm. Before deciding which foot to move first it checks three intermediate positions for potential shoe conflicts. The moving foot arcs toward its own side of the body, at most 130 mm from its straight path. The recorded yaw, turn time, hip and knee constraints and all independent screens are unchanged. The calculation takes place offline with advance knowledge of the intended route.

The [comparison](evidence/sandal-motion-turn-20261219.json) repeats only the 54 unshifted returns. The [warning definitions](evidence/sandal-motion-screen.mjs) on the [plot](evidence/sandal-motion-pivot.mjs) require every sampled frame to have a body and ray check. A green marker indicates no warning under those specific tests. It says nothing about untested contact between samples, dynamic balance, historical use or passage through the building. The 20% load and static hull apply at rest where the hold falls within the entrance window.

At the recorded speed neither search clears every movement check on any of the 54 returns. At reduced speed the second approach retains all 24 previously unflagged returns and adds 11, reaching **35 of 54**. The 39,601 slower frames take 661.07 s in aggregate. Maximum leg reach stays 868 mm and flexion stays below 105°. Maximum planned height change is now 199.84 mm, leaving only 0.16 mm. The number of possible outline conflicts falls from ten returns to one, at 3570 from the door at 30 Hz, 8.30 mm on replay tick 49. That return also loses forefoot or heel support. The trial’s original leather still extends as much as 20.64 mm below the mesh. Its flush estimate reaches 4.45 mm below, its skin estimate 1.62 mm.

The result is uneven. At 702 all six returns exceed 60° relative foot yaw. At 5492 all six hems touch or cross ground, increasing the total from six to seven affected returns over all sites. Both 90 Hz returns at 8414 still have a torso projection warning. At 7324 the 60 Hz display departure exchanges an outline conflict for a yaw warning. The unshifted 747, 901 and 7256 trials have no flagged condition at the lower speed. The second search has no full shifted comparison.

## How much space a transfer of weight could need

![Transfer of weight on the same measured steps](visuals/sandal-motion-weight-20261219.png)

The [sensitivity study](evidence/sandal-motion-balance.mjs) uses the first 54 slower trajectories, before the change of lead foot. Its [point-mass calculation](evidence/sandal-motion-support.mjs) assumes no change in angular momentum, a level support plane and a constant height h. If the measured horizontal position is X and the centre of pressure is P, the horizontal force has slope (X − P) / h relative to the vertical. With vertical acceleration set to zero this gives P = X − (h / 9.81) X″. A load shifts X forward by 365 × 0.2 / 1.2 = 60.8 mm on frames marked as carrying.

In the earlier movement, estimate X″ from the recorded pelvis centre with samples roughly 75 ms either side. The two neighbours must be on the same single support with no change of load. Project P into the convex hull of stance points within 8 mm of the surface. The [diagram](evidence/sandal-motion-weight.mjs) counts the fraction outside the hull among eligible frames. It excludes double stance. The measured legs and feet are unchanged.

For a second estimate choose P at the mean of the contact points on the supporting foot, equally weighting both feet during double stance. Solve the same relation in reverse at the actual replay cadence by tridiagonal elimination. The endpoints and stationary hold are fixed. A footprint with no bearing sample uses the shoe centre as a boundary estimate and is counted in the window. Translate both hips equally in plan to realise that mass position, keeping the existing ankles and pelvis height. Report any demand above 880 mm as a reach warning. Check translated torso, buyer and carried parcel projections again for a height of 0.9 m and the heavier load. This test follows avatar yaw and samples parcel positions at each frame. It lacks the separate sweep between frames.

The [results](evidence/sandal-motion-balance-20261219.json) show that the 18 mm lateral sway assumption does little to resolve transfer. Of 23,132 eligible single-support frames, 15,514 require pressure beyond the hull in the unladen approximation. With the 20% load the count is 16,338. Another 11 samples have too few points for a polygon. Using a height of 0.8 or 1.0 m changes the loaded count to 16,619 or 16,454.

Aiming for the mean support point in the loaded 0.9 m case implies a mean horizontal shift of 45.46 mm, reaching 220.32 mm at 1966. At the old pelvis height 51 of the 54 returns would require more than 880 mm of leg reach, up to 897.95 mm. At 8414 the shifted torso projects 62.78 mm into a face, display first, 60 Hz tick 1,790. At 702 the body overlaps the buyer by 10.82 mm, door first, 30 Hz tick 247. The projected parcel stays at least 58.39 mm clear. Without load, six returns exceed the reach limit.

These estimates can expose an incompatibility in a proposed motion. They cannot establish a fall or the minimum correction needed. The midpoint assumption ignores usable width on each sole, heel-to-toe travel, forces on different treads, momentum of arms and legs, vertical acceleration, load pickup, trunk lean and active shortening at the hips. A credible next pass should solve pelvis height and load position together with the pressure path, then repeat the rigid reach and buyer limits.

## The contacts on three-step face 171

![Three searches on the five failed returns](visuals/sandal-motion-strip-20261219.png)

The [focused replay](evidence/sandal-motion-face.mjs) repeats all five failures identified by the shifted comparison. It keeps every earlier adverse result. Each search tests both clocks with full skin, garment, leg and upper-body coverage. The [diagram](evidence/sandal-motion-strip.mjs) uses an additional 241 positions on each swing whose central support lies within the window. The two clocks can sample the same motion at different fractions of a swing.

At 3570 the five affected cases span 112 swings and 26,992 dense samples per search. Vertex 488 is on the sole plane in cases 19, 31 and 37. At 19 and 31, sample 37 of 240 intervals, that edge drops 87.19 and 87.02 mm below the stair. At case 37 it drops 82.52 mm at sample 41. Cases 39 and 60 concern a planted foot. Vertices 53 and 812 sit 10.43 and 17.52 mm above the sole in the undeformed local shoe. At 39, vertex 53 lies directly above a bearing point in these coordinates. On a tilted foot it can cross the edge while the bearing point stays clear.

The second search uses all 360 distinct leather points per foot projected down onto the trial sole, with 113 profile positions per swing. The third also includes the actual three-dimensional leather and low skin, through 137 mm from the model origin, before ankle blending. It uses 337 profile positions. Only the ground query and the number of positions change. The heel and forefoot checks, body and leg assumptions, support limits, directions and routes stay in place. These searches vary more than one factor, so they give no causal split between the benefit of each added point and the finer timing.

In the [five return records](evidence/sandal-motion-face-20261219.json) the dense count deeper than 75 mm drops from 39 samples to 11 and finally to zero. Cases 37 and 39 still fail after the second search. On the last search all five have a worst depth below 18.92 mm across both schedules and the dense comparison. **The altered placements have costs.** Cases 31 and 60 now lack heel or forefoot bearing on a plant and leave up to 146.84 mm under a sole. Four of the five slower returns have projected outline conflicts, up to 56.25 mm at case 39. Three have twist above 60°. This targeted check does not validate a combined solver or the remaining 2,761 paths. Its search cost was not assessed in the game.

## What to repeat independently

For yard-reader, begin with the original shifted failures at 3570, the unsupported edge at 5492 and the loaded pause and extreme rotation at 7324. Vary the turn timing and the millimetre offsets on both sides of each witness. Vary the bearing height, hand position and direction of transfer. Keep the level control at 901, knees, upper body, original cylinder comparisons, cart clock, planting, iron, socle, kerb and marble controls. Test a sustained stop and the first stationary pose before key input. Distinguish an enabled third-person group from a visible pixel. The study has no occlusion test.

The motion work is a proposal for a slower stair gait. A live change would need contact events shared between animation and sound, stable support switching without advance access to the entire trip, separate turn and idle handling, and an answer for stopping mid-step. Recheck the full controller and traffic clock at any changed speed. Check both architectural and inhabited movement in matched Chrome views at 1:1, with frame times, camera, wind, garment, buyer and load. This private replay has no live capture, frame budget measurement, integrated crowd or visual verdict. It does not open a shop or establish historical access.

## Serial replay and provenance

Run from checkout 63e5d22 with Node 25.1.0, the local player scan, terrain and existing study receipts. This is an offline replay with a new process for each cart clock. No CPU timing or rendering claim follows from the programmed sample rates. The private recordings use about 211 MB and contain controller values. The [rig tests](evidence/sandal-motion-rig.test.mjs) exercise the leather defect, slope fit, two-riser flight, turn and rest. [Receipt tests](evidence/sandal-motion-check.test.mjs) check input hashes, original thresholds, additional rates, ray comparisons and retained failures.

~~~sh
set -eo pipefail
export UV_THREADPOOL_SIZE=1
export SANDAL_SCRATCH=$(mktemp -d /tmp/sandal-motion-XXXXXX)
e=docs/coordination/evidence
r=$e/sandal-motion
v=docs/coordination/visuals/sandal-motion
run_sandal_motion() {
  node --single-threaded --v8-pool-size=1 --max-old-space-size=2048 \
    --import=./$e/provision-porch-load.mjs --import=./$e/stall-bank-load.mjs \
    --import=./$e/landing-garden-load.mjs --import=./$e/buyer-stair-load.mjs \
    --import=./$e/shop-clearance-load.mjs --import=./$e/shop-clearance-marble.mjs \
    "$r-$1.mjs" --carts
}
run_sandal_motion track > "$SANDAL_SCRATCH/tracks.json"
cmp "$SANDAL_SCRATCH/tracks.json" "$r-tracks-20261219.json"
run_sandal_motion witness | cmp - "$r-witness-20261219.json"
SANDAL_MODE=nominal run_sandal_motion replay | cmp - "$r-nominal-20261219.json"
SANDAL_MODE=grid run_sandal_motion grid | cmp - "$r-grid-20261219.json"
SANDAL_MODE=nominal run_sandal_motion turn | cmp - "$r-turn-20261219.json"
run_sandal_motion balance | cmp - "$r-balance-20261219.json"
run_sandal_motion face | cmp - "$r-face-20261219.json"
SANDAL_UNIT=1 node --single-threaded --test --test-concurrency=1 "$r-turn.mjs"
for diagram in cut gates edge scene map pivot weight strip
do
  node "$r-$diagram.mjs" | rsvg-convert | cmp - "$v-$diagram-20261219.png"
done
node --single-threaded --test --test-concurrency=1 --test-skip-pattern='concurrent processes' \
 "$r-rig.test.mjs" "$r-check.test.mjs" "$e"/{shop-clearance,landing-garden,buyer-stair,buyer-turn}-check.test.mjs \
 test/{gait,gl-citizen-motion,threshold-crafts,merchant-frontage,athens-board,athens-timeline}.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
~~~

SHA-256 prefixes for the recorded inputs and results follow. The evidence files retain complete source hashes. The controller is 0acd3ae9ed21, camera f82691dd0cee, WebGL animation 6de9a7429335, crowd ground queries e6306cfae6c2 and portrait f6cd18e3a396. On-disk neighbourhood and frontage sources are a5b6b12f15f5 and 70c5bc9a855a. Effective staircase and garden overlays are 1bd62f01a72a and a5d618062c12.

| Record | SHA-256 prefix |
| --- | --- |
| Controller and recording digests | ebdfe6c59c05 |
| Additional rates | cdd2cfe876a2 |
| Nominal comparison | 88459ef2679e |
| Grid comparison | 7f8e00ae6fc5 |
| Turn comparison | 543c6acb3a5d |
| Load sensitivity | edc25184115a |
| Face 171 follow-up | d8aec13c1772 |

The 78 selected receipt, motion, service, display and coordination tests passed. Six additional rig tests under the alternative turn search passed. The concurrent-process timeline case was excluded to keep the run serial. The eight diagrams use [shared drawing code](evidence/sandal-motion-ink.mjs). The outputs are private-study measurements, with no renderer or capture changes.

All eight diagrams regenerated byte for byte. Relative file links, the ten receipt checks including the focused results, both project checks and source whitespace were verified before posting the report. Independent neighbourhood review remains with yard-reader through topography.
