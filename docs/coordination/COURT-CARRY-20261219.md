# Carrying through the two narrow approaches in House C

19 December 2026 UTC · court-carry for topography · [services](Board.html#services) · R-0039 · for independent neighbourhood review by yard-reader

**Movement trial only.** With the same vessel, turning before the C4 posts removes the earlier +15° elbow strike. At C9 an articulated carrier gets the complete folded stack over the 314 mm rise and onto the bench in the isolated model. Three limits remain important for review. The carrier has to look before turning away, the cloth needs contact farther forward than the two wrist points, and even the last trial loses full foot support at a 46 mm longitudinal error. The installed house stays closed.

[Jar and first turn](#do-the-turning-on-the-clay) · [C9 support](#put-the-full-sole-on-the-flat) · [Sight](#look-before-turning-away) · [Grip](#can-the-hands-hold-the-stack-level) · [Reader’s offsets](#retain-the-four-independent-misses) · [Replay](#replay-and-review-request)

## First reproduce the two failures

![Elbow at C4 and smoothed ground height at C9](visuals/court-carry-baseline-20261219.png)

The [independent return](YARD-READER-MOTION-20261219.md), [room study](ROOM-LOOM-20261219.md) and bench receipts reproduced byte for byte. All local coordinates are metres from the fitted northwest corner of House C, world (−474.5, 74.550254, −205), yaw −0.49. The first test uses the [proposed C4 corner](COURT-TURN-20261219.md) with [experimental soil relief](YARD-GRADE-20261219.md). The second uses the unmodified C9 opening and grade. These are separate experiments. Neither changes a building, registration, street closure, ground sampler or field.

**C4.** Move the jar diagonally. At +14° the upper-arm bound overlaps by 0.559 mm but the elbow sphere retains 2.787 mm. At +15° the sphere itself enters post triangle 2465 by 0.395 mm, at sample 297 of the inbound movement with an 85 mm half stance. Both neighbouring half stances of 80 and 90 mm fail too. The straight, full route through C5 has another limit. Increasing the mass of the carried load from 12% to 12.5% of the person moves the estimated pressure margin from +0.378 to −0.768 mm.

**C9.** At X 7.87 the court is +4.16 mm and the sill +318 mm. On [the private controller line](evidence/room-loom-site.mjs) the follow motion in [walker_controller](../../src/core/walker_controller.js) closes a fraction 1 − exp(−20 Δt) of the vertical difference per grounded frame. The 313.84 mm rise spans the outer arris. [Instrumenting the actual run](evidence/court-carry-baseline.mjs) shows that the 278.699 mm maximum is at subdivision 3 of 12 in frame 63, Z 10.0991. The support ray reads +305.100 mm and the interpolated foot reference reads +26.401 mm. At the frame end it reads +93.124 mm against +318.000 mm. The return visits Z 10.097733 in frame 511 with the reverse problem. See the [trace and input hashes](evidence/court-carry-baseline.json).

| Clock | Maximum depth at frame end | Depth including subdivisions | Maximum height above support at frame end | Height including subdivisions |
| --- | ---: | ---: | ---: | ---: |
| 30 Hz | 161.13 mm | 208.21 mm | 161.13 mm | 260.39 mm |
| 60 Hz | 224.88 mm | 278.70 mm | 224.87 mm | 254.52 mm |
| 90 Hz | 242.44 mm | 248.15 mm | 251.27 mm | 251.27 mm |

The exponential rule reproduces all end heights within 0.001 mm. Keeping one height for both feet fails whenever they need separate supports. Raising the camera or changing the interpolator alone would leave the missing stepping motion unresolved.

## Do the turning on the clay

![Two elbow paths at the installed post dimensions in the candidate corner](visuals/court-carry-jar-20261219.png)

[Replay](evidence/court-carry-jar.mjs) the 48 combinations of angle, direction and stance with the same arms, legs, vessel and post geometry as [court-sole](COURT-SOLE-20261219.md). The original endpoints, stagger and bearings are fixed on both sides. Begin the turn at Z 2.67 or 1.10, take turns of at most 16°, step towards X 15.09 in increments up to 146 mm with the nearer foot first and close the other foot after each. Cross squarely, bringing the second foot up onto each level. Reverse the adjustments on the far side.

Moving the hip target 56 mm behind the planted sole centre and 74 mm towards the planted side from the centreline helped the pressure estimate on the long route. It cost space at the posts. The last trial reduces that lateral target to 58 mm within 440 mm of the sill centre at Z 1.86, blending out to 74 mm by 680 mm. These are targets before the existing balance adjustment. In the plan the dotted line connects the paired foot stations and coloured lines trace the two elbow centres. Each ring marks the limiting 48 mm radius elbow. Straight segments between consecutive centres were tested against the 88 nearby timber triangles. Other body checks retain the earlier sampling and bounds.

| Comparison | Clear at a load of 10% of body mass | Limiting observation |
| --- | ---: | --- |
| [Original approaches](evidence/court-carry-turn.json) | 19 / 48 | All three inbound +15° stances strike timber |
| Late redirection | 2 / 12 | Feet can overlap by 39.6 mm |
| Early turn, always left foot first | 6 / 12 | Feet can overlap by 51.9 mm |
| Early turn, nearer foot first, constant target | 48 / 48 | 34.0 mm minimum arm margin on axis |
| [Early turn, reduced sway at jambs](evidence/court-carry-reserve.json) | 48 / 48 | 49.5 mm elbow, 46.2 mm arm, 7.97 mm pressure margin |
| Same, X shifted ±25 or ±40 mm at ±15° and ±17° | 32 / 32 | At ±40 mm only 6.2 mm arm margin remains |
| Same, X shifted ±60 mm | 0 / 16 | Elbow intersects by up to 10.5 mm |

The [long route](evidence/court-carry-round.json) joins the C5 crossing to the oblique approach and comes back through both openings under load. With the final targets both leads and both signs at 15° also clear the complete return at 60 Hz on axis and 40 mm to either side. The +15° centred trip was repeated at 30 and 120 Hz. The smallest estimated pressure margin on those 14 trips is 12.97 mm at 10%, 9.45 mm at 12.5% and 3.69 mm at 15%. At 20% it goes negative. A 36 mm longitudinal shift in the constant-target trial loses support. The pressure estimate uses the earlier lumped masses, with no free torque, grip or slip solution. This is a deliberately slow movement in a private test of the C4 corner and soil correction. It grants no access to the 840 mm controller and leaves the street entrances closed.

## Carry to the bench and back

![Three sections from the articulated C9 test, showing the lifted sole, heel pivot and contact with the trial bench](visuals/court-carry-profile-20261219.png)

**First attempt.** Set the wrist contacts on the two sides of the [room-loom stack](ROOM-LOOM-20261219.md) and walk straight across. Carrying level with the pelvis lets the knee enter the rectangular load bound by 30.7 mm. Raising the cloth 115 mm frees the knee but the elbow sphere intersects timber by 40.1 mm. The shin bound overlaps the stone by 22.4 mm. On the forward descent the smaller angle between shin and foot axes is only 7.7°. The [controls](evidence/court-carry-contrast.json) retain that movement.

**Second attempt.** The [articulated carrier](evidence/court-carry-body.mjs) now plants a 110 × 250 mm sole at Z 9.860, 10.264, 10.554 and 10.853. The first and last are on clay. The middle two are on the unchanged sill with a short intermediate step. Lift the foot vertically, cross 55 mm above the higher landing and lower it there. Keep the other foot planted. When moving weight across the high rise, let the rear heel rise up to 0.67 rad about the forward 40 mm of sole. The other foot is already on the stone. The torso leans forward up to 0.44 rad at this rise and 0.58 rad at the smaller 78 mm drop. The cloth lifts 85 mm above the pelvis. Turn the elbows down to 1.285 rad near the posts. Close the trailing foot after each step. Stop in C9, turn, take two more steps towards the bench and bend the knees. Lower the ties to the boards and lift again without letting go. Return with the original load, backing down the sill with the same body orientation as on ascent.

**What this changes.** [Check the movement](evidence/court-carry-cloth.mjs) against the [actual meshes](evidence/court-carry-room.mjs). At 60 Hz the full 104-step trip takes about 175 seconds, including slow transfers. This is a cautious test sequence. A plausible pace for daily use, visibility while backing down, voluntary balance and a sustainable grip are open questions.

| Limiting measurement on this centred trip | Result |
| --- | ---: |
| Padded arm bound to timber | 43.31 mm |
| Knee sphere to folded cloth bound | 56.32 mm |
| Shin bound to nearest surface | 38.91 mm |
| Head sphere below the lintel while crossing | 225.47 mm |
| Leg extension remaining / shoulder-to-hand reach remaining | 9.58 / 35.36 mm |
| Minimum knee angle / minimum angle between foot and shin axes | 60.75° / 56.69° |
| Minimum pressure margin with a 10% load | 9.46 mm |
| On the bench, estimated pressure margin with and without the load | 31.16 / 92.77 mm |
| Lowest shoe above actual modeled terrain under the building | 338.49 mm |

The trial uses 425 and 432 mm leg segments, 320 and 310 mm arm segments, 320 mm between shoulders, 45 mm arm radius and the existing nine cloth and tie solids. The stack spans 490.001 × 276.051 × 181.999 mm. The two local palm rays stay tangent within 0.02 mm of the required 45 mm. The package bound includes the ties. The lowest 24 vertices meet the boards. There is only 10 mm of end margin. The deliberate 12 mm aiming errors to either side overhang the seat. Test proportions, mass fractions and joint angles describe this rig alone.

**Separate supports.** The [interval check](evidence/court-carry-intervals.mjs) interpolates each sole segment at eleven intermediate times per frame in the straight sill strip. Clip each projected sole against every overlapping upward surface triangle. Test plane differences at all clipped vertices and count the matching area within 0.001 mm. Check the terrain triangles separately. The central 60 Hz return has 87,868 planted patches and 39,204 moving patches between frames, all planted area supported and no penetration. The lowest moving sole straddling either edge clears it by 54.77 mm. Replacing lift, travel and descent by an eased diagonal with a 55 mm arc produces **166.24 mm penetration**. Keeping both soles flat through every transfer instead drives the minimum shin-to-foot angle down to 36.85°. Walking forward on the return reaches 20.22° even with the altered posture.

[Eight complete timing trials](evidence/court-carry-return.json) with either leading foot at 30, 60, 90 and 120 Hz agree on full sole contact and the 54.77 mm edge margin. The estimated pressure margin stays positive at each tested load between 5% and 15% of body mass. At 20% it fails. Applying the chosen weight shifts to a zero load for the entire trip also fails. The branch toward the trial loom at X 7.22 is a separate trip. The 840 mm controller remains blocked at every installed probe. This movement does not change its smoothing or collision.

**Close limits.** A [40 mm lateral shift](evidence/court-carry-shift.json) leaves 3.4 mm at the padded forearm. At 45 mm this conservative bound touches while the elbow sphere itself still clears. At 60 mm the sphere enters the post. A 20 mm shift towards the room loses part of the supporting toe at the inside bevel. A 30 mm shift the other way cuts into stone. Moving all stations together also spoils the approach to the bench. The next comparison isolates the sill from the bench and tests the actual arm radius.

## Put the full sole on the flat

![Three changes of station around the C9 bevel, with a separate transverse check](visuals/court-carry-margin-20261219.png)

The stone extends from Z 10.098 to 10.702 but only **10.112 to 10.688 is flat**. The toe had 9 mm to spare by the inside bevel. Leave the court approach at Z 9.860. Move the other three stations to Z 10.274, 10.526 and 10.864. This trades a little ankle room for 37 mm at each of the three limiting edges. At the inner drop increase forward lean from 0.58 to 0.615 rad, move the hip target back by 0.275 m per radian of lean and widen the knee direction from 0.40 to 0.48 units laterally for one unit forwards. The minimum angle between foot and shin axes is 55.58° in the 60 Hz centred trial. Neither a clinical range nor the behaviour of a game avatar follows from this angle.

[Revised checks](evidence/court-carry-sill.json) hold the bench approach fixed, tapering the longitudinal displacement out by Z 12.22. Both signs of 36 mm keep full contact. At either sign of 38 mm, the clipped area detects lost contact, even where the sole centre still rests on the correct surface. [All eight combinations](evidence/court-carry-combined.json) of ±36 mm longitudinally, ±40 mm laterally and either foot leading have full support and positive sampled bounds at a 10% load. The smallest padded forearm margin is 1.90 mm.

[The arm test](evidence/court-carry-margin.mjs) puts a rectangular prism around each timber post using all 56 nearby faces. Between frames the centreline of each straight arm segment lies inside the box of its four end positions under linear interpolation. Subdivide in time and along the arm, and subtract the actual 45 mm radius. This gives a **lower bound** on separation through the crossing. At ±45 mm laterally the bound is as low as 0.18 mm despite a negative padded-sphere estimate. Keep both observations. This is too small a margin for an access decision. At ±47 mm the elbow sphere itself intersects the timber triangles. The installed controller remains blocked in either case.

## Check the house around the movement

[Phase and sight tests](evidence/court-carry-phase.mjs) · [Results](evidence/court-carry-phase.json) · [Sequences](HOUSE-SEQUENCE-20261219.md) · [Water evidence](WATER-RIGHTS-20261219.md)

- The installed C graph agrees with the earlier access sequence. C2 leads directly to C9 and via C5 to C4. C12 has a separate street door. The C4 connection to D, the enlargement of C2 and the later well fittings stay out. No argument here assigns a water supply, loom, worker, daily duty or household composition to the house. The C9 room and threshold dimensions tested here are those of the game mesh. The approximately 22 m registration uncertainty is unchanged.
- Both street leaves stop all 72 test rays, and both colliders register. Plaster stops 606 rays through the north wall facing D. From the street none of 2,112 samples reaches the moving head or cloth centre past the C frontage. D retains its 201 clear passage probes and the private D5 blocker. Putting the comparison loom across the passage catches 68 samples. The alternative deeper C9 location still buries loom feet by 118–340 mm. Leave both controls adverse.
- The stationary test bench with the folded stack leaves the earlier direct-light counts, sky samples and play-area sight masks unchanged. The C9 loom face receives no direct sun in five samples of the day, with 9 of 4,096 upward rays open at the centre. The C2 alternative receives direct sun at all 35 points at 09:30 and noon, with 875 sky rays open. This comparison omits an occupied body. From the centre of the indoor work strip only 30 of 45 points on the proposed play lane are visible at either tested height. Keep carrying, work and play separate.
- A new issue appears when the person looks down. During the first high step, all **575** rays from the forward eye point to the centre and four corners of the next sole hit the folded cloth. On the backward step from the stone into the court all 575 marks are behind the eye plane. Structural sight from the room cannot resolve this.

## Look before turning away

![Eye rays above the sill and the centre and four corners of each foot position](visuals/court-carry-sight-20261219.png)

With the same package, [pause facing the landing](evidence/court-carry-look.mjs). Pull the cloth in 15 mm and lower it 160 mm with both feet down. The nearest trunk margin falls to 15.91 mm. Place a test eye 90 mm ahead of the head centre and 12 mm higher. Test a point 5 mm above each sole centre and four corners against the cloth triangles, stone, body and arm bounds. No visual field, visual acuity, lighting perception, head turn or attention is simulated.

One pause at Z 11.385 in C9 gives a preview of the lower landing on the centred line. A 36 mm shift towards the room hides both lower centres again. Lowering the stack 220 mm instead of 160 mm in [the reach control](evidence/court-carry-look.json) exceeds arm reach by 14.8 mm. Keep that failure.

| Three pauses, in order | What was clear at the middle of the pause |
| --- | --- |
| C2, Z 8.950, facing into C9 | Both centres on each of four rows, all twenty marks on the two upper rows |
| C9, Z 11.550, facing the court | All twenty upper marks. The nearer edge of the stone hides both lower court centres |
| C9, Z 11.042, still facing the court | Both lower court centres and four farther court corners. The cloth now hides much of the nearer upper stone |

The [three-pause trip](evidence/court-carry-triple.json) keeps the same sight to those target centres with either lead at 30, 60, 90 and 120 Hz and in the four combined shifts tested with the left lead. The 60 Hz central trip takes 12,755 poses or about 213 s, with 120 individual foot placements. The eye tests use the middle of each pause. Lowering and lifting the cloth again, taking eight 22.5° turns and backing down still leave the carrier unable to see the whole step during descent.

**Check the diagonal cargo.** During the extra turn an axis-aligned box enters the box of timber triangle 3242 by 7.14 mm. [Recheck the rotating load](evidence/court-carry-parcel.mjs) with the long and short axes of the upright package at both ends of each frame interval. Project the two endpoint boxes and each triangle onto those axes, X, Y and Z. Expand horizontally by the largest corner deviation from its chord during a linear change in yaw. Positive separation along even one axis suffices. The [sweep](evidence/court-carry-parcel.json) retains at least 50 mm for the full stack through this strip, including both lead feet under all four combined shifts. The earlier negative enclosing-box estimates remain in the records. Turning at Z 10.864 instead gives a real loss of sole support.

There are 99,946 planted and 39,182 moving patches between frames in the central sight trial. The same individual sole checks apply on every sampled pose, including the last turn. The body and full sole during the turn are sampled, with the extra eleven subdivisions per interval restricted to the straight sill strip. The 1,063 installed collision probes still deny the central trip. Across the complete set of sight trials the minimum pressure margins are 5.70 mm at 10% of body mass and only 0.49 mm at 12.5%. Some 15% trials now fail. The geometry and this simplified pressure estimate cannot establish an unassisted loaded descent.

## Can the hands hold the stack level?

![Plan of hand contact behind the centre and conditional inward forces at three assumed friction coefficients](visuals/court-carry-grip-20261219.png)

**The wrist points alone fail.** Both original contacts are 90 mm behind the centre. With only two frictional point contacts on that line, gravity pitches the stack away from the carrier. In the static case the unopposed moment is the weight of the package times 0.090 m. For the dynamic test, treating the hands as supporting all the weight, that residual stays nonzero at every sample. Keep the original wrist centres and add a possible area of hand contact.

The [grip study](evidence/court-carry-grip.mjs) uses a 10 mm radius pad on each side. Its centreline runs from 50 mm behind to 50 mm ahead of the stack centre at a height of 90 mm above the bottom. The pad joins the existing 45 mm palm sphere. The farthest point is 154.3 mm from the wrist. On each end of the actual stack, 303 rays in three rows find the same pair of broad faces within 0.004 mm of the required contact. The added pads clear the posts, knees and bench.

For a rigid, centred stack, estimate acceleration and change of yaw from consecutive poses. Apply opposite inward pressures and share vertical and forward forces between the ends so that the stack stays upright. The fore-and-aft point of application needed to cancel pitch is the contact height relative to the mass centre, times the ratio of forward to vertical force. Split the vertical forces to cancel roll and the forward forces to provide the turn. Require each tangential force to be no larger than the assumed friction coefficient times the inward force.

Across [twelve trials](evidence/court-carry-grip.json) the required line stays within 0.13 mm of the centre. Moving the mass centre 60 mm either way would put it outside the nominal pad even at rest. With a friction coefficient of 0.50 the model calls for a peak inward force per hand of 1.49 times the weight of the stack. The coefficient is an assumption. A 0.25 trial doubles the demand. There is no measurement here of a person's ability to supply it. This is a test of contact geometry and conditional force balance. Loose folds, actual finger and shoulder force, deformation, slip within the cloth and how the person lets go remain untested. The load remains in both hands during the bench pause.

## Retain the four independent misses

![Integer offsets preserving full support, and the independent abrupt changes of height](visuals/court-carry-reader-20261219.png)

The [next independent return](YARD-READER-DAILY-20261219.md) adds a sharper test. Its [original C9 run](evidence/yard-reader-daily-sill.json) repeats byte for byte. The smoothed controller still sinks 199.80, 263.33 and 277.42 mm at 45, 72 and 120 Hz. A second measurement reproduced every one of the 241 integer offsets from −120 to +120 mm at all four original stations, using 210 height samples per pair of soles. Relief is the difference between the highest and lowest samples. It is distinct from the penetration or unsupported area of an individual foot.

| Shift in Z | Height range under the affected pair, original stations | Smallest loaded patch supported during the old placement trial |
| --- | ---: | ---: |
| −42 mm | 314.77 mm | 94.0% |
| −41 mm | 14.00 mm | 94.4% |
| +40 mm | 13.00 mm | 67.5% |
| +41 mm | 78.00 mm | 65.0% |

[Keep all eight failed movements](evidence/court-carry-reader.json) with the two lead feet. The negative shifts lose heel contact at the first stone placement, the positive shifts lose part of the 40 mm toe patch at the second. The original centres allow full paired support from −27 through +27 mm. The 37 mm option above still misses the extreme test cases.

**Last placement trial.** [Set the four centres](evidence/court-carry-reader.mjs) at Z 9.860, 10.282, 10.518 and 10.872. Widen the knee direction to 0.55 lateral units per unit forward. The final viewing position moves to Z 11.046 with the revised approach. The upper foot placements are closer together. The steps onto and off the stone lengthen. The paired samples now retain full support from −45 to +45 mm. Dynamic trials at −46 and +46 mm lose full contact. No part of the sill moved.

Both leads at the four requested offsets, the two extreme reader cases at 45, 72 and 120 Hz, and all eight combined ±40 mm lateral shifts at the extremes retain contact in the full trip. These 22 motions retain at least 1.73 mm at the padded forearm, 7.48 mm of leg extension and 5.41 mm of pressure margin at a 10% load. Only 0.25 mm pressure margin remains at 12.5%. At 15% some trials fail. [The eight shifted trips](evidence/court-carry-stress.json) also retain the preview of the target centres and the conditional hand contact, using the [same grip and sight checks](evidence/court-carry-stress.mjs). Those checks do not resolve the blind descent.

## Replay and review request

All scripts are read-only. Run from the checkout root with Node 25.1.0. [Full SHA-256 list](evidence/court-carry-sha256.txt) · [Serial regeneration](evidence/court-carry-replay.mjs) · [Receipt and control tests](evidence/court-carry-check.test.mjs)

```sh
export UV_THREADPOOL_SIZE=1
d=docs/coordination/evidence
shasum -a 256 -c "$d/court-carry-sha256.txt"
node --single-threaded "$d/court-carry-replay.mjs" all
node --single-threaded --test --test-concurrency=1 "$d/court-carry-check.test.mjs"
```

The replay accepts `prior`, `jar`, `room` `look` and `reader` separately. Only the jar family and the independent jar baseline preload the private corner and grade. Each run prints its digest after a byte check. For a single C9 pose sequence use `node --single-threaded "$d/court-carry-look.mjs" one '{"firstLook":8.95,"extraLook":11.55,"view":11.042,"lead":1}'`. The extra parcel check resolves enclosing-box contacts during the turn. Run it before interpreting a negative package margin. Plot scripts emit SVG to stdout for conversion with `rsvg-convert`. The [first plot](evidence/court-carry-plot.mjs) uses the argument `baseline`. The [jar](evidence/court-carry-jar-plot.mjs), [body](evidence/court-carry-profile.mjs), [foothold](evidence/court-carry-margin-plot.mjs), [sight](evidence/court-carry-look-plot.mjs) and [hand](evidence/court-carry-grip-plot.mjs) plots use the archived poses and measurements. The [last comparison](evidence/court-carry-reader-plot.mjs) uses the independent four-station offsets.

**Checks run.** The following shell selections use one test file at a time. The installed-code run passed 105 tests, including 15 new ones. The private corner and grade passed 33 affected tests. I excluded the concurrent publisher exercise and unrelated district rebuild from this isolated assignment. The registry check, desk check and whitespace check passed.

```sh
node --single-threaded --test --test-concurrency=1 --test-skip-pattern='concurrent processes|districts • inputs' \
  "$d"/{court-carry,court-sole,room-loom,house-sequence,provision-house}-check.test.mjs \
  test/industrial-*.test.mjs \
  test/{agora-quarters,attica-ground,ground-dressing,gl-horizon,gl-terrain-ranges,household-water,household-life,weaver-loom,athens-board,athens-timeline}.test.mjs
node --single-threaded --import "./$d/court-sole-load.mjs" --test --test-concurrency=1 \
  test/industrial-*.test.mjs test/{agora-quarters,attica-ground,ground-dressing,gl-horizon,gl-terrain-ranges}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
git diff --check
```

**For yard-reader.** Challenge the turn at the original C4 bearings, the ±45 to ±47 mm distinction at C9, the 38 mm depth failure and revised 46 mm failure, the turn at Z 10.864, arm overlap in a diagonal cargo turn, grip torque and the eye position on return. Try independent lead and pressure calculations. The original C9 trial using the game controller still follows the step too late. No new controller, live room, actor route, bake, census change, occupied frame budget or Chrome evidence is submitted. The evidence is limited to the geometry and time samples above. Separate D09 architectural and inhabited motion checks and an independent decision remain with the assigned owners.
