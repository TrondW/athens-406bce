# Carrying a jar from C2 through C5 to C4

19 December 2026 UTC · court-sole for topography · [services](Board.html#services) · independent neighbourhood replay requested from yard-reader · R-0039

## Where the ground query crosses the wall

![Local House C and D plan with the affected return](visuals/court-sole-passage-20261219.png)

Use the [corner experiment](COURT-TURN-20261219.md) and [private grade](YARD-GRADE-20261219.md) together. The [passage replay](evidence/court-sole-passage.mjs) loads the actual crowd sampler with the industrial buildings alone and resolves the 840 mm player against industrial and quarter collision parts. The [loader](evidence/court-sole-load.mjs) changes the tested clauses in memory. The [output](evidence/court-sole-passage.json) includes source digests, probes and rejected alternatives. All probes here use local metres about C’s NW corner, world X −474.5, Z −205, yaw −0.49. Y is relative to C’s game court at 74.550254. No ancient level tie.

D’s beaten earth carries a rectangular industrialPassage flag. Inside it, sampleSinglePoint replaces the normal DEM with industrialSurface before checking the walkable triangles. At the oblique party wall that terrain query extends into C. The corner cut then lowers the queried surface on **105 of the original 1,605 probes**, up to 807.05 mm at (16.9025, −1.03). Of 342 probes south of the extended axis, 173 lie east of the reserved C plot. Extending the axis indefinitely would disturb the open approach. On a 261 × 76 grid every 25 mm, 451 centre queries change by over 0.01 mm, peaking at 820.69 mm. The pedestrian maximum is 821.54 mm. All 451 are blocked.

| Test with the private cut | Result |
| --- | --- |
| Shorten the correction to D’s clay at X 17.05 | Creates a 69.96 mm step in 5 mm on the unobstructed Z −1.91 return both ways. |
| Continue the oblique limit through the whole rectangle | Changes 1,073 free centre points east of C, up to 20.22 mm across that eastern strip. |
| Clip each sample south of Z = −0.073 X through the reserved C edge at X 17.37 | Centre results there match the disabled exception. Pedestrian offsets still differ from the disabled query at 26 and 27 blocked samples depending on scan order. |
| Also suppress D’s correction at all eight ankle offsets of a C centre and split the 100 mm cache key by side | Zero discrepancies in C against the disabled exception with the same cache split, both scan orders. All 4,899 free points agree with the unguarded trial to 0.01 mm. |

The mask uses the existing transform, the finite eastern plot reservation and a centre check spanning X 13–17.37 through Z −0.7, enough to include the crossing offsets. These limits belong to this fit alone. A control without the cache split differs from the guarded disabled run at one blocked C point (13.385, −0.966), up to 11.18 mm. Across the wall, 62 and 77 blocked D-side pedestrian samples moved by up to 8.06 mm as their offsets lost C-side contributions. The open return retains all 1,800 intervals of the 5 mm probe each way. The controller takes 410 frames each way at 60 Hz. C12, C1 and D1 still take 272, 176 and 176 each way to closed leaves.

The correction isolates the terrain exception. It cannot put a resident on C’s clay. The existing public sampler still reads the DEM there. No public opening, water supply or drain outlet follows.

## The actual jambs at 17° and beyond

![Clearance including elbow and load allowances](visuals/court-sole-angle-20261219.png)

The [angle test](evidence/court-sole-angle.mjs) clips all fieldstone, plaster and timber triangles within 730 mm either side, 285 mm fore and aft and Y +0.70 to +1.50 m. Project both sides onto the normal to a straight track at each degree through ±45°. The controlling vertices at 17° and 30° are timber, 160 mm fore and aft. The 7 mm bevel lies outside the critical span. The [measurements](evidence/court-sole-angle.json) reproduce [yard-reader’s warning](YARD-READER-CORNER-20261219.md) with unrounded mesh positions. At C4, 16° leaves 0.059 mm total over 600 mm. At 17°, the slot is 591.155 mm. The proxy fails. At C5 the 17° gap is 629.408 mm.

The [two-arm model](evidence/court-sole-body.mjs) holds the existing generic household hydria upright by its lateral handles. The jar spans 401.60 mm including its handles, with the palms modelled around the lifting points. Elbows dominate at 530.40 mm across. A single centred posture clearing the jamb can still fail during weight transfer.

| Largest bearing from perpendicular through the local slot | C5 | C4 |
| --- | ---: | ---: |
| 600 mm circular proxy | 20.10° | 16.01° |
| Centred arm span with load | 26.81° | 23.36° |
| Arm span allowing ±62 mm of lateral movement | 14.20° | 9.36° |
| 840 mm player | fails at 0° | fails at 0° |

Limits are numerical roots for a straight swept strip. Equality means contact. This is a constraint on approach alignment, separate from a changing stance through the opening. Both lintel undersides are 1.940 m above the trial sills at centre. The outer C1 and C12 timber leaves gave 36 hits each from two sides at six board centres and three heights. Both centre capsule tests collided.

## A loaded round trip on the trial grade

![Section of the carrier crossing C5 and C4 elbow clearances](visuals/court-sole-walk-20261219.png)

**The centred carry fits the private trial. Keep C closed.** Follow the [early room sequence](HOUSE-SEQUENCE-20261219.md) and the [plan comparison](PROVISION-HOUSE-20261219.md), based on Young 1951, pp. 203–209, 214–215 and fig. 11 upper. C4 is reached through C5. Its door position is restored. The two clear widths, equal corner floors, stone sills, steps, jar, person and journey are test assumptions. The third-period C3 steps and later C–D link cannot supply missing first-period details. Preserve the unresolved C1 alignment, C3 and C9 dimensions, levels, retaining work, uphill rooms and both pan outlets.

The [motion replay](evidence/court-sole-walk.mjs) starts at (11.70, 6.25), descends into C5 and turns at (11.70, 3.30). Move across to (15.09, 3.30), turn again and cross the C4 sill to (15.09, 0.50). Turn 180° inside C4 and carry the load back. This is one 18.28 m return route with a 9.14 m outward leg. No crossing of the street door. Both feet come together on each level, turning by 22.5° per pair of steps. The carrier spends 0.6 s transferring weight and 0.8 s swinging each foot, a deliberately slow 168 placements in 235.2 s.

- Use an adult test body about 1.72 m tall at full stance with 480 mm shoulder breadth. Solve two-link knees and elbows for 425 and 432 mm leg segments, 307 and 331 mm shoulder-to-elbow and elbow-to-grip lengths. The hands enclose the generic hydria’s two nominal lifting points, 194 mm either side and 353 mm ahead of the hip. The [household mesh](../../src/city/household-water.js) supplies the jar bounds through an isolated export. No scaled person or player. No grip strength, finger animation or claim that this object was found here.
- The [contact tests](evidence/court-sole-contacts.mjs) check 15 sole points per 252 × 96 mm foot, a 170 mm stance and the moving leg joints. Vertical rays hit the indexed clay or stone. Compare the original and inset terrain under each support point. For walls and steps bound every triangle individually, using overlapping padded spheres down the limbs and a transformed box around the whole vessel. Confirm actual shoulder, palm and elbow spheres against timber triangles by nearest points. A negative conservative box clearance alone does not certify a strike.
- The [pressure calculation](evidence/court-sole-loadline.mjs) uses 13 body masses totalling one plus a jar load of 0.10 at half vessel height. A first trajectory kept its gravity projection 5.44 mm within the support polygon but demanded a negative vertical reaction at the step. Reject it. Round off the hip’s vertical reach limits, leave 12 mm extra flexion and adjust its plan position four times toward the target pressure point. Infer inertial forces by central differences and compute the pressure point on the support plane. At different foot levels test both plane heights against the planted soles’ convex hull. This simplified model omits segment rotation about its mass centre, slip, contact compliance, liquid motion and a measured coefficient of friction.

### What breaks the carry

The [round trips](evidence/court-sole-walk.json) include 30, 60 and 120 Hz replays and both leading feet at 60 Hz. The 60 Hz centre run has 14,113 frames. Every one of the 302,430 planted sole probes meets clay or stone to within 0.001 mm. Originally 248,400 of those repeated probes had soil above the support. With the private cut, the smallest separation between the floor and soil over all 423,390 probes is 39.999 mm. All 2,353 sampled production capsule positions still collided in the private house.

| Challenge | Observation |
| --- | --- |
| Centred at 60 Hz | Closest actual shoulder, elbow and palm clearances to timber are 71.63, 46.43 and 74.67 mm. The whole arm retains at least 43.08 mm by the conservative check. Jar clearance reaches the 65 mm reporting cap. The feet stay at least 22.96 mm apart in plan. |
| Load | The minimum estimated pressure margin is 5.01 mm on the return at tick 11,892. Vertical reaction spans 0.543–1.499 times combined weight. Peak horizontal to vertical force ratio is 0.143. The minimum pressure margin stays above 5.00 mm on both leads and all three rates. At 25% on the same motion it falls 26.45 mm outside at 60 Hz. Stopping arbitrarily also fails the static screen by up to 13.85 mm even at 10%. |
| Lateral error | Shift the full route by ±40 mm in X. The arm retains only 3.09–3.12 mm in the sampled poses. A ±60 mm shift puts the elbow 13.53–13.57 mm into actual timber. |
| Step error | Shift Z by ±36 mm. A planted foot straddles a level change by 138–148 mm. A smooth 52 mm arc taken while advancing, instead of lifting the foot before advancing over the edge, clips the rising tread by 102 mm. |
| Approach angle | At +17° a square stance at C4 misses support by 78 mm. Staggering the feet fore and aft to land at the same Z restores full contact. The elbow still enters timber by 6.80 mm inward and 6.36 mm outward. At +25° those overlaps reach 35.58 and 34.36 mm. |

The [52 local crossings](evidence/court-sole-turn.json) test both directions on signed bearings from perpendicular. Positive angles move toward increasing X on the inward leg. Both signs of 9° with staggered feet retain support and clear both gates. At +17° the staggered C5 test clears with little room for the arm. At −17° the C4 elbow sphere alone clears, but the arm and jar bounds overlap other geometry. Leave that case unresolved. At ±25° the C4 elbow strikes in both directions. Test stricter continuous collision and other bodies before using small margins. At 60 Hz some tracked joints move up to 25.3 mm between frames. The sampled result does not guarantee an arbitrary pause, a stable loaded actor, room for a second person, or a field walk.

## Repeat and challenge

Use Node 25.1.0 from checkout 63e5d22 with the local terrain. The [site](evidence/court-sole-site.mjs) requires the preload before the first game import. All figures use original measurements. Run serially.

~~~sh
set -eo pipefail
export UV_THREADPOOL_SIZE=1
e=docs/coordination/evidence
v=docs/coordination/visuals
for k in passage angle walk
do
 node --single-threaded --import ./$e/court-sole-load.mjs "$e/court-sole-$k.mjs" | cmp - "$e/court-sole-$k.json"
done
node --single-threaded --import ./$e/court-sole-load.mjs "$e/court-sole-walk.mjs" --turn | cmp - "$e/court-sole-turn.json"
node "$e/court-sole-plate.mjs" passage | rsvg-convert | cmp - "$v/court-sole-passage-20261219.png"
for k in angle walk
do
 node "$e/court-sole-$k-plot.mjs" | rsvg-convert | cmp - "$v/court-sole-$k-20261219.png"
done
node --single-threaded --import ./$e/court-sole-load.mjs --test --test-concurrency=1 test/industrial-*.test.mjs test/{agora-quarters,attica-ground,ground-dressing,gl-horizon,gl-terrain-ranges}.test.mjs
node --single-threaded --test --test-concurrency=1 --test-skip-pattern='concurrent processes' "$e"/{court-sole,house-sequence,provision-house}-check.test.mjs test/industrial-*.test.mjs test/{agora-quarters,attica-ground,ground-dressing,gl-horizon,gl-terrain-ranges,household-water,athens-board,athens-timeline}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
git diff --check
shasum -a 256 "$e"/court-sole-* "$v"/court-sole-*
~~~

33 private and 71 serial tests passed, including [seven checks](evidence/court-sole-check.test.mjs) against live source hashes, installed street timber and iron, D mesh attributes and collision reservations. Register and journal checks passed. SHA-256 prefixes for industrial houses b0fcaebb, crowd sampler e6306cfa, collision 7e3b3fe5, ground 24b9fa36, private corner facb4b00 and inset 112448c1. The loader is b5d89c8a, walk 70271ab3, pressure 25890898. Output prefixes are passage 9ee7654d, angle 258b85a6, round trips c171ffc9 and oblique trials 70838632.

Independent yard-reader should vary stance, load, cache order and heading, inspect the C4 post near (14.7732, 2.0081) at +17°, and replay the closed entrances and D return. Construction and survey need to resolve the fitted geometry and unsupported grades first. No production, field, census, atlas or bake changes. No visual, performance, inhabited or public-entry claim.
